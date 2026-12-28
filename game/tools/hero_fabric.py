"""Halflight, second suit: one seamless technical fabric over a real body, cut into panels like a flight suit, with folds where he bends, light let into the cloth
and thin flexible parts only where something hits him. Outline, fork of light, helmet, fins and colours are those of the first one (hero_suit.py, hero_cast.py).

  CAST_OUT=<dir> python hero_fabric.py [quick] [keep] [old]       writes <dir>/halflight.bin and its entry in cast.json. keep: take the skin of the last run; old: on the old form

The body comes from flesh.py (character artist): FORM(p); bones and weights from flesh_skin.py as soon as it exists, until then the 34 bones of rig.py.
Bytes of a vertex beside its colour: nearness to a seam (255 on it, one less for each 0.1 mm, 0 from 25.5 mm on), which joint folds the cloth here (1..9), how much.
"""
import sys, os, time, pickle
import bpy
import numpy as np
from scipy.spatial import cKDTree
import hero_cast as hc                                         # bends the form into the A-pose first
import hero_form as hf, hero_suit as hs
from hero_cast import J, RIB, rib_frame, panel, puck, unit, lay, neckring
from rig import *
from figure import smin, VTX, weld, decimate, compact, orient
from skin_cut import Cloth, Line
flesh = bones = None
if 'old' not in sys.argv:
    try: import flesh
    except ImportError: pass
    try: import flesh_skin as bones                            # the 48 bones and their weights
    except ImportError: pass
def boot():                                                    # over the bare foot: a slim boot with a round toe box and a firm heel, no room for toes to show
    a, t = hf.A, hf.T; f = union(cone(a+V(0, .060, 0), a+V(.001, -.030, -.012), .0405, .0385), ellipsoid(a+V(-.001, -.050, -.034), (.0335, .040, .0375)), cone(a+V(.003, -.030, .022), t+V(-.004, .008, -.030), .0345, .0300), ellipsoid(t+V(.001, -.001, .004), (.0455, .0285, .0590)), k=.030); return both(f, lambda p: .003-p[..., 1], .004)
# cloth under tension spans hollows: between the buttocks, in the groin, over the navel and along the breastbone
SPAN = union(cone((0, 1.030, -.071), (0, .976, -.084), .030, .032), cone((0, .976, -.084), (0, .925, -.080), .032, .033), cone((0, .925, -.080), (0, .892, -.056), .033, .016), cone((0, 1.230, .062), (0, 1.000, .060), .024, .026), k=.03)
def cloth_form(p): q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); return smin(smin(flesh.FORM(p), SPAN(q), .034), BOOT(q), .008)
BOOT = boot(); BODY = cloth_form if flesh else hs.FORM
if flesh: hs.FORM = BODY                                       # collar and helpers of the first suit now measure on this body
ARM_, LEG_ = (flesh.ARM, flesh.LEG) if flesh else (hs.ARM, hs.sm(hs.LEG, hs.FOOT, .02)); HAND_ = flesh.HAND if flesh else hf.HAND

SUIT, PLATE, GUN, GLOW, GLASS, SATIN, RIBS, LINE = range(8)
PALETTE = [mat('midnight suit', (.013, .014, .018), .74), {**mat('panel', (.026, .028, .036), .40), 'kind': 'gloss'}, mat('gunmetal', (.080, .088, .108), .36, .75), mat('solar seam', (1, .42, .08), .4, 0, (7.0, 2.35, .30)),
           mat('black glass', (.004, .005, .008), .07), {**mat('midnight suit', (.017, .019, .027), .47), 'kind': 'suit'}, {**mat('midnight suit', (.009, .010, .013), .80), 'kind': 'rib'}, mat('helmet line', (1, .62, .25), .3, 0, (11., 5.2, 1.25))]
HS = getattr(flesh, 'HEAD_SIZE', 1.) if flesh else 1.
THICK = .0020                                                  # the cloth stands this far off the skin

# ---------------------------------------------------------------- places on the body
UA, FA, TH, SN = hf.UA, hf.FA, hf.TH, hf.SN; X3 = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
BONE = {'UA': (UA, .11), 'FA': (FA, .09), 'TH': (TH, .15), 'SN': (SN, .12)}; _fr = {n: hs.Frame(B.a, B.b, (0, 0, 1), 1.) for n, (B, _) in BONE.items()}
def stick(p, f=BODY, it=12):                                   # pull points onto the skin
    p = np.array(p, float)
    for _ in range(it): p = p-normals(f, p, .002)*np.clip(f(p), -.02, .02)[:, None]*.9
    return p
def out_from(o, d, far):                                       # from inside the body outward along d to the skin: an arm beside the trunk is never met
    r = np.arange(.012, far, .003); f = BODY(o+d*r[:, None]); i = np.where(f > 0)[0]; i = i[0] if len(i) else len(r)-1; a, b = r[max(i-1, 0)], r[i]
    for _ in range(14): m = (a+b)/2; a, b = (m, b) if BODY((o+d*m)[None])[0] < 0 else (a, m)
    return o+d*a
