"""The hand of the base body as a signed distance field, half open and loose, with the way its bones close and open.
Local axes: x to the thumb, y to the back of the hand, z to the fingertips, origin at the wrist joint, metres. Four fingers share the bones `fingers` and `tips`, so their joints lie
close to one line each: LINE1 (knuckles) and LINE2 (middle joints). HAND(q) distance | WEIGHTS(q) shares of hand, fingers, tips, thumb, thumbTip | JOINTS | CURL {bone: axis, fist, flat} (radians)."""
import numpy as np
from figure import V, length, ellipsoid, cone, smin

unit = lambda v: np.asarray(v, float)/np.linalg.norm(v)
step = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def turn(axis, a):                                             # rotation matrix, for column vectors
    x, y, z = unit(axis); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def oval(c, r, M):                                             # ellipsoid with its axes as the columns of M
    c, r = np.asarray(c, float), np.asarray(r, float)
    def f(p): q = (p-c)@M; k = length(q/r); return k*(k-1)/np.maximum(length(q/(r*r)), 1e-9)
    return f

def seg(p, a, b): d = b-a; t = np.clip(((p-a)@d)/(d@d), 0, 1); return length(p-a-t[..., None]*d)
def seg3(p, a, b, c, d): return np.minimum(seg(p, a, b), np.minimum(seg(p, b, c), seg(p, c, d)))

# ---- fingers from index to little: knuckle, spread (+ to the thumb), bend of the three joints, lengths, radii at the joints and in the tip
DIGITS = [((.0290, .0000, .0910), .022, (.36, .48, .26), (.0445, .0270, .0225), (.0106, .0098, .0086, .0076)),
          ((.0070, .0020, .0950), .000, (.41, .52, .28), (.0440, .0325, .0235), (.0108, .0100, .0088, .0078)),
          ((-.0145, .0005, .0910), -.026, (.46, .56, .28), (.0420, .0300, .0230), (.0102, .0094, .0084, .0074)),
          ((-.0345, -.0035, .0825), -.070, (.50, .58, .26), (.0385, .0190, .0195), (.0091, .0084, .0075, .0066))]
def chain(d):
    b, s, th, L, _ = d; P, a, F = [V(*b)], 0, []
    for t, l in zip(th, L): a += t; z = V(np.sin(s)*np.cos(a), -np.sin(a), np.cos(s)*np.cos(a)); x = unit(np.cross((0, 1, 0), (np.sin(s), 0, np.cos(s)))); F.append(np.stack([x, np.cross(z, x), z], 1)); P.append(P[-1]+z*l)
    return np.array(P), F                                      # joints and end; frames with columns side, back, along
CH = [chain(d) for d in DIGITS]; T0, T1, T2, T3 = V(.0215, -.0060, .0180), V(.0430, -.0245, .0530), V(.0520, -.0405, .0800), V(.0535, -.0555, .1035)      # thumb: root, knuckle, joint, end
def tframe(a, b): z = unit(b-a); n = V(.84, .50, .10); n = unit(n-z*(n@z)); return np.stack([np.cross(n, z), n, z], 1)
def line(P, k): c = P.mean(0); a = np.linalg.svd(P-c)[2][0]; return c, unit(unit(a*np.sign(a[0]))*k+V(1-k, 0, 0))              # nearer to straight across than the joints lie: else the fingers lean to the thumb as they close
LINE1, LINE2 = line(np.array([c[0][0] for c in CH]), .40), line(np.array([c[0][1] for c in CH]), .70)

FINGERS = [(c[0], d[4]) for c, d in zip(CH, DIGITS)]; THUMB = np.array([T0, T1, T2, T3]), (.0140, .0124, .0112, .0098)      # joints and end, radii: for flesh.py and the weights in flesh_skin.py

def nail(p, c, M, r, l):                                       # a plate half a millimetre proud, a groove round it; c = end of the finger
    q = (p-c)@M; w, a, b = r*.74, -l*.60, -r*.18; e = np.stack([np.abs(q[..., 0])-w+.0022, np.abs(q[..., 2]-(a+b)/2)-(b-a)/2+.0022], -1); e = length(np.maximum(e, 0))+np.minimum(e.max(-1), 0)-.0022
    return (step(-e, -.0002, .0007)*.00075-np.exp(-((e-.0004)/.0007)**2)*.00035)*step(q[..., 1], r*.15, r*.45)
