"""gezicht.py: ogen, wenkbrauwen, neus en mond. Niet geboetseerd maar getekend, precies op het hoofd geprojecteerd."""
import math, numpy as np
from vorm import *
ELL_, CONE_ = 0, 1
def afstand(groep, P):
    """De afstand tot een groep, voor punten P (N x 3). Alleen ellipsen en kegels: genoeg voor een gezicht."""
    P = np.asarray(P, float); d = np.full(len(P), 1e9); H = np.c_[P, np.ones(len(P))]
    for t, op, k, s, inv, a, m in groep.items:
        if op or t not in (ELL_, CONE_): continue
        q = (H @ inv.T)[:, :3]
        if t == ELL_: k0 = np.linalg.norm(q / a[:3], axis=1); k1 = np.linalg.norm(q / np.square(a[:3]), axis=1); e = k0 * (k0 - 1) / np.maximum(k1, 1e-6)
        else:
            A, B = np.array(a[0:3]), np.array(a[3:6]); u = np.clip(((q - A) @ (B - A)) / ((B - A) @ (B - A)), 0, 1); e = np.linalg.norm(q - A - np.outer(u, B - A), axis=1) - (a[6] + (a[7] - a[6]) * u)
        e = e * s; h = np.maximum(k - np.abs(d - e), 0) / k if k > 0 else 0; d = np.minimum(d, e) - h * h * k * .25
    return d
class Gezicht:
    def __init__(self, huid, H): self.g, self.H = huid, H; self.as_ = H[:3, 2] / np.linalg.norm(H[:3, 2])
    def op(self, pts, uit=0.0):
        """Punten (x, y) in hoofdmaten naar plekken op de huid; uit = hoeveel ervoor."""
        P = np.array([(self.H @ np.array([x, y, 15.0, 1]))[:3] for x, y in pts])
        for _ in range(60): P = P - np.outer(np.clip(afstand(self.g, P), -2, 4) * .8, self.as_)
        return P + self.as_ * uit
    def vast(self, pts): return np.array([(self.H @ np.array([*p, 1.0]))[:3] for p in pts])
    @property
    def s(self): return np.linalg.norm(self.H[:3, 1])
