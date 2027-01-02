<?php

declare(strict_types=1);

/*
 * /over: wat BuurtBabbel is, welke sites we lezen, hoe het werkt en wie het maakt. De sites en de vier activiteiten zijn echt: ze
 * komen uit de bewaarde kopieën van de buurtpagina's (places/sites.php). Bewegen en kiezen doet assets/over/over.js.
 *
 * De vaste delen (vast:...) zet npm run build erin, net als in de pagina's zonder PHP.
 */

require __DIR__ . '/places/sites.php';

if (!BB_PLACES_ON) {
    require __DIR__ . '/niet-gevonden.php';
    exit;
}

$now = bb_now();
$today = $now->format('Y-m-d');
$towns = bb_open_towns();
$sites = bb_sites_per_town($towns);
$four = bb_side_by_side($towns, $now);
$away = $four === null ? 0 : bb_days_between($today, $four['day']);

bb_places_headers(true, BB_PLACE_FRESH);
?>
<!doctype html>
<html lang="nl">
<head>
<!-- vast:hoofd {
  "page": "over",
  "crumb": "Over BuurtBabbel",
  "title": "Over BuurtBabbel: wat het is, hoe het werkt en wie het maakt",
  "share": "Over BuurtBabbel",
  "image": "/assets/site/delen/over.jpg?v=9595fdd586",
  "imageAlt": "Over BuurtBabbel. Ernaast een lijst met activiteiten van het buurthuis, de bibliotheek en de kerk.",
  "text": "BuurtBabbel leest de sites van buurthuizen, theaters, omroepen en gemeenten en maakt er één lijst van voor jouw buurt. Zie welke sites, en wie het maakt."
} -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Over BuurtBabbel: wat het is, hoe het werkt en wie het maakt</title>
<meta name="description" content="BuurtBabbel leest de sites van buurthuizen, theaters, omroepen en gemeenten en maakt er één lijst van voor jouw buurt. Zie welke sites, en wie het maakt.">
<link rel="canonical" href="https://buurtbabbel.app/over">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<meta name="apple-itunes-app" content="app-id=6785822711">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/app-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:url" content="https://buurtbabbel.app/over">
<meta property="og:title" content="Over BuurtBabbel">
<meta property="og:description" content="BuurtBabbel leest de sites van buurthuizen, theaters, omroepen en gemeenten en maakt er één lijst van voor jouw buurt. Zie welke sites, en wie het maakt.">
<meta property="og:image" content="https://buurtbabbel.app/assets/site/delen/over.jpg?v=9595fdd586">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Over BuurtBabbel. Ernaast een lijst met activiteiten van het buurthuis, de bibliotheek en de kerk.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/stijl/stijl.css?v=87400d0a00">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"BuurtBabbel","item":"https://buurtbabbel.app/"},{"@type":"ListItem","position":2,"name":"Over BuurtBabbel","item":"https://buurtbabbel.app/over"}]}</script>
<script type="application/json" id="bb-data">{"page":"over","posthogKey":"phc_t4n24ihnpAisjjniwUQ6CgUPYaKo7XC8wq4tEny8yikF"}</script>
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
<script type="application/ld+json">{"@context":"https://schema.org","@type":"AboutPage","url":"https://buurtbabbel.app/over","name":"Over BuurtBabbel","inLanguage":"nl","mainEntity":{"@type":"Organization","@id":"https://buurtbabbel.app/#org","name":"BuurtBabbel","legalName":"Thinkaholic","url":"https://buurtbabbel.app/","logo":"https://buurtbabbel.app/app-icon.png","email":"contact@buurtbabbel.app","iso6523Code":"0106:65338340","address":{"@type":"PostalAddress","streetAddress":"Coolsingel 104","postalCode":"3011 AG","addressLocality":"Rotterdam","addressCountry":"NL"},"founder":{"@type":"Person","name":"Martijn van der Laan"},"sameAs":["https://apps.apple.com/nl/app/id6785822711","https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel"]}}</script>
<link rel="stylesheet" href="/assets/site/site.css?v=6206e9aa50">
<link rel="stylesheet" href="/assets/over/over.css?v=f40360e303">
<script type="module" src="/assets/over/over.js?v=84bbed8e4d"></script>
<script src="/assets/places/places.js?v=e50588192d" defer></script>
</head>
<body class="bb">
<!-- vast:iconen search map-pin chevron-down music baby shopping-bag utensils palette trophy trees calendar-days user external-link megaphone-off bell trash-2 download -->
<svg hidden aria-hidden="true"><symbol id="i-search" viewBox="0 0 24 24"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></symbol><symbol id="i-map-pin" viewBox="0 0 24 24"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></symbol><symbol id="i-chevron-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol><symbol id="i-music" viewBox="0 0 24 24"><path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19"/><circle cx="18" cy="16" r="3"/><circle cx="6" cy="19" r="3"/></symbol><symbol id="i-baby" viewBox="0 0 24 24"><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/></symbol><symbol id="i-shopping-bag" viewBox="0 0 24 24"><path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/></symbol><symbol id="i-utensils" viewBox="0 0 24 24"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/></symbol><symbol id="i-palette" viewBox="0 0 24 24"><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/></symbol><symbol id="i-trophy" viewBox="0 0 24 24"><path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/></symbol><symbol id="i-trees" viewBox="0 0 24 24"><path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/></symbol><symbol id="i-calendar-days" viewBox="0 0 24 24"><path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/></symbol><symbol id="i-user" viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></symbol><symbol id="i-external-link" viewBox="0 0 24 24"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></symbol><symbol id="i-megaphone-off" viewBox="0 0 24 24"><path d="M11.636 6A13 13 0 0 0 19.4 3.2 1 1 0 0 1 21 4v11.344"/><path d="M14.378 14.357A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1"/><path d="m2 2 20 20"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 8v6"/></symbol><symbol id="i-bell" viewBox="0 0 24 24"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></symbol><symbol id="i-trash-2" viewBox="0 0 24 24"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></symbol><symbol id="i-download" viewBox="0 0 24 24"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></symbol></svg>
<!-- /vast:iconen -->
<a class="skip" href="#inhoud">Naar de inhoud</a>

