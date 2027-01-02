<?php

declare(strict_types=1);

/*
 * /activiteiten: wat er te doen is, met echte activiteiten uit de gemeenten die open zijn voor zoekmachines
 * (places/weekend.php). Niemand wacht op de backend: de pagina komt uit de bewaarde kopieën, en die worden daarna
 * bijgewerkt. Kiezen doet assets/activiteiten/activiteiten.js; zonder script is elke plaats een link naar zijn pagina.
 *
 * De vaste delen (vast:...) zet npm run build erin, net als in de pagina's zonder PHP.
 */

require __DIR__ . '/places/weekend.php';

if (!BB_PLACES_ON) {
    require __DIR__ . '/niet-gevonden.php';
    exit;
}

$now = bb_now();
$towns = bb_open_towns();
[$weekend, $from, $to] = bb_weekend($now);
$rows = bb_weekend_towns($towns, $now, $from, $to);

// Wie nog niets koos, ziet een voorbeeld dat ook echt is.
$example = bb_place('utrecht');
$doc = bb_kept_copy($example['path'])['doc'] ?? bb_fetch_place($example['path'])['doc'] ?? ['days' => []];

bb_places_headers(true, BB_PLACE_FRESH, true);
?>
<!doctype html>
<html lang="nl">
<head>
<!-- vast:hoofd {
  "page": "activiteiten",
  "crumb": "Activiteiten",
  "title": "Activiteiten in de buurt: vandaag, morgen en dit weekend | BuurtBabbel",
  "share": "Wat is er te doen bij jou in de buurt?",
  "image": "/assets/site/delen/activiteiten.jpg?v=8f9cac4d6c",
  "imageAlt": "Wat is er te doen bij jou in de buurt? Ernaast een telefoon met de agenda.",
  "text": "Kies je stad, dorp of wijk en zie wat er te doen is: concerten, markten, films en activiteiten voor kinderen. Met de link naar wie het organiseert."
} -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Activiteiten in de buurt: vandaag, morgen en dit weekend | BuurtBabbel</title>
<meta name="description" content="Kies je stad, dorp of wijk en zie wat er te doen is: concerten, markten, films en activiteiten voor kinderen. Met de link naar wie het organiseert.">
<link rel="canonical" href="https://buurtbabbel.app/activiteiten">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<meta name="apple-itunes-app" content="app-id=6785822711">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/app-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:url" content="https://buurtbabbel.app/activiteiten">
<meta property="og:title" content="Wat is er te doen bij jou in de buurt?">
<meta property="og:description" content="Kies je stad, dorp of wijk en zie wat er te doen is: concerten, markten, films en activiteiten voor kinderen. Met de link naar wie het organiseert.">
<meta property="og:image" content="https://buurtbabbel.app/assets/site/delen/activiteiten.jpg?v=8f9cac4d6c">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Wat is er te doen bij jou in de buurt? Ernaast een telefoon met de agenda.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/stijl/stijl.css?v=87400d0a00">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"BuurtBabbel","item":"https://buurtbabbel.app/"},{"@type":"ListItem","position":2,"name":"Activiteiten","item":"https://buurtbabbel.app/activiteiten"}]}</script>
<script type="application/json" id="bb-data">{"page":"activiteiten","posthogKey":"phc_t4n24ihnpAisjjniwUQ6CgUPYaKo7XC8wq4tEny8yikF"}</script>
<script>document.documentElement.dataset.os = /android/i.test(navigator.userAgent) ? "android" : /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : "desktop";
if (/^#[\w-]+$/.test(location.hash)) {
document.head.append(Object.assign(document.createElement("link"), { rel: "expect", href: location.hash, blocking: "render" }));
if (performance.getEntriesByType("navigation")[0]?.type === "navigate") addEventListener("pagereveal", () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }), { once: true });
}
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
addEventListener("click", ({ target }) => { followed = target.closest?.("a")?.href; }, true);
addEventListener("pageswap", ({ viewTransition, activation }) => grow(viewTransition, activation?.entry?.url ?? followed, (photo) => photo?.naturalWidth));
addEventListener("pagereveal", ({ viewTransition }) => {
if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
grow(viewTransition, globalThis.navigation?.activation?.from?.url ?? document.referrer);
const photo = photoIn(named);
if (photo && !photo.complete) viewTransition.ready.then(() => {
const fade = document.getAnimations().filter(({ effect }) => effect.pseudoElement === "::view-transition-new(foto)");
for (const one of fade) one.pause();
Promise.race([photo.decode(), new Promise((done) => setTimeout(done, 1200))]).catch(() => {}).then(() => { for (const one of fade) one.play(); });
}, () => {});
});
})();</script>
<!-- /vast:hoofd -->
<link rel="stylesheet" href="/assets/site/site.css?v=6206e9aa50">
<link rel="stylesheet" href="/assets/activiteiten/activiteiten.css?v=e72a9462cf">
<script type="module" src="/assets/activiteiten/activiteiten.js?v=331c1bcdea"></script>
<script src="/assets/places/places.js?v=e50588192d" defer></script>
</head>
<body class="bb">
<!-- vast:iconen search map-pin chevron-right chevron-down music baby shopping-bag utensils palette trophy trees calendar-days circle-check gift house share -->
<svg hidden aria-hidden="true"><symbol id="i-search" viewBox="0 0 24 24"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></symbol><symbol id="i-map-pin" viewBox="0 0 24 24"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></symbol><symbol id="i-chevron-right" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></symbol><symbol id="i-chevron-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol><symbol id="i-music" viewBox="0 0 24 24"><path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19"/><circle cx="18" cy="16" r="3"/><circle cx="6" cy="19" r="3"/></symbol><symbol id="i-baby" viewBox="0 0 24 24"><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/></symbol><symbol id="i-shopping-bag" viewBox="0 0 24 24"><path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/></symbol><symbol id="i-utensils" viewBox="0 0 24 24"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/></symbol><symbol id="i-palette" viewBox="0 0 24 24"><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/></symbol><symbol id="i-trophy" viewBox="0 0 24 24"><path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/></symbol><symbol id="i-trees" viewBox="0 0 24 24"><path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/></symbol><symbol id="i-calendar-days" viewBox="0 0 24 24"><path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/></symbol><symbol id="i-circle-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/></symbol><symbol id="i-gift" viewBox="0 0 24 24"><path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/></symbol><symbol id="i-house" viewBox="0 0 24 24"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></symbol><symbol id="i-share" viewBox="0 0 24 24"><path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/></symbol></svg>
<!-- /vast:iconen -->
<a class="skip" href="#inhoud">Naar de inhoud</a>

