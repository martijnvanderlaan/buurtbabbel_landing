<?php
// Alleen om lokaal te testen met de ingebouwde server van PHP:
//   php -S 127.0.0.1:8123 -t . tools/site/router.php   (vanuit de root van de repo)
// Doet hetzelfde als .htaccess op Hostinger: /pagina -> pagina.html, /e/<code> en /n/<code> -> item.php, /k/<code>.<code> -> kies.php,
// /schiedam, /rotterdam/middelland en /rotterdam/middelland/poster -> plaats.php, en /weekoverzicht/<pagina> ->
// weekoverzicht-<pagina>.html (met dezelfde Content-Security-Policy, en daarin de lokale backend).
$root = realpath(__DIR__ . '/../..');
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
if (preg_match('#^/(e|n)/([^/]*)/?$#', $uri, $m)) {
    $_GET['k'] = $m[1];
    $_GET['c'] = $m[2];
    require $root . '/item.php';
    return true;
}
if (preg_match('#^/k/[^/]+/?$#', $uri)) {
    require $root . '/kies.php';
    return true;
}
if (preg_match('#^/(tools|places|share|\.github|vercel\.json)(/|$)#', $uri) || $uri === '/README.md') {
    http_response_code(404);
    echo 'Niet gevonden';
    return true;
}
if (preg_match('#^/adverteren(\.html)?/?$#', $uri)) { // bestaat niet meer, zie .htaccess
    header('Location: /', true, 302);
    return true;
}
if (str_contains($uri, '..')) {
    http_response_code(400);
    return true;
}
if (preg_match('#^/weekoverzicht/(bevestigen|instellingen|afmelden)/?$#', $uri, $m)) {
    $uri = '/weekoverzicht-' . $m[1];
}
$file = $root . $uri;
if ($uri === '/assets/site/alvast.json') { // met een ander type leest geen browser de regels, zie .htaccess
    header('Content-Type: application/speculationrules+json');
    readfile($file);
    return true;
}
if ($uri !== '/' && is_file($file)) {
    return false;
}
foreach ([$file . '.html', rtrim($file, '/') . '/index.html'] as $page) {
    if (is_file($page)) {
        header('Content-Type: text/html; charset=utf-8');
        if (str_starts_with($uri, '/weekoverzicht')
            && preg_match('/Content-Security-Policy "([^"]+)"/', (string) file_get_contents($root . '/.htaccess'), $m)) {
            header('Content-Security-Policy: ' . str_replace('https://api.buurtbabbel.app', 'http://127.0.0.1:5080', $m[1]));
        }
        readfile($page);
        return true;
    }
}
if (preg_match('#^/(in-de-buurt|activiteiten|afvalkalender|over)/?$#', $uri, $m)) {
    require $root . '/' . $m[1] . '.php';
    return true;
}
if (preg_match('#^/(afvalkalender|bezwaar-maken)\.ics$#', $uri, $m)) {
    require $root . '/' . $m[1] . '-ics.php';
    return true;
}
if ($uri === '/sitemap.xml') {
    require $root . '/sitemap.php';
    return true;
}
if (preg_match('#^/[^/.]+(/[^/.]+){0,2}/?$#', $uri)) {
    require $root . '/plaats.php';
    return true;
}
require $root . '/niet-gevonden.php';
return true;
