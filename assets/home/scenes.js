// De getekende stukken van de pagina: jouw voordeur, hoe ver je buurt reikt, de kaart van Nederland, de buren
// bij het reageren en bij de vragen, de post, en onderaan de straat van dit moment. En op een telefoon of tablet
// ook de dag zelf (small.js).
//
// Elk stuk heeft een eigen canvas en tekent alleen als het in beeld is. Met "Beweging uit" staat
// alles stil; dan tekent een stuk alleen opnieuw als je ergens op tikt.

import { Brush, between, chance, clamp, dutchMinutes, fencePicture, layFence, lightAt, now, seasonOf, smooth, spring, sunAt } from "/assets/street/street.js?v=13c1992b19";
import { FRONT_DOOR, paintTown, S } from "/assets/home/town.js?v=464f3778c1";
import { look, neighbour, paintOf, pointer } from "/assets/home/neighbours.js?v=e1e9d4f0ee";
import { region } from "/assets/home/region.js?v=09ebc5a81f";
import { card, opening } from "/assets/home/small.js?v=9329d47a8c";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { abs, floor, max, min, round, sign, sin, PI } = Math;

/** Alle stukken samen. [frame] tekent wat in beeld is, met [fresh] alleen wat er nog niet staat, en zegt of er nog een beeld nodig is. */
export function scenes(options) {
  const parts = { "front-pic": opening, "card-pic": card, "house-pic": house, "reach-pic": reach, map: land, "react-pic": reactors, "wash-pic": roofs, "mail-pic": post, "asks-pic": asks, "finale-street": finale };
  const all = Object.entries(parts).flatMap(([name, build]) => $$(`.${name}`).map((canvas) => ({ canvas, brush: new Brush(canvas), near: false, visible: false, ready: false, ...build(canvas, options) })));

  /** Past een stuk aan zijn plek aan. Alleen als er iets veranderde: op een telefoon verandert de hoogte van het scherm bij elke veeg. */
  function fit(s) {
    if (s.brush.fit(undefined, undefined, 2)) { s.ready = false; s.fitted?.(s.brush); }
  }
  /** Meldt wat er binnen [margin] van het scherm komt. */
  const watch = (margin, seen) => new IntersectionObserver((entries) => {
    for (const e of entries) seen(all.find((s) => s.canvas === e.target), e.isIntersecting);
    options.wake();
  }, { rootMargin: margin });
  // Een half scherm van tevoren wordt een stuk vast klaargezet. Zo staat het er al als je er bent.
  const close = watch("50% 0px", (s, on) => { s.near = on; if (on) fit(s); }), inView = watch("0px", (s, on) => (s.visible = on));
  for (const s of all) { close.observe(s.canvas); inView.observe(s.canvas); }

  function frame(t, fresh = false) {
    let waiting = false;
    for (const s of all) if (fresh ? s.near && !s.ready : s.visible || (s.near && !s.ready)) {
      s.paint(s.brush, t, 6);
      if (!s.brush.waiting && !s.ready) { s.ready = true; s.canvas.classList.add("is-ready"); }
      waiting ||= s.brush.waiting;
    }
    return waiting;
  }
  return { all, layout: () => all.forEach(fit), frame };
}

// ---------------------------------------------------------------- jouw voordeur

