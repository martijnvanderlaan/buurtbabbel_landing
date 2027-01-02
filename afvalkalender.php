<?php

declare(strict_types=1);

/*
 * /afvalkalender: je vult in op welke dagen je afval wordt opgehaald en ziet meteen je maanden. Die zet je in je agenda
 * (afvalkalender-ics.php) of print je. Invullen doet assets/afvalkalender/afvalkalender.js, en dat blijft in de browser: er
 * zit geen lijst met adressen achter. Van hier komen de maanden zelf, de feestdagen en het jaar.
 *
 * De vaste delen (vast:...) zet npm run build erin, net als in de pagina's zonder PHP. Overal waar {jaar} staat, komt het
 * jaar waar de kalender over gaat: zo klopt de titel ook na nieuwjaar.
 */

require __DIR__ . '/places/html.php';
require __DIR__ . '/places/afval.php';

$today = bb_now()->format('Y-m-d');
$until = bb_waste_until($today);
$year = substr($until, 0, 4);

// Zijn er bijna geen dagen meer over, dan begint het bij de maand erna.
$month = substr($today, 0, 7);
$next = substr(bb_add_days("{$month}-28", 7), 0, 7);
$opens = bb_days_between($today, "{$next}-01") <= 10 && $next <= substr($until, 0, 7) ? $next : $month;

// Zo ziet het eruit als alles is ingevuld. Kiest iemand zelf een dag, dan maakt dit plaats.
$from = static function (string $day, int $weeks) use ($opens): string {
    $date = "{$opens}-01";
    while ((int) bb_day($date)->format('N') !== BB_WASTE_DAYS[$day]) {
        $date = bb_add_days($date, 1);
    }
    return str_replace('-', '', bb_add_days($date, 7 * $weeks));
};
$example = ['gft' => 'wo', 'papier' => 'do.4.' . $from('do', 1), 'plastic' => 'ma.2.' . $from('ma', 0), 'restafval' => 'wo.4.' . $from('wo', 2)];
$rules = array_map('bb_waste_rule', $example);

$week53 = bb_waste_week53($today);
$feasts = [];
for ($day = max($today, "{$year}-01-01"); $day <= $until; $day = bb_add_days($day, 1)) {
    if (bb_waste_feast($day) !== null && bb_day($day)->format('N') !== '7') {
        $feasts[$day] = bb_waste_feast($day);
    }
}

// Waar je je ophaaldagen opzoekt, in de gemeenten die ook hun eigen buurtpagina's hebben. Nagekeken op 25 december 2026.
$places = [
    ['Amsterdam', 'amsterdam.nl', 'https://www.amsterdam.nl/afvalwijzer'],
    ['Apeldoorn', 'circulus.nl', 'https://mijn.circulus.nl/'],
    ['Arnhem', 'arnhem.nl', 'https://www.arnhem.nl/alle-onderwerpen/afval/'],
    ['Breda', 'breda.nl', 'https://www.breda.nl/afvalkalender'],
    ['Delft', 'avalex.nl', 'https://avalex.nl/kalender/'],
    ['Den Haag', 'denhaag.nl', 'https://www.denhaag.nl/nl/afval/huisvuilkalender/'],
    ['Hilversum', 'gad.nl', 'https://inzamelkalender.gad.nl/'],
    ['Nijmegen', 'dar.nl', 'https://afvalkalender.dar.nl/'],
    ['Rotterdam', 'rotterdam.nl', 'https://www.rotterdam.nl/afvalwijzer'],
    ['Tilburg', 'tilburg.nl', 'https://www.tilburg.nl/inwoners/afval/afvalkalender/'],
    ['Utrecht', 'utrecht.nl', 'https://www.utrecht.nl/wonen-en-leven/afval/ophaaldag'],
    ['Zwolle', 'rova.nl', 'https://www.rova.nl/mijn-rova/'],
];