<!-- vast:kop <a class="bb-button bb-button-small" href="#download" data-cta="bar">Download</a> -->
<header class="top">
  <div class="wrap top-in">
    <a class="top-brand" href="/" aria-label="BuurtBabbel, naar de homepage"><svg class="bb-wordmark" viewBox="48 -681 6268 739.99" aria-hidden="true" focusable="false"><path id="bb-letters" d="M327 13Q264 13 216.5 -18Q169 -49 142.5 -107Q116 -165 116 -245Q116 -330 142 -387.5Q168 -445 215 -474Q262 -503 326 -503Q391 -503 442.5 -470Q494 -437 523 -378.5Q552 -320 552 -245Q552 -171 523.5 -112Q495 -53 444.5 -20Q394 13 327 13ZM48 0V-681H210V-345H201V-134H210L168 0ZM295 -143Q334 -143 360.5 -171.5Q387 -200 387 -245Q387 -289 360.5 -318.5Q334 -348 295 -348Q256 -348 229 -318.5Q202 -289 202 -245Q202 -200 229 -171.5Q256 -143 295 -143ZM763 13Q709 13 674.5 -3Q640 -19 621 -46.5Q602 -74 594.5 -110.5Q587 -147 587 -189V-490H749V-207Q749 -170 763.5 -157.5Q778 -145 801 -145Q819 -145 836.5 -151Q854 -157 871.5 -169Q889 -181 906 -200L940 -120H890V-490H1053V0H933L900 -101L959 -94Q935 -67 904 -42.5Q873 -18 837.5 -2.5Q802 13 763 13ZM1298 13Q1244 13 1209.5 -3Q1175 -19 1156 -46.5Q1137 -74 1129.5 -110.5Q1122 -147 1122 -189V-490H1284V-207Q1284 -170 1298.5 -157.5Q1313 -145 1336 -145Q1354 -145 1371.5 -151Q1389 -157 1406.5 -169Q1424 -181 1441 -200L1475 -120H1425V-490H1588V0H1468L1435 -101L1494 -94Q1470 -67 1439 -42.5Q1408 -18 1372.5 -2.5Q1337 13 1298 13ZM1784 -490 1826 -353V0H1664V-490ZM1788 -258 1762 -269V-397L1772 -408Q1784 -426 1807.5 -448Q1831 -470 1861.5 -486.5Q1892 -503 1925 -503Q1941 -503 1954 -500.5Q1967 -498 1974 -493V-345H1941Q1879 -345 1840.5 -324.5Q1802 -304 1788 -258ZM2283 8Q2196 8 2146.5 -33Q2097 -74 2097 -169V-484L2095 -490L2129 -609H2259V-213Q2259 -177 2275.5 -162Q2292 -147 2319 -147Q2334 -147 2347.5 -150Q2361 -153 2370 -156V-4Q2351 2 2330 5Q2309 8 2283 8ZM2021 -340V-490H2370V-340ZM2720 13Q2657 13 2609.5 -18Q2562 -49 2535.5 -107Q2509 -165 2509 -245Q2509 -330 2535 -387.5Q2561 -445 2608 -474Q2655 -503 2719 -503Q2784 -503 2835.5 -470Q2887 -437 2916 -378.5Q2945 -320 2945 -245Q2945 -171 2916.5 -112Q2888 -53 2837.5 -20Q2787 13 2720 13ZM2441 0V-681H2603V-345H2594V-134H2603L2561 0ZM2688 -143Q2727 -143 2753.5 -171.5Q2780 -200 2780 -245Q2780 -289 2753.5 -318.5Q2727 -348 2688 -348Q2649 -348 2622 -318.5Q2595 -289 2595 -245Q2595 -200 2622 -171.5Q2649 -143 2688 -143ZM3130 13Q3078 13 3038 -7.5Q2998 -28 2975.5 -65.5Q2953 -103 2953 -151Q2953 -203 2977.5 -239.5Q3002 -276 3042.5 -295.5Q3083 -315 3132 -315Q3205 -315 3251 -281.5Q3297 -248 3311 -183L3245 -198V-309Q3245 -334 3227 -352Q3209 -370 3171 -370Q3144 -370 3109 -363Q3074 -356 3035 -337L2989 -452Q3033 -474 3086 -488.5Q3139 -503 3196 -503Q3265 -503 3312.5 -478Q3360 -453 3384 -407.5Q3408 -362 3408 -300V0H3272L3241 -97L3311 -119Q3296 -58 3251.5 -22.5Q3207 13 3130 13ZM3185 -97Q3213 -97 3230 -112Q3247 -127 3247 -151Q3247 -174 3230 -189Q3213 -204 3185 -204Q3155 -204 3138.5 -189Q3122 -174 3122 -151Q3122 -127 3138.5 -112Q3155 -97 3185 -97ZM3754 13Q3691 13 3643.5 -18Q3596 -49 3569.5 -107Q3543 -165 3543 -245Q3543 -330 3569 -387.5Q3595 -445 3642 -474Q3689 -503 3753 -503Q3818 -503 3869.5 -470Q3921 -437 3950 -378.5Q3979 -320 3979 -245Q3979 -171 3950.5 -112Q3922 -53 3871.5 -20Q3821 13 3754 13ZM3475 0V-681H3637V-345H3628V-134H3637L3595 0ZM3722 -143Q3761 -143 3787.5 -171.5Q3814 -200 3814 -245Q3814 -289 3787.5 -318.5Q3761 -348 3722 -348Q3683 -348 3656 -318.5Q3629 -289 3629 -245Q3629 -200 3656 -171.5Q3683 -143 3722 -143ZM4297 13Q4234 13 4186.5 -18Q4139 -49 4112.5 -107Q4086 -165 4086 -245Q4086 -330 4112 -387.5Q4138 -445 4185 -474Q4232 -503 4296 -503Q4361 -503 4412.5 -470Q4464 -437 4493 -378.5Q4522 -320 4522 -245Q4522 -171 4493.5 -112Q4465 -53 4414.5 -20Q4364 13 4297 13ZM4018 0V-681H4180V-345H4171V-134H4180L4138 0ZM4265 -143Q4304 -143 4330.5 -171.5Q4357 -200 4357 -245Q4357 -289 4330.5 -318.5Q4304 -348 4265 -348Q4226 -348 4199 -318.5Q4172 -289 4172 -245Q4172 -200 4199 -171.5Q4226 -143 4265 -143ZM4783 9Q4709 9 4653.5 -22Q4598 -53 4567 -110Q4536 -167 4536 -245Q4536 -320 4567 -378Q4598 -436 4653.5 -469.5Q4709 -503 4783 -503Q4860 -503 4915 -468Q4970 -433 5000 -375.5Q5030 -318 5030 -247Q5030 -231 5029 -218Q5028 -205 5026 -197H4657V-307H4901L4887 -271Q4887 -318 4862 -348Q4837 -378 4785 -378Q4737 -378 4709 -350Q4681 -322 4681 -275V-220Q4681 -169 4711 -141.5Q4741 -114 4795 -114Q4838 -114 4863.5 -130.5Q4889 -147 4906 -173L5014 -115Q4983 -58 4923 -24.5Q4863 9 4783 9ZM5229 5Q5189 5 5154 -10.5Q5119 -26 5097.5 -61Q5076 -96 5076 -154V-681H5237V-211Q5237 -173 5249.5 -162.5Q5262 -152 5284 -152V1Q5275 3 5258.5 4Q5242 5 5229 5Z"/><circle class="bb-dot" cx="5476" cy="-140" r="140"/><g class="bb-dot bb-pin"><path class="bb-tip" d="M5826-140L5925-41 5826 58 5727-41Z"/><circle cx="5826" cy="-140" r="140"/></g><circle class="bb-dot" cx="6176" cy="-140" r="140"/><circle class="bb-ring" cx="5826" cy="-140" r="140"/></svg></a>
    <nav class="top-wide" aria-label="Menu">
      <a class="top-link" href="/in-de-buurt" data-nav="buurt" data-cta="nav_buurt">Jouw buurt</a>
      <a class="top-link" href="/activiteiten" aria-current="page" data-nav="activiteiten" data-cta="nav_activiteiten">Activiteiten</a>
      <a class="top-link" href="/bekendmakingen" data-nav="bekendmakingen" data-cta="nav_bekendmakingen">Bekendmakingen</a>
      <a class="top-link" href="/app" data-nav="app" data-cta="nav_app">De app</a>
      <a class="top-link" href="/vragen" data-nav="vragen" data-cta="nav_vragen">Vragen</a>
    </nav>
    <a class="bb-button bb-button-small" href="#download" data-cta="bar">Download</a>
    <details class="top-menu">
      <summary><span class="bb-hidden">Menu</span><svg class="bb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16"/><path d="M4 16h16"/></svg></summary>
      <nav class="top-panel" aria-label="Menu">
        <ul class="wrap">
          <li><a href="/in-de-buurt" data-nav="buurt" data-cta="nav_buurt">Jouw buurt</a></li>
          <li><a href="/activiteiten" aria-current="page" data-nav="activiteiten" data-cta="nav_activiteiten">Activiteiten</a></li>
          <li><a href="/buurtnieuws" data-nav="buurtnieuws" data-cta="nav_buurtnieuws">Buurtnieuws</a></li>
          <li><a href="/bekendmakingen" data-nav="bekendmakingen" data-cta="nav_bekendmakingen">Bekendmakingen</a></li>
          <li><a href="/afvalkalender" data-nav="afvalkalender" data-cta="nav_afvalkalender">Afvalkalender</a></li>
          <li><a href="/app" data-nav="app" data-cta="nav_app">De app</a></li>
          <li><a href="/vragen" data-nav="vragen" data-cta="nav_vragen">Vragen</a></li>
        </ul>
      </nav>
    </details>
  </div>
