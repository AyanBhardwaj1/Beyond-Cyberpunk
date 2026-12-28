"""Halflight, the hero: anatomy, suit and wings as signed distance fields. x = his left, y up, z forward, metres. About 1.88 m tall."""
import numpy as np
from figure import V, length, union, cut, both, grow, sphere, ellipsoid, cone, rbox, rot_m, poly, spline, Frame, normals, mesh, snap, strip, smin

def ell(c, r, M):                                              # ellipsoid with its axes given as the columns of M
    c, r = np.asarray(c, float), np.asarray(r, float)
    def f(p): q = (p-c)@M; k0 = length(q/r); return k0*(k0-1)/np.maximum(length(q/(r*r)), 1e-9)
    return f
class Bone:                                                    # muscles are placed along a bone: t along it, side outward, fwd forward
    def __init__(B, a, b, fwd=(0, 0, 1)):
        B.a, B.b = V(*a), V(*b); B.z = B.b-B.a; B.L = np.linalg.norm(B.z); B.z = B.z/B.L; f = V(*fwd); B.f = f-B.z*(f@B.z); B.f /= np.linalg.norm(B.f); B.s = np.cross(B.z, B.f); B.s *= np.sign(B.s[0]) or 1
    def at(B, t, side=0, fwd=0): return B.a+B.z*(B.L*t)+B.s*side+B.f*fwd
    def mus(B, t, side, fwd, rl, rs, rf, lean=0, turn=0):
        z = B.z+B.s*lean+B.f*turn; z /= np.linalg.norm(z); f = B.f-z*(B.f@z); f /= np.linalg.norm(f); s = np.cross(f, z); return ell(B.at(t, side, fwd), (rs, rf, rl), np.stack([s, f, z], 1))
ax = lambda f: (lambda p: f(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)))
sm = lambda f, g, k: (lambda p: smin(f(p), g(p), k))

# ---- joints of the standing pose
S, E, W = V(.200, 1.520, -.022), V(.300, 1.238, -.034), V(.335, .985, .040); H, K, A, T = V(.098, .962, -.004), V(.138, .512, .016), V(.158, .092, -.026), V(.192, .030, .140)
UA, FA, TH, SN = Bone(S, E), Bone(E, W), Bone(H, K), Bone(K, A)

# ---- torso, right half mirrored through ax()
def torso():
    core = union(ellipsoid((0, 1.335, -.022), (.148, .205, .106)), ellipsoid((0, .985, -.012), (.134, .098, .098)), ellipsoid((0, 1.120, -.006), (.112, .170, .080)), k=.07)
    back = union(ellipsoid((.062, 1.440, -.098), (.078, .108, .040), (0, 0, .25)), ellipsoid((.122, 1.418, -.094), (.056, .064, .034), (0, .35, .5)), ellipsoid((.130, 1.300, -.050), (.058, .150, .062), (0, 0, -.22)), cone((.120, 1.455, -.080), S+V(.004, -.035, -.018), .046, .042), cone((.140, 1.400, -.060), S+V(.010, -.085, -.018), .040, .034), cone((.030, .985, -.082), (.034, 1.320, -.106), .026, .024), k=.022)
    glute = ellipsoid((.076, .935, -.072), (.078, .086, .068))
    trap = union(cone((.030, 1.630, -.046), (.185, 1.548, -.030), .042, .034), ellipsoid((.075, 1.560, -.056), (.088, .050, .042), (0, 0, -.38)), k=.03)
    clav = cone((.018, 1.545, .036), (.172, 1.560, .004), .0100, .0085)
    pec = union(ellipsoid((.080, 1.408, .066), (.086, .062, .046), (0, .30, .22)), cone((.105, 1.436, .056), S+V(.004, -.040, .016), .046, .040), ellipsoid((.070, 1.462, .052), (.080, .046, .036), (0, .25, .10)), ellipsoid((.092, 1.492, .022), (.092, .058, .046), (0, .25, .06)), k=.034)
    abs_ = union(*[ellipsoid((.0335, y, z), (.0345, h, .0155), (tx, .26, 0)) for y, z, h, tx in ((1.270, .0800, .0325, .10), (1.208, .0810, .0325, .04), (1.146, .0775, .0325, -.04), (1.060, .0730, .0580, -.04))], k=.011)
    obl = union(ellipsoid((.106, 1.095, .024), (.036, .082, .056), (0, 0, -.12)), ellipsoid((.112, 1.028, .018), (.036, .040, .056)), k=.02)
    ser = union(*[ellipsoid((.134-.006*i, 1.300-.040*i, .040+.005*i), (.017, .0155, .034), (.40, .55, -.45)) for i in range(4)], k=.014)
    f = sm(core, back, .030); f = sm(f, glute, .030); f = sm(f, trap, .034); f = sm(f, clav, .018); f = sm(f, obl, .020); f = sm(f, ser, .024); f = sm(f, abs_, .020); f = sm(f, pec, .014)
    f = cut(f, cone((0, 1.500, .108), (0, 1.350, .112), .0050, .0065), .016); f = cut(f, cone((.128, 1.035, .062), (.030, .905, .100), .0040, .0030), .020); return cut(f, cone((0, 1.02, -.118), (0, 1.42, -.140), .0075), .024)
