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
PALETTE = [mat('midnight suit', (.028, .034, .056), .58, .10), mat('panel', (.095, .120, .200), .38, .45), mat('gunmetal', (.30, .33, .40), .32, .85), mat('solar seam', (1, .42, .08), .4, 0, (7.0, 2.35, .30)),
           mat('black glass', (.004, .005, .008), .07), mat('skin', (.56, .335, .235), .5), mat('sole', (.012, .012, .015), .88), mat('helmet line', (1, .62, .25), .3, 0, (11., 5.2, 1.25))]
J = skeleton((0, 1.005, -.008), (0, 1.120, -.018), (0, 1.270, -.028), (0, 1.585, -.040), (0, 1.672, -.014), hf.S, hf.E, hf.W, hf.H, hf.K, hf.A, hf.T)

# ---- ribs: pivot, lean from straight down when folded (degrees), folded length, fan when open (degrees from straight down), how much it grows
RIB = [(V(.060, 1.492, -.164), 7.5, .47, 121, 3.05), (V(.041, 1.462, -.171), 4.5, .50, 95, 3.15), (V(.022, 1.432, -.178), 1.5, .47, 62, 2.65)]
def rib_frame(i):
    p, a, L, *_ = RIB[i]; a = np.radians(a); d = unit(V(np.sin(a), -np.cos(a), .0)); x = V(np.cos(a), np.sin(a), 0); x = unit(x-d*(x@d)); return p, d, x, np.cross(x, d), L
def fins(F):
    for i in range(3):
        p, d, x, z, L = rib_frame(i); R = np.stack([x, d, z], 1); loc = lambda q, p=p, R=R: (q-p)@R
        out = poly([(-.0075, -.006), (.0075, -.006), (.0095, .10), (.0125, .22), (.0095, L-.09), (.0008, L), (-.0060, L-.12), (-.0085, .22), (-.0085, .10)])
        def blade(q, out=out, loc=loc): u = loc(q); return both(lambda _: out(u[..., :2]), lambda _: np.abs(u[..., 2])+.30*np.abs(u[..., 0])-.0046, .0012)(u)
        c = p+d*L/2; h = np.abs(d)*L/2+np.abs(x)*.02+.014; F.add(f'fin{i+1}', blade, GUN if i == 1 else PLATE, (c-h, c+h), .0022, 170, {f'finL{i+1}': 1}, mirror=True)
        F.add(f'knuckle{i+1}', cone(p-z*.010, p+z*.008, .0125), GUN, (p-.03, p+.03), .003, 90, {f'finL{i+1}': 1}, mirror=True)
        s = np.linspace(.05, L-.03, 8); n = z if z[2] < 0 else -z; i == 1 and F.ribbon(p+d*s[:, None]+n*.0046, np.tile(n, (8, 1)), np.linspace(.0062, .0026, 8), .0010, GLOW, {f'finL{i+1}': 1}, mirror=True, name='finlight')
    W_ = union(*[cone((s*.010, q[0][1]-.01, -.160), (s*q[0][0], q[0][1], q[0][2]+.010), .0165, .0130) for s in (1, -1) for q in RIB], rbox((0, 1.440, -.148), (.030, .088, .034), .014), k=.012)
    F.add('hub', W_, PLATE, ((-.09, 1.32, -.21), (.09, 1.55, -.09)), .0032, 700, {'chest': 1}, hide=[hs.G(.001)])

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

