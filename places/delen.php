<?php

declare(strict_types=1);

/*
 * Een plek delen: /<plek>/delen (een tekst voor de buurtapp, een groep of een eigen site) en
 * /<plek>/poster (A4 om op te hangen, A5 om uit te delen).
 *
 * Deze pagina's vragen de backend niets. Een poster hangt maanden, dus er staat geen activiteit, aantal of
 * dag op. Elke link zegt langs welke weg iemand komt (?via=poster): zo zien we wat werkt.
 */

require_once __DIR__ . '/html.php';

// De vraag op de poster, in mm op A4: zo breed mag een regel zijn, zo hoog alle regels samen, en deze letters zijn er.
// Bij 22 zijn de hoofdletters 1,5 cm. Zonder groot kleurvlak staat er geen straat boven, dus daar is meer ruimte.
const BB_POSTER_FULL = [184.0, 60.0, [22, 20, 18, 16, 14]];
const BB_POSTER_SPARING = [164.0, 74.0, [26, 24, 22, 20, 17]];

// Breedte van de letters van Gabarito ExtraBold, in duizendsten van de lettergrootte.
const BB_POSTER_LETTERS = [
    'a' => 513, 'b' => 572, 'c' => 511, 'd' => 572, 'e' => 532, 'f' => 347, 'g' => 574, 'h' => 555, 'i' => 261, 'j' => 269, 'k' => 530, 'l' => 278, 'm' => 837,
    'n' => 554, 'o' => 560, 'p' => 572, 'q' => 572, 'r' => 375, 's' => 457, 't' => 410, 'u' => 555, 'v' => 526, 'w' => 772, 'x' => 542, 'y' => 566, 'z' => 488,
    'A' => 651, 'B' => 586, 'C' => 691, 'D' => 655, 'E' => 529, 'F' => 511, 'G' => 710, 'H' => 671, 'I' => 265, 'J' => 557, 'K' => 639, 'L' => 493, 'M' => 859,
    'N' => 698, 'O' => 734, 'P' => 577, 'Q' => 734, 'R' => 593, 'S' => 574, 'T' => 580, 'U' => 660, 'V' => 644, 'W' => 997, 'X' => 682, 'Y' => 627, 'Z' => 585,
    ' ' => 260, '-' => 370, "'" => 215, '?' => 545, '.' => 286,
];

/** De link naar de plek, met de weg waarlangs iemand komt. */
function bb_share_link(array $place, string $via): string
{
    return BB_SITE . '/' . $place['path'] . '?via=' . $via;
}

/** Het adres om over te typen: alleen de naam ("middelland"), als dat naar deze plek leidt. */
function bb_short_path(array $place): string
{
    $name = basename($place['path']);
    return $name !== $place['path'] && bb_place($name) === null && bb_place_redirect($name) === $place['path'] ? $name : $place['path'];
}

/** @return array{buurtapp: string, facebook: string, mail: string, site: string} */
function bb_share_texts(array $place): array
{
    $about = "wat er {$place['in']} speelt: de agenda, het nieuws en wat de gemeente van plan is. Je hebt geen app of account nodig.";
    return [
        'buurtapp' => "Hoi buren, hier staat bij elkaar {$about}\n\n" . bb_share_link($place, 'buurtapp') . "\n\nMis je iets? Onderaan kun je een tip geven.",
        'facebook' => bb_question($place) . " Op deze pagina staan de agenda, het nieuws uit de buurt en de plannen van de gemeente bij elkaar, met de bron erbij.\n\n"
            . bb_share_link($place, 'facebook') . "\n\nStaat jouw buurthuis, kerk of club er niet tussen? Geef onderaan de pagina een tip.",
        'mail' => "Hoi,\n\nHier staat bij elkaar {$about}\n\n" . bb_share_link($place, 'mail') . "\n",
        'site' => bb_share_link($place, 'site'),
    ];
}

