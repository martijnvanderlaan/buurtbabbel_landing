// Toegankelijkheid en fouten controleren in een echte browser.
//
//   BASE_URL=http://127.0.0.1:8123 node qa.mjs
//
// Draait axe (WCAG 2.2 AA) op elke pagina, op computer- en telefoonbreedte, en
// faalt bij een overtreding of een fout in de console. Daarna op elke stand van
// het weekoverzicht (qa-weekoverzicht.mjs) en op de buurtpagina's (qa-places.mjs,
// met een eigen testserver), licht en donker. De homepage krijgt op zes schermen
// waar je met je vinger scrolt en tikt nog een eigen ronde. Op een trage
// verbinding mag er op geen pagina iets verspringen, en van pagina naar pagina
// groeit de foto mee. Gebruikt de Chrome die al op de machine staat
// (CHROME_PATH, anders het Chrome-kanaal van Playwright).
//
// ENGINE=webkit loopt de homepage en de grote pagina's na in de motor van Safari: een iPhone rekent en tekent soms anders.
// Eerst één keer: npx playwright-core install --with-deps webkit
//
// Eén onderdeel: PAGES=/privacy,/bronnen, PAGES=/weekoverzicht of PAGES=/in-de-buurt.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium, webkit } from "playwright-core";
import { checkPages } from "./qa-paginas.mjs";
import { checkPlaces } from "./qa-places.mjs";
import { pretend, scenes as weekoverzicht } from "./qa-weekoverzicht.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const base = (process.env.BASE_URL || "http://127.0.0.1:8123").replace(/\/$/, "");
const pages = (process.env.PAGES ?? "/,/app,/activiteiten,/buurtnieuws,/bekendmakingen,/afvalkalender,/bezwaar-maken,/wat-betekent,/organisatoren,/buurtapp,/over,/vragen,/support,/privacy,/kindveiligheid,/account-verwijderen,/crawler,/bronnen,/agenda,/download").split(",").filter(Boolean);
const wants = (path) => !process.env.PAGES || pages.includes(path);
const views = {
  computer: { viewport: { width: 1280, height: 800 } },
  telefoon: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

const safari = process.env.ENGINE === "webkit";
const launch = safari ? {} : process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }
  : { channel: "chrome", args: ["--no-sandbox"] };
const browser = await (safari ? webkit : chromium).launch(launch);
let failures = 0;

function fail(text) {
  failures++;
  console.log(`✗ ${text}`);
}

/** Wat kort.php geeft (places/kort.php): zo hangt deze controle niet af van de backend. qa-routes.mjs vraagt de echte. */
const short = `<p class="bb-title"><strong class="bb-subheading">Te doen in Utrecht</strong><a class="bb-more" href="/utrecht">Alles</a></p><ul class="bb-list">${
  ["Koffie in het buurthuis", "Wandeling met een gids langs het water en door het oude park", "Jazz"].map((title) =>
    `<li class="bb-item"><span class="bb-thumb"></span><div class="bb-item-words"><a class="bb-item-title" href="https://agenda.example/">${title}</a><p class="bb-meta"><b>Morgen, 10:00</b> · Buurthuis</p></div></li>`).join("")}</ul>`;

/** Een nieuw tabblad dat fouten in de console onthoudt. Meten gaat in deze controle nergens heen. */
async function openTab(context) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // Safari haalt alleen via https iets vooruit op, en hier is het http.
    if (message.type() === "error" && !message.text().startsWith("Prefetch request denied")) errors.push(message.text());
  });
  await page.route(/eu\.i\.posthog\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.route(/\/kort\.php/, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: short }));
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

