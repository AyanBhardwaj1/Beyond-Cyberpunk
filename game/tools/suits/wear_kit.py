"""Real equipment on the real body (flesh.py). Cloth and plates are cut out of the skin itself, so they follow the muscles and move with its weights; hard parts come from armour_kit.
  F = suit48(id, title, palette, extras, ...)     like suit(), on the 48 bones of the new body
  F.layer(name, field, mats, N, gap, th, tris)    field > 0 = where the piece lies; N = how much of the body's detail it ignores; gap = air above the skin
  fields: F.trunk([(degrees, height)..]), F.limb('ua'|'fa'|'th'|'sn', [(degrees, metres along)..], middle), F.where(...)"""
import os, re, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
from armour_kit import *
import flesh_skin as fs, flesh as fl
from scipy import sparse; from scipy.spatial import cKDTree; from mathutils.bvhtree import BVHTree; from mathutils import Vector
from figure import _decimate, weld
HS, GS = fl.HEAD_SIZE, fl.HAND_SIZE; sl.LIMIT.update(bones=60); plain = lambda q: {k: plain(x) for k, x in q.items()} if isinstance(q, dict) else np.round(np.asarray(q, float), 5).tolist() if isinstance(q, (np.ndarray, np.floating, tuple, list)) else q
def vnorm(v, t): n = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); o = np.zeros_like(v); [np.add.at(o, t[:, i], n) for i in range(3)]; return unit(o)
unit_w = lambda w: w/np.maximum(w.sum(1, keepdims=True), 1e-9)
LB = dict(ua=UA, fa=FA, th=TH, sn=SN)
class Skin:
    def __init__(q):
        q.v, q.t, q.n = (np.asarray(x) for x in fs.skin('near')); q.v, q.n = q.v.astype(float), q.n.astype(float); q.w = np.asarray(fs.skin_weights('near'), float); N = len(q.v); e = np.concatenate([q.t[:, [0, 1]], q.t[:, [1, 2]], q.t[:, [2, 0]]]); A = sparse.coo_matrix((np.ones(2*len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (N, N)).tocsr(); A.data[:] = 1; q.A = sparse.diags(1/np.asarray(A.sum(1)).ravel())@A
        if (vnorm(q.v, q.t)*q.n).sum() < 0: q.t = q.t[:, ::-1]
        q.mir = cKDTree(q.v).query(q.v*MIRROR)[1]; q.keep, q.trees = {}, {}; g = lambda *k: q.w[:, [fs.B[x+'L'] for x in k]].sum(1); q.arm = g('arm', 'armTwist', 'bicep', 'shoulder', 'elbow', 'fore', 'foreTwist', 'wrist', 'hand', 'fingers', 'tips', 'thumb', 'thumbTip'); q.leg = g('leg', 'legTwist', 'hip', 'knee', 'shin', 'foot', 'toe'); q.armb, q.legb = q.arm+q.arm[q.mir], q.leg+q.leg[q.mir]; q.a = np.degrees(np.arctan2(q.v[:, 0], q.v[:, 2]+.020)); q.y = q.v[:, 1]; q.left = q.v[:, 0] > 0
        for k, Bn in LB.items(): d = q.v-Bn.a; setattr(q, k, (d@Bn.z, np.degrees(np.arctan2(d@Bn.s, d@Bn.f))))
    def form(q, N, gap):                                       # the body with its detail smoothed away, nowhere nearer to the skin than gap
        if (N, gap) in q.keep: return q.keep[N, gap]
        s = q.v.copy()
        for _ in range(N): s = q.A@s
        n = vnorm(s, q.t); d0 = ((q.v-s)*n).sum(1); d = np.maximum(d0, 0)
        for _ in range(5): d = np.maximum(d, q.A@d)
        for _ in range(10): d = q.A@d
        s = s+n*(np.maximum(d, d0)+gap)[:, None]
        for _ in range(3): s = q.A@s
        q.keep[N, gap] = s, vnorm(s, q.t); return q.keep[N, gap]
    def barrel(q, s, g, sq=2.7, ease=.55):                     # points pushed out to a stiff shell round the trunk: wide as the body at every height, evened out, square in plan
        if not hasattr(q, 'bar'):
            Y = np.arange(1.00, 1.56, .02); on = q.armb < .25; R = np.array([[np.abs(q.v[k, 0]).max(), q.v[k, 2].max()+.015, -q.v[k, 2].min()-.015] for y in Y for k in [on & (np.abs(q.y-y) < .012)]]); from scipy.ndimage import gaussian_filter1d, maximum_filter1d; q.bar = Y, gaussian_filter1d(maximum_filter1d(R, 3, axis=0), 2.2, axis=0, mode='nearest')
        Y, R = q.bar; x, f, b = (np.interp(s[:, 1], Y, R[:, i])+g for i in range(3)); a = np.arctan2(s[:, 0], s[:, 2]+.015); S, C = np.abs(np.sin(a)), np.cos(a); r0 = np.hypot(s[:, 0], s[:, 2]+.015); r1 = ((S/x)**sq+(np.abs(C)/np.where(C > 0, f, b))**sq)**(-1/sq); d = r1-r0; k = .010; new = r0+np.where(d > 0, d*(1-ease*0), 0); new = np.where(np.abs(d) < k, r0+(d+k)**2/(4*k), new); return np.stack([np.sin(a)*new, s[:, 1], np.cos(a)*new-.015], 1)
    def tree(q, N, gap):
        if (N, gap) not in q.trees: q.trees[N, gap] = BVHTree.FromPolygons(q.form(N, gap)[0].tolist(), q.t.tolist())
        return q.trees[N, gap]
    def ray(q, N, gap, o, d, far, g):
        h = q.tree(N, gap).ray_cast(Vector(o+d*far), Vector(-d))
        if h[0] is None: raise SystemExit(f'no body at {np.round(o, 3)} towards {np.round(d, 2)}')
        p, n = V(*h[0]), V(*h[1]); n = n if n@d > 0 else -n; return p+n*g, n
    def cut(q, f):                                             # the part of the skin where f > 0, cut cleanly through the triangles
        t = q.t; s = f[t] > 0; k = s.sum(1); F = [t[k == 3]]; N = len(f); E, T = [], []
        def edge(a, b): E.append(np.stack([np.minimum(a, b), np.maximum(a, b)], 1)); return ('e', len(E)-1)
        for c, odd in ((1, True), (2, False)):
            m = np.flatnonzero(k == c)
            if not len(m): continue
            i = np.argmax(s[m] == odd, 1); r = np.arange(len(m)); a, b, c_ = t[m][r, i], t[m][r, (i+1) % 3], t[m][r, (i+2) % 3]; ab, ac = edge(a, b), edge(a, c_); T += [(a, ab, ac)] if odd else [(b, c_, ac), (b, ac, ab)]
        U = np.zeros((0, 2), int)
        if E: U, inv = np.unique(np.concatenate(E), axis=0, return_inverse=True); inv = inv.ravel(); st = np.cumsum([0]+[len(e) for e in E]); ix = lambda z: N+inv[st[z[1]]:st[z[1]+1]] if isinstance(z, tuple) else z; F += [np.stack([ix(z) for z in tri], 1) for tri in T]
        F = np.concatenate(F); lam = f[U[:, 0]]/(f[U[:, 0]]-f[U[:, 1]]) if len(U) else np.zeros(0); used, F = np.unique(F, return_inverse=True); r = np.arange(len(U)); return sparse.vstack([sparse.identity(N), sparse.coo_matrix((np.r_[1-lam, lam], (np.r_[r, r], np.r_[U[:, 0], U[:, 1]])), (len(U), N))]).tocsr()[used], F.reshape(-1, 3)
_one = []
def the_skin():
    if not _one: _one.append(Skin())
    return _one[0]
def back_z(x, y): return the_skin().ray(40, .010, V(x, y, -.02), -Z_, .30, 0.)[0][2]      # where his back is, over cloth
def poly(u, w, P):                                             # signed distance to an outline, positive inside
    P = np.asarray(P, float); x = np.stack([u, w], -1); d = np.full(len(x), 1e9); s = np.ones(len(x))
    for a, b in zip(P, np.roll(P, 1, 0)):
        e = b-a; r = x-a; k = np.clip(r@e/max(e@e, 1e-12), 0, 1); d = np.minimum(d, ((r-k[:, None]*e)**2).sum(1)); c = np.stack([x[:, 1] >= a[1], x[:, 1] < b[1], e[0]*r[:, 1] > e[1]*r[:, 0]]); s = np.where(c.all(0) | (~c).all(0), -s, s)
    return -s*np.sqrt(d)
around = lambda a, m: (np.asarray(a)-m+180) % 360-180
def rnd(P, r, k=3):                                            # an outline with rounded corners: (across, along) in metres
    P = np.asarray(P, float); o = []
    for a, b, c in zip(np.roll(P, 1, 0), P, np.roll(P, -1, 0)): u, w = a-b, c-b; lu, lw = np.linalg.norm(u), np.linalg.norm(w); m = min(r, lu*.45, lw*.45); p, q = b+u/lu*m, b+w/lw*m; o += [(1-t)**2*p+2*t*(1-t)*b+t*t*q for t in np.linspace(0, 1, k)]
    return np.array(o)
def border(t): E = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); _, i, c = np.unique(np.sort(E, 1), axis=0, return_index=True, return_counts=True); return E[i[c == 1]]
def ribbon(C, N, S, wd, th, closed=False):                     # a flat strap along points C, outward normals N, side directions S: face and two edges, the underside is never seen
    C, N, S = map(A3, (C, N, S)); R = [np.array([c-s*wd/2, c-s*wd/2+n*th, c+s*wd/2+n*th, c+s*wd/2]) for c, n, s in zip(C, N, S)]; R = R+[R[0]] if closed else R; L = [ringband(a, b, 0, False) for a, b in zip(R[:-1], R[1:])]; m = cat(*L); m = (m[0], m[1], np.tile([1, 0, 1, 1, 0, 1], len(L))); a = m[0][m[1]]; k = m[2] == 0; g = np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0])[k][0]; m = m if g@N[0] > 0 else turned_over(m)
    if closed: return m
    e = [raw(q, [(0, 1, 2), (0, 2, 3)], 1) for q in (R[0], R[-1])]; o = [C[0]-C[1], C[-1]-C[-2]]; return cat(m, *[q if np.cross(q[0][1]-q[0][0], q[0][2]-q[0][0])@d > 0 else turned_over(q) for q, d in zip(e, o)])