<!-- vast:kop <a class="bb-button bb-button-small" href="#download" data-cta="bar">Download</a> -->
<header class="top">
  <div class="wrap top-in">
    <a class="top-brand" href="/" aria-label="BuurtBabbel, naar de homepage"><svg class="bb-wordmark" viewBox="48 -681 6268 739.99" aria-hidden="true" focusable="false"><path id="bb-letters" d="M327 13Q264 13 216.5 -18Q169 -49 142.5 -107Q116 -165 116 -245Q116 -330 142 -387.5Q168 -445 215 -474Q262 -503 326 -503Q391 -503 442.5 -470Q494 -437 523 -378.5Q552 -320 552 -245Q552 -171 523.5 -112Q495 -53 444.5 -20Q394 13 327 13ZM48 0V-681H210V-345H201V-134H210L168 0ZM295 -143Q334 -143 360.5 -171.5Q387 -200 387 -245Q387 -289 360.5 -318.5Q334 -348 295 -348Q256 -348 229 -318.5Q202 -289 202 -245Q202 -200 229 -171.5Q256 -143 295 -143ZM763 13Q709 13 674.5 -3Q640 -19 621 -46.5Q602 -74 594.5 -110.5Q587 -147 587 -189V-490H749V-207Q749 -170 763.5 -157.5Q778 -145 801 -145Q819 -145 836.5 -151Q854 -157 871.5 -169Q889 -181 906 -200L940 -120H890V-490H1053V0H933L900 -101L959 -94Q935 -67 904 -42.5Q873 -18 837.5 -2.5Q802 13 763 13ZM1298 13Q1244 13 1209.5 -3Q1175 -19 1156 -46.5Q1137 -74 1129.5 -110.5Q1122 -147 1122 -189V-490H1284V-207Q1284 -170 1298.5 -157.5Q1313 -145 1336 -145Q1354 -145 1371.5 -151Q1389 -157 1406.5 -169Q1424 -181 1441 -200L1475 -120H1425V-490H1588V0H1468L1435 -101L1494 -94Q1470 -67 1439 -42.5Q1408 -18 1372.5 -2.5Q1337 13 1298 13ZM1784 -490 1826 -353V0H1664V-490ZM1788 -258 1762 -269V-397L1772 -408Q1784 -426 1807.5 -448Q1831 -470 1861.5 -486.5Q1892 -503 1925 -503Q1941 -503 1954 -500.5Q1967 -498 1974 -493V-345H1941Q1879 -345 1840.5 -324.5Q1802 -304 1788 -258ZM2283 8Q2196 8 2146.5 -33Q2097 -74 2097 -169V-484L2095 -490L2129 -609H2259V-213Q2259 -177 2275.5 -162Q2292 -147 2319 -147Q2334 -147 2347.5 -150Q2361 -153 2370 -156V-4Q2351 2 2330 5Q2309 8 2283 8ZM2021 -340V-490H2370V-340ZM2720 13Q2657 13 2609.5 -18Q2562 -49 2535.5 -107Q2509 -165 2509 -245Q2509 -330 2535 -387.5Q2561 -445 2608 -474Q2655 -503 2719 -503Q2784 -503 2835.5 -470Q2887 -437 2916 -378.5Q2945 -320 2945 -245Q2945 -171 2916.5 -112Q2888 -53 2837.5 -20Q2787 13 2720 13ZM2441 0V-681H2603V-345H2594V-134H2603L2561 0ZM2688 -143Q2727 -143 2753.5 -171.5Q2780 -200 2780 -245Q2780 -289 2753.5 -318.5Q2727 -348 2688 -348Q2649 -348 2622 -318.5Q2595 -289 2595 -245Q2595 -200 2622 -171.5Q2649 -143 2688 -143ZM3130 13Q3078 13 3038 -7.5Q2998 -28 2975.5 -65.5Q2953 -103 2953 -151Q2953 -203 2977.5 -239.5Q3002 -276 3042.5 -295.5Q3083 -315 3132 -315Q3205 -315 3251 -281.5Q3297 -248 3311 -183L3245 -198V-309Q3245 -334 3227 -352Q3209 -370 3171 -370Q3144 -370 3109 -363Q3074 -356 3035 -337L2989 -452Q3033 -474 3086 -488.5Q3139 -503 3196 -503Q3265 -503 3312.5 -478Q3360 -453 3384 -407.5Q3408 -362 3408 -300V0H3272L3241 -97L3311 -119Q3296 -58 3251.5 -22.5Q3207 13 3130 13ZM3185 -97Q3213 -97 3230 -112Q3247 -127 3247 -151Q3247 -174 3230 -189Q3213 -204 3185 -204Q3155 -204 3138.5 -189Q3122 -174 3122 -151Q3122 -127 3138.5 -112Q3155 -97 3185 -97ZM3754 13Q3691 13 3643.5 -18Q3596 -49 3569.5 -107Q3543 -165 3543 -245Q3543 -330 3569 -387.5Q3595 -445 3642 -474Q3689 -503 3753 -503Q3818 -503 3869.5 -470Q3921 -437 3950 -378.5Q3979 -320 3979 -245Q3979 -171 3950.5 -112Q3922 -53 3871.5 -20Q3821 13 3754 13ZM3475 0V-681H3637V-345H3628V-134H3637L3595 0ZM3722 -143Q3761 -143 3787.5 -171.5Q3814 -200 3814 -245Q3814 -289 3787.5 -318.5Q3761 -348 3722 -348Q3683 -348 3656 -318.5Q3629 -289 3629 -245Q3629 -200 3656 -171.5Q3683 -143 3722 -143ZM4297 13Q4234 13 4186.5 -18Q4139 -49 4112.5 -107Q4086 -165 4086 -245Q4086 -330 4112 -387.5Q4138 -445 4185 -474Q4232 -503 4296 -503Q4361 -503 4412.5 -470Q4464 -437 4493 -378.5Q4522 -320 4522 -245Q4522 -171 4493.5 -112Q4465 -53 4414.5 -20Q4364 13 4297 13ZM4018 0V-681H4180V-345H4171V-134H4180L4138 0ZM4265 -143Q4304 -143 4330.5 -171.5Q4357 -200 4357 -245Q4357 -289 4330.5 -318.5Q4304 -348 4265 -348Q4226 -348 4199 -318.5Q4172 -289 4172 -245Q4172 -200 4199 -171.5Q4226 -143 4265 -143ZM4783 9Q4709 9 4653.5 -22Q4598 -53 4567 -110Q4536 -167 4536 -245Q4536 -320 4567 -378Q4598 -436 4653.5 -469.5Q4709 -503 4783 -503Q4860 -503 4915 -468Q4970 -433 5000 -375.5Q5030 -318 5030 -247Q5030 -231 5029 -218Q5028 -205 5026 -197H4657V-307H4901L4887 -271Q4887 -318 4862 -348Q4837 -378 4785 -378Q4737 -378 4709 -350Q4681 -322 4681 -275V-220Q4681 -169 4711 -141.5Q4741 -114 4795 -114Q4838 -114 4863.5 -130.5Q4889 -147 4906 -173L5014 -115Q4983 -58 4923 -24.5Q4863 9 4783 9ZM5229 5Q5189 5 5154 -10.5Q5119 -26 5097.5 -61Q5076 -96 5076 -154V-681H5237V-211Q5237 -173 5249.5 -162.5Q5262 -152 5284 -152V1Q5275 3 5258.5 4Q5242 5 5229 5Z"/><circle class="bb-dot" cx="5476" cy="-140" r="140"/><g class="bb-dot bb-pin"><path class="bb-tip" d="M5826-140L5925-41 5826 58 5727-41Z"/><circle cx="5826" cy="-140" r="140"/></g><circle class="bb-dot" cx="6176" cy="-140" r="140"/><circle class="bb-ring" cx="5826" cy="-140" r="140"/></svg></a>
    <nav class="top-wide" aria-label="Menu">
      <a class="top-link" href="/in-de-buurt" data-nav="buurt" data-cta="nav_buurt">Jouw buurt</a>
      <a class="top-link" href="/activiteiten" data-nav="activiteiten" data-cta="nav_activiteiten">Activiteiten</a>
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
          <li><a href="/activiteiten" data-nav="activiteiten" data-cta="nav_activiteiten">Activiteiten</a></li>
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

