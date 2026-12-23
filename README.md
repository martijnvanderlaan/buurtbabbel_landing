# buurtbabbel.app

De website van BuurtBabbel. Hostinger zet elke push naar `main` binnen ongeveer een minuut live (Git-deploy van deze repo naar `public_html`). Hostinger bouwt niets: de bouwstap draait vooraf (zie [Bouwen](#bouwen)) en de uitvoer staat in git. Wat hier staat, staat dus online.

## Pagina's

| Pad | Bestand | Wat |
|---|---|---|
| `/` | `index.html` | Homepage "Het Middelpunt" (zie [Homepage](#homepage)) |
| `/download` | `download/index.html` | Stuurt telefoons naar hun store. Geeft deel-id (`s`), buurt (`b`) en campagne door: App Store-campagnelink (`pt=122156765`, `ct`) en Play `referrer` met `bb_link`, zodat de app na installatie weet waar iemand vandaan kwam |
| `/e/<code>`, `/n/<code>` | `item.php` | Deelpagina van een gedeeld event of nieuwsbericht (zie hieronder) |
| `/<gemeente>`, `/<gemeente>/<plaats of wijk>` | `plaats.php` | Buurtpagina: wat er te doen is, het nieuws en de bekendmakingen van één plek (zie [Buurtpagina's](#buurtpaginas)) |
| `/<plek>/delen`, `/<plek>/poster` | `plaats.php` | Een plek delen: teksten voor de buurtapp, een groep of een eigen site, en een poster om te printen (zie [Delen](#delen)) |
| `/in-de-buurt` | `in-de-buurt.php` | Zoek je stad, dorp, wijk of postcode; alle gemeenten per provincie |
| `/bronnen` | `bronnen.html` | Waar alles vandaan komt en onder welke licentie, wat we weglaten, en hoe je iets laat weghalen (`#weghalen`). De buurtpagina's, `/privacy` en `/crawler` verwijzen ernaar. Wat hier beloofd wordt (weg binnen twee werkdagen) doet de backend met `docs/removals.md` in de app-repo |
| `/sitemap.xml` | `sitemap.php` | Wat zoekmachines mogen tonen: de vaste pagina's en de buurtpagina's die open zijn |
| elk ander adres | `niet-gevonden.php` | 404 in het Nederlands, met zoeken op plek |
| `/privacy`, `/support`, ... | `*.html` | Vaste pagina's; `.htaccess` haalt `.html` uit de URL. `/privacy` (versie 2.4 sinds 23 december 2026) en `/account-verwijderen` moeten kloppen met de app: verwijderen gaat in de app bij Jij onder Privacy en werkt direct (`DELETE /me`) |
| `/adverteren` | `adverteren.html` | Voorlopig verborgen sinds 23 december 2026: het adres stuurt door naar de homepage en niets verwijst ernaar. Terugzetten: haal de regel met `adverteren` uit `.htaccess` en `tools/site/router.php`, zet `<a href="/adverteren">Adverteren</a>` terug onderaan `index.html`, zet `/adverteren` in `qa.mjs` weer bij `pages` en haal de drie regels uit `qa-routes.mjs`. Kijk dan eerst of de tekst klopt, vooral "meer dan 100.000 buren" |
| `/weekoverzicht` | `weekoverzicht.html` | Aanmelden voor het weekoverzicht per mail, met een voorbeeld, hoe we kiezen en wat we bewaren (zie [Weekoverzicht](#weekoverzicht)) |
| `/weekoverzicht/bevestigen`, `/instellingen`, `/afmelden` | `weekoverzicht-*.html` | De pagina's achter de links in de mails |
| `/agenda` | `agenda.html` | Hulp bij "Zet in je agenda" en "Je plannen in je agenda" in de app: per agenda (Apple, Google, Outlook, andere) hoe je het abonnement toevoegt, uitzetten, een nieuwe link. Wat hier staat moet kloppen met de app en met `docs/agenda.md` in de app-repo; privacybeleid 2.8 verwijst ernaar |
| `/crawler` | `crawler.html` | Uitleg voor website-eigenaren over de crawler van de backend: wat hij ophaalt, hoe je hem herkent, afremt (`Crawl-delay`) of weigert (`User-agent: BuurtBabbel`). De User-Agent van de crawler verwijst naar deze pagina, dus het adres mag niet veranderen. Wat hier staat moet kloppen met de backend (`AGENTS.md`, "Crawl politeness") |

## Deellinks

Een gedeeld item is `https://buurtbabbel.app/e/<code>` (event) of `/n/<code>` (nieuws), met `?s=<deel-id>` om te tellen wat één deelactie oplevert. `<code>` is het item-id (GUID) als 22 tekens base64url; de testgevallen staan in de app-repo (`docs/share-links/code-vectors.json`).

- **Met de app** opent de link meteen het item: `.well-known/apple-app-site-association` (iOS) en `.well-known/assetlinks.json` (Android, SHA-256 van de Play-ondertekensleutel).
- **Zonder de app** toont `item.php` het item. Gegevens en voorbeeldkaart komen uit de backend: `GET https://api.buurtbabbel.app/public/items/<code>` (5 minuten in een cache in de tijdelijke map van PHP, hooguit 2.000 bestanden: `BB_CACHE_MAX_FILES` in `share/lib.php`) en `.../card.png` als `og:image`. Valt de backend weg, bijvoorbeeld in de minuut dat er een nieuwe versie live gaat, dan toont de pagina de bewaarde kopie (tot zes uur oud), en anders een algemene kaart.
- **Verder in de buurt:** weten we bij welke plek het item hoort, dan wijst de pagina door naar de buurtpagina van die plek. Zijn er twee plekken met die naam (Bergen), dan liever geen link dan de verkeerde.
- **"Bekijk in de app"** wijst op iPhone naar `open.buurtbabbel.app` (iOS opent een link naar hetzelfde domein in de browser, niet in de app) en op Android naar een `intent://`-link met de Play Store als terugval. Opent de app niet, dan stuurt `open.buurtbabbel.app` door naar de store. Dat subdomein gebruikt dezelfde map als de site; `.htaccess` stuurt alles behalve links door naar buurtbabbel.app.
- **Smart App Banner** (iPhone, Safari): de balk bovenaan geeft de app de deellink mee met `via=banner` erachter, zodat de app ziet dat de link via deze pagina kwam.
- Alle deelpagina's hebben `noindex`.
- `item.php` leest soort en code uit het pad van de aanvraag, niet uit de querystring: een eigen `?c=` of `?k=` achter de link verandert dus niets.

- **Uit het weekoverzicht** (`/e/<code>?via=mail`) staat de site van de organisator voorop, dan "Zet in je agenda" (het agendabestand van de backend, `.../event.ics`) en de app pas daarna: wie de mail leest, heeft de app vaak niet. Andere bezoekers zien onder de knoppen een link naar het weekoverzicht.

## Buurtpagina's

Eén pagina per gemeente (341), plaats (362) en wijk (64, alle in Rotterdam): `/schiedam`, `/haarlemmermeer/hoofddorp`, `/rotterdam/middelland`. Zonder app en zonder account te lezen, ook zonder JavaScript. De backend bepaalt wat er op staat: `GET https://api.buurtbabbel.app/public/places/<plek>`, beschreven in `docs/buurtpaginas.md` in de app-repo. De site bepaalt hoe het eruitziet, welke dagwoorden erbij horen en wat er intussen voorbij is.

- **Bestanden:** `plaats.php` (het adres), `places/lib.php` (de lijst, het zoeken en de kopie van de backend), `places/page.php` (welke blokken, op welke volgorde; zonder HTML), `places/html.php` (de HTML) en `assets/places/` (stijl, script, tekeningen). De map `places/` is niet op te vragen.
- **Welke plekken er zijn** staat in `places/catalogus.php`; het adres van een bezoeker wordt daarin opgezocht en komt nooit zelf in de pagina. Een andere schrijfwijze (`/Den%20Haag`, `/middelland`) gaat met een 301 naar het vaste adres. Oude namen en opgeheven gemeenten staan met de hand in `places/omleidingen.php`.
- **Als de backend niet antwoordt:** elke pagina heeft een kopie in de tijdelijke map van PHP. Vijf minuten is die vers, tot 48 uur daarna tonen we hem met de regel "Deze lijst is van ...". Is er geen kopie, dan is het een 503 en nooit een 404 of `noindex`: anders vergeet Google de pagina. Dat gebeurt vooral in de minuut na een nieuwe versie van de backend; `places.js` vraagt het dan elke tien seconden na en laadt de pagina zodra hij er is. Na een storing vraagt niemand de backend tien seconden lang iets, en bij drukte vraagt één bezoeker het voor iedereen.
- **Dicht of open voor Google** beslist de backend, per plek (`Data/public-places-open.tsv` in de app-repo). Dicht betekent `noindex` en niet in de sitemap; de pagina zelf werkt gewoon.
- **Search Console** (wat Google met de pagina's doet): eigendom is bewezen met de regel `google-site-verification` in `index.html`. Gaat die weg, dan houden de cijfers op.
- **Noodstop:** `BB_PLACES_ON` in `places/lib.php` op `false` haalt alle buurtpagina's, `/in-de-buurt` en de regels in de sitemap weg.
- **Bekendmakingen** staan er in gewone woorden, met alleen de straat. Ze komen niet in het stukje tekst dat een zoekmachine toont (`data-nosnippet`), niet in de gegevens voor zoekmachines en niet op een deelkaart.
- **Zoeken** gaat op de naam van een plek, op een van de 1.913 dorpen zonder eigen pagina, op postcode en op 5.958 wijken zonder eigen pagina ("De Pijp", "Leidsche Rijn"). Die laatste komen pas als geen plek zo begint, en wijzen naar hun plaats of gemeente. `bb_search` doet het op de server, `places.js` terwijl je typt; ze gebruiken dezelfde lijsten in `assets/places/`. Van een postcode gaan alleen de cijfers naar de server.
- **Vakanties** ("Kerstvakantie met kinderen") staan in `BB_HOLIDAYS` in `places/page.php`. Vul ze elk jaar aan met de weken waarin het hele land vrij is.

### Delen

Onder "Deel deze pagina" staat een link naar `/<plek>/delen` (`places/delen.php`, `assets/places/kit.css`). Daar staan een bericht voor de buurtapp, een tekst voor een Facebookgroep, een link voor een eigen site en de poster (`/<plek>/poster`).

- **De poster** noemt geen dagen, aantallen of activiteiten van een ander, want hij hangt maanden. A4 is om op te hangen, A5 (`?formaat=a5`) om uit te delen, en `?inkt=zuinig` heeft geen groot kleurvlak. De browser maakt er een vel van: `--u` in `kit.css` is op het scherm een deel van de breedte en op papier een millimeter. De letters van de vraag zijn zo groot als past (`bb_poster_size`), bij de meeste plekken met hoofdletters van 2 cm.
- **Het adres om over te typen** is alleen de naam (`buurtbabbel.app/middelland`) als er maar één plek zo heet.
- **Onderaan staat altijd** van wie de poster is en waar de kaart vandaan komt. Dat moet: laat het niet weg.
- **Elke link zegt langs welke weg iemand komt:** `?via=buurtapp`, `facebook`, `mail`, `site`, `poster` of `flyer` (A5).
- De kaart die een chat bij een link toont, tekent de backend: `GET .../public/places/<plek>/card.png`.
- Deze pagina's hebben `noindex` en vragen de backend niets.

### De plekken vernieuwen

Elk jaar in januari, als er gemeenten samengaan. Eerst de lijst in de app-repo (`backend/src/BuurtBabbel.Application/Data/public-places.tsv`), dan hier:

```sh
node tools/places/maak.mjs <app-repo>/backend/src/BuurtBabbel.Application/Data
node tools/places/zoeken.mjs <app-repo>/backend/src/BuurtBabbel.Application/Data
cd tools/site && npm run build && php test-places.php
```

Het eerste schrijft `places/catalogus.php`, `places/dorpen.php` (1.913 dorpen zonder eigen pagina, voor het zoeken), `assets/places/plekken.json` (voor het meezoeken) en een tekening per plek in `assets/places/vorm/`. Het tweede schrijft `assets/places/postcodes.json` en `assets/places/wijken.json`. Zet een opgeheven gemeente daarna in `places/omleidingen.php`.

## Weekoverzicht

Eén keer per week een mail met wat er speelt in je buurt. Wat erin komt, hoe hij verstuurd wordt en welke routes er zijn, staat in de app-repo: `docs/weekoverzicht.md` en `docs/weekoverzicht-beheer.md`. Wat de pagina's hier beloven ("Zo kiezen we", "Wat we van je bewaren") moet daarmee kloppen.

- **Aanmelden aan of uit** beslist de backend: `GET https://api.buurtbabbel.app/email/signup`. Staat het uit, dan blijft het blok overal weg; alleen `/weekoverzicht` zegt het. Er hoeft dus niets aan de site te veranderen om te openen of te stoppen. Tijdens de proef (`reason: test`) is het blok te zien met `?proef` achter het adres; dan krijgen alleen onze eigen testadressen mail.
- **Het blok op een andere pagina** (`assets/weekoverzicht/signup.js` en `form.css`, allebei met `?v=` door `build.mjs`):

  ```html
  <div data-bb-weekoverzicht data-bb-from="buurtpagina" data-bb-place="<22 tekens>" data-bb-name="Middelland"></div>
  ```

  Met `data-bb-place` vraagt het geen postcode meer. Met `data-bb-bare` laat het zijn eigen kop en inleiding weg. Zet je het in een element met `data-bb-weekoverzicht-around` en `hidden`, dan verschijnt dat tegelijk (zo doet de homepage het). Heeft de pagina een Content-Security-Policy, geef dan `connect-src https://api.buurtbabbel.app` mee.
- **Uit de app** komt iemand binnen op `/weekoverzicht#van=app&buurt=<22 tekens>` (de buurt die hij daar volgt, als code zoals in een deellink): het formulier vraagt dan geen postcode en telt de aanmelding bij `app`. Het staat achter het `#` omdat een browser dat nergens heen stuurt, en de pagina haalt het meteen uit de adresbalk. Er gaat niets mee over het account in de app. Tikt iemand later nog eens op die regel, dan hergebruikt Safari het tabblad en verandert alleen het deel achter het `#`; de pagina laadt dan opnieuw, anders bleef de vorige buurt staan.
- **De sleutel in een link** staat achter het `#` en gaat alleen naar de backend: nooit in een adres, een meting of een log. `links.js` haalt hem meteen uit de adresbalk. Laad op deze pagina's daarom geen andere scripts dan die van het weekoverzicht, dus ook niet `home.js` of `share.js`, en niets van een ander domein (de Content-Security-Policy in `.htaccess` houdt dat ook tegen).
- **Openen verandert niets.** Virusscanners openen elke link in een mail. Bevestigen, afmelden en pauzeren gebeuren pas na een klik op een knop op de pagina.
- **Alle teksten van de drie pagina's staan in de HTML**, per stand in een `<section data-state="...">`. `qa-weekoverzicht.mjs` loopt elke stand af met een nagespeelde backend.
- **Lokaal** praten de pagina's met `http://127.0.0.1:5080` (de backend uit de app-repo).
- **Voor wie de pagina hoort in plaats van ziet:** na een klik komt er een ander deel in beeld en gaat de aandacht daarheen. Doe dat altijd met `turnTo` in `api.js`, nooit met een losse `hidden` en `focus()`: dan blijft een schermlezer stil. Nagelopen op 23 december 2026 met Orca (Firefox en Chrome) en VoiceOver (Safari). `qa.mjs` hoort dit niet, dus luister na een grote wijziging opnieuw.
- **Eerlijk vooraf**: na de postcode zegt het blok wat er deze week is, hoeveel daarvan in de eigen plaats (`eventsInTown`), en of dat genoeg is voor een mail. In vier van de tien plaatsen weten we zelf niets te doen; dan staat dat er.
- **Het voorbeeld** op `/weekoverzicht` is een echte mail, iets ingekort. Ververs het vlak voor de opening en daarna een paar keer per jaar, met de voorvertoning uit `docs/weekoverzicht-beheer.md`. Neem geen krantenkoppen over.
- `/weekoverzicht` staat in de sitemap sinds de mail voor iedereen openging (januari 2027). De drie pagina's achter de links in de mail houden `noindex`.

## Homepage

Eén verhaal op scroll: heel Nederland in stippen, inzoomen op Rotterdam, de dag breekt aan bij je pin in Middelland, ringen op 250 m, 500 m en 1 km met vier bekendmakingen uit de app, dan de app zelf, reageren, delen, wat er nieuw is in de app, privacy, reviews, vragen en het logo dat het app-icoon wordt.

- **Bestanden:** `index.html` (alle tekst staat in de HTML, ook zonder JavaScript leesbaar), `assets/home/home.css` (tokens uit de app, geen Tailwind), `assets/home/home.js` (Canvas 2D, geen bibliotheken), `assets/home/data/` (de stippen).
- **Alles is echt en gedateerd.** De stippen zijn de 11.921 bekendmakingen uit het Gemeenteblad van 7 tot en met 13 december 2026. Middelland, de vier bekendmakingen, de telefoon en de weekendtips komen uit de app van dinsdag 15 december 2026; afstanden tot postcode 3021 CA, adressen zonder huisnummer. De reviews komen uit de Nederlandse App Store van 15 december; het gemiddelde staat er op verzoek van Martijn niet meer bij (20 december).
- **Nieuw in de app** (`#nieuw`, sinds versie 0.6): vier kaarten met een klein voorbeeld: bereik (1, 3, 10 en 20 km, met de namen uit de app), het afvalseintje (de echte meldingstekst), "Zet in je agenda" (met een link naar `/agenda`) en al je buurten samen. De keuzes zijn gewone keuzerondjes en de stylesheet doet de rest (`:has`), dus ze werken ook zonder JavaScript. Komt er een nieuwe versie, vervang dan de kaarten en de regel eronder.
- **Geen link naar een echt gedeeld item.** De backend gooit een event een week na afloop weg, dus zo'n link op de homepage gaat vanzelf stuk. De chat bij "Delen" is daarom alleen een plaatje.
- **En bij jou?** (`#jouw-buurt`): zoeken op stad, dorp, wijk of postcode, met hetzelfde formulier en script als `/in-de-buurt`.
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

`assets/share/share.js` stuurt `$pageview` en `web_cta_clicked` (welke knop) naar PostHog (EU, project 213008), met `share_id`, `item_kind`, `platform` en `page` (`share_item`, `open_fallback`, `download`, `plaats`, `plaats_storing`, `delen`, `poster`, `in_de_buurt`, `niet_gevonden`). Zonder cookies en zonder local storage: elke paginaweergave krijgt een eigen willekeurig id en er ontstaat geen persoonsprofiel. Van het adres gaat alleen het pad mee en van de vorige site alleen de naam; dat belooft privacybeleid 2.7. De sleutel in de pagina is de publieke projectsleutel, dezelfde als in de app.

Een link met `?via=<kanaal>` erachter telt mee als `via`: `deel` (de knop op de pagina), `buurtapp`, `facebook`, `mail`, `site`, `poster` en `flyer` (zie [Delen](#delen)). De buurtpagina's geven ook `place` (het pad) en `place_kind` (`gemeente`, `plaats`, `wijk`) mee, en `place_row_opened` als iemand een regel opent, met `block` (in welk blok) en `target_host` (naar welke site), dus niet wélke activiteit. Hun knoppen (`cta`): `open_app_top`, `follow_place`, `app_store`, `play_store`, `share_page`, `near_me`, `tip`, `correction`; op `/delen` en `/poster` `share_whatsapp`, `share_mail`, `copy_buurtapp`, `copy_facebook`, `copy_site`, `poster_open` en `poster_print`; op de deelpagina `place_page`, `place_search` en `weekoverzicht`.

De homepage (`assets/home/home.js`) meet op dezelfde manier, met `page: home`: `$pageview`, `web_cta_clicked` (`cta`: `bar`, `nav_buurt`, `hero`, `hero_buurt`, `float`, `finale`, `finale_qr`, `agenda_help`, `weekoverzicht`; `store`), `scene_viewed` (`hero`, `zoom`, `om_de_hoek`, `jouw_buurt`, `app_vandaag`, `app_om_de_hoek`, `app_weekend`, `reageren`, `delen`, `nieuw`, `anoniem`, `reviews`, `weekoverzicht`, `vragen`, `download`), `motion_toggled` en `web_demo_tapped` (`ik_ga`, `reaction`, `reach`, `buurten`). Bij `reaction`, `reach` en `buurten` sturen we niet mee wat iemand koos: de pagina zegt dat we een reactie in het voorbeeld niet bewaren. Er wordt alleen gemeten op buurtbabbel.app zelf, dus niet op een preview of lokaal. De storeknoppen hebben eigen campagnes (`ct=home-hero`, `home-float`, `home-finale` en `utm_campaign` voor Play), en de QR-code op de computer gaat naar `/download?utm_source=website&utm_medium=qr&utm_campaign=home-qr`.

Het weekoverzicht (`assets/weekoverzicht/api.js`) meet ook zo, met `page`: `weekoverzicht`, `weekoverzicht_bevestigen`, `_instellingen` of `_afmelden`, en het adres altijd zonder `?` en `#`. Het blok stuurt `weekoverzicht_place` (`result`: `enough`, `too_little` of een foutcode), `weekoverzicht_form_error` (`field`) en `weekoverzicht_requested`, met `from` (de pagina waar het blok staat); wie zich afmeldt, kan een reden aantikken (`weekoverzicht_left`, `reason`). Nooit een adres, postcode of plaats. De deelpagina geeft `via: mail` mee als iemand uit de mail komt. Hoeveel mensen bevestigen en afmelden, telt de backend.

## Huisstijl

Hoofdkleur is zeegroen diep `#0B7670`, gelijk aan de app (sinds 15 december 2026). Vlakken met witte tekst gebruiken `#0B7670` (5,5:1), links en tekst op licht `#04615C`, het beeldmerk op donker `#31BFB6`. Tekst is `#0C1819` op papier `#F2F5F5`. Letters: Gabarito voor koppen en het woordmerk, Figtree voor tekst.

- De kleuren staan in `tools/site/tailwind.config.cjs` (losse pagina's), in de variabelen bovenin `assets/home/home.css` (homepage), `assets/share/share.css` (deelpagina's) en `assets/places/places.css` (buurtpagina's); die laatste twee hebben ook een donkere variant.
- `og-image.png` (voorbeeld bij een gedeelde link naar de homepage) is een schermafbeelding van de hero op 1440 px breed zonder menubalk, verkleind naar 1200×630.

## Bouwen

```sh
cd tools/site
npm ci
npm run build   # Tailwind voor de losse pagina's, QR-code, versienummers (?v=) op CSS, JS, data en tekeningen
npm run check   # hetzelfde, en faalt als iets niet gebouwd is of een pagina naar een ontbrekend bestand wijst
```

Commit de uitvoer (`assets/css/tailwind.css`, `assets/home/qr-download.svg` en de versienummers in de pagina's). Hostinger serveert de repo zoals hij is. Er laadt geen enkele pagina meer iets van een CDN of Google Fonts; `npm run check` bewaakt dat.

## Lokaal bekijken en controleren

```sh
# met de echte backend
php -S 127.0.0.1:8123 -t . tools/site/router.php
# of zonder: een nagemaakte backend met verzonnen activiteiten rond vandaag
node tools/site/fake-backend.mjs 8101 &
BB_API_BASE=http://127.0.0.1:8101 php -S 127.0.0.1:8123 -t . tools/site/router.php
# open http://127.0.0.1:8123/, /schiedam of /e/<code>
```

`BB_NOW="2027-03-05 17:30"` zet op die server de klok van de buurtpagina's, om te zien wat er op een ander moment staat. De controles:

| Wat | Hoe |
|---|---|
| Alles gebouwd, elk bestand bestaat | `cd tools/site && npm run check` |
| Wat er op welk moment op een buurtpagina staat, het zoeken, de lijst met plekken | `php tools/site/test-places.php` |
| Elk soort adres op een echte Apache: omleidingen, dichte mappen, headers, `www.` en `open.` | `tools/site/apache.sh 8124` en `BASE_URL=http://127.0.0.1:8124 node tools/site/qa-routes.mjs` |
| Hetzelfde op de site zelf, na het live zetten | `BASE_URL=https://buurtbabbel.app node tools/site/qa-routes.mjs` |
| Toegankelijkheid (axe, WCAG 2.2 AA) en fouten in de console, op elke pagina | `cd tools/site && CHROME_PATH=/usr/bin/google-chrome node qa.mjs`, met daarnaast de server hierboven |

`qa.mjs` kijkt op computer- en telefoonbreedte, met en zonder Beweging uit; de teksten in het verhaal worden getoetst op het moment dat ze in beeld staan. Elke stand van het weekoverzicht en elke soort buurtpagina komt daar licht en donker bij. De buurtpagina's toetst hij met een eigen server op een vaste dag: ook op 320 pixels, met de tekst twee keer zo groot, zonder JavaScript en met een kapotte backend. Eén onderdeel: `PAGES=/privacy,/bronnen`, `PAGES=/weekoverzicht` of `PAGES=/in-de-buurt`.

`router.php` doet lokaal ongeveer wat `.htaccess` op Hostinger doet, maar leest het bestand niet. Wie een regel in `.htaccess` verandert, past ook `router.php` aan en test met `apache.sh`. De GitHub Action `Site` draait alles bij elke pull request. Elke pull request krijgt ook een preview op Vercel (achter de Vercel-login van het team); `vercel.json` zorgt daar voor dezelfde nette adressen als `.htaccess`. Alles met PHP (deellinks, buurtpagina's, 404) werkt alleen op Hostinger.

## Live zetten

Hostinger zet `main` binnen een minuut live. Werk daarom op een branch en merge met een merge-commit als de GitHub Action groen is. Draai daarna `qa-routes.mjs` op buurtbabbel.app, kijk naar de homepage, een buurtpagina, `/download` en een deellink, en in PostHog of `$pageview` met `page: home` binnenkomt. Bestanden in `assets/` staan een week in de browser van een bezoeker: een nieuw versienummer (`npm run build`) is dus nodig om een wijziging te laten zien.

De homepage "Het Middelpunt" staat live sinds 15 december 2026 (privacytekst 2.2 gaat op dezelfde dag in). Sinds 20 december 2026 (app-versie 0.6): privacytekst 2.3, het blok "Nieuw in de app" en één contactadres op alle pagina's, `contact@buurtbabbel.app` (keuze van Martijn; op buurtbabbel.nl komt geen mail aan). Sinds 23 december 2026: de buurtpagina's, `/bronnen`, privacytekst 2.4 en één adres voor de site (`www.` gaat naar `buurtbabbel.app`). Terug naar de vorige versie: `git revert -m 1 <merge-commit>` op `main` en pushen.

## Herkomst van bestanden

- `assets/fonts/`: Gabarito en Figtree (SIL Open Font License, zie de OFL-bestanden), als woff2 met alleen Latijnse tekens. De gewichten die de site gebruikt, maak je opnieuw met `python3 tools/fonts/subset.py <map met de TTF's uit de app>` (zelfde tekenset als de bestaande bestanden).
- `assets/share/qrcode.min.js`: QR Code Generator van Kazuhiko Arase (MIT), voor de QR-code op de computer.
- `assets/share/uitnodiging.png`: de voorbeeldkaart van `/download`, gemaakt met dezelfde tekencode als de kaarten van de backend.
- `assets/weekoverzicht/delen.png`: de voorbeeldkaart van `/weekoverzicht`, een schermafbeelding van `tools/site/src/weekoverzicht-delen.html` op 1200 bij 630 pixels, teruggebracht naar 128 kleuren.
- `assets/home/data/week.json`: bekendmakingen uit het Gemeenteblad via overheid.nl (CC-0), alleen een afgerond punt per bekendmaking.
- `assets/home/data/stad.json`: gebouwen en water rond Middelland uit BRT TOP10NL (PDOK, © Kadaster, CC-BY 4.0); de bron staat ook onderaan de homepage.
- `assets/home/img/deelkaart-kerstborrel.webp`: de echte deelkaart van de backend voor "Kerstborrel bij de buurtboom".
- `assets/places/vorm/`: de tekening van elke plek tussen zijn buren, uit de gemeenten van 2026 en de wijken en buurten van 2025 (CBS en Kadaster, via PDOK, CC BY 4.0), door ons vereenvoudigd. De vermelding staat onderaan elke buurtpagina en op `/bronnen`.
- `assets/places/postcodes.json`, `assets/places/wijken.json`: alle adressen van Nederland met hun buurt, wijk en gemeente (CBS, 1 augustus 2026, CC BY 4.0), samengevat door `tools/places/zoeken.mjs`. De vermelding staat op `/bronnen`.
- `places/catalogus.php`, `places/dorpen.php`, `assets/places/plekken.json`: namen en middelpunten uit CBS en BAG (via PDOK), gemaakt door `tools/places/maak.mjs`.
- Iconen op de homepage: Lucide (ISC), als inline SVG.
