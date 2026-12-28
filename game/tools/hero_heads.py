"""Heads for the night suits of Reid: cowls that leave mouth and chin free, closed masks, a hood. Our own designs: no animal, no pair of points, no cowl of somebody else. Each is one smooth shell with one idea.
All places in the space of the head: eye line 0, +x his left, +y up, +z front, metres before the head is made larger (HP puts them on him). Colours are the 16 of hero_kit (0 to 5, 9 and 11 mean the same in hero_night)."""
import hero_night as hn, hero_form as hf, suit_flesh as sf
from hero_night import *
SUIT, KNIT, PLATE, EDGE, UNDER, GLOW, CLOTH, METAL, ACCENT, SOLE, LINING, EYE, SIGN, BURN, SKIN, LIPS = range(16)
AX = -.015                                                     # the axis of the head: angles are measured round it, 0 in front
ang = lambda q: np.degrees(np.arctan2(np.abs(q[..., 0]), q[..., 2]-AX))
edge_ = lambda a, y: (lambda q: np.interp(ang(q), a, y))       # the lower edge of an open cowl: height over the angle from the front
neck = lambda F: (lambda v: (lambda k: F._row(1, {'head': 1})*k+F._row(1, {'neck': 1})*(1-k))(step_(v[:, 1], 1.60, 1.665)[:, None]))
def browline(level=0., r=1.):                                  # a heavy brow that sweeps up to the temples, and the bridge of the nose, all of one piece with the crown
    P = [cone((0, .010, .092), (0, -.023, .1060), .0110, .0105)]; k = 1-level
    for s in (1, -1): a, b, c, d = (0, .013, .0890), (s*.041, .015+.010*k, .0700), (s*.0635, .017+.025*k, .0330), (s*.0700, .018+.040*k, -.0120); P += [cone(a, b, .0135*r, .0140*r), cone(b, c, .0140*r, .0125*r), cone(c, d, .0125*r, .0090*r)]
    return P
def form(g=.0065, ears=.018, more=(), open_=None, low=1.600, level=0., r=1., face=True):
    """The cowl as a distance field on the body: the bare head without lips and ears, grown by g, smooth and closed, with brow, nose and a pad over each ear, and the neck down to `low`. open_: edge_() of the free face."""
    P = [ellipsoid((s*.066, -.022, -.022), (ears, .042, .030)) for s in (1, -1)]+(browline(level, r) if face else [])+list(more)
    def f(p):
        q = (p-HO)/HS; d = hf.base(q)-g
        for e in P: d = smin(d, e(q), .014)
        d = smin(d*HS, np.maximum(BODY(p)-.0052, p[..., 1]-1.668), .012); d = np.maximum(d, low-p[..., 1])
        return d if open_ is None else np.maximum(d, (open_(q)-q[..., 1])*HS)
    return f
def grown(F, name, P, m=PLATE, b=.0026, sides=(1, -1), e=EDGE): [hard(F, name, np.array(P)*V(s, 1, 1), 'head', m, e=e, head=True, mirror=False, bevel=b) for s in sides]      # a flat wedge whose foot lies inside the shell, so that it grows out of it
chain = lambda C, r: [cone(a, b, r, r) for a, b in zip(C, C[1:])]
KEEL = [(0, .020, .0900), (0, .062, .0720), (0, .0940, .0360), (0, .1060, -.0120), (0, .0980, -.0600), (0, .0640, -.0960), (0, .0100, -.1040), (0, -.0400, -.0960)]
def shell(F, f, tris=1000, m=PLATE, name='cowl'): F.add(name, f, m, (HO-V(.125, .145, .15), HO+V(.125, .155, .15)), .0030, tris, neck(F), hard=True)
def fewer(v, t, n, free):                                      # fewer triangles, but the open edges where `free` says no stay as they are
    from figure import _decimate
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); ok = np.ones(len(v), bool); ok[u[c == 1]] = False; return _decimate(v, t, n, ok | free(v))
def reid(F, open_, tris=330):
    """His mouth, chin and jaw, 6 mm under the edge of the cowl."""
    import hero_hair as hh
    for v, t, _, m in hh.game_skin():
        g = lambda p: np.minimum(np.minimum(open_(p)+.007-p[:, 1], p[:, 1]+.138), 88-ang(p)); v, t, side = hh.split(np.asarray(v), t, g); t = t[side]
        if not len(t): continue
        k = np.unique(t); r = np.full(len(v), -1); r[k] = np.arange(len(k)); v, t = v[k], r[t]
        if m == -1 and len(t) > tris: v, t = fewer(v, t, tris, lambda p: (g(p) < .002) | (p[:, 1] < -.118))
        F.put(HP(v), t, normals(hf.SKINF, v, .0008), {-1: SKIN, 1: LIPS}.get(m, KNIT), neck(F), name='skin')
    throat(F)
def throat(F):                                                 # the under-suit reaches up to the chin; under an open cowl its front edge is pulled down below the jaw, in an even line. And the sliver on the middle line is shut
    for i, q in enumerate(F.buf):
        if q[6] != 'under': continue
        v, t = q[0].copy(), q[1]; v[np.abs(v[:, 0]) < .0006, 0] = 0; v[:, 1] = np.minimum(v[:, 1], 1.6010+.045*np.clip((.044-v[:, 2])/.040, 0, 1)); a = v[t]; F.buf[i] = (v, t[length(np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0])) > 1e-9], *q[2:])
def on(f, pts, lift=0., d=None):                               # points of the head laid on the surface f from outside, `lift` above it
    Q = HP(np.asarray(pts, float)); C = HP(V(0, 0, AX))*V(1, 0, 1)+Q*V(0, 1, 0) if d is None else Q; D = unit(Q-C) if d is None else np.tile(unit(V(*d)), (len(Q), 1)); return march(f, C, D, lift, .20), D
