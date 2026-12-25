// Zoeken in een lijst uitklappers (/vragen en /wat-betekent): je ziet wat past terwijl je typt, het onderwerp waar je bent licht
// op, en elke regel heeft een eigen adres (/vragen#gratis). Op het formulier staat hoe een regel heet: data-one en data-many.
// Wat je typt, blijft in je browser. Zonder dit script staat alles er ook.

import { $, $$, glide, send } from "/assets/site/site.js?v=6134dcc7f6";

const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'‑&-]/g, "");
const asks = $$(".ask-body details").map((details) => ({
  details,
  words: ` ${plain(`${details.dataset.woorden} ${details.textContent}`).replace(/\s+/g, " ")}`,
}));
const groups = $$("[data-group]"), form = $("[data-search]"), { one, many } = form.dataset, field = $("#zoek"), found = $("[data-found]"), topics = $("[data-topics]");

// ---------------------------------------------------------------- zoeken
/** Woorden die bijna overal in staan, zeggen niet waar je naar zoekt. */
const SMALL = new Set("de het een en ik je jij mijn is in op van met voor kan ook er dat dit te wat hoe waar niet of aan bij".split(" "));
function wanted() {
  const all = plain(field.value).split(/[^a-z0-9]+/).filter(Boolean), some = all.filter((word) => !SMALL.has(word));
  // Van een lang woord telt het meervoud ook: "zienswijzen" vindt "zienswijze".
  return (some.length ? some : all).map((word) => (word.length > 6 ? word.replace(/(en|n|s)$/, "") : word));
}

function search() {
  const words = wanted();
  let hits = 0;
  for (const { details, words: text } of asks) {
    const hit = words.every((word) => text.includes(` ${word}`) || (word.length > 3 && text.includes(word)));
    details.hidden = !hit;
    if (hit) hits++;
  }
  for (const group of groups) group.hidden = !$("details:not([hidden])", group);
  $("[data-none]").hidden = hits > 0;
  $("[data-more]").hidden = hits === 0;
  $(".ask-clear", form).hidden = !field.value;
  topics.hidden = words.length > 0;
  found.textContent = !words.length ? "" : hits === 1 ? `1 ${one} gevonden` : hits ? `${hits} ${many} gevonden` : "Niets gevonden";
  // Blijft er één over, dan is dat hem: meteen open. Ga je weer terug, dan ook weer dicht.
  for (const { details } of asks) if (details.dataset.self) { details.open = false; delete details.dataset.self; }
  if (words.length && hits === 1) {
    const only = asks.find(({ details }) => !details.hidden).details;
    if (!only.open) { only.open = true; only.dataset.self = "1"; }
  }
  mark(words);
  if (!words.length) spot();
}

/** Kleurt de gevonden woorden, zonder iets aan de tekst te veranderen. Oudere browsers slaan dit over. */
function mark(words) {
  if (!("highlights" in CSS)) return;
  const ranges = [];
  if (words.length) for (const { details } of asks) {
    if (details.hidden) continue;
    const walker = document.createTreeWalker(details, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode, text = node.data.toLowerCase().normalize("NFC");
      for (const word of words) for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) {
        if (word.length < 4 && /[a-z0-9]/.test(text[at - 1] ?? "")) continue;
        const range = new Range();
        range.setStart(node, at);
        range.setEnd(node, Math.min(node.length, at + word.length));
        ranges.push(range);
      }
    }
  }
  CSS.highlights.set("gezocht", new Highlight(...ranges));
}

field.addEventListener("input", search);
form.addEventListener("reset", () => { setTimeout(() => { search(); field.focus(); }); });
form.addEventListener("submit", (event) => {
  event.preventDefault();
  field.blur(); // op een telefoon gaat het toetsenbord dan weg en zie je de antwoorden
});

// ---------------------------------------------------------------- een eigen adres per regel
/** Laat de regel uit het adres zien, open. */
function fromAddress() {
  const id = location.hash.slice(1), target = asks.find(({ details }) => details.id === id)?.details;
  if (!target) return;
  if (field.value) { field.value = ""; search(); }
  target.open = true;
  target.scrollIntoView({ block: "center" });
}
for (const { details } of asks) $("summary", details).addEventListener("click", () => {
  if (details.open) return;
  history.replaceState(null, "", `#${details.id}`);
  send("web_demo_tapped", { demo: one, [one]: details.id });
});
addEventListener("hashchange", fromAddress);
fromAddress();

// ---------------------------------------------------------------- het onderwerp waar je bent
const links = $$("a", topics);
let here = groups[0];
function spot(group = here) {
  here = group;
  for (const link of links) link.toggleAttribute("aria-current", link.hash === `#${group.id}`);
  glide(topics, links.find((link) => link.hash === `#${group.id}`));
}
new ResizeObserver(() => { if (!topics.hidden) spot(); }).observe(topics);
const watcher = new IntersectionObserver((entries) => {
  const now = entries.filter((entry) => entry.isIntersecting).pop();
  if (now) spot(now.target);
}, { rootMargin: "-22% 0px -70% 0px" });
for (const group of groups) watcher.observe(group);
