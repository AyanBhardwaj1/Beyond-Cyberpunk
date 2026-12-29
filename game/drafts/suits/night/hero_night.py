"""WIP, not in the game: a second, darker suit for Reid. Nothing of the approved one (hero_suit.py, hero_cast.py, hero_fabric.py, assets/cast/halflight.bin) is read for its looks or changed.

  CAST_OUT=<scratch folder> python hero_night.py [open]        writes halflight_night_wip.bin there; open: with the wings spread

Our own design: near-black matt armour with worn edges over a knitted under-suit; a low wedge of a helmet, closed, with a heavy brow plate and one broken slit; a crest of flat plates that lie
to the back like shut blades; a high angular collar; wings of long straight blades of light. No points or ears, no scalloped edges, no animal, no emblem, no cape, no belt of another colour.
"""
import suit_flesh as sf
from suit_flesh import *
from suit_lib import corners, flip
from scipy.spatial import ConvexHull, HalfspaceIntersection
SUIT, KNIT, PLATE, EDGE, UNDER, GLOW, GLASS, SCAR, PATCH, SOLE, BLADE, CORE, HOT, DIM = range(14)
PAL = [mat('matt suit', (.0105, .0102, .0100), .88), mat('knit suit', (.0070, .0068, .0066), .92), {**mat('armour', (.0215, .0208, .0200), .60), 'kind': 'gloss'}, {**mat('worn edge', (.030, .028, .026), .50, .35), 'kind': 'gloss'}, {**mat('armour below', (.0120, .0116, .0112), .70), 'kind': 'gloss'}, mat('amber seam', (1, .42, .08), .4, 0, (5.0, 1.55, .17)),
       mat('black glass', (.004, .004, .005), .07), mat('scratch metal', (.36, .335, .30), .48, .25), {**mat('repair', (.135, .118, .094), .50, .55), 'kind': 'gloss'}, mat('sole', (.012, .012, .012), .9), mat('blade light', (.30, .11, .02), .3, 0, (.88, .24, .018)), mat('blade core', (1, .60, .22), .3, 0, (9., 3.4, .55)), mat('blade light root', (.30, .11, .02), .3, 0, (2.1, .68, .07)), mat('blade light end', (.20, .06, .01), .3, 0, (.36, .085, .006))]
def slim(p):                                                   # a narrower waist than the bare body has: up to 9 % from the sides, 4 % from front and back, all of it between y 1.05 and 1.24
    p = np.array(p, float); k = np.exp(-((p[..., 1]-1.142)/.052)**2)*(np.abs(p[..., 0]) < .24); p[..., 0] *= 1+.090*k; p[..., 2] = -.02+(p[..., 2]+.02)*(1+.04*k); return p
BODY, SOFT = (lambda p: sf.BODY(slim(p))), (lambda p: sf.SOFT(slim(p)))
FORMP = lambda p: np.minimum(SOFT(p)-.0045, BODY(p)-.0020); s1 = lambda q: [(*p[:2], 1) for p in q]; HP = lambda v: HO+np.asarray(v, float)*HS

# ---------------------------------------------------------------- hard parts: blocks with chamfered edges
def block(P, bevel=.003, mirror=False):
    """The convex block round the points P with every edge taken off by `bevel`. Returns v, t, n and a mark per point: 1 on a chamfer."""
    P = np.asarray(P, float); P = np.concatenate([P, P*V(-1, 1, 1)]) if mirror else P; eq = np.unique(np.round(ConvexHull(P).equations, 5), axis=0); keep = []
    for e in eq:
        if not any(e[:3]@k[:3] > .9990 and abs(e[3]-k[3]) < 4e-4 for k in keep): keep.append(e)
    F_ = np.array(keep); F_[:, :3] /= length(F_[:, :3])[:, None]; H_ = [(*f, 0) for f in F_]
    on = np.abs(P@F_[:, :3].T+F_[:, 3]) < 4e-4
    for i in range(len(F_)):
        for j in range(i):
            c = F_[i, :3]@F_[j, :3]; k = np.where(on[:, i] & on[:, j])[0]
            if len(k) < 2 or c > .985 or not bevel: continue
            n = unit(F_[i, :3]+F_[j, :3]); H_.append((*n, -(P[k]@n).max()+bevel*np.sqrt(max(1-c, .02)/2)*.9, 1))
    H_ = np.array(H_); mid = P.mean(0); X = HalfspaceIntersection(H_[:, :4], mid).intersections; X = X[np.isfinite(X).all(1)]; v, t, n, m = [], [], [], []
    for a, b, c, d, ch in H_:
        N = V(a, b, c); q = X[np.abs(X@N+d) < 2e-5]
        if len(q) < 3: continue
        o = q.mean(0); x = unit(q[length(q-o).argmax()]-o); y = np.cross(N, x); q = q[np.argsort(np.arctan2((q-o)@y, (q-o)@x))]; q = q[length(q-np.roll(q, 1, 0)) > 2e-5]; k = len(q)
        if k < 3: continue
        i = np.arange(1, k-1); t.append(np.stack([0*i, i, i+1], 1)+sum(map(len, v))); v.append(q); n.append(np.tile(N, (k, 1))); m.append(np.full(k, int(ch)))
    return np.concatenate(v), np.concatenate(t), np.concatenate(n), np.concatenate(m)
def hard(F, name, P, w, m=PLATE, e=EDGE, bevel=.003, mirror=True, sym=False, head=False):
    """A block in the colours m and e (its chamfers). sym: P holds one half of a part on the middle; mirror: the part exists on both sides."""
    v, t, n, k = block(P, bevel, sym); v = HP(v) if head else v; F.put(v, orient(v, t, n), n, np.where(k == 1, e, m), w, mirror and not sym, True, name)
def plate(F, name, f, w=None, m=PLATE, r=.007, mirror=True, e=EDGE, gap=.044, edge=.036):
    """A heavy plate on the body from its outline: chamfered all round, the chamfer worn bright."""
    try: v, t, n = hc.panel(*f.outline, r=r, gap=gap, edge=edge)
    except SystemExit as x: print('  ', name, x, flush=True); return
    k = np.full(len(v), m); par = len(v); lo = [i for i in range(len(v))]; tmax = t[np.arange(len(t))]; seen = np.zeros(len(v), int)      # panel: face, then four rings of n edge points
    first = next(i for i in range(3, len(v)) if (len(v)-i) % 4 == 0 and np.allclose(v[i], v[0]) and np.allclose(v[i+1], v[1])); q = (len(v)-first)//4; k[first:first+2*q] = e; k[first+2*q:] = UNDER
    F.put(v, t, n, k, w or F.body_w, mirror, True, name)
