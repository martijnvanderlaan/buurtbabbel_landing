// "Probeer hem hier": de echte app in de browser, met een voorbeeldbuurt (map proef/, zie README). Hij komt pas binnen als je
// erom vraagt. Op een telefoon vult hij het scherm, op een computer staat hij in een telefoon met uitleg ernaast.
// De app praat terug: hij zegt wanneer hij klaar is, en wat er zou gebeuren als je hem echt had.

import { $, $$, calm, platform, send, storeUrl, data } from "/assets/site/site.js?v=6134dcc7f6";

const WIDTH = 402, HEIGHT = 874; // het scherm waar de app op tekent
const SAYS = {
  link: (url) => `In de app opent nu ${
    /^mailto:/.test(url) ? "je mail"
    : /play\.google|apps\.apple/.test(url) ? (platform === "ios" ? "de App Store" : "Google Play")
    : /^https:\/\/buurtbabbel\.app\/./.test(url) ? "onze website"
    : "de website waar dit vandaan komt"}.`,
  delen: () => "In de app kies je nu met wie je dit deelt.",
  agenda: () => "In de app staat dit nu in je eigen agenda.",
};
const x = '<svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
const top = '<div class="try-top" aria-hidden="true"><b>9:41</b><i></i><svg viewBox="0 0 44 14" fill="currentColor"><rect y="8.500" width="3" height="4" rx="1"/><rect x="4.500" y="6" width="3" height="6.500" rx="1"/><rect x="9" y="3.500" width="3" height="9" rx="1"/><rect x="13.500" y="1" width="3" height="11.500" rx="1"/><rect x="23.600" y="1.600" width="18.800" height="10.800" rx="3.200" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.200"/><rect x="25.400" y="3.400" width="13.200" height="7.200" rx="1.800"/></svg></div>';
let box, frame, origin, moving, saying = 0;

function build() {
  const name = `${data.page}-proef`;
  const store = (kind, words) => `<a class="bb-button" data-store="${kind}" data-cta="proef" href="${kind === "ios"
    ? `https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&amp;ct=${name}&amp;mt=8`
    : `https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&amp;referrer=${encodeURIComponent(`utm_source=website&utm_medium=${data.page}&utm_campaign=${name}`)}`}"${platform !== "desktop" && platform !== kind ? " hidden" : ""}>${words}</a>`;
  box = document.createElement("dialog");
  box.className = "try";
  box.setAttribute("aria-labelledby", "try-title");
  box.innerHTML = `
    <div class="try-bar"><p class="bb-subheading">Probeer de app</p><a class="bb-button bb-button-small" data-cta="proef" href="${platform === "desktop" ? "#download" : storeUrl(name, data.page)}">Download</a><button class="try-close" type="button" aria-label="Sluiten">${x}</button></div>
    <div class="try-words">
      <h2 class="bb-section" id="try-title">Probeer de app</h2>
      <p class="bb-lead">Dit is de echte app, met een buurt als voorbeeld. Tik op wat je wilt zien.</p>
      <p>Wat je hier doet, wordt niet bewaard.</p>
      <div class="get">${store("ios", "Download voor iPhone")}${store("android", "Download voor Android")}</div>
    </div>
    <div class="device try-device"><div class="device-in"><div class="try-screen"></div>${top}</div></div>
    <button class="try-close try-close-wide" type="button" aria-label="Sluiten">${x}</button>`;
  document.body.append(box);
  for (const button of $$(".try-close", box)) button.addEventListener("click", close);
  box.addEventListener("click", (event) => { if (event.target === box) close(); });
  box.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
  $(".try-bar a", box).addEventListener("click", () => { if (platform === "desktop") close(); });
  addEventListener("message", ({ origin, source, data: said }) => {
    if (origin !== location.origin || source !== frame?.contentWindow || !said?.bb) return;
    if (said.bb === "klaar") { $(".try-screen", box).classList.add("is-ready"); send("web_demo_tapped", { demo: "proef", is: "klaar" }); }
    else if (SAYS[said.bb]) say(SAYS[said.bb](said.waarde));
  });
}

