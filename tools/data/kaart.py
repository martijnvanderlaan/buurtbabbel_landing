#!/usr/bin/env python3
"""De stadskaart van Rotterdam voor de homepage: stippen op gebouwen en land.

Twee lagen, allebei kaart (geen data):
  - dichtbij: een stip op elk gebouw in een raster van 36 m, tot 2,4 km rond de
    plek in Middelland (gebouwen uit BRT TOP10NL);
  - verder: een raster van 220 m op land tot 9 km, zodat de Maas en de havens
    leeg blijven (water uit BRT TOP10NL).
Plus de plek zelf (het midden van postcode 3021 CA, zoals de app die gebruikt
als je die postcode kiest) en de vier bekendmakingen uit Om de hoek op 15
december 2026, op hun adres (PDOK Locatieserver).

Bron: PDOK, BRT TOP10NL (CC-BY 4.0, (c) Kadaster) en Locatieserver.

Gebruik (vanuit de root van de repo): python3 tools/data/kaart.py
"""

from __future__ import annotations

import base64
import json
import math
import struct
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

UA = "Mozilla/5.0 (compatible; site-build/1.0)"
TOP10 = "https://api.pdok.nl/brt/top10nl/ogc/v1/collections/{}/items"
LOCATIE = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/free"

LAT0, LON0 = 52.15, 5.3
KX = 111.32 * math.cos(math.radians(LAT0))
KY = 110.57

# Het midden van postcode 3021 CA (Graaf Florisstraat), uit de Locatieserver.
PIN = (51.92126714, 4.45936878)
ROTTERDAM = (51.9225, 4.4792)  # Coolsingel, voor het label "Rotterdam"

# Om de hoek in de app op dinsdag 15 december 2026, Middelland, binnen 500 m.
# Afstanden en teksten zoals de app ze toonde; op de site zonder huisnummer.
NOTICES = [
    {"kind": "bouwen", "title": "Woning splitsen", "status": "Besluit", "m": 150,
     "street": "Beukelsdijk", "address": "Beukelsdijk 53A"},
    {"kind": "horeca", "title": "Terras", "status": "Besluit", "m": 250,
     "street": "Henegouwerlaan", "address": "Henegouwerlaan 41B"},
    {"kind": "bomen", "title": "Bomen kappen", "status": "Aanvraag", "m": 400,
     "street": "Jan Porcellisstraat", "address": "Jan Porcellisstraat 37A"},
    {"kind": "horeca", "title": "Coffeeshop", "status": "Reageren tot 22 jan", "m": 500,
     "street": "1e Middellandstraat", "address": "1e Middellandstraat 10A"},
]

NEAR_R, NEAR_STEP = 2400.0, 36.0      # meter
FAR_R, FAR_STEP = 9000.0, 220.0       # meter
MASK_RES = 4.0                        # meter per pixel van het gebouwenmasker


def get_json(url: str) -> dict:
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/geo+json"})
            with urllib.request.urlopen(req, timeout=120) as resp:
                return json.load(resp)
        except Exception as exc:
            if attempt == 4:
                raise
            print(f"  opnieuw na fout: {exc}", file=sys.stderr)
            time.sleep(3 * (attempt + 1))
    raise RuntimeError("unreachable")


def features(collection: str, bbox: tuple[float, float, float, float]):
    url = TOP10.format(collection) + "?" + urllib.parse.urlencode(
        {"bbox": ",".join(f"{v:.6f}" for v in bbox), "limit": 1000, "f": "json"})
    page = 0
    while url:
        data = get_json(url)
        page += 1
        for f in data.get("features", []):
            yield f
        url = next((l["href"] for l in data.get("links", []) if l.get("rel") == "next"), None)
        if page % 10 == 0:
            print(f"  {collection}: {page} pagina's", file=sys.stderr)


def local(lat: float, lon: float) -> tuple[float, float]:
    """Meters ten opzichte van de plek, y naar het zuiden (zoals het scherm)."""
    return ((lon - PIN[1]) * KX * 1000, (PIN[0] - lat) * KY * 1000)


def global_units(lat: float, lon: float) -> tuple[int, int]:
    """Eenheden van 100 m in de projectie van week.json."""
    return (round((lon - LON0) * KX * 10), round((LAT0 - lat) * KY * 10))


