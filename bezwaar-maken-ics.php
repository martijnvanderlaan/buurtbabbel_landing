<?php

declare(strict_types=1);

/*
 * /bezwaar-maken.ics?tot=2027-02-08&wat=besluit: de laatste dag om te reageren, voor in je agenda, met een week en een dag van
 * tevoren een herinnering. Er wordt niets bewaard: alles staat in het adres. De dag komt uit assets/site/termijn.js.
 */

require __DIR__ . '/places/page.php';

header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
$until = $_GET['tot'] ?? null;
if (!is_string($until) || !preg_match('/^(20\d\d)-(\d\d)-(\d\d)$/D', $until, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
    header('Location: /bezwaar-maken', true, 302);
    exit;
}
$draft = ($_GET['wat'] ?? '') === 'ontwerp';
$title = $draft ? 'Laatste dag om op het ontwerp te reageren' : 'Laatste dag om bezwaar te maken';
$ymd = static fn (string $date): string => str_replace('-', '', $date);
$alarm = static fn (string $before): array => ['BEGIN:VALARM', 'ACTION:DISPLAY', "DESCRIPTION:{$title}", "TRIGGER:{$before}", 'END:VALARM'];
header('Content-Type: text/calendar; charset=utf-8');
// "inline": een iPhone vraagt dan meteen in welke agenda het moet. Een computer kan het niet laten zien en bewaart het.
header('Content-Disposition: inline; filename="' . ($draft ? 'zienswijze' : 'bezwaar') . '.ics"');
echo bb_ics([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BuurtBabbel//Bezwaar maken//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:' . ($draft ? 'ontwerp' : 'besluit') . "-{$until}@buurtbabbel.app", 'DTSTAMP:' . gmdate('Ymd\THis\Z'),
    'DTSTART;VALUE=DATE:' . $ymd($until), 'DTEND;VALUE=DATE:' . $ymd(bb_add_days($until, 1)),
    "SUMMARY:{$title}",
    'DESCRIPTION:Verstuur je brief vandaag\, of breng hem zelf en vraag om een bewijs. In het bericht van de gemeente staat waar hij naartoe moet.',
    'URL:https://buurtbabbel.app/bezwaar-maken', 'TRANSP:TRANSPARENT',
    // Een week en een dag van tevoren, om 9:00.
    ...$alarm('-P6DT15H'), ...$alarm('-PT15H'),
    'END:VEVENT', 'END:VCALENDAR',
]);
