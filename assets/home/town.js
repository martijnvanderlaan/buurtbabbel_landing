// De plattegrond van de straat op de homepage: wat waar staat, wie er bezig is en wie er langskomt.
// Alles staat op één maat (S): een buur past door de voordeur waar hij voor staat. Plek in straateenheden, net als
// in de app (app/assets/street/street.json, "street"): een buur is 38 eenheden hoog, een voordeur 48.
//
// Zo blijft het rustig: per halte één gebouw waar het om gaat, één buur die iets doet, en de rest is lucht.

import { between, chance, lerp, smooth } from "/assets/street/street.js?v=13c1992b19";

const { abs, max, min, sin, PI } = Math;

/** De maat van huizen, mensen en spullen. Een boom mag groter: die groeit door. */
export const S = 0.47;
const TREE = 0.6;

/** Wat ver weg staat schuift langzamer mee: [depth] is het deel van de wandeling dat het meedoet. */
const FAR = [
  { depth: 0.16, items: [["skyline2", -612, 0, 0.5], ["skyline", -292, 0, 0.5], ["skyline2", 28, 0, 0.5], ["skyline", 348, 0, 0.5], ["skyline2", 668, 0, 0.5], ["skyline", 988, 0, 0.5], ["skyline2", 1308, 0, 0.5]] },
  { depth: 0.34, items: [["church", 373, 0, 0.5], ["church", 706, 0, 0.46], ["church", 1308, 0, 0.5]] },
];

/** De wolken drijven langzaam over, en hangen altijd boven de daken. */
const CLOUDS = { depth: 0.06, wide: 1160, items: [[-230, -268, 0.6], [70, -286, 0.5], [440, -262, 0.62], [720, -282, 0.5]] };

const HOUSES = [
  // Het begin: het stukje straat voor je schutting
  ["terrace3", -1442.5], ["terrace7", -1325], ["terrace2", -1207.5], ["terrace5", -1090], ["terrace", -972.5], ["flats", -774], ["newbuild", -550], ["newbuild2", -434.5],
  // Vandaag: een hoog huis, en een kastje met boeken om te ruilen
  ["terrace4", -290], ["terrace6", -172.5], ["townhouse2", 48], ["terrace3", 258], ["terrace5", 375.5],
  // Om de hoek: hier staat een huis in de steigers
  ["townhouse", 562], ["terrace3", 752], ["terrace6", 962],
  // Agenda: het plein, met het raadhuis en het buurthuis
  ["townHall", 1216], ["terrace4", 1380], ["communityHouse", 1560], ["terrace5", 1892], ["terrace2", 2009.5],
  // Nieuws: de hoek met de winkel
  ["flats2", 2176], ["shop", 2392], ["terrace7", 2650], ["terrace", 2767.5], ["terrace3", 2885],
  // Afval en delen: de avond
  ["terrace2", 3132], ["terrace7", 3249.5], ["terrace5", 3367], ["flats2", 3540], ["terrace6", 3736], ["detached", 4070],
  // Jouw huis, tussen de heggen
  ["terrace3", 4303], ["terrace4", 4454], ["homeTerrace", 4658], ["terrace6", 4866], ["terrace", 5064], ["terrace5", 5181.5], ["terrace2", 5299], ["flats", 5440],
];

/** Wat er verder staat: [tekening, plek, voet, maat]. */
const THINGS = [
  ["shrub2", -604, 3], ["tree", -574, 2, TREE], ["lamppost", -304, 3],
  ["bench", -30, 4], ["bookExchange", 4, 4], ["shrub2", 194, 3], ["tree", 226, 2, TREE], ["treeRound", 520, 1, TREE], ["lamppost", 552, 3],
  ["treeTaped", 708, 2, TREE], ["scaffold", 811, 2], ["barrier", 906, 7], ["cone", 880, 9], ["cone", 932, 9], ["treeColumn", 1094, 1, TREE], ["tree", 1346, 1, TREE],
  ["treeRound", 1522, 1, TREE], ["adPillar", 1800, 5], ["treeRound", 1856, 1, TREE],
  ["tree", 2371, 1, TREE], ["bench", 2362, 5], ["postbox", 2546, 5], ["treeColumn", 2610, 1, TREE],
  ["shrub2", 3020, 2], ["treeColumn", 3104, 1, TREE], ["lamppost", 3310, 3], ["tree", 3508, 1, TREE],
  ["treeRound", 3894, 1, TREE], ["bench", 3934, 4], ["lamppost", 3972, 3], ["shrub2", 4014, 2], ["treeColumn", 4262, 1, TREE],
  ["shrub2", 4576, 2], ["tree", 4608, 1, TREE], ["shrub", 4610, 2], ["shrub2", 4780, 2], ["lamppost", 4832, 3], ["treeRound", 5024, 1, TREE],
];
/** Alleen in de zomer. */
const BLOOMING = [["hollyhock", 4646, 2, 0.6], ["hollyhock2", 4788, 2, 0.6], ["hollyhock", 566, 2, 0.6]];

