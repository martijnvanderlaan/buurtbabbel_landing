// Maakt de twee lijsten waarmee je ook op je postcode en op de naam van je wijk kunt zoeken.
//
//   node tools/places/zoeken.mjs <map> [kopieën]
//
// <map> is backend/src/BuurtBabbel.Application/Data in de app-repo, net als bij maak.mjs (draai die eerst).
// In [kopieën] blijven de open bestanden staan, zodat een tweede keer niets ophaalt (40 MB). Vraagt unzip.
//
// Schrijft:
//   assets/places/postcodes.json   vier cijfers met de plekken waar die adressen liggen, de meeste eerst
//   assets/places/wijken.json      wijken zonder eigen pagina, met de pagina van hun wijk, plaats of gemeente
//
// Een naam die in veel steden voorkomt ("Oost") helpt niemand en blijft weg. Behalve als er één een eigen pagina heeft:
// wie in Groningen op "Rivierenbuurt" zoekt, moet niet alleen die van Amsterdam zien. Dan staan de grootste vijf erin.
//
// Bron: CBS, CC BY 4.0. Elk jaar in september is er een nieuw bestand: pas dan ADRESSEN, JAAR en GRENZEN aan.

import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const ADRESSEN = "https://download.cbs.nl/postcode/pc6hnr20260801_gwb.zip";
const JAAR = 2026;
// De grenzen van buurten lopen een jaar achter. Een buurt die nieuw is, telt dan mee voor de hele gemeente.
const GRENZEN = "https://service.pdok.nl/cbs/gebiedsindelingen/2025/wfs/v1_0?service=WFS&version=2.0.0&request=GetFeature&typeName=gebiedsindelingen:buurt_gegeneraliseerd";

// Een plek hoort bij een postcode als er meer dan een op de tien adressen ligt.
const MIN_SHARE = 0.1;
const MAX_PLACES = 3;
// Kleiner is meestal een paar straten of een polder, en een naam die overal voorkomt helpt niemand.
const MIN_ADDRESSES = 400;
const MAX_TOWNS_WITH_NAME = 5;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [data, cache = join(tmpdir(), "buurtpaginas-zoeken")] = process.argv.slice(2);
if (!data || !existsSync(join(data, "public-places.tsv"))) {
  console.error("gebruik: node tools/places/zoeken.mjs <map met public-places.tsv> [map voor kopieën]");
  process.exit(1);
}
mkdirSync(cache, { recursive: true });

// ---------------------------------------------------------------- ophalen
async function download(url) {
  const answer = await fetch(url, { headers: { "User-Agent": "buurtpaginas/1" } });
  if (!answer.ok) throw new Error(`${answer.status} van ${url}`);
  return answer;
}

const zip = join(cache, ADRESSEN.split("/").pop());
if (!existsSync(zip)) writeFileSync(zip, Buffer.from(await (await download(ADRESSEN)).arrayBuffer()));
execFileSync("unzip", ["-q", "-o", zip, "-d", cache]);
const csv = (name) =>
  readFileSync(join(cache, name), "utf8")
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .map((line) => line.split(";"));

const bordersFile = join(cache, "buurten.json");
if (!existsSync(bordersFile)) {
  const total = Number(/numberMatched="(\d+)"/.exec(await (await download(`${GRENZEN}&resultType=hits`)).text())[1]);
  const found = [];
  for (let start = 0; start < total; start += 1000) {
    const page = await download(`${GRENZEN}&count=1000&startIndex=${start}&srsName=EPSG:4326&outputFormat=application/json`);
    found.push(...(await page.json()).features.map((f) => [f.properties.statcode, f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates]));
  }
  writeFileSync(bordersFile, JSON.stringify(found));
}
const buurtBorders = new Map(JSON.parse(readFileSync(bordersFile, "utf8")));

// ---------------------------------------------------------------- plekken met een pagina
const rows = (file) =>
  readFileSync(join(data, file), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.replace(/\r$/, "").split("\t"));
const places = rows("public-places.tsv").map(([path, kind, name, , , , , codes]) => ({ path, kind, name, codes: codes.split("+") }));
const byCode = new Map(places.flatMap((place) => place.codes.map((code) => [code, place])));

