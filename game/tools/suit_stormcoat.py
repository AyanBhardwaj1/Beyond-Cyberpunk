"""Stormcoat, as parts of the kit (hero_kit.py): head, coat, sign and the body without what the coat hides.   CAST_OUT=<folder> python suit_stormcoat.py [helm] [coat] [body]
His idea: he is a string of insulators with a coat round it. Pale glazed discs run down his spine on a rod, and his helmet goes on with them: three more discs that lean back, a broad one and two narrow ones, and the bare end of the rod. In front a dark window; no face, no eyes, no dome.
The coat is an oilskin, indigo outside and pale yellow inside: a collar up to the cheekbones, a square storm flap over the shoulders, one lapel folded back, a straight hem. The rod between the discs is the only thing that shines, so the light is on his back, where the player looks.
Eight moving parts: tail1A/B to tail4A/B, A from the waist to the knee, B from there to the hem. As src/suits/stormcoat.js moves them: 1 behind on his left, 2 at his left side, 3 at his right side, 4 behind on his right. Our own design."""
import hero_kit as kit, hero_heads as heads, suit_flesh as sf
from hero_kit import *
from hero_heads import step_, neck, form, ellipsoid, HO
WAIST, KNEE, HEM = 1.000, .600, .240; C0 = V(0, 0, -.020)
kit.KIND.update(coat=(9900, 1200), under=(4600, 700))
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
    fi = form(g=.0040, face=False); F.add('neck', lambda p: np.maximum(np.maximum(fi(p), p[..., 1]-1.655), np.hypot(p[..., 0], p[..., 2]+.020)-.108), SUIT, (HO-V(.125, .150, .15), HO+V(.125, 0, .15)), .0036, 420, neck(F), hard=True)

# ---------------------------------------------------------------- the coat
WRIST = .238                                                   # length of the sleeve below the elbow
arm_ = lambda p: (X3(p)-FR['FA'].a)@FR['FA'].z                  # how far down the forearm
BOX, _Y, _T = rbox((0, 1.225, -.022), (.156, .260, .104), .085), ellipsoid((0, 1.440, -.034), (.215, .118, .122)), ellipsoid((0, 1.505, -.040), (.150, .062, .086)); YOKE = lambda p: smin(smin(_Y(p), _T(p), .040), _S(X3(p)), .050); _S = cone((0, 1.508, -.036), (.168, 1.456, -.032), .092, .070)
_a, _e, _w = FR['UA'].a, FR['FA'].a, FR['FA'].a+FR['FA'].z*.27; SLEEVE = [cone(tuple(_a+(_e-_a)*.10), tuple(_e), .0800, .0670), cone(tuple(_e), tuple(_w), .0670, .0590)]
def trunk_(p):                                                 # stiff cloth: it bridges the hollows of the body and hangs wide round the arms, no muscle shows
    q = X3(p); return smin(smin(np.minimum(sf.SOFT(p), BODY(p)+.004)-.0140, smin(BOX(p), YOKE(p), .050), .045), np.minimum(SLEEVE[0](q), SLEEVE[1](q)), .030)
def trunk0(p): return smin(np.minimum(sf.SOFT(p), BODY(p)+.004)-.0140, smin(BOX(p), YOKE(p), .050), .045)      # the same without the sleeves
def first(f, C, D, lo, far, n=90):                             # from C along D, starting `lo` away: how far it is to where one leaves f for the first time
    u = np.linspace(lo, far, n); d = f((C[:, None]+D[:, None]*u[None, :, None]).reshape(-1, 3)).reshape(len(C), -1); k = np.where(d.max(1) > 0, np.maximum(np.argmax(d > 0, 1), 1), n-1); i = np.arange(len(C)); a, b = d[i, k-1], d[i, k]; return u[k-1]+(u[k]-u[k-1])*np.clip(a/np.where(np.abs(a-b) < 1e-9, 1, a-b), 0, 1)
