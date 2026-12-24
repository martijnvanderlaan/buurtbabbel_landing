"""doener.py: dezelfde buren, bezig met iets. Eén skelet met gewone maten; een houding zegt waar handen en voeten zijn, ellebogen en knieën volgen vanzelf.
   Alles in centimeters: x is opzij (+ is hun linkerkant), y omhoog, z naar voren. De grond is y = 0.
   python3 doener.py [naam,naam]   schrijft doeners.json"""
import json, sys, time, numpy as np
from concurrent.futures import ProcessPoolExecutor
from vorm import *; from lichaam import kop, hand; from haren import haren; from houding import assen; from mens import ik, punt; from trek import lagen; from gezicht import gezicht
from cast import CAST, WINTER, PALET, k as kl; from bouw import kleur; from loper import LOOP, HEUP, KNIE, ENKEL, SCHOUDER, ELB, sjaal
ONDER = 24.0
CAST = {**CAST, 'maud': dict(haar='bob', oren=0, vrouw=1, kraag='rond', wimper=1, oor_ziet=0, kleur=kl('h2', 'blond', trui='petrol', boord='petrol~'))}
LOOP = {**LOOP, 'maud': dict(jas='kort', broek='zand', schoen='bruin')}
GREEP = {'los': dict(buig=(16, 26, 22), spreid=1, duim=(16, 10)), 'vuist': dict(buig=(66, 84, 48), spreid=0, duim=(22, 34)), 'plat': dict(buig=(4, 8, 8), spreid=3, duim=(30, 8)), 'vast': dict(buig=(40, 58, 36), spreid=1, duim=(40, 22)), 'open': dict(buig=(10, 16, 14), spreid=6, duim=(44, 8)), 'wijs': dict(buig=(8, 14, 12), spreid=0, duim=(20, 40))}
eh = lambda v: np.array(v, float) / np.linalg.norm(v)