def plank(F, name, P, U, w, h, wt, m=PLATE, e=EDGE, side=UNDER, slant=(0, 0), b=.0022, mirror=True, under=True, ao=True, spine=0., facet=False):
    """The one shape everything on him is made of: a flat blade along the line P with its back towards U, even edges, chamfered, both ends cut aslant; spine: how far its middle line stands up."""
    P, U = np.asarray(P, float), np.asarray(U, float); k = len(P); T_ = unit(np.gradient(P, axis=0)); U = np.broadcast_to(U, P.shape); U = unit(U-T_*(T_*U).sum(1)[:, None]); S_ = np.cross(T_, U); w, h = np.broadcast_to(w, k)/2, np.broadcast_to(h, k); sl = np.zeros(k); sl[0], sl[-1] = slant; o0 = 0*w
    at = lambda x, y: P+S_*(x*w)[:, None]+U*y[:, None]+T_*(sl*x)[:, None]; i_ = 1-b/w; q = [at(o0-1, o0), at(o0-1, h-b), at(-i_, h)]+([at(o0, h+spine)] if spine else [])+[at(i_, h), at(o0+1, h-b), at(o0+1, o0)]; c = [side, e]+[m]*(2 if spine else 1)+[e, side, side]; K = len(q); mid = np.mean(q, 0)
    v, t, N, C_ = [], [], [], []; i = np.arange(k-1); quad = np.stack([i, i+1, i+1+k, i, i+1+k, i+k], 1).reshape(-1, 3)
    for j in range(K if under else K-1):
        a, d = q[j], q[(j+1) % K]; n = unit(np.cross(T_, d-a)); n = n*np.sign((n*((a+d)/2-mid)).sum(1))[:, None]; o = sum(map(len, v))
        if facet: x = np.stack([a[:-1], a[1:], d[1:], d[:-1]], 1); g = unit(np.cross(x[:, 2]-x[:, 0], x[:, 3]-x[:, 1])); g = g*np.sign((g*(n[:-1]+n[1:])).sum(1))[:, None]; v.append(x.reshape(-1, 3)); N.append(np.repeat(g, 4, 0)); t.append((np.array([(0, 1, 2), (0, 2, 3)])[None]+4*i[:, None, None]).reshape(-1, 3)+o); C_.append(np.full(4*(k-1), c[j]))
        else: v += [a, d]; N += [n, n]; C_.append(np.full(2*k, c[j])); t.append(quad+o)
    for z in (0, -1): o = sum(map(len, v)); r = np.array([a[z] for a in q]); d = unit(np.cross(r[-1]-r[0], r[2]-r[0])); d = d*np.sign(d@T_[z])*(1 if z else -1); v.append(r); N.append(np.tile(d, (K, 1))); C_.append(np.full(K, e)); t.append(np.array([(0, a, a+1) for a in range(1, K-1)])+o)
    v, t, N = np.concatenate(v), np.concatenate(t), np.concatenate(N); F.put(v, orient(v, t, N), N, np.concatenate(C_), wt, mirror, ao, name)
def march(f, C, D, lift, far=.16):                             # from C along D to the surface of f, plus lift
    C, D = np.asarray(C, float), unit(np.asarray(D, float)); u = np.linspace(0, far, 81); d = f((C[:, None]+D[:, None]*u[None, :, None]).reshape(-1, 3)).reshape(len(C), -1); k = np.array([np.where(q < 0)[0].max() if (q < 0).any() else 0 for q in d]); return C+D*(u[k]+lift)[:, None]
trunk = lambda q, g: hs.trunk([r for d in s1(q) for r in [hs.tdeg([d[:2]])[0]]*2], g, .002)
limb = lambda B, d, R, q, g, base=None: hs.limb(B, d, R, corners(s1(q)), g, base)

def under(F):                                                  # the knitted under-suit; knit shows at every joint
    KIT = lambda p: np.maximum(np.maximum(np.minimum(BODY(p)-.0022, SOFT(p)-.0030), .115-p[..., 1]), np.maximum(p[..., 1]-1.640, np.where(np.abs(p[..., 0]) > .3, (X3(p)-E)@FR['FA'].z-.296, -1)))
    S_ = []; seam = lambda n, *q: S_.append((n, *path(q, KIT))); ring = lambda n, b, t, k=(0, 40, 80, 120, 160, 200, 240, 280, 320, 0): seam(n, *[Li(b, a, t) for a in k])
    ring('elb1', 'UA', .80); ring('elb2', 'FA', .17); ring('kn1', 'TH', .84); ring('kn2', 'SN', .16)
    for n, y in (('wst1', 1.165), ('wst2', 1.060)): seam(n, *[Tr(a, y+.012*np.cos(np.radians(2*a))) for a in range(0, 181, 20)])
    def colour(c, lab, near):
        m = np.full(len(c), SUIT)
        for q in (Li('FA', 90, .0), Li('SN', 90, .0), Tr(60, 1.11)): m[lab == near(q)] = KNIT
        return m
    garment(F, 'under', KIT, (V(0, .100, -.215), V(.58, 1.660, .205)), .0052, 1000, [], S_, colour, open_=lambda p: (np.abs(p[:, 1]-.115) < 8e-4) | (np.abs(p[:, 1]-1.640) < 8e-4), fine=.06)
def ribbed(p):                                                 # ribs of the knit: round the limb at elbow and knee, round the waist
    q = X3(p); e, k = length(q-E), length(q-K); r = np.zeros(p.shape[:-1])
    for d, j, a, b in ((e, E, 'UA', 'FA'), (k, K, 'TH', 'SN')): u = np.where((q-j)@FR[b].z > 0, (q-j)@FR[b].z, np.minimum((q-j)@FR[a].z, 0)); r = np.maximum(r, bump(d, .075)*(.5+.5*np.cos(2*np.pi*u/.0125)))
    return np.maximum(r, bump(p[..., 1]-1.112, .050)*(np.abs(q[..., 0]) < .22)*(.5+.5*np.cos(2*np.pi*p[..., 1]/.0150)))

