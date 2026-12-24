"""lichaam.py: hoofd, haar, hals, romp, armen en handen. Alles in centimeters, met gewone menselijke maten."""
import math, numpy as np
from vorm import *

# ------------------------------------------------------------------ hoofd (eigen assen: midden van de schedel op 0, neus naar +z)
def kop(o):
    """Gezicht en oren. o: kaak, kin, wang, lang, neus, oor (allemaal rond 1)."""
    kaak, kin, wang, lang, neus, oor = (o.get(n, 1.0) for n in ('kaak', 'kin', 'wang', 'lang', 'neus', 'oor'))
    h = Groep('huid', 30); L = lang
    if o.get('kind'):      # kinderhoofd: groter voorhoofd, korter en ronder gezicht
        h.ell((0, 3.0, -1.2), (7.7, 8.4, 9.2)).ell((0, -2.2, 1.3), (6.9, 7.6, 7.1), k=2.4).ell((0, -5.6, 2.2), (5.5, 4.7, 5.6), k=3).ell((0, -8.4, 4.8), (2.5, 1.9, 2.0), k=2.8)
        for z in (-1, 1): h.bol((z * 3.9, -4.6, 4.5), 3.0, k=2.8)
        for z in (-1, 1) if o.get('oren', 1) else (): h.ell((0, 0, 0), (1.0, 2.9, 1.9), m=T(z * 7.4, -1.6, -1.4) @ R('y', z * 30) @ R('x', -8), k=.5)
        return h
    h.ell((0, 3.2, -1.2), (7.5, 8.3, 9.2)).ell((0, -1.6 * L, 1.5), (6.5, 8.4 * L, 7.1), k=2.2)
    h.ell((0, -6.2 * L, 2.3), (5.1 * kaak, 5.0, 5.9), k=3).ell((0, -9.5 * L, 5.5), (2.5 * kin, 2.1 * kin, 2.2), k=2.6)
    for z in (-1, 1): h.bol((z * 3.8, -3.5 * L, 5.1), 2.7 * wang, k=2.8)
    if o.get('neus3d'):
        h.kegel((0, .8, 7.9), (0, -2.6 * L, 9.4 + .9 * neus), .8, 1.3 * neus, k=1.2)
        for z in (-1, 1): h.bol((z * 1.2 * neus, -2.9 * L, 9.0), .95 * neus, k=.8)
    for z in (-1, 1) if o.get('oren', 1) else ():
        h.ell((0, 0, 0), (1.0, 3.0 * oor, 1.9 * oor), m=T(z * 7.35, -.9, -1.4) @ R('y', z * 28) @ R('x', -8), k=.5)
    return h

def opening(g, y=6.2, b=7.0, hoek=2.6, diep=12.5, z=13.0, k=.3, onder=-22):
    """Haalt het gezicht uit een haarvorm: haarlijn op hoogte y, halve breedte b, hoek = hoe vierkant."""
    h = (y - onder) / 2; g.ell((0, y - h, z), (b, h, diep), op=1, k=k, n=hoek); return g

