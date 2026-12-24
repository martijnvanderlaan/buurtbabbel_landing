"""houding.py: hoe iemand aan de schutting staat."""
import numpy as np
from vorm import *
from lichaam import hand, arm
def assen(p, y, z):
    """Stand met oorsprong p, vingers langs y, rug van de hand richting z."""
    y = np.array(y, float); y /= np.linalg.norm(y); z = np.array(z, float); z -= y * z.dot(y); z /= np.linalg.norm(z); x = np.cross(y, z); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, y, z, p; return m
def spiegel(gr):
    for g in gr: g.met(S(-1, 1, 1))
    return gr
def houding(o):
    sb, sy = o.get('sb', 17.0), o.get('sy', 12.4); h = o.get('houding', 'over'); m = o.get('mouw', 'trui'); d = o.get('armdik', 1.0); r = (5.2 * d, 4.6 * d, 3.5 * d); G = []
    e = sb + 8.6
    cuff = lambda p, q, laag, dik=3.9: Groep(o.get('manchet', 'boord'), laag).kegel(p, q, dik * d, dik * d)
    if h == 'over':      # armen over elkaar op de rand, een hand op de andere mouw
        G += [arm((sb - .5, sy, -17), (e, 4.4, -7.5), (-3, 4.2, -4.6), m, 58, r)]
        G += [arm((-sb + .5, sy, -17), (-e, 4.6, -6.5), (5.5, 4.9, .8), m, 60, r), cuff((5.2, 4.9, .7), (7.0, 4.9, .9), 62)]
        G += [hand(assen((8.2, 4.9, 1.0), (1, -.02, -.10), (0, .35, 1)), (6, 16, 14), 3, (30, 20), kant=-1, s=.98)]
    elif h == 'kin':     # kin op de hand
        G += [arm((sb - .5, sy, -17), (e - 1, 4.4, -8), (-6, 4.2, -3.5), m, 58, r), cuff((-5.6, 4.2, -3.5), (-7.4, 4.2, -3.3), 59)]
        G += [hand(assen((-8.4, 4.2, -3.2), (-1, 0, .06), (0, .5, 1)), (8, 20, 16), 3, (24, 16), kant=1, s=.96)]
        G += [arm((-sb + .5, sy, -17), (-9, 3.4, -.5), (-6.2, 15.5, -1.5), m, 64, r), cuff((-6.3, 14.9, -1.5), (-5.9, 16.8, -1.6), 66)]
        G += [hand(assen((-5.6, 18.0, -1.7), (.18, 1, -.12), (-.9, .1, .45)), (58, 82, 40), 0, (8, 30), kant=1, s=.94, laag=72)]
    elif h == 'rand':    # vingers over de rand
        for z in (-1, 1):
            G += [arm((z * (sb - .5), sy - 1, -17), (z * (sb + 4), 1, -9), (z * (sb - 5.5), 1.6, -5), m, 58, r)]
            G += [hand(assen((z * (sb - 5.5), 2.3, -4.6), (0, .10, 1), (0, 1, 0)), (26, 62, 8), 4, (40, 10), kant=-z, s=.86, laag=70)]
    elif h == 'mok':
        G += [arm((sb - .5, sy, -17), (e, 4.4, -7.5), (0, 4.2, -3.8), m, 58, r), cuff((0, 4.2, -3.8), (-1.8, 4.2, -3.6), 59)]
        G += [hand(assen((-2.8, 4.2, -3.4), (-1, 0, .06), (0, .5, 1)), (8, 20, 16), 3, (24, 16), kant=1, s=.96)]
        G += [arm((-sb + .5, sy, -17), (-sb + 1, 3.6, -1.5), (-10.4, 14.0, .5), m, 64, r), cuff((-10.9, 13.2, .4), (-10.1, 14.8, .6), 66)]
        k = Groep('mok', 74); M = T(-4.6, 19.0, 2.0); k.buis(-4.8, 4.8, 3.7, 4.1, .5, m=M); k.buis(-3.8, 6, 3.1, 3.5, .4, m=M, op=1); G.append(k)
        k = Groep('mok', 73); k.ring(2.5, 2.7, .75, .75, m=M @ T(4.6, 0, 0) @ R('x', 90)); G.append(k)
        G += [hand(assen((-9.6, 15.9, .8), (.42, .9, .16), (-.55, .05, .84)), (36, 40, 26), 1, (52, -8), kant=-1, s=.95, laag=76)]
    elif h == 'zwaai':
        G += [arm((sb - .5, sy, -17), (e, 4.4, -7.5), (0, 4.2, -3.8), m, 58, r), cuff((0, 4.2, -3.8), (-1.8, 4.2, -3.6), 59)]
        G += [hand(assen((-2.8, 4.2, -3.4), (-1, 0, .06), (0, .5, 1)), (8, 20, 16), 3, (24, 16), kant=1, s=.96)]
        G += [arm((-sb + .5, sy, -17), (-sb - 9, 6.5, -9), (-sb - 12.5, 25, -6), m, 64, r), cuff((-sb - 12.4, 24.4, -6), (-sb - 12.8, 26.4, -5.8), 66)]
        G += [hand(assen((-sb - 13.0, 27.6, -5.6), (-.10, 1, .06), (.1, .1, -1)), (4, 4, 4), 9, (46, 8), kant=1, s=1.0, laag=72)]
    if o.get('spiegel'): spiegel(G)
    return G
