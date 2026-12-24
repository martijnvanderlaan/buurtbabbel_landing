<?php

declare(strict_types=1);

/*
 * Deelpagina voor een gedeeld event (/e/<code>) of nieuwsbericht (/n/<code>).
 * .htaccess stuurt beide routes hierheen. Op open.buurtbabbel.app is dit de
 * terugval van de knop "Bekijk in de app": opende de app niet, dan staat hij
 * er waarschijnlijk niet op en gaat de bezoeker door naar de store.
 */

require __DIR__ . '/places/lib.php';

// Soort en code komen uit het pad (/e/<code> of /n/<code>), niet uit de querystring:
// die hangt .htaccess erachter (QSA), dus een eigen ?c= of ?k= zou anders voorgaan.
$requestPath = (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?: '');
if (preg_match('#^/(e|n)/([^/]*)/?$#', $requestPath, $fromPath) === 1) {
    $segment = $fromPath[1];
    $code = $fromPath[2];
} else {
    $segment = ($_GET['k'] ?? '') === 'n' ? 'n' : 'e';
    $code = is_string($_GET['c'] ?? null) ? (string) $_GET['c'] : '';
}
if (!bb_valid_code($code)) {
    $code = '';
}
$shareId = bb_clean_share_id($_GET['s'] ?? null);
$host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$isOpenHost = $host === BB_OPEN_HOST;

if ($isOpenHost) {
    // Terugval van de knop: geen gegevens nodig, alleen door naar de store.
    $fetch = ['status' => 'open', 'item' => null];
} elseif ($code !== '') {
    $fetch = bb_fetch_item($code);
} else {
    $fetch = ['status' => 'gone', 'item' => null];
}
$item = $fetch['item'];
$found = $fetch['status'] === 'found' && is_array($item);
$gone = $fetch['status'] === 'gone';

if ($found) {
    $kind = $item['kind'] === 'news' ? 'news' : 'event';
    $segment = $kind === 'news' ? 'n' : 'e';
} else {
    $kind = $segment === 'n' ? 'news' : 'event';
}

// Een verlopen item opent in de app op Vandaag, net als een uitnodiging.
$path = $gone
    ? '/download' . ($shareId === '' ? '' : '?s=' . $shareId)
    : '/' . $segment . '/' . $code . ($shareId === '' ? '' : '?s=' . $shareId);
$canonical = $code === '' ? BB_SITE . '/download' : bb_item_url($segment, $code);
$shareUrl = $code === '' ? $canonical : bb_item_url($segment, $code, $shareId);
// Wat iOS aan de app geeft na "Open" in de Smart App Banner; via=banner laat
// de app zien dat de link via deze pagina kwam.
$bannerUrl = $shareUrl . (str_contains($shareUrl, '?') ? '&' : '?') . 'via=banner';
$openUrl = 'https://' . BB_OPEN_HOST . $path;
$appStoreUrl = bb_app_store_url('delen');
$playUrl = bb_play_url('share', 'delen', $path);
$intentUrl = bb_android_intent_url($path, $playUrl);

$title = $found ? (string) $item['title'] : 'BuurtBabbel';
$when = $found ? trim((string) ($item['when'] ?? '')) : '';
$placeLine = $found ? bb_place_line($item) : '';
$summary = $found ? trim((string) ($item['summary'] ?? '')) : '';
$status = $found ? (string) ($item['status'] ?? 'upcoming') : $fetch['status'];
$source = $found && is_array($item['source'] ?? null) ? $item['source'] : null;
$sourceName = $source !== null ? trim((string) ($source['name'] ?? '')) : '';
$sourceUrl = $source !== null ? trim((string) ($source['url'] ?? '')) : '';
if ($sourceUrl !== '' && preg_match('#^https?://#i', $sourceUrl) !== 1) {
    $sourceUrl = '';
}
$upcoming = $found && is_array($item['upcoming'] ?? null) ? $item['upcoming'] : [];
$isPast = $found && $kind === 'event' && $status === 'past';
// Uit het weekoverzicht per mail. Wie dat leest, heeft de app vaak niet en wil naar de activiteit
// zelf: de site van de organisator staat voorop, dan de agenda, en de app pas daarna.
$fromMail = $found && $kind === 'event' && ($_GET['via'] ?? null) === 'mail';
// De buurtpagina van de plek waar dit speelt: ook zonder app is daar de rest te zien.
$placePage = $found && BB_PLACES_ON ? bb_place_named((string) ($item['place'] ?? ''), (string) ($item['city'] ?? '')) : null;

