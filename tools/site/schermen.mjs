// Maakt van een scherm uit de app een plaatje voor de site: op maat, met de tijd en de batterij erboven.
//
//   CHROME_PATH=/usr/bin/google-chrome node schermen.mjs vandaag <licht.png> <donker.png>
//
// Schrijft assets/home/app/<naam>.webp en <naam>-donker.webp, 804 bij 1748 (402 bij 874 punten, dubbel). De schermen
// zelf komen uit de app: een test die elk scherm tekent met de voorbeelden van 15 december 2026 in Middelland.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [name, ...files] = process.argv.slice(2);
if (!name || files.length !== 2) throw new Error("gebruik: node schermen.mjs <naam> <licht.png> <donker.png>");
const url = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
for (const [i, file] of files.entries()) {
  await page.setContent(`<!doctype html><style>
    @font-face { font-family: F; font-weight: 600; src: url(${url(join(root, "assets/fonts/Figtree-SemiBold.woff2"), "font/woff2")}) }
    body { margin: 0; color: ${i ? "#F8F3EB" : "#1F1813"}; font: 600 16px/1 F; }
    img { display: block; width: 402px; height: 874px; }
    b { position: absolute; top: 25px; left: 44px; font-weight: 600; }
    svg { position: absolute; top: 24px; right: 38px; }
  </style><img src="${url(file, "image/png")}"><b>09:41</b>
  <svg width="68" height="16" viewBox="0 0 68 16" fill="currentColor"><rect x="0" y="10" width="3" height="4" rx="1"/><rect x="4.5" y="7.5" width="3" height="6.5" rx="1"/><rect x="9" y="5" width="3" height="9" rx="1"/><rect x="13.5" y="2" width="3" height="12" rx="1"/>
  <path d="M30.5 3.2c2.6 0 5 1 6.8 2.8l1.3-1.4a11.6 11.6 0 0 0-16.2 0l1.3 1.4a9.700 9.700 0 0 1 6.800-2.800zm0 4.200c1.500 0 2.900.6 3.900 1.600l1.300-1.400a7.500 7.500 0 0 0-10.400 0l1.300 1.400c1-1 2.400-1.600 3.900-1.600zm0 4.100c-.9 0-1.600.3-2.200.9l2.200 2.300 2.200-2.300c-.6-.6-1.300-.9-2.200-.9z"/>
  <rect x="43.600" y="2.600" width="20.800" height="10.800" rx="3.200" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.200"/><rect x="45.400" y="4.400" width="17.200" height="7.200" rx="1.800"/><path d="M66 6v4c.8-.3 1.300-1.100 1.300-2s-.5-1.700-1.300-2z" opacity=".5"/></svg>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, document.images[0].decode()]));
  const shot = await page.screenshot({ type: "png" });
  // De browser zelf maakt er WebP van: een ander programma is niet nodig.
  const webp = await page.evaluate(async (png) => {
    const image = new Image(); image.src = png; await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toDataURL("image/webp", 0.82);
  }, `data:image/png;base64,${shot.toString("base64")}`);
  const to = `assets/home/app/${name}${i ? "-donker" : ""}.webp`;
  writeFileSync(join(root, to), Buffer.from(webp.split(",")[1], "base64"));
  console.log(to);
}
await browser.close();
