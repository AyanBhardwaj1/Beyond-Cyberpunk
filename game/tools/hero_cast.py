"""Halflight in the game: the Catch rig of hero_suit.py built in an A-pose, thinned to game size, weighted and written to assets/cast.
CAST_CACHE=<dir> CAST_OUT=<dir> python hero_cast.py [quick]"""
import sys, os
import bpy                                                     # first: it brings mathutils along
import numpy as np
import hero_form as hf
from figure import V

# ---- bend the standing form into the A-pose: arms well off the body, feet closer together. The form functions read these names.
unit = lambda v: v/np.linalg.norm(v)
def bend(da=(.60, -.80, -.02), df=(.545, -.815, .21), knee=(.120, .512, .014), ankle=(.130, .092, -.026), toe=(.146, .030, .140)):
    da, df = unit(V(*da)), unit(V(*df)); hf.E = hf.S+da*np.linalg.norm(hf.E-hf.S); hf.W = hf.E+df*np.linalg.norm(hf.W-hf.E); hf.K, hf.A, hf.T = V(*knee), V(*ankle), V(*toe); hy = unit(df*.96+V(0, 0, -.06))
    hf.UA, hf.FA, hf.TH, hf.SN, hf.HB = hf.Bone(hf.S, hf.E), hf.Bone(hf.E, hf.W), hf.Bone(hf.H, hf.K), hf.Bone(hf.K, hf.A), hf.Bone(hf.W, hf.W+hy*.1)
    hf.ARM, hf.LEG, hf.HAND, hf.FOOT = hf.arm(), hf.leg(), hf.hand(), hf.foot(); hf.BODY = hf.ax(hf.sm(hf.sm(hf.sm(hf.TORSO, hf.ax(hf.NECK()), .030), hf.ARM, .024), hf.sm(hf.LEG, hf.FOOT, .02), .030)); return da, df, hy
DA, DF, HY = bend()
import hero_suit as hs
from rig import *
SUIT, PLATE, GUN, GLOW, GLASS, SKIN, SOLE, LINE = range(8)
# near-black. The colour and the shine he has in play come from the lamps around him, not from the suit
PALETTE = [mat('midnight suit', (.012, .013, .017), .62), {**mat('panel', (.030, .032, .041), .38), 'kind': 'gloss'}, mat('gunmetal', (.110, .120, .145), .32, .80), mat('solar seam', (1, .42, .08), .4, 0, (7.0, 2.35, .30)),
           mat('black glass', (.004, .005, .008), .07), mat('skin', (.56, .335, .235), .5), mat('sole', (.010, .010, .012), .88), mat('helmet line', (1, .62, .25), .3, 0, (11., 5.2, 1.25))]
J = skeleton((0, 1.005, -.008), (0, 1.120, -.018), (0, 1.270, -.028), (0, 1.585, -.040), (0, 1.672, -.014), hf.S, hf.E, hf.W, hf.H, hf.K, hf.A, hf.T)

# ---- ribs: pivot, lean from straight down when folded (degrees), folded length, fan when open (degrees from straight down), how much it grows
RIB = [(V(.060, 1.492, -.164), 7.5, .47, 121, 3.05), (V(.041, 1.462, -.171), 4.5, .50, 95, 3.15), (V(.022, 1.432, -.178), 1.5, .47, 62, 2.65)]
def rib_frame(i):
    p, a, L, *_ = RIB[i]; a = np.radians(a); d = unit(V(np.sin(a), -np.cos(a), .0)); x = V(np.cos(a), np.sin(a), 0); x = unit(x-d*(x@d)); return p, d, x, np.cross(x, d), L
