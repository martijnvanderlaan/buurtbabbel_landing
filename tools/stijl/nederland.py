"""Tekent Nederland met één week bekendmakingen: elke stip is een vergunning of besluit van een gemeente.

    python3 tools/stijl/nederland.py        (met Pillow)

Schrijft assets/home/img/nederland.webp. Alleen de vorm staat erin; de kleur geeft home.css, zodat hij in het donker
meekleurt. De gegevens staan in week.json: het Gemeenteblad van 7 tot en met 13 december 2026 (overheid.nl, CC0), in
stappen van 100 meter vanaf 52,15 noord en 5,3 oost. Het vak is 282 bij 326 kilometer; home.js zet daar de speld in.
"""

import base64
import json
import struct
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

HERE = Path(__file__).parent
WIDE, HIGH, LEFT, TOP = 282, 326, 143, 159
PIXELS, FINER, RADIUS, INK = 3.6, 3, 0.58, 170

raw = base64.b64decode(json.loads((HERE / "week.json").read_text())["points"])
numbers = struct.unpack(f"<{len(raw) // 2}h", raw)
scale = PIXELS * FINER
size = (round(WIDE * scale), round(HIGH * scale))
# Vier lagen op elkaar: waar veel stippen liggen, wordt het donkerder.
total = Image.new("L", size, 0)
for layer in range(4):
    sheet = Image.new("L", size, 0)
    pen = ImageDraw.Draw(sheet)
    for x, y in list(zip(numbers[::2], numbers[1::2]))[layer::4]:
        x, y, r = (x / 10 + LEFT) * scale, (y / 10 + TOP) * scale, RADIUS * scale
        pen.ellipse((x - r, y - r, x + r, y + r), fill=INK)
    total = ImageChops.screen(total, sheet)
total = total.resize((round(WIDE * PIXELS), round(HIGH * PIXELS)), Image.LANCZOS)
picture = Image.new("RGBA", total.size, (0, 0, 0, 0))
picture.putalpha(total)
picture.save(HERE / "../../assets/home/img/nederland.webp", quality=50, alpha_quality=50, method=6)
