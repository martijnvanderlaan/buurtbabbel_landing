// Maakt de voorbeelden die een app toont als je een link van buurtbabbel.app deelt, uit dezelfde huisstijl en hetzelfde
// scherm als de homepage:
//
//   og-image.png                   de homepage
//   assets/share/uitnodiging.png   /download, en elke pagina zonder eigen deelkaart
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
const TYPES = { ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2" };
const wordmark = readFileSync(join(root, "places/vast/woordmerk.html"), "utf8");

const page = (title) => `<!doctype html><html lang="nl"><link rel="stylesheet" href="/assets/stijl/stijl.css"><style>
  body { display: grid; grid-template-columns: 1fr 400px; gap: 56px; width: 1200px; height: 630px; padding: 0 72px; box-sizing: border-box; overflow: hidden; background: var(--paper); }
  .words { display: flex; flex-direction: column; justify-content: space-between; padding: 84px 0 68px; }
  h1 { margin: 0; color: var(--ink); font: 800 88px/1 var(--font-display); letter-spacing: -.03em; text-wrap: balance; }
  .bb-wordmark { width: auto; height: 44px; align-self: flex-start; }
  .phone { align-self: start; margin-top: 64px; border: 11px solid #0F0B09; border-bottom: 0; border-radius: 58px 58px 0 0; overflow: hidden; }
  .phone img { display: block; width: 100%; }
</style><body class="bb"><div class="words"><h1>${title}</h1>${wordmark}</div><div class="phone"><img src="/assets/home/app/vandaag.webp" alt=""></div>`;

const pictures = {
  "og-image.png": "Wat speelt er bij jou om de hoek?",
  "assets/share/uitnodiging.png": "Weet wat er speelt in je buurt",
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
await tab.route("http://buurtbabbel.test/**", (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
  return route.fulfill({ contentType: TYPES[extname(path)] ?? "application/octet-stream", body: readFileSync(join(root, path)) });
});
await tab.goto("http://buurtbabbel.test/");
for (const [file, title] of Object.entries(pictures)) {
  await tab.setContent(page(title), { waitUntil: "networkidle" });
  await tab.evaluate(() => document.fonts.ready);
  const image = await tab.screenshot();
  writeFileSync(join(root, file), image);
  console.log(`${file}: ${Math.round(image.length / 1024)} kB`);
  if (image.length > 300 * 1024) { console.error(`${file} is te groot voor WhatsApp`); process.exitCode = 1; }
}
await browser.close();
