// ding.js: wat er op straat staat. Getekend in centimeters, recht van voren, in twee tinten per kleur: de zon staat
// rechtsboven, dus links zit de schaduw. Geen omlijning, geen grapjes: een ding is meteen wat het is.
import { b, c, clip, e, g, l, p, rond } from './kern.js';
import { cm, eend, hond, loper } from './figuur.js';

const vl = (x, y, w, h, f, r = 0, o) => b(rond(x), rond(y), rond(w), rond(h), r, f, o);
/** Een vlak met zijn schaduwkant: [d] centimeter breed aan de linkerkant. */
export const blok = (x, y, w, h, f, d = w * 0.22, r = 0) => [vl(x, y, w, h, f, r), vl(x, y, d, h, `${f}-`, r)];
const LAMP = { o: [0, 'lamp', 1] };

// ---------- straat ----------
export const lantaarn = () =>
  cm(
    p('M-9 0L-7 -34H7L9 0Z', 'donker'), p('M-9 0L-7 -34H-2L-2.6 0Z', 'donker-'), p('M-4.4 -34L-2.8 -372H2.8L4.4 -34Z', 'donker'), p('M-4.4 -34L-2.8 -372H-.6L-1 -34Z', 'donker-'), vl(-6.4, -104, 12.8, 4, 'donker'),
    c(0, -400, 120, '*licht@.14', LAMP), c(0, -400, 62, '*licht@.2', LAMP),
    p('M-9 -376L-17 -420H17L9 -376Z', 'mist'), p('M-9 -376L-17 -420H-6L-3 -376Z', 'munt'), p('M-9 -376L-17 -420H17L9 -376Z', '*licht', LAMP), vl(-11, -378, 22, 5, 'donker', 1.5), p('M-21 -420C-15 -434 -6 -438 0 -440C6 -438 15 -434 21 -420Z', 'donker'), p('M-21 -420C-15 -434 -6 -438 0 -440C-4 -434 -7 -428 -8 -420Z', 'donker-'), c(0, -442, 3, 'donker'),
  );
export const bank = () =>
  cm(
    [-62, 57].map(x => [vl(x, -86, 5, 86, 'donker'), vl(x - 4, -4, 13, 4, 'donker', 1)]),
    [[-88, 11], [-74, 11]].map(([y, h]) => blok(-80, y, 160, h, 'hout', 26, 1)), blok(-82, -49, 164, 7, 'hout', 26, 1), vl(-80, -42, 160, 4, 'hout--'),
  );
/** De peperbus draait langzaam: drie affiches gaan om en om langs. */
export const peperbus = () => {
  const vel = (x, kleur, ...k) => g({ x }, vl(-37, -222, 74, 116, kleur), k), regels = (kleur, y0, n) => Array.from({ length: n }, (_, i) => vl(-26, y0 + i * 9, i === n - 1 ? 30 : 52, 3.4, kleur, 1));
  const rij = x0 => g({ x: x0 }, vel(-94, 'teal', c(0, -178, 22, 'boter'), c(9, -178, 22, 'teal'), regels('creme@.8', -138, 3)), vel(0, 'boter', p('M-26 -150C-10 -196 10 -196 26 -150Z', 'zalm'), regels('donker@.7', -138, 3)), vel(94, 'zalm', [0, 1, 2].map(i => vl(-24 + i * 18, -206 + i * 8, 12, 50 - i * 8, 'creme')), regels('creme@.85', -138, 3)));
  return cm(
    vl(-72, -262, 144, 250, 'creme'), clip('M-68 -262H68V-12H-68Z', g({ x: [0, 'zuil', -282] }, rij(0), rij(282))), vl(-72, -262, 32, 250, 'donker@.2'), vl(56, -262, 16, 250, 'wit@.14'),
    blok(-80, -16, 160, 16, 'diep', 34, 1), blok(-82, -274, 164, 14, 'teal', 34, 1), p('M-70 -274C-62 -312 -30 -326 0 -328C30 -326 62 -312 70 -274Z', 'teal'), p('M-70 -274C-62 -312 -30 -326 0 -328C-26 -316 -38 -300 -42 -274Z', 'teal-'), vl(-5, -340, 10, 14, 'teal', 2), c(0, -344, 7, 'teal'),
  );
};
export const brievenbus = () =>
  cm(vl(-26, -44, 6, 44, 'donker'), vl(20, -44, 6, 44, 'donker'), blok(-34, -118, 68, 76, 'zalm', 14, 5), p('M-36 -114C-36 -124 -30 -128 -22 -128H22C30 -128 36 -124 36 -114Z', 'zalm'), p('M-36 -114C-36 -124 -30 -128 -22 -128H-14C-20 -126 -22 -122 -22 -114Z', 'zalm-'), vl(-17, -102, 20, 4, 'inkt', 1), vl(9, -102, 20, 4, 'inkt', 1), vl(-14, -84, 38, 24, 'creme', 1.5), [0, 1, 2].map(i => vl(-9, -79 + i * 6, i === 2 ? 16 : 28, 2, 'donker@.6')));
