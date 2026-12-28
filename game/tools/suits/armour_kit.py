"""Hard-surface layer over suit_lib.py for the armoured suits. A raw mesh is (v, t, tag): tag 0 = face, 1 = edge (bevel, may be worn to bare metal), 2 = side or inside.
Normals are made at the end (`auto`), weighted by area, split where faces meet at more than `angle` degrees, so a narrow bevel reads as a rounded edge that catches light."""
from suit_lib import *
import suit_lib as sl
UA, FA, TH, SN, HB = hf.UA, hf.FA, hf.TH, hf.SN, hf.HB
X_, Y_, Z_ = np.eye(3); A3 = lambda q: np.asarray(q, float)
CACHE_ = os.environ.get('CAST_CACHE', '/tmp')
# ---------------------------------------------------------------- raw meshes
def raw(v, t, tag=0): t = np.asarray(t, int).reshape(-1, 3); return A3(v), t, np.full(len(t), tag) if np.ndim(tag) == 0 else np.asarray(tag, int)
def cat(*L):
    L = [m for m in L if m is not None and len(m[1])]; b = np.cumsum([0]+[len(m[0]) for m in L]); return np.concatenate([m[0] for m in L]), np.concatenate([m[1]+k for m, k in zip(L, b)]), np.concatenate([m[2] for m in L])
def xf(m, c=(0, 0, 0), X=X_, Y=Y_, Z=Z_, s=1.):                # local x, y, z go to X, Y, Z; a left-handed frame keeps the faces outward
    R = np.stack([A3(X), A3(Y), A3(Z)], 1)*np.asarray(s); return m[0]@R.T+A3(c), m[1] if np.linalg.det(R) > 0 else m[1][:, ::-1], m[2]
def frame(z, x=(0, 1, 0)):                                     # (X, Y, Z) with Z along z and X as near to x as it can be
    z = unit(z); x = A3(x); x = x-z*(x@z); x = unit(x) if np.linalg.norm(x) > 1e-6 else unit(np.cross(z, (1, .3, 0))); return x, np.cross(z, x), z
def turned_over(m): return m[0], m[1][:, ::-1], m[2]
def tagged(m, k): return m[0], m[1], np.full(len(m[1]), k)
def outward(m, c=None):                                        # a closed or nearly closed piece whose faces should look away from c
    f = np.cross(m[0][m[1][:, 1]]-m[0][m[1][:, 0]], m[0][m[1][:, 2]]-m[0][m[1][:, 0]]); c = m[0].mean(0) if c is None else A3(c); return m if (f*(m[0][m[1]].mean(1)-c)).sum() > 0 else turned_over(m)
def auto(m, angle=38):
    """Weld, then per-corner normals from all faces round a vertex that turn less than `angle` away. Returns v, t, n, tag per vertex; splits where normal or tag differ."""
    v, t, tag = m; k, i, j = np.unique(np.round(v/1.5e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); v, t = v[i], j.reshape(-1)[t]; ok = (t[:, 0] != t[:, 1])&(t[:, 1] != t[:, 2])&(t[:, 0] != t[:, 2]); t, tag = t[ok], tag[ok]
    fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); ar = length(fn); ok = ar > 1e-11; t, tag, fn, ar = t[ok], tag[ok], fn[ok], ar[ok]; un = fn/ar[:, None]
    c = t.reshape(-1); f = np.repeat(np.arange(len(t)), 3); o = np.argsort(c, kind='stable'); cs, fs = c[o], f[o]; cnt = np.bincount(cs, minlength=len(v)); st = np.concatenate([[0], np.cumsum(cnt)[:-1]]); rep = cnt[cs]; A = np.repeat(np.arange(len(cs)), rep); B = np.arange(rep.sum())-np.repeat(np.cumsum(rep)-rep, rep)+np.repeat(st[cs], rep)
    good = (un[fs[A]]*un[fs[B]]).sum(1) > np.cos(angle*DEG); N = np.zeros((len(cs), 3)); np.add.at(N, A[good], fn[fs[B[good]]]); N = unit(N); n = np.empty_like(N); n[o] = N
    key = np.concatenate([c[:, None], np.round(n*100).astype(int), tag[f][:, None]], 1); _, i, j = np.unique(key, axis=0, return_index=True, return_inverse=True); return v[c[i]], j.reshape(-1, 3), n[i], tag[f][i]
# ---- flat outlines
def ccw(q): q = A3(q); r = np.roll(q, -1, 0); return q if (q[:, 0]*r[:, 1]-q[:, 1]*r[:, 0]).sum() > 0 else q[::-1]
def inset(q, b):                                               # every side of a ccw outline moves inward by b, corners mitred
    f = unit(np.roll(q, -1, 0)-q); e = np.roll(f, 1, 0); m = np.stack([-(e+f)[:, 1], (e+f)[:, 0]], 1); l = np.maximum((m*np.stack([-f[:, 1], f[:, 0]], 1)).sum(1), .35); return q+m/l[:, None]*b
def tess(loops, z):                                            # triangles of a flat shape with holes
    from mathutils.geometry import tessellate_polygon
    from mathutils import Vector
    t = np.array(tessellate_polygon([[Vector((x, y, 0)) for x, y in q] for q in loops]), int).reshape(-1, 3); v = np.concatenate([np.column_stack([q, np.full(len(q), z)]) for q in loops]); a = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])[:, 2]; t[a < 0] = t[a < 0][:, ::-1]; return raw(v, t)
def ringband(a, b, tag=0, closed=True):                        # quads between two rings of equal length, a then b
    n = len(a); i = np.arange(n if closed else n-1); j = (i+1) % n; return raw(np.concatenate([a, b]), np.concatenate([np.stack([i, j, j+n], 1), np.stack([i, j+n, i+n], 1)]), tag)
def prism(q, z0, z1, b=.002, back=True, holes=(), b0=0):
    """An outline (x, y) pulled up from z0 to z1 with a bevelled rim b on top (b0 below)."""
    q = ccw(q); H = [ccw(h)[::-1] for h in holes]; up = lambda q, z: np.column_stack([q, np.full(len(q), z)]); L = [tess([inset(q, b)]+[inset(h, b) for h in H], z1)]
    for h in [q]+H:
        hi, lo = inset(h, b), inset(h, b0) if b0 else h; L += [ringband(up(h, z1-b), up(hi, z1), 1), ringband(up(h, z0+b0), up(h, z1-b), 2)]
        if b0: L.append(ringband(up(lo, z0), up(h, z0+b0), 1))
    if back: L.append(tagged(turned_over(tess([inset(q, b0) if b0 else q]+[inset(h, b0) if b0 else h for h in H], z0)), 2 if not b0 else 0))
    return cat(*L)
