"""Maakt de foto's van de site op maat, als WebP in assets/home/foto (de homepage) en assets/site/foto (de andere pagina's).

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

from PIL import Image, ImageCms, ImageOps

ASSETS = Path(__file__).resolve().parents[2] / "assets"
CACHE = Path.home() / ".cache/buurtbabbel-fotos"

# Per foto: nummer bij Unsplash, maker, en de uitsnedes. Een uitsnede heeft een naam, een vlak (links, boven, rechts, onder,
# van 0 tot 1) en de breedtes in pixels. Op een telefoon ligt het kaartje over de onderste helft: "-hoog" heeft het
# onderwerp daarom bovenin. "-staand" is de foto achter een hele telefoon: daar zie je vooral de randen van.
ALL = (0, 0, 1, 1)
PHOTOS = [
    ("1602941525436-839a5be074ff", "Daria Nepriakhina", [("straat", ALL, (960, 1600, 2240)), ("straat-hoog", (.18, 0, .68, 1), (760,)), ("straat-staand", (.18, 0, .70, .975), (720, 1200))]),
    ("1592417817038-d13fd7342605", "Luisa Brimble", [("tafel", (.24, .08, .83, .543), (1600,)), ("tafel-hoog", (.24, 0, .83, .80), (900,)), ("tafel-klein", (.24, .08, .83, .543), (760,)), ("tafel-poster", (.17, 0, 1, 1), (1990,))]),
    ("1524247108137-732e0f642303", "Quilia", [("geveltuin", (0, .02, .80, .66), (1600,)), ("geveltuin-hoog", (.22, .03, .80, .83), (900,)), ("geveltuin-staand", (.05, 0, .50, .844), (720, 1080))]),
    ("1613950190144-4f2a84c75e8c", "Taylor Heery", [("kleurpapier", (0, .36, 1, .75), (1600,)), ("kleurpapier-hoog", (0, .36, 1, .90), (900,))]),
    ("1589470288084-ecad61835772", "Didier Provost", [("markt", (.42, .34, 1, .94), (800, 1200)), ("markt-staand", (.44, .34, .792, 1), (720, 1200))]),
    ("1601129458296-749fd8b1ae04", "Alex Dudar", [("hoek", (0, .28, 1, .95), (800, 1200)), ("hoek-staand", (.12, 0, .88, .632), (720, 1200))]),
    ("1697743992473-67e3b5167c45", "Dmitrii E.", [("fiets", ALL, (800, 1200)), ("fiets-staand", (.10, 0, .79, 1), (720, 1200))]),
    ("1601152833038-db3ed4923f61", "M Polinder", [("huizen", ALL, (800, 1200)), ("huizen-staand", (.40, 0, .92, .975), (720, 1200))]),
    ("1787677357235-063a9982610c", "Barney Goodman", [("avond", ALL, (960, 1600, 2240)), ("park", (0, .24, .68, .762), (1600,)), ("park-hoog", (0, .02, .55, .90), (900,)), ("avond-staand", (0, .02, .48, .915), (720, 1150))]),
]


def original(number: str) -> Image.Image:
    path = CACHE / f"{number}.jpg"
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(f"https://images.unsplash.com/photo-{number}?fm=jpg&q=88&w=2400&fit=max", timeout=60) as answer:
            path.write_bytes(answer.read())
    photo = Image.open(path)
    profile = photo.info.get("icc_profile")
    photo = ImageOps.exif_transpose(photo)
    if profile:
        photo = ImageCms.profileToProfile(photo, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB")
    return photo.convert("RGB")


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
            cut.resize((width, round(cut.height * width / cut.width)), Image.LANCZOS).save(path, "WEBP", quality=62, method=6)
            print(f"{path.name}: {path.stat().st_size // 1024} kB")
