// figuur.js: de buren van top tot teen. Een loper bestaat uit losse lichaamsdelen die om heup, knie, schouder en elleboog
// draaien; een doener staat al in zijn houding en beweegt alleen wat erbij hoort. Maten: 0,475 eenheid per centimeter,
// dus een volwassene is 82 hoog en past door zijn eigen voordeur.
import { readFileSync } from 'node:fs';
import { b, c, e, g, l, p, rond } from './kern.js';
import { stof, vlak, vlakken } from './mens.js';

const lees = naam => JSON.parse(readFileSync(new URL(`./maquette/${naam}.json`, import.meta.url)));
const LOPER = lees('lopers'), DOENER = lees('doeners'), DIER = lees('dieren');
export const U = 0.475;
export const LOPERS = Object.keys(LOPER);
const plek = q => q.map(v => rond(v * U));

/** Alles hierin is getekend in centimeters. */
export const cm = (...k) => g({ s: U }, ...k);

/** Een buur die over straat loopt. [arm1] en [arm2] zetten een arm vast: [schouder, elleboog]. [voor], [achter], [hand] en [om]: wat hij bij zich heeft. */
export function loper(naam, { arm1, arm2, buk = 14, voor, achter, hand, om } = {}) {
  const T = LOPER[naam], s = T.spil, D = (n, ver) => vlakken(T[n], U, ver);
  const been = (i, ver) => {
    const [x, y] = plek(s.heup[i]), n = i + 1;
    return g({ x, y, r: [0, `d${n}`, 0.8] }, D('dij', ver), g({ y: rond(43 * U), r: [0, `k${n}`, 0.8] }, D('kuit', ver)));
  };
  const arm = (i, ver, vast) => {
    const [x, y] = plek(s.schouder[i]), n = i + 1;
    return g({ x, y, r: vast ? vast[0] : [ver ? 2 : -2, `a${n}`, 0.75] }, g({ y: rond(28 * U), r: vast ? vast[1] : [-6, `u${n}`, 0.9] }, D('onder', ver), ver ? null : hand), D('boven', ver));
  };
  const [px, py] = plek(s.nek), nek = { r: [0, 'kantel', 6, 'praat', 1], px, py };
  const wie = g(
    { y: [0, 'dein', -1], ...(T.kind ? { s: 0.76 } : {}) },
    g({ r: [0, 'buk', buk], py: -43 }, arm(1, 1, arm2)),
    been(1, 1),
    been(0, 0),
    g({ r: [0, 'buk', buk], py: -43 }, T.haarachter.length ? g(nek, D('haarachter')) : null, D('romp'), g({ als: 'winter' }, D('sjaal')), g(nek, D('hoofd')), om, arm(0, 0, arm1)),
  );
  return achter || voor ? g({}, achter, wie, voor) : wie;
}

/**
 * Een buur die iets doet. [beweeg] zegt per onderdeel wat er beweegt: { onder: ['slok', -24] } draait de onderarm om de elleboog.
 * [tussen] zet dingen tussen de onderdelen: { voor_onder: tekening }.
 */
export function doener(naam, { beweeg = {}, tussen = {}, kijk = 1 } = {}) {
  const T = DOENER[naam], [px, py] = plek(T.nek), nek = { r: [0, 'kantel', 5, 'praat', 1], x: kijk ? [0, 'kx', 0.35] : 0, px, py };
  return g(
    {},
    T.delen.map(d => {
      const t = vlakken(d.d, U), spil = d.spil && plek(d.spil), stand = beweeg[d.naam];
      const deel =
        d.naam === 'sjaal' ? g({ als: 'winter' }, t)
        : d.naam === 'hoofd' || d.naam === 'haarachter' ? g(nek, t)
        : stand ? g(Array.isArray(stand) ? { r: [0, ...stand], px: spil?.[0], py: spil?.[1] } : { px: spil?.[0], py: spil?.[1], ...stand }, t)
        : t;
      return [tussen[`voor_${d.naam}`], deel, tussen[`na_${d.naam}`]];
    }),
  );
}
export const plekvan = (naam, wat) => DOENER[naam][wat] && plek(DOENER[naam][wat]);

// ---------- op de fiets ----------
// De motor rekent uit hoe de benen staan (Pose.cycle): heup 9 achter en 32,5 boven de trapas, een crank van 7 en twee keer 22 been.
const AS = [-2, -15], HEUP = [AS[0] - 9, AS[1] - 32.5];
const ACHTER = [-27, -17], VOOR = [25, -17];
const buis = (d, kleur, w = 1.9) => l(d, kleur, w);
const wiel = ([x, y], r = 17) =>
  g(
    { x, y },
    l(`M${-r + 1} 0A${r - 1} ${r - 1} 0 0 1 ${r - 1} 0A${r - 1} ${r - 1} 0 0 1 ${-r + 1} 0Z`, 'band', 2),
    g({ r: [0, 'wiel', 1] }, l([0, 36, 72, 108, 144].map(h => { const X = rond(Math.cos((h * Math.PI) / 180) * (r - 2)), Y = rond(Math.sin((h * Math.PI) / 180) * (r - 2)); return `M${-X} ${-Y}L${X} ${Y}`; }).join(''), 'metaal@.5', 0.45)),
    c(0, 0, 1.7, 'metaal'),
  );
