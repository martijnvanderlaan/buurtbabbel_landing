// doen.js: mensen die iets doen. Dit zijn de figuren die laten zien wat er in de buurt te doen is.
import { g, p, l, c, b } from './kern.js';
import { figuur, F } from './figuur.js';

import * as d from './ding.js';
const A1 = (o, r, u, na, bloot) =>
  g(
    { r },
    l('M0 0V14', o.mouw || o.trui, 6.6),
    g({ y: 14, r: u }, l('M0 0V10.6', bloot ? o.huid : o.mouw || o.trui, 6), na && na[0], c(0, 14.6, 3.5, o.huid), na && na[1]),
  );
const A2 = (o, r, u, na) =>
  g({ r }, l('M0 0V14', (o.mouw || o.trui) + '-', 6.6), g({ y: 14, r: u }, l('M0 0V10.6', (o.mouw || o.trui) + '-', 6), c(0, 14.6, 3.5, o.huid + '-'), na));
// zittend, van opzij: heup op (0,-H). Benen naar rechts.
const zitbeen = (o, z = 0) => {
  const rok = o.jas === 'jurk' || o.jas === 'rok',
    br = (rok ? o.huid : o.broek || 'donker') + (z ? '-' : ''),
    sc = (o.schoen || 'zwart') + (z ? '-' : '');
  return g(
    { x: z ? 2 : -1, y: -46.5 },
    l('M0 0H20', br, 7.8),
    g({ x: 20, r: z ? 6 : -4 }, l('M0 0V19', br, 6.4), g({ y: 23 }, p('M-3.8 -4.6H3C4.2 -2.8 8.8 -2 9.2 .5C9.4 1.7 8.6 2.1 7.6 2.1H-4C-4.8 2.1 -5.2 1.5 -5 .7Z', sc))),
  );
};
export const zittend = (o, st = {}) => figuur(o, { ...st, zit: 1, benen: [zitbeen(o, 1), zitbeen(o)] });
const kopje = (k = 'wit') => g({}, b(-4, -5, 8, 7, 2, k), l('M4 -3C7 -3 7 0 4 0', k, 1.3));
const krant = g(
  {},
  p('M-13 -13L0 -10L13 -13V9L0 12L-13 9Z', 'wit'),
  p('M0 -10L13 -13V9L0 12Z', 'wit-'),
  b(-10, -8, 7.6, 5, 0.6, 'teal'),
  l('M-10 0L-3 1.4M-10 3.4L-3 4.8M3 -6L10 -7.6M3 -2.6L10 -4.2M3 .8L10 -.8M3 4.2L10 2.6', 'metaal@.7', 1),
);
export const lezer = (o = F.henk) => g({}, g({ x: -4, y: 21 }, zittend(o, { arm2: A2(o, -40, -52), arm1: A1(o, -34, -62, [g({ y: 17, x: 2, r: 96 }, krant)]) })));
export const koffie = (o, z = 1) =>
  g(
    { sx: z },
    g(
      { y: 17 },
      zittend(o, {
        arm2: A2(o, -30, -40),
        arm1: g(
          { r: [-38, 'slok', -14] },
          l('M0 0V14', o.mouw || o.trui, 6.6),
          g({ y: 14, r: [-58, 'slok', -44] }, l('M0 0V10.6', o.mouw || o.trui, 6), c(0, 14.6, 3.5, o.huid), g({ y: 18, r: 100 }, kopje('teal'))),
        ),
      }),
    ),
  );
export const gieter = (o = F.piet) =>
  figuur(o, {
    a10: 0,
    arm2: A2(o, -10, -14),
    arm1: A1(o, -48, -22, [
      null,
      g(
        { y: 16, r: [62, 'giet', 12] },
        p('M-9 -6H8L6 8H-7Z', 'blauw'),
        l('M8 -3L21 -11M-9 -4C-16 -4 -16 6 -8 6', 'blauw', 2.4),
        p('M19 -14L25 -10L22 -6Z', 'blauw-'),
        g({ o: [0.2, 'tik', 0.8] }, l('M25 -8C30 -4 32 4 32 14M24 -7C28 -2 29 6 28 15M27 -10C34 -6 37 2 37 12', '*#D6F1F8@.95', 1.5)),
      ),
    ]),
  });
