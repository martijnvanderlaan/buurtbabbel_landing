// De pagina's achter de links in de mails van het weekoverzicht: bevestigen, instellingen en
// afmelden. Alle teksten staan in de HTML, elk in een eigen <section data-state="...">; dit
// script laat er steeds één zien.
//
// De sleutel staat achter het # van de link. Een browser stuurt dat deel nergens heen; het gaat
// meteen uit de adresbalk en blijft in de geschiedenis van dit tabblad, zodat verversen werkt en
// een gekopieerd adres niets weggeeft. Openen verandert nooit iets: virusscanners openen elke
// link in een mail. Alleen een knop telt.

import { call, dayOf, placeOf, problem, send, turnTo, whileBusy } from "/assets/weekoverzicht/api.js?v=c4d17c3bad";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function takeToken() {
  const link = new URLSearchParams(location.hash.slice(1));
  const token = link.get("t") ?? history.state?.token ?? null;
  const wish = link.get("doe") ?? history.state?.wish ?? null;
  history.replaceState({ token, wish }, "", location.pathname);
  return { token, wish };
}

const { token, wish } = takeToken();
// Een andere link naar dezelfde pagina, in hetzelfde tabblad.
addEventListener("hashchange", () => location.reload());
const ask = (method, path, body) => call(method, path, { token, body });

let shown = null;

/** Laat één stand van de pagina zien; na een klik gaat de aandacht naar de kop ervan. */
function show(state, { quietly = false } = {}) {
  shown = $(`[data-state="${state}"]`);
  complain("");
  const turned = turnTo($$("[data-state]"), shown, quietly ? null : shown.querySelector("h1"));
  if (!quietly) scrollTo({ top: 0 });
  return turned;
}

/** Zet woorden op elke plek van de pagina met deze naam. */
function fill(words) {
  for (const [name, text] of Object.entries(words)) {
    for (const spot of $$(`[data-word="${name}"]`)) spot.textContent = text;
  }
}

function complain(text) {
  const line = shown?.querySelector("[data-wrong]");
  if (line) line.textContent = text;
}

/** Fouten die op elke pagina hetzelfde betekenen. Waar geen stand voor is, komt onder de knop. */
function refused(answer) {
  const state = { "bad-link": "bad-link", "not-allowed": "bad-link", gone: "gone", expired: "expired" }[answer.code];
  if (state && $(`[data-state="${state}"]`)) return show(state);
  complain(problem(answer));
}

/** Een knop met data-do doet dit, en zegt intussen dat hij bezig is. */
function on(name, label, work) {
  for (const button of $$(`[data-do="${name}"]`)) {
    button.addEventListener("click", () => {
      complain("");
      return whileBusy(button, label, work);
    });
  }
}

const settingsLink = (of) => `/weekoverzicht/instellingen#t=${of}`;

// ---------------------------------------------------------------- /weekoverzicht/bevestigen
function confirmPage() {
  on("confirm", "Even wachten…", async () => {
    const answer = await ask("POST", "/email/confirm");
    if (!answer.ok) return refused(answer);
    const { status, name, town, atOnce, firstMailOn, manageToken, isNew } = answer.data;
    fill({
      place: placeOf({ name, town }),
      first: atOnce
        ? "Het overzicht van deze week is al onderweg. Je hebt het binnen een paar minuten."
        : `${isNew ? `We zoeken nu uit wat er in ${town ?? name} speelt. ` : ""}Je eerste overzicht komt ${dayOf(firstMailOn)}. Is er dan te weinig te melden, dan wordt het een week later.`,
      next: firstMailOn ? `Je volgende overzicht komt ${dayOf(firstMailOn)}.` : "",
    });
    for (const link of $$("[data-settings]")) link.href = settingsLink(manageToken);
    return show(status);
  });

  on("refuse", "Even wachten…", async () => {
    const answer = await ask("POST", "/email/refuse");
    return answer.ok ? show("refused") : refused(answer);
  });

  show(token ? "ask" : "no-link", { quietly: true });
}

