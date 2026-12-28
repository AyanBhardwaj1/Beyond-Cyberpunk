"""Believable people out of distance fields: skull, face, ears, neck, hands, boots and cloth folds. Used by choir.py and civilian.py.

Heads are drawn in their own space: metres, origin between the ears at eye height, x = left, y = up, z = forward. Crown +.116, chin -.116.
"""
from rig import *

def pair(f): return lambda p: f(np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1))
def curve(pts, r, k=.004):
    """A bent tapering rod: union of cones through pts with radii r."""
    r = np.broadcast_to(r, len(pts)); return union(*[cone(pts[i], pts[i+1], r[i], r[i+1]) for i in range(len(pts)-1)], k=k)
def dist(pts): return curve(pts, 0., k=.0015)
def seat(f, pts, off=0.): return [V(*q) for q in onface(f, pts, off)]
def groove(f, line, depth, width):
    """Press a soft crease of the given depth along a line."""
    d = dist(line); return lambda p: f(p)+depth*np.exp(-(np.maximum(d(p), 0)/width)**2)
def near(f, g, r):
    """Evaluate the costly f only where g < r, use g elsewhere."""
    def h(p): d = g(p); m = d < r; o = d.copy(); o[m] = f(p[m]); return o
    return h

def onface(f, pts, off=0., z0=.14, z1=-.02):
    """Seat (x, y) points on the front of f, so features follow whatever skull they are given."""
    z = np.linspace(z0, z1, 641); out = []
    for x, y in pts: d = f(np.stack([np.full(641, x), np.full(641, y), z], -1)); k = np.argmax(d < 0); out.append((x, y, z[k]+off))
    return out

FACE = dict(jaw=1., chin=1., cheek=1., brow=1., nose=1., nosew=1., hook=0., lips=1., lid=1., fat=0., age=0., long=0., ear=1., neck=1.)
EYE_R = .0121
def eye_c(c): return V(.0318, 0, .0665)
def lid_shape(c):
    o = c['lid']; return spline([(-.0142, -.0022), (-.0142, -.0022), (-.0090, .0026*o), (-.001, .0046*o), (.0078, .0038*o), (.0146, .0008), (.0146, .0008), (.0090, -.0034), (.0005, -.0048), (-.0085, -.0040)], 5)

