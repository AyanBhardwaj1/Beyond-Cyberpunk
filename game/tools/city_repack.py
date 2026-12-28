"""Puts the current model kit and surface pictures into a finished build without baking the light again.
   python city_repack.py <build folder> [--tex]        works as long as no model was added, removed or renamed"""
import sys, os, json, numpy as np
import city_mods, city_tex

def kit(names, lib):
    """32 bytes a vertex, as in city_scene.build"""
    mv, mt, off, nv, nt = [], [], [], 0, 0
    for n in names:
        m = lib[n]; v, f, ao = m['v'], m['f'], m['ao']; q = np.zeros((len(v), 32), np.uint8); q[:, 0:12] = v[:, :3].astype('<f4').view(np.uint8).reshape(-1, 12); q[:, 12:15] = (np.clip(v[:, 3:6], -1, 1)*127).round().astype(np.int8).view(np.uint8); q[:, 15] = np.clip(ao*255, 0, 255); q[:, 16:24] = v[:, 6:8].astype('<f4').view(np.uint8).reshape(-1, 8)
        q[:, 24] = v[:, 8]; q[:, 25:28] = np.clip(v[:, 9:12]*127, 0, 255); q[:, 28] = v[:, 12]; mv.append(q); mt.append(f); g = v[np.isin(v[:, 8], (20, 24))]; pane = [float(x) for x in (g[:, 0].min(), g[:, 1].min(), g[:, 0].max(), g[:, 1].max())] if m['kind'] == 'panel' and len(g) else None; off.append([nv, len(v), nt, len(f), pane, int(g[0, 8]) if len(g) else 0]); nv += len(v); nt += len(f)*3
    return np.concatenate(mv).tobytes(), np.concatenate(mt).astype(np.uint16).tobytes(), off

if __name__ == '__main__':
    out = sys.argv[1]; H = json.load(open(f'{out}/ward.json')); B = open(f'{out}/ward.bin', 'rb').read(); lib = city_mods.library(); names = H['kitNames']
    assert list(lib) == names, 'the list of models changed: a full build is needed'
    V, F, off = kit(names, lib); b = bytearray(); arrays = {}
    for k, (at, n, t, w) in sorted(H['arrays'].items(), key=lambda q: q[1][0]):
        raw = V if k == 'kitV' else F if k == 'kitT' else B[at:at+n*int(t[1])]
        while len(b) % 4: b.append(0)
        arrays[k] = [len(b), len(raw)//int(t[1]), t, w]; b += raw
    H['arrays'], H['bytes'], H['kit'] = arrays, len(b), off
    if '--tex' in sys.argv: city_tex.surfaces(out); H['files'] = {f: os.path.getsize(f'{out}/{f}') for f in sorted(os.listdir(out)) if f.endswith('.webp')}
    open(f'{out}/ward.bin', 'wb').write(b); json.dump(H, open(f'{out}/ward.json', 'w'), separators=(',', ':')); print('kit', sum(q[3] for q in off), 'triangles,', len(b)//1024, 'KB')
