// Het aanmeldblok van het weekoverzicht: op /weekoverzicht, op de homepage, op /activiteiten en op de buurtpagina's.
//
// Zet een leeg element neer en laad form.css en dit script:
//
//   <div data-bb-weekoverzicht data-bb-from="buurtpagina" data-bb-place="<22 tekens>" data-bb-name="Middelland"></div>
//
//   data-bb-from    op welke pagina het blok staat, één woord; gaat mee met de aanmelding
//   data-bb-place   de plek van de pagina, zoals de backend hem kent; zonder vraagt het blok een postcode
//   data-bb-name    hoe die plek heet
//   data-bb-bare    zonder kop en inleiding: de pagina heeft ze zelf
//   data-bb-tell    zeg het als aanmelden niet kan; zonder dit blijft het blok dan weg
//
// Uit de app komt iemand binnen op /weekoverzicht#van=app&buurt=<22 tekens>: de buurt die hij daar
// volgt. Dan hoeft hij geen postcode in te vullen.
//
// Het blok verschijnt pas als de backend zegt dat aanmelden kan (GET /email/signup). Staat het in
// een element met `data-bb-weekoverzicht-around` en `hidden`, dan verschijnt dat mee. Tijdens de
// proef is het alleen te zien met ?proef achter het adres; dan krijgen alleen onze eigen
// testadressen mail.

import { call, dayOf, placeOf, problem, send, turnTo, whileBusy } from "/assets/weekoverzicht/api.js?v=c4d17c3bad";

/** Welke tekst bij het vinkje staat; docs/weekoverzicht.md in de app-repo houdt elke versie bij. */
const TEXT_VERSION = "2026-12";
const CONSENT = "Ja, stuur mij het weekoverzicht. Ik ben 16 jaar of ouder.";

/** Zoveel dingen staan er hoogstens in een mail. */
const MOST_ITEMS = 10;

const POSTCODE = /^\s*[1-9]\d{3}\s?[a-z]{2}\s*$/i;

/** Wat er achter het # stond: een browser stuurt dat nergens heen. Meteen weg, zodat niemand zijn buurt deelt met de link. */
const arrival = new URLSearchParams(location.hash.slice(1));
const fromApp = arrival.get("van") === "app";
const followed = /^[\w-]{22}$/.test(arrival.get("buurt") ?? "") ? arrival.get("buurt") : null;
if (fromApp || followed) history.replaceState(null, "", location.pathname + location.search);

// Wie in de app nog eens op de regel tikt, komt in Safari op hetzelfde tabblad uit. Alleen het stuk
// achter het # is dan anders, en dat laadt niets: hij zou de vorige buurt zien. Dus opnieuw, van boven af.
addEventListener("hashchange", () => {
  if (!location.hash.startsWith("#van=app")) return;
  history.scrollRestoration = "manual";
  location.reload();
});

const PLACE_PROBLEMS = {
  place: "Deze postcode kennen we niet. Klopt hij? Het zijn vier cijfers en twee letters.",
};
const ADDRESS_PROBLEMS = {
  email: "Dit adres klopt niet helemaal. Het ziet eruit als naam@voorbeeld.nl.",
  domain: "Op dit adres kan niemand mail krijgen. Klopt het deel achter het apenstaartje?",
  "domain-limit": "Er zijn vandaag al veel aanmeldingen met dit soort adres. Probeer het morgen weer, of neem een ander adres.",
};

let blocks = 0;

