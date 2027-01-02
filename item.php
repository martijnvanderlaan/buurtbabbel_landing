<?php

declare(strict_types=1);

/*
 * Deelpagina voor een gedeeld event (/e/<code>) of nieuwsbericht (/n/<code>).
 * .htaccess stuurt beide routes hierheen. Op open.buurtbabbel.app is dit de
 * terugval van de knop "Bekijk in de app": opende de app niet, dan staat hij
 * er waarschijnlijk niet op en gaat de bezoeker door naar de store.
 */

require __DIR__ . '/places/page.php';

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
// Gaat het niet door, dan staat de kop uit het nieuws bovenaan. Niet in het voorbeeld hieronder: een chat bewaart dat voorgoed.
$headline = $found ? bb_headline($item, bb_now()->format('Y-m-d')) : null;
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
    $description = 'Weet op tijd wat er speelt in je buurt: activiteiten, nieuws en plannen van de gemeente. Gratis en zonder account.';
    $image = BB_SHARE_IMAGE;
    $imageAlt = BB_SHARE_IMAGE_ALT;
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
<link rel="icon" href="/assets/share/icon.svg?v=aa23aceadf" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/share/icon-180.png">
<?php if (!$isOpenHost && $found): ?>
<meta name="apple-itunes-app" content="app-id=<?= BB_APP_STORE_ID ?>, app-argument=<?= bb_h($bannerUrl) ?>">
<?php endif; ?>
<meta property="og:type" content="website">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:locale" content="nl_NL">
<meta property="og:url" content="<?= bb_h($canonical) ?>">
<meta property="og:title" content="<?= bb_h($found ? $title : 'BuurtBabbel: weet op tijd wat er speelt in je buurt') ?>">
<meta property="og:description" content="<?= bb_h($description) ?>">
<meta property="og:image" content="<?= bb_h($image) ?>">
<meta property="og:image:type" content="image/<?= $image === BB_SHARE_IMAGE ? 'jpeg' : 'png' ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="<?= bb_h($imageAlt) ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/stijl/stijl.css?v=87400d0a00">
<link rel="stylesheet" href="/assets/share/share.css?v=bf0cc22962">
<script src="/assets/share/share.js?v=0933ff6daf" defer></script>
</head>
<body class="bb" data-page="<?= $isOpenHost ? 'open_fallback' : 'share_item' ?>">
<?= bb_json_block($data) ?>

<?= bb_header_html() ?>
<main class="wrap shared" id="inhoud">
<?php
$stores = static function () use ($appStoreUrl, $playUrl): void { ?>
    <div class="get" id="bb-stores">
      <a class="bb-button bb-button-quiet store" data-cta="app_store" data-platform="ios" href="<?= bb_h($appStoreUrl) ?>">Download voor iPhone</a>
      <a class="bb-button bb-button-quiet store" data-cta="play_store" data-platform="android" href="<?= bb_h($playUrl) ?>">Download voor Android</a>
    </div>
<?php };
if ($isOpenHost): ?>
  <div class="shared-words">
    <h1 class="bb-section">BuurtBabbel openen</h1>
    <p class="bb-lead">Gebeurt er niets? Dan staat de app nog niet op je telefoon. Download hem gratis en je komt meteen bij <?= $kind === 'news' ? 'dit bericht' : 'deze activiteit' ?> uit.</p>
<?php $stores(); ?>
    <p><a class="bb-link" href="<?= bb_h($shareUrl) ?>">Terug naar de pagina</a></p>
  </div>
<?php elseif ($found): ?>
  <article class="shared-words">
    <h1 class="bb-section"><?= bb_h($title) ?></h1>
<?php if ($isPast): ?>
    <p class="shared-past">Deze activiteit is voorbij.</p>
<?php endif; ?>
<?php
    // Zoals op de pagina van een activiteit in de app: wanneer, waar en waar het vandaan komt, elk op een regel.
    $facts = array_filter([
        $when === '' ? null : [$kind === 'news' ? 'newspaper' : 'clock', bb_when_html(bb_ucfirst($when))],
        $placeLine === '' ? null : ['map-pin', bb_h($placeLine)],
    ]);
    if ($facts !== [] || $headline !== null || ($sourceUrl !== '' && !$fromMail)): ?>
    <ul class="bb-list">
<?php if ($headline !== null): ?>
      <li class="bb-line bb-line-do"><?= bb_icon('newspaper') ?><span class="bb-line-words"><a class="bb-line-label" data-cta="in-het-nieuws" href="<?= bb_h($headline['url']) ?>" rel="noopener"><?= bb_h($headline['title']) ?></a><span class="bb-meta">In het nieuws bij <?= bb_h($headline['site']) ?>, <time datetime="<?= bb_h($headline['datetime']) ?>"><?= bb_h($headline['said']) ?></time></span></span></li>
<?php endif; ?>
<?php foreach ($facts as [$icon, $line]): ?>
      <li class="bb-line"><?= bb_icon($icon) ?><span class="bb-line-label"><?= $line ?></span></li>
<?php endforeach; ?>
<?php if ($sourceUrl !== '' && !$fromMail): ?>
      <li class="bb-line bb-line-do"><?= bb_icon('external-link') ?><a class="bb-line-label" data-cta="bron" href="<?= bb_h($sourceUrl) ?>" rel="noopener">Meer info bij <?= bb_h($sourceName !== '' ? $sourceName : 'de bron') ?></a></li>