/** Kies je een andere kleur, dan gaat er een roller over de deur: links naar beneden en rechts weer omhoog. */
const WALL = "wallStone";
function house(canvas, { door, still, wake }) {
  let color = door(), before = color, painted = -9, rang = -9, clock = 0;
  canvas.addEventListener("click", () => { rang = clock; wake(); });

  function paint(brush, t, spare) {
    clock = t;
    if (door() !== color) { before = color; color = door(); painted = t; }
    const { width: W, height: H, ctx } = brush, s = max(H / 322, W / 420), ground = H - 30 * s, x = W / 2, date = new Date(), season = seasonOf(date);
    const fresh = lightAt(34, season, color), old = lightAt(34, season, before), half = 62 * s, high = 236 * s;
    brush.begin({ light: fresh, date, time: t, spare });
    brush.band(0, ground + 1, WALL); brush.band(ground - 26 * s, 26 * s, `${WALL}-`);
    brush.band(ground, 17 * s, "pavement"); brush.band(ground + 17 * s, 4 * s, "kerb"); brush.band(ground + 21 * s, 20 * s, "bikePath");

    const since = t - rang, ringing = since < 1.3 && !still();
    const front = (light) => brush.draw("frontDoor", x, ground, s, { light, then: (pose) => pose.set({ ring: ringing ? (0.5 + 0.5 * sin(since * 30)) * (1 - since / 1.3) : 0, paper: still() ? 0 : now(t, 17, 3.4, 3) }) });
    const u = still() ? 1 : (t - painted) / 1.5;
    if (u >= 1) front(fresh);
    else {
      const down = smooth(min(1, u * 2)), up = smooth(max(0, u * 2 - 1));
      front(old);
      ctx.save(); ctx.beginPath(); ctx.rect(x - half, ground - high, half, high * down); ctx.rect(x, ground - high * up, half, high * up); ctx.clip();
      front(fresh);
      ctx.restore();
      if (u < 0.5) roller(x - half / 2, ground - high * (1 - down)); else roller(x + half / 2, ground - high * up);
    }
    if (ringing) {
      ctx.lineCap = "round"; ctx.strokeStyle = fresh.named("white");
      for (let i = 0; i < 3; i++) {
        const u = since * 2.2 - i * 0.34;
        if (u <= 0 || u >= 2) continue;
        const r = (26 + 17 * u) * s;
        ctx.globalAlpha = 1 - u / 2; ctx.lineWidth = 3.2 * s;
        for (const side of [0, PI]) { ctx.beginPath(); ctx.arc(x + 98 * s, ground - 138 * s, r, side - 0.62, side + 0.62); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }
    brush.draw("laurel", x - 142 * s, ground + 5 * s, s, { animate: (pose) => pose.common(t, 5) });
    brush.draw("boots", x + 104 * s, ground + 5 * s, s);

    function roller(cx, y) {
      const w = half * 0.94;
      ctx.strokeStyle = fresh.named("metal"); ctx.lineWidth = 3.4 * s; ctx.lineJoin = ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx + w / 2, y); ctx.lineTo(cx + w / 2 + 8 * s, y); ctx.lineTo(cx + w / 2 + 8 * s, y + 20 * s); ctx.lineTo(cx, y + 20 * s); ctx.lineTo(cx, y + 32 * s); ctx.stroke();
      ctx.fillStyle = fresh.named("sun"); ctx.beginPath(); ctx.roundRect(cx - 5.4 * s, y + 30 * s, 10.8 * s, 38 * s, 4 * s); ctx.fill();
      ctx.fillStyle = fresh.named("door"); ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 9 * s, w, 18 * s, 5 * s); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.beginPath(); ctx.roundRect(cx - w / 2 + 4 * s, y - 6 * s, w - 8 * s, 4 * s, 2 * s); ctx.fill();
    }
  }
  return { paint };
}

// ---------------------------------------------------------------- hoe ver je buurt reikt

function reach(canvas, { door, still, wake }) {
  const picked = () => $('[name="reach"]:checked').value, trip = region(picked());
  let ready = 0;
  for (const input of $$('[name="reach"]')) input.addEventListener("change", () => { trip.choose(picked(), still()); wake(); });
  return {
    fitted() { ready = 0; },
    paint(brush, t, spare) {
      const options = { still: still(), door: door(), spare };
      // Eerst rustig de plaatjes van elke halte klaarzetten, zodat de reis straks niet hapert.
      if (!still() && ready < trip.stops.length && !trip.moving) { trip.paint(brush, t, { ...options, at: trip.stops[ready] }); if (!brush.waiting) ready++; }
      trip.paint(brush, t, options);
      if (ready < trip.stops.length && !still()) brush.waiting = true;
    },
  };
}

// ---------------------------------------------------------------- de kaart

/** Waar de buren op de kaart wonen. Tik op een buur en je zoekt daar. */
const TOWNS = [["ella", "Groningen", 53.219, 6.567, "tintPeach"], ["henk", "Enschede", 52.221, 6.894, "tintButter"], ["yas", "Utrecht", 52.093, 5.119, "tintGreen"], ["dwight", "Rotterdam", 51.922, 4.481, "tintButter"], ["win", "Eindhoven", 51.441, 5.478, "tintBlue"], ["piet", "Middelburg", 51.499, 3.614, "tintGreen"], ["mei", "Alkmaar", 52.632, 4.75, "tintPink"], ["ruud", "Maastricht", 50.849, 5.691, "tintButter"]];

