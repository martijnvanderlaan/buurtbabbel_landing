#!/usr/bin/env bash
# De site op een echte Apache met PHP, zoals bij Hostinger. Alleen zo is .htaccess te testen: de server
# van PHP zelf (router.php) leest dat bestand niet.
#
#   tools/site/apache.sh 8124                                   (stoppen: Ctrl+C)
#   BASE_URL=http://127.0.0.1:8124 node tools/site/qa-routes.mjs
#
# Nodig op Ubuntu en Debian: sudo apt install apache2 libapache2-mod-php. BB_API_BASE werkt hier ook.
set -euo pipefail

port="${1:-8124}"
root="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
stop() {
  trap '' INT TERM # Apache stuurt bij het stoppen ook een TERM naar dit script
  kill "${apache:-}" 2> /dev/null || true
  wait || true
  rm -rf "$work"
}
trap stop EXIT
trap exit INT TERM

{
  cat <<CONF
ServerRoot /usr/lib/apache2
ServerName localhost
Listen 127.0.0.1:$port
PidFile $work/apache.pid
ErrorLog /dev/stderr
LogLevel warn
TypesConfig /etc/mime.types
DocumentRoot "$root"
DirectoryIndex index.html
CONF
  for module in mpm_prefork authz_core authz_host dir env headers mime rewrite setenvif; do
    echo "LoadModule ${module}_module modules/mod_$module.so"
  done
  echo "LoadModule php_module $(ls /usr/lib/apache2/modules/libphp*.so | head -1)"
  [ "$(id -u)" -ne 0 ] || printf 'User www-data\nGroup www-data\n'
  [ -z "${BB_API_BASE:-}" ] || echo "PassEnv BB_API_BASE"
  cat <<CONF
<FilesMatch "\.php$">
  SetHandler application/x-httpd-php
</FilesMatch>
<Directory "$root">
  AllowOverride All
  Require all granted
</Directory>
CONF
} > "$work/apache.conf"

apache2 -f "$work/apache.conf" -D FOREGROUND &
apache=$!
wait "$apache"