export const minibieb = () =>
  cm(
    blok(-5, -84, 10, 84, 'hout', 3), blok(-36, -146, 72, 64, 'teal', 12), p('M-44 -144L0 -176L44 -144Z', 'diep'), p('M-44 -144L0 -176L-10 -144Z', 'diep-'), vl(-29, -140, 58, 52, 'boter'), vl(-29, -140, 58, 5, 'boter-'),
    [[-139, ['zalm', 'kobalt', 'creme', 'oker', 'zee', 'pruim', 'zalm']], [-113, ['oker', 'creme', 'teal', 'roest', 'blauw', 'oker', 'kobalt']]].map(([y, rij], r) => rij.map((k, i) => { const h = [19, 16, 20, 17, 19, 15, 18][(i + r * 3) % 7]; return vl(-26 + i * 7.6, y + 24 - h, 6, h, k); })),
    vl(-29, -115, 58, 2.6, 'hout'), vl(-29, -89.6, 58, 2.6, 'hout'), p('M-29 -98L-2 -140H14L-29 -74Z', 'wit@.2'), l('M-29 -140H29V-87H-29Z', 'hout', 4), vl(20, -118, 2.6, 9, 'creme', 1),
  );

/** Het bord met de plattegrond van de buurt: straten, een park, water, en een stip waar je bent. */
export const kaartbord = () =>
  cm(
    [-56, 50].map(x => blok(x, -196, 6, 196, 'donker', 2)), vl(-66, -198, 132, 104, 'donker', 3), vl(-60, -192, 120, 92, 'creme'),
    clip('M-60 -192H60V-100H-60Z', p('M-60 -124C-30 -118 -8 -130 14 -122C34 -114 48 -118 60 -124V-112C46 -106 32 -102 12 -110C-8 -118 -32 -106 -60 -112Z', 'blauw'), p('M-46 -184H-12V-156H-46Z', 'munt'), l('M-60 -148H60M-4 -192V-124M30 -192V-122M-60 -170H-46M-12 -170H60', 'boter-', 3.4), [[4, -184, 20, 9], [36, -184, 18, 9], [4, -163, 20, 10], [36, -163, 18, 10], [-54, -142, 16, 12], [-32, -142, 22, 12], [6, -141, 18, 11]].map(q => vl(...q, 'kozijnd'))),
    c(18, -148, 5, 'teal'), c(18, -148, 2, 'wit'), vl(-66, -94, 132, 3, 'donker-'),
  );

