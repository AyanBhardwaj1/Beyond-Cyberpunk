"""Sculpts figures out of signed distance fields: smooth, closed, skinnable meshes with no scanned or downloaded data.

Bottom half: plates cut from outlines drawn on the body, light strips, hard-edge normals, ray-cast occlusion and the .bin writer.

Axes: x = the figure's left-to-right as you face the same way it does (+x is its left hand), y up, z forward. Metres.
"""
import numpy as np
from skimage import measure

V = lambda *a: np.array(a, np.float64)
def length(p): return np.sqrt((p*p).sum(-1))
def sphere(c, r): c = V(*c); return lambda p: length(p-c)-r
def ellipsoid(c, r, rot=None):
    c, r = V(*c), V(*r); R = None if rot is None else rot_m(rot)
    def f(p):
        q = p-c
        if R is not None: q = q@R
        k0 = length(q/r); k1 = length(q/(r*r)); return k0*(k0-1)/np.maximum(k1, 1e-9)
    return f
def rot_m(e):
    a, b, c = e; ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    return np.array([[cb*cc, sa*sb*cc-ca*sc, ca*sb*cc+sa*sc], [cb*sc, sa*sb*sc+ca*cc, ca*sb*sc-sa*cc], [-sb, sa*cb, ca*cb]])
def cone(a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; d = b-a; L2 = d@d
    def f(p): t = np.clip(((p-a)@d)/L2, 0, 1)[..., None]; return length(p-a-d*t)-(ra+(rb-ra)*t[..., 0])
    return f
def rbox(c, h, r, rot=None):
    c, h = V(*c), V(*h); R = None if rot is None else rot_m(rot)
    def f(p):
        q = p-c
        if R is not None: q = q@R
        q = np.abs(q)-(h-r); return length(np.maximum(q, 0))+np.minimum(q.max(-1), 0)-r
    return f
def smin(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*k*.25
def union(*fs, k=.02):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k)
        return d
    return f
def cut(f, g, k=.01): return lambda p: -smin(-f(p), g(p), k)
def both(f, g, k=.01): return lambda p: -smin(-f(p), -g(p), k)
def grow(f, r): return lambda p: f(p)-r
def disp(f, h): return lambda p: f(p)-h(p)
def half(n, d): n = V(*n); n = n/np.linalg.norm(n); return lambda p: p@n-d

def mesh(f, lo, hi, step, block=8, slack=1.8):
    """Marching cubes that only evaluates blocks near the surface. Returns verts, faces."""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); nb = np.ceil((hi-lo)/step/block).astype(int); n = nb*block
    ax = [lo[i]+np.arange(n[i])*step for i in range(3)]; bc = [lo[i]+(np.arange(nb[i])+.5)*block*step for i in range(3)]
    C = np.stack(np.meshgrid(*bc, indexing='ij'), -1).reshape(-1, 3); d = f(C); R = block*step*np.sqrt(3)/2
    vol = np.repeat(np.repeat(np.repeat(np.sign(d).reshape(nb), block, 0), block, 1), block, 2).astype(np.float32)*R
    act = np.argwhere((np.abs(d) < R*slack+step).reshape(nb)); o = np.stack(np.meshgrid(*[np.arange(block)]*3, indexing='ij'), -1).reshape(-1, 3)
    for i in range(0, len(act), 300):
        g = (act[i:i+300, None]*block+o[None]).reshape(-1, 3); vol[g[:, 0], g[:, 1], g[:, 2]] = f(lo+g*step)
    v, t, *_ = measure.marching_cubes(vol, 0, spacing=(step,)*3); return v+lo, t[:, ::-1]

def normals(f, v, e=.0015):
    n = np.stack([f(v+e*np.eye(3)[i])-f(v-e*np.eye(3)[i]) for i in range(3)], -1); return n/np.maximum(length(n)[:, None], 1e-9)
def snap(f, v, it=3, limit=.0025):
    """Pull vertices onto the surface, never further than `limit`, so thin rims do not throw spikes."""
    o = v
    for _ in range(it): v = v-normals(f, v)*f(v)[:, None]*.9
    d = v-o; l = length(d)[:, None]; return o+d*np.minimum(1, limit/np.maximum(l, 1e-9))
