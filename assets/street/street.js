// De straat van BuurtBabbel in de browser.
//
// Dezelfde tekeningen als in de app (street.json, gemaakt in tools/straat) en
// dezelfde regels: het licht volgt de zon, de bomen het seizoen, en wat stilstaat
// wordt per licht één keer getekend en daarna alleen verschoven. De app doet dit
// in Dart (app/lib/core/street), dit is hetzelfde in JavaScript.

const RAD = Math.PI / 180;
const { sin, cos, min, max, abs, floor, round, PI } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const v = clamp(t); return v * v * (3 - 2 * v); };
/** Waar [x] staat tussen [a] en [b], van 0 tot 1. */
export const between = (a, b, x) => clamp((x - a) / (b - a));
/** Komt met een veertje op zijn plek: 0 bij u = 0, precies 1 vanaf u = 1. */
export const spring = (u, damp, speed) => (u >= 1 ? 1 : u <= 0 ? 0 : 1 - Math.exp(-damp * u) * cos(speed * u));

let art = null;
let index = {};

export async function loadStreet(url) {
  if (art) return art;
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`street.json: ${answer.status}`);
  art = await answer.json();
  index = Object.fromEntries(art.params.map((name, i) => [name, i]));
  return art;
}
export const scenes = () => art.scenes;
export const has = (name) => name in art.art;

// ---------------------------------------------------------------- zon, maan en jaar

/** Kale bomen tot en met maart, bloesem in april en mei, bruin blad in oktober en november. */
export const seasonOf = (date) => ["winter", "winter", "winter", "spring", "spring", "summer", "summer", "summer", "summer", "autumn", "autumn", "winter"][date.getMonth()];

const dutch = (options) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", hourCycle: "h23", ...options });
const dutchDay = dutch({ year: "numeric", month: "2-digit", day: "2-digit" }), dutchTime = dutch({ hour: "2-digit", minute: "2-digit" });
let midnight = 0, asked = -1e9;
/** Vandaag in Nederland, [minutes] minuten na middernacht. De straat staat hier, waar je de pagina ook opent. */
export function dutchClock(minutes) {
  if (Date.now() - asked > 6e4) {
    asked = Date.now();
    const [y, m, d] = dutchDay.format(asked).split("-").map(Number), noon = Date.UTC(y, m - 1, d, 12);
    midnight = noon - parseInt(dutchTime.format(noon)) * 36e5;
  }
  return new Date(midnight + minutes * 6e4);
}
/** Hoe laat het in Nederland is op [date], in minuten na middernacht. */
export function dutchMinutes(date = new Date()) {
  const [h, m] = dutchTime.format(date).split(":").map(Number);
  return h * 60 + m;
}

/** De echte zon boven het midden van Nederland: hoogte in graden, en de loop van de dag (-1 op, 1 onder). */
export function sunAt(date) {
  const day = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60;
  const b = (2 * PI * (day - 81)) / 364;
  const declination = -23.44 * cos(((2 * PI) / 365) * (day + 10)) * RAD;
  const equation = 9.87 * sin(2 * b) - 7.53 * cos(b) - 1.5 * sin(b);
  const angle = 15 * (hour + 5.1 / 15 + equation / 60 - 12) * RAD;
  const lat = 52.1 * RAD;
  const elevation = Math.asin(sin(lat) * sin(declination) + cos(lat) * cos(declination) * cos(angle)) / RAD;
  const half = Math.acos(clamp(-Math.tan(lat) * Math.tan(declination), -1, 1));
  return { elevation, course: angle / half };
}

/** Wanneer de zon op [date] opkomt en ondergaat. */
export function sunTimes(date) {
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const at = (minutes) => new Date(midnight.getTime() + minutes * 6e4);
  const crossing = (from, to) => {
    let a = from, b = to;
    while (abs(b - a) > 1) {
      const middle = floor((a + b) / 2);
      if (sunAt(at(middle)).elevation > -0.833) b = middle; else a = middle;
    }
    return at(b);
  };
  return { sunrise: crossing(0, 780), sunset: crossing(1440, 780) };
}

