<?php

declare(strict_types=1);

/*
 * Buurtpagina's: van blokken (places/page.php) naar HTML.
 *
 * Alle tekst van buiten gaat door bb_h(). Een adres van buiten wordt alleen een
 * link als bb_web_url() het goedkeurt. De pagina werkt zonder JavaScript: alles
 * wat openklapt is <details>, en elke regel is een gewone link.
 */

require_once __DIR__ . '/page.php';

const BB_POSTHOG_KEY = 'phc_t4n24ihnpAisjjniwUQ6CgUPYaKo7XC8wq4tEny8yikF';
const BB_CONTACT = 'contact@buurtbabbel.app';
const BB_DRAWINGS = 'db50609ebd';   // versie van alle tekeningen samen; npm run build houdt hem bij

/**
 * Van de vorige pagina gaat het zacht over in deze. Dat staat ook in stijl.css, maar Chrome moet het weten voordat <body>
 * begint, en dat bestand is er dan vaak nog niet: dan springt de pagina. Een pagina met een script in <head> heeft dit niet
 * nodig, want een script wacht op de stijl die ervoor staat.
 */
const BB_SOFTLY = '@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}';

/** De tegel voor een activiteit: per soort dezelfde kleur en hetzelfde icoon als in de app (category_palette.dart). */
const BB_TILES = [
    'muziek' => ['violet', 'music'],
    'kinderen' => ['sun', 'baby'],
    'sport' => ['coral', 'trophy'],
    'cultuur' => ['sky', 'palette'],
    'markt' => ['orange', 'shopping-bag'],
    'etendrinken' => ['pink', 'utensils'],
    'buiten' => ['green', 'trees'],
    '' => ['teal', 'calendar-days'],
];

/** Het icoon bij een plan of besluit, naar de woorden van NoticeSentences in de backend. Wat het eerst past, geldt. */
const BB_NOTICES = [
    'tree-deciduous' => '/\b(boom|bomen)\b/u',
    'traffic-cone' => '/\b(straat|weg|parkeren|parkeerplaats\w*|voorrang|verkeer|voetgangers|fietsers|auto\'?s|laadpa\w+|gegraven|kabels)\b/u',
    'utensils' => '/\b(horecazaak|terras|coffeeshop|kraam|alcohol)\b/u',
    'hammer' => '/bouwplan|woning|appartement|kamers|studio|sloop|gesloopt|puin|batterij|zendmast|gebouw/u',
];

function bb_mailto(string $subject, string $body = ''): string
{
    return 'mailto:' . BB_CONTACT . '?subject=' . rawurlencode($subject) . ($body === '' ? '' : '&body=' . rawurlencode($body));
}

/** Een vast deel uit places/vast. */
function bb_vast(string $name): string
{
    return trim((string) file_get_contents(__DIR__ . "/vast/{$name}.html"));
}

/** Waaraan de browser ziet dat dit script of deze stijl van ons is, en in de pagina zelf mag staan. */
function bb_ours(string $text): string
{
    return " 'sha256-" . base64_encode(hash('sha256', $text, true)) . "'";
}