class Doener:
    def __init__(s, naam, yaw=56, plek=(0, 0, 0), heup=91.2, buig=0, zij=0, draai=0, kijk=None, knik=4, rol=0, **ander):
        o = {**CAST[naam], **LOOP[naam], **{a: b for a, b in ander.items() if a != 'kleur'}}; g = o.get; s.o, s.g = o, g; o['kleur'] = {**o['kleur'], 'broek': o['broek'], 'schoen': o['schoen'], 'zool': 'room-', 'rok': o.get('rok', 'broek'), **ander.get('kleur', {})}
        lijf = g('lijfje') or o['kleur'].get(g('romp', 'trui'), 'trui'); o['kleur'].update(lijfje=lijf, manchet2=lijf + '~', mouw2=o['kleur'].get('mouw', lijf)); s.pt = None
        if g('patroon') == 'streep': o['kleur'].update(lijfje='room', mouw2='room'); s.pt = lambda P: np.mod(s.lokaal(P)[:, 1] + .6, 6.4) < 2.4
        elif g('patroon') == 'hes': o['kleur'].update(lijfje='hes', mouw2='antraciet'); s.pt = lambda P: ((s.lokaal(P)[:, 1] > 96) & (s.lokaal(P)[:, 1] < 101)) | ((np.abs(np.abs(s.lokaal(P)[:, 0]) - 8) < 2.6) & (s.lokaal(P)[:, 1] > 96))
        s.naam, s.vr, s.kind = naam, g('vrouw'), g('kind'); s.m = .76 if s.kind else 1.0; s.dun = .9 if s.vr else 1.0; s.bs = 15.4 if s.vr else 17.2; s.yaw, s.heup, s.na = yaw, heup, (-1 if yaw > 0 else 1)     # na = de kant die naar ons toe staat
        s.W = T(*plek) @ R('y', yaw) @ S(s.m); s.B = s.W @ T(0, heup, 0) @ R('y', draai) @ R('z', zij) @ R('x', buig) @ T(0, -90, 0); s.H = T(*punt(s.B, (0, 159.5, 3.5))) @ R('y', yaw * .82 if kijk is None else kijk) @ R('x', knik) @ R('z', rol) @ S(1.13 * s.m); s.delen = []
    def lokaal(s, P): return (np.c_[P, np.ones(len(P))] @ np.linalg.inv(s.B).T)[:, :3]
    def ri(s, v): return eh(s.W[:3, :3] @ np.array(v, float))
    def ver(s, k): return '' if k == s.na else '_v'
    # ---- romp, hals en kraag
    def romp(s, jas=None, zit=0):
        o, g, B, bs, dun = s.o, s.g, s.B, s.bs, s.dun; jas = jas or o['jas']; L = []; t = Groep('lijfje', 20); t.ell((0, 118, 0), (bs + .8, 27, 12.2), n=2.3, m=B)
        for k in (-1, 1): t.kegel((0, 144, -1.5), (k * (bs - 1.5), SCHOUDER - .5, 0), 4.8, 5.4, m=B, k=4)
        kort = zit or jas in ('kort', 'rok'); onder = 82 if zit else {'kort': 82, 'lang': 58, 'jurk': 50, 'rok': 84}[jas]; wijd = (15.8 if kort else {'lang': 19.5, 'jurk': 22}[jas]) * (.96 if s.vr and jas == 'kort' else 1)
        t.buis(onder - 6, 112, wijd, bs - .5, 2, z=.80, m=B, k=5); t.vlak((0, -1, 0), -onder, m=B, k=.6); L.append(t)
        if jas == 'rok' and not zit: q = Groep('rok', 15); q.buis(46, 96, 20, 14, 2, z=.85, m=B); q.vlak((0, -1, 0), -52, m=B, k=.6); L.insert(0, q)
        n = Groep('huid', 22); n.kegel(punt(B, (0, 143, -1)), punt(s.H, (0, -5.4, -2.2)), 6.0 * dun * s.m, 5.2 * dun * s.m); L.append(n); kr = g('kraag'); M = B @ T(0, 146.5, -1)
        if kr in ('boord', 'rond', 'col', 'v', None): q = Groep('manchet2', 24); q.buis(-2.4, 4.4 if kr == 'col' else 1.8, 7.3 * dun, 6.6 * dun, .7, m=M @ R('x', 14)); L.append(q)
        if kr == 'hemd': q = Groep('hemd', 24); q.buis(-2.4, 2.6, 7.6 * dun, 6.8 * dun, .6, m=M @ R('x', 16)); L.append(q)
        if kr == 'capuchon': q = Groep('capuchon', 23); q.ring(9.4 * dun, 8, 3.6, 3.4, m=B @ T(0, 145, -2.5) @ R('x', 24)); L.append(q)
        if g('haar') == 'doek': q = Groep('doek', 26); q.kegel(punt(s.H, (0, -6.2, -1.3)), punt(B, (0, 146, -1)), 7.8 * s.m, 9.0 * s.m); q.ell((0, 142.5, 0), (15, 6.5, 11.5), m=B, k=4); q.vlak((0, -1, 0), -137.5, m=B, k=.6); L.append(q)
        if g('schort'): q = Groep('schort', 21, dik=.5); q.items = [*t.items]; q.doos((0, 104, 14), (11.5, 27, 13), 1, m=B, op=2); L.append(q); o['kleur']['schort'] = g('schort')
        s.t = L; return L
    # ---- been: van de heup naar de enkel, met een schoen
    def been(s, k, enkel, knie=(0, .25, 1), teen=(0, 0, 1), top=(0, 1, 0), rok=None, laag=0, kaal=0, tot=None):
        v, m, dun = s.ver(k), s.m, s.dun; h = punt(s.B, (k * 7.5, 90, 0)); e = punt(s.W, enkel); kn = ik(h, e, KNIE * m, ENKEL * m, s.ri(knie)); u = eh(e - kn); br = ('huid' if kaal else 'broek') + v; l = (10 if v else 14) + laag
        q = Groep(br, l); q.kegel(h, kn, 8.4 * dun * m, 6.3 * dun * m).kegel(kn, e, 6.3 * dun * m, (4.4 if kaal else 5.5) * dun * m, k=2.5)
        if not kaal: q.vlak(u, float(u @ e) + 2.2 * m, k=.4)
        G = [q]; z, y = s.ri(teen), s.ri(top); F = np.eye(4); x = eh(np.cross(y, z)); y = np.cross(z, x); F[:3, 0], F[:3, 1], F[:3, 2], F[:3, 3] = x * m, y * m, z * m, e
        if kaal == 2: q = Groep('huid' + v, l + 2); q.kegel((0, -1.2, -2.5), (0, -4.6, 13.0), 4.0, 2.8, m=F).kegel((0, 2, 0), (0, -2, 0), 3.9, 4.1, m=F, k=3); q.vlak((0, -1, 0), 7.2, m=F, k=.3); G.append(q)
        else:
            q = Groep('schoen' + v, l + 2); q.kegel((0, -1.8, -3.5), (0, -4.2, 13.5), 5.0, 3.5, m=F).kegel((0, 3, 0), (0, -3, 0), 4.6, 5.0, m=F, k=3); q.vlak((0, -1, 0), 6.4, m=F, k=.2); G.append(q)
            q = Groep('zool' + v, l + 3); q.kegel((0, -5.6, -3.6), (0, -5.6, 13.8), 4.9, 4.0, m=F); q.vlak((0, 1, 0), -5.2, m=F, k=.1); q.vlak((0, -1, 0), 7.4, m=F, k=.1); G.append(q)
        if rok:      # een rok of jas die over de bovenbenen valt
            q = Groep(rok + v, l + 4); q.kegel(h, kn, 10.6 * m, 9.6 * m).kegel(kn, kn + eh(u + np.array([0, -.4, 0])) * 7 * m, 9.4 * m, 8.4 * m, k=3); q.vlak(u, float(u @ kn) + 8 * m, k=.6); G.append(q)
        return G
    # ---- arm: van de schouder naar de pols, met een hand
    def arm(s, k, pols, elb=(.5, -.6, -.7), vingers=None, rug=None, greep='los', laag=0, s_=1.0, kant=None, alleen=None, blote=0):
        v, m, dun = s.ver(k), s.m, s.dun; sch = punt(s.B, (k * (s.bs - .5), SCHOUDER, 0)); w = punt(s.W, pols); el = ik(sch, w, ELB * m, ONDER * m, s.ri((elb[0] * k, elb[1], elb[2]))); u = eh(w - el); r = (5.3 * dun * m, 4.7 * dun * m, 3.8 * dun * m); l = (4 if v else 40) + laag; st = ('huid' if blote else 'mouw2') + v
        q = Groep(st, l); q.kegel(sch, el, r[0], r[1]).kegel(el, w, r[1], r[2], k=1.6); q.stam = (sch, el, w)
        vi = s.ri(vingers) if vingers is not None else u; ru = s.ri(rug) if rug is not None else s.ri((k, .1, .3)); h = hand(assen(w + u * 1.3 * m, vi, ru), kant=(k if kant is None else kant), s=.98 * dun * m * s_, stof='huid' + v, laag=l + 4, **GREEP[greep])
        q.elb = el; return [q, h] if not alleen else ([h] if alleen == 'hand' else [q])
    def onderarm(s, arm):
        """Splitst een arm in boven en onder, zodat de onderarm om de elleboog kan draaien."""
        q, h = arm; b = Groep(q.stof, q.laag); b.items = [q.items[0]]; o = Groep(q.stof, q.laag + 1); it = q.items[1]; o.items = [(*it[:2], 0.0, *it[3:])]; return [b], [o, h], q.elb
    # ---- hoofd
    def hoofd(s):
        ko = kop(s.o); G, _ = haren(s.o)
        if s.g('haar') == 'doek': ko.ell((0, -1.9, 6), (5.95, 8.4, 13), op=2, k=.3, n=2.15)
        s.ko = ko; K = [x.met(s.H) for x in [ko] + G]; s.achter = [x for x in K if x.laag < 15]; s.voor = [x for x in K if x.laag >= 15]; return s.voor
    def ding(s, stof, laag=30, los=0, **k): q = Groep(stof, laag, **k); q.W = np.eye(4) if los else s.W; return q
    def deel(s, naam, groepen, schaduw=(), spil=None, alleen=None, **anim): s.delen.append(dict(naam=naam, g=groepen, s=list(schaduw), spil=spil, alleen=alleen, anim=anim)); return s
    # ---- van maquette naar vlakken
    def klaar(s, vak=(-70, -4, 90, 218), px=6.0):
        uit = []; al = lambda g, a: [setattr(x, 'alleen', a) for x in g]; P2 = lambda q: [round(float(q[0]), 2), round(-float(q[1]), 2)]; hb = [x for x in s.voor]
        def kleurnaam(st, w): v = st.endswith('_v'); b = kleur(s.o, st[:-2] if v else st.replace('_v:', ':')); return b + ('-' if v and not b.endswith('-') else '') + ('' if w == 'grond' else '-')
        for d in s.delen:
            al(d['s'], 1); al(d['g'], 0); G = d['g'] + d['s']; c = np.array([x.omvang()[0] for x in d['g']]); r = np.array([x.omvang()[1] for x in d['g']]); v = (max(vak[0], (c[:, 0] - r).min() - 1), max(vak[1], (c[:, 1] - r).min() - 1), min(vak[2], (c[:, 0] + r).max() + 1), min(vak[3], (c[:, 1] + r).max() + 1)); fijn = 9.0 if d['naam'] in ('hoofd', 'haarachter') else px
            v = (np.floor(v[0]), np.floor(v[1]), np.ceil(v[2]), np.ceil(v[3])); L, _ = lagen(G, v, px=fijn, soepel=.30, onder=.6, patroon={'lijfje': s.pt} if s.pt else None); D = [dict(naam=st, d=p, kleur=kleurnaam(st, w)) for st, w, p in L if d['alleen'] in (None, st)]; al(d['s'], 0)
            if d['naam'] == 'hoofd':
                F = [dict(naam=a, d=p, kleur=kleur(s.o, q[:-1]) + '-' if q.endswith('-') else kleur(s.o, q), **(dict(lijn=round(b, 2)) if ty == 'lijn' else {})) for a, ty, p, q, b in gezicht(s.ko, s.H, {**s.o, 'rimpel': 0, 'sproet': 0}) if a not in ('lip', 'glas', 'plooi')]; i = next((i for i, q in enumerate(D) if q['naam'] not in ('huid', 'baard')), len(D)); D = D[:i] + F + D[i:]
            uit.append(dict(naam=d['naam'], d=D, **({'spil': P2(d['spil'])} if d['spil'] is not None else {}), **({'anim': d['anim']} if d['anim'] else {})))
        return dict(delen=uit, nek=P2(punt(s.H, (0, -9, -1))), maat=s.m)
    def samen(s, achter=(), midden=(), voor=(), over=()):
        """De gewone volgorde: verre arm, lijf, hoofd, en dan wat ervoor komt. Elk van de vier is een lijst (naam, groepen, {anim})."""
        h = s.hoofd(); lijf = s.romp(zit=s.g('zit', 0)); alles = [g for L in (achter, midden, voor, over) for q in L for g in q[1]]
        for q in achter: s.deel(q[0], q[1], lijf, **(q[2] if len(q) > 2 else {}))
        if s.achter: s.deel('haarachter', s.achter)
        sj = sjaal(s.B, s.dun * (1.04 if s.kind else 1), WINTER.get(s.naam, {}).get('slip', 1)); s.o['kleur'].setdefault('sjaal', WINTER.get(s.naam, dict(kleur=dict(sjaal='roest')))['kleur']['sjaal'])
        s.deel('lijf', lijf + [g for q in midden for g in q[1]], h + [g for q in voor for g in q[1] if not s.g('kaal')]); s.deel('sjaal', lijf + [g for q in midden for g in q[1]] + sj, h, alleen='sjaal'); s.deel('hoofd', h)
        for q in voor: s.deel(q[0], q[1], lijf + h, **(q[2] if len(q) > 2 else {}))
        for q in over: s.deel(q[0], q[1], (), **(q[2] if len(q) > 2 else {}))
        return s

