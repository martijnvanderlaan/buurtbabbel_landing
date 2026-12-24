// rijden.js: de tram en de trein, voor wie verder kijkt dan zijn eigen buurt.
import { b, c, clip, g, l, p } from './kern.js';

const LAMP = { o: [0, 'lamp', 1] };
/** Een rij ramen in één donkere band, met een schuine glans per ruit. */
const band = (x0, breed, y, h, stijlen, glas = 'glasd') => [
  b(x0, y, breed, h, 2, 'antra'), b(x0 + 1.4, y + 1.4, breed - 2.8, h - 2.8, 1, glas),
  stijlen.map((x, i) => p(`M${x + 2} ${y + h - 1.4}L${x + 9} ${y + 1.4}H${x + 13}L${x + 6} ${y + h - 1.4}Z`, i % 2 ? 'glas' : 'glasl')),
  g(LAMP, b(x0 + 1.4, y + 1.4, breed - 2.8, h - 2.8, 1, '*licht@.8')), stijlen.map(x => b(x - 0.8, y, 1.6, h, 0, 'antra')),
];
/** De tram: drie delen, teal en crème. De wielen draaien als hij rijdt. */
export function tram() {
  const draaistel = x => g({ x }, b(-23, -11, 46, 8, 2, 'antra'), [-13, 13].map(d => g({ x: d, y: -5.2 }, c(0, 0, 5.2, 'donker'), c(0, 0, 3.2, 'metaal'), g({ r: [0, 'wiel', 1] }, b(-0.6, -3, 1.2, 6, 0, 'metaal-')))));
  const deel = (x0, w, deuren, stijlen) => [b(x0, -72, w, 60, 0, 'creme'), b(x0, -28, w, 18, 0, 'teal'), b(x0, -13, w, 3, 0, 'teal-'), b(x0, -72, w, 4, 0, 'creme-'), band(x0 + 5, w - 10, -62, 26, stijlen), deuren.map(x => [b(x - 11, -65, 22, 55, 1.5, 'teal'), b(x - 9, -62, 8.4, 46, 1, 'glas'), b(x + 0.6, -62, 8.4, 46, 1, 'glas'), g(LAMP, b(x - 9, -62, 18, 46, 1, '*licht@.7'))])];
  return g(
    {},
    l('M-190 -96H190', 'donker@.35', 0.6), l('M10 -76L-6 -86L10 -96L26 -86Z', 'donker', 1.2), b(2, -97, 16, 1.6, 0.6, 'donker'),
    draaistel(-126), draaistel(0), draaistel(126),
    b(-170, -77, 126, 6, 2, 'metaal'), b(-36, -77, 72, 6, 2, 'metaal'), b(44, -77, 126, 6, 2, 'metaal'),
    p('M-186 -20C-188 -50 -182 -72 -166 -72H-44V-12H-180C-184 -12 -186 -15 -186 -20Z', 'creme'), p('M-187 -28H-44V-10H-180C-185 -10 -187 -14 -187 -28Z', 'teal'), p('M-187 -28H-172V-10H-180C-185 -10 -187 -14 -187 -28Z', 'teal-'), p('M-180 -36C-180 -52 -176 -62 -168 -62H-162V-36Z', 'antra'), p('M-177 -38C-177 -51 -174 -60 -168 -60H-164V-38Z', 'glas'), band(-158, 108, -62, 26, [-136, -112, -88, -66]), [-122, -76].map(x => [b(x - 11, -65, 22, 55, 1.5, 'teal'), b(x - 9, -62, 8.4, 46, 1, 'glas'), b(x + 0.6, -62, 8.4, 46, 1, 'glas'), g(LAMP, b(x - 9, -62, 18, 46, 1, '*licht@.7'))]),
    b(-44, -70, 8, 58, 0, 'donker'), deel(-36, 72, [0], [-18, 18]), b(36, -70, 8, 58, 0, 'donker'),
    p('M44 -72H166C182 -72 188 -50 186 -20C186 -15 184 -12 180 -12H44Z', 'creme'), p('M44 -28H187C187 -14 185 -10 180 -10H44Z', 'teal'), p('M180 -36C180 -52 176 -62 168 -62H162V-36Z', 'antra'), p('M177 -38C177 -51 174 -60 168 -60H164V-38Z', 'glas'), band(50, 108, -62, 26, [66, 88, 112, 136]), [76, 122].map(x => [b(x - 11, -65, 22, 55, 1.5, 'teal'), b(x - 9, -62, 8.4, 46, 1, 'glas'), b(x + 0.6, -62, 8.4, 46, 1, 'glas'), g(LAMP, b(x - 9, -62, 18, 46, 1, '*licht@.7'))]),
    c(183, -21, 2.4, '*licht'), p('M185 -24L250 -34V-6L185 -18Z', '*licht@.22', LAMP), b(-187, -24, 3, 6, 1, 'zalm'),
  );
}
/** De trein: twee bakken, oker met een donkere raamband. */
export function trein() {
  const bak = (x0, w, kop) => [
    p(kop ? `M${x0} -86H${x0 + w - 44}C${x0 + w - 18} -86 ${x0 + w - 4} -58 ${x0 + w} -30C${x0 + w} -20 ${x0 + w - 4} -15 ${x0 + w - 10} -15H${x0}Z` : `M${x0 + 8} -86H${x0 + w}V-15H${x0 + 8}C${x0 + 2} -15 ${x0} -18 ${x0} -24V-76C${x0} -82 ${x0 + 2} -86 ${x0 + 8} -86Z`, 'oker'),
    b(x0 + 4, -90, w - (kop ? 52 : 8), 5, 2, 'metaal'), b(x0 + (kop ? 0 : 2), -22, w - (kop ? 2 : 2), 7, 0, 'antra'), b(x0 + (kop ? 0 : 1), -86, w - (kop ? 44 : 1), 4, 0, 'oker-'),
  ];
  const deur = x => [b(x - 13, -76, 26, 58, 1.5, 'creme'), b(x - 10.4, -72, 9.6, 34, 1, 'glas'), b(x + 0.8, -72, 9.6, 34, 1, 'glas'), g(LAMP, b(x - 10.4, -72, 20.8, 34, 1, '*licht@.7')), b(x - 0.5, -76, 1, 58, 0, 'creme-')];
  const stel = x => g({ x }, b(-32, -15, 64, 8, 2, 'antra'), [-18, 18].map(d => g({ x: d, y: -7 }, c(0, 0, 7, 'donker'), c(0, 0, 4.4, 'metaal'), g({ r: [0, 'wiel', 1] }, b(-0.7, -4.2, 1.4, 8.4, 0, 'metaal-')))));
  return g(
    {},
    [-252, -86, 62, 226].map(stel),
    bak(-340, 334, 0), bak(6, 334, 1), b(-6, -82, 12, 66, 0, 'donker'),
    band(-330, 82, -72, 28, [-304, -278]), band(-214, 82, -72, 28, [-188, -160]), band(-98, 86, -72, 28, [-70, -42]), deur(-231, 0), deur(-115, 0),
    band(12, 60, -72, 28, [40]), band(106, 82, -72, 28, [132, 160]), deur(89), deur(205),
    b(222, -72, 48, 28, 2, 'antra'), b(223.4, -70.6, 45, 25.2, 1, 'glasd'), g(LAMP, b(223.4, -70.6, 45, 25.2, 1, '*licht@.8')), p('M282 -78H298C314 -74 326 -58 331 -42H282Z', 'antra'), p('M286 -74H297C310 -71 320 -58 325 -46H286Z', 'glas'), p('M288 -46L302 -73C306 -71 309 -68 312 -65L302 -46Z', 'glasl'),
    c(332, -27, 3, '*licht'), p('M335 -31L420 -44V-6L335 -23Z', '*licht@.22', LAMP), b(-340, -30, 3, 8, 1, 'zalm'),
  );
}
export { clip };