/** De grootste letter waarmee de vraag op de poster past, zonder een woord af te breken. */
function bb_poster_size(string $question, bool $sparing): int
{
    [$room, $height, $sizes] = $sparing ? BB_POSTER_SPARING : BB_POSTER_FULL;
    $width = static fn (string $text): float => array_sum(array_map(
        static fn (string $letter): int => BB_POSTER_LETTERS[$letter] ?? BB_POSTER_LETTERS[bb_search_key($letter)] ?? 860,
        mb_str_split($text),
    )) / 1000;
    foreach ($sizes as $size) {
        $lines = 1;
        $at = 0.0;
        foreach (preg_split('/(?<=[ -])/', $question) as $part) {
            $needed = $width(rtrim($part)) * $size;
            if ($needed > $room) {
                continue 2;
            }
            if ($at + $needed > $room) {
                $lines++;
                $at = 0.0;
            }
            $at += $width($part) * $size;
        }
        if ($lines * $size * 1.02 <= $height) {
            return $size;
        }
    }
    return $sizes[array_key_last($sizes)];
}

// ---------------------------------------------------------------- de twee pagina's

/** Wat /delen en /poster delen: het hoofd van de pagina en de kop met de weg terug. */
function bb_kit_head(array $place, string $page, string $title, string $heading, string $lead): void
{
    bb_head([
        'title' => $title, 'description' => $lead, 'canonical' => '/' . $place['path'] . '/' . $page, 'index' => false, 'page' => $page,
        'share' => bb_question($place), 'card' => $place, 'kit' => true, 'data' => ['place' => $place['path'], 'placeKind' => $place['kind']],
    ]);
    $parent = bb_parent($place);
    ?>
<header class="band">
<?php bb_top(bb_pair($place), null); ?>
  <div class="planks"><div class="band-in">
    <img class="outline" src="<?= bb_h(bb_drawing($place['path'])) ?>" alt="" width="1000" height="1000">
    <nav class="crumbs" aria-label="Kruimelpad"><?php if ($parent !== null): ?><a href="/<?= bb_h($parent['path']) ?>"><?= bb_h($parent['name']) ?></a> <span aria-hidden="true">/</span> <?php endif; ?><a href="/<?= bb_h($place['path']) ?>"><?= bb_h($place['name']) ?></a><?php if ($page === 'poster'): ?> <span aria-hidden="true">/</span> <a href="/<?= bb_h($place['path']) ?>/delen">Delen</a><?php endif; ?></nav>
    <h1><?= bb_h($heading) ?></h1>
    <p class="lead"><?= bb_h($lead) ?></p>
  </div></div>
</header>
<?php
}

