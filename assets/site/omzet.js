// Van een lange tekst naar wat er staat: het belangrijke wordt gemarkeerd, glijdt naar zijn plek en staat er dan in gewone woorden.
//
// Het begint vanzelf als je het ziet, en daarna kies je zelf wat je leest. Wie minder beweging wil, kiest meteen zelf. Zonder dit
// script staan de lange tekst en de gewone woorden onder elkaar.

import { $, $$, calm, send, toggle, whenSeen } from "/assets/site/site.js?v=176c1af1eb";

const GLIDE = "cubic-bezier(.3, 0, .1, 1)";
const wait = (time) => new Promise((done) => setTimeout(done, time));

class Turn {
  constructor(root) {
    this.root = root;
    this.cards = $$(".turn-card", root);
    this.picks = $$(".turn-pick button", root);
    this.now = this.cards[0];
    this.turn = 0; // elke keuze telt: wat nog liep van een vorige, stopt dan
    this.picks.forEach((button, index) => button.addEventListener("click", () => {
      this.turn++;
      this.read(index === 1);
      send("web_demo_tapped", { demo: "omzet", plain: index === 1 });
    }));
    if (!calm.matches) whenSeen([this.now], 0.75, () => { if (!this.turn) this.play(700, 130, 600); });
  }

  /** Markeert wat ertoe doet, wacht even en laat dan de gewone woorden zien. */
  async play(before, each, after) {
    const mine = ++this.turn, card = this.now, marks = $$("mark", card);
    await wait(before);
    if (mine !== this.turn) return;
    marks.forEach((mark, index) => { mark.style.transitionDelay = `${index * each}ms`; });
    card.classList.add("is-marked");
    await wait(marks.length * each + after);
    if (mine === this.turn) this.read(true);
  }

  /** Laat de gewone woorden zien, of de lange tekst. */
  read(plain) {
    const card = this.now, words = $(".turn-to", card), text = $(".turn-from", card);
    this.picks.forEach((button, index) => toggle(button, (index === 1) === plain));
    if (card.classList.contains("is-plain") === plain) return;
    // Eerst meten waar alles staat, dan pas iets veranderen.
    const { right } = text.getBoundingClientRect();
    const pairs = $$("[data-part]", words).map((to) => {
      const from = $(`mark[data-part="${to.dataset.part}"]`, text);
      return { to, at: to.getBoundingClientRect(), start: from?.getClientRects()[0], small: from ? parseFloat(getComputedStyle(from).fontSize) / parseFloat(getComputedStyle(to).fontSize) : 1 };
    });
    card.classList.add("is-marked");
    card.classList.toggle("is-plain", plain);
    if (calm.matches) return;
    const [come, go] = plain ? [words, text] : [text, words];
    go.animate([{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "visible" }], { duration: 200, easing: "linear" });
    if (!plain) { come.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "linear" }); return; }
    const marker = getComputedStyle(card).getPropertyValue("--marker");
    pairs.forEach(({ to, at, start, small }, index) => {
      if (!start) return;
      to.animate([
        { opacity: 0, transform: `translate(${Math.min(start.left, right - at.width * small) - at.left}px, ${start.top - at.top}px) scale(${small})`, backgroundColor: marker },
        { opacity: 1, offset: 0.3, backgroundColor: marker },
        { opacity: 1, transform: "none", backgroundColor: "transparent" },
      ], { duration: 600, delay: index * 60, easing: GLIDE, fill: "backwards" });
    });
    // Wat er in de lange tekst niet stond, komt er als laatste bij: de woorden links, de lijnen en de rest van een zin.
    const late = { duration: 300, delay: 420, easing: "linear", fill: "backwards" };
    for (const label of $$("dt", words)) label.animate([{ opacity: 0 }, { opacity: 1 }], late);
    for (const line of $$("dl > div", words)) line.animate([{ borderTopColor: "transparent" }, {}], late);
    for (const rest of $$(".turn-short, .bb-meta", words)) rest.animate([{ color: "transparent" }, {}], late);
  }

  /** Neemt een andere tekst. Je ziet hem even zoals hij is, en dan wat er staat. */
  show(index) {
    const next = this.cards[index], old = this.now;
    if (next === old) return;
    this.turn++;
    const plain = old.classList.contains("is-plain");
    this.now = next;
    for (const card of this.cards) card.classList.toggle("is-now", card === next);
    if (calm.matches) { next.classList.toggle("is-plain", plain); return; }
    next.classList.remove("is-plain", "is-marked");
    this.picks.forEach((button, at) => toggle(button, at === 0));
    old.animate([{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "visible" }], { duration: 200, easing: "linear" });
    next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "linear" });
    this.play(120, 70, 480);
  }
}

const turns = new Map($$("[data-turn]").map((root) => [root, new Turn(root)]));
export const turnIn = (part) => turns.get($("[data-turn]", part));