def eye(F, f, a=(.0165, -.0125), b=(.0600, .0055), wide=.0062, cut=(.66, .75), sag=.0016, up=.0042, w='head', band=False):
    """A slanted slit of light over each eye, low towards the nose, pointed at both ends, broken once; a dark band behind it."""
    for s in (1, -1):
        for k0, k1, wd, m, h, n in ((-.12, 1.13, 2.9, KNIT, up*.35, 8), (0, cut[0], 1, EYE, up, 6), (cut[1], 1, 1, EYE, up, 4)):
            if k1-k0 < .02 or m == KNIT and not band: continue
            k = np.linspace(k0, k1, n); q = np.stack([(a[0]+(b[0]-a[0])*k)*s, a[1]+(b[1]-a[1])*k-sag*np.sin(np.pi*np.clip(k, 0, 1)), np.full(n, .02)], 1); P, D = on(f, q, h, (0, 0, 1)); N = normals(f, P, .006)
            F.ribbon(P, N, np.interp(k, [-.13, 0, .18, .55, 1, 1.13], [.10, .30, .92, 1, .30, .10])*wide*wd, .0006, m, w, taper=False, name='slit' if m == EYE else 'recess')
def solid(F, n, P, m=PLATE, b=.0024, w='head', both=True, e=EDGE):    # a chamfered block, on both sides or across the middle
    P = np.asarray(P, float)
    if both: [hard(F, n, P*V(s, 1, 1), w, m, e=e, head=True, mirror=False, bevel=b) for s in (1, -1)]
    else: hard(F, n, P, w, m, e=e, head=True, mirror=False, sym=True, bevel=b)
def fin(F, n, P, U, w, h, m=PLATE, side=UNDER, b=.0022, k=9, slant=(0, 0), wt='head', sides=(1, -1), e=EDGE):
    """A blade along P (head space, left side), its back towards U, drawn on both sides; w and h along its length. Its end may run out into a point."""
    Q = np.array(spline(np.asarray(P, float), 6, False)); u = np.concatenate([[0], np.cumsum(length(np.diff(Q, axis=0)))]); u /= u[-1]; j = np.linspace(0, 1, k); at = lambda A: np.stack([np.interp(j, u, A[:, i]) for i in range(3)], 1); Q = at(Q); U = np.asarray(U, float); U = np.stack([np.interp(j, np.linspace(0, 1, len(U)), U[:, i]) for i in range(3)], 1) if U.ndim == 2 else np.tile(U, (k, 1)); w, h = (np.interp(j, np.linspace(0, 1, len(x)), x)*HS for x in (w, h))
    for s in sides: M = V(s, 1, 1); plank(F, n, HP(Q*M), U*M, w, h, wt, m, e, side, slant=(slant[0]*s, slant[1]*s), b=np.minimum(b, np.minimum(w*.30, h*.45)), mirror=False)
def rim(F, f, open_, a0=74, a1=22, up=.0095, w=(.020, .017, .012), h=.0050, m=PLATE):    # the edge that cuts the jaw free: a blade from under the ear to the cheekbone
    a = np.radians(np.linspace(a0, a1, 7)); q = np.stack([np.sin(a)*.05, 0*a, AX+np.cos(a)*.05], 1); q[:, 1] = open_(q)+up
    for s in (1, -1): P, D = on(f, q*V(s, 1, 1), .0004); plank(F, 'rim', P, normals(f, P, .006), np.interp(np.linspace(0, 1, 7), [0, .5, 1], w)*HS, h, neck(F), m, slant=(.004*s, -.006*s), b=.0016, mirror=False, under=False)
def nape(F, f, ys=(-.066, -.100), wd=.031, m=(PLATE, UNDER), a=(112, 248)):               # stepped plates round the back of the neck
    for i, y in enumerate(ys): t = np.radians(np.linspace(a[0]+6*i, a[1]-6*i, 7)); q = np.stack([np.sin(t)*.05, np.full(7, y), AX+np.cos(t)*.05], 1); P, D = on(f, q, .0008+.0016*(len(ys)-1-i)); plank(F, 'nape', P, D, wd*HS, .0062, neck(F), m[i % 2], slant=(.007, -.007), b=.0020, mirror=False, under=False)
def brow(F, m=PLATE, up=0., b=.0026): solid(F, 'brow', [(.0008, -.005+up, .1080), (.034, .0050+up, .0975), (.0665, .0205+up, .0610), (.0815, .034+up, .0200), (.0008, .0200+up, .1050), (.034, .0340+up, .0900), (.0620, .0470+up, .0500), (.0775, .0530+up, .0120), (.0008, .008+up, .080), (.048, .028+up, .040), (.068, .040+up, .002)], m, b)
def nose(F, m=PLATE, low=-.0300): solid(F, 'nose', [(.0125, .010, .1010), (.0100, low+.004, .1080), (.0008, low-.006, .1120), (.0050, .012, .1105), (.0038, low+.002, .1190), (.0135, .0, .088), (.0140, low+.006, .086)], m, 0, both=False)
def ears(F, m=PLATE, m2=UNDER, x=0.):                         # a plate over the ear, and a smaller step on it
    solid(F, 'earplate', [(.0835+x, .014, .022), (.0870+x, .020, -.030), (.0830+x, -.004, -.064), (.0790+x, -.048, -.060), (.0805+x, -.062, -.016), (.0835+x, -.032, .020), (.066, -.010, -.050), (.066, -.030, .0)], m, .0026); solid(F, 'earstep', [(.0890+x, .004, .000), (.0895+x, .006, -.030), (.0860+x, -.012, -.048), (.0845+x, -.040, -.040), (.0860+x, -.040, -.012), (.078, -.018, -.02)], m2, 0)
