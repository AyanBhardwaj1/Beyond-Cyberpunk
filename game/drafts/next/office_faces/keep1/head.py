"""One human head, sculpted from surface landmarks. Millimetres: origin between the pupils, x = the person's left, y up, z forward.

LAND is a balanced adult face (about 190 points, one half). `fem` moves it from a man's to a woman's build, the other numbers of DEF move real points:
cheekbone, jaw angle, chin, bridge of the nose. One smooth surface is fitted through them; lids, lips, nose tip and ears are shaped on top.
Face(...).field is the finished shape. Keep the numbers small: faces look good because they stay near the middle.
"""
import numpy as np
from scipy.ndimage import map_coordinates, spline_filter
from scipy.interpolate import CubicSpline as CS, PchipInterpolator as PC
from figure import V, length, smin, union, cut, both, sphere, ellipsoid, cone, rot_m

LAND = """
0 114.5 -14  0 110 20  0 101 40  0 89 56  0 75 70.5  0 60 80  0 45 86  0 30 88.5  0 18 89.5  0 10 86
0 108 -46  0 93 -78  0 68 -100  0 40 -111  0 15 -111  0 -10 -104  0 -35 -90  0 -58 -78  0 -90 -72
0 5 85  0 -5 89.4  0 -14 94.6  0 -23 99.8  0 -31 103.5  0 -46 90  0 -54 89.5  0 -61 90  0 -67.5 88.5  0 -76 87.5  0 -85 84  0 -94 86.5  0 -103 88  0 -111 84.5  0 -117 75  0 -117 60  0 -114 40  0 -112 24
5 -5 86.5  5.5 -14 91.5  6.5 -23 96  11.5 -5 74.5  12.8 -14 78.5  14.5 -23 81.5  10 -33 93  17.2 -36 83.5  9 -45 88  18 -44 85  9 4 79
10 17 89.2  22 18 86.6  34 20 81  44 18 72.5  51 11 62  53.5 3 55
12 35 87.5  25 35 85.5  38 36 78.5  50 36 66  60 34 47  25 52 80.5  42 52 69  56 50 48  25 68 69.5  42 66 58  30 88 44  52 78 28
19 10 81  28 11 80.5  38 10.8 75.5  46 7.5 66
18 -1 67  24 1 64  32 0 62.5  40 0 61.5  46 1 59.5
22 -9 71  30 -10 69  40 -9.5 65.5  48 -7 60.5
21 -16 76.5  32 -17 74  43 -17 68.5  52 -13 58.5
60 6 41  65 8 26  69 8 8  71 4 -12
24 -27 78.5  35 -27 75.5  46 -25 68.5  56 -20 55  64 -16 37  68.5 -14 18  70 -13 0
27 -38 79.5  37 -40 73.5  47 -40 63.5  56 -38 49  63 -36 28  66 -34 8
12 -54 88.5  22 -54 84  33 -54 75.5  44 -55 63  53 -55 45  59.5 -54 22  62 -52 3
13 -62 88.5  21 -65 84  28 -68 77.5  36 -68 71.5  46 -70 57  54 -70 36  60 -67 13  60 -65 -4
14 -76 85  12 -86 82.5  24 -86 76.5  34 -86 68  45 -86 53  53 -81 32  57.5 -75.5 12
11 -103 87.5  20 -103 84  28 -101 75.5  37 -97.5 61  46 -92 43  11 -112 84  21 -112 78  30 -108.5 66.5  39 -102.5 50  47.5 -93.5 30  54 -84.5 11  56.5 -76 -4
10 -117 72  20 -115.5 64  30 -109 50  40 -99 32  46 -90 14  12 -114 45  25 -108 32  35 -100 16
60 -40 -14  62 -28 -32  54 -55 -20  50 -45 -52  30 -48 -78  50 -90 -30  40 -110 -40
66 -18 -34  71 2 -45  72 25 -48  56 -16 -74  60 12 -80  62 40 -74  38 -12 -93  34 20 -103  34 48 -100  54 66 -72  32 82 -82
73.5 45 -22  71 42 4  67 40 28  69 68 -26  63 69 6  57 91 -28  52 89 4  33 106.5 -24  29 105 8  31 104.5 -44  72 22 -10
"""
def landmarks(): return np.array(LAND.split(), float).reshape(-1, 3)
def bump(P, c, s, d):                                         # move the landmarks near c by d, fading over s
    w = np.exp(-(((P-V(*c))/V(*np.broadcast_to(s, 3)))**2).sum(-1))[:, None]; return P+w*V(*d)
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
gs = lambda x, s: np.exp(-(x/s)**2)

