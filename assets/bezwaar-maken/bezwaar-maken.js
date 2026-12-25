// /bezwaar-maken: je kiest een dag en ziet tot wanneer je kunt reageren (assets/site/termijn.js), en je vult in wat je weet terwijl
// de brief meeschrijft. Alles blijft op deze pagina: wat je invult gaat nergens heen en wordt niet bewaard. We tellen alleen dat
// iemand rekent, kopieert of print. Zonder script staan de regels en een voorbeeld van de brief er ook.

import { $, $$, calm, send, toggle } from "/assets/site/site.js?v=6134dcc7f6";
import { between, day, inWords, iso, lastDay, today, weekday, withYear } from "/assets/site/termijn.js?v=181349cfb3";
import "/assets/site/toestel.js?v=1abe95b366";

const card = $("[data-when]"), form = $("[data-write]"), letter = $("[data-letter]");
const kinds = $$("[data-kind]"), dates = [$("#dag"), $("#dag-brief")];
/**
 * Wat er is gekozen en ingevuld. [kind] is besluit, ontwerp of aanvraag, [until] de laatste dag als het bericht die zelf noemt, en
 * [why] elke gekozen reden met wat iemand erbij schreef.
 */
const now = { kind: "besluit", date: null, until: null, plan: "", gemeente: "", kenmerk: "", naam: "", adres: "", touch: "", later: false, why: new Map() };

// ---------------------------------------------------------------- tot wanneer
const answer = $(".when-answer", card), last = $("[data-last]", card), left = $("[data-left]", card), weeks = $("[data-weeks]", card), ics = $("[data-ics]", card);
const START = { say: "Dan heb je", last: last.textContent, besluit: left.textContent, ontwerp: "Vanaf de eerste dag dat het ter inzage ligt. Vaak staat die in het bericht." };

/** Hoeveel dagen het nog zijn, en waarom het er meer zijn als de 6 weken in een weekend of op een feestdag eindigen. */
function howLong(days, end, why) {
  if (days < 0) return days === -1 ? "Dat was gisteren. " : `Dat was ${-days} dagen geleden. `;
  const more = why ? ` De 6 weken eindigen op ${why}, dus je hebt tot ${weekday(end)}.` : "";
  return (days === 0 ? "Dat is vandaag." : days === 1 ? "Dat is morgen." : `Nog ${days} dagen.`) + more;
}

function count() {
  const { kind, date } = now, draft = kind === "ontwerp", open = kind === "aanvraag";
  $("[data-dated]", card).hidden = open;
  $("[data-undated]", card).hidden = !open;
  for (const ask of $$("[data-ask]")) ask.textContent = draft ? "Vanaf welke dag ligt het ter inzage?" : "Op welke dag is het verzonden?";
  ics.hidden = open || !date;
  if (open) return;
  const old = last.textContent;
  let days = 0;
  if (date) {
    const { last: end, why } = now.until ? { last: now.until } : lastDay(date, draft);
    days = between(today(), end);
    $("[data-say]", card).textContent = draft ? "Reageren kan tot en met" : "Bezwaar maken kan tot en met";
    last.textContent = inWords(end);
    left.textContent = howLong(days, end, why);
    if (days < 0) left.append(Object.assign(document.createElement("a"), { className: "bb-link", href: "#te-laat", textContent: "Wat kun je nog doen?" }));
    weeks.style.setProperty("--gone", Math.min(1, Math.max(0, 1 - days / between(date, end))));
    ics.hidden = days < 0;
    ics.href = `/bezwaar-maken.ics?tot=${iso(end)}&wat=${kind}`;
  } else {
    $("[data-say]", card).textContent = START.say;
    last.textContent = START.last;
    left.textContent = START[kind];
    weeks.style.setProperty("--gone", 0);
  }
  answer.classList.toggle("is-over", days < 0);
  if (last.textContent === old) return;
  // De speld landt op de nieuwe dag.
  answer.classList.remove("is-new");
  void answer.offsetWidth;
  answer.classList.add("is-new");
}

