// decor.js: één straat, van Vandaag tot Jij. Maten in punten van het scherm, grond op y = 0, x loopt door over alle tabs.
// Elk ding: [naam, x, y, schaal, {params}]. Schaal negatief = gespiegeld. Laag d: diepte (0 = oneindig ver, 1 = de straat zelf).
//
// Drie afspraken houden het rustig:
//   1. Vooraan is alles op één maat (RIJ): een buur past door de deur waar hij voor staat.
//   2. Per halte staat er één gebouw, rechts. Links blijft het laag, want daar staat de titel van de pagina.
//   3. Eén die iets doet per halte. De rest is lucht.
export const PLEK = { vandaag: 0, hoek: 520, agenda: 1040, nieuws: 1560, jij: 2080, afval: 2600, boeken: 340, zaal: 868 };
/** De maat van de straat vooraan: 0,47 punt per eenheid, dus een buur is 38 punten en een voordeur 48. */
const RIJ = 0.47;
export const LAGEN = [
  { d: 0.06, i: [['wolk', -170, -212, 0.62], ['wolk', 236, -226, 0.5]] },
  { d: 0.16, i: [['verte2', -460, 0, 0.62], ['verte', -66, 0, 0.62], ['verte2', 328, 0, 0.62], ['verte', 722, 0, 0.62]] },
  { d: 0.34, i: [['kerk', 60, 0, 0.36], ['kerk', 632, 0, 0.36]] },
  // de rij aan de overkant van het plantsoen: verder weg, dus kleiner
  { d: 0.62, i: [['rijtje2', -240, 0, 0.35], ['rijtje6', -152.5, 0, 0.35], ['rijtje4', -327.5, 0, 0.35], ['rijtje3', -415, 0, 0.35]] },
  {
    d: 1,
    i: [
      // voor je deur
      ['portiek', 80, 0, 0.5],
      ['boom', 300, 2, RIJ],
      // om de hoek
      ['struik2', 352, 2, 0.5],
      ['minibieb', 398, 4, RIJ],
      ['boomzuil', 446, 1, RIJ],
      ['struik', 462, 2, 0.5],
      ['rijtje3', 572, 0, RIJ],
      ['steiger', 631, 2, RIJ],
      ['rijtje7', 689.5, 0, RIJ],
      ['hekje', 526, 6, RIJ],
      ['pion', 502, 8, RIJ],
      // het plein
      ['boomrond', 884, 1, RIJ],
      ['peperbus', 962, 4, RIJ],
      ['buurthuis', 1048, 0, RIJ],
      ['boom', 1290, 1, RIJ],
      ['kraam', 1000, 7, RIJ],
      // de hoek met de winkel
      ['boom', 1404, 1, RIJ],
      ['struik2', 1420, 2, 0.5],
      ['bank', 1484, 4, RIJ],
      ['brievenbus', 1556, 5, RIJ],
      ['winkel', 1592, 0, RIJ],
      ['rijtje5', 1735, 0, RIJ],
      // bij jou
      ['struik2', 1890, 2, 0.5],
      ['boomrond', 1934, 1, RIJ],
      ['stokroos', 2070, 3, 0.5],
      ['stokroos2', 2082, 3, 0.44],
      ['jouwhuis', 2110, 0, RIJ],
      ['boom', 2300, 1, RIJ],
      // afval
      ['struik2', 2400, 1, 0.62],
      ['struik2', 2478, 1, 0.62],
      ['boomzuil', 2580, 0, RIJ],
      ['portiek2', 2626, 0, RIJ],
    ],
  },
];
/** Wie er rustig iets doet op straat, als het er het moment voor is. */
export const MENSEN = [
  ['lezer', 1480, 5, RIJ],
  ['teller', 548, 8, -RIJ],
  ['gieter', 2030, 6, RIJ],
];