def head(c):
    """Returns the skin distance field in head space."""
    c = {**FACE, **c}; j, ck, br, ns, nw, lp, ag, ft = c['jaw'], c['cheek'], c['brow'], c['nose'], c['nosew'], c['lips'], c['age'], c['fat']; L = c['long']      # long: extra length below the nose
    dn = lambda y: y-L*np.clip((-.035-y)/.08, 0, 1)
    # skull
    skull = union(ellipsoid((0, .029, -.004), (.0745, .079, .0945)), ellipsoid((0, .040, .036), (.0585, .050, .053)), ellipsoid((0, .000, .018), (.0660, .060, .062)), k=.03)
    muzzle = union(ellipsoid((0, dn(-.052), .052), (.034, .040, .042)), ellipsoid((0, dn(-.068), .0685), (.0275, .026, .0275)), k=.02)
    jawl = pair(union(cone((.0600*j, -.012, .004), (.0500*j, dn(-.070), .012), .0105, .0118), cone((.0500*j, dn(-.070), .012), (.017*c['chin'], dn(-.1030), .072), .0118, .0122), ellipsoid((.044*j, dn(-.056), .030), (.0150+.007*ft, .032, .034)), k=.022))
    chin = union(ellipsoid((0, dn(-.1005), .0775), (.0180*c['chin'], .0135, .0145)), pair(sphere((.0095*c['chin'], dn(-.1040), .0800), .0090)), k=.010); floor = ellipsoid((0, dn(-.080), .030), (.040*j, .020, .050))
    cheek = pair(union(cone((.0665*ck, -.0105, .018), (.0555*ck, -.0170, .0465), .0076, .0104), cone((.0555*ck, -.0170, .0465), (.0385*ck, -.0265, .0655), .0110, .0122), ellipsoid((.038, dn(-.048), .046), (.0125+.010*ft, .022, .021+.007*ft)), k=.018))
    browr = union(pair(cone((.0125, .0145, .0850), (.0440, .0180, .0665), .0078*br, .0072*br)), sphere((0, .0140, .0845), .0088*br), k=.012)
    f = union(skull, muzzle, jawl, chin, floor, cheek, k=.026); f = union(f, browr, k=.014)
    # neck: column, the two straps from behind the ear to the breastbone, nape muscles, larynx
    nk = c['neck']; neck = union(cone((0, -.045, -.020), (0, -.200, -.044), .0465*nk, .0530*nk), pair(cone((.0545, -.038, -.022), (.0140, -.200, .0120), .0100*nk, .0095*nk)), pair(cone((.018, -.012, -.066), (.030, -.200, -.066), .0190*nk, .0290*nk)), cone((0, -.082, .046), (0, -.128, .014), .0200, .0200*nk), pair(cone((.036, -.120, -.050), (.075, -.205, -.055), .020*nk, .030*nk)), k=.018); f = union(f, union(neck, ellipsoid((0, -.1300, .0265+.022*(nk-1)), (.0085, .0130, .0100)), k=.018), k=.018)
    # sockets and temples
    f = cut(f, pair(ellipsoid((.0335, -.0015, .0935), (.0200, .0140, .0258), (0, .22, 0))), .012); f = cut(f, pair(ellipsoid((.0825, .022, .046), (.012, .024, .024))), .02)
    if ag: f = union(f, pair(ellipsoid((.0335, -.0140, .0735), (.0125, .0050, .0050))), k=.006); f = groove(f, [(.020, -.0150, .080), (.033, -.0205, .080), (.046, -.0150, .070)], .0013*ag, .0030); f = groove(f, [(-.020, -.0150, .080), (-.033, -.0205, .080), (-.046, -.0150, .070)], .0013*ag, .0030)
    # eyelids: a shell around the ball with an almond opening, folded over at the top
    e = eye_c(c); al = poly(lid_shape(c)); shell = grow(sphere(e, EYE_R), .0018); al2 = lambda p: al(np.stack([(p[..., 0]-e[0])+p[..., 1]*.04, p[..., 1]-.05*(p[..., 0]-e[0])], -1))
    f = union(f, pair(lambda p: np.maximum(np.maximum(shell(p), -al2(p)+.0002), e[2]-.002-p[..., 2])), k=.0050); lidline = [(e[0]-.0135, .0030, .0765), (e[0]-.006, .0084, .0800), (e[0]+.003, .0096, .0798), (e[0]+.0115, .0072, .0760), (e[0]+.0172, .0022, .0700)]
    f = groove(f, lidline, .0017, .0015); f = groove(f, [(-x, y, z) for x, y, z in lidline], .0017, .0015); f = cut(f, pair(lambda p: np.maximum(al2(p), .064-p[..., 2])), .0009)
    # nose
    t = V(0, -.0350, .1090+.012*(ns-1)); hk = c['hook']
    nose = union(cone((0, .0125, .0865), (0, -.008, .0945+.004*hk), .0052*nw, .0056*nw), cone((0, -.008, .0945+.004*hk), t+V(0, .004, -.0025), .0056*nw, .0070*nw), ellipsoid(t, (.0088*nw, .0072, .0078)), pair(ellipsoid(t+V(.0058*nw, .0000, -.0018), (.0056, .0058, .0060))), cone((0, -.0135, .0820), (0, -.0390, .0885), .0105*nw, .0135*nw), k=.0075)
    nose = union(nose, pair(ellipsoid((.0132*nw, -.0392, .0952), (.0058, .0068, .0096), (.25, .30, -.12))), k=.0030); nose = union(nose, cone((0, -.0448, .0910), (0, -.0418, .1055), .0036, .0040), k=.003)
    f = union(f, nose, k=.0072); f = cut(f, pair(ellipsoid((.0070*nw, -.0474, .0990), (.0036, .0046, .0062), (.30, 0, .35))), .0016); al_ = lambda s: [(s*.0175*nw, -.0330, .088), (s*.0196*nw, -.0392, .086), (s*.0172*nw, -.0455, .088)]; f = groove(groove(f, al_(1), .0013, .0017), al_(-1), .0013, .0017)
    # mouth, seated on the muzzle
    y0 = dn(-.0685); g = f; P = lambda *q, o=0.: [V(*r) for r in onface(g, q, o)]; u0, u1, u2 = P((0, y0+.0038), (.0058, y0+.0052), (.0250, y0+.0006), o=-.0012); l0, l1, l2 = P((0, y0-.0050), (.0110, y0-.0044), (.0238, y0-.0008), o=-.0014)
    up = union(cone(u0, u1, .0044*lp, .0044*lp), cone(u1, u2, .0044*lp, .0016), k=.003); lo = union(cone(l0, l1, .0056*lp, .0050*lp), cone(l1, l2, .0050*lp, .0014), k=.003); f = union(f, pair(up), k=.0032); f = union(f, pair(lo), k=.0036); g = f
    f = groove(f, P((-.0262, y0-.0006), (-.0190, y0-.0002), (-.0110, y0+.0003), (-.0040, y0+.0012), (0, y0+.0002), (.0040, y0+.0012), (.0110, y0+.0003), (.0190, y0-.0002), (.0262, y0-.0006)), .0034, .0012); f = groove(f, P((0, -.0515), (0, y0+.0100)), .0011, .0021); f = groove(f, P((-.013, y0-.0150), (0, y0-.0165), (.013, y0-.0150)), .0021, .0048)
    for s in (1, -1): f = groove(f, P((s*.0205, -.0400), (s*.0285, dn(-.0545)), (s*.0320, y0-.0040)), .0006+.0018*ag, .0028)
    if ag:
        for y, w in ((.036, .030), (.047, .034), (.058, .028)): f = groove(f, P((-w, y-.002), (0, y), (w, y-.002)), .0008*ag, .0018)
        for s in (1, -1): f = groove(f, P((s*.0040, .010), (s*.0055, .023)), .0012*ag, .0016); f = groove(f, P((s*.050, .004), (s*.057, .009)), .0009*ag, .0014); f = groove(f, P((s*.0505, -.002), (s*.058, -.004)), .0009*ag, .0014)
    es = c['ear']; return union(f, pair(lambda p: ear((p-V(.0685*max(1, .5+.5*j), -.0065, -.0080))/es)*es), k=.0055)