def digit(P, F, R, thumb=False):
    a, b, c, d = P; r0, r1, r2, r3 = R; L = [np.linalg.norm(P[i+1]-P[i]) for i in range(3)]; e = d-F[2][:, 2]*r3
    parts = [cone(a, a+(b-a)*.6, r0, r1*.97), cone(a+(b-a)*.6, b, r1*.97, r1*.98), cone(b, b+(c-b)*.6, r1*.98, r2*1.01), cone(b+(c-b)*.6, c, r2*1.01, r2*.98), cone(c, e, r2*.98, r3)]
    parts += [oval(b+F[1][:, 1]*r1*.10, (r1*1.00, r1*.94, r1*1.45), F[1])]                    # bony middle joints
    parts += [oval((a+b)/2+F[0]@V(0, -r1*.30, L[0]*.06), (r1*.86, r1*.84, L[0]*.36), F[0]), oval((b+c)/2-F[1][:, 1]*r2*.28, (r2*.90, r2*.86, L[1]*.40), F[1]), oval(c+F[2]@V(0, -r3*.20, L[2]*.50), (r3*1.04, r3*.98, L[2]*.46), F[2])]      # pads
    folds = [(b, F[0]+F[1], r1), (c, F[1]+F[2], r2)]
    def f(p):
        o = parts[0](p)
        for g in parts[1:]: o = smin(o, g(p), .0060)
        for c_, M, r in folds:                                 # crease on the palm side, two fine wrinkles on the back
            q = p-c_; t, u = q@unit(M[:, 2]), q@unit(M[:, 1]); o = o+.0009*np.exp(-(t/.0011)**2)*step(-u, 0, r*.6)+.00035*(np.exp(-((t-.0021)/.0009)**2)+np.exp(-((t+.0021)/.0009)**2))*step(u, r*.3, r*.8)
        return o-nail(p, d, F[2], r3*(1.05 if thumb else 1), L[2]*(.80 if thumb else 1))
    return f

