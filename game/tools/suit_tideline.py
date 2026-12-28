"""TIDELINE on the human body: a rope climber's kit. Teal softshell with white shoulders, sewn from panels; tapered trousers with knee patches; bandaged forearms; mid boots with laces;
harness, sling with the light line, the wound spool on one shoulder; helmet and goggles.   python suit_tideline.py [quick]   then   python suit_lib.py check suit_tideline
Names of bones, sockets, moves and finishes are those the game uses (src/suits/tideline.js): do not change them."""
import suit_flesh as sf
from suit_flesh import *
from suit_lib import flip, strap, slab, face, plate, trunk_, corners, neck_w
from human import grid, lay, bevel_box
from figure import tube, spline, cull, poly, grow
TEAL, DEEP, PAD, WHITE, WEB, LINE, STEEL, SKIN, LIPS, SHADE, LENS, SOLE, WRAP, UNDER, YOKE = range(15)
PAL = [dict(mat('softshell', (.018, .066, .072), .82), kind='cloth'), dict(mat('trousers', (.040, .056, .064), .90), kind='cloth'), dict(mat('grip pads', (.046, .070, .073), .58), kind='gloss'), dict(mat('worn white', (.40, .41, .37), .60), kind='gloss'), dict(mat('webbing', (.011, .013, .015), .70), kind='gloss'),
       mat('line', (.55, 1, .92), .3, 0, (1.1, 3.1, 2.7)), mat('steel metal', (.36, .39, .40), .30, .9), mat('skin', (.60, .372, .268), .5), mat('lips', (.470, .205, .170), .45), dict(mat('nostril', (.0105, .010, .012), .7), kind='plain'), dict(mat('lens glass', (.010, .050, .054), .06), kind='glass'),
       mat('sole', (.016, .018, .019), .9), dict(mat('wrap', (.190, .270, .300), .95), kind='cloth'), dict(mat('under suit', (.012, .020, .023), .75), kind='suit'), dict(mat('yoke cloth', (.270, .385, .430), .85), kind='cloth')]
FZ = FR['FA'].z; along = lambda q: (q-E)@FZ                     # metres down the forearm

# ---------------------------------------------------------------- three layers of cloth: jacket, trousers, bandages
SPAN = union(cone((0, 1.030, -.071), (0, .976, -.084), .030, .032), cone((0, .976, -.084), (0, .925, -.080), .032, .033), cone((0, 1.330, .070), (0, 1.000, .064), .028, .030), k=.03)
LEGC = union(cone(H+V(.004, -.07, 0), K+V(.002, 0, .002), .086, .0660), cone(K+V(.002, 0, .002), A+V(-.001, .060, -.012), .0660, .0520), k=.03)
JF = [limb_folds('UA', .98, -14, .046, 66, 4, .0040, 1.3), limb_folds('FA', .05, 172, .030, 46, 3, .0016, 4.1), limb_folds('UA', .62, 60, .050, 80, 3, .0016, 6.1), fan_folds((.150, 1.372, .060), (.25, 0, 1), .046, .135, -100, 55, 4, .0024, 1.9), fan_folds((.150, 1.385, -.095), (.2, 0, -1), .046, .135, -80, 80, 4, .0024, 3.3)]
TF = [limb_folds('TH', 1.02, 180, .056, 70, 4, .0050, 2.7, reach=.16), limb_folds('TH', .84, 24, .040, 80, 3, .0026, 5.2, reach=.17), limb_folds('SN', .80, 10, .060, 230, 4, .0052, .6, .30), limb_folds('SN', .40, 170, .060, 80, 2, .0022, 3.6), fan_folds((.052, .905, .070), (.30, .15, 1), .016, .150, 20, 170, 6, .0034, 2.4), fan_folds((.090, .858, -.095), (.1, -.2, -1), .020, .130, -120, 60, 5, .0026, 5.0)]
NY = lambda a: 1.590+.040*step_(np.abs((a+np.pi) % (2*np.pi)-np.pi), .1, 1.7)      # the line on which the collar is sewn: low in front, high behind
def waist(p): a = np.degrees(np.arctan2(p[..., 0], p[..., 2]+.015)); y = p[..., 1]-1.105-.00060*(a-90); return .0034*ridges(y/.030, .9)*bump(y, .050)*(.35+.65*bump(a-100, 60))*np.clip((.21-np.hypot(p[..., 0], p[..., 2]))/.02, 0, 1)
def bandages(F, k=8):                                        # one long strip wound round the forearm, each turn over the edge of the last
    pitch = .0262; a = np.arange(int(8.35*k))*2*np.pi/k; s = .046+a/(2*np.pi)*pitch+.0022*np.sin(a*.9)+.0012*np.sin(a*2.3); hit = lambda s: FR['FA'].hit(np.stack([-a, s], 1), flesh.ARM, .09); rows = []
    for d, h, tip in ((-.0040, .0014, 0), (pitch-.0012, .0044, .12), (pitch+.0022, .0016, 1.9)): P = hit(np.minimum(s+d, .276)); N = normals(flesh.ARM, P, .004); rows.append((P+N*h, unit(N+FZ*tip)))
    n = len(a); i = np.arange(n-1); v, N = np.concatenate([r[0] for r in rows]), np.concatenate([r[1] for r in rows]); t = np.concatenate([np.concatenate([np.stack([i, i+1, i+n+1], 1), np.stack([i, i+n+1, i+n], 1)])+n*r for r in (0, 1)]); F.put(v, orient(v, t, N), N, WRAP, F.body_w, True, name='wrap')
