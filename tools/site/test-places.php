<?php

declare(strict_types=1);

/*
 * Test de buurtpagina's zonder netwerk en zonder browser: de lijst van plekken, het zoeken, de woorden
 * voor een dag en wat er op welk moment op een pagina staat. En wat /activiteiten, /afvalkalender en /k/ uitrekenen.
 *
 *   php tools/site/test-places.php
 *
 * Alle gegevens hier zijn verzonnen. Hoe een pagina eruitziet en of de site een storing overleeft, test
 * tools/site/qa-places.mjs.
 */

require __DIR__ . '/../../places/delen.php';
require __DIR__ . '/../../places/weekend.php';
require __DIR__ . '/../../places/sites.php';
require __DIR__ . '/../../places/afval.php';
require __DIR__ . '/../../share/kies.php';

$failed = 0;
$passed = 0;

function test(string $name, callable $body): void
{
    global $failed, $passed;
    try {
        $body();
        $passed++;
    } catch (Throwable $error) {
        $failed++;
        echo "MIS  {$name}\n     {$error->getMessage()}\n";
    }
}

function same(mixed $expected, mixed $actual, string $about = ''): void
{
    if ($expected !== $actual) {
        $show = static fn (mixed $value): string => (string) json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        throw new RuntimeException(($about === '' ? '' : $about . ': ') . 'verwacht ' . $show($expected) . ', kreeg ' . $show($actual));
    }
}

function ok(bool $condition, string $about): void
{
    if (!$condition) {
        throw new RuntimeException($about);
    }
}

// ---------------------------------------------------------------- verzonnen gegevens

function at(string $moment): DateTimeImmutable
{
    return new DateTimeImmutable($moment, new DateTimeZone('Europe/Amsterdam'));
}

/** Een activiteit zoals de backend hem stuurt. Hij is voorbij een half uur na het begin, of aan het eind van de dag. */
function act(string $title, string $day, ?string $time = null, array $more = []): array
{
    static $number = 0;
    $number++;
    $last = $more['lastDay'] ?? null;
    $gone = $last === null && $time !== null ? at("{$day} {$time}")->modify('+30 minutes') : at(($last ?? $day) . ' 23:59:59');
    return $more + [
        'title' => $title, 'lang' => null, 'day' => $day, 'time' => $time, 'lastDay' => null, 'venue' => 'De Zaal', 'area' => null, 'scope' => 'own',
        'type' => null, 'labels' => [], 'fromAge' => null, 'rank' => $number, 'goneAt' => $gone->format(DATE_ATOM),
        'source' => ['name' => 'De Zaal', 'url' => "https://dezaal.example/agenda/{$number}"],
    ];
}

/** Een pagina zoals de backend hem stuurt: de activiteiten per dag, en wat er al loopt apart. */
function doc(array $activities, array $more = []): array
{
    $days = [];
    foreach ($activities as $item) {
        $days[$item['day']][] = $item;
    }
    ksort($days);
    return $more + [
        'place' => ['path' => 'x'], 'updatedAt' => '2027-03-03T08:00:00+01:00', 'validUntil' => '2027-03-04T00:00:00+01:00', 'index' => false,
        'days' => array_map(static fn (string $date, array $items): array => ['date' => $date, 'items' => $items, 'left' => 0], array_keys($days), array_values($days)),
        'running' => [], 'elsewhere' => [], 'news' => [], 'announced' => [], 'street' => null, 'within' => [], 'nearby' => [],
    ];
}

function page(array $doc, string $moment, string $path = 'schiedam'): array
{
    return bb_place_page($doc, bb_place($path), at($moment));
}

/** Alle blokken op volgorde: id => blok. */
function blocks(array $page): array
{
    $blocks = [];
    foreach ($page['groups'] as $group) {
        foreach ($group as $block) {
            $blocks[$block['id']] = $block;
        }
    }
    return $blocks;
}

/** De titels in een blok, met wat er openklapt. */
function titles(array $block): array
{
    $titles = [];
    array_walk_recursive($block, static function (mixed $value, int|string $key) use (&$titles): void {
        if ($key === 'title') {
            $titles[] = $value;
        }
    });
    return $titles;
}

function first_row(array $block): array
{
    return $block['rows'][0] ?? $block['groups'][0]['parts'][0]['rows'][0];
}

function html(array $page): string
{
    $page['code'] = null;
    $page['links'] = bb_app_links($page['place'], null);
    ob_start();
    bb_place_html($page);
    return (string) ob_get_clean();
}

$root = realpath(__DIR__ . '/../..');

// ---------------------------------------------------------------- de lijst van plekken

test('elk adres in de lijst is al in zijn vaste schrijfwijze', static function (): void {
    foreach (array_keys(bb_catalogue()) as $path) {
        same($path, bb_slug_path($path));
    }
});

test('elke plek hoort bij een gemeente en heeft een tekening', static function () use ($root): void {
    foreach (bb_catalogue() as $path => $row) {
        $place = bb_place($path);
        same($row[0] === 'gemeente', bb_parent($place) === null, $path);
        ok(is_file($root . explode('?', bb_drawing($path))[0]), "geen tekening van {$path}");
        ok(preg_match('/^(in|op) \S/', $place['in']) === 1, "{$path}: \"{$place['in']}\"");
    }
});

test('geen plek neemt het adres van een andere pagina of map', static function () use ($root): void {
    foreach (bb_catalogue() as $path => $row) {
        foreach (['', '.html', '.php'] as $ending) {
            ok(!file_exists("{$root}/{$path}{$ending}"), "/{$path} bestaat al als {$path}{$ending}");
        }
    }
});

test('elke omleiding wijst naar een plek en is er zelf geen', static function (): void {
    foreach (require __DIR__ . '/../../places/omleidingen.php' as $from => $to) {
        ok(bb_place($to) !== null, "{$from} wijst naar {$to}");
        ok(bb_place($from) === null, "{$from} is zelf een plek");
        same($to, bb_place_redirect($from));
    }
});

test('elke naam in de zoeklijst wijst naar een plek, een dorp zonder eigen pagina naar zijn gemeente', static function (): void {
    $kinds = [];
    foreach (bb_search_list('plekken') as [$path, $name, , , , ]) {
        ok(bb_place($path) !== null, "{$name} wijst naar {$path}, en die pagina is er niet");
    }
    foreach (bb_search_list('plekken') as $row) {
        $kinds[$row[5] ?? bb_place($row[0])['kind']][] = $row[0];
    }
    // Bij gelijke stand telt de volgorde van de lijst.
    same(['gemeente', 'plaats', 'wijk', 'deel', 'dorp'], array_keys($kinds));
    foreach ($kinds['dorp'] as $path) {
        ok(!str_contains($path, '/'), "een dorp wijst naar {$path}");
    }
    $listed = [...$kinds['gemeente'], ...$kinds['plaats'], ...$kinds['wijk']];
    sort($listed);
    $known = array_keys(bb_catalogue());
    sort($known);
    same($known, $listed, 'elke plek staat precies één keer in de zoeklijst');
});

test('een wijk vind je ook met alleen zijn naam, een naam die er twee keer is niet', static function (): void {
    same('rotterdam/middelland', bb_place_redirect('middelland'));
    same('haarlemmermeer/hoofddorp', bb_place_redirect('hoofddorp'));
    same('amsterdam/jordaan', bb_place_redirect('jordaan'));
    same(null, bb_place_redirect('centrum'), 'in Amsterdam of in Den Haag?');
    same(null, bb_place_redirect('bergen'));
    same(null, bb_place_redirect('rotterdam/bestaatniet'));
    same(null, bb_place_redirect(''));
});

test('hoofdletters, spaties, accenten en streepjes maken voor een adres niet uit', static function (): void {
    same('den-haag', bb_slug_path('/Den Haag/'));
    same('sudwest-fryslan', bb_slug_path('/Súdwest-Fryslân'));
    same('rotterdam/kop-van-zuid', bb_slug_path('/rotterdam/Kop_van_Zuid'));
    same('', bb_slug_path("/\x80"));
});

test('zoeken vindt eerst wie precies zo heet', static function (): void {
    same('den-haag', bb_search('Den Haag')[0]['path']);
    same('rotterdam/kop-van-zuid', bb_search('kop van zuid')[0]['path']);
    same(true, bb_search('SCHIEDAM')[0]['exact']);
    same('sudwest-fryslan', bb_search('sudwest')[0]['path']);
    $bergen = array_column(array_filter(bb_search('bergen'), static fn (array $hit): bool => $hit['exact']), 'path');
    ok(in_array('bergen-nh', $bergen, true) && in_array('bergen-limburg', $bergen, true), 'Bergen geeft niet allebei de gemeenten');
});

test('zoeken op een dorp geeft zijn gemeente, onzin geeft niets', static function (): void {
    same('aa-en-hunze', bb_search('Anderen')[0]['path']);
    same([], bb_search('qqqqq'));
    same([], bb_search('a'));
    same([], bb_search('<script>'));
});

test('zoeken op een postcode geeft de plekken waar die adressen liggen', static function (): void {
    same(['rotterdam/middelland', 'rotterdam'], array_column(bb_search('3021 AB'), 'path'));
    same(array_column(bb_search('3021ab'), 'path'), array_column(bb_search(' 3021 '), 'path'));
    same(['haarlemmermeer/hoofddorp', 'haarlemmermeer'], array_column(bb_search('2132'), 'path'));
    same([], bb_search('0999'), 'geen postcode');
    same([], bb_search('3000'), 'een postbus is geen buurt');
    same('Bij postcode 3021:', bb_search_status('3021 ab', bb_search('3021 ab')));
});

test('elke postcode en elke wijk zonder eigen pagina wijst naar een plek, het grootste vlak achteraan', static function (): void {
    $postcodes = bb_search_list('postcodes');
    ok(count($postcodes) > 4000, 'er zijn maar ' . count($postcodes) . ' postcodes');
    foreach ($postcodes as $postcode => $paths) {
        ok($paths !== [] && bb_postcode((string) $postcode) !== null, "{$postcode} is geen postcode of wijst nergens heen");
        foreach ($paths as $path) {
            ok(bb_place($path) !== null, "{$postcode} wijst naar {$path}, en die pagina is er niet");
        }
        ok(!str_contains(end($paths), '/'), "bij {$postcode} ontbreekt de gemeente");
    }
    foreach (bb_search_list('wijken') as [$path, $name]) {
        ok(bb_place($path) !== null, "{$name} wijst naar {$path}, en die pagina is er niet");
    }
});

