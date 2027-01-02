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
    need(await page.locator("[data-reach] [data-number]").innerText() === "97", "20 kilometer laat niet meer zien");
    // Een soort uit: weg zijn die activiteiten, en de lijst blijft even hoog. Alles uit: dat staat er. Weer aan: alles is terug.
    const kinds = page.locator("[data-kinds]"), found = kinds.locator('li[aria-hidden="false"]'), all = await found.allInnerTexts();
    const tall = () => kinds.evaluate((node) => Math.round(node.getBoundingClientRect().height)), before = await tall();
    await kinds.locator('[data-switch="muziek"]').click();
    await page.waitForTimeout(700);
    need(await kinds.locator('li[data-kind="muziek"][aria-hidden="false"]').count() === 0, "muziek uit, en het staat er nog");
    need(await kinds.locator("[data-number]").innerText() === "12", "muziek uit, en het aantal klopt niet");
    need(await tall() === before, "een soort uitzetten verschuift wat eronder staat");
    for (const one of await kinds.locator('[aria-checked="true"]').all().then((left) => left.reverse())) await one.click();
    need(await kinds.locator(".kinds-none").isVisible(), "alle soorten uit, en dat staat er niet");
    // Naast de schakelaar tikken, op het woord, telt ook.
    for (const label of await kinds.locator(".kinds-choice .bb-line-label").all()) await label.click();
    await page.waitForTimeout(700);
    need(String(await found.allInnerTexts()) === String(all), "alle soorten weer aan, en de lijst is anders");
    for (const one of await page.locator("[data-pushes] [data-switch]").all()) await one.click();
    await page.waitForTimeout(700);
    need(await page.locator(".push-none").isVisible(), "alle meldingen uit, en dat staat er niet");
    // De app om te proberen start echt. Escape sluit het venster: meteen, en ook als de app het toetsenbord al heeft.
    const box = page.locator("dialog.try[open]");
    for (const typing of [false, true]) {
      // Zolang de telefoon nog teruggaat naar zijn plek, komt een tik niet aan.
      await page.waitForFunction(() => !document.documentElement.classList.contains("is-gliding"));
      await page.locator("[data-proef]").first().click();
      await box.waitFor();
      if (typing) {
        need(await box.locator(".try-screen.is-ready").waitFor({ timeout: 90000 }).then(() => true, () => false), "de app om te proberen start niet");
        await page.evaluate(() => document.querySelector(".try iframe").contentWindow.focus());
      }
      await page.keyboard.press("Escape");
      need(await box.waitFor({ state: "detached", timeout: 5000 }).then(() => true, () => false), `de app om te proberen gaat niet dicht met Escape${typing ? " als je in de app bezig bent" : ""}`);
    }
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
    need(await open.nth(all - 1).waitFor({ timeout: 3000 }).then(() => true, () => false), "wissen brengt niet alles terug");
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
    const free = page.waitForRequest((request) => request.url().includes("&soort=gratis"));
    await page.locator("[data-kind-choice] button").last().click();
    await free;
    await page.locator('picture[data-kind="gratis"]:visible').waitFor();
    need(new URL(page.url()).pathname === "/activiteiten", "een plek kiezen brengt je weg van de pagina");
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
    await page.locator(".road").first().scrollIntoViewIfNeeded();
    await page.locator(".road.is-in").first().waitFor();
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
  "/bezwaar-maken": async (page, need) => {
    await page.clock.setFixedTime(new Date("2027-01-04T10:00:00+01:00"));
    await page.reload();
    const last = page.locator("[data-last]"), card = page.locator(".when");
    await page.fill("#dag", "2026-12-28");
    need(await last.innerText() === "maandag 8 februari", `zes weken na 28 december is ${await last.innerText()}`);
    need(await page.locator("[data-ics]").getAttribute("href") === "/bezwaar-maken.ics?tot=2027-02-08&wat=besluit", "in je agenda komt een andere dag");
    const high = await card.evaluate((node) => node.offsetHeight);
    await card.locator('[data-kind="aanvraag"]').click();
    need(await page.locator("[data-undated]").isVisible() && !await page.locator("#dag").isVisible(), "bij een aanvraag staat nog steeds een laatste dag");
    // Op het smalste scherm staan de twee knoppen onder elkaar, en bij een aanvraag is er maar één.
    need(page.viewportSize().width < 360 || await card.evaluate((node) => node.offsetHeight) === high, "de kaart wordt hoger of lager als je iets anders kiest");
    await card.locator('[data-kind="besluit"]').click();
    await page.fill("#plan", "een dakterras aan de Molenstraat 14");
    await page.fill("#gemeente", "Utrecht");
    await page.locator("[data-why] button").first().click();
    const letter = await page.locator("[data-letter]").innerText();
    need(letter.includes("een dakterras aan de Molenstraat 14") && letter.includes("Utrecht"), "wat je invult, komt niet in de brief");
    await page.locator("[data-copy]").click();
    await page.locator("[data-copy]", { hasText: "Gekopieerd" }).waitFor();
  },
  "/wat-betekent": async (page, need) => {
    const said = page.locator(".mean.is-now");
    await page.locator('.said[href="#ter-inzage"]').click();
    need((await said.innerText()).toLowerCase().includes("ter inzage"), "een woord aantikken legt het niet uit");
    await said.locator(".mean-close").click();
    await page.locator("[data-modes] button").nth(1).click();
    await page.fill("#bericht", "Verleende omgevingsvergunning voor het kappen van drie bomen aan de Stationsweg. Verzonden op 28 december 2027. Belanghebbenden kunnen binnen zes weken bezwaar maken.");
    await page.locator('[data-paste] button[type="submit"]').click();
    await page.locator("[data-result]").waitFor();
    need((await said.innerText()).includes("8 februari"), `het geplakte bericht geeft: ${await said.innerText()}`);
    await page.fill("#zoek", "zienswijze");
    need((await page.locator("[data-found]").innerText()).trim() !== "", "zoeken naar een woord geeft niets");
  },
  "/organisatoren": async (page, need) => {
    const tile = page.locator("[data-tile]"), before = await tile.getAttribute("class"), code = page.locator("[data-code]");
    await page.fill("#hoe-heet", "Kledingruil");
    need(await page.locator("[data-peep] [data-name]").innerText() === "Kledingruil" && await tile.getAttribute("class") !== before, "de naam of het vakje verandert niet mee");
    await page.locator("[data-copy-code]").click();
    need(await page.locator("[data-gaps]").isVisible(), "de code kopiëren kan zonder dag");
    for (const [field, value] of Object.entries({ dag: "2027-06-26", van: "15:00", tot: "22:00", plek: "Speeltuin De Wip", straat: "Molenstraat 14", plaats: "Breda", pagina: "voorbeeld.nl/kledingruil" })) await page.fill(`#${field}`, value);
    const event = JSON.parse((await code.locator(".line").allTextContents()).slice(1, -1).join("\n"));
    need(event.name === "Kledingruil" && event.startDate.startsWith("2027-06-26T15:00") && event.location.address.addressLocality === "Breda", `de code klopt niet: ${JSON.stringify(event)}`);
    await page.locator("[data-on] button").nth(1).click();
    need((await code.innerText()).includes("EventCancelled"), "afgelast staat niet in de code");
    await page.locator("[data-copy-code]").click();
    await page.locator("[data-copy-code]", { hasText: "Gekopieerd" }).waitFor();
  },
  "/buurtapp": async (page, need) => {
    const card = page.locator(".pick"), high = await card.evaluate((node) => node.offsetHeight), wishes = page.locator("#wens option");
    const apps = new Set();
    for (let index = 0; index < await wishes.count(); index++) {
      await page.selectOption("#wens", { index });
      apps.add(await page.locator("[data-picks] > .is-now .bb-heading").innerText());
      need(await card.evaluate((node) => node.offsetHeight) === high, `de kaart verspringt bij wens ${index + 1}`);
    }
    need(apps.size > 4, `elf wensen geven maar ${apps.size} antwoorden`);
    const tabs = page.locator("[data-app-tabs] button:visible");
    if (await tabs.count()) {
      const table = page.locator(".apps"), first = await table.innerText();
      await tabs.last().click();
      need(await table.innerText() !== first, "een andere app kiezen laat dezelfde zien");
    }
    await page.fill("#straat", "molenstraat");
    need((await page.inputValue("#groep")).includes("Molenstraat"), "de straat komt niet in de naam van de groep");
    await page.fill("#link", "https://buurtbabbel.app/buurtapp");
    await page.locator("#wie").focus();
    need(await page.locator(".slip-qr svg").count() === 0, "een link die geen groep is, wordt een QR-code");
    await page.fill("#link", "https://chat.whatsapp.com/FbX3kPq9ZrT2LmN8vYwC1a");
    await page.locator(".slip-qr svg").first().waitFor();
    await page.locator('[data-take="note"]').click();
    await page.locator('[data-take="note"]', { hasText: "Gekopieerd" }).waitFor();
    await page.locator('[data-sheets] button[value="rules"]').click();
    await page.locator("[data-rules]").waitFor();
  },
  // De kaart met vier sites hangt af van de backend. Die loopt qa-places.mjs na, met een nagemaakte.
  "/over": async (page) => {
    for (const button of await page.locator("[data-copy-text]").all()) {
      await button.click();
      await button.filter({ hasText: "Gekopieerd" }).waitFor();
    }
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
  const missed = (el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    // Bij een regel in een lijst is de hele regel de link, niet alleen de titel.
    const { left, top, width, height } = (el.matches(".bb-item-title, .bb-line-label") && el.closest(".bb-item, .bb-line") || el).getBoundingClientRect(), x = left + width / 2, y = top + height / 2;
    const all = [[0, -21], [0, 21], [-18, 0], [18, 0]].every(([dx, dy]) => {
      const hit = document.elementFromPoint(x + dx, y + dy);
      return el.contains(hit) || (hit && el.labels && [...el.labels].some((label) => label.contains(hit)));
    });
    return all ? null : `${Math.round(width)} bij ${Math.round(height)}`;
  };
  /** Wat nog schuift, ligt even over iets anders heen: op /over glijden vier rijen langs elkaar naar één lijst. */
  const still = () => Promise.all(document.getAnimations().filter((one) => one.playState === "running" && one.effect.getComputedTiming().endTime < 2000).map((one) => one.finished.catch(() => {})));
  if (touch) for (const el of document.querySelectorAll("main a, main button, main summary, main input")) {
    // Wat in een dichte <details> zit, heeft wel een maat maar is er niet.
    if (!el.offsetWidth || !el.checkVisibility({ visibilityProperty: true }) || el.matches("p a, li > a.bb-link, .skip") || el.disabled) continue;
    let size = missed(el);
    if (size) { await still(); size = missed(el); }
    if (size) said.push(`"${el.textContent.trim().slice(0, 40) || el.id}" is ${size}: te klein om te raken`);
  }
  scrollTo(0, 0);
  return said;
};

