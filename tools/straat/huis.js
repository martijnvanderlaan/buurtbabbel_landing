// huis.js: gewone Nederlandse huizen. Kozijnen toon op toon, geen witte randen, overdag lucht in het glas.
import { g, p, l, c, b, clip, rr, toeval } from './kern.js';
import { hoofd, BUREN } from './mens.js';

// lamp aan: verschilt per raam in kleur en in tijd. n = nummer van het raam
const LAMP = ['*#FFDFA0', '*#FFE9C4', '*#B9D9FF', '*#FFD08A', '*#F6B8E4', '*#FFE3B0'];
const aan = (n, vorm) => {
  const u = ((n * 37) % 100) / 100;
  return u > 0.62 ? null : g({ o: [-0.2 - u * 1.6, 'lamp', 2.6] }, vorm(LAMP[(n * 7) % 6]));
};
let teller = 0;

export function plant(x, y, k = 'blad', s = 1, soort = 0) {
  return g(
    { x, y, s },
    soort === 1
      ? [
          [-4, -10, -26],
          [4, -11, 24],
          [0, -15, 0],
        ].map(([a, q, r], i) => g({ x: a, y: q, r }, p('M0 9C-5.4 3 -4.6 -6 0 -10C4.6 -6 5.4 3 0 9Z', i === 2 ? k + '+' : k)))
      : soort === 2
        ? [l('M0 -4V-20M0 -10L-6 -17M0 -13L6 -21', k, 2.2), c(-6, -18, 3.4, k), c(6, -22, 3.8, k + '+'), c(0, -23, 4, k)]
        : [c(-4.6, -9, 5.4, k), c(4.8, -9.6, 5.6, k + '+'), c(0, -13.6, 6, k)],
    p('M-6 -5H6L4.6 4A2 2 0 0 1 2.6 5.6H-2.6A2 2 0 0 1 -4.6 4Z', soort === 1 ? 'zalm' : soort === 2 ? 'wit-' : 'perzik-'),
  );
}
// raam: x,y linksboven. o: kz kozijnkleur, soort 'enkel'|'dubbel'|'klep'|'drie', gordijn, binnen (vorm), markies [kleur, kleur], bak
export function raam(x, y, w, h, o = {}) {
  const k = o.kz || 'creme',
    n = teller++,
    d = o.dik || 3.4,
    bl = o.soort === 'klep' ? h * 0.26 : 0,
    iw = w - 2 * d,
    ih = h - 2 * d;
  const glas = (gx, gy, gw, gh) =>
    clip(
      rr(gx, gy, gw, gh, 1.2),
      b(gx, gy, gw, gh, 0, o.glas || 'glas'),
      p(`M${gx + gw * 0.1} ${gy + gh}L${gx + gw * 0.62} ${gy}H${gx + gw * 0.92}L${gx + gw * 0.4} ${gy + gh}Z`, 'glasl@.75'),
    );
  const stijl =
    o.soort === 'dubbel'
      ? [b(x + w / 2 - d * 0.45, y + d, d * 0.9, ih, 0, k)]
      : o.soort === 'drie'
        ? [b(x + w / 3 - d * 0.45, y + d, d * 0.9, ih, 0, k), b(x + (w * 2) / 3 - d * 0.45, y + d, d * 0.9, ih, 0, k)]
        : [];
  const pad = rr(x + d, y + d, iw, ih, 1.2);
  return g(
    {},
    b(x, y, w, h, 2.4, k),
    glas(x + d, y + d, iw, ih),
    aan(n, L => b(x + d, y + d, iw, ih, 1.2, L)),
    clip(
      pad,
      o.gordijn && [
        p(
          `M${x + d} ${y + d}H${x + d + iw * 0.3}C${x + d + iw * 0.28} ${y + h * 0.5} ${x + d + iw * 0.2} ${y + h * 0.8} ${x + d + iw * 0.17} ${y + h}H${x + d}Z`,
          o.gordijn,
        ),
        p(
          `M${x + w - d} ${y + d}H${x + w - d - iw * 0.3}C${x + w - d - iw * 0.28} ${y + h * 0.5} ${x + w - d - iw * 0.2} ${y + h * 0.8} ${x + w - d - iw * 0.17} ${y + h}H${x + w - d}Z`,
          o.gordijn + '-',
        ),
      ],
      o.lamel && [0.1, 0.22, 0.34, 0.46].map(q => b(x + d, y + d + ih * q, iw, 2, 0, 'wit@.7')),
      o.binnen && g({ x: x + w / 2, y: y + h - d }, o.binnen),
      g({ o: [0.16, 'lamp', -0.16] }, p(`M${x + d} ${y + d}H${x + w - d}V${y + d + ih * 0.16}L${x + d} ${y + d + ih * 0.34}Z`, 'inkt')),
    ),
    bl ? b(x + d, y + bl, iw, d * 0.8, 0, k) : null,
    stijl,
    b(x - 2.4, y + h - 1.6, w + 4.8, 4.6, 1.6, k + '-'),
    o.bak && [
      Array.from({ length: Math.round(w / 9) }, (_, i) => c(x + 5 + (i * (w - 10)) / (Math.round(w / 9) - 1), y + h - 5 - (i % 2) * 3, 5.6, i % 2 ? 'blad' : 'bladl')),
      Array.from({ length: Math.round(w / 12) }, (_, i) =>
        c(x + 8 + (i * (w - 16)) / Math.max(1, Math.round(w / 12) - 1), y + h - 8.6 - (i % 3) * 2, 2.5, ['roze', 'zalm', 'wit'][(i + n) % 3]),
      ),
      b(x - 1, y + h - 2.4, w + 2, 9, 2.6, o.bak),
    ],
    o.markies && markies(x - 5, y - 4, w + 10, h * 0.46, ...o.markies),
  );
}
// zonnescherm met strepen
export function markies(x, y, w, h, a = 'teal', q = 'wit') {
  const n = Math.max(4, Math.round(w / 13)),
    s = w / n;
  return g(
    {},
    Array.from({ length: n }, (_, i) => p(`M${x + i * s} ${y}H${x + (i + 1) * s}V${y + h}A${s / 2} ${s / 2} 0 0 1 ${x + i * s} ${y + h}Z`, i % 2 ? q : a)),
    b(x, y + h - 1.6, w, 1.6, 0, 'inkt@.12'),
    b(x - 1, y - 2.6, w + 2, 5, 2.4, a + '-'),
  );
}
export function deur(x, y, w, h, o = {}) {
  // y = onderkant
  const k = o.kleur || 'teal',
    kz = o.kz || 'creme';
  const n = teller++;
  return g(
    {},
    b(x - 4, y - h - 4, w + 8, h + 4, 3, kz),
    o.boven && [b(x, y - h, w, 17, 1.4, 'glas'), aan(n, L => b(x, y - h, w, 17, 1.4, L))],
    b(x, y - h + (o.boven ? 20 : 0), w, h - (o.boven ? 20 : 0), 2, k),
    p(`M${x} ${y}V${y - h + (o.boven ? 22 : 2)}H${x + w * 0.2}V${y}Z`, k + '-'),
    o.ruit === 'rond'
      ? [c(x + w * 0.56, y - h * 0.62, w * 0.19, 'glas'), aan(n + 3, L => c(x + w * 0.56, y - h * 0.62, w * 0.19, L))]
      : o.ruit === 'lang'
        ? [b(x + w * 0.62, y - h * 0.84, w * 0.18, h * 0.62, 1.4, 'glas'), aan(n + 3, L => b(x + w * 0.62, y - h * 0.84, w * 0.18, h * 0.62, 1.4, L))]
        : [b(x + w * 0.32, y - h * 0.8, w * 0.5, h * 0.28, 1.6, 'glas'), aan(n + 3, L => b(x + w * 0.32, y - h * 0.8, w * 0.5, h * 0.28, 1.6, L))],
    b(x + w * 0.36, y - h * 0.4, w * 0.4, 4, 1.4, k + '-'),
    c(x + w * 0.86, y - h * 0.44, 2.6, 'zon'),
    b(x - 5, y - 3.6, w + 10, 4, 1, 'kant-'),
  );
}
const bakstenen = (r, x, y, w, h, k, n) =>
  Array.from({ length: n }, () => {
    const bx = x + 6 + r() * (w - 30),
      by = y + 6 + Math.floor((r() * (h - 14)) / 8) * 8;
    return b(bx, by, 14 + r() * 6, 4.6, 1.2, k + '-@.32');
  });