// ---------- markt en feest ----------
/** Een marktkraam: een houten frame, een zeil in één kleur, en iemand erachter. */
export function kraam({ kleur, wie, ware }) {
  const kist = (x, f) => [blok(x, -100, 62, 16, 'hout', 11), [0, 1, 2, 3, 4].map(i => [p(`M${x + 3 + i * 11.4} -100a6 6.4 0 0 1 11.4 0Z`, f), p(`M${x + 3 + i * 11.4} -100a6 6.4 0 0 1 3.6 -5.6V-100Z`, `${f}-`)])];
  const emmer = (x, f, hoog = 0) => [[-9, 0, 9, -5, 5].map((dx, i) => [l(`M${x} -98L${x + dx} ${-118 - (i % 3) * 5 - hoog}`, 'bladd', 1.6), c(x + dx, -120 - (i % 3) * 6 - hoog, 6.4, f), c(x + dx - 1, -120 - (i % 3) * 6 - hoog, 2, 'boter')]), p(`M${x - 10} -102H${x + 10}L${x + 7.6} -84H${x - 7.6}Z`, 'metaal'), p(`M${x - 10} -102H${x - 4}L${x - 3} -84H${x - 7.6}Z`, 'metaal-')];
  const op =
    ware === 'fruit' ? [kist(-112, 'oker'), kist(-44, 'zalm'), kist(52, 'blad')]
    : ware === 'bloem' ? [emmer(-104, 'zalm'), emmer(-76, 'boter', 8), emmer(-46, 'roze'), emmer(62, 'lila', 6), emmer(94, 'zalm')]
    : [
        p('M-110 -84C-122 -100 -112 -112 -104 -116V-122H-92V-116C-84 -112 -74 -100 -86 -84Z', 'teal'), p('M-110 -84C-122 -100 -112 -112 -104 -116V-122H-100V-116C-108 -108 -112 -98 -102 -84Z', 'teal-'),
        blok(-62, -90, 34, 6, 'kobalt'), blok(-60, -96, 30, 6, 'boter'), blok(-61, -102, 32, 6, 'zalm'), vl(62, -88, 22, 4, 'hout'), l('M73 -88V-108', 'hout', 3), p('M58 -108H88L81 -130H65Z', 'boter'), p('M58 -108H68L70 -130H65Z', 'boter-'), blok(98, -108, 20, 24, 'creme', 5, 2),
      ];
  return cm(
    [-126, 121].map(x => blok(x, -252, 6, 252, 'hout', 2)),
    g({ x: 18, s: 1 / 0.475 }, clip('M-40 -110H40V-34H-40Z', wie)), blok(-134, -84, 268, 8, 'hout', 50), p('M-128 -76H128V-2H-128Z', 'creme'), p('M-128 -76H-78V-2H-128Z', 'creme-'), vl(-128, -76, 256, 7, 'creme-'), op,
    p('M-150 -216L-128 -262H128L150 -216Z', kleur), p('M-150 -216L-128 -262H-74L-86 -216Z', `${kleur}-`), vl(-150, -217, 300, 17, `${kleur}-`), vl(-150, -200, 300, 2, `${kleur}--`),
  );
}
export const podium = () =>
  cm(
    [-214, 204].map(x => blok(x, -330, 10, 268, 'metaal', 3)), blok(-222, -342, 444, 14, 'metaal', 60), vl(-204, -328, 408, 266, 'diep'), vl(-204, -328, 408, 16, 'diep-'), [0, 1, 2, 3, 4, 5].map(i => vl(-204 + i * 68, -328, 16, 266, 'diep-')),
    [-132, 0, 132].map(x => [vl(x - 2, -330, 4, 8, 'donker'), p(`M${x - 9} -324H${x + 9}L${x + 13} -304H${x - 13}Z`, 'donker'), vl(x - 13, -305, 26, 4, 'boter', 1), p(`M${x - 13} -301H${x + 13}L${x + 62} -62H${x - 62}Z`, '*licht@.13', LAMP)]),
    [-186, 140].map(x => [blok(x, -158, 46, 96, 'donker', 10, 2), c(x + 23, -92, 15, 'antra-'), c(x + 23, -92, 6, 'donker'), c(x + 23, -134, 9, 'antra-')]),
    blok(-232, -64, 464, 10, 'hout', 70), blok(-226, -54, 452, 54, 'antra', 70), vl(-226, -54, 452, 6, 'antra-'),
    [0, 1, 2].map(i => vl(-30 - i * 5, -42 + i * 14, 60 + i * 10, 14, i % 2 ? 'hout' : 'hout-')),
  );
/** Een muzieknoot die opstijgt en vervaagt. */
export const noot = () => g({}, p('M-6 0C-10 0 -11 -4.4 -7.4 -6C-6 -6.6 -4.6 -6.6 -3.4 -6V-22L9 -25V-6C9 -2.6 7 -1 4 -1C0 -1 -1 -5.6 2.6 -7C4 -7.6 5.4 -7.4 6.4 -7V-17.6L-.8 -15.8V-5C-.8 -1.6 -3 0 -6 0Z', 'teal'));

