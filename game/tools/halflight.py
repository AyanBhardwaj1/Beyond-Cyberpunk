"""Halflight: Mara Quill in the Catch rig. Ivory shell plates laid over a midnight under-suit, light in the gaps, six folding ribs on the back."""
import sys
from rig import *

IVORY, SUIT, SLATE, SEAM, LINE, METAL, SOLE, PEARL = range(8)
PALETTE = [mat('ivory shell', (.80, .745, .65), .55), mat('midnight suit', (.013, .022, .062), .80), mat('slate plate', (.070, .100, .175), .48), mat('solar seam', (1, .42, .08), .4, 0, (7.0, 2.35, .30)),
           mat('helmet line', (1, .62, .25), .3, 0, (11., 5.2, 1.25)), mat('hinge metal', (.36, .33, .30), .34, .9), mat('sole rubber', (.022, .026, .040), .9), mat('pearl shell', (.90, .86, .79), .30)]
sh, hipj, kn, an, to = V(.163, 1.362, -.022), V(.088, .880, -.002), V(.103, .487, .012), V(.117, .098, -.014), V(.123, .030, .100)
da = V(.60, -.80, -.02); da /= np.linalg.norm(da); el = sh+da*.272; df = V(.545, -.815, .21); df /= np.linalg.norm(df); wr = el+df*.246
J = skeleton((0, .925, -.005), (0, 1.035, -.015), (0, 1.165, -.020), (0, 1.415, -.030), (0, 1.492, -.014), sh, el, wr, hipj, kn, an, to)

# ---------------------------------------------------------------- body
def torso_sdf(k=.06, smoothbust=False):
    f = [ellipsoid((0, .922, -.014), (.150, .088, .102)), ellipsoid((0, 1.045, -.012), (.112, .125, .080)), ellipsoid((0, 1.205, -.016), (.134, .155, .098)), cone((-.108, 1.345, -.026), (.108, 1.345, -.026), .050)]
    f += [sphere((s*.056, 1.243, .052), .054) for s in (1, -1)] if not smoothbust else [ellipsoid((0, 1.246, .040), (.106, .066, .066))]
    f += [ellipsoid((s*.070, .885, -.056), (.078, .082, .074)) for s in (1, -1)]
    f += [cone((s*.02, 1.435, -.034), (s*.140, 1.378, -.030), .030, .026) for s in (1, -1)]
    return union(*f, k=k)
neck_sdf = cone((0, 1.34, -.034), (0, 1.52, -.010), .052, .049)
def arm_l(g=0):
    bi = sh+da*.13
    return union(ellipsoid(sh+V(.006, -.008, 0), (.054, .062, .055)), cone(sh, el, .044+g, .036+g), ellipsoid(bi+V(0, 0, .012), (.040, .062, .042), (0, 0, .64)), cone(el, wr, .0375+g, .0245+g), ellipsoid(el+df*.065, (.043, .070, .043), (.2, 0, .58)), k=.035)
def leg_l():
    q = lambda t, *o: hipj+(kn-hipj)*t+V(*o); c = lambda t, *o: kn+(an-kn)*t+V(*o)
    return union(cone(hipj+V(.004, -.01, 0), kn, .081, .049), ellipsoid(q(.42, .008, 0, .022), (.066, .150, .062)), ellipsoid(q(.45, .002, 0, -.026), (.060, .150, .056)), ellipsoid(q(.12, .030, 0, -.004), (.066, .090, .076)), ellipsoid(kn+V(0, .005, .014), (.043, .052, .040)),
                 cone(kn, an, .047, .034), ellipsoid(c(.30, .006, 0, -.028), (.047, .090, .046)), ellipsoid(c(.34, -.002, 0, .008), (.042, .11, .038)), k=.04)
ARM, LEG, TORSO = arm_l(), leg_l(), torso_sdf(); ax = lambda f: (lambda p: f(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)))
UNDER = union(union(TORSO, neck_sdf, k=.035), ax(ARM), k=.045); UNDER = union(UNDER, ax(LEG), k=.035); UNDER = both(UNDER, lambda p: .085-p[..., 1], .004)
UNDER = cut(UNDER, ax(both(lambda p: .004-(p-wr)@df, sphere(wr+df*.06, .09), .001)), .003)

