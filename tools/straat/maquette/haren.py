"""haren.py: kapsels en hoofddeksels, in hoofdmaten (midden van de schedel op 0). Alles met laag < 15 hangt achter het lijf."""
import math, numpy as np
from vorm import *
def opening(g, y=6.2, b=7.0, hoek=2.6, diep=12.5, z=13.0, k=.3, onder=-22, x=0): h = (y - onder) / 2; g.ell((x, y - h, z), (b, h, diep), op=1, k=k, n=hoek); return g
def hp(az, el, r=(8.5, 9.4, 10.2), c=(0, 3.9, -1.7)):
    """Een plek op het haar: az = naar opzij (graden, + is rechts), el = omhoog."""
    a, e = math.radians(az), math.radians(el); return (c[0] + r[0] * math.sin(a) * math.cos(e), c[1] + r[1] * math.sin(e), c[2] + r[2] * math.cos(a) * math.cos(e))
def haren(o):
    """Geeft (groepen, lokken). Een lok is een lijntje: ([punten], [diktes])."""
    s = o.get('haar', 'kort'); G, lok = [], []; k = Groep('haar', 40)
    if s == 'kort':
        k.ell((0, 3.9, -1.5), (8.15, 9.1, 9.9)); k.ell((1.4, 10.0, 3.0), (6.4, 3.3, 5.2), k=2.6); opening(k, 6.7, 6.7, 3.0); k.vlak((0, -1, .35), 1.0, k=.3)
        lok += [([hp(-28, 34, (8.3, 9.6, 10.6)), hp(-6, 50, (8.3, 9.6, 10.6)), hp(22, 60, (8.3, 9.6, 10.6))], [.08, .24, .06]), ([hp(2, 32, (8.3, 9.4, 10.6)), hp(22, 42, (8.3, 9.6, 10.6)), hp(44, 46, (8.3, 9.6, 10.6))], [.08, .22, .06])]
    elif s == 'fade':
        k.ell((0, 3.7, -1.4), (7.75, 8.75, 9.55)); opening(k, 7.0, 6.35, 4.5, diep=13); k.vlak((0, -1, .3), .4, k=.2)
    elif s == 'grijs':    # kort en dun, met inhammen
        k.ell((0, 3.8, -1.7), (8.0, 8.8, 9.8)); opening(k, 7.8, 5.2, 2.2, diep=13.0)
        for z in (-1, 1): opening(k, 8.2, 3.2, 2.0, diep=12.6, x=z * 3.6)
        k.vlak((0, -1, .3), 1.6, k=.3)
    elif s == 'knot':
        k.ell((0, 3.9, -1.7), (8.5, 9.4, 10.2)); opening(k, 6.4, 7.0, 2.1, diep=13.4); k.vlak((0, -1, .5), 2.0, k=.4); q = Groep('haar', 41); q.ell((0, 0, 0), (5.2, 4.5, 4.9), m=T(.6, 14.0, -4.4) @ R('z', -8)); G.append(q)
        lok += [([hp(a, 30), hp(a * .72, 52), hp(a * .3, 74)], [.06, .20, .10]) for a in (-34, 2, 36, 62)]; lok += [([(-1.8, 15.6, .6), (1.4, 16.4, .4), (3.8, 14.2, .2)], [.06, .22, .06]), ([(-2.6, 13.0, .5), (.4, 13.6, 1.0), (3.2, 12.0, .4)], [.06, .20, .06])]
    elif s == 'bob':
        k.ell((0, 3.6, -1.6), (9.0, 9.9, 10.3)); k.buis(-9.2, 4.2, 9.9, 9.0, .6, z=1.02, m=T(0, 0, -1.6), k=1.0); k.doos((0, -9.0, 13), (6.3, 14.3, 11.6), 1.6, op=1, k=.3)
        lok += [([hp(a, 16, (9.0, 9.9, 10.3), (0, 3.6, -1.6)), hp(a * .9, 42, (9.0, 9.9, 10.3), (0, 3.6, -1.6)), hp(a * .6, 66, (9.0, 9.9, 10.3), (0, 3.6, -1.6))], [.16, .2, .05]) for a in (-26, 6, 34)]
    elif s == 'lang':
        k.ell((0, 3.9, -1.7), (8.6, 9.5, 10.2)); opening(k, 8.6, 6.7, 1.75, diep=13.6, x=-.6); k.vlak((0, -1, .5), 5.0, k=.4); v = o.get('lok_kant', 1)
        k.ell((0, 0, 0), (3.3, 14.5, 3.6), m=T(v * 9.2, -8.5, .6) @ R('z', v * 5) @ R('x', 6), k=3.2, n=2.2); k.ell((0, 0, 0), (2.6, 9.0, 4.2), m=T(-v * 8.0, -3.5, -2.0) @ R('z', -v * 4), k=2.6)
        q = Groep('haar', 6); q.ell((0, -7, -7.5), (10.4, 17, 5.4), n=2.3); G.append(q)
        lok += [([(v * 8.2, 3, 5), (v * 9.6, -7, 4.6), (v * 9.4, -19, 4)], [.06, .24, .08]), ([(v * 9.8, 0, 3), (v * 11.0, -8, 3), (v * 10.8, -16, 3)], [.05, .18, .06]), ([hp(-14, 42), hp(-30, 34), hp(-52, 16)], [.06, .2, .06]), ([hp(12, 48), hp(34, 40), hp(58, 20)], [.06, .22, .06])]
    elif s == 'staart':
        k.ell((0, 3.6, -1.5), (8.05, 9.05, 9.9)); opening(k, 7.3, 6.7, 2.1, diep=13.4); k.vlak((0, -1, .55), 1.6, k=.3); v = o.get('lok_kant', 1); q = Groep('haar', 14)
        q.bocht((v * 1, 9.5, -10.5), (v * 13.5, 14.0, -14), (v * 13.0, -4.5, -11), 3.6, 2.9); q.bocht((v * 12.6, 1.5, -11.5), (v * 13.2, -8, -10.5), (v * 9.4, -14.5, -10), 3.0, .7, k=2); G.append(q)
        lok += [([hp(a, 34), hp(a * .8 + v * 8, 54), hp(a * .4 + v * 22, 74)], [.06, .20, .08]) for a in (-34, 0, 34)]
    elif s == 'afro':
        k.ell((0, 5.0, -2.6), (12.2, 11.6, 11.8)); rng = np.random.default_rng(3)
        for i in range(34): a = i / 34 * 2 * math.pi; r = 10.9 + rng.uniform(-.2, .3); k.bol((r * math.cos(a), 5.0 + .95 * r * math.sin(a), -2.6 + rng.uniform(-1, 1)), 2.05 + rng.uniform(-.2, .25), k=2.2)
        opening(k, 6.6, 6.7, 2.3, diep=14.5); k.vlak((0, -1, .2), 5.0, k=1.0)
    elif s == 'krul':
        n = 84; gr = math.pi * (3 - math.sqrt(5)); rng = np.random.default_rng(8); k.ell((0, 3.9, -1.9), (8.4, 9.2, 9.9))
        for i in range(n):
            y = 1 - 1.62 * i / n; r = math.sqrt(max(0, 1 - y * y)); a = i * gr; x, z = r * math.cos(a), r * math.sin(a)
            if z > .30 and y < .55: continue
            k.bol((9.3 * x * (1.08 if y < 0 else 1), 3.6 + 9.8 * y * (1.12 if y < 0 else 1), -1.9 + 9.6 * z), 2.9 + rng.uniform(-.4, .6), k=.9)
        opening(k, 6.9, 6.3, 2.3, diep=12.2, z=13.4, k=.7)
    elif s == 'bolletjes':
        k.ell((0, 3.6, -1.5), (7.95, 8.9, 9.8)); opening(k, 7.0, 6.9, 2.0, diep=13.6); k.vlak((0, -1, .5), 1.2, k=.3)
        for z in (-1, 1): q = Groep('haar', 41); q.bol((z * 8.0, 11.4, -2.8), 5.0); G.append(q); q = Groep('strik', 39); q.ring(2.6, 2.6, .9, .9, m=T(z * 6.0, 8.6, -2.2) @ R('z', -z * 44)); G.append(q)
        lok += [([(0, 7.4, 8.0), (0, 10.4, 5.2), (0, 12.3, 0)], [.13, .13, .10])]
    elif s == 'kuif':
        k.ell((0, 3.9, -1.5), (8.3, 9.2, 9.9)); k.ell((0, 0, 0), (7.6, 3.7, 5.8), m=T(1.4, 10.6, 3.4) @ R('z', -10), k=2.4); k.ell((0, 0, 0), (3.4, 1.9, 3.2), m=T(6.9, 11.4, 4.2) @ R('z', -24), k=1.8); opening(k, 6.4, 6.9, 2.6); k.vlak((0, -1, .3), 1.2, k=.3)
        lok += [([(-4.8, 8.6, 9), (-.8, 11.4, 8), (4.6, 12.0, 6)], [.06, .24, .06]), ([(-1.6, 8.0, 9), (2.0, 10.0, 8), (6.4, 10.6, 6)], [.06, .22, .06])]
    elif s == 'krans':
        k.ell((0, 1.0, -2.6), (8.35, 6.4, 9.4)); k.ell((0, 9.8, 1), (12, 7.4, 14), op=1, k=.6); k.vlak((0, -1, .3), 3.0, k=.5); k.vlak((0, 0, 1), 2.4, k=.5)
    elif s == 'doek':
        k = Groep('doek', 40); k.ell((0, 3.0, -1.4), (9.0, 10.3, 10.7)).ell((0, -7.6, -.2), (7.7, 7.6, 8.6), k=5); k.ell((0, -1.9, 12.8), (5.9, 8.3, 12.4), op=1, k=.5, n=2.15); q = Groep('doek', 41); q.ring(6.35, 8.75, 1.15, 1.5, m=T(0, -1.9, 3.9) @ R('x', 84)); G.append(q)
        lok += [([hp(-58, -4, (9.1, 10.4, 10.8), (0, 3, -1.4)), hp(-46, 34, (9.1, 10.4, 10.8), (0, 3, -1.4)), hp(-10, 62, (9.1, 10.4, 10.8), (0, 3, -1.4))], [.06, .24, .06]), ([hp(60, 0, (9.1, 10.4, 10.8), (0, 3, -1.4)), hp(52, 30, (9.1, 10.4, 10.8), (0, 3, -1.4)), hp(30, 52, (9.1, 10.4, 10.8), (0, 3, -1.4))], [.06, .24, .06])]
    hoed = o.get('hoed')
    if hoed in ('helm', 'pet'): k.vlak((0, 1, -.12), 7.4 if hoed == 'helm' else 7.0); lok = []
    if k.items: G.insert(0, k)
    if hoed == 'helm':
        q = Groep('helm', 50); q.ell((0, 5.6, -1.2), (9.9, 10.4, 11.4)); q.vlak((0, -1, .08), -5.6, k=.3); G.append(q)
        q = Groep('helm', 51); q.ell((0, 5.9, 1.6), (11.0, 1.0, 13.0)); G.append(q); q = Groep('helm', 52); q.ell((0, 5.6, -1.2), (1.9, 11.2, 12.1), n=2.8); q.vlak((0, -1, .08), -6.4, k=.4); G.append(q)
    if hoed == 'pet':
        q = Groep('pet', 50); q.ell((0, 0, 0), (9.5, 5.2, 11.8), m=T(0, 7.6, -1.4) @ R('x', 9)); q.vlak((0, -1, .10), -5.6, k=.5); G.append(q); q = Groep('pet', 51); q.ell((0, 0, 0), (7.6, .75, 6.6), m=T(0, 6.0, 7.6) @ R('x', 13)); G.append(q)
        lok += [([(-6.8, 8.6, 6), (-1.5, 11.4, 5.0), (4.6, 11.9, 3)], [.06, .20, .06]), ([(6.4, 8.2, 7), (7.8, 9.8, 3), (7.0, 11.0, 0)], [.06, .18, .06])]
    if o.get('koptel'):
        q = Groep('koptel', 48)
        for i in range(24): a, b = math.pi * i / 24, math.pi * (i + 1) / 24; q.kegel((9.4 * math.cos(a), 1.4 + 11.7 * math.sin(a), -1.6), (9.4 * math.cos(b), 1.4 + 11.7 * math.sin(b), -1.6), .95, .95)
        G.append(q)
        for z in (-1, 1): q = Groep('koptel2', 49); q.ell((z * 9.0, -.8, -1.0), (2.1, 4.2, 3.5), n=2.6); G.append(q)
    L = o.get('lang', 1.0)
    if o.get('baard'):
        b = Groep('baard', 34); v = o.get('baard_vol', 1.0)
        if o.get('stoppel'): b.ell((0, -4.4 * L, .9), (7.0, 6.0, 6.7)).ell((0, -7.1 * L, 2.9), (5.75 * o.get('kaak', 1), 5.2, 6.15), k=2.2).ell((0, -9.3 * L, 5.0), (4.3 * o.get('kaak', 1), 3.0, 4.7), k=1.6); b.ell((0, 1.7, 9.7), (7.6, 6.2, 8.6), op=1, k=.4, n=2.5); G.append(b)
        else: b.ell((0, -4.6 * L, 1.4), (7.1, 6.6, 6.9)).ell((0, -7.4 * L - v, 3.0), (5.9 * o.get('kaak', 1), 5.2 + v, 6.0 + .5 * v), k=2.5); b.ell((0, 2.1, 9.5), (8.4, 6.6, 9.0), op=1, k=.5, n=2.4); G.append(b)
    if o.get('snor'):
        b = Groep('snor', 36)
        for z in (-1, 1): b.bocht((z * .2, -4.6 * L, 9.4), (z * 2.8, -4.5 * L, 9.2), (z * 5.0, -6.7 * L, 7.2), 1.2, .5, k=.5)
        G.append(b)
    if o.get('oorbel'):
        for z in (-1, 1): b = Groep('oorbel', 45); b.bol((z * 7.8, -4.9, -.6), 1.05) if o['oorbel'] == 1 else b.ring(1.5, 1.5, .28, .28, m=T(z * 7.8, -5.4, -.6) @ R('x', 90)); G.append(b)
    if o.get('gehoor'): b = Groep('gehoor', 46); b.bocht((7.6, 1.2, -2.6), (9.6, 1.0, -3.4), (8.6, -2.0, -3.8), .8, .75); G.append(b)
    return G, lok