def fins(F):
    for i in range(3):
        p, d, x, z, L = rib_frame(i); t = np.array([-.012, .02, .12, .25, L*.72, L*.88, L]); w = np.array([.006, .0080, .0100, .0128, .0112, .0072, .0002])[:, None]; v, T, N = hs.loft(p+d*t[:, None], x*w, z*(w*.36+.0006))
        for s, B in ((1, 'L'), (-1, 'R')): F.put(v*V(s, 1, 1), orient(v*V(s, 1, 1), T, N*V(s, 1, 1)), N*V(s, 1, 1), GUN if i == 1 else PLATE, {f'fin{B}{i+1}': 1}, name=f'fin{i+1}')
        F.add(f'knuckle{i+1}', cone(p-z*.010, p+z*.008, .0125), GUN, (p-.03, p+.03), .003, 90, {f'finL{i+1}': 1}, mirror=True)
        s = np.linspace(.05, L-.03, 8); n = z if z[2] < 0 else -z; i == 1 and F.ribbon(p+d*s[:, None]+n*.0046, np.tile(n, (8, 1)), np.linspace(.0062, .0026, 8), .0010, GLOW, {f'finL{i+1}': 1}, mirror=True, name='finlight')
    W_ = union(*[cone((s*.010, q[0][1]-.01, -.160), (s*q[0][0], q[0][1], q[0][2]+.010), .0165, .0130) for s in (1, -1) for q in RIB], rbox((0, 1.440, -.148), (.030, .088, .034), .014), k=.012)
    F.add('hub', W_, PLATE, ((-.09, 1.32, -.21), (.09, 1.55, -.09)), .0032, 700, {'chest': 1}, hide=[hs.G(.001)])

def rings(R):                                                  # closed bands stacked from top to bottom, every fold a crisp edge
    n = len(R[0]); j = np.roll(np.arange(n), -1); i = np.arange(n); v, t, N = [], [], []
    for a, b in zip(R[:-1], R[1:]):
        m = np.cross(b-a, np.roll(a, -1, 0)-np.roll(a, 1, 0)); m /= np.maximum(length(m), 1e-9)[:, None]; k = 2*n*len(v); v.append(np.concatenate([a, b])); N.append(np.concatenate([m, m])); t += [np.stack([i, j, j+n], 1)+k, np.stack([i, j+n, i+n], 1)+k]
    v, t, N = np.concatenate(v), np.concatenate(t), np.concatenate(N); return v, orient(v, t, N), N
def neckring(n=44):                                            # a stand-up collar: an even ring that sinks into the shoulders at the sides
    F_ = hs.Frame((0, 1.50, -.036), (0, 1.70, -.028), (0, 0, 1), 1.); a = np.arange(n)/n*2*np.pi; side = np.abs(np.sin(a))**2; y = 1.6255-.0155*np.cos(a)+.010*side; r = np.max([(lambda P: np.hypot(P[:, 0], P[:, 2]+.031))(F_.hit(np.stack([a, y-k-1.5], 1), hs.FORM, .16)) for k in (0, .006, .012, .018)], 0)
    for _ in range(3): r = np.maximum(r, (np.roll(r, 1)+np.roll(r, -1))/2)
    for _ in range(6): r = (np.roll(r, 1)+2*r+np.roll(r, -1))/4
    at = lambda r, y: np.stack([np.sin(a)*r, y, np.cos(a)*r-.031], 1); return rings([at(r-.004, y-.010), at(r+.0050, y), at(r+.0070, y-.0024), at(r+.0135, y-.0375), at(r+.0115, y-.0395), at(r-.004, y-.041)])
def beltring(n=60):
    a = np.arange(n)/n*2*np.pi; mid = np.interp(np.abs((np.degrees(a)+180) % 360-180), [0, 12, 30, 60, 90, 130, 180], [.929, .937, .966, 1.000, 1.017, 1.015, 1.004]); row = lambda dy, g: (lambda P: P+normals(hs.FORM, P, .004)*g)(hs.TF.hit(np.stack([a*hs.TF.R, mid+dy-.9], 1), hs.FORM, .235)); return rings([row(.0105, -.001), row(.0105, .0064), row(.0085, .0082), row(-.0085, .0082), row(-.0105, .0064), row(-.0105, -.001)])