# ---------------------------------------------------------------- frames for drawing on the body
TF = Frame((0, .9, -.02), (0, 1.45, -.02), (0, 0, 1), .11); TB = Frame((0, .9, -.02), (0, 1.45, -.02), (0, 0, -1), .11)
UA = Frame(sh, el, (0, 0, 1), .05); FA = Frame(el, wr, (0, 0, 1), .045); TH = Frame(hipj, kn, (0, 0, 1), .07); THb = Frame(hipj, kn, (0, 0, -1), .07); SN = Frame(kn, an, (0, 0, 1), .05); SNb = Frame(kn, an, (0, 0, -1), .05)
def deg(F, pts, y0=0): return [(np.radians(a)*F.R, s-y0) for a, s in pts]
def tp(pts): return deg(TF, pts, .9)
def sym(pts): return pts+[(-a, s) for a, s in pts[::-1]]

# The long seam: throat, over the bust, round to the flank, down to the hip. Everything on the trunk is cut to it.
SEAM_T = [(33, 1.392), (27, 1.360), (25.5, 1.315), (27, 1.262), (32, 1.215), (40, 1.165), (51, 1.115), (62, 1.065), (71, 1.015)]
def seam_at(y): q = np.array(SEAM_T)[::-1]; return np.interp(y, q[:, 1], q[:, 0])

# ---------------------------------------------------------------- helmet
HC, HT = V(0, 1.600, .000), rot_m((-.20, 0, 0))
def egg(g=0):
    def f(p):
        q = (p-HC)@HT; s = 1+.115*np.clip(q[..., 1]/.12, -1.1, 1.1); q = np.stack([q[..., 0]/s, q[..., 1], q[..., 2]/s], -1); r = V(.0905+g, .1235+g, .1120+g); k0 = length(q/r); return k0*(k0-1)/np.maximum(length(q/(r*r)), 1e-9)*.94
    return f
EG = egg(); part = lambda p: (p-HC)@V(0, .30, 1)/1.044-.022-.10*np.abs(p[..., 0])      # parting between face shell and hood shell
FACE = both(EG, lambda p: -part(p)-.012, .002)
HOOD = both(both(grow(egg(), .0060), lambda p: part(p)-.0, .0045), lambda p: 1.512-.16*(p[..., 2]+.05)-p[..., 1], .006); SLOT = lambda p: np.maximum(np.abs(p[..., 0])-.0052, part(p)+.002); HOOD = cut(HOOD, SLOT, .003)
INNER = both(egg(-.0015), part, .002)
def meridian(sdf, a0, a1, n):
    a = np.linspace(a0, a1, n); d = np.stack([0*a, np.sin(a), np.cos(a)], 1)@HT.T; o = HC+0*d; r = np.full(n, .2)
    for _ in range(50): r -= sdf(o+d*r[:, None])*.9
    P = o+d*r[:, None]; return P, normals(sdf, P)
def line(F):
    P, n = meridian(EG, -1.02, 1.14, 26); F.ribbon(P, n, .0058, .0012, LINE, 'head', name='line')
    P, n = meridian(EG, 1.42, 3.36, 26); F.ribbon(P, n, .0050, .0010, LINE, 'head', name='line', taper=False)
def head(F):
    F.add('face', FACE, PEARL, ((-.13, 1.45, -.10), (.13, 1.75, .14)), .0032, 1100, 'head'); F.add('hood', HOOD, IVORY, ((-.13, 1.45, -.17), (.13, 1.76, .14)), .0030, 1500, 'head', hide=[egg(-.004)]); F.add('inner', INNER, SUIT, ((-.13, 1.45, -.17), (.13, 1.75, .06)), .0045, 420, 'head', hide=[HOOD])
    # gorget: two halves of a raised collar
    ring = lambda p: np.abs(neck_sdf(p)-.0105-.030*np.clip((1.432-p[..., 1])/.05, 0, 1)**2)-.0042
    F.add('gorget', plate(ring, NF, deg(NF, [(11, .086), (11, .086), (40, .098), (90, .110), (140, .104), (168, .098), (168, .098), (166, .045), (166, .045), (120, .030), (80, .034), (40, .036), (13, .040), (13, .040)]), .0035), SLATE, ((-.002, 1.34, -.14), (.13, 1.50, .09)), .0026, 420, {'neck': .55, 'chest': .45}, mirror=True)