/** Koppen die elke pagina van dit deel van de site stuurt. [$inline] is het enige script dat in de pagina zelf mag staan, met <script> eromheen. */
function bb_places_headers(bool $index, int $seconds, bool $askLocation = false, string $inline = ''): void
{
    $script = $inline === '' ? '' : bb_ours(substr($inline, strlen('<script>'), -strlen('</script>')));
    $style = bb_ours(BB_SOFTLY);
    // Op een testserver praat het aanmeldblok van het weekoverzicht met de backend op deze computer.
    $api = BB_API . (PHP_SAPI === 'cli-server' ? ' http://127.0.0.1:5080' : '');
    header('Content-Type: text/html; charset=utf-8');
    header("Content-Security-Policy: default-src 'none'; script-src 'self'{$script}; style-src 'self'{$style}; img-src 'self' data: " . BB_API . "; media-src 'self'; font-src 'self'; connect-src 'self' https://eu.i.posthog.com "
        . $api . "; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=' . ($askLocation ? '(self)' : '()'));
    header('Speculation-Rules: "/assets/site/alvast.json?v=48496c6fc4"'); // zie AHEAD in tools/site/build.mjs
    header('Cache-Control: ' . ($seconds > 0 ? 'public, max-age=' . $seconds : 'no-store'));
    if (!$index) {
        header('X-Robots-Tag: noindex');
    }
}

/** De kaart die een chat bij de link van een plek laat zien. De backend tekent hem: de vraag, op de vorm van de plek. */
function bb_card_url(array $place): string
{
    return BB_API . '/public/places/' . $place['path'] . '/card.png';
}

/** @param array{title: string, description: string, canonical: ?string, index: bool, page: string, share?: string, card?: array, kit?: bool, mail?: bool, button?: string, data?: array<string, mixed>, crumbs?: list<array{name: string, path: ?string}>} $head */
function bb_head(array $head): void
{
    $canonical = $head['canonical'] === null ? null : BB_SITE . $head['canonical'];
    [$image, $imageAlt] = isset($head['card'])
        ? [bb_card_url($head['card']), bb_question($head['card']) . ' Agenda, nieuws en plannen uit de buurt']
        : [BB_SHARE_IMAGE, BB_SHARE_IMAGE_ALT];
    ?>
<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= bb_h($head['title']) ?></title>
<meta name="description" content="<?= bb_h($head['description']) ?>">
<meta name="robots" content="<?= $head['index'] ? 'index, follow, max-image-preview:large' : 'noindex, follow' ?>">
<meta name="theme-color" content="#F8F3EB" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15110E" media="(prefers-color-scheme: dark)">
<?php if ($canonical !== null): ?>
<link rel="canonical" href="<?= bb_h($canonical) ?>">
<meta property="og:url" content="<?= bb_h($canonical) ?>">
<?php endif; ?>
<link rel="icon" href="/assets/share/icon.svg?v=aa23aceadf" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/share/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BuurtBabbel">
<meta property="og:locale" content="nl_NL">
<meta property="og:title" content="<?= bb_h($head['share'] ?? $head['title']) ?>">
<meta property="og:description" content="<?= bb_h($head['description']) ?>">
<meta property="og:image" content="<?= bb_h($image) ?>">
<meta property="og:image:type" content="image/<?= $image === BB_SHARE_IMAGE ? 'jpeg' : 'png' ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="<?= bb_h($imageAlt) ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/Gabarito-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/Figtree-Regular.woff2" as="font" type="font/woff2" crossorigin>
<style><?= BB_SOFTLY ?></style>
<link rel="stylesheet" href="/assets/stijl/stijl.css?v=87400d0a00">
<link rel="stylesheet" href="/assets/places/places.css?v=8e409a3485">
<?php if ($head['kit'] ?? false): ?>
<link rel="stylesheet" href="/assets/places/kit.css?v=e16917bb10">
<?php endif; ?>
<script src="/assets/share/share.js?v=0933ff6daf" defer></script>
<script src="/assets/places/places.js?v=e50588192d" defer></script>
<?php if ($head['mail'] ?? false): ?>
<link rel="stylesheet" href="/assets/weekoverzicht/form.css?v=9cd43f9ba6">
<script type="module" src="/assets/weekoverzicht/signup.js?v=e9c2747fc2"></script>
<?php endif; ?>
<?php if (($head['crumbs'] ?? []) !== []): ?>
<script type="application/ld+json"><?= bb_breadcrumbs($head['crumbs']) ?></script>
<?php endif; ?>
</head>
<body class="bb" data-page="<?= bb_h($head['page']) ?>">
<?= bb_json_block(['page' => $head['page'], 'posthogKey' => BB_POSTHOG_KEY] + ($head['data'] ?? [])) ?>

<?php
    echo bb_header_html($head['button'] ?? '<a class="bb-button bb-button-small" href="/#download" data-cta="bar">Download</a>', $head['here'] ?? '/in-de-buurt');
}

function bb_breadcrumbs(array $crumbs): string
{
    $items = [];
    foreach ($crumbs as $i => $crumb) {
        $items[] = array_filter([
            '@type' => 'ListItem', 'position' => $i + 1, 'name' => $crumb['name'],
            'item' => $crumb['path'] === null ? null : BB_SITE . $crumb['path'],
        ], static fn (mixed $value): bool => $value !== null);
    }
    return (string) json_encode(
        ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $items],
        JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE,
    );
}

