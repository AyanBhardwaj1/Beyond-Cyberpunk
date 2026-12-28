"""The Catch rig: a thin near-black flight suit over the hero's form, light in its seams, a finned helmet, six folding kite ribs.
Every part is (name, sdf, box, step, material). Light lines and wing panels are strips and sheets."""
from hero_form import *
from figure import orient
SUIT, PLATE, GUN, GLOW, GLASS, SKIN, SOLE = range(7)
# An athletic cut: broader lats, fuller shoulder caps, a tighter waist. The joints stay where they are.
from scipy.interpolate import PchipInterpolator as _pch
_Y = [.96, 1.04, 1.12, 1.20, 1.29, 1.38, 1.47, 1.55]; _SX = _pch(_Y, [1, .975, .925, .955, 1.025, 1.050, 1.030, 1]); _SZ = _pch(_Y, [1, .985, .955, .970, 1.005, 1.015, 1.010, 1])
def cutfit(f):
    def g(p): y = np.clip(p[..., 1], .96, 1.55); return f(np.stack([p[..., 0]/_SX(y), p[..., 1], (p[..., 2]+.015)/_SZ(y)-.015], -1))*.95
    return g
_arm, _DC = ARM, UA.at(.17, .034, 0); ARM = lambda p: _arm(p)-.0095*np.exp(-((p-_DC)**2).sum(-1)/.064**2)
# The suit bridges the small hollows of the body: between the ribs, down the breastbone (so the light runs straight there) and at the waist. The slope from neck to shoulder is trimmed.
FILL = union(cone((.129, 1.318, .030), (.108, 1.140, .050), .0245, .0260), ellipsoid((.070, 1.105, -.004), (.062, .130, .074)), ellipsoid((.084, 1.200, .040), (.044, .115, .036)), cone((.099, 1.060, .060), (.113, .995, .053), .0215, .0215), k=.03); STERN = union(cone((0, 1.530, .030), (0, 1.440, .071), .018), cone((0, 1.440, .071), (0, 1.310, .072), .018), k=.01)
_bell = lambda p: (np.sqrt(p[..., 0]**2+(p[..., 2]+.026)**2)-np.interp(p[..., 1], [1.50, 1.54, 1.575, 1.605, 1.640, 1.70], [.8, .260, .135, .0850, .0660, .0600]))*.55
SLAB = lambda p: p@V(.34, .12, .93)-.2885                       # planes the breast muscles flat, as broad plates rather than balls
TRUNK_ = sm(both(cutfit(sm(TORSO, FILL, .026)), SLAB, .026), STERN, .020); TRUNK_ = both(sm(TRUNK_, ax(NECK()), .030), _bell, .012)
FORM = ax(sm(sm(TRUNK_, ARM, .024), sm(LEG, FOOT, .02), .030))
G = lambda g: grow(FORM, g)
BARE = lambda p: np.minimum(ax(TRUNK_)(p), LEG(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)))      # trunk and legs without the arms, which may hang close by
def round_(q):                                                 # 2D points round the trunk (TF) laid on its skin, past an arm that hangs in the way
    P = TF.hit(q, BARE, .235); d = TF.dir(np.asarray(q, float)[:, 0]); r = np.full(len(P), .022); free = FORM(P+d*r[:, None]) > 0
    for _ in range(60): r = np.maximum(r-np.maximum(FORM(P+d*r[:, None]), 1e-5)*.8, -.004)
    return P+d*np.where(free, r, 0)[:, None]
def ahead(q):                                                 # 2D points (x, height) laid on his front
    z = np.full(len(q), .30)
    for _ in range(90): z -= np.maximum(FORM(np.stack([q[:, 0], q[:, 1], z], 1)), 1e-6)*.8
    return np.stack([q[:, 0], q[:, 1], z], 1)
def on_front(d, p):                                           # of what lies inside an outline seen from the front, only the foremost skin: not the arm behind it
    d = np.array(d, float); k = np.where(d < 0)[0]
    if len(k): d[k] = np.maximum(d[k], ahead(np.stack([np.abs(p[k, 0]), p[k, 1]], 1))[:, 2]-.012-p[k, 2])
    return d
def front(pts, g, back=False, r=.0022, n=4):                   # raised panel: an outline seen from the front (|x|, y), laid on the body
    q = poly(spline(pts, n)); reg = lambda p: q(np.stack([np.abs(p[..., 0]), p[..., 1]], -1)); side = (lambda p: p[..., 2]+.012) if back else (lambda p: .0-p[..., 2]); f = both(both(G(g), reg, r), side, .004); f.reg = lambda p: np.maximum(reg(p), side(p)) if back else on_front(np.maximum(reg(p), side(p)), p); f.outline = None if back else (spline(pts, 8), ahead, g, FORM); return f
