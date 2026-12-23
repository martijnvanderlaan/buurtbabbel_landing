// BuurtBabbel homepage "De straat leeft".
//
// Dit bestand regelt de pagina: de downloadknoppen, meten zonder cookies, "Beweging uit",
// de balk en de zwevende knop, en de lus die alles laat bewegen. De wandeling (het plakkende
// podium bovenaan) staat in day.js, de getekende stukken daarna in scenes.js, de tekenmotor in
// assets/street/street.js.
// Zonder JavaScript, of als de tekeningen niet laden, staat alles als gewone tekst op de pagina.

import { Brush, clamp, lerp, loadStreet, moonAt, paintTile, sunTimes } from "/assets/street/street.js?v=de1f2fd5d2";
import { day } from "/assets/home/day.js?v=73fe33d8a5";
import { followPointer } from "/assets/home/neighbours.js?v=56d3b54cd8";
import { scenes } from "/assets/home/scenes.js?v=d334f0750b";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { abs, min, round } = Math;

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
const float = $("[data-float]");
if (float && platform !== "desktop") {
  float.href = platform === "ios"
    ? "https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&ct=home-float&mt=8"
    : "https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&referrer=utm_source%3Dwebsite%26utm_medium%3Dhome%26utm_campaign%3Dhome-float";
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
  for (const e of entries) if (e.isIntersecting) seen(e.target.dataset.scene);
}, { threshold: 0.35 });
for (const el of $$("section.band[data-scene]")) sections.observe(el);

// ---------------------------------------------------------------- wat buren zeggen: alleen wat klopt
const clock = (date) => date.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });
function lines() {
  const now = new Date(), today = sunTimes(now), tomorrow = new Date(now.getTime() + 864e5), next = sunTimes(tomorrow), week = now.getDay();
  const said = ["Heb je het al gehoord?"];
  if (now < today.sunrise) said.push(`Om ${clock(today.sunrise)} komt de zon op.`);
  else if (now < today.sunset) said.push(`De zon gaat vandaag om ${clock(today.sunset)} onder.`);
  else said.push(`Morgen komt de zon om ${clock(next.sunrise)} op.`);
  if (week === 6 || week === 0) said.push("Het is weekend!");
  else said.push(week === 5 ? "Morgen is het weekend." : `Nog ${6 - week} dagen tot het weekend.`);
  const away = ((0.5 - moonAt(now).phase + 1) % 1) * 29.53;
  if (away < 0.6 || away > 28.9) said.push("Vannacht is het volle maan.");
  else if (away < 7) said.push(round(away) < 2 ? "Morgen is het volle maan." : `Over ${round(away)} dagen is het volle maan.`);
  const longer = round((next.sunset - next.sunrise - (today.sunset - today.sunrise)) / 6e4);
  if (longer > 0) said.push(`Morgen is het ${longer === 1 ? "een minuut" : `${longer} minuten`} langer licht.`);
  said.push("In één week 11.921 bekendmakingen. In heel Nederland!");
  said.push("Scroll maar, dan lopen we even mee.");
  return said;
}

/** De regel onderaan: de straat daar is die van dit moment, en dit is waarom hij er zo uitziet. */
const liveLine = $("[data-live]");
function tellNow() {
  const now = new Date(), { sunrise, sunset } = sunTimes(now), text = `Het is ${clock(now)}. `
    + (now < sunrise ? `De zon komt om ${clock(sunrise)} op, dus branden de lampen nog. In de app ook.`
      : now < sunset ? `De zon gaat om ${clock(sunset)} onder. Dan gaan hier de lampen aan, en in de app ook.`
        : `De zon ging om ${clock(sunset)} onder, dus branden de lampen. In de app ook.`);
  if (liveLine.textContent !== text) liveLine.textContent = text;
}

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
    reactFoot.textContent = on ? `Jij reageerde met ${$(".react-l", button).textContent}. In de app zien je buren dit als één tik; hier bewaren we hem niet.` : "Probeer maar. Dit is een voorbeeld: je reactie bewaren we niet.";
    wake();
    // Alleen dat het voorbeeld is geprobeerd, niet welke reactie: de pagina belooft dat we die niet bewaren.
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

