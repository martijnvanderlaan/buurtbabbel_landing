<?php

declare(strict_types=1);

/*
 * Buurtpagina's: welke plekken er zijn en wat de backend over een plek weet.
 *
 * De backend (docs/buurtpaginas.md in de app-repo) bepaalt wat er op een pagina
 * staat, de site bepaalt hoe het eruitziet en welke dagwoorden erbij horen.
 * Elke plek heeft een eigen kopie op schijf: vijf minuten vers, en als de
 * backend niet antwoordt nog 48 uur te gebruiken. Zo is een pagina er ook als
 * de backend even weg is, en vraagt een robot de backend niet leeg.
 *
 * Deze map is niet rechtstreeks op te vragen (places/.htaccess).
 */

require_once __DIR__ . '/../share/lib.php';

// Noodstop: false haalt alle buurtpagina's van de site (404) en leegt de sitemap.
const BB_PLACES_ON = true;

const BB_PLACE_FRESH = 300;       // zolang is een kopie vers
const BB_PLACE_STALE = 172800;    // 48 uur: zolang tonen we hem als de backend niet antwoordt
const BB_PLACE_PAUSE = 10;        // na een storing vraagt niemand de backend zolang opnieuw

/** Nu, in Nederland. Alleen op een testserver (php -S) is de klok te verzetten, met BB_NOW. */
function bb_now(): DateTimeImmutable
{
    $test = in_array(PHP_SAPI, ['cli', 'cli-server'], true) ? getenv('BB_NOW') : false;
    return new DateTimeImmutable($test ?: 'now', new DateTimeZone('Europe/Amsterdam'));
}

// ---------------------------------------------------------------- plekken

/** @return array<string, array{0: string, 1: string, 2: string, 3: string, 4: float, 5: float}> */
function bb_catalogue(): array
{
    static $catalogue = null;
    return $catalogue ??= require __DIR__ . '/catalogus.php';
}

/**
 * Een plek uit de lijst. Alles wat van buiten komt (het adres) wordt hier opgezocht, zodat er in een
 * kop, link of doorverwijzing alleen woorden uit onze eigen lijst staan.
 *
 * @return ?array{path: string, kind: string, name: string, in: string, province: string, latitude: float, longitude: float}
 */
function bb_place(string $path): ?array
{
    $row = bb_catalogue()[$path] ?? null;
    return $row === null ? null : [
        'path' => $path, 'kind' => $row[0], 'name' => $row[1], 'in' => $row[2],
        'province' => $row[3], 'latitude' => $row[4], 'longitude' => $row[5],
    ];
}

/** De gemeente waar een plaats of wijk in ligt. */
function bb_parent(array $place): ?array
{
    return $place['kind'] === 'gemeente' ? null : bb_place(strstr($place['path'], '/', true) ?: '');
}

/**
 * De pagina bij de namen die de backend aan een bericht geeft ("Oud-Charlois", "Rotterdam"). Zijn er twee
 * plekken met die naam (Bergen), dan liever geen link dan de verkeerde.
 */
function bb_place_named(string $name, string $town): ?array
{
    $name = bb_search_key($name);
    $town = bb_search_key($town);
    $named = [];
    $inTown = [];
    foreach (bb_catalogue() as $path => $row) {
        $key = bb_search_key($row[1]);
        if ($key === $name && $town !== '' && $row[0] !== 'gemeente') {
            $parent = bb_catalogue()[strstr($path, '/', true)];
            if (bb_search_key($parent[1]) === $town) {
                return bb_place($path);
            }
        }
        if ($row[0] !== 'wijk' && $key !== '') {
            if ($key === $name) {
                $named[] = $path;
            } elseif ($key === $town) {
                $inTown[] = $path;
            }
        }
    }
    $found = $named !== [] ? $named : $inTown;
    return count($found) === 1 ? bb_place($found[0]) : null;
}

/** Zo noem je de plek in een zin: "Schiedam", "het Oude Westen", "de Kop van Zuid". */
function bb_spoken(array $place): string
{
    return substr($place['in'], 3);
}

