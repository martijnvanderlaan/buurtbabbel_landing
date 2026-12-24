<?php

declare(strict_types=1);

/*
 * Deellinks (share links): gedeelde helpers voor item.php.
 *
 * Een gedeeld event is https://buurtbabbel.app/e/<code>, nieuws /n/<code>.
 * <code> is het item-id (GUID) als 22 tekens base64url; ?s=<deel-id> telt
 * wat één deelactie oplevert. De gegevens komen uit de publieke backend
 * (GET https://api.buurtbabbel.app/public/items/<code>), met een cache van
 * 5 minuten. Deze map is niet rechtstreeks op te vragen (share/.htaccess).
 */

const BB_SITE = 'https://buurtbabbel.app';
const BB_OPEN_HOST = 'open.buurtbabbel.app';
const BB_APP_STORE_ID = '6785822711';
const BB_APP_STORE_PT = '122156765';
const BB_PLAY_PACKAGE = 'app.buurtbabbel.buurtbabbel';
const BB_CACHE_SECONDS = 300;
// Zolang blijft een oude kopie liggen. Hij is alleen voor als de backend niet antwoordt, bijvoorbeeld
// in de minuut dat er een nieuwe versie live gaat.
const BB_CACHE_KEEP_SECONDS = 21600;
const BB_BACKEND_PAUSE_SECONDS = 30;
// De cache mag niet onbeperkt groeien: wie verzonnen codes opvraagt, maakt per code een
// bestand. Boven deze grens bewaren we niets nieuws tot het opruimen ruimte heeft gemaakt.
const BB_CACHE_MAX_FILES = 2000;
const BB_API_TIMEOUT_SECONDS = 2;

// Alleen lokaal testen zet BB_API_BASE; op de site is het altijd de echte API.
define('BB_API', getenv('BB_API_BASE') ?: 'https://api.buurtbabbel.app');