/** Nederland, getekend door één week bekendmakingen: elke stip is er een. Zoek je een plek, dan valt daar een speld. */
function land(canvas, { still, wake }) {
  let dots = null, layer = null, spot = null, dropped = -9, began = null, clock = 0, brushNow = null, places = null;
  const field = $("#q"), hits = $("[data-hits]");
  fetch("/assets/home/data/week.json?v=65af9d7061").then((answer) => answer.json()).then((week) => {
    const raw = Uint8Array.from(atob(week.points), (c) => c.charCodeAt(0));
    dots = new Int16Array(raw.buffer);
    if (brushNow) fitted(brushNow);
    wake();
  }).catch(() => {});

  // De lijst met plekken is dezelfde als waar places.js in zoekt; die staat dan al in de browser.
  new MutationObserver(async () => {
    const link = $("a", hits), path = link && new URL(link.href).pathname.slice(1);
    if (!path || hits.hidden) { if (spot) { spot = null; wake(); } return; }
    places ??= fetch("/assets/places/plekken.json?v=c8f26aba8f").then((answer) => answer.json()).catch(() => (places = null));
    const place = (await places)?.find(([p]) => p === path);
    if (!place || place[1] === spot?.name) return;
    spot = { name: place[1], at: where(place[3], place[4]) }; dropped = clock; wake();
  }).observe(hits, { childList: true, attributes: true });

  const where = (lat, lon) => [(lon - 5.3) * 68.3055, (52.15 - lat) * 110.57];
  // Het land is ongeveer 265 bij 305 kilometer.
  let W = 0, H = 0, unit = 1;
  const X = (km) => W / 2 + (km + 2) * unit, Y = (km) => H / 2 + (km - 4) * unit;

  function fitted(brush) {
    brushNow = brush; W = brush.width; H = brush.height; unit = min(W / 282, H / 326);
    if (!dots || !W) return;
    layer = document.createElement("canvas"); layer.width = brush.canvas.width; layer.height = brush.canvas.height;
    const ctx = layer.getContext("2d"), r = max(1, unit * 0.62);
    ctx.scale(brush.ratio, brush.ratio);
    ctx.fillStyle = "rgba(11,118,112,.62)";
    for (let i = 0; i < dots.length; i += 2) { ctx.beginPath(); ctx.arc(X(dots[i] / 10), Y(dots[i + 1] / 10), r, 0, 2 * PI); ctx.fill(); }
  }

  const size = () => clamp(W * 0.055, 19, 30);
  const pin = (ctx, r) => { ctx.beginPath(); ctx.arc(0, 0, r, PI * 0.75, PI * 2.25); ctx.lineTo(0, r * 1.42); ctx.closePath(); };

  function paint(brush, t, spare) {
    clock = t;
    began ??= t;
    const { ctx } = brush, light = lightAt(34, "summer"), r = size(), found = spot ? [X(spot.at[0]), Y(spot.at[1])] : null;
    brush.begin({ light, date: new Date(), time: t, spare });
    if (layer) ctx.drawImage(layer, 0, 0, W, H);
    // Er komt er steeds een bij: een kring om een willekeurige bekendmaking.
    if (dots && !still()) for (const lane of [0, 1, 2]) {
      const u = (t / 2.6 + lane / 3) % 1, i = floor(chance(floor(t / 2.6 + lane / 3) * 3 + lane) * (dots.length / 2)) * 2;
      ctx.strokeStyle = `rgba(11,118,112,${0.7 * (1 - u)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X(dots[i] / 10), Y(dots[i + 1] / 10), 2 + 13 * smooth(u), 0, 2 * PI); ctx.stroke();
    }
    TOWNS.map(([who, , lat, lon, tint], i) => ({ who, tint, i, at: where(lat, lon) })).sort((a, b) => a.at[1] - b.at[1]).forEach(({ who, tint, i, at }) => {
      const pop = still() ? 1 : spring((t - began - 0.25 - i * 0.13) / 0.8, 5.4, 7), x = X(at[0]), y = Y(at[1]);
      if (pop <= 0.01) return;
      const [ex, ey] = found ? [clamp((found[0] - x) / (4 * r), -1, 1), clamp((found[1] - y) / (4 * r), -1, 1)] : look(canvas, x, y - r * 1.4, r / 40, t, i + 21, still());
      const faded = found && abs(found[0] - x) < r * 2.4 && abs(found[1] - y) < r * 3.4;
      ctx.save();
      ctx.globalAlpha = faded ? 0.25 : 1;
      ctx.translate(x, y); ctx.scale(pop, pop); ctx.translate(0, -r * 1.42);
      if (!still()) ctx.rotate(0.04 * sin(t * 1.3 + i * 1.9));
      ctx.fillStyle = "#0B7670"; pin(ctx, r); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, 2 * PI); ctx.fillStyle = light.named(tint); ctx.fill(); ctx.clip();
      const f = (r * 0.86) / 38;
      ctx.translate(0, 53 * f); ctx.scale(f, f);
      brush.figure(`back_${who}`, (pose) => pose.common(t, i + 21).look(ex * 0.75, ey * 0.6).set({ gazeX: ex, gazeY: ey, talk: now(t, 9, 1.6, i + 4) > 0.2 ? 0.5 + 0.5 * sin(t * 8) : 0, tilt: 0.3 * sin(t * 0.8 + i) }), { alpha: faded ? 0.25 : 1 });
      ctx.restore();
    });
    if (!found) return;
    const u = still() ? 1 : (t - dropped) / 0.62, fall = u < 1 ? 1 - u * u : 0, bounce = u >= 1 && !still() ? abs(sin((u - 1) * PI * 2.2)) * Math.exp(-(u - 1) * 4) : 0, R = r * 1.1;
    if (u >= 1 && !still()) for (const j of [0, 0.35]) { const w = clamp((u - 1 - j) / 1.6); if (w > 0 && w < 1) { ctx.strokeStyle = `rgba(222,100,70,${0.8 * (1 - w)})`; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(found[0], found[1], 6 + 44 * w, (6 + 44 * w) * 0.55, 0, 0, 2 * PI); ctx.stroke(); } }
    ctx.save(); ctx.translate(found[0], found[1] - R * 1.42 - fall * (found[1] + 60) - bounce * R);
    ctx.fillStyle = "#DE5B42"; pin(ctx, R); ctx.fill(); ctx.fillStyle = "#FFFEFB"; ctx.beginPath(); ctx.arc(0, 0, R * 0.36, 0, 2 * PI); ctx.fill(); ctx.restore();
    const shown = still() ? 1 : spring((u - 1) / 0.6, 5, 6);
    if (shown <= 0.01) return;
    ctx.font = "700 16px Gabarito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const wide = ctx.measureText(spot.name).width + 28, cx = clamp(found[0], wide / 2 + 4, W - wide / 2 - 4), cy = min(H - 22, found[1] + 24);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(shown, shown);
    ctx.fillStyle = "#0B7670"; ctx.beginPath(); ctx.roundRect(-wide / 2, -16, wide, 32, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.88)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(-wide / 2 + 3.4, -12.6, wide - 6.8, 25.2, 5.4); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.fillText(spot.name, 0, 1); ctx.restore();
  }

  const townAt = (e) => { const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, r = size(); return TOWNS.find(([, , lat, lon]) => { const [a, b] = where(lat, lon); return Math.hypot(X(a) - x, Y(b) - r * 1.42 - y) < r * 1.25; }); };
  canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = townAt(e) ? "pointer" : ""; });
  canvas.addEventListener("click", (e) => { const town = townAt(e); if (town) { field.value = town[1]; field.dispatchEvent(new Event("input", { bubbles: true })); } });
  return { fitted, paint };
}

// ---------------------------------------------------------------- de buren die reageren

/** Tik je op een reactie, dan doen de buren boven de kaart mee. */
function reactors(canvas, { reaction, still }) {
  const CAST = ["ruud", "noor", "priya"];
  let seen = reaction.at, since = -9;
  const ACTS = {
    like: (t) => ({ brow: 0.5, lookY: 0.32 * sin(t * 7) }),
    celebrate: (t, i) => ({ brow: 0.6, talk: 0.6, nods: abs(sin(t * 5 + i)) }),
    support: (t, i) => ({ lean: [1, 0, -1][i] * 0.9, tilt: [1, 0.4, -1][i] * 0.7 }),
    love: (t, i) => ({ blink: 1, tilt: i % 2 ? 0.7 : -0.7, brow: 0.3 }),
    sad: () => ({ brow: -0.9, gazeY: 0.9, lookY: 0.9, tilt: -0.5 }),
    funny: (t, i) => ({ talk: 0.7 + 0.3 * sin(t * 13 + i), blink: 0.9, brow: 0.4, nods: 0.6 * abs(sin(t * 8 + i)) }),
  };
  return {
    paint(brush, t, spare) {
      if (reaction.at !== seen) { seen = reaction.at; since = t; }
      // Het plaatje steekt boven de kaart uit, zodat ook de tekstwolkjes erop passen.
      const { width: W, ctx } = brush, high = parseFloat(getComputedStyle(canvas.parentElement).paddingTop), edge = high - canvas.offsetTop, s = clamp(high / 100, 1, 1.4), date = new Date(), light = lightAt(34, seasonOf(date));
      brush.begin({ light, date, time: t, spare });
      const passed = still() ? 1 : t - since, share = reaction.kind ? min(1, passed / 0.25) * (still() ? 1 : 1 - between(3.4, 4, passed)) : 0;
      // De kaart is hun schutting: wat onder de rand zit, zie je niet.
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, edge + 0.5); ctx.clip();
      const fronts = CAST.map((who, i) => {
        const x = W * [0.17, 0.5, 0.83][i], { nods = 0, ...act } = share > 0 ? ACTS[reaction.kind](t, i) : {}, set = {};
        for (const name in act) set[name] = act[name] * share;
        const down = 0.3 * between(0, 0.6, now(t, 8, 2.6, i + 2));
        return neighbour(brush, who, x, edge, s, { t, seed: i + 31, light, looks: share > 0 ? [0, 0.1] : look(canvas, x, edge - 50 * s, s, t, i + 31, still()), nods: nods * share, pose: { tilt: 0.3 * sin(t * 0.8 + i * 2) * (1 - share), brow: down, ...set } });
      });
      ctx.restore();
      for (const front of fronts) front?.();
      if (share <= 0) return;
      CAST.forEach((_, i) => {
        const u = still() ? 0.5 : passed - 0.1 - i * 0.16, pop = still() ? 1 : spring(u / 0.6, 5, 7);
        if (u <= 0) return;
        const x = W * [0.17, 0.5, 0.83][i] + 34 * s, y = edge - 92 * s - (still() ? 0 : 5 * sin(t * 2.4 + i));
        ctx.save(); ctx.globalAlpha = share; ctx.translate(x, y); ctx.scale(pop, pop);
        ctx.fillStyle = "#FFFEFB"; ctx.beginPath(); ctx.arc(0, 0, 19 * s, 0, 2 * PI); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-15 * s, 8 * s); ctx.lineTo(-21 * s, 23 * s); ctx.lineTo(-3 * s, 18 * s); ctx.fill();
        ctx.font = `${20 * s}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#1F1813"; ctx.fillText(reaction.emoji, 0, 1.5 * s);
        ctx.restore();
      });
    },
  };
}

