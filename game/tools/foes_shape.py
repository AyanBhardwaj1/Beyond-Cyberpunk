"""What a shot can meet on a machine: one box for every bone, in the model's own space, written from the finished models.
   python foes_shape.py <folder with the .bin files and foes.json> > src/foes/shapes.js"""
import json, struct, sys, numpy as np
DT = np.dtype([('p', '<f4', 3), ('n', 'i1', 3), ('ao', 'u1'), ('m', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)])
PART = {'warden': [('eye', 'eye'), ('lid', 'eye'), ('ring', 'fan'), ('fan', 'fan'), ('sl', None), ('up', 'joint'), ('lo', 'joint'), ('ha', 'joint'), ('f', None), ('', 'body')],
        'mule': [('head', 'eye'), ('ear', None), ('p', 'plate'), ('up', 'joint'), ('lo', 'joint'), ('ft', 'joint'), ('', 'body')],
        'needle': [('reel', 'drum'), ('gun', 'eye'), ('tube', 'eye'), ('lid', None), ('up', 'joint'), ('lo', 'joint'), ('ft', 'joint'), ('', 'body')]}
def verts(path): b = open(path, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; return np.frombuffer(b, DT, n, 16)
d = sys.argv[1]; info = json.load(open(d+'/foes.json')); print('// Written by tools/foes_shape.py from the models: [bone, part, middle x y z, half size x y z] in model space. Do not edit by hand'); print('export const SHAPES = {')
for kind, parts in PART.items():
    v = verts(f"{d}/{info[kind]['file']}"); out = []
    for i, name in enumerate(info[kind]['bones']):
        part = next(p for k, p in parts if name.startswith(k)); q = v['p'][v['b'][:, 0] == i]
        if part is None or not len(q): continue
        lo, hi = np.percentile(q, 1, 0), np.percentile(q, 99, 0); c, h = (lo+hi)/2, np.maximum((hi-lo)/2, .03); out.append(f"[{i}, '{part}', "+', '.join(f'{x:.2f}' for x in [*c, *h])+']')
    print(f'  {kind}: ['+', '.join(out)+'],')
print('};')
