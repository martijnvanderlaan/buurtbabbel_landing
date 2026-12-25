// /bekendmakingen: je kiest een onderwerp en ziet wat zo'n officiële tekst betekent (assets/site/omzet.js). Zoeken op plek doet
// places.js: wie een plek kiest, komt uit bij wat er daar in de straat verandert.

import { $, choices, send } from "/assets/site/site.js?v=6134dcc7f6";
import { turnIn } from "/assets/site/omzet.js?v=64fa74a422";
import "/assets/site/toestel.js?v=1abe95b366";

const list = $("[data-topics]"), turn = turnIn(list.closest("section"));
choices(list, (index) => {
  turn.show(index);
  send("web_demo_tapped", { demo: "onderwerp", topic: index });
});
