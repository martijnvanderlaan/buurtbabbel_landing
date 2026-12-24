"""loper.py: dezelfde mensen van top tot teen, voor op straat. Elk lichaamsdeel is een eigen vlak, zodat het loopt met dezelfde bewegingen als nu.
   Gewone maten: een volwassene is 6,8 hoofden hoog, benen zijn de helft."""
import math, json, sys, numpy as np
from concurrent.futures import ProcessPoolExecutor
from vorm import *; from lichaam import kop, hand; from haren import haren; from houding import assen; from trek import lagen; from gezicht import gezicht, lokjes; from cast import CAST, WINTER
from bouw import kleur
YAW = 56; RY = R('y', YAW); w = lambda x, y, z: (RY @ np.array([x, y, z, 1.0]))[:3]
VOOR, OPZIJ = w(0, 0, 1), w(1, 0, 0)          # vooruit is naar rechts, en een beetje naar ons toe
HEUP, KNIE, ENKEL, SCHOUDER, ELB = 90.0, 43.0, 41.0, 139.0, 28.0
LOOP = {  # kleding op straat; de rest komt van de buur zelf
    'ella': dict(jas='kort', broek='spijker', schoen='room'), 'henk': dict(jas='kort', broek='antraciet', schoen='bruin'), 'joost': dict(jas='kort', broek='antraciet', schoen='bruin'), 'yas': dict(jas='lang', broek='antraciet', schoen='zand', lijfje='zee'), 'sem': dict(jas='kort', broek='marine', schoen='roest'),
    'mei': dict(jas='lang', broek='antraciet', schoen='zwart', lijfje='rozig', tas='bruin'), 'dwight': dict(jas='kort', broek='antraciet', schoen='room'), 'priya': dict(jas='jurk', broek='antraciet', schoen='bruin', lijfje='pruim'), 'win': dict(jas='jurk', broek='donkerbruin', schoen='roest', lijfje='oker'), 'ruud': dict(jas='kort', broek='spijker', schoen='bruin', lijfje='marine'),
    'bep': dict(jas='rok', broek='h1', schoen='bruin', rok='pruim'), 'noor': dict(jas='kort', broek='spijker', schoen='roest'), 'piet': dict(jas='kort', broek='zand', schoen='bruin', lijfje='bos'), 'ayse': dict(jas='rok', broek='zwart', schoen='zwart', rok='antraciet')}
def sjaal(M, dun=1.0, slip=1, laag=28):
    """Twee slagen om de hals en twee slippen. M: het lijf, met de schouders op 139."""
    a = Groep('sjaal', laag); a.ring(8.0 * dun, 7.8 * dun, 2.4, 2.9, m=M @ T(0, 148.6, -.4) @ R('x', 13) @ R('z', 7)); b = Groep('sjaal', laag + 1); b.ring(9.1 * dun, 8.8 * dun, 2.7, 2.8, m=M @ T(0, 144.8, 0) @ R('x', 21) @ R('z', -8)); L = [a, b]
    for dx, dy, hk, ln, la in ((5.2, 132, 5, 11.5, laag - 1), (2.4, 134, -7, 9.6, laag - 2)): q = Groep('sjaal', la); q.doos((0, 0, 0), (3.3, ln, .9), .8, m=M @ T(slip * dx, dy, 12.6 - (laag - 1 - la) * 1.2) @ R('x', 3) @ R('z', slip * hk)); L.append(q)
    return L
def trek(gr, vak, o, px=7.0, **k):
    L, B = lagen(gr, vak, px=px, soepel=.30, onder=.6, **k); return [dict(naam=s, d=d, kleur=kleur(o, s) + ('' if q == 'grond' else '-')) for s, q, d in L]