export const schilder = (o = F.win) =>
  g(
    {},
    l('M-6 0L4 -88M22 0L12 -88', 'hout', 3.4),
    l('M-4 -18H20M-2 -36H18M0 -54H16M2 -72H14', 'hout-', 3),
    g(
      { x: 6, y: -36 },
      figuur(o, {
        arm2: A2(o, -24, -40, g({ y: 15, r: 64 }, l('M-5 5C-5 -3 5 -3 5 5', 'metaal', 1.3), b(-6.4, 4, 12.8, 11, 2, 'metaal'), b(-6.4, 3, 12.8, 4, 1, 'zalm'))),
        arm1: g(
          { r: [-118, 'kwast', 14] },
          l('M0 0V14', o.trui, 6.6),
          g({ y: 14, r: [-18, 'kwast', 16] }, l('M0 0V10.6', o.trui, 6), g({ y: 15 }, l('M0 0V12', 'hout', 2.2), b(-3, 11, 6, 8, 1.4, 'zalm')), c(0, 14.6, 3.5, o.huid)),
        ),
      }),
    ),
  );
export const post = (o = F.ella) =>
  figuur(
    { ...o, trui: 'zalm', broek: 'kobalt', kraag: 'overhemd', trui2: 'wit', haar: 'pet', pet: 'kobalt' },
    {
      tas: 'kobalt',
      arm1: g({ r: [0, 'a1', 1] }, A1({ ...o, trui: 'zalm' }, 0, -30, [g({ y: 18, r: 20 }, b(-7, -4, 14, 9, 1, 'wit'), l('M-7 -4L0 1.6L7 -4', 'wit-', 1))])),
    },
  );
export const wagen = (o = F.mei) =>
  g(
    {},
    g(
      { x: 34 },
      g({ x: -15, y: -9 }, { ...c(0, 0, 8), k: 'donker', w: 2.4 }),
      g({ x: 14, y: -9 }, { ...c(0, 0, 8), k: 'donker', w: 2.4 }),
      l('M-15 -9L10 -34M14 -9L-12 -34M-14 -36L-26 -56', 'metaal', 2.6),
      p('M-20 -46H22C22 -30 12 -24 0 -24C-12 -24 -20 -30 -20 -46Z', 'teal'),
      p('M-20 -46H-10C-10 -34 -8 -28 -4 -24.4C-14 -26 -20 -34 -20 -46Z', 'teal-'),
      p('M22 -46H0C0 -60 8 -66 14 -66C20 -66 22 -56 22 -46Z', 'zee'),
      c(-5, -49, 5.4, 'h2'),
      p('M-10.6 -50A5.4 5.4 0 0 1 .4 -50Z', 'boter'),
    ),
    figuur(o, { arm2: A2(o, -44, -20), arm1: A1(o, -40, -22) }),
  );
export const rollator = (o = F.bep) =>
  g(
    {},
    g(
      { x: 25 },
      c(-9, -5, 5, 'donker'),
      c(13, -5, 5, 'donker'),
      l('M-9 -5L-2 -46M13 -5L4 -46M-5 -24H8', 'kobalt', 3),
      l('M-2 -46L-12 -48', 'donker', 3.4),
      b(-8, -33, 20, 11, 3, 'boter'),
    ),
    figuur(o, { arm2: A2(o, -28, -22), arm1: A1(o, -24, -26) }),
  );
export const rolstoel = (o = F.dwight) =>
  g(
    {},
    g({ x: 0, y: 14 }, zittend(o, { arm2: null, arm1: g({ r: [-6, 'duw', 18] }, A1(o, -8, -34)) })),
    b(-13, -52, 5, 30, 2, 'donker'),
    b(-10, -30, 30, 5, 2, 'donker'),
    { ...c(-2, -19, 18), k: 'donker', w: 3 },
    { ...c(-2, -19, 14), k: 'metaal', w: 1.4 },
    g({ x: -2, y: -19, r: [0, 'wiel', 1] }, l('M-14 0H14M0 -14V14M-10 -10L10 10M-10 10L10 -10', 'metaal@.7', 0.9)),
    c(-2, -19, 2.6, 'teal'),
    c(25, -5, 5, 'donker'),
    l('M19 -28L25 -6M20 -4H30', 'donker', 2.6),
  );
