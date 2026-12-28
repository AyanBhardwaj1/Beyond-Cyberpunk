"""Mesh kit for the machines in src/foes: rounded shells, plates, tubes and joints, all built from numbers.

Units metres, y up, +z is the front, +x the machine's left. A Model is a list of bones (name, pivot) and shapes glued to one bone each.
Limb segments are modelled hanging straight down (-y) from their pivot with their front at +z: rig.js turns them from there.
File: the cast format (16 byte header, 28 bytes a vertex, 32 bit index): position 3f, normal 3i8, ao u8, [material, wear, u, v] u8, [bone, 0, 0, 0] u8, weight [255, 0, 0, 0] u8.
"""
import numpy as np, math, struct
from collections import defaultdict
CORAL, CREAM, RUBBER, STEEL, DARK, GLASS, STRAP, HAZARD, STATE, EYE, BEACON, JOINT, HOLD, BELLY, STONE, SPARE = range(16)
TAU = math.tau
Q = [1.0]      # how finely round things are cut. The same script builds the near and the far model
def q_(n, least=3): return max(least, int(round(n*Q[0])))


class Shape:
    def __init__(s, P, T, m=0, uv=None):
        s.P = np.asarray(P, float).reshape(-1, 3); s.T = np.asarray(T, int).reshape(-1, 3); s.m = np.full(len(s.T), m) if np.isscalar(m) else np.asarray(m); s.uv = np.zeros((len(s.P), 2)) if uv is None else np.asarray(uv, float)
    def copy(s): return Shape(s.P.copy(), s.T.copy(), s.m.copy(), s.uv.copy())
    def move(s, x=0, y=0, z=0): s = s.copy(); s.P += (x, y, z); return s
    def scale(s, x, y=None, z=None):
        s = s.copy(); y = x if y is None else y; z = x if z is None else z; s.P *= (x, y, z)
        if x*y*z < 0: s.T = s.T[:, ::-1]
        return s
    def turn(s, ax, deg, about=(0, 0, 0)): s = s.copy(); a = np.asarray(about, float); s.P = (s.P-a)@rot(ax, deg).T+a; return s
    def paint(s, m): s = s.copy(); s.m[:] = m; return s
    def where(s, fn, m):
        """paint the faces whose middle passes fn(x, y, z)"""
        s = s.copy(); c = s.P[s.T].mean(1); k = fn(c[:, 0], c[:, 1], c[:, 2]); s.m = np.where(k, m, s.m); return s
    def __add__(s, o): return Shape(np.vstack([s.P, o.P]), np.vstack([s.T, o.T+len(s.P)]), np.concatenate([s.m, o.m]), np.vstack([s.uv, o.uv]))


