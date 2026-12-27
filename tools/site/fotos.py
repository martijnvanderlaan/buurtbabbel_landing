"""Maakt de foto's van de site op maat, in assets/home/foto (de homepage) en assets/site/foto (de andere pagina's).

Elke foto is er als AVIF, en als WebP voor een oudere telefoon. AVIF is bijna de helft lichter.

    python3 tools/site/fotos.py              alle foto's
    python3 tools/site/fotos.py straat hoek  alleen deze

Vraagt Pillow. De originelen komen van Unsplash en gaan niet mee in git: het script haalt ze op en bewaart ze in
~/.cache/buurtbabbel-fotos. Draai daarna `npm run build` voor nieuwe versienummers.

Een nieuwe foto kiezen: wat je ervoor terugkrijgt, bij daglicht, in een Nederlandse straat of een die het kan zijn. Geen
gezicht dichtbij, geen kind herkenbaar in beeld, geen leesbare merknaam. En vrij te gebruiken: foto's van Unsplash+ zijn dat niet.
"""

import io
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageChops, ImageCms, ImageFilter, ImageOps

ASSETS = Path(__file__).resolve().parents[2] / "assets"
CACHE = Path.home() / ".cache/buurtbabbel-fotos"

# Per foto: nummer bij Unsplash, maker, en de uitsnedes. Een uitsnede heeft een naam, een vlak (links, boven, rechts, onder,
# van 0 tot 1) en de breedtes in pixels. Op een telefoon ligt het kaartje over de onderste helft: "-hoog" heeft het
# onderwerp daarom bovenin. "-staand" is de foto achter een hele telefoon: daar zie je vooral de randen van. "-rij" is het
# vierkantje voor een activiteit in de telefoon op de homepage.
ALL = (0, 0, 1, 1)
# Op papier telt het gewicht niet.
PRINT = {"tafel-poster"}
# Van deze foto's gaat maar een klein stuk mee. Daar is een groter origineel voor nodig.
LARGE = {"1703953679995-645a375feb8b", "1597009513659-9366603c7e82"}
PHOTOS = [
    ("1602941525436-839a5be074ff", "Daria Nepriakhina", [("straat", ALL, (960, 1600, 2240)), ("straat-hoog", (.18, 0, .68, 1), (760,)), ("straat-staand", (.18, 0, .70, .975), (800, 1200))]),
    ("1592417817038-d13fd7342605", "Luisa Brimble", [("tafel", (.24, .08, .83, .543), (1600,)), ("tafel-hoog", (.24, 0, .83, .80), (900,)), ("tafel-staand", (.33, 0, .80, .88), (800, 1128)), ("tafel-poster", (.17, 0, 1, 1), (1990,))]),
    ("1524247108137-732e0f642303", "Quilia", [("geveltuin", (0, .02, .80, .66), (1600,)), ("geveltuin-hoog", (.22, .03, .80, .83), (900,)), ("geveltuin-staand", (.05, 0, .50, .844), (800, 1080))]),
    ("1613950190144-4f2a84c75e8c", "Taylor Heery", [("kleurpapier", (0, .36, 1, .75), (1600,)), ("kleurpapier-hoog", (0, .36, 1, .90), (900,)), ("kleurpapier-staand", (.07, .43, .80, 1), (800, 1200)), ("kleurpapier-rij", (.04, .42, .80, .9267), (200,))]),
    ("1589470288084-ecad61835772", "Didier Provost", [("markt", (.42, .34, 1, .94), (800, 1200)), ("markt-hoog", (.498, .34, .922, .94), (850,)), ("markt-staand", (.44, .34, .792, 1), (800, 1200)), ("markt-rij", (.36, .28, .8267, .98), (200,))]),
    ("1601129458296-749fd8b1ae04", "Alex Dudar", [("hoek", (0, .28, 1, .95), (800, 1200)), ("hoek-hoog", (0, .289, 1, .915), (850,)), ("hoek-staand", (.12, 0, .88, .632), (800, 1200))]),
    ("1697743992473-67e3b5167c45", "Dmitrii E.", [("fiets", ALL, (800, 1200)), ("fiets-hoog", (.042, 0, .958, 1), (850,)), ("fiets-staand", (.10, 0, .79, 1), (800, 1200))]),
    ("1601152833038-db3ed4923f61", "M Polinder", [("huizen", ALL, (800, 1200)), ("huizen-hoog", (.146, 0, .854, 1), (850,)), ("huizen-staand", (.40, 0, .92, .975), (800, 1200))]),
    ("1578163883439-fe475746b7a7", "Shyam", [("kliko-staand", (.40, .44, 1, 1), (800, 1200))]),
    ("1637578035851-c5b169722de1", "redcharlie", [("museum-staand", (.22, 0, .80, 1), (800, 1200)), ("museum-rij", (.264, .11, .736, .86), (200,))]),
    ("1778175164609-da1605875224", "nika tchokhonelidze", [("veld-staand", (0, .22, 1, 1), (800, 1200))]),
    ("1778438387226-73b14195c492", "Phil Hearing", [("steiger-staand", (.26, 0, .794, 1), (800, 1200))]),
    ("1703953679995-645a375feb8b", "Janis Ringli", [("brievenbus-staand", (.30, .40, .60, 1), (800, 1200))]),
    ("1597009513659-9366603c7e82", "Daria Nepriakhina", [("hofje-staand", (.23, .30, .603, 1), (800, 1200)), ("hofje-rij", (.22, .20, .7533, 1), (200,))]),
    ("1537111355507-1f73d87ecadf", "Tom Sekula", [("vlaggetjes-staand", (.30, 0, .80, .94), (800, 1200)), ("vlaggetjes-rij", (.28, .08, .7467, .78), (200,))]),
    ("1627496143655-285ccb0e938f", "Bart Ros", [("gevels-staand", (0, 0, 1, .83), (800, 1200))]),
    ("1787677357235-063a9982610c", "Barney Goodman", [("avond", ALL, (960, 1600, 2240)), ("park", (0, .24, .68, .762), (1600,)), ("park-hoog", (0, .02, .55, .90), (900,)), ("park-rij", (.15, .33, .5657, .95), (200,)), ("avond-staand", (0, .02, .48, .915), (800, 1150)), ("podium-staand", (.19, .33, .645, 1), (800, 1092))]),
]