/** Een regel onder in het scherm, zoals de app dat zelf ook doet. */
function say(words) {
  const line = $(".try-say", box);
  line.textContent = words;
  line.classList.add("is-in");
  clearTimeout(saying);
  saying = setTimeout(() => line.classList.remove("is-in"), 4000);
}

/** Past de app in de telefoon: hij tekent op WIDTH breed en wordt daarna kleiner gezet. Op een telefoon vult hij het scherm. */
function fit() {
  const screen = $(".try-screen", box), full = getComputedStyle(box).getPropertyValue("--full").trim() === "1";
  const scale = full ? 1 : screen.clientWidth / WIDTH;
  Object.assign(frame.style, full ? { width: "100%", height: "100%", transform: "none" } : { width: `${WIDTH}px`, height: `${HEIGHT}px`, transform: `scale(${scale})` });
}

export function open(from) {
  if (!box) build();
  const screen = $(".try-screen", box), full = matchMedia("(max-width: 47.99rem), (max-height: 30rem)").matches;
  screen.className = "try-screen";
  screen.innerHTML = `<div class="try-wait" role="status"><svg class="try-dots" viewBox="0 0 84 40" aria-hidden="true"><circle cx="14" cy="26" r="10"/><circle cx="42" cy="26" r="10"/><circle cx="70" cy="26" r="10"/></svg><span>De app komt eraan</span></div><p class="try-say" role="status"></p>`;
  frame = document.createElement("iframe");
  frame.title = "De BuurtBabbel-app om te proberen";
  // In de telefoon is er bovenin plaats voor de klok en onderin voor de streep. Op een echte telefoon zijn die er al.
  frame.src = full ? "/proef/" : "/proef/?boven=54&onder=20";
  // Zodra de app er is, krijgt hij het toetsenbord. Zonder dit deed Escape dan niets meer.
  frame.addEventListener("load", ({ target }) => target.contentWindow.addEventListener("keydown", ({ key }) => { if (key === "Escape") close(); }, true));
  origin = full ? null : from;
  // De app begint pas te laden als de telefoon stilstaat. Hij houdt de browser even flink bezig, en dan hapert de beweging.
  glide(from, $(".try-device", box), () => { box.showModal(); document.documentElement.classList.add("is-trying"); fit(); }, () => screen.prepend(frame));
  addEventListener("resize", fit);
  send("web_demo_tapped", { demo: "proef", is: "open" });
}

/** De telefoon op de pagina groeit naar het midden van het scherm, en gaat bij sluiten weer terug naar zijn plek. */
function glide(from, to, change, then) {
  if (!origin || calm.matches || !document.startViewTransition) { change(); then?.(); return; }
  const root = document.documentElement;
  root.classList.add("is-gliding"); // de balk doet dan niet mee
  from.style.viewTransitionName = "proef";
  const own = moving = document.startViewTransition(() => { from.style.viewTransitionName = ""; to.style.viewTransitionName = "proef"; change(); });
  // Sluit je hem terwijl hij nog opengaat, dan breekt dat de eerste beweging af. Die ruimt dan niets op wat de tweede nog nodig heeft.
  own.finished.finally(() => { if (own === moving) { to.style.viewTransitionName = ""; root.classList.remove("is-gliding"); then?.(); } });
}

function close() {
  removeEventListener("resize", fit);
  glide($(".try-device", box), origin, () => {
    document.documentElement.classList.remove("is-trying");
    box.close();
    frame?.remove(); // de app stopt, en begint de volgende keer weer vooraan
    frame = null;
  });
}

const phone = $(".lead .device");
const canOpen = !!globalThis.HTMLDialogElement?.prototype.showModal;
for (const link of $$("[data-proef]")) link.addEventListener("click", (event) => {
  // Een oudere browser, of iemand die een nieuw tabblad wil: dan opent de link de app op een eigen pagina.
  if (!canOpen || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  open(phone);
});
if (canOpen) phone?.firstElementChild.addEventListener("click", () => open(phone));