test('een wijk zonder eigen pagina wijst naar zijn plaats, en komt pas als geen plek zo begint', static function (): void {
    $hit = bb_search('Kattenbroek')[0];
    same(['amersfoort', 'Kattenbroek', 'wijk in Amersfoort', false], [$hit['path'], $hit['name'], $hit['where'], $hit['exact']]);
    // Wie een deel van een wijk noemt, komt op de pagina van die wijk uit.
    $hit = bb_search('Oude Pijp')[0];
    same(['amsterdam/de-pijp', 'Oude Pijp', 'buurt in De Pijp, Amsterdam', false], [$hit['path'], $hit['name'], $hit['where'], $hit['exact']]);
    ok(!array_filter(bb_search('Schiedam'), static fn (array $found): bool => str_starts_with($found['where'], 'wijk in')), 'Schiedam geeft ook wijken');
    $paths = array_column(bb_search('zuidas'), 'path');
    same(array_unique($paths), $paths, 'dezelfde pagina twee keer');
});

test('elke stad met wijken heeft ze in de zoekbalk en op /in-de-buurt', static function (): void {
    same(['amsterdam', 'den-haag', 'rotterdam', 'utrecht'], array_keys(bb_wijken()));
    foreach (bb_wijken() as $city => $wijken) {
        ok(bb_has_wijken(bb_place($city)) && count($wijken) > 30, "{$city} heeft er maar " . count($wijken));
        foreach ($wijken as $wijk) {
            ok(in_array($wijk['path'], array_column(bb_search($wijk['name'], 3), 'path'), true), $wijk['name'] . ' vind je niet');
        }
    }
    ok(!bb_has_wijken(bb_place('groningen')), 'Groningen heeft nog geen wijken');
});

test('is een wijk er in meer steden, dan kies je zelf', static function (): void {
    $exact = static fn (string $query): array => array_column(array_filter(bb_search($query), static fn (array $hit): bool => $hit['exact']), 'path');
    same(['utrecht/leidsche-rijn'], $exact('Leidsche Rijn'));
    same(['amsterdam/de-pijp'], $exact('de pijp'));
    // Die van Amsterdam heeft een eigen pagina, die van Groningen niet.
    same([], $exact('Rivierenbuurt'));
    $hits = array_column(bb_search('Rivierenbuurt', 8), 'where', 'path');
    same(['Amsterdam', 'wijk in Groningen'], [$hits['amsterdam/rivierenbuurt'] ?? null, $hits['groningen'] ?? null]);
    same('amsterdam/rivierenbuurt', array_key_first($hits));
    same(['amsterdam/centrum', 'den-haag/centrum'], array_slice(array_column(bb_search('Centrum'), 'path'), 0, 2));
    same([], $exact('Centrum'));
    // Een stadsdeel heeft geen eigen pagina: eerst zien waar je uitkomt.
    same([['path' => 'amsterdam', 'name' => 'Nieuw-West', 'where' => 'stadsdeel in Amsterdam', 'exact' => false]], array_slice(bb_search('nieuw west'), 0, 1));
});

test('zoeken zoals mensen het typen', static function (): void {
    $paths = static fn (string $query): array => array_column(bb_search($query, 8), 'path');
    foreach ([
        'hoofdd' => 'haarlemmermeer/hoofddorp', // een plaats gaat voor de Hoofddorppleinbuurt
        'de Jordaan' => 'amsterdam/jordaan', 'het Oude Westen' => 'rotterdam/oude-westen', 'de schilderswijk' => 'den-haag/schilderswijk', 'de wallen' => 'amsterdam/centrum',
        'Amsterdam De Pijp' => 'amsterdam/de-pijp', 'den haag centrum' => 'den-haag/centrum', 'Lombok in Utrecht' => 'utrecht/lombok', 'jordaan amsterdam' => 'amsterdam/jordaan',
        'Hoofddorp Toolenburg' => 'haarlemmermeer/hoofddorp', 'Amersfoort Kattenbroek' => 'amersfoort',
    ] as $query => $path) {
        same($path, $paths($query)[0] ?? 'niets', $query);
    }
    same(true, bb_search('den haag centrum')[0]['exact']);
    // Wat we in die stad niet kennen, geeft de stad.
    same(['schiedam'], $paths('Schiedam Zeeland'));
    same('amsterdam', $paths('Amsterdam Noord')[0]);
    ok(in_array('amsterdam/landelijk-noord', $paths('Amsterdam Noord'), true), 'Amsterdam Noord geeft Landelijk Noord niet');
    same('Rotterdam', bb_search('Rotterdam Noord')[0]['name'], 'en niet Rotterdam-Noord-West, die daar ook heen wijst');
    same(['schiedam'], $paths('Schiedam Nieuwland'), 'en niet het dorp Nieuwland');
    same('utrecht/binnenstad', $paths('Utrecht Centrum')[0]);
    same(['bergen-op-zoom'], $paths('bergen op z'));
    same(['schiedam'], $paths('schiedam x'));
    same([], $paths('de x'));
    // Halverwege: "die plek kennen we niet" hoort er dan niet te staan.
    foreach (['lombok i', 'lombok in', 'lombok in u', 'lombok utr', 'de lombok in utrech'] as $query) {
        same('utrecht/lombok', $paths($query)[0] ?? 'niets', $query);
    }
    same('amsterdam/centrum', $paths('centrum in ams')[0]);
    same('den-haag/centrum', $paths('centrum den h')[0]);
    same([], $paths('lombok in den h'));
});

test('een bericht vindt zijn buurtpagina, en liever geen dan de verkeerde', static function (): void {
    same('rotterdam/oud-charlois', bb_place_named('Oud-Charlois', 'Rotterdam')['path']);
    same('den-haag/willemspark', bb_place_named('Willemspark', 'Den Haag')['path']);
    same('amsterdam/willemspark', bb_place_named('Willemspark', 'Amsterdam')['path']);
    same('haarlemmermeer/hoofddorp', bb_place_named('Hoofddorp', '')['path']);
    same('amersfoort', bb_place_named('Kattenbroek', 'Amersfoort')['path']);
    same(null, bb_place_named('Bergen', ''));
    same(null, bb_place_named('', ''));
});

test('zo noem je een plek in een zin', static function (): void {
    same('Schiedam', bb_spoken(bb_place('schiedam')));
    same('uit Schiedam', bb_from(bb_place('schiedam')));
    same('het Oude Westen', bb_spoken(bb_place('rotterdam/oude-westen')));
    same('van Katendrecht', bb_from(bb_place('rotterdam/katendrecht')));
    same("'s avonds", bb_ucfirst("'s avonds"));
    same('Één', bb_ucfirst('één'));
});

// ---------------------------------------------------------------- dagen in woorden

test('vandaag en morgen heten zo, de rest heeft een datum', static function (): void {
    same('vandaag', bb_day_words('2027-03-03', '2027-03-03'));
    same('morgen', bb_day_words('2027-03-04', '2027-03-03'));
    same('vrijdag 5 maart', bb_day_words('2027-03-05', '2027-03-03'));
    same('gisteren', bb_past_day('2027-03-02', '2027-03-03'));
    same('28 februari', bb_past_day('2027-02-28', '2027-03-03'));
    same('zondag 5 december 2027', bb_day_name('2027-12-05', '2027-03-03'), 'een half jaar verder hoort het jaar erbij');
});

test('de klok verzetten maakt geen dag langer of korter', static function (): void {
    same(1, bb_days_between('2027-03-27', '2027-03-28'));
    same(1, bb_days_between('2027-10-30', '2027-10-31'));
    same('2027-03-29', bb_add_days('2027-03-28', 1));
});

test('pasen klopt, en de feestdagen eromheen', static function (): void {
    foreach (['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25', '2049-04-18'] as $easter) {
        same($easter, bb_easter((int) substr($easter, 0, 4)));
    }
    same(['tweede pinksterdag', true], bb_special_day('2027-05-17'));
    same(['Hemelvaartsdag', true], bb_special_day('2027-05-06'));
    same(['Koningsdag', true], bb_special_day('2027-04-27'));
    same(['Koningsdag', true], bb_special_day('2025-04-26'), 'valt de 27e op zondag, dan is het de dag ervoor');
    same([null, false], bb_special_day('2025-04-27'));
});

// ---------------------------------------------------------------- wat er op welk moment staat

test('vanaf vijf uur heet vandaag vanavond', static function (): void {
    $doc = doc([act('Concert', '2027-03-03', '20:00'), ...array_map(static fn (int $i): array => act("Les {$i}", '2027-03-05', '10:00'), range(1, 5))]);
    same('Vandaag in Schiedam', blocks(page($doc, '2027-03-03 16:59'))['vandaag']['heading']);
    same('Vanavond in Schiedam', blocks(page($doc, '2027-03-03 17:00'))['vandaag']['heading']);
});

test('wat voorbij is verdwijnt op de minuut', static function (): void {
    $doc = doc([act('Ontbijt', '2027-03-03', '09:00'), act('Lunch', '2027-03-03', '12:00')]);
    same(['Ontbijt', 'Lunch'], titles(blocks(page($doc, '2027-03-03 09:29'))['vandaag']));
    same(['Lunch'], titles(blocks(page($doc, '2027-03-03 09:31'))['vandaag']));
});

test('een kopie van gisteren begint vandaag', static function (): void {
    $doc = doc([act('Gisteren', '2027-03-02', '20:00'), act('Vandaag', '2027-03-03', '20:00')]);
    $page = page($doc, '2027-03-03 00:10');
    same(['Vandaag'], array_merge(...array_map('titles', array_values(blocks($page)))));
    same('Woensdag 3 maart', $page['todayName']);
});

test('wat gisteren begon en nog duurt, staat ook in een kopie van gisteren', static function (): void {
    $doc = doc([
        act('Expositie', '2027-03-02', '11:00', ['lastDay' => '2027-04-20']),
        act('Kermis', '2027-03-02', null, ['lastDay' => '2027-03-04', 'source' => ['name' => 'x', 'url' => 'https://kermis.example/']]),
        act('Kermis', '2027-03-03', null, ['lastDay' => '2027-03-04', 'source' => ['name' => 'x', 'url' => 'https://kermis.example/']]),
    ]);
    $shown = array_merge(...array_map('titles', array_values(blocks(page($doc, '2027-03-03 09:00')))));
    sort($shown);
    same(['Expositie', 'Kermis'], $shown);
});

