// Eén dag in de straat: het podium bovenaan de homepage.
//
// Je staat achter je schutting, met de buren naast je. Scrollen laat de schutting zakken
// en dan loop je de straat door, van ochtend tot avond. Bij elke halte staat iets dat de
// app doet, met een buur die het vertelt en de telefoon ernaast. Aan het eind gaat de
// voordeur open en loop je naar binnen, het volgende stuk van de pagina in.
//
// Niemand duikt op of weg: elke buur staat er al, met zijn kaartje en zijn telefoon, en jij
// loopt erlangs. Waar je ook stopt met scrollen, iedereen staat er helemaal.
//
// Alles hangt aan de scrollstand, niets neemt het scrollen over. De straat staat op het
// ene canvas, de schutting met de buren op het andere: daartussen zit de telefoon.

import { Brush, between, chance, clamp, dutchClock, fencePicture, layFence, lerp, lightAt, now, seasonOf, smooth, spring, sunAt } from "/assets/street/street.js?v=13c1992b19";
import { FRONT_DOOR, NOTICES, paintTown, S } from "/assets/home/town.js?v=0e2ad54d83";
import { eyes, neighbour } from "/assets/home/neighbours.js?v=c433e3b55d";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { abs, floor, max, min, round, sin, PI } = Math;

/**
 * Waar je stilstaat, hoe laat het dan is, en wie er over de schutting kijkt. De zon heeft bij elke halte zijn eigen open stuk
 * lucht: [zoveel naast het midden, zo laag als hij kan staan], eerst voor een breed scherm en dan voor een telefoon. Hij komt dus
 * nooit achter een kaartje of een tekstwolk, en als hij laag staat zakt hij achter een dak. [hair] is hoe hoog die buur boven de
 * rand uitkomt: op een breed scherm hangt het kaartje daar net boven.
 */
const STOPS = [
  { name: "vandaag", at: 0, clock: 581, who: "mei", hair: 96, sun: [[-13, 175], [-10, 92]] },
  { name: "om-de-hoek", at: 812, clock: 660, who: "joost", hair: 102, sun: [[-102, 200], [0, 250]] },
  { name: "agenda", at: 1650, clock: 840, who: "noor", hair: 78, sun: [[34, 185], [10, 60]] },
  { name: "nieuws", at: 2456, clock: 960, who: "henk", hair: 95, sun: [[46, 190], [-4, 168]] },
  { name: "afval", at: 3222, clock: 1140, who: "ayse", hair: 102, sun: [[-40, 190], [0, 150]] },
  { name: "delen", at: 3988, clock: 1214, who: "ella", hair: 98, sun: [[20, 150], [10, 90]] },
  { name: "huis", at: FRONT_DOOR.x, clock: 1320, who: "win", hair: 104, sun: [[-20, 175], [0, 60]] },
];
/** Waar je begint. De schutting staat dan nog hoog en er is minder lucht: op een breed scherm hangt de zon er lager. */
const START = { at: -800, sun: [[-13, 112], [-10, 92]] };
/** Hoe ver de punt van een kaartje eronderuit steekt, en hoe diep een buur zakt als hij helemaal wegduikt (in maten van de buur). */
const TAIL = 28, DUCK = 110;
// De maten van de wandeling, in schermhoogtes: de schutting zakt en je begint te lopen, dan steeds stilstaan en lopen,
// en aan het eind gaat de deur open en loop je naar binnen.
const SINK = [0.08, 0.6], LEAVES = 0.22, WALK = 0.66, REST = 0.6, DOOR = 0.36, INSIDE = 0.82;
{
  let p = LEAVES;
  STOPS.forEach((s, i) => { s.from = p += WALK; s.to = p += i === STOPS.length - 1 ? 0.34 : REST; });
}
const HOME = STOPS.at(-1), OPENS = [HOME.to - 0.08, HOME.to + DOOR], ENTERS = [HOME.to + DOOR * 0.6, HOME.to + DOOR + INSIDE];
/** Hoe lang de wandeling is, in schermhoogtes. */
export const LENGTH = ENTERS[1] + 0.06;
/** Hoe snel de schutting langs je heen gaat, vergeleken met de straat, en hoe ver de haltes minstens uit elkaar staan. */
const NEAR = 1.15, APART = min(...STOPS.map((s, i) => s.at - (STOPS[i - 1] ?? START).at));

