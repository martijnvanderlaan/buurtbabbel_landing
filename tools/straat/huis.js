// huis.js: de huizen. Allemaal recht van voren, in platte vlakken, met de zon rechtsboven: de schaduw valt links en onder
// een dakrand. Een maat is hetzelfde als bij de mensen: een voordeur is 102 hoog, een volwassene 82.
import { b, g, p, rond } from './kern.js';

/** Vlak met een punt linksboven. */
const vl = (x, y, w, h, f, r = 0, o) => b(rond(x), rond(y), rond(w), rond(h), r, f, o);
// In de schemer gaan de ramen niet allemaal tegelijk aan: v is vroeg (bij zonsondergang), n een half uur later, l als het donker is.
// Bij u is er niemand in die kamer.
const AAN = { v: { o: [0, 'lamp', 5] }, n: { o: [-0.4, 'lamp', 2.6] }, l: { o: [-1.2, 'lamp', 2.2] } };
const licht = (x, y, w, h, aan, sterk = '.86') => (AAN[aan] ? vl(x, y, w, h, `*licht@${sterk}`, 0, AAN[aan]) : null);

/** Een raam: kozijn, glas met één schuine glans, en de schaduw van de neg rechts en boven. [vak]: hoeveel ruiten naast elkaar, [aan]: wanneer het licht aangaat. */
export function raam(x, y, w, h, { vak = 2, boven = 0, gordijn = 0, dorpel = 1, aan = 'n' } = {}) {
  const k = 5, gx = x + k, gy = y + k, gw = w - 2 * k, gh = h - 2 * k, uit = [];
  if (dorpel) uit.push(vl(x - 1.5, y - 1.5, w + 3, h + 3, 'kozijnd'));
  uit.push(vl(x, y, w, h, 'kozijn'), vl(gx, gy, gw, gh, 'glas'), p(`M${rond(gx)} ${rond(gy + gh * 0.86)}L${rond(gx + gw * 0.62)} ${rond(gy)}L${rond(gx + gw * 0.9)} ${rond(gy)}L${rond(gx)} ${rond(gy + gh)}Z`, 'glasl'));
  if (gordijn) uit.push(vl(gx, gy, gw, gh * gordijn, 'kozijn@.85'), vl(gx, gy + gh * gordijn, gw, 2, 'kozijnd'));
  uit.push(vl(gx + gw - 4, gy, 4, gh, 'glasd'), vl(gx, gy, gw, 4, 'glasd'), licht(gx, gy, gw, gh, aan));
  for (let q = 1; q < vak; q++) uit.push(vl(gx + (gw * q) / vak - 2, gy, 4, gh, 'kozijn'));
  if (boven) uit.push(vl(gx, gy + gh * boven - 2, gw, 4, 'kozijn'));
  if (dorpel) uit.push(vl(x - 5, y + h, w + 10, 5, 'dorpel'), vl(x - 5, y + h + 5, w + 10, 3, 'kozijnd'));
  return uit;
}

/** Een voordeur met een bovenlicht en een ruitje. [w] bij [h] is de hele opening. */
export function deur(x, w, h, kleur, { luifel = 1, muur = 'gzand' } = {}) {
  const uit = [
    vl(x - 6, -h - 6, w + 12, h + 6, 'kozijn'), vl(x, -h + 22, w, h - 22, kleur), vl(x, -h + 22, w * 0.16, h - 22, `${kleur}-`),
    vl(x, -h, w, 17, 'glas'), licht(x, -h, w, 17, 'n'), vl(x + w * 0.34, -h + 36, w * 0.32, 30, 'glas'), licht(x + w * 0.34, -h + 36, w * 0.32, 30, 'n'),
    vl(x + w - 9, -h * 0.46, 3.4, 13, 'kozijn', 1.6), vl(x - 9, -5, w + 18, 5, 'dorpel'),
  ];
  if (luifel) uit.push(p(`M${x - 18} ${-h - 15}L${x + w + 10} ${-h - 15}L${x + w + 10} ${-h - 6}L${x - 26} ${-h - 6}Z`, `${muur}d`), vl(x - 14, -h - 22, w + 28, 8, 'kozijn'));
  return uit;
}