// ---------------------------------------------------------------- de brief
/** Elke reden: hoe hij op de knop staat, hoe hij in de brief begint, en wat we erbij vragen. */
const WHY = {
  regels: ["Mag niet volgens de regels", "Het plan past niet in het omgevingsplan.", "Welke regel is dat? Bijvoorbeeld hoe hoog er gebouwd mag worden."],
  licht: ["Minder licht", "Ik krijg minder licht in mijn huis of tuin.", "Waar en wanneer merk je dat?"],
  inkijk: ["Inkijk", "Er kan straks bij mij naar binnen worden gekeken.", "Vanaf welke plek?"],
  geluid: ["Geluid", "Ik krijg meer last van geluid.", "Waarvan, en op welke uren?"],
  verkeer: ["Verkeer en parkeren", "Het wordt drukker in de straat en er is minder plek om te parkeren.", "Hoe is het nu, en wat komt erbij?"],
  veilig: ["Veiligheid", "Het wordt minder veilig.", "Wat kan er gebeuren?"],
  groen: ["Bomen en planten", "Er verdwijnen bomen of planten.", "Welke, en waarom zijn ze belangrijk?"],
  uiterlijk: ["Past niet in de straat", "Het gebouw past niet bij de rest van de straat.", "Waar zie je dat aan?"],
  anders: ["Iets anders", "", "Wat is je reden?"],
};

/** Een stuk van de brief dat jij invult. Is het nog leeg, dan staat er wat er moet komen. */
const slot = (key, value, hint) => ({ key, text: value || hint, empty: !value });
/** Wat iemand typt als hele zin: met een hoofdletter en een punt. */
const sentence = (text) => text && text[0].toUpperCase() + text.slice(1) + (/[.!?…]$/.test(text) ? "" : ".");

/** De brief als alinea's: [naam, stukken]. Een stuk is een vaste zin of een slot. */
function write() {
  const { kind, date, why, later } = now, typed = (key) => now[key].trim();
  const plan = typed("plan").replace(/[.\s]+$/, "").replace(/^(Een|Het|De)\b/, (word) => word.toLowerCase()), short = () => slot("plan", plan, "het plan"), long = () => slot("plan", plan, "het plan, bijvoorbeeld een dakterras aan de Molenstraat");
  const mark = typed("kenmerk") ? [", kenmerk ", slot("kenmerk", typed("kenmerk"))] : [];
  // De plaats staat achter de laatste komma van het adres, soms met de postcode ervoor.
  const town = typed("adres").includes(",") ? typed("adres").split(",").at(-1).replace(/^\s*\d{4}\s?[a-z]{2}\b/i, "").trim() : "";
  const reasons = [...why].map(([name, more], index) => {
    const [, begin, ask] = WHY[name];
    return [`reden-${name}`, [{ key: `nr-${name}`, text: `${index + 1}. `, still: true }, begin && `${begin} `, slot(`why-${name}`, sentence(more.trim()), ask)]];
  });
  const given = (words) => [["redenen", [words]], ...(reasons.length ? reasons : [["geen", ["1. ", slot("why", "", "je eerste reden")]]])];
  const [about, body] = {
    besluit: [later ? "voorlopig bezwaar tegen het besluit over " : "bezwaar tegen het besluit over ", () => [
      ["begin", ["Op ", slot("date", date && withYear(date), "dag van verzending"), " heeft u een besluit verstuurd over ", long(), ". Ik ben het daar niet mee eens en maak bezwaar."]],
      ["raakt", ["Het besluit raakt mij, want ", slot("touch", now.touch, "wat je ermee te maken hebt"), "."]],
      ...(later ? [["later", ["Mijn redenen stuur ik u later. Ik vraag u om mij daar vier weken de tijd voor te geven, en om mij te laten weten tot wanneer dat kan."]]] : given("Dit zijn mijn redenen:")),
      ["vraag", ["Ik vraag u het besluit opnieuw te bekijken. Ik leg mijn bezwaar graag uit in een gesprek."]],
      ["kopie", ["Een kopie van het besluit zit bij deze brief."]],
    ]],
    ontwerp: ["zienswijze over het ontwerp voor ", () => [
      ["begin", ["Vanaf ", slot("date", date && withYear(date), "de eerste dag"), " ligt het ontwerp ter inzage voor ", long(), ". Dit is mijn zienswijze."]],
      ...(now.touch ? [["raakt", ["Het plan raakt mij, want ", slot("touch", now.touch), "."]]] : []),
      ...given("Dit wil ik u laten weten:"),
      ["vraag", ["Ik vraag u het plan hierop aan te passen."]],
    ]],
    aanvraag: ["vraag over de aanvraag voor ", () => [
      ["begin", ["Ik las dat er een vergunning is aangevraagd voor ", long(), ". Ik wil graag weten wat er precies komt."]],
      ["stukken", ["Kunt u mij de aanvraag en de tekeningen sturen? Of laten weten waar ik ze kan bekijken?"]],
      ...(why.size ? given("Ik maak me zorgen over het volgende:") : []),
      ["vraag", ["Kunt u mij ook laten weten wanneer u besluit, en of ik voor die tijd nog kan reageren?"]],
    ]],
  }[kind];
  return [
    ["wie", [slot("naam", typed("naam"), "Je naam"), "\n", slot("adres", typed("adres"), "Je adres en plaats")]],
    ["aan", ["Aan de gemeente ", slot("gemeente", typed("gemeente").replace(/^gemeente\s+/i, ""), "naam van de gemeente")]],
    ["wanneer", [{ key: "town", text: town && `${town}, ` }, withYear(today())]],
    ["over", [`Onderwerp: ${about}`, short(), ...mark]],
    ["hallo", ["Geachte heer of mevrouw,"]],
    ...body(),
    ["groet", ["Met vriendelijke groet,"]],
    ["naam", [slot("naam", typed("naam"), "Je naam en handtekening")]],
  ];
}