<section class="lead" aria-labelledby="titel" data-scene="over">
  <div class="wrap lead-in">
    <div>
      <h1 class="bb-hero" id="titel">Over BuurtBabbel</h1>
      <p class="bb-lead">Het buurthuis heeft een agenda, en de bibliotheek, de kerk en het theater ook. BuurtBabbel leest ze en maakt er één lijst van voor jouw buurt.</p>
      <div class="get">
        <a class="bb-button" href="/in-de-buurt" data-cta="zoek_je_buurt">Zoek je buurt</a>
        <a class="bb-button bb-button-quiet" href="mailto:contact@buurtbabbel.app" data-cta="mail">Mail ons</a>
      </div>
    </div>
    <div class="view view-tall">
      <!-- vast:foto gevels-staand eerst -->
<picture><source type="image/avif" srcset="/assets/site/foto/gevels-staand-800.avif?v=c39cc58a37 800w, /assets/site/foto/gevels-staand-1200.avif?v=0cd8450e0a 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/gevels-staand-800.webp?v=938e5852b3" srcset="/assets/site/foto/gevels-staand-800.webp?v=938e5852b3 800w, /assets/site/foto/gevels-staand-1200.webp?v=a351451b40 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1494" alt="" fetchpriority="high"></picture>
<!-- /vast:foto -->
<?php if ($four !== null): ?>
      <div class="view-app gather" data-gather>
        <div class="bb-pills gather-pick" role="group" aria-label="Kies hoe je ze ziet">
          <button class="bb-pill" type="button" aria-pressed="true">Vier sites</button>
          <button class="bb-pill" type="button" aria-pressed="false">Eén lijst</button>
        </div>
        <div class="gather-card">
          <p class="bb-subheading gather-day"><?= bb_h(bb_ucfirst($away < 2 || $away > 6 ? bb_day_words($four['day'], $today) : BB_DAYS[(int) bb_day($four['day'])->format('w')]) . ' ' . $four['place']['in']) ?></p>
          <ul>