const markup = (id, level) => `
  <div class="wo-head" data-part="head">
    <h2 class="wo-title" id="wo-title-${id}" data-part="title"></h2>
    <p class="wo-lead">Activiteiten voor het weekend, vergunningen dicht bij huis en soms nieuws uit je gemeente. Je krijgt nooit meer dan één mail per week. Is er te weinig te melden, dan slaan we een week over. Je hebt er geen app voor nodig.</p>
  </div>
  <div class="wo-card">
    <p class="wo-test" data-part="test" hidden>Proef: alleen onze eigen testadressen krijgen een mail.</p>
    <p class="wo-text" data-part="closed" hidden></p>
    <form data-part="place" novalidate hidden>
      <label class="wo-label" for="wo-postcode-${id}">Je postcode</label>
      <p class="wo-hint" id="wo-postcode-hint-${id}">Zo weten we wat bij jou in de buurt is. Je huisnummer vragen we niet.</p>
      <div class="wo-row">
        <input class="wo-input wo-postcode" id="wo-postcode-${id}" name="postal-code" type="text" maxlength="8" autocomplete="postal-code" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-describedby="wo-postcode-hint-${id} wo-postcode-wrong-${id}">
        <button class="wo-button" type="submit">Kijk wat er speelt</button>
      </div>
      <p class="wo-wrong" id="wo-postcode-wrong-${id}" role="alert"></p>
    </form>
    <form data-part="address" novalidate hidden>
      <div class="wo-found" data-part="found" role="group" aria-labelledby="wo-name-${id}" tabindex="-1">
        <p class="wo-place"><strong id="wo-name-${id}" data-part="name"></strong> <button class="wo-link" type="button" data-part="other">Andere postcode</button></p>
        <p class="wo-count" data-part="count" role="status"></p>
        <ul class="wo-examples" data-part="examples" hidden></ul>
        <p class="wo-elsewhere" data-part="elsewhere" hidden>In <span data-part="town"></span> zelf vonden we deze week geen activiteiten. Ken je een agenda die we missen? Mail de link naar <a class="wo-link" href="mailto:contact@buurtbabbel.app">contact@buurtbabbel.app</a>.</p>
        <p class="wo-elsewhere" data-part="new" hidden></p>
      </div>
      <label class="wo-label" for="wo-email-${id}">Je e-mailadres</label>
      <input class="wo-input" id="wo-email-${id}" name="email" type="email" maxlength="254" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-describedby="wo-email-wrong-${id}">
      <p class="wo-wrong" id="wo-email-wrong-${id}" role="alert"></p>
      <label class="wo-check"><input type="checkbox" name="consent" aria-describedby="wo-consent-wrong-${id}"><span>${CONSENT}</span></label>
      <p class="wo-wrong" id="wo-consent-wrong-${id}" role="alert"></p>
      <button class="wo-button wo-wide" type="submit">Meld me aan</button>
      <p class="wo-wrong" data-part="general" role="alert"></p>
      <p class="wo-small">Gratis, en niemand kan een plek kopen. Afmelden kan in elke mail. <a class="wo-link" href="/weekoverzicht#wat-we-bewaren">Wat we van je bewaren</a></p>
    </form>
    <div data-part="done" hidden>
      <h${level} class="wo-title" tabindex="-1" data-part="done-title">Nog één stap: kijk in je mail</h${level}>
      <p class="wo-text">Op <strong data-part="sent-to"></strong> krijg je een mail van BuurtBabbel. Het onderwerp is &lsquo;Bevestig je aanmelding voor het weekoverzicht&rsquo;. Klik in die mail op de knop. Pas daarna ben je aangemeld. <span data-part="first" hidden></span></p>
      <p class="wo-text">Na tien minuten nog niets? Kijk bij spam of ongewenste mail. Was je al aangemeld? Dan staat dat in de mail.</p>
      <p class="wo-text">Klopt het adres niet? <button class="wo-link" type="button" data-part="again">Vul het opnieuw in</button></p>
      <p class="wo-small">Doe je niets, dan krijg je geen overzicht. We wissen je adres na 7 dagen.</p>
    </div>
  </div>`;