def box(h, b=.003, tag=0):                                     # chamfered box about the middle; h = half sizes
    h = A3(h); C = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); v, T, tg, ix = [], [], [], {}
    for c in range(8):
        for a in range(3): q = C[c]*(h-b); q[a] = C[c][a]*h[a]; ix[c, a] = len(v); v.append(q)
    def quad(p, k): T.extend([(p[0], p[1], p[2]), (p[0], p[2], p[3])]); tg.extend([k, k])
    for a in range(3):
        u, w = (a+1) % 3, (a+2) % 3; at = lambda A_, U, W_: (lambda q: q[0]*4+q[1]*2+q[2])([A_ if d == a else U if d == u else W_ for d in range(3)])
        for s in (0, 1): quad([ix[at(s, 0, 0), a], ix[at(s, 1, 0), a], ix[at(s, 1, 1), a], ix[at(s, 0, 1), a]], tag)
        for i in (0, 1):
            for j in (0, 1): p, q = at(0, i, j), at(1, i, j); quad([ix[p, u], ix[q, u], ix[q, w], ix[p, w]], 1)
    for c in range(8): T.append((ix[c, 0], ix[c, 1], ix[c, 2])); tg.append(1)
    v, T = np.array(v), np.array(T); n = np.cross(v[T[:, 1]]-v[T[:, 0]], v[T[:, 2]]-v[T[:, 0]]); f = (n*v[T].mean(1)).sum(1) < 0; T[f] = T[f][:, ::-1]; return raw(v, T, tg)
def lathe(prof, k=16, tags=0, cap=True, arc=None, turn=0):     # prof = [(radius, z), ...] turned round z, drawn from the top middle outward and down; arc = (a0, a1) degrees for a part of a turn
    P = A3(prof); a = np.linspace(arc[0]*DEG, arc[1]*DEG, k+1) if arc else (np.arange(k)+turn)/k*2*np.pi; R = [np.stack([np.cos(a)*r, np.sin(a)*r, 0*a+z], 1) for r, z in P]; tags = [tags]*(len(P)-1) if np.ndim(tags) == 0 else list(tags)+[0]*(len(P)-1-len(tags))
    L = [turned_over(ringband(p, q, g, closed=not arc)) for p, q, g in zip(R[:-1], R[1:], tags)]; n = len(a)
    if cap and not arc and P[0][0] > 1e-6: i = np.arange(1, n-1); L.append(raw(R[0], np.stack([0*i, i, i+1], 1), tags[0]))
    return cat(*L)
def loft(R, cap0=True, cap1=True, tags=0, closed=True):
    """Rings (m, n, 3) joined into a tube, outward when the rings run ccw seen from the far end. tags per gap, or an array (gaps, columns)."""
    R = [A3(r) for r in R]; n = len(R[0]); g = np.asarray(tags); L = []; k = n if closed else n-1
    for i, (a, b) in enumerate(zip(R[:-1], R[1:])): w = np.full(k, g) if g.ndim == 0 else np.full(k, g[i]) if g.ndim == 1 else g[i]; m = ringband(a, b, 0, closed); L.append((m[0], m[1], np.concatenate([w, w])))
    for r, on, s in ((R[0], cap0, 1), (R[-1], cap1, 0)):
        if on is not False: i = np.arange(n); q = np.stack([np.full(n, n), i, (i+1) % n], 1); L.append(raw(np.concatenate([r, [r.mean(0)]]), q[:, ::-1] if s else q, 2 if on is True else on))
    return cat(*L)
def rrect(x, y, c, n=1):                                       # rectangle outline with cut (n=1) or rounded corners, ccw
    return np.array([((x-c)*sx+c*np.cos(q), (y-c)*sy+c*np.sin(q)) for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for q in (a+np.linspace(0, 90, n+1))*DEG])
def circ(r, k=12, turn=0): a = (np.arange(k)+turn)/k*2*np.pi; return np.stack([np.cos(a)*r, np.sin(a)*r], 1)
def sweep(sec, P, up=(0, 1, 0), scale=1., cap=True, tags=0, closed=False):
    """A 2D section (x sideways, y toward `up`) carried along a polyline. tags per section side."""
    sec, P = A3(sec), A3(P); n = len(P); d = unit(np.roll(P, -1, 0)-P) if closed else unit(np.diff(P, axis=0)); T = np.array([unit(d[i-1]+d[i]) if closed else unit(d[max(i-1, 0)]+d[min(i, n-2)]) for i in range(n)]); up = np.broadcast_to(A3(up), (n, 3)); X = unit(np.cross(up, T)); Y = np.cross(T, X); s = np.broadcast_to(scale, n); R = []
    for i in range(n):
        x0 = (X[i]*sec[:, :1]+Y[i]*sec[:, 1:])*s[i]; a, b = (d[i-1], d[i]) if closed else (d[max(i-1, 0)], d[min(i, n-2)]); k = b-a; l = np.linalg.norm(k); c = max(T[i]@b, .5); q = k/l if l > 1e-3 else V(0, 0, 0); R.append(P[i]+x0+q*(x0@q)[:, None]*(1/c-1))
    g = np.zeros((n-1+closed, len(sec)), int)+np.asarray(tags); return loft(R+[R[0]] if closed else R, cap and not closed, cap and not closed, g)
def bar(a, b, r, k=6, r1=None, cap=True): a, b = A3(a), A3(b); return sweep(circ(1, k, .5), [a, b], frame(b-a)[0], np.array([r, r if r1 is None else r1]), cap)
def hose(P, r=.009, k=7, n=6, ribs=0, up=(.3, .2, 1)):         # a bent line through P; ribs > 0 = length of one rib of a corrugated skin
    Q = spline(P, n, False); w = r
    if ribs: d = np.concatenate([[0], np.cumsum(length(np.diff(Q, axis=0)))]); s = np.linspace(0, d[-1], int(d[-1]/ribs)*2+1); Q = np.stack([np.interp(s, d, Q[:, i]) for i in range(3)], 1); w = np.where(np.arange(len(Q)) % 2, 1., .78)*r
    return sweep(circ(1, k), Q, up, w)
def bolt(r=.006, h=.004, k=5): return lathe([(r*.66, h), (r*1.04, -h*.3)], k, [1])
def disc(p, n, r, h, k=14, b=.004, hub=.45): return xf(lathe([(r*hub, h), (r*hub+.003, h-.004), (r-b*1.8, h-.004), (r-b*.8, h), (r-b*.2, h-b*.8), (r, h-b*2), (r, -h)], k, [0, 2, 0, 1, 1, 0]), p, *frame(n))
def limb_loft(B, L, tags=0, cap0=True, cap1=True, c=.30, n=1):  # a housing round a limb: L = [(metres along, half width sideways, half width forward[, side, fwd])], corners cut by c
    R = [];
    for q in L: z, rx, ry = q[:3]; s, f = (q[3], q[4]) if len(q) > 3 else (0, 0); o = rrect(rx, ry, min(rx, ry)*c*2 if c < .5 else min(rx, ry)*.999, n); R.append(B.a+B.z*z+B.s*(s+o[:, :1])+B.f*(f+o[:, 1:]))
    m = loft(R, cap0, cap1, tags); return m if np.cross(B.s, B.f)@B.z > 0 else turned_over(m)
