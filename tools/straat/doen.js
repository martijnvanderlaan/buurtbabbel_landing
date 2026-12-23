// doen.js: mensen die iets doen, met wat ze daarvoor nodig hebben. Dit is wat er in de buurt te doen is.
// Eén ding tegelijk, en rustig: wie leest, leest. De houding zelf komt uit de maquette.
import { b, c, clip, e, g, l, p, rond } from './kern.js';
import { bal, blok, stoel } from './ding.js';
import { cm, doener, loper, plekvan } from './figuur.js';

const vl = (x, y, w, h, f, r = 0, o) => b(rond(x), rond(y), rond(w), rond(h), r, f, o);

/** Henk met zijn krant. Hij zit op een bank: die staat er los onder. */
export const lezer = () => doener('lezer');

/** Koffie drinken op een stoel; de tafel staat ernaast. In rust houdt Ruud zijn kopje laag, bij 'slok' brengt hij het naar zijn mond. */
export const koffie = () => doener('koffie', { beweeg: { onder: { r: [24, 'slok', -24] } }, tussen: { voor_ver: g({ x: -3 }, stoel(1)) } });
export const koffier = () => doener('koffier', { beweeg: { onder: ['praat', -7] }, tussen: { voor_ver: g({ x: 3 }, stoel(-1)) } });

/** Piet geeft de planten water. Het water komt uit de tuit, waar die ook is. */
export const gieter = () => {
  const [x, y] = plekvan('gieter', 'tuit');
  return g(
    {},
    doener('gieter', { beweeg: { onder: ['giet', 4] } }),
    g({ x, y, o: [0.75, 'tik', 0.25] }, l(`M0 0C5 3 8 ${rond(-y * 0.4)} 9 ${rond(-y - 9)}M-1 1.4C3 5 5 ${rond(-y * 0.45)} 5.6 ${rond(-y - 9)}M1 -1C8 1 12 ${rond(-y * 0.38)} 13 ${rond(-y - 9)}`, '*#CFE6EC@.95', 0.9)),
    g({ x: rond(x + 10) }, p('M-11 -10H11L8.6 0H-8.6Z', 'roest'), p('M-11 -10H-5.6L-4.4 0H-8.6Z', 'roest-'), p('M-9 -10C-13 -18 -10 -24 -5 -22C-6 -30 3 -33 5 -25C11 -28 15 -19 9 -10Z', 'blad'), p('M-9 -10C-13 -18 -10 -24 -5 -22C-5 -17 -5 -13 -4 -10Z', 'bladd')),
  );
};
/** Win verft de gevel van de buurt op. */
export const schilder = () => doener('schilder', { beweeg: { onder: ['kwast', 7] } });
export const muzikant = () => doener('muzikant', { beweeg: { onder: ['tokkel', 4.5] } });

/** Ayse roert in een grote pan soep. */
export const roerder = () =>
  g(
    {},
    doener('roerder', {
      beweeg: { onder: ['roer', 4] },
      tussen: {
        voor_onder: null,
        na_onder: g(
          { x: 24 },
          cm(
            g({ o: [0.5, 'tik', 0.3], y: [0, 'tik', -3] }, l('M-10 -118C-16 -130 -4 -138 -10 -152M10 -118C4 -130 16 -140 9 -156', '*wit@.75', 3.4)),
            vl(-46, -72, 5, 72, 'donker'), vl(41, -72, 5, 72, 'donker'), blok(-52, -78, 104, 8, 'hout', 22), vl(-22, -84, 44, 6, 'antra'),
            vl(-40, -108, 8, 5, 'metaal--', 2), vl(32, -108, 8, 5, 'metaal--', 2), p('M-32 -116H32V-90C32 -86 29 -84 26 -84H-26C-29 -84 -32 -86 -32 -90Z', 'metaal'), p('M-32 -116H-16V-84H-26C-29 -84 -32 -86 -32 -90Z', 'metaal-'), vl(-34, -119, 68, 5, 'metaal+', 2),
          ),
        ),
      },
    }),
  );
/** Een affiche plakken op de peperbus. */
export const plakker = () =>
  g({}, g({ x: 31, y: -84 }, vl(-13, 0, 26, 39, 'boter'), vl(-13, 0, 26, 3, 'boter-'), p('M-8 27C-3 12 3 12 8 27Z', 'zalm'), c(4, 9, 3, 'teal'), vl(-8, 31, 16, 1.5, 'donker@.7'), vl(-8, 34, 10, 1.5, 'donker@.7')), doener('plakker', { beweeg: { onder: ['kwast', 6] } }));
export const teller = () => doener('teller', { beweeg: { onder: ['kwast', 1.8] } });
/** Yoga in het park: de boom. De armen gaan mee met de adem. */
export const yoga = () => g({}, blok(-30, -1.6, 56, 2.4, 'teal', 12, 0.8), doener('yoga', { beweeg: { armen: { sy: [1, 'adem', 0.012], py: -66 } }, kijk: 0 }));
/** Twee buren die staan te praten: Ruud legt iets uit, Bep luistert. */
export const praten = () => g({}, g({ x: -23 }, doener('prater1', { beweeg: { onder: ['praat', -9] } })), g({ x: 23 }, doener('prater2')));
/** Voetballen in de straat: Sem trapt, Noor houdt hem tegen. */
export const voetbal = () =>
  g({}, g({ x: -44 }, doener('trap1', { beweeg: { trap: { r: [0, 'd1', 0.8], px: rond(-3.6), py: rond(-32) } } })), g({ x: 46, r: [0, 'd2', 0.6] }, doener('trap2')), g({ x: [0, 'balx', 30], y: [-5.4, 'balh', -10] }, bal()));