function mount(box, { state, testing, nextMailOn, atOnce }) {
  const id = ++blocks;
  const from = fromApp ? "app" : box.dataset.bbFrom || "website";
  const bare = "bbBare" in box.dataset;
  box.classList.add("wo");
  box.innerHTML = markup(id, bare ? 2 : 3);
  const part = (name) => box.querySelector(`[data-part="${name}"]`);
  const [placeForm, addressForm, done] = [part("place"), part("address"), part("done")];
  const postcode = placeForm.querySelector("input");
  const [email, consent] = addressForm.querySelectorAll("input");
  let place = null;

  part("test").hidden = !testing;
  if (atOnce) part("first").textContent = "Het overzicht van deze week krijg je dan meteen.";
  else if (nextMailOn) part("first").textContent = `Je eerste overzicht komt ${dayOf(nextMailOn)}.`;
  if (bare) {
    part("head").remove();
  } else {
    const name = box.dataset.bbName;
    part("title").textContent = `Op vrijdag in je mail: wat er speelt ${name ? `rond ${name}` : "in je buurt"}`;
    box.setAttribute("role", "region");
    box.setAttribute("aria-labelledby", `wo-title-${id}`);
  }

  // Eén van de drie: de postcode, het adres, of wat je nu moet doen.
  const turn = (shown, target) => turnTo([placeForm, addressForm, done], shown, target);

  function wrong(field, text) {
    const line = box.querySelector(`#${field.getAttribute("aria-describedby").split(" ").pop()}`);
    line.textContent = text;
    if (text) {
      field.setAttribute("aria-invalid", "true");
      field.focus();
      send("weekoverzicht_form_error", { from, field: field.name });
    } else {
      field.removeAttribute("aria-invalid");
    }
  }

  function choose(found, target) {
    place = found;
    part("name").textContent = placeOf(found);
    part("count").textContent = "";
    for (const name of ["examples", "elsewhere", "new", "first"]) part(name).hidden = true;
    return turn(addressForm, target);
  }

  async function showWeek(of, turned) {
    const [count, examples] = [part("count"), part("examples")];
    count.textContent = "We kijken wat er deze week speelt…";
    part("found").classList.add("wo-looking");
    const answer = await call("GET", `/email/preview/${of}`);
    await turned; // een schermlezer noemt eerst de plek, dan wat er speelt
    if (place?.place !== of) return; // intussen een andere postcode
    part("found").classList.remove("wo-looking");
    if (!answer.ok) {
      count.textContent = "";
      send("weekoverzicht_place", { from, result: answer.code });
      if (answer.code === "place") turn(placeForm); // een buurt uit de app die wij niet kennen
      return;
    }
    const week = answer.data;
    part("name").textContent = placeOf(week);
    count.textContent = weekInWords(week);
    // Waar nog niemand meelas, zoeken we pas naar nieuws en agenda's als iemand zich aanmeldt.
    part("new").textContent = `In ${week.town ?? week.name} zoeken we nog niet naar nieuws en agenda's. Dat doen we zodra je bent aangemeld.`;
    part("new").hidden = !week.isNew;
    part("first").hidden = !week.worthSending || week.isNew; // dan is die dag niet te beloven
    examples.replaceChildren(...week.examples.map(exampleOf));
    examples.hidden = week.examples.length === 0;
    part("town").textContent = week.town;
    part("elsewhere").hidden = week.isNew || !isAllElsewhere(week);
    send("weekoverzicht_place", { from, result: week.isNew ? "new" : week.worthSending ? "enough" : "too_little" });
  }

  placeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    wrong(postcode, "");
    if (!POSTCODE.test(postcode.value)) {
      wrong(postcode, "Vul je postcode in: vier cijfers en twee letters, zoals 3021\u00A0CA.");
      return;
    }
    whileBusy(event.submitter ?? placeForm.querySelector("button"), "Even kijken…", async () => {
      const answer = await call("POST", "/email/place", { body: { postcode: postcode.value.trim() } });
      if (!answer.ok) {
        wrong(postcode, PLACE_PROBLEMS[answer.code] ?? problem(answer));
        return;
      }
      const turned = choose(answer.data, part("found"));
      showWeek(answer.data.place, turned);
      box.scrollIntoView({ block: "nearest" });
      await turned;
    });
  });

  // Het vinkje staat aan: dan klopt de melding eronder niet meer.
  consent.addEventListener("change", () => { if (consent.checked) wrong(consent, ""); });

  addressForm.addEventListener("submit", (event) => {
    event.preventDefault();
    for (const field of [email, consent]) wrong(field, "");
    part("general").textContent = "";
    const address = email.value.trim();
    // Het hele oordeel is aan de backend; dit vangt een leeg of half adres af.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      wrong(email, address ? ADDRESS_PROBLEMS.email : "Vul je e-mailadres in.");
      return;
    }
    if (!consent.checked) {
      wrong(consent, "Zet dit vinkje aan als je het weekoverzicht wilt.");
      return;
    }
    whileBusy(addressForm.querySelector("button[type=submit]"), "Even wachten…", async () => {
      const answer = await call("POST", "/email/subscribe", {
        body: { email: address, place: place.place, consent: true, source: from, textVersion: TEXT_VERSION },
      });
      if (ADDRESS_PROBLEMS[answer.code]) {
        wrong(email, ADDRESS_PROBLEMS[answer.code]);
      } else if (!answer.ok) {
        part("general").textContent = problem(answer);
        send("weekoverzicht_form_error", { from, field: answer.code });
      } else {
        part("sent-to").textContent = address;
        const turned = turn(done, part("done-title"));
        box.scrollIntoView({ block: "nearest" });
        send("weekoverzicht_requested", { from });
        await turned;
      }
    });
  });

  part("other").addEventListener("click", () => {
    place = null;
    postcode.value = "";
    turn(placeForm, postcode);
  });

  part("again").addEventListener("click", () => { turn(addressForm, email); });

  if (state !== "open") {
    part("closed").textContent = CLOSED[state] ?? CLOSED.off;
    part("closed").hidden = false;
  } else if (box.dataset.bbPlace) {
    // De pagina gaat zelf al over deze plek en laat zien wat er speelt: niets op te halen.
    choose({ place: box.dataset.bbPlace, name: box.dataset.bbName || "deze buurt" });
  } else if (followed) {
    choose({ place: followed, name: "Je buurt in de app" });
    showWeek(followed);
  } else {
    turn(placeForm);
  }
}

