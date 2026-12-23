// Hoe ver je buurt reikt: je eigen straat, de buurt op fietsafstand, de stad en de regio.
// Het is één lange strook. Kies je een ander bereik, dan reis je erheen: lopend, op de fiets, met de
// tram of met de trein. Plekken in straateenheden, zoals in town.js.

import { between, chance, clamp, lerp, lightAt, seasonOf, smooth } from "/assets/street/street.js?v=de1f2fd5d2";

const { abs, floor, max, min, sign } = Math;

/** De vier haltes: waar ze liggen, waarmee je er komt en tussen welke plekken dat rijdt. */
const STOPS = {
  1: { x: 0, by: "walk_mei", size: 0.47, foot: 10, speed: 26, push: 40, from: -640, to: 640, half: 10, legs: 0.3 },
  3: { x: 1300, by: "bike2", size: 0.5, foot: 27, speed: 96, push: 44, from: -600, to: 3300, half: 24, legs: 0.5 },
  10: { x: 2700, by: "tram", size: 0.5, foot: 32, speed: 210, push: 58, from: 1960, to: 3600, half: 235, legs: 1 },
  20: { x: 4560, by: "train", size: 0.52, foot: 48, speed: 330, push: 74, from: 3600, to: 5600, half: 364, legs: 1 },
};
const CITY = [1960, 3600], POLDER = 3600;

const FAR = [
  { depth: 0.05, items: [["cloud", -330, -196, 0.7], ["cloud", -60, -168, 0.5], ["cloud", 190, -206, 0.64], ["cloud", 420, -174, 0.52], ["cloud", 640, -210, 0.7]] },
  { depth: 0.3, items: [["turbine", -230, 0, 0.44], ["turbine", 330, 0, 0.42, { blade: 40 }], ["turbine", 1240, 0, 0.7], ["turbine", 1370, 0, 0.58, { blade: 30 }], ["turbine", 1480, 0, 0.76, { blade: 70 }], ["turbine", 1610, 0, 0.62, { blade: 95 }]] },
  { depth: 0.45, items: [["skyline2", -500, 0, 0.42], ["church", -190, 0, 0.52], ["treeColumn", -60, 0, 0.42], ["treeColumn", -40, 0, 0.36], ["skyline2", 60, 0, 0.42], ["skyline", 440, 0, 0.46], ["church", 640, 0, 0.56], ["skyline2", 860, 0, 0.62], ["skyline", 1290, 0, 0.6], ["church", 2210, 0, 0.44], ["treeColumn", 2170, 0, 0.36], ["treeRound", 2286, 0, 0.3], ["treeRound", 2304, 0, 0.36], ["treeColumn", 1900, 0, 0.4], ["treeColumn", 1922, 0, 0.36], ["treeRound", 2470, 0, 0.34]] },
];
const PLACES = [
  // Je eigen straat
  ["terrace5", -572, 0, 0.44], ["terrace2", -450, 0, 0.44], ["terrace7", -328, 0, 0.44], ["terrace4", -206, 0, 0.44], ["treeRound", -118, 2, 0.6], ["shrub2", -100, 2, 0.8], ["homeTerrace", 30, 0, 0.5, { away: 1 }], ["lamppost", 96, 3, 0.74], ["shrub", 104, 2, 0.8], ["terrace6", 236, 0, 0.44], ["terrace3", 358, 0, 0.44], ["tree", 440, 2, 0.6], ["newbuild", 566, 0, 0.46], ["newbuild2", 686, 0, 0.46],
  // Fietsafstand: het buurthuis, het park en de winkel
  ["communityHouse", 1010, 0, 0.5], ["treeRound", 1130, 1, 0.66], ["tree", 1196, 1, 0.72], ["bookExchange", 1228, 3, 0.62], ["treeColumn", 1268, 1, 0.6], ["bench", 1372, 4, 0.54], ["tree", 1428, 1, 0.68], ["shrub2", 1440, 2, 0.8], ["shop", 1600, 0, 0.48], ["lamppost", 1508, 3, 0.74], ["terrace6", 1790, 0, 0.44],
  // Mijn stad: hoog, met een trambaan
  ["townhouse", 2020, 0, 0.46], ["townhouse2", 2116, 0, 0.46], ["flats", 2310, 0, 0.5], ["treeRound", 2420, 1, 0.6], ["townhouse", 2516, 0, 0.48], ["terrace3", 2636, 0, 0.44], ["flats2", 2790, 0, 0.5], ["adPillar", 2912, 4, 0.62], ["flats", 3060, 0, 0.52], ["treeRound", 3180, 1, 0.6], ["townhouse2", 3280, 0, 0.48], ["flats2", 3440, 0, 0.5],
  // Mijn regio: de polder
  ["treeColumn", 4180, 1, 0.6], ["detached", 4330, 0, 0.5], ["treeColumn", 4440, 1, 0.64], ["treeColumn", 4466, 1, 0.56], ["cow", 4560, 8, 0.5], ["cow2", 4640, 5, -0.46], ["cow", 4730, 9, 0.5], ["heron", 4684, 15, 0.52], ["tree", 4930, 1, 0.64], ["cow2", 5010, 7, 0.48], ["treeColumn", 4110, 1, 0.56], ["cow", 4070, 9, -0.5],
];
const SUMMER = [["hollyhock", 118, 2, 0.6], ["sunflower", 4400, 3, 0.62], ["sunflower", 4414, 2, 0.54], ["hollyhock2", 1548, 2, 0.6]];
const PEOPLE = [["chat", -160, 8, 0.47], ["catSit", 62, 6, 0.4], ["reader", 1372, 5, 0.47], ["football", 1170, 11, 0.47], ["yoga", 1470, 8, 0.47], ["chat", 2580, 8, 0.47], ["billposter", 2888, 8, 0.47], ["postie", 3130, 8, 0.47]];
const PASSING = [
  ["walk_henk", -640, 760, -20], ["dog", -611, 789, -20, 0.5], ["pram", -500, 700, 22], ["walk_ella", 900, 1900, 26], ["rollator", 950, 1850, -14], ["walk_sem", 980, 1500, 31],
  ["walk_dwight", 2000, 3500, -26], ["walk_priya", 2050, 3450, 24], ["walk_joost", 2000, 3400, 23], ["walk_win", 2100, 3500, -25],
];

