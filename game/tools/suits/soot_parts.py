"""Soot, who is a chimney: python soot_parts.py [hood_flue rags_soot sign_soot] [picture]      (nothing named: everything)
hood_flue  a round felt hood like a flue pipe, a stove window for a face, a flat rain cap clear above it on four legs
rags_soot  two tiers of felt strips like a sweep's brush: shoulders and upper arms, and from the belt to the knee; the lower ones at the sides and behind hang on five chains of two joints (rag1A, rag1B .. rag5B, from his left to his right)
sign_soot  the small burner under the pilot flame, which src/suits/soot.js draws at the throat
  KIT_PARTS   folder with the finished parts      CAST_OUT   folder the new parts are written to      CAST_CACHE   folder for what takes long to work out
`picture` writes soot_worn, the whole suit with a stand-in for the flame, for tools/preview.py. The strips are laid over the bare body: he wears no chest armour under them."""
import os, sys, json, numpy as np
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
import hero_kit as kit, suit_flesh as sf, suit_lib as sl
from suit_flesh import *
from mathutils.bvhtree import BVHTree; from mathutils import Vector
from scipy.spatial import cKDTree
KIT = os.path.join(os.environ['KIT_PARTS'], ''); X_, Y_, Z_ = np.eye(3)
def read(n):
    raw = open(KIT+n+'.bin', 'rb').read(); nv, ni, st, _ = (int(q) for q in np.frombuffer(raw, '<u4', 4)); a = np.frombuffer(raw, np.uint8, nv*st, 16).reshape(nv, st); W = np.zeros((nv, 48))
    for j in range(4): b = a[:, 20+j].astype(int); ok = b < 48; W[np.where(ok)[0], b[ok]] += a[ok, 24+j]/255
    return a[:, :12].copy().view('<f4').astype(float), np.frombuffer(raw, '<u4', ni, 16+nv*st).reshape(-1, 3).astype(int), unit(a[:, 12:15].copy().view(np.int8).astype(float)), a[:, 16].astype(int), W/np.maximum(W.sum(1, keepdims=True), 1e-9)
WITH = ['body', 'boots_soft']; worn = [read(n) for n in WITH]; bv = np.concatenate([q[0] for q in worn]); bt = np.concatenate([q[1]+k for q, k in zip(worn, np.cumsum([0]+[len(q[0]) for q in worn]))]); bw = np.concatenate([q[4] for q in worn]); bvh = BVHTree.FromPolygons(bv.tolist(), bt.tolist()); near = cKDTree(bv)
def hit(o, d, far):                                              # from outside in along d: the outermost surface within `far` of the axis point o
    d = unit(np.asarray(d, float)); h = bvh.ray_cast(Vector(o+d*far), Vector(-d), far); return o+d*.05 if h[0] is None else V(*h[0])
def skin(p, k=12):                                               # weights of the clothes nearest by, evened out over a hand's breadth of points
    d, i = near.query(p, k); w = 1/(d+.012)**2; return np.einsum('nk,nkb->nb', w, bw[i])/w.sum(1)[:, None]
def turned(F, c, prof, seg, m, w, name, flat=()):                # a turned shape round an upright axis at c: prof = [(radius x, radius z, y)], one colour for each step
    a = np.linspace(0, 2*np.pi, seg, endpoint=False); k = np.arange(seg); z = (k+1) % seg
    for (x0, z0, y0), (x1, z1, y1), q in zip(prof, prof[1:], m):
        p0, p1 = (np.stack([c[0]+x*np.sin(a), np.full(seg, y), c[2]+zz*np.cos(a)], 1) for x, zz, y in ((x0, z0, y0), (x1, z1, y1))); r0, r1 = (x0+z0)/2, (x1+z1)/2; d = np.stack([np.sin(a), 0*a, np.cos(a)], 1); n = unit(d*(y1-y0)+Y_*(r0-r1)) if y1 >= y0 or r1 != r0 else -d
        if r1 < 1e-6: v = np.concatenate([p0, p1[:1]]); t = np.stack([k, z, np.full(seg, seg)], 1); nn = np.concatenate([n, unit(n.mean(0))[None]])
        else: v = np.concatenate([p0, p1]); t = np.concatenate([np.stack([k, z, z+seg], 1), np.stack([k, z+seg, k+seg], 1)]); nn = np.concatenate([n, n])
        F.put(v, orient(v, t, nn), nn, q, w, False, True, name)
