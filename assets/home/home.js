// De homepage: de voorbeelden die het echt doen en wat er op je eigen plek te doen is. De downloadknoppen en het meten staan
// in assets/site/site.js. Zonder dit script staat alles er ook; dan opent elke knop gewoon zijn link.

import { $, $$, calm, loaded, send, swap, toggle, whenSeen } from "/assets/site/site.js?v=6134dcc7f6";
import { placePicker } from "/assets/site/plek.js?v=91d8ae101e";

// ---------------------------------------------------------------- de telefoon bovenaan
const now = new Date(), weekday = now.getDay();
const written = (date, how) => {
  const text = new Intl.DateTimeFormat("nl-NL", how).format(date).replaceAll(".", "");
  return text[0].toUpperCase() + text.slice(1);
};
$("[data-today]").textContent = written(now, { weekday: "long", day: "numeric", month: "long" });

// De uitjes zijn verzonnen, hun dagen kloppen. "later" is de eerste weekenddag na morgen, dus die staat altijd onderaan.
const until = (day) => (day - weekday + 7) % 7 || 7;
const days = { 0: 0, 1: 1, za: until(6), zo: until(0), later: weekday === 5 ? 2 : until(6) };
const outings = $$("[data-in]");
for (const outing of outings) {
  const when = $("b", outing), ahead = days[outing.dataset.day], time = when.textContent.slice(-5);
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead);
  when.textContent = `${["Vandaag", "Morgen"][ahead] ?? written(date, { weekday: "short", day: "numeric", month: "short" })} ${time}`;
  outing.at = ahead + time;
}

const picks = $$("[data-pick]"), other = $("[data-other]");
let showing = "start";
// Een ander drietal laat staan wat er in allebei zit. Wat nieuw is, komt pas in beeld als de foto er is.
async function show(name) {
  showing = name;
  const three = outings.filter((one) => one.dataset.in.split(" ").includes(name)).sort((a, b) => (a.at < b.at ? -1 : 1));
  await Promise.all(three.filter((one) => $("img", one)).map((one) => { $("img", one).loading = "eager"; return loaded(one); }));
  if (showing !== name) return;
  for (const one of outings) {
    one.classList.toggle("is-new", one.hidden && three.includes(one));
    one.hidden = !three.includes(one);
  }
  $("[data-three]").prepend(...three);
  other.hidden = picks.some((pick) => pick.dataset.pick === name);
  $("[data-all]").hidden = !other.hidden;
}
// In het weekend zelf staat deze keuze er niet.
$('[data-pick="weekend"]').parentNode.hidden = weekday === 0 || weekday === 6;
for (const pick of picks) pick.addEventListener("click", () => {
  const on = toggle(pick), row = pick.closest("ul");
  for (const one of picks) if (one !== pick) toggle(one, false);
  if (pick.offsetLeft + pick.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollTo({ left: row.scrollWidth, behavior: calm.matches ? "auto" : "smooth" });
  send("web_demo_tapped", { demo: "drie_uitjes", keuze: on ? pick.dataset.pick : "uit" });
  show(on ? pick.dataset.pick : "start");
});
other.addEventListener("click", () => {
  send("web_demo_tapped", { demo: "andere_drie" });
  show(showing === "andere" ? "start" : "andere");
});
// De foto's van de andere uitjes komen binnen als de rest van de pagina er is.
addEventListener("load", () => { for (const outing of outings) if ($("img", outing)) $("img", outing).loading = "eager"; });

const reminder = $("[data-reminder]");
let gone = 0;
for (const plus of $$("[data-ik-ga]")) plus.addEventListener("click", () => {
  const on = toggle(plus), outing = plus.closest("li"), [title, , place] = $$("p", outing).map((line) => line.textContent);
  send("web_demo_tapped", { demo: "ik_ga", on });
  clearTimeout(gone);
  reminder.classList.remove("is-in");
  if (!on) return;
  // Zoals de app het doet: je krijgt een melding voor wat je gaat doen, vandaag nog of de avond ervoor.
  gone = setTimeout(() => {
    const today = outing.dataset.day === "0";
    reminder.innerHTML = `<img src="/app-icon.png" width="40" height="40" alt=""><p>${today ? "" : "<small>De avond ervoor</small>"}<b>${title}</b><span>${today ? "Vandaag" : "Morgen"} om ${outing.at.slice(-5)} · ${place.split(" · ")[0]}</span></p>`;
    reminder.classList.add("is-in");
    gone = setTimeout(() => reminder.classList.remove("is-in"), 4500);
  }, 600);
});

// ---------------------------------------------------------------- waar heb je zin in
const photos = $$("[data-mood-photo]"), rows = $$("[data-mood-row]");
for (const button of $$("[data-mood]")) button.addEventListener("click", async () => {
  if (button.getAttribute("aria-pressed") === "true") return;
  const mood = button.dataset.mood, photo = photos.find((one) => one.dataset.moodPhoto === mood);
  for (const other of $$("[data-mood]")) toggle(other, other === button);
  send("web_demo_tapped", { demo: "zin", mood });
  for (const row of rows) { row.hidden = row.dataset.moodRow !== mood; row.classList.toggle("is-new", !row.hidden); }
  // Eerst helemaal geladen, dan pas in beeld. Kiest iemand intussen iets anders, dan telt dat.
  await loaded(photo);
  if (button.getAttribute("aria-pressed") === "true") swap(photos, photo);
});
// De andere foto's komen alvast binnen als dit deel in de buurt van het scherm is.
whenSeen($$("[data-moods]"), 0, () => { for (const photo of photos) $("img", photo).loading = "eager"; });
for (const button of $$("[data-plus]")) button.addEventListener("click", () => send("web_demo_tapped", { demo: "plus", on: toggle(button) }));

// ---------------------------------------------------------------- je eigen plek
placePicker({ list: $("[data-short]"), first: "utrecht" });