def Tr(deg, y): a = np.radians(deg); return out_from(V(0, y, -.018), V(np.sin(a), 0, np.cos(a)), .235)      # trunk: degrees from the front, height
def Li(b, deg, t): B, far = BONE[b]; F = _fr[b]; return out_from(F.a+F.z*t*F.L, F.dir(np.array([-np.radians(deg)]))[0], far)      # limb: 0 front, 90 outside, 180 behind, -90 inside; t along the bone
neck_y = lambda a: 1.600+.048*S(np.abs((a+np.pi) % (2*np.pi)-np.pi), .1, 1.7)      # height of the collar: low in front, up under the helmet at the sides
def Ne(deg, up): a = np.radians(deg); return out_from(V(0, neck_y(a)+up, -.034), V(np.sin(a), 0, np.cos(a)), .13)      # the neck at the line of the collar
def path(pts, n=10, f=BODY, calm=3):                          # a smooth line over the skin through places; calm: how often it is evened out
    P = stick(spline(np.array(pts), n, False), f); P[:, 0] = np.maximum(P[:, 0], 0); u = np.concatenate([[0], np.cumsum(length(np.diff(P, axis=0)))]); s = np.linspace(0, u[-1], max(8, int(u[-1]/.004))); P = np.stack([np.interp(s, u, P[:, i]) for i in range(3)], 1)
    for _ in range(calm): P[1:-1] = (P[:-2]+2*P[1:-1]+P[2:])/4; P = stick(P, f, it=3)
    return P, normals(f, P, .003)

# ---------------------------------------------------------------- folds: where cloth is pushed together it stands up in soft, uneven ridges that run together on the inner side
def ridges(u, seed, sharp=1.6): u = u+.16*np.sin(u*2.1+seed*3.7)+.10*np.sin(u*5.3+seed); return (.5+.5*np.cos(2*np.pi*u))**sharp
def bump(x, w): return np.exp(-(x/w)**2)
def limb_folds(b, t0, inner, tall, wide, n, amp, seed, lean=.35):
    """Folds round a limb near t0 (0..1 along bone b), strongest at the angle `inner` (as in Li), `tall` metres to each side, n of them; they fan out from the inner side."""
    F = _fr[b]
    def h(p):
        q = p-F.a; y = q@F.z-t0*F.L; r = length(q-F.z*(q@F.z)[..., None]); a = -np.degrees(np.arctan2(q@F.y, q@F.x))-inner; a = (a+180) % 360-180; k = np.clip(np.abs(a)/wide, 0, 2); spread = 1+.55*k
        u = n*y/(tall*2*spread)+lean*np.sin(np.radians(a)*1.5)+.12*np.sin(np.radians(a)*4+seed); return amp*ridges(u, seed)*bump(y, tall*spread*.62)*bump(a, wide)*np.clip((.14-r)/.03, 0, 1)
    return h
def fan_folds(c, axis, start, to, a0, a1, n, amp, seed):
    """Folds that run out from the place c like the ribs of a fan: from radius start to radius to, between the angles a0 and a1 around `axis` (0 = straight down)."""
    c, z = V(*c), unit(V(*axis)); x = unit(V(0, -1, 0)-z*(V(0, -1, 0)@z)); y = np.cross(z, x)
    def h(p):
        q = p-c; X, Y = q@x, q@y; r = np.hypot(X, Y); m, w = (a0+a1)/2, (a1-a0)/2; d = (np.degrees(np.arctan2(Y, X))-m+180) % 360-180; u = n*(d/(2*w))+.25*np.sin(r*38+seed); s = np.clip((r-start*.4)/(start*.8), 0, 1); e = np.clip((to-r)/(to*.55), 0, 1); return amp*ridges(u, seed, 2.0)*bump(d, w*.75)*s*s*e*e*np.clip((.10-np.abs(q@z))/.03, 0, 1)
    return h
FOLDS = [limb_folds('UA', 1.0, -14, .040, 62, 4, .0024, 1.3), limb_folds('FA', .06, 172, .026, 40, 3, .0010, 4.1), limb_folds('FA', .90, 0, .020, 200, 3, .0011, 2.2, .2),
         limb_folds('TH', 1.02, 180, .050, 66, 4, .0030, 2.7), limb_folds('TH', .86, 20, .030, 70, 2, .0012, 5.2), limb_folds('SN', .90, 0, .030, 210, 3, .0017, .6, .25),
         fan_folds((.150, 1.372, .060), (.25, 0, 1), .046, .125, -100, 55, 4, .0014, 1.9), fan_folds((.150, 1.385, -.095), (.2, 0, -1), .046, .125, -80, 80, 4, .0014, 3.3),
         fan_folds((.052, .915, .070), (.30, .15, 1), .016, .125, 20, 170, 6, .0020, 2.4), fan_folds((.090, .862, -.095), (.1, -.2, -1), .020, .110, -120, 60, 5, .0015, 5.0)]
def waist(p):                                                  # slack at the waist: folds that wrap from the hip bone forward and up
    a = np.degrees(np.arctan2(p[..., 0], p[..., 2]+.015)); y = p[..., 1]-1.075-.00055*(a-90); return .0015*ridges(y/.026, .9)*bump(y, .046)*bump(a-96, 40)*np.clip((.21-np.hypot(p[..., 0], p[..., 2]))/.02, 0, 1)