def box(F, c, e, h, m, w, name):                                 # a block: middle, three directions, half sizes
    e = np.asarray(e, float); 
    for i in range(3):
        for s in (1, -1): u, q = e[(i+1) % 3]*h[(i+1) % 3], e[(i+2) % 3]*h[(i+2) % 3]; o = c+s*e[i]*h[i]; v = np.array([o-u-q, o+u-q, o+u+q, o-u+q]); n = np.repeat((s*e[i])[None], 4, 0); F.put(v, orient(v, np.array([(0, 1, 2), (0, 2, 3)]), n), n, m, w, False, False, name)
# ---------------------------------------------------------------- the head
HC = V(0, 0, -.008); RX, RZ = .097, .104; PANE = V(0, 1.752, 0)
def hood(F, fine):
    seg = 28 if fine else 10; a = np.linspace(0, 2*np.pi, seg, endpoint=False); c = np.cos(a); k = np.arange(seg); z = (k+1) % seg; low = 1.602+.068*step_(c, .50, .86)      # open at the throat, for the flame
    rows = [(-1, .060, .062), (0, .955, .955), (.10, 1., 1.), (.62, 1.012, 1.012), (1, 1., 1.)] if fine else [(-1, .060, .062), (0, 1., 1.), (1, 1., 1.)]
    G = []
    for s, x, zz in rows: G.append(np.stack([(RX*x if s >= 0 else x)*np.sin(a), low+.004 if s < 0 else low+(1.838-low)*s, HC[2]+(RZ*zz if s >= 0 else zz)*c], 1))
    def shell(A, B, m, up=0.):
        d = np.stack([np.sin(a)/RX, 0*a, c/RZ], 1); d = unit(d); r0, r1 = np.linalg.norm(A[:, [0, 2]]-HC[[0, 2]], axis=1), np.linalg.norm(B[:, [0, 2]]-HC[[0, 2]], axis=1); n = unit(d*(B[:, 1]-A[:, 1])[:, None]+Y_*(r0-r1)[:, None]) if up == 0 else np.repeat((Y_*up)[None], seg, 0); v = np.concatenate([A, B]); nn = np.concatenate([n, n]); t = np.concatenate([np.stack([k, z, z+seg], 1), np.stack([k, z+seg, k+seg], 1)]); y = np.clip((v[:, 1]-1.600)/.066, 0, 1); h = y*y*(3-2*y)*.99+.01; W = np.zeros((len(v), len(F.bones))); W[:, F.B['head']] = h; W[:, F.B['neck']] = 1-h; F.put(v, orient(v, t, nn), nn, m, lambda x, W=W: W, False, True, 'skull')
    shell(G[0], G[1], kit.UNDER, -1.)
    for A, B in zip(G[1:], G[2:]): shell(A, B, kit.CLOTH)
    m = kit
    turned(F, HC, [(RX, RZ, 1.838), (.088, .094, 1.852), (.071, .075, 1.856), (.071, .075, 1.884), (.066, .070, 1.884), (.066, .070, 1.864), (0, 0, 1.864)] if fine else [(RX, RZ, 1.838), (.071, .075, 1.856), (.071, .075, 1.884), (0, 0, 1.880)], seg, [m.CLOTH, m.UNDER, m.PLATE, m.EDGE, m.UNDER, m.UNDER] if fine else [m.CLOTH, m.PLATE, m.UNDER], 'head', 'skull')
    if fine:
        for y in (1.700, 1.815): turned(F, HC, [(RX+.0005, RZ+.0005, y-.0075), (RX+.0042, RZ+.0042, y-.0055), (RX+.0042, RZ+.0042, y+.0055), (RX+.0005, RZ+.0005, y+.0075)], seg, [m.UNDER, m.PLATE, m.UNDER], 'head', 'skullband')
        box(F, V(0, 1.757, HC[2]-RZ-.001), (X_, Y_, Z_), (.007, .048, .0035), m.UNDER, 'head', 'seam')
    # the rain cap, flat, on four legs
    LR, LY = .150, 1.922
    turned(F, HC, [(0, 0, LY-.002), (LR-.006, LR-.006, LY-.002), (LR-.004, LR-.004, LY-.008), (LR, LR, LY-.008), (LR, LR, LY+.003), (LR-.006, LR-.006, LY+.006), (0, 0, LY+.017)] if fine else [(0, 0, LY-.002), (LR, LR, LY-.006), (LR, LR, LY+.004), (0, 0, LY+.017)], 32 if fine else 14, [m.UNDER, m.UNDER, m.EDGE, m.EDGE, m.PLATE, m.PLATE] if fine else [m.UNDER, m.EDGE, m.PLATE], 'head', 'cap')
    for q in np.radians((45, 135, 225, 315)): d = V(np.sin(q), 0, np.cos(q)); box(F, HC+d*.079+Y_*((1.846+LY)/2), (np.cross(Y_, d), Y_, d), (.0085, (LY-1.846)/2, .002), m.EDGE, 'head', 'leg')
    # the stove window: a pane in a raised frame, bent round the hood
    n = 32 if fine else 8; th = np.linspace(0, 2*np.pi, n, endpoint=False); sg = lambda x: np.sign(x)*np.abs(x)**.52; A, H_ = np.radians(33), .0505
    def at(rho, off, grow=0.): u, y = sg(np.cos(th))*(A*rho+grow/RZ), PANE[1]+sg(np.sin(th))*(H_*rho+grow); return np.stack([(RX+off)*np.sin(u), y, HC[2]+(RZ+off)*np.cos(u)], 1), unit(np.stack([np.sin(u)/RX, 0*u, np.cos(u)/RZ], 1))
    def ring(P, Q, m, side=None):
        (p, a_), (q, b_) = P, Q; k = np.arange(n); z = (k+1) % n; v = np.concatenate([p, q]); nn = np.concatenate([a_, b_]) if side is None else np.tile(unit(np.stack([np.cos(th), np.sin(th), 0*th], 1))*side, (2, 1)); t = np.concatenate([np.stack([k, z, z+n], 1), np.stack([k, z+n, k+n], 1)]); F.put(v, orient(v, t, nn), nn, m, 'head', False, True, 'face')
    R0 = [at(r, .0045+.0035*(1-r*r)) for r in ((1., .62, .28) if fine else (1., .4))]
    for P, Q in zip(R0, R0[1:]): ring(P, Q, m.EYE)
    p, q = R0[-1]; c0 = at(0, .008); v = np.concatenate([p, c0[0][:1]]); nn = np.concatenate([q, c0[1][:1]]); k = np.arange(n); t = np.stack([k, (k+1) % n, np.full(n, n)], 1); F.put(v, orient(v, t, nn), nn, m.EYE, 'head', False, True, 'face')
    ring(at(1., .0045), at(1., .0105), m.UNDER, -1); ring(at(1., .0105), at(1., .0105, .0075), m.EDGE); ring(at(1., .0105, .0075), at(1., .0105, .0135), m.PLATE); ring(at(1., .0105, .0135), at(1., 0, .0150), m.PLATE, 1)
