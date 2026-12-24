// mens.js: de veertien buren op de schutting. Ze zijn geboetseerd (zie maquette/), hier krijgen ze hun bewegingen:
// ademen, knipperen, rondkijken, praten, zwaaien, en omhoog komen of wegduiken achter de schutting.
import { readFileSync } from 'node:fs';
import { b, g, l, p, rond } from './kern.js';

const lees = naam => JSON.parse(readFileSync(new URL(`./maquette/${naam}.json`, import.meta.url)));
const GETAL = /-?\d*\.?\d+/g;

/** Een pad uit centimeters naar straatmaat. */
export const maat = (d, s) => d.replace(GETAL, v => ` ${rond(v * s)}`);

/** De kleur van een stof: 'roest' in het licht, 'roest-' in de schaduw, 'roest~' voor een boord. Nog een - erbij: aan de verre kant. */
export function stof(naam) {
  const schaduw = naam.length - naam.replace(/-+$/, '').length;
  const kaal = naam.slice(0, naam.length - schaduw).replace('~', '_boord');
  return `m_${kaal}${schaduw ? '_s' : ''}${'-'.repeat(Math.max(0, schaduw - 1))}`;
}

/** Eén vlak of lijn uit de maquette. [ver]: aan de kant die van ons af staat, dus een tint donkerder. */
export function vlak(q, s, ver = 0) {
  if (q.kleur === 'glas') return p(maat(q.d, s), 'wit@.18');
  const kleur = stof(q.kleur + (ver ? '-' : ''));
  return 'lijn' in q ? l(maat(q.d, s), kleur, rond(Math.max(0.5, q.lijn * s))) : p(maat(q.d, s), kleur, { eo: 1 });
}
export const vlakken = (rij, s, ver) => (rij || []).map(q => vlak(q, s, ver));

/** Wie er mee mag doen, in vaste volgorde. */
const TEKENING = lees('buren');
export const BUREN = Object.keys(TEKENING);

const U = 1.58; // eenheden per centimeter op de schutting
const GELAAT = new Set('neus oog lid brauw rimpel plooi mond lip glas bril poot snor'.split(' '));

export function buur(naam) {
  const T = TEKENING[naam];
  const deel = n => T.delen.filter(q => q.deel === n);
  const teken = rij => vlakken(rij, U);
  const [nek, oog, mond, spil] = [T.nek, T.oog, T.mond, T.spil].map(q => q && q.map(v => rond(v * U)));
  const hoofd = deel('hoofd'), praat = deel('praat'), welke = (...n) => hoofd.filter(q => n.includes(q.naam));
  const eerste = hoofd.findIndex(q => GELAAT.has(q.naam));
  const huid = hoofd.filter((q, i) => !GELAAT.has(q.naam) && (i < eerste || q.naam === 'oor'));
  const haar = hoofd.filter(q => !GELAAT.has(q.naam) && !huid.includes(q));
  const knip = { sy: [1, 'knip', -0.92], py: oog[1] + 1.2 };

  // Het gezicht schuift een fractie mee als iemand opzij kijkt; de ogen gaan nog iets verder.
  const gezicht = g(
    { x: [0, 'kx', 1.15], y: [0, 'ky', 0.7] },
    teken(welke('neus', 'rimpel', 'plooi')),
    g({ ...knip, x: [0, 'gx', 0.75], y: [0, 'gy', 0.55] }, teken(welke('oog'))),
    g({ x: [0, 'gx', 0.3], y: [0, 'gy', 0.3, 'knip', 1.5] }, teken(welke('lid'))),
    g({ y: [0, 'brauw', -1.5] }, teken(welke('brauw'))),
    praat.length
      ? [g({ o: [1, 'praat', -6] }, teken(welke('mond', 'lip'))), g({ o: [0, 'praat', 6], sy: [0.45, 'praat', 0.6], py: mond[1] }, teken(praat))]
      : teken(welke('mond', 'lip')),
    teken(welke('snor', 'glas', 'bril', 'poot')),
  );
  const nekt = { x: [0, 'leun', 3], r: [0, 'kantel', 7, 'praat', 1.1], px: nek[0], py: nek[1] };
  const arm = teken(deel('voor')), houding = T.houding, kant = T.kant;
  // Wie fluistert of iets uitlegt, beweegt zijn hand mee.
  const hand = !arm.length ? [] : houding === 'fluister' || houding === 'praat' ? [g({ r: [0, 'praat', houding === 'praat' ? 2.4 : -1.6], px: kant * 26, py: -6 }, arm)] : arm;
  const zwaai = deel('zwaai').length ? g({ r: [0, 'zwaai', 7], px: spil[0], py: spil[1] }, teken(deel('zwaai'))) : null;
  const [links, rechts] = rust(T);

  const achter = [
    g(nekt, teken(deel('haarachter'))),
    teken(deel('lijf')),
    g({ als: 'winter' }, teken(deel('sjaal'))),
    g(nekt, teken(huid), gezicht, teken(haar)),
    b(links + 3, -2.6, rechts - links - 6, 12, 0, stof(T.lijf + '-')),
    houding === 'rand' ? null : hand,
    zwaai,
  ];
  return {
    achter: g({ y: [0, 'duik', 108, 'adem', -0.9], r: [0, 'leun', 4], py: 30 }, achter),
    voor: g({ y: [0, 'duik', 108], o: [1, 'duik', -11] }, b(links - 2.5, 0.1, rechts - links, 2.3, 1.1, 'randje@.26'), houding === 'rand' ? hand : null),
  };
}

/** Waar de armen op de schutting liggen, van links tot rechts. */
function rust(T) {
  const X = [];
  for (const q of T.delen) {
    if (q.deel !== 'lijf' && q.deel !== 'voor') continue;
    const w = q.d.match(GETAL).map(Number);
    for (let i = 0; i + 1 < w.length; i += 2) if (w[i + 1] > -2.2 && w[i + 1] < 0.6) X.push(w[i]);
  }
  return X.length ? [rond(Math.min(...X) * U + 1.5), rond(Math.max(...X) * U - 1.5)] : [-34, 34];
}
