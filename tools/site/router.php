<?php
// Alleen om lokaal te testen met de ingebouwde server van PHP:
//   php -S 127.0.0.1:8123 -t . tools/site/router.php   (vanuit de root van de repo)
// Doet hetzelfde als .htaccess op Hostinger: /pagina -> pagina.html, /e/<code> en /n/<code> -> item.php.
$root = realpath(__DIR__ . '/../..');
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
if (preg_match('#^/(e|n)/([^/]*)/?$#', $uri, $m)) {
    $_GET['k'] = $m[1];
    $_GET['c'] = $m[2];
    require $root . '/item.php';
    return true;
}
if (preg_match('#^/(tools|\.github|vercel\.json)(/|$)#', $uri) || $uri === '/README.md') {
    http_response_code(404);
    echo 'Niet gevonden';
    return true;
}
if (str_contains($uri, '..')) {
    http_response_code(400);
    return true;
}
$file = $root . $uri;
if ($uri !== '/' && is_file($file)) {
    return false;
}
foreach ([$file . '.html', rtrim($file, '/') . '/index.html'] as $page) {
    if (is_file($page)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($page);
        return true;
    }
}
http_response_code(404);
echo 'Niet gevonden';
return true;
