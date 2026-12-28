"""The Choir: blade, brute and lantern. Quilted coats in coral and bone, porcelain half-masks, one glowing cord to the nape.

python choir.py [choir_blade] [choir_brute] [choir_lantern]
"""
import sys
from human import *

SKIN, BONE, CORAL, DARK, LEATHER, PORC, CORD, HAIR, WHITE, IRIS, PUPIL, METAL, LENS, WRAP, SEAMC = range(15)
def palette(skin, hair, iris, dark=(.040, .038, .050), wrap=(.36, .30, .23)):
    return [mat('skin', skin, .52), mat('bone cloth', (.66, .59, .47), .88), mat('coral cloth', (.70, .235, .165), .86), mat('dark cloth', dark, .92), mat('leather', (.050, .034, .028), .46), mat('porcelain', (.84, .82, .78), .16), mat('cord', (.10, .80, 1.), .3, 0, (.55, 6.4, 8.2)), mat('hair', hair, .55),
            mat('eye white', (.70, .67, .63), .14), mat('iris', iris, .10), mat('pupil', (.004, .004, .005), .06), mat('metal', (.30, .29, .28), .32, .9), mat('lamp', (1, .86, .62), .2, 0, (14., 10.5, 6.2)), mat('wrap', wrap, .92), mat('stitching', (.30, .080, .060), .9)]
def bones(h, shoulder, hip, knee, ankle, toe, up, fore, out=.60, bend=.20, lean=0., spine=(.985, 1.11, 1.26, 1.545), head=None):
    """Joints from a few measurements. spine = hips, spine, chest, neck heights."""
    sh = V(*shoulder); a = V(out, -np.sqrt(1-out*out), -.02); a /= np.linalg.norm(a); b = V(out*.86, -np.sqrt(1-(out*.86)**2), bend); b /= np.linalg.norm(b); el = sh+a*up; wr = el+b*fore
    return skeleton((0, spine[0], -.005), (0, spine[1], -.014), (0, spine[2], -.022+lean*.4), (0, spine[3], -.028+lean), head, shoulder, el, wr, hip, knee, ankle, toe)

def lower_face(c, g):
    """A calm, simplified jaw for the mask: tighter than cloth, with a keel down the middle."""
    j, L = c.get('jaw', 1), c.get('long', 0); dn = lambda y: y-L*np.clip((-.035-y)/.08, 0, 1); ch = c.get('chin', 1)
    f = union(ellipsoid((0, dn(-.062), .0600), (.0320, .040, .0410)), ellipsoid((0, dn(-.0955), .0715), (.0200*ch, .0205, .0235)), pair(union(cone((.0590*j, -.030, .004), (.0495*j, dn(-.070), .013), .0095, .0120), cone((.0495*j, dn(-.070), .013), (.0165*ch, dn(-.1015), .069), .0120, .0130), ellipsoid((.0400, dn(-.044), .046), (.0175, .026, .0235)), k=.024)), ellipsoid((0, dn(-.080), .030), (.041*j, .021, .048)), k=.028)
    return lambda p: f(p)-g-.0022*np.exp(-(p[..., 0]/.0060)**2)*S(p[..., 2], .05, .09)
HF = Frame((0, -.14, .0), (0, .06, .0), (0, 0, 1), .07); hd = lambda pts: [(np.radians(a)*.07, y+.14) for a, y in pts]
MASK_A = np.radians([0, 9, 20, 32, 46, 60, 74, 87, 97, 103]); MASK_T, MASK_B = np.radians([[2.5, 2.5, 7, 12.5, 17, 20, 21.5, 21, 17, 11], [-61, -61, -59, -55, -48, -39, -28, -16, -5, 2]])
def mask_grid(M, L, rows=(0, .035, .20, .38, .56, .74, .90, 1)):
    """The mask as a clean grid, shot at the jaw from a point inside it."""
    A = np.concatenate([-MASK_A[:0:-1], MASK_A]); T_, B_ = [np.concatenate([q[:0:-1], q]) for q in (MASK_T, MASK_B)]; r = np.array(rows)[:, None]; E = T_*(1-r)+B_*r; A = np.broadcast_to(A, E.shape); C = V(0, -.055-L*.4, .012); d = np.stack([np.sin(A)*np.cos(E), np.sin(E), np.cos(A)*np.cos(E)], -1); s = np.full(E.shape, .22)
    for _ in range(70): s = np.maximum(s-np.maximum(M(C+d*s[..., None]), 1e-5)*.8, 0)
    return C+d*s[..., None]
def people_head(F, O, k, c, tilt=0., budget=(300, 640, 760, 420), hair=None, brow=1., look=(0, 0), cover=(), lash=.0016):
    """Head, eyes, brows, mask and cord. Returns (H, I, f): head space to world, world to head space, and the skin field."""
    R = rot_m((tilt, 0, 0)); H = lambda v: (np.asarray(v)*k)@R.T+O; I = lambda p: ((p-O)@R)/k; f = head(c); W = lambda g: (lambda p: g(I(p))*k); L = c.get('long', 0); lo = -.0672-L*.5; ds = lambda y: y-L*np.clip((-.035-y)/.08, 0, 1)
    M = lower_face(c, .0052); mg = mask_grid(union(M, lambda p: f(p)-.0036, k=.004), L); covered = lambda p: under_mask(p, L); b = lambda x, y0, y1, z0, z1: (O-V(x, -y0, -z0)*k, O+V(x, y1, z1)*k)
    F.add('head', W(f), SKIN, b(.10, -.205, .135, -.135, .145), .0019*k, 0, lambda v: neck_w(F, v), hard=False, regions=face_regions(I, c, list(budget)), hide=[W(both(M, covered, .001))]+[W(q) for q in cover], depth=.0035)
    mv, mt, mn = grid(H(mg), lip=.0052*k); F.put(mv, mt, mn, PORC, 'head', name='mask'); rim = np.concatenate([mg[1], mg[2:-1, -1]*.98+mg[2:-1, -2]*.02, mg[-1, ::-1], mg[-2:1:-1, 0]*.98+mg[-2:1:-1, 1]*.02, mg[1, :1]]); F.inlay(['mask'], [H(mg[1])], .0017*k, METAL, 'head', .0005, .010, name='maskline'); eyes(F, H, c, (WHITE, IRIS, PUPIL), look=look); lashes(F, H, f, c, HAIR, lash); F.add('brow', W(browpiece(f, c, brow)), HAIR, b(.056, .006, .034, .02, .115), .0013*k, 110, 'head', hide=[W(f)], depth=.0004)
    seam = seat(M, [(0, y) for y in np.linspace(-.054, ds(-.112), 9)]); side = [seat(M, [(s*.0245, -.0445), (s*.0300, ds(-.057)), (s*.0315, ds(-.071)), (s*.0265, ds(-.086)), (s*.0135, ds(-.0965))]) for s in (1, -1)]; F.inlay(['mask'], [H(np.array(q)) for q in [seam]+side], .0012*k, METAL, 'head', .0004, .009, name='maskline')
    vents = [seat(M, [(s*x, lo+.0085-abs(i)*.0012), (s*(x-.0006), lo-.0075+abs(i)*.0012)]) for s in (1, -1) for i, x in ((-1, .0105), (0, .0160), (1, .0215))]; F.inlay(['mask'], [H(np.array(q)) for q in vents], .0025*k, PUPIL, 'head', .0005, .010, name='vent')
    if hair: hf, n = hair; F.add('hair', W(hf), HAIR, b(.10, -.09, .175, -.155, .12), .0028*k, n, 'head', hide=[W(f)], depth=.001)
    # ports at the jaw hinge and the nape, and the cord between them
    jaw = c.get('jaw', 1); nk = c.get('neck', 1); Z = np.linspace(-.16, 0, 400); ny = -.088; nz = Z[np.argmax(f(np.stack([0*Z, 0*Z+ny, Z], 1)) < 0)]; nape = V(0, ny, nz-.002); hinge = HF.hit([(np.radians(97)*.07, ds(-.0455)+.14)], M)[0]
    for s in (1, -1):
        q = hinge*V(s, 1, 1); u = V(s*.98, 0, -.2); F.put(*lathe([(-.003, .0066), (.0018, .0066), (.0030, .0044), (.0012, 0)], H(q), u*k, 8), METAL, 'head', name='port'); mid = [V(s*.0560*nk, -.0900, -.034), V(s*.0360*nk, -.1010, -.062)]; mid = [m*V(1, 1, 1)+normals(f, m[None])[0]*max(.004-f(m[None])[0], 0) for m in mid]
        path = spline([q+u*.002, q+u*.0085+V(0, -.010, -.004), *mid, nape+V(s*.010, -.006, -.010), nape+V(0, 0, -.007)], 2, False); v, t, n = tube(H(path), .0023*k, 5); F.put(v, orient(v, t, n), n, CORD, lambda v: neck_w(F, v), name='cord')
    F.add('nape', W(union(rbox(nape, (.0135, .018, .0080), .005), cone(nape, nape+V(0, 0, -.0085), .0066), k=.004)), PORC, (H(nape)-.03, H(nape)+.03), .0024, 80, 'neck', hide=[W(f)]); return H, I, f
