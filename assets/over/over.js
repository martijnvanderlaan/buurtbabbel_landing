// /over: vier activiteiten schuiven van vier sites naar één lijst, je kiest een plaats en ziet welke sites we daar lezen, en je
// kopieert de tekst voor een krant of nieuwsbrief. We tellen alleen wat iemand kiest, en dat iemand kopieert. Zonder script staat
// alles er ook: de lijst, alle plaatsen en beide teksten.

import { $, $$, calm, send, toggle, whenSeen } from "/assets/site/site.js?v=6134dcc7f6";
import { copies, flash } from "/assets/site/vel.js?v=8928efaff6";
import "/assets/site/toestel.js?v=1abe95b366";

const EASE = "cubic-bezier(.05, .7, .1, 1)", MOVE = { duration: 480, easing: "cubic-bezier(.3, 0, .1, 1)" };
/** Laat van [all] alleen [now] zien. Ze liggen op dezelfde plek, dus er verspringt niets. */
const only = (all, now) => { for (const one of all) one.classList.toggle("is-now", one === now); };
const press = (buttons, now) => { for (const button of buttons) toggle(button, button === now); };

// ---------------------------------------------------------------- vier sites, één lijst
const gather = $("[data-gather]");
if (gather) {
  const buttons = $$(".gather-pick button", gather), card = $(".gather-card", gather), day = $(".gather-day", gather);
  const rows = $$("li", gather).map((row) => ({ row, words: $(".gather-words", row), site: $(".gather-site", row), from: $(".gather-from", row) }));
  const isTogether = () => gather.classList.contains("is-together");
  const top = (node) => node.getBoundingClientRect().top;
  const look = () => rows.map(({ row, words }) => ({ row: top(row), words: top(words) }));

  /** Zet de kaarten bij elkaar of los. Alles schuift van waar het stond naar waar het hoort. */
  const put = (together) => {
    if (together === isTogether()) return;
    const old = look(), high = card.offsetHeight;
    gather.classList.toggle("is-together", together);
    press(buttons, buttons[together ? 1 : 0]);
    // De kaart eronder blijft even hoog, dus de pagina verspringt niet.
    card.style.minHeight = "";
    card.style.minHeight = `${Math.max(high, card.offsetHeight)}px`;
    if (calm.matches) return;
    look().forEach((now, index) => {
      const { row, words, site, from } = rows[index], moved = old[index].row - now.row;
      row.animate([{ transform: `translateY(${moved}px)` }, { transform: "none" }], MOVE);
      words.animate([{ transform: `translateY(${old[index].words - now.words - moved}px)` }, { transform: "none" }], MOVE);
      // De naam van de site staat boven de activiteit, of achter de tijd. Hij komt op zijn plek op als de rest er bijna is.
      (together ? from : site).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 240, easing: "linear", fill: "backwards" });
    });
    // De dag schuift achter de eerste activiteit vandaan.
    if (together) day.animate([{ transform: "translateY(100%)" }, { transform: "none" }], MOVE);
  };

  let chosen = false;
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    chosen = true;
    put(index === 1);
    send("web_demo_tapped", { demo: "vier_sites", samen: index === 1 });
  }));
  // Eerst zie je ze los, dan komen ze vanzelf bij elkaar. Wie minder beweging wil, kiest zelf.
  whenSeen([gather], 0.6, () => { if (!calm.matches) setTimeout(() => { if (!chosen) put(true); }, 1400); });
  let wide = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== wide) { wide = innerWidth; card.style.minHeight = ""; } });
}

// ---------------------------------------------------------------- welke sites
const towns = $$("[data-towns] button"), lists = $$("[data-sites] > li");
towns.forEach((town, index) => town.addEventListener("click", () => {
  if (lists[index].classList.contains("is-now")) return;
  press(towns, town);
  only(lists, lists[index]);
  send("web_demo_tapped", { demo: "sites", plaats: town.textContent });
  if (calm.matches) return;
  $$(".sites-names li", lists[index]).forEach((name, turn) => name.animate([{ opacity: 0.1, transform: "translateY(.5rem)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: turn * 18, easing: EASE, fill: "backwards" }));
}));

// ---------------------------------------------------------------- van wie
// Het logo praat even als je het ziet (assets/stijl/kop.js zet het daarna weer stil).
whenSeen($$("[data-us]"), 0.8, (us) => { if (!calm.matches) $(".bb-wordmark", us).classList.add("is-talking"); });

// ---------------------------------------------------------------- tekst om over te nemen
for (const [index, piece] of $$("[data-piece]").entries()) {
  const button = $("[data-copy-text]", piece), lines = $$("p", piece);
  button.hidden = false;
  copies(button, () => lines.map((line) => line.textContent.trim()).join("\n\n"), piece, () => {
    lines.forEach(flash);
    $("[data-said]").textContent = "Gekopieerd";
    send("web_demo_tapped", { demo: "pers_tekst", lengte: index === 0 ? "kort" : "langer" });
  });
}
