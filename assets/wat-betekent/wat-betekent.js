// /wat-betekent: plak een bericht van de gemeente en je ziet wat het in het kort zegt, tot wanneer je kunt reageren (assets/site/lees.js)
// en wat elk woord betekent. De uitleg van een woord komt uit de lijst op de pagina. Wat je plakt blijft hier: we tellen alleen hoe
// ver zo'n bericht is, zoals "verleend". Zonder script zijn de woorden links naar de lijst.

import { $, $$, calm, send, toggle, whenSeen } from "/assets/site/site.js?v=6134dcc7f6";
import { between, inWords, plus, today, withYear } from "/assets/site/termijn.js?v=181349cfb3";
import { clean, letterUrl, read } from "/assets/site/lees.js?v=7054ab0869";
import "/assets/site/toestel.js?v=1abe95b366";
import "/assets/site/zoek.js?v=2561743c3f";

const card = $("[data-reader]"), result = $("[data-result]", card), box = $("[data-text]", card), means = $("[data-means]", card), heard = $("[data-heard]", card);
const paste = $("[data-paste]", card), field = $("textarea", paste), modes = $$("[data-modes] button", card);
const make = (tag, props = {}, ...inside) => { const node = Object.assign(document.createElement(tag), props); node.append(...inside); return node; };
const icon = (name) => { const drawing = make("span"); drawing.innerHTML = `<svg class="bb-icon" aria-hidden="true"><use href="#i-${name}"/></svg>`; return drawing.firstChild; };

// ---------------------------------------------------------------- in het kort
const SHORT = {
  aanvraag: ["Iemand vraagt of iets mag", "Er is nog niets besloten, dus bezwaar maken kan nog niet. Je kunt de gemeente wel om de tekeningen vragen."],
  verlengd: ["De gemeente neemt meer tijd", "Er is nog niets besloten, dus bezwaar maken kan nog niet."],
  "buiten-behandeling": ["De gemeente beslist hier niet over", "De aanvraag was niet compleet. Je hoeft niets te doen."],
  ontwerp: ["Zo wil de gemeente besluiten", "Het staat nog niet vast."],
  verleend: ["Het mag", "De gemeente geeft toestemming."],
  geweigerd: ["Het mag niet", "De gemeente geeft geen toestemming. Je hoeft niets te doen."],
  besluit: ["De gemeente heeft beslist", ""],
  melding: ["Iemand laat weten dat er iets gaat gebeuren", "De gemeente neemt er geen besluit over. Bezwaar maken kan dus niet."],
  voornemen: ["De gemeente is iets van plan", "In het bericht staat hoe je kunt reageren."],
};

/** Wat een bericht zegt: een kop, een paar zinnen, en de knop waarmee je iets kunt doen. */
function inShort(got) {
  const { state, decided, court, traffic, asked, last, safe } = got, over = last && between(today(), last) < 0, until = last && inWords(last);
  let [title, text] = SHORT[state] ?? (got.words.length ? ["Tik op een woord", "We zien niet of er al iets is besloten. De woorden die we kennen, leggen we wel uit."] : ["Deze tekst herkennen we niet", "Er staan geen woorden in die wij kennen. Plak het hele bericht, met de kop erbij."]);
  if (traffic && state === "besluit") title = "Er verandert iets aan een straat";
  if (state === "ingetrokken") [title, text] = asked ? ["Het gaat niet door", "De aanvraag is teruggenomen. Je hoeft niets te doen."] : ["Het mag niet meer", "De toestemming is ingetrokken."];
  const say = (more) => { text = `${text} ${more}`.trim(); };
  const open = state === "ontwerp" || state === "voornemen", appeal = decided && state !== "geweigerd" && !(state === "ingetrokken" && asked);
  let button = state === "aanvraag" ? ["Vraag om de tekeningen", letterUrl("aanvraag", got)] : null;

  if (open && last) say(over ? `Reageren kon tot en met ${until}.` : state === "ontwerp" ? `Iedereen mag reageren, tot en met ${until}.` : `Dat kan tot en met ${until}.`);
  else if (state === "ontwerp") say("Iedereen mag reageren zolang het ter inzage ligt. Dat is meestal 6 weken.");
  else if (state === "aanvraag" && last && !over) say(`In het bericht staat dat je kunt reageren tot en met ${until}.`);
  else if (appeal) {
    const what = court ? "naar de rechter gaan" : "bezwaar maken";
    if (over) say(`${what[0].toUpperCase()}${what.slice(1)} kon tot en met ${until}.`);
    else if (last) say(`Raakt het jou, dan kun je ${what} tot en met ${until}.`);
    else if (safe) say(`Raakt het jou, dan kun je ${what}. Doe je dat uiterlijk ${inWords(safe)}, dan ben je zeker op tijd.`);
    else say(`Raakt het jou, dan kun je ${what}. Dat kan 6 weken lang. We zien in deze tekst niet vanaf welke dag.`);
    if (court) say("Er was eerst een ontwerp, dus bezwaar maken kan niet meer.");
  }
  if (over && (state === "ontwerp" || appeal)) button = ["Wat kun je nog doen?", "/bezwaar-maken#te-laat"];
  else if (state === "ontwerp" || (appeal && !court)) button = ["Maak je brief", letterUrl(state === "ontwerp" ? "ontwerp" : "besluit", got)];
  return { title, text, button };
}