def under_mask(p, L):
    """Negative where the mask covers the face, with a margin inside its edge."""
    q = p-V(0, -.055-L*.4, .012); A = np.abs(np.arctan2(q[..., 0], q[..., 2])); E = np.arctan2(q[..., 1], np.hypot(q[..., 0], q[..., 2])); r = length(q); return np.maximum(np.maximum(E-np.interp(A, MASK_A, MASK_T)+.07, np.interp(A, MASK_A, MASK_B)+.07-E), A-MASK_A[-1]+.07)*r
def neck_w(F, v): J = F.J; W = np.zeros((len(v), len(F.bones))); h = S(v[:, 1]-.45*(v[:, 2]-J['head'][2]), J['head'][1]-.055, J['head'][1]+.020); n = S(v[:, 1], J['neck'][1]-.045, J['neck'][1]+.030)*(1-h); W[:, F.B['head']] = h; W[:, F.B['neck']] = n; W[:, F.B['chest']] = 1-h-n; return W

def skirt_w(F, base, y0, y1, follow=.85, shin=.45):
    """Coat below the hips: each side goes with its own leg, more the further down it hangs."""
    J = F.J
    def g(v):
        W = base(v); a = S(-v[:, 1], -y0, -y1)*follow; lr = S(v[:, 0], -.07, .07); K = np.zeros_like(W); kn = S(-v[:, 1], -J['shinL'][1]-.06, -J['shinL'][1]+.14)*shin*(.5+.5*S(-v[:, 2], -.05, .08))
        for n, s in (('L', lr), ('R', 1-lr)):
            hp = 'hip'+n; m = a*s; K[:, F.B[hp]] += m*(1-S(a, .35, .8)); K[:, F.B['leg'+n]] += m*S(a, .35, .8)*(1-kn); K[:, F.B['shin'+n]] += m*S(a, .35, .8)*kn
        K[:, F.B['hips']] += 1-a; m = S(-v[:, 1], -y0-.03, -y0+.03)[:, None]*(np.abs(v[:, 0]) < abs(J['foreL'][0])*.93)[:, None]; return W*(1-m)+K*m
    return g
def props_on_hand(J, R, side): m = V(1 if side == 'L' else -1, 1, 1); return (J['handL']+R@ROD)*m, (R[:, 0])*m, (R[:, 1])*m
def lathe(rows, a, u, n=12):
    """Surface of revolution around a, along u: rows of (distance, radius). Repeat a distance for a hard step."""
    x = np.cross(u, (0, 1, 0) if abs(u[1]) < .8 else (1, 0, 0)); x /= np.linalg.norm(x); y = np.cross(u, x); v, t, nn = [], [], []
    for (d0, r0), (d1, r1) in zip(rows[:-1], rows[1:]):
        if abs(d0-d1) < 1e-9 and abs(r0-r1) < 1e-9: continue
        b = len(v); sl = V(d1-d0, r0-r1); sl /= np.linalg.norm(sl)
        for d, r in ((d0, r0), (d1, r1)):
            for k in range(n): q = 2*np.pi*k/n; o = x*np.cos(q)+y*np.sin(q); v.append(a+u*d+o*r); nn.append(o*sl[0]+u*sl[1])
        for k in range(n): i, j = b+k, b+(k+1) % n; t += [q for q in ((i, j, j+n), (i, j+n, i+n)) if len({tuple(np.round(v[z], 6)) for z in q}) == 3]
    v, t, nn = np.array(v), np.array(t), np.array(nn); return v, orient(v, t, nn), nn

def runs(P, ok):
    """Split a polyline into the stretches where ok holds."""
    P = np.asarray(P); g = ok(P); out, cur = [], []
    for p, q in zip(P, g):
        if q: cur.append(p)
        elif cur: out.append(cur); cur = []
    if cur: out.append(cur)
    return [np.array(o) for o in out if len(o) > 2]
def trouser_leg(leg, r=(.088, .058, .050), end=.26, f=(1, 1, 1)):
    """One trouser leg with cloth gathered at the hip, behind the knee and above the boot."""
    G, Lu, Ls = along(*leg); h, k, a = leg
    def g(p):
        s, w = G(p); b = union(cone(h+V(.004, 0, 0), k, r[0], r[1]), ellipsoid(mix(h, k, .42)+V(.006, 0, .016), (r[0]*.76, .16, r[0]*.74)), cone(k, a+V(0, .06, 0), r[1]*.98, r[2]), ellipsoid(mix(k, a, .30)+V(.004, 0, -.024), (r[1]*.88, .10, r[1]*.90)), k=.035)(p)
        return b-f[1]*bunch(s, w, Lu+.01, .085, .0085, 55, np.pi)-f[2]*bunch(s, w, Lu+k[1]-end-.045, .055, .0085, 72, 0, .5)-f[0]*bunch(s, w, .07, .08, .0060, 52, 0, 1.4)-.0022*np.sin(w*3+s*9)*S(s, .05, .2)
    return pair(g)
def rod_side(J, R, s): m = V(1 if s == 'L' else -1, 1, 1); return (J['handL']+R@ROD)*m, R[:, 0]*m, R[:, 1]*m
def toggles(F, P, N, mat_, w, length_=.030, r=.0052, axis=(0, 1, 0)):
    for p, n in zip(P, N): u = np.cross(n, axis); F.put(*lathe([(-length_/2, 0), (-length_/2+.002, r*.8), (0, r), (length_/2-.002, r*.8), (length_/2, 0)], p+n*r*.7, u/np.linalg.norm(u), 6), mat_, w, name='toggle')