def arm():
    f = union(cone(S, E, .046, .037), cone(E, W, .035, .0255), k=.02)
    delt = union(UA.mus(.15, .022, .002, .100, .052, .056, -.10), UA.mus(.16, .000, .032, .088, .036, .034, .10, -.12), UA.mus(.16, .004, -.034, .086, .036, .034, .08, .12), k=.013)
    bi = union(UA.mus(.60, .010, .027, .100, .028, .037), UA.mus(.58, -.014, .026, .102, .028, .035), k=.010); br = UA.mus(.74, .022, .004, .070, .020, .028)
    tri = union(UA.mus(.46, -.015, -.030, .122, .033, .036), UA.mus(.42, .022, -.024, .102, .030, .036), UA.mus(.68, .002, -.026, .080, .030, .022), k=.011)
    fo = union(FA.mus(.20, .023, .012, .114, .031, .035, -.06), FA.mus(.27, -.020, .006, .120, .032, .035, .05), FA.mus(.30, .010, -.019, .120, .028, .030), k=.011)
    for g, k in ((tri, .014), (bi, .012), (br, .010), (delt, .012), (fo, .016)): f = sm(f, g, k)
    return f
def leg():
    f = union(cone(H, K, .078, .049), cone(K, A, .041, .029), k=.03)
    q = union(TH.mus(.42, .004, .050, .195, .039, .038), TH.mus(.50, .049, .016, .180, .038, .050, -.08), TH.mus(.80, -.029, .026, .064, .029, .030, .15), TH.mus(.45, -.030, .026, .150, .030, .036, .06), k=.013)
    ad = TH.mus(.20, -.040, -.010, .140, .042, .058, .10); ham = union(TH.mus(.52, .022, -.042, .165, .030, .034), TH.mus(.52, -.022, -.042, .165, .028, .034), k=.012)
    calf = union(SN.mus(.27, -.023, -.036, .104, .035, .040), SN.mus(.25, .024, -.033, .094, .032, .037), SN.mus(.50, 0, -.018, .130, .036, .027), k=.012); tib = SN.mus(.36, .015, .020, .140, .021, .021)
    pat = ell(K+V(0, .004, .040), (.025, .030, .015), np.eye(3))
    for g, k in ((ad, .03), (ham, .018), (q, .015), (calf, .014), (tib, .014), (pat, .014)): f = sm(f, g, k)
    return f
