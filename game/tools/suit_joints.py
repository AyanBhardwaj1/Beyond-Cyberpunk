"""Joints, straps, seams and wear: what turns plates on a smooth under-suit into armour somebody has worn for years.   CAST_OUT=<folder> KIT_PARTS=<parts of the kit> python suit_joints.py
Everything is laid on the finished suit by rays, so it lies on the plates and in the gaps between them, and moves with what is under it. joints_mantle is a part of the kit for Mantle; `gaiters` and `straps` are also used by Blackline.
Mantle's own: the bolt of a door closes his belt and holds his visor. Rubber is dark (`sole`), metal is bare, a few lines of piping carry his second colour. No light of its own. Our own design."""
import hero_kit as kit, suit_flesh as sf, hero_night as hn
from hero_kit import *
from suit_stormcoat import skin_, ring_
from hero_heads import step_
kit.KIND['joints'] = (3700, 300)

class On:                                                      # the finished suit as a surface: where a ray from outside meets it, and what moves it there
    def __init__(s, bufs, nb=48):
        from mathutils.bvhtree import BVHTree
        s.b = list(bufs); o = np.cumsum([0]+[len(q[0]) for q in s.b]); s.P = np.concatenate([q[0] for q in s.b]); s.T = BVHTree.FromPolygons(s.P.tolist(), np.concatenate([q[1]+k for q, k in zip(s.b, o)]).tolist()); s.W = np.concatenate([np.pad(q[4], ((0, 0), (0, max(0, nb-q[4].shape[1])))) for q in s.b]); s.k = cKDTree(s.P)
    @staticmethod
    def parts(names):                                          # from files of the kit
        L = []
        for n in names:
            raw = open(f'{os.environ.get("KIT_PARTS", OUT)}/{n}.bin', 'rb').read(); nv, ni = (int(q) for q in np.frombuffer(raw, '<u4', 2)); a = np.frombuffer(raw, sf.VTX, nv, 16); W = np.zeros((nv, 48)); np.add.at(W, (np.arange(nv)[:, None], np.minimum(a['b'], 47)), a['w']/255.); L.append((a['p'].astype(float), np.frombuffer(raw, '<u4', ni, 16+nv*28).reshape(-1, 3).astype(int), None, None, W))
        return On(L)
    def out(s, C, D, far, lift=0., near=False):                            # outermost point on each ray from C along D, not farther than `far`; and where the surface looks. near: a limb of his left side, never beyond the middle, where the other leg begins
        from mathutils import Vector
        P, N = [], []
        C, D = np.broadcast_arrays(np.asarray(C, float), np.asarray(D, float))
        for c, d in zip(C, D): d = unit(d); f_ = min(far, max(.03, (c[0]-.002)/-d[0])) if near and d[0] < -.05 else far; h = s.T.ray_cast(Vector(c+d*f_), Vector(-d), f_); n = V(*h[1]) if h[0] else d; P.append((V(*h[0]) if h[0] else c)+d*lift); N.append(n*(1 if n@d > 0 else -1))
        return np.array(P), np.array(N)
    def w(s, v): return s.W[s.k.query(v)[1]]
def axes(b):                                                   # a limb: where it begins, its direction, his front, his outside
    f = FR[b]; z = f.z; a = unit(V(0, 0, 1)-z*z[2]); o = V(1, 0, 0)-z*z[0]; o = unit(o-a*(o@a)); return f.a, z, a, o
def gaiter(F, on, joint, up, low, side, wide, hi, lo, folds=4, m=SOLE, lift=.0062, k=8):
    """A rubber gaiter in the bend of a joint: folded like the bellows of a camera. side: +1 the bend looks to the front (elbow), -1 to the back (knee)."""
    (_, zu, au, ou), (j, zl, al, ol) = axes(up), axes(low); v = np.linspace(-hi, lo, 2*folds+1); g = np.radians(np.linspace(-wide, wide, k)); c = np.stack([j+(zu if x < 0 else zl)*x for x in v]); D = np.stack([np.cos(g)[:, None]*(au if x < 0 else al)*side+np.sin(g)[:, None]*(ou if x < 0 else ol) for x in v])
    P, _ = on.out(np.repeat(c, k, 0), D.reshape(-1, 3), .105); r = np.median(np.linalg.norm(P.reshape(len(v), k, 3)-c[:, None], axis=-1), axis=0)[None]*.5+np.linalg.norm(P.reshape(len(v), k, 3)-c[:, None], axis=-1)*.5; e = np.sin(np.linspace(0, np.pi, k))**.35; r = r+np.where(np.arange(len(v)) % 2, lift, .0004)[:, None]*e-.0030*(1-e); G = c[:, None]+D*r[..., None]
    for i in range(len(v)-1): q = G[i:i+2]; n = unit(np.cross(np.gradient(q, axis=1), np.gradient(q, axis=0))); n = n*np.sign((n*D[i:i+2]).sum(-1))[..., None]; skin_(F, 'gaiter', q, m, F.body_w, n=n.reshape(-1, 3)); mirror_(F)
