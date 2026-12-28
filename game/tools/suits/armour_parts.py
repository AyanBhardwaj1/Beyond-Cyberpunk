"""Hard parts for the night suits: shoulders, gauntlets, chests, belts, boots, thrusters. Every part fits every other; all lie on the body of flesh.py (48 bones), over the under-suit of hero_night.

  CAST_OUT=<scratch> CAST_CACHE=<scratch> python armour_parts.py <part> ...        writes <part>.bin, <part>_far.bin, <part>.json there, the form of suit_lib.save; no name: all of them
  Rules of the kit: game/briefs/suits_new.md. Colours by name; the sign needs its place flat (12 mm before the body, 1.36 to 1.50 m high, 0.11 m to each side).

Everything is a facet with a small chamfer, worn bright only in places. shell(): rows of points on the body, with chamfer and wall. sleeve(): a tube with flat sides round a limb. blade(): a flat fin, sharp all round.
lump(): a convex block. F.put, block and the body come from suit_flesh and hero_night, which are only read here."""
import os, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.insert(0, _T)
import hero_night as hn
from hero_night import *
from mathutils.geometry import tessellate_polygon
from mathutils import Vector

NAMES = ['matt suit', 'knit suit', 'armour', 'worn edge', 'armour below', 'amber seam', 'cape cloth', 'bright metal', 'second colour', 'sole', 'cape lining', 'eye light', 'sign light', 'thruster light', 'skin', 'lips']
_L = {q['name']: q for q in hn.PAL}; _as = lambda n, o, **k: {**_L[o], 'name': n, **k}
PAL16 = [_as('matt suit', 'matt suit'), _as('knit suit', 'knit suit'), _as('armour', 'armour'), _as('worn edge', 'worn edge'), _as('armour below', 'armour below'), _as('amber seam', 'amber seam'), _as('cape cloth', 'matt suit'), _as('bright metal', 'scratch metal'), _as('second colour', 'repair'), _as('sole', 'sole'),
         _as('cape lining', 'matt suit'), _as('eye light', 'blade core'), _as('sign light', 'blade core'), mat('thruster light', (.30, .42, .50), .35, 0, (.55, 1.5, 2.6)), mat('skin', (.40, .22, .15), .5), mat('lips', (.32, .14, .11), .5)]      # only for looking at a part alone; what a suit wears stands in kit.py
C = dict(cloth=0, knit=1, plate=2, edge=3, under=4, light=5, metal=7, second=8, sole=9, thrust=13)
PACK, PACKD = V(.098, 1.236, -.178), unit(V(.05, -1, -.10)); PROPS = [('packL', 'chest', tuple(PACK)), ('packR', 'chest', tuple(PACK*V(-1, 1, 1)))]
JETS = dict(jets_heavy=[('jetB', 'chest', V(.150, 1.425, -.208), .045, .112), ('jetH', 'hips', V(.182, 1.034, -.142), .035, .094)], jets_light=[('jetB', 'chest', V(.152, 1.440, -.186), .030, .104), ('jetH', 'hips', V(.172, 1.034, -.128), .024, .086)])      # name, on what, joint, half its width, joint to mouth
JOINTS = dict(jetpack=PROPS, **{k: [(n+s, b, tuple(J*V(m, 1, 1))) for n, b, J, *_ in q for s, m in (('L', 1), ('R', -1))] for k, q in JETS.items()})
WEAR = .30                                                     # how much of the edges is worn bright
fr = lambda b: FR[b]
ldir = lambda b, a: fr(b).dir(np.atleast_1d(-np.radians(np.asarray(a, float))))
B_ = lambda p: sf.BOOT(p)-.0050
LEGS = lambda p: np.minimum(FORMP(p), B_(p))
TRUNK = lambda p: np.maximum(FORMP(p), np.hypot(p[..., 0], p[..., 2]+.018)-.190)      # without the arms
def bright(p, k=None):                                         # is the edge worn here? the same answer at the same place, in patches of a few centimetres
    p = np.asarray(p, float); s = (np.sin(p@V(71, 43, 29)+1.3)+np.sin(p@V(-37, 88, 53)+.4)+np.sin(p@V(59, -31, 97)+2.2))/3*.72+.5; return s < (WEAR if k is None else k)

# ---------------------------------------------------------------- builders
def _fn(P): return unit(np.cross(P[1]-P[0], P[2]-P[0])) if len(P) == 3 else unit(np.cross(P[2]-P[0], P[3]-P[1]))
class Piece:                                                   # flat faces with their colour, put into the figure in one go
    def __init__(q): q.v, q.t, q.n, q.m, q.k = [], [], [], [], 0
    def face(q, P, m, to=None, n=None, tri=None):
        P = np.asarray(P, float); g = _fn(P) if n is None else np.asarray(n, float); g = -g if to is not None and g@np.asarray(to, float) < 0 else g; i = len(P); q.v.append(P); q.n.append(np.broadcast_to(g, (i, 3))); q.m.append(np.full(i, C[m])); q.t.append((np.array([(0, j, j+1) for j in range(1, i-1)]) if tri is None else np.asarray(tri))+q.k); q.k += i
    def put(q, F, w, mirror=True, name='part', ao=True):       # one entry per colour: what simplifies and counts expects it
        v, t, n, m = map(np.concatenate, (q.v, q.t, q.n, q.m)); t = orient(v, t, n)
        for c in np.unique(m): k = t[m[t[:, 0]] == c]; u = np.unique(k); r = np.full(len(v), -1); r[u] = np.arange(len(u)); F.put(v[u], r[k], n[u], int(c), w, mirror, ao, name)
def lifted(G, f, inn, least=.0026):                            # flat faces cut through a round body: their corners go out until every face clears it
    r, c = G.shape[:2]; G = G.copy(); u = np.linspace(.08, .92, 6); a, b = (x.ravel() for x in np.meshgrid(u, u, indexing='ij')); W_ = np.stack([(1-a)*(1-b), (1-a)*b, a*(1-b), a*b], 1); D = unit(G-inn)
    for _ in range(5):
        up = np.zeros((r, c))
        for i in range(r-1):
            for j in range(c-1): need = np.maximum(least-f(W_@G[[i, i, i+1, i+1], [j, j+1, j, j+1]]), 0); k = need*2 > need.max(); x = (W_*need[:, None])[k].max(0)*1.3 if need.max() > 1e-4 else np.zeros(4); np.maximum.at(up, ([i, i, i+1, i+1], [j, j+1, j, j+1]), x)
        if up.max() < 1e-4: break
        G += D*up[..., None]
    return G