/** Een rijtjeshuis van 250 breed. Het sluit aan op zijn buren. [avond]: het licht in de twee kamers boven, in de dakkapel en beneden. */
export function rijtje(muur, dak, kleur, { spiegel = 0, kapel = 1, gordijn = [0, 0.35], avond = 'nulv' } = {}) {
  const x0 = -14, w = 279, X = (x, breed) => (spiegel ? 250 - x - breed : x), sx = X(18, 40), m = muur, d = dak;
  const uit = [
    vl(sx, -458, 38, 44, `${m}d`), vl(sx + 11, -458, 27, 44, m), vl(sx - 3, -462, 44, 7, 'kozijnd'),
    vl(x0, -296, w, 296, m), vl(x0, -296, w, 13, `${m}d`), vl(x0, -10, w, 10, `${m}d`),
    vl(x0, -426, w, 130, d), vl(x0, -426, w, 5, `${d}d`), [1, 2, 3, 4].map(q => vl(x0, -426 + 26 * q, w, 1.6, `${d}d@.55`)),
    vl(x0 - 3, -300, w + 6, 9, 'kozijn'), vl(x0 - 3, -291, w + 6, 3, 'kozijnd'),
  ];
  if (kapel) {
    const kx = X(84, 96);
    uit.push(vl(kx - 10, -384, 112, 88, `${d}d@.8`), vl(kx, -386, 98, 88, 'kozijn'), vl(kx - 6, -392, 110, 9, 'kozijnd'), raam(kx + 8, -374, 82, 62, { dorpel: 0, aan: avond[2] }));
  }
  uit.push(raam(X(26, 82), -262, 82, 88, { gordijn: gordijn[0], aan: avond[0] }), raam(X(146, 82), -262, 82, 88, { gordijn: gordijn[1], aan: avond[1] }), raam(X(24, 118), -128, 118, 98, { vak: 3, boven: 0.26, aan: avond[3] }), deur(X(178, 52), 52, 124, kleur, { muur: m }));
  return g({}, uit);
}

/** Een portiekflat met rustige balkons. [lagen]: hoeveel etages boven de begane grond, [avond]: het licht per woning, van beneden naar boven, eerst de slaapkamer en dan de kamer aan het balkon. */
export function portiek(muur, kleur, { lagen = 4, avond = 'uvnn unlv lvuu uvul' } = {}) {
  const E = 124, h = lagen * E + 30;
  const uit = [vl(0, -h, 372, h, muur), vl(-6, -h - 9, 384, 12, 'kozijnd'), vl(-6, -h - 9, 384, 6, 'kozijn'), vl(0, -h + 3, 372, 8, `${muur}d`), vl(152, -h + 3, 68, h - 3, 'kozijn@.45'), vl(0, -10, 372, 10, `${muur}d`)];
  for (let n = 0; n < lagen; n++) {
    const y = -30 - (n + 1) * E + 12, aan = avond.split(' ')[n];
    for (const [x, q] of [[14, 0], [232, 2]])
      uit.push(
        vl(x, y + 6, 126, 92, `${muur}d`), raam(x + 8, y + 16, 60, 60, { dorpel: 0, aan: aan[q] }), vl(x + 76, y + 14, 40, 80, 'kozijn'), vl(x + 80, y + 18, 32, 72, 'glas'), licht(x + 80, y + 18, 32, 72, aan[q + 1]),
        vl(x, y + 6, 126, 10, `${muur}d`), vl(x - 5, y + 62, 136, 38, 'kozijn'), vl(x - 5, y + 62, 26, 38, 'kozijnd'), vl(x - 7, y + 58, 140, 6, 'dorpel'), vl(x - 5, y + 100, 136, 4, 'kozijnd'),
      );
    if (n) uit.push(raam(168, y + 14, 36, 84, { vak: 1, boven: 0.5, dorpel: 0 }));
  }
  return g({}, uit, deur(160, 52, 124, kleur, { muur }));
}

