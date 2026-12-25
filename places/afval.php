<?php

declare(strict_types=1);

/*
 * Ophaaldagen van afval: wanneer een soort aan de beurt is, de maanden op /afvalkalender en het bestand voor je agenda
 * (afvalkalender-ics.php).
 *
 * Een ritme staat in één woord. Dat woord staat in het adres van de pagina en in dat van het agendabestand, en
 * assets/afvalkalender/afvalkalender.js leest het op dezelfde manier:
 *
 *     wo                elke woensdag
 *     ma-do             elke maandag en donderdag
 *     di.2.20261229     om de week op dinsdag, met 29 december 2026 als een van de keren (ook 3 en 4 weken)
 *     do.m1             elke eerste donderdag van de maand (m5 is de laatste)
 */

require_once __DIR__ . '/page.php';

/** De soorten: naam, wat erin gaat, icoon (tools/stijl/iconen) en kleur (--kind-…): die van de container in de meeste gemeenten. */
const BB_WASTE = [
    'gft' => ['Gft', 'Groente-, fruit- en tuinafval', 'leaf', 'green'],
    'papier' => ['Papier', 'Papier en karton', 'newspaper', 'sky'],
    'plastic' => ['Plastic', 'Plastic, blik en pakken', 'milk', 'orange'],
    'restafval' => ['Restafval', 'Wat overblijft', 'trash-2', 'slate'],
];
const BB_WASTE_DAYS = ['ma' => 1, 'di' => 2, 'wo' => 3, 'do' => 4, 'vr' => 5, 'za' => 6];

/** Leest een ritme. @return array{days: list<int>, every: int, nth: int, from: string}|null */
function bb_waste_rule(string $code): ?array
{
    if (!preg_match('/^((?:ma|di|wo|do|vr|za)(?:-(?:ma|di|wo|do|vr|za)){0,5})(?:\.(?:([234])\.(\d{4})(\d\d)(\d\d)|m([1-5])))?$/D', $code, $m)) {
        return null;
    }
    $days = array_values(array_unique(array_map(static fn (string $day): int => BB_WASTE_DAYS[$day], explode('-', $m[1]))));
    if (!isset($m[2])) {
        return ['days' => $days, 'every' => 1, 'nth' => 0, 'from' => ''];
    }
    if (isset($m[6])) {
        return ['days' => [$days[0]], 'every' => 0, 'nth' => (int) $m[6], 'from' => ''];
    }
    // Een datum die niet bestaat, of die op een andere dag valt dan het ritme, zou elke keer verkeerd uitkomen.
    $from = "{$m[3]}-{$m[4]}-{$m[5]}";
    return checkdate((int) $m[4], (int) $m[5], (int) $m[3]) && (int) bb_day($from)->format('N') === $days[0]
        ? ['days' => [$days[0]], 'every' => (int) $m[2], 'nth' => 0, 'from' => $from] : null;
}

/** Of een soort met dit ritme op [$date] wordt opgehaald. */
function bb_waste_on(array $rule, string $date): bool
{
    $day = bb_day($date);
    if (!in_array((int) $day->format('N'), $rule['days'], true)) {
        return false;
    }
    if ($rule['nth'] === 5) {
        return $day->modify('+7 days')->format('m') !== $day->format('m');
    }
    if ($rule['nth'] > 0) {
        return intdiv((int) $day->format('j') - 1, 7) + 1 === $rule['nth'];
    }
    return $rule['every'] === 1 || bb_days_between($rule['from'], $date) % (7 * $rule['every']) === 0;
}

/** De feestdag waarop de ophaaldienst meestal niet rijdt, of null. */
function bb_waste_feast(string $date): ?string
{
    [$name, $closed] = bb_special_day($date);
    return $closed ? $name : null;
}

/** Tot en met welke dag de kalender loopt. Gemeenten maken hun rooster per jaar: vanaf november hoort het volgende jaar erbij. */
function bb_waste_until(string $today): string
{
    return ((int) substr($today, 0, 4) + ((int) substr($today, 5, 2) >= 11 ? 1 : 0)) . '-12-31';
}

