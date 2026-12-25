// De gegevens van een activiteit zoals zoekmachines en agenda's ze lezen (schema.org, Event), als stukje code voor een pagina.
// Los van de pagina, zodat het te testen is (tools/site/test-evenement.mjs). Onze server leest hieruit de naam, de dag, de tijd,
// de plek, of het doorgaat en welke pagina erbij hoort.

import { day, iso, plus } from "/assets/site/termijn.js?v=181349cfb3";

/** Hoeveel uur onze klok op [date] voorloopt: "+01:00" in de winter, "+02:00" in de zomer. Overdag, dus na het verzetten. */
function offset(date) {
  const noon = new Date(+date + 12 * 36e5), here = new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", hourCycle: "h23" }).format(noon);
  return `+0${parseInt(here, 10) - 12}:00`;
}
const moment = (date, time) => time ? `${iso(date)}T${time}:00${offset(date)}` : iso(date);

/** Een adres zoals mensen het typen, als heel adres. Is het er geen, dan niets. */
function address(text) {
  const typed = text.trim();
  if (!typed) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
    return url.hostname.includes(".") ? url.href : "";
  } catch { return ""; }
}

/**
 * Een activiteit als gegevens, of null zolang de naam, de dag of de plek ontbreekt. Is hij later klaar dan middernacht, dan eindigt
 * hij op de dag erna.
 */
export function eventData({ name = "", date = "", from = "", until = "", place = "", street = "", town = "", url = "", off = false }) {
  const on = day(date), [title, spot, road, city] = [name, place, street, town].map((text) => text.trim().replace(/\s+/g, " "));
  if (!title || !on || !(spot || road) || !city) return null;
  const page = address(url), end = from && until ? moment(until > from ? on : plus(on, 1), until) : null;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: title,
    startDate: moment(on, from),
    ...(end && { endDate: end }),
    eventStatus: `https://schema.org/${off ? "EventCancelled" : "EventScheduled"}`,
    location: {
      "@type": "Place",
      name: spot || road,
      address: { "@type": "PostalAddress", ...(road && { streetAddress: road }), addressLocality: city, addressCountry: "NL" },
    },
    ...(page && { url: page }),
  };
}

/** Het stukje code voor de pagina. Een < in een naam mag de code niet afbreken. */
export const eventCode = (data) => `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replace(/</g, "\\u003c")}\n</script>`;

/** Wat voor activiteit het is, naar de woorden in de naam. De soorten zijn die van de app. */
const KINDS = [
  ["kinderen", /kind|peuter|kleuter|baby|speel|knutsel|voorlees|jeugd|poppen|sinterklaas|circus/],
  ["markt", /markt|braderie|ruil|rommel|kofferbak|veiling|kringloop/],
  ["muziek", /muziek|concert|koor|zing|zang|\bband\b|jazz|\bdj\b|orkest|harmonie|fanfare|karaoke|festival|optreden/],
  ["etendrinken", /eten|maaltijd|kook|koken|diner|lunch|ontbijt|borrel|koffie|thee|bbq|barbecue|soep|proeverij|wijn|bier|taart|bakken/],
  ["sport", /sport|hardlo|\bloop|yoga|voetbal|tennis|fitness|dans|zwem|bootcamp|toernooi|judo|gym|padel/],
  ["buiten", /tuin|wandel|fiets|natuur|\bbos|vogel|moestuin|plant|opruim|zwerfafval|excursie|picknick/],
  ["cultuur", /film|theater|museum|expositie|tentoonstelling|lezing|kunst|schilder|teken|cabaret|boek|workshop|cursus|quiz|toneel|gedicht/],
];
export const kindOf = (name) => KINDS.find(([, words]) => words.test(name.toLowerCase()))?.[0] ?? "";