def haar(o):
    s = o.get('haar', 'kort'); G = []; k = Groep('haar', 40)
    if s == 'kort':
        k.ell((0, 3.9, -1.5), (8.2, 9.1, 9.9)); k.ell((1.2, 10.2, 3.2), (6.2, 3.1, 5.0), k=2.5); opening(k, 6.6, 6.7, 3.2); k.vlak((0, -1, .35), 1.4, k=.3)
    elif s == 'fade':
        k.ell((0, 3.7, -1.4), (7.75, 8.75, 9.55)); opening(k, 7.0, 6.35, 4.5, diep=13); k.vlak((0, -1, .3), .4, k=.2)
    elif s == 'knot':
        k.ell((0, 3.9, -1.7), (8.5, 9.4, 10.2)); opening(k, 6.4, 7.0, 2.1, diep=13.4); k.vlak((0, -1, .5), 2.0, k=.4)
        q = Groep('haar', 26); q.ell((0, 0, 0), (4.6, 4.1, 4.4), m=T(1.0, 14.0, -4.6) @ R('z', -8)); G.append(q)
    elif s == 'bob':
        k.ell((0, 1.6, -1.2), (9.3, 11.0, 10.2), n=2.5); k.doos((0, -8.2, 13), (6.15, 11.6, 11), 2.2, op=1, k=.4); k.vlak((0, -1, .12), 8.6, k=.5)
    elif s == 'lang':
        k.ell((0, 3.9, -1.7), (8.5, 9.4, 10.2)); opening(k, 7.6, 6.9, 1.9, diep=13.6); k.vlak((0, -1, .5), 4.5, k=.4)
        for z in (-1, 1): k.bocht((z * 6.9, 4.0, 3.6), (z * 10.4, -6, .5), (z * 9.2, -17.5, .5 if z > 0 else -4), 2.3, 2.6, k=1.4)
        q = Groep('haar', 6); q.ell((0, -6, -7), (10.2, 17, 5.6)); G.append(q)
    elif s == 'staart':
        k.ell((0, 3.6, -1.5), (8.0, 9.0, 9.9)); opening(k, 7.1, 6.7, 2.1, diep=13.4); k.vlak((0, -1, .55), 1.6, k=.3)
        q = Groep('haar', 24); q.bocht((0, 8.5, -10.5), (10.5, 12.5, -15), (12.5, -7.5, -12), 3.0, 1.1); q.ell((4.6, 9.4, -12.2), (3.2, 3.2, 3), k=1.5); G.append(q)
    elif s == 'afro':
        k.ell((0, 5.2, -2.6), (13.4, 12.8, 12.6))
        rng = np.random.default_rng(3)
        for i in range(26):
            a = i / 26 * 2 * math.pi; r = 12.3 + rng.uniform(-.4, .5)
            if -2.6 < a - 1.5 * math.pi < -.0 or True: k.bol((r * math.cos(a), 5.2 + .95 * r * math.sin(a), -2.6 + rng.uniform(-2, 2)), 2.3 + rng.uniform(-.3, .5), k=1.2)
        opening(k, 6.2, 6.7, 2.4, diep=14.5); k.vlak((0, -1, .2), 6.0, k=.6)
    elif s == 'krul':
        n = 74; gr = math.pi * (3 - math.sqrt(5)); rng = np.random.default_rng(5); k.ell((0, 3.9, -1.7), (8.3, 9.0, 9.9))
        for i in range(n):
            y = 1 - 1.25 * i / n; r = math.sqrt(max(0, 1 - y * y)); a = i * gr; x, z = r * math.cos(a), r * math.sin(a)
            if z > .35 and y < .62: continue
            k.bol((8.6 * x, 3.9 + 9.3 * y, -1.7 + 9.4 * z), 2.7 + rng.uniform(-.4, .5), k=.7)
        opening(k, 6.9, 6.3, 2.3, diep=12.2, z=13.4, k=.6); k.vlak((0, -1, .3), 1.8, k=.8)
    elif s == 'bolletjes':
        k.ell((0, 3.6, -1.5), (7.9, 8.9, 9.8)); opening(k, 7.0, 6.9, 2.0, diep=13.6); k.vlak((0, -1, .5), 1.2, k=.3)
        for z in (-1, 1): q = Groep('haar', 24); q.bol((z * 8.2, 11.2, -2.6), 4.7); G.append(q)
    elif s == 'kuif':
        k.ell((0, 3.9, -1.5), (8.3, 9.2, 9.9)); k.ell((0, 0, 0), (7.4, 3.6, 5.6), m=T(1.8, 10.8, 3.4) @ R('z', -12), k=2.2); k.ell((0, 0, 0), (3.6, 1.9, 3.2), m=T(7.4, 11.0, 4.4) @ R('z', -28), k=1.6)
        opening(k, 6.4, 6.9, 2.6); k.vlak((0, -1, .3), 1.2, k=.3)
    elif s == 'krans':  # kaal met een randje haar
        k.ell((0, 1.4, -2.2), (8.3, 6.0, 9.4)); k.ell((0, 9.4, 0), (12, 7.0, 14), op=1, k=.6); k.vlak((0, -1, .3), 2.4, k=.5); k.vlak((0, 0, 1), 2.6, k=.5)
    elif s == 'doek':
        k = Groep('doek', 40); k.ell((0, 3.2, -1.6), (9.0, 10.0, 10.6)).ell((0, -8.5, -.6), (7.9, 6.6, 8.4), k=4); k.ell((0, -1.6, 12.6), (6.2, 8.3, 12.4), op=1, k=.5, n=2.15)
    if k.items: G.insert(0, k)
    if o.get('hoed') == 'helm':
        q = Groep('helm', 50); q.ell((0, 5.4, -1.2), (10.1, 10.0, 11.6)); q.vlak((0, -1, .06), -5.2, k=.6); G.append(q)
        q = Groep('helm', 51); q.ell((0, 5.6, 1.4), (11.6, 1.05, 13.4)); q.vlak((0, -1, .0), 5, k=.1); G.append(q)
        q = Groep('helm', 52); q.ell((0, 5.6, -1.2), (2.0, 10.9, 12.3), n=2.6); q.vlak((0, -1, .06), -6.2, k=.6); G.append(q)
    if o.get('hoed') == 'pet':  # platte pet
        q = Groep('pet', 50); q.ell((0, 0, 0), (9.6, 4.6, 11.6), m=T(0, 9.0, -.6) @ R('x', 14)); q.vlak((0, -1, .16), -6.0, k=.8); G.append(q)
        q = Groep('pet', 49); q.ell((0, 0, 0), (7.4, .8, 6.2), m=T(0, 6.4, 8.6) @ R('x', 20)); G.append(q)
    if o.get('koptel'):
        q = Groep('koptel', 48); q.ring(9.6, 1.0, .8, 1.5, m=T(0, 2.6, -1.8) @ R('x', 90) @ S(1, 1, 1)); 
        q = Groep('koptel', 48)
        for i in range(24):
            a = math.pi * (i / 24); b = math.pi * ((i + 1) / 24); q.kegel((9.4 * math.cos(a), 1.4 + 12.2 * math.sin(a), -1.6), (9.4 * math.cos(b), 1.4 + 12.2 * math.sin(b), -1.6), .95, .95, k=0)
        G.append(q)
        for z in (-1, 1): q = Groep('koptel2', 49); q.ell((z * 9.2, -.8, -1.0), (2.1, 4.2, 3.5), n=2.6); G.append(q)
    if o.get('baard'):
        b = Groep('baard', 34); L = o.get('lang', 1.0); v = o.get('baard_vol', 1.0)
        b.ell((0, -4.6 * L, 1.4), (7.1, 6.6, 6.9)).ell((0, -7.4 * L - v, 3.0), (5.9 * o.get('kaak', 1), 5.2 + v, 6.0 + .5 * v), k=2.5)
        b.ell((0, 1.9, 9.5), (8.4, 6.6, 9.0), op=1, k=.5, n=2.4)      # wangen vrij
        b.ell((0, -5.6 * L, 11.5), (2.7, 1.25, 5.5), op=1, k=.4)      # mond vrij
        G.append(b)
    if o.get('snor'):
        b = Groep('snor', 36); L = o.get('lang', 1.0)
        for z in (-1, 1): b.bocht((z * .2, -3.9 * L, 9.6), (z * 2.6, -3.9 * L, 9.4), (z * 4.9, -6.0 * L, 7.4), 1.15, .5, k=.5)
        G.append(b)
    if o.get('oorbel'):
        for z in (-1, 1): b = Groep('oorbel', 45); b.bol((z * 7.7, -4.9, -.6), 1.05); G.append(b)
    return G

