// Gedeeld door het aanmeldblok (signup.js) en de pagina's achter de links in de mail (links.js):
// praten met de backend, meten zonder cookies, en datums en fouten in gewone taal.
//
// De routes staan in de app-repo, docs/weekoverzicht.md. Een link uit een mail draagt zijn sleutel
// achter het # en die gaat alleen naar de backend: nooit in een adres, nooit in een meting.

const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const API = LOCAL ? "http://127.0.0.1:5080" : "https://api.buurtbabbel.app";
const POSTHOG = "https://eu.i.posthog.com/i/v0/e/";

/**
 * Vraagt iets aan de backend. Geeft altijd een antwoord en nooit een fout: `code` zegt in één
 * woord wat er mis ging (van de backend, of `network`, `too-many` of `error`).
 */
export async function call(method, path, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const response = await fetch(API + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout?.(20000),
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return { ok: true, code: null, data };
    return { ok: false, code: data?.code ?? (response.status === 429 ? "too-many" : "error"), data: null };
  } catch {
    return { ok: false, code: "network", data: null };
  }
}

const PROBLEMS = {
  network: "Er is geen verbinding. Kijk of je internet werkt en probeer het nog eens.",
  "too-many": "Dat waren veel pogingen achter elkaar. Wacht een minuut en probeer het nog eens.",
  busy: "Het is even druk. Probeer het over een halve minuut nog eens.",
  off: "Dit werkt nu even niet. Probeer het later nog eens.",
  paused: "Aanmelden kan nu even niet. Probeer het later nog eens.",
  full: "Aanmelden lukt vandaag niet meer. Probeer het morgen weer.",
  "no-room": "Het weekoverzicht zit net vol: er is nu geen plek voor nieuwe lezers. Probeer het over een paar weken nog eens.",
};

/** Wat we zeggen bij een antwoord waar de pagina zelf geen tekst voor heeft. */
export const problem = (answer) => PROBLEMS[answer.code] ?? "Er ging iets mis bij ons. Probeer het zo nog eens.";

const longDay = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dutchDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" });

/** Een dag van de backend ("2026-12-24") als "vandaag", "morgen" of "donderdag 24 december". Getal en maand blijven op één regel. */
export function dayOf(date) {
  const now = Date.now();
  if (date === dutchDate.format(now)) return "vandaag";
  if (date === dutchDate.format(now + 24 * 60 * 60 * 1000)) return "morgen";
  return longDay.format(new Date(`${date}T12:00:00Z`)).replace(/(\d) /, "$1\u00A0");
}

/** "Middelland, Rotterdam", of alleen de plaats als die hetzelfde heet. */
export const placeOf = ({ name, town }) => (town && town !== name ? `${name}, ${town}` : name);

/**
 * Laat van deze delen van een pagina er één zien; zet daarna de aandacht erop.
 *
 * Wat plaatsmaakt is meteen uit beeld, maar bestaat nog een tel. Verdwijnt de knop waar iemand net
 * op drukte in hetzelfde moment als de aandacht verspringt, dan is een schermlezer de draad kwijt
 * en leest hij het nieuwe deel niet voor: zo gehoord met Orca, in Firefox en in Chrome.
 *
 * Een deel is een section, een form, een knop of iets met een role. Een kale div kent een
 * schermlezer niet: Firefox maakt hem dan bij het verbergen opnieuw, met de knop erin.
 */
export function showOnly(parts, shown) {
  for (const part of parts) {
    if (part === shown) {
      part.classList.remove("wo-leaving");
      part.hidden = false;
    } else if (!part.hidden) {
      part.classList.add("wo-leaving");
      setTimeout(() => {
        if (part.classList.contains("wo-leaving")) part.hidden = true; // anders is het intussen weer nodig
      }, 100);
    }
  }
}

/** Een knop die bezig is: hij zegt het, en een tweede klik doet niets. */
export async function whileBusy(button, label, work) {
  if (button.getAttribute("aria-disabled") === "true") return;
  const before = button.textContent;
  button.setAttribute("aria-disabled", "true");
  button.textContent = label;
  try {
    await work();
  } finally {
    button.removeAttribute("aria-disabled");
    button.textContent = before;
  }
}

// ---------------------------------------------------------------- meten zonder cookies
// Zoals assets/share/share.js: geen cookies, niets op het toestel, elke weergave een eigen
// willekeurig id, en alleen op buurtbabbel.app. Het adres gaat zonder ? en # mee, en nooit een
// e-mailadres, postcode of plaats.
const page = (() => {
  try {
    return JSON.parse(document.getElementById("bb-data").textContent);
  } catch {
    return {};
  }
})();
// Meet de pagina zelf ook, dan delen we haar id: één weergave, één id.
const viewId = (globalThis.bbViewId ??= crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const measuring = /(^|\.)buurtbabbel\.app$/.test(location.hostname) && !!page.posthogKey;

export function send(event, props = {}) {
  if (!measuring) return;
  let referrer = "$direct";
  try {
    if (document.referrer) referrer = new URL(document.referrer).host;
  } catch {
    /* leeg */
  }
  const body = JSON.stringify({
    api_key: page.posthogKey,
    event,
    distinct_id: viewId,
    timestamp: new Date().toISOString(),
    properties: {
      $lib: "buurtbabbel-web",
      $process_person_profile: false,
      $current_url: location.origin + location.pathname,
      $host: location.host,
      $pathname: location.pathname,
      $referring_domain: referrer,
      page: page.page ?? "unknown",
      view_id: viewId,
      ...props,
    },
  });
  // Een adblocker laat fetch mislukken: dat is prima, dus geen foutmelding in de console.
  fetch(POSTHOG, { method: "POST", body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(() => {});
}