/** De weg terug: elke plek hierboven als link. */
function bb_crumbs_html(array $crumbs): string
{
    $links = array_map(static fn (array $crumb): string => '<a href="/' . bb_h(ltrim((string) $crumb['path'], '/')) . '">' . bb_h($crumb['name']) . '</a>', $crumbs);
    return '<nav class="crumbs" aria-label="Kruimelpad">' . implode(' <span aria-hidden="true">/</span> ', $links) . '</nav>';
}

/** Het adres van de tekening van een plek: de eigen vorm tussen die van de buren. */
function bb_drawing(string $path): string
{
    return '/assets/places/vorm/' . str_replace('/', '-', $path) . '.svg?v=' . BB_DRAWINGS;
}

// ---------------------------------------------------------------- een regel

/** Een regel die vanzelf afbreekt. Begint een deel vooraan een nieuwe regel, dan valt de punt ervoor weg (places.css). */
function bb_facts_html(array $row): string
{
    $facts = [];
    $when = $row['when'] ?? $row['time'] ?? null;
    if ($when !== null) {
        $facts[] = '<b>' . (($row['datetime'] ?? null) === null ? bb_h($when) : '<time datetime="' . bb_h($row['datetime']) . '">' . bb_h($when) . '</time>') . '</b>';
    }
    // Welk soort het is, laat de tegel zien; een schermlezer en een zoekmachine lezen het woord.
    $kind = array_key_exists('kind', $row) ? BB_TYPES[$row['kind'] ?? ''] ?? null : null;
    $said = null;
    foreach ($row['meta'] as $fact) {
        if ($fact === $kind) {
            $said = '<span class="bb-hidden">' . bb_h($fact) . '</span>';
        } else {
            $facts[] = bb_h($fact);
        }
    }
    foreach ($row['labels'] as $label) {
        $facts[] = $label === 'Uitverkocht' ? '<b>Uitverkocht</b>' : bb_h($label);
    }
    if ($row['source'] !== null) {
        $facts[] = bb_h($row['source']);
    }
    foreach ($facts as $i => $fact) {
        $facts[$i] = $i === 0 ? "<span>{$fact}</span>" : '<span><span class="dot" aria-hidden="true">·</span> ' . $fact . '</span>';
    }
    return implode(' ', array_filter([...$facts, $said]));
}

/** De titel is de link, en de hele regel is het raakvlak. */
function bb_row_title(array $row, string $block, string $class): string
{
    $lang = ($row['lang'] ?? null) === null ? '' : ' lang="' . bb_h($row['lang']) . '"';
    return $row['url'] === null
        ? "<span class=\"{$class}\"{$lang}>" . bb_h($row['title']) . '</span>'
        : '<a class="' . $class . '" href="' . bb_h($row['url']) . '" rel="noopener" data-row="' . bb_h($block) . "\"{$lang}>" . bb_h($row['title']) . '</a>';
}

/** Een activiteit heeft een tegel, een plan of besluit een lijnicoon, en nieuws alleen woorden. */
function bb_row_html(array $row, string $block): void
{
    $tile = array_key_exists('kind', $row) ? BB_TILES[$row['kind'] ?? ''] ?? BB_TILES[''] : null;
    $notice = $block === 'straat';
    $facts = bb_facts_html($row);
    ?>
          <li class="<?= $notice ? 'bb-line' : ($tile === null ? 'bb-item bb-item-plain' : 'bb-item') ?>">
<?php if ($tile !== null): ?>
            <span class="bb-thumb bb-kind-<?= $tile[0] ?>"><?= bb_icon($tile[1]) ?></span>
<?php elseif ($notice): ?>
            <?= bb_icon(bb_notice_icon((string) $row['title'])) . "\n" ?>
<?php endif; ?>
            <div class="<?= $notice ? 'bb-line-words' : 'bb-item-words' ?>">
              <?= bb_row_title($row, $block, $notice ? 'bb-line-label' : 'bb-item-title') . "\n" ?>
<?php if ($facts !== ''): ?>
              <p class="bb-meta facts"><?= $facts ?></p>
<?php endif; ?>
<?php if ($row['due'] !== null): ?>
              <p class="bb-meta due"><b><?= bb_h($row['due']) ?></b></p>
<?php endif; ?>
            </div>
          </li>
<?php
}

