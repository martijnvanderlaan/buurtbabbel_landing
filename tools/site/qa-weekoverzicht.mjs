// Elke stand van het weekoverzicht: aanmelden, bevestigen, instellingen en afmelden.
//
// De pagina's praten met de backend. Hier speelt de test die na, zodat ook te zien is wat er
// gebeurt bij een oude link, een fout of een backend die uit staat. Eén regel is één stand:
// doe iets, en kijk of de juiste kop in beeld staat. qa.mjs toetst daarna wat er te zien is.

const PLACE = { place: "AAAAAAAAAAAAAAAAAAAAAA", name: "Middelland", town: "Rotterdam" };
const OTHER = { place: "BBBBBBBBBBBBBBBBBBBBBB", name: "Lombok", town: "Utrecht" };
const TOKEN = "#t=AQEBtest";

const OPEN = { open: true, reason: null, nextMailOn: "2030-01-04", atOnce: false };
const PREVIEW = {
  ...PLACE,
  events: 21,
  eventsInTown: 21,
  notices: 2,
  news: 1,
  reachMeters: 3000,
  worthSending: true,
  examples: [
    { title: "Kerstmarkt op het Heemraadsplein", meta: "Za 20 dec, 14:00 · 400 m" },
    { title: "Terras, Henegouwerlaan", meta: "200 m · vergunning gegeven" },
  ],
};
const LESS = { address: "t•••@buurtbabbel.app", ...PLACE, frequency: "weekly", paused: false, nextMailOn: "2030-01-04", choices: null };
const SETTINGS = {
  ...LESS,
  choices: {
    reachMeters: null,
    reachSteps: [1000, 3000, 10000, 20000],
    events: true,
    everyWeek: true,
    notices: true,
    news: true,
    hiddenEventTypes: ["sport"],
    eventTypes: ["muziek", "kinderen", "sport", "cultuur", "markt", "etendrinken", "buiten"],
    moment: "friday-morning",
  },
};
const CONFIRMED = { status: "confirmed", name: PLACE.name, town: PLACE.town, atOnce: false, firstMailOn: "2030-01-04", manageToken: "AQEBnew" };

/** Een antwoord dat geen 200 is, zoals de backend het geeft. */
const refuse = (status, code) => ({ status, body: { error: code, code } });
const click = (name) => (page) => page.getByRole("button", { name, exact: true }).click();
const box = (page, name) => page.locator(`input[type="checkbox"][name="${name}"]`);
/** Het formulier komt pas na een antwoord van de backend, en mag dan de rest van de pagina niet wegschuiven. */
const stays = async (page) => {
  const moved = await page.evaluate(() => new Promise((done) => {
    let sum = 0;
    new PerformanceObserver((list) => { for (const { value } of list.getEntries()) sum += value; }).observe({ type: "layout-shift", buffered: true });
    setTimeout(() => done(sum), 100);
  }));
  if (moved > 0.1) throw new Error(`de pagina verspringt tijdens het laden: ${moved.toFixed(2)}`);
};

/** Een foutregel waar je zelf naar moet zoeken, is er voor de meesten niet. */
const inWindow = async (page, text) => {
  const line = await page.getByText(text).boundingBox({ timeout: 2000 });
  if (line.y + line.height > page.viewportSize().height) throw new Error(`staat onder de rand van het scherm: ${text}`);
};

/** De balk met Bewaar blijft in beeld. Wie met Tab door de keuzes loopt, moet zien waar hij is. */
const inSight = async (page) => {
  await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); });
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    const under = await page.evaluate(async () => {
      // Safari schuift de pagina pas bij het volgende beeld mee met de keuze.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const at = document.activeElement;
      if (at === document.body || at.closest(".save")) return null;
      const [place, bar] = [at.getBoundingClientRect(), document.querySelector(".save").getBoundingClientRect()];
      return place.bottom > bar.top && place.top < bar.bottom ? at.closest("label")?.innerText ?? at.innerText : null;
    });
    if (under) throw new Error(`met Tab onder de balk: ${under}`);
  }
};

