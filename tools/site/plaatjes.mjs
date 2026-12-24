// Tekent de plaatjes die niet in de browser van een bezoeker ontstaan, met dezelfde motor als de pagina:
//
//   og-image.png                                    het voorbeeld bij een gedeelde link naar de homepage
//   assets/share/uitnodiging.png                    het voorbeeld bij /download en bij een pagina zonder eigen kaart
//   assets/home/img/deelkaart-buurtmaaltijd.webp    de deelkaart in de chat op de homepage
//   assets/street/buren/<naam>(-avond).webp         een buur die over de schutting leunt, voor de losse pagina's en de 404
//   assets/street/buren/<naam>-<naam>(-avond).webp  twee buren die met elkaar praten, voor de deelpagina en de buurtpagina's;
//                                                   -avond is voor het donkere thema
//
//   CHROME_PATH=/usr/bin/google-chrome node plaatjes.mjs
//
// Een server is niet nodig: de bestanden komen rechtstreeks uit de repo.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ timezoneId: "Europe/Amsterdam", viewport: { width: 1200, height: 630 } });
page.on("pageerror", (e) => { console.error(e); process.exitCode = 1; });
await page.route("http://buurtbabbel.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>plaatjes</title>" });
  const file = readFileSync(join(root, path));
  // Zonder versienummers, anders laadt de browser de motor twee keer.
  return route.fulfill({ contentType: TYPES[extname(path)] ?? "application/octet-stream", body: path.endsWith(".js") ? file.toString().replace(/\?v=[0-9a-f]+/g, "") : file });
});
await page.goto("http://buurtbabbel.test/");