def layers(p, fold=True):                                      # distance to jacket, trousers, bandaged under layer
    q = X3(p); y, x = q[..., 1], q[..., 0]; b, s = BODY(p), SOFT(p); arm = x > .26; sf_ = along(q); cinch = bump(y-1.028, .036); top = (y-NY(np.arctan2(x, q[..., 2]+.034))-.013)*.9
    j = smin(np.minimum(b-.0045, s-.0078), SPAN(q), .034)-.0045*bump(y-1.092, .034)*~arm; t = smin(np.minimum(b-.0042, s-.0070), LEGC(q), .030); u = b-.0012
    near = np.where(arm, step_(sf_, .000, .030), 1-step_(y, 1.000, 1.055)); j = np.minimum(j, np.where(arm, b-.0048, t)-.0036+.03*(1-near))      # the jacket always lies over what it ends on
    if fold:
        n = (np.abs(j) < .020) | (np.abs(t) < .020)
        if n.any(): e = q[n]; j, t = np.array(j), np.array(t); j[n] -= (sum(f(e) for f in JF)+waist(e))*(1-cinch[n]); t[n] -= sum(f(e) for f in TF)
    hem = .0014*np.where(arm, step_(sf_, .028, .031), 1-step_(y, .972, .975)); j = np.maximum(j-hem, np.where(arm, sf_-.045, np.maximum(.958-y, top))); return j, np.maximum(t, np.maximum(y-1.040, .130-y)), np.maximum(u, np.maximum(np.maximum(top, .130-y), np.where(arm, sf_-.300, -1)))
KIT = lambda p: np.min(layers(p), 0); SHELL = lambda p: np.min(layers(p, False), 0)
LEG1 = lambda p: smin(flesh.LEG(p)-.0072, LEGC(p), .030); ARM1 = lambda p: flesh.ARM(p)-.0075      # one limb alone, for straps and pockets

