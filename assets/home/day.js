// Eén dag in de straat: het podium bovenaan de homepage.
//
// Je staat achter je schutting, met de buren naast je. Scrollen laat de schutting zakken
// en dan loop je de straat door, van ochtend tot avond. Bij elke halte staat iets dat de
// app doet, met een buur die het vertelt en de telefoon ernaast. Aan het eind gaat de
// voordeur open en loop je naar binnen, het volgende stuk van de pagina in.
//
// Alles hangt aan de scrollstand, niets neemt het scrollen over. De straat staat op het
// ene canvas, de schutting met de buren en de kat op het andere: daartussen zit de telefoon.

import { Brush, between, chance, clamp, dutchClock, fencePicture, lerp, lightAt, now, seasonOf, smooth, spring, sunAt } from "/assets/street/street.js?v=de1f2fd5d2";
import { FRONT_DOOR, NOTICES, paintBirds, paintTown } from "/assets/home/town.js?v=200e79a07e";
import { eyes, neighbour } from "/assets/home/neighbours.js?v=56d3b54cd8";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { abs, floor, max, min, round, sin, PI } = Math;

/** Waar je stilstaat, hoe laat het dan is, en wie er over de schutting kijkt. */
const STOPS = [
  { name: "vandaag", at: 0, clock: 581, who: "mei" },
  { name: "om-de-hoek", at: 812, clock: 660, who: "joost" },
  { name: "agenda", at: 1650, clock: 840, who: "noor" },
  { name: "nieuws", at: 2456, clock: 960, who: "henk" },
  { name: "afval", at: 4092, clock: 1140, who: "ayse" },
  { name: "delen", at: 3700, clock: 1214, who: "ella" },
  { name: "huis", at: FRONT_DOOR.x, clock: 1320, who: "win" },
];
// De maten van de wandeling, in schermhoogtes: de schutting zakt, dan steeds lopen en stilstaan,
// en aan het eind gaat de deur open en loop je naar binnen.
const SINK = [0.1, 0.72], WALK = [0, 0.66, 0.66, 0.66, 0.86, 0.6, 0.6], REST = 0.6, DOOR = 0.36, INSIDE = 0.82;
{
  let p = SINK[1];
  STOPS.forEach((s, i) => { s.from = p += WALK[i]; s.to = p += i === STOPS.length - 1 ? 0.34 : REST; });
}
const HOME = STOPS.at(-1), OPENS = [HOME.to - 0.08, HOME.to + DOOR], ENTERS = [HOME.to + DOOR * 0.6, HOME.to + DOOR + INSIDE];
/** Hoe lang de wandeling is, in schermhoogtes. */
export const LENGTH = ENTERS[1] + 0.06;
/** Hoe snel de schutting langs je heen gaat, vergeleken met de straat. */
const NEAR = 1.15;

/** Wie er bij het begin over de schutting kijkt: [buur, plek (deel van de breedte, vanaf het midden)]. */
const CAST = { wide: [["piet", -0.43], ["yas", -0.235], ["bep", 0.03], ["dwight", 0.235], ["sem", 0.425]], tall: [["yas", -0.3], ["bep", 0.03], ["dwight", 0.35]] };

