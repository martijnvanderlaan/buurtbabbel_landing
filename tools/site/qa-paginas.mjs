// De grote pagina's onder je duim en je muis: past alles, ook met letters op 200%, doet elk onderdeel het, en staat alles er ook
// zonder JavaScript en zonder beweging? qa.mjs roept dit aan. Eén pagina nakijken: PAGES=/app node qa.mjs
//
// Een nieuwe pagina: zet haar in PAGES, en als er iets te tikken valt met een functie die dat naloopt.

import { pretend } from "./qa-weekoverzicht.mjs";

/** Aanmelden voor het weekoverzicht is open: dan staat dat blok er ook. */
const MAIL_OPEN = { "GET /email/signup": { open: true, reason: null, nextMailOn: "2030-01-04", atOnce: false } };

const SCREENS = [
  { width: 320, height: 640, colorScheme: "dark" },
  { width: 390, height: 844, colorScheme: "light" },
  { width: 820, height: 1180, colorScheme: "light" },
  { width: 1280, height: 800, colorScheme: "light" },
];

/** Per pagina wat er te doen valt. [need] meldt wat er niet klopt. */
export const PAGES = {
  "/app": async (page, need) => {
    const part = page.locator("[data-shots]").first();
    const second = part.locator("button").nth(1);
    await second.click();
    need(await second.getAttribute("aria-pressed") === "true", "een ander scherm kiezen doet niets");
    await page.locator('[data-km="20"]').click();
    await page.waitForTimeout(900);
    need(await page.locator("[data-number]").innerText() === "97", "20 kilometer laat niet meer zien");
    for (const one of await page.locator("[data-switch]").all()) await one.click();
    await page.waitForTimeout(700);
    need(await page.locator(".push-none").isVisible(), "alle meldingen uit, en dat staat er niet");
    await page.locator("[data-proef]").first().click();
    await page.locator("dialog.try[open]").waitFor({ timeout: 3000 });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    need(!await page.locator("dialog.try[open]").count(), "de app om te proberen gaat niet dicht met Escape");
  },
  "/vragen": async (page, need) => {
    const open = page.locator(".ask-body details:visible"), found = page.locator("[data-found]"), all = await open.count();
    await page.fill("#zoek", "agenda");
    need(await open.count() > 0 && await open.count() < all && (await found.innerText()).includes("gevonden"), "zoeken op agenda laat niet minder vragen zien");
    await page.fill("#zoek", "wachtwoord");
    need(await page.locator("details[open]").count() === 1, "het enige antwoord gaat niet vanzelf open");
    await page.fill("#zoek", "xyzzy");
    need(await page.locator("[data-none]").isVisible(), "niets gevonden, en dat staat er niet");
    await page.locator(".ask-clear").click();
    await page.waitForTimeout(80);
    need(await open.count() === all, "wissen brengt niet alles terug");
    await page.locator("#gratis summary").click();
    need(new URL(page.url()).hash === "#gratis", "een open vraag staat niet in het adres");
  },
  "/activiteiten": async (page, need) => {
    const asked = page.waitForRequest((request) => request.url().includes("/kort.php?plek=rotterdam%2Fmiddelland&soort="));
    await page.fill("#q", "middelland");
    await page.locator("[data-hits] a").first().click();
    await asked;
    await page.locator("[data-short].is-new").waitFor();
    await page.locator("[data-kind-choice] button").nth(1).click();
    await page.locator('picture[data-kind="kinderen"]:visible').waitFor();
    await page.locator('picture[data-kind="muziek"]').waitFor({ state: "hidden" });
    need(new URL(page.url()).pathname === "/activiteiten", "een plek kiezen brengt je weg van de pagina");
    need(await page.locator("#weekoverzicht input").first().isVisible(), "het blok van het weekoverzicht staat er niet");
  },
  "/buurtnieuws": async (page, need) => {
    const long = page.locator(".turn-from"), short = page.locator(".turn-to");
    await page.locator(".turn-pick button").nth(1).click();
    await long.waitFor({ state: "hidden" });
    need(await short.isVisible(), "Kort laat het korte bericht niet zien");
    await page.locator(".turn-pick button").first().click();
    await short.waitFor({ state: "hidden" });
    need(await long.isVisible(), "terug naar het artikel lukt niet");
    await page.locator("[data-sift]").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
    need(await page.locator("[data-sift] .bb-push:visible").count() === 2, "de twee meldingen staan er niet");
  },
  "/bekendmakingen": async (page, need) => {
    const topics = page.locator("[data-topics] button"), part = page.locator("section", { has: page.locator("[data-topics]") });
    for (let index = await topics.count() - 1; index > 0; index--) {
      await topics.nth(index).click();
      need(await part.locator(".turn-card").nth(index).isVisible(), `onderwerp ${index + 1} laat zijn tekst niet zien`);
    }
    await part.locator(".turn-pick button").nth(1).click();
    need(await part.locator(".turn-card.is-now .turn-to").isVisible(), "In gewone taal laat de gewone woorden niet zien");
    await page.locator("[data-road]").first().scrollIntoViewIfNeeded();
    await page.locator("[data-road].is-in").first().waitFor();
  },
  "/afvalkalender": async (page, need) => {
    const today = await page.locator("[data-calendar]").getAttribute("data-today");
    const filled = () => page.locator(".month:visible td[data-day]").evaluateAll((all, today) => all.filter((day) => day.dataset.day > today).flatMap((day) => [...day.querySelectorAll(".bin")].map((bin) => `${day.dataset.day} ${bin.getAttribute("aria-label")}`)), today);
    // Het voorbeeld rekent PHP uit. Met hetzelfde ritme in het adres rekent de browser: dan horen dezelfde dagen vol te zijn.
    const example = await filled(), rhythms = [["gft", "Gft", "wo"], ["papier", "Papier", "do.4."], ["plastic", "Plastic", "ma.2."], ["restafval", "Restafval", "wo.4."]];
    const same = rhythms.flatMap(([kind, name, code]) => { const first = example.find((one) => one.endsWith(name)); return first ? [[kind, code.endsWith(".") ? code + first.slice(0, 10).replaceAll("-", "") : code]] : []; });
    await page.goto(`${page.url()}#${new URLSearchParams(same)}`);
    await page.reload();
    need((await filled()).join() === example.join(), `de browser rekent anders dan PHP: ${await filled()} in plaats van ${example}`);

    const gft = page.locator('[data-kind="gft"]'), file = () => page.locator("[data-ics]").getAttribute("href");
    await gft.locator("[data-clear]").click();
    need(!(await file()).includes("gft="), "Haal weg laat gft staan");
    await gft.locator('[data-day-code="di"]').click();
    await gft.locator('[data-every="2"]').click();
    await gft.locator("[data-which] button").nth(1).click();
    await page.locator('[data-remind="ochtend"]').click();
    need(/gft=di\.2\.\d{8}.*op=ochtend/.test(await file()), `het agendabestand krijgt een ander ritme: ${await file()}`);
    need(page.url().includes("gft=di.2."), "wat je kiest staat niet in het adres");
    const calendar = await page.evaluate(async (href) => (await fetch(href)).text(), await file());
    need(calendar.startsWith("BEGIN:VCALENDAR") && calendar.includes("INTERVAL=2;BYDAY=TU"), "het agendabestand klopt niet");
    const month = await page.locator("[data-month-name]").innerText();
    await page.locator('[data-step="1"]').click();
    need(await page.locator("[data-month-name]").innerText() !== month, "bladeren naar de volgende maand doet niets");
  },
  "/support": async () => {},
};

