// De plattegrond van de straat op de homepage: wat waar staat, wie er bezig is en wie er langskomt.
// Een regel is [tekening, plek, voet, maat, houding]. Plek in straateenheden, net als in de app
// (app/assets/street/street.json, "street"): een mens is ongeveer 45 eenheden hoog.

import { between, chance, smooth } from "/assets/street/street.js?v=de1f2fd5d2";

const { abs, floor, min, sin } = Math;

/** Wat ver weg staat schuift langzamer mee: [depth] is het deel van de wandeling dat het meedoet. */
export const FAR = [
  { depth: 0.06, items: [["cloud", -210, -206, 0.7], ["cloud", 26, -172, 0.52], ["cloud", 210, -214, 0.62], ["cloud", 372, -184, 0.5], ["cloud", 520, -216, 0.7], ["cloud", 700, -190, 0.56]] },
  { depth: 0.16, items: [["skyline2", -452, 0, 0.5], ["skyline", 28, 0, 0.5], ["skyline2", 508, 0, 0.5], ["skyline", 988, 0, 0.5], ["turbine", -40, 0, 0.56], ["turbine", -8, 0, 0.45, { blade: 70 }], ["turbine", 452, 0, 0.5, { blade: 30 }], ["turbine", 826, 0, 0.52, { blade: 50 }]] },
  { depth: 0.34, items: [["church", -128, 0, 0.56], ["treeColumn", -30, 0, 0.42], ["treeColumn", -12, 0, 0.36], ["treeColumn", 262, 0, 0.44], ["treeColumn", 284, 0, 0.38], ["church", 600, 0, 0.52], ["treeColumn", 700, 0, 0.4], ["treeColumn", 930, 0, 0.42], ["treeColumn", 952, 0, 0.36], ["church", 1220, 0, 0.54], ["treeColumn", 1320, 0, 0.4], ["treeColumn", 1500, 0, 0.42]] },
];

export const HOUSES = [
  // Vandaag: het stukje straat voor je schutting
  ["terrace7", -548, 0, 0.44], ["terrace2", -424, 0, 0.44], ["terrace5", -302, 0, 0.44], ["terrace", -180, 0, 0.44], ["flats", 26, 0, 0.47], ["newbuild", 244, 0, 0.46], ["newbuild2", 364, 0, 0.46],
  // Om de hoek: hier wordt gebouwd
  ["terrace4", 560, 0, 0.44], ["townhouse", 692, 0, 0.46], ["terrace6", 980, 0, 0.44], ["townhouse2", 1104, 0, 0.46], ["terrace3", 1208, 0, 0.44],
  // Agenda: het plein
  ["communityHouse", 1452, 0, 0.5], ["terrace5", 1900, 0, 0.44], ["townhouse", 2026, 0, 0.46],
  // Nieuws: de hoek met de winkel
  ["flats2", 2168, 0, 0.42], ["shop", 2384, 0, 0.48], ["terrace7", 2612, 0, 0.44], ["townhouse2", 2738, 0, 0.46], ["terrace2", 2840, 0, 0.44],
  // Jouw huis, tussen de heggen
  ["terrace4", 3012, 0, 0.48], ["homeTerrace", 3240, 0, 0.5, { away: 1 }], ["terrace6", 3470, 0, 0.48],
  // Afval: de bakken aan de weg
  ["detached", 3800, 0, 0.46], ["terrace3", 4010, 0, 0.44], ["flats2", 4150, 0, 0.44], ["terrace", 4340, 0, 0.44], ["newbuild2", 4470, 0, 0.46],
];

