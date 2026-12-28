"""Stormcoat, as parts of the kit (hero_kit.py): head, coat, sign and the body without what the coat hides.   CAST_OUT=<folder> python suit_stormcoat.py [helm] [coat] [body]
His idea: he is a string of insulators with a coat round it. Pale glazed discs run down his spine on a rod, and his helmet goes on with them: three more discs that lean back, a broad one and two narrow ones, and the bare end of the rod. In front a dark window; no face, no eyes, no dome.
The coat is an oilskin, indigo outside and pale yellow inside: a collar up to the cheekbones, a square storm flap over the shoulders, one lapel folded back, a straight hem. The rod between the discs is the only thing that shines, so the light is on his back, where the player looks.
Eight moving parts: tail1A/B to tail4A/B, A from the waist to the knee, B from there to the hem. As src/suits/stormcoat.js moves them: 1 behind on his left, 2 at his left side, 3 at his right side, 4 behind on his right. Our own design."""
import hero_kit as kit, hero_heads as heads, suit_flesh as sf
from hero_kit import *
from hero_heads import step_, neck, form, ellipsoid, HO
WAIST, KNEE, HEM = 1.000, .600, .240; C0 = V(0, 0, -.020)
kit.KIND.update(coat=(8600, 1050), under=(4600, 700))
ring_ = lambda a: np.stack([np.sin(a), 0*a, np.cos(a)], -1)        # 0 in front, his left at 90 degrees

def skin_(F, name, v2, m, w, flip_=False, n=None):              # a grid of points (rows, columns, 3) as one smooth face
    r, c, _ = v2.shape; v = v2.reshape(-1, 3); i = np.arange(r-1)[:, None]*c+np.arange(c-1)[None]; i = i.ravel(); t = np.concatenate([np.stack([i, i+1, i+c+1], 1), np.stack([i, i+c+1, i+c], 1)])
    if n is None: du, dv = np.gradient(v2, axis=1), np.gradient(v2, axis=0); n = unit(np.cross(du, dv)).reshape(-1, 3)
    n = -n if flip_ else n; F.put(v, orient(v, t, n), n, m, w, False, True, name)