test('een regel zegt tot wanneer iets duurt, en op de laatste dag alleen dat', static function (): void {
    $row = static fn (string $day, string $last): array => bb_activity_row(act('Kermis', $day, '12:00', ['lastDay' => $last]), bb_place('schiedam'), '2027-03-03', true);
    same('Tot en met morgen', $row('2027-03-01', '2027-03-04')['when']);
    same('Vandaag de laatste dag', $row('2027-03-01', '2027-03-03')['when']);
    same(['De Zaal', 'tot en met zaterdag 6 maart'], $row('2027-03-04', '2027-03-06')['meta']);
    same(['De Zaal', 'laatste dag'], $row('2027-03-04', '2027-03-04')['meta'], 'niet "Morgen, 12:00, tot en met morgen"');
});

test('doordeweeks staat het weekend bij elkaar, op zaterdag is zondag gewoon morgen', static function (): void {
    $doc = doc([act('Markt', '2027-03-06', '10:00'), act('Loop', '2027-03-07', '11:00'), act('Les', '2027-03-03', '19:00'), act('Borrel', '2027-03-08', '17:00')]);
    $weekday = blocks(page($doc, '2027-03-03 10:00'));
    same(['Markt', 'Loop'], titles($weekday['weekend']));
    same('Zaterdag 6 maart', $weekday['weekend']['groups'][0]['heading']);
    $saturday = blocks(page($doc, '2027-03-06 09:00'));
    ok(!isset($saturday['weekend']), 'op zaterdag is er geen los weekendblok');
    same(['Markt'], titles($saturday['vandaag']));
    same('Morgen, zondag 7 maart', $saturday['morgen']['heading']);
    $friday = blocks(page($doc, '2027-03-05 10:00'));
    ok(!isset($friday['morgen']), 'op vrijdag hoort morgen bij het weekend');
    same(['Markt', 'Loop'], titles($friday['weekend']));
});

test('is er vandaag niets, dan zegt het eerste blok dat', static function (): void {
    $doc = doc([act('Markt', '2027-03-06', '10:00')]);
    same('Vandaag en morgen kennen we niets. Dit weekend wel:', blocks(page($doc, '2027-03-03 10:00'))['weekend']['intro']);
    same('Vanavond is er niets meer dat we kennen. Morgen wel:', blocks(page(doc([act('Les', '2027-03-04', '10:00')]), '2027-03-03 18:00'))['morgen']['intro']);
    $later = blocks(page(doc([act('Feest', '2027-03-12', '20:00')]), '2027-03-03 10:00'));
    same(['Feest'], titles($later['komt']), 'dan niet dichtgeklapt achter een datum');
    ok(!isset($later['andere-dagen']), 'en ook niet nog een keer');
});

test('op een plek met een agenda staan alle dagen voor het nieuws, in een wijk erna', static function (): void {
    $doc = doc([
        ...array_map(static fn (int $i): array => act("Les {$i}", '2027-03-03', '20:00', ['scope' => 'near']), range(1, 5)),
        act('Markt', '2027-03-06', '10:00', ['scope' => 'near']), act('Feest', '2027-03-12', '20:00', ['scope' => 'near']),
    ], [
        'news' => [['title' => 'Nieuws', 'day' => null, 'area' => null, 'scope' => 'own', 'source' => ['name' => 'x', 'url' => 'https://krant.example/1']]],
        'running' => [act('Expositie', '2027-03-02', null, ['lastDay' => '2027-04-20', 'scope' => 'near'])],
    ]);
    $order = static fn (string $path): array => array_keys(blocks(page($doc, '2027-03-03 09:00', $path)));
    same(['vandaag', 'weekend', 'andere-dagen', 'loopt-nog', 'nieuws', 'volg'], $order('schiedam'));
    same(['vandaag', 'nieuws', 'volg', 'weekend', 'andere-dagen', 'loopt-nog'], $order('rotterdam/middelland'));
    same(['Vandaag', 'Dit weekend', 'Andere dagen', 'Nieuws'], array_column(page($doc, '2027-03-03 09:00')['jumps'], 'label'));
});

test('geen activiteit raakt kwijt: elke regel van de backend staat op de pagina', static function (): void {
    mt_srand(7);
    $path = ['schiedam', 'rotterdam', 'haarlemmermeer/hoofddorp', 'rotterdam/middelland'];
    for ($round = 0; $round < 400; $round++) {
        $place = $path[$round % 4];
        $wijk = $place === 'rotterdam/middelland';
        $start = at('2027-03-01')->modify('+' . mt_rand(0, 13) . ' days')->setTime(mt_rand(0, 23), mt_rand(0, 59));
        $today = $start->format('Y-m-d');
        $items = [];
        for ($i = mt_rand(0, 40); $i > 0; $i--) {
            $day = bb_add_days($today, mt_rand(0, 13));
            $items[] = act('Ding ' . mt_rand(1, 1000000), $day, mt_rand(0, 2) === 0 ? null : sprintf('%02d:%02d', mt_rand(6, 23), mt_rand(0, 3) * 15), [
                'scope' => $wijk ? ['own', 'near'][mt_rand(0, 1)] : 'own', 'type' => [null, 'kinderen', 'muziek'][mt_rand(0, 2)],
                'lastDay' => mt_rand(0, 8) === 0 ? bb_add_days($day, mt_rand(1, 3)) : null,
            ]);
        }
        $running = array_map(static fn (int $i): array => act("Expo {$i} " . mt_rand(), bb_add_days($today, -20), null, ['lastDay' => bb_add_days($today, $i * 3), 'scope' => $wijk ? 'near' : 'own']), range(1, mt_rand(1, 6)));
        $elsewhere = $place === 'schiedam' || $place === 'rotterdam' ? [] : [act('Elders ' . mt_rand(), bb_add_days($today, 2), '10:00', ['scope' => 'elsewhere'])];
        $start = $start->modify('+' . [0, 0, 1, 2][mt_rand(0, 3)] . ' days');   // soms een kopie van een of twee dagen oud
        $page = page(doc($items, ['running' => $running, 'elsewhere' => $elsewhere]), $start->format('Y-m-d H:i'), $place);
        $shown = array_merge(...array_map('titles', array_values(blocks($page))));
        foreach ([...$items, ...$running, ...$elsewhere] as $item) {
            $alive = strtotime($item['goneAt']) > $start->getTimestamp();
            same($alive, in_array($item['title'], $shown, true), "{$place} om {$start->format('D j M H:i')}, \"{$item['title']}\" op {$item['day']} {$item['time']}");
        }
    }
});

test('het getal bij "Nog" klopt met wat eronder zit', static function (): void {
    $doc = doc(array_map(static fn (int $i): array => act("Les {$i}", '2027-03-03', sprintf('%02d:00', $i)), range(10, 21)));
    $group = blocks(page($doc, '2027-03-03 09:00'))['vandaag']['groups'][0];
    same(5, count($group['parts'][0]['rows']));
    same('Nog 7 op woensdag 3 maart', $group['more']['label']);
    same(7, count($group['more']['parts'][0]['rows']));
    $six = blocks(page(doc(array_map(static fn (int $i): array => act("Les {$i}", '2027-03-03', '20:00'), range(1, 6))), '2027-03-03 09:00'));
    same(null, $six['vandaag']['groups'][0]['more'], 'eentje verstoppen achter een knop heeft geen zin');
});

test('een reeks staat in een lijst van losse dagen één keer', static function (): void {
    $same = static fn (string $day): array => act('Inloop', $day, '10:00', ['scope' => 'own', 'source' => ['name' => 'x', 'url' => 'https://dezaal.example/' . $day]]);
    $own = blocks(page(doc([$same('2027-03-03'), $same('2027-03-10'), $same('2027-03-12')]), '2027-03-03 09:00', 'rotterdam/middelland'))['zelf'];
    same(['Inloop'], titles($own));
    ok(in_array('ook op 2 andere dagen', first_row($own)['meta'], true), 'de andere dagen staan erbij');
});

test('een wijk zet zijn eigen dingen bovenaan en niet nog eens in de agenda', static function (): void {
    $doc = doc([act('Van hier', '2027-03-03', '20:00'), act('Van hiernaast', '2027-03-03', '21:00', ['scope' => 'near', 'area' => 'Cool'])]);
    $page = page($doc, '2027-03-03 09:00', 'rotterdam/middelland');
    same(['zelf', 'vandaag'], array_slice(array_keys(blocks($page)), 0, 2));
    same('In Middelland zelf', blocks($page)['zelf']['heading']);
    same(['Van hier'], titles(blocks($page)['zelf']));
    same(['Van hiernaast'], titles(blocks($page)['vandaag']));
    same('Wat speelt er in Middelland?', $page['question']);
    $none = page(doc([act('Van hiernaast', '2027-03-03', '21:00', ['scope' => 'near'])]), '2027-03-03 09:00', 'rotterdam/middelland');
    same('In Middelland zelf vonden we niets voor de komende twee weken. Wel in de buurt:', blocks($none)['vandaag']['intro']);
});

test('vanaf drie dingen voor kinderen is er een eigen blok, in de vakantie met de naam erbij', static function (): void {
    $kids = static fn (int $count, string $day, int $others = 5): array => doc([
        ...array_map(static fn (int $i): array => act("Knutselen {$i}", $day, '14:00', ['type' => 'kinderen']), range(1, $count)),
        ...array_map(static fn (int $i): array => act("Les {$i}", $day, '20:00'), $others === 0 ? [] : range(1, $others)),
    ]);
    $block = static fn (array $doc, string $moment): ?array => blocks(page($doc, $moment))['kinderen'] ?? null;
    same(null, $block($kids(2, '2027-03-04'), '2027-03-03 09:00'), 'bij twee nog niet');
    same(null, $block($kids(3, '2027-03-04', 0), '2027-03-03 09:00'), 'staat verder niets op de pagina, dan zou het dubbelop zijn');
    same('Met kinderen', $block($kids(3, '2027-03-04'), '2027-03-03 09:00')['heading']);
    same('Meivakantie met kinderen', $block($kids(3, '2027-04-29'), '2027-04-28 09:00')['heading']);
    same('Met kinderen', $block($kids(3, '2027-05-04'), '2027-05-02 09:00')['heading'], 'op de laatste dag gaat het al over de week erna');
});

