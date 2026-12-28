"""Shared skeleton, skin weights, part assembly and export for the cast."""
import os, sys, json, time, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figure import *

OUT = os.environ.get('CAST_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'cast')
CACHE = os.environ.get('CAST_CACHE')          # optional folder: keeps finished parts between runs while sculpting
BASE = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'toeL', 'legR', 'shinR', 'footR', 'toeR']
PARENT = ['', 'root', 'hips', 'spine', 'chest', 'neck', 'chest', 'armL', 'foreL', 'chest', 'armR', 'foreR', 'hips', 'legL', 'shinL', 'footL', 'hips', 'legR', 'shinR', 'footR']
# Helper bones sit last. body.js turns each one half as far as the joint it serves, which keeps volume in deep bends.
HELP = [('hip', 'leg', 'hips'), ('knee', 'shin', 'leg'), ('shoulder', 'arm', 'chest'), ('elbow', 'fore', 'arm')]

def S(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mix(a, b, t): return np.asarray(a, float)*(1-t)+np.asarray(b, float)*t

def skeleton(hips, spine, chest, neck, head, shoulder, elbow, wrist, hip, knee, ankle, toe):
    """Left-side limb joints are given; the right side is mirrored."""
    J = dict(root=V(0, 0, 0), hips=V(*hips), spine=V(*spine), chest=V(*chest), neck=V(*neck), head=V(*head))
    for n, s in (('L', 1), ('R', -1)):
        for k, p in (('arm', shoulder), ('fore', elbow), ('hand', wrist), ('leg', hip), ('shin', knee), ('foot', ankle), ('toe', toe)): J[k+n] = V(p[0]*s, p[1], p[2])
    return J

class Figure:
    def __init__(F, id, J, palette, props=(), helpers=True, arm_div=None, groin=None, meta=None):
        F.id, F.J, F.palette, F.meta = id, dict(J), palette, meta or {}; F.bones, F.parent = list(BASE), list(PARENT); F.props = [p[0] for p in props]
        for n, par, pos in props: F.bones.append(n); F.parent.append(par); F.J[n] = V(*pos)
        F.helpers = {}
        if helpers:
            for h, of, par in HELP:
                for s in 'LR': F.bones.append(h+s); F.parent.append(par if par in ('hips', 'chest') else par+s); F.J[h+s] = F.J[of+s]; F.helpers[h+s] = dict(of=of+s, mix=.5)
        F.B = {n: i for i, n in enumerate(F.bones)}; F.buf, F.solids = [], []; F.arm_div, F.groin = arm_div, groin; F.t0 = time.time()
        sw = {n: n[:-1]+'R' if n.endswith('L') else n[:-1]+'L' if n.endswith('R') else n for n in F.bones}
        import re
        for n in F.bones:
            m = re.match(r'^(.*)([LR])(\d+)$', n)
            if m: sw[n] = m[1]+('R' if m[2] == 'L' else 'L')+m[3]
        F.swap = [F.B.get(sw[n], F.B[n]) for n in F.bones]; F.only = set(filter(None, os.environ.get('CAST_ONLY', '').split(',')))

    # ---- weights
    def one(F, **w): return lambda v: F._row(len(v), w)
    def _row(F, n, w): W = np.zeros((n, len(F.bones))); [W.__setitem__((slice(None), F.B[k]), x) for k, x in w.items()]; return W
    def split(F, W, a, A, H, C, m):
        """Share mass m between A and C as a goes 0..1, passing through helper H at one half."""
        if H in F.B: W[:, F.B[A]] += m*np.clip(1-2*a, 0, 1); W[:, F.B[H]] += m*(1-np.abs(2*a-1)); W[:, F.B[C]] += m*np.clip(2*a-1, 0, 1)
        else: W[:, F.B[A]] += m*(1-a); W[:, F.B[C]] += m*a
    def spine_w(F, v, m, W, stretch=1):
        J, y = F.J, v[:, 1]; a = [S(y, J[k][1]-h*stretch, J[k][1]+h*stretch) for k, h in (('spine', .055), ('chest', .065), ('neck', .035), ('head', .03))]; run = m
        for k, b in zip(('hips', 'spine', 'chest', 'neck'), a): W[:, F.B[k]] += run*(1-b); run = run*b
        W[:, F.B['head']] += run
    def limb_w(F, W, v, m, A, H, C, D, h1, h2, end):
        """Second half of a limb: joint C with half-width h1, then end joint D with half-width h2."""
        J = F.J; d1, d2 = J[C]-J[A], J[D]-J[C]; n = d1/np.linalg.norm(d1)+d2/np.linalg.norm(d2); n /= np.linalg.norm(n); a = S((v-J[C])@n, -h1, h1); e = S((v-J[D])@(d2/np.linalg.norm(d2)), -h2, h2)
        F.split(W, a, A, H, C, m*(1-e)); W[:, F.B[end]] += m*e
    def body_w(F, v, arm_h=.045, leg_h=.075, knee_h=.075, elbow_h=.05, wrist_h=.022, ankle_h=.035):
        """Smooth weights for anything close-fitting."""
        J = F.J; W = np.zeros((len(v), len(F.bones))); y = v[:, 1]; side = np.where(v[:, 0] >= 0, 1., -1.); ax = np.abs(v[:, 0]); dy, dx = np.array(F.arm_div, float).T; o = np.argsort(dy); xd = np.interp(y, dy[o], dx[o]); arm = S(ax-xd, -arm_h, arm_h)
        gy, gx, gs = F.groin; line = gy+np.clip(ax/gx, 0, 1.3)*gs+np.clip(-v[:, 2], 0, .1)*.25; leg = S(line-y, -leg_h, leg_h)*(1-(ax > xd)*(y > gy)*1.); torso = (1-arm)*(1-leg); F.spine_w(v, torso, W)
        for n, s in (('L', 1), ('R', -1)):
            w = v; m = arm*(side == s)*(1-leg); T = np.zeros_like(W); F.limb_w(T, w, np.ones(len(v)), 'arm'+n, 'elbow'+n, 'fore'+n, 'hand'+n, elbow_h, wrist_h, 'hand'+n)
            a_in = np.clip(arm*2-1, 0, 1) if 'shoulder'+n in F.B else arm; hlp = (1-np.abs(2*arm-1)) if 'shoulder'+n in F.B else 0*arm; ms = (side == s)*(1-leg); W += T*(a_in*ms)[:, None]
            if 'shoulder'+n in F.B: W[:, F.B['shoulder'+n]] += hlp*ms; W[:, F.B['chest']] += ms*(np.clip(1-2*arm, 0, 1)-(1-arm))
            lr = S(v[:, 0]*s, -.022, .022); T = np.zeros_like(W); F.limb_w(T, w, np.ones(len(v)), 'leg'+n, 'knee'+n, 'shin'+n, 'foot'+n, knee_h, ankle_h, 'foot'+n); ml = lr*(1-arm*(y > gy))
            if 'hip'+n in F.B: W += T*(np.clip(leg*2-1, 0, 1)*ml)[:, None]; W[:, F.B['hip'+n]] += (1-np.abs(2*leg-1))*ml; W[:, F.B['hips']] += .5*(np.clip(1-2*leg, 0, 1)-(1-leg))*(1-arm)*2*lr
            else: W += T*(leg*ml)[:, None]
        W = np.maximum(W, 0); return W/W.sum(1, keepdims=True)

    # ---- parts
    def add(F, name, f, mat, box, step, tris, w, mirror=False, hard=True, hide=(), under=(), depth=.004, relax=2, ao=True, inset=.28, join=.90, regions=None):
        if isinstance(w, str): w = {w: 1}
        if isinstance(w, dict) and not under: F.solids.append((f, w)); F.solids += [(flipx(f), {F.bones[F.swap[F.B[b]]]: x for b, x in w.items()})] if mirror else []
        path = f'{CACHE}/{F.id}.{name}.npz' if CACHE else None; key = zlib.crc32(repr((mat, np.round(np.array(box, float), 5).tolist(), step, tris, hard, depth, relax, inset, join, len(hide), len(under), regions and regions[1])).encode())
        if path and os.path.exists(path) and name not in F.only and not (F.only & {'all'}) and int(np.load(path)['key']) == key: z = np.load(path); v, t, n = z['v'], z['t'], z['n']
        else:
            t1 = time.time(); v, t = mesh(f, box[0], box[1], step)
            if not len(t): raise SystemExit(f'{F.id}.{name}: empty')
            v = snap(f, v, 1)
            if hide:
                k = cull(v, t, hide, depth); t, v = compact(t[k], v)
            if under:        # drop cloth that sits under a plate and moves with it
                k = np.ones(len(t), bool); Wv = w(v)
                for f_, wp in under: k &= ~((f_(v) < -.0045) & (np.minimum(Wv, F._row(1, wp)).sum(1) > .86))[t].all(1)
                t, v = compact(t[k], v)
            v, t = decimate(v, t, tris, regions); v = snap(f, v, relax); gn = normals(f, v); t = orient(v, t, gn)
            if hard: v, t, n = hard_normals(f, v, t, inset, join)
            else: n = gn
            if path: np.savez(path, v=v, t=t, n=n, key=key)
            print(f'   {F.id}.{name}: {len(v)} v {len(t)} t  {time.time()-t1:.1f}s', flush=True)
        F.put(v, t, n, mat, w, mirror, ao, name)
    def put(F, v, t, n, mat, w, mirror=False, ao=True, name=''):
        if np.isnan(v).any(): raise SystemExit(f'{F.id}.{name}: broken points')
        n = np.nan_to_num(np.asarray(n, float)); bad = length(n) < .5
        if bad.any(): fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); g = np.zeros_like(n); np.add.at(g, t.reshape(-1), np.repeat(fn, 3, 0)); n = n.copy(); n[bad] = g[bad]/np.maximum(length(g[bad])[:, None], 1e-12); n[length(n) < .5] = (0, 1, 0)
        W = w(v) if callable(w) else F._row(len(v), {w: 1} if isinstance(w, str) else w); F.buf.append((v, t, n, mat, W, ao, name))
        if mirror: m = V(-1, 1, 1); WR = np.zeros_like(W); WR[:, F.swap] = W; F.buf.append((v*m, t[:, ::-1], n*m, mat, WR, ao, name))
    def ribbon(F, pts, nrm, w, h, mat, wt, mirror=False, taper=True, name='seam'):
        v, t, n = strip(pts, nrm, w, h, taper); F.put(v, orient(v, t, n), n, mat, wt, mirror, False, name)

    def inlay(F, on, lines, width, mat, wt, lift=.0006, step=.012, mirror=False, name='inlay', taper=False, closed=False):
        """Thin flat lines (stitching, panel seams) laid on finished parts whose names start with one of `on`."""
        import bpy; from mathutils.bvhtree import BVHTree
        from mathutils import Vector
        V_, T_, N_, b = [], [], [], 0
        for q in F.buf:
            if any(q[6].startswith(o) for o in on): V_.append(q[0]); T_.append(q[1]+b); N_.append(q[2]); b += len(q[0])
        V_, T_, N_ = map(np.concatenate, (V_, T_, N_)); tree = BVHTree.FromPolygons(V_.tolist(), T_.tolist())
        for L in lines:
            L = np.asarray(L, float); d = np.concatenate([[0], np.cumsum(length(np.diff(L, axis=0)))]); n = max(2, int(np.ceil(d[-1]/step))+1); s = np.linspace(0, d[-1], n); P = np.stack([np.interp(s, d, L[:, i]) for i in range(3)], 1); Q, M = [], []
            for p in P:
                loc, _, i, dist_ = tree.find_nearest(Vector(p)); 
                if loc is None: continue
                a, b_, c = V_[T_[i]]; u, v, w = barycentric(np.array(loc), a, b_, c); m = N_[T_[i]].T@V(u, v, w); Q.append(np.array(loc)); M.append(m/max(np.linalg.norm(m), 1e-9))
            Q, M = np.array(Q), np.array(M); keep = np.concatenate([[True], length(np.diff(Q, axis=0)) > 1e-4]); Q, M = Q[keep], M[keep]
            if len(Q) < 2: continue
            T = np.gradient(Q, axis=0); T /= np.maximum(length(T)[:, None], 1e-9); S_ = np.cross(M, T); S_ /= np.maximum(length(S_)[:, None], 1e-9); ww = np.full(len(Q), width/2.)
            if taper: ww = ww*np.clip(np.minimum(np.arange(len(Q)), np.arange(len(Q))[::-1])/2+.35, 0, 1)
            v = np.concatenate([Q+M*lift-S_*ww[:, None], Q+M*lift+S_*ww[:, None]]); k = len(Q); i = np.arange(k-1); t = np.concatenate([np.stack([i, i+1, i+k+1], 1), np.stack([i, i+k+1, i+k], 1)]); nn = np.concatenate([M, M]); F.put(v, orient(v, t, nn), nn, mat, wt, mirror, False, name)
    def export(F, rays=48):
        base = 0; P, N, M, W, T, A = [], [], [], [], [], []
        for v, t, n, m, w, ao, name in F.buf: P.append(v); N.append(n); M.append(np.full(len(v), m) if np.ndim(m) == 0 else m); W.append(w); T.append(t+base); A.append(np.full(len(v), ao)); base += len(v)
        P, N, M, W, T, A = map(np.concatenate, (P, N, M, W, T, A)); g = np.array([[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]], float); O = np.ones(len(P)); O[A] = occlusion(P[A], N[A], np.concatenate([P, g]), np.concatenate([T, np.array([[0, 2, 1], [0, 3, 2]])+base]), rays)
        os.makedirs(OUT, exist_ok=True); write_bin(f'{OUT}/{F.id}.bin', P, N, O, M, W, T); r = lambda a: np.round(np.asarray(a, float), 4).tolist()
        entry = dict(file=F.id+'.bin', bytes=os.path.getsize(f'{OUT}/{F.id}.bin'), vertices=int(base), triangles=int(len(T)), height=r(P[:, 1].max()), bones=F.bones, parents=[F.B[p] if p else -1 for p in F.parent], joints=[r(F.J[b]) for b in F.bones], props=F.props, helpers=F.helpers, palette=F.palette, **F.meta); register(F.id, entry)
        by = {}
        for v, t, n, m, w, ao, name in F.buf: by[name] = by.get(name, 0)+len(t)
        print(F.id, 'verts', base, 'tris', len(T), f'{time.time()-F.t0:.0f}s', dict(sorted(by.items(), key=lambda q: -q[1])), flush=True)

