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

# ---- head. Eye line is y = 0 here; HO places it on the neck.
from scipy import ndimage
from scipy.interpolate import PchipInterpolator, CubicSpline
HO = V(0, 1.735, .012)
def near(f, c, r):                                              # only work out f close to c: far away a plain distance is enough
    c = V(*c)
    def g(p):
        P = p.reshape(-1, 3); d = length(P-c)-r; m = d < 0; o = np.maximum(d, 0)+.012
        if m.any(): o[m] = f(P[m])
        return o.reshape(p.shape[:-1])
    return g
# ---- the face as landmarks: (x, y, z) in mm, one half. Eye line y = 0. A smooth surface is fitted through them.
LM = """
0 114.5 -14  0 110 20  0 101 40  0 89 56  0 75 70.5  0 60 80  0 45 86  0 30 88.5  0 18 89.0  0 10 85.4
0 108 -46  0 93 -78  0 68 -100  0 40 -111  0 15 -111  0 -10 -104  0 -35 -90  0 -58 -78  0 -90 -72
0 5 85  0 -5 90.6  0 -14 96.4  0 -23 100.6  0 -31 103.2  0 -46 89.6  0 -54 88.6  0 -61 88.6  0 -67.5 87.4  0 -76 86.6  0 -85 84  0 -94 86.5  0 -103 88  0 -111 84.5  0 -117 75  0 -117 60  0 -114 40  0 -112 24
5 -5 87.4  5.8 -14 92.8  6.5 -23 96.4  11.5 -5 74.5  12.8 -14 78.5  14.5 -23 81.5  10 -33 93  17.2 -36 83.5  9 -45 88  18 -44 85  9 4 79
10 17 89.2  22 18 86.6  34 20 81  44 18 72.5  51 11 62  53.5 3 55
12 35 87.5  25 35 85.5  38 36 78.5  50 36 66  60 34 47  25 52 80.5  42 52 69  56 50 48  25 68 69.5  42 66 58  30 88 44  52 78 28
19 10 81  28 11 80.5  38 10.8 75.5  46 7.5 66
18 -1 67  24 1 64  32 0 62.5  40 0 61.5  46 1 59.5
22 -9 71  30 -10 69  40 -9.5 65.5  48 -7 60.5
21 -16 76.5  32 -17 74  43 -17 68.5  52 -13 58.5
60 6 41  65 8 26  69 8 8  71 4 -12
24 -27 78.5  35 -27 75.5  46 -25 68.5  56 -20 55  64 -16 37  68.5 -14 18  70 -13 0
27 -38 79.5  37 -40 73.5  47 -40 63.5  56 -38 49  63 -36 28  66 -34 8
12 -54 87.8  22 -54 84  33 -54 75.5  44 -55 63  53 -55 45  59.5 -54 22  62 -52 3
13 -62 87.3  21 -65 83.6  28 -68 77.5  36 -68 71.5  46 -70 57  54 -70 36  60 -67 13  60 -65 -4
14 -76 84.4  12 -86 82.5  24 -86 76.5  34 -86 68  45 -86 53  53 -81 32  57.5 -75.5 12
11 -103 87.5  20 -103 84  28 -101 75.5  37 -97.5 61  46 -92 43  11 -112 84  21 -112 78  30 -108.5 66.5  39 -102.5 50  47.5 -93.5 30  54 -84.5 11  56.5 -76 -4
10 -117 72  20 -115.5 64  30 -109 50  40 -99 32  46 -90 14  12 -114 45  25 -108 32  35 -100 16
60 -40 -14  62 -28 -32  54 -55 -20  50 -45 -52  30 -48 -78  50 -90 -30  40 -110 -40
66 -18 -34  71 2 -45  72 25 -48  56 -16 -74  60 12 -80  62 40 -74  38 -12 -93  34 20 -103  34 48 -100  54 66 -72  32 82 -82
73.5 45 -22  71 42 4  67 40 28  69 68 -26  63 69 6  57 91 -28  52 89 4  33 106.5 -24  29 105 8  31 104.5 -44  72 22 -10
"""
P_ = np.array(LM.split(), float).reshape(-1, 3)
def _slim(P):                                                  # his own jaw: longer, narrower towards the chin, with the full cheeks of a man of 24
    q = lambda v, a, b: (lambda t: t*t*(3-2*t))(np.clip((v-a)/(b-a), 0, 1)); x, y, z = P.T.copy(); f = q(z, -48, -8); s = 1-(.115*q(-y, 40, 84)+.085*q(-y, 92, 114))*f; z = z+1.6*np.exp(-((x-38)/14)**2-((y+46)/16)**2); return np.stack([x*s, y-5.5*q(-y, 80, 113)*q(z, -30, 10), z], 1)