function bb_notice_icon(string $text): string
{
    foreach (BB_NOTICES as $icon => $words) {
        if (preg_match($words, mb_strtolower($text)) === 1) {
            return $icon;
        }
    }
    return 'landmark';
}

function bb_rows_html(array $rows, string $block): void
{
    if ($rows === []) {
        return;
    }
    echo "        <ul class=\"bb-list\">\n";
    foreach ($rows as $row) {
        bb_row_html($row, $block);
    }
    echo "        </ul>\n";
}

function bb_parts_html(array $parts, string $block): void
{
    foreach ($parts as $part) {
        if ($part['heading'] !== null) {
            echo '        <p class="untimed bb-meta">' . bb_h($part['heading']) . "</p>\n";
        }
        bb_rows_html($part['rows'], $block);
    }
}

function bb_fold(string $label, ?int $count, callable $body): void
{
    ?>
        <details class="fold">
          <summary><span><?= bb_h($label) ?><?php if ($count !== null): ?> <span class="fold-count">(<?= $count ?>)</span><?php endif; ?></span><?= bb_icon('chevron-down') ?></summary>
<?php $body(); ?>
        </details>
<?php
}

/** Wat bij elkaar hoort op één witte kaart: de regels, en daaronder wat openklapt. */
function bb_box(callable $body): void
{
    echo "        <div class=\"box\">\n";
    $body();
    echo "        </div>\n";
}

function bb_group_html(array $group, string $block, array $page, int $level = 3): void
{
    if ($group['heading'] !== null) {
        echo "        <h{$level} class=\"day\">" . bb_h($group['heading']) . "</h{$level}>\n";
    }
    if ($group['note'] !== null) {
        echo '        <p class="note-line bb-meta">' . bb_h($group['note']) . "</p>\n";
    }
    if ($group['parts'] !== [] || $group['more'] !== null) {
        bb_box(static function () use ($group, $block): void {
            bb_parts_html($group['parts'], $block);
            if ($group['more'] !== null) {
                bb_fold($group['more']['label'], null, static fn () => bb_parts_html($group['more']['parts'], $block));
            }
        });
    }
    if ($group['left'] > 0) {
        bb_left_html($group['left'], $page);
    }
}

/** In een grote stad past niet alles op één pagina. */
function bb_left_html(int $left, array $page, string $where = ''): void
{
    echo '        <p class="under bb-meta">En nog ' . $left . ' andere' . match (true) {
        $page['wijken'] => '. <a class="bb-link" href="#verder">Kies je wijk</a> om te zien wat dichtbij is.',
        default => ($where === '' ? '. Zoveel past er niet op één pagina.' : $where),
    } . "</p>\n";
}

// ---------------------------------------------------------------- een blok

function bb_block_html(array $block, array $page): void
{
    $id = $block['id'];
    $plate = $block['type'] === 'follow';
    ?>
    <section class="block block-<?= bb_h($block['type']) ?><?= $plate ? ' bb-plate' : '' ?>" aria-labelledby="<?= bb_h($id) ?>"<?= $block['type'] === 'street' ? ' data-nosnippet' : '' ?>>
      <h2 id="<?= bb_h($id) ?>" tabindex="-1"><?= bb_h($block['heading']) ?></h2>
<?php if (($block['intro'] ?? null) !== null): ?>
      <p class="intro"><?= bb_h($block['intro']) ?></p>
<?php endif; ?>
<?php
    switch ($block['type']) {
        case 'agenda':
            foreach ($block['groups'] as $group) {
                bb_group_html($group, $id, $page);
            }
            if (isset($block['link'])) {
                echo '        <p><a class="bb-more" href="/' . bb_h($block['link']['path']) . '">' . bb_h($block['link']['label']) . bb_icon('chevron-right') . "</a></p>\n";
            }
            break;
        case 'folds':
            bb_box(static function () use ($block, $id, $page): void {
                foreach ($block['folds'] as $fold) {
                    bb_fold($fold['label'], $fold['count'], static function () use ($fold, $id, $page): void {
                        foreach ($fold['groups'] as $group) {
                            bb_group_html($group, $id, $page);
                        }
                    });
                }
            });
            break;
        case 'news':
        case 'announced':
            bb_box(static function () use ($block, $id): void {
                bb_rows_html($block['rows'], $id);
                if ($block['more'] !== null) {
                    bb_fold($block['more']['label'], null, static fn () => bb_rows_html($block['more']['rows'], $id));
                }
            });
            break;
        case 'street':
            bb_street_html($block, $page);
            break;
        case 'tip':
            echo '        <p class="get"><a class="bb-button" data-cta="tip" href="' . bb_h(bb_mailto('Tip: agenda ' . $page['place']['in'])) . "\">Geef een tip</a></p>\n";
            break;
        case 'follow':
            bb_follow_html($page);
            break;
    }
    echo "    </section>\n";
}