NF = Frame((0, 1.36, -.034), (0, 1.52, -.010), (0, 0, 1), .06)

# ---------------------------------------------------------------- hands: local x to the thumb side, y down the fingers, z out of the palm
hy = df*.96+V(0, 0, -.10); hy /= np.linalg.norm(hy); hx = V(0, 0, 1)-hy*hy[2]; hx /= np.linalg.norm(hx); hz = np.cross(hx, hy); HR = np.stack([hx, hy, hz], 1)
def hand_local():
    f = [cone((0, -.030, 0), (0, .006, 0), .0265, .0255), rbox((.001, .050, -.001), (.0385, .040, .0145), .0140), ellipsoid((.022, .034, .012), (.018, .028, .013)), ellipsoid((-.020, .040, .010), (.016, .034, .011))]; fing = []
    for i in range(4):
        x = (.0295, .0100, -.0095, -.0275)[i]; L = (.074, .082, .077, .061)[i]; c = (.20, .30, .40, .50)[i]; r = (.0100, .0102, .0098, .0088)[i]; a = V(x, .084-(.0, -.003, .0, .006)[i], -.003); fan = x*.9; q = [a]; ang = c*.55
        for l in (.44, .32, .24): d = V(fan*np.cos(ang)*.6, np.cos(ang), np.sin(ang)); q.append(q[-1]+d/np.linalg.norm(d)*L*l); ang += c*1.15
        fing.append(union(cone(q[0]-V(0, .02, 0), q[1], r*1.02, r*.98), cone(q[1], q[2], r*.99, r*.90), cone(q[2], q[3], r*.90, r*.74), k=.003))
    th = [V(.026, .018, .008), V(.046, .046, .019), V(.0525, .076, .025), V(.050, .098, .031)]; f.append(union(cone(th[0], th[1], .0150, .0125), cone(th[1], th[2], .0118, .0108), cone(th[2], th[3], .0108, .0082), k=.006)); return union(union(*f, k=.014), union(*fing, k=.0008), k=.007)
HL = hand_local(); HAND = lambda p: HL((p-wr)@HR)

# ---------------------------------------------------------------- boots
SOLEP = spline([(.092, -.078), (.120, -.092), (.146, -.076), (.150, -.020), (.158, .050), (.170, .110), (.160, .155), (.133, .178), (.106, .160), (.094, .105), (.096, .040), (.094, -.02)], 5)
def boot_form(g=0):
    f = union(cone((.119, .110, -.022), (.117, .16, -.012), .044+g, .043+g), ellipsoid((.120, .055, -.038), (.040+g, .058+g, .050+g)), ellipsoid((.123, .040, .055), (.043+g, .050+g, .092+g)), ellipsoid((.130, .026, .112), (.041+g, .037+g, .062+g)), cone((.119, .115, -.010), (.124, .055, .062), .040+g, .036+g), k=.03); g2 = poly(SOLEP); return both(f, lambda p: g2(p[..., [0, 2]])-.004-g, .008)
sole2 = poly(SOLEP); SOLE_ = lambda p: np.maximum(sole2(p[..., [0, 2]])-.004, np.abs(p[..., 1]-.012)-.012-.006*S(p[..., 2], .06, .2)*0)
BOOT = both(union(boot_form(), SOLE_, k=.004), lambda p: .0005-p[..., 1], .002)