def maak(naam):
    o = {**CAST[naam], **LOOP[naam]}; o['kleur'] = {**o['kleur'], 'broek': o['broek'], 'schoen': o['schoen'], 'zool': 'room-', 'rok': o.get('rok', 'broek')}; g = o.get; vr = g('vrouw'); kind = g('kind'); lijf = g('lijfje') or o['kleur'].get(g('romp', 'trui'), 'trui'); o['kleur'].update(lijfje=lijf, manchet2=lijf + '~', mouw2=o['kleur'].get('mouw', lijf)); uit = {}
    bs = 15.4 if vr else 17.2; jas = o['jas']; dun = .9 if vr else 1.0
    # been: boven en onder, om de heup en de knie
    q = Groep('broek', 10); q.kegel((0, 2, 0), (0, -KNIE, 0), 8.4 * dun, 6.3 * dun); uit['dij'] = trek([q], (-12, -KNIE - 9, 12, 12), o)
    q = Groep('broek', 10); q.kegel((0, 0, 0), (0, -ENKEL + 5, 0), 6.3 * dun, 5.5 * dun); q.vlak((0, -1, 0), ENKEL - 2.5, k=.5); a = VOOR
    s = Groep('schoen', 12); s.kegel(a * -3.5 + (0, -ENKEL - 1.8, 0), a * 13.5 + (0, -ENKEL - 4.2, 0), 5.0, 3.5).kegel((0, -ENKEL + 3, 0), (0, -ENKEL - 3, 0), 4.6, 5.0, k=3); s.vlak((0, -1, 0), ENKEL + 6.4, k=.2); z = Groep('zool', 13); z.kegel(a * -3.6 + (0, -ENKEL - 5.6, 0), a * 13.8 + (0, -ENKEL - 5.6, 0), 4.9, 4.0); z.vlak((0, 1, 0), -(ENKEL + 5.2), k=.1); z.vlak((0, -1, 0), ENKEL + 7.4, k=.1)
    uit['kuit'] = trek([q, s, z], (-13, -ENKEL - 12, 25, 10), o)
    # arm
    m = 'mouw2'; r = (5.3 * dun, 4.7 * dun, 3.8 * dun); q = Groep(m, 10); q.kegel((0, 0, 0), (0, -ELB, 0), r[0], r[1]); uit['boven'] = trek([q], (-9, -ELB - 8, 9, 9), o)
    q = Groep(m, 10); e = np.array([0, -22.0, 0]); q.kegel((0, 0, 0), e, r[1], r[2]); h = hand(assen((0, -24.0, 0), (.10, -1, .05), (-.35, 0, .94)), buig=(16, 26, 22), spreid=1, duim=(16, 10), kant=-1, s=.98 * dun); uit['onder'] = trek([q, h], (-10, -46, 12, 8), o)
    # romp, jas of jurk
    L = []; t = Groep('lijfje', 20); t.ell((0, 118, 0), (bs + .8, 27, 12.2), n=2.3, m=RY)
    for k in (-1, 1): t.kegel(w(0, 144, -1.5), w(k * (bs - 1.5), SCHOUDER - .5, 0), 4.8, 5.4, k=4)
    onder = {'kort': 82, 'lang': 58, 'jurk': 50, 'rok': 84}[jas]; wijd = {'kort': 15.8, 'lang': 19.5, 'jurk': 22, 'rok': 15.8}[jas] * (1 if not vr or jas != 'kort' else .96)
    t.buis(onder - 6, 112, wijd, bs - .5, 2, z=.80, m=RY, k=5); t.vlak((0, -1, 0), -onder, k=.6); L.append(t)
    if jas == 'rok': q = Groep('rok', 15); q.buis(46, 96, 20, 14, 2, z=.85, m=RY); q.vlak((0, -1, 0), -52, k=.6); L.insert(0, q)
    c = w(0, 159.5, 3.5); n = Groep('huid', 22); n.kegel(w(0, 143, -1), c + (0, -6, 0) - VOOR * 2.5, 6.0 * dun, 5.2 * dun); L.append(n); kr = g('kraag')
    if kr in ('boord', 'rond', 'col', 'v', None): q = Groep('manchet2', 24); q.buis(-2.4, 4.4 if kr == 'col' else 1.8, 7.3 * dun, 6.6 * dun, .7, m=T(0, 146.5, -1) @ RY @ R('x', 14)); L.append(q)
    if kr == 'hemd': q = Groep('hemd', 24); q.buis(-2.4, 2.6, 7.6 * dun, 6.8 * dun, .6, m=T(0, 146.5, -1) @ RY @ R('x', 16)); L.append(q)
    if kr == 'capuchon': q = Groep('capuchon', 23); q.ring(9.4 * dun, 8, 3.6, 3.4, m=T(0, 145, 0) @ RY @ T(0, 0, -2.5) @ R('x', 24)); L.append(q)
    if g('haar') == 'doek': q = Groep('doek', 26); q.kegel(c + (0, -7, 0) - VOOR * 1.5, w(0, 146, -1), 7.8, 9.0); q.ell((0, 142.5, 0), (15, 6.5, 11.5), m=RY, k=4); q.vlak((0, -1, 0), -137.5, k=.6); L.append(q)
    if g('tas'): q = Groep('tas', 30); q.doos((-16.5, 88, 3), (3.4, 9.5, 12), 2.2, m=RY); L.append(q); o['kleur']['tas'] = g('tas')
    if o.get('patroon') == 'streep': pt = {'lijfje': lambda P: np.mod(P[:, 1] + .6, 6.4) < 2.4}; o['kleur'].update(lijfje='room', mouw2='room')
    elif o.get('patroon') == 'hes': pt = {'lijfje': lambda P: ((P[:, 1] > 96) & (P[:, 1] < 101)) | ((np.abs(P[:, 0] - 2) < 2.6) & (P[:, 1] > 96))}; o['kleur'].update(lijfje='hes', mouw2='antraciet')
    else: pt = None
    H = T(*c) @ R('y', 44) @ R('x', 4) @ S(1.13); ko = kop(o); G, lokken = haren(o)
    if g('haar') == 'doek': ko.ell((0, -1.9, 6), (5.95, 8.4, 13), op=2, k=.3, n=2.15)
    K = [x.met(H) for x in [ko] + G]; achter = [x for x in K if x.laag < 15]; voor = [x for x in K if x.laag >= 15]
    for x in voor: x.alleen = 1
    uit['romp'] = trek(L + voor, (-34, 40, 34, 160), o, patroon=pt)
    if naam in WINTER: o['kleur']['sjaal'] = WINTER[naam]['kleur']['sjaal']; uit['sjaal'] = [q for q in trek(L + sjaal(RY, dun, WINTER[naam].get('slip', 1)) + voor, (-34, 100, 34, 160), o) if q['naam'] == 'sjaal']
    for x in voor: x.alleen = 0
    vak = (-26, 138, 34, 186); uit['haarachter'] = trek(achter, vak, o, 9) if achter else []
    kp = trek(voor, vak, o, 9); F = [dict(naam=a, d=d, kleur=kleur(o, q[:-1]) + '-' if q.endswith('-') else kleur(o, q), **(dict(lijn=round(b, 2)) if ty == 'lijn' else {})) for a, ty, d, q, b in gezicht(ko, H, {**o, 'rimpel': 0, 'sproet': 0}) if a not in ('lip', 'glas', 'plooi')]
    i = next((i for i, q in enumerate(kp) if q['naam'] not in ('huid', 'baard')), len(kp)); uit['hoofd'] = kp[:i] + F + kp[i:]; P2 = lambda q: [round(float(q[0]), 2), round(-float(q[1]), 2)]
    uit['spil'] = dict(nek=P2(c + (0, -10, 0)), heup=[P2(w(-7.5, HEUP, 0)), P2(w(7.5, HEUP, 0))], schouder=[P2(w(-bs + .5, SCHOUDER, 0)), P2(w(bs - .5, SCHOUDER, 0))]); uit['kind'] = 1 if kind else 0
    return naam, uit
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: R_ = dict(ex.map(maak, list(LOOP)))
    json.dump(R_, open('ruw/lopers.json', 'w')); print({k: sum(len(q['d']) for p in v.values() if isinstance(p, list) for q in p) for k, v in R_.items()})