test('vanaf drie gratis dingen is er een eigen blok, om de beurt van elke dag het beste', static function (): void {
    $free = static fn (string $title, string $day, string $time, array $more = []): array => act($title, $day, $time, $more + ['labels' => ['gratis']]);
    $paid = array_map(static fn (int $i): array => act("Concert {$i}", '2027-03-03', '20:00'), range(1, 5));
    $block = static fn (array $items, string $path = 'schiedam'): ?array => blocks(page(doc($items), '2027-03-03 09:00', $path))['gratis'] ?? null;
    $three = [$free('Wandeling', '2027-03-04', '10:00'), $free('Orgelconcert', '2027-03-05', '12:30'), $free('Boekenruil', '2027-03-06', '11:00')];

    same(null, $block([...$paid, ...array_slice($three, 0, 2)]), 'bij twee nog niet');
    same(['Wandeling', 'Orgelconcert', 'Boekenruil'], titles($block([...$paid, ...$three])));
    same('Gratis in Schiedam', $block([...$paid, ...$three])['heading']);
    same('Gratis in de buurt', $block([...$paid, ...$three], 'rotterdam/middelland')['heading'], 'daar staat ook wat op loopafstand is');
    same([[], [], []], array_column($block([...$paid, ...$three])['groups'][0]['parts'][0]['rows'], 'labels'), 'de kop zegt al dat het gratis is');

    same(['Gratis'], first_row(blocks(page(doc([$free('Lunchconcert', '2027-03-03', '12:30')]), '2027-03-03 09:00'))['vandaag'])['labels']);
    same([], first_row(blocks(page(doc([$free('Gratis lunchconcert', '2027-03-03', '12:30')]), '2027-03-03 09:00'))['vandaag'])['labels'], 'dat staat al in de titel');

    $full = $free('Lezing', '2027-03-04', '19:00', ['labels' => ['gratis', 'uitverkocht']]);
    same(null, $block([...$paid, ...array_slice($three, 0, 2), $full]), 'wat vol is, helpt niemand');
    same(null, $block([act('Concert', '2027-03-03', '20:00'), act('Film', '2027-03-03', '21:00'), ...$three, $free('Koor', '2027-03-07', '15:00'), $free('Schaken', '2027-03-08', '19:00')]), 'is bijna alles gratis, dan zegt het label genoeg');

    // Een inloop die elke dag is, staat er één keer, met erbij wanneer nog meer.
    $daily = array_map(static fn (int $i): array => $free('Inloop', sprintf('2027-03-%02d', $i), '09:00', ['source' => ['name' => 'De Zaal', 'url' => 'https://dezaal.example/inloop']]), range(4, 9));
    $rows = $block([...$paid, ...$three, ...$daily])['groups'][0]['parts'][0]['rows'];
    same(['Inloop', 'Wandeling', 'Orgelconcert', 'Boekenruil'], array_column($rows, 'title'));
    same(['De Zaal', 'ook op 5 andere dagen'], $rows[0]['meta']);
});

test('het feest dat eraan komt krijgt vanaf drie dingen een eigen blok', static function (): void {
    $usual = array_map(static fn (int $i): array => act("Biljarten {$i}", '2026-12-31', '10:00'), range(1, 6));
    $three = [act('Oliebollenactie', '2026-12-31', '09:00'), act('Discoavond', '2026-12-31', '21:00'), act('Nieuwjaarsduik', '2027-01-01', '12:00')];
    $blocks = static fn (array $items, string $moment = '2026-12-28 09:00', string $path = 'schiedam', array $running = []): array
        => blocks(page(doc([...$usual, ...$items], ['running' => $running]), $moment, $path));

    same(false, isset($blocks(array_slice($three, 0, 2))['feest']), 'bij twee nog niet');
    same('Oud en nieuw in Schiedam', $blocks($three)['feest']['heading']);
    same(['Oliebollenactie', 'Discoavond', 'Nieuwjaarsduik'], titles($blocks($three)['feest']), 'op oudejaarsavond hoort alles erbij, overdag alleen wat het zegt');
    same('Oud en nieuw in de buurt', $blocks($three, '2026-12-28 09:00', 'rotterdam/middelland')['feest']['heading']);

    $full = act('Oudejaarsbal', '2026-12-31', '20:00', ['labels' => ['uitverkocht']]);
    $weeks = act('Expositie nieuwjaarskoeken', '2026-12-01', null, ['lastDay' => '2027-01-31']);
    $days = act('Oliebollenkraam', '2026-12-10', null, ['lastDay' => '2026-12-31']);
    same(false, isset($blocks([...array_slice($three, 0, 2), $full])['feest']), 'wat vol is, helpt niemand');
    same(false, isset($blocks(array_slice($three, 0, 2), '2026-12-28 09:00', 'schiedam', [$weeks])['feest']), 'wat nog weken duurt, is niet voor het feest');
    same(true, isset($blocks(array_slice($three, 0, 2), '2026-12-28 09:00', 'schiedam', [$days])['feest']));

    // Op maandag komt het voor het weekend, op de zaterdag ervoor is morgen gewoon morgen.
    $order = array_keys($blocks([...$three, act('Markt', '2027-01-02', '10:00')]));
    ok(array_search('feest', $order, true) < array_search('weekend', $order, true), 'donderdag komt voor zaterdag');
    same(true, isset($blocks($three, '2026-12-31 09:00')['feest']), 'op de dag zelf staat het tussen de vaste dingen van overdag');
    same(false, isset($blocks($three, '2026-12-31 18:00')['feest']), 's avonds is het gewoon vanavond en morgen');
    same(false, isset($blocks($three, '2027-01-01 09:00')['feest']));
});

test('wat met een vergunning is aangekondigd hoort bij het feest, en een vuurwerkshow staat er altijd open', static function (): void {
    $permit = static fn (string $title, string $day, ?string $time = null, ?string $status = 'besluit', ?string $lastDay = null): array => [
        'title' => $title, 'day' => $day, 'lastDay' => $lastDay, 'time' => $time, 'street' => 'Voorbeeldplein', 'area' => null, 'status' => $status,
        'source' => ['name' => 'overheid.nl', 'url' => 'https://voorbeeld.example/gmb'],
    ];
    $usual = array_map(static fn (int $i): array => act("Biljarten {$i}", '2026-12-31', '10:00'), range(1, 6));
    $two = [act('Discoavond', '2026-12-31', '21:00'), act('Nieuwjaarsduik', '2027-01-01', '12:00')];
    $show = $permit('Vuurwerkshow om middernacht', '2026-12-31');
    $page = static fn (array $permits, string $moment = '2026-12-28 09:00', ?array $items = null, string $path = 'schiedam'): array
        => page(doc([...$usual, ...($items ?? $two)], ['announced' => $permits]), $moment, $path);
    $feast = static fn (array $permits, string $moment = '2026-12-28 09:00', ?array $items = null): ?array => blocks($page($permits, $moment, $items))['feest'] ?? null;

    same(['Discoavond', 'Vuurwerkshow om middernacht', 'Nieuwjaarsduik'], titles($feast([$show])), 'op zijn eigen dag');
    same(['Discoavond', 'Oudejaarsborrel', 'Nieuwjaarsduik'], titles($feast([$permit('Oudejaarsborrel', '2026-12-31')])), 'telt mee voor de drie');
    same(['Vuurwerkshow om middernacht'], titles($feast([$show], items: [])), 'een show is er een blok waard, ook alleen');
    same(null, $feast([$permit('Oudejaarsborrel', '2026-12-31')], items: []));
    same(null, $feast([$permit('Braderie', '2026-12-31')]), 'zonder uur weten we niet of het bij het feest hoort');
    same(null, $feast([$permit('Vuurwerkshow', '2027-01-02')]));
    same(['Discoavond', 'Dorpsfeest', 'Nieuwjaarsduik'], titles($feast([$permit('Dorpsfeest', '2026-12-31', '22:00')])));
    same(['Vuurwerkshow om middernacht'], array_column(blocks($page([$show]))['aangekondigd']['rows'], 'title'), 'het blok is een doorsnede');

    // Je ziet dat het van een vergunning komt, en of die er al is. Met een tegel, zoals de regels eromheen.
    $rows = array_column($feast([$show, $permit('Vuurwerk op het water', '2026-12-31', null, 'aanvraag'), $permit('Aftelfeest', '2026-12-31', null, 'melding')])['groups'][0]['parts'][0]['rows'], null, 'title');
    same(['Donderdag 31 december', null, ['Voorbeeldplein'], ['Vergunning gegeven'], 'overheid.nl'], array_map(static fn (string $key): mixed => $rows['Vuurwerkshow om middernacht'][$key], ['when', 'kind', 'meta', 'labels', 'source']));
    same(['Aangevraagd, nog niet zeker'], $rows['Vuurwerk op het water']['labels']);
    same([], $rows['Aftelfeest']['labels']);
    ok(str_contains(html($page([$show])), 'bb-thumb'), 'met een tegel');

    // Tien feesten die een agenda beter vindt, en toch zie je de show meteen. Wat geen vuurwerk is, komt na de agenda.
    $parties = array_map(static fn (int $i): array => act("Oudejaarsfeest {$i}", '2026-12-31', '20:00'), range(1, 10));
    $block = $feast([$show, $permit('Oudejaarsborrel', '2026-12-31')], '2026-12-28 09:00', [...$parties, $two[1]]);
    $open = array_column($block['groups'][0]['parts'][0]['rows'], 'title');
    same(5, count($open));
    ok(in_array('Vuurwerkshow om middernacht', $open, true) && !in_array('Oudejaarsborrel', $open, true), implode(', ', $open));
    same('Nog 8 met oud en nieuw', $block['groups'][0]['more']['label']);

    // Op oudejaarsdag staat het blok bovenaan. 's Avonds blijft het, want een vergunning staat niet onder "Vanavond".
    same('feest', array_key_first(blocks($page([$show], '2026-12-31 09:00'))));
    same('feest', array_key_first(blocks($page([$show], '2026-12-31 18:00', $parties))));
    ok(array_key_first(blocks($page([$show], '2026-12-30 09:00'))) !== 'feest', 'de dag ervoor nog niet');
    same(null, $feast([$show], '2027-01-01 00:30'));

    $description = static fn (array $permits): string => bb_place_meta(bb_place('schiedam'), true, $page($permits)['feast'])['description'];
    ok(str_contains($description([$show]), 'ook met oud en nieuw en waar er vuurwerk is.'), $description([$show]));
    ok(str_contains($description([$permit('Aftelfeest', '2026-12-31')]), 'ook met oud en nieuw.'), $description([$permit('Aftelfeest', '2026-12-31')]));
});