def rings_of(geom: dict):
    if geom["type"] == "Polygon":
        yield geom["coordinates"]
    elif geom["type"] == "MultiPolygon":
        yield from geom["coordinates"]


def bbox_around(radius_m: float) -> tuple[float, float, float, float]:
    dlon = radius_m / (KX * 1000)
    dlat = radius_m / (KY * 1000)
    return (PIN[1] - dlon, PIN[0] - dlat, PIN[1] + dlon, PIN[0] + dlat)


def mask_from(collection: str, radius_m: float, res: float) -> tuple[Image.Image, float]:
    size = int(2 * radius_m / res) + 2
    img = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(img)
    count = 0
    for f in features(collection, bbox_around(radius_m)):
        geom = f.get("geometry")
        if not geom:
            continue
        for poly in rings_of(geom):
            for i, ring in enumerate(poly):
                pts = []
                for lon, lat in ring:
                    x, y = local(lat, lon)
                    pts.append(((x + radius_m) / res, (y + radius_m) / res))
                if len(pts) >= 3:
                    draw.polygon(pts, fill=255 if i == 0 else 0)
        count += 1
    print(f"{collection}: {count} vlakken", file=sys.stderr)
    return img, radius_m


def hex_grid(radius: float, step: float):
    dy = step * math.sqrt(3) / 2
    row = 0
    y = -radius
    while y <= radius:
        x = -radius + (step / 2 if row % 2 else 0)
        while x <= radius:
            if x * x + y * y <= radius * radius:
                yield x, y
            x += step
        y += dy
        row += 1


def geocode(address: str) -> tuple[float, float]:
    q = urllib.parse.urlencode({"q": f"{address} Rotterdam", "rows": 1, "fl": "centroide_ll"})
    doc = get_json(f"{LOCATIE}?{q}")["response"]["docs"][0]
    lon, lat = map(float, doc["centroide_ll"][6:-1].split())
    return lat, lon


def pack(pairs) -> str:
    return base64.b64encode(b"".join(struct.pack("<hh", int(x), int(y)) for x, y in pairs)).decode("ascii")


def main() -> None:
    # Dichtbij: gebouwen.
    buildings, r = mask_from("gebouw_vlak", NEAR_R, MASK_RES)
    px = buildings.load()
    near = []
    for x, y in hex_grid(NEAR_R, NEAR_STEP):
        i, j = int((x + r) / MASK_RES), int((y + r) / MASK_RES)
        # een stip als er in een klein vierkantje rond het rasterpunt gebouw staat
        hit = any(px[i + di, j + dj] for di in (-2, 0, 2) for dj in (-2, 0, 2)
                  if 0 <= i + di < buildings.width and 0 <= j + dj < buildings.height)
        if hit:
            near.append((round(x / 10), round(y / 10)))  # eenheden van 10 m
    print(f"dichtbij: {len(near)} stippen", file=sys.stderr)

    # Verder: land, geen water.
    water, rw = mask_from("waterdeel_vlak", FAR_R, 20.0)
    pw = water.load()
    far = []
    for x, y in hex_grid(FAR_R, FAR_STEP):
        if x * x + y * y < (NEAR_R - 150) ** 2:
            continue
        i, j = int((x + rw) / 20.0), int((y + rw) / 20.0)
        if 0 <= i < water.width and 0 <= j < water.height and pw[i, j]:
            continue
        far.append((round(x / 10), round(y / 10)))
    print(f"verder: {len(far)} stippen", file=sys.stderr)

    notices = []
    for n in NOTICES:
        lat, lon = geocode(n["address"])
        x, y = local(lat, lon)
        notices.append({k: v for k, v in n.items() if k != "address"} | {"x": round(x), "y": round(y)})
        print(f"{n['title']}: {math.hypot(x, y):.0f} m (app: {n['m']} m)", file=sys.stderr)

    out = {
        "source": "Kaart: BRT TOP10NL (CC-BY 4.0, (c) Kadaster) via PDOK. Om de hoek: de app op 15 december 2026.",
        "pin": global_units(*PIN),
        "pinLatLon": PIN,
        "rotterdam": global_units(*ROTTERDAM),
        "unitNear": 10,
        "near": pack(near),
        "far": pack(far),
        "notices": notices,
    }
    target = Path("assets/home/data/stad.json")
    target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{target}: {target.stat().st_size} bytes", file=sys.stderr)


if __name__ == "__main__":
    main()