def rot(ax, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def join(*l):
    o = l[0]
    for s in l[1:]: o = o+s
    return o
def ring(fn, n, a0=0): return join(*[fn(i).turn('y', a0+360*i/n) for i in range(n)])


def grid(P, closed_u=False, closed_v=False, flip=False):
    """P[v][u] -> shape. Faces look outwards when u runs counter-clockwise seen from outside and v upwards"""
    P = np.asarray(P, float); nv, nu = P.shape[:2]; T = []
    for j in range(nv if closed_v else nv-1):
        for i in range(nu if closed_u else nu-1):
            a, b, c, d = j*nu+i, j*nu+(i+1)%nu, ((j+1)%nv)*nu+(i+1)%nu, ((j+1)%nv)*nu+i; T += [(a, b, c), (a, c, d)]
    T = np.array(T); return Shape(P.reshape(-1, 3), T[:, ::-1] if flip else T)


class Loft:
    """A body of revolution that need not be round. rows: (y, rx, rz, e): half widths and how square (2 round, 5 nearly a box); optional ox, oz shift the middle"""
    def __init__(s, rows, smooth=True):
        s.r = np.array([tuple(r)+(0,)*(6-len(r)) if len(r) > 3 else tuple(r)+(2, 0, 0) for r in rows], float); s.smooth = smooth
    def row(s, y):
        r = s.r; y = np.clip(y, r[0, 0], r[-1, 0]); i = int(np.clip(np.searchsorted(r[:, 0], y)-1, 0, len(r)-2)); h = r[i+1, 0]-r[i, 0]; t = (y-r[i, 0])/h
        if not s.smooth: return r[i]+(r[i+1]-r[i])*t
        sl = lambda k: (r[min(k+1, len(r)-1)]-r[max(k-1, 0)])/(r[min(k+1, len(r)-1), 0]-r[max(k-1, 0), 0]); a, b = sl(i)*h, sl(i+1)*h; t2, t3 = t*t, t*t*t
        q = r[i]*(2*t3-3*t2+1)+a*(t3-2*t2+t)+r[i+1]*(3*t2-2*t3)+b*(t3-t2); q[0] = y; return q
    def at(s, th, y, off=0):
        """th in degrees from the front, towards the left"""
        def p(th, y):
            _, rx, rz, e, ox, oz = s.row(y); a = math.radians(th); c, q = math.sin(a), math.cos(a); k = (abs(c)**e+abs(q)**e)**(-1/e); return np.array([ox+max(rx, 0)*c*k, y, oz+max(rz, 0)*q*k])
        o = p(th, y)
        if off:
            d = p(th+1, y)-p(th-1, y); u = p(th, y+.004)-p(th, y-.004); n = np.cross(d, u); l = np.linalg.norm(n); o = o+n/l*off if l > 1e-12 else o
        return o
    def shape(s, ys=None, seg=40, m=0, cap=True, ths=None):
        ys = s.r[:, 0] if ys is None else ys; seg = q_(seg, 7); ths = np.arange(seg)*360/seg if ths is None else ths
        g = grid([[s.at(t, y) for t in ths] for y in ys], closed_u=True); n = len(ths)
        if cap:
            for j, up in ((0, False), (len(ys)-1, True)):
                c = g.P[j*n:(j+1)*n].mean(0); k = len(g.P); T = [(k, j*n+i, j*n+(i+1)%n) if up else (k, j*n+(i+1)%n, j*n+i) for i in range(n)]; g = Shape(np.vstack([g.P, c]), np.vstack([g.T, T]))
        return g.paint(m)
    def plate(s, th0, th1, y0, y1, h=.012, bevel=.007, corner=.35, m=0, nu=10, nv=8, round=3.4, rim=None):
        """A raised plate that follows the body, with rounded corners and a soft edge"""
        nu, nv = q_(nu, 3), q_(nv, 2); tc, yc, tw, yw = (th0+th1)/2, (y0+y1)/2, (th1-th0)/2, (y1-y0)/2; rad = np.linalg.norm(s.at(tc, yc)[[0, 2]]); hw = math.radians(tw)*rad
        us, vs = np.linspace(-1, 1, nu+1), np.linspace(-1, 1, nv+1); e = round
        def dom(u, v, inset):       # square to rounded square, then pulled in by `inset` metres
            k = max(abs(u), abs(v)); q = (abs(u)**e+abs(v)**e)**(1/e) if k > 0 else 1; f = k/q; x, y = u*f, v*f; return x*(1-inset/hw), y*(1-inset/yw)
        rings = []; per = [(u, -1) for u in us[:-1]]+[(1, v) for v in vs[:-1]]+[(u, 1) for u in us[:0:-1]]+[(-1, v) for v in vs[:0:-1]]; N = len(per)
        for off, ins in ((-.004, 0), (h*.55, 0), (h*.9, bevel*.35), (h, bevel)):
            rings.append([s.at(tc+tw*x, yc+yw*y, off) for x, y in (dom(u, v, ins) for u, v in per)])
        g = grid(rings, closed_u=True); q = len(g.P)
        inner = np.array([[s.at(tc+tw*x, yc+yw*y, h) for x, y in (dom(u*.999, v*.999, bevel) for u in us)] for v in vs]); f = grid(inner); out = g+f
        o = weld(out, 2e-4); o.m[:] = m
        if rim is not None: c = o.P[o.T].mean(1); lens = np.array([np.linalg.norm(x-s.at(0, x[1])) for x in c]); o.m[:len(g.T)] = rim
        return o


def weld(s, e=1e-5):
    k = np.round(s.P/e).astype(np.int64); _, first, inv = np.unique(np.hstack([k, np.round(s.uv*4096).astype(np.int64)]), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); T = inv[s.T]; ok = (T[:, 0] != T[:, 1])&(T[:, 1] != T[:, 2])&(T[:, 0] != T[:, 2]); return Shape(s.P[first], T[ok], s.m[ok], s.uv[first])
def lathe(prof, seg=32, m=0, closed=False, arc=360):
    """prof: (r, y) from the bottom outwards and up. m may be a function of (r, y)"""
    seg = q_(seg, 6); n = seg if arc == 360 else seg+1; a = np.radians(np.arange(n)*arc/seg); s = grid([[(r*math.sin(t), y, r*math.cos(t)) for t in a] for r, y in prof], closed_u=arc == 360, closed_v=closed)
    s.m = np.repeat([m(*((np.asarray(prof[i])+prof[(i+1)%len(prof)])/2)) for i in range(len(prof)-(not closed))], seg*2) if callable(m) else np.full(len(s.T), m); return weld(s)
def bend(p, r, n=3, closed=False):
    """round the corners of a 2d or 3d line"""
    n = q_(n, 1); p = [np.asarray(q, float) for q in p]; o = []; N = len(p)
    for i, q in enumerate(p):
        if not closed and i in (0, N-1): o.append(q); continue
        a, b = p[i-1]-q, p[(i+1)%N]-q; la, lb = np.linalg.norm(a), np.linalg.norm(b); k = min(r, la*.49, lb*.49); A, B = q+a/la*k, q+b/lb*k
        for t in np.linspace(0, 1, n+1): o.append(A*(1-t)**2+2*q*t*(1-t)+B*t*t)
    return o
def rbox(x, y, z, r, n=3, m=0):
    """a box with round edges, full sizes"""
    n = q_(n, 1); h = np.array([x, y, z])/2
    if Q[0] < .3 or h.min() < .013: h = h-r*.12; return weld(join(*[grid([[np.roll([sg*h[a], u*h[(a+1)%3], v*h[(a+2)%3]], a) for u in (-1, 1)] for v in (-1, 1)], flip=sg < 0) for a in range(3) for sg in (1, -1)])).paint(m)
    r = min(r, h.min()*.999); out = []
    for ax in range(3):
        u, v = (ax+1)%3, (ax+2)%3
        def ts(k): t = np.tan(np.linspace(math.pi/4, 0, n+1))*r; return np.concatenate([-(h[k]-r)-t, (h[k]-r)+t[::-1]])
        for sg in (1, -1):
            g = []
            for b in ts(v):
                row = []
                for a in ts(u): p = np.zeros(3); p[ax] = sg*h[ax]; p[u] = a; p[v] = b; c = np.clip(p, -(h-r), h-r); d = p-c; row.append(c+d/np.linalg.norm(d)*r)
                g.append(row)
            out.append(grid(g, flip=sg < 0))
    return weld(join(*out)).paint(m)
def tube(path, r, seg=8, m=0, closed=False, flat=1.0, up=None):
    """r: number or one per point. flat < 1 makes a strap"""
    seg = q_(seg, 3 if np.max(r) < .008 else 4); p = np.asarray(path, float); N = len(p); R = np.full(N, r) if np.isscalar(r) else np.asarray(r); t = np.zeros_like(p)
    for i in range(N): t[i] = p[(i+1)%N if closed else min(i+1, N-1)]-p[i-1 if closed or i else 0]
    t /= np.linalg.norm(t, axis=1)[:, None]; u = np.cross(t[0], up if up is not None else ([0, 1, 0] if abs(t[0][1]) < .9 else [0, 0, 1])); u /= np.linalg.norm(u); g = []
    for i in range(N):
        u = u-t[i]*(u@t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); g.append([p[i]+(u*math.cos(a)+w*math.sin(a)*flat)*R[i] for a in np.arange(seg)*TAU/seg])
    s = grid(g, closed_u=True, closed_v=closed)
    if not closed:
        for j, up_ in ((0, False), (N-1, True)): k = len(s.P); s = Shape(np.vstack([s.P, p[j]]), np.vstack([s.T, [(k, j*seg+i, j*seg+(i+1)%seg) if up_ else (k, j*seg+(i+1)%seg, j*seg+i) for i in range(seg)]]))
    return s.paint(m)
def rod(r, h, seg=20, b=.006, m=0, axis='y'):
    """a cylinder with soft edges round the origin"""
    s = lathe([(0, -h/2), (r-b, -h/2), (r-b*.3, -h/2+b*.3), (r, -h/2+b), (r, h/2-b), (r-b*.3, h/2-b*.3), (r-b, h/2), (0, h/2)], seg, m); return s if axis == 'y' else s.turn('z', 90) if axis == 'x' else s.turn('x', 90)
def ball(r, m=0, seg=20, rows=10, y0=-90, y1=90): rows = q_(rows, 4); return lathe([(r*math.cos(math.radians(a)), r*math.sin(math.radians(a))) for a in np.linspace(y0, y1, rows+1)], seg, m)
def shell(r0, r1, side, lo, hi, nu=20, nv=6, z=1.0):
    """a piece of a hollow ball in front of the origin: side degrees each way, lo to hi degrees up"""
    nu, nv = q_(nu, 6), q_(nv, 3)
    def g(r): return np.array([[(r*math.sin(t)*math.cos(p), r*math.sin(p), r*math.cos(t)*math.cos(p)*z) for t in np.radians(np.linspace(-side, side, nu+1))] for p in np.radians(np.linspace(lo, hi, nv+1))])
    I, O = g(r0), g(r1); return weld(join(grid(O), grid(I, flip=True), grid([I[0], O[0]]), grid([O[-1], I[-1]]), grid([O[:, 0], I[:, 0]]), grid([I[:, -1], O[:, -1]])))
def slab(pts, h, b=.006, m=0):
    """a convex outline in x, z, given counter-clockwise seen from above, made solid with soft edges"""
    p = np.asarray(pts, float); c = p.mean(0); d = p-c; l = np.linalg.norm(d, axis=1)[:, None]; q = lambda k, y: [(x, y, z) for x, z in c+d*(1-k/l)]
    rows = [q(b, -h/2), q(b*.3, -h/2+b*.3), q(0, -h/2+b), q(0, h/2-b), q(b*.3, h/2-b*.3), q(b, h/2)]; g = grid(rows, closed_u=True, flip=True); n = len(p)
    for j, up in ((0, False), (5, True)): k = len(g.P); g = Shape(np.vstack([g.P, (c[0], rows[j][0][1], c[1])]), np.vstack([g.T, [(k, j*n+(i+1)%n, j*n+i) if up else (k, j*n+i, j*n+(i+1)%n) for i in range(n)]]))
    return fix(g).paint(m)
def fix(s):
    """turn a closed shape right side out"""
    a, b, c = (s.P[s.T[:, i]] for i in range(3)); return s if (np.cross(b-a, c-a)*(a-s.P.mean(0))).sum() > 0 else Shape(s.P, s.T[:, ::-1], s.m, s.uv)
def limb(rows, seg=20, m=0):
    """a shell along -y. rows (distance down, rx, rz, e)"""
    return Loft([(-r[0],)+tuple(r[1:]) for r in rows[::-1]]).shape(seg=seg, m=m)


class Model:
    def __init__(s, name): s.name, s.bones, s.pivot, s.parts, s.decals = name, [], [], [], []
    def bone(s, name, x=0, y=0, z=0): s.bones.append(name); s.pivot.append((x, y, z)); return len(s.bones)-1
    def add(s, shape, bone, crease=38): s.parts.append((shape, s.bones.index(bone) if isinstance(bone, str) else bone, crease))
    def decal(s, cell, bone, o, d, up, w, h, n=(8, 5)):
        """prints atlas cell (u0, v0, u1, v1) on the surface of `bone` met from o along d"""
        s.decals.append((cell, s.bones.index(bone), np.asarray(o, float), np.asarray(d, float), np.asarray(up, float), w, h, n))
    def finish(s, rays=40, reach=.7, seed=3):
        from mathutils.bvhtree import BVHTree
        from mathutils import Vector
        V, Nn, Tt, Mm, Ed, UV, B = [], [], [], [], [], [], []; base = 0
        for cell, bi, o, d, up, w, h, (nx, ny) in s.decals:
            nx, ny = q_(nx, 2), q_(ny, 1)
            q = [(p.P, p.T, p.m) for p, b, _ in s.parts if b == bi]; P = np.vstack([a for a, _, _ in q]); off = np.cumsum([0]+[len(a) for a, _, _ in q]); T = np.vstack([t+off[i] for i, (_, t, _) in enumerate(q)]); M = np.concatenate([m for _, _, m in q]); tree = BVHTree.FromPolygons(P.tolist(), T.tolist()); d = d/np.linalg.norm(d); r = np.cross(up, -d); r /= np.linalg.norm(r); up = np.cross(-d, r); g, uv, mats = [], [], []
            for j in range(ny+1):
                for i in range(nx+1):
                    a, b = i/nx, j/ny; e = o+r*(a-.5)*w+up*(b-.5)*h; hit = tree.ray_cast(Vector(e), Vector(d)); assert hit[0] is not None, f'{s.name}: a print misses its surface'; g.append(np.array(hit[0])-d*.0016); uv.append((cell[0]+(cell[2]-cell[0])*a, cell[3]+(cell[1]-cell[3])*b)); mats.append(M[hit[2]])
            sh = grid(np.array(g).reshape(ny+1, nx+1, 3)); sh.uv = np.array(uv); s.parts.append((sh.paint(max(set(mats), key=mats.count)), bi, 80))
        for sh, bi, cr in s.parts:
            sh = weld(sh); P, T = sh.P, sh.T; a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; fn = np.cross(b-a, c-a); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-12; T, fn, ar, mt = T[ok], fn[ok], ar[ok], sh.m[ok]; fn = fn/ar[:, None]; cos = math.cos(math.radians(cr)); use = defaultdict(list)
            for f, t in enumerate(T):
                for k in range(3): use[t[k]].append((f, k))
            cn = np.zeros((len(T), 3, 3)); ce = np.zeros((len(T), 3)); mid = P[T].mean(1)
            for v, l in use.items():
                fs = np.array([f for f, _ in l]); N = fn[fs]; D = N@N.T; w = ar[fs]
                cv = 0.
                for i in range(len(fs)):       # how sharply the surface turns here, only where it bulges
                    m2 = mid[fs]-mid[fs[i]]; out = -(m2@N[i]); ln = np.linalg.norm(m2, axis=1)+1e-6; ang = np.arccos(np.clip(D[i], -1, 1)); q = np.where(out > 1e-5, ang/ln, 0); cv = max(cv, q.max())
                for i, (f, k) in enumerate(l): n = (N*(w*(D[i] > cos))[:, None]).sum(0); cn[f, k] = n/np.linalg.norm(n); ce[f, k] = np.clip((cv-14)/70, 0, 1)
            key = {}; 
            for f, t in enumerate(T):
                r = []
                for k in range(3):
                    n = np.round(cn[f, k]*127).astype(int); q = (t[k], *n, mt[f])
                    if q not in key: key[q] = base+len(key); V.append(P[t[k]]); Nn.append(cn[f, k]); Mm.append(mt[f]); Ed.append(ce[f, k]); UV.append(sh.uv[t[k]]); B.append(bi)
                    r.append(key[q])
                Tt.append(r)
            base += len(key)
        V, Nn, Tt = np.array(V), np.array(Nn), np.array(Tt); tree = BVHTree.FromPolygons(V.tolist(), Tt.tolist()); rg = np.random.default_rng(seed); ao = np.ones(len(V)); z = rg.normal(size=(rays, 3)); z /= np.linalg.norm(z, axis=1)[:, None]
        for i in range(len(V)):
            n = Nn[i]; o = Vector(V[i]+n*.004); hit = 0.
            for d in z:
                q = d+n*1.001; q = q/np.linalg.norm(q); r = tree.ray_cast(o, Vector(q), reach)
                if r[0] is not None: hit += 1-(r[3]/reach)**.6
            ao[i] = 1-hit/rays
        s.V, s.N, s.T, s.M, s.E, s.UV, s.B, s.AO = V, Nn, Tt, np.array(Mm), np.array(Ed), np.array(UV), np.array(B), ao; return s
    def write(s, path):
        # order triangles by bone, and vertices by first use, so the vertex cache works
        T = s.T[np.argsort(s.B[s.T[:, 0]], kind='stable')]; seen = {}; order = []
        for v in T.reshape(-1):
            if v not in seen: seen[v] = len(order); order.append(v)
        T = np.array([seen[v] for v in T.reshape(-1)], np.uint32); o = np.array(order); a = np.zeros(len(o), np.dtype([('p', '<f4', 3), ('n', 'i1', 3), ('ao', 'u1'), ('m', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]))
        a['p'] = s.V[o]; a['n'] = np.clip(np.round(s.N[o]*127), -127, 127); a['ao'] = np.round(np.clip(s.AO[o], 0, 1)*255); a['m'][:, 0] = s.M[o]; a['m'][:, 1] = np.round(s.E[o]*255); a['m'][:, 2:] = np.round(np.clip(s.UV[o], 0, 1)*255); a['b'][:, 0] = s.B[o]; a['w'][:, 0] = 255
        open(path, 'wb').write(struct.pack('<4I', len(o), len(T), 28, 0)+a.tobytes()+T.tobytes()); lo, hi = s.V.min(0), s.V.max(0)
        return dict(file=path.split('/')[-1], bytes=16+a.nbytes+T.nbytes, tris=len(T)//3, verts=len(o), bones=s.bones, pivot=[[round(float(x), 4) for x in p] for p in s.pivot], lo=[round(float(x), 3) for x in lo], hi=[round(float(x), 3) for x in hi])


PAL = {CORAL: ((.62, .150, .085), .46, 0), CREAM: ((.62, .53, .39), .50, 0), RUBBER: ((.028, .030, .034), .78, 0), STEEL: ((.40, .40, .39), .34, 1), DARK: ((.060, .066, .072), .48, .6), GLASS: ((.008, .012, .016), .07, 0), STRAP: ((.40, .33, .20), .92, 0), HAZARD: ((.62, .150, .085), .5, 0),
       STATE: ((1, .55, .25), .4, 0), EYE: ((1, .80, .55), .3, 0), BEACON: ((1, .22, .10), .3, 0), JOINT: ((.25, .9, 1), .4, 0), HOLD: ((1, .72, .35), .5, 0), BELLY: ((1, .75, .45), .4, 0), STONE: ((.12, .125, .13), .85, 0), SPARE: ((.2, .2, .2), .5, 0)}
def preview(mod, out, yaw=30, elev=10, span=2.6, at=(0, .8, 0), size=(720, 720), spp=16, pose=None, floor=None):
    """A Cycles picture for checking shapes. pose: {bone: (3x3, offset)} moves parts about their pivots"""
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; V, N = mod.V.copy(), mod.N.copy()
    for b, (R, o) in (pose or {}).items(): i = mod.bones.index(b); k = mod.B == i; p = np.array(mod.pivot[i]); V[k] = (V[k]-p)@np.asarray(R).T+p+np.asarray(o); N[k] = N[k]@np.asarray(R).T
    B = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1); me = bpy.data.meshes.new('m'); me.from_pydata(B(V).tolist(), [], mod.T.tolist())
    for k in range(16):
        c, r, mt = PAL[k]; m = bpy.data.materials.new(str(k)); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = mt
        if STATE <= k <= BELLY: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 3
        me.materials.append(m)
    me.polygons.foreach_set('material_index', mod.M[mod.T[:, 0]].astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(mod.T), bool)); me.normals_split_custom_set_from_vertices(B(N).tolist()); o = bpy.data.objects.new('m', me); o.rotation_euler[2] = math.radians(yaw); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.30, .38, .45, 1); bg.inputs[1].default_value = .5
    def area(loc, e, col, sz): l = bpy.data.lights.new('a', 'AREA'); l.energy = e*span*span; l.color = col; l.size = sz*span; q = bpy.data.objects.new('a', l); q.location = np.array(loc)*span*.5+np.array((at[0], -at[2], at[1])); q.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    area((-2, -2.4, 2.4), 34, (1, .90, .78), .6); area((2.4, 1.6, 1.8), 26, (.70, .84, 1), .7)
    cam = bpy.data.cameras.new('c'); cam.lens_unit = 'FOV'; cam.sensor_fit = 'VERTICAL'; cam.angle = .38; cam.clip_end = 500; dist = span/2/math.tan(.19); el = math.radians(elev); A = Vector((at[0], -at[2], at[1])); co = bpy.data.objects.new('c', cam); co.location = A+Vector((0, -math.cos(el)*dist, math.sin(el)*dist)); co.rotation_euler = (A-co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
    r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; r.threads_mode = 'FIXED'; r.threads = 2; r.resolution_x, r.resolution_y = size; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.filepath = out; bpy.ops.render.render(write_still=True)
