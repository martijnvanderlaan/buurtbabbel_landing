// Dezelfde dag op een telefoon of tablet. Met je vinger veeg je de pagina omhoog, en dan hoort hij ook omhoog te gaan: hier geen
// wandeling opzij (day.js), maar alles onder elkaar. Bovenaan staan twee buren aan de schutting. Daaronder heeft elk onderdeel een
// eigen kaart, met het stukje straat op dat uur, de buur die erbij hoort en de telefoon achter de schutting.
//
// Elk plaatje is een gewoon stuk van de pagina: het scrolt mee, en waar je ook stopt, op een kaart staat iedereen er helemaal.
// Het tekent alleen als het in beeld is (scenes.js).

import { clamp, dutchClock, fencePicture, layFence, lightAt, now, seasonOf, sunAt } from "/assets/street/street.js?v=13c1992b19";
import { measureNotice, NOTICES, paintNotice, paintTown } from "/assets/home/town.js?v=464f3778c1";
import { look, neighbour, paintOf } from "/assets/home/neighbours.js?v=e1e9d4f0ee";
import { ARMS, CAST, START, STOPS } from "/assets/home/stops.js?v=6bda66cc7b";

const $ = (s, r = document) => r.querySelector(s);
const { max, min, round, sin } = Math;
/** Hoe hoog de balk is, en een hoogte waarop je de zon of de maan niet ziet: ver boven het plaatje. */
const BAR = 58, HIDDEN = 9999;

/** De straat rond [cam] om [clock] minuten na middernacht, tot aan de schutting op [rail]. [middle] is waar je naar kijkt, [sun] waar de zon of de maan hangt: [plek, hoogte boven de straat]. */
function paintStreet(brush, { cam, clock, rail, k, middle, sun, people, door, t, spare }) {
  const date = dutchClock(clock), { elevation } = sunAt(date), season = seasonOf(date), light = lightAt(elevation, season, door), ground = rail - 50 * k;
  brush.begin({ light, date, clock, time: t, spare });
  // De zon hangt het hele jaar op deze plek: in de zomer staat hij hoger, maar dan zou hij achter de balk of de telefoon raken.
  brush.sky(ground, { k, x: sun[0], low: sun[1], elevation: elevation > -2 ? 0 : elevation, date, sunFrom: sun[0] / brush.width, sunTo: sun[0] / brush.width });
  return { light, ...paintTown(brush, { cam, k, middle, ground, hour: clock / 60, season, time: t, people }) };
}

/** De planken onder een plaatje, in het licht van dat uur. Eén keer getekend, tot het vlak of het licht verandert. */
function boards() {
  let key = "", image = null;
  return (brush, light, rail, plank) => {
    const { width, height, ratio, ctx } = brush, color = paintOf(light), wide = plank * 12, high = height - rail, now = `${color}|${plank}|${high}|${ratio}`;
    if (now !== key) { key = now; image = fencePicture(wide, high, plank, ratio, { color }); }
    layFence(ctx, image, { from: ((width / 2 - plank / 2) % plank) - plank, top: rail, wide, high, width });
  };
}

// ---------------------------------------------------------------- bovenaan