# ------------------------------------------------------------------ handen (pols op 0, vingers langs +y, rug van de hand naar +z, duim aan +x)
def hand(M, buig=(12, 18, 14), spreid=0.0, duim=(38, 18), kant=1, s=1.0, stof='huid', laag=70, knijp=None):
    """buig = kromming per kootje in graden (naar de palm). kant = -1 spiegelt."""
    g = Groep(stof, laag); m0 = M @ S(kant * s, s, s)
    g.ell((0, 4.6, 0), (4.0, 5.4, 1.75), m=m0, n=2.6); g.kegel((0, -.2, 0), (0, 2.8, 0), 2.45, 3.0, m=m0, k=1.6)
    len_ = [(3.7, 2.4, 1.9), (4.2, 2.7, 2.0), (3.9, 2.5, 1.9), (3.0, 1.9, 1.7)]
    for i, (a, b, c) in enumerate(len_):
        x = 2.85 - i * 1.9; m = m0 @ T(x, 8.4 - (.5 if i in (0,) else .0) - (1.0 if i == 3 else 0), 0) @ R('z', (i - 1.5) * spreid); r = .98 if i < 3 else .86
        bb = buig if knijp is None else [q + knijp * (i - 1.5) for q in buig]
        for j, (l, hoek) in enumerate(zip((a, b, c), bb)):
            m = m @ R('x', -hoek); g.kegel((0, 0, 0), (0, l, 0), r, r * .95, m=m, k=.35 if j else .9); m = m @ T(0, l, 0); r *= .95
    d1, d2 = duim; m = m0 @ T(2.9, 2.0, -.4) @ R('z', -d1) @ R('x', -8); g.kegel((0, 0, 0), (0, 4.0, 0), 1.55, 1.2, m=m, k=1.4); m = m @ T(0, 4.0, 0) @ R('z', d2); g.kegel((0, 0, 0), (0, 3.0, 0), 1.15, .95, m=m, k=.3)
    return g