def straighten(v, t, n, off=.0018, far=.060):                 # takes points out of the open edge where it runs straight: the neighbour takes over their triangles
    t = [tuple(x) for x in t.tolist()]; at = {}
    for i, x in enumerate(t):
        for a in x: at.setdefault(a, set()).add(i)
    E = border(np.array(t)); nx, pv = {}, {}
    for a, b in E.tolist(): nx[a] = b; pv[b] = a
    fn = lambda x: np.cross(v[x[1]]-v[x[0]], v[x[2]]-v[x[0]]); alive = [True]*len(t)
    for _ in range(3):
        skip = set()
        for b in list(nx):
            if b in skip or b not in nx or b not in pv: continue
            a, c = pv[b], nx[b]
            if a == c or a not in nx or c not in pv or len({a, b, c}) < 3: continue
            e = v[c]-v[a]; l = np.linalg.norm(e)
            if l > far or l < 1e-6: continue
            q = v[b]-v[a]; k = q@e/(l*l)
            if not .02 < k < .98 or np.linalg.norm(q-k*e) > off: continue
            to = a if k < .5 else c; new, ok = {}, True
            for i in at[b]:
                x = t[i]
                if to in x: new[i] = None; continue
                y = tuple(to if j == b else j for j in x); f0, f1 = fn(x), fn(y); l0, l1 = np.linalg.norm(f0), np.linalg.norm(f1)
                if l1 < 1e-9 or f0@f1 < .82*l0*l1: ok = False; break
                new[i] = y
            if not ok: continue
            for i, y in new.items():
                for j in t[i]: at[j].discard(i)
                if y is None: alive[i] = False
                else: t[i] = y; [at[j].add(i) for j in y]
            nx[a], pv[c] = c, a; del nx[b], pv[b]; skip |= {a, c}
    t = np.array([x for x, k in zip(t, alive) if k]); u, t = np.unique(t, return_inverse=True); return u, t.reshape(-1, 3)