// ---------- grote platen, per soort: voor een pagina en voor een kaart zonder foto ----------
// Een uitsnede van dezelfde straat, van dichtbij. x = 0 is het midden; -186 tot 186 is altijd in beeld, en 194 omhoog.
// Mensen en huizen staan ook hier op één maat. Achter de een die iets doet blijft het stil.
const VER = ['verte2', -262, 0, 0.82], VER2 = ['verte', -262, 0, 0.82];
const M = 1.3, H = 1.17;
/** Wie stilstaat in plaats van loopt. */
const STIL = { a1: 2 };
/** Wie iets uitlegt: één hand omhoog, en af en toe aan het woord. */
const PRAAT = { a1: -26, u1: -72, praat: 1 };
export const PLAAT = {
  muziek: { grond: 'plein', i: [VER, ['kerk', -148, 0, 0.62], ['rijtje4', 40, 0, H], ['muzikant', -62, 13, M], ['noot', -2, -104, 1.1], ['noot', 20, -134, 0.8], ['loop_priya', 84, 15, -M, STIL]] },
  kinderen: { grond: 'plein', i: [VER2, ['rijtje2', -330, 0, H], ['boom', 142, 0, 1.06], ['hinkel', -8, 18, 1.42], ['bal', 108, 16, 1.4]] },
  sport: { grond: 'gras', i: [VER, ['boomzuil', -168, 0, 0.96], ['boomzuil', 166, 0, 0.96], ['struik2', -80, 2, 1.2], ['pion', -128, 16, M], ['pion', 128, 16, M], ['voetbal', 0, 18, 1.44]] },
  cultuur: { grond: 'plein', i: [VER2, ['herenhuis2', -248, 0, 1], ['boomrond', 176, 0, 1.06], ['peperbus', 74, 10, 1.14], ['plakker', -2, 14, M]] },
  markt: { grond: 'plein', i: [VER, ['kerk', -140, 0, 0.62], ['kraam', 48, 10, 1.3], ['loop_bep', -78, 15, M, { a1: -42, u1: -30 }]] },
  eten: { grond: 'plein', i: [VER2, ['buurthuis', -6, 0, 1.04], ['boom', -156, 0, 1.06], ['roerder', -80, 14, M], ['loop_sem', 22, 16, -M, { a1: -40, u1: -40 }]] },
  buiten: { grond: 'gras', i: [VER, ['boomrond', -140, 0, 1.06], ['boomzuil', 164, 0, 0.96], ['bank', 104, 7, M], ['uitlaten', -40, 16, M]] },
  overig: { grond: 'plein', i: [VER2, ['buurthuis', 6, 0, 1.04], ['boom', -160, 0, 1.06], ['praten', -52, 15, M]] },
  nieuws: { grond: 'stoep', i: [VER, ['boom', -150, 0, 1.06], ['rijtje2', 34, 0, H], ['bank', -52, 10, M], ['lezer', -58, 11, M]] },
  veiligheid: { grond: 'stoep', i: [VER2, ['nieuw2', 52, 0, H], ['struik2', -204, 2, 1.2], ['lantaarn', -86, 5, 0.9], ['loop_dwight', -34, 14, M, PRAAT], ['loop_mei', 24, 15, -M, STIL]] },
  verkeer: { grond: 'stoep', i: [VER, ['boomzuil', -156, 0, 0.96], ['rijtje5', 62, 0, H], ['hekje', 118, 13, M], ['fiets2', -30, 32, M]] },
  wonen: { grond: 'stoep', i: [VER2, ['vrijstaand', -118, 0, 0.8], ['struik2', -262, 3, 1.2], ['wagen', -6, 15, M]] },
  gemeente: { grond: 'plein', i: [VER, ['raadhuis', 54, -4, 0.66], ['boomrond', -160, 0, 0.96], ['loop_win', -98, 15, M, PRAAT], ['loop_henk', -42, 16, -M, STIL]] },
  groen: { grond: 'gras', i: [VER2, ['rijtje6', -300, 0, H], ['boom', 146, 0, 1.06], ['gieter', 0, 15, M]] },
  buurt: { grond: 'stoep', schutting: 1, i: [VER, ['rijtje2', -276, 6, 0.66], ['rijtje6', -111, 6, 0.66], ['boom', 134, 6, 0.86]], buren: [['bep', -96, 0.7, 1], ['dwight', 0, -0.6, 0], ['yas', 100, -0.6, 0]] },
  economie: { grond: 'stoep', i: [VER2, ['winkel', -84, 0, 1.1], ['boom', -156, 0, 1.06], ['loop_mei', -66, 15, M]] },
  zorg: { grond: 'stoep', i: [VER, ['portiek2', 34, 0, 1], ['boom', -156, 0, 1.06], ['rolstoel', -58, 14, M], ['rollator', 66, 15, -M, STIL]] },
  bomen: { grond: 'stoep', i: [VER2, ['rijtje7', -330, 0, H], ['boomband', 70, 5, 1.06], ['teller', 0, 14, M]] },
  plannen: { grond: 'stoep', i: [VER, ['boomzuil', -164, 0, 0.96], ['zandhoop', 160, 5, 1.2], ['teller', -62, 14, M], ['kaartbord', 20, 9, 1.34], ['loop_yas', 88, 15, -M, STIL]] },
  terras: { grond: 'plein', i: [VER2, ['winkel', -20, 0, 1.1], ['boomrond', -164, 0, 1.06], ['terrasje', -36, 14, M], ['koffie', -84, 16, M], ['koffier', 12, 16, M]] },
  evenement: { grond: 'plein', i: [VER, ['podium', 52, 2, 1.12], ['muzikant', 36, -18, 1.12], ['loop_win', -118, 17, M, STIL], ['loop_sem', -84, 18, M, STIL]] },
  bouwen: { grond: 'stoep', i: [VER2, ['rijtje3', -76, 0, H], ['steiger', 70, 3, H], ['teller', -112, 15, M]] },
  overige: { grond: 'stoep', i: [VER, ['rijtje7', -330, 0, H], ['boomrond', 150, 0, 1.06], ['minibieb', 52, 10, 1.4], ['loop_henk', 4, 15, M, { a1: -86, u1: -20 }]] },
  // toestanden: leeg, geen verbinding, storing, alles gezien, niets gevonden
  bel: { grond: 'stoep', i: [['gevel', 0, 0, 1], ['voordeur', 44, 0, 0.72], ['laurier', 140, 5, 0.6], ['beller', -48, 14, 1.64]] },
  stil: { grond: 'stoep', schutting: 1, i: [VER, ['rijtje2', -262, 6, 0.66], ['boom', 112, 6, 0.86]], buren: [['mei', -6, 0.25, 0]], op: [] },
  brug: { grond: 'water', i: [VER2, ['kerk', 132, 0, 0.6], ['brug', -14, 2, 0.84, { brug: 1 }], ['fiets1', -112, -15, 1.06, STIL], ['eend', 62, 27, 1.3]] },
  kapot: { grond: 'stoep', i: [VER, ['rijtje5', -330, 0, H], ['boom', 158, 0, 1.06], ['zandhoop', 88, 8, M], ['teller', -30, 14, M], ['hekje', 62, 20, M]] },
  klaar: { grond: 'stoep', schutting: 1, i: [VER2, ['rijtje6', -222, 6, 0.66], ['boomrond', 116, 6, 0.86]], buren: [['ella', -46, 0.5, 0], ['sem', 58, -0.5, 0]], op: [] },
  zoek: { grond: 'gras', i: [VER, ['boomzuil', -158, 0, 0.96], ['boom', 150, 0, 1.06], ['struik2', -60, 2, 1.2], ['kaartbord', 46, 10, 1.46], ['zoeker', -22, 15, M]] },
};
