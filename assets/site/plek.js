// Je eigen plek kiezen en meteen zien wat er te doen is, zonder de pagina te verlaten. Voor de homepage en /activiteiten.
// places.js zoekt mee terwijl je typt; de drie regels komen van kort.php. Lukt dat niet, dan brengt de link je naar de buurtpagina.

import { $, send } from "/assets/site/site.js?v=6134dcc7f6";

/**
 * Haalt op wat er in [path] te doen is, met een [kind] alleen die soort, en zet het in [list]. De oude regels blijven staan tot de
 * nieuwe er zijn. Met [later] bepaalt wie het vraagt wanneer ze in beeld komen. Geeft false als het niet lukt.
 */
export async function fill(list, path, kind = "", later = (put) => put()) {
  const mine = list.asked = (list.asked ?? 0) + 1;
  const answer = await fetch(`/kort.php?plek=${encodeURIComponent(path)}${kind && `&soort=${kind}`}`).catch(() => null);
  const html = answer?.ok ? await answer.text().catch(() => null) : null;
  if (mine !== list.asked) return true; // er is intussen iets anders gekozen
  if (html === null) return false;
  later(() => {
    list.innerHTML = html;
    list.hidden = false;
    list.classList.remove("is-new"); void list.offsetWidth; list.classList.add("is-new");
  });
  return true;
}

/**
 * Koppelt het zoekveld aan een lijst. [chosen] hoort welke plek iemand koos; [first] is wat er staat zolang niemand iets koos. Dat komt
 * meteen na het laden binnen, voordat je erbij bent: de rest van de pagina schuift dan niet onder je weg.
 */
export function placePicker({ list, first, chosen = () => {} }) {
  const hits = $("[data-hits]"), field = $("#q"), form = hits.closest("form");
  let touched = false;
  hits.addEventListener("click", async (event) => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    touched = true;
    const path = new URL(link.href).pathname.slice(1);
    send("web_demo_tapped", { demo: "plek", place: path });
    field.value = link.firstChild.textContent.trim();
    hits.hidden = true;
    $(".search-status").textContent = "";
    field.blur();
    chosen(path);
    if (!await fill(list, path)) location.href = link.href;
  });
  form.addEventListener("submit", (event) => {
    const link = $("a", hits);
    if (!link || hits.hidden) return;
    event.preventDefault();
    link.click();
  });
  const begin = () => { if (!touched) fill(list, first); };
  if (first && document.readyState === "complete") begin();
  else if (first) addEventListener("load", begin, { once: true });
}