</header>
<script src="/assets/stijl/kop.js?v=dce67de546" defer></script>
<!-- /vast:kop -->

<main id="inhoud">

<section class="lead" aria-labelledby="titel" data-scene="activiteiten">
  <div class="wrap lead-in">
    <div>
      <h1 class="bb-hero" id="titel">Wat is er te doen bij jou in&nbsp;de&nbsp;buurt?</h1>
      <p class="bb-lead">Kies je plek en zie wat er vandaag, morgen en dit weekend is.</p>
      <!-- vast:zoek -->
<form class="search" action="/in-de-buurt" role="search" data-place-search>
        <label for="q">Stad, dorp, wijk of postcode</label>
        <div class="bb-field"><svg class="bb-icon" aria-hidden="true"><use href="#i-search"/></svg>
          <input id="q" name="q" type="search" maxlength="60" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" required>
          <button class="bb-button" type="submit">Kijk</button>
        </div>
        <p class="search-status" role="status"></p>
        <ul class="hits bb-list" data-hits hidden></ul>
        <button class="search-near" type="button" data-near hidden><svg class="bb-icon" aria-hidden="true"><use href="#i-map-pin"/></svg>Gebruik mijn locatie</button>
      </form>
<!-- /vast:zoek -->
    </div>
    <div class="view view-tall">
      <!-- vast:foto tafel-staand eerst -->
