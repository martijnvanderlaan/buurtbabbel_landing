// Bouwstap voor buurtbabbel.app.
//
//   npm run build   maakt assets/stijl/stijl.css uit tools/stijl (kleuren, letters en onderdelen
//                   van de huisstijl), zet de balk, de voet en de iconen in de vaste pagina's en
//                   zet versienummers (?v=<hash>) achter de CSS, JS, data en plaatjes, zodat een
//                   nieuwe versie nooit uit een oude cache komt.
//   npm run check   doet hetzelfde en faalt als er daarna iets anders is dan wat er
//                   in git staat (vergeten te bouwen), of als een pagina naar een
//                   bestand verwijst dat niet bestaat.
//
// De uitvoer staat in git: Hostinger serveert de repo zoals hij is, zonder bouwstap.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const check = process.argv.includes("--check");
const POSTHOG = "phc_t4n24ihnpAisjjniwUQ6CgUPYaKo7XC8wq4tEny8yikF"; // de publieke projectsleutel, dezelfde als in de app
// Wat een pagina doet voordat er iets te zien is. De uitleg blijft in tools/site/begin.js.
const BEGIN = `<script>${readFileSync(join(root, "tools/site/begin.js"), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*/g, "\n").trim()}</script>`;

const pages = [
  "index.html",
  "app.html",
  "activiteiten.php",
  "bekendmakingen.html",
  "buurtnieuws.html",
  "afvalkalender.php",
  "bezwaar-maken.html",
  "wat-betekent.html",
  "organisatoren.html",
  "buurtapp.html",
  "over.php",
  "vragen.html",
  "account-verwijderen.html",
  "agenda.html",
  "bronnen.html",
  "crawler.html",
  "kindveiligheid.html",
  "privacy.html",
  "support.html",
  "weekoverzicht.html",
  "weekoverzicht-bevestigen.html",
  "weekoverzicht-instellingen.html",
  "weekoverzicht-afmelden.html",
  "download/index.html",
];
// Welke pagina's de browser alvast mag ophalen als je een link aanwijst. Alleen de tekst komt dan binnen en er loopt niets, dus het telt niet
// als bezoek. De buurtpagina's staan er niet bij: die vragen iets aan de backend. Een gewone pagina krijgt dit onder de voet mee. Een pagina
// uit PHP noemt assets/site/alvast.json in een kop, want daar mag geen ander script in staan. In .htaccess kan die kop niet: Hostinger zet
// er backslashes in, en dan leest Chrome hem niet.
const apart = (page) => /^(weekoverzicht|download)/.test(page);
const AHEAD = JSON.stringify({ prefetch: [{ where: { href_matches: pages.filter((page) => !apart(page)).map((page) => (page === "index.html" ? "/" : `/${page.replace(/\.(html|php)$/, "")}`)) }, eagerness: "moderate" }] });
// Pagina's uit PHP: dezelfde versienummers en dezelfde controle van vaste verwijzingen.
const templates = ["item.php", "kies.php", "places/html.php", "places/delen.php", "in-de-buurt.php", "niet-gevonden.php"];

