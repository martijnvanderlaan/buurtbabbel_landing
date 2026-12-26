<?php

declare(strict_types=1);

/*
 * /in-de-buurt: zoek je stad, dorp, wijk of postcode. Alle gemeenten staan er per provincie onder, zodat ook een
 * bezoeker zonder JavaScript en een zoekmachine elke plek vinden.
 */

require __DIR__ . '/places/html.php';

if (!BB_PLACES_ON) {
    require __DIR__ . '/niet-gevonden.php';
    exit;
}

$query = is_string($_GET['q'] ?? null) ? mb_substr(trim($_GET['q']), 0, 60) : '';
$hits = $query === '' ? null : bb_search($query, 8);
$exact = array_values(array_filter($hits ?? [], static fn (array $hit): bool => $hit['exact']));
if (count($exact) === 1) {
    header('Cache-Control: no-store');
    header('Location: /' . $exact[0]['path'], true, 302);
    exit;
}

// Waar nu veel te doen is. Zonder antwoord van de backend blijft dat stuk weg; de rest werkt gewoon.
$places = bb_fetch_places()['doc']['places'] ?? [];
$known = array_values(array_filter($places, static fn (array $row): bool => bb_place((string) ($row['path'] ?? '')) !== null));
$busy = array_filter($known, static fn (array $row): bool => bb_place($row['path'])['kind'] === 'gemeente' && ($row['activities'] ?? 0) >= 10 && ($row['sources'] ?? 0) >= 3);
usort($busy, static fn (array $a, array $b): int => $b['activities'] <=> $a['activities']);
$busy = array_map(static fn (array $row): array => bb_place($row['path']), array_slice($busy, 0, 12));
$index = $query === '' && array_filter($known, static fn (array $row): bool => ($row['index'] ?? false) === true) !== [];

$provinces = [];
foreach (bb_catalogue() as $path => $row) {
    if ($row[0] === 'gemeente') {
        $provinces[$row[3]][] = ['path' => $path, 'name' => $row[1]];
    }
}
ksort($provinces);

bb_places_headers($index, $query === '' ? 300 : 0, true);
bb_head([
    'title' => 'In de buurt: wat speelt er in jouw stad, dorp of wijk?',
    'description' => 'Kies je stad, dorp of wijk en zie wat er te doen is, het lokale nieuws en wat de gemeente van plan is. Met de bron erbij, zonder account.',
    'canonical' => '/in-de-buurt',
    'index' => $index,
    'page' => 'in_de_buurt',
]);
?>
<main class="wrap place" id="inhoud">
  <header class="find duo">
    <div>
      <h1 class="bb-section">Wat speelt er in jouw buurt?</h1>
      <p class="bb-lead">Kies je plek. Je ziet meteen wat er te doen is, het nieuws en wat de gemeente van plan is.</p>
<?php bb_search_html($query, $hits); ?>
    </div>
    <div class="view"><picture><img class="view-photo" src="/assets/home/foto/hoek-1200.webp?v=a20a7463b1" width="1200" height="1207" alt="" loading="lazy"></picture></div>
  </header>
<?php if ($busy !== []): ?>
  <section class="block" aria-labelledby="druk">
    <h2 id="druk">Hier is nu veel te doen</h2>
<?php bb_pills_html($busy); ?>
  </section>
<?php endif; ?>
  <section class="block" aria-labelledby="wijken">
    <h2 id="wijken">Wijken</h2>
    <p class="intro">In deze steden heeft elke wijk een eigen pagina, met wat er op loopafstand is.</p>
<?php
bb_box(static function (): void {
    foreach (bb_wijken() as $city => $wijken) {
        bb_fold(bb_place($city)['name'], null, static fn () => bb_index_html($wijken));
    }
});
?>
  </section>
  <section class="block" aria-labelledby="gemeenten">
    <h2 id="gemeenten">Alle gemeenten</h2>
<?php
bb_box(static function () use ($provinces): void {
    foreach ($provinces as $province => $gemeenten) {
        bb_fold($province, null, static fn () => bb_index_html($gemeenten));
    }
});
?>
  </section>
</main>
<?php
bb_close_html();