def limb_ring(B, z0, z1, r, th, k=14, b=.002, sx=1., sy=1.): return xf(lathe([(r-th, z1), (r-b, z1), (r, z1-b), (r, z0+b), (r-b, z0), (r-th, z0)], k, [0, 1, 0, 1, 0], False), B.a, B.s, B.f, B.z, (sx, sy, 1.))
def noise(p):                                                  # smooth value noise 0..1 on 3D points
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p-i; f = f*f*(3-2*f); r = 0
    for c in range(8): o = np.array([c >> 2&1, c >> 1&1, c&1]); q = i+o; r = r+np.mod(np.sin(q[:, 0]*127.1+q[:, 1]*311.7+q[:, 2]*74.7)*43758.5453, 1)*np.prod(np.where(o, f, 1-f), 1)
    return r

# ---------------------------------------------------------------- the figure
class Suit(Figure):
    def m(F, k): return F.M[k] if isinstance(k, str) else k
    def hard(F, m, mats, w, mirror=False, name='part', angle=38, wear=.5, ao=True, seed=0, grain=34.):
        """Adds a raw mesh. mats = one name, or (face, edge, side). `wear` 0..1 = how much of the edge is rubbed to the edge material; the rest of the edge keeps the face colour."""
        v, t, tag = m; mats = [mats]*3 if isinstance(mats, (str, int)) else list(mats)+[mats[0]]*(3-len(mats)); tag = tag.copy(); e = tag == 1; w = {w: 1} if isinstance(w, str) else w
        if e.any() and mats[1] != mats[0]: q = noise(v[t[e]].mean(1)*grain+seed*7.3); tag[np.where(e)[0][q > wear]] = 0
        if mats[2] == mats[0]: tag[tag == 2] = 0
        if mats[1] == mats[0]: tag[tag == 1] = 0
        v, t, n, g = auto((v, t, tag), angle)
        for k in np.unique(g): s = g[t[:, 0]] == k; i, j = np.unique(t[s], return_inverse=True); F.put(v[i], j.reshape(-1, 3), n[i], F.m(mats[min(k, 2)]), w, mirror, ao, name)
    def plate(F, outline, mats, w=None, mirror=False, name='plate', wear=.45, seed=0, **k):
        """A crisp plate that follows the body (hero_cast.panel); its bevel is worn here and there."""
        v, t, n = hc.panel(*outline, **k); mats = [mats]*3 if isinstance(mats, (str, int)) else list(mats)+[mats[0]]*(3-len(mats)); L = len(v); e = next(e for e in range(3, len(t)//4+1) if t[-4*e:].min() >= L-4*e and t[:-4*e].max() < L-4*e); T, be, wa = t[:-4*e], t[-4*e:-2*e], t[-2*e:]; q = noise(v[be].mean(1)*30+seed*5.1); w = w or F.body_w
        for tt, mm in ((T, mats[0]), (be[q > wear], mats[0]), (be[q <= wear], mats[1]), (wa, mats[2])):
            if len(tt): i, j = np.unique(tt, return_inverse=True); F.put(v[i], j.reshape(-1, 3), n[i], F.m(mm), w, mirror, True, name)
    def trunk(F, q, mats, g=.005, r=.0026, mirror=True, w=None, name='plate', **k):      # corners (degrees from the front, height); a third value keeps a corner sharp
        f = hs.trunk([r_ for d in q for r_ in ([hs.tdeg([d[:2]])[0]]*2 if len(d) > 2 else hs.tdeg([d]))], g, r); F.plate(f.outline, mats, w, mirror, name, r=r, **k)
    def limb(F, B, d, R, q, mats, g=.005, r=.0026, w=None, mirror=True, name='plate', soft=False, gap=.025, edge=.018, **k): f = hs.limb(B, d, R, q if soft else [p for a in q for p in (a, a)], g); F.plate(f.outline, mats, w, mirror, name, r=r, gap=gap, edge=edge, **k)
    def body(F, m, **k): sl.base(F, F.m(m), **k)
    def gloves(F, m, g=.0015): sl.gloves(F, F.m(m), g)
    def boots(F, m, sole, g=.0070, top=.160): sl.boots(F, F.m(m), F.m(sole), g, top)
    def boot_w(F): return lambda v: hc.boot_w(F, v)
    def sculpt(F, name, f, m, box_, step, tris, w, mirror=False, hard=False): F.add(name, f, F.m(m), box_, step, tris, w, mirror=mirror, hard=hard)
    # ---- things laid on what is already there
    def tree(F):
        if F.__dict__.get('_bvh', (0, None))[0] != len(F.buf):
            from mathutils.bvhtree import BVHTree
            b = np.cumsum([0]+[len(q[0]) for q in F.buf]); F._bvh = (len(F.buf), BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf]).tolist(), np.concatenate([q[1]+k for q, k in zip(F.buf, b)]).tolist()))
        return F._bvh[1]
    def on(F, p, n, far=.06):                                  # the outermost finished surface met when coming in from p + n*far: point, normal
        from mathutils import Vector
        n = unit(n); h = F.tree().ray_cast(Vector(A3(p)+n*far), Vector(-n), far*2.2); return (None, None) if h[0] is None else (V(*h[0]), (lambda q: q if q@n > 0 else -q)(V(*h[1])))
    def bolts(F, L, m, w, mirror=False, r=.0055, h=.0036, k=6, name='bolt', far=.06):
        G = [xf(bolt(r, h, k), q, *frame(a)) for q, a in [F.on(p, n, far) for p, n in L] if q is not None]
        if G: F.hard(cat(*G), m, w, mirror, name)
    def line(F, P, N, width, m, w, mirror=False, lift=.0010, h=.0012, taper=False, name='line', far=.06):      # a strip pressed onto the finished surface
        P, N = A3(P), np.broadcast_to(A3(N), np.shape(P)); Q = []
        for p, n in zip(P, N): q, a = F.on(p, n, far); Q.append((p, unit(n)) if q is None else (q, a))
        A, B = map(np.array, zip(*Q)); B = unit(B+unit(N)*.6); F.ribbon(A+B*lift, B, np.broadcast_to(width, len(A)).astype(float), h, F.m(m), w, mirror=mirror, taper=taper, name=name)
    def chips(F, names, n, m, size=.006, seed=1):
        """Bare spots: small ragged flakes scattered over finished plates."""
        rng = np.random.default_rng(seed); src = [q for q in F.buf if q[6] in names]; ar = [length(np.cross(q[0][q[1][:, 1]]-q[0][q[1][:, 0]], q[0][q[1][:, 2]]-q[0][q[1][:, 0]])) for q in src]; tot = np.array([a.sum() for a in ar]); pick = rng.choice(len(src), n, p=tot/tot.sum())
        for s in np.unique(pick):
            v, t, nn, _, w, *_ = src[s]; k = (pick == s).sum(); T = t[rng.choice(len(t), k, p=ar[s]/ar[s].sum())]; b = rng.dirichlet((.55, .55, .55), k); P = (v[T]*b[..., None]).sum(1); N = unit((nn[T]*b[..., None]).sum(1)); Vv, Tt, Nn, Ww, o = [], [], [], [], 0
            for p, a, tr in zip(P, N, T):
                X, Y, _ = frame(a, rng.normal(size=3)); c = rng.integers(4, 7); an = np.sort(rng.random(c))*2*np.pi; r = size*rng.uniform(.25, 1)*rng.uniform(.4, 1, c); st = rng.uniform(1, 2.6); Vv.append(p+a*.0009+X*(np.cos(an)*r*st)[:, None]+Y*(np.sin(an)*r/st)[:, None]); Nn.append(np.tile(a, (c, 1))); Tt += [(o, o+i, o+i+1) for i in range(1, c-1)]; Ww.append(np.tile(w[tr[0]], (c, 1))); o += c
            Vv, Nn, Tt = np.concatenate(Vv), np.concatenate(Nn), np.array(Tt); F.buf.append((Vv, orient(Vv, Tt, Nn), Nn, F.m(m), np.concatenate(Ww), False, 'chip'))
    def thin(F, names=('suitq',), reach=.034):                 # drops what lies wholly under other parts that move with it
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        over = [q for q in F.buf if q[6] not in names and q[6] != 'chip']; b = np.cumsum([0]+[len(q[0]) for q in over]); VV, TT, WW = np.concatenate([q[0] for q in over]), np.concatenate([q[1]+k for q, k in zip(over, b)]), np.concatenate([q[4] for q in over]); tr = BVHTree.FromPolygons(VV.tolist(), TT.tolist()); was = now = 0
        for i, (v, t, n, m, w, ao, nm) in enumerate(F.buf):
            if nm not in names: continue
            hid = np.zeros(len(v), bool)
            for k in range(len(v)):
                h = tr.ray_cast(Vector(v[k]+n[k]*.0006), Vector(n[k]), reach); hid[k] = h[0] is not None and np.minimum(w[k], WW[TT[h[2]][0]]).sum() > .80
            keep = ~hid[t].all(1); was += len(t); now += keep.sum(); j, r = np.unique(t[keep], return_inverse=True); F.buf[i] = (v[j], r.reshape(-1, 3), n[j], m, w[j], ao, nm)
        print(f'   {F.id}: hidden parts of {names} dropped, {was} -> {now} triangles', flush=True)
    def finish(F, far=2400):
        # hidden parts go in cull(), by looking
        F._full = [tuple(q) for q in F.buf]; F.cull(); sl.save(F, finishes=[(F.title, {})]+list(F.looks.items()), sockets=F.sock, moves=F.mv, far=F.__dict__.get('far', far), skip=('chip', 'bolt'))
