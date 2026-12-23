// groen.js: bomen, planten en de stad in de verte.
import { b, c, e, g, l, p, rond, toeval } from './kern.js';

const RAD = Math.PI / 180;

/** Een kale boom: een stam tot in de top, zijtakken om en om met een paar twijgen. Alles taps, alles binnen de kroon. */
function takken(rx, ry, cy, zaad) {
  const t = toeval(zaad), tussen = (a, z) => a + (z - a) * t(), uit = [];
  /** Hoe ver het nog is tot de rand van de kroon, in richting [h]. */
  const ruimte = (x, y, h) => {
    let a = 0, z = 260;
    for (let i = 0; i < 24; i++) { const m = (a + z) / 2, X = x + m * Math.sin(h), Y = y - m * Math.cos(h); if ((X / rx) ** 2 + ((Y - cy) / ry) ** 2 < 1) a = m; else z = m; }
    return a;
  };
  /** Een tak die onderweg omhoog draait. */
  const tak = (x, y, h, L, w, bol, eind = 0.55) => {
    const n = 12, P = []; let X = x, Y = y, H = h;
    for (let i = 0; i <= n; i++) { const q = i / n; P.push([X, Y, H, w * (1 - q) + eind * q]); H = h * (1 - bol * q); X += (L / n) * Math.sin(H); Y -= (L / n) * Math.cos(H); }
    const kant = z => P.map(([px, py, ph, v]) => [px + z * Math.cos(ph) * v, py + z * Math.sin(ph) * v]);
    const boog = q => {
      let d = '';
      for (let i = 0; i < n; i += 4) {
        const p0 = q[i], p1 = q[i + 4], a0 = q[Math.max(0, i - 1)], a1 = q[Math.min(n, i + 1)], b0 = q[i + 3], b1 = q[Math.min(n, i + 5)], g0 = 4 / 3 / (i > 0 ? 2 : 1), g1 = 4 / 3 / (i + 4 < n ? 2 : 1);
        d += `C${rond(p0[0] + (a1[0] - a0[0]) * g0)} ${rond(p0[1] + (a1[1] - a0[1]) * g0)} ${rond(p1[0] - (b1[0] - b0[0]) * g1)} ${rond(p1[1] - (b1[1] - b0[1]) * g1)} ${rond(p1[0])} ${rond(p1[1])}`;
      }
      return d;
    };
    const L_ = kant(-1), R_ = kant(1).reverse();
    uit.push(`M${rond(L_[0][0])} ${rond(L_[0][1])}${boog(L_)}L${rond(R_[0][0])} ${rond(R_[0][1])}${boog(R_)}Z`);
    return P;
  };
  const onder = -(cy + ry), top = -(cy - ry * 0.84), breed = rx > 50, n = breed ? 9 : 11;
  tak(0, 0, 0, top, 4.4, 0, 0.5);
  for (let i = 0; i < n; i++) {
    const q = (i + 0.35) / n, y = -(onder + (top - onder) * q ** 0.92 * 0.9 - ry * 0.05), w = (4.4 - 3.9 * (-y / top)) * 0.62, z = i % 2 ? 1 : -1, h = z * (1.02 - 0.34 * q + tussen(-0.05, 0.05)) * (breed ? 1 : 0.74), L = ruimte(0, y, h * 0.8) * tussen(0.84, 0.92), P = tak(0, y, h, L, Math.max(0.9, w), 0.42);
    [[4, 1], [6, -1], [9, 1]].forEach(([k, zz], j) => {
      if ((L < 26 && j) || L < 16) return;
      const [px, py, ph, pw] = P[k], hh = ph + (zz > 0 ? z * 0.62 : -z * 0.66);
      tak(px, py, hh, Math.min(ruimte(px, py, hh) * 0.86, L * (0.46 - 0.09 * j)), pw * 0.66, 0.3, 0.42);
    });
  }
  return uit.join('');
}

/**
 * Een boom: 's winters takken in een lichte sluier van twijgen, anders een rustige kroon in de kleur van het seizoen.
 * Een prunus ([bloeit]) staat in het voorjaar helemaal in bloei.
 */
export function boom(zaad, { smal = false, bloeit = false } = {}) {
  const [rx, ry, cy] = smal ? [32, 84, -138] : [58, 72, -140], q = (x, y) => `${rond(rx * x)} ${rond(cy + ry * y)}`;
  const kroon = (licht, donker) => [
    e(0, cy, rx, ry, donker),
    p(`M${q(-0.52, -0.85)}C${q(-0.12, -0.4)} ${q(-0.16, 0.5)} ${q(0.12, 0.99)}C${q(0.66, 0.94)} ${q(1, 0.55)} ${q(1, 0)}C${q(1, -0.55)} ${q(0.55, -1)} ${q(0, -1)}C${q(-0.2, -1)} ${q(-0.38, -0.95)} ${q(-0.52, -0.85)}Z`, licht),
  ];
  return g(
    { r: [0, 'wind', 0.5] },
    // De fijne twijgen zijn een waas. 's Avonds is die bijna weg: anders hangt er een bol licht in de boom.
    g({ als: 'kaal' }, g({ o: [1, 'lamp', -0.7] }, e(0, cy, rx, ry, 'twijg@.3')), p(takken(rx, ry, cy, zaad), 'stam')),
    g(
      { als: '!kaal' },
      p(`M-4.4 0C-3.6 -40 -3.2 -70 -2.4 ${rond(cy + ry * 0.4)}H2.4C3.2 -70 3.6 -40 5 0Z`, 'stam'),
      bloeit ? [g({ o: [1, 'bloesem', -1] }, kroon('kroon', 'kroond')), g({ o: [0, 'bloesem', 1] }, kroon('roze+', 'roze'))] : kroon('kroon', 'kroond'),
    ),
  );
}