// ---------------------------------------------------------------- balk en zwevende knop
const bar = $(".bar"), daySection = $(".day"), finaleSection = $(".finale");
let lastY = scrollY;
function chrome() {
  const y = scrollY, over = daySection.getBoundingClientRect().bottom > 64;
  if (y > lastY + 4 && y > 240) bar.classList.add("is-hidden");
  else if (y < lastY - 4 || y < 240) bar.classList.remove("is-hidden");
  if (bar.contains(document.activeElement)) bar.classList.remove("is-hidden");
  lastY = y;
  if (!float) return;
  // Niet over het zoekveld, het formulier voor de mail of het slot heen. En pas als de eerste knoppen weg zijn.
  const under = (el) => { const r = el?.getBoundingClientRect(); return !!r && r.top < innerHeight - 90 && r.bottom > innerHeight - 24; };
  const shown = platform !== "desktop" && !over && ![$("#weekoverzicht"), $("#jouw-buurt")].some(under) && finaleSection.getBoundingClientRect().top > innerHeight * 0.9;
  float.hidden = platform === "desktop";
  float.classList.toggle("is-away", !shown);
  float.tabIndex = shown ? 0 : -1;
}

// ---------------------------------------------------------------- lus
let t0 = 0, lastFrame = 0, active = 0, odd = false, dirty = true, position = 0;
const wake = () => { active = performance.now(); dirty = true; };
const target = () => clamp(-daySection.getBoundingClientRect().top / stage.height, 0, 99);

function loop(time) {
  requestAnimationFrame(loop);
  const dt = min(0.1, (time - lastFrame) / 1000);
  const to = target();
  if (abs(to - position) > 0.0004) active = time;
  // Zuinig met de batterij: staat alles stil, dan 30 beelden per seconde, en na een minuut geen.
  const idle = time - active;
  odd = !odd;
  if (!dirty && (reduced || idle > 6e4 || (idle > 1200 && odd))) { chrome(); return; }
  lastFrame = time;
  position = reduced || abs(to - position) > 3 ? to : lerp(position, to, 1 - Math.exp(-dt * 13));
  if (abs(to - position) < 0.0004) position = to;
  dirty = false;
  if (!reduced && daySection.getBoundingClientRect().bottom > 0) {
    stage.read(position);
    if (stage.frame((time - t0) / 1000, dt)) dirty = true;
  }
  if (drawn.frame(reduced ? 2.4 : (time - t0) / 1000)) dirty = true;
  chrome();
}

function relayout() {
  root.classList.remove("is-waiting");
  stage.layout();
  if (reduced) stage.paintStills();
  drawn.layout();
  dirty = true;
}

addEventListener("resize", () => { if (stage) relayout(); });
addEventListener("scroll", () => { active = performance.now(); }, { passive: true });
followPointer(() => { active = performance.now(); });

for (const a of $$('a[href^="#"]')) a.addEventListener("click", (e) => {
  const name = document.getElementById(a.hash.slice(1))?.dataset.anchor;
  if (!name || !stage) return;
  e.preventDefault();
  history.replaceState(null, "", a.hash);
  stage.goTo(name);
});

setReduced(reduced);
loadStreet("/assets/street/street.json?v=c82f94a931").then(async () => {
  stage = day({ root: daySection, next: $("#anoniem"), lines, door: () => door, seen, still: () => reduced });
  drawn = scenes({ door: () => door, reaction, still: () => reduced, wake });
  root.classList.add("is-drawn");
  tellNow(); setInterval(tellNow, 3e4);
  await document.fonts.ready;
  relayout();
  for (const canvas of $$("[data-tile]")) { const brush = new Brush(canvas); brush.fit(canvas.width / 2, canvas.height / 2, 3); paintTile(brush, canvas.dataset.tile); }
  // De haltes staan pas nu op hun plek: een link naar bijvoorbeeld #om-de-hoek klopt vanaf hier.
  const anchor = document.getElementById(location.hash.slice(1));
  if (anchor?.dataset.anchor) stage.goTo(anchor.dataset.anchor);
  if (FILMING) {
    window.__bb = { show: (p, t, dt = 1 / 30) => { stage.read(p); stage.frame(t, dt, Infinity); chrome(); }, stage, drawn, relayout, reduced: setReduced };
    window.__bbReady = true;
    return;
  }
  t0 = lastFrame = active = performance.now();
  position = target();
  requestAnimationFrame(loop);
}).catch((error) => {
  // Zonder tekeningen geen podium: de tekst en de app-schermen staan er al.
  root.classList.remove("is-drawn", "is-waiting");
  daySection.classList.remove("is-live", "is-still");
  daySection.style.height = "";
  console.warn(error);
});