# ================================================================ wie wat doet
H = {}
def houding(f): H[f.__name__] = f; return f
def doos(s, stof, laag, c, h, rond=.5, m=None): q = Groep(stof, laag); q.doos((0, 0, 0), h, rond, m=s.W @ T(*c) @ (np.eye(4) if m is None else m)); return q

@houding
def lezer():
    s = Doener('henk', yaw=30, heup=54, buig=2, knik=24, kijk=28, zit=1, schoen='bruin'); b = s.been(1, (11, 7.4, 43)) + s.been(-1, (-9, 7.4, 45)); blad = lambda k: T(0, 88, 36) @ R('x', -30) @ R('y', k * 15) @ T(k * 13.6, 0, 0); kr = [doos(s, 'krant', 34, (0, 0, 0), (13.6, 17.5, .35), .2, blad(k)) for k in (-1, 1)]
    for k in (-1, 1):
        for y, h, st in ((11.0, 2.6, 'kop'), (4.2, .65, 'tekst'), (1.4, .65, 'tekst'), (-1.4, .65, 'tekst')) + (((-8.8, 4.4, 'foto'),) if k < 0 else ((-4.2, .65, 'tekst'), (-7, .65, 'tekst'), (-9.8, .65, 'tekst'))): kr.append(doos(s, st, 35, (0, 0, 0), (9.6, h, .3), .2, blad(k) @ T(0, y, .25)))
    s.o['kleur'].update(krant='wit', kop='inkt', tekst='grijs', foto='lucht'); ar = [*s.arm(1, (25, 77, 31), greep='vast', vingers=(-.3, .45, .9), rug=(.9, 0, .3)), *s.arm(-1, (-25, 77, 31), greep='vast', vingers=(.3, .45, .9), rug=(-.9, 0, .3))]
    return s.samen(midden=[('benen', b)], voor=[('krant', kr + ar)])
