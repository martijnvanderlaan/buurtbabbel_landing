// BuurtBabbel homepage "De straat leeft".
//
// Dit bestand regelt de pagina: de downloadknoppen, meten zonder cookies, "Beweging uit",
// de balk, en de lus die alles laat bewegen. De wandeling (het plakkende podium bovenaan, op een
// computer) staat in day.js, dezelfde dag op een telefoon in small.js, de getekende stukken daarna
// in scenes.js, de tekenmotor in assets/street/street.js.
// Zonder JavaScript, of als de tekeningen niet laden, staat alles als gewone tekst op de pagina.

import { Brush, clamp, lerp, loadStreet, paintTile } from "/assets/street/street.js?v=13c1992b19";
import { day } from "/assets/home/day.js?v=42b5d02b63";
import { gossip } from "/assets/home/gossip.js?v=3afbef53b4";
import { followPointer } from "/assets/home/neighbours.js?v=e1e9d4f0ee";
import { scenes } from "/assets/home/scenes.js?v=0fda32cb95";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { abs, min } = Math;

const root = document.documentElement;
const params = new URLSearchParams(location.search);
// ?rec zet de klok stil: een script kiest dan zelf de scrollstand en de tijd (om te filmen of te bekijken).
const FILMING = params.has("rec");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let reduced = calm.matches;

// ---------------------------------------------------------------- toestel en knoppen
const ua = navigator.userAgent || "";
const isAndroid = /android/i.test(ua);
const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";
if (platform !== "desktop") {
  for (const a of $$("[data-store]")) {
    a.hidden = a.dataset.store !== platform;
    if (a.hidden) continue;
    $(".store-small", a).textContent = "Gratis";
    $(".store-big", a).textContent = platform === "ios" ? "Download voor iPhone" : "Download voor Android";
  }
}
// Op een telefoon gaat de knop in de balk meteen naar de store. Die balk blijft daar staan, dus de app is altijd één tik weg.
if (platform !== "desktop") {
  $('[data-cta="bar"]').href = platform === "ios"
    ? "https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&ct=home-bar&mt=8"
    : "https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&referrer=utm_source%3Dwebsite%26utm_medium%3Dhome%26utm_campaign%3Dhome-bar";
}

// ---------------------------------------------------------------- meten zonder cookies
// Zoals assets/share/share.js: geen cookies, niets op het toestel, elke weergave een
// eigen willekeurig id. Alleen op buurtbabbel.app, zodat previews en tests niet meetellen.
const data = (() => { try { return JSON.parse($("#bb-data").textContent); } catch { return {}; } })();
// Eén id per weergave, ook voor het aanmeldblok van het weekoverzicht op deze pagina.
const viewId = (globalThis.bbViewId ??= crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const measuring = /(^|\.)buurtbabbel\.app$/.test(location.hostname) && !!data.posthogKey && !FILMING;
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
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("[data-cta]");
  if (a) send("web_cta_clicked", { cta: a.dataset.cta, target_host: a.host || null, store: a.dataset.store || null });
});
const seenScenes = new Set();
function seen(name) {
  if (!name || seenScenes.has(name)) return;
  seenScenes.add(name);
  send("scene_viewed", { scene: name });
}
const sections = new IntersectionObserver((entries) => {
  // Een stuk dat hoger is dan het scherm, telt als het de helft van het scherm vult.
  for (const e of entries) if (e.intersectionRatio >= 0.35 || e.intersectionRect.height > innerHeight / 2) seen(e.target.dataset.scene);
}, { threshold: [0.1, 0.15, 0.2, 0.25, 0.3, 0.35] });
for (const el of $$("[data-scene]")) sections.observe(el);

// ---------------------------------------------------------------- wat buren zeggen
/** Voorbeelden van wat je in de app tegenkomt, zoals het op 15 december 2026 in Middelland stond. */
const HEARD = [
  "Woensdag is er een buurtmaaltijd.",
  "Er komt een terras op de hoek.",
  "Zaterdag is er een platenbeurs.",
  "Ze willen hier bomen kappen.",
  "Vrijdag is er een quizavond.",
  "Morgen gft aan de straat.",
];