export const THINGS = [
  ["treeRound", -46, 2, 0.62], ["lamppost", 6, 3, 0.74], ["tree", 224, 2, 0.6], ["shrub2", 206, 2, 0.7], ["shrub", -318, 2, 0.6],
  ["treeColumn", 500, 0, 0.52], ["bookExchange", 536, 3, 0.62], ["scaffold", 690, 2, 0.62], ["treeTaped", 938, 2, 0.6], ["barrier", 866, 6, 0.62], ["cone", 852, 8, 0.62], ["cone", 956, 8, 0.62], ["digger", 822, 5, 0.66], ["cafeTable", 1030, 5, 0.5], ["chairRight", 1056, 5, 0.5],
  ["treeRound", 1400, 1, 0.6], ["lamppost", 1434, 3, 0.74], ["tree", 1868, 1, 0.62], ["stage", 1586, 6, 0.5], ["adPillar", 1752, 4, 0.62], ["stall", 1806, 5, 0.52], ["stallFlowers", 1922, 5, 0.52], ["stallGoods", 2042, 5, 0.52],
  ["treeRound", 2140, 1, 0.56], ["postbox", 2352, 4, 0.62], ["lamppost", 2370, 3, 0.74], ["bench", 2574, 4, 0.54], ["treeRound", 2596, 1, 0.56], ["shrub2", 2716, 2, 0.7],
  ["tree", 2968, 1, 0.66], ["shrub2", 3142, 2, 0.86], ["shrub", 3206, 2, 0.8], ["lamppost", 3222, 3, 0.74], ["shrub2", 3352, 2, 0.8], ["shrub", 3420, 2, 0.8], ["treeColumn", 3450, 1, 0.56],
  ["treeRound", 3596, 1, 0.62], ["shrub2", 3612, 2, 0.8], ["bench", 3640, 4, 0.54], ["lamppost", 3676, 3, 0.74], ["shrub2", 3734, 2, 0.8], ["tree", 3772, 1, 0.6],
  ["treeColumn", 3992, 1, 0.54], ["binGreen", 4062, 6, 0.6], ["binGreen", 4092, 6, 0.6], ["binGreen", 4122, 6, 0.6], ["lamppost", 4146, 3, 0.74], ["treeRound", 4330, 1, 0.6], ["container", 4306, 6, 0.66],
];
/** Alleen in de zomer. */
export const BLOOMING = [["hollyhock", 3216, 2, 0.6], ["hollyhock2", 3392, 2, 0.6], ["hollyhock", 532, 2, 0.6], ["sunflower", 3230, 2, 0.6], ["sunflower", -326, 2, 0.6]];

/** Wie er bezig is, en tussen welke uren. Buiten die uren zijn ze thuis. "warm": alleen in lente en zomer. */
export const BUSY = [
  ["painter", 268, 6, 0.47, 9, 17], ["chat", 66, 7, 0.47, 9, 17], ["catSit", 176, 6, 0.4, 0, 24], ["gardener", -254, 6, 0.47, 9, 18, "warm"],
  ["surveyor", 912, 7, 0.47, 9, 16], ["reader", 2574, 5, 0.47, 9, 18], ["musician", 1650, -5, 0.47, 12, 17], ["chat", 1716, 8, 0.47, 12, 17], ["hopscotch", 1530, 8, 0.47, 12, 17], ["football", 1880, 10, 0.47, 12, 17],
  ["yoga", 1980, 8, 0.47, 12, 15], ["postie", 2452, 7, 0.47, 9, 17], ["chat", 3712, 7, 0.47, 18, 22],
];

/** Wie er langskomt: [tekening, van, tot, eenheden per tel (negatief: naar links), vanaf, tot uur, op het fietspad, maat]. */
export const PASSING = [
  ["bike1", -900, 1300, 96, 7, 19, true], ["cargoBike", -700, 1500, -78, 8, 18, true], ["walk_ella", -600, 700, 26, 7, 18], ["walk_henk", -500, 900, -20, 8, 18], ["dog", -471, 929, -20, 8, 18, false, 0.5],
  ["bike2", 300, 2300, 104, 8, 19, true], ["walk_joost", 300, 1300, 24, 8, 16], ["pram", 500, 1700, -22, 9, 17], ["walk_yas", 1200, 2300, 24, 10, 18], ["walk_sem", 1250, 2200, 31, 10, 18], ["rollator", 1300, 2100, -14, 10, 17],
  ["bike3", 1500, 3300, -98, 9, 21, true], ["walk_mei", 1900, 3000, 25, 10, 19], ["walk_dwight", 2000, 2900, -26, 10, 20], ["bike4", 2900, 4700, 92, 16, 23, true], ["walk_priya", 3500, 4500, -24, 17, 22], ["walk_win", 3500, 4400, 23, 17, 22],
  ["dog", 3529, 4429, 23, 17, 22, false, 0.5], ["bike1", 2900, 4600, -100, 17, 23, true], ["walk_ruud", 3500, 4300, 24, 18, 23],
];