@houding
def koffie():
    s = Doener('ruud', yaw=62, heup=54, buig=3, knik=4, kijk=58, zit=1); b = s.been(1, (8, 7.4, 40)) + s.been(-1, (-8, 7.4, 34)); ver = s.arm(1, (12, 79.5, 38), greep='plat', vingers=(-.5, 0, .9), rug=(0, 1, 0)); na = s.arm(-1, (-13, 106, 28), elb=(.35, -.9, -.2), greep='vast', vingers=(.75, .5, .35), rug=(-.5, .1, .85)); bo, on, el = s.onderarm(na)
    m = s.W @ T(-5, 114, 32); q = Groep('mok', 60); q.buis(-4.8, 4.8, 3.5, 4.1, .5, m=m); s.o['kleur']['mok'] = 'wit'
    return s.samen(achter=[('ver', ver)], midden=[('benen', b), ('boven', bo)], voor=[('onder', on + [q], dict(spil=el, slok=-24))])
@houding
def koffier():
    s = Doener('priya', yaw=-62, heup=54, buig=4, knik=6, kijk=-58, zit=1, jas='kort', broek='antraciet', kleur=dict(mok='wit')); b = s.been(-1, (-8, 7.4, 38)) + s.been(1, (8, 7.4, 33)); ver = s.arm(-1, (-10, 79.5, 38), greep='vast', vingers=(.4, .1, .9), rug=(-.5, .8, .2)); m = s.W @ T(-4, 83.5, 45); q = Groep('mok', 3); q.buis(-4.4, 4.6, 3.4, 3.9, .5, m=m)
    na = s.arm(1, (12, 100, 32), elb=(.4, -.9, -.1), greep='open', vingers=(-.2, .85, .45), rug=(.5, -.2, .8)); bo, on, el = s.onderarm(na)
    return s.samen(achter=[('ver', ver + [q])], midden=[('benen', b), ('boven', bo)], voor=[('onder', on, dict(spil=el, praat=-7))])