// Tekst onder de titel in WhatsApp, iMessage en andere voorbeeldkaarten.
if ($found) {
    $metaParts = array_values(array_filter([$when, $placeLine], static fn ($p) => $p !== ''));
    $lead = implode(' · ', $metaParts);
    $description = $kind === 'event'
        ? bb_shorten(trim($lead . ($summary !== '' ? '. ' . $summary : '')), 200)
        : bb_shorten($summary !== '' ? $summary : $lead, 200);
    $image = BB_API . '/public/items/' . rawurlencode($code) . '/card.png';
    $imageAlt = trim($title . ($lead !== '' ? ', ' . $lead : ''));
} else {
    $description = 'Gratis app met activiteiten, nieuws en plannen van de gemeente uit jouw buurt. Zonder account.';
    $image = BB_SITE . '/assets/share/uitnodiging.png?v=3';
    $imageAlt = 'BuurtBabbel: weet wat er speelt in je buurt';
}

// Niet gevonden: 404. Backend onbereikbaar: toch 200 met de algemene kaart,
// zodat een linkvoorbeeld in WhatsApp niet leeg blijft.
http_response_code($gone && !$isOpenHost ? 404 : 200);
bb_security_headers();
header('Cache-Control: ' . ($found ? 'public, max-age=300' : 'no-store'));
header('Content-Type: text/html; charset=utf-8');

$data = [
    'page' => $isOpenHost ? 'open_fallback' : 'share_item',
    'posthogKey' => 'phc_t4n24ihnpAisjjniwUQ6CgUPYaKo7XC8wq4tEny8yikF',
    'shareId' => $shareId,
    'itemKind' => $kind,
    'itemCode' => $code,
    'itemStatus' => $status,
    'via' => $fromMail ? 'mail' : null,
    'links' => [
        'open' => $openUrl,
        'intent' => $intentUrl,
        'appStore' => $appStoreUrl,
        'play' => $playUrl,
        'page' => $shareUrl,
    ],
];

$pageTitle = $found ? $title . ' · BuurtBabbel' : ($gone ? 'Niet meer beschikbaar · BuurtBabbel' : 'BuurtBabbel');
?>
<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= bb_h($pageTitle) ?></title>
<meta name="description" content="<?= bb_h($description) ?>">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="<?= bb_h($canonical) ?>">
<link rel="icon" href="/assets/share/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/share/icon-180.png">
<?php if (!$isOpenHost && $found): ?>
<meta name="apple-itunes-app" content="app-id=<?= BB_APP_STORE_ID ?>, app-argument=<?= bb_h($bannerUrl) ?>">
<?php endif; ?>
<meta property="og:type" content="website">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:locale" content="nl_NL">
<meta property="og:url" content="<?= bb_h($canonical) ?>">
<meta property="og:title" content="<?= bb_h($found ? $title : 'BuurtBabbel: weet wat er speelt in je buurt') ?>">
<meta property="og:description" content="<?= bb_h($description) ?>">
<meta property="og:image" content="<?= bb_h($image) ?>">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="<?= bb_h($imageAlt) ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/share/share.css?v=07acb74e46">
<script src="/assets/share/share.js?v=0933ff6daf" defer></script>
</head>
<body data-page="<?= $isOpenHost ? 'open_fallback' : 'share_item' ?>">
<?= bb_json_block($data) ?>
<header class="top">
  <a class="brand" href="/" aria-label="BuurtBabbel"><span class="wordmark" aria-hidden="true">buurtbabbel<svg class="wordmark-mark" viewBox="-52.5 -15 105 36.2132" focusable="false"><circle cx="-37.5" cy="0" r="15"/><circle cx="37.5" cy="0" r="15"/><path class="wordmark-pin" d="M10.6066 10.6066A15 15 0 1 0 -10.6066 10.6066L0 21.2132Z"/></svg></span></a>
  <picture class="neighbours">
    <source srcset="/assets/street/buren/dwight-bep-avond.webp?v=98336d3532" media="(prefers-color-scheme: dark)">
    <img src="/assets/street/buren/dwight-bep.webp?v=c96b6943e7" width="1044" height="522" alt="">
  </picture>
