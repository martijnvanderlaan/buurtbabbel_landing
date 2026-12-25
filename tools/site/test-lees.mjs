// Leest /wat-betekent een bericht van de gemeente goed?
//
//   node --test tools/site/test-lees.mjs
//
// De berichten zijn verzonnen, maar elke zin staat zo in echte bekendmakingen. Zeggen we te vroeg dat iets is besloten, of rekenen
// we met de verkeerde dag, dan mist iemand een termijn. Twijfelen we, dan hoort er niets te staan.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { test } from "node:test";

// In de browser begint een adres bij de hoofdmap van de site. Hier wijzen we die aan.
const root = new URL("../../", import.meta.url);
register("data:text/javascript," + encodeURIComponent(`export const resolve = (name, context, next) =>
  next(name.startsWith("/assets/") ? new URL(name.slice(1).split("?")[0], "${root}").href : name, context);`));
const { WORDS, clean, letterUrl, read } = await import(new URL("assets/site/lees.js", root));
const { day, iso } = await import(new URL("assets/site/termijn.js", root));

const NOW = day("2026-12-25");
const look = (text) => {
  const got = read(clean(text), NOW);
  return { ...got, start: got.start && iso(got.start), last: got.last && iso(got.last), safe: got.safe && iso(got.safe), names: got.words.map(({ id }) => id) };
};

test("verleend: 6 weken, vanaf de dag na het verzenden", () => {
  const got = look(`Verleende omgevingsvergunning Molenstraat 14
    Burgemeester en wethouders van Breda hebben een omgevingsvergunning verleend voor het bouwen van een dakterras op de locatie Molenstraat 14.
    Zaaknummer: Z2026-001234
    Verzonden op: 14 december 2026`);
  assert.deepEqual([got.state, got.decided, got.court, got.start, got.last], ["verleend", true, false, "2026-12-14", "2027-01-25"]);
  assert.deepEqual(got.about, { gemeente: "Breda", kenmerk: "Z2026-001234", plan: "het bouwen van een dakterras" });
});

test("een aanvraag: nog niets besloten, dus ook geen laatste dag", () => {
  const got = look(`Aangevraagde omgevingsvergunning, Kerkweg 3
    De gemeente Tilburg heeft op 10 december 2026 een aanvraag ontvangen voor het kappen van 2 bomen.
    Tegen een aanvraag kunt u geen bezwaar maken.`);
  assert.deepEqual([got.state, got.decided, got.last, got.safe], ["aanvraag", false, null, null]);
});

test("een besluit op een aanvraag is wel besloten", () => {
  assert.equal(look("Besluit op aanvraag omgevingsvergunning, Kerkweg 3. De vergunning is verleend. Verzonden op 15-12-2026.").state, "verleend");
});

test("wat de gemeente nog kan doen, is niet gebeurd", () => {
  assert.equal(look("Aanvraag omgevingsvergunning Kerkweg 3. De gemeente kan de vergunning verlenen of weigeren.").state, "aanvraag");
});

test("een ontwerp: de laatste dag uit het bericht gaat voor", () => {
  const got = look(`Ontwerpbesluit omgevingsvergunning Havenkade 8
    De gemeente Zwolle is van plan een vergunning te verlenen. Het ontwerp ligt vanaf 17 december 2026 tot en met 28 januari 2027 ter inzage. U kunt in die tijd een zienswijze indienen.`);
  assert.deepEqual([got.state, got.start, got.last], ["ontwerp", "2026-12-17", "2027-01-28"]);
});

test("'voor' een dag is tot en met de dag ervoor", () => {
  assert.equal(look("Ontwerpbesluit Havenkade 8. U kunt een zienswijze indienen vóór 28 januari 2027.").last, "2027-01-27");
});

test("verlengd, buiten behandeling, ingetrokken, geweigerd en gemeld", () => {
  assert.equal(look("Verlenging beslistermijn omgevingsvergunning Kerkweg 3").state, "verlengd");
  assert.equal(look("Aanvraag omgevingsvergunning buiten behandeling gesteld, Kerkweg 3").state, "buiten-behandeling");
  const back = look("Ingetrokken aanvraag omgevingsvergunning Kerkweg 3"), gone = look("Intrekking exploitatievergunning, Kerkweg 3. Verzonden op 14 december 2026.");
  assert.deepEqual([back.state, back.asked, gone.state, gone.asked, gone.last], ["ingetrokken", true, "ingetrokken", false, "2027-01-25"]);
  assert.equal(look("Geweigerde omgevingsvergunning, Kerkweg 3").state, "geweigerd");
  assert.equal(look("Sloopmelding Kerkweg 3. Wij hebben een melding ontvangen voor het verwijderen van asbest.").state, "melding");
});