// ---------------------------------------------------------------- de voordeur
let door = $('[name="deur"]:checked')?.value ?? "#0B7670";
for (const input of $$('[name="deur"]')) input.addEventListener("change", () => { door = input.value; wake(); send("web_demo_tapped", { demo: "deur" }); });

// ---------------------------------------------------------------- telefoon: Ik ga
const ikGa = $("[data-ik-ga]");
ikGa?.addEventListener("click", () => {
  const on = ikGa.getAttribute("aria-pressed") !== "true";
  ikGa.setAttribute("aria-pressed", String(on));
  $("span", ikGa).textContent = on ? "Je gaat" : "Ik ga";
  $("use", ikGa).setAttribute("href", on ? "#i-check" : "#i-plus");
  ikGa.classList.remove("is-pop"); void ikGa.offsetWidth; if (!reduced) ikGa.classList.add("is-pop");
  send("web_demo_tapped", { demo: "ik_ga", on });
});

// ---------------------------------------------------------------- reageren
const reaction = { kind: "", at: -1e9 };
const reactFoot = $(".react-foot");
for (const button of $$(".react")) {
  button.addEventListener("click", () => {
    const on = button.getAttribute("aria-pressed") !== "true";
    for (const b of $$(".react")) { b.setAttribute("aria-pressed", "false"); $(".react-n", b).textContent = "0"; }
    if (on) {
      button.setAttribute("aria-pressed", "true");
      $(".react-n", button).textContent = "1";
      button.classList.remove("is-pop"); void button.offsetWidth; if (!reduced) button.classList.add("is-pop");
    }
    Object.assign(reaction, { kind: on ? button.dataset.kind : "", at: performance.now(), emoji: button.firstElementChild.textContent });
    reactFoot.textContent = on ? "In de app zien je buren er één tik bij, zonder je naam." : "Probeer maar, dit is een voorbeeld.";
    wake();
    // Alleen dat het voorbeeld is geprobeerd, niet welke reactie: die bewaren we niet.
    send("web_demo_tapped", { demo: "reaction", on });
  });
}
for (const [selector, demo] of [["[data-reach]", "reach"], ["[data-hoods]", "buurten"]]) $(selector)?.addEventListener("change", () => { wake(); send("web_demo_tapped", { demo }); });

// ---------------------------------------------------------------- beweging uit
const toggles = $$("[data-motion-toggle]");
let stage = null, drawn = null;
function setReduced(off, byHand = false) {
  reduced = off;
  root.dataset.motion = off ? "off" : "on";
  for (const b of toggles) {
    b.setAttribute("aria-pressed", String(off));
    b.setAttribute("aria-label", off ? "Beweging aan" : "Beweging uit");
    $(".motion-label", b).textContent = off ? "Beweging aan" : "Beweging uit";
  }
  if (stage) relayout();
  if (byHand) send("motion_toggled", { motion: off ? "off" : "on" });
}
for (const b of toggles) b.addEventListener("click", () => setReduced(!reduced, true));
calm.addEventListener("change", (e) => setReduced(e.matches));

// ---------------------------------------------------------------- de balk
const bar = $(".bar"), daySection = $(".day"), small = () => root.classList.contains("is-small");
let lastY = scrollY;
/** Op een computer gaat de balk weg zolang je naar beneden scrolt. Op een telefoon blijft hij staan: daar zit de downloadknop in. */
function moveBar() {
  const y = scrollY;
  if (small() || y < lastY - 4 || y < 240 || bar.contains(document.activeElement)) bar.classList.remove("is-hidden");
  else if (y > lastY + 4) bar.classList.add("is-hidden");
  lastY = y;
}

// ---------------------------------------------------------------- lus
let t = 0, lastFrame = 0, active = 0, scrolled = -1e4, odd = false, dirty = true, position = 0;
const wake = () => { active = performance.now(); dirty = true; };
const target = () => clamp(-daySection.getBoundingClientRect().top / stage.height, 0, 99);

