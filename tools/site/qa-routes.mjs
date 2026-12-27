// Elk soort adres van de site: komt het op de juiste pagina, met de juiste koppen?
//
//   BASE_URL=http://127.0.0.1:8124 node qa-routes.mjs     .htaccess op een echte Apache (apache.sh)
//   BASE_URL=https://buurtbabbel.app node qa-routes.mjs   de site zelf, na het live zetten
//
// Leest alleen. Op de site zelf telt een bezoek van dit script niet mee: het draait geen JavaScript.

import { request } from "node:http";

const base = (process.env.BASE_URL || "http://127.0.0.1:8124").replace(/\/$/, "");
const live = base.startsWith("https:");
const SITE = "https://buurtbabbel.app";
const CODE = "A".repeat(22);
const unknown = { status: 404, body: "Deze pagina kennen we niet" };
const closed = { status: live ? [301, 403, 404] : [403, 404] }; // LiteSpeed zet eerst een / achter een map
const to = (location, status = 301) => ({ status, location });

const routes = [
  ["/", { body: "Kijk wat er bij jou te doen is", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/index.html", to("/")],
  ["/privacy", { body: "Privacy", header: ["permissions-policy", "geolocation=()"] }],
  ["/privacy.html", to("/privacy")],
  ["/bronnen", { body: "Bronnen" }],
  ["/app", { body: "Dit zit erin" }],
  ["/app/", { body: "Dit zit erin" }],
  ["/app.html", to("/app")],
  ["/vragen", { body: "Is het echt gratis?" }],
  ["/vragen", { body: '<script type="speculationrules">' }],
  ["/over", { header: ["speculation-rules", '"/assets/site/alvast.json'] }], // met de aanhalingstekens en zonder backslash, anders leest Chrome hem niet
  ["/assets/site/alvast.json", { body: '"/activiteiten"', header: ["content-type", "application/speculationrules+json"] }], // anders doet Chrome er niets mee
  ["/activiteiten", { body: "Waar heb je zin in?", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/activiteiten/", { header: ["content-security-policy", "default-src 'none'"] }],
  ["/bekendmakingen", { body: "Waar gaan bekendmakingen over?", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/buurtnieuws", { body: "Waar het nieuws vandaan komt", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/bezwaar-maken", { body: "Welke redenen tellen?" }],
  ["/wat-betekent", { body: "Zoek een woord op" }],
  ["/organisatoren", { body: "Zo komt hij erin", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/buurtapp", { body: "Welke buurtapp past bij jou?", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/over", { body: "Wie maakt BuurtBabbel?", header: ["content-security-policy", "default-src 'none'"] }],
  ["/bezwaar-maken.ics", to("/bezwaar-maken", 302)],
  ["/bezwaar-maken.ics?tot=2027-02-08&wat=besluit", { body: "DTSTART;VALUE=DATE:20270208", header: ["content-type", "text/calendar"] }],
  ["/afvalkalender", { body: "Maak je eigen afvalkalender", header: ["content-security-policy", "default-src 'none'"] }],
  ["/afvalkalender.ics", to("/afvalkalender", 302)], // zonder ophaaldagen is er niets om in je agenda te zetten
  ["/afvalkalender.ics?gft=wo&papier=do.m1", { body: "RRULE:FREQ=WEEKLY", header: ["content-type", "text/calendar"] }],
  ["/proef/", { body: "flutter_bootstrap.js", header: ["x-robots-tag", "noindex"] }], // de app zelf, om te proberen
  ["/proef/", { header: ["x-frame-options", "SAMEORIGIN"] }],
  ["/adverteren", to("/", 302)], // bestaat niet meer
  ["/adverteren/", to("/", 302)],
  ["/adverteren.html", to("/", 302)],
  ["/download/", { header: ["content-type", "text/html"] }],
  ["/weekoverzicht", { header: ["content-security-policy", "default-src 'none'"] }],
  ["/weekoverzicht/afmelden", { header: ["referrer-policy", "no-referrer"] }],

  ["/in-de-buurt", { body: "Alle gemeenten", header: ["permissions-policy", "geolocation=(self)"] }],
  ["/in-de-buurt?q=hoofddorp", to("/haarlemmermeer/hoofddorp", 302)],
  ["/schiedam", { body: "in Schiedam", header: ["content-security-policy", "default-src 'none'"] }],
  ["/rotterdam/middelland", { body: "in Middelland" }],
  ["/rotterdam/middelland/delen", { body: "In de buurtapp", header: ["x-robots-tag", "noindex"] }],
  ["/schiedam/poster?formaat=a5", { body: "poster-a5", header: ["x-robots-tag", "noindex"] }],
  ["/kort.php?plek=schiedam", { body: "Te doen in Schiedam", header: ["x-robots-tag", "noindex"] }], // het lijstje op de homepage
  ["/kort.php?plek=schiedam&soort=gratis", { body: 'href="/schiedam#gratis"' }], // op /activiteiten: Alles gaat naar het blok op de buurtpagina
  ["/kort.php?plek=bestaat-niet", { status: 404 }],
  ["/schiedam/", to("/schiedam")],
  ["/Den%20Haag?via=poster", to("/den-haag?via=poster")],
  ["/s%C3%BAdwest-frysl%C3%A2n", to("/sudwest-fryslan")],
  ["/middelland", to("/rotterdam/middelland")],
  ["/middelland/poster", to("/rotterdam/middelland/poster")],
  ["/sitemap.xml", { body: `<loc>${SITE}/bronnen</loc>`, header: ["content-type", "application/xml"] }],
  ["/robots.txt", { body: `Sitemap: ${SITE}/sitemap.xml` }],
  ["/574460670dfac5eaae266d522d46b589.txt", { body: "574460670dfac5eaae266d522d46b589", header: ["content-type", "text/plain"] }], // IndexNow

  ["/bestaat-niet", unknown],
  ["/privacy/x", unknown],
  ["/a/b/c", unknown],
  ["/rotterdam/bestaat-niet/poster", unknown],
  ["/assets/bestaat-niet.png", unknown],

  [`/e/${CODE}`, { status: live ? 404 : 200, body: "BuurtBabbel" }],
  ["/n/te-kort", { status: 404, body: "BuurtBabbel" }],
  ["/e", to("/", 302)],
  [`/k/${CODE}.${"B".repeat(22)}`, { status: live ? 404 : 200, header: ["x-robots-tag", "noindex"], body: live ? "Deze uitjes staan er niet meer" : "Wat gaan we doen?" }],
  [`/k/${CODE}?s=abcdefgh`, to(`/e/${CODE}?s=abcdefgh`, 302)],
  ["/k/te.kort", { status: 404, body: "Deze uitjes staan er niet meer" }],
  ["/k/", to("/", 302)],
  ["/.well-known/assetlinks.json", { header: ["content-type", "application/json"], body: "app.buurtbabbel.buurtbabbel" }],
  ["/.well-known/apple-app-site-association", { header: ["content-type", "application/json"], body: "applinks" }],

  ...["/places/lib.php", "/places/", "/places", "/share/lib.php", "/tools/site/build.mjs", "/vercel.json", "/README.md", "/.gitignore", "/.git/config", "/.github/workflows/site.yml", "/.htaccess"].map((path) => [path, closed]),

  ["/privacy?x=1", to(`${SITE}/privacy?x=1`), "www"],
  ["/schiedam", to(`${SITE}/schiedam`), "www"],
  ["/.well-known/assetlinks.json", { header: ["content-type", "application/json"] }, "www"],
  ["/schiedam", to(`${SITE}/schiedam`), "open"],
  ["/.well-known/apple-app-site-association", { header: ["content-type", "application/json"] }, "open"],
  [`/e/${CODE}`, { header: ["x-robots-tag", "noindex"] }, "open"],
  [`/k/${CODE}.${CODE}`, to(`${SITE}/k/${CODE}.${CODE}`), "open"], // de keuze is altijd op de site zelf
];

/** Lokaal spelen www. en open. mee door hun naam in de Host-kop te zetten; fetch laat dat niet toe. */
function ask(path, host) {
  if (live) {
    return fetch((host ? SITE.replace("//", `//${host}.`) : base) + path, { redirect: "manual" })
      .then(async (answer) => ({ status: answer.status, header: (name) => answer.headers.get(name) ?? "", body: await answer.text() }));
  }
  return new Promise((resolve, reject) => {
    request(base + path, { headers: host ? { Host: `${host}.buurtbabbel.app` } : {} }, (answer) => {
      let body = "";
      answer.setEncoding("utf8").on("data", (part) => (body += part)).on("end", () => resolve({ status: answer.statusCode, header: (name) => String(answer.headers[name] ?? ""), body }));
    }).on("error", reject).end();
  });
}

let wrong = 0;
for (const [path, want, host] of routes) {
  const got = await ask(path, host);
  // De server maakt van een eigen omleiding een volledig adres. Alleen naar een ándere naam telt dat mee.
  const location = host ? got.header("location") : got.header("location").replace(/^https?:\/\/[^/]+/, "");
  const problems = [
    [want.status ?? 200].flat().includes(got.status) ? null : `geeft ${got.status}`,
    want.location === undefined || location === want.location ? null : `gaat naar "${location}"`,
    want.header === undefined || got.header(want.header[0]).includes(want.header[1]) ? null : `heeft ${want.header[0]}: "${got.header(want.header[0])}"`,
    want.body === undefined || got.body.includes(want.body) ? null : `mist "${want.body}"`,
  ].filter(Boolean);
  if (problems.length > 0) {
    wrong++;
    console.log(`✗ ${host ? `${host}.` : ""}${path} ${problems.join(", ")}`);
  }
}
console.log(wrong === 0 ? `${routes.length} adressen kloppen` : `${wrong} van de ${routes.length} adressen kloppen niet`);
process.exit(wrong === 0 ? 0 : 1);
