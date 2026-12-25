// Het briefje voor in de bus en de regels voor een groep met je buren (/buurtapp). Alleen rekenen met woorden: geen pagina, geen
// netwerk. Toetsen: tools/site/test-briefje.mjs.

/** Waar je een groep voor maakt: hoe het heet, en wat het in het briefje wordt. */
export const PURPOSES = {
  vragen: ["Iets vragen", "iets vragen"],
  lenen: ["Spullen lenen", "spullen lenen"],
  samen: ["Samen iets doen", "samen iets regelen"],
  waarschuwen: ["Elkaar waarschuwen", "elkaar waarschuwen"],
};

const tidy = (text) => text.replace(/\s+/g, " ").trim();
// De ij is in het begin van een naam één letter: "ijsbaanpad" wordt "IJsbaanpad".
const capital = (text) => text.replace(/^(ij|.)/iu, (first) => first.toUpperCase());

/** "Molenstraat" wordt "de Molenstraat" en "Molenplein" wordt "het Molenplein". Weten we het niet zeker, dan blijft het de naam. */
export function theStreet(name) {
  if (/(plein|plantsoen|park|pad|erf|(hof|straat|steeg|laant|pleint|wegget)je)$/i.test(name)) return `het ${name}`;
  return /(straat|laan|weg|kade|gracht|singel|steeg|markt|allee|dreef)$/i.test(name) ? `de ${name}` : name;
}

/** Namen voor een groep in [street]. De eerste is de gewoonste. */
export function groupNames(street) {
  const name = capital(tidy(street));
  return name ? [`Buren ${name}`, `Wij van ${theStreet(name)}`, `${name} onder elkaar`, `Buurtapp ${name}`] : [];
}

/** De link waarmee je bij een groep komt: { url, app }, of null als het geen link van WhatsApp, Signal of Telegram is. */
export function invite(text) {
  let url;
  try { url = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`); } catch { return null; }
  const host = url.hostname.toLowerCase(), path = url.pathname.replace(/\/+$/, "");
  if (host === "chat.whatsapp.com" && /^\/(invite\/)?[\w-]{8,}$/.test(path)) return { app: "WhatsApp", url: `https://${host}${path}` };
  if (host === "signal.group" && url.hash.length > 8) return { app: "Signal", url: `https://${host}/${url.hash}` };
  if ((host === "t.me" || host === "telegram.me") && /^\/(\+|joinchat\/)?[\w-]{5,}$/.test(path)) return { app: "Telegram", url: `https://t.me${path}` };
  return null;
}

/** "iets vragen, spullen lenen en samen iets regelen" */
const listed = (words) => words.length > 1 ? `${words.slice(0, -1).join(", ")} en ${words.at(-1)}` : words[0] ?? "";

/**
 * Het briefje als { kop, regels: [[deel, tekst]] }. In [now]: { group, purposes, link, who }. Een deel dat nog niet is ingevuld,
 * staat er als { mist: tekst }.
 */
export function note({ group = "", purposes = [], link = "", who = "" }) {
  const joined = invite(link), app = joined?.app ?? "WhatsApp", does = listed(Object.keys(PURPOSES).filter((key) => purposes.includes(key)).map((key) => PURPOSES[key][1]));
  return {
    kop: tidy(group) || { mist: "Naam van de groep" },
    regels: [
      ["hallo", "Hallo buren,"],
      ["wat", `Er is nu een groep in ${app} voor onze buurt.${does ? ` Daarin kun je ${does}.` : ""}`],
      ["mee", joined ? "Doe je mee? Richt de camera van je telefoon op de code." : "Doe je mee? Laat het me weten, dan stuur ik je een uitnodiging."],
      ["nummer", "Iedereen in de groep kan je telefoonnummer zien. Je kunt er altijd weer uit."],
      ["groet", "Groet,"],
      ["wie", tidy(who) || { mist: "Je naam en huisnummer" }],
    ],
    code: joined?.url ?? null,
  };
}

/** Het briefje als tekst, om te plakken in een mail of een bericht. Daar staat de link zelf in, want een code kun je er niet scannen. */
export function noteText(now) {
  const { kop, regels, code } = note(now), said = (value) => typeof value === "string" ? value : `[${value.mist.toLowerCase()}]`;
  return [said(kop), ...regels.map(([part, value]) => part === "mee" && code ? `Doe je mee? ${code}` : said(value))].join("\n\n").replace("Groet,\n\n", "Groet,\n");
}

/** De regels voor in de beschrijving van de groep, één per regel. Ze passen er bij elke app in: samen minder dan 512 tekens. */
export function rules({ purposes = [] }) {
  return [
    "Stuur alleen iets waar de hele buurt iets aan heeft.",
    "Reageer je op één iemand? Stuur die dan zelf een bericht.",
    ...purposes.includes("lenen") ? ["Leen je iets? Spreek af wanneer je het terugbrengt."] : [],
    ...purposes.includes("waarschuwen") ? ["Zie je iets verdachts? Bel eerst 112, of 0900 8844 als het geen haast heeft. Laat het daarna hier weten."] : [],
    "Zet geen foto’s of gegevens van anderen in de groep.",
    "Geen reclame, en geen discussies over politiek.",
    "Wil je niet meer meedoen? Je kunt altijd uit de groep.",
  ];
}
export const rulesText = (now) => rules(now).map((rule) => `- ${rule}`).join("\n");
