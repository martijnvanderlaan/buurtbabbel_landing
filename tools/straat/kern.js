// kern.js: één tekentaal voor de app en de site.
// Een tekening is een boom van vormen. Kleuren zijn namen, bewegingen zijn bindingen aan een parameter.
//   g({x,y,r,s,sx,sy,px,py,o,als,clip}, ...kinderen)   p(pad, vulling)   l(pad, lijnkleur, dikte)   c(x,y,r,f)   e(x,y,rx,ry,f)   b(x,y,w,h,r,f)
// Elk getal in een groep mag een binding zijn: [basis, 'naam', factor, 'naam2', factor2 ...]
import { readFileSync } from 'node:fs';

export const PAL = {
  // merk
  teal: '#0B7670',
  diep: '#07524F',
  zee: '#3F8E87',
  munt: '#C5DDD4',
  mist: '#DFECE6',
  // warme kleuren voor dingen
  zon: '#FFC83D',
  oker: '#DDA23B',
  boter: '#F3E0B5',
  perzik: '#F0C9A9',
  zalm: '#D97F5F',
  roest: '#B0654A',
  roze: '#E3B5AC',
  lila: '#B9B0CC',
  pruim: '#6A4660',
  blauw: '#9DBFD0',
  kobalt: '#46607A',
  // gevels en daken, elk met zijn schaduw
  gzand: '#EADCC8',
  gzandd: '#D0BEA6',
  gsteen: '#DAB29B',
  gsteend: '#BE947C',
  gbak: '#CB9B85',
  gbakd: '#AE7E69',
  gkrijt: '#F1E9DC',
  gkrijtd: '#D6CBBA',
  gklei: '#E2C3A8',
  gkleid: '#C6A387',
  ggrijs: '#C9C8C0',
  ggrijsd: '#ACAAA1',
  gleem: '#E3D6C4',
  gleemd: '#C7B7A2',
  lei: '#959FAA',
  leid: '#7B8692',
  pan: '#B27F69',
  pand: '#956650',
  grafiet: '#737C88',
  grafietd: '#5D6570',
  kozijn: '#F6F0E5',
  kozijnd: '#D6CCBC',
  dorpel: '#D9D0C2',
  glas: '#A3BFC9',
  glasl: '#B4CBD3',
  glasd: '#87A5B1',
  licht: '#FFD58A',
  // stoffen
  wit: '#FFFDF8',
  creme: '#F6F0E5',
  beton: '#D5D1C9',
  hout: '#BD8D60',
  houtd: '#946A43',
  eik: '#A67C58',
  metaal: '#8F989E',
  donker: '#4A525C',
  antra: '#50565E',
  band: '#3A4048',
  bruin: '#744B34',
  randje: '#053F3C',
  verte: '#5B7C90',
  // de lucht vlak boven de daken; straat.js en de app vullen de kleur van dat moment in
  einder: '#EDF0E3',
  // groen. kroon = de bomen, die met het seizoen mee kleuren; blad = wat altijd groen is
  kroon: '#6FA274',
  kroonl: '#97BE88',
  kroond: '#4B7F63',
  blad: '#7E9A7C',
  bladl: '#A3B894',
  bladd: '#65826A',
  gras: '#B9CB9C',
  stam: '#A28C7C',
  twijg: '#C2AF9F',
  dgroen: '#4C6D5C',
  // grond
  stoep: '#EADFCF',
  kant: '#D6C9B7',
  weg: '#C3BDB8',
  fiets: '#D3B2A3',
  zand: '#EFE0C2',
  water: '#8FBCC6',
  inkt: '#231B1C',
  // stille achtergronden voor de kleine tekeningen
  tmist: '#DCE9E3',
  tboter: '#F3E3BF',
  tperzik: '#F1D3BA',
  troze: '#ECD0C6',
  tlila: '#DAD4E2',
  tblauw: '#CCDFE6',
  tgroen: '#D3DFC3',
  tgrijs: '#E2DED6',
  // je eigen voordeur: elke kleur die je zelf kiest
  deur: '#0B7670',
};
// De kleuren van de buren komen uit de maquette: elke stof met zijn schaduw (_s), en met een boord (_boord).
for (const [naam, [licht, schaduw]] of Object.entries(JSON.parse(readFileSync(new URL('./maquette/kleuren.json', import.meta.url))))) {
  PAL[`m_${naam.replace('~', '_boord')}`] = licht;
  PAL[`m_${naam.replace('~', '_boord')}_s`] = schaduw;
}

// ---------- licht en seizoen ----------
// Een kleur met een - erachter ligt in de schaduw, met een + in de zon.
const SCHADUW = [0.82, 0.79, 0.78];
const GLANS = [255, 244, 220];
// Per zonhoogte in graden: hoeveel licht er op alles valt (vermenigvuldigen, dan optellen), en de lucht van boven naar onder.
const STAND = [
  [-14, [0.26, 0.37, 0.47], [10, 18, 27], '#0B2735', '#123F4C', '#22586A'],
  [-8, [0.38, 0.43, 0.57], [11, 13, 23], '#123B4D', '#44637A', '#B98593'],
  [-3, [0.66, 0.59, 0.68], [7, 5, 10], '#3C7A8D', '#D9AFB4', '#FFB48A'],
  [1, [0.94, 0.85, 0.81], [3, 0, 1], '#86C3D2', '#F4D5BC', '#FFBE8C'],
  [6, [1, 0.968, 0.925], [0, 0, 0], '#A4DAEB', '#F2EAD8', '#FFDDB4'],
  [13, [1, 1, 1], [0, 0, 0], '#ABDDEE', '#DCF0F1', '#FFF1DB'],
  [60, [1, 1, 1], [0, 0, 0], '#A2D9EF', '#D3EEF5', '#FFF4E0'],
];
// De bomen door het jaar: gewoon, in de zon, in de schaduw.
const KROON = {
  winter: ['#8FA78A', '#A9BF9C', '#6B8672'],
  lente: ['#93BC7F', '#BBD39A', '#6B9A72'],
  zomer: ['#6FA274', '#97BE88', '#4B7F63'],
  herfst: ['#D99C55', '#E8BC68', '#B5753F'],
};
export const tabel = () => ({ SCHADUW, GLANS, STAND, KROON });

// ---------- bouwstenen ----------
export const g = (o, ...k) => ({ ...o, g: k.flat(9).filter(Boolean) });
export const p = (d, f, o) => ({ p: d, f, ...o });
export const l = (d, k, w = 2, o) => ({ p: d, k, w, ...o });
export const c = (x, y, r, f, o) => ({ c: [x, y, r], f, ...o });
export const e = (x, y, rx, ry, f, o) => ({ e: [x, y, rx, ry], f, ...o });
export const b = (x, y, w, h, r, f, o) => ({ b: [x, y, w, h, r], f, ...o });
export const clip = (d, ...k) => ({ clip: d, g: k.flat(9).filter(Boolean) });
export const rr = (x, y, w, h, r) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
export const toeval =
  (z = 1) =>
  () => {
    z |= 0;
    z = (z + 0x6d2b79f5) | 0;
    let t = Math.imul(z ^ (z >>> 15), 1 | z);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
export const rond = n => Math.round(n * 100) / 100;