P_ = _slim(P_); C0 = V(0, -4, -8)
def fit(P=P_, lam=2e-4, nth=361, nph=720):
    M = P[P[:, 0] > 0]*V(-1, 1, 1); Q = np.concatenate([P, M])-C0; r = length(Q); d = Q/r[:, None]
    K = lambda a, b: np.maximum(((a[:, None]-b[None])**2).sum(-1), 1e-12)**1.5 if len(a) <= 5000 else np.concatenate([K(a[i:i+5000], b) for i in range(0, len(a), 5000)])
    n = len(d); B = np.concatenate([np.ones((n, 1)), d], 1); A = np.block([[K(d, d)+lam*np.eye(n), B], [B.T, np.zeros((4, 4))]]); w = np.linalg.solve(A, np.concatenate([r, np.zeros(4)]))
    th = np.linspace(0, np.pi, nth); ph = np.linspace(-np.pi, np.pi, nph, endpoint=False); T, H = np.meshgrid(th, ph, indexing='ij'); D = np.stack([np.sin(T)*np.sin(H), np.cos(T), np.sin(T)*np.cos(H)], -1).reshape(-1, 3)
    R = (K(D, d)@w[:n]+np.concatenate([np.ones((len(D), 1)), D], 1)@w[n:]).reshape(nth, nph); gt = np.gradient(R, th, axis=0); gp = np.gradient(np.pad(R, ((0, 0), (1, 1)), 'wrap'), 2*np.pi/nph, axis=1)[:, 1:-1]/np.maximum(np.sin(T), .05); s = 1/np.sqrt(1+(gt/R)**2+(gp/R)**2)
    return np.pad(R, ((0, 0), (8, 8)), 'wrap')*1e-3, np.pad(s, ((0, 0), (8, 8)), 'wrap')
class _Fit: RC = SM = None
def _maps():                                                   # fitted on first use (two seconds), then kept for the next run
    import os, hashlib
    d = os.environ.get('HERO_CACHE') or '/tmp'; c = '%s/face_%s.npz' % (d, hashlib.md5(P_.tobytes()).hexdigest()[:10])
    try: z = np.load(c); R, S_ = z['a'], z['b']
    except Exception:
        R, S_ = fit()
        try: np.savez(f'{c}.{os.getpid()}.npz', a=R, b=S_); os.replace(f'{c}.{os.getpid()}.npz', c)
        except OSError: pass
    _Fit.RC, _Fit.SM = ndimage.spline_filter(R, order=3, mode='nearest'), S_
NT, NP = 361, 720
def base(p):                                                   # the head without lips, lids, nose tip and ears
    if _Fit.RC is None: _maps()
    q = p-C0*1e-3; r = np.maximum(length(q), 1e-6); th = np.arccos(np.clip(q[..., 1]/r, -1, 1))/np.pi*(NT-1); ph = (np.arctan2(q[..., 0], q[..., 2])+np.pi)/(2*np.pi)*NP+8; c = np.stack([th.ravel(), ph.ravel()])
    R = ndimage.map_coordinates(_Fit.RC, c, order=3, mode='nearest', prefilter=False).reshape(r.shape); s = ndimage.map_coordinates(_Fit.SM, c, order=1, mode='nearest').reshape(r.shape); return (r-R)*s
