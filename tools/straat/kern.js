// kern.js: één tekentaal voor de app en de site.
// Een tekening is een boom van vormen. Kleuren zijn namen, bewegingen zijn bindingen aan een parameter.
//   g({x,y,r,s,sx,sy,px,py,o,als,clip}, ...kinderen)   p(pad, vulling)   l(pad, lijnkleur, dikte)   c(x,y,r,f)   e(x,y,rx,ry,f)   b(x,y,w,h,r,f)
// Elk getal in een groep mag een binding zijn: [basis, 'naam', factor, 'naam2', factor2 ...]

export const PAL = {
  // merk
  teal: '#0B7670',
  diep: '#07524F',
  zee: '#2F9C93',
  munt: '#BFE3DA',
  mist: '#DDF0EA',
  // zomerlicht
  zon: '#FFC83D',
  boter: '#FFE8AE',
  perzik: '#FFC9A8',
  zalm: '#F4987C',
  roze: '#F8BFC6',
  lila: '#C3B5EC',
  pruim: '#7A5A86',
  blauw: '#8FCBEA',
  kobalt: '#3E6FB5',
  // gevels
  gevel1: '#EFAE95',
  gevel2: '#F6DDBB',
  gevel3: '#CFDDD3',
  gevel4: '#F3C6A0',
  gevel5: '#D8CBE4',
  gevel6: '#FBEFDC',
  gevel7: '#A9C9CF',
  gevel8: '#E3987F',
  pan: '#E07F62',
  lei: '#6F7E8C',
  beton: '#DCD8D2',
  hout: '#D7A26E',
  houtd: '#B07B4C',
  // glas en licht
  glas: '#9CCFDB',
  glasl: '#CBE8EC',
  glasd: '#6FAEC0',
  wit: '#FFFDF8',
  creme: '#FBF5EA',
  // groen. kroon = de bomen, die met het seizoen mee kleuren; blad = wat altijd groen is
  kroon: '#5DAE74',
  kroonl: '#93CC82',
  kroond: '#37876A',
  blad: '#5DAE74',
  bladl: '#93CC82',
  bladd: '#37876A',
  gras: '#A8D58A',
  stam: '#A77B5B',
  // grond
  stoep: '#EFE3D1',
  kant: '#D9CBB7',
  weg: '#BDB6B8',
  fiets: '#F0A08C',
  zand: '#F3E2BE',
  water: '#7FC4CF',
  // mensen
  h1: '#FFDCC5',
  h2: '#F6C6A2',
  h3: '#DDA175',
  h4: '#AE7048',
  h5: '#7A4C33',
  zwart: '#2B2430',
  bruin: '#6B4433',
  kast: '#A65F3A',
  blond: '#F2CB73',
  grijs: '#D6D2D8',
  wittig: '#F3EFEE',
  rood: '#DE7450',
  inkt: '#241B22',
  mond: '#8E3A3E',
  tong: '#F08A84',
  metaal: '#7E8A92',
  donker: '#3C4650',
  // je eigen voordeur: elke kleur die je zelf kiest
  deur: '#0B7670',
};

// ---------- licht en seizoen ----------
// Een kleur met een - erachter ligt in de schaduw, met een + in de zon.
const SCHADUW = [0.8, 0.755, 0.87];
const GLANS = [255, 244, 220];
// Per zonhoogte in graden: hoeveel licht er op alles valt (vermenigvuldigen, dan optellen), en de lucht van boven naar onder.
const STAND = [
  [-14, [0.26, 0.37, 0.47], [10, 18, 27], '#0B2735', '#123F4C', '#22586A'],
  [-8, [0.38, 0.43, 0.57], [11, 13, 23], '#123B4D', '#44637A', '#B98593'],
  [-3, [0.66, 0.59, 0.68], [7, 5, 10], '#3C7A8D', '#D9AFB4', '#FFB48A'],
  [1, [0.9, 0.79, 0.76], [3, 0, 1], '#86C3D2', '#F4D5BC', '#FFBE8C'],
  [6, [1, 0.945, 0.88], [0, 0, 0], '#A4DAEB', '#F2EAD8', '#FFDDB4'],
  [13, [1, 1, 1], [0, 0, 0], '#ABDDEE', '#DCF0F1', '#FFF1DB'],
  [60, [1, 1, 1], [0, 0, 0], '#A2D9EF', '#D3EEF5', '#FFF4E0'],
];
// De bomen door het jaar: gewoon, in de zon, in de schaduw.
const KROON = {
  winter: ['#8FB08A', '#A9BF8C', '#5F8F78'],
  lente: ['#7CC47A', '#B4DC8C', '#4FA277'],
  zomer: ['#5DAE74', '#93CC82', '#37876A'],
  herfst: ['#E3A04F', '#F0C65C', '#C97F4A'],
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