// ---------- terras ----------
export const stoel = z => cm(g({ sx: z }, l('M-19 -46L-24 0M19 -46L22 0', 'donker', 3), l('M-20 -46L-26 -86', 'donker', 3), blok(-23, -50, 46, 5, 'hout', 10, 1.5), p('M-29 -88H-22L-20.6 -66H-27Z', 'hout')));
export const terrasje = () =>
  cm(
    vl(-1.6, -236, 3.2, 166, 'hout'),
    g({ als: '!winter' }, p('M-92 -190L0 -240L92 -190L62 -184L30 -190L0 -184L-30 -190L-62 -184Z', 'teal'), p('M-92 -190L0 -240L-30 -190L-62 -184Z', 'teal-'), p('M0 -240L30 -190L62 -184L92 -190Z', 'teal+'), c(0, -242, 3, 'hout')),
    g({ als: 'winter' }, p('M-9 -128C-11 -170 -5 -214 0 -240C5 -214 11 -170 9 -128L0 -122Z', 'teal'), p('M-9 -128C-11 -170 -5 -214 0 -240C-2 -204 -3 -164 -2 -124Z', 'teal-'), vl(-9, -166, 18, 4, 'creme')),
    vl(-3, -72, 6, 66, 'donker'), p('M-20 0C-20 -6 -8 -7 0 -7C8 -7 20 -6 20 0Z', 'donker'), blok(-36, -77, 72, 5, 'creme', 16, 2),
  );

// ---------- er wordt gewerkt ----------
export const steiger = () =>
  cm(
    [0, 1, 2].map(i => [l(`M${[-250, 0, -250][i]} ${-8 - i * 205}L${[0, 250, 0][i]} ${-205 - i * 205}`, 'metaal@.7', 4)]),
    [-250, 0, 250].map(x => [vl(x - 4, -730, 8, 726, 'metaal'), vl(x - 4, -730, 3, 726, 'metaal-'), vl(x - 11, -4, 22, 4, 'donker')]),
    [0, 1, 2].map(i => { const y = -205 - i * 205; return [vl(-256, y - 106, 512, 5, 'metaal'), vl(-256, y - 60, 512, 5, 'metaal'), blok(-262, y - 16, 524, 12, 'oker', 80), blok(-262, y - 4, 524, 9, 'hout', 80), vl(-256, y + 5, 512, 4, 'hout--')]; }),
  );
export const pion = () => cm(blok(-20, -5, 40, 5, 'zalm', 9, 1), p('M-14 -5L-3.4 -52H3.4L14 -5Z', 'zalm'), p('M-14 -5L-3.4 -52H-1L-5 -5Z', 'zalm-'), p('M-10.4 -21L-7.4 -34H7.4L10.4 -21Z', 'wit'), p('M-10.4 -21L-7.4 -34H-2.6L-3.8 -21Z', 'wit-'));
export const hekje = () => {
  const plank = y => { const d = `M-72 ${y}H72V${y + 20}H-72Z`; return [p(d, 'wit'), clip(d, [-3, -2, -1, 0, 1, 2].map(i => p(`M${i * 28 + 4} ${y + 20}L${i * 28 + 24} ${y}H${i * 28 + 38}L${i * 28 + 18} ${y + 20}Z`, 'zalm')), vl(-72, y, 26, 20, 'donker@.16'))]; };
  return cm([-54, 49].map(x => [vl(x, -104, 5, 102, 'donker'), vl(x - 13, -4, 31, 4, 'donker', 1.5)]), plank(-102), plank(-62));
};
/** Een minigraver. De arm zakt, schept en komt weer omhoog. */
export const graver = () =>
  cm(
    g({ x: 44, y: -92, r: [0, 'graaf', 5] },
      p('M-8 6L34 -70C40 -80 52 -84 62 -78L128 -26L120 -14L62 -56C56 -60 52 -58 50 -54L10 14Z', 'oker'), p('M-8 6L34 -70C40 -80 52 -84 62 -78L68 -73C56 -76 48 -72 44 -64L4 10Z', 'oker-'),
      g({ x: 122, y: -20, r: [0, 'graaf', 8] }, p('M-8 -8H8L16 78H4Z', 'oker'), p('M-8 -8H-2L8 78H4Z', 'oker-'), g({ x: 10, y: 76, r: [0, 'graaf', 14] }, p('M-10 -4H12L16 14C14 30 -2 34 -16 30L-26 22C-14 20 -10 8 -10 -4Z', 'antra'), p('M-26 22L-16 30C-12 31 -8 31.4 -4 31L-12 22Z', 'antra-')))),
    vl(-86, -36, 164, 36, 'donker', 18), vl(-76, -27, 144, 18, 'antra-', 9), [-62, -31, 0, 31, 56].map(x => c(x, -18, 7, 'donker')), vl(-34, -48, 62, 14, 'donker'),
    blok(-94, -96, 152, 50, 'oker', 34, 5), vl(-94, -58, 152, 6, 'oker--'), p('M-20 -96V-186C-20 -190 -17 -192 -14 -192H38C42 -192 45 -190 46 -186L54 -96Z', 'oker'), p('M-12 -104V-184H36L43 -104Z', 'glas'), p('M-12 -128L20 -184H34L-12 -104Z', 'glasl'), vl(12, -186, 4, 84, 'oker'), vl(-24, -198, 76, 8, 'antra', 2), vl(-80, -128, 34, 32, 'antra', 2), vl(-70, -146, 6, 20, 'antra'),
  );