// harde schaduw van het huis ernaast of van een boom, loopt mee met de zon
const slag = (x, y, w, h, diep = 0.34) =>
  clip(
    `M${x} ${y}H${x + w}V${y + h}H${x}Z`,
    g({ x: [0, 'zonx', w * 0.2], o: [1, 'lamp', -1.4] }, p(`M${x - w} ${y - 10}H${x + w * diep}L${x + w * (diep - 0.22)} ${y + h + 10}H${x - w}Z`, 'pruim@.17')),
  );
const kopje = (n, o = {}) => {
  const q = { ...BUREN[n], ...o },
    H = hoofd(q);
  return g(
    { y: [0, 'adem', -0.8] },
    g({ y: -30, s: 0.455, r: [0, 'kantel', 8] }, H.achter),
    p('M-15 6C-15.6 -8 -12 -15 -4 -17.4H4C12 -15 15.6 -8 15 6Z', q.trui),
    g({ y: -30, s: 0.455, r: [0, 'kantel', 8] }, H.kop),
  );
};
const poes = k =>
  g(
    {},
    p('M-7 0C-8.6 -7 -6.4 -12 -2.4 -13.6L3.4 -13.6C7.4 -12 8.6 -6 7.4 0Z', k),
    p('M-6.4 -13C-7.6 -18.6 -6.4 -22.6 -5.6 -24.6L-1.8 -21.6H2.4L6 -24.6C6.8 -22 7.6 -18 6.4 -13C4 -9.6 -4 -9.6 -6.4 -13Z', k),
    c(-2.4, -17, 1, '*#F9E27A'),
    c(3, -17, 1, '*#F9E27A'),
    g({ px: 7, py: -2, r: [0, 'staart', 16] }, l('M7 -2C13 -2 14 -8 12 -12', k, 3)),
  );
