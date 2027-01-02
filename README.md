# buurtbabbel.app

De website van BuurtBabbel. Hostinger zet elke push naar `main` binnen ongeveer een minuut live (Git-deploy van deze repo naar `public_html`). Hostinger bouwt niets: de bouwstap draait vooraf (zie [Bouwen](#bouwen)) en de uitvoer staat in git. Wat hier staat, staat dus online.

## Pagina's

| Pad | Bestand | Wat |
|---|---|---|
| `/` | `index.html` | Homepage (zie [Homepage](#homepage)) |
| `/app` | `app.html` | De hele app: filmpjes, schermen, wat je zelf kunt proberen (zie [De grote pagina's](#de-grote-paginas)) |
| `/activiteiten` | `activiteiten.php` | Kies je plek, een soort of alleen wat gratis is, en zie wat er te doen is, met het beste van dit weekend in de gemeenten die open zijn voor Google (`places/weekend.php`) |
| `/buurtnieuws` | `buurtnieuws.html` | Waar het nieuws vandaan komt, hoe kort je het leest en wanneer je een melding krijgt. Zoeken brengt je naar het nieuws op je buurtpagina |
| `/bekendmakingen` | `bekendmakingen.html` | Wat een officiële tekst van de gemeente betekent, en wanneer je kunt reageren. Zoeken brengt je naar je straat op je buurtpagina |
| `/afvalkalender` | `afvalkalender.php` | Je ophaaldagen kiezen, in je agenda zetten of printen (zie [De afvalkalender](#de-afvalkalender)) |
| `/bezwaar-maken` | `bezwaar-maken.html` | Tot wanneer je bezwaar kunt maken, in je agenda, en een brief die meeschrijft (zie [Bezwaar en berichten van de gemeente](#bezwaar-en-berichten-van-de-gemeente)) |
| `/wat-betekent` | `wat-betekent.html` | Plak een bericht van de gemeente en lees wat er staat, of zoek een woord op. Elk woord heeft een eigen adres (`/wat-betekent#ter-inzage`) |
| `/organisatoren` | `organisatoren.html` | Hoe een activiteit op BuurtBabbel komt, de code voor op je eigen pagina, en een poster |
| `/buurtapp` | `buurtapp.html` | Welke buurtapp waarvoor is, en een briefje en regels voor een eigen groep (zie [Buurtapps en organisatoren](#buurtapps-en-organisatoren)) |
| `/over` | `over.php` | Wat BuurtBabbel is, welke sites we lezen, van wie het is, en tekst en beeld voor wie erover schrijft (zie [Over](#over)) |
| `/vragen` | `vragen.html` | Alle vragen, met zoeken. Elke vraag heeft een eigen adres (`/vragen#gratis`): verander zo'n naam niet, er wijzen links naar |
| `/proef/` | `proef/` | De app zelf, om te proberen (zie [De app in de browser](#de-app-in-de-browser)). `noindex`, en alleen onze eigen pagina's mogen hem in een venster zetten |
| `/download` | `download/index.html` | Stuurt telefoons naar hun store. Geeft deel-id (`s`), buurt (`b`) en campagne door: App Store-campagnelink (`pt=122156765`, `ct`) en Play `referrer` met `bb_link`, zodat de app na installatie weet waar iemand vandaan kwam |
| `/e/<code>`, `/n/<code>` | `item.php` | Deelpagina van een gedeeld event of nieuwsbericht (zie hieronder) |
| `/k/<code>.<code>.<code>` | `kies.php` | Twee of drie uitjes om uit te kiezen, doorgestuurd vanuit de app (zie hieronder) |
| `/<gemeente>`, `/<gemeente>/<plaats of wijk>` | `plaats.php` | Buurtpagina: wat er te doen is, het nieuws en de bekendmakingen van één plek (zie [Buurtpagina's](#buurtpaginas)) |
| `/<plek>/delen`, `/<plek>/poster` | `plaats.php` | Een plek delen: teksten voor de buurtapp, een groep of een eigen site, en een poster om te printen (zie [Delen](#delen)) |
| `/in-de-buurt` | `in-de-buurt.php` | Zoek je stad, dorp, wijk of postcode; de wijken per stad en alle gemeenten per provincie |
| `/bronnen` | `bronnen.html` | Waar alles vandaan komt en onder welke licentie, wat we weglaten, en hoe je iets laat weghalen (`#weghalen`). De buurtpagina's, `/privacy` en `/crawler` verwijzen ernaar. Wat hier beloofd wordt (weg binnen twee werkdagen) doet de backend met `docs/removals.md` in de app-repo |
| `/sitemap.xml` | `sitemap.php` | Wat zoekmachines mogen tonen: de vaste pagina's en de buurtpagina's die open zijn |
| elk ander adres | `niet-gevonden.php` | 404 in het Nederlands, met zoeken op plek |
| `/privacy`, `/support`, ... | `*.html` | Vaste pagina's; `/support` is het adres dat in de winkels staat; `.htaccess` haalt `.html` uit de URL. `/privacy` (versie 2.4 sinds 23 december 2026) en `/account-verwijderen` moeten kloppen met de app: verwijderen gaat in de app bij Jij onder Privacy en werkt direct (`DELETE /me`) |
| `/adverteren` | geen | Bestaat niet meer sinds 24 december 2026; het adres stuurt door naar de homepage. De oude pagina staat in de geschiedenis van git (`adverteren.html`) |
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

- **Uit het weekoverzicht** (`/e/<code>?via=mail`) staat de site van de organisator voorop, dan "Zet in je agenda" (het agendabestand van de backend, `.../event.ics`) en de app pas daarna: wie de mail leest, heeft de app vaak niet.
- **Een paar uitjes om uit te kiezen** is `https://buurtbabbel.app/k/<code>.<code>.<code>?s=<deel-id>`: dezelfde codes, in de volgorde van het bericht. `kies.php` zet ze onder elkaar met hetzelfde nummer (op een computer naast elkaar). "Deze" zet het antwoord klaar om terug te sturen: "Ik kies 2: Glinstertocht, za 2 jan 17:00". Dat gaat via het deelmenu van de telefoon, op een computer via het klembord.
  - We bewaren niets en meten alleen dát er gekozen is (`cta: choose`), niet wat.
  - Is er een voorbij of weg, dan houden de andere hun nummer. Staat er maar één code in de link, dan gaat hij door naar `/e/<code>`.
  - De link opent altijd in de browser: `/k/` staat met opzet niet in de koppelbestanden voor iOS en Android. Geen foto van de activiteit, net als op `/e/`.
  - Het voorbeeld in de chat heeft een vast plaatje (`assets/site/delen/kies.jpg`), met de titels eronder.

## Buurtpagina's

Eén pagina per gemeente (341), plaats (362) en wijk (204: 64 in Rotterdam, 59 in Amsterdam, 45 in Den Haag en 36 in Utrecht): `/schiedam`, `/haarlemmermeer/hoofddorp`, `/rotterdam/middelland`. Zonder app en zonder account te lezen, ook zonder JavaScript. De backend bepaalt wat er op staat: `GET https://api.buurtbabbel.app/public/places/<plek>`, beschreven in `docs/buurtpaginas.md` in de app-repo. De site bepaalt hoe het eruitziet, welke dagwoorden erbij horen en wat er intussen voorbij is.

- **Bestanden:** `plaats.php` (het adres), `places/lib.php` (de lijst, het zoeken en de kopie van de backend), `places/page.php` (welke blokken, op welke volgorde; zonder HTML), `places/html.php` (de HTML) en `assets/places/` (stijl, script, tekeningen). De map `places/` is niet op te vragen.
- **De volgorde** staat in `bb_place_page`. Heeft een plek een agenda, dan heet de pagina "Wat te doen in ..." en gaan alle dagen voor het nieuws, ook "Andere dagen". In een wijk gaat het eerst over de wijk zelf. Weten we weinig te doen, dan begint de pagina met het nieuws en de straat.
- **Welke plekken er zijn** staat in `places/catalogus.php`; het adres van een bezoeker wordt daarin opgezocht en komt nooit zelf in de pagina. Een andere schrijfwijze (`/Den%20Haag`, `/middelland`) gaat met een 301 naar het vaste adres; een naam die twee keer voorkomt (`/centrum`) niet. Oude namen en opgeheven gemeenten staan met de hand in `places/omleidingen.php`.
- **Als de backend niet antwoordt:** elke pagina heeft een kopie in de tijdelijke map van PHP. Vijf minuten is die vers, tot 48 uur daarna tonen we hem met de regel "Deze lijst is van ...". Is er geen kopie, dan is het een 503 en nooit een 404 of `noindex`: anders vergeet Google de pagina. Dat gebeurt vooral in de minuut na een nieuwe versie van de backend; `places.js` vraagt het dan elke tien seconden na en laadt de pagina zodra hij er is. Na een storing vraagt niemand de backend tien seconden lang iets, en bij drukte vraagt één bezoeker het voor iedereen.
- **Dicht of open voor Google** beslist de backend, per plek (`Data/public-places-open.tsv` in de app-repo). Dicht betekent `noindex` en niet in de sitemap; de pagina zelf werkt gewoon.
- **Search Console** (wat Google met de pagina's doet): eigendom is bewezen met de regel `google-site-verification` in `index.html`. Gaat die weg, dan houden de cijfers op.
- **Bing**, en wat daaruit put (DuckDuckGo), hoort via [IndexNow](https://www.indexnow.org/documentation) dat een pagina veranderd is. Het bestand `574460670dfac5eaae266d522d46b589.txt` laat zien dat het adres van ons is; de sleutel is niet geheim. De wekelijkse ronde stuurt de open pagina's met `scripts/public-places/index_now.py` in de app-repo. Google doet hier niet aan mee en leest de sitemap.
- **Noodstop:** `BB_PLACES_ON` in `places/lib.php` op `false` haalt alle buurtpagina's, `/in-de-buurt` en de regels in de sitemap weg.
- **Bekendmakingen** staan er in gewone woorden, met alleen de straat. Ze komen niet in het stukje tekst dat een zoekmachine toont (`data-nosnippet`), niet in de gegevens voor zoekmachines en niet op een deelkaart.
- **Zoeken** gaat op de naam van een plek, op een van de 1.913 dorpen zonder eigen pagina, op postcode en op 5.921 wijken en buurten zonder eigen pagina ("Kattenbroek", "Oude Pijp"). Die laatste komen pas als geen gemeente, plaats of dorp zo begint, en wijzen naar hun plaats of gemeente, of naar de wijk waar ze in liggen: "Oude Pijp, buurt in De Pijp, Amsterdam". Bij gelijke stand gaat een gemeente voor een plaats en een plaats voor een wijk: "hoofdd" is Hoofddorp. "De Jordaan", "Amsterdam Noord" en "Lombok in Utrecht" mogen ook; staat de naam er niet, dan krijg je de stad. Halverwege ("lombok in u", "jordaan amst") telt een plaats die zo begint. Een naam die er in meer steden is (Rivierenbuurt) brengt je nergens vanzelf heen: dan kies je. Namen uit de volksmond, zoals "Nieuw-West" en "De Wallen", staan in `spoken` in `tools/places/maak.mjs`. `bb_search` doet het op de server, `places.js` terwijl je typt; ze gebruiken dezelfde lijsten in `assets/places/` en horen hetzelfde te geven. Van een postcode gaan alleen de cijfers naar de server.
- **Titel en omschrijving** voor Google beloven alleen wat er staat (`bb_place_meta`): "Plus lokaal nieuws" komt erbij als de pagina nieuws heeft, "plannen van de gemeente" als er plannen zijn.
- **Gratis** ("Gratis in Hilversum") is een blok zodra de organisator het bij drie activiteiten zelf zegt: mensen zoeken daar in Google op. Het is een doorsnede, net als "Met kinderen": elke regel staat ook op zijn eigen dag. Wat vol is telt niet mee, en is meer dan twee derde van alles gratis, dan zegt het label in de regel genoeg.
- **Feesten** ("Oud en nieuw in Tilburg", "Carnaval in Breda") krijgen vanaf drie activiteiten een blok zolang ze eraan komen, en een paar woorden in de omschrijving voor Google. Welke, wanneer en aan welke woorden in een titel je ze herkent, staat in `bb_feasts` in `places/page.php`; de dagen rekent hij zelf uit. Met oud en nieuw hoort alles wat op oudejaarsavond begint erbij, want lang niet elk feest zegt het. Op de laatste dag zelf valt het blok weg: dan is het gewoon "Vandaag".
  - **Wat met een vergunning is aangekondigd** ("Aangekondigd in ...") staat er ook in, met "Vergunning gegeven" of "Aangevraagd, nog niet zeker" erbij en overheid.nl als bron. Omdat zoiets niet onder "Vanavond" staat, blijft het blok er dan ook de laatste avond.
  - **Een vuurwerkshow** is er een blok waard, ook als er verder niets is, en staat altijd open. Sinds de jaarwisseling van 2026 mag je zelf geen vuurwerk meer afsteken, dus mensen zoeken er een in hun eigen stad. De shows komen uit de vergunningen van gemeenten en provincies (`docs/buurtpaginas.md` in de app-repo).
  - **Op oudejaarsdag** staat het blok bovenaan de pagina van een gemeente of plaats, voor "Vandaag".
- **Vakanties** ("Kerstvakantie met kinderen") staan in `BB_HOLIDAYS` in `places/page.php`. Vul ze elk jaar aan met de weken waarin het hele land vrij is.

### Delen

Onder "Deel deze pagina" staat een link naar `/<plek>/delen` (`places/delen.php`, `assets/places/kit.css`). Daar staan een bericht voor de buurtapp, een tekst voor een Facebookgroep, een link voor een eigen site en de poster (`/<plek>/poster`).

- **De poster** noemt geen dagen, aantallen of activiteiten van een ander, want hij hangt maanden. A4 is om op te hangen, A5 (`?formaat=a5`) om uit te delen, en `?inkt=zuinig` heeft geen foto, wel een grotere vraag en een grotere QR-code. Van boven naar beneden: het woordmerk, de vraag heel groot, één zin over wat je vindt, en een foto van een lange tafel met daarop een wit kaartje: de QR-code, het adres en "Geen app nodig. Geen account." De browser maakt er een vel van: `--u` in `kit.css` is op het scherm een deel van de breedte en op papier een millimeter. De letters van de vraag zijn zo groot als past, het liefst op twee regels (`bb_poster_size`). De foto is `assets/home/foto/tafel-poster-1990.webp`, scherp genoeg om te printen; het voorbeeld op `/delen` gebruikt een kleine.
- **Het adres om over te typen** is alleen de naam (`buurtbabbel.app/middelland`) als er maar één plek zo heet.
- **Onderaan staat altijd** van wie de poster is en waar de bronnen staan. Dat moet: laat het niet weg.
- **Elke link zegt langs welke weg iemand komt:** `?via=buurtapp`, `facebook`, `mail`, `site`, `poster` of `flyer` (A5).
- De kaart die een chat bij een link toont, tekent de backend: `GET .../public/places/<plek>/card.png`.
- Deze pagina's hebben `noindex` en vragen de backend niets.

### De plekken vernieuwen

Elk jaar in januari, als er gemeenten samengaan, en als een stad pagina's van zijn wijken krijgt. Eerst de lijst in de app-repo (`backend/src/BuurtBabbel.Application/Data/public-places.tsv`), en pas hier als die live staat: van een plek die de backend niet kent, is er geen pagina.

```sh
node tools/places/maak.mjs <app-repo>/backend/src/BuurtBabbel.Application/Data
node tools/places/zoeken.mjs <app-repo>/backend/src/BuurtBabbel.Application/Data
cd tools/site && npm run build && php test-places.php
```

Het eerste schrijft `places/catalogus.php`, `assets/places/plekken.json` (waar je op zoekt: alle plekken, 1.913 dorpen zonder eigen pagina en een paar namen uit de volksmond) en een tekening per plek in `assets/places/vorm/`. Het tweede schrijft `assets/places/postcodes.json` en `assets/places/wijken.json`. Zet een opgeheven gemeente daarna in `places/omleidingen.php`.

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
- `/weekoverzicht` heeft `noindex` tot de mail voor iedereen opengaat.

## Homepage

De homepage laat zien wat je aan de app hebt (sinds 25 december 2026). Van boven tot onder één beeldtaal: **een foto van wat je ervoor terugkrijgt, met daarop een kaartje zoals de app het vertelt.** De woorden staan op papier, nooit op een foto. Geen tekeningen, geen poppetjes, geen techniek.

| Bestand | Wat |
|---|---|
| `index.html` | Alle tekst staat in de HTML, ook zonder JavaScript leesbaar |
| `kort.php` (en `places/kort.php`) | De drie activiteiten bij het zoekveld, als stukje HTML uit dezelfde gegevens als de buurtpagina's |
| `assets/home/home.css` | Alleen de indeling van deze pagina. Kleuren, letters en onderdelen komen uit `assets/stijl/stijl.css` (zie [Huisstijl](#huisstijl)) |
| `assets/home/home.js` | De downloadknop voor dit toestel, de voorbeelden die het echt doen, de lijst van je eigen plek en het meten |

- **Eerst wat je eraan hebt.** Elke kop zegt wat er voor jou makkelijker wordt ("De juiste bak op tijd buiten"), de zin eronder hoe de app dat doet. Elke zin beantwoordt een vraag van een bezoeker: wat is het, wat heb ik eraan, werkt het bij mij, wat kost het, moet ik een account maken, waar komt het vandaan, hoeveel meldingen krijg ik, wat weten jullie van me, hoe kom ik eraan. Beantwoordt een zin geen van die vragen, dan gaat hij weg. Geen beeldspraak, geen grapjes, geen weetjes over onszelf. Dat geldt voor alle pagina's.
- **Eén kaartje per foto**, en het is een onderdeel uit de app in HTML, geen plaatje: de keuzes wisselen de foto, de plus doet het. De teksten van een melding zijn letterlijk die van de app.
- **Kijk wat er bij jou te doen is** (`#jouw-buurt`): zoeken op stad, dorp, wijk of postcode, met hetzelfde formulier en script als `/in-de-buurt`. Kies je een plek, dan staan er meteen drie echte activiteiten van die plek; zonder keuze die van Utrecht. Alleen activiteiten: plannen en besluiten van de gemeente horen alleen op de buurtpagina zelf, met `data-nosnippet`. Lukt het ophalen niet, dan opent de buurtpagina.
- **Wat een voorbeeld is, zegt dat onderaan de pagina.** De reviews zijn echt, uit de Nederlandse App Store van 15 december 2026; het gemiddelde staat er op verzoek van Martijn niet bij (20 december).
- **De telefoon bovenaan laat Vandaag zien en doet het echt:** drie uitjes, een keuze (Vanavond, Dit weekend, Met kinderen, Muziek) of "Andere drie" geeft drie andere, en de plus geeft de herinnering die de app ook stuurt. De twaalf uitjes staan in `index.html` en zijn verzonnen; `data-in` zegt bij welke keuzes een uitje hoort, `data-day` op welke dag het is. `home.js` zet er bij elk bezoek de juiste datum bij en laat in het weekend "Dit weekend" weg, net als de app. "Stuur deze drie door" gaat naar het filmpje daarvan op `/app`.
- **Die telefoon is een plaatje dat je kunt aanraken:** alles erin schaalt mee met zijn breedte (`--s` in `home.css`, in vaste stappen per schermbreedte), niet met de letters van de pagina. Een knop blijft daarbij groot genoeg voor een vinger (`--reach`). De vlakken met een foto groeien wel mee als de letters groter staan; `qa.mjs` kijkt of elk kaartje dan nog op zijn foto past.
- **Beweging:** elk kaartje komt één keer binnen, niets herhaalt zichzelf en niets beweegt mee met het scrollen. Staat "minder beweging" aan, dan staat alles er meteen. Zonder JavaScript ook.
- **Geen link naar een echt gedeeld item.** De backend gooit een event een week na afloop weg, dus zo'n link op de homepage gaat vanzelf stuk.

### De foto's vernieuwen

- `tools/site/fotos.py` maakt alles in `assets/home/foto/` en `assets/site/foto/`: welke foto, van wie, welke uitsnede en welke maten. Bovenin staat waar een nieuwe foto aan moet voldoen. Op een telefoon ligt het kaartje over de onderste helft, dus daar hoort een uitsnede met het onderwerp bovenin (`-hoog`). `-staand` is de foto achter een hele telefoon, `-rij` de kleine vierkante bij een uitje.
- Elke foto is er als AVIF en als WebP. AVIF is bijna de helft lichter, WebP is voor een oudere telefoon.
- **De voorbeelden bij een gedeelde link** (`og-image.jpg` voor de homepage, `/download` en elke pagina zonder eigen kaart, `assets/weekoverzicht/delen.png` voor het weekoverzicht, `assets/site/delen/*.jpg` voor de andere pagina's): `node tools/site/deelbeelden.mjs`. Verandert `og-image.jpg` of die van het weekoverzicht, verhoog dan het nummer achter zijn adres (`?v=`, in de pagina en in `share/lib.php`), anders houden apps het oude beeld vast. De plaatjes in `assets/site/delen/` krijgen hun nummer van de bouwstap.
- **Wie toevallig langskomt, is niet te herkennen.** `FAR` in het script maakt de verte van een foto nog wat waziger. `SIGNS` en `NAMES` halen een bordje en de naam van een winkel weg.
- Sluit af met `cd tools/site && npm run build` voor nieuwe versienummers.

## De grote pagina's

Naast de homepage en de buurtpagina's heeft de site pagina's die elk over één ding gaan: `/app`, `/activiteiten`, `/buurtnieuws`, `/bekendmakingen`, `/afvalkalender`, `/bezwaar-maken`, `/wat-betekent`, `/organisatoren`, `/buurtapp`, `/over` en `/vragen` (sinds 25 december 2026). Elke pagina is een bestand in de hoofdmap waar alle tekst in staat. Zonder JavaScript lees je alles; wat beweegt of waar je op kunt tikken, komt er met een script bij.

| Bestand | Wat |
|---|---|
| `assets/site/site.css` | Wat die pagina's delen: het begin, een deel met woorden en een telefoon, de telefoon zelf, het lijstje met schermen, het groene vlak onderaan |
| `assets/site/site.js` | Het toestel, de downloadknoppen, meten, en wat er gebeurt als iets in beeld komt. Ook de homepage gebruikt dit |
| `assets/site/toestel.js` | De telefoons: een filmpje speelt één keer zodra het in beeld is, en je kunt pauzeren en opnieuw kijken. Het lijstje ernaast kiest een ander scherm. In donker speelt de donkere versie |
| `assets/site/proef.js` | "Probeer hem hier": de app in een telefoon midden in beeld, of op een telefoon over het hele scherm |
| `assets/site/plek.js` | Zoeken op plek zonder de pagina te verlaten: kies je er een, dan komen de drie regels van `kort.php` op de kaart. Voor de homepage en `/activiteiten` |
| `assets/site/omzet.js` | Een lange tekst die voor je ogen kort wordt: het belangrijke wordt gemarkeerd en glijdt naar zijn plek in gewone woorden. Voor `/bekendmakingen` en `/buurtnieuws` |
| `assets/site/zoek.js` | Zoeken in een lijst uitklappers. Voor `/vragen` en `/wat-betekent` |
| `assets/site/termijn.js` | Rekenen met termijnen: 6 weken, weekend, feestdagen. Voor `/bezwaar-maken`, `/wat-betekent` en de dagen op `/organisatoren` |
| `assets/site/lees.js` | Leest een geplakt bericht van de gemeente: welke woorden, of er al iets is besloten, en tot wanneer je kunt reageren |
| `assets/site/evenement.js` | De code (schema.org) voor de pagina van een activiteit |
| `assets/site/briefje.js` | Het briefje voor in de bus en de regels voor een groep met je buren |
| `assets/site/vel.js` | Een vel papier dat meeschrijft: wat je net invulde licht op, en de knop om te kopiëren |
| `assets/app/`, `assets/activiteiten/` enzovoort | Wat alleen die pagina nodig heeft. Op `/app` doe je zelf wat je in de app kiest: hoe ver je kijkt, welke soorten je ziet en welke meldingen je krijgt |

- **Een nieuwe pagina** begint met de vaste stukken hieronder. Zet haar daarna in `pages` in `build.mjs`, in `$paths` in `sitemap.php`, in `PAGES` van `qa.mjs` en `qa-paginas.mjs`, in `qa-routes.mjs`, en in het menu of de voet (`places/vast/`). Staat er een zoekveld voor een plek op, zet haar dan ook bij `geolocation=(self)` in `.htaccess`. Kies een adres dat geen plek is: `places/catalogus.php` en `places/omleidingen.php` gaan voor.
- **Een pagina die van de dag afhangt**, is een `.php` in dezelfde map: `bb_places_headers()` zet de koppen, daarna komt gewoon de HTML met dezelfde vaste stukken. Zet haar ook in `.htaccess` en in `tools/site/router.php`. In `/afvalkalender` staat `{jaar}` op elke plek waar het jaar hoort; PHP vult het in terwijl iemand kijkt.
- **Echte gegevens op een vaste pagina:** alleen activiteiten, uit de gemeenten die open zijn voor Google, en uit de bewaarde kopieën (`bb_kept_copy`). Niemand wacht op de backend: na het antwoord werkt `bb_refresh_after` de oudste kopieën bij. Plannen van de gemeente horen alleen op de buurtpagina. Elk voorbeeld van een bericht of een plan is verzonnen, en dat staat erbij.
- **Wat er op een pagina staat, moet de app in de winkel ook kunnen.** De schermen tonen 0.10.0. Heeft de ene winkel een versie eerder dan de andere, dan zegt een regel bovenaan `/app` dat zolang.
- **Elke zin beantwoordt een vraag**, net als op de homepage. Een pagina die alleen bestaat om gevonden te worden, komt er niet.

De bouwstap (`build.mjs`) vult deze stukken in een pagina. Tussen `<!-- vast:naam ... -->` en `<!-- /vast:naam -->` staat de uitkomst; verander alleen de eerste regel.

| Stuk | Wat |
|---|---|
| `hoofd {"page","crumb","title","text"}` | De hele kop: titel, omschrijving, adres, deelkaart, lettertypes en het kruimelpad voor Google. `share`, `image` en `imageAlt` voor een eigen deelkaart |
| `kop`, `voet`, `iconen`, `inhoud` | De balk met een knop erin, de voet, de iconen die de pagina gebruikt, en een lijstje met alle koppen |
| `foto naam [eerst] [attributen] [\| wat je ziet]` | Een foto die zijn vlak vult, in alle maten die er zijn. `eerst` voor de foto waar de pagina mee begint; andere woorden worden attributen van de `<picture>` |
| `zoek [anker]` | Het zoekveld voor een plek. Met een anker kom je op de buurtpagina bij dat blok uit (`nieuws`, `straat`) |
| `omzet {"labels","cards":[...]}` | Een lange tekst (`from`) en wat er staat: een `title` met `facts` (een lijstje) of met `short` en `meta` (een kort bericht). Wat in `from` als `[deel: woorden]` staat, glijdt naar het deel met dezelfde naam |
| `toestel {"frames":[...]}` | Een telefoon met schermen (`scherm`) of filmpjes (`film`) uit `assets/app/`. De eerste is te zien |
| `keuzes` | Het lijstje dat een ander scherm kiest: `icoon \| naam \| uitleg`, één per regel, in de volgorde van de schermen |
| `rondleiding` | De kleine schermen als inhoudsopgave: `anker \| scherm \| naam` |
| `winkels pagina-plek`, `download pagina` | De twee knoppen naar de winkels, en het groene vlak onderaan met een eigen QR-code |

### De afvalkalender

Je kiest per soort een dag en hoe vaak, en ziet het meteen in je maand. Er zit geen lijst met adressen achter: de roosters van gemeenten zijn meestal niet vrij te gebruiken, dus de pagina zegt waar je je dagen opzoekt.

- **Een ritme is één woord** (`wo`, `ma-do`, `di.2.20261229`, `do.m1`), uitgelegd in `places/afval.php`. Het staat achter het `#` in het adres van de pagina, zodat bewaren en doorsturen kan en er niets naar een server gaat. PHP (`bb_waste_on`) en JavaScript (`falls` in `afvalkalender.js`) rekenen er allebei mee; `qa-paginas.mjs` kijkt of ze op dezelfde dagen uitkomen.
- **In je agenda:** `/afvalkalender.ics?gft=wo&op=avond` (`afvalkalender-ics.php`) maakt per soort een afspraak die zich herhaalt. Pas als iemand op die knop tikt, gaan zijn dagen in een adres mee, en wij bewaren niets. Valt een keer op een feestdag, dan staat er een week eerder een afspraak om het na te kijken.
- **Printen** geeft één vel met twaalf maanden (`@media print` in `afvalkalender.css`).
- **Vanaf november** hoort het volgende jaar erbij. De feestdagen komen uit `bb_special_day` in `places/page.php`, dezelfde als op de buurtpagina's.
- **De links naar de afvalkalenders van twaalf gemeenten** staan bovenin `afvalkalender.php`. Loop ze elk jaar in december na.

### Bezwaar en berichten van de gemeente

`/bezwaar-maken` en `/wat-betekent` leggen uit hoe het meestal gaat, ze geven geen advies over een zaak. Op de pagina staat dat het besluit zelf geldt, met een link naar het Juridisch Loket.

- **De termijn** staat in `assets/site/termijn.js`, met de wetsartikelen erbij: 6 weken vanaf de dag na het verzenden, en eindigt dat in een weekend of op een feestdag, dan komen er dagen bij. `test-termijn.mjs` toetst het.
- **Alleen vaste woorden.** `lees.js` zoekt naar woorden en dagen die het kent en gokt niet: staat een dag er niet in, dan zegt de kaart dat. Er komt geen AI aan te pas. De uitleg staat één keer in de pagina, bij het woord zelf.
- **Wat iemand plakt of invult, blijft in de browser.** We meten alleen dát iemand het deed, of het een aanvraag of een besluit was en of er een dag in stond. Nooit de tekst, een datum of een naam. Ook de brief wordt nergens bewaard.
- **In je agenda:** `/bezwaar-maken.ics?tot=2027-02-08&wat=besluit` (`bezwaar-maken-ics.php`) geeft de laatste dag, met een herinnering een week en een dag ervoor.
- **Elk jaar in januari:** kijk op rechtspraak.nl na wat het griffierecht is, en verander het bedrag en het jaar op `/bezwaar-maken`.

### Buurtapps en organisatoren

- **`/buurtapp` is eerlijk over de andere apps.** Voor de meeste wensen is een ander beter, en dat staat er. Wat er per app staat, komt van de site of de winkelpagina van die app. Loop het elk halfjaar na en verander dan de datum onder de tabel.
- **De link van een groep** wordt in de browser een QR-code. Alleen een uitnodiging van WhatsApp of Signal telt als link: zo kan niemand een briefje van ons gebruiken om ergens anders naartoe te sturen.
- **De code op `/organisatoren`** is een `Event` van schema.org, omdat onze server die leest. Google toont zulke gegevens in Nederland niet als evenement, dus dat beloven we niet.

### Over

- **De vier activiteiten bovenaan en de sites per plaats zijn echt.** `places/sites.php` haalt ze uit de bewaarde kopieën van de gemeenten die open zijn voor Google. Zijn die er niet, dan blijft dat deel weg.
- **Wat er staat, moet waar blijven:** geen advertenties, geen account, 's nachts geen meldingen, en dat AI een deel van de teksten samenvat (de rest is het begin van het bericht zelf). Verandert een van die dingen, verander het dan ook hier, op `/bronnen` en op `/vragen`. Wat we van een site overnemen staat ook op `/organisatoren` en `/crawler`.
- **Tekst en beeld voor anderen** staan in `assets/over/pers/`: het logo (`tools/stijl/logo`), het app-icoon en drie schermen op ware grootte. Verandert de app van uiterlijk, vernieuw dan ook die drie.

### De schermen en de filmpjes

`assets/app/scherm/` en `assets/app/film/` zijn getekend door de echte code van de app, met een verzonnen buurt en onze eigen foto's, in licht en donker. Geen toestel, wel precies wat de app doet. Een telefoon haalt alleen de maat die hij nodig heeft (240, 402 of 804 breed; een filmpje begint met een stil beeld van 480 of 720 breed). Eén opdracht tekent alles opnieuw: `alles.sh` in de projectmap `grote-website/bron/tekenen/` (`LEESMIJ.md` daar), niet in deze openbare repo. Ook de straten die dichtgaan en hun kaartjes zijn verzonnen; ze hebben de kleuren en maten van de kaartjes die onze server tekent. In de filmpjes `doorsturen` en `kiezen` zijn het gesprek en de namen verzonnen, en is de pagina waar je kiest de echte `/k/` van deze site.

### De app in de browser

`proef/` is de app zelf, gebouwd voor het web, met dezelfde verzonnen buurt. Hij vraagt onze backend niets, bewaart niets en meet niets. De pagina haalt hem pas op als iemand op "Probeer hem hier" tikt.

- Hij praat met de pagina via `postMessage`: `{bb: "klaar"}` als het eerste scherm er staat, en `link`, `delen` of `agenda` als iemand iets doet dat buiten de app hoort. De pagina zegt dan wat er zou gebeuren.
- `/proef/?boven=54&onder=20` laat ruimte voor de klok en de streep van de telefoon waar hij in staat.
- `proef/.htaccess` regelt de koppen: `noindex`, alleen in een venster van onze eigen site, en elke keer navragen of er iets nieuws is, want de bestanden hebben geen versienummer.
- Opnieuw bouwen: dezelfde opdracht, stap `proef`. Dat hoort bij elke grote verandering in hoe de app eruitziet.

### Beweging

Een tik duurt 120 ms, iets kleins 200, een deel van het scherm 300, een pagina 360 en een lange weg 480, met dezelfde krommen als in de app. Wat er stond, maakt eerst plaats; het scherm is nooit leeg tussen twee standen. Alles beweegt één keer, behalve het wachten op de app. De stippen van het logo praten als je binnenkomt en als je er met de muis overheen gaat. Staat "minder beweging" aan, dan staat alles er meteen en speelt geen filmpje vanzelf.

## Meten

`assets/share/share.js` stuurt `$pageview` en `web_cta_clicked` (welke knop) naar PostHog (EU, project 213008), met `share_id`, `item_kind`, `platform` en `page` (`share_item`, `share_choice`, `open_fallback`, `download`, `plaats`, `plaats_storing`, `delen`, `poster`, `in_de_buurt`, `niet_gevonden`). Zonder cookies en zonder local storage: elke paginaweergave krijgt een eigen willekeurig id en er ontstaat geen persoonsprofiel. Van het adres gaat alleen het pad mee en van de vorige site alleen de naam; dat belooft privacybeleid 2.7. De sleutel in de pagina is de publieke projectsleutel, dezelfde als in de app.

Een link met `?via=<kanaal>` erachter telt mee als `via`: `deel` (de knop op de pagina), `buurtapp`, `facebook`, `mail`, `site`, `poster` en `flyer` (zie [Delen](#delen)). De buurtpagina's geven ook `place` (het pad) en `place_kind` (`gemeente`, `plaats`, `wijk`) mee, en `place_row_opened` als iemand een regel opent, met `block` (in welk blok) en `target_host` (naar welke site), dus niet wélke activiteit. Hun knoppen (`cta`): `open_app_top`, `follow_place`, `app_store`, `play_store`, `share_page`, `near_me`, `tip`, `correction`; op `/delen` en `/poster` `share_whatsapp`, `share_mail`, `copy_buurtapp`, `copy_facebook`, `copy_site`, `poster_open` en `poster_print`; op de deelpagina `place_page` en `place_search`; op `/k/` ook `choose` (iemand koos een uitje, niet welk) en `choice_more`.

De homepage (`assets/home/home.js`) meet op dezelfde manier, met `page: home`: `$pageview`, `web_cta_clicked` (`cta`: `bar`, `nav_buurt`, `hero`, `finale`, `finale_qr`, `buurt_alles`, `agenda_help`, `weekoverzicht`; `store`), `scene_viewed` (`hero`, `jouw_buurt`, `app_agenda` (waar heb je zin in), `app_weekend`, `app_om_de_hoek`, `app_nieuws`, `app_afval`, `beginnen`, `reviews`, `weekoverzicht`, `vragen`, `download`), `place_row_opened` bij een activiteit uit de lijst (`block: home`) en `web_demo_tapped` (`demo`: `ik_ga` en `plus` met `on`, `zin` met `mood`, `plek` met `place`, het pad van de gekozen plek). Er wordt alleen gemeten op buurtbabbel.app zelf, dus niet op een preview of lokaal. De storeknoppen hebben eigen campagnes (`ct=home-hero`, `home-bar`, `home-finale` en `utm_campaign` voor Play), en de QR-code op de computer gaat naar `/download?utm_source=website&utm_medium=qr&utm_campaign=home-qr`.

De grote pagina's meten met hetzelfde `assets/site/site.js`, met hun eigen `page` (`app`, `activiteiten`, `buurtnieuws`, `bekendmakingen`, `afvalkalender`, `bezwaar`, `betekent`, `organisatoren`, `buurtapp`, `over`, `vragen`): `$pageview`, `web_cta_clicked` (`cta`: `bar`, `nav_…` voor het menu, `deel_…` en `gain_…` voor een link naar een andere pagina, `hero`, `einde`, `einde_qr`, `proef`, `stad`, `mail`), `scene_viewed` met de naam van het deel (`data-scene`) en `web_demo_tapped` met `demo`: `film` (`is`), `scherm`, `bereik` (`km`), `soorten` (`off`: hoeveel er uitstaan, nooit welke), `meldingen` (`kind`, `on`), `donker`, `proef` (`open`, `klaar`), `vraag` (welke vraag iemand opent), `plek` en `soort` (`place`, `kind`), `omzet` (`plain`), `onderwerp` (`topic`) en `afval` (`kind`, `every`, `on`), `afval_agenda`, `afval_print` en `afval_doorsturen` (`kinds`: hoeveel soorten). Verder `termijn` (`kind`), `termijn_agenda`, `brief` (`op`, `kind`, `reasons`: hoeveel redenen), `bericht` (`stand`, `dag`: gevonden of niet, `woord`: welke uitleg iemand opent), `activiteit` (`op`), `wens` (`wens`), `buurtapps` (`app`), `briefje` (`op`, `code`: met of zonder QR-code), `vier_sites` (`samen`), `sites` (`plaats`) en `pers_tekst` (`lengte`). Op welke dag iemands afval wordt opgehaald, wat iemand plakt of in een brief zet, en de link van een groep gaan nergens heen. Wat iemand in het zoekveld van `/vragen` typt, gaat nergens heen. In de winkels heet elke knop `<pagina>-<plek>`, zoals `app-einde`.

Het weekoverzicht (`assets/weekoverzicht/api.js`) meet ook zo, met `page`: `weekoverzicht`, `weekoverzicht_bevestigen`, `_instellingen` of `_afmelden`, en het adres altijd zonder `?` en `#`. Het blok stuurt `weekoverzicht_place` (`result`: `enough`, `too_little`, `new` waar we nog niet naar nieuws en agenda's zoeken, of een foutcode), `weekoverzicht_form_error` (`field`) en `weekoverzicht_requested`, met `from` (de pagina waar het blok staat); wie zich afmeldt, kan een reden aantikken (`weekoverzicht_left`, `reason`). Nooit een adres, postcode of plaats. De deelpagina geeft `via: mail` mee als iemand uit de mail komt. Hoeveel mensen bevestigen en afmelden, telt de backend.

## Huisstijl

De definitieve huisstijl van BuurtBabbel (24 december 2026) staat in het merkboek: https://claude.ai/artifact/H8DsSXgyWNs82jE1EdnvfL. App en site delen hem: één beeld, één kleur, één gebaar. Warm papier, zeegroen `#0B7670` alleen voor wat je kunt aantikken, Gabarito voor koppen en Figtree voor tekst, witte lijsten met haarlijnen, en de iconen van Lucide.

| Bestand | Wat |
|---|---|
| `tools/stijl/tokens.json` | Alle kleuren, letters, maten, hoeken en schaduwen, licht en donker. Dezelfde namen als in de code van de app. Zet nergens anders een kleurcode neer |
| `tools/stijl/kit.css` | De onderdelen: knop, pil, regel, lijst, dag, veld, vlak. Klassen beginnen met `bb-` |
| `tools/stijl/site.css` | Wat elke pagina deelt: de balk met het menu, de voet, het logo dat praat, tekstpagina's, uitklappers en het zoekveld |
| `tools/stijl/iconen/`, `tools/stijl/logo/` | De iconen die de site gebruikt, en het logo als lijnen (`maak.py`) |
| `places/vast/` | De HTML van de balk, het woordmerk en de voet: één keer voor alle pagina's. `assets/stijl/kop.js` sluit het menu en laat het logo één keer praten; het leest en verstuurt niets |
| `tools/site/begin.js` | Wat een pagina doet voordat je iets ziet: het toestel, en welke foto meegroeit naar de volgende pagina. De bouwstap zet het in elke `<head>` en in `places/vast/begin.html`, want een pagina uit PHP laat alleen precies die tekst toe |
| `assets/stijl/stijl.css` | Wat de browser krijgt. Gemaakt door `npm run build`, dus niet met de hand aanpassen |

- **Vaste stukken in een pagina.** Tussen `<!-- vast:kop ... -->`, `<!-- vast:voet ... -->` of `<!-- vast:iconen naam naam -->` en de bijbehorende sluitregel zet de bouwstap de balk, de voet en de iconen. Verander ze in `places/vast` of `tools/stijl`, nooit in de pagina zelf.
- **Het woordmerk is een tekening**, geen tekst in Gabarito: zo zijn de letters en de drie stippen overal gelijk.
- **Donker** volgt het toestel. Er is geen knop.
- **Hooguit één groen vlak per pagina**, en alleen voor wat je op die pagina het liefst doet.
- **Elke pagina gebruikt hem.** Een pagina die meer nodig heeft, zet alleen haar indeling in een eigen bestand: `assets/home/home.css`, `assets/places/places.css`, `assets/places/kit.css` (delen en poster), `assets/share/share.css` (deelpagina), `assets/weekoverzicht/form.css` en `page.css`. Ook daar komen kleuren en maten uit de tokens.
- **Groot lezen kan.** Elke pagina werkt met letters op 200% en op een scherm van 320 breed; `qa.mjs` meet het na.
- **Er verspringt niets bij het laden**, ook niet op een trage verbinding; `qa.mjs` meet ook dat na.
  - Zolang onze letters onderweg zijn, staan er Roboto of Arial, even breed gemaakt (`standIns` in `build.mjs`). De maten komen uit de letterbreedtes, opgeteld over de tekst van de site.
  - Wat alleen met een script werkt, krijgt de klasse `with-script` in plaats van `hidden`. Dan staat het er al bij de eerste blik, en niet pas als het script binnen is.
  - Wat later uit de agenda komt, wordt meteen na het laden opgehaald, voordat iemand erbij is.
- **Van pagina naar pagina groeit de foto mee**: die bij de link waar je op tikt, wordt de foto bovenaan de volgende pagina, en gaat mee terug (`tools/site/begin.js`, `tools/stijl/site.css`). De vorige foto blijft staan tot de nieuwe geladen is. Een nieuwe pagina krijgt dit vanzelf als bovenaan een `.view` met een foto staat.
- **Elke pagina gaat zacht over in de volgende**, ook zonder foto. Chrome moet de regel daarvoor (`@view-transition`) kennen voordat `<body>` begint. Het script in `<head>` (`begin.js`) wacht op `stijl.css`, dus dan is hij er. Een pagina zonder dat script springt, de ene keer wel en de andere keer niet.
- **Wijst een link naar een deel verderop, dan zie je dat deel meteen.** De browser tekent de pagina pas als dat deel binnen is, en `begin.js` zet hem er bij het eerste beeld al op. Uit zichzelf komt de browser daar een paar beelden later, en dan zie je eerst het begin van de pagina, en dan een sprong.
- **De volgende pagina staat al klaar**: wijs je een link aan, dan haalt Chrome die pagina alvast op (de regels staan onder de voet; een pagina uit PHP noemt `assets/site/alvast.json` in een kop). Alleen de tekst komt binnen en er loopt niets, dus het telt niet als bezoek. De bouwstap zet elke pagina uit `pages` erin; de buurtpagina's niet, die vragen iets aan de backend.

## Bouwen

```sh
cd tools/site
npm ci
npm run build   # de huisstijl, de vaste stukken, QR-code, versienummers (?v=)
npm run check   # hetzelfde, en faalt als iets niet gebouwd is of een pagina naar een ontbrekend bestand wijst
```

Commit de uitvoer (`assets/stijl/stijl.css`, `assets/home/qr-download.svg`, en de vaste stukken en versienummers in de pagina's). Hostinger serveert de repo zoals hij is. Er laadt geen enkele pagina meer iets van een CDN of Google Fonts; `npm run check` bewaakt dat.

## Lokaal bekijken en controleren

```sh
# met de echte backend
php -S 127.0.0.1:8123 -t . tools/site/router.php
# of zonder: een nagemaakte backend met verzonnen activiteiten rond vandaag
node tools/site/fake-backend.mjs 8101 &
BB_API_BASE=http://127.0.0.1:8101 php -S 127.0.0.1:8123 -t . tools/site/router.php
# open http://127.0.0.1:8123/, /schiedam of /e/<code>
```

`BB_NOW="2027-03-05 17:30"` zet op die server de klok van de buurtpagina's, om te zien wat er op een ander moment staat. Zet er voor de controles `PHP_CLI_SERVER_WORKERS=4` voor: met één proces wacht elk bestand op de pagina die ervoor komt, en die kan de eerste keer tien seconden duren. De controles:

| Wat | Hoe |
|---|---|
| Alles gebouwd, elk bestand bestaat | `cd tools/site && npm run check` |
| Wat er op welk moment op een buurtpagina staat, het zoeken, de lijst met plekken, het weekend op `/activiteiten`, de sites op `/over` en de afvalkalender | `php tools/site/test-places.php` |
| De termijnen, een bericht van de gemeente, de code voor een activiteit en het briefje | `node --test tools/site/test-termijn.mjs tools/site/test-lees.mjs tools/site/test-evenement.mjs tools/site/test-briefje.mjs` |
| Elk soort adres op een echte Apache: omleidingen, dichte mappen, headers, `www.` en `open.` | `tools/site/apache.sh 8124` en `BASE_URL=http://127.0.0.1:8124 node tools/site/qa-routes.mjs` |
| Hetzelfde op de site zelf, na het live zetten | `BASE_URL=https://buurtbabbel.app node tools/site/qa-routes.mjs` |
| Toegankelijkheid (axe, WCAG 2.2 AA) en fouten in de console, op elke pagina | `cd tools/site && CHROME_PATH=/usr/bin/google-chrome node qa.mjs`, met daarnaast de server hierboven |
| De homepage en de grote pagina's in de motor van Safari | `cd tools/site && npx playwright-core install --with-deps webkit`, en dan `ENGINE=webkit node qa.mjs` |

`qa-paginas.mjs` hoort bij `qa.mjs` en loopt de grote pagina's na van 320 pixels tot een computer: past alles, ook met letters op 200%, is elke knop groot genoeg, doet elk onderdeel het, staat alles er zonder JavaScript, en is het stil als iemand geen beweging wil.

`qa.mjs` kijkt op computer- en telefoonbreedte, op de homepage ook met minder beweging. De homepage loopt hij ook na op zes schermen waar je met je vinger scrolt, van 320 pixels tot een tablet: niets is te breed, ook niet met letters op 200%, het eerste scherm heeft een knop, elke knop is groot genoeg voor een vinger, en de drie uitjes met hun melding, de keuzes, de plus en het zoeken doen het. Elke pagina laadt hij ook een keer op een trage verbinding: dan mag er niets verspringen. Eén onderdeel nakijken: `PAGES=/privacy,/bronnen`, `PAGES=/weekoverzicht` of `PAGES=/in-de-buurt`.

`router.php` doet lokaal ongeveer wat `.htaccess` op Hostinger doet, maar leest het bestand niet. Wie een regel in `.htaccess` verandert, past ook `router.php` aan en test met `apache.sh`. De GitHub Action `Site` draait alles bij elke pull request. Elke pull request krijgt ook een preview op Vercel (achter de Vercel-login van het team); `vercel.json` zorgt daar voor dezelfde nette adressen als `.htaccess`. Alles met PHP (deellinks, buurtpagina's, 404) werkt alleen op Hostinger.

## Live zetten

Hostinger zet `main` binnen een minuut live. Werk daarom op een branch en merge met een merge-commit als de GitHub Action groen is. Draai daarna `qa-routes.mjs` op buurtbabbel.app, kijk naar de homepage, een buurtpagina, `/download` en een deellink, en in PostHog of `$pageview` met `page: home` binnenkomt. Bestanden in `assets/` staan een week in de browser van een bezoeker: een nieuw versienummer (`npm run build`) is dus nodig om een wijziging te laten zien.

De site staat sinds 25 december 2026 in de definitieve huisstijl. Terug naar een vorige versie: `git revert -m 1 <merge>` op `main`.

## Herkomst van bestanden

- `assets/fonts/`: Gabarito en Figtree (SIL Open Font License, zie de OFL-bestanden), als woff2 met alleen Latijnse tekens. De gewichten die de site gebruikt, maak je opnieuw met `python3 tools/fonts/subset.py <map met de TTF's uit de app>` (zelfde tekenset als de bestaande bestanden).
- `assets/share/qrcode.min.js`: QR Code Generator van Kazuhiko Arase (MIT), voor de QR-code op de computer.
- `assets/home/foto/`, `assets/site/foto/`: foto's van Daria Nepriakhina, Luisa Brimble, Quilia, Taylor Heery, Didier Provost, Alex Dudar, Dmitrii E., M Polinder, Barney Goodman, Shyam, redcharlie, nika tchokhonelidze, Phil Hearing, Janis Ringli, Tom Sekula en Bart Ros op Unsplash. Hun licentie (https://unsplash.com/license) staat gebruik zonder kosten en zonder naamsvermelding toe, ook voor een bedrijf. Welke foto van wie is, staat in `tools/site/fotos.py`. Zet er geen nieuwe bij van Unsplash+: die zijn niet vrij.
- `assets/places/vorm/`: de tekening van elke plek tussen zijn buren, uit de gemeenten van 2026 en de wijken en buurten van 2025 (CBS en Kadaster, via PDOK, CC BY 4.0), door ons vereenvoudigd. De vermelding staat onderaan elke buurtpagina en op `/bronnen`.
- `assets/places/postcodes.json`, `assets/places/wijken.json`: alle adressen van Nederland met hun buurt, wijk en gemeente (CBS, 1 augustus 2026, CC BY 4.0), samengevat door `tools/places/zoeken.mjs`. De vermelding staat op `/bronnen`.
- `places/catalogus.php`, `assets/places/plekken.json`: namen en middelpunten uit CBS en BAG (via PDOK), gemaakt door `tools/places/maak.mjs`.
- `assets/app/`, `proef/`: de app van BuurtBabbel, met verzonnen activiteiten. `proef/` bevat ook Flutter (BSD) en Noto Color Emoji (SIL Open Font License), ingekort tot de emoji die erin voorkomen.
- `tools/stijl/iconen/`: Lucide (ISC).
