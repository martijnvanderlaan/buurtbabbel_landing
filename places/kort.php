<?php

declare(strict_types=1);

/*
 * Drie activiteiten van één plek, voor het zoekveld op de homepage en /activiteiten. De pagina zelf is kort.php in de hoofdmap.
 *
 * De regels zijn dezelfde als op de buurtpagina, uit dezelfde bewaarde kopie. Alleen activiteiten: plannen en
 * besluiten van de gemeente horen alleen op de buurtpagina zelf, met data-nosnippet.
 */

require_once __DIR__ . '/html.php';

const BB_SHORT_ROWS = 3;

/**
 * Van elke dag het beste, tot er genoeg zijn: zo zie je dat er vaker iets is, en niet drie keer vandaag. Wat op
 * meer dagen is, staat er één keer. Met een [$kind] uit BB_KINDS alleen dat, en dan twee weken vooruit.
 *
 * @return list<array<string, mixed>>
 */
function bb_short_rows(array $doc, array $place, DateTimeImmutable $now, ?string $kind = null): array
{
    $ahead = $kind === null ? 7 : 14;
    $today = $now->format('Y-m-d');
    $fits = static fn (array $item): bool => match ($kind) {
        null => true,
        'kinderen' => bb_for_children($item),
        'gratis' => in_array('gratis', $item['labels'] ?? [], true),
        default => ($item['type'] ?? null) === $kind,
    };
    $days = [];
    foreach ($doc['days'] as $day) {
        $items = array_filter($day['items'], static fn (array $item): bool => new DateTimeImmutable($item['goneAt']) > $now
            && $item['time'] !== null && $item['day'] >= $today && bb_days_between($today, $item['day']) < $ahead
            && $fits($item) && !in_array('uitverkocht', $item['labels'] ?? [], true));
        usort($items, static fn (array $a, array $b): int => $a['rank'] <=> $b['rank']);
        $days[] = $items;
    }
    $chosen = [];
    do {
        $before = count($chosen);
        foreach ($days as &$items) {
            while ($items !== [] && isset($chosen[mb_strtolower($items[0]['title'])])) {
                array_shift($items);
            }
            if ($items !== [] && count($chosen) < BB_SHORT_ROWS) {
                $chosen[mb_strtolower($items[0]['title'])] = array_shift($items);
            }
        }
        unset($items);
    } while (count($chosen) > $before && count($chosen) < BB_SHORT_ROWS);
    usort($chosen, 'bb_by_time');
    // Boven een lijst met alleen gratis dingen staat het al.
    $say = $kind === 'gratis' ? [] : ['Gratis'];
    return array_map(static function (array $item) use ($place, $today, $say): array {
        // Binnen een week is de dag genoeg: "Zondag, 14:00". Bij welke bron het vandaan komt, staat op de buurtpagina.
        $away = bb_days_between($today, $item['day']);
        $day = $away < 2 || $away > 6 ? bb_day_words($item['day'], $today) : BB_DAYS[(int) bb_day($item['day'])->format('w')];
        $row = bb_activity_row(['lastDay' => null] + $item, $place, $today, true);
        return ['when' => bb_ucfirst($day) . ', ' . $item['time'], 'labels' => array_intersect($row['labels'], $say), 'source' => null] + $row;
    }, $chosen);
}

/**
 * @param list<array<string, mixed>> $rows
 * @param string $block het blok op de buurtpagina waar "Alles" naartoe gaat. Is het er niet, dan begin je bovenaan.
 */
function bb_short_html(array $place, array $rows, string $what = 'Te doen', string $block = ''): void
{
    $link = '/' . bb_h($place['path'] . $block);
    ?>
<p class="bb-title"><strong class="bb-subheading"><?= bb_h($what . ' ' . $place['in']) ?></strong><a class="bb-more" href="<?= $link ?>" data-cta="buurt_alles">Alles<?= bb_icon('chevron-right') ?></a></p>
<?php if ($rows === []): ?>
<div class="bb-list"><p class="bb-item bb-item-plain"><?= $what === 'Te doen' ? 'Hier staat deze week niets op de agenda.' : 'Hiervan staat er de komende twee weken niets op de agenda.' ?> In de app zie je ook wat er iets verderop te doen is.</p></div>
<?php else: ?>
<ul class="bb-list">
<?php foreach ($rows as $row) {
    bb_row_html($row, 'home');
} ?>
</ul>
<?php endif;
}
