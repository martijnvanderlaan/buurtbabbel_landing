#!/usr/bin/env python3
"""Maak de woff2-bestanden in assets/fonts uit de TTF's van de app.

Neemt dezelfde tekens als de bestaande subsets (Latijn met accenten, leestekens,
euroteken en pijlen), zodat elk gewicht er gelijk uitziet. Bron: de map
app/assets/fonts in de app-repo (SIL OFL, licenties staan naast de fonts).

Gebruik: python3 tools/fonts/subset.py <map met de TTF's> [Naam-Gewicht ...]
Nodig: pip install fonttools brotli
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

OUT = Path("assets/fonts")
REFERENCE = OUT / "Figtree-Regular.woff2"  # bepaalt de tekenset
DEFAULT = ["Figtree-Medium", "Figtree-ExtraBold", "Gabarito-Medium", "Gabarito-SemiBold", "Gabarito-Bold"]


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    names = sys.argv[2:] or DEFAULT
    unicodes = sorted(TTFont(REFERENCE).getBestCmap())
    for name in names:
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        font = TTFont(src / f"{name}.ttf")
        sub = subset.Subsetter(options)
        sub.populate(unicodes=unicodes)
        sub.subset(font)
        target = OUT / f"{name}.woff2"
        font.flavor = "woff2"
        font.save(target)
        print(f"{target}: {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