def shell(F, name, G, w, th=.010, m='plate', side='under', bev=.0021, back=False, mirror=True, inside=None, wear=None, over=None):
    """A stiff plate through the points G[row][column]. th = how far its wall goes in, inside = a point it looks away from, back = it is also seen from inside. m may be a function (row, column) -> colour."""
    G = np.asarray(G, float); r, c = G.shape[:2]; q = Piece(); inn = np.asarray(inside, float) if inside is not None else V(0, G[..., 1].mean(), -.02); G = G if over is None else lifted(G, over, inn); fn = np.zeros((r-1, c-1, 3)); vn = np.zeros_like(G)
    for i in range(r-1):
        for j in range(c-1): n = unit(np.cross(G[i+1, j+1]-G[i, j], G[i, j+1]-G[i+1, j])); n = -n if n@(G[i:i+2, j:j+2].mean((0, 1))-inn) < 0 else n; fn[i, j] = n; vn[i:i+2, j:j+2] += n
    vn = unit(vn); col = m if callable(m) else (lambda i, j: m); clean = lambda P: P[[a for a in range(len(P)) if length(P[a]-P[a-1]) > 1e-5]]
    for i in range(r-1):
        for j in range(c-1):
            P = clean(np.array([G[i, j], G[i, j+1], G[i+1, j+1], G[i+1, j]])); len(P) > 2 and q.face(P, col(i, j), fn[i, j])
            if back: H_ = G-vn*th; P = clean(np.array([H_[i, j], H_[i, j+1], H_[i+1, j+1], H_[i+1, j]])); len(P) > 2 and q.face(P, side, -fn[i, j])
    ring = [(0, j) for j in range(c)]+[(i, c-1) for i in range(1, r)]+[(r-1, j) for j in range(c-2, -1, -1)]+[(i, 0) for i in range(r-2, 0, -1)]; cell = lambda a: (min(a[0], r-2), min(a[1], c-2)); keep = [k for k in range(len(ring)) if length(G[ring[k]]-G[ring[k-1]]) > 1e-5]; ring = [ring[k] for k in keep]; R = np.array([G[a] for a in ring]); M = np.array([vn[a] for a in ring]); k = len(R)
    f = unit(np.roll(R, -1, 0)-R); o = np.cross(f, M); o = unit(o*np.sign((o*(R+np.roll(R, -1, 0)-2*R.mean(0))).sum())); p = np.roll(o, 1, 0); d = (o+p)/np.maximum(1+(o*p).sum(1), .45)[:, None]; A_ = R+d*bev-M*bev*.85; Z = A_-M*max(th-bev, .001)
    for i in range(k): j = (i+1) % k; q.face([R[i], R[j], A_[j], A_[i]], 'edge' if bright((R[i]+R[j])/2, wear) else col(*cell(ring[i])), o[i]*.7+M[i]*.7); q.face([A_[i], A_[j], Z[j], Z[i]], side, o[i])
    q.put(F, w, mirror, name); return G
def on(f, C_, D, g, far=.20): C_, D = np.asarray(C_, float).reshape(-1, 3), unit(np.asarray(D, float).reshape(-1, 3)); return march(f, C_, D, 0, far)+D*np.ravel(g+np.zeros(len(D)))[:, None]
def body_rows(rows, g, f=None):                                # rows of (degrees from the front, height[, more air]) -> points over the trunk
    o = []
    for r in rows: r = np.array([(*x, 0)[:3] for x in r], float); a = np.radians(r[:, 0]); D = np.stack([np.sin(a), 0*a, np.cos(a)], 1); o.append(on(f or TRUNK, np.stack([0*a, r[:, 1], np.full(len(a), -.018)], 1), D, g+r[:, 2]))
    return np.array(o)
def limb_rows(b, rows, g, f=None):                             # rows of (degrees round the limb, metres along the bone[, more air])
    o = []
    for r in rows: r = np.array([(*x, 0)[:3] for x in r], float); B = fr(b); o.append(on(f or FORMP, B.a+B.z*r[:, 1:2], ldir(b, r[:, 0]), g+r[:, 2], .16 if b == 'UA' else .092))
    return np.array(o)
def sleeve(F, name, b, sides, st, w, m='plate', lip='under', bev=.0030, top=None, end=None, f=None, inn=.010):
    """A tube with flat sides round a limb. sides = the way each side faces (degrees), st = [(metres along the bone, air)], top / end = rise of the rim at each corner. Every side is one plane, the corners are taken off."""
    B = fr(b); f = f or FORMP; a = np.arange(0, 360, 12.); D = ldir(b, a); n = ldir(b, sides); k = len(n); L = []
    for s, g in st:
        c = B.a+B.z*s; P = march(f, np.tile(c, (len(a), 1)), D, 0, .10)-c; h_ = (P@n.T).max(0)+g; L.append(np.array([c+np.linalg.lstsq(np.stack([n[j], n[(j+1) % k], B.z]), V(h_[j], h_[(j+1) % k], 0), rcond=None)[0] for j in range(k)]))
    L = np.array(L)                                            # station, corner
    if top is not None: L[0] -= (L[1]-L[0])/(st[1][0]-st[0][0])*np.asarray(top, float)[:, None]
    if end is not None: L[-1] += (L[-1]-L[-2])/(st[-1][0]-st[-2][0])*np.asarray(end, float)[:, None]
    q = Piece(); cut_ = lambda i, j, to: L[i, j]+(L[i, to]-L[i, j])*min(bev/max(length(L[i, to]-L[i, j]), 1e-6), .4); col = m if callable(m) else (lambda i, j: m); E_ = []
    for j in range(k):
        p, x = (j-1) % k, (j+1) % k; l, r, s = [cut_(i, p, j) for i in range(len(L))], [cut_(i, j, p) for i in range(len(L))], [cut_(i, j, x) for i in range(len(L))]
        for i in range(len(L)-1): q.face([l[i], r[i], r[i+1], l[i+1]], col(i, j), n[j]); q.face([r[i], s[i], s[i+1], r[i+1]], 'edge' if bright((r[i]+r[i+1])/2) else col(i, j), n[j]+n[x])
        E_ += [(l, r, j), (r, s, j)]
    for l, r, j in E_:
        for i, z in ((0, -1), (-1, 1)): c = B.a+B.z*((l[i]-B.a)@B.z); d = B.a+B.z*((r[i]-B.a)@B.z); u, v = unit(c-l[i]), unit(d-r[i]); q.face([l[i], r[i], r[i]+v*.0018+B.z*z*.0018, l[i]+u*.0018+B.z*z*.0018], 'edge' if bright(l[i], .42) else col(0 if i == 0 else len(L)-2, j), B.z*z-u); q.face([l[i]+u*.0018+B.z*z*.0018, r[i]+v*.0018+B.z*z*.0018, r[i]+v*inn, l[i]+u*inn], lip, B.z*z)
    q.put(F, w, True, name); return L
def blade(F, name, O, X, Y, poly, th, w, m='plate', bev=.004, mirror=True, wear=.42):
    """A flat fin: outline poly in the plane O + X x + Y y, thickness th, both sides ground to a sharp edge all round."""
    O, X, Y = np.asarray(O, float), unit(np.asarray(X, float)), np.asarray(Y, float); Y = unit(Y-X*(X@Y)); Z = np.cross(X, Y); P = np.asarray(poly, float); A2 = np.roll(P, -1, 0); P = P if (P[:, 0]*A2[:, 1]-P[:, 1]*A2[:, 0]).sum() > 0 else P[::-1]; k = len(P); f = unit(np.roll(P, -1, 0)-P); n = np.stack([-f[:, 1], f[:, 0]], 1); p = np.roll(n, 1, 0); I = P+(n+p)/np.maximum(1+(n*p).sum(1), .40)[:, None]*bev
    at = lambda q, z: O+X*q[..., :1]+Y*q[..., 1:]+Z*z; T = np.array(tessellate_polygon([[Vector((*x, 0)) for x in I]])); q = Piece(); E_ = at(P, 0.)
    for s in (1, -1):
        S_ = at(I, s*th/2); q.face(S_, m, None, Z*s, T)
        for i in range(k): j = (i+1) % k; q.face([S_[i], S_[j], E_[j], E_[i]], 'edge' if bright((E_[i]+E_[j])/2, wear) else m, Z*s-(X*n[i, 0]+Y*n[i, 1])*.5)
    q.put(F, w, mirror, name)