def sheet(F, name, out, away, th, w, m=CLOTH, inner=LINING, rim=None):      # cloth with two faces and a hem: `out` the grid of its outer face, `away` the direction from him at every point
    n = unit(np.cross(np.gradient(out, axis=1), np.gradient(out, axis=0))); n = n*np.sign((n*away).sum(-1))[..., None]; r, c, _ = out.shape; in_ = out-n*th; skin_(F, name, out, m, w, n=n.reshape(-1, 3)); skin_(F, name, in_, inner, w, n=-n.reshape(-1, 3))
    for a, b in ((out[0], in_[0]), (out[-1], in_[-1]), (out[:, 0], in_[:, 0]), (out[:, -1], in_[:, -1])):
        g = np.stack([a, b]); q = np.cross(np.gradient(a, axis=0), b-a); q = unit(q); mid = out[r//2, c//2]; q = q*np.sign(((a-mid)*q).sum(-1))[..., None]; skin_(F, name, g, rim or m, w, n=np.concatenate([q, q]))

# ---------------------------------------------------------------- the head: the topmost insulator
LEAN_ = np.radians(20.)
def lathe(F, parts, w='head', k=30, O=V(0, 1.7570, .0020), lean=0., sx=.890, sz=1.085):      # parts: (colour, name, [(radius, height above O), ...] smooth from one to the next). The head is not round, so the rings are drawn in at the sides
    a = np.arange(k)*2*np.pi/k; i, j = np.arange(k), np.roll(np.arange(k), -1); T_ = np.array([(1, 0, 0), (0, np.cos(lean), -np.sin(lean)), (0, np.sin(lean), np.cos(lean))])      # lean: the axis tips backward
    for m, name, P in parts:
        P = np.array(P, float); d = np.diff(P, axis=0); q = unit(np.stack([d[:, 1], -d[:, 0]], 1)); N_ = unit(np.concatenate([q[:1], q[:-1]+q[1:], q[-1:]])) if len(q) > 1 else np.concatenate([q, q])
        v = np.concatenate([np.stack([r*sx*np.sin(a), np.full(k, y), r*sz*np.cos(a)], -1) for r, y in P])@T_+O; n = np.concatenate([unit(np.stack([x*np.sin(a)/sx, np.full(k, y), x*np.cos(a)/sz], -1)) for x, y in N_])@T_; t = np.concatenate([np.concatenate([np.stack([i, j, j+k], 1), np.stack([i, j+k, i+k], 1)])+k*c for c in range(len(P)-1)]); F.put(v, orient(v, t, n), n, m, w, name=name)
def helm(F):
    """A plain drum round the jaw, above it a dark window that is high in front and closes behind, and on it, leaning back so that it goes on into the string on his spine, three glazed discs, each smaller than the one below, and the bare end of the rod. No dome, no face."""
    disc = lambda r0, r1, y, y1, r2: [(UNDER, 'cowl', [(r0, y), (r1-.0020, y+.0010)]), (ACCENT, 'cowl', [(r1-.0020, y+.0010), (r1, y+.0045), (r1-.0020, y+.0090)]), (ACCENT, 'cowl', [(r1-.0020, y+.0090), ((r1+r2)/2, (y+.0090)*.45+y1*.55), (r2, y1)])]
    lathe(F, [(PLATE, 'cowl', [(.1050, -.1150), (.1100, -.0720), (.1125, -.0450)]), (UNDER, 'cowl', [(.1125, -.0450), (.1085, -.0435)])])
    lathe(F, disc(.1070, .1430, 0, .0310, .1040)+[(PLATE, 'cowl', [(.1040, .0310), (.0990, .0460)])]+disc(.0990, .1110, .0460, .0690, .0860)+[(PLATE, 'cowl', [(.0860, .0690), (.0790, .0800)])]+disc(.0790, .0900, .0800, .0990, .0480)+[(PLATE, 'cowl', [(.0480, .0990), (.0300, .1080), (.0200, .1120)]),
        (METAL, 'cowl', [(.0150, .1080), (.0150, .1560)]), (METAL, 'cowl', [(.0150, .1560), (.0120, .1590)]), (METAL, 'cowl', [(.0120, .1590), (.0005, .1590)])], lean=LEAN_)
    k = 30; a = np.arange(k)*2*np.pi/k; i, j = np.arange(k), np.roll(np.arange(k), -1); O = V(0, 0, .0020); c = np.stack([.1085*.890*np.sin(a), 0*a, .1085*1.085*np.cos(a)], -1); up = np.maximum(1.7570+np.tan(LEAN_)*c[:, 2]+.0040, 1.7150); n = unit(np.stack([np.sin(a)/.890, 0*a, np.cos(a)/1.085], -1))      # the window: up to the leaning disc
    v = np.concatenate([O+c+V(0, 1, 0)*h[:, None] for h in (np.full(k, 1.7135), (1.7135+up)/2, up)]); t = np.concatenate([np.concatenate([np.stack([i, j, j+k], 1), np.stack([i, j+k, i+k], 1)])+k*q for q in range(2)]); F.put(v, orient(v, t, np.tile(n, (3, 1))), np.tile(n, (3, 1)), EYE, 'head', name='cowl')
    v = O+np.stack([.1050*.890*np.sin(a), np.full(k, 1.6420), .1050*1.085*np.cos(a)], -1); F.put(v, np.stack([np.zeros(k-2, int), np.arange(2, k), np.arange(1, k-1)], 1), np.tile(V(0, -1, 0), (k, 1)), KNIT, 'head', name='cowl')
    fi = form(g=.0040, face=False); F.add('neck', lambda p: np.maximum(fi(p), p[..., 1]-1.655), SUIT, (HO-V(.125, .150, .15), HO+V(.125, 0, .15)), .0036, 420, neck(F), hard=True)

# ---------------------------------------------------------------- the coat
WRIST = .238                                                   # length of the sleeve below the elbow
arm_ = lambda p: (X3(p)-FR['FA'].a)@FR['FA'].z                  # how far down the forearm
BOX, _Y, _T = rbox((0, 1.225, -.022), (.156, .260, .104), .085), ellipsoid((0, 1.440, -.034), (.215, .118, .122)), ellipsoid((0, 1.505, -.040), (.150, .062, .086)); YOKE = lambda p: smin(smin(_Y(p), _T(p), .040), _S(X3(p)), .050); _S = cone((0, 1.508, -.036), (.168, 1.456, -.032), .092, .070)
_a, _e, _w = FR['UA'].a, FR['FA'].a, FR['FA'].a+FR['FA'].z*.27; SLEEVE = [cone(tuple(_a+(_e-_a)*.10), tuple(_e), .0800, .0670), cone(tuple(_e), tuple(_w), .0670, .0590)]
def trunk_(p):                                                 # stiff cloth: it bridges the hollows of the body and hangs wide round the arms, no muscle shows
    q = X3(p); return smin(smin(np.minimum(sf.SOFT(p), BODY(p)+.004)-.0140, smin(BOX(p), YOKE(p), .050), .045), np.minimum(SLEEVE[0](q), SLEEVE[1](q)), .030)
def coat_(p): d = trunk_(p); return np.maximum(np.maximum(d, WAIST-.012-p[..., 1]), np.maximum(p[..., 1]-1.572, np.where(np.abs(p[..., 0]) > .3, arm_(p)-WRIST, -1)))
def flap_(p): d = trunk_(p)-.0125; return np.maximum(np.maximum(d, -(trunk_(p)+.0010)), np.maximum(1.408-p[..., 1], p[..., 1]-1.575))      # the storm flap: a second layer over the shoulders with a straight lower edge
def tails():                                                   # for each tail: angles from, to; how far outside the others it lies; where its joints are
    return [('tail1', 183, 112, .0060, 152), ('tail2', 119, 24, .0, 72), ('tail3', -119, -24, .0, -72), ('tail4', -112, -177, .0030, -152)]
def waist_(a): return march(coat_, C0+V(0, 1.012, 0)+0*ring_(a), ring_(a), .0, .30)
def fall(a, y, o=0.):                                          # the skirt of the coat: from the waist outward and down, two soft folds a tail, straight hem
    d = ring_(a); s = np.clip(1.012-y, 0, 1); c = C0*V(1, 0, 1); r = ((waist_(a)-c)*d*V(1, 0, 1)).sum(-1); q = np.stack([march(FORMP, c+V(0, h, 0)+0*d, d, 0, .34) for h in (.960, .900, .840)]); leg = ((q-c)*d*V(1, 0, 1)).sum(-1).max(0)+.024; r = np.maximum(r-.002+s*.158, r-.002+(leg-r)*np.clip(s/.07, 0, 1)+s*.110)      # clear of the plates on his thighs
    return c+d*(r+o+.0170*s/.77*np.sin(a*7.+.6))[..., None]+V(0, 1, 0)*y[..., None]
def joints_():
    L = []
    for n, a0, a1, o, at in tails(): a = np.radians([at]); A, B = fall(a, np.array([WAIST]), -.004)[0], fall(a, np.array([KNEE]), -.004)[0]; L += [(n+'A', 'hips', A), (n+'B', n+'A', B)]
    return L
def whole(q):                                                  # only what hangs together: no crumbs from the edge where two surfaces nearly meet
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    v, t, n, m, w, ao, _ = q; u, i = np.unique(np.round(v, 5), axis=0, return_inverse=True); T_ = i.ravel()[t]; _, l = connected_components(coo_matrix((np.ones(2*len(t)), (np.r_[T_[:, 0], T_[:, 1]], np.r_[T_[:, 1], T_[:, 2]])), (len(u),)*2), False); l = l[T_[:, 0]]; t = t[np.isin(l, np.where(np.bincount(l) > 60)[0])]; k, i = np.unique(t, return_inverse=True); v, n = v[k], n[k].copy(); d = trunk_(v); g = normals(trunk_, v, .016); ok = (np.minimum(np.abs(d), np.abs(d-.0125)) < .0030) & ((n*g).sum(1) > .6) & (np.abs(v[:, 1]-1.408) > .0030); n[ok] = g[ok]; return v, i.reshape(-1, 3), n, m[k] if np.ndim(m) else m, w[k], ao      # shaded by the form itself, not by its triangles
def coat(F):
    w = F.body_w; F.add('coat', coat_, CLOTH, (V(-.60, .97, -.24), V(.60, 1.60, .20)), .0050, 2900, w, hard=False)
    F.add('flap', flap_, CLOTH, (V(-.42, 1.39, -.24), V(.42, 1.60, .20)), .0036, 1600, w, hard=False); hid = dict(coat=lambda v: (v[:, 1] > 1.432) & (np.abs(trunk_(v)) < .0040), flap=lambda v: np.abs(trunk_(v)+.0010) < .0040)      # two layers move together only where there is one: under the flap no coat, inside the flap no lining
    F.buf[:] = [q if q[6] not in hid else (*whole((q[0], q[1][~hid[q[6]](q[0])[q[1]].all(1)], *q[2:])), 'cape') for q in F.buf]
    # collar: a wide stiff band up to the cheekbones that runs once round the neck and closes over itself in front, off the middle; the lining is turned outward along its edge
    g = np.linspace(-14, 366, 31); a = np.radians(g); y = np.array([1.530, 1.585, 1.640, 1.692]); r = np.array([.1270, .1310, .1360, .1410]); O = V(0, 0, -.010); more = np.interp(g, [-14, 330, 366], [.0100, .0, -.0020]); G = np.stack([O+ring_(a)*(rr+more)[:, None]+V(0, yy, 0) for yy, rr in zip(y, r)]); away = np.broadcast_to(ring_(a), G.shape)
    cw = lambda v: (lambda k: F._row(len(v), {'chest': 1})*(1-k)+F._row(len(v), {'neck': .8, 'head': .2})*k)((step_(v[:, 1], 1.545, 1.690))[:, None]); sheet(F, 'cape', G, away, .0060, cw)
    E_ = O+ring_(a)*(.1432+more)[:, None]+V(0, 1.684, 0); plank(F, 'cape', E_, ring_(a)+V(0, .12, 0), .0230, .0040, cw, LINING, e=LINING, side=LINING, b=.0014, mirror=False, under=False)
    # lapel: the front edge folded back over his left breast, a straight-edged field of lining, and below it the edge goes on down to the belt
    top = lambda p: np.minimum(coat_(p), flap_(p)); S_, T_ = np.meshgrid(np.linspace(0, 1, 6), np.linspace(0, 1, 12)); q = [V(-.006, 1.548), V(.118, 1.512), V(.112, 1.236), V(-.052, 1.236)]; X = (q[0]*(1-S_[..., None])+q[1]*S_[..., None])*(1-T_[..., None])+(q[3]*(1-S_[..., None])+q[2]*S_[..., None])*T_[..., None]
    P = march(top, np.stack([X[..., 0], X[..., 1], 0*S_-.02], -1).reshape(-1, 3), np.tile(V(0, 0, 1), (72, 1)), .0060, .24).reshape(12, 6, 3); from scipy.ndimage import maximum_filter, uniform_filter; P[..., 2] = np.maximum(P[..., 2], uniform_filter(maximum_filter(P[..., 2], 3, mode='nearest'), 3, mode='nearest')); k = P[..., 1]; P[..., 2] = np.where(k > 1.480, np.minimum(P[..., 2], np.array([np.interp(1.480, P[::-1, c, 1], P[::-1, c, 2]) for c in range(6)])-(k-1.480)*.45), P[..., 2]); sheet(F, 'cape', P, np.broadcast_to(V(0, 0, 1), P.shape), .0050, w, m=LINING, inner=CLOTH, rim=LINING)
    front = lambda x, y, o: march(top, np.stack([np.broadcast_to(x, np.shape(y)), y, 0*np.asarray(y)-.02], -1), np.tile(V(0, 0, 1), (len(y), 1)), o, .24)
    y = np.linspace(1.240, 1.020, 6); plank(F, 'cape', front(-.052, y, -.001), V(0, 0, 1), .0220, .0060, w, CLOTH, e=EDGE, b=.0014, mirror=False, under=False)
    for y_ in (1.180, 1.110): c = front(-.040, np.array([y_]), .0040)[0]; plank(F, 'toggle', np.array([c-V(.030, 0, .003), c+V(.030, 0, -.001)]), V(0, 0, 1), .0150, .0105, w, ACCENT, b=.0022, mirror=False, under=False)
    # belt, with a plain bar to close it, off the middle
    b = np.radians(np.linspace(0, 360, 33)); R_ = march(coat_, C0+V(0, 1.016, 0)+0*ring_(b), ring_(b), .0060, .30); plank(F, 'belt', R_, ring_(b), .0460, .0080, F.one(hips=.6, spine=.4), PLATE, b=.0024, mirror=False, under=False); c = march(coat_, np.array([V(-.052, 1.016, -.02)]), V(0, 0, 1)[None], .0130, .30)[0]
    plank(F, 'belt', np.array([c-V(0, .030, 0), c+V(0, .030, 0)]), V(-.25, 0, 1), .0240, .0080, F.one(hips=.6, spine=.4), METAL, b=.0024, mirror=False, under=False)
    # cuffs: the ends of the sleeves turned back, so that the lining shows
    f = FR['FA']; b = np.radians(np.linspace(0, 360, 17)); D = np.array([f.dir(x) for x in b]).reshape(-1, 3); Q = march(trunk_, f.a+f.z*(WRIST-.028)+0*D, D, .0010, .12); plank(F, 'cuff', Q, D, .0560, .0055, 'foreL', LINING, e=LINING, side=LINING, b=.0016, mirror=True, under=False)
    # the skirt
    for n, a0, a1, o, at in tails():
        a = np.radians(np.linspace(a0, a1, 9 if abs(a0-a1) < 80 else 12)); y = np.array([1.012, .960, .860, .740, .660, .600, .540, .420, .330, HEM]); A, Y = np.meshgrid(a, y); A = np.sign(A)*np.where(np.abs(np.degrees(A)) < 100, np.abs(A)-(1-np.clip((np.abs(np.degrees(A))-24)/95, 0, 1))*np.radians(np.interp(Y, [HEM, .600, 1.012], [0, 8, 21])), np.abs(A)); G = fall(A.ravel(), Y.ravel(), o).reshape(*A.shape, 3)
        def tw(v, n=n): u = step_(v[:, 1], WAIST-.035, WAIST+.008)[:, None]; k = 1-step_(v[:, 1], KNEE-.070, KNEE+.070)[:, None]; return F._row(len(v), {'hips': 1})*u+(F._row(len(v), {n+'A': 1})*(1-k)+F._row(len(v), {n+'B': 1})*k)*(1-u)
        sheet(F, 'cape', G, ring_(A), .0060, tw)
    # the string of insulators: seven glazed discs down the spine and two up the collar, on a rod of light that ends under the helmet
    y = np.linspace(1.485, 1.078, 7); s = march(top, np.stack([0*y, y, 0*y-.03], 1), np.tile(V(0, 0, -1), (7, 1)), .0200, .24); s[1:-1] = s[1:-1]*.4+(s[:-2]+s[2:])*.3; s[0, 2] = min(s[0, 2], -.166); s = np.concatenate([np.array([V(0, 1.625, -.170), V(0, 1.555, -.168)]), s]); T_ = unit(np.gradient(s, axis=0))*-1
    both = lambda v: (lambda k: cw(v)*k+w(v)*(1-k))(step_(v[:, 1], 1.500, 1.545)[:, None])
    for q, (c, d) in enumerate(zip(s, T_)): W_ = both(c[None]); z = .84 if q < 2 else 1.; F.put(*sf.turned(c, d, [(.0120, .0170), (.0135, .0100), (.0350*z, .0035), (.0370*z, -.0010), (.0350*z, -.0055), (.0140, -.0080), (.0120, -.0150)], 12), ACCENT, lambda v, W_=W_: np.repeat(W_, len(v), 0), name='disc')
    e = np.concatenate([[s[0]+V(0, .050, .004)], s, [s[-1]-T_[-1]*.030]]); k = 6; a = np.arange(k)*2*np.pi/k; R_ = np.stack([c+(np.cos(a)[:, None]*V(1, 0, 0)+np.sin(a)[:, None]*np.cross(unit(d), V(1, 0, 0)))*.0052 for c, d in zip(e, np.gradient(e, axis=0))]); v = R_.reshape(-1, 3); i, j = np.arange(k), np.roll(np.arange(k), -1)
    F.put(v, *(lambda t, n: (orient(v, t, n), n))(np.concatenate([np.concatenate([np.stack([i, j, j+k], 1), np.stack([i, j+k, i+k], 1)])+k*q for q in range(len(e)-1)]), unit((R_-e[:, None]).reshape(-1, 3))), SIGN, both, name='light')
    # his sign on the lapel, dark on pale, a matt inlay: his helmet from the side, three discs that lean, each shorter than the one below, and the end of the rod. Never a rod through bars: that is a cross
    from scipy.interpolate import griddata; P_ = P.reshape(-1, 3); c_, u_, r_ = V(.052, 1.392), V(np.sin(LEAN_), np.cos(LEAN_)), V(np.cos(LEAN_), -np.sin(LEAN_)); on_ = lambda L: np.array([V(x, y, float(griddata(P_[:, :2], P_[:, 2], (x, y)))+.0016) for x, y in L])
    for h, b in ((0, .0350), (.0240, .0265), (.0480, .0180)): F.ribbon(on_([c_+u_*h+r_*x for x in (-b, 0, b)]), np.tile(unit(V(.12, .10, 1)), (3, 1)), np.full(3, .0125), .0014, PLATE, w, taper=False, name='sign')
    F.ribbon(on_([c_+u_*h for h in (.0535, .0800)]), np.tile(unit(V(.12, .10, 1)), (2, 1)), np.full(2, .0110), .0014, PLATE, w, taper=False, name='sign')

def body():                                                    # the body of the kit without what coat and collar hide, near and far
    from figure import write_bin; src = os.environ.get('KIT_PARTS', OUT)
    for e in ('', '_far'):
        raw = open(f'{src}/body{e}.bin', 'rb').read(); nv, ni = (int(q) for q in np.frombuffer(raw, '<u4', 2)); a = np.frombuffer(raw, sf.VTX, nv, 16); t = np.frombuffer(raw, '<u4', ni, 16+nv*28).reshape(-1, 3); p = a['p'].astype(float)
        inside = (np.maximum(np.maximum(trunk_(p)+.0060, WAIST+.030-p[:, 1]), np.where(np.abs(p[:, 0]) > .3, arm_(p)-WRIST+.020, -1)) < 0) & ((p[:, 1] < 1.60) | (np.hypot(p[:, 0], p[:, 2]+.012) < .130)); high = (p[:, 1] > 1.500) & (np.hypot(p[:, 0], p[:, 2]+.010) < .165); k = ~(inside[t].all(1) | high[t].any(1)); t = t[k]; u, i = np.unique(t, return_inverse=True); a = a[u]; t = i.reshape(-1, 3)
        open(f'{OUT}/body_storm{e}.bin', 'wb').write(np.array([len(a), t.size, 28, 0], '<u4').tobytes()+a.tobytes()+t.astype('<u4').tobytes()); say('body_storm'+e, len(k), '->', len(t), 'triangles')
    j = json.load(open(f'{src}/body.json')); json.dump(j, open(f'{OUT}/body_storm.json', 'w')); c = f'{OUT}/cast.json'; q = json.load(open(c)); q['people']['body_storm'] = dict(j, file='body_storm.bin'); json.dump(q, open(c, 'w'))
if __name__ == '__main__':
    A = sys.argv[1:] or ['helm', 'coat', 'body']
    if 'helm' in A: F = part('head', 'helm_storm'); helm(F); kit.save(F)
    if 'coat' in A:
        F = part('coat', 'coat_storm', joints_()); F.swap = [F.B[{'1': 'tail4', '2': 'tail3', '3': 'tail2', '4': 'tail1'}[n[4]]+n[5]] if n.startswith('tail') else F.swap[i] for i, n in enumerate(F.bones)]; coat(F); kit.save(F)
        if os.environ.get('POSES'): sf.poses(F, os.environ['POSES'])
    if 'body' in A: body()