<picture><source type="image/avif" srcset="/assets/site/foto/tafel-staand-800.avif?v=1c6ecd097d 800w, /assets/site/foto/tafel-staand-1128.avif?v=c10a654a8d 1128w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/tafel-staand-800.webp?v=e92065e15a" srcset="/assets/site/foto/tafel-staand-800.webp?v=e92065e15a 800w, /assets/site/foto/tafel-staand-1128.webp?v=7c330a44fd 1128w" sizes="(min-width: 60rem) 36rem, 100vw" width="1128" height="1408" alt="" fetchpriority="high"></picture>
<!-- /vast:foto -->
      <div class="view-app view-short" data-short aria-live="polite">
<?php bb_short_html($example, bb_short_rows($doc, $example, $now)); ?>
      </div>
    </div>
  </div>
</section>

<?php if ($rows !== []): ?>
<section class="part" id="weekend" aria-labelledby="weekend-titel" data-scene="weekend">
  <div class="wrap">
    <div class="part-head">
      <h2 class="bb-section" id="weekend-titel"><?= bb_h($weekend) ?></h2>
      <p class="bb-lead">Kies een stad en je ziet de hele agenda.</p>
    </div>
    <ul class="towns">
<?php foreach ($rows as ['place' => $place, 'items' => $items]): ?>
      <li><a class="town" href="/<?= bb_h($place['path']) ?>" data-cta="stad"><span class="bb-subheading"><?= bb_h($place['name']) ?><?= bb_icon('chevron-right') ?></span><?php foreach ($items as $item): ?><span class="town-do"><b><?= bb_h($item['when']) ?></b> <?= bb_h($item['title']) ?></span><?php endforeach; ?></a></li>
<?php endforeach; ?>
    </ul>
    <p class="towns-more">Woon je ergens anders? <a class="bb-link" href="/in-de-buurt" data-cta="alle_plaatsen">Kies uit alle gemeenten</a></p>
  </div>
