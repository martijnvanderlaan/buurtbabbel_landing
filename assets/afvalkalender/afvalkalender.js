// /afvalkalender: je kiest per soort een dag en hoe vaak, en ziet het meteen in je maand. Wat je kiest staat in het adres, achter
// het hekje: zo kun je de pagina bewaren of doorsturen, en gaat er niets naar een server. Pas als je het agendabestand haalt,
// staat het in het adres daarvan. Hoe een ritme eruitziet, staat in places/afval.php.

import { $, $$, calm, platform, send, toggle } from "/assets/site/site.js?v=176c1af1eb";
import "/assets/site/toestel.js?v=ce7eea2dbe";

const DAYS = ["ma", "di", "wo", "do", "vr", "za"], LONG = ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"];
const NTH = ["eerste", "tweede", "derde", "vierde", "laatste"];
const OUT = "cubic-bezier(.05, .7, .1, 1)";

// Een dag is een heel getal: zo heeft de zomertijd er niets over te zeggen.
const number = (date) => Date.parse(date) / 864e5, text = (day) => new Date(day * 864e5).toISOString().slice(0, 10);
const weekday = (day) => (day + 3) % 7; // 0 is maandag
const words = (day, options) => new Intl.DateTimeFormat("nl-NL", { ...options, timeZone: "UTC" }).format(day * 864e5);
const and = (list) => list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} en ${list.at(-1)}`;
const large = (line) => line[0].toUpperCase() + line.slice(1);

const waste = $("[data-waste]"), calendar = $("[data-calendar]"), get = $("[data-get]"), note = $("[data-note]");
const now = new Date(), today = Math.max(number(calendar.dataset.today), Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5), until = number(calendar.dataset.until);
// Na tien uur is de wagen meestal geweest: dan gaat het over de keer erna. Zo doet de app het ook.
const soon = now.getHours() < 10 ? today : today + 1;
const months = $$(".month", calendar), cells = $$("[data-day]", calendar).map((cell) => ({ cell, day: number(cell.dataset.day), bins: $(".bins", cell) }));
const names = Object.fromEntries($$("[data-kind]", waste).map((part) => [part.dataset.kind, $(".bb-line-label", part).textContent]));

/** Wat er per soort is gekozen: de dagen, hoe vaak ("1" tot en met "4" weken, of "m1" tot en met "m5") en één dag waarop het valt. */
const rules = new Map(Object.keys(names).map((kind) => [kind, { days: [], every: "1", from: 0 }]));
const chosen = () => [...rules].filter(([, rule]) => rule.days.length);

// ---------------------------------------------------------------- rekenen
function falls({ days, every, from }, day) {
  if (!days.includes(weekday(day))) return false;
  if (every === "1") return true;
  if (every[0] !== "m") return (day - from) % (7 * every) === 0;
  const [date, week] = [+text(day).slice(8), +every[1]];
  return week === 5 ? text(day + 7).slice(5, 7) !== text(day).slice(5, 7) : Math.ceil(date / 7) === week;
}
function following(rule) {
  for (let day = soon; day <= until; day++) if (falls(rule, day)) return day;
  return null;
}
const code = ({ days, every, from }) => days.map((day) => DAYS[day]).join("-") + (every === "1" ? "" : every[0] === "m" ? `.${every}` : `.${every}.${text(from).replaceAll("-", "")}`);
function read(kind, value) {
  const [, days, every, from, nth] = value.match(/^((?:ma|di|wo|do|vr|za)(?:-(?:ma|di|wo|do|vr|za))*)(?:\.(?:([234])\.(\d{8})|(m[1-5])))?$/) ?? [];
  if (!days) return;
  const rule = { days: [...new Set(days.split("-").map((day) => DAYS.indexOf(day)))], every: every ?? nth ?? "1", from: from ? number(from.replace(/(....)(..)(..)/, "$1-$2-$3")) : 0 };
  if (rule.every !== "1") rule.days.length = 1;
  if (!from || weekday(rule.from) === rule.days[0]) rules.set(kind, rule);
}
function rhythm({ days, every, from }) {
  const day = LONG[days[0]];
  if (every === "1") return `Elke ${and(days.map((one) => LONG[one]))}`;
  if (every[0] === "m") return `Elke ${NTH[every[1] - 1]} ${day} van de maand`;
  return every === "2" ? `Om de week op ${day}` : `Elke ${every} weken op ${day}`;
}

// ---------------------------------------------------------------- laten zien
let shown = months.findIndex((month) => !month.hidden);
function turnTo(index) {
  const step = (by) => $(`[data-step="${by}"]`, calendar);
  shown = Math.max(0, Math.min(index, months.length - 1));
  months.forEach((month, at) => { month.hidden = at !== shown; });
  $("[data-month-name]", calendar).textContent = $("caption", months[shown]).textContent;
  step(-1).disabled = shown === 0;
  step(1).disabled = shown === months.length - 1;
  warn();
}

/** Een ophaaldag op een feestdag in de maand die je ziet: dan komt de wagen vaak op een andere dag. */
function warn() {
  const month = months[shown].dataset.month;
  const lines = cells.filter(({ cell, bins }) => cell.dataset.feast && cell.dataset.day.startsWith(month) && $(".bin:not(.is-example)", bins))
    .map(({ cell, day }) => `${words(day, { day: "numeric", month: "long" })} is ${cell.dataset.feast}`);
  note.hidden = !lines.length;
  if (lines.length) note.textContent = `Let op: ${and(lines)}. Vaak wordt er dan op een andere dag opgehaald.`;
}

function bin(kind, name) {
  const icon = $(`[data-kind="${kind}"] summary .bin`, waste).cloneNode(true);
  icon.classList.remove("bin-off");
  if (name) { icon.removeAttribute("aria-hidden"); icon.setAttribute("role", "img"); icon.setAttribute("aria-label", name); }
  return icon;
}

/** Zet in elke dag wat er wordt opgehaald. Wat blijft, blijft staan; wat nieuw is, valt op zijn plek. */
function fill() {
  const all = chosen(), fresh = [];
  for (const { cell, day, bins } of cells) {
    const wanted = day < soon ? [] : all.filter(([, rule]) => falls(rule, day)).map(([kind]) => kind);
    const had = new Map($$(".bin", bins).map((one) => [one.classList[1].slice(4), one]));
    for (const [kind, one] of had) if (!wanted.includes(kind)) one.remove();
    bins.append(...wanted.map((kind) => {
      if (had.has(kind)) return had.get(kind);
      const one = bin(kind, names[kind]);
      if (!cell.closest("[hidden]")) fresh.push(one);
      return one;
    }));
    cell.classList.toggle("is-clash", !!cell.dataset.feast && wanted.length > 0);
  }
  if (!calm.matches) fresh.forEach((one, index) => one.animate([{ opacity: 0, transform: "translateY(-.625rem) scale(.6)" }, {}], { duration: 360, delay: index * 28, easing: OUT, fill: "backwards" }));
}

function tell() {
  const all = chosen(), next = Math.min(...all.map(([, rule]) => following(rule) ?? Infinity));
  if (!Number.isFinite(next)) return;
  const kinds = all.filter(([, rule]) => falls(rule, next)).map(([kind]) => kind), line = $("[data-next]", calendar), label = $("[data-next-label]", calendar);
  const when = `Volgende keer: ${next === today ? "vandaag" : next === today + 1 ? "morgen" : words(next, { weekday: "long", day: "numeric", month: "long" })}`;
  if (label.textContent === when && line.textContent === kinds.map((kind) => names[kind]).join("")) return; // dan leest een schermlezer het niet nog eens voor
  label.textContent = when;
  line.replaceChildren(...kinds.map((kind) => {
    const one = document.createElement("span");
    one.append(bin(kind), names[kind]);
    return one;
  }));
}

/** Zet de knoppen, de regels en het adres goed. */
function show() {
  for (const part of $$("[data-kind]", waste)) {
    const kind = part.dataset.kind, rule = rules.get(kind), on = rule.days.length > 0;
    for (const button of $$("[data-day-code]", part)) toggle(button, rule.days.includes(DAYS.indexOf(button.dataset.dayCode)));
    for (const button of $$("[data-every]", part)) toggle(button, button.dataset.every[0] === rule.every[0] && (rule.every[0] === "m" || button.dataset.every === rule.every));
    const line = $("[data-rhythm]", part);
    line.dataset.empty ??= line.textContent;
    line.textContent = on ? rhythm(rule) : line.dataset.empty;
    $("summary .bin", part).classList.toggle("bin-off", !on);
    $("[data-clear]", part).hidden = !on;
    which(part, rule);
  }
  const all = chosen(), address = new URLSearchParams(all.map(([kind, rule]) => [kind, code(rule)]));
  get.hidden = !all.length;
  history.replaceState(null, "", all.length ? `#${address}` : location.pathname);
  address.set("op", $('[data-remind][aria-pressed="true"]', get).dataset.remind);
  $("[data-ics]", get).href = `/afvalkalender.ics?${address}`;
  if (!all.length) $("[data-next-label]", calendar).textContent = "Kies een dag";
  $("[data-next]", calendar).hidden = !all.length;
  fill();
  tell();
  warn();
}

