// Leest een bericht van de gemeente: welke woorden erin staan die we uitleggen, of er al iets is besloten, en tot wanneer je kunt
// reageren. Alleen vaste woorden en dagen, geen gokwerk: staat een dag er niet, dan zeggen we dat. Los van de pagina, zodat het
// te testen is (tools/site/test-lees.mjs). De uitleg zelf staat bij de woorden op de pagina, met dezelfde naam.

import { day, iso, lastDay, plus, today } from "/assets/site/termijn.js?v=181349cfb3";

/** Hoe elk woord in een bericht kan staan. */
export const WORDS = {
  aanvraag: /\p{L}*aanvra(?:ag|gen)|aangevraagde?/,
  verlengd: /verleng(?:ing|en|de|d)(?: van)?(?: de)? (?:beslis|behandel)?termijn(?:en)?|(?:beslis|behandel)?termijn(?:en)?(?: is| wordt| zijn)?(?: met [^.,;]{1,24})? (?:verlengd|verdaagd)|verda(?:agd|ging)/,
  "buiten-behandeling": /buiten (?:verdere )?behandeling(?: gelaten| gesteld| stellen| laten)?|niet in behandeling(?: genomen| nemen)?/,
  ingetrokken: /ingetrokken|intrekk(?:ing|en)/,
  ontwerp: /ontwerp[- ]?(?:besluit(?:en)?|beschikking(?:en)?|(?:omgevings)?vergunning(?:en)?|\p{L}*plan(?:nen)?|\p{L}*besluit)|ontwerp/,
  "ter-inzage": /ter inzage(?: leg(?:ging|gen)| gelegd| liggen| ligt)?|terinzagelegging|inzage/,
  besluit: /besluit(?:en)?|beschikking(?:en)?/,
  verleend: /verleen(?:d|de|t)|verlen(?:ing|en)|vergund/,
  geweigerd: /geweigerde?|weiger(?:ing|en)|afgewezen|afwijzing/,
  verzonden: /verzonden|verzend(?:datum|ing)|bekend ?gemaakt/,
  "in-werking": /tre(?:edt|den) in werking|in werking(?: treden| getreden| treedt)?|inwerkingtreding/,
  onherroepelijk: /onherroepelijke?/,
  rectificatie: /rectificatie|gerectificeerd/,
  kennisgeving: /kennisgeving(?:en)?|bekendmaking(?:en)?/,
  melding: /melding(?:en)?|gemeld/,
  voornemen: /voornemens?|grondverkoop|verkoop van (?:een (?:stuk |perceel )?)?(?:gemeente)?grond/,
  procedure: /(?:reguliere|uitgebreide)(?: voorbereidings-?)? ?procedure|uniforme openbare voorbereidingsprocedure/,

  zienswijze: /zienswijzen?/,
  bezwaar: /bezwa(?:ar|ren)|bezwaar(?:schrift(?:en)?|procedure|termijn|clausule|mogelijkheid)/,
  belanghebbende: /(?:derde-?)?belanghebbenden?/,
  hoorzitting: /hoorzitting(?:en)?|bezwaar(?:schriften)?commissie/,
  beroep: /beroep(?:schrift(?:en)?|stermijn)?/,
  "hoger-beroep": /hoger beroep|(?:Afdeling bestuursrechtspraak van de )?Raad van State/,
  "voorlopige-voorziening": /voorlopige voorziening(?:en)?|voorzieningenrechter|schors(?:ing|en)/,
  inspraak: /inspraak(?:periode|reacties?|avond|procedure)?|participatie/,
  nadeelcompensatie: /nadeelcompensatie|planschade/,
  ingebrekestelling: /ingebrekestelling|in gebreke/,

  omgevingsvergunning: /(?:omgevings|bouw)vergunning(?:en)?/,
  omgevingsplanactiviteit: /(?:buitenplanse?|binnenplanse?) (?:omgevingsplan)?activiteit(?:en)?|omgevingsplanactiviteit(?:en)?|BOPA|(?:afwijken van|strijdig met|in strijd met) (?:het|de) (?:omgevingsplan|bestemmingsplan|regels)/,
  bouwactiviteit: /(?:technische )?bouwactiviteit(?:en)?(?: \((?:technisch|omgevingsplan)\))?/,
  welstand: /welstand(?:scommissie|snota|sadvies|seisen)?|commissie (?:ruimtelijke|omgevings)kwaliteit/,
  vergunningvrij: /vergunnings?vrije?/,
  monument: /(?:gemeentelijk|provinciaal|beschermd)e? monument(?:en)?|(?:rijks)?monument(?:en|enactiviteit)?|beschermd (?:stads|dorps)gezicht/,
  slopen: /sloopmelding(?:en)?|melding (?:slopen|sloop)|slopen|sloop|asbest/,
  omzetten: /omzett(?:en|ing)(?:svergunning(?:en)?)?|kamer(?:gewijze )?verhuur|onzelfstandige woonruimten?/,
  splitsen: /splits(?:en|ing)(?:svergunning(?:en)?)?|samenvoeg(?:en|ing)|onttrekk(?:en|ing) (?:van |aan )?(?:de )?woon(?:ruimte|bestemming)|woningvorming(?:svergunning(?:en)?)?|woonruimteonttrekking/,
  "toeristische-verhuur": /toeristische verhuur|vakantieverhuur|bed ?(?:&|and|en) ?breakfast|B&B/,
  huisnummer: /huisnummer(?:besluit|beschikking|ing)|nummeraanduiding(?:en)?|straatnaam(?:besluit|geving)/,
  voorkeursrecht: /voorkeursrecht(?:beschikking)?/,
  perceel: /(?:kadastra(?:al|le) )?perce(?:el|len)|kadastraal bekend/,

  kapvergunning: /kapvergunning(?:en)?|kappen|kap|vellen(?: van)?(?: een| de)? houtopstand(?:en)?|houtopstand(?:en)?|vellen|rooien|herplant(?:plicht)?/,
  "flora-fauna": /flora-? en fauna(?:-?activiteit(?:en)?)?|beschermde (?:dier)?soorten/,
  grondwater: /grondwater(?:onttrekking(?:en)?)?|bronbemaling|bronnering/,
  milieu: /milieubelastende activiteit(?:en)?|MBA/,
  mer: /mer-?(?:beoordeling(?:sbesluit)?|plicht(?:ig)?)|m\.e\.r\.(?:-?beoordeling(?:sbesluit)?)?|milieueffectrapport(?:age)?|MER/,

  verkeersbesluit: /verkeersbesluit(?:en)?|verkeersmaatregel(?:en)?/,
  evenement: /evenement(?:en)?(?:vergunning(?:en)?|melding)?/,
  horeca: /exploitatievergunning(?:en)?|horeca(?:-?exploitatie)?vergunning(?:en)?/,
  alcohol: /alcohol(?:wet)?-?vergunning(?:en)?|Alcoholwet|drank- en horeca(?:vergunning(?:en)?|wet)|tapontheffing/,
  terras: /terras(?:vergunning(?:en)?|sen)?/,
  standplaats: /standplaats(?:vergunning(?:en)?|en)?/,
  voorwerp: /objectvergunning(?:en)?|voorwerpen? op (?:of aan )?de(?: openbare)? weg|(?:hijs|toren)?kraan|bouwsteiger|steiger|bouwkeet|(?:bouw|afval)?container/,
  uitweg: /uitweg(?:activiteit|vergunning|en)?|in- ?(?:en|of) ?uitrit(?:ten)?|(?:in|uit)rit(?:ten)?/,
  ontheffing: /ontheffing(?:en)?/,
  aanwijzing: /aanwijzings?besluit(?:en)?/,

  omgevingsplan: /(?:TAM-)?omgevingsplan(?:nen)?/,
  bestemmingsplan: /bestemmingsplan(?:nen)?/,
  voorbereidingsbesluit: /voorbereidingsbesluit(?:en)?/,
  omgevingsvisie: /omgevingsvisies?|structuurvisie/,
  projectbesluit: /projectbesluit(?:en)?/,
  apv: /APV|algemene plaatselijke verordening/,
  verordening: /\p{L}*verordening(?:en)?|beleidsregels?/,
  maatwerk: /maatwerk(?:voorschrift(?:en)?|besluit)/,
  college: /(?:college van )?burgemeester en wethouders|college(?: van B ?(?:en|&) ?W)?|B ?(?:en|&) ?W|bevoegd gezag|burgemeester/,
  gemeenteblad: /gemeenteblad|staatscourant|provinciaal blad|waterschapsblad/,
  kenmerk: /(?:ons )?kenmerk|zaak ?(?:nummer|kenmerk)|dossiernummer/,

  handhaving: /handhaving(?:sverzoek(?:en)?|sbesluit)?|handhavend op(?:treden|getreden)/,
  dwangsom: /last(?:en)? onder dwangsom|dwangsom(?:men)?/,
  bestuursdwang: /(?:last(?:en)? onder |spoedeisende )?bestuursdwang/,
};