// ---------------------------------------------------------------- /weekoverzicht/afmelden
function unsubscribePage() {
  on("unsubscribe", "Even wachten…", async () => {
    const answer = await ask("POST", "/email/unsubscribe");
    if (!answer.ok) return refused(answer);
    return show(answer.data.wasSubscribed ? "ended" : "gone");
  });

  for (const [name, state] of [["fortnightly", "less"], ["pause", "paused"], ["weekly", "again"], ["resume", "again"]]) {
    on(name, "Even wachten…", async () => {
      const answer = await ask("POST", "/email/less", { choice: name });
      if (!answer.ok) return refused(answer);
      return know(answer.data, show(state));
    });
  }

  async function know({ address, nextMailOn, frequency, paused }, turned) {
    fill({ address: `Het gaat om ${address}.`, next: dayOf(nextMailOn) });
    await turned; // iemand drukte net op een van deze knoppen: die gaat pas weg als de aandacht verder is
    for (const button of $$('[data-offer="fortnightly"]')) button.hidden = frequency === "fortnightly";
    for (const button of $$('[data-offer="pause"]')) button.hidden = paused;
    for (const box of $$("[data-offers]")) box.hidden = frequency === "fortnightly" && paused;
  }

  for (const button of $$("[data-show]")) button.addEventListener("click", () => show(button.dataset.show));

  // Waarom iemand stopt, telt zonder wie: er gaat geen adres of sleutel mee.
  for (const button of $$("[data-reason]")) {
    button.addEventListener("click", () => {
      send("weekoverzicht_left", { reason: button.dataset.reason });
      const thanks = $("[data-thanks]");
      turnTo([$("[data-reasons]"), thanks], thanks, thanks);
      thanks.scrollIntoView({ block: "nearest" });
    });
  }

  if (!token) return show("no-link", { quietly: true });
  show(wish === "pauze" ? "ask-pause" : "ask", { quietly: true });

  // Laat zien om welk adres het gaat, en wat er te kiezen valt. Lukt dat niet, dan werkt de knop toch.
  ask("GET", "/email/settings").then((answer) => {
    if (answer.ok) know(answer.data);
    else if (answer.code === "gone" || answer.code === "bad-link") refused(answer);
  });
}

// ---------------------------------------------------------------- /weekoverzicht/instellingen
const REACH = {
  1000: ["1 kilometer", "Je eigen buurt"],
  3000: ["3 kilometer", "Fietsafstand"],
  10000: ["10 kilometer", "Je stad of streek"],
  20000: ["20 kilometer", "Je regio"],
};

const EVENT_TYPES = {
  muziek: "Muziek",
  kinderen: "Voor kinderen",
  sport: "Sport",
  cultuur: "Kunst en cultuur",
  markt: "Markten",
  etendrinken: "Eten en drinken",
  buiten: "Buiten",
};

