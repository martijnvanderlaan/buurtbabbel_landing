<?php

declare(strict_types=1);

/*
 * Wat er de komende dagen te doen is in de gemeenten die open zijn voor zoekmachines, voor /activiteiten.
 *
 * De regels zijn dezelfde als op de buurtpagina's, uit dezelfde bewaarde kopieën. Alleen activiteiten: plannen en
 * besluiten van de gemeente horen alleen op de buurtpagina zelf, met data-nosnippet.
 */

require_once __DIR__ . '/kort.php';

/** Hoeveel plaatsen één bezoek bijwerkt. Als er nog geen kopie is, wacht de bezoeker erop: dan zijn het er hooguit drie. */
const BB_TOWNS_FIRST = 3;
const BB_TOWNS_AFTER = 6;

/** Waar je op /activiteiten uit kiest: naam, en wat je er zoal onder vindt. Dezelfde volgorde als de foto's op die pagina. Gratis is geen soort maar een label, en kan dus van alles zijn. */
const BB_KINDS = [
    'muziek' => ['Muziek', 'Concerten, koren en optredens in het café'],
    'kinderen' => ['Voor kinderen', 'Knutselen, voorlezen en jeugdtheater'],
    'markt' => ['Markten', 'Weekmarkt, rommelmarkt en kledingruil'],
    'etendrinken' => ['Eten en drinken', 'Buurtmaaltijd, proeverij en pubquiz'],
    'cultuur' => ['Theater, film en museum', 'Voorstellingen, films en lezingen'],
    'sport' => ['Sport en bewegen', 'Wandelgroep, yoga en toernooien'],
    'buiten' => ['Buiten', 'Natuurwandeling, stadswandeling en moestuin'],
    'gratis' => ['Gratis', 'Buurtkoffie, workshops en jamsessies'],
];

/** De gemeenten die open zijn voor zoekmachines, die met de meeste activiteiten eerst. @return list<array<string, mixed>> */
function bb_open_towns(): array
{
    $rows = array_filter((bb_kept_copy('') ?? bb_fetch_places())['doc']['places'] ?? [], static fn (array $row): bool => ($row['index'] ?? false) === true
        && (bb_place((string) ($row['path'] ?? ''))['kind'] ?? null) === 'gemeente');
    usort($rows, static fn (array $a, array $b): int => ($b['activities'] ?? 0) <=> ($a['activities'] ?? 0));
    return array_map(static fn (array $row): array => bb_place($row['path']), $rows);
}

/**
 * Over welke dagen het gaat. Door de week is dat het weekend dat komt, in het weekend wat er nog van over is, en vanaf
 * zondagavond de week erna.
 *
 * @return array{0: string, 1: string, 2: string} de kop, de eerste dag en de laatste dag
 */
function bb_weekend(DateTimeImmutable $now): array
{
    $today = $now->format('Y-m-d');
    $weekday = (int) $now->format('N');
    return match (true) {
        $weekday === 7 && (int) $now->format('G') >= BB_EVENING => ['Deze week te doen', bb_add_days($today, 1), bb_add_days($today, 7)],
        $weekday === 7 => ['Vandaag te doen', $today, $today],
        $weekday >= 5 => ['Dit weekend te doen', $today, bb_add_days($today, 7 - $weekday)],
        default => ['Dit weekend te doen', bb_add_days($today, 6 - $weekday), bb_add_days($today, 7 - $weekday)],
    };
}

/**
 * Het beste tussen twee dagen, op tijd. Van elke soort hooguit één zolang er andere soorten zijn: zo zie je dat er van
 * alles is, en niet twee films.
 *
 * @return list<array<string, mixed>>
 */
function bb_best(array $doc, DateTimeImmutable $now, string $from, string $to, int $max): array
{
    $items = [];
    foreach ($doc['days'] ?? [] as $day) {
        foreach ($day['date'] >= $from && $day['date'] <= $to ? $day['items'] ?? [] : [] as $item) {
            if ($item['time'] !== null && strtotime((string) $item['goneAt']) > $now->getTimestamp() && !in_array('uitverkocht', $item['labels'] ?? [], true)) {
                $items[] = $item;
            }
        }
    }
    usort($items, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
    $chosen = [];
    $kinds = [];
    foreach ([1, $max] as $each) {
        foreach ($items as $item) {
            $key = mb_strtolower((string) $item['title']);
            $kind = $item['type'] ?? '';
            if (count($chosen) < $max && !isset($chosen[$key]) && ($kinds[$kind] ?? 0) < $each) {
                $chosen[$key] = $item;
                $kinds[$kind] = ($kinds[$kind] ?? 0) + 1;
            }
        }
    }
    usort($chosen, 'bb_by_time');
    return array_values($chosen);
}

/**
 * Per plaats het beste van dit weekend, uit de bewaarde kopieën. Een plaats zonder iets te doen staat er niet bij.
 *
 * @return list<array{place: array<string, mixed>, items: list<array{when: string, title: string}>}>
 */
function bb_weekend_towns(array $towns, DateTimeImmutable $now, string $from, string $to, int $max = 2): array
{
    $today = $now->format('Y-m-d');
    $asked = 0;
    $rows = [];
    foreach ($towns as $place) {
        $doc = bb_kept_copy($place['path'])['doc'] ?? ($asked++ < BB_TOWNS_FIRST ? bb_fetch_place($place['path'])['doc'] : null);
        $items = bb_best($doc ?? [], $now, $from, $to, $max);
        if ($items !== []) {
            $rows[] = ['place' => $place, 'items' => array_map(static fn (array $item): array => [
                'when' => bb_ucfirst(bb_days_between($today, $item['day']) < 2 ? bb_day_words($item['day'], $today) : BB_DAYS[(int) bb_day($item['day'])->format('w')]) . ' ' . $item['time'],
                'title' => (string) $item['title'],
            ], $items)];
        }
    }
    return $rows;
}

/**
 * Werkt de oudste kopieën bij nadat de pagina al bij de bezoeker is. De volgende ziet het nieuwe, en niemand wacht.
 */
function bb_refresh_after(array $towns, DateTimeImmutable $now): void
{
    $ages = [];
    foreach (['', ...array_column($towns, 'path')] as $path) {
        $copy = bb_kept_copy($path);
        if ($copy === null || !bb_is_fresh($copy)) {
            $ages[$path] = $copy['at'] ?? 0;
        }
    }
    if ($ages === []) {
        return;
    }
    asort($ages);
    ignore_user_abort(true);
    foreach (['fastcgi_finish_request', 'litespeed_finish_request'] as $finish) {
        if (function_exists($finish)) {
            $finish();
        }
    }
    foreach (array_slice(array_keys($ages), 0, BB_TOWNS_AFTER) as $path) {
        $path === '' ? bb_fetch_places() : bb_fetch_place((string) $path);
    }
}