</section>
<?php endif; ?>

<section class="part" id="soorten" aria-labelledby="soorten-titel" data-scene="soorten">
  <div class="wrap pair">
    <div class="pair-words">
      <h2 class="bb-section" id="soorten-titel">Waar heb je zin in?</h2>
      <p class="bb-lead">Kies wat je zoekt. Je ziet wat er de komende twee weken is.</p>
    </div>
    <div class="view view-tall kinds" data-kinds>
      <!-- vast:foto podium-staand data-kind="muziek" | Mensen luisteren in de avondzon naar muziek in het park -->
<picture data-kind="muziek"><source type="image/avif" srcset="/assets/site/foto/podium-staand-800.avif?v=21d2fa2093 800w, /assets/site/foto/podium-staand-1092.avif?v=5d25767799 1092w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/podium-staand-800.webp?v=e56dd1bfb0" srcset="/assets/site/foto/podium-staand-800.webp?v=e56dd1bfb0 800w, /assets/site/foto/podium-staand-1092.webp?v=d6c4ebc561 1092w" sizes="(min-width: 60rem) 36rem, 100vw" width="1092" height="1078" alt="Mensen luisteren in de avondzon naar muziek in het park" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto kleurpapier-staand data-kind="kinderen" hidden | Een kind plakt een regenboog van gekleurd papier -->
<picture data-kind="kinderen" hidden><source type="image/avif" srcset="/assets/site/foto/kleurpapier-staand-800.avif?v=53d505006d 800w, /assets/site/foto/kleurpapier-staand-1200.avif?v=68ad73c49b 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/kleurpapier-staand-800.webp?v=5ae797e695" srcset="/assets/site/foto/kleurpapier-staand-800.webp?v=5ae797e695 800w, /assets/site/foto/kleurpapier-staand-1200.webp?v=b32082a714 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1405" alt="Een kind plakt een regenboog van gekleurd papier" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto markt-staand data-kind="markt" hidden | Een groentekraam op de markt -->
<picture data-kind="markt" hidden><source type="image/avif" srcset="/assets/site/foto/markt-staand-800.avif?v=b066693b99 800w, /assets/site/foto/markt-staand-1200.avif?v=9cbb899474 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/markt-staand-800.webp?v=33b617eb17" srcset="/assets/site/foto/markt-staand-800.webp?v=33b617eb17 800w, /assets/site/foto/markt-staand-1200.webp?v=957020e181 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1500" alt="Een groentekraam op de markt" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto tafel-staand data-kind="etendrinken" hidden | Een lange tafel vol eten, van boven gezien -->
<picture data-kind="etendrinken" hidden><source type="image/avif" srcset="/assets/site/foto/tafel-staand-800.avif?v=1c6ecd097d 800w, /assets/site/foto/tafel-staand-1128.avif?v=c10a654a8d 1128w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/tafel-staand-800.webp?v=e92065e15a" srcset="/assets/site/foto/tafel-staand-800.webp?v=e92065e15a 800w, /assets/site/foto/tafel-staand-1128.webp?v=7c330a44fd 1128w" sizes="(min-width: 60rem) 36rem, 100vw" width="1128" height="1408" alt="Een lange tafel vol eten, van boven gezien" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto museum-staand data-kind="cultuur" hidden | Bezoekers op een bank voor een schilderij in een museum -->
<picture data-kind="cultuur" hidden><source type="image/avif" srcset="/assets/site/foto/museum-staand-800.avif?v=e8fc31e103 800w, /assets/site/foto/museum-staand-1200.avif?v=328dec8f8e 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/museum-staand-800.webp?v=21f25348c5" srcset="/assets/site/foto/museum-staand-800.webp?v=21f25348c5 800w, /assets/site/foto/museum-staand-1200.webp?v=1af43bec4c 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1303" alt="Bezoekers op een bank voor een schilderij in een museum" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto veld-staand data-kind="sport" hidden | Een doel op een grasveld in de zon -->
<picture data-kind="sport" hidden><source type="image/avif" srcset="/assets/site/foto/veld-staand-800.avif?v=cac9a1bbd3 800w, /assets/site/foto/veld-staand-1200.avif?v=3782c65be5 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/veld-staand-800.webp?v=e4ac8fb0ed" srcset="/assets/site/foto/veld-staand-800.webp?v=e4ac8fb0ed 800w, /assets/site/foto/veld-staand-1200.webp?v=2446fef7ea 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1404" alt="Een doel op een grasveld in de zon" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto geveltuin-hoog data-kind="buiten" hidden | Buren planten bloemen langs de gevel -->
<picture data-kind="buiten" hidden><source type="image/avif" srcset="/assets/home/foto/geveltuin-hoog-900.avif?v=5112a91cbc 900w" sizes="(min-width: 72rem) 70rem, 100vw"><img class="view-photo" src="/assets/home/foto/geveltuin-hoog-900.webp?v=92268d3cea" srcset="/assets/home/foto/geveltuin-hoog-900.webp?v=92268d3cea 900w" sizes="(min-width: 72rem) 70rem, 100vw" width="900" height="828" alt="Buren planten bloemen langs de gevel" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:foto vlaggetjes-staand data-kind="gratis" hidden | Vlaggetjes boven een winkelstraat -->
<picture data-kind="gratis" hidden><source type="image/avif" srcset="/assets/site/foto/vlaggetjes-staand-800.avif?v=dcb7a0306c 800w, /assets/site/foto/vlaggetjes-staand-1200.avif?v=979fe22e18 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/vlaggetjes-staand-800.webp?v=969cf20b35" srcset="/assets/site/foto/vlaggetjes-staand-800.webp?v=969cf20b35 800w, /assets/site/foto/vlaggetjes-staand-1200.webp?v=d2c4ee0d2c 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1504" alt="Vlaggetjes boven een winkelstraat" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <div class="view-app view-short" data-kind-list aria-live="polite">
<?php bb_short_html($example, bb_short_rows($doc, $example, $now, 'muziek'), 'Muziek'); ?>
      </div>
    </div>
    <ul class="shots" data-kind-choice>
