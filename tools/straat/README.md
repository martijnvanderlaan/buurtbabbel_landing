# De straat, getekend

De tekeningen van de straat: 207 stuks. Hier teken je; een export maakt er één bestand van, `motor/street.json`, en de motor ernaast (`motor/street.js`) tekent daar een plaatje van, met het licht van elk uur en op elke maat.

Sinds de rustige huisstijl (24 december 2026) gaat de motor niet meer mee naar een bezoeker of in de app. Hij maakt alleen nog de stilstaande plaatjes, met `tools/site/plaatjes.mjs`: de straat onderaan de homepage, boven een mail en op de poster, en de plaatjes bij een lege pagina in de app.

## Een tekening veranderen of toevoegen

```sh
cd tools/straat
npm run bekijk -- /tmp/uit.png terrace2 dog        # zo ziet het er nu uit, in elk licht en elk seizoen
# ... verander de tekening ...
npm run export                                     # schrijft motor/street.json
npm run bekijk -- /tmp/uit.png terrace2 dog
cd ../site && node plaatjes.mjs                    # tekent de plaatjes opnieuw
```

`npm run bekijk -- /tmp/uit.png` zonder namen geeft alle tekeningen op één vel. Voor de plaatjes van de app en de mails: `node ../site/plaatjes.mjs <app-repo>` (zie `docs/street.md` in de app-repo).

Wat nieuw is, krijgt een Nederlandse naam in de tekening en een Engelse in `namen.js`, want de motor is Engels.

## Waar staat wat

| Bestand | Wat |
|---|---|
| `kern.js` | De tekentaal, de kleuren en het licht per zonhoogte |
| `maquette/` | De mensen en de dieren, geboetseerd en omgezet naar vlakken (zie hieronder) |
| `mens.js` | De veertien buren op de schutting: hoe ze kijken, praten, zwaaien en wegduiken |
| `figuur.js` | Dezelfde buren van top tot teen: lopen, fietsen, de hond uitlaten, de bak naar de weg rijden |
| `doen.js` | Wie er iets doet: een krant lezen, koffie drinken, voetballen, gieten |
| `huis.js`, `binnen.js` | De huizen, en jouw voordeur en gang van dichtbij |
| `groen.js` | Bomen, planten en de stad in de verte |
| `ding.js`, `rijden.js` | Wat er op straat staat, en de tram en de trein |
| `onderwerp.js` | De plaatjes per onderwerp (72 x 72) |
| `decor.js` | Wat waar staat: de straat achter de app, en de grote plaatjes per onderwerp |
| `atlas.js` | De lijst van alles wat naar `street.json` gaat |
| `namen.js` | Nederlands naar Engels |
| `norm.js`, `kort.js` | Paden rechttrekken en kort opschrijven, voor het bestand |

Welk huis waar staat, regelt `motor/town.js`; hoe een buur over een rand leunt en waar hij naar kijkt, `motor/neighbours.js`.

## De tekentaal

```js
g({ x, y, r, s, sx, sy, px, py, o, als }, ...)   // een groep: plek, draaien, schaal, draaipunt, doorzicht, alleen als
p('M0 0L10 0', 'teal')                            // een vlak, met een pad zoals in svg
l('M0 0L10 0', 'teal', 2)                         // een lijn
c(x, y, r, 'zon')   e(x, y, rx, ry, 'zon')   b(x, y, breed, hoog, hoek, 'zon')
```

- **De grond is y = 0** en omhoog is min. Buren hebben de rand van de schutting op 0, huizen beginnen links op x = 0, al het andere staat met zijn midden op 0.
- **Eén maat voor alles: 0,475 eenheid is een centimeter.** Een volwassene is 82 hoog, een voordeur 102. Wie voor zijn huis staat, past dus door zijn eigen deur, en dat blijft zo als alles op dezelfde schaal getekend wordt.
- **Kleuren zijn namen**, zie `PAL` in `kern.js`. Een `-` erachter is schaduw, een `+` is zon, `@.5` is doorzichtig, een `*` ervoor doet niet mee met het licht. Gebruik geen losse kleurcodes: dan kleurt het 's avonds niet mee.
- **Bewegen** gaat met een lijstje in plaats van een getal: `r: [0, 'wind', 4]` draait vier graden bij volle wind. Welke bewegingen er zijn, staat bij `PARAM` in `namen.js`.