def panel(outline, hit, g, base, r=.0020, gap=.0165, edge=.0108, sink=-.0015):
    """A plate from its true outline: `outline` is a closed 2D path, `hit` lays 2D points on the body. Face, bevel and wall follow the same line, so the edge is as clean as the drawing."""
    from scipy.spatial import Delaunay
    q = np.asarray(outline, float); q = q[length(np.roll(q, -1, 0)-q) > 1e-6]; a = np.roll(q, 1, 0)-q; b = np.roll(q, -1, 0)-q; turn = np.degrees(np.arccos(np.clip(-(a*b).sum(1)/length(a)/length(b), -1, 1))); corner = np.where(turn > 24)[0]
    if not len(corner): corner = np.array([0])
    out, keep = [], []                                         # even steps from corner to corner; corners stay exact
    for i, c in enumerate(corner):
        e = corner[(i+1) % len(corner)]; seg = q[np.arange(c, e+1 if e > c else e+1+len(q)) % len(q)]; d = np.concatenate([[0], np.cumsum(length(np.diff(seg, axis=0)))]); n = max(1, int(round(d[-1]/edge))); s = np.linspace(0, d[-1], n+1)[:-1]; keep.append(len(out)); out += np.stack([np.interp(s, d, seg[:, k]) for k in (0, 1)], 1).tolist()
    O = np.array(out); area = np.roll(O, -1, 0); O = O if (O[:, 0]*area[:, 1]-O[:, 1]*area[:, 0]).sum() > 0 else O[::-1]
    f = np.roll(O, -1, 0)-O; f /= length(f)[:, None]; e = np.roll(f, 1, 0); m = np.stack([-(e+f)[:, 1], (e+f)[:, 0]], 1); m /= np.maximum((m*np.stack([-f[:, 1], f[:, 0]], 1)).sum(1), .45)[:, None]*1; I = O+m*r           # the bevel, mitred at the corners
    sd = poly(I); lo, hi = I.min(0), I.max(0); X, Y = np.meshgrid(np.arange(lo[0], hi[0]+gap, gap), np.arange(lo[1], hi[1]+gap, gap*.87)); X[1::2] += gap/2; G_ = np.stack([X.ravel(), Y.ravel()], 1); G_ = G_[sd(G_) < -gap*.50]
    A = np.concatenate([I, G_]); T = Delaunay(A).simplices; c = A[T].mean(1); T = T[sd(c) < -1e-5]; n = len(O)
    P = hit(A); N = normals(base, P, .003); Q = hit(O); off = max(np.abs(base(P)).max(), np.abs(base(Q)).max())
    if off > .004: raise SystemExit(f'a plate corner misses the body by {off:.3f} m near {P[np.abs(base(P)).argmax()].round(3)}')
    M = normals(base, Q, .003); top = P+N*g; k = len(I); E = np.unique(np.sort(np.concatenate([T[:, :2], T[:, 1:], T[:, ::2]]), 1), axis=0); E = np.concatenate([E, E[:, ::-1]])
    for _ in range(3):                                         # a stiff plate bridges small hollows and never dips under the skin of the suit
        s = np.zeros_like(top); np.add.at(s, E[:, 0], top[E[:, 1]]); s /= np.bincount(E[:, 0], minlength=len(top))[:, None]; top[k:] = .4*top[k:]+.6*s[k:]; top += N*np.maximum(g-base(top), 0)[:, None]
    fn = np.cross(top[T[:, 1]]-top[T[:, 0]], top[T[:, 2]]-top[T[:, 0]]); fn *= np.sign((fn*N[T[:, 0]]).sum(1))[:, None]; s = np.zeros_like(top); np.add.at(s, T.reshape(-1), np.repeat(fn, 3, 0)); s /= np.maximum(length(s), 1e-12)[:, None]; N = np.where((s*N).sum(1)[:, None] > .5, s, N)
    mid = Q+M*(g-r*.8); low = Q+M*sink; j = np.roll(np.arange(n), -1); ring = lambda a, b: np.concatenate([np.stack([a+np.arange(n), a+j, b+j], 1), np.stack([a+np.arange(n), b+j, b+np.arange(n)], 1)])
    W_ = np.cross(np.roll(Q, -1, 0)-np.roll(Q, 1, 0), M); W_ /= np.maximum(length(W_), 1e-9)[:, None]; W_ *= np.sign(((Q-P[:n])*W_).sum(1))[:, None]; B = .55*M+.84*W_; B /= length(B)[:, None]
    v = np.concatenate([top, top[:n], mid, mid, low]); nn = np.concatenate([N, .80*N[:n]+.6*B, B, W_, W_]); nn /= length(nn)[:, None]; k = len(top); t = np.concatenate([T, ring(k, k+n), ring(k+2*n, k+3*n)]); return v, orient(v, t, nn), nn

