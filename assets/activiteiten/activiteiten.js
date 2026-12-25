// /activiteiten: je kiest een plek en een soort, en ziet wat er dan te doen is. De regels komen van kort.php. Zonder dit script
// staat er een voorbeeld, en brengen het zoekveld en de links je naar de buurtpagina.

import { $, $$, choices, loaded, send, swap, whenSeen } from "/assets/site/site.js?v=6134dcc7f6";
import { fill, placePicker } from "/assets/site/plek.js?v=1705ca3cf9";
import "/assets/site/toestel.js?v=1abe95b366";

const part = $("[data-kinds]"), photos = $$("[data-kind]", part), list = $("[data-kind-list]");
let place = "utrecht", kind = photos[0].dataset.kind;

placePicker({
  list: $("[data-short]"),
  chosen(path) {
    place = path;
    fill(list, place, kind);
  },
});

choices($("[data-kind-choice]"), async (index) => {
  const photo = photos[index];
  if (photo.dataset.kind === kind) return;
  kind = photo.dataset.kind;
  send("web_demo_tapped", { demo: "soort", kind, place });
  // De foto en de regels wisselen samen, als allebei er zijn.
  const [answer] = await Promise.all([fetchKind(), loaded(photo)]);
  if (photo.dataset.kind !== kind) return;
  swap(photos, photo);
  answer();
});
/** Haalt de regels alvast op en geeft terug hoe ze op de kaart komen. */
async function fetchKind() {
  let show = () => {};
  await fill(list, place, kind, (put) => { show = put; });
  return show;
}

// De andere foto's komen alvast binnen als dit deel in de buurt van het scherm is.
whenSeen([part], 0, () => { for (const photo of photos) $("img", photo).loading = "eager"; });