# Millimetres unless the default is 1 (then a factor). fem: 0 a man's build, 1 a woman's.
DEF = dict(fem=0., width=1., length=1., height=1., cheek=0., cheekout=0., jaw=0., jawdrop=0., chin=0., chinw=0., chindrop=0., brow=0., browdrop=0., fore=0., temple=0., full=0., orbit=0., hollow=0., mid=0.,
    nose=0., nosew=1., nosel=0., bridge=0., bridgew=1., tip=0., tipr=1., hump=0., flare=1., nostril=1., mouthw=25.5, upper=1., lower=1., lipz=1., bow=1., corner=2.2, mouthy=0., mouthz=0., philtrum=1.,
    ipd=31.8, eyew=1., eyeh=1., tilt=1.8, lid=0., lowlid=.55, crease=1., creasey=0., hood=0., bag=0., fold=0., epi=0., ear=1., earout=0., neck=1., adam=0., scm=1., soft=1., eyez=57.6)
EYER = 12.2; EYEX = 1.17                                       # the eyeball, and how much wider than round its front reads
C0 = V(0, -4, -8)

def woman(P, f):                                               # from a man's to a woman's bones
    P = P*V(1-.030*f, 1, 1-.022*f); y = P[:, 1]; P[:, 1] = np.where(y > 25, 25+(y-25)*(1-.030*f), np.where(y < -40, -40+(y+40)*(1-.115*f), y))
    for c, s, d in (((22, 17, 84), (26, 9, 16), (0, .6, -3.4)), ((0, 16, 88), (14, 11, 14), (0, 0, -2.6)), ((0, 54, 82), (46, 20, 34), (0, 0, 1.8)), ((57, -68, 8), (18, 24, 34), (-4.8, 3.0, 0)), ((44, -87, 45), (16, 18, 26), (-6.0, 1.0, 0)), ((25, -99, 74), (13, 14, 24), (-5.4, .8, -.6)), ((60, -14, 36), (15, 12, 30), (1.4, 0, .4)),
                    ((40, -30, 72), (15, 12, 18), (.2, .4, 2.4)), ((48, -58, 56), (13, 17, 24), (-1.6, 0, .2)), ((0, -88, 84), (30, 9, 16), (0, 0, 1.2)), ((32, 4, 68), (18, 8, 14), (0, 0, 1.0))): P = bump(P, c, s, V(*d)*f)
    return P

def fit(P, lam=2e-4, n=(361, 720)):
    """Smooth radius over the sphere of directions, through the landmarks."""
    P = np.concatenate([P, P[P[:, 0] > 0]*V(-1, 1, 1)])-C0; r = length(P); d = P/r[:, None]; m = len(d); B = np.concatenate([np.ones((m, 1)), d], 1)
    def ker(a, b): return np.maximum(2-2*a@b.T, 1e-12)**1.5
    A = np.block([[ker(d, d)+lam*np.eye(m), B], [B.T, np.zeros((4, 4))]]); w = np.linalg.solve(A, np.concatenate([r, np.zeros(4)])); th = np.linspace(0, np.pi, n[0]); ph = np.linspace(-np.pi, np.pi, n[1], endpoint=False); T, H = np.meshgrid(th, ph, indexing='ij'); D = np.stack([np.sin(T)*np.sin(H), np.cos(T), np.sin(T)*np.cos(H)], -1).reshape(-1, 3)
    R = np.concatenate([ker(D[i:i+40000], d)@w[:m]+w[m]+D[i:i+40000]@w[m+1:] for i in range(0, len(D), 40000)]).reshape(n); gt = np.gradient(R, th, axis=0); gp = np.gradient(np.pad(R, ((0, 0), (1, 1)), 'wrap'), 2*np.pi/n[1], axis=1)[:, 1:-1]/np.maximum(np.sin(T), .05); s = 1/np.sqrt(1+(gt/R)**2+(gp/R)**2)
    RC = spline_filter(np.pad(R, ((0, 0), (8, 8)), 'wrap'), order=3, mode='nearest').astype(np.float32); SM = np.pad(s, ((0, 0), (8, 8)), 'wrap').astype(np.float32)
    def f(p):
        q = p-C0; l = np.maximum(length(q), 1e-3); u = np.stack([(np.arccos(np.clip(q[..., 1]/l, -1, 1))/np.pi*(n[0]-1)).ravel(), ((np.arctan2(q[..., 0], q[..., 2])+np.pi)/(2*np.pi)*n[1]+8).ravel()])
        return (l-map_coordinates(RC, u, order=3, mode='nearest', prefilter=False).reshape(l.shape))*map_coordinates(SM, u, order=1, mode='nearest').reshape(l.shape)
    return f

