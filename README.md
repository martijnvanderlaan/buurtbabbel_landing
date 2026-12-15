# buurtbabbel.app

De website van BuurtBabbel. Hostinger zet elke push naar `main` binnen ongeveer een minuut live (Git-deploy van deze repo naar `public_html`). Er is geen build-stap: wat hier staat, staat online.

## Pagina's

| Pad | Bestand | Wat |
|---|---|---|
| `/` | `index.html` | Homepage |
| `/download` | `download/index.html` | Stuurt telefoons naar hun store. Geeft deel-id (`s`), buurt (`b`) en campagne door: App Store-campagnelink (`pt=122156765`, `ct`) en Play `referrer` met `bb_link`, zodat de app na installatie weet waar iemand vandaan kwam |
| `/e/<code>`, `/n/<code>` | `item.php` | Deelpagina van een gedeeld event of nieuwsbericht (zie hieronder) |
| `/privacy`, `/support`, ... | `*.html` | Vaste pagina's; `.htaccess` haalt `.html` uit de URL |

## Deellinks

Een gedeeld item is `https://buurtbabbel.app/e/<code>` (event) of `/n/<code>` (nieuws), met `?s=<deel-id>` om te tellen wat één deelactie oplevert. `<code>` is het item-id (GUID) als 22 tekens base64url; de testgevallen staan in de app-repo (`docs/share-links/code-vectors.json`).

- **Met de app** opent de link meteen het item: `.well-known/apple-app-site-association` (iOS) en `.well-known/assetlinks.json` (Android, SHA-256 van de Play-ondertekensleutel).
- **Zonder de app** toont `item.php` het item. Gegevens en voorbeeldkaart komen uit de backend: `GET https://api.buurtbabbel.app/public/items/<code>` (5 minuten in een cache in de tijdelijke map van PHP) en `.../card.png` als `og:image`. Valt de backend weg, dan toont de pagina een algemene kaart.
- **"Bekijk in de app"** wijst op iPhone naar `open.buurtbabbel.app` (iOS opent een link naar hetzelfde domein in de browser, niet in de app) en op Android naar een `intent://`-link met de Play Store als terugval. Opent de app niet, dan stuurt `open.buurtbabbel.app` door naar de store. Dat subdomein gebruikt dezelfde map als de site; `.htaccess` stuurt alles behalve links door naar buurtbabbel.app.
- **Smart App Banner** (iPhone, Safari): de balk bovenaan geeft de app de deellink mee met `via=banner` erachter, zodat de app ziet dat de link via deze pagina kwam.
- Alle deelpagina's hebben `noindex`.

## Meten

`assets/share/share.js` stuurt `$pageview` en `web_cta_clicked` (welke knop) naar PostHog (EU, project 213008), met `share_id`, `item_kind`, `platform` en `page` (`share_item`, `open_fallback`, `download`). Zonder cookies en zonder local storage: elke paginaweergave krijgt een eigen willekeurig id en er ontstaat geen persoonsprofiel. De sleutel in de pagina is de publieke projectsleutel, dezelfde als in de app.

## Huisstijl

Hoofdkleur is zeegroen diep `#0B7670`, gelijk aan de app (sinds 15 december 2026). Vlakken met witte tekst gebruiken `#0B7670` (5,5:1), links en tekst op licht `#04615C`, het beeldmerk op donker `#31BFB6`. Tekst is `#0C1819` op papier `#F2F5F5`. Letters: Gabarito voor koppen en het woordmerk, Figtree voor tekst.

- De kleuren staan in de Tailwind-config bovenin elke `.html` en in de variabelen bovenin `assets/share/share.css` (met een donkere variant).
- `og-image.png` (voorbeeld bij een gedeelde link naar de homepage) is een schermafbeelding van de hero op 1440 px breed zonder menubalk, verkleind naar 1200×630.

## Lokaal bekijken

```sh
BB_API_BASE=https://api.buurtbabbel.app php -S 127.0.0.1:8090 -t .
# open http://127.0.0.1:8090/item.php?k=e&c=<code>
```

De ingebouwde PHP-server leest `.htaccess` niet, dus gebruik `item.php?k=e&c=<code>` in plaats van `/e/<code>`.

## Herkomst van bestanden

- `assets/fonts/`: Gabarito en Figtree (SIL Open Font License, zie de OFL-bestanden), als woff2 met alleen Latijnse tekens.
- `assets/share/qrcode.min.js`: QR Code Generator van Kazuhiko Arase (MIT), voor de QR-code op de computer.
- `assets/share/uitnodiging.png`: de voorbeeldkaart van `/download`, gemaakt met dezelfde tekencode als de kaarten van de backend.