def arm(sch, elb, pols, stof='trui', laag=60, r=(5.3, 4.7, 3.6), k=1.6):
    g = Groep(stof, laag); g.kegel(sch, elb, r[0], r[1]).kegel(elb, pols, r[1], r[2], k=k); return g

# ------------------------------------------------------------------ romp, hals en kraag
def romp(o):
    """sb = halve schouderbreedte, b = borst, buik; de romp leunt iets naar voren."""
    sb, bo, hh = o.get('sb', 17.0), o.get('borst', 1.0), o.get('hals', 1.0); G = []
    t = Groep(o.get('romp', 'trui'), 10); sy = o.get('sy', 12.4)
    t.ell((0, -4, -18.5), (sb * bo + .4, 21, 10.8 * bo), n=2.2).kegel((0, sy + 6.0, -18.5), (sb - .8, sy, -17), 4.6, 5.2, k=5).kegel((0, sy + 6.0, -18.5), (-sb + .8, sy, -17), 4.6, 5.2, k=5)
    G.append(t)
    n = Groep('huid', 20); n.kegel((0, sy + 14.5, -13.2), (0, sy + 2.5, -17.2), 5.3 * hh, 5.9 * hh); G.append(n)
    kr = o.get('kraag', 'boord'); M = T(0, sy + 6.0, -16.4) @ R('x', 17)
    if kr == 'boord': b = Groep('boord', 22); b.ring(6.7 * hh, 6.4 * hh, .85, 1.15, m=M); G.append(b)
    elif kr == 'col':
        b = Groep('boord', 22); b.buis(-3.5, 3.4, 6.9 * hh, 6.5 * hh, 1.2, m=T(0, sy + 7.2, -15.6) @ R('x', 14)); G.append(b)
    elif kr == 'sjaal':
        b = Groep('sjaal', 24); b.ring(6.9, 6.8, 2.3, 2.2, m=T(.2, sy + 6.6, -15.8) @ R('x', 14) @ R('z', 5)); b.ring(7.7, 7.4, 2.3, 2.1, m=T(-.3, sy + 3.9, -15.2) @ R('x', 20) @ R('z', -6), k=.35); G.append(b)
        b = Groep('sjaal', 23); b.bocht((2.5, sy + 3.5, -8.6), (4.8, sy - 4, -7.0), (5.0, sy - 14, -6.4), 2.5, 2.7, m=None); G.append(b)
    elif kr == 'jas':  # opstaande kraag van een jas, open aan de voorkant
        b = Groep('kraag', 24, schil=.45); b.buis(-3.0, 4.6, 7.9, 7.3, .2, m=T(0, sy + 5.6, -16.0) @ R('x', 12)); b.doos((0, 0, 9), (2.6, 12, 8), .4, m=T(.6, sy + 6, -14), op=1); G.append(b)
    elif kr == 'capuchon':
        b = Groep('trui', 21); b.ring(9.2, 7.6, 3.4, 3.0, m=T(0, sy + 5.0, -18.6) @ R('x', 24)); G.append(b)
        b = Groep('boord', 22); b.ring(6.6, 6.3, .8, 1.0, m=M); G.append(b)
    return G