test("een verkeersbesluit telt vanaf de publicatie", () => {
  const got = look(`Verkeersbesluit laadpaal Kerkweg
    Publicatiedatum: 22 december 2026
    Binnen 6 weken na publicatie kunt u bezwaar maken bij het college van burgemeester en wethouders.`);
  assert.deepEqual([got.state, got.traffic, got.start, got.last], ["besluit", true, "2026-12-22", "2027-02-02"]);
});

test("was er eerst een ontwerp, dan kun je alleen nog naar de rechter", () => {
  const got = look(`Verleende omgevingsvergunning, uitgebreide procedure, Havenkade 8
    De vergunning is verleend en verzonden op 14 december 2026. Belanghebbenden kunnen beroep instellen bij de rechtbank.`);
  assert.deepEqual([got.decided, got.court, got.last], [true, true, "2027-01-25"]);
});

test("staat er alleen op welke dag het is besloten, dan zeggen we wanneer je zeker op tijd bent", () => {
  const got = look("Aanwijzingsbesluit ondergrondse container. Besluitdatum: 16 december 2026. U kunt hiertegen bezwaar maken.");
  assert.deepEqual([got.last, got.safe], [null, "2027-01-27"]);
});

test("de dagen van een activiteit zijn geen laatste dag om te reageren", () => {
  const got = look("Verleende evenementenvergunning. Het college verleende een vergunning voor een ijsbaan op het plein van 13 t/m 16 januari 2027. U kunt bezwaar maken.");
  assert.deepEqual([got.state, got.last], ["verleend", null]);
});

test("woorden: het langste wint, elk woord één keer, en nooit midden in een ander woord", () => {
  assert.deepEqual(look("Buitenplanse omgevingsplanactiviteit. De omgevingsvergunning en nog een omgevingsvergunning.").names, ["omgevingsplanactiviteit", "omgevingsvergunning"]);
  assert.deepEqual(look("De afkapping van de kapstok").names, []);
  const { words: [word] } = look("Dit ligt ter inzage.");
  assert.equal("Dit ligt ter inzage.".slice(word.from, word.to), "ter inzage");
});

test("een gewone tekst zegt niets", () => {
  const got = look("Beste buren, zaterdag is er een feestje bij ons in de tuin.");
  assert.deepEqual([got.state, got.words.length, got.last], [null, 0, null]);
});

test("wat er bij het plakken meekomt gaat eraf", () => {
  assert.equal(clean("Besluit\u00a0van  de\u00adraad \n\n\n ter inzage\nNaar boven\nPermanente link\nhttps://voorbeeld.nl"), "Besluit van deraad\nter inzage");
});

test("de brief krijgt mee wat er in het bericht stond", () => {
  const url = (text, kind) => letterUrl(kind, read(clean(text), NOW));
  assert.equal(url("Verleende vergunning. Burgemeester en wethouders van Breda. Verzonden op 14 december 2026.", "besluit"), "/bezwaar-maken#brief&besluit=2026-12-14&gemeente=Breda");
  // Alleen een laatste dag die anders is dan wij uitrekenen, gaat mee.
  assert.equal(url("Ontwerpbesluit. Het ligt vanaf 17 december 2026 tot en met 28 januari 2027 ter inzage.", "ontwerp"), "/bezwaar-maken#brief&ontwerp=2026-12-17&tot=2027-01-28");
  assert.equal(url("Aanvraag vergunning Kerkweg 3", "aanvraag"), "/bezwaar-maken#brief&aanvraag");
});

test("elk woord dat we herkennen, staat uitgelegd op de pagina, en andersom", () => {
  const page = readFileSync(new URL("wat-betekent.html", root), "utf8");
  const explained = [...page.split('id="woorden"')[1].split("</section>\n\n<section")[0].matchAll(/<details id="([^"]+)" data-woorden/g)].map(([, id]) => id);
  assert.deepEqual([...explained].sort(), Object.keys(WORDS).sort());
});
