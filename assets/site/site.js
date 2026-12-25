// Wat de homepage en de pagina's over de app delen: het toestel, de downloadknoppen, meten zonder cookies, en wat er gebeurt
// als iets in beeld komt. Zonder script staat alles er ook; dan opent elke knop gewoon zijn link.

export const $ = (selector, from = document) => from.querySelector(selector);
export const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
document.documentElement.classList.add("js");

// ---------------------------------------------------------------- toestel en knoppen
const agent = navigator.userAgent || "";
const isAndroid = /android/i.test(agent);
const isIOS = /iPad|iPhone|iPod/.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";

/** Het adres in de winkel van dit toestel, met de plek van de knop erin: zo zien we welke knop werkt. */
export const storeUrl = (campaign, medium = "app") => platform === "ios"
  ? `https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&ct=${campaign}&mt=8`
  : `https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&referrer=${encodeURIComponent(`utm_source=website&utm_medium=${medium}&utm_campaign=${campaign}`)}`;

// ---------------------------------------------------------------- meten zonder cookies
// Zoals assets/share/share.js: geen cookies, niets op het toestel, elke weergave een eigen willekeurig nummer.
// Alleen op buurtbabbel.app, zodat previews en tests niet meetellen.
export const data = (() => { try { return JSON.parse($("#bb-data").textContent); } catch { return {}; } })();
const viewId = (globalThis.bbViewId ??= crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const measuring = /(^|\.)buurtbabbel\.app$/.test(location.hostname) && !!data.posthogKey;
export function send(event, props = {}) {
  if (!measuring) return;
  let referrer = "$direct";
  try { if (document.referrer) referrer = new URL(document.referrer).host; } catch { /* leeg */ }
  const body = JSON.stringify({
    api_key: data.posthogKey, event, distinct_id: viewId, timestamp: new Date().toISOString(),
    properties: {
      $lib: "buurtbabbel-web", $process_person_profile: false, $current_url: location.origin + location.pathname, $host: location.host,
      $pathname: location.pathname, $referring_domain: referrer,
      $os: isIOS ? "iOS" : isAndroid ? "Android" : "", $device_type: platform === "desktop" ? "Desktop" : "Mobile",
      page: data.page, platform, view_id: viewId, ...props,
    },
  });
  // Een adblocker laat fetch mislukken: dat is prima, dus geen foutmelding in de console.
  try { fetch("https://eu.i.posthog.com/i/v0/e/", { method: "POST", body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(() => {}); }
  catch { navigator.sendBeacon?.("https://eu.i.posthog.com/i/v0/e/", body); }
}
globalThis.bbSend = send; // voor places.js, dat op deze pagina's ook zoekt
send("$pageview");
document.addEventListener("click", (event) => {
  const link = event.target.closest?.("[data-cta]");
  if (link) send("web_cta_clicked", { cta: link.dataset.cta, target_host: link.host || null, store: link.dataset.store || null });
});

if (platform !== "desktop") {
  for (const link of $$("[data-store]")) link.hidden = link.dataset.store !== platform;
  // De balk blijft staan als je scrolt. Op een telefoon is de app daarmee altijd één tik weg.
  const bar = $('[data-cta="bar"]');
  if (bar) bar.href = storeUrl(`${data.page}-bar`, data.page);
}

// ---------------------------------------------------------------- wat er in beeld komt
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** Roept [seen] één keer aan zodra een deel van [target] in beeld is: [share] ervan, of meer dan een half scherm. */
export function whenSeen(targets, share, seen) {
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting || (entry.intersectionRatio < share && entry.intersectionRect.height < innerHeight / 2)) continue;
      watcher.unobserve(entry.target);
      seen(entry.target);
    }
  }, { threshold: [0, 0.1, share, 0.5] });
  for (const target of targets) watcher.observe(target);
}
whenSeen($$("[data-scene]"), 0.35, (section) => send("scene_viewed", { scene: section.dataset.scene }));
whenSeen($$("[data-rise]"), 0.3, (view) => view.classList.add("is-in"));

/** Schuift het witte vlak in [list] naar [chosen] (.shots in site.css). */
export function glide(list, chosen) {
  list.style.setProperty("--y", `${chosen.offsetTop}px`);
  list.style.setProperty("--h", `${chosen.offsetHeight}px`);
}

/** Zet een knop aan of uit. */
export function toggle(button, on = button.getAttribute("aria-pressed") !== "true") {
  button.setAttribute("aria-pressed", String(on));
  return on;
}