def weld(v, t, e=2e-5):
    """Merge vertices that coincide and drop triangles without area; flat faces on grid lines make thousands of them and they cannot be simplified away."""
    k, i, j = np.unique(np.round(v/e).astype(np.int64), axis=0, return_index=True, return_inverse=True); v, t = v[i], j.reshape(-1)[t]; ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); t = t[ok]; a = length(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])); return v, t[a > 1e-11]
def decimate(v, t, target, regions=None):
    """Quadric decimation using Blender's modifier. regions = (label(v) -> ints, [triangles for label 0, 1, ...]) gives each area its own budget."""
    v, t = weld(v, t)
    if regions is None: return weld(*_decimate(v, t, target))
    lab, want = regions
    for k, n in enumerate(want):
        inside = np.round(lab(v)).astype(int) == k; have = inside[t].all(1).sum(); v, t = _decimate(v, t, len(t)-have+min(n, have), inside)
    return _decimate(v, t, int(sum(want)*1.1))      # one pass over everything clears the fine triangles left along the borders
def _decimate(v, t, target, only=None):
    if len(t) <= target: return v, t
    import bpy
    me = bpy.data.meshes.new('d'); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target/len(t)
    if only is not None: g = o.vertex_groups.new(name='w'); g.add(np.nonzero(only)[0].tolist(), 1., 'REPLACE'); m.vertex_group = 'w'
    g = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); g.calc_loop_triangles()
    V_ = np.empty(len(g.vertices)*3); g.vertices.foreach_get('co', V_); T_ = np.empty(len(g.loop_triangles)*3, np.int32); g.loop_triangles.foreach_get('vertices', T_)
    bpy.data.objects.remove(o); return V_.reshape(-1, 3), T_.reshape(-1, 3)
