// Tekent de stilstaande straatbeelden, met de motor in tools/straat/motor:
//
//   assets/home/img/straat(-donker).webp        de straat boven het merkvlak onderaan de homepage
//   assets/street/{zoek,brug}(-donker).webp     bij een lege lijst, een onbekend adres of geen verbinding
//   assets/street/poster(-klein).webp           de straat op een poster of flyer, en klein voor het voorbeeld op /delen
//
//   CHROME_PATH=/usr/bin/google-chrome node plaatjes.mjs
//
// Een server is niet nodig: de bestanden komen rechtstreeks uit de repo. ALLEEN=home/img tekent alles, maar schrijft alleen
// dat. Met de map van de app-repo erachter tekent hij alleen wat daar hoort (app/assets/street): het beeld bij een lege
// pagina of een fout, en de buren op de eerste pagina.
//
//   CHROME_PATH=/usr/bin/google-chrome node plaatjes.mjs ../../../buurtbabbel

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const app = process.argv[2] && resolve(process.argv[2]);
const TYPES = { ".js": "text/javascript", ".json": "application/json" };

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

const pictures = await page.evaluate(async (forApp) => {
  const { Brush, fence, lightAt, loadStreet, paintScene, scenes, seasonOf } = await import("/tools/straat/motor/street.js");
  const { paintTown } = await import("/tools/straat/motor/town.js");
  const { neighbour } = await import("/tools/straat/motor/neighbours.js");
  await loadStreet("/tools/straat/motor/street.json");
  const TEAL = [11, 118, 112], summer = "2026-07-14T13:00:00+02:00";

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
    paintScene(art, name, { elevation: evening ? eveningIn : 40, date: new Date(summer), time: 2.4, zoom: 0.86, sky: noSun });
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 600;
    canvas.getContext("2d").drawImage(tall, 0, 0);
    return canvas.toDataURL("image/webp", 0.9);
  }
  /** Staat met de onderkant op de rand van het vak; op een laag scherm valt er boven een stuk af. */
  function appWelcome(evening) {
    const wide = 448, tall = 520, u = 3, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date(summer);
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
  const inApp = (name, paint) => [["light", false], ["dark", true]].map(([theme, evening]) => [`app/assets/street/${name}_${theme}.webp`, paint(evening)]);

  if (forApp) return {
    ...Object.fromEntries(["news", "search", "done", "offline", "broken", "quiet", "bins"].flatMap((name) => inApp(name, (evening) => appScene(name, evening)))),
    ...Object.fromEntries(inApp("welcome", appWelcome)),
  };

  /**
   * De straat boven het merkvlak onderaan de homepage. De schutting is zo groen als dat vlak en loopt er zonder naad in door.
   * Op een telefoon valt er links en rechts een stuk af: wie er leunt, staat daarom in het midden.
   */
  const two = [["mei", -0.085, [0.75, -0.05], 0], ["ruud", 0.085, [-0.75, -0.05], 0.8]], three = [["bep", -0.155, [0.7, -0.05], 0.8], ["dwight", 0, [-0.6, -0.05], 0], ["yas", 0.155, [-0.7, -0.05], 0]];
  function street2(people, { evening = false, tall = 760 } = {}) {
    const wide = 2240, u = 2, edge = tall - 30, k = 1.9 * u * 0.75, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date("2026-06-16T12:00:00+02:00");
    const elevation = evening ? -7 : 40, season = seasonOf(date), light = lightAt(elevation, season), ground = edge - 34 * u;
    brush.fit(wide, tall, 1);
    brush.begin({ light, date, time: 2.4, live: true, spare: Infinity });
    brush.sky(ground, { k, elevation, date, sunFrom: -1, sunTo: -1 });
    paintTown(brush, { cam: 1452, k, zoom: 1, middle: wide / 2, ground, hour: evening ? 21 : 13, season, time: 4.4, people: false });
    const near = light.near;
    brush.begin({ light: near, date, time: 2.4, clear: false, spare: Infinity });
    const fronts = people.map(([who, x, looks, talk], i) =>
      neighbour(brush, who, wide * (0.5 + x), edge, 2.5 * u * 0.75, { t: 2.4, seed: i + 1, light: near, looks, pose: { blink: 0, talk } }));
    // Alleen de bovenrand van de schutting, en die in de kleur van het vlak eronder: overdag en 's avonds gelijk.
    brush.ctx.fillStyle = `rgb(${TEAL})`; brush.ctx.fillRect(0, edge, wide, tall - edge);
    for (const front of fronts) front?.();
    return canvas;
  }
  const smaller = (canvas, wide) => {
    const small = document.createElement("canvas"), ctx = small.getContext("2d");
    small.width = wide; small.height = Math.round((wide * canvas.height) / canvas.width);
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(canvas, 0, 0, small.width, small.height);
    return small;
  };
  // Voor op een poster of flyer: hoger, want bij een korte naam is er meer plaats voor de straat.
  const poster = street2(three, { tall: 1240 });

  // Dezelfde beelden als bij een lege pagina in de app: het bord met de plattegrond, en de brug die even open staat.
  const empty = (file, name) => ({ [`assets/street/${file}.webp`]: appScene(name, false), [`assets/street/${file}-donker.webp`]: appScene(name, true) });

  return {
    ...empty("zoek", "search"),
    ...empty("brug", "offline"),
    "assets/home/img/straat.webp": street2(two).toDataURL("image/webp", 0.86),
    "assets/home/img/straat-donker.webp": street2(two, { evening: true }).toDataURL("image/webp", 0.86),
    "assets/street/poster.webp": poster.toDataURL("image/webp", 0.88),
    "assets/street/poster-klein.webp": smaller(poster, 816).toDataURL("image/webp", 0.86),
  };
}, Boolean(app));
const to = app ?? root;
const only = process.env.ALLEEN && new RegExp(process.env.ALLEEN);
for (const [file, url] of Object.entries(pictures)) {
  if (only && !only.test(file)) continue;
  mkdirSync(dirname(join(to, file)), { recursive: true });
  writeFileSync(join(to, file), Buffer.from(url.split(",")[1], "base64"));
  console.log(file);
}
await browser.close();
