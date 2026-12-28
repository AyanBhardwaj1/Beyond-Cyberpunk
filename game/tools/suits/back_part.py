"""Builds one part for the back: python back_part.py <cape_long | cape_split | cape_broad | wings_broad | wings_hooded> [chest it is worn over, e.g. chest_slim]
Writes <part>.bin, <part>_far.bin, <part>.json and <part>_worn (with body and chest, for pictures) to CAST_OUT.
  KIT_PARTS   folder with the finished parts (body.bin and the others)
  CAST_OUT    folder the new part is written to      CAST_CACHE   folder for what takes long to work out
  SHOW=part,part   more parts, only in the picture
As built: cape_long and cape_split over chest_slim, cape_broad over chest_heavy, the wings over the body alone."""
import os, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
import sys, os, json, hero_kit as kit, suit_flesh as sf, cape_kit as sc, suit_lib as sl
from suit_flesh import *
KIT = os.path.join(os.environ['KIT_PARTS'], ''); id = sys.argv[1]; C = sc.PARTS.get(id) or sc.wings()[id]
def read(n):
    raw = open(KIT+n+'.bin', 'rb').read(); nv, ni, st, _ = (int(q) for q in np.frombuffer(raw, '<u4', 4)); a = np.frombuffer(raw, np.uint8, nv*st, 16).reshape(nv, st); e = json.load(open(KIT+n+'.json')); W = np.zeros((nv, 48))
    for j in range(4): b = a[:, 20+j].astype(int); ok = b < 48; W[np.where(ok)[0], b[ok]] += a[ok, 24+j]/255
    return a[:, :12].copy().view('<f4').astype(float), np.frombuffer(raw, '<u4', ni, 16+nv*st).reshape(-1, 3).astype(int), unit(a[:, 12:15].copy().view(np.int8).astype(float)), a[:, 16].astype(int), W/np.maximum(W.sum(1, keepdims=True), 1e-9)
print('vertex', sf.VTX); worn = [read(n) for n in ['body']+sys.argv[2:]]
def build(w_):
    F = kit.part('back', id+('_worn' if w_ else ''), C.props); full = lambda W: np.pad(W, ((0, 0), (0, len(F.bones)-48)))
    for k, (v, t, n, m, W) in enumerate(worn): F.put(v, t, n, m, lambda x, W=W: full(W), False, True, 'zz%d' % k)
    NO = dict(outer=kit.CLOTH, lining=kit.LINING, edge=kit.EDGE, ribs=kit.UNDER, glow=kit.GLOW, armour=kit.PLATE); C.make(F, C, NO); old = sl.occlusion
    if w_:                                                      # SHOW=parts,to,see: only for the picture, the cloth takes no notice of them
        for k, n_ in enumerate(filter(None, os.environ.get('SHOW', '').split(','))): v, t, n, m, W = read(n_); F.put(v, t, n, m, lambda x, W=W: full(W), False, True, 'zs%d' % k)
    if not w_:                                                 # the body only shades it
        F.buf[:] = [q for q in F.buf if not q[6].startswith('zz')]; bv, bt = np.concatenate([q[0] for q in worn]), np.concatenate([q[1]+k for q, k in zip(worn, np.cumsum([0]+[len(q[0]) for q in worn]))]); sl.occlusion = lambda p, n, P, T, *a, **k: old(p, n, np.concatenate([P, bv]), np.concatenate([T, bt+len(P)]), *a, **k)
    else:
        for q in F.palette: q.update(C.look.get(q['name'], {}))
    sock = getattr(C, 'sockets', None) or ({f'tip{s}': [n, np.round(C.corner[k]-F.J[n], 4).tolist(), [0, -1, 0]] for s, k, n in (('L', 'left', C.names[0][-1]), ('R', 'right', C.names[-1][-1]))}); keep = sl.far_of
    if hasattr(C, 'plan') and not w_: G = kit.part('back', id, C.props); C.make(G, C, NO, fine=False); sl.far_of = lambda *a: G.buf
    sf.save(F, far=2400 if w_ else C.far, finishes=[('Kit', {})], moves=C.moves, sockets=sock); sl.occlusion, sl.far_of = old, keep; say('saved', F.id); return F
F = build(False); build(True)
e = json.load(open(f'{sl.OUT}/{id}.json')); near, far = (int(np.frombuffer(open(f'{sl.OUT}/{id}{s}.bin', 'rb').read(8), '<u4')[1])//3 for s in ('', '_far')); P = np.concatenate([q[0] for q in F.buf])
print(id, 'near', near, 'far', far, 'triangles', e['bones'][48:], 'from', P.min(0).round(3), 'to', P.max(0).round(3)); assert near <= 2000 and far <= 400, 'too many triangles'
if hasattr(C, 'corner'): print('lower outer corners', {k: np.round(v, 3).tolist() for k, v in C.corner.items()})
