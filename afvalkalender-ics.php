<?php

declare(strict_types=1);

/*
 * /afvalkalender.ics?gft=wo&papier=do.4.20270107&op=avond: je ophaaldagen als agendabestand (places/afval.php). Er wordt
 * niets bewaard: alles wat erin staat, staat in het adres.
 */

require __DIR__ . '/places/afval.php';

$rules = [];
foreach (array_keys(BB_WASTE) as $kind) {
    $rule = is_string($_GET[$kind] ?? null) ? bb_waste_rule($_GET[$kind]) : null;
    if ($rule !== null) {
        $rules[$kind] = $rule;
    }
}
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
if ($rules === []) {
    header('Location: /afvalkalender', true, 302);
    exit;
}
header('Content-Type: text/calendar; charset=utf-8');
// "inline": een iPhone vraagt dan meteen in welke agenda het moet. Een computer kan het niet laten zien en bewaart het.
header('Content-Disposition: inline; filename="afvalkalender.ics"');
echo bb_waste_ics($rules, ($_GET['op'] ?? '') !== 'ochtend', bb_now());