class Flat:                                                    # flat faces collected one by one
    def __init__(q): q.v, q.t, q.n = [], [], []
    def add(q, P, out):                                        # a flat polygon; `out` is any direction on its outer side
        P = np.asarray(P, float); m = np.zeros(3)
        for i in range(1, len(P)-1): m += np.cross(P[i]-P[0], P[i+1]-P[0])
        if length(m) < 1e-10: return
        m /= length(m); m = m if m@np.asarray(out, float) >= 0 else -m; k = sum(map(len, q.v)); q.v.append(P); q.n.append(np.tile(m, (len(P), 1))); q.t += [(k, k+i, k+i+1) for i in range(1, len(P)-1)]
    def out(q): v, t, n = np.concatenate(q.v), np.array(q.t), np.concatenate(q.n); return v, orient(v, t, n), n
def puck(p, n, prof, k=6, cap=True, turn=0):                   # a turned part standing at p along n: prof = [(radius, height), ...] from the middle outward
    n = unit(np.asarray(n, float)); x = unit(np.cross(n, V(.31, .92, .22))); y = np.cross(n, x); q = Flat(); a = (np.arange(k)+turn)/k*2*np.pi; R = [p+n*h+r*(np.cos(a)[:, None]*x+np.sin(a)[:, None]*y) for r, h in prof]
    if cap: q.add(R[0], n)
    for A_, B_, (r0, h0), (r1, h1) in zip(R[:-1], R[1:], prof[:-1], prof[1:]):
        for i in range(k): j = (i+1) % k; o = (A_[i]+A_[j])/2-p; o = o-n*(o@n); q.add([A_[i], A_[j], B_[j], B_[i]], n*(abs(r1-r0) if h1 <= h0 else -0)+unit(o)*((h0-h1) if r1 >= r0 else (h1-h0))+n*1e-6)
    return q.out()
def tread():                                                   # a split sole: heel block and front block, cut into arrow-shaped lugs
    f = hs.LG(.0112); X = np.linspace(.03, .27, 241); q = Flat(); top, lug, cut_, arch = .0265, -.0065, .0040, .0150
    def ends(z):
        d = f(np.stack([X, np.full(241, .017), np.full(241, z)], 1)); i = np.where(d < 0)[0]
        if not len(i): return None
        a, b = i[0], i[-1]; g = lambda i, j: X[i]+(X[j]-X[i])*d[i]/(d[i]-d[j]); return g(a-1, a), g(b, b+1)
    zs = [z for z in np.arange(-.16, .24, .0005) if ends(z)]; z0, z1 = zs[0]+.0015, zs[-1]-.0015; rows, z = [], z0
    while z < z1-.004:
        in_arch = z0+.072 <= z < z0+.118; n = .046 if in_arch else .0150; e = min(z+n, z1); rows.append((z, e, arch if in_arch else lug)); z = e
        if not in_arch and z < z1-.010 and not z0+.066 <= z < z0+.074: rows.append((z, z+.0058, cut_)); z += .0058
    tip = lambda z: .0085*np.clip(min(z-z0, z1-z)/.02, 0, 1); P = lambda z, y: (lambda e: (V(e[0], y, z), V((e[0]+e[1])/2, y, z+tip(z)), V(e[1], y, z)))(ends(z))
    last = None
    for a, b, y in rows:
        A_, B_ = P(a, y), P(b, y); At, Bt = P(a, top), P(b, top); c = (A_[1]+B_[1])/2; ia = [v+(c-v)*V(.42, 0, 0) for v in (At[0], At[2])]; ib = [v+(c-v)*V(.42, 0, 0) for v in (Bt[0], Bt[2])]
        q.add([A_[0], A_[1], B_[1], B_[0]], (0, -1, 0)); q.add([A_[1], A_[2], B_[2], B_[1]], (0, -1, 0))
        for k, s in ((0, -1), (2, 1)): q.add([A_[k], B_[k], Bt[k], At[k]], (s, 0, 0)); q.add([At[k], Bt[k], ib[k//2], ia[k//2]], (0, 1, 0))
        if last is not None and last != y:
            L_ = P(a, last); o = (0, 0, 1 if last < y else -1); q.add([L_[0], L_[1], A_[1], A_[0]], o); q.add([L_[1], L_[2], A_[2], A_[1]], o)
        last = y
    for z, s in ((rows[0][0], -1), (rows[-1][1], 1)): a, b = P(z, lug), P(z, top); q.add([a[0], a[2], b[2], b[0]], (0, 0, s))
    return q.out()
def hardware(F, bw):                                           # screws, ankle joints, heel jets, palm emitters: set on the finished surface
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    b = np.cumsum([0]+[len(q[0]) for q in F.buf]); T = BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf]).tolist(), np.concatenate([q[1]+k for q, k in zip(F.buf, b)]).tolist())
    def on(p, n, far=.03): h = T.ray_cast(Vector(p+n*far), Vector(-n), far*2)[0]; return p if h is None else V(*h)
    for p, n in zip(hs.SP, hs.SQ): F.put(*puck(on(p, n), n, [(.0025, .0013), (.0038, -.0005)]), GUN, bw, True, name='screw')
    foot = lambda v: boot_w(F, v)
    for s in (1, -1):
        n = V(s, 0, .10*s); p = on(hf.A+V(0, .002, .002), unit(n), .09); n = unit(n); F.put(*puck(p, n, [(.0070, .0040), (.0095, .0072), (.0165, .0072), (.0200, .0040), (.0205, -.0060)], 10), GUN, foot, True, name='ankle')
    y = np.linspace(.046, .096, 6); P = hs.HEEL.hit(np.stack([0*y, y], 1), hs.BT, .12); N = normals(hs.BT, P, .003); F.ribbon(P+N*.0126, N, np.array([.0065, .0085, .0085, .0080, .0065, .0030]), .0014, GLOW, foot, mirror=True, taper=False, name='line')
    p, n = hs.PALM; h = T.ray_cast(Vector(p), Vector(n), .09)[0]; p = V(*h); W_ = {'handL': 1}
    F.put(*puck(p, -n, [(.0088, .0006), (.0100, .0034), (.0128, .0034), (.0150, .0012), (.0152, -.0040)], 10, False), GUN, W_, True, name='palm'); F.put(*puck(p, -n, [(.0040, .0020), (.0088, .0008)], 10), GLOW, W_, True, name='palmlight')

