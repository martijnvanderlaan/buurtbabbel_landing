<?php

declare(strict_types=1);

/*
 * Drie uitjes om uit te kiezen (/k/<code>.<code>.<code>), doorgestuurd vanuit de app. Wie de link krijgt, ziet ze met
 * hetzelfde nummer als in het bericht en stuurt zijn keuze zelf terug in de chat. Wij bewaren niets en tellen niet wie
 * wat koos.
 *
 * De codes zijn die van /e/<code>, en de gegevens komen op dezelfde manier binnen (share/lib.php). Is er een voorbij of
 * weg, dan blijven de andere staan. De link opent altijd in de browser, ook als de app op de telefoon staat.
 */

require __DIR__ . '/places/html.php';
require __DIR__ . '/share/kies.php';

$now = bb_now();
$codes = bb_choice_codes((string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?: ''));
$shareId = bb_clean_share_id($_GET['s'] ?? null);
$tail = $shareId === '' ? '' : '?s=' . $shareId;

// Valt er niets te kiezen, dan is de gewone deelpagina de goede.
if (count($codes) === 1 && $codes[1] !== '') {
    header("Location: /e/{$codes[1]}{$tail}", true, 302);
    exit;
}

$choices = [];
foreach ($codes as $number => $code) {
    $fetch = $code === '' ? ['status' => 'gone', 'item' => null] : bb_fetch_item($code);
    $item = is_array($fetch['item']) ? $fetch['item'] : null;
    $choices[$number] = ['code' => $code, 'item' => $item, 'state' => $item === null ? $fetch['status'] : (($item['status'] ?? '') === 'past' ? 'past' : 'open')];
}
$states = array_column($choices, 'state');
$shown = array_filter($choices, static fn (array $choice): bool => $choice['item'] !== null);
$open = count(array_keys($states, 'open', true));
$gone = $shown === [] && !in_array('unavailable', $states, true);

// Zijn ze in dezelfde gemeente, dan staat daar de rest. Een plek die wij niet kennen, telt daarvoor niet mee.
$towns = array_unique(array_filter(array_map(static fn (array $choice): string => explode('/', bb_place_named((string) ($choice['item']['place'] ?? ''), (string) ($choice['item']['city'] ?? ''))['path'] ?? '')[0], $shown)));
$town = BB_PLACES_ON && count($towns) === 1 ? bb_place((string) reset($towns)) : null;

$canonical = BB_SITE . '/k/' . implode('.', array_filter($codes));
$playUrl = bb_play_url('share', 'delen', '/download' . $tail);
$description = $shown === []
    ? 'Weet op tijd wat er speelt in je buurt: activiteiten, nieuws en plannen van de gemeente. Gratis en zonder account.'
    : bb_shorten(implode(' ', array_map(static fn (int $number, array $choice): string => "{$number}. {$choice['item']['title']}", array_keys($shown), $shown)), 200);

http_response_code($gone ? 404 : 200);
bb_security_headers();
header('Cache-Control: ' . ($shown === [] || in_array('unavailable', $states, true) ? 'no-store' : 'public, max-age=300'));
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= $gone ? 'Niet meer beschikbaar' : 'Wat gaan we doen?' ?> · BuurtBabbel</title>
<meta name="description" content="<?= bb_h($description) ?>">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="<?= bb_h($canonical) ?>">
<link rel="icon" href="/assets/share/icon.svg?v=aa23aceadf" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/share/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:locale" content="nl_NL">
<meta property="og:url" content="<?= bb_h($canonical) ?>">
<meta property="og:title" content="Wat gaan we doen?">
<meta property="og:description" content="<?= bb_h($description) ?>">
<meta property="og:image" content="https://buurtbabbel.app/assets/site/delen/kies.jpg?v=561ab5c913">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Wat gaan we doen? Ernaast een gedekte tafel buiten, met 1, 2 en 3.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/stijl/stijl.css?v=87400d0a00">
<link rel="stylesheet" href="/assets/share/share.css?v=bf0cc22962">
<script src="/assets/share/share.js?v=0933ff6daf" defer></script>
<script src="/assets/share/kies.js?v=c1c1537aca" defer></script>
</head>
<body class="bb" data-page="share_choice">
<?= bb_json_block(['page' => 'share_choice', 'posthogKey' => BB_POSTHOG_KEY, 'shareId' => $shareId, 'itemKind' => 'event']) ?>

<?= bb_header_html() ?>
<main class="wrap choice" id="inhoud">
<?php if ($shown === []): ?>
  <div class="shared-words shared-empty">
    <span class="bb-thumb"><?= bb_icon($gone ? 'calendar-x' : 'cloud-off') ?></span>
