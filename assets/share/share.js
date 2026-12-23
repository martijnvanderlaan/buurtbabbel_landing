/*
 * Deelpagina's, buurtpagina's en /download: kies de juiste knop per toestel, geef
 * deel-id en campagne door aan de stores, en meet zonder cookies.
 *
 * Meten: elk paginabezoek en elke tik op een knop gaat als event naar PostHog
 * (EU). Er wordt niets op het toestel bewaard (geen cookies, geen local
 * storage) en er ontstaat geen persoonsprofiel: elke paginaweergave krijgt een
 * eigen willekeurig id. Van het adres gaat alleen het pad mee en van de vorige
 * site alleen de naam, zoals in de privacytekst staat. Robots voor
 * linkvoorbeelden draaien geen JavaScript en tellen dus niet mee.
 */
(function () {
  "use strict";

  var APP_STORE = "https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&mt=8&ct=";
  var PLAY = "https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&referrer=";
  var POSTHOG = "https://eu.i.posthog.com/i/v0/e/";

  var data = {};
  try {
    var block = document.getElementById("bb-data");
    data = JSON.parse(block ? block.textContent : "{}") || {};
  } catch (e) {
    data = {};
  }
  var links = data.links || {};
  var page = data.page || document.body.getAttribute("data-page") || "unknown";

  var ua = navigator.userAgent || "";
  var isAndroid = /android/i.test(ua);
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";
  var inApp = /WhatsApp/i.test(ua) ? "whatsapp"
    : /Instagram/i.test(ua) ? "instagram"
    : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? "facebook"
    : /Snapchat/i.test(ua) ? "snapchat"
    : /musical_ly|BytedanceWebview|TikTok/i.test(ua) ? "tiktok"
    : /\bLine\//i.test(ua) ? "line"
    : "";

  function randomId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var s = "";
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }
  // Eén id per weergave, ook voor het aanmeldblok van het weekoverzicht op deze pagina.
  var viewId = window.bbViewId = window.bbViewId || randomId();
  var measuring = /(^|\.)buurtbabbel\.app$/.test(window.location.hostname) && !!data.posthogKey;

  function clean(value, max) {
    return typeof value === "string" && /^[A-Za-z0-9_-]+$/.test(value) && value.length <= max ? value : "";
  }

  var params = new URLSearchParams(window.location.search);
  var shareId = data.shareId || clean(params.get("s"), 16);

  function referringDomain() {
    try {
      return document.referrer ? new URL(document.referrer).host : "$direct";
    } catch (e) {
      return "$direct";
    }
  }

  function send(event, props) {
    if (!measuring) return;
    var properties = {
      $lib: "buurtbabbel-web",
      $process_person_profile: false,
      $current_url: window.location.origin + window.location.pathname,
      $host: window.location.host,
      $pathname: window.location.pathname,
      $referring_domain: referringDomain(),
      $os: isIOS ? "iOS" : isAndroid ? "Android" : "",
      $device_type: platform === "desktop" ? "Desktop" : "Mobile",
      page: page,
      platform: platform,
      in_app_browser: inApp || "none",
      share_id: shareId || null,
      item_kind: data.itemKind || null,
      item_code: data.itemCode || null,
      item_status: data.itemStatus || null,
      via: data.via || clean(params.get("via"), 20) || null,
      place: data.place || null,
      place_kind: data.placeKind || null,
      view_id: viewId
    };
    for (var key in props) {
      if (Object.prototype.hasOwnProperty.call(props, key)) properties[key] = props[key];
    }
    var body = JSON.stringify({
      api_key: data.posthogKey,
      event: event,
      distinct_id: viewId,
      timestamp: new Date().toISOString(),
      properties: properties
    });
    try {
      // Een adblocker laat fetch mislukken: dat is prima, dus geen foutmelding in de console.
      fetch(POSTHOG, { method: "POST", body: body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(function () {});
    } catch (e) {
      if (navigator.sendBeacon) navigator.sendBeacon(POSTHOG, body);
    }
  }

  // Voor places.js, dat op dezelfde pagina staat.
  window.bbSend = send;
  window.bbPlatform = platform;

  function showStoresFor(current) {
    var stores = document.querySelectorAll(".store[data-platform]");
    for (var i = 0; i < stores.length; i++) {
      var own = stores[i].getAttribute("data-platform");
      stores[i].hidden = current !== "desktop" && own !== current;
    }
  }

  // Uitnodigingen (/download): deel-id, buurt en campagne door naar de stores.
  function downloadLinks() {
    var buurt = clean(params.get("b"), 40);
    var campaign = clean(params.get("utm_campaign"), 40) || (shareId ? "uitnodigen" : "website");
    var medium = clean(params.get("utm_medium"), 40) || (shareId ? "invite" : "website");
    var source = clean(params.get("utm_source"), 40) || "buurtbabbel";
    var query = [];
    if (shareId) query.push("s=" + shareId);
    if (buurt) query.push("b=" + buurt);
    var link = "/download" + (query.length ? "?" + query.join("&") : "");
    var referrer = "utm_source=" + encodeURIComponent(source)
      + "&utm_medium=" + encodeURIComponent(medium)
      + "&utm_campaign=" + encodeURIComponent(campaign)
      + "&bb_link=" + encodeURIComponent(link);
    return {
      appStore: APP_STORE + encodeURIComponent(campaign),
      play: PLAY + encodeURIComponent(referrer),
      hasBuurt: !!buurt,
      campaign: campaign
    };
  }

  function renderQr(box, url) {
    if (!box || box.firstChild) return;
    var script = document.createElement("script");
    script.src = "/assets/share/qrcode.min.js";
    script.onload = function () {
      if (typeof window.qrcode !== "function") return;
      var qr = window.qrcode(0, "M");
      qr.addData(url || window.location.href);
      qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    };
    document.head.appendChild(script);
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    var anchor = target && target.closest ? target.closest("a[data-cta]") : null;
    if (!anchor) return;
    send("web_cta_clicked", { cta: anchor.getAttribute("data-cta"), target_host: anchor.host || null });
  });

  if (page === "download") {
    var dl = downloadLinks();
    var appStoreLinks = document.querySelectorAll('.store[data-platform="ios"]');
    var playLinks = document.querySelectorAll('.store[data-platform="android"]');
    for (var a = 0; a < appStoreLinks.length; a++) appStoreLinks[a].href = dl.appStore;
    for (var p = 0; p < playLinks.length; p++) playLinks[p].href = dl.play;
    send("$pageview", { invite: !!shareId, has_buurt: dl.hasBuurt, campaign: dl.campaign });
    // Telefoons gaan meteen door naar hun store; de pagina blijft de terugval.
    if (platform === "ios") window.location.replace(dl.appStore);
    else if (platform === "android") window.location.replace(dl.play);
    return;
  }

  if (page === "open_fallback") {
    // De app opende niet, dus hij staat er waarschijnlijk niet op: door naar de store.
    send("$pageview", {});
    showStoresFor(platform);
    if (platform === "ios" && links.appStore) window.location.replace(links.appStore);
    else if (platform === "android" && links.play) window.location.replace(links.play);
    else if (links.page) window.location.replace(links.page);
    return;
  }

  // Deelpagina: één knop die de app opent of naar de juiste store gaat.
  var open = document.getElementById("bb-open");
  var hint = document.getElementById("bb-hint");
  var desktop = document.getElementById("bb-desktop");
  if (platform === "android" && open && links.intent) {
    open.href = links.intent;
  } else if (platform === "ios" && open && links.open) {
    open.href = links.open;
  } else if (platform === "desktop") {
    if (open) open.hidden = true;
    if (hint) hint.hidden = true;
    if (desktop) {
      desktop.hidden = false;
      var scan = document.getElementById("bb-qr");
      if (scan) renderQr(scan, scan.getAttribute("data-url"));
    }
  }
  // De QR-code op een poster is om te printen, dus die komt er op elk toestel.
  var printed = document.querySelector("[data-qr]");
  if (printed) renderQr(printed, printed.getAttribute("data-qr"));
  showStoresFor(platform);
  send("$pageview", {});
})();
