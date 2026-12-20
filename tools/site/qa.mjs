// Toegankelijkheid en fouten controleren in een echte browser.
//
//   BASE_URL=http://127.0.0.1:8123 node qa.mjs
//
// Draait axe (WCAG 2.2 AA) op elke pagina, op computer- en telefoonbreedte, en
// faalt bij een overtreding of een fout in de console. Gebruikt de Chrome die al
// op de machine staat (CHROME_PATH, anders het Chrome-kanaal van Playwright).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const base = (process.env.BASE_URL || "http://127.0.0.1:8123").replace(/\/$/, "");
const pages = (process.env.PAGES || "/,/support,/privacy,/kindveiligheid,/account-verwijderen,/adverteren,/crawler,/agenda,/download").split(",");
const views = {
  computer: { viewport: { width: 1280, height: 800 } },
  telefoon: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

const launch = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }
  : { channel: "chrome", args: ["--no-sandbox"] };
const browser = await chromium.launch(launch);
let failures = 0;

for (const [name, options] of Object.entries(views)) {
  for (const reduced of [false, true]) {
    const context = await browser.newContext({ ...options, reducedMotion: reduced ? "reduce" : "no-preference" });
    for (const path of pages) {
      // Beweging uit alleen op de homepage: de andere pagina's hebben geen verhaal.
      if (reduced && path !== "/") continue;
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      // Meten gaat in deze controle nergens heen.
      await page.route(/eu\.i\.posthog\.com/, (route) => route.fulfill({ status: 200, body: "" }));
      const url = `${base}${path}`;
      // /download stuurt telefoons door naar de store; dat is de bedoeling.
      if (path === "/download" && options.isMobile) {
        await page.route(/apps\.apple\.com|play\.google\.com/, (route) => route.fulfill({ status: 200, body: "store" }));
      }
      await page.goto(url, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      // Loop een keer door de pagina, zodat alles wat bij scrollen verschijnt ook getoetst wordt.
      await page.evaluate(async () => {
        const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 200));
      });
      if (page.url().startsWith(base)) {
        await page.addScriptTag({ content: axeSource });
        const runAxe = (context) =>
          page.evaluate(async (context) =>
            // eslint-disable-next-line no-undef
            axe.run(context, {
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
              resultTypes: ["violations"],
            }), context);
        // Op de homepage verschijnen teksten pas bij een bepaald punt in het verhaal.
        // Die worden getoetst op het moment dat ze in beeld staan; de rest van de pagina gewoon.
        const scenes = (await page.$(".story.is-live"))
          ? [
              [".story", 0.3, ".layer-zoom"],
              [".story", 0.9, ".layer-odh"],
              [".finale", 1, ".finale-text"],
            ]
          : [];
        const violations = [];
        const all = await runAxe({ exclude: scenes.map(([, , sel]) => [sel]) });
        violations.push(...all.violations);
        for (const [section, at, sel] of scenes) {
          await page.evaluate(([section, at]) => {
            const el = document.querySelector(section);
            window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + at * (el.offsetHeight - window.innerHeight));
          }, [section, at]);
          await page.waitForTimeout(500);
          const part = await runAxe({ include: [[sel]] });
          violations.push(...part.violations);
        }
        for (const v of violations) {
          failures++;
          console.log(`✗ ${name}${reduced ? " (beweging uit)" : ""} ${path}: ${v.id} (${v.impact}) ${v.help}`);
          for (const node of v.nodes.slice(0, 6)) {
            console.log(`    ${node.target.join(" ")}  ${(node.failureSummary || "").split("\n").slice(1, 2).join(" ").trim()}`);
          }
        }
      }
      for (const error of errors) {
        failures++;
        console.log(`✗ ${name} ${path}: console: ${error}`);
      }
      await page.close();
    }
    await context.close();
  }
}

await browser.close();
if (failures) {
  console.log(`${failures} probleem/problemen`);
  process.exit(1);
}
console.log("geen problemen gevonden");
