// De homepage: de downloadknop voor dit toestel, de voorbeelden die het echt doen, de speld op de kaart en
// tellen zonder cookies. Zonder dit script staat alles er ook; dan opent elke knop gewoon zijn link.

const $ = (selector, from = document) => from.querySelector(selector);
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
document.documentElement.classList.add("js");

// ---------------------------------------------------------------- toestel en knoppen
const agent = navigator.userAgent || "";
const isAndroid = /android/i.test(agent);
const isIOS = /iPad|iPhone|iPod/.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";
if (platform !== "desktop") {
  for (const link of $$("[data-store]")) link.hidden = link.dataset.store !== platform;
  // De balk blijft staan als je scrolt. Op een telefoon is de app daarmee altijd één tik weg.
  $('[data-cta="bar"]').href = platform === "ios"
    ? "https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&ct=home-bar&mt=8"
    : "https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&referrer=utm_source%3Dwebsite%26utm_medium%3Dhome%26utm_campaign%3Dhome-bar";
}

// ---------------------------------------------------------------- meten zonder cookies
// Zoals assets/share/share.js: geen cookies, niets op het toestel, elke weergave een eigen willekeurig nummer.
// Alleen op buurtbabbel.app, zodat previews en tests niet meetellen.
const data = (() => { try { return JSON.parse($("#bb-data").textContent); } catch { return {}; } })();
const viewId = (globalThis.bbViewId ??= crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const measuring = /(^|\.)buurtbabbel\.app$/.test(location.hostname) && !!data.posthogKey;
function send(event, props = {}) {
  if (!measuring) return;
  let referrer = "$direct";
  try { if (document.referrer) referrer = new URL(document.referrer).host; } catch { /* leeg */ }
  const body = JSON.stringify({
    api_key: data.posthogKey, event, distinct_id: viewId, timestamp: new Date().toISOString(),
    properties: {
      $lib: "buurtbabbel-web", $process_person_profile: false, $current_url: location.origin + location.pathname, $host: location.host,
      $pathname: location.pathname, $referring_domain: referrer,
      $os: isIOS ? "iOS" : isAndroid ? "Android" : "", $device_type: platform === "desktop" ? "Desktop" : "Mobile",
      page: "home", platform, view_id: viewId, ...props,
    },
  });
  // Een adblocker laat fetch mislukken: dat is prima, dus geen foutmelding in de console.
  try { fetch("https://eu.i.posthog.com/i/v0/e/", { method: "POST", body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(() => {}); }
  catch { navigator.sendBeacon?.("https://eu.i.posthog.com/i/v0/e/", body); }
}
globalThis.bbSend = send; // voor places.js, dat hier ook zoekt
send("$pageview");
document.addEventListener("click", (event) => {
  const link = event.target.closest?.("[data-cta]");
  if (link) send("web_cta_clicked", { cta: link.dataset.cta, target_host: link.host || null, store: link.dataset.store || null });
});

// ---------------------------------------------------------------- wat er in beeld komt
/** Roept [seen] één keer aan zodra een deel van [target] in beeld is: [share] ervan, of meer dan een half scherm. */
function whenSeen(targets, share, seen) {
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio < share && entry.intersectionRect.height < innerHeight / 2) continue;
      watcher.unobserve(entry.target);
      seen(entry.target);
    }
  }, { threshold: [0, 0.1, share, 0.5] });
  for (const target of targets) watcher.observe(target);
}
whenSeen($$("[data-scene]"), 0.35, (section) => send("scene_viewed", { scene: section.dataset.scene }));
whenSeen($$("[data-rise]"), 0.2, (sample) => {
  sample.classList.add("is-in");
  if ("days" in sample.dataset) setTimeout(showPlus, 900);
});

// ---------------------------------------------------------------- de voorbeelden
/** Zet een plus om in een vinkje, of terug. */
function toggle(button, on = button.getAttribute("aria-pressed") !== "true") {
  button.setAttribute("aria-pressed", String(on));
  return on;
}
let touched = false;
/** Eén keer laten zien wat de plus doet, tenzij iemand hem al zelf heeft geprobeerd. */
function showPlus() {
  if (!touched) toggle($(".day-panel:not([hidden]) [data-plus]"), true);
}
for (const button of $$("[data-plus]")) button.addEventListener("click", () => {
  touched = true;
  send("web_demo_tapped", { demo: "plus", on: toggle(button) });
});
const going = $("[data-ik-ga]");
going.addEventListener("click", () => {
  const on = toggle(going);
  $("span", going).textContent = on ? "Je gaat" : "Ik ga";
  send("web_demo_tapped", { demo: "ik_ga", on });
});
for (const button of $$("[data-day]")) button.addEventListener("click", () => {
  if (button.getAttribute("aria-pressed") === "true") return;
  touched = true;
  for (const other of $$("[data-day]")) toggle(other, other === button);
  for (const panel of $$("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== button.dataset.day;
    panel.classList.toggle("is-in", !panel.hidden);
  }
  send("web_demo_tapped", { demo: "dag" });
});

// ---------------------------------------------------------------- de speld op de kaart
// places.js zoekt mee terwijl je typt. Wat bovenaan de lijst staat, krijgt een speld.
const hits = $("[data-hits]"), pin = $("[data-pin]");
let places = null;
new MutationObserver(async () => {
  const link = $("a", hits), path = link && !hits.hidden ? new URL(link.href).pathname.slice(1) : null;
  if (!path) { pin.hidden = true; return; }
  places ??= fetch("/assets/places/plekken.json?v=c8f26aba8f").then((answer) => answer.json()).catch(() => (places = null));
  const [, name, , latitude, longitude] = (await places)?.find(([known]) => known === path) ?? [];
  if (!name || name === $("b", pin).textContent && !pin.hidden) return;
  // Het vak van de kaart is 282 bij 326 kilometer, met Utrecht ongeveer in het midden (tools/stijl/nederland.py).
  pin.style.left = `${(((longitude - 5.3) * 68.3055 + 143) / 282) * 100}%`;
  pin.style.top = `${(((52.15 - latitude) * 110.57 + 159) / 326) * 100}%`;
  $("b", pin).textContent = name;
  pin.hidden = true; void pin.offsetWidth; pin.hidden = false;
}).observe(hits, { childList: true, attributes: true });