export async function checkPages({ browser, base, openTab, wants, fail, safari = false }) {
  const screens = safari ? SCREENS.filter(({ width }) => width === 390 || width === 1280) : SCREENS; // een iPhone en een Mac
  const jobs = Object.keys(PAGES).filter(wants).flatMap((path) => [...screens.map((screen) => [path, screen]), [path, "zonder JavaScript"], [path, "zonder beweging"]]);
  const one = async ([path, screen]) => {
    const special = typeof screen === "string", { width, height, colorScheme } = special ? { width: 390, height: 844, colorScheme: "light" } : screen;
    const touch = width < 1000;
    const context = await browser.newContext({ viewport: { width, height }, colorScheme, isMobile: touch, hasTouch: touch, javaScriptEnabled: screen !== "zonder JavaScript", reducedMotion: screen === "zonder beweging" ? "reduce" : "no-preference" });
    const { page, errors } = await openTab(context), said = [];
    page.setDefaultTimeout(6000);
    const need = (ok, text) => { if (!ok) said.push(text); };
    try {
      await page.goto(base + path, { waitUntil: "load", timeout: 30000 }); // de eerste keer vraagt PHP alles nog op bij de backend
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
      // Bij een wachttijd die voorbij is, staat op de derde regel waarop hij wachtte.
      said.push(String(error).split("\n").slice(0, 3).map((line) => line.trim()).join(" "));
    }
    for (const text of [...new Set(said), ...errors.map((error) => `console: ${error}`)]) fail(`${special ? screen : `${width}x${height}${colorScheme === "dark" ? " donker" : ""}`} ${path}: ${text}`);
    await context.close();
  };
  // Drie tegelijk: meer maakt een kleine machine trager, en dan duurt een beweging langer dan de controle wacht. Op /app start de app
  // om te proberen. Zonder videokaart kost die alles wat zo'n machine heeft, dus /app komt daarna, één scherm tegelijk.
  const heavy = jobs.filter(([path, screen]) => path === "/app" && screen.width), light = jobs.filter((job) => !heavy.includes(job));
  await Promise.all(Array.from({ length: 3 }, async () => { while (light.length) await one(light.shift()); }));
  for (const job of heavy) await one(job);
}