# ---------------------------------------------------------------- shell plates
# Each plate is a slightly simplified copy of the body, grown outward and cut to an outline.
TB_ = torso_sdf(.085, True); T1 = grow(TB_, .0115); T2 = grow(TB_, .0070); T3 = grow(TB_, .0165)
A1, A2 = grow(ARM, .0095), grow(ARM, .0060); L1, L2, L3 = grow(LEG, .0105), grow(LEG, .0065), grow(LEG, .0150)
ygt = lambda y: (lambda p: y-p[..., 1])
def trunk_plates(F):
    chest, spine, hips = {'chest': 1}, {'spine': 1}, {'hips': 1}; box = lambda y0, y1, z0, z1, x=.21: ((-x, y0, z0), (x, y1, z1)); lb = lambda y0, y1, z0, z1, x0=-.002, x1=.21: ((x0, y0, z0), (x1, y1, z1)); g = 3.2; e = [(a-g, y) for a, y in SEAM_T]; o = [(a+g, y) for a, y in SEAM_T]
    # cuirass, between the two long seams, chevron hem
    half = [(0, 1.374), (18, 1.386)]+[q for q in e[:-3]]+[(38, 1.150), (38, 1.150), (20, 1.128), (0, 1.112), (0, 1.112)]
    F.add('cuirass', plate(T1, TF, tp(half+[(-a, y) for a, y in half[-2:0:-1]]), .0045), IVORY, box(1.09, 1.41, -.02, .16), .0030, 1500, chest, hide=[UNDER])
    # rib plate: from the seam round under the arm
    F.add('ribs', plate(cut(T1, ax(grow(ARM, .016)), .006), TF, tp([(37, 1.385), (33, 1.36), (31, 1.315), (32, 1.262), (37, 1.215), (45, 1.165), (52, 1.128), (52, 1.128), (78, 1.120), (100, 1.128), (122, 1.150), (122, 1.150), (121, 1.21), (116, 1.262), (90, 1.275), (66, 1.310), (55, 1.352), (48, 1.385)]), .0045), IVORY, lb(1.09, 1.41, -.15, .13), .0030, 900, chest, mirror=True, hide=[UNDER])
    # belly lames
    for i, (y1, y0) in enumerate(((1.103, 1.066), (1.058, 1.022), (1.014, .980))):
        a1, a0 = seam_at(y1)-g, seam_at(y0)-g; F.add(f'lame{i}', plate(T2, TF, tp(sym([(0, y1-.004), (0, y1-.004), (a1*.5, y1+.008), (a1, y1+.022), (a1, y1+.022), (a0, y0+.022), (a0, y0+.022), (a0*.5, y0+.006), (0, y0-.006)])), .0035), SLATE, box(y0-.03, y1+.05, -.03, .13), .0030, 360, [dict(spine=.55, chest=.45), dict(spine=.9, hips=.1), dict(spine=.45, hips=.55)][i], hide=[UNDER])
    # hip shells
    F.add('hipshell', plate(T1, TF, tp([(77, 1.010), (80, 1.012), (110, 1.022), (142, 1.010), (158, .985), (158, .985), (150, .945), (128, .900), (104, .862), (92, .858), (84, .880), (76, .925), (72, .965)]), .0045), IVORY, lb(.83, 1.05, -.18, .10), .0030, 800, hips, mirror=True, hide=[UNDER])
    F.add('front', plate(T2, TF, tp(sym([(0, .968), (30, .972), (62, .984), (62, .984), (62, .955), (44, .925), (22, .893), (0, .880)])), .0035), SLATE, box(.85, 1.01, -.02, .13), .0030, 420, hips, hide=[UNDER])
    # back: shoulder-blade shells, spine links, tail plate
    F.add('blade', plate(cut(T1, ax(grow(ARM, .016)), .006), TB, deg(TB, [(-20, 1.378), (-46, 1.385), (-58, 1.352), (-62, 1.31), (-66, 1.27), (-54, 1.262), (-54, 1.262), (-53, 1.21), (-49, 1.165), (-34, 1.135), (-20, 1.122), (-20, 1.122), (-17, 1.20), (-15, 1.30)], .9), .0045), IVORY, lb(1.09, 1.41, -.17, .0), .0030, 900, chest, mirror=True, hide=[UNDER])
    for i, y in enumerate((1.150, 1.104, 1.060, 1.018)): w = 15+i*3; F.add(f'link{i}', plate(T2, TB, deg(TB, [(-w, y+.024), (0, y+.012), (w, y+.024), (w, y+.024), (w*.86, y-.010), (0, y-.020), (-w*.86, y-.010), (-w, y+.024)], .9), .0035), SLATE, box(y-.03, y+.04, -.17, -.02, .09), .0030, 200, [dict(chest=.8, spine=.2), dict(spine=.7, chest=.3), dict(spine=.9, hips=.1), dict(spine=.4, hips=.6)][i], hide=[UNDER])
    F.add('tail', plate(T2, TB, deg(TB, [(-17, .992), (0, .985), (17, .992), (19, .985), (19, .985), (12, .945), (0, .900), (0, .900), (-12, .945), (-19, .985), (-19, .985)], .9), .0035), SLATE, box(.88, 1.01, -.19, -.05, .09), .0030, 240, hips, hide=[UNDER])