const before = new Map();
function remember(file) {
  const path = join(root, file);
  if (!before.has(file)) before.set(file, existsSync(path) ? readFileSync(path, "utf8") : null);
}
function write(file, text) {
  remember(file);
  writeFileSync(join(root, file), text);
}
const hash = (content) => createHash("sha256").update(content).digest("hex").slice(0, 10);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 1. De huisstijl: kleuren, letters en maten uit tokens.json, daarna de onderdelen en de vaste delen van een pagina.
{
  const tokens = JSON.parse(readFileSync(join(root, "tools/stijl/tokens.json"), "utf8"));
  const values = (list, theme) => list.map((t) => `--${t.name}:${typeof t.value === "string" ? t.value : t.value[theme]};`).join("");
  const colours = [...tokens.color.tokens, ...tokens.shadow.tokens];
  const other = colours.filter((t) => t.value.dark !== t.value.light);
  const fixed = [...tokens.spacing.tokens, ...tokens.radius.tokens, ...tokens.size.tokens];
  // Zolang onze letter nog onderweg is, staat er een die al op het toestel zit, even breed gemaakt. Dan verspringt er niets als
  // de onze komt. Per letter: de dikte, hoe hij op een toestel heet, de breedte, en hoe hoog en diep de regel is.
  const standIns = [
    ["Figtree", "Roboto", "400 500", ["Roboto", "Roboto-Regular"], 101.1, 94, 24.7],
    ["Figtree", "Roboto", "600 700", ["Roboto Bold", "Roboto-Bold", "Roboto"], 102.9, 92.4, 24.3],
    ["Figtree", "Arial", "400 500", ["Arial", "ArialMT", "Liberation Sans"], 100, 95, 25],
    ["Figtree", "Arial", "600 700", ["Arial Bold", "Arial-BoldMT", "Liberation Sans Bold"], 96.1, 98.9, 26],
    ["Gabarito", "Roboto", "800", ["Roboto Bold", "Roboto-Bold", "Roboto"], 102.7, 91.5, 25.3],
    ["Gabarito", "Arial", "800", ["Arial Bold", "Arial-BoldMT", "Liberation Sans Bold"], 95.5, 98.4, 27.2],
  ];
  const stand = standIns.map(([ours, theirs, weight, names, wide, up, down]) => `@font-face{font-family:"${ours} ${theirs}";font-weight:${weight};src:${names.map((name) => `local("${name}")`).join(",")};size-adjust:${wide}%;ascent-override:${up}%;descent-override:${down}%;line-gap-override:0%}`).join("\n");
  const behind = (value) => value.replace(/"(Figtree|Gabarito)"/, '"$1","$1 Roboto","$1 Arial"');
  const families = Object.entries(tokens.type.families).map(([name, value]) => `--font-${name}:${behind(value)};`).join("");
  // Koppen staan altijd in ExtraBold: de Bold van Gabarito is alleen voor drukwerk en hoeft hier niet mee.
  const faces = tokens.type.fonts.filter((f) => !(f.family === "Gabarito" && f.weight === "700")).map((f) =>
    `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-display:swap;src:url("/assets/${f.file}") format("woff2")}`).join("\n");
  const squeeze = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/ ?([{};,]) ?/g, "$1").replace(/: /g, ":").replace(/;}/g, "}").replace(/}/g, "}\n").trim();
  const css = [
    "/* Gemaakt door npm run build uit tools/stijl. Pas het daar aan, niet hier. */",
    faces,
    stand,
    `:root{${values(colours, "light")}${values(fixed)}${families}}`,
    `@media (prefers-color-scheme:dark){:root{${values(other, "dark")}}}`,
    squeeze(readFileSync(join(root, "tools/stijl/kit.css"), "utf8")),
    squeeze(readFileSync(join(root, "tools/stijl/site.css"), "utf8")),
  ].join("\n") + "\n";
  const file = "assets/stijl/stijl.css";
  remember(file);
  mkdirSync(join(root, "assets/stijl"), { recursive: true });
  if (before.get(file) !== css) writeFileSync(join(root, file), css);
}