function settingsPage() {
  const form = $("form");
  const postcode = form.elements.postcode;
  let place = null; // alleen gevuld na een nieuwe postcode

  function know(settings) {
    const { address, name, town, frequency, paused, nextMailOn, choices } = settings;
    fill({
      address,
      place: placeOf({ name, town }),
      next: `Je volgende mail komt ${dayOf(nextMailOn)}.`,
    });
    drawReach(choices.reachSteps);
    drawEventTypes(choices.eventTypes);
    for (const step of $$('[name="reach"]')) step.checked = step.value === `${choices.reachMeters ?? ""}`;
    for (const kind of ["events", "everyWeek", "notices", "news"]) form.elements[kind].checked = choices[kind];
    for (const box of $$('[name="eventType"]')) box.checked = !choices.hiddenEventTypes.includes(box.value);
    form.elements.frequency.value = frequency;
    form.elements.moment.value = choices.moment;
    form.elements.paused.checked = paused;
    hideWithoutEvents();
  }

  function drawReach(steps) {
    const box = $("[data-reach]");
    if (box.childElementCount > 0) return;
    box.append(
      choice("reach", "", "Kies voor mij", "Heel je eigen plaats, en eromheen wat dichtbij is"),
      ...steps.map((meters) => choice("reach", meters, ...(REACH[meters] ?? [`${meters / 1000} kilometer`]))),
    );
  }

  function drawEventTypes(types) {
    const box = $("[data-event-types]");
    if (box.childElementCount > 0) return;
    box.append(...types.map((type) => choice("eventType", type, EVENT_TYPES[type] ?? type, null, "checkbox")));
  }

  function choice(name, value, title, about = null, type = "radio") {
    const label = document.createElement("label");
    label.className = "wo-check";
    const input = Object.assign(document.createElement("input"), { type, name, value });
    const text = document.createElement("span");
    text.append(title);
    if (about) text.append(Object.assign(document.createElement("small"), { textContent: about }));
    label.append(input, text);
    return label;
  }

  // Wat bij de activiteiten hoort, is er niet zonder activiteiten.
  const hideWithoutEvents = () => { for (const part of $$("[data-with-events]")) part.hidden = !form.elements.events.checked; };
  form.elements.events.addEventListener("change", hideWithoutEvents);

  function say(text) {
    $("[data-saved]").textContent = text;
  }
  // Wat er staat, is weer anders dan wat we hebben bewaard.
  form.addEventListener("input", () => say(""));

  // De knop "Andere postcode", en het veld dat ervoor in de plaats komt.
  const [move, moving] = [$("[data-move]"), $("[data-moving]")];
  move.addEventListener("click", () => { turnTo([move, moving], moving, postcode); });

  on("find", "Even kijken…", findPlace);
  postcode.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    $('[data-do="find"]').click();
  });

  async function findPlace() {
    const wrong = $("[data-postcode-wrong]");
    wrong.textContent = "";
    postcode.removeAttribute("aria-invalid");
    const answer = await call("POST", "/email/place", { body: { postcode: postcode.value.trim() } });
    if (!answer.ok) {
      wrong.textContent = answer.code === "place"
        ? "Deze postcode kennen we niet. Het zijn vier cijfers en twee letters, zoals 3021\u00A0CA."
        : problem(answer);
      postcode.setAttribute("aria-invalid", "true");
      postcode.focus();
      return;
    }
    place = answer.data.place;
    fill({ place: placeOf(answer.data) });
    const turned = turnTo([move, moving], move, move);
    move.scrollIntoView({ block: "nearest" });
    await turned; // een schermlezer noemt eerst de knop, dan wat er nog moet
    say(`Klik op Bewaar, dan is ${placeOf(answer.data)} je nieuwe plek.`);
  }

  on("save", "Even bewaren…", async () => {
    const chosen = new FormData(form);
    const kinds = ["events", "notices", "news"];
    if (!kinds.some((kind) => chosen.has(kind))) {
      complain("Kies minstens één: activiteiten, vergunningen of nieuws. Wil je geen mail meer, meld je dan af.");
      return;
    }
    const types = $$('[name="eventType"]');
    if (chosen.has("events") && types.every((box) => !box.checked)) {
      complain("Kies minstens één soort activiteit, of zet activiteiten uit.");
      return;
    }
    const answer = await ask("PUT", "/email/settings", {
      place,
      reachMeters: chosen.get("reach") ? Number(chosen.get("reach")) : null,
      ...Object.fromEntries([...kinds, "everyWeek"].map((kind) => [kind, chosen.has(kind)])),
      hiddenEventTypes: types.filter((box) => !box.checked).map((box) => box.value),
      frequency: chosen.get("frequency"),
      moment: chosen.get("moment"),
      paused: chosen.has("paused"),
    });
    if (!answer.ok) return refused(answer);
    place = null;
    postcode.value = "";
    know(answer.data);
    say(`Bewaard. Je volgende mail komt ${dayOf(answer.data.nextMailOn)}.`);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    $('[data-do="save"]').click();
  });

  on("data", "Even wachten…", async () => {
    const answer = await ask("POST", "/email/data");
    $("[data-data-sent]").textContent = answer.ok
      ? "Je krijgt zo een mail met alles wat we van je bewaren. Dat kan één keer per dag."
      : problem(answer);
  });

  on("link", "Even wachten…", async () => {
    const answer = await ask("POST", "/email/link");
    return answer.ok ? show("link-sent") : refused(answer);
  });

  for (const link of $$("[data-unsubscribe]")) {
    link.href = `/weekoverzicht/afmelden#t=${token}`;
  }

  async function load() {
    const answer = await ask("GET", "/email/settings");
    if (!answer.ok) {
      show("not-loaded", { quietly: true });
      return refused(answer);
    }
    if (answer.data.choices === null) {
      // Een link waarmee je alleen minder mail kunt kiezen: die hoort bij de andere pagina.
      location.replace(`/weekoverzicht/afmelden#t=${token}`);
      return;
    }
    know(answer.data);
    show("settings", { quietly: true });
  }

  on("load", "Even kijken…", load);
  if (!token) return show("no-link", { quietly: true });
  show("loading", { quietly: true });
  load();
}

send("$pageview");
({ confirm: confirmPage, unsubscribe: unsubscribePage, settings: settingsPage })[document.body.dataset.page]();