/** Is de brief langer dan zijn vel, dan schuift hij mee naar wat er net veranderde. */
function follow(node) {
  const { scrollTop, clientHeight } = letter, top = node.offsetTop;
  if (top < scrollTop || top + node.offsetHeight > scrollTop + clientHeight - 48) letter.scrollTo({ top: top - clientHeight / 3, behavior: calm.matches ? "auto" : "smooth" });
}
const fade = (node, duration) => { if (!calm.matches) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing: "linear" }); };
/** Zet de stukken in [line]. Wat je net invulde licht even op: zo zie je waar het terechtkomt. */
function fill(line, parts) {
  const slots = parts.filter((part) => part.key), shape = parts.map((part) => part.key ?? part).join("|"), fresh = line.shape !== shape;
  if (fresh) {
    line.replaceChildren(...parts.map((part) => part.key ? document.createElement("span") : part === "\n" ? document.createElement("br") : part));
    if (line.shape) fade(line, 200);
    line.shape = shape;
  }
  $$("span", line).forEach((span, index) => {
    const { text, empty, still } = slots[index];
    if (span.textContent === text && !!span.firstElementChild === !!empty) return;
    span.replaceChildren(empty ? Object.assign(document.createElement("mark"), { textContent: text }) : text);
    if (fresh || empty || still) return;
    follow(span);
    if (calm.matches) return;
    const marker = getComputedStyle(letter).getPropertyValue("--marker");
    for (const old of span.getAnimations()) old.cancel();
    span.animate([{ backgroundColor: marker }, { backgroundColor: marker, offset: 0.5 }, { backgroundColor: "transparent" }], { duration: 1400, easing: "linear" });
  });
}

let lines = [], size = 0;
function draw() {
  const first = !lines.length, old = new Map($$("[data-block]", letter).map((line) => [line.dataset.block, line]));
  lines = write();
  letter.append(...lines.map(([name, parts]) => {
    const line = old.get(name) ?? document.createElement("p");
    if (!old.has(name) && !first) fade(line, 300);
    line.dataset.block = name;
    fill(line, parts);
    old.delete(name);
    return line;
  }));
  for (const line of old.values()) line.remove();
  if (now.why.size > size) follow($(`[data-block="reden-${[...now.why.keys()].at(-1)}"]`, letter));
  size = now.why.size;
}
/** De brief als gewone tekst. Wat nog leeg is, staat tussen haken. */
const plain = () => lines.map(([name, parts]) => (name === "naam" ? "\n\n" : "") + parts.map((part) => part.empty ? `[${part.text}]` : part.text ?? part).join("").trim()).join("\n\n");

// ---------------------------------------------------------------- kiezen en invullen
/** Van [buttons] staat er hooguit één aan. */
const only = (buttons, chosen) => { for (const button of buttons) toggle(button, button === chosen); };
function choose(kind) {
  now.kind = kind;
  for (const button of kinds) toggle(button, button.dataset.kind === kind);
  for (const part of $$("[data-only]", form)) part.hidden = !part.dataset.only.split(" ").includes(kind);
  $("[data-reasons]", form).hidden = now.later && kind === "besluit";
  count();
  draw();
}
for (const button of kinds) button.addEventListener("click", () => {
  if (button.dataset.kind !== now.kind) now.until = null;
  choose(button.dataset.kind);
  send("web_demo_tapped", { demo: "termijn", kind: now.kind });
});
for (const input of dates) input.addEventListener("input", () => {
  if (!input.validity.valid) return; // halverwege het typen staat er nog geen dag
  if (input.value && !now.date) send("web_demo_tapped", { demo: "termijn", kind: now.kind, dated: true });
  now.date = day(input.value);
  now.until = null;
  for (const other of dates) if (other !== input) other.value = input.value;
  count();
  draw();
});

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", ({ target }) => {
  if (target.dataset.reason) now.why.set(target.dataset.reason, target.value);
  else if (target.name) now[target.name] = target.value;
  else return;
  draw();
});
const touches = $$("[data-touch] button", form), laters = $$("[data-later] button", form);
for (const button of touches) button.addEventListener("click", () => {
  only(touches, now.touch === button.value ? null : button);
  now.touch = now.touch === button.value ? "" : button.value;
  draw();
});
for (const button of laters) button.addEventListener("click", () => {
  only(laters, button);
  now.later = !!button.value;
  $("[data-later-help]", form).hidden = !now.later;
  choose(now.kind);
});