/** Alles in de breedte, elke knop groot genoeg voor een vinger, en ook met grote letters. */
const measure = async (touch) => {
  const said = [], root = document.documentElement, tick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const wide = (letters) => {
    if (root.scrollWidth <= root.clientWidth) return;
    const guilty = [...document.querySelectorAll("main *")].find((el) => el.getBoundingClientRect().right > root.clientWidth + 1 && !el.closest("[hidden], svg"));
    said.push(`de pagina is ${root.scrollWidth - root.clientWidth} px te breed${letters}, door <${guilty?.tagName.toLowerCase()} class="${guilty?.className}">`);
  };
  /** Tekst die onder een knop of een kaart uit valt. */
  const cut = (letters) => {
    for (const el of document.querySelectorAll("main button, main .bb-button, main .bb-pill, main .bb-field")) {
      if (el.offsetWidth && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2) said.push(`"${el.textContent.trim().slice(0, 30)}" past niet${letters}`);
    }
  };
  wide(""); cut("");
  root.style.fontSize = "200%";
  await tick();
  wide(" met grote letters"); cut(" met grote letters");
  root.style.fontSize = "";
  await tick();
  if (touch) for (const el of document.querySelectorAll("main a, main button, main summary, main input")) {
    // Wat in een dichte <details> zit, heeft wel een maat maar is er niet.
    if (!el.offsetWidth || !el.checkVisibility({ visibilityProperty: true }) || el.matches("p a, li > a.bb-link, .skip") || el.disabled) continue;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    // Bij een regel in een lijst is de hele regel de link, niet alleen de titel.
    const { left, top, width, height } = (el.matches(".bb-item-title, .bb-line-label") && el.closest(".bb-item, .bb-line") || el).getBoundingClientRect(), x = left + width / 2, y = top + height / 2;
    const missed = [[0, -21], [0, 21], [-18, 0], [18, 0]].filter(([dx, dy]) => {
      const hit = document.elementFromPoint(x + dx, y + dy);
      return !el.contains(hit) && !(hit && el.labels && [...el.labels].some((label) => label.contains(hit)));
    });
    if (missed.length) said.push(`"${el.textContent.trim().slice(0, 40) || el.id}" is ${Math.round(width)} bij ${Math.round(height)}: te klein om te raken`);
  }
  scrollTo(0, 0);
  return said;
};

