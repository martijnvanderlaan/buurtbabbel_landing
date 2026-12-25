// De homepage: de voorbeelden die het echt doen en wat er op je eigen plek te doen is. De downloadknoppen en het meten staan
// in assets/site/site.js. Zonder dit script staat alles er ook; dan opent elke knop gewoon zijn link.

import { $, $$, send, toggle, whenSeen } from "/assets/site/site.js?v=442a9036c3";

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
/** Laat van een groep alleen [wanted] zien. De nieuwe ligt bovenop en komt op, de oude gaat pas daarna weg. */
function swap(all, wanted) {
  for (const one of all) one.classList.remove("is-new");
  const old = all.filter((one) => !one.hidden && one !== wanted);
  const isPhoto = "moodPhoto" in wanted.dataset;
  if (isPhoto) wanted.parentNode.insertBefore(wanted, $(".view-app", wanted.parentNode));
  wanted.hidden = false;
  wanted.classList.add("is-new");
  if (isPhoto) setTimeout(() => { for (const one of old) if (one !== all.now) one.hidden = true; }, 340);
  else for (const one of old) one.hidden = true;
  all.now = wanted;
}
const photos = $$("[data-mood-photo]"), rows = $$("[data-mood-row]");
const imageOf = (photo) => photo.matches("img") ? photo : $("img", photo);
for (const button of $$("[data-mood]")) button.addEventListener("click", async () => {
  if (button.getAttribute("aria-pressed") === "true") return;
  const mood = button.dataset.mood, photo = photos.find((one) => one.dataset.moodPhoto === mood);
  for (const other of $$("[data-mood]")) toggle(other, other === button);
  send("web_demo_tapped", { demo: "zin", mood });
  swap(rows, rows.find((one) => one.dataset.moodRow === mood));
  // Eerst helemaal geladen, dan pas in beeld. Kiest iemand intussen iets anders, dan telt dat.
  await imageOf(photo).decode().catch(() => {});
  if (button.getAttribute("aria-pressed") === "true") swap(photos, photo);
});
// De andere foto's komen alvast binnen als dit deel in de buurt van het scherm is.
whenSeen($$("[data-moods]"), 0, () => { for (const photo of photos) imageOf(photo).loading = "eager"; });
for (const button of $$("[data-plus]")) button.addEventListener("click", () => send("web_demo_tapped", { demo: "plus", on: toggle(button) }));

// ---------------------------------------------------------------- je eigen plek
// places.js zoekt mee terwijl je typt. Wie een plek kiest, ziet hier meteen wat er te doen is (kort.php), zonder de pagina
// te verlaten. Lukt dat niet, dan brengt de link je gewoon naar de buurtpagina.
const list = $("[data-short]"), hits = $("[data-hits]"), field = $("#q");
let asked = 0;
async function showPlace(path) {
  const mine = ++asked;
  const answer = await fetch(`/kort.php?plek=${encodeURIComponent(path)}`).catch(() => null);
  if (mine !== asked) return true;
  if (!answer?.ok) return false;
  list.innerHTML = await answer.text();
  list.hidden = false;
  list.classList.remove("is-new"); void list.offsetWidth; list.classList.add("is-new");
  return true;
}
hits.addEventListener("click", async (event) => {
  const link = event.target.closest("a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const path = new URL(link.href).pathname.slice(1);
  send("web_demo_tapped", { demo: "plek", place: path });
  field.value = link.firstChild.textContent.trim();
  hits.hidden = true;
  $(".search-status").textContent = "";
  field.blur();
  if (!await showPlace(path)) location.href = link.href;
});
hits.closest("form").addEventListener("submit", (event) => {
  const first = $("a", hits);
  if (!first || hits.hidden) return;
  event.preventDefault();
  first.click();
});
// Wie nog niets koos, ziet een voorbeeld dat ook echt is.
whenSeen([$("#jouw-buurt")], 0, () => { if (!asked) showPlace("utrecht"); });