CUFF = [(0, .845), (60, .83), (120, .83), (180, .845), (240, .86), (300, .86)]
BOOT_TOP = [(0, .165), (45, .185), (90, .225), (135, .265), (180, .285), (225, .265), (270, .225), (315, .185)]
_q = np.array([Li('SN', a, t) for a, t in BOOT_TOP]); _c = _q.mean(0); _up = np.linalg.svd(_q-_c)[2][2]; _up = _up*np.sign(_up[1])
in_boot = lambda p: S(-((p-_c)@_up), -.0015, .0025)            # 1 below the edge of the boot
FORK = [V(0, 1.318, .09)]+[Tr(a, y) for a, y in ((10, 1.300), (26, 1.252), (44, 1.205), (62, 1.160), (83, 1.122))]
MARK = cKDTree(np.concatenate([path([V(0, 1.548, .06), V(0, 1.440, .09), V(0, 1.312, .09)])[0], path(FORK, calm=30)[0]]))      # his mark lies on calm cloth
def folds(p): return 1.35*(sum(f(p) for f in FOLDS)+waist(p))*S(MARK.query(p)[0], .012, .036)
def SKIN(p):                                                   # the cloth
    p = X3(p); f = BODY(p)-THICK; near = np.abs(f) < .014
    if near.any(): f = np.array(f); f[near] -= folds(p[near])+.0020*in_boot(p[near])
    return np.maximum(f, .0100-p[..., 1]) if flesh else f      # flat underneath: the sole carries him, toes never show

# ---------------------------------------------------------------- the pattern: seams and lights, left half
def pattern():
    S_, L_ = [], []; seam = lambda n, *q: S_.append((n, *path(q)))
    # two lines run over his whole length, from the wrist through the armpit and the flank down to the boot. Between them lies the stretch panel that the wings fold away into
    seam('flankF', Li('FA', -34, .90), Li('FA', -36, .80), Li('FA', -40, .55), Li('FA', -48, .22), Li('UA', -50, .92), Li('UA', -52, .66), Li('UA', -48, .46), Tr(62, 1.385), Tr(68, 1.310), Tr(77, 1.215), Tr(83, 1.122), Tr(77, 1.045), Tr(70, .985), Li('TH', 66, .14), Li('TH', 62, .36), Li('TH', 66, .60), Li('TH', 76, .84), Li('SN', 80, .06), Li('SN', 76, .19), Li('SN', 76, .25))
    seam('flankB', Li('FA', -128, .90), Li('FA', -129, .80), Li('FA', -132, .55), Li('FA', -132, .22), Li('UA', -132, .92), Li('UA', -130, .66), Li('UA', -134, .46), Tr(113, 1.390), Tr(117, 1.310), Tr(113, 1.215), Tr(106, 1.122), Tr(108, 1.045), Tr(112, .985), Li('TH', 122, .14), Li('TH', 118, .36), Li('TH', 112, .60), Li('TH', 108, .84), Li('SN', 112, .06), Li('SN', 118, .22), Li('SN', 119, .30))
    # raglan sleeves: the shoulder is one piece with the arm, up to the collar
    seam('neck', *[Ne(q, -.009) for q in (0, 22, 45, 68, 90, 112, 135, 158, 180)])      # lies under the collar, the shoulder seams end on it
    seam('raglanF', Ne(50, -.021), Tr(40, 1.560), V(.098, 1.500, .070), V(.140, 1.440, .066), Tr(62, 1.385), Tr(72, 1.376)); seam('raglanB', Ne(138, -.021), Tr(142, 1.562), V(.108, 1.500, -.110), V(.150, 1.445, -.105), Tr(113, 1.390), Tr(103, 1.384))
    seam('front', Tr(27, 1.249), Tr(24, 1.180), Tr(21, 1.090), Tr(16, 1.010), Tr(11, .950)); seam('blade', Tr(180, 1.262), Tr(162, 1.288), Tr(140, 1.306), Tr(117, 1.310)); seam('loin', Tr(180, 1.075), Tr(160, 1.066), Tr(132, 1.036), Tr(110, 1.010))
    seam('neck2', *[Ne(q, -.027) for q in (0, 22, 45, 68, 90, 112, 135, 158, 180)])
    seam('pec', Tr(60, 1.383), Tr(44, 1.346), Tr(26, 1.328), Tr(9, 1.336)); seam('delt', Li('UA', -24, .36), Li('UA', 26, .43), Li('UA', 78, .47), Li('UA', 128, .43), Li('UA', 172, .36))
    seam('tri', Li('UA', 176, .40), Li('UA', 180, .58), Li('UA', 180, .76)); seam('quad', Tr(38, .945), Li('TH', 16, .28), Li('TH', -14, .55), Li('TH', -40, .82), Li('SN', -50, -.03))
    seam('ham', Li('TH', 172, .18), Li('TH', 178, .50), Li('TH', 180, .84)); seam('calf', Li('SN', 180, .06), Li('SN', 177, .16), Li('SN', 179, .275))
    seam('waistT', Tr(0, .951), Tr(14, .956), Tr(34, .984), Tr(60, 1.012), Tr(90, 1.029), Tr(130, 1.027), Tr(180, 1.016)); seam('waistB', Tr(0, .925), Tr(14, .931), Tr(34, .960), Tr(60, .990), Tr(90, 1.007), Tr(130, 1.005), Tr(180, .994))
    ring = lambda n, b, q: seam(n, *[Li(b, a, t) for a, t in q+q[:1]])
    ring('cuff', 'FA', CUFF); ring('boot', 'SN', BOOT_TOP); ring('ankle', 'SN', [(0, .90), (60, .935), (110, .975), (180, .925), (250, .975), (300, .935)])
    ring('elbow', 'FA', [(180, -.24), (138, -.12), (128, .05), (146, .20), (180, .27), (214, .20), (232, .05), (222, -.12)]); ring('kneecap', 'SN', [(0, -.20), (38, -.13), (52, .00), (38, .10), (0, .145), (-38, .10), (-52, .00), (-38, -.13)])
    if flesh: seam('toecap', V(.090, .014, .090), V(.104, .045, .096), V(.140, .058, .106), V(.176, .040, .096), V(.196, .014, .084)); seam('stay', V(.100, .014, -.050), V(.094, .060, -.020), V(.110, .100, .010), V(.132, .105, .016), V(.156, .100, .006), V(.172, .060, -.022), V(.170, .014, -.050))
    # light: the fork is his mark; the others follow the long muscles
    P, N = path([V(0, 1.548, .06), V(0, 1.440, .09), V(0, 1.312, .09)]); P[:, 0] = 0; N[:, 0] = 0; L_.append(('stern', P, N/length(N)[:, None], np.interp(np.linspace(0, 1, len(P)), [0, .06, 1], [0, .0120, .0125])))
    lens = lambda n, w: np.interp(np.linspace(0, 1, n), [0, .10, .5, .9, 1], [0, .55*w, w, .55*w, 0])
    P, N = path(FORK, calm=30); L_.append(('fork', P, N, np.interp(np.linspace(0, 1, len(P)), [0, .94, 1], [.0120, .0042, 0])))
    for n, b, q, w in (('thigh', 'TH', [(75, .33), (76, .46), (80, .66), (92, .90)], .0105), ('fore', 'FA', [(78, .14), (84, .40), (90, .70)], .0105), ('shin', 'SN', [(60, .33), (55, .57), (54, .82)], .0100)): P, N = path([Li(b, a, t) for a, t in q], calm=30); L_.append((n, P, N, lens(len(P), w)))
    P, N = path([Tr(180, 1.500), Tr(180, 1.300), Tr(180, 1.080)]); P[:, 0] = 0; N[:, 0] = 0; L_.append(('spine', P, N/length(N)[:, None], np.interp(np.linspace(0, 1, len(P)), [0, .1, .6, 1], [0, .0075, .0055, 0])))
    P, N = path([V(hf.A[0], .036, -.090), V(hf.A[0], .070, -.090), V(hf.A[0], .104, -.075)]); L_.append(('heel', P, N, lens(len(P), .0090)))
    return S_, L_