def limb(B, frontdir, R, pts, g, base=None, r=.0022, n=4):
    F = Frame(B.a, B.b, frontdir, R); q = poly(spline(pts, n)); base = base or (ARM if B in (UA, FA) else sm(LEG, FOOT, .02)); f = both(grow(base, g), lambda p: q(F.uv(p)), r); f.reg = lambda p: np.maximum(q(F.uv(p)), np.abs(base(p))-.02); f.outline = (spline(pts, 8), lambda q: F.hit(q, base, .16), g, base); return f
def bx(pts, m=.02, z=(-.24, .24)): P = np.array(pts); return ((-m-(P[:, 0].max() if P[:, 0].min() < -.01 else 0) if P[:, 0].min() < .001 else 0, P[:, 1].min()-m, z[0]), (P[:, 0].max()+m, P[:, 1].max()+m, z[1]))
def around(a, b, m=.09): a, b = np.minimum(a, b), np.maximum(a, b); return ((max(a[0]-m, .001), a[1]-m, a[2]-m), (b[0]+m, b[1]+m, b[2]+m))
TF = Frame((0, .9, -.015), (0, 1.5, -.015), (0, 0, 1), .11); tdeg = lambda q: [(np.radians(a)*.11, y-.9) for a, y in q]      # round the trunk: degrees from the front, height
FORK = tdeg([(0, 1.322), (10, 1.300), (26, 1.252), (44, 1.205), (62, 1.160), (84, 1.118)])
def off(P, d): P = np.array(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; return P+np.stack([-T[:, 1], T[:, 0]], 1)*d
def trunk(pts, g, r=.0022, n=4): q = poly(spline(pts, n)); near = lambda p: np.sqrt(p[..., 0]**2+p[..., 2]**2)-.235; skin = lambda p: np.maximum(q(TF.uv(p)), near(p)); reg = lambda p: np.maximum(skin(p), BARE(p)-.016); f = both(G(g), reg, r); f.reg = lambda p: np.maximum(skin(p), BARE(p)-.010); f.outline = (spline(pts, 8), round_, g, FORM); return f      # .reg: the skin under the plate
COLLAR = lambda p: p[..., 1]-(1.600-.22*(p[..., 2]+.02))
PARTS = [('suit', both(G(.0020), COLLAR, .003), ((-W[0]-.06, -.02, -.22), (W[0]+.06, 1.66, .22)), .0042, SUIT), ('gloves', grow(HAND, .0015), (W-V(.095, .155, .09), W+V(.095, .035, .12)), .0028, SUIT),
         ('collar', both(both(cone((0, 1.700, -.024), (0, 1.560, -.036), .0690, .0840), lambda p: COLLAR(p)-.022, .003), lambda p: -.018-COLLAR(p)-.10*np.abs(p[..., 0]), .003), ((-.12, 1.53, -.16), (.12, 1.68, .10)), .0030, PLATE)]
def add(name, pts, g=.0046, back=False, m=PLATE): PARTS.append((name, front(pts, g, back), bx(pts, z=(-.24, .03) if back else (-.03, .24)), .0032, m))
C2 = lambda *q: [r for p in q for r in ([p[:2]]*2 if len(p) > 2 else [p])]      # a third value marks a corner
add('chestU', C2((.0095, 1.528, 1), (.060, 1.538), (.118, 1.549, 1), (.173, 1.506, 1), (.178, 1.463, 1), (.120, 1.4525), (.060, 1.4560), (.0095, 1.468, 1)), .0050); add('chestL', C2((.0095, 1.4615, 1), (.060, 1.4495), (.120, 1.4460), (.178, 1.4565, 1), (.165, 1.424), (.151, 1.388, 1), (.112, 1.3560), (.062, 1.3440, 1), (.0095, 1.3600, 1)), .0050)
up, dn = off(FORK, .0085)[1:].tolist(), off(FORK, -.0085)[1:].tolist(); low = tdeg([(80, 1.076), (66, 1.030), (45, .990), (22, .955)]); flip = lambda q: [(-x, y) for x, y in q[::-1]]
PARTS.append(('ribs', trunk([(.0085, up[0][1]+.016)]+up+[up[-1]]+tdeg([(93, 1.140), (98, 1.20), (96, 1.29), (88, 1.365), (88, 1.365), (70, 1.352), (56, 1.337), (33, 1.327), (14, 1.332), (5.5, 1.346), (5.5, 1.346)]), .0046), ((0, 1.09, -.10), (.20, 1.39, .14)), .0032, PLATE))
def tone(name, q, z=(-.10, .14)): P = np.array([d[:2] for d in q]); PARTS.append((name, trunk([r for d in q for r in ([tdeg([d[:2]])[0]]*2 if len(d) > 2 else tdeg([d]))], .0050, .0016), ((0, P[:, 1].min()-.02, z[0]), (.20, P[:, 1].max()+.02, z[1])), .0028, PLATE))
tone('abs0', [(2.2, 1.2965, 1), (9.5, 1.2855), (24, 1.2430, 1), (2.2, 1.2415, 1)]); tone('abs1', [(2.2, 1.2350, 1), (26, 1.2350, 1), (31.5, 1.2220), (31.5, 1.1840, 1), (2.2, 1.1805, 1)]); tone('abs2', [(2.2, 1.1740, 1), (31.5, 1.1775, 1), (30.5, 1.1220, 1), (2.2, 1.1180, 1)])
tone('abs3', [(2.2, 1.1115, 1), (30.5, 1.1155, 1), (28, 1.040), (18, .985), (2.2, .948, 1)])
for i in range(3): y = lambda a, d, i=i: float(np.interp(a, [31, 44, 62, 84], [1.239, 1.205, 1.160, 1.118]))-.0125-.0365*i-d; a0 = 35.5; tone(f'side{i}', [(a0, y(a0, 0), 1), (44, y(44, 0)), (62, y(62, 0)), (82-3*i, y(82-3*i, 0), 1), (80-3*i, y(80-3*i, .029), 1), (62, y(62, .029)), (44, y(44, .029)), (a0, y(a0, .029), 1)])
BK = (-.24, .06)                                               # behind him the same language: plates that fall away from the spine like the fork falls from the breastbone
tone('scap', [(167, 1.522, 1), (150, 1.529), (129, 1.511, 1), (113, 1.463, 1), (118, 1.408), (140, 1.374, 1), (167, 1.396, 1)], BK); tone('lat', [(167, 1.386, 1), (141, 1.364), (119, 1.396, 1), (103, 1.382, 1), (100, 1.305), (112, 1.238, 1), (140, 1.264), (167, 1.292, 1)], BK)
tone('latlow', [(167, 1.282, 1), (140, 1.254), (112, 1.228, 1), (106, 1.166, 1), (136, 1.180), (167, 1.206, 1)], BK)
for i in range(3): tone(f'loin{i}', [(167, 1.196-.049*i, 1), (138, 1.170-.047*i), (108, 1.154-.046*i, 1), (108, 1.119-.045*i, 1), (138, 1.133-.047*i), (167, 1.157-.049*i, 1)], BK)
BELT = lambda p: np.interp(np.abs(np.degrees(np.arctan2(p[..., 0], p[..., 2]+.015))), [0, 12, 30, 60, 90, 130, 180], [.929, .937, .966, 1.000, 1.017, 1.015, 1.004])
belt = lambda p: np.maximum(np.abs(p[..., 1]-BELT(p))-.0105, np.sqrt(p[..., 0]**2+p[..., 2]**2)-.235); PARTS.append(('midbelt', both(G(.0078), belt, .0022), ((-.21, .90, -.20), (.21, 1.05, .16)), .0030, GUN)); PARTS[-1][1].reg = belt
tone('hip', [(37, .957, 1), (60, .982), (90, 1.000, 1), (121, 1.000, 1), (125, .952), (106, .902, 1), (80, .886, 1), (55, .912)], (-.20, .14)); tone('seat', [(171, .984, 1), (150, .996), (131, .998, 1), (131, .950), (140, .896, 1), (158, .872), (172, .900, 1)], BK)
CUP = [(0, .9085), (.026, .9190), (.040, .9110), (.024, .8940), (.007, .8960)]; PARTS.append(('midcup', front(C2(*[(*q, 1) for q in CUP+[(-x, y) for x, y in CUP[:0:-1]]]), .0050), ((-.10, .84, -.02), (.10, .96, .14)), .0028, PLATE)); PARTS[-1][1].reg = (lambda q: lambda p: np.maximum(q(p[..., :2]), -p[..., 2]))(poly(CUP+[(-x, y) for x, y in CUP[:0:-1]]))
for i in range(9): add(f'spine{i}', [(.0, 1.500-.056*i), (.018, 1.494-.056*i), (.018, 1.454-.056*i), (.0, 1.448-.056*i)], .0085, True, GUN)
def addl(name, B, d, R, pts, g, m=PLATE, base=None): PARTS.append((name, limb(B, d, R, pts, g, base), around(B.a, B.b, .12), .0034, m))
addl('shoulder', UA, (1, 0, .15), .06, [(-.074, .016), (-.048, -.026), (0, -.045), (.048, -.026), (.074, .016), (.056, .074), (0, .116), (-.056, .074)], .0052)
addl('upper', UA, (1, 0, .10), .05, [(-.046, .118), (0, .150), (.046, .118), (.050, .200), (.022, .246), (-.022, .246), (-.050, .200)], .0044)
addl('gaunt', FA, (1, 0, .1), .045, [(-.104, .070), (-.050, .040), (.050, .040), (.104, .070), (.098, .235), (.050, .246), (-.050, .246), (-.098, .235)], .0070); addl('ridge', FA, (1, 0, .1), .045, [(-.020, .030), (.020, .030), (.028, .120), (.010, .225), (-.010, .225), (-.028, .120)], .0125, GUN)
addl('thigh', TH, (.7, 0, 1), .08, [(-.050, .110), (.020, .072), (.085, .060), (.120, .110), (.122, .250), (.080, .365), (.014, .385), (-.030, .310), (-.052, .200)], .0050)
addl('thighout', TH, (.7, 0, 1), .08, C2((-.072, .118, 1), (-.098, .098, 1), (-.124, .118, 1), (-.130, .200), (-.121, .300, 1), (-.092, .345), (-.052, .366, 1), (-.056, .305), (-.074, .205)), .0050); addl('ham', TH, (-.10, 0, -1), .08, C2((-.054, .172, 1), (0, .150, 1), (.066, .182, 1), (.070, .262), (.045, .350, 1), (0, .322, 1), (-.044, .350, 1), (-.060, .262)), .0046)
addl('knee', SN, (.05, 0, 1), .05, [(-.034, -.040), (0, -.056), (.034, -.040), (.040, .010), (.020, .050), (0, .058), (-.020, .050), (-.040, .010)], .0100)
addl('shin', SN, (.05, 0, 1), .05, [(-.050, .070), (0, .078), (.050, .070), (.064, .170), (.048, .320), (.022, .372), (-.022, .372), (-.048, .320), (-.064, .170)], .0064); addl('shin2', SN, (.05, 0, 1), .05, [(-.012, .090), (.012, .090), (.017, .210), (0, .350), (-.017, .210)], .0110, GUN)
addl('calf', SN, (.05, 0, -1), .05, [(-.056, .074), (0, .058), (.056, .074), (.060, .180), (.030, .290), (0, .310), (-.030, .290), (-.060, .180)], .0050)
LG = lambda g: grow(sm(LEG, FOOT, .02), g); bt = lambda p: p[..., 1]-(.150+.10*(p[..., 2]+.03)); fb = around(A, T, .10); fb = ((.02, -.02, -.16), (fb[1][0], .27, .24))
PARTS += [('boot', both(both(LG(.0060), bt, .003), lambda p: .018-p[..., 1], .002), fb, .0036, PLATE), ('sole', both(LG(.0110), lambda p: p[..., 1]-.024, .003), fb, .0036, SOLE), ('toe', both(both(LG(.0095), lambda p: .150-p[..., 2]-.35*p[..., 1], .003), lambda p: .026-p[..., 1], .002), fb, .0034, GUN)]

# ---- small hardware: vents at the ribs and the back, screws at the corners of the plates
def vent(name, q, bars, z):                                    # a dark opening with three slats that lean with the plate
    d = lambda q: [r for a, y in q for r in [tdeg([(a, y)])[0]]*2]; lo, hi = min(y for _, y in q)-.01, max(y for _, y in q)+.01
    PARTS.append((name, trunk(d(q), .0060, .0010), ((.02, lo, z[0]), (.22, hi, z[1])), .0022, SOLE))
    for i in range(3): (a, y), (b, w) = bars; y, w = y-.0138*i, w-.0138*i; PARTS.append((f'{name}slat{i}', trunk(d([(a, y), (b, w), (b, w-.0066), (a, y-.0066)]), .0088, .0012), ((.02, lo, z[0]), (.22, hi, z[1])), .0018, GUN))
vent('ventrib', [(65, 1.2640), (86, 1.2260), (84.5, 1.1800), (66.5, 1.2130)], ((67.5, 1.2520), (83.5, 1.2225)), (-.12, .12)); vent('ventlat', [(119, 1.3200), (139, 1.3400), (139, 1.2960), (121, 1.2750)], ((121.5, 1.3135), (137, 1.3290)), (-.22, .02))
def studs():                                                   # where the screws sit: points on the skin and the way out
    F_ = lambda B, d, R: Frame(B.a, B.b, d, R); lg = sm(LEG, FOOT, .02); fr = np.array([(.110, 1.537), (.163, 1.474), (.163, 1.447), (.143, 1.393)]); tr = np.array(tdeg([(89, 1.348), (92, 1.152), (131, 1.502), (119, 1.458), (109, 1.370), (116, 1.250), (52, .962), (114, .988), (136, .985)]))
    out = [(ahead(fr), FORM), (round_(tr), FORM), (F_(UA, (1, 0, .15), .06).hit(np.array([(0, -.030), (0, .098)]), ARM, .16), ARM), (F_(FA, (1, 0, .1), .045).hit(np.array([(.066, .064), (-.066, .064), (.066, .226), (-.066, .226)]), ARM, .16), ARM), (F_(TH, (.7, 0, 1), .08).hit(np.array([(.074, .078), (.066, .350), (-.112, .118)]), lg, .16), lg)]
    return np.concatenate([P for P, _ in out]), np.concatenate([normals(f, P, .003) for P, f in out])
SP, SQ = studs(); PARTS += [(f'screw{i}', cone(p+n*.004, p+n*.0066, .0034), (p-.012, p+.012), .0010, GUN) for i, (p, n) in enumerate(zip(SP, SQ))]
# ---- boots: a plated heel and instep, an ankle joint and the slot of the heel jets. The split sole with its tread is built in hero_cast.py
BT = sm(LEG, FOOT, .02); HEEL, INST = Frame((A[0], 0, A[2]), (A[0], .2, A[2]), (0, 0, -1), .04), Frame((A[0], .020, A[2]), (T[0], .020, T[2]), (0, 1, 0), .04)
def foot_(name, F, pts, g, m, r=.0018, far=.12):
    q = poly(spline(pts, 4)); f = both(grow(BT, g), lambda p: q(F.uv(p)), r); f.outline = (spline(pts, 8), lambda q: F.hit(q, BT, far), g, BT); PARTS.append((name, f, around(A, T, .09), .0030, m))
dbl = lambda q: [r for a in q for r in (a, a)]
foot_('heel', HEEL, dbl([(-.070, .030), (-.074, .062), (-.034, .088), (0, .122), (.034, .088), (.074, .062), (.070, .030)]), .0100, GUN)
for i in range(4): a = .050+.0235*i; w = .046-.002*i; foot_(f'instep{i}', INST, dbl([(-w, a-.006), (0, a+.004), (w, a-.006), (w, a+.0135), (0, a+.0235), (-w, a+.0135)]), .0092, PLATE)
foot_('jet', HEEL, dbl([(-.0105, .040), (-.0105, .092), (0, .104), (.0105, .092), (.0105, .040)]), .0118, SOLE, .0010)
for i, s in enumerate((1, -1)): foot_(f'jetrail{i}', HEEL, dbl([(s*.0105, .036), (s*.0105, .093), (s*.0165, .086), (s*.0165, .036)]), .0142, GUN, .0010)
# ---- gloves: a guard over the back of the hand, two plates to a finger, an emitter in the palm
HM = np.stack([HB.f, HB.s, HB.z], 1); hw = lambda x, y, z: W+HM@V(x, y, z)
def hand_(name, a, b, front, R, pts, g, m=PLATE, r=.0010): F = Frame(a, b, front, R); q = poly(spline(pts, 4)); f = both(grow(HAND, g), lambda p: q(F.uv(p)), r); f.outline = (spline(pts, 8), lambda q: F.hit(q, HAND, .045), g, HAND); PARTS.append((name, f, (np.minimum(a, b)-.045, np.maximum(a, b)+.045), .0016, m))
hand_('handguard', hw(.002, -.004, 0), hw(.002, -.004, .1), HB.s, .03, dbl([(-.030, .026), (0, .018), (.030, .026), (.036, .062), (.018, .076), (0, .071), (-.018, .076), (-.036, .062)]), .0052, GUN)
for i, (fx, ln) in enumerate(((.030, .92), (.010, 1), (-.010, .95), (-.028, .80))):
    a, b, c = hw(fx, .008, .086), hw(fx*1.02, .004, .086+.034*ln), hw(fx*.98, -.022*ln, .086+.036*ln); L_ = .034*ln; hand_(f'finger{i}a', a, b, HB.s, .0105, dbl([(-.0085, -.004), (0, -.008), (.0085, -.004), (.0085, L_-.007), (-.0085, L_-.007)]), .0054); L_ = .026*ln; hand_(f'finger{i}b', b, c, HB.z, .0100, dbl([(-.0080, .001), (.0080, .001), (.0070, L_-.006), (-.0070, L_-.006)]), .0050)
PALM = (hw(.002, -.050, .050), HB.s)                           # the emitter looks out of the palm: a point in front of it and the way in

# ---- helmet, in head space
def helmet():
    base = union(ellipsoid((0, .032, -.012), (.0860, .0985, .1110)), ellipsoid((0, -.052, .0240), (.0665, .0730, .0780)), ellipsoid((0, -.052, -.040), (.0680, .0830, .0640)), k=.040); base = both(base, lambda p: -.118-.16*p[..., 2]-p[..., 1], .004); X = ax; P = {}
    fin = lambda g=0: X(lambda p: _blade(p, g)); shell = union(base, fin(), k=.009)
    vis = poly(spline([(0, .044), (.026, .038), (.060, .046), (.072, .030), (.066, -.004), (.040, -.030), (.024, -.066), (0, -.074)], 5)); V_ = lambda p: vis(np.stack([np.abs(p[..., 0]), p[..., 1]], -1)); fr = lambda p: .015-p[..., 2]
    P['shell'] = (cut(shell, both(V_, fr, .001), .0022), PLATE); P['bare'] = (cut(base, both(V_, fr, .001), .0022), PLATE); P['visor'] = (both(both(grow(base, -.0018), lambda p: V_(p)-.004, .001), fr, .001), GLASS)
    cheek = poly(spline([(.030, -.074), (.047, -.034), (.071, -.006), (.082, -.010), (.076, -.050), (.050, -.096), (.030, -.104)], 4)); P['cheek'] = (both(both(grow(base, .0040), lambda p: cheek(np.stack([np.abs(p[..., 0]), p[..., 1]], -1)), .002), lambda p: -.004-p[..., 2], .002), GUN); return P, base
FIN0, FIN1 = -.012, .242                                       # heights where a fin starts (buried) and ends (a point), in head space
def fin_at(t):                                                 # centre line and half sizes at t = 0..1: broad at the temple, swept back and a little outward, straight to a sharp tip
    t = np.asarray(t, float); u = np.clip((t-.10)/.90, 0, 1); return np.stack([.0560+.034*t+.052*t*t, FIN0+(FIN1-FIN0)*t, .002-.232*t**1.12], -1), .0370*(1-u)**.92, .0680*(1-u)**.82
def _blade(p, g):                                              # the same fin as a distance field: a four-sided spike
    t = np.clip((p[..., 1]-FIN0)/(FIN1-FIN0), 0, 1); c, w, d = fin_at(t); q = np.abs(p-c); return np.maximum(np.maximum((q[..., 0]+q[..., 2]*.54-w)*.76, p[..., 1]-FIN1), FIN0-p[..., 1])-g
def rails(K):                                                 # flat faces between edge lines that run around a form, every edge true
    n = len(K[0]); O = sum(K)/len(K); v, T, N = [], [], []; i = np.arange(n-1)
    for k in range(len(K)):
        P, Q = K[k], K[(k+1) % len(K)]; m = np.cross(np.gradient((P+Q)/2, axis=0), Q-P); m *= np.where((m*((P+Q)/2-O)).sum(1) < 0, -1, 1)[:, None]; l = length(m); g = np.where(l > 1e-9)[0]; m = m[g[np.abs(np.arange(n)[:, None]-g).argmin(1)]]; m /= length(m)[:, None]; b = 2*n*k
        v.append(np.concatenate([P, Q])); N.append(np.concatenate([m, m])); T += [np.stack([i, i+1, i+n+1], 1)+b, np.stack([i, i+n+1, i+n], 1)+b]
    v, T, N = np.concatenate(v), np.concatenate(T), np.concatenate(N); return v, orient(v, T, N), N
loft = lambda C, A, B: rails([C+A, C+B, C-A, C-B])             # a crisp four-sided spike: centres and two half axes per ring
def fin_mesh(side=1):                                          # from the tip down to the temple, then on as a long blade that lies on the helmet and points at the jaw
    t = np.array([.16, .21, .26, .32, .40, .55, .75, .92, 1.]); c, w, d = fin_at(t); u = np.array([1, .86, .70, .52, .34, .17]); t = np.concatenate([0*u, t])
    c = np.concatenate([np.stack([c[0, 0]+0*u, c[0, 1]-.0866*u, c[0, 2]+.030*u], 1), c]); lift = np.concatenate([.0125*(1-u)+.0004, np.full(9, .0125)]); w = np.concatenate([0*u, w]); d = np.concatenate([d[0]*(1-u)+.0008, d]); y = c[:, 1]
    def on(z):                                                 # how far out the side of the helmet is at this height and depth
        x = np.full(len(c), .12)
        for _ in range(80): x = np.maximum(x-HBASE(np.stack([x, y, z], 1))*.8, 0)
        return np.where(HBASE(np.stack([x, y, z], 1)) < .002, x, 0)
    edge = lambda z: np.stack([np.maximum(c[:, 0]*(t > 0), on(z)+.0004), y, z], 1); A, B = edge(c[:, 2]+d), edge(c[:, 2]-d); m = c[:, 2]; R = np.stack([np.maximum((on(m)+lift)*(t < .3), c[:, 0]+w), y, m], 1); R[-1] = A[-1] = B[-1] = c[-1]
    I = np.stack([np.minimum(c[:, 0]-w, np.minimum(A[:, 0], B[:, 0])-.004), y, m], 1); I[-1] = c[-1]; v, T, N = rails([A, R, B, I]); v, N = v*V(side, 1, 1), N*V(side, 1, 1); return v, orient(v, T, N), N
def fin_line(n=12): t = np.linspace(.30, .97, n); c, w, d = fin_at(t); return c-V(0, 0, 1)*(d+.0006)[:, None], np.tile(V(0, -.55, -.83), (n, 1)), np.linspace(.0050, .0014, n)      # light on the trailing edge
HELMET, HBASE = helmet(); HBOX = ((-.165, -.14, -.245), (.165, .250, .14))

# ---- the helmet face for the game: an outline filled with rings and set on the helmet, so its edge is one clean line
VIS = spline([(0, .044), (.026, .038), (.060, .046), (.072, .030), (.066, -.004), (.040, -.030), (.024, -.066), (0, -.074)], 6, False)
CHK = spline([(.032, -.076), (.047, -.037), (.0665, -.010), (.0735, -.015), (.0665, -.050), (.046, -.088), (.032, -.099)], 5)
def onhead(q):
    z = np.full(len(q), .2)
    for _ in range(80): z -= np.maximum(HBASE(np.stack([q[:, 0], q[:, 1], z], 1)), 1e-6)*.7
    P = np.stack([q[:, 0], q[:, 1], z], 1); return P, normals(HBASE, P)
def disc(out, lift, rings=7, c=None):
    out = np.asarray(out); c = out.mean(0) if c is None else np.array(c); n = len(out); P, N = onhead(np.concatenate([[c]]+[c+(out-c)*r for r in np.linspace(0, 1, rings+1)[1:]])); v = P+N*lift; e = v[-n:]-N[-n:]*(lift+.003); m = np.cross(N[-n:], np.roll(v[-n:], -1, 0)-np.roll(v[-n:], 1, 0)); m /= length(m)[:, None]; m *= np.sign((m*(v[-n:]-v[0])).sum(1))[:, None]
    i = np.arange(n); j = (i+1) % n; T = [np.stack([0*i, 1+i, 1+j], 1)]+[np.concatenate([np.stack([1+k*n+i, 1+k*n+n+i, 1+k*n+n+j], 1), np.stack([1+k*n+i, 1+k*n+n+j, 1+k*n+j], 1)]) for k in range(rings-1)]; b = len(v); T.append(np.concatenate([np.stack([b+i, b+n+i, b+n+j], 1), np.stack([b+i, b+n+j, b+j], 1)])); v, N, T = np.concatenate([v, v[-n:], e]), np.concatenate([N, m, m]), np.concatenate(T); return v, orient(v, T, N), N
def face_parts():                                              # (vertices, triangles, normals, material), and the rim line of the glass
    full = np.concatenate([VIS, VIS[-2:0:-1]*V(-1, 1)]); P, N = onhead(np.concatenate([full, full[:1]])); L = [(*disc(full, .0010, 5, (0, -.002)), GLASS)]
    for s in (1, -1): L.append((*disc(CHK*V(s, 1), .0026, 4), GUN))
    return L, (P, N, .0042)

# ---- light lines: polylines marched onto the body. Returned as (points, normals, width)
def onto(pts, back=False, lift=.0026, n=10):
    P = spline(pts, n, False); s = -1 if back else 1; z = np.full(len(P), .30*s); 
    for _ in range(70): z -= s*np.maximum(FORM(np.stack([P[:, 0], P[:, 1], z], 1)), 1e-5)*.8
    Q = np.stack([P[:, 0], P[:, 1], z], 1); N = normals(FORM, Q); return Q+N*lift, N
def online(B, d, R, pts, lift=.0026, n=8):
    F = Frame(B.a, B.b, d, R); Q = F.hit(spline(pts, n, False), FORM, .16); N = normals(FORM, Q); return Q+N*lift, N
def lines():
    L = [(*onto([(0, 1.548), (0, 1.440), (0, 1.312)]), .0120)]; m = lambda q: [(q[0]*V(-1, 1, 1), q[1]*V(-1, 1, 1), q[2]), q]
    Q = TF.hit(spline(FORK, 10, False), FORM, .235); N = normals(FORM, Q)
    for q in ((Q, N, np.interp(np.linspace(0, 1, len(Q)), [0, .35, 1], [.0120, .0115, .0045])),
              (*online(FA, (1, 0, .1), .045, [(-.036, .060), (-.038, .130), (-.030, .225)], .0080), np.interp(np.linspace(0, 1, 17), [0, .25, .75, 1], [.0070, .0125, .0125, .0070])), (*online(TH, (.7, 0, 1), .08, [(-.058, .120), (-.060, .200), (-.040, .310), (.004, .395)]), np.interp(np.linspace(0, 1, 25), [0, .25, .75, 1], [.0070, .0125, .0125, .0070])), (*online(SN, (.05, 0, 1), .05, [(.060, .070), (.072, .170), (.056, .310), (.040, .370)]), np.interp(np.linspace(0, 1, 25), [0, .25, .75, 1], [.0070, .0125, .0125, .0070]))): L += m(q)
    L.append((*onto([(0, 1.330), (0, 1.180), (0, 1.030)], True), np.linspace(.0080, .0030, 21)))
    return L
def helmet_lines():
    a = np.linspace(-1.02, 1.75, 40); d = np.stack([0*a, np.sin(a), np.cos(a)], 1); r = np.full(40, .2)
    for _ in range(60): r -= HBASE(d*r[:, None])*.9
    P = d*r[:, None]; out = [(P+normals(HBASE, P)*.0006, normals(HBASE, P), .0036)]
    q = spline([(.0125, -.0050), (.030, .0030), (.048, .0125), (.0655, .0230)], 8, False); z = np.full(len(q), .2)
    for _ in range(60): z -= np.maximum(HBASE(np.stack([q[:, 0], q[:, 1], z], 1)), 1e-6)*.8
    Q = np.stack([q[:, 0], q[:, 1], z], 1); N = normals(HBASE, Q); w = np.interp(np.linspace(0, 1, len(q)), [0, .6, 1], [.0024, .0085, .0030]); return out+[(Q*V(s, 1, 1)+N*V(s, 1, 1)*.0006, N*V(s, 1, 1), w) for s in (1, -1)]

# ---- wings: three folding ribs a side with sheets of hard light between them
RIBS = [((.050, 1.470, -.150), (.62, 1.93, -.30), (1.28, 2.26, -.46)), ((.055, 1.420, -.155), (.74, 1.60, -.34), (1.60, 1.58, -.58)), ((.050, 1.365, -.150), (.58, 1.22, -.32), (1.16, .82, -.52))]
def rib_sdf(i):
    a, b, c = (V(*q) for q in RIBS[i]); flat = lambda f: f; return union(cone(a, b, .0170, .0125), cone(b, c, .0125, .0022), sphere(b, .0185), k=.006)
HUB = union(rbox((0, 1.420, -.146), (.040, .100, .022), .012), rbox((0, 1.420, -.160), (.022, .080, .020), .008), k=.01)
def panel(i, n=14, m=20):                                      # sheet between rib i and i+1 with straight, faceted outer edges
    pt = lambda R, t: np.where(t[:, None] < .5, V(*R[0])+(V(*R[1])-V(*R[0]))*(t[:, None]*2), V(*R[1])+(V(*R[2])-V(*R[1]))*(t[:, None]*2-1)); t = np.linspace(.07, .985, m); A_, B_ = pt(RIBS[i], t), pt(RIBS[i+1], t); u = np.linspace(0, 1, n)
    P = A_[None]*(1-u[:, None, None])+B_[None]*u[:, None, None]; P[..., 2] -= (np.sin(u*np.pi)[:, None]*t*.07); uv = np.stack(np.meshgrid(u, t, indexing='ij'), -1); f = [(a*m+b, a*m+b+1, (a+1)*m+b+1, (a+1)*m+b) for a in range(n-1) for b in range(m-1)]; return P.reshape(-1, 3), f, uv.reshape(-1, 2)

MIRROR = {n for n, *_ in PARTS if n not in ('suit', 'collar') and not n.startswith(('spine', 'mid'))}
def jobs(face=False, mask=True):                               # every sculpted piece: name, sdf, box, step, mirrored
    J = [(n, f, b, st, n in MIRROR) for n, f, b, st, _ in PARTS]+[('suitF', PARTS[0][1], ((-.34, 1.30, -.20), (.34, 1.66, .16)), .0042, False)]
    J += [('h_'+k, f, HBOX, .0018, False) for k, (f, _) in HELMET.items() if k != 'bare']+[('hub', HUB, ((-.08, 1.28, -.21), (.08, 1.56, -.09)), .004, False)]
    for i in range(3): P = np.array(RIBS[i]); J.append((f'rib{i}', rib_sdf(i), ((.02, P[:, 1].min()-.04, P[:, 2].min()-.04), (1.7, P[:, 1].max()+.04, P[:, 2].max()+.04)), .0065, True))
    for st in (.0013, .0019): J.append(('head', both(sm(HEADF, lambda p: BODY(p+HO), .020), lambda p: -.158-p[..., 1], .001), ((-.13, -.165, -.14), (.13, .13, .125)), st, False))
    return J
def bake(j, d):
    import os
    n, f, box, st, mir = j; c = f'{d}/{n}_{st}.npz'
    if os.path.exists(c) and os.path.getmtime(c) > max(os.path.getmtime(q) for q in ('hero_form.py', 'hero_suit.py', 'figure.py')): return c
    v, t = mesh(f, *box, st); t = t[:, ::-1]; v = snap(f, v, 2, st) if len(v) else v; N = normals(f, v, st*.45) if len(v) else v
    if mir: k = len(v); v, N, t = np.concatenate([v, v*V(-1, 1, 1)]), np.concatenate([N, N*V(-1, 1, 1)]), np.concatenate([t, t[:, ::-1]+k])
    np.savez(c, v=v, t=t, n=N); return c
def _run(a): import time; u = time.time(); J = jobs(); bake(J[a[0]], a[1]); return J[a[0]][0], round(time.time()-u, 1)
if __name__ == '__main__':                                     # python hero_suit.py <cache dir>: sculpt everything on three processes
    import sys, time, multiprocessing as mp; t = time.time(); J = jobs(); order = sorted(range(len(J)), key=lambda i: -np.prod(np.array(J[i][2][1])-np.array(J[i][2][0]))/J[i][3]**2)
    with mp.get_context('fork').Pool(3) as p: r = list(p.imap_unordered(_run, [(i, sys.argv[1]) for i in order]))
    print('sculpted', len(r), 'pieces in', round(time.time()-t), 's; slowest', sorted(r, key=lambda q: -q[1])[:5])