/** Je staat achter je schutting en twee buren kijken eroverheen. De titel staat op de planken. */
export function opening(canvas, { still, door, talk }) {
  const text = $(".hero", canvas.parentElement), planks = boards();
  let W = 0, rail = 0, kn = 1, cast = CAST.small, heads = [];
  return {
    fitted(brush) {
      W = brush.width; rail = text.offsetTop;
      if (!W) return;
      cast = W < 900 ? CAST.small : CAST.wide;
      heads = cast.map(([, x]) => W * (0.5 + x));
      // Zo groot als het past: boven de hoofden is plek voor de tekstwolk en de balk.
      kn = clamp(min(W / 292, (rail - 126) / 105), 0.9, 2.3);
      talk.join(cast);
    },
    paint(brush, t, spare) {
      if (talk.quiet ? t > 0.9 || still() : !still() && talk.due(t)) talk.tell(t);
      const k = kn * 0.91, ground = rail - 50 * k, open = [BAR, rail - 110 * kn - 62];
      // De zon hangt tussen de huizen, tussen de balk en de tekstwolk. Op een laag scherm is daar geen plek voor.
      const high = open[1] - open[0] > 72 * k ? (ground - (open[0] + open[1]) / 2) / k : HIDDEN;
      const { light } = paintStreet(brush, { cam: START.at, clock: START.clock, rail, k, middle: W / 2, sun: [W / 2 + START.sun[0] * k, high], door: door(), t, spare });
      const fronts = cast.map(([who], i) => {
        const { looks, talks, nods, brow } = talk.act(i, t, heads, kn);
        return neighbour(brush, who, heads[i], rail, kn, { t, seed: i + 1, light: light.near, looks: looks ?? look(canvas, heads[i], rail - 60 * kn, kn, t, i + 1, still()), talks, nods, pose: { brow } });
      });
      planks(brush, light.near, rail, 44 * kn);
      for (const arms of fronts) arms?.();
      talk.place({ t, heads, scale: kn, rail, width: W, top: BAR + 14 });
    },
  };
}

// ---------------------------------------------------------------- per onderdeel een kaart

/**
 * De maten van een kaart van [width] bij [height], voor de buur van [stop]. De telefoon staat rechts, achter de schutting. In de
 * ruimte ernaast ([free]) staat de buur precies in het midden, met zijn armen erbij: zo raakt hij de rand en de telefoon niet.
 */
export function seat(width, height, stop) {
  const wide = round(width * 0.56), right = round(width * 0.045), top = round(height * 0.07);
  const kn = clamp(width / 290, 1, 1.6), rail = round(height - 30 * kn), free = width - right - wide, [from, to] = stop.arms ?? ARMS;
  return { wide, right, top, kn, rail, free, x: free / 2 - ((from + to) / 2) * kn };
}

/** Links de buur, rechts de telefoon, en daarachter de straat zoals hij er op dat uur bij ligt. */
export function card(canvas, { still, door }) {
  const el = canvas.closest(".stop"), i = STOPS.findIndex((s) => s.name === el.dataset.stop), stop = STOPS[i], phone = $(".phone", el), planks = boards();
  let rail = 0, k = 1, kn = 1, free = 0, x = 0;
  return {
    fitted(brush) {
      if (!brush.width) return;
      const place = seat(brush.width, brush.height, stop);
      ({ rail, kn, free, x } = place); k = kn * 0.92;
      phone.style.cssText = `--pw:${place.wide}px;top:${place.top}px;right:${place.right}px;clip-path:inset(-60px -60px calc(100% - ${rail - place.top}px))`;
    },
    paint(brush, t, spare) {
      const middle = free / 2, [aside, high] = stop.card ?? [0, HIDDEN];
      // Op een lage kaart past de zon niet boven de huizen. Dan is hij er niet, in plaats van half.
      const sun = [middle + aside * k, high * k > rail - 87 * k ? HIDDEN : high];
      const { light, X, Y } = paintStreet(brush, { cam: stop.at, clock: stop.clock, rail, k, middle, sun, people: false, door: door(), t, spare });
      if (stop.name === "om-de-hoek") notice(brush.ctx, X, Y, t);
      const talks = !still() && now(t, 5.5, 2.2, i) > 0.2;
      const arms = neighbour(brush, stop.who, x, rail, kn, { t, seed: i + 9, light: light.near, looks: look(canvas, x, rail - 60 * kn, kn, t, i + 9, still()), talks });
      planks(brush, light.near, rail, 44 * kn);
      arms?.();
    },
  };

  /** Naast de telefoon is plek voor één bekendmaking: het huis in de steigers. */
  function notice(ctx, X, Y, t) {
    const { x, far } = NOTICES[1], told = { r: 10, size: 13, what: "", far }, { wide } = measureNotice(ctx, told);
    paintNotice(ctx, min(X(x), free - wide - 26), max(48, Y(-150)) + (still() ? 0 : 1.4 * k * sin(t * 1.7)), told);
  }
}
