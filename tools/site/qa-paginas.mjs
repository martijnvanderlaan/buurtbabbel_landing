// De grote pagina's onder je duim en je muis: past alles, ook met letters op 200%, doet elk onderdeel het, en staat alles er ook
// zonder JavaScript en zonder beweging? qa.mjs roept dit aan. Eén pagina nakijken: PAGES=/app node qa.mjs
//
// Een nieuwe pagina: zet haar in PAGES, en als er iets te tikken valt met een functie die dat naloopt.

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
    if (!el.offsetWidth || el.matches("p a, li > a.bb-link, .skip") || el.disabled || getComputedStyle(el).visibility === "hidden") continue;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const { left, top, width, height } = el.getBoundingClientRect(), x = left + width / 2, y = top + height / 2;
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