def stave(F, f, P, w, h, m=PLATE, lift=.0010, k=6, sides=(1, -1), slant=(.006, -.006), name='stave', wt=None):    # a plate that lies on the skull along P, its ends cut aslant
    Q = np.array(spline(np.asarray(P, float), 6, False)); Q = Q[np.round(np.linspace(0, len(Q)-1, k)).astype(int)]
    for s in sides:
        q = Q*V(s, 1, 1); d = unit(q-V(0, .010, AX)); X = march(f, HP(np.tile(V(0, .010, AX), (k, 1))), d, lift, .20); plank(F, name, X, normals(f, X, .008), np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(w)), w)*HS, h, wt or neck(F), m, slant=(slant[0]*s, slant[1]*s), b=.0022, mirror=False, under=False)

# ---------------------------------------------------------------- the heads
JAW = edge_([0, 10, 13, 30, 45, 58, 68, 75, 80, 90], [-.026, -.026, -.024, -.034, -.050, -.076, -.106, -.142, -.21, -.21])
turn_ = lambda a, y: np.stack([.05*np.sin(np.radians(a)), np.broadcast_to(y, len(a)), AX+.05*np.cos(np.radians(a))], 1)      # places round the head: degrees from the front (his left is plus), height
def rescue(F, GLASS=6, FAINT=12, GRAPH=14, LAMP=15):
    """Blackline: what a medic wears who flies at night. A climber's helmet with a low broad ridge and a lamp; below its rim a dark visor with one level amber line, wider over the right eye where his instrument sits; a flat breathing mask over nose and jaw, one round filter on the left only, hinges and a seam where it folds away.
    At the right temple it becomes a thread, twice as bright, that runs over the cheek and down the neck to the breastbone and ends there in a small round pilot lamp: it is his name and his sign, and the only thing on him that shines. (The colours are those of hero_night, 12 to 15 come from suit_blackline.)"""
    RIM = edge_([0, 28, 52, 70, 86, 110, 150, 180], [.0270, .0250, .0190, .0040, -.0420, -.0600, -.0680, -.0700]); ridge = [(.0480, .0840), (.0800, .0740), (.1080, .0420), (.1210, -.0100), (.1130, -.0600), (.0840, -.0950), (.0400, -.1100)]
    R_ = np.array(spline([(0, *a) for a in ridge], 3, False)); C_ = [cone(tuple(a+V(s*.0100, 0, 0)), tuple(b+V(s*.0100, 0, 0)), .0128, .0128) for s in (1, -1) for a, b in zip(R_, R_[1:])]
    fh = form(g=.0115, face=False, open_=RIM, more=[lambda p: np.min([c(p) for c in C_], 0)]); F.add('helmet', fh, PLATE, (HO-V(.125, .110, .15), HO+V(.125, .165, .15)), .0030, 900, neck(F), hard=True)
    fi = form(g=.0050, face=False); F.add('hood', fi, SUIT, (HO-V(.125, .145, .15), HO+V(.125, .155, .15)), .0036, 460, neck(F), hard=True)
    glass = ellipsoid((0, .0000, -.0120), (.0840, .0920, .1140)); q_ = lambda p: (p-HO)/HS
    fv = lambda p: np.maximum(np.minimum(hf.base(q_(p))-.0060, glass(q_(p)))*HS, np.maximum(np.abs(q_(p)[..., 1]+.0060)-.0400, (ang(q_(p))-84)*.0014)); F.add('visor', fv, GLASS, (HO-V(.110, .050, .06), HO+V(.110, .050, .13)), .0030, 280, 'head', hard=True)
    top = edge_([0, 18, 42, 66, 90], [-.0230, -.0260, -.0340, -.0400, -.0420]); box = rbox((0, -.0780, .0780), (.0370, .0430, .0410), .0150)
    fm = lambda p: np.maximum(smin(hf.base(q_(p))-.0110, box(q_(p)), .022)*HS, np.maximum(np.maximum(q_(p)[..., 1]-top(q_(p)), -.1270-q_(p)[..., 1]), (ang(q_(p))-70)*.0014)); F.add('mask', fm, GRAPH, (HO-V(.105, .140, .05), HO+V(.105, .010, .14)), .0030, 480, 'head', hard=True)
    f = lambda p: np.min([fh(p), fi(p), fv(p), fm(p)], 0); all_ = lambda p: np.minimum(f(p), FORMP(p))
    # the line: from the left temple over the face, wide over the right eye, over the right temple, down the neck to the breastbone
    E_ = np.array([(66, -.0010), (40, -.0010), (14, -.0010), (0, -.0010), (-10, -.0010), (-16, -.0010), (-21, -.0010), (-34, -.0010), (-39, -.0010), (-52, -.0010), (-66, -.0010), (-76, -.0040), (-85, -.0160), (-90, -.0360), (-88, -.0600), (-80, -.0860), (-64, -.1080), (-46, -.1300), (-30, -.1600)]); wd = np.array([.0014, .0030, .0032, .0032, .0032, .0036, .0086, .0086, .0036, .0032, .0032, .0032, .0032, .0032, .0032, .0032, .0032, .0032, .0032])
    k = np.concatenate([[i+j/3 for j in range(3)] for i in range(len(E_)-1)]+[[len(E_)-1]]); a, y = (np.interp(k, np.arange(len(E_)), E_[:, i]) for i in (0, 1)); P, D = on(all_, turn_(a, y), 0); n = normals(lambda p: all_(p), P, .008)
    from mathutils.bvhtree import BVHTree; from mathutils import Vector; b = np.cumsum([0]+[len(q[0]) for q in F.buf]); T_ = BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf]).tolist(), np.concatenate([q[1]+k_ for q, k_ in zip(F.buf, b)]).tolist())
    Q = np.array(spline([P[-1], (-.0290, 1.5330, 0), (-.0245, 1.5150, 0), (-.0240, 1.4900, 0), (-.0245, 1.4660, 0)], 4, False))[1:]; z = np.array([T_.ray_cast(Vector((x, y, .40)), Vector((0, 0, -1)))[0][2] for x, y, _ in Q]); z = np.array([z[max(0, k_-1):k_+2].max() for k_ in range(len(z))]); z[1:-1] = z[1:-1]*.5+(z[:-2]+z[2:])*.25; Q[:, 2] = z+.0012
    P = np.concatenate([P, Q]); n = np.concatenate([n, np.tile(unit(V(-.10, .22, 1)), (len(Q), 1))]); X = P.copy(); X[1:-1] = P[1:-1]*.5+(P[:-2]+P[2:])*.25; w = np.concatenate([np.interp(k, np.arange(len(E_)), wd), np.full(len(Q), .0034)]); e = int(np.argmin(np.abs(k-10))); X = X+n*.0030
    down = lambda v: (lambda t: neck(F)(v)*t+F.body_w(v)*(1-t))(step_(v[:, 1], 1.575, 1.615)[:, None]); F.ribbon(X[:e+1], n[:e+1], w[:e+1], .0014, FAINT, 'head', taper=False, name='light'); k = e+int(np.argmax(X[e:, 1] < 1.592)); [F.ribbon(X[a:b_], n[a:b_], w[a:b_], .0014, GLOW, down, taper=False, name='light') for a, b_ in ((e, k+1), (k, len(X)))]      # in two pieces that meet at the neck: the upper one goes away with the helmet
    c, o = X[-1]-V(0, .0060, .0010), unit(V(-.10, .16, 1)); F.put(*sf.turned(c, o, [(.0082, .0030), (.0095, .0052), (.0120, .0050), (.0138, .0018), (.0140, -.0100)], 16), PLATE, 'chest', name='pilot'); F.put(*sf.turned(c, o, [(.0042, .0060), (.0078, .0042)], 14), GLOW, 'chest', name='pilot')
    for y, w_ in ((.0120, .0080), (-.0140, .0080)): b = np.linspace(-15, -41, 5); Q = on(fv, turn_(b, y), .0002)[0]; plank(F, 'gauge', Q, normals(fv, Q, .008), w_*HS, .0085, 'head', PLATE, slant=(-.004, .004) if y > 0 else (.004, -.004), b=.0018, mirror=False, under=False)
    b = np.linspace(-68, 68, 21); Q = on(fm, turn_(b, top(turn_(b, 0.))-.0030), .0012)[0]; F.ribbon(Q, normals(fm, Q, .010), np.full(21, .0078), .0020, UNDER, 'head', taper=False, name='recess')      # the soft edge of the mask
    for s in (1, -1):                                          # hinge and seam of the mask
        c = on(f, turn_(np.array([s*74.]), -.0560), 0)[0][0]; o = unit(normals(f, c[None], .012)[0]); F.put(*sf.turned(c, o, [(.0045, .0050), (.0060, .0068), (.0100, .0068), (.0120, .0040), (.0125, -.0080)], 12), PLATE, 'head', name='hinge')
        Q = on(fm, turn_(np.full(6, s*47.), np.linspace(-.0400, -.1180, 6)), .0010)[0]; F.ribbon(Q, normals(fm, Q, .008), np.full(6, .0030), .0005, KNIT, 'head', taper=False, name='recess')
    c, o = HP(V(.0375, -.0830, .1020)), V(.66, -.10, .75); F.put(*sf.turned(c, o, [(.0125, .0125), (.0140, .0165), (.0180, .0165), (.0200, .0135), (.0205, -.0100)], 16), GRAPH, 'head', name='filter'); F.put(*sf.turned(c, o, [(.0030, .0130), (.0128, .0130)], 12), KNIT, 'head', name='filter')
    c, o = HP(V(0, .0560, .0960)), V(0, .22, 1); F.put(*sf.turned(c, o, [(.0098, .0085), (.0112, .0110), (.0145, .0105), (.0158, .0060), (.0160, -.0100)], 14), PLATE, 'head', name='lamp'); F.put(*sf.turned(c, o, [(.0040, .0100), (.0100, .0088)], 12), LAMP, 'head', name='lamp')