/** Links waar onze stijl niet bij komt, ook in een uitklapper die nog dicht is. Zo'n link heeft de kleur van de browser. */
const unstyled = () => {
  const gone = (node) => node instanceof Element && (getComputedStyle(node).display === "none" || gone(node.parentNode));
  const own = (link) => [...link.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.data.trim());
  return [...document.querySelectorAll("a[href]")]
    .filter((link) => ["rgb(0, 0, 238)", "rgb(158, 158, 255)"].includes(getComputedStyle(link).color) && own(link) && !gone(link))
    .map((link) => `${link.textContent.trim()} (${link.getAttribute("href")})`);
};

const closed = { "GET /email/signup": { open: false, reason: "off", nextMailOn: null } };
const plain = pages.filter((path) => !["/weekoverzicht", "/in-de-buurt"].includes(path));
for (const [name, options] of safari || plain.length === 0 ? [] : Object.entries(views)) {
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
        // Een tekst die voor je ogen korter wordt, is eerst klaar.
        for (let tries = 0; tries < 50 && document.querySelector("[data-turn]") && !document.querySelector("[data-turn] .is-now.is-plain"); tries++) await new Promise((r) => setTimeout(r, 100));
        // Eerst uitbewegen: halverwege een overgang is de tekst nog lichter dan bedoeld.
        await Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline).map((a) => a.finished.catch(() => {})));
      });
      const label = `${name}${reduced ? " (beweging uit)" : ""} ${path}`;
      if (page.url().startsWith(base)) {
        await audit(page, label);
        for (const link of await page.evaluate(unstyled)) fail(`${label}: link in het blauw van de browser: ${link}`);
      }
      for (const error of errors) fail(`${label}: console: ${error}`);
      await page.close();
    }
    await context.close();
  }
}

