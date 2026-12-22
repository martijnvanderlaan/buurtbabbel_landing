# buurtbabbel.app

De website van BuurtBabbel. Hostinger zet elke push naar `main` binnen ongeveer een minuut live (Git-deploy van deze repo naar `public_html`). Hostinger bouwt niets: de bouwstap draait vooraf (zie [Bouwen](#bouwen)) en de uitvoer staat in git. Wat hier staat, staat dus online.

## Pagina's

| Pad | Bestand | Wat |
|---|---|---|
| `/` | `index.html` | Homepage "Het Middelpunt" (zie [Homepage](#homepage)) |
| `/download` | `download/index.html` | Stuurt telefoons naar hun store. Geeft deel-id (`s`), buurt (`b`) en campagne door: App Store-campagnelink (`pt=122156765`, `ct`) en Play `referrer` met `bb_link`, zodat de app na installatie weet waar iemand vandaan kwam |
| `/e/<code>`, `/n/<code>` | `item.php` | Deelpagina van een gedeeld event of nieuwsbericht (zie hieronder) |
| `/privacy`, `/support`, ... | `*.html` | Vaste pagina's; `.htaccess` haalt `.html` uit de URL. `/privacy` (versie 2.3 sinds 20 december 2026) en `/account-verwijderen` moeten kloppen met de app: verwijderen gaat in de app bij Jij onder Privacy en werkt direct (`DELETE /me`) |
| `/weekoverzicht` | `weekoverzicht.html` | Aanmelden voor het weekoverzicht per mail, met een voorbeeld, hoe we kiezen en wat we bewaren (zie [Weekoverzicht](#weekoverzicht)) |
| `/weekoverzicht/bevestigen`, `/instellingen`, `/afmelden` | `weekoverzicht-*.html` | De pagina's achter de links in de mails |
| `/agenda` | `agenda.html` | Hulp bij "Zet in je agenda" en "Je plannen in je agenda" in de app: per agenda (Apple, Google, Outlook, andere) hoe je het abonnement toevoegt, uitzetten, een nieuwe link. Wat hier staat moet kloppen met de app en met `docs/agenda.md` in de app-repo; privacybeleid 2.8 verwijst ernaar |
| `/crawler` | `crawler.html` | Uitleg voor website-eigenaren over de crawler van de backend: wat hij ophaalt, hoe je hem herkent, afremt (`Crawl-delay`) of weigert (`User-agent: BuurtBabbel`). De User-Agent van de crawler verwijst naar deze pagina, dus het adres mag niet veranderen. Wat hier staat moet kloppen met de backend (`AGENTS.md`, "Crawl politeness") |

## Deellinks

Een gedeeld item is `https://buurtbabbel.app/e/<code>` (event) of `/n/<code>` (nieuws), met `?s=<deel-id>` om te tellen wat één deelactie oplevert. `<code>` is het item-id (GUID) als 22 tekens base64url; de testgevallen staan in de app-repo (`docs/share-links/code-vectors.json`).

- **Met de app** opent de link meteen het item: `.well-known/apple-app-site-association` (iOS) en `.well-known/assetlinks.json` (Android, SHA-256 van de Play-ondertekensleutel).
- **Zonder de app** toont `item.php` het item. Gegevens en voorbeeldkaart komen uit de backend: `GET https://api.buurtbabbel.app/public/items/<code>` (5 minuten in een cache in de tijdelijke map van PHP, hooguit 2.000 bestanden: `BB_CACHE_MAX_FILES` in `share/lib.php`) en `.../card.png` als `og:image`. Valt de backend weg, dan toont de pagina een algemene kaart.
- **"Bekijk in de app"** wijst op iPhone naar `open.buurtbabbel.app` (iOS opent een link naar hetzelfde domein in de browser, niet in de app) en op Android naar een `intent://`-link met de Play Store als terugval. Opent de app niet, dan stuurt `open.buurtbabbel.app` door naar de store. Dat subdomein gebruikt dezelfde map als de site; `.htaccess` stuurt alles behalve links door naar buurtbabbel.app.
- **Smart App Banner** (iPhone, Safari): de balk bovenaan geeft de app de deellink mee met `via=banner` erachter, zodat de app ziet dat de link via deze pagina kwam.
- Alle deelpagina's hebben `noindex`.
- `item.php` leest soort en code uit het pad van de aanvraag, niet uit de querystring: een eigen `?c=` of `?k=` achter de link verandert dus niets.

- **Uit het weekoverzicht** (`/e/<code>?via=mail`) staat de site van de organisator voorop, dan "Zet in je agenda" (het agendabestand van de backend, `.../event.ics`) en de app pas daarna: wie de mail leest, heeft de app vaak niet.

## Weekoverzicht

Eén keer per week een mail met wat er speelt in je buurt. Wat erin komt, hoe hij verstuurd wordt en welke routes er zijn, staat in de app-repo: `docs/weekoverzicht.md` en `docs/weekoverzicht-beheer.md`. Wat de pagina's hier beloven ("Zo kiezen we", "Wat we van je bewaren") moet daarmee kloppen.

- **Aanmelden aan of uit** beslist de backend: `GET https://api.buurtbabbel.app/email/signup`. Staat het uit, dan blijft het blok overal weg; alleen `/weekoverzicht` zegt het. Er hoeft dus niets aan de site te veranderen om te openen of te stoppen. Tijdens de proef (`reason: test`) is het blok te zien met `?proef` achter het adres; dan krijgen alleen onze eigen testadressen mail.
- **Het blok op een andere pagina** (`assets/weekoverzicht/signup.js` en `form.css`, allebei met `?v=` door `build.mjs`):

  ```html
  <div data-bb-weekoverzicht data-bb-from="buurtpagina" data-bb-place="<22 tekens>" data-bb-name="Middelland"></div>
  ```

  Met `data-bb-place` vraagt het geen postcode meer. Met `data-bb-bare` laat het zijn eigen kop en inleiding weg. Zet je het in een element met `data-bb-weekoverzicht-around` en `hidden`, dan verschijnt dat tegelijk (zo doet de homepage het). Heeft de pagina een Content-Security-Policy, geef dan `connect-src https://api.buurtbabbel.app` mee.
- **De sleutel in een link** staat achter het `#` en gaat alleen naar de backend: nooit in een adres, een meting of een log. `links.js` haalt hem meteen uit de adresbalk. Laad op deze pagina's daarom nooit `home.js` of `share.js`, die sturen het adres van de pagina mee, en niets van een ander domein (de Content-Security-Policy in `.htaccess` houdt dat ook tegen).
- **Openen verandert niets.** Virusscanners openen elke link in een mail. Bevestigen, afmelden en pauzeren gebeuren pas na een klik op een knop op de pagina.
- **Alle teksten van de drie pagina's staan in de HTML**, per stand in een `<section data-state="...">`. `qa-weekoverzicht.mjs` loopt elke stand af met een nagespeelde backend.
- **Lokaal** praten de pagina's met `http://127.0.0.1:5080` (de backend uit de app-repo).
- `/weekoverzicht` heeft `noindex` tot de mail voor iedereen opengaat.

## Homepage

Eén verhaal op scroll: heel Nederland in stippen, inzoomen op Rotterdam, de dag breekt aan bij je pin in Middelland, ringen op 250 m, 500 m en 1 km met vier bekendmakingen uit de app, dan de app zelf, reageren, delen, wat er nieuw is in de app, privacy, reviews, vragen en het logo dat het app-icoon wordt.

- **Bestanden:** `index.html` (alle tekst staat in de HTML, ook zonder JavaScript leesbaar), `assets/home/home.css` (tokens uit de app, geen Tailwind), `assets/home/home.js` (Canvas 2D, geen bibliotheken), `assets/home/data/` (de stippen).
- **Alles is echt en gedateerd.** De stippen zijn de 11.921 bekendmakingen uit het Gemeenteblad van 7 tot en met 13 december 2026. Middelland, de vier bekendmakingen, de telefoon en de weekendtips komen uit de app van dinsdag 15 december 2026; afstanden tot postcode 3021 CA, adressen zonder huisnummer. De reviews komen uit de Nederlandse App Store van 15 december; het gemiddelde staat er op verzoek van Martijn niet meer bij (20 december).
- **Nieuw in de app** (`#nieuw`, sinds versie 0.6): vier kaarten met een klein voorbeeld: bereik (1, 3, 10 en 20 km, met de namen uit de app), het afvalseintje (de echte meldingstekst), "Zet in je agenda" (met een link naar `/agenda`) en al je buurten samen. De keuzes zijn gewone keuzerondjes en de stylesheet doet de rest (`:has`), dus ze werken ook zonder JavaScript. Komt er een nieuwe versie, vervang dan de kaarten en de regel eronder.
- **Geen link naar een echt gedeeld item.** De backend gooit een event een week na afloop weg, dus zo'n link op de homepage gaat vanzelf stuk. De chat bij "Delen" is daarom alleen een plaatje.
- **Beweging uit:** de knop in de balk en onderaan (en de systeeminstelling "minder beweging") maken van het verhaal stilstaande scènes met een korte overgang. De keuze wordt niet bewaard: de privacytekst zegt dat de site niets op je toestel zet.
- **Zuinig:** zonder scrollen tekent de pagina 30 keer per seconde, met Beweging uit alleen als er iets verandert.
- **Opnemen:** met `?rec=1` start de lus niet en zet de pagina `window.__bb` klaar (`story(p, T)`, `finale(q, T)`, `phone()`, `chrome(...)`), zodat een video beeld voor beeld kan worden gemaakt. Met `?rec` wordt er ook niets gemeten.

### De stippen vernieuwen

```sh
python3 tools/data/koop_week.py 2026-12-07   # maandag van de week; schrijft assets/home/data/week.json
python3 tools/data/kaart.py                  # stadskaart en de vier bekendmakingen; schrijft assets/home/data/stad.json
cd tools/site && npm run build               # nieuwe versienummers
```

`koop_week.py` haalt de week op via de open SRU-zoekdienst van overheid.nl (Gemeenteblad, CC-0) en slaat alleen afgeronde punten op (100 m). `kaart.py` haalt gebouwen en water uit BRT TOP10NL van PDOK (© Kadaster, CC-BY 4.0). Pas na een nieuwe week ook de getallen en datums in `index.html` aan (teller, bijschriften, `data-count`).

## Meten

`assets/share/share.js` stuurt `$pageview` en `web_cta_clicked` (welke knop) naar PostHog (EU, project 213008), met `share_id`, `item_kind`, `platform` en `page` (`share_item`, `open_fallback`, `download`). Zonder cookies en zonder local storage: elke paginaweergave krijgt een eigen willekeurig id en er ontstaat geen persoonsprofiel. De sleutel in de pagina is de publieke projectsleutel, dezelfde als in de app.

De homepage (`assets/home/home.js`) meet op dezelfde manier, met `page: home`: `$pageview`, `web_cta_clicked` (`cta`: `bar`, `hero`, `float`, `finale`, `finale_qr`, `agenda_help`, `weekoverzicht`; `store`), `scene_viewed` (`hero`, `zoom`, `om_de_hoek`, `app_vandaag`, `app_om_de_hoek`, `app_weekend`, `reageren`, `delen`, `nieuw`, `anoniem`, `reviews`, `weekoverzicht`, `vragen`, `download`), `motion_toggled` en `web_demo_tapped` (`ik_ga`, `reaction`, `reach`, `buurten`). Bij `reaction`, `reach` en `buurten` sturen we niet mee wat iemand koos: de pagina zegt dat we een reactie in het voorbeeld niet bewaren. Er wordt alleen gemeten op buurtbabbel.app zelf, dus niet op een preview of lokaal. De storeknoppen hebben eigen campagnes (`ct=home-hero`, `home-float`, `home-finale` en `utm_campaign` voor Play), en de QR-code op de computer gaat naar `/download?utm_source=website&utm_medium=qr&utm_campaign=home-qr`.

Het weekoverzicht (`assets/weekoverzicht/api.js`) meet ook zo, met `page`: `weekoverzicht`, `weekoverzicht_bevestigen`, `_instellingen` of `_afmelden`, en het adres altijd zonder `?` en `#`. Het blok stuurt `weekoverzicht_place` (`result`: `enough`, `too_little` of een foutcode), `weekoverzicht_form_error` (`field`) en `weekoverzicht_requested`, met `from` (de pagina waar het blok staat); wie zich afmeldt, kan een reden aantikken (`weekoverzicht_left`, `reason`). Nooit een adres, postcode of plaats. De deelpagina geeft `via: mail` mee als iemand uit de mail komt. Hoeveel mensen bevestigen en afmelden, telt de backend.

## Huisstijl

Hoofdkleur is zeegroen diep `#0B7670`, gelijk aan de app (sinds 15 december 2026). Vlakken met witte tekst gebruiken `#0B7670` (5,5:1), links en tekst op licht `#04615C`, het beeldmerk op donker `#31BFB6`. Tekst is `#0C1819` op papier `#F2F5F5`. Letters: Gabarito voor koppen en het woordmerk, Figtree voor tekst.

- De kleuren staan in `tools/site/tailwind.config.cjs` (losse pagina's), in de variabelen bovenin `assets/home/home.css` (homepage) en in `assets/share/share.css` (deelpagina's, met een donkere variant).
- `og-image.png` (voorbeeld bij een gedeelde link naar de homepage) is een schermafbeelding van de hero op 1440 px breed zonder menubalk, verkleind naar 1200×630.

## Bouwen

```sh
cd tools/site
npm ci
npm run build   # Tailwind voor de losse pagina's, QR-code, versienummers (?v=) op CSS, JS en data
npm run check   # hetzelfde, en faalt als iets niet gebouwd is of een pagina naar een ontbrekend bestand wijst
```

Commit de uitvoer (`assets/css/tailwind.css`, `assets/home/qr-download.svg` en de versienummers in de pagina's). Hostinger serveert de repo zoals hij is. Er laadt geen enkele pagina meer iets van een CDN of Google Fonts; `npm run check` bewaakt dat.

## Lokaal bekijken en controleren

```sh
BB_API_BASE=https://api.buurtbabbel.app php -S 127.0.0.1:8123 -t . tools/site/router.php
# open http://127.0.0.1:8123/ of http://127.0.0.1:8123/e/<code>

cd tools/site && CHROME_PATH=/usr/bin/google-chrome node qa.mjs
```

`router.php` doet lokaal wat `.htaccess` op Hostinger doet. `.htaccess` zelf doet meer: verborgen bestanden en mappen (`.git`, `.gitignore`, `.github`) zijn dicht, alleen `.well-known` blijft open; een onbekend pad onder een bestaande pagina (`/privacy/x`) geeft "niet gevonden"; en de gewone pagina's krijgen vaste beveiligingsheaders (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`). Wie die regels verandert, test ze in een echte Apache of op een preview, want `router.php` kent ze niet. `qa.mjs` draait axe (WCAG 2.2 AA) op alle pagina's, op computer- en telefoonbreedte, met en zonder Beweging uit, en faalt ook op fouten in de console. Elke stand van het weekoverzicht komt daar licht en donker bij (alleen die: `PAGES=/weekoverzicht`). De teksten in het verhaal worden getoetst op het moment dat ze in beeld staan. De GitHub Action `Site` draait `npm run check` en `qa.mjs` bij elke pull request. Elke pull request krijgt ook een preview op Vercel (achter de Vercel-login van het team); `vercel.json` zorgt daar voor dezelfde nette adressen als `.htaccess`. Deellinks (`/e/`, `/n/`, PHP) werken alleen op Hostinger.

## Live zetten

Hostinger zet `main` binnen een minuut live. Werk daarom op een branch en merge met een merge-commit als `npm run check`, `qa.mjs` en de GitHub Action groen zijn. Kijk daarna op buurtbabbel.app naar de homepage, `/download` en een deellink, en in PostHog of `$pageview` met `page: home` binnenkomt.

De homepage "Het Middelpunt" staat live sinds 15 december 2026 (privacytekst 2.2 gaat op dezelfde dag in). Sinds 20 december 2026 (app-versie 0.6): privacytekst 2.3, het blok "Nieuw in de app" en één contactadres op alle pagina's, `contact@buurtbabbel.app` (keuze van Martijn; op buurtbabbel.nl komt geen mail aan). Terug naar de vorige versie: `git revert -m 1 <merge-commit>` op `main` en pushen.

## Herkomst van bestanden

- `assets/fonts/`: Gabarito en Figtree (SIL Open Font License, zie de OFL-bestanden), als woff2 met alleen Latijnse tekens. De gewichten die de site gebruikt, maak je opnieuw met `python3 tools/fonts/subset.py <map met de TTF's uit de app>` (zelfde tekenset als de bestaande bestanden).
- `assets/share/qrcode.min.js`: QR Code Generator van Kazuhiko Arase (MIT), voor de QR-code op de computer.
- `assets/share/uitnodiging.png`: de voorbeeldkaart van `/download`, gemaakt met dezelfde tekencode als de kaarten van de backend.
- `assets/home/data/week.json`: bekendmakingen uit het Gemeenteblad via overheid.nl (CC-0), alleen een afgerond punt per bekendmaking.
- `assets/home/data/stad.json`: gebouwen en water rond Middelland uit BRT TOP10NL (PDOK, © Kadaster, CC-BY 4.0); de bron staat ook onderaan de homepage.
- `assets/home/img/deelkaart-kerstborrel.webp`: de echte deelkaart van de backend voor "Kerstborrel bij de buurtboom".
- Iconen op de homepage: Lucide (ISC), als inline SVG.