def exit_(H, C, d):                                            # where the rays from the points C inside the block H along d come out of it, and the direction of the face there
    E_ = ConvexHull(np.asarray(H, float)).equations; d = unit(V(*d)); a = E_[:, :3]@d; E_, a = E_[a > 1e-6], a[a > 1e-6]; C = np.asarray(C, float); t = -(C@E_[:, :3].T+E_[:, 3])/a; return C+d*t.min(1)[:, None], E_[t.argmin(1), :3]
def closed(F, m=UNDER, slots=3):                               # what a closed mask has over mouth and chin: two planes that meet in an edge, and a few slots to breathe
    H = [(.0008, -.0360, .1190), (.0300, -.0380, .1000), (.0560, -.0420, .0620), (.0008, -.0900, .1160), (.0008, -.1160, .1020), (.0280, -.1160, .0860), (.0500, -.1020, .0460), (.0600, -.0700, .0380), (.0100, -.060, .080), (.0400, -.080, .030)]; solid(F, 'mouth', H, m, .0026)
    for s in (1, -1):
        for i in range(slots): x = .0130+.0080*i; P, n = exit_(H, [(x+.0010, -.0900, .070), (x-.0010, -.0660, .070)], (.10, 0, 1)); F.ribbon(HP((P+n*.0006)*V(s, 1, 1)), n*V(s, 1, 1), np.full(2, .0034), .0004, KNIT, 'head', taper=False, name='slot')