function bb_street_html(array $block, array $page): void
{
    $streets = $block['building']['streets'] ?? [];
    if ($block['rows'] !== [] || $streets !== []) {
        bb_box(static function () use ($block, $streets): void {
            bb_rows_html($block['rows'], $block['id']);
            if ($block['more'] !== null) {
                bb_fold($block['more']['label'], null, static fn () => bb_rows_html($block['more']['rows'], $block['id']));
            }
            if ($streets !== []) {
                bb_fold($block['building']['label'], null, static function () use ($streets): void {
                    echo '          <p class="streets">' . implode(', ', array_map('bb_h', $streets)) . ".</p>\n";
                });
            }
        });
    }
    if ($block['building'] !== null && $streets === []) {
        echo '        <p class="under">' . bb_h($block['building']['label']) . ".</p>\n";
    }
    if ($block['left'] > 0) {
        bb_left_html($block['left'], $page, '. Die staan op <a class="bb-link" href="https://www.overheid.nl/berichten-over-uw-buurt" rel="noopener">overheid.nl</a>.');
    }
    ?>
        <p class="under bb-meta">BuurtBabbel is geen overheid en vat dit kort samen. Alleen de tekst op <a class="bb-link" href="https://www.overheid.nl/berichten-over-uw-buurt" rel="noopener">overheid.nl</a> geldt. Gaat er iets over jou of je huis? <a class="bb-link" href="/bronnen#weghalen">Zo is het weg</a>.</p>
<?php
}

function bb_follow_html(array $page): void
{
    $links = $page['links'];
    ?>
      <p class="intro">In de app zie je elke dag wat er nieuw is om je heen, tot op de straat. Gratis voor iPhone en Android, zonder account.</p>
      <p class="get">
        <a class="bb-button" id="bb-open" data-cta="follow_place" href="<?= bb_h($links['download']) ?>">Volg <?= bb_h(bb_spoken($page['place'])) ?> in de app</a>
      </p>
      <div class="scan" id="bb-desktop" hidden>
        <div class="scan-code" id="bb-qr" data-url="<?= bb_h(BB_SITE . $links['download']) ?>" role="img" aria-label="QR-code naar de app"></div>
        <div>
          <p>Scan met je telefoon, of kies je store:</p>
          <p class="stores">
            <a class="bb-link store" data-cta="app_store" data-platform="ios" href="<?= bb_h($links['appStore']) ?>">App Store</a>
            <a class="bb-link store" data-cta="play_store" data-platform="android" href="<?= bb_h($links['play']) ?>">Google Play</a>
          </p>
        </div>
      </div>
<?php
}

/** De pagina zelf doorgeven: aan een buur, of met een poster en een kant-en-klare tekst. */
function bb_pass_on_html(array $place): void
{
    ?>
  <section class="block pass-on" aria-labelledby="delen">
    <h2 id="delen">Vertel het je buren</h2>
    <ul class="bb-list">
      <li class="bb-line bb-line-do" id="bb-share" hidden>
        <?= bb_icon('share') . "\n" ?>
        <span class="bb-line-words"><button class="bb-line-label" type="button" data-title="<?= bb_h(bb_question($place)) ?>" data-url="<?= bb_h(BB_SITE . '/' . $place['path']) ?>">Deel deze pagina</button></span>
        <span class="bb-meta" role="status"></span>
      </li>
      <li class="bb-line bb-line-do">
        <?= bb_icon('newspaper') . "\n" ?>
        <a class="bb-line-label" href="/<?= bb_h($place['path']) ?>/delen" rel="nofollow">Tekst voor de buurtapp en een poster</a>
        <?= str_replace('bb-icon', 'bb-icon bb-chevron', bb_icon('chevron-right')) . "\n" ?>
      </li>
    </ul>
  </section>
<?php
}