def cloth(F):
    S_ = []; seam = lambda n, *q: S_.append((n, *path(q, SHELL, over=KIT)))
    seam('neck', *[Ne(q, NY(np.radians(q))) for q in (0, 22, 45, 68, 90, 112, 135, 158, 180)])
    seam('sideF', Li('FA', -44, .143), Li('FA', -48, .04), Li('UA', -50, .92), Li('UA', -52, .66), Li('UA', -48, .48), V(.180, 1.398, .022), V(.158, 1.372, .040), Tr(68, 1.310), Tr(74, 1.215), Tr(78, 1.122), Tr(76, 1.045), Tr(74, .960)); seam('sideB', Li('FA', -132, .143), Li('FA', -132, .04), Li('UA', -132, .92), Li('UA', -130, .66), Li('UA', -134, .46), Tr(113, 1.390), Tr(117, 1.310), Tr(113, 1.215), Tr(108, 1.122), Tr(108, 1.045), Tr(110, .960))
    seam('raglanF', Ne(50, NY(np.radians(50))+.001), Tr(40, 1.560), V(.098, 1.500, .070), V(.140, 1.440, .066), V(.150, 1.396, .056), V(.160, 1.374, .038), V(.170, 1.364, .018)); seam('raglanB', Ne(138, NY(np.radians(138))+.001), Tr(142, 1.562), V(.108, 1.500, -.110), V(.150, 1.445, -.105), Tr(113, 1.390), Tr(103, 1.384))
    seam('cap', *[Li('UA', a, t) for a, t in ((-51, .42), (-24, .405), (26, .43), (78, .46), (128, .45), (176, .42), (228, .42))])
    seam('yoke', Tr(180, 1.440), Tr(160, 1.444), Tr(142, 1.446), V(.147, 1.450, -.106)); seam('front', V(.119, 1.471, .068), Tr(36, 1.370), Tr(31, 1.240), Tr(28, 1.120), Tr(28, 1.020), Tr(30, .960))
    seam('elbow', *[Li('FA', a, t) for a, t in ((128, -.02), (142, .075), (180, .10), (218, .075), (232, -.02), (220, -.17), (180, -.24), (140, -.17), (128, -.02))])
    seam('legF', Tr(76, .9545), Li('TH', 72, .12), Li('TH', 70, .36), Li('TH', 74, .62), Li('TH', 80, .86), Li('SN', 82, .10), Li('SN', 80, .40), Li('SN', 80, .912)); seam('legB', Tr(108, .9545), Li('TH', 116, .12), Li('TH', 114, .36), Li('TH', 110, .62), Li('TH', 106, .86), Li('SN', 108, .10), Li('SN', 112, .40), Li('SN', 112, .912))
    k = [(60, -.06), (54, .13), (0, .25), (-54, .13), (-60, -.06), (-40, -.22), (0, -.27), (40, -.22)]; seam('knee', *[Li('SN', a, t) for a, t in k+k[:1]]); seam('dart1', *[Li('SN', a, t) for a, t in ((60, -.06), (30, -.095), (0, -.105), (-30, -.095), (-60, -.06))]); seam('dart2', *[Li('SN', a, t) for a, t in ((58, .05), (30, .070), (0, .078), (-30, .070), (-58, .05))])
    say('seams drawn'); hem = lambda p: (lambda l: l[0]-l[1])(layers(p)); cuff = lambda p: (lambda l: l[0]-l[2])(layers(p))
    outer = [Li('UA', a, t) for a in range(-40, 230, 15) for t in (.48, .6, .72, .84, .96)]+[Li('FA', a, t) for a in range(-34, 224, 15) for t in (-.02, .05, .11, .15)]; inner = [Li('UA', a, t) for a in range(-120, -55, 9) for t in (.52, .6, .72, .84, .96)]+[Li('FA', a, t) for a in range(-122, -50, 9) for t in (.02, .05, .11, .15)]; arm_ = cKDTree(np.array(outer+inner))
    def colour(c, lab, near):
        a = np.argmin(layers(c), 0); m = np.array([TEAL, DEEP, WRAP])[a]; is_ = lambda q: lab == near(q)
        for q, k_, layer in ((Li('UA', 60, .20), YOKE, 0), (Tr(170, 1.50), YOKE, 0), (Tr(94, 1.25), UNDER, 0), (Li('FA', 180, -.05), PAD, 0), (Li('TH', 92, .30), UNDER, 1), (Li('SN', 0, -.18), PAD, 1), (Li('SN', 0, .0), PAD, 1), (Li('SN', 0, .16), PAD, 1)): m[is_(q) & (a == layer)] = k_
        r, i = arm_.query(c); r = (a == 0) & (r < .035) & ((c-SH)@FR['UA'].z > .47*FR['UA'].L) & (m != PAD); m[r] = np.where(i[r] < len(outer), TEAL, UNDER)
        return m
    C = garment(F, 'kit', KIT, (V(0, .116, -.215), V(.575, 1.620, .205)), .0046 if QUICK else .0036, 1300, [('hem', hem, lambda p: (np.abs(p[:, 1]-.958) < .030) & (p[:, 0] < .25)), ('cuff', cuff, lambda p: (p[:, 0] > .26) & (np.abs(along(p)-.045) < .030))], S_, colour, open_=lambda p: np.where(p[:, 0] > .3, np.abs(along(p)-.300) < 8e-4, (np.abs(p[:, 1]-.130) < 8e-4) | (np.abs(p[:, 1]-NY(np.arctan2(p[:, 0], p[:, 2]+.034))-.013) < 9e-4)), fine=.040)
    for n, P, N in S_:                                          # a row of stitches beside the seams that hold the white shoulders
        if n in ('raglanF', 'raglanB', 'yoke', 'cap', 'knee'):
            T_ = np.gradient(P, axis=0); X_ = unit(np.cross(N, T_)); F.inlay(('kit',), [P+X_*(.0065 if n in ('yoke', 'cap') else -.0065)], .0024, TEAL if n != 'knee' else WHITE, F.body_w, .0009, .026, True, 'seamline')
QUICK = 'quick' in sys.argv