/** Een nieuwbouwhuis: plat dak, grote ramen en een houten vlak. */
export function nieuw(muur, kleur, { hout = 1, avond = 'luv' } = {}) {
  const uit = [vl(0, -352, 246, 352, muur), vl(-5, -361, 256, 11, 'kozijnd'), vl(-5, -361, 256, 6, 'kozijn'), vl(0, -350, 246, 9, `${muur}d`), vl(0, -10, 246, 10, `${muur}d`)];
  if (hout) uit.push(vl(146, -341, 100, 154, 'hout'), vl(146, -341, 100, 9, 'hout-'), [1, 2, 3, 4].map(q => vl(146 + 20 * q, -341, 1.6, 154, 'hout-')));
  uit.push(raam(22, -320, 100, 116, { vak: 1, aan: avond[0] }), raam(162, -320, 66, 116, { vak: 1, gordijn: 0.3, aan: avond[1] }), raam(22, -146, 116, 118, { aan: avond[2] }), vl(8, -176, 230, 8, 'kozijn'), p('M-2 -168L238 -168L238 -160L2 -160Z', `${muur}d`), deur(170, 52, 124, kleur, { luifel: 0, muur }));
  return g({}, uit);
}

/** Een herenhuis aan de gracht: hoge ramen, een lijst langs het dak en een stoep van drie treden. */
export function herenhuis(muur, kleur, { gordijn = [0, 0.3, 0], avond = 'ulu nnu vv' } = {}) {
  const [hoog, midden, laag] = avond.split(' ');
  const uit = [vl(0, -496, 226, 496, muur), vl(0, -496, 20, 496, `${muur}d@.55`)];
  // de lijst
  uit.push(vl(-6, -512, 238, 10, 'kozijn'), vl(-10, -520, 246, 9, 'kozijn'), vl(-10, -511, 246, 2.4, 'kozijnd'), vl(0, -502, 226, 14, 'kozijn'), vl(0, -488, 226, 9, `${muur}d`));
  for (let i = 0; i < 9; i++) uit.push(vl(14 + i * 24, -500, 7, 10, 'kozijnd'));
  // dakkapel met een hijsbalk
  uit.unshift(vl(-2, -560, 230, 64, 'lei'), vl(-2, -560, 230, 4, 'leid'), vl(76, -588, 74, 78, 'kozijn'), vl(76, -588, 9, 78, 'kozijnd'), p('M68 -586L113 -612L158 -586Z', 'kozijn'), p('M68 -586L113 -612L104 -586Z', 'kozijnd'), raam(90, -576, 46, 58, { dorpel: 0, aan: 'u' }));
  [[-470, 116, 0], [-336, 128, 1]].forEach(([y, h, r]) => [20, 86, 152].forEach((x, i) => uit.push(raam(x, y, 54, h, { boven: 0.34, gordijn: r ? 0 : gordijn[i], aan: (r ? midden : hoog)[i] }))));
  uit.push(vl(0, -192, 226, 5, 'kozijn'), vl(0, -187, 226, 5, `${muur}d`), vl(0, -36, 226, 36, `${muur}d`), raam(20, -170, 54, 116, { boven: 0.34, aan: laag[0] }), raam(86, -170, 54, 116, { boven: 0.34, aan: laag[1] }));
  // de stoep en de deur
  uit.push(g({ y: -24 }, deur(160, 50, 134, kleur, { luifel: 0, muur })), vl(150, -168, 70, 7, 'kozijn'), vl(150, -161, 70, 3, 'kozijnd'));
  [0, 1, 2].forEach(i => uit.push(vl(150 - i * 7, -24 + i * 8, 70 + i * 7, 8, 'dorpel'), vl(150 - i * 7, -24 + i * 8, 70 + i * 7, 1.6, 'kozijn')));
  return g({}, uit);
}