// 2. Wat op elke vaste pagina hetzelfde is, staat één keer in places/vast en komt hier tussen <!-- vast:... --> en
//    <!-- /vast:... -->. De pagina's uit PHP lezen dezelfde bestanden zelf (places/html.php).
{
  stamp("places/vast/kop.html", ["assets/stijl/kop.js"]);
  const part = (name) => readFileSync(join(root, `places/vast/${name}.html`), "utf8").trim();
  const wordmark = part("woordmerk");
  const sprite = (names) => `<svg hidden aria-hidden="true">${names.map((name) => {
    const icon = readFileSync(join(root, `tools/stijl/iconen/${name}.svg`), "utf8");
    return `<symbol id="i-${name}" viewBox="0 0 24 24">${icon.match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1].replace(/\s+/g, " ").replace(/ ?\/>/g, "/>").trim()}</symbol>`;
  }).join("")}</svg>`;
  const make = {
    kop: (button, _, path) => part("kop").replace("{{woordmerk}}", wordmark).replace("{{knop}}", button).replaceAll(`href="${path}" data-nav`, `href="${path}" aria-current="page" data-nav`),
    begin: () => BEGIN,
    voet: (extra, text, path) => part("voet").replace(/\n\s*{{extra}}/, extra ? `\n      ${extra}` : "") + (apart(path.slice(1)) || text.startsWith("<?php") ? "" : `\n<script type="speculationrules">${AHEAD}</script>`),
    iconen: (names) => sprite(names.split(/\s+/)),
    // Een foto die zijn vlak vult: de naam uit tools/site/fotos.py, "eerst" als de pagina ermee begint, attributen voor <picture>,
    // en na een | wat je ziet.
    foto: (what) => {
      const [names, alt = ""] = what.split("|").map((part) => part.trim()), [name, ...more] = names.split(/\s+/), first = more.includes("eerst"), own = more.filter((one) => one !== "eerst").map((one) => ` ${one}`).join("");
      const folder = `assets/${name.endsWith("-staand") ? "site" : "home"}/foto`;
      const widths = readdirSync(join(root, folder)).flatMap((file) => file.match(new RegExp(`^${name}-(\\d+)\\.webp$`))?.[1] ?? []).map(Number).sort((a, b) => a - b);
      const at = (width, end = "webp") => `/${folder}/${name}-${width}.${end}`, set = (end) => widths.map((width) => `${at(width, end)} ${width}w`).join(", ");
      const largest = readFileSync(join(root, at(widths.at(-1)))), sizes = name.endsWith("-staand") ? "(min-width: 60rem) 36rem, 100vw" : "(min-width: 72rem) 70rem, 100vw";
      return `<picture${own}>${existsSync(join(root, at(widths[0], "avif"))) ? `<source type="image/avif" srcset="${set("avif")}" sizes="${sizes}">` : ""}<img class="view-photo" src="${at(widths[0])}" srcset="${set("webp")}" sizes="${sizes}" width="${largest.readUInt16LE(26) & 0x3fff}" height="${largest.readUInt16LE(28) & 0x3fff}" alt="${alt}"${first ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></picture>`;
    },
    // Een telefoon die een scherm van de app of een filmpje laat zien (assets/site/toestel.js). In [frames] staat wat erin past:
    // { scherm | film: bestand in assets/app, alt: wat je ziet, name: hoe het heet }. Het eerste is te zien. Licht en donker
    // volgen het toestel, behalve als [thema] iets zegt.
    toestel: (json) => {
      const { frames, kind = "", eager = false, sizes = "(min-width: 60rem) 20rem, 17rem" } = JSON.parse(json);
      const tablet = kind.includes("tablet"), load = (first) => first && eager ? ' fetchpriority="high"' : ' loading="lazy"';
      const still = ({ scherm, alt }, first) => {
        const file = (dark, width) => `/assets/app/scherm/${scherm}${dark}-${width}.webp`;
        const set = (dark) => tablet ? file(dark, 1032) : scherm === "grote-letters" ? file(dark, 804) : `${file(dark, 402)} 402w, ${file(dark, 804)} 804w`;
        const [width, height] = tablet ? [1032, 1376] : [804, 1748], srcset = set("").includes("w,") ? ` srcset="${set("")}" sizes="${sizes}"` : "";
        return `<picture><source srcset="${set("-donker")}"${srcset ? ` sizes="${sizes}"` : ""} media="(prefers-color-scheme: dark)"><img src="${file("", width)}"${srcset} width="${width}" height="${height}" alt="${alt}"${load(first)} decoding="async"></picture>`;
      };
      const poster = ({ film, alt }, first) => {
        const set = (dark) => `srcset="/assets/app/film/${film}${dark}-480.webp 480w, /assets/app/film/${film}${dark}.webp 720w" sizes="${sizes}"`;
        return `<picture><source ${set("-donker")} media="(prefers-color-scheme: dark)"><img src="/assets/app/film/${film}.webp" ${set("")} width="720" height="1566" alt="${alt}"${load(first)} decoding="async"></picture>`;
      };
      const inside = frames.map((frame, i) => `<div class="frame" data-name="${frame.name}"${frame.film ? ` data-film="/assets/app/film/${frame.film}.mp4" data-film-dark="/assets/app/film/${frame.film}-donker.mp4"` : ""}${i ? " hidden" : ""}>${frame.film ? poster(frame, !i) : still(frame, !i)}</div>`);
      return `<figure class="${["device", kind].filter(Boolean).join(" ")}"><div class="device-in">${inside.join("\n")}</div></figure>`;
    },
    // Het lijstje ernaast: icoon, wat je kiest en wat je dan ziet, met | ertussen en één per regel.
    keuzes: (lines) => `<ul class="shots" data-shots>${lines.split("\n").map((line) => line.split("|").map((part) => part.trim())).map(([name, label, meta]) => `
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-${name}"/></svg><span class="bb-line-words"><span class="bb-line-label">${label}</span><span class="bb-meta">${meta}</span></span></div></li>`).join("")}
      </ul>`,
    // Van een lange tekst naar wat er staat (assets/site/omzet.js). In [from] staat wat ertoe doet als [deel: woorden]; [title] en
    // [facts] zeggen hetzelfde in gewone woorden: [deel, waar het over gaat, wat er staat]. In plaats van feiten kan er een korte
    // tekst staan ([short], met dezelfde delen) en waar hij vandaan komt ([meta]). Meer dan één kaart: er is er één te zien.
    omzet: (json) => {
      const { labels, cards } = JSON.parse(json);
      const mark = (text, tag = "mark") => text.replace(/\[(\w+): ([^\]]+)\]/g, `<${tag} data-part="$1">$2</${tag}>`);
      return `<div class="view-app turn" data-turn>
  <ul class="bb-pills turn-pick" aria-label="Kies wat je leest">${labels.map((label, i) => `<li><button class="bb-pill" type="button" aria-pressed="${i === 0}">${label}</button></li>`).join("")}</ul>
  <div class="turn-cards" aria-live="polite">${cards.map(({ from, title, facts, short, meta }, i) => `
    <div class="turn-card${i ? "" : " is-now"}">
      <p class="turn-from">${mark(from)}</p>
      <div class="turn-to">
        <p class="bb-heading"><span data-part="${title[0]}">${title[1]}</span></p>
        ${facts ? `<dl>${facts.map(([part, label, words]) => `<div><dt>${label}</dt><dd><span data-part="${part}">${words}</span></dd></div>`).join("")}</dl>` : `<p class="turn-short">${mark(short, "span")}</p><p class="bb-meta">${mark(meta, "span")}</p>`}
      </div>
    </div>`).join("")}
  </div>
</div>`;
    },
    // De inhoudsopgave van een pagina in kleine schermen: anker, scherm en naam, met | ertussen en één per regel.
    rondleiding: (lines) => `<ul class="tour-list">${lines.split("\n").map((line) => line.split("|").map((part) => part.trim())).map(([id, screen, name]) => `
      <li><a href="#${id}"><span class="tour-shot"><picture><source srcset="/assets/app/scherm/${screen}-donker-240.webp" media="(prefers-color-scheme: dark)"><img src="/assets/app/scherm/${screen}-240.webp" width="240" height="522" alt="" decoding="async"></picture></span>${name}</a></li>`).join("")}
    </ul>`,
    // Zoeken op stad, dorp, wijk of postcode (assets/places/places.js). Zonder script zoekt /in-de-buurt. [tail] zegt waar bij die
    // plek je uitkomt: "#nieuws" is een deel van de buurtpagina, "/delen" de pagina met de poster.
    zoek: (tail) => `<form class="search" action="/in-de-buurt" role="search" data-place-search${tail ? ` data-tail="${tail}"` : ""}>
        <label for="q">Stad, dorp, wijk of postcode</label>
        <div class="bb-field"><svg class="bb-icon" aria-hidden="true"><use href="#i-search"/></svg>
          <input id="q" name="q" type="search" maxlength="60" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" required>
          <button class="bb-button" type="submit">Kijk</button>
        </div>
        <p class="search-status" role="status"></p>
        <ul class="hits bb-list" data-hits hidden></ul>
        <button class="search-near" type="button" data-near hidden><svg class="bb-icon" aria-hidden="true"><use href="#i-map-pin"/></svg>Gebruik mijn locatie</button>
      </form>`,
    // De knoppen naar de winkels. [name] zegt op welke pagina en waar: zo zien we welke knop werkt.
    winkels: (name) => {
      const [page] = name.split("-"), play = encodeURIComponent(`utm_source=website&utm_medium=${page}&utm_campaign=${name}`);
      return `<div class="get" data-ctas>
        <a class="bb-button" data-store="ios" data-cta="${name.slice(page.length + 1)}" href="https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&amp;ct=${name}&amp;mt=8">Download voor iPhone</a>
        <a class="bb-button" data-store="android" data-cta="${name.slice(page.length + 1)}" href="https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&amp;referrer=${play}">Download voor Android</a>
      </div>`;
    },
    // Het laatste deel van een pagina: de app downloaden, met een QR-code op een computer.
    download: (page) => `<section class="part last" id="download" aria-labelledby="download-titel" data-scene="download">
  <div class="wrap">
    <div class="bb-plate last-plate">
      <div>
        <h2 class="bb-section" id="download-titel">Download de app</h2>
        <p class="bb-lead">Gratis, voor iPhone en Android.</p>
        ${make.winkels(`${page}-einde`)}
      </div>
      <a class="last-qr" href="/download?utm_source=website&amp;utm_medium=qr&amp;utm_campaign=${page}-qr" data-cta="einde_qr">
        <img src="/assets/site/qr/${page}.svg" width="136" height="136" alt="" loading="lazy" decoding="async">
        <span>Of scan met je telefoon</span>
      </a>
    </div>
  </div>
</section>`,
    // Alles in de <head> dat op elke pagina hetzelfde is. [path] is het adres, [title] en [text] zijn voor Google en voor een gedeelde link.
    hoofd: (json, _, path) => {
      const { title, text, share = title, image = "/og-image.jpg?v=2", imageAlt = "Weet op tijd wat er speelt in je buurt. Ernaast een telefoon met het scherm Vandaag van BuurtBabbel.", crumb, page } = JSON.parse(json);
      const url = `https://buurtbabbel.app${path}`;
      return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${text}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<meta name="apple-itunes-app" content="app-id=6785822711">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/app-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${share}">
<meta property="og:description" content="${text}">
<meta property="og:image" content="https://buurtbabbel.app${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${imageAlt}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/stijl/stijl.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "BuurtBabbel", item: "https://buurtbabbel.app/" }, { "@type": "ListItem", position: 2, name: crumb, item: url }] })}</script>
<script type="application/json" id="bb-data">${JSON.stringify({ page, posthogKey: POSTHOG })}</script>
${BEGIN}`;
    },
    // Wat er op deze pagina staat: elke kop met een anker, in de volgorde van de tekst.
    inhoud: (_, text) => `<nav class="text-nav" aria-label="Op deze pagina">\n        <ul>${[...text.matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, id, title]) => `\n          <li><a href="#${id}">${title}</a></li>`).join("")}\n        </ul>\n      </nav>`,
  };
  for (const page of pages) {
    const path = join(root, page);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, "utf8");
    const address = page === "index.html" ? "/" : `/${page.replace(/(\/index)?\.(html|php)$/, "")}`;
    const filled = text.replace(/(<!-- vast:(\w+) ?([\s\S]*?) -->)[\s\S]*?(<!-- \/vast:\2 -->)/g, (all, open, name, what, close) => `${open}\n${make[name](what.trim(), text, address)}\n${close}`);
    if (filled !== text) write(page, filled);
  }
  // Een pagina uit PHP vraagt een icoon met bb_icon('naam'). Elk icoon waarvan de naam in zo'n pagina staat, gaat mee.
  const php = templates.map((page) => readFileSync(join(root, page), "utf8")).join("\n");
  const used = readdirSync(join(root, "tools/stijl/iconen")).map((file) => file.replace(".svg", "")).filter((name) => php.includes(`'${name}'`)).sort();
  // Beide stukken leest PHP ook. Alleen het script dat hier staat, mag in zo'n pagina lopen (bb_places_headers in places/html.php).
  for (const [file, text] of [["places/vast/iconen.html", sprite(used)], ["places/vast/begin.html", BEGIN]]) {
    remember(file);
    if (before.get(file) !== `${text}\n`) writeFileSync(join(root, file), `${text}\n`);
  }
}

remember("assets/site/alvast.json");
if (before.get("assets/site/alvast.json") !== `${AHEAD}\n`) write("assets/site/alvast.json", `${AHEAD}\n`);

// 3. QR-codes voor wie op een computer kijkt: ze openen /download op de telefoon. Elke pagina heeft een eigen code, zodat we
//    zien welke werkt. Gemaakt met dezelfde bibliotheek als de deelpagina's, als één pad zonder afronding.
{
  const sandbox = {};
  runInNewContext(readFileSync(join(root, "assets/share/qrcode.min.js"), "utf8") + ";this.qrcode = qrcode;", sandbox);
  const wanted = new Map([["home", "assets/home/qr-download.svg"]]);
  for (const page of [...pages, ...templates]) {
    const path = join(root, page);
    if (existsSync(path)) for (const [file, name] of readFileSync(path, "utf8").matchAll(/assets\/site\/qr\/([a-z-]+)\.svg/g)) wanted.set(name, file);
  }
  for (const [name, file] of wanted) {
    const qr = sandbox.qrcode(0, "M");
    qr.addData(`https://buurtbabbel.app/download?utm_source=website&utm_medium=qr&utm_campaign=${name}-qr`);
    qr.make();
    const n = qr.getModuleCount();
    const quiet = 4;
    let d = "";
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; ) {
        if (!qr.isDark(y, x)) { x++; continue; }
        let run = 1;
        while (x + run < n && qr.isDark(y, x + run)) run++;
        d += `M${x + quiet} ${y + quiet}h${run}v1h-${run}z`;
        x += run;
      }
    }
    const size = n + quiet * 2;
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
      `<rect width="${size}" height="${size}" fill="#fff"/><path fill="#1F1813" d="${d}"/></svg>\n`;
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    if (!existsSync(path) || readFileSync(path, "utf8") !== svg) write(file, svg);
    else remember(file);
  }
}

