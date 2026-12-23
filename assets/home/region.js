// Hoe ver je buurt reikt: je eigen straat, de buurt op fietsafstand, de stad en de regio.
// Het is één lange strook. Kies je een ander bereik, dan reis je erheen: lopend, op de fiets, met de
// tram of met de trein. Plekken in straateenheden, zoals in town.js, en op dezelfde maat.

import { S } from "/assets/home/town.js?v=d68ef63701";
import { between, chance, clamp, lerp, lightAt, seasonOf, smooth } from "/assets/street/street.js?v=dfa835929d";

const { abs, floor, max, min, sign } = Math;

/** De vier haltes: waar ze liggen, hoe ver de zon er naast het midden staat, waarmee je er komt en tussen welke plekken dat rijdt. */
const STOPS = {
  1: { x: 0, sun: 140, by: "dogWalk", size: S, foot: 9, speed: 18, push: 40, from: -640, to: 700, half: 16, legs: 0.3 },
  3: { x: 1300, sun: 96, by: "bike2", size: S, foot: 27, speed: 76, push: 40, from: -600, to: 3300, half: 24, legs: 0.5 },
  10: { x: 2700, sun: 86, by: "tram", size: 0.92, foot: 38, speed: 150, push: 46, from: 1960, to: 3600, half: 176, legs: 1 },
  20: { x: 4560, sun: -120, by: "train", size: 0.8, foot: -11, speed: 210, push: 54, from: 3600, to: 5700, half: 280, legs: 1 },
};
const CITY = [1960, 3600], POLDER = 3600, TREE = 0.6;

const FAR = [
  { depth: 0.05, items: [["cloud", -330, -196, 0.6], ["cloud", 190, -206, 0.56], ["cloud", 560, -190, 0.6]] },
  { depth: 0.45, items: [["skyline2", -520, 0, 0.5], ["skyline", -200, 0, 0.5], ["skyline2", 120, 0, 0.5], ["church", 575, 0, 0.5], ["skyline", 440, 0, 0.5], ["skyline2", 760, 0, 0.62], ["skyline", 1156, 0, 0.62], ["church", 2250, -8, 0.4]] },
];
const PLACES = [
  // Je eigen straat
  ["terrace3", -640], ["terrace7", -522.5], ["terrace2", -405], ["terrace5", -287.5], ["shrub2", -150, 2], ["treeRound", -112, 1, TREE], ["homeTerrace", -58, 0, S], ["lamppost", 84, 3], ["shrub2", 104, 2], ["terrace6", 206], ["terrace4", 323.5], ["tree", 486, 1, TREE], ["newbuild", 540], ["newbuild2", 655.5],
  // Fietsafstand: het buurthuis, het park en de winkel
  ["communityHouse", 1010], ["treeRound", 1222, 1, TREE], ["bench", 1282, 4], ["tree", 1344, 1, TREE], ["bookExchange", 1396, 3], ["shop", 1440], ["terrace6", 1650], ["terrace3", 1767.5],
  // Mijn stad: hoog, met een trambaan
  ["townhouse", 2020], ["townhouse2", 2126], ["flats", 2270], ["treeRound", 2482, 1, TREE], ["townHall", 2640], ["tree", 2776, 1, TREE], ["flats", 2830], ["townhouse", 3040], ["townhouse2", 3146], ["flats2", 3300],
  // Mijn regio: de polder
  ["treeColumn", 4150, 1, TREE], ["treeColumn", 4184, 1, 0.54], ["detached", 4650], ["tree", 4850, 1, TREE], ["treeColumn", 5090, 1, TREE], ["treeColumn", 5122, 1, 0.54],
];
const SUMMER = [["hollyhock", -70, 2, 0.6], ["hollyhock2", 74, 2, 0.6], ["hollyhock2", 1430, 2, 0.6]];
/** Eén die iets doet per halte. */
const PEOPLE = [["chat", 1190, 8], ["reader", 1280, 5], ["chat", 2706, 8]];
const PASSING = [["walk_ella", -640, 900, 21], ["walk_yas", 900, 1900, 20], ["walk_dwight", 2000, 3500, -20], ["walk_priya", 2050, 3450, 19]];