def level(F, f, y=-.0020, a=44, w=.0050, lift=.0024, m=EYE):   # one level slot from side to side in place of eyes
    P = on(f, turn_(np.linspace(-a-8, a+8, 11), y), .0008)[0]; F.ribbon(P, normals(f, P, .008), np.full(11, w*2.6), .0004, KNIT, 'head', taper=False, name='recess'); P = on(f, turn_(np.linspace(-a, a, 15), y), lift)[0]; F.ribbon(P, normals(f, P, .008), np.full(15, w), .0006, m, 'head', taper=False, name='slit')
def mask_d(F):
    """Curfew. The face is a closed window shutter: three level slats from brow to chin between two rails, a thin light behind one of them, no eyes. Behind the crown stands a flat piece of a dial: a broken ring from nine to one o'clock, seen from behind, with short ticks, a hand's width off the head, on two struts."""
    f = form(face=False, more=[ellipsoid((0, -.0100, .0060), (.0780, .1080, .0960))]); shell(F, f, 1000)
    for y in (.0260, -.0240, -.0740): P = on(f, turn_(np.linspace(-58, 58, 9), y), .0050)[0]; N = normals(f, P, .012); plank(F, 'slat', P, unit(N*V(1, .2, 1))+V(0, .30, 0), .0480*HS, .0052, 'head', PLATE, slant=(0, 0), b=.0018, mirror=False)
    P = on(f, turn_(np.linspace(-54, 54, 15), -.0020), .0040)[0]; F.ribbon(P, normals(f, P, .010), np.full(15, .0050), .0010, EYE, 'head', taper=False, name='slit')
    for s in (1, -1): P = on(f, turn_(np.full(5, s*62.), np.linspace(.0560, -.1000, 5)), .0004)[0]; plank(F, 'rail', P, normals(f, P, .012), .0130*HS, .0130, 'head', UNDER, slant=(.003*s, -.003*s), b=.0022, mirror=False, under=False)
    c, r, z = V(0, .0100, 0), .1900, -.1330; at = lambda h, r_: c+V(r_*np.sin(np.radians(-30*h)), r_*np.cos(np.radians(30*h)), z)      # h: hours from twelve; from behind, nine o'clock is on his left
    for h0, h1, n in ((-3.10, -1.12, 7), (-.88, 1.10, 7)): h = np.linspace(h0, h1, n); P = np.array([at(x, r) for x in h]); plank(F, 'dial', HP(P), np.tile(V(0, 0, -1), (n, 1)), .0220*HS, .0060, 'head', PLATE, b=.0018, mirror=False)
    for h in (-3, -2, -1, 0, 1): x = h+(.24 if h == 0 else -.24 if h == -1 else 0); P = np.array([at(x, r-.0060), at(x, r-(.0420 if h in (-3, 0) else .0300))]); plank(F, 'tick', HP(P), np.tile(V(0, 0, -1), (2, 1)), .0072*HS, .0050, 'head', METAL, b=.0012, mirror=False)
    for h in (-2, .30): P = np.array([at(h, .0500)*V(1, 1, 0)+V(0, .012, -.0850), at(h, .1300)*V(1, 1, 0)+V(0, .004, -.1260), at(h, r)+V(0, 0, .0010)]); d = unit(P[2]-P[0]); plank(F, 'strut', HP(P), np.tile(unit(np.cross(d, V(0, 0, 1))), (3, 1)), .0140*HS, .0070, 'head', UNDER, b=.0016, mirror=False)