@houding
def gieter():
    s = Doener('piet', yaw=60, buig=9, knik=16, kijk=54, kleur=dict(gieter='petrol')); b = s.been(1, (9, 7.4, -14)) + s.been(-1, (-9, 7.4, 13)); ver = s.arm(1, (22, 84, 6)); na = s.arm(-1, (-13, 93.5, 42), elb=(.5, -.6, -.8), greep='vuist', vingers=(.15, -.35, 1), rug=(0, 1, .35)); m = s.W @ T(-12, 73, 43) @ R('x', 22)
    q = Groep('gieter', 50); q.buis(-11, 8, 9.2, 8.4, .8, m=m); q2 = Groep('gieter', 49); q2.kegel((0, -8, 8), (0, 10, 33), 2.4, 1.5, m=m); q2.kegel((0, 9.4, 32), (0, 11.5, 36), 1.6, 4.0, m=m, k=1); q3 = Groep('gieter', 51); q3.bocht((0, 7, 7.5), (0, 20, 2), (0, 6, -9), 1.15, 1.15, m=m); bo, on, el = s.onderarm(na)
    r = s.samen(achter=[('ver', ver)], midden=[('benen', b), ('boven', bo)], voor=[('onder', on + [q2, q, q3], dict(spil=el, giet=5))]); r.extra = dict(tuit=(m @ np.array([0, 12, 38, 1]))[:2]); return r
@houding
def schilder():
    s = Doener('win', yaw=66, knik=-12, kijk=60, jas='kort', broek='spijker', schoen='room', kleur=dict(emmer='zilver', kwast='eikhout', haren='zee', verf='zee')); b = s.been(1, (9, 7.4, 10)) + s.been(-1, (-9, 7.4, -9)); ver = s.arm(1, (24, 76, 10), greep='vuist', vingers=(0, -1, .2), rug=(1, 0, 0)); m = s.W @ T(24, 52, 11)
    e = Groep('emmer', 3); e.buis(-10, 9, 8.2, 9.6, .5, m=m); e2 = Groep('verf', 3); e2.buis(6, 9.6, 9.7, 9.8, .4, m=m); e3 = Groep('emmer', 2); e3.ring(9.5, 12, .5, .5, m=m @ T(0, 9, 0) @ R('x', 90)); e3.vlak((0, -1, 0), 0, m=m @ T(0, 9, 0)); na = s.arm(-1, (-13, 164, 33), elb=(.5, -.8, .1), greep='vuist', vingers=(1, .3, .1), rug=(0, -.2, 1)); bo, on, el = s.onderarm(na)
    d = eh((.0, .62, .78)); p0 = np.array([-10, 165, 38.]); kw = Groep('kwast', 58); kw.kegel(punt(s.W, p0 - d * 9), punt(s.W, p0 + d * 9), 1.0, 1.3); hr = Groep('haren', 59); hr.doos((0, 0, 0), (2.4, 4.8, 1.3), .6, m=s.W @ T(*(p0 + d * 13.5)) @ R('x', 52))
    return s.samen(achter=[('ver', [e3, e, e2] + ver)], midden=[('benen', b)], voor=[('boven', bo, dict()), ('onder', [kw, hr] + on, dict(spil=el, kwast=7))])