NECK = lambda: union(cone((0, 1.700, -.024), (0, 1.540, -.040), .058, .068), cone((.058, 1.735, -.020), (.014, 1.555, .032), .0150, .0110), cone((.050, 1.70, -.055), (.080, 1.585, -.055), .030, .030), ellipsoid((0, 1.645, .030), (.012, .014, .012)), k=.020)
HB = Bone(W, W+V(.012, -.095, .030), (0, 0, 1))
def hand():                                                    # loose fist, palm turned to the thigh
    M = np.stack([HB.f, HB.s, HB.z], 1); L = lambda f: (lambda p: f((p-W)@M)); q = [ellipsoid((.004, .000, .048), (.037, .017, .050))]                    # local: x fwd, y out, z down
    for i, (fx, ln) in enumerate(((.030, .92), (.010, 1), (-.010, .95), (-.028, .80))):
        a, b, c, d = V(fx, .008, .086), V(fx*1.02, .004, .086+.034*ln), V(fx*.98, -.022*ln, .086+.036*ln), V(fx*.96, -.030*ln, .086+.012*ln); q += [cone(a, b, .0108, .0100), cone(b, c, .0100, .0092), cone(c, d, .0092, .0082)]
    th = union(cone((.026, -.006, .030), (.047, -.014, .064), .0140, .0115), cone((.047, -.014, .064), (.036, -.026, .096), .0110, .0092), k=.006); f = union(*q, k=.0055); return L(sm(union(f, cone((0, 0, -.02), (0, 0, .03), .026, .024), k=.02), th, .008))
def foot():
    y = lambda a, b, c: V(A[0]+a, b, A[2]+c); return both(union(cone(A+V(0, .06, 0), y(.002, .060, -.006), .040, .040), ellipsoid(y(0, .040, -.034), (.036, .044, .040)), cone(y(.004, .062, .030), y(.012, .040, .120), .038, .036), ellipsoid(y(.014, .034, .150), (.047, .034, .062)), k=.035), lambda p: .004-p[..., 1], .006)
TORSO, ARM, LEG, HAND, FOOT = torso(), arm(), leg(), hand(), foot()
BODY = ax(sm(sm(sm(TORSO, ax(NECK()), .030), ARM, .024), sm(LEG, FOOT, .02), .030))

# ---- head. Eye line is y = 0 here; HEAD places it.
HO = V(0, 1.735, .012)
def head():
    """Facial thirds near 31 / 30 / 39 percent, eyes one eye-width apart, cheeks wider than the jaw, a long square chin."""
    X = ax; f = union(ellipsoid((0, .034, -.014), (.0745, .086, .0980)), ellipsoid((0, -.026, .0290), (.0600, .080, .0560)), k=.035)
    f = sm(f, X(union(cone((.0610, -.012, -.008), (.0500, -.0640, .0060), .0095, .0105), cone((.0500, -.0640, .0060), (.0180, -.1045, .0640), .0105, .0110), k=.012)), .032)
    f = sm(f, X(union(ellipsoid((.0070, -.1040, .0745), (.0160, .0125, .0115)), ellipsoid((0, -.0960, .0725), (.0220, .0180, .0150)), k=.016)), .018)
    f = sm(f, X(union(ellipsoid((.0470, -.0250, .0590), (.0165, .0095, .0155), (0, .6, -.25)), cone((.0530, -.0220, .0510), (.0655, -.0100, .0060), .0070, .0055), k=.014)), .030)
    f = sm(f, X(union(cone((0, .0185, .0838), (.0330, .0215, .0785), .0082, .0080), cone((.0330, .0215, .0785), (.0560, .0125, .0560), .0080, .0070), k=.010)), .022)
    f = sm(f, X(ellipsoid((.0430, -.0520, .0420), (.0200, .0300, .0260))), .030); f = cut(f, X(ellipsoid((.0890, .0230, .0400), (.0150, .0250, .0300))), .030)
    f = cut(f, X(ellipsoid((.0315, -.0020, .0915), (.0185, .0100, .0130), (0, .28, 0))), .016); f = sm(f, ellipsoid((0, -.0640, .0690), (.0310, .0250, .0225)), .024)
    nose = union(cone((0, .0120, .0835), (0, -.0120, .0925), .0060, .0064), cone((0, -.0120, .0925), (0, -.0290, .0995), .0064, .0066), ellipsoid((0, -.0315, .1002), (.0088, .0070, .0076)), X(ellipsoid((.0108, -.0345, .0900), (.0055, .0060, .0088), (0, .35, 0))), cone((0, -.0375, .0985), (0, -.0420, .0890), .0038, .0046), k=.0100)
    f = sm(f, nose, .014); f = cut(f, X(ellipsoid((.0060, -.0412, .0930), (.0029, .0034, .0050), (.35, .2, 0))), .0030); f = cut(f, cone((0, -.0455, .0935), (0, -.0540, .0945), .0018, .0024), .0060)
    up = X(union(cone((.0040, -.0596, .0920), (.0130, -.0612, .0892), .0046, .0042), cone((.0130, -.0612, .0892), (.0250, -.0660, .0785), .0042, .0018), k=.003)); lo = X(union(cone((0, -.0722, .0902), (.0110, -.0714, .0880), .0064, .0058), cone((.0110, -.0714, .0880), (.0235, -.0670, .0790), .0058, .0018), k=.003))
    f = sm(f, up, .0060); f = sm(f, lo, .0060); f = cut(f, X(union(cone((0, -.0658, .0985), (.0120, -.0654, .0952), .0010), cone((.0120, -.0654, .0952), (.0245, -.0668, .0830), .0010, .0004), k=.001)), .0030)
    f = cut(f, X(cone((.0190, -.0400, .0900), (.0310, -.0600, .0780), .0006, .0004)), .0080); f = cut(f, ellipsoid((0, -.0850, .0905), (.0160, .0050, .0055)), .0130)
    f = sm(f, X(lids()), .0060); f = cut(f, X(aperture()), .0010)
    return sm(f, X(ear()), .0050)
