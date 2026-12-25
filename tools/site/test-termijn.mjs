// Kloppen de laatste dagen die /bezwaar-maken en /wat-betekent uitrekenen?
//
//   node --test tools/site/test-termijn.mjs
//
// De voorbeelden komen uit een uitspraak, uit de wet en uit een kalender. Klopt er hier iets niet, dan mist iemand een termijn.

import assert from "node:assert/strict";
import { test } from "node:test";
import { day, holiday, inWords, iso, lastDay } from "../../assets/site/termijn.js";

const last = (start, draft) => iso(lastDay(day(start), draft).last);

test("een besluit: 6 weken, vanaf de dag na het verzenden", () => {
  // Rechtbank Noord-Nederland: verzonden op 17 juni 2025, laatste dag 29 juli 2025.
  assert.equal(last("2025-06-17"), "2025-07-29");
  assert.equal(last("2026-09-14"), "2026-10-26");
  assert.equal(last("2026-08-24"), "2026-10-05");
});

test("een ontwerp: 6 weken, vanaf de eerste dag dat het ter inzage ligt", () => {
  assert.equal(last("2026-10-01", true), "2026-11-11");
});

test("eindigt het in het weekend, dan telt de maandag", () => {
  assert.equal(last("2026-09-12"), "2026-10-26"); // zaterdag 24 oktober
  assert.equal(last("2026-09-13"), "2026-10-26"); // zondag 25 oktober
  assert.equal(lastDay(day("2026-09-12")).why, "een zaterdag");
});

test("eindigt het op een feestdag, dan telt de eerste gewone dag", () => {
  assert.equal(last("2026-11-13"), "2026-12-28"); // eerste kerstdag 2026 is een vrijdag, tweede een zaterdag, dan zondag
  assert.equal(lastDay(day("2026-11-13")).why, "eerste kerstdag");
  assert.equal(last("2027-02-15"), "2027-03-30"); // tweede paasdag, 29 maart 2027
  assert.equal(last("2027-02-12"), "2027-03-30"); // Goede Vrijdag, daarna Pasen
  assert.equal(last("2027-03-25"), "2027-05-10"); // Hemelvaartsdag op 6 mei, 7 mei telt ook als feestdag, dan het weekend
  assert.equal(last("2025-11-20"), "2026-01-05"); // nieuwjaarsdag, 2 januari telt ook, dan het weekend
});

test("de feestdagen zelf", () => {
  const names = (year) => Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(year, 0, 1 + i))).filter((date) => date.getUTCFullYear() === year && holiday(date)).map((date) => `${iso(date).slice(5)} ${holiday(date)}`);
  assert.deepEqual(names(2027), [
    "01-01 nieuwjaarsdag", "03-26 Goede Vrijdag", "03-29 tweede paasdag", "04-27 Koningsdag", "05-05 Bevrijdingsdag", "05-06 Hemelvaartsdag",
    "05-07 een dag die net als een feestdag telt", "05-17 tweede pinksterdag", "12-25 eerste kerstdag", "12-26 tweede kerstdag",
  ]);
  assert.equal(holiday(day("2025-04-26")), "Koningsdag"); // 27 april 2025 is een zondag
  assert.equal(holiday(day("2025-04-27")), null);
  assert.equal(holiday(day("2028-04-17")), "tweede paasdag");
  assert.equal(holiday(day("2028-05-25")), "Hemelvaartsdag");
});

test("alleen echte dagen", () => {
  assert.equal(day("2026-02-30"), null);
  assert.equal(day(""), null);
  assert.equal(day("30-2-2026"), null);
  assert.equal(inWords(day("2026-10-26")), "maandag 26 oktober");
});