const LETTER = /[\p{L}\p{N}]/u;
const find = Object.entries(WORDS).map(([id, { source }]) => [id, new RegExp(`(?:${source})(?![\\p{L}\\p{N}])`, "giu")]);

/** De woorden die we uitleggen, elk de eerste keer dat het er staat. Past er meer op dezelfde plek, dan wint het langste. */
function words(text) {
  const all = find.flatMap(([id, pattern]) => [...text.matchAll(pattern)].map(({ index, 0: found }) => ({ id, from: index, to: index + found.length })))
    .filter(({ from }) => !from || !LETTER.test(text[from - 1])).sort((a, b) => b.to - b.from - (a.to - a.from) || a.from - b.from);
  const kept = [];
  for (const one of all) if (kept.every((other) => one.to <= other.from || one.from >= other.to)) kept.push(one);
  const seen = new Set();
  return kept.sort((a, b) => a.from - b.from).filter(({ id }) => !seen.has(id) && seen.add(id));
}

// ---------------------------------------------------------------- is er al iets besloten?
const ASKED = /aanvra(?:ag|gen)|aangevraagd/i, DECIDED = /besl(?:uit|issing)|beschikking|vastgesteld|vaststell(?:ing|en)/i, TRAFFIC = /verkeersbesluit|verkeersmaatregel/i;
// In de kop, van bijzonder naar gewoon: "aanvraag buiten behandeling" is geen aanvraag meer, en een ontwerp nog geen besluit.
const TITLE = 170, IN_TITLE = [
  ["buiten-behandeling", /buiten (?:verdere )?behandeling|niet in behandeling/i],
  ["verlengd", new RegExp(WORDS.verlengd.source, "iu")],
  ["ingetrokken", /ingetrokken|intrekking|intrekken/i],
  ["ontwerp", /(?:^|[^\p{L}])ontwerp/iu],
  ["geweigerd", /geweigerd|weigering|afgewezen|afwijzing/i],
  ["verleend", /verleend|verlening|vergund/i],
  ["melding", /(?:^|[^\p{L}])(?:sloop)?melding/iu],
  ["voornemen", new RegExp(WORDS.voornemen.source, "iu")],
];
// Verderop telt alleen wat echt is gebeurd: "de gemeente kan een vergunning weigeren" is geen besluit.
const IN_TEXT = [
  ["buiten-behandeling", /buiten (?:verdere )?behandeling (?:is |zijn |wordt |heeft |hebben )?(?:gelaten|gesteld)/i],
  ["verlengd", /(?:beslis|behandel)termijn[^.\n]{0,60} (?:verlengd|verdaagd)|(?:verlengd|verdaagd) met|verleng(?:en|t|ing van) de (?:beslis|behandel)termijn/i],
  ["ontwerp", /ontwerp[- ]?(?:besluit|beschikking|\p{L}*vergunning|\p{L}*plan)|zienswijze/iu],
  ["ingetrokken", /(?:vergunning|aanvraag|ontheffing)[^.\n]{0,80} (?:is|zijn|heeft|hebben|wordt)[^.\n]{0,40} ingetrokken/i],
  ["geweigerd", /(?:vergunning|aanvraag|ontheffing)[^.\n]{0,120} (?:geweigerd|afgewezen)|besloten[^.\n]{0,120} te weigeren/i],
  ["verleend", /(?:vergunning|ontheffing|toestemming)(?:en)?[^.\n]{0,160} (?:verleend|verlenen)|verleen(?:d|t)[^.\n]{0,60}(?:vergunning|ontheffing)/i],
];