/** De maan van dit moment: schijngestalte (0 nieuw, 0,5 vol), hoogte en waar hij staat (-1 oost, 1 west). */
export function moonAt(date) {
  const days = (date - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  const phase = (((days / 29.530588853) % 1) + 1) % 1;
  const day = (date - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60;
  const declination = 23.44 * sin(2 * PI * ((day - 81) / 365.25 + phase)) * RAD;
  let angle = (((15 * (hour + 5.1 / 15 - 12) - phase * 360) % 360) + 360) % 360;
  if (angle > 180) angle -= 360;
  const lat = 52.1 * RAD;
  const elevation = Math.asin(sin(lat) * sin(declination) + cos(lat) * cos(declination) * cos(angle * RAD)) / RAD;
  return { phase, elevation, course: clamp(angle / 120, -1, 1) };
}

function litMoon(ctx, phase, r) {
  const growing = phase <= 0.5, width = cos(2 * PI * phase) * r * (growing ? 1 : -1), k = 0.5523;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.arc(0, 0, r, -PI / 2, PI / 2, !growing);
  ctx.bezierCurveTo(width * k, r, width, r * k, width, 0);
  ctx.bezierCurveTo(width, -r * k, width * k, -r, 0, -r);
  ctx.fill();
}

// ---------------------------------------------------------------- licht

const hexes = new Map();
function hex(value) {
  let c = hexes.get(value);
  if (!c) {
    const h = value.length === 4 ? value.replace(/[0-9a-f]/gi, (x) => x + x) : value;
    hexes.set(value, (c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));
  }
  return c;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const channel = (v) => round(clamp(v, 0, 255));
const css = (c, a = 1) => (a >= 1 ? `rgb(${c.map(channel)})` : `rgba(${c.map(channel)},${a})`);
const TOKEN = /^(\*?)([^@+-]+)([-+]*)(?:@(.*))?$/;
let lights = 0;

/**
 * Alle kleuren van de straat in één licht: overdag zoals ze zijn, bij laag licht warm, 's nachts blauw.
 * [between] zijn de twee vaste standen waar dit licht tussen zit, en hoe ver. Bewaarde plaatjes bestaan
 * alleen in die standen: twee over elkaar geven precies het licht ertussenin.
 */
class Light {
  constructor({ elevation, season, door, ambient, lift, sky, lamp, between }) {
    Object.assign(this, { elevation, season, door, ambient, lift, sky, lamp, between, id: lights++, known: new Array(art.tokens.length), names: new Map() });
  }

  color(i) { return (this.known[i] ??= this.resolve(art.tokens[i])); }

  named(token) {
    let c = this.names.get(token);
    if (!c) this.names.set(token, (c = this.resolve(token)));
    return c;
  }

  resolve(token) {
    const [, fixed, name, tone, alpha] = TOKEN.exec(token);
    const crowns = art.crowns[this.season];
    const base = { crown: crowns[0], crownLight: crowns[1], crownDark: crowns[2] }[name] ?? (name === "door" ? this.door : null) ?? (name[0] === "#" ? name : art.palette[name]);
    let c = hex(base);
    for (const t of tone) c = t === "-" ? c.map((v, i) => v * art.light.shade[i]) : mix(c, art.light.glow, 0.38);
    if (!fixed) c = c.map((v, i) => v * this.ambient[i] + this.lift[i]);
    return css(c, alpha === undefined ? 1 : +alpha);
  }

  /** Vlak voor je neus: de schutting en wie eroverheen kijkt blijven leesbaar in het donker. */
  get near() { return (this._near ??= this.lamplight(0.62, "near")); }

  /** Wie 's avonds buiten loopt, loopt onder de lantaarns. */
  get outside() { return (this._outside ??= this.lamplight(0.42, "outside")); }

  lamplight(share, name) {
    const between = this.between && [this.between[0][name], this.between[1][name], this.between[2]];
    if (!this.lamp && !between?.[1].lamp) return this;
    return new Light({ ...this, between, ambient: mix(this.ambient, [1.06, 0.97, 0.88], share * this.lamp), lift: mix(this.lift, [4, 0, 0], (share + 0.08) * this.lamp) });
  }
}

const lampAt = (h) => clamp((3 - h) / 11);
const stands = new Map();
function standLight(i, season, door) {
  const key = `${i}|${season}|${door}`;
  let light = stands.get(key);
  if (!light) {
    const [h, ambient, lift, ...sky] = art.light.sky[i];
    stands.set(key, (light = new Light({ elevation: h, season, door, ambient, lift, sky: sky.map(hex), lamp: lampAt(h) })));
  }
  return light;
}

const kept = new Map();
/** Het licht bij een zonhoogte. */
export function lightAt(elevation, season, door = "#0B7670") {
  const h = round(clamp(elevation, -14, 60) * 5) / 5, key = `${h}|${season}|${door}`;
  let light = kept.get(key);
  if (light) { kept.delete(key); kept.set(key, light); return light; }
  const table = art.light.sky;
  let i = 0;
  while (i < table.length - 2 && h > table[i + 1][0]) i++;
  const a = standLight(i, season, door), b = standLight(i + 1, season, door), t = (h - table[i][0]) / (table[i + 1][0] - table[i][0]);
  light = new Light({
    elevation: h, season, door, lamp: lampAt(h), between: [a, b, t],
    ambient: mix(a.ambient, b.ambient, t), lift: mix(a.lift, b.lift, t), sky: a.sky.map((c, k) => mix(c, b.sky[k], t)),
  });
  kept.set(key, light);
  if (kept.size > 48) kept.delete(kept.keys().next().value);
  return light;
}

// ---------------------------------------------------------------- tekenen

const paths = new Map();
function pathOf(d) {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}
function value(binding, pose, otherwise) {
  if (binding === undefined) return otherwise;
  if (typeof binding === "number") return binding;
  let v = binding[0];
  for (let i = 1; i < binding.length; i += 2) v += pose[binding[i]] * binding[i + 1];
  return v;
}
const isThere = (n, pose) => (n.if === undefined || !!pose[n.if]) && (n.not === undefined || !pose[n.not]);
const moved = (n) => n.x !== undefined || n.y !== undefined || n.r !== undefined || n.s !== undefined || n.sx !== undefined || n.sy !== undefined || n.clip !== undefined;

function shapeOf(n) {
  if (n.q) return n.q;
  if (n.p) return (n.q = pathOf(n.p));
  const q = new Path2D();
  if (n.c) q.arc(n.c[0], n.c[1], n.c[2], 0, 2 * PI);
  else if (n.e) q.ellipse(n.e[0], n.e[1], n.e[2], n.e[3], 0, 0, 2 * PI);
  else {
    const [x, y, w, h, r = 0] = n.b;
    q.roundRect(x, y, w, h, min(r, w / 2, h / 2));
  }
  return (n.q = q);
}

function paintNode(ctx, n, pose, light, alpha) {
  if (!isThere(n, pose)) return;
  const opacity = n.o === undefined ? 1 : clamp(value(n.o, pose, 1));
  if (opacity <= 0.003) return;
  const a = alpha * opacity, moves = moved(n);
  if (moves) {
    ctx.save();
    ctx.translate(value(n.x, pose, 0), value(n.y, pose, 0));
    const r = value(n.r, pose, 0), s = value(n.s, pose, 1), sx = value(n.sx, pose, 1) * s, sy = value(n.sy, pose, 1) * s;
    if (r || sx !== 1 || sy !== 1) {
      const px = value(n.px, pose, 0), py = value(n.py, pose, 0);
      ctx.translate(px, py);
      if (r) ctx.rotate(r * RAD);
      if (sx !== 1 || sy !== 1) ctx.scale(sx || 1e-4, sy || 1e-4);
      ctx.translate(-px, -py);
    }
    if (n.clip) ctx.clip(pathOf(n.clip));
  }
  if (n.g) for (const child of n.g) paintNode(ctx, child, pose, light, a);
  else {
    const shape = shapeOf(n);
    ctx.globalAlpha = a;
    if (n.f !== undefined) { ctx.fillStyle = light.color(n.f); ctx.fill(shape, n.eo ? "evenodd" : "nonzero"); }
    if (n.k !== undefined) {
      ctx.strokeStyle = light.color(n.k);
      ctx.lineWidth = n.w;
      ctx.lineCap = n.butt ? "butt" : "round";
      ctx.lineJoin = "round";
      ctx.stroke(shape);
    }
    ctx.globalAlpha = 1;
  }
  if (moves) ctx.restore();
}

// Van welke houdingen een tekening afhangt: alleen die bepalen of een bewaard plaatje nog klopt.
const needs = new Map();
function paramsOf(name) {
  let list = needs.get(name);
  if (!list) {
    const found = new Set(), bind = (b) => { if (Array.isArray(b)) for (let i = 1; i < b.length; i += 2) found.add(b[i]); };
    (function visit(n) {
      for (const key of ["x", "y", "r", "s", "sx", "sy", "px", "py", "o"]) bind(n[key]);
      if (n.if !== undefined) found.add(n.if);
      if (n.not !== undefined) found.add(n.not);
      n.g?.forEach(visit);
    })(art.art[name]);
    needs.set(name, (list = [...found]));
  }
  return list;
}

// Het vak om een tekening, om te weten of hij in beeld is en hoe groot zijn plaatje moet zijn.
const NUMBER = /-?\d*\.?\d+/g;
const pathBoxes = new Map();
function pathBox(d) {
  let box = pathBoxes.get(d);
  if (!box) {
    const n = d.match(NUMBER).map(Number);
    box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i + 1 < n.length; i += 2) {
      box[0] = min(box[0], n[i]); box[1] = min(box[1], n[i + 1]);
      box[2] = max(box[2], n[i]); box[3] = max(box[3], n[i + 1]);
    }
    pathBoxes.set(d, box);
  }
  return box;
}
function transformed(box, m) {
  const xs = [], ys = [];
  for (const x of [box[0], box[2]]) for (const y of [box[1], box[3]]) { xs.push(m[0] * x + m[2] * y + m[4]); ys.push(m[1] * x + m[3] * y + m[5]); }
  return [min(...xs), min(...ys), max(...xs), max(...ys)];
}
function boundsOf(n, pose, m = [1, 0, 0, 1, 0, 0]) {
  if (!isThere(n, pose)) return null;
  if (moved(n)) {
    const x = value(n.x, pose, 0), y = value(n.y, pose, 0), r = value(n.r, pose, 0) * RAD, s = value(n.s, pose, 1);
    const sx = value(n.sx, pose, 1) * s, sy = value(n.sy, pose, 1) * s, px = value(n.px, pose, 0), py = value(n.py, pose, 0);
    const a = cos(r) * sx, b = sin(r) * sx, c = -sin(r) * sy, d = cos(r) * sy;
    const e = x + px - a * px - c * py, f = y + py - b * px - d * py;
    m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
  }
  let box = null;
  if (n.g) {
    for (const child of n.g) {
      const b = boundsOf(child, pose, m);
      if (b) box = box ? [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])] : b;
    }
  } else {
    let b = n.p ? pathBox(n.p) : n.c ? [n.c[0] - n.c[2], n.c[1] - n.c[2], n.c[0] + n.c[2], n.c[1] + n.c[2]]
      : n.e ? [n.e[0] - n.e[2], n.e[1] - n.e[3], n.e[0] + n.e[2], n.e[1] + n.e[3]] : [n.b[0], n.b[1], n.b[0] + n.b[2], n.b[1] + n.b[3]];
    if (n.k !== undefined) b = [b[0] - n.w, b[1] - n.w, b[2] + n.w, b[3] + n.w];
    box = transformed(b, m);
  }
  if (n.clip && box) {
    const c = transformed(pathBox(n.clip), m);
    box = [max(box[0], c[0]), max(box[1], c[1]), min(box[2], c[2]), min(box[3], c[3])];
    if (box[0] >= box[2] || box[1] >= box[3]) return null;
  }
  return box;
}