/** Een boom met een lint: daar is een kapvergunning voor. */
export const boomband = zaad =>
  g({}, boom(zaad), p('M-5 -44H5V-33H-5Z', 'wit'), p('M-5 -33V-37L2 -44H5V-41L-3 -33Z', 'zalm'), g({ r: [0, 'wind', 6], px: 4, py: -38 }, p('M4 -42L17 -39V-35L4 -37Z', 'zalm'), p('M4 -37L14 -31L13 -28L4 -34Z', 'zalm-')));

/** De stad ver weg: één rij daken in één waas, meer niet. De lucht eronder is dicht: een lage zon gaat erachter onder. */
export function verte(zaad, waas = 0.17, breed = 960) {
  const t = toeval(zaad), tussen = (a, z) => a + (z - a) * t(); let x = 0, d = 'M0 0';
  while (x < breed) {
    const over = breed - x, w = over > 60 ? Math.min([74, 88, 104, 128][Math.floor(t() * 4)], over) : over, h = tussen(50, 82);
    d += t() < 0.72 && w > 60 ? `L${x} ${rond(-h)}L${rond(x + w / 2)} ${rond(-h - w * 0.3)}L${x + w} ${rond(-h)}` : `L${x} ${rond(-h * 1.2)}L${x + w} ${rond(-h * 1.2)}`;
    x += w;
  }
  return g({}, p(`${d}L${breed} 0Z`, '*einder'), p(`${d}L${breed} 0Z`, `verte@${String(waas).slice(1)}`));
}

/** De kerk aan de horizon. De klok loopt gelijk. */
export const kerk = () =>
  g(
    {},
    p('M-8 0V-192H-13L10.8 -290V-306H13.2V-290L37 -192H32V0Z', '*einder'), p('M-8 0V-192H-13L10.8 -290V-306H13.2V-290L37 -192H32V0Z', 'verte@.27'), p('M-8 0V-192H-13L12 -294L4 -192V0Z', 'verte@.12'),
    c(12, -172, 10.5, 'creme@.55'), g({ x: 12, y: -172, r: [0, 'uurw', 1] }, b(-0.9, -6, 1.8, 6.6, 0.8, 'verte@.75')), g({ x: 12, y: -172, r: [0, 'minw', 1] }, b(-0.6, -8.8, 1.2, 9.4, 0.6, 'verte@.75')),
  );

/** Een wolk: één rustig vlak met een vlakke onderkant. Als de lampen aangaan is hij bijna weg. */
export const wolk = () => g({ o: [1, 'lamp', -0.66] }, p('M-62 0C-78 0 -80 -20 -62 -22C-60 -42 -30 -48 -20 -32C-8 -46 22 -42 24 -24C40 -32 58 -22 54 -10C66 -10 66 0 56 0Z', '*wit@.62'));

/** Een pol gras. */
export const pol = () => g({ r: [0, 'wind', 3] }, p('M-9 0C-11 -8 -13 -12 -16 -15C-10 -13 -7 -8 -5 -2C-6 -12 -5 -18 -3 -23C-1 -16 0 -9 0 -2C2 -11 5 -16 10 -20C8 -13 7 -7 7 0Z', 'blad'), p('M-9 0C-11 -8 -13 -12 -16 -15C-10 -13 -7 -8 -5 0Z', 'bladd'));

/** Een stokroos tegen de gevel. Bloeit in de zomer. */
export const stokroos = kleur =>
  g(
    { o: [0, 'bloei', 1], r: [0, 'wind', 1.6] },
    l('M0 0C-1 -30 1 -56 0 -84', 'bladd', 2.2),
    [[-9, -14, 9], [8, -24, 8], [-7, -34, 7]].map(([x, y, r]) => p(`M0 ${y + 4}C${x * 0.4} ${y - r} ${x * 1.6} ${y - r * 0.6} ${x * 1.7} ${y}C${x * 1.2} ${y + r * 0.5} ${x * 0.5} ${y + r * 0.6} 0 ${y + 4}Z`, 'blad')),
    [[4, -46, 5.6], [-4, -56, 5.2], [3.4, -65, 4.6], [-2.6, -73, 3.8], [1.2, -80, 2.8]].map(([x, y, r]) => [c(x, y, r, kleur), p(`M${x - r} ${y}A${r} ${r} 0 0 0 ${x} ${y + r}A${r * 1.3} ${r * 1.3} 0 0 1 ${x - r} ${y}Z`, `${kleur}-`), c(x, y, r * 0.3, 'boter')]),
  );

/** Riet langs het water. */
export const riet = () => g({ r: [0, 'wind', 2] }, l('M-7 0C-7 -16 -9 -28 -12 -38M0 0C0 -18 1 -34 0 -48M7 0C8 -14 10 -24 14 -34', 'blad', 1.6), [[-12, -40], [0, -50], [14, -36]].map(([x, y]) => b(x - 1.5, y - 7, 3, 11, 1.5, 'houtd')));

/** Een laurier in een pot, voor naast een deur. */
export const laurier = () => g({}, p('M-15 -30H15L11.5 0H-11.5Z', 'roest'), p('M-15 -30H-8L-6.5 0H-11.5Z', 'roest-'), b(-17, -34, 34, 6, 1.5, 'roest'), b(-17, -34, 9, 6, 1.5, 'roest-'), b(-1.6, -56, 3.2, 24, 0, 'stam'), c(0, -76, 24, 'bladd'), p(`M-12 -96C-2 -88 -4 -64 4 -52.4C18 -54 24 -66 24 -76A24 24 0 0 0 -12 -96Z`, 'blad'));
export { RAD };