/** Een vrijstaand huis met een puntgevel en een schuur eraan vast. */
export function vrijstaand(muur, kleur, { dak = 'pan' } = {}) {
  return g(
    {},
    vl(236, -128, 104, 128, `${muur}d`), vl(230, -138, 116, 11, 'kozijn'), vl(230, -127, 116, 3, 'kozijnd'), vl(250, -108, 78, 108, 'hout'), [1, 2, 3].map(i => vl(250 + i * 19.5, -108, 1.6, 108, 'hout-')), vl(250, -108, 78, 5, 'hout-'),
    vl(176, -330, 30, 60, `${muur}d`), vl(184, -330, 22, 60, muur), vl(172, -336, 38, 7, 'kozijnd'),
    p('M0 -178L118 -338L236 -178V0H0Z', muur), p('M0 -178L118 -338V-318L14 -178V0H0Z', `${muur}d`), vl(0, -10, 236, 10, `${muur}d`),
    p('M-16 -168L118 -352L252 -168L238 -160L118 -326L-2 -160Z', dak), p('M-16 -168L118 -352V-326L-2 -160Z', `${dak}d`),
    raam(84, -262, 68, 72, { gordijn: 0.3, aan: 'l' }), raam(24, -132, 104, 100, { vak: 2, boven: 0.26, aan: 'v' }), deur(160, 50, 124, kleur, { muur }),
  );
}

/** De winkel op de hoek: een grote ruit, een luifel in één kleur en twee kistjes fruit voor de deur. */
export function winkel(muur, kleur) {
  const kist = (x, f) => [vl(x, -30, 44, 22, 'hout'), vl(x, -30, 9, 22, 'hout-'), vl(x, -20, 44, 1.6, 'hout-'), [0, 1, 2, 3].map(i => [p(`M${x + 4 + i * 9.6} -30a5 5 0 0 1 9.6 0Z`, f), p(`M${x + 4 + i * 9.6} -30a5 5 0 0 1 3 -4.4V-30Z`, `${f}-`)]), vl(x + 3, -8, 5, 8, 'hout-'), vl(x + 36, -8, 5, 8, 'hout-')];
  const plank = (y, dingen) => [vl(34, y, 164, 3, 'hout'), dingen];
  return g(
    {},
    vl(-4, -414, 298, 12, 'kozijn'), vl(-4, -402, 298, 3, 'kozijnd'), vl(0, -402, 290, 402, muur), vl(0, -399, 290, 10, `${muur}d`), vl(0, -399, 16, 399, `${muur}d@.6`),
    raam(26, -368, 100, 104, { gordijn: 0.3, aan: 'l' }), raam(164, -368, 100, 104, { aan: 'u' }), vl(0, -10, 290, 10, `${muur}d`),
    // de pui
    vl(14, -214, 262, 214, kleur), vl(14, -214, 262, 34, `${kleur}`), vl(14, -182, 262, 4, `${kleur}-`), vl(26, -150, 180, 112, 'glas'), p('M26 -56L120 -150H162L26 -38Z', 'glasl'),
    plank(-66, [vl(48, -92, 16, 26, 'oker', 3), vl(68, -84, 14, 18, 'zalm', 2), vl(86, -88, 12, 22, 'mist', 2), vl(116, -80, 26, 14, 'boter', 4), vl(148, -90, 14, 24, 'blauw', 2), vl(166, -82, 18, 16, 'roest', 2)]),
    licht(26, -150, 180, 112, 'v', '.72'), vl(112, -150, 5, 112, kleur), vl(26, -150, 180, 7, 'glasd'), vl(20, -36, 192, 6, 'dorpel'),
    vl(220, -150, 46, 150, `${kleur}-`), vl(226, -144, 34, 92, 'glas'), p('M226 -76L252 -144H260V-134L226 -52Z', 'glasl'), licht(226, -144, 34, 92, 'v', '.72'), vl(252, -62, 3, 16, 'kozijn', 1.5), vl(214, -5, 58, 5, 'dorpel'),
    // de luifel
    p('M8 -184H282L292 -146H-2Z', 'creme'), p('M8 -184H60L54 -146H-2Z', 'creme-'), vl(-2, -146, 294, 11, kleur), vl(-2, -146, 60, 11, `${kleur}-`), p('M14 -135H276V-122H26Z', `${kleur}-`),
    g({ y: 2 }, kist(34, 'oker'), kist(88, 'zalm')),
  );
}