// ---------------------------------------------------------------- boven de daken, achter de waslijn

function roofs() {
  const ROOFS = ["terrace3", "terrace5", "terrace2", "terrace7", "terrace4", "terrace6", "terrace3", "terrace", "terrace5", "terrace7", "terrace2", "terrace4", "terrace6", "terrace"], WIDE = 250 * S;
  return {
    paint(brush, t, spare) {
      const { width: W, height: H } = brush, k = clamp(W / 900, 1, 1.6), ground = H + 150 * k, date = new Date(), season = seasonOf(date), light = lightAt(34, season), X = (x) => W / 2 + x * k;
      brush.begin({ light, date, time: t, spare });
      brush.sky(H, { k, course: 0.68, elevation: W < 700 ? 12 : 46, low: 150 });
      // De wolken hangen niet achter de kop.
      const clouds = W < 700 ? [[0.22, 52, 0.7], [-0.3, H - 250, 0.6]] : [[0.05, 62, 0.8], [0.4, H * 0.24, 0.62], [-0.42, H * 0.76, 0.7]];
      clouds.forEach(([x, y, s], i) => brush.draw("cloud", W * (0.5 + (((x + 0.6 + t * 0.0014 * (1 + i * 0.3)) % 1.3) - 0.6)), y, s * k));
      brush.draw("church", X(-34), ground, 0.86 * k);
      // Twee rijen daken, met ertussen een straat.
      ROOFS.forEach((name, i) => brush.draw(name, X((i - 7) * WIDE + (i < 7 ? -66 : 24)), ground, S * k, { seed: i }));
    },
  };
}