// 4. Versienummers: eerst wat scripts zelf laden, dan de scripts en de CSS (die de pagina's laden).
function stamp(file, assets) {
  const path = join(root, file);
  if (!existsSync(path)) return;
  let text = readFileSync(path, "utf8");
  for (const asset of assets) {
    const assetPath = join(root, asset);
    if (!existsSync(assetPath)) continue;
    const version = hash(readFileSync(assetPath));
    const pattern = new RegExp(`(/${escape(asset)})(\\?v=[0-9a-z]+)?(?=["'\\s)])`, "g");
    text = text.replace(pattern, `$1?v=${version}`);
  }
  if (text !== readFileSync(path, "utf8")) write(file, text);
}

/** Alle bestanden in assets/ met een van deze uitgangen. De tekeningen van de plekken hebben hieronder een eigen versie. */
const assets = (...ends) => readdirSync(join(root, "assets"), { recursive: true }).map((name) => `assets/${name.replaceAll("\\", "/")}`)
  .filter((name) => ends.some((end) => name.endsWith(end)) && !name.startsWith("assets/places/vorm/")).sort();
const scripts = assets(".js").filter((name) => !name.endsWith(".min.js"));
const files = assets(".json", ".webp", ".avif", ".jpg", ".mp4", ".svg");
// Een script dat een ander script laadt, komt na dat andere: zijn eigen nummer hangt ervan af.
const basis = ["assets/site/site.js", "assets/site/termijn.js", "assets/weekoverzicht/api.js"], shared = ["toestel", "proef", "plek", "omzet", "zoek", "lees", "evenement", "vel", "briefje"].map((name) => `assets/site/${name}.js`);
for (const script of basis) stamp(script, files);
for (const script of shared) stamp(script, [...basis, ...files]);
for (const script of scripts) stamp(script, [...basis, ...shared, ...files]);
for (const page of [...pages, ...templates]) stamp(page, [...assets(".css"), ...scripts, ...files]);