/** De strook met alles wat erin rijdt. [choose] kiest een bereik (1, 3, 10 of 20 km), [paint] tekent een beeld. */
export function region(first) {
  let stop = STOPS[first], from = stop.x, began = stop.sun, started = -99, takes = 1, cam = stop.x, aside = stop.sun, clock = 0, half = 400;
  let rides = [{ stop, side: 1, since: -99, begin: stop.x }];

  function choose(km, still) {
    const next = STOPS[km], side = sign(next.x - cam) || 1, gone = abs(next.x - cam);
    if (next === stop) return;
    from = cam; began = aside; stop = next; started = still ? -99 : clock; takes = clamp(1.5 + gone / 1300, 2, 4.6);
    const begin = clamp(cam - side * (half + next.half * 1.2), next.from + next.half, next.to - next.half);
    rides = [rides.at(-1), { stop: next, side, since: started, begin, takes: takes * 1.05 }];
  }

  /** Waar een voertuig is en hoe hard het gaat: het komt aan, staat even stil, rijdt door en komt later weer langs. */
  function placeOf({ stop: s, side, since, begin, takes: coming = 1 }, still) {
    const t = clock - since, far = half + s.half * 1.3, rush = s.speed / s.push, go = far / s.speed + rush / 2, gone = (u) => (u < rush ? 0.5 * s.push * u * u : s.speed * (u - rush / 2));
    if (still) return { x: s.x, way: 0, pace: 0 };
    if (since > -90 && t < coming) { const u = t / coming, x = lerp(begin, s.x, smooth(u)); return { x, way: (x - s.x) * s.legs, pace: 1 - between(0.86, 1, u) }; }
    const at = (since > -90 ? t - coming : clock) % (2 * go + 9);
    if (at < 4) return { x: s.x, way: 0, pace: 0 };
    if (at < 4 + go) { const x = gone(at - 4); return { x: s.x + side * x, way: side * x, pace: between(0, 0.5, at - 4) }; }
    if (at < 9 + go) return null;
    const x = gone(2 * go + 9 - at);
    return { x: s.x - side * x, way: -side * x, pace: between(0, 0.5, 2 * go + 9 - at) };
  }

  function paint(brush, t, { still, date = new Date(), door, spare, at }) {
    clock = t;
    const { width: W, height: H, ctx } = brush, k = H / 330, ground = H - 66 * k, season = seasonOf(date), light = lightAt(34, season, door);
    half = W / 2 / k;
    const there = still ? 1 : smooth((t - started) / takes);
    cam = at ?? lerp(from, stop.x, there); aside = lerp(began, stop.sun, there);
    const X = (x) => W / 2 + (x - cam) * k, Y = (y) => ground + y * k;
    const strip = (top, high, token, a = -1e5, b = 1e5) => { const left = max(0, X(a)), right = min(W, X(b)); if (right > left) brush.band(Y(top), high * k + 0.6, token, left, right); };
    brush.begin({ light, date, time: t, spare });
    brush.sky(ground, { k, x: W / 2 + aside * k, elevation: 34, low: 96 });
    for (const { depth, items } of FAR) items.forEach(([name, x, y, s], i) => brush.draw(name, W / 2 + (x - cam * depth) * k, Y(y), s * k, { seed: i }));

    // De grond: stoep en fietspad, in de stad een trambaan, en daarbuiten gras met een sloot en een spoordijk.
    strip(0, 13, "pavement"); strip(13, 3, "kerb"); strip(16, 60, "bikePath"); strip(16, 60, "road", ...CITY);
    strip(30, 1.3, "metal", ...CITY); strip(37, 1.3, "metal", ...CITY);
    shoulder("grass-", -9, 34); shoulder("grass", 0, 60);
    strip(-9, 10, "grass-", POLDER); strip(-11, 2.4, "concrete-", POLDER); strip(0, 80, "grass", POLDER); strip(24, 11, "water", POLDER + 40); strip(24, 1.6, "grass-@.6", POLDER + 40);

    const put = ([name, x, y = 0, s = S, set], seed, more) => { if (abs(x - cam) < half + 300) brush.draw(name, X(x), Y(y), s * k, { set, seed, ...more }); };
    // De trein rijdt achter de bomen langs, de rest gaat er voorlangs.
    const ride = (far) => {
      for (const one of rides) {
        const { stop: s, side } = one, p = (s.by === "train") === far && placeOf(one, still);
        if (p) put([s.by, p.x, s.foot, s.size * side], 9, s.legs === 1 ? undefined : { animate: (pose) => { pose.travel(s.by, abs(p.way) / s.size, t, 9); if (s.by === "dogWalk") calm(pose, 1 - p.pace); } });
      }
    };
    wire(POLDER, 6000, -92, -10);
    ride(true);
    PLACES.forEach((p, i) => put(p, i));
    if (season === "summer") SUMMER.forEach((p, i) => put(p, i));
    PEOPLE.forEach((p, i) => put(p, i + 40));
    PASSING.forEach(([name, a, b, speed], i) => {
      const long = b - a, way = t * abs(speed) + chance(i * 17 + 3) * long, x = speed > 0 ? a + (way % long) : b - (way % long);
      put([name, x, 9 + (i % 3), speed > 0 ? S : -S], i + 80, { animate: (pose) => pose.travel(name, way / S, t, i) });
    });
    wire(...CITY, -53, 13);
    ride(false);
    for (const km in STOPS) milestone(X(STOPS[km].x - min(half * 0.72, 350)), k, `${km} km`);

    /** Waar de stad ophoudt loopt de berm geleidelijk op, van de straat naar het gras. */
    function shoulder(token, top, long) {
      if (X(POLDER) < 0 || X(POLDER - long) > W) return;
      ctx.fillStyle = light.named(token); ctx.beginPath(); ctx.moveTo(X(POLDER) + 1, Y(top)); ctx.bezierCurveTo(X(POLDER - long * 0.5), Y(top), X(POLDER - long * 0.6), Y(80), X(POLDER - long), Y(80)); ctx.lineTo(X(POLDER) + 1, Y(80)); ctx.fill();
    }

    /** De bovenleiding, met om de zoveel meter een mast. */
    function wire(a, b, high, foot) {
      if (X(a) > W || X(b) < 0) return;
      ctx.strokeStyle = light.named("metal"); ctx.lineCap = "round";
      ctx.lineWidth = max(1, 1.1 * k); ctx.beginPath(); ctx.moveTo(max(-9, X(a)), Y(high)); ctx.lineTo(min(W + 9, X(b)), Y(high)); ctx.stroke();
      for (let x = a + 60; x < b; x += 260) {
        if (abs(x - cam) > half + 40) continue;
        ctx.lineWidth = 2.6 * k; ctx.beginPath(); ctx.moveTo(X(x), Y(foot)); ctx.lineTo(X(x), Y(high - 12)); ctx.stroke();
        ctx.lineWidth = 1.6 * k; ctx.beginPath(); ctx.moveTo(X(x), Y(high - 9)); ctx.lineTo(X(x + 34), Y(high - 9)); ctx.lineTo(X(x + 30), Y(high)); ctx.moveTo(X(x), Y(high + 4)); ctx.lineTo(X(x + 26), Y(high - 9)); ctx.stroke();
      }
    }

    /** Het bord vooraan, zoals een straatnaambord: zeegroen email met een wit randje. */
    function milestone(x, size, text) {
      const u = max(size, 0.86), w = 96 * u, h = 42 * u, top = H - 66 * u - h;
      if (x < -w || x > W + w) return;
      ctx.fillStyle = light.named("dark");
      for (const side of [-1, 1]) ctx.fillRect(x + side * w * 0.3 - 2.2 * u, top + h * 0.5, 4.4 * u, H);
      ctx.fillStyle = "#0B7670"; ctx.beginPath(); ctx.roundRect(x - w / 2, top, w, h, 9 * u); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.88)"; ctx.lineWidth = 1.8 * u; ctx.beginPath(); ctx.roundRect(x - w / 2 + 4 * u, top + 4 * u, w - 8 * u, h - 8 * u, 6 * u); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `800 ${24 * u}px Gabarito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, x, top + h * 0.53);
    }
  }

  return { choose, paint, stops: Object.values(STOPS).map((s) => s.x), get moving() { return clock - started < takes * 1.1; } };
}

const LIMBS = { thigh1: 3, thigh2: -3, knee1: 2, knee2: 2, shoulder1: 4, shoulder2: -4, elbow1: -10, elbow2: -10, bob: 0, pawA: 0, pawB: 0 };
/** Wie stopt met lopen, zet zijn voeten naast elkaar. Zijn hond ook. */
function calm(pose, share) {
  for (const limb in LIMBS) pose.set({ [limb]: lerp(pose.get(limb), LIMBS[limb], share) });
}