def mirror_(F, n=1):                                           # the last n pieces once more on his right side
    for v, t, n_, m, W, ao, nm in F.buf[-n:]: WR = np.zeros_like(W); WR[:, F.swap] = W; F.buf.append((v*V(-1, 1, 1), t[:, ::-1], n_*V(-1, 1, 1), m, WR, ao, nm))
def tight(r, g):                                                # what a strap does that is pulled tight round points at distances r and angles g: the outside of their hull
    x = np.stack([r*np.cos(g), r*np.sin(g)], 1); out = r.copy(); n = len(r)
    for i in range(n):
        d = V(np.cos(g[i]), np.sin(g[i]))
        for a in range(n):
            for b in range(n):
                if not (g[a] < g[i] < g[b] and g[b]-g[a] < 2.6): continue
                e = x[b]-x[a]; k = d[0]*e[1]-d[1]*e[0]
                if abs(k) > 1e-9: out[i] = max(out[i], (x[a][0]*e[1]-x[a][1]*e[0])/k)
    return out
def taut(on, at, g, wide, along, far, near=False):                        # how far out it runs at the angles g: over everything that lies under its whole width
    k = 41; u = np.linspace(g[0], g[-1], k); D, C = at(u); r = np.max([((on.out(C+along*x, D, far, near=near)[0]-C-along*x)*D).sum(1) for x in (-wide*.45, 0, wide*.45)], axis=0); full = g[-1]-g[0] > 6.28
    q = tight(np.tile(r[:-1], 3), np.concatenate([u[:-1]-2*np.pi, u[:-1], u[:-1]+2*np.pi]))[k-1:2*k-1] if full else tight(r, u); q = np.maximum(q, 0); r = np.interp(g, u, q)
    for _ in range(2):                                         # the straight pieces between its few points must not cut into what lies below
        i = np.clip(np.searchsorted(g, u, 'right')-1, 0, len(g)-2); a, b, h, x = r[i], r[i+1], g[i+1]-g[i], u-g[i]; c = a*b*np.sin(h)/(a*np.sin(x)+b*np.sin(h-x)); up = np.ones(len(g)); np.maximum.at(up, i, q/c); np.maximum.at(up, i+1, q/c)
        if full: up[0] = up[-1] = max(up[0], up[-1])
        r = r*(1+(up-1)*.85)
    return r
def strap(F, on, b, t, a0, a1, k, wide=.020, high=.0034, m=SOLE, buckle=None, tilt=0., far=.13, w=None, mirror=True, metal=METAL):
    """A strap round a limb, t metres down bone b, between two angles (0 his front, 90 his outside, 180 behind), drawn tight: it bridges what lies deeper."""
    a, z, f, o = axes(b); g = np.radians(np.linspace(a0, a1, k)); at = lambda g: (np.cos(g)[:, None]*f+np.sin(g)[:, None]*o, a+z*(t+tilt*np.sin(g))[:, None]); D, C = at(g); P = C+D*(taut(on, at, g, wide, z, far, True)+.0012)[:, None]; w = w or on.w; plank(F, 'strap', P, D, wide, high, w, m, e=m, side=m, b=.0010, mirror=mirror, under=False)
    if buckle is not None: buckle_(F, on, P, D, np.radians(buckle), g, wide, high, w, mirror, metal=metal)
def buckle_(F, on, P, D, at, g, wide, high, w, mirror=True, bar=False, metal=METAL):
    c = np.stack([np.interp(at, g, P[:, i]) for i in range(3)]); d = unit(np.stack([np.interp(at, g, D[:, i]) for i in range(3)])); i = np.abs(g-at).argmin(); T = unit(P[min(i+1, len(P)-1)]-P[max(i-1, 0)])
    for m, a, h in ((metal, .62, .0030), (KNIT, .34, .0036))[:1 if bar else 2]: plank(F, 'buckle', np.array([c-T*wide*a, c+T*wide*a])+d*high, d, wide*(a*2+.06), h, w, m, e=m, side=m, b=.0008, mirror=mirror, under=False)