// ---------------------------------------------------------------- niets verspringt
// Op een trage verbinding komen de letters, het script en de regels uit de agenda later dan de tekst. Wat je dan al leest, blijft
// staan waar het stond, ook terwijl je naar beneden veegt.
async function still(path) {
  const context = await browser.newContext(views.telefoon), { page } = await openTab(context);
  await pretend(page, closed);
  await page.route(/\/kort\.php/, async (route) => {
    await new Promise((later) => setTimeout(later, 300));
    await route.fulfill({ contentType: "text/html; charset=utf-8", body: short });
  });
  await page.addInitScript(() => {
    window.moved = [];
    const name = (node) => node?.localName ? `${node.localName}.${node.className?.baseVal ?? node.className}` : "tekst";
    new PerformanceObserver((list) => {
      for (const { value, sources } of list.getEntries()) {
        window.moved.push([value, sources.slice(0, 3).map((s) => `${name(s.node)} van ${Math.round(s.previousRect.y)} naar ${Math.round(s.currentRect.y)}`).join(", ")]);
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  const session = await context.newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", { offline: false, latency: 120, downloadThroughput: 3e6 / 8, uploadThroughput: 1e6 / 8 });
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(400);
  for (let left = await page.evaluate(() => document.documentElement.scrollHeight); left > 0; left -= 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
  }
  const moved = (await page.evaluate(() => window.moved)).sort((a, b) => b[0] - a[0]), sum = moved.reduce((all, [value]) => all + value, 0);
  if (sum > 0.01) fail(`telefoon ${path}: er verspringt iets op een trage verbinding (${sum.toFixed(3)}): ${moved[0][1]}`);
  await context.close();
}
const queue = safari ? [] : plain.filter((path) => path !== "/download"); // die stuurt een telefoon door naar de winkel
if (wants("/weekoverzicht") && !safari) queue.push("/weekoverzicht/bevestigen", "/weekoverzicht/instellingen", "/weekoverzicht/afmelden");
await Promise.all([1, 2, 3].map(async () => { for (let path; (path = queue.shift());) await still(path); }));

// ---------------------------------------------------------------- van pagina naar pagina
// Je tikt op een foto en die groeit naar de foto bovenaan de volgende pagina (tools/site/begin.js). Is de nieuwe nog onderweg, dan
// blijft de vorige staan. Ga je terug, dan gaat hij ook terug. Wie minder beweging wil, krijgt de pagina gewoon.
async function follow(keeping, [name, options]) {
  const context = await keeping.newContext(options), { page, errors } = await openTab(context);
  await pretend(page, closed);
  await page.addInitScript(() => {
    addEventListener("pagehide", () => { globalThis.grown = undefined; }); // teruggaan haalt de pagina uit het geheugen, met alles erin
    addEventListener("pagereveal", ({ viewTransition }) => {
      globalThis.grown = viewTransition ? viewTransition.ready.then(() => document.getAnimations().map(({ effect }) => effect.pseudoElement).includes("::view-transition-group(foto)")) : false;
      globalThis.settled = viewTransition?.finished;
    });
  });
  const grown = () => page.waitForFunction(() => globalThis.grown !== undefined).then(() => page.evaluate(() => globalThis.grown));
  const wanted = options.reducedMotion !== "reduce";
  await page.goto(`${base}/`, { waitUntil: "load" });
  for (const [part, path] of [["in-de-agenda", "/activiteiten"], ["om-de-hoek", "/bekendmakingen"], ["in-het-nieuws", "/buurtnieuws"], ["afval", "/afvalkalender"]]) {
    const photo = page.locator(`#${part} .view`);
    await photo.evaluate((view) => scrollBy({ top: view.getBoundingClientRect().top - 90, behavior: "instant" }));
    await page.waitForFunction((id) => { const image = document.querySelector(`#${id} picture:not([hidden]) img`); return image.complete && image.naturalWidth; }, part);
    // Een mens kijkt ook even. Tik je in hetzelfde ogenblik dat de foto eronder begint te laden, dan haalt Chrome die na teruggaan niet meer op.
    await page.waitForTimeout(300);
    let open;
    if (path === "/bekendmakingen") await page.route(/hoek-staand/, async (route) => { await new Promise((done) => { open = done; }); await route.continue(); });
    // Op de foto zelf: die hoort bij de link eronder.
    const { x, y } = await photo.boundingBox();
    await page.mouse.click(x + 60, y + 40);
    await page.waitForURL(base + path, { waitUntil: "domcontentloaded" });
    // Op een telefoon staat de foto van de afvalkalender pas onder de keuzes. Dan is er niets om naartoe te groeien.
    const near = await page.evaluate(() => { const { top } = document.querySelector(".view").getBoundingClientRect(); return top < innerHeight - 100; });
    if (await grown() !== (wanted && near)) fail(`${name} / naar ${path}: de foto groeit ${wanted && near ? "niet mee" : "mee, en dat hoort niet"}`);
    if (wanted && open) {
      await page.waitForTimeout(500);
      const waits = await page.evaluate(() => document.getAnimations().some(({ effect, playState }) => effect.pseudoElement === "::view-transition-new(foto)" && playState === "paused"));
      if (!waits) fail(`${name} / naar ${path}: de vorige foto blijft niet staan tot de nieuwe er is`);
    }
    open?.();
    await page.evaluate(() => globalThis.settled);
    if (await page.locator("[style*=view-transition-name]").count()) fail(`${name} ${path}: de foto houdt zijn naam na de overgang`);
    await page.evaluate(() => { history.back(); });
    await page.waitForURL(`${base}/`, { waitUntil: "commit" });
    if (await grown() !== (wanted && near)) fail(`${name} ${path} terug naar /: de foto gaat ${wanted && near ? "niet mee terug" : "mee terug, en dat hoort niet"}`);
    await page.evaluate(() => globalThis.settled);
  }
  for (const error of errors) fail(`${name}, van pagina naar pagina: ${error}`);
  await context.close();
}
if (wants("/") && !safari) {
  const keeping = await chromium.launch({ ...launch, ignoreDefaultArgs: ["--disable-back-forward-cache"] }); // zoals bij iedereen
  await Promise.all([...Object.entries(views), ["telefoon met minder beweging", { ...views.telefoon, reducedMotion: "reduce" }]].map((view) => follow(keeping, view)));
  await keeping.close();
}

// ---------------------------------------------------------------- de homepage onder je duim
// Alles past in de breedte, ook met letters op 200%, het eerste scherm heeft een knop, elke knop is groot genoeg voor een
// vinger, wat bij het scrollen verschijnt staat er daarna ook echt, en de voorbeelden doen het: de drie uitjes met hun keuzes
// en hun melding, waar je zin in hebt, de plus, en wat er te doen is als je een plek kiest.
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
    if (box("[data-ik-ga]").bottom > box(".hero-view").bottom) said.push("het eerste uitje valt buiten beeld");
    const spare = box(".screen").width - box(".screen-in").width;
    if (Math.abs(spare) > 1) said.push(`wat er in de telefoon staat, is ${Math.round(Math.abs(spare))} px te ${spare < 0 ? "breed" : "smal"} voor zijn scherm`);

    for (let y = 0; y < root.scrollHeight; y += innerHeight / 3) { scrollTo(0, y); await tick(); }
    await new Promise((r) => setTimeout(r, 1200));
    const gone = [...document.querySelectorAll("[data-rise]")].filter((el) => +getComputedStyle(el).opacity < 1);
    if (gone.length) said.push(`${gone.length} voorbeelden blijven onzichtbaar`);
    const measure = (letters) => {
      if (root.scrollWidth > root.clientWidth) said.push(`de pagina is ${root.scrollWidth - root.clientWidth} px te breed${letters}`);
      for (const card of document.querySelectorAll(".view-app, .last-card")) {
        const { top, left, right, bottom } = card.getBoundingClientRect(), photo = card.closest(".view").getBoundingClientRect();
        if (top < photo.top + 40 || bottom > photo.bottom || left < photo.left || right > photo.right) said.push(`het kaartje "${card.textContent.trim().slice(0, 24)}" past niet op zijn foto${letters}`);
      }
    };
    measure("");
    root.style.fontSize = "200%";
    await tick();
    measure(" met grote letters");
    root.style.fontSize = "";
    await tick();
    // Raakt een vinger de knop nog, 21 punten boven en onder en 18 punten naast het midden? Een link in een zin telt niet mee.
    for (const el of document.querySelectorAll("a, button, summary, input")) {
      if (!el.offsetWidth || el.matches("p:not(.bb-title) a, .skip")) continue;
      el.scrollIntoView({ block: "center", behavior: "instant" });
      const { left, top, width, height } = el.getBoundingClientRect(), x = left + width / 2, y = top + height / 2;
      const missed = [[0, -21], [0, 21], [-18, 0], [18, 0]].filter(([dx, dy]) => !el.contains(document.elementFromPoint(x + dx, y + dy)));
      if (missed.length) said.push(`"${el.textContent.trim() || el.id}" is ${Math.round(width)} bij ${Math.round(height)}: te klein om te raken`);
    }
    return said;
  }));

  // De telefoon bovenaan: elke keuze laat drie andere uitjes zien, op volgorde van tijd, en op welke dag je ook kijkt.
  const rows = page.locator("[data-three] [data-in]:visible"), three = async () => (await rows.locator(".bb-item-title").allInnerTexts()).join(", ");
  const start = await three(), chosen = new Set([start]), press = async (what) => { await page.locator(what).tap(); await page.waitForTimeout(500); return three(); };
  for (const pick of await page.locator("[data-pick]:visible").all()) {
    const name = await pick.innerText(), seen = await press(`[data-pick="${await pick.getAttribute("data-pick")}"]`), when = await rows.evaluateAll((all) => all.map((row) => row.at));
    chosen.add(seen);
    if (await rows.count() !== 3 || await pick.getAttribute("aria-pressed") !== "true") said.push(`kies je ${name}, dan staat er: ${seen}`);
    if (when.join() !== when.toSorted().join()) said.push(`${name} staat niet op volgorde van tijd: ${seen}`);
  }
  if (chosen.size !== await page.locator("[data-pick]:visible").count() + 1) said.push(`twee keuzes laten dezelfde uitjes zien: ${[...chosen].join(" | ")}`);
  if (await press('[data-pick][aria-pressed="true"]') !== start) said.push("de keuze weer uit brengt de eerste drie niet terug");
  if (await press("[data-other]") === start || await press("[data-other]") !== start) said.push("Andere drie laat geen andere zien, of niet terug naar de eerste");
  const going = page.locator("[data-ik-ga]:visible").first();
  await going.tap();
  if (await going.getAttribute("aria-pressed") !== "true") said.push("de plus in de telefoon doet niets");
  await page.locator("[data-reminder].is-in").waitFor({ timeout: 3000 }).catch(() => said.push("na de plus in de telefoon komt er geen melding"));
  for (const mood of ["eten", "muziek", "buiten", "kinderen"]) {
    await page.locator(`[data-mood="${mood}"]`).tap();
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => ["row", "photo"].map((part) => [...document.querySelectorAll(`[data-mood-${part}]:not([hidden])`)].map((el) => el.getAttribute(`data-mood-${part}`)).join()));
    if (seen.some((name) => name !== mood)) said.push(`kies je ${mood}, dan staat er ${seen.join(" bij een foto van ")}`);
    if (!await page.evaluate(() => { const photo = document.querySelector("[data-mood-photo]:not([hidden]) img"); return photo.complete && photo.naturalWidth > 0; })) said.push(`de foto bij ${mood} laadt niet`);
  }
  const plus = page.locator("[data-mood-row]:not([hidden]) [data-plus]");
  await plus.tap();
  if (await plus.getAttribute("aria-pressed") !== "true") said.push("de plus doet niets");
  await page.locator("#q").fill("3021");
  const place = page.locator("[data-hits] a").first();
  await place.waitFor({ timeout: 4000 }).catch(() => said.push("zoeken op 3021 vindt niets"));
  const asked = page.waitForRequest(/kort\.php\?plek=rotterdam/, { timeout: 4000 }).catch(() => said.push("een plek kiezen vraagt niets op"));
  await place.tap();
  await asked;
  if (new URL(page.url()).pathname !== "/" || !await page.locator("[data-short] .bb-item").first().isVisible()) said.push("een plek kiezen laat niet zien wat er te doen is");
  for (const text of [...said, ...errors.map((error) => `console: ${error}`)]) fail(`${label}: ${text}`);
  await context.close();
}
const phones = safari ? [[320, 568], [375, 667], [393, 852], [440, 956, "dark"]] : [[320, 568], [360, 640], [412, 780, "dark"], [448, 562], [800, 360], [820, 1180]];
if (wants("/")) await Promise.all(phones.map(thumb));

// ---------------------------------------------------------------- de grote pagina's: de app, de vragen en de rest
await checkPages({ browser, base, openTab, wants, fail, safari });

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

if (wants("/weekoverzicht") && !safari) {
  const combinations = Object.entries(views).flatMap(([name, options]) => ["light", "dark"].map((scheme) => [name, options, scheme]));
  await Promise.all(combinations.map(async ([name, options, colorScheme]) => {
    const context = await browser.newContext({ ...options, colorScheme, reducedMotion: "reduce" });
    for (const scene of weekoverzicht) await visit(context, `${name} ${colorScheme === "dark" ? "donker" : "licht"}`, scene);
    await context.close();
  }));
}

// ---------------------------------------------------------------- de buurtpagina's
if (wants("/in-de-buurt") && !safari) await checkPlaces({ browser, views, openTab, audit, fail });

await browser.close();
if (failures) {
  console.log(`${failures} probleem/problemen`);
  process.exit(1);
}
console.log("geen problemen gevonden");