def suit(id, title, pal, extras=(), looks=None, moves=None, sockets=None, links=None):
    """extras = (name, parent, position), a parent first. looks = {finish: {palette name: colour or changes}}, two of them besides the first."""
    F = sl.figure(id, pal, [(n, p, tuple(q)) for n, p, q in extras]); F.__class__ = Suit; F.title, F.looks, F.M = title, looks or {}, {p['name']: i for i, p in enumerate(pal)}; r = lambda a: np.round(A3(a), 4).tolist(); F.meta = dict(title=id.replace('suit_', '').capitalize(), links=links or [])
    F.mv = {k: {**m, 'axis': r(m['axis'])} for k, m in (moves or {}).items()}; F.sock = {k: [b, r(o)] for k, (b, o) in (sockets or {}).items()}; return F
# ---------------------------------------------------------------- palette
def P_(name, color, rough, metal=0., emit=(0, 0, 0), kind=None): d = mat(name, color, rough, metal, emit); kind and d.update(kind=kind); return d
paint = lambda n, c, r=.42: P_(n, c, r, 0, kind='gloss'); steel = lambda n, c=(.30, .31, .32), r=.34: P_(n, c, r, .92, kind='metal'); fabric = lambda n, c, r=.88: P_(n, c, r, kind='cloth'); weave = lambda n, c, r=.62: P_(n, c, r, kind='suit'); lamp = lambda n, c, e: P_(n, c, .35, 0, e, kind='light'); glass = lambda n, c=(.006, .008, .010), r=.07: P_(n, c, r, kind='glass')
# ---------------------------------------------------------------- shapes several suits use
def head_ring(y, x, zf, zb, n=20, sq=2.4):                     # one level of a helmet in head space, squarer as sq grows; starts at the front, runs to his left
    a = np.arange(n)/n*2*np.pi; s, c = np.sin(a), np.cos(a); r = (np.abs(s)**sq+np.abs(c)**sq)**(-1/sq); return HO+np.stack([s*r*x, 0*a+y, c*r*np.where(c > 0, zf, zb)], 1)
def helm(F, L, n, sq, win, mats, other={}, name='helm', wear=.35, turn=0, edge=.0105):      # levels from chin to crown; win = {gap: half angle of the glass}; other = {gap: material}; low gaps are edges
    a = (np.degrees(np.arange(n)/n*2*np.pi)+180/n+180) % 360-180; R = [head_ring(*l[:4], n=n, sq=l[4] if len(l) > 4 else sq) for l in L]; g = np.zeros((len(L)-1, n), int)
    for i in range(len(L)-1): g[i] = 1 if abs(L[i][0]-L[i+1][0]) < edge and i not in win else 0
    for i, w in win.items(): g[i][np.abs(a) < w] = 2
    m = loft(R, True, 0, g); own = np.concatenate([np.full(2*n, i) for i in range(len(L)-1)]+[np.full(n, 0), np.full(n, len(L)-2)]); tag = m[2].copy(); tag[-2*n:-n] = 0
    for i, mm in list(other.items())+[(None, None)]:
        s = own == i if i is not None else ~np.isin(own, list(other))
        if s.any(): F.hard((m[0], m[1][s], tag[s]), (mm, mats[1], mats[2]) if mm else mats, 'head', name=name, wear=wear)
def hipband(y, hh_, g, n=48):                                  # an even band round the hips
    a = np.arange(n)/n*2*np.pi; row = lambda dy, g_: (lambda P: P+normals(FORM, P, .004)*g_)(hs.TF.hit(np.stack([a*hs.TF.R, 0*a+y+.016*np.sin(a)**2-.010*np.cos(a)+dy-.9], 1), FORM, .235)); return hc.rings([row(hh_, -.001), row(hh_, g-.003), row(hh_-.003, g), row(-hh_+.003, g), row(-hh_, g-.003), row(-hh_, -.001)])
def toecap(g):                                                 # a hard cap over the front of the foot
    f = hs.LG(g); R = []
    for z in (.098, .125, .160, .190, .212):
        a = np.radians(np.linspace(-90, 90, 9)); c = V(AN[0]+(z-AN[2])*.075, .012, z); d = np.stack([np.sin(a), np.cos(a), 0*a], 1); r = np.full(9, .16)
        for _ in range(60): r = np.maximum(r-np.maximum(f(c+d*r[:, None]), 1e-6)*.8, 0)
        R.append(c+d*r[:, None])
    e = R[-1]*.55+V(R[-1][:, 0].mean(), .012, .212)*.45+V(0, 0, .011); return outward(loft(R+[e], False, 0, [1]+[0]*3+[1], closed=False), V(AN[0]+.012, .0, .13))