def armour(F):
    bw = F.body_w; dress(FORMP)
    plate(F, 'keel', trunk([(-10, 1.505), (10, 1.505), (13, 1.430), (7, 1.318), (-7, 1.318), (-13, 1.430)], .0200), mirror=False)
    plate(F, 'pec', trunk([(15, 1.512), (38, 1.528), (57, 1.490), (62, 1.420), (50, 1.362), (13, 1.334), (17, 1.430)], .0210), r=.009); plate(F, 'pec2', trunk([(24, 1.494), (40, 1.502), (52, 1.474), (54, 1.440), (24, 1.442)], .0275), r=.004)
    for i in range(5): y, k = 1.316-.0505*i, 1-.09*i; plate(F, f'rib{i}', trunk([(4, y-.006), (30*k, y+.012), (48*k, y+.004), (50*k, y-.034), (30*k, y-.030), (4, y-.048)], .0085), r=.004, m=PLATE if i % 2 == 0 else UNDER)
    plate(F, 'flank', trunk([(64, 1.375), (86, 1.385), (97, 1.310), (88, 1.205), (68, 1.180), (58, 1.250)], .0085), r=.005); plate(F, 'flank2', trunk([(70, 1.335), (84, 1.340), (88, 1.290), (72, 1.270)], .0125), m=UNDER, r=.003)
    low_ = lambda q: [(a, min(y, HIPTOP)) for a, y in q]
    plate(F, 'groin', trunk(low_([(-17, 1.040), (17, 1.040), (25, 1.000), (9, .918), (-9, .918), (-25, 1.000)]), .0090), mirror=False, r=.006); plate(F, 'hip', trunk(low_([(31, 1.040), (72, 1.062), (100, 1.045), (104, .985), (72, .950), (40, .974)]), .0095), r=.005); plate(F, 'hip2', trunk([(110, 1.048), (150, 1.040), (152, .985), (112, .985)], .0085), r=.005); plate(F, 'seat', trunk([(106, .972), (150, .974), (160, .930), (146, .888), (116, .892), (102, .930)], .0075), r=.005, m=UNDER)
    plate(F, 'back', trunk([(166, 1.512), (134, 1.520), (113, 1.450), (112, 1.372), (140, 1.318), (166, 1.345)], .0200), r=.009); plate(F, 'lat', trunk([(164, 1.330), (141, 1.302), (108, 1.355), (102, 1.270), (118, 1.175), (163, 1.190)], .0125), r=.006, m=UNDER)
    for i, y in enumerate((1.172, 1.120)): plate(F, f'waist{i}', trunk([(44+4*i, y), (74, y+.010), (112, y+.006), (126-4*i, y-.010), (120-4*i, y-.058), (76, y-.050), (50+4*i, y-.046)], .0080-.0020*i), r=.004, m=PLATE if i == 0 else UNDER)
    for i in range(9): y = 1.500-.052*i; plate(F, f'spine{i}', trunk([(-192.5, y), (-167.5, y), (-170, y-.044), (-190, y-.044)], .0230 if i < 4 else .0150), mirror=False, r=.005, m=PLATE, gap=.02)
    # shoulders: three plates that slide over each other; forearm, thigh, knee, shin
    def slide(p):                                              # under the collar they stay with the chest, further out they go with the shoulder
        r = np.zeros((len(p), F.body_w(p[:1]).shape[1])); k = step_(np.abs(p[:, 0]), .115, .190); r[:, F.B['chest']] = 1-k; r[:, F.B['shoulderL']] = k; return r
    a = np.linspace(0, 1, 7); C = np.stack([np.interp(a, [0, .5, 1], [.098, .172, .200]), np.interp(a, [0, .5, 1], [1.525, 1.490, 1.440]), np.full(7, -.020)], 1)      # the shoulders: slim blades from under the collar that follow the muscle over the shoulder and down
    for j, (r_, lift, wd, end) in enumerate(((72, .0025, .042, .46), (-72, .0025, .044, .48), (38, .0050, .046, .60), (-38, .0050, .048, .62), (0, .0080, .050, .68))):
        k = np.linspace(0, end, 7); c = np.stack([np.interp(k, a, C[:, i]) for i in range(3)], 1); g = np.radians(r_)*np.interp(k, [0, 1], [.80, 1.0]); u = np.radians(np.interp(k, [0, .45, .75, 1], [6, 24, 52, 78])); D = np.stack([np.sin(u), np.cos(u)*np.cos(g), np.sin(g)*np.interp(k, [0, 1], [1, .85])], 1); Q = march(FORMP, c, D, 0)+unit(D)*(lift*np.interp(np.linspace(0, 1, 7), [0, .45, .7, 1], [.60, 1, .8, -.5]))[:, None]; Q[1:-1] = Q[1:-1]*.5+(Q[:-2]+Q[2:])*.25; plank(F, f'shoulder{j}', Q, D, np.linspace(wd*.80, wd, 7), .0075, slide, PLATE if j > 1 else UNDER, slant=(0, -.012 if r_ < 0 else .012), b=.0024)
    d = (1, 0, .05); plate(F, 'sh2', limb(UA, d, .06, [(-.086, .058), (.082, .058), (.088, .092), (.056, .128), (-.060, .128), (-.092, .092)], .0105, FORMP), {'armL': 1}, r=.005); plate(F, 'sh3', limb(UA, d, .06, [(-.066, .110), (.064, .110), (.070, .146), (.042, .186), (-.044, .186), (-.070, .146)], .0085, FORMP), {'armL': 1}, r=.005)
    plate(F, 'sh4', limb(UA, d, .05, [(-.050, .168), (.050, .168), (.052, .200), (.026, .232), (-.028, .232), (-.052, .200)], .0065, FORMP), {'armL': 1}, r=.006, m=UNDER); plate(F, 'uparm', limb(UA, (-.55, 0, 1), .05, [(-.026, .120), (.026, .120), (.030, .175), (.018, .222), (-.018, .222), (-.030, .175)], .0095), {'armL': 1}, r=.005, m=UNDER); plate(F, 'tricep', limb(UA, (-.45, 0, -1), .05, [(-.028, .110), (.028, .110), (.032, .180), (.018, .228), (-.018, .228), (-.032, .180)], .0100), {'armL': 1}, r=.005, m=UNDER)
    d = (1, 0, .1); plate(F, 'gaunt', limb(FA, d, .045, [(-.082, .064), (-.050, .034), (.050, .034), (.082, .064), (.074, .180), (.050, .256), (-.050, .256), (-.074, .180)], .0160), {'foreL': 1}, r=.008); plate(F, 'gaunt2', limb(FA, d, .045, [(-.030, .040), (-.008, .028), (-.006, .230), (-.024, .246)], .0245), {'foreL': 1}, r=.004); plate(F, 'gaunt2', limb(FA, d, .045, [(.008, .028), (.030, .040), (.024, .200), (.006, .214)], .0245), {'foreL': 1}, r=.004)
    plate(F, 'gauntin', limb(FA, (-1, 0, -.1), .045, [(-.040, .070), (.040, .070), (.034, .235), (-.034, .235)], .0100), {'foreL': 1}, r=.005, m=UNDER)
    d = (.55, 0, 1); plate(F, 'thigh', limb(TH, d, .08, [(-.040, .120), (.018, .084), (.074, .106), (.082, .200), (.054, .304), (.012, .322), (-.022, .286), (-.046, .200)], .0090), {'legL': 1}, r=.005); plate(F, 'thigh2', limb(TH, d, .08, [(-.014, .146), (.018, .126), (.050, .140), (.054, .200), (.034, .268), (.010, .278), (-.008, .250)], .0130), {'legL': 1}, r=.003); plate(F, 'ham', limb(TH, (-.1, 0, -1), .08, [(-.058, .150), (-.008, .124), (.056, .146), (.064, .230), (.044, .322), (-.038, .322), (-.064, .234)], .0080), {'legL': 1}, r=.005)
    d = (.05, 0, 1); plate(F, 'kneeT', limb(SN, d, .05, [(-.036, -.082), (.036, -.082), (.044, -.040), (-.044, -.040)], .0100), {'legL': 1}, r=.006, m=UNDER); plate(F, 'knee', limb(SN, d, .05, [(-.040, -.044), (0, -.060), (.040, -.044), (.048, .004), (.024, .044), (-.024, .044), (-.048, .004)], .0175), {'kneeL': 1}, r=.008)
    plate(F, 'shin', limb(SN, d, .05, [(-.056, .062), (-.024, .046), (.024, .046), (.056, .062), (.064, .165), (.044, .310), (-.044, .310), (-.064, .165)], .0170), {'shinL': 1}, r=.008); plate(F, 'shin2', limb(SN, d, .05, [(-.018, .066), (.018, .066), (.024, .165), (.012, .290), (-.012, .290), (-.024, .165)], .0250), {'shinL': 1}, r=.005); plate(F, 'calf', limb(SN, (.05, 0, -1), .05, [(-.056, .085), (0, .066), (.056, .085), (.062, .180), (.036, .300), (-.036, .300), (-.062, .180)], .0140), {'shinL': 1}, r=.008); plate(F, 'calf2', limb(SN, (.05, 0, -1), .05, [(-.026, .098), (.026, .098), (.032, .178), (.016, .262), (-.016, .262), (-.032, .178)], .0205), {'shinL': 1}, r=.004, m=UNDER)
    for j, a, b, r, q, w in ((E, 'UA', 'FA', .030, V(1, 0, .15), 'elbowL'), (K, 'TH', 'SN', .036, V(1, 0, .05), 'kneeL')): o = unit(q); p = j+o*(.040 if w == 'elbowL' else .050); F.put(*sf.turned(p, o, [(r*.45, .008), (r*.75, .011), (r*1.02, .004), (r*1.04, -.012)], 8), UNDER, w, True, name='hinge'); F.put(*sf.turned(p, o, [(r*.28, .0135), (r*.30, .009)], 8), EDGE, w, True, name='hinge')

