// Toetst het briefje en de regels voor een groep met je buren (assets/site/briefje.js): node --test tools/site/test-briefje.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import "./adressen.mjs";

const { PURPOSES, groupNames, invite, note, noteText, rules, rulesText, theStreet } = await import("../../assets/site/briefje.js");

test("de of het, en anders alleen de naam", () => {
  for (const [name, said] of [
    ["Molenstraat", "de Molenstraat"], ["Prinsengracht", "de Prinsengracht"], ["Kerkweg", "de Kerkweg"], ["Grote Markt", "de Grote Markt"],
    ["Molenplein", "het Molenplein"], ["Wilhelminapark", "het Wilhelminapark"], ["Kerkstraatje", "het Kerkstraatje"], ["Molenweggetje", "het Molenweggetje"], ["Achterlaantje", "het Achterlaantje"], ["Begijnhofje", "het Begijnhofje"],
    ["Middelland", "Middelland"], ["Beverwijk", "Beverwijk"], ["Rozenhof", "Rozenhof"], ["Oranje", "Oranje"],
  ]) assert.equal(theStreet(name), said);
});

test("namen voor de groep, met een hoofdletter", () => {
  assert.deepEqual(groupNames("  molenstraat "), ["Buren Molenstraat", "Wij van de Molenstraat", "Molenstraat onder elkaar", "Buurtapp Molenstraat"]);
  assert.deepEqual(groupNames("   "), []);
  assert.equal(groupNames("ijsbaanpad")[1], "Wij van het IJsbaanpad");
  assert.equal(groupNames("élisestraat")[0], "Buren Élisestraat");
});

test("een link om mee te doen", () => {
  const code = "FbX3kPq9ZrT2LmN8vYwC1a";
  assert.deepEqual(invite(`https://chat.whatsapp.com/${code}`), { app: "WhatsApp", url: `https://chat.whatsapp.com/${code}` });
  assert.deepEqual(invite(` chat.whatsapp.com/${code}?mode=ac_t `), { app: "WhatsApp", url: `https://chat.whatsapp.com/${code}` });
  assert.deepEqual(invite("https://signal.group/#CjQKIBq1abcdef"), { app: "Signal", url: "https://signal.group/#CjQKIBq1abcdef" });
  assert.deepEqual(invite("t.me/+AbCdEf12345"), { app: "Telegram", url: "https://t.me/+AbCdEf12345" });
  for (const wrong of ["", "hallo", "https://buurtbabbel.app/buurtapp", "https://chat.whatsapp.com/", "https://wa.me/31612345678", "javascript:alert(1)", "https://chat.whatsapp.com.evil.example/abcdefghijk", "https://signal.group/"]) assert.equal(invite(wrong), null, wrong);
});

test("het briefje zonder link vraagt om een berichtje", () => {
  const empty = note({}), parts = Object.fromEntries(empty.regels);
  assert.deepEqual(empty.kop, { mist: "Naam van de groep" });
  assert.equal(parts.wat, "Er is nu een groep in WhatsApp voor onze buurt.");
  assert.match(parts.mee, /Laat het me weten/);
  assert.deepEqual(parts.wie, { mist: "Je naam en huisnummer" });
  assert.equal(empty.code, null);
});

test("het briefje met een link heeft een code, en als tekst de link zelf", () => {
  const now = { group: "Buren Molenstraat", purposes: ["samen", "vragen", "lenen"], link: "https://chat.whatsapp.com/FbX3kPq9ZrT2LmN8vYwC1a", who: "Sanne, nummer 12" };
  const parts = Object.fromEntries(note(now).regels);
  assert.equal(parts.wat, "Er is nu een groep in WhatsApp voor onze buurt. Daarin kun je iets vragen, spullen lenen en samen iets regelen.");
  assert.match(parts.mee, /Richt de camera/);
  assert.equal(note(now).code, now.link);
  assert.equal(noteText(now), `Buren Molenstraat

Hallo buren,

${parts.wat}

Doe je mee? ${now.link}

Iedereen in de groep kan je telefoonnummer zien. Je kunt er altijd weer uit.

Groet,
Sanne, nummer 12`);
  assert.match(noteText({ ...now, who: "" }), /Groet,\n\[je naam en huisnummer\]$/);
  assert.match(note({ ...now, link: "https://signal.group/#CjQKIBq1abcdef" }).regels[1][1], /groep in Signal/);
  assert.match(note({ purposes: ["waarschuwen"] }).regels[1][1], /Daarin kun je elkaar waarschuwen\.$/);
});

test("de regels volgen waar de groep voor is, en passen in de beschrijving", () => {
  assert.equal(rules({}).length, 5);
  assert.ok(!rulesText({ purposes: ["lenen"] }).includes("112"));
  const all = rulesText({ purposes: Object.keys(PURPOSES) });
  assert.ok(all.includes("Bel eerst 112"));
  assert.ok(all.includes("terugbrengt"));
  assert.ok(all.length <= 512, `${all.length} tekens`);
});
