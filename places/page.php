<?php

declare(strict_types=1);

/*
 * Buurtpagina's: van de gegevens van de backend naar blokken met kop, zin en regels.
 *
 * Alles hier is puur rekenen: gegevens en een klok erin, blokken eruit. Geen
 * HTML (places/html.php) en geen netwerk (places/lib.php). Zo is elke dag en elk
 * uur na te spelen in tools/site/test-places.php.
 *
 * De backend stuurt datums, nooit "vandaag" of "morgen". Die woorden ontstaan
 * hier, op het moment dat iemand kijkt: anders zegt een bewaarde kopie na
 * middernacht nog steeds "vanavond" over gisteren.
 */

require_once __DIR__ . '/lib.php';

const BB_EVENING = 17;          // vanaf dit uur heet vandaag "vanavond"
const BB_ROWS_OPEN = 5;         // zoveel regels staan er open per blok, de rest klapt open
const BB_ROWS_WEEKEND = 3;      // per dag
const BB_ROWS_RUNNING = 4;
const BB_AGENDA_FROM = 5;       // zoveel activiteiten maken een agenda; minder is een rustige plek

const BB_DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const BB_MONTHS = [1 => 'januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

// Vakanties, zolang het hele land vrij is (rijksoverheid.nl, nagekeken op 23 december 2026). Staat een
// vakantie er niet bij, dan heet het blok "Met kinderen".
const BB_HOLIDAYS = [
    ['Kerstvakantie', '2026-12-19', '2027-01-03'],
    ['Meivakantie', '2027-04-24', '2027-05-02'],
    ['Zomervakantie', '2027-07-24', '2027-08-22'],
    ['Kerstvakantie', '2027-12-25', '2028-01-09'],
    ['Meivakantie', '2028-04-29', '2028-05-07'],
    ['Zomervakantie', '2028-07-22', '2028-08-20'],
];

const BB_TYPES = [
    'muziek' => 'Muziek', 'sport' => 'Sport', 'cultuur' => 'Cultuur', 'markt' => 'Markt', 'etendrinken' => 'Eten en drinken',
];

// ---------------------------------------------------------------- woorden voor een dag

function bb_day(string $date): DateTimeImmutable
{
    return new DateTimeImmutable($date . ' 12:00', new DateTimeZone('Europe/Amsterdam'));
}

/** "woensdag 23 december", met het jaar erbij als het nog lang duurt. */
function bb_day_name(string $date, string $today): string
{
    $day = bb_day($date);
    $name = BB_DAYS[(int) $day->format('w')] . ' ' . $day->format('j') . ' ' . BB_MONTHS[(int) $day->format('n')];
    return abs(bb_days_between($today, $date)) > 180 ? $name . ' ' . $day->format('Y') : $name;
}

/** "vandaag", "morgen" of "woensdag 23 december". */
function bb_day_words(string $date, string $today): string
{
    return match (bb_days_between($today, $date)) {
        -1 => 'gisteren',
        0 => 'vandaag',
        1 => 'morgen',
        default => bb_day_name($date, $today),
    };
}

/** "vrijdag 5 tot en met dinsdag 9 februari": is de maand gelijk, dan staat hij er één keer. */
function bb_days_words(string $first, string $last, string $today): string
{
    $sameMonth = substr($first, 0, 7) === substr($last, 0, 7) && bb_days_between($today, $first) > 1;
    $from = $sameMonth ? BB_DAYS[(int) bb_day($first)->format('w')] . ' ' . bb_day($first)->format('j') : bb_day_words($first, $today);
    return $from . ' tot en met ' . bb_day_name($last, $today);
}

/** Voor iets dat al geweest is: "vandaag", "gisteren" of "7 december". */
function bb_past_day(string $date, string $today): string
{
    $between = bb_days_between($today, $date);
    if ($between === 0 || $between === -1) {
        return bb_day_words($date, $today);
    }
    return bb_day_and_month($date);
}

/** "7 december" */
function bb_day_and_month(string $date): string
{
    $day = bb_day($date);
    return $day->format('j') . ' ' . BB_MONTHS[(int) $day->format('n')];
}

function bb_days_between(string $from, string $to): int
{
    return (int) bb_day($from)->diff(bb_day($to))->format('%r%a');
}

function bb_add_days(string $date, int $days): string
{
    return bb_day($date)->modify(($days < 0 ? '' : '+') . $days . ' days')->format('Y-m-d');
}

/** De naam van een bijzondere dag, en of dan bijna alles dicht is. @return array{0: ?string, 1: bool} */
function bb_special_day(string $date): array
{
    $day = bb_day($date);
    $year = (int) $day->format('Y');
    $koningsdag = bb_day($year . '-04-27')->format('w') === '0' ? $year . '-04-26' : $year . '-04-27';
    $easter = bb_easter($year);
    return match ($date) {
        $year . '-12-24' => ['kerstavond', false],
        $year . '-12-25' => ['eerste kerstdag', true],
        $year . '-12-26' => ['tweede kerstdag', true],
        $year . '-12-31' => ['oudejaarsdag', false],
        $year . '-01-01' => ['nieuwjaarsdag', true],
        bb_add_days($easter, -2) => ['Goede Vrijdag', false],
        $easter => ['eerste paasdag', true],
        bb_add_days($easter, 1) => ['tweede paasdag', true],
        $koningsdag => ['Koningsdag', true],
        $year . '-05-05' => ['Bevrijdingsdag', $year % 5 === 0],
        bb_add_days($easter, 39) => ['Hemelvaartsdag', true],
        bb_add_days($easter, 49) => ['eerste pinksterdag', true],
        bb_add_days($easter, 50) => ['tweede pinksterdag', true],
        default => [null, false],
    };
}

/** Eerste paasdag (de rekenregel van Gauss, in de vorm van Meeus). */
function bb_easter(int $year): string
{
    $a = $year % 19;
    $b = intdiv($year, 100);
    $c = $year % 100;
    $h = (19 * $a + $b - intdiv($b, 4) - intdiv($b - intdiv($b + 8, 25) + 1, 3) + 15) % 30;
    $l = (32 + 2 * ($b % 4) + 2 * intdiv($c, 4) - $h - $c % 4) % 7;
    $m = intdiv($a + 11 * $h + 22 * $l, 451);
    $sum = $h + $l - 7 * $m + 114;
    return sprintf('%04d-%02d-%02d', $year, intdiv($sum, 31), $sum % 31 + 1);
}

/**
 * Feesten waar mensen per plaats naar zoeken ("carnaval Breda", "oud en nieuw Tilburg"), op volgorde: hoe het heet, hoe je dat
 * in een zin zegt, de eerste en laatste dag, en aan welke woorden in een titel je het herkent. Met een uur erbij hoort alles
 * wat op die eerste dag vanaf dan begint er ook bij: op oudejaarsavond zegt lang niet elk feest dat het oud en nieuw is.
 *
 * @return list<array{0: string, 1: string, 2: string, 3: string, 4: string, 5: ?string}>
 */
function bb_feasts(int $year): array
{
    $easter = bb_easter($year);
    return [
        ['Carnaval', 'met carnaval', bb_add_days($easter, -56), bb_add_days($easter, -47),
            '[ck]arnaval|vastel(?:ao|oa)vend|vastenavond|pronkzitting|prinsenbal|dweil(?:dag|orkest)', null],
        ['Pasen', 'met Pasen', bb_add_days($easter, -8), bb_add_days($easter, 1),
            '\bpasen\b|\bpaas(?!berg|heuvel|lo)|eieren ?zoeken|palmpas|goede vrijdag', null],
        ['Koningsdag', 'met Koningsdag', $year . '-04-24', $year . '-04-27',
            'konings(?:dag|nacht|markt|feest|bal|concert|loop|run|spelen)|vrijmarkt|\boranje(?:feest|markt|bal|concert|loop)', null],
        ['Bevrijdingsdag', 'met Bevrijdingsdag', $year . '-05-04', $year . '-05-05',
            'bevrijding|vrijheids|dodenherdenking|\b[45] (?:en 5 )?mei\b', null],
        ['Sinterklaas', 'met Sinterklaas', $year . '-11-10', $year . '-12-05',
            'sinterklaas|pakjesavond|\bsint(?:feest|viering|disco|intocht|bingo)|\bpieten', null],
        ['Kerst', 'met Kerst', $year . '-12-06', $year . '-12-26', '\bkerst(?!en\b|vakantie)', null],
        ['Oud en nieuw', 'met oud en nieuw', $year . '-12-31', ($year + 1) . '-01-01',
            '\boud ?(?:en|&|\+) ?nieuw|oude?jaar|nieuw(?:e )?jaar|jaarwissel|s[iy]lvester|\bnye\b|new year|\bol+iebol|vuurwerk'
            . '|carbid|\baftel|\btelt af\b|eindejaar|het jaar uit|\b[aâ]ld (?:en|&) nij|\b[aâ]ldjier', '17:00'],
    ];
}

/** "Zaterdag 26 december, tweede kerstdag" */
function bb_day_heading(string $date, string $today): string
{
    [$special] = bb_special_day($date);
    return bb_ucfirst(bb_day_name($date, $today)) . ($special === null ? '' : ', ' . $special);
}

/** @param list<string> $dates */
function bb_day_note(array $dates): ?string
{
    foreach ($dates as $date) {
        if (bb_special_day($date)[1]) {
            return 'Op feestdagen gaan vaste lessen soms niet door. Kijk even bij de bron.';
        }
    }
    return null;
}

// ---------------------------------------------------------------- regels

/** "rotown.nl": waar een tik je heen brengt. */
function bb_host(string $url): string
{
    return preg_replace('/^www\./', '', strtolower((string) parse_url($url, PHP_URL_HOST))) ?? '';
}

/** Alleen gewone weblinks. Iets anders (javascript:, een leeg adres) wordt geen link. */
function bb_web_url(mixed $url): ?string
{
    return is_string($url) && preg_match('#^https?://[^\s/]+#i', $url) === 1 ? $url : null;
}

/** "Rotown, Oude Westen". Wat de kop van de pagina al zegt, hoeft er niet bij. */
function bb_where(?string $venue, ?string $area, array $place): ?string
{
    $area = $area === $place['name'] ? null : $area;
    if ($venue !== null && $area !== null && mb_stripos($venue, $area) !== false) {
        $area = null;
    }
    $words = array_filter([$venue, $area], static fn (?string $word): bool => $word !== null && $word !== '');
    return $words === [] ? null : implode(', ', $words);
}

/**
 * Wat een lokale site over een evenement schrijft: het gaat niet door, het is verplaatst, of het gaat juist wel door. Zelf
 * zeggen we daar niets over. De lezer ziet de kop, van wie hij is en van wanneer.
 *
 * @return ?array{title: string, url: string, site: string, said: string, datetime: string}
 */
function bb_headline(array $item, string $today): ?array
{
    $news = $item['inTheNews'] ?? null;
    $url = bb_web_url($news['source']['url'] ?? null);
    $at = strtotime((string) ($news['publishedAt'] ?? ''));
    if ($url === null || $at === false) {
        return null;
    }
    $moment = bb_day($today)->setTimestamp($at);
    $day = bb_past_day($moment->format('Y-m-d'), $today);
    // Middernacht is van een site die alleen de dag zegt.
    $said = $moment->format('H:i') === '00:00' ? $day : $day . ' om ' . $moment->format('H:i');
    return [
        'title' => (string) $news['title'], 'url' => $url, 'site' => (string) ($news['source']['name'] ?? '') ?: bb_host($url),
        'said' => $said, 'datetime' => $moment->format(DATE_ATOM),
    ];
}

/** Het kan zijn dat dit niet doorgaat, of ergens anders is of op een ander moment: de kop die erbij staat, zegt meer dan "het gaat door". */
function bb_may_be_off(array $item): bool
{
    return isset($item['inTheNews']) && ($item['inTheNews']['goesOn'] ?? false) !== true;
}

/** Niet vol, en voor zover we weten gaat het door. Alleen dan hoort het in een lijstje met het beste. */
function bb_can_go(array $item): bool
{
    return !in_array('uitverkocht', $item['labels'] ?? [], true) && !bb_may_be_off($item);
}

/**
 * Een activiteit als regel.
 *
 * @param bool $withDay staan er in de lijst verschillende dagen door elkaar, dan zegt elke regel zijn dag
 */
function bb_activity_row(array $item, array $place, string $today, bool $withDay): array
{
    $day = (string) $item['day'];
    $time = $item['time'] ?? null;
    $last = $item['lastDay'] ?? null;
    $running = bb_is_running($item, $today);

    $until = match (true) {
        $last === null => null,
        $last === $today => 'vandaag de laatste dag',
        // Onder "Morgen, zondag 27 december" is "tot en met morgen" dubbel.
        $last === $day => 'laatste dag',
        bb_days_between($today, $last) === 1 => 'tot en met morgen',
        default => 'tot en met ' . bb_day_name($last, $today),
    };
    $when = match (true) {
        !$withDay => null,
        $running => bb_ucfirst((string) $until),
        default => bb_ucfirst(bb_day_words($day, $today)) . ($time === null ? '' : ', ' . $time),
    };

    $labels = $item['labels'] ?? [];
    $said = [];
    if (in_array('uitverkocht', $labels, true)) {
        $said[] = 'Uitverkocht';
    }
    // "Gratis lunchconcert" zegt het zelf al.
    if (in_array('gratis', $labels, true) && preg_match('/\bgratis\b/iu', (string) $item['title']) !== 1) {
        $said[] = 'Gratis';
    }
    if (is_int($item['fromAge'] ?? null)) {
        $said[] = 'Vanaf ' . $item['fromAge'] . ' jaar';
    } elseif (bb_for_children($item)) {
        $said[] = 'Voor kinderen';
    }
    if (in_array('aanmelden', $labels, true)) {
        $said[] = 'Aanmelden nodig';
    }

    $url = bb_web_url($item['source']['url'] ?? null);
    // Van buiten de plek en zonder zaal of wijk: zeg dan ten minste in welke gemeente het is.
    $where = bb_where($item['venue'] ?? null, $item['area'] ?? null, $place)
        ?? (($item['scope'] ?? 'own') === 'elsewhere' ? (bb_parent($place)['name'] ?? null) : null);
    $meta = array_values(array_filter([
        $where,
        BB_TYPES[$item['type'] ?? ''] ?? null,
        !$running && $until !== null ? $until : null,
        $item['also'] ?? null,
    ]));
    if ($meta !== []) {
        $meta[0] = bb_ucfirst($meta[0]);
    }

    return [
        'when' => $when,
        'time' => $withDay ? null : $time,
        'datetime' => $running ? $last : ($time === null ? $day : $day . 'T' . $time),
        'title' => (string) $item['title'],
        'kind' => $item['type'] ?? (bb_for_children($item) ? 'kinderen' : null),
        'lang' => $item['lang'] ?? null,
        'url' => $url,
        'meta' => $meta,
        'source' => $url === null ? null : bb_host($url),
        'labels' => $said,
        'due' => null,
        'news' => bb_headline($item, $today),
    ];
}

function bb_for_children(array $item): bool
{
    return ($item['type'] ?? null) === 'kinderen' || in_array('kinderen', $item['labels'] ?? [], true);
}

/** Op tijd; wat geen tijd heeft komt daarna. */
function bb_by_time(array $a, array $b): int
{
    return [$a['day'], $a['time'] === null, $a['time'] ?? '', $a['rank']] <=> [$b['day'], $b['time'] === null, $b['time'] ?? '', $b['rank']];
}

/**
 * Verdeelt een dag in wat open staat en wat openklapt. Wie er open staat kiest de backend (rank: van
 * hier, en afwisselend in soort, bron en dagdeel), daarna staat alles op tijd.
 *
 * @return array{0: list<array>, 1: list<array>}
 */
function bb_split(array $items, int $open): array
{
    usort($items, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
    // Eén regel verstoppen achter een knop kost evenveel ruimte als de regel zelf.
    $open = count($items) === $open + 1 ? $open + 1 : $open;
    $first = array_slice($items, 0, $open);
    $rest = array_slice($items, $open);
    usort($first, 'bb_by_time');
    usort($rest, 'bb_by_time');
    return [$first, $rest];
}

/** De regels van één dag: eerst met een tijd, dan onder een kopje wat geen tijd heeft. */
function bb_day_parts(array $items, array $place, string $today): array
{
    usort($items, 'bb_by_time');
    $timed = array_filter($items, static fn (array $item): bool => $item['time'] !== null);
    $untimed = array_filter($items, static fn (array $item): bool => $item['time'] === null);
    $row = static fn (array $item): array => bb_activity_row($item, $place, $today, false);
    return array_values(array_filter([
        $timed === [] ? null : ['heading' => null, 'rows' => array_values(array_map($row, $timed))],
        $untimed === [] ? null : ['heading' => 'Tijd staat bij de bron', 'rows' => array_values(array_map($row, $untimed))],
    ]));
}

/** Eén dag met open regels en de rest achter "Nog 6 op woensdag 23 december". */
function bb_day_group(string $date, array $day, int $open, array $place, string $today, bool $withHeading): array
{
    [$first, $rest] = bb_split($day['items'], $open);
    return [
        'heading' => $withHeading ? bb_day_heading($date, $today) : null,
        'note' => bb_day_note([$date]),
        'parts' => bb_day_parts($first, $place, $today),
        'more' => $rest === [] ? null : ['label' => 'Nog ' . count($rest) . ' op ' . bb_day_name($date, $today), 'parts' => bb_day_parts($rest, $place, $today)],
        'left' => $day['left'],
    ];
}

/** Verschillende dagen onder elkaar, elke regel met zijn eigen dag. Wat de kop al zegt ($said), staat niet ook nog als label in elke regel. */
function bb_mixed_group(array $first, array $rest, string $moreLabel, array $place, string $today, ?string $said = null): array
{
    $row = static function (array $item) use ($place, $today, $said): array {
        $row = isset($item['permit']) ? bb_permit_row($item, $place, $today) : bb_activity_row($item, $place, $today, true);
        $row['labels'] = array_values(array_diff($row['labels'], [$said]));
        return $row;
    };
    $part = static fn (array $items): array => $items === [] ? [] : [['heading' => null, 'rows' => array_map($row, array_values($items))]];
    return [
        'heading' => null, 'note' => null, 'parts' => $part($first),
        'more' => $rest === [] ? null : ['label' => sprintf($moreLabel, count($rest)), 'parts' => $part($rest)],
        'left' => 0,
    ];
}

/**
 * Een inloopuur of voorstelling die vaker is, staat in een lijst met verschillende dagen één keer: op de
 * eerste dag, met erbij wanneer hij nog meer is.
 */
function bb_once_per_series(array $items, string $today): array
{
    $series = [];
    foreach ($items as $item) {
        // Gaat alleen de zaterdag niet door, dan is dat een regel van zichzelf.
        $key = mb_strtolower($item['title']) . '|' . mb_strtolower($item['venue'] ?? '') . '|' . bb_host((string) ($item['source']['url'] ?? ''))
            . '|' . ($item['inTheNews']['source']['url'] ?? '');
        $series[$key][] = $item;
    }
    return array_map(static function (array $same) use ($today): array {
        usort($same, 'bb_by_time');
        // Een markt van drie dagen staat op elk van die dagen; daar zegt "tot en met" het al.
        $also = ($same[0]['lastDay'] ?? null) !== null ? [] : array_values(array_diff(array_unique(array_column($same, 'day')), [$same[0]['day']]));
        $same[0]['also'] = match (count($also)) {
            0 => null,
            1 => 'ook op ' . bb_day_name($also[0], $today),
            default => 'ook op ' . count($also) . ' andere dagen',
        };
        return $same[0];
    }, array_values($series));
}

/** Of twee regels over hetzelfde gaan, op welke dag ze ook staan. */
function bb_item_key(array $item): string
{
    return $item['title'] . '|' . ($item['source']['url'] ?? '');
}

/** Loopt al en duurt nog even: zo'n regel hoort bij zijn einddatum, niet bij een dag. */
function bb_is_running(array $item, string $today): bool
{
    return ($item['lastDay'] ?? null) !== null && $item['day'] <= $today;
}

/** Eerst wat een dag en tijd heeft, op volgorde. Dan wat al loopt; wat het eerst stopt staat voorop. */
function bb_by_day(array $items, string $today): array
{
    usort($items, static function (array $a, array $b) use ($today): int {
        $aRuns = bb_is_running($a, $today);
        $bRuns = bb_is_running($b, $today);
        return $aRuns <=> $bRuns ?: ($aRuns ? [$a['lastDay'], $a['rank']] <=> [$b['lastDay'], $b['rank']] : bb_by_time($a, $b));
    });
    return $items;
}

/** De eerste regels van een lange lijst; wat er één te veel is, blijft gewoon staan. @return array{0: list<array>, 1: list<array>} */
function bb_first(array $items, int $open): array
{
    $items = array_values($items);
    $open = count($items) === $open + 1 ? $open + 1 : $open;
    return [array_slice($items, 0, $open), array_slice($items, $open)];
}

/** Om de beurt het beste van elke dag, zodat een ouder de hele week ziet en niet vijf keer vandaag. */
function bb_spread(array $items, int $open, string $today): array
{
    usort($items, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
    $turns = [];
    foreach ($items as $i => $item) {
        $day = bb_is_running($item, $today) ? 'loopt' : $item['day'];
        $items[$i]['turn'] = $turns[$day] = ($turns[$day] ?? 0) + 1;
    }
    usort($items, static fn (array $a, array $b): int => [$a['turn'], $a['day']] <=> [$b['turn'], $b['day']]);
    [$first, $rest] = bb_first($items, $open);
    return [bb_by_day($first, $today), bb_by_day($rest, $today)];
}

// ---------------------------------------------------------------- de pagina

/**
 * De hele pagina, zonder HTML.
 *
 * @param array<string, mixed> $doc wat GET /public/places/{plek} gaf
 * @return array<string, mixed>
 */
function bb_place_page(array $doc, array $place, DateTimeImmutable $now): array
{
    $today = $now->format('Y-m-d');
    $tomorrow = bb_add_days($today, 1);
    $weekday = (int) $now->format('w');
    $evening = (int) $now->format('G') >= BB_EVENING;
    $kind = $place['kind'];
    $isWijk = $kind === 'wijk';

    // Wat voorbij is, verdwijnt op het moment dat iemand kijkt. Een kopie van gisteren begint dus vandaag.
    $alive = static fn (array $item): bool => strtotime((string) $item['goneAt']) > $now->getTimestamp();
    $days = [];
    $begun = [];
    foreach ($doc['days'] ?? [] as $day) {
        $items = array_values(array_filter($day['items'] ?? [], $alive));
        if ($day['date'] < $today) {
            $begun = [...$begun, ...$items];
        } elseif ($items !== [] || ($day['left'] ?? 0) > 0) {
            $days[$day['date']] = ['items' => $items, 'left' => (int) ($day['left'] ?? 0)];
        }
    }
    ksort($days);
    $running = array_values(array_filter($doc['running'] ?? [], $alive));
    // Wat in zo'n oude kopie gisteren begon en nog duurt, loopt nu. Tenzij het ook bij een latere dag staat.
    $known = array_map('bb_item_key', array_merge($running, ...array_values(array_column($days, 'items'))));
    foreach ($begun as $item) {
        if (!in_array(bb_item_key($item), $known, true)) {
            $known[] = bb_item_key($item);
            $running[] = $item;
        }
    }
    $elsewhere = array_values(array_filter($doc['elsewhere'] ?? [], $alive));

    $count = array_sum(array_map(static fn (array $day): int => count($day['items']) + $day['left'], $days)) + count($running);
    $hasAgenda = $isWijk ? $days !== [] : $count >= BB_AGENDA_FROM;
    $events = bb_announced($doc['announced'] ?? [], $today);
    $feast = bb_feast_block($days, $running, $events, $place, $today, $evening);
    $children = bb_children_block($days, $running, $place, $today);
    $free = bb_free_block($days, $running, $place, $today);

    // In de wijk zelf: eigen blok bovenaan. Elke activiteit staat één keer in de agenda, dus daarna alleen de rest.
    $own = null;
    if ($isWijk) {
        [$own, $days, $running] = bb_own_block($days, $running, $place, $today);
    }

    $agenda = bb_agenda_blocks($days, $running, $place, $today, $tomorrow, $weekday, $evening);
    if ($isWijk && $own === null && $agenda['now'] !== []) {
        $agenda['now'][0]['intro'] = bb_ucfirst($place['in']) . ' zelf vonden we niets voor de komende twee weken. Wel in de buurt:';
    }
    $news = bb_news_block($doc['news'] ?? [], $place, $today);
    $street = bb_street_block($doc['street'] ?? null, $place, $today);
    $announced = bb_announced_block($events, $place, $today);
    $rest = bb_elsewhere_block($elsewhere, $place, $today);
    $follow = ['id' => 'volg', 'type' => 'follow', 'heading' => bb_ucfirst(bb_spoken($place)) . ' volgen?'];
    $quiet = $count === 0 && !$isWijk ? bb_quiet_block($place, $announced !== null) : null;

    // Drie groepen, in de volgorde van een telefoon. Op een breed scherm staat "side" naast "now". Een plek met een
    // agenda heet "Wat te doen in ...", dus daar gaan alle dagen voor het nieuws. In een wijk gaat het eerst over de
    // wijk zelf. Een plek zonder agenda begint met wat er wel is: het nieuws en de straat.
    if ($hasAgenda) {
        // Oud en nieuw op donderdag komt voor het weekend, op zondag erna. Op oudejaarsdag zelf gaat het voor alles.
        $feastNow = $feast !== null && $feast['now'] && !$isWijk;
        $feastFirst = $feast !== null && $feast['from'] <= bb_add_days($today, (6 - $weekday) % 7);
        $rows = [$feastFirst && !$feastNow ? $feast : null, ...$agenda['weekend'], $feastFirst ? null : $feast, $children, $free, ...$agenda['later']];
        $groups = [
            'now' => [$own, $feastNow ? $feast : null, ...$agenda['now'], ...($isWijk ? [] : $rows)],
            'side' => [$news, $street, $follow],
            'later' => [...($isWijk ? $rows : []), $announced, $rest],
        ];
    } else {
        $groups = [
            'now' => [$announced, $news, $street],
            'side' => [...$agenda['now'], ...$agenda['weekend'], ...$agenda['later'], $quiet, $rest, $follow],
            'later' => [],
        ];
    }
    $groups = array_map(static fn (array $blocks): array => array_values(array_filter($blocks)), $groups);

    return [
        'place' => $place,
        'question' => $isWijk || $count < BB_AGENDA_FROM ? bb_question($place) : 'Wat te doen ' . $place['in'],
        'today' => $today,
        'todayName' => bb_ucfirst(bb_day_name($today, $today)),
        'updated' => bb_updated((string) ($doc['updatedAt'] ?? ''), $now),
        'groups' => $groups,
        'jumps' => bb_jumps($groups, $place),
        'layout' => $hasAgenda ? 'agenda' : 'quiet',
        'within' => $kind === 'gemeente' ? bb_within($place) : [],
        'wijken' => bb_has_wijken($place),
        'nearby' => bb_links($doc['nearby'] ?? []),
        'feast' => $feast['said'] ?? null,
        'hasNews' => $news !== null,
        'hasPlans' => $street !== null || $announced !== null,
        'index' => ($doc['index'] ?? false) === true,
        'expires' => bb_expires((string) ($doc['validUntil'] ?? ''), $now),
    ];
}

/** Alles met een vaste tijd of dag. @return array{now: list<array>, weekend: list<array>, later: list<array>} */
function bb_agenda_blocks(array $days, array $running, array $place, string $today, string $tomorrow, int $weekday, bool $evening): array
{
    $isWijk = $place['kind'] === 'wijk';
    $now = [];
    $weekend = [];
    $later = [];
    $around = $isWijk ? 'in de buurt' : $place['in'];
    $todayWord = $evening ? 'vanavond' : 'vandaag';

    // Zaterdag en zondag horen bij elkaar, behalve als het al zaterdag is: dan zijn het gewoon vandaag en morgen.
    $weekendDays = $weekday >= 1 && $weekday <= 5 ? [bb_add_days($today, 6 - $weekday), bb_add_days($today, 7 - $weekday)] : [];
    $runningBlock = bb_running_block($running, $place, $today);

    $missing = null;
    if (isset($days[$today])) {
        $now[] = [
            'id' => 'vandaag', 'jump' => bb_ucfirst($todayWord), 'type' => 'agenda',
            'heading' => bb_ucfirst($todayWord) . ' ' . $around, 'intro' => null,
            'groups' => [bb_day_group($today, $days[$today], BB_ROWS_OPEN, $place, $today, false)],
        ];
    } elseif ($runningBlock !== null && !$evening) {
        // Overdag is een tentoonstelling het antwoord op "wat kan ik vandaag doen". 's Avonds is die dicht.
        $runningBlock['intro'] = 'Voor vandaag kennen we niets met een vaste tijd. Dit loopt nu:';
        $now[] = $runningBlock;
        $runningBlock = null;
    } else {
        $missing = $evening ? 'Vanavond is er niets meer dat we kennen.' : 'Voor vandaag kennen we niets.';
    }

    if (isset($days[$tomorrow]) && !in_array($tomorrow, $weekendDays, true)) {
        $now[] = [
            'id' => 'morgen', 'jump' => $weekday === 6 ? 'Morgen' : null, 'type' => 'agenda',
            'heading' => 'Morgen, ' . lcfirst(bb_day_heading($tomorrow, $today)), 'intro' => $missing === null ? null : $missing . ' Morgen wel:',
            'groups' => [bb_day_group($tomorrow, $days[$tomorrow], BB_ROWS_OPEN, $place, $today, false)],
        ];
        $missing = null;
    } elseif ($missing !== null && !in_array($tomorrow, $weekendDays, true)) {
        $missing = 'Vandaag en morgen kennen we niets.';
    }

    $groups = [];
    $told = [];
    foreach ($weekendDays as $date) {
        // Wat zaterdag "tot en met zondag 27 december" zegt, hoeft er op zondag niet nog eens.
        $items = array_values(array_filter($days[$date]['items'] ?? [], static fn (array $item): bool => !isset($told[$item['title'] . $item['lastDay']])));
        if ($items !== []) {
            $groups[] = bb_day_group($date, ['items' => $items, 'left' => $days[$date]['left']], BB_ROWS_WEEKEND, $place, $today, true);
        }
        foreach ($items as $item) {
            if (($item['lastDay'] ?? null) !== null) {
                $told[$item['title'] . $item['lastDay']] = true;
            }
        }
    }
    if ($groups !== []) {
        // Tweede kerstdag en de zondag erna: één keer zeggen dat vaste lessen soms uitvallen is genoeg.
        $weekend[] = [
            'id' => 'weekend', 'jump' => 'Dit weekend', 'type' => 'agenda', 'heading' => 'Dit weekend',
            'intro' => $missing === null ? null : $missing . ' Dit weekend wel:', 'groups' => $groups,
        ];
        $missing = null;
    }

    $others = array_diff_key($days, array_flip([$today, $tomorrow, ...$weekendDays]));
    if ($others !== [] && $missing !== null) {
        // Niets op korte termijn: dan niet dichtgeklapt achter een datum, maar meteen in beeld.
        $items = bb_once_per_series(array_merge(...array_values(array_column($others, 'items'))), $today);
        [$first, $rest] = bb_first(bb_by_day($items, $today), BB_ROWS_OPEN);
        $now[] = [
            'id' => 'komt', 'jump' => 'Komt eraan', 'type' => 'agenda', 'heading' => 'Dit komt eraan', 'intro' => $missing . ' Dit komt eraan:',
            'groups' => [bb_mixed_group($first, $rest, 'Nog %d', $place, $today)],
        ];
    } elseif ($others !== []) {
        $later[] = bb_other_days_block($others, $place, $today);
    }
    $later[] = $runningBlock;
    return ['now' => $now, 'weekend' => $weekend, 'later' => array_values(array_filter($later))];
}

/** Andere dagen: elke dag een regel met een aantal, na een week één regel "Later". */
function bb_other_days_block(array $days, array $place, string $today): array
{
    $folds = [];
    $later = [];
    foreach ($days as $date => $day) {
        $group = bb_day_group($date, $day, PHP_INT_MAX - 1, $place, $today, true);
        if (bb_days_between($today, $date) <= 7) {
            $folds[] = ['label' => $group['heading'], 'count' => count($day['items']), 'groups' => [['heading' => null] + $group]];
        } else {
            $later[] = [$group, count($day['items'])];
        }
    }
    if ($later !== []) {
        $folds[] = ['label' => $folds === [] ? 'Na deze week' : 'Later', 'count' => array_sum(array_column($later, 1)), 'groups' => array_column($later, 0)];
    }
    return ['id' => 'andere-dagen', 'jump' => 'Andere dagen', 'type' => 'folds', 'heading' => 'Andere dagen', 'intro' => null, 'folds' => $folds];
}

function bb_running_block(array $running, array $place, string $today): ?array
{
    if ($running === []) {
        return null;
    }
    usort($running, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
    [$first, $rest] = bb_first($running, BB_ROWS_RUNNING);
    $ends = static fn (array $a, array $b): int => [$a['lastDay'] ?? $a['day'], $a['rank']] <=> [$b['lastDay'] ?? $b['day'], $b['rank']];
    usort($first, $ends);
    usort($rest, $ends);
    return [
        'id' => 'loopt-nog', 'jump' => null, 'type' => 'agenda', 'heading' => 'Loopt nog', 'intro' => null,
        'groups' => [bb_mixed_group($first, $rest, 'Nog %d die al bezig zijn', $place, $today)],
    ];
}

/**
 * Wat er in de wijk zelf is, op datum, en de agenda zonder die regels.
 *
 * @return array{0: ?array, 1: array, 2: array}
 */
function bb_own_block(array $days, array $running, array $place, string $today): array
{
    $isOwn = static fn (array $item): bool => ($item['scope'] ?? null) === 'own';
    $own = array_values(array_filter($running, $isOwn));
    foreach ($days as $date => $day) {
        array_push($own, ...array_filter($day['items'], $isOwn));
        $days[$date]['items'] = array_values(array_filter($day['items'], static fn (array $item): bool => !$isOwn($item)));
        if ($days[$date]['items'] === [] && $day['left'] === 0) {
            unset($days[$date]);
        }
    }
    $running = array_values(array_filter($running, static fn (array $item): bool => !$isOwn($item)));
    if ($own === []) {
        return [null, $days, $running];
    }
    [$first, $rest] = bb_first(bb_by_day(bb_once_per_series($own, $today), $today), BB_ROWS_OPEN);
    $here = bb_ucfirst($place['in']) . ' zelf';
    $block = [
        'id' => 'zelf', 'jump' => null, 'type' => 'agenda', 'heading' => $here, 'intro' => null,
        'groups' => [bb_mixed_group($first, $rest, 'Nog %d ' . lcfirst($here), $place, $today)],
    ];
    return [$block, $days, $running];
}

/**
 * Vanaf drie dingen, of bij een vuurwerkshow, ook een blok voor het feest dat eraan komt: "Oud en nieuw in Tilburg". Op 31
 * december staat dat anders tussen twintig vaste inloopuren. Weer een doorsnede, zonder wat vol is, en met wat er met een
 * vergunning is aangekondigd. Op de laatste dag, en de avond ervoor, is het gewoon wat er vandaag en morgen is.
 *
 * Wat volgens het nieuws misschien niet doorgaat, blijft hier wel staan: naar dit vuurwerk zoekt iemand, en dan is de kop
 * erbij het antwoord.
 */
function bb_feast_block(array $days, array $running, array $events, array $place, string $today, bool $evening): ?array
{
    $all = array_merge($running, ...array_values(array_column($days, 'items')));
    foreach (bb_feasts((int) substr($today, 0, 4)) as [$name, $said, $from, $to, $words, $eveningFrom]) {
        // Een kerstmarkt tot 30 december hoort erbij, een expositie over nieuwjaarskoeken tot eind januari niet.
        $until = bb_add_days($to, 14);
        $ofFeast = static fn (array $item): bool => $item['day'] <= $to
            && ($item['lastDay'] ?? $item['day']) >= $from
            && ($item['lastDay'] ?? $item['day']) <= $until
            && !in_array('uitverkocht', $item['labels'] ?? [], true)
            && (preg_match('/' . $words . '/iu', $item['title']) === 1
                || ($eveningFrom !== null && $item['day'] === $from && $item['time'] !== null && $item['time'] >= $eveningFrom));
        $permits = array_filter($events, $ofFeast);
        // Een vergunning staat niet onder "Vanavond". Zijn die er, dan blijft het blok er de laatste avond nog.
        if (bb_add_days($today, $evening && $permits === [] ? 1 : 0) >= $to) {
            continue;
        }
        $items = [...bb_once_per_series(array_filter($all, $ofFeast), $today), ...array_map('bb_permit_item', array_values($permits))];
        // Zelf vuurwerk afsteken mag niet meer, dus mensen zoeken een show. Die staat altijd open, de rest vult aan.
        $isShow = static fn (array $item): bool => preg_match('/vuurwerk/iu', $item['title']) === 1;
        $shows = array_filter($items, $isShow);
        if (count($items) < 3 && $shows === []) {
            continue;
        }
        $others = array_filter($items, static fn (array $item): bool => !$isShow($item));
        [$first, $rest] = bb_spread($others, max(BB_ROWS_OPEN - count($shows), 2), $today);
        $first = bb_by_day([...$shows, ...$first], $today);
        return [
            'id' => 'feest', 'jump' => $name, 'type' => 'agenda', 'from' => $from,
            'now' => $eveningFrom !== null && $from === $today,
            'said' => $said . (array_filter($shows, 'bb_can_go') === [] ? '' : ' en waar er vuurwerk is'),
            'heading' => $name . ' ' . ($place['kind'] === 'wijk' ? 'in de buurt' : $place['in']), 'intro' => null,
            'groups' => [bb_mixed_group($first, $rest, 'Nog %d ' . $said, $place, $today)],
        ];
    }
    return null;
}

/** Vanaf drie dingen voor kinderen een eigen blok. Het is een doorsnede: de regels staan ook op hun eigen dag. */
function bb_children_block(array $days, array $running, array $place, string $today): ?array
{
    $items = bb_once_per_series(array_filter(array_merge($running, ...array_values(array_column($days, 'items'))), 'bb_for_children'), $today);
    if (count($items) < 3) {
        return null;
    }
    $holiday = null;
    foreach (BB_HOLIDAYS as [$name, $from, $to]) {
        // De laatste dag van een vakantie gaat het al over de week erna.
        if ($today >= $from && $today < $to) {
            $holiday = $name;
        }
    }
    [$first, $rest] = bb_spread($items, BB_ROWS_OPEN, $today);
    return [
        'id' => 'kinderen', 'jump' => $holiday ?? 'Met kinderen', 'type' => 'agenda',
        'heading' => $holiday === null ? 'Met kinderen' : $holiday . ' met kinderen', 'intro' => null,
        'groups' => [bb_mixed_group($first, $rest, 'Nog %d voor kinderen', $place, $today, 'Voor kinderen')],
    ];
}

/**
 * Vanaf drie gratis dingen ook daarvoor een blok, want daar zoeken mensen op. Weer een doorsnede. Is bijna alles
 * gratis, dan zegt het label in de regel genoeg.
 */
function bb_free_block(array $days, array $running, array $place, string $today): ?array
{
    $all = bb_once_per_series(array_merge($running, ...array_values(array_column($days, 'items'))), $today);
    $items = array_filter($all, static fn (array $item): bool => in_array('gratis', $item['labels'] ?? [], true) && bb_can_go($item));
    if (count($items) < 3 || count($items) * 3 > count($all) * 2) {
        return null;
    }
    [$first, $rest] = bb_spread($items, BB_ROWS_OPEN, $today);
    return [
        'id' => 'gratis', 'jump' => 'Gratis', 'type' => 'agenda',
        'heading' => 'Gratis ' . ($place['kind'] === 'wijk' ? 'in de buurt' : $place['in']), 'intro' => null,
        'groups' => [bb_mixed_group($first, $rest, 'Nog %d gratis', $place, $today, 'Gratis')],
    ];
}

function bb_elsewhere_block(array $items, array $place, string $today): ?array
{
    $parent = bb_parent($place);
    if ($items === [] || $parent === null) {
        return null;
    }
    [$first, $rest] = bb_first(bb_by_day(bb_once_per_series($items, $today), $today), BB_ROWS_RUNNING);
    return [
        'id' => 'verder-in', 'jump' => null, 'type' => 'agenda', 'heading' => 'Verder ' . $parent['in'], 'intro' => null,
        'groups' => [bb_mixed_group($first, $rest, 'Nog %d ' . $parent['in'], $place, $today)],
        'link' => ['path' => $parent['path'], 'label' => 'Alles ' . $parent['in']],
    ];
}

function bb_news_block(array $news, array $place, string $today): ?array
{
    if ($news === []) {
        return null;
    }
    $isWijk = $place['kind'] === 'wijk';
    $parent = bb_parent($place);
    $rows = array_map(static function (array $item) use ($place, $parent, $today): array {
        $url = bb_web_url($item['source']['url'] ?? null);
        $area = $item['area'] ?? null;
        if ($area === null && ($item['scope'] ?? null) === 'elsewhere') {
            $area = $parent['name'] ?? null;
        }
        return [
            'when' => null, 'time' => null, 'datetime' => $item['day'] ?? null,
            'title' => (string) $item['title'], 'lang' => null, 'url' => $url, 'labels' => [], 'due' => null,
            'meta' => array_values(array_filter([
                isset($item['day']) ? bb_ucfirst(bb_past_day($item['day'], $today)) : null,
                $area === $place['name'] ? null : $area,
            ])),
            'source' => (string) ($item['source']['name'] ?? '') ?: ($url === null ? null : bb_host($url)),
        ];
    }, $news);
    [$first, $rest] = bb_first($rows, BB_ROWS_OPEN);
    $own = array_filter($news, static fn (array $item): bool => ($item['scope'] ?? null) === 'own');
    $near = array_filter($news, static fn (array $item): bool => ($item['scope'] ?? null) === 'near');
    return [
        'id' => 'nieuws', 'jump' => 'Nieuws', 'type' => 'news',
        'heading' => $isWijk ? 'Nieuws uit de buurt' : 'Nieuws ' . bb_from($place),
        'intro' => $parent === null || $own !== [] ? null
            : bb_ucfirst(bb_from($place)) . ' zelf vonden we de laatste twee weken geen nieuws. ' . ($near !== [] ? 'Wel van dichtbij:' : 'Wel ' . bb_from($parent) . ':'),
        'rows' => $first,
        'more' => $rest === [] ? null : ['label' => 'Nog ' . count($rest) . ' nieuwsberichten', 'rows' => $rest],
    ];
}

function bb_street_block(?array $street, array $place, string $today): ?array
{
    if ($street === null) {
        return null;
    }
    $rows = array_map(static function (array $item) use ($place, $today): array {
        $url = bb_web_url($item['source']['url'] ?? null);
        $until = $item['respondUntil'] ?? null;
        return [
            'when' => null, 'time' => null, 'datetime' => $item['day'], 'title' => (string) $item['text'], 'lang' => null, 'url' => $url,
            'meta' => array_values(array_filter([bb_where($item['street'] ?? null, $item['area'] ?? null, $place), bb_ucfirst(bb_past_day($item['day'], $today))])),
            // Elke regel komt van overheid.nl; dat staat onder het blok, niet vijftien keer in de lijst.
            'source' => null, 'labels' => [],
            // Tegen een besluit maak je bezwaar, op een plan of ontwerp reageer je.
            'due' => $until === null || $until < $today ? null
                : (($item['status'] ?? null) === 'besluit' ? 'Bezwaar maken kan ' : 'Reageren kan ') . match (bb_days_between($today, $until)) {
                    0 => 'nog vandaag',
                    1 => 'tot en met morgen',
                    default => 'tot en met ' . bb_day_and_month($until),
                },
        ];
    }, $street['items'] ?? []);
    [$first, $rest] = bb_first($rows, BB_ROWS_OPEN);
    $left = (int) ($street['left'] ?? 0);

    $building = null;
    $works = (int) ($street['building']['count'] ?? 0);
    if ($works > 0) {
        $streets = $street['building']['streets'] ?? [];
        $streetCount = (int) ($street['building']['streetCount'] ?? 0);
        $building = [
            'label' => ($rows === [] ? '' : 'En ') . $works . ' keer bouwen of verbouwen' . match (true) {
                $streetCount === 0 => '',
                $streetCount === 1 && isset($streets[0]) => ': ' . $streets[0]['name'],
                $streetCount === 1 => ', in één straat',
                default => ', in ' . $streetCount . ' straten',
            },
            'streets' => $streetCount > 1 ? array_map(static fn (array $s): string => $s['name'] . ($s['count'] > 1 ? ' (' . $s['count'] . ')' : ''), $streets) : [],
        ];
    }
    return [
        'id' => 'straat', 'jump' => $rows === [] && $building === null ? null : 'In de straat', 'type' => 'street', 'heading' => 'In de straat',
        'intro' => $rows === [] && $building === null
            ? 'Rustig in de straat. De laatste 30 dagen vonden we niets dat hier iets verandert.'
            : 'Wat de gemeente van plan is of heeft besloten, in gewone woorden. Van de laatste 30 dagen.',
        'rows' => $first,
        'more' => $rest === [] ? null : ['label' => 'Nog ' . count($rest) . ' plannen en besluiten', 'rows' => $rest],
        'left' => $left,
        'building' => $building,
    ];
}

/** Wat er met een vergunning is aangekondigd en nog niet voorbij is, op dag en tijd. */
function bb_announced(array $events, string $today): array
{
    $events = array_values(array_filter($events, static fn (array $event): bool => ($event['lastDay'] ?? $event['day']) >= $today));
    usort($events, static fn (array $a, array $b): int => [$a['day'], $a['time'] ?? ''] <=> [$b['day'], $b['time'] ?? '']);
    return $events;
}

function bb_announced_row(array $event, array $place, string $today): array
{
    $last = $event['lastDay'] ?? null;
    $time = $event['time'] ?? null;
    $day = max($event['day'], $today);
    return [
        'when' => bb_ucfirst(match (true) {
            $last !== null && $last > $day => bb_days_words($day, $last, $today),
            $time !== null => bb_day_words($day, $today) . ', ' . $time,
            default => bb_day_words($day, $today),
        }),
        'time' => null, 'datetime' => $event['day'], 'title' => (string) $event['title'], 'lang' => null,
        'url' => bb_web_url($event['source']['url'] ?? null),
        'meta' => array_values(array_filter([bb_where($event['street'] ?? null, $event['area'] ?? null, $place)])),
        'source' => (string) ($event['source']['name'] ?? '') ?: null, 'due' => null,
        // Alleen zeggen dat het nog niet zeker is als we dat weten: null is 'de gemeente zegt het niet'.
        'labels' => in_array($event['status'] ?? null, ['aanvraag', 'ontwerp'], true) ? ['Aangevraagd, nog niet zeker'] : [],
        'news' => bb_headline($event, $today),
    ];
}

/** Een aangekondigd evenement in een lijst met activiteiten: de backend geeft er geen rank bij, dus het komt na wat een agenda zelf noemt. */
function bb_permit_item(array $event): array
{
    return ['permit' => true, 'rank' => PHP_INT_MAX, 'lastDay' => $event['lastDay'] ?? null, 'time' => $event['time'] ?? null] + $event;
}

/** Dezelfde regel als onder "Aangekondigd", met een tegel, en met erbij waar we het van weten: dat zegt daar de inleiding. */
function bb_permit_row(array $item, array $place, string $today): array
{
    $row = bb_announced_row($item, $place, $today);
    return ['kind' => null, 'labels' => ($item['status'] ?? null) === 'besluit' ? ['Vergunning gegeven'] : $row['labels']] + $row;
}

function bb_announced_block(array $events, array $place, string $today): ?array
{
    if ($events === []) {
        return null;
    }
    [$first, $rest] = bb_first(array_map(static fn (array $event): array => bb_announced_row($event, $place, $today), $events), BB_ROWS_OPEN);
    return [
        'id' => 'aangekondigd', 'jump' => 'Aangekondigd', 'type' => 'announced', 'heading' => 'Aangekondigd ' . $place['in'],
        'intro' => 'Hiervoor is een vergunning aangevraagd of gegeven. Kijk vooraf even of het doorgaat.',
        'rows' => $first,
        'more' => $rest === [] ? null : ['label' => 'Nog ' . count($rest) . ' aangekondigd', 'rows' => $rest],
    ];
}

/** Een plek waar we geen enkele agenda van kennen, zegt dat eerlijk en vraagt om een tip. */
function bb_quiet_block(array $place, bool $hasAnnounced): array
{
    return [
        'id' => 'geen-agenda', 'jump' => null, 'type' => 'tip',
        'heading' => 'We kennen nog geen agenda van ' . bb_spoken($place),
        'intro' => ($hasAnnounced ? 'We zien nu alleen wat er met een vergunning is aangekondigd. ' : '')
            . 'Ken jij de agenda van het dorpshuis, de kerk of een club? Geef een tip, dan kijken wij of hij erbij kan.',
    ];
}

/** Snelkoppelingen: alleen naar wat er staat, in de volgorde van de pagina. */
function bb_jumps(array $groups, array $place): array
{
    $jumps = [];
    foreach ($groups as $blocks) {
        foreach ($blocks as $block) {
            if (($block['jump'] ?? null) !== null) {
                $jumps[] = ['id' => $block['id'], 'label' => $block['jump']];
            }
        }
    }
    // Vijf passen er in twee rijen op een telefoon. Wat mensen het minst zoeken, valt eerst af.
    foreach (['aangekondigd', 'morgen', 'komt', 'andere-dagen'] as $id) {
        if (count($jumps) > 5) {
            $jumps = array_values(array_filter($jumps, static fn (array $jump): bool => $jump['id'] !== $id));
        }
    }
    if (bb_has_wijken($place)) {
        $jumps[] = ['id' => 'verder', 'label' => 'Je wijk'];
    }
    return $jumps;
}

/** De plaatsen en wijken in een gemeente. @return list<array{path: string, name: string}> */
function bb_within(array $place): array
{
    $within = [];
    foreach (bb_catalogue() as $path => $row) {
        if (str_starts_with($path, $place['path'] . '/')) {
            $within[] = ['path' => $path, 'name' => $row[1]];
        }
    }
    return $within;
}

/** Wijken hebben we van een paar grote steden; elders zijn het dorpen en steden in de gemeente. */
function bb_has_wijken(array $place): bool
{
    return isset(bb_wijken()[$place['path']]);
}

/** De steden met wijken en hun wijken, zoals de catalogus op naam. @return array<string, list<array{path: string, name: string}>> */
function bb_wijken(): array
{
    static $cities = null;
    if ($cities === null) {
        $cities = [];
        foreach (bb_catalogue() as $path => $row) {
            if ($row[0] === 'wijk') {
                $cities[strstr($path, '/', true)][] = ['path' => $path, 'name' => $row[1]];
            }
        }
    }
    return $cities;
}

/** Alleen plekken die in onze eigen lijst staan. @return list<array{path: string, name: string}> */
function bb_links(array $places): array
{
    $links = [];
    foreach ($places as $link) {
        $place = bb_place((string) ($link['path'] ?? ''));
        if ($place !== null) {
            $links[] = ['path' => $place['path'], 'name' => $place['name']];
        }
    }
    return $links;
}

/** "bijgewerkt om 14:05", en een waarschuwing als dat te lang geleden is. @return array{text: string, warning: ?string} */
function bb_updated(string $updatedAt, DateTimeImmutable $now): array
{
    $at = strtotime($updatedAt);
    if ($at === false) {
        return ['text' => '', 'warning' => null];
    }
    $moment = $now->setTimestamp($at);
    $time = $moment->format('H:i');
    $between = bb_days_between($now->format('Y-m-d'), $moment->format('Y-m-d'));
    if ($now->getTimestamp() - $at < 7200) {
        return ['text' => 'bijgewerkt om ' . $time, 'warning' => null];
    }
    $from = match ($between) {
        0 => 'van vandaag om ' . $time,
        -1 => 'van gisteren om ' . $time,
        default => 'van ' . bb_day_name($moment->format('Y-m-d'), $now->format('Y-m-d')),
    };
    return [
        'text' => $between === 0 ? 'bijgewerkt om ' . $time : '',
        'warning' => 'Deze lijst is ' . $from . '. Er kan iets veranderd zijn, dus kijk ook even bij de bron.',
    ];
}

/** Hoe lang een browser de pagina mag houden: vijf minuten, en nooit over 17:00 of middernacht heen. */
function bb_expires(string $validUntil, DateTimeImmutable $now): int
{
    $ends = [300, $now->modify('tomorrow')->getTimestamp() - $now->getTimestamp()];
    $evening = $now->setTime(BB_EVENING, 0)->getTimestamp() - $now->getTimestamp();
    if ($evening > 0) {
        $ends[] = $evening;
    }
    $valid = strtotime($validUntil);
    if ($valid !== false && $valid > $now->getTimestamp()) {
        $ends[] = $valid - $now->getTimestamp();
    }
    return max(1, min($ends));
}

// ---------------------------------------------------------------- titel en omschrijving

/**
 * Belooft alleen wat er staat: lang niet elke plek heeft nieuws, en niet elke gemeente zet haar plannen online.
 *
 * @param ?string $feast het feest waar de pagina een blok voor heeft: "met oud en nieuw"
 * @return array{title: string, description: string}
 */
function bb_place_meta(array $place, bool $index, ?string $feast = null, bool $hasNews = true, bool $hasPlans = true): array
{
    $name = $place['name'];
    $parent = bb_parent($place);
    if ($place['kind'] === 'wijk') {
        return [
            'title' => $name . ', ' . $parent['name'] . ': ' . bb_and(['agenda', $hasNews ? 'nieuws' : null, $hasPlans ? 'plannen' : null]) . ' voor de wijk',
            'description' => 'Wat er speelt ' . $place['in'] . ': ' . bb_and(['agenda', $hasNews ? 'nieuws uit de buurt' : null, $hasPlans ? 'plannen van de gemeente' : null])
                . '. Met de bron erbij, zonder account.',
        ];
    }
    $also = [$hasNews ? 'lokaal nieuws' : null, $hasPlans ? 'plannen van de gemeente' : null];
    $by = $hasPlans && $parent !== null ? ' ' . $parent['name'] : '';
    $agenda = 'Wat er te doen is ' . $place['in'] . ', per dag op een rij' . ($feast === null ? '' : ', ook ' . $feast) . '.';
    return [
        'title' => $index ? 'Wat te doen ' . $place['in'] . '? Agenda vandaag en dit weekend' : $name . ': ' . bb_and(['agenda', ...$also]),
        'description' => ($index ? $agenda . (bb_and($also) === '' ? '' : ' Plus ' . bb_and($also) . $by . '.')
            : 'Wat er speelt ' . $place['in'] . ': ' . bb_and(['de agenda per dag', ...$also]) . $by . '.')
            . ' Altijd met bron, zonder account.',
    ];
}

/** "agenda, nieuws en plannen". Wat null is telt niet mee. */
function bb_and(array $words): string
{
    $words = array_values(array_filter($words));
    $last = array_pop($words);
    return $words === [] ? (string) $last : implode(', ', $words) . ' en ' . $last;
}

// ---------------------------------------------------------------- een bestand voor je agenda

/** De regels van een agendabestand. Een regel is hooguit 75 bytes: wat langer is, gaat verder op de volgende, na een spatie. */
function bb_ics(array $lines): string
{
    $fold = static function (string $line): string {
        for ($out = ''; strlen($line) > 73; $line = substr($line, strlen($part))) {
            $part = mb_strcut($line, 0, 73);
            $out .= $part . "\r\n ";
        }
        return $out . $line . "\r\n";
    };
    return implode('', array_map($fold, $lines));
}