/** Een been op de trapper. Boven- en onderbeen zijn even lang gemaakt, zodat de voet precies op de trapper komt. */
function trapbeen(naam, i, ver) {
  const T = LOPER[naam], D = n => vlakken(T[n], U, ver), n = i + 1;
  return g({ x: HEUP[0] + (ver ? 1 : 0), y: HEUP[1], r: [0, `fd${n}`, 1] }, g({ sy: 1.077 }, D('dij')), g({ y: 22, r: [6, `fk${n}`, 1] }, g({ sy: 0.955 }, D('kuit'))));
}
const trapper = ver => g({ x: AS[0], y: AS[1], r: [ver ? 180 : 0, 'crank', 1] }, buis('M0 0V7', 'metaal', 1.5), b(-2.6, 6.2, 5.2, 1.5, 0.6, 'band'));
const spatbord = ([x, y], van, tot, kleur, r = 18.4) => {
  const q = h => `${rond(x + Math.cos((h * Math.PI) / 180) * r)} ${rond(y + Math.sin((h * Math.PI) / 180) * r)}`;
  return buis(`M${q(van)}A${r} ${r} 0 0 1 ${q(tot)}`, kleur, 1.5);
};
/** Het frame: laag voor een gewone stadsfiets, met een stang voor een herenfiets. */
const frame = (kleur, stang) => [
  buis(`M${ACHTER}L-9 -38.5`, `${kleur}-`, 1.4),
  spatbord(ACHTER, 176, 306, kleur),
  spatbord(VOOR, 212, 350, kleur),
  buis('M-11.2 -44L-2 -15', kleur, 2.2),
  stang ? [buis('M-9.6 -39.5L15 -40.5', kleur, 2.1), buis('M16 -36L-2 -15', kleur, 2.1)] : buis('M15.6 -38C9 -26 3 -20 -5 -24M16.6 -33C11 -21 5 -16 -2 -15', kleur, 2.1),
  buis('M14.6 -44L17 -34C18.4 -28 22 -22 25 -17', kleur, 2.1),
  p('M-27 -20.4L-3 -19.2A4.4 4.4 0 0 1 -3 -10.8L-27 -13.6A3.4 3.4 0 0 1 -27 -20.4Z', 'donker'),
];
const stuur = [buis('M14.6 -44L13.4 -51.5', 'metaal', 1.7), buis('M15.4 -52C15.6 -55 11 -54.4 5.6 -53.4', 'metaal', 1.6), buis('M8.4 -53.9L4.4 -53.2', 'band', 2.4)];
const zadel = p('M-19.4 -45.8C-17 -47.4 -12 -46.6 -5.4 -45.8C-6.2 -44.4 -11 -44.2 -12.4 -43.4C-14.6 -42.6 -19 -43 -19.4 -45.8Z', 'bruin');
const drager = [b(-42, -37.4, 24, 1.6, 0.6, 'metaal'), buis('M-37 -36L-28 -18', 'metaal', 1)];
const koplamp = [b(16.4, -45.6, 4.4, 4.4, 1.6, 'metaal'), c(21, -43.4, 1.7, '*licht'), c(25, -42.6, 9, '*licht@.28', { o: [0, 'lamp', 1] })];