<?php foreach (BB_KINDS as $kind => [$name, $such]): ?>
      <li><div class="bb-line"><?= bb_icon(BB_TILES[$kind][1] ?? 'gift') ?><span class="bb-line-words"><span class="bb-line-label"><?= bb_h($name) ?></span><span class="bb-meta"><?= bb_h($such) ?></span></span></div></li>
<?php endforeach; ?>
    </ul>
  </div>
</section>

<section class="part" id="in-de-app" aria-labelledby="app-titel" data-scene="in_de_app">
  <div class="wrap pair pair-turned">
    <div class="pair-words">
      <h2 class="bb-section" id="app-titel">In de app staan er drie voor je klaar</h2>
      <p class="bb-lead">Drie uitjes bij jou in de buurt, met erbij hoe ver het is. Je kiest zelf hoe ver je kijkt, van 1 tot 20 kilometer. Op donderdag krijg je een tip voor het weekend.</p>
    </div>
    <div class="view stage">
      <!-- vast:foto fiets-staand -->
<picture><source type="image/avif" srcset="/assets/site/foto/fiets-staand-800.avif?v=71ed3bfefc 800w, /assets/site/foto/fiets-staand-1200.avif?v=f92490397e 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/fiets-staand-800.webp?v=95b986597c" srcset="/assets/site/foto/fiets-staand-800.webp?v=95b986597c 800w, /assets/site/foto/fiets-staand-1200.webp?v=36d003f267 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1499" alt="" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:toestel {"frames":[
        {"film":"vandaag","name":"Drie uitjes","alt":"Bovenaan in de app staan drie uitjes: een avondmarkt, een avondrondleiding in het museum en een filmavond, met tijd, plek en afstand."},
        {"film":"doorsturen","name":"Samen kiezen","alt":"Onder de drie uitjes staat Stuur deze drie door. Daarna staan ze met een nummer in de chat, en het antwoord is: Ik kies 3: Muziek in het park."},
        {"film":"agenda","name":"Agenda","alt":"De agenda in de app: een rij dagen, daaronder de activiteiten van vandaag en morgen met tijd, afstand en plek."},
        {"scherm":"gaat","name":"Ik ga","alt":"Achter de avondrondleiding staat een vinkje. Onderin staat: Je gaat. Vraag wie er meegaat. Met een knop Delen."}
      ]} -->
