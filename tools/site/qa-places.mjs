// De buurtpagina's in een echte browser: elke soort pagina, zoeken, delen, meten, en wat er gebeurt als
// de backend stuk is.
//
// qa.mjs roept dit aan. Het start zelf een nagemaakte backend (fake-backend.mjs) en de site erbij, op een
// vaste dag en tijd. Er gaat niets naar buiten. Wat er op een pagina hoort te staan, test test-places.php.

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CODE, CONCERT, OVER, QUIZ, WALK, startBackend } from "./fake-backend.mjs";
import { pretend } from "./qa-weekoverzicht.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const TODAY = "2027-03-03"; // een woensdag
const LIVE = "https://buurtbabbel.app";
const PICK = `/k/${CONCERT}.${WALK}.${QUIZ}`; // drie uitjes om uit te kiezen
const TOUR = `datetime="${TODAY}T15:30"`; // de rondleiding door de molen van vandaag: 's avonds is die voorbij
const PHONES = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
};
const MAIL_OPEN = {
  "GET /email/signup": { open: true, reason: null, nextMailOn: "2030-01-04", atOnce: false },
  [`GET /email/preview/${CODE}`]: { place: CODE, name: "Middelland", town: "Rotterdam", events: 21, notices: 2, news: 1, reachMeters: 3000, worthSending: true, examples: [] },
};

/** De site met de klok op `now`. Twee sites met dezelfde map delen hun bewaarde kopieën. */
async function startSite({ now, api, dir }) {
  const port = await new Promise((free) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => free(port));
    });
  });
  const php = spawn("php", ["-S", `127.0.0.1:${port}`, "-t", root, join(root, "tools/site/router.php")], {
    env: { ...process.env, BB_API_BASE: api, BB_NOW: now, TMPDIR: dir, PHP_CLI_SERVER_WORKERS: "4" },
    stdio: "ignore",
    detached: true, // de werkers van php horen erbij; zo stoppen ze straks samen
  });
  const base = `http://127.0.0.1:${port}`;
  for (let tries = 0; ; tries++) {
    if (await fetch(`${base}/robots.txt`).then((answer) => answer.ok, () => false)) break;
    if (tries > 50) throw new Error("de testserver start niet");
    await new Promise((again) => setTimeout(again, 100));
  }
  return { base, stop: () => process.kill(-php.pid) };
}

