/*
 * Buurtpagina's, /in-de-buurt en "niet gevonden". Alles werkt ook zonder dit script: elke regel is een
 * link, openklappen doet de browser en zoeken gaat dan via de server. Dit script voegt toe:
 *
 * - de knop die op een telefoon de app opent, en de knop om de pagina te delen;
 * - meezoeken terwijl je typt, en de plekken het dichtst bij jou. Je locatie blijft in je browser;
 * - tellen welk soort regel mensen openen (share.js doet het meten zelf).
 */
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const send = (event, props) => window.bbSend?.(event, props);

  // ---------------------------------------------------------------- app en delen
  // share.js heeft de grote knop al op dit toestel afgestemd. De kleine rechtsboven doet op een telefoon
  // hetzelfde en wijst op een computer naar de kaart met de QR-code.
  const open = $("#bb-open");
  const openTop = $("#bb-open-top");
  if (open && openTop && window.bbPlatform && window.bbPlatform !== "desktop") openTop.href = open.href;

  const share = $("#bb-share");
  if (share && (navigator.share || navigator.clipboard)) {
    const button = share.querySelector("button");
    const done = share.querySelector("[role=status]");
    share.hidden = false;
    button.addEventListener("click", async () => {
      const url = `${button.dataset.url}?via=deel`;
      send("web_cta_clicked", { cta: "share_page" });
      try {
        if (navigator.share) {
          await navigator.share({ title: button.dataset.title, url });
        } else {
          await navigator.clipboard.writeText(url);
          done.textContent = "Link gekopieerd";
          setTimeout(() => (done.textContent = ""), 4000);
        }
      } catch {
        // Iemand sluit het deelmenu, of de browser geeft geen toegang tot het klembord.
      }
    });
  }

  document.addEventListener("click", (event) => {
    const row = event.target.closest?.("a[data-row]");
    if (row) send("place_row_opened", { block: row.dataset.row, target_host: row.host || null });
  });

  // ---------------------------------------------------------------- zoeken op plek
  const form = $("[data-place-search]");
  if (!form) return;
  const input = form.querySelector("input[type=search]");
  const results = form.querySelector("[data-hits]");
  const status = form.querySelector("[role=status]");
  const nearButton = form.querySelector("[data-near]");

  let places = null;
  const load = () =>
    (places ??= fetch("/assets/places/plekken.json?v=c8f26aba8f")
      .then((answer) => (answer.ok ? answer.json() : Promise.reject(new Error(answer.status))))
      .then((rows) => rows.map(([path, name, where, latitude, longitude]) => ({ path, name, where, latitude, longitude, key: searchKey(name) })))
      .catch(() => ((places = null), [])));

  /** Zoals bb_search_key in places/lib.php: kleine letters zonder accenten, streepjes en leestekens. */
  function searchKey(text) {
    return text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f'’‘]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\bst\b/g, "sint")
      .trim();
  }

  function rank(key, wanted) {
    const bare = key.replace(/^(de|het|den|s) /, "");
    if (key === wanted || bare === wanted) return 0;
    if (key.startsWith(wanted) || bare.startsWith(wanted)) return 1;
    if (` ${key}`.includes(` ${wanted}`)) return 2;
    return wanted.length >= 4 && key.includes(wanted) ? 3 : null;
  }

  function show(list, message) {
    results.replaceChildren(
      ...list.map(({ path, name, where }) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const small = document.createElement("span");
        link.href = `/${path}`;
        link.append(name, " ");
        small.textContent = where;
        link.append(small);
        item.append(link);
        return item;
      }),
    );
    results.hidden = list.length === 0;
    status.textContent = message;
  }

  let turn = 0;
  async function search() {
    const mine = ++turn;
    const wanted = searchKey(input.value);
    if (wanted.length < 2) return show([], "");
    const all = await load();
    if (mine !== turn || all.length === 0) return;
    const hits = all
      .map((place, order) => ({ place, order, rank: rank(place.key, wanted) }))
      .filter((hit) => hit.rank !== null)
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
      .slice(0, 8)
      .map((hit) => hit.place);
    show(hits, hits.length === 0 ? "Die plek kennen we niet. Probeer de naam van je stad of gemeente." : hits.length === 1 ? "1 plek gevonden" : `${hits.length} plekken gevonden`);
  }
  input.addEventListener("focus", load, { once: true });
  input.addEventListener("input", search);

  // Met de pijltjes van het veld naar de lijst en terug.
  form.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [...results.querySelectorAll("a")];
    const at = links.indexOf(document.activeElement);
    if (links.length === 0 || (at < 0 && document.activeElement !== input)) return;
    event.preventDefault();
    const next = at + (event.key === "ArrowDown" ? 1 : -1);
    (next < 0 ? input : links[Math.min(next, links.length - 1)]).focus();
  });

  // ---------------------------------------------------------------- het dichtst bij jou
  if (!nearButton || !navigator.geolocation) return;
  nearButton.hidden = false;
  nearButton.addEventListener("click", () => {
    status.textContent = "Even zoeken…";
    send("web_cta_clicked", { cta: "near_me" });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const all = await load();
        const squeeze = Math.cos((coords.latitude * Math.PI) / 180);
        const far = (place) => Math.hypot((place.longitude - coords.longitude) * squeeze, place.latitude - coords.latitude);
        const seen = new Set();
        const nearest = all
          .map((place) => ({ place, far: far(place) }))
          .sort((a, b) => a.far - b.far)
          .filter(({ place }) => !seen.has(place.path) && seen.add(place.path))
          .slice(0, 3)
          .map(({ place }) => place);
        if (all.length === 0) return show([], "Het lukt nu niet. Zoek op de naam van je plek.");
        show(nearest, "Dit is het dichtst bij jou:");
      },
      () => show([], "We krijgen je locatie niet. Zoek op de naam van je plek."),
      { maximumAge: 600000, timeout: 10000 },
    );
  });
})();
