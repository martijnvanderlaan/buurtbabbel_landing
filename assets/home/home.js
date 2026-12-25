// De homepage: de downloadknop voor dit toestel, de voorbeelden die het echt doen, wat er op je eigen plek te doen is en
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
      if (!entry.isIntersecting || (entry.intersectionRatio < share && entry.intersectionRect.height < innerHeight / 2)) continue;
      watcher.unobserve(entry.target);
      seen(entry.target);
    }
  }, { threshold: [0, 0.1, share, 0.5] });
  for (const target of targets) watcher.observe(target);
}
whenSeen($$("[data-scene]"), 0.35, (section) => send("scene_viewed", { scene: section.dataset.scene }));
whenSeen($$("[data-rise]"), 0.3, (view) => view.classList.add("is-in"));

// ---------------------------------------------------------------- de telefoon bovenaan
const today = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
$("[data-today]").textContent = today[0].toUpperCase() + today.slice(1);

/** Zet een knop aan of uit. */
function toggle(button, on = button.getAttribute("aria-pressed") !== "true") {
  button.setAttribute("aria-pressed", String(on));
  return on;
}
const going = $("[data-ik-ga]"), reminder = $("[data-reminder]");
let gone = 0;
going.addEventListener("click", () => {
  const on = toggle(going);
  $("span", going).textContent = on ? "Je gaat" : "Ik ga";
  send("web_demo_tapped", { demo: "ik_ga", on });
  clearTimeout(gone);
  reminder.classList.remove("is-in");
  if (!on) return;
  // Zoals de app het doet: je krijgt een melding voor wat je gaat doen.
  gone = setTimeout(() => {
    reminder.innerHTML = '<img src="/app-icon.png" width="40" height="40" alt=""><p><b>Buurtmaaltijd in de tuin</b><span>Vandaag om 18:00 · Buurthuis</span></p>';
    reminder.classList.add("is-in");
    gone = setTimeout(() => reminder.classList.remove("is-in"), 4500);
  }, 600);
});

// ---------------------------------------------------------------- waar heb je zin in
/** Laat van een groep alleen [wanted] zien. De nieuwe ligt bovenop en komt op, de oude gaat pas daarna weg. */
function swap(all, wanted) {
  for (const one of all) one.classList.remove("is-new");
  const old = all.filter((one) => !one.hidden && one !== wanted);
  const isPhoto = "moodPhoto" in wanted.dataset;
  if (isPhoto) wanted.parentNode.insertBefore(wanted, $(".view-app", wanted.parentNode));
  wanted.hidden = false;
  wanted.classList.add("is-new");
  if (isPhoto) setTimeout(() => { for (const one of old) if (one !== all.now) one.hidden = true; }, 340);
  else for (const one of old) one.hidden = true;
  all.now = wanted;
}
const photos = $$("[data-mood-photo]"), rows = $$("[data-mood-row]");
const imageOf = (photo) => photo.matches("img") ? photo : $("img", photo);
for (const button of $$("[data-mood]")) button.addEventListener("click", async () => {
  if (button.getAttribute("aria-pressed") === "true") return;
  const mood = button.dataset.mood, photo = photos.find((one) => one.dataset.moodPhoto === mood);
  for (const other of $$("[data-mood]")) toggle(other, other === button);
  send("web_demo_tapped", { demo: "zin", mood });
  swap(rows, rows.find((one) => one.dataset.moodRow === mood));
  // Eerst helemaal geladen, dan pas in beeld. Kiest iemand intussen iets anders, dan telt dat.
  await imageOf(photo).decode().catch(() => {});
  if (button.getAttribute("aria-pressed") === "true") swap(photos, photo);
});
// De andere foto's komen alvast binnen als dit deel in de buurt van het scherm is.
whenSeen($$("[data-moods]"), 0, () => { for (const photo of photos) imageOf(photo).loading = "eager"; });
for (const button of $$("[data-plus]")) button.addEventListener("click", () => send("web_demo_tapped", { demo: "plus", on: toggle(button) }));

// ---------------------------------------------------------------- je eigen plek
// places.js zoekt mee terwijl je typt. Wie een plek kiest, ziet hier meteen wat er te doen is (kort.php), zonder de pagina
// te verlaten. Lukt dat niet, dan brengt de link je gewoon naar de buurtpagina.
const list = $("[data-short]"), hits = $("[data-hits]"), field = $("#q");
let asked = 0;
async function showPlace(path) {
  const mine = ++asked;
  const answer = await fetch(`/kort.php?plek=${encodeURIComponent(path)}`).catch(() => null);
  if (mine !== asked) return true;
  if (!answer?.ok) return false;
  list.innerHTML = await answer.text();
  list.hidden = false;
  list.classList.remove("is-new"); void list.offsetWidth; list.classList.add("is-new");
  return true;
}
hits.addEventListener("click", async (event) => {
  const link = event.target.closest("a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const path = new URL(link.href).pathname.slice(1);
  send("web_demo_tapped", { demo: "plek", place: path });
  field.value = link.firstChild.textContent.trim();
  hits.hidden = true;
  $(".search-status").textContent = "";
  field.blur();
  if (!await showPlace(path)) location.href = link.href;
});
hits.closest("form").addEventListener("submit", (event) => {
  const first = $("a", hits);
  if (!first || hits.hidden) return;
  event.preventDefault();
  first.click();
});
// Wie nog niets koos, ziet een voorbeeld dat ook echt is.
whenSeen([$("#jouw-buurt")], 0, () => { if (!asked) showPlace("utrecht"); });