def sleeve(F, on, b, t0, t1, m, far, high, k=11):
    """A band of cloth round a limb of both sides, over everything he wears there, like the bright bands on the jacket of a rescuer. What it hides is taken away."""
    a, z, f, o = axes(b); wide = t1-t0
    for s_ in (1, -1):                                         # both sides on their own: the plate that was mended is only on his left
        mir = V(s_, 1, 1); q = On([(v*mir, t, None, None, W) for v, t, _, _, W, _, _ in F.buf[:len(on.b)]], len(F.bones)) if s_ < 0 else on; g = np.linspace(0, 2*np.pi, k); D = np.cos(g)[:, None]*f+np.sin(g)[:, None]*o; T = np.array([t0-.0010, t0, t1, t1+.0010]); r = [taut(q, lambda u, t=t: (np.cos(u)[:, None]*f+np.sin(u)[:, None]*o, np.tile(a+z*t, (len(u), 1))), g, wide*.42, z, far, True) for t in (t0+wide*.24, t1-wide*.24)]; r = [np.minimum(x, np.median(x)*1.16) for x in r]; e = [np.maximum(r[0]*1.10-r[1]*.10, r[0]*.97)+high, np.maximum(r[1]*1.10-r[0]*.10, r[1]*.97)+high]; e = [e[0]-.012, e[0], e[1], e[1]-.012]
        G = np.stack([a+z*t+D*x[:, None] for t, x in zip(T, e)]); nn = np.tile(D, (4, 1, 1)); E = np.stack([D-z*2.2, D, D, D+z*2.2]); ring = (np.stack([q.w(a+z*t+D*(x-high)[:, None]) for t, x in zip(T[1:3], e[1:3])]).mean((0, 1)))[None]; W_ = lambda v: np.repeat(ring, len(v), 0)      # one piece, moved by what it lies on
        for i, n in ((0, np.stack([-z+0*D, -z+0*D])), (1, nn[:2]), (2, np.stack([z+0*D, z+0*D]))):
            skin_(F, 'band', G[i:i+2], m if i == 1 else UNDER, W_, n=unit(n).reshape(-1, 3))
            if s_ < 0: v, t, n_, mm, W, ao, nm = F.buf.pop(); F.buf.append((v*mir, t[:, ::-1], n_*mir, mm, W, ao, nm))      # the weights come from his right side already
        gone = 0
        for i in range(len(on.b)):
            v, t, *rest = F.buf[i]; x = v*mir-a; u = x@z; y = x-u[:, None]*z; ang = np.mod(np.arctan2(y@o, y@f), 2*np.pi); lim = np.where(u < (t0+t1)/2, np.interp(ang, g, e[1]), np.interp(ang, g, e[2]))-.0030; in_ = (u > t0+.002) & (u < t1-.002) & (np.linalg.norm(y, axis=1) < lim) & (v[:, 0]*s_ > 0); cut = in_[t].all(1)
            if cut.any() and not cut.all(): gone += int(cut.sum()); F.buf[i] = (v, t[~cut], *rest)
            elif cut.all() and len(t): gone += len(t)-1; F.buf[i] = (v, t[:1], *rest)
        print('band', b, s_, 'takes away', gone, 'triangles', flush=True)
def rivet(F, on, C, D, far, r=.0042, m=METAL, mirror=True):
    P, N = on.out(np.atleast_2d(C), np.atleast_2d(D), far)
    for p, n in zip(P, N): F.put(*sf.turned(p, n, [(r*.62, .0024), (r, .0002)], 5), m, on.w, mirror, name='rivet')
def scratch(F, on, a, b, d, far, wide=.0026, k=4, m=EDGE):      # a thin bright line where the paint is gone
    a, b, d = V(*a), V(*b), unit(V(*d)); u = np.linspace(0, 1, k)[:, None]; P, N = on.out(a*(1-u)+b*u, np.tile(d, (k, 1)), far); F.ribbon(P+N*.0004, N, wide*np.sin(np.linspace(.35, 2.9, k)), .0003, m, on.w, taper=False, name='scar')