// ---------------------------------------------------------------- de post, boven het aanmelden per mail

/** De postbode brengt de brief naar jouw voordeur, in de kleur die je eerder koos. */
function post(canvas, { door, still }) {
  return {
    paint(brush, t, spare) {
      const { width: W, height: H } = brush, s = (H - 30) / 300, ground = H - 30 - 17 * s, x = W * 0.55, date = new Date(), season = seasonOf(date), light = lightAt(34, season, door());
      brush.begin({ light, date, time: t, spare });
      brush.band(0, ground + 1, WALL); brush.band(ground - 26 * s, 26 * s, `${WALL}-`);
      brush.band(ground, H - ground, "pavement");
      brush.draw("frontDoor", x, ground, s, { light, then: (pose) => pose.set({ paper: 0 }) });
      if (W > 460) brush.draw("laurel", x + 178 * s, ground + 5 * s, s, { animate: (pose) => pose.common(t, 7) });
      // Af en toe steekt de postbode de brief naar voren: is die voor jou?
      const shows = still() ? 1 : now(t, 7, 3.2, 5), [ex, ey] = shows > 0 ? [0.75, 0] : look(canvas, x - 124 * s, ground - 190 * s, 2 * s, t, 71, still());
      brush.draw("postie", x - 128 * s, ground + 12 * s, 2.16 * s, { animate: (pose) => pose.common(t, 71).stand().look(ex, ey).set({ shoulder1: -10 * shows, talk: shows ? 0.5 + 0.5 * sin(t * 7) : 0 }) });
    },
  };
}

