// Dit loopt voordat je iets van een pagina ziet. Daarom staat het in de pagina zelf en niet in een bestand dat nog geladen moet worden:
// tools/site/build.mjs maakt er places/vast/begin.html van, zonder de uitleg, en zet dat in de <head>.

// Het toestel. De juiste downloadknop staat er dan meteen, en wat alleen met een script werkt ook (.with-script in assets/site/site.css).
document.documentElement.dataset.os = /android/i.test(navigator.userAgent) ? "android" : /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : "desktop";

// Wijst de link naar een deel verderop, dan tekent de browser pas als dat deel er is, en dan ook meteen op die plek. Anders zie je eerst het
// begin van de pagina, en dan een sprong. Op /afvalkalender staan je ophaaldagen achter het #, en daar is niets om op te wachten.
if (/^#[\w-]+$/.test(location.hash)) {
  document.head.append(Object.assign(document.createElement("link"), { rel: "expect", href: location.hash, blocking: "render" }));
  // Uit zichzelf schuift de browser een paar beelden te laat. Kom je terug of laad je opnieuw, dan kiest hij de plek waar je was.
  if (performance.getEntriesByType("navigation")[0]?.type === "navigate") addEventListener("pagereveal", () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }), { once: true });
}

// De foto bij de link die je volgt, groeit naar de foto bovenaan de volgende pagina, of naar die van het deel waar de link heen gaat. Ga je
// terug, dan gaat hij ook terug. De beweging staat in tools/stijl/site.css; hier kiezen we welke foto het is, en die moet in beeld zijn.
(() => {
  let named, followed;
  const photoIn = (view) => view?.querySelector("picture:not([hidden]) img");
  const forget = () => named?.style.removeProperty("view-transition-name");
  function grow(transition, other, ready = () => true) {
    forget();
    transition?.ready.catch(() => {}); // slaat Safari een overgang over, dan meldt het dat als een fout
    if (!transition || !other) return;
    const path = new URL(other).pathname, there = document.getElementById(location.hash.slice(1));
    const beside = [...document.querySelectorAll("main a")]
      .filter((link) => link.host === location.host && link.pathname === path)
      .map((link) => link.closest("article, section")?.querySelector(".view"));
    named = [there?.querySelector(".view"), ...beside, document.querySelector(".view")].find((view) => {
      const { top, bottom } = view?.getBoundingClientRect() ?? {};
      return bottom > 150 && top < innerHeight - 100 && ready(photoIn(view));
    });
    named?.style.setProperty("view-transition-name", "foto");
    transition.finished.then(forget, forget);
  }

  // Een oudere Safari zegt niet waar je heen gaat of vandaan komt. Dan weten we het van je tik, en van waar de browser zegt dat je was.
  addEventListener("click", ({ target }) => { followed = target.closest?.("a")?.href; }, true);
  addEventListener("pageswap", ({ viewTransition, activation }) => grow(viewTransition, activation?.entry?.url ?? followed, (photo) => photo?.naturalWidth));
  addEventListener("pagereveal", ({ viewTransition }) => {
    // Moet de browser een pagina bij teruggaan opnieuw laden, dan staat hij nog niet op de plek waar je was.
    if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
    grow(viewTransition, globalThis.navigation?.activation?.from?.url ?? document.referrer);
    // Is de nieuwe foto nog onderweg, dan blijft de vorige staan tot hij er is. Zo zie je nooit een leeg vlak.
    const photo = photoIn(named);
    if (photo && !photo.complete) viewTransition.ready.then(() => {
      const fade = document.getAnimations().filter(({ effect }) => effect.pseudoElement === "::view-transition-new(foto)");
      for (const one of fade) one.pause();
      Promise.race([photo.decode(), new Promise((done) => setTimeout(done, 1200))]).catch(() => {}).then(() => { for (const one of fade) one.play(); });
    }, () => {});
  });
})();