def lump(F, name, P, w, m='plate', bevel=.0026, mirror=True, sym=False, wear=None):      # a convex block round the points, its chamfers worn in places
    v, t, n, k = block(P, bevel, sym); t = orient(v, t, n); c = (k[t] == 1).all(1); b = c & np.array([bright(x, wear) for x in v[t].mean(1)])
    for s, a in ((~b, m), (b, 'edge')):
        if s.any(): g = t[s]; i = np.unique(g); r = np.full(len(v), -1); r[i] = np.arange(len(i)); F.put(v[i], r[g], n[i], C[a], w, mirror and not sym, True, name)
def box8(p, X, Y, Z, s, t=(1, 1), sh=(0, 0)): return [p+X*a*s[0]*(t[0] if c else 1)+Y*(b*s[1]*(t[1] if c else 1)+(sh[1] if c else 0))+Z*(s[2] if c else 0) for a in (1, -1) for b in (1, -1) for c in (0, 1)]      # a block on a surface: half sizes and height, how much smaller the top is
def strip(F, P, N, w, wd=.0036, m='light', mirror=True, name='light'): P = np.asarray(P, float); F.ribbon(P, np.broadcast_to(unit(N), P.shape).copy(), np.full(len(P), wd), .0010, C[m], w, mirror, True, name)
def nozzle(F, p, n, r, w, k=8, deep=.012, m='under', name='nozzle', mirror=True, glow=.62):
    """A round outlet: a ring with a bright lip, in it a dark cone, and at its bottom the light."""
    for prof, c, cap in (([(r*1.04, -deep), (r*1.10, .0), (r*1.04, .0035)], m, False), ([(r*1.04, .0035), (r*.88, .0035)], 'metal', False), ([(r*.88, .0035), (r*glow, -deep*.55)], 'under', False), ([(r*glow, -deep*.55), (r*glow, -deep*.56)], 'thrust', True)):
        v, t, q = sf.turned(p, n, prof, k, cap); q = -q if c == 'under' and prof[0][0] == r*.88 else q; F.put(v, orient(v, t, q), q, C[c], w, mirror, True, name)

# ---------------------------------------------------------------- boots
def _outline(n):                                               # the edge of the sole from above at n places
    from skimage import measure
    gx, gz = np.arange(.05, .26, .002), np.arange(-.17, .25, .002); X, Z = np.meshgrid(gx, gz, indexing='ij'); c = max(measure.find_contours(np.min([sf.BOOT(np.stack([X, np.full(X.shape, y), Z], -1)) for y in (.020, .030, .040, .050)], 0), .0010), key=len); q = np.stack([np.interp(c[:, 0], np.arange(len(gx)), gx), np.interp(c[:, 1], np.arange(len(gz)), gz)], 1); u = np.concatenate([[0], np.cumsum(length(np.diff(q, axis=0)))]); s = (np.arange(n)+.5)/n*u[-1]; q = np.stack([np.interp(s, u, q[:, i]) for i in (0, 1)], 1); T_ = np.roll(q, -1, 0)-np.roll(q, 1, 0); m = unit(np.stack([T_[:, 1], -T_[:, 0]], 1)); return q, m*np.sign((m*(q-q.mean(0))).sum())
def _sole(F, rows, n=14, arch=0.):                             # rows of (out, height, colour below it); arch: how much it is hollow under the middle of the foot
    q, m = _outline(n); up = arch*bump(q[:, 1]-.020, .034); R = [np.stack([q[:, 0]+m[:, 0]*o, y+up*(y < .016), q[:, 1]+m[:, 1]*o], 1) for o, y, _ in rows]; P = Piece(); c = V(q[:, 0].mean(), .03, q[:, 1].mean())
    for a, b, (_, _, k) in zip(R[:-1], R[1:], rows): [P.face([a[i], a[(i+1) % n], b[(i+1) % n], b[i]], k, (a[i]-c)*V(1, 0, 1)) for i in range(n)]
    P.face(R[-1], 'sole', None, V(0, -1, 0), np.array(tessellate_polygon([[Vector((x[0], x[2], 0)) for x in R[-1]]]))); P.put(F, F.body_w, True, 'sole')
def _over(F, z0, y0, wd, g, m, th=.0065, n=5, lean=.55, point=.012):      # one blade across the instep; its front edge runs out in a point
    k = np.linspace(-1, 1, n); D = np.stack([k*1.05, np.ones(n), np.full(n, lean)], 1); x = np.interp(z0, [-.03, .02, .14], [.130, .1335, .146]); G = [on(B_, np.stack([x+k*.012, np.full(n, y0-.02), z0+s*wd/2+point*(1-np.abs(k))*(1 if s > 0 else .6)-.01], 1), D, g) for s in (1, -1)]; shell(F, 'instep', G, F.body_w, th, m, inside=V(x, y0-.03, z0-.03))
def _heel(F, y0, y1, g, m='plate', a=64, n=5): k = np.radians(np.linspace(-a, a, n)); D = np.stack([np.sin(k), 0*k, -np.cos(k)], 1); shell(F, 'heel', [on(B_, np.stack([np.full(n, .130), y+0*k, np.full(n, -.030)], 1), D, g) for y in (y1+.022*np.cos(k*1.2), y0)], F.body_w, .0065, m, inside=V(.13, y0, -.02))
def _upper(F):                                                 # the cloth of the boot, sculpted once for both kinds
    old, F.id = F.id, 'night_parts'
    try: sf.garment(F, 'boot', lambda p: np.maximum(np.maximum(sf.BOOT(p)-.0036, p[..., 1]-(.166+.10*np.abs(p[..., 2]+.022))), .014-p[..., 1]), (V(.02, -.01, -.16), V(.27, .20, .26)), .0036, 240, [], [], lambda c, l, near: np.full(len(c), C['cloth']), bend=False, middle=False)
    finally: F.id = old
def boots_soft(F):
    """Quiet boots: a thin hollow sole, blades over the instep, a shin guard with a point above and below, straps wound over cloth, a hook at the heel to hang by."""
    _upper(F); _sole(F, [(-.001, .027, 'under'), (.0048, .0205, 'cloth'), (.0052, .0105, 'sole'), (.0020, .0045, 'sole')], 14, .0070)
    _over(F, .150, .020, .040, .0008, 'plate'); _over(F, .112, .034, .038, .0024, 'under'); _over(F, .076, .052, .038, .0040, 'plate'); _heel(F, .030, .072, .0012)
    s = {'shinL': 1}; mid = K+(A-K)*.4; a = np.array([-62, -30, 0, 30, 62.])
    sleeve(F, 'bootleg', 'SN', [0, 60, 120, 180, 240, 300], [(.120, .0080), (.235, .0060), (.352, .0060)], s, 'cloth', 'under', .010, top=[.020, -.006, -.018, -.018, -.006, .020], f=LEGS)
    shell(F, 'shin', limb_rows('SN', [[(x*.80, .056+.034*abs(x/62)) for x in a], [(x, .150, .006*(x == 0)) for x in a], [(x*.92, .245, .006*(x == 0)) for x in a], [(x*.60, .345-.030*abs(x/62)) for x in a]], .0165, LEGS), s, .012, 'plate', inside=mid, over=LEGS)
    shell(F, 'shinstep', limb_rows('SN', [[(-17, .112), (0, .092), (17, .112)], [(-20, .170), (0, .170, .005), (20, .170)], [(-9, .285), (0, .305), (9, .285)]], .0245, LEGS), s, .008, 'under', inside=mid)
    for y, t in ((.160, .022), (.215, -.018), (.270, .020)): k = np.linspace(64, 296, 7); shell(F, 'strap', limb_rows('SN', [[(x, y+t*np.cos(np.radians(x-90))+e) for x in k] for e in (-.0105, .0105)], .0135, LEGS), s, .005, 'under', bev=.0014, inside=mid, wear=0)
    blade(F, 'hook', V(.130, .078, -.092), V(0, 0, -1), V(0, 1, 0), [(-.012, -.020), (.010, -.018), (.016, .004), (.024, .012), (.024, .024), (-.012, .028)], .014, F.body_w, 'under', .0030)