def choir_blade():
    J = bones(1.80, (.178, 1.468, -.022), (.090, .935, 0), (.104, .515, .012), (.116, .095, -.014), (.124, .030, .108), .285, .262, head=(0, 1.640, -.006)); sh, el, wr = J['armL'], J['foreL'], J['handL']; RH = hand_frame(J); rods = {s: rod_side(J, RH, s) for s in 'LR'}
    F = Figure('choir_blade', J, palette((.30, .155, .092), (.012, .010, .011), (.10, .30, .32)), props=[(f'baton{s}', f'hand{s}', tuple(rods[s][0])) for s in 'LR'], arm_div=[(1.58, .130), (1.51, .150), (1.45, .158), (1.385, .166), (1.29, .215), (1.10, .285), (.8, .34), (0, .4)], groin=(.87, .155, .118)); bw = F.body_w
    c = dict(FACE, jaw=.93, chin=.88, cheek=1.02, brow=.86, nose=.96, nosew=.98, lid=.95, neck=.90, ear=.95); hair, scalp = hair_cap(hair_edge(SHORT), .0035, .0185, .0034)
    people_head(F, V(0, 1.692, .010), 1., c, budget=(200, 560, 640, 420), hair=(hair, 620), brow=.95, cover=[both(scalp, lambda p: hair_edge(SHORT)(p)+.008, .001)])
    T = union(ellipsoid((0, 1.305, -.016), (.142, .170, .102)), ellipsoid((0, 1.120, -.012), (.114, .13, .084)), ellipsoid((0, .985, -.014), (.142, .10, .104)), cone((-.115, 1.452, -.026), (.115, 1.452, -.026), .052), pair(cone((.02, 1.545, -.034), (.150, 1.482, -.030), .034, .028)), pair(ellipsoid((.062, 1.380, .050), (.070, .056, .038))), pair(ellipsoid((.070, .945, -.056), (.078, .080, .070))), k=.06)
    TF_ = Frame((0, .9, -.018), (0, 1.5, -.018), (0, 0, 1), .14); G, Lu, Lv = along(sh, el, wr); flare = ellipsoid((0, .905, -.014), (.182, .200, .146)); ybelt = lambda p: 1.092+.012*np.cos(np.arctan2(p[..., 0], p[..., 2]))
    def cloth(p):
        q = TF_.uv(p); y = p[..., 1]; w = q[..., 0]/.14; t = (y+.46*np.abs(q[..., 0]))/.066; d = .0088*puff(t, 2.2); return union(T, flare, k=.05)(p)-.0185-d*S(np.abs(y-ybelt(p)), .012, .05)+.0095*np.exp(-((y-ybelt(p))/.030)**2)-.006*S(-y, -1.03, -.88)*np.sin(w*9+.6)-.005*np.exp(-((y-1.135)/.03)**2)*ridge(w*7)
    def arm(p):
        s, w = G(p); b = union(cone(sh, el, .0595, .0500), cone(el, wr-(wr-el)*.08, .0500, .0365), ellipsoid(sh+V(.004, .000, 0), (.064, .066, .066)), k=.022)(p); q = .0080*puff((s+.02*np.cos(w))/.054, 2.2)*S(s, .02, .08)*(1-.55*np.exp(-((s-Lu)/.07)**2)); return b-q-bunch(s, w, Lu, .085, .0095, 60)-bunch(s, w, Lu+Lv-.075, .045, .0060, 95, 0, .4)
    armp = pair(both(arm, lambda p: (p-wr)@((wr-el)/Lv)+.016, .006));
    hem = lambda p: .852+.075*S(-p[..., 2], .02, .10)-p[..., 1]; core = union(cloth, armp, k=.026); neckhole = cone((0, 1.50, -.030), (0, 1.70, -.010), .066); whole = cut(core, neckhole, .006); whole = both(whole, hem, .006); whole = cut(whole, both(grow(union(T, flare, k=.05), -.004), lambda p: p[..., 1]-.895, .003), .003)
    flap = [(-.030, .655), (-.030, .655), (-.056, .60), (-.066, .50), (.012, .33), (.066, .20), (.104, -.06), (.104, -.06), (.31, -.06), (.31, .66), (.31, .66)]; whole = emboss(whole, TF_, flap, .0062, .0016); pock = [(-.255, .010), (-.255, .010), (-.125, .010), (-.125, .010), (-.125, .055), (-.125, .055), (-.255, .072), (-.255, .072)]; whole = emboss(whole, TF_, pock, .0050, .0016)
    y, x = np.array(F.arm_div)[::-1].T; D = lambda p: np.abs(p[..., 0])-(np.interp(p[..., 1], y, x)+.004); cw = skirt_w(F, bw, 1.0, .72, .62, 0)
    garment(F, 'jacket', whole, [(BONE, lambda p: -D(p), 1900), (CORAL, D, 1300)], ((-.62, .80, -.20), (.62, 1.62, .19)), .0044, cw)
    F.put(*collar_ring((0, 1.490, -.030), (0, 1.594, -.006), .0885, .0835, 22, 3, .0065, .020, .014, rise=.008, drop=.014), CORAL, bw, name='collar'); belt = grow(union(T, flare, k=.05), .0232); by = lambda s: (lambda a: ybelt(np.stack([np.sin(a), 0*a, np.cos(a)], -1))-.9+s); F.put(*band(belt, TF_, by(.0205), by(-.0205), 28, lip=.014), LEATHER, {'spine': .8, 'hips': .2}, name='belt')
    for d in (.0172, -.0172): F.inlay(['belt'], [np.array([TF_.hit([(q*.14, by(d)(np.array([q]))[0])], belt)[0] for q in np.linspace(-np.pi, np.pi, 25)])], .0013, METAL, {'spine': .8, 'hips': .2}, step=.04, name='beltline')
    pb = TF_.hit([(-.06, .195)], belt)[0]; nb = normals(belt, pb[None])[0]; F.put(*lathe([(-.002, .0195), (.004, .0195), (.0062, .0165), (.0062, .0120), (.0030, .0100), (.0030, 0)], pb, nb, 14), METAL, {'spine': .8, 'hips': .2}, name='buckle')
    # two long tails from under the belt
    B2 = Frame((0, .5, -.014), (0, 1.1, -.014), (0, 0, -1), .16); fl = union(ellipsoid((0, 1.02, -.030), (.186, .20, .150)), cone((-.060, .52, -.080), (.060, .52, -.080), .130), pair(cone((.075, 1.0, -.040), (.105, .50, -.050), .116, .124)), k=.05)
    def tails(p): q = B2.uv(p); w = np.abs(q[..., 0]); return fl(p)-.0085*S(-p[..., 1], -.90, -.55)*np.sin(w*46+p[..., 1]*5)
    ts = np.array([.590, .545, .47, .39, .31, .23, .15, .075, .01, -.040, -.070]); u0 = np.interp(-ts, -np.array([.59, .2, .06, .0, -.05, -.07]), [.003, .016, .030, .046, .078, .096]); u1 = np.interp(-ts, -np.array([.59, .47, .39, .16, .02, -.04, -.07]), [.200, .222, .228, .206, .178, .150, .126]); q = np.linspace(0, 1, 9)[None]; U = u0[:, None]*(1-q)+u1[:, None]*q; SS = ts[:, None]+0*q-.030*q*S(ts, .3, .59)[:, None]; bump = np.tile([-.0035, .0050], 5)[None, :9]*np.ones((len(ts), 1))+.006; bump[0] = -.004; bump[-1] = .004
    F.put(*lay(tails, B2, U, SS, bump, lip=.0085, inner=True, cols=2), CORAL, skirt_w(F, bw, 1.0, .74, .80, .10), mirror=True, name='tails')
    # legs
    leg = J['legL'], J['shinL'], J['footL']; pants = union(trouser_leg(leg, (.086, .057, .047), .27), ellipsoid((0, .965, -.012), (.150, .10, .108)), pair(ellipsoid((.070, .925, -.050), (.082, .086, .072))), k=.03); pants = both(both(pants, lambda p: .245-p[..., 1], .004), lambda p: p[..., 1]-.950, .004)
    calf = union(cone(leg[1], leg[2]+V(0, .03, 0), .054, .040), ellipsoid(mix(leg[1], leg[2], .30)+V(.004, 0, -.024), (.049, .10, .049)), k=.03); up = put_boots(F, J, calf, (LEATHER, DARK), 500, METAL, shaft=.300, straps=((.262, 0), (.200, 0), (.128, -.28)))
    F.add('pants', pants, DARK, ((-.23, .23, -.17), (.23, .97, .14)), .0046, 940, bw, hide=[T, pair(up)], depth=.003)
    KF = Frame(leg[0], leg[2], (0, 0, 1), .06); LL = np.linalg.norm(leg[1]-leg[0]); body_ = union(cone(leg[1]+V(-.004, .09, .006), leg[1]+V(.004, -.10, .004), .078, .069), k=.01); sr = np.linspace(-1, 1, 9); wd = np.array([.60, .84, .96, 1., 1., 1., .95, .82, .56])*np.radians(68)*.06; F.put(*lay(union(body_, grow(pants, .003), k=.008), KF, wd[:, None]*np.linspace(-1, 1, 7)[None], LL+.100*sr[:, None], (.0015+np.where(np.arange(9) % 2, .0100, .0))[:, None], lip=.012, rows=2, far=.115), BONE, {'kneeL': 1}, mirror=True, name='pad')
    for y0 in (.052, -.060): F.put(*band(grow(pants, .0035), KF, LL-y0-.009, LL-y0+.009, 12, lip=.006, far=.115), LEATHER, {'legL': .5, 'kneeL': .5} if y0 > 0 else {'shinL': .5, 'kneeL': .5}, mirror=True, name='padstrap')
    # hands and batons
    hf = hand(.0125, 1., thick=.94); g, R, o = put_hand(F, J, hf, SKIN, 620); wrap = both(both(grow(hf, .0024), lambda p: p[..., 1]-.071, .002), lambda p: -.052-p[..., 1], .002); wrap = cut(wrap, cone((.030, .020, .012), (.046, .090, .030), .0175), .003); F.add('wrap', lambda p: wrap((p-o)@R)-.0022*puff((((p-o)@R)[..., 1]+.25*((p-o)@R)[..., 0])/.017, 2.2), WRAP, (o-V(.09, .12, .09), o+V(.10, .09, .10)), .0030, 180, {'handL': .8, 'foreL': .2}, mirror=True, hide=[g], depth=.0005)
    for s, (a, u, w) in rods.items():
        n = f'baton{s}'; put = lambda rows, m, k=8: F.put(*lathe(rows, a, u, k), m, n, name='baton'); put([(-.080, 0), (-.080, .0145), (-.062, .0150), (-.058, .0125)], PORC); put([(-.058, .0125), (.070, .0125), (.074, .0140), (.074, .0105)], LEATHER); put([(.074, .0098), (.306, .0098)], METAL); put([(.304, .0098), (.304, .0128), (.311, .0128)], CORD); put([(.311, .0128), (.313, .0160), (.394, .0170), (.404, .0120), (.404, 0)], PORC)
    pts = TF_.hit([(np.interp(q, [.20, .33, .50, .60, .655], [.066, .012, -.066, -.056, -.030])+.016, q) for q in (.585, .490, .395, .300)], whole); toggles(F, pts, normals(whole, pts), PORC, 'chest'); ed = TF_.hit([(u_+.0075, v_) for u_, v_ in spline(flap[1:7], 4, False)], whole); F.inlay(['jacket'], [ed], .0022, SEAMC, cw, step=.022, lift=.0018, name='stitch')
    F.meta = dict(sockets={f'baton{s}Tip': [f'baton{s}', (u*.404).round(4).tolist()] for s, (a, u, w) in rods.items()}, grip={s: rods[s][1].round(4).tolist() for s in 'LR'}); F.export(int(os.environ.get('RAYS', 40)))

