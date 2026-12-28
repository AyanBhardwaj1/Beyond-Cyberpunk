"""Builds assets/city from the layout. python city_build.py [--coarse]   (--coarse skips light, textures and models)"""
import sys, os, json, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city_kit import KINDS
import city_ward
OUT = os.environ.get('CITY_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'city')
LK = ['sign', 'lamp', 'lantern', 'window']


class Pack:
    """one binary file with named arrays, described by the json header"""
    def __init__(s): s.b = bytearray(); s.h = {}
    def add(s, name, a, width=1):
        while len(s.b) % 4: s.b.append(0)
        a = np.ascontiguousarray(a); s.h[name] = [len(s.b), int(a.size), {'f4': 'f4', 'u1': 'u1', 'i1': 'i1', 'u2': 'u2', 'i2': 'i2', 'u4': 'u4'}[a.dtype.str[1:]], width]; s.b += a.tobytes()


def common(w, P):
    S = w.solids; P.add('solid', np.array([[*b['c'], *b['h'], b['yaw']] for b in S], np.float32), 7); P.add('solidKind', np.array([[KINDS.index(b['kind']), b['block'] & 255] for b in S], np.uint8), 2)
    L = w.lamps; P.add('lamp', np.array([[*l['p'], *l['n'], *l['color'], l['r'], l['gain']] for l in L], np.float32), 11); P.add('lampKind', np.array([[LK.index(l['kind']), l['block'] & 255] for l in L], np.uint8), 2)
    f = lambda p: [round(float(x), 3) for x in p]
    return dict(kinds=KINDS, lampKinds=LK, blocks=[dict(name=b['name'], c=f(b['c']), r=round(b['r'], 1), rect=f(b['rect'])) for b in w.blocks], spawn=dict(p=f(w.spawn['p']), yaw=w.spawn['yaw']), bounds=w.bounds,
                perches=[f(p) for p, _ in w.perches], perchBlock=[b for _, b in w.perches], patrols=[[f(p) for p in q['pts']] for q in w.patrols], patrolBlock=[q['block'] for q in w.patrols],
                encounters=[f(p) for p, _, _ in w.encounters], encounterKind=[k for _, _, k in w.encounters], encounterBlock=[b for _, b, _ in w.encounters], vents=[f(v) for v in w.vents])


if __name__ == '__main__':
    t = time.time(); w = city_ward.build(); P = Pack(); H = common(w, P); print(f'layout {time.time()-t:.1f}s', len(w.solids), 'solids', len(w.lamps), 'lamps', len(w.patrols), 'patrols', len(w.encounters), 'encounters', len(w.perches), 'perches')
    if '--coarse' not in sys.argv:
        import city_scene; city_scene.build(w, P, H, OUT)
    H['arrays'] = P.h; H['bytes'] = len(P.b); os.makedirs(OUT, exist_ok=True); open(f'{OUT}/ward.bin', 'wb').write(P.b); json.dump(H, open(f'{OUT}/ward.json', 'w'), separators=(',', ':')); print('wrote', len(P.b)//1024, 'KB +', os.path.getsize(f'{OUT}/ward.json')//1024, 'KB json', f'{time.time()-t:.1f}s')
