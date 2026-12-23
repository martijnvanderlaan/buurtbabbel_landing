"""bouw.py: maakt van iedere buur een tekening: lagen van achter naar voren, met namen voor de kleuren."""
import sys, json, time, numpy as np
from concurrent.futures import ProcessPoolExecutor
from vorm import *; from mens import Mens; from trek import lagen; from gezicht import gezicht, lokjes; from cast import CAST, PALET, WINTER
VAK = (-46, -6, 46, 76)
def kleur(o, stof):
    if stof.endswith(':patroon'): return o['kleur']['patroon']
    if stof == 'baardmond': return o['kleur'].get('baardmond', 'baardmond')
    return o['kleur'].get(stof, stof)
def maak(naam, extra=None):
    o = {**CAST[naam], **(extra or {})}; M = Mens(**o); uit = []
    def pas(groepen, schaduw, deel):
        for g in schaduw: g.alleen = 1
        for g in groepen: g.alleen = 0
        L, B = lagen(groepen + schaduw, VAK, zonder=o.get('zonder', ()), patroon=M.patroon() if deel != 'hoofd' else None); return [dict(deel=deel, naam=s, d=d, kleur=kleur(o, s) + ('' if w == 'grond' else '-')) for s, w, d in L]
    achter = [g for g in M.kop_ if g.laag < 15]; voorhoofd = [g for g in M.kop_ if g.laag >= 15]
    if achter: uit += pas(achter, [], 'haarachter')
    uit += pas(M.lijf, voorhoofd + M.voor, 'lijf')
    huid = next(g for g in M.kop_ if g.stof == 'huid'); kop = pas(voorhoofd, [], 'hoofd'); F = [dict(deel='hoofd', naam=n, d=d, kleur=kleur(o, k[:-1]) + '-' if k.endswith('-') else kleur(o, k), **(dict(lijn=round(w, 2)) if a == 'lijn' else {})) for n, a, d, k, w in gezicht(huid, M.H, o)]
    i = next((i for i, q in enumerate(kop) if q['naam'] not in ('huid', 'baard')), len(kop)); lk = [dict(deel='hoofd', naam=n, d=d, kleur=kleur(o, ('doek' if o['haar'] == 'doek' else 'pet' if o.get('hoed') == 'pet' else 'haar')) + '-') for n, a, d, _, w in lokjes(M)]
    uit += kop[:i] + F + kop[i:] + lk     # gezicht op de huid, haar en hoed eroverheen
    if o.get('mond', 'glimlach') != 'open':      # de open mond voor als iemand praat
        for n, a, d, k, w in gezicht(huid, M.H, {**o, 'mond': 'open'}):
            if n in ('mond', 'tanden'): uit.append(dict(deel='praat', naam=n, d=d, kleur=kleur(o, k)))
    if M.voor: uit += pas(M.voor, M.kop_ + M.lijf + M.zwaaiend, 'voor')
    if M.zwaaiend: uit += pas(M.zwaaiend, M.kop_ + M.lijf, 'zwaai')
    F_ = lambda q: [round(float(q[0]), 2), round(-float(q[1]), 2)]; H4 = lambda x, y, z: F_((M.H @ np.array([x, y, z, 1.0]))[:3])
    return naam, dict(delen=uit, nek=F_(M.hoofd + np.array([0, -10.5, 0])), oog=H4(0, -1.2 if not o.get('kind') else -2.2, 8), mond=H4(0, -6.6, 8), spil=F_(M.spil) if M.spil is not None else None, houding=o.get('houding', 'over'), kant=-1 if o.get('kant', 1) == 1 else 1, lijf=o['kleur'].get(o.get('mouw', '')) or o['kleur']['trui'])
def svg(t, o, extra=''):
    P = lambda k: PALET[k] if k in PALET else k
    s = ''
    for q in t['delen']:
        if q['deel'] == 'praat': continue
        if 'lijn' in q: s += f'<path d="{q["d"]}" fill="none" stroke="{P(q["kleur"])}" stroke-width="{q["lijn"]}" stroke-linecap="round" stroke-linejoin="round"/>'
        elif q['kleur'] == 'glas': s += f'<path d="{q["d"]}" fill="#fff" fill-opacity=".16"/>'
        else: s += f'<path d="{q["d"]}" fill="{P(q["kleur"])}" fill-rule="evenodd"/>'
    return s
def sjaal(naam):
    """De wintersjaal als los laagje: alleen het stuk dat je ziet, met de armen en het hoofd ervoor."""
    o = WINTER[naam]; M = Mens(**o); voorhoofd = [g for g in M.kop_ if g.laag >= 15]
    for g in M.lijf: g.alleen = 0
    for g in voorhoofd + M.voor: g.alleen = 1
    L, _ = lagen(M.lijf + voorhoofd + M.voor, VAK, onder=.5); return [dict(deel='sjaal', naam=s, d=d, kleur=kleur(o, s) + ('' if w == 'grond' else '-')) for s, w, d in L if s == 'sjaal']
def alles(naam): n, r = maak(naam); r['delen'] += sjaal(naam); return n, r
if __name__ == '__main__':      # bouw.py [naam,naam]
    namen = sys.argv[1].split(',') if len(sys.argv) > 1 else list(CAST); t = time.time()
    with ProcessPoolExecutor(4) as ex: R = dict(ex.map(alles, namen))
    try: oud = {k: v for k, v in json.load(open('ruw/buren.json')).items() if k in CAST}
    except Exception: oud = {}
    oud.update(R); json.dump({n: oud[n] for n in CAST if n in oud}, open('ruw/buren.json', 'w')); print(round(time.time() - t, 1), 's', {n: sum(len(q['d']) for q in R[n]['delen']) for n in namen})