HEEL_Z = -.026
def boots_thrust(F):
    """Boots that carry him: a thick sole with a nozzle under heel and ball, a closed shaft of flat sides, a duct down the calf that blows out behind the heel, one low fin outside."""
    _upper(F); _sole(F, [(-.003, .047, 'plate'), (.0095, .0370, 'plate'), (.0125, .0150, 'under'), (.0060, .0040, 'sole')], 14)
    for z, r in ((HEEL_Z, .0245), (.120, .0205)): nozzle(F, V(float(np.interp(z, [-.03, .02, .14], [.130, .1335, .146])), .0030, z), V(0, -1, 0), r, F.body_w, 8, .0010, glow=.70)
    _over(F, .150, .022, .046, .0025, 'plate', .009); _over(F, .108, .037, .044, .0050, 'under', .009); _over(F, .068, .057, .046, .0075, 'plate', .009); _heel(F, .036, .072, .0040, a=70)
    s = {'shinL': 1}; mid = K+(A-K)*.4
    sleeve(F, 'shaft', 'SN', [0, 52, 104, 156, 204, 256, 308], [(.085, .0105), (.165, .0080), (.262, .0060), (.330, .0045)], s, lambda i, j: 'under' if j in (3, 4) or i == 2 else 'plate', top=[.022, .002, -.018, -.022, -.018, .002, .022], end=[.002, .0, -.006, -.010, -.006, .0, .002], f=LEGS)
    for a0, a1, m in ((-78, 78, 'plate'), (96, 264, 'under')): k = np.linspace(a0, a1, 6); shell(F, 'ankle', limb_rows('SN', [[(x, .318-.016*abs(np.cos(np.radians(x)))) for x in k], [(x, .372-.010*np.cos(np.radians(x))) for x in k]], .0062 if a0 < 0 else .0040, LEGS), s, .008, m, inside=K+(A-K)*.8, over=LEGS)
    a = np.array([-30, -11, 11, 30.]); shell(F, 'shin', limb_rows('SN', [[(x*.7, .050+.020*abs(x/30)) for x in a], [(x, .110, .003) for x in a], [(x, .215, .003) for x in a], [(x*.60, .322-.018*abs(x/30)) for x in a]], .0205, LEGS), s, .010, 'plate', inside=mid, over=LEGS)
    Bz, bk = fr('SN').z, ldir('SN', 180)[0]; X = V(1, 0, 0); c = lambda q, o: K+Bz*q+bk*o      # the duct: starts flat at the calf, grows downward, cut off straight above the heel
    lump(F, 'duct', [c(q, o)+X*x*e for q, o, x in ((.092, .060, .010), (.130, .088, .016), (.225, .106, .028), (.318, .100, .031), (.330, .040, .036), (.160, .050, .034)) for e in (1, -1)], s, 'plate', .0034)
    o = c(.3300, .071); q = Piece()
    for x0, x1, y0, y1, m, h in ((-.027, .027, -.018, .022, 'under', .0006), (-.0235, -.0040, -.013, .017, 'thrust', .0014), (.0040, .0235, -.013, .017, 'thrust', .0014)): q.face([o+X*x+bk*y+Bz*h for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], m, Bz, Bz)
    q.put(F, s, True, 'nozzle'); [blade(F, 'vane', o+X*u-Bz*.010, bk, Bz, [(-.020, 0), (.025, 0), (.018, .020), (-.016, .020)], .0044, s, 'under', .0016) for u in (-.030, .0, .030)]
    strip(F, [c(.150, .0945), c(.215, .1060)], bk, s, .0050, 'thrust'); d = ldir('SN', 112)[0]; blade(F, 'fin', K+d*.040, Bz, d, [(.296, .004), (.290, .026), (.170, .046), (.096, .046), (.092, .008)], .009, s, 'plate', .0040)

# ---------------------------------------------------------------- thrusters in palm and back
def _palm(): X_, Z_ = flesh.HM[:, 0], flesh.HM[:, 2]; c = W+Z_*.058+X_*.004; return march(lambda p: flesh.HAND(p)-.0015, [c], [-flesh.HY], 0, .06)[0], -flesh.HY, X_, Z_
def palms(F):
    p, n, X_, Z_ = _palm(); w = {'handL': 1}; nozzle(F, p+n*.0035, n, .0185, w, 8, .0050); lump(F, 'palmfoot', box8(p-n*.004-Z_*.026, X_, Z_, n, (.0110, .020, .0075), (.7, .8)), w, 'under', .0016); strip(F, on(FORMP, [W-fr('FA').z*s for s in (.060, .040, .020)], np.tile(n, (3, 1)), .0135), n, {'foreL': 1}, .0045, 'thrust')
def jetpack(F):
    """A slim pack: two pods like shut blades that run apart downward, under each a nozzle that turns, on each one swept fin, cut square, that stands out beside the ribs."""
    ch = 'chest'; z0 = -.124
    lump(F, 'pod', [(.018, 1.516, z0), (.064, 1.526, z0+.010), (.022, 1.492, z0-.030), (.058, 1.502, z0-.028), (.028, 1.410, z0-.056), (.082, 1.418, z0-.050), (.066, 1.262, z0-.062), (.122, 1.268, z0-.054), (.066, 1.246, z0+.004), (.130, 1.252, z0+.018), (.104, 1.410, z0+.010)], ch, 'plate', .0034)
    lump(F, 'podstep', [(.036, 1.474, z0-.034), (.060, 1.478, z0-.030), (.040, 1.452, z0-.050), (.066, 1.454, z0-.045), (.068, 1.312, z0-.068), (.100, 1.316, z0-.061), (.072, 1.292, z0-.052), (.102, 1.296, z0-.046)], ch, 'under', .0024)
    lump(F, 'spineblock', [(.020, 1.500, z0), (.016, 1.486, z0-.022), (.036, 1.290, z0+.004), (.030, 1.320, z0-.036), (.020, 1.420, z0-.038)], ch, 'under', 0, sym=True); strip(F, [(0, 1.476, z0-.0275), (0, 1.420, z0-.0400), (0, 1.345, z0-.0385)], V(0, 0, -1), ch, .0060, 'thrust', False); strip(F, [(.058, 1.440, z0-.0535), (.084, 1.320, z0-.0660)], V(.1, 0, -1), ch, .0044, 'thrust')
    n = unit(V(.20, .05, -1))
    def fin(p, d, poly, th, m, b): X = unit(V(*d)); Y = np.cross(n, X); blade(F, 'packfin', V(*p), X, Y if Y[1] > 0 else -Y, poly, th, ch, m, b)
    fin((.074, 1.476, z0-.018), (.80, -.60, 0), [(-.014, .034), (.110, .030), (.236, .006), (.216, -.052), (.100, -.040), (.002, -.044)], .013, 'plate', .0048); fin((.100, 1.418, z0-.010), (.80, -.60, 0), [(.010, .012), (.112, .008), (.106, -.018), (.006, -.022)], .020, 'under', .0040)
    d = PACKD; F.put(*sf.turned(PACK, d, [(.018, .012), (.024, .0), (.024, -.018), (.012, -.026)], 8), C['under'], 'packL', True, name='joint'); nozzle(F, PACK+d*.076, d, .0320, 'packL', 10, .0420); F.put(*sf.turned(PACK+d*.030, d, [(.0225, -.022), (.0345, .004)], 10, False), C['plate'], 'packL', True, name='nozzle'); F.put(*sf.turned(PACK+d*.056, d, [(.0350, .008), (.0385, .0), (.0350, -.008)], 10, False), C['plate'], 'packL', True, name='nozzle')
