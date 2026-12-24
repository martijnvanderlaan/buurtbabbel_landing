"""strak.py: hetzelfde pad met zo min mogelijk punten. Een lijn mag hooguit [tol] centimeter verschuiven; dat zie je niet, en het bestand wordt half zo groot."""
import math, re, sys, json
import numpy as np
STUK = re.compile(r'[MLCZ]|-?\d*\.?\d+')
def lees(d):
    """Pad naar een lijst van gesloten rondjes; elk rondje is een lijst van (soort, punten)."""
    t = STUK.findall(d); i = 0; uit = []; nu = None; pen = None
    while i < len(t):
        c = t[i]; i += 1; n = {'M': 2, 'L': 2, 'C': 6, 'Z': 0}[c]; a = np.array([float(v) for v in t[i:i + n]]).reshape(-1, 2); i += n
        if c == 'M': nu = dict(begin=a[0], seg=[], dicht=False); uit.append(nu); pen = a[0]
        elif c == 'Z': nu['dicht'] = True
        else: nu['seg'].append((c, np.vstack([pen, a]))); pen = a[-1]
        while i < len(t) and t[i] not in 'MLCZ':      # herhaalde getallen zonder letter
            a = np.array([float(v) for v in t[i:i + n]]).reshape(-1, 2); i += n; nu['seg'].append((c, np.vstack([pen, a]))); pen = a[-1]
    return uit
def punten(s, stap):
    c, p = s
    if c == 'L': return np.linspace(p[0], p[1], max(2, int(np.linalg.norm(p[1] - p[0]) / stap) + 1))
    n = max(5, int(np.linalg.norm(np.diff(p, axis=0), axis=1).sum() / stap) + 1); t = np.linspace(0, 1, n)[:, None]; u = 1 - t
    return u ** 3 * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t ** 3 * p[3]
def eenheid(v): n = np.linalg.norm(v); return v / n if n > 1e-9 else v
def bez(b, t): t = t[:, None]; u = 1 - t; return u ** 3 * b[0] + 3 * u * u * t * b[1] + 3 * u * t * t * b[2] + t ** 3 * b[3]
def buiten(B, q):
    """Hoe ver de kromme op zijn verst van de punten af loopt. De punten zelf zien een lus ertussen niet, dit wel."""
    P = bez(B, np.linspace(0, 1, 21)); a, d = q[:-1], np.diff(q, axis=0); L = np.maximum((d * d).sum(1), 1e-12)
    t = np.clip(((P[:, None] - a) * d).sum(2) / L, 0, 1); return np.linalg.norm(P[:, None] - (a + t[..., None] * d), axis=2).min(1).max()
