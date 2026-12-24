// Tekent de plaatjes die niet in de browser van een bezoeker ontstaan, met dezelfde motor als de pagina:
//
//   og-image.png                                    het voorbeeld bij een gedeelde link naar de homepage
//   assets/share/uitnodiging.png                    het voorbeeld bij /download en bij een pagina zonder eigen kaart
//   assets/street/buren/<naam>(-avond).webp         een buur die over de schutting leunt, voor de losse pagina's en de 404
//   assets/street/buren/<naam>-<naam>(-avond).webp  twee buren die met elkaar praten, voor de deelpagina en de buurtpagina's;
//                                                   -avond is voor het donkere thema
//
//   CHROME_PATH=/usr/bin/google-chrome node plaatjes.mjs
//
// Een server is niet nodig: de bestanden komen rechtstreeks uit de repo. Met de map van de app-repo erachter tekent hij
// alleen wat daar hoort: wat de server boven de schutting zet op de kaart van een gedeeld event, bericht of plek
// (ShareCardRenderer), de straat boven een mail, en de plaatjes van de app (app/assets/street):
//
//   CHROME_PATH=/usr/bin/google-chrome node plaatjes.mjs ../../../buurtbabbel

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const app = process.argv[2] && resolve(process.argv[2]);
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ timezoneId: "Europe/Amsterdam", viewport: { width: 1200, height: 630 } });
page.on("pageerror", (e) => { console.error(e); process.exitCode = 1; });
await page.route("http://buurtbabbel.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>plaatjes</title>" });
  const file = readFileSync(join(root, path));
  return route.fulfill({ contentType: TYPES[extname(path)] ?? "application/octet-stream", body: file });
});
await page.goto("http://buurtbabbel.test/");