<?php foreach ($four['items'] as $item): ?>
<?php [$colour, $icon] = BB_TILES[$item['type'] ?? ''] ?? BB_TILES['']; ?>
<?php $site = bb_host($item['source']['url']); ?>
            <li class="bb-item">
              <span class="bb-thumb bb-kind-<?= $colour ?>"><?= bb_icon($icon) ?></span>
              <div class="bb-item-words">
                <p class="bb-meta gather-site" aria-hidden="true"><?= bb_h($site) ?></p>
                <div class="gather-words">
                  <a class="bb-item-title" href="<?= bb_h($item['source']['url']) ?>" rel="noopener" data-row="over"><?= bb_h($item['title']) ?></a>
                  <p class="bb-meta facts"><span><b><time datetime="<?= bb_h($item['day'] . 'T' . $item['time']) ?>"><?= bb_h($item['time']) ?></time></b></span> <span class="gather-from"><span class="dot" aria-hidden="true">·</span> <?= bb_h($site) ?></span></p>
                </div>
              </div>
            </li>
<?php endforeach; ?>
          </ul>
        </div>
      </div>
<?php endif; ?>
    </div>
  </div>
</section>

<?php if ($sites !== []): ?>
<section class="part" id="sites" aria-labelledby="sites-titel" data-scene="sites">
  <div class="wrap">
    <div class="part-head">
      <h2 class="bb-section" id="sites-titel">Welke sites lezen we?</h2>
      <p class="bb-lead">Dat verschilt per plaats. Kies er een en je ziet van welke sites er nu iets op BuurtBabbel staat.</p>
    </div>
    <div class="bb-pills sites-pick" data-towns role="group" aria-label="Kies een plaats">