EAR_R = rot_m((.12, .38, .06))
def _ear():
    """A left ear around its canal. Local x = out from the head, y = up, z = forward."""
    helix = curve([(.004, .000, .010), (.0085, .010, .0145), (.0115, .0225, .0110), (.0130, .0305, -.0005), (.0140, .0285, -.0125), (.0145, .0170, -.0195), (.0135, .0030, -.0190), (.0110, -.0110, -.0140), (.0085, -.0215, -.0060)], [.0026, .0028, .0029, .0030, .0031, .0030, .0028, .0027, .0032], .003)
    plate_ = ellipsoid((.0075, .0050, -.0040), (.0042, .0290, .0180), (0, 0, 0)); lobe = ellipsoid((.0070, -.0265, -.0010), (.0036, .0090, .0068)); anti = curve([(.0125, .0190, -.0050), (.0128, .0060, -.0115), (.0115, -.0080, -.0085), (.0095, -.0145, .0010)], [.0030, .0030, .0026, .0024], .003); tragus = ellipsoid((.0085, -.0020, .0090), (.0034, .0062, .0032))
    f = union(plate_, helix, lobe, k=.0045); f = union(f, anti, k=.003); f = cut(f, ellipsoid((.0150, -.0030, .0000), (.0085, .0120, .0072)), .003); f = cut(f, curve([(.0150, .0235, .0020), (.0165, .0190, -.0125), (.0160, .0030, -.0150)], .0022, .003), .003); return union(f, tragus, k=.003)
EAR = _ear(); ear = lambda q: EAR(q@EAR_R)
def eyes(F, H, c, mats, bone='head', side=(1, -1), look=(0, 0), seg=(14, 14, 10)):
    """Eyeball, iris and pupil as separate little caps, so flat palette colours still read as an eye. H maps head space to the world."""
    white, iris, pupil = mats; e = eye_c(c)
    for s in side:
        g = V(np.sin(look[0]), np.sin(look[1]), 1); g /= np.linalg.norm(g); u = np.cross((0, 1, 0), g); u /= np.linalg.norm(u); w = np.cross(g, u); o = e*V(s, 1, 1)
        for m, a0, a1, lift, n in ((white, .42, 1.25, 0, seg[0]), (iris, .19, .44, .00010, seg[1]), (pupil, 0, .20, .00020, seg[2])):
            v, t, nn = [], [], []; A = [a0, (a0+a1)/2, a1] if m == white else [a0, a1] if a0 else [a1]
            for a in A: v += [o+(u*np.cos(b)*np.sin(a)+w*np.sin(b)*np.sin(a)+g*np.cos(a))*(EYE_R+lift) for b in np.arange(n)*2*np.pi/n]
            for i in range(len(A)-1): t += [q for k in range(n) for q in ((i*n+k, (i+1)*n+k, (i+1)*n+(k+1) % n), (i*n+k, (i+1)*n+(k+1) % n, i*n+(k+1) % n))]
            if not a0: v.append(o+g*(EYE_R+lift)); t += [(n, k, (k+1) % n) for k in range(n)]
            v = np.array(v); nn = (v-o)/length(v-o)[:, None]; F.put(H(v), orient(v, np.array(t), nn), nn, m, bone, name='eye')
def face_regions(H_inv, c, counts):
    """Triangle budgets by area: 0 rest, 1 face, 2 eyes, nose and lips, 3 ears."""
    def lab(v):
        p = H_inv(v); ax = np.abs(p[:, 0]); L = np.zeros(len(p)); y0 = -.0672-c.get('long', 0)*.4
        L[(p[:, 2] > .035) & (p[:, 1] > -.125) & (p[:, 1] < .045)] = 1; L[((np.abs(ax-.032) < .0185) & (np.abs(p[:, 1]-.001) < .0135) & (p[:, 2] > .055)) | ((ax < .021) & (p[:, 1] > -.053) & (p[:, 1] < -.022) & (p[:, 2] > .078)) | ((ax < .027) & (np.abs(p[:, 1]-y0) < .0125) & (p[:, 2] > .07))] = 2; L[(ax > .0665) & (np.abs(p[:, 1]+.010) < .040) & (np.abs(p[:, 2]+.010) < .032)] = 3; return L
    return lab, counts