// ---------------------------------------------------------------- de buren bij de vragen

/** Klap je een vraag open, dan kijken ze ernaar. */
function asks(canvas, { still, wake }) {
  const CAST = [["joost", 0.24], ["bep", 0.74]];
  let asked = null, since = -9, clock = 0;
  for (const item of $$(".faq details")) item.addEventListener("toggle", () => { if (item.open) { asked = item; since = clock; } else if (asked === item) asked = null; wake(); });
  return {
    paint(brush, t, spare) {
      clock = t;
      const { width: W, height: H, ctx } = brush, s = clamp(H / 190, 1, 1.5), top = H - 62 * s, date = new Date(), season = seasonOf(date), light = lightAt(34, season);
      brush.begin({ light, date, time: t, spare });
      // De zon staat tussen hen in.
      brush.sky(top, { k: s, x: W * 0.49, elevation: 34, low: 60 });
      for (const [name, x] of [["skyline", -400], ["skyline2", -80]]) brush.draw(name, W / 2 + x * s, top + 4 * s, 0.5 * s);
      const box = asked && canvas.getBoundingClientRect(), item = asked?.getBoundingClientRect();
      const fronts = CAST.map(([who, at], i) => {
        const x = W * at, to = item && [clamp((item.left + 80 - box.left - x) / (200 * s), -1, 1), clamp((item.top + 30 - box.top - top + 50 * s) / (200 * s), -1, 1)];
        return neighbour(brush, who, x, top, 1.16 * s, { t, seed: i + 51, light, looks: to ?? look(canvas, x, top - 60 * s, s, t, i + 51, still()), talks: !!asked && i === 1 && t - since < 1.8, pose: { brow: asked ? 0.6 : 0 } });
      });
      ctx.drawImage(planks(brush, s), 0, top, W, H - top);
      for (const front of fronts) front?.();
    },
  };
  function planks(brush, s) {
    const key = `${brush.width}|${brush.height}|${brush.ratio}`;
    if (planks.key !== key) Object.assign(planks, { key, image: fencePicture(brush.width, 62 * s, 44 * s, brush.ratio) });
    return planks.image;
  }
}

// ---------------------------------------------------------------- het slot: de straat van dit moment

