"""Suits on the human body of flesh.py: 48 bones, cloth cut and sewn like cloth, boots with soles, gloves with fingers.

  import suit_flesh as sf;  F = sf.figure('suit_x', palette, props);  sf.garment(F, ...);  sf.gloves(F, ...);  sf.boots(F, ...);  sf.save(F, finishes=...)

Builders for plates, straps, saving and checking stay those of suit_lib.py. Import this file BEFORE suit_lib: it puts the new form where those builders look for the old one,
in this process only. Suits that import suit_lib alone keep the old body.
  BODY(p)     flesh.FORM, both sides, from a 4 mm grid: a hundred times faster, a tenth of a millimetre off. SOFT(p): the same with every hollow and muscle evened out, for loose cloth
"""
import os, sys, time, json, zlib
import bpy
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates, spline_filter, gaussian_filter
import hero_cast as hc, hero_form as hf, hero_suit as hs
import flesh, flesh_skin as bones
from rig import *
from rig import S as step_
from figure import smin, VTX, weld, decimate, compact, orient
from skin_cut import Cloth, Line
T0 = time.time(); say = lambda *q: print(f'{time.time()-T0:6.1f} s ', *q, flush=True); X3 = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); unit = lambda v: np.asarray(v, float)/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
W, E, A, T, H, K, SH, HO, HS = hf.W, hf.E, hf.A, hf.T, hf.H, hf.K, hf.S, hf.HO, flesh.HEAD_SIZE