def lashes(F, H, f, c, m, w=.0016, bone='head'):
    """A dark line along each upper lid, and the lid's own shape seen from any distance."""
    e = eye_c(c); q = lid_shape(c); q = q[:int(len(q)*.55)]; q = q[(q[:, 0] > -.0138) & (q[:, 0] < .0144)]; pts = onface(f, [(e[0]+x, y+.0010) for x, y in q[::2]], .0002); P = np.array(pts); n = normals(f, P)*.6+V(0, -.25, .8); n /= length(n)[:, None]
    for s in (1, -1): F.ribbon(H(P*V(s, 1, 1)), n*V(s, 1, 1), w*2, .0004, m, bone, name='lash')
def browpiece(f, c, thick=1., arch=.003):
    P = spline([(.0125, .0135), (.0125, .0135+.0062*thick), (.0290, .0175+.0050*thick+arch), (.0400, .0165+.0030*thick+arch), (.0490, .0125), (.0490, .0115), (.0390, .0150+arch), (.0280, .0140+arch*.6)], 4); g = poly(P); band = pair(lambda p: g(p[..., :2])); return both(both(grow(f, .0014), band, .0012), lambda p: .03-p[..., 2], .002)
def hair_edge(rows):
    """Hairline height as a function of depth: rows of (z, y)."""
    z, y = np.array(sorted(rows), float).T; return lambda p: np.interp(p[..., 2], z, y)-p[..., 1]
SHORT = [(-.12, -.056), (-.075, -.056), (-.050, -.036), (-.033, -.012), (-.024, .012), (-.010, .0185), (.006, .0135), (.014, -.004), (.022, -.004), (.030, .018), (.046, .034), (.058, .052), (.075, .062), (.12, .066)]

# ---------------------------------------------------------------- hands. Local x = thumb side, y = down the fingers, z = out of the palm. Left hand.
ROD = V(0, .078, .0255)          # where a held rod crosses the palm; it runs along x
def hand(grip=None, scale=1., curl=1., thick=1.):
    """grip = radius of the rod held, or None for a relaxed hand."""
    f = [cone((0, -.034, 0), (0, .004, 0), .0262*thick, .0268*thick), rbox((.001, .048, -.002), (.0395*thick, .042, .0140*thick), .0135), ellipsoid((.0225, .034, .0105), (.0185, .029, .0140*thick)), ellipsoid((-.0225, .040, .0085), (.0155, .034, .0120*thick)), ellipsoid((.002, .076, .0060), (.034, .012, .0100))]; fing, joints_, nails, chain = [], [], [], []
    for i in range(4):
        x = (.0300, .0102, -.0097, -.0282)[i]*(.6+.4*thick); L = (.075, .083, .078, .062)[i]; r = (.0098, .0101, .0097, .0087)[i]*thick; a = V(x, .0855-(.001, -.0025, .0005, .0070)[i], -.0035); d0 = x*(.55 if grip is None else .0); q = [a]
        ang = [(.18, .26, .34, .44)[i]*curl*(1+.9*j) for j in range(3)] if grip is None else [1.22-.02*i, 2.62, 3.75]
        for l, an_ in zip((.46, .31, .23), ang): d = V(d0*np.cos(an_), np.cos(an_), np.sin(an_)); q.append(q[-1]+d/np.linalg.norm(d)*L*l*(1 if grip is None else .80+grip*7))
        chain.append(q); fing.append(union(cone(q[0]-V(0, .018, 0), q[1], r*1.02, r*.95), cone(q[1], q[2], r*.94, r*.86), cone(q[2], q[3], r*.87, r*.74), sphere(q[1]-V(0, 0, .0006), r*1.05), sphere(q[2], r*.95), k=.0030)); joints_.append(sphere(q[0]+V(0, .001, -.0050), r*.80))
        t = q[3]-q[2]; t /= np.linalg.norm(t); b = np.cross((1, 0, 0), t); nails.append((q[3]-t*.0005-b*(-r*.60), t, b, r)); f.append(cone(V(x*.45, .012, -.0125), V(x, .078, -.0125), .0022, .0030))
    if grip is None: th = [V(.0250, .014, .008), V(.0450, .044, .0195), V(.0520, .073, .0255), V(.0500, .0955, .0310)]
    else: th = [V(.0250, .014, .009), V(.0430, .044, .0270), V(.0330, .0690, .0270+grip*1.9), V(.0110, .0860, .0290+grip*2.1)]
    thumb = union(cone(th[0], th[1], .0165*thick, .0130*thick), cone(th[1], th[2], .0118*thick, .0110*thick), cone(th[2], th[3], .0112*thick, .0086*thick), sphere(th[1], .0128*thick), sphere(th[2], .0114*thick), k=.005)
    base = union(*f, k=.013); base = union(base, *joints_, k=.006); g = union(union(*fing, k=.0006), thumb, k=.0012 if grip else .0008); g = union(base, g, k=.0065); h = lambda p: g(p/scale)*scale; h.fingers = [[v*scale for v in c] for c in chain+[th]]; return h