/** Wie er bezig is, en tussen welke uren. Buiten die uren zijn ze thuis. */
const BUSY = [
  ["surveyor", 744, 8, 9, 16.5], ["musician", 1628, 6, 12, 17], ["chat", 1700, 9, 12, 17], ["reader", 2360, 6, 9, 18.5], ["chat", 3988, 9, 17.5, 21.6],
];

/** Wie er langskomt: [tekening, van, tot, eenheden per tel (negatief: naar links), vanaf, tot uur, op het fietspad]. */
const PASSING = [
  ["walk_henk", -1300, 1100, -17, 7, 18.4], ["walk_ella", -1400, 1300, 21, 7, 18.4], ["bike1", -1500, 3000, 62, 7, 18.4, true],
  ["walk_yas", 1100, 2900, 20, 9, 18.4], ["pram", 1000, 2900, -17, 9, 17.4], ["walk_sem", 1300, 2300, 23, 13, 18.4], ["cargoBike", -600, 3000, -50, 8, 18.4, true],
  ["dogWalk", 2900, 5200, 15, 18, 24], ["bike4", 2800, 5400, -58, 18, 24, true],
];

/** De bekendmakingen van de halte Om de hoek, boven de plek waar het gebeurt. Dezelfde als in de app op de telefoon ernaast. */
export const NOTICES = [
  { x: 708, y: -132, what: "Bomen kappen", far: "400 m" }, { x: 811, y: -226, what: "Gevel aanpassen", far: "200 m" }, { x: 906, y: -36, what: "Verkeersbesluit", far: "400 m", left: true },
];

/** Hoe breed de tekst van een speld is. [side] is waar hij begint: links van de punt als daar de plek is. */
export function measureNotice(ctx, { r, size, what, far, left }) {
  ctx.font = `700 ${size}px Figtree, system-ui, sans-serif`;
  const first = what ? ctx.measureText(`${what} `).width + 4 : 0, wide = first + ctx.measureText(far).width;
  return { first, wide, side: left ? -(wide + r * 0.6) : 0 };
}

/** Eén bekendmaking als speld met de punt op ([x], [y]). In het wolkje staat wat het is, als daar plek voor is, en hoe ver. */
export function paintNotice(ctx, x, y, told) {
  const { r, what, far, pop = 1 } = told, { first, wide, side } = measureNotice(ctx, told);
  ctx.save();
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.fillStyle = "#FFFEFB";
  ctx.beginPath(); ctx.roundRect(side - r * 1.4, -r * 3.3, r * 3.4 + wide, r * 2.7, r * 1.35); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 0.8); ctx.lineTo(0, 0); ctx.lineTo(r * 0.62, -r * 0.8); ctx.fill();
  ctx.translate(side, 0);
  ctx.fillStyle = "#1F1813"; ctx.fillText(what, r * 1.15, -r * 1.9);
  ctx.fillStyle = "#0B7670"; ctx.fillText(far, r * 1.15 + first, -r * 1.9);
  ctx.translate(0, -r * 2.12);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.76, PI * 0.75, PI * 2.25); ctx.lineTo(0, r * 1.075); ctx.fill();
  ctx.fillStyle = "#FFFEFB"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 2 * PI); ctx.fill();
  ctx.restore();
}

/** Jouw voordeur, in straateenheden: het midden van de drempel, de breedte en de hoogte. */
export const FRONT_DOOR = { x: 4658 + 204 * S, w: 52 * S, h: 102 * S };

/** Waar de bakken staan op de avond voor het ophalen, en waar de laatste vandaan komt. */
const BINS = { from: 3120, places: [3246, 3264, 3282], foot: 8 };

/**
 * Tekent de straat rond [cam]: ver weg, de stoep, de huizen en wie er om [hour] uur buiten is.
 * [cam] komt op [middle] en de grond op [ground]. [opened] hoort van elk huis dat het er staat,
 * zodat de voordeur daar meteen overheen kan. [bins] is hoe lang geleden de buurvrouw met de bak op pad ging.
 * Zonder [people] is er niemand op straat: op een smal stukje zou je anders halve voorbijgangers zien.
 */
