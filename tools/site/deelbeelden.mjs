// Maakt de voorbeelden die een app toont als je een link van buurtbabbel.app deelt:
//
//   og-image.jpg                     de homepage, /download en elke pagina zonder eigen deelkaart. De foto met de telefoon
//                                    erop is die van de homepage zelf
//   assets/weekoverzicht/delen.png   /weekoverzicht, met het begin van het voorbeeld op die pagina
//   assets/site/delen/*.jpg          de andere pagina's: hun titel, met een foto en een scherm uit de app of een kaart van de pagina
//
//   CHROME_PATH=/usr/bin/google-chrome node deelbeelden.mjs         allemaal
//   CHROME_PATH=/usr/bin/google-chrome node deelbeelden.mjs app     alleen wat "app" in zijn naam heeft
//
// Links wat het is, rechts hoe het eruitziet. WhatsApp toont geen voorbeeld boven de 300 kB: daar let dit script op.
// Verandert og-image.jpg, verhoog dan het nummer achter zijn adres (?v=...), anders houden apps het oude beeld vast. Wat in
// assets/ staat, krijgt zijn nummer van npm run build.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const TYPES = { ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
const wordmark = readFileSync(join(root, "places/vast/woordmerk.html"), "utf8");

const home = readFileSync(join(root, "index.html"), "utf8");
const icons = home.match(/<!-- vast:iconen [\s\S]*?<!-- \/vast:iconen -->/)[0];
// Een donderdag in juni: dan klopt het derde uitje, dat op zaterdag is.
const view = icons + home.match(/<div class="view hero-view">[\s\S]*?<\/figure>\s*<\/div>/)[0].replace("data-today></p>", "data-today>Donderdag 17 juni</p>");
const mail = readFileSync(join(root, "weekoverzicht.html"), "utf8").match(/<div class="sample-mail">[\s\S]*?(?=\s*<figcaption)/)[0];

/** Een foto met de telefoon erop, met een scherm uit assets/app/scherm. */
const phone = (photo, screen) => `<div class="view look-view"><img class="view-photo" src="/assets/site/foto/${photo}.webp" alt=""><div class="device"><div class="device-in"><div class="frame"><img src="/assets/app/scherm/${screen}-804.webp" alt=""></div></div></div></div>`;

/** Een foto met een witte kaart erop: het kleine beeld van wat je op die pagina doet. */
const card = (photo, inside, kind = "form-card") => `<div class="view look-view look-card"><img class="view-photo" src="/assets/site/foto/${photo}.webp" alt=""><div class="view-app ${kind}">${inside}</div></div>`;

/** Hetzelfde met een lijst als kaart: [kleur, icoon, wat, waar het bij hoort]. */
const list = (photo, ...lines) => card(photo, `<ul class="bb-list">${lines.map(([colour, icon, what, note]) => `<li class="bb-item"><span class="bb-thumb bb-kind-${colour}">${
  readFileSync(join(root, `tools/stijl/iconen/${icon}.svg`), "utf8").replace("<svg", '<svg class="bb-icon"')}</span><div class="bb-item-words"><p class="bb-item-title">${what}</p><p class="bb-meta">${note}</p></div></li>`).join("")}</ul>`, "");

const page = (title, look, kind, css) => `<!doctype html><html lang="nl"><link rel="stylesheet" href="/assets/stijl/stijl.css">${[css].flat().map((href) => `<link rel="stylesheet" href="${href}">`).join("")}<style>
  body { display: grid; grid-template-columns: 1fr 400px; gap: 56px; width: 1200px; height: 630px; padding: 0 72px; box-sizing: border-box; overflow: hidden; background: var(--paper); }
  .words { display: flex; flex-direction: column; justify-content: space-between; padding: 84px 0 68px; }
  h1 { margin: 0; color: var(--ink); font: 800 88px/1 var(--font-display); letter-spacing: -.03em; text-wrap: balance; }
  .bb-wordmark { width: auto; height: 44px; align-self: flex-start; }
  .smaller h1 { font-size: 76px; }
  .sample-mail { align-self: start; width: 400px; margin-top: 64px; }
  .look { grid-template-columns: 1fr 520px; gap: 48px; padding: 0 40px 0 64px; }
  .look h1 { font-size: 84px; }
  .hero-view { height: 550px; margin: 40px 0 0; border-radius: 44px; }
  .hero-view .phone { --s: 1; inset: 44px 0 0; }
  .look-view { display: block; height: 550px; margin: 40px 0 0; padding: 44px 0 0; border-radius: 44px; }
  .look-view .device { --w: 330px; }
  .look-card { display: grid; align-items: end; padding: 0; }
  .look-card .view-app { zoom: 1.35; margin: 20px; }
  .look-card .bb-heading { margin: 4px 0 0; }
  .pick { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .pick .bb-thumb { width: auto; height: 96px; font: 800 52px/1 var(--font-display); }
</style><body class="bb ${kind}"><div class="words"><h1>${title}</h1>${wordmark}</div>${look}`;