def limb_plates(F):
    lb = lambda lo, hi: (lo, hi)
    # shoulder: a cap over a second lame, both on the half-turn helper bone
    o = sh+V(.004, .002, 0); cap = both(union(ellipsoid(sh+V(.010, .004, 0), (.070, .072, .071), (0, 0, .1)), cone(sh, sh+da*.06, .058, .054), k=.02), lambda p: -(p-sh)@V(.86, .45, 0)/.97+.004, .006); cap = both(cap, lambda p: (p-sh)@da-.050-.35*(np.abs(p[..., 2]-sh[2])-.02), .0045)
    F.add('cap', cap, IVORY, ((.12, 1.26, -.12), (.28, 1.46, .08)), .0030, 620, {'shoulderL': 1}, mirror=True, hide=[UNDER])
    F.add('cap2', both(both(cone(sh, sh+da*.12, .0565, .050), lambda p: .046-(p-sh)@da+.35*(np.abs(p[..., 2]-sh[2])-.02), .003), lambda p: (p-sh)@da-.092+.25*(np.abs(p[..., 2]-sh[2])), .0035), SLATE, ((.12, 1.22, -.12), (.30, 1.42, .08)), .0030, 340, {'armL': .75, 'shoulderL': .25}, mirror=True, hide=[UNDER])
    F.add('armplate', plate(A1, UA, deg(UA, [(-178, .118), (-140, .102), (-90, .098), (-40, .102), (-4, .118), (-6, .160), (-30, .205), (-88, .232), (-88, .232), (-150, .205), (-176, .160)]), .004), IVORY, ((.18, 1.08, -.10), (.38, 1.36, .07)), .0030, 480, {'armL': 1}, mirror=True, hide=[UNDER])
    F.add('elbow', plate(ellipsoid(el+V(.006, 0, -.012), (.043, .050, .040), (0, 0, .62)), Frame(sh, el, (0, 0, -1), .05), deg(Frame(sh, el, (0, 0, -1), .05), [(20, .236), (55, .243), (82, .275), (60, .305), (20, .316), (-18, .305), (-34, .275), (-15, .243)]), .004), SLATE, ((.24, 1.06, -.10), (.42, 1.24, .04)), .0028, 240, {'elbowL': 1}, mirror=True, hide=[UNDER])
    cuff = union(cone(el+df*.045, el+df*.150, .0530, .0440), cone(el+df*.150, el+df*.232, .0440, .0385), k=.03)
    F.add('cuffA', plate(cuff, FA, deg(FA, [(-168, .052), (-168, .052), (-120, .036), (-90, .030), (-60, .036), (0, .058), (30, .070), (30, .070), (30, .205), (0, .216), (-90, .222), (-168, .216), (-168, .216)]), .004), IVORY, ((.28, .92, -.09), (.52, 1.18, .12)), .0030, 700, {'foreL': 1}, mirror=True, hide=[UNDER])
    F.add('cuffB', plate(grow(cuff, -.003), FA, deg(FA, [(44, .080), (90, .092), (90, .092), (140, .084), (174, .068), (174, .068), (174, .210), (90, .216), (44, .205), (44, .205)]), .004), SLATE, ((.26, .92, -.09), (.50, 1.18, .12)), .0030, 420, {'foreL': 1}, mirror=True, hide=[UNDER])
    # leg
    F.add('thighF', plate(L1, TH, deg(TH, [(-96, .078), (-60, .086), (-20, .118), (20, .150), (48, .172), (48, .172), (50, .225), (38, .285), (18, .318), (0, .300), (0, .300), (-30, .316), (-70, .322), (-97, .318), (-97, .318)]), .0045), IVORY, ((.01, .52, -.08), (.21, .83, .13)), .0032, 900, {'legL': 1}, mirror=True, hide=[UNDER])
    F.add('thighB', plate(L1, THb, deg(THb, [(75, .085), (40, .112), (0, .130), (-30, .150), (-42, .165), (-42, .165), (-42, .225), (-22, .262), (18, .278), (50, .305), (74, .318), (74, .318)]), .0045), IVORY, ((.01, .52, -.13), (.21, .83, .06)), .0032, 700, {'legL': 1}, mirror=True, hide=[UNDER])
    F.add('knee', plate(union(ellipsoid(kn+V(0, .004, .022), (.046, .062, .046)), k=.01), Frame(hipj, an, (0, 0, 1), .05), deg(Frame(hipj, an, (0, 0, 1), .05), [(0, .330), (-40, .345), (-66, .385), (-52, .430), (0, .458), (52, .430), (66, .385), (40, .345)]), .004), PEARL, ((.04, .40, -.02), (.17, .57, .10)), .0028, 360, {'kneeL': 1}, mirror=True, hide=[UNDER])
    F.add('shinF', plate(union(L1, cone(kn+V(.0, -.07, .010), an+V(0, .06, .010), .046, .036), k=.012), SN, deg(SN, [(-88, .072), (-45, .066), (0, .048), (45, .066), (82, .080), (82, .080), (80, .20), (66, .300), (30, .325), (0, .334), (-30, .325), (-72, .300), (-89, .20)]), .0045), IVORY, ((.04, .11, -.08), (.18, .46, .09)), .0032, 760, {'shinL': 1}, mirror=True, hide=[UNDER])
    F.add('calf', plate(union(L1, ellipsoid(kn+(an-kn)*.32+V(.005, 0, -.030), (.056, .105, .054)), k=.02), SNb, deg(SNb, [(74, .078), (40, .060), (0, .072), (-40, .062), (-76, .082), (-76, .082), (-74, .17), (-50, .245), (-20, .292), (0, .300), (20, .292), (54, .255), (74, .19)]), .0045), IVORY, ((.03, .14, -.14), (.20, .46, .04)), .0032, 760, {'shinL': 1}, mirror=True, hide=[UNDER])