function bb_h(?string $value): string
{
    return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

function bb_valid_code(string $code): bool
{
    return preg_match('/^[A-Za-z0-9_-]{22}$/', $code) === 1;
}

/** Deel-id: 6 tot 16 tekens base64url, anders negeren we hem. */
function bb_clean_share_id(mixed $value): string
{
    return is_string($value) && preg_match('/^[A-Za-z0-9_-]{6,16}$/', $value) === 1 ? $value : '';
}

/** De link zoals hij gedeeld wordt: altijd buurtbabbel.app, met deel-id. */
function bb_item_url(string $segment, string $code, string $shareId = ''): string
{
    $url = BB_SITE . '/' . $segment . '/' . $code;
    return $shareId === '' ? $url : $url . '?s=' . $shareId;
}

/** App Store-campagnelink (pt = provider, ct = campagne). */
function bb_app_store_url(string $campaign): string
{
    return 'https://apps.apple.com/app/apple-store/id' . BB_APP_STORE_ID
        . '?pt=' . BB_APP_STORE_PT . '&ct=' . rawurlencode($campaign) . '&mt=8';
}

/**
 * Play Store-link met een referrer. De app leest bb_link na installatie
 * (Play Install Referrer) en opent dan hetzelfde item.
 */
function bb_play_url(string $medium, string $campaign, string $link): string
{
    $referrer = http_build_query([
        'utm_source' => 'buurtbabbel',
        'utm_medium' => $medium,
        'utm_campaign' => $campaign,
        'bb_link' => $link,
    ], '', '&', PHP_QUERY_RFC3986);

    return 'https://play.google.com/store/apps/details?id=' . BB_PLAY_PACKAGE
        . '&referrer=' . rawurlencode($referrer);
}

/**
 * Android: open de app als hij er staat, anders de Play Store (met referrer).
 * Zo werkt één knop voor beide gevallen, ook vanuit een browser.
 */
function bb_android_intent_url(string $path, string $playUrl): string
{
    return 'intent://buurtbabbel.app' . $path
        . '#Intent;scheme=https;package=' . BB_PLAY_PACKAGE
        . ';S.browser_fallback_url=' . rawurlencode($playUrl) . ';end';
}

function bb_cache_dir(): string
{
    $dir = rtrim(sys_get_temp_dir(), '/') . '/buurtbabbel-share-cache';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    return $dir;
}

/**
 * Haalt een item op bij de backend. Antwoordt die niet (storing, te druk), dan telt de laatste kopie, en
 * vraagt een halve minuut lang niemand het opnieuw: anders wacht elke bezoeker de volle twee seconden.
 *
 * @return array{status: string, item: ?array<string, mixed>}
 *   status: found, gone (404 van de backend) of unavailable (time-out, fout).
 */
function bb_fetch_item(string $code): array
{
    $cacheFile = bb_cache_dir() . '/' . hash('sha256', $code) . '.json';
    $cached = @file_get_contents($cacheFile);
    $entry = $cached === false ? null : json_decode($cached, true);
    $old = ['status' => 'unavailable', 'item' => null];
    if (is_array($entry) && isset($entry['at'], $entry['status'])) {
        $age = time() - (int) $entry['at'];
        $copy = ['status' => (string) $entry['status'], 'item' => $entry['item'] ?? null];
        if ($age < BB_CACHE_SECONDS) {
            return $copy;
        }
        $old = $age < BB_CACHE_KEEP_SECONDS ? $copy : $old;
    }

    $pause = bb_cache_dir() . '/backend-pause';
    clearstatcache(true, $pause);
    if (time() - (int) @filemtime($pause) < BB_BACKEND_PAUSE_SECONDS) {
        return $old;
    }
    $result = bb_fetch_item_uncached($code);
    if ($result['status'] === 'unavailable') {
        @touch($pause);
        return $old;
    }
    if (bb_cache_has_room()) {
        $entry = json_encode(['at' => time()] + $result);
        if ($entry !== false) {
            $tmp = $cacheFile . '.' . bin2hex(random_bytes(4));
            if (@file_put_contents($tmp, $entry) !== false) {
                @rename($tmp, $cacheFile);
            }
        }
    }
    return $result;
}

/**
 * Ruimt oude cachebestanden op (ongeveer eens per vijftig keer, en altijd als de map vol is; dan gaat
 * alles weg wat niet meer vers is) en zegt of er nog een bestand bij mag.
 */
function bb_cache_has_room(): bool
{
    $files = glob(bb_cache_dir() . '/*') ?: [];
    $count = count($files);
    $full = $count >= BB_CACHE_MAX_FILES;
    if (!$full && random_int(1, 50) !== 1) {
        return true;
    }
    $now = time();
    foreach ($files as $file) {
        $age = $now - (int) @filemtime($file);
        if ($age > ($full ? BB_CACHE_SECONDS : BB_CACHE_KEEP_SECONDS) && @unlink($file)) {
            $count--;
        }
    }
    return $count < BB_CACHE_MAX_FILES;
}

/** @return array{status: string, item: ?array<string, mixed>} */
function bb_fetch_item_uncached(string $code): array
{
    $url = BB_API . '/public/items/' . rawurlencode($code);
    $body = false;
    $status = 0;

    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => BB_API_TIMEOUT_SECONDS,
            CURLOPT_TIMEOUT => BB_API_TIMEOUT_SECONDS,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_USERAGENT => 'buurtbabbel-share-page/1',
        ]);
        $body = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        curl_close($curl);
    } else {
        $context = stream_context_create(['http' => [
            'timeout' => BB_API_TIMEOUT_SECONDS,
            'ignore_errors' => true,
            'follow_location' => 0,
            'header' => "Accept: application/json\r\nUser-Agent: buurtbabbel-share-page/1\r\n",
        ]]);
        $body = @file_get_contents($url, false, $context);
        foreach ($http_response_header ?? [] as $line) {
            if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m) === 1) {
                $status = (int) $m[1];
            }
        }
    }

    if ($status === 404) {
        return ['status' => 'gone', 'item' => null];
    }
    if ($status !== 200 || !is_string($body)) {
        return ['status' => 'unavailable', 'item' => null];
    }
    $item = json_decode($body, true);
    if (!is_array($item) || !isset($item['title'], $item['kind'], $item['code'])) {
        return ['status' => 'unavailable', 'item' => null];
    }
    return ['status' => 'found', 'item' => $item];
}