EYE = V(.0315, -.0015, .0705)
def aperture():                                                # almond opening between the lids
    def f(p):
        x = (p[..., 0]-EYE[0])/.0138; y = p[..., 1]-EYE[1]-.0012*x; up = .0043*(1-np.abs(x)**2.4)+.0002; dn = -.0042*(1-np.abs(x)**2.0)-.0002; d = np.maximum(y-up, dn-y); return np.maximum(np.maximum(d, (np.abs(x)-1)*.0138), EYE[2]+.002-p[..., 2])
    return f
def lids(): return union(both(sphere(EYE, .0148), lambda p: EYE[2]-.004-p[..., 2], .002), cone(EYE+V(-.0120, .0062, .0080), EYE+V(.0020, .0095, .0098), .0021, .0024), cone(EYE+V(.0020, .0095, .0098), EYE+V(.0145, .0055, .0040), .0024, .0020), k=.0030)
def ear():
    M = rot_m((-.16, .26, -.02)); c = V(.0755, .0000, -.0160); L = lambda f: (lambda p: f((p-c)@M))
    out = [(.004, -.030, .004), (.006, -.020, -.006), (.0075, -.002, -.0155), (.0080, .016, -.0165), (.0070, .028, -.0070), (.0040, .0290, .0060), (.0005, .020, .0125)]
    rim = union(*[cone(a, b, .0036, .0036) for a, b in zip(out[:-1], out[1:])], k=.003); inn = union(cone((.0030, .016, -.006), (.0035, .001, -.0085), .0032), cone((.0035, .001, -.0085), (.0010, -.013, -.0010), .0032, .0030), k=.003)
    return L(union(cut(ellipsoid((0, 0, -.002), (.0060, .0300, .0155)), ellipsoid((.0085, .000, .001), (.0070, .0180, .0095)), .003), rim, inn, ellipsoid((.0010, -.0280, .0030), (.0045, .0085, .0060)), ellipsoid((-.001, -.004, .0125), (.0040, .0065, .0035)), k=.0040))
HEADF = head(); HEAD = lambda p: HEADF(p-HO)

if __name__ == '__main__':
    import time; t = time.time(); v, f = mesh(HEADF, (-.105, -.135, -.125), (.105, .13, .125), .0016); print(len(v), time.time()-t, v.min(0), v.max(0))
    t = time.time(); v, f = mesh(BODY, (-.42, .03, -.22), (.42, 1.72, .20), .0065); print(len(v), time.time()-t, v.min(0), v.max(0))