def choir_brute():
    J = bones(2.04, (.292, 1.600, -.030), (.132, 1.000, 0), (.166, .545, .014), (.192, .112, -.018), (.206, .034, .122), .330, .310, out=.64, bend=.30, spine=(1.055, 1.19, 1.36, 1.640), head=(0, 1.752, .056)); sh, el, wr = J['armL'], J['foreL'], J['handL']; J['neck'] = V(0, 1.640, .006)
    F = Figure('choir_brute', J, palette((.56, .315, .225), (.10, .055, .030), (.16, .15, .11), (.048, .042, .040), (.42, .36, .28)), arm_div=[(1.84, .16), (1.72, .220), (1.60, .258), (1.46, .272), (1.32, .33), (1.10, .43), (.8, .50), (0, .60)], groin=(.90, .22, .14)); bw = lambda v: F.body_w(v, arm_h=.065, leg_h=.095, knee_h=.09, elbow_h=.07)
    c = dict(FACE, jaw=1.20, chin=1.20, cheek=1.05, brow=1.42, nose=.98, nosew=1.20, hook=-.6, lid=.70, fat=.80, age=.75, neck=1.42, ear=.92); O = V(0, 1.806, .088); edge = hair_edge([(-.12, -.050), (-.075, -.050), (-.050, -.034), (-.033, -.008), (-.024, .014), (-.010, .0195), (.006, .0150), (.014, .010), (.022, .012), (.030, .026), (.046, .044), (.058, .060), (.075, .070), (.12, .074)]); cap, scalp = hair_cap(edge, .0045, .0080, .0022, (1, 0)); knot = ellipsoid((0, .124, -.102), (.036, .034, .036)); stem = cone((0, .088, -.068), (0, .106, -.084), .024, .017)
    hair = lambda p: union(cap, lambda q: np.minimum(knot(q), stem(q))-.0022*np.sin(np.arctan2(q[..., 0], q[..., 1]-.124)*3+(q[..., 2]+.10)*110), k=.012)(p)
    H, I, f = people_head(F, O, 1.11, c, tilt=.10, budget=(420, 640, 600, 300), brow=.80, lash=.0011, hair=(hair, 700), cover=[both(scalp, lambda p: edge(p)+.008, .001)])
    F.put(*band(ellipsoid(H(V(0, .094, -.074)), (.0215,)*3), Frame(H(V(0, .094, -.074)), H(V(0, .150, -.125)), (0, 0, 1), .02), -.006, .010, 12, lip=.004), CORAL, 'head', name='hairtie')
    T = union(ellipsoid((0, 1.44, -.034), (.288, .235, .205)), ellipsoid((0, 1.20, .010), (.246, .205, .200)), ellipsoid((0, 1.655, -.105), (.270, .135, .160)), cone((-.225, 1.595, -.045), (.225, 1.595, -.045), .128), ellipsoid((0, 1.03, -.004), (.226, .150, .186)), pair(ellipsoid((.125, 1.500, .085), (.140, .095, .075))), k=.09); TF_ = Frame((0, 1.0, -.015), (0, 1.6, -.015), (0, 0, 1), .24); flare = ellipsoid((0, .96, -.004), (.262, .22, .216)); shape = union(T, flare, k=.08)
    G, Lu, Lv = along(sh, el, wr)
    bn = V(.80, .60, 0); bandline = lambda p: (p-V(0, 1.4325, 0))@bn
    def cloth(p):      # deep horizontal baffles that sag towards the front
        q = TF_.uv(p); y = p[..., 1]; w = q[..., 0]/.24; t = (y+.018*np.cos(w)+.010*np.sin(w*5+y*9))/.098; return shape(p)-.026-.0225*puff(t, 2.4)+.014*np.exp(-(bandline(p)/.040)**2)-.0040*ridge(w*9+4*np.sin(y*13))*np.exp(-(((t-np.floor(t))-.0)/.22)**2)-.0040*ridge(w*9+4*np.sin(y*13))*np.exp(-(((t-np.floor(t))-1.)/.22)**2)
    def arm(p):
        s, w = G(p); b = union(ellipsoid(sh+V(.006, -.004, 0), (.158, .152, .156)), cone(sh, el, .140, .112), ellipsoid(el+(wr-el)*.30, (.118, .150, .118), (0, 0, .62)), cone(el, wr-(wr-el)*.10, .112, .082), k=.05)(p); t = (s+.018*np.cos(w)+.05)/.094; return b-.0190*puff(t, 2.4)*S(s, -.04, .06)-bunch(s, w, Lu, .09, .0090, 38)-.0035*ridge(w*5+s*20)*np.exp(-(((t-np.floor(t)))/.25)**2)
    armp = pair(both(arm, lambda p: (p-wr)@((wr-el)/Lv)+.036, .010)); cuff = pair(both(cone(el, wr+(wr-el)*.05, .088, .071), lambda p: np.abs((p-wr)@((wr-el)/Lv)+.018)-.026, .006)); core = union(cloth, armp, k=.050)
    hole = cone((0, 1.60, .000), (0, 1.90, .06), .092, .098); whole = cut(core, hole, .01); hem = lambda p: .815+.015*np.cos(np.arctan2(p[..., 0], p[..., 2]))-p[..., 1]; whole = both(whole, hem, .012); whole = cut(whole, both(grow(shape, -.006), lambda p: p[..., 1]-.915, .004), .004)
    flap = [(.030, .72), (.030, .72), (.034, .40), (.036, -.32), (.036, -.32), (.66, -.32), (.66, .80), (.66, .80)]; whole = emboss(whole, TF_, flap, .0090, .0024)
    y, x = np.array(F.arm_div)[::-1].T; D = lambda p: np.abs(p[..., 0])-(np.interp(p[..., 1], y, x)+.010); yo = lambda p: p[..., 1]-1.470-.09*np.abs(np.sin(np.arctan2(p[..., 0], p[..., 2]+.015)))**2; cw = skirt_w(F, bw, 1.08, .84, .55, 0)
    A_ = D; garment(F, 'coat', whole, [(BONE, lambda p: -np.maximum(A_(p), yo(p)), 1700), (CORAL, lambda p: np.minimum(yo(p), -A_(p)), 820), (CORAL, D, 1680)], ((-.88, .77, -.36), (.88, 1.90, .33)), .0070, cw, crease=.006); CF = Frame(el, wr, (0, 0, 1), .08); F.put(*band(cone(el, wr+(wr-el)*.05, .092, .074), CF, Lv-.046, Lv+.004, 16, 2, np.array([0, .004, 0])[:, None], lip=.014), DARK, {'foreL': 1}, mirror=True, name='cuff')
    def collar_w(v): m = (.75*S(v[:, 1]+.56*(v[:, 2]-.012), 1.655, 1.755))[:, None]; return bw(v)*(1-m)+F._row(1, {'neck': 1})*m      # the rim leans with the neck, the base stays on the coat
    a = np.arange(26)*2*np.pi/26; rr = [(.020, -.066), (.040, -.044), (.030, -.024), (.044, -.002), (.032, .020), (.040, .040), (.014, .058), (-.022, .048), (-.036, .010)]; F.put(*grid(np.array([np.stack([np.sin(a)*(.134+x)*1.08, 1.712+y-.56*np.cos(a)*(.134+x), .012+np.cos(a)*(.134+x)], 1) for x, y in rr]), closed=True, edges=(0, 0, 0, 0), rows=2), BONE, collar_w, name='collar')
    leg = J['legL'], J['shinL'], J['footL']; pants = union(trouser_leg(leg, (.140, .098, .082), .26, (1.3, 1.5, 1.5)), ellipsoid((0, 1.02, -.004), (.215, .13, .165)), k=.04); pants = both(both(pants, lambda p: .205-p[..., 1], .004), lambda p: p[..., 1]-1.00, .004); calf = union(cone(leg[1], leg[2]+V(0, .03, 0), .086, .064), ellipsoid(mix(leg[1], leg[2], .30)+V(.004, 0, -.030), (.078, .11, .078)), k=.03)
    up = put_boots(F, J, calf, (LEATHER, DARK), 560, METAL, w=1.50, shaft=.262, straps=((.222, 0), (.140, -.22)), ease=.014, sole=.030); F.add('pants', pants, DARK, ((-.36, .19, -.22), (.36, 1.02, .21)), .0060, 900, bw, hide=[pair(up), grow(shape, -.02)], depth=.004)
    hf = hand(None, 1.42, curl=3.1, thick=1.20); g, R, o = put_hand(F, J, hf, SKIN, 700, scale=1.5, step=.0030); wrap = both(both(grow(hf, .0032), lambda p: p[..., 1]-.098, .003), lambda p: .030-p[..., 1], .003); wrap = cut(wrap, cone((.046, .034, .014), (.071, .126, .041), .0255), .003); F.add('wrap', lambda p: wrap((p-o)@R)-.0026*puff((((p-o)@R)[..., 1])/.018, 2.2), WRAP, (o-V(.11, .17, .11), o+V(.13, .05, .13)), .0032, 190, {'handL': 1}, mirror=True, hide=[g], depth=.0005)
    # load strap and its ring, toggles down the front
    bc = V(.045, 1.4325-.80/.60*.045, -.02); BF = Frame(bc-bn, bc+bn, (0, 0, 1), .25); strap = union(grow(shape, .0300), grow(whole, .0040), k=.02); F.put(*band(strap, BF, 1-.031, 1+.031, 48, 1, lip=.024, far=.5), LEATHER, bw, name='strap')
    pb = BF.hit([(.12, 1.)], strap, .5)[0]; nb = normals(strap, pb[None])[0]; print('ring', pb); F.put(*lathe([(-.002, .040), (.008, .040), (.012, .034), (.012, .026), (.004, .022), (.004, 0)], pb, nb, 16), METAL, {'chest': .8, 'spine': .2}, name='ring')
    pts = TF_.hit([(.056, q) for q in (.52, .147, .049, -.05, -.148)], whole); toggles(F, pts, normals(whole, pts), PORC, cw, .062, .0100); ed = [TF_.hit([(.047, q) for q in np.linspace(.60, -.26, 24)], whole)]; F.inlay(['coat'], ed, .0034, SEAMC, cw, step=.035, lift=.0025, name='stitch')
    F.meta = dict(sockets=dict(ring=['chest', (pb-J['chest']).round(4).tolist()]), grip={s: rod_side(J, R, s)[1].round(4).tolist() for s in 'LR'}); F.export(int(os.environ.get('RAYS', 40)))