</header>
<main class="wrap">
<?php if ($isOpenHost): ?>
  <section class="card center">
    <h1 class="title">BuurtBabbel openen</h1>
    <p class="body">Gebeurt er niets? Dan staat de app nog niet op je telefoon. Download hem gratis en je komt meteen bij <?= $kind === 'news' ? 'dit bericht' : 'deze activiteit' ?> uit.</p>
    <div class="stores">
      <a class="store" data-cta="app_store" data-platform="ios" href="<?= bb_h($appStoreUrl) ?>">Download in de App Store</a>
      <a class="store" data-cta="play_store" data-platform="android" href="<?= bb_h($playUrl) ?>">Ontdek het op Google Play</a>
    </div>
    <p class="small"><a href="<?= bb_h($shareUrl) ?>">Terug naar de pagina</a></p>
  </section>
<?php elseif ($found): ?>
  <article class="card">
    <div class="head">
<?php if ($kind === 'event' && is_string($item['startsAt'] ?? null)):
    $start = new DateTimeImmutable((string) $item['startsAt']);
    $start = $start->setTimezone(new DateTimeZone('Europe/Amsterdam'));
    $days = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
    $months = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
?>
      <div class="tile" aria-hidden="true">
        <span class="tile-day"><?= bb_h($days[(int) $start->format('w')]) ?></span>
        <span class="tile-num"><?= bb_h($start->format('j')) ?></span>
        <span class="tile-month"><?= bb_h($months[(int) $start->format('n') - 1]) ?></span>
      </div>
<?php else: ?>
      <span class="pill"><?= $kind === 'news' ? 'Nieuws' : 'Activiteit' ?></span>
<?php endif; ?>
    </div>
    <h1 class="title"><?= bb_h($title) ?></h1>
<?php if ($when !== '' || $placeLine !== ''): ?>
    <p class="meta"><?= bb_h(implode(' · ', array_values(array_filter([$when, $placeLine], static fn ($p) => $p !== '')))) ?></p>
<?php endif; ?>
<?php if ($isPast): ?>
    <p class="notice">Deze activiteit is voorbij.</p>
<?php endif; ?>
<?php if ($summary !== ''): ?>
    <p class="body"><?= bb_h($summary) ?></p>
<?php endif; ?>
<?php if ($sourceUrl !== '' && !$fromMail): ?>
    <p class="source"><a data-cta="bron" href="<?= bb_h($sourceUrl) ?>" rel="noopener">Meer info bij <?= bb_h($sourceName !== '' ? $sourceName : 'de bron') ?></a></p>
<?php endif; ?>
  </article>

<?php if ($fromMail && ($sourceUrl !== '' || !$isPast)): ?>
  <section class="cta cta-first">
<?php if ($sourceUrl !== ''): ?>
    <a class="button" data-cta="bron" href="<?= bb_h($sourceUrl) ?>" rel="noopener">Naar de site van <?= bb_h($sourceName !== '' ? $sourceName : 'de organisator') ?></a>
<?php endif; ?>
<?php if (!$isPast): ?>
    <a class="button button-quiet" data-cta="agenda" href="<?= bb_h(BB_API . '/public/items/' . rawurlencode($code) . '/event.ics') ?>">Zet in je agenda</a>
<?php endif; ?>
<?php if ($sourceUrl !== '' && !$isPast): ?>
    <p class="small">Kijk voor je gaat even op de site of het doorgaat.</p>
<?php endif; ?>
  </section>
<?php endif; ?>

<?php if ($upcoming !== []): ?>
  <section class="card">
    <h2 class="subtitle">Wat er nu speelt<?= $placeLine !== '' ? ' in ' . bb_h((string) ($item['place'] ?? $item['city'] ?? '')) : '' ?></h2>
    <ul class="list">
<?php foreach (array_slice($upcoming, 0, 3) as $next):
    if (!is_array($next) || !bb_valid_code((string) ($next['code'] ?? ''))) {
        continue;
    }
    $nextSegment = ($next['kind'] ?? '') === 'news' ? 'n' : 'e';
    $nextUrl = bb_item_url($nextSegment, (string) $next['code'], $shareId);
    if ($fromMail) {
        $nextUrl .= (str_contains($nextUrl, '?') ? '&' : '?') . 'via=mail';
    }
