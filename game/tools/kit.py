"""The crowd kit: heads, hair and hats, coats and work clothes, trousers, shoes, bags and umbrellas that all fit one skeleton and each other.
   python kit.py [part ...]    -> assets/cast/kit.bin + kit.json (every part has a near and a far version)
Parts are modelled once, on an average adult. Builds are only a table of bone scales: body.js `dress(kit, data, look)` stretches and joins the parts."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
from human import _boot_w
from figure import _decimate, weld, occlusion, write_bin, pack_weights
from rig import Figure, mat, skeleton, OUT
from rig import S
from choir import lathe
from figure import tube, orient
SLOTS = 'skin hair top trim bottom shoes accent eyewhite iris lips metal umbrella strip leather hat bag'.split(); SKIN, HAIR, TOP, TRIM, BOTTOM, SHOES, ACCENT, WHITE, IRIS, LIPS, METAL, UMBRELLA, STRIP, LEATHER, HAT, BAG = range(16)
PAL = [mat('skin', (.40, .215, .135), .55), mat('hair', (.030, .018, .012), .6), mat('top', (.125, .165, .205), .88), mat('trim', (.075, .085, .10), .88), mat('bottom', (.060, .058, .066), .92), mat('shoes', (.075, .055, .045), .6), mat('accent', (.42, .30, .12), .9), mat('eyewhite', (.66, .63, .59), .2), mat('iris', (.030, .018, .010), .12), mat('lips', (.33, .125, .085), .45), mat('metal', (.34, .34, .35), .35, .8), mat('umbrella', (.10, .22, .24), .45), mat('strip', (.74, .74, .66), .25), mat('leather', (.060, .038, .028), .5), mat('hat', (.10, .09, .10), .85), mat('bag', (.16, .12, .08), .75)]
for _p, _k in zip(PAL, 'skin hair cloth cloth cloth suit cloth eye eye skin metal gloss plain gloss cloth cloth'.split()): _p['kind'] = _k
J = skeleton((0, .950, -.005), (0, 1.065, -.014), (0, 1.205, -.022), (0, 1.468, -.030), (0, 1.552, -.010), (.160, 1.395, -.024), (.318, 1.182, -.030), (.446, 1.000, .018), (.086, .900, 0), (.096, .495, .010), (.104, .090, -.014), (.112, .030, .104))
sh, el, wr = J['armL'], J['foreL'], J['handL']; leg = J['legL'], J['shinL'], J['footL']; RH = hand_frame(J); O = V(0, 1.606, .006); K = .98; H = lambda v: np.asarray(v)*K+O; I = lambda p: (p-O)/K; W = lambda g: (lambda p: g(I(p))*K)
def fig(id): return Figure('kit_'+id, J, PAL, helpers=False, arm_div=[(1.50, .118), (1.44, .134), (1.38, .144), (1.31, .152), (1.22, .195), (1.04, .265), (.8, .32), (0, .4)], groin=(.835, .150, .115))
def neck_only(F): return lambda v: (lambda s: F._row(1, {'head': 1})*s+F._row(1, {'neck': 1})*(1-s))(S(v[:, 1], 1.485, 1.545)[:, None])
def hang(F, base, y0, y1, follow, shin=0.):
    """Cloth below the waist, shared between the hips and the leg (and lower, the shin) on that side."""
    def g(v):
        Wb = base(v); a = S(-v[:, 1], -y0, -y1)*follow; r = S(v[:, 0], -.07, .07); q = np.zeros_like(Wb); kn = S(-v[:, 1], -J['shinL'][1]-.05, -J['shinL'][1]+.14)*shin
        for n, s in (('L', r), ('R', 1-r)): q[:, F.B['leg'+n]] = a*s*(1-kn); q[:, F.B['shin'+n]] = a*s*kn
        q[:, F.B['hips']] = 1-a; m = (S(-v[:, 1], -y0-.04, -y0+.02)*(np.abs(v[:, 0]) < .27))[:, None]; return Wb*(1-m)+q*m
    return g
PARTS = {}
def part(slot, id, far, **meta):
    def deco(fn): PARTS[id] = dict(slot=slot, far=far, make=fn, meta=meta); return fn
    return deco

# ---------------------------------------------------------------- heads, each with the skin it was drawn for
HEADS = dict(
    mira=(dict(jaw=.88, chin=.82, cheek=1.06, brow=.72, nose=.90, nosew=.92, lips=1.20, lid=1.05, neck=.82, ear=.9), .7), sam=(dict(jaw=1.0, chin=1.0, brow=1.05, nosew=1.10, lips=1.12, neck=.96), 1.05), ines=(dict(jaw=.96, chin=.90, cheek=1.04, brow=.80, nose=.98, lips=1.05, fat=.60, age=.40, neck=.90), .75), oleg=(dict(jaw=1.13, chin=1.14, cheek=1.0, brow=1.32, nose=1.10, nosew=1.08, hook=.5, age=.45, neck=1.10, ear=1.05), 1.2),
    noor=(dict(jaw=.92, chin=.88, cheek=1.08, brow=.85, nose=1.02, hook=.3, lips=.90, lid=.80, fat=.15, age=1.0, neck=.85, ear=1.05), .7), abe=(dict(jaw=.98, chin=1.0, cheek=1.08, brow=1.18, nose=1.14, nosew=1.14, lips=.82, lid=.76, age=1.1, long=.007, neck=.94, ear=1.16), 1.15), yun=(dict(jaw=.92, chin=.90, cheek=1.12, brow=.85, nose=.90, nosew=1.02, lips=1.0, lid=.86, long=.004, neck=.86), .85), pip=(dict(jaw=.84, chin=.74, cheek=.98, brow=.50, nose=.74, nosew=.95, lips=1.05, lid=1.14, fat=.55, neck=.74, ear=1.02), .55))
SKINS = dict(mira=(.52, .30, .20), sam=(.105, .052, .032), ines=(.40, .215, .135), oleg=(.58, .35, .25), noor=(.30, .155, .092), abe=(.17, .085, .052), yun=(.56, .345, .225), pip=(.46, .26, .165)); AGES = dict(ines='middle', oleg='middle', noor='old', abe='old', pip='child')
def make_head(id):
    c, br = HEADS[id]; c = dict(FACE, **c); F = fig('head_'+id); f = head(c); F.add('head', W(f), SKIN, (O-V(.10, .185, .13), O+V(.10, .13, .14)), .0025, 0, neck_only(F), hard=False, regions=face_regions(I, c, [140, 230, 280, 50]), depth=.003)
    v, t, n, m, w, ao, nm = F.buf[-1]; q = I(v[t].mean(1)); y0 = -.0672-c['long']*.4; lip = (np.abs(q[:, 0]) < .0245) & (np.abs(q[:, 1]-y0) < .0090*(1-(q[:, 0]/.0262)**2)) & (q[:, 2] > .068)
    if lip.any(): F.buf[-1] = (v, t[~lip], n, m, w, ao, nm); F.buf.append((v, t[lip], n, LIPS, w, ao, 'lips'))
    eyes(F, H, c, (WHITE, IRIS, IRIS), seg=(9, 7, 5)); F.add('brow', W(browpiece(f, c, br)), HAIR, (O+V(-.056, .004, .02), O+V(.056, .036, .115)), .0015, 44, 'head', hide=[W(f)], depth=.0004); return F
for _id in HEADS: part('head', 'head_'+_id, 104, skin=list(SKINS[_id]), age=AGES.get(_id, 'adult'))(lambda id=_id: make_head(id))

# ---------------------------------------------------------------- hair and hats (a hat brings the hair that shows below it)
SK = union(ellipsoid((0, .029, -.004), (.0745, .079, .0945)), ellipsoid((0, .040, .036), (.0585, .050, .053)), ellipsoid((0, .000, .018), (.0660, .060, .062)), k=.03); HB = (O-V(.13, .13, .16), O+V(.13, .19, .14))
LOW = [(-.12, -.105), (-.070, -.105), (-.045, -.085), (-.030, -.050), (-.015, -.030), (.004, -.022), (.016, .004), (.030, .026), (.046, .043), (.058, .057), (.075, .064), (.12, .068)]
def hair_part(F, f, n, m=HAIR, box=HB, step=.0036, w='head', name='hair'): F.add(name, W(f), m, box, step, n, w, hide=[W(lambda p: SK(p)+.004)], depth=.001)
def fringe(F, y=.045, n=130): h, _ = hair_cap(hair_edge(SHORT), .0045, .0060, .0020); hair_part(F, both(h, lambda p: p[..., 1]-y-.12*np.maximum(p[..., 2], 0), .002), n, name='fringe')
def rings(F, rows, m, n=16, sx=.86, lean=0., name='hat', bill=0., w='head'):
    a = np.arange(n)*2*np.pi/n; P = np.array([np.stack([np.sin(a)*r*sx, y+lean*np.cos(a)*r+0*a, -.006+np.cos(a)*(r+bill*max(r-.09, 0)/.045*np.maximum(np.cos(a), 0)**1.5)], 1) for r, y in rows]); v, t, nn = grid(P, closed=True, edges=(0, 0, 0, 0)); F.put(H(v), t, nn, m, w, name=name)
@part('hair', 'hair_short', 46)
def _(): F = fig('hair_short'); hair_part(F, hair_cap(hair_edge(SHORT), .0040, .0165, .0034)[0], 270); return F
@part('hair', 'hair_swept', 50)
def _(): F = fig('hair_swept'); hair_part(F, hair_cap(hair_edge(LOW), .013, .022, .0036)[0], 290); return F
@part('hair', 'hair_thin', 36)
def _(): F = fig('hair_thin'); h, _ = hair_cap(hair_edge(SHORT), .0055, .0070, .0024); hair_part(F, both(h, lambda p: p[..., 1]-.040+.55*np.maximum(p[..., 2], 0), .004), 190); return F
FACE_GAP = lambda p: ellipsoid((0, -.055, .118), (.0690, .1180, .0980))(p)
def curtain(y1, r=.0850): return lambda p: np.maximum(cut(union(grow(SK, .0165), cone((0, .01, -.012), (0, y1, -.022), r, r*.93), k=.03), FACE_GAP, .012)(p)-.0020*np.sin(np.arctan2(p[..., 0], -p[..., 2])*21+p[..., 1]*14)-.0015*np.sin(np.arctan2(p[..., 0], -p[..., 2])*9+2), y1-.012*np.cos(np.arctan2(p[..., 0], p[..., 2])*2)-p[..., 1])
@part('hair', 'hair_bob', 60)
def _(): F = fig('hair_bob'); hair_part(F, curtain(-.092), 330, step=.0040); return F
@part('hair', 'hair_long', 70)
def _():
    F = fig('hair_long'); f = union(curtain(-.105, .0825), lambda p: ellipsoid((0, -.150, -.068), (.0700, .155, .0370))(p)-.0022*np.sin(p[..., 0]*170+p[..., 1]*12), k=.03); hair_part(F, f, 380, box=(O-V(.13, .33, .16), O+V(.13, .15, .13)), step=.0044, w=lambda v: (lambda s: F._row(1, {'head': 1})*s+F._row(1, {'chest': .6, 'neck': .4})*(1-s))(S(v[:, 1], 1.36, 1.54)[:, None])); return F
@part('hair', 'hair_bun', 60)
def _():
    F = fig('hair_bun'); cap, _ = hair_cap(hair_edge(LOW), .0060, .0100, .0022, (1, 0)); knot = ellipsoid((0, .078, -.112), (.040, .037, .034)); hair_part(F, union(cap, lambda q: knot(q)-.0024*np.sin(np.arctan2(q[..., 0], q[..., 1]-.078)*3+(q[..., 2]+.11)*120), k=.014), 330); return F
@part('hair', 'hair_curls', 64)
def _():
    F = fig('hair_curls'); e = hair_edge([(a, b+.004) for a, b in LOW]); f = lambda p: np.maximum(ellipsoid((0, .040, -.016), (.108, .104, .116))(p)-.0062*np.sin(p[..., 0]*105+1)*np.sin(p[..., 1]*105)*np.sin(p[..., 2]*105+.5)-.004*np.sin(p[..., 0]*48)*np.sin(p[..., 2]*48+1), e(p)*.8); hair_part(F, f, 420, step=.0042); return F
@part('hair', 'hat_beanie', 60)
def _():
    F = fig('hat_beanie'); w = lambda p: np.arctan2(p[..., 0], p[..., 2]); rim = lambda p: p[..., 1]-.030-.10*p[..., 2]; f = lambda p: np.maximum(union(grow(SK, .0115), ellipsoid((0, .085, -.022), (.060, .050, .066)), k=.03)(p)-.0050*S(-rim(p), -.030, -.022)-.0013*np.sin(w(p)*26), -rim(p)+.006); hair_part(F, f, 290, HAT, name='hat'); fringe(F, .034, 110); return F
@part('hair', 'hat_cap', 64)
def _():
    F = fig('hat_cap'); f = lambda p: np.maximum(union(grow(SK, .0125), ellipsoid((0, .066, .012), (.0880, .046, .112)), k=.02)(p), .040+.02*np.maximum(-p[..., 2], 0)/.1-p[..., 1]); peak = lambda p: np.maximum(np.abs(p[..., 1]-.046+.42*np.maximum(p[..., 2]-.075, 0)+5*p[..., 0]**2)-.0034, length(p[..., [0, 2]]*V(.92, 1)-V(0, .052))-.0880); hair_part(F, union(f, lambda p: np.maximum(peak(p), .05-p[..., 2]), k=.006), 320, HAT, name='hat', box=(O-V(.13, .02, .16), O+V(.13, .16, .17))); fringe(F, .044, 120); return F
@part('hair', 'hat_rain', 70)
def _(): F = fig('hat_rain'); rings(F, [(.004, .1300), (.055, .1270), (.085, .1080), (.0935, .0620), (.0975, .0540), (.1390, .0180), (.1400, .0150), (.0960, .0480)], HAT, 18, .90, .03); fringe(F, .050, 120); return F
@part('hair', 'hat_hard', 70)
def _():
    F = fig('hat_hard'); rings(F, [(.004, .1400), (.050, .1350), (.083, .1100), (.0980, .0680), (.0990, .0520), (.1130, .0480), (.1135, .0445), (.0960, .0480)], HAT, 18, .88, .0, bill=.030); F.put(H(np.array([(-.010, .134, .058), (.010, .134, .058), (-.010, .147, 0), (.010, .147, 0), (-.010, .134, -.070), (.010, .134, -.070)])), np.array([(0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 4)]), np.array([(0, .8, .6)]*2+[(0, 1., 0)]*2+[(0, .8, -.6)]*2), HAT, 'head', name='ridge'); fringe(F, .044, 120); return F
@part('hair', 'hat_scarf', 64)
def _():
    F = fig('hat_scarf'); gap = lambda p: ellipsoid((0, -.050, .112), (.0640, .1050, .0900))(p); f = lambda p: np.maximum(cut(union(grow(SK, .0105), cone((0, -.01, -.006), (0, -.135, -.018), .0760, .0720), k=.03), gap, .008)(p)-.0022*np.sin(p[..., 1]*70+p[..., 2]*60)*S(-p[..., 2], -.05, .06), -.128-.35*p[..., 2]-p[..., 1]); tail = lambda p: ellipsoid((0, -.115, -.094), (.034, .060, .014))(p); hair_part(F, union(f, tail, k=.012), 360, HAT, name='hat', step=.0040, w=neck_only(F)); return F

# ---------------------------------------------------------------- tops
T = union(ellipsoid((0, 1.245, -.018), (.134, .165, .098)), ellipsoid((0, 1.070, -.012), (.120, .13, .092)), ellipsoid((0, .945, -.012), (.142, .11, .108)), cone((-.105, 1.385, -.028), (.105, 1.385, -.028), .050), pair(cone((.02, 1.470, -.034), (.138, 1.408, -.030), .034, .030)), pair(ellipsoid((.058, 1.310, .046), (.066, .056, .036))), k=.06); TF_ = Frame((0, .9, -.018), (0, 1.5, -.018), (0, 0, 1), .14); G, Lu, Lv = along(sh, el, wr); ud = (wr-el)/Lv; ANG = lambda p: np.arctan2(p[..., 0], p[..., 2]+.013)
def fall(w0=.134, w1=.174, d0=.098, d1=.134, y0=1.08, y1=.74): return lambda p: (lambda t: (length(np.stack([p[..., 0]/(w0+(w1-w0)*t), (p[..., 2]+.013)/(d0+(d1-d0)*t)], -1))-1)*(d0+(d1-d0)*t)*.95)(np.clip((y0-p[..., 1])/(y0-y1), 0, 1.25))
def garb(thick=.0165, hem=.745, skirt=None, quilt=None, sleeve=(.0600, .0510, .0430), short=None, neck=.062, waist=.0040, folds=.0062, solid=.055, bunches=1.):
    """A top as one solid: torso, skirt part and sleeves, hollow at the neck and below the hem. quilt = (height of a channel, depth)."""
    skirt = skirt or both(fall(y1=min(hem, .74)), lambda p: np.maximum(p[..., 1]-1.10, hem-.2-p[..., 1]), .05); base = union(T, skirt, k=.05)
    def body_(p): y = p[..., 1]; w = ANG(p); d = base(p)-thick-folds*S(-y, -1.02, -.80)*np.sin(w*7+.5)-waist*np.exp(-((y-1.06)/.06)**2)*ridge(w*5+y*25); return d-(quilt[1]*puff(y/quilt[0]+.05*np.cos(w), 2.3) if quilt else 0)
    def arm(p):
        s, w = G(p); d = union(cone(sh, el, sleeve[0], sleeve[1]), cone(el, wr, sleeve[1], sleeve[2]), ellipsoid(sh+V(.003, 0, 0), (sleeve[0]+.002, sleeve[0]+.004, sleeve[0]+.003)), k=.022)(p); return d-(quilt[1]*.8*puff(s/quilt[0]*1.15, 2.3)*S(s, .02, .08) if quilt else 0)-bunches*(bunch(s, w, Lu, .10, .0110, 46)+bunch(s, w, Lu+Lv-.05, .05, .0055, 80, 0, .4))
    end = (lambda p: (p-wr)@ud+.004) if short is None else (lambda p: (p-el)@ud-short); core = union(body_, pair(both(arm, end, .006)), k=.028); whole = cut(core, cone((0, 1.42, -.030), (0, 1.62, -.012), neck), .006); whole = both(whole, lambda p: hem-p[..., 1], .008); return cut(whole, both(grow(base, -.004), lambda p: p[..., 1]-hem-solid, .003), .003), base
def box_(hem, x=.52): return (-x, hem-.035, -.215), (x, 1.52, .205)
def forearms(F):
    fo = union(cone(el, mix(el, wr, .35), .0420, .0405), cone(mix(el, wr, .30), wr+ud*.012, .0405, .0275), ellipsoid(mix(el, wr, .26)+V(.010, 0, -.002), (.034, .062, .040)), k=.03); EF = Frame(el, wr, (0, 0, 1), .05); F.put(*band(fo, EF, .020, Lv+.012, 8, 4, edges=(0, 0, 0, 0)), SKIN, F.body_w, mirror=True, name='forearm'); F.put(*band(cone(el-ud*.03, wr, .0600, .0500), EF, .028, .064, 9, 2, np.array([0, .005, 0])[:, None], lip=.012), TOP, {'foreL': 1}, mirror=True, name='cuff')
def collar(F, m, r=.0800, h=.078, puffs=1, bump=.010, n=14, rise=.012, y=1.428, front=.012): F.put(*collar_ring((0, y, -.030), (0, y+h, -.012), r, r+.002, n, puffs, bump, .018, front, rise=rise), m, F.body_w, name='collar')
def flap(whole, y1, h=.0055, x=.012): return emboss(whole, TF_, [(x, .60), (x, .60), (x+.018, .50), (x+.004, .40), (x, y1), (x, y1), (.30, y1), (.30, .60), (.30, .60)], h, .0018)
def pockets(whole, y=.14, h=.0045, w_=.095):
    for s in (1, -1): whole = emboss(whole, TF_, [(s*a, b) for a, b in [(.055, y-.01), (.055, y-.01), (.055+w_, y+.025), (.055+w_, y+.025), (.063+w_, y), (.063+w_, y), (.063, y-.035), (.063, y-.035)]][::s], h, .0016)
    return whole
@part('top', 'top_raincoat', 150, long=True)
def _():
    F = fig('top_raincoat'); whole, _ = garb(); hood = lambda p: union(ellipsoid((0, 1.438, -.108), (.088, .050, .046)), ellipsoid((0, 1.395, -.128), (.060, .060, .030)), k=.03)(p); whole = pockets(flap(whole, -.18)); F.add('coat', union(whole, hood, k=.016), TOP, box_(.745), .0056, 860, hang(F, F.body_w, .94, .74, .66)); collar(F, TOP, h=.060); return F
@part('top', 'top_puffer', 150)
def _(): F = fig('top_puffer'); whole, _ = garb(.0235, .835, quilt=(.078, .0125), sleeve=(.0680, .0610, .0490), folds=.002, waist=0., bunches=.5); F.add('coat', whole, TOP, box_(.835, .54), .0058, 980, hang(F, F.body_w, .96, .82, .45)); collar(F, TRIM, .0830, .080, 2, .008); return F
@part('top', 'top_long', 170, long=True)
def _():
    F = fig('top_long'); whole, base = garb(.0185, .560, both(fall(.134, .178, .098, .140, 1.08, .56), lambda p: np.maximum(p[..., 1]-1.10, .36-p[..., 1]), .05), sleeve=(.0610, .0530, .0470)); whole = pockets(flap(whole, -.37), .06); lap = [(.0, .30), (.0, .30), (.030, .40), (.075, .47), (.075, .47), (.066, .54), (.066, .54), (.02, .56), (.0, .48)]
    whole = emboss(emboss(whole, TF_, lap, .0060, .0018), TF_, [(-a, b) for a, b in lap][::-1], .0060, .0018); F.add('coat', whole, TOP, box_(.560), .0060, 960, hang(F, F.body_w, .96, .62, .80, .35)); F.put(*band(grow(base, .0225), TF_, .155, .195, 20, lip=.012), TRIM, {'spine': .8, 'hips': .2}, name='belt'); collar(F, TOP, .0790, .055, 1, .012, front=.020); return F
@part('top', 'top_sweater', 130)
def _(): F = fig('top_sweater'); whole, _ = garb(.0105, .860, sleeve=(.0540, .0465, .0395), neck=.058); F.add('coat', whole, TOP, box_(.860), .0056, 800, hang(F, F.body_w, .96, .84, .35)); collar(F, TRIM, .0700, .030, 1, .006, 12, rise=.02); return F
@part('top', 'top_hoodie', 150)
def _():
    F = fig('top_hoodie'); whole, base = garb(.0150, .850, sleeve=(.0590, .0510, .0420)); hood = lambda p: union(ellipsoid((0, 1.450, -.094), (.098, .056, .058)), pair(cone((.070, 1.462, -.040), (.030, 1.400, .068), .026, .016)), k=.03)(p); whole = emboss(whole, TF_, [(-.105, .10), (-.105, .10), (-.070, .20), (-.070, .20), (.070, .20), (.070, .20), (.105, .10), (.105, .10), (.105, .055), (.105, .055), (-.105, .055), (-.105, .055)], .0065, .0018); F.add('coat', union(whole, hood, k=.012), TOP, box_(.850), .0056, 880, hang(F, F.body_w, .96, .84, .35)); return F
@part('top', 'top_work', 170, work=True)
def _():
    F = fig('top_work'); whole, base = garb(.0150, .835, sleeve=(.0565, .0490, .0410)); y, x = np.array(F.arm_div)[::-1].T; D = lambda p: np.abs(p[..., 0])-(np.interp(p[..., 1], y, x)+.002); whole = emboss(whole, TF_, [(-.008, .60), (-.008, .60), (.008, .60), (.008, .60), (.008, -.1), (.008, -.1), (-.008, -.1), (-.008, -.1)], -.004, .0016); garment(F, 'coat', whole, [(TRIM, lambda p: -D(p), 560), (TOP, D, 420)], box_(.835), .0056, hang(F, F.body_w, .96, .84, .35))
    for h in (.075, .235): F.put(*band(grow(base, .0215), TF_, h, h+.040, 18, edges=(0, 0, 0, 0)), STRIP, F.body_w, name='strip')
    F.inlay(['coat'], [TF_.hit([(s*.080, z) for z in np.linspace(.27, .50, 5)], whole) for s in (1, -1)], .034, STRIP, F.body_w, .0022, .04, name='strip2'); collar(F, TOP, .0740, .040, 1, .006, 12); return F
@part('top', 'top_apron', 160, work=True)
def _():
    F = fig('top_apron'); whole, base = garb(.0110, .860, sleeve=(.0540, .0480, .0400), short=.040, neck=.058); F.add('coat', whole, TOP, box_(.860, .46), .0056, 640, hang(F, F.body_w, .96, .84, .35)); forearms(F); collar(F, TOP, .0700, .034, 1, .006, 12)
    ys = np.array([.455, .40, .33, .26, .195, .14, .05, -.06, -.17, -.28, -.36]); hw = np.array([.078, .082, .090, .118, .165, .185, .192, .196, .198, .198, .196]); f = union(grow(base, .0190), fall(.140, .162, .108, .130, 1.08, .56), k=.03); F.put(*lay(f, TF_, hw[:, None]*np.linspace(-1, 1, 8)[None], ys[:, None], (.0035*np.sin(np.linspace(0, 9, 8)))[None]*S(-ys, -.1, .3)[:, None], lip=.007), ACCENT, hang(F, F.body_w, .96, .62, .85, .25), name='apron')
    F.put(*band(grow(base, .0205), TF_, .178, .206, 18, lip=.008), ACCENT, {'spine': .8, 'hips': .2}, name='tie'); F.inlay(['coat'], [TF_.hit([(s*.068, .45), (s*.066, .52), (s*.060, .57)], whole) for s in (1, -1)], .018, ACCENT, F.body_w, .003, .03, name='strap'); return F
@part('top', 'top_tunic', 160, long=True)
def _():
    F = fig('top_tunic'); whole, base = garb(.0110, .500, both(fall(.126, .182, .094, .146, 1.08, .50), lambda p: np.maximum(p[..., 1]-1.10, .30-p[..., 1]), .05), sleeve=(.0540, .0475, .0450), folds=.0095); F.add('coat', whole, TOP, box_(.500), .0060, 900, hang(F, F.body_w, .96, .60, .84, .40)); F.put(*band(grow(base, .0165), TF_, .150, .205, 20, 2, np.array([0, .004, 0])[:, None], lip=.010), ACCENT, {'spine': .8, 'hips': .2}, name='sash'); collar(F, TRIM, .0700, .040, 1, .005, 12); return F
@part('top', 'top_bib', 160, work=True)
def _():
    F = fig('top_bib'); shirt, base = garb(.0100, .860, sleeve=(.0545, .0480, .0400), short=.040, neck=.058); y, x = np.array(F.arm_div)[::-1].T; bib = lambda p: np.maximum(np.abs(p[..., 0])-(np.interp(p[..., 1], y, x)+.002), p[..., 1]-1.115); whole = lambda p: shirt(p)-.0050*np.clip(.5-bib(p)/.004, 0, 1); garment(F, 'coat', whole, [(TOP, bib, 640), (BOTTOM, lambda p: -bib(p), 200)], box_(.860, .46), .0056, hang(F, F.body_w, .96, .84, .35)); forearms(F); collar(F, TOP, .0700, .026, 1, .005, 12)
    hs = np.array([.20, .27, .34, .41, .455]); hw = np.array([.128, .116, .100, .088, .084]); F.put(*lay(grow(base, .0185), TF_, hw[:, None]*np.linspace(-1, 1, 6)[None], hs[:, None], lip=.008), BOTTOM, F.body_w, name='bib'); XF = Frame((0, 1.32, -.018), (1, 1.32, -.018), (0, 0, 1), .10); q = np.radians(np.linspace(-18, -205, 12))*.10; F.put(*lay(grow(T, .0165), XF, np.tile(q, (2, 1)), np.array([.062, .092])[:, None], lip=.007), BOTTOM, F.body_w, mirror=True, name='strap')
    for s in (1, -1): F.put(*bevel_box(TF_.hit([(s*.070, .440)], grow(base, .0195))[0], (.009, .007, .003), .002), METAL, 'chest', name='clip')
    return F

# ---------------------------------------------------------------- below the waist
LF = Frame(leg[0], leg[2], (0, 0, 1), .07); LT = np.linalg.norm(leg[2]-leg[0]); G2, Lu2, Ls2 = along(*leg)
def trouser(F, r, end, folds=1., m=BOTTOM):
    def tr(p): s, w = G2(p); return union(cone(leg[0]+V(.004, 0, 0), leg[1], r[0], r[1]), cone(leg[1], leg[2], r[1], r[2]), ellipsoid(mix(leg[0], leg[1], .42)+V(.006, 0, .014), (r[0]*.8, .16, r[0]*.79)), k=.035)(p)-folds*(bunch(s, w, Lu2+.01, .085, .0080, 50, np.pi)+bunch(s, w, Lu2+Ls2-.05, .05, .0070, 66, 0, .6))
    hs = np.array([.0, .20, .32, .375, .425, .48, .60, LT-end-.075, LT-end-.035, LT-end]); a = np.arange(9)*2*np.pi/9; F.put(*lay(tr, LF, np.tile(a*.07, (len(hs), 1)), hs[:, None]+0*a[None], closed=True, lip=.012, edges=(0, 1, 0, 0), far=.115), m, F.body_w, mirror=True, name='trousers')
@part('bottom', 'bottom_trousers', 84)
def _(): F = fig('bottom_trousers'); trouser(F, (.080, .060, .054), .012); return F
@part('bottom', 'bottom_slim', 84)
def _(): F = fig('bottom_slim'); trouser(F, (.074, .051, .039), .022, .7); return F
@part('bottom', 'bottom_loose', 84)
def _(): F = fig('bottom_loose'); trouser(F, (.088, .076, .076), .045, 1.3); return F
@part('bottom', 'bottom_skirt', 110)
def _():
    F = fig('bottom_skirt'); f = fall(.128, .190, .096, .160, 1.02, .42); a = np.arange(20)*2*np.pi/20; hs = np.array([1.0, .92, .84, .75, .66, .57, .49, .42])-.9; b = np.where(np.arange(20) % 2, .007, -.004)[None]*S(-hs, .0, .35)[:, None]; F.put(*lay(f, TF_, np.tile(a*.14, (8, 1)), hs[:, None]+0*a[None], b, closed=True, lip=.006, inner=True, edges=(0, 1, 0, 0)), BOTTOM, hang(F, F.body_w, .96, .62, .88, .45), name='skirt')
    LL = union(cone(leg[0], leg[1], .072, .050), cone(leg[1], leg[2], .049, .036), ellipsoid(mix(leg[1], leg[2], .28)+V(.003, 0, -.018), (.044, .10, .046)), k=.03); a = np.arange(8)*2*np.pi/8; h2 = np.array([.30, .40, .46, .56, .66, LT-.02]); F.put(*lay(LL, LF, np.tile(a*.07, (6, 1)), h2[:, None]+0*a[None], closed=True, edges=(0, 0, 0, 0), far=.115), TRIM, F.body_w, mirror=True, name='tights'); return F
def shoe_part(id, n, shaft, r, **kw): F = fig(id); f, P = boot(J, cone(leg[1], leg[2], *r), shaft=shaft, **kw); lo, hi = P.min(0), P.max(0); F.add('shoe', lambda p: np.maximum(f(p), .003-p[..., 1]), SHOES, ((lo[0]-.03, -.003, lo[1]-.03), (hi[0]+.03, shaft+.03, hi[1]+.015)), .0042, n, lambda v: _boot_w(F, J, v), mirror=True); return F
@part('shoes', 'shoes_low', 40)
def _(): return shoe_part('shoes_low', 124, .115, (.05, .035), w=.96)
@part('shoes', 'shoes_boots', 48)
def _(): return shoe_part('shoes_boots', 160, .290, (.060, .050), w=1.04, ease=.016)

# ---------------------------------------------------------------- hands, held things, bags
def hand_part(id, side, grip):
    F = fig(id); hf = hand(.0105 if grip else None, .96, curl=1.3); o = J['handL']; g = lambda p: hf((p-o)@RH); m = V(1 if side == 'L' else -1, 1, 1); c = (o+RH@V(.006, .06, .012))*m; h = V(.09, .13, .09); F.add('hand', g if side == 'L' else flipx(g), SKIN, (c-h, c+h), .0032, 132, {'hand'+side: 1}, hard=False); return F
for _s in 'LR':
    for _g in (0, 1): part('hand'+_s, f'hand{_s}_'+('grip' if _g else 'open'), 18)(lambda s=_s, g=_g: hand_part(f'hand{s}_'+('grip' if g else 'open'), s, g))
def rod(side): m = V(1 if side == 'L' else -1, 1, 1); return (J['handL']+RH@ROD*.96)*m, RH[:, 0]*m, RH[:, 1]*m
GRIP = {s: rod(s)[1].round(4).tolist() for s in 'LR'}
def canopy(F, a, u, r, n, m, bone, top, sag=.42, k=16):
    x = np.cross(u, (0, 0, 1) if abs(u[2]) < .8 else (1, 0, 0)); x /= np.linalg.norm(x); y = np.cross(u, x); an = np.arange(k)*2*np.pi/k; rib = np.where(np.arange(k) % 2, 1, 0); rows = []
    for q in n: rr = r*q*(1-.055*rib*q); d = top-r*sag*q**2.1+rib*.012*q; rows.append(a+u*d[:, None]+(x*np.cos(an)[:, None]+y*np.sin(an)[:, None])*rr[:, None])
    F.put(*grid(np.array(rows), closed=True, inner=True, lip=.003, edges=(0, 0, 0, 0)), m, bone, name='canopy')
@part('hold', 'umbrella_open', 60, side='R', carry='R', hold=[.115, .815, .215], grip=GRIP)
def _():
    F = fig('umbrella_open'); a, u, _ = rod('R'); canopy(F, a, u, .56, (.012, .34, .70, 1.), UMBRELLA, 'handR', .80); P = lambda rows, m, k=6: F.put(*lathe(rows, a, u, k), m, 'handR', name='shaft'); P([(-.10, 0), (-.10, .012), (.075, .0125), (.085, .0065)], LEATHER, 7); P([(.085, .0055), (.79, .0055)], METAL, 5); P([(.785, .010), (.835, .003), (.835, 0)], METAL, 5); return F
@part('hold', 'umbrella_shut', 30, side='R', grip=GRIP)
def _(): F = fig('umbrella_shut'); a, _, d = rod('R'); P = lambda rows, m, k=7: F.put(*lathe(rows, a, d, k), m, 'handR', name='shaft'); P([(-.055, 0), (-.055, .011), (.05, .0115), (.055, .009)], LEATHER); P([(.055, .013), (.16, .030), (.40, .024), (.58, .006)], UMBRELLA); P([(.57, .005), (.64, .003), (.64, 0)], METAL, 5); return F
@part('hold', 'bag_shopping', 40, side='L', grip=GRIP)
def _():
    F = fig('bag_shopping'); a, u, _ = rod('L'); d = V(0, -1, 0); c = a+d*.27; x = u-d*(u@d); x /= np.linalg.norm(x); z = np.cross(x, -d); R = np.stack([x, -d, z], 1); F.put(*bevel_box(c, (.115, .125, .055), .018, R), BAG, 'handL', name='bag')
    for s in (1, -1): v, t, n = tube(np.array([c+x*-.06+z*s*.045-d*.12, a+x*-.030+z*s*.004, a+x*.030+z*s*.004, c+x*.06+z*s*.045-d*.12]), .0045, 4); F.put(v, orient(v, t, n), n, LEATHER, 'handL', name='handle')
    return F
def straps(F, x0, x1, m, a0=58, a1=-228, back=.0255): XF = Frame((0, 1.32, -.018), (1, 1.32, -.018), (0, 0, 1), .10); q = np.radians(np.linspace(a0, a1, 15))*.10; F.put(*lay(grow(T, back), XF, np.tile(q, (2, 1)), np.array([x0, x1])[:, None], lip=.012), m, F.body_w, mirror=True, name='straps')
@part('bag', 'bag_pack', 60)
def _():
    F = fig('bag_pack'); c = V(0, 1.225, -.205)
    for o_, h_, b_, m_ in ((V(0, 0, 0), (.135, .190, .070), .030, BAG), (V(0, -.060, -.072), (.100, .085, .024), .014, BAG), (V(0, .155, -.020), (.128, .048, .070), .028, TRIM), (V(0, .046, -.075), (.020, .020, .004), .003, STRIP)): F.put(*bevel_box(c+o_, h_, b_), m_, {'chest': .8, 'spine': .2}, name='pack')
    straps(F, .062, .096, LEATHER); return F
@part('bag', 'bag_courier', 60, work=True)
def _():
    F = fig('bag_courier'); c = V(0, 1.255, -.285)
    for o_, h_, b_, m_ in ((V(0, 0, 0), (.205, .215, .150), .018, BAG), (V(0, .205, 0), (.210, .016, .155), .008, TRIM), (V(0, .040, -.151), (.150, .026, .003), .002, STRIP), (V(0, -.030, -.151), (.150, .010, .003), .002, STRIP)): F.put(*bevel_box(c+o_, h_, b_), m_, {'chest': .8, 'spine': .2}, name='box')
    straps(F, .062, .100, LEATHER); return F
@part('bag', 'bag_satchel', 50)
def _():
    F = fig('bag_satchel'); w = {'hips': .75, 'legL': .25}; c = V(.212, .900, -.010); R = rot_m((0, 1.45, .06)); F.put(*bevel_box(c, (.130, .095, .040), .016, R), BAG, w, name='bag'); F.put(*bevel_box(c+R@V(0, .030, .040), (.124, .062, .006), .004, R), LEATHER, w, name='flap'); bn = V(.62, .785, 0)/np.hypot(.62, .785); mid = V(.030, 1.215, -.018); BF = Frame(mid-bn, mid+bn, (0, 0, 1), .2); F.put(*band(grow(union(T, fall(), k=.05), .0275), BF, 1-.016, 1+.016, 24, lip=.012, far=.6), LEATHER, F.body_w, name='strap'); return F

# ---------------------------------------------------------------- builds: (length, thickness) for limbs, (width, height, depth) for the rest
def build(torso=(1, 1, 1), belly=(1, 1, 1), hips=(1, 1, 1), arm=(1, 1), leg=(1, 1), head=1., neck=(1, 1, 1), hand=1., foot=1.): return dict(hips=hips, spine=belly, chest=torso, neck=neck, head=(head,)*3, arm=arm, fore=arm, hand=(hand,)*3, leg=leg, shin=leg, foot=(foot,)*3, toe=(foot,)*3)
BUILDS = dict(average=build(), slim=build((.92, 1.01, .92), (.88, 1.01, .88), (.90, 1, .92), (1.01, .88), (1.03, .88), .99, (.94, 1.03, .94), .97, .97), curvy=build((.90, .97, .98), (.90, .97, .92), (1.06, .98, 1.08), (.95, .90), (.96, 1.0), .97, (.90, 1, .90), .92, .92), broad=build((1.14, 1.03, 1.12), (1.10, 1.02, 1.10), (1.05, 1, 1.05), (1.03, 1.14), (1.02, 1.08), 1.02, (1.14, .98, 1.12), 1.06, 1.05), heavy=build((1.18, .99, 1.28), (1.32, 1, 1.50), (1.24, 1, 1.30), (.98, 1.20), (.96, 1.20), 1.03, (1.18, .92, 1.18), 1.04, 1.03),
    elder=build((.96, .92, 1.06), (1.02, .92, 1.10), (1.0, .96, 1.04), (.96, .95), (.92, .96), .98, (.92, .95, .95), .98, .97), child=build((.66, .66, .76), (.70, .66, .80), (.68, .68, .76), (.66, .70), (.66, .72), .90, (.72, .68, .74), .70, .72), small_child=build((.53, .50, .66), (.58, .50, .72), (.56, .54, .68), (.49, .60), (.47, .62), .84, (.62, .50, .64), .56, .58))

# ---------------------------------------------------------------- far versions, shading, file
def far_of(F, n):
    """The same part with about n triangles: pieces are simplified per material, small ones dropped, weights copied from the nearest near vertex."""
    from scipy.spatial import cKDTree
    mats = {}
    for v, t, nn, m, w, ao, nm in F.buf:
        if m in (WHITE, IRIS, LIPS) or nm in ('brow', 'ridge', 'clip', 'strip2'): continue
        mats.setdefault(m, []).append((v, t, nn, w))
    area = {m: sum(length(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])).sum()/2 for v, t, _, _ in L) for m, L in mats.items()}; tot = sum(area.values()); out = []
    for m, L in mats.items():
        k = max(8, int(round(n*(.25/len(mats)+.75*area[m]/tot)))); b = np.cumsum([0]+[len(q[0]) for q in L]); V_ = np.concatenate([q[0] for q in L]); T_ = np.concatenate([q[1]+o for q, o in zip(L, b)]); N_ = np.concatenate([q[2] for q in L]); W_ = np.concatenate([q[3] for q in L])
        v, t = weld(V_, T_, 1e-4); v, t = _decimate(v, t, k); v, t = weld(v, t, 1e-4); i = cKDTree(V_).query(v, k=min(4, len(V_)))[1]; g = N_[i].reshape(len(v), -1, 3).sum(1); fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); q = np.zeros_like(v); np.add.at(q, t.reshape(-1), np.repeat(fn, 3, 0)); q /= np.maximum(length(q)[:, None], 1e-12); g = np.where((length(q) > .5)[:, None], q, g); g /= np.maximum(length(g)[:, None], 1e-9); out.append((v, t, g, m, W_[i.reshape(len(v), -1)[:, 0]], True, 'far'))
    return out
def pack(bufs):
    b = 0; P, N, M, Wt, Ti = [], [], [], [], []
    for v, t, n, m, w, ao, nm in bufs:
        u, j = np.unique(t.reshape(-1), return_inverse=True); P.append(v[u]); N.append(n[u]); M.append(np.full(len(u), m)); Wt.append(w[u]); Ti.append(j.reshape(-1, 3)+b); b += len(u)
    return [np.concatenate(q) for q in (P, N, M, Wt, Ti)]
WEAR = dict(head='head_sam', top='top_sweater', bottom='bottom_trousers', shoes='shoes_low')
def main(ids):
    os.makedirs(OUT, exist_ok=True); done = {}; t0 = time.time(); ids = ids or list(PARTS); need = list(dict.fromkeys([*WEAR.values(), *ids])); rays = int(os.environ.get('RAYS', 32))
    for id in need: F = PARTS[id]['make'](); done[id] = (pack(F.buf), pack(far_of(F, PARTS[id]['far']))); print(id, [len(q[4]) for q in done[id]], f'{time.time()-t0:.0f}s', flush=True)
    allP, table, vb, ib = [[] for _ in range(6)], {}, 0, 0
    for id in ids:
        p = PARTS[id]; lods = []; around = [done[w][0] for s, w in WEAR.items() if s != p['slot']]; row = dict(slot=p['slot'], **p['meta'])
        for lod in done[id]:
            P, N, M, Wt, Ti = lod; oP, oT = [done[id][0][0]], [done[id][0][4]]; b = len(oP[0])
            for q in around: oP.append(q[0]); oT.append(q[4]+b); b += len(q[0])
            A = occlusion(P+N*.0015, N, np.concatenate(oP), np.concatenate(oT), rays) if lod is done[id][0] else None
            if A is None: from scipy.spatial import cKDTree; A = near_ao[cKDTree(done[id][0][0]).query(P)[1]]
            else: near_ao = A
            for L, q in zip(allP, (P, N, A, M, Wt, Ti)): L.append(q)
            lods.append([vb, len(P), ib, len(Ti)*3]); vb += len(P); ib += len(Ti)*3
        row['near'], row['far'] = lods; table[id] = row
    P, N, A, M, Wt, Ti = map(np.concatenate, allP); f = f'{OUT}/kit.bin'; write_bin(f+'.tmp', P, N, A, M, Wt, Ti); os.replace(f+'.tmp', f); F = fig('x'); r = lambda a: np.round(np.asarray(a, float), 4).tolist()
    import looks
    kit = dict(about='Parts for passers-by. One vertex and index block; part.near / part.far = [first vertex, vertices, first index, indices]; indices count from the first vertex of their own part. Use dress() in src/body.js.', file='kit.bin', bytes=os.path.getsize(f), stride=28, bones=F.bones, parents=[F.B[p] if p else -1 for p in F.parent], joints=[r(F.J[b]) for b in F.bones], slots=SLOTS, palette=PAL, builds={k: {b: r(q) for b, q in v.items()} for k, v in BUILDS.items()}, parts=table, looks=looks.LOOKS, colours=looks.COLOURS)
    with open(f'{OUT}/kit.json.tmp', 'w') as h: json.dump(kit, h, separators=(',', ':'))
    os.replace(f'{OUT}/kit.json.tmp', f'{OUT}/kit.json'); print('kit', len(ids), 'parts', len(P), 'verts', len(Ti), 'tris', kit['bytes'], 'bytes', f'{time.time()-t0:.0f}s')
if __name__ == '__main__': main([a for a in sys.argv[1:] if a in PARTS])