def rescue(F):
    """Blackline: what somebody wears who goes down after others. Rubber in the bends, the leg loops of a climbing harness, and a coil of rope at his left hip in the colour of his call number."""
    web, repair, number = PLATE, 8, 10; on = On(F.buf, len(F.bones)); body = lambda v: F.body_w(v); n0 = n1 = len(F.buf)
    gaiter(F, on, FR['FA'].a, 'UA', 'FA', 1, 74, .046, .030, folds=3, k=6); gaiter(F, on, FR['SN'].a, 'TH', 'SN', -1, 80, .044, .038, folds=2, k=7)
    strap(F, on, 'TH', .058, 0, 360, 10, .019, high=.0032, m=web, buckle=36, tilt=-.026, w=body, metal=repair)
    a, z, f, o = axes('TH'); g = np.radians(62); d = unit(f*np.cos(g)+o*np.sin(g)); t = np.array([.034, -.010, -.052]); p, n = on.out(a+z*t[:, None], np.tile(d, (3, 1)), .17); plank(F, 'strap', p+d*.0010, n, .0170, .0030, body, web, e=web, side=web, b=.0010, mirror=True, under=False)      # from the loop up to the belt
    # the rope: three turns in one hank, flat against the hip, tied off in the middle, hanging from the belt
    c = V(.158, .930, -.085); q = On(F.buf, len(F.bones)); d = unit(V(.80, 0, -.60)); s_ = unit(np.cross(V(0, 1, 0), d)); u = np.linspace(0, 2*np.pi, 11); w = F._row(1, {'hips': .55, 'legL': .45}); hw_ = lambda v: np.repeat(w, len(v), 0); L = c-s_*0+s_*(np.sin(u)*(.030+.006*np.cos(u)))[:, None]+V(0, 1, 0)*(np.cos(u)*.074)[:, None]; r = on.out(L-d*.10, d, .26)[0]; m = ((r-L)*d).sum(1); L = L+d*(np.convolve(np.r_[m[-2], m, m[1]], [.25, .5, .25], 'valid')*.6+m.max()*.4+.0085)[:, None]; T = unit(np.gradient(L, axis=0)); T[0] = T[-1] = unit(L[1]-L[-2]); N1 = unit(np.cross(T, d)); a_ = np.linspace(0, 2*np.pi, 6)
    G = L[:, None]+N1[:, None]*(np.cos(a_)*.0145)[None, :, None]+d*(np.sin(a_)*.0100)[None, :, None]; nn = unit(N1[:, None]*np.cos(a_)[None, :, None]/.0145+d*(np.sin(a_)/.0100)[None, :, None]); skin_(F, 'rope', G, number, hw_, n=nn.reshape(-1, 3))
    k = L[[3, 7]]; mid = k.mean(0); plank(F, 'rope', np.array([mid-V(0, .000, 0)-s_*.050, mid+s_*.050]), d, .0170, .0125, hw_, web, e=repair, side=web, b=.0020, mirror=False, under=False); top = L[0]; plank(F, 'strap', np.array([top-V(0, .012, 0), top+V(0, .040, 0)-d*.010]), d, .0150, .0120, hw_, web, e=repair, side=web, b=.0016, mirror=False, under=False)
    for b, t0, t1, far, high in (('UA', .148, .206, .076, .0052), ('SN', .196, .262, .13, .0036)): sleeve(F, On(F.buf[:n1], len(F.bones)), b, t0, t1, 15, far, high)      # 15: the pale cloth
    print('rescue', sum(len(q[1]) for q in F.buf[n0:]), {n: sum(len(q[1]) for q in F.buf[n0:] if q[6] == n) for n in dict.fromkeys(q[6] for q in F.buf[n0:])}, flush=True)