export function paintTown(brush, { cam, k, zoom = 1, middle, ground, hour, season, time: t, opened, bins = 99, people = true }) {
  const kz = k * zoom, { width } = brush, X = (x) => middle + (x - cam) * kz, Y = (y) => ground + y * kz;
  if (zoom < 3) CLOUDS.items.forEach(([x, y, s], i) => {
    const at = ((((x + 360 + t * 0.4) % CLOUDS.wide) + CLOUDS.wide) % CLOUDS.wide) - 360;
    brush.draw("cloud", middle + (at - cam * CLOUDS.depth) * k, ground + y * k, s * k, { seed: i });
  });
  for (const { depth, items } of FAR) {
    const z = 1 + (zoom - 1) * depth, from = middle - cam * depth * k * z;
    if (z >= 6) continue;
    items.forEach(([name, x, y, s], i) => {
      // Op een smal scherm is naast de zon geen ruimte voor de kerk.
      if (name === "church" && x < 0 && width < 900) return;
      brush.draw(name, from + x * k * z, ground + y * k * z, s * k * z, { seed: i });
    });
  }
  brush.street(ground, kz, 200);

  const put = (name, x, y, s, seed, more) => { if (abs(x - cam) * k < width * 1.4) brush.draw(name, X(x), Y(y), s * kz, { seed, ...more }); };
  HOUSES.forEach(([name, x, set], i) => { put(name, x, 0, S, i, { set }); opened?.(name, X, Y, kz); });
  if (season === "summer") BLOOMING.forEach(([name, x, y, s], i) => put(name, x, y, s, i));
  THINGS.forEach(([name, x, y, s = S], i) => put(name, x, y, s, i));
  if (zoom > 5) return { X, Y, kz };

  // Wie komt of gaat, doet dat rustig: niemand staat er ineens.
  const there = (from, to) => min(between(from, from + 0.14, hour), 1 - between(to - 0.14, to, hour));
  if (people) BUSY.forEach(([name, x, y, from, to], i) => {
    const alpha = there(from, to);
    if (alpha <= 0) return;
    put(name, x, y, S, i + 40, { alpha });
    if (name === "musician") for (const j of [0, 1, 2]) {
      const u = (t / 4.2 + j / 3) % 1;
      brush.draw("note", X(x + 18 + 16 * u + 4 * sin(t * 1.3 + j * 2)), Y(y - 34 - 46 * u), 0.52 * kz, { alpha: alpha * min(1, u * 5) * (1 - smooth(between(0.6, 1, u))) });
    }
  });
  if (hour > 17) rollBin(t);
  if (people) PASSING.forEach(([name, from, to, speed, first, last, wheels], i) => {
    const alpha = there(first, last), long = to - from, way = t * abs(speed) + chance(i * 13 + 5) * long, x = speed > 0 ? from + (way % long) : to - (way % long);
    if (alpha > 0) put(name, x, wheels ? 27 : 9 + (i % 3) * 1.5, speed > 0 ? S : -S, i + 80, { alpha, animate: (pose) => pose.travel(name, way / S, t, i) });
  });
  return { X, Y, kz };

  /** Een buurvrouw rijdt de laatste bak naar de weg, laat hem rechtop vallen en loopt door. */
  function rollBin(t) {
    const { from, places: [last, ...rest], foot } = BINS, dusk = there(17.4, 30);
    rest.forEach((x, i) => put("binSide", x, foot, S, i, { alpha: dusk }));
    // Zo ver rijdt de bak achter haar aan: de handgreep ligt dan precies in haar hand.
    const behind = 52 * S, speed = 25, walk = (last + behind - from) / speed, u = bins - walk;
    if (bins <= 0) return;
    const at = u < 0 ? from + bins * speed : last + behind, drop = min(1, max(0, u / 0.34)), bounce = u > 0.34 && u < 0.8 ? 0.1 * abs(sin(((u - 0.34) / 0.23) * PI)) * (1 - (u - 0.34) / 0.46) : 0;
    put("binSide", at - behind, foot, S, 9, { alpha: dusk * min(1, bins * 3), animate: (pose) => pose.set({ tip: 1 - drop * drop + bounce }) });
    const on = max(0, u - 0.9), x = at + on * speed * smooth(min(1, on / 0.5)), far = x - from;
    if (x > cam + (width - middle) / k + 60) return;
    const lets = smooth(min(1, max(0, u / 0.4)));
    put("walk_win", x, foot + 1, S, 9, {
      alpha: dusk * min(1, bins * 3),
      animate: (pose) => {
        if (u < 0 || on > 0) pose.travel("walk_win", far / S, t, 9); else pose.standing(t, 9);
        if (u < 0.4) pose.set({ shoulder1: lerp(45, 0, lets), elbow1: lerp(-2, 0, lets), bend: 0.35 * (1 - lets) });
      },
    });
  }
}
