// De haltes van de dag op de homepage: waar je bent, hoe laat het daar is en wie er over de schutting kijkt.
// Op een computer loop je erlangs (day.js), op een telefoon of tablet staan ze onder elkaar (small.js).

import { FRONT_DOOR } from "/assets/home/town.js?v=464f3778c1";

/**
 * De zon heeft bij elke halte zijn eigen open stuk lucht, zodat hij nooit achter een kaartje of een tekstwolk komt. Bij de
 * wandeling is dat [sun]: zoveel naast het midden, en zo laag als hij kan staan. Op een kaart is dat [card]: zoveel naast het
 * midden, en zo hoog boven de straat ('s avonds hangt daar de maan). [hair] is hoe hoog die buur boven de rand uitkomt: bij de
 * wandeling hangt het kaartje daar net boven. [arms] is hoe ver iemand links en rechts van zijn midden komt, ook als hij zwaait.
 * Alles in maten van de tekening.
 */
export const STOPS = [
  { name: "vandaag", at: 0, clock: 581, who: "mei", hair: 96, sun: [-13, 175], card: [-10, 115] },
  { name: "om-de-hoek", at: 812, clock: 660, who: "joost", hair: 102, sun: [-102, 200], card: [0, 211] },
  { name: "agenda", at: 1650, clock: 840, who: "noor", hair: 78, sun: [34, 185], card: [4, 195] },
  { name: "nieuws", at: 2456, clock: 960, who: "henk", hair: 95, sun: [46, 190], card: [-4, 182] },
  { name: "afval", at: 3222, clock: 1140, who: "ayse", hair: 102, sun: [-40, 190] },
  { name: "delen", at: 3988, clock: 1214, who: "ella", hair: 98, arms: [-43, 65], sun: [20, 150], card: [-14, 185] },
  { name: "huis", at: FRONT_DOOR.x, clock: 1320, who: "win", hair: 104, sun: [-20, 175] },
];
export const ARMS = [-44, 43];

/** Waar je begint, een eind voor de eerste halte. De schutting staat dan nog hoog en er is minder lucht: de zon hangt er lager. */
export const START = { at: -800, clock: STOPS[0].clock, sun: [-13, 112] };

/**
 * Wie er bij het begin over de schutting kijkt: [buur, plek (deel van de breedte, vanaf het midden)].
 * Eén gesprek: Bep vertelt het aan Dwight, en op een breed scherm luistert Yas mee.
 */
export const CAST = { wide: [["yas", -0.27], ["dwight", 0.1], ["bep", 0.243]], small: [["dwight", -0.215], ["bep", 0.215]] };