/** Een jaar met 53 weken: dan volgen op nieuwjaar twee oneven weken op elkaar. Tot in februari is dat van belang. */
function bb_waste_week53(string $today): ?int
{
    $year = (int) substr($today, 0, 4) - ((int) substr($today, 5, 2) <= 2 ? 1 : 0);
    return bb_day("{$year}-12-28")->format('W') === '53' ? $year : null;
}

/** Het bakje van een soort. */
function bb_bin_html(string $kind, string $class = '', bool $named = false): string
{
    [$name, , $icon] = BB_WASTE[$kind];
    return '<svg class="bin bin-' . $kind . ($class === '' ? '' : ' ' . $class) . '" ' . ($named ? 'role="img" aria-label="' . bb_h($name) . '"' : 'aria-hidden="true"') . '><use href="#i-' . $icon . '"/></svg>';
}

/** Een maand als tabel, met in elke dag wat er wordt opgehaald. @param array<string, array<string, mixed>> $rules soort => ritme */
function bb_month_html(string $month, array $rules, string $today, bool $shown): void
{
    $first = "{$month}-01";
    $before = substr($month, 0, 4) < substr(bb_waste_until($today), 0, 4); // op papier staat alleen het jaar zelf
    $day = bb_add_days($first, 1 - (int) bb_day($first)->format('N'));
    ?>
          <table class="month<?= $before ? ' is-before' : '' ?>" data-month="<?= $month ?>"<?= $shown ? '' : ' hidden' ?>>
            <caption><?= BB_MONTHS[(int) substr($month, 5)] . ' ' . substr($month, 0, 4) ?></caption>
            <thead><tr><?php for ($i = 1; $i <= 7; $i++): ?><th scope="col" abbr="<?= BB_DAYS[$i % 7] ?>"><?= substr(BB_DAYS[$i % 7], 0, 2) ?></th><?php endfor ?></tr></thead>
            <tbody>
<?php
    while (substr($day, 0, 7) <= $month) {
        echo '              <tr>';
        for ($i = 0; $i < 7; $i++, $day = bb_add_days($day, 1)) {
            if (substr($day, 0, 7) !== $month) {
                echo '<td></td>';
                continue;
            }
            $feast = bb_waste_feast($day);
            $bins = $day < $today ? '' : implode('', array_map(static fn (string $kind): string => bb_waste_on($rules[$kind], $day) ? bb_bin_html($kind, '', true) : '', array_keys($rules)));
            echo '<td data-day="' . $day . '"' . ($feast ? ' data-feast="' . bb_h($feast) . '"' : '') . '><time datetime="' . $day . '">' . (int) substr($day, 8) . '</time><span class="bins">' . $bins . '</span></td>';
        }
        echo "</tr>\n";
    }
    ?>
            </tbody>
          </table>
<?php
}

// ---------------------------------------------------------------- het bestand voor je agenda

/**
 * De herinneringen als agendabestand: per soort één afspraak die zich herhaalt, de avond ervoor om 19:00 of de ochtend
 * zelf om 7:00. Valt een keer op een feestdag, dan staat er een week eerder een afspraak om dat na te kijken.
 *
 * @param array<string, array<string, mixed>> $rules soort => ritme
 */
