#!/bin/bash
# maak.sh: van maquette naar strakke tekeningen. Zonder argument alles, anders alleen deze: bash maak.sh buren|lopers|doeners [naam,naam]
set -e; cd "$(dirname "$0")"; mkdir -p ruw; export OMP_NUM_THREADS=1
[ -x maquette ] && [ maquette -nt maquette.c ] || gcc -O3 -march=native -ffast-math -fopenmp maquette.c -o maquette -lm
wat=${1:-alles}
[ $wat = alles -o $wat = buren ] && python3 bouw.py ${2:-}
[ $wat = alles -o $wat = lopers ] && python3 loper.py
[ $wat = alles -o $wat = doeners ] && python3 doener.py ${2:-}
[ $wat = alles -o $wat = dieren ] && python3 dieren.py || true
python3 strak.py ruw/buren.json buren.json .14 .5 & python3 strak.py ruw/lopers.json lopers.json .24 1.2 & python3 strak.py ruw/doeners.json doeners.json .28 1.4 & python3 strak.py ruw/dieren.json dieren.json .16 .5 & wait
python3 -c "import json; from cast import PALET as P; json.dump({k: [v, P[k + '-']] for k, v in P.items() if k + '-' in P}, open('kleuren.json', 'w'))"