def mantle(F):
    names = ['body', 'helm_mantle', 'shoulders_layered', 'chest_heavy', 'gauntlets_split', 'boots_soft']; on = On.parts(names); K_ = FR['SN'].a; E_ = FR['FA'].a
    gaiter(F, on, E_, 'UA', 'FA', 1, 80, .052, .034); gaiter(F, on, K_, 'TH', 'SN', -1, 84, .055, .050)
    # upper arm: a plate before the biceps and one behind, held by one strap
    a, z, f, o = axes('UA')
    for side, mm in ((1, PLATE), (-1, UNDER)): t = np.linspace(.126, .230, 5); d = unit(f*side-o*.22); c = a+z*t[:, None]; r = np.linalg.norm(on.out(c, np.tile(d, (5, 1)), .13)[0]-c, axis=1); r[1:-1] = np.maximum(r[1:-1], (r[:-2]+r[2:])/2); plank(F, 'uparm', c+d*(r-.0065)[:, None], d, [.046, .060, .062, .056, .038], .0125, {'armL': 1}, mm, spine=.0060, b=.0030, under=False)
    # a second layer on thigh and knee, stepped, so that the plate has a middle
    plate(F, 'thigh2', limb(TH, (.55, 0, 1), .08, [(-.018, .176), (.046, .160), (.060, .182), (.056, .250), (.036, .282), (.002, .286), (-.016, .262), (-.022, .210)], .0165), {'legL': 1}, r=.004); plate(F, 'knee2', limb(SN, (.05, 0, 1), .05, [(-.022, -.030), (.022, -.030), (.030, -.004), (.014, .028), (-.014, .028), (-.030, -.004)], .0245), {'kneeL': 1}, r=.004, m=UNDER)
    on = On(on.b+F.buf); strap(F, on, 'UA', .184, 0, 360, 13, .017, buckle=62)
    # thigh: two straps hold the front plate against the one behind; piping down the outer seam
    strap(F, on, 'TH', .150, 0, 360, 14, .022, buckle=84, tilt=-.010); strap(F, on, 'TH', .292, 70, 312, 9, .020, buckle=98)
    a, z, f, o = axes('TH'); t = np.linspace(.030, .350, 7); P, N = on.out(a+z*t[:, None], np.tile(unit(o*.97-f*.24), (7, 1)), .16); F.ribbon(P+N*.0004, N, np.full(7, .0046), .0014, ACCENT, on.w, mirror=True, taper=False, name='piping')
    # flanks: the belly plates are laced to the back, so that he can breathe and bend
    for i, y in enumerate((1.300, 1.245, 1.190, 1.135)):
        g = np.radians(np.linspace(50, 112, 5)); at = lambda g: (ring_(g), V(0, y, -.015)+V(0, 1, 0)*((g-1.41)*.015)[:, None]); D, C = at(g); P = C+D*(taut(on, at, g, .015, V(0, 1, 0), .235)+.0012)[:, None]; plank(F, 'strap', P, D, .0150, .0034, on.w, SOLE, e=SOLE, side=SOLE, b=.0010, mirror=True, under=False); buckle_(F, on, P, D, np.radians(74+4*(i % 2)), g, .0150, .0034, on.w, bar=True)
    # throat: a folded rubber collar between helmet and chest
    y = np.linspace(1.536, 1.606, 7); a = np.radians(np.linspace(0, 360, 19)); r = np.interp(y, [1.536, 1.606], [.0960, .0850])+np.where(np.arange(7) % 2, .0050, 0); G = np.stack([V(0, h, -.024)+ring_(a)*V(1, 1, 1.06)*q for h, q in zip(y, r)])
    for i in range(6): q = G[i:i+2]; n = unit(np.cross(np.gradient(q, axis=1), np.gradient(q, axis=0))); n = n*np.sign((n*ring_(a)[None]).sum(-1))[..., None]; skin_(F, 'gaiter', q, SOLE, F.body_w, n=n.reshape(-1, 3))
    # belt with the bolt of a door for a clasp, a little to his left; two pouches on his right hip, one on his left
    g = np.radians(np.linspace(0, 360, 25)); D = ring_(g); C = np.tile(V(0, 1.034, -.012), (25, 1)); P, _ = on.out(C, D, .30); r = np.linalg.norm(P-C, axis=1)[:-1]; r = np.maximum(r, (np.roll(r, 1)+np.roll(r, -1))/2); r = (r*2+np.roll(r, 1)+np.roll(r, -1))/4; r = np.append(r, r[0]); P = C+D*(r+.0010)[:, None]; wb = lambda v: F._row(len(v), {'hips': .75, 'spine': .25}); plank(F, 'belt', P, D, .0400, .0070, wb, UNDER, e=EDGE, side=UNDER, b=.0014, mirror=False, under=False)
    at = lambda q, up=0., y_=0.: np.stack([np.interp(np.radians(q) % (2*np.pi), g, (P+D*up)[:, i]) for i in range(3)])+V(0, y_, 0)
    q = np.linspace(-6, 34, 3); L = at(-8, .0150), at(36, .0150); T = unit(L[1]-L[0]); mid = (L[0]+L[1])/2; h = np.linalg.norm(L[1]-L[0])/2; d = ring_(np.radians(14.)); F.put(*sf.turned(mid+d*.0030, T, [(.0040, h), (.0062, h-.003), (.0062, -h+.003), (.0040, -h)], 8), METAL, wb, name='bolt'); F.put(*sf.turned(mid+d*.0070-T*h*.30, unit(d-V(0, .5, 0)), [(.0050, .0210), (.0058, .0170), (.0040, .0150), (.0040, .0)], 7), METAL, wb, name='bolt')
    for x in (-3, 14, 31): c = at(x, .0070); plank(F, 'bolt', np.array([c-V(0, .0165, 0), c+V(0, .0165, 0)]), ring_(np.radians(float(x))), .0110, .0170, wb, PLATE, e=EDGE, side=UNDER, b=.0016, mirror=False, under=False)
    for x in (-74, -104, 100):
        d = ring_(np.radians(float(x))); c = at(x, .0070)
        for m, y0, y1, wd, hh, b in ((UNDER, .012, -.056, .058, .0240, .0040), (PLATE, .018, -.020, .062, .0285, .0030), (METAL, -.012, -.030, .014, .0305, .0010)): plank(F, 'pouch', np.array([c+V(0, y0, 0), c+V(0, y1, 0)]), d, wd, hh, wb, m, e=EDGE if m == PLATE else m, side=UNDER if m != METAL else m, b=b, mirror=False, under=False)
    # rivets along the ends of the belly plates
    y = np.array([1.306, 1.258, 1.208, 1.160]); rivet(F, on, np.stack([0*y, y, 0*y-.015], 1), ring_(np.radians(np.full(4, 40.))), .24)
    # the helmet: the visor hangs on two bolts and is held shut by a latch; slots to breathe through, low in front
    for s_ in (1, -1):
        for i in range(3): c = HP(V(s_*(.016+.0135*i), -.088, 0)); d = unit(V(s_*(.10+.16*i), -.05, 1)); u = np.array([-.0100, 0, .0100])*(1-.12*i); p, n = on.out(c+V(0, 1, 0)*u[:, None], np.tile(d, (3, 1)), .22); F.ribbon(p+n*.0005, n, np.full(3, .0046), .0004, KNIT, 'head', taper=False, name='slot')
    p, n = on.out(HP(V(0, -.052, 0))[None], V(0, -.03, 1)[None], .22); plank(F, 'latch', np.array([p[0]-V(.024, 0, 0), p[0]+V(.016, 0, 0)])+n[0]*.0010, n[0], .0085, .0060, 'head', METAL, e=METAL, side=METAL, b=.0014, mirror=False, under=False); plank(F, 'latch', np.array([p[0]+V(.018, 0, 0), p[0]+V(.030, 0, 0)])+n[0]*.0008, n[0], .0150, .0080, 'head', PLATE, e=EDGE, b=.0016, mirror=False, under=False)      # a bolt lying in its box: one level line, nothing upright
    # wear: a few places where the paint is gone, on the edges that meet doors and walls
    front, left = (0, 0, 1), (1, 0, .25)
    for a, b, d in (((.052, 1.418, 0), (.098, 1.372, 0), front), ((.064, 1.420, 0), (.094, 1.392, 0), front), ((-.088, 1.292, 0), (-.030, 1.268, 0), front), ((-.060, 1.226, 0), (-.018, 1.212, 0), front), ((.10, 1.452, -.050), (.10, 1.410, .010), left), ((.10, 1.440, -.060), (.10, 1.408, -.020), left)): scratch(F, on, a, b, d, .34)
    a, z, f, o = axes('FA')
    for t0, t1, x0, x1 in ((.085, .150, -.020, .012), (.120, .165, .006, .026)): scratch(F, on, a+z*t0+f*x0, a+z*t1+f*x1, o, .14)
def save(F):                                                   # as kit.save, but from afar only the big pieces remain
    near, far = kit.KIND[F.kind]; sf.unseen(F, ('under', 'slot', 'scar')); share(F); sf.save(F, far=far, skip=('scar', 'rivet', 'slot', 'buckle', 'latch', 'bolt'), finishes=[('Kit', {})], moves={}); n = sum(len(q[1]) for q in F.buf); print(f'{F.id}: {n} triangles of {near}'+('' if n <= near else '   TOO MANY'), flush=True)
if __name__ == '__main__': F = kit.part('joints', 'joints_mantle'); mantle(F); print({n: sum(len(q[1]) for q in F.buf if q[6] == n) for n in dict.fromkeys(q[6] for q in F.buf)}, flush=True); save(F)