def draped(r, close, soft):                                    # cloth lies over hollows and does not follow every step below it: r is a grid of distances whose columns go round and end where they began
    from scipy.ndimage import grey_closing, gaussian_filter
    r = r[:, :-1]; k = r.shape[1]//3; r = np.concatenate([r[:, -k:], r, r[:, :k]], 1); r = gaussian_filter(np.maximum(gaussian_filter(grey_closing(r, close, mode='nearest'), soft, mode='nearest'), r-.004), [x*.6 for x in soft], mode='nearest')[:, k:-k]; return shut_(np.concatenate([r, r[:, :1]], 1))
def shut_(r): r[:, -1] = r[:, 0]; return r
class Dense:                                                   # a surface as a fine grid (rows, columns, 3); points and normals are taken from it wherever the triangles need them
    def __init__(s, G, away, closed=False):
        H = np.concatenate([G[:, -2:-1], G, G[:, 1:2]], 1) if closed else G; n = np.cross(np.gradient(H, axis=1), np.gradient(H, axis=0)); n = unit(n[:, 1:-1] if closed else n); s.G, s.N = G, n*np.sign((n*away).sum(-1))[..., None]
    def at(s, r, c):                                           # r, c: rows and columns of the coarse grid as 0..1
        from scipy.ndimage import map_coordinates
        R_, C_ = np.meshgrid(np.asarray(r, float)*(s.G.shape[0]-1), np.asarray(c, float)*(s.G.shape[1]-1), indexing='ij'); f = lambda A: np.stack([map_coordinates(A[..., k], [R_, C_], order=1, mode='nearest') for k in range(3)], -1); return f(s.G), unit(f(s.N))
def cloth(F, S_, r, c, w, m=CLOTH, th=.0050, inner=LINING, r_in=None, rim=None, ends=(1, 1, 1, 1), lift=0.):
    """A piece of a Dense surface with thickness. r: rows (m may be a list, one colour for each row of faces); r_in: rows of the inner face, None: no inner face; ends: which of first row, last row, first column, last column get an edge."""
    P, N = S_.at(r, c); P = P+N*lift; ms = list(m) if isinstance(m, (list, tuple)) else [m]*(len(r)-1); a = 0
    while a < len(ms):
        b = a
        while b < len(ms) and ms[b] == ms[a]: b += 1
        skin_(F, 'cape', P[a:b+1], ms[a], w, n=N[a:b+1].reshape(-1, 3)); a = b
    if r_in is not None: Q, M = S_.at(r_in, c); skin_(F, 'cape', Q+M*(lift-th), inner, w, n=-M.reshape(-1, 3))
    rim = rim if isinstance(rim, (list, tuple)) else [ms[0] if rim is None else rim]*4
    for on_, m_, a, n, o in ((ends[0], rim[0], P[0], N[0], P[1]), (ends[1], rim[1], P[-1], N[-1], P[-2]), (ends[2], rim[2], P[:, 0], N[:, 0], P[:, 1]), (ends[3], rim[3], P[:, -1], N[:, -1], P[:, -2])):
        if on_: q = unit(a-o); q = unit(q-n*(q*n).sum(-1)[:, None]); skin_(F, 'cape', np.stack([a, a-n*th]), m_, w, n=np.concatenate([q, q]))
    return P, N
fold_ = lambda u, seed, sharp=1.5: sf.ridges(u, seed, sharp)      # 0..1, soft uneven ridges
wave = lambda k, a, seed, more=0., sharp=1.5: (.5+.5*np.cos(k*a+.9*np.sin(a+seed)+.5*np.sin(2*a+2.3*seed)+more))**sharp      # the same round something: k ridges that close
def torso():                                                   # the coat from the belt to under the storm flap: one tube round the middle
    a = np.radians(np.linspace(180, 540, 121)); y = np.linspace(.990, 1.470, 49); A, Y = np.meshgrid(a, y); D = ring_(A).reshape(-1, 3); C = np.stack([0*Y, Y, 0*Y-.020], -1).reshape(-1, 3)
    r = draped(first(trunk0, C, D, .06, .215).reshape(A.shape), (9, 13), (2.5, 3.5)); r = shut_(r+.0060*wave(9, A, 1)*np.exp(-((Y-1.058)/.045)**2)+.0045*wave(4, A, 2, Y*30)*np.exp(-((Y-1.24)/.10)**2))      # pushed together above the belt, and a few long pulls higher up
    return Dense((C+D*r.ravel()[:, None]).reshape(*A.shape, 3), D.reshape(*A.shape, 3), True)