/** De bekendmakingen van de halte Om de hoek, boven de plek waar het gebeurt. Dezelfde als in de app op de telefoon ernaast. */
export const NOTICES = [
  { x: 606, y: -208, what: "Woning splitsen", far: "150 m" }, { x: 752, y: -206, what: "Gevel aanpassen", far: "200 m" }, { x: 838, y: -92, what: "Verkeersbesluit", far: "400 m" },
  { x: 940, y: -148, what: "Bomen kappen", far: "400 m" }, { x: 1032, y: -210, what: "Terras", far: "250 m" },
];

/** Jouw voordeur, in straateenheden: het midden van de drempel, de breedte en de hoogte. */
export const FRONT_DOOR = { x: 3240 + 190 * 0.5, w: 48 * 0.5, h: 98 * 0.5 };

/**
 * Tekent de straat rond [cam]: ver weg, de stoep, de huizen en wie er om [hour] uur buiten is.
 * [cam] komt op [middle] en de grond op [ground]. [opened] hoort van elk huis dat het er staat,
 * zodat de voordeur daar meteen overheen kan.
 */
export function paintTown(brush, { cam, k, zoom = 1, middle, ground, hour, season, time: t, opened }) {
  const kz = k * zoom, { width } = brush, X = (x) => middle + (x - cam) * kz, Y = (y) => ground + y * kz;
  for (const { depth, items } of FAR) {
    const z = 1 + (zoom - 1) * depth, from = middle - cam * depth * k * z;
    if (z < 6) items.forEach(([name, x, y, s, set], i) => brush.draw(name, from + x * k * z, ground + y * k * z, s * k * z, { set, seed: i }));
  }
  brush.street(ground, kz, 200);
  if (zoom < 3) for (let i = -1, first = floor((cam - middle / kz) / 60) * 60; i < width / (60 * kz) + 1; i++) brush.band(ground + 31 * kz, 1.6 * kz, "white@.55", X(first + i * 60), X(first + i * 60 + 26));

  const put = ([name, x, y, s, set], seed, more) => { if (abs(x - cam) * k < width * 1.4) brush.draw(name, X(x), Y(y), s * kz, { set, seed, ...more }); };
  HOUSES.forEach((house, i) => { put(house, i); opened?.(house[0], X, Y, kz); });
  if (season === "summer") BLOOMING.forEach((b, i) => put(b, i));
  THINGS.forEach((thing, i) => put(thing, i));
  if (zoom > 5) return { X, Y, kz };
  const warm = season === "spring" || season === "summer";
  BUSY.forEach(([name, x, y, s, from, to, only], i) => {
    if (hour < from || hour >= to || (only && !warm)) return;
    put([name, x, y, s], i + 40);
    if (name === "musician") for (const j of [0, 1, 2]) {
      const u = (t / 3.4 + j / 3) % 1;
      brush.draw("note", X(x + 20 + 16 * u + 5 * sin(t * 1.6 + j * 2)), Y(y - 40 - 56 * u), 0.62 * kz, { alpha: min(1, u * 5) * (1 - smooth(between(0.6, 1, u))) });
    }
  });
  PASSING.forEach(([name, from, to, speed, first, last, wheels, size = wheels ? 0.5 : 0.47], i) => {
    if (hour < first || hour >= last) return;
    const long = to - from, way = t * abs(speed) + chance(i * 13 + 5) * long, x = speed > 0 ? from + (way % long) : to - (way % long);
    put([name, x, wheels ? 27 : 9 + (i % 3), speed > 0 ? size : -size], i + 80, { animate: (pose) => pose.travel(name, way / size, t, i) });
  });
  return { X, Y, kz };
}

/** Meeuwen in de winter, zwaluwen in de zomer. 's Avonds slapen ze. */
export function paintBirds(brush, { k, ground, season, time: t, high = 1 }) {
  if (brush.light.elevation < 1) return;
  const wide = brush.width / k + 120, name = season === "summer" ? "swallow" : "gull";
  [[0, 214, 15, 0.62], [58, 226, 13.4, 0.5], [31, 200, 14.2, 0.44], [330, 236, -11, 0.4]].forEach(([from, up, speed, s], i) => {
    const x = (((from + t * speed) % wide) + wide) % wide;
    brush.draw(name, (x - 60) * k, ground - (up + 7 * sin(t * 0.7 + i * 2)) * k * high, (speed < 0 ? -s : s) * k, { seed: i });
  });
}
