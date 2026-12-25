// De homepage: de voorbeelden die het echt doen en wat er op je eigen plek te doen is. De downloadknoppen en het meten staan
// in assets/site/site.js. Zonder dit script staat alles er ook; dan opent elke knop gewoon zijn link.

import { $, $$, loaded, send, swap, toggle, whenSeen } from "/assets/site/site.js?v=176c1af1eb";
import { placePicker } from "/assets/site/plek.js?v=8d50e0af03";

// ---------------------------------------------------------------- de telefoon bovenaan
const today = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
$("[data-today]").textContent = today[0].toUpperCase() + today.slice(1);

const going = $("[data-ik-ga]"), reminder = $("[data-reminder]");
let gone = 0;
going.addEventListener("click", () => {
  const on = toggle(going);
  $("span", going).textContent = on ? "Je gaat" : "Ik ga";
  send("web_demo_tapped", { demo: "ik_ga", on });
  clearTimeout(gone);
  reminder.classList.remove("is-in");
  if (!on) return;
  // Zoals de app het doet: je krijgt een melding voor wat je gaat doen.
  gone = setTimeout(() => {
    reminder.innerHTML = '<img src="/app-icon.png" width="40" height="40" alt=""><p><b>Buurtmaaltijd</b><span>Vandaag om 18:00 · Buurthuis</span></p>';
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
