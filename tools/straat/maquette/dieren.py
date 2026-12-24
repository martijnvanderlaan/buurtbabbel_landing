"""dieren.py: de hond van Henk en een eend, op dezelfde manier geboetseerd als de buren. Vooruit is z, en ze kijken naar rechts.
   python3 dieren.py   schrijft ruw/dieren.json"""
import json, numpy as np
from vorm import *; from trek import lagen
from cast import PALET
P2 = lambda q: [round(float(q[0]), 2), round(-float(q[1]), 2)]; pt = lambda m, q: (m @ np.array([*q, 1.0]))[:3]
def deel(groepen, vak, px, schaduw=(), klein=()):
    for q in groepen: q.alleen = 0
    for q in schaduw: q.alleen = 1
    L, _ = lagen([*groepen, *schaduw], vak, px=px, soepel=.28, onder=.6); return [dict(naam=s, d=d, kleur=s.replace('_v', '-') + ('' if w == 'grond' else '-')) for s, w, d in L]
def hond():
    W = R('y', 62); uit = {}; V = (-60, -3, 62, 82); n = 'hond'; L = Groep(n, 20)
    L.kegel((0, 42, -20), (0, 41.5, 17), 9.4, 11.4, m=W).kegel((0, 45, 17), (0, 59, 27), 8.6, 6.8, m=W, k=5).ell((0, 47, 10), (8.6, 8, 13), m=W, k=4)
    for k in (-1, 1): L.ell((k * 4.4, 37, 16), (5.2, 9, 6), m=W, k=3).ell((k * 5.2, 37, -19), (5.0, 10, 8), m=W, k=3)
    B = Groep('hondl', 22, dik=.12); B.items = [*L.items]; B.doos((0, 38, 34), (9, 15, 13), 4, m=W, op=2)
    K = Groep(n, 30); H = W @ T(0, 64.5, 31.5) @ R('x', 6); K.ell((0, 0, 0), (7.0, 7.2, 8.0), m=H).kegel((0, -1.6, 5), (0, -3.2, 14.5), 4.7, 3.3, m=H, k=2.2); N = Groep('zwart', 33); N.ell((0, -1.6, 17.4), (2.0, 1.5, 1.3), m=H); S_ = Groep('hondl', 31, dik=.1); S_.items = [*K.items]; S_.doos((0, -5.6, 12), (7, 3.4, 9), 1.5, m=H, op=2)
    O = []
    for k in (-1, 1): q = Groep('hondd', 34 if k < 0 else 24); q.ell((k * 6.9, -2.0, -1.4), (1.7, 7.4, 4.0), m=H @ R('x', -10)); O.append(q)
    C = Groep('roest', 28); C.ring(7.9, 7.9, 1.0, 1.5, m=W @ T(0, 54.5, 23.6) @ R('x', 34))
    uit['lijf'] = deel([L, B, C], V, 7, [K, *O]); uit['kop'] = deel([K, S_, N, *O], V, 9)
    for i, (z, ver) in enumerate(((-1, 0), (1, 1))):
        v = '_v' if ver else ''; q = Groep(n + v, 10); q.kegel((z * 5, 38, 16.5), (z * 5, 21, 15.5), 4.6, 3.1, m=W).kegel((z * 5, 21, 15.5), (z * 5, 5, 16), 3.1, 2.6, m=W, k=1).ell((z * 5, 2.9, 17.6), (3.2, 2.9, 4.6), m=W, k=1.5); q.vlak((0, -1, 0), 0, k=.2); uit['voor' + str(i + 1)] = deel([q], V, 7)
        q = Groep(n + v, 10); q.kegel((z * 5.4, 38, -20), (z * 5.4, 24, -14.5), 7.2, 4.2, m=W).kegel((z * 5.4, 24, -14.5), (z * 5.2, 13, -25), 4.0, 2.7, m=W, k=1.6).kegel((z * 5.2, 13, -25), (z * 5.2, 5, -22.5), 2.7, 2.6, m=W, k=1).ell((z * 5.2, 2.9, -20.6), (3.1, 2.9, 4.6), m=W, k=1.5); q.vlak((0, -1, 0), 0, k=.2); uit['achter' + str(i + 1)] = deel([q], V, 7)
    q = Groep(n, 12); q.bocht((0, 47, -27), (0, 50, -41), (0, 66, -45), 3.4, 1.7, m=W); uit['staart'] = deel([q], V, 7)
    uit['spil'] = dict(voor=[P2(pt(W, (-5, 40, 16.5))), P2(pt(W, (5, 40, 16.5)))], achter=[P2(pt(W, (-5.4, 40, -20))), P2(pt(W, (5.4, 40, -20)))], staart=P2(pt(W, (0, 47, -27))), kop=P2(pt(W, (0, 57, 26))), halsband=P2(pt(W, (0, 60, 18))), oog=P2(pt(H, (-4.2, 2.2, 6.6))))
    return uit
def eend():
    W = R('y', 66); V = (-26, -2, 28, 34); L = Groep('eendl', 20); L.ell((0, 8.5, -1), (7.6, 7.0, 13.5), m=W).kegel((0, 11, -11), (0, 15, -20), 3.4, .8, m=W, k=3); B = Groep('eendb', 21, dik=.12); B.items = [*L.items]; B.vlak((0, -.15, -1), -6.2, m=W, k=.3); w = Groep('grijs', 22); w.ell((-6.6, 10.4, -4.4), (1.9, 4.2, 9.2), m=W @ R('x', 4)); s = Groep('kobaltv', 23); s.ell((-7.6, 11.2, -9.6), (1.4, 1.5, 3.2), m=W)
    H = W @ T(0, 24.0, 11.2); K = Groep('bos', 30); K.ell((0, 0, 0), (4.3, 4.5, 5.2), m=H); K.kegel(pt(H, (0, -2, -1)), pt(W, (0, 15.5, 8.6)), 3.5, 3.6, k=2); r = Groep('wit', 31); r.ring(3.5, 3.5, .7, .7, m=W @ T(0, 16.4, 8.9) @ R('x', 12)); S_ = Groep('geel', 32); S_.kegel((0, -1.0, 4.2), (0, -1.9, 9.8), 1.7, 1.25, m=H)
    return dict(lijf=deel([L, B, w, s], V, 12, [K]), kop=deel([K, r, S_], V, 12), spil=dict(kop=P2(pt(W, (0, 15, 8))), oog=P2(pt(H, (-3.4, 1.2, 2.6)))))
if __name__ == '__main__': json.dump(dict(hond=hond(), eend=eend()), open('ruw/dieren.json', 'w'))
