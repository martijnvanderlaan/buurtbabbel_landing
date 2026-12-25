// /organisatoren: je typt hoe je activiteit heet en ziet hem in de app staan, en je krijgt de code voor je eigen pagina
// (assets/site/evenement.js). Wat je invult blijft op deze pagina: we tellen alleen dat iemand het probeert, kopieert of doormailt.
// Zonder script staan een voorbeeld en de code om zelf in te vullen er ook.

import { $, $$, calm, send, toggle } from "/assets/site/site.js?v=6134dcc7f6";
import { eventCode, eventData, kindOf } from "/assets/site/evenement.js?v=4fcf04ebf1";
import "/assets/site/toestel.js?v=1abe95b366";

const form = $("[data-event]"), peep = $("[data-peep]"), code = $("[data-code]"), gaps = $("[data-gaps]");
const short = $("#hoe-heet"), long = form.elements.name;
/** Wat er is ingevuld. De namen zijn die van de velden. */
const now = { name: "", date: "", from: "", until: "", place: "", street: "", town: "", url: "", off: false };

// ---------------------------------------------------------------- in de app
/** Hoe de app een soort laat zien: de kleur van het vlak en het icoon (BB_TILES in places/html.php). */
const TILES = { muziek: ["violet", "music"], kinderen: ["sun", "baby"], sport: ["coral", "trophy"], cultuur: ["sky", "palette"], markt: ["orange", "shopping-bag"], etendrinken: ["pink", "utensils"], buiten: ["green", "trees"], "": ["teal", "calendar-days"] };
const title = $("[data-name]", peep), tile = $("[data-tile]", peep), example = title.textContent;
let kind = "";

/** Wat je net invulde licht even op: zo zie je waar het terechtkomt. */
function flash(node) {
  if (calm.matches) return;
  for (const old of node.getAnimations()) old.cancel();
  const marker = getComputedStyle($(".sheet")).getPropertyValue("--marker");
  node.animate([{ backgroundColor: marker }, { backgroundColor: marker, offset: 0.5 }, { backgroundColor: "transparent" }], { duration: 1400, easing: "linear" });
}
function show() {
  const name = now.name.trim() || example, next = kindOf(name);
  if (title.textContent !== name) {
    title.textContent = name;
    flash(title);
  }
  if (next === kind) return;
  kind = next;
  const [colour, icon] = TILES[kind];
  tile.className = `bb-thumb bb-kind-${colour}`;
  $("use", tile).setAttribute("href", `#i-${icon}`);
  if (!calm.matches) tile.firstElementChild.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.05, .7, .1, 1)" });
}

const go = $("[data-go]", peep);
go.addEventListener("click", () => {
  go.setAttribute("aria-label", toggle(go) ? "Je gaat" : "Ik ga");
  send("web_demo_tapped", { demo: "activiteit", op: "ga" });
});

// ---------------------------------------------------------------- de code
/** Wat er in elk geval in moet, hoe het heet als het nog mist, en wat er dan in de code staat. */
const NEEDED = { name: ["hoe het heet", "Naam van je activiteit"], date: ["de dag", "2027-06-26"], place: ["waar het is", "Naam van de plek"], town: ["de stad of het dorp", "Stad of dorp"] };
/** Bij welk veld een regel van de code hoort. Aan de spaties ervoor zie je welke "name" het is. */
const FIELD = { '  "name"': "name", '  "startDate"': "date", '  "endDate"': "date", '    "name"': "place", '      "streetAddress"': "street", '      "addressLocality"': "town" };
const missing = () => Object.keys(NEEDED).filter((key) => !(now[key].trim() || (key === "place" && now.street.trim())));

let lines = new Map();
function write() {
  const open = missing(), values = { ...now, ...Object.fromEntries(open.map((key) => [key, NEEDED[key][1]])) };
  const first = !lines.size, old = lines;
  lines = new Map();
  code.replaceChildren(...eventCode(eventData(values)).split("\n").map((text) => {
    const [, start = text, value, end = ""] = text.match(/^( *"[^"]+": ")(.*)(",?)$/) ?? [], key = start.replace(/: "$/, "");
    const line = Object.assign(document.createElement("span"), { className: "line" });
    line.style.setProperty("--in", text.match(/^ */)[0].length);
    line.append(start.trimStart());
    if (value === undefined) return line;
    const part = Object.assign(document.createElement(open.includes(FIELD[key]) ? "mark" : "span"), { textContent: value });
    if (part.localName === "span") part.dataset.value = "";
    line.append(part, end);
    lines.set(key, part);
    if (!first && part.localName === "span" && old.get(key)?.textContent !== value) requestAnimationFrame(() => flash(part));
    return line;
  }));
  gaps.hidden = true;
  return open;
}

/** Is er nog iets nodig, dan zeggen we wat, en sta je in het eerste veld dat leeg is. */
function ready() {
  const open = missing();
  if (!open.length) return true;
  const words = open.map((key) => NEEDED[key][0]);
  gaps.textContent = `Vul eerst nog in: ${words.length > 1 ? `${words.slice(0, -1).join(", ")} en ` : ""}${words.at(-1)}.`;
  gaps.hidden = false;
  form.elements[open[0]].focus();
  return false;
}

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", ({ target }) => {
  if (!target.name || (target.type === "date" && !target.validity.valid)) return;
  now[target.name] = target.value;
  if (target === long) short.value = target.value.slice(0, short.maxLength);
  show();
  write();
});
let tried = false;
short.addEventListener("input", () => {
  now.name = long.value = short.value;
  show();
  write();
  if (!tried) send("web_demo_tapped", { demo: "activiteit", op: "naam" });
  tried = true;
});
short.addEventListener("keydown", ({ key }) => { if (key === "Enter") short.blur(); });

const states = $$("[data-on] button", form);
for (const button of states) button.addEventListener("click", () => {
  for (const other of states) toggle(other, other === button);
  now.off = !!button.value;
  write();
});

const text = () => eventCode(eventData(now)), copy = $("[data-copy-code]");
copy.addEventListener("click", async () => {
  if (!ready()) return;
  try { await navigator.clipboard.writeText(text()); }
  catch {
    // Zonder toestemming voor het klembord: selecteren wat er staat, dan kan het ook met de hand.
    getSelection().selectAllChildren(code);
    if (!document.execCommand("copy")) return;
  }
  copy.textContent = "Gekopieerd";
  clearTimeout(copy.timer);
  copy.timer = setTimeout(() => { copy.textContent = "Kopieer de code"; }, 2500);
  send("web_demo_tapped", { demo: "activiteit", op: "kopie" });
});
$("[data-forward]").addEventListener("click", () => {
  if (!ready()) return;
  const name = now.name.trim(), words = `Hoi,\n\nWil je deze code op de pagina van ${name} zetten? Bezoekers zien er niets van. Apps en zoekmachines lezen zo de goede dag, tijd en plek.\n\n${text()}\n\nGroet,\n`;
  location.href = `mailto:?subject=${encodeURIComponent(`Code voor de pagina van ${name}`)}&body=${encodeURIComponent(words)}`;
  send("web_demo_tapped", { demo: "activiteit", op: "mail" });
});

form.hidden = go.hidden = $("[data-peep-ask]").hidden = $("[data-code-do]").hidden = false;
write();
