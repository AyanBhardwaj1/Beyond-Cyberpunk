"""Who wears the clothes of the crews. The one place that knows which body, which joints and which weights: everything else in crews_*.py asks here.

  FORM(p)            distance to the skin, both sides          J, BONES, PARENTS, HELPERS       SWAP (bone on the other side)
  weights_for(p)     (n, bones), for points up to a hand's breadth off the skin          skirt_for(p, top, low, share)   cloth that hangs from the hips and follows the thighs
  class Crew         pieces on top of each other: put, solid, cloth_, skin; save() writes <id>.bin, <id>_far.bin and the entry for assets/crews/crews.json
CREWS_BODY=old takes the first form of the hero (hero_cast.py), for trying things out; otherwise flesh.py of the character artist.
"""
import os, sys, json, time
import warnings; warnings.filterwarnings('ignore')
import bpy
import numpy as np
from scipy.spatial import cKDTree
from figure import V, length, normals, snap, mesh, decimate, _decimate, hard_normals, orient, cull, compact, occlusion, write_bin, weld, smin, union, both, cut, grow, cone, ellipsoid, rbox, sphere, spline, tube, flipx
from rig import mat, register, S as step_
import crews_cloth as cc
OUT = os.environ.get('CREWS_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'crews'); CACHE = os.environ.get('CAST_CACHE') or '/tmp'; RAYS = int(os.environ.get('RAYS', 20))
OLD = os.environ.get('CREWS_BODY') == 'old'
if OLD:
    import hero_cast as hc, hero_suit as hs, hero_form as hf
    from rig import Figure
    _F = Figure('crews', hc.J, [], arm_div=[(1.62, .150), (1.56, .172), (1.50, .180), (1.42, .190), (1.32, .240), (1.12, .31), (.78, .38), (0, .46)], groin=(.885, .165, .125))
    FORM, BONES, J, HELPERS = hs.FORM, list(_F.bones), dict(_F.J), dict(_F.helpers); PARENTS = list(_F.parent); weights_raw = _F.body_w; WR = V(*hf.W); EL = V(*hf.E); SH = V(*hf.S)
else:
    import flesh as fl, flesh_skin as fs
    FORM, BONES, J, HELPERS, PARENTS = fl.FORM, list(fs.BONES), dict(fs.J), dict(fs.HELPERS), list(fs.PARENTS); weights_raw = fs.weights; WR, EL, SH = fl.W, fl.E, fl.S
B = {n: i for i, n in enumerate(BONES)}; other = lambda n: n[:-1]+'R' if n[-1] == 'L' else n[:-1]+'L' if n[-1] == 'R' else n
SWAP = [B.get(other(n), i) for i, n in enumerate(BONES)]; unit = cc.unit
def kept(name, make):      # worked out once, kept while the words that made it stay the same
    import hashlib; p = f'{CACHE}/crews_{hashlib.md5((name+("old" if OLD else fs.TAG)).encode()).hexdigest()[:14]}.npz'
    if os.path.exists(p) and not os.environ.get('CREWS_NEW'): z = np.load(p); return [z[f'a{i}'] for i in range(len(z.files))]
    r = make(); np.savez(p+f'.{os.getpid()}.npz', **{f'a{i}': x for i, x in enumerate(r)}); os.replace(p+f'.{os.getpid()}.npz', p); return r
CUT = 5      # raise it when crews_cloth.py or the way a garment is held changes: everything is hung again
EXACT = FORM; GB = (V(-.72, -.04, -.32), V(.72, 1.98, .32))      # the form looked up on a grid of 9 mm: cloth asks for it millions of times
def _grid(): q = cc.Solid([EXACT], GB, .009); return [q.g]
_g = cc.Solid.__new__(cc.Solid); _g.lo, _g.step, _g.g = GB[0], .009, kept('body grid', _grid)[0]
def FORM(p): p = np.asarray(p, float); q = np.clip(p, GB[0], GB[1]); return _g(q.reshape(-1, 3)).reshape(p.shape[:-1])+length(p-q)
def onto(p, f=None, it=5):
    f = f or FORM
    for _ in range(it): p = p-normals(f, p, .004)*f(p)[:, None]*.85
    return p
def weights_for(p): return weights_raw(onto(np.asarray(p, float)))
def one(**w): return lambda p: row(len(p), w)
def row(n, w): W = np.zeros((n, len(BONES))); [W.__setitem__((slice(None), B[k]), x) for k, x in w.items()]; return W
def skirt_for(top=1.02, low=.60, share=.72):
    def f(p): y = p[:, 1]; k = step_(top-y, 0, top-low)*share; s = step_(p[:, 0], -.10, .10); W = weights_for(np.where((y < top)[:, None], np.stack([p[:, 0]*.55, np.full(len(p), top), p[:, 2]*.8], 1), p)); H = row(len(p), dict(hips=1.)); m = step_(top-y, -.03, .06)[:, None]; W = W*(1-m)+H*m; W = W*(1-k)[:, None]; W[:, B['legL']] += k*s; W[:, B['legR']] += k*(1-s); return W
    return f

class Crew:
    def __init__(C, id, palette, props=()):
        C.id, C.palette, C.buf, C.t0, C.names = id, palette, [], time.time(), {q['name']: i for i, q in enumerate(palette)}; C.bones, C.parents, C.J, C.props = list(BONES), list(PARENTS), dict(J), [p[0] for p in props]
        for n, par, at in props: C.bones.append(n); C.parents.append(par); C.J[n] = V(*at)
        C.soft = set(); C.layers = []      # distance fields already worn, inside to outside
    def m(C, k): return C.names[k] if isinstance(k, str) else k
    def put(C, name, v, t, n, k, w, mirror=False, ao=True, far=True):
        if np.isnan(v).any(): raise SystemExit(f'{C.id}.{name}: broken points')
        W = w(v) if callable(w) else row(len(v), {w: 1.} if isinstance(w, str) else w)
        if W.shape[1] < len(C.bones): W = np.pad(W, ((0, 0), (0, len(C.bones)-W.shape[1])))
        C.buf.append([v, t, n, C.m(k), W, ao, name, far])
        if mirror: q = V(-1, 1, 1); s = SWAP+list(range(len(SWAP), len(C.bones))); X = np.zeros_like(W); X[:, s] = W; C.buf.append([v*q, t[:, ::-1], n*q, C.m(k), X, ao, name, far])
    def solid(C, name, f, k, box, step=.006, tris=600, w='chest', mirror=False, hard=True, hide=(), key=''):
        def make():
            v, t = mesh(f, box[0], box[1], step)
            if not len(t): raise SystemExit(f'{C.id}.{name}: empty')
            v = snap(f, v, 1)
            if hide: q = cull(v, t, hide, .004); t, v = compact(t[q], v)
            v, t = decimate(v, t, tris); v = snap(f, v, 2); n = normals(f, v); t = orient(v, t, n); return hard_normals(f, v, t) if hard else (v, t, n)
        v, t, n = kept(f'{name}|{key}|{np.round(np.array(box), 4).tolist()}|{step}|{tris}|{hard}', make) if key else make(); C.put(name, v, t, n, k, w, mirror)
    def cloth(C, name, f, k, box, keep, h=.0125, tris=2500, w=weights_for, under=None, wide=0., hemmed=.010, key='', relax=1, hides=False, **q):
        """f: the cut, keep: < 0 where there is cloth. under: list of distance fields it lies on. The rest goes to crews_cloth.drape."""
        def make():
            t0 = time.process_time(); v, t, e = cc.net(f, box, h, keep); v, t, _ = cc.big(v, t); t1 = time.process_time(); S = cc.Solid(under or [FORM], (V(*box[0])-.06, V(*box[1])+.06), .014); t2 = time.process_time(); x = cc.drape(v, t, S, **q); x = cc.smooth(x, t, relax, .35); x, _ = S.push(x, q.get('gap', .006)*.8)
            x = cc.even(x, t, 24); a, b, n = cc.finish(x, t, tris); a = cc.even(a, b); a, b, n = cc.hem(a, b, n, hemmed) if hemmed else (a, b, n); print(f'   {C.id}.{name}: cloth of {len(v)} points -> {len(b)} triangles, cut {t1-t0:.0f} s, body {t2-t1:.0f} s, hang and finish {time.process_time()-t2:.0f} s', flush=True); return a, b, n
        if hides: C.tuck(keep)
        v, t, n = kept(f'{name}|{CUT}|{key}|{h}|{tris}|{hemmed}|{relax}', make) if key else make(); C.put(name, v, t, n, k, w); C.soft.add(name); return v, t, n
    def tuck(C, keep):
        """What lies under the next garment: gone where it is well covered, drawn close to the body near the edge of it."""
        for q in C.buf:
            if q[6] not in C.soft: continue
            v, t = q[0], q[1]; c = keep(v); d = FORM(v); g = normals(FORM, v, .006); near = (c < .012) & (d > .005); v = np.where(near[:, None], v-g*(d-.005)[:, None]*step_(-c, -.012, .02)[:, None], v); t = t[~(c < -.055)[t].all(1)]
            if len(t): t, v, n, W = compact(t, v, q[2], q[4]); q[0], q[1], q[2], q[4] = v, t, n, W
            else: q[1] = t
    def line(C, on, pts, width, k, lift=.0012, step=.02, mirror=False, name='line', high=0.):
        """A flat band laid over finished pieces along points: straps, seams, tapes. high > 0 gives it edges."""
        from mathutils.bvhtree import BVHTree
        from mathutils import Vector
        L = [q for q in C.buf if any(q[6].startswith(o) for o in on)]; b = np.cumsum([0]+[len(q[0]) for q in L]); P, N, T, W = np.concatenate([q[0] for q in L]), np.concatenate([q[2] for q in L]), np.concatenate([q[1]+o for q, o in zip(L, b)]), np.concatenate([q[4] for q in L]); tree = BVHTree.FromPolygons(P.tolist(), T.tolist())
        pts = np.asarray(pts, float); d = np.concatenate([[0], np.cumsum(length(np.diff(pts, axis=0)))]); m = max(2, int(d[-1]/step)+1); q = np.stack([np.interp(np.linspace(0, d[-1], m), d, pts[:, i]) for i in range(3)], 1); X, M, G = [], [], []
        for p in q:
            at = None
            if abs(p[2]) > .29: at, nn, i, _ = tree.ray_cast(Vector(p), Vector((0, 0, -np.sign(p[2]))))      # given from in front or behind: straight onto the cloth, so that a zip stays straight
            if at is None or at[2]*p[2] < 0 and abs(p[2]) > .29: at, nn, i, _ = tree.find_nearest(Vector((p[0], p[1], .09*np.sign(p[2]))) if abs(p[2]) > .29 else Vector(p))
            a = N[T[i]].sum(0); a = a/max(np.linalg.norm(a), 1e-9); X.append(np.array(at)); M.append(a); G.append(W[T[i][0]])
        X, M, G = np.array(X), np.array(M), np.array(G)
        for _ in range(2): X[1:-1] = X[1:-1]*.5+(X[:-2]+X[2:])*.25; M[1:-1] = M[1:-1]*.5+(M[:-2]+M[2:])*.25
        M = unit(M); D = unit(np.gradient(X, axis=0)); R = unit(np.cross(M, D))*width/2; e = lift+high; rows = [X-R*1.0+M*lift*.2, X-R*.92+M*e, X+R*.92+M*e, X+R*1.0+M*lift*.2] if high else [X-R+M*lift, X+R+M*lift]; r = len(rows); v = np.stack(rows, 1).reshape(-1, 3); i = np.arange(m-1)[:, None]*r+np.arange(r-1)[None]; i = i.reshape(-1); t = np.concatenate([np.stack([i, i+1, i+r+1], 1), np.stack([i, i+r+1, i+r], 1)])
        n = np.repeat(M, r, 0).reshape(m, r, 3)
        if high: n[:, 0] = unit(M*.3-R/width*2); n[:, 3] = unit(M*.3+R/width*2)
        n = n.reshape(-1, 3); G = np.repeat(G, r, 0); C.put(name, v, orient(v, t, n), n, k, lambda _: G, mirror, ao=False, far=width > .03)
    def countenance(C, sh, build, face, style, seed, less=()):
        """The head of a real person instead of the plain one: skin, eyes, brows, hair, already in the shape of that person. style 'under': cropped hair that only shows below a cap. Rows like those in C.buf"""
        import flesh_shape as fh, flesh_face as fc
        p = fh.person(build, face, None if style == 'under' else style, 'mid', seed); rest, kind, t = p['rest'], p['kind'], p['t']; body = ~np.isnan(rest[:, 0]); worn = {q[6] for q in C.buf}-set(less)
        if style == 'under': k = np.flatnonzero(body); on = fc.scalp(rest[k], sh, 'buzz'); kind[k[on]] = 'hair'
        for n, c in (('hair', (.030, .022, .018)), ('eye white', (.52, .49, .45)), ('iris', (.075, .045, .022)), ('lash', (.016, .012, .010))):
            if n not in C.names: C.names[n] = len(C.palette); C.palette.append(mat(n, c, .55 if n in ('hair', 'lash') else .18))
        to = dict(skin='skin', hair='hair', white='eye white', iris='iris', pupil='lash', lash='lash', brow='hair'); m = np.array([C.names[to[k]] for k in kind]); r = np.where(body[:, None], rest, V(0, 1.7, 0))
        out = r[:, 1] < (1.56 if 'scarf' in worn else 1.50); out |= np.abs(r[:, 0]) > .145; out |= body & (r[:, 1] > 1.735+.078) & bool(worn & {'cap', 'hood', 'helmet'}); 
        for q in C.buf:      # a cloth over mouth and nose: what lies behind it is gone, so nothing pokes through
            if q[6] not in ('scarf', 'veil') or q[6] in less or not len(q[1]): continue
            u = np.unique(q[1]); s = q[0][u]; b = lambda x: (np.arctan2(x[:, 0], x[:, 2])/np.pi*18+18).astype(int)%36; top = np.full(36, -1.); np.maximum.at(top, b(s-V(0, 0, .01)), s[:, 1]); low = np.minimum(np.minimum(top, np.roll(top, 1)), np.roll(top, -1)); out |= body & (r[:, 1] < low[b(r-V(0, 0, .01))]-.014)
        t = t[~out[t].any(1)]; rows = []
        for name, sel, far in (('head', np.isin(kind, ('skin', 'hair')), True), ('eyes_', ~np.isin(kind, ('skin', 'hair')), False)):
            T = t[sel[t[:, 0]]]; u, i = np.unique(T, return_inverse=True); T = i.reshape(-1, 3); v, n = p['v'][u], p['n'][u]; W = p['w'][u]; rows.append([v, orient(v, T, n), n, m[u], np.pad(W, ((0, 0), (0, len(C.bones)-W.shape[1]))), True, name, far])
        return rows
    def save(C, id=None, build='man', change=None, finishes=(), far=1900, face=None, less=(), **meta):
        """build: a name from flesh_shape.KINDS, the clothes go over to that body. change: palette entries of this copy. finishes: [{name: colour}] more colourings of the same mesh."""
        id = id or C.id; import flesh_shape as fh; sh = fh.shape(build, face[0] if face else None); L = [q for q in C.buf if len(q[1]) and q[6] not in less]
        if face: extra = C.countenance(sh, build, *face, seed=len(id), less=less); assert len(C.palette) <= 16, f'{id}: {len(C.palette)} colours'; L = [q for q in L if q[6] != 'head' and (q[6] != 'hair' or face[1] == 'under')]
        else: extra = []
        pal = [{**p, 'color': list(change[p['name']])} if change and p['name'] in change else p for p in C.palette]; looks = [{p['name']: list(f[p['name']]) for p in C.palette if p['name'] in f} for f in finishes]
        P = np.concatenate([q[0] for q in L]); P = P if build == 'man' and not face else sh.to(P, w=np.concatenate([q[4] for q in L])[:, :len(BONES)]); L = L+extra; P = np.concatenate([P, *[q[0] for q in extra]]); N, O = np.concatenate([q[2] for q in L]), None; M = np.concatenate([np.full(len(q[0]), q[3]) for q in L]); W = np.concatenate([q[4] for q in L]); cuts = np.cumsum([0]+[len(q[0]) for q in L]); b = cuts; T = np.concatenate([q[1]+o for q, o in zip(L, b)]); g = np.array([[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]], float); O = occlusion(P, N, np.concatenate([P, g]), np.concatenate([T, np.array([[0, 2, 1], [0, 3, 2]])+len(P)]), RAYS); O = np.clip(O*1.06, 0, 1)
        os.makedirs(OUT, exist_ok=True); write_bin(f'{OUT}/{id}.bin', P, N, O, M, W, T); F = []; use = [[P[i:j], *q[1:]] for q, i, j in zip(L, cuts, cuts[1:]) if q[7]]; area = [length(np.cross(q[0][q[1][:, 1]]-q[0][q[1][:, 0]], q[0][q[1][:, 2]]-q[0][q[1][:, 0]])).sum() for q in use]; tot = sum(area)
        for q, a in zip(use, area): v, t = weld(q[0], q[1], 1e-4); m = max(20, int(far*a/tot)); v, t = weld(*_decimate(v, t, m), 1e-4) if len(t) > m else (v, t); i = cKDTree(q[0]).query(v)[1]; F.append((v, t, q[2][i], q[3] if np.isscalar(q[3]) else q[3][i], q[4][i]))
        fP, b = np.concatenate([q[0] for q in F]), np.cumsum([0]+[len(q[0]) for q in F]); write_bin(f'{OUT}/{id}_far.bin', fP, np.concatenate([q[2] for q in F]), O[cKDTree(P).query(fP)[1]], np.concatenate([np.full(len(q[0]), q[3]) for q in F]), np.concatenate([q[4] for q in F]), np.concatenate([q[1]+o for q, o in zip(F, b)]))
        r = lambda a: np.round(np.asarray(a, float), 4).tolist(); clean = lambda h: {k: clean(x) if isinstance(x, dict) else r(x) if isinstance(x, (np.ndarray, list, tuple)) else float(x) if isinstance(x, np.floating) else x for k, x in h.items()}; size = lambda f: os.path.getsize(f'{OUT}/{f}')
        J_ = {**C.J, **sh.J}; e = dict(file=id+'.bin', bytes=size(id+'.bin'), far=dict(file=id+'_far.bin', bytes=size(id+'_far.bin')), build=None, triangles=int(len(T)), vertices=int(len(P)), height=round(float(P[:, 1].max()), 3), bones=C.bones, parents=[C.bones.index(p) if p else -1 for p in C.parents], joints=[r(J_[n]) for n in C.bones], props=C.props, helpers=clean(sh.helpers), palette=pal, finishes=looks, **meta); e.pop('build'); register(id, e)
        by = {}
        for q in L: by[q[6]] = by.get(q[6], 0)+len(q[1])
        print(id, build, len(T), 'triangles', len(P), 'points', size(id+'.bin')//1024, 'KB,', f'{time.time()-C.t0:.0f} s', dict(sorted(by.items(), key=lambda q: -q[1])), flush=True)