test('elk feest valt op zijn eigen dagen en herken je aan de titel', static function (): void {
    $feasts = static fn (int $year): array => array_column(bb_feasts($year), null, 0);
    same(['2027-01-31', '2027-02-09'], array_slice($feasts(2027)['Carnaval'], 2, 2));
    same('2028-02-29', $feasts(2028)['Carnaval'][3], 'de dinsdag voor Aswoensdag');
    same(['2027-03-20', '2027-03-29'], array_slice($feasts(2027)['Pasen'], 2, 2));
    $days = array_column(bb_feasts(2027), 2);
    $sorted = $days;
    sort($sorted);
    same($sorted, $days, 'op volgorde: het eerste feest gaat voor');

    $names = static fn (string $title): array => array_values(array_map(static fn (array $feast): string => $feast[0],
        array_filter(bb_feasts(2027), static fn (array $feast): bool => preg_match('/' . $feast[4] . '/iu', $title) === 1)));
    foreach ([
        'Carnaval' => ['Kindercarnaval', 'Pronkzitting De Uilen', 'Vastelaovend same viere'], 'Pasen' => ['Paaseieren zoeken', 'Paasvuur', 'Pasen in de kerk'],
        'Koningsdag' => ['Koningsnacht', 'Vrijmarkt', 'Oranjefeest'], 'Bevrijdingsdag' => ['Bevrijdingsfestival', 'Dodenherdenking', 'Vrijheidsmaaltijd'],
        'Sinterklaas' => ['Intocht Sinterklaas', 'Pakjesavond', 'Pietengym'], 'Kerst' => ['Kerstmarkt', 'Zingen met Kerst'],
        'Oud en nieuw' => ['Oud & Nieuw', '(G)oud en nieuw', 'Oudejaarsconference', 'Oudjaarsdag', 'NYE 2027', 'New Year’s Eve', 'Sylvesterloop', 'Carbidschieten', 'Haags Aftelmoment', 'Âld en nij', 'Nieuwjaarsconcert'],
    ] as $feast => $titles) {
        foreach ($titles as $title) {
            same([$feast], $names($title), $title);
        }
    }
    foreach (['Kerstvakantie in het museum', 'Lezing van Jan Kersten', 'Wandelen op de Paasberg', 'Concert in de Sint-Jan', 'Kopje soep', 'Aanleg van een tuin'] as $title) {
        same([], $names($title), $title);
    }
});

test('een plek met minder dan vijf activiteiten begint met nieuws en straat', static function (): void {
    $news = [['title' => 'Nieuws', 'day' => '2027-03-02', 'area' => null, 'scope' => 'own', 'source' => ['name' => 'De Krant', 'url' => 'https://krant.example/1']]];
    $few = page(doc([act('Les', '2027-03-03', '20:00')], ['news' => $news]), '2027-03-03 09:00');
    same('quiet', $few['layout']);
    same('Wat speelt er in Schiedam?', $few['question']);
    same('nieuws', array_key_first(blocks($few)));
    ok(!isset(blocks($few)['geen-agenda']), 'er is wel iets, dus niet zeggen dat we geen agenda kennen');
    $none = page(doc([], ['news' => $news]), '2027-03-03 09:00');
    same('We kennen nog geen agenda van Schiedam', blocks($none)['geen-agenda']['heading']);
    $many = page(doc(array_map(static fn (int $i): array => act("Les {$i}", '2027-03-03', '20:00'), range(1, 5))), '2027-03-03 09:00');
    same('Wat te doen in Schiedam', $many['question']);
});

test('tegen een besluit maak je bezwaar, op een plan reageer je, en een termijn die om is staat er niet', static function (): void {
    $item = static fn (?string $status, ?string $until): array => ['text' => 'Drie bomen mogen weg', 'street' => 'Voorbeeldstraat', 'area' => null, 'status' => $status, 'day' => '2027-03-01', 'respondUntil' => $until, 'source' => ['name' => 'overheid.nl', 'url' => 'https://voorbeeld.example/gmb']];
    $rows = static fn (array $items): array => blocks(page(doc([], ['street' => ['items' => $items, 'left' => 0, 'building' => null]]), '2027-03-03 09:00'))['straat']['rows'];
    same('Bezwaar maken kan tot en met 12 april', $rows([$item('besluit', '2027-04-12')])[0]['due']);
    same('Reageren kan tot en met 12 april', $rows([$item('ontwerp', '2027-04-12')])[0]['due']);
    same('Reageren kan nog vandaag', $rows([$item('aanvraag', '2027-03-03')])[0]['due']);
    same(null, $rows([$item('besluit', '2027-03-02')])[0]['due']);
    same(['Voorbeeldstraat', '1 maart'], $rows([$item('besluit', null)])[0]['meta']);
});

test('een aangekondigd evenement zegt dat het nog niet zeker is als we dat weten, en verdwijnt na zijn dag', static function (): void {
    $item = static fn (string $title, string $day, ?string $status): array => ['title' => $title, 'day' => $day, 'lastDay' => null, 'time' => null, 'street' => 'Voorbeeldplein', 'area' => null, 'status' => $status, 'source' => ['name' => 'overheid.nl', 'url' => 'https://voorbeeld.example/gmb']];
    $rows = blocks(page(doc([], ['announced' => [
        $item('Oud', '2027-03-02', 'besluit'), $item('Kermis', '2027-03-20', 'aanvraag'), $item('Kampvuur', '2027-03-21', 'ontwerp'),
        $item('Optocht', '2027-03-22', 'besluit'), $item('Straatfeest', '2027-03-23', 'melding'), $item('Braderie', '2027-03-24', null),
    ]]), '2027-03-03 09:00'))['aangekondigd']['rows'];
    same(['Kermis', 'Kampvuur', 'Optocht', 'Straatfeest', 'Braderie'], array_column($rows, 'title'));
    $uncertain = ['Aangevraagd, nog niet zeker'];
    same([$uncertain, $uncertain, [], [], []], array_column($rows, 'labels'));
});

