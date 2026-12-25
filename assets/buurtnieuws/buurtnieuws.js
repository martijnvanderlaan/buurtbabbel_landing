// /buurtnieuws: een lang artikel wordt een kort bericht (assets/site/omzet.js), en uit een rij nieuws komt alleen naar boven wat je
// meteen moet weten. Zoeken op plek doet places.js: wie een plek kiest, komt uit bij het nieuws van daar.

import { $, $$, calm, whenSeen } from "/assets/site/site.js?v=6134dcc7f6";
import "/assets/site/omzet.js?v=64fa74a422";
import "/assets/site/toestel.js?v=1abe95b366";

// In de pagina staat hoe het eindigt: de meldingen los bovenaan, de rest in één lijst. Dit speelt af hoe het zover komt: eerst
// staan de vijf berichten op volgorde onder elkaar, dan komen die twee los en schuiven ze eruit.
const sift = $("[data-sift]"), later = $(".sift-later", sift), GLIDE = "cubic-bezier(.3, 0, .1, 1)";
const order = $$("[data-at]", sift).sort((a, b) => a.dataset.at - b.dataset.at);
let runs = [];
/** Zet alles klaar zoals het begint, en houdt het daar stil. */
function gather() {
  for (const run of runs) run.cancel();
  const top = sift.getBoundingClientRect().top, edge = $("b", later).getBoundingClientRect().left;
  const glide = { duration: 640, delay: 140, easing: GLIDE, fill: "backwards" };
  let slot = 0;
  runs = order.flatMap((item) => {
    const { top: at, height } = item.getBoundingClientRect(), from = top + slot - at;
    slot += height;
    const move = item.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], glide);
    if (!item.matches(".bb-push")) return [move];
    // Een melding begint als gewone regel. Eerst krijgt hij schaduw, dan pas gaat hij over de andere heen.
    const words = $("p", item), shift = edge - words.getBoundingClientRect().left;
    return [move,
      item.animate([{ boxShadow: "none" }, {}], { duration: 200, easing: "linear", fill: "backwards" }),
      words.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], glide),
      $("img", item).animate([{ opacity: 0, transform: "scale(.6)" }, {}], { ...glide, duration: 300, delay: 420 })];
  });
  // Het witte vel eronder is eerst zo lang als de hele rij.
  runs.push(later.animate([{ top: `${top - later.getBoundingClientRect().top}px` }, { top: "0px" }], { ...glide, pseudoElement: "::before" }));
  for (const run of runs) run.pause();
}
if (!calm.matches) {
  whenSeen([$(".sift")], 0, gather);
  whenSeen([sift], 0.7, () => setTimeout(() => {
    gather(); // de lettertypes en de breedte kunnen intussen anders zijn
    for (const run of runs) run.play();
  }, 700));
}
