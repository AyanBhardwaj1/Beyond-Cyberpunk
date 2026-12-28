"""Builds the machines: python foes_build.py [name ...] [--look out.png[:yaw[:elev]]] [--span m] [--at x,y,z]. Writes assets/foes/*.bin, foes.json and marks.webp"""
import sys, os, json, importlib, time
import bpy  # noqa: F401  the module that brings mathutils
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); import foes_kit as K, foes_marks
OUT = os.path.join(D, '..', 'assets', 'foes'); os.makedirs(OUT, exist_ok=True); ALL = ['warden', 'mule', 'needle', 'stage', 'cradle']
A = sys.argv[1:]; opt = {}; names = []
while A:
    a = A.pop(0)
    if a.startswith('--'): opt.setdefault(a[2:], []).append(A.pop(0))
    else: names.append(a)
J = os.path.join(OUT, 'foes.json'); info = json.load(open(J)) if os.path.exists(J) else {}
foes_marks.sheet(os.path.join(OUT, 'marks.webp')); info['marks'] = os.path.getsize(os.path.join(OUT, 'marks.webp'))
for n in names or [n for n in ALL if os.path.exists(os.path.join(D, f'foes_{n}.py'))]:
    t = time.time(); mod = importlib.import_module('foes_'+n); rays = int(opt.get('rays', ['40'])[0])
    for far in (1, 0):
        K.Q[0] = getattr(mod, 'FINE', (.7, .34))[far]; m = mod.build().finish(rays=rays, reach=getattr(mod, 'REACH', .7)); r = m.write(os.path.join(OUT, n+('_far' if far else '')+'.bin')); print(n, 'far' if far else 'near', r['tris'], 'triangles', r['verts'], 'vertices', len(m.bones), 'bones', f'{time.time()-t:.0f} s', flush=True)
        if far: back = dict(file=r['file'], bytes=r['bytes'], tris=r['tris'])
    info[n] = {**r, 'far': back}
    for l in opt.get('look', []): p = l.split(':'); K.preview(m, p[0], float(p[1]) if len(p) > 1 else 30, float(p[2]) if len(p) > 2 else 8, float(opt.get('span', ['2.8'])[0]), tuple(map(float, opt.get('at', ['0,.75,0'])[0].split(','))), pose=getattr(mod, 'POSE', None))
json.dump(info, open(J, 'w'), separators=(',', ':'))
