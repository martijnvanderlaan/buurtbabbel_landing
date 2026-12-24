// Toegankelijkheid en fouten controleren in een echte browser.
//
//   BASE_URL=http://127.0.0.1:8123 node qa.mjs
//
// Draait axe (WCAG 2.2 AA) op elke pagina, op computer- en telefoonbreedte, en
// faalt bij een overtreding of een fout in de console. Daarna op elke stand van
// het weekoverzicht (qa-weekoverzicht.mjs) en op de buurtpagina's (qa-places.mjs,
// met een eigen testserver), licht en donker. De homepage krijgt op zes schermen
// waar je met je vinger scrolt en tikt nog een eigen ronde. Gebruikt de Chrome die al op
// de machine staat (CHROME_PATH, anders het Chrome-kanaal van Playwright).
//
// Eén onderdeel: PAGES=/privacy,/bronnen, PAGES=/weekoverzicht of PAGES=/in-de-buurt.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";
import { checkPlaces } from "./qa-places.mjs";
import { pretend, scenes as weekoverzicht } from "./qa-weekoverzicht.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const base = (process.env.BASE_URL || "http://127.0.0.1:8123").replace(/\/$/, "");
const pages = (process.env.PAGES ?? "/,/support,/privacy,/kindveiligheid,/account-verwijderen,/crawler,/bronnen,/agenda,/download").split(",").filter(Boolean);
const wants = (path) => !process.env.PAGES || pages.includes(path);
const views = {
  computer: { viewport: { width: 1280, height: 800 } },
  telefoon: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

const launch = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }
  : { channel: "chrome", args: ["--no-sandbox"] };
const browser = await chromium.launch(launch);
let failures = 0;

function fail(text) {
  failures++;
  console.log(`✗ ${text}`);
}

/** Een nieuw tabblad dat fouten in de console onthoudt. Meten gaat in deze controle nergens heen. */
async function openTab(context) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route(/eu\.i\.posthog\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  return { page, errors };
}

async function audit(page, label, part = { exclude: [] }) {
  if (!(await page.evaluate(() => "axe" in window))) await page.evaluate(axeSource);
  const { violations } = await page.evaluate(
    async (part) =>
      // eslint-disable-next-line no-undef
      axe.run(part, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
        resultTypes: ["violations"],
      }),
    part,
  );
  for (const v of violations) {
    fail(`${label}: ${v.id} (${v.impact}) ${v.help}`);
    for (const node of v.nodes.slice(0, 6)) {
      console.log(`    ${node.target.join(" ")}  ${(node.failureSummary || "").split("\n").slice(1, 2).join(" ").trim()}`);
    }
  }
}

const closed = { "GET /email/signup": { open: false, reason: "off", nextMailOn: null } };
const plain = pages.filter((path) => !["/weekoverzicht", "/in-de-buurt"].includes(path));
for (const [name, options] of plain.length === 0 ? [] : Object.entries(views)) {
  for (const reduced of [false, true]) {
    const context = await browser.newContext({ ...options, reducedMotion: reduced ? "reduce" : "no-preference" });
    for (const path of plain) {
      // Beweging uit alleen op de homepage: de andere pagina's hebben geen verhaal.
      if (reduced && path !== "/") continue;
      const { page, errors } = await openTab(context);
      // Aanmelden voor het weekoverzicht staat hier uit; hieronder komt het aan de beurt.
      await pretend(page, closed);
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
        // Eerst uitbewegen: halverwege een overgang is de tekst nog lichter dan bedoeld.
        await Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline).map((a) => a.finished.catch(() => {})));
      });
      const label = `${name}${reduced ? " (beweging uit)" : ""} ${path}`;
      if (page.url().startsWith(base)) {
        await audit(page, label);
      }
      for (const error of errors) fail(`${label}: console: ${error}`);
      await page.close();
    }
    await context.close();
  }
}

