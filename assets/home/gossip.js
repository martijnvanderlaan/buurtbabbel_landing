// Wat de buren aan het begin zeggen. Om de beurt vertelt er een iets, en de rest kijkt en knikt. Wat hij zegt staat in de tekstwolk.

import { between, chance, clamp, smooth, spring } from "/assets/street/street.js?v=13c1992b19";

const { abs, floor, max, min, sin, PI } = Math;

/** Het gesprek. [lines] is wat er te vertellen is, [told] hoort het als iemand op de tekstwolk tikt. */
export function gossip({ section, lines, still, told }) {
  const cloud = section.querySelector(".gossip"), said = cloud.querySelector("span"), aloud = section.querySelector(".gossip-aloud");
  let cast = [], line = -1, teller = 0, turns = 0, since = 0, clock = 0, size = null;

  /** Naast wie iemand staat: tegen die buur praat hij. */
  const nextTo = (i) => cast.map(([, x], j) => [abs(x - cast[i][1]), j]).sort((a, b) => a[0] - b[0])[1][1];

  /** De volgende roddel, van iemand anders. */
  function tell(t) {
    line = (line + 1) % lines.length;
    teller = turns++ === 0 ? cast.length - 1 : (teller + 1 + floor(chance(turns * 7 + 2) * (cast.length - 1))) % cast.length;
    said.textContent = lines[line];
    since = t; size = null;
  }

  // Alleen wie erom vraagt, hoort het ook via de schermlezer: anders praat de pagina er steeds doorheen.
  cloud.addEventListener("click", () => { tell(clock); aloud.textContent = said.textContent; told(); });

  return {
    tell,
    get quiet() { return line < 0; },
    /** Na zeven tellen is het tijd voor iets nieuws. Kijkt iemand heel lang niet weg, dan zijn ze een keer uitgepraat. */
    due: (t) => t - since > 7 && turns < 24,
    /** Wie er staan, en dat de tekstwolk opnieuw gemeten moet worden. */
    join(people) { cast = people; teller = min(teller, cast.length - 1); size = null; },

    /** Wat buur [i] doet terwijl er verteld wordt. [heads] is waar iedereen staat. Zonder [looks] kijkt hij waar hij wil. */
    act(i, t, heads, scale) {
      const fresh = line < 0 || still() ? 9 : t - since, tells = i === teller, busy = fresh < 3.6;
      return {
        looks: busy ? [clamp((heads[tells ? nextTo(i) : teller] - heads[i]) / (120 * scale), -0.9, 0.9), -0.06] : null,
        talks: tells && fresh < 1.7,
        nods: !tells && fresh > 1.9 && fresh < 3.1 ? abs(sin(((fresh - 1.9) / 0.6) * PI)) : 0,
        brow: tells ? 0.5 * +(fresh < 1.7) : busy ? 0.5 * smooth(between(0.6, 1.2, fresh)) * (1 - between(3, 3.6, fresh)) : 0,
      };
    },

    /**
     * De tekstwolk hangt rechts aan het hoofd van wie er praat: links staat de zon. Past hij niet, dan schuift hij op en wijst de punt
     * nog steeds naar die buur. [rail] is de rand van de schutting, en hoger dan [top] komt hij niet: daar hangt de balk.
     */
    place({ t, heads, scale, rail, width, top, opacity = 1 }) {
      clock = t;
      size ??= [cloud.offsetWidth, cloud.offsetHeight];
      const x = heads[teller] + 22 * scale, [wide, high] = size, left = clamp(x, 12, max(12, width - wide - 12)), shown = line < 0 ? 0 : opacity;
      const pop = still() ? 1 : spring((t - since) / 0.5, 6, 8);
      cloud.style.setProperty("--tail", `${clamp(x - left + 14, 14, wide - 44).toFixed(1)}px`);
      cloud.style.opacity = shown.toFixed(3);
      cloud.style.pointerEvents = shown > 0.5 ? "auto" : "none";
      if (shown > 0.004) cloud.style.transform = `translate3d(${left.toFixed(1)}px,${max(top, rail - 114 * scale - high).toFixed(1)}px,0) scale(${pop.toFixed(3)})`;
    },
    /** Laat de tekstwolk los, zodat een andere opzet hem kan plaatsen. */
    leave() { cloud.removeAttribute("style"); },
  };
}