def choir_lantern():
    J = bones(2.08, (.178, 1.735, -.020), (.092, 1.100, 0), (.106, .605, .012), (.118, .100, -.014), (.126, .031, .110), .325, .300, spine=(1.155, 1.30, 1.49, 1.815), head=(0, 1.915, -.004)); sh, el, wr = J['armL'], J['foreL'], J['handL']; RH = hand_frame(J); a, u, dn_ = rod_side(J, RH, 'R'); top = a+u*1.02
    F = Figure('choir_lantern', J, palette((.095, .048, .030), (.42, .40, .38), (.20, .12, .05), (.052, .046, .050)), props=[('pole', 'handR', tuple(a)), ('lamp', 'pole', tuple(top))], arm_div=[(1.86, .130), (1.79, .150), (1.72, .158), (1.65, .166), (1.55, .215), (1.32, .295), (1.0, .35), (0, .4)], groin=(1.03, .155, .118)); bw = F.body_w
    c = dict(FACE, jaw=.95, chin=.95, cheek=1.06, brow=1.10, nose=1.10, nosew=1.12, hook=.6, lid=.80, age=1.0, long=.010, neck=.94, ear=.55); O = V(0, 1.965, .012); k = 1.02
    # a close quilted hood that leaves the upper face bare
    skull = union(ellipsoid((0, .029, -.004), (.0745, .079, .0945)), ellipsoid((0, .040, .036), (.0585, .050, .053)), ellipsoid((0, .000, .018), (.0680, .060, .062)), cone((0, -.02, -.010), (0, -.20, -.036), .076, .086), k=.03); face_open = lambda p: ellipsoid((0, -.034, .100), (.0660, .0880, .090))(p)
    def hood(p): y = p[..., 1]; w = np.arctan2(p[..., 0], -p[..., 2]); d = cut(grow(skull, .0135), face_open, .008)(p); return np.maximum(d-.0068*puff((y+.35*p[..., 2])/.036, 2.2), -.205-y)
    H, I, f = people_head(F, O, k, c, tilt=.03, budget=(120, 560, 620, 40), brow=1.15, lash=.0012, cover=[grow(cut(skull, face_open, .008), .0095), lambda p: .064-np.abs(p[..., 0])]); hoodw = lambda p: hood(I(p))*k
    T = union(ellipsoid((0, 1.555, -.018), (.140, .185, .100)), ellipsoid((0, 1.325, -.012), (.120, .16, .088)), cone((-.112, 1.718, -.024), (.112, 1.718, -.024), .052), pair(cone((.02, 1.815, -.032), (.146, 1.750, -.028), .034, .028)), pair(ellipsoid((.060, 1.640, .046), (.070, .056, .036))), k=.06); TF_ = Frame((0, 1.0, -.014), (0, 1.7, -.014), (0, 0, 1), .16); G, Lu, Lv = along(sh, el, wr)
    def column(p):      # one long tapering fall, elliptical, easing out towards the hem
        y = p[..., 1]; t = np.clip((1.36-y)/1.06, 0, 1); rx, rz = .128+.106*t**.8, .094+.112*t**.8; q = np.stack([p[..., 0]/rx, (p[..., 2]+.014-.012*t)/rz], -1); r = length(q); return (r-1)*np.minimum(rx, rz)*.93
    base = union(T, both(column, lambda p: p[..., 1]-1.42, .05), k=.05); waist = 1.345
    drape = lambda p: base(p)-.0110*np.clip((1.36-p[..., 1])/1.06, 0, 1)*np.sin(np.arctan2(p[..., 0], p[..., 2]+.014)*5+1.1)*S(np.clip((1.36-p[..., 1])/1.06, 0, 1), .1, .8)
    def cloth(p):
        y = p[..., 1]; w = np.arctan2(p[..., 0], p[..., 2]+.014); t = np.clip((1.36-y)/1.06, 0, 1); d = .0100*(.55+.45*t)*puff(w*11/np.pi/1.+.5, 2.2)*S(np.abs(y-waist), .012, .06); return drape(p)-.0185-d+.0080*np.exp(-((y-waist)/.030)**2)-.0045*np.exp(-((y-waist-.045)/.03)**2)*ridge(w*8)
    def arm(p):
        s, w = G(p); b = union(cone(sh, el, .0595, .0520), cone(el, wr-(wr-el)*.06, .0520, .0500), ellipsoid(sh+V(.004, 0, 0), (.063, .065, .064)), k=.022)(p); return b-.0080*puff((s+.02*np.cos(w))/.060, 2.2)*S(s, .02, .08)*(1-.5*np.exp(-((s-Lu)/.07)**2))-bunch(s, w, Lu, .09, .0105, 55)
    ud = (wr-el)/Lv; armp = pair(cut(both(arm, lambda p: (p-wr)@ud+.004, .006), both(cone(el, wr+ud*.05, .046, .044), lambda p: -.035-(p-wr)@ud, .003), .003)); hd_ = lambda p: np.maximum(hoodw(p), 1.765-p[..., 1]); core = union(both(cloth, lambda p: waist-.010-p[..., 1], .002), armp, k=.026); whole = union(cut(core, cone((0, 1.79, -.028), (0, 1.95, -.010), .068), .006), hd_, k=.014); hem = lambda p: .300-p[..., 1]
    flap = [(-.045, .80), (-.045, .80), (-.055, .50), (-.045, .20), (-.045, -.72), (-.045, -.72), (.36, -.72), (.36, .82), (.36, .82)]; whole = emboss(whole, TF_, flap, .0066, .0018)
    y, x = np.array(F.arm_div)[::-1].T; D = lambda p: np.abs(p[..., 0])-(np.interp(p[..., 1], y, x)+.004); C = lambda p: np.where((np.abs(p[..., 0]) < .13) & (p[..., 1] > 1.74), core(p)-hd_(p), -1); low = lambda p: .560+.012*np.cos(4*np.arctan2(p[..., 0], p[..., 2]))-p[..., 1]; cw = skirt_w(F, bw, 1.16, .80, .86, .55); hw = lambda v: neck_w(F, v)
    def cwh(v): W = cw(v); m = S(v[:, 1], 1.775, 1.815)[:, None]*(np.abs(v[:, 0]) < .125)[:, None]; return W*(1-m)+hw(v)*m
    A_ = lambda p: np.maximum(D(p), C(p)); garment(F, 'coat', whole, [(CORAL, lambda p: -A_(p), 1150), (BONE, D, 1400), (CORAL, lambda p: np.minimum(C(p), -D(p)), 1060)], ((-.68, .90, -.27), (.68, 2.12, .26)), .0046, cwh, gone=[lambda p: np.maximum(base(p)+.010, np.abs(p[..., 1]-waist)-.024)])
    fall = grow(drape, .0085); ys = [waist+.004, 1.27, 1.18, 1.09, 1.00, .91, .82, .73, .64, .56, .47, .385, .300]; coat_skirt(F, fall, Frame((0, 1.0, -.014), (0, 1.7, -.014), (0, 0, 1), .16), ys, cw, [(CORAL, 0, 9), (BONE, 9, 12)], .74, -.28, 22, (.0, .0115), .10, lining=(BONE, 6))
    F.put(*band(grow(base, .0250), TF_, waist-1-.020, waist-1+.020, 28, lip=.016), LEATHER, {'spine': .8, 'hips': .2}, name='belt'); E_ = []      # rolled edge around the face opening
    for th in np.linspace(-np.pi, np.pi, 26, endpoint=False):
        ph = np.linspace(.15, 2.6, 500); P_ = V(0, -.034, .100)+np.stack([.066*np.sin(ph)*np.sin(th), .088*np.sin(ph)*np.cos(th), .090*np.cos(ph)], 1); i = np.argmax(grow(skull, .0140)(P_) < 0); E_.append(P_[i])
    vt, tt, nt = tube(H(np.array(E_)), .0062*k, 5, True); F.put(vt, orient(vt, tt, nt), nt, BONE, 'head', name='piping')
    XF = Frame((0, 1.600, -.018), (1, 1.600, -.018), (0, 0, 1), .10); q = np.radians(np.linspace(62, -236, 20))*.10; F.put(*lay(grow(T, .0290), XF, np.tile(q, (3, 1)), np.array([.064, .079, .094])[:, None], np.array([0, .003, 0])[:, None], lip=.017), LEATHER, bw, mirror=True, name='harness')
    # power pack low on the back, with a lens of its own
    pc = V(0, 1.565, -.176); 
    for o_, h_, b_, m_ in ((V(0, 0, .006), (.086, .112, .042), .016, DARK), (V(0, .012, -.038), (.056, .066, .010), .006, METAL), (V(0, -.082, -.036), (.060, .014, .006), .003, PORC), (V(.090, .040, .004), (.008, .034, .024), .004, METAL), (V(-.090, .040, .004), (.008, .034, .024), .004, METAL)): F.put(*bevel_box(pc+o_, h_, b_), m_, 'chest', name='pack')
    F.put(*lathe([(0, .024), (.006, .024), (.008, .020), (.008, .0165)], pc+V(0, .022, -.046), V(0, 0, -1), 14), METAL, 'chest', name='pack'); F.put(*lathe([(.006, .0165), (.009, 0)], pc+V(0, .022, -.046), V(0, 0, -1), 14), CORD, 'chest', name='pack')
    leg = J['legL'], J['shinL'], J['footL']; calf = union(cone(leg[1], leg[2]+V(0, .03, 0), .054, .041), ellipsoid(mix(leg[1], leg[2], .30)+V(.004, 0, -.024), (.049, .11, .049)), k=.03); up = put_boots(F, J, calf, (LEATHER, DARK), 520, METAL, shaft=.360, straps=((.318, 0), (.128, -.28))); PF = Frame(leg[0], leg[2], (0, 0, 1), .07); LT = np.linalg.norm(leg[2]-leg[0]); F.put(*band(trouser_leg(leg, (.070, .045, .043), .32, (.6, .5, .6)), PF, LT-.54, LT-.225, 12, 9, lip=.01, far=.115), DARK, bw, mirror=True, name='pants')
    hf = hand(.0150, 1.04); g, R, o = put_hand(F, J, hf, LEATHER, 700); 
    P = lambda rows, m, n=10, b='pole': F.put(*lathe(rows, a, u, n), m, b, name='pole'); P([(-1.10, 0), (-1.10, .010), (-1.06, .019), (-1.03, .019), (-1.03, .0150)], METAL); P([(-1.03, .0150), (-.16, .0150)], DARK, 8); P([(-.16, .0178), (.20, .0178)], LEATHER, 8); P([(.20, .0150), (.93, .0150)], DARK, 8); P([(.90, .0150), (.90, .0205), (1.00, .0205), (1.00, 0)], METAL)
    for d in (-.16, .20, .62): P([(d-.007, .0150), (d-.007, .0215), (d+.007, .0215), (d+.007, .0150)], PORC)
    # the searchlight: a drum in a yoke, facing the way the fingers point
    side = np.cross(u, dn_); q = top+u*.135; L = lambda rows, m, n=18: F.put(*lathe(rows, q, dn_, n), m, 'lamp', name='lamp'); L([(-.105, 0), (-.105, .045), (-.085, .066), (-.030, .096), (.055, .102)], BONE); L([(.055, .102), (.055, .112), (.082, .112), (.082, .098), (.066, .092)], METAL); L([(.066, .092), (.074, .060), (.078, 0)], LENS)
    for d in (-.070, -.052, -.034): L([(d-.005, .070+(d+.085)*.5), (d-.004, .088+(d+.085)*.42), (d+.004, .089+(d+.085)*.42), (d+.005, .072+(d+.085)*.5)], METAL)
    yk = [top-u*.012, top-u*.004+side*.060, top+u*.040+side*.124, q+side*.124]
    for s in (1, -1): v, t, n = tube([top-u*.012+(p-(top-u*.012))@side*side*(s-1)+(p-(top-u*.012)) for p in yk], .0085, 6); F.put(v, orient(v, t, n), n, METAL, 'lamp', name='yoke'); F.put(*lathe([(-.012, .017), (.010, .017), (.014, .012), (.014, 0)], q+side*s*.118, side*s, 10), PORC, 'lamp', name='yoke')
    lower = union(whole, both(grow(drape, .0185), lambda p: p[..., 1]-waist, .002), k=.004); pts = TF_.hit([(-.020, z) for z in (.70, .58, .46, .24, .12, .0, -.12)], lower); toggles(F, pts, normals(lower, pts), PORC, cw, .034, .0056); F.inlay(['coat'], [TF_.hit([(np.interp(z, [-.28, .20, .50, .80], [-.045, -.045, -.055, -.045])+.0085, z) for z in np.linspace(.74, .37, 13)], whole)], .0024, SEAMC, cw, step=.035, lift=.0018, name='stitch')
    F.meta = dict(sockets=dict(lamp=['lamp', (q-top+dn_*.08).round(4).tolist()], beam=['lamp', (q-top+dn_*1.08).round(4).tolist()], poleFoot=['pole', (u*-1.10).round(4).tolist()]), grip={s: rod_side(J, RH, s)[1].round(4).tolist() for s in 'LR'}, carry='R'); F.export(int(os.environ.get('RAYS', 40)))