export async function checkPages({ browser, base, openTab, wants, fail }) {
  const jobs = Object.keys(PAGES).filter(wants).flatMap((path) => [...SCREENS.map((screen) => [path, screen]), [path, "zonder JavaScript"], [path, "zonder beweging"]]);
  const one = async ([path, screen]) => {
    const special = typeof screen === "string", { width, height, colorScheme } = special ? { width: 390, height: 844, colorScheme: "light" } : screen;
    const touch = width < 1000;
    const context = await browser.newContext({ viewport: { width, height }, colorScheme, isMobile: touch, hasTouch: touch, javaScriptEnabled: screen !== "zonder JavaScript", reducedMotion: screen === "zonder beweging" ? "reduce" : "no-preference" });
    const { page, errors } = await openTab(context), said = [];
    page.setDefaultTimeout(6000);
    await pretend(page, MAIL_OPEN);
    const need = (ok, text) => { if (!ok) said.push(text); };
    try {
      await page.goto(base + path, { waitUntil: "load" });
      if (screen === "zonder JavaScript") {
        // Zonder script is er niets te kiezen, maar alle tekst staat er: niets blijft wachten op een script.
        const lost = await page.locator("main [data-rise], main h2, main summary").evaluateAll((all) => all.filter((el) => { const style = getComputedStyle(el); return style.visibility === "hidden" || +style.opacity < 1; }).length);
        need(lost === 0, `${lost} stukken blijven onzichtbaar`);
        need(await page.locator("[data-search]:visible").count() === 0, "er staat een zoekveld dat zonder JavaScript niets doet");
      } else if (screen === "zonder beweging") {
        await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
        const moving = await page.evaluate(() => [...new Set(document.getAnimations().filter((one) => one.playState === "running" && (one.effect.getComputedTiming().duration > 60)).map((one) => one.effect.target?.className || one.effect.target?.tagName))].slice(0, 4));
        need(moving.length === 0, `dit beweegt nog: ${moving.join(", ")}`);
        const playing = await page.evaluate(() => [...document.querySelectorAll("video")].filter((video) => !video.paused).length);
        need(playing === 0, `${playing} filmpjes spelen vanzelf`);
      } else {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(500);
        said.push(...await page.evaluate(measure, touch));
        await PAGES[path](page, need);
      }
    } catch (error) {
      said.push(String(error).split("\n").slice(0, 2).join(" "));
    }
    for (const text of [...new Set(said), ...errors.map((error) => `console: ${error}`)]) fail(`${special ? screen : `${width}x${height}${colorScheme === "dark" ? " donker" : ""}`} ${path}: ${text}`);
    await context.close();
  };
  // Drie tegelijk: meer maakt een kleine machine trager, en dan duurt een beweging langer dan de controle wacht.
  await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await one(jobs.shift()); }));
}
