// /bekendmakingen: je kiest een onderwerp en ziet wat zo'n officiële tekst betekent (assets/site/omzet.js). Zoeken op plek doet
// places.js: wie een plek kiest, komt uit bij wat er daar in de straat verandert.

import { $, $$, choices, send, whenSeen } from "/assets/site/site.js?v=176c1af1eb";
import { turnIn } from "/assets/site/omzet.js?v=df31b2efbf";
import "/assets/site/toestel.js?v=ce7eea2dbe";

const list = $("[data-topics]"), turn = turnIn(list.closest("section"));
choices(list, (index) => {
  turn.show(index);
  send("web_demo_tapped", { demo: "onderwerp", topic: index });
});

// De lijn loopt langs de drie stappen als je ze ziet.
whenSeen($$("[data-road]"), 0.4, (road) => road.classList.add("is-in"));