// ---------------------------------------------------------------- de hele pagina

/** De links naar de app: een plek met een code gaat in de app meteen open met de vraag om hem te volgen. */
function bb_app_links(array $place, ?string $code): array
{
    $query = array_filter(['b' => $code, 'utm_medium' => 'buurtpagina', 'utm_campaign' => 'buurtpagina']);
    $link = '/download' . ($code === null ? '' : '?b=' . $code);
    $play = bb_play_url('buurtpagina', 'buurtpagina', $link);
    return [
        'download' => '/download?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986),
        'open' => 'https://' . BB_OPEN_HOST . '/download?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986),
        'intent' => bb_android_intent_url($link, $play),
        'appStore' => bb_app_store_url('buurtpagina'),
        'play' => $play,
    ];
}

/**
 * Op een breed scherm staan er twee kolommen naast elkaar. Wat later is, komt onder de kortste: anders
 * blijft er bij een drukke stad een halve pagina leeg. De hoogte is een schatting in regels.
 */
function bb_later_right(array $groups): bool
{
    $lines = static function (array $blocks): float {
        $sum = 0.0;
        foreach ($blocks as $block) {
            $sum += 1.5 + (($block['intro'] ?? null) === null ? 0 : 1) + ($block['type'] === 'follow' ? 5 : 0) + 0.8 * count($block['folds'] ?? []);
            $sum += count($block['rows'] ?? []) + (($block['more'] ?? null) === null ? 0 : 0.8) + (($block['building'] ?? null) === null ? 0 : 2);
            foreach ($block['groups'] ?? [] as $group) {
                $sum += ($group['heading'] === null ? 0 : 0.7) + ($group['more'] === null ? 0 : 0.8);
                foreach ($group['parts'] as $part) {
                    $sum += count($part['rows']) + ($part['heading'] === null ? 0 : 0.6);
                }
            }
        }
        return $sum;
    };
    return $lines($groups['now']) > $lines($groups['side']);
}

function bb_place_html(array $page): void
{
    $place = $page['place'];
    $parent = bb_parent($place);
    $crumbs = [['name' => 'In de buurt', 'path' => '/in-de-buurt']];
    if ($parent !== null) {
        $crumbs[] = ['name' => $parent['name'], 'path' => '/' . $parent['path']];
    }
    $meta = bb_place_meta($place, $page['index'], $page['feast'], $page['hasNews'], $page['hasPlans']);
    bb_head($meta + [
        // Een chat bewaart de titel bij de link voorgoed, dus die is altijd dezelfde vraag als op de kaart.
        'share' => bb_question($place), 'card' => $place,
        'canonical' => '/' . $place['path'], 'index' => $page['index'], 'page' => 'plaats', 'mail' => true,
        'button' => '<a class="bb-button bb-button-small" id="bb-open-top" data-cta="open_app_top" href="#volg">Open de app</a>',
        'crumbs' => [...$crumbs, ['name' => $place['name'], 'path' => null]],
        'data' => ['place' => $place['path'], 'placeKind' => $place['kind'], 'links' => $page['links']],
    ]);
    ?>
<main class="wrap place" id="inhoud">
  <header class="place-head">
    <?= bb_crumbs_html($crumbs) . "\n" ?>
    <h1 class="bb-section"><?= bb_h($page['question']) ?></h1>
    <img class="place-map" src="<?= bb_h(bb_drawing($place['path'])) ?>" alt="" width="1000" height="1000">
    <p class="bb-meta updated"><time datetime="<?= bb_h($page['today']) ?>"><?= bb_h($page['todayName']) ?></time><?= $page['updated']['text'] === '' ? '' : ', ' . bb_h($page['updated']['text']) ?></p>
<?php if ($page['jumps'] !== []): ?>
    <nav class="jumps" aria-label="Ga naar">
      <ul class="bb-pills">
<?php foreach ($page['jumps'] as $jump): ?>
        <li><a class="bb-pill bb-pill-choice" href="#<?= bb_h($jump['id']) ?>"><?= bb_h($jump['label']) ?></a></li>
<?php endforeach; ?>
      </ul>
    </nav>
<?php endif; ?>
  </header>
<?php if ($page['updated']['warning'] !== null): ?>
  <p class="warning"><?= bb_h($page['updated']['warning']) ?></p>
<?php endif; ?>
  <div class="cols<?= bb_later_right($page['groups']) ? ' cols-later-right' : '' ?>">
<?php foreach ($page['groups'] as $name => $blocks): if ($blocks === []) { continue; } ?>
    <div class="col col-<?= bb_h($name) ?>">
<?php foreach ($blocks as $block) { bb_block_html($block, $page); } ?>
    </div>
<?php endforeach; ?>
  </div>
<?php
    bb_mail_html($page);
    bb_pass_on_html($place);
    bb_onward_html($page, $parent);
    bb_about_html($place);
    ?>
</main>
<?php
    bb_close_html();
}