DRAWN = ('front', 'blade', 'loin', 'toecap', 'stay', 'pec', 'delt', 'tri', 'quad', 'ham', 'calf', 'ankle')                              # seams that stay even where they do not part two panels; of all others only what parts two panels is sewn
STRETCH = lambda: [Li('UA', -92, .70), Tr(94, 1.25), Li('TH', 92, .30), Li('TH', 96, .90), Li('SN', 0, .50), Li('SN', 180, .60), Li('SN', 90, 1.02)]      # a place in every satin panel: under the arm, flank, thigh, boot
KNIT = lambda: [Li('FA', 180, .0), Li('SN', 0, .0), Li('SN', 30, .08), Tr(90, 1.017), Tr(150, 1.014), Tr(24, .955), Ne(90, -.018), Ne(0, -.018), Ne(170, -.018)]      # and in every rib-knit one: elbow, knee, waistband, neck
def across(p):                                                 # place across the ribs in millimetres (byte 17 of rib knit): along the limb at elbow and knee, up the body at waist and neck
    out = np.full(len(p), 110.)
    for j, a, b in ((hf.E, 'UA', 'FA'), (hf.K, 'TH', 'SN')): q = p-j; k = length(q) < .13; u, w = q@_fr[a].z, q@_fr[b].z; out[k] = 110+np.where(w > 0, w, np.minimum(u, 0))[k]*1e3
    k = (p[:, 1] > .90) & (np.abs(p[:, 0]) < .22) & (p[:, 1] < 1.10); out[k] = 100+(p[k, 1]-1.0)*1e3; k = p[:, 1] > 1.54; out[k] = 100+(p[k, 1]-1.62)*1e3; return np.clip(np.round(out), 0, 195)