SEAM = GLOW                                                    # colour of the lines between the plates
def seams(F):                                                  # thin light in the gaps between the plates
    def line(q, w=.0034, f=None, wt=None, mirror=True, up=.0030):
        P = np.array(spline(q, 3, False)); P = P if f is None else f(P); N = normals(FORMP, P, .004); F.ribbon(P+N*up, N, np.full(len(P), w), .0012, SEAM, wt or F.body_w, mirror, True, 'light')
    t = lambda q: hs.round_(np.array(hs.tdeg(q))); line([(12, 1.522), (15.5, 1.430), (9.5, 1.326), (30, 1.340), (54, 1.350)], f=t); line([(65, 1.420), (60, 1.360), (54, 1.250), (62, 1.172), (92, 1.196)], f=t); line([(28, 1.000), (52, .948), (72, .930)], f=t, w=.0028); line([(166, 1.355), (140, 1.312), (112, 1.363)], f=t); line([(166, 1.160), (120, 1.150), (100, 1.176)], f=t, w=.0028)
    L = lambda b, q, base: (lambda P: base.hit(P, flesh.ARM if b in ('UA', 'FA') else flesh.LEG, .16)); fr = lambda B, d, R: hs.Frame(B.a, B.b, d, R)
    line([(.090, .066), (.082, .180), (.058, .258)], f=L('FA', 0, fr(FA, (1, 0, .1), .045)), wt={'foreL': 1}); line([(.088, .108), (.096, .200), (.066, .310)], f=L('TH', 0, fr(TH, (.55, 0, 1), .08)), wt={'legL': 1}); line([(.066, .070), (.072, .165), (.051, .312)], f=L('SN', 0, fr(SN, (.05, 0, 1), .05)), wt={'shinL': 1})
HIPTOP = 9.                                                    # upper edge of the hip plates at most here (hero_kit: 1.005, a belt goes above them)
HEADCUT = ((-.050, .052, .10), (-.066, -.108, .08), .0082)      # the cut in the helmet: from, to, half its width
def scars(F):                                                  # scratches across plates, and two places that were mended with a riveted patch
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    b = np.cumsum([0]+[len(q[0]) for q in F.buf]); T_ = BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf]).tolist(), np.concatenate([q[1]+k for q, k in zip(F.buf, b)]).tolist()); W_ = np.concatenate([q[4] for q in F.buf]); P_ = cKDTree(np.concatenate([q[0] for q in F.buf]))
    def drop(p, d): h = T_.ray_cast(Vector(p-d*.25), Vector(d)); return (V(*h[0]), V(*h[1])) if h[0] else None
    rng = np.random.default_rng(5)
    def tear(a, b_, d, w, n, m, up, off=0.):                   # a flat strip with a ragged edge, half as wide as w says on each side
        q = [drop(V(*a)*(1-k)+V(*b_)*k, unit(V(*d))) for k in np.linspace(0, 1, n)]; q = [x for x in q if x]; P, N = np.array([x[0] for x in q]), np.array([x[1] for x in q]); N *= np.where((N@unit(V(*d))) > 0, -1, 1)[:, None]; k = len(P); T = unit(np.gradient(P, axis=0)); S_ = unit(np.cross(N, T)); u = np.linspace(-1, 1, k); e = lambda: w*(1.04-np.abs(u)**3)*rng.uniform(.62, 1.15, k)
        v = np.concatenate([P+N*up+S_*(off*w-e())[:, None], P+N*up+S_*(off*w+e())[:, None]]); o = np.arange(k-1); t = np.concatenate([np.stack([o, o+1, o+k+1], 1), np.stack([o, o+k+1, o+k], 1)]); n_ = np.concatenate([N, N]); F.put(v, orient(v, t, n_), n_, m, lambda x: W_[P_.query(x)[1]], False, True, 'scar')
    front = (0, 0, -1)
    def gash(a, b_, d, w, n=14): tear(a, b_, d, w, n, KNIT, .0016); tear(V(*a)*.94+V(*b_)*.06, V(*a)*.08+V(*b_)*.92, d, w*.50, n, SCAR, .0026, .35)      # a deep cut: dark, with bright torn metal along one lip
    gash((.150, 1.500, 0), (.020, 1.285, 0), front, .0100); gash((.104, 1.462, 0), (.044, 1.360, 0), front, .0050, 8)      # 1: across the left half of the chest
    gash(HP(HEADCUT[0]), HP(HEADCUT[1]), -unit(V(-.55, .15, 1)), HEADCUT[2], 14)                   # 2: over brow and face plate, right side
    # 3: a plate of other metal bolted over a hole, right thigh in front; and one on the left upper arm
    for B, d, R_, q, g, base, w, side in ((TH, (.55, 0, 1), .08, [(-.018, .176), (.050, .158), (.056, .250), (.034, .280), (-.018, .262)], .0155, None, {'legL': 1}, 1), (UA, (1, 0, .35), .06, [(-.036, .066), (.044, .062), (.046, .116), (-.030, .112)], .0150, FORMP, {'armL': 1}, 0)):
        i = len(F.buf); f = limb(B, d, R_, q, g, base); plate(F, 'patch', f, w, PATCH, .0024, True, SCAR); o = np.array(q).mean(0); P = f.outline[1](o+(np.array(q)-o)*.80); N = normals(f.outline[3], P, .003); [F.put(*sf.turned(a+n_*g, n_, [(.0030, .0026), (.0050, .0004)], 6), SCAR, w, True, name='rivet') for a, n_ in list(zip(P, N))[::2 if len(P) > 7 else 1]]
        F.buf[i:] = F.buf[i+side::2]