# ---------------------------------------------------------------- stiffer bodies: a torso without muscles, heavy cloth with folds, real boots
def barrel(chest=(.172, .150, .118), cr=.075, belly=(.140, .190, .106), hip=(.160, .095, .122), k=.07, cy=1.385, extra=()):      # what a stiff shell sits on; half sizes
    return union(rbox((0, cy, -.022), chest, cr), ellipsoid((0, 1.130, -.014), belly), ellipsoid((0, .985, -.014), hip), cone((-.150, 1.490, -.026), (.150, 1.490, -.026), .062), *extra, k=k)
def _shell(F, q, mats, g=.008, r=.0035, mirror=True, w=None, name='shell', far=.32, base=None, gap=.034, edge=.022, **k):
    """A plate round the trunk like F.trunk, but on the stiff form F.T and without bending with the arms. Corners (degrees from the front, height[, 1 = sharp])."""
    o = spline([r_ for d in q for r_ in ([hs.tdeg([d[:2]])[0]]*2 if len(d) > 2 else hs.tdeg([d]))], 8); base = base or F.__dict__.get('P') or F.T; F.plate((o, lambda q: hs.TF.hit(q, base, far), g, base), mats, w or F.core_w, mirror, name, r=r, gap=gap, edge=edge, **k)
def _core_w(F, v): W = np.zeros((len(v), len(F.bones))); F.spine_w(v, np.ones(len(v)), W); return W
Suit.shell = _shell; Suit.core_w = _core_w
def wrinkle(c, d, spread, amp, freq, tilt=1.6, seed=0., side=None):      # soft folds round an axis: how far the cloth is pushed out at p
    c, d = A3(c), unit(d); X, Y, _ = frame(d, (0, 0, 1))
    def h(p): q = p-c; t = q@d; a = np.arctan2(q@Y, q@X); s = np.sin(freq*t+tilt*np.cos(a+seed)+.9*np.sin(2*a+seed*2)+.6*np.sin(3*a-seed)); return amp*np.exp(-(t/spread)**2)*(np.sign(s)*np.abs(s)**.8*.6+.4*s)*(1 if side is None else .35+.65*np.clip(np.cos(a-side), 0, 1))
    return h
def _trousers(F, m, g=.014, lo=.17, hi=1.03, tris=3400, folds=1., name='trousers', loose=.012):
    """Heavy cloth from the waist to the boot, over both legs."""
    kn = [wrinkle(KN*k+V(0, .02, 0), Y_, .075, .0050*folds, 95, seed=s) for k, s in ((V(1, 1, 1), .4), (MIRROR, 2.1))]; an = [wrinkle(V(AN[0]*k, lo+.055, AN[2]), Y_, .060, .0075*folds, 105, seed=s) for k, s in ((1, 1.), (-1, 2.4))]; hp = [wrinkle(V(HI[0]*k, .900, 0), (.35*k, 1, -.2), .050, .0045*folds, 90, seed=s) for k, s in ((1, .2), (-1, 1.9))]
    def f(p):
        y = p[..., 1]; s = p[..., 0] >= 0; e = g+loose*np.interp(y, [.15, .28, .50, .62, .90], [1, .9, .55, .35, 0]); q = np.abs(p[..., 0]); d = np.maximum(FORM(p), q-.27)-e
        w = sum(np.where(s, a(p), b(p)) for a, b in (kn, an, hp)); return np.maximum(d-w, np.maximum(lo-y, y-hi))*.8
    F.sculpt(f'{name}_{g*1e3:.0f}_{folds*10:.0f}_{lo*100:.0f}_{hi*100:.0f}', f, m, ((-.30, lo-.02, -.22), (.30, hi+.02, .22)), .0085 if QUICK else .0062, tris, F.body_w)
MIRROR = V(-1, 1, 1)
def _sleeves(F, m, g=.012, folds=1., end=.86, tris=1500, name='sleeve'):
    el = wrinkle(EL, UA.z+FA.z, .070, .0048*folds, 100, seed=.7); up_ = wrinkle(UA.at(.45), UA.z, .10, .0022*folds, 80, seed=1.7)
    def f(p): return np.maximum(hs.ARM(p)-g-.006*np.clip(1-np.abs((p-EL)@unit(UA.z+FA.z))/.12, 0, 1)-el(p)-up_(p), np.maximum(np.maximum((p-FA.at(end))@FA.z, -(p-UA.at(.02))@UA.z-.03), .172-p[..., 0]-2*np.maximum(p[..., 1]-1.43, 0)))*.85
    F.sculpt(f'{name}_{g*1e3:.0f}_{folds*10:.0f}_{end*100:.0f}b', f, m, ((.12, .98, -.16), (.62, 1.64, .16)), .0080 if QUICK else .0060, tris, F.body_w, mirror=True)
Suit.trousers, Suit.sleeves = _trousers, _sleeves
# ---- boots: a last built from simple forms, a cut sole under it
FU = unit(V(TOE[0]-AN[0], 0, TOE[2]-AN[2])); FS_ = V(FU[2], 0, -FU[0]); F0 = V(AN[0], 0, AN[2]); fp = lambda s, y, u: F0+FS_*s+FU*u+V(0, y, 0)
def last(g=.004, sq=.030, top=.22, shaft=.058, toe=1., ln=0.):        # g = how much larger than the foot, sq = corner radius, small = blocky
    R = np.stack([FS_, Y_, FU], 1); bx = lambda s, y, u, h: (lambda f_: lambda p: f_((p-fp(s, y, u))@R))(rbox((0, 0, 0), np.array(h)+g, sq)); f = union(bx(.004, .040, .128+ln/2, (.047*toe, .034, .070+ln/2)), bx(.002, .052, .030, (.040, .048, .070)), bx(0, .055, -.020, (.041, .052, .048)), cone(fp(0, .085, -.006), SN.b+(SN.a-SN.b)*((top+.05-AN[1])/(KN[1]-AN[1])), .046+g, shaft+g), k=.030); return both(both(f, lambda p: p[..., 1]-top-.10*(p[..., 2]+.03), .003), lambda p: .020-p[..., 1], .003)
def _boot(F, m, sole_, L, key, tris=900, wide=1.10, long_=1.06, thick=0.):
    F.sculpt('boot_'+key, L, m, ((.03, -.0, -.20), (.27, .52, .28)), .0062 if QUICK else .0045, tris, F.boot_w(), mirror=True); v, t, n = hc.tread(); c = fp(.003, 0, .066); q = v-c; s, u = q@FS_, q@FU; v = c+FS_*(s*wide)[:, None]+FU*(u*long_)[:, None]+Y_*(q[:, 1]*(1+thick))[:, None]; F.put(v, t, n, F.m(sole_), F.boot_w(), True, name='sole')
def _bootplate(F, L, q, mats, g=.004, r=.003, name='bootplate', heel=False, **k):      # corners (arc, along) over the instep, or (arc, height) round the heel
    fr = hs.HEEL if heel else hs.INST; F.plate((spline([p for a in q for p in (a, a)], 4), lambda u: fr.hit(u, L, .20), g, L), mats, F.boot_w(), True, name, r=r, **k)