def backplates(F):
    """Two short square plates on the shoulder blades, each with three vents: furnace doors, nothing moves."""
    ch = 'chest'; z0 = -.128; lump(F, 'door', [(x, y, z0-z) for x, y, z in ((.022, 1.508, -.010), (.118, 1.516, -.016), (.018, 1.318, -.010), (.128, 1.326, -.020), (.030, 1.492, .042), (.106, 1.498, .036), (.028, 1.338, .046), (.112, 1.344, .038))], ch, 'plate', .0030)
    for i in range(3):
        y = 1.462-.046*i; q = Piece(); at = lambda x, y, g: V(x, y, z0-.0455-.004*(1.498-y)/.16+.0065*(x-.030)/.076-g); q.face([at(x, v, .0012) for x, v in ((.040, y-.012), (.098, y-.012), (.098, y+.012), (.040, y+.012))], 'thrust', V(0, 0, -1)); q.put(F, ch, True, 'vent'); lump(F, 'louvre', [at(x, y+a, g) for x in (.036, .102) for a, g in ((.019, 0), (.019, .008), (.004, .016), (.000, .014), (.010, 0))], ch, 'under', .0016)
    lump(F, 'hingebar', [(.014, 1.500, z0), (.010, 1.490, z0-.034), (.014, 1.330, z0), (.010, 1.340, z0-.038)], ch, 'under', 0, sym=True)
def jets(F, kind):
    """Four short square nozzles that swivel, two at the shoulder blades and two at the hips: a flat slot as mouth, a coloured rim round it, bars in it. Heavy: a block with ribs. Light: narrow and drawn in."""
    X, Y, Z = np.eye(3); hv = kind == 'jets_heavy'; box = lambda c, x, y, z: [c+V(a*x, b*y, e*z) for a in (1, -1) for b in (1, -1) for e in (1, -1)]
    for nm, base, J, a, L in JETS[kind]:
        w = nm+'L'; q = .029 if hv else .021; lump(F, 'jet', [J+V(s*a*k, y, e*z) for s in (1, -1) for e in (1, -1) for k, y, z in ((.78, .013, .015), (1, -.032, q), ((.97, .90)[not hv], .024-L, q*.86))], w, 'plate', .0032)
        O = J-Y*L; A_, c = a+.005, q+.002; lo = [(a*.88, q*.62, .030), (A_, c, .026), (A_, c, .002), (A_-.0025, c-.0025, 0), (A_-.0085, c-.0085, 0), (A_-.0130, c-.0120, .021)]; R = [np.array([O+V(s*x, h, e*z) for s, e in ((1, 1), (1, -1), (-1, -1), (-1, 1))]) for x, z, h in lo]; P = Piece()
        for i in range(5): [P.face([R[i][j], R[i][(j+1) % 4], R[i+1][(j+1) % 4], R[i+1][j]], 'under' if i == 4 else 'second', ((R[i][j]+R[i][(j+1) % 4])/2-O)*V(1, 0, 1)*(-1 if i == 4 else 1)-Y*(.04 if i in (2, 3) else 0)+Y*(.03 if i == 0 else 0)) for j in range(4)]
        P.face(R[5], 'thrust', -Y, -Y); P.put(F, w, True, 'jetrim')
        for x in ((-.34, .34) if hv else (0,)): lump(F, 'vane', box(O+V(x*a, .011, 0), .0016, .009, c-.0090), w, 'under', 0)
        for y in ((-.046, -.066) if hv else ()): lump(F, 'rib', box(J+V(0, y, -q+.001), a*.72, .0052, .0055), w, 'under', 0)
        lump(F, 'pin', [J+V(s*a*.90, np.sin(t)*.0190, np.cos(t)*.0190) for s in (1, -1) for t in np.arange(6)*np.pi/3], base, 'under', 0)
        p = on(TRUNK, [[J[0], J[1], 0]], -Z, -.004)[0] if base == 'chest' else body_rows([[(np.degrees(np.arctan2(J[0], J[2]+.018)), J[1])]], -.004)[0, 0]; n = unit(J-p); lump(F, 'jetarm', box8(p, unit(np.cross(Y, n)), Y, n, (.0165, .0220, length(J-p)), (.80, .62)), base, 'plate', .0024)
def sockets(palm=False, boots=False, pack=False, door=False, jet=None):              # places for flames: name -> [bone, place seen from the joint, direction the flame goes]
    o = {}; r = lambda v: np.round(np.asarray(v, float), 4).tolist(); m = V(-1, 1, 1); J_ = {**bones.J, **{n: p for q in JOINTS.values() for n, _, p in q}}; J_.update({n: p for n, _, p in JOINTS.get(jet, ())})
    def pair(n, b, p, d):
        for s, k in (('L', 1), ('R', m)): o[n+s] = [b+s, r(p*k-V(*J_[b+s])), r(unit(d)*k)]
    if palm: p, n, *_ = _palm(); pair('palm', 'hand', p+n*.008, n)
    if boots: pair('jet', 'foot', A+V(0, -.085, 0), V(0, -1, 0)); pair('calf', 'shin', K+fr('SN').z*.332+ldir('SN', 180)[0]*.072, fr('SN').z)
    if pack: pair('pack', 'pack', PACK+PACKD*.076, PACKD)
    if door: pair('door', 'fore', limb_rows('FA', [[(102, .150)]], .0260)[0, 0], ldir('FA', 102)[0])      # the ray leaves where the forearm glows
    for n, _, J, _, L in JETS.get(jet, ()): pair(n, n, J-V(0, L, 0), V(0, -1, 0))
    return o