function bb_delen_html(array $place): void
{
    $texts = bb_share_texts($place);
    bb_kit_head(
        $place, 'delen',
        'Deel ' . bb_spoken($place) . ': tekst voor de buurtapp en poster',
        'Deel ' . bb_spoken($place) . ' met je buren',
        'Kopieer een tekst of print de poster. Je buren hebben geen app of account nodig.',
    );
    // Een lang adres breekt af na een schuine streep. Wie de tekst kopieert, merkt daar niets van.
    $shown = static fn (string $text): string => preg_replace('#(?<=[a-z])/#', '/<wbr>', bb_h($text)) ?? '';
    $copy = static function (string $text, string $label): void {
        echo '        <button class="button button-quiet" type="button" data-copy="tekst-' . $text . '" hidden>' . bb_h($label) . "</button>\n";
    };
    ?>
<main class="page" id="inhoud">
  <div class="cols">
    <div class="col col-now">
      <section class="card" aria-labelledby="buurtapp">
        <h2 id="buurtapp">In de buurtapp</h2>
        <p class="intro">Zo komt het in jullie groep te staan:</p>
        <div class="bubble">
          <div class="bubble-card" aria-hidden="true">
            <img src="<?= bb_h(bb_card_url($place)) ?>" alt="" width="1200" height="630" loading="lazy">
            <p><strong><?= bb_h(bb_question($place)) ?></strong><br>buurtbabbel.app</p>
          </div>
          <p class="copied" id="tekst-buurtapp"><?= $shown($texts['buurtapp']) ?></p>
        </div>
        <p class="actions">
          <a class="button" data-cta="share_whatsapp" href="https://wa.me/?text=<?= rawurlencode($texts['buurtapp']) ?>" rel="noopener">Stuur via WhatsApp</a>
<?php $copy('buurtapp', 'Kopieer de tekst'); ?>
        </p>
        <p class="small">Geen WhatsApp? <a data-cta="share_mail" href="mailto:?subject=<?= rawurlencode(bb_question($place)) ?>&amp;body=<?= rawurlencode($texts['mail']) ?>">Stuur het per mail</a>.</p>
      </section>
    </div>
    <div class="col col-side">
      <section class="card" aria-labelledby="poster">
        <h2 id="poster">Op het raam of prikbord</h2>
        <p class="intro">Een poster met een QR-code. Er staan geen dagen op, dus hij kan maanden blijven hangen.</p>
        <a class="poster-frame poster-small" href="/<?= bb_h($place['path']) ?>/poster" data-cta="poster_open" tabindex="-1" aria-hidden="true">
<?php bb_poster_html($place, 'a4', false, '-klein'); ?>
        </a>
        <p class="actions"><a class="button" data-cta="poster_open" href="/<?= bb_h($place['path']) ?>/poster">Bekijk en print de poster</a></p>
        <p class="small">Vraag altijd even of hij mag hangen. Op een lantaarnpaal, boom of stroomkast mag het bijna nergens.</p>
      </section>
      <section class="card" aria-labelledby="facebook">
        <h2 id="facebook">In een Facebookgroep</h2>
        <p class="copied copied-box" id="tekst-facebook"><?= $shown($texts['facebook']) ?></p>
        <p class="actions">
<?php $copy('facebook', 'Kopieer de tekst'); ?>
        </p>
        <p class="small">Niet in elke groep mag dit. Twijfel je, vraag het dan aan de beheerder.</p>
      </section>
    </div>
    <div class="col col-later">
      <section class="card" aria-labelledby="site">
        <h2 id="site">Op je site of in de nieuwsbrief</h2>
        <p class="intro">Voor een buurthuis, kerk, club of winkel. Deze link blijft werken:</p>
        <p class="copied copied-box" id="tekst-site"><?= $shown($texts['site']) ?></p>
        <p class="actions">
<?php $copy('site', 'Kopieer de link'); ?>
        </p>
      </section>
    </div>
  </div>
</main>
<?php
    bb_footer_html();
}

/** @param string $paper a4 of a5  @param bool $sparing zonder groot kleurvlak: dat scheelt inkt */
function bb_poster_page_html(array $place, string $paper, bool $sparing): void
{
    bb_kit_head(
        $place, 'poster',
        'Poster voor ' . bb_spoken($place) . ' om te printen',
        'Poster voor ' . bb_spoken($place),
        'Print hem of bewaar hem als pdf. A4 om op te hangen, A5 om uit te delen.',
    );
    $choice = static function (string $label, string $paper, bool $sparing, bool $current) use ($place): void {
        $query = http_build_query(array_filter(['formaat' => $paper === 'a5' ? 'a5' : null, 'inkt' => $sparing ? 'zuinig' : null]));
        echo '        <li><a href="/' . bb_h($place['path']) . '/poster' . ($query === '' ? '' : '?' . bb_h($query)) . '"' . ($current ? ' aria-current="true"' : '') . '>' . bb_h($label) . "</a></li>\n";
    };
    ?>
<main class="page page-poster" id="inhoud">
  <section class="card poster-tools" aria-label="Keuzes voor de poster">
    <div>
      <h2 class="poster-choice" id="formaat">Formaat</h2>
      <ul class="links" aria-labelledby="formaat">
<?php $choice('A4', 'a4', $sparing, $paper === 'a4'); $choice('A5', 'a5', $sparing, $paper === 'a5'); ?>
      </ul>
    </div>
    <div>
      <h2 class="poster-choice" id="inkt">Kleur</h2>
      <ul class="links" aria-labelledby="inkt">
<?php $choice('Volle kleur', $paper, false, !$sparing); $choice('Zuinig met inkt', $paper, true, $sparing); ?>
      </ul>
    </div>
    <p class="actions">
      <button class="button" type="button" data-print hidden>Print of bewaar als pdf</button>
      <noscript>Printen gaat met Ctrl en P, op een Mac met Cmd en P.</noscript>
    </p>
    <p class="small">Vraag altijd even of hij mag hangen. Op een lantaarnpaal, boom of stroomkast mag het bijna nergens. Er staan geen dagen op, dus hij kan maanden blijven hangen.</p>
  </section>
  <div class="poster-frame">
<?php bb_poster_html($place, $paper, $sparing); ?>
  </div>
</main>
<?php
    bb_footer_html();
}

