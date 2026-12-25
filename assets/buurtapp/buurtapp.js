// /buurtapp: je kiest wat je wilt en ziet welke app past, je vergelijkt de bekende apps, en je maakt een briefje voor in de bus en de
// regels voor je eigen groep (assets/site/briefje.js). Wat je invult blijft op deze pagina: we tellen alleen wat iemand kiest, en dat
// iemand print of kopieert. Zonder script staan alle antwoorden, de tabel, een briefje en de regels er ook.

import { $, $$, calm, send, toggle } from "/assets/site/site.js?v=6134dcc7f6";
import { PURPOSES, groupNames, invite, note, noteText, rules, rulesText } from "/assets/site/briefje.js?v=46b79a0d91";
import { copies, flash } from "/assets/site/vel.js?v=8928efaff6";
import "/assets/site/toestel.js?v=1abe95b366";

/** Laat van [all] alleen [now] zien. Ze liggen op dezelfde plek, dus er verspringt niets. */
const only = (all, now) => { for (const one of all) one.classList.toggle("is-now", one === now); };
const press = (buttons, now) => { for (const button of buttons) toggle(button, button === now); };

// ---------------------------------------------------------------- kies wat je wilt
const wish = $("#wens"), answers = $$("[data-picks] > li"), heard = $("[data-heard]");
wish.addEventListener("change", () => {
  const now = answers[wish.selectedIndex], words = $$("p:not(.pick-wish)", now);
  only(answers, now);
  heard.textContent = words.map((line) => line.textContent).join(". ");
  send("web_demo_tapped", { demo: "wens", wens: wish.value });
  if (calm.matches) return;
  $(".bb-thumb .bb-icon", now).animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.05, .7, .1, 1)" });
  words.forEach((line, index) => line.animate([{ opacity: 0.2, transform: "translateY(.375rem)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: index * 40, easing: "cubic-bezier(.05, .7, .1, 1)", fill: "backwards" }));
});

// ---------------------------------------------------------------- de apps naast elkaar
// Op een telefoon past er één op het scherm. De vragen blijven op hun plek staan, dus je ziet meteen wat er anders is.
const rows = $$("[data-apps] tbody tr"), tabs = $$("[data-app-tabs] button");
for (const [index, tab] of tabs.entries()) tab.addEventListener("click", () => {
  if (rows[index].classList.contains("is-now")) return;
  press(tabs, tab);
  only(rows, rows[index]);
  send("web_demo_tapped", { demo: "buurtapps", app: tab.textContent });
  if (!calm.matches) rows[index].animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 200, easing: "linear" });
});

// ---------------------------------------------------------------- het briefje
const form = $("[data-note]"), slip = $("[data-slip]"), code = $("[data-code]", slip), help = $("[data-link-help]"), names = $("[data-names]"), list = $("[data-rules]");
const parts = Object.fromEntries($$("[data-part]", slip).map((part) => [part.dataset.part, part]));
/** Wat er is ingevuld. [own] is waar zodra iemand zelf een naam voor de groep typt: dan verzinnen wij er geen meer. */
const now = { group: "", purposes: ["vragen", "lenen", "samen"], link: "", who: "", own: false };
// Op papier staan er twee op een vel.
const twin = Object.assign(document.createElement("div"), { className: "sheet slip slip-twin", ariaHidden: "true" });
slip.after(twin);

let drawn = null;
/** De QR-code van [url]. Het script ervoor halen we pas als er een link is. */
async function draw(url) {
  drawn = url;
  if (!url) { code.classList.remove("is-on"); return; }
  if (!globalThis.qrcode) await new Promise((done, fail) => document.head.append(Object.assign(document.createElement("script"), { src: "/assets/share/qrcode.min.js", onload: done, onerror: fail })));
  if (drawn !== url) return;
  const qr = globalThis.qrcode(0, "M");
  qr.addData(url);
  qr.make();
  code.innerHTML = `<div><div class="slip-qr">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div></div>`;
  $("svg", code).setAttribute("aria-label", "QR-code met de link naar je groep");
  code.hidden = false;
  // Eerst is er geen ruimte voor, dan schuift hij open.
  void code.offsetHeight;
  code.classList.add("is-on");
  twin.replaceChildren(...[...slip.children].map((part) => part.cloneNode(true)));
}

const put = (node, value) => {
  const text = typeof value === "string" ? value : value.mist, empty = typeof value !== "string";
  if (node.textContent === text && !!node.firstElementChild === empty) return;
  node.replaceChildren(empty ? Object.assign(document.createElement("mark"), { textContent: text }) : text);
  if (!empty && write.done) flash(node);
};
function write() {
  const { kop, regels, code: url } = note(now);
  put(parts.kop, kop);
  for (const [name, value] of regels) if (name !== "groet") put(parts[name], value);
  // Kwam het script niet binnen, dan proberen we het bij de volgende letter nog eens.
  if (url !== drawn) draw(url).catch(() => { if (drawn === url) drawn = null; });
  const old = new Map([...list.children].map((line) => [line.textContent, line]));
  list.replaceChildren(...rules(now).map((rule) => {
    const line = old.get(rule) ?? Object.assign(document.createElement("li"), { textContent: rule });
    if (!old.has(rule) && write.done) requestAnimationFrame(() => flash(line));
    return line;
  }));
  twin.replaceChildren(...[...slip.children].map((part) => part.cloneNode(true)));
  write.done = true;
}

/** Namen om uit te kiezen, gemaakt van de naam van de straat. Tot iemand er een kiest of typt, is het de eerste. */
function suggest() {
  const wanted = groupNames(form.elements.street.value);
  names.hidden = !wanted.length;
  names.replaceChildren(...wanted.map((name) => {
    const button = Object.assign(document.createElement("button"), { type: "button", className: "bb-pill", textContent: name });
    button.addEventListener("click", () => { now.own = false; pick(name); write(); });
    return button;
  }));
  if (!now.own) pick(wanted[0] ?? "");
}
function pick(name) {
  now.group = form.elements.group.value = name;
  mark();
}
const mark = () => { for (const button of names.children) toggle(button, button.textContent === now.group.trim()); };

const HELP = help.textContent;
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.matches("input")) event.target.blur(); });
form.addEventListener("input", ({ target }) => {
  if (target.name === "street") suggest();
  if (target.name === "group") { now.group = target.value; now.own = !!target.value.trim(); mark(); }
  if (target.name === "who") now.who = target.value;
  if (target.name === "link") {
    now.link = target.value;
    const found = invite(now.link);
    help.textContent = found ? `Dit is een link van ${found.app}. De QR-code staat op je briefje.` : now.link.trim().length > 12 ? "Dit is geen link om bij een groep te komen. Die begint met chat.whatsapp.com." : HELP;
  }
  write();
});
$("[data-purposes]").append(...Object.entries(PURPOSES).map(([name, [label]]) => {
  const button = Object.assign(document.createElement("button"), { type: "button", className: "bb-pill", textContent: label });
  toggle(button, now.purposes.includes(name));
  button.addEventListener("click", () => {
    now.purposes = toggle(button) ? [...now.purposes, name] : now.purposes.filter((one) => one !== name);
    write();
  });
  return button;
}));