def pas(q, t1, t2, tol, uit, diep=0):
    """Schneider: een kromme door de punten, en in tweeën als het niet past."""
    n = len(q); a, z = q[0], q[-1]; L = np.linalg.norm(z - a)
    if n <= 2 or L < 1e-6 and n < 4: uit.append(('L', z)); return
    if L > 1e-6:      # recht genoeg
        r = q - a; e = (z - a) / L; af = np.abs(r[:, 0] * e[1] - r[:, 1] * e[0]).max(); lang = r @ e
        if af < tol * .55 and lang.min() > -tol and lang.max() < L + tol: uit.append(('L', z)); return
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u = s / s[-1]; best = None
    for _ in range(5):
        b0, b1, b2, b3 = (1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3; A1, A2 = b1[:, None] * t1, b2[:, None] * t2; rest = q - ((b0 + b1)[:, None] * a + (b2 + b3)[:, None] * z)
        c11, c12, c22 = (A1 * A1).sum(), (A1 * A2).sum(), (A2 * A2).sum(); x1, x2 = (A1 * rest).sum(), (A2 * rest).sum(); det = c11 * c22 - c12 * c12
        l1, l2 = ((x1 * c22 - x2 * c12) / det, (c11 * x2 - c12 * x1) / det) if abs(det) > 1e-9 else (0, 0)
        if not 1e-3 * s[-1] < l1 < .9 * s[-1] or not 1e-3 * s[-1] < l2 < .9 * s[-1]: l1 = l2 = s[-1] / 3
        B = np.array([a, a + t1 * l1, z + t2 * l2, z]); P = bez(B, u); af = np.linalg.norm(P - q, axis=1); i = int(af.argmax())
        fout = max(af[i], buiten(B, q) / 1.3)
        if best is None or fout < best[0]: best = (fout, i, B)
        if fout < tol: break
        d1 = 3 * ((1 - u) ** 2)[:, None] * (B[1] - B[0]) + 6 * (u * (1 - u))[:, None] * (B[2] - B[1]) + 3 * (u * u)[:, None] * (B[3] - B[2]); d2 = 6 * (1 - u)[:, None] * (B[2] - 2 * B[1] + B[0]) + 6 * u[:, None] * (B[3] - 2 * B[2] + B[1])
        no = ((P - q) * d1).sum(1); de = (d1 * d1).sum(1) + ((P - q) * d2).sum(1); u = np.clip(np.where(np.abs(de) > 1e-9, u - no / np.where(np.abs(de) > 1e-9, de, 1), u), 0, 1); u = np.maximum.accumulate(u)
    if best[0] < tol: uit.append(('C', *best[2][1:])); return
    if diep > 12: uit.extend(('L', v) for v in q[1:]); return
    i = min(max(best[1], 1), n - 2); k = 2; m = eenheid(q[max(0, i - k)] - q[min(n - 1, i + k)])
    pas(q[:i + 1], t1, m, tol, uit, diep + 1); pas(q[i:], -m, t2, tol, uit, diep + 1)
def opp(q): x, y = q[:, 0], q[:, 1]; return abs((x * np.roll(y, -1) - y * np.roll(x, -1)).sum()) / 2
def strak(d, tol=.09, klein=0.0, hoek=26, n=2):
    uit = []; f = lambda p: f'{p[0]:.{n}f} {p[1]:.{n}f}'
    for r in lees(d):
        S = [s for s in r['seg'] if np.linalg.norm(np.diff(s[1], axis=0), axis=1).sum() > 1e-4]
        if not S: continue
        if r['dicht'] and np.linalg.norm(S[-1][1][-1] - r['begin']) > 1e-3: S.append(('L', np.array([S[-1][1][-1], r['begin']])))
        Q = [punten(s, max(tol * 2.2, .12)) for s in S]
        if r['dicht'] and opp(np.vstack(Q)) < klein: continue
        m = len(S); rd = lambda s, e: eenheid(s[1][1] - s[1][0]) if e == 0 and np.linalg.norm(s[1][1] - s[1][0]) > 1e-6 else eenheid(s[1][-1] - s[1][-2]) if e == 1 and np.linalg.norm(s[1][-1] - s[1][-2]) > 1e-6 else eenheid(s[1][-1] - s[1][0])
        knik = [i for i in range(m) if (i or r['dicht']) and math.degrees(math.acos(max(-1, min(1, float(rd(S[i - 1], 1) @ rd(S[i], 0)))))) > hoek]
        if not r['dicht']: knik = sorted({0, *knik})
        if not knik: knik = [0]; glad = True
        else: glad = False
        begin = S[knik[0]][1][0]; s = 'M' + f(begin); C = []
        for j, a in enumerate(knik):
            e = knik[j + 1] if j + 1 < len(knik) else (knik[0] + m if r['dicht'] else m); q = np.vstack([Q[a % m]] + [Q[i % m][1:] for i in range(a + 1, e)])
            if glad: t = eenheid(q[1] - q[-2]); t1, t2 = t, -t
            else: k = min(2, len(q) - 1); t1, t2 = eenheid(q[k] - q[0]) if len(q) < 4 else eenheid(rd(S[a % m], 0)), eenheid(q[-1 - k] - q[-1]) if len(q) < 4 else -rd(S[(e - 1) % m], 1)
            if glad or len(q) > 3 and np.linalg.norm(q[-1] - q[0]) < 1e-6 and len(q) >= 4: h = len(q) // 2; w = eenheid(q[h - 1] - q[min(len(q) - 1, h + 1)]); pas(q[:h + 1], t1, w, tol, C); pas(q[h:], -w, t2, tol, C)
            else: pas(q, t1, t2, tol, C)
        for c, *p in C: s += c + ' '.join(f(v) for v in p)
        uit.append(s + ('Z' if r['dicht'] else ''))
    return ''.join(uit)
def alles(T, tol, klein):
    """Loopt door een bestand met tekeningen en maakt elk pad strak."""
    if isinstance(T, dict): return {k: strak(v, tol * (.6 if T.get('naam') in ('oog', 'lid', 'brauw', 'mond', 'tanden', 'neus', 'lip', 'snor', 'bril') else 1), klein) if k == 'd' and isinstance(v, str) else alles(v, tol, klein) for k, v in T.items()}
    if isinstance(T, list): return [w for w in (alles(v, tol, klein) for v in T) if not (isinstance(w, dict) and w.get('d') == '')]
    return T
if __name__ == '__main__':      # strak.py in.json uit.json tol klein
    T = json.load(open(sys.argv[1])); U = alles(T, float(sys.argv[3]), float(sys.argv[4])); t = json.dumps(U, separators=(',', ':')); open(sys.argv[2], 'w').write(t); print(len(json.dumps(T, separators=(',', ':'))), '->', len(t))
