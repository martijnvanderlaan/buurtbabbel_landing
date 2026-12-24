// Toegankelijkheid en fouten controleren in een echte browser.
//
//   BASE_URL=http://127.0.0.1:8123 node qa.mjs
//
// Draait axe (WCAG 2.2 AA) op elke pagina, op computer- en telefoonbreedte, en
// faalt bij een overtreding of een fout in de console. Daarna op elke stand van
// het weekoverzicht (qa-weekoverzicht.mjs) en op de buurtpagina's (qa-places.mjs,
// met een eigen testserver), licht en donker. De homepage krijgt op zes schermen
// waar je met je vinger scrolt nog een eigen ronde. Gebruikt de Chrome die al op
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
      });
      const label = `${name}${reduced ? " (beweging uit)" : ""} ${path}`;
      if (page.url().startsWith(base)) {
        // Op de homepage staan de teksten van de wandeling op dezelfde plek, na elkaar in beeld.
        // Elke halte wordt getoetst als je er staat; de rest van de pagina gewoon.
        const stops = await page.$$eval(".day.is-live:not(.is-still) .stop", (all) => all.map((el) => el.dataset.stop));
        await audit(page, label, { exclude: stops.map((name) => [`[data-stop="${name}"]`]) });
        for (const name of stops) {
          await page.evaluate((name) => {
            window.scrollTo(0, document.querySelector(`[data-anchor="${name}"]`).getBoundingClientRect().top + window.scrollY);
          }, name);
          await page.waitForTimeout(900);
          await audit(page, `${label}#${name}`, { include: [[`[data-stop="${name}"]`], [".hours"], [".clock-now"]] });
          // Op een breed scherm hangt het kaartje boven het hoofd van wie het vertelt, nooit ervoor.
          const hidden = await page.evaluate((name) => {
            const say = document.querySelector(`[data-stop="${name}"] .say`), card = say.getBoundingClientRect(), near = document.querySelector(".near");
            if (getComputedStyle(say, "::after").display === "none") return 0;
            const scale = near.width / near.clientWidth, width = Math.round(120 * scale), height = Math.round(card.bottom * scale);
            const { data } = near.getContext("2d").getImageData(Math.max(0, Math.round((card.left - 20) * scale)), 0, width, height);
            const first = data.findIndex((alpha, i) => i % 4 === 3 && alpha > 128);
            return first < 0 ? 0 : Math.round((height - Math.floor(first / 4 / width)) / scale);
          }, name);
          if (hidden > 0) fail(`${label}#${name}: het kaartje hangt ${hidden} px over het hoofd van de buur`);
        }
      }
      for (const error of errors) fail(`${label}: console: ${error}`);
      await page.close();
    }
    await context.close();
  }
}

// ---------------------------------------------------------------- de homepage onder je duim
// Daar is het een gewone pagina (assets/home/small.js): alles gaat mee omhoog met je vinger en schuift niet opzij, het past in de
// breedte, het eerste scherm heeft een knop, en op elke kaart staat de buur er helemaal: van zijn haar tot zijn ellebogen.
async function thumb([width, height]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), { page, errors } = await openTab(context);
  const label = `vinger ${width}x${height} /`;
  await pretend(page, closed);
  await page.goto(`${base}/`, { waitUntil: "load" });
  // De eerste zin komt een tel na de tekening.
  await page.waitForFunction(() => +document.querySelector(".gossip").style.opacity === 1);
  await page.waitForTimeout(600);
  const seen = await page.evaluate(async () => {
    const root = document.documentElement, said = [], tick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const box = (selector) => document.querySelector(selector).getBoundingClientRect(), bar = box(".bar"), cloud = box(".gossip");
    if (cloud.left < 0 || cloud.right > innerWidth || cloud.top < bar.bottom) said.push("de tekstwolk valt buiten beeld of onder de balk");
    if (innerHeight >= 600 && box(".hero .ctas").bottom > innerHeight) said.push("de downloadknop staat niet op het eerste scherm");

    const parts = [...document.querySelectorAll(".hero-title, .stop:not(.stop-home), .stop .phone, .band h2")].filter((el) => el.offsetWidth);
    const spots = () => parts.map((el) => { const { left, top } = el.getBoundingClientRect(); return [left, top + scrollY]; }), start = spots(), moved = new Set();
    for (let y = 0; y < box(".inside").bottom + scrollY; y += innerHeight / 3) {
      scrollTo(0, y);
      await tick();
      spots().forEach(([left, top], i) => { if (Math.abs(left - start[i][0]) > 1 || Math.abs(top - start[i][1]) > 1) moved.add(parts[i].className || parts[i].textContent); });
    }
    if (moved.size) said.push(`bij het scrollen verschuift: ${[...moved].join(", ")}`);
    if (root.scrollWidth > root.clientWidth) said.push(`de pagina is ${root.scrollWidth - root.clientWidth} px te breed`);

    // Hoe ver iemand echt komt, gemeten aan de tekening zelf terwijl hij kijkt en praat.
    const file = (name) => import(performance.getEntriesByType("resource").find((e) => e.name.includes(`/${name}.js?`)).name);
    const [{ Brush, lightAt }, { neighbour }, { STOPS }, { seat }] = await Promise.all(["street/street", "home/neighbours", "home/stops", "home/small"].map(file));
    const brush = new Brush(document.createElement("canvas")), light = lightAt(34, "winter", "teal"), X = 120, RAIL = 150, WIDE = 240;
    brush.fit(WIDE, RAIL, 1);
    for (const stop of STOPS) {
      const pic = document.querySelector(`[data-stop="${stop.name}"] .card-pic`);
      if (!pic?.offsetWidth) continue;
      let from = WIDE, to = 0, high = RAIL;
      for (let t = 0; t < 12; t += 1.5) for (const aside of [-0.8, 0.8]) {
        brush.begin({ light, date: new Date(), time: t });
        neighbour(brush, stop.who, X, RAIL, 1, { t, seed: 1, light, looks: [aside, 0], talks: true })?.();
        const { data } = brush.ctx.getImageData(0, 0, WIDE, RAIL);
        for (let i = 3; i < data.length; i += 4) if (data[i] > 60) { const x = (i >> 2) % WIDE, y = Math.floor((i >> 2) / WIDE); from = Math.min(from, x); to = Math.max(to, x + 1); high = Math.min(high, y); }
      }
      const { kn, rail, free, x } = seat(pic.clientWidth, pic.clientHeight, stop), left = x + (from - X) * kn, right = free - x - (to - X) * kn, top = rail - (RAIL - high) * kn;
      if (Math.min(left, right, top) < 0) said.push(`${stop.who} staat er bij "${stop.name}" niet helemaal: ${[left, right, top].map(Math.round).join(", ")} px over links, rechts en boven`);
    }
    return said;
  });
  for (const text of [...seen, ...errors.map((error) => `console: ${error}`)]) fail(`${label}: ${text}`);
  await context.close();
}
if (wants("/")) await Promise.all([[320, 568], [360, 640], [412, 780], [448, 998], [800, 360], [820, 1180]].map(thumb));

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