# ---------------------------------------------------------------- gauntlets
def gauntlets(F, kind, palm=False):                            # nothing on a forearm ends in a point or stands out as a row of fins
    w = {'foreL': 1}; B = fr('FA'); Bz = B.z; d = lambda a: ldir('FA', a)[0]; at = lambda s: B.a+Bz*s; col = lambda i, j: 'under' if i == 2 or j == 4 else 'plate'
    if kind == 'swept':                                        # one long plate from wrist to elbow, one edge of it dead straight, the other leaning away
        sleeve(F, 'gaunt', 'FA', [20, 90, 145, 200, 270, 325], [(.080, .0110), (.150, .0085), (.250, .0075), (.278, .0115)], w, col, top=[.002, .010, .010, -.010, -.014, -.008])
        S = (.030, .110, .200, .284); shell(F, 'long', limb_rows('FA', [[(88+e*k, s, .0035*(0 < k < 1)) for k in (0, .5, 1)] for s, e in zip(S, (74, 64, 52, 40))], .0215), w, .015, 'plate', bev=.0028, inside=at(.15), over=FORMP); shell(F, 'longstep', limb_rows('FA', [[(95+e*k, s) for k in (0, 1)] for s, e in ((.052, 34), (.150, 30), (.250, 20))], .0310), w, .009, 'under', inside=at(.15))
        shell(F, 'back', limb_rows('FA', [[(a, s) for a in (6, 40, 78)] for s in (.086, .160, .240)], .0165), w, .009, 'plate', inside=at(.15), over=FORMP); strip(F, limb_rows('FA', [[(83.5, .080), (83.5, .245)]], .0150)[0], d(83), w, .0036)
    elif kind == 'saw':                                        # a closed ridge along the outer side with shallow square notches, level with itself, two rails beside it
        L = sleeve(F, 'gaunt', 'FA', [45, 105, 165, 225, 285, 345], [(.075, .0110), (.150, .0085), (.250, .0075), (.278, .0115)], w, col, top=[.010, .010, -.008, -.014, -.010, .0]); a, b = (L[0, 0]+L[0, 1])/2, (L[2, 0]+L[2, 1])/2; ln = length(b-a); Y = unit(b-a); Z = unit(d(105)-Y*(Y@d(105))); X = np.cross(Y, Z)
        lump(F, 'ridge', box8(a+Y*ln*.50-Z*.002, X, Y, Z, (.0118, ln*.475, .0150), (.76, .985)), w, 'under', 0)
        for i in range(5): lump(F, 'ridge', box8(a+Y*ln*(.115+.1925*i)-Z*.001, X, Y, Z, (.0126, ln*.084, .0175), (.74, .95)), w, 'plate', 0)
        for a_ in (68, 142): shell(F, 'rail', limb_rows('FA', [[(a_+e, s) for s in (.095, .170, .240)] for e in (-9, 9)], .0170), w, .008, 'plate', bev=.0020, inside=at(.17), over=FORMP)
        shell(F, 'back', limb_rows('FA', [[(a_, .072+.0006*abs(a_-18)) for a_ in (-24, 4, 32, 52)], [(a_, .150) for a_ in (-24, 4, 32, 52)], [(18+(a_-18)*.6, .232-.0004*abs(a_-18)) for a_ in (-24, 4, 32, 52)]], .0165), w, .008, 'plate', inside=at(.15), over=FORMP); strip(F, limb_rows('FA', [[(18, .095), (18, .205)]], .0190)[0], d(18), w, .0036)
    else:                                                      # two half shells that part along the whole forearm; between them it glows, two bolts hold them
        for a0, a1, m in ((-66, 92, 'plate'), (112, 284, 'plate')):
            k = np.linspace(a0, a1, 5); shell(F, 'half', limb_rows('FA', [[(x, s) for x in k] for s in (.062, .150, .236)], .0150), w, .013, m, bev=.0028, inside=at(.15), over=FORMP); k = np.linspace(a0+4, a1-4, 5); shell(F, 'cuff', limb_rows('FA', [[(x, s) for x in k] for s in (.243, .284)], .0125), w, .010, 'under', inside=at(.26), over=FORMP); k = np.linspace(a0+26, a1-26, 3); shell(F, 'step', limb_rows('FA', [[(x, s) for x in k] for s in (.082, .150, .214)], .0240), w, .010, 'under', inside=at(.15), over=FORMP)
        strip(F, limb_rows('FA', [[(102, s) for s in (.070, .125, .180, .232)]], .0050)[0], d(102), w, .0110); strip(F, limb_rows('FA', [[(289, s) for s in (.080, .150, .228)]], .0050)[0], d(289), w, .0060)
        for s in (.096, .200): p = limb_rows('FA', [[(102, s)]], .0100)[0, 0]; lump(F, 'latch', box8(p, unit(np.cross(d(102), Bz)), Bz, d(102), (.0150, .0070, .0110), (.80, .74)), w, 'metal', 0)
    if palm: palms(F)

# ---------------------------------------------------------------- shoulders
def _slide(F):                                                 # near the neck they stay with the chest, further out they go with the shoulder
    def f(p): r = np.zeros((len(p), len(F.bones))); k = step_(np.abs(p[:, 0]), .115, .190); r[:, F.B['chest']] = 1-k; r[:, F.B['shoulderL']] = k; return r
    return f
def _cap(F, name, s0, s1, g, a0, a1, tip, w, m, n=5, rows=2, th=.009, lead=0.):      # one lame round the upper arm: degrees a0..a1, from s0 to s1 along it, its lower edge drawn out to a point of `tip`
    a = np.linspace(a0, a1, n); u = np.abs(np.linspace(-1, 1, n)); return shell(F, name, limb_rows('UA', [[(x, s0-lead*(1-q)+(s1-s0)*t+tip*(1-q)**1.2*t-.012*q*t) for x, q in zip(a, u)] for t in np.linspace(0, 1, rows)], g), w, th, m, inside=SH+fr('UA').z*(s0+s1)/2, over=FORMP)
def _yoke(F, g, m='plate', x1=.176, wide=1., th=.010):         # over the trapezius from the collar to the shoulder: front edge, ridge, back edge
    x = np.array([.104, .138, x1]); G = []
    for k, dz in ((.8, .056*wide), (1, .022), (1, -.030), (.8, -.074*wide)): G.append(on(FORMP, np.stack([x, np.interp(x, [.08, .18, .235], [1.500, 1.485, 1.450]), np.full(3, -.026)], 1), np.stack([np.interp(x, [.08, .18, .235], [.12, .45, .9]), np.ones(3), np.full(3, dz/.075)], 1), g*k))
    shell(F, 'yoke', G, _slide(F), th, m, inside=V(.12, 1.45, -.026), over=lambda p: FORMP(p)-.0050)      # the collar of the cloth stands off the body here