// ---------------------------------------------------------------- de homepage onder je duim
// Alles past in de breedte, het eerste scherm heeft een knop, elke knop is groot genoeg voor een vinger, wat bij het scrollen
// verschijnt staat er daarna ook echt, en de voorbeelden doen het: "Ik ga", de plus, de dagen en de speld bij het zoeken.
async function thumb([width, height, colorScheme = "light"]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, colorScheme }), { page, errors } = await openTab(context);
  page.setDefaultTimeout(5000);
  const label = `vinger ${width}x${height}${colorScheme === "dark" ? " donker" : ""} /`, said = [];
  await pretend(page, closed);
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  said.push(...await page.evaluate(async () => {
    const said = [], root = document.documentElement, tick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const box = (selector) => document.querySelector(selector).getBoundingClientRect();
    if (innerHeight >= 600 && box(".hero .get").bottom > innerHeight) said.push("de downloadknop staat niet op het eerste scherm");
    if (box(".phone-go").bottom > box(".phone").bottom) said.push("de knop Ik ga valt buiten de telefoon");

    for (let y = 0; y < root.scrollHeight; y += innerHeight / 3) { scrollTo(0, y); await tick(); }
    await new Promise((r) => setTimeout(r, 1200));
    const gone = [...document.querySelectorAll("[data-rise]")].filter((el) => +getComputedStyle(el).opacity < 1);
    if (gone.length) said.push(`${gone.length} voorbeelden blijven onzichtbaar`);
    if (root.scrollWidth > root.clientWidth) said.push(`de pagina is ${root.scrollWidth - root.clientWidth} px te breed`);
    // Raakt een vinger de knop nog, 21 punten boven en onder en 18 punten naast het midden? Een link in een zin telt niet mee.
    for (const el of document.querySelectorAll("a, button, summary, input")) {
      if (!el.offsetWidth || (el.matches("p a, .skip") && !el.closest(".hero-look"))) continue;
      el.scrollIntoView({ block: "center", behavior: "instant" });
      const { left, top, width, height } = el.getBoundingClientRect(), x = left + width / 2, y = top + height / 2;
      const missed = [[0, -21], [0, 21], [-18, 0], [18, 0]].filter(([dx, dy]) => !el.contains(document.elementFromPoint(x + dx, y + dy)));
      if (missed.length) said.push(`"${el.textContent.trim() || el.id}" is ${Math.round(width)} bij ${Math.round(height)}: te klein om te raken`);
    }
    return said;
  }));

  await page.locator("[data-ik-ga]").tap();
  if (await page.locator("[data-ik-ga]").innerText() !== "Je gaat") said.push("Ik ga doet niets");
  const day = await page.locator('[data-day][aria-pressed="false"]').first().getAttribute("data-day");
  await page.locator(`[data-day="${day}"]`).tap();
  const panel = page.locator(`[data-panel="${day}"]`), plus = panel.locator("[data-plus]").first();
  if (!await panel.isVisible() || await page.locator("[data-panel]:not([hidden])").count() !== 1) said.push("een dag kiezen doet niets");
  if (await plus.count()) {
    await plus.tap();
    if (await plus.getAttribute("aria-pressed") !== "true") said.push("de plus doet niets");
  }
  await page.locator("#q").fill("3021");
  await page.locator("[data-hits] a").first().waitFor({ timeout: 4000 }).catch(() => said.push("zoeken op 3021 vindt niets"));
  const pinned = await page.locator("[data-pin]").waitFor({ timeout: 4000 }).then(() => page.evaluate(() => {
    const pin = document.querySelector("[data-pin]").getBoundingClientRect(), map = document.querySelector(".land-map").getBoundingClientRect();
    return pin.left > map.left && pin.right < map.right && pin.bottom > map.top && pin.bottom < map.bottom;
  }), () => false);
  if (!pinned) said.push("er komt geen speld op de kaart");
  for (const text of [...said, ...errors.map((error) => `console: ${error}`)]) fail(`${label}: ${text}`);
  await context.close();
}
if (wants("/")) await Promise.all([[320, 568], [360, 640], [412, 780, "dark"], [448, 562], [800, 360], [820, 1180]].map(thumb));

// ---------------------------------------------------------------- het weekoverzicht
async function visit(context, name, { path, answers, only, steps }) {
  const { page, errors } = await openTab(context);
  await pretend(page, answers);
  await page.goto(base + path, { waitUntil: "load" });
  let label = `${name} ${path}`;
  try {
    for (const { do: act, see, also } of steps) {
      if (act) await act(page);
      label = `${name} ${path} "${also ?? see}"`;
      if (see) await page.getByRole("heading", { name: see, exact: true }).waitFor({ timeout: 5000 });
      if (also) await page.getByText(also).first().waitFor({ timeout: 5000 });
      // Wat plaatsmaakte, is een tel later echt weg (showOnly in assets/weekoverzicht/api.js).
      await page.waitForFunction(() => !document.querySelector(".wo-leaving:not([hidden])"), null, { timeout: 5000 });
      await page.evaluate(() => document.fonts.ready);
      await audit(page, label, only ? { include: [[only]] } : undefined);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (wide > 0) fail(`${label}: de pagina is ${wide} px te breed`);
      if (page.url().includes("AQEB")) fail(`${label}: de sleutel staat nog in de adresbalk`);
    }
  } catch (error) {
    fail(`${label}: ${String(error).split("\n")[0]}`);
  }
  // Chrome meldt elk antwoord dat geen 200 is zelf in de console; dat hoort bij deze standen.
  for (const error of errors.filter((text) => !text.startsWith("Failed to load resource"))) fail(`${label}: console: ${error}`);
  await page.close();
}

if (wants("/weekoverzicht")) {
  const combinations = Object.entries(views).flatMap(([name, options]) => ["light", "dark"].map((scheme) => [name, options, scheme]));
  await Promise.all(combinations.map(async ([name, options, colorScheme]) => {
    const context = await browser.newContext({ ...options, colorScheme, reducedMotion: "reduce" });
    for (const scene of weekoverzicht) await visit(context, `${name} ${colorScheme === "dark" ? "donker" : "licht"}`, scene);
    await context.close();
  }));
}

// ---------------------------------------------------------------- de buurtpagina's
if (wants("/in-de-buurt")) await checkPlaces({ browser, views, openTab, audit, fail });

await browser.close();
if (failures) {
  console.log(`${failures} probleem/problemen`);
  process.exit(1);
}
console.log("geen problemen gevonden");