// ---------------------------------------------------------------- wat iedereen vanzelf doet

/** Een getal van 0 tot 1 dat bij [n] hoort. */
export function chance(n) {
  let z = Math.imul(n, 0x9e3779b1) >>> 0;
  z = Math.imul(z ^ (z >>> 15), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  return ((z ^ (z >>> 16)) & 0xffffff) / 0x1000000;
}
const wave = (t, period, phase = 0) => sin((t / period + phase) * 2 * PI);
export const wind = (t) => 0.4 + 0.35 * wave(t, 11) + 0.25 * wave(t, 4.7, 0.3);
function blink(t, seed) {
  const period = 3.2 + chance(seed) * 2.6, at = (t + chance(seed + 7) * period) % period;
  return at < 0.15 ? sin((at / 0.15) * PI) : 0;
}
/** Waar iemand uit zichzelf naar kijkt: om de paar tellen ergens anders heen. */
export function glance(t, seed) {
  const period = 2.6 + chance(seed) * 1.8, at = t / period + chance(seed + 3), step = floor(at);
  const to = (i) => chance(seed * 31 + i) * 1.6 - 0.8;
  return to(step - 1) + (to(step) - to(step - 1)) * smooth(((at - step) * period) / 0.4);
}
/** 1 zolang iets korts duurt, eens per [period] tellen. */
export function now(t, period, takes, seed) {
  const at = (t + chance(seed + 11) * period) % period;
  return at > takes ? 0 : smooth(min(at, takes - at) / min(0.45, takes / 2));
}
const bump = (loop, at) => { const d = abs(loop - at), near = min(d, 1 - d); return near > 0.09 ? 0 : 1 - near / 0.09; };

const MOVING = new Set("church turbine adPillar digger drawbridge musician note reader coffee coffeeLeft gardener painter billposter surveyor cook chat yoga hopscotch football cat catSit catWalk catSleep dog gull mallard greatTit nestBox sunflower ivy grass wheelchair rollator pram postie bike1 bike2 bike3 bike4 cargoBike".split(" "));
const SOMEBODY = new Set("ball billposter cargoBike chat coffee coffeeLeft cook dog football gardener hopscotch musician painter postie pram reader rollator surveyor wheelchair yoga bike1 bike2 bike3 bike4".split(" "));
const moves = (name) => MOVING.has(name) || /^(tree|walk_|stall|hollyhock)/.test(name);
const isSomebody = (name) => SOMEBODY.has(name) || name.startsWith("walk_");

/** Een houding: de waarden van alles wat in een tekening kan bewegen. */
export class Pose {
  constructor() { this.v = new Float64Array(art.params.length); }
  get(name) { return this.v[index[name]] ?? 0; }
  set(values) { for (const name in values) if (name in index) this.v[index[name]] = values[name]; return this; }
  look(x, y = 0) { return this.set({ lookX: x, absLookX: abs(x), lookY: y }); }

  common(t, seed) {
    return this.set({
      wind: wind(t + chance(seed) * 1.4), tick: wave(t, 3.1, chance(seed)), breath: 0.5 + 0.5 * wave(t, 3.8, chance(seed + 1)),
      tail: wave(t, 2.9, chance(seed + 2)), blink: blink(t, seed), leaf: (t / 7 + chance(seed + 4)) % 1,
    });
  }

  stand() { return this.set({ thigh1: 3, thigh2: -3, knee1: 2, knee2: 2, shoulder1: 4, shoulder2: -4, elbow1: -10, elbow2: -10, bob: 0 }); }

  /** Lopen: een linker en een rechter stap is 1. */
  walk(t) {
    const s = sin(t * 2 * PI), c = cos(t * 2 * PI);
    return this.set({
      thigh1: -25 * s, thigh2: 25 * s, knee1: 5 + 36 * max(0, c), knee2: 5 + 36 * max(0, -c),
      shoulder1: 22 * s, shoulder2: -22 * s, elbow1: -16 - 8 * s, elbow2: -16 + 8 * s, bob: 1.5 * abs(s) - 0.6,
    });
  }

  /** Fietsen: een slag van de trappers is 1. De voeten blijven op de trappers. */
  cycle(t) {
    const crank = (t * 360) % 360;
    this.set({ wheel: (t * 612) % 360, crank, bob: 0.6 * sin(t * 4 * PI) });
    for (const side of [1, 2]) {
      const a = (crank + (side === 2 ? 180 : 0)) * RAD, px = 7 - 7 * sin(a), py = 26.6 + 7 * cos(a);
      const bend = Math.acos(min(43.8, Math.hypot(px, py)) / 44), lean = Math.atan2(-px, py);
      this.set({ [`cycleThigh${side}`]: (lean - bend) / RAD, [`cycleKnee${side}`]: (2 * bend) / RAD, [`cycleFoot${side}`]: -(lean + bend) / RAD });
    }
    return this;
  }

  /** Iemand die ergens heen gaat. [way] is de afgelegde weg in eenheden van de tekening: voeten en wielen glijden nooit. */
  travel(name, way, t, seed) {
    this.common(t, seed).look(0.45 + 0.25 * glance(t, seed));
    if (/^bike|^cargoBike/.test(name)) return this.cycle(way / 180);
    if (name === "dog" || name === "catWalk") {
      const swing = 20 * sin((way / 26) * 2 * PI);
      return this.set({ pawA: swing, pawB: -swing, tail: sin(t * 9), bob: abs(sin((way / 13) * 2 * PI)) });
    }
    if (name === "wheelchair") return this.set({ wheel: ((way / 113) * 360) % 360, push: sin((way / 60) * 2 * PI) });
    this.walk(way / 72);
    return name === "pram" || name === "rollator" ? this.set({ shoulder1: 0, shoulder2: 0 }) : this;
  }

  /** Wat [name] uit zichzelf doet op tijdstip [t]. */
  act(name, t, seed) {
    this.common(t, seed);
    const seen = glance(t, seed);
    switch (name) {
      case "turbine": return this.set({ blade: (this.get("blade") + t * 42) % 360 });
      case "adPillar": return this.set({ pillar: (t / 40) % 1 });
      case "digger": return this.set({ dig: wave(t, 5.5, chance(seed)) });
      case "drawbridge": return this.set({ bridge: this.get("bridge") > 0 ? 0.92 + 0.08 * wave(t, 6) : now(t, 26, 9, seed) });
      case "musician": return this.set({ strum: wave(t, 0.62), tilt: 0.5 * wave(t, 1.24) }).look(0.25 * wave(t, 5));
      case "reader": return this.set({ tilt: 0.2 }).look(0.15 + 0.3 * wave(t, 5.2, chance(seed)), 0.5);
      case "coffee": case "coffeeLeft": {
        const sip = now(t, 7.5, 1.9, seed);
        return this.set({ sip, talk: sip > 0 ? 0 : now(t, 3.4, 1.5, seed + 1) }).look(0.55);
      }
      case "cook": return this.set({ stir: wave(t, 1.7) }).look(0.4 + 0.2 * seen, 0.2);
      case "gardener": return this.set({ pour: wave(t, 4) }).look(0.55, 0.45);
      case "painter": case "billposter": return this.set({ brush: wave(t, 1.5) }).look(0.6, -0.4);
      case "surveyor": return this.look(0.5 + 0.2 * seen, 0.35 * clamp(wave(t, 6)));
      case "chat": return this.set({ talk: now(t, 3.2, 1.7, seed), tilt: 0.4 * wave(t, 4) }).look(0.55);
      case "hopscotch": {
        const up = sin(((t / 1.1) % 1) * PI);
        return this.set({ hop: up, thigh1: 34 * up, knee1: 70, knee2: 14 * (1 - up), shoulder1: -28 * up, shoulder2: 28 * up });
      }
      case "football": {
        const at = (t / 2.6) % 1, way = at < 0.5 ? at * 2 : 2 - at * 2;
        return this.set({ ballX: -1 + 2 * smooth(way), ballY: 0.8 * sin(way * PI), thigh1: -26 * bump(at, 0) - 26 * bump(at, 0.5), knee1: 14, thigh2: 8, knee2: 6 }).look(0.4);
      }
      case "cat": case "catSit": return this.set({ tilt: 0.3 * seen }).look(seen);
      case "dog": return this.set({ tail: wave(t, 0.55) });
      case "gull": return this.set({ flap: 0.4 * wave(t, 1.1) });
      case "wheelchair": return this.set({ wheel: 0, push: 0 }).look(0.3 * seen);
      case "sunflower": return this;
      default:
        this.look(0.35 + 0.4 * seen).set({ tilt: 0.15 * wave(t, 5, chance(seed + 5)) });
        return name.startsWith("walk_") ? this.stand() : this;
    }
  }
}

// ---------------------------------------------------------------- het penseel

const sprites = new Map(), latest = new Map();
let spriteBytes = 0;
const SPRITE_BUDGET = 120 * 1024 * 1024;
const boxes = new Map();

/** Zet tekeningen op één canvas: wat stilstaat als bewaard plaatje, mensen en bomen echt getekend. */
export class Brush {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.base = new Pose();
    this.pose = new Pose();
  }

  /** Past het canvas aan zijn plek op de pagina aan. Geeft of er iets veranderde. */
  fit(width = this.canvas.clientWidth, height = this.canvas.clientHeight, most = 2) {
    const ratio = min(devicePixelRatio || 1, most), w = round(width * ratio), h = round(height * ratio);
    Object.assign(this, { width, height });
    if (this.canvas.width === w && this.canvas.height === h && this.ratio === ratio) return false;
    this.canvas.width = w; this.canvas.height = h; this.ratio = ratio;
    return true;
  }

  /**
   * Begint een beeld: het licht, [clock] minuten na middernacht (voor de kerkklok) en de tijd die alles laat bewegen.
   * [spare] is hoeveel milliseconden dit beeld mag besteden aan nieuwe plaatjes. Wat niet af komt,
   * staat er nog even zoals het was, en [waiting] zegt dat er een volgend beeld nodig is.
   */
  begin({ light, date, time, clock = dutchMinutes(date), course = 0, live = false, clear = true, spare = Infinity }) {
    Object.assign(this, { light, time, live, date, spare, waiting: false });
    this.ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    if (clear) this.ctx.clearRect(0, 0, this.width, this.height);
    const s = light.season;
    this.base.v.fill(0);
    this.base.set({
      lamp: light.lamp, sunX: round(clamp(course, -1, 1) * 8) / 8, hourHand: clock / 2, minuteHand: (clock % 60) * 6,
      bare: +(s === "winter"), winter: +(s === "winter"), blossom: +(s === "spring"), bloom: +(s === "spring" || s === "summer"), falling: +(s === "autumn"),
    });
    return this;
  }

  /** Tekent [name] met zijn voet op ([x], [y]), [scale] pixels per eenheid. Een negatieve maat spiegelt. */
  draw(name, x, y, scale, { set, seed = 0, light, animate, then, alpha = 1 } = {}) {
    const node = art.art[name];
    if (!node || alpha <= 0) return;
    const ctx = this.ctx, size = abs(scale), pose = this.pose;
    let box = boxes.get(name);
    if (!box) {
      const b = boundsOf(node, this.base.v) ?? [0, 0, 0, 0], room = moves(name) ? 44 : 2;
      boxes.set(name, (box = [b[0] - room, b[1] - room, b[2] + room, b[3] + room]));
    }
    const left = scale < 0 ? -box[2] : box[0], right = scale < 0 ? -box[0] : box[2];
    if (x + right * size < 0 || x + left * size > this.width || y + box[1] * size > this.height || y + box[3] * size < 0) return;
    const lit = light ?? (isSomebody(name) ? this.light.outside : this.light);
    pose.v.set(this.base.v);
    if (set) pose.set(set);
    ctx.save();
    ctx.translate(x, y);
    if (animate || then || this.live || moves(name)) {
      if (animate) animate(pose);
      else if (moves(name)) { pose.act(name, this.time, seed); then?.(pose); }
      else then?.(pose);
      ctx.scale(scale < 0 ? -size : size, size);
      paintNode(ctx, node, pose.v, lit, alpha);
    } else {
      if (scale < 0) ctx.scale(-1, 1);
      ctx.scale(1 / this.ratio, 1 / this.ratio);
      const [a, b, t] = lit.between ?? [lit, lit, 0];
      this.stamp(name, node, a, size * this.ratio, alpha, true);
      if (t > 0.004) this.stamp(name, node, b, size * this.ratio, alpha * t, false);
    }
    ctx.restore();
  }

  /** Tekent [name] waar en hoe groot het canvas nu staat. */
  figure(name, animate, { light = this.light, alpha = 1 } = {}) {
    this.pose.v.set(this.base.v);
    animate?.(this.pose);
    paintNode(this.ctx, art.art[name], this.pose.v, light, alpha);
  }

  stamp(name, node, light, density, alpha, needed) {
    const pose = this.pose;
    pose.v[index.lamp] = light.lamp;
    const stem = `${name}|${light.id}|${round(density * 200)}`, key = `${stem}|${paramsOf(name).map((i) => round(pose.v[i] * 100)).join()}`;
    let sprite = sprites.get(key);
    if (!sprite) {
      const old = latest.get(stem);
      if (this.spare > 0 || (needed && !old)) {
        const start = performance.now();
        sprite = this.record(node, light, pose.v, density);
        this.spare -= performance.now() - start;
        spriteBytes += sprite.bytes;
        latest.set(stem, sprite);
      } else {
        this.waiting = true;
        if (!old) return;
        sprite = old;
      }
    }
    if (sprite.key === undefined || sprite.key === key) { sprite.key = key; sprites.delete(key); sprites.set(key, sprite); }
    while (spriteBytes > SPRITE_BUDGET && sprites.size > 1) {
      const [oldest, old] = sprites.entries().next().value;
      sprites.delete(oldest); spriteBytes -= old.bytes; old.image.width = 0;
      for (const [k, v] of latest) if (v === old) latest.delete(k);
    }
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(sprite.image, sprite.left, sprite.top);
    this.ctx.globalAlpha = 1;
  }

  record(node, light, pose, density) {
    const b = boundsOf(node, pose) ?? [0, 0, 1, 1];
    const left = floor(b[0] * density) - 1, top = floor(b[1] * density) - 1;
    const image = document.createElement("canvas");
    image.width = max(1, Math.ceil(b[2] * density) + 1 - left);
    image.height = max(1, Math.ceil(b[3] * density) + 1 - top);
    const ctx = image.getContext("2d");
    ctx.translate(-left, -top);
    ctx.scale(density, density);
    paintNode(ctx, node, pose, light, 1);
    return { image, left, top, bytes: image.width * image.height * 4 };
  }

  // -------------------------------------------------------------- lucht en grond

  /** De lucht met de zon of de maan erin, tot aan [ground]. [k] vergroot zon en maan mee met de straat. */
  sky(ground, { k = 1, sunFrom = 0.12, sunTo = 0.88, course = 0, elevation = this.light.elevation, date = this.date, low = 40 } = {}) {
    const { ctx, width, light } = this, sky = ctx.createLinearGradient(0, min(0, ground - 1), 0, ground);
    light.sky.forEach((c, i) => sky.addColorStop([0, 0.55, 1][i], css(c)));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, max(0, ground) + 2);
    const room = max(40 * k, ground - (low + 74) * k), heightOf = (e) => ground - low * k - Math.sqrt(clamp(e / 62)) * room;
    const disc = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill(); };
    if (elevation > -2) {
      const x = width * lerp(sunFrom, sunTo, (clamp(course, -1, 1) + 1) / 2), y = heightOf(max(0, elevation)) + (elevation < 0 ? -elevation * 12 * k : 0);
      disc(x, y, 58 * k, "rgba(255,227,154,.25)");
      disc(x, y, 30 * k, "#FFC83D");
      return;
    }
    const moon = moonAt(date);
    if (moon.elevation < 4 || elevation > -5) return;
    const x = width * lerp(sunFrom, sunTo, (moon.course + 1) / 2), y = heightOf(moon.elevation), fade = between(-5, -8, elevation);
    ctx.save();
    ctx.globalAlpha = fade;
    disc(x, y, 40 * k, "rgba(255,241,207,.08)");
    ctx.translate(x, y);
    disc(0, 0, 18 * k, "rgba(255,241,207,.12)");
    ctx.fillStyle = "#FFF1CF";
    litMoon(ctx, moon.phase, 18 * k);
    ctx.restore();
  }

  band(top, height, token, from = 0, to = this.width) { this.ctx.fillStyle = this.light.named(token); this.ctx.fillRect(from, top, to - from, height); }

  /** Stoep, rand en rood fietspad, vanaf de grond naar beneden. */
  street(ground, k, path = 90) {
    this.band(ground, 13 * k + 1, "pavement");
    this.band(ground + 13 * k, 3 * k + 1, "kerb");
    this.band(ground + 16 * k, path * k, "bikePath");
  }
}

