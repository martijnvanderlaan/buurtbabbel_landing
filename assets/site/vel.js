// Een vel papier dat meeschrijft met wat je invult (.sheet in site.css): de brief, de code en het briefje voor in de bus.

import { $, calm } from "/assets/site/site.js?v=6134dcc7f6";

/** Wat je net invulde, licht even op: zo zie je waar het terechtkomt. */
export function flash(node) {
  if (calm.matches) return;
  for (const old of node.getAnimations()) old.cancel();
  const marker = getComputedStyle($(".sheet")).getPropertyValue("--marker");
  node.animate([{ backgroundColor: marker }, { backgroundColor: marker, offset: 0.5 }, { backgroundColor: "transparent" }], { duration: 1400, easing: "linear" });
}

/** [button] kopieert wat [text] teruggeeft, of doet niets als dat niets is. [paper] is waar het staat, en daarna komt [done]. */
export function copies(button, text, paper, done) {
  const label = button.textContent;
  let timer;
  button.addEventListener("click", async () => {
    const words = text();
    if (!words) return;
    try { await navigator.clipboard.writeText(words); }
    catch {
      // Zonder toestemming voor het klembord: selecteren wat er staat, dan kan het ook met de hand.
      getSelection().selectAllChildren(paper);
      if (!document.execCommand("copy")) return;
    }
    button.textContent = "Gekopieerd";
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = label; }, 2500);
    done();
  });
}