<?php foreach ($sites as $i => ['place' => $place]): ?>
      <button class="bb-pill" type="button" aria-pressed="<?= $i === 0 ? 'true' : 'false' ?>"><?= bb_h($place['name']) ?></button>
<?php endforeach; ?>
    </div>
    <ul class="sites" data-sites>
<?php foreach ($sites as $i => ['place' => $place, 'names' => $names, 'more' => $more]): ?>
      <li<?= $i === 0 ? ' class="is-now"' : '' ?>>
        <h3 class="bb-heading sites-place"><?= bb_h($place['name']) ?></h3>
        <ul class="sites-names">
<?php foreach ($names as $name): ?>
          <li><?= bb_h($name) ?></li>
<?php endforeach; ?>
        </ul>
        <p><?= $more === 0 ? '' : 'En nog ' . $more . ' andere. ' ?><a class="bb-link" href="/<?= bb_h($place['path']) ?>" data-cta="bekijk_plaats">Kijk wat er <?= bb_h($place['in']) ?> te doen is</a></p>
      </li>
<?php endforeach; ?>
    </ul>
    <p class="road-more">Staat jouw site er niet bij? <a class="bb-link" href="mailto:contact@buurtbabbel.app?subject=Onze%20agenda">Mail ons het adres</a>, dan kijken wij of het erbij kan. <a class="bb-link" href="/organisatoren">Zo werkt het voor organisatoren</a>.</p>
  </div>
</section>
<?php endif; ?>