<figure class="device"><div class="device-in"><div class="frame" data-name="Drie uitjes" data-film="/assets/app/film/vandaag.mp4?v=8355d9c2a3" data-film-dark="/assets/app/film/vandaag-donker.mp4?v=f10ed1e4ca"><picture><source srcset="/assets/app/film/vandaag-donker-480.webp?v=4b2cc67892 480w, /assets/app/film/vandaag-donker.webp?v=2458a71563 720w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/film/vandaag.webp?v=173e7372df" srcset="/assets/app/film/vandaag-480.webp?v=e6c883ff08 480w, /assets/app/film/vandaag.webp?v=173e7372df 720w" sizes="(min-width: 60rem) 20rem, 17rem" width="720" height="1566" alt="Bovenaan in de app staan drie uitjes: een avondmarkt, een avondrondleiding in het museum en een filmavond, met tijd, plek en afstand." loading="lazy" decoding="async"></picture></div>
<div class="frame" data-name="Samen kiezen" data-film="/assets/app/film/doorsturen.mp4?v=c6073ddc8e" data-film-dark="/assets/app/film/doorsturen-donker.mp4?v=165f3f15bf" hidden><picture><source srcset="/assets/app/film/doorsturen-donker-480.webp?v=a58cf71f32 480w, /assets/app/film/doorsturen-donker.webp?v=abf4cfd3c5 720w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/film/doorsturen.webp?v=c5826d08ad" srcset="/assets/app/film/doorsturen-480.webp?v=2f18b669d1 480w, /assets/app/film/doorsturen.webp?v=c5826d08ad 720w" sizes="(min-width: 60rem) 20rem, 17rem" width="720" height="1566" alt="Onder de drie uitjes staat Stuur deze drie door. Daarna staan ze met een nummer in de chat, en het antwoord is: Ik kies 3: Muziek in het park." loading="lazy" decoding="async"></picture></div>
<div class="frame" data-name="Agenda" data-film="/assets/app/film/agenda.mp4?v=e13bd0f295" data-film-dark="/assets/app/film/agenda-donker.mp4?v=d481fe4861" hidden><picture><source srcset="/assets/app/film/agenda-donker-480.webp?v=1a22871a0a 480w, /assets/app/film/agenda-donker.webp?v=fd20e0871e 720w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/film/agenda.webp?v=eca2304a41" srcset="/assets/app/film/agenda-480.webp?v=fe57ff1979 480w, /assets/app/film/agenda.webp?v=eca2304a41 720w" sizes="(min-width: 60rem) 20rem, 17rem" width="720" height="1566" alt="De agenda in de app: een rij dagen, daaronder de activiteiten van vandaag en morgen met tijd, afstand en plek." loading="lazy" decoding="async"></picture></div>
<div class="frame" data-name="Ik ga" hidden><picture><source srcset="/assets/app/scherm/gaat-donker-402.webp?v=0fdd880325 402w, /assets/app/scherm/gaat-donker-804.webp?v=19b47d6553 804w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/scherm/gaat-804.webp?v=87068aa996" srcset="/assets/app/scherm/gaat-402.webp?v=67d115174a 402w, /assets/app/scherm/gaat-804.webp?v=87068aa996 804w" sizes="(min-width: 60rem) 20rem, 17rem" width="804" height="1748" alt="Achter de avondrondleiding staat een vinkje. Onderin staat: Je gaat. Vraag wie er meegaat. Met een knop Delen." loading="lazy" decoding="async"></picture></div></div></figure>
<!-- /vast:toestel -->
    </div>
    <!-- vast:keuzes
    house | Drie uitjes | Ook alleen voor vanavond, het weekend of met kinderen
    share | Samen kiezen | Stuur ze door, en de ander kiest er een
    calendar-days | De hele agenda | Per dag, of alleen wat je leuk vindt
    circle-check | Ik ga | Je krijgt een herinnering, en deelt het met wie meegaat
    -->
<ul class="shots" data-shots>
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-house"/></svg><span class="bb-line-words"><span class="bb-line-label">Drie uitjes</span><span class="bb-meta">Ook alleen voor vanavond, het weekend of met kinderen</span></span></div></li>
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-share"/></svg><span class="bb-line-words"><span class="bb-line-label">Samen kiezen</span><span class="bb-meta">Stuur ze door, en de ander kiest er een</span></span></div></li>
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-calendar-days"/></svg><span class="bb-line-words"><span class="bb-line-label">De hele agenda</span><span class="bb-meta">Per dag, of alleen wat je leuk vindt</span></span></div></li>
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-circle-check"/></svg><span class="bb-line-words"><span class="bb-line-label">Ik ga</span><span class="bb-meta">Je krijgt een herinnering, en deelt het met wie meegaat</span></span></div></li>
      </ul>
<!-- /vast:keuzes -->
  </div>
</section>

<section class="part" id="weten" aria-labelledby="weten-titel" data-scene="weten">
  <div class="wrap duo split-in">
    <h2 class="bb-section" id="weten-titel">Goed om te weten</h2>
    <div>
      <div class="asks">
        <details name="weten"><summary>Waar komen de activiteiten vandaan?<?= bb_icon('chevron-down') ?></summary><p>Van de websites van theaters, buurthuizen, bibliotheken, verenigingen en gemeenten. Tik op een activiteit en je komt bij wie het organiseert.</p></details>
        <details name="weten"><summary>Gaat het zeker door?<?= bb_icon('chevron-down') ?></summary><p>Kijk voor je gaat nog even op de website van de organisatie. Daar staat het als eerste als iets is afgelast, verplaatst of uitverkocht.</p></details>
        <details name="weten"><summary>Staan alle evenementen in mijn stad erbij?<?= bb_icon('chevron-down') ?></summary><p>Nee, alleen wat een organisatie zelf online heeft gezet. Mis je iets? <a class="bb-link" href="/vragen#tip">Laat het ons weten</a>, dan zoeken we het op.</p></details>
        <details name="weten"><summary>Is alles gratis?<?= bb_icon('chevron-down') ?></summary><p>Nee, soms koop je een kaartje. Weten we zeker dat iets gratis is, dan staat dat erbij. <a class="bb-link" href="#soorten">Kies Gratis</a> en je ziet alleen dat.</p></details>
        <details name="weten"><summary>In mijn dorp zie ik maar weinig. Hoe komt dat?<?= bb_icon('chevron-down') ?></summary><p>Dan staan er nog weinig agenda’s uit jouw dorp online, of kennen we ze niet. In de app zie je ook wat er iets verderop te doen is.</p></details>
        <details name="weten"><summary>Ik organiseer iets. Hoe komt dat erbij?<?= bb_icon('chevron-down') ?></summary><p>Stuur ons de link naar je agenda. Dat is gratis. <a class="bb-link" href="/organisatoren">Zo werkt het</a>.</p></details>
      </div>
    </div>
  </div>