def shoulders(F, kind):
    s_, ar, ud = 'shoulderL', {'armL': 1}, ldir('UA', 90)[0]
    if kind == 'light':                                        # one long drop over the shoulder with a raised line on it
        _yoke(F, .0070, 'under', .165, .8, .008); _cap(F, 'cap', -.022, .058, .0200, 26, 154, .060, s_, 'plate', 7, 3, .011); _cap(F, 'cap2', -.006, .056, .0290, 64, 116, .046, s_, 'under', 3, 3, .009); _cap(F, 'cap3', .062, .118, .0130, 34, 146, .040, ar, 'plate', 5, 2, .009); _cap(F, 'cap4', .118, .160, .0085, 46, 134, .030, ar, 'under', 5, 2, .007)
    elif kind == 'layered':                                    # four lames like shut feathers, each with its own point, one point under the other
        _yoke(F, .0090)
        for i, (s0, s1, g, a, tip, w, m) in enumerate(((-.040, .022, .0460, 68, .034, s_, 'plate'), (.010, .066, .0370, 64, .034, s_, 'under'), (.056, .114, .0280, 58, .032, ar, 'plate'), (.104, .160, .0180, 50, .030, ar, 'under'))): _cap(F, f'lame{i}', s0, s1, g, 90-a, 90+a, tip, w, m, 5, 3 if i == 0 else 2, .012, .010)
    elif kind == 'heavy':                                      # a block over each shoulder, cut off straight, its outer ridge standing up
        _yoke(F, .0140, 'under', .170, 1.1, .014); lump(F, 'pauldron', [(.150, 1.578, .048), (.146, 1.584, -.090), (.206, 1.612, .040), (.206, 1.616, -.086), (.262, 1.590, .034), (.264, 1.592, -.078), (.288, 1.508, .046), (.290, 1.506, -.088), (.268, 1.470, .066), (.268, 1.468, -.108), (.190, 1.492, .086), (.186, 1.494, -.126), (.150, 1.540, .072), (.146, 1.545, -.112)], _slide(F), 'plate', .0030)
        lump(F, 'pauldronstep', [(.190, 1.606, .020), (.190, 1.608, -.066), (.202, 1.6245, .012), (.202, 1.6265, -.056), (.256, 1.6045, .010), (.258, 1.6055, -.054), (.268, 1.588, .018), (.268, 1.590, -.064)], _slide(F), 'under', .0026)
        _cap(F, 'cap', .046, .112, .0300, 34, 146, .030, ar, 'plate', 5, 2, .014); _cap(F, 'cap2', .106, .166, .0190, 42, 138, .030, ar, 'under', 5, 2, .011); strip(F, [(.2895, 1.520, .020), (.2915, 1.520, -.060)], V(1, .25, 0), s_, .0050)
    else:                                                      # a collar behind the head, cut off level, a hand higher on his left; open in front, a gap at the back
        d = np.radians([40, 64, 92, 120, 148, 174.]); lo = np.array([1.548, 1.556, 1.560, 1.560, 1.556, 1.556]); r0 = np.array([.112, .124, .128, .130, .128, .124]); D = np.stack([np.sin(d), 0*d, np.cos(d)], 1); O = V(0, 0, -.022); up = V(0, 1, 0); c = {'chest': 1}
        for s, H_ in ((1, 1.742), (-1, 1.686)):
            m = V(s, 1, 1); hi = np.array([H_-.050]+[H_]*5); r1 = r0+(hi-lo)*np.array([.10, .16, .20, .22, .22, .20]); shell(F, 'collar', np.array([O+D*(r0*(1-t)+r1*t)[:, None]+up*(lo*(1-t)+hi*t)[:, None] for t in (1, .5, 0)])*m, c, .012, lambda i, j: 'plate' if i == 0 or j % 2 else 'under', bev=.0028, back=True, inside=V(0, 1.62, -.022), mirror=False)
            shell(F, 'collarfoot', np.array([O+D*(r0+.013)[:, None]+up*(lo+q)[:, None] for q in (.040, -.012)])*m, c, .012, 'plate', inside=V(0, 1.56, -.022), mirror=False)
        _yoke(F, .0140, 'under', .172, 1., .012); _cap(F, 'cap', -.030, .050, .0380, 26, 154, .010, s_, 'plate', 6, 3, .016); _cap(F, 'cap2', .046, .108, .0260, 34, 146, .008, ar, 'under', 5, 2, .012); _cap(F, 'cap3', .104, .160, .0170, 42, 138, .006, ar, 'plate', 5, 2, .010)

# ---------------------------------------------------------------- chests: between 1.36 and 1.50 m and 0.11 m to each side nothing stands more than 11 mm off the body
def _mir(r): return [(-a, *x) for a, *x in r[::-1] if a]+list(r)      # a row given from the middle to the left, both sides
def _plates(F):
    def tr(name, rows, g, m='plate', th=.010, both=False, **k): return shell(F, name, body_rows([_mir(r) for r in rows] if both else rows, g), F.body_w, th, m, mirror=not both, over=lambda q: TRUNK(q)-.0035, inside=V(0, np.mean([x[1] for r in rows for x in r]), -.02), **k)
    return tr
def chest_slim(F):
    """One drawn line from shoulder to belt: two breast plates, three chevrons, a narrow plate on each side, blades over the back."""
    tr = _plates(F); tr('pec', [[(3, 1.496), (20, 1.512), (38, 1.526), (56, 1.500)], [(3, 1.462), (18, 1.466), (36, 1.470), (60, 1.458)], [(3, 1.404), (18, 1.402), (36, 1.404), (62, 1.410)], [(3, 1.372), (18, 1.362), (38, 1.364), (60, 1.384)]], .0085); tr('pecedge', [[(63, 1.484), (78, 1.470)], [(66, 1.440), (80, 1.436)], [(65, 1.398), (78, 1.402)]], .0110, 'under', .008)
    for i in range(3): y = 1.340-.066*i; k = 1-.10*i; tr(f'chevron{i}', [[(0, y-.020), (16*k, y-.004), (46*k, y+.012)], [(0, y-.064), (16*k, y-.044), (40*k, y-.020)]], .0125, 'plate' if i % 2 == 0 else 'under', .008, both=True)
    tr('flank', [[(66, 1.376), (84, 1.384), (100, 1.340)], [(60, 1.290), (80, 1.285), (102, 1.265)], [(56, 1.215), (74, 1.180), (96, 1.180)]], .0110, 'under')
    tr('wingplate', [[(168, 1.505), (140, 1.522), (116, 1.468)], [(168, 1.420), (138, 1.418), (110, 1.400)], [(168, 1.300), (150, 1.262), (118, 1.330)]], .0160); tr('loin', [[(166, 1.262), (146, 1.228), (116, 1.262)], [(166, 1.120), (142, 1.108), (112, 1.130)]], .0110, 'under')
    for i in range(4): y = 1.490-.100*i; shell(F, 'spine', body_rows([[(191, y), (180, y+.010), (169, y)], [(191, y-.074), (180, y-.092), (169, y-.074)]], .0205 if i < 2 else .0165), F.body_w, .010, 'plate', mirror=False, over=TRUNK)
    tr('gorget', [[(7, 1.536), (30, 1.556), (62, 1.566)], [(6, 1.508), (24, 1.522), (50, 1.538)]], .0120, 'under', .009); tr('nape', [[(180, 1.572), (150, 1.576), (118, 1.572)], [(180, 1.528), (152, 1.538), (128, 1.534)]], .0110, 'under', .009)
    for i in range(2): y = 1.170-.052*i; tr(f'belly{i}', [[(26-4*i, y), (44-3*i, y+.020), (60, y+.006)], [(20-4*i, y-.040), (38-3*i, y-.026), (58, y-.036)]], .0095, 'plate' if i else 'under', .007)
    strip(F, body_rows([[(8, 1.352), (28, 1.349), (48, 1.360)]], .0100)[0], V(.3, 0, 1), F.body_w, .0036)
def chest_heavy(F):
    """Armour against heavy blows: a thick frame round the place of the sign, broad bands round the belly that push together, a back like a door."""
    tr = _plates(F); tr('pec', [[(3, 1.500), (22, 1.506), (44, 1.508)], [(3, 1.436), (22, 1.436), (46, 1.436)], [(3, 1.362), (22, 1.360), (46, 1.362)]], .0090, 'under'); tr('frame', [[(48, 1.520), (68, 1.496)], [(50, 1.440), (76, 1.436)], [(50, 1.346), (74, 1.366)]], .0300, th=.022, bev=.0030); tr('framestep', [[(54, 1.496), (66, 1.480)], [(56, 1.440), (71, 1.436)], [(56, 1.374), (69, 1.384)]], .0380, 'under', .009)
    tr('gorget', [[(0, 1.546), (22, 1.552), (46, 1.550)], [(0, 1.510), (20, 1.514), (46, 1.522)]], .0240, 'plate', .018, both=True)
    for i in range(4): y = 1.326-.060*i; tr(f'band{i}', [[(0, y+.022), (14, y+.024), (44, y+.024), (72, y+.010)], [(0, y-.038), (14, y-.034), (44, y-.032), (72, y-.036)]], .0235-.0026*i, 'plate' if i % 2 == 0 else 'under', .014, both=True)
    tr('flank', [[(76, 1.392), (94, 1.392), (108, 1.360)], [(77, 1.280), (94, 1.280), (110, 1.262)], [(78, 1.160), (94, 1.142), (108, 1.150)]], .0165, 'under', .012)
    tr('door', [[(172, 1.520), (142, 1.534), (116, 1.478)], [(172, 1.420, .006), (138, 1.418, .006), (110, 1.396)], [(172, 1.310), (150, 1.282), (116, 1.318)]], .0225, th=.018, bev=.0030)
    for i in range(2): y = 1.262-.076*i; tr(f'loin{i}', [[(172, y), (146, y-.010), (114, y+.020)], [(172, y-.062), (146, y-.074), (112, y-.046)]], .0165-.002*i, 'plate' if i else 'under', .012)