# ---------------------------------------------------------------- the strips
def strip(F, P, U, N, wide, m, w, tip=None, thick=.0045, name='rag', edge=True):     # felt: middle line P from top to bottom, side direction U, outside N; square ends; the last piece may have another colour
    k = len(P); wide = np.array(np.broadcast_to(np.ravel(wide), k), float)
    if tip is not None and edge: q = P[-1]-P[-2]; c = max(.3, 1-.022/length(q)); P, U, N, wide = (np.insert(np.asarray(A, float), k-1, A[-2]*(1-c)+A[-1]*c, 0) for A in (P, U, N, wide)); k += 1
    wide = wide.reshape(-1, 1); L, R = P-U*wide/2, P+U*wide/2; f = [L, R, L-N*thick, R-N*thick]; W = w(P)
    def sheet(A, B, n, m, i0, i1):
        v = np.concatenate([A[i0:i1], B[i0:i1]]); r = i1-i0; j = np.arange(r-1); t = np.concatenate([np.stack([j, j+1, j+r+1], 1), np.stack([j, j+r+1, j+r], 1)]); nn = np.concatenate([n[i0:i1]]*2); ww = np.concatenate([W[i0:i1]]*2); F.put(v, orient(v, t, nn), nn, m, lambda x, ww=ww: ww, False, True, name)
    for i0, i1, q in ((0, k, m),) if tip is None or not edge else ((0, k-1, m), (k-2, k, tip)):
        sheet(f[0], f[1], N, q, i0, i1); sheet(f[2], f[3], -N, kit.LINING, i0, i1)
        if edge: sheet(f[0], f[2], -U, q, i0, i1); sheet(f[1], f[3], U, q, i0, i1)
    if not edge: return
    e = np.array([f[0][-1], f[1][-1], f[3][-1], f[2][-1]]); d = unit(P[-1]-P[-2]); n = np.repeat(d[None], 4, 0); ww = np.repeat(W[-1:], 4, 0); F.put(e, orient(e, np.array([(0, 1, 2), (0, 2, 3)]), n), n, m if tip is None else tip, lambda x, ww=ww: ww, False, False, name)