<section class="part" id="werkwijze" aria-labelledby="werkwijze-titel" data-scene="werkwijze">
  <div class="wrap">
    <h2 class="bb-section" id="werkwijze-titel">Zo werkt het</h2>
    <ol class="road" data-rise>
      <li><h3 class="bb-heading">We lezen openbare sites</h3><p>Bij een agenda of een nieuwssite kijken we een paar keer per dag of er iets nieuws staat.</p></li>
      <li><h3 class="bb-heading">We houden het kort</h3><p>We halen de dag, de tijd en de plek eruit, met een paar regels tekst. Voor een deel doet AI dat, en dat gaat soms mis. Daarom staat de link naar de site er altijd bij.</p></li>
      <li><h3 class="bb-heading">Jij kiest je buurt</h3><p>In de app bepaal je hoe ver je kijkt, van 1 tot 20 kilometer. Op deze site zie je het per stad, dorp en wijk.</p></li>
    </ol>
    <p class="road-more">Precies weten welke gegevens we gebruiken? Dat staat bij <a class="bb-link" href="/bronnen">bronnen</a>. Hoe vaak we een site bezoeken, lees je bij <a class="bb-link" href="/crawler">onze crawler</a>.</p>
  </div>
</section>

<section class="part" id="beloofd" aria-labelledby="beloofd-titel" data-scene="beloofd">
  <div class="wrap pair pair-turned">
    <div class="pair-words">
      <h2 class="bb-section" id="beloofd-titel">Dit mag je van ons verwachten</h2>
      <ul class="facts">
        <li><svg class="bb-icon" aria-hidden="true"><use href="#i-external-link"/></svg>Bij elk bericht staat van welke site het komt, met de link.</li>
        <li><svg class="bb-icon" aria-hidden="true"><use href="#i-user"/></svg>In de app vragen we je naam en e-mailadres niet. Je hoeft geen account te maken.</li>
        <li><svg class="bb-icon" aria-hidden="true"><use href="#i-megaphone-off"/></svg>Er staan geen advertenties in, en niemand kan betalen om bovenaan te komen.</li>
        <li><svg class="bb-icon" aria-hidden="true"><use href="#i-bell"/></svg>Je kiest zelf welke meldingen je krijgt. ’s&nbsp;Nachts sturen we niets.</li>
        <li><svg class="bb-icon" aria-hidden="true"><use href="#i-trash-2"/></svg><p>Gaat een bericht over jou of je huis? <a class="bb-link" href="/vragen#over-mij">Mail ons</a>, dan halen we het binnen twee werkdagen weg.</p></li>
      </ul>
    </div>
    <div class="view stage">
      <!-- vast:foto huizen-staand -->
<picture><source type="image/avif" srcset="/assets/site/foto/huizen-staand-800.avif?v=c22fd8b08a 800w, /assets/site/foto/huizen-staand-1200.avif?v=bca5e12260 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/huizen-staand-800.webp?v=50dde581a8" srcset="/assets/site/foto/huizen-staand-800.webp?v=50dde581a8 800w, /assets/site/foto/huizen-staand-1200.webp?v=ced10b3423 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1500" alt="" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:toestel {"frames":[
        {"scherm":"bericht","name":"Een bericht","alt":"Een bericht in de app: de kop, een korte samenvatting, de naam van de bron en een knop naar het hele artikel."}
      ]} -->
<figure class="device"><div class="device-in"><div class="frame" data-name="Een bericht"><picture><source srcset="/assets/app/scherm/bericht-donker-402.webp?v=b90033240d 402w, /assets/app/scherm/bericht-donker-804.webp?v=450eab255d 804w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/scherm/bericht-804.webp?v=0bbbf27548" srcset="/assets/app/scherm/bericht-402.webp?v=93cebe3e5d 402w, /assets/app/scherm/bericht-804.webp?v=0bbbf27548 804w" sizes="(min-width: 60rem) 20rem, 17rem" width="804" height="1748" alt="Een bericht in de app: de kop, een korte samenvatting, de naam van de bron en een knop naar het hele artikel." loading="lazy" decoding="async"></picture></div></div></figure>
<!-- /vast:toestel -->
    </div>
  </div>
</section>