// De tekeningen van de plekken hebben samen één versie: tools/places/maak.mjs maakt ze ook samen.
{
  const folder = join(root, "assets/places/vorm");
  const all = createHash("sha256");
  for (const name of readdirSync(folder).sort()) all.update(name).update(readFileSync(join(folder, name)));
  const file = "places/html.php";
  const text = readFileSync(join(root, file), "utf8");
  const stamped = text.replace(/(const BB_DRAWINGS = ')[^']*(')/, `$1${all.digest("hex").slice(0, 10)}$2`);
  if (stamped !== text) write(file, stamped);
}

// 5. Verwijzingen controleren: elk lokaal bestand waar een pagina naar wijst, moet bestaan.
const routes = {
  "/": "index.html",
  "/in-de-buurt": "in-de-buurt.php",
  "/activiteiten": "activiteiten.php",
  "/over": "over.php",
  "/afvalkalender": "afvalkalender.php",
  "/afvalkalender.ics": "afvalkalender-ics.php",
  "/bezwaar-maken.ics": "bezwaar-maken-ics.php",
  "/download": "download/index.html",
  "/weekoverzicht/bevestigen": "weekoverzicht-bevestigen.html",
  "/weekoverzicht/instellingen": "weekoverzicht-instellingen.html",
  "/weekoverzicht/afmelden": "weekoverzicht-afmelden.html",
};
const dynamic = /^\/(e|n|k)\/|^\/item\.php|^\/\.well-known\//;
const problems = [];
for (const page of [...pages, ...templates]) {
  const path = join(root, page);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  for (const match of html.matchAll(/\s(?:href|src|data-src|poster)=["']([^"'#]+)(?:#[^"']*)?["']/g)) {
    let ref = match[1].trim();
    if (!ref || /^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)) continue;
    if (ref.includes("<?") || page.endsWith(".php") && /[$']/.test(ref)) continue; // rekent PHP uit
    ref = ref.split("?")[0];
    if (dynamic.test(ref)) continue;
    let file = ref.startsWith("/") ? ref : "/" + relative(root, resolve(dirname(path), ref));
    if (routes[file]) file = "/" + routes[file];
    const candidates = [file, file + ".html", join(file, "index.html")];
    const found = candidates.some((c) => {
      const p = join(root, c);
      return existsSync(p) && statSync(p).isFile();
    });
    if (!found) problems.push(`${page}: ${match[1]}`);
  }
}

// 6. Geen CDN's of Google Fonts meer in de pagina's.
for (const page of [...pages, ...templates]) {
  const path = join(root, page);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  for (const banned of ["cdn.tailwindcss.com", "fonts.googleapis.com", "fonts.gstatic.com"]) {
    if (html.includes(banned)) problems.push(`${page}: laadt nog ${banned}`);
  }
}

const changed = [...before].filter(([file, old]) => readFileSync(join(root, file), "utf8") !== old).map(([f]) => f);
if (changed.length) console.log(`bijgewerkt: ${changed.join(", ")}`);
else console.log("alles was al gebouwd");
if (problems.length) {
  console.error("problemen:\n  " + problems.join("\n  "));
  process.exit(1);
}
if (check && changed.length) {
  console.error("de gebouwde bestanden liepen achter: draai npm run build in tools/site en commit de uitvoer");
  process.exit(1);
}