/** De vraag op de deelkaart en de poster, die bij elke plek altijd klopt. */
function bb_question(array $place): string
{
    return 'Wat speelt er ' . $place['in'] . '?';
}

/** Waar iets vandaan komt: "uit Schiedam", "uit het Oude Westen", "van Katendrecht". */
function bb_from(array $place): string
{
    return (str_starts_with($place['in'], 'op ') ? 'van ' : 'uit ') . bb_spoken($place);
}

function bb_ucfirst(string $text): string
{
    // "'s avonds" en "'s-Gravendeel": de hoofdletter staat na het koppelteken of hoort er niet.
    return str_starts_with($text, "'") ? $text : mb_strtoupper(mb_substr($text, 0, 1)) . mb_substr($text, 1);
}

/**
 * Waar een adres heen moet dat zelf geen pagina is: een oude schrijfwijze, een opgeheven gemeente,
 * of alleen de naam van de wijk (/middelland), als er maar één zo heet.
 */
function bb_place_redirect(string $path): ?string
{
    static $moved = null;
    $moved ??= require __DIR__ . '/omleidingen.php';
    if (isset($moved[$path])) {
        return $moved[$path];
    }
    if ($path === '' || str_contains($path, '/')) {
        return null;
    }
    $found = array_values(array_filter(array_keys(bb_catalogue()), static fn (string $known): bool => str_ends_with($known, '/' . $path)));
    return count($found) === 1 ? $found[0] : null;
}

/** Een naam om op te zoeken: kleine letters zonder accenten, streepjes en leestekens. */
function bb_search_key(string $text): string
{
    $text = mb_strtolower(trim($text));
    $text = strtr($text, [
        'á' => 'a', 'à' => 'a', 'â' => 'a', 'ä' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'í' => 'i', 'ï' => 'i', 'î' => 'i',
        'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'ö' => 'o', 'ú' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c', 'ñ' => 'n', "\u{133}" => 'ij', '’' => '', '‘' => '', "'" => '',
    ]);
    $text = preg_replace('/[^a-z0-9]+/u', ' ', $text) ?? '';
    return trim(preg_replace('/\bst\b/', 'sint', $text) ?? '');
}

/** Een adres in de schrijfwijze van de lijst: /Den%20Haag wordt den-haag, /súdwest-fryslân sudwest-fryslan. */
function bb_slug_path(string $path): string
{
    return implode('/', array_map(static fn (string $part): string => str_replace(' ', '-', bb_search_key($part)), explode('/', trim($path, '/'))));
}

/** De vier cijfers van een postcode: "3021", "3021AB" en "3021 ab". Null als het iets anders is. */
function bb_postcode(string $query): ?string
{
    return preg_match('/^\s*([1-9]\d{3})\s*(?:[a-z]{2})?\s*$/iD', $query, $found) === 1 ? $found[1] : null;
}

/**
 * Plekken bij een zoekwoord, het beste eerst. "De Jordaan", "Amsterdam Noord" en "Lombok in Utrecht" mogen ook. Bij een
 * postcode de plekken waar die adressen liggen. places.js doet hetzelfde terwijl je typt: verander ze samen.
 *
 * @return list<array{path: string, name: string, where: string, exact: bool}>
 */