def register(id, entry):
    """Add or replace one figure in cast.json. Locked, because several builds may finish together."""
    import fcntl
    pj, lk = f'{OUT}/cast.json', os.open(OUT, os.O_RDONLY)
    try:                                                       # the folder itself is the lock: every tool that writes cast.json takes it
        fcntl.flock(lk, fcntl.LOCK_EX); meta = json.load(open(pj)) if os.path.exists(pj) else {}; meta.setdefault('format', dict(stride=28, layout='pos f32x3, normal i8x3, occlusion u8, material u8x4 (id,0,0,0), bones u8x4, weights u8x4; header 4 x u32: vertices, indices, stride, 0; then vertices, then u32 indices'))
        meta.setdefault('people', {})[id] = entry
        with open(pj+'.tmp', 'w') as f: json.dump(meta, f, indent=1)
        os.replace(pj+'.tmp', pj)
    finally: os.close(lk)
def barycentric(p, a, b, c):
    u, v, w = b-a, c-a, p-a; d00, d01, d11, d20, d21 = u@u, u@v, v@v, w@u, w@v; D = max(d00*d11-d01*d01, 1e-18); y, z = (d11*d20-d01*d21)/D, (d00*d21-d01*d20)/D; return 1-y-z, y, z
def mat(name, color, rough, metal=0., emit=(0, 0, 0), tint=None):
    d = dict(name=name, color=list(color), rough=rough, metal=metal, emit=list(emit))
    if tint: d['tint'] = tint
    return d
