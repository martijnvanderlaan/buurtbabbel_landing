// figuur.js: hele mensen op straat. Voeten op (0,0), lopen naar rechts. Zelfde hoofden als over de schutting.
import { g, p, l, c, b, clip } from './kern.js';
import { hoofd, BUREN } from './mens.js';
const K = 0.47; // hoofd op straatmaat
const been = (d, k, f, sch, o = {}) =>
  g(
    { r: [o.d0 || 0, d, 1] },
    l('M0 0V22', f, 7.8),
    g(
      { y: 22, r: [o.k0 || 0, k, 1] },
      l('M0 0V18', o.bloot ? o.bloot : f, o.bloot ? 5.4 : 6.6),
      o.sok && l('M0 14V18', o.sok, 5.8),
      g({ y: 22 }, p('M-3.8 -4.6H3C4.2 -2.8 8.8 -2 9.2 .5C9.4 1.7 8.6 2.1 7.6 2.1H-4C-4.8 2.1 -5.2 1.5 -5 .7Z', sch), b(-4.8, 1.1, 14.2, 1.9, 0.95, '*wit@.85')),
    ),
  );
const arm = (a, u, m, h, o = {}, ...hou) =>
  g({ r: [o.a0 || 0, a, 1] }, l('M0 0V14', m, 6.6), g({ y: 14, r: [o.u0 || 0, u, 1] }, l('M0 0V10.4', o.bloot ? h : m, o.bloot ? 5.2 : 6), c(0, 14.6, 3.5, h), hou));