FOLD_AT = [(1, lambda p: bump(length(p-hf.E), .085)), (3, lambda p: bump(length(p-hf.K), .110)), (5, lambda p: bump(length(p-(hf.S+V(0, -.06, 0))), .100)), (7, lambda p: bump(length(p-(hf.H+V(0, -.01, .03))), .110)), (9, lambda p: bump(p[:, 1]-1.10, .085))]
def folding(p):                                                # which joint folds the cloth here and how much; 0 where two joints meet, so that no triangle mixes them
    G = np.stack([g(p) for _, g in FOLD_AT], 1); o = np.argsort(-G, 1); a, b = (np.take_along_axis(G, o[:, k:k+1], 1)[:, 0] for k in (0, 1)); k = np.clip((a-b*1.05-.08)/.80, 0, 1); return np.where(k > 0, np.array([q[0] for q in FOLD_AT])[o[:, 0]], 0), k

plain = lambda q: {k: plain(x) for k, x in q.items()} if isinstance(q, dict) else np.round(np.asarray(q, float), 5).tolist() if isinstance(q, (np.ndarray, np.floating, tuple, list)) else q      # for json
def figure():
    fin = [(f'fin{s}{i+1}', 'chest', tuple(RIB[i][0]*V(1 if s == 'L' else -1, 1, 1))) for s in 'LR' for i in range(3)]
    F = Figure('halflight', J, PALETTE, props=fin, arm_div=[(1.62, .150), (1.56, .172), (1.50, .180), (1.42, .190), (1.32, .240), (1.12, .31), (.78, .38), (0, .46)], groin=(.885, .165, .125)); F.props = []
    if bones:                                                  # the 48 bones of the new body; everything the suit adds comes after them
        F.bones, F.parent, F.J, F.helpers = list(bones.BONES), list(bones.PARENTS), dict(bones.J), plain(bones.HELPERS)
        for n, par, pos in fin: F.bones.append(n); F.parent.append(par); F.J[n] = V(*pos)
        F.B = {n: i for i, n in enumerate(F.bones)}; k = len(F.bones)-6; F.swap = list(bones.SWAP)+[k+(i+3) % 6 for i in range(6)]
    F.meta = {**(F.meta or {}), 'fins': [dict(bone=f'fin{s}{i+1}', side=1 if s == 'L' else -1, dir=np.round(rib_frame(i)[1]*V(1 if s == 'L' else -1, 1, 1), 4).tolist(), fan=round(float(np.radians(RIB[i][3]-RIB[i][1])), 3), mid=round(float(np.radians(RIB[1][3]-RIB[i][1])), 3), sweep=-.05, grow=RIB[i][4], rest=.62, late=round(i*.07, 2)) for s in 'LR' for i in range(3)]}
    def wide(v): W = np.zeros((len(v), len(F.bones))); w = bones.weights(v); W[:, :w.shape[1]] = w; return W
    return F, wide if bones else (lambda v: F.body_w(v, arm_h=.055, leg_h=.085, knee_h=.090, elbow_h=.060))
def foot_w(F, bw, v):
    W = bw(v)
    if bones: return W
    t = S(v[:, 2]-.35*(v[:, 1]-.03)-hf.A[2], .080, .145)
    for s in 'LR': a = W[:, F.B['foot'+s]].copy(); W[:, F.B['foot'+s]] = a*(1-t); W[:, F.B['toe'+s]] += a*t
    return W