@houding
def muzikant():
    s = Doener('dwight', yaw=22, knik=14, kijk=30, kraag='boord', broek='nacht', kleur=dict(klank='eikhout', hals='bruin', gat='nacht', kam='donkerbruin', snaar='zand')); b = s.been(1, (13, 7.4, 5), teen=(.35, 0, 1)) + s.been(-1, (-11, 7.4, -1), teen=(-.35, 0, 1)); G = s.W @ T(-7, 104, 16.5) @ R('y', 6) @ R('z', 17) @ R('x', -8)
    q = Groep('klank', 44); q.buis(-4.6, 4.6, 19.5, 19.5, 1.4, z=.94, m=G @ R('x', 90)); q.buis(-4.6, 4.6, 14.4, 14.4, 1.4, m=G @ T(23, 0, 0) @ R('x', 90), k=9); g2 = Groep('gat', 45); g2.buis(4.4, 5.0, 5.0, 5.0, .1, m=G @ T(13, 0, 0) @ R('x', 90)); hl = Groep('hals', 46); hl.doos((52, 0, 4.4), (22, 2.6, 1.4), .6, m=G); hl.doos((80, 0, 3.6), (7.5, 4.0, 1.2), .8, m=G @ R('z', 0)); kam = Groep('kam', 46); kam.doos((-7, 0, 5), (1.5, 7.4, .7), .4, m=G); sn = Groep('snaar', 47)
    for y in (-1.3, 0, 1.3): sn.doos((32, y, 6.0), (39, .16, .12), .05, m=G)
    li = s.arm(1, (44, 121, 24), elb=(.6, -1, -.2), greep='vast', vingers=(-.25, .75, .55), rug=(.75, -.5, .45)); re = s.arm(-1, (-3, 112, 30), elb=(1, -.35, .15), greep='los', vingers=(.75, -.6, .1), rug=(.1, .25, 1)); bo, on, el = s.onderarm(re)
    return s.samen(midden=[('benen', b)], voor=[('gitaar', [q, g2, hl, kam, sn] + li), ('boven', bo), ('onder', on, dict(spil=el, tokkel=4.5))])
@houding
def roerder():
    s = Doener('ayse', yaw=40, buig=4, knik=16, kijk=36, jas='jurk', schort='room', kaal=1, kleur=dict(lepel='eikhout')); b = s.been(1, (8, 7.4, 1)) + s.been(-1, (-8, 7.4, 4)); ver = s.arm(1, (24, 98, 30), greep='vast', vingers=(-.5, -.3, .8), rug=(.4, .9, .1)); na = s.arm(-1, (-5, 118, 37), elb=(.8, -.7, -.1), greep='vuist', vingers=(1, 0, .15), rug=(-.1, .5, .9)); bo, on, el = s.onderarm(na); p = np.array([.5, 118, 41.]); q = Groep('lepel', 49); q.kegel(punt(s.W, p + (-1, 9, -2)), punt(s.W, p + (3, -22, 8)), 1.0, 1.2)
    return s.samen(achter=[('ver', ver)], midden=[('benen', b), ('boven', bo)], voor=[('onder', [q] + on, dict(spil=el, roer=5))])
@houding
def plakker():
    s = Doener('ruud', yaw=62, knik=-8, kijk=58, kleur=dict(borstel='eikhout', haren='zilver')); b = s.been(1, (9, 7.4, 12)) + s.been(-1, (-9, 7.4, -8)); ver = s.arm(1, (13, 152, 40), elb=(.5, -1, 0), greep='plat', vingers=(-.1, .95, .2), rug=(.1, .2, -1)); na = s.arm(-1, (-12, 150, 37), elb=(.6, -1, -.1), greep='vuist', vingers=(1, .2, .2), rug=(0, .1, 1)); bo, on, el = s.onderarm(na); p = np.array([-6, 153, 43.]); q = Groep('borstel', 49); q.doos((0, 0, 0), (9, 2.0, 1.8), .8, m=s.W @ T(*p) @ R('y', 90) @ R('z', 0)); h = Groep('haren', 48); h.doos((0, 3.4, 0), (8.6, 2.2, 1.4), .3, m=s.W @ T(*p) @ R('y', 90))
    return s.samen(achter=[('ver', ver)], midden=[('benen', b)], voor=[('boven', bo), ('onder', [q, h] + on, dict(spil=el, kwast=8))])
@houding
def teller():
    s = Doener('joost', yaw=50, buig=2, knik=20, kijk=46, kleur=dict(bord='eikhout', vel='wit', regel='grijs', pen='nacht')); b = s.been(1, (9, 7.4, 3)) + s.been(-1, (-9, 7.4, 1)); m = s.W @ T(3, 112, 34) @ R('x', -46); q = Groep('bord', 30); q.doos((0, 0, 0), (12, 16, .5), 1, m=m); v = Groep('vel', 31); v.doos((0, -1, .6), (10.4, 13.2, .3), .2, m=m); rg = [Groep('regel', 32) for _ in range(1)]
    for y, w in ((8, 7.6), (4, 7.6), (0, 5.4)): rg[0].doos((w - 7.6, y, 1), (w, .7, .2), .2, m=m)
    kl_ = Groep('regel', 33); kl_.doos((0, 14, 1), (4, 1.8, .8), .5, m=m); ver = s.arm(1, (16, 104, 28), greep='vast', vingers=(-.7, .2, .7), rug=(.5, -.6, -.2)); na = s.arm(-1, (-8, 114, 34), elb=(.8, -.8, -.1), greep='vast', vingers=(.7, -.2, .55), rug=(-.3, .8, .4)); p = Groep('pen', 52); p.kegel(punt(s.W, (-1, 114, 41)), punt(s.W, (-4, 124, 33)), .55, .55); bo, on, el = s.onderarm(na)
    return s.samen(achter=[], midden=[('benen', b), ('ver', ver)], voor=[('bord', [q, v, *rg, kl_]), ('boven', bo), ('onder', [p] + on, dict(spil=el, tik=1.6))])