def frame(P, out):                                               # side and outside along a line
    T = unit(np.gradient(P, axis=0)); U = unit(np.cross(T, out)); return U, unit(np.cross(U, T))*np.sign((np.cross(U, T)*out).sum(1, keepdims=True))
AR = {s: (V(*(np.array(p)*(1 if s == 'L' else -1, 1, 1))), V(*(np.array(q)*(1 if s == 'L' else -1, 1, 1)))) for s in 'LR' for p, q in [((.200, 1.520, -.022), (.380, 1.280, -.028))]}
TOP, KNEE = 1.040, .735; CH = np.array([78, 129, 180, 231, 282.])      # the five chains, degrees from the front towards his left
def hips(a, y, air=0.): d = V(np.sin(a), 0, np.cos(a)); o = V(0, y, -.012); p = hit(o, d, .235); return p+d*air
def hang(a, y): p = hips(a, TOP, .012); d = V(np.sin(a), 0, np.cos(a)); s = TOP-y; return V(p[0], y, p[2])+d*(.022*min(1, s/.10)+.105*s)      # how the lower tier falls: over the hips, then a little outwards
def rags(F, fine):
    g = np.random.default_rng(13); nb = len(F.bones); full = lambda W: np.pad(W, ((0, 0), (0, nb-48))); mats = (kit.CLOTH, kit.SUIT, kit.CLOTH, kit.KNIT); body_ = lambda P: full(skin(P)); n_ = 4 if fine else 3; pick = lambda: mats[g.integers(4)]
    def shingle(at, out, s0, s1, lift, wide, tip): s = np.linspace(s0, s1, n_); u = (s-s0)/(s1-s0); B = np.array([at(x) for x in s]); B[1:-1] = (B[:-2]+2*B[1:-1]+B[2:])/4; O = np.array([out(x) for x in s]); P = B+O*(lift+.030*u**1.6)[:, None]; U, N = frame(P, O); strip(F, P, U, N, wide*(1+.10*u), pick(), body_, tip, edge=fine)
    # upper tier: down the chest beside the throat, down the back, and out over shoulders and arms. Three rows, the lowest first; none ends level with its neighbour
    ash = lambda k=.11: kit.ACCENT if g.random() < k else None
    for row, (y0, y1, lift) in enumerate(((1.300, .985, .010), (1.420, 1.180, .020), (1.560, 1.320, .030))):
        fr, bk = ((14, 60, 5), (122, 238, 11)) if fine else ((22, 52, 2), (132, 228, 4)); fr = np.linspace(*fr) if row < 2 else np.linspace(fr[0]+10, *fr[1:])
        for deg in [*-fr[::-1], *fr, *np.linspace(*bk)]:
            a = np.radians(deg+g.uniform(-2.5, 2.5)+(row % 2)*5); d = V(np.sin(a), 0, np.cos(a)); at = lambda y, d=d, a=a: hang(a, y)+d*.016 if y < TOP else hit(V(0, y, -.030), d, .215); shingle(at, lambda y, d=d: unit(d+Y_*.35*step_(np.array(y), 1.42, 1.56)), y0, y1+g.uniform(-.075, .060)*(1 if row else .5), lift+g.uniform(0, .005), g.uniform(.030, .050) if fine else .090, ash())
    for s in 'LR':
        o, e = AR[s]; L = length(e-o); ax = (e-o)/L; up = unit(np.cross(np.cross(ax, Y_), ax)); fw = np.cross(up, ax) if s == 'L' else np.cross(ax, up); fw = fw*np.sign(fw[2])
        for row, (s0, s1, lift, most) in enumerate(((.150, .330, .007, 125), (.030, .235, .015, 115), (-.110, .105, .025, 78))):
            for deg in np.linspace(-most, most, (10, 9, 7)[row] if fine else 4):
                a = np.radians(deg+g.uniform(-4, 4)); d = up*np.cos(a)+fw*np.sin(a); mid = lambda x: o+ax*x if x > 0 else o+V((x if s == 'L' else -x), .10*x, 0); shingle(lambda x, d=d, mid=mid: hit(mid(x), d if x > 0 else unit(d*(1+x*5)+Y_*-x*5), .150), lambda x, d=d: d if x > 0 else unit(d*(1+x*5)+Y_*-x*5), s0, s1+g.uniform(-.065, .050), lift+g.uniform(0, .005), g.uniform(.030, .050) if fine else .085, ash())
    # lower tier
    def chain_w(i):
        A, B, H = F.B[f'rag{i+1}A'], F.B[f'rag{i+1}B'], F.B['hips']
        def w(P): y = P[:, 1]; h = step_(y, TOP-.050, TOP+.002); b = 1-step_(y, KNEE-.045, KNEE+.045); W = np.zeros((len(P), nb)); W[:, H] = h; W[:, A] = (1-h)*(1-b); W[:, B] = (1-h)*b; return W
        return w
    def lower(deg, y1, lift, wide, m, w, tip): a = np.radians(deg); d = V(np.sin(a), 0, np.cos(a)); y = np.array([TOP+.004, 1.0, .90, KNEE+.05, KNEE-.05, y1] if fine and y1 < KNEE-.12 else np.linspace(TOP+.004, y1, 4 if fine else 3)); P = np.array([hang(a, q) for q in y])+d*lift; U, N = frame(P, np.repeat(d[None], len(P), 0)); strip(F, P, U, N, wide*(1+.55*(TOP-y)), m, w, tip, edge=fine)
    for i, c in enumerate(CH):
        for row, (n, lo, lift) in enumerate(((5 if fine else 2, .470, 0.), (5 if fine else 2, .690, .015))):
            for q in range(n): lower(c+((q+.5)/n-.5)*51+g.uniform(-2, 2), lo+g.uniform(-.105, .120), lift+(q % 2)*.007, g.uniform(.034, .054) if fine else .120, pick(), chain_w(i), ash())
    for s in (1, -1):                                            # in front two short ones a side: his stride stays free
        for q, (deg, y1) in enumerate(((13, .890), (24, .840), (35, .870), (46, .790)) if fine else ((20, .86), (40, .82))): lower(s*deg+g.uniform(-2, 2), y1+g.uniform(-.05, .05), .006*(q % 2), g.uniform(.036, .050) if fine else .09, pick(), body_, ash())
    lower(180, .300, .030, .056 if fine else .075, kit.SUIT, chain_w(2), kit.ACCENT)      # one in the middle of the back, longer than all others
