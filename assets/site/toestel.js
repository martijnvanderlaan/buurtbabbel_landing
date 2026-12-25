// Een telefoon op de pagina laat één ding tegelijk zien: een scherm van de app of een filmpje. Staat er een lijstje naast
// ([data-shots]), dan kies je daar wat hij laat zien.
//
// Een filmpje speelt één keer als je het ziet, stopt als je doorloopt en blijft op het laatste beeld staan. Met de knop zet je
// het stil of speel je het opnieuw. Wie minder beweging of minder data wil, ziet het eerste beeld en kiest zelf. Zonder script
// staat dat eerste beeld er ook, met het lijstje als gewone tekst ernaast.

import { $, $$, calm, glide, send } from "/assets/site/site.js?v=442a9036c3";

const dark = matchMedia("(prefers-color-scheme: dark)");
const quiet = () => calm.matches || !!navigator.connection?.saveData;
const WORDS = { speelt: "Zet het filmpje stil", stil: "Speel het filmpje af", klaar: "Speel het filmpje opnieuw af" };
const icon = (name) => `<svg class="bb-icon film-${name}" viewBox="0 0 24 24" aria-hidden="true">${{
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<rect x="6" y="4.500" width="4" height="15" rx="1"/><rect x="14" y="4.500" width="4" height="15" rx="1"/>',
  again: '<path d="M3 12a9 9 0 1 0 9-9 9.750 9.750 0 0 0-6.740 2.740L3 8"/><path d="M3 3v5h5"/>',
}[name]}</svg>`;

class Device {
  constructor(figure) {
    this.figure = figure;
    this.frames = $$(".frame", figure);
    this.now = this.frames[0];
    this.own = false; // iemand bediende hem zelf: dan begint er niets meer vanzelf
    if (!this.frames.some((frame) => frame.dataset.film)) return;
    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.className = "film-button";
    this.button.innerHTML = `<svg class="film-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.500" pathLength="100"/></svg>${icon("play")}${icon("pause")}${icon("again")}`;
    this.button.addEventListener("click", () => {
      this.own = true;
      if (this.is === "speelt") this.stop();
      else this.play();
      send("web_demo_tapped", { demo: "film", film: this.now.dataset.name, is: this.is });
    });
    figure.append(this.button);
    this.say("stil");
  }

  say(is) {
    this.is = is;
    if (!this.button) return;
    this.button.hidden = !this.now.dataset.film;
    this.button.dataset.is = is;
    this.button.setAttribute("aria-label", `${WORDS[is]}: ${this.now.dataset.name}`);
  }

  /** Alles wat deze telefoon kan laten zien, komt pas binnen als je in de buurt bent. */
  load() {
    for (const image of $$("img", this.figure)) image.loading = "eager";
    if (this.now.dataset.film && !quiet()) this.videoOf(this.now);
  }

  videoOf(frame) {
    if (frame.video) return frame.video;
    const video = frame.video = document.createElement("video");
    const source = () => dark.matches ? frame.dataset.filmDark : frame.dataset.film;
    video.muted = video.playsInline = true;
    video.preload = "auto";
    video.tabIndex = -1;
    video.setAttribute("aria-hidden", "true");
    video.src = source();
    video.addEventListener("timeupdate", () => {
      if (frame !== this.now) return;
      this.button.style.setProperty("--at", String(100 * video.currentTime / (video.duration || 1)));
      this.figure.dispatchEvent(new CustomEvent("filmtijd", { detail: video.currentTime }));
    });
    video.addEventListener("ended", () => { if (frame === this.now) this.say("klaar"); });
    // Pas over het eerste beeld heen als er iets te zien is.
    video.addEventListener("playing", () => { if (!video.isConnected) frame.append(video); });
    dark.addEventListener("change", () => {
      const at = video.currentTime, again = frame === this.now && this.is === "speelt";
      video.src = source();
      video.currentTime = at;
      if (again) this.play();
    });
    return video;
  }

  async play(fromStart = this.is === "klaar") {
    const frame = this.now, video = this.videoOf(frame);
    if (fromStart) video.currentTime = 0;
    this.say("speelt");
    // Een browser mag weigeren, bijvoorbeeld bij een bijna lege batterij. Dan staat de knop er nog.
    await video.play().catch(() => { if (frame === this.now && video.paused) this.say("stil"); });
  }

  stop() {
    this.now.video?.pause();
    if (this.is === "speelt") this.say("stil");
  }

  /** Laat iets anders zien. Het nieuwe komt eroverheen, het oude gaat pas daarna weg: de telefoon is nooit leeg. */
  show(index) {
    const next = this.frames[index], old = this.now;
    if (next === old) { if (next.dataset.film && !calm.matches) this.play(true); return; }
    this.stop();
    this.now = next;
    this.own = true;
    this.say("stil");
    next.hidden = false;
    next.parentNode.append(next);
    const come = calm.matches ? null : next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "linear" });
    const clear = () => { for (const frame of this.frames) if (frame !== this.now) frame.hidden = true; };
    if (come) come.finished.then(clear, () => {}); else clear();
    if (next.dataset.film && !calm.matches) this.play(true);
  }
}

const devices = new Map($$(".device:has(.frame)").map((figure) => [figure, new Device(figure)]));
export const deviceIn = (part) => devices.get($(".device", part));

const near = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) if (isIntersecting) { near.unobserve(target); devices.get(target).load(); }
}, { rootMargin: "70% 0px" });
const watcher = new IntersectionObserver((entries) => {
  for (const { intersectionRatio, target } of entries) {
    const device = devices.get(target);
    if (!device.now.dataset.film) continue;
    if (intersectionRatio >= 0.6 && device.is === "stil" && !device.own && !quiet()) device.play();
    else if (intersectionRatio < 0.2) device.stop();
  }
}, { threshold: [0, 0.2, 0.6] });
for (const figure of devices.keys()) { near.observe(figure); watcher.observe(figure); }

// ---------------------------------------------------------------- het lijstje naast een telefoon
for (const list of $$("[data-shots]")) {
  const device = deviceIn(list.closest("section"));
  // Elke regel wordt een knop. De witte kaart ligt achter de regel die je ziet en schuift mee naar de volgende. Op een telefoon
  // zijn het pillen, en dan staat de uitleg bij wat je ziet er één keer onder.
  const now = document.createElement("p");
  now.className = "bb-meta shots-now";
  now.ariaHidden = "true";
  list.after(now);
  const buttons = [...list.children].map((item, index) => {
    const line = item.firstElementChild, button = document.createElement("button");
    button.type = "button";
    button.className = line.className;
    button.append(...line.childNodes);
    button.setAttribute("aria-pressed", String(index === 0));
    line.replaceWith(button);
    button.addEventListener("click", () => {
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
      place();
      device.show(index);
      send("web_demo_tapped", { demo: "scherm", film: device.now.dataset.name });
    });
    return button;
  });
  const place = () => {
    const chosen = buttons.find((button) => button.getAttribute("aria-pressed") === "true");
    glide(list, chosen);
    now.textContent = $(".bb-meta", chosen).textContent;
  };
  place();
  new ResizeObserver(place).observe(list);
}
