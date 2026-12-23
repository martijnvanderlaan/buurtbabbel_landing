// Zet alle tekeningen in één bestand: street.json, voor de app en voor de site.
//
//   npm run export                                        voor de site (assets/street/street.json)
//   node export.mjs <map van de app>/assets/street/street.json    voor de app
//
// In het bestand hebben kleuren en bewegingen een nummer (de lijsten tokens en params), en zijn paden
// teruggebracht tot M, L, C, Q en Z. Een tekenaar hoeft daardoor weinig te kunnen: zie docs/street.md in
// de app-repo voor wat elk veld betekent.

import { writeFileSync } from 'node:fs';
import { A } from './atlas.js';
import * as decor from './decor.js';
import { PAL, tabel } from './kern.js';
import { GROND, KLEUR, NAAM, ONDERWERP, PARAM } from './namen.js';
import { norm } from './norm.js';
import { TEGEL } from './onderwerp.js';

const params = [];
const tokens = [];
let vormen = 0;

const rond = v => Math.round(v * 1000) / 1000;

/** Het nummer van [waarde] in [lijst]; wat nieuw is, komt erbij. */
function nummer(lijst, waarde) {
  const i = lijst.indexOf(waarde);
  return i < 0 ? lijst.push(waarde) - 1 : i;
}

/** Het nummer van een beweging, of -1 als alleen de tekenbron hem gebruikt. */
function beweging(naam) {
  if (!(naam in PARAM)) throw new Error(`beweging zonder Engelse naam: ${naam}`);
  return PARAM[naam] === null ? -1 : nummer(params, PARAM[naam]);
}

/** 'teal-@.5' wordt 'teal-@.5' met de Engelse naam: * is vast, - en + zijn schaduw en licht, @ is doorzichtig. */
function kleur(token) {
  const [, vast, naam, schakering, doorzicht = ''] = /^(\*?)([^@+\-]+)([-+]*)(@.*)?$/.exec(token);
  const engels = naam[0] === '#' ? naam : KLEUR[naam];
  if (!engels) throw new Error(`kleur zonder Engelse naam: ${token}`);
  return nummer(tokens, vast + engels + schakering + doorzicht);
}

/** Een getal, of [basis, beweging, factor, beweging, factor ...] als het meebeweegt. */
function getal(waarde) {
  if (typeof waarde === 'number') return rond(waarde);
  const uit = [rond(waarde[0])];
  for (let i = 1; i < waarde.length; i += 2) {
    const j = beweging(waarde[i]);
    if (j >= 0 && waarde[i + 1]) uit.push(j, rond(waarde[i + 1]));
  }
  return uit.length === 1 ? uit[0] : uit;
}

/** Eén tak van een tekening. Geeft niets terug als er niets te zien is. */
function tak(bron) {
  const uit = {};
  for (const veld of ['x', 'y', 'r', 's', 'sx', 'sy', 'o']) {
    if (bron[veld] === undefined) continue;
    const waarde = getal(bron[veld]);
    if (waarde !== (['s', 'sx', 'sy', 'o'].includes(veld) ? 1 : 0)) uit[veld] = waarde;
  }
  if (['r', 's', 'sx', 'sy'].some(veld => uit[veld] !== undefined)) for (const veld of ['px', 'py']) if (bron[veld]) uit[veld] = getal(bron[veld]);
  if (bron.als?.[0] === '!') uit.not = beweging(bron.als.slice(1));
  else if (bron.als) uit.if = beweging(bron.als);
  if (bron.clip) uit.clip = norm(bron.clip);
  if (bron.g) {
    const takken = bron.g
      .map(tak)
      .filter(Boolean)
      .flatMap(t => (Object.keys(t).length === 1 && t.g ? t.g : [t]));
    return takken.length ? { ...uit, g: takken } : null;
  }

  vormen++;
  if (bron.p) uit.p = norm(bron.p);
  else if (bron.c) uit.c = bron.c.map(rond);
  else if (bron.e) uit.e = bron.e.map(rond);
  else uit.b = bron.b.map(v => rond(v || 0));
  if (bron.f) uit.f = kleur(bron.f);
  if (bron.k) {
    uit.k = kleur(bron.k);
    uit.w = bron.w;
    if (bron.plat) uit.butt = 1;
  }
  if (bron.eo) uit.eo = 1;
  return bron.f || bron.k ? uit : null;
}

const heet = naam =>
  NAAM[naam] ||
  naam
    .replace(/^loop_/, 'walk_')
    .replace(/^buur_/, 'back_')
    .replace(/^rand_/, 'front_');

const art = {};
for (const [naam, tekening] of Object.entries(A)) art[heet(naam)] = tak(tekening) || { g: [] };
for (const [naam, tekening] of Object.entries(TEGEL)) {
  if (!ONDERWERP[naam]) throw new Error(`plaatje zonder Engelse naam: ${naam}`);
  art[`topic_${ONDERWERP[naam]}`] = tak(tekening);
}

/** Een tekening op zijn plek: [naam, x, y, schaal, stand]. */
function geplaatst([naam, x, y, s, stand]) {
  const ding = { art: naam === 'jouwhuis' ? 'home' : heet(naam), x, y, s };
  if (stand) ding.set = Object.fromEntries(Object.entries(stand).map(([k, v]) => [PARAM[k], v]));
  return ding;
}

function plaatje({ grond, i, schutting, buren, op = [] }) {
  const uit = { ground: GROND[grond], items: i.map(geplaatst) };
  if (!schutting) return uit;
  return { ...uit, fence: buren.map(([who, x, look, talk]) => ({ who, x, look, talk })), onFence: op.map(geplaatst) };
}

const { SCHADUW, GLANS, STAND, KROON } = tabel();
const { vandaag, hoek, agenda, nieuws, jij, afval, boeken, zaal } = decor.PLEK;
const tekst = JSON.stringify({
  version: 1,
  palette: Object.fromEntries(Object.entries(PAL).map(([naam, waarde]) => [KLEUR[naam], waarde])),
  light: { shade: SCHADUW, glow: GLANS, sky: STAND },
  crowns: { winter: KROON.winter, spring: KROON.lente, summer: KROON.zomer, autumn: KROON.herfst },
  params,
  tokens,
  street: {
    stops: { today: vandaag, corner: hoek, agenda, news: nieuws, me: jij, waste: afval, books: boeken, hall: zaal },
    layers: decor.LAGEN.map(laag => ({ depth: laag.d, items: laag.i.map(geplaatst) })),
    people: decor.MENSEN.map(geplaatst),
  },
  scenes: Object.fromEntries(Object.entries(decor.PLAAT).map(([naam, bron]) => [ONDERWERP[naam], plaatje(bron)])),
  art,
});
writeFileSync(process.argv[2] ?? 'street.json', tekst);
console.log(`${Object.keys(art).length} tekeningen, ${vormen} vormen, ${params.length} bewegingen, ${tokens.length} kleuren, ${tekst.length} tekens`);