<?php endif; ?>
    </ul>
<?php endif; ?>
<?php if ($summary !== ''): ?>
    <p class="shared-text"><?= bb_h($summary) ?></p>
<?php endif; ?>
<?php if ($fromMail && ($sourceUrl !== '' || !$isPast)): ?>
    <div class="get">
<?php if ($sourceUrl !== ''): ?>
      <a class="bb-button" data-cta="bron" href="<?= bb_h($sourceUrl) ?>" rel="noopener">Naar de site van <?= bb_h($sourceName !== '' ? $sourceName : 'de organisator') ?></a>
<?php endif; ?>
<?php if (!$isPast): ?>
      <a class="bb-button bb-button-quiet" data-cta="agenda" href="<?= bb_h(BB_API . '/public/items/' . rawurlencode($code) . '/event.ics') ?>">Zet in je agenda</a>
<?php endif; ?>
    </div>
<?php if ($sourceUrl !== '' && !$isPast): ?>
    <p class="bb-meta">Kijk voor je gaat even op de site of het doorgaat.</p>
<?php endif; ?>
<?php endif; ?>
  </article>

  <section class="shared-app" aria-label="BuurtBabbel, de app">
    <a class="bb-button<?= $fromMail ? ' bb-button-quiet' : '' ?>" id="bb-open" data-cta="open_app" href="<?= bb_h($openUrl) ?>">Bekijk in de app</a>
    <div class="scan" id="bb-desktop" hidden>
      <div class="scan-code" id="bb-qr" data-url="<?= bb_h($shareUrl) ?>" role="img" aria-label="QR-code naar deze pagina"></div>
      <p>Scan met je telefoon, of download de app:</p>
    </div>
<?php $stores(); ?>
    <p class="bb-meta">BuurtBabbel is een gratis app met activiteiten, nieuws en plannen van de gemeente uit jouw buurt. Zonder account. <span id="bb-hint">Heb je de app al, dan opent hij meteen.</span></p>
<?php if (!$fromMail): ?>
    <p><a class="bb-more" data-cta="weekoverzicht" href="/weekoverzicht">Liever één mail per week? Meld je aan voor het weekoverzicht<?= bb_icon('chevron-right') ?></a></p>
<?php endif; ?>
  </section>

<?php if ($upcoming !== []): ?>
  <section class="shared-next">
    <h2 class="bb-subheading">Wat er nu speelt<?= $placeLine !== '' ? ' in ' . bb_h((string) ($item['place'] ?? $item['city'] ?? '')) : '' ?></h2>
    <ul class="bb-list">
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
      <li class="bb-item bb-item-plain"><a class="bb-item-title" data-cta="upcoming_item" href="<?= bb_h($nextUrl) ?>"><?= bb_h((string) ($next['title'] ?? '')) ?></a><p class="bb-meta"><?= bb_when_html(bb_ucfirst((string) ($next['when'] ?? ''))) ?></p></li>
<?php endforeach; ?>
    </ul>
<?php if ($placePage !== null): ?>
    <p><a class="bb-more" data-cta="place_page" href="/<?= bb_h($placePage['path']) ?>">Alles <?= bb_h($placePage['in']) ?><?= bb_icon('chevron-right') ?></a></p>
<?php endif; ?>
  </section>
<?php elseif ($placePage !== null): ?>
  <p class="shared-next"><a class="bb-more" data-cta="place_page" href="/<?= bb_h($placePage['path']) ?>">Kijk wat er nog meer speelt <?= bb_h($placePage['in']) ?><?= bb_icon('chevron-right') ?></a></p>
<?php endif; ?>
<?php else: ?>
  <div class="shared-words shared-empty">
    <span class="bb-thumb"><?= bb_icon($gone ? 'calendar-x' : 'cloud-off') ?></span>
<?php if ($gone): ?>
    <h1 class="bb-section">Dit is niet meer beschikbaar</h1>
    <p class="bb-lead"><?= $kind === 'news' ? 'Het bericht' : 'De activiteit' ?> is verlopen of verwijderd. In BuurtBabbel zie je wat er nu speelt in je buurt.</p>
<?php else: ?>
    <h1 class="bb-section">Even geen verbinding</h1>
    <p class="bb-lead">We kunnen <?= $kind === 'news' ? 'dit bericht' : 'deze activiteit' ?> nu niet laden. Probeer het zo nog eens, of bekijk het in de app.</p>
<?php endif; ?>
    <a class="bb-button" id="bb-open" data-cta="open_app" href="<?= bb_h($openUrl) ?>"><?= $gone ? 'Bekijk wat er speelt in je buurt' : 'Bekijk in de app' ?></a>
<?php $stores(); ?>
<?php if ($gone && BB_PLACES_ON): ?>
    <p><a class="bb-more" data-cta="place_search" href="/in-de-buurt">Zoek je stad, dorp, wijk of postcode<?= bb_icon('chevron-right') ?></a></p>
<?php endif; ?>
  </div>
<?php endif; ?>
</main>
<?= bb_foot_html() ?>
</body>
</html>