# ---- lips: raised between a border line and the parting line
cs = lambda x, y: CubicSpline(np.array(x)*1e-3, np.array(y)*1e-3, bc_type=((1, 0.), (2, 0.)))
MID = cs([0, 4, 9, 16, 22, 26.5], [-68.0, -67.5, -67.0, -67.3, -67.9, -68.0]); TOP = cs([0, 2.5, 6, 11, 18, 23, 26.5], [-61.1, -60.7, -60.0, -60.9, -63.4, -65.8, -67.4]); BOT = cs([0, 7, 13, 19, 23.5, 26.5], [-78.0, -77.6, -76.3, -73.7, -70.9, -68.6])
UPR = PchipInterpolator([-1, 0, .05, .16, .36, .62, .86, 1.0, 1.12, 1.5, 9], [.1, .1, .55, 1.4, 2.3, 2.3, 1.55, 1.0, .50, 0, 0]); LWR = PchipInterpolator([-1, 0, .05, .15, .36, .62, .84, 1.0, 1.2, 1.7, 9], [.1, .1, .9, 2.2, 3.7, 3.7, 2.4, 1.1, .1, 0, 0])
WIDEM = 1.10
def lipco(p):
    x = np.minimum(np.abs(p[..., 0])/WIDEM, .0275); y = p[..., 1]; m = MID(np.minimum(x, .0265)); u = (y-m)/np.maximum(TOP(np.minimum(x, .0265))-m, .0012); l = (m-y)/np.maximum(m-BOT(np.minimum(x, .0265)), .0012); return np.abs(p[..., 0])/WIDEM, y-m, u, l
def lips(p):
    x, dy, u, l = lipco(p); e = np.clip((.0272-x)/.0215, 0, 1); a = e*e*(3-2*e)*.55+.45*e; h = np.where(dy > 0, UPR(np.clip(u, 0, 8)), LWR(np.clip(l, 0, 8)))*.72e-3*a-.0017*np.exp(-(dy/.00080)**2)*np.sqrt(e); w = np.clip((p[..., 2]-.055)/.01, 0, 1); return h*w*np.clip((.0285-x)/.0025, 0, 1)-.0003*np.exp(-((x-.0272)**2+dy**2)/.0034**2)
# ---- eyes
EYE = V(.0318, .0000, .0572); ER = .0121
UPL = CubicSpline(np.array([-15.4, -13.2, -8, -1.5, 5, 10, 15.6])*1e-3, np.array([-1.8, 0, 2.2, 3.2, 3.0, 2.0, .6])*1e-3); LOL = CubicSpline(np.array([-15.4, -13.2, -7, 0, 6, 11, 15.6])*1e-3, np.array([-1.8, -2.7, -4.1, -4.8, -4.2, -2.3, 1.1])*1e-3)
def aperture(p):
    x, y = p[..., 0]-EYE[0], p[..., 1]-EYE[1]; xc = np.clip(x, -.0154, .0156); d = np.maximum(y-UPL(xc), LOL(xc)-y)*.9; d = np.maximum(d, np.maximum(x-.0156, -.0154-x)); return np.maximum(np.maximum(d, (ER-.0007)-length(p-EYE)), EYE[2]+.0030-.36*x-p[..., 2])
def lids(p): q = (p-EYE)/V(1.16, 1.0, 1.0); return np.maximum(length(q)-(ER+.0017), EYE[2]-p[..., 2])
def crease(p):                                                 # fold above the upper lid, soft line below the lower one
    x, y = p[..., 0]-EYE[0], p[..., 1]-EYE[1]; xc = np.clip(x, -.016, .018); w = np.clip((.020-np.abs(x-.001))/.007, 0, 1)*np.clip((p[..., 2]-.045)/.008, 0, 1); a = .0092-22*(xc+.001)**2-.02*xc; return w*(.0009*np.exp(-((y-a)/.0011)**2)-.0006*np.exp(-((y-a-.0028)/.0018)**2)+.0003*np.exp(-((y+.0084+.10*xc-14*xc**2)/.0022)**2)-.0002*np.exp(-((y+.0122+.10*xc-14*xc**2)/.0018)**2))
# ---- nose tip, wings, nostrils
NOSTRIL = ellipsoid((.0066, -.0437, .0935), (.0029, .0038, .0056), (.45, .45, 0))
def nose(f):
    f = sm(f, ellipsoid((0, -.0318, .0998), (.0072, .0074, .0082)), .0120); f = sm(f, ax(ellipsoid((.0108, -.0362, .0885), (.0048, .0062, .0100), (.10, .42, -.10))), .0060); f = sm(f, cone((0, -.0375, .1000), (0, -.0408, .0900), .0034, .0036), .0060)
    f = cut(f, ax(NOSTRIL), .0022); return f