## De maquette

Een mens uit losse vlakken tekenen lukt niet netjes: een sjaal wordt een halve maan en een arm een worst. Daarom staan de mensen en de dieren hier als maquette: in centimeters, met een echt skelet, en met één zon erop. De computer kijkt ernaar en maakt er vlakken van.

```sh
cd tools/straat/maquette
pip install numpy opencv-python-headless potracer  # eenmalig, en een C-compiler
bash maak.sh buren bep,henk                        # alleen deze twee; zonder namen iedereen
bash maak.sh                                       # alles, ongeveer twee minuten
cd .. && npm run export
```

| Bestand | Wat |
|---|---|
| `cast.py` | Wie er wonen: gezicht, haar, kleren, houding en kleuren per persoon |
| `mens.py`, `lichaam.py`, `gezicht.py`, `haren.py`, `houding.py` | Hoe een mens in elkaar zit |
| `bouw.py`, `loper.py`, `doener.py`, `dieren.py` | De buren op de schutting, wie loopt, wie iets doet, en de dieren |
| `vorm.py`, `maquette.c` | Het boetseren zelf: vormen, en waar de zon ze raakt |
| `trek.py`, `strak.py` | Van beeld naar vlakken, en dan met zo min mogelijk punten |
| `*.json` | De uitkomst. Die lezen `mens.js`, `figuur.js` en `doen.js` |

## Regels voor een nieuwe tekening

1. **Wat je ziet, klopt.** Een graafmachine staat er als er iets gebouwd wordt, bakken als het morgen de dag is. Geen versiering.
2. **Gewone mensen.** Zes hoofden hoog, met schouders, ellebogen en polsen waar ze horen. Een sjaal en een kraag gaan om de hals heen.
3. **Eén zon, van rechtsboven.** Elke kleur heeft één warme schaduwkleur, met een harde rand. Geen verloop, geen omlijning, geen witte randjes.
4. **Eén gebeurtenis per plaatje.** Eén gebouw dat ertoe doet, één iemand die iets doet, of hooguit drie buren die elkaar aankijken. De rest is lucht.
5. **Rustig erachter.** Gladde gevels, ramen op één lijn, geen gezichten achter het glas, de verre stad in één waas. Overdag brandt er geen licht. In de schemer gaan de ramen één voor één aan, en er blijven er altijd een paar donker. Per huis staat dat in `avond` in `atlas.js`: `v` is vroeg aan, `n` een half uur later, `l` als het donker is, en bij `u` is er niemand.
6. **Een patroon is een uitzondering.** Ruud heeft zijn strepen, en dat is het.
7. **Geen grapjes.** Geen katten op de schutting, meeuwen, molentjes of ogen door een kier. Het is een echte straat, geen zoekplaat.
8. **Niet kerst.** Rood, groen en goud nooit bij elkaar, geen lampjes aan een snoer, geen sterren, geen sneeuw. De winter is kale takken en sjaals.
9. **De zon en de maan staan waar niemand staat.** Nooit achter een titel, tekstwolk, speld, kaart of hoofd. Een lage zon zakt achter de daken weg; daarom zijn de verre daken dicht (de kleur `*einder`, die altijd de kleur van de lucht erachter heeft). Op de homepage heeft elke halte zijn eigen plek voor de zon: `sun` in `assets/home/day.js`, voor breed en voor een telefoon. De maan blijft tussen het kaartje en de telefoon. Het kaartje zelf hangt net boven het haar van wie het vertelt: `hair` in dezelfde lijst. Krijgt een buur een andere vorm, meet dat dan opnieuw; `qa.mjs` meldt het als een kaartje over een hoofd hangt.