/** Google's polyline: getallen als letters, elk punt als verschil met het vorige. */
function decode(text) {
  const points = [];
  let [at, latitude, longitude] = [0, 0, 0];
  const next = () => {
    let [result, shift, byte] = [0, 0, 0];
    do {
      byte = text.charCodeAt(at++) - 63;
      result |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (at < text.length) {
    latitude += next();
    longitude += next();
    points.push([longitude / 1e5, latitude / 1e5]);
  }
  return points;
}
const townBorders = rows("public-place-borders.tsv")
  .filter(([code]) => code.startsWith("WP"))
  .map(([code, border]) => ({ place: byCode.get(code), rings: border.split(" ").flatMap((part) => part.split(",").map(decode)) }))
  .map((town) => ({ ...town, box: boxOf(town.rings) }));

function boxOf(rings) {
  const points = rings.flat();
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Waar een lijn van west naar oost de grens snijdt. */
const crossings = (rings, y) =>
  rings
    .flatMap((ring) =>
      ring.flatMap(([ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % ring.length];
        return ay > y === by > y ? [] : [ax + ((y - ay) * (bx - ax)) / (by - ay)];
      }),
    )
    .sort((a, b) => a - b);
const contains = (town, [x, y]) => {
  const [west, south, east, north] = town.box;
  return x >= west && x <= east && y >= south && y <= north && crossings(town.rings, y).filter((at) => at > x).length % 2 === 1;
};
/** Een punt dat zeker in de buurt ligt: het midden van het breedste stuk, op halve hoogte. */
function middleOf(parts) {
  const rings = parts.reduce((largest, part) => (part[0].length > largest[0].length ? part : largest));
  const [, south, , north] = boxOf(rings);
  const y = (south + north) / 2 + 1e-9;
  const at = crossings(rings, y);
  let [x, widest] = [at[0], 0];
  for (let i = 0; i + 1 < at.length; i += 2) if (at[i + 1] - at[i] > widest) [x, widest] = [(at[i] + at[i + 1]) / 2, at[i + 1] - at[i]];
  return [x, y];
}

const placeOfBuurt = new Map();
/** De kleinste plek met een eigen pagina waar een buurt in ligt: wijk, dan plaats, dan gemeente. */
function placeOf(buurt) {
  if (!placeOfBuurt.has(buurt)) {
    const gemeente = byCode.get(`GM${buurt.slice(0, 4)}`);
    if (!gemeente) throw new Error(`geen pagina voor de gemeente van buurt ${buurt}`);
    const border = buurtBorders.get(`BU${buurt}`);
    const middle = border && middleOf(border);
    const town = middle && townBorders.find((t) => t.place.path.startsWith(`${gemeente.path}/`) && contains(t, middle))?.place;
    placeOfBuurt.set(buurt, byCode.get(`BU${buurt}`) ?? town ?? gemeente);
  }
  return placeOfBuurt.get(buurt);
}

// ---------------------------------------------------------------- tellen
const perPostcode = new Map();
const addresses = new Map();
const add = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
for await (const line of createInterface({ input: createReadStream(join(cache, ADRESSEN.split("/").pop().replace(".zip", ".csv"))) })) {
  if (!/^\d{4}[A-Z]{2};/.test(line)) continue;
  const buurt = line.split(";")[2];
  const postcode = line.slice(0, 4);
  if (!perPostcode.has(postcode)) perPostcode.set(postcode, new Map());
  add(perPostcode.get(postcode), buurt);
  add(addresses, buurt);
  add(addresses, buurt.slice(0, 6));
}

const most = (counted) => [...counted].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
const postcodes = [...perPostcode].sort().map(([postcode, buurten]) => {
  const [inside, whole] = [new Map(), new Map()];
  let total = 0;
  for (const [buurt, n] of buurten) {
    const place = placeOf(buurt);
    if (place.kind !== "gemeente") add(inside, place.path, n);
    add(whole, place.path.split("/")[0], n);
    total += n;
  }
  const enough = (counted) => most(counted).filter(([, n]) => n > total * MIN_SHARE);
  return [postcode, [...enough(inside).slice(0, MAX_PLACES), ...enough(whole)].map(([path]) => path)];
});
writeFileSync(join(root, "assets/places/postcodes.json"), `{\n${postcodes.map(([postcode, paths]) => `${JSON.stringify(postcode)}:${JSON.stringify(paths)}`).join(",\n")}\n}\n`);

// ---------------------------------------------------------------- namen van wijken
/** Zoals searchKey in assets/places/places.js. */
const searchKey = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’‘]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bst\b/g, "sint")
    .trim();
const says = "(noord|oost|zuid|west|midden|noordoost|noordwest|zuidoost|zuidwest|[0-9]+|[ivx]+)";
const nothing = new RegExp(
  "\\b(centrum|binnenstad|stadscentrum|dorpskern|kern|buitengebied|verspreide|overige?|water|binnenwater|buitenwater|landelijk|gebied|bosgebied|bedrijven\\w*|industrie\\w*|kantoren\\w*|werk\\w*|glastuinbouw\\w*|recreatie\\w*|sportpark|begraafplaats|omgeving|zone)\\b"
  + `|^((oude|het|de) )?(dorp|stad|stadshart|wijk|buurt|polder|havens?|park)( ${says})?$|^${says}( ${says})*$|^$`,
);
const known = new Set();
/** Wijken met een eigen pagina: de naam, met de steden waar die is. */
const ours = new Map();
for (const [path, name, , , , kind] of JSON.parse(readFileSync(join(root, "assets/places/plekken.json"), "utf8"))) {
  const key = searchKey(name);
  if (kind === "wijk") ours.set(key, [...(ours.get(key) ?? []), path.split("/")[0]]);
  else if (kind !== "deel") known.add(key);
}
const named = new Map();
for (const [code, given] of [...csv(`wijk_${JAAR}.csv`), ...csv(`buurt_${JAAR}.csv`)]) {
  const name = given.trim().replace(/^(Wijk|Buurt) \d+[a-z]? ?[-:]? ?/i, "");
  const key = searchKey(name);
  const size = addresses.get(code) ?? 0;
  if (size < MIN_ADDRESSES || known.has(key)) continue;
  if (ours.has(key) ? ours.get(key).includes(byCode.get(`GM${code.slice(0, 4)}`).path) : nothing.test(key)) continue;
  if (!named.has(key)) named.set(key, new Map());
  // Een wijk en een buurt daarin heten vaak hetzelfde. De wijk staat vooraan en blijft.
  if (!named.get(key).has(code.slice(0, 4))) named.get(key).set(code.slice(0, 4), { name, code, size });
}
/** Waar de meeste adressen van een wijk liggen. */
function placeOfDistrict(code) {
  if (code.length === 8) return placeOf(code);
  const counted = new Map();
  for (const [buurt, n] of addresses) if (buurt.length === 8 && buurt.startsWith(code)) add(counted, placeOf(buurt), n);
  const [[place, n]] = most(counted);
  // Een deel van de stad met meerdere wijken: dan de hele stad.
  return n * 2 > addresses.get(code) ? place : byCode.get(`GM${code.slice(0, 4)}`);
}
const districts = [...named]
  .filter(([key, towns]) => towns.size <= MAX_TOWNS_WITH_NAME || ours.has(key))
  .flatMap(([, towns]) => [...towns.values()].sort((a, b) => b.size - a.size).slice(0, MAX_TOWNS_WITH_NAME))
  .sort((a, b) => b.size - a.size || (a.name < b.name ? -1 : 1))
  // "Gerard Doubuurt" hoort bij De Pijp, en is dus geen wijk maar een buurt daarin.
  .map(({ name, code }) => [placeOfDistrict(code), name])
  .map(([place, name]) => [place.path, name, ...(place.kind === "wijk" ? ["buurt"] : [])]);
writeFileSync(join(root, "assets/places/wijken.json"), `[\n${districts.map((row) => JSON.stringify(row)).join(",\n")}\n]\n`);

console.log(`${postcodes.length} postcodes, ${districts.length} wijken zonder eigen pagina`);