// ---------------------------------------------------------------- de poster zelf

/** @param string $picture '-klein' voor het voorbeeld op /delen: die print niemand */
function bb_poster_html(array $place, string $paper, bool $sparing, string $picture = ''): void
{
    $question = bb_question($place);
    $short = bb_short_path($place);
    // Wie een A5 krijgt uitgedeeld is een andere weg dan wie een poster ziet hangen.
    $link = bb_share_link($place, $paper === 'a5' ? 'flyer' : 'poster');
    $brand = '<p class="poster-brand" role="img" aria-label="BuurtBabbel">' . bb_wordmark() . "</p>\n";
    ?>
    <div class="poster poster-<?= $paper ?><?= $sparing ? ' poster-sparing' : '' ?>">
      <div class="poster-head">
<?php if ($sparing): ?>
        <?= $brand ?>
        <img class="poster-neighbours" src="<?= bb_h(BB_NEIGHBOURS[bb_pair($place)][0]) ?>" alt="" width="1044" height="522">
<?php else: ?>
        <img class="poster-street" src="/assets/street/poster/<?= bb_pair($place) . $picture ?>.webp" alt="" width="2480" height="1480">
<?php endif; ?>
      </div>
      <div class="poster-top">
<?php if (!$sparing): ?>
        <?= $brand ?>
<?php endif; ?>
        <p class="poster-question poster-<?= bb_poster_size($question, $sparing) ?>"><?= bb_h($question) ?></p>
        <ul class="poster-list">
          <li>Wat er te doen is, vandaag en dit weekend</li>
          <li>Nieuws uit de buurt</li>
          <li>Wat de gemeente van plan is in je straat</li>
        </ul>
      </div>
      <div class="poster-bottom">
        <div class="poster-qr" data-qr="<?= bb_h($link) ?>" role="img" aria-label="QR-code naar buurtbabbel.app/<?= bb_h($short) ?>"></div>
        <div>
          <p class="poster-scan">Richt je camera hierop</p>
          <p class="poster-or">of ga naar</p>
          <p class="poster-address<?= max(array_map('strlen', explode('/', $short))) > 20 ? ' poster-address-long' : '' ?>">buurtbabbel.app/<br><?= str_replace('/', '/<wbr>', bb_h($short)) ?></p>
          <p class="poster-free">Geen app nodig. Geen account.</p>
        </div>
      </div>
      <p class="poster-tip">Staat jouw buurthuis, kerk of club er niet tussen? Geef een tip op de pagina.</p>
      <p class="poster-imprint">BuurtBabbel is van Thinkaholic, Coolsingel 104, 3011 AG Rotterdam, <?= BB_CONTACT ?>. Geen uitgave van de gemeente. Bronnen: buurtbabbel.app/bronnen.</p>
    </div>
<?php
}