def sleeve():                                                  # his left sleeve: a set-in tube that begins under the storm flap and creases at the elbow and above the cuff
    U, W_ = FR['UA'], FR['FA']; L1 = float((_e-_a)@U.z); s = np.linspace(.035, L1+WRIST, 110); b = np.radians(np.linspace(0, 360, 61)); k = step_(s, L1-.045, L1+.045)[:, None, None]
    c = np.where(s[:, None] < L1, _a+U.z*s[:, None], _e+W_.z*(s-L1)[:, None]); ro = lambda f: np.cos(b)[:, None]*f.x+np.sin(b)[:, None]*f.y; D = unit(ro(U)[None]*(1-k)+ro(W_)[None]*k)
    R_ = np.interp(s, [0, L1, L1+WRIST], [.0820, .0690, .0600])[:, None]; C = np.repeat(c[:, None], 61, 1); f = lambda p: np.minimum(sf.SOFT(p), BODY(p)+.004)-.0125; q = march(f, C.reshape(-1, 3), D.reshape(-1, 3), 0., .100); r = ((q-C.reshape(-1, 3))*D.reshape(-1, 3)).sum(1).reshape(110, 61); r = draped(np.maximum(np.minimum(r, R_+.012), R_), (9, 9), (3, 3))
    into, side_, t = np.clip(.5+.5*D[..., 2], 0, 1), D[..., 0], (s-L1)[:, None]      # the inside of the elbow looks to the front: there the folds are deep and close together, behind it they run apart
    h = .0110*fold_(t/(.036*(1+.7*(1-into)))+.30*side_, 1)*np.exp(-(t/.080)**2)*(.30+.70*into)+.0055*fold_((t-WRIST+.100)/.034+.35*side_, 2)*np.exp(-((t-WRIST+.100)/.040)**2)+.0045*wave(3, b[None], 1, s[:, None]*40)*np.exp(-((t+.150)/.070)**2)
    return Dense(C+D*shut_(r-.0030*np.exp(-(t/.10)**2)+h-.0130*step_(C[..., 1]+D[..., 1]*r, 1.392, 1.432)-.0140*step_(C[..., 1]+D[..., 1]*r, 1.440, 1.500))[..., None], D, True), s, L1      # thinner under the flap
def shoulders():                                               # the storm flap: a second skin of rubbered cloth over both shoulders, from inside the collar to a straight level edge
    from scipy.ndimage import gaussian_filter1d
    a = np.radians(np.linspace(180, 540, 145)); e = np.radians(np.linspace(-4, 68, 73)); C = V(0, 1.400, -.030); E_, A = np.meshgrid(e, a, indexing='ij'); D = ring_(A)*np.cos(E_)[..., None]+V(0, 1, 0)*np.sin(E_)[..., None]; q = march(trunk_, np.broadcast_to(C, D.shape).reshape(-1, 3), D.reshape(-1, 3), .0145, .36)
    r = draped(((q-C)*D.reshape(-1, 3)).sum(1).reshape(E_.shape), (11, 13), (3.5, 4)); P = C+D*r[..., None]; hr = np.hypot(P[..., 0], P[..., 2]+.010); u = np.arange(73.); lo = np.array([np.interp(1.408, P[:20, c, 1], u[:20]) for c in range(145)]); hi = np.array([(np.where(hr[:, c] < .112)[0].tolist() or [72])[0] for c in range(145)], float); hi[:-1] = gaussian_filter1d(hi[:-1], 2, mode='wrap'); hi[-1] = hi[0]
    G = np.stack([np.stack([np.interp(np.linspace(lo[c], hi[c], 41), u, P[:, c, k]) for k in range(3)], -1) for c in range(145)], 1); G[0, :, 1] = 1.408; d = Dense(G, ring_(a)[None]+V(0, .6, 0), True); k = np.concatenate([d.N[:, -31:-1], d.N[:, :-1], d.N[:, :31]], 1); from scipy.ndimage import gaussian_filter; d.N = unit(np.stack([gaussian_filter(k[..., i], (4, 5), mode='nearest') for i in range(3)], -1))[:, 30:175]; return d      # its folds are soft: no hard glint beside the collar