/** Tekst inkorten op een woordgrens, met een beletselteken. */
function bb_shorten(string $text, int $max): string
{
    $text = trim(preg_replace('/\s+/u', ' ', $text) ?? '');
    if (mb_strlen($text) <= $max) {
        return $text;
    }
    $cut = mb_substr($text, 0, $max - 1);
    $space = mb_strrpos($cut, ' ');
    if ($space !== false && $space > $max * 0.6) {
        $cut = mb_substr($cut, 0, $space);
    }
    return rtrim($cut, " ,.;:-") . '…';
}

/** "Oud-Charlois, Rotterdam" of alleen de stad of plek. */
function bb_place_line(array $item): string
{
    $place = trim((string) ($item['place'] ?? ''));
    $city = trim((string) ($item['city'] ?? ''));
    if ($place !== '' && $city !== '' && $place !== $city) {
        return $place . ', ' . $city;
    }
    return $place !== '' ? $place : $city;
}

/** Dag en tijd op de eerste regel, de plaats eronder. Een datum als "zo 27 dec" breekt niet in tweeën. */
function bb_meta_lines(string ...$lines): string
{
    $html = [];
    foreach (array_filter($lines, static fn (string $line) => $line !== '') as $line) {
        $months = 'jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec';
        $html[] = bb_h(preg_replace("/(?<=ma|di|wo|do|vr|za|zo) (?=\d)|(?<=\d) (?=(?:$months)\b)/u", "\u{00A0}", $line) ?? $line);
    }
    return implode('<br>', $html);
}

/** Het Middelpunt: drie stippen, de middelste een pin. */
function bb_mark_svg(string $fill, int $width): string
{
    $height = (int) round($width * 51.2132 / 105);
    return '<svg class="mark" width="' . $width . '" height="' . $height . '" viewBox="-52.5 -15 105 36.2132" aria-hidden="true" focusable="false">'
        . '<g fill="' . bb_h($fill) . '"><circle cx="-37.5" cy="0" r="15"/><circle cx="37.5" cy="0" r="15"/>'
        . '<path d="M10.6066 10.6066A15 15 0 1 0 -10.6066 10.6066L0 21.2132Z"/></g></svg>';
}

/** Het app-icoon: witte Middelpunt op zeegroen diep. */
function bb_icon_svg(int $size): string
{
    return '<svg class="icon" width="' . $size . '" height="' . $size . '" viewBox="0 0 1024 1024" aria-hidden="true" focusable="false">'
        . '<rect width="1024" height="1024" rx="230" fill="#0B7670"/>'
        . '<g transform="translate(512 490.7923) scale(6.826667)" fill="#fff"><circle cx="-37.5" cy="0" r="15"/><circle cx="37.5" cy="0" r="15"/>'
        . '<path d="M10.6066 10.6066A15 15 0 1 0 -10.6066 10.6066L0 21.2132Z"/></g></svg>';
}

/** Gegevens voor share.js, veilig in een niet-uitgevoerd scriptblok. */
function bb_json_block(array $data): string
{
    $json = json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return '<script type="application/json" id="bb-data">' . ($json === false ? '{}' : $json) . '</script>';
}

function bb_security_headers(): void
{
    header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: https://api.buurtbabbel.app; font-src 'self'; connect-src https://eu.i.posthog.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Robots-Tag: noindex');
}
