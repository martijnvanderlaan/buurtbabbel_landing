<?php

declare(strict_types=1);

/*
 * Welke sites we lezen, voor /over: per gemeente die open is voor zoekmachines de sites waar nu iets van op de buurtpagina staat, en
 * vier activiteiten van vier sites. Alles uit dezelfde bewaarde kopieën als de buurtpagina's; niemand wacht op de backend.
 */

require_once __DIR__ . '/weekend.php';

/** Zoveel namen passen er in één oogopslag. De rest is een getal. */
const BB_SITES_SHOWN = 14;
const BB_SIDES = 4;

/** De sites waar nu iets van op de pagina van een plek staat, die met het meeste eerst. @return list<string> */
function bb_sites(array $doc): array
{
    $count = [];
    $shown = array_intersect_key($doc, array_flip(['days', 'running', 'news', 'announced', 'street']));
    array_walk_recursive($shown, static function (mixed $value, int|string $key) use (&$count): void {
        if ($key === 'url' && bb_web_url($value) !== null) {
            $site = preg_replace('/^(zoek|m)\./', '', bb_host($value));
            $count[$site] = ($count[$site] ?? 0) + 1;
        }
    });
    arsort($count);
    return array_map('strval', array_keys($count));
}

/**
 * Per plaats de bekendste sites en hoeveel er nog meer zijn. Een plaats zonder bewaarde kopie staat er niet bij.
 *
 * @return list<array{place: array<string, mixed>, names: list<string>, more: int}>
 */
function bb_sites_per_town(array $towns): array
{
    $rows = [];
    foreach ($towns as $place) {
        $sites = bb_sites(bb_kept_copy($place['path'])['doc'] ?? []);
        if (count($sites) >= BB_SIDES) {
            $rows[] = ['place' => $place, 'names' => array_slice($sites, 0, BB_SITES_SHOWN), 'more' => max(0, count($sites) - BB_SITES_SHOWN)];
        }
    }
    return $rows;
}

/**
 * Vier activiteiten op één dag, van vier verschillende sites en het liefst van vier soorten. Gezocht in de plaats met de meeste
 * activiteiten, op de eerste dag waarop dat lukt. Null als er nergens vier zijn.
 *
 * @return ?array{place: array<string, mixed>, day: string, items: list<array<string, mixed>>}
 */
function bb_side_by_side(array $towns, DateTimeImmutable $now): ?array
{
    foreach ([true, false] as $otherKinds) {
        foreach ($towns as $place) {
            foreach (bb_kept_copy($place['path'])['doc']['days'] ?? [] as $day) {
                $items = bb_from_different_sites($day['items'] ?? [], $now, $otherKinds);
                if (count($items) === BB_SIDES) {
                    return ['place' => $place, 'day' => (string) $day['date'], 'items' => $items];
                }
            }
        }
    }
    return null;
}

/** Het beste van één dag, van elke site hooguit één, op tijd. Met [$otherKinds] ook van elke soort hooguit één. */
function bb_from_different_sites(array $items, DateTimeImmutable $now, bool $otherKinds): array
{
    usort($items, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
    $chosen = [];
    foreach ($items as $item) {
        $site = bb_host((string) bb_web_url($item['source']['url'] ?? null));
        $kind = $item['type'] ?? '';
        if (count($chosen) < BB_SIDES && $site !== '' && !isset($chosen[$site]) && $item['time'] !== null
            && strtotime((string) $item['goneAt']) > $now->getTimestamp()
            && !in_array('uitverkocht', $item['labels'] ?? [], true)
            && in_array($item['lang'] ?? null, [null, 'nl'], true)
            && mb_strlen((string) $item['title']) <= 40 && strlen($site) <= 22
            && !($otherKinds && ($kind === '' || in_array($kind, array_column($chosen, 'type'), true)))) {
            $chosen[$site] = $item;
        }
    }
    usort($chosen, 'bb_by_time');
    return $chosen;
}