/** Bouwt het podium op. [lines] geeft wat de buren zeggen, [door] de kleur van jouw voordeur, [still] of alles stilstaat. */
export function day({ root: section, next, lines, door, seen, still }) {
  const stage = $(".stage", section), hero = $(".hero", section), heroText = $(".hero-text", section), gossip = $(".gossip", section), said = $("span", gossip), aloud = $(".gossip-aloud", section);
  const hint = $(".scroll-hint", section), hours = $(".hours", section), clockNow = $(".clock-now", section), pin = $(".hour-pin", hours);
  const stops = STOPS.map((s) => { const el = $(`[data-stop="${s.name}"]`, section); return { ...s, el, say: $(".say", el), phone: $(".phone", el), anchor: $("[data-anchor]", el), hour: $(`[data-hour="${s.name}"]`, hours) }; });
  const v = { p: 0, cam: 0, walked: 0, faced: 1, rested: 0, enter: 0, open: 0, light: null };
  let street = new Brush($(".street", section)), near = new Brush($(".near", section));
  let W = 0, H = 0, k = 2, kn = 2, tall = false, heroFence = 0, walkFence = 0, focus = 0.5, planks = null, toldAt = 0, line = -1, teller = 1, turned = 0;
  // Het moment waarop alles getekend kan worden: dan komt de straat op, en de buren één voor één boven de schutting uit.
  let born = Infinity;

  // -------------------------------------------------------------- maten

  function layout() {
    section.classList.add("is-live");
    section.classList.toggle("is-still", still());
    section.style.height = still() ? "" : `${(LENGTH + 1) * 100}svh`;
    next.style.setProperty("--in", 1);
    for (const s of stops) (still() ? s.el : section).prepend(s.anchor);
    if (still()) for (const el of [hero, gossip, hint, hours, clockNow, ...stops.flatMap((s) => [s.say, s.phone])]) el?.removeAttribute("style");
    W = stage.clientWidth; H = still() ? innerHeight : stage.clientHeight;
    tall = W < 900 || W <= H;
    k = tall ? clamp(W / 322, 1.05, 2.1) : clamp(H / 428, 1.15, 2.7);
    kn = tall ? clamp(W / 292, 1.15, 2.3) : clamp(H / 404, 1.25, 2.7);
    stage.style.setProperty("--kn", kn.toFixed(3));
    stage.style.setProperty("--hero-h", `${H}px`);
    const style = getComputedStyle(hero), gutter = parseFloat(style.paddingLeft);
    heroFence = round(clamp(H - parseFloat(style.paddingTop) - heroText.offsetHeight - (tall ? 26 : 74), H * 0.3, H * 0.6));
    walkFence = round(tall ? clamp(H - max(...stops.map((s) => s.say.offsetHeight)) - 40 - 30, H * 0.42, H * 0.76) : H - clamp(H * 0.115, 74, 118));
    stage.style.setProperty("--hero-fence", `${heroFence}px`);
    stage.style.setProperty("--fence", `${walkFence}px`);
    const { say, phone } = stops[0], right = parseFloat(getComputedStyle(phone).right) + phone.offsetWidth;
    v.phoneHigh = phone.offsetHeight;
    v.phoneTop = max(tall ? 96 : 24, walkFence - v.phoneHigh * (tall ? 0.95 : 0.992));
    v.phoneLeft = W - right; v.phoneWide = phone.offsetWidth;
    focus = ((tall ? 0 : say.offsetLeft + say.offsetWidth) + (W - right)) / 2 / W;
    v.sayX = tall ? gutter + 0.15 * W : say.offsetLeft + 40;
    // Waar de klok op de planken staat bij elke halte. Op een telefoon staat hij stil en loopt de speld langs de stippen.
    v.marks = stops.map(({ hour }) => {
      const time = $("b", hour), x = hour.offsetLeft + hour.offsetWidth / 2;
      return { pin: x, x: tall ? gutter : hours.offsetLeft + time.offsetLeft + (time.offsetWidth - clockNow.offsetWidth) / 2, y: tall ? walkFence + 40 : hours.offsetTop + (hours.offsetHeight - clockNow.offsetHeight) / 2 };
    });
    const sharp = W * H > 2.2e6 ? 1.5 : 2;
    street.fit(W, H, sharp); near.fit(W, H, sharp);
    paintPlanks(H - min(heroFence, walkFence) + 8);
    // De ankers in het menu wijzen naar het moment waarop een halte er staat.
    const room = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    for (const s of stops) s.anchor.style.top = still() ? "" : `${(s.from + 0.12) * H + room}px`;
  }

  /** De planken als twee plaatjes, voor overdag en voor 's avonds: de straat schuift, de schutting hoeft niet opnieuw getekend. */
  function paintPlanks(high) {
    const plank = 44 * kn, dark = lightAt(-8, "winter").near, color = [11, 118, 112];
    const make = (paint) => fencePicture(plank * 12, high, plank, near.ratio, { color: paint });
    planks = { plank, wide: plank * 12, high, day: make(color), night: make(color.map((c, i) => c * dark.ambient[i] + dark.lift[i])) };
  }

  // -------------------------------------------------------------- waar we zijn

  /** Alles wat uit de scrollstand volgt: waar je staat, hoe laat het is en hoe hoog de schutting is. */
  function read(p) {
    let cam = 0, clock = STOPS[0].clock, step = 0;
    for (let i = 1; i < STOPS.length; i++) {
      const t = smooth(between(STOPS[i - 1].to, STOPS[i].from, p));
      cam = lerp(cam, STOPS[i].at, t); clock = lerp(clock, STOPS[i].clock, t); step += t;
    }
    const sink = smooth(between(SINK[0], SINK[1], p));
    Object.assign(v, { p, cam, clock, step, sink, open: smooth(between(OPENS[0], OPENS[1], p)), enter: between(ENTERS[0], ENTERS[1], p) });
    v.line = lerp(heroFence, walkFence, sink);
    v.ground = v.line - 50 * k;
    v.fence = v.line + smooth(between(0.02, 0.4, v.enter)) * (H - walkFence + 60 * kn);
  }

  // -------------------------------------------------------------- de straat achter de schutting

  function paintStreet(t, spare) {
    const at = dutchClock(v.clock), hour = v.clock / 60, { elevation, course } = sunAt(at), season = seasonOf(at), light = lightAt(elevation, season, door());
    v.light = light;
    // Bij het binnengaan is de deur het vaste punt: alles groeit eromheen, en hij schuift naar het midden.
    const zoom = v.enter > 0 ? Math.exp(smooth(v.enter) * Math.log((2.1 * W) / (FRONT_DOOR.w * k))) : 1;
    const ox = lerp(W * focus, W / 2, smooth(between(0, 0.55, v.enter))), oy = v.ground + (FRONT_DOOR.h / 2) * k * (zoom - 1);
    street.begin({ light, date: at, clock: v.clock, time: t, course, live: zoom > 1.02, spare });
    street.sky(oy, { k, course, elevation, date: at, sunFrom: tall ? 0.1 : 0.14, sunTo: tall ? 0.62 : 0.72, low: tall ? 60 : 120 });
    if (zoom < 3) paintBirds(street, { k, ground: v.ground, season, time: t, high: tall ? 1.2 : 1 });
    const { X, Y, kz } = paintTown(street, { cam: v.cam, k, zoom, middle: ox, ground: oy, hour, season, time: t, opened: (name, ...at) => { if (name === "homeTerrace") paintFrontDoor(...at); } });
    if (zoom > 5) return;
    paintCatGoingIn(X, Y, kz, t);
    paintNotices(X, Y, t);
  }

  /** De voordeur gaat open: licht op de stoep, en de hal die naar je toe komt. */
  function paintFrontDoor(X, Y, kz) {
    if (v.open <= 0) return;
    const { ctx } = street, { x, w, h } = FRONT_DOOR, left = X(x - w / 2), right = X(x + w / 2), top = Y(-h), foot = Y(-0.6), wide = right - left;
    ctx.fillStyle = `rgba(255,236,196,${0.36 * v.open})`;
    ctx.beginPath(); ctx.moveTo(left, foot); ctx.lineTo(right, foot); ctx.lineTo(right + wide * 0.8, Y(13)); ctx.lineTo(left - wide * 0.3, Y(13)); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(left, top, wide, foot - top); ctx.clip();
    street.draw("hallway", X(x), foot, 0.5 * kz, { then: () => {} });
    // Het licht van de hal is eerst warm. Ben je binnen, dan is het gewoon het papier van de pagina.
    ctx.fillStyle = `rgba(255,214,138,${0.34 * (1 - smooth(v.enter * 1.5))})`;
    ctx.fillRect(left, top, wide, foot - top);
    ctx.restore();
    // De deur zelf draait naar binnen, om zijn linkerkant.
    const edge = left + wide * lerp(1, 0.14, v.open), tip = (foot - top) * 0.05 * v.open;
    ctx.globalAlpha = 1 - smooth(between(0.3, 0.6, v.enter));
    ctx.fillStyle = v.light.named(v.open > 0.05 ? "door-" : "door");
    ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(edge, top + tip); ctx.lineTo(edge, foot - tip * 0.6); ctx.lineTo(left, foot); ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** De kat is van de schutting gesprongen, steekt over en glipt als eerste naar binnen. */
  function paintCatGoingIn(X, Y, kz, t) {
    const u = between(OPENS[0] + 0.02, ENTERS[0] + 0.3, v.p);
    if (u <= 0 || u >= 1) return;
    const x = lerp(FRONT_DOOR.x - 34, FRONT_DOOR.x + 6, u), y = lerp(34, -1.6, smooth(u * 1.15));
    street.draw("catWalk", X(x), Y(y), lerp(0.46, 0.34, u) * kz, { alpha: min(1, u * 9) * (1 - between(0.92, 1, u)), light: v.light.outside, animate: (pose) => pose.travel("catWalk", u * 190, t, 3) });
  }

  /** De bekendmakingen als speld boven de plek waar het gebeurt, met de afstand erbij. */
  function paintNotices(X, Y, t) {
    const s = stops[1], shown = min(between(s.from - 0.2, s.from + 0.06, v.p), 1 - between(s.to, s.to + 0.2, v.p));
    if (shown <= 0) return;
    const { ctx } = street, r = tall ? 10 : clamp(6.4 * k, 11, 15), size = tall ? 13 : clamp(7 * k, 13, 17);
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    NOTICES.forEach((n, i) => {
      const pop = still() ? 1 : spring(shown * 2.4 - i * 0.28, 6, 9);
      if (pop <= 0.01) return;
      ctx.font = `700 ${size}px Figtree, system-ui, sans-serif`;
      const first = tall ? 0 : ctx.measureText(`${n.what} `).width + 4, wide = first + ctx.measureText(n.far).width;
      ctx.save();
      ctx.translate(X(n.x), Y(n.y) + (still() ? 0 : 1.4 * k * sin(t * 1.7 + i * 1.3))); ctx.scale(pop, pop);
      ctx.fillStyle = "#FFFEFB";
      ctx.beginPath(); ctx.roundRect(-r * 1.4, -r * 3.3, r * 3.4 + wide, r * 2.7, r * 1.35); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 0.8); ctx.lineTo(0, 0); ctx.lineTo(r * 0.62, -r * 0.8); ctx.fill();
      ctx.fillStyle = "#1F1813";
      if (!tall) ctx.fillText(n.what, r * 1.15, -r * 1.9);
      ctx.fillStyle = "#0B7670"; ctx.fillText(n.far, r * 1.15 + first, -r * 1.9);
      ctx.translate(0, -r * 2.12);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.76, PI * 0.75, PI * 2.25); ctx.lineTo(0, r * 1.075); ctx.fill();
      ctx.fillStyle = "#FFFEFB"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 2 * PI); ctx.fill();
      ctx.restore();
    });
  }

  // -------------------------------------------------------------- vlak voor je: de buren, de schutting en de kat

  /** Hoe ver buur [i] al boven de schutting uit is. Eerst een kruin en twee ogen, dan pas de rest. */
  function rise(t, i) {
    if (still()) return 1;
    const u = t - born - 0.15 - [0.5, 0, 0.26, 0.14, 0.62][i];
    return u <= 0 ? 0 : 0.34 * smooth(min(1, u / 0.3)) + 0.66 * clamp(spring(max(0, u - 0.62) / 0.6, 6, 7));
  }

  function paintNear(t, dt) {
    v.near = v.light.near;
    near.begin({ light: v.near, date: new Date(), time: t, clear: near !== street });
    const { ctx } = near, top = v.fence, fronts = [], cast = tall ? CAST.tall : CAST.wide;
    // De buren van het begin. Wie niet praat, kijkt naar wie wel praat. Ga je lopen, dan duiken ze weg.
    const there = 1 - smooth(between(SINK[0] + 0.16, SINK[1] - 0.1, v.p)), fresh = line < 0 ? 9 : t - toldAt;
    v.heads = cast.map(([, x]) => W / 2 + x * W);
    if (there > 0) cast.forEach(([who], i) => {
      const x = v.heads[i], talks = i === teller && fresh < 1.7;
      const looks = still() || i === teller || fresh > 2.6 ? eyes(x, top - 60 * kn, kn, t, i + 1, still()) : [clamp((v.heads[teller] - x) / (120 * kn), -1, 1), -0.1];
      fronts.push(neighbour(near, who, x, top, kn, { t, seed: i + 1, light: v.near, up: smooth(there * 1.35 - (i % 3) * 0.12) * rise(t, i), looks, talks, pose: { brow: talks ? 0.6 : 0 } }));
    });
    // Bij elke halte een andere buur.
    stops.forEach((s, i) => {
      const up = smooth(between(s.from - 0.2, s.from - 0.03, v.p)) * (1 - smooth(between(s.to + 0.02, s.to + 0.2, v.p)));
      const talks = v.p > s.from - 0.04 && v.p < s.to && now(t, 5.5, 2.2, i) > 0.2;
      const x = v.sayX - (v.cam - s.at) * NEAR * k;
      fronts.push(neighbour(near, s.who, x, top, kn, { t, seed: i + 9, light: v.near, up, looks: eyes(x, top - 60 * kn, kn, t, i + 9, still()), talks }));
    });
    // De planken. 's Avonds valt het licht van de lantaarns erop.
    const { wide, high, plank } = planks, from = -((((v.cam * NEAR * k + plank * 0.5 - ((W / 2) % plank)) % wide) + wide) % wide);
    for (let x = from; x < W && top < H; x += wide) {
      ctx.drawImage(planks.day, x, top, wide, high);
      if (v.light.lamp > 0) { ctx.globalAlpha = v.light.lamp; ctx.drawImage(planks.night, x, top, wide, high); ctx.globalAlpha = 1; }
    }
    for (const front of fronts) front?.();
    paintCat(t, dt, top);
  }

  /** De kat loopt met je mee over de schutting. Sta je stil, dan gaat hij zitten, en daarna slapen. */
  function paintCat(t, dt, top) {
    const moved = (v.cam - (v.before ?? v.cam)) * k * NEAR, scale = 0.86 * kn;
    v.before = v.cam;
    if (abs(moved) > 0.2) { v.walked += moved; v.faced = moved > 0 ? 1 : -1; v.rested = 0; } else v.rested += dt;
    if (v.open > 0.1) return;
    // Op een telefoon staat de kat waar straks het scherm omhoog komt: dan gaat hij mee omhoog.
    const begin = (tall ? 0.86 : 0.84) * W, end = tall ? v.phoneLeft + v.phoneWide * 0.3 : focus * W, going = between(0.15, 0.9, v.sink), x = lerp(begin, end, smooth(going));
    const y = min(top, tall ? v.phoneY ?? H : H) + 1.5 * kn, jump = between(OPENS[0] - 0.1, OPENS[0] + 0.04, v.p);
    if (jump > 0) { near.draw("catWalk", x + 26 * kn * jump, y - 46 * kn * sin(PI * jump) + 20 * kn * jump, scale, { light: v.near, alpha: 1 - between(0.8, 1, jump), animate: (pose) => pose.travel("catWalk", 7, t, 3) }); return; }
    const strolls = going > 0 && going < 1 && !still();
    if (strolls || (v.rested < 0.4 && v.walked !== 0)) {
      const way = strolls ? begin - x : v.walked;
      near.draw("catWalk", x, y, scale * (strolls ? -1 : v.faced), { light: v.near, animate: (pose) => pose.travel("catWalk", (abs(way) / scale) * 1.1, t, 3) });
    } else near.draw(v.rested < 9 || still() ? "catSit" : "catSleep", x, y, scale * v.faced, { light: v.near, seed: 3 });
  }

  // -------------------------------------------------------------- tekst, telefoons en de tekstwolk

  // Wat onzichtbaar is, blijft bestaan: een schermlezer leest de hele dag gewoon achter elkaar.
  function place(el, x, y, opacity = 1, more = "") {
    el.style.opacity = opacity.toFixed(3);
    el.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
    if (opacity > 0.004) el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${more}`;
  }

  function placeText(t) {
    place(hero, 0, v.fence - heroFence, 1 - smooth(between(0.3, 0.78, v.sink)));
    place(hint, 0, 0, 1 - between(0.02, 0.12, v.p));
    v.phoneY = H;
    let here = null;
    for (const s of stops) {
      const along = -(v.cam - s.at) * NEAR * k, come = between(s.from - 0.13, s.from + 0.02, v.p), go = between(s.to, s.to + 0.12, v.p);
      if (tall) {
        // Op een telefoon staat de tekst op de planken en schuift hij mee met de schutting.
        const first = s === stops[0] ? smooth(between(0.72, 1, v.sink)) : 1;
        place(s.say, along, v.fence - walkFence, abs(along) < W ? first : 0);
      } else {
        const u = s.phone ? min(come, 1 - go) : min(come, 1 - between(0, 0.12, v.enter));
        place(s.say, along, 0, clamp(u * 3), ` scale(${max(0.01, spring(u, 5.2, 7)).toFixed(3)})`);
      }
      if (s.phone) {
        const up = smooth(between(s.from - 0.26, s.from + 0.02, v.p)) * (1 - smooth(between(s.to, s.to + 0.24, v.p))), y = lerp(H + 20, v.phoneTop, up);
        place(s.phone, 0, y, up > 0.002 ? 1 : 0, ` rotate(${((1 - up) * 5).toFixed(2)}deg)`);
        v.phoneY = min(v.phoneY, y);
      }
      if (v.p > s.from - 0.33) here = s;
      if (come > 0.7 && go < 0.3) seen(s.el.dataset.scene);
    }
    if (v.p < 0.5) seen("hero");
    if (hours) {
      const down = v.fence - walkFence, shown = smooth(between(0.8, 1, v.sink)), i = min(floor(v.step), stops.length - 2), share = v.step - i, a = v.marks[i], b = v.marks[i + 1];
      place(hours, 0, down, shown);
      place(clockNow, lerp(a.x, b.x, share), a.y + down, shown);
      if (tall) pin.style.transform = `translateX(${lerp(a.pin, b.pin, share).toFixed(1)}px)`;
      const minutes = round(v.clock);
      if (minutes !== v.told) { v.told = minutes; clockNow.textContent = `${String(floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`; }
      if (here !== v.here) { v.here = here; for (const s of stops) s.hour?.toggleAttribute("aria-current", s === here); }
    }
    // Het volgende stuk van de pagina komt binnen in beeld zodra je over de drempel bent.
    const inside = smooth(between(0.8, 1, v.enter));
    if (inside !== v.inside) { v.inside = inside; next.style.setProperty("--in", inside.toFixed(3)); next.toggleAttribute("data-waiting", inside < 0.5); }
    placeGossip(t);
  }

  /** De tekstwolk hangt aan het hoofd van wie er praat. */
  function placeGossip(t) {
    const x = v.heads[teller], wide = gossip.offsetWidth, flips = x + 26 * kn + wide > W - 14;
    gossip.classList.toggle("is-right", flips);
    const left = clamp(flips ? x - 22 * kn - wide : x + 22 * kn, 12, max(12, W - wide - 12));
    place(gossip, left, max(tall ? 76 : 92, v.fence - 92 * kn - gossip.offsetHeight), line < 0 ? 0 : 1 - smooth(between(SINK[0], SINK[0] + 0.2, v.p)), ` scale(${(still() ? 1 : spring((t - toldAt) / 0.5, 6, 8)).toFixed(3)})`);
  }

  /** De volgende roddel, van iemand anders. */
  function tell(t) {
    const all = lines(), cast = tall ? CAST.tall : CAST.wide;
    line = (line + 1) % all.length;
    teller = turned++ === 0 ? (tall ? 0 : 1) : (teller + 1 + floor(chance(turned * 7 + 2) * (cast.length - 1))) % cast.length;
    said.textContent = all[line];
    toldAt = t;
  }

  let clock = 0;
  /** Eén beeld op tijdstip [t]. Geeft terug of er nog plaatjes klaargezet moeten worden. */
  function frame(t, dt, spare = 6) {
    clock = t;
    if (line < 0 ? t > born + 1.5 : !still() && t - toldAt > 7 && v.p < 0.2 && turned < 24) tell(t);
    paintStreet(t, spare);
    paintNear(t, dt);
    placeText(t);
    const waiting = street.waiting || near.waiting;
    if (!waiting && born === Infinity) { born = spare === Infinity ? 0 : t; section.classList.add("is-ready"); }
    return waiting;
  }

  /** Beweging uit: de straat van elke halte als één stilstaand beeld achter de tekst. */
  function paintStills() {
    const keep = [street, near, W, H, k, kn, walkFence, heroFence, focus, planks, v.sayX, tall];
    read(0);
    tell(0);
    paintStreet(2.4, Infinity);
    paintNear(2.4, 0);
    placeGossip(9);
    for (const s of stops) {
      const canvas = $(".stop-pic", s.el) ?? s.el.appendChild(Object.assign(document.createElement("canvas"), { className: "stop-pic", ariaHidden: "true" }));
      W = canvas.clientWidth; H = canvas.clientHeight; tall = W < 900;
      street = near = new Brush(canvas);
      street.fit(W, H, 1.5);
      k = tall ? clamp(W / 322, 1.05, 2.1) : clamp(H / 428, 1.15, 2.7); kn = tall ? k * 1.1 : k;
      walkFence = heroFence = H - 34 * kn; focus = tall ? 0.5 : 0.56; v.sayX = tall ? -999 : -999;
      paintPlanks(40 * kn);
      read(s.from + 0.1);
      paintStreet(2.4 + s.from, Infinity);
      paintNear(2.4, 0);
    }
    [street, near, W, H, k, kn, walkFence, heroFence, focus, planks, v.sayX, tall] = keep;
  }

  // Alleen wie erom vraagt, hoort het ook via de schermlezer: anders praat de pagina er steeds doorheen.
  gossip.addEventListener("click", () => { tell(clock); aloud.textContent = said.textContent; if (still()) paintStills(); });
  /** Naar een halte, vanuit het menu, de klok op de schutting of het toetsenbord. */
  function goTo(name) {
    const s = stops.find((x) => x.name === name);
    if (still()) s.el.scrollIntoView();
    else scrollTo({ top: section.offsetTop + (s.from + 0.14) * H, behavior: "smooth" });
  }
  section.addEventListener("focusin", (e) => {
    const s = stops.find((x) => x.el.contains(e.target));
    if (s && !still() && (v.p < s.from - 0.1 || v.p > s.to + 0.1)) goTo(s.name);
  });
  return { layout, read, frame, paintStills, goTo, v, stops, get height() { return H; } };
}
