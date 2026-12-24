// kort.js: schrijft een pad zo kort mogelijk op, zodat street.json klein blijft.
//
// Een pad wordt een rij tekens. Elk stuk begint met een soort (0 verplaats, 1 lijn, 2 en 3 krommes, 4 sluit), en dan komen
// de punten, elk als stap vanaf het vorige punt, in tienden van een eenheid. Een getal gebruikt één teken als het klein is
// (tot 2,2 eenheid), anders twee of drie. De app (street_art.dart) en de site (street.js) lezen dit met hetzelfde regeltje terug.

const LETTERS = Array.from({ length: 91 }, (_, i) => 35 + i).filter(n => n !== 92).map(n => String.fromCharCode(n)); // zonder " en \
const SOORT = { M: [0, 1], L: [1, 1], C: [2, 3], Q: [3, 2], Z: [4, 0] };

function getal(v) {
  let n = v >= 0 ? v * 2 : -v * 2 - 1, uit = '';
  while (n >= 45) {
    uit += LETTERS[45 + (n % 45)];
    n = Math.floor(n / 45);
  }
  return uit + LETTERS[n];
}

/** [d] is een pad van alleen absolute M, L, C, Q en Z, met spaties ertussen (zie norm.js). */
export function kort(d) {
  const deel = d.split(' ');
  let i = 0, x = 0, y = 0, x0 = 0, y0 = 0, uit = '';
  while (i < deel.length) {
    const [soort, punten] = SOORT[deel[i++]];
    uit += LETTERS[soort];
    for (let k = 0; k < punten; k++) {
      const nx = Math.round(+deel[i++] * 10), ny = Math.round(+deel[i++] * 10);
      uit += getal(nx - x) + getal(ny - y);
      [x, y] = [nx, ny];
    }
    if (soort === 0) [x0, y0] = [x, y];
    if (soort === 4) [x, y] = [x0, y0];
  }
  return uit;
}