/** @param {{ browser: import("playwright-core").Browser, views: object, openTab: Function, audit: Function, fail: Function }} tools */
export async function checkPlaces({ browser, views, openTab, audit, fail }) {
  const dir = mkdtempSync(join(tmpdir(), "buurtbabbel-qa-"));
  const backend = await startBackend({ today: TODAY });
  const sites = [];
  const site = async (now) => sites[sites.push(await startSite({ now, api: backend.base, dir })) - 1].base;
  const check = (label, right) => right || fail(`buurtpagina's: ${label}`);

  try {
    const afternoon = await site(`${TODAY} 15:00`);
    const evening = await site(`${TODAY} 19:00`);
    const days = await site("2027-03-06 11:00");
    await goodAnswers({ base: afternoon, backend, check });

    // Elke soort pagina, licht en donker, op computer en telefoon. Alles wat openklapt staat open.
    const pages = ["/schiedam", "/rotterdam", "/rotterdam/middelland", "/haarlemmermeer/hoofddorp", "/dongen", "/texel", "/in-de-buurt", "/in-de-buurt?q=bergen", "/anderen", PICK, `/k/${OVER}.${"x".repeat(22)}.${CONCERT}`, "/rotterdam/middelland/delen", "/schiedam/poster", "/over", "/roerdalen/poster?formaat=a5&inkt=zuinig", `/e/${CODE}`, `/n/${"B".repeat(22)}`];
    const looks = Object.entries(views).flatMap(([name, options]) => ["light", "dark"].map((colorScheme) => [name, { ...options, colorScheme, reducedMotion: "reduce" }]));
    const lookAt = (base, paths) => Promise.all(looks.map(async ([name, options]) => {
      const context = await browser.newContext(options);
      for (const path of paths) await look(context, `${name} ${options.colorScheme === "dark" ? "donker" : "licht"} ${path}`, base + path, { openTab, audit, fail });
      await context.close();
    }));
    await lookAt(afternoon, pages);

    for (const part of [searching, softly, nearby, withoutScript, inTheNews, inTheApp, sharing, choosing, poster, ourSites, measuring, mail]) {
      await part({ browser, base: afternoon, check }).catch((error) => fail(`buurtpagina's, ${part.name}: ${String(error).split("\n")[0]}`));
    }

    backend.broken = true;
    await badAnswers({ evening, days, check });
    await comesBack({ browser, base: evening, backend, dir, check }).catch((error) => fail(`buurtpagina's, comesBack: ${String(error).split("\n")[0]}`));
    await lookAt(evening, ["/schiedam", "/zwolle"]);
  } finally {
    sites.forEach((one) => one.stop());
    backend.stop();
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Leest het antwoord ook uit, zoals een bezoeker doet: Node valt om als de testserver ophangt terwijl niemand leest. */
async function get(url, options) {
  const answer = await fetch(url, { redirect: "manual", ...options });
  await answer.clone().arrayBuffer();
  return answer;
}

async function goodAnswers({ base, backend, check }) {
  // Twintig bezoekers tegelijk op een pagina die we nog niet hebben: één vraag aan de backend.
  const crowd = await Promise.all(Array.from({ length: 20 }, () => get(`${base}/schiedam`).then((answer) => answer.status)));
  check(`twintig bezoekers tegelijk gaven ${[...new Set(crowd)]}`, crowd.every((status) => status === 200));
  check(`de backend kreeg ${backend.asked.length} vragen voor één pagina`, backend.asked.length === 1);

  const open = await get(`${base}/schiedam?via=poster`);
  const page = await open.text();
  check("'s middags staat de rondleiding van vandaag erop", page.includes(TOUR));
  check("een open pagina mag in Google", !open.headers.has("x-robots-tag") && page.includes('content="index, follow'));
  check("het vaste adres heeft geen via", page.includes(`<link rel="canonical" href="${LIVE}/schiedam">`));
  check("de pagina zet een cookie", !open.headers.has("set-cookie"));
  check(`bewaren in de browser: ${open.headers.get("cache-control")}`, open.headers.get("cache-control") === "public, max-age=300");
  const closed = await get(`${base}/dongen`);
  check("een dichte pagina blijft uit Google", closed.headers.get("x-robots-tag") === "noindex");

  for (const [from, to] of [["/Den%20Haag?via=poster", "/den-haag?via=poster"], ["/schiedam/", "/schiedam"], ["/middelland", "/rotterdam/middelland"], ["/schiedam/?via=<b>", "/schiedam"]]) {
    const answer = await get(base + from);
    check(`${from} gaat naar ${answer.headers.get("location")}`, answer.status === 301 && answer.headers.get("location") === to);
  }
  const before = backend.asked.length;
  for (const path of ["/bestaat-niet", "/rotterdam/bestaat-niet", "/wp-login", "/a/b/c", "/x%80y"]) {
    const answer = await get(base + path);
    check(`${path} geeft ${answer.status}`, answer.status === 404);
  }
  check("een verzonnen adres kost de backend geen werk", backend.asked.length === before);
  const unknown = await get(`${base}/vlaardingen`);
  check(`kent de backend een plek niet, dan is het ${unknown.status}`, unknown.status === 404);

  const map = await (await get(`${base}/sitemap.xml`)).text();
  check("de sitemap heeft de open plek en het overzicht", map.includes(`<loc>${LIVE}/schiedam</loc>`) && map.includes(`<loc>${LIVE}/in-de-buurt</loc>`));
  check("de sitemap heeft geen dichte plek", !map.includes("/rotterdam") && !map.includes("/texel"));
  const shared = await (await get(`${base}/e/${CODE}`)).text();
  check("de deelpagina wijst naar de buurtpagina", shared.includes('href="/rotterdam/middelland"'));
  const fromMail = await (await get(`${base}/e/${CODE}?via=mail`)).text();
  check("de deelpagina noemt de mail, behalve bij wie daaruit komt", shared.includes("Liever één mail per week?") && !fromMail.includes("Liever één mail per week?"));

  const pick = await get(`${base}${PICK}?s=abcdefgh`);
  const choices = await pick.text();
  check(`drie uitjes geven ${pick.status}`, pick.status === 200 && pick.headers.get("x-robots-tag") === "noindex");
  check("het voorbeeld in de chat noemt de drie", /og:description" content="1\. Nieuwjaarsconcert 2\. Wandeling [^"]+ 3\. Pubquiz over de stad"/.test(choices));
  check("het vaste adres heeft geen deel-id", choices.includes(`<link rel="canonical" href="${LIVE}${PICK}">`));
  check("de link eronder gaat naar hun stad, ook als we een van de plekken niet kennen", choices.includes('data-cta="place_page" href="/rotterdam">'));
  const single = await get(`${base}/k/${CONCERT}?s=abcdefgh`);
  check(`één uitje gaat naar ${single.headers.get("location")}`, single.status === 302 && single.headers.get("location") === `/e/${CONCERT}?s=abcdefgh`);
  for (const path of ["/k/x.y", `/k/${"x".repeat(22)}.${"y".repeat(22)}`]) {
    const none = await get(base + path);
    check(`${path} geeft ${none.status}`, none.status === 404 && (await none.text()).includes("Deze uitjes staan er niet meer"));
  }
}

async function badAnswers({ evening, days, check }) {
  const old = await get(`${evening}/schiedam`);
  const page = await old.text();
  check(`met een bewaarde lijst blijft de pagina er (${old.status})`, old.status === 200 && page.includes("Deze lijst is van vandaag om 14:40."));
  check("ook een bewaarde lijst volgt de klok", page.includes("Vanavond in Schiedam") && !page.includes(TOUR));
  check("een storing haalt de pagina niet uit Google", !old.headers.has("x-robots-tag"));
  const none = await get(`${evening}/zwolle`);
  check(`zonder bewaarde lijst is het ${none.status}`, none.status === 503 && none.headers.get("retry-after") === "120" && !none.headers.has("x-robots-tag"));
  check("de sitemap blijft bij een storing", (await get(`${evening}/sitemap.xml`)).status === 200);
  check("het overzicht blijft bij een storing", (await get(`${evening}/in-de-buurt`)).status === 200);
  const pick = await get(`${evening}/k/${QUIZ}.${"z".repeat(22)}`);
  const choices = await pick.text();
  check(`een uitje dat we kennen, blijft er bij een storing (${pick.status})`, pick.status === 200 && choices.includes("Pubquiz over de stad") && choices.includes("Dit uitje kunnen we nu niet laden"));
  const lost = await get(`${evening}/k/${"y".repeat(22)}.${"z".repeat(22)}`);
  check(`kennen we er geen, dan is het ${lost.status}`, lost.status === 200 && lost.headers.get("cache-control") === "no-store" && (await lost.text()).includes("Even geen verbinding"));
  const tooOld = await get(`${days}/schiedam`);
  check(`een lijst van drie dagen oud is ${tooOld.status}`, tooOld.status === 503);
}

/** "Even geen lijst" maakt plaats voor de pagina zodra de backend weer antwoordt, zonder dat iemand iets doet. */
async function comesBack({ browser, base, backend, dir, check }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const heading = () => page.textContent("h1");
  await page.clock.install();
  await page.goto(`${base}/delft`);
  check("zonder lijst staat er dat hij vanzelf komt", (await page.textContent("[data-again]")).includes("vanzelf"));
  await Promise.all([page.waitForResponse((answer) => answer.status() === 503), page.clock.runFor(10_000)]);
  check(`zolang de backend zwijgt blijft het "Even geen lijst" (${await heading()})`, (await heading()) === "Even geen lijst");

  backend.broken = false;
  rmSync(join(dir, "buurtbabbel-places-1", "backend-pause")); // anders vraagt de site het pas na tien echte seconden
  await Promise.all([page.waitForEvent("load"), page.clock.runFor(10_000)]);
  check(`daarna komt de pagina vanzelf (${await heading()})`, (await heading()).includes("in Delft"));
  backend.broken = true;
  await context.close();
}

async function look(context, label, url, { openTab, audit, fail }) {
  const { page, errors } = await openTab(context);
  await pretend(page, MAIL_OPEN);
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(async () => {
      document.querySelectorAll("details").forEach((fold) => (fold.open = true));
      await document.fonts.ready;
    });
    await audit(page, label);
    // 320 pixels is ook een computer op 400% zoom. En met de tekst twee keer zo groot moet alles nog passen.
    const own = page.viewportSize();
    for (const [width, text] of [[own.width, "100%"], [320, "100%"], [own.width, "200%"]]) {
      await page.setViewportSize({ width, height: own.height });
      const wide = await page.evaluate(async (text) => {
        document.documentElement.style.fontSize = text;
        // De poster meet zich aan zijn vak (cqw), en dat klopt pas een beeld of wat later. Wat dan nog uitsteekt, steekt uit.
        const page = document.documentElement;
        for (let frames = 10; frames > 0 && page.scrollWidth > page.clientWidth; frames--) await new Promise(requestAnimationFrame);
        return page.scrollWidth - page.clientWidth;
      }, text);
      if (wide > 0) fail(`${label}: ${wide} px te breed (scherm ${width} px, tekst ${text})`);
    }
  } catch (error) {
    fail(`${label}: ${String(error).split("\n")[0]}`);
  }
  for (const error of errors.filter((text) => !text.startsWith("Failed to load resource"))) fail(`${label}: console: ${error}`);
  await page.close();
}

/** Een los bezoek in een eigen browservenster. */
async function visit(browser, options, act) {
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.route(/eu\.i\.posthog\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await pretend(page, {});
    return await act(page, context);
  } finally {
    await context.close();
  }
}

async function searching({ browser, base, check }) {
  await visit(browser, {}, async (page) => {
    await page.goto(`${base}/in-de-buurt`);
    await page.getByLabel("Stad, dorp, wijk of postcode").pressSequentially("hoofdd");
    await page.getByRole("link", { name: "Hoofddorp Haarlemmermeer" }).waitFor();
    // De Hoofddorppleinbuurt in Amsterdam begint ook zo. De plaats staat voor de wijk.
    check("de lezer hoort hoeveel er gevonden is", (await page.locator(".search-status").textContent()) === "2 plekken gevonden");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    check("met pijltje omhoog terug in het veld", await page.evaluate(() => document.activeElement.id === "q"));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/haarlemmermeer/hoofddorp");
    await page.goto(`${base}/in-de-buurt`);
    await page.getByLabel("Stad, dorp, wijk of postcode").fill("qqqq");
    await page.getByText("Die plek kennen we niet").waitFor();
  });
  await visit(browser, {}, async (page) => {
    await page.goto(`${base}/in-de-buurt`);
    const field = page.getByLabel("Stad, dorp, wijk of postcode");
    const hits = page.locator("[data-hits] a");
    await field.pressSequentially("3021 ab");
    await page.getByText("Bij postcode 3021:").waitFor();
    check("een postcode geeft de wijk en de stad", (await hits.allTextContents()).join("|") === "Middelland Rotterdam|Rotterdam Zuid-Holland");
    await field.fill("3000");
    await page.getByText("Die postcode kennen we niet").waitFor();
    // Zoals mensen het typen. bb_search doet hetzelfde: meer voorbeelden staan in test-places.php.
    const first = hits.first();
    for (const [typed, answer] of [
      ["kattenbroek", "Kattenbroek wijk in Amersfoort"],
      ["de jordaan", "Jordaan Amsterdam"],
      ["amsterdam noord", "Amsterdam Noord-Holland"],
      ["den haag centrum", "Centrum Den Haag"],
      ["lombok in u", "Lombok Utrecht"],
      ["rivierenbuurt", "Rivierenbuurt Amsterdam"],
    ]) {
      await field.fill(typed);
      await first.filter({ hasText: answer }).waitFor();
    }
    check("een wijk die er in meer steden is, zie je van allemaal", (await hits.allTextContents()).includes("Rivierenbuurt wijk in Groningen"));
    await field.fill("oude pijp");
    await page.getByRole("link", { name: "Oude Pijp buurt in De Pijp, Amsterdam" }).click();
    await page.waitForURL("**/amsterdam/de-pijp");
  });
  await visit(browser, {}, async (page) => {
    await page.goto(`${base}/`);
    await page.getByLabel("Stad, dorp, wijk of postcode").fill("Schiedam");
    await page.getByRole("link", { name: "Schiedam Zuid-Holland" }).click();
    // Op de homepage staat het er meteen (kort.php); "Alles" gaat naar de buurtpagina.
    await page.getByText("Te doen in Schiedam").waitFor();
    check("de homepage laat drie activiteiten zien", (await page.locator("[data-short] a.bb-item-title").count()) === 3);
    await page.locator("[data-short]").getByRole("link", { name: "Alles" }).click();
    await page.waitForURL("**/schiedam");
  });
}

/** Kent Chrome de regel voor de overgang pas na <body>, dan lukt het de ene keer wel en de andere keer niet. Daarom vijf keer. */
async function softly({ browser, base, check }) {
  await visit(browser, {}, async (page) => {
    await page.addInitScript(() => addEventListener("pagereveal", ({ viewTransition }) => {
      globalThis.soft = Boolean(viewTransition);
      requestAnimationFrame(() => { globalThis.first = document.getElementById(location.hash.slice(1))?.getBoundingClientRect().top ?? NaN; });
    }));
    let soft = 0;
    for (let i = 0; i < 5; i++) {
      await page.goto(`${base}/in-de-buurt`);
      await page.locator('main a[href="/schiedam"]').first().click();
      await page.waitForURL("**/schiedam");
      await page.waitForFunction(() => globalThis.soft !== undefined);
      soft += await page.evaluate(() => globalThis.soft);
    }
    check(`naar een buurtpagina loopt de overgang ${soft} van de 5 keer`, soft === 5);
    await page.goto(`${base}/rotterdam#nieuws`);
    await page.waitForFunction(() => globalThis.first !== undefined);
    const first = await page.evaluate(() => globalThis.first);
    check(`het eerste beeld staat al bij het deel waar de link naar wijst (${Math.round(first)} px)`, first > 0 && first < 400);
  });
}

async function nearby({ browser, base, check }) {
  const near = (page) => page.getByRole("button", { name: "Gebruik mijn locatie" }).click();
  const here = { geolocation: { latitude: 51.9166, longitude: 4.4566 }, permissions: ["geolocation"] };
  for (const path of ["/in-de-buurt", "/bestaat-niet", "/"]) {
    await visit(browser, here, async (page) => {
      await page.goto(base + path);
      await near(page);
      const first = await page.locator("[data-hits] a").first().textContent();
      check(`dichtbij op ${path}: ${first}`, first === "Middelland Rotterdam");
    });
  }
  await visit(browser, {}, async (page) => {
    await page.goto(`${base}/in-de-buurt`);
    await near(page);
    await page.getByText("We krijgen je locatie niet").waitFor();
  });
}

async function withoutScript({ browser, base, check }) {
  await visit(browser, { javaScriptEnabled: false }, async (page) => {
    await page.goto(`${base}/`);
    await page.getByLabel("Stad, dorp, wijk of postcode").fill("Hoofddorp");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/haarlemmermeer/hoofddorp");
    await page.goto(`${base}/in-de-buurt?q=3021+AB`);
    check("ook zonder script werkt een postcode", (await page.locator("[data-hits] a").first().getAttribute("href")) === "/rotterdam/middelland");
    await page.goto(`${base}/in-de-buurt?q=bergen`);
    check("twee keer Bergen, om uit te kiezen", (await page.locator("[data-hits] a", { hasText: /^Bergen (Limburg|Noord-Holland)$/ }).count()) === 2);

    await page.goto(`${base}/schiedam`);
    const hidden = page.locator('section[aria-labelledby="vandaag"] details a').first();
    check("dicht is dicht", !(await hidden.isVisible()));
    await page.locator('section[aria-labelledby="vandaag"] details summary').first().click();
    check("openklappen werkt zonder script", await hidden.isVisible());
    await page.getByRole("navigation", { name: "Ga naar" }).getByRole("link", { name: "Nieuws" }).click();
    await page.waitForTimeout(700);
    const top = await page.locator("#nieuws").evaluate((heading) => heading.getBoundingClientRect().top);
    check(`de snelkoppeling zet de kop in beeld (${Math.round(top)} px)`, top >= 0 && top < 400);
    check("de grote knop gaat naar de app", (await page.locator("#bb-open").getAttribute("href")).startsWith(`/download?b=${CODE}`));
  });
}

/** De kop uit het nieuws gaat naar de site die hem schreef. Overal elders op de regel tik je op de activiteit. */
async function inTheNews({ browser, base, check }) {
  await visit(browser, { viewport: { width: 375, height: 800 } }, async (page) => {
    const tapped = (part) => part.evaluate((node) => {
      node.scrollIntoView({ block: "center" });
      const { left, top, width, height } = node.getClientRects()[0];
      return document.elementFromPoint(left + width / 2, top + height / 2)?.closest("a")?.host;
    });
    await page.goto(`${base}/schiedam`);
    await page.locator("main details").evaluateAll((folds) => folds.forEach((fold) => { fold.open = true; }));
    const row = page.locator(".bb-item:has(.said)").first();
    const hosts = [];
    for (const part of [".said a", ".said b", ".said time", ".facts", ".bb-item-title"]) hosts.push(await tapped(row.locator(part)));
    check(`de kop gaat naar het nieuws, de rest van de regel naar de activiteit (${hosts.join(", ")})`, hosts.join() === ["streekbode", ...Array(4).fill("sportpark")].map((name) => `${name}.example`).join());

    await page.goto(`${base}/e/${CODE}`);
    check("achter een gedeelde link staat de kop bovenaan", (await page.locator(".shared-words .bb-line").first().textContent()).includes("Jazz op zondag verhuist naar de Grote Kerk"));
    check("een chat bewaart zijn voorbeeld, dus daar staat hij niet in", !(await page.locator('meta[property="og:description"]').getAttribute("content")).includes("verhuist"));
  });
}

async function inTheApp({ browser, base, check }) {
  const buttons = (page) => page.locator("#bb-open, #bb-open-top").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  await visit(browser, { userAgent: PHONES.iphone }, async (page) => {
    await page.goto(`${base}/schiedam`);
    const [top, large] = await buttons(page);
    check(`op een iPhone opent de knop ${large}`, large.startsWith(`https://open.buurtbabbel.app/download?b=${CODE}`) && top === large);
    check("op een iPhone alleen de App Store", !(await page.locator('.store[data-platform="android"]').isVisible()));
  });
  await visit(browser, { userAgent: PHONES.android }, async (page) => {
    await page.goto(`${base}/dongen`);
    const [top, large] = await buttons(page);
    check(`op Android opent de knop ${large}`, large.startsWith("intent://") && large.includes("package=app.buurtbabbel.buurtbabbel") && top === large);
  });
  await visit(browser, {}, async (page) => {
    await page.goto(`${base}/schiedam`);
    await page.locator("#bb-qr svg").waitFor();
    check("op een computer wijst de knop naar de QR-code", (await buttons(page))[0] === "#volg");
  });
}

async function sharing({ browser, base, check }) {
  await visit(browser, { permissions: ["clipboard-read", "clipboard-write"] }, async (page) => {
    await page.goto(`${base}/rotterdam/middelland`);
    await page.getByRole("button", { name: "Deel deze pagina" }).click();
    await page.getByText("Link gekopieerd").waitFor();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    check(`gedeeld wordt ${link}`, link === `${LIVE}/rotterdam/middelland?via=deel`);

    await page.getByRole("link", { name: "Tekst voor de buurtapp en een poster" }).click();
    await page.waitForURL("**/rotterdam/middelland/delen");
    await page.getByRole("button", { name: "Kopieer de tekst" }).first().click();
    await page.getByText("Gekopieerd", { exact: true }).waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    check(`gekopieerd wordt ${JSON.stringify(text)}`, text.startsWith("Hoi buren, hier staat bij elkaar wat er in Middelland speelt") && text.includes(`\n\n${LIVE}/rotterdam/middelland?via=buurtapp\n\n`));
    const whatsapp = new URL(await page.getByRole("link", { name: "Stuur via WhatsApp" }).getAttribute("href"));
    check("WhatsApp krijgt dezelfde tekst", whatsapp.host === "wa.me" && whatsapp.searchParams.get("text") === text);
  });
}

/** Precies één vel op het goede formaat, met alles erop, ook bij de langste namen. */
async function poster({ browser, base, check }) {
  await visit(browser, {}, async (page) => {
    for (const [path, width, height] of [["/schiermonnikoog/poster", 595, 842], ["/zuidplas/nieuwerkerk-aan-den-ijssel/poster?formaat=a5", 420, 595], ["/valkenburg-aan-de-geul/valkenburg/poster?inkt=zuinig", 595, 842]]) {
      await page.goto(base + path);
      await page.locator(".poster-qr svg").waitFor();
      const outside = await page.locator(".poster").evaluateAll((boxes) => boxes.flatMap((box) => {
        const edge = box.getBoundingClientRect();
        return [...box.querySelectorAll("p, li")].filter((part) => {
          const words = document.createRange();
          words.selectNodeContents(part);
          const text = words.getBoundingClientRect();
          return text.left < edge.left || text.right > edge.right || text.bottom > edge.bottom;
        }).map((part) => part.className || part.textContent);
      }));
      check(`${path}: buiten het vel valt ${outside}`, outside.length === 0);
      const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
      const sheets = [...pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map(([, w, h]) => [Math.round(w), Math.round(h)].join(" bij "));
      check(`${path}: uit de printer komt ${sheets}`, sheets.length === 1 && sheets[0] === `${width} bij ${height}`);
    }
    check("de QR-code zegt dat iemand van de poster komt", (await page.locator(".poster-qr").getAttribute("data-qr")) === `${LIVE}/valkenburg-aan-de-geul/valkenburg?via=poster`);
  });
}

/** Meten doet de site alleen op buurtbabbel.app zelf. Daarom doet de testserver zich hier zo voor. */
/** /over: vier activiteiten van vier sites op één dag, los en samen, en welke sites we lezen. */
async function ourSites({ browser, base, check }) {
  await visit(browser, { viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }, async (page) => {
    await page.goto(`${base}/over`);
    const card = page.locator("[data-gather]"), view = page.locator(".lead .view"), high = () => view.evaluate((node) => node.offsetHeight);
    const from = await card.locator(".gather-site").allTextContents(), times = await card.locator("time").allTextContents(), apart = await high();
    check(`de vier komen van ${from}`, from.length === 4 && new Set(from).size === 4);
    check(`samen staan ze niet op tijd: ${times}`, times.join() === [...times].sort().join());
    await card.getByRole("button", { name: "Eén lijst" }).click();
    check("samen staat de dag er niet boven", await card.locator(".gather-day").isVisible() && !await card.locator(".gather-site").first().isVisible());
    check(`de foto wordt ${await high()} hoog in plaats van ${apart}`, Math.abs(await high() - apart) <= 1);
    const names = await page.locator("[data-sites] .is-now .sites-names li").allTextContents();
    check(`Schiedam leest maar ${names.length} sites`, names.length > 10 && names.includes("streekbode.example"));
  });
}

/** Op buurtbabbel.app wordt gemeten en lokaal niet. Zo lijkt het de site zelf, en gaat er toch niets naar buiten. */
async function asIfLive(page, base) {
  const events = [];
  await page.route(`${LIVE}/**`, async (route) => {
    const url = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: base + url.pathname + url.search }) });
  });
  await page.route("https://api.buurtbabbel.app/**", (route) => route.abort());
  await page.route(/eu\.i\.posthog\.com/, (route) => {
    events.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, body: "" });
  });
  return events;
}

