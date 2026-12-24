// De buren die over een schutting kijken: waar ze naar kijken en hoe ze op de rand leunen.
// Voor de wandeling (day.js) en voor de stukken daarna (scenes.js).

import { between, clamp, glance, lerp, now } from "/assets/street/street.js?v=13c1992b19";

const { sin } = Math;

/** Waar de muis is, op het scherm. Een vinger telt niet: die ligt op wat je leest. */
export const pointer = { x: 0, y: 0, at: -1e9 };
export function followPointer(moved) {
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() });
    moved();
  }, { passive: true });
}

/** Waar iemand naar kijkt met zijn ogen op ([x], [y]): naar jouw muis als die beweegt, en anders om zich heen. */
export function eyes(x, y, scale, t, seed, still = false) {
  const free = [glance(t, seed) * 0.9, -0.15 + 0.2 * sin(t * 0.4 + seed)], share = still ? 0 : 1 - between(2.5, 4, (performance.now() - pointer.at) / 1000);
  return share <= 0 ? free : [lerp(free[0], clamp((pointer.x - x) / (190 * scale), -1, 1), share), lerp(free[1], clamp((pointer.y - y) / (150 * scale), -1, 1), share)];
}

/** Hetzelfde voor iemand op een los canvas, dat meescrolt met de pagina. */
export function look(canvas, x, y, scale, t, seed, still) {
  if (still || performance.now() - pointer.at > 4000) return eyes(x, y, scale, t, seed, still);
  const box = canvas.getBoundingClientRect();
  return eyes(x + box.left, y + box.top, scale, t, seed);
}

/** De kleur van de schutting in dit licht. */
export const paintOf = (light) => [11, 118, 112].map((c, i) => Math.round(c * light.ambient[i] + light.lift[i]));

/**
 * Tekent een buur tot aan de rand op [y]. Geeft terug wat ervoor hoort: handen en armen op de rand.
 * [up] is hoe ver iemand boven de rand uit is (0 is weggedoken), [nods] hoe ver de kin zakt bij het knikken. De armen blijven altijd op de rand.
 */
export function neighbour(brush, who, x, y, scale, { t, seed, light, up = 1, looks, nods = 0, talks = false, pose: more }) {
  if (up <= 0.01 || x < -90 * scale || x > brush.width + 90 * scale) return null;
  const [ex, ey] = looks;
  const animate = (pose) => pose.common(t, seed).look(ex * 0.75, ey * 0.6 + nods * 0.5)
    .set({ gazeX: ex, gazeY: ey, duck: 1 - up, tilt: 0.3 * sin(t * 0.8 + seed * 2), talk: talks ? 0.5 + 0.5 * sin(t * 7.4 + seed) : 0, wave: now(t, 8, 2.8, seed) * sin(t * 4.4), ...more });
  brush.draw(`back_${who}`, x, y, 1.02 * scale, { light, animate });
  return () => brush.draw(`front_${who}`, x, y, 1.02 * scale, { light, animate });
}