/** Hinkelen: de vakken staan op de stoep, en Noor springt. */
export const hinkel = () =>
  g(
    {},
    [0, 1, 2, 3].map(i => p(`M${-34 + i * 23} 5L${-30 + i * 23} -1H${-10 + i * 23}L${-13 + i * 23} 5Z`, null, { k: 'wit@.9', w: 1.1 })),
    g({ y: [0, 'hup', -9] }, doener('hinkel', { beweeg: { ver: { r: [0, 'hup', -10], px: 8, py: -46 }, na: { r: [0, 'hup', 12], px: -6, py: -46 } } })),
  );
/** Een buur die even aanbelt, met een pan soep voor de deur. */
export const beller = () => doener('beller');
/** Win zoekt iets op de plattegrond van de buurt. */
export const zoeker = () => doener('zoeker', { beweeg: { na: { r: [0, 'kwast', 1.6], px: 0, py: -64 } } });
/** Een handje water geven, een praatje: twee buren naast elkaar. */
export const los = { prater1: () => doener('prater1', { beweeg: { onder: ['praat', -9] } }), prater2: () => doener('prater2') };

// ---------- onderweg, met iets erbij ----------
/** De post: een tas om, en een stapel brieven in de hand. */
export const post = () =>
  loper('ella', {
    arm1: [-20, -62],
    hand: g({ x: 1.6, y: 12.6, r: 78 }, vl(-4.4, -2, 9.6, 6.6, 'wit'), vl(-4.4, -2, 9.6, 1.4, 'wit-')),
    achter: null,
    voor: null,
    om: g({}, l('M4.6 -65C0 -56 -5 -48 -8.4 -41', 'bruin', 1.3), p('M-15.6 -42H-1.4L-1 -31C-1 -29.8 -1.8 -29 -3 -29H-14C-15.2 -29 -16 -29.8 -16 -31Z', 'zalm'), p('M-15.6 -42H-11.6L-12 -29H-14C-15.2 -29 -16 -29.8 -16 -31Z', 'zalm-'), p('M-15.8 -42.4H-1.2L-1.4 -36.6H-15.6Z', 'zalm+')),
  });
/** Mei achter de kinderwagen. */
export const wagen = () => {
  const wiel = x => g({ x, y: -7 }, c(0, 0, 6.2, null, { k: 'band', w: 1.6 }), g({ r: [0, 'wiel', 1] }, l('M-5 0H5M0 -5V5M-3.6 -3.6L3.6 3.6M-3.6 3.6L3.6 -3.6', 'metaal', 0.5)), c(0, 0, 1.2, 'metaal'));
  return loper('mei', {
    arm1: [-34, -40], arm2: [-28, -42],
    voor: g({ x: 45 }, l('M-28 -49L-13 -29', 'donker', 1.5), l('M-15 -28L10 -7M14 -27L-9 -7', 'metaal', 1.3), wiel(-11), wiel(12), p('M-18 -40H20C20 -30 13 -24 4 -24H-4C-12 -24 -18 -31 -18 -40Z', 'teal'), p('M-18 -40H-9C-9 -33 -6 -27 -2 -24H-4C-12 -24 -18 -31 -18 -40Z', 'teal-'), p('M1 -40V-57C12 -57 21 -50 21 -40Z', 'teal'), p('M1 -40V-57C6 -55 9 -48 9 -40Z', 'teal-'), vl(-19, -41.4, 41, 2.4, 'creme', 1.2)),
  });
};
/** Bep achter haar rollator. */
export const rollator = () => {
  const wiel = x => g({ x, y: -4.6 }, c(0, 0, 4, 'band'), g({ r: [0, 'wiel', 1] }, l('M-2.6 0H2.6M0 -2.6V2.6', 'metaal', 0.7)));
  return loper('bep', { arm1: [-26, -34], arm2: [-20, -36], voor: g({ x: 24 }, l('M-6 -43L-3 -42L10 -5M-3 -42L-9 -5M-5.4 -22H4', 'metaal', 1.7), wiel(-9), wiel(10), blok(-6, -28, 13, 10, 'pruim', 4, 1), vl(-7, -29.6, 15, 2, 'donker', 1), l('M-9.4 -43.4L-3 -42.4', 'donker', 2.4)) });
};
/** Maud in haar rolstoel. De wielen draaien als ze rijdt. */
export const rolstoel = () =>
  g(
    {},
    g({ x: -4, y: -14 }, c(0, 0, 13, null, { k: 'band-', w: 1.6 })),
    cm(vl(-32, -92, 6, 48, 'donker'), vl(-42, -94, 14, 5, 'donker', 2), blok(-30, -52, 54, 6, 'teal', 12, 1), l('M22 -48L44 -14H58', 'metaal', 4)),
    g({ y: 0 }, doener('rolstoel', { beweeg: { onder: ['duw', 9] } })),
    g({ x: 19, y: -4.4 }, c(0, 0, 3.6, 'band'), c(0, 0, 1.2, 'metaal')),
    g({ x: -5, y: -14 }, c(0, 0, 13.4, null, { k: 'band', w: 1.8 }), c(0, 0, 11, null, { k: 'metaal', w: 0.9 }), g({ r: [0, 'wiel', 1] }, l('M-12 0H12M0 -12V12M-8.5 -8.5L8.5 8.5M-8.5 8.5L8.5 -8.5', 'metaal@.8', 0.5)), c(0, 0, 1.8, 'metaal')),
  );
export { bal, clip, e };