# ---------------------------------------------------------------- head: low wedge, closed; all in the space of the head (eye line 0)
def helmet(F):
    """One low wedge: a single line falls from the crown to the edge of the brow. Five blades grow out of the brow, lie on the skull and end behind the head, the middle one longest. Below the brow a dark gap with one broken slit, then two closed plates that meet in a sharp edge."""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    w = 'head'; h = lambda n, P, m, **k: hard(F, n, P, w, m, head=True, mirror=False, **k); i0 = len(F.buf)
    h('skull', [(.030, .113, .016), (.032, .112, -.045), (.040, .092, -.096), (.048, .074, .058), (.074, .070, -.010), (.088, .030, -.030), (.084, .028, .044), (.074, .040, -.092), (.052, .030, -.122), (.050, -.035, -.120), (.040, -.092, -.106), (.084, -.030, -.030), (.066, -.050, -.102), (.072, -.092, -.024), (.058, -.098, -.082), (.080, -.018, .040)], UNDER, sym=True, bevel=0)
    h('brow', [(.012, -.0085, .1360), (.054, .0000, .1070), (.086, .010, .052), (.088, .018, .026), (.012, .0160, .1390), (.056, .0245, .1100), (.0895, .030, .054), (.0905, .036, .026), (.016, .096, .054), (.050, .090, .034), (.078, .066, .016), (.012, .0, .112), (.058, .009, .080), (.086, .021, .010)], PLATE, sym=True, bevel=.0030)
    b = np.cumsum([0]+[len(q[0]) for q in F.buf[i0:]]); T_ = BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf[i0:]]).tolist(), np.concatenate([q[1]+k for q, k in zip(F.buf[i0:], b)]).tolist())
    h('gap', [(.010, .008, .120), (.058, .014, .089), (.086, .022, .024), (.010, -.036, .120), (.058, -.034, .089), (.086, -.032, .024), (.02, .0, .06)], KNIT, e=KNIT, sym=True, bevel=0)
    for s in (1, -1):
        M = V(s, 1, 1); p_ = lambda n, q, m=PLATE, b=.0026: hard(F, n, np.array(q)*M, w, m, head=True, mirror=False, bevel=b)
        p_('face', [(.0011, -.027, .1400), (.0011, -.070, .1440), (.0011, -.132, .118), (.050, -.023, .096), (.084, -.014, .034), (.088, -.030, .010), (.050, -.128, .084), (.074, -.104, .024), (.078, -.080, .004), (.0011, -.10, .07)])
        p_('facestep', [(.013, -.032, .1385), (.034, -.028, .1230), (.013, -.080, .1395), (.030, -.119, .1175), (.044, -.112, .1040), (.010, -.050, .1300), (.030, -.050, .1100), (.030, -.100, .1000)], UNDER, .0018)      # a second step along the edge
        p_('side', [(.0955, .000, .024), (.0965, .012, -.036), (.086, -.022, -.090), (.084, -.056, -.082), (.090, -.082, -.030), (.0945, -.056, .004), (.080, .000, .020), (.076, -.020, -.080), (.076, -.070, -.030)], PLATE, .0030); p_('side2', [(.0990, -.010, .004), (.0995, -.002, -.032), (.0930, -.022, -.066), (.0910, -.040, -.060), (.0950, -.044, -.024), (.088, -.012, .0), (.082, -.026, -.06), (.086, -.03, -.03)], UNDER, .0016)
        for i in range(3): c = V(.0580+.0065*i, -.086-.003*i, .0905-.0125*i); d = unit(V(.05, 1, .10)); n = unit(V(.88, -.14, .46)); q = np.array([c-d*.010, c+d*.010])*M; F.ribbon(HP(q+n*M*.0040), np.tile(n*M, (2, 1)), np.full(2, .0034), .0004, KNIT, w, taper=False, name='slot')      # breathing slots, low at the sides
    xz = np.array([(-.086, .024), (-.058, .089), (-.010, .120), (.010, .120), (.058, .089), (.086, .024)])      # the slit: one line, broken twice, not even
    for a, b_ in ((-.0760, -.0270), (-.0205, .0330), (.0415, .0560), (.0605, .0760)):
        x = np.linspace(a, b_, 7); P = HP(np.stack([x, -.0155+.0085*np.abs(x)/.07, np.interp(x, xz[:, 0], xz[:, 1])], 1)); N = np.tile(unit(V(np.sign(a+b_)*.55*(abs(a+b_) > .03), 0, 1)), (7, 1)); F.ribbon(P+N*.0012, N, np.full(7, .0064), .0012, CORE, w, taper=False, name='slit')
    O = V(0, .012, -.015)                                      # the crest: from the brow over the skull and down to the neck, the middle blade longest; the outer pair starts at the corner of the brow and draws the line of the side
    for G_, wd, lift in ((((.072, .026, .092), (.090, .052, .040), (.094, .054, -.018), (.086, .026, -.074), (.062, -.030, -.112), (.050, -.066, -.116)), .044, .0012), (((.034, .052, .100), (.046, .092, .045), (.052, .108, -.012), (.049, .092, -.070), (.036, .040, -.112), (.026, -.062, -.120)), .043, .0030), (((0, .062, .104), (0, .110, .045), (0, .122, -.015), (0, .100, -.080), (0, .040, -.120), (0, -.070, -.120)), .044, .0050)):
        for s in ((1, -1) if G_[0][0] else (1,)):
            n = 8; D = unit(np.array(spline(np.array(G_)*V(s, 1, 1), 8, False))-O); D = D[np.round(np.linspace(0, len(D)-1, n)).astype(int)]; Q = np.array([V(*T_.ray_cast(Vector(HP(O)+d*.35), Vector(-d))[0]) for d in D]); r = ((Q-HP(O))*D).sum(1)
            for _ in range(3): r[1:-1] = np.maximum(r[1:-1], (r[1:-1]*2+r[:-2]+r[2:])/4)
            k = np.linspace(0, 1, n); r = r+lift*np.interp(k, [0, .25, 1], [0, 1, 1])*HS; Q = HP(O)+D*r[:, None]; plank(F, 'crest', Q, normals_of(Q, D), np.interp(k, [0, .30, .62, 1], [wd*.60, wd, wd, wd*.66])*HS, np.interp(k, [0, .2, 1], [.0020, .0070, .0070]), w, slant=(-.006*s if G_[0][0] else 0, .010*(s if G_[0][0] else 1)), b=.0022, mirror=False)
def normals_of(Q, D): T_ = unit(np.gradient(Q, axis=0)); return unit(D-T_*(T_*D).sum(1)[:, None])
def collar(F):                                                 # a low harness of three plates with room between them: the head can turn. Open in front, 52 degrees to each side
    O = V(0, 0, -.022)
    for a0, a1, lo, hi, sl, both_ in ((52, 126, (1.545, 1.556, 1.560), (1.604, 1.632, 1.646), (.020, -.006), True), (137, 223, (1.560, 1.550, 1.560), (1.650, 1.666, 1.650), (0, 0), False)):
        k = np.linspace(0, 1, 6); a = np.radians(a0+(a1-a0)*k); l, h_ = np.interp(k, [0, .5, 1], lo), np.interp(k, [0, .5, 1], hi); r = .1165+.012*np.abs(np.sin(a))+.012*np.clip(-np.cos(a), 0, 1); d = np.stack([np.sin(a), 0*a, np.cos(a)], 1); plank(F, 'collar', O+d*r[:, None]+V(0, 1, 0)*((l+h_)/2)[:, None], d+V(0, .20, 0)-V(0, .30, 0)*np.clip(-np.cos(a), 0, 1)[:, None], h_-l, .0090, F.body_w, PLATE, slant=sl, b=.0032, mirror=both_, facet=True)
        r = r+.0085; plank(F, 'collarstep', (O+d*r[:, None]+V(0, 1, 0)*(l*.72+h_*.28)[:, None])[(0 if both_ else 0):], d+V(0, .20, 0)-V(0, .30, 0)*np.clip(-np.cos(a), 0, 1)[:, None], (h_-l)*.42, .0060, F.body_w, UNDER, slant=(sl[0]*.4, sl[1]*.4), b=.0022, mirror=both_, facet=True)