def build(quick=False):
    """The body first, then the head. The finished body is kept in the cache, so `head` as an argument only makes the head anew."""
    t0 = time.time(); say = lambda *q: print(f'{time.time()-t0:6.1f} s ', *q, flush=True); F, bw = figure(); foot = lambda v: foot_w(F, bw, v); say('body:', 'flesh.py' if flesh else 'the old form', 'weights:', 'flesh_skin.py' if bones else 'rig.py', len(F.bones), 'bones')
    keep = f'{CACHE}/fabric_body.pkl' if CACHE else None
    if keep and 'head' in sys.argv and os.path.exists(keep): F.buf, F.bytes = pickle.load(open(keep, 'rb')); helmet(F); say('new head on the finished body'); export(F, 40); return say('done')
    # ---- the cloth, left half
    step = .0046 if quick else .0034; wrist = lambda p: (p-hf.W)@_fr['FA'].z-.004
    f = lambda p: np.maximum(np.maximum(SKIN(p), p[..., 1]-1.612-np.clip((.015-p[..., 2])*1.1, 0, .050)), np.where(p[..., 0] > .2, wrist(p), -1)); c = f'{CACHE}/fabric_{step}{"_new" if flesh else "_old"}.npz' if CACHE else None
    if c and 'keep' in sys.argv and os.path.exists(c): z = np.load(c); v, t = z['v'], z['t']
    else:
        v, t = mesh(f, (0, -.004, -.22), (.62, 1.66, .22), step); say('sculpted', len(t)); v = snap(f, v, 1); v, t = decimate(v, t, 9000 if quick else 11500); e, k = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0, return_counts=True); e = np.unique(e[k == 1]); v[e[v[e, 0] < .02], 0] = 0      # the open edge of the half stays on the middle
        if c: np.savez(c, v=v, t=t)
    say('skin', len(v), 'points', len(t), 'triangles')
    def on_skin(p): q = snap(f, p, 2, .003); q[np.abs(p[:, 0]) < 2e-4, 0] = 0; return q
    v, t = weld(v, t); C = Cloth(on_skin(v), t, on_skin); seams, lights = pattern(); n0 = len(C.t); say('pattern drawn')
    for n, P, N, w in lights: C.light(n, P+N*THICK, N, w)
    for n, P, N in seams: C.seam(n, P+N*THICK, N)
    say('cut', len(seams), 'seams and', len(lights), 'lights:', n0, '->', len(C.t), 'triangles')
    # ---- panels: what lies between the seams
    lab = C.panels(); mid = C.v[C.t].mean(1); near = cKDTree(mid); m = np.full(len(C.t), SUIT); lit = np.zeros(len(C.t), bool)
    for n in C.lit: lit |= C.inside(n, mid)
    for q in STRETCH(): m[lab == lab[near.query(q)[1]]] = SATIN
    for q in KNIT(): m[lab == lab[near.query(q)[1]]] = RIBS
    for n, tip in (('toecap', hf.T+V(0, .010, .030)), ('stay', hf.A+V(0, -.055, -.050))):      # toe cap and heel are hard: what lies on the far side of their seam
        P, N_ = next((P, N) for k, P, N in seams if k == n); L = Line(P+N_*THICK, N_); e = mid[near.query(tip)[1]][None]; q = L.at(mid)[1]; m[(length(mid-tip) < .085) & (q*np.sign(L.at(e)[1][0]) > 0) & (np.abs(q) < .5)] = PLATE
    size = np.bincount(lab); say('panels', len(size), 'biggest', np.sort(size)[::-1][:16].tolist(), 'satin', int((m == SATIN).sum())); m[lit] = SATIN
    # ---- points: light lies a little deeper than the cloth around it, seams pull the cloth in
    v = C.v.copy(); N = normals(SKIN, v, .0014); flat = v[:, 0] == 0; N[flat, 0] = 0; N /= np.maximum(length(N), 1e-9)[:, None]; on = np.zeros(len(v), int); np.add.at(on, C.t.reshape(-1), np.repeat(~lit, 3)); deep = on == 0; sides = {}; v[deep] -= N[deep]*.0014; d = np.full(len(v), .03)
    for k, T in enumerate(C.t.tolist()):
        for a, b in ((0, 1), (1, 2), (2, 0)): sides.setdefault((min(T[a], T[b]), max(T[a], T[b])), []).append(lab[k])
    for n, P, N_ in seams:
        mk = C.marks.get(n)
        if not mk: say('no edges for seam', n); continue
        mk = [e for e in mk if n in DRAWN or len(set(sides.get(e, ()))) > 1]; i = np.array(sorted({a for e in mk for a in e}), int); L = Line(P+N_*THICK, N_); s, dd, h = L.at(C.v)
        if not len(i): say('parts nothing:', n); continue
        lo, hi = s[i].min(), s[i].max(); ok = (s > lo-1e-4) & (s < hi+1e-4) & (np.abs(h) < .02); d[ok] = np.minimum(d[ok], np.abs(dd[ok])); v[i] -= N[i]*.0007
    W_ = foot(v); joint, much = folding(v); F.bytes = {}
    for a in np.unique(m):                                     # one block per colour, so that colours end on the cut
        T, i = compact(C.t[m == a], np.arange(len(v))); n = 'skin'+str(a); F.bytes[n] = np.stack([across(v[i]) if a == RIBS else np.clip(255-np.round(d[i]*1e4), 0, 255), joint[i], np.round(much[i]*255)], 1).astype(int); F.put(v[i], orient(v[i], T, N[i]), N[i], int(a), lambda p, i=i: W_[i], True, True, n)
    for q in lights: band(F, bw, *q)
    parts(F, bw, foot, quick)
    if keep: pickle.dump((F.buf, F.bytes), open(keep, 'wb'))
    helmet(F); say('parts', {n: sum(len(q[1]) for q in F.buf if q[6] == n) for n in dict.fromkeys(q[6] for q in F.buf)}); export(F, int(os.environ.get('RAYS', 12 if quick else 40))); say('done')