const LIJF = {
  kort: [
    'M-9.4 -75.4C-10.8 -66 -9.6 -54 -9.6 -43.6C-4 -41.4 4 -41.4 9.6 -43.6C9.6 -54 10.8 -66 9.4 -75.4C6.8 -79.4 -6.8 -79.4 -9.4 -75.4Z',
    'M-9.4 -75.4C-10.8 -66 -9.6 -54 -9.6 -43.6C-8 -43 -6.6 -42.6 -5 -42.3C-5.4 -54 -5.6 -68 -4.4 -78.2C-6.8 -77.8 -8.4 -76.8 -9.4 -75.4Z',
  ],
  lang: [
    'M-9.4 -75.4C-10.6 -62 -12 -44 -13.8 -25.6C-5 -23.8 5 -23.8 13.8 -25.6C12 -44 10.6 -62 9.4 -75.4C6.8 -79.4 -6.8 -79.4 -9.4 -75.4Z',
    'M-9.4 -75.4C-10.6 -62 -12 -44 -13.8 -25.6C-11.6 -25 -9.4 -24.7 -7.2 -24.5C-6.2 -44 -5.8 -64 -4.4 -78.2C-6.8 -77.8 -8.4 -76.8 -9.4 -75.4Z',
  ],
  jurk: [
    'M-8.8 -75.4C-10 -67 -9 -59 -9.2 -54C-12 -43 -15 -33 -16.8 -24.6C-8 -21.4 8 -21.4 16.8 -24.6C15 -33 12 -43 9.2 -54C9 -59 10 -67 8.8 -75.4C6.4 -79.2 -6.4 -79.2 -8.8 -75.4Z',
    'M-8.8 -75.4C-10 -67 -9 -59 -9.2 -54C-12 -43 -15 -33 -16.8 -24.6C-14.2 -23.6 -11.4 -23 -8.6 -22.6C-6.6 -36 -4.6 -58 -4 -78C-6.4 -77.6 -7.8 -76.8 -8.8 -75.4Z',
  ],
};
// o = een buur (zelfde opties), aangevuld met broek, schoen, jas ('kort'|'lang'|'rok'|'jurk'), klein (kind)
export function figuur(o, st = {}) {
  const h = o.huid,
    H = hoofd(o),
    m = o.mouw || o.trui,
    br = o.broek || 'donker',
    sc = o.schoen || 'zwart',
    rok = o.jas === 'rok' || o.jas === 'jurk';
  const bl = rok ? h : null,
    kd = { x: [1.2, 'buk', 4], y: o.kind ? -95 : -92.6, s: o.kind ? 0.6 : 0.455, r: [0, 'kantel', 9, 'praat', 1.2], py: 18 };
  const [lijfje, sch] = LIJF[o.jas === 'rok' ? 'kort' : o.jas || 'kort'];
  const pat =
    o.patroon === 'streep'
      ? [-71, -64, -57, -50].map(y => b(-20, y, 40, 2.9, 0, o.trui2))
      : o.patroon === 'blok'
        ? [[-8, -1.6, 5].map(x => b(x, -84, 2.4, 60, 0, o.trui2 + '@.55')), [-71, -63, -55, -47].map(y => b(-20, y, 40, 2.4, 0, o.trui2 + '@.55'))]
        : o.patroon === 'stip' || o.patroon === 'bloem'
          ? [-7, -0.4, 6, 12.6].flatMap((x, i) => [-73, -64, -55, -46, -37, -28].map(y => c(x, y + (i % 2 ? 4 : 0), 1.35, o.trui2)))
          : o.patroon === 'hes'
            ? [b(-6.4, -84, 3.2, 44, 0, 'boter'), b(3.6, -84, 3.2, 44, 0, 'boter'), b(-20, -59, 40, 3.6, 0, 'boter')]
            : null;
  const been2 = st.zit ? null : been('d2', 'k2', bl || br + '-', sc + '-', { bloot: bl && bl + '-', sok: o.sok }),
    been1 = st.zit ? null : been('d1', 'k1', bl || br, sc, { bloot: bl, sok: o.sok });
  return g(
    { y: [0, 'dein', -1], ...(o.kind ? { s: 0.7 } : o.oud ? { r: 3, py: 0 } : {}) },
    st.achter,
    g({ x: 0.6, y: -73.4, r: [st.a20 || 0, 'a2', 1] }, st.arm2 !== undefined ? st.arm2 : arm('nul', 'u2', m + '-', h + '-', {}, st.hand2)),
    been2 && g({ x: 1.8, y: -46.5 }, been2),
    been1 && g({ x: -1.8, y: -46.5 }, been1),
    st.benen,
    g(
      { py: -46, r: [0, 'buk', 14] },
      g(kd, H.achter),
      b(-3.2, -86, 6.4, 11, 3.2, h + '-'),
      o.jas === 'rok' && [
        p('M-9.4 -48C-12 -39 -14 -32 -15 -24.6C-7 -21.6 7 -21.6 15 -24.6C14 -32 12 -39 9.4 -48Z', o.rok || br),
        p('M-9.4 -48C-12 -39 -14 -32 -15 -24.6C-12.6 -23.7 -10 -23.1 -7.4 -22.8C-6.6 -32 -5.6 -41 -4.6 -48Z', (o.rok || br) + '-'),
      ],
      p(lijfje, o.trui),
      pat && clip(lijfje, pat),
      p(sch, o.trui + (pat ? '-@.5' : '-')),
      o.kraag === 'overhemd' && p('M-5 -78L0 -72L5 -78L3.2 -81H-3.2Z', o.trui2 || '*wit'),
      o.kraag === 'capuchon' && p('M-8 -76.6C-6.4 -81.6 6.4 -81.6 8 -76.6C5.6 -72 -5.6 -72 -8 -76.6Z', o.trui + '-'),
      o.schort && [p('M-6 -69H6L7.6 -44V-28H-7.6V-44Z', o.schort), l('M-6 -69L-4 -79M6 -69L4 -79', o.schort, 1.3), b(-4.6, -46, 9.2, 7, 1.4, o.schort + '-')],
      st.tas && p('M-13 -52H-1L1 -38H-15Z', st.tas),
      st.tas && l('M-11 -52C-9 -62 -4 -68 1 -74', st.tas + '-', 1.7),
      st.arm1 === undefined ? g({ x: -0.6, y: -73, r: [st.a10 || 0, 'a1', 1] }, arm('nul', 'u1', m, h, {}, st.hand)) : null,
      o.sjaal &&
        g(
          { als: 'winter' },
          p('M1 -75L8 -57L2.4 -55L-3 -74.6Z', o.sjaal + '-'),
          l('M3.6 -58.2L4.6 -54M6.4 -59.2L7.6 -55.2', o.sjaal, 1),
          p('M-8.6 -80.6C-5 -76 5 -76 8.6 -80.6C10.6 -76.6 8 -71.6 0 -71C-8 -71.6 -10.6 -76.6 -8.6 -80.6Z', o.sjaal),
        ),
      g(kd, H.kop),
      st.voor,
      st.arm1 && g({ x: -0.6, y: -73, r: [st.a10 || 0, 'a1', 1] }, st.arm1),
    ),
    st.na,
  );
}