const pictures = {
  "og-image.jpg": ["Weet op tijd wat er speelt in je buurt", view, "look", "/assets/home/home.css"],
  "assets/weekoverzicht/delen.png": ["Op vrijdag in je mail: wat er speelt in je buurt", mail, "smaller", "/assets/weekoverzicht/page.css"],
  "assets/site/delen/app.jpg": ["De app voor je buurt", phone("geveltuin-staand-1080", "vandaag"), "look", "/assets/site/site.css"],
  "assets/site/delen/activiteiten.jpg": ["Wat is er te doen bij jou in de buurt?", phone("tafel-staand-1128", "agenda"), "look", "/assets/site/site.css"],
  "assets/site/delen/buurtnieuws.jpg": ["Nieuws uit je eigen buurt", phone("fiets-staand-1200", "nieuws"), "look", "/assets/site/site.css"],
  "assets/site/delen/bekendmakingen.jpg": ["Wat verandert er in je straat?", phone("hoek-staand-1200", "om-de-hoek"), "look", "/assets/site/site.css"],
  "assets/site/delen/afvalkalender.jpg": ["Maak je eigen afval&shy;kalender", phone("kliko-staand-1200", "afval"), "look", "/assets/site/site.css"],
  "assets/site/delen/bezwaar-maken.jpg": ["Bezwaar maken bij de gemeente", card("steiger-staand-1200",
    '<div class="when-answer" style="margin:0"><p class="bb-meta">Bezwaar maken kan tot en met</p><p class="bb-heading">maandag 8 februari</p><div class="when-weeks" style="--gone:.34"></div><p class="bb-meta">Nog 4 weken</p></div>'), "look", ["/assets/site/site.css", "/assets/bezwaar-maken/bezwaar-maken.css"]],
  "assets/site/delen/wat-betekent.jpg": ["Wat betekent dat bericht van de gemeente?", card("brievenbus-staand-1200",
    '<div class="reader-text"><a class="said">Verleende</a> <a class="said">omgevingsvergunning</a>, het bouwen van een dakterras. Het <a class="said">besluit</a> ligt <a class="said">ter inzage</a>.</div><div class="means" style="margin-top:16px"><p class="bb-meta">In het kort</p><p class="bb-heading">Het mag</p></div>'), "look", ["/assets/site/site.css", "/assets/wat-betekent/wat-betekent.css"]],
  "assets/site/delen/organisatoren.jpg": ["Zet je activiteit op BuurtBabbel", phone("vlaggetjes-staand-1200", "activiteit"), "look", "/assets/site/site.css"],
  "assets/site/delen/buurtapp.jpg": ["Welke buurtapp past bij jou?", list("hofje-staand-1200",
    ["teal", "message-circle", "WhatsApp", "Praten met je straat"], ["teal", "calendar-days", "BuurtBabbel", "Zien wat er te doen is"], ["teal", "drill", "Peerby", "Iets lenen"]), "look", "/assets/site/site.css"],
  "assets/site/delen/kies.jpg": ["Wat gaan we doen?", card("tafel-staand-1128",
    `<div class="pick">${["violet", "green", "sun"].map((colour, i) => `<span class="bb-thumb bb-kind-${colour}">${i + 1}</span>`).join("")}</div>`), "look", "/assets/site/site.css"],
  "assets/site/delen/over.jpg": ["Over BuurtBabbel", list("gevels-staand-1200",
    ["teal", "calendar-days", "Koffieochtend", "Van de site van het buurthuis"], ["sun", "baby", "Voorlezen", "Van de bibliotheek"], ["violet", "music", "Koorconcert", "Van de kerk"]), "look", "/assets/site/site.css"],
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light", reducedMotion: "reduce" });
await tab.route("http://buurtbabbel.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
  return route.fulfill({ contentType: TYPES[extname(path)] ?? "application/octet-stream", body: readFileSync(join(root, path)) });
});
await tab.goto("http://buurtbabbel.test/");
for (const [file, parts] of Object.entries(pictures)) {
  if (process.argv[2] && !file.includes(process.argv[2])) continue;
  await tab.setContent(page(...parts), { waitUntil: "networkidle" });
  await tab.evaluate(() => document.fonts.ready);
  const image = await tab.screenshot(file.endsWith(".jpg") ? { type: "jpeg", quality: 88 } : {});
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), image);
  console.log(`${file}: ${Math.round(image.length / 1024)} kB`);
  if (image.length > 300 * 1024) { console.error(`${file} is te groot voor WhatsApp`); process.exitCode = 1; }
}
await browser.close();