/** De derde vraag: bij om de week wanneer de volgende keer is, bij eens per maand de hoeveelste. */
function which(part, rule) {
  const box = $("[data-which]", part), [day] = rule.days, monthly = rule.every[0] === "m";
  box.hidden = day === undefined || rule.every === "1";
  if (box.hidden) return;
  const first = soon + (day - weekday(soon) + 7) % 7;
  $("legend", box).textContent = monthly ? `Welke ${LONG[day]} van de maand?` : "Wanneer is de volgende keer?";
  const options = monthly ? NTH.map((name, index) => [large(name), `m${index + 1}`, rule.every === `m${index + 1}`])
    : Array.from({ length: +rule.every }, (_, index) => first + 7 * index).map((date) => [words(date, { day: "numeric", month: "long" }), date, falls(rule, date)]);
  const list = $(".bb-pills", box), same = list.children.length === options.length && options.every(([label], index) => list.children[index].textContent === label);
  if (!same) {
    list.replaceChildren(...options.map(([label, value]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bb-pill";
      button.textContent = label;
      button.dataset.value = value;
      return button;
    }));
  }
  options.forEach(([, , on], index) => toggle(list.children[index], on));
}

// ---------------------------------------------------------------- kiezen
waste.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const kind = button.closest("[data-kind]").dataset.kind, rule = rules.get(kind), { dayCode, every, value } = button.dataset;
  const near = () => soon + (rule.days[0] - weekday(soon) + 7) % 7;
  if (dayCode) {
    const day = DAYS.indexOf(dayCode);
    // Elke week kan op meer dagen. Bij elk ander ritme hoort één dag.
    if (rule.days.includes(day)) rule.days = rule.days.filter((one) => one !== day);
    else rule.days = rule.every === "1" ? [...rule.days, day].sort() : [day];
    if (rule.days.length) rule.from = near();
  } else if (every) {
    rule.every = every;
    if (every !== "1") rule.days.length = Math.min(rule.days.length, 1);
    if (rule.days.length) rule.from = near();
  } else if (value) {
    if (value[0] === "m") rule.every = value; else rule.from = +value;
  } else {
    rules.set(kind, { days: [], every: "1", from: 0 });
    $("summary", button.closest("details")).focus();
  }
  const next = rule.days.length ? following(rule) : null;
  // Is er in deze maand niets van te zien, dan bladert hij naar de maand waar het wel staat.
  if (next !== null && !months[shown].dataset.month.startsWith(text(next).slice(0, 7)) && !cells.some(({ cell, day }) => day >= soon && cell.closest(".month") === months[shown] && falls(rule, day))) turnTo(months.findIndex((month) => month.dataset.month === text(next).slice(0, 7)));
  show();
  send("web_demo_tapped", { demo: "afval", kind, every: rule.every, on: rule.days.length > 0 });
});