const open = {
  "GET /email/signup": OPEN,
  "POST /email/place": PLACE,
  [`GET /email/preview/${PLACE.place}`]: PREVIEW,
  "POST /email/subscribe": { status: 202 },
};

export const scenes = [
  {
    path: "/weekoverzicht",
    answers: open,
    steps: [
      { see: "Op vrijdag in je mail: wat er speelt in je buurt", also: "Je postcode" },
      { do: stays },
      { do: click("Kijk wat er speelt"), also: "Vul je postcode in" },
      {
        do: async (page) => {
          await page.getByLabel("Je postcode").fill("3021 ca");
          await page.keyboard.press("Enter");
        },
        also: "Deze week: 21 activiteiten, 2 vergunningen en 1 nieuwsbericht",
      },
      { do: click("Meld me aan"), also: "Vul je e-mailadres in" },
      {
        do: async (page) => {
          await page.getByLabel("Je e-mailadres").fill("test@buurtbabbel.app");
          // Het vinkje is het laatste wat je ziet, zoals op een telefoon.
          await page.evaluate(() => scrollBy(0, document.querySelector("[name=consent]").getBoundingClientRect().bottom - innerHeight));
          await page.keyboard.press("Enter");
          await inWindow(page, "Zet dit vinkje aan");
        },
        also: "Zet dit vinkje aan",
      },
      {
        do: async (page) => {
          await page.getByLabel("Ja, stuur mij het weekoverzicht").check();
          await page.getByText("Zet dit vinkje aan").waitFor({ state: "detached", timeout: 2000 });
          await click("Meld me aan")(page);
        },
        see: "Nog één stap: kijk in je mail",
        also: "Je eerste overzicht komt vrijdag 4 januari.",
      },
    ],
  },
  // Wat er te doen is, is voor een deel of helemaal buiten de eigen plaats.
  ...[
    [{ events: 12, eventsInTown: 5 }, "Deze week: 12 activiteiten (5 in Rotterdam), 2 vergunningen en 1 nieuwsbericht. Daar kiezen we er hoogstens 10 uit, zoals:"],
    [{ events: 3, eventsInTown: 0 }, "Deze week: 3 activiteiten in de omgeving, 2 vergunningen en 1 nieuwsbericht. Zoals:"],
    [{ events: 3, eventsInTown: 0 }, "In Rotterdam zelf vonden we deze week geen activiteiten."],
    [{ events: 0, eventsInTown: 0, news: 0, worthSending: false }, "Deze week: geen activiteiten, wel 2 vergunningen. Dat is te weinig voor een mail."],
    [{ events: 0, eventsInTown: 0, notices: 0, news: 0, worthSending: false, examples: [] }, "Deze week vonden we hier niets."],
    // Waar nog niemand meelas: wat er is komt van de vergunningen, de rest zoeken we nog.
    [{ events: 0, eventsInTown: 0, news: 0, worthSending: false, isNew: true }, "Deze week: geen activiteiten, wel 2 vergunningen:"],
    [{ events: 3, eventsInTown: 0, isNew: true }, "In Rotterdam zoeken we nog niet naar nieuws en agenda's. Dat doen we zodra je bent aangemeld."],
    [{ events: 0, eventsInTown: 0, notices: 0, news: 0, worthSending: false, isNew: true, examples: [] }, "Deze week vonden we hier nog niets."],
  ].map(([week, text]) => ({
    path: "/weekoverzicht",
    answers: { ...open, [`GET /email/preview/${PLACE.place}`]: { ...PREVIEW, ...week } },
    steps: [
      {
        do: async (page) => {
          await page.getByLabel("Je postcode").fill("3021 CA");
          await click("Kijk wat er speelt")(page);
        },
        also: text,
      },
    ],
  })),
  // Uit de app: de buurt is al bekend, tenzij wij hem niet kennen.
  {
    path: `/weekoverzicht#van=app&buurt=${PLACE.place}`,
    answers: open,
    steps: [
      { also: "Middelland, Rotterdam" },
      {
        do: async (page) => {
          await page.getByLabel("Je e-mailadres").fill("test@buurtbabbel.app");
          await page.getByLabel("Ja, stuur mij het weekoverzicht").check();
          await click("Meld me aan")(page);
        },
        see: "Nog één stap: kijk in je mail",
      },
    ],
  },
  {
    path: `/weekoverzicht#van=app&buurt=${PLACE.place}`,
    answers: { ...open, [`GET /email/preview/${PLACE.place}`]: refuse(404, "place") },
    steps: [{ also: "Je postcode" }],
  },
  // Nog eens uit de app, met een andere buurt: Safari neemt hetzelfde tabblad, en dan verandert alleen de hash.
  {
    path: `/weekoverzicht#van=app&buurt=${PLACE.place}`,
    answers: { ...open, [`GET /email/preview/${OTHER.place}`]: { ...PREVIEW, ...OTHER } },
    steps: [
      { also: "Middelland, Rotterdam" },
      {
        do: async (page) => {
          await page.getByLabel("Je e-mailadres").fill("test@buurtbabbel.app");
          await page.evaluate((place) => { location.hash = `van=app&buurt=${place}`; }, OTHER.place);
          await page.getByText("Lombok, Utrecht").waitFor();
          const [address, down] = await page.evaluate(() => [document.querySelector('.wo input[type="email"]').value, scrollY]);
          if (address || down) throw new Error(`nog eens uit de app: "${address}" staat er nog, ${down} px naar beneden`);
        },
        also: "Lombok, Utrecht",
      },
    ],
  },
  // In het weekend: de anderen hebben de mail van deze week al.
  {
    path: "/weekoverzicht",
    answers: { ...open, "GET /email/signup": { ...OPEN, atOnce: true } },
    steps: [
      {
        do: async (page) => {
          await page.getByLabel("Je postcode").fill("3021 CA");
          await click("Kijk wat er speelt")(page);
          await page.getByLabel("Je e-mailadres").fill("test@buurtbabbel.app");
          await page.getByLabel("Ja, stuur mij het weekoverzicht").check();
          await click("Meld me aan")(page);
        },
        see: "Nog één stap: kijk in je mail",
        also: "Het overzicht van deze week krijg je dan meteen.",
      },
    ],
  },
  // Dat belooft het formulier alleen waar het zo is: niet in een plaats die nieuw voor ons is, en niet bij te weinig.
  ...[{ isNew: true }, { worthSending: false }].map((week) => ({
    path: "/weekoverzicht",
    answers: { ...open, "GET /email/signup": { ...OPEN, atOnce: true }, [`GET /email/preview/${PLACE.place}`]: { ...PREVIEW, ...week } },
    steps: [
      {
        do: async (page) => {
          await page.getByLabel("Je postcode").fill("3021 CA");
          await click("Kijk wat er speelt")(page);
          await page.getByLabel("Je e-mailadres").fill("test@buurtbabbel.app");
          await page.getByLabel("Ja, stuur mij het weekoverzicht").check();
          await click("Meld me aan")(page);
          await page.getByText("Pas daarna ben je aangemeld.").waitFor();
          if (await page.getByText("Het overzicht van deze week").isVisible()) throw new Error("belooft een mail die niet komt");
        },
        see: "Nog één stap: kijk in je mail",
      },
    ],
  })),
  {
    path: "/weekoverzicht",
    answers: { "GET /email/signup": { open: false, reason: "off", nextMailOn: null, atOnce: false } },
    steps: [{ see: "Op vrijdag in je mail: wat er speelt in je buurt", also: "Aanmelden kan op dit moment niet" }],
  },
  {
    path: "/weekoverzicht",
    answers: { "GET /email/signup": { open: false, reason: "no-room", nextMailOn: null, atOnce: false } },
    steps: [{ also: "Het weekoverzicht zit vol" }],
  },
  { path: "/weekoverzicht", answers: {}, steps: [{ also: "Aanmelden kan nu even niet" }] },
  { path: "/", answers: open, only: "#weekoverzicht", steps: [{ see: "Liever per mail?", also: "Je postcode" }] },

  {
    path: `/weekoverzicht/bevestigen${TOKEN}`,
    answers: { "POST /email/confirm": CONFIRMED },
    steps: [{ see: "Nog één klik" }, { do: click("Ja, stuur mij het weekoverzicht"), see: "Je bent aangemeld", also: "vrijdag 4 januari" }],
  },
  {
    path: `/weekoverzicht/bevestigen${TOKEN}`,
    answers: { "POST /email/confirm": { ...CONFIRMED, isNew: true } },
    steps: [{ do: click("Ja, stuur mij het weekoverzicht"), also: "We zoeken nu uit wat er in Rotterdam speelt. Je eerste overzicht komt vrijdag 4 januari." }],
  },
  {
    path: `/weekoverzicht/bevestigen${TOKEN}`,
    answers: { "POST /email/confirm": { ...CONFIRMED, status: "already" }, "POST /email/refuse": { status: 204 } },
    steps: [{ do: click("Ja, stuur mij het weekoverzicht"), see: "Je was al aangemeld" }],
  },
  {
    path: `/weekoverzicht/bevestigen${TOKEN}`,
    answers: { "POST /email/refuse": { status: 204 } },
    steps: [{ do: click("Nee, wis mijn adres"), see: "Je adres is gewist" }],
  },
  {
    path: `/weekoverzicht/bevestigen${TOKEN}`,
    answers: { "POST /email/confirm": refuse(410, "gone") },
    steps: [{ do: click("Ja, stuur mij het weekoverzicht"), see: "Deze knop werkt niet meer" }],
  },
  {
    path: `/weekoverzicht/bevestigen${TOKEN}`,
    answers: { "POST /email/confirm": refuse(401, "bad-link") },
    steps: [{ do: click("Ja, stuur mij het weekoverzicht"), see: "Deze link klopt niet" }],
  },
  { path: "/weekoverzicht/bevestigen", answers: {}, steps: [{ see: "Open deze pagina vanuit je mail" }] },

  {
    path: `/weekoverzicht/instellingen${TOKEN}`,
    answers: {
      "GET /email/settings": SETTINGS,
      "PUT /email/settings": (body) => ({ ...SETTINGS, choices: { ...SETTINGS.choices, ...body } }),
      "POST /email/place": refuse(404, "place"),
      "POST /email/data": { status: 202 },
    },
    steps: [
      { see: "Je weekoverzicht", also: "Middelland, Rotterdam" },
      { do: (page) => page.getByText("Welke soorten activiteiten").first().click(), also: "Kunst en cultuur" },
      { do: inSight },
      {
        do: async (page) => {
          await click("Andere postcode")(page);
          await page.getByLabel("Je nieuwe postcode").fill("9999 ZZ");
          await click("Zoek")(page);
        },
        also: "Deze postcode kennen we niet",
      },
      { do: click("Stuur mij mijn gegevens"), also: "Je krijgt zo een mail met alles" },
      {
        do: async (page) => {
          await box(page, "events").uncheck();
          if (await box(page, "everyWeek").isVisible()) throw new Error("zonder activiteiten staat er ook niet wat er elke week is");
          await box(page, "events").check();
          await box(page, "everyWeek").uncheck();
          await click("Bewaar")(page);
        },
        also: "Bewaard. Je volgende mail komt vrijdag 4 januari.",
      },
      {
        do: async (page) => {
          const kept = { events: await box(page, "events").isChecked(), everyWeek: await box(page, "everyWeek").isChecked() };
          if (!kept.events || kept.everyWeek) throw new Error(`niet bewaard zoals gekozen: ${JSON.stringify(kept)}`);
        },
        also: "Elke week in je buurt",
      },
    ],
  },
  {
    path: `/weekoverzicht/instellingen${TOKEN}`,
    answers: { "GET /email/settings": refuse(410, "expired"), "POST /email/link": { status: 202 } },
    steps: [{ see: "Deze link is te oud" }, { do: click("Mail mij een nieuwe link"), see: "Kijk in je mail" }],
  },
  { path: `/weekoverzicht/instellingen${TOKEN}`, answers: { "GET /email/settings": refuse(503, "off") }, steps: [{ see: "Je instellingen laden niet" }] },
  { path: `/weekoverzicht/instellingen${TOKEN}`, answers: { "GET /email/settings": refuse(410, "gone") }, steps: [{ see: "Je bent afgemeld" }] },
  { path: `/weekoverzicht/instellingen${TOKEN}`, answers: { "GET /email/settings": refuse(401, "bad-link") }, steps: [{ see: "Deze link klopt niet" }] },
  { path: "/weekoverzicht/instellingen", answers: {}, steps: [{ see: "Open deze pagina vanuit je mail" }] },
  // Met een link voor minder mail kun je niets instellen: die hoort bij afmelden.
  { path: `/weekoverzicht/instellingen${TOKEN}`, answers: { "GET /email/settings": LESS }, steps: [{ see: "Wil je je afmelden?" }] },

  {
    path: `/weekoverzicht/afmelden${TOKEN}`,
    answers: {
      "GET /email/settings": LESS,
      "POST /email/less": (body) => ({ ...LESS, frequency: body.choice === "fortnightly" ? "fortnightly" : "weekly", paused: body.choice === "pause" }),
      "POST /email/unsubscribe": { wasSubscribed: true },
    },
    steps: [
      { see: "Wil je je afmelden?", also: "Het gaat om t•••@buurtbabbel.app." },
      { do: click("Eén keer in de twee weken"), see: "Voortaan één mail in de twee weken", also: "vrijdag 4 januari" },
      { do: click("Toch elke week"), see: "Gelukt, alles is weer zoals het was" },
    ],
  },
  {
    path: `/weekoverzicht/afmelden${TOKEN}&doe=pauze`,
    answers: {
      "GET /email/settings": LESS,
      "POST /email/less": { ...LESS, paused: true },
      "POST /email/unsubscribe": { wasSubscribed: true },
    },
    steps: [
      { see: "Vier weken pauze?" },
      { do: click("Ja, 4 weken pauze"), see: "Je hebt vier weken pauze" },
      { do: click("Meld je af"), see: "Wil je je afmelden?" },
      { do: click("Ja, meld me af"), see: "Je bent afgemeld" },
      { do: click("Te vaak"), also: "Dank je." },
    ],
  },
  // De backend zegt niet om wie het gaat, maar afmelden kan toch.
  {
    path: `/weekoverzicht/afmelden${TOKEN}`,
    answers: { "GET /email/settings": refuse(410, "expired"), "POST /email/unsubscribe": refuse(503, "off") },
    steps: [{ see: "Wil je je afmelden?" }, { do: click("Ja, meld me af"), also: "Dit werkt nu even niet" }],
  },
  { path: `/weekoverzicht/afmelden${TOKEN}`, answers: { "GET /email/settings": refuse(410, "gone") }, steps: [{ see: "Je bent al afgemeld" }] },
  { path: `/weekoverzicht/afmelden${TOKEN}`, answers: { "GET /email/settings": refuse(401, "bad-link") }, steps: [{ see: "Deze link klopt niet" }] },
  { path: "/weekoverzicht/afmelden", answers: {}, steps: [{ see: "Open deze pagina vanuit je mail" }] },
];

/** Laat de browser met onze antwoorden praten; wat er niet bij staat, is niet te bereiken. */
export async function pretend(page, answers) {
  await page.route("http://127.0.0.1:5080/**", async (route) => {
    const request = route.request();
    const cors = {
      "Access-Control-Allow-Origin": new URL(page.url()).origin,
      "Access-Control-Allow-Headers": "authorization, content-type",
      "Access-Control-Allow-Methods": "GET, POST, PUT",
    };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    let answer = answers[`${request.method()} ${new URL(request.url()).pathname}`];
    if (answer === undefined) return route.abort();
    if (typeof answer === "function") answer = answer(request.postDataJSON());
    const { status, body } = "status" in answer && typeof answer.status === "number" ? answer : { status: 200, body: answer };
    return route.fulfill({ status, headers: cors, contentType: "application/json", body: body === undefined ? "" : JSON.stringify(body) });
  });
}