const pictures = await page.evaluate(async (forServer) => {
  const { Brush, fence, lightAt, loadStreet, paintScene, scenes, seasonOf, sunAt } = await import("/tools/straat/motor/street.js");
  const { paintTown } = await import("/tools/straat/motor/town.js");
  const { neighbour } = await import("/tools/straat/motor/neighbours.js");
  await loadStreet("/tools/straat/motor/street.json");
  for (const [family, weight, file] of [["Gabarito", 800, "Gabarito-ExtraBold"], ["Figtree", 600, "Figtree-SemiBold"], ["Figtree", 700, "Figtree-Bold"]]) {
    document.fonts.add(await new FontFace(family, `url(/assets/fonts/${file}.woff2)`, { weight: String(weight) }).load());
  }
  const W = 1200, H = 630, TEAL = [11, 118, 112];

  /** Het woordmerk met de drie stippen, wit, met het midden op [x] en de basislijn op [y]. */
  function wordmark(ctx, x, y, size) {
    ctx.font = `800 ${size}px Gabarito`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#fff"; ctx.letterSpacing = `${-0.012 * size}px`;
    const word = ctx.measureText("buurtbabbel").width, r = size * 0.128, step = r * 2.62, wide = word + size * 0.26 + step * 2 + r * 2, left = x - wide / 2, first = left + word + size * 0.26 + r, middle = y - size * 0.25;
    ctx.fillText("buurtbabbel", left, y); ctx.letterSpacing = "0px";
    for (const i of [0, 2]) { ctx.beginPath(); ctx.arc(first + step * i, middle, r, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.arc(first + step, middle - r * 0.12, r, Math.PI * 0.75, Math.PI * 2.25); ctx.lineTo(first + step, middle + r * 1.34); ctx.fill();
  }

  function centered(ctx, text, y, font, color, spacing = 0) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.letterSpacing = `${spacing}px`;
    ctx.fillText(text, W / 2 + spacing / 2, y); ctx.letterSpacing = "0px";
  }

  function fresh() {
    const canvas = document.createElement("canvas"), brush = new Brush(canvas);
    brush.fit(W, H, 1);
    return { canvas, brush, ctx: brush.ctx };
  }

  /**
   * Een voorbeeld bij een link: de straat, buren over de schutting en een zin op de planken. Soms wordt het als vierkantje
   * getoond: de buren en wat je moet kunnen lezen, staan daarom in het midden. Het blijft het hele jaar staan, dus geen sjaals
   * en geen kale boom.
   */
  function street(people, lines) {
    const { canvas, brush, ctx } = fresh(), edge = 330, k = 1.36, kn = 1.9, date = new Date("2026-05-20T08:10:00+02:00"), season = seasonOf(date), { elevation } = sunAt(date), light = lightAt(elevation, season);
    const ground = edge - 48 * k;
    brush.begin({ light, date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k, elevation, date, sunFrom: 0.585, sunTo: 0.585, low: 120 });
    paintTown(brush, { cam: -85, k, zoom: 1, middle: W / 2, ground, hour: 8.17, season, time: 2.4 });
    brush.begin({ light: light.near, date, time: 2.4, clear: false, spare: Infinity });
    const fronts = people.map(({ who, x, looks, ...pose }, i) => neighbour(brush, who, W * (0.5 + x), edge, kn, { t: 2.4, seed: i + 1, light: light.near, looks, pose: { blink: 0, talk: 0, ...pose } }));
    fence(ctx, 0, edge, W, H - edge, 66, { color: TEAL });
    for (const front of fronts) front?.();
    lines.forEach((line, i) => centered(ctx, line, 446 + i * 72, "800 74px Gabarito", "#fff", -1.6));
    wordmark(ctx, W / 2, 594, 38);
    return canvas.toDataURL("image/png");
  }

  /**
   * Buren die over de schutting leunen, op een doorzichtige ondergrond. Per buur is het vak 116 bij 116 eenheden; de onderste 8
   * liggen op het deksel van de schutting (.top-neighbour in tailwind.css en .neighbours in share.css leggen ze daar).
   * Zonder sjaal: het plaatje staat er het hele jaar.
   */
  function leaning(people, { unit = 5, evening = false, quality = 0.9 } = {}) {
    const wide = 116 * unit, rim = 108 * unit, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date("2026-07-15T11:00:00+02:00");
    brush.fit(wide * people.length, wide, 1);
    const light = lightAt(evening ? -8 : sunAt(date).elevation, seasonOf(date)).near;
    brush.begin({ light, date, time: 2.4, spare: Infinity });
    const fronts = people.map(({ who, x = 58, looks = [-0.2, 0.1], talk = 0 }, i) => neighbour(brush, who, i * wide + x * unit, rim, unit / 1.02, { t: 2.4, seed: i + 1, light, looks, pose: { blink: 0, talk, wave: 0.5 } }));
    brush.ctx.clearRect(0, rim, wide * people.length, wide - rim);
    for (const front of fronts) front();
    return canvas.toDataURL("image/webp", quality);
  }
  // Wie het hoort, vertelt het door: in elk paar praat er een en luistert de ander. Links staat wie van zichzelf naar
  // rechts kijkt, rechts wie naar links kijkt; het derde is wie er praat.
  const pairs = [["dwight", "bep", "dwight"], ["mei", "ruud", "ruud"], ["yas", "henk", "henk"], ["piet", "ayse", "ayse"]];
  const pair = ([left, right, tells]) => [{ who: left, x: 66, looks: [0.8, -0.05] }, { who: right, x: 50, looks: [-0.8, -0.05] }].map((one) => ({ ...one, talk: one.who === tells ? 0.8 : 0 }));
  const both = (name, people, unit) => [[`assets/street/buren/${name}.webp`, leaning(people, { unit })], [`assets/street/buren/${name}-avond.webp`, leaning(people, { unit, evening: true })]];


  /**
   * Wat de server boven de schutting zet: bij een event het plaatje dat de app bij dat soort event toont, bij een bericht of
   * een plek de straat zelf. Met en zonder blad aan de bomen, een event ook in de schemer: dan begint het in het donker.
   * De onderrand ligt op het deksel. Zonder verlies bewaard (kwaliteit 1), anders wordt de PNG van de server te groot.
   */
  const seasons = { summer: "2026-07-14T13:00:00+02:00", winter: "2026-12-09T13:00:00+01:00" }, high = 338;
  function above(paint) {
    const canvas = document.createElement("canvas"), brush = new Brush(canvas);
    brush.fit(W, high, 1);
    paint(brush);
    return canvas.toDataURL("image/webp", 1);
  }
  const scene = (name, at, evening) => above((brush) => {
    // Het huis loopt door tot over de rand van de kaart: bij de kinderen links, bij de muziek rechts.
    const canvas = document.createElement("canvas"), art = new Brush(canvas), aside = { children: -12, music: 12 }[name] ?? 0, wide = W + 2 * Math.abs(aside);
    art.fit(wide, high + 24, 1);
    paintScene(art, name, { elevation: evening ? -4 : 40, date: new Date(at), time: 2.4, zoom: 0.53, sky: { sunFrom: 0.1, sunTo: 0.1, low: 44 } });
    brush.ctx.drawImage(canvas, aside - Math.abs(aside), 0, wide, high + 24);
  });
  const quiet = (at) => above((brush) => {
    const k = 1.36, date = new Date(at), season = seasonOf(date), ground = high - 48 * k;
    brush.begin({ light: lightAt(40, season), date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k, elevation: 40, date, sunFrom: 0.725, sunTo: 0.725, low: 60 });
    paintTown(brush, { cam: -207, k, zoom: 1, middle: W / 2, ground, hour: 8.17, season, time: 2.4 });
  });
  /**
   * De straat boven een mail: zo breed als de mail (600 punten, hier dubbel) en met het deksel van de schutting als onderrand.
   * De band met de titel eronder is de rest van die schutting, dus daar moet de kleur gelijk zijn. JPEG, want Outlook kent
   * geen WebP, en klein genoeg om met elke mail mee te gaan. Elke week staan er twee anderen.
   */
  function mail(names, at, kind = "image/jpeg") {
    const tall = 360, edge = 334, k = 1.24, kn = 2.3, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date(at), season = seasonOf(date), light = lightAt(40, season), ground = edge - 48 * k;
    brush.fit(W, tall, 1);
    brush.begin({ light, date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k, elevation: 40, date, sunFrom: 0.725, sunTo: 0.725, low: 118 });
    paintTown(brush, { cam: -207, k, zoom: 1, middle: W / 2, ground, hour: 8.17, season, time: 2.4 });
    const near = { light: light.near, date: new Date(seasons.summer), time: 2.4, spare: Infinity };
    brush.begin({ ...near, clear: false });
    const fronts = pair(names).map(({ who, looks, talk }, i) => neighbour(brush, who, W * (i ? 0.62 : 0.3), edge, kn, { t: 2.4, seed: i + 1, light: light.near, looks, pose: { blink: 0, talk } }));
    fence(brush.ctx, 0, edge, W, tall - edge, 75, { color: TEAL });
    // Onder het deksel alleen zijn schaduw, zonder naden: de band eronder is één kleur, en die mag in een donkere mail verschuiven.
    const lid = edge + 17;
    for (const paint of [`rgb(${TEAL})`, "rgba(5,72,68,0.34)"]) { brush.ctx.fillStyle = paint; brush.ctx.fillRect(0, lid, W, tall - lid); }
    for (const front of fronts) front?.();
    return canvas.toDataURL(kind, 0.84);
  }

  /**
   * De plaatjes van de app: een bij een lege pagina of een fout, en drie buren boven aan de eerste pagina. Elk ook met de
   * lampen aan, voor het donkere thema. Zonder zon en maan: zo klein is dat alleen een vlek. En zonder sjaals, want ze blijven
   * het hele jaar staan.
   */
  const noSun = { sunFrom: -1, sunTo: -1 }, eveningIn = -7;
  scenes().bins = { ground: "pavement", items: [
    { art: "skyline2", x: -262, y: 0, s: 0.82 }, { art: "terrace2", x: 34, y: 0, s: 1.17 }, { art: "tree", x: -150, y: 0, s: 1.06 },
    { art: "binGreen", x: -58, y: 14, s: 1.3 }, { art: "binBlue", x: -14, y: 14, s: 1.3 }, { art: "binOrange", x: 30, y: 14, s: 1.3 },
  ] };
  function appScene(name, evening) {
    // Van de schutting is een rand genoeg. En een wolk hoort in open lucht: alleen boven de brug is die er.
    const low = scenes()[name].fence ? 80 : 0, tall = document.createElement("canvas"), art = new Brush(tall), draw = art.draw.bind(art);
    if (name !== "offline") art.draw = (thing, ...how) => (thing === "cloud" ? undefined : draw(thing, ...how));
    art.fit(1200, 600 + low, 1);
    paintScene(art, name, { elevation: evening ? eveningIn : 40, date: new Date(seasons.summer), time: 2.4, zoom: 0.86, sky: noSun });
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 600;
    canvas.getContext("2d").drawImage(tall, 0, 0);
    return canvas.toDataURL("image/webp", 0.9);
  }
  /** Staat met de onderkant op de rand van het vak; op een laag scherm valt er boven een stuk af. */
  function appWelcome(evening) {
    const wide = 448, tall = 520, u = 3, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date(seasons.summer);
    const elevation = evening ? eveningIn : 40, light = lightAt(elevation, seasonOf(date)), edge = (tall - 26) * u, ground = edge - 30 * u, middle = (wide / 2) * u;
    brush.fit(wide * u, tall * u, 1);
    brush.begin({ light, date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k: u, elevation, date, ...noSun });
    brush.draw("skyline2", middle - 290 * u, ground, 0.95 * u);
    brush.band(ground, 90 * u, "pavement");
    brush.draw("terrace2", middle - 300 * u, ground + 4 * u, u);
    brush.draw("terrace6", middle - 50 * u, ground + 4 * u, u);
    brush.draw("tree", middle + 170 * u, ground + 6 * u, 1.05 * u);
    const near = light.near;
    brush.begin({ light: near, date, time: 2.4, clear: false, spare: Infinity });
    // Bep vertelt, de andere twee luisteren.
    const fronts = [["bep", -0.27, [0.7, -0.05], 0.8], ["dwight", 0, [-0.6, -0.05], 0], ["yas", 0.27, [-0.7, -0.05], 0]].map(([who, x, looks, talk], i) =>
      neighbour(brush, who, middle + x * wide * u, edge, 1.22 * u, { t: 2.4, seed: i + 1, light: near, looks, pose: { blink: 0, talk } }));
    fence(brush.ctx, 0, edge, wide * u, tall * u - edge, 54 * u, { color: TEAL.map((c, i) => Math.round(c * near.ambient[i] + near.lift[i])), grain: false });
    for (const front of fronts) front?.();
    return canvas.toDataURL("image/webp", 0.9);
  }
  const inApp = (name, paint) => [["light", false], ["dark", true]].map(([theme, evening]) => [`../../../../../app/assets/street/${name}_${theme}.webp`, paint(evening)]);

  if (forServer) return {
    ...Object.fromEntries(["news", "search", "done", "offline", "broken", "quiet", "bins"].flatMap((name) => inApp(name, (evening) => appScene(name, evening)))),
    ...Object.fromEntries(inApp("welcome", appWelcome)),
    ...Object.fromEntries(Object.entries(seasons).flatMap(([season, at]) => pairs.map((names, i) => [`../../../BuurtBabbel.Application/Email/Street/${season}-${i}.jpg`, mail(names, at)]))),
    ...Object.fromEntries(Object.entries(seasons).flatMap(([season, at]) => [
      [`street-${season}.webp`, quiet(at)],
      ...["event", "music", "children", "sport", "culture", "market", "food", "outdoors"].flatMap((name) => [[`${name}-${season}-day.webp`, scene(name, at, false)], [`${name}-${season}-evening.webp`, scene(name, at, true)]]),
    ])),
    ...Object.fromEntries(pairs.map((names) => [`${names.slice(0, 2).join("-")}.webp`, leaning(pair(names), { unit: 35 / 18, quality: 1 })])),
  };

  /**
   * De straat boven op de poster (places/delen.php): het buurthuis met de slingers, en twee buren over de schutting. Zo breed als
   * het vel, met 300 punten per inch, en met het deksel van de schutting als onderrand; de planken eronder tekent kit.css. Boven
   * de daken zit lucht over, want bij een lange naam is de schutting hoger en valt er een stuk van de straat af. Een poster
   * hangt maanden: geen sjaals en geen kale boom. De kleine is voor het voorbeeld op /delen.
   */
  function poster(names) {
    const u = 4, wide = 620 * u, tall = 370 * u, edge = 352.4 * u, k = 1.02 * u, kn = 1.6 * u, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date("2026-06-16T12:00:00+02:00"), season = seasonOf(date), light = lightAt(26, season), ground = edge - 48 * k;
    brush.fit(wide, tall, 1);
    brush.begin({ light, date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k, elevation: 26, date, x: 494 * u, top: 132 * u });   // zo laag dat hij ook bij een lange naam heel in beeld is
    paintTown(brush, { cam: 1652, k, zoom: 1, middle: wide / 2, ground, hour: 13, season, time: 4.4 });   // de bakfiets heel in beeld
    brush.begin({ light: light.near, date, time: 2.4, clear: false, spare: Infinity });
    const fronts = pair(names).map(({ who, looks, talk }, i) => neighbour(brush, who, wide * (i ? 0.658 : 0.342), edge, kn, { t: 2.4, seed: i + 1, light: light.near, looks, pose: { blink: 0, talk } }));
    fence(brush.ctx, 0, edge, wide, tall - edge, wide / 12, { color: TEAL });
    for (const front of fronts) front?.();
    const small = document.createElement("canvas"), ctx = small.getContext("2d");
    small.width = 816; small.height = Math.round((816 * tall) / wide);
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(canvas, 0, 0, small.width, small.height);
    return [canvas.toDataURL("image/webp", 0.88), small.toDataURL("image/webp", 0.86)];
  }

  /**
   * De straat boven het merkvlak onderaan de homepage. De schutting is zo groen als dat vlak en loopt er zonder naad in door.
   * Op een telefoon valt er links en rechts een stuk af: wie er leunt, staat daarom in het midden.
   */
  function street2(evening) {
    const wide = 2240, tall = 760, u = 2, edge = tall - 30, k = 1.9 * u * 0.75, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date("2026-06-16T12:00:00+02:00");
    const elevation = evening ? -7 : 40, season = seasonOf(date), light = lightAt(elevation, season), ground = edge - 34 * u;
    brush.fit(wide, tall, 1);
    brush.begin({ light, date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k, elevation, date, sunFrom: -1, sunTo: -1 });
    paintTown(brush, { cam: 1452, k, zoom: 1, middle: wide / 2, ground, hour: evening ? 21 : 13, season, time: 4.4, people: false });
    const near = light.near;
    brush.begin({ light: near, date, time: 2.4, clear: false, spare: Infinity });
    const fronts = [["mei", -0.085, [0.75, -0.05], 0], ["ruud", 0.085, [-0.75, -0.05], 0.8]].map(([who, x, looks, talk], i) =>
      neighbour(brush, who, wide * (0.5 + x), edge, 2.5 * u * 0.75, { t: 2.4, seed: i + 1, light: near, looks, pose: { blink: 0, talk } }));
    // Alleen de bovenrand van de schutting, en die in de kleur van het vlak eronder: overdag en 's avonds gelijk.
    brush.ctx.fillStyle = `rgb(${TEAL})`; brush.ctx.fillRect(0, edge, wide, tall - edge);
    for (const front of fronts) front?.();
    return canvas.toDataURL("image/webp", 0.86);
  }


  return {
    "assets/home/img/straat.webp": street2(false),
    "assets/home/img/straat-donker.webp": street2(true),
    ...Object.fromEntries(pairs.flatMap((names) => poster(names).map((url, i) => [`assets/street/poster/${names.slice(0, 2).join("-")}${i ? "-klein" : ""}.webp`, url]))),
    ...Object.fromEntries(["yas", "henk", "piet"].map((who) => [`assets/street/buren/${who}.webp`, leaning([{ who }])])),
    ...Object.fromEntries([["ella", 50], ["priya"], ["win"]].flatMap(([who, x]) => both(who, [{ who, x }], 5))),
    ...Object.fromEntries(pairs.flatMap((names) => both(names.slice(0, 2).join("-"), pair(names), 4.5))),
    // Dwight vertelt en Bep luistert: ze kijken elkaar aan. Bij een uitnodiging zwaait Ella naar jou.
    "og-image.png": street([{ who: "dwight", x: -0.16, looks: [0.8, -0.05], talk: 0.8 }, { who: "bep", x: 0.16, looks: [-0.8, -0.05] }], ["Wat speelt er", "bij jou om de hoek?"]),
    // Voor /weekoverzicht: het voorbeeld is de mail van donderdag 24 december 2026, met de buren van die week (EmailStreet in de app-repo).
    "assets/weekoverzicht/straat.webp": mail(pairs[2], seasons.winter, "image/webp"),
    "assets/weekoverzicht/delen.png": street([{ who: "mei", x: -0.16, looks: [0.8, -0.05] }, { who: "ruud", x: 0.16, looks: [-0.8, -0.05], talk: 0.8 }], ["Op vrijdag in je mail:", "wat er speelt in je buurt"]),
    "assets/share/uitnodiging.png": street([{ who: "ella", x: 0.03, looks: [0, 0.05], wave: 0.5, talk: 0.5 }], ["Weet wat er speelt", "in je buurt"]),
  };
}, Boolean(app));
const to = app ? join(app, "backend/src/BuurtBabbel.Api/Sharing/Pictures") : root;
const only = process.env.ALLEEN && new RegExp(process.env.ALLEEN);   // ALLEEN=home/img tekent alles, maar schrijft alleen dat
for (const [file, url] of Object.entries(pictures)) {
  if (only && !only.test(file)) continue;
  mkdirSync(dirname(join(to, file)), { recursive: true });
  writeFileSync(join(to, file), Buffer.from(url.split(",")[1], "base64"));
  console.log(file);
}
await browser.close();