/** Een kop uit het nieuws, zoals de backend hem bij een evenement zet. */
function headline(string $title, string $moment, bool $goesOn = false, string $url = 'https://streekbode.example/wind'): array
{
    return ['title' => $title, 'publishedAt' => at($moment)->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s\Z'), 'source' => ['name' => 'De Streekbode', 'url' => $url], 'goesOn' => $goesOn];
}

test('wat het nieuws over een evenement schrijft staat erbij, met van wie en wanneer', static function (): void {
    $off = act('Lichtjesoptocht', '2027-03-03', '19:00', ['inTheNews' => headline('Lichtjesoptocht afgelast vanwege harde wind', '2027-03-03 08:15')]);
    $news = static fn (array $item, string $moment = '2027-03-03 09:00'): ?array => first_row(blocks(page(doc([$item]), $moment))['vandaag'])['news'];

    same(['Lichtjesoptocht afgelast vanwege harde wind', 'https://streekbode.example/wind', 'De Streekbode', 'vandaag om 08:15', '2027-03-03T08:15:00+01:00'],
        array_map(static fn (string $key): string => $news($off)[$key], ['title', 'url', 'site', 'said', 'datetime']));
    same(null, $news(act('Lichtjesoptocht', '2027-03-03', '19:00')));
    same('gisteren om 22:40', $news(['inTheNews' => headline('Optocht afgelast', '2027-03-02 22:40')] + $off)['said']);
    same('27 februari', $news(['inTheNews' => headline('Optocht afgelast', '2027-02-27 00:00')] + $off)['said'], 'middernacht is van een site die alleen de dag zegt');
    same(null, $news(['inTheNews' => headline('Optocht afgelast', '2027-03-02 22:40', false, 'javascript:alert(1)')] + $off));

    $permit = ['title' => 'Optocht', 'day' => '2027-03-06', 'lastDay' => null, 'time' => '14:00', 'street' => 'Voorbeeldplein', 'area' => null, 'status' => 'besluit',
        'source' => ['name' => 'overheid.nl', 'url' => 'https://voorbeeld.example/gmb'], 'inTheNews' => headline('Optocht een week later', '2027-03-02 12:00')];
    same('Optocht een week later', blocks(page(doc([], ['announced' => [$permit]]), '2027-03-03 09:00'))['aangekondigd']['rows'][0]['news']['title']);

    // Op de pagina: een link van zichzelf onder de regel, en wat de site schreef wordt nooit HTML.
    ob_start();
    bb_row_html(bb_activity_row(['inTheNews' => headline('<b>Optocht</b> afgelast', '2027-03-03 08:15')] + $off, bb_place('schiedam'), '2027-03-03', false), 'vandaag');
    $html = (string) ob_get_clean();
    ok(str_contains($html, '<b>In het nieuws:</b> <a class="bb-link" href="https://streekbode.example/wind" rel="noopener" data-row="in-het-nieuws">&lt;b&gt;Optocht&lt;/b&gt; afgelast</a>'), $html);
    ok(str_contains($html, 'De Streekbode, <time datetime="2027-03-03T08:15:00+01:00">vandaag om 08:15</time>'), $html);
});

test('wat misschien niet doorgaat houdt zijn regel, maar is nergens een tip', static function (): void {
    $storm = headline('Alles in het park afgelast', '2027-03-03 08:15');
    $on = headline('Concert in het park gaat door', '2027-03-03 08:15', true);
    $off = act('Parkconcert', '2027-03-06', '14:00', ['labels' => ['gratis'], 'type' => 'muziek', 'inTheNews' => $storm]);
    $sure = act('Lunchconcert', '2027-03-06', '12:00', ['labels' => ['gratis'], 'type' => 'muziek', 'inTheNews' => $on]);

    same([true, false, false], array_map('bb_may_be_off', [$off, $sure, act('Koor', '2027-03-06', '20:00')]));
    same([['Lunchconcert', null]], array_map(static fn (array $row): array => [$row['title'], $row['news']], bb_short_rows(doc([$off, $sure]), bb_place('schiedam'), at('2027-03-03 09:00'))), 'de homepage, en daar is geen ruimte voor de kop');
    same(['Lunchconcert'], array_column(bb_best(doc([$off, $sure]), at('2027-03-03 09:00'), '2027-03-06', '2027-03-07', 3), 'title'), '/activiteiten');

    $paid = array_map(static fn (int $i): array => act("Concert {$i}", '2027-03-03', '20:00'), range(1, 6));
    $free = array_map(static fn (int $i): array => act("Inloop {$i}", '2027-03-04', '10:00', ['labels' => ['gratis']]), range(1, 2));
    $blocks = blocks(page(doc([...$paid, ...$free, $off]), '2027-03-03 09:00'));
    same(false, isset($blocks['gratis']), 'met twee zekere dingen is er geen blok Gratis');
    ok(in_array('Parkconcert', titles($blocks['weekend']), true), 'op zijn eigen dag staat hij gewoon');
});

test('gaat van een reeks alleen de zaterdag niet door, dan is dat een regel van zichzelf', static function (): void {
    $fair = static fn (string $day, array $more = []): array => act('Kermis', $day, '13:00', $more + ['source' => ['name' => 'De Zaal', 'url' => 'https://dezaal.example/kermis']]);
    $rows = bb_once_per_series([$fair('2027-03-05'), $fair('2027-03-06', ['inTheNews' => headline('Kermis zaterdag dicht', '2027-03-05 20:00')]), $fair('2027-03-07')], '2027-03-03');
    same([['2027-03-05', 'ook op zondag 7 maart'], ['2027-03-06', null]], array_map(static fn (array $row): array => [$row['day'], $row['also']], $rows));
});

test('bij een feest blijft de show staan waar iedereen naar zoekt, met de kop erbij', static function (): void {
    $show = static fn (?array $news): array => ['title' => 'Vuurwerkshow', 'day' => '2026-12-31', 'lastDay' => null, 'time' => '19:00', 'street' => 'Voorbeeldplein', 'area' => null, 'status' => 'besluit',
        'source' => ['name' => 'overheid.nl', 'url' => 'https://voorbeeld.example/gmb'], 'inTheNews' => $news];
    $usual = array_map(static fn (int $i): array => act("Biljarten {$i}", '2026-12-31', '10:00'), range(1, 6));
    $feast = static fn (?array $news): array => blocks(page(doc($usual, ['announced' => [$show($news)]]), '2026-12-31 09:00'))['feest'];

    $moved = $feast(headline('Vuurwerkshow verplaatst naar 1 januari', '2026-12-31 08:30'));
    same(['Vuurwerkshow', 'Vuurwerkshow verplaatst naar 1 januari'], [first_row($moved)['title'], first_row($moved)['news']['title']]);
    ok(!str_contains($moved['said'], 'vuurwerk'), 'de omschrijving voor Google belooft dan geen vuurwerk');
    ok(str_contains($feast(null)['said'], 'vuurwerk'), 'anders wel');
    ok(str_contains($feast(headline('Vuurwerkshow gaat door', '2026-12-31 08:30', true))['said'], 'vuurwerk'), 'ook als het nieuws zegt dat hij doorgaat');
});

test('van een aangekondigd evenement van meer dagen staat de maand er een keer', static function (): void {
    $item = static fn (string $day, ?string $lastDay, ?string $time = null): array => ['title' => 'Kermis', 'day' => $day, 'lastDay' => $lastDay, 'time' => $time, 'street' => 'Voorbeeldplein', 'area' => null, 'status' => 'besluit', 'source' => ['name' => 'overheid.nl', 'url' => 'https://voorbeeld.example/gmb']];
    $rows = blocks(page(doc([], ['announced' => [
        $item('2027-03-01', '2027-03-05'), $item('2027-03-04', '2027-03-06'), $item('2027-03-19', '2027-03-23'), $item('2027-03-31', '2027-04-02'),
    ]]), '2027-03-03 09:00'))['aangekondigd']['rows'];
    same([
        'Vandaag tot en met vrijdag 5 maart', 'Morgen tot en met zaterdag 6 maart', 'Vrijdag 19 tot en met dinsdag 23 maart', 'Woensdag 31 maart tot en met vrijdag 2 april',
    ], array_column($rows, 'when'));
    $rows = blocks(page(doc([], ['announced' => [$item('2027-03-20', null), $item('2027-03-21', null, '14:00')]]), '2027-03-03 09:00'))['aangekondigd']['rows'];
    same(['Zaterdag 20 maart', 'Zondag 21 maart, 14:00'], array_column($rows, 'when'));
});

test('een oude kopie zegt van wanneer hij is', static function (): void {
    $warning = static fn (string $moment): ?string => page(doc([]), $moment)['updated']['warning'];
    same(null, $warning('2027-03-03 09:59'));
    same('Deze lijst is van vandaag om 08:00. Er kan iets veranderd zijn, dus kijk ook even bij de bron.', $warning('2027-03-03 10:01'));
    same('Deze lijst is van gisteren om 08:00. Er kan iets veranderd zijn, dus kijk ook even bij de bron.', $warning('2027-03-04 07:00'));
    same('bijgewerkt om 08:00', page(doc([]), '2027-03-03 09:00')['updated']['text']);
});

test('een browser houdt de pagina nooit over vijf uur of middernacht heen vast', static function (): void {
    $seconds = static fn (string $moment): int => page(doc([], ['validUntil' => '2027-03-04T00:00:00+01:00']), $moment)['expires'];
    same(300, $seconds('2027-03-03 12:00:00'));
    same(60, $seconds('2027-03-03 16:59:00'));
    same(30, $seconds('2027-03-03 23:59:30'));
});

test('de snelkoppelingen wijzen naar blokken die er zijn, en zijn er hoogstens vijf', static function (): void {
    $items = [];
    foreach (range(3, 14) as $day) {
        array_push($items, act("A{$day}", sprintf('2027-03-%02d', $day), '20:00'), act("K{$day}", sprintf('2027-03-%02d', $day), '14:00', ['type' => 'kinderen']));
    }
    $doc = doc($items, [
        'news' => [['title' => 'Nieuws', 'day' => null, 'area' => null, 'scope' => 'own', 'source' => ['name' => 'x', 'url' => 'https://krant.example/1']]],
        'announced' => [['title' => 'Kermis', 'day' => '2027-03-20', 'lastDay' => null, 'time' => null, 'street' => null, 'area' => null, 'status' => 'besluit', 'source' => ['name' => 'overheid.nl', 'url' => null]]],
        'street' => ['items' => [['text' => 'Bomen', 'street' => 'Voorbeeldstraat', 'area' => null, 'status' => null, 'day' => '2027-03-01', 'respondUntil' => null, 'source' => ['name' => '', 'url' => null]]], 'left' => 0, 'building' => null],
    ]);
    foreach (['schiedam', 'rotterdam', 'rotterdam/middelland'] as $path) {
        $page = page($doc, '2027-03-03 09:00', $path);
        $html = html($page);
        foreach ($page['jumps'] as $jump) {
            ok(str_contains($html, ' id="' . $jump['id'] . '"'), "{$path}: #{$jump['id']} bestaat niet");
        }
        ok(count($page['jumps']) <= ($path === 'rotterdam' ? 6 : 5), $path . ': te veel snelkoppelingen');
    }
});

// ---------------------------------------------------------------- delen

test('het korte adres op een poster leidt naar de plek, en geen plek heet delen of poster', static function (): void {
    foreach (array_keys(bb_catalogue()) as $path) {
        $short = bb_short_path(bb_place($path));
        same($path, bb_place($short)['path'] ?? bb_place_redirect($short), $short);
        ok(!in_array(basename($path), ['delen', 'poster'], true), $path . ' is ook het adres van een deelpagina');
    }
    same('middelland', bb_short_path(bb_place('rotterdam/middelland')));
    same('katwijk/valkenburg', bb_short_path(bb_place('katwijk/valkenburg')), 'er zijn twee Valkenburgen');
});

test('elke tekst om te delen heeft één link, met de weg waarlangs iemand komt', static function (): void {
    foreach (['schiedam', 'rotterdam/oude-westen', 'rotterdam/katendrecht'] as $path) {
        foreach (bb_share_texts(bb_place($path)) as $via => $text) {
            same(1, preg_match_all('#https://\S+#', $text, $links), "{$path} {$via}");
            same("https://buurtbabbel.app/{$path}?via={$via}", $links[0][0]);
        }
    }
    ok(str_contains(bb_share_texts(bb_place('rotterdam/katendrecht'))['buurtapp'], 'wat er op Katendrecht speelt'), 'op Katendrecht');
});

// ---------------------------------------------------------------- veilig

test('tekst van buiten wordt nooit HTML, en alleen een weblink wordt een link', static function (): void {
    $bad = act('<script>alert(1)</script> & "rare" titel', '2027-03-03', '20:00', ['venue' => '<b>Zaal</b>', 'source' => ['name' => 'x', 'url' => 'javascript:alert(1)']]);
    $quote = act('Tweede', '2027-03-03', '21:00', ['source' => ['name' => 'x', 'url' => 'https://dezaal.example/"onmouseover="x']]);
    $html = html(page(doc([$bad, $quote]), '2027-03-03 09:00'));
    ok(!str_contains($html, '<script>alert'), 'script in de titel');
    ok(!str_contains($html, '<b>Zaal'), 'opmaak in de zaal');
    ok(!str_contains($html, 'javascript:'), 'een link die code uitvoert');
    ok(!str_contains($html, '"onmouseover="'), 'een aanhalingsteken in een adres');
    ok(str_contains($html, '&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;rare&quot; titel'), 'de titel staat er gewoon');
});

test('bekendmakingen komen niet in het stukje tekst van een zoekmachine', static function (): void {
    $street = ['items' => [['text' => 'Bomen', 'street' => 'Voorbeeldstraat', 'area' => null, 'status' => null, 'day' => '2027-03-01', 'respondUntil' => null, 'source' => ['name' => '', 'url' => null]]], 'left' => 0, 'building' => null];
    $html = html(page(doc([], ['street' => $street]), '2027-03-03 09:00'));
    ok(preg_match('/<section class="block block-street"[^>]* data-nosnippet>/', $html) === 1, 'data-nosnippet ontbreekt');
});

test('zolang een plek dicht is voor Google zegt de pagina dat, en andersom', static function (): void {
    $doc = doc([act('Les', '2027-03-03', '20:00')]);
    ok(str_contains(html(page($doc, '2027-03-03 09:00')), '<meta name="robots" content="noindex, follow">'), 'dicht');
    ok(str_contains(html(page(['index' => true] + $doc, '2027-03-03 09:00')), '<meta name="robots" content="index, follow, max-image-preview:large">'), 'open');
    same('Wat te doen in Schiedam? Agenda vandaag en dit weekend', bb_place_meta(bb_place('schiedam'), true)['title']);
    ok(str_starts_with(bb_place_meta(bb_place('schiedam'), true)['description'], 'Wat er te doen is in Schiedam, per dag op een rij. Plus lokaal nieuws'), 'gewoon');
    ok(str_starts_with(bb_place_meta(bb_place('schiedam'), true, 'met carnaval')['description'], 'Wat er te doen is in Schiedam, per dag op een rij, ook met carnaval. Plus'), 'met een feest');
});

test('de omschrijving belooft alleen wat er op de pagina staat', static function (): void {
    $said = static fn (string $path, bool $index, bool $news, bool $plans): string => bb_place_meta(bb_place($path), $index, null, $news, $plans)['description'];
    same('Wat er te doen is in Schiedam, per dag op een rij. Plus lokaal nieuws. Altijd met bron, zonder account.', $said('schiedam', true, true, false));
    same('Wat er te doen is in Schiedam, per dag op een rij. Plus plannen van de gemeente. Altijd met bron, zonder account.', $said('schiedam', true, false, true));
    same('Wat er te doen is in Schiedam, per dag op een rij. Altijd met bron, zonder account.', $said('schiedam', true, false, false));
    same('Wat er speelt in Schiedam: de agenda per dag en lokaal nieuws. Altijd met bron, zonder account.', $said('schiedam', false, true, false));
    same('Wat er speelt in Zaandam: de agenda per dag, lokaal nieuws en plannen van de gemeente Zaanstad. Altijd met bron, zonder account.', $said('zaanstad/zaandam', false, true, true));
    same('Wat er speelt in Zaandam: de agenda per dag. Altijd met bron, zonder account.', $said('zaanstad/zaandam', false, false, false));
    same('De Pijp, Amsterdam: agenda en plannen voor de wijk', bb_place_meta(bb_place('amsterdam/de-pijp'), false, null, false, true)['title']);
    same('Schiedam: agenda', bb_place_meta(bb_place('schiedam'), false, null, false, false)['title']);

    $day = doc([act('Les', '2027-03-03', '20:00')]);
    $news = ['title' => 'Nieuwe brug', 'day' => '2027-03-02', 'area' => null, 'scope' => 'own', 'source' => ['name' => 'Voorbeeldnieuws', 'url' => 'https://nieuws.example/brug']];
    ok(!str_contains(html(page($day, '2027-03-03 09:00')), 'lokaal nieuws'), 'een pagina zonder nieuws belooft nieuws');
    ok(str_contains(html(page(['news' => [$news]] + $day, '2027-03-03 09:00')), 'de agenda per dag en lokaal nieuws. Altijd'), 'een pagina met nieuws zegt het niet');
});

test('titel en omschrijving passen in een zoekresultaat, voor elke plek', static function (): void {
    foreach (array_keys(bb_catalogue()) as $path) {
        foreach ([true, false] as $index) {
            $meta = bb_place_meta(bb_place($path), $index, 'met Bevrijdingsdag');
            ok(mb_strlen($meta['title']) <= 90, "{$path}: titel van " . mb_strlen($meta['title']));
            ok(mb_strlen($meta['description']) <= 200, "{$path}: omschrijving van " . mb_strlen($meta['description']));
        }
    }
});

// ---------------------------------------------------------------- het lijstje op de homepage (kort.php)

/** De titels die de homepage laat zien. */
function short(array $doc, string $moment): array
{
    return array_column(bb_short_rows($doc, bb_place('schiedam'), at($moment)), 'title');
}

test('de homepage laat van drie dagen het beste zien, op volgorde van de klok', static function (): void {
    $doc = doc([act('Vandaag beste', '2027-03-03', '20:00'), act('Vandaag tweede', '2027-03-03', '19:00'), act('Morgen', '2027-03-04', '10:00'), act('Zaterdag', '2027-03-06', '14:00')]);
    same(['Vandaag beste', 'Morgen', 'Zaterdag'], short($doc, '2027-03-03 09:00'));
    same(['Vandaag, 20:00', 'Morgen, 10:00', 'Zaterdag, 14:00'], array_column(bb_short_rows($doc, bb_place('schiedam'), at('2027-03-03 09:00')), 'when'));
});

test('is er maar één dag iets, dan staan er daar drie van', static function (): void {
    same(['Een', 'Twee', 'Drie'], short(doc([act('Een', '2027-03-03', '11:00'), act('Twee', '2027-03-03', '12:00'), act('Drie', '2027-03-03', '13:00'), act('Vier', '2027-03-03', '14:00')]), '2027-03-03 09:00'));
});

test('wat op meer dagen is, staat op de homepage één keer', static function (): void {
    $doc = doc([act('Kerstballentocht', '2027-03-03', '13:00'), act('Kerstballentocht', '2027-03-04', '13:00'), act('Markt', '2027-03-04', '14:00'), act('Kerstballentocht', '2027-03-05', '13:00')]);
    same(['Kerstballentocht', 'Markt'], short($doc, '2027-03-03 09:00'));
});

test('op de homepage staat niets wat je niet meer kunt doen, en niets van volgende week', static function (): void {
    same(['Wel'], short(doc([
        act('Voorbij', '2027-03-03', '08:00'), act('Uitverkocht', '2027-03-03', '20:00', ['labels' => ['uitverkocht']]), act('Zonder tijd', '2027-03-03'),
        act('Wel', '2027-03-04', '10:00'), act('Volgende week', '2027-03-10', '10:00'),
    ]), '2027-03-03 09:00'));
});

test('een plan van de gemeente staat nooit op de homepage', static function (): void {
    $street = ['items' => [['text' => 'Bomen', 'street' => 'Voorbeeldstraat', 'area' => null, 'status' => null, 'day' => '2027-03-01', 'respondUntil' => null, 'source' => ['name' => '', 'url' => null]]], 'left' => 0, 'building' => null];
    $rows = bb_short_rows(doc([], ['street' => $street]), bb_place('schiedam'), at('2027-03-03 09:00'));
    ob_start();
    bb_short_html(bb_place('schiedam'), $rows);
    $html = (string) ob_get_clean();
    ok(!str_contains($html, 'Voorbeeldstraat'), 'het plan staat erin');
    ok(str_contains($html, 'niets op de agenda'), 'een lege week zegt dat');
});

// ---------------------------------------------------------------- /activiteiten

test('door de week gaat het over het weekend dat komt, in het weekend over wat er nog van is', static function (): void {
    same(['Dit weekend te doen', '2027-03-06', '2027-03-07'], bb_weekend(at('2027-03-03 09:00')), 'woensdag');
    same(['Dit weekend te doen', '2027-03-05', '2027-03-07'], bb_weekend(at('2027-03-05 09:00')), 'vrijdag');
    same(['Dit weekend te doen', '2027-03-06', '2027-03-07'], bb_weekend(at('2027-03-06 22:00')), 'zaterdag');
    same(['Vandaag te doen', '2027-03-07', '2027-03-07'], bb_weekend(at('2027-03-07 09:00')), 'zondag');
    same(['Deze week te doen', '2027-03-08', '2027-03-14'], bb_weekend(at('2027-03-07 18:00')), 'zondagavond');
});

test('van een plaats staan er eerst dingen van verschillende soorten', static function (): void {
    $doc = doc([
        act('Film een', '2027-03-06', '20:00', ['type' => 'cultuur']), act('Film twee', '2027-03-06', '15:00', ['type' => 'cultuur']), act('Markt', '2027-03-07', '10:00', ['type' => 'markt']),
    ]);
    $titles = static fn (int $max): array => array_column(bb_best($doc, at('2027-03-03 09:00'), '2027-03-06', '2027-03-07', $max), 'title');
    same(['Film een', 'Markt'], $titles(2));
    same(['Film twee', 'Film een', 'Markt'], $titles(3), 'is er niets anders, dan mag het dezelfde soort zijn');
});

test('wat voorbij is, vol zit of geen tijd heeft, is geen tip voor het weekend', static function (): void {
    $doc = doc([
        act('Voorbij', '2027-03-06', '08:00'), act('Vol', '2027-03-06', '20:00', ['labels' => ['uitverkocht']]), act('Zonder tijd', '2027-03-06'), act('Volgende week', '2027-03-13', '10:00'),
        act('Wel', '2027-03-06', '14:00'), act('Wel', '2027-03-07', '14:00'),
    ]);
    same(['Wel'], array_column(bb_best($doc, at('2027-03-06 09:00'), '2027-03-06', '2027-03-07', 5), 'title'));
});

test('kies je een soort, dan zie je alleen die, en twee weken vooruit', static function (): void {
    $doc = doc([
        act('Koor', '2027-03-12', '20:00', ['type' => 'muziek']), act('Markt', '2027-03-04', '10:00', ['type' => 'markt']), act('Knutselen', '2027-03-05', '14:00', ['type' => 'cultuur', 'labels' => ['kinderen']]),
        act('Orkest', '2027-03-20', '20:00', ['type' => 'muziek']),
    ]);
    $titles = static fn (?string $kind): array => array_column(bb_short_rows($doc, bb_place('schiedam'), at('2027-03-03 09:00'), $kind), 'title');
    same(['Koor'], $titles('muziek'));
    same(['Knutselen'], $titles('kinderen'), 'een voorstelling voor kinderen is er ook een');
    same([], $titles('sport'));
});

test('kies je Gratis, dan zie je wat niets kost, van elke soort', static function (): void {
    $doc = doc([
        act('Koor', '2027-03-04', '20:00', ['type' => 'muziek', 'labels' => ['gratis']]), act('Orkest', '2027-03-05', '20:00', ['type' => 'muziek']),
        act('Buurtkoffie', '2027-03-08', '10:00', ['labels' => ['gratis']]), act('Proefles', '2027-03-09', '19:00', ['type' => 'sport', 'labels' => ['gratis', 'uitverkocht']]),
    ]);
    $rows = bb_short_rows($doc, bb_place('schiedam'), at('2027-03-03 09:00'), 'gratis');
    same(['Koor', 'Buurtkoffie'], array_column($rows, 'title'), 'wat vol is, staat er niet bij');
    same([[], []], array_map('array_values', array_column($rows, 'labels')), 'de kop zegt al dat het gratis is');
    ob_start();
    bb_short_html(bb_place('schiedam'), $rows, 'Gratis', '#gratis');
    $html = (string) ob_get_clean();
    same(true, str_contains($html, 'Gratis in Schiedam') && str_contains($html, 'href="/schiedam#gratis"'), 'Alles brengt je bij het blok op de buurtpagina');
});

// ---------------------------------------------------------------- /over

/** Een activiteit van een andere site. */
function from(string $host, string $title, string $time, ?string $type, array $more = []): array
{
    return act($title, '2027-03-06', $time, $more + ['type' => $type, 'source' => ['name' => $host, 'url' => "https://{$host}/{$title}"]]);
}

test('de sites van een plaats: die met het meeste eerst, met elke soort bericht erbij', static function (): void {
    $doc = doc([
        from('kerk.example', 'Koor', '20:00', 'muziek'), from('kerk.example', 'Markt', '10:00', 'markt'),
        from('www.theater.example', 'Film', '20:00', 'cultuur'), from('m.theater.example', 'Dans', '21:00', 'cultuur'), from('theater.example', 'Circus', '15:00', 'cultuur'),
    ], [
        'news' => [['title' => 'Brug open', 'source' => ['name' => 'Krant', 'url' => 'https://krant.example/1']]],
        'nearby' => [['path' => 'delft', 'name' => 'Delft', 'url' => 'https://ergens.example']],
    ]);
    same(['theater.example', 'kerk.example', 'krant.example'], bb_sites($doc));
    same([], bb_sites([]), 'zonder bewaarde kopie');
});

test('vier activiteiten naast elkaar: van vier sites, op tijd, en alleen waar je nog heen kunt', static function (): void {
    $items = [
        from('laat.example', 'Laat', '22:00', 'muziek'), from('laat.example', 'Nog een van die site', '09:00', 'markt'), from('vol.example', 'Vol', '12:00', 'sport', ['labels' => ['uitverkocht']]),
        from('engels.example', 'English', '12:00', 'sport', ['lang' => 'en']), from('voorbij.example', 'Voorbij', '08:00', 'sport'), from('kerk.example', str_repeat('Lang ', 9), '12:00', 'sport'),
        from('markt.example', 'Markt', '10:00', 'markt'), from('film.example', 'Film', '20:00', 'cultuur'), from('film2.example', 'Nog een film', '19:00', 'cultuur'), from('eten.example', 'Eten', '18:00', 'etendrinken'),
    ];
    $titles = static fn (bool $otherKinds): array => array_column(bb_from_different_sites($items, at('2027-03-06 09:30'), $otherKinds), 'title');
    same(['Markt', 'Eten', 'Film', 'Laat'], $titles(true), 'van vier soorten');
    same(['Markt', 'Nog een film', 'Film', 'Laat'], $titles(false), 'de beste vier, ook van dezelfde soort');
});

// ---------------------------------------------------------------- /afvalkalender

/** Op welke dagen van een maand het afval wordt opgehaald. @return list<int> */
function collected(string $code, string $month): array
{
    $rule = bb_waste_rule($code) ?? throw new RuntimeException("{$code} is geen ritme");
    return array_values(array_filter(range(1, (int) bb_day("{$month}-01")->format('t')), static fn (int $day): bool => bb_waste_on($rule, sprintf('%s-%02d', $month, $day))));
}

test('elk ritme valt op de goede dagen', static function (): void {
    same([3, 10, 17, 24, 31], collected('wo', '2027-03'), 'elke woensdag');
    same([1, 4, 8, 11, 15, 18, 22, 25, 29], collected('ma-do', '2027-03'), 'elke maandag en donderdag');
    same([9, 23], collected('di.2.20261229', '2027-03'), 'om de week, over nieuwjaar heen');
    same([6, 20], collected('di.2.20270309', '2027-04'), 'om de week, over de zomertijd heen');
    same([1, 29], collected('do.4.20270107', '2027-04'), 'elke vier weken');
    same([5], collected('do.m1', '2027-08'), 'de eerste donderdag');
    same([28], collected('wo.m4', '2027-04'), 'de vierde woensdag');
    same([25], collected('do.m5', '2027-02'), 'de laatste donderdag, in een maand met vier donderdagen');
    same([29], collected('do.m5', '2027-04'), 'de laatste donderdag, in een maand met vijf donderdagen');
});

test('een ritme dat niet kan, telt niet mee', static function (): void {
    foreach (['', 'zo', 'woensdag', 'wo.2', 'wo.2.20270230', 'wo.2.20270304', 'wo.5.20270303', 'wo.m6', 'wo.m0', "wo\n", 'wo-', 'wo;DROP'] as $code) {
        same(null, bb_waste_rule($code), $code);
    }
});

test('het agendabestand herhaalt zich, slaat feestdagen over en zegt dat je het dan moet nakijken', static function (): void {
    $file = bb_waste_ics(['restafval' => bb_waste_rule('vr')], true, at('2026-12-20 12:00'));
    $lines = explode("\r\n", $file);
    same([], array_values(array_filter($lines, static fn (string $line): bool => strlen($line) > 75)), 'regels van meer dan 75 bytes');
    ok(str_ends_with($file, "END:VCALENDAR\r\n"), 'het bestand is niet af');
    ok(in_array('RRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20271230T180000Z', $lines, true), 'de avond voor vrijdag is een donderdag, tot het eind van het volgende jaar');
    // Eerste kerstdag 2026 en nieuwjaarsdag 2027 zijn vrijdagen: de reeks begint daarna.
    ok(in_array('DTSTART;TZID=Europe/Amsterdam:20270107T190000', $lines, true), 'de reeks begint op een feestdag');
    ok(str_contains($file, 'SUMMARY:Kijk na wanneer je restafval wordt opgehaald'), 'niets over eerste kerstdag');
    $monthly = bb_waste_ics(['papier' => bb_waste_rule('do.m1')], false, at('2027-03-03 12:00'));
    // Tien eerste donderdagen van maart tot en met december, en die van mei is Hemelvaartsdag.
    same([9, 1], [substr_count($monthly, 'SUMMARY:Papier aan de straat'), substr_count($monthly, 'SUMMARY:Kijk na wanneer je papier wordt opgehaald')]);
    ok(!str_contains($monthly, 'RRULE:FREQ=WEEKLY'), 'een ritme per maand heeft geen vaste week');
});

test('vanaf november hoort het volgende jaar erbij, en een jaar met 53 weken krijgt een waarschuwing', static function (): void {
    same('2026-12-31', bb_waste_until('2026-10-31'));
    same('2027-12-31', bb_waste_until('2026-11-01'));
    same(2026, bb_waste_week53('2026-12-25'));
    same(2026, bb_waste_week53('2027-02-28'));
    same(null, bb_waste_week53('2027-03-01'));
});

// ---------------------------------------------------------------- /k/<code>.<code>.<code>

test('de codes houden hun plaats, ook als er een niet klopt', static function (): void {
    [$a, $b, $c, $d] = array_map(static fn (string $letter): string => str_repeat($letter, 22), ['a', 'b', 'c', 'd']);
    same([1 => $a, 2 => $b, 3 => $c], bb_choice_codes("/k/{$a}.{$b}.{$c}"));
    same([1 => $a, 2 => '', 3 => $c], bb_choice_codes("/k/{$a}.<b>.{$c}/"), 'een code die niet klopt');
    same([1 => $a, 2 => $b, 3 => $c], bb_choice_codes("/k/{$a}.{$b}.{$c}.{$d}"), 'meer dan drie');
    same([1 => $a], bb_choice_codes("/k/{$a}"));
    same([], bb_choice_codes("/e/{$a}"));
    same([], bb_choice_codes("/k/{$a}/{$b}"));
});

test('het antwoord zegt welk uitje en wanneer, en het jaar alleen als het nog lang duurt', static function (): void {
    $answer = static fn (?string $when, ?string $start, string $title = 'Glinstertocht'): string => bb_choice_answer(2, ['title' => $title, 'when' => $when, 'startsAt' => $start], at('2026-12-26 23:00'));
    same('Ik kies 2: Glinstertocht, za 2 jan 17:00', $answer('za 2 jan 2027 · 17:00', '2027-01-02T16:00:00+00:00'));
    same('Ik kies 2: Glinstertocht, vr 1 jan t/m zo 3 jan', $answer('vr 1 jan 2027 t/m zo 3 jan 2027', '2026-12-31T23:00:00+00:00'));
    same('Ik kies 2: Glinstertocht, nog t/m zo 3 jan', $answer('di 15 dec t/m zo 3 jan 2027', '2026-12-15T08:00:00+00:00'), 'wat al loopt');
    same('Ik kies 2: Glinstertocht, za 26 dec t/m zo 3 jan', $answer('za 26 dec t/m zo 3 jan 2027', '2026-12-26T09:00:00+00:00'), 'wat vandaag begint');
    same('di 15 dec t/m zo 20 dec', bb_choice_when(['when' => 'di 15 dec t/m zo 20 dec', 'startsAt' => '2026-12-15T08:00:00+00:00', 'status' => 'past'], at('2026-12-26 23:00')), 'wat voorbij is');
    same('Ik kies 2: Glinstertocht, za 4 sep 2027 17:00', $answer('za 4 sep 2027 · 17:00', '2027-09-04T15:00:00+00:00'));
    same('Ik kies 2: Glinstertocht', $answer(null, null));
    ok(mb_strlen($answer('za 2 jan 2027 · 17:00', '2027-01-02T16:00:00+00:00', str_repeat('Lang ', 60))) < 130, 'een lange titel wordt korter');
});

echo $failed === 0 ? "{$passed} testen geslaagd\n" : "\n{$failed} van " . ($passed + $failed) . " testen mislukt\n";
exit($failed === 0 ? 0 : 1);