def mask_d_short(F):
    """Pilot Light. Before the face a heat shield of scorched ceramic, matt, put together from tiles with open seams: flat on top, widest at the cheeks, its edge runs back over the temples, with a finger's breadth of air between it and the head to cool it. From behind one sees what carries it: a band round the head, a strap over the crown and a nut where they meet. One small upright slot of light, the pilot flame behind it, low on his left side of the shield, off the middle; no eyes, no crest."""
    f = form(face=False, more=[ellipsoid((0, -.0080, .0040), (.0740, .1000, .0920))]); shell(F, f, 760, UNDER); q_ = lambda p: (p-HO)/HS
    def bow(p, o=0.): x, y, z = p[..., 0], p[..., 1], p[..., 2]; return (np.sqrt((x/(.0960*(1+.115*np.exp(-((y+.0420)/.0480)**2))))**2+np.where(y > 0, np.abs(y/.1230)**4.5, np.abs(y/.1420)**3.2)+((z+.0040)/.1400)**2)-1)*.10
    back = lambda p: .0500-.0480*np.exp(-((q_(p)[..., 1]-.0060)/.0460)**2); cut = lambda p: back(p)-q_(p)[..., 2]
    fs = lambda p: np.maximum(np.maximum(bow(q_(p)), -(bow(q_(p))+.0090))*HS, cut(p)*.8); F.add('shield', fs, PLATE, (HO-V(.120, .155, .02), HO+V(.120, .150, .16)), .0030, 600, 'head', hard=True)
    fr = lambda p: np.maximum(np.maximum(bow(q_(p))-.0040, -(bow(q_(p))+.0140))*HS, np.maximum(cut(p)-.0030, -cut(p)-.0100)*.8); F.add('rim', fr, ACCENT, (HO-V(.125, .160, .03), HO+V(.125, .155, .16)), .0030, 420, 'head', hard=True)
    lay_ = lambda a, y, w=.0030: (lambda P: F.ribbon(P, normals(fs, P, .008), np.full(len(P), w), .0005, KNIT, 'head', taper=False, name='recess'))(on(fs, turn_(np.asarray(a, float), np.asarray(y, float)), .0016)[0])      # the seams between the tiles
    lay_(np.linspace(-60, 60, 21), np.full(21, .0400)); lay_(np.full(8, 20.), np.linspace(.0400, .1060, 8)); lay_(np.full(12, -16.), np.linspace(.0400, -.1160, 12))
    for s in (1, -1):                                          # the band, from the edge of the shield round to the nut
        P = np.concatenate([HP(np.array([(s*.0940, .0080, .0040)])), on(f, turn_(s*np.array([102., 122., 142., 162., 178.]), np.array([.0090, .0120, .0150, .0180, .0200])), .0010)[0]]); plank(F, 'band', P, unit((P-HP(V(0, 0, AX)))*V(1, 0, 1)), .0170*HS, .0055, 'head', ACCENT, b=.0016, mirror=False)
    P = np.concatenate([HP(np.array([(0, .1130, .0540)])), on(f, np.array([(0, .1000, .0300), (0, .1100, -.0100), (0, .1000, -.0560), (0, .0640, -.0960), (0, .0260, -.1060)]), .0010)[0]]); N = normals(f, P, .010); N[0] = V(0, 1, .1); plank(F, 'band', P, N, .0170*HS, .0055, 'head', ACCENT, b=.0016, mirror=False)
    c = on(f, turn_(np.array([180.]), .0200), .0040)[0][0]; F.put(*sf.turned(c, (0, .05, -1), [(.0070, .0070), (.0090, .0095), (.0150, .0095), (.0175, .0070), (.0180, -.0060)], 8), PLATE, 'head', name='nut')
    c = on(fs, turn_(np.array([24.]), -.0580), 0)[0][0]; n = unit(normals(fs, c[None], .012)[0]*V(.85, .20, 1)); x = unit(np.cross((0, 1, 0), n)); y = np.cross(n, x)      # stands upright, seen from the front too. The burner: a slot three times as high as wide, straight and flat at both ends (a drop would look like a tear), deep in a small dark window with a raised frame
    R_ = lambda w, h, o: c+n*o+np.array([(-w, -h), (w, -h), (w, h), (-w, h)])@np.stack([x, y])
    def ring(A, B, m, nm):                                     # four flat faces between two rectangles
        for q in range(4): v = np.array([A[q], A[(q+1)%4], B[(q+1)%4], B[q]]); g = unit(np.cross(v[1]-v[0], v[2]-v[0])); F.put(v, np.array([(0, 1, 2), (0, 2, 3)]), np.tile(g, (4, 1)), m, 'head', name=nm)
    ring(R_(.0148, .0258, -.0140), R_(.0136, .0246, .0052), PLATE, 'frame'); ring(R_(.0136, .0246, .0052), R_(.0102, .0212, .0052), PLATE, 'frame'); ring(R_(.0102, .0212, .0052), R_(.0090, .0200, .0022), KNIT, 'frame')
    for w, h, o, m, nm in ((.0092, .0202, .0022, KNIT, 'recess'), (.0050, .0150, .0028, EYE, 'flame')): F.put(R_(w, h, o), np.array([(0, 1, 2), (0, 2, 3)]), np.tile(n, (4, 1)), m, 'head', name=nm)
def cowl_b(F):
    """Eavesdrop. A plain round shell, no eyes and no mouth: he listens. On his left side only one large listening disc that stands off the head, two steps and a thin lit ring."""
    f = form(face=False, more=[ellipsoid((0, -.0060, -.0080), (.0960, .1240, .1200)), ellipsoid((0, -.0600, .0260), (.0660, .0660, .0760))]); shell(F, f, 1200); a = (1, .04, .10); c = HP(V(.0900, -.0060, -.0100))
    F.put(*sf.turned(c, a, [(.0100, .0170), (.0180, .0170), (.0200, .0145), (.0330, .0145), (.0350, .0190), (.0500, .0190), (.0525, .0150), (.0525, .0100), (.0380, .0060), (.0360, -.0160)], 24), PLATE, 'head', name='disc'); F.put(*sf.turned(c, a, [(.0290, .0156), (.0318, .0156)], 24), EYE, 'head', name='slit')
def helm_c(F):
    """Portcullis. A block of iron, flat on top and flat in front. The front is a gate: five upright bars in one plane, held by a lintel above and a sill below, a hand's breadth of darkness between them. No eyes, no light, no points."""
    box = rbox((0, -.0020, -.0100), (.0810, .1220, .1160), .0180); f = form(g=.0095, face=False, more=[lambda p: box(p)+np.clip(-.02-p[..., 1], 0, .1)*.10]); f_ = lambda p: np.maximum(np.maximum(f(p), p[..., 1]-HP(V(0, .1200, 0))[1]), p[..., 2]-HP(V(0, 0, .0965))[2]); shell(F, f_, 900, PLATE); z = .0975
    solid(F, 'dark', [(x*s, y, q) for s in (1, -1) for x, y in ((.0660, .0980), (.0640, -.1020)) for q in (z-.0100, z+.0010)], KNIT, .0010)
    for x in (-.0520, -.0260, 0, .0260, .0520): P = HP(np.array([(x, .1040, z), (x, -.0100, z), (x*.98, -.1080, z)])); plank(F, 'bar', P, np.tile(V(0, 0, 1), (3, 1)), .0130*HS, .0120, 'head', PLATE, b=.0024, mirror=False)
    for y0, y1 in ((.0900, .1170), (-.1230, -.0980)): solid(F, 'lintel', [(x*s, y, q) for s in (1, -1) for y in (y0, y1) for x, q in ((.0700, z+.0170), (.0840, z+.0040), (.0840, z-.0400))], PLATE, .0030)
