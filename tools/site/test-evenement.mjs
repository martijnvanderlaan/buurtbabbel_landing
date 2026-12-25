// Klopt de code die een organisator van /organisatoren kopieert?
//
//   node --test tools/site/test-evenement.mjs
//
// Onze server leest dezelfde velden (EventPageData.cs en StructuredEventDataExtractor.cs in de backend). Een uur verkeerd en
// iedereen staat voor een dichte deur.

import assert from "node:assert/strict";
import { test } from "node:test";
import "./adressen.mjs";

const { eventCode, eventData, kindOf } = await import(new URL("../../assets/site/evenement.js", import.meta.url));
const party = { name: "Straatfeest", date: "2027-06-26", from: "15:00", until: "22:00", place: "Speeltuin De Wip", street: "Molenstraat 14", town: "Breda", url: "voorbeeld.nl/straatfeest" };

test("alles ingevuld", () => {
  assert.deepEqual(eventData(party), {
    "@context": "https://schema.org",
    "@type": "Event",
    name: "Straatfeest",
    startDate: "2027-06-26T15:00:00+02:00",
    endDate: "2027-06-26T22:00:00+02:00",
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "Place", name: "Speeltuin De Wip", address: { "@type": "PostalAddress", streetAddress: "Molenstraat 14", addressLocality: "Breda", addressCountry: "NL" } },
    url: "https://voorbeeld.nl/straatfeest",
  });
});

test("de klok loopt goed, in de winter, in de zomer en op de dag dat hij verspringt", () => {
  const start = (date) => eventData({ ...party, date }).startDate;
  assert.equal(start("2027-01-16"), "2027-01-16T15:00:00+01:00");
  assert.equal(start("2027-03-28"), "2027-03-28T15:00:00+02:00");
  assert.equal(start("2027-10-31"), "2027-10-31T15:00:00+01:00");
});

test("na middernacht klaar, dan eindigt het op de dag erna", () => {
  assert.equal(eventData({ ...party, from: "21:00", until: "01:00" }).endDate, "2027-06-27T01:00:00+02:00");
});

test("zonder tijd alleen de dag, en zonder begin geen einde", () => {
  const data = eventData({ ...party, from: "", until: "22:00" });
  assert.deepEqual([data.startDate, data.endDate], ["2027-06-26", undefined]);
});

test("ontbreekt de naam, de dag of de plek, dan is er nog geen code", () => {
  for (const missing of [{ name: " " }, { date: "" }, { date: "2027-02-30" }, { town: "" }, { place: "", street: "" }]) assert.equal(eventData({ ...party, ...missing }), null, JSON.stringify(missing));
  assert.equal(eventData({ ...party, place: "" }).location.name, "Molenstraat 14");
});

test("gaat het niet door, dan staat dat in de code", () => {
  assert.equal(eventData({ ...party, off: true }).eventStatus, "https://schema.org/EventCancelled");
});

test("een adres dat geen adres is, laten we weg", () => {
  for (const url of ["", "straks", "javascript:alert(1)", "http://"]) assert.equal(eventData({ ...party, url }).url, undefined, url);
});

test("niets in een naam kan de code afbreken", () => {
  const code = eventCode(eventData({ ...party, name: "</script><b>Feest</b> \"extra\"" }));
  assert.equal(code.match(/<\/script>/g).length, 1);
  assert.equal(JSON.parse(code.split("\n").slice(1, -1).join("\n")).name, "</script><b>Feest</b> \"extra\"");
});

test("het icoon past bij de naam", () => {
  const kinds = { Straatfeest: "", Kledingruil: "markt", "Muziek op het plein": "muziek", Speelmiddag: "kinderen", "Samen eten": "etendrinken", Boekenclub: "cultuur", "Zwerfafval rapen": "buiten", "Yoga in het park": "sport" };
  for (const [name, kind] of Object.entries(kinds)) assert.equal(kindOf(name), kind, name);
});
