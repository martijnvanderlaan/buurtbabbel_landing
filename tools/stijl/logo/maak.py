"""De logobestanden van BuurtBabbel, uit de letter zelf.

Het woordmerk is "buurtbabbel" in Gabarito ExtraBold met Het Middelpunt erachter, precies zoals
BrandLockup in de app het zet (app/lib/core/widgets/brand_lockup.dart): letters 0,02 em dichter op
elkaar, 0,01 em lucht na de r, 0,05 em voor de eerste stip, en stippen van 0,28 em op de lijn.
De letters worden omtrekken, dus niemand heeft het lettertype nodig.

  python3 maak.py <Gabarito-ExtraBold.ttf> <uitmap>
"""
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

INK, TEAL, WHITE, PAPER, LIGHT = "#1F1813", "#0B7670", "#FFFFFF", "#F8F3EB", "#31BFB6"
PIN = "M10.6066 10.6066A15 15 0 1 0 -10.6066 10.6066L0 21.2132Z"


def num(value):
    return f"{value:.2f}".rstrip("0").rstrip(".")


def word(ttf):
    """Pad van het woord en de x van het midden van de drie stippen, met 1 em = 1000."""
    font = TTFont(ttf)
    scale = 1000 / font["head"].unitsPerEm
    glyphs, names = font.getGlyphSet(), font.getGlyphOrder()
    face = hb.Face(hb.Blob.from_file_path(ttf))
    buffer = hb.Buffer()
    buffer.add_str("buurtbabbel")
    buffer.guess_segment_properties()
    hb.shape(hb.Font(face), buffer, {"kern": True, "liga": True})
    x, paths = 0.0, []
    for info, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
        pen = SVGPathPen(glyphs, ntos=num)
        glyphs[names[info.codepoint]].draw(TransformPen(pen, (scale, 0, 0, -scale, x + pos.x_offset * scale, 0)))
        paths.append(pen.getCommands())
        letter = "buurtbabbel"[info.cluster]
        x += pos.x_advance * scale + (10 if letter == "r" else -20)
    x += 50
    dot = 280 / 30  # één eenheid van het beeldmerk
    return "".join(paths), x + 52.5 * dot, dot, x + 105 * dot


def svg(view, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" role="img" aria-label="{title}">'
            f"<title>{title}</title>{body}</svg>\n")


def main(ttf, out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    letters, middle, unit, end = word(ttf)
    r = 15 * unit
    # De stippen staan op de lijn, de punt van de speld hangt eronder. Links en boven begint het vlak op de letter.
    left = 48
    view = f"{left} -681 {num(end - left)} {num(681 + (21.2132 - 15) * unit + 1)}"
    dots = (f'<circle cx="{num(middle - 37.5 * unit)}" cy="{num(-r)}" r="{num(r)}"/>'
            f'<circle cx="{num(middle + 37.5 * unit)}" cy="{num(-r)}" r="{num(r)}"/>')
    pin = f'<path transform="translate({num(middle)} {num(-r)}) scale({unit:.4f})" d="{PIN}"'

    def wordmark(ink, accent):
        return svg(view, f'<g fill="{ink}"><path d="{letters}"/>{dots}</g>{pin} fill="{accent}"/>', "BuurtBabbel")

    (out / "woordmerk.svg").write_text(wordmark(INK, TEAL))
    (out / "woordmerk-wit.svg").write_text(wordmark(WHITE, WHITE))
    (out / "woordmerk-donker.svg").write_text(wordmark(PAPER, LIGHT))
    (out / "woordmerk-inkt.svg").write_text(wordmark(INK, INK))

    def mark(ink, accent):
        return svg("-52.5 -15 105 36.2132", f'<g fill="{ink}"><circle cx="-37.5" r="15"/><circle cx="37.5" r="15"/></g><path fill="{accent}" d="{PIN}"/>', "BuurtBabbel")

    (out / "beeldmerk.svg").write_text(mark(INK, TEAL))
    (out / "beeldmerk-wit.svg").write_text(mark(WHITE, WHITE))
    (out / "beeldmerk-donker.svg").write_text(mark(PAPER, LIGHT))
    (out / "beeldmerk-inkt.svg").write_text(mark(INK, INK))

    # Het app-icoon: wit op zeegroen. Het beeldmerk is 716,8 van de 1024 breed en staat optisch in het midden (app/assets/icon/app_icon.svg).
    body = (f'<g transform="translate(512 490.7923) scale(6.826667)" fill="{WHITE}"><circle cx="-37.5" r="15"/><path d="{PIN}"/><circle cx="37.5" r="15"/></g>')
    (out / "app-icoon.svg").write_text(svg("0 0 1024 1024", f'<rect width="1024" height="1024" fill="{TEAL}"/>{body}', "BuurtBabbel"))
    (out / "app-icoon-rond.svg").write_text(svg("0 0 1024 1024", f'<rect width="1024" height="1024" rx="230" fill="{TEAL}"/>{body}', "BuurtBabbel"))
    print(view, "stip", num(2 * r), "klaar")


main(*sys.argv[1:])