bb_places_headers(true, 900);
ob_start(static fn (string $html): string => str_replace('{jaar}', $year, $html));
?>
<!doctype html>
<html lang="nl">
<head>
<!-- vast:hoofd {
  "page": "afvalkalender",
  "crumb": "Afvalkalender",
  "title": "Afvalkalender {jaar}: zet je ophaaldagen in je agenda of print ze | BuurtBabbel",
  "share": "Maak je eigen afvalkalender",
  "image": "/assets/site/delen/afvalkalender.jpg?v=8679558904",
  "imageAlt": "Maak je eigen afvalkalender. Ernaast een telefoon met de ophaaldagen.",
  "text": "Kies op welke dagen je gft, papier, plastic en restafval worden opgehaald en zie meteen heel {jaar}. Zet het in je agenda of print het. Gratis en zonder adres."
} -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Afvalkalender {jaar}: zet je ophaaldagen in je agenda of print ze | BuurtBabbel</title>
<meta name="description" content="Kies op welke dagen je gft, papier, plastic en restafval worden opgehaald en zie meteen heel {jaar}. Zet het in je agenda of print het. Gratis en zonder adres.">
<link rel="canonical" href="https://buurtbabbel.app/afvalkalender">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<meta name="apple-itunes-app" content="app-id=6785822711">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/app-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:url" content="https://buurtbabbel.app/afvalkalender">
<meta property="og:title" content="Maak je eigen afvalkalender">
<meta property="og:description" content="Kies op welke dagen je gft, papier, plastic en restafval worden opgehaald en zie meteen heel {jaar}. Zet het in je agenda of print het. Gratis en zonder adres.">
<meta property="og:image" content="https://buurtbabbel.app/assets/site/delen/afvalkalender.jpg?v=8679558904">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Maak je eigen afvalkalender. Ernaast een telefoon met de ophaaldagen.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/stijl/stijl.css?v=87400d0a00">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"BuurtBabbel","item":"https://buurtbabbel.app/"},{"@type":"ListItem","position":2,"name":"Afvalkalender","item":"https://buurtbabbel.app/afvalkalender"}]}</script>
<script type="application/json" id="bb-data">{"page":"afvalkalender","posthogKey":"phc_t4n24ihnpAisjjniwUQ6CgUPYaKo7XC8wq4tEny8yikF"}</script>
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
<link rel="stylesheet" href="/assets/afvalkalender/afvalkalender.css?v=ef243fb091">
<script type="module" src="/assets/afvalkalender/afvalkalender.js?v=34e4924757"></script>
</head>
<body class="bb">
<!-- vast:iconen leaf newspaper milk trash-2 chevron-left chevron-right chevron-down external-link calendar-days bell -->
<svg hidden aria-hidden="true"><symbol id="i-leaf" viewBox="0 0 24 24"><path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/></symbol><symbol id="i-newspaper" viewBox="0 0 24 24"><path d="M15 18h-5"/><path d="M18 14h-8"/><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="10" y="6" rx="1"/></symbol><symbol id="i-milk" viewBox="0 0 24 24"><path d="M8 2h8"/><path d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/></symbol><symbol id="i-trash-2" viewBox="0 0 24 24"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></symbol><symbol id="i-chevron-left" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></symbol><symbol id="i-chevron-right" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></symbol><symbol id="i-chevron-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol><symbol id="i-external-link" viewBox="0 0 24 24"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></symbol><symbol id="i-calendar-days" viewBox="0 0 24 24"><path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/></symbol><symbol id="i-bell" viewBox="0 0 24 24"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></symbol></svg>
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
          <li><a href="/afvalkalender" aria-current="page" data-nav="afvalkalender" data-cta="nav_afvalkalender">Afvalkalender</a></li>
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

<section class="lead" aria-labelledby="titel" data-scene="afvalkalender">
  <div class="wrap lead-in lead-tool">
    <div>
      <h1 class="bb-hero" id="titel">Maak je eigen afvalkalender</h1>
      <p class="bb-lead">Kies op welke dagen je afval wordt opgehaald. Je ziet meteen het hele jaar. Zet het in je agenda, of print het voor in de keuken.</p>

      <div class="asks waste" data-waste>
<?php foreach (BB_WASTE as $kind => [$name, $inside]): ?>
        <details name="soort" data-kind="<?= $kind ?>"<?= $kind === 'gft' ? ' open' : '' ?>>
          <summary><?= bb_bin_html($kind, 'bin-off') ?><span class="bb-line-words"><span class="bb-line-label"><?= $name ?></span><span class="bb-meta" data-rhythm><?= $inside ?></span></span><svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary>
          <div class="waste-ask">
            <fieldset data-days>
              <legend>Op welke dag?</legend>
              <div class="bb-pills"><?php foreach (BB_WASTE_DAYS as $day => $number): ?><button class="bb-pill" type="button" aria-pressed="false" data-day-code="<?= $day ?>" aria-label="<?= BB_DAYS[$number] ?>"><?= ucfirst($day) ?></button><?php endforeach ?></div>
            </fieldset>
            <fieldset data-often>
              <legend>Hoe vaak?</legend>
              <div class="bb-pills"><button class="bb-pill" type="button" aria-pressed="true" data-every="1">Elke week</button><button class="bb-pill" type="button" aria-pressed="false" data-every="2">Om de week</button><button class="bb-pill" type="button" aria-pressed="false" data-every="3">Elke 3 weken</button><button class="bb-pill" type="button" aria-pressed="false" data-every="4">Elke 4 weken</button><button class="bb-pill" type="button" aria-pressed="false" data-every="m1">Eens per maand</button></div>
            </fieldset>
            <fieldset data-which hidden><legend></legend><div class="bb-pills"></div></fieldset>
            <button class="bb-link waste-clear" type="button" data-clear hidden>Haal weg</button>
          </div>
        </details>
