"""One plain person for the crowds, under 3,000 triangles, in clothes the game can recolour (palette entries with a `tint` name).
   python civilian.py      -> assets/cast/civilian.bin"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
from human import _boot_w
from rig import Figure, mat, skeleton
SKIN, HAIR, TOP, BOTTOM, SHOES, ACCENT, WHITE, IRIS = range(8)
PAL = [mat('skin', (.40, .215, .135), .55, tint='skin'), mat('hair', (.030, .018, .012), .6, tint='hair'), mat('top', (.125, .165, .205), .9, tint='top'), mat('bottom', (.060, .058, .066), .92, tint='bottom'), mat('shoes', (.075, .055, .045), .6, tint='shoes'), mat('accent', (.42, .30, .12), .9, tint='accent'), mat('eye white', (.66, .63, .59), .2), mat('iris', (.030, .018, .010), .12)]

def civilian():
    J = skeleton((0, .950, -.005), (0, 1.065, -.014), (0, 1.205, -.022), (0, 1.468, -.030), (0, 1.552, -.010), (.160, 1.395, -.024), (.318, 1.182, -.030), (.446, 1.000, .018), (.086, .900, 0), (.096, .495, .010), (.104, .090, -.014), (.112, .030, .104)); sh, el, wr = J['armL'], J['foreL'], J['handL']
    F = Figure('civilian', J, PAL, helpers=False, arm_div=[(1.50, .118), (1.44, .134), (1.38, .144), (1.31, .152), (1.22, .195), (1.04, .265), (.8, .32), (0, .4)], groin=(.835, .150, .115)); bw = F.body_w
    c = dict(FACE, jaw=.95, chin=.92, nosew=1.04, neck=.90, brow=.9); O = V(0, 1.606, .006); H = lambda v: np.asarray(v)*.98+O; I = lambda p: (p-O)/.98; f = head(c); W = lambda g: (lambda p: g(I(p))*.98)
    edge = hair_edge([(-.12, -.105), (-.070, -.105), (-.045, -.085), (-.030, -.050), (-.015, -.030), (.004, -.022), (.016, .004), (.030, .026), (.046, .043), (.058, .057), (.075, .064), (.12, .068)]); hair, scalp = hair_cap(edge, .013, .022, .0035)
    F.add('head', W(f), SKIN, (O-V(.10, .185, .13), O+V(.10, .13, .14)), .0024, 0, lambda v: bw(v)*0+F._row(1, {'head': 1})*S(v[:, 1], 1.485, 1.545)[:, None]+F._row(1, {'neck': 1})*(1-S(v[:, 1], 1.485, 1.545))[:, None], hard=False, regions=face_regions(I, c, [90, 240, 280, 50]), hide=[W(both(scalp, lambda p: edge(p)+.008, .001))], depth=.003)
    eyes(F, H, c, (WHITE, IRIS, IRIS), seg=(9, 7, 5)); F.add('brow', W(browpiece(f, c, .8)), HAIR, (O+V(-.056, .004, .02), O+V(.056, .036, .115)), .0015, 44, 'head', hide=[W(f)], depth=.0004); F.add('hair', W(hair), HAIR, (O-V(.10, .12, .14), O+V(.10, .15, .12)), .0036, 280, 'head', hide=[W(f)], depth=.001)
    T = union(ellipsoid((0, 1.245, -.018), (.134, .165, .098)), ellipsoid((0, 1.070, -.012), (.120, .13, .092)), ellipsoid((0, .945, -.012), (.142, .11, .108)), cone((-.105, 1.385, -.028), (.105, 1.385, -.028), .050), pair(cone((.02, 1.470, -.034), (.138, 1.408, -.030), .034, .030)), pair(ellipsoid((.058, 1.310, .046), (.066, .056, .036))), k=.06); TF_ = Frame((0, .9, -.018), (0, 1.5, -.018), (0, 0, 1), .14); G, Lu, Lv = along(sh, el, wr)
    def fall(p): y = p[..., 1]; t = np.clip((1.08-y)/.34, 0, 1); rx, rz = .134+.040*t, .098+.036*t; return (length(np.stack([p[..., 0]/rx, (p[..., 2]+.013)/rz], -1))-1)*rz*.95
    skirt = both(fall, lambda p: np.maximum(p[..., 1]-1.10, .60-p[..., 1]), .05)
    def coat(p): w = np.arctan2(p[..., 0], p[..., 2]); y = p[..., 1]; return union(T, skirt, k=.05)(p)-.0165-.0062*S(-y, -1.02, -.80)*np.sin(w*7+.5)-.0040*np.exp(-((y-1.06)/.06)**2)*ridge(w*5+y*25)
    def arm(p): s, w = G(p); return union(cone(sh, el, .0600, .0510), cone(el, wr, .0510, .0430), ellipsoid(sh+V(.003, 0, 0), (.062, .064, .063)), k=.022)(p)-bunch(s, w, Lu, .10, .0110, 46)-bunch(s, w, Lu+Lv-.05, .05, .0055, 80, 0, .4)
    armp = pair(both(arm, lambda p: (p-wr)@((wr-el)/Lv)+.004, .006)); whole = cut(union(coat, armp, k=.028), cone((0, 1.42, -.030), (0, 1.62, -.012), .062), .006); whole = both(whole, lambda p: .745-p[..., 1], .008); whole = cut(whole, both(grow(union(T, skirt, k=.05), -.004), lambda p: p[..., 1]-.800, .003), .003)
    whole = emboss(whole, TF_, [(.012, .60), (.012, .60), (.030, .50), (.016, .40), (.012, -.18), (.012, -.18), (.30, -.18), (.30, .60), (.30, .60)], .0055, .0018); whole = emboss(whole, TF_, [(.055, .13), (.055, .13), (.150, .165), (.150, .165), (.158, .140), (.158, .140), (.063, .105), (.063, .105)], .0045, .0016); whole = emboss(whole, TF_, [(-.158, .140), (-.158, .140), (-.150, .165), (-.150, .165), (-.055, .13), (-.055, .13), (-.063, .105), (-.063, .105)], .0045, .0016); F.add('coat', whole, TOP, ((-.52, .71, -.21), (.52, 1.52, .20)), .0056, 840, skirt_simple(F, bw))
    F.put(*collar_ring((0, 1.428, -.030), (0, 1.505, -.012), .0800, .0820, 14, 1, .0100, .018, .012, rise=.012), ACCENT, bw, name='scarf')
    leg = J['legL'], J['shinL'], J['footL']; LF = Frame(leg[0], leg[2], (0, 0, 1), .07); LT = np.linalg.norm(leg[2]-leg[0])
    G2, Lu2, Ls2 = along(*leg)
    def tr(p): s, w = G2(p); return union(cone(leg[0]+V(.004, 0, 0), leg[1], .080, .060), cone(leg[1], leg[2], .060, .054), ellipsoid(mix(leg[0], leg[1], .42)+V(.006, 0, .014), (.064, .16, .063)), k=.035)(p)-bunch(s, w, Lu2+.01, .085, .0080, 50, np.pi)-bunch(s, w, Lu2+Ls2-.05, .05, .0070, 66, 0, .6)
    hs = np.array([.05, .20, .32, .375, .425, .48, .60, LT-.085, LT-.045, LT-.012]); a = np.arange(9)*2*np.pi/9; F.put(*lay(tr, LF, np.tile(a*.07, (len(hs), 1)), hs[:, None]+0*a[None], closed=True, lip=.012, edges=(0, 1, 0, 0)), BOTTOM, bw, mirror=True, name='trousers')
    shoe, P = boot(J, cone(leg[1], leg[2], .05, .035), w=.96, shaft=.115); solid = lambda p: np.maximum(shoe(p), .003-p[..., 1]); lo, hi = P.min(0), P.max(0); F.add('shoe', solid, SHOES, ((lo[0]-.02, -.003, lo[1]-.02), (hi[0]+.02, .15, hi[1]+.015)), .0042, 120, lambda v: _boot_w(F, J, v), mirror=True, hide=[tr], depth=.004)
    hf = hand(None, .96, curl=1.3); put_hand(F, J, hf, SKIN, 130, step=.0032)
    F.meta = dict(recolour=['skin', 'hair', 'top', 'bottom', 'shoes', 'accent']); F.export(int(os.environ.get('RAYS', 40)))
def skirt_simple(F, base):
    """Lower edge of the coat: shared between the hips and the leg on that side."""
    def g(v): W = base(v); a = S(-v[:, 1], -.94, -.74)*.66; r = S(v[:, 0], -.07, .07); K = np.zeros_like(W); K[:, F.B['legL']] = a*r; K[:, F.B['legR']] = a*(1-r); K[:, F.B['hips']] = 1-a; m = (S(-v[:, 1], -.98, -.92)*(np.abs(v[:, 0]) < .27))[:, None]; return W*(1-m)+K*m
    return g
if __name__ == '__main__': civilian()