# ---------------------------------------------------------------- wings
SPREAD = [(36, 2.20), (24, 2.20), (12, 2.20), (0, 2.20), (-12, 2.20), (-24, 2.20)]      # angle and length open, from the top: a fan of straight slats, all the same, all the same distance apart
NUMBER = None                                                  # colour of the call number on the lids of the pack; None: no number, and a dark handle
def shut(i): y = 1.510-.022*i; return V(.066, y, -.151+.08*(1.510-y)-.0068*(5-i)-(.0060 if i == 0 else 0)), unit(V(0, -1, .08)), unit(V(0, -.08, -1)), .300-.024*i      # place of the root, direction, where its back looks, length. Shut they are one flat pack: 1 is the lid, the others lie straight under it
def spread(i): a = np.radians(SPREAD[i][0]); return shut(i)[0], unit(V(np.cos(a), np.sin(a), -.13)), V(0, 0, -1)
def turn(i):                                                   # from shut to open: one turn about one axis through the root of the blade. Left side; right side: axis (x, -y, -z), same angle
    p, d, u, _ = shut(i); q, e, g = spread(i); M = frame(e, g)@frame(d, u).T; a = np.arccos(np.clip((np.trace(M)-1)/2, -1, 1)); x = V(M[2, 1]-M[1, 2], M[0, 2]-M[2, 0], M[1, 0]-M[0, 1]); return unit(x), float(a)
def moves(): return {f'blade{s_}{i+1}': dict(axis=[round(float(c), 5) for c in turn(i)[0]*(V(1, 1, 1) if s_ == 'L' else V(1, -1, -1))], open=round(turn(i)[1], 5), slide=0) for s_ in 'LR' for i in range(6)}
def frame(d, u): u = unit(u-d*(d@u)); return np.stack([np.cross(d, u), u, d], 1)
def light(F, p, d, L_, b, w0=.046, w1=.060, n=4):              # one slat of light: narrow, the same width all along, panes with thin gaps between them, brighter at the root, dying away to the square end, bright lines along both edges and a fine one inside
    x = unit(np.cross(d, V(0, 0, 1))); w = lambda u: np.interp(u/L_, [0, .20, 1], [w0, w1, w1])/2; e = np.array([0, .16, .38, .66, 1.])*L_; g = .012
    def quad(q, m, z):
        q = np.array(q)+V(0, 0, z); f = np.sign(np.cross(q[1]-q[0], q[2]-q[0])[2])
        for o in (1, -1): F.put(q+V(0, 0, o*(.0012-z*.5)), np.array([(0, 1, 2), (0, 2, 3)] if f == o else [(0, 2, 1), (0, 3, 2)]), np.tile(V(0, 0, o), (4, 1)), m, b, True, False, 'blade')
    at = lambda u, y: p+d*(u+.72*(1-u/L_)*y*w(np.clip(u, 0, L_)))+x*y*w(np.clip(u, 0, L_))
    for i, m in enumerate((HOT, BLADE, BLADE, DIM)):
        a, c = e[i]+(g if i else 0), e[i+1]; quad([at(a, -.86), at(c, -.86), at(c, .86), at(a, .86)], m, 0)
        for y0, y1 in ((-1, -.90), (.90, 1)) if i < 3 else ((.90, 1),): quad([at(a, y0), at(c, y0), at(c, y1), at(a, y1)], CORE, 0)
        quad([at(a+.02, .20), at(c-.02, .20), at(c-.02, .20+.045), at(a+.02, .20+.045)], CORE if i == 0 else HOT, -.0015)
DIGIT = None                                                   # None: 41 between the straps of the pack; or (height, half a stroke, half a figure, how far off the lid, how far the 1 moves to the 4): over the straps, as large as the lids
def digit(F, c, r, up, n, h, lines, w, s=.0092, half=.0410):                        # one figure of the call number out of straight strokes, h high, around c: r points to the right for somebody who reads it
    a, b = half-s, h*.5-s; g = s*1.22; l = -h*.13 if DIGIT else 0.; box = dict(t=(-a-s, a+s, b-s, b+s), m=(-a+g, a-g, l-s, l+s), b=(-a-s, a+s, -b-s, -b+s), tr=(a-s, a+s, g, b+s), br=(a-s, a+s, -b-s, -g), tl=(-a-s, -a+s, l-s, b+s), bl=(-a-s, -a+s, -b+g, -g), r=(a-s, a+s, -b-s, b+s), c=(-s, s, -b-s, b+s))
    for k in lines: x0, x1, y0, y1 = box[k]; v = np.array([c+r*x+up*y for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]); t = np.array([(0, 1, 2), (0, 2, 3)]); N = np.tile(n, (4, 1)); F.put(v, orient(v, t, N), N, NUMBER, w, False, False, 'mark')
def wings(F, open_):
    """Six blades a side, one bone each. Shut they are a flat rescue pack: a lid on each side of the spine with two straps across it, five shorter blades straight under it, a handle to grab him by between the shoulders. Open the metal stands out hard and light shoots out of it, straight to the end."""
    for i, (deg, Ln) in enumerate(SPREAD):
        p, d, u, L_ = shut(i); q, e, g = spread(i); M = frame(e, g)@frame(d, u).T; w_ = f'bladeL{i+1}'; n0 = len(F.buf)
        if i: k = np.array([0, .12, .85, 1]); plank(F, 'wing', p+np.outer(k*L_, d), u, [.050, .078, .078, .066], .0056, w_, UNDER, slant=(0, 0), b=.0014, mirror=False)
        else:
            k = np.array([0, .09, .91, 1]); plank(F, 'wing', p+np.outer(k*L_, d), u, [.082, .102, .102, .086], .0150, w_, PLATE, slant=(0, 0), b=.0040, mirror=False)
            for x in (-.0470, .0470): plank(F, 'wing', p+np.outer(np.array([.04, .96])*L_, d)-u*.0190+V(x, 0, 0), V(np.sign(x), 0, 0), .0360, .0040, w_, UNDER, slant=(0, 0), b=.0010, mirror=False)      # the sides of the lid
            for y, h in ((.26, .0170), (.74, .0170)): c = p+d*L_*y+u*.0146; plank(F, 'wing', np.array([c+V(x, 0, 0) for x in (-.0500, .0500)]), u, h, .0036, w_, UNDER, slant=(0, 0), b=.0010, mirror=False); c = c+u*.0030+V(.012, 0, 0); plank(F, 'wing', np.array([c+V(x, 0, 0) for x in (-.0110, .0110)]), u, .0225, .0044, w_, PATCH, slant=(0, 0), b=.0012, mirror=False)
        for b in F.buf[n0:]:
            if open_: b[0][:] = (b[0]-p)@M.T+q; b[2][:] = b[2]@M.T
        for b in list(F.buf[n0:]): W_ = np.zeros_like(b[4]); W_[:, F.swap] = b[4]; m = V(-1, 1, 1); F.buf.append((b[0]*m, b[1][:, ::-1], b[2]*m, b[3], W_, b[5], b[6]))
        if open_: light(F, q+M@u*.004+e*(L_-.09), e, Ln/np.sqrt(1-.13**2)-L_, w_)
    H = np.array([(-.0520, 1.500, -.150), (-.0500, 1.530, -.178), (-.0400, 1.546, -.188), (.0400, 1.546, -.188), (.0500, 1.530, -.178), (.0520, 1.500, -.150)]); plank(F, 'wing', H, np.array([(-.5, .1, -1), (-.4, .4, -1), (0, .7, -1), (0, .7, -1), (.4, .4, -1), (.5, .1, -1)]), .0150, .0110, 'chest', KNIT if NUMBER is None else SCAR, e=EDGE if NUMBER is None else SCAR, slant=(0, 0), b=.0028, mirror=False)
    if NUMBER is not None and not open_:
        p, d, u, L_ = shut(0)
        for x, w_, k in ((1, 'bladeL1', ('tl', 'm', 'r')), (-1, 'bladeR1', ('c',))): h, s, half, off, near = DIGIT or (.118, .0092, .0410, .0162, 0.); digit(F, (p+d*L_*.50+u*off)*V(x, 1, 1)+V(near if x < 0 else 0, 0, 0), V(-1, 0, 0), -d, u, h, k, w_, s, half)      # 41, one figure on each lid, as large as the room between the straps
    hard(F, 'mount', [(.036, 1.520, -.112), (.120, 1.510, -.108), (.128, 1.360, -.110), (.038, 1.345, -.115), (.042, 1.512, -.146), (.106, 1.490, -.144), (.104, 1.380, -.134), (.044, 1.374, -.134)], 'chest', UNDER, bevel=0)