/** Het buurthuis: één laag, een groot dak, dubbele glazen deuren. De slinger hangt er het hele jaar. */
export function buurthuis(muur, kleur) {
  const vlag = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => {
    const x = 34 + i * 30, t = (i - 5) / 5, y = rond(-178 + 15 * (1 - t * t));
    return p(`M${x} ${y}H${x + 17}L${x + 8.5} ${y + 21}Z`, ['teal', 'oker', 'zalm', 'creme'][i % 4]);
  });
  return g(
    {},
    p('M-16 -192L46 -292H344L406 -192Z', 'leid'), p('M8 -192L62 -292H344L406 -192Z', 'lei'), [1, 2, 3].map(i => vl(2 + (3 - i) * 15.5, -292 + i * 25, 386 - (3 - i) * 31, 1.6, 'leid@.55')), vl(290, -326, 34, 44, `${muur}d`), vl(299, -326, 25, 44, muur), vl(286, -332, 42, 7, 'kozijnd'),
    vl(0, -186, 390, 186, muur), vl(-14, -196, 418, 10, 'kozijn'), vl(-14, -186, 418, 3, 'kozijnd'), vl(0, -183, 390, 11, `${muur}d`), vl(0, -10, 390, 10, `${muur}d`),
    raam(22, -138, 104, 98, { vak: 3, aan: 'v' }), raam(264, -138, 104, 98, { vak: 3, gordijn: 0.25, aan: 'v' }),
    vl(140, -156, 110, 156, 'kozijn'), vl(150, -146, 90, 146, kleur), vl(150, -146, 90, 6, `${kleur}-`), [156, 199].map(x => [vl(x, -132, 35, 112, 'glas'), p(`M${x} -44L${x + 24} -132H${x + 35}L${x} -20Z`, 'glasl'), licht(x, -132, 35, 112, 'v')]), vl(192, -78, 2.6, 18, 'kozijn', 1.3), vl(196, -78, 2.6, 18, 'kozijn', 1.3), vl(132, -5, 126, 5, 'dorpel'),
    vl(272, -26, 90, 20, 'hout'), vl(272, -26, 14, 20, 'hout-'), p('M274 -26C274 -44 290 -46 296 -38C302 -48 318 -46 322 -36C330 -46 346 -44 348 -34C356 -40 362 -32 360 -26Z', 'blad'), p('M274 -26C274 -44 290 -46 296 -38C290 -36 288 -30 290 -26Z', 'bladd'),
    p('M22 -180C120 -156 270 -156 368 -180', null, { k: 'donker@.5', w: 1.4 }), g({ r: [0, 'wind', 0.5], px: 195, py: -180 }, vlag),
  );
}

/** Een heg: een recht blok, zoals de buren hem knippen. */
export const heg = (w, h, bloem) =>
  g({}, p(`M0 0V${-h + 12}C0 ${-h + 3} 4 ${-h} 12 ${-h}H${w - 12}C${w - 4} ${-h} ${w} ${-h + 3} ${w} ${-h + 12}V0Z`, 'blad'), p(`M0 0V${-h + 12}C0 ${-h + 3} 4 ${-h} 12 ${-h}H20C14 ${-h + 4} 14 ${-h + 10} 14 0Z`, 'bladd'), vl(0, -5, w, 5, 'bladd'), bloem ? g({ o: [0, 'bloei', 1] }, bloem) : null);