def lay(F, lines, m, w, lift=.0009, h=.0012):
    """Light lines set down on the finished parts: every point is moved out to the real surface under the full width of the line, so none is swallowed."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    b = np.cumsum([0]+[len(q[0]) for q in F.buf]); T = BVHTree.FromPolygons(np.concatenate([q[0] for q in F.buf]).tolist(), np.concatenate([q[1]+k for q, k in zip(F.buf, b)]).tolist())
    for P, N, wd in lines:
        n = len(P); D = np.gradient(P, axis=0); D /= length(D)[:, None]; S_ = np.cross(N, D); S_ /= length(S_)[:, None]; ww = np.broadcast_to(wd, n); up = np.full(n, -.004)
        for i in range(n):
            for k in (-.5, -.25, 0, .25, .5): o = P[i]+S_[i]*ww[i]*k+N[i]*.022; r = T.ray_cast(Vector(o), Vector(-N[i]), .04)[3]; up[i] = max(up[i], .022-r if r is not None else -.004)
        q = np.pad(up, 1, mode='edge'); up = np.maximum(up, .5*(q[:-2]+q[2:])); q = np.pad(up, 1, mode='edge'); up = np.maximum(up, (q[:-2]+q[1:-1]+q[2:])/3); F.ribbon(P+N*(up+lift)[:, None], N, wd, h, m, w, name='line')

FINE = {n: dict(gap=.0195, edge=.0125) for n in ('gaunt', 'thigh', 'thighout', 'ham', 'shin', 'calf')} | {n: dict(gap=.0125, edge=.0130) for n in ('ridge', 'shin2')}      # step sizes of the big limb plates
BUDGET = dict(chestU=520, chestL=580, ribs=500, scap=300, lat=320, latlow=200, loin0=110, loin1=110, loin2=110, midbelt=640, hip=260, seat=280, midcup=180, thighout=320, ham=260, abs0=60, abs1=150, abs2=150, abs3=200, shoulder=460, upper=260, gaunt=520, ridge=130, thigh=520, knee=240, shin=460, shin2=130, calf=360, boot=780, sole=420, toe=300, collar=520)
def boot_w(F, v): t = S(v[:, 2]-.35*(v[:, 1]-.03)-hf.A[2], .085, .140); W = F.body_w(v); a = W[:, F.B['footL']].copy(); W[:, F.B['footL']] = a*(1-t); W[:, F.B['toeL']] = a*t; return W
def build(quick=False):
    F = Figure('halflight', J, PALETTE, props=[(f'fin{s}{i+1}', 'chest', tuple(RIB[i][0]*V(1 if s == 'L' else -1, 1, 1))) for s in 'LR' for i in range(3)], arm_div=[(1.62, .150), (1.56, .172), (1.50, .180), (1.42, .190), (1.32, .240), (1.12, .31), (.78, .38), (0, .46)], groin=(.885, .165, .125))
    F.props = []; bw = lambda v: F.body_w(v); suit = hs.G(.0020); tris = lambda n: BUDGET.get(n, 120 if n.startswith('side') else 60)
    F.meta = dict(fins=[dict(bone=f'fin{s}{i+1}', side=1 if s == 'L' else -1, dir=np.round(rib_frame(i)[1]*V(1 if s == 'L' else -1, 1, 1), 4).tolist(), fan=round(float(np.radians(RIB[i][3]-RIB[i][1])), 3), mid=round(float(np.radians(RIB[1][3]-RIB[i][1])), 3), sweep=-.05, grow=RIB[i][4], late=round(i*.07, 2)) for s in 'LR' for i in range(3)])
    plates = [q for q in hs.PARTS if q[0] not in ('suit', 'gloves')];
    for n, f, box, st, m in plates:
        if n.startswith('screw'): continue
        if n == 'sole': F.put(*tread(), m, lambda v: boot_w(F, v), True, name=n); continue
        if n.startswith(('hand', 'finger')): v, t, nn = panel(*f.outline, r=.0010, edge=.013); F.put(v, t, nn, m, {'handL': 1}, True, name=n); continue
        if n in ('collar', 'midbelt'): F.put(*(neckring if n == 'collar' else beltring)(), m, bw, name=n); continue
        leg = n in ('boot', 'sole', 'toe'); out = getattr(f, 'outline', None)
        small = n.startswith(('vent', 'instep', 'jet', 'heel')); foot = n.startswith(('instep', 'jet', 'heel'))
        if out: v, t, nn = panel(*out, **(dict(r=.0012, edge=.014) if small else FINE.get(n, {}))); F.put(v, t, nn, m, (lambda v: boot_w(F, v)) if foot else bw, n in hs.MIRROR, name=n); continue      # crisp plates
        F.add(n, f, m, box, max(st, .0036) if quick else st*.85, tris(n), (lambda v: boot_w(F, v)) if leg else bw, mirror=n in hs.MIRROR, hide=[] if n == 'sole' else [suit])
    F.add('h_shell', lambda p: hs.HBASE(p-hf.HO), PLATE, (hf.HO+V(-.13, -.14, -.16), hf.HO+V(.13, .15, .14)), .0030, 2000, 'head', hard=False); parts, rim = hs.face_parts()
    for v, t, n, m in parts: F.put(v+hf.HO, t, n, m, 'head', name='h_face')
    F.ribbon(rim[0]+hf.HO, rim[1], rim[2], .0017, GUN, 'head', taper=False, name='h_rim')
    for s in (1, -1): v, t, n = hs.fin_mesh(s); F.put(v+hf.HO, t, n, PLATE, 'head', name='helmfin'); P, n, w = hs.fin_line(); F.ribbon((P+hf.HO)*V(s, 1, 1), n*V(s, 1, 1), w, .0010, LINE, 'head', name='line')
    fins(F)
    F.add('glove', grow(hf.HAND, .0015), SUIT, (hf.W-V(.06, .14, .07), hf.W+V(.12, .05, .10)), .0028, 1250, {'handL': 1}, mirror=True, hard=False)
    cover = [lambda v, f=f, n0=n0: f.reg(v if n0 == 'midabs' else np.abs(v[:, :1])*V(1, 0, 0)+v*V(0, 1, 1)) for n0, f, *_ in plates if hasattr(f, 'reg')]
    F.add('suit', both(suit, lambda p: p[..., 1]-1.672, .003), SUIT, (hs.PARTS[0][2][0], (hs.PARTS[0][2][1][0], 1.69, .22)), .0062 if quick else .0046, 10500, bw, hard=False, hide=cover, depth=.002)
    hardware(F, bw)
    lay(F, hs.lines(), GLOW, bw, h=.0022); lay(F, [(P+hf.HO, n, w) for P, n, w in hs.helmet_lines()], LINE, 'head')
    F.export(int(os.environ.get('RAYS', 12 if quick else 40))); register(F.id, {**json.load(open(f'{OUT}/cast.json'))['people'][F.id], 'height': 1.88})      # the crown, without the fins
if __name__ == '__main__': build('quick' in sys.argv[1:])
