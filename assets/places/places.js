/*
 * Buurtpagina's, /in-de-buurt en "niet gevonden". Alles werkt ook zonder dit script: elke regel is een
 * link, openklappen doet de browser en zoeken gaat dan via de server. Dit script voegt toe:
 *
 * - de knop die op een telefoon de app opent, en de knop om de pagina te delen;
 * - meezoeken terwijl je typt, en de plekken het dichtst bij jou. Je locatie blijft in je browser;
 * - na "Even geen lijst" de pagina laden zodra de server weer antwoordt;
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

  // /<plek>/delen en /<plek>/poster: een tekst kopiëren en printen.
  for (const button of document.querySelectorAll("[data-copy]")) {
    const text = document.getElementById(button.dataset.copy);
    const done = document.createElement("span");
    done.className = "copy-done";
    done.setAttribute("role", "status");
    button.after(done);
    button.hidden = false;
    button.addEventListener("click", async () => {
      send("web_cta_clicked", { cta: button.dataset.copy.replace("tekst-", "copy_") });
      try {
        await navigator.clipboard.writeText(text.innerText);
        done.textContent = "Gekopieerd";
      } catch {
        // Geen toegang tot het klembord: dan staat de tekst alvast geselecteerd.
        getSelection().selectAllChildren(text);
        done.textContent = "Kopieer de geselecteerde tekst";
      }
      setTimeout(() => (done.textContent = ""), 5000);
    });
  }
  const print = $("[data-print]");
  if (print) {
    print.hidden = false;
    print.addEventListener("click", () => {
      send("web_cta_clicked", { cta: "poster_print" });
      window.print();
    });
  }

  document.addEventListener("click", (event) => {
    const row = event.target.closest?.("a[data-row]");
    if (row) send("place_row_opened", { block: row.dataset.row, target_host: row.host || null });
  });

  // "Even geen lijst": rustig navragen, vijf minuten lang. Eerst kijken en dan pas laden, zodat er niets knippert.
  const again = $("[data-again]");
  if (again) {
    again.textContent = "Laat deze pagina open, dan komt de lijst vanzelf.";
    let left = 30;
    const ask = async () => {
      const answer = await fetch(location.href, { cache: "no-store" }).catch(() => null);
      if (answer?.ok) return location.reload();
      if (--left > 0) return setTimeout(ask, 10000);
      again.textContent = "Het duurt langer dan gewoonlijk. Probeer het later nog eens.";
    };
    setTimeout(ask, 10000);
  }

  // ---------------------------------------------------------------- zoeken op plek
  const form = $("[data-place-search]");
  if (!form) return;
  const input = form.querySelector("input[type=search]");
  const results = form.querySelector("[data-hits]");
  const status = form.querySelector("[role=status]");
  const nearButton = form.querySelector("[data-near]");

  /** Een lijst die pas komt als hij nodig is. Lukt het niet, dan probeert de volgende letter het opnieuw. */
  function once(address, shape) {
    let list = null;
    return () =>
      (list ??= fetch(address)
        .then((answer) => (answer.ok ? answer.json() : Promise.reject(new Error(answer.status))))
        .then(shape)
        .catch(() => (list = null)));
  }
  const load = once("/assets/places/plekken.json?v=7f32b0dd28", (rows) =>
    rows.map(([path, name, where, latitude, longitude, kind]) => ({ path, name, where, latitude, longitude, kind, key: searchKey(name) })),
  );
  const loadPostcodes = once("/assets/places/postcodes.json?v=3a2e61b05f", (table) => table);
  const loadDistricts = once("/assets/places/wijken.json?v=a3905301dc", (rows) => rows.map(([path, name, kind = "wijk"]) => ({ path, name, kind, key: searchKey(name) })));
  /** De plek met een eigen pagina. In de lijst staan die vóór de namen die naar een andere plek wijzen. */
  const pageOf = (all, path) => all.find((place) => place.path === path);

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
        link.href = `/${path}${form.dataset.tail ?? ""}`; // "#nieuws" of "/delen": waar op de pagina van die plek je uitkomt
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

  /** "wijk in Amersfoort", en van een buurt ook in welke stad die wijk ligt: "buurt in De Pijp, Amsterdam". */
  const whereIs = (kind, page) => `${kind} in ${page?.name}${kind === "buurt" ? `, ${page?.where}` : ""}`;

  const ranked = (list, wanted) =>
    list
      .map((place, order) => ({ place, order, rank: rank(place.key, wanted) }))
      .filter((hit) => hit.rank !== null)
      .sort((a, b) => a.rank - b.rank || a.order - b.order);

  const withoutArticle = (name) => name.replace(/^(de|het|den|s) /, "");
  const isGood = (hits) => hits.some((hit) => hit.rank < 2);
  const byRank = (hits) => hits.sort((a, b) => a.rank - b.rank);

  /** Wat bij een woord past, het beste eerst, in heel het land of in één plaats. */
  async function matches(all, wanted, town = "") {
    const here = ({ path }) => town === "" || path === town || path.startsWith(`${town}/`);
    const hits = ranked(all.filter(here), wanted);
    // "Kattenbroek" en "Gerard Doubuurt" hebben geen eigen pagina. Die lijst komt erbij als geen plaats zo heet of zo begint.
    // Een wijk telt daarbij niet: de Rivierenbuurt van Amsterdam heeft er een, die van Groningen niet.
    if (wanted.length < 4 || isGood(hits.filter(({ place }) => place.kind !== "wijk" && place.kind !== "deel"))) return hits;
    const districts = ranked(((await loadDistricts()) ?? []).filter(here), wanted);
    const found = districts.map(({ place: { path, name, kind }, rank }) => ({ rank, place: { path, name, where: whereIs(kind, pageOf(all, path)), other: true } }));
    return byRank([...hits, ...found]);
  }

  /** "Amsterdam Noord" en "Lombok in Utrecht": wat in die plaats zo heet, dan de plaats zelf, dan wat erop lijkt. */
  async function inTown(all, wanted) {
    const [town] = all
      .filter(({ key, kind }) => (kind === undefined || kind === "dorp") && (wanted.startsWith(`${key} `) || wanted.endsWith(` ${key}`)))
      .sort((a, b) => (a.kind === "dorp") - (b.kind === "dorp") || b.key.length - a.key.length);
    if (!town) return [];
    const rest = wanted.startsWith(`${town.key} `) ? wanted.slice(town.key.length + 1) : wanted.slice(0, -town.key.length - 1).replace(/ in$/, "");
    const word = withoutArticle(rest);
    const inside = word.length < 2 ? [] : await matches(all, word, town.path);
    return [...inside.filter((hit) => hit.rank === 0), { rank: 1, place: { ...town, other: true } }, ...inside.filter((hit) => hit.rank > 0)];
  }

  /** Halverwege "Lombok in Utrecht", en bij "jordaan amst": wat zo heet, in een plaats die zo begint. */
  async function halfway(all, wanted) {
    const words = wanted.split(" ");
    for (let n = words.length - 1; n > 0; n--) {
      const word = withoutArticle(words.slice(0, n).join(" ")).replace(/ in$/, "");
      const town = words.slice(n).join(" ").replace(/^in?$/, "");
      const isThere = ({ place: { path } }) => [path, path.split("/")[0]].some((page) => pageOf(all, page)?.key.startsWith(town));
      const hits = word.length < 2 ? [] : (await matches(all, word)).filter(isThere);
      if (hits.length > 0) return hits;
    }
    return [];
  }

  let turn = 0;
  async function search() {
    const mine = ++turn;
    if (/^\s*\d/.test(input.value)) return searchPostcode(mine);
    const wanted = searchKey(input.value);
    if (wanted.length < 2) return show([], "");
    const all = await load();
    if (mine !== turn || !all) return;
    let hits = await matches(all, wanted);
    // Wie "de Jordaan" typt, bedoelt Jordaan.
    const word = withoutArticle(wanted);
    if (word !== wanted && word.length > 1 && !isGood(hits)) hits = byRank([...(await matches(all, word)), ...hits]);
    if (!isGood(hits.filter(({ place }) => !place.other))) hits = byRank([...(await inTown(all, wanted)), ...hits]);
    if (hits.length === 0) hits = await halfway(all, wanted);
    if (mine !== turn) return;
    // "Oude Pijp" en "Nieuwe Pijp" geven dezelfde pagina: dan is één genoeg.
    const seen = new Set();
    hits = hits.filter(({ place: { path, name, other } }) => {
      const isNew = !seen.has(other ? path : `${path} ${name}`);
      seen.add(path).add(`${path} ${name}`);
      return isNew;
    });
    const shown = hits.slice(0, 8).map((hit) => hit.place);
    show(shown, shown.length === 0 ? "Die plek kennen we niet. Probeer de naam van je gemeente of je postcode." : shown.length === 1 ? "1 plek gevonden" : `${shown.length} plekken gevonden`);
  }

  const postcodeIn = (text) => /^\s*([1-9]\d{3})\s*[a-z]{0,2}\s*$/i.exec(text)?.[1];

  async function searchPostcode(mine) {
    const digits = postcodeIn(input.value);
    if (!digits) return show([], input.value.trim().length < 4 ? "" : "Een postcode is vier cijfers en twee letters, zoals 3021 AB.");
    const [all, table] = await Promise.all([load(), loadPostcodes()]);
    if (mine !== turn || !all || !table) return;
    const hits = (table[digits] ?? []).map((path) => pageOf(all, path)).filter(Boolean);
    show(hits, hits.length === 0 ? "Die postcode kennen we niet. Zoek op de naam van je stad of gemeente." : `Bij postcode ${digits}:`);
  }
  input.addEventListener("focus", load, { once: true });
  input.addEventListener("input", search);
  // Wie op Zoek drukt, stuurt ons de cijfers van een postcode en niet de letters: die zeggen in welke straat.
  form.addEventListener("submit", () => (input.value = postcodeIn(input.value) ?? input.value));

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
        if (!all) return show([], "Het lukt nu niet. Zoek op de naam van je plek.");
        const squeeze = Math.cos((coords.latitude * Math.PI) / 180);
        const far = (place) => Math.hypot((place.longitude - coords.longitude) * squeeze, place.latitude - coords.latitude);
        const seen = new Set();
        const nearest = all
          .map((place) => ({ place, far: far(place) }))
          .sort((a, b) => a.far - b.far)
          .filter(({ place }) => !seen.has(place.path) && seen.add(place.path))
          .slice(0, 3)
          .map(({ place }) => place);
        show(nearest, "Dit is het dichtst bij jou:");
      },
      () => show([], "We krijgen je locatie niet. Zoek op de naam van je plek."),
      { maximumAge: 600000, timeout: 10000 },
    );
  });
})();
