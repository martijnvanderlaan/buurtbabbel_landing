# De straat, getekend

De tekeningen van "De straat leeft": 206 stuks, één bron voor de app en de site. Hier teken je; een export maakt er één bestand van, `street.json`, dat de app (Flutter) en de site (`assets/street/street.js`) allebei zelf tekenen. Daardoor kan alles bewegen, met het echte licht meekleuren en elke maat aan, zonder losse plaatjes.

## Een tekening veranderen of toevoegen

```sh
cd tools/straat
npm run bekijk -- /tmp/uit.png terrace2 catSit     # zo ziet het er nu uit, in elk licht en elk seizoen
# ... verander de tekening ...
npm run export                                     # schrijft assets/street/street.json
npm run bekijk -- /tmp/uit.png terrace2 catSit
cd ../site && npm run build                        # nieuw versienummer op street.json
```

`npm run bekijk -- /tmp/uit.png` zonder namen geeft alle tekeningen op één vel. Voor de app: `node export.mjs <app-repo>/app/assets/street/street.json`, en draai daar de tests van de straat (zie `docs/street.md` in de app-repo).

Wat nieuw is, krijgt een Nederlandse naam in de tekening en een Engelse in `namen.js`, want de app en de motor van de site zijn Engels.

## Waar staat wat

| Bestand | Wat |
|---|---|
| `kern.js` | De tekentaal, de kleuren en het licht per zonhoogte |
| `mens.js` | De veertien buren, tot hun middel: haar, baarden, brillen, houdingen |
| `figuur.js`, `rijden.js`, `doen.js` | Hele mensen: lopen, fietsen, tram en trein, en wie er iets doet (voetballen, koken, schilderen) |
| `huis.js`, `raamding.js` | Huizen, en wat er achter elk raam staat |
| `ding.js` | Bomen, meubels van de straat, bakken, dieren, de voordeur |
| `onderwerp.js` | De plaatjes per onderwerp (72 x 72) |
| `decor.js` | Wat waar staat: de straat achter de app, en de grote plaatjes per onderwerp |
| `atlas.js` | De lijst van alles wat naar `street.json` gaat |
| `namen.js` | Nederlands naar Engels |

De wandeling op de homepage staat niet hier maar in `assets/home/town.js`: die is alleen van de site.

## De tekentaal

```js
g({ x, y, r, s, sx, sy, px, py, o, als }, ...)   // een groep: plek, draaien, schaal, draaipunt, doorzicht, alleen als
p('M0 0L10 0', 'teal')                            // een vlak, met een pad zoals in svg
l('M0 0L10 0', 'teal', 2)                         // een lijn
c(x, y, r, 'zon')   e(x, y, rx, ry, 'zon')   b(x, y, breed, hoog, hoek, 'zon')
```

- **De grond is y = 0** en omhoog is min. Buren hebben de rand van de schutting op 0, huizen beginnen links op x = 0, al het andere staat met zijn midden op 0.
- **Kleuren zijn namen**, zie `PAL` in `kern.js`. Een `-` erachter is schaduw, een `+` is zon, `@.5` is doorzichtig, een `*` ervoor doet niet mee met het licht. Gebruik geen losse kleurcodes: dan kleurt het 's avonds niet mee.
- **Bewegen** gaat met een lijstje in plaats van een getal: `r: [0, 'wind', 4]` draait vier graden bij volle wind. Welke bewegingen er zijn, staat bij `PARAM` in `namen.js`.

## Regels voor een nieuwe tekening

1. **Wat je ziet, klopt.** Een graafmachine staat er als er iets gebouwd wordt, bakken als het morgen de dag is. Geen versiering.
2. **Eén zon, van rechtsboven,** met harde schaduwvlakken. Geen verloop, geen omlijning, geen witte randjes.
3. **Overdag brandt er geen licht.** Achter het raam zie je lucht en wat mensen in hun vensterbank zetten.
4. **De stip en de speld uit het logo** komen terug in hoofden, wielen, de zon, boomkronen en deurknoppen.
5. **Iedereen doet iets,** en in elk plaatje zit één klein grapje.
6. **Rood, groen en goud nooit bij elkaar,** geen slingers met lampjes, geen sterren, geen sneeuw. De winter is kale takken, sjaals, meeuwen en vetbollen.