<?php endforeach ?>
      </div>
      <p class="bb-meta waste-help">Weet je de dagen niet? <a class="bb-link" href="#ophaaldagen">Zo vind je ze</a>.</p>

      <div class="waste-get" data-get hidden>
        <p class="bb-subheading" id="herinnering">Wanneer wil je een herinnering?</p>
        <div class="bb-pills" role="group" aria-labelledby="herinnering">
          <button class="bb-pill" type="button" aria-pressed="true" data-remind="avond">De avond ervoor, 19:00</button>
          <button class="bb-pill" type="button" aria-pressed="false" data-remind="ochtend">De ochtend zelf, 7:00</button>
        </div>
        <div class="get">
          <a class="bb-button" href="/afvalkalender.ics" data-ics>Zet in je agenda</a>
          <button class="bb-button bb-button-quiet" type="button" data-pass>Print</button>
        </div>
      </div>
      <noscript><p class="bb-meta">Kiezen werkt alleen met JavaScript.</p></noscript>
    </div>

    <div class="view view-tall waste-view">
      <!-- vast:foto kliko-staand eerst -->
<picture><source type="image/avif" srcset="/assets/site/foto/kliko-staand-800.avif?v=6d684cbc56 800w, /assets/site/foto/kliko-staand-1200.avif?v=dbe540b47f 1200w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/kliko-staand-800.webp?v=d3d7751ea9" srcset="/assets/site/foto/kliko-staand-800.webp?v=d3d7751ea9 800w, /assets/site/foto/kliko-staand-1200.webp?v=e704c06c75 1200w" sizes="(min-width: 60rem) 36rem, 100vw" width="1200" height="1680" alt="" fetchpriority="high"></picture>
<!-- /vast:foto -->
      <div class="view-app calendar" data-calendar data-today="<?= $today ?>" data-until="<?= $until ?>">
        <div class="calendar-next" role="status" aria-atomic="true">
          <p class="bb-meta" data-next-label>Zo ziet het eruit</p>
          <p class="calendar-kinds" data-next><?php foreach (array_keys(BB_WASTE) as $kind): ?><span><?= bb_bin_html($kind) ?><?= BB_WASTE[$kind][0] ?></span><?php endforeach ?></p>
        </div>
        <div class="calendar-bar">
          <button class="calendar-step" type="button" data-step="-1" aria-label="Vorige maand"><svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-left"/></svg></button>
          <p class="bb-subheading" data-month-name aria-live="polite"><?= BB_MONTHS[(int) substr($opens, 5)] . ' ' . substr($opens, 0, 4) ?></p>
          <button class="calendar-step" type="button" data-step="1" aria-label="Volgende maand"><svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>
        </div>
        <p class="calendar-title">Afvalkalender <?= $year ?></p>
        <div class="calendar-months">
<?php
for ($each = $month; $each <= substr($until, 0, 7); $each = substr(bb_add_days("{$each}-28", 7), 0, 7)) {
    bb_month_html($each, $rules, $today, $each === $opens);
}
?>
        </div>
        <p class="calendar-note" data-note hidden></p>
        <div class="calendar-key" data-key></div>
      </div>
    </div>
  </div>
</section>

<section class="part" id="ophaaldagen" aria-labelledby="ophaaldagen-titel" data-scene="ophaaldagen">
  <div class="wrap">
    <div class="part-head">
      <h2 class="bb-section" id="ophaaldagen-titel">Zo vind je je ophaaldagen</h2>
      <p class="bb-lead">Ze staan op de site van je gemeente of je afvalbedrijf. Meestal vul je daar je postcode en huisnummer in.</p>
    </div>
    <ul class="sources">
<?php foreach ($places as [$name, $host, $url]): ?>
      <li><a href="<?= $url ?>" rel="noopener" data-cta="ophaaldagen"><b><?= $name ?></b><span class="bb-meta"><?= $host ?></span><svg class="bb-icon" aria-hidden="true"><use href="#i-external-link"/></svg></a></li>