def hand_frame(J, n='L', lean=-.10):
    """World axes of a hand hanging from its forearm, palm towards the thigh."""
    y = J['hand'+n]-J['fore'+n]; y = y/np.linalg.norm(y)+V(0, 0, lean); y /= np.linalg.norm(y); x = V(0, 0, 1)-y*y[2]; x /= np.linalg.norm(x); z = np.cross(x, y); return np.stack([x, y, z if n == 'L' else z], 1)
def put_hand(F, J, f, m, budget, extra=.0, scale=1., w=None, step=.0022, reach=.215):
    R = hand_frame(J); o = J['handL']; g = lambda p: f((p-o)@R); c = o+R@V(.006, .06, .012)*scale; h = V(.09, .13, .09)*scale; F.add('hand', g, m, (c-h, c+h), step, budget, w or {'handL': 1}, mirror=True, hard=False); return g, R, o

# ---------------------------------------------------------------- cloth
def puff(u, sharp=3.): return -np.abs(2*(u-np.floor(u))-1)**sharp          # 0 on the crown of a channel, -1 in the stitching
def ridge(x): return (1-np.abs(np.sin(x)))**1.6
def along(a, b, c):
    """Distance down a bent limb a-b-c, continuous through the joint, plus the angle around it (0 = front)."""
    u, v = b-a, c-b; Lu, Lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u/Lu, v/Lv; m = u+v; F1, F2 = Frame(a, b, (0, 0, 1), 1.), Frame(b, c, (0, 0, 1), 1.)
    def g(p): low = (p-b)@m > 0; s = np.where(low, Lu+(p-b)@v, (p-a)@u); w = np.where(low, F2.uv(p)[..., 0], F1.uv(p)[..., 0]); return s, w
    return g, Lu, Lv
def bunch(s, w, at, width, amp, freq, inner=0., slant=.8, phase=0.):
    """Cloth folds gathered around a joint: deepest on the inside of the bend, slanting as they wrap."""
    return amp*np.exp(-((s-at)/width)**2)*(.35+.65*(.5+.5*np.cos(w-inner)))*ridge(freq*s+slant*np.sin(w+.7)+phase+.35*np.sin(3.1*w+s*40))
def boot(J, leg, w=1., shaft=.26, straps=(), sole=.020, toe=1., ease=.013):
    """A buckled leather boot on the left leg. leg = the calf's distance field. Returns (upper, sole outline)."""
    a, t = J['footL'], J['toeL']; x, z, tz, k = a[0], a[2], t[2], w
    P = spline([(x-.0235*k, z-.050*k), (x-.012*k, z-.069*k), (x+.008*k, z-.070*k), (x+.0255*k, z-.052*k), (x+.0280*k, z+.010), (x+.0350*k, tz-.040), (x+.0440*k, tz+.010), (x+.0400*k, tz+.050*toe), (x+.020*k, tz+.076*toe), (x-.004*k, tz+.072*toe), (x-.0220*k, tz+.046*toe), (x-.0290*k, tz+.008), (x-.0205*k, tz-.050), (x-.0215*k, z+.010)], 4); g = poly(P); q = lambda p: g(p[..., [0, 2]])
    foot = union(cone((x+.001, a[1]+.035, z-.002), (x+.001, a[1]-.012, z-.006), .0415*k, .0400*k), ellipsoid((x+.001, .056, z-.026*k), (.0335*k, .054, .043*k)), cone((x+.001, a[1]+.006, z+.012), (x+.007, .052, tz-.028), .0375*k, .0300*k), ellipsoid((x+.006, .046, tz-.040), (.0365*k, .046, .070*k)), ellipsoid((x+.010*k, .042, tz+.020), (.0400*k, .0335, .054*k)), k=.022)
    up = union(foot, both(grow(leg, ease), lambda p: np.maximum(p[..., 1]-shaft-.012*np.cos(np.arctan2(p[..., 0]-x, p[..., 2]-z)), .085-p[..., 1]), .004), k=.022); up = both(up, lambda p: q(p)-.0005, .008)
    def f(p):
        y, zz = p[..., 1], p[..., 2]; d = up(p); d = d+.0030*np.exp(-((zz-(tz-.014))/.022)**2)*ridge(zz*125+y*70)*S(y, .022, .045)+.0034*np.exp(-((y-a[1]-.012)/.034)**2)*ridge(y*120+zz*34+p[..., 0]*20)
        for y0, sl in straps: d = d-.0036*np.clip(1.5-np.abs(y-y0-sl*(zz-z))/.0052, 0, 1)
        return d-.0026*np.clip((.0305-y)/.003, 0, 1)      # welt
    return f, P
