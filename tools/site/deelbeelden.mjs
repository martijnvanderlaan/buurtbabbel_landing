// Maakt de voorbeelden die een app toont als je een link van buurtbabbel.app deelt, uit dezelfde huisstijl en hetzelfde
// scherm als de homepage:
//
//   og-image.png                     de homepage
//   assets/share/uitnodiging.png     /download, en elke pagina zonder eigen deelkaart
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
const TYPES = { ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const wordmark = readFileSync(join(root, "places/vast/woordmerk.html"), "utf8");

const phone = '<div class="phone"><img src="/assets/home/app/vandaag.webp" alt=""></div>';
const mail = readFileSync(join(root, "weekoverzicht.html"), "utf8").match(/<div class="sample-mail">[\s\S]*?(?=\s*<figcaption)/)[0];

const page = (title, look, extra = "") => `<!doctype html><html lang="nl"><link rel="stylesheet" href="/assets/stijl/stijl.css">${extra}<style>
  body { display: grid; grid-template-columns: 1fr 400px; gap: 56px; width: 1200px; height: 630px; padding: 0 72px; box-sizing: border-box; overflow: hidden; background: var(--paper); }
  .words { display: flex; flex-direction: column; justify-content: space-between; padding: 84px 0 68px; }
  h1 { margin: 0; color: var(--ink); font: 800 88px/1 var(--font-display); letter-spacing: -.03em; text-wrap: balance; }
  .bb-wordmark { width: auto; height: 44px; align-self: flex-start; }
  .smaller h1 { font-size: 76px; }
  .sample-mail { align-self: start; width: 400px; margin-top: 64px; }
  .phone { align-self: start; aspect-ratio: auto; margin-top: 64px; border: 11px solid #0F0B09; border-bottom: 0; border-radius: 58px 58px 0 0; overflow: hidden; }
  .phone img { display: block; width: 100%; }
</style><body class="bb"><div class="words${extra && " smaller"}"><h1>${title}</h1>${wordmark}</div>${look}`;

const pictures = {
  "og-image.png": ["Wat speelt er bij jou om de hoek?", phone],
  "assets/share/uitnodiging.png": ["Weet wat er speelt in je buurt", phone],
  "assets/weekoverzicht/delen.png": ["Op vrijdag in je mail: wat er speelt in je buurt", mail, '<link rel="stylesheet" href="/assets/weekoverzicht/page.css">'],
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
await tab.route("http://buurtbabbel.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
  return route.fulfill({ contentType: TYPES[extname(path)] ?? "application/octet-stream", body: readFileSync(join(root, path)) });
});
await tab.goto("http://buurtbabbel.test/");
for (const [file, [title, look, extra]] of Object.entries(pictures)) {
  await tab.setContent(page(title, look, extra), { waitUntil: "networkidle" });
  await tab.evaluate(() => document.fonts.ready);
  const image = await tab.screenshot();
  writeFileSync(join(root, file), image);
  console.log(`${file}: ${Math.round(image.length / 1024)} kB`);
  if (image.length > 300 * 1024) { console.error(`${file} is te groot voor WhatsApp`); process.exitCode = 1; }
}
await browser.close();