import armour_kit as _ak
_lathe = _ak.lathe
def lathe(P, k=12, *a, **q): return _lathe(P, max(6, round(k*.70)) if k > 7 else k, *a, **q)      # speed: turned parts with fewer sides
_ak.lathe = lathe
def last(g=.004, sq=.026, top=.22, shaft=.056, toe=1., ln=0.):       # a boot form that tapers: heel, instep, ball and a lower, narrower toe; g = how much larger than the foot
    R = np.stack([FS_, Y_, FU], 1); sq = min(sq, .026); bx = lambda s, y, u, h: (lambda f_: lambda p: f_((p-fp(s, y, u))@R))(rbox((0, 0, 0), np.array(h)+g, sq))
    f = union(bx(.001, .036, .160+ln, (.036*toe, .025, .037)), bx(.004, .040, .103+ln*.5, (.046*toe, .031, .050)), bx(.002, .054, .040, (.038, .044, .058)), bx(0, .050, -.020, (.038, .047, .043)), cone(fp(0, .085, -.006), SN.b+(SN.a-SN.b)*((top+.05-AN[1])/(KN[1]-AN[1])), .043+g, shaft+g), k=.032); return both(both(f, lambda p: p[..., 1]-top-.10*(p[..., 2]+.03), .003), lambda p: .020-p[..., 1], .003)