# ---------------------------------------------------------------- hands and feet
def hands(F):                                                  # hard knuckles, a plate on every finger, two blades on the back of the hand
    X_, Y_, Z_ = flesh.HX if hasattr(flesh, 'HX') else flesh.HM[:, 0], flesh.HY, flesh.HM[:, 2]; hand = lambda p: flesh.HAND(p)-.0035
    for (P, r) in bones.FINGERS:
        K_ = np.array([bones.h_(np.asarray(q)*flesh.HAND_SIZE) for q in P]); f = unit(K_[1]-K_[0])
        for c, l, wd, g in ((K_[0]-f*.002, .0135, .0088, 'knuckle'), (K_[0]*.40+K_[1]*.60, .0105, .0074, 'fingerplate')):
            o = march(hand, [c], [Y_], -.0020, .05)[0]; up = unit(Y_-f*(Y_@f)); x = np.cross(f, up); hard(F, g, [o+f*a+x*b+up*h for a, b, h in [(u*l, v*wd, 0) for u in (1, -1) for v in (1, -1)]+[(u*l*.62, v*wd*.62, .0078) for u in (1, -1) for v in (1, -1)]], F.body_w, PLATE, bevel=0)
    for a, l0, l1, wd in ((.017, .010, .072, .026), (-.013, .014, .066, .024)): u = np.linspace(l0, l1, 4); c = W+X_*a+np.outer(u, Z_)-Y_*.004; plank(F, 'handplate', march(hand, c, np.tile(Y_, (4, 1)), .0005, .06), np.tile(Y_, (4, 1)), wd, .0050, F.body_w, slant=(0, .006), b=.0014, under=False)
def cuffs(F):                                                  # wrist and ankle: a ring of three short plates each, so that glove and boot join the armour
    for a0, a1 in ((-60, 45), (60, 165), (180, 285)):
        k = np.linspace(0, 1, 4); a = np.radians(a0+(a1-a0)*k); B = FR['FA']; o = W-B.z*.026; d = np.outer(np.cos(a), B.x)+np.outer(np.sin(a), B.y); plank(F, 'cuff', march(FORMP, np.tile(o, (4, 1)), d, .0030, .07), d, .034, .0050, {'foreL': 1}, UNDER, slant=(.004, -.004), b=.0016, under=False)
    for a0, a1, y, wd in ((-52, 52, .150, .040), (70, 170, .152, .034), (190, 290, .152, .034)):
        k = np.linspace(0, 1, 5); a = np.radians(a0+(a1-a0)*k); d = np.stack([np.sin(a), 0*a, np.cos(a)], 1); plank(F, 'ankle', march(lambda p: np.minimum(BOOT(p)-.0050, BODY(p)-.0075), np.tile(V(A[0], y, A[2]-.008), (5, 1)), d, .0008, .10), d, wd, .0060, {'shinL': 1}, PLATE if a0 < 0 else UNDER, slant=(.005, -.005), b=.0020, under=False)
def feet(F):                                                   # three blades over the instep, one round the heel, blocks of tread round the edge of the sole
    B_ = lambda p: BOOT(p)-.0050
    for i, (z0, y0, wd, sp) in enumerate(((.150, .018, .044, .038), (.118, .030, .040, .036), (.088, .045, .040, .034), (.056, .064, .042, .032))):
        k = np.linspace(-1, 1, 5); D = np.stack([k*1.05, np.ones(5), np.full(5, .55)], 1); c = np.stack([np.interp(z0, [-.03, .02, .14], [.130, .1335, .146])+k*.012, np.full(5, y0-.02), np.full(5, z0-.01)], 1); plank(F, 'instep', march(B_, c, D, .0015+.0022*i, .10), D, wd, .0060, F.body_w, PLATE if i % 2 == 0 else UNDER, slant=(.005, -.005), b=.0018, under=False)
    for sx, a0, a1 in ((1, 62, 118), (-1, -62, -112)):
        g = np.radians(np.linspace(a0, a1, 5)); D = np.stack([np.sin(g), np.full(5, .12), np.cos(g)], 1); c = np.stack([np.full(5, .131), np.linspace(.052, .066, 5), np.interp(np.arange(5), [0, 4], [.040, -.030])], 1); plank(F, 'bootside', march(B_, c, D, .0008, .10), D, np.linspace(.026, .044, 5), .0055, F.body_w, UNDER, slant=(.006, .004), b=.0016, under=False)
    g = np.radians(np.linspace(-58, 58, 7)); D = np.stack([np.sin(g), np.zeros(7), -np.cos(g)], 1); plank(F, 'heel', march(B_, np.tile(V(.130, .062, -.030), (7, 1)), D, .0010, .10), D, .044, .0060, F.body_w, b=.0018, under=False)
    from skimage import measure
    gx, gz = np.arange(.05, .26, .002), np.arange(-.17, .25, .002); X, Z = np.meshgrid(gx, gz, indexing='ij'); c = max(measure.find_contours(BOOT(np.stack([X, np.full(X.shape, .020), Z], -1)), .0030), key=len); q = np.stack([np.interp(c[:, 0], np.arange(len(gx)), gx), np.interp(c[:, 1], np.arange(len(gz)), gz)], 1); u = np.concatenate([[0], np.cumsum(length(np.diff(q, axis=0)))]); at = lambda s_: np.stack([np.interp(s_ % u[-1], u, q[:, i]) for i in (0, 1)], -1); n = 9; mid = q.mean(0)
    for i in range(n):
        a, b = at((i+.16)/n*u[-1]), at((i+.84)/n*u[-1]); m = unit(V(b[1]-a[1], a[0]-b[0])); m = m*np.sign(m@((a+b)/2-mid)); hard(F, 'lug', [(p[0]+m[0]*o, y, p[1]+m[1]*o) for p in (a, b) for o, y in ((.001, .0005), (.0085, .0005), (.0100, .0125), (.001, .0190))], F.body_w, SOLE, SOLE, bevel=0)