def parts(F, bw, foot, quick):
    thin = dict(r=.0016, gap=.0150, edge=.0100); guard = lambda name, B, d, R, pts, g, m=PLATE: F.put(*panel(*hs.limb(B, d, R, pts, g, ARM_ if B in (UA, FA) else LEG_).outline, **thin), m, bw, True, name=name)
    # knee: three thin scales that slide over each other; forearm: one slim blade along the bone, shin the same
    for i, (a, b, w) in enumerate(((-.052, -.018, .030), (-.022, .022, .036), (.018, .056, .029))): guard(f'knee{i}', SN, (.05, 0, 1), .05, [(-w, a+.010), (0, a), (w, a+.010), (w*.96, b-.008), (0, b), (-w*.96, b-.008)], .0052 if i == 1 else .0042)
    guard('ulna', FA, (.35, 0, -1), .045, [(0, .036), (.020, .070), (.022, .150), (.012, .205), (-.012, .205), (-.022, .150), (-.020, .070)], .0044); guard('tibia', SN, (.05, 0, 1), .05, [(0, .082), (.020, .106), (.021, .210), (.010, .318), (-.010, .318), (-.021, .210), (-.020, .106)], .0044)
    F.put(*collar(), PLATE, bw, name='collar')
    glove(F, bw, quick)
    for n, b_, q in (('cuff', 'FA', CUFF), ('boottop', 'SN', BOOT_TOP)): P, N = path([Li(b_, x, t) for x, t in q+q[:1]]); F.put(*welt(P[:-1], N[:-1], .0085 if n == 'cuff' else .0100), PLATE, bw, True, name=n)
    if flesh:                                                  # a flat sole with a rand, hollow under the arch, low heel
        rand = both(both(grow(BOOT, .0066), lambda p: p[..., 1]-.0225-.05*np.maximum(p[..., 2]-.10, 0)-.0080*S(-p[..., 2], .010, .030), .0016), lambda p: .0005-p[..., 1], .0012); arch = cone(V(.02, -.008, .008), V(.26, -.008, .020), .0180, .0180); F.add('sole', cut(rand, arch, .002), GUN, (V(.03, -.01, -.16), V(.26, .05, .24)), .0032, 460, foot, mirror=True)
    ribs(F)

def helmet(F):                                                  # everything that belongs to the head and nothing else: swap this function and run `hero_fabric.py head` (about a minute)
    # the helmet of the first suit, as much larger as the head of the new body
    at = lambda v: hf.HO+np.asarray(v)*HS; F.add('h_shell', lambda p: hs.HBASE((p-hf.HO)/HS)*HS, PLATE, (at(V(-.13, -.14, -.16)), at(V(.13, .15, .14))), .0030, 2000, 'head', hard=False); ps, rim = hs.face_parts()
    for v, t, n, m in ps: F.put(at(v), t, n, m, 'head', name='h_face')
    F.ribbon(at(rim[0]), rim[1], np.asarray(rim[2])*HS, .0017, GUN, 'head', taper=False, name='h_rim')
    for s in (1, -1): v, t, n = hs.fin_mesh(s); F.put(at(v), t, n, PLATE, 'head', name='helmfin'); P, n, w = hs.fin_line(); F.ribbon(at(P*V(s, 1, 1)), n*V(s, 1, 1), w*HS, .0010, LINE, 'head', name='line')
    lay(F, [(at(P), n, np.asarray(w)*HS) for P, n, w in hs.helmet_lines()], LINE, 'head')

def welt(P, N, w, h=.0021):                                    # a soft raised edge round a limb: here a boot or a glove ends
    T = np.roll(P, -1, 0)-np.roll(P, 1, 0); D = np.cross(N, T); D /= length(D)[:, None]; v, t, n = hc.rings([P+D*(w*a)+N*(THICK+h*b-.0004) for a, b in ((-.52, -1.2), (-.46, .55), (-.28, 1), (.28, 1), (.46, .55), (.52, -1.2))])
    n = n*np.where((n*N[cKDTree(P).query(v)[1]]).sum(1) < 0, -1, 1)[:, None]; return v, orient(v, t, n), n
def glove(F, bw, quick):                                       # its own thin cloth from under the cuff to the fingertips, a seam along the back of every finger as on a riding glove
    f = both(grow(HAND_, .0012), lambda p: -((p-hf.W)@_fr['FA'].z)-.012, .001); v, t = mesh(f, hf.W-V(.10, .20, .10), hf.W+V(.18, .05, .14), .0030 if quick else .0021); v = snap(f, v, 1); v, t = weld(*decimate(v, t, 1700 if quick else 2100)); on = lambda p: snap(f, p, 2, .003); C = Cloth(on(v), t, on); Ls = []
    if bones:
        for i, (P, rad) in enumerate(list(bones.FINGERS)+[bones.THUMB]):
            P, rad = np.asarray(P, float), np.ravel(rad); T = np.gradient(P, axis=0); T /= length(T)[:, None]; up = V(.75, .66, 0) if i == 4 else V(0, 1, 0); D = up-T*(T@up)[:, None]; D /= length(D)[:, None]; q = P+D*rad[:len(P), None]; q[-1] = P[-1]+D[-1]*rad[-1]*.9
            if i < 4: q = np.concatenate([[V(P[0, 0]*.80, .016, .034), V(P[0, 0]*.92, .018, .062)], q])
            A, N = path(bones.h_(q*flesh.HAND_SIZE), f=f); C.seam(f'finger{i}', A, N, over=.002, tall=.007); Ls.append(Line(A, N))
    n = normals(f, C.v, .0010); d = np.full(len(C.v), .03)
    for L in Ls: s_, dd, h = L.at(C.v); ok = (s_ > -.001) & (s_ < L.L+.001) & (np.abs(h) < .007); d[ok] = np.minimum(d[ok], np.abs(dd[ok]))
    v = C.v-n*(np.clip(1-d/.0006, 0, 1)*.0005)[:, None]; F.bytes['glove'] = np.stack([np.clip(255-np.round(d*1e4), 0, 255), 0*d, 0*d], 1).astype(int); F.put(v, orient(v, C.t, n), n, SUIT, bw if bones else {'handL': 1}, True, name='glove')
