// Bouwstap voor buurtbabbel.app.
//
//   npm run build   bouwt assets/css/tailwind.css en zet versienummers (?v=<hash>)
//                   achter de CSS, JS en data, zodat een nieuwe versie nooit uit
//                   een oude cache komt.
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

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const check = process.argv.includes("--check");

const pages = [
  "index.html",
  "account-verwijderen.html",
  "adverteren.html",
  "kindveiligheid.html",
  "privacy.html",
  "support.html",
  "download/index.html",
];

const before = new Map();
function remember(file) {
  const path = join(root, file);
  if (!before.has(file)) before.set(file, existsSync(path) ? readFileSync(path, "utf8") : null);
}
function write(file, text) {
  remember(file);
  writeFileSync(join(root, file), text);
}
const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 1. Tailwind voor de losse pagina's.
remember("assets/css/tailwind.css");
execFileSync(
  join(here, "node_modules/.bin/tailwindcss"),
  ["-c", "tailwind.config.cjs", "-i", "src/tailwind.css", "-o", "../../assets/css/tailwind.css", "--minify"],
  { cwd: here, stdio: ["ignore", "ignore", "inherit"] },
);

// 2. Versienummers: eerst de data (die home.js laadt), dan home.js en de CSS (die de pagina's laden).
function stamp(file, assets) {
  const path = join(root, file);
  if (!existsSync(path)) return;
  let text = readFileSync(path, "utf8");
  for (const asset of assets) {
    const assetPath = join(root, asset);
    if (!existsSync(assetPath)) continue;
    const version = hash(readFileSync(assetPath, "utf8"));
    const pattern = new RegExp(`(/${escape(asset)})(\\?v=[0-9a-z]+)?(?=["'\\s)])`, "g");
    text = text.replace(pattern, `$1?v=${version}`);
  }
  if (text !== readFileSync(path, "utf8")) write(file, text);
}

stamp("assets/home/home.js", ["assets/home/data/week.json", "assets/home/data/stad.json"]);
for (const page of pages) {
  stamp(page, ["assets/css/tailwind.css", "assets/home/home.css", "assets/home/home.js"]);
}

// 3. Verwijzingen controleren: elk lokaal bestand waar een pagina naar wijst, moet bestaan.
const routes = { "/": "index.html", "/download": "download/index.html" };
const dynamic = /^\/(e|n)\/|^\/item\.php|^\/\.well-known\//;
const problems = [];
for (const page of pages) {
  const path = join(root, page);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  for (const match of html.matchAll(/\s(?:href|src|data-src|poster)=["']([^"'#]+)(?:#[^"']*)?["']/g)) {
    let ref = match[1].trim();
    if (!ref || /^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)) continue;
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

// 4. Geen CDN's of Google Fonts meer in de pagina's.
for (const page of pages) {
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