def seams(F):
    q = np.array(SEAM_T); n = 40; t = np.linspace(0, 1, n); s = np.linspace(0, 1, len(q)); P = np.stack([np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])], 1); P = TF.hit(tp(P.tolist()), UNDER); N = normals(UNDER, P); F.ribbon(P+N*.0030, N, .0056, .0016, SEAM, F.body_w, mirror=True)
    P = TH.hit(deg(TH, [(-101, y) for y in np.linspace(.080, .325, 22)]), LEG); N = normals(LEG, P); F.ribbon(P+N*.0035, N, .0056, .0016, SEAM, {'legL': 1}, mirror=True)
    P = SN.hit(deg(SN, [(-97+4*np.sin(y*12), y) for y in np.linspace(.082, .290, 20)]), LEG); N = normals(LEG, P); F.ribbon(P+N*.0040, N, .0056, .0016, SEAM, {'shinL': 1}, mirror=True)
    P = FA.hit(deg(FA, [(-179, y) for y in np.linspace(.060, .215, 14)]), cone(el+df*.045, el+df*.232, .050, .036)); N = normals(cone(el, wr, .04, .03), P); F.ribbon(P-N*.004, N, .0052, .0016, SEAM, {'foreL': 1}, mirror=True)

# ---------------------------------------------------------------- hub and folding ribs
# Six flat slats hinged on a spindle between the shoulder blades. Folded they lie side by side like a shut fan.
FIN = [(V(.082, 1.335, -.146), 11.5, .520), (V(.054, 1.318, -.152), 7.0, .555), (V(.026, 1.300, -.158), 2.5, .520)]          # pivot, lean from straight down (degrees), length
def fin_frame(i): p, a, L = FIN[i]; a = np.radians(a); d = V(np.sin(a), -np.cos(a), -.070); d /= np.linalg.norm(d); x = V(np.cos(a), np.sin(a), 0); x -= d*(x@d); x /= np.linalg.norm(x); return p, d, x, np.cross(x, d), L
def fins(F):
    for i in range(3):
        p, d, x, z, L = fin_frame(i); R = np.stack([x, d, z], 1); loc = lambda q, p=p, R=R: (q-p)@R
        out = poly([(-.0055, -.004), (.0055, -.004), (.0075, .07), (.0130, .16), (.0145, L-.030), (.0070, L), (-.0070, L-.004), (-.0135, L-.045), (-.0120, .16), (-.0070, .07)])
        def slat(q, out=out, loc=loc): u = loc(q); return both(lambda _: out(u[..., :2])-.0015, lambda _: np.abs(u[..., 2]+.16*np.abs(u[..., 0]))-.0036, .0025)(u)
        c = p+d*L/2; h = np.abs(d)*L/2+np.abs(x)*.02+.014; F.add(f'fin{i+1}', slat, IVORY, (c-h, c+h), .0022, 150, {f'finL{i+1}': 1}, mirror=True)
        F.add(f'knuckle{i+1}', cone(p-z*.012, p+z*.007, .0115), METAL, (p-.03, p+.03), .003, 90, {f'finL{i+1}': 1}, mirror=True)
        s_ = np.linspace(.10, L-.035, 9); edge = np.interp(s_, [.07, .16, L-.045], [.0070, .0120, .0135]); P = p+d*s_[:, None]-x*(edge+.0012)[:, None]; n = -x*.55+(z if z[2] < 0 else -z)*.85; F.ribbon(P, np.tile(n/np.linalg.norm(n), (9, 1)), .0040, .0012, SEAM, {f'finL{i+1}': 1}, mirror=True, taper=False, name='finlight')