// ---------------------------------------------------------------- de schutting

/** De planken van een schutting met ronde koppen, in het zeegroen van het merk. */
export function fence(ctx, x, y, width, height, plank, { color = [11, 118, 112], grain = true, shift = 0 } = {}) {
  const night = [1, 43, 41], count = max(3, round(width / plank)), w = width / count, r = w * 0.42, shoulder = y + r;
  const tint = (t) => css(mix(color, night, t));
  ctx.fillStyle = tint(0.22);
  ctx.fillRect(x, shoulder - w * 0.09, width, w * 0.12);
  ctx.fillRect(x, shoulder, width, height - r);
  for (let i = 0; i < count; i++) {
    const left = x + i * w, n = i + shift, gap = min(0.8, w * 0.02);
    ctx.fillStyle = tint(grain ? chance(n * 17 + 5) * 0.07 : 0);
    ctx.beginPath();
    ctx.roundRect(left + gap, y, w - 2 * gap, height, [r, r, 0, 0]);
    ctx.fill();
    if (!grain) continue;
    const k = w / 44;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,.18)";
    ctx.lineWidth = 2 * k;
    ctx.beginPath();
    ctx.ellipse(left + w / 2, y + 2.4 * k + w * 0.4, w / 2 - 4 * k, w * 0.4, 0, PI * 1.16, PI * 1.58);
    ctx.stroke();
    const dark = mix(color, night, 0.5);
    ctx.strokeStyle = css(dark, 0.2);
    ctx.lineWidth = 1.1 * k;
    for (let j = 0; j < max(2, height / (150 * k)); j++) {
      const gx = left + w * (0.24 + 0.5 * chance(n * 9 + j * 3 + 1)), from = y + w * 0.6 + chance(n * 7 + j) * (height - w), long = min((26 + chance(n * 5 + j + 2) * 60) * k, y + height - from);
      if (long < 12 * k) continue;
      ctx.beginPath();
      ctx.moveTo(gx, from);
      ctx.quadraticCurveTo(gx + (j % 2 ? -2.4 : 2.4) * k, from + long / 2, gx, from + long);
      ctx.stroke();
    }
    ctx.fillStyle = css(dark, 0.42);
    for (const nx of [left + w * 0.3, left + w * 0.7]) { ctx.beginPath(); ctx.arc(nx, y + w * 0.78, 1.3 * k, 0, 2 * PI); ctx.fill(); }
  }
}

