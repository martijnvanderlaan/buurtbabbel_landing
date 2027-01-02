// Een nagemaakte backend voor de buurtpagina's en de deelpagina. Alles wat hij vertelt is verzonnen.
//
//   node tools/site/fake-backend.mjs 8101
//   BB_API_BASE=http://127.0.0.1:8101 php -S 127.0.0.1:8123 -t . tools/site/router.php
//
// Daarna staan /schiedam, /rotterdam, /rotterdam/middelland, /haarlemmermeer/hoofddorp, /dongen en /texel
// vol met dingen rond vandaag. qa-places.mjs gebruikt hem met een vaste dag, en maakt hem daar ook stuk.
// De vorm van de antwoorden staat in docs/buurtpaginas.md in de app-repo.

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

/** Elke zaal heeft een eigen site: Molen De Zwaluw staat op molen.example. */
const site = (venue) => `${venue.split(" ")[0].normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}.example`;

/** Een deelcode zoals de backend ze maakt: 22 tekens. */
export const CODE = "AAAAAAAAAAAAAAAAAAAAAA";
/** Drie uitjes die samen zijn doorgestuurd (/k/<code>.<code>.<code>), en een dat voorbij is. */
export const [CONCERT, WALK, QUIZ, OVER] = ["B", "C", "D", "E"].map((letter) => letter.repeat(22));

// titel, tijd (of null), zaal, soort, labels, vanaf welke leeftijd
const ACTIVITIES = [
  ["Koffie en koek in het buurthuis", "09:30", "Buurthuis De Haven", null, ["gratis"]],
  ["Peuterdans", "10:15", "Bibliotheek aan de Vest", "kinderen", ["kinderen", "aanmelden"], 2],
  ["Rondleiding door de molen", "15:30", "Molen De Zwaluw", "cultuur", []],
  ["Open repetitie van het koor", null, "Grote Kerk", "muziek", ["gratis"]],
  ["Knutselen met klei", "16:00", "Atelier Zuid", "kinderen", ["kinderen"], 6],
  ["Samen eten: soep en brood", "17:30", "Buurthuis De Haven", "etendrinken", ["aanmelden"]],
  ["Pubquiz over de stad", "20:00", "Café De Sluis", null, []],
  ["An evening of chamber music", "20:15", "Theater aan de Haven", "muziek", [], null, "en"],
  ["Volle zaal: het toneelstuk van het jaar", "20:30", "Theater aan de Haven", "cultuur", ["uitverkocht"]],
  ["Hardlopen voor beginners", "19:00", "Sportpark West", "sport", ["gratis"]],
  ["Voorlezen in pyjama", "18:30", "Bibliotheek aan de Vest", "kinderen", ["kinderen", "gratis"], 3],
  ["Taalcafé", "10:00", "Bibliotheek aan de Vest", null, ["gratis"]],
  ["Boekenmarkt op het plein", "11:00", "Marktplein", "markt", ["gratis"]],
  ["Speurtocht door het park", "13:00", "Park Noord", "kinderen", ["kinderen"], 4],
  ["Wandeling langs het water met de vogelwacht van de streek en een gids die alles weet van trekvogels", "08:30", "Natuurcentrum De Rietkraag aan de Oude Trekvaart", "buiten", ["aanmelden"]],
  ["Schaken voor iedereen", null, "Buurthuis De Haven", "sport", []],
  ["Jazz op zondag", "15:00", "Café De Sluis", "muziek", ["gratis"]],
  ["Repaircafé", "13:30", "Buurthuis De Haven", null, ["gratis"]],
  ["Lezing over de geschiedenis van de haven", "19:30", "Museum aan de Kade", "cultuur", []],
  ["Kindertheater: de verdwaalde vis", "14:00", "Theater aan de Haven", "kinderen", ["kinderen"], 4],
];
const HEADLINES = [
  "Nieuwe brug krijgt naam van buurtbewoner", "Zwembad gaat in april weer open", "Raad stemt over plan voor het stationsplein",
  "Vrijwilligers planten duizend bollen", "Bushalte tijdelijk verplaatst", "School wint prijs met groen dak", "Winkelstraat krijgt bredere stoep",
];