<?php endforeach ?>
    </ul>
    <p class="bb-meta sources-more">Woon je ergens anders? Zoek op ‘afvalkalender’ met de naam van je gemeente erachter.</p>
  </div>
</section>

<section class="part" id="feestdagen" aria-labelledby="feestdagen-titel" data-scene="feestdagen">
  <div class="wrap duo split-in">
    <div>
      <h2 class="bb-section" id="feestdagen-titel">Op een feestdag gaat het vaak anders</h2>
      <p class="bb-lead">Dan rijdt de ophaaldienst meestal eerder of later. Wanneer precies, verschilt per gemeente. Zet je de dagen in je agenda, dan krijg je een week van tevoren een herinnering om het na te kijken.</p>
    </div>
    <ul class="bb-list feasts" aria-label="Feestdagen in <?= $year ?>">
<?php foreach ($feasts as $day => $name): ?>
      <li><b><?= bb_ucfirst($name) ?></b><span class="bb-meta"><?= bb_ucfirst(BB_DAYS[(int) bb_day($day)->format('w')]) ?> <?= bb_day_and_month($day) ?></span></li>
<?php endforeach ?>
    </ul>
  </div>
</section>

<section class="part" id="in-de-app" aria-labelledby="app-titel" data-scene="in_de_app">
  <div class="wrap pair pair-turned">
    <div class="pair-words">
      <h2 class="bb-section" id="app-titel">In de app krijg je vanzelf een seintje</h2>
      <p class="bb-lead">Je vult je dagen één keer in. Is er een keer een andere dag, dan verzet je alleen die. En je ziet er ook wat er te doen is in je buurt.</p>
    </div>
    <div class="view stage">
      <!-- vast:foto geveltuin-staand -->
<picture><source type="image/avif" srcset="/assets/site/foto/geveltuin-staand-800.avif?v=3b8772fc4c 800w, /assets/site/foto/geveltuin-staand-1080.avif?v=f4a089e4b2 1080w" sizes="(min-width: 60rem) 36rem, 100vw"><img class="view-photo" src="/assets/site/foto/geveltuin-staand-800.webp?v=df345e02c5" srcset="/assets/site/foto/geveltuin-staand-800.webp?v=df345e02c5 800w, /assets/site/foto/geveltuin-staand-1080.webp?v=f4a9d8c92f 1080w" sizes="(min-width: 60rem) 36rem, 100vw" width="1080" height="1350" alt="" loading="lazy" decoding="async"></picture>
<!-- /vast:foto -->
      <!-- vast:toestel {"frames":[
        {"film":"afval","name":"Je ophaaldagen","alt":"De afvalkalender in de app: de komende ophaaldagen onder elkaar, met per dag wat er aan de straat moet."},
        {"scherm":"seintje","name":"Een seintje","alt":"De afvalkalender in de app: Krijg een seintje staat aan, de avond ervoor om 19:00. Eronder grof afval op afspraak."}
      ]} -->
<figure class="device"><div class="device-in"><div class="frame" data-name="Je ophaaldagen" data-film="/assets/app/film/afval.mp4?v=fe592ed3bd" data-film-dark="/assets/app/film/afval-donker.mp4?v=2d2ab2f9a5"><picture><source srcset="/assets/app/film/afval-donker-480.webp?v=0c80b4a0ee 480w, /assets/app/film/afval-donker.webp?v=2c2b4f24d7 720w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/film/afval.webp?v=31c9e8c496" srcset="/assets/app/film/afval-480.webp?v=c0bfbf09e3 480w, /assets/app/film/afval.webp?v=31c9e8c496 720w" sizes="(min-width: 60rem) 20rem, 17rem" width="720" height="1566" alt="De afvalkalender in de app: de komende ophaaldagen onder elkaar, met per dag wat er aan de straat moet." loading="lazy" decoding="async"></picture></div>
<div class="frame" data-name="Een seintje" hidden><picture><source srcset="/assets/app/scherm/seintje-donker-402.webp?v=80f7117f3f 402w, /assets/app/scherm/seintje-donker-804.webp?v=92349511a1 804w" sizes="(min-width: 60rem) 20rem, 17rem" media="(prefers-color-scheme: dark)"><img src="/assets/app/scherm/seintje-804.webp?v=70231f6f1a" srcset="/assets/app/scherm/seintje-402.webp?v=3ed2d169e5 402w, /assets/app/scherm/seintje-804.webp?v=70231f6f1a 804w" sizes="(min-width: 60rem) 20rem, 17rem" width="804" height="1748" alt="De afvalkalender in de app: Krijg een seintje staat aan, de avond ervoor om 19:00. Eronder grof afval op afspraak." loading="lazy" decoding="async"></picture></div></div></figure>
<!-- /vast:toestel -->
    </div>
    <!-- vast:keuzes
    calendar-days | Je ophaaldagen | Invullen gaat net als hier, in een paar tikken
    bell | Een seintje | De avond ervoor of de ochtend zelf
    -->