def helm_f(F):
    """Kiln. Closed, heavy, round like the dome of an oven, without nose or brow; one level slot between two thick lips like the door of an oven, three dark vents low in front, and one long crack with a branch in which the heat shows. No points."""
    f = form(g=.0080, face=False, more=[ellipsoid((0, .0120, -.0110), (.0990, .1190, .1260)), ellipsoid((0, -.0560, .0300), (.0700, .0680, .0820))]); shell(F, f, 1250)
    turn_ = lambda a, y: np.stack([.05*np.sin(np.radians(a)), np.broadcast_to(y, len(a)), AX+.05*np.cos(np.radians(a))], 1)      # places round the head: degrees from the front, height
    def lay(q, h, w, m, n): P = on(f, q, h)[0]; F.ribbon(P, normals(f, P, .006), np.broadcast_to(w, len(P)).astype(float), .0006, m, 'head', taper=False, name=n)
    for y, w in ((.0190, .0220), (-.0230, .0160)): P = on(f, turn_(np.linspace(-78, 78, 13), y), .0006)[0]; plank(F, 'lip', P, normals(f, P, .010), w*HS, .0085, 'head', PLATE, slant=(.005, -.005), b=.0024, mirror=False, under=False)
    lay(turn_(np.linspace(-76, 76, 15), -.0020), .0012, .0200, KNIT, 'recess')
    for s in (1, -1): lay(turn_(s*np.linspace(4, 62, 8), -.0020), .0028, .0056, EYE, 'slit')
    for y, a in ((-.056, 24), (-.070, 21), (-.084, 17)): lay(turn_(np.linspace(-a, a, 7), y), .0016, .0048, KNIT, 'slot')
    def crack(q, w): q = np.array(q); k = np.linspace(0, len(q)-1, 2*len(q)-1); lay(np.stack([np.interp(k, np.arange(len(q)), q[:, i]) for i in range(3)], 1), .0022, np.interp(k/k[-1], np.linspace(0, 1, len(w)), w), GLOW, 'slot')
    crack([(-.020, .118, -.040), (.002, .118, -.010), (.000, .112, .020), (.024, .100, .036), (.020, .084, .064), (.040, .068, .064), (.036, .048, .084), (.048, .032, .080)], [.0010, .0024, .0034, .0040, .0034, .0040, .0030, .0014]); crack([(.024, .100, .036), (.050, .092, .020), (.056, .074, .024), (.076, .062, .000)], [.0034, .0030, .0022, .0010])
def hood_e(F):
    """Overcast. A storm bell just larger than the head: straight sides that draw in a little towards the jaw, a low flat button on the crown, open below, so that one sees the neck. Its lower edge is one slanting cut, lower on his right than on his left. A cast seam runs from the button down behind, off the middle. One short level slit to look out of, off the middle, towards his right; no face, no eyes, no points. All of it turns with the head."""
    from scipy.interpolate import PchipInterpolator as Pc
    Y, R_ = np.array([1.600, 1.640, 1.690, 1.735, 1.775, 1.810, 1.838, 1.858, 1.870, 1.874]), np.array([.0990, .1045, .1105, .1130, .1085, .0985, .0820, .0600, .0340, .0100]); r = Pc(Y, R_); O = V(0, 0, .0020); N_ = 36; a = np.arange(N_)*2*np.pi/N_
    at = lambda b, y, o=0.: (lambda q: O+np.stack([q*.890*np.sin(b), y+(.0100+.0230*np.sin(b)+.0060*np.cos(b))*np.clip((1.700-y)/.070, 0, 1), q*1.085*np.cos(b)], -1))(r(np.clip(y, 1.600, 1.874))+o)      # b round the head, y height, o off the surface
    def bell(ys, off, m, name, s=1):
        k = len(ys); v = np.concatenate([at(a, np.full(N_, y), off) for y in ys]); i, j = np.arange(N_), np.roll(np.arange(N_), -1); t = np.concatenate([np.concatenate([np.stack([i, j, j+N_], 1), np.stack([i, j+N_, i+N_], 1)])+N_*q for q in range(k-1)]); d = np.concatenate([np.gradient(r(np.clip(ys, 1.600, 1.874)), ys)[:, None]*np.ones(N_)]).ravel(); b = np.tile(a, k); N = s*unit(np.stack([np.sin(b)/.890, -d, np.cos(b)/1.085], 1)); F.put(v, orient(v, t, N), N, m, 'head', name=name)
    up = np.array([1.632, 1.660, 1.690, 1.715, 1.740, 1.762, 1.784, 1.804, 1.822, 1.838, 1.851, 1.862, 1.870, 1.874]); bell(up, 0, PLATE, 'bell'); bell(np.array([1.632, 1.664, 1.696]), -.0060, KNIT, 'bellin', -1)
    c = at(a, np.full(N_, 1.696), -.0060); F.put(c, np.stack([np.zeros(N_-2, int), np.arange(2, N_), np.arange(1, N_-1)], 1), np.tile(V(0, -1, 0), (N_, 1)), KNIT, 'head', name='bellin')
    b = np.linspace(0, 2*np.pi, N_+1)+np.pi+.34; E_ = at(b, np.full(N_+1, 1.637), -.0040); plank(F, 'rim', E_, unit((E_-O)*V(1, 0, 1)), .0130, .0068, 'head', ACCENT, b=.0018, mirror=False, under=False)
    F.put(*sf.turned(O+V(0, 1.866, 0), (0, 1, 0), [(.0270, .0150), (.0300, .0128), (.0300, .0040), (.0330, -.0040)], 20), PLATE, 'head', name='button')
    y = np.array([1.643, 1.690, 1.735, 1.768, 1.796, 1.820, 1.839, 1.854, 1.866]); b0 = np.full(9, np.pi+.34); P = at(b0, y, -.0022); N = at(b0, y, .0100)-P; plank(F, 'seam', P, unit(N+V(0, 1, 0)*np.interp(y, [1.76, 1.866], [0, .030])[:, None]), .0105, .0060, 'head', PLATE, b=.0014, mirror=False, under=False)
    g = np.linspace(-.60, .10, 9)
    for w, o, m, n in ((.0150, .0010, KNIT, 'recess'), (.0046, .0022, EYE, 'slit')): P = at(g, np.full(9, 1.7340), o); F.ribbon(P, unit(np.stack([np.sin(g), 0*g, np.cos(g)], 1)), np.interp(np.abs(g+.25), [0, .28, .35], [w, w, w*.45]), .0006, m, 'head', taper=False, name=n)
    fi = form(g=.0040, face=False, more=[ellipsoid((0, -.1230, .0300), (.0620, .0180, .0610))]); fn = lambda p: np.maximum(fi(p), p[..., 1]-1.665); F.add('neck', fn, SUIT, (HO-V(.125, .150, .15), HO+V(.125, .0, .15)), .0036, 480, neck(F), hard=True)      # chin and neck in the cloth of the suit