/** Een hoop zand, met een schep erin. */
export const zandhoop = () => cm(l('M22 -34L58 -128', 'hout', 5), vl(50, -134, 18, 5, 'hout', 2), p('M-110 0C-86 -8 -58 -52 -22 -62C0 -66 14 -58 34 -40C56 -22 86 -8 112 0Z', 'gzand'), p('M-110 0C-86 -8 -58 -52 -22 -62C-34 -44 -44 -20 -40 0Z', 'gzandd'));

/** Een Hollandse ophaalbrug, wit geschilderd. Param 'brug' doet hem open. De maat is die van een huis. */
export const brug = () => {
  const L = 150, H = 168, om = -58, wit = (x, y, w, h, d = w * 0.3) => blok(x, y, w, h, 'creme', d);
  return g(
    {},
    // de wal links en rechts, van baksteen
    [[-330, 330], [L + 6, 260]].map(([x, w]) => [vl(x, -4, w, 70, 'gbak'), vl(x, 4, w, 5, 'gbakd'), vl(x + (x < 0 ? w - 12 : 0), -4, 12, 70, 'gbakd'), vl(x - 3, -11, w + 6, 8, 'dorpel'), vl(x - 3, -4, w + 6, 2, 'kozijnd')]),
    // de verre poot van de poort
    vl(2, -H, 7, H - 10, 'creme-'),
    // het val draait om zijn voet; de ketting blijft recht hangen
    g({ px: 0, py: -8, r: [0, 'brug', om] }, vl(-2, -14, L + 6, 6, 'hout'), vl(-2, -8, L + 6, 8, 'creme-'), [0.12, 0.34, 0.56, 0.78, 0.99].map(q => vl(L * q - 1.6, -46, 3.2, 33, 'creme')), vl(0, -48, L, 3.4, 'creme'), vl(0, -32, L, 2.2, 'creme-'), g({ x: L - 4, y: -12, r: [0, 'brug', -om] }, l(`M0 0V${-H + 6}`, 'donker', 1.5))),
    // de poort en de balans met het tegengewicht
    wit(-12, -H, 13, H - 10, 4.4), p('M-12 -58L-44 -11H-34L-12 -43Z', 'creme-'), vl(-20, -H - 9, 36, 10, 'creme'), vl(-20, -H - 1, 36, 2.6, 'creme-'),
    g({ x: -4, y: -H - 14, r: [0, 'brug', om] }, vl(-96, -5, L + 100, 9, 'creme'), vl(-96, 1.6, L + 100, 2.6, 'creme-'), blok(-122, -10, 42, 22, 'antra', 11, 1.5), c(0, 0, 5, 'antra')),
  );
};