def sole_mesh(P, z, tz, k, h=.020):
    """The sole as a clean strip: welt, side wall with a heel step and toe spring, and a flat tread."""
    i = np.linspace(0, len(P), 26, endpoint=False).astype(int); P = P[i]; n = len(P); c = P.mean(0); lift = lambda q, s: .0125*S(q[:, 1], tz+.018, tz+.085)*s; heel = lambda q: .0060*((q[:, 1] > z+.018*k) & (q[:, 1] < tz-.026)); rows = []
    for g, y, s in ((-.0015, h+.0035, 1.), (.0032, h+.0015, 1.), (.0036, .0030, 1.), (.0010, .0004, 1.), (.0010, .0004, 1.)): D = P-c; q = P+D/length(D)[:, None]*g; rows.append(np.stack([q[:, 0], np.where(y < .01, y+heel(q), y)+lift(q, s), q[:, 1]], 1))
    v = [*np.concatenate(rows[:2]), *np.concatenate(rows[1:3]), *np.concatenate(rows[2:4]), *rows[4], V(c[0], .0024, c[1])]; v = np.array(v); t = []; out = np.concatenate([(P-c)/length(P-c)[:, None]]*2); w3 = lambda o, y: np.stack([out[:, 0]*o, np.full(2*n, y), out[:, 1]*o], 1)
    for j in range(3): t += [q for i in range(n) for q in ((j*2*n+i, j*2*n+(i+1) % n, (j*2+1)*n+(i+1) % n), (j*2*n+i, (j*2+1)*n+(i+1) % n, (j*2+1)*n+i))]
    b = 6*n; t += [(b+i, b+(i+1) % n, b+n) for i in range(n)]; N = np.concatenate([w3(.5, .85), w3(1., .05), w3(.75, -.66), np.tile(V(0, -1, 0), (n+1, 1))]); N /= length(N)[:, None]; return v, orient(v, np.array(t), N), N