# Wie toevallig langskomt, hoort zichzelf niet terug te vinden. Per foto het vlak in de verte dat nog wat waziger wordt, zoals bij
# een uitsnede. Het loopt naar onderen en opzij uit, dus je ziet niet waar het ophoudt.
FAR = {"1697743992473-67e3b5167c45": (0, 0, .43, .46)}

# Een bordje met een grap in een raam leidt af. Er komt een stuk van hetzelfde raam overheen, van vlak erboven.
SIGNS = {"1597009513659-9366603c7e82": (.5583, .8313, .5818, .8511)}

# De naam van een winkel op een uithangbord. Het bord blijft hangen, de lichte letters worden zo donker als wat eromheen zit.
NAMES = {"1627496143655-285ccb0e938f": [(.5192, .3774, .5550, .3995), (.7771, .2516, .8611, .2628)]}


def covered(photo: Image.Image, area: tuple) -> None:
    left, top, right, bottom = (round(part * size) for part, size in zip(area, photo.size * 2))
    high, soft = bottom - top, (bottom - top) // 8
    piece = photo.crop((left, top - high, right, bottom - high))
    fade = Image.new("L", piece.size, 255)
    fade.paste(Image.linear_gradient("L").resize((piece.width, soft)), (0, 0))
    photo.paste(piece, (left, top), fade)


def wiped(photo: Image.Image, area: tuple) -> None:
    box = tuple(round(part * size) for part, size in zip(area, photo.size * 2))
    photo.paste(photo.crop(box).filter(ImageFilter.MinFilter(9)), box)


def blurred(photo: Image.Image, area: tuple) -> None:
    left, top, right, bottom = area
    box = (round(left * photo.width), round(top * photo.height), round(right * photo.width), round(bottom * photo.height))
    far = photo.crop(box)
    fade = Image.linear_gradient("L").rotate(180).point(lambda value: min(255, value * 2)).resize(far.size)
    side = Image.linear_gradient("L").rotate(-90).point(lambda value: min(255, value * 9)).resize(far.size)
    photo.paste(far.filter(ImageFilter.GaussianBlur(photo.width / 270)), box, ImageChops.multiply(fade, side))


def original(number: str) -> Image.Image:
    wide = 4800 if number in LARGE else 2400
    path = CACHE / (f"{number}-{wide}.jpg" if number in LARGE else f"{number}.jpg")
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(f"https://images.unsplash.com/photo-{number}?fm=jpg&q=88&w={wide}&fit=max", timeout=60) as answer:
            path.write_bytes(answer.read())
    photo = Image.open(path)
    profile = photo.info.get("icc_profile")
    photo = ImageOps.exif_transpose(photo)
    if profile:
        photo = ImageCms.profileToProfile(photo, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB")
    photo = photo.convert("RGB")
    if number in FAR:
        blurred(photo, FAR[number])
    if number in SIGNS:
        covered(photo, SIGNS[number])
    for area in NAMES.get(number, []):
        wiped(photo, area)
    return photo


for number, _, cuts in PHOTOS:
    if sys.argv[1:] and not any(name in sys.argv[1:] for name, _, _ in cuts):
        continue
    photo = original(number)
    for name, (left, top, right, bottom), widths in cuts:
        cut = photo.crop((round(left * photo.width), round(top * photo.height), round(right * photo.width), round(bottom * photo.height)))
        for width in widths:
            path = ASSETS / ("site/foto" if name.endswith("-staand") else "home/foto") / f"{name}-{width}.webp"
            path.parent.mkdir(parents=True, exist_ok=True)
            # Een scherm zet deze foto's twee tot drie keer zo klein neer: dat er minder in het bestand zit, zie je dan niet.
            small = cut.resize((width, round(cut.height * width / cut.width)), Image.LANCZOS)
            small.save(path, "WEBP", quality=62, method=6)
            print(f"{path.name}: {path.stat().st_size // 1024} kB")
            if name not in PRINT:
                small.save(path.with_suffix(".avif"), "AVIF", quality=45, speed=3)
                print(f"{path.stem}.avif: {path.with_suffix('.avif').stat().st_size // 1024} kB")