/** De straat zoals hij er nu uitziet. In het midden van de schutting is een plek vrij, en de koffie staat klaar: die is voor jou. */
function finale(canvas, { door, still, wake }) {
  // Drie buren op een breed scherm, op een telefoon aan elke kant een. Plek is het deel van de breedte vanaf het midden.
  const CAST = { wide: [["ella", -0.255], ["bep", 0.2], ["win", 0.335]], tall: [["ella", -0.31], ["bep", 0.31]] }, section = canvas.parentElement;
  let k = 1, kn = 1, plank = 44, top = 0, picture = null, address = "", lit = "", cheer = -9, clock = 0;
  for (const link of $$(".store, .qr", section)) link.addEventListener("pointerenter", () => { cheer = clock; wake(); });

  function fitted(brush) {
    const { width: W, height: H } = brush;
    k = clamp(H / 440, 1.05, 1.7); kn = clamp(min(H / 400, W / 372), 0.95, 1.6); plank = 44 * kn; top = round(H - 34 * kn); lit = "";
  }

  /** De planken onder de straat lopen door achter de tekst en de voettekst, in hetzelfde licht. */
  function planks(brush, light) {
    const color = paintOf(light), key = `${color}|${plank}|${brush.width}`;
    if (key === lit) return;
    lit = key;
    const shown = brush.height - top, wide = plank * 12, high = shown + 700, whole = fencePicture(wide, high, plank, brush.ratio, { color });
    const rest = document.createElement("canvas"); rest.width = whole.width; rest.height = round(700 * brush.ratio);
    rest.getContext("2d").drawImage(whole, 0, whole.height - rest.height, whole.width, rest.height, 0, 0, rest.width, rest.height);
    const from = (((brush.width / 2 - plank / 2) % wide) + wide) % wide - wide;
    picture = { whole, wide, high, from };
    const board = $(".planks", section);
    // De planken komen als plaatje, een tel later. Tot dan klopt de kleur al.
    board.style.backgroundColor = `rgb(${color})`;
    rest.toBlob((blob) => {
      if (address) URL.revokeObjectURL(address);
      address = URL.createObjectURL(blob);
      Object.assign(board.style, { backgroundImage: `url(${address})`, backgroundSize: `${wide}px 700px`, backgroundPosition: `${from}px 0` });
    });
  }

  function paint(brush, t, spare) {
    clock = t;
    const { width: W, ctx } = brush, date = new Date(), minutes = dutchMinutes(date), { elevation, course } = sunAt(date), season = seasonOf(date), light = lightAt(elevation, season, door()), close = light.near, ground = top - 50 * k;
    planks(brush, close);
    brush.begin({ light, date, clock: minutes, time: t, spare });
    // 's Winters om twaalf uur staat de zon al boven de daken, en niet er half achter.
    brush.sky(ground, { k, course, elevation, date, sunFrom: 0.12, sunTo: 0.88, low: 130, full: 26 });
    paintTown(brush, { cam: FRONT_DOOR.x, k, middle: W * (W < 700 ? 0.6 : 0.53), ground, hour: minutes / 60, season, time: t });

    const cheers = t - cheer < 1.8, away = still() || performance.now() - pointer.at > 4000, cast = W < 700 ? CAST.tall : CAST.wide;
    const fronts = cast.map(([who, at], i) => {
      const x = W * (0.5 + at), side = sign(at), talks = !still() && !cheers && floor(t / 5.4) % cast.length === i && t % 5.4 < 2.2;
      // Als er niets beweegt, kijken ze af en toe naar de lege plek. Wijs je de knop aan, dan kijken ze allemaal.
      const looks = cheers || (away && !still() && now(t, 11, 3.4, i) > 0.3) ? [-side * 0.9, 0.15] : look(canvas, x, top - 60 * kn, kn, t, i + 61, still());
      return neighbour(brush, who, x, top, kn, { t, seed: i + 61, light: close, looks, talks, nods: cheers ? abs(sin((t - cheer) * 5.2)) : 0, pose: { brow: cheers ? 0.7 : 0 } });
    });
    layFence(ctx, picture.whole, { ...picture, top, width: W });
    for (const front of fronts) front?.();
    brush.draw("mug", W / 2, top + 1.5 * kn, 1.15 * kn, { light: close, animate: (pose) => pose.common(t, 3) });
  }
  return { fitted, paint };
}
