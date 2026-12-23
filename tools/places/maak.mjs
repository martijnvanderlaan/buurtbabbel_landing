// Maakt de lijst van plekken voor de buurtpagina's: 767 gemeenten, plaatsen en wijken.
//
//   node tools/places/maak.mjs <map>     <map> is backend/src/BuurtBabbel.Application/Data in de app-repo
//
// Schrijft:
//   places/catalogus.php         elk adres met naam, hoe je het zegt en waar het ligt
//   places/dorpen.php            dorpen zonder eigen pagina, met de gemeente waar ze bij horen
//   assets/places/vorm/          een tekening van elke plek tussen zijn buren (CBS, Kadaster, CC BY 4.0, vereenvoudigd)
//   assets/places/plekken.json   plekken en dorpen samen, voor het zoekveld in de browser
//
// De backend beslist welke plekken er zijn. Draai dit dus opnieuw als public-places.tsv daar verandert
// (elk jaar in januari), en lees de diff: een adres dat verdwijnt, moet in places/omleidingen.php.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const data = process.argv[2];
if (!data || !existsSync(join(data, "public-places.tsv"))) {
  console.error("gebruik: node tools/places/maak.mjs <map met public-places.tsv>");
  process.exit(1);
}

const rows = (file) =>
  readFileSync(join(data, file), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.replace(/\r$/, "").split("\t"));

const places = rows("public-places.tsv").map(([path, kind, name, inside, , latitude, longitude, codes]) => ({
  path,
  kind,
  name,
  inside,
  latitude: Number(latitude),
  longitude: Number(longitude),
  codes: codes.split("+"),
}));
const borders = new Map(rows("public-place-borders.tsv"));

// ---------------------------------------------------------------- provincie
// De naam waaronder een gemeente in het register staat, als dat een andere is.
const registered = {
  "den-haag": "'s-Gravenhage",
  "den-bosch": "'s-Hertogenbosch",
  nuenen: "Nuenen, Gerwen en Nederwetten",
  "bergen-nh": "Bergen (NH)",
  "bergen-limburg": "Bergen (L)",
};
const towns = rows("woonplaatsen.tsv").map(([name, gemeente, province, latitude, longitude]) => ({ name, gemeente, province, latitude: Number(latitude), longitude: Number(longitude) }));
const provinces = new Map(towns.map((town) => [town.gemeente, town.province]));
const plain = (name) => name.replace(/\s*\([^)]*\)$/, "");
/** Hoe een gemeente in het register heet. */
function registerName(place) {
  const name = registered[place.path] ?? place.name;
  if (provinces.has(name)) return name;
  const alike = [...provinces.keys()].filter((gemeente) => plain(gemeente) === plain(name));
  if (alike.length !== 1) throw new Error(`${place.path} staat niet in het register`);
  return alike[0];
}
const gemeentePath = new Map(places.filter((p) => p.kind === "gemeente").map((p) => [registerName(p), p.path]));
// Samengevoegd op 1 januari 2027; het register heeft de oude gemeente nog.
gemeentePath.set("Wijdemeren", "hilversum");