def hub(F):
    H = lambda p: rbox((0, 1.300, -.118), (.0165, .092, .030), .010)(p); W_ = union(*[cone((s*.010, y, -.128+.0), (s*x, y+.004, -.134), .0150, .0125) for s in (1, -1) for x, y, _ in [q[0] for q in FIN]], k=.008)
    F.add('hub', union(H, W_, k=.010), SLATE, ((-.11, 1.19, -.17), (.11, 1.41, -.07)), .0030, 620, {'chest': 1}, hide=[UNDER]); y = np.linspace(1.225, 1.375, 8); F.ribbon(np.stack([0*y, y, 0*y-.1482], 1), np.tile(V(0, 0, -1), (8, 1)), .0055, .0012, SEAM, {'chest': 1}, name='hublight')
YF = Frame((0, 1.352, -.030), (.16, 1.352, -.030), (0, 1, 0), .06)
def yoke(F): F.add('yoke', plate(cut(grow(torso_sdf(), .0150), grow(neck_sdf, .020), .006), YF, deg(YF, [(-86, .050), (-86, .050), (-40, .062), (0, .070), (40, .062), (72, .052), (72, .052), (74, .092), (74, .092), (40, .112), (0, .118), (-40, .112), (-88, .096), (-88, .096)]), .004), IVORY, ((.03, 1.30, -.15), (.15, 1.46, .09)), .0028, 380, {'chest': 1}, mirror=True, hide=[UNDER])
# ---------------------------------------------------------------- small gear
def gear(F):
    # hand: back-of-hand plate, knuckle bar, ring of light in the palm
    h = lambda f: (lambda p: f((p-wr)@HR)); b2 = poly(spline([(-.026, .012), (0, .004), (.026, .012), (.033, .045), (.031, .068), (0, .074), (-.030, .066), (-.032, .045)], 5)); F.add('handplate', h(both(lambda q: HL(q)-.0055, lambda q: np.maximum(b2(q[..., :2]), q[..., 2]), .003)), IVORY, (wr-V(.09, .14, .075), wr+V(.13, .03, .09)), .0026, 220, {'handL': 1}, mirror=True, hide=[HAND])
    a = np.linspace(0, 2*np.pi, 17); q = np.stack([.001+.0165*np.cos(a), .046+.0165*np.sin(a), 0*a+.04], 1)
    for _ in range(30): q[:, 2] -= HL(q)*.8
    P = wr+q@HR.T; F.ribbon(P, np.tile(hz, (17, 1)), .0042, .0014, SEAM, {'handL': 1}, mirror=True, taper=False, name='palm')
    # boot: toe cap, heel cup, ankle cuff, heel light
    B1 = boot_form(.0045); toe = both(B1, lambda p: .088-.25*np.abs(p[..., 0]-.126)-p[..., 2], .003); toe = both(toe, lambda p: .021-p[..., 1], .002); F.add('toecap', toe, IVORY, ((.06, .01, .05), (.19, .10, .21)), .0028, 260, {'toeL': 1}, mirror=True, hide=[boot_form()])
    heel = both(B1, lambda p: p[..., 2]+.026+.30*(p[..., 1]-.05), .003); heel = both(both(heel, lambda p: .026-p[..., 1], .002), lambda p: p[..., 1]-.108, .004); F.add('heel', heel, IVORY, ((.05, .01, -.12), (.19, .13, .03)), .0028, 260, {'footL': 1}, mirror=True, hide=[boot_form()])
    # rescue case on the right thigh, not mirrored
    c = V(-.196, .735, -.020); r = (0, .16, .06); case = rbox(c, (.0235, .062, .046), .016, r); band = both(grow(case, .0022), lambda p: np.abs(p[..., 1]-.752)-.0055, .001); F.add('case', case, SLATE, (c-.08, c+.08), .0030, 260, {'legR': 1}); F.add('caselid', both(grow(case, .0035), lambda p: .762-p[..., 1], .003), IVORY, (c-.08, c+.09), .0030, 200, {'legR': 1}, hide=[case])