# ---- ear, in its own frame: x out, y up, z forward
def ear():
    mm = lambda q: [(a*1e-3, b*1e-3, -c*1e-3) for a, b, c in q]; tube_ = lambda pts, r, n=5: (lambda P: union(*[cone(a, b, ra, rb) for a, b, ra, rb in zip(P[:-1], P[1:], np.linspace(r[0], r[1], len(P))[:-1], np.linspace(r[0], r[1], len(P))[1:])], k=.0012))(spline(mm(pts), n, False))
    helix = tube_([(1.0, 2, -1), (2.0, 5, -7), (3.0, 11, -10.5), (4.2, 20, -9.5), (6.2, 28, -4), (8.2, 31, 4), (10.0, 28, 11.5), (11.2, 19, 16.0), (11.0, 8, 16.6), (9.6, -4, 14.0), (7.6, -14, 10.2), (5.8, -21, 7.0)], (.0019, .0021)); anti = tube_([(5.0, -13, 2.5), (7.6, -7, 8.0), (8.6, 2, 10.2), (8.2, 11, 8.6), (6.8, 19, 4.0)], (.0020, .0018)); inf = tube_([(8.0, 9, 8.6), (5.6, 13, 2.0), (3.4, 13.5, -4)], (.0018, .0014), 4)
    out = poly(spline(np.array([(-10, 10), (-9, 21), (-3.5, 29), (4, 31.5), (12, 28.5), (16.5, 19), (17, 8), (14.2, -5), (10.2, -15), (7.5, -23), (3, -30), (-3, -31), (-7, -25), (-8, -14), (-8, -4)])*1e-3, 5))
    def sheet(p): b, y = -p[..., 2], p[..., 1]; mid = .0030+.42*b+3.0*np.maximum(b-.004, 0)**2*-1+.004*np.exp(-((y+.026)/.009)**2)*0; bowl = -.0052*np.exp(-(((b+.000)/.0078)**2+((y+.002)/.0098)**2)); d = np.abs(p[..., 0]-mid-bowl)-.0013; o = out(np.stack([b, y], -1)); return np.maximum(d, o)*.85
    lobe = ellipsoid((.0045, -.0245, -.0010), (.0030, .0075, .0072), (0, .35, 0)); trag = ellipsoid((.0042, -.0030, .0085), (.0026, .0052, .0040), (0, -.5, 0)); at = ellipsoid((.0052, -.0130, -.0020), (.0026, .0030, .0034))
    f = union(sheet, helix, anti, inf, k=.0016); f = union(f, lobe, trag, at, k=.0035); M = rot_m((-.20, .0, .02)); c = V(.0690, -.0105, -.0135); return near(lambda p: f((p-c)@M/.94)*.94, c+V(.006, 0, -.002), .044)
EAR = ear()
def head():
    f = lambda p: base(p)-lips(p); f = nose(f); g = lambda p: smin(f(p), lids(p), .0022+.0045*np.clip((EYE[1]-p[..., 1])/.006, 0, 1))+crease(p); g2 = lambda p: np.where(p[..., 2] > .040, g(p), f(p)); h = cut(g2, aperture, .0009); h = sm(h, EAR, .0045); return ax(h)
HEADF = head(); HEAD = lambda p: HEADF(p-HO)
_NK = ax(union(cone((0, 1.700, -.013), (0, 1.560, -.036), .0555, .0625), cone((.056, 1.728, -.018), (.013, 1.560, .026), .0110, .0095), cone((.034, 1.710, -.048), (.046, 1.570, -.056), .0200, .0265), ellipsoid((0, 1.637, .0285), (.0105, .0130, .0110)), k=.018))
_NK2 = ax(union(cone((0, 1.700, -.010), (0, 1.560, -.032), .0460, .0530), cone((.052, 1.728, -.018), (.012, 1.560, .026), .0105, .0090), cone((.028, 1.710, -.038), (.042, 1.570, -.047), .0170, .0225), ellipsoid((0, 1.632, .0265), (.0100, .0130, .0110)), k=.018))
def _neck(w): k = np.clip((w[..., 1]-1.606)/.030, 0, 1); k = k*k*(3-2*k); return _NK(w)*(1-k)+_NK2(w)*k      # slimmer than the first one, but it still ends on the same line inside the collar
SKINF = lambda p: smin(HEADF(p), _neck(p+HO), .015)             # head and bare neck in one skin, in head space; a collar hides where it ends

if __name__ == '__main__':
    import time; t = time.time(); v, f = mesh(HEADF, (-.105, -.135, -.125), (.105, .13, .125), .0016); print(len(v), time.time()-t, v.min(0), v.max(0))
    t = time.time(); v, f = mesh(BODY, (-.42, .03, -.22), (.42, 1.72, .20), .0065); print(len(v), time.time()-t, v.min(0), v.max(0))