/** Een schutting als plaatje, zodat de pagina hem alleen hoeft te verschuiven. */
export function fencePicture(width, height, plank, ratio, options) {
  const image = document.createElement("canvas");
  image.width = round(width * ratio);
  image.height = round(height * ratio);
  const ctx = image.getContext("2d");
  ctx.scale(ratio, ratio);
  fence(ctx, 0, 0, width, height, plank, options);
  return image;
}

// ---------------------------------------------------------------- een plaatje uit de app

const WALKS = /^(walk_|bike|postie|pram|rollator)/;

/** Tekent een van de plaatjes van de app (street.json, scenes) op het hele canvas van [brush]. */
export function paintScene(brush, name, { elevation = 30, course = -0.35, date = new Date(), time = 2.4, zoom = 1, season = seasonOf(date), door, live = true } = {}) {
  const scene = art.scenes[name], { width, height } = brush;
  const s = max(width / 372, height / 232) * zoom, ground = height - 38 * s, middle = width / 2;
  const light = lightAt(elevation, season, door);
  brush.begin({ light, date, time, course, live });
  const { ctx } = brush;
  brush.sky(ground, { k: s, course, elevation });
  brush.draw("cloud", middle - 110 * s, ground - 168 * s, 0.7 * s);
  brush.draw("cloud", middle + 120 * s, ground - 196 * s, 0.56 * s);
  let floored = false;
  const floorIt = () => {
    floored = true;
    if (scene.ground === "pavement") { brush.band(ground, 18 * s, "pavement"); brush.band(ground + 17 * s, 3 * s, "kerb"); brush.band(ground + 20 * s, 90 * s, "bikePath"); return; }
    const [under, marks] = { grass: ["grass", "grass-@.35"], square: ["sand", "sand-@.35"], water: ["water", "glassLight@.6"] }[scene.ground];
    brush.band(ground, 90 * s, under);
    for (let i = 0; i < 9; i++) brush.band(ground + ((i % 3) * 8 + 9) * s, 2.4 * s, marks, middle + (-190 + i * 47) * s, middle + (-168 + i * 47) * s);
  };
  scene.items.forEach((thing, i) => {
    if (!floored && !/^(skyline|turbine|church)/.test(thing.art)) floorIt();
    const still = WALKS.test(thing.art);
    brush.draw(thing.art === "home" ? "homeTerrace" : thing.art, middle + thing.x * s, ground + thing.y * s, thing.s * s, {
      set: thing.set, seed: i,
      animate: !still ? undefined : thing.set ? (pose) => pose.common(time, i) : (pose) => pose.travel(thing.art, 9.4 + i, time, i),
    });
  });
  if (!floored) floorIt();
  if (scene.fence) {
    const top = ground - 22 * s, near = light.near;
    const lean = (who, i) => (pose) => pose.common(time, i).look(who.look + 0.2 * glance(time, i)).set({ tilt: 0.3 * sin(time * 0.9 + i), wave: sin(time * 5 + i), talk: who.talk ? 0.5 + 0.5 * sin(time * 6) : 0 });
    scene.fence.forEach((who, i) => brush.draw(`back_${who.who}`, middle + who.x * s, top, 1.02 * s, { light: near, animate: lean(who, i) }));
    fence(ctx, 0, top, width, height - top, 44 * s, { grain: false });
    scene.onFence?.forEach((thing, i) => brush.draw(thing.art, middle + thing.x * s, top + thing.y * s, thing.s * s, { light: near, seed: 20 + i }));
    scene.fence.forEach((who, i) => brush.draw(`front_${who.who}`, middle + who.x * s, top, 1.02 * s, { light: near, animate: lean(who, i) }));
  }
}

/** Tekent een klein plaatje van 72 bij 72 (`topic_...`) op het hele canvas. */
export function paintTile(brush, name, { elevation = 30, time = 2.4, date = new Date(), door } = {}) {
  brush.begin({ light: lightAt(elevation, "summer", door), date, time, live: true });
  const s = max(brush.width, brush.height) / 72;
  brush.draw(`topic_${name}`, 0, 0, s, { animate: (pose) => pose.common(time, 3) });
}
