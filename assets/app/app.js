// De app-pagina: wat je hier kunt proberen. De telefoons staan in assets/site/toestel.js, de app zelf in assets/site/proef.js.
// Zonder dit script staat alles er ook, met de voorbeelden stil.

import { $, $$, calm, send, whenSeen } from "/assets/site/site.js?v=6134dcc7f6";
import { deviceIn } from "/assets/site/toestel.js?v=1abe95b366";
import "/assets/site/proef.js?v=2abc689104";

const running = new WeakMap();
/** Laat het getal in [number] oplopen of teruglopen naar [to]. */
function count(number, to) {
  const from = Number(number.textContent), start = performance.now();
  cancelAnimationFrame(running.get(number));
  if (calm.matches) { number.textContent = to; return; }
  const tick = (now) => {
    const t = Math.min(1, (now - start) / 480);
    number.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
    if (t < 1) running.set(number, requestAnimationFrame(tick));
  };
  running.set(number, requestAnimationFrame(tick));
}

// ---------------------------------------------------------------- hoe ver je kijkt
{
  const part = $("[data-reach]"), rows = $$("[data-at]", part), steps = $$("[data-km]", part), number = $("[data-number]", part), far = $("[data-far]", part);
  const SHOWN = 4;
  /** De rijen staan van ver naar dichtbij. Kijk je verder, dan schuift de lijst omlaag en komt wat verder is erboven te staan. */
  function place(km) {
    const first = rows.findIndex((row) => Number(row.dataset.at) <= km), last = rows[first + SHOWN - 1];
    // Net voorbij de haarlijn: boven de eerste regel die je ziet, hoort er geen.
    const top = first ? rows[first].offsetTop + 1 : 0;
    part.style.setProperty("--shift", `${-top}px`);
    part.style.setProperty("--height", `${last.offsetTop + last.offsetHeight - top}px`);
    rows.forEach((row, i) => { row.ariaHidden = String(i < first || i >= first + SHOWN); });
  }
  const chosen = () => steps.find((step) => step.getAttribute("aria-pressed") === "true");
  for (const step of steps) step.addEventListener("click", () => {
    if (step === chosen()) return;
    for (const other of steps) other.setAttribute("aria-pressed", String(other === step));
    place(Number(step.dataset.km));
    count(number, Number(step.dataset.count));
    far.textContent = `${step.dataset.km} kilometer`;
    send("web_demo_tapped", { demo: "bereik", km: Number(step.dataset.km) });
  });
  new ResizeObserver(() => place(Number(chosen().dataset.km))).observe(rows[0].parentNode);
}

// ---------------------------------------------------------------- welke soorten je ziet
{
  const part = $("[data-kinds]"), rows = $$("[data-kind]", part), number = $("[data-number]", part), none = $(".kinds-none", part);
  const SHOWN = 7;
  const seen = () => rows.filter((row) => !row.classList.contains("is-off"));
  /** Je ziet er zeven. De rest wacht onder de rand en schuift omhoog als er iets weggaat, en wat eronder staat blijft op zijn plek. */
  function fit() {
    const high = (row) => $(".bb-line", row).offsetHeight, now = seen().slice(0, SHOWN), least = Math.min(...rows.map(high));
    part.style.setProperty("--height", `${now.reduce((sum, row) => sum + high(row), (SHOWN - now.length) * least) - 1}px`);
    for (const row of rows) row.ariaHidden = String(!now.includes(row));
  }
  for (const button of $$("[data-switch]", part)) button.addEventListener("click", () => {
    const on = button.getAttribute("aria-checked") !== "true";
    button.setAttribute("aria-checked", String(on));
    for (const row of rows) if (row.dataset.kind === button.dataset.switch) row.classList.toggle("is-off", !on);
    fit();
    count(number, seen().length);
    none.hidden = seen().length > 0;
    // Net als de app: alleen hoeveel er uitstaan. Welke dat zijn, zegt iets over iemand.
    send("web_demo_tapped", { demo: "soorten", off: $$('[aria-checked="false"]', part).length });
  });
  new ResizeObserver(fit).observe($(".bb-list", $(".kinds-window", part)));
}

// ---------------------------------------------------------------- meldingen: wat je aanzet, valt binnen
{
  const part = $("[data-pushes]"), pushes = $$("[data-push]", part), none = $(".push-none", part);
  const timers = new Map();
  /** Laat een melding komen, na [wait] ms. Hij neemt eerst zijn plek in en valt dan op zijn plaats. */
  function come(push, wait) {
    clearTimeout(timers.get(push));
    push.classList.add("is-waiting");
    push.classList.remove("is-off");
    timers.set(push, setTimeout(() => push.classList.remove("is-waiting"), calm.matches ? 0 : wait));
  }
  for (const button of $$("[data-switch]", part)) button.addEventListener("click", () => {
    const on = button.getAttribute("aria-checked") !== "true";
    button.setAttribute("aria-checked", String(on));
    pushes.filter((push) => push.dataset.push === button.dataset.switch).forEach((push, i) => {
      clearTimeout(timers.get(push));
      if (on) come(push, 120 + 220 * i);
      else push.classList.add("is-off");
    });
    none.hidden = $$('[aria-checked="true"]', part).length > 0;
    send("web_demo_tapped", { demo: "meldingen", kind: button.dataset.switch, on });
  });
  // De eerste keer komen ze één voor één, zoals ze op je telefoon ook niet allemaal tegelijk komen.
  if (!calm.matches) {
    for (const push of pushes) push.classList.add("is-waiting");
    whenSeen([part], 0.35, () => pushes.forEach((push, i) => { if (!push.classList.contains("is-off")) come(push, 260 * i); }));
  }
}

// ---------------------------------------------------------------- licht en donker
{
  const part = $("[data-wipe]"), slider = $("input", part);
  slider.addEventListener("input", () => { part.classList.add("is-held", "is-in"); part.style.setProperty("--at", slider.value); });
  slider.addEventListener("change", () => send("web_demo_tapped", { demo: "donker", at: Number(slider.value) }));
  whenSeen([part], 0.6, () => part.classList.add("is-in"));
}

// ---------------------------------------------------------------- beginnen: de stap waar het filmpje is, licht op
{
  const part = $("#beginnen"), steps = $$("[data-from]", part);
  deviceIn(part).figure.addEventListener("filmtijd", ({ detail: at }) => {
    const now = steps.findLast((step) => Number(step.dataset.from) <= at);
    for (const step of steps) step.classList.toggle("is-now", step === now);
  });
}