function loop(time) {
  requestAnimationFrame(loop);
  const dt = min(0.1, (time - lastFrame) / 1000), walks = !small(), to = walks ? target() : 0;
  if (abs(to - position) > 0.0004) active = time;
  // Zuinig met de batterij: staat alles stil, dan 30 beelden per seconde, en na een minuut geen. Op een telefoon altijd hooguit 30.
  const idle = time - active;
  odd = !odd;
  if (!dirty && (reduced || idle > 6e4 || ((idle > 1200 || !walks) && odd))) { moveBar(); return; }
  // Zolang een telefoon scrolt, houden de tekeningen hun adem in: dan blijft vegen soepel, ook op een langzaam toestel.
  const scrolling = !walks && !reduced && time - scrolled < 120;
  if (!scrolling) t += dt;
  lastFrame = time;
  dirty = false;
  if (walks) {
    position = reduced || abs(to - position) > 3 ? to : lerp(position, to, 1 - Math.exp(-dt * 13));
    if (abs(to - position) < 0.0004) position = to;
    if (!reduced && daySection.getBoundingClientRect().bottom > 0) {
      stage.read(position);
      if (stage.frame(t)) dirty = true;
    }
  }
  if (drawn.frame(reduced ? 2.4 : t, scrolling)) dirty = true;
  moveBar();
}

function relayout() {
  root.classList.remove("is-waiting");
  if (small()) stage.leave();
  else {
    stage.layout();
    if (reduced) stage.paintStills();
  }
  drawn.layout();
  dirty = true;
}

/** Naar een onderdeel van de dag, vanuit het menu of een link. */
function goTo(name) {
  if (small()) $(`[data-anchor="${name}"]`).scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  else stage.goTo(name);
}

addEventListener("resize", () => { if (stage) relayout(); });
addEventListener("scroll", () => { active = scrolled = performance.now(); }, { passive: true });
followPointer(() => { active = performance.now(); });

for (const a of $$('a[href^="#"]')) a.addEventListener("click", (e) => {
  const name = document.getElementById(a.hash.slice(1))?.dataset.anchor;
  if (!name || !stage) return;
  e.preventDefault();
  history.replaceState(null, "", a.hash);
  goTo(name);
});

setReduced(reduced);
loadStreet("/assets/street/street.json?v=9808ad28cb").then(async () => {
  const still = () => reduced, talk = gossip({ section: daySection, lines: HEARD, still, told: () => { if (reduced && !small()) stage.paintStills(); wake(); } });
  stage = day({ root: daySection, next: $("#anoniem"), talk, door: () => door, seen, still });
  drawn = scenes({ door: () => door, reaction, still, wake, talk });
  root.classList.add("is-drawn");
  await document.fonts.ready;
  relayout();
  for (const canvas of $$("[data-tile]")) { const brush = new Brush(canvas); brush.fit(canvas.width / 2, canvas.height / 2, 3); paintTile(brush, canvas.dataset.tile); }
  // De haltes staan pas nu op hun plek: een link naar bijvoorbeeld #om-de-hoek klopt vanaf hier.
  const anchor = document.getElementById(location.hash.slice(1));
  if (anchor?.dataset.anchor) goTo(anchor.dataset.anchor);
  if (FILMING) {
    window.__bb = { show: (p, t) => { if (!small()) { stage.read(p); stage.frame(t, Infinity); } moveBar(); }, stage, drawn, relayout, reduced: setReduced };
    window.__bbReady = true;
    return;
  }
  lastFrame = active = performance.now();
  if (!small()) position = target();
  requestAnimationFrame(loop);
}).catch((error) => {
  // Zonder tekeningen geen podium: de tekst en de app-schermen staan er al.
  root.classList.remove("is-drawn", "is-waiting");
  daySection.classList.remove("is-live", "is-still");
  daySection.style.height = "";
  console.warn(error);
});