async function choosing({ browser, base, check }) {
  await visit(browser, { userAgent: PHONES.iphone }, async (page) => {
    await page.addInitScript(() => { navigator.share = async (what) => { globalThis.shared = what; }; });
    const events = await asIfLive(page, base);
    await page.goto(`${LIVE}${PICK}?s=abcdefgh`);
    check("de drie staan op volgorde", (await page.locator(".choice-card").allInnerTexts()).every((text, i) => text.startsWith(`${i + 1}\n`)));
    await page.getByRole("button", { name: "Deze: Pubquiz over de stad" }).click();
    const { text } = await page.evaluate(() => globalThis.shared);
    check(`terug gaat: ${text}`, text === "Ik kies 3: Pubquiz over de stad, zo 7 mrt 20:00");
    const [view, choice] = events.map((one) => ({ name: one.event, ...one.properties }));
    check("een keuze telt", view?.name === "$pageview" && view.page === "share_choice" && view.share_id === "abcdefgh" && choice?.cta === "choose");
    delete choice.$current_url;
    delete choice.$pathname;
    check("wat iemand koos, meten we niet", events.length === 2 && !/Pubquiz|DDDD|Ik kies|"3"|:3[,}]/.test(JSON.stringify(choice)));
    await page.getByRole("link", { name: "Meer info over Nieuwjaarsconcert" }).click();
    await page.waitForURL(`**/e/${CONCERT}?s=abcdefgh`);
  });
  await visit(browser, { permissions: ["clipboard-read", "clipboard-write"], viewport: { width: 1280, height: 800 } }, async (page) => {
    await page.goto(base + PICK);
    const below = () => page.locator(".choice-else").evaluate((link) => link.getBoundingClientRect().top);
    const before = await below();
    await page.getByRole("button", { name: "Deze: Nieuwjaarsconcert" }).click();
    await page.getByText("Gekopieerd. Plak het in jullie chat.").waitFor();
    check("op een computer staat het op het klembord", (await page.evaluate(() => navigator.clipboard.readText())) === "Ik kies 1: Nieuwjaarsconcert, za 6 mrt 15:00");
    check("er verschuift niets als je kiest", (await below()) === before);
  });
  await visit(browser, {}, async (page) => {
    await page.goto(`${base}/k/${OVER}.${"x".repeat(22)}.${CONCERT}`);
    check("wat er nog is, houdt zijn nummer", /^3\nNieuwjaarsconcert/.test(await page.locator(".choice-card").nth(2).innerText()));
    check("wat voorbij of weg is, valt niet te kiezen", (await page.getByRole("button", { name: /^Deze/ }).count()) === 1);
  });
}