def tails():                                                   # for each tail: angles from, to; how far outside the others it lies; where its joints are
    return [('tail1', 183, 112, .0060, 152), ('tail2', 119, 24, .0, 72), ('tail3', -119, -24, .0, -72), ('tail4', -112, -177, .0030, -152)]
def waist_(a): c = np.stack([0*a, 0*a+1.012, 0*a-.020], -1); d = ring_(a); return c+d*(first(trunk0, c, d, .06, .215)+.004)[:, None]
def fall(a, y, o=0.):                                          # the skirt of the coat without its folds: from the waist outward and down
    d = ring_(a); s = np.clip(1.012-y, 0, 1); c = C0*V(1, 0, 1); r = ((waist_(a)-c)*d*V(1, 0, 1)).sum(-1); q = np.stack([march(FORMP, c+V(0, h, 0)+0*d, d, 0, .34) for h in (.960, .900, .840)]); leg = ((q-c)*d*V(1, 0, 1)).sum(-1).max(0)+.018; r = np.maximum(r-.002+s*.128, r-.002+(leg-r)*np.clip(s/.07, 0, 1)+s*.080)      # clear of the plates on his thighs
    return c+d*(r+o)[..., None]+V(0, 1, 0)*y[..., None]
def skirt(n, a0, a1, o):                                       # one tail as a fine grid: real folds that open from the belt to the hem, a slit in front and a vent behind
    U, Y = np.meshgrid(np.linspace(0, 1, 101), np.linspace(1.012, HEM, 60)); k = int(n[4]); s = (1.012-Y)/(1.012-HEM); A = a0+(a1-a0)*U
    if n in ('tail2', 'tail3'): A = A-np.sign(a1)*U**2*np.interp(Y, [HEM, .620, 1.012], [0, 9, 21])      # in front the two halves meet under the belt
    elif n == 'tail1': A = A-(1-U)**2*np.interp(Y, [HEM, .640], [7, 0])      # behind they open below the knee
    else: A = A+U**2*np.interp(Y, [HEM, .640], [7, 0])
    B = np.radians(A); D = ring_(B); G = fall(B.ravel(), Y.ravel(), o).reshape(*B.shape, 3); f = wave(1, U*2*np.pi*(2.55 if abs(a0-a1) > 80 else 1.9), k*1.7, np.pi+s*.5, 1.1)*(.72+.28*np.cos(U*5+k*2)); return Dense(G+D*(f*(.0040+.0480*s**.8))[..., None], D)      # few, broad and uneven: heavy cloth, no pleats
def joints_():
    L = []
    for n, a0, a1, o, at in tails(): a = np.radians([at]); A, B = fall(a, np.array([WAIST]), -.004)[0], fall(a, np.array([KNEE]), -.004)[0]; L += [(n+'A', 'hips', A), (n+'B', n+'A', B)]
    return L
