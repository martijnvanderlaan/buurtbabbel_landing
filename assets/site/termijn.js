// Tot wanneer je kunt reageren op wat de gemeente bekendmaakt. Alles in hele dagen, los van de klok en de tijdzone.
//
// Een besluit: 6 weken, vanaf de dag nadat het is verzonden of bekendgemaakt (Algemene wet bestuursrecht, 6:7 en 6:8).
// Een ontwerp: 6 weken, vanaf de eerste dag dat het ter inzage ligt (3:16). Eindigen die op een zaterdag, een zondag of een
// feestdag, dan komen er dagen bij tot de eerste gewone dag (Algemene termijnenwet, 1 en 3).
//
// Getest in tools/site/test-termijn.mjs.

const DAY = 864e5;
export const plus = (date, days) => new Date(+date + days * DAY);
export const iso = (date) => date.toISOString().slice(0, 10);
/** De dag bij "2026-12-25", of null als dat geen dag is. */
export function day(text) {
  const date = /^\d{4}-\d\d-\d\d$/.test(text) ? new Date(`${text}T00:00:00Z`) : null;
  return date && !Number.isNaN(+date) && iso(date) === text ? date : null;
}
export const today = () => day(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date()));
export const between = (from, to) => Math.round((to - from) / DAY);

const written = (options) => { const format = new Intl.DateTimeFormat("nl-NL", { timeZone: "UTC", ...options }); return (date) => format.format(date); };
export const inWords = written({ weekday: "long", day: "numeric", month: "long" });
export const withYear = written({ day: "numeric", month: "long", year: "numeric" });
export const weekday = written({ weekday: "long" });

/** Eerste paasdag (de regel van Meeus, Jones en Butcher). */
function easter(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return new Date(Date.UTC(year, Math.floor(f / 31) - 1, (f % 31) + 1));
}

// Dagen die de regering gelijkstelt met een feestdag (Staatscourant 2025, 24713). De lijst loopt tot en met 2028.
const EQUAL = new Set(["2026-01-02", "2026-05-15", "2027-05-07", "2028-04-28", "2028-05-26"]);

/** Hoe een feestdag heet, of null. */
export function holiday(date) {
  const text = iso(date), year = date.getUTCFullYear(), sunday = easter(year);
  const king = day(`${year}-04-27`);
  const names = {
    [`${year}-01-01`]: "nieuwjaarsdag",
    [iso(plus(sunday, -2))]: "Goede Vrijdag",
    [iso(plus(sunday, 1))]: "tweede paasdag",
    [iso(king.getUTCDay() ? king : plus(king, -1))]: "Koningsdag",
    [`${year}-05-05`]: "Bevrijdingsdag",
    [iso(plus(sunday, 39))]: "Hemelvaartsdag",
    [iso(plus(sunday, 50))]: "tweede pinksterdag",
    [`${year}-12-25`]: "eerste kerstdag",
    [`${year}-12-26`]: "tweede kerstdag",
  };
  return names[text] ?? (EQUAL.has(text) ? "een dag die net als een feestdag telt" : null);
}

/**
 * De laatste dag om te reageren. [start] is de dag waarop een besluit is verzonden, of de eerste dag dat een ontwerp ter inzage
 * ligt ([draft]). [ends] is de dag waarop de 6 weken eigenlijk eindigen, en [why] waarom het een andere dag werd.
 */
export function lastDay(start, draft = false) {
  const ends = plus(start, draft ? 41 : 42);
  let last = ends;
  while (last.getUTCDay() % 6 === 0 || holiday(last)) last = plus(last, 1);
  return { ends, last, why: +last === +ends ? null : holiday(ends) ?? `een ${weekday(ends)}` };
}