# ---------------------------------------------------------------- the body as a grid
_LO, _HI, _G = V(-.020, -.036, -.244), V(.716, 1.916, .300), float(os.environ.get('SUIT_GRID', .004))      # a coarser grid only for a quick look at whether everything runs
def _grid():
    c = f'{CACHE}/suitgrid_{bones.TAG}_{_G*1e4:.0f}.npy' if CACHE else None
    if c and os.path.exists(c): return np.load(c)
    b = 8; n = (np.ceil((_HI-_LO)/_G/b)+1).astype(int); C = np.stack(np.meshgrid(*[np.arange(k+1) for k in n], indexing='ij'), -1).reshape(-1, 3); D = np.concatenate([flesh.FORM(_LO+q*b*_G) for q in np.array_split(C, 1+len(C)//40000)]).reshape(n+1)
    A_ = np.empty(n*b, np.float32); w = np.arange(b)[:, None, None]/b; yz = np.stack(np.meshgrid(np.arange(n[1]*b)/b, np.arange(n[2]*b)/b, indexing='ij')).reshape(2, -1); L = np.stack([map_coordinates(q, yz, order=1).reshape(n[1]*b, n[2]*b) for q in D])
    for i in range(n[0]): A_[i*b:i*b+b] = L[i]*(1-w)+L[i+1]*w
    c8 = [D[i:i+n[0], j:j+n[1], k:k+n[2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]; act = np.argwhere((np.min(c8, 0) < .050) & (np.max(c8, 0) > -.045)); o = np.stack(np.meshgrid(*[np.arange(b)]*3, indexing='ij'), -1).reshape(-1, 3)      # exact from 45 mm inside to 50 mm outside, a coarse distance beyond
    for i in range(0, len(act), 120): g = (act[i:i+120, None]*b+o[None]).reshape(-1, 3); A_[g[:, 0], g[:, 1], g[:, 2]] = flesh.FORM(_LO+g*_G)
    if c: np.save(c+f'.{os.getpid()}.npy', A_); os.replace(c+f'.{os.getpid()}.npy', c)
    return A_
_A = _grid(); _F0 = spline_filter(_A, 3, output=np.float32); _F1 = spline_filter(gaussian_filter(_A, .018/_G), 3, output=np.float32); _N = np.array(_A.shape)-1; del _A; say('the body as a grid', _F0.shape)
def _look(F_, p): p = np.asarray(p, float); u = (X3(p).reshape(-1, 3)-_LO)/_G; c = np.clip(u, 0, _N); return (map_coordinates(F_, c.T, order=3, prefilter=False, mode='nearest')+length(u-c)*_G).reshape(p.shape[:-1])
BODY, SOFT = (lambda p: _look(_F0, p)), (lambda p: _look(_F1, p))
def dress(shell):                                              # from here on trunk plates, straps and points of suit_lib and hero_suit lie on `shell`; limbs on the bare arm or leg unless a base is given
    hs.FORM = shell; hs.ARM, hs.LEG, hs.FOOT = flesh.ARM, flesh.LEG, flesh.FOOT; hs.BT = hs.sm(hs.LEG, hs.FOOT, .02); hs.BARE = lambda p: flesh.NOARMS(p)-.004
dress(BODY)
import suit_lib as sl                                          # reads the form when it is imported
sl.LIMIT.update(bones=60, bytes=1_100_000)

# ---------------------------------------------------------------- places on the body
UA, FA, TH, SN = hf.UA, hf.FA, hf.TH, hf.SN; BONE = {'UA': (UA, .11), 'FA': (FA, .09), 'TH': (TH, .15), 'SN': (SN, .12)}; FR = {n: hs.Frame(B.a, B.b, (0, 0, 1), 1.) for n, (B, _) in BONE.items()}
def stick(p, f, it=12):                                        # pull points onto a surface
    p = np.array(p, float)
    for _ in range(it): p = p-normals(f, p, .002)*np.clip(f(p), -.02, .02)[:, None]*.9
    return p
def out_from(o, d, far):                                       # from inside the body outward along d to the skin: an arm beside the trunk is never met
    r = np.arange(.012, far, .003); f = BODY(o+d*r[:, None]); i = np.where(f > 0)[0]; i = i[0] if len(i) else len(r)-1; a, b = r[max(i-1, 0)], r[i]
    for _ in range(12): m = (a+b)/2; a, b = (m, b) if BODY((o+d*m)[None])[0] < 0 else (a, m)
    return o+d*a
def Tr(deg, y): a = np.radians(deg); return out_from(V(0, y, -.018), V(np.sin(a), 0, np.cos(a)), .235)      # trunk: degrees from the front, height
def Li(b, deg, t): B, far = BONE[b]; F = FR[b]; return out_from(F.a+F.z*t*F.L, F.dir(np.array([-np.radians(deg)]))[0], far)      # limb: 0 front, 90 outside, 180 behind, -90 inside; t along the bone
def Ne(deg, y): a = np.radians(deg); return out_from(V(0, y, -.034), V(np.sin(a), 0, np.cos(a)), .13)      # neck
def path(pts, f, n=10, calm=3, lift=0., over=None):            # a smooth line over the surface f through places; calm: how often it is evened out; over: the same surface with its folds, on which the line comes to lie without being pushed aside by them
    P = stick(spline(np.array(pts), n, False), f); P[:, 0] = np.maximum(P[:, 0], 0); u = np.concatenate([[0], np.cumsum(length(np.diff(P, axis=0)))]); s = np.linspace(0, u[-1], max(8, int(u[-1]/.004))); P = np.stack([np.interp(s, u, P[:, i]) for i in range(3)], 1)
    for _ in range(calm): P[1:-1] = (P[:-2]+2*P[1:-1]+P[2:])/4; P = stick(P, f, it=3)
    N = normals(f, P, .003)
    for _ in range(5 if over else 0): P = P-N*np.clip(over(P), -.01, .01)[:, None]*.9
    return P+N*lift, N

# ---------------------------------------------------------------- folds: where cloth is pushed together it stands up in soft, uneven ridges that run together on the inner side
def ridges(u, seed, sharp=1.6): u = u+.16*np.sin(u*2.1+seed*3.7)+.10*np.sin(u*5.3+seed); return (.5+.5*np.cos(2*np.pi*u))**sharp
def bump(x, w): return np.exp(-(x/w)**2)
def limb_folds(b, t0, inner, tall, wide, n, amp, seed, lean=.35, reach=.15):
    """Folds round a limb near t0 (0..1 along bone b), strongest at the angle `inner` (as in Li), `tall` metres to each side, n of them; they fan out from the inner side."""
    F = FR[b]
    def h(p):
        q = p-F.a; y = q@F.z-t0*F.L; r = length(q-F.z*(q@F.z)[..., None]); a = -np.degrees(np.arctan2(q@F.y, q@F.x))-inner; a = (a+180) % 360-180; k = np.clip(np.abs(a)/wide, 0, 2); spread = 1+.55*k
        u = n*y/(tall*2*spread)+lean*np.sin(np.radians(a)*1.5)+.12*np.sin(np.radians(a)*4+seed); return amp*ridges(u, seed)*bump(y, tall*spread*.62)*bump(a, wide)*np.clip((reach-r)/.03, 0, 1)
    return h
def fan_folds(c, axis, start, to, a0, a1, n, amp, seed):
    """Folds that run out from the place c like the ribs of a fan: from radius start to radius to, between the angles a0 and a1 around `axis` (0 = straight down)."""
    c, z = V(*c), unit(V(*axis)); x = unit(V(0, -1, 0)-z*(V(0, -1, 0)@z)); y = np.cross(z, x)
    def h(p):
        q = p-c; X, Y = q@x, q@y; r = np.hypot(X, Y); m, w = (a0+a1)/2, (a1-a0)/2; d = (np.degrees(np.arctan2(Y, X))-m+180) % 360-180; u = n*(d/(2*w))+.25*np.sin(r*38+seed); s = np.clip((r-start*.4)/(start*.8), 0, 1); e = np.clip((to-r)/(to*.55), 0, 1); return amp*ridges(u, seed, 2.0)*bump(d, w*.75)*s*s*e*e*np.clip((.10-np.abs(q@z))/.03, 0, 1)
    return h
_FOLD = [(1, lambda p: bump(length(p-E), .085)), (3, lambda p: bump(length(p-K), .110)), (5, lambda p: bump(length(p-(SH+V(0, -.06, 0))), .100)), (7, lambda p: bump(length(p-(H+V(0, -.01, .03))), .110)), (9, lambda p: bump(p[:, 1]-1.10, .085))]
def folding(p):                                                # which joint folds the cloth here and how much; 0 where two joints meet, so that no triangle mixes them
    G = np.stack([g(p) for _, g in _FOLD], 1); o = np.argsort(-G, 1); a, b = (np.take_along_axis(G, o[:, k:k+1], 1)[:, 0] for k in (0, 1)); k = np.clip((a-b*1.05-.08)/.80, 0, 1); return np.where(k > 0, np.array([q[0] for q in _FOLD])[o[:, 0]], 0), k

# ---------------------------------------------------------------- figure and cloth
plain = lambda q: {k: plain(x) for k, x in q.items()} if isinstance(q, dict) else np.round(np.asarray(q, float), 5).tolist() if isinstance(q, (np.ndarray, np.floating, tuple, list)) else q      # for json
def figure(id, pal, props=()):
    """The 48 bones of the body in their order, then the suit's own: props = [(name, parent, (x, y, z))], parents first, at most 16. F.body_w gives the weights of the skin for anything up to 6 cm off it."""
    F = sl.figure(id, pal, props); F.bones, F.parent, F.J, F.helpers = list(bones.BONES), list(bones.PARENTS), {k: V(*v) for k, v in bones.J.items()}, plain(bones.HELPERS)
    for n, par, pos in props: F.bones.append(n); F.parent.append(par); F.J[n] = V(*pos)
    F.B = {n: i for i, n in enumerate(F.bones)}; other = lambda n: n[:-1]+'R' if n[-1] == 'L' else n[:-1]+'L' if n[-1] == 'R' else n; F.swap = [F.B.get(other(n), i) for i, n in enumerate(F.bones)]; F.extra = []
    def wide(v, **k): M = np.zeros((len(v), len(F.bones))); w = bones.weights(v); M[:, :w.shape[1]] = w; return M
    F.body_w = wide; return F
def largest(v, t):                                             # the biggest connected piece of a mesh
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    c = connected_components(coo_matrix((np.ones(3*len(t)), (t.ravel(), np.roll(t, 1, 1).ravel())), (len(v),)*2))[1]; k = np.bincount(c[t[:, 0]]).argmax(); t, v = compact(t[c[t[:, 0]] == k], v); return v, t
def refine(v, t, P, h, near, on, rounds=8):                    # halve the edges longer than h that lie nearer than `near` to the points P: a seam needs small triangles where it bends
    tree = cKDTree(P)
    for _ in range(rounds):
        e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); k, i = np.unique(e[:, 0]*len(v)+e[:, 1], return_inverse=True); E_ = np.stack([k//len(v), k % len(v)], 1); TE = i.reshape(3, -1).T; L = length(v[E_[:, 0]]-v[E_[:, 1]]); L = np.where((L > h) & (tree.query(v[E_].mean(1))[0] < near+L*.35), L, 0)
        best = TE[np.arange(len(t)), L[TE].argmax(1)]; want = np.bincount(TE.ravel(), minlength=len(E_)); got = np.bincount(best, minlength=len(E_)); pick = np.where((L > 0) & (want == got))[0]
        if not len(pick): break
        new = np.full(len(E_), -1); new[pick] = len(v)+np.arange(len(pick)); v = np.concatenate([v, on(v[E_[pick]].mean(1))]); N = new[TE]; out = [t[(N < 0).all(1)]]
        for r in range(3): q = np.where(N[:, r] >= 0)[0]; a, b, c, m = t[q, r], t[q, (r+1) % 3], t[q, (r+2) % 3], N[q, r]; out += [np.stack([a, m, c], 1), np.stack([m, b, c], 1)]
        t = np.concatenate(out)
    return v, t
def turned(p, n, prof, k=20, cap=True):
    """A turned part standing at p along n: prof = [(radius, height), ...] from the middle outward and down. Round and smooth, with a crisp edge at every step of the profile."""
    n = unit(n); x = unit(np.cross(n, V(.31, .92, .22))); y = np.cross(n, x); a = np.arange(k)*2*np.pi/k; o = np.cos(a)[:, None]*x+np.sin(a)[:, None]*y; j = np.roll(np.arange(k), -1); i = np.arange(k); v, t, N = [], [], []
    if cap: r, h = prof[0]; v.append(p+n*h+o*r); N.append(np.tile(n, (k, 1))); t.append(np.stack([np.zeros(k-2, int), i[1:-1], i[2:]], 1))
    for (r0, h0), (r1, h1) in zip(prof[:-1], prof[1:]): c = sum(map(len, v)); m = unit(o*(h0-h1)+n*(r1-r0)); v += [p+n*h0+o*r0, p+n*h1+o*r1]; N += [m, m]; t += [np.stack([i, j, j+k], 1)+c, np.stack([i, j+k, i+k], 1)+c]
    v, t, N = np.concatenate(v), np.concatenate(t), np.concatenate(N); return v, orient(v, t, N), N
def rings(R, inside=None):
    """hero_cast.rings with the normals looking away from the line `inside` (a point per place, or the middle of each ring)."""
    v, t, n = hc.rings(R); k = len(R[0]); c = np.concatenate([np.concatenate([np.tile(np.mean(np.concatenate([a, b]), 0), (2*k, 1))]) for a, b in zip(R[:-1], R[1:])]) if inside is None else inside(v); s = np.sign(sum((n[i*2*k:i*2*k+2*k]*(v-c)[i*2*k:i*2*k+2*k]).sum() for i in range(len(R)-1))) or 1; n = n*s; return v, orient(v, t, n), n
def garment(F, name, f, box, step, tris, borders, seams, colour, mirror=True, puff=.36, sink=.0008, w=None, bend=True, middle=True, fine=.023, open_=None):
    """Cloth in one piece, left half, cut into panels. f: its surface. borders: [(name, g, ok)] colour borders where g changes its sign. seams: [(name, P, N)] from path().
    colour(points in the middle of the triangles, panel of each, near) -> palette number of each triangle. At a seam both panels are drawn down into it: that is what makes it read as sewn."""
    rng = np.random.default_rng(1); q = rng.uniform(box[0], box[1], (24000, 3)); key = zlib.crc32(np.round(f(q), 5).astype(np.float32).tobytes()+repr((step, tris)).encode()); c = f'{CACHE}/{F.id}.{name}.cloth.npz' if CACHE else None
    if c and os.path.exists(c) and int(np.load(c)['key']) == key: z = np.load(c); v, t = z['v'], z['t']
    else:
        v, t = mesh(f, box[0], box[1], step); say(name, 'sculpted', len(t)); v, t = weld(v, t); v, t = largest(v, t); v = snap(f, v, 1); v, t = decimate(v, t, tris)
        if middle: e, k = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0, return_counts=True); e = np.unique(e[k == 1]); v[e[v[e, 0] < .02], 0] = 0      # the open edge of the half stays on the middle
        if c: np.savez(c, v=v, t=t, key=key)
    def on(p):
        q = snap(f, p, 2, .003)
        if middle: q[np.abs(p[:, 0]) < 2e-4, 0] = 0
        return q
    v, t = weld(v, t); v = on(v)
    if open_ is not None: t, v = compact(t[~open_(v)[t].all(1)], v)      # sleeves, collar and legs are open at their ends
    if seams and fine: v, t = refine(v, t, np.concatenate([P for _, P, _ in seams]), fine, .003, on)
    C = Cloth(v, t, on); n0 = len(t)
    for n, g, ok in borders: C.cut(g, ok, name=n)
    for n, P, N in seams: C.seam(n, P, N, .008, .030)
    lab = C.panels(); mid = C.v[C.t].mean(1); near = cKDTree(mid); m = np.asarray(colour(mid, lab, lambda p: lab[near.query(p)[1]])); say(name, 'cut', n0, '->', len(C.t), 'triangles,', lab.max()+1, 'panels', np.sort(np.bincount(lab))[::-1][:14].tolist())
    for n in [q[0] for q in list(borders)+list(seams)]:
        if not C.marks.get(n): say('   no edges for', n)
    v = C.v; N = normals(f, v, .0014)
    if middle: N[v[:, 0] == 0, 0] = 0
    N = unit(N); fn = np.cross(v[C.t[:, 1]]-v[C.t[:, 0]], v[C.t[:, 2]]-v[C.t[:, 0]]); T_ = C.t.copy(); bad = (fn*N[C.t].sum(1)).sum(1) < 0; T_[bad] = T_[bad][:, ::-1]
    ends = [np.linspace(v[a], v[b], 6) for s in C.marks.values() for a, b in s]; d = cKDTree(np.concatenate(ends)).query(v)[0] if ends else np.full(len(v), .03)
    k = T_.reshape(-1).astype(np.int64)*(lab.max()+1)+np.repeat(lab, 3); u, inv = np.unique(k, return_inverse=True); P, L = u//(lab.max()+1), u % (lab.max()+1); inv = inv.reshape(-1, 3)      # every panel has edge points of its own
    seam = np.bincount(P, minlength=len(v))[P] > 1; D = np.zeros((len(u), 3)); np.add.at(D, inv.reshape(-1), np.repeat(mid, 3, 0)); D = v[P]-D/np.bincount(inv.reshape(-1))[:, None]; n = N[P]; D -= n*(D*n).sum(1)[:, None]; n = np.where(seam[:, None], unit(n+unit(D)*puff), n)
    if middle: n[v[P][:, 0] == 0, 0] = 0; n = unit(n)
    x = v[P]-N[P]*(seam*sink)[:, None]; WW = (w or F.body_w)(v)[P]; j, much = folding(x) if bend else (np.zeros(len(x), int), np.zeros(len(x))); B = np.stack([np.clip(255-np.round(d[P]*1e4), 0, 255), j, np.round(much*255)], 1).astype(int)
    for a in np.unique(m):
        t, i = compact(inv[m == a], np.arange(len(u))); F.put(x[i], t, n[i], int(a), lambda p, i=i: WW[i], mirror, True, name); F.extra.append((x[i], B[i]))
        if mirror: b = B[i].copy(); r = (b[:, 1] > 0) & (b[:, 1] < 9); b[r, 1] += 1; F.extra.append((x[i]*V(-1, 1, 1), b))
    return C

# ---------------------------------------------------------------- gloves and boots
def gloves(F, m, band=None, pad=None, tris=1750, step=.0022, pads=330):
    """Thin cloth to the fingertips with a seam along the back of every finger, a firm band round the wrist, a soft guard over the knuckles."""
    z = FR['FA'].z; s = lambda p: (p-W)@z; core = lambda p: np.minimum(flesh.HAND(p)-.0013, np.maximum(BODY(p)-.0040, np.abs(s(p)+.022)-.017)); f = lambda p: np.maximum(core(p), -s(p)-.039); Ls = []
    for i, (P, rad) in enumerate(list(bones.FINGERS)+[bones.THUMB]):
        P, rad = np.asarray(P, float), np.ravel(rad); T_ = unit(np.gradient(P, axis=0)); up = V(.75, .66, 0) if i == 4 else V(0, 1, 0); D = unit(up-T_*(T_@up)[:, None]); q = P+D*rad[:len(P), None]; q[-1] = P[-1]+D[-1]*rad[-1]*.9
        if i < 4: q = np.concatenate([[V(P[0, 0]*.80, .016, .034), V(P[0, 0]*.92, .018, .062)], q])
        Ls.append((f'finger{i}', *path(bones.h_(q*flesh.HAND_SIZE), f)))
    edge = lambda p: s(p)+.0052; garment(F, 'glove', f, (W-V(.11, .20, .11), W+V(.18, .07, .14)), step, tris, [('wrist', edge, lambda p: np.abs(edge(p)) < .012)] if band is not None else [], Ls, lambda c, l, near: np.where((s(c) < -.0052) & (band is not None), m if band is None else band, m), bend=False, middle=False)
    if pad is not None:
        k = [bones.h_(np.asarray(P[0])*V(1, 1, .97)*flesh.HAND_SIZE) for P, _ in bones.FINGERS]; g = lambda p: np.min([length((p-c)@flesh.HM/V(.0125, .030, .0165))-1 for c in k], 0)*.0125; o = lambda p: -((p-W)@flesh.HY)-.002; F.add('knuckles', both(both(lambda p: flesh.HAND(p)-.0040, g, .003), o, .002), pad, (W-V(.10, .15, .10), W+V(.16, .05, .13)), .0022, pads, F.body_w, mirror=True, hard=False)
def boot():                                                    # over the bare foot: a round toe box and a firm heel, no room for toes to show
    a, t = A, T; f = union(cone(a+V(0, .080, .002), a+V(.001, -.030, -.012), .0420, .0395), ellipsoid(a+V(-.001, -.050, -.034), (.0345, .040, .0380)), cone(a+V(.003, -.026, .022), t+V(-.004, .010, -.030), .0355, .0315), ellipsoid(t+V(.001, .001, .005), (.0465, .0300, .0600)), k=.030); return lambda p: np.maximum(f(p), .004-p[..., 1])
BOOT = boot()
def boots(F, up, rand, tongue, sole, mid, lace, top=.158, tris=1050, cord=7, **tread):
    """A mid boot: upper with rubber rand, tongue, laces and pull tab; under it a light midsole and an outsole with lugs, hollow under the arch, heel a little higher."""
    U = lambda p: BOOT(p)-.0036; rim = lambda p: p[..., 1]-(top+.10*np.abs(p[..., 2]+.022)); roll = lambda p: U(p)-.0032*bump(rim(p)+.010, .008); f = lambda p: np.maximum(np.maximum(roll(p), rim(p)), .012-p[..., 1]); z = lambda p: p[..., 2]
    line = lambda p: p[..., 1]-(.0350+.021*step_(z(p), .118, .185)+.018*step_(-z(p), .050, .100)); cx = lambda p: np.interp(z(p), [-.03, .02, .14], [.130, .1335, .146]); wide = lambda p: np.interp(z(p), [0, .03, .100], [.024, .0215, .0165]); x_ = lambda p: np.abs(p[..., 0]-cx(p))-wide(p)
    ton = lambda p: np.maximum(x_(p), z(p)-.112); front = lambda p: (z(p) > .000) & (p[..., 1] > .045); tab = lambda p: np.maximum(np.abs(p[..., 0]-.130)-.0105, .085-p[..., 1]); ok = lambda g, e=.010: (lambda p: np.abs(g(p)) < e)
    colour = lambda c, l, near: np.where(line(c) < 0, rand, np.where((ton(c) < 0) & front(c), tongue, np.where((tab(c) < 0) & (z(c) < -.03), tongue, up)))
    garment(F, 'boot', f, (V(.02, -.01, -.16), V(.27, top+.03, .26)), .0036, tris, [('rand', line, ok(line)), ('tongue', ton, lambda p: ok(ton)(p) & front(p)), ('tab', tab, lambda p: ok(tab)(p) & (z(p) < -.03))], [], colour, bend=False, middle=False)
    for i, (z0, y0) in enumerate(((.098, .06), (.076, .08), (.054, .095), (.034, .11), (.018, .13)) if lace is not None else ()):      # laces, from eyelet to eyelet
        for s in ((1, -1) if i else (1,)):
            c0 = float(cx(V(0, 0, z0))); k = np.linspace(-1, 1, cord); P = np.stack([c0+k*(.0245 if z0 < .04 else .0215), np.full(cord, y0), z0-.0065*s*k*(i > 0)], 1); up_ = unit(V(0, 1, .55)); P = P+up_*.09
            for _ in range(60): P = P-up_*np.maximum(roll(P), 1e-5)[:, None]*.8
            N = normals(roll, P, .004); F.ribbon(P+N*(.0010+.0008*(s < 0)), N, np.full(len(P), .0046), .0020, lace, F.body_w, True, False, 'lace')
    soles(F, sole, mid, **tread)
def soles(F, sole, mid, n=38, bars=12):
    """Midsole and tread from the outline of the boot: even edges, a raised arch, cross bars underneath."""
    from skimage import measure
    from human import bevel_box
    gx, gz = np.arange(.05, .26, .0015), np.arange(-.17, .25, .0015); X, Z = np.meshgrid(gx, gz, indexing='ij'); c = max(measure.find_contours(BOOT(np.stack([X, np.full(X.shape, .020), Z], -1)), .0030), key=len); q = np.stack([np.interp(c[:, 0], np.arange(len(gx)), gx), np.interp(c[:, 1], np.arange(len(gz)), gz)], 1); u = np.concatenate([[0], np.cumsum(length(np.diff(q, axis=0)))]); s = np.arange(n)/n*u[-1]; q = np.stack([np.interp(s, u, q[:, i]) for i in (0, 1)], 1)
    T_ = np.roll(q, -1, 0)-np.roll(q, 1, 0); m = unit(np.stack([T_[:, 1], -T_[:, 0]], 1)); m *= np.sign((m*(q-q.mean(0))).sum()); z = q[:, 1]; arch = lambda z: .0060*bump(z-.020, .032); top = .0240+.0085*step_(-z, .010, .040)+.0065*step_(z, .15, .20); ring = lambda off, y: np.stack([q[:, 0]+m[:, 0]*off, np.broadcast_to(y, n), z+m[:, 1]*off], 1)
    F.put(*rings([ring(-.0010, top+.0004), ring(.0044, top), ring(.0056, top-.0022), ring(.0050, .0100+arch(z))]), mid, F.body_w, True, name='midsole'); F.put(*rings([ring(.0052, .0104+arch(z)), ring(.0066, .0098+arch(z)), ring(.0060, .0052+arch(z)), ring(.0030, .0044+arch(z))]), sole, F.body_w, True, name='sole')
    b = ring(.0030, .0044+arch(z)); o = np.argsort(z); from scipy.spatial import Delaunay; tri = Delaunay(b[:, [0, 2]]).simplices; from figure import poly; sd = poly(b[:, [0, 2]]); tri = tri[sd(b[:, [0, 2]][tri].mean(1)) < 0]; dn = np.tile(V(0, -1, 0), (n, 1)); F.put(b, orient(b, tri, dn), dn, sole, F.body_w, True, name='sole')
    for z0 in {12: [-.098, -.080, -.062, -.044]+[.066+.0165*i for i in range(8)], 7: [-.095, -.070, -.045, .070, .100, .130, .160]}.get(int(bars), []):      # the bars
        x = np.arange(.06, .25, .001); k = sd(np.stack([x, np.full(len(x), z0)], 1)) < -.0035
        if k.sum() > 12: x0, x1 = x[k].min(), x[k].max(); y = .0044+float(arch(z0)); v, t, N = bevel_box(((x0+x1)/2, y-.0017, z0), ((x1-x0)/2, .0022, .0050), .0012); up = N[:, 1] < .9; F.put(v, t[up[t].all(1)], N, sole, F.body_w, True, name='sole')

# ---------------------------------------------------------------- straps that ride over folds, saving
def ride(P, N, f, g, least=.0012, calm=3):                     # lift a line g off a smooth surface and clear of the folds of f
    P = P+N*g; up = np.maximum(least-f(P), 0)
    for _ in range(calm): up[1:-1] = np.maximum(up[1:-1], (up[:-2]+2*up[1:-1]+up[2:])/4)
    return P+N*up[:, None]
def unseen(F, leave=()):                                                 # faces of hard parts that look into something close in every direction are left out, except on the parts named in `leave`
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    b = np.cumsum([0]+[len(q[0]) for q in F.buf]); T_ = BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf]).tolist(), np.concatenate([q[1]+k for q, k in zip(F.buf, b)]).tolist()); k = np.arange(26)+.5; z = 1-k/26; a = k*2.39996; S_ = np.stack([np.cos(a)*np.sqrt(1-z*z), np.sin(a)*np.sqrt(1-z*z), z], 1); cut_ = 0
    for i, q in enumerate(F.buf):
        if q[6] in leave: continue
        v, t = q[0], q[1]; A_ = v[t]; g = unit(np.cross(A_[:, 1]-A_[:, 0], A_[:, 2]-A_[:, 0])); keep = np.ones(len(t), bool)
        for j in range(len(t)):
            x = unit(np.cross(g[j], V(.31, .92, .22))); D = S_@np.stack([x, np.cross(g[j], x), g[j]]); keep[j] = any(T_.ray_cast(Vector(p+g[j]*.0006), Vector(d), .14)[0] is None for p in [A_[j].mean(0)]+[A_[j].mean(0)*.35+A_[j][c]*.65 for c in range(3)] for d in D)
        t = t[keep]; cut_ += int((~keep).sum())
        if len(t): k_ = np.unique(t); m = np.full(len(v), -1); m[k_] = np.arange(len(k_)); F.buf[i] = (v[k_], m[t], q[2][k_], q[3][k_] if np.ndim(q[3]) else q[3], q[4][k_], q[5], q[6])
        else: F.buf[i] = None
    F.buf[:] = [q for q in F.buf if q]; say('faces nobody sees taken out:', cut_)
def save(F, **k):
    """suit_lib.save, then the three bytes of the cloth at every point that came from a garment."""
    F.covers = []; sl.save(F, **k); path_ = f'{OUT}/{F.id}.bin'; raw = bytearray(open(path_, 'rb').read()); a = np.frombuffer(raw, VTX, int(np.frombuffer(raw, '<u4', 1)[0]), 16)
    if F.extra: P, B = np.concatenate([q[0] for q in F.extra]), np.concatenate([q[1] for q in F.extra]); r, i = cKDTree(P).query(a['p'], distance_upper_bound=2e-5); ok = np.isfinite(r); a['m'][ok, 1:] = B[i[ok]]; open(path_, 'wb').write(raw); say('cloth bytes on', int(ok.sum()), 'of', len(a), 'points')
def poses(F, base, hide=()):
    """OUT/poses.json for previews. base: a file of poses for the 20 main bones; all others go by the rules of flesh_skin.drive, the suit's own bones follow their parent, those in `hide` are not drawn."""
    P = json.load(open(base)); out = {}; fist = dict(punch=1, kick=1, run=.55, crouch=.5, idle=.15)
    for n, m in P.items():
        if not n.startswith('halflight.'): continue
        M = np.array(m).reshape(-1, 4, 4).transpose(0, 2, 1); q = list(bones.drive(M[:20], fist.get(n.split('.')[1], .2)))
        for b in F.bones[48:]: q.append(np.diag([0., 0, 0, 1]) if b in hide else q[F.B[F.parent[F.B[b]]]])
        out[n.split('.')[1]] = np.round(np.array(q).transpose(0, 2, 1), 5).ravel().tolist()
    json.dump(out, open(OUT+'/poses.json', 'w')); say('poses', list(out))