def local(f, lo, hi, m=14.):                                   # f matters only inside a box; far away return a safe distance
    lo, hi = V(*lo), V(*hi)
    def g(p):
        d = length(np.maximum(np.maximum(lo-p, p-hi), 0)); r = d+m; i = d < m
        if i.any(): r = r.copy(); r[i] = f(p[i])
        return r
    return g

# the lids of a relaxed eye, x from the inner to the outer corner: the upper one covers the top of the iris (radius 5.85)
LX = np.array([-1, -.86, -.52, -.10, .32, .66, 1.]); UP_ = CS(LX, [0, 1.65, 3.55, 4.4, 4.15, 3.0, 0]); LO_ = CS(LX, [0, -1.0, -2.9, -4.55, -5.0, -3.5, 0])
UPR = PC([-1, 0, .05, .16, .36, .62, .86, 1.0, 1.12, 1.5, 9], [.1, .1, .55, 1.4, 2.4, 2.45, 1.65, 1.05, .50, 0, 0]); LWR = PC([-1, 0, .05, .15, .36, .62, .84, 1.0, 1.2, 1.7, 9], [.1, .1, .9, 2.2, 3.7, 3.7, 2.4, 1.1, .1, 0, 0])

class Face:
    """Everything about one face: the field, and the curves the shader, texture and rig need (lids, lips)."""
    def __init__(F, **k):
        c = F.c = {**DEF, **k}; P = woman(landmarks(), c['fem']); P[:, 0] *= c['width']; P[:, 2] = np.where(P[:, 2] < 0, P[:, 2]*c['length'], P[:, 2]); P[:, 1] = np.where(P[:, 1] > 30, 30+(P[:, 1]-30)*c['height'], P[:, 1])
        lo = 1-.115*c['fem']; ly = lambda y: -40+(y+40)*lo if y < -40 else y; F.ly = ly
        for a in ((c['cheekout'], (60, -14, 36), (16, 13, 34), (1, 0, .15)), (c['cheek'], (42, -26, 70), (17, 12, 18), (.15, .1, 1)), (c['hollow'], (50, -52, 52), (12, 14, 22), (-1, 0, -.3)), (c['jaw'], (57, ly(-72), 8), (18, 22, 34), (1, 0, 0)), (c['jawdrop'], (54, ly(-80), 10), (22, 18, 36), (0, -1, 0)),
                  (c['chin'], (0, ly(-104), 87), (26, 14, 20), (0, 0, 1)), (c['chinw'], (26, ly(-102), 72), (15, 14, 26), (1, 0, 0)), (c['chindrop'], (0, ly(-114), 72), (32, 18, 36), (0, -1, 0)), (c['brow'], (22, 18, 84), (30, 9, 16), (0, 0, 1)), (c['browdrop'], (30, 14, 80), (26, 8, 16), (0, -1, 0)),
                  (c['fore'], (0, 54, 82), (46, 22, 30), (0, 0, 1)), (c['temple'], (64, 30, 32), (14, 24, 26), (1, 0, 0)), (c['full'], (47, -52, 58), (18, 20, 26), (.7, 0, .7)), (c['orbit'], (32, 2, 66), (18, 9, 12), (0, 0, 1)), (c['mid'], (22, -40, 82), (22, 14, 16), (0, 0, 1)), (c['mouthz'], (0, ly(-64), 88), (24, 14, 16), (0, 0, 1))):
            if a[0]: P = bump(P, a[1], a[2], V(*a[3])*a[0])
        P = F.shape_nose(P); F.base = fit(P); F.E = V(c['ipd']*(1-.02*c['fem']), 0, c['eyez']-.6*c['fem']+c['orbit']*.6); F.MY = ly(-68.)+c['mouthy']; F.field = F.build()
    def shape_nose(F, P):
        c = F.c; f = c['fem']; x, y = np.abs(P[:, 0]), P[:, 1]; on = ss(24, 13, x)*ss(14, 2, y)*ss(-52, -44, y)*(P[:, 2] > 55); mid = ss(17, 6, x)*on; Q = P.copy()
        Q[:, 0] *= 1+(c['nosew']*(1-.10*f)-1)*on*ss(-6, -22, y)+(c['bridgew']*(1-.08*f)-1)*on*ss(-24, -8, y); Q[:, 2] += mid*((c['bridge']-1.6*f)*gs(y+2, 13)+(c['nose']-2.6*f)*gs(y+31, 15)+c['hump']*gs(y+13, 7.5)); Q[:, 1] += on*((c['tip']+1.6*f)*gs(y+33, 13)-c['nosel']*ss(-2, -30, y)); return Q
    @property
    def tipc(F): c = F.c; f = c['fem']; return V(0, -31.8+c['tip']+1.6*f-c['nosel'], 99.6+c['nose']-2.6*f)

    # ---- eyes: curves of the open lids in front view, x measured from the eye centre toward the temple
    def corners(F): w = F.c['eyew']; return -14.6*w, 14.9*w
    def lidline(F, x, up):
        c = F.c; w0, w1 = F.corners(); t = np.clip((x-w0)/(w1-w0), 0, 1); base = c['tilt']*(t-.5)-1.0*gs(t, .10); s = 2*t-1
        if up: return base+c['eyeh']*UP_(s)+c['lid']*np.sin(np.pi*t)-c['epi']*1.0*gs(t-.12, .16)
        return base+c['eyeh']*LO_(s)+c['lowlid']*np.sin(np.pi*t)
    def aperture(F, p):                                       # negative inside the opening
        x = p[..., 0]-F.E[0]; y = p[..., 1]-F.E[1]; w0, w1 = F.corners(); d = np.maximum(y-F.lidline(x, 1), F.lidline(x, 0)-y)*.86; return np.maximum(np.maximum(d, np.maximum(w0-x, x-w1)), F.sock(p))
    def sock(F, p): q = p-F.E; k = length(q/V(EYEX*11.9, 11.9, 11.8)); return np.maximum((1-k)*12.0, 3.0-q[..., 2])        # the wet floor the opening is cut down to
    # ---- mouth: the closed line and the two red borders
    def mouthline(F, x):
        c = F.c; a = np.abs(x)/c['mouthw']; return F.MY+.30-.55*gs(a, .16)*c['bow']+.50*gs(a-.38, .24)-.35*gs(a-.80, .18)+c['corner']*np.clip(a, 0, 1.15)**2.6
    def lipup(F, x):
        c = F.c; a = np.clip(np.abs(x)/c['mouthw'], 0, 1); return F.mouthline(x)+c['upper']*(1+.10*c['fem'])*7.9*np.power(np.maximum(1-a**1.75, 0), .90)*(1+.13*c['bow']*gs(a-.24, .13)-.09*c['bow']*gs(a, .09))
    def lipdn(F, x):
        c = F.c; a = np.clip(np.abs(x)/c['mouthw'], 0, 1); return F.mouthline(x)-c['lower']*(1+.06*c['fem'])*10.6*np.power(np.maximum(1-a**2.3, 0), .92)
    def liph(F, x, y):                                        # how far the lips stand out
        c = F.c; w = c['mouthw']; a = np.abs(x); m, u, d = F.mouthline(x), F.lipup(x), F.lipdn(x); dy = y-m; e = np.clip((w+.8-a)/(w*.80), 0, 1); e = e*e*(3-2*e)*.55+.45*e
        h = np.where(dy > 0, UPR(np.clip(dy/np.maximum(u-m, 1.2), 0, 8))*np.sqrt(c['upper'])*(1+.12*gs(a, 5)), LWR(np.clip(-dy/np.maximum(m-d, 1.2), 0, 8))*np.sqrt(c['lower']))*c['lipz']*(1+.10*c['fem'])*e
        return h*np.clip((w+2-a)/2.5, 0, 1)-1.5*gs(dy, .8)*np.sqrt(e)-1.15*gs(np.hypot((a-w-1.0)/3.6, dy/3.8), 1)
    def nose(F, f):                                           # tip, wings and nostrils on the landmark nose
        c = F.c; T = F.tipc; r = c['tipr']*(1-.08*c['fem']); w = c['nosew']*(1-.10*c['fem']); wing = V(11.0*w*c['flare'], T[1]-4.4, T[2]-11.4); F.nos = V(5.7*w, T[1]-13.2, T[2]-8.2)
        tip = local(ellipsoid(T-V(0, 0, .4), (7.2*r, 7.4*r, 8.0*r)), T-V(9, 9, 9), T+V(9, 9, 9), 20.); al = local(ellipsoid(wing, (4.7*w, 5.9, 9.6), (.10, .42, -.10)), wing-V(9, 9, 12), wing+V(9, 9, 12), 14.); col = local(cone((0, T[1]-6.6, T[2]-.2), (0, T[1]-12.2, T[2]-9.4), 3.4, 4.6), (-6, T[1]-18, T[2]-16), (6, T[1]-2, T[2]+5), 14.); n = c['nostril']; hole = local(ellipsoid(F.nos, (2.3*w*n, 3.0*n, 4.5), (.55, .25, 0)), F.nos-V(7, 7, 8), F.nos+V(7, 7, 8), 10.)
        return lambda p: -smin(-smin(smin(smin(f(p), tip(p), 13.), al(p), 7.5), col(p), 6.), hole(p), 2.2)
    def ear(F, s=1):
        c = F.c; e = c['ear']*.94*(1-.05*c['fem']); mm = lambda q: np.array([(a, b, -z) for a, b, z in q], float)
        def tb(q, r, n=4):
            q = mm(q); P = CS(np.linspace(0, 1, len(q)), q)(np.linspace(0, 1, (len(q)-1)*n+1)); R = np.linspace(r[0], r[1], len(P)); return union(*[cone(a, b, x, y) for a, b, x, y in zip(P[:-1], P[1:], R[:-1], R[1:])], k=1.2)
        hel = tb([(1.0, 2, -1), (2.0, 5, -7), (3.0, 11, -10.5), (4.2, 20, -9.5), (6.2, 28, -4), (8.2, 31, 4), (10.0, 28, 11.5), (11.2, 19, 16.0), (11.0, 8, 16.6), (9.6, -4, 14.0), (7.6, -14, 10.2), (5.8, -21, 7.0)], (1.9, 2.1), 3); an = tb([(5.0, -13, 2.5), (7.6, -7, 8.0), (8.6, 2, 10.2), (8.2, 11, 8.6), (6.8, 19, 4.0)], (2.0, 1.8), 3)
        def sheet(p):
            b, y = -p[..., 2], p[..., 1]; mid = 3.0+.42*b-.003*np.maximum(b-4, 0)**2-5.2*np.exp(-((b/7.8)**2+((y+2)/9.8)**2)); o = length(np.stack([(b-4-.10*y)/13.2, (y-1.5)/30.5], -1)); return np.maximum(np.abs(p[..., 0]-mid)-1.3, (o-1)*12.5)*.85
        f = union(sheet, hel, an, k=1.7); f = union(f, ellipsoid((4.5, -24.5, -1), (3.0, 7.5, 7.0), (0, .35, 0)), ellipsoid((4.2, -3, 8.5), (2.6, 5.2, 4.0), (0, -.5, 0)), ellipsoid((5.2, -13, -2), (2.6, 3.0, 3.4)), k=3.5); M = rot_m((-.20, c['earout'], .02)); o = V(69.*c['width']*(1-.03*c['fem']), -10.5, -13.5); return lambda p: f(((p*V(s, 1, 1)-o)@M)/e)*e
    def neckf(F):
        c = F.c; f = c['fem']; n = c['neck']*(1-.185*f); m = c['scm']; X = lambda g: (lambda p: g(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)))
        col = union(cone((0, -40, -26), (0, -125, -30), 55*n, 54*n), cone((0, -125, -30), (0, -235, -48), 54*n, 62*n), k=10)
        sc = X(union(cone((58*n, -38, -28), (41*n, -110, -8), 10, 9*m), cone((41*n, -110, -8), (11, -203, 8), 9*m, 6*m), k=10)); tr = X(union(cone((24, -40, -62), (44*n, -150, -56), 18, 20), cone((44*n, -150, -56), (120, -205, -58), 20, 22), k=22))
        lar = union(ellipsoid((0, -146, 15*n+c['adam']), (10, 13, 9)), cone((0, -118, 8), (0, -200, -2), 14, 13), k=12); clav = X(cone((10, -207, 6), (150, -192, -30), 7.5, 7)); return union(col, sc, tr, lar, clav, ellipsoid((0, -290, -45), (150, 100, 66)), k=16.)
    def build(F):
        c = F.c; ears = [local(F.ear(s), (min(s*60, s*105), -50, -48), (max(s*60, s*105), 34, 12)) for s in (1, -1)]; neck = local(F.neckf(), (-210, -400, -130), (210, -18, 60), 30.); my = F.MY
        def skin(p):                                          # soft modelling as a height over the surface: tear trough, folds, philtrum, chin
            x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; front = ss(20, 50, z); X = x-F.E[0]; Y = y-F.E[1]
            h = c['bag']*1.5*gs((Y+10.5+.010*X*X)/3.6, 1)*gs(X/13, 1)-(.35+c['bag'])*gs((Y+14.5-.10*X+.012*X*X)/3.2, 1)*ss(17, 2, X)*ss(-17, -8, X); fx = 19+(-34-y)*.46
            h += (c['fold']+.18)*(-1.4*gs(x-fx-.5, 2.4)+1.3*gs(x-fx-8, 7))*ss(my-8, my+6, y)*ss(-32, -41, y); h += c['philtrum']*(.55*gs(x-4.4, 2.0)-.60*gs(x, 2.6))*ss(F.tipc[1]-13, F.tipc[1]-18, y)*ss(my+5, my+10, y); h += -.9*gs(x/15, 1)*gs((y-my+17.5)/4.4, 1)
            d = F.base(p)-h*front; near = (np.abs(y-my) < 26) & (x < 40) & (z > 40)
            if near.any(): d = d.copy(); d[near] -= F.liph(x[near], y[near])*ss(55, 65, z[near])
            return d
        noseF = F.nose(skin)
        def f(p):
            x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; X = x-F.E[0]; Y = y-F.E[1]; q = np.stack([x, y, z], -1); d = noseF(q); e = (np.abs(X) < 30) & (np.abs(Y) < 26) & (z > 30)
            if e.any():                                       # lids over the eyeball, the crease above, then the opening
                q = q[e]; Xe, Ye = X[e], Y[e]; ln = (length((q-F.E)/V(1.18, 1.02, 1.0))-(EYER+2.0))*.95; de = smin(d[e], ln, 2.4+3.6*ss(2, -5, Ye)); lu = F.lidline(Xe, 1); cr = lu+4.0+1.2*c['crease']+c['creasey']; w = ss(-17.5, -9, Xe)*ss(20, 10, Xe)
                de = de+w*(.95*c['crease']*gs((Ye-cr)/1.3, 1)-.65*gs((Ye-cr-3.2)/2.4, 1))-c['hood']*2.6*gs((Ye-cr-3.0+.10*Xe)/3.4, 1)*ss(-16, 4, Xe)*ss(26, 14, Xe)+.25*gs((Ye-F.lidline(Xe, 0)+4.6)/1.8, 1)*w
                if c['epi']: de = de-c['epi']*2.0*gs(np.hypot((Xe+14.5)/4.2, (Ye-.4)/5.0), 1)
                d = d.copy(); d[e] = -smin(-de, F.aperture(q), 1.1)
            d = smin(d, neck(p), 18*c['soft'])
            for g in ears: d = smin(d, g(p), 5.)
            return d
        return f