// ---------- fiets ----------
const wiel = (x, r = 17) =>
  g(
    { x, y: -r },
    { ...c(0, 0, r), k: 'donker', w: 2.8 },
    { ...c(0, 0, r - 2.6), k: 'metaal@.7', w: 1 },
    g(
      { r: [0, 'wiel', 1] },
      l(
        [0, 30, 60, 90, 120, 150]
          .map(a => {
            const q = (a * Math.PI) / 180,
              z = r - 3;
            return `M${(-z * Math.cos(q)).toFixed(1)} ${(-z * Math.sin(q)).toFixed(1)}L${(z * Math.cos(q)).toFixed(1)} ${(z * Math.sin(q)).toFixed(1)}`;
          })
          .join(''),
        'metaal@.6',
        0.7,
      ),
    ),
    c(0, 0, 2.2, 'donker'),
  );
const pedaal = z =>
  g({ x: -1, y: -18, r: [z ? 180 : 0, 'crank', 1] }, l('M0 0V7', 'metaal', 2.2), g({ y: 7, r: [z ? -180 : 0, 'crank', -1] }, b(-4, -1.2, 8, 2.4, 1.2, 'donker')));
export function fiets(kl = 'teal', o = {}) {
  return {
    achter: [pedaal(1)],
    voor: [
      wiel(-25),
      wiel(26),
      l('M-25 -17L-1 -18L-10 -44M-25 -17L-9 -40', kl, 3),
      l('M-1 -18C6 -20 12 -30 20 -47', kl, 3.4),
      l('M26 -17L19 -54', kl, 3),
      l('M19 -54C15 -57 11 -57 8 -55', 'metaal', 2.4),
      b(4, -57, 7, 3.6, 1.8, 'donker'),
      p('M-42 -19A18 18 0 0 1 -22 -35.6', null, { k: kl + '-', w: 2.6 }),
      p('M9.4 -23A18 18 0 0 1 32 -34', null, { k: kl + '-', w: 2.6 }),
      b(-18, -47.4, 15, 4.4, 2.2, 'bruin'),
      l('M-10 -44L-9.4 -40', 'metaal', 2.4),
      o.krat && [b(14, -60, 24, 15, 2.4, o.krat), b(14, -60, 24, 15, 2.4, null, { k: o.krat + '-', w: 1.4 }), l('M15 -55H37M15 -50H37', o.krat + '-', 1.2)],
      o.drager && l('M-24 -38H-42M-38 -38L-26 -18', 'metaal', 2),
      c(33, -44, 2.6, '*boter'),
      pedaal(0),
    ],
  };
}
// benen op de pedalen: hoeken komen uit de regelaar (fd1,fk1,fd2,fk2)
const trap = (o, z) => {
  const bl = o.jas === 'rok' || o.jas === 'jurk',
    br = (bl ? o.huid : o.broek || 'donker') + (z ? '-' : ''),
    sc = (o.schoen || 'zwart') + (z ? '-' : '');
  return g(
    { x: -9, y: -47, r: [0, z ? 'fd2' : 'fd1', 1] },
    l('M0 0V22', br, 7.8),
    g(
      { y: 22, r: [0, z ? 'fk2' : 'fk1', 1] },
      l('M0 0V18', br, 6.4),
      g({ y: 22, r: [0, z ? 'fv2' : 'fv1', 1] }, p('M-4 -4.6H3.4C4.6 -2.8 8.6 -2 9 .6C9.2 1.8 8.4 2.2 7.4 2.2H-4.2C-5 2.2 -5.4 1.6 -5.2 .8Z', sc)),
    ),
  );
};
export function fietser(o, f = {}) {
  const F = fiets(f.kleur || 'teal', f),
    m = o.mouw || o.trui,
    h = o.huid;
  const lijf = figuur(o, {
    zit: 1,
    arm2: g({ r: -48 }, l('M0 0V14', m + '-', 7), g({ y: 14, r: -16 }, l('M0 0V12', m + '-', 6.4), c(0, 15, 3.5, h + '-'))),
    arm1: g({ r: -44 }, l('M0 0V14', m, 7.2), g({ y: 14, r: -20 }, l('M0 0V12', m, 6.6), c(0, 15.4, 3.7, h))),
  });
  return g({ y: [0, 'dein', -0.5] }, f.achterop, F.achter, trap(o, 1), g({ x: -9, y: -1 }, g({ r: 6, py: -46 }, lijf)), f.krat && f.inhoud, F.voor, trap(o, 0), f.na);
}
export function bakfiets(o, kids = []) {
  const m = o.trui,
    h = o.huid,
    lijf = figuur(o, { zit: 1, arm2: null, arm1: g({ r: -46 }, l('M0 0V14', m, 7.2), g({ y: 14, r: -18 }, l('M0 0V12', m, 6.6), c(0, 15.4, 3.7, h))) });
  return g(
    { y: [0, 'dein', -0.5] },
    pedaal(1),
    trap(o, 1),
    g({ x: -9, y: -1 }, g({ r: 4, py: -46 }, lijf)),
    wiel(-25),
    g({ x: 78, y: 0 }, wiel(0, 13)),
    l('M-25 -17L-1 -18L-10 -44M-1 -18L18 -16M19 -50L15 -16H74', 'teal', 3.4),
    l('M19 -50C15 -53 11 -53 8 -51', 'metaal', 2.4),
    b(-18, -47.4, 15, 4.4, 2.2, 'bruin'),
    p('M-42 -19A18 18 0 0 1 -22 -35.6', null, { k: 'diep', w: 2.6 }),
    kids.map((k, i) =>
      g(
        { x: 36 + i * 21, y: -26, s: 0.84 },
        g(
          { y: [0, 'dein', i ? 1.6 : -1.4] },
          g({ y: -30, s: K, r: [i ? 4 : -4, 'kantel', 6] }, hoofd(k).achter),
          p('M-9 8C-10 -10 -8 -18 -4 -19H4C8 -18 10 -10 9 8Z', k.trui),
          g({ y: -30, s: K, r: [i ? 4 : -4, 'kantel', 6] }, hoofd(k).kop),
        ),
      ),
    ),
    p('M22 -36H76L70 -10H28Z', 'hout'),
    p('M22 -36H76L75.4 -33H22.7Z', 'hout+'),
    p('M22 -36L28 -10H38L33 -36Z', 'hout-'),
    [
      [44, 0],
      [50, 0],
      [56, 0],
    ].map(([x], i) => c(x, -23, 1.9, 'diep')),
    trap(o, 0),
    pedaal(0),
  );
}