<ul class="shots" data-shots>
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-calendar-days"/></svg><span class="bb-line-words"><span class="bb-line-label">Je ophaaldagen</span><span class="bb-meta">Invullen gaat net als hier, in een paar tikken</span></span></div></li>
        <li><div class="bb-line"><svg class="bb-icon" aria-hidden="true"><use href="#i-bell"/></svg><span class="bb-line-words"><span class="bb-line-label">Een seintje</span><span class="bb-meta">De avond ervoor of de ochtend zelf</span></span></div></li>
      </ul>
<!-- /vast:keuzes -->
  </div>
</section>

<section class="part" id="weten" aria-labelledby="weten-titel" data-scene="weten">
  <div class="wrap duo split-in">
    <h2 class="bb-section" id="weten-titel">Goed om te weten</h2>
    <div class="asks">
<?php if ($week53 !== null): ?>
      <details name="weten"><summary>Klopt ‘om de week’ nog na de jaarwisseling?<svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary><p>Kijk dat even na. <?= $week53 ?> heeft een week 53, en daarna komt week 1. Dat zijn twee oneven weken achter elkaar. Komt de wagen bij jou in de even of in de oneven weken, dan verschuift het. Kies hier dan opnieuw wanneer de volgende keer is.</p></details>
<?php endif ?>
      <details name="weten"><summary>Hoe laat moet het buiten staan?<svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary><p>Dat verschilt per gemeente. In <a class="bb-link" href="https://www.delft.nl/en/node/3259" rel="noopener">Delft</a> mag je container vanaf 21:00 de avond ervoor buiten staan, en uiterlijk om 7:30. In <a class="bb-link" href="https://www.tilburg.nl/inwoners/afval/afvalkalender/" rel="noopener">Tilburg</a> kan het vanaf 20:00, en uiterlijk om 8:00.</p></details>
      <details name="weten"><summary>Hoe zet ik het in mijn agenda?<svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary><p>Tik op ‘Zet in je agenda’. Op een iPhone kies je daarna in welke agenda het moet. Op Android en op een computer krijg je een bestand: open het met je agenda. Gebruik je Google Agenda op een computer, ga dan naar Instellingen en <a class="bb-link" href="https://support.google.com/calendar/answer/37118?hl=nl" rel="noopener">Importeren en exporteren</a>.</p></details>
      <details name="weten"><summary>Bewaren jullie wat ik invul?<svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary><p>Nee. Je keuzes staan alleen in het adres van deze pagina. Bewaar je dat adres of stuur je het naar je huisgenoten, dan staat alles er weer.</p></details>
      <details name="weten"><summary>Waarom vul ik geen adres in?<svg class="bb-icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary><p>Elke gemeente houdt haar eigen lijst met ophaaldagen bij, en die is meestal niet vrij te gebruiken. Daarom zoek je ze één keer zelf op.</p></details>
    </div>
  </div>
</section>

<!-- vast:download afvalkalender -->
<section class="part last" id="download" aria-labelledby="download-titel" data-scene="download">
  <div class="wrap">
    <div class="bb-plate last-plate">
      <div>
        <h2 class="bb-section" id="download-titel">Download de app</h2>
        <p class="bb-lead">Gratis, voor iPhone en Android.</p>
        <div class="get" data-ctas>
        <a class="bb-button" data-store="ios" data-cta="einde" href="https://apps.apple.com/app/apple-store/id6785822711?pt=122156765&amp;ct=afvalkalender-einde&amp;mt=8">Download voor iPhone</a>
        <a class="bb-button" data-store="android" data-cta="einde" href="https://play.google.com/store/apps/details?id=app.buurtbabbel.buurtbabbel&amp;referrer=utm_source%3Dwebsite%26utm_medium%3Dafvalkalender%26utm_campaign%3Dafvalkalender-einde">Download voor Android</a>
      </div>
      </div>
      <a class="last-qr" href="/download?utm_source=website&amp;utm_medium=qr&amp;utm_campaign=afvalkalender-qr" data-cta="einde_qr">
        <img src="/assets/site/qr/afvalkalender.svg?v=66e798a273" width="136" height="136" alt="" loading="lazy" decoding="async">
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