// ---------------------------------------------------------------- een woord aantikken
let panels = new Map(), chosen = null;
/** Laat de uitleg zien van [link], of met null weer wat het bericht in het kort zegt. */
function show(link) {
  if (link === chosen) link = null;
  chosen?.removeAttribute("aria-current");
  link?.setAttribute("aria-current", "true");
  const old = panels.get(chosen), now = panels.get(link), label = $(".mean-word", now);
  chosen = link;
  old.classList.remove("is-now");
  now.classList.add("is-now");
  heard.textContent = [...now.children].filter((part) => part.matches("p")).map((part) => part.textContent).join(". ");
  if (calm.matches) return;
  now.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "linear" });
  if (!link) return;
  // Het woord gaat van zijn plek in de tekst naar de regel boven de uitleg.
  const from = [...link.getClientRects()].find(({ width }) => width) , to = label.getBoundingClientRect(), size = parseFloat(getComputedStyle(link).fontSize) / parseFloat(getComputedStyle(label).fontSize);
  label.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${size})` }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.3, 0, .1, 1)" });
}
box.addEventListener("click", (event) => {
  const link = event.target.closest(".said");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  show(link);
  if (chosen) send("web_demo_tapped", { demo: "bericht", woord: link.hash.slice(1) });
});

// ---------------------------------------------------------------- een bericht lezen
/** Zet [text] neer met de woorden die we kennen, en maakt voor elk woord zijn uitleg klaar. */
function lay(text, got, own) {
  const links = [], lines = [];
  let line = make("p"), at = 0;
  const put = (part) => part.split("\n").forEach((piece, index) => {
    if (index) { lines.push(line); line = make("p"); }
    line.append(piece);
  });
  for (const { id, from, to } of got.words) {
    put(text.slice(at, from));
    const link = make("a", { className: "said", href: `#${id}`, textContent: text.slice(from, to) });
    link.style.transitionDelay = `${Math.min(links.length * 80, 1200)}ms`;
    links.push(link);
    line.append(link);
    at = to;
  }
  put(text.slice(at));
  box.replaceChildren(...lines, line);
  box.scrollTop = 0;

  const { title, text: words, button } = inShort(got);
  const short = make("div", { className: "mean is-now" }, make("p", { className: "bb-meta", textContent: "In het kort" }), make("p", { className: "bb-heading", textContent: title }), make("p", { textContent: words }));
  const act = make("div", { className: "get" });
  if (button) act.append(make("a", { className: "bb-button", href: button[1], textContent: button[0] }));
  if (own) short.append(make("p", { className: "bb-meta", textContent: "We kijken naar vaste woorden en dagen. Wat in het bericht zelf staat, geldt." }));
  if (button) short.append(act);
  act.firstChild?.setAttribute("data-cta", "brief");
  panels = new Map([[null, short], ...links.map((link) => {
    const details = document.getElementById(link.hash.slice(1)), name = link.textContent, close = make("button", { type: "button", className: "mean-close", ariaLabel: "Terug naar het hele bericht" }, icon("x"));
    close.addEventListener("click", () => { const back = chosen; show(null); back.focus({ preventScroll: true }); });
    return [link, make("div", { className: "mean" }, make("p", { className: "bb-meta mean-word", textContent: name[0].toUpperCase() + name.slice(1) }),
      make("p", { className: "bb-heading", textContent: $(".bb-meta", details).textContent }), ...$$("p", details).map((part) => part.cloneNode(true)), close)];
  })]);
  chosen = null;
  means.replaceChildren(...panels.values());
  return links;
}

/** Leest als het ware mee: elk woord dat we kennen licht op. */
function light() {
  box.classList.remove("is-read");
  void box.offsetWidth;
  box.classList.add("is-read");
}
/** Van het veld naar het bericht of andersom: het nieuwe komt rustig op. */
const fade = (part) => { if (!calm.matches) part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "linear" }); };

const sample = box.textContent.trim().replace(/\s+/g, " ");
/** Het voorbeeld: verzonden op de laatste werkdag van ruim een week geleden, zodat de dagen altijd kloppen. */
function example() {
  let sent = plus(today(), -11);
  while (sent.getUTCDay() % 6 === 0) sent = plus(sent, -1);
  const text = sample.replace(/\d+ \p{L}+ \d{4}/u, withYear(sent));
  return lay(text, read(text), false);
}

/** Voorbeeld of een eigen bericht. Bij een eigen bericht begin je altijd met een leeg veld. */
function mode(own, focus = true) {
  modes.forEach((button, index) => toggle(button, (index === 1) === own));
  paste.hidden = !own;
  result.hidden = own;
  if (own) {
    field.value = "";
    if (focus) field.focus({ preventScroll: true });
  } else {
    example();
    light();
  }
  fade(own ? paste : result);
}
function explain() {
  const text = clean(field.value).slice(0, 60000);
  if (!text) { field.focus(); return; }
  const got = read(text), links = lay(text, got, true);
  paste.hidden = true;
  result.hidden = false;
  field.value = "";
  fade(result);
  light();
  // Wie alleen een woord plakt, wil weten wat dat ene woord betekent.
  if (text.length < 50 && links.length && !/\d/.test(text)) show(links[0]);
  else heard.textContent = `${$(".bb-heading", panels.get(null)).textContent}. ${inShort(got).text}`;
  box.focus({ preventScroll: true });
  if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" });
  send("web_demo_tapped", { demo: "bericht", stand: got.state, woorden: got.words.length, dag: !!got.last });
}
modes.forEach((button, index) => button.addEventListener("click", () => mode(index === 1)));
paste.addEventListener("submit", (event) => { event.preventDefault(); explain(); });
field.addEventListener("paste", () => setTimeout(explain));

const open = $("[data-open]");
open.addEventListener("click", () => {
  mode(true);
  card.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  send("web_demo_tapped", { demo: "bericht", open: true });
});
open.hidden = $("[data-modes]", card).hidden = false;
example();
whenSeen([card], 0.5, () => { if (!box.classList.contains("is-read") && !result.hidden) setTimeout(light, calm.matches ? 0 : 500); });