def sign(F, fine):                                               # flame: from (0, 1.565, .080) up, 7 to 10 cm high
    seg = 12 if fine else 6; c = V(0, 0, .080); m = kit
    turned(F, c, [(0, 0, 1.528), (.011, .011, 1.530), (.013, .013, 1.545), (.024, .024, 1.553), (.024, .024, 1.560), (.019, .019, 1.560), (.012, .012, 1.552), (0, 0, 1.552)] if fine else [(0, 0, 1.528), (.013, .013, 1.535), (.024, .024, 1.560), (0, 0, 1.556)], seg, [m.UNDER, m.PLATE, m.PLATE, m.EDGE, m.EDGE, m.UNDER, m.UNDER] if fine else [m.PLATE, m.PLATE, m.UNDER], 'chest', 'sign')
    p = hit(V(0, 1.50, -.03), Z_, .2); q = V(0, 1.532, .078); d = unit(q-p); box(F, (p+q)/2, (X_, np.cross(d, X_), d), (.0065, .0065, length(q-p)/2+.004), m.UNDER, 'chest', 'sign')
CHAINS = [q for i, c in enumerate(CH) for a in [np.radians(c)] for q in ((f'rag{i+1}A', 'hips', tuple(hang(a, TOP-.02))), (f'rag{i+1}B', f'rag{i+1}A', tuple(hang(a, KNEE))))]
PARTS = dict(hood_flue=('head', hood, [], (1700, 300)), rags_soot=('back', rags, CHAINS, (8200, 1000)), sign_soot=('sign', sign, [], (220, 50)))
C_ = lambda h: [round(((int(h[i:i+2], 16)/255+.055)/1.055)**2.4, 4) for i in (1, 3, 5)]; a_, b_ = np.array(C_('#34343a')), np.array(C_('#55565c')); g3 = lambda c: [round(float(x), 4) for x in c]
LOOK = {'matt suit': a_*.5, 'knit suit': a_*.33, 'armour': a_, 'worn edge': a_*1.45+.004, 'armour below': a_*.56, 'cape cloth': a_*.6, 'second colour': b_, 'cape lining': b_*.35, 'eye light': np.array((.016, .017, .019)), 'amber seam': b_*.7+.01, 'sign light': b_*.7+.01, 'bright metal': b_}
def build(id):
    kind, make, props, most = PARTS[id]; F = kit.part(kind, id, props); make(F, True); G = kit.part(kind, id, props); make(G, False); old, keep = sl.occlusion, sl.far_of
    sl.occlusion = lambda p, n, P, T, *a, **k: old(p, n, np.concatenate([P, bv]), np.concatenate([T, bt+len(P)]), *a, **k); sl.far_of = lambda *a: G.buf; sf.save(F, far=most[1], finishes=[('Kit', {})], moves={}); sl.occlusion, sl.far_of = old, keep
    near_, far_ = (int(np.frombuffer(open(f'{sl.OUT}/{id}{s}.bin', 'rb').read(8), '<u4')[1])//3 for s in ('', '_far')); P = np.concatenate([q[0] for q in F.buf]); print(id, 'near', near_, 'far', far_, 'of', most, 'from', P.min(0).round(3), 'to', P.max(0).round(3), 'OVER' if near_ > most[0] or far_ > most[1] else '', flush=True); return F
def picture():
    F = kit.part('back', 'soot_worn', CHAINS); full = lambda W: np.pad(W, ((0, 0), (0, len(F.bones)-48)))
    for k, (v, t, n, m, W) in enumerate(worn): F.put(v, t, n, m, lambda x, W=W: full(W), False, True, 'zz%d' % k)
    for id in PARTS: PARTS[id][1](F, True)
    for i in range(3): h = (.095, .066, .074)[i]; o = (i-1)*.016; v = np.array([(o-.015, 1.565, .080), (o+.015, 1.565, .080), (o, 1.565+h, .080)]); F.put(np.concatenate([v, v]), np.array([(0, 1, 2), (5, 4, 3)]), np.repeat([Z_, -Z_], 3, 0), kit.BURN, 'chest', False, False, 'zflame')
    for q in F.palette:
        if q['name'] in LOOK: q['color'] = g3(LOOK[q['name']]); q['emit'] = [0, 0, 0]
        if q['name'] == 'thruster light': q['color'] = [.40, .69, 1]; q['emit'] = [2.0, 3.9, 6.0]
    sf.save(F, far=2400, finishes=[('Kit', {})], moves={})
if __name__ == '__main__':
    ask = sys.argv[1:] or [*PARTS, 'picture']
    for id in PARTS:
        if id in ask: build(id)
    if 'picture' in ask: picture()