// ---------------------------------------------------------------- het briefje of de regels, printen en kopiëren
const sheets = $$("[data-sheet]"), views = $$("[data-sheets] button");
for (const view of views) view.addEventListener("click", () => {
  const sheet = sheets.find((one) => one.dataset.sheet === view.value);
  if (sheet.classList.contains("is-now")) return;
  press(views, view);
  only(sheets, sheet);
  if (!calm.matches) sheet.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 200, easing: "linear" });
});
const done = (op) => send("web_demo_tapped", { demo: "briefje", op, code: !!drawn });
copies($('[data-take="note"]'), () => noteText(now), slip, () => done("kopie"));
copies($('[data-take="rules"]'), () => rulesText(now), list, () => done("regels"));
// Alleen met deze knop print je het briefje. Print iemand de pagina zelf, dan komt de hele pagina op papier.
const root = document.documentElement, paper = Object.assign(document.createElement("style"), { textContent: "@page { size: A4 portrait; margin: 0 }" }), title = document.title;
$("[data-print]").addEventListener("click", () => {
  done("print");
  for (const motion of slip.closest("[data-sheet]").getAnimations({ subtree: true })) motion.finish();
  root.classList.add("prints-slip");
  document.head.append(paper);
  document.title = now.group.trim() || "Briefje voor de buurt";
  print();
});
addEventListener("afterprint", () => {
  root.classList.remove("prints-slip");
  paper.remove();
  document.title = title;
});

form.hidden = $("[data-sheets]").hidden = false;
for (const part of $$("[data-do]")) part.hidden = false;
suggest();
write();
