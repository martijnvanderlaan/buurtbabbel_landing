<?php

declare(strict_types=1);

/*
 * Buurtpagina's: /schiedam, /rotterdam/middelland, /haarlemmermeer/hoofddorp. En om een plek te delen:
 * /rotterdam/middelland/delen en /rotterdam/middelland/poster.
 *
 * .htaccess stuurt elk adres van één, twee of drie delen hierheen dat geen bestand of
 * andere pagina is. De lijst met plekken beslist of het adres bestaat.
 */

require __DIR__ . '/places/html.php';

$given = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
$path = bb_slug_path(rawurldecode($given));
$kit = preg_match('#^(.+)/(delen|poster)$#D', $path, $parts) === 1 ? $parts[2] : null;
$path = $kit === null ? $path : $parts[1];
$place = BB_PLACES_ON ? bb_place($path) : null;

if (BB_PLACES_ON) {
    // Eén adres per plek: /Schiedam, /schiedam/, /den%20haag en /middelland gaan naar het adres uit de lijst.
    $target = $place !== null ? $path : bb_place_redirect($path);
    $target = $target === null || $kit === null ? $target : $target . '/' . $kit;
    if ($target !== null && $given !== '/' . $target) {
        $via = is_string($_GET['via'] ?? null) && preg_match('/^[a-z0-9-]{1,20}$/', $_GET['via']) === 1 ? '?via=' . $_GET['via'] : '';
        header('Cache-Control: public, max-age=86400');
        header('Location: /' . $target . $via, true, 301);
        exit;
    }
}

if ($place !== null && $kit !== null) {
    require __DIR__ . '/places/delen.php';
    bb_places_headers(false, 3600);
    if ($kit === 'delen') {
        bb_delen_html($place);
    } else {
        bb_poster_page_html($place, ($_GET['formaat'] ?? '') === 'a5' ? 'a5' : 'a4', ($_GET['inkt'] ?? '') === 'zuinig');
    }
    exit;
}

$answer = $place === null ? ['state' => 'unknown'] : bb_fetch_place($place['path']);
if ($answer['state'] === 'unknown') {
    require __DIR__ . '/niet-gevonden.php';
    exit;
}

if ($answer['state'] === 'down') {
    // Nooit 404 of noindex bij een storing: dan zou een zoekmachine de pagina vergeten.
    http_response_code(503);
    header('Retry-After: 120');
    bb_places_headers(true, 0);
    bb_down_html($place);
    exit;
}

$page = bb_place_page($answer['doc'], $place, bb_now());
// De code waarmee de app en de mail deze plek kennen. Zonder code opent de app gewoon, zonder plek.
$page['code'] = bb_valid_code((string) ($answer['doc']['follow'] ?? '')) ? $answer['doc']['follow'] : null;
$page['links'] = bb_app_links($place, $page['code']);
bb_places_headers($page['index'], $answer['state'] === 'stale' ? 60 : $page['expires']);
bb_place_html($page);