TRIMBY = lambda q: True                                        # the parts under which cloth may be taken out (hero_kit: only those that are in the same file)
def trim(F):                                                   # cloth that lies well under plates is never seen: out with it. One ring of triangles stays at every edge
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    S_ = [q for q in F.buf if q[6] not in ('under', 'glove', 'boot', 'light', 'scar', 'sole', 'midsole', 'lug', 'wing', 'blade', 'pivot', 'mount', 'collar', 'collarstep', 'crest', 'skull', 'side') and not q[6].startswith('shoulder') and TRIMBY(q)]; b = np.cumsum([0]+[len(q[0]) for q in S_]); T_ = BVHTree.FromPolygons(np.concatenate([q[0] for q in S_]).tolist(), np.concatenate([q[1]+k for q, k in zip(S_, b)]).tolist()); cut_ = 0
    for i, q in enumerate(F.buf):
        if q[6] not in ('under', 'boot'): continue
        v, t, n = q[0], q[1], q[2]; hid = np.array([T_.ray_cast(Vector(a+c*.0008), Vector(c), .028)[0] is not None for a, c in zip(v, n)]); u, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.ravel(); H_ = np.ones(len(u), bool); np.logical_and.at(H_, inv, hid); x = X3(u); c = np.min([length(x-j)-r for j, r in ((E, .060), (K, .075), (SH, .100), (flesh.H, .090), (A, .06))], 0); H_ &= c > 0      # nothing goes where he bends
        for _ in range(1): o = np.ones(len(u), bool); o[inv[t[~H_[inv[t]].all(1)]].ravel()] = False; H_ &= o
        keep = ~H_[inv[t]].all(1); t = t[keep]; k = np.unique(t); m = np.full(len(v), -1); m[k] = np.arange(len(k)); cut_ += int((~keep).sum()); F.buf[i] = (v[k], m[t], n[k], q[3][k] if np.ndim(q[3]) else q[3], q[4][k], q[5], q[6])
    say('hidden cloth taken out:', cut_, 'triangles')
def share(F):                                                  # a chamfer borrows the points of the faces it joins and keeps one of its own per piece, the one that carries its colour: a third fewer points, and an edge that catches the light as if it were rounded
    n0 = n1 = 0
    for i, q in enumerate(F.buf):
        n0 += len(q[0])
        if q[6] in ('under', 'glove', 'boot', 'scar', 'light', 'slit', 'blade', 'slot', 'cowl', 'skin', 'recess') or not np.ndim(q[3]): n1 += len(q[0]); continue
        v, t, n, m, w = q[0], q[1].copy(), q[2].copy(), q[3], q[4]; col = m[t[:, 2]]; e = np.where(col == EDGE)[0]; u, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.ravel(); other = {}
        for a in np.where(m != EDGE)[0]: other.setdefault(inv[a], a)
        own = set()
        for k in e:
            a = t[k]; keep = next((j for j in range(3) if a[j] in own), None)
            if keep is None: keep = next((j for j in range(3) if inv[a[j]] not in other), 2)
            a = np.roll(a, 2-keep); own.add(a[2]); t[k] = [a[j] if a[j] in own or inv[a[j]] not in other else other[inv[a[j]]] for j in (0, 1)]+[a[2]]; [own.add(x) for x in t[k][:2] if m[x] == EDGE]
        for a in own:
            if inv[a] in other: n[a] = n[other[inv[a]]]
        k = np.unique(t); r = np.full(len(v), -1); r[k] = np.arange(len(k)); F.buf[i] = (v[k], r[t], n[k], m[k], w[k], q[5], q[6]); n1 += len(k)
    say('points', n0, '->', n1)
def bent(F):                                                   # poses.json: the shut pack follows the back when he bends, by the rule given to the game (blades.json)
    P = json.load(open(f'{OUT}/poses.json'))
    for k, m in P.items():
        X = np.array(m, float).reshape(-1, 4, 4).transpose(0, 2, 1); r = X[3][:3, :3].T@X[1][:3, :3]; a = np.clip(.40*np.arctan2(r[2, 1], r[1, 1]), -.35, .35); c, d = np.cos(a), np.sin(a)
        for b in F.bones[48:]: j = F.J[b]; M = np.eye(4); M[:3, :3] = np.array([[1, 0, 0], [0, c, -d], [0, d, c]]); M[:3, 3] = j-M[:3, :3]@j; X[F.B[b]] = X[3]@M
        P[k] = np.round(X.transpose(0, 2, 1).reshape(-1), 5).tolist()
    json.dump(P, open(f'{OUT}/poses.json', 'w'))
def cloth(F): under(F); say('under-suit'); sf.gloves(F, SUIT, UNDER, None, tris=460); sf.boots(F, SUIT, UNDER, UNDER, SOLE, UNDER, None, top=.170, tris=420, n=22, bars=False)
def build(open_=False, keep=False):
    """keep: the cloth of the last run; everything hard anew (seconds instead of minutes)."""
    import pickle
    F = sf.figure('halflight_night'+('_open' if open_ else '')+'_wip', PAL, [(f'blade{s}{i+1}', 'chest', shut(i)[0]*V(1 if s == 'L' else -1, 1, 1)) for s in 'LR' for i in range(6)]); F.swap = [F.B[n[:5]+'RL'['LR'.index(n[5])]+n[6:]] if n.startswith('blade') else F.swap[i] for i, n in enumerate(F.bones)]; c = f'{CACHE}/night_cloth.pkl'; dress(FORMP)      # suit_flesh.figure pairs left and right by the last letter only; the blades carry it in the middle
    if keep and os.path.exists(c): F.buf, F.extra = pickle.load(open(c, 'rb'))
    else: cloth(F); pickle.dump((F.buf, F.extra), open(c, 'wb'))
    armour(F); say('armour'); seams(F); hands(F); cuffs(F); feet(F); helmet(F); collar(F); wings(F, open_); scars(F); trim(F); say('head, hands, feet, wings, scars'); return F
BOOT = sf.BOOT; WHOLE = ('under', 'glove', 'boot', 'scar', 'light', 'slit', 'slot', 'blade', 'wing')      # parts from which `unseen` takes nothing
if __name__ == '__main__':
    for i, o in enumerate((False, True) if 'both' in sys.argv else ('open' in sys.argv,)): F = build(o, i > 0 or 'keep' in sys.argv); sf.unseen(F, WHOLE); share(F); sf.save(F, far=2150, skip=('scar', 'rivet', 'slot'), finishes=[('Wip', {})], moves=moves()); os.environ.get('POSES') and (sf.poses(F, os.environ['POSES']), bent(F))
