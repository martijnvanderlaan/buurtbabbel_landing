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
    'search' => true,
]);
bb_plain_band('ella', 'Wat speelt er in jouw buurt?', 'Kies je plek. Je ziet meteen wat er te doen is, het nieuws en wat de gemeente van plan is.', static fn () => bb_search_html($query, $hits));
?>
<main class="page page-list" id="inhoud">
<?php if ($busy !== []): ?>
  <section class="card" aria-labelledby="druk">
    <h2 id="druk">Hier is nu veel te doen</h2>
    <ul class="links">
<?php foreach ($busy as $place): ?>
      <li><a href="/<?= bb_h($place['path']) ?>"><?= bb_h($place['name']) ?></a></li>
<?php endforeach; ?>
    </ul>
  </section>
<?php endif; ?>
  <section class="card" aria-labelledby="rotterdam-wijken">
    <h2 id="rotterdam-wijken">Wijken van Rotterdam</h2>
    <p class="intro">Per wijk zie je wat er op loopafstand is.</p>
    <details class="fold">
      <summary><span>Kies je wijk</span></summary>
      <ul class="index">
<?php foreach (bb_within(bb_place('rotterdam')) as $place): ?>
        <li><a href="/<?= bb_h($place['path']) ?>"><?= bb_h($place['name']) ?></a></li>
<?php endforeach; ?>
      </ul>
    </details>
  </section>
  <section class="card" aria-labelledby="gemeenten">
    <h2 id="gemeenten">Alle gemeenten</h2>
<?php foreach ($provinces as $province => $gemeenten): ?>
    <details class="fold">
      <summary><span><?= bb_h($province) ?></span></summary>
      <ul class="index">
<?php foreach ($gemeenten as $place): ?>
        <li><a href="/<?= bb_h($place['path']) ?>"><?= bb_h($place['name']) ?></a></li>
<?php endforeach; ?>
      </ul>
    </details>
<?php endforeach; ?>
  </section>
</main>
<?php
bb_footer_html();
