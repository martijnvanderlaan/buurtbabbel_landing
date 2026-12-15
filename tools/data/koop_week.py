#!/usr/bin/env python3
"""Een week bekendmakingen van gemeenten als stippen voor de homepage.

Haalt alle publicaties in het Gemeenteblad van een week op bij de SRU-dienst van
overheid.nl (KOOP, CC-0) en schrijft per bekendmaking met een plek een stip naar
assets/home/data/week.json. Dezelfde bron en dezelfde regels voor de plek als de
backend gebruikt voor Om de hoek (KoopSruNoticeSource): het locatiepunt van de
eerste markering, anders het midden van het gebied.

Privacy: de stippen worden afgerond op 100 meter en er gaat geen titel, adres of
nummer mee naar de website. Op landsniveau is een stip een paar pixels groot.

Gebruik (vanuit de root van de repo):
    python3 tools/data/koop_week.py 2026-12-07
De datum is de maandag van de week; de week loopt tot en met zondag.
"""

from __future__ import annotations

import base64
import datetime as dt
import json
import math
import re
import struct
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

SRU = "https://repository.overheid.nl/sru"
UA = "Mozilla/5.0 (compatible; site-build/1.0)"
NS = {
    "sru": "http://docs.oasis-open.org/ns/search-ws/sruResponse",
    "dc": "http://purl.org/dc/terms/",
    "owg": "http://standaarden.overheid.nl/wetgeving/",
}
OWG = "{%s}" % NS["owg"]

# Dezelfde projectie als assets/home/home.js: kilometers rond het midden van Nederland.
LAT0, LON0 = 52.15, 5.3
KX = 111.32 * math.cos(math.radians(LAT0))
KY = 110.57
UNIT_KM = 0.1  # 100 meter per eenheid


def fetch(query: str, start: int) -> ET.Element:
    params = {
        "operation": "searchRetrieve",
        "version": "2.0",
        "maximumRecords": "1000",
        "startRecord": str(start),
        "query": query,
    }
    url = SRU + "?" + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as resp:
                return ET.fromstring(resp.read())
        except Exception as exc:  # netwerk of een halve pagina: even wachten en opnieuw
            if attempt == 3:
                raise
            print(f"  opnieuw na fout: {exc}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError("unreachable")


def lat_lon(text: str | None) -> tuple[float, float] | None:
    """owg:locatiepunt is "lat lon"."""
    if not text:
        return None
    parts = text.split()
    if len(parts) != 2:
        return None
    try:
        lat, lon = float(parts[0]), float(parts[1])
    except ValueError:
        return None
    return (lat, lon) if 50.5 < lat < 53.8 and 3.0 < lon < 7.4 else None


def centroid(wkt: str | None) -> tuple[float, float] | None:
    """owg:locatiegebied is WKT in "lon lat": het gemiddelde van de hoekpunten volstaat."""
    if not wkt:
        return None
    nums = re.findall(r"-?\d+(?:\.\d+)?", wkt)
    if len(nums) < 2:
        return None
    lons = [float(v) for v in nums[0::2]]
    lats = [float(v) for v in nums[1::2]]
    n = min(len(lons), len(lats))
    if n == 0:
        return None
    lat, lon = sum(lats[:n]) / n, sum(lons[:n]) / n
    return (lat, lon) if 50.5 < lat < 53.8 and 3.0 < lon < 7.4 else None


def point_of(record: ET.Element) -> tuple[float, float] | None:
    for mark in record.iter(OWG + "gebiedsmarkering"):
        for marker in list(mark):
            p = lat_lon(next((e.text for e in marker.iter(OWG + "locatiepunt")), None))
            if p:
                return p
            p = centroid(next((e.text for e in marker.iter(OWG + "locatiegebied")), None))
            if p:
                return p
    return None


def day_records(day: dt.date):
    query = (
        'c.product-area=="officielepublicaties" AND w.publicatienaam=="Gemeenteblad" '
        f'AND dt.available=="{day.isoformat()}"'
    )
    start = 1
    while True:
        root = fetch(query, start)
        records = root.findall(".//sru:record", NS)
        for record in records:
            yield record
        nxt = root.findtext(".//sru:nextRecordPosition", namespaces=NS)
        if not nxt or not records:
            return
        start = int(nxt)


def main() -> None:
    monday = dt.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else None
    if monday is None or monday.weekday() != 0:
        sys.exit("geef de maandag van de week, bijvoorbeeld 2026-12-07")
    days = [monday + dt.timedelta(days=i) for i in range(7)]

    seen: set[str] = set()
    total = 0
    gemeenten: set[str] = set()
    cells: list[tuple[int, int]] = []
    per_day = {}
    for day in days:
        count = mapped = 0
        for record in day_records(day):
            ident = record.findtext(".//dc:identifier", namespaces=NS) or ""
            if ident in seen:
                continue
            seen.add(ident)
            count += 1
            creator = record.findtext(".//dc:creator", namespaces=NS)
            if creator:
                gemeenten.add(creator.strip())
            p = point_of(record)
            if not p:
                continue
            lat, lon = p
            x = round((lon - LON0) * KX / UNIT_KM)
            y = round((LAT0 - lat) * KY / UNIT_KM)  # y naar beneden, zoals op het scherm
            cells.append((x, y))
            mapped += 1
        per_day[day.isoformat()] = {"total": count, "mapped": mapped}
        total += count
        print(f"{day}: {count} bekendmakingen, {mapped} met een plek", file=sys.stderr)

    # Sorteer zodat gzip de getallen goed inpakt; de volgorde zegt niets.
    cells.sort(key=lambda c: (c[1], c[0]))
    blob = b"".join(struct.pack("<hh", x, y) for x, y in cells)
    out = {
        "source": "Gemeenteblad via overheid.nl (KOOP), CC-0",
        "from": days[0].isoformat(),
        "to": days[-1].isoformat(),
        "total": total,
        "mapped": len(cells),
        "gemeenten": len(gemeenten),
        "perDay": per_day,
        "unitKm": UNIT_KM,
        "projection": {"lat0": LAT0, "lon0": LON0, "kx": round(KX, 4), "ky": KY},
        "points": base64.b64encode(blob).decode("ascii"),
    }
    target = Path("assets/home/data/week.json")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{target}: {total} bekendmakingen, {len(cells)} stippen, {len(gemeenten)} gemeenten",
          file=sys.stderr)


if __name__ == "__main__":
    main()