<?php if ($gone): ?>
    <h1 class="bb-section">Deze uitjes staan er niet meer</h1>
    <p class="bb-lead">Ze zijn voorbij of verwijderd. Zoek je plek en zie wat er nu te doen is.</p>
    <a class="bb-button" data-cta="place_search" href="/activiteiten">Kijk wat er te doen is</a>
<?php else: ?>
    <h1 class="bb-section">Even geen verbinding</h1>
    <p class="bb-lead">We kunnen de uitjes nu niet laden. Probeer het zo nog eens.</p>
<?php endif; ?>
  </div>
<?php else: ?>
  <div class="choice-head">
    <h1 class="bb-section">Wat gaan we doen?</h1>
    <p class="bb-lead"><?= match ($open) {
        0 => 'Deze uitjes zijn voorbij.',
        1 => 'Er is er nog één over. Stuur terug of je meegaat.',
        default => 'Kies er een en stuur je keuze terug.',
    } ?></p>
  </div>

  <ol class="choice-list">
<?php foreach ($choices as $number => ['code' => $code, 'item' => $item, 'state' => $state]): ?>
<?php if ($item === null): ?>
    <li class="choice-card is-over">
      <span class="bb-thumb choice-number"><?= $number ?></span>
      <p class="choice-words"><?= $state === 'gone' ? 'Dit uitje staat er niet meer.' : 'Dit uitje kunnen we nu niet laden.' ?></p>
    </li>
<?php continue; endif;
    $title = (string) $item['title'];
    $when = bb_ucfirst(preg_replace('/ (?=\d\d:\d\d\b)/', ', ', bb_choice_when($item, $now), 1) ?? '');
    $where = bb_place_line($item);
    $summary = trim((string) ($item['summary'] ?? ''));
    $headline = $state === 'open' ? bb_headline($item, $now->format('Y-m-d')) : null;
    $colour = BB_TILES[$item['eventType'] ?? ''][0] ?? BB_TILES[''][0];
?>
    <li class="choice-card<?= $state === 'past' ? ' is-over' : '' ?>">
      <span class="bb-thumb choice-number<?= $state === 'past' ? '' : " bb-kind-{$colour}" ?>"><?= $number ?></span>
      <div class="choice-words">
        <h2 class="bb-subheading"><?= bb_h($title) ?></h2>
<?php if ($when !== ''): ?>
        <p class="bb-meta"><b><?= bb_when_html($when) ?></b><?= $state === 'past' ? ' · Voorbij' : '' ?></p>
<?php endif; ?>
<?php if ($where !== ''): ?>
        <p class="bb-meta"><?= bb_h($where) ?></p>
<?php endif; ?>
<?php if ($headline !== null): ?>
        <p class="bb-meta said"><?= bb_headline_html($headline) ?></p>
<?php endif; ?>
      </div>
<?php if ($summary !== '' && $state === 'open'): ?>
      <p class="choice-text"><?= bb_h($summary) ?></p>
<?php endif; ?>
<?php if ($state === 'open'): ?>
      <div class="choice-do">
        <button class="bb-button" type="button" data-answer="<?= bb_h(bb_choice_answer($number, $item, $now)) ?>" aria-label="Deze: <?= bb_h($title) ?>" hidden>Deze</button>
        <a class="bb-button bb-button-quiet" data-cta="choice_more" href="/e/<?= bb_h($code . $tail) ?>" aria-label="Meer info over <?= bb_h($title) ?>">Meer info</a>
      </div>
      <p class="choice-done bb-meta" role="status"></p>
<?php endif; ?>
    </li>
<?php endforeach; ?>
  </ol>

  <p class="choice-else"><a class="bb-more" data-cta="place_page" href="/<?= bb_h($town === null ? 'activiteiten' : $town['path']) ?>">Liever iets anders? <?= $town === null ? 'Kijk wat er te doen is' : 'Alles ' . bb_h($town['in']) ?><?= bb_icon('chevron-right') ?></a></p>
<?php endif; ?>

  <section class="choice-app" aria-labelledby="app-titel">
    <h2 class="bb-subheading" id="app-titel">Waar komt dit vandaan?</h2>
    <p>Uit BuurtBabbel, een gratis app met activiteiten, nieuws en plannen van de gemeente uit jouw buurt. Zonder account.</p>
    <div class="get">
      <a class="bb-button bb-button-quiet store" data-cta="app_store" data-platform="ios" href="<?= bb_h(bb_app_store_url('delen')) ?>">Download voor iPhone</a>
      <a class="bb-button bb-button-quiet store" data-cta="play_store" data-platform="android" href="<?= bb_h($playUrl) ?>">Download voor Android</a>
    </div>
  </section>
</main>
<?= bb_foot_html() ?>
</body>
</html>