function berijder(nummer, naam) {
  const T = DOENER[`fietser${nummer}`], deel = n => vlakken(T.delen.find(d => d.naam === n)?.d, U), [px, py] = plek(T.nek);
  const op = (...k) => g({ x: HEUP[0], y: rond(HEUP[1] + 104 * U) }, ...k), nek = { r: [0, 'kantel', 5, 'praat', 1], x: [0, 'kx', 0.3], px, py };
  return { achter: [op(deel('ver')), trapbeen(naam, 1, 1), trapper(1)], voor: [trapbeen(naam, 0, 0), trapper(0), op(g(nek, deel('haarachter')), deel('lijf'), g({ als: 'winter' }, deel('sjaal')), g(nek, deel('hoofd')), deel('na'))] };
}
/** Een buur op een stadsfiets. */
export function fietser(nummer, naam, kleur, { stang = 0, krat = 0 } = {}) {
  const B = berijder(nummer, naam);
  return g({ y: [0, 'dein', -0.5] }, B.achter, wiel(ACHTER), wiel(VOOR), drager, frame(kleur, stang), stuur, koplamp, krat ? [b(17, -57, 17, 11.6, 0.8, 'hout'), b(17, -57, 3.6, 11.6, 0.8, 'hout-'), b(17, -53.4, 17, 0.8, 0, 'hout-'), b(17, -49.8, 17, 0.8, 0, 'hout-')] : null, zadel, B.voor);
}
/** Dezelfde fiets zonder iemand erop. */
export const losfiets = (kleur, stang = 0) => g({}, wiel(ACHTER), wiel(VOOR), drager, frame(kleur, stang), stuur, koplamp, zadel, trapper(0));
/** De bakfiets: twee kinderen voorin, die net over de rand kijken. */
export function bakfiets(nummer, naam, kleur, kinderen) {
  const B = berijder(nummer, naam), hoofdje = (n, x) => { const T = LOPER[n], [px, py] = plek(T.spil.nek); return g({ x, y: 5, s: 0.76 }, g({ r: [0, 'kantel', 5], px, py }, vlakken(T.haarachter, U)), vlakken(T.romp, U), g({ als: 'winter' }, vlakken(T.sjaal, U)), g({ r: [0, 'kantel', 7], px, py }, vlakken(T.hoofd, U))); };
  return g(
    { y: [0, 'dein', -0.4] },
    B.achter, wiel(ACHTER), wiel([76, -11], 11), drager,
    buis(`M${ACHTER}L-9 -38.5`, `${kleur}-`, 1.4), spatbord(ACHTER, 176, 306, kleur), buis('M-11.2 -44L-2 -15', kleur, 2.2), buis('M15.6 -40C9 -26 3 -20 -5 -24', kleur, 2.1), buis('M14.6 -44L17 -20L-2 -15M17 -14H60L70 -26L76 -11', kleur, 2.2),
    p('M-27 -20.4L-3 -19.2A4.4 4.4 0 0 1 -3 -10.8L-27 -13.6A3.4 3.4 0 0 1 -27 -20.4Z', 'donker'),
    stuur, zadel, kinderen.map((n, i) => hoofdje(n, 31 + i * 20)),
    p('M20 -41H69L64 -14H22Z', 'hout'), p('M20 -41H28L28.6 -14H22Z', 'hout-'), b(19, -42.4, 51, 2.6, 1, 'hout'), b(19, -40, 51, 1, 0, 'hout-'),
    c(71.4, -30, 1.7, '*licht'), c(76, -29, 9, '*licht@.28', { o: [0, 'lamp', 1] }),
    B.voor,
  );
}

// ---------- dieren ----------
/** De hond van Henk. Hij kwispelt, en zet zijn poten om en om als hij meeloopt. */
export function hond() {
  const s = DIER.hond.spil, D = n => vlakken(DIER.hond[n], U);
  const poot = (soort, i) => { const [px, py] = plek(s[soort][i]); return g({ r: [0, (soort === 'voor') === !i ? 'h1' : 'h2', 1], px, py }, D(soort + (i + 1))); };
  const [sx, sy] = plek(s.staart), [kx, ky] = plek(s.kop), [ox, oy] = plek(s.oog);
  return g({}, g({ r: [0, 'staart', 9], px: sx, py: sy }, D('staart')), poot('achter', 1), poot('voor', 1), D('lijf'), poot('achter', 0), poot('voor', 0), g({ r: [0, 'kantel', 5], px: kx, py: ky }, D('kop'), g({ sy: [1, 'knip', -0.9], py: oy }, c(ox, oy, 0.62, 'm_inkt'))));
}
/** Henk met zijn hond aan de lijn. De lijn loopt van zijn hand naar de halsband. */
export function uitlaten() {
  const [sx, sy] = plek(LOPER.henk.spil.schouder[0]), [hx, hy] = plek(DIER.hond.spil.halsband), x = 34, rad = Math.PI / 180, boven = 16, onder = 30;
  const arm = 28 * U, hand = [sx + arm * Math.sin(boven * rad) + 12.4 * Math.sin((boven + onder) * rad), sy + arm * Math.cos(boven * rad) + 12.4 * Math.cos((boven + onder) * rad)];
  return g({}, loper('henk', { arm1: [-boven, -onder] }), g({ x }, hond()), l(`M${rond(hand[0])} ${rond(hand[1])}Q${rond((hand[0] + x + hx) / 2)} ${rond((hand[1] + hy) / 2 + 5)} ${rond(x + hx)} ${rond(hy)}`, 'm_roest', 0.9));
}
/** De bak van opzij. [kant] kantelt hem om zijn wiel: 1 is hoe hij rijdt, 0 is hoe hij staat. */
export const bakzij = bak => g({ px: 9, py: -4.3, r: [0, 'kant', 25] }, bak);
/** Een buur die de bak naar de weg rijdt. De handgreep ligt in de hand achter de rug: gekanteld komt die precies daar uit. */
export const BAKARM = [32, -8], BAKPLEK = -43;
export const bakweg = (naam, bak) => g({}, g({ x: BAKPLEK - 9, px: 9, py: -4.3, r: 25 }, bak), loper(naam, { arm1: BAKARM }));
export function eend() {
  const s = DIER.eend.spil, [px, py] = plek(s.kop), [ox, oy] = plek(s.oog);
  return g({ y: [0, 'tik', 0.35], s: 1.25 }, vlakken(DIER.eend.lijf, U), g({ r: [0, 'kantel', 5, 'tik', 1.5], px, py }, vlakken(DIER.eend.kop, U), c(ox, oy, 0.42, 'm_inkt')));
}
export { b, e, stof, vlak };
