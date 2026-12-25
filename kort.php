<?php

declare(strict_types=1);

/* /kort.php?plek=utrecht: drie activiteiten van één plek, als stukje HTML voor de homepage (assets/home/home.js). */

require __DIR__ . '/places/kort.php';

$place = BB_PLACES_ON && is_string($_GET['plek'] ?? null) ? bb_place($_GET['plek']) : null;
$answer = $place === null ? ['state' => 'unknown'] : bb_fetch_place($place['path']);
if (!isset($answer['doc'])) {
    http_response_code($answer['state'] === 'down' ? 503 : 404);
    bb_places_headers(false, 0);
    exit;
}
bb_places_headers(false, BB_PLACE_FRESH);
bb_short_html($place, bb_short_rows($answer['doc'], $place, bb_now()));