<section class="part" id="wie" aria-labelledby="wie-titel" data-scene="wie">
  <div class="wrap duo split-in">
    <div>
      <h2 class="bb-section" id="wie-titel">Wie maakt BuurtBabbel?</h2>
      <p class="bb-lead">BuurtBabbel is van Thinkaholic, de eenmanszaak van Martijn van der Laan in Rotterdam. We horen niet bij een gemeente, een krant of een omroep.</p>
    </div>
    <div class="us" data-us>
      <svg class="bb-wordmark" viewBox="48 -681 6268 739.99" role="img" aria-label="BuurtBabbel"><use href="#bb-letters"/><circle class="bb-dot" cx="5476" cy="-140" r="140"/><g class="bb-dot bb-pin"><path class="bb-tip" d="M5826-140L5925-41 5826 58 5727-41Z"/><circle cx="5826" cy="-140" r="140"/></g><circle class="bb-dot" cx="6176" cy="-140" r="140"/><circle class="bb-ring" cx="5826" cy="-140" r="140"/></svg>
      <dl>
        <div><dt>Bedrijf</dt><dd>Thinkaholic, KvK&nbsp;65338340</dd></div>
        <div><dt>Adres</dt><dd>Coolsingel&nbsp;104, 3011&nbsp;AG Rotterdam</dd></div>
        <div><dt>Mail</dt><dd><a class="bb-link" href="mailto:contact@buurtbabbel.app" data-cta="mail">contact@<wbr>buurtbabbel.app</a></dd></div>
      </dl>
    </div>
  </div>
</section>

