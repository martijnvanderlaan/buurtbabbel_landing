/*
 * Drie uitjes om uit te kiezen (kies.php): "Deze" zet je antwoord klaar om terug te sturen. Op een telefoon kies je daarna
 * zelf de chat, op een computer staat het op het klembord. Zonder dit script is de knop er niet, en typ je het zelf.
 *
 * We tellen dat er gekozen is, en niet wat het werd.
 */
(() => {
  "use strict";

  const cards = [...document.querySelectorAll(".choice-card")];
  for (const card of cards) {
    const button = card.querySelector("[data-answer]");
    if (!button) continue;
    const done = card.querySelector("[role=status]");
    const answer = button.dataset.answer;
    button.hidden = false;
    button.addEventListener("click", async () => {
      window.bbSend?.("web_cta_clicked", { cta: "choose" });
      for (const other of cards) {
        other.classList.toggle("is-mine", other === card);
        const said = other.querySelector("[role=status]");
        if (said) said.textContent = "";
      }
      if (navigator.share && window.bbPlatform !== "desktop") {
        try {
          await navigator.share({ text: answer });
          return;
        } catch (error) {
          if (error.name === "AbortError") return; // het deelmenu weer dichtgedaan
        }
      }
      try {
        await navigator.clipboard.writeText(answer);
        done.textContent = "Gekopieerd. Plak het in jullie chat.";
      } catch {
        done.classList.add("is-answer");
        done.textContent = `Stuur dit terug: ${answer}`;
      }
    });
  }
})();