function bb_search(string $query, int $max = 12): array
{
    $postcode = bb_postcode($query);
    if ($postcode !== null) {
        return array_map(static function (string $path): array {
            $place = bb_place($path);
            return ['path' => $path, 'name' => $place['name'], 'where' => bb_parent($place)['name'] ?? $place['province'], 'exact' => true];
        }, bb_search_list('postcodes')[$postcode] ?? []);
    }
    $wanted = bb_search_key($query);
    if (strlen($wanted) < 2) {
        return [];
    }
    $hits = bb_search_matches($wanted);
    // Wie "de Jordaan" typt, bedoelt Jordaan.
    $word = bb_without_article($wanted);
    if ($word !== $wanted && strlen($word) > 1 && !bb_search_good($hits)) {
        $hits = bb_search_by_rank([...bb_search_matches($word), ...$hits]);
    }
    if (!bb_search_good(array_filter($hits, static fn (array $hit): bool => !$hit['other']))) {
        $hits = bb_search_by_rank([...bb_search_in_town($wanted), ...$hits]);
    }
    $hits = $hits ?: bb_search_halfway($wanted);
    // Is er elders ook een Rivierenbuurt, dan kies je zelf.
    $elsewhere = array_filter($hits, static fn (array $hit): bool => $hit['other'] && $hit['rank'] === 0) !== [];
    $found = [];
    $seen = [];
    foreach ($hits as ['path' => $path, 'name' => $name, 'where' => $where, 'rank' => $rank, 'kind' => $kind, 'other' => $other]) {
        // "Oude Pijp" en "Nieuwe Pijp" geven dezelfde pagina: dan is één genoeg.
        if (!isset($seen[$other ? $path : "{$path} {$name}"])) {
            // Wie op een deel van een stad of op een wijk zonder eigen pagina zoekt, ziet eerst waar hij uitkomt.
            $found[] = ['path' => $path, 'name' => $name, 'where' => $where, 'exact' => $rank === 0 && !$other && $kind !== 'deel' && !$elsewhere];
        }
        $seen[$path] = $seen["{$path} {$name}"] = true;
    }
    return array_slice($found, 0, $max);
}

/** Hoe goed een naam past: 0 heet zo, 1 begint zo, 2 een woord begint zo, 3 het zit erin. Null: past niet. */
function bb_search_rank(string $key, string $wanted): ?int
{
    $bare = bb_without_article($key);
    return match (true) {
        $key === $wanted, $bare === $wanted => 0,
        str_starts_with($key, $wanted), str_starts_with($bare, $wanted) => 1,
        str_contains(' ' . $key, ' ' . $wanted) => 2,
        strlen($wanted) >= 4 && str_contains($key, $wanted) => 3,
        default => null,
    };
}

function bb_without_article(string $key): string
{
    return preg_replace('/^(de|het|den|s) /', '', $key) ?? $key;
}

/** Of iets zo heet of zo begint. */
function bb_search_good(array $hits): bool
{
    return array_filter($hits, static fn (array $hit): bool => $hit['rank'] < 2) !== [];
}