export const F = {
  // straatkleding bij de buren
  bep: { ...BUREN.bep, oud: 1, jas: 'rok', broek: 'pruim', rok: 'pruim', schoen: 'bruin' },
  ruud: { ...BUREN.ruud, broek: 'kobalt' },
  yas: { ...BUREN.yas, jas: 'lang', broek: 'zwart' },
  dwight: { ...BUREN.dwight, broek: 'zwart', schoen: 'wit' },
  noor: { ...BUREN.noor, broek: 'teal', schoen: 'zalm' },
  mei: { ...BUREN.mei, broek: 'zwart', schoen: 'wit' },
  piet: { ...BUREN.piet, broek: 'bruin', schoen: 'bladd' },
  ayse: { ...BUREN.ayse, jas: 'jurk', schort: 'wit', schoen: 'teal' },
  sem: { ...BUREN.sem, broek: 'zalm', schoen: 'wit' },
  joost: { ...BUREN.joost, broek: 'donker', schoen: 'bruin' },
  priya: { ...BUREN.priya, jas: 'jurk', schoen: 'zalm' },
  ella: { ...BUREN.ella, broek: 'zwart', schoen: 'zalm' },
  win: { ...BUREN.win, jas: 'jurk', schoen: 'zon' },
  henk: { ...BUREN.henk, broek: 'lei', schoen: 'bruin' },
};