// Elke reden die je kiest krijgt een veld, in de volgorde waarin je ze kiest. Zet je hem uit en weer aan, dan staat je tekst er nog.
const fields = $("[data-whys]", form), kept = {};
$("[data-why]", form).append(...Object.entries(WHY).map(([name, [label, , ask]]) => {
  const button = Object.assign(document.createElement("button"), { type: "button", className: "bb-pill", textContent: label });
  button.addEventListener("click", () => {
    const old = $(`#why-${name}`, fields)?.closest(".why");
    if (toggle(button)) {
      old?.remove();
      const part = Object.assign(document.createElement("div"), { className: "why", innerHTML: `<div><label for="why-${name}">${label}: ${ask[0].toLowerCase()}${ask.slice(1)}</label><div class="bb-field"><textarea id="why-${name}" data-reason="${name}" rows="2" maxlength="600"></textarea></div></div>` });
      now.why.set(name, $("textarea", part).value = kept[name] ?? "");
      fields.append(part);
    } else {
      kept[name] = now.why.get(name);
      now.why.delete(name);
      old.classList.add("is-gone");
      old.inert = true;
      setTimeout(() => old.remove(), calm.matches ? 0 : 300);
    }
    draw();
  });
  toggle(button, false);
  return button;
}));

// ---------------------------------------------------------------- kopiëren en printen
const copy = $("[data-copy]"), done = (op) => send("web_demo_tapped", { demo: "brief", op, kind: now.kind, reasons: now.why.size });
copy.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(plain()); }
  catch {
    // Zonder toestemming voor het klembord: selecteren wat er staat, dan kan het ook met de hand.
    getSelection().selectAllChildren(letter);
    if (!document.execCommand("copy")) return;
  }
  copy.textContent = "Gekopieerd";
  clearTimeout(copy.timer);
  copy.timer = setTimeout(() => { copy.textContent = "Kopieer je brief"; }, 2500);
  done("kopie");
});
$("[data-print]").addEventListener("click", () => { done("print"); print(); });
// Wie er een pdf van maakt, krijgt een bestand met een naam die iets zegt.
const title = document.title;
addEventListener("beforeprint", () => { document.title = `${{ besluit: "Bezwaar", ontwerp: "Zienswijze", aanvraag: "Vraag" }[now.kind]} ${now.plan.trim()}`.trim(); });
addEventListener("afterprint", () => { document.title = title; });
ics.addEventListener("click", () => send("web_demo_tapped", { demo: "termijn_agenda", kind: now.kind }));

// ---------------------------------------------------------------- beginnen
// Wie van /wat-betekent komt, neemt in het adres mee wat er in het bericht stond: #brief&besluit=2026-10-14&gemeente=Breda. Wat
// achter een # staat gaat niet mee over internet, en wij halen het er meteen weer uit.
const known = new URLSearchParams(location.hash.slice(1)), kind = kinds.map((button) => button.dataset.kind).find((name) => known.has(name));
if (kind) {
  const date = day(known.get(kind));
  if (date) {
    now.date = date;
    now.until = day(known.get("tot") ?? "");
    for (const input of dates) input.value = iso(date);
  }
  for (const name of ["plan", "gemeente", "kenmerk"]) {
    const field = form.elements[name];
    now[name] = field.value = (known.get(name) ?? "").slice(0, field.maxLength);
  }
  history.replaceState(null, "", location.pathname + location.search + (known.has("brief") ? "#brief" : ""));
}
form.hidden = $("[data-letter-do]").hidden = $("[data-letter-note]").hidden = false;
choose(kind ?? "besluit");
if (kind && known.has("brief")) $("#brief").scrollIntoView();