function bb_search_by_rank(array $hits): array
{
    usort($hits, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
    return $hits;
}

/**
 * Wat bij een woord past, het beste eerst, in heel het land of in één plaats. Bij gelijke stand telt de volgorde van de
 * lijst: gemeenten, plaatsen, wijken en dan de namen die naar een andere plek wijzen.
 *
 * @return list<array{path: string, name: string, where: string, rank: int, kind: string, other: bool}>
 */
function bb_search_matches(string $wanted, string $town = ''): array
{
    $look = static function (array $rows, callable $hit) use ($wanted, $town): array {
        $hits = [];
        foreach ($rows as $row) {
            $rank = $town === '' || $row[0] === $town || str_starts_with($row[0], $town . '/') ? bb_search_rank(bb_search_key($row[1]), $wanted) : null;
            if ($rank !== null) {
                $hits[] = ['path' => $row[0], 'name' => $row[1], 'rank' => $rank] + $hit($row);
            }
        }
        return $hits;
    };
    $hits = $look(bb_search_list('plekken'), static fn (array $row): array => ['where' => $row[2], 'kind' => $row[5] ?? 'plaats', 'other' => false]);
    // "Kattenbroek" en "Gerard Doubuurt" hebben geen eigen pagina. Die lijst komt erbij als geen plaats zo heet of zo begint.
    // Een wijk telt daarbij niet: de Rivierenbuurt van Amsterdam heeft er een, die van Groningen niet.
    if (strlen($wanted) >= 4 && !bb_search_good(array_filter($hits, static fn (array $hit): bool => !in_array($hit['kind'], ['wijk', 'deel'], true)))) {
        $hits = [...$hits, ...$look(bb_search_list('wijken'), static function (array $row): array {
            $page = bb_place($row[0]);
            $kind = $row[2] ?? 'wijk';
            return ['where' => "{$kind} in {$page['name']}" . ($kind === 'buurt' ? ', ' . bb_parent($page)['name'] : ''), 'kind' => $kind, 'other' => true];
        })];
    }
    return bb_search_by_rank($hits);
}

/** "Amsterdam Noord" en "Lombok in Utrecht": wat in die plaats zo heet, dan de plaats zelf, dan wat erop lijkt. */
function bb_search_in_town(string $wanted): array
{
    $towns = [];
    foreach (bb_search_list('plekken') as $row) {
        $key = bb_search_key($row[1]);
        $kind = $row[5] ?? 'plaats';
        if (($kind === 'plaats' || $kind === 'dorp') && (str_starts_with($wanted, $key . ' ') || str_ends_with($wanted, ' ' . $key))) {
            $towns[] = ['key' => $key, 'path' => $row[0], 'name' => $row[1], 'where' => $row[2], 'dorp' => $kind === 'dorp'];
        }
    }
    if ($towns === []) {
        return [];
    }
    usort($towns, static fn (array $a, array $b): int => [$a['dorp'], strlen($b['key'])] <=> [$b['dorp'], strlen($a['key'])]);
    ['key' => $key, 'path' => $path, 'name' => $name, 'where' => $where] = $towns[0];
    $rest = str_starts_with($wanted, $key . ' ') ? substr($wanted, strlen($key) + 1) : preg_replace('/ in$/', '', substr($wanted, 0, -strlen($key) - 1));
    $word = bb_without_article((string) $rest);
    $inside = strlen($word) < 2 ? [] : bb_search_matches($word, $path);
    return [
        ...array_filter($inside, static fn (array $hit): bool => $hit['rank'] === 0),
        ['path' => $path, 'name' => $name, 'where' => $where, 'rank' => 1, 'kind' => 'plaats', 'other' => true],
        ...array_filter($inside, static fn (array $hit): bool => $hit['rank'] > 0),
    ];
}

/** Halverwege "Lombok in Utrecht", en bij "jordaan amst": wat zo heet, in een plaats die zo begint. */
function bb_search_halfway(string $wanted): array
{
    $words = explode(' ', $wanted);
    for ($n = count($words) - 1; $n > 0; $n--) {
        $word = preg_replace('/ in$/', '', bb_without_article(implode(' ', array_slice($words, 0, $n))));
        $town = preg_replace('/^in?$/', '', implode(' ', array_slice($words, $n)));
        $hits = strlen($word) < 2 ? [] : array_filter(bb_search_matches($word), static fn (array $hit): bool => array_filter(
            [$hit['path'], explode('/', $hit['path'])[0]],
            static fn (string $page): bool => str_starts_with(bb_search_key(bb_place($page)['name'] ?? ''), $town),
        ) !== []);
        if ($hits !== []) {
            return array_values($hits);
        }
    }
    return [];
}

/** De lijsten die ook places.js gebruikt (tools/places/maak.mjs en zoeken.mjs maken ze). */
function bb_search_list(string $name): array
{
    static $lists = [];
    return $lists[$name] ??= json_decode((string) @file_get_contents(__DIR__ . "/../assets/places/{$name}.json"), true) ?: [];
}

// ---------------------------------------------------------------- wat de backend weet

/**
 * Eén pagina.
 *
 * @return array{state: string, doc: ?array<string, mixed>, at: ?int}
 *   state: fresh, stale (backend weg, oude kopie), unknown (404 van de backend) of down (geen kopie: 503)
 */
function bb_fetch_place(string $path): array
{
    return bb_read_through($path, '/public/places/' . $path, static fn (array $doc): bool => isset($doc['place']['path'], $doc['validUntil'], $doc['days']));
}

/**
 * De bewaarde kopie van één pagina, of van de lijst met alle plekken als [$path] leeg is, zonder de backend iets te
 * vragen. Null als die er niet is, of ouder is dan 48 uur.
 *
 * @return ?array{at: int, doc: array<string, mixed>}
 */
function bb_kept_copy(string $path): ?array
{
    $copy = bb_read_copy(bb_places_dir() . '/' . hash('sha256', $path) . '.json');
    return bb_old_copy($copy)['doc'] === null ? null : $copy;
}

/** Alle plekken met hun aantallen, voor het overzicht en de sitemap. */
function bb_fetch_places(): array
{
    return bb_read_through('', '/public/places', static fn (array $doc): bool => isset($doc['places'][0]['path']));
}

function bb_read_through(string $key, string $apiPath, callable $isRight): array
{
    $file = bb_places_dir() . '/' . hash('sha256', $key) . '.json';
    $copy = bb_read_copy($file);
    if ($copy !== null && bb_is_fresh($copy)) {
        return ['state' => 'fresh'] + $copy;
    }
    $pause = bb_places_dir() . '/backend-pause';
    clearstatcache(true, $pause);
    if (time() - (int) @filemtime($pause) < BB_PLACE_PAUSE) {
        return bb_old_copy($copy);
    }

    // Eén bezoeker vraagt het na. De anderen krijgen zolang de oude kopie, of wachten als die er niet is.
    $lock = @fopen($file . '.lock', 'c');
    if ($lock !== false && !flock($lock, LOCK_EX | LOCK_NB)) {
        if ($copy === null) {
            flock($lock, LOCK_EX);
            $copy = bb_read_copy($file);
        }
        return $copy !== null && bb_is_fresh($copy) ? ['state' => 'fresh'] + $copy : bb_old_copy($copy);
    }

    [$status, $body] = bb_api_get($apiPath);
    $doc = $status === 200 ? json_decode($body, true) : null;
    if (is_array($doc) && $isRight($doc)) {
        $copy = ['at' => bb_now()->getTimestamp(), 'doc' => $doc];
        $tmp = $file . '.' . bin2hex(random_bytes(4));
        if (@file_put_contents($tmp, json_encode($copy, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) !== false) {
            @rename($tmp, $file);
        }
        return ['state' => 'fresh'] + $copy;
    }
    if ($status === 404) {
        @unlink($file);
        return ['state' => 'unknown', 'doc' => null, 'at' => null];
    }
    @touch($pause);
    return bb_old_copy($copy);
}

function bb_is_fresh(array $copy): bool
{
    $now = bb_now()->getTimestamp();
    $until = $copy['doc']['validUntil'] ?? null;
    return $now - $copy['at'] < BB_PLACE_FRESH && ($until === null || $now < (int) strtotime((string) $until));
}

function bb_old_copy(?array $copy): array
{
    return $copy !== null && bb_now()->getTimestamp() - $copy['at'] < BB_PLACE_STALE
        ? ['state' => 'stale'] + $copy
        : ['state' => 'down', 'doc' => null, 'at' => null];
}

/** @return ?array{at: int, doc: array<string, mixed>} */
function bb_read_copy(string $file): ?array
{
    $raw = @file_get_contents($file);
    $copy = $raw === false ? null : json_decode($raw, true);
    return is_array($copy) && is_int($copy['at'] ?? null) && is_array($copy['doc'] ?? null) ? $copy : null;
}

/** Een eigen map: de opruimer van de deelpagina's gooit elk bestand ouder dan vijf minuten weg. */
function bb_places_dir(): string
{
    static $dir = null;
    if ($dir === null) {
        $dir = rtrim(sys_get_temp_dir(), '/') . '/buurtbabbel-places-1';
        if (!is_dir($dir)) {
            @mkdir($dir, 0700, true);
        }
    }
    return $dir;
}

/** @return array{0: int, 1: string} */
function bb_api_get(string $path): array
{
    $curl = curl_init(BB_API . $path);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 1,
        CURLOPT_TIMEOUT => 2,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_ENCODING => '',
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
        CURLOPT_USERAGENT => 'buurtbabbel-place-page/1',
    ]);
    $body = curl_exec($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    curl_close($curl);
    return [$status, is_string($body) ? $body : ''];
}