const pictures = await page.evaluate(async () => {
  const { Brush, fence, lightAt, loadStreet, paintScene, seasonOf, sunAt } = await import("/assets/street/street.js");
  const { paintTown } = await import("/assets/home/town.js");
  const { neighbour } = await import("/assets/home/neighbours.js");
  await loadStreet("/assets/street/street.json");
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

  /** Het blaadje van de scheurkalender. */
  function leaf(ctx, x, y, size, [day, number, month]) {
    const w = size, h = size * 1.12, r = size * 0.16;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(31,24,19,.22)"; ctx.beginPath(); ctx.roundRect(-w / 2, size * 0.05, w, h, r); ctx.fill();
    ctx.fillStyle = "#FFFEFB"; ctx.beginPath(); ctx.roundRect(-w / 2, 0, w, h, r); ctx.fill();
    ctx.fillStyle = "#0B7670"; ctx.beginPath(); ctx.roundRect(-w / 2, 0, w, h * 0.3, [r, r, 0, 0]); ctx.fill();
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff"; ctx.font = `700 ${size * 0.2}px Figtree`; ctx.fillText(day, 0, h * 0.215);
    ctx.fillStyle = "#1F1813"; ctx.font = `800 ${size * 0.5}px Gabarito`; ctx.fillText(number, 0, h * 0.72);
    ctx.fillStyle = "rgba(31,24,19,.68)"; ctx.font = `700 ${size * 0.17}px Figtree`; ctx.fillText(month, 0, h * 0.91);
    ctx.restore();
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

  /** De deelkaart van een event: het onderwerp in het licht van het uur waarop het begint. */
  function card({ scene, date, title, where, leafText }) {
    const { canvas, brush, ctx } = fresh(), edge = 338, picture = document.createElement("canvas"), art = new Brush(picture), at = new Date(date), { elevation } = sunAt(at);
    art.fit(W, edge + 46, 1);
    paintScene(art, scene, { elevation, date: at, time: 2.4, zoom: 0.53, sky: { sunFrom: 0.1, sunTo: 0.1 } });
    brush.begin({ light: lightAt(34, "winter"), date: at, time: 0 });
    ctx.drawImage(picture, 0, 0, W, edge + 46);
    fence(ctx, 0, edge, W, H - edge, 66, { color: TEAL });
    leaf(ctx, 128, edge - 92, 128, leafText);
    title.forEach((line, i) => centered(ctx, line, edge + 116 + i * 74, "800 76px Gabarito", "#fff", -1.6));
    centered(ctx, where, edge + 122 + (title.length - 1) * 74 + 52, "600 36px Figtree", "#E6F4EE");
    wordmark(ctx, W / 2, H - 30, 34);
    return canvas.toDataURL("image/webp", 0.86);
  }

  /**
   * Buren die over de schutting leunen, op een doorzichtige ondergrond. Per buur is het vak 116 bij 116 eenheden; de onderste 8
   * liggen op het deksel van de schutting (.top-neighbour in tailwind.css en .neighbours in share.css leggen ze daar).
   * Zonder sjaal: het plaatje staat er het hele jaar.
   */
  function leaning(people, { unit = 5, evening = false } = {}) {
    const wide = 116 * unit, rim = 108 * unit, canvas = document.createElement("canvas"), brush = new Brush(canvas), date = new Date("2026-07-15T11:00:00+02:00");
    brush.fit(wide * people.length, wide, 1);
    const light = lightAt(evening ? -8 : sunAt(date).elevation, seasonOf(date)).near;
    brush.begin({ light, date, time: 2.4, spare: Infinity });
    const fronts = people.map(({ who, x = 58, looks = [-0.2, 0.1], talk = 0 }, i) => neighbour(brush, who, i * wide + x * unit, rim, unit / 1.02, { t: 2.4, seed: i + 1, light, looks, pose: { blink: 0, talk, wave: 0.5 } }));
    brush.ctx.clearRect(0, rim, wide * people.length, wide - rim);
    for (const front of fronts) front();
    return canvas.toDataURL("image/webp", 0.9);
  }
  // Wie het hoort, vertelt het door: in elk paar praat er een en luistert de ander. Links staat wie van zichzelf naar
  // rechts kijkt, rechts wie naar links kijkt; het derde is wie er praat.
  const pairs = [["dwight", "bep", "dwight"], ["mei", "ruud", "ruud"], ["yas", "henk", "henk"], ["piet", "ayse", "ayse"]];
  const pair = ([left, right, tells]) => [{ who: left, x: 66, looks: [0.8, -0.05] }, { who: right, x: 50, looks: [-0.8, -0.05] }].map((one) => ({ ...one, talk: one.who === tells ? 0.8 : 0 }));
  const both = (name, people, unit) => [[`assets/street/buren/${name}.webp`, leaning(people, { unit })], [`assets/street/buren/${name}-avond.webp`, leaning(people, { unit, evening: true })]];

  return {
    ...Object.fromEntries(["yas", "henk", "piet"].map((who) => [`assets/street/buren/${who}.webp`, leaning([{ who }])])),
    ...Object.fromEntries([["ella", 50], ["priya"], ["win"]].flatMap(([who, x]) => both(who, [{ who, x }], 5))),
    ...Object.fromEntries(pairs.flatMap((names) => both(names.slice(0, 2).join("-"), pair(names), 4.5))),
    // Dwight vertelt en Bep luistert: ze kijken elkaar aan. Bij een uitnodiging zwaait Ella naar jou.
    "og-image.png": street([{ who: "dwight", x: -0.16, looks: [0.8, -0.05], talk: 0.8 }, { who: "bep", x: 0.16, looks: [-0.8, -0.05] }], ["Wat speelt er", "bij jou om de hoek?"]),
    "assets/share/uitnodiging.png": street([{ who: "ella", x: 0.03, looks: [0, 0.05], wave: 0.5, talk: 0.5 }], ["Weet wat er speelt", "in je buurt"]),
    "assets/home/img/deelkaart-buurtmaaltijd.webp": card({ scene: "food", date: "2026-12-16T18:00:00+01:00", title: ["Buurtmaaltijd"], where: "wo 16 dec, 18:00 · Huize Middelland", leafText: ["WO", "16", "DEC"] }),
  };
});
for (const [file, url] of Object.entries(pictures)) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), Buffer.from(url.split(",")[1], "base64"));
  console.log(file);
}
await browser.close();