export { kopje, poes };

// ---------- 1. rijtjeshuis met erker ----------
export function rijtje(o = {}) {
  teller = o.n || 1;
  const r = toeval(o.zaad || 3),
    w = 250,
    m = o.muur || 'gevel1',
    kz = o.kz || 'creme',
    dk = o.dak || 'pan',
    H = 292;
  const pannen = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 13; x++) pannen.push(p(`M${-4 + x * 20 + (y % 2) * 10} ${-H - 104 + y * 21}a10 7 0 0 0 20 0`, null, { k: dk + '-@.42', w: 1.8 }));
  return g(
    { breed: w },
    p(`M-12 ${-H}L22 ${-H - 112}H${w - 22}L${w + 12} ${-H}Z`, dk),
    clip(`M-12 ${-H}L22 ${-H - 112}H${w - 22}L${w + 12} ${-H}Z`, pannen, p(`M${w * 0.62} ${-H - 112}H${w + 20}V${-H}H${w * 0.8}Z`, 'creme@.14')),
    b(14, -H - 150, 30, 62, 2, m + '-'),
    b(10, -H - 154, 38, 9, 3, dk + '-'),
    b(19, -H - 166, 8, 14, 2, 'zalm-'),
    b(31, -H - 166, 8, 14, 2, 'zalm-'),
    o.panelen
      ? g(
          { x: 104, y: -H - 92 },
          [0, 1, 2].map(i =>
            g({ x: i * 38 }, b(0, 0, 34, 58, 2, 'kobalt-'), l('M11.3 2V56M22.6 2V56M2 19.6H32M2 38.6H32', 'blauw@.45', 1), p('M4 40L24 2H32L12 56H4Z', 'wit@.12')),
          ),
        )
      : g(
          { x: 98, y: -H - 84 },
          b(-6, -8, 116, 11, 3, kz + '-'),
          b(0, 2, 104, 70, 1, o.dakkapel || 'gevel6'),
          raam(8, 10, 88, 52, { kz, soort: 'drie', gordijn: 'roze', binnen: g({ x: 22 }, plant(0, 0, 'blad', 0.9, 1)) }),
        ),
    b(0, -H, w, H, 0, m),
    bakstenen(r, 0, -H + 14, w, H - 60, m, 34),
    b(-10, -H - 5, w + 20, 11, 3, kz),
    b(-10, -H + 3, w + 20, 4, 2, 'inkt@.14'),
    raam(24, -H + 26, 84, 84, {
      kz,
      soort: 'klep',
      gordijn: o.gordijn || 'wit',
      markies: o.markies === undefined ? ['zalm', 'boter'] : o.markies,
      bak: o.bak,
      binnen: o.boven,
    }),
    raam(150, -H + 26, 74, 84, {
      kz,
      soort: 'dubbel',
      binnen: o.rechts || g({}, g({ x: -16 }, plant(0, -2, 'blad', 1, 2)), g({ x: 14, als: o.weg ? '!weg' : undefined }, poes('zwart'))),
    }),
    slag(0, -H, w, H, o.slag ?? 0.3),
    b(14, -154, 118, 10, 3, kz),
    b(18, -144, 110, 144, 0, m + '+'),
    b(18, -144, 110, 6, 0, 'inkt@.12'),
    raam(23, -134, 100, 84, {
      kz,
      soort: 'drie',
      dik: 3.8,
      binnen: o.voorkamer || g({}, g({ x: -34 }, plant(0, 0, 'bladd', 1.1, 1)), g({ x: 30 }, plant(0, 0, 'blad', 0.9, 0))),
    }),
    b(18, -44, 110, 44, 0, m),
    bakstenen(r, 18, -44, 110, 40, m, 6),
    p('M148 -146H232L226 -132H154Z', kz + '-'),
    deur(166, 0, 48, 118, { kleur: o.deur || 'teal', kz, ruit: o.ruit || 'rond', boven: 1 }),
    b(222, -86, 12, 15, 2.4, 'wit'),
    l('M225.6 -80H230.6M225.6 -76H229', 'metaal', 1.3),
    c(158, -70, 2.6, 'zon'),
    b(156, -96, 6, 9, 1.6, 'kobalt'),
    b(243, -H + 6, 5, H - 6, 2, 'metaal@.75'),
  );
}
// ---------- 2. portiekflat met balkons ----------
export function portiek(o = {}) {
  teller = o.n || 40;
  const r = toeval(o.zaad || 8),
    w = 372,
    v = 126,
    n = o.lagen || 4,
    H = v * n + 26,
    m = o.muur || 'gevel2',
    kz = 'creme';
  const vol = o.balkons || ['was', 'plant', 'mens', 'parasol', 'fiets', 'plant', 'schotel', 'was'];
  const kl = ['teal', 'zalm', 'boter', 'blauw', 'roze', 'munt', 'lila', 'perzik'];
  const balkon = (x, y, i) => {
    const t = vol[i % vol.length],
      k = kl[(i * 3 + (o.zaad || 0)) % 8];
    return g(
      { x, y },
      b(0, -98, 128, 98, 0, m + '-'),
      raam(8, -88, 62, 76, { kz, soort: 'enkel', gordijn: i % 2 ? 'wit' : 'lila', dik: 3 }),
      deur(80, -2, 40, 90, { kleur: 'creme', kz: 'creme-', ruit: 'x' }),
      p('M0 -98H128V-84L0 -70Z', 'inkt@.13'),
      t === 'was'
        ? g(
            {},
            l('M6 -62C40 -56 88 -56 122 -62', 'wit', 1.4),
            [
              ['blauw', 14, 20, 26],
              ['wit', 40, 24, 32],
              ['roze', 70, 15, 22],
              ['zon', 90, 20, 28],
            ].map(([q, a, bw, bh], j) =>
              g(
                { x: a, y: -59 + (j % 2), r: [0, 'wind', 5, 'tik', j % 2 ? 1.6 : -1.6], px: bw / 2 },
                p(j === 1 ? `M0 0H${bw}L${bw + 5} 9L${bw - 1} 12V${bh}H1V12L-5 9Z` : `M0 0H${bw}V${bh}H0Z`, q),
                b(1, -2, 2.4, 5, 1, 'hout'),
                b(bw - 4, -2, 2.4, 5, 1, 'hout'),
              ),
            ),
          )
        : t === 'mens'
          ? g(
              { x: 58, y: -26 },
              kopje(o.mens || 'ayse', {}),
              l('M12 -8L24 -14', 'perzik', 6),
              g(
                { x: 28, y: -17 },
                p('M-4 -5H9L8 8H-2Z', 'blad'),
                l('M9 -2L18 -7', 'blad', 2.4),
                g({ o: [0.3, 'tik', 0.7] }, l('M19 -5L22 4M21 -7L26 0', '*#CFEFF7@.9', 1.4)),
              ),
            )
          : t === 'parasol'
            ? g(
                { x: 60 },
                l('M0 0V-78', 'wit-', 3),
                g(
                  { px: 0, py: -70, r: [0, 'wind', 2] },
                  p('M-44 -58C-38 -84 38 -84 44 -58C30 -64 -30 -64 -44 -58Z', 'zon'),
                  p('M-14.6 -61.6C-12 -76 -4 -78.6 0 -78.6C4 -78.6 12 -76 14.6 -61.6C6 -62.6 -6 -62.6 -14.6 -61.6Z', 'wit'),
                ),
              )
            : t === 'schotel'
              ? g({ x: 100, y: -34 }, l('M0 26V0', 'metaal', 3), p('M-13 -12C-15 2 -2 12 11 8Z', 'beton'), l('M-2 -2L8 -11', 'metaal', 2), c(9, -12, 2.4, 'metaal'))
              : t === 'fiets'
                ? g(
                    { x: 62, y: -2, s: 0.8 },
                    { ...c(-20, -15, 15), k: 'donker', w: 2.6 },
                    { ...c(22, -15, 15), k: 'donker', w: 2.6 },
                    l('M-20 -15L-2 -15L-8 -38M-2 -15L16 -44L22 -15', 'zalm', 3),
                    b(-14, -41, 13, 4, 2, 'bruin'),
                  )
                : null,
      t !== 'parasol' && [g({ x: 14, y: -34 }, plant(0, 0, 'blad', 1.1, i % 3)), g({ x: 112, y: -34 }, plant(0, 0, 'bladl', 1, (i + 1) % 3))],
      b(-4, -36, 136, 34, 2.4, k),
      p('M-4 -36H24V-2H-1.6A2.4 2.4 0 0 1 -4 -4.4Z', k + '-'),
      [36, 58, 80, 102].map(a => b(a, -31, 2.4, 25, 1, k + '-@.6')),
      b(-7, -40, 142, 6, 3, 'creme'),
      b(-7, -4, 142, 6, 2, m + '-'),
      i % 3 === 1 && [20, 34, 48, 62].map((a, j) => c(a, -38 + (j % 2) * 3, 7, j % 2 ? 'bladl' : 'blad')),
      i % 3 === 1 && [24, 40, 56].map((a, j) => c(a, -41 + (j % 2) * 5, 2.8, ['roze', 'wit', 'zalm'][j])),
    );
  };
  const kaap = [];
  for (let i = 0; i < n; i++) {
    const y = -v * i - 12;
    kaap.push(balkon(12, y, i * 2), balkon(232, y, i * 2 + 1));
  }
  return g(
    { breed: w },
    b(0, -H, w, H, 0, m),
    b(-6, -H - 8, w + 12, 12, 3, m + '-'),
    bakstenen(r, 0, -H, w, H, m, 26),
    b(154, -H, 64, H, 0, m + '+'),
    Array.from({ length: n - 1 }, (_, i) =>
      g(
        {},
        b(166, -v * (i + 1) - 104, 40, 96, 2, 'creme'),
        [0, 1, 2, 3].flatMap(a => [0, 1].map(q => b(170 + q * 17, -v * (i + 1) - 100 + a * 23, 15, 20.6, 1.4, (a + q + i) % 3 ? 'glas' : 'glasl'))),
        aan(60 + i * 9, L => b(170, -v * (i + 1) - 100, 32, 90, 1.4, L)),
      ),
    ),
    kaap,
    b(148, -128, 76, 12, 3, o.deur || 'teal'),
    deur(162, 0, 48, 108, { kleur: o.deur || 'teal', ruit: 'lang' }),
    g(
      { x: 226, y: -78 },
      b(0, 0, 14, 26, 2, 'metaal'),
      [3, 8, 13, 18].map(y => [b(2.6, y, 5, 2.6, 0.8, 'wit'), c(10.6, y + 1.3, 1.3, 'zon')]),
    ),
    slag(0, -H, w, H, o.slag ?? 0.16),
  );
}
// ---------- 3. winkel op de hoek ----------
export function winkel(o = {}) {
  teller = o.n || 80;
  const r = toeval(o.zaad || 5),
    w = 300,
    H = 396,
    m = o.muur || 'gevel5',
    kz = o.kz || 'creme',
    a = o.luifel || ['teal', 'wit'];
  const krat = (x, k, q) =>
    g(
      { x },
      p('M0 -26H44L40 0H4Z', 'hout'),
      p('M0 -26H9L12 0H4Z', 'hout-'),
      l('M2 -17H42M3 -8H41', 'houtd', 1.6),
      [6, 15, 24, 33, 10.6, 20, 29].map((y, i) => c(y + 2, i < 4 ? -28 : -34, 5.6, i % 3 === 1 ? k + '+' : k)),
      q,
    );
  return g(
    { breed: w },
    b(0, -H, w, H, 0, m),
    bakstenen(r, 0, -H, w, 200, m, 30),
    b(-8, -H - 6, w + 16, 14, 4, m + '-'),
    b(-8, -H - 10, w + 16, 7, 3, kz),
    [26, 116, 206].map((x, i) =>
      raam(x, -H + 30, 68, 104, {
        kz,
        soort: 'klep',
        gordijn: ['boter', null, 'roze'][i],
        bak: i === 1 ? 'teal' : null,
        binnen: i === 0 ? null : i === 1 ? g({ x: 2 }, kopje(o.mens || 'win')) : g({ x: 0 }, plant(0, 0, 'blad', 1.3, 1)),
      }),
    ),
    b(0, -218, w, 218, 0, m + '-'),
    b(0, -218, w, 8, 0, kz),
    b(0, -210, w, 26, 0, 'teal'),
    g({ x: w / 2 - 6, y: -197 }, c(-15, 0, 5.4, '*wit'), p('M-3.8 3.8A5.4 5.4 0 1 1 3.8 3.8L0 7.6Z', '*wit'), c(15, 0, 5.4, '*wit')),
    raam(16, -176, 168, 146, {
      kz,
      soort: 'enkel',
      dik: 5,
      glas: 'glas',
      binnen:
        o.etalage ||
        g(
          {},
          b(-80, -44, 160, 5, 2, 'hout'),
          b(-80, -8, 160, 9, 2, 'hout'),
          [-62, -40, -18, 4].map((x, i) =>
            g({ x, y: -44 }, p('M-9 0C-11 -8 -6 -13 0 -13C6 -13 11 -8 9 0Z', i % 2 ? 'houtd' : 'hout+'), l('M-4 -9L-1 -5M1 -10L4 -6', 'creme', 1.2)),
          ),
          [28, 44, 60].map((x, i) => g({ x, y: -44 }, b(-6, -22, 12, 22, 4, ['zalm', 'blauw', 'boter'][i]), b(-4, -26, 8, 5, 2, 'creme'))),
          [-60, -34, -8].map((x, i) => g({ x, y: -8 }, b(-10, -14, 20, 14, 3, ['roze', 'wit', 'munt'][i]), c(0, -15, 4, 'zalm'))),
          g({ x: 44, y: -8 }, kopje('piet', { schort: 1 })),
        ),
    }),
    deur(212, 0, 62, 150, { kleur: 'teal', kz, ruit: 'groot', boven: 1 }),
    slag(0, -H, w, H, o.slag ?? 0.22),
    g(
      {},
      p(`M4 -184H${w - 4}L${w + 12} -140H-12Z`, a[1]),
      Array.from({ length: 6 }, (_, i) => {
        const n = 11,
          s0 = (w - 8) / n,
          s1 = (w + 24) / n,
          j = i * 2;
        return p(`M${4 + j * s0} -184H${4 + (j + 1) * s0}L${-12 + (j + 1) * s1} -140H${-12 + j * s1}Z`, a[0]);
      }),
      Array.from({ length: 11 }, (_, i) => {
        const s = (w + 24) / 11;
        return p(`M${-12 + i * s} -140.4H${-12 + (i + 1) * s}V-134A${s / 2} ${s / 2} 0 0 1 ${-12 + i * s} -134Z`, (i % 2 ? a[1] : a[0]) + '-');
      }),
      p(`M4 -184H${w - 4}L${w - 1} -176H1Z`, 'inkt@.10'),
    ),
    krat(18, 'zalm'),
    krat(66, 'bladl'),
    krat(114, 'zon'),
    g({ x: 180 }, plant(0, -4, 'blad', 2.1, 1)),
    g(
      { x: 292, y: 0 },
      p('M-16 0L-11 -52H11L16 0H11L10 -8H-10L-11 0Z', 'hout'),
      b(-9, -47, 18, 34, 2, 'diep'),
      l('M-5 -40H5M-5 -34H3M-5 -28H5', '*wit@.85', 1.6),
      c(0, -19, 3, 'zalm'),
    ),
  );
}
// ---------- 4. nieuwbouw ----------
export function nieuw(o = {}) {
  teller = o.n || 120;
  const w = 246,
    H = 330,
    m = o.muur || 'gevel7',
    kz = 'donker';
  return g(
    { breed: w },
    b(0, -H, w, H, 0, m),
    b(130, -H, w - 130, 190, 0, 'hout'),
    Array.from({ length: 11 }, (_, i) => b(134 + i * 10.6, -H, 2.2, 190, 0, 'houtd@.55')),
    b(-5, -H - 7, w + 10, 10, 2, 'donker'),
    g(
      { x: 24, y: -H - 7 },
      [0, 1, 2, 3].map(i =>
        g({ x: i * 44 }, p('M0 0L12 -24H46L34 0Z', 'kobalt-'), l('M11 0L23 -24M22 0L34 -24M6 -12H40', 'blauw@.5', 1), l('M34 0L46 -24', 'metaal', 1.4)),
      ),
    ),
    raam(18, -H + 22, 96, 128, { kz, soort: 'enkel', dik: 3.6, gordijn: 'wit', binnen: o.links || g({ x: 14 }, plant(0, 0, 'blad', 1.7, 1)) }),
    raam(152, -H + 30, 72, 112, { kz, soort: 'enkel', dik: 3.6, binnen: g({ x: -4 }, kopje(o.mens || 'mei')) }),
    b(152, -H + 118, 72, 26, 2, 'glasl@.55'),
    b(149, -H + 114, 78, 5, 2, 'donker'),
    b(0, -146, w, 146, 0, m),
    raam(18, -130, 116, 106, {
      kz,
      soort: 'dubbel',
      dik: 3.6,
      binnen:
        o.kamer ||
        g({}, b(-46, -30, 58, 30, 6, 'zalm'), b(-40, -44, 46, 22, 7, 'zalm+'), g({ x: 36 }, l('M0 0V-60', 'zon', 2.4), p('M-13 -56L-7 -74H7L13 -56Z', 'boter'))),
    }),
    p('M152 -138H236V-128H152Z', 'donker'),
    deur(166, 0, 52, 120, { kleur: o.deur || 'zon', kz: 'donker', ruit: 'lang' }),
    b(226, -84, 9, 13, 2, 'wit'),
    slag(0, -H, w, H, o.slag ?? 0.26),
    g({ x: 148 }, plant(0, -4, 'bladd', 1.8, 2)),
  );
}
// ---------- 5. buurthuis ----------
export function buurthuis(o = {}) {
  teller = o.n || 150;
  const w = 430,
    H = 214,
    kz = 'creme';
  const vl = Array.from({ length: 13 }, (_, i) => {
    const x = 10 + i * 34.2,
      y = -H + 32 + 13 * Math.sin(((i % 6.5) / 6.5) * Math.PI);
    return g({ x, y, r: [0, 'wind', 7, 'tik', i % 2 ? 2 : -2] }, p('M-9 0H9L0 17Z', ['teal', 'zon', 'roze', 'blauw', 'zalm'][i % 5]));
  });
  return g(
    { breed: w },
    b(0, -H, w, H, 0, o.muur || 'gevel4'),
    [20, 60, 100, 150, 200, 246, 300, 350, 396].map((x, i) => c(x, -H - 3, 13 + (i % 3) * 3, i % 2 ? 'gras' : 'bladl')),
    b(-8, -H - 4, w + 16, 14, 4, 'creme'),
    b(-8, -H + 6, w + 16, 5, 2, 'inkt@.12'),
    raam(20, -148, 178, 122, {
      kz,
      soort: 'drie',
      dik: 4.4,
      binnen: g(
        {},
        g({ x: -56, y: -16 }, kopje('bep')),
        g({ x: -20, y: -16 }, kopje('dwight', { koptel: null })),
        g({ x: 52, y: -16 }, kopje('priya')),
        b(-80, -22, 160, 22, 3, 'hout'),
        b(-80, -22, 160, 5, 2, 'hout+'),
        g({ x: -38, y: -22 }, b(-5, -9, 10, 9, 2, 'wit')),
        g({ x: 14, y: -22 }, b(-8, -13, 16, 13, 5, 'teal'), l('M8 -9C13 -11 13 -6 17 -9', 'teal', 2.4)),
        g({ x: 34, y: -22 }, b(-5, -9, 10, 9, 2, 'roze')),
      ),
    }),
    deur(222, 0, 52, 132, { kleur: 'teal', kz, ruit: 'groot', boven: 1 }),
    deur(280, 0, 52, 132, { kleur: 'teal', kz, ruit: 'groot', boven: 1 }),
    g(
      { x: 382, y: -92 },
      c(0, 0, 36, 'creme'),
      c(0, 0, 32, 'glas'),
      aan(2, L => c(0, 0, 32, L)),
      p('M-22 22L10 -30L20 -24L-10 30Z', 'glasl@.7'),
      b(-36, -2, 72, 4, 0, 'creme'),
      b(-2, -36, 4, 72, 0, 'creme'),
    ),
    slag(0, -H, w, H, o.slag ?? 0.1),
    l(`M0 ${-H + 26}C70 ${-H + 52} 150 ${-H + 52} 222 ${-H + 30}C290 ${-H + 52} 370 ${-H + 52} ${w} ${-H + 26}`, 'wit', 1.6),
    vl,
  );
}
// ---------- 6. herenhuis: de enige met krul ----------
export function herenhuis(o = {}) {
  teller = o.n || 200;
  const w = 196,
    H = 452,
    m = o.muur || 'gevel3',
    kz = o.kz || 'diep',
    r = toeval(o.zaad || 11);
  return g(
    { breed: w },
    p(
      `M0 ${-H}C6 ${-H - 8} 34 ${-H - 4} 46 ${-H - 44}C56 ${-H - 74} 78 ${-H - 84} 98 ${-H - 84}C118 ${-H - 84} 140 ${-H - 74} 150 ${-H - 44}C162 ${-H - 4} 190 ${-H - 8} 196 ${-H}Z`,
      m,
    ),
    p(`M98 ${-H - 84}C118 ${-H - 84} 140 ${-H - 74} 150 ${-H - 44}C162 ${-H - 4} 190 ${-H - 8} 196 ${-H}H150C140 ${-H - 30} 126 ${-H - 60} 98 ${-H - 84}Z`, m + '+'),
    c(98, -H - 42, 15, kz),
    c(98, -H - 42, 11.4, 'glas'),
    b(0, -H, w, H, 0, m),
    bakstenen(r, 0, -H, w, H - 80, m, 24),
    b(-4, -H - 3, w + 8, 7, 2, m + '-'),
    [0, 1].map(i => [
      raam(20, -H + 24 + i * 142, 66, 110, { kz, soort: 'klep', gordijn: i ? 'creme' : null, binnen: i ? null : g({}, plant(0, 0, 'blad', 1.2, 0)) }),
      raam(110, -H + 24 + i * 142, 66, 110, { kz, soort: 'klep', bak: i ? 'zalm' : null, gordijn: i ? null : 'roze', binnen: i ? g({ x: 0 }, poes('wittig')) : null }),
    ]),
    raam(20, -152, 84, 112, { kz, soort: 'dubbel', gordijn: 'wit', binnen: g({ x: 0 }, plant(0, 0, 'bladd', 1.5, 1)) }),
    b(0, -28, w, 28, 0, m + '-'),
    deur(124, 0, 52, 136, { kleur: o.deur || 'kobalt', kz: 'creme', ruit: 'x', boven: 1 }),
    slag(0, -H, w, H, o.slag ?? 0.3),
    b(112, -8, 76, 8, 1.5, 'beton-'),
    b(118, -15, 64, 8, 1.5, 'beton'),
  );
}