// ---------------------------------------------------------------- vorm
function decode(text) {
  const points = [];
  let at = 0;
  let latitude = 0;
  let longitude = 0;
  const next = () => {
    let result = 0;
    let shift = 0;
    let byte;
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

/** Douglas-Peucker: laat punten weg die minder dan tolerance van de lijn liggen. */
function simplify(points, tolerance) {
  if (points.length < 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop();
    const [ax, ay] = points[from];
    const [bx, by] = points[to];
    const length = Math.hypot(bx - ax, by - ay);
    let farthest = 0;
    let index = 0;
    for (let i = from + 1; i < to; i++) {
      const [x, y] = points[i];
      const distance = length === 0 ? Math.hypot(x - ax, y - ay) : Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / length;
      if (distance > farthest) [farthest, index] = [distance, i];
    }
    if (farthest > tolerance) {
      keep[index] = 1;
      stack.push([from, index], [index, to]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0) / 2);

/** Houdt van een vlak over wat binnen het vierkant van 0 tot size valt (Sutherland-Hodgman). */
function clip(ring, size) {
  const edges = [
    [([x]) => x >= 0, ([ax, ay], [bx, by]) => [0, ay + ((by - ay) * (0 - ax)) / (bx - ax)]],
    [([x]) => x <= size, ([ax, ay], [bx, by]) => [size, ay + ((by - ay) * (size - ax)) / (bx - ax)]],
    [([, y]) => y >= 0, ([ax, ay], [bx, by]) => [ax + ((bx - ax) * (0 - ay)) / (by - ay), 0]],
    [([, y]) => y <= size, ([ax, ay], [bx, by]) => [ax + ((bx - ax) * (size - ay)) / (by - ay), size]],
  ];
  return edges.reduce((points, [inside, cross]) => {
    const kept = [];
    points.forEach((point, i) => {
      const before = points.at(i - 1);
      if (inside(point) !== inside(before)) kept.push(cross(before, point));
      if (inside(point)) kept.push(point);
    });
    return kept;
  }, ring);
}

const partsOf = new Map(
  places.map((place) => [
    place.path,
    place.codes.flatMap((code) => {
      if (!borders.has(code)) throw new Error(`geen grens voor ${code}`);
      return borders.get(code).split(" ").map((part) => part.split(",").map(decode));
    }),
  ]),
);
const boxOf = (path) => {
  const points = partsOf.get(path).flat(2);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
const boxes = new Map(places.map((place) => [place.path, boxOf(place.path)]));

/** De vlakken van een plek als SVG-pad, op een veld van 1000 bij 1000. Snippers vallen weg. */
function pathOf(path, project, tolerance) {
  let d = "";
  for (const ring of partsOf.get(path).flat()) {
    const points = simplify(clip(ring.map(project), 1000), tolerance).map(([x, y]) => [Math.round(x), Math.round(y)]);
    if (points.length < 4 || area(points) < 120) continue;
    let [x, y] = points[0];
    d += `M${x} ${y}l`;
    d += points
      .slice(1)
      .map(([nx, ny]) => {
        const step = `${nx - x} ${ny - y}`;
        [x, y] = [nx, ny];
        return step;
      })
      .join(" ");
    d += "z";
  }
  return d.replace(/ -/g, "-");
}

/**
 * De plek als versiering achter de kop: het eigen vlak helder, de vlakken eromheen zacht. Op een veld
 * van 1000 bij 1000, met de verhouding die klopt op deze breedtegraad.
 */
function drawingOf(place) {
  const [west, south, east, north] = boxes.get(place.path);
  const squeeze = Math.cos((place.latitude * Math.PI) / 180);
  const side = Math.max((east - west) * squeeze, north - south) * 1.75;
  const left = (west + east) / 2 - side / squeeze / 2;
  const top = (south + north) / 2 + side / 2;
  const project = ([x, y]) => [((x - left) * squeeze * 1000) / side, ((top - y) * 1000) / side];
  // Een wijk ligt tussen de andere wijken, een plaats of gemeente tussen de gemeenten.
  const kind = place.kind === "wijk" ? "wijk" : "gemeente";
  const around = places.filter((other) => {
    const [w, s, e, n] = boxes.get(other.path);
    return other.kind === kind && other.path !== place.path && e > left && w < left + side / squeeze && n > top - side && s < top;
  });
  // De grenslijn heeft de kleur van de kop: met de doorzichtigheid uit places.css erover is dat een open voeg.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="#fff" fill-rule="evenodd" stroke="#0b7670" stroke-width="9" stroke-linejoin="round"><style>@media (prefers-color-scheme:dark){svg{stroke:#04524e}}</style><path fill-opacity=".42" d="${around.map((other) => pathOf(other.path, project, 5)).join("")}"/><path d="${pathOf(place.path, project, 3)}"/></svg>\n`;
}

// ---------------------------------------------------------------- schrijven
const php = (value) => (typeof value === "number" ? String(value) : `'${value.replace(/[\\']/g, "\\$&")}'`);
const note = "// Gemaakt door tools/places/maak.mjs. Niet met de hand aanpassen.\n";

const gemeenten = new Map([...gemeentePath].filter(([name]) => name !== "Wijdemeren").map(([name, path]) => [path, provinces.get(name)]));
const catalogue = places.map((p) => {
  const above = p.kind === "gemeente" ? gemeenten.get(p.path) : gemeenten.get(p.path.split("/")[0]);
  return `  ${php(p.path)} => [${[p.kind, p.name, p.inside, above, p.latitude, p.longitude].map(php).join(", ")}],`;
});
writeFileSync(join(root, "places/catalogus.php"), `<?php\n\n${note}// adres => [soort, naam, zoals je zegt dat je er bent, provincie, breedte, lengte]\nreturn [\n${catalogue.join("\n")}\n];\n`);

const drawings = join(root, "assets/places/vorm");
rmSync(drawings, { recursive: true, force: true });
mkdirSync(drawings, { recursive: true });
for (const place of places) {
  const file = join(drawings, `${place.path.replace("/", "-")}.svg`);
  if (existsSync(file)) throw new Error(`twee plekken met dezelfde tekening: ${place.path}`);
  writeFileSync(file, drawingOf(place));
}

// Voor de pagina's die niet over één plek gaan: het hele land.
{
  const gemeenteBoxes = places.filter((p) => p.kind === "gemeente").map((p) => boxes.get(p.path));
  const [west, south, east, north] = [0, 1, 2, 3].map((i) => Math[i < 2 ? "min" : "max"](...gemeenteBoxes.map((box) => box[i])));
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const side = Math.max((east - west) * squeeze, north - south);
  const left = (west + east) / 2 - side / squeeze / 2;
  const project = ([x, y]) => [((x - left) * squeeze * 1000) / side, ((north - y) * 1000) / side];
  const d = places.filter((p) => p.kind === "gemeente").map((place) => pathOf(place.path, project, 3)).join("");
  writeFileSync(join(drawings, "nederland.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="#fff" fill-rule="evenodd" stroke="#0b7670" stroke-width="3" stroke-linejoin="round"><style>@media (prefers-color-scheme:dark){svg{stroke:#04524e}}</style><path d="${d}"/></svg>\n`);
}

const names = new Map(places.map((p) => [p.path, p.name]));
const twice = new Set([...gemeenten.keys()].map((path) => names.get(path)).filter((name, i, all) => all.indexOf(name) !== i));
/** "Loo Gld", "Bergen (NH)" en "Pernis Rotterdam" heten gewoon Loo, Bergen en Pernis. */
const bare = (name) => plain(name).replace(/ (Gld|L|Lb|NH|gem \S+|Rotterdam)$/, "");
const spelled = (path, name) => `${path.split("/")[0]} ${name.toLowerCase().replace(/^st\. ?/, "sint ")}`;
const withPage = new Set(places.map((p) => spelled(p.path, p.name)));
const villages = towns
  .map((town) => {
    const path = gemeentePath.get(town.gemeente);
    if (!path) throw new Error(`geen pagina voor de gemeente ${town.gemeente}`);
    return { ...town, name: bare(town.name), path };
  })
  .filter((town) => !withPage.has(spelled(town.path, town.name)));
writeFileSync(
  join(root, "places/dorpen.php"),
  `<?php\n\n${note}// [dorp zonder eigen pagina, adres van de gemeente]. Bron: BAG (Kadaster), via PDOK.\nreturn [\n${villages.map((v) => `  [${php(v.name)}, ${php(v.path)}],`).join("\n")}\n];\n`,
);

const list = [
  ...places.map((p) => [p.path, p.name, p.kind === "gemeente" ? gemeenten.get(p.path) : names.get(p.path.split("/")[0]), p.latitude, p.longitude]),
  ...villages.map((v) => [v.path, v.name, `gemeente ${names.get(v.path)}${twice.has(names.get(v.path)) ? `, ${gemeenten.get(v.path)}` : ""}`, v.latitude, v.longitude]),
];
const round = (degrees) => Math.round(degrees * 1000) / 1000;
writeFileSync(join(root, "assets/places/plekken.json"), `[\n${list.map(([path, name, where, latitude, longitude]) => JSON.stringify([path, name, where, round(latitude), round(longitude)])).join(",\n")}\n]\n`);

console.log(`${places.length} plekken en ${villages.length} dorpen zonder eigen pagina`);