/**
 * Het weekoverzicht per mail (assets/weekoverzicht/signup.js). Het blok blijft weg zolang aanmelden dicht
 * is. Een wijk of dorp geeft zijn eigen code mee. Een hele gemeente is te groot voor één mail over je
 * buurt, dus daar vraagt het blok een postcode.
 */
function bb_mail_html(array $page): void
{
    $place = $page['place'];
    $about = $place['kind'] === 'gemeente' || $page['code'] === null ? ''
        : ' data-bb-place="' . bb_h($page['code']) . '" data-bb-name="' . bb_h($place['name']) . '"';
    echo "  <div class=\"mail\" data-bb-weekoverzicht-around hidden>\n    <div data-bb-weekoverzicht data-bb-from=\"buurtpagina\"{$about}></div>\n  </div>\n";
}

function bb_search_status(string $query, ?array $hits): string
{
    $postcode = bb_postcode($query);
    return match (true) {
        $hits === null => '',
        $postcode !== null => $hits === [] ? 'Die postcode kennen we niet. Zoek op de naam van je stad of gemeente.' : "Bij postcode {$postcode}:",
        $hits === [] => 'Die plek kennen we niet. Probeer de naam van je gemeente of je postcode.',
        default => 'Bedoel je een van deze plekken?',
    };
}

/** Zoeken op stad, dorp, wijk of postcode. Zonder JavaScript een gewoon formulier; places.js zoekt mee terwijl je typt. */
function bb_search_html(string $query = '', ?array $hits = null): void
{
    ?>
    <form class="search" action="/in-de-buurt" role="search" data-place-search>
      <label for="q">Stad, dorp, wijk of postcode</label>
      <div class="bb-field">
        <?= bb_icon('search') . "\n" ?>
        <input id="q" name="q" type="search" value="<?= bb_h($query) ?>" maxlength="60" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" required>
        <button class="bb-button" type="submit">Zoek</button>
      </div>
      <p class="search-status" role="status"><?= bb_h(bb_search_status($query, $hits)) ?></p>
      <ul class="bb-list hits" data-hits<?= ($hits ?? []) === [] ? ' hidden' : '' ?>>
<?php foreach ($hits ?? [] as $hit): ?>
        <li><a href="/<?= bb_h($hit['path']) ?>"><?= bb_h($hit['name']) ?> <span><?= bb_h($hit['where']) ?></span></a></li>
<?php endforeach; ?>
      </ul>
      <button class="search-near" type="button" data-near hidden><?= bb_icon('map-pin') ?>Gebruik mijn locatie</button>
    </form>
<?php
}

/** Er is niets te laten zien: één icoon, wat er aan de hand is, en één stap verder. */
function bb_empty_html(string $icon, string $heading, string $lead, callable $step): void
{
    ?>
<main class="wrap empty" id="inhoud">
  <span class="bb-thumb"><?= bb_icon($icon) ?></span>
  <h1 class="bb-section"><?= bb_h($heading) ?></h1>
  <p class="bb-lead"><?= bb_h($lead) ?></p>
<?php $step(); ?>
</main>
<?php
}

/**
 * De backend antwoordt niet en er is geen bewaarde kopie. Meestal wordt hij net vervangen en is hij er binnen
 * een minuut weer; places.js vraagt het na en laadt de pagina dan vanzelf.
 */