META = {}
def boot_w(F, v): t = S(v[:, 2]-.35*(v[:, 1]-.03), .075, .125); W = np.zeros((len(v), len(F.bones))); W[:, F.B['toeL']] = t; W[:, F.B['footL']] = 1-t; return W
def build():
    F = Figure('halflight', J, PALETTE, props=[(f'fin{s}{i+1}', 'chest', tuple(FIN[i][0]*V(1 if s == 'L' else -1, 1, 1))) for s in 'LR' for i in range(3)], arm_div=[(1.45, .120), (1.40, .138), (1.34, .143), (1.275, .150), (1.18, .20), (1.0, .27), (.7, .33), (0, .4)], groin=(.815, .15, .115))
    F.props = []; F.meta = META; bw = F.body_w; chest = {'chest': 1}
    head(F); line(F); trunk_plates(F); limb_plates(F); yoke(F); hub(F); fins(F); gear(F); seams(F)
    F.add('boot', BOOT, SOLE, ((.05, -.005, -.12), (.19, .17, .21)), .0034, 900, lambda v: boot_w(F, v), mirror=True)
    F.add('hand', HAND, SUIT, (wr-V(.075, .19, .075), wr+V(.165, .05, .115)), .0024, 1500, {'handL': 1}, mirror=True, hard=False)
    F.add('under', UNDER, SUIT, ((-.55, .07, -.17), (.55, 1.52, .14)), .0048, 6500, bw, hard=False, under=F.solids)
    F.export(int(__import__('os').environ.get('RAYS', 40)))

if __name__ == '__main__': build()