def build():
    grip = W+flesh.HM@V(.002, -.012, .100)*flesh.HAND_SIZE; fwd = hf.HB.f; c = SH+V(.031, .030, .002); F = sf.figure('suit_tideline', PAL, [('spool', 'shoulderL', tuple(c)), ('hookL', 'handL', tuple(grip)), ('hookR', 'handR', tuple(flip(grip)))]); bw = F.body_w
    cloth(F); bandages(F); sf.gloves(F, WEB, UNDER, PAD, tris=500, pads=110); sf.boots(F, PAD, SOLE, TEAL, SOLE, WHITE, WHITE, top=.166, tris=390, cord=4, n=22, bars=7); say('hands and feet'); sf.dress(SHELL)
    # a stand-up collar with a white edge
    n = 24; an = np.arange(n)*2*np.pi/n; ny = NY(an); even = lambda r: (np.roll(r, 1)+2*r+np.roll(r, -1))/4; R = lambda up: even(np.array([length((Ne(np.degrees(a), y+up)-V(0, y+up, -.034))*V(1, 0, 1)) for a, y in zip(an, ny)])); at = lambda r, up: np.stack([np.sin(an)*r, ny+up, -.034+np.cos(an)*r], 1); r0, r1 = R(.004), R(.028); rt = np.clip(r1, r0-.012, r0+.002)+.0110
    F.put(*sf.rings([at(rt-.0060, .004), at(rt-.0045, .0285), at(rt-.0008, .0285), at(r0+.0135, .0050), at(R(-.012)+.0115, -.0120), at(R(-.020)+.0050, -.0200)]), TEAL, bw, name='collar'); F.put(*sf.rings([at(rt-.0053, .0260), at(rt-.0045, .0310), at(rt-.0008, .0310), at(rt+.0007, .0258)]), WHITE, bw, name='collar')
    def on(q, k=2): P = hs.round_(np.array(spline(hs.tdeg(q), k, False))); return P, normals(SHELL, P, .004)
    def web(q, g, wd, m, th=.0030):
        P, N = on(q)
        for _ in range(4): N[1:-1] = unit(N[:-2]+2*N[1:-1]+N[2:])
        F.ribbon(sf.ride(P, N, KIT, g), N, np.full(len(P), wd), th, m, bw, taper=False, name='line')
    zip_ = [(-20, 1.560), (-23, 1.500), (-20, 1.430), (-9, 1.330), (3, 1.200), (9, 1.100), (10, 1.060)]; web(zip_, .0008, .0145, TEAL); web(zip_, .0030, .0046, WHITE, .0016)      # the zip runs off the middle under a flap
    plate(F, 'pocket', trunk_([(-26, 1.300, 1), (-52, 1.308, 1), (-54, 1.222, 1), (-28, 1.212, 1)], .0052), TEAL, mirror=False, gap=.022, edge=.016); plate(F, 'pocket', trunk_([(-25, 1.303, 1), (-53, 1.311, 1), (-53.5, 1.284, 1), (-39, 1.274), (-25.5, 1.276, 1)], .0080), TEAL, WHITE, mirror=False, gap=.022, edge=.016, width=.0030, lift=.0004)
    q_ = [(-.036, .150, 1), (.040, .138, 1), (.036, .285, 1), (-.030, .292, 1)]; plate(F, 'thighpocket', hs.limb(TH, (1, 0, .1), .08, corners(q_), .0070, LEG1), DEEP, gap=.028, edge=.020); plate(F, 'thighpocket', hs.limb(TH, (1, 0, .1), .08, corners([(-.039, .144, 1), (.043, .132, 1), (.041, .172, 1), (.002, .186), (-.036, .180, 1)]), .0102, LEG1), DEEP, gap=.028, edge=.018)
    # harness: padded belt, leg loops, risers, a sling that carries the spool
    a = np.arange(24)*2*np.pi/24; bl = 1.028+.016*np.sin(a)**2-.010*np.cos(a)
    for ks, gs, m, l in (((.027, .018, .004, -.004, -.018, -.027), (.0012, .0080, .0096, .0096, .0080, .0012), WEB, .006), ((.0032, -.0032), (.0112, .0112), WHITE, .002)): F.put(*lay(SHELL, hs.TF, np.tile(a*hs.TF.R, (len(ks), 1)), np.stack([bl+k-.9 for k in ks]), np.array(gs)[:, None], closed=True, lip=l, far=.235), m, bw, name='belt')
    strap(F, 'loop', WEB, TH, (0, 0, 1), .08, .100, .044, .0050, -.030, 16, base=LEG1)
    LF = hs.Frame(TH.a, TH.b, (0, 0, 1), .08); a_ = np.linspace(0, 2*np.pi, 17); F.inlay(('loop',), [LF.hit(np.stack([a_*.08, .122-.030*np.cos(a_)], 1), LEG1, .17)+LF.dir(a_)*.0050], .0045, WHITE, bw, .0012, .035, True, 'seamline')
    for q in ([(9, 1.000), (15, .945), (24, .895)], [(98, 1.010), (106, .955), (112, .905)], [(150, 1.000), (150, .940), (142, .890)]):
        P, N = on(q); P = sf.ride(P, N, KIT, .0030)
        for s in (1, -1): F.ribbon(P*V(s, 1, 1), N*V(s, 1, 1), np.full(len(P), .021), .0040, WEB, bw, taper=False, name='riser')
    up_ = lambda q, x_, y_, b=False: np.concatenate([np.array([[x_, y_, -.100 if b else .070]]), hs.round_(np.array(hs.tdeg(q)))])
    for q, x_, back in (([(26, 1.440), (-4, 1.300), (-34, 1.170), (-64, 1.060)], .130, False), ([(-216, 1.440), (-172, 1.300), (-132, 1.170), (-100, 1.060)], .136, True)):      # from the guard over the chest to the right hip and up the back
        L_ = np.array(spline(up_(q, x_, 1.512, back), 4, False)); L_ = snap(SHELL, L_, 12, .012); N = normals(SHELL, L_, .02)
        for _ in range(6): L_[1:-1] = .25*(L_[:-2]+L_[2:])+.5*L_[1:-1]; N[1:-1] = unit(N[:-2]+N[2:]+2*N[1:-1])
        L_ = sf.ride(L_, N, KIT, .0040, calm=8); F.ribbon(L_, N, np.full(len(L_), .038), .0045, WEB, bw, taper=False, name='line'); F.ribbon(L_+N*.0048, N, np.full(len(L_), .0044 if back else .0056), .0020, LINE, bw, taper=False, name="line")      # also down the back: that is the side the player sees
    front = hs.ahead(np.array([(0., 1.018)]))[0]+V(0, 0, .010); F.put(*sf.turned(front, (0, -.05, 1), [(.010, .010), (.018, .009), (.023, .004), (.023, -.006)], 12), STEEL, 'hips', name='buckle')
    def wire(L, r, m, w, sg=5, closed=False, nm='gear'): v, t, nn = tube(np.array(L), r, sg, closed); F.put(v, orient(v, t, nn), nn, m, w, name=nm)
    for s in (1, -1):                                          # gear loops with carabiners, slings and wedges
        rim_ = lambda d, y, o: (lambda q: q+unit(q*V(1, 0, 1)+V(0, 0, .018))*o)(hs.round_(np.array(hs.tdeg([(d, y)])))[0])*V(s, 1, 1); A_, M_, B_ = rim_(58, 1.012, .010), rim_(88, 1.012, .030), rim_(118, 1.012, .010); arc = np.array(spline([A_, (A_+M_)/2+V(0, -.024, 0), M_+V(0, -.034, 0), (B_+M_)/2+V(0, -.024, 0), B_], 2, False)); wire(arc, .0036, PAD, 'hips', 3)
        for i, u in enumerate((.26, .50, .76)):
            p = arc[int(u*(len(arc)-1))]; o = unit(p*V(1, 0, 1)); t_ = np.cross(o, (0, 1, 0)); tilt = .25*np.sin(3*i+s); wire([p+o*.004+t_*(x_+y_*tilt)-V(0, y_, 0) for x_, y_ in ((0, -.004), (.013, .002), (.016, .020), (.011, .044), (-.002, .052), (-.012, .044), (-.013, .018), (-.009, .002))], .0027, (STEEL, WHITE, STEEL)[i], 'hips', 3, True)
            if i in (0, 2): q = p+V(0, -.050, 0)+o*.004+t_*.050*tilt; F.ribbon(np.array([q+V(0, -k, 0)+t_*tilt*k for k in (0, .030, .066)]), np.tile(o, (3, 1)), np.full(3, .013), .003, (WHITE, TEAL)[i//2] if s > 0 else (PAD, WHITE)[i//2], 'hips', taper=False, name='sling'); F.put(*bevel_box(q+V(0, -.074, 0)+t_*tilt*.074, (.0085, .0125, .0060), .002, np.stack([t_, V(0, 1, 0), np.cross(t_, (0, 1, 0))], 1)), STEEL, 'hips', name='wedge')
    b_ = hs.round_(np.array(hs.tdeg([(171, 1.000)])))[0]+V(0, -.052, -.044)      # chalk bag
    for prof, m, cap in (([(.0365, .076), (.044, .070), (.046, .052), (.046, .049), (.041, .046), (.043, .006), (.030, -.006)], TEAL, True), ([(.0475, .066), (.0475, .056)], WHITE, False)): F.put(*sf.turned(b_, (0, 1, 0), prof, 12, cap), m, 'hips', name='chalk')
    for s in (1, -1):                                          # a folded hook on each side of the bag, flat against him and narrower than he is: the game shows the open ones in his hands only while he uses them
        h_ = lambda d, y, o: (lambda q: q+unit(q*V(1, 0, 1)+V(0, 0, .018))*o)(hs.round_(np.array(hs.tdeg([(d, y)])))[0])*V(s, 1, 1)
        wire([h_(143, 1.004, .012), h_(143, .940, .013), h_(143, .876, .014)], .0098, PAD, 'hips', 5, nm='folded'); wire([h_(143, .878, .014), h_(140.5, .864, .015), h_(136, .866, .016), h_(133.5, .884, .016), h_(133.5, .925, .015), h_(135, .962, .013)], np.array([.0092, .0086, .0076, .0066, .0052, .0030]), WEB, 'hips', 4, nm='folded')
        B_ = np.array([h_(149, .982, .010), h_(145, .982, .0235), h_(136, .982, .0200), h_(131, .982, .006)]); F.ribbon(B_, np.tile(unit(B_.mean(0)*V(1, 0, 1)+V(0, 0, .018)), (4, 1)), np.full(4, .0150), .0022, WEB, 'hips', taper=False, name='folded')
    # the spool on the left shoulder: a shell on a strap, the line wound round its drum
    n = unit(V(.80, .60, .05)); w = {'spool': 1}; k = .92; pr = lambda q: [(a*k, b*k) for a, b in q]
    for prof, sd, m, nm in (([(.016, .050), (.024, .049), (.052, .043), (.060, .033), (.060, .029)], 16, PAD, 'guard'), ([(.007, .056), (.013, .055), (.0155, .049)], 8, STEEL, 'guard'), ([(.088, .004), (.0915, .008), (.102, .002)], 18, WHITE, 'guardrim'), ([(.102, .002), (.112, -.012), (.108, -.030), (.096, -.040)], 18, PAD, 'guardrim'), ([(.060, .031), (.070, .022), (.080, .014), (.089, .004)], 16, WEB, 'drum')): F.put(*sf.turned(c, n, pr(prof), sd, nm == 'guard'), m, w, name=nm)
    x = unit(np.cross(n, (0, 1, 0))); y = np.cross(n, x); th = np.linspace(0, 2*np.pi*4.75, 44); r = np.linspace(.0615, .0865, 44); h = np.interp(r, [.060, .070, .080, .089], [.0335, .0245, .0165, .0075]); v, t, nn = tube(c+(n*h[:, None]+(x*np.cos(th)[:, None]+y*np.sin(th)[:, None])*r[:, None])*k, .0026, 3); F.put(v, orient(v, t, nn), nn, LINE, w, ao=False, name='coil')
    for i in range(3): u = 2*np.pi*i/3+.5; e = x*np.cos(u)+y*np.sin(u); F.put(*slab([c+(n*hh+e*rr)*k for rr, hh in ((.050, .0475), (.066, .0370), (.093, .0140))], np.cross(n, e), .0065, .0022, .001, 0)[0], PAD, w, name='spoke')
    strap(F, 'armstrap', WEB, UA, (1, 0, .15), .05, .128, .026, .0030, .008, 12, base=ARM1, mirror=False)
    q = hs.Frame(E, W, (1, 0, .1), .045).hit(np.array([(0., .150)]), flesh.ARM, .16)[0]; m_ = normals(flesh.ARM, q[None], .003)[0]; F.put(*sf.turned(q+m_*.0045, m_, [(.006, .004), (.009, .009), (.014, .009), (.017, .005), (.018, -.002)], 7), STEEL, 'foreL', True, name='socket'); F.put(*sf.turned(q+m_*.0045, m_, [(.0055, .0062), (.0056, .002)], 6), LINE, 'foreL', True, name='socket')
    for s, b in ((1, 'hookL'), (-1, 'hookR')):                 # two short hooks
        def rod(L, r, m, sg=5): v, t, nn = tube(np.array(L), r, sg); M = V(s, 1, 1); F.put(v*M, orient(v*M, t, nn*M), nn*M, m, {b: 1}, name='hook')
        rod([grip-fwd*.085, grip+fwd*.02, grip+fwd*.115], .0125, WEB); rod([grip+fwd*(.115+.085*np.sin(q_)+.070*q_/2.6)+hf.HB.z*(.070*(1-np.cos(q_))) for q_ in np.linspace(0, 2.75, 8)], np.linspace(.0125, .0030, 8), STEEL); rod([grip+fwd*.092, grip+fwd*.113], .0160, LINE, 8); rod([grip-fwd*.084, grip-fwd*.100], .0150, STEEL)
    e = V(.150, 1.505, .070)-c; e = unit(e-n*(e@n)); tip = grip+fwd*(.115+.085*np.sin(2.75)+.070*2.75/2.6)+hf.HB.z*(.070*(1-np.cos(2.75)))      # points for the game: where the line leaves the spool, the sockets on the forearms, point and end of each hook
    F.sockets = dict(lineOut=('spool', c+(e*.090+n*.012)*k), lineL=('foreL', q+m_*.0115), lineR=('foreR', flip(q+m_*.0115)), hookTipL=('hookL', tip), hookTipR=('hookR', flip(tip)), hookEndL=('hookL', grip-fwd*.101), hookEndR=('hookR', flip(grip-fwd*.101)))
    say('harness and spool'); head(F); return F

def lighter(F, q, n=560):
    """The skin of the face with fewer triangles: the edges to lips and nostrils stay as they are, so nothing opens."""
    from figure import _decimate
    v, t = q[0], q[1]; k = np.unique(t); m = np.full(len(v), -1); m[k] = np.arange(len(k)); v, t = v[k], m[t]; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); p = v-HO; free = np.ones(len(v), bool); free[u[c == 1]] = False; free |= (p[:, 1] > -.030) | (p[:, 1] < -.125)
    v, t = _decimate(v, t, n, free); return (v, t, normals(hf.SKINF, v-HO, .0008), SKIN, neck_w(F)(v), q[5], 'face')
def head(F):
    """His own face, a neck tube, a vented helmet with a lamp, goggles on a strap. Built in the space of the old head, then made as much larger as the head of the new body."""
    neck = lambda q: np.maximum(q[..., 1]-np.interp(q[..., 2], [-.050, -.030, .005, .035, .080], [.020, -.030, -.096, -.122, -.128]), -.168-q[..., 1]); hs_ = lambda p: (p-HO)/HS
    F.add('buff', lambda p: np.maximum(NY(np.arctan2(p[..., 0], p[..., 2]+.034))-.002-p[..., 1], both(lambda q: BODY(q)-.0050-.0022*np.sin(q[..., 1]*210+q[..., 0]*22+9*q[..., 2]), lambda q: neck(hs_(q))*HS, .003)(p)), UNDER, (HO-V(.11, .19, .14), HO+V(.11, .05, .11)), .0040, 420, neck_w(F), hard=False); i0 = len(F.buf); face(F, SKIN, LIPS, SHADE, above=-.136)
    sh = union(ellipsoid((0, .036, -.014), (.0930, .1010, .1160)), ellipsoid((0, .040, .030), (.076, .070, .080)), k=.03); rim_ = lambda p: np.interp(p[..., 2], [-.11, -.06, 0, .06, .11], [-.052, -.056, -.022, .024, .0335])-p[..., 1]
    slots = [ellipsoid((s*x, y_, z), (.0062, .05, l)) for x, y_, z, l in ((.024, .125, .020, .030), (.024, .125, -.052, .026), (.056, .105, -.012, .034)) for s in (1, -1)]; vent = lambda p: np.min([f(p) for f in slots], 0)
    half_ = [(0, .0330), (.030, .0325), (.058, .0285), (.0790, .0160), (.0830, -.0030), (.0720, -.0190), (.0480, -.0260), (.0260, -.0215), (.0130, -.0110), (0, -.0080)]; sd = poly(spline(half_+[(-x, y) for x, y in half_[-2:0:-1]], 4)); out = lambda p, k: np.maximum(sd(p[..., :2])+k, .012-p[..., 2])
    hid = [both(sh, lambda p: rim_(p)+.004, .002), lambda p: np.maximum(BODY(p*HS+HO)-.0050, neck(p)+.005), lambda p: np.maximum(sh(p), out(p, .006))]; F.buf = [(v, t[cull((v-HO), t, hid, .0025)], nn, m, w_, ao, nm) if nm == 'face' else (v, t, nn, m, w_, ao, nm) for v, t, nn, m, w_, ao, nm in F.buf]      # no skin under helmet, goggles and neck tube
    F.buf = [lighter(F, q) if q[6] == 'face' and len(q[1]) > 700 else q for q in F.buf]
    F.add('shell', lambda p: both(both(sh, rim_, .003), lambda q: -np.maximum(vent(q), -(sh(q)+.007)), .002)(p-HO), PAD, (HO-V(.12, .08, .15), HO+V(.12, .16, .13)), .0032, 640, 'head'); F.add('liner', lambda p: both(grow(sh, -.0055), lambda q: .055-q[..., 1], .002)(p-HO), WEB, (HO-V(.12, 0, .14), HO+V(.12, .15, .13)), .0060, 80, 'head', hard=False)
    z_ = np.linspace(-.100, .088, 9); hc.lay(F, [(np.stack([0*z_, .1370*np.sqrt(np.maximum(1-((z_+.010)/.128)**2, 0)), z_], 1)+HO, np.tile(V(0, 1, 0), (9, 1)), np.full(9, .0110))], WHITE, 'head', h=.0014)
    # goggles: a soft frame that follows the helmet, a curved lens, a strap round the back
    for nm, m, g, k, dp, tr in (('frame', WEB, .0052, 0, .010, 260), ('visor', LENS, .0022, .0068, .008, 150)):
        F.add(nm, lambda p, g=g, k=k, dp=dp, nm=nm: both(both(grow(sh, g), lambda q: out(q, k) if nm == 'visor' else np.maximum(out(q, k), -out(q, .0078)), .0022 if nm == 'visor' else .0010), lambda q: -(sh(q)+dp), .001)(p-HO), m, (HO-V(.11, .04, .0), HO+V(.11, .05, .14)), .0026, tr, 'head', hard=nm == 'frame'); v, t, *r = F.buf[-1]; F.buf[-1] = (v, t[~(sh(v[t].mean(1)-HO) < -dp+.0025)], *r)
    a = np.radians(np.linspace(58, 302, 15)); D = np.stack([np.sin(a), 0*a, np.cos(a)], 1); O = V(0, .006, -.012)+V(0, 1, 0)*(.012*(1-np.cos(a-np.pi)))[:, None]*.5; P = O+D*.16
    for _ in range(60): P = P-D*np.maximum(sh(P), 1e-5)[:, None]*.8
    N = normals(sh, P, .002); F.ribbon(P+HO+N*.0012, N, np.full(15, .0200), .0022, WEB, 'head', taper=False, name='gogglestrap'); F.ribbon(P+HO+N*.0034, N, np.full(15, .0040), .0008, TEAL, 'head', taper=False, name='gogglestrap')
    lp = HO+V(.030, .066, .1000); F.put(*sf.turned(lp, (.18, .30, 1), [(.015, .010), (.019, .008), (.020, -.010)], 14), WEB, 'head', name='lamp'); F.put(*sf.turned(lp, (.18, .30, 1), [(.0130, .0114), (.0134, .009)], 12), LINE, 'head', name='lamp')
    for s in (1, -1):
        F.put(*sf.turned(HO+V(s*.086, -.014, -.014), (s, 0, 0), [(.008, .010), (.015, .009), (.018, .003), (.018, -.008)], 10), WEB, 'head', name='pad'); L_ = np.array(spline([V(s*.080, -.024, -.006), V(s*.070, -.070, .018), V(s*.040, -.112, .050), V(s*.004, -.126, .066)], 2, False)); L_ = snap(hf.SKINF, L_, 6, .010); N = normals(hf.SKINF, L_, .001); F.ribbon(L_+HO+N*.0016, N, np.full(len(L_), .0095), .0022, WEB, 'head', taper=False, name='chin')
    F.buf[i0:] = [(HO+(v-HO)*HS, *r) for v, *r in F.buf[i0:]]; say('head')

LOOKS = dict(moves={'spool': dict(axis=np.round(unit(V(.80, .60, .05)), 4).tolist())}, skip=('sling', 'wedge', 'stitch', 'socket', 'chin', 'spoke', 'gear', 'lamp', 'lace', 'knuckles', 'gogglestrap'), finishes=[('Tide', {}),
    ('Basalt', {'softshell': (.034, .036, .044), 'trousers': (.052, .044, .036), 'grip pads': (.080, .074, .064), 'worn white': (.34, .20, .07), 'wrap': (.105, .122, .146), 'yoke cloth': (.082, .094, .114)}),
    ('Alpenglow', {'softshell': (.088, .040, .060), 'trousers': (.030, .028, .040), 'grip pads': (.070, .062, .082), 'wrap': (.160, .185, .270), 'lens glass': (.060, .024, .040), 'yoke cloth': (.225, .250, .370)})])
if __name__ == '__main__':
    F = build(); sf.unseen(F, ('kit', 'glove', 'boot', 'face', 'buff', 'coil', 'line', 'visor', 'frame', 'seamline')); sf.save(F, far=2350, **LOOKS)
    if os.environ.get('POSES'): sf.poses(F, os.environ['POSES'], ('hookL', 'hookR'))