def choir_conductor():
    """The leader. Open face, no mask: the cords everyone else wears hidden at the neck run openly down both arms to the fingertips."""
    J = bones(1.90, (.168, 1.575, -.020), (.088, 1.000, 0), (.100, .550, .012), (.112, .098, -.014), (.120, .031, .108), .305, .285, spine=(1.050, 1.185, 1.355, 1.648), head=(0, 1.745, -.004)); sh, el, wr = J['armL'], J['foreL'], J['handL']; RH = hand_frame(J); a, u, dn_ = rod_side(J, RH, 'R')
    skin = (.36, .200, .130); pal = palette(skin, (.36, .345, .33), (.13, .15, .13), (.046, .050, .062)); pal[CORD] = mat('cord', (.10, .80, 1.), .3, 0, (.95, 10.5, 13.5)); pal[LENS] = mat('baton light', (.75, .95, 1.), .2, 0, (3.2, 8.0, 9.0)); LIPS = len(pal); pal.append(mat('lips', (skin[0]*.80, skin[1]*.56, skin[2]*.58), .42))
    F = Figure('choir_conductor', J, pal, props=[('batonR', 'handR', tuple(a))], arm_div=[(1.70, .122), (1.63, .142), (1.56, .150), (1.49, .158), (1.39, .205), (1.17, .280), (.9, .33), (0, .4)], groin=(.93, .150, .115)); bw = F.body_w; hw = lambda v: neck_w(F, v)
    c = dict(FACE, jaw=.96, chin=.98, cheek=1.10, brow=1.02, nose=1.06, nosew=.98, hook=.35, lips=.86, lid=.74, age=.95, long=.006, neck=.90, ear=1.); O = V(0, 1.786, .012); H = lambda v: np.asarray(v)+O; I = lambda p: p-O; f = head(c); W = lambda g: (lambda p: g(I(p)))
    edge = hair_edge([(-.12, -.058), (-.075, -.058), (-.050, -.036), (-.033, -.010), (-.024, .012), (-.010, .0190), (.006, .0140), (.014, .004), (.022, .008), (.030, .030), (.046, .052), (.058, .068), (.075, .078), (.12, .082)]); hair, scalp = hair_cap(edge, .0040, .0135, .0030, (1, .1))
    F.add('head', W(f), SKIN, (O-V(.10, .205, .135), O+V(.10, .135, .145)), .0019, 0, hw, hard=False, regions=face_regions(I, c, [240, 820, 980, 460]), hide=[W(both(scalp, lambda p: edge(p)+.008, .001))], depth=.0035)
    v, t, n, m, WW, ao, nm = F.buf[-1]; q = I(v[t].mean(1)); y0 = -.0672-c['long']*.4; lip = (np.abs(q[:, 0]) < .0245) & (np.abs(q[:, 1]-y0) < .0085*(1-(q[:, 0]/.0262)**2)) & (q[:, 2] > .070); F.buf[-1] = (v, t[~lip], n, m, WW, ao, nm); F.buf.append((v, t[lip], n, LIPS, WW, ao, 'lips'))
    eyes(F, H, c, (WHITE, IRIS, PUPIL)); lashes(F, H, f, c, HAIR, .0011); F.add('brow', W(browpiece(f, c, .85)), HAIR, (O+V(-.056, .006, .02), O+V(.056, .034, .115)), .0013, 130, 'head', hide=[W(f)], depth=.0004); F.add('hair', W(hair), HAIR, (O-V(.10, .09, .14), O+V(.10, .15, .12)), .0028, 640, 'head', hide=[W(f)], depth=.001)
    T = union(ellipsoid((0, 1.395, -.018), (.136, .180, .098)), ellipsoid((0, 1.175, -.012), (.116, .15, .086)), cone((-.106, 1.558, -.024), (.106, 1.558, -.024), .050), pair(cone((.02, 1.650, -.032), (.138, 1.590, -.028), .032, .027)), pair(ellipsoid((.058, 1.480, .044), (.068, .054, .034))), k=.06); TF_ = Frame((0, .9, -.014), (0, 1.6, -.014), (0, 0, 1), .16); G, Lu, Lv = along(sh, el, wr); ud = (wr-el)/Lv
    down = lambda p: np.clip((1.21-p[..., 1])/.85, 0, 1)
    def column(p): t = down(p); rx, rz = .124+.084*t**.9, .092+.094*t**.9; return (length(np.stack([p[..., 0]/rx, (p[..., 2]+.014-.012*t)/rz], -1))-1)*rz*.95
    base = union(T, both(column, lambda p: p[..., 1]-1.28, .05), k=.05); drape = lambda p: base(p)-.0120*down(p)*np.sin(np.arctan2(p[..., 0], p[..., 2]+.014)*5+.6)*S(down(p), .1, .8)
    quilt = lambda p: S(p[..., 1], 1.495, 1.515)
    def cloth(p): w = np.arctan2(p[..., 0], p[..., 2]); return drape(p)-.0165-.0070*puff((p[..., 1]+.03*np.cos(2*w))/.044, 2.2)*quilt(p)-.0045*np.exp(-((p[..., 1]-1.20)/.05)**2)*ridge(w*6+p[..., 1]*18)
    def arm(p):
        s, w = G(p); b = union(cone(sh, el, .0565, .0490), cone(el, wr-(wr-el)*.06, .0490, .0440), ellipsoid(sh+V(.003, 0, 0), (.060, .062, .061)), k=.022)(p); return b-.0062*puff(s/.044, 2.2)*(1-S(s, .078, .092))-bunch(s, w, Lu, .10, .0110, 48)-bunch(s, w, Lu+Lv-.06, .05, .0055, 85, 0, .4)
    full = both(arm, lambda p: (p-wr)@ud+.002, .006); short = both(arm, lambda p: (p-el)@ud-.075, .006); waist = 1.170; core = union(both(cloth, lambda p: waist-p[..., 1], .002), short, flipx(full), k=.026); vee = union(cone((0, 1.635, -.028), (0, 1.80, -.010), .064, .070), cone((0, 1.600, .070), (0, 1.80, .070), .012, .075), k=.02); whole = cut(core, vee, .005); hem = lambda p: .360-p[..., 1]; 
    whole = emboss(whole, TF_, [(.004, .69), (.004, .69), (.004, .30), (.004, -.52), (.004, -.52), (.38, -.52), (.38, .72), (.38, .72)], .0060, .0018)
    y, x = np.array(F.arm_div)[::-1].T; D = lambda p: np.abs(p[..., 0])-(np.interp(p[..., 1], y, x)+.004); yk = lambda p: np.where(np.abs(p[..., 0]) > .168, .088-G(np.abs(p)*V(1, 0, 0)+p*V(0, 1, 1))[0], p[..., 1]-1.505); cw = skirt_w(F, bw, 1.06, .72, .86, .50)
    garment(F, 'coat', whole, [(BONE, lambda p: -np.maximum(D(p), yk(p)), 1000), (BONE, lambda p: np.minimum(D(p), -yk(p)), 920), (CORAL, yk, 700)], ((-.62, .84, -.25), (.62, 1.72, .25)), .0046, cw, gone=[lambda p: np.maximum(base(p)+.010, np.abs(p[..., 1]-waist)-.014)])
    F.put(*band(grow(base, .0225), TF_, waist-.9-.015, waist-.9+.013, 28, lip=.012), BONE, {'spine': .8, 'hips': .2}, name='waistband')
    ys = [waist+.003, 1.10, 1.02, .94, .86, .78, .70, .62, .54, .45, .360]; coat_skirt(F, grow(drape, .0120), TF_, ys, cw, [(BONE, 0, 10)], .84, .012, 14, (.0, .0050), .16, lining=(CORAL, 4))
    A_ = np.radians(np.linspace(46, 314, 20)); rows = [(.0830, 1.612), (.0800, 1.648), (.0790, 1.690), (.0730, 1.692), (.0715, 1.640)]; F.put(*grid(np.array([np.stack([np.sin(A_)*r, h-.020*np.cos(A_)*(h-1.60)/.09-.010*np.cos(A_), -.022+np.cos(A_)*r*1.02], 1) for r, h in rows]), edges=(0, 0, 1, 1), lip=.006), CORAL, bw, name='collar')
    EF = Frame(el, wr, (0, 0, 1), .05); cf = cone(el-ud*.03, wr, .0600, .0500)
    for s0, s1, r in ((.030, .064, .000), (.052, .092, .0045)): F.put(*band(grow(cf, r), EF, s0, s1, 16, 2, np.array([0, .0045, .0])[:, None], lip=.012), CORAL, {'foreL': .75, 'elbowL': .25}, name='cuff')
    fore_ = union(cone(el, mix(el, wr, .35), .0420, .0405), cone(mix(el, wr, .30), wr+ud*.012, .0405, .0262), ellipsoid(mix(el, wr, .26)+V(.010, 0, -.002), (.034, .062, .040)), k=.03); F.add('forearm', both(fore_, lambda p: -(p-el)@ud+.05, .003), SKIN, (np.minimum(el, wr)-.07, np.maximum(el, wr)+.07), .0036, 240, bw, hard=False)
    # hands: the left one open, the right one round the baton
    R, o = RH, J['handL']; op, gr = hand(None, 1.02, curl=.75, thick=.92), hand(.0095, 1.02, thick=.92); hL = lambda p: op((p-o)@R); hR = lambda p: gr((p-o)@R); cc = o+R@V(.006, .06, .012); hb = V(.09, .13, .09); F.add('hand', hL, SKIN, (cc-hb, cc+hb), .0022, 780, {'handL': 1}, hard=False); m = V(-1, 1, 1); F.add('handR', flipx(hR), SKIN, ((cc-hb*m)*m, (cc+hb*V(-1, 1, 1))*m) if False else (cc*m-hb, cc*m+hb), .0022, 700, {'handR': 1}, hard=False)
    # the cords
    P = lambda r, k_: np.where(np.linspace(0, 1, k_) > .9, r*.75, r); L1, L2 = Frame(sh, el, (0, 0, 1), 1.), Frame(el, wr, (0, 0, 1), 1.); at = lambda Fr, s, d: Fr.a+Fr.z*s+Fr.dir(np.radians([d]))[0]*.055; sk = W(f); cs = lambda p: both(grow(cf, .0085), lambda q_: np.abs((q_-el)@ud-.061)-.034, .003)(p); tubes = lambda pts, r, w, mir, seg=4: (lambda v, t, n: F.put(v, orient(v, t, n), n, CORD, w, name='cord'))(*[z if i != 0 or not mir else z for i, z in enumerate(tube(pts*(m if mir else 1), P(r, len(pts)), seg))])
    for mir in (False, True):
        cl = flipx(whole) if mir else whole; hd_ = hR if mir else hL; body_ = (lambda p, cl=cl: np.minimum(np.minimum(sk(p), cl(p)), np.minimum(fore_(p), cs(p)))) if not mir else (lambda p, cl=cl: np.minimum(sk(p), cl(p)))
        for d0, d1, way in ((-40, -56, [(.009, 1.655, .052), (.030, 1.612, .060), (.062, 1.573, .066), (.104, 1.566, .048), (.142, 1.572, .022)]), (-96, -112, [(.012, 1.660, .050), (.037, 1.626, .056), (.064, 1.603, .052), (.096, 1.606, .026), (.130, 1.612, -.004)])):
            pts = [*[V(*z) for z in way], at(L1, .035, d0), at(L1, .13, d0-6), at(L1, .23, d0), at(L2, .02, d1), at(L2, .11, d1+4), at(L2, .20, d1-4), o-ud*.018+R@V(.010 if d0 > -80 else -.010, 0, -.026)]
            tubes(drape_on(body_, pts, .0018, .025), .0036, bw, mir)
        for i, q in enumerate((gr if mir else op).fingers):
            q = [np.array(z) for z in q]; ds = [np.cross(b_-a_, (1, 0, 0)) for a_, b_ in zip(q[:-1], q[1:])]; ds = [z/np.linalg.norm(z) for z in ds]; ds = [ds[0], (ds[0]+ds[1])/2, (ds[1]+ds[2])/2, ds[2]]; start = V(.010 if i in (0, 1, 4) else -.010, -.022, -.026); pts = [start, V(q[0][0]*.55, .030, -.020), *[z+d_*.011 for z, d_ in zip(q, ds)]] if i < 4 else [start, V(.024, .000, -.012), *[z+V(.010, 0, -.010) for z in q]]
            Q = drape_on(gr if mir else op, pts, .0009, .019, smooth=3); tubes(o+Q@R.T, .0021, {'handR' if mir else 'handL': 1}, mir, 4)
    th = drape_on(sk, [V(0, 1.668, .06), V(0, 1.662, .06)], .001)[0]; F.put(*lathe([(-.004, .0150), (.0030, .0150), (.0048, .0125), (.0048, .0080)], th, normals(sk, th[None])[0], 14), PORC, 'neck', name='throat'); F.put(*lathe([(.0040, .0080), (.0062, .0045), (.0062, 0)], th, normals(sk, th[None])[0], 12), CORD, 'neck', name='throat')
    leg = J['legL'], J['shinL'], J['footL']; calf = union(cone(leg[1], leg[2]+V(0, .03, 0), .052, .039), ellipsoid(mix(leg[1], leg[2], .30)+V(.004, 0, -.024), (.047, .10, .047)), k=.03); up = put_boots(F, J, calf, (LEATHER, DARK), 480, METAL, shaft=.150, straps=((.112, -.1),)); PF = Frame(leg[0], leg[2], (0, 0, 1), .07); LT = np.linalg.norm(leg[2]-leg[0]); F.put(*band(trouser_leg(leg, (.060, .036, .050), .14, (.4, .3, .7)), PF, LT-.52, LT-.020, 12, 11, lip=.01, far=.115), DARK, bw, mirror=True, name='pants')
    B = lambda rows, m_, k_=8: F.put(*lathe(rows, a, u, k_), m_, 'batonR', name='baton'); B([(-.062, 0), (-.062, .0100), (-.050, .0125), (-.036, .0090)], PORC); B([(-.036, .0090), (.052, .0090), (.056, .0112), (.060, .0112), (.060, .0070)], LEATHER); B([(.060, .0060), (.380, .0036), (.386, 0)], LENS, 6)
    lower = union(whole, both(grow(drape, .0165), lambda p: p[..., 1]-waist, .002), k=.004); pts = TF_.hit([(-.018, z) for z in (.60, .47, .34, .21, .08)], lower); toggles(F, pts, normals(lower, pts), PORC, cw, .026, .0046); F.inlay(['coat'], [TF_.hit([(.012, z) for z in np.linspace(.66, .28, 13)], whole)], .0020, SEAMC, cw, step=.035, lift=.0016, name='stitch')
    F.meta = dict(sockets=dict(batonRTip=['batonR', (u*.386).round(4).tolist()], throat=['neck', (th-J['neck']).round(4).tolist()]), grip={s: rod_side(J, RH, s)[1].round(4).tolist() for s in 'LR'}); F.export(int(os.environ.get('RAYS', 40)))

if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if a.startswith('choir')] or ['choir_blade', 'choir_brute', 'choir_lantern', 'choir_conductor']: globals()[n]()
