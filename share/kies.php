<?php

declare(strict_types=1);

/*
 * Drie uitjes om uit te kiezen (/k/<code>.<code>.<code>): welke codes er in de link staan, en de woorden per uitje.
 * De pagina zelf is kies.php in de hoofdmap.
 */

require_once __DIR__ . '/lib.php';

const BB_CHOICE_MAX = 3;

/**
 * De codes in de volgorde van het bericht. Klopt er een niet, dan houdt hij zijn nummer: dat staat al in de chat.
 *
 * @return array<int, string> nummer => code, of '' als de code niet klopt
 */
function bb_choice_codes(string $path): array
{
    if (preg_match('#^/k/([^/]+)/?$#', $path, $found) !== 1) {
        return [];
    }
    $codes = array_slice(explode('.', $found[1]), 0, BB_CHOICE_MAX);
    return array_combine(range(1, count($codes)), array_map(static fn (string $code): string => bb_valid_code($code) ? $code : '', $codes));
}

/**
 * Wanneer het is, zoals in het bericht: "za 2 jan 17:00", of "nog t/m zo 3 jan" voor wat al dagen loopt. Het jaar staat er
 * alleen bij als het nog lang duurt.
 */
function bb_choice_when(array $item, DateTimeImmutable $now): string
{
    $when = trim((string) ($item['when'] ?? ''));
    $start = strtotime((string) ($item['startsAt'] ?? ''));
    if ($start !== false && $start - $now->getTimestamp() < 180 * 86400) {
        $when = preg_replace('/(?<=[a-z]{3}) \d{4}\b/', '', $when) ?? $when;
    }
    if ($start !== false && $start < $now->setTime(0, 0)->getTimestamp() && ($item['status'] ?? '') !== 'past') {
        $when = preg_replace('/^.+ (?=t\/m )/', 'nog ', $when) ?? $when;
    }
    return str_replace(' · ', ' ', $when);
}

/** Wat "Deze" klaarzet om terug te sturen: "Ik kies 2: Glinstertocht, za 2 jan 17:00". */
function bb_choice_answer(int $number, array $item, DateTimeImmutable $now): string
{
    $when = bb_choice_when($item, $now);
    return "Ik kies {$number}: " . bb_shorten((string) $item['title'], 90) . ($when === '' ? '' : ", {$when}");
}
