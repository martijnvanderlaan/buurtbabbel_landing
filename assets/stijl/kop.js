/*
 * De balk bovenin, op elke pagina: het menu op een telefoon en het logo.
 *
 * Het menu is een <details> en werkt ook zonder dit script. Dit script sluit het als je ernaast tikt, een link kiest of op
 * Escape drukt.
 *
 * Het logo praat even: de drie stippen gaan op en neer alsof iemand typt, en de middelste landt als speld. Eén keer als je de
 * site binnenkomt, en als je het aanwijst. Het grote logo onderaan doet het als je het ziet. De beweging zelf staat in
 * tools/stijl/site.css; wie minder beweging wil, ziet het logo stil.
 */
(() => {
  "use strict";

  const menu = document.querySelector(".top-menu");
  if (menu) {
    const panel = menu.querySelector(".top-panel");
    document.addEventListener("click", ({ target, clientY }) => {
      if (!menu.open) return;
      // Het waas onder het menu hoort bij het vlak zelf: daar tikken is ernaast tikken.
      const beside = !menu.contains(target) || (target === panel && clientY > panel.getBoundingClientRect().bottom);
      if (beside || target.closest("a")) menu.open = false;
    });
    document.addEventListener("keydown", ({ key }) => {
      if (key !== "Escape" || !menu.open) return;
      menu.open = false;
      menu.querySelector("summary").focus();
    });
    menu.addEventListener("focusout", ({ relatedTarget }) => {
      if (relatedTarget && !menu.contains(relatedTarget)) menu.open = false;
    });
  }

  if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  function talk(mark) {
    mark.classList.add("is-talking");
  }
  document.addEventListener("animationend", ({ animationName, target }) => {
    if (animationName === "bb-land") target.closest(".bb-wordmark").classList.remove("is-talking");
  });
  const brand = document.querySelector(".top-brand");
  const mark = brand?.querySelector(".bb-wordmark");
  if (mark) {
    brand.addEventListener("pointerenter", ({ pointerType }) => pointerType === "mouse" && talk(mark));
    // Wie van een andere pagina van ons komt, heeft het al gezien.
    const arrived = performance.getEntriesByType("navigation")[0]?.type === "navigate" && !document.referrer.startsWith(`${location.origin}/`);
    if (arrived) setTimeout(talk, 500, mark);
  }
  const big = document.querySelector(".foot-mark");
  if (big) {
    const watcher = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      watcher.disconnect();
      talk(big);
    }, { threshold: 0.6 });
    watcher.observe(big);
  }
})();