<section class="part" id="pers" aria-labelledby="pers-titel" data-scene="pers">
  <div class="wrap">
    <div class="part-head">
      <h2 class="bb-section" id="pers-titel">Schrijf je over BuurtBabbel?</h2>
      <p class="bb-lead">Voor de wijkkrant, een nieuwsbrief of je eigen site. Deze tekst en beelden mag je overnemen.</p>
    </div>
    <div class="press">
      <div class="sheet press-texts">
        <div data-piece>
          <div class="press-kind"><h3 class="bb-subheading">In het kort</h3><button class="bb-button bb-button-small bb-button-quiet" type="button" data-copy-text aria-label="Kopieer de korte tekst" hidden>Kopieer</button></div>
          <p>BuurtBabbel is een gratis app waarin je ziet wat er in je buurt te doen is, welk nieuws er is en wat de gemeente van plan is. Kijk op buurtbabbel.app.</p>
        </div>
        <div data-piece>
          <div class="press-kind"><h3 class="bb-subheading">Iets langer</h3><button class="bb-button bb-button-small bb-button-quiet" type="button" data-copy-text aria-label="Kopieer de langere tekst" hidden>Kopieer</button></div>
          <p>Het buurthuis heeft een agenda, en de bibliotheek, de kerk en het theater ook. De gratis app BuurtBabbel zet ze in één lijst, met het nieuws uit de buurt en de plannen van de gemeente erbij.</p>
          <p>Je vult je postcode in en kiest zelf hoe ver je kijkt. Bij elk bericht staat van welke site het komt, met een link. Een account is niet nodig.</p>
          <p>BuurtBabbel is er voor iPhone en Android en komt uit Rotterdam. Op buurtbabbel.app zie je ook zonder app wat er in je stad, dorp of wijk te doen is.</p>
        </div>
        <p class="bb-hidden" role="status" data-said></p>
      </div>
      <ul class="press-files">
        <li class="press-logo"><span class="press-shown"><svg class="bb-wordmark" viewBox="48 -681 6268 739.99" aria-hidden="true" focusable="false"><use href="#bb-letters"/><circle cx="5476" cy="-140" r="140"/><g class="bb-pin"><path d="M5826-140L5925-41 5826 58 5727-41Z"/><circle cx="5826" cy="-140" r="140"/></g><circle cx="6176" cy="-140" r="140"/></svg></span>
          <span class="press-name">Logo</span><span class="press-get"><a class="bb-link" href="/assets/over/pers/buurtbabbel-logo.svg?v=f69e28186f" download data-cta="pers_logo_svg" aria-label="Logo als svg"><svg class="bb-icon" aria-hidden="true"><use href="#i-download"/></svg>svg</a> <a class="bb-link" href="/assets/over/pers/buurtbabbel-logo.png" download data-cta="pers_logo_png" aria-label="Logo als png"><svg class="bb-icon" aria-hidden="true"><use href="#i-download"/></svg>png</a></span></li>
        <li><span class="press-shown"><img src="/app-icon.png" width="180" height="180" alt="" loading="lazy" decoding="async"></span>
          <span class="press-name">App-icoon</span><span class="press-get"><a class="bb-link press-all" href="/assets/over/pers/buurtbabbel-icoon.png" download data-cta="pers_icoon" aria-label="App-icoon als png"><svg class="bb-icon" aria-hidden="true"><use href="#i-download"/></svg></a></span></li>
        <li><span class="press-shown press-screen"><img src="/assets/app/scherm/vandaag-402.webp?v=dff6bfd943" width="402" height="874" alt="" loading="lazy" decoding="async"></span>
          <span class="press-name">Vandaag</span><span class="press-get"><a class="bb-link press-all" href="/assets/over/pers/buurtbabbel-vandaag.jpg?v=11fc74c8dd" download data-cta="pers_vandaag" aria-label="Het scherm Vandaag als jpg"><svg class="bb-icon" aria-hidden="true"><use href="#i-download"/></svg></a></span></li>
        <li><span class="press-shown press-screen"><img src="/assets/app/scherm/agenda-402.webp?v=34598b0111" width="402" height="874" alt="" loading="lazy" decoding="async"></span>
          <span class="press-name">Agenda</span><span class="press-get"><a class="bb-link press-all" href="/assets/over/pers/buurtbabbel-agenda.jpg?v=b03135220b" download data-cta="pers_agenda" aria-label="Het scherm Agenda als jpg"><svg class="bb-icon" aria-hidden="true"><use href="#i-download"/></svg></a></span></li>
        <li><span class="press-shown press-screen"><img src="/assets/app/scherm/om-de-hoek-402.webp?v=b845eec5eb" width="402" height="874" alt="" loading="lazy" decoding="async"></span>
          <span class="press-name">Om de hoek</span><span class="press-get"><a class="bb-link press-all" href="/assets/over/pers/buurtbabbel-om-de-hoek.jpg?v=76b7992861" download data-cta="pers_om_de_hoek" aria-label="Het scherm Om de hoek als jpg"><svg class="bb-icon" aria-hidden="true"><use href="#i-download"/></svg></a></span></li>
      </ul>
    </div>
    <p class="road-more">Een vraag voor een artikel? <a class="bb-link" href="mailto:contact@buurtbabbel.app?subject=Artikel%20over%20BuurtBabbel" data-cta="pers_mail">Mail ons</a>. Een poster voor je buurthuis of winkel <a class="bb-link" href="/organisatoren#poster">maak je zelf</a>.</p>
  </div>
</section>

<!-- vast:download over -->
<section class="part last" id="download" aria-labelledby="download-titel" data-scene="download">
  <div class="wrap">
    <div class="bb-plate last-plate">
      <div>
        <h2 class="bb-section" id="download-titel">Download de app</h2>
        <p class="bb-lead">Gratis, voor iPhone en Android.</p>
        <div class="get" data-ctas>
        <a class="bb-button" data-store="ios" data-cta="einde" href="https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&amp;ct=over-einde&amp;mt=8">Download voor iPhone</a>
        <a class="bb-button" data-store="android" data-cta="einde" href="https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&amp;referrer=utm_source%3Dwebsite%26utm_medium%3Dover%26utm_campaign%3Dover-einde">Download voor Android</a>
      </div>
      </div>
      <a class="last-qr" href="/download?utm_source=website&amp;utm_medium=qr&amp;utm_campaign=over-qr" data-cta="einde_qr">
        <img src="/assets/site/qr/over.svg?v=10ffa17af3" width="136" height="136" alt="" loading="lazy" decoding="async">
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
          <li><a href="/weekoverzicht">Overzicht per mail</a></li>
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