const CLOSED = {
  off: "Aanmelden kan op dit moment niet. Kijk hier binnenkort nog eens.",
  paused: "Aanmelden kan nu even niet. Probeer het later nog eens.",
  full: "Aanmelden lukt vandaag niet meer. Probeer het morgen weer.",
  "no-room": "Het weekoverzicht zit vol: er is nu geen plek voor nieuwe lezers. Kijk hier over een paar weken nog eens.",
};

/**
 * "Deze week: 12 activiteiten (5 in Zaandam), 3 vergunningen en 1 nieuwsbericht. ..." Eerlijk over
 * waar het is: in vier van de tien plaatsen weten we zelf niets te doen, en alles is dan buiten de plaats.
 */
function weekInWords(week) {
  const { town, events, eventsInTown, notices, news, worthSending, isNew, examples } = week;
  const counted = (n, one, more) => (n > 0 ? [`${n}\u00A0${n === 1 ? one : more}`] : []);
  const where = isAllElsewhere(week) ? " in de omgeving" : town && eventsInTown < events ? ` (${eventsInTown}\u00A0in\u00A0${town})` : "";
  const others = [...counted(notices, "vergunning", "vergunningen"), ...counted(news, "nieuwsbericht", "nieuwsberichten")];
  if (events + others.length === 0) {
    return isNew ? "Deze week vonden we hier nog niets." : "Deze week vonden we hier niets. Meld je gerust aan: zodra er genoeg te melden is, krijg je een mail.";
  }
  const list = events === 0
    ? `geen activiteiten, wel ${joined(others)}`
    : joined([`${counted(events, "activiteit", "activiteiten")}${where}`, ...others]);
  if (!worthSending && !isNew) return `Deze week: ${list}. Dat is te weinig voor een mail. Je krijgt hier dus niet elke week een mail.`;
  const total = events + notices + news;
  if (total <= examples.length) return `Deze week: ${list}:`; // ze staan er allemaal onder
  return total > MOST_ITEMS
    ? `Deze week: ${list}. Daar kiezen we er hoogstens ${MOST_ITEMS} uit, zoals:`
    : `Deze week: ${list}. Zoals:`;
}

/** Er is wel iets te doen, maar niets in de plaats zelf. */
const isAllElsewhere = ({ town, events, eventsInTown }) => Boolean(town) && events > 0 && eventsInTown === 0;

const joined = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} en ${parts.at(-1)}` : parts[0]);

function exampleOf({ title, meta }) {
  const line = document.createElement("li");
  const name = document.createElement("strong");
  const about = document.createElement("span");
  name.textContent = title;
  about.textContent = whole(meta);
  line.append(name, about);
  return line;
}

/** Houdt een getal bij zijn woord op dezelfde regel: "do 24 dec", "1,6 km". De mail doet dat ook. */
const whole = (text) => text
  .replace(/(\d) (?=(?:km|m|uur|jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)\b)/g, "$1\u00A0")
  .replace(/\b(ma|di|wo|do|vr|za|zo) (?=\d)/gi, "$1\u00A0");

// De andere pagina's met een blok melden hun bezoek zelf.
if (document.body.dataset.page === "weekoverzicht") send("$pageview");

const boxes = [...document.querySelectorAll("[data-bb-weekoverzicht]")];
if (boxes.length > 0) {
  if (followed) for (const box of boxes) box.classList.add("wo-long"); // meteen het lange formulier: page.css houdt er plek voor
  const { open, reason, nextMailOn, atOnce } = (await call("GET", "/email/signup")).data ?? { reason: "paused" };
  const testing = reason === "test" && new URLSearchParams(location.search).has("proef");
  const state = open || testing ? "open" : reason;
  for (const box of boxes) {
    if (state !== "open" && !("bbTell" in box.dataset)) continue;
    mount(box, { state, testing, nextMailOn, atOnce });
    box.closest("[data-bb-weekoverzicht-around]")?.removeAttribute("hidden");
  }
}