// twee kinderen en een bal: param 'bal' -1..1 en 'balh' hoogte
export const voetbal = (z = 1) =>
  g(
    {},
    g({ x: -46 }, figuur({ ...F.sem, sok: 'wit' })),
    g({ x: 46, sx: -1 }, figuur({ ...F.noor, sok: 'wit' })),
    g({ x: [0, 'bal', 28], y: [-6, 'balh', -26] }, g({ r: [0, 'bal', 300] }, d_bal())),
  );
const d_bal = (r = 6) =>
  g(
    { s: r / 6 },
    c(0, 0, 6, 'wit'),
    p('M0 -2.6L2.5 -.8L1.5 2.1H-1.5L-2.5 -.8Z', 'inkt'),
    l('M0 -2.6V-5.6M2.5 -.8L5.2 -1.8M1.5 2.1L3.4 4.6M-1.5 2.1L-3.4 4.6M-2.5 -.8L-5.2 -1.8', 'inkt', 0.9),
  );
export const bal = d_bal;
export const hinkel = () =>
  g(
    {},
    g(
      { y: 4 },
      [
        [-60, 0],
        [-34, 0],
        [-8, 0],
        [18, 0],
        [44, 0],
      ].map(([x], i) => p(`M${x} -2L${x + 6} -9H${x + 27}L${x + 24} -2Z`, null, { k: 'wit@.95', w: 1.7 })),
    ),
    g({ x: -20, y: [0, 'hup', -16] }, figuur({ ...F.noor, trui: 'zalm' }, {})),
  );
export const yoga = (o = F.priya) =>
  g(
    {},
    b(-40, -3, 80, 5, 2.4, 'lila'),
    figuur(
      { ...o, jas: 'kort', broek: 'teal' },
      { arm2: g({ x: 6, y: 1, r: [-150, 'adem', 5] }, A2(o, 0, -38)), arm1: null, achter: g({ x: -7, y: -72, r: [150, 'adem', -5] }, A1(o, 0, 38)) },
    ),
  );
export const plakker = (o = F.dwight) => figuur(o, { arm2: A2(o, -96, -30), arm1: g({ r: [-120, 'kwast', 8] }, A1(o, 0, -16)) });
export const teller = (o = F.joost) =>
  figuur(o, { arm2: A2(o, -34, -70, g({ y: 18, r: 100 }, b(-9, -7, 18, 14, 1.6, 'boter'), l('M-5 -3H5M-5 1H3', 'metaal', 1.2))), arm1: A1(o, -52, -74) });
export const roerder = (o = F.ayse) =>
  g(
    {},
    figuur(o, { arm2: A2(o, -26, -46), arm1: g({ r: [-46, 'roer', 7] }, A1(o, 0, -52, [l('M0 14L14 26', 'hout', 2.4)])) }),
    g(
      { x: 28, y: -64 },
      b(-17, -4, 34, 24, 5, 'teal'),
      p('M-17 1A5 5 0 0 1 -12 -4H-8V20H-12A5 5 0 0 1 -17 15Z', 'diep'),
      b(-20, -7, 40, 5, 2.4, 'zee'),
      l('M-20 3H-25M20 3H25', 'diep', 3),
      g({ o: [0.55, 'tik', 0.3], y: [0, 'tik', -2] }, l('M-8 -14C-12 -20 -4 -24 -8 -31M2 -14C-2 -20 6 -24 2 -31M11 -14C7 -20 15 -24 11 -31', '*wit@.8', 2.4)),
    ),
    g({ x: 28 }, d.tafel(56)),
  );
export const praten = (a = F.ruud, q = F.bep) =>
  g(
    {},
    g({ x: -15 }, figuur(a, { arm2: A2(a, 8, -10), arm1: g({ r: [-30, 'tik', 8] }, A1(a, 0, -70)) })),
    g({ x: 17, sx: -1 }, figuur(q, { arm2: A2(q, 6, -20), arm1: A1(q, -22, -84) })),
  );