/** Het gemeentehuis: vijf traveeën, een bordes, en een torentje met een vlag die waait. */
export function raadhuis(muur = 'gkrijt') {
  const w = 430, x0 = -w / 2, m = muur, uit = [];
  const vak = q => x0 + 25 + q * 80;
  // torentje
  uit.push(vl(-1.4, -476, 2.8, 54, 'metaal'), g({ sx: [0.9, 'wind', 0.14], r: [1, 'wind', -3], px: 1.4, py: -474 }, vl(1.4, -474, 40, 8, 'zalm'), vl(1.4, -466, 40, 8, 'wit'), vl(1.4, -458, 40, 8, 'kobalt')));
  uit.push(p('M-31 -372L0 -424L31 -372Z', 'grafiet'), p('M-31 -372L0 -424L-10 -372Z', 'grafietd'), vl(-27, -374, 54, 58, m), vl(-27, -374, 14, 58, `${m}d`), vl(-32, -377, 64, 7, 'kozijn'), vl(-32, -370, 64, 3, 'kozijnd'));
  uit.push(g({ x: 3, y: -346 }, p('M-14 0A14 14 0 1 1 14 0A14 14 0 1 1 -14 0Z', 'kozijnd'), p('M-12 0A12 12 0 1 1 12 0A12 12 0 1 1 -12 0Z', 'wit'), g({ r: [0, 'uurw', 1] }, vl(-1, -7, 2, 8, 'inkt')), g({ r: [0, 'minw', 1] }, vl(-0.7, -10, 1.4, 11, 'inkt'))));
  // dak en muur
  uit.push(p(`M${x0 - 8} -262L${x0 + 40} -322H${-x0 - 40}L${-x0 + 8} -262Z`, 'grafiet'), p(`M${x0 - 8} -262L${x0 + 40} -322H${x0 + 62}L${x0 + 30} -262Z`, 'grafietd'));
  uit.push(vl(x0, -256, w, 256, m), vl(x0, -256, w, 12, `${m}d`), vl(x0, -138, w, 5, 'kozijnd'), vl(x0, -12, w, 12, `${m}d`), vl(x0 - 9, -264, w + 18, 10, 'kozijn'), vl(x0 - 9, -254, w + 18, 3, 'kozijnd'));
  for (let q = 0; q < 5; q++) {
    uit.push(raam(vak(q) + 1, -228, 58, 78, { boven: 0.3, aan: 'unuul'[q] }));
    if (q !== 2) uit.push(raam(vak(q) + 1, -116, 58, 78, { boven: 0.3, aan: 'nu nv'[q] }));
  }
  // de middelste travee: een dubbele deur met een bordes
  uit.push(vl(-41, -134, 82, 134, 'kozijn'), vl(-41, -134, 10, 134, 'kozijnd'), vl(-49, -140, 98, 8, 'kozijn'), vl(-49, -132, 98, 3, 'kozijnd'), vl(-28, -124, 56, 16, 'glas'), licht(-28, -124, 56, 16, 'v'), vl(-28, -104, 56, 92, 'teal'), vl(-28, -104, 9, 92, 'teal-'), vl(-0.8, -104, 1.6, 92, 'teal-'));
  for (const x of [-19, 7]) uit.push(vl(x, -94, 13, 36, 'glas'), licht(x, -94, 13, 36, 'v'));
  uit.push(vl(-6, -58, 2, 14, 'kozijn', 1), vl(4, -58, 2, 14, 'kozijn', 1), vl(-52, -12, 104, 4.4, 'dorpel'), vl(-60, -8, 120, 4.4, 'dorpel'), vl(-68, -4, 136, 4.4, 'dorpel'), vl(-52, -8.2, 104, 1, 'kozijnd'), vl(-60, -4.2, 120, 1, 'kozijnd'));
  return g({}, uit);
}