function bb_down_html(array $place): void
{
    bb_head(bb_place_meta($place, false) + ['canonical' => '/' . $place['path'], 'index' => true, 'page' => 'plaats_storing', 'data' => ['place' => $place['path'], 'placeKind' => $place['kind']]]);
    bb_empty_html('cloud-off', 'Even geen lijst', 'We kunnen de agenda van ' . bb_spoken($place) . ' nu niet laden. Meestal is hij er binnen een minuut weer.', static function () use ($place): void {
        echo '  <p><a class="bb-button" href="/' . bb_h($place['path']) . "\">Probeer opnieuw</a></p>\n";
        echo "  <p class=\"bb-meta\" role=\"status\" data-again></p>\n";
    });
    bb_close_html();
}

/** Namen van plekken om op te tikken. */
function bb_pills_html(array $places): void
{
    echo "      <ul class=\"bb-pills\">\n";
    foreach ($places as $place) {
        echo '        <li><a class="bb-pill bb-pill-choice" href="/' . bb_h($place['path']) . '">' . bb_h($place['name']) . "</a></li>\n";
    }
    echo "      </ul>\n";
}

/** Een lange lijst namen, in zoveel kolommen als er passen. */
function bb_index_html(array $places): void
{
    echo "          <ul class=\"index\">\n";
    foreach ($places as $place) {
        echo '            <li><a href="/' . bb_h($place['path']) . '">' . bb_h($place['name']) . "</a></li>\n";
    }
    echo "          </ul>\n";
}

/** Verder kijken: de wijken of dorpen van deze gemeente, de buren en de weg naar elke andere plek. */
function bb_onward_html(array $page, ?array $parent): void
{
    $place = $page['place'];
    ?>
  <section class="block" aria-labelledby="verder">
    <h2 id="verder" tabindex="-1"><?= $page['wijken'] ? 'Kies je wijk' : 'Verder kijken' ?></h2>
<?php if ($page['within'] !== []): ?>
<?php if (!$page['wijken']): ?>
    <h3 class="day"><?= bb_h('Plaatsen ' . $place['in']) ?></h3>
<?php endif; ?>
<?php bb_pills_html($page['within']); ?>
<?php endif; ?>
<?php if ($page['nearby'] !== []): ?>
    <h3 class="day"><?= $place['kind'] === 'wijk' ? 'Wijken ernaast' : 'In de omgeving' ?></h3>
<?php bb_pills_html($page['nearby']); ?>
<?php endif; ?>
    <p class="onward">
<?php if ($parent !== null): ?>
      <a class="bb-more" href="/<?= bb_h($parent['path']) ?>">Heel <?= bb_h($parent['name']) ?><?= bb_icon('chevron-right') ?></a>
<?php endif; ?>
      <a class="bb-more" href="/in-de-buurt">Andere plek zoeken<?= bb_icon('chevron-right') ?></a>
    </p>
  </section>
<?php
}

function bb_about_html(array $place): void
{
    ?>
  <section class="block about" aria-labelledby="over">
    <h2 id="over">Over deze lijst</h2>
    <p>BuurtBabbel leest agenda's, lokale nieuwssites en de bekendmakingen van de gemeente, en zet ze bij elkaar. De bron staat er altijd bij. Kijk voor je vertrekt even bij de bron: tijden kunnen veranderen.</p>
    <p><strong>Mis je iets?</strong> Staat jouw buurthuis, kerk of club er niet tussen? <a class="bb-link" data-cta="tip" href="<?= bb_h(bb_mailto('Tip: ' . $place['name'])) ?>">Geef een tip</a>, dan kijken wij of het erbij kan.</p>
    <p><strong>Klopt er iets niet?</strong> <a class="bb-link" data-cta="correction" href="<?= bb_h(bb_mailto('Klopt niet: ' . $place['name'], BB_SITE . '/' . $place['path'] . "\n\n")) ?>">Mail het ons</a>. Dan passen we het aan of halen we het weg.</p>
    <p class="bb-meta">Vorm van de plek: CBS en Kadaster, <a class="bb-link" href="https://creativecommons.org/licenses/by/4.0/deed.nl" rel="noopener">CC BY 4.0</a>, door ons vereenvoudigd. <a class="bb-link" href="/bronnen">Alle bronnen</a>.</p>
  </section>
<?php
}

/** Het einde van elke pagina van dit deel van de site. */
function bb_close_html(): void
{
    echo bb_foot_html() . "</body>\n</html>\n";
}