// ---------- afval ----------
export const kliko = kleur =>
  cm(
    c(-19, -9, 9, 'band'), c(19, -9, 9, 'band'), c(19, -9, 3, 'metaal'), p('M-24 -4L-29 -94H29L24 -4Z', kleur), p('M-24 -4L-29 -94H-15L-13 -4Z', `${kleur}-`), vl(-29, -94, 58, 6, `${kleur}-`), p('M-33 -94C-33 -103 -30 -107 -24 -107H24C30 -107 33 -103 33 -94Z', kleur), p('M-33 -94C-33 -103 -30 -107 -24 -107H-14C-18 -105 -19 -100 -19 -94Z', `${kleur}-`), vl(-14, -110, 28, 4, `${kleur}--`, 1.6), vl(-9, -66, 26, 26, 'creme@.9', 2), c(4, -53, 7, `${kleur}`),
  );
/** Dezelfde bak van opzij, met het wiel onder de handgreep: zo rijd je hem naar de weg. */
export const klikozij = kleur =>
  cm(
    p('M-24 -5L-29 -94H27L22 -5Z', kleur), p('M-24 -5L-29 -94H-14L-12 -5Z', `${kleur}-`), vl(-29, -94, 56, 6, `${kleur}-`), p('M-33 -94C-33 -101 -29 -105 -22 -105L28 -107C32 -107 34 -103 34 -94Z', kleur), p('M-33 -94C-33 -101 -29 -105 -22 -105H-12C-16 -103 -17 -99 -17 -94Z', `${kleur}-`), vl(27, -103, 9, 5, `${kleur}--`, 2), c(19, -9, 10, 'band'), c(19, -9, 3.6, 'metaal'),
  );
/** De ondergrondse container op de hoek: een zuil met een klep. */
export const wijkcontainer = (kleur = 'antra') =>
  cm(
    blok(-96, -7, 192, 7, 'metaal', 34, 1), p('M-46 -7V-138C-46 -146 -42 -150 -34 -150H34C42 -150 46 -146 46 -138V-7Z', kleur), p('M-46 -7V-138C-46 -146 -42 -150 -34 -150H-22C-26 -148 -28 -144 -28 -138V-7Z', `${kleur}-`), vl(-28, -132, 62, 44, 'metaal', 3), vl(-28, -132, 62, 7, 'metaal-', 3), vl(-13, -112, 32, 6, 'inkt', 3), vl(-20, -76, 46, 34, 'creme', 2), c(3, -59, 10, 'teal'), vl(-16, -26, 38, 7, 'donker', 2),
  );
/** Een volle vuilniszak naast de container. */
export const zak = () => cm(p('M-24 0C-32 -18 -26 -42 -9 -50L-13 -60C-6 -56 6 -56 13 -60L9 -50C26 -42 32 -18 24 0Z', 'donker'), p('M-24 0C-32 -18 -26 -42 -9 -50L-13 -60L-4 -57C-8 -40 -14 -18 -10 0Z', 'donker-'), vl(-9, -52, 18, 4, 'zalm', 2));

// ---------- los spul ----------
export const bal = () => g({ r: [0, 'balx', 200] }, c(0, 0, 5.2, 'wit'), p('M-5.2 0A5.2 5.2 0 0 0 1.4 5C-1.6 3.4 -3.6 .4 -3 -4.2A5.2 5.2 0 0 0 -5.2 0Z', 'wit-'), p('M-1.6 -1.8L1.6 -1.8L2.6 1.2L0 3L-2.6 1.2Z', 'donker'), p('M3.4 -3.9L5 -1.4L3.6 -1.2L2.2 -3.2Z', 'donker'), p('M-3.4 -3.9L-2.2 -3.2L-3.6 -1.2L-5 -1.4Z', 'donker'));
export { eend, hond, loper, e };

/** Een mok op de rand van de schutting, met damp zolang hij warm is. */
export const mok = () =>
  g({}, g({ y: -21, o: [0.75, 'tik', 0.25] }, l('M-3 0C-6 -5 1 -8 -2 -13M3 1C0 -4 7 -7 4 -12', 'wit@.85', 1.7)), p('M7 -14C14.4 -14.6 14.4 -4 7 -4.6', null, { k: 'wit-', w: 2.6 }), p('M-8 -18H8V-3C8 -1.4 6.6 0 5 0H-5C-6.6 0 -8 -1.4 -8 -3Z', 'wit'), p('M-8 -18H-3V0H-5C-6.6 0 -8 -1.4 -8 -3Z', 'wit-'), b(-8, -11, 16, 3.4, 0, 'teal'), b(-8, -11, 5, 3.4, 0, 'teal-'));
