// Maakt de voorbeelden die een app toont als je een link van buurtbabbel.app deelt:
//
//   og-image.jpg                     de homepage, /download en elke pagina zonder eigen deelkaart. De foto met de telefoon
//                                    erop is die van de homepage zelf
//   assets/weekoverzicht/delen.png   /weekoverzicht, met het begin van het voorbeeld op die pagina
//
//   CHROME_PATH=/usr/bin/google-chrome node deelbeelden.mjs
//
// Links wat het is, rechts hoe het eruitziet. WhatsApp toont geen voorbeeld boven de 300 kB: daar let dit script op.
// Verandert er een, verhoog dan het nummer achter zijn adres (?v=...), anders houden apps het oude beeld vast.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const TYPES = { ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
const wordmark = readFileSync(join(root, "places/vast/woordmerk.html"), "utf8");

const home = readFileSync(join(root, "index.html"), "utf8");
const icons = home.match(/<!-- vast:iconen [\s\S]*?<!-- \/vast:iconen -->/)[0];
// Een lange tafel buiten is iets voor een zaterdag in juni.
const view = icons + home.match(/<div class="view hero-view">[\s\S]*?<\/figure>\s*<\/div>/)[0].replace("data-today></p>", "data-today>Zaterdag 19 juni</p>");
const mail = readFileSync(join(root, "weekoverzicht.html"), "utf8").match(/<div class="sample-mail">[\s\S]*?(?=\s*<figcaption)/)[0];

const page = (title, look, kind, css) => `<!doctype html><html lang="nl"><link rel="stylesheet" href="/assets/stijl/stijl.css"><link rel="stylesheet" href="${css}"><style>
  body { display: grid; grid-template-columns: 1fr 400px; gap: 56px; width: 1200px; height: 630px; padding: 0 72px; box-sizing: border-box; overflow: hidden; background: var(--paper); }
  .words { display: flex; flex-direction: column; justify-content: space-between; padding: 84px 0 68px; }
  h1 { margin: 0; color: var(--ink); font: 800 88px/1 var(--font-display); letter-spacing: -.03em; text-wrap: balance; }
  .bb-wordmark { width: auto; height: 44px; align-self: flex-start; }
  .smaller h1 { font-size: 76px; }
  .sample-mail { align-self: start; width: 400px; margin-top: 64px; }
  .look { grid-template-columns: 1fr 520px; gap: 48px; padding: 0 40px 0 64px; }
  .look h1 { font-size: 84px; }
  .hero-view { height: 550px; margin: 40px 0 0; border-radius: 44px; }
  .hero-view .phone { inset: 44px 0 0; width: 344px; }
</style><body class="bb ${kind}"><div class="words"><h1>${title}</h1>${wordmark}</div>${look}`;

const pictures = {
  "og-image.jpg": ["Weet op tijd wat er speelt in je buurt", view, "look", "/assets/home/home.css"],
  "assets/weekoverzicht/delen.png": ["Op vrijdag in je mail: wat er speelt in je buurt", mail, "smaller", "/assets/weekoverzicht/page.css"],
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
  await tab.setContent(page(...parts), { waitUntil: "networkidle" });
  await tab.evaluate(() => document.fonts.ready);
  const image = await tab.screenshot(file.endsWith(".jpg") ? { type: "jpeg", quality: 88 } : {});
  writeFileSync(join(root, file), image);
  console.log(`${file}: ${Math.round(image.length / 1024)} kB`);
  if (image.length > 300 * 1024) { console.error(`${file} is te groot voor WhatsApp`); process.exitCode = 1; }
}
await browser.close();