def box_mesh(o, h, R=np.eye(3)):
    """Six flat faces: 12 triangles."""
    v, t, n = [], [], []
    for a in range(3):
        for s in (1, -1):
            b, c = (a+1) % 3, (a+2) % 3; e = np.eye(3); q = [e[a]*s*h[a]+e[b]*i*h[b]+e[c]*j*h[c] for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; k = len(v); v += [o+R@x for x in q]; n += [R@(e[a]*s)]*4; t += [(k, k+1, k+2), (k, k+2, k+3)]
    v, t, n = np.array(v), np.array(t), np.array(n); return v, orient(v, t, n), n
def put_boots(F, J, leg, mats, budget=520, buckle=None, **kw):
    f, P = boot(J, leg, **kw); lo, hi = P.min(0), P.max(0); sh = kw.get('shaft', .26); w = lambda v: _boot_w(F, J, v); box = ((lo[0]-.045, .0, lo[1]-.05), (hi[0]+.045, sh+.03, hi[1]+.015)); solid = lambda p: np.maximum(f(p), .016-p[..., 1])
    F.put(*sole_mesh(P, J['footL'][2], J['toeL'][2], kw.get('w', 1.), kw.get('sole', .020)), mats[1], w, mirror=True, name='sole'); F.add('boot', solid, mats[0], box, .0034, budget, w, mirror=True, hide=[lambda p: np.maximum(np.abs(p[..., 1]-.010)-.012, P2(p))] if (P2 := (lambda p, g=poly(P): g(p[..., [0, 2]])+.003)) else (), depth=.001)
    if buckle is not None:
        for y0, sl in kw.get('straps', ()):
            xs = np.linspace(.0, .16, 321)+J['footL'][0]; z = J['footL'][2]+.004; d = solid(np.stack([xs, np.full(321, y0), np.full(321, z)], 1)); i = np.nonzero(d < 0)[0]
            if len(i): F.put(*box_mesh(V(xs[i.max()]+.0008, y0, z), V(.0028, .0088, .0078)*kw.get('w', 1.)), buckle, w, mirror=True, name='strap')
    return solid
def _boot_w(F, J, v):
    W = np.zeros((len(v), len(F.bones))); a, t = J['footL'], J['toeL']; tt = S(v[:, 2]-.35*(v[:, 1]-.03), t[2]-.028, t[2]+.022); sh = S(v[:, 1], a[1]+.004, a[1]+.055); W[:, F.B['toeL']] = tt*(1-sh); W[:, F.B['footL']] = (1-tt)*(1-sh); W[:, F.B['shinL']] = sh; return W

def garment(F, name, f, cloths, box, step, w, crease=.0040, gone=(), **kw):
    """One garment cut from several cloths. cloths = [(material, inside(p) >= 0 where it is used, triangles)]. Joins become stitched creases, so no two parts fight over a border."""
    def g(p): d = f(p); return d+crease*np.clip(sum(np.exp(-(c[1](p)/.0050)**2) for c in cloths)/2, 0, 1)
    for i, (m, inside, n) in enumerate(cloths): F.add(f'{name}{i}', both(g, lambda p, h=inside: -h(p)-.0016, .0006), m, box, step, n, w, hide=[g, *gone], depth=.0028, **kw)
def hair_cap(edge, sides=.0035, top=.0150, clump=.0030, sweep=(1, .35)):
    """Cropped hair: thin at the edges, fuller on top, combed into clumps. Returns (hair, scalp it covers)."""
    skull = union(ellipsoid((0, .029, -.004), (.0745, .079, .0945)), ellipsoid((0, .040, .036), (.0585, .050, .053)), ellipsoid((0, .000, .018), (.0660, .060, .062)), k=.03); a, b = sweep
    def h(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; e = S(-edge(p), -.001, .020); t = (sides+(top-sides)*S(y, .030, .078))*(.35+.65*e); n = x*a+z*b; c = np.sin(n*190+2.2*np.sin(z*70+y*40)); d = np.sin(n*88+1.7*np.sin(z*45)+1); return np.maximum(skull(p)-.002-t-clump*(.5*c+.5*d)*e*S(y, -.01, .05), edge(p)*.8)
    return h, skull

# ---------------------------------------------------------------- clean gridded parts: straight edges, exact triangle counts
def grid(P, closed=False, lip=.004, edges=(1, 1, 1, 1), inner=False, rows=0, cols=0, flip=None):
    """Triangles for a (rows, cols, 3) grid of points, with a turned-in rim along its free edges (top, bottom, left, right). inner adds the reverse side, lip below. rows / cols = n: crisp stitching every n rows / columns, so quilted channels read as separate pillows. Returns verts, tris, normals."""
    if rows or cols:
        m, n = P.shape[:2]; c = P.reshape(-1, 3).mean(0); V_, T_, N_, b = [], [], [], 0; R_ = [(i, min(i+rows, m-1)) for i in range(0, m-1, rows)] if rows else [(0, m-1)]; C_ = [(i, min(i+cols, n-1)) for i in range(0, n-1, cols)] if cols else [(0, n-1)]
        for r0, r1 in R_:
            for c0, c1 in C_: v, t, nn = grid(P[r0:r1+1] if closed else P[r0:r1+1, c0:c1+1], closed, lip, (edges[0] and r0 == 0, edges[1] and r1 == m-1, edges[2] and c0 == 0, edges[3] and c1 == n-1), inner, flip=c); V_.append(v); T_.append(t+b); N_.append(nn); b += len(v)
        return np.concatenate(V_), np.concatenate(T_), np.concatenate(N_)
    m, n = P.shape[:2]; W = np.concatenate([P[:, -1:], P, P[:, :1]], 1) if closed else P; du = np.gradient(W, axis=1)[:, 1:-1] if closed else np.gradient(P, axis=1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.maximum(length(N)[..., None], 1e-12); c = P.reshape(-1, 3).mean(0) if flip is None else flip
    if ((P-c)*N).sum() < 0: N = -N
    v, t, nn = [P.reshape(-1, 3)], [], [N.reshape(-1, 3)]; b = m*n; k = n if closed else n-1; I = np.arange(m*n).reshape(m, n)
    def quads(A, B): return [q for i in range(len(A)-1) for q in ((A[i], A[i+1], B[i+1]), (A[i], B[i+1], B[i]))]
    ring = lambda r: np.append(r, r[0]) if closed else r
    for i in range(m-1): t += quads(ring(I[i]), ring(I[i+1]))
    if inner: v.append((P-N*lip).reshape(-1, 3)); nn.append(-N.reshape(-1, 3)); t2 = np.array(t)+b; t += t2.tolist(); b += m*n
    for on, e, q in ((edges[0], np.s_[0], np.s_[1]), (edges[1], np.s_[-1], np.s_[-2]), (edges[2] and not closed, np.s_[:, 0], np.s_[:, 1]), (edges[3] and not closed, np.s_[:, -1], np.s_[:, -2])):
        if not on: continue
        E, M = P[e], N[e]; o = E-P[q]; o -= M*(o*M).sum(1)[:, None]; o /= np.maximum(length(o)[:, None], 1e-9); a = o*.85+M*.5; a /= length(a)[:, None]; l = len(E); v += [E, E-M*lip]; nn += [a, o]; j = np.arange(l)+b; w = (e == 0 or e == -1) if isinstance(e, int) else False
        jj = np.append(j, j[0]) if closed else j; t += quads(jj, jj+l); b += 2*l
    v, t, nn = np.concatenate(v), np.array(t), np.concatenate(nn); return v, orient(v, t, nn), nn
def lay(f, frame, U, S_, bump=0., **kw):
    """Drop a grid of (arc, height) frame coordinates onto the surface f, then puff it out by bump."""
    U, S_ = np.broadcast_arrays(np.asarray(U, float), np.asarray(S_, float)); P = frame.hit(np.stack([U.ravel(), S_.ravel()], 1), f, kw.pop('far', .35)); N = normals(f, P); P = P+N*np.broadcast_to(bump, U.shape).reshape(-1, 1); return grid(P.reshape(*U.shape, 3), **kw)
def band(f, frame, s0, s1, n=28, rows=1, bump=0., **kw):
    """A closed belt or cuff between two heights (numbers, or functions of the angle)."""
    a = np.arange(n)*2*np.pi/n; g = lambda s: s(a) if callable(s) else np.full(n, float(s)); q = np.linspace(0, 1, rows+1)[:, None]; return lay(f, frame, np.tile(a*frame.R, (rows+1, 1)), g(s0)*(1-q)+g(s1)*q, bump, closed=True, **kw)
def collar_ring(c0, c1, r0, r1, n=24, puffs=3, bump=.006, thick=.018, front=.0, sq=1., rise=0., drop=0.):
    """A stand-up quilted collar: outside in puffed channels, rolled top, plain inside."""
    a = np.arange(n)*2*np.pi/n; c0, c1 = V(*c0), V(*c1); rows = []; T_ = [(i/(2*puffs), bump*(1 if i % 2 else 0)) for i in range(2*puffs)]+[(.97, .002), (1.05, -thick*.45), (.96, -thick), (.45, -thick)]
    for t, h in T_: r = r0*(1-t)+r1*t+h; C = c0*(1-t)+c1*t; rows.append(np.stack([C[0]+np.sin(a)*r*sq, C[1]-front*t*(.5+.5*np.cos(a))**2+(rise*(1-t)-drop*t)*(.5-.5*np.cos(a)), C[2]+np.cos(a)*r], 1))
    return grid(np.array(rows), closed=True, edges=(0, 0, 0, 0), rows=2)
def bevel_box(o, h, b=.004, R=np.eye(3)):
    """A box with chamfered edges: 44 triangles, flat faces, soft edges."""
    o, h = V(*o), V(*h); v, n, key = [], [], {}
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1):
                for k in range(3): e = V(x, y, z); p = e*(h-b); p[k] = e[k]*h[k]; q = V(0, 0, 0); q[k] = e[k]; key[x, y, z, k] = len(v); v.append(o+R@p); n.append(R@q)
    t = []; Q = lambda *q: t.extend([(q[0], q[1], q[2]), (q[0], q[2], q[3])])
    for k in range(3):
        i, j = (k+1) % 3, (k+2) % 3
        def c(s, u, w, a): e = [0, 0, 0]; e[k], e[i], e[j] = s, u, w; return key[(*e, a)]
        for s in (-1, 1): Q(c(s, -1, -1, k), c(s, 1, -1, k), c(s, 1, 1, k), c(s, -1, 1, k))
        for u in (-1, 1):
            for w in (-1, 1): Q(c(-1, u, w, i), c(1, u, w, i), c(1, u, w, j), c(-1, u, w, j))
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1): t.append(tuple(key[x, y, z, k] for k in range(3)))
    v, t, n = np.array(v), np.array(t), np.array(n); return v, orient(v, t, n), n

def coat_skirt(F, f, frame, ys, w, mats, split, at=0., channels=22, bump=(.0, .010), part=.05, wall=.012, lining=None, name='skirt'):
    """The lower half of a long coat as an even grid of quilted channels, open at the front below `split`, so it folds cleanly when the legs move.
    ys = heights from the belt to the hem. mats = [(material, from row, to row)]. at = angle of the opening. lining = (material, first row)."""
    ys = np.asarray(ys, float); n = 2*channels+1; q = np.linspace(0, 1, n)[None]; gap = (.004+part*np.clip((split-ys)/(split-ys[-1]), 0, 1)**1.3)[:, None]; A = at+gap+q*(2*np.pi-2*gap); h = (ys-frame.a[1])[:, None]*np.ones((1, n)); prof = np.where(np.arange(n) % 2, bump[1], bump[0])[None]*S(-ys, -ys[0]+.01, -ys[0]+.07)[:, None]
    for m, r0, r1 in mats: F.put(*lay(f, frame, A[r0:r1+1]*frame.R, h[r0:r1+1], prof[r0:r1+1], lip=wall, edges=(0, r1 == len(ys)-1, 1, 1), cols=2), m, w, name=name)
    if lining: m, r = lining; v, t, nn = lay(grow(f, -wall), frame, A[r:]*frame.R, h[r:], prof[r:]*.5, edges=(0, 0, 0, 0)); F.put(v, t[:, ::-1], -nn, m, w, name=name+'_in')

def drape_on(f, pts, lift, step=.014, it=8, smooth=12):
    """A smooth path through pts, laid on the surface f at the given height."""
    P = spline(pts, 8, False); d = np.concatenate([[0], np.cumsum(length(np.diff(P, axis=0)))]); n = max(3, int(d[-1]/step)+1); s = np.linspace(0, d[-1], n); P = np.stack([np.interp(s, d, P[:, i]) for i in range(3)], 1)
    for _ in range(it): P = P+normals(f, P)*np.clip(lift-f(P), -.02, .02)[:, None]
    for _ in range(smooth):      # pull it taut like a cable: it bridges dips and is only pushed out of the cloth
        P[1:-1] = P[1:-1]*.4+(P[:-2]+P[2:])*.3; P = P+normals(f, P)*np.maximum(lift*.6-f(P), 0)[:, None]
    return P