/** De strook met alles wat erin rijdt. [choose] kiest een bereik (1, 3, 10 of 20 km), [paint] tekent een beeld. */
export function region(first) {
  let stop = STOPS[first], from = stop.x, started = -99, takes = 1, cam = stop.x, clock = 0, half = 400;
  let rides = [{ stop, side: 1, since: -99, begin: stop.x }];

  function choose(km, still) {
    const next = STOPS[km], side = sign(next.x - cam) || 1, gone = abs(next.x - cam);
    if (next === stop) return;
    from = cam; stop = next; started = still ? -99 : clock; takes = clamp(1.5 + gone / 1300, 2, 4.6);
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
    cam = at ?? (still ? stop.x : lerp(from, stop.x, smooth((t - started) / takes)));
    const X = (x) => W / 2 + (x - cam) * k, Y = (y) => ground + y * k;
    const strip = (top, high, token, a = -1e5, b = 1e5) => { const left = max(0, X(a)), right = min(W, X(b)); if (right > left) brush.band(Y(top), high * k + 0.6, token, left, right); };
    brush.begin({ light, date, time: t, course: -0.3, spare });
    brush.sky(ground, { k, course: -0.42, elevation: 34, low: 96 });
    for (const { depth, items } of FAR) items.forEach(([name, x, y, s, set], i) => brush.draw(name, W / 2 + (x - cam * depth) * k, Y(y), s * k, { set, seed: i }));

    // De grond: stoep en fietspad, in de stad een trambaan, en daarbuiten gras met een sloot en het spoor.
    strip(0, 13, "pavement"); strip(13, 3, "kerb"); strip(16, 60, "bikePath"); strip(16, 60, "road", ...CITY);
    strip(-7, 7.6, "grass-@.75", POLDER); strip(0, 80, "grass", POLDER); strip(16, 9, "water", POLDER + 40); strip(16, 1.6, "grass-@.6", POLDER + 40); strip(37, 40, "concrete", POLDER); strip(37, 2, "grass-@.5", POLDER);
    for (let x = floor((cam - half) / 60) * 60; x < cam + half; x += 60) {
      if (x < CITY[0]) strip(31, 1.6, "white@.55", x, x + 26);
      if (x > POLDER) strip(20, 1.4, "white@.5", x + 8 + 20 * chance(x), x + 26 + 20 * chance(x));
      if (x > POLDER) for (const i of [0, 1, 2, 3]) strip(47, 5, "woodDark@.55", x + i * 15, x + i * 15 + 5);
    }
    strip(30, 1.3, "metal", ...CITY); strip(37, 1.3, "metal", ...CITY); strip(46.5, 1.8, "metal", POLDER); strip(52, 1.8, "metal", POLDER);

    const put = ([name, x, y, s, set], seed, more) => { if (abs(x - cam) < half + 300) brush.draw(name, X(x), Y(y), s * k, { set, seed, ...more }); };
    PLACES.forEach((p, i) => put(p, i));
    if (season === "summer") SUMMER.forEach((p, i) => put(p, i));
    PEOPLE.forEach((p, i) => put(p, i + 40));
    PASSING.forEach(([name, a, b, speed, size = 0.47], i) => {
      const long = b - a, way = t * abs(speed) + chance(i * 17 + 3) * long, x = speed > 0 ? a + (way % long) : b - (way % long);
      put([name, x, 9 + (i % 3), speed > 0 ? size : -size], i + 80, { animate: (pose) => pose.travel(name, way / size, t, i) });
    });
    for (const [a, b, high, foot] of [[...CITY, -84, 13], [POLDER, 6000, -82, 38]]) wire(a, b, high, foot);
    for (const ride of rides) {
      const { stop: s, side } = ride, p = placeOf(ride, still);
      if (!p) continue;
      if (s.by === "walk_mei") put(["dog", p.x + side * 26, s.foot + 1, 0.5 * side], 7, { animate: (pose) => { pose.travel("dog", abs(p.way) / 0.5, t, 7); if (p.pace < 1) for (const paw of ["pawA", "pawB", "bob"]) pose.set({ [paw]: pose.get(paw) * p.pace }); } });
      put([s.by, p.x, s.foot, s.size * side], 9, s.legs === 1 ? undefined : { animate: (pose) => { pose.travel(s.by, abs(p.way) / s.size, t, 9); if (s.by.startsWith("walk")) calm(pose, 1 - p.pace); } });
    }
    for (const km in STOPS) milestone(X(STOPS[km].x - min(half * 0.72, 350)), k, `${km} km`);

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

const LIMBS = { thigh1: 3, thigh2: -3, knee1: 2, knee2: 2, shoulder1: 4, shoulder2: -4, elbow1: -10, elbow2: -10, bob: 0 };
/** Wie stopt met lopen, zet zijn voeten naast elkaar. */
function calm(pose, share) {
  for (const limb in LIMBS) pose.set({ [limb]: lerp(pose.get(limb), LIMBS[limb], share) });
}
