"""mens.py: een buur van top tot rand. Maten in centimeters, gewone mensenmaten, hoofd een fractie groter (1,12) zodat een gezicht op een telefoon leesbaar blijft."""
import math, numpy as np
from vorm import *
from lichaam import kop, hand
from haren import haren
from houding import assen

def punt(m, p): return (m @ np.array([*p, 1.0]))[:3]
def ik(s, w, l1, l2, pool):
    """Waar komt de elleboog als schouder en pols vastliggen? pool = de kant waar hij heen wijst."""
    s, w, pool = (np.array(q, float) for q in (s, w, pool)); d = w - s; L = np.linalg.norm(d); u = d / L; L = min(L, l1 + l2 - .01)
    a = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - a * a)); q = pool - u * pool.dot(u); q /= np.linalg.norm(q); return s + u * a + q * h

class Mens:
    def __init__(self, **o):
        self.o = o; g = o.get
        self.kind = g('kind', 0); self.sb = g('sb', 11.6 if self.kind else 16.6); self.sy = g('sy', 11.0 if self.kind else 21.0); self.hs = g('hs', 1.12 if self.kind else 1.17)
        self.B = T(g('x', 0), self.sy, -17) @ R('y', g('draai', 0)) @ R('z', g('scheef', 0)) @ R('x', g('voor', 6))
        n = .80 if self.kind else g('nek', 1.0); self.nek = n
        c = punt(self.B, (0, 5.0 * n + 15.6 * n + 1.8, 4.6)); self.hoofd = c
        self.H = T(*c) @ R('y', g('yaw', 0)) @ R('x', g('pitch', 4)) @ R('z', g('roll', 0)) @ S(self.hs)
        self.lijf, self.kop_, self.voor, self.lokken, self.leden = [], [], [], [], []; self.zwaaiend, self.spil = [], None
        self.romp(); self.armen(); self.hoofd_()

    # ---------------------------------------------------------------- romp, hals, kraag
    def romp(self):
        o, B, sb, n = self.o, self.B, self.sb, self.nek; g = o.get; bo = g('borst', 1.0) * (.74 if self.kind else 1); stof = g('romp', 'trui')
        t = Groep(stof, 10, dik=g('dik', .0)); t.ell((0, -16.6 * n, -.6), (sb * .98 + 1.6, 21, 11.2 * bo), n=2.35, m=B)
        t.kegel((0, 5.6 * n, -2.2), (sb - 1.2, -.6, -.2), 4.5 * n + .4, 5.1, m=B, k=4.5).kegel((0, 5.6 * n, -2.2), (-sb + 1.2, -.6, -.2), 4.5 * n + .4, 5.1, m=B, k=4.5)
        if g('vrouw'):
            for z in (-1, 1): t.ell((z * 6.6, -12.5, 7.2), (6.4, 6.6, 5.6), m=B, k=4.5)
        self.lijf.append(t); self.t = t
        t = Groep(t.stof, 10); t.items = self.t.items[:3 + (2 if g('vrouw') else 0)]      # de romp zonder armen, om dingen op te naaien
        h = Groep('huid', 20); a, b = punt(B, (0, 1.0, -.6)), self.hoofd + np.array([0, -5.5, -3.0]); hd = g('hals', .9 if g('vrouw') else 1.0) * (.78 if self.kind else 1)
        h.kegel(a, b, 6.1 * hd, 5.4 * hd); self.lijf.append(h)
        M = B @ T(0, 5.3 * n, .1) @ R('x', 20); f = 1.0 * hd + (.02 if not self.kind else .06); k = g('kraag', 'boord'); L = self.lijf
        if k == 'boord': q = Groep('boord', 22); q.buis(-2.7, 1.9, 7.5 * f, 6.75 * f, .75, m=B @ T(0, 6.5 * n, .1) @ R('x', 17)); L.append(q)
        elif k == 'rond': q = Groep('boord', 22); q.buis(-2.3, .8, 8.5 * f, 7.6 * f, .6, m=B @ T(0, 5.7 * n, .0) @ R('x', 21)); L.append(q)
        elif k == 'col': q = Groep('boord', 22); q.buis(-2.6, 4.7, 7.0 * f, 6.35 * f, 1.3, m=B @ T(0, 6.0 * n, .7) @ R('x', 15)); L.append(q)
        elif k == 'v':
            def wig(stof, laag, dik, ruim):
                q = Groep(stof, laag, dik=dik); q.items = [*t.items]; q.doos((0, 0, 14), (30, 30, 14), 0, m=B, op=2)
                for z in (-1, 1): q.vlak((z * .88, -.47, 0), ruim, m=B @ T(0, g('v_diep', -6.0), 0), k=.15)
                return q
            L.append(wig('huid', 21, .16, 0)); L.append(wig('boord', 22, .09, 1.5))
        elif k == 'hemd':      # overhemdkraag: twee punten die naar voren vallen
            q = Groep('hemd', 23); q.buis(-1.6, 3.2, 7.0 * f, 6.4 * f, .4, m=B @ T(0, 6.0 * n, .4) @ R('x', 16)); q.doos((0, 2, 9), (1.1, 6, 5), .2, m=B @ T(0, 6.0 * n, .4), op=1); L.append(q)
            for z in (-1, 1):
                p = Groep('hemd', 24); m = B @ T(z * 4.3, 3.9 * n, 6.7) @ R('y', z * 26) @ R('x', -24) @ R('z', z * 23); p.doos((0, 0, 0), (2.5, 3.6, .35), .3, m=m); p.vlak((z * .8, -.6, 0), 2.2, m=m, k=.3) if 0 else None; L.append(p)
            if g('spencer'):
                for stof, laag, dik, ruim in (('hemd', 16, .16, 0), ('boord', 17, .09, 1.35)):
                    p = Groep(stof, laag, dik=dik); p.items = [*t.items]; p.doos((0, 0, 14), (30, 30, 14), 0, m=B, op=2)
                    for z in (-1, 1): p.vlak((z * .90, -.43, 0), ruim, m=B @ T(0, -9.5, 0), k=.15)
                    L.append(p)
                for y in (-1.5, -5.2): p = Groep('knoop', 18); p.bol(punt(B, (0, y, 9.6 - .13 * abs(y + 6))), .42); L.append(p)
        elif k == 'jas':       # opstaande jaskraag, open van voren
            q = Groep('kraag', 24, schil=.42); q.buis(-3.4, 5.0, 8.6 * f, 7.8 * f, .2, m=B @ T(0, 5.6 * n, -.3) @ R('x', 13)); q.vlak((0, 1, 0), 3.4, m=B @ T(0, 5.6 * n, 0) @ R('x', 25), k=.5); q.doos((0, 0, 9), (2.0, 13, 8), .4, m=B @ T(0, 6 * n, 0), op=1); L.append(q)
        elif k == 'capuchon':
            q = Groep('capuchon', 21); q.ring(9.4 * f, 7.6 * f, 3.5, 3.1, m=B @ T(0, 4.6 * n, -2.2) @ R('x', 27)); L.append(q)
            q = Groep('boord', 22); q.ring(6.6 * f, 6.5 * f, .75, 1.0, m=M); L.append(q)
            for z in (-1, 1): q = Groep('koord', 25); q.bocht(punt(B, (z * 3.2, 1.6 * n, 8.8)), punt(B, (z * 3.6, -4, 11.0)), punt(B, (z * 3.3, -9.4, 11.4)), .38, .42); L.append(q)
        if g('sjaal'):         # een sjaal die echt om de hals zit: twee slagen over elkaar en twee slippen
            fs = f * g('ruim', 1); q = Groep('sjaal', 28); q.ring(7.9 * fs, 7.7 * fs, 2.3, 2.9, m=B @ T(.1, 7.6 * n, .3) @ R('x', 13) @ R('z', 7)); L.append(q)
            q = Groep('sjaal', 29); q.ring(9.0 * fs, 8.7 * fs, 2.6, 2.8, m=B @ T(-.2, 4.0 * n, .8) @ R('x', 21) @ R('z', -8)); L.append(q)
            z = g('slip', 1)
            for dx, dy, hk, ln, la in ((5.4, -7.2, 5, 9.6, 27), (2.6, -5.8, -7, 8.0, 26)):
                q = Groep('sjaal', la); q.doos((0, 0, 0), (3.1, ln, .85), .8, m=B @ T(z * dx, dy * n, 11.0 - (27 - la) * 1.3 + (g('ruim', 1) - 1) * 9) @ R('x', -5) @ R('z', z * hk)); L.append(q)
        if g('haar') == 'doek':
            q = Groep('doek', 27); q.kegel(self.hoofd + np.array([0, -8.0, -1.8]), punt(B, (0, 3.0, -1.5)), 7.6, 9.2); q.ell((0, .6, .8), (14.6, 7.2, 11.8), m=B @ R('x', 10), k=5); q.vlak((0, -1, .0), 5.0, m=B @ R('z', 9), k=.6); L.append(q)
        if g('rits'):
            q = Groep('rits', 15, dik=.12); q.items = [*t.items]; q.doos((0, -12, 14), (.34, 17.5, 14), .05, m=B, op=2); L.append(q)

    # ---------------------------------------------------------------- armen
    def arm(self, z, elb, pols, lijst, laag=58, r=(5.2, 4.7, 3.5), manchet=True, over=3.4):
        d = self.o.get('armdik', .92 if self.o.get('vrouw') else 1.0) * (.74 if self.kind else 1); s = punt(self.B, (z * (self.sb - .6), -.6, .3)); elb, pols = np.array(elb, float), np.array(pols, float); self.leden.append((s, elb, pols))
        stof = self.o.get('mouw', self.o.get('romp', 'trui')); een = lijst is self.lijf and stof == self.t.stof; g = self.t if een else Groep(stof, laag, dik=self.o.get('dik', 0))
        g.kegel(s, elb, r[0] * d, r[1] * d, k=over if een else 0).kegel(elb, pols, r[1] * d, r[2] * d, k=1.6)
        if not een: lijst.append(g)
        u = (pols - elb) / np.linalg.norm(pols - elb)
        if manchet and self.o.get('manchet', 1): q = Groep(self.o['manchet'] if isinstance(self.o.get('manchet'), str) else 'boord', laag + 1); q.kegel(pols - u * .3, pols + u * 1.6, (r[2] + .12) * d, (r[2] - .1) * d); lijst.append(q)
        return pols + u * 2.0
    def hand(self, p, y, z, lijst, laag=70, **k):
        s = k.pop('s', .95 if self.o.get('vrouw') else 1.02) * (.74 if self.kind else 1); lijst.append(hand(assen(p, y, z), s=s, laag=laag, **k))
    def rust(self, z, x, y=4.5, wijst=1):
        """Een arm die op de rand ligt; de hand ligt plat of op de andere arm."""
        e = self.sb + self.o.get('breed', 5.6); d = .74 if self.kind else 1; p = self.arm(z, (z * e, 4.7 * d, -3.0), (x, y * d, -1.0), self.lijf, 58); self.hand(p, (-z, -.03, .04), (0, .45, 1), self.lijf, 59, buig=(8, 20, 16), spreid=3, duim=(24, 16), kant=z)
    def armen(self):
        o, sb = self.o, self.sb; h = o.get('houding', 'over'); v, l = self.voor, self.lijf; e = sb + o.get('breed', 5.6); kz = o.get('kant', 1); c = self.hoofd; hs = self.hs   # kant 1: de bijzondere arm zit links in beeld
        if h == 'over':
            self.arm(kz, (kz * e, 4.8, -3.5), (-kz * 3, 4.8, -1.5), l, 58, manchet=False); p = self.arm(-kz, (-kz * e, 4.7, -2.0), (kz * 4.8, 5.3, 4.2), l, 60); self.hand(p, (kz, .02, -.16), (0, .42, 1), l, 72, buig=(8, 18, 16), spreid=3, duim=(26, 20), kant=-kz)
        elif h == 'rand':
            for z in (-1, 1): x = z * (sb - 3.0); self.arm(z, (z * (sb + 4.4), 2.6, -7), (x + z * 1.0, 2.4, -5.5), l, 58, manchet=False); self.hand((x, 1.9, -2.4), (-z * .06, .10, 1), (0, 1, 0), v, 70, buig=(20, 64, 10), spreid=4, duim=(40, 8), kant=-z)
        elif h == 'kin':
            self.rust(kz, kz * 3.5); w = c + np.array([-kz * 4.6, -20.6 * hs, 5.0]); w[1] = max(w[1], 12.5); p = self.arm(-kz, (-kz * 12.0, 4.5, 1.5), w, v, 64); self.hand(p, (kz * .20, 1, .0), (-kz * .80, .1, .60), v, 74, buig=(62, 84, 40), spreid=0, duim=(4, 30), kant=kz)
        elif h == 'mok':
            self.rust(kz, kz * .5); w = np.array([-kz * 13.6, 14.6, 8.4]); p = self.arm(-kz, (-kz * (sb + 3.6), 4.6, -2.0), w, v, 64); m = T(-kz * 6.0, 20.6, 4.6) @ R('z', -kz * 3); q = Groep('mok', 73); q.buis(-5.4, 5.6, 4.0, 4.5, .5, m=m); q.buis(-3.8, 8, 3.5, 4.0, .3, m=m, op=1); v.append(q)
            q = Groep('mok', 71); q.ring(2.7, 3.1, .75, .85, m=m @ T(kz * 5.0, 0, 0) @ R('x', 90)); v.append(q)
            self.hand(p, (kz * .93, .30, .10), (-kz * .10, -.06, .99), v, 76, buig=(14, 36, 40), spreid=0, duim=(66, -30), kant=-kz, s=.90)
        elif h == 'zwaai':
            self.rust(kz, kz * .5); d = .8 if self.kind else 1; el = np.array([-kz * (sb + 7.0), self.sy - 11.5 * d, -8]); w = np.array([-kz * (sb + 11.5), self.sy + 10.5 * d, -4]); q = []; p = self.arm(-kz, el, w, q, 64); boven = q[0]; onder = Groep(boven.stof, 66, dik=boven.dik); onder.items = [boven.items.pop()]; onder.items[0] = (*onder.items[0][:2], 0.0, *onder.items[0][3:])
            self.voor.append(boven); self.zwaaiend = [onder, *q[1:]]; self.spil = el; self.hand(p, (-kz * .12, 1, .04), (kz * .12, .06, -1), self.zwaaiend, 74, buig=(5, 6, 6), spreid=7, duim=(40, 6), kant=kz)
        elif h == 'fluister':
            self.rust(kz, kz * .5); w = c + np.array([-kz * 13.6, -20.5 * hs, 5.0]); p = self.arm(-kz, (-kz * (sb + 4.2), 5.4, -1.0), w, v, 64); self.hand(p, (kz * .22, 1, .04), (-kz * .62, .0, .78), v, 74, buig=(8, 12, 10), spreid=1, duim=(22, 4), kant=kz)
        elif h == 'telefoon':
            self.rust(kz, kz * .5); w = np.array([-kz * 11.0, 12.6, 6.0]); p = self.arm(-kz, (-kz * (sb + 1.8), 4.6, .5), w, v, 64); m = T(-kz * 6.6, 23.6, 6.4) @ R('z', -kz * 14) @ R('x', -12) @ R('y', kz * 14); q = Groep('toestel', 73); q.doos((0, 0, 0), (3.7, 7.6, .45), .9, m=m); v.append(q); q = Groep('lens', 74); q.doos((-kz * 1.9, 5.4, .5), (.95, 1.3, .25), .5, m=m); v.append(q)
            self.hand(p, (kz * .30, .95, -.05), (-kz * .10, .10, .99), v, 76, buig=(16, 34, 40), spreid=1, duim=(26, -6), kant=-kz)
        elif h == 'praat':     # een open hand: 'nou, hoor eens'
            self.rust(kz, kz * .5); w = np.array([-kz * (sb + 1.0), 17.5, 5.0]); p = self.arm(-kz, (-kz * (sb + 5.0), 4.7, -2.0), w, v, 64); self.hand(p, (-kz * .30, .95, .10), (kz * .35, .20, -.90), v, 74, buig=(14, 18, 16), spreid=6, duim=(44, 8), kant=kz)
    def hoofd_(self):
        G, self.lokken = haren(self.o); K = kop(self.o)
        if self.o.get('haar') == 'doek': K.ell((0, -1.9, 6), (5.95, 8.4, 13), op=2, k=.3, n=2.15)      # de doek omsluit het gezicht
        self.kop_ += [q.met(self.H) for q in [K] + G]
    def alles(self): return self.lijf + self.kop_ + self.voor

    # ---------------------------------------------------------------- patronen: strepen, ruit, reflectiebanden
    def langs(self, P):
        """Voor elk punt: loopt het over een arm (dan de afstand langs de arm) of over de romp (dan de hoogte)?"""
        q = np.c_[P, np.ones(len(P))] @ np.linalg.inv(self.B).T; u, w, arm = q[:, 1].copy(), q[:, 0].copy(), np.zeros(len(P), bool); best = np.full(len(P), 1e9)
        for s, e, p in self.leden:
            l0 = 0.0
            for a, b, r0, r1 in ((s, e, 5.2, 4.7), (e, p, 4.7, 3.5)):
                d = b - a; L = np.linalg.norm(d); t = np.clip((P - a) @ d / (L * L), 0, 1); f = np.linalg.norm(P - a - np.outer(t, d), axis=1) - (r0 + (r1 - r0) * t); k = (f < .7) & (f < best) & ((t > .12) | (l0 > 0)); u[k] = -(l0 + t[k] * L) - 1.0; best[k] = f[k]; arm |= k; l0 += L
        return u, w, arm
    def patroon(self):
        g = self.o.get('patroon')
        if g == 'streep': return {self.t.stof: lambda P: np.mod(self.langs(P)[0] + 1.2, 4.6) < 1.7}
        if g == 'ruit':
            def f(P): u, w, arm = self.langs(P); y = P[:, 1]; return (np.mod(u + 1.0, 6.4) < .62) | (np.mod(np.where(arm, y * 1.0 + 2.2, w + 3.0), 6.4) < .62)
            return {self.t.stof: f}
        if g == 'hes':
            def f(P): u, w, arm = self.langs(P); return ((u < -9.6) & (u > -13.4)) | ((np.abs(np.abs(w) - 9.6) < 1.9) & (u > -13.4))
            return {self.t.stof: f}
        return None
