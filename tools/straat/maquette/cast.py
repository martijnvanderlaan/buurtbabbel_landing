"""cast.py: wie er in de straat wonen. Houding, gezicht, haar, kleding en kleuren per persoon."""
def T2(licht, donker): return licht, donker
_K = {  # kleur: (licht, schaduw)
    'h1': ('#F6D2B8', '#DFA98B'), 'h2': ('#EDBB97', '#CE926D'), 'h3': ('#CC9468', '#A46C45'), 'h4': ('#9C6640', '#75462B'), 'h5': ('#73492F', '#4F2F1F'),
    'zwart': ('#2E2A30', '#1C191E'), 'donkerbruin': ('#4A332A', '#33221C'), 'bruin': ('#744B34', '#543424'), 'koper': ('#A9592F', '#7F3E20'), 'blond': ('#D8AC62', '#B08544'), 'zilver': ('#D9D5CF', '#B0AAA5'), 'grijs': ('#A29D9A', '#7D7876'), 'wit': ('#FBF6EC', '#D5CBBD'),
    'zee': ('#0B7670', '#085752'), 'petrol': ('#2F5D6E', '#214553'), 'marine': ('#2F4260', '#212F47'), 'lucht': ('#7FA9C4', '#5D86A2'), 'oker': ('#DDA23B', '#B37D26'), 'roest': ('#C4633F', '#98472B'), 'steen': ('#CE8C74', '#A96A55'), 'rozig': ('#D9A39A', '#B47E77'), 'sering': ('#8F86AE', '#6C6389'), 'pruim': ('#6A4660', '#4D3147'), 'salie': ('#8CA58A', '#69826A'), 'bos': ('#3F6B55', '#2C4F3E'), 'zand': ('#D8C3A0', '#B39C78'), 'room': ('#F2E7D3', '#CFC0A6'), 'antraciet': ('#474B54', '#31343B'), 'spijker': ('#4D6E91', '#375270'), 'nacht': ('#262A33', '#181B21'), 'perzik': ('#E2AE8B', '#BD8765'), 'hes': ('#E9713A', '#BB5124'), 'geel': ('#EDB83D', '#C18F24'), 'eikhout': ('#BD8D60', '#946A43'), 'hond': ('#C99B66', '#A17646'), 'hondl': ('#EAD3AE', '#C9AE86'), 'hondd': ('#8A5F3B', '#694529'), 'eendl': ('#CFC8BC', '#ABA398'), 'eendb': ('#8A5A41', '#68412E'), 'kobaltv': ('#46607A', '#364B61'),
    'inkt': ('#231B1C', '#231B1C'), 'tand': ('#FFFBF2', '#E3D9CB'), 'mond': ('#7E3230', '#7E3230'),
    'lip1': ('#B2604F', '#B2604F'), 'lip2': ('#A4543F', '#A4543F'), 'lip3': ('#7E402C', '#7E402C'), 'lip4': ('#54291E', '#54291E'), 'lip5': ('#38201A', '#38201A')}