function bb_waste_ics(array $rules, bool $evening, DateTimeImmutable $now): string
{
    $today = $now->format('Y-m-d');
    $until = bb_waste_until($today);
    $lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BuurtBabbel//Afvalkalender//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Afvalkalender', 'X-WR-TIMEZONE:Europe/Amsterdam',
        'BEGIN:VTIMEZONE', 'TZID:Europe/Amsterdam',
        'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
        'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
        'END:VTIMEZONE'];
    // Wanneer de herinnering is voor een keer dat er wordt opgehaald.
    $moment = static fn (string $date): DateTimeImmutable => $evening ? bb_day($date)->modify('-1 day')->setTime(19, 0) : bb_day($date)->setTime(7, 0);
    $event = static function (string $id, DateTimeImmutable $at, string $title, string $text, string $repeat = '') use (&$lines, $now): void {
        array_push($lines, 'BEGIN:VEVENT', "UID:{$id}@buurtbabbel.app", 'DTSTAMP:' . $now->setTimezone(new DateTimeZone('UTC'))->format('Ymd\THis\Z'),
            'DTSTART;TZID=Europe/Amsterdam:' . $at->format('Ymd\THis'), 'DTEND;TZID=Europe/Amsterdam:' . $at->modify('+15 minutes')->format('Ymd\THis'));
        if ($repeat !== '') {
            array_push($lines, ...explode("\n", $repeat));
        }
        array_push($lines, "SUMMARY:{$title}", "DESCRIPTION:{$text}", 'URL:https://buurtbabbel.app/afvalkalender', 'TRANSP:TRANSPARENT',
            'BEGIN:VALARM', 'ACTION:DISPLAY', "DESCRIPTION:{$title}", 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
    };
    foreach ($rules as $kind => $rule) {
        $name = BB_WASTE[$kind][0];
        $title = $name . ' aan de straat';
        $text = 'Vanaf hoe laat het buiten mag staan\, verschilt per gemeente.';
        $dates = [];
        for ($date = $today; $date <= $until; $date = bb_add_days($date, 1)) {
            if (bb_waste_on($rule, $date) && $moment($date) > $now) {
                $dates[] = $date;
            }
        }
        [$feasts, $usual] = [array_filter($dates, 'bb_waste_feast'), array_values(array_filter($dates, static fn (string $date): bool => bb_waste_feast($date) === null))];
        if ($rule['nth'] > 0) {
            // De avond voor "de eerste donderdag" is niet altijd de eerste woensdag: zo'n ritme staat er per keer in.
            foreach ($usual as $date) {
                $event("{$kind}-{$date}", $moment($date), $title, $text);
            }
        } elseif ($usual !== []) {
            // De reeks begint bij de eerste keer die gewoon doorgaat, en slaat de feestdagen daarna over.
            $names = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
            $days = array_map(static fn (int $day): string => $names[$evening ? $day - 1 : $day], $rule['days']);
            $repeat = 'RRULE:FREQ=WEEKLY' . ($rule['every'] > 1 ? ";INTERVAL={$rule['every']}" : '') . ';BYDAY=' . implode(',', $days)
                . ';UNTIL=' . $moment(end($usual))->setTimezone(new DateTimeZone('UTC'))->format('Ymd\THis\Z');
            foreach ($feasts as $date) {
                if ($date > $usual[0] && $date < end($usual)) {
                    $repeat .= "\nEXDATE;TZID=Europe/Amsterdam:" . $moment($date)->format('Ymd\THis');
                }
            }
            $event("{$kind}-{$usual[0]}", $moment($usual[0]), $title, $text, $repeat);
        }
        foreach ($feasts as $date) {
            $week = bb_day($date)->modify('-7 days')->setTime(19, 0);
            $event("{$kind}-{$date}", $week > $now ? $week : $moment($date), 'Kijk na wanneer je ' . mb_strtolower($name) . ' wordt opgehaald',
                bb_ucfirst(bb_day_name($date, $date)) . ' is ' . bb_waste_feast($date) . '. Vaak wordt het dan op een andere dag opgehaald. Kijk op de site van je gemeente.');
        }
    }
    $lines[] = 'END:VCALENDAR';
    // Een regel is hooguit 75 bytes. Wat langer is, gaat verder op de volgende, na een spatie.
    $fold = static function (string $line): string {
        for ($out = ''; strlen($line) > 73; $line = substr($line, strlen($part))) {
            $part = mb_strcut($line, 0, 73);
            $out .= $part . "\r\n ";
        }
        return $out . $line . "\r\n";
    };
    return implode('', array_map($fold, $lines));
}