@houding
def yoga():      # de boom: één voet tegen het been, handen boven het hoofd
    s = Doener('priya', yaw=8, knik=0, kijk=6, jas='kort', broek='petrol', lok_kant=1); b = s.been(-1, (-1.5, 7.4, 0), kaal=0, knie=(0, 0, 1)); b[1:] = [x for x in s.been(-1, (-1.5, 7.4, 0), kaal=2)[1:]]; c = s.been(1, (3.5, 62, 7), knie=(1, .1, .25), teen=(-.35, -.93, .1), top=(-.8, .4, .3), laag=4); c[1:] = s.been(1, (3.5, 62, 7), knie=(1, .1, .25), teen=(-.2, -.97, .1), top=(-.9, .25, .3), kaal=2, laag=4)[1:]
    for q in c + b: q.stof = q.stof.replace('_v', '')
    li = s.arm(1, (3.2, 193, 5), elb=(1, .1, .1), greep='plat', vingers=(-.06, 1, 0), rug=(1, 0, .1), blote=0); re = s.arm(-1, (-3.2, 193, 5), elb=(1, .1, .1), greep='plat', vingers=(.06, 1, 0), rug=(-1, 0, .1), blote=0)
    for q in li + re: q.stof = q.stof.replace('_v', '')
    return s.samen(achter=[('armen', li + re, dict(adem=-1.2, hoog=1))], midden=[('benen', b + c)])
@houding
def prater1():
    s = Doener('ruud', yaw=58, knik=6, kijk=54); b = s.been(1, (9, 7.4, 8)) + s.been(-1, (-9, 7.4, -3)); ver = s.arm(1, (20, 86, 8)); na = s.arm(-1, (-13, 108, 34), elb=(.5, -.9, -.2), greep='open', vingers=(-.1, .3, .95), rug=(-.35, -.9, .1)); bo, on, el = s.onderarm(na)
    return s.samen(achter=[('ver', ver)], midden=[('benen', b), ('boven', bo)], voor=[('onder', on, dict(spil=el, praat=-9))])
@houding
def prater2():
    s = Doener('bep', yaw=-58, knik=0, kijk=-52, kleur=dict(tas='bruin')); b = s.been(-1, (-8, 7.4, 3)) + s.been(1, (8, 7.4, -2)); ver = s.arm(-1, (-6, 100, 20), elb=(.8, -.6, -.2), greep='los', vingers=(1, -.15, .3), rug=(0, .2, 1)); na = s.arm(1, (8, 97, 21), elb=(.8, -.6, -.3), greep='los', vingers=(-1, -.1, .3), rug=(0, .3, 1)); q = Groep('tas', 38); q.doos((0, 0, 0), (12, 9.5, 4.4), 2.2, m=s.W @ T(21, 76, 13) @ R('y', 70)); q2 = Groep('tas', 37); q2.ring(8, 12, .8, .8, m=s.W @ T(21, 85, 13) @ R('y', 70) @ R('x', 90)); q2.vlak((0, -1, 0), 0, m=s.W @ T(21, 85, 13))
    return s.samen(achter=[('ver', ver)], midden=[('benen', b), ('tas', [q2, q])], voor=[('na', na)])
@houding
def rolstoel():
    s = Doener('maud', yaw=64, heup=60, buig=3, knik=4, kijk=54, zit=1); b = s.been(1, (8, 19, 48), teen=(0, .2, 1)) + s.been(-1, (-8, 19, 46), teen=(0, .2, 1)); ver = s.arm(1, (29, 74, 12), greep='vast', vingers=(-.2, -.3, 1), rug=(.7, .7, 0)); na = s.arm(-1, (-29, 74, 12), elb=(.7, -.2, -.9), greep='vast', vingers=(.1, -.45, .9), rug=(-.75, .6, .1)); bo, on, el = s.onderarm(na)
    return s.samen(achter=[('ver', ver)], midden=[('benen', b)], voor=[('boven', bo), ('onder', on, dict(spil=el, duw=9))])
@houding
def trap1():      # het kind dat de bal wegtrapt
    s = Doener('sem', yaw=60, buig=-4, knik=10, kijk=54, kleur=dict(sok='wit')); b1 = s.been(1, (6, 7.4, -8)); b2 = s.been(-1, (-7, 20, 34), teen=(0, .45, 1), knie=(0, .5, 1)); ver = s.arm(1, (36, 112, 22), elb=(.6, -.6, -.5), greep='los'); na = s.arm(-1, (-34, 104, -20), elb=(.5, -.2, -1), greep='los')
    return s.samen(achter=[('ver', ver)], midden=[('been', b1)], voor=[('trap', b2, dict(spil=punt(s.B, (-7.5, 90, 0)), bal=7)), ('na', na)])
