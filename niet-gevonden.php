<?php

declare(strict_types=1);

/*
 * Niet gevonden, voor de hele site (ErrorDocument in .htaccess) en voor een plek die we niet kennen
 * (plaats.php). Wie /anderen intikt, zoekt waarschijnlijk zijn dorp: daar zoeken we meteen op.
 */

require_once __DIR__ . '/places/html.php';

http_response_code(404);
bb_places_headers(false, 0);

$missing = trim(rawurldecode((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH)), '/');
$guess = preg_match('#^[^./]{2,60}(/[^./]{2,60})?$#u', $missing) === 1 ? str_replace('-', ' ', basename($missing)) : '';
$hits = BB_PLACES_ON && $guess !== '' ? bb_search($guess, 6) : [];

bb_head([
    'title' => 'Niet gevonden | BuurtBabbel',
    'description' => 'Deze pagina bestaat niet. Zoek je stad, dorp of wijk op BuurtBabbel.',
    'canonical' => null,
    'index' => false,
    'page' => 'niet_gevonden',
    'search' => true,
]);
bb_plain_band(
    'Deze pagina kennen we niet',
    BB_PLACES_ON ? 'Misschien is het adres veranderd. Zoek je wat er speelt in een stad, dorp of wijk?' : 'Misschien is het adres veranderd.',
    static function () use ($hits): void {
        if (BB_PLACES_ON) {
            bb_search_html('', $hits === [] ? null : $hits);
        }
        echo "    <p class=\"onward\"><a href=\"/\">Naar de homepage</a></p>\n";
    },
);
echo "<main class=\"page\" id=\"inhoud\"></main>\n";
bb_footer_html();