def boog(pts, n=9):
    """Vloeiend door een paar punten (Catmull-Rom)."""
    p = np.array(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); uit = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=i == len(p) - 3): uit.append(.5 * ((2 * p[i]) + (-p[i - 1] + p[i + 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (-p[i - 1] + 3 * p[i] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return np.array(uit)
def soepelpad(p, dicht=True):
    """Punten (y omhoog) naar een pad met krommen (y omlaag)."""
    p = np.array(p, float)[:, :2] * (1, -1); n = len(p); g = lambda i: p[i % n] if dicht else p[min(max(i, 0), n - 1)]; f = lambda q: f'{q[0]:.2f} {q[1]:.2f}'; s = 'M' + f(p[0])
    for i in range(n if dicht else n - 1): a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); s += 'C' + f(b + (c - a) / 6) + ' ' + f(c - (d - b) / 6) + ' ' + f(c)
    return s + ('Z' if dicht else '')
def penseel(p, w, punt=.35):
    """Een penseelstreek: p = punten in beeld (y omhoog), w = halve dikte per punt."""
    p = np.array(p, float)[:, :2]; w = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(w)), w); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; n = np.c_[-t[:, 1], t[:, 0]]
    k = max(1, len(p) // 9); i = np.r_[0:len(p):k]; i = i if i[-1] == len(p) - 1 else np.r_[i, len(p) - 1]; p, w, n, t = p[i], w[i], n[i], t[i]
    return soepelpad(np.vstack([p + n * w[:, None], p[-1:] + t[-1:] * w[-1] * punt * 2, (p - n * w[:, None])[::-1], p[:1] - t[:1] * w[0] * punt * 2]))
def rondje(m, u, v, n=10): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return soepelpad(m + np.outer(np.cos(a), u) + np.outer(np.sin(a), v))

def gezicht(huid, H, o):
    """Geeft [(naam, 'vlak'|'lijn', pad, kleur, dikte)]. Hoofdmaten: ogen op y = -.7, neuspunt op -3.2, mond op -6.6."""
    F = Gezicht(huid, H); s = F.s; g = o.get; U = []; L = g('lang', 1.0); kind = g('kind', 0); oy = g('oog_y', -.9 if not kind else -2.0); ox = g('oog_x', 3.15 if not kind else 3.25)
    yaw = math.degrees(math.atan2(H[0, 2], H[2, 2])); v = lambda naam, d, kleur: U.append((naam, 'vlak', d, kleur, 0)); lijn = lambda naam, p, w, kleur, n=9, uit=0.05: v(naam, penseel(boog(F.op(p, uit), n), [q * s for q in w]), kleur)
    # neus: een schaduwvlakje dat van de brug naar onder de punt loopt
    nb, nl = g('neus', 1.0), -3.5 * L if not kind else -4.1; k = 1 if g('zonkant', 1) > 0 else -1; b0 = g('neusbrug', oy + .5)
    if not kind:
        A = F.op([(-.75, b0)], .1)[0]; pt = F.vast([(-.15, nl + .75, 10.6 + 1.0 * nb), (.55 * nb, nl - .05, 10.5 + .9 * nb), (1.35 * nb, nl - .75, 9.3)]); on = F.op([(.2, nl - 1.25), (-1.55 * nb, nl - .95), (-1.95 * nb, nl + .15), (-1.25, nl + 1.7)], .1)
        v('neus', soepelpad(np.vstack([A, pt, on])), 'huid-')
    else: lijn('neus', [(-.95, nl + .1), (0, nl - .45), (.95, nl + .1)], [.16, .30, .16], 'huid-', 7)
    # ogen
    for z in (-1, 1):
        c = F.op([(z * ox, oy)], .06)[0]; e = .01; dx = (F.op([(z * ox + .4, oy)], .06)[0] - F.op([(z * ox - .4, oy)], .06)[0]) / .8; dy = H[:3, 1] / np.linalg.norm(H[:3, 1]) * s; br = np.linalg.norm(dx[:2])
        ar = g('oog', 'open'); r = (.86, 1.08) if not kind else (1.0, 1.28); r = (r[0] * g('oogmaat', 1), r[1] * g('oogmaat', 1))
        if ar == 'lach': lijn('oog', [(z * ox - 1.35, oy - .45), (z * ox - .7, oy + .28), (z * ox, oy + .52), (z * ox + .7, oy + .28), (z * ox + 1.35, oy - .45)], [.10, .30, .34, .30, .10], 'inkt', 5)
        else:
            v('oog', rondje(c, dx * r[0], dy * r[1]), 'inkt')
            if not kind:    # bovenlid, met bij sommigen een wimper
                w = g('wimper', 0); q = [(z * (ox - 1.4), oy + .42), (z * (ox - .5), oy + 1.2), (z * (ox + .6), oy + 1.14), (z * (ox + 1.5 + .3 * w), oy + .30 + .35 * w)]; lijn('lid', q, [.07, .20, .24, .12 + .06 * w], 'inkt', 6)
        # wenkbrauw
        bw = g('brauw', 1.0); bh = g('brauw_y', 2.55 if not kind else 2.7); bs = g('brauw_schuin', .0); q = [(z * (ox - 1.7), oy + bh - .02 - bs), (z * (ox - .5), oy + bh + .42), (z * (ox + .8), oy + bh + .36), (z * (ox + 2.05), oy + bh - .50 + bs)]
        lijn('brauw', q, [.30 * bw, .42 * bw, .36 * bw, .12 * bw], g('brauwkleur', 'haar-'), 6)
        if g('rimpel'): lijn('rimpel', [(z * (ox + 2.5), oy + .35), (z * (ox + 3.35), oy + .75)], [.10, .07], 'huid-', 5); lijn('rimpel', [(z * (ox + 2.5), oy - .45), (z * (ox + 3.3), oy - .75)], [.10, .07], 'huid-', 5); lijn('rimpel', [(z * (ox - .9), oy - 1.75), (z * (ox + .3), oy - 2.05), (z * (ox + 1.2), oy - 1.75)], [.06, .11, .06], 'huid-', 6)
    if g('rimpel') and not g('snor') and not g('baard'):
        for z in (-1, 1): lijn('plooi', [(z * 2.35, nl - .6), (z * 3.05, nl - 1.7), (z * 3.2, nl - 2.8)], [.07, .13, .06], 'huid-', 6)
    if g('oor_ziet', 1):      # het oor aan de kant die je ziet
        for z in (-1, 1):
            if z * yaw < 6 and not (kind and False): p = F.vast([(z * 8.1, .7, .4), (z * 8.5, -.6, .2), (z * 7.9, -1.6, .8), (z * 7.8, -2.7, .6)]); v('oor', penseel(boog(p, 5), [.05 * s, .22 * s, .16 * s, .05 * s]), 'huid-')
    # mond
    my = g('mond_y', -7.0 * L if not kind else -6.9); mb = g('mond_b', 2.75 if not kind else 2.3); mo = g('mond', 'glimlach'); la = g('lach', .85)
    if mo == 'open':
        q = F.op([(-mb, my + .35), (-mb * .5, my + .12), (0, my + .05), (mb * .5, my + .12), (mb, my + .35), (mb * .62, my - 1.25), (0, my - 1.75), (-mb * .62, my - 1.25)], .05); v('mond', soepelpad(q), 'mond')
        q = F.op([(-mb * .82, my + .2), (0, my + .02), (mb * .82, my + .2), (mb * .66, my - .42), (0, my - .62), (-mb * .66, my - .42)], .06); v('tanden', soepelpad(q), 'tand')
    elif mo and g('baard'): lijn('mond', [(-mb, my + la * .75), (-mb * .5, my + .02), (0, my - .16), (mb * .5, my + .02), (mb, my + la * .75)], [.10, .27, .30, .27, .10], 'baardmond', 5); lijn('lip', [(-1.0, my - 1.0), (0, my - 1.2), (1.0, my - 1.0)], [.10, .34, .10], 'huid' if g('stoppel') else 'huid-', 6)
    elif mo:
        lijn('mond', [(-mb, my + la * .75), (-mb * .5, my + .02), (0, my - .16), (mb * .5, my + .02), (mb, my + la * .75)], [.10, .25, .27, .25, .10], 'lip', 5)
        if not kind and not g('baard'): lijn('lip', [(-.95, my - 1.35), (0, my - 1.55), (.95, my - 1.35)], [.07, .20, .07], 'huid-', 6)
    if g('sproet'):
        for x, y in ((-3.9, -3.3), (-3.0, -3.9), (-4.7, -3.9), (3.0, -3.9), (3.9, -3.3), (4.7, -3.9)): c = F.op([(x, y)], .05)[0]; v('sproet', rondje(c, np.array([.22 * s, 0, 0]), np.array([0, .22 * s, 0]), 6), 'huid-')
    if g('bril'):
        w = .30 * s; r = g('bril_r', 2.55); rij = {}
        for z in (-1, 1):
            c = F.op([(z * ox * 1.02, oy - .15)], 1.1)[0]; dx = H[:3, 0] * r; dy = H[:3, 1] * r * g('bril_h', .92); a = np.linspace(0, 2 * math.pi, 14, endpoint=False); n = g('bril_n', 2.4); co, si = np.cos(a), np.sin(a); f = (np.abs(co) ** n + np.abs(si) ** n) ** (-1 / n)
            rij[z] = (c, dx, dy); p = c + np.outer(co * f, dx) + np.outer(si * f, dy); U.append(('glas', 'vlak', soepelpad(p), 'glas', 0)); U.append(('bril', 'lijn', soepelpad(p), 'bril', 2 * w))
        a = rij[-1][0] + rij[-1][1] * .98 + rij[-1][2] * .25; b = rij[1][0] - rij[1][1] * .98 + rij[1][2] * .25; m = (a + b) / 2 + H[:3, 1] * .55; U.append(('bril', 'lijn', soepelpad(boog([a, m, b], 4), False), 'bril', 2 * w))
        for z in (-1, 1):   # pootje, alleen aan de kant die je ziet
            c, dx, dy = rij[z]; a = c + dx * .98 * z + dy * .3; e = F.vast([(z * 7.7, oy + .9, -.4)])[0]
            if (z > 0) == (yaw < -4) or abs(yaw) <= 4: U.append(('poot', 'lijn', soepelpad(np.array([a, e]), False), 'bril', 1.7 * w))
    return U

def lokjes(M, kleur='haar-'):
    uit = []
    for p, w in M.lokken: q = np.array([(M.H @ np.array([*a, 1.0]))[:3] for a in p]); uit.append(('lok', 'vlak', penseel(boog(q, 8), [a * M.hs for a in w]), kleur, 0))
    return uit