# ---- the palm: rounded sections along z, a hollow, two balls, a web that ends between the fingers
SZ = np.array([-.034, .000, .012, .030, .058, .084, .100, .118]); SA = np.array([.0300, .0300, .0315, .0370, .0412, .0420, .0405, .0390]); SB = np.array([.0205, .0204, .0192, .0170, .0148, .0126, .0100, .0070])
SX = np.array([0, 0, .0005, .0010, .0000, -.0025, -.0028, -.0028]); SY = np.array([0, 0, .0000, -.0002, .0000, -.0010, -.0035, -.0105]); ZF = np.arange(-.060, .150, .0005); GK = np.exp(-.5*(np.arange(-30, 31)/12.)**2); GK /= GK.sum(); smooth = lambda T: np.convolve(np.pad(np.interp(ZF, SZ, T), 30, 'edge'), GK, 'valid'); SA, SB, SX, SY = map(smooth, (SA, SB, SX, SY)); sec = lambda z, T: np.interp(z, ZF, T)
KX = np.array([d[0][0] for d in DIGITS])[::-1]; KZ = np.array([d[0][2] for d in DIGITS])[::-1]
def palm(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; a, b = sec(z, SA), sec(z, SB); u, v = np.abs((x-sec(z, SX))/a), np.abs((y-sec(z, SY))/b); k = (u**2.5+v**2.5)**.4+1e-6
    d = k*(k-1)/np.maximum(np.sqrt((u/a)**2+(v/b)**2), 1e-6)*.92; d = -smin(-d, -(z-(np.interp(x, KX, KZ)+.0165-.55*(y+.006))), .010); return np.maximum(d, -.034-z)
back = lambda x, z: sec(z, SY)+sec(z, SB)*np.maximum(1-np.abs((x-sec(z, SX))/sec(z, SA))**2.5, 0)**.4
tz = unit(T1-T0); TM = tframe(T0, T1)
mass = [(oval(V(.0275, -.0120, .0360), (.0165, .0170, .0330), TM), .012), (ellipsoid((-.0265, -.0090, .0370), (.0150, .0140, .0370)), .012), (ellipsoid((.0350, -.0010, .0560), (.0105, .0098, .0250)), .012), (cone((.0395, -.0170, .0540), (.0300, -.0045, .0760), .0065, .0060), .014)]
mass += [(cone(c[0][0]+V(0, -.0100, -.0070), c[0][0]+V(0, -.0105, .0030), .0078, .0074), .008) for c in CH]             # ball of the thumb, outer edge, muscle and web between thumb and index, pads under the fingers
cords = []                                                     # tendons, fanning out from the wrist to the knuckles
for (P, _), x0 in zip(CH, (.0095, .0035, -.0030, -.0100)):
    k = P[0]; zs = np.array([.006, .028, .048, .068, k[2]-.004]); xs = x0+(k[0]-x0)*((zs-.006)/(zs[-1]-.006))**.85; q = [V(x, back(x, z)-.0052+.0037*step(z, .006, .056), z) for x, z in zip(xs, zs)]; cords += [cone(q[i], q[i+1], .0021, .0021) for i in range(4)]
bones = [oval(c[0][0]+V(0, .0015, -.0005), (d[4][0]*.98, d[4][0]*1.12, .0125), c[1][0]) for c, d in zip(CH, DIGITS)]    # knuckles
digits = [digit(P, F, d[4]) for (P, F), d in zip(CH, DIGITS)]; thumb = digit(np.array([T0, T1, T2, T3]), [tframe(T0, T1), tframe(T1, T2), tframe(T2, T3)], (.0140, .0124, .0112, .0098), True)
def fingers_far(q): return np.stack([seg3(q, *P)-d[4][0]*1.12 for (P, _), d in zip(CH, DIGITS)], -1)
def HAND(p):                                                   # exact near the skin, a safe distance further out
    p = np.asarray(p, float); q = p.reshape(-1, 3); D = fingers_far(q); t = seg3(q, T0, T1, T2, T3)-.0165; b = np.maximum(length(np.maximum(np.abs(q-V(-.001, -.004, .035))-V(.050, .034, .080), 0)), 0); d = np.minimum(np.minimum(D.min(-1), t), b); m = d < .016
    if m.any(): d[m] = _hand(q[m], D[m], t[m])
    return d.reshape(p.shape[:-1])
def part(f, p, d):                                             # one finger, worked out only where it is near
    o = d.copy(); m = d < .010
    if m.any(): o[m] = f(p[m])
    return o
def _hand(p, D, t):
    d = palm(p)
    for g, k in mass: d = smin(d, g(p), k)
    d = -smin(-d, ellipsoid((.0010, -.0330, .0590), (.0170, .0190, .0290))(p), .014)
    for g in bones: d = smin(d, g(p), .009)
    c = cords[0](p)
    for g in cords[1:]: c = np.minimum(c, g(p))
    d = smin(d, c, .0060); f = np.min([part(g, p, D[:, i]) for i, g in enumerate(digits)], 0); return smin(smin(d, f, .007), part(thumb, p, t), .008)

# ---- bones
JOINTS = dict(fingers=LINE1[0], tips=LINE2[0], thumb=T0, thumbTip=T2)
def on(L, k): return L[0]+L[1]*((k-L[0])@L[1])                 # where the common axis passes a finger
def WEIGHTS(p):
    p = np.asarray(p, float); D = np.stack([seg3(p, *P)-d[4][1] for (P, _), d in zip(CH, DIGITS)], -1); s = np.exp(-(D-D.min(-1, keepdims=True))/.0012); s = s/s.sum(-1, keepdims=True); f1 = f2 = 0
    for i, (P, F) in enumerate(CH): n0, n1 = unit(V(0, 0, 1)+F[0][:, 2]), unit(F[0][:, 2]+F[1][:, 2]); f1 = f1+s[..., i]*step((p-on(LINE1, P[0]))@n0, -.0090, .0120); f2 = f2+s[..., i]*step((p-on(LINE2, P[1]))@n1, -.0090, .0090)
    dt = seg3(p, T0, T1, T2, T3); df = np.minimum(seg(p, V(.010, 0, .02), CH[0][0][0]), D.min(-1)+.010); far = step(df-dt, -.010, .016)
    t1 = far*step((p-T0)@tz, -.006, .034); t2 = np.minimum(t1, far*step((p-T2)@unit(unit(T2-T1)+unit(T3-T2)), -.0075, .0075)); f1 = f1*(1-t1); f2 = np.minimum(f1, f2*(1-t1)); return np.stack([1-f1-t1, f1-f2, f2, t1-t2, t2], -1)    # hand, fingers, tips, thumb, thumbTip
CURL = dict(fingers=dict(axis=LINE1[1], fist=1.12, flat=-.36), tips=dict(axis=LINE2[1], fist=1.22, flat=-.38), thumb=dict(axis=unit((0.056, 0.584, -0.81)), fist=0.996, flat=-.16), thumbTip=dict(axis=unit((0.504, -0.713, -0.487)), fist=1.141, flat=-.12))
def pose(v, k, w=None):                                        # k 1 = fist, -1 = flat: the skin in that position, still in local axes
    w = WEIGHTS(v) if w is None else w; M = {b: turn(c['axis'], c['fist']*k if k > 0 else -c['flat']*k) for b, c in CURL.items()}; o = v*w[:, :1]; rot = lambda b, q: (q-JOINTS[b])@M[b].T+JOINTS[b]
    for i, f in ((1, lambda q: rot('fingers', q)), (2, lambda q: rot('fingers', rot('tips', q))), (3, lambda q: rot('thumb', q)), (4, lambda q: rot('thumb', rot('thumbTip', q)))): o = o+f(v)*w[:, i:i+1]
    return o
