// Bouwstap voor buurtbabbel.app.
//
//   npm run build   bouwt assets/css/tailwind.css en zet versienummers (?v=<hash>)
//                   achter de CSS, JS, data en plaatjes, zodat een nieuwe versie
//                   nooit uit een oude cache komt.
//   npm run check   doet hetzelfde en faalt als er daarna iets anders is dan wat er
//                   in git staat (vergeten te bouwen), of als een pagina naar een
//                   bestand verwijst dat niet bestaat.
//
// De uitvoer staat in git: Hostinger serveert de repo zoals hij is, zonder bouwstap.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const check = process.argv.includes("--check");

const pages = [
  "index.html",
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
// Pagina's uit PHP: dezelfde versienummers en dezelfde controle van vaste verwijzingen.
const templates = ["item.php", "places/html.php", "places/delen.php", "in-de-buurt.php", "niet-gevonden.php"];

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

// 1. Tailwind voor de losse pagina's.
remember("assets/css/tailwind.css");
execFileSync(
  join(here, "node_modules/.bin/tailwindcss"),
  ["-c", "tailwind.config.cjs", "-i", "src/tailwind.css", "-o", "../../assets/css/tailwind.css", "--minify"],
  { cwd: here, stdio: ["ignore", "ignore", "inherit"] },
);

// 2. QR-code op de homepage voor wie op een computer kijkt: hij opent /download op de telefoon.
//    Gemaakt met dezelfde bibliotheek als de deelpagina's, als één pad zonder afronding.
{
  const sandbox = {};
  runInNewContext(readFileSync(join(root, "assets/share/qrcode.min.js"), "utf8") + ";this.qrcode = qrcode;", sandbox);
  const qr = sandbox.qrcode(0, "M");
  qr.addData("https://buurtbabbel.app/download?utm_source=website&utm_medium=qr&utm_campaign=home-qr");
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
    `<rect width="${size}" height="${size}" fill="#fff"/><path fill="#0C1819" d="${d}"/></svg>\n`;
  const file = "assets/home/qr-download.svg";
  const path = join(root, file);
  if (!existsSync(path) || readFileSync(path, "utf8") !== svg) write(file, svg);
  else remember(file);
}

// 3. Versienummers: eerst wat scripts zelf laden, dan de scripts en de CSS (die de pagina's laden).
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

// De homepage laadt modules die elkaar laden. Van binnen naar buiten dus, en overal hetzelfde nummer:
// met twee nummers voor één bestand zou de browser het twee keer laden, en dan twee keer apart bijhouden.
{
  const street = ["assets/street/street.js", "assets/street/street.json"];
  const modules = ["town", "neighbours", "stops", "gossip", "region", "day", "small", "scenes", "home"].map((name) => `assets/home/${name}.js`);
  for (const module of modules) stamp(module, [...street, ...modules, "assets/home/data/week.json", "assets/places/plekken.json"]);
}
for (const script of ["signup", "links"]) {
  stamp(`assets/weekoverzicht/${script}.js`, ["assets/weekoverzicht/api.js"]);
}
stamp("assets/places/places.js", ["assets/places/plekken.json", "assets/places/postcodes.json", "assets/places/wijken.json"]);
// De schermen en de deelkaart op de homepage en de buren op de losse pagina's: ook een nieuw plaatje krijgt een nieuw adres.
const pictures = ["assets/home/app", "assets/home/img", "assets/street/buren"].flatMap((folder) =>
  readdirSync(join(root, folder)).filter((name) => name.endsWith(".webp")).sort().map((name) => `${folder}/${name}`));
for (const page of [...pages, ...templates]) {
  stamp(page, [
    "assets/css/tailwind.css",
    "assets/home/home.css",
    "assets/home/home.js",
    "assets/street/street.json",
    "assets/places/kit.css",
    "assets/places/places.css",
    "assets/places/places.js",
    "assets/places/search.css",
    "assets/share/share.css",
    "assets/share/share.js",
    "assets/weekoverzicht/api.js",
    "assets/weekoverzicht/form.css",
    "assets/weekoverzicht/page.css",
    "assets/weekoverzicht/signup.js",
    "assets/weekoverzicht/links.js",
    ...pictures,
  ]);
}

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

// 4. Verwijzingen controleren: elk lokaal bestand waar een pagina naar wijst, moet bestaan.
const routes = {
  "/": "index.html",
  "/in-de-buurt": "in-de-buurt.php",
  "/download": "download/index.html",
  "/weekoverzicht/bevestigen": "weekoverzicht-bevestigen.html",
  "/weekoverzicht/instellingen": "weekoverzicht-instellingen.html",
  "/weekoverzicht/afmelden": "weekoverzicht-afmelden.html",
};
const dynamic = /^\/(e|n)\/|^\/item\.php|^\/\.well-known\//;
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

// 5. Geen CDN's of Google Fonts meer in de pagina's.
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
