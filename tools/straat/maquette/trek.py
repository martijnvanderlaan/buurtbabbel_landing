"""trek.py: van maquette naar strakke vlakken. Elke stof wordt een grondvlak plus een schaduwvlak, met zo min mogelijk punten."""
import numpy as np, cv2, potrace
from vorm import belicht
PX = 12.0
def glad(m, s): return cv2.GaussianBlur(m.astype(np.float32), (0, 0), s) > .5 if s > 0 else m.astype(bool)
def schoon(m, klein, gat=None):
    """Haalt losse spikkels en gaatjes weg (oppervlak in beeldpunten)."""
    m = m.astype(np.uint8); gat = klein if gat is None else gat
    for w, a in ((1, klein), (0, gat)):
        n, l, st, _ = cv2.connectedComponentsWithStats((m == w).astype(np.uint8), connectivity=4 if w else 4)
        for i in range(1, n):
            if st[i, 4] < a: m[l == i] = 1 - w
    return m.astype(bool)
def pad(m, vak, px, hoek=.95, tol=.5, klein=14):
    """Masker naar pad in centimeters, y omlaag (zoals op een scherm)."""
    if not m.any(): return ''
    q = np.pad(m, 2); b = potrace.Bitmap(~q); uit = []; x0, y1 = vak[0], vak[3]
    f = lambda p: f'{(p.x - 2) / px + x0:.2f} {(p.y - 2) / px - y1:.2f}'
    for c in b.trace(turdsize=int(klein), alphamax=hoek, opticurve=True, opttolerance=tol):
        s = 'M' + f(c.start_point)
        for g in c.segments: s += ('L' + f(g.c) + 'L' + f(g.end_point)) if g.is_corner else ('C' + f(g.c1) + ' ' + f(g.c2) + ' ' + f(g.end_point))
        uit.append(s + 'Z')
    return ''.join(uit)
def lagen(groepen, vak, zon=(0.62, 0.62, 0.55), drempel=.10, px=PX, soepel=.16, volgorde=None, onder=.4, vouw=True, zonder=(), patroon=None):
    """Geeft [(stof, 'grond'|'schaduw', pad)] van achter naar voren."""
    B = belicht(groepen, vak, px, zon); who = B[..., 0].astype(int); z = B[..., 1]; st = np.array([g.stof for g in groepen] + ['']); stof = st[who]; laag = {}
    for g in groepen:
        if g.alleen != 1: laag[g.stof] = min(laag.get(g.stof, 1e9), g.laag)
    orde = [s for s in sorted(laag, key=laag.get) if (stof == s).any()]; uit = []; licht = ((B[..., 5] > drempel) & (B[..., 6] < 0)).astype(np.float32)
    mask = {s: schoon(glad(stof == s, .10 * px), .12 * px * px, .10 * px * px) for s in orde}
    r = max(1, int(onder * px)); kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); boven = np.zeros(stof.shape, bool); grond = {}
    for s in reversed(orde): grond[s] = mask[s] | (cv2.dilate(mask[s].astype(np.uint8), kern).astype(bool) & boven); boven |= mask[s]
    for s in orde:
        q = stof == s; m = mask[s]; w = cv2.GaussianBlur(q.astype(np.float32), (0, 0), soepel * px) + 1e-4; v = cv2.GaussianBlur(licht * q, (0, 0), soepel * px) / w; aan = v > .5
        don = grond[s] & ~aan if s not in zonder else np.zeros_like(m); kl = (.35 if s in ('huid', 'boord', 'snor', 'oorbel', 'strik') else 4.0 if s == 'doek' else 1.3) * px * px; don = schoon(don, kl) & grond[s]; don = ~schoon(~don & grond[s], kl) & grond[s]
        if vouw:
            k = max(1, int(round(.30 * px))); zz = np.where(q, z, -99.0).astype(np.float32); d = cv2.dilate(zz, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1)))
            don |= schoon(glad(q & (d - z > .75) & (B[..., 4] > .42), .05 * px), .30 * px * px, 0) & grond[s]
        uit.append((s, 'grond', pad(grond[s], vak, px))); pt = None
        if patroon and s in patroon:
            yy, xx = np.nonzero(q); P = np.c_[vak[0] + (xx + .5) / px, vak[3] - (yy + .5) / px, z[yy, xx]]; pt = np.zeros_like(q); pt[yy, xx] = patroon[s](P); pt = schoon(glad(pt, .09 * px), .25 * px * px) & grond[s]; uit.append((s + ':patroon', 'grond', pad(pt, vak, px)))
        d = pad(don if pt is None else don & ~pt, vak, px)
        if d: uit.append((s, 'schaduw', d))
        if pt is not None and (don & pt).any(): uit.append((s + ':patroon', 'schaduw', pad(schoon(don & pt, .1 * px * px), vak, px)))
    return uit, B