</section>

<!-- vast:download activiteiten -->
<section class="part last" id="download" aria-labelledby="download-titel" data-scene="download">
  <div class="wrap">
    <div class="bb-plate last-plate">
      <div>
        <h2 class="bb-section" id="download-titel">Download de app</h2>
        <p class="bb-lead">Gratis, voor iPhone en Android.</p>
        <div class="get" data-ctas>
        <a class="bb-button" data-store="ios" data-cta="einde" href="https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&amp;ct=activiteiten-einde&amp;mt=8">Download voor iPhone</a>
        <a class="bb-button" data-store="android" data-cta="einde" href="https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&amp;referrer=utm_source%3Dwebsite%26utm_medium%3Dactiviteiten%26utm_campaign%3Dactiviteiten-einde">Download voor Android</a>
      </div>
      </div>
      <a class="last-qr" href="/download?utm_source=website&amp;utm_medium=qr&amp;utm_campaign=activiteiten-qr" data-cta="einde_qr">
        <img src="/assets/site/qr/activiteiten.svg?v=e465dde0fc" width="136" height="136" alt="" loading="lazy" decoding="async">
        <span>Of scan met je telefoon</span>
      </a>
    </div>
  </div>
</section>
<!-- /vast:download -->
</main>

<!-- vast:voet -->
<footer class="foot">
  <div class="wrap foot-in">
    <nav class="foot-cols" aria-label="Alle pagina’s">
      <div>
        <p class="foot-title" id="foot-buurt">In je buurt</p>
        <ul aria-labelledby="foot-buurt">
          <li><a href="/in-de-buurt">Zoek je buurt</a></li>
          <li><a href="/activiteiten">Activiteiten</a></li>
          <li><a href="/buurtnieuws">Buurtnieuws</a></li>
          <li><a href="/bekendmakingen">Bekendmakingen</a></li>
          <li><a href="/afvalkalender">Afvalkalender</a></li>
        </ul>
      </div>
      <div>
        <p class="foot-title" id="foot-app">De app</p>
        <ul aria-labelledby="foot-app">
          <li><a href="/app">Wat zit erin?</a></li>
          <li><a href="/#download">Downloaden</a></li>
          <li><a href="/agenda">Plannen in je agenda</a></li>
        </ul>
      </div>
      <div>
        <p class="foot-title" id="foot-uitleg">Uitleg</p>
        <ul aria-labelledby="foot-uitleg">
          <li><a href="/vragen">Vragen</a></li>
          <li><a href="/bezwaar-maken">Bezwaar maken</a></li>
          <li><a href="/wat-betekent">Wat betekent dat bericht?</a></li>
          <li><a href="/buurtapp">Buurtapp kiezen</a></li>
          <li><a href="/support">Hulp en contact</a></li>
        </ul>
      </div>
      <div>
        <p class="foot-title" id="foot-wij">BuurtBabbel</p>
        <ul aria-labelledby="foot-wij">
          <li><a href="/over">Over BuurtBabbel</a></li>
          <li><a href="/organisatoren">Voor organisatoren</a></li>
          <li><a href="/bronnen">Bronnen</a></li>
          <li><a href="/privacy">Privacy</a></li>
          <li><a href="/kindveiligheid">Kindveiligheid</a></li>
          <li><a href="/account-verwijderen">Account verwijderen</a></li>
        </ul>
      </div>
    </nav>
    <div class="foot-small">
      <p>BuurtBabbel is geen overheidssite en hoort niet bij een gemeente.</p>
      <p>BuurtBabbel is van Thinkaholic, Coolsingel&nbsp;104, 3011&nbsp;AG Rotterdam, KvK&nbsp;65338340</p>
    </div>
    <svg class="bb-wordmark foot-mark" viewBox="48 -681 6268 739.99" aria-hidden="true" focusable="false"><use href="#bb-letters"/><circle class="bb-dot" cx="5476" cy="-140" r="140"/><g class="bb-dot bb-pin"><path class="bb-tip" d="M5826-140L5925-41 5826 58 5727-41Z"/><circle cx="5826" cy="-140" r="140"/></g><circle class="bb-dot" cx="6176" cy="-140" r="140"/><circle class="bb-ring" cx="5826" cy="-140" r="140"/></svg>
  </div>
</footer>
<!-- /vast:voet -->
</body>
</html>
<?php
bb_refresh_after($towns, $now);