# ---------------------------------------------------------------- the signs: bars of light on the chest, 12 mm in front of the body
_X = np.linspace(-.12, .12, 25)
def _front(_Y):                                                  # the chest seen from the front, the hollow in the middle bridged
    Z = np.stack([march(FORMP, np.stack([_X, np.full(25, y), np.zeros(25)], 1), np.tile(V(0, 0, 1), (25, 1)), 0, .20)[:, 2] for y in _Y]); W_ = np.empty_like(Z)
    for i, z in enumerate(Z): W_[i] = [max(z[a]+(z[b]-z[a])*(j-a)/max(b-a, 1) for a in range(j+1) for b in range(j, 25)) for j in range(25)]
    return W_
def sign(F, bars, w=.0145, lit=SIGN, at='chest', ys=(1.35, 1.51)):
    """bars: [points (x, height), widths] in light on a dark foot."""
    from scipy.interpolate import RegularGridInterpolator
    _Y = np.linspace(*ys, 17); z = RegularGridInterpolator((_Y, _X), gaussian_filter(_front(_Y), 1.)); wt = {at: 1}
    for q, *ww in bars:
        q = np.array(q, float); k = np.linspace(0, len(q)-1, max(3, len(q))); q = np.stack([np.interp(k, np.arange(len(q)), q[:, i]) for i in (0, 1)], 1); ww = np.interp(k/k[-1], np.linspace(0, 1, len(ww[0])), ww[0]) if ww else np.full(len(q), w); P = lambda up: np.stack([q[:, 0], q[:, 1], z(q[:, ::-1])+up], 1)
        n = lambda x, y: unit(V(-(z((y, x+.008))-z((y, x-.008)))/.016, -(z((y+.008, x))-z((y-.008, x)))/.016, 1)); N = np.array([n(*r) for r in q]); T_ = unit(np.gradient(P(0), axis=0)); s_ = np.zeros(len(q)); s_[0], s_[-1] = -.004, .004
        plank(F, 'signfoot', P(.0085)-T_*s_[:, None]*-1.2, N, ww+.0070, .0040, wt, UNDER, slant=(.004, .004), b=.0014, mirror=False, under=False); plank(F, 'sign', P(.0125), N, ww, .0028, wt, lit, lit, UNDER, slant=(.004, .004), b=.0010, mirror=False, under=False)
SIGNS = dict(sign_mantle=[[[(0, 1.494), (0, 1.456)]], [[(0, 1.444), (0, 1.366)]]], sign_curfew=[[[(0, 1.412), (0, 1.497)], (.015, .006)], [[(-.007, 1.402), (-.052, 1.374)], (.015, .008)]],
    sign_pilot=[[[(-.0140, 1.376), (-.0270, 1.408), (-.0200, 1.442), (.0010, 1.492)], (.008, .015, .012, .004)], [[(.0150, 1.376), (.0250, 1.402), (.0220, 1.432), (.0110, 1.458)], (.008, .014, .011, .004)]], sign_eavesdrop=[[[(.040, 1.444), (.086, 1.474)]]],
    sign_portcullis=[[[(x, 1.490 if x else 1.496), (x, 1.386 if x else 1.372)]] for x in (-.034, 0, .034)], sign_overcast=[[[(-.076, 1.470), (.076, 1.470)]], [[(-.056, 1.442), (-.006, 1.442)]], [[(.012, 1.442), (.044, 1.442)]]], sign_kiln=[[[(-.062, 1.100), (.062, 1.100)], (.034,)]])
def grate(F):                                                  # Kiln: bars before the slot, low on the belly, dark
    for x in (-.044, -.022, 0, .022, .044): P = np.array([(x, 1.078, 0), (x, 1.122, 0)]); P[:, 2] = march(FORMP, P, np.tile(V(0, 0, 1), (2, 1)), 0, .2)[:, 2].max()+.0170; plank(F, 'grate', P, np.tile(V(0, 0, 1), (2, 1)), .0070, .0030, {'spine': 1}, PLATE, b=.0010, mirror=False, under=False)
HEADS = dict(mask_d=mask_d, mask_d_short=mask_d_short, cowl_b=cowl_b, helm_c=helm_c, hood_e=hood_e, helm_f=helm_f)
if __name__ == '__main__':                                     # CAST_OUT=<folder> python hero_heads.py cowl_a sign_mantle ...
    import hero_kit as kit
    for n in sys.argv[1:]:
        F = kit.part('sign' if n in SIGNS else 'head', n); ((sign(F, SIGNS[n], lit=KNIT, at='spine', ys=(1.04, 1.16)), grate(F)) if n == 'sign_kiln' else sign(F, SIGNS[n])) if n in SIGNS else HEADS[n](F); kit.save(F)