def tube(pts, r, seg=8, closed=False):
    pts = np.array(pts, float); n = len(pts); v, t = [], []
    for i in range(n):
        d = pts[(i+1) % n]-pts[i-1] if closed else pts[min(i+1, n-1)]-pts[max(i-1, 0)]; d /= np.linalg.norm(d)
        u = np.cross(d, V(0, 1, 0) if abs(d[1]) < .9 else V(1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); rr = r[i] if np.ndim(r) else r
        v += [pts[i]+(u*np.cos(a)+w*np.sin(a))*rr for a in np.arange(seg)*2*np.pi/seg]
    for i in range(n if closed else n-1):
        for k in range(seg): a, b, c, d = i*seg+k, i*seg+(k+1) % seg, ((i+1) % n)*seg+(k+1) % seg, ((i+1) % n)*seg+k; t += [(a, c, b), (a, d, c)]
    v = np.array(v); c = np.repeat(pts, seg, 0); return v, np.array(t), (v-c)/np.maximum(length(v-c)[:, None], 1e-9)


# ---------------------------------------------------------------- outlines and limb frames
def spline(pts, n=6, closed=True):
    """Catmull-Rom through pts. Repeat a point to make a corner there."""
    P = np.array(pts, float); N = len(P); out = []
    for i in range(N if closed else N-1):
        g = (lambda k: P[k % N]) if closed else (lambda k: P[min(max(k, 0), N-1)]); a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        if np.allclose(b, c): continue
        for t in np.arange(n)/n: out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return np.array(out)
def poly(P):
    """Exact signed distance to a closed 2D polygon."""
    P = np.asarray(P, float); Q = np.roll(P, -1, 0); E = Q-P; L = np.maximum((E*E).sum(1), 1e-12)
    def f(q):
        x, y = q[..., 0], q[..., 1]; d = np.full(x.shape, 1e9); s = np.zeros(x.shape, bool)
        for a, b, e, l in zip(P, Q, E, L):
            wx, wy = x-a[0], y-a[1]; t = np.clip((wx*e[0]+wy*e[1])/l, 0, 1); d = np.minimum(d, (wx-e[0]*t)**2+(wy-e[1]*t)**2)
            if a[1] != b[1]: s ^= ((a[1] > y) != (b[1] > y)) & (x < e[0]*(y-a[1])/(b[1]-a[1])+a[0])
        return np.where(s, -1, 1)*np.sqrt(d)
    return f
class Frame:
    """Cylinder coordinates around an axis a->b: (arc, along). arc = angle*R measured from `front`, along = metres from a."""
    def __init__(F, a, b, front=(0, 0, 1), R=.05):
        F.a, F.b, F.R = V(*a), V(*b), R; F.z = F.b-F.a; F.L = np.linalg.norm(F.z); F.z = F.z/F.L; f = V(*front); F.x = f-F.z*(f@F.z); F.x /= np.linalg.norm(F.x); F.y = np.cross(F.z, F.x)
    def uv(F, p): q = p-F.a; return np.stack([np.arctan2(q@F.y, q@F.x)*F.R, q@F.z], -1)
    def dir(F, u): a = np.asarray(u)/F.R; return np.cos(a)[..., None]*F.x+np.sin(a)[..., None]*F.y
    def hit(F, uv, sdf, far=.35, near=0):
        """March in from outside along the radial at each (arc, along) and return surface points."""
        uv = np.asarray(uv, float); d = F.dir(uv[:, 0]); o = F.a+F.z*uv[:, 1:2]; r = np.full(len(uv), far)
        for _ in range(60): r = np.maximum(r-np.maximum(sdf(o+d*r[:, None]), 1e-5)*.8, near)
        return o+d*r[:, None]
def plate(form, frame, pts, k=.004, n=6, lower=None):
    """The part of `form` inside an outline drawn on `frame`; k rounds the rim."""
    g = poly(spline(pts, n)); f = lambda p: g(frame.uv(p)); h = both(form, f, k); return h if lower is None else cut(h, lower, .001)
def emboss(form, frame, pts, h=.003, soft=.0018, n=6):
    """Raise (or, with negative h, sink) the area inside an outline by h, with a crisp step."""
    g = poly(spline(pts, n)); return lambda p: form(p)-h*np.clip(.5-g(frame.uv(p))/(2*soft), 0, 1)
def mirror_pts(p): return [(-x, y) for x, y in p][::-1]
def flipx(f): return lambda p: f(p*V(-1, 1, 1))

def strip(P, N, w, h, taper=True):
    """A thin raised light strip along P (n,3) with surface normals N. Returns verts, tris, normals."""
    P, N = np.asarray(P), np.asarray(N); n = len(P); T = np.gradient(P, axis=0); T /= length(T)[:, None]; S = np.cross(N, T); S /= length(S)[:, None]
    s = np.arange(n)/(n-1); ww = np.full(n, w) if np.ndim(w) == 0 else np.asarray(w)
    if taper: ww = ww*np.clip(np.minimum(s, 1-s)*n/2.5+.25, 0, 1)
    v, nn, t = [], [], []
    for i in range(n):
        for k, (a, b) in enumerate(((-1, -1.2), (-.62, .8), (.62, .8), (1, -1.2))): v.append(P[i]+S[i]*ww[i]*.5*a+N[i]*h*b); m = N[i]+S[i]*a*(1.3 if k in (0, 3) else .35); nn.append(m/np.linalg.norm(m))
        if i:
            for k in range(3): a, b, c, d = (i-1)*4+k, (i-1)*4+k+1, i*4+k+1, i*4+k; t += [(a, b, c), (a, c, d)]
    return np.array(v), np.array(t), np.array(nn)
def orient(v, t, n):
    fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); m = n[t].sum(1) if n.ndim == 2 else n.sum(1); fl = (fn*m).sum(1) < 0; t = t.copy(); t[fl] = t[fl][:, ::-1]; return t