?>
      <li><a data-cta="upcoming_item" href="<?= bb_h($nextUrl) ?>"><span class="list-title"><?= bb_h((string) ($next['title'] ?? '')) ?></span><span class="list-meta"><?= bb_h((string) ($next['when'] ?? '')) ?></span></a></li>
<?php endforeach; ?>
    </ul>
<?php if ($placePage !== null): ?>
    <p class="more"><a data-cta="place_page" href="/<?= bb_h($placePage['path']) ?>">Alles <?= bb_h($placePage['in']) ?></a></p>
<?php endif; ?>
  </section>
<?php elseif ($placePage !== null): ?>
  <p class="more more-alone"><a data-cta="place_page" href="/<?= bb_h($placePage['path']) ?>">Kijk wat er nog meer speelt <?= bb_h($placePage['in']) ?></a></p>
<?php endif; ?>

  <section class="cta">
<?php if ($fromMail): ?>
    <h2 class="subtitle">Elke dag zien wat er speelt?</h2>
    <a class="button button-quiet" id="bb-open" data-cta="open_app" href="<?= bb_h($openUrl) ?>">Bekijk in de app</a>
<?php else: ?>
    <a class="button" id="bb-open" data-cta="open_app" href="<?= bb_h($openUrl) ?>">Bekijk in de app</a>
<?php endif; ?>
    <p class="small" id="bb-hint">Gratis voor iPhone en Android, zonder account. Heb je de app al, dan opent hij meteen.</p>
    <div class="desktop" id="bb-desktop" hidden>
      <div class="qr" id="bb-qr" data-url="<?= bb_h($shareUrl) ?>" role="img" aria-label="QR-code naar deze pagina"></div>
      <p class="small">Scan met je telefoon, of download de app:</p>
    </div>
    <div class="stores" id="bb-stores">
      <a class="store" data-cta="app_store" data-platform="ios" href="<?= bb_h($appStoreUrl) ?>">Download in de App Store</a>
      <a class="store" data-cta="play_store" data-platform="android" href="<?= bb_h($playUrl) ?>">Ontdek het op Google Play</a>
    </div>
<?php if (!$fromMail): ?>
    <p class="more"><a data-cta="weekoverzicht" href="/weekoverzicht">Liever één mail per week? Meld je aan voor het weekoverzicht</a></p>
<?php endif; ?>
  </section>
<?php else: ?>
  <section class="card center">
<?php if ($gone): ?>
    <h1 class="title">Dit is niet meer beschikbaar</h1>
    <p class="body"><?= $kind === 'news' ? 'Het bericht' : 'De activiteit' ?> is verlopen of verwijderd. In BuurtBabbel zie je wat er nu speelt in je buurt.</p>
<?php if (BB_PLACES_ON): ?>
    <p class="more"><a data-cta="place_search" href="/in-de-buurt">Zoek je stad, dorp, wijk of postcode</a></p>
<?php endif; ?>
<?php else: ?>
    <h1 class="title">Even geen verbinding</h1>
    <p class="body">We kunnen <?= $kind === 'news' ? 'dit bericht' : 'deze activiteit' ?> nu niet laden. Probeer het zo nog eens, of bekijk het in de app.</p>
<?php endif; ?>
  </section>
  <section class="cta">
    <a class="button" id="bb-open" data-cta="open_app" href="<?= bb_h($openUrl) ?>"><?= $gone ? 'Bekijk wat er speelt in je buurt' : 'Bekijk in de app' ?></a>
    <div class="stores" id="bb-stores">
      <a class="store" data-cta="app_store" data-platform="ios" href="<?= bb_h($appStoreUrl) ?>">Download in de App Store</a>
      <a class="store" data-cta="play_store" data-platform="android" href="<?= bb_h($playUrl) ?>">Ontdek het op Google Play</a>
    </div>
  </section>
<?php endif; ?>
  <p class="about"><?= bb_mark_svg('#0B7670', 34) ?><span>BuurtBabbel is een gratis app met activiteiten, nieuws en plannen van de gemeente uit jouw buurt. Zonder account.</span></p>
</main>
<footer class="foot">
  <a href="/">buurtbabbel.app</a><span aria-hidden="true"> · </span><a href="/privacy">Privacy</a>
</footer>
</body>
</html>