class Wear(Suit):
    def field(F, f): return F.K.left*1.*0+f
    def trunk(F, P, m=0., r=.150, round_=.012, arms=.55): k = F.K; return np.minimum(poly(around(k.a, m)*DEG*r, k.y, rnd([(a*DEG*r, y) for a, y in P], round_)), (arms-k.armb)*.10)      # towards the arm it ends on a line of even weight, not on the triangles
    def limb(F, which, P, m=0., r=.055, round_=.010): k = F.K; l, a = getattr(k, which); on = (k.arm-(.25 if which == 'ua' else .5) if which in ('ua', 'fa') else k.leg-.5)*.10; return np.where(k.left, np.minimum(poly(around(a, m)*DEG*r, l, rnd([(x*DEG*r, z) for x, z in P], round_)), on), -1.)
    def both(F, f): return np.maximum(f, f[F.K.mir])
    def layer(F, name, f, mats, N=8, gap=.005, th=.003, tris=600, push=None, mirror=True, w=None, wear=.45, side=None, inner=0., bevel=.0016, ao=True, cover=None, seed=0, rim=True, barrel=None):
        """w: None = moves like the skin, 'rigid' = one stiff piece carried by the average of the skin under it, or a bone / function. cover: this piece hides cloth under it, that many metres inside its edge."""
        if name in ('elbowstretch', 'kneestretch', 'flank', 'thighin'): return      # speed: these panels are gone, the cloth runs through
        tris = int(tris*{'cloth': 1., 'trousers': 1., 'glove': 1.}.get(name, .62)); K = F.K; mats = [mats]*3 if isinstance(mats, (str, int)) else list(mats)+[mats[0]]*(3-len(mats)); s, n = K.form(N, gap); s = s+n*th if push is None else s+n*(th+push(s))[:, None]; s = s if barrel is None else K.barrel(s, barrel+th); M, T = K.cut(f)
        if not len(T): raise SystemExit(f'{F.id}.{name}: empty')
        if cover is not None: F.over.append((f-cover, mirror))
        fine, tf = M@s, T; fn = vnorm(fine, tf); wf = unit_w(M@K.w); v, t = _decimate(fine, T, tris) if len(T) > tris*1.1 else (fine, T); v, t = weld(v, t, 1e-5); d, i = cKDTree(fine).query(v, k=5); g = 1/np.maximum(d, 1e-4); n = unit((fn[i]*g[..., None]).sum(1)); W = np.zeros((len(v), len(F.bones))); W[:, :48] = unit_w((wf[i]*g[..., None]).sum(1))
        if rim: u, t = straighten(v, t, n); v, n, W = v[u], n[u], W[u]
        if w == 'rigid': W[:] = unit_w(W.mean(0, keepdims=True)*(W.mean(0, keepdims=True) > .04))
        elif w is not None: W = w(v) if callable(w) else F._row(len(v), {w: 1})
        if not rim: F.put(v, t, n, F.m(mats[0]), lambda q: W, mirror, ao, name); return
        E = border(t); u, E = np.unique(E, return_inverse=True); E = E.reshape(-1, 2); r = len(u); T_ = np.zeros((r, 3)); d = unit(v[u][E[:, 1]]-v[u][E[:, 0]]); [np.add.at(T_, E[:, j], d) for j in (0, 1)]; m = unit(n[u]); out = -unit(np.cross(m, unit(T_)))
        sm = np.zeros_like(out); np.add.at(sm, E[:, 0], out[E[:, 1]]); np.add.at(sm, E[:, 1], out[E[:, 0]]); out = unit(out+sm*.5); e = v[u]; side = th if side is None else side; A = e+out*bevel*.8-m*bevel*.8; D = A-m*max(side-bevel*.8, .0006); wu = W[u]; F.put(v, t, n, F.m(mats[0]), lambda q: W, mirror, ao, name)
        def strip(P, Q, nP, nQ, k, sel=None): B = E if sel is None else E[sel]; len(B) and F.put(*(lambda j, x: (np.concatenate([P, Q])[j], x.reshape(-1, 3), np.concatenate([nP, nQ])[j]))(*np.unique(np.concatenate([np.stack([B[:, 1], B[:, 0], B[:, 0]+r], 1), np.stack([B[:, 1], B[:, 0]+r, B[:, 1]+r], 1)]), return_inverse=True)), F.m(mats[k]), (lambda j: lambda q: np.concatenate([wu, wu])[j])(np.unique(np.concatenate([B[:, 0], B[:, 1], B[:, 0]+r, B[:, 1]+r]))), mirror, ao, name)
        worn = noise(e[E].mean(1)*34+seed*7.3) <= wear if mats[1] != mats[0] else np.zeros(len(E), bool); D = e+out*bevel-m*max(side, .0012); nb = unit(m*.8+out), unit(out-m*.1)      # one strip, rounded by its normals: over the edge and down the side
        strip(e, D, *nb, 1, worn); (~worn).any() and strip(e, D, *nb, 0, ~worn)
        if inner: strip(D, D-out*inner, -m, -m, 2)
    def hide(F, f, both=False):                                # cloth without what lies under finished plates
        for g, mir in F.over: f = np.minimum(f, -(F.both(g) if mir else g))
        return f
    def core_w(F, v): i = F.near.query(v, 8)[1]; w = F.K.w[i].mean(1); m = [fs.B[k] for k in ('hips', 'spine', 'chest', 'neck')]; o = np.zeros((len(v), len(F.bones))); o[:, m] = w[:, m]; o[:, F.B['chest']] += 1e-6; return unit_w(o)
    def skin_w(F, v): i = F.near.query(v, 6)[1]; o = np.zeros((len(v), len(F.bones))); o[:, :48] = unit_w(F.K.w[i].mean(1)); return o
    def at(F, a, y, N=60, gap=.012, g=0.): d = V(np.sin(a*DEG), 0, np.cos(a*DEG)); return F.K.ray(N, gap, V(0, y, -.02), d, .19 if abs(d[0]) > .6 else .30, g)
    def on_limb(F, which, l, a, N=30, gap=.010, g=0.): Bn = LB[which]; return F.K.ray(N, gap, Bn.a+Bn.z*l, Bn.f*np.cos(a*DEG)+Bn.s*np.sin(a*DEG), .13, g)
    def strap(F, P, m, wd=.022, th=.0030, N=60, gap=.012, g=.003, mirror=True, w=None, name='strap', closed=False, step=.034, on=False):      # over the trunk through (degrees, height)
        P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0])*DEG*.15, np.diff(P[:, 1])))]; k = np.linspace(0, d[-1], max(int(d[-1]/step), 2)+1); L = [F.at(np.interp(x, d, P[:, 0]), np.interp(x, d, P[:, 1]), N, gap, g) for x in k]; L = L[:-1] if closed else L; L = [(lambda h: (p, n) if h[0] is None else (h[0]+h[1]*g, h[1]))(F.on(p, n, .06)) for p, n in L] if on else L; C, M = map(np.array, zip(*L)); T = unit((np.roll(C, -1, 0)-np.roll(C, 1, 0)) if closed else np.gradient(C, axis=0)); F.hard(ribbon(C, M, unit(np.cross(T, M)), wd, th, closed), m, w or F.core_w, mirror, name, 50, .5); return C, M
    def cuff(F, which, l, m, bone, a0=0., a1=360., wd=.018, th=.0030, N=30, gap=.010, g=.002, k=10, mirror=True, name='strap'):
        full = a1-a0 >= 360; L = [F.on_limb(which, l, a, N, gap, g) for a in np.linspace(a0, a1, k, endpoint=not full)]; C, M = map(np.array, zip(*L)); F.hard(ribbon(C, M, np.tile(LB[which].z, (len(C), 1)), wd, th, full), m, bone, mirror, name, 50, .5)
    def top(F, p, n, far=.06): q = F.on(p, n, far); return (p, n) if q[0] is None else q      # the outermost finished surface there, or the body itself where nothing lies
    def gap(F, which, P, dark, light=None, wd=.0046, N=40, g=.0160, mirror=True, step=.030, name='gap'):
        """A fine panel gap laid into the finished plates along P = (degrees, height or along the limb); light = a thinner line of light in it. It moves with the plate it lies on."""
        P = np.array(P, float); r = .15 if which == 'trunk' else .06; d = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0])*DEG*r, np.diff(P[:, 1])))]; k = np.linspace(0, d[-1], max(int(d[-1]/step), 1)+1); L = []
        for x in k: a, y = np.interp(x, d, P[:, 0]), np.interp(x, d, P[:, 1]); p, n = F.at(a, y, N, g) if which == 'trunk' else F.on_limb(which, y, a, N, g); q = F.on(p, n, .05); L.append((p, n) if q[0] is None else q)
        C, M = map(np.array, zip(*L)); T = cKDTree(np.concatenate([b[0] for b in F.buf])); W = np.concatenate([b[4] for b in F.buf]); w = lambda v: W[T.query(v)[1]]; D = np.gradient(C, axis=0); S = unit(np.cross(M, D))
        for m, wd_, h in ((dark, wd, .0007),)+(((light, wd*.46, .0013),) if light else ()): F.put(*(lambda A, B: (np.concatenate([A, B]), np.array([t for i in range(len(C)-1) for t in ((i, i+len(C), i+1), (i+1, i+len(C), i+len(C)+1))]), np.concatenate([M, M])))(C+M*h-S*wd_*.5, C+M*h+S*wd_*.5), F.m(m), w, mirror, False, name)
    def pouch48(F, a, y, h, d, m, stud, g=.0190, w='hips'):      # a flat bag hung on the belt
        p, n = F.at(a, y, 40, g, .004); n = unit(n*V(1, 0, 1)); hx, hy = h; F.hard(xf(cat(prism(rrect(hx, hy, .006), 0, d, .005), xf(prism(rrect(hx+.0012, hy*.40, .004), 0, .005, .0018), (0, hy*.63, d-.002))), p-Y_*hy*.55, np.cross(Y_, n), Y_, n), m, w, name='pouch', angle=30); F.hard(xf(bolt(.0050, .0026), p-Y_*hy*.15+n*(d+.003), np.cross(Y_, n), Y_, n), stud, w, name='pouch')
    def studs(F, L, m, w, r=.0052, h=.0032, k=4, mirror=True, name='bolt'): F.hard(cat(*[xf(bolt(r, h, k), p, *frame(n)) for p, n in L]), m, w, mirror, name)
    def buckle(F, p, n, m, w, x=.017, y=.020, mirror=False, across=(0, 1, 0), name='buckle'): F.hard(xf(prism(rrect(x, y, .004), 0, .0042, .0012, holes=[rrect(x*.62, y*.60, .002)]), p, *frame(n, across)), m, w, mirror, name)
    def chips(F, *a, **k): pass                                # speed: wear sits on the edges only
    def boot_cap(F, *a, **k): pass
    def bolts(F, L, m, w, mirror=False, r=.0055, h=.0036, k=4, name='bolt', far=.06): F.hard(cat(*[xf(bolt(r, h, k), q, *frame(a)) for q, a in [F.top(p, n, far) for p, n in L]]), m, w, mirror, name)
    def boot(F, m, sole_, L, key, tris=700, wide=1.10, long_=1.06, thick=0.):      # the boot with a plain sole of its own outline: heel, waist, ball, toe
        F.sculpt('boot_'+key, L, m, ((.03, -.0, -.20), (.27, .52, .28)), .0045, 330, F.boot_w(), mirror=True)
        o = np.array([(.0, -.070), (.026, -.062), (.041, -.036), (.042, .0), (.040, .035), (.048, .080), (.052, .112), (.048, .150), (.034, .186), (.004, .203)]); o = np.concatenate([o, (o*(-1, 1))[1:-1][::-1]]); q = lambda y, d: np.array([fp(.003+a*(1-d/.05), y, .066+(u-.066)*(1-d/.13)) for a, u in o]); h = .024*(1+thick)
        F.hard(outward(loft([q(.0005, .004), q(.005, 0), q(h, 0)], True, False, [1, 0]), fp(.003, .012, .066)), sole_, F.boot_w(), True, 'sole', angle=40)
    # ---- the clothed body: cloth, boots, soles, gloves
    def boot_w(F): return F.skin_w
    def dress(F, cloth, glove, top=1.600, boot_h=.300, cuff_l=.205, tris=5600, N=10, g=.0055, folds=1., hands=1000, neck=.082, collar=True, boot=None):
        K = F.K; push = lambda p: np.clip(folds*body_folds(p), -.003, .012); r = np.hypot(K.v[:, 0], K.v[:, 2]+.030); f = np.minimum(np.where(K.legb > .5, K.y-boot_h+.04, 1.), np.where(K.armb > .5, cuff_l+.012-np.where(K.left, K.fa[0], K.fa[0][K.mir]), 1.)); f = np.minimum(f, np.where(K.y > 1.50, r-neck, 1.)); F.layer('cloth', F.hide(np.minimum(f, top-K.y)), cloth, N, g, .0020, tris, push, False, rim=False)
        if boot: F.layer('boot', F.hide(np.where((K.leg > .5) & K.left, boot_h-K.y, -1.)), boot[0], 30, .0070, .0035, 700, inner=.008, w=F.skin_w); F.layer('sole', np.where((K.leg > .5) & K.left, .026-K.y, -1.), boot[1], 60, .0115, .0050, 220)
        F.layer('glove', np.where((K.arm > .5) & K.left, K.fa[0]-cuff_l+.030, -1.), glove, 1, .0008, .0012, hands, rim=False)
        if collar: F.layer('neck', np.where(K.y > 1.50, np.minimum(neck+.014-r, 1.70-K.y), -1.), glove, 6, .002, .0015, 260, mirror=False, rim=False)
    def trousers(F, cloth, N=30, g=.0075, folds=1.3, top=.985, boot_h=.250, tris=1900): K = F.K; push = lambda p: np.clip(folds*body_folds(p), -.003, .012); F.layer('trousers', np.minimum(np.where(K.legb > .5, K.y-boot_h+.04, 1.), np.where(K.armb < .5, top-K.y, -1.)), cloth, N, g, .0020, tris, push, False, rim=False, cover=.004)      # legs of another cloth than the coat: before dress
    def hand_field(F, l): K = F.K; return np.where((K.arm > .5) & K.left, K.fa[0]-l, -1.)