/** Hoe ver het is: de naam van een van de woorden in de groep "Van aanvraag tot besluit", of null. */
function state(text) {
  const title = text.slice(0, TITLE), of = (list, part) => list.find(([, pattern]) => pattern.test(part))?.[0];
  if (TRAFFIC.test(title) && !/ontwerp|voornemen|voorgenomen/i.test(title)) return "besluit";
  // "Besluit op aanvraag omgevingsvergunning": er is al beslist.
  const asked = title.search(ASKED), answered = title.search(DECIDED);
  const first = of(IN_TITLE, title) ?? (asked >= 0 && (answered < 0 || asked < answered) ? "aanvraag" : undefined);
  if (first) return first;
  // Gaat het eerst over een besluit, dan zegt wat er over een ontwerp staat hoe het zover kwam.
  const decided = text.search(DECIDED), draft = text.search(/ontwerp|zienswijze/i), past = decided >= 0 && (draft < 0 || decided < draft);
  return of(past ? IN_TEXT.filter(([name]) => name !== "ontwerp") : IN_TEXT, text) ?? (decided >= 0 ? "besluit" : ASKED.test(text) ? "aanvraag" : /melding/i.test(text) ? "melding" : null);
}

// ---------------------------------------------------------------- dagen
const MONTHS = ["jan", "feb", "maart|mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const DATES = /(?:(\d{4})-(\d\d)-(\d\d)|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})|(\d{1,2}) ?(jan(?:uari)?|feb(?:ruari)?|maart|mrt|apr(?:il)?|mei|juni?|juli?|aug(?:ustus)?|sept?(?:ember)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?(?: (\d{4}))?)(?!\d)/gi;
const two = (number) => String(number).padStart(2, "0");

/**
 * Alle dagen in de tekst. Bij elke dag hoort wat er in dezelfde zin voor en na staat, en de zin ervoor. Staat er geen jaar bij,
 * dan is het de dag die het dichtst bij [now] ligt.
 */
function dates(text, now) {
  const found = [], here = now.getUTCFullYear();
  for (const match of text.matchAll(DATES)) {
    const [all, y1, m1, d1, d2, m2, y2, d3, name, y3] = match, month = name && MONTHS.findIndex((one) => new RegExp(`^(?:${one})`, "i").test(name)) + 1;
    const at = (year) => day(`${year}-${two(m1 ?? m2 ?? month)}-${two(d1 ?? d2 ?? d3)}`), year = y1 ?? y2 ?? y3;
    const date = year ? at(year) : [here - 1, here, here + 1].map(at).filter(Boolean).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
    // Soms staat de dag onder zijn kopje: "Datum bekendmaking besluit:" en dan pas 21-12-2026.
    const line = text.slice(0, match.index).replace(/:\n$/, ": ").split("\n").at(-1);
    if (!date || /[\d-]$/.test(line)) continue; // geen dag, of een stuk van een kenmerk
    const sentences = line.split(/[.!?] +(?=\p{Lu})/u);
    found.push({ date, before: sentences.at(-1), after: text.slice(match.index + all.length).split(/\n|[.!?](?=\s|$)/)[0], previous: sentences.at(-2) ?? "" });
  }
  return found;
}

const WEEKDAY = "(?:(?:maan|dins|woens|donder|vrij|zater|zon)dag )?";
const REACT = /bezwa|zienswijze|reage|reactie|beroep|inzage|inzien|bekijken|indienen|ingediend|inspraak|laten weten|niet eens/i, OVER = /(?:^|\s)(?:kon(?:den)?|lag(?:en)?|gelegen)(?=\s|$)/i;
const UNTIL = new RegExp(`(tot en met|t/m|uiterlijk(?: op| tot en met)?|tot|vóór|voor) ${WEEKDAY}$`, "iu");
const FROM = new RegExp(`(?:vanaf|met ingang van|ingaande|sinds|van|periode) ${WEEKDAY}$`, "iu");
const SENT = /(?:verzonden|verzending|verzend ?datum|verstuurd|bekend ?gemaakt|datum bekendmaking)[^.]{0,28}$/i, SENT_AFTER = /^[^.\d]{0,24}(?:verzonden|verstuurd|bekend ?gemaakt)/i;
const PUBLISHED = /(?:gepubliceerd|publicatie ?datum|datum publicatie)[^.]{0,16}$/i;
const TAKEN = /(?:besluitdatum|datum (?:van het )?(?:verkeers)?besluit|besluit van|beschikking van|besluit (?:is )?genomen op|besluit namen (?:wij|we) op)[ :]*$/i, TAKEN_AFTER = /^[^.]{0,160}(?:verleend|besloten|geweigerd|besluit genomen|vastgesteld)/i;

/**
 * Wanneer de tijd begint ([start]) en de laatste dag om te reageren ([last]). Wat het bericht zelf zegt, gaat voor wat wij
 * uitrekenen. Staat er alleen op welke dag het is besloten, dan kan het later zijn verstuurd, maar nooit eerder: wie voor
 * [safe] reageert, is dus zeker op tijd.
 */
function term(text, kind, now) {
  const all = dates(text, now), draft = kind === "ontwerp";
  // Bij de meeste besluiten telt het verzenden, bij een verkeersbesluit en een aanwijzingsbesluit de publicatie.
  const published = TRAFFIC.test(text.slice(0, TITLE)) || /weken na[^.\n]{0,60}(?:publicatie|gepubliceerd)/i.test(text);
  const first = (fits) => all.find(({ before, after }) => fits(before, after))?.date ?? null;
  const start = draft ? first((before, after) => FROM.test(before) && REACT.test(before + after))
    : first((before, after) => SENT.test(before) || SENT_AFTER.test(after)) ?? (published ? first((before) => PUBLISHED.test(before)) : null);
  const taken = draft ? null : first((before, after) => TAKEN.test(before) || (/(?:^|\s)op (?:\p{L}+dag )?$/iu.test(before) && TAKEN_AFTER.test(after)));
  // Er kan ook in staan tot wanneer je op het ontwerp kon reageren: dat was vóór het besluit. De laatste dag die overblijft, telt.
  const stated = all.filter(({ before, after, previous }) => UNTIL.test(before) && !OVER.test(before + after) && REACT.test(before + after + (/\b(?:dit|dat)\b/i.test(before) ? previous : "")))
    .map(({ date, before }) => plus(date, /^(?:vóór|voor|tot)$/i.test(before.match(UNTIL)[1]) ? -1 : 0)).filter((date) => date >= (start ?? taken ?? 0)).sort((a, b) => b - a)[0];
  const safe = taken && lastDay(taken).last;
  return { start, last: stated ?? (start ? lastDay(start, draft).last : null), safe: safe >= now ? safe : null };
}

// ---------------------------------------------------------------- waar het over gaat
const NAME = "((?:['’]s-)?\\p{Lu}[\\p{L}'’-]*(?: (?:(?:aan|op|en|bij|de|den|het) )*\\p{Lu}[\\p{L}-]*)*)";
const PLACE = new RegExp(`(?:[Gg]emeente|GEMEENTE|[Ww]ethouders van|[Bb]urgemeester van) ${NAME}`, "u");
const NUMBER = /(?:zaak ?(?:nummer|nr\.?|kenmerk)|kenmerk|dossiernummer|aanvraagnummer|OLO-?nummer)[ :.]*([a-z]{0,6}[-_/ ]?\d[\w./-]{2,30})/i, LOOSE = /(?:^|[^\w-])((?:[A-Z]{1,4}-)?Z-?\d{4}-?\d{4,}(?:\/\d+)?)/;
const PLAN = /het (?:(?:ver|uit|aan|af|op|ge)?bouwen|plaatsen|realiseren|kappen|vellen|rooien|vergroten|verhogen|wijzigen|aanpassen|slopen|aanleggen|aanbrengen|vervangen|verwijderen|verplaatsen|oprichten|uitbreiden|veranderen|legaliseren|splitsen|samenvoegen|omzetten|gebruiken|organiseren|houden|renoveren|verduurzamen|isoleren|maken|transformeren|toevoegen|exploiteren|innemen) van (?!bezwaar|een afspraak)[^.,;:()\n]{3,90}/iu;

/** Wat we alvast in de brief kunnen zetten: van welke gemeente het bericht komt, het kenmerk en het plan. */
function about(text) {
  // "Gemeente Utrecht Verleende omgevingsvergunning": bij het eerste woord dat bij het bericht hoort, houdt de naam op.
  const place = text.match(PLACE)?.[1].split(" ") ?? [], stop = place.findIndex((word, index) => index && /^\p{Lu}/u.test(word) && words(word).length);
  const plan = text.match(PLAN), number = text.match(NUMBER) ?? text.match(LOOSE);
  return {
    gemeente: (stop < 0 ? place : place.slice(0, stop)).join(" ").replace(/(?: (?:aan|op|en|bij|de|den|het))+$/, ""),
    kenmerk: number?.[1].replace(/[./-]+$/, "") ?? "",
    // Tot waar het adres begint, en zonder een halve afkorting aan het eind.
    plan: plan?.index > 900 ? "" : plan?.[0].replace(/ (?:op (?:de|het) (?:locatie|perceel|adres)|gelegen|ter hoogte van|nabij|is|zijn|wordt|worden|heeft|hebben|inzien) .*$/i, "").replace(/ \p{L}$/u, "").trim() ?? "",
  };
}

/** Haalt weg wat er bij het plakken meekomt: harde spaties, zachte streepjes, lege regels, en de voet van officielebekendmakingen.nl. */
export const clean = (text) => text.normalize("NFC").replace(/\u00ad|\u200b/g, "").replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n")
  .replace(/\n(?:Naar boven\n)?Permanente link\n[\s\S]*$/, "").trim();

/** Alles wat we uit een bericht halen. [text] is al schoon (clean). */
export function read(text, now = today()) {
  const kind = state(text), decided = ["besluit", "verleend", "geweigerd", "ingetrokken"].includes(kind);
  // Was er eerst een ontwerp, dan kun je alleen nog naar de rechter. Dat staat er dan ook.
  const court = decided && /beroep/i.test(text) && !/bezwaarschrift|bezwaarclausule|bezwaar (?:maken|indienen|aantekenen|instellen)|maakt? u bezwaar/i.test(text);
  return { words: words(text), state: kind, decided, court, traffic: TRAFFIC.test(text.slice(0, TITLE)), asked: ASKED.test(text.slice(0, TITLE)), ...term(text, kind, now), about: about(text) };
}

/**
 * Het adres waar de brief klaarstaat, met wat we al weten. Alles staat achter een #: dat gaat niet mee over internet. De laatste
 * dag gaat alleen mee als het bericht een andere noemt dan wij uitrekenen.
 */
export function letterUrl(kind, { start, last, about: known }) {
  const tot = start && last && +last !== +lastDay(start, kind === "ontwerp").last && iso(last);
  const extra = new URLSearchParams(Object.entries({ ...known, tot }).filter(([, value]) => value));
  return `/bezwaar-maken#brief&${kind}${start ? `=${iso(start)}` : ""}${`${extra}` && `&${extra}`}`;
}