Suit.boot, Suit.bootplate = _boot, _bootplate
def path_w(F, P, stops):                                       # weights that run from bone to bone along a line: stops = [(0, {bone: 1}), (1, {bone: 1})]
    P = A3(P); d = np.concatenate([[0], np.cumsum(length(np.diff(P, axis=0)))]); d /= d[-1]; T = np.array([s for s, _ in stops]); R = np.concatenate([F._row(1, w) for _, w in stops])
    def w(v): i = ((v[:, None]-P[None])**2).sum(-1).argmin(1); return np.stack([np.interp(d[i], T, R[:, k]) for k in range(R.shape[1])], 1)
    return w
def _hose(F, P, r, m, stops, mirror=False, ribs=0, k=7, n=5, name='hose', ends=None):
    F.hard(hose(P, r, k, n, ribs), m, path_w(F, spline(P, n, False), stops), mirror, name, angle=60)
    if ends:
        for i, (a, b) in enumerate(((P[0], P[1]), (P[-1], P[-2]))): F.hard(xf(lathe([(r*1.38, .016), (r*1.5, .012), (r*1.5, .002), (r*1.15, -.004)], 7, [1, 0, 0]), a, *frame(A3(b)-A3(a))), ends, stops[0 if i == 0 else -1][1], mirror, 'fitting')
Suit.hose = _hose
def ring_path(y, base, g, n=40, tilt=0.):                      # points and outward normals of a closed line round the trunk
    a = np.arange(n)/n*2*np.pi; P = hs.TF.hit(np.stack([a*hs.TF.R, y+tilt*np.sin(a)-.9+0*a], 1), base, .32); N = unit((P-V(0, 0, -.015))*V(1, 0, 1)); return P+N*g, N

def pouch(F, a, y, h, m, trim, base=None, g=.010, w=None, d=.022):      # a flat bag on the trunk: a = degrees from the front, h = half sizes across and up
    base = base or F.T; p = hs.TF.hit(np.array([hs.tdeg([(a, y)])[0]]), base, .32)[0]; n = V(np.sin(a*DEG), 0, np.cos(a*DEG)); X = np.cross(Y_, n); c = p+n*(g+d*.5); w = w or 'hips'
    F.hard(xf(box((h[0], h[1], d*.5), .006), c, X, Y_, n), m, w, name='pouch', wear=0); F.hard(xf(prism([(-h[0]-.003, -.006), (h[0]+.003, -.006), (h[0]+.003, h[1]+.004), (-h[0]-.003, h[1]+.004)], 0, .005, .002), c+n*d*.5, X, Y_, n), trim, w, name='pouch', wear=.3)
    F.hard(xf(bolt(.0060, .004, 8), c+n*(d*.5+.005)+V(0, .006, 0), X, Y_, n), trim, w, name='pouch')
Suit.pouch = pouch
def strap(F, P, m, wd=.018, th=.0045, w=None, base=None, g=.012, name='strap', mirror=False, k=6):      # webbing laid over a stiff shell; P = (degrees, height)
    base = base or F.__dict__.get('P') or F.T; Q = hs.TF.hit(spline([hs.tdeg([p])[0] for p in P], k, False), base, .32); N = normals(base, Q); F.hard(sweep([(wd, -th), (wd, th), (-wd, th), (-wd, -th)], Q+N*g, N), m, w or F.core_w, mirror, name, angle=50)
Suit.strap = strap

def boot_cap(F, L, u0, m, g=.007, key='cap', tris=420, y0=.030, top=.2, slope=.35, u1=1.):      # a hard cap: the boot form a little larger, cut off across the foot
    cut = lambda p: np.maximum(np.maximum(u0+slope*(p[..., 1]-.06)-(p-F0)@FU, (p-F0)@FU-u1), np.maximum(y0-p[..., 1], p[..., 1]-top)); F.sculpt('cap_'+key, lambda p: np.maximum(L(p)-g, cut(p)), m, ((.02, .0, -.20), (.30, .40, .30)), .0058 if QUICK else .0042, tris, F.boot_w(), mirror=True)
Suit.boot_cap = boot_cap
def ring_bolts(F, B, z, r, n, m, w, mirror=True, a0=0., br=.0055, sx=1., sy=1., name='bolt'):      # bolts round a limb, found by looking inward
    a = (np.arange(n)+a0)/n*2*np.pi; F.bolts([(B.a+B.z*z+(B.s*np.cos(t)*sx+B.f*np.sin(t)*sy)*r, B.s*np.cos(t)+B.f*np.sin(t)) for t in a], m, w, mirror, br, .0034, name=name, far=.07)
Suit.ring_bolts = ring_bolts

def cull(F, views=34, px=1100, span=2.35):
    """Drops every triangle that no camera ever sees: the figure is drawn from all round in several poses and with its moving parts open, and what never fills a pixel goes."""
    import look
    P, T, W = np.concatenate([q[0] for q in F.buf]), [], np.concatenate([q[4] for q in F.buf]); b = np.cumsum([0]+[len(q[0]) for q in F.buf]); T = np.concatenate([q[1]+k for q, k in zip(F.buf, b)]).astype(np.int32); own = np.concatenate([np.full(len(q[1]), i) for i, q in enumerate(F.buf)]); W = W/W.sum(1, keepdims=True); seen = np.zeros(len(T), bool); sets = [P]
    f = HERE_+'/../poses.json'; J = json.load(open(f)) if os.path.exists(f) else {}; n = len(F.bones); I4 = np.eye(4)
    for k, m in J.items():
        if k.split('.')[0] == F.id and len(m) == 16*n and not k.endswith('.rest'): M = np.array(m).reshape(-1, 4, 4).transpose(0, 2, 1); Mv = np.einsum('vb,bij->vij', W, M); sets.append(np.einsum('vij,vj->vi', Mv[:, :3, :3], P)+Mv[:, :3, 3])
    if F.mv:
        from mathutils import Matrix, Vector
        for q in (1, .5, -1):
            G = {}
            for i, nme in enumerate(F.bones):
                L = I4; mv = F.mv.get(nme)
                if mv:
                    j = A3(F.J[nme]); a = A3(mv['axis'])
                    if mv.get('slide'): L = I4.copy(); L[:3, 3] = unit(a)*mv['open']*q
                    else: R = np.array(Matrix.Rotation(mv['open']*q, 3, Vector(a))); L = I4.copy(); L[:3, :3] = R; L[:3, 3] = j-R@j
                p = F.parent[i] if isinstance(F.parent, (list, tuple)) else F.parent[nme]; G[nme] = (G[p] if p in G else I4)@L
            M = np.array([G[x] for x in F.bones]); Mv = np.einsum('vb,bij->vij', W, M); sets.append(np.einsum('vij,vj->vi', Mv[:, :3, :3], P)+Mv[:, :3, 3])
    rng = np.random.default_rng(5); g = np.pi*(3-np.sqrt(5))
    for s_, Q in enumerate(sets):
        c = (Q.max(0)+Q.min(0))/2; sp = max(span, np.linalg.norm(Q.max(0)-Q.min(0))*1.02); nv = views if s_ == 0 else views//2
        for i in range(nv):
            y = 1-2*(i+.5)/nv; a = g*i+s_*1.3; d = unit(V(np.sqrt(1-y*y)*np.cos(a), y*.96, np.sqrt(1-y*y)*np.sin(a))+rng.normal(size=3)*.05); X, Y, Z = frame(d, (.1, 1, .05)); q = Q-c; v = np.stack([(q@X/sp+.5)*px, (q@Y/sp+.5)*px, -(q@Z)], 1); _, I, _, _ = look.rast(v, T, px, px); seen[np.unique(I[I >= 0])] = True
    was = len(T); new = []; seen |= np.array([q[6] in F.__dict__.get('keep', ()) for q in F.buf])[own]
    for i, q in enumerate(F.buf):
        t = q[1][seen[own == i]]
        if len(t): j, r = np.unique(t, return_inverse=True); new.append((q[0][j], r.reshape(-1, 3), q[2][j], q[3], q[4][j], q[5], q[6]))
    F.buf[:] = new; F.lighten(F.__dict__.get('light', {})); new = [weldn(q) for q in F.buf]; F.buf[:] = new; nt, nvx = sum(len(q[1]) for q in new), sum(len(q[0]) for q in new); print(f'   {F.id}: never seen from outside dropped, {was} -> {nt} triangles, {nvx} vertices, about {(nt*12+nvx*28)/1e3:.0f} KB ({len(sets)} poses)', flush=True)
