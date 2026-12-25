// De voorbeeldbuurt speelt op donderdag 23 september 2027. De klok van de app loopt vanaf 09:41 op die dag gewoon door.
(() => {
  const Echt = Date;
  const verschil = new Echt(2027, 8, 23, 9, 41).getTime() - Echt.now();
  globalThis.Date = class extends Echt {
    constructor(...delen) { delen.length ? super(...delen) : super(Echt.now() + verschil); }
    static now() { return Echt.now() + verschil; }
  };
  const thema = new URLSearchParams(location.search).get("thema");
  if (thema) document.documentElement.className = thema;
})();