async function measuring({ browser, base, check }) {
  await visit(browser, {}, async (page) => {
    const events = await asIfLive(page, base);
    await page.route(/molen\.example/, (route) => route.fulfill({ status: 200, body: "de organisator" }));
    await page.goto(`${LIVE}/schiedam?via=poster&geheim=1#nieuws`);
    await page.locator("[data-row=vandaag]").first().click();
    await page.waitForURL(/molen\.example/);

    const [view, row] = events.map((one) => ({ name: one.event, ...one.properties }));
    check("een bezoek telt met plek en kanaal", view?.name === "$pageview" && view.place === "schiedam" && view.place_kind === "gemeente" && view.via === "poster");
    check("een regel telt met zijn blok en de site", row?.name === "place_row_opened" && row.block === "vandaag" && row.target_host === "molen.example");
    check("van het adres gaat alleen het pad mee", events.length === 2 && !JSON.stringify(events).includes("geheim"));
    check("er blijft niets op het toestel staan", (await page.context().cookies()).length === 0);
  });
}

async function mail({ browser, base, check }) {
  const block = (path) => visit(browser, {}, async (page) => {
    await page.unroute("http://127.0.0.1:5080/**");
    await pretend(page, MAIL_OPEN);
    await page.goto(base + path);
    await page.getByRole("heading", { name: /^Op vrijdag in je mail/ }).waitFor();
    return page.locator("[data-bb-weekoverzicht]").innerText();
  });
  check("in een wijk weet het aanmeldblok de plek al", !(await block("/rotterdam/middelland")).includes("Je postcode"));
  check("bij een gemeente vraagt het aanmeldblok een postcode", (await block("/schiedam")).includes("Je postcode"));
  await visit(browser, {}, async (page) => {
    await pretend(page, { "GET /email/signup": { open: false, reason: "test", nextMailOn: null, atOnce: false } });
    await page.goto(`${base}/schiedam`);
    await page.waitForTimeout(300);
    check("zolang aanmelden dicht is, staat het blok er niet", !(await page.locator(".mail").isVisible()));
  });
}