/**
 * Wie er bij het begin over de schutting kijkt: [buur, plek (deel van de breedte, vanaf het midden)].
 * Eén gesprek: Bep vertelt het aan Dwight, en op een breed scherm luistert Yas mee.
 */
const CAST = { wide: [["yas", -0.27], ["dwight", 0.1], ["bep", 0.243]], tall: [["dwight", -0.215], ["bep", 0.215]] };

/** Bouwt het podium op. [lines] is wat de buren zeggen, [door] de kleur van jouw voordeur, [still] of alles stilstaat. */
export function day({ root: section, next, lines, door, seen, still }) {
  const stage = $(".stage", section), hero = $(".hero", section), heroText = $(".hero-text", section), gossip = $(".gossip", section), said = $("span", gossip), aloud = $(".gossip-aloud", section);
  const hint = $(".scroll-hint", section), hours = $(".hours", section), glide = $(".hour-glide", hours), pin = $(".hour-pin", hours);
  const stops = STOPS.map((s) => { const el = $(`[data-stop="${s.name}"]`, section); return { ...s, el, say: $(".say", el), when: $(".say-when", el), phone: $(".phone", el), anchor: $("[data-anchor]", el), hour: $(`[data-hour="${s.name}"]`, hours) }; });
  // Het vlakje dat onder de woorden door glijdt, met dezelfde woorden in de kleur die daarop hoort.
  glide.append(...stops.map(({ hour }) => Object.assign(document.createElement("b"), { textContent: hour.textContent })));
  const v = { p: 0, cam: 0, enter: 0, open: 0, light: null, rolls: Infinity };
  let street = new Brush($(".street", section)), near = new Brush($(".near", section));
  let W = 0, H = 0, k = 2, kn = 2, tall = false, heroFence = 0, walkFence = 0, focus = 0.5, homeFocus = 0.5, pace = NEAR, planks = null, toldAt = 0, line = -1, teller = 1, turned = 0;
  // Het moment waarop alles getekend kan worden: dan komt de straat op, met de buren erbij.
  let born = Infinity;
  const fades = document.createElement("canvas");
  // Welke spelden er hangen, en sinds wanneer.
  const pins = NOTICES.map(() => ({ on: false, at: -9 }));

  // -------------------------------------------------------------- maten

  function layout() {
    section.classList.add("is-live");
    section.classList.toggle("is-still", still());
    section.style.height = still() ? "" : `${(LENGTH + 1) * 100}svh`;
    next.style.setProperty("--in", 1);
    for (const s of stops) (still() ? s.el : section).prepend(s.anchor);
    if (still()) for (const el of [hero, gossip, hint, hours, ...stops.flatMap((s) => [s.say, s.phone])]) el?.removeAttribute("style");
    W = stage.clientWidth; H = still() ? innerHeight : stage.clientHeight;
    tall = W < 900 || W <= H;
    k = tall ? clamp(W / 322, 1.05, 2.1) : clamp(H / 428, 1.15, 2.7);
    kn = tall ? clamp(W / 292, 1.15, 2.3) : clamp(H / 404, 1.25, 2.7);
    stage.style.setProperty("--hero-h", `${H}px`);
    const style = getComputedStyle(hero), gutter = parseFloat(style.paddingLeft);
    heroFence = round(clamp(H - parseFloat(style.paddingTop) - heroText.offsetHeight - (tall ? 26 : 74), H * 0.3, H * 0.6));
    walkFence = round(tall ? clamp(H - max(...stops.map((s) => s.say.offsetHeight)) - 40 - 30, H * 0.42, H * 0.76) : H - clamp(H * 0.115, 74, 118));
    stage.style.setProperty("--hero-fence", `${heroFence}px`);
    stage.style.setProperty("--fence", `${walkFence}px`);
    const { say, phone } = stops[0], right = parseFloat(getComputedStyle(phone).right) + phone.offsetWidth;
    v.phoneTop = max(tall ? 96 : 24, walkFence - phone.offsetHeight * (tall ? 0.95 : 0.992));
    // Waar je naar kijkt staat midden in de ruimte naast de telefoon. Bij jouw huis is er geen telefoon.
    v.free = [tall ? 0 : say.offsetLeft + say.offsetWidth, W - right];
    // De maan loopt zijn echte baan, maar blijft in het open stuk lucht: nooit achter het kaartje of de telefoon.
    v.moon = tall ? [0.08, 0.33] : [v.free[0] + 44 * k, v.free[1] - 44 * k].map((x) => x / W);
    // Is dat stuk smal, dan hangt de zon wat hoger: ernaast is geen plek, daar hangen de spelden al.
    v.tight = !tall && v.free[1] - v.free[0] < 420;
    focus = (v.free[0] + v.free[1]) / 2 / W;
    homeFocus = tall ? 0.5 : max(focus, 0.58);
    v.sayX = tall ? gutter + 0.15 * W : say.offsetLeft + 40;
    // De volgende buur staat net buiten beeld zolang je hier stilstaat. Op een breed en laag scherm gaat de schutting daarvoor wat sneller.
    pace = max(NEAR, (W - v.sayX + 95 * kn) / (APART * k));
    // Waar elke halte op de planken staat: op een breed scherm als woord, op een telefoon als stip waar de speld langs loopt.
    for (const { when } of stops) when.style.opacity = "";
    v.marks = stops.map(({ hour }) => ({ from: hour.offsetLeft, to: hours.offsetWidth - hour.offsetLeft - hour.offsetWidth, pin: hour.offsetLeft + hour.offsetWidth / 2 }));
    // Is er boven zijn hoofd geen plek voor het kaartje, dan leunt die buur wat dieper.
    for (const s of stops) {
      const lift = s.hair * kn + TAIL, room = walkFence - s.say.offsetHeight - 16;
      s.deep = tall ? 0 : clamp((lift - room) / (DUCK * kn));
      s.say.style.setProperty("--lift", `${round(min(lift, room))}px`);
    }
    const sharp = W * H > 2.2e6 ? 1.5 : 2;
    street.fit(W, H, sharp); near.fit(W, H, sharp);
    paintPlanks(H - min(heroFence, walkFence) + 8);
    // De ankers in het menu wijzen naar het moment waarop een halte er staat.
    const room = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    v.top = tall ? -Infinity : room;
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
    let cam = START.at, clock = STOPS[0].clock, step = -1, [aside, low] = START.sun[+tall];
    STOPS.forEach((s, i) => {
      const t = smooth(between(STOPS[i - 1]?.to ?? LEAVES, s.from, p));
      cam = lerp(cam, s.at, t); clock = lerp(clock, s.clock, t); step += t;
      aside = lerp(aside, s.sun[+tall][0], t); low = lerp(low, s.sun[+tall][1] + (v.tight ? 36 : 0), t);
    });
    const sink = smooth(between(SINK[0], SINK[1], p));
    Object.assign(v, { p, cam, clock, step: max(0, step), sink, aside, gone: (cam - START.at) * pace * k, open: smooth(between(OPENS[0], OPENS[1], p)), enter: between(ENTERS[0], ENTERS[1], p) });
    v.line = lerp(heroFence, walkFence, sink);
    v.ground = v.line - 50 * k;
    // Op een klein scherm is er minder lucht: dan blijft de zon er nog net helemaal in. Op een laag en breed scherm hangt hij onder de balk (v.top).
    v.low = tall ? min(low, v.ground / k - 63) : low;
    // Ga je naar binnen, dan zakt de schutting uit beeld, met wie erachter staat.
    v.fence = v.line + smooth(between(0.02, 0.4, v.enter)) * (H - walkFence + 120 * kn);
  }

  // -------------------------------------------------------------- de straat achter de schutting

  function paintStreet(t, spare) {
    const at = dutchClock(v.clock), hour = v.clock / 60, { elevation } = sunAt(at), season = seasonOf(at), light = lightAt(elevation, season, door());
    v.light = light;
    // Bij het binnengaan is de deur het vaste punt: alles groeit eromheen, en hij schuift naar het midden.
    const zoom = v.enter > 0 ? Math.exp(smooth(v.enter) * Math.log((2.1 * W) / (FRONT_DOOR.w * k))) : 1;
    const looks = lerp(focus, homeFocus, smooth(between(stops.at(-2).to, HOME.from, v.p)));
    const ox = lerp(W * looks, W / 2, smooth(between(0, 0.55, v.enter))), oy = v.ground + (FRONT_DOOR.h / 2) * k * (zoom - 1);
    street.begin({ light, date: at, clock: v.clock, time: t, live: zoom > 1.02, spare });
    const sun = ox + v.aside * k, room = (v.tight ? 31 : 40) * k;
    // Staat alles stil op een telefoon, dan is er naast het toestel alleen een smalle strook lucht. Daar past de maan in, onder het kaartje. De zon en de spelden niet.
    const strip = v.strip && { elevation: elevation > -5 ? -3 : elevation, sunFrom: 0.08, sunTo: 0.08, full: Infinity, moonLow: (oy - v.strip) / k };
    street.sky(oy, { k, x: tall ? sun : clamp(sun, v.free[0] + room, v.free[1] - room), low: v.low, elevation, date: at, sunFrom: v.moon[0], sunTo: v.moon[1], moonLow: 236, top: v.top, ...strip });
    const { X, Y } = paintTown(street, { cam: v.cam, k, zoom, middle: ox, ground: oy, hour, season, time: t, bins: still() ? 99 : t - v.rolls, opened: (name, ...at) => { if (name === "homeTerrace") paintFrontDoor(...at); } });
    if (zoom < 5 && !v.strip) paintNotices(X, Y, t);
  }

  /** De voordeur gaat open: licht op de stoep, en de hal die naar je toe komt. */
  function paintFrontDoor(X, Y, kz) {
    if (v.open <= 0) return;
    const { ctx } = street, { x, w, h } = FRONT_DOOR, left = X(x - w / 2), right = X(x + w / 2), top = Y(-h), foot = Y(-0.6), wide = right - left;
    ctx.fillStyle = `rgba(255,236,196,${0.36 * v.open})`;
    ctx.beginPath(); ctx.moveTo(left, foot); ctx.lineTo(right, foot); ctx.lineTo(right + wide * 0.8, Y(13)); ctx.lineTo(left - wide * 0.3, Y(13)); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(left, top, wide, foot - top); ctx.clip();
    street.draw("hallway", X(x), foot, S * kz, { then: () => {} });
    // Het licht van de hal is eerst warm. Ben je binnen, dan is het gewoon het papier van de pagina.
    ctx.fillStyle = `rgba(255,214,138,${0.34 * (1 - smooth(v.enter * 1.5))})`;
    ctx.fillRect(left, top, wide, foot - top);
    // De kapstok en de lijst wijken voor de tekst: die komt op een rustige muur te staan.
    ctx.fillStyle = `rgba(248,243,235,${smooth(between(0.68, 0.9, v.enter))})`;
    ctx.fillRect(left, top, wide, foot - top);
    ctx.restore();
    // De deur zelf draait naar binnen, om zijn linkerkant.
    const edge = left + wide * lerp(1, 0.14, v.open), tip = (foot - top) * 0.05 * v.open;
    ctx.globalAlpha = 1 - smooth(between(0.3, 0.6, v.enter));
    ctx.fillStyle = v.light.named(v.open > 0.05 ? "door-" : "door");
    ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(edge, top + tip); ctx.lineTo(edge, foot - tip * 0.6); ctx.lineTo(left, foot); ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** De bekendmakingen als speld boven de plek waar het gebeurt, met de afstand erbij. */
  function paintNotices(X, Y, t) {
    // Ben je er bijna, dan springen ze na elkaar op. Daarna hangen ze er, tot je ver weg bent.
    const s = stops[1], away = abs(v.cam - s.at) * k;
    if (away > W * 1.1) { for (const pin of pins) Object.assign(pin, { on: false, at: -9 }); return; }
    if (!pins[0].on && away > W * 0.18) return;
    const { ctx } = street, r = tall ? 10 : clamp(6.4 * k, 11, 15), size = tall ? 13 : clamp(7 * k, 13, 17), [free, end] = v.free, brief = end - free < 420;
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    NOTICES.forEach((n, i) => {
      // Op een telefoon is er links van het toestel plek voor één speld tegelijk.
      const pin = pins[i], on = !tall || (X(n.x) > W * 0.09 && X(n.x) < W * 0.35);
      if (on !== pin.on) Object.assign(pin, { on, at: t + (on ? i * 0.14 : 0) });
      const u = (t - pin.at) / (on ? 0.5 : 0.16), pop = still() ? +on : on ? spring(u, 7, 7) : 1 - smooth(clamp(u));
      if (pop <= 0.01) return;
      ctx.font = `700 ${size}px Figtree, system-ui, sans-serif`;
      // De tekst staat rechts van de speld, of links als daar de telefoon staat. Steekt hij bij de halte onder het kaartje
      // of de telefoon, dan schuift hij op. Is er weinig plek, dan staat er alleen hoe ver het is.
      const first = brief ? 0 : ctx.measureText(`${n.what} `).width + 4, wide = first + ctx.measureText(n.far).width, side = n.left ? -(wide + r * 0.6) : 0;
      const from = W * focus + (n.x - s.at) * k + side - r * 1.4, shift = tall ? 0 : max(0, free + 12 - from) - max(0, from + r * 3.4 + wide + 12 - end) + (v.tight ? 10 : 0);
      ctx.save();
      // Op een telefoon hangt hij voor het huis: de lucht erboven is voor de zon.
      ctx.translate(X(n.x) + shift, Y(tall ? max(n.y, -150) : n.y) + (still() ? 0 : 1.4 * k * sin(t * 1.7 + i * 1.3))); ctx.scale(pop, pop);
      ctx.fillStyle = "#FFFEFB";
      ctx.beginPath(); ctx.roundRect(side - r * 1.4, -r * 3.3, r * 3.4 + wide, r * 2.7, r * 1.35); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 0.8); ctx.lineTo(0, 0); ctx.lineTo(r * 0.62, -r * 0.8); ctx.fill();
      ctx.translate(side, 0);
      ctx.fillStyle = "#1F1813";
      if (!brief) ctx.fillText(n.what, r * 1.15, -r * 1.9);
      ctx.fillStyle = "#0B7670"; ctx.fillText(n.far, r * 1.15 + first, -r * 1.9);
      ctx.translate(0, -r * 2.12);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.76, PI * 0.75, PI * 2.25); ctx.lineTo(0, r * 1.075); ctx.fill();
      ctx.fillStyle = "#FFFEFB"; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, 2 * PI); ctx.fill();
      ctx.restore();
    });
  }

  // -------------------------------------------------------------- vlak voor je: de buren en de schutting

  /** Waar iemand op plek [x] naar kijkt. Kom je eraan of loop je weg, dan kijkt hij naar jou: [away] is hoe ver je nog bent. */
  function sees(x, top, t, seed, away) {
    const [ex, ey] = eyes(x, top - 60 * kn, kn, t, seed, still()), you = smooth(between(0.03 * W, 0.2 * W, abs(away)));
    return [lerp(ex, clamp((W / 2 - x) / (0.4 * W), -0.9, 0.9), you), lerp(ey, 0, you)];
  }

  function paintNear(t) {
    v.near = v.light.near;
    near.begin({ light: v.near, date: new Date(), time: t, clear: near !== street });
    const { ctx } = near, top = v.fence, fronts = [], cast = tall ? CAST.tall : CAST.wide;
    // De buren van het begin. Wie niet praat, kijkt naar wie wel praat. Ga je lopen, dan blijven zij staan.
    const fresh = line < 0 ? 9 : t - toldAt;
    v.heads = cast.map(([, x]) => W / 2 + x * W - v.gone);
    cast.forEach(([who], i) => {
      const x = v.heads[i], talks = i === teller && fresh < 1.7;
      // Wie vertelt kijkt naar de buur ernaast, de rest kijkt naar wie vertelt en knikt als het verhaal uit is.
      const to = v.heads[i === teller ? nextTo(teller, cast) : teller], busy = !still() && fresh < 3.6;
      const looks = busy ? [clamp((to - x) / (120 * kn), -0.9, 0.9), -0.06] : sees(x, top, t, i + 1, v.gone);
      const nods = i !== teller && fresh > 1.9 && fresh < 3.1 ? abs(sin(((fresh - 1.9) / 0.6) * PI)) : 0, brow = talks ? 0.5 : i !== teller && busy ? 0.5 * smooth(between(0.6, 1.2, fresh)) * (1 - between(3, 3.6, fresh)) : 0;
      fronts.push(neighbour(near, who, x, top, kn, { t, seed: i + 1, light: v.near, looks, nods, talks, pose: { brow } }));
    });
    // Bij elke halte een andere buur. Staat alles stil, dan staan daar alleen de tekst en de telefoon.
    if (!still()) stops.forEach((s, i) => {
      const talks = v.p > s.from - 0.04 && v.p < s.to && now(t, 5.5, 2.2, i) > 0.2, away = along(s), x = v.sayX + away;
      fronts.push(neighbour(near, s.who, x, top, kn, { t, seed: i + 9, light: v.near, up: 1 - s.deep, looks: sees(x, top, t, i + 9, away), talks }));
    });
    paintBoards(ctx, top);
    for (const front of fronts) front?.();
    // Bij het openen komen de buren tegelijk met de straat in beeld. De planken staan er dan al.
    const shown = still() ? 1 : smooth(between(0, 0.7, t - born));
    if (shown >= 1) return;
    Object.assign(fades, { width: near.canvas.width, height: near.canvas.height }).getContext("2d").drawImage(near.canvas, 0, 0);
    ctx.clearRect(0, 0, W, H);
    paintBoards(ctx, top);
    ctx.globalAlpha = shown; ctx.drawImage(fades, 0, 0, W, H); ctx.globalAlpha = 1;
  }

  /** De planken. 's Avonds valt het licht van de lantaarns erop. */
  function paintBoards(ctx, top) {
    if (top >= H) return;
    const { wide, high, plank } = planks, from = -((((v.cam * pace * k + plank * 0.5 - ((W / 2) % plank)) % wide) + wide) % wide);
    layFence(ctx, planks.day, { from, top, wide, high, width: W });
    if (v.light.lamp <= 0) return;
    ctx.globalAlpha = v.light.lamp; layFence(ctx, planks.night, { from, top, wide, high, width: W }); ctx.globalAlpha = 1;
  }

  /** Naast wie iemand staat: tegen die buur praat hij. */
  const nextTo = (i, cast) => cast.map(([, x], j) => [abs(x - cast[i][1]), j]).sort((a, b) => a[0] - b[0])[1][1];

  // -------------------------------------------------------------- tekst, telefoons en de tekstwolk

  /** Hoe ver halte [s] nog van je af is: zijn buur, zijn kaartje en zijn telefoon staan aan dezelfde schutting. */
  const along = (s) => (s.at - v.cam) * pace * k;

  // Wat onzichtbaar is, blijft bestaan: een schermlezer leest de hele dag gewoon achter elkaar.
  function place(el, x, y, opacity = 1, more = "") {
    el.style.opacity = opacity.toFixed(3);
    el.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
    if (opacity > 0.004) el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${more}`;
  }

  function placeText(t) {
    place(hero, -v.gone, v.fence - heroFence, 1 - smooth(between(0.3, 0.78, v.sink)));
    place(hint, 0, 0, 1 - between(0.02, 0.12, v.p));
    const down = v.fence - walkFence;
    let here = null;
    for (const s of stops) {
      const x = along(s), shown = abs(x) < W * 1.2 ? 1 : 0;
      place(s.say, x, down, s.phone ? shown : shown * (1 - between(0, 0.12, v.enter)));
      if (s.phone) place(s.phone, x, v.phoneTop + down, shown);
      // Op een telefoon staat het woord naast de stippen alleen als het er stilstaat: het schuift er niet onderdoor.
      if (tall) s.when.style.opacity = (1 - smooth(between(2, 14, abs(x)))).toFixed(2);
      if (v.p > s.from - 0.33) here = s;
      if (v.p > s.from - 0.03 && v.p < s.to + 0.04) seen(s.el.dataset.scene);
    }
    // Ben je er bijna, dan gaat de buurvrouw met de laatste bak op pad. Kom je later terug, dan doet ze dat nog eens.
    const waste = stops[4], near = v.p > waste.from - 0.1 && v.p < waste.to + 0.3;
    if (!near) v.rolls = Infinity; else if (v.rolls === Infinity) v.rolls = t;
    if (v.p < 0.5) seen("hero");
    if (hours) {
      const shown = smooth(between(0.8, 1, v.sink)), i = min(floor(v.step), stops.length - 2), share = v.step - i, a = v.marks[i], b = v.marks[i + 1];
      place(hours, 0, down, shown);
      if (tall) pin.style.transform = `translateX(${lerp(a.pin, b.pin, share).toFixed(1)}px)`;
      else glide.style.clipPath = `inset(0 ${lerp(a.to, b.to, share).toFixed(1)}px 0 ${lerp(a.from, b.from, share).toFixed(1)}px round 13px)`;
      if (here !== v.here) { v.here = here; for (const s of stops) s.hour?.toggleAttribute("aria-current", s === here); }
    }
    // Het volgende stuk van de pagina komt binnen in beeld zodra je over de drempel bent.
    const inside = smooth(between(0.8, 1, v.enter));
    if (inside !== v.inside) { v.inside = inside; next.style.setProperty("--in", inside.toFixed(3)); next.toggleAttribute("data-waiting", inside < 0.5); }
    placeGossip(t);
  }

  /** De tekstwolk hangt rechts aan het hoofd van wie er praat: links staat de zon. Past hij niet, dan schuift hij op en wijst de punt nog steeds naar die buur. */
  function placeGossip(t) {
    const x = v.heads[teller] + 22 * kn, wide = gossip.offsetWidth, left = clamp(x, 12, max(12, W - wide - 12));
    gossip.style.setProperty("--tail", `${clamp(x - left + 14, 14, wide - 44).toFixed(1)}px`);
    place(gossip, left, max(tall ? 76 : 92, v.fence - 114 * kn - gossip.offsetHeight), line < 0 ? 0 : 1 - smooth(between(SINK[0], SINK[0] + 0.2, v.p)), ` scale(${(still() ? 1 : spring((t - toldAt) / 0.5, 6, 8)).toFixed(3)})`);
  }

  /** De volgende roddel, van iemand anders. */
  function tell(t) {
    const cast = tall ? CAST.tall : CAST.wide;
    line = (line + 1) % lines.length;
    teller = turned++ === 0 ? cast.length - 1 : (teller + 1 + floor(chance(turned * 7 + 2) * (cast.length - 1))) % cast.length;
    said.textContent = lines[line];
    toldAt = t;
  }

  let clock = 0;
  /** Eén beeld op tijdstip [t]. Geeft terug of er nog plaatjes klaargezet moeten worden. */
  function frame(t, spare = 6) {
    clock = t;
    if (line < 0 ? t > born + 0.9 : !still() && t - toldAt > 7 && v.p < 0.2 && turned < 24) tell(t);
    paintStreet(t, spare);
    paintNear(t);
    placeText(t);
    const waiting = street.waiting || near.waiting;
    if (!waiting && born === Infinity) { born = spare === Infinity ? 0 : t; section.classList.add("is-ready"); }
    return waiting;
  }

  /** Beweging uit: de straat van elke halte als één stilstaand beeld achter de tekst. */
  function paintStills() {
    const keep = [street, near, W, H, k, kn, walkFence, heroFence, focus, homeFocus, planks, v.sayX, v.free, tall];
    read(0);
    tell(0);
    paintStreet(2.4, Infinity);
    paintNear(2.4);
    placeGossip(9);
    for (const s of stops) {
      const canvas = $(".stop-pic", s.el) ?? s.el.appendChild(Object.assign(document.createElement("canvas"), { className: "stop-pic", ariaHidden: "true" }));
      W = canvas.clientWidth; H = canvas.clientHeight; tall = W < 900;
      street = near = new Brush(canvas);
      street.fit(W, H, 1.5);
      k = tall ? clamp(W / 322, 1.05, 2.1) : clamp(H / 428, 1.15, 2.7); kn = tall ? k * 1.1 : k;
      walkFence = heroFence = H - 34 * kn; focus = homeFocus = tall ? 0.5 : 0.56; v.sayX = -999; v.free = [0, W];
      v.strip = tall ? s.say.offsetTop + s.say.offsetHeight + 30 * k : 0;
      paintPlanks(40 * kn);
      read(s.from + 0.1);
      paintStreet(2.4 + s.from, Infinity);
      paintNear(2.4);
    }
    v.strip = 0;
    [street, near, W, H, k, kn, walkFence, heroFence, focus, homeFocus, planks, v.sayX, v.free, tall] = keep;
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