// ---------- 7. vrijstaand, met luiken en een rieten kap ----------
export function vrijstaand(o = {}) {
  teller = o.n || 240;
  const w = 330,
    H = 150,
    D = 158,
    m = o.muur || 'gevel6',
    kz = 'creme',
    r = toeval(o.zaad || 14),
    kap = `M-26 ${-H + 4}C-14 ${-H - 24} 18 ${-H - D + 10} 46 ${-H - D}H${w - 46}C${w - 18} ${-H - D + 10} ${w + 14} ${-H - 24} ${w + 26} ${-H + 4}C${w - 60} ${-H - 8} ${w - 90} ${-H - 8} ${w / 2 + 60} ${-H - 4}C${w / 2 + 30} ${-H - 34} ${w / 2 - 30} ${-H - 34} ${w / 2 - 60} ${-H - 4}C90 ${-H - 8} 60 ${-H - 8} -26 ${-H + 4}Z`;
  const luik = (x, y, h) =>
    g({ x, y }, b(0, 0, 19, h, 1.6, 'teal'), p(`M2 2H17L9.5 ${h / 2}Z`, 'wit@.92'), p(`M2 ${h - 2}H17L9.5 ${h / 2}Z`, 'wit@.92'), b(0, h - 3, 19, 3, 1, 'diep'));
  const riet = Array.from({ length: 46 }, () => {
    const y = -H - 14 - r() * (D - 24),
      t = (-H - y) / D,
      x = -8 + t * 50 + r() * (w + 16 - t * 100);
    return l(`M${x} ${y}l${(x - w / 2) * 0.03} 11`, r() < 0.5 ? 'houtd@.55' : 'hout+@.8', 1.7);
  });
  return g(
    { breed: w },
    b(0, -H, w, H, 0, m),
    bakstenen(r, 0, -H + 20, w, H - 40, m, 14),
    b(0, -20, w, 20, 0, 'lei'),
    raam(48, -118, 66, 84, { kz, soort: 'klep', gordijn: 'wit', binnen: plant(0, 0, 'blad', 1.1, 1) }),
    luik(26, -118, 84),
    luik(117, -118, 84),
    raam(w - 114, -118, 66, 84, { kz, soort: 'klep', bak: 'zalm', binnen: g({ x: 10 }, poes('rood')) }),
    luik(w - 136, -118, 84),
    luik(w - 45, -118, 84),
    b(w - 86, -H - D - 34, 32, 60, 2, 'gevel8'),
    b(w - 90, -H - D - 38, 40, 8, 3, 'gevel8-'),
    p(kap, 'hout'),
    clip(kap, riet, p(`M${w * 0.6} ${-H - D}H${w + 40}V${-H + 10}H${w * 0.82}Z`, 'boter@.16'), p(`M-30 ${-H - D}H30L-30 ${-H + 10}Z`, 'houtd@.35')),
    b(38, -H - D - 7, w - 76, 13, 6, 'houtd'),
    raam(w / 2 - 34, -H - 24 + 0, 68, 38, { kz, soort: 'drie', dik: 3, gordijn: 'roze' }),
    p(
      `M${w / 2 - 60} ${-H - 3}C${w / 2 - 30} ${-H - 36} ${w / 2 + 30} ${-H - 36} ${w / 2 + 60} ${-H - 3}L${w / 2 + 54} ${-H + 2}C${w / 2 + 28} ${-H - 26} ${w / 2 - 28} ${-H - 26} ${w / 2 - 54} ${-H + 2}Z`,
      'houtd',
    ),
    deur(w / 2 - 24, 0, 48, 112, { kleur: o.deur || 'teal', kz, ruit: 'groot' }),
    b(w / 2 + 34, -80, 8, 12, 2, 'wit'),
    slag(0, -H, w, H, o.slag ?? 0.14),
    b(w / 2 - 34, -5, 68, 5, 1, 'beton-'),
    g({ x: w / 2 - 44 }, plant(0, -4, 'bladd', 1.5, 0)),
  );
}
