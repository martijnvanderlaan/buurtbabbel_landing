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
      colors: {
        ink: "#0C1819",
        paper: "#F2F5F5",
        primary: { DEFAULT: "#0B7670", dark: "#04615C", light: "#31BFB6", tint: "#D5F6F2" },
        secondary: { DEFAULT: "#9377ED", dark: "#674AB3", light: "#BFB2FC", tint: "#F0EEFF" },
        tertiary: { DEFAULT: "#D95C9A", dark: "#A12F6B", light: "#F89DC6", tint: "#FFEAF2" },
        line: "#E2E6E6",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(12,24,25,0.05)",
        card: "0 1px 2px rgba(12,24,25,0.03), 0 10px 24px -18px rgba(12,24,25,0.12)",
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