BUDGET = dict(chestU=440, chestL=520, ribs=420, abs0=60, abs1=150, abs2=150, abs3=200, back=620, backlow=260, shoulder=460, upper=260, gaunt=520, ridge=130, thigh=520, thigh2=130, knee=240, shin=460, shin2=130, calf=360, boot=900, sole=420, toe=300, collar=520)
def boot_w(F, v): t = S(v[:, 2]-.35*(v[:, 1]-.03)-hf.A[2], .085, .140); W = F.body_w(v); a = W[:, F.B['footL']].copy(); W[:, F.B['footL']] = a*(1-t); W[:, F.B['toeL']] = a*t; return W
def build(quick=False):
    F = Figure('halflight', J, PALETTE, props=[(f'fin{s}{i+1}', 'chest', tuple(RIB[i][0]*V(1 if s == 'L' else -1, 1, 1))) for s in 'LR' for i in range(3)], arm_div=[(1.62, .150), (1.56, .172), (1.50, .180), (1.42, .190), (1.32, .240), (1.12, .31), (.78, .38), (0, .46)], groin=(.885, .165, .125))
    F.props = []; bw = lambda v: F.body_w(v); suit = hs.G(.0020); tris = lambda n: BUDGET.get(n, 120 if n.startswith('side') else 60)
    F.meta = dict(fins=[dict(bone=f'fin{s}{i+1}', side=1 if s == 'L' else -1, dir=np.round(rib_frame(i)[1]*V(1 if s == 'L' else -1, 1, 1), 4).tolist(), fan=round(float(np.radians(RIB[i][3]-RIB[i][1])), 3), mid=round(float(np.radians(RIB[1][3]-RIB[i][1])), 3), sweep=-.05, grow=RIB[i][4], late=round(i*.07, 2)) for s in 'LR' for i in range(3)])
    plates = [q for q in hs.PARTS if q[0] not in ('suit', 'gloves')];
    for n, f, box, st, m in plates:
        leg = n in ('boot', 'sole', 'toe'); F.add(n, f, m, box, max(st, .0036) if quick else st*.85, tris(n), (lambda v: boot_w(F, v)) if leg else bw, mirror=n in hs.MIRROR, hide=[] if n == 'sole' else [suit])
    F.add('h_shell', lambda p: hs.HBASE(p-hf.HO), PLATE, (hf.HO+V(-.12, -.14, -.14), hf.HO+V(.12, .15, .14)), .0036, 1500, 'head', hard=False); parts, rim = hs.face_parts()
    for v, t, n, m in parts: F.put(v+hf.HO, t, n, m, 'head', name='h_face')
    F.ribbon(rim[0]+hf.HO, rim[1], rim[2], .0017, GUN, 'head', taper=False, name='h_rim')
    for s in (1, -1): v, t, n = hs.fin_mesh(9, s); F.put(v+hf.HO, t, n, PLATE, 'head', name='helmfin'); P, n, w = hs.fin_line(); F.ribbon((P+hf.HO)*V(s, 1, 1), n*V(s, 1, 1), w, .0010, LINE, 'head', name='line')
    fins(F)
    F.add('glove', grow(hf.HAND, .0015), SUIT, (hf.W-V(.06, .14, .07), hf.W+V(.12, .05, .10)), .0028, 1500, {'handL': 1}, mirror=True, hard=False)
    cover = [lambda v, f=f, n0=n0: f.reg(v if n0 == 'midabs' else np.abs(v[:, :1])*V(1, 0, 0)+v*V(0, 1, 1)) for n0, f, *_ in plates if hasattr(f, 'reg')]
    F.add('suit', both(suit, lambda p: p[..., 1]-1.672, .003), SUIT, (hs.PARTS[0][2][0], (hs.PARTS[0][2][1][0], 1.69, .22)), .0062 if quick else .0046, 13000, bw, hard=False, hide=cover, depth=.006)
    lay(F, hs.lines(), GLOW, bw); lay(F, [(P+hf.HO, n, w) for P, n, w in hs.helmet_lines()], LINE, 'head')
    F.export(int(os.environ.get('RAYS', 12 if quick else 40))); register(F.id, {**json.load(open(f'{OUT}/cast.json'))['people'][F.id], 'height': 1.88})      # the crown, without the fins
if __name__ == '__main__': build('quick' in sys.argv[1:])