for (const button of $$("[data-step]", calendar)) button.addEventListener("click", () => {
  turnTo(shown + +button.dataset.step);
  months[shown].classList.remove("is-new");
  void months[shown].offsetWidth;
  months[shown].classList.add("is-new");
});
for (const button of $$("[data-remind]", get)) button.addEventListener("click", () => {
  for (const other of $$("[data-remind]", get)) toggle(other, other === button);
  show();
});
$("[data-ics]", get).addEventListener("click", () => send("web_demo_tapped", { demo: "afval_agenda", kinds: chosen().length, op: $('[data-remind][aria-pressed="true"]', get).dataset.remind }));

// Op een telefoon stuur je hem door, op een computer print je hem.
const pass = $("[data-pass]", get), sharing = platform !== "desktop" && !!navigator.share;
if (sharing) pass.textContent = "Stuur door";
pass.addEventListener("click", () => {
  send("web_demo_tapped", { demo: sharing ? "afval_doorsturen" : "afval_print", kinds: chosen().length });
  if (sharing) navigator.share({ title: "Onze afvalkalender", url: location.href }).catch(() => {});
  else print();
});
// Op papier staat eronder wat de kleuren zijn, en welke dagen je moet nakijken.
addEventListener("beforeprint", () => {
  const clashes = cells.filter(({ cell }) => cell.classList.contains("is-clash")).map(({ cell, day }) => `${words(day, { weekday: "long", day: "numeric", month: "long" })} (${cell.dataset.feast})`);
  $("[data-key]", calendar).replaceChildren(...chosen().map(([kind, rule]) => {
    const line = document.createElement("p"), name = document.createElement("b");
    name.textContent = names[kind];
    line.append(bin(kind), name, ` ${rhythm(rule).toLowerCase()}`);
    return line;
  }), ...(clashes.length ? [Object.assign(document.createElement("p"), { className: "calendar-check", textContent: `Kijk op de site van je gemeente of dit doorgaat: ${and(clashes)}.` })] : []));
});

// Wie een bewaard of doorgestuurd adres opent, ziet zijn eigen kalender.
for (const [kind, value] of new URLSearchParams(location.hash.slice(1))) if (rules.has(kind)) read(kind, value);
turnTo(shown);
if (chosen().length) show();