def hard_normals(f, v, t, inset=.28, join=.90, e=.0012):
    """Per-corner normals sampled a little inside each face, so broad faces stay flat right up to a rounded edge. Splits vertices where corners disagree."""
    c = v[t].mean(1); P = (v[t]*(1-inset)+c[:, None]*inset).reshape(-1, 3); N = normals(f, P, e); idx = t.reshape(-1)
    fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); area = np.repeat(length(fn), 3); G = np.repeat(fn/np.maximum(length(fn)[:, None], 1e-12), 3, 0)
    bad = (N*G).sum(1) < .35; N[bad] = G[bad]; order = np.argsort(idx, kind='stable'); NV, NN, new = [], [], np.empty(len(idx), int); i = 0
    while i < len(order):
        j = i
        while j < len(order) and idx[order[j]] == idx[order[i]]: j += 1
        left = list(order[i:j]); left.sort(key=lambda q: -area[q])
        while left:
            m = N[left[0]]; grp = left[:1]+[q for q in left[1:] if N[q]@m > join]; left = [q for q in left[1:] if not N[q]@m > join]; s = (N[grp]*area[grp][:, None]).sum(0); s /= max(np.linalg.norm(s), 1e-9); new[grp] = len(NV); NV.append(v[idx[grp[0]]]); NN.append(s)
        i = j
    return np.array(NV), new.reshape(-1, 3), np.array(NN)
def cull(v, t, solids, depth):
    """Drop triangles whose corners are all buried deeper than `depth` in one of `solids`."""
    keep = np.ones(len(t), bool)
    for s in solids: keep &= ~(s(v)[t] < -depth).all(1)
    return keep
def compact(t, *arrs):
    u, inv = np.unique(t, return_inverse=True); return (inv.reshape(-1, 3), *[a[u] for a in arrs])

def occlusion(P, N, VV, TT, rays=48, far=.30, seed=3):
    """Cosine-weighted ray-cast ambient occlusion against the whole figure and the ground."""
    import bpy; from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    bvh = BVHTree.FromPolygons(VV.tolist(), TT.tolist()); rng = np.random.default_rng(seed); i = np.arange(rays)+.5; r = np.sqrt(i/rays); th = i*2.399963; L = np.stack([r*np.cos(th), r*np.sin(th), np.sqrt(1-r*r)], 1); out = np.empty(len(P))
    for k in range(len(P)):
        n = N[k]; u = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(n, u); a = rng.random()*6.283; ca, sa = np.cos(a), np.sin(a); D = (L[:, :1]*ca-L[:, 1:2]*sa)*u+(L[:, :1]*sa+L[:, 1:2]*ca)*w+L[:, 2:]*n; o = Vector(P[k]+n*.0016); s = 0.
        for d in D:
            h = bvh.ray_cast(o, Vector(d), far)[3]
            if h is not None: s += (1-h/far)**1.5
        out[k] = 1-s/rays
    return out

# ---------------------------------------------------------------- .bin files
VTX = np.dtype([('p', 'f4', 3), ('n', 'i1', 3), ('o', 'u1'), ('m', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)])
def pack_weights(W):
    top = np.argsort(-W, 1, kind='stable')[:, :4]; w = np.take_along_axis(W, top, 1); w = np.where(w < .012, 0, w); w = w/w.sum(1, keepdims=True); q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1); return np.where(q > 0, top, 0).astype(np.uint8), q.astype(np.uint8)
def write_bin(path, P, N, O, M, W, T):
    import struct
    a = np.zeros(len(P), VTX); a['p'] = P; a['n'] = np.round(np.clip(N, -1, 1)*127); a['o'] = np.round(np.clip(O, 0, 1)*255); a['m'][:, 0] = M; a['b'], a['w'] = pack_weights(W)
    with open(path, 'wb') as f: f.write(struct.pack('<4I', len(P), T.size, 28, 0)); f.write(a.tobytes()); f.write(T.astype('<u4').tobytes())
def read_bin(path):
    import struct
    d = open(path, 'rb').read(); nv, ni, st, _ = struct.unpack('<4I', d[:16]); assert st == 28; return np.frombuffer(d, VTX, nv, 16), np.frombuffer(d, '<u4', ni, 16+nv*28).reshape(-1, 3)