Suit.cull = cull; HERE_ = os.path.dirname(os.path.abspath(__file__))

def weldn(q, angle=40):                                         # one vertex where several lie on one spot with nearly the same normal
    v, t, n, m, w, ao, nm = q; k, j = np.unique(np.round(v/2e-5).astype(np.int64), axis=0, return_inverse=True); j = j.reshape(-1); o = np.argsort(j, kind='stable'); c = np.cos(angle*DEG); to = np.arange(len(v)); N = n.copy(); st = np.flatnonzero(np.r_[True, np.diff(j[o]) > 0, True])
    for a, b in zip(st[:-1], st[1:]):
        if b-a < 2: continue
        reps = []
        for i in o[a:b]:
            for r in reps:
                if n[i]@n[r] > c: to[i] = r; N[r] = N[r]+n[i]; break
            else: reps.append(i)
    u, r = np.unique(to[t], return_inverse=True); return v[u], r.reshape(-1, 3), unit(N[u]), m, w[u], ao, nm

def disc2(p, n, r, h, k=12, b=.004): return xf(lathe([(r*.40, h), (r*.44, h-.003), (r-b, h-.003), (r, h-b-.003), (r, -h)], k, [0, 0, 1, 0]), p, *frame(n))
def lighten(F, parts):                                         # {name start: share kept} for soft parts
    for i, q in enumerate(F.buf):
        for k, s in parts.items():
            if q[6].startswith(k) and len(q[1]) > 40: F.buf[i] = _light(q, int(len(q[1])*s))
Suit.lighten = lighten
def _light(q, n):
    v, t, nn, m, w, ao, nm = q; from scipy.spatial import cKDTree; P, T = sl._decimate(*sl.weld(v, t, 1e-4), n); i = cKDTree(v).query(P, k=3)[1]; N = unit(nn[i].sum(1)); return P, orient(P, T, N), N, m, w[i[:, 0]], ao, nm

def gorget(F, mats, lv=((1.520, .165, .125, .120), (1.545, .158, .120, .118), (1.605, .118, .104, .112), (1.612, .114, .100, .108), (1.605, .106, .092, .100), (1.570, .102, .090, .094)), tags=(0, 0, 1, 1, 2), n=16, w=None, name='gorget', wear=.3, cz=-.018):      # a collar round the neck: levels (height, half width, back, front)
    a = (np.arange(n)+.5)/n*2*np.pi; R = [np.stack([np.sin(a)*x, 0*a+y, np.cos(a)*np.where(np.cos(a) > 0, f, b)+cz], 1) for y, x, b, f in lv]; F.hard(loft(R, False, False, list(tags)), mats, w or {'chest': .8, 'neck': .2}, name=name, wear=wear)
Suit.gorget = gorget

# ---------------------------------------------------------------- the far version: one closed skin round everything, simplified, coloured from the near one
def _wrap(v, t, h=.0105):
    from scipy import ndimage as nd
    from skimage.measure import marching_cubes
    a = length(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]))/2; k = np.maximum(np.ceil(a/(h*h)*2.5).astype(int), 1); i = np.repeat(np.arange(len(t)), k); r = np.random.default_rng(1).random((len(i), 2)); s = np.sqrt(r[:, :1]); b = np.hstack([1-s, s*(1-r[:, 1:]), s*r[:, 1:]]); P = (v[t[i]]*b[..., None]).sum(1)
    lo = P.min(0)-6*h; n = np.ceil((P.max(0)+6*h-lo)/h).astype(int)+1; G = np.zeros(n, bool); q = np.round((P-lo)/h).astype(int); G[tuple(q.T)] = True; B = nd.binary_erosion(nd.binary_fill_holes(nd.binary_dilation(G, iterations=1)), iterations=1)|G
    d = nd.gaussian_filter(nd.distance_transform_edt(~B)-nd.distance_transform_edt(B), .65); V_, T_, _, _ = marching_cubes(d.astype(np.float32), .42); return V_*h+lo, T_[:, ::-1], P, i
def far_wrap(F, n, skip=()):
    from scipy.spatial import cKDTree
    src = [q for q in F.__dict__.get('_full', F.buf) if q[6] not in tuple(skip)+('line', 'tick', 'piping', 'quilt', 'zip', 'brow', 'strip', 'belt', 'loop', 'hoop')]; ex = {F.bones.index(p) for p in F.free} if F.__dict__.get('free') else set(); G = {}
    for q in src: b = int(q[4].sum(0).argmax()); G.setdefault(b if b in ex else -1, []).append(q)
    out = []; ar = {k: sum(length(np.cross(q[0][q[1][:, 1]]-q[0][q[1][:, 0]], q[0][q[1][:, 2]]-q[0][q[1][:, 0]])).sum() for q in L) for k, L in G.items()}; tot = sum(ar.values())
    for k, L in G.items():
        P, N, M, W, T = sl._cat(L); v, t, S, i = _wrap(P, T, .0105 if k < 0 else .007); v, t = sl._decimate(*sl.weld(v, t, 1e-5), max(60, int(n*(ar[k]/tot)**.8 if k >= 0 else n*.95))); v, t = sl.weld(v, t, 1e-4)
        f = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])
        if (f*v[t].mean(1)).sum() < 0: t = t[:, ::-1]; f = -f
        fn = unit(f); vn = np.zeros_like(v); np.add.at(vn, t.reshape(-1), np.repeat(f, 3, 0)); vn = unit(vn); vn[length(vn) < .5] = Y_; o = unit(np.cross(P[T[i, 1]]-P[T[i, 0]], P[T[i, 2]]-P[T[i, 0]])); sn = N[T[i, 0]]; tree = cKDTree(S); c = v[t].mean(1); j = tree.query(c, k=8)[1]; sm = M[T[i, 0]]
        g = (sn[j]*fn[:, None]).sum(2); score = np.where(g > .2, 1., .05)*np.where(np.array([max(p['emit']) > 0 for p in F.palette])[sm[j]], 5., 1.)
        mt = np.array([np.bincount(sm[a], weights=w, minlength=len(F.palette)).argmax() for a, w in zip(j, score)]); vw = W[T[i[tree.query(v)[1]], 0]]
        lit = np.array([max(p['emit']) > 0 for p in F.palette])[sm]
        if lit.any(): d_, a_ = cKDTree(S[lit]).query(c); h_ = (d_ < .013)&((sn[lit][a_]*fn).sum(1) > .55); mt[h_] = sm[lit][a_][h_]
        for m in np.unique(mt): u, r = np.unique(t[mt == m], return_inverse=True); out.append((v[u], r.reshape(-1, 3), vn[u], int(m), vw[u]))
    return out