def _m(a, b, t): return '#' + ''.join(f'{round(int(a[i:i+2], 16) * (1 - t) + int(b[i:i+2], 16) * t):02X}' for i in (1, 3, 5))
_K.update({'lens': ('#5B6270', '#3E4450'), 'reflectie': ('#EDE9DF', '#BDB6A9'), 'baardmond': ('#5E2A1B', '#5E2A1B'), 'sluier': ('#F1D3BD', '#D3A78B'), 'stoppel': ('#523A2E', '#38251D'), 'stopmond': ('#26130F', '#26130F')})
_K.update({n + '~': (_m(a, b, .42), _m(b, '#1A1416', .16)) for n, (a, b) in list(_K.items())})     # boord en manchet: net een tint dieper
PALET = {**{k: v[0] for k, v in _K.items()}, **{k + '-': v[1] for k, v in _K.items()}}
def k(huid, haar, **r): return dict(huid=huid, haar=haar, lip='lip' + huid[1], doek=r.get('doek', haar), **{a: b for a, b in r.items() if a != 'doek'})
CAST = {
    'dwight': dict(haar='fade', baard=1, stoppel=1, houding='over', yaw=22, draai=12, kraag='v', kant=-1, neus=1.12, brauw=1.15, kaak=1.06, oor_ziet=0, lach=1.15, kleur=k('h5', 'zwart', baard='stoppel', baardmond='stopmond', trui='lucht', boord='lucht~')),
    'bep': dict(haar='knot', kraag='hemd', houding='fluister', kant=-1, yaw=-20, draai=-10, vrouw=1, rimpel=1, bril=1, oor_ziet=0, kleur=k('h1', 'zilver', trui='sering', boord='sering~', hemd='wit', bril='pruim')),
    'ruud': dict(haar='kort', baard=1, patroon='streep', houding='over', yaw=-20, draai=-10, kraag='boord', brauw=1.2, kleur=k('h2', 'koper', baard='koper', trui='room', boord='marine', patroon='marine')),
    'mei': dict(haar='bob', oren=0, houding='mok', yaw=14, draai=6, kraag='col', vrouw=1, neus=.85, wimper=1, oor_ziet=0, kleur=k('h1', 'zwart', trui='rozig', boord='rozig~', mok='wit')),
    'yas': dict(haar='doek', oren=0, brauwkleur='brauw', houding='kin', yaw=12, draai=8, roll=-5, kraag=None, vrouw=1, wimper=1, brauw=1.05, oor_ziet=0, kleur=k('h3', 'perzik', trui='room', boord='room~', kraag='room', doek='zee', brauw='donkerbruin')),
    'noor': dict(haar='bolletjes', houding='rand', yaw=8, draai=4, kind=1, kraag='capuchon', kleur=k('h4', 'zwart', trui='geel', boord='geel~', capuchon='geel', koord='wit', strik='roest')),
    'piet': dict(haar='krans', spencer=1, mouw='hemd', manchet='hemd', snor=1, houding='over', yaw=18, draai=8, kraag='hemd', rimpel=1, brauw=1.35, kleur=k('h1', 'wit', trui='bos', boord='bos~', hemd='room', snor='wit', knoop='zand-')),
    'ayse': dict(haar='krul', oren=0, houding='praat', yaw=-14, draai=-8, vrouw=1, kraag='rond', mond='open', wimper=1, oorbel=2, oor_ziet=0, kleur=k('h2', 'donkerbruin', trui='roest', boord='roest~', oorbel='zee')),
    'sem': dict(haar='kuif', houding='zwaai', yaw=10, draai=4, kind=1, mond='open', kleur=k('h1', 'blond', trui='salie', boord='room')),
    'joost': dict(haar='kort', hoed='helm', houding='over', yaw=16, draai=8, kant=-1, brauw=1.2, kaak=1.05, mouw='mouw', romp='hes', patroon='hes', kraag='boord', kleur=k('h2', 'bruin', hes='hes', mouw='antraciet', boord='antraciet~', helm='geel', patroon='reflectie')),
    'priya': dict(haar='lang', oren=0, houding='kin', kant=-1, yaw=-14, draai=-8, roll=4, vrouw=1, kraag='v', wimper=1, oorbel=1, oor_ziet=0, lok_kant=-1, kleur=k('h3', 'zwart', trui='pruim', boord='pruim~', oorbel='oker')),
    'ella': dict(haar='staart', houding='zwaai', kant=-1, yaw=-12, draai=-6, vrouw=1, kraag='capuchon', sproet=1, mond='open', wimper=1, kleur=k('h1', 'koper', trui='zee', boord='zee~', capuchon='zee', koord='room')),
    'win': dict(haar='afro', oren=0, houding='telefoon', yaw=12, draai=6, vrouw=1, kraag='rond', wimper=1, oorbel=2, oor_ziet=0, kleur=k('h5', 'zwart', trui='oker', boord='oker~', oorbel='wit', toestel='nacht', lens='lens')),
    'henk': dict(haar='grijs', hoed='pet', houding='over', yaw=-14, draai=-8, kraag='hemd', rimpel=1, bril=1, bril_n=3.2, gehoor=1, rits=1, kleur=k('h2', 'grijs', trui='zand', boord='zand~', hemd='wit', pet='antraciet', bril='bruin', rits='room', gehoor='wit')),
}

def w(naam, sjaal, **r): q = dict(CAST[naam]); q.update(r); return {**q, 'sjaal': 1, 'kleur': {**q['kleur'], **r.get('kleur', {}), 'sjaal': sjaal}}
WINTER = {
    'dwight': w('dwight', 'oker', kraag='boord'), 'bep': w('bep', 'zee', slip=-1), 'ruud': w('ruud', 'roest', slip=-1), 'sem': w('sem', 'roest'),
    'mei': w('mei', 'marine', kraag=None, slip=-1), 'henk': w('henk', 'bos'), 'win': w('win', 'zee'), 'priya': w('priya', 'oker', slip=1),
    'yas': w('yas', 'oker', slip=1, ruim=1.36), 'noor': w('noor', 'zee', slip=-1), 'piet': w('piet', 'roest', slip=1), 'ayse': w('ayse', 'zee', slip=1), 'joost': w('joost', 'petrol', slip=-1), 'ella': w('ella', 'oker', slip=1),
}