def coat(F):
    from scipy.spatial import cKDTree; from scipy.ndimage import maximum_filter, uniform_filter; w = F.body_w; no = (0, 0, 0, 0)
    def soft(P, n, closed):                                    # the weights of a grid, evened out over its neighbours, so that a wide piece of cloth bends in curves and not in steps
        W = w(P.reshape(-1, 3)).reshape(*P.shape[:2], -1)
        for _ in range(n):
            q = np.pad(W, ((1, 1), (1, 1), (0, 0)), mode='edge')
            if closed: q[1:-1, 0], q[1:-1, -1] = W[:, -2], W[:, 1]
            W = (W*2+q[2:, 1:-1]+q[:-2, 1:-1]+q[1:-1, 2:]+q[1:-1, :-2])/6
        t = cKDTree(P.reshape(-1, 3)); W = W.reshape(-1, W.shape[-1]); return lambda v: W[t.query(v)[1]]
    # body and sleeves of oilcloth, the storm flap of rubber
    cloth(F, torso(), (np.array([1.000, 1.040, 1.075, 1.130, 1.190, 1.260, 1.330, 1.400, 1.455])-.990)/.480, np.linspace(0, 1, 41), w, ends=no)
    S_, s, L1 = sleeve(); q = lambda x: (np.asarray(x)-s[0])/(s[-1]-s[0]); x = np.r_[np.linspace(.035, L1-.100, 4)[:-1], np.linspace(L1-.100, L1+.095, 16), np.linspace(L1+.095, L1+WRIST, 7)[1:]]; n0 = len(F.buf); _, N = cloth(F, S_, q(x), np.linspace(0, 1, 15), w, ends=no)
    b = N[10, :-1, 2]; k = (b+np.roll(b, -1))/2 < -.30; i = [i for i in range(14) if k[i] and not k[i-1]][0]; g, n = S_.at(q(x[5:17]), np.mod(np.arange(i, i+k.sum()+1)/14, 1)); g = g+n*.0012; skin_(F, 'cape', g, UNDER, w, n=n.reshape(-1, 3))      # a rubber patch behind the elbow, on the lines of the cloth, so that it folds with it
    for l, d in ((g[0], n[0]), (g[-1], n[-1]), (g[:, 0], n[:, 0]), (g[:, -1], n[:, -1])): F.ribbon(l, d, np.full(len(l), .0050), .0012, UNDER, w, taper=False, name='cape')
    g, n = S_.at(q([L1+WRIST-.012]), np.linspace(0, 1, 15)); c = g[0, :-1].mean(0); skin_(F, 'cape', np.stack([g[0]-n[0]*.0010, c+(g[0]-c)*.45]), UNDER, w, n=np.tile(FR['FA'].z, (30, 1)))      # the end of the sleeve is shut, dark
    for v, t, n, m, W, ao, nm in F.buf[n0:]: WR = np.zeros_like(W); WR[:, F.swap] = W; F.buf.append((v*V(-1, 1, 1), t[:, ::-1], n*V(-1, 1, 1), m, WR, ao, nm))
    H = shoulders(); r = np.array([0, .10, .24, .40, .56, .72, .87, 1]); c = np.linspace(0, 1, 49); wf = soft(H.at(r, c)[0], 3, True); cloth(F, H, r, c, wf, UNDER, .0060, UNDER, r[:4], UNDER, (1, 0, 0, 0))
    TR = kit.tree(F.buf)
    def out(C, D, lift, far=.40): D = np.broadcast_to(np.asarray(D, float), np.shape(C)); return np.array([(V(*h[:3]) if h else c)+unit(d)*lift for h, c, d in zip(kit.outer(TR, C, D, far), C, D)])
    # the seam where the sleeve is set in: a raised rubber cord over the shoulder, from the front edge of the flap to its back edge
    g = np.linspace(47, 133, 15); e = np.radians(36*np.sin(np.radians((g-47)/86*180)).clip(0)**.8+.6); D = ring_(np.radians(g))*np.cos(e)[:, None]+V(0, 1, 0)*np.sin(e)[:, None]; L = out(np.tile(V(0, 1.400, -.030), (15, 1)), D, -.0010); plank(F, 'cape', L, unit(normals(trunk_, L, .02)), .0100, .0042, wf, UNDER, e=UNDER, side=UNDER, b=.0022, under=False)
    for g, y0 in ((52, 1.402), (92, 1.300), (146, 1.402)): y = np.linspace(y0, 1.036, 6); D = np.tile(ring_(np.radians(g)), (6, 1)); F.ribbon(out(np.stack([0*y, y, 0*y-.02], 1), D, .0004, .215), D, np.full(6, .0110), .0011, UNDER, w, taper=False, mirror=True, name='cape')      # taped seams: rubber tape on the oilcloth
    # collar: a wide stiff band up to the cheekbones that runs once round the neck and closes over itself in front, off the middle; the lining is turned outward along its edge
    g = np.linspace(-14, 366, 27); a = np.radians(g); y = np.array([1.520, 1.585, 1.640, 1.692]); r = np.array([.1290, .1320, .1360, .1410]); O = V(0, 0, -.010); more = np.interp(g, [-14, 330, 366], [.0100, .0, -.0020]); G = np.stack([O+ring_(a)*(rr+more)[:, None]+V(0, yy, 0) for yy, rr in zip(y, r)]); away = np.broadcast_to(ring_(a), G.shape)
    cw = lambda v: (lambda k: F._row(len(v), {'chest': 1})*(1-k)+F._row(len(v), {'neck': .8, 'head': .2})*k)((step_(v[:, 1], 1.545, 1.690))[:, None]); sheet(F, 'cape', G, away, .0060, cw)
    E_ = O+ring_(a)*(.1432+more)[:, None]+V(0, 1.684, 0); plank(F, 'cape', E_, ring_(a)+V(0, .12, 0), .0230, .0040, cw, LINING, e=LINING, side=LINING, b=.0014, mirror=False, under=False)
    # lapel: the front edge folded back over his left breast, a straight-edged field of lining, and below it the edge goes on down to the belt
    S0, T_ = np.meshgrid(np.linspace(0, 1, 6), np.linspace(0, 1, 12)); q = [V(-.006, 1.540), V(.118, 1.512), V(.112, 1.236), V(-.052, 1.236)]; X = (q[0]*(1-S0[..., None])+q[1]*S0[..., None])*(1-T_[..., None])+(q[3]*(1-S0[..., None])+q[2]*S0[..., None])*T_[..., None]
    P = out(np.stack([X[..., 0], X[..., 1], 0*S0-.02], -1).reshape(-1, 3), V(0, 0, 1), .0060).reshape(12, 6, 3); P[..., 2] = np.maximum(P[..., 2], uniform_filter(maximum_filter(P[..., 2], 3, mode='nearest'), 3, mode='nearest')); k = P[..., 1]; P[..., 2] = np.where(k > 1.480, np.minimum(P[..., 2], np.array([np.interp(1.480, P[::-1, c, 1], P[::-1, c, 2]) for c in range(6)])-(k-1.480)*.30), P[..., 2]); wl = soft(P, 2, False); sheet(F, 'cape', P, np.broadcast_to(V(0, 0, 1), P.shape), .0050, wl, m=LINING, inner=CLOTH, rim=LINING)
    front = lambda x, y, o: out(np.stack([np.broadcast_to(x, np.shape(y)), y, 0*np.asarray(y)-.02], -1), V(0, 0, 1), o)
    y = np.linspace(1.240, 1.020, 6); plank(F, 'cape', front(-.052, y, -.001), V(0, 0, 1), .0220, .0060, w, CLOTH, e=EDGE, b=.0014, mirror=False, under=False)
    for y_ in (1.180, 1.110): c = front(-.040, np.array([y_]), .0040)[0]; plank(F, 'toggle', np.array([c-V(.030, 0, .003), c+V(.030, 0, -.001)]), V(0, 0, 1), .0150, .0105, w, ACCENT, b=.0022, mirror=False, under=False)
    # belt, with a plain bar to close it, off the middle
    b = np.radians(np.linspace(0, 360, 33)); R_ = waist_(b)+ring_(b)*.0040+V(0, .004, 0); plank(F, 'belt', R_, ring_(b), .0460, .0080, F.one(hips=.6, spine=.4), PLATE, b=.0024, mirror=False, under=False); k = np.where(R_[:, 2] > 0, np.abs(R_[:, 0]+.052), 9).argmin(); c = R_[k]+ring_(b[k])*.0070
    plank(F, 'belt', np.array([c-V(0, .030, 0), c+V(0, .030, 0)]), ring_(b[k]), .0240, .0080, F.one(hips=.6, spine=.4), METAL, b=.0024, mirror=False, under=False)
    # cuffs: the ends of the sleeves turned back, so that the lining shows
    Q, D = S_.at([(L1+WRIST-.028-s[0])/(s[-1]-s[0])], np.linspace(0, 1, 17)); plank(F, 'cuff', Q[0]+D[0]*.0040, D[0], .0560, .0060, 'foreL', LINING, e=LINING, side=LINING, b=.0016, mirror=True, under=False)
    # the skirt: oilcloth, dipped in rubber along the hem and worn there; the edges of slit and vent are turned over, so that the lining shows as a line
    for n, a0, a1, o, at in tails():
        K_ = skirt(n, a0, a1, o); y = np.array([1.012, .955, .870, .770, .670, .600, .530, .420, .290, HEM]); r = (1.012-y)/(1.012-HEM); c = np.linspace(0, 1, 17 if abs(a0-a1) > 80 else 13)
        def tw(v, n=n): u = step_(v[:, 1], WAIST-.035, WAIST+.008)[:, None]; k = 1-step_(v[:, 1], KNEE-.070, KNEE+.070)[:, None]; return F._row(len(v), {'hips': 1})*u+(F._row(len(v), {n+'A': 1})*(1-k)+F._row(len(v), {n+'B': 1})*k)*(1-u)
        G, N = cloth(F, K_, r, c, tw, [CLOTH]*8+[UNDER], .0050, LINING, r[[0, 3, 5, 7, 9]], [CLOTH, UNDER, LINING, LINING], (0, 1, 1, 1)); F.ribbon(G[-1]+V(0, .0015, 0), N[-1], np.full(len(c), .0030), .0006, EDGE, tw, taper=False, name='cape')
        z = 0 if n == 'tail1' else -1; i = 1 if n in ('tail2', 'tail3') else 4; plank(F, 'cape', (G[:, z]+unit(G[:, 1 if z == 0 else -2]-G[:, z])*.0070)[i:], N[i:, z], .0140, .0030, tw, LINING, e=LINING, side=LINING, b=.0008, mirror=False, under=False)
        if n in ('tail2', 'tail3'):      # a pocket with a rubber flap and one button
            cloth(F, K_, (1.012-np.array([.925, .890, .848]))/(1.012-HEM), np.linspace(.30, .72, 6), tw, UNDER, .0040, UNDER, None, UNDER, lift=.0090); g, d = K_.at([(1.012-.866)/(1.012-HEM)], [.51]); F.put(*sf.turned(g[0, 0]+d[0, 0]*.0090, d[0, 0], [(.0060, .0045), (.0090, .0025), (.0095, -.0010)], 10), METAL, tw, name='toggle')
    # the string of insulators: seven glazed discs down the spine and two up the collar, on a rod of light that ends under the helmet
    y = np.linspace(1.485, 1.078, 7); s = out(np.stack([0*y, y, 0*y-.03], 1), V(0, 0, -1), .0200); y = np.array([1.625, 1.555]); s = np.concatenate([out(np.stack([0*y, y, 0*y-.03], 1), V(0, 0, -1), .0200), s]); s[:2, 2] = np.minimum(s[:2, 2], [-.170, -.168]); s[1:-1] = np.where(np.arange(1, 8)[:, None] > 1, s[1:-1]*.4+(s[:-2]+s[2:])*.3, s[1:-1]); T_ = unit(np.gradient(s, axis=0))*-1
    both = lambda v: (lambda k: cw(v)*k+w(v)*(1-k))(step_(v[:, 1], 1.500, 1.545)[:, None])
    for q, (c, d) in enumerate(zip(s, T_)): W_ = both(c[None]); z = .84 if q < 2 else 1.; F.put(*sf.turned(c, d, [(.0120, .0170), (.0135, .0100), (.0350*z, .0035), (.0370*z, -.0010), (.0350*z, -.0055), (.0140, -.0080), (.0120, -.0150)], 10), ACCENT, lambda v, W_=W_: np.repeat(W_, len(v), 0), name='disc')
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
