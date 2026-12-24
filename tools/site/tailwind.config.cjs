/**
 * Tailwind voor de losse pagina's (privacy, support, adverteren, ...).
 * Dit is dezelfde configuratie die eerder inline in elke pagina stond voor de
 * Play CDN; nu bouwen we de CSS vooraf (npm run build) en laadt de pagina één
 * klein bestand. De homepage heeft eigen CSS (assets/home/home.css).
 */
module.exports = {
  content: [
    "../../account-verwijderen.html",
    "../../adverteren.html",
    "../../agenda.html",
    "../../bronnen.html",
    "../../crawler.html",
    "../../kindveiligheid.html",
    "../../privacy.html",
    "../../support.html",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["Gabarito", "system-ui", "sans-serif"],
        body: ["Figtree", "system-ui", "sans-serif"],
      },
      // Een kaart is een tint lichter dan het papier eronder, geen hard wit.
      backgroundColor: { white: "#FFFEFB" },
      // Dezelfde kleuren als de homepage (assets/home/home.css) en de app.
      colors: {
        ink: "#1F1813",
        paper: "#F8F3EB",
        primary: { DEFAULT: "#0B7670", dark: "#04615C", light: "#31BFB6", tint: "#DDEFE4" },
        secondary: { DEFAULT: "#9377ED", dark: "#674AB3", light: "#BFB2FC", tint: "#F0EEFF" },
        tertiary: { DEFAULT: "#E0A21B", dark: "#7A4B00", light: "#FFC83D", tint: "#FFF1CC" },
        line: "#E8E3DA",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(31,24,19,0.05)",
        card: "0 1px 2px rgba(31,24,19,0.03), 0 10px 24px -18px rgba(31,24,19,0.12)",
        lift: "0 22px 50px -22px rgba(11,118,112,0.32)",
      },
      animation: {
        drift: "drift 20s ease-in-out infinite",
      },
      keyframes: {
        drift: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "33%": { transform: "translate3d(14px,-12px,0) scale(1.05)" },
          "66%": { transform: "translate3d(-12px,8px,0) scale(.97)" },
        },
      },
    },
  },
};