/** Alle antwoorden, met de dagen geteld vanaf `today` (jjjj-mm-dd). */
export function answers(today) {
  const day = (n) => new Date(Date.parse(`${today}T12:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const zone = (date) => new Intl.DateTimeFormat("en", { timeZone: "Europe/Amsterdam", timeZoneName: "longOffset" }).format(new Date(`${date}T12:00Z`)).split("GMT")[1];
  const moment = (date, time) => `${date}T${time}${zone(date)}`;

  let link = 0;
  /** Eén activiteit; `n` kiest uit de lijst hierboven. */
  function activity(n, date, more = {}) {
    const [title, time, venue, type, labels, fromAge = null, lang = null] = ACTIVITIES[n % ACTIVITIES.length];
    const item = { title, lang, day: date, time, lastDay: null, venue, area: null, scope: "own", type, labels, fromAge, rank: ++link, ...more };
    const half = item.time === null || item.lastDay !== null ? null : new Date(Date.parse(moment(date, item.time)) + 18e5).toISOString();
    return { ...item, goneAt: half ?? moment(item.lastDay ?? date, "23:59:59"), source: { name: venue, url: `https://${site(venue)}/${link}` } };
  }
  /** Wat het nieuws over een evenement schrijft. */
  const headline = (title, moment, goesOn = false) => ({ title, publishedAt: moment, source: { name: "De Streekbode", url: `https://streekbode.example/${++link}` }, goesOn });
  const onDay = (n, count, from, more) => ({ date: day(n), items: Array.from({ length: count }, (_, i) => activity(from + i, day(n), more?.(i))), left: 0 });
  const news = (count, more = () => ({})) =>
    HEADLINES.slice(0, count).map((title, i) => ({ title, day: day(-i), area: null, scope: "own", source: { name: "De Streekbode", url: `https://streekbode.example/${i}` }, ...more(i) }));
  const notice = (text, street, status, ago, until = null) => ({
    text, street, area: null, status, day: day(-ago), respondUntil: until === null ? null : day(until), source: { name: "overheid.nl", url: `https://bekendmakingen.example/${++link}` },
  });
  const street = {
    items: [
      notice("Straat dicht voor nieuw riool", "Voorbeeldstraat", "besluit", 2, 40), notice("12 bomen mogen weg", "Voorbeeldplein", "besluit", 3, 38), notice("Plan voor 40 nieuwe woningen", "Voorbeeldkade", "ontwerp", 5, 30),
      notice("Vergunning aangevraagd voor een terras", "Voorbeeldlaan", "aanvraag", 6), notice("Tijdelijk meer geluid toegestaan", "Voorbeeldplein", "besluit", 8), notice("Laadpaal erbij", "Voorbeeldweg", "melding", 9),
      notice("Parkeren kan er straks niet meer", "Voorbeeldstraat", null, 12), notice("Een café wil langer open", "Voorbeeldkade", "aanvraag", 14),
    ],
    left: 4,
    building: { count: 9, streetCount: 3, streets: [{ name: "Voorbeeldstraat", count: 5 }, { name: "Voorbeeldlaan", count: 3 }, { name: "Voorbeeldweg", count: 1 }] },
  };
  const announced = [
    ["Kermis", 17, 21, "Voorbeeldplein", "aanvraag"], ["Avondvierdaagse", 30, null, null, "besluit"], ["Rommelmarkt van de voetbalclub", 45, null, "Voorbeeldlaan", "melding"],
  ].map(([title, from, to, where, status]) => ({ title, day: day(from), lastDay: to === null ? null : day(to), time: null, street: where, area: null, status, source: { name: "overheid.nl", url: `https://bekendmakingen.example/${++link}` } }));
  announced[0].inTheNews = headline("Kermis gaat door, met een paar attracties minder", moment(day(-3), "00:00:00"), true);
  const running = [["Expositie: licht op het water", 25], ["IJsbaan op het plein", 4], ["Kunst in de wachtkamer", 60]].map(([title, until], i) =>
    activity(2, day(-10 - i), { title, time: null, lastDay: day(until), labels: [] }));

  const page = (path, kind, name, where, parts = {}) => [
    `/public/places/${path}`,
    {
      place: { path, kind, name, in: where }, updatedAt: moment(today, "14:40:00"), validUntil: moment(day(1), "00:00:00"), index: false,
      days: [], running: [], elsewhere: [], news: [], announced: [], street: null, within: [], nearby: [{ path: "vlaardingen", name: "Vlaardingen" }, { path: "delft", name: "Delft" }], ...parts,
    },
  ];
  const near = (i) => (i % 3 === 0 ? {} : { scope: "near", area: i % 3 === 1 ? "Cool" : "Oude Westen" });
  const windy = { inTheNews: headline("Hardlopen in Sportpark West en de training voor de jeugd gaan vanavond niet door vanwege harde wind", moment(today, "08:15:00")) };
  const busy = Array.from({ length: 14 }, (_, n) => onDay(n, n === 0 ? 12 : n % 7 === 0 ? 1 : 4 + (n % 4), n * 3, (i) => (n === 0 && i === 9 ? windy : {})));

  const row = (path, kind, name, activities, index = false) => ({
    path, kind, name, in: `in ${name}`, latitude: 52, longitude: 5, activities, sources: activities === 0 ? 0 : 6, largestShare: 0.3, news: 5, notices: 8, index,
  });
  return Object.fromEntries([
    page("schiedam", "gemeente", "Schiedam", "in Schiedam", { index: true, follow: CODE, days: busy, running, news: news(7), announced, street }),
    page("rotterdam", "gemeente", "Rotterdam", "in Rotterdam", { days: busy.map((one) => ({ ...one, left: 40 })), running, news: news(7), announced, street }),
    page("rotterdam/middelland", "wijk", "Middelland", "in Middelland", {
      follow: CODE, days: Array.from({ length: 14 }, (_, n) => onDay(n, n < 6 ? 7 : 2, n * 4, near)), running: running.map((one) => ({ ...one, scope: "near", area: "Cool" })),
      elsewhere: [activity(18, day(2), { scope: "elsewhere", area: "Hoogvliet" })], news: news(3, (i) => (i === 1 ? { area: "Middelland" } : { scope: "elsewhere" })), street,
      nearby: [{ path: "rotterdam/oude-westen", name: "Oude Westen" }, { path: "rotterdam/cool", name: "Cool" }],
    }),
    page("haarlemmermeer/hoofddorp", "plaats", "Hoofddorp", "in Hoofddorp", {
      days: [onDay(0, 4, 1), onDay(3, 3, 9)], elsewhere: [activity(12, day(4), { scope: "elsewhere", area: "Nieuw-Vennep" })], news: news(4), street: { ...street, left: 0, building: null },
    }),
    page("dongen", "gemeente", "Dongen", "in Dongen", { days: [onDay(4, 2, 12)], news: news(6), announced: announced.slice(0, 1), street }),
    page("texel", "gemeente", "Texel", "op Texel"),
    page("delft", "gemeente", "Delft", "in Delft", { days: [onDay(0, 3, 2), onDay(1, 2, 6)] }),
    ["/public/places", {
      updatedAt: moment(today, "14:40:00"),
      places: [row("schiedam", "gemeente", "Schiedam", 80, true), row("rotterdam", "gemeente", "Rotterdam", 400), row("rotterdam/middelland", "wijk", "Middelland", 60), row("texel", "gemeente", "Texel", 0)],
    }],
    [`/public/items/${CODE}`, {
      code: CODE, kind: "event", title: "Jazz op zondag", when: "zo 7 mrt · 15:00", place: "Middelland", city: "Rotterdam", summary: "Elke zondag een andere band.", status: "upcoming",
      source: { name: "Café De Sluis", url: `https://${site("Café")}/jazz` }, upcoming: [], inTheNews: headline("Jazz op zondag verhuist naar de Grote Kerk", moment(day(-1), "17:20:00")),
    }],
    ...[
      [CONCERT, "Nieuwjaarsconcert", 3, "15:00", "muziek", "Cool", "Rotterdam", "Het stadsorkest speelt walsen en filmmuziek. Na afloop is er koffie met oliebollen in de foyer."],
      [WALK, "Wandeling langs het water met de vogelwacht van de streek en een gids die alles weet van trekvogels", 4, "08:30", "buiten", "Hoogvliet", "Rotterdam", "Trek stevige schoenen aan."],
      [QUIZ, "Pubquiz over de stad", 4, "20:00", null, "Rotterdam Centrum", null, ""],
      [OVER, "Boekenmarkt op het plein", -3, "11:00", "markt", "Rotterdam", null, "Meer dan veertig kramen."],
    ].map(([code, title, away, time, eventType, place, city, summary]) => {
      const [, month, number] = day(away).split("-").map(Number), weekday = ["zo", "ma", "di", "wo", "do", "vr", "za"][new Date(`${day(away)}T12:00Z`).getUTCDay()];
      const name = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"][month - 1];
      return [`/public/items/${code}`, {
        code, kind: "event", title, summary, status: away < 0 ? "past" : "upcoming", startsAt: moment(day(away), time), when: `${weekday} ${number} ${name} · ${time}`, place, city, eventType,
        source: { name: "De Agenda", url: `https://agenda.example/${code}` }, upcoming: [], inTheNews: code === WALK ? headline("Wandeling met de vogelwacht een week later", moment(today, "08:15:00")) : null,
      }];
    }),
  ]);
}

/**
 * @param {{ today: string, port?: number }} options
 * @returns de basis-URL, wat er gevraagd is (`asked`), een schakelaar om hem stuk te maken (`broken`) en `stop`
 */
export async function startBackend({ today, port = 0 }) {
  const known = answers(today);
  const backend = { base: "", asked: [], broken: false, stop: () => server.close() };
  const server = createServer(async (request, response) => {
    backend.asked.push(request.url);
    // Net als de echte: niet meteen. Zo is te zien of bezoekers tegelijk niet allemaal opnieuw vragen.
    await new Promise((done) => setTimeout(done, 40));
    if (request.url.endsWith("/card.png")) {
      response.writeHead(200, { "Content-Type": "image/png" }).end(readFileSync(new URL("../../assets/weekoverzicht/delen.png", import.meta.url)));
      return;
    }
    const status = backend.broken ? 503 : known[request.url] ? 200 : 404;
    response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(status === 200 ? known[request.url] : { error: status }));
  });
  await new Promise((ready) => server.listen(port, "127.0.0.1", ready));
  backend.base = `http://127.0.0.1:${server.address().port}`;
  return backend;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  const { base } = await startBackend({ today, port: Number(process.argv[2] ?? 8101) });
  console.log(`nagemaakte backend op ${base}, met ${today} als vandaag`);
}