def collar(n=48):                                              # a soft band laid on the neck: it follows every slope, so nothing stands off or cuts in
    a = np.arange(n)/n*360; q = np.array([Ne(x, -.002) for x in a]); R = []
    for h, w in ((.0002, 0), (.0024, .0012), (.0034, .0050), (.0034, .0060), (.0022, .0050), (-.0004, .0012)):
        N = normals(BODY, q, .004); D = np.tile(V(0, -1, 0), (n, 1)); D -= N*(D*N).sum(1)[:, None]; D /= length(D)[:, None]; q = stick(q+D*w, it=4)
        for _ in range(3): q = (np.roll(q, 1, 0)+2*q+np.roll(q, -1, 0))/4
        R.append(q+normals(BODY, q, .004)*h)
    return hc.rings(R)
def band(F, bw, n, P, N, w):                                   # the light itself: one even band with clean edges, stretched over small hollows, in the opening that was cut for it
    mid = n in ('stern', 'spine'); u = np.concatenate([[0], np.cumsum(length(np.diff(P, axis=0)))]); k = max(6, int(u[-1]/.008)); x = np.linspace(0, u[-1], k); P, N, w = np.stack([np.interp(x, u, P[:, i]) for i in range(3)], 1), np.stack([np.interp(x, u, N[:, i]) for i in range(3)], 1), np.interp(x, u, w); P = P+N*THICK
    for _ in range(4): P[1:-1] = (P[:-2]+2*P[1:-1]+P[2:])/4; N[1:-1] = (N[:-2]+2*N[1:-1]+N[2:])/4
    N /= length(N)[:, None]; T = np.gradient(P, axis=0); D = np.cross(N, T); D /= length(D)[:, None]; w = np.where(w > 1e-5, w+.0012, 0); e = [P+D*(w*q)[:, None] for q in (-.5, 0, .5)]
    for q in e: q += N*np.maximum(-SKIN(q), 0)[:, None]
    v = np.concatenate([q+N*.0006 for q in e]); i = np.arange(k-1); t = np.concatenate([np.concatenate([np.stack([i+a*k, i+1+a*k, i+1+(a+1)*k], 1), np.stack([i+a*k, i+1+(a+1)*k, i+(a+1)*k], 1)]) for a in (0, 1)]); n_ = np.concatenate([N, N, N])
    F.put(v, orient(v, t, n_), n_, GLOW, bw, not mid, False, 'light')
def ribs(F):                                                   # the folded wings: three flat ribs a side that follow the curve of the back, no box, no hinges to see
    for i in range(3):
        p, d, x, z, L = rib_frame(i); u = np.array([-.010, .02, .07, .13, .20, .28, .36, L*.90, L]); w = np.interp(u/L, [-.03, .05, .3, .75, .92, 1], [.0020, .0062, .0088, .0080, .0048, .0002]); Q = p+d*u[:, None]; Q[:, 2] = -.30
        for _ in range(80): Q[:, 2] += np.maximum(BODY(Q), 1e-6)*.7
        Q[:, 2] -= .0052; k = np.pad(Q[:, 2], 2, mode='edge'); Q[:, 2] = np.minimum(Q[:, 2], (k[:-4]+k[1:-3]+k[2:-2]+k[3:-1]+k[4:])/5); T = np.gradient(Q, axis=0); T /= length(T)[:, None]; Z = np.cross(np.tile(x, (len(Q), 1)), T); Z /= length(Z)[:, None]; v, t, N = hs.loft(Q, x*w[:, None], Z*(w*.24+.0008)[:, None])
        for s, B in ((1, 'L'), (-1, 'R')): F.put(v*V(s, 1, 1), orient(v*V(s, 1, 1), t, N*V(s, 1, 1)), N*V(s, 1, 1), PLATE, {f'fin{B}{i+1}': 1}, name=f'fin{i+1}')
        if i == 1: k = slice(2, 8); n = Z*np.where(Z[:, 2:3] < 0, 1, -1); F.ribbon((Q+n*(w*.24+.0016)[:, None])[k], n[k], np.linspace(.0046, .0020, 6), .0008, GLOW, {'finL2': 1}, mirror=True, name='finlight')

def export(F, rays):                                           # rig.export, plus the three extra bytes of the cloth
    F.export(rays); path = f'{OUT}/{F.id}.bin'; raw = bytearray(open(path, 'rb').read()); a = np.frombuffer(raw, VTX, int(np.frombuffer(raw, '<u4', 1)[0]), 16); o = 0; seen = set()
    for v, t, n, m, w, ao, name in F.buf:
        b = F.bytes.get(name)
        if b is not None:
            if name in seen: b = b.copy(); k = (b[:, 1] > 0) & (b[:, 1] < 9); b[k, 1] += 1      # the second block of a name is his right side
            seen.add(name); a['m'][o:o+len(v), 1:] = b
        o += len(v)
    open(path, 'wb').write(raw); register(F.id, {**json.load(open(f'{OUT}/cast.json'))['people'][F.id], 'height': 1.88})
if __name__ == '__main__': build('quick' in sys.argv[1:])