def suit48(id, title, pal, extras=(), **k):
    F = suit(id, title, pal, (), **k); F.__class__ = Wear; F.bones, F.parent, F.J, F.helpers, F.props = list(fs.BONES), list(fs.PARENTS), dict(fs.J), plain(fs.HELPERS), []
    for n, p, q in extras: F.bones.append(n); F.parent.append(p); F.J[n] = A3(q); F.props.append(n)
    F.B = {n: i for i, n in enumerate(F.bones)}
    def other(n): m = re.match(r'^(.*)([LR])(\d*)$', n); o = m and m[1]+'LR'[m[2] == 'L']+m[3]; return F.B.get(o, F.B[n]) if m else F.B[n]
    F.swap = list(fs.SWAP)+[other(n) for n in F.bones[48:]]; F.K = the_skin(); F.near = cKDTree(F.K.v); F.over = []; F.P = None; return F
def _folds(p, c, axis, reach, amp, waves, seed):                # slack gathers round a bent joint: ridges across the axis, strongest at the joint, broken up so that no two are alike
    q = p-c; s = q@axis; r = np.linalg.norm(q-s[:, None]*axis, axis=1); x = unit(np.cross(axis, (.3, .2, 1))); y = np.cross(axis, x); a = np.arctan2(q@y, q@x); u = s*waves+.55*np.sin(a*2+seed)+.35*np.sin(a*3-seed*2.1)+.8*noise(p*22+seed*5); return amp*np.exp(-(s/reach)**2)*(np.abs(np.sin(u))**.7*-1+.75)*(r < .17)*(.6+.6*noise(p*14+seed*9))
def body_folds(p): x = np.abs(p*V(1, 0, 0))+p*V(0, 1, 1); return sum(_folds(x, *q) for q in ((fs.E, unit(UA.z+FA.z), .080, .0085, 105., 1.), (fs.S+UA.z*.055, UA.z, .050, .0045, 95., 2.), (fs.K, unit(TH.z+SN.z), .085, .0095, 85., .5), (fs.H+TH.z*.06, TH.z, .075, .0065, 80., 3.), (V(0, 1.09, 0), V(0, 1, 0), .070, .0060, 85., 4.)))
neck_ring = lambda y, x, zf, zb, n=24, sq=2.2, cz=0.: shape_ring(y, x, zf, zb, n=n, sq=sq, cz=cz)-HO*V(0, 1, 1)      # heights from the floor
teeth = lambda a0, a1, y, dy, k: [(a0+(a1-a0)*(i+s)/k, y+(dy if s == .5 else 0)) for i in range(k) for s in (.12, .5, .88)]
