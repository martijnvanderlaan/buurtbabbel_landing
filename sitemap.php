<?php

declare(strict_types=1);

/*
 * /sitemap.xml: alleen wat zoekmachines mogen tonen. Een buurtpagina komt erin zodra de backend hem
 * openzet (Data/public-places-open.tsv in de app-repo, docs/buurtpaginas.md).
 *
 * Zonder <lastmod>: Google gebruikt dat veld alleen als het klopt, en de backend houdt niet bij wanneer
 * er op een pagina voor het laatst iets veranderde.
 */

require __DIR__ . '/places/lib.php';

$paths = ['/', '/app', '/activiteiten', '/buurtnieuws', '/bekendmakingen', '/afvalkalender', '/weekoverzicht', '/bezwaar-maken', '/wat-betekent', '/buurtapp', '/organisatoren', '/over', '/vragen', '/agenda', '/support', '/crawler', '/bronnen'];

if (BB_PLACES_ON) {
    $answer = bb_fetch_places();
    if ($answer['doc'] === null) {
        // Een lege lijst zou zeggen dat de pagina's weg zijn. Later terugkomen is het eerlijke antwoord.
        http_response_code(503);
        header('Retry-After: 600');
        header('Cache-Control: no-store');
        exit;
    }
    $open = [];
    foreach ($answer['doc']['places'] as $row) {
        $place = ($row['index'] ?? false) === true ? bb_place((string) ($row['path'] ?? '')) : null;
        if ($place !== null) {
            $open[] = '/' . $place['path'];
        }
    }
    if ($open !== []) {
        sort($open);
        array_push($paths, '/in-de-buurt', ...$open);
    }
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');
header('X-Content-Type-Options: nosniff');
echo '<?xml version="1.0" encoding="UTF-8"?>', "\n", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', "\n";
foreach ($paths as $path) {
    echo '<url><loc>', bb_h(BB_SITE . $path), "</loc></url>\n";
}
echo "</urlset>\n";