@houding
def trap2():
    s = Doener('noor', yaw=-60, buig=6, knik=12, kijk=-52); b = s.been(-1, (-15, 7.4, 10), knie=(-.2, .2, 1)) + s.been(1, (13, 7.4, -6), knie=(.2, .2, 1)); ver = s.arm(-1, (-34, 100, 18), elb=(.6, -.6, -.5)); na = s.arm(1, (33, 96, 4), elb=(.5, -.3, -.9)); return s.samen(achter=[('ver', ver)], midden=[('benen', b)], voor=[('na', na)])
@houding
def hinkel():
    s = Doener('noor', yaw=52, buig=6, knik=12, kijk=48); b1 = s.been(1, (6, 32, -30), knie=(0, -.2, 1), teen=(0, -.85, -.35)); b2 = s.been(-1, (-4, 7.4, 4)); ver = s.arm(1, (45, 122, 16), elb=(.5, -.8, -.4), greep='plat'); na = s.arm(-1, (-44, 124, 12), elb=(.5, -.8, -.4), greep='plat')
    return s.samen(achter=[('ver', ver), ('been2', b1)], midden=[('been', b2)], voor=[('na', na)])
@houding
def beller():      # belt aan bij de buren, met een pan soep in de andere hand
    s = Doener('ella', yaw=60, knik=2, kijk=56, kleur=dict(pan='roest', deksel='roest~', knop='zand')); b = s.been(1, (9, 7.4, 3)) + s.been(-1, (-9, 7.4, 1)); ver = s.arm(1, (12, 134, 46), elb=(.4, -1, -.2), greep='wijs', vingers=(-.15, .1, 1), rug=(.6, .8, 0)); m = s.W @ T(-4, 107, 28); q = Groep('pan', 34); q.buis(-7, 6, 11.5, 12, 1, m=m); d = Groep('deksel', 35); d.ell((0, 6, 0), (12.4, 2.6, 12.4), m=m); d.vlak((0, -1, 0), -5.6, m=m); kn = Groep('knop', 36); kn.bol((0, 9.6, 0), 1.7, m=m)
    na = s.arm(-1, (-13, 97, 20), elb=(.7, -.6, -.7), greep='plat', vingers=(.6, .05, .75), rug=(0, -1, .1)); return s.samen(achter=[('ver', ver)], midden=[('benen', b)], voor=[('na', [q, d, kn] + na)])
@houding
def zoeker():      # kijkt op een plattegrond van de buurt, vinger op de kaart
    s = Doener('win', yaw=54, knik=0, kijk=50, jas='jurk'); b = s.been(1, (8, 7.4, 3)) + s.been(-1, (-8, 7.4, 0)); ver = s.arm(1, (15, 136, 44), elb=(.4, -1, -.1), greep='wijs', vingers=(-.2, .25, 1), rug=(.5, .8, -.2)); na = s.arm(-1, (-15, 100, 21), elb=(.6, -.6, -.7), greep='los', vingers=(1, .2, .3), rug=(0, .2, 1)); return s.samen(achter=[('ver', ver)], midden=[('benen', b)], voor=[('na', na)])
@houding
def fietser1(): return fietser('ella')
@houding
def fietser2(): return fietser('dwight')
@houding
def fietser3(): return fietser('priya', jas='kort', broek='antraciet')
@houding
def fietser4(): return fietser('henk')
@houding
def fietser5(): return fietser('yas', jas='kort')
def fietser(naam, **a):
    """Lijf en armen op de fiets; de benen draaien los mee met de trappers. De heup zit op (0, 104)."""
    s = Doener(naam, yaw=68, heup=104, buig=11, knik=2, kijk=62, **a); ver = s.arm(1, (22, 117, 43), elb=(.4, -.8, -.5), greep='vuist', vingers=(-.5, -.2, .8), rug=(.3, .9, .2)); na = s.arm(-1, (-22, 117, 43), elb=(.4, -.8, -.5), greep='vuist', vingers=(.5, -.2, .8), rug=(-.3, .9, .2)); return s.samen(achter=[('ver', ver)], voor=[('na', na)])
def maak(n):
    s = H[n](); r = s.klaar(); r.update({k: [round(float(v[0]), 1), round(-float(v[1]), 1)] for k, v in getattr(s, 'extra', {}).items()}); return n, r
if __name__ == '__main__':
    namen = sys.argv[1].split(',') if len(sys.argv) > 1 else list(H); t = time.time()
    with ProcessPoolExecutor(4) as ex: U = dict(ex.map(maak, namen))
    try: oud = json.load(open('ruw/doeners.json'))
    except Exception: oud = {}
    oud.update(U); json.dump(oud, open('ruw/doeners.json', 'w')); print(round(time.time() - t, 1), 's', {n: sum(len(q['d']) for p in U[n]['delen'] for q in p['d']) for n in namen})
