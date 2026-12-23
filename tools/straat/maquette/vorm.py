"""vorm.py: bouwstenen om een buur te beeldhouwen. Maten in centimeters, y omhoog, z naar de kijker, rand van de schutting op y = 0."""
import math, os, subprocess, tempfile
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
ELL, CONE, BOX, TORUS, PLANE, CYL, BEZ = range(7)

def I4(): return np.eye(4)
def T(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = (x, y, z); return m
def R(as_, g):
    a = math.radians(g); c, s = math.cos(a), math.sin(a); m = np.eye(4)
    i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[as_]; m[i, i] = c; m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def S(x, y=None, z=None): return np.diag([x, x if y is None else y, x if z is None else z, 1.0])
def richt(van, naar, om=(0, 1, 0)):
    """Matrix die de y-as langs van->naar legt, oorsprong in van."""
    a = np.array(van, float); d = np.array(naar, float) - a; y = d / np.linalg.norm(d); o = np.array(om, float); x = np.cross(y, o)
    if np.linalg.norm(x) < 1e-3: x = np.cross(y, (0, 0, 1))
    x /= np.linalg.norm(x); z = np.cross(x, y); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, y, z, a; return m

class Groep:
    def __init__(self, stof, laag=0, dik=0.0, schil=0.0, alleen=0): self.stof, self.laag, self.dik, self.schil, self.alleen, self.items = stof, laag, dik, schil, alleen, []
    def _zet(self, type_, a, m, op, k):
        a = list(a) + [0.0] * (12 - len(a)); m = I4() if m is None else m
        s = np.linalg.svd(m[:3, :3], compute_uv=False).min(); self.items.append((type_, op, k, s, np.linalg.inv(m), a, m)); return self
    def ell(self, c, r, m=None, op=0, k=0.0, n=2): m = I4() if m is None else m; return self._zet(ELL, [*r, n], m @ T(*c), op, k)
    def bol(self, c, r, m=None, op=0, k=0.0): return self.ell(c, (r, r, r), m, op, k)
    def kegel(self, a, b, r1, r2, m=None, op=0, k=0.0): return self._zet(CONE, [*a, *b, r1, r2], m, op, k)
    def doos(self, c, h, rond=0.5, m=None, op=0, k=0.0): m = I4() if m is None else m; return self._zet(BOX, [*h, rond], m @ T(*c), op, k)
    def ring(self, rx, rz, dik, hoog, m=None, op=0, k=0.0): return self._zet(TORUS, [rx, rz, dik, hoog], m, op, k)
    def vlak(self, n, d, m=None, op=2, k=0.0): n = np.array(n, float); n /= np.linalg.norm(n); return self._zet(PLANE, [*n, d], m, op, k)
    def buis(self, y0, y1, r0, r1, rond=0.3, z=1.0, m=None, op=0, k=0.0): return self._zet(CYL, [y0, y1, r0, r1, rond, z], m, op, k)
    def bocht(self, a, b, c, r0, r1, m=None, op=0, k=0.0): return self._zet(BEZ, [*a, *b, *c, r0, r1], m, op, k)
    def met(self, m):
        """Zet de hele groep in een andere stand."""
        for i, (t, op, k, s, inv, a, mm) in enumerate(self.items):
            q = m @ mm; self.items[i] = (t, op, k, np.linalg.svd(q[:3, :3], compute_uv=False).min(), np.linalg.inv(q), a, q)
        return self
    def omvang(self):
        lo, hi = np.full(3, 1e9), np.full(3, -1e9)
        for t, op, k, s, inv, a, m in self.items:
            if op: continue
            if t == ELL: pts, r = [(0, 0, 0)], max(a[:3])
            elif t == CONE: pts, r = [a[0:3], a[3:6]], max(a[6], a[7])
            elif t == BOX: pts, r = [(0, 0, 0)], math.sqrt(sum(q * q for q in a[:3]))
            elif t == TORUS: pts, r = [(0, 0, 0)], max(a[0], a[1]) + max(a[2], a[3])
            elif t == CYL: pts, r = [(0, a[0], 0), (0, a[1], 0)], max(a[2], a[3]) * max(1, a[5]) + 1
            elif t == BEZ: pts, r = [a[0:3], a[3:6], a[6:9]], max(a[9], a[10])
            else: continue
            r *= np.linalg.svd(m[:3, :3], compute_uv=False).max(); r += self.dik + self.schil + k
            for q in pts: w = (m @ np.array([*q, 1.0]))[:3]; lo = np.minimum(lo, w - r); hi = np.maximum(hi, w + r)
        c = (lo + hi) / 2; return c, np.linalg.norm(hi - lo) / 2 + 0.5

def belicht(groepen, vak, px=8.0, zon=(0.62, 0.62, 0.55)):
    """vak = (x0, y_onder, x1, y_boven). Geeft per beeldpunt wie, diepte, normaal, licht, schaduw."""
    x0, y0, x1, y1 = vak; W, H = int(round((x1 - x0) * px)), int(round((y1 - y0) * px))
    with tempfile.TemporaryDirectory() as d:
        n = sum(len(g.items) for g in groepen)
        with open(d + '/s.txt', 'w') as f:
            f.write(f'{len(groepen)} {n}\n'); i = 0
            for g in groepen:
                c, r = g.omvang(); f.write(f'{i} {len(g.items)} {g.dik} {g.schil} {c[0]} {c[1]} {c[2]} {r} {g.alleen}\n'); i += len(g.items)
            for g in groepen:
                for t, op, k, s, inv, a, m in g.items: f.write(f'{t} {op} {k} {s} ' + ' '.join(f'{q:.6g}' for q in inv[:3].ravel()) + ' ' + ' '.join(f'{q:.6g}' for q in a) + '\n')
        subprocess.run([HIER + '/maquette', d + '/s.txt', d + '/u.bin', str(W), str(H), str(px), str(x0), str(y1), *map(str, zon)], check=True)
        b = np.fromfile(d + '/u.bin', np.float32).reshape(H, W, 7)
    return b