# ---------------------------------------------------------------- belts
def belt(F, kind):
    w = {'hips': 1}
    def at(a, y, g): p = body_rows([[(a, y)]], g)[0, 0]; d = np.radians(a); return p, V(np.sin(d), 0, np.cos(d))
    def ring(y0, y1, g, m, n=8, dip=0.): a = np.linspace(0, 180, n+1); f = lambda y: [(x, y-dip*max(np.cos(np.radians(x)), 0)**3) for x in a]; shell(F, 'belt', body_rows([f(y0), f(y1)], g), w, .008, m, bev=.0020, inside=V(0, 1.03, -.02), over=TRUNK)
    def box(a, y, s, t=(.86, .80), m='plate', g=.010, sh=0., bevel=.0022, name='pouch'): p, z = at(a, y, g); lump(F, name, box8(p, unit(np.cross(V(0, 1, 0), z)), V(0, 1, 0), z, s, t, (0, sh)), w, m, bevel, a not in (0, 180))
    if kind == 'pouches':                                      # a full belt: long narrow boxes, no two next to each other alike
        ring(1.047, 1.013, .0100, 'cloth')
        for a, wd, h_, d in ((27, .015, .030, .020), (46, .015, .030, .020), (68, .021, .025, .025), (112, .021, .025, .025), (133, .014, .032, .020), (150, .014, .032, .020)): box(a, 1.026, (wd, h_, d), sh=.003, m='under', bevel=0, t=(.80, .74)); p, z = at(a, 1.043, .010+d*.96); lump(F, 'flap', box8(p-z*.004, unit(np.cross(V(0, 1, 0), z)), V(0, 1, 0), z, (wd*.92, .010, .0076), (.85, .6)), w, 'plate', 0)
        box(0, 1.030, (.034, .024, .016), (.78, .70), 'plate', .012, bevel=.0030, name='buckle'); strip(F, [at(0, 1.030, .0292)[0]+V(x, 0, 0) for x in (-.018, .018)], V(0, 0, 1), w, .0050, 'metal', mirror=False); box(180, 1.030, (.040, .022, .022), (.85, .75), 'under', .008)
    else:                                                      # thin and close, low and pointed in front, nothing at the sides; the line sits flat in the small of the back
        ring(1.044, 1.022, .0070, 'under', dip=.014); lump(F, 'clasp', [at(0, 1.02, .005)[0]+V(x, y, z) for x, y, z in ((.040, .024, 0), (.052, .008, 0), (.010, -.050, 0), (.030, .020, .015), (.036, .006, .015), (.006, -.036, .015))], w, 'plate', .0028, sym=True); lump(F, 'claspstep', [at(0, 1.02, .0195)[0]+V(x, y, z) for x, y, z in ((.016, .014, 0), (.018, .004, 0), (.003, -.022, 0), (.012, .011, .006), (.013, .004, .006), (.002, -.016, .006))], w, 'metal', 0, sym=True)
        for a, y in ((36, 1.023), (50, 1.027), (142, 1.033), (157, 1.033)): box(a, y, (.015, .016, .010), (.74, .66), g=.0070, bevel=0)
        box(180, 1.033, (.026, .017, .012), (.80, .66), 'under', .006, bevel=0)

# ---------------------------------------------------------------- the list, and writing them
FAR = dict(shoulders=120, gauntlets=130, chest=210, belt=50, boots=180, jetpack=230, backplates=110, jets=185)
PARTS = {**{f'shoulders_{k}': (lambda F, k=k: shoulders(F, k), {}) for k in ('light', 'layered', 'heavy', 'collar')}, **{f'gauntlets_{k}{p}': (lambda F, k=k, p=p: gauntlets(F, k, bool(p)), dict(palm=bool(p), door=k == 'split')) for k, p in (('swept', ''), ('saw', ''), ('saw', '_palm'), ('split', ''))},
         'chest_slim': (chest_slim, {}), 'chest_heavy': (chest_heavy, {}), 'belt_pouches': (lambda F: belt(F, 'pouches'), {}), 'belt_clasp': (lambda F: belt(F, 'clasp'), {}), 'boots_soft': (boots_soft, {}), 'boots_thrust': (boots_thrust, dict(boots=True)), 'jetpack': (jetpack, dict(pack=True)), 'backplates': (backplates, {}), **{k: (lambda F, k=k: jets(F, k), dict(jet=k)) for k in JETS}}
def body(F):                                                   # the under-suit with gloves, only to be seen against and to throw shade; made by hero_night, kept in CAST_CACHE
    import pickle; c = f'{CACHE}/night_cloth.pkl'
    if os.path.exists(c): b = pickle.load(open(c, 'rb'))[0]
    else: i = len(F.buf); under(F); sf.gloves(F, 0, 4, None, tris=620); b = F.buf[i:]; del F.buf[i:]
    wide = lambda w: np.concatenate([w[:, :48], np.zeros((len(w), len(F.bones)-48))], 1); return [(*q[:4], wide(q[4]), *q[5:]) for q in b if q[6] in ('under', 'glove')]
def write(name):
    make, so = PARTS[name]; t = time.time(); F = sf.figure(name, PAL16, JOINTS.get(name, ())); base = body(F); dress(FORMP); make(F); n = sum(len(q[1]) for q in F.buf); F.buf = base+F.buf; sf.unseen(F, ('under', 'glove', 'boot', 'light', 'nozzle', 'vent')); F.buf = [q for q in F.buf if q[6] not in ('under', 'glove')]; F.covers = []
    old = sl.occlusion; bv = np.concatenate([q[0] for q in base]); bt = np.concatenate([q[1]+o for q, o in zip(base, np.cumsum([0]+[len(q[0]) for q in base]))]); sl.occlusion = lambda P, N, AP, AT, rays: old(P, N, np.concatenate([AP, bv]), np.concatenate([AT, bt+len(AP)]), rays)
    ofar = sl.far_of; back = {C['edge']: C['plate'], C['metal']: C['under'], C['sole']: C['under']}
    def far_of(F_, k, skip=()): B0 = F_.buf; F_.buf = [(*q[:3], back.get(int(q[3]), int(q[3])), *q[4:]) for q in B0]; o = ofar(F_, k, skip); F_.buf = B0; return o
    sl.far_of = far_of
    try: sl.save(F, far=FAR[name.split('_')[0]], sockets=sockets(**so) if so else {}, moves={b: dict(axis=[1., 0., 0.], open=1.1 if name == 'jetpack' else 1.4, slide=0) for b, *_ in JOINTS.get(name, ())}, skip=('light', 'vane', 'tube', 'claspstep', 'palmfoot', 'flap', 'hook', 'louvre', 'pauldronstep', 'latch', 'step', 'longstep', 'rib', 'pin'))
    finally: sl.occlusion, sl.far_of = old, ofar
    print(f'{name}: {n} -> {sum(len(q[1]) for q in F.buf)} triangles, {time.time()-t:.0f} s', flush=True)
if __name__ == '__main__': [write(n) for n in sys.argv[1:] or PARTS]