sl.far_of = far_wrap

# ---------------------------------------------------------------- coats
def jacket(F, m, g=.010, lo=1.0, hi=1.545, folds=1., tris=2200, key='a', base=None):      # a heavy jacket over the stiff form F.T
    b_ = base or F.T; base = lambda p: np.minimum(b_(p), FORM(p)+.007); w = [wrinkle((0, 1.085, -.014), Y_, .060, .0070*folds, 92, seed=.6), wrinkle((.13, 1.33, .02), (.5, 1, .2), .10, .0035*folds, 70, seed=1.5), wrinkle((-.13, 1.30, .02), (-.5, 1, .2), .10, .0035*folds, 70, seed=2.7)]
    F.sculpt(f'jacket_{key}', lambda p: np.maximum(base(p)-g-sum(q(p) for q in w), np.maximum(lo-p[..., 1], p[..., 1]-hi))*.85, m, ((-.30, lo-.03, -.26), (.30, hi+.03, .24)), .0085 if QUICK else .0065, tris, F.core_w)
def skirt_w(F, y0, y1, k=.8):
    def w(v): W = np.zeros((len(v), len(F.bones))); s = np.clip((y0-v[:, 1])/(y0-y1), 0, 1); s = s*s*(3-2*s)*k; l = np.clip(.5+v[:, 0]/.14, 0, 1); W[:, F.B['hips']] = 1-s; W[:, F.B['legL']] = s*l; W[:, F.B['legR']] = s*(1-l); return W
    return w
def skirt(F, m, lining, y0, y1, r0, r1, parts, folds=11, amp=.010, th=.0055, nh=7, step=9., hem=None, name='skirt', cz=-.014, w=None, wear=.3):
    """Hanging cloth round the hips. parts = [(from, to)] degrees from the front; r = (half width, front, back) above and below; both sides are drawn, the hem is a band."""
    for a0, a1 in parts:
        n = max(3, int(abs(a1-a0)/step)+1); a = np.radians(np.linspace(a0, a1, n)); t = np.append(np.linspace(0, .955, nh-1), 1.); A, Tt = np.meshgrid(a, t); e = Tt**1.2; rx = r0[0]+(r1[0]-r0[0])*e; rz = np.where(np.cos(A) > 0, r0[1]+(r1[1]-r0[1])*e, r0[2]+(r1[2]-r0[2])*e); f = np.sin(A*folds+.8*np.sin(3*A)+Tt*.5)*amp*Tt**1.1; c = lambda d: np.stack([np.sin(A)*(rx+f+d), y0+(y1-y0)*Tt+.012*np.sin(A*2+1)*Tt, np.cos(A)*(rz+f+d)+cz], 2)
        i = np.arange(n*nh).reshape(nh, n); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], 2).reshape(-1, 4); T_ = np.concatenate([q[:, :3], q[:, [0, 2, 3]]]); O, I = c(0), c(-th); g = np.zeros(len(T_), int); low = np.tile((np.repeat(np.arange(nh-1), n-1) == nh-2), 2)
        o = raw(O.reshape(-1, 3), T_, np.where(low, 1, 0) if hem else g); s = np.cross(o[0][o[1][:, 1]]-o[0][o[1][:, 0]], o[0][o[1][:, 2]]-o[0][o[1][:, 0]]); o = o if (s*(o[0][o[1]].mean(1)*V(1, 0, 1))).sum() > 0 else turned_over(o); inn = turned_over((I.reshape(-1, 3), o[1], np.full(len(T_), 2)))
        rim = lambda a_, b_: ringband(a_, b_, 1 if hem else 0, closed=False); ends = [outward(rim(O[-1], I[-1]), O[-1].mean(0)+V(0, .05, 0)), outward(rim(O[:, 0], I[:, 0]), O[:, 1].mean(0)), outward(rim(O[:, -1], I[:, -1]), O[:, -2].mean(0))]
        F.hard(cat(o, inn, *ends), (m, hem or m, lining), w or skirt_w(F, y0, y1), name=name, angle=52, wear=1)
def shape_ring(y, x, zf, zb, dy=0., n=24, sq=2.2, cz=0.):      # a head ring that slopes: dy = how much the front lies above the back
    R = head_ring(0, x, zf, zb, n, sq); c = np.cos(np.arange(n)/n*2*np.pi); y = np.broadcast_to(y, 3) if np.ndim(y) else (y, y, y); return R+np.stack([0*c, np.where(c > 0, y[1]+(y[0]-y[1])*c**2, y[1]+(y[2]-y[1])*c**2), 0*c+cz], 1)      # y = (front, side, back)
Suit.jacket, Suit.skirt = jacket, skirt

# ---------------------------------------------------------------- piping and padded rolls laid on finished surfaces
def laid(F, P, N, far=.06):
    P, N = A3(P), np.broadcast_to(A3(N), np.shape(P)); Q = []
    for p, n in zip(P, N): q, a = F.on(p, n, far); Q.append((p, unit(n)) if q is None else (q, a))
    A, B = map(np.array, zip(*Q)); return A, unit(B+unit(N))
def pipe(F, P, N, r, m, w, mirror=False, far=.06, k=5, lift=.4, name='piping', flat=1., scale=1., tags=0, wear=.3, closed=False):      # a round cord, or with flat > 1 a padded roll, on whatever lies there
    A, B = laid(F, P, N, far); sec = [(np.cos(a)*r*flat, np.sin(a)*r) for a in np.linspace(-.35, np.pi+.35, k+1)]; F.hard(sweep(sec, A+B*r*lift, B, scale, True, tags, closed), m, w, mirror, name, angle=62, wear=wear)
Suit.pipe = pipe
def on_trunk_path(q, k=6, base=None, g=0.): Q = hs.TF.hit(spline([hs.tdeg([p])[0] for p in q], k, False), base, .32); return Q+normals(base, Q)*g, normals(base, Q)

def worn_form(T, sink=.007, x=.185, k=.012):                    # the stiff form and, where it is larger, his body; no arms: what plates over a jacket lie on
    f = lambda p: np.maximum(FORM(p)+sink, np.abs(p[..., 0])-x)
    def g(p): a, b = T(p), f(p); h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
    return g
