"""WIP, not in the game: the kit all night suits of Reid are put together from. One body, and parts that can be changed: head, sign, chest, belt, shoulders, gauntlets, boots, back (cape or wings).

  CAST_OUT=<folder> python hero_kit.py base          the body, the parts of the first dark suit cut apart (blackline_*), and kit.json with the edges where parts meet

How to build a part of your own:
  import hero_kit as kit; from hero_kit import *
  F = kit.part('shoulders', 'shoulders_b')           # kind (for the budget) and name of the file; props=[(bone, parent, (x, y, z))] adds bones of its own, at most 12 for a whole suit
  plank(F, ...); plate(F, ...); hard(F, ...)         # flat blade, plate on the body, block: hero_night.py explains them. Metres, +x his left, +y up, +z front, rest pose
  kit.save(F)                                        # shoulders_b.bin, _far.bin, .json; prints triangles against the budget
"""
import hero_night as hn, suit_flesh as sf
from hero_night import *
# one palette for every part, always these 16 places: a suit is a table of colours. 0 to 5, 9 are those of hero_night
SUIT, KNIT, PLATE, EDGE, UNDER, GLOW, CLOTH, METAL, ACCENT, SOLE, LINING, EYE, SIGN, BURN, SKIN, LIPS = range(16)
g_ = lambda *a, **k: {**mat(*a, **k), 'kind': 'gloss'}
PAL16 = [*hn.PAL[:6], dict(mat('cape cloth', (.0125, .0125, .0140), .86), kind='cloth'), g_('bright metal', (.30, .29, .27), .34, .85), g_('second colour', (.150, .016, .018), .55), hn.PAL[9], dict(mat('cape lining', (.030, .010, .012), .80), kind='cloth'), mat('eye light', (1, .60, .22), .3, 0, (9., 3.4, .55)), mat('sign light', (1, .52, .14), .3, 0, (6., 2.1, .28)), mat('thruster light', (.30, .11, .02), .3, 0, (2.1, .68, .07)), mat('skin', (.60, .372, .268), .5), mat('lips', (.500, .255, .195), .45)]
KIND = dict(body=(6500, 900), head=(2500, 350), sign=(200, 40), chest=(2100, 330), belt=(600, 80), shoulders=(1400, 200), gauntlets=(1200, 180), boots=(2200, 290), back=(1640, 200))      # triangles near and far: together 18,000 and 2,500
WHERE = dict(shin='boots', shin2='boots', calf='boots', calf2='boots', cuff='gauntlets', collar='collar', collarstep='collar', wing='back', pivot='back', mount='back', scar='scar', rivet='scar', patch='scar', **{k: 'boots' for k in ('boot', 'sole', 'midsole', 'lug', 'instep', 'heel', 'bootside', 'ankle')}, **{k: 'gauntlets' for k in ('gaunt', 'gaunt2', 'gauntin')}, **{k: 'shoulders' for k in ('sh2', 'sh3', 'sh4')}, **{k: 'head' for k in ('skull', 'brow', 'gap', 'face', 'facestep', 'side', 'side2', 'slot', 'slit', 'crest')}, **{k: 'chest' for k in ('keel', 'pec', 'pec2', 'flank', 'flank2', 'back', 'lat', 'waist0', 'waist1')})
def part(kind, name, props=()): F = sf.figure(name, PAL16, list(props)); dress(FORMP); F.kind = kind; return F
def save(F, moves=None):
    near, far = KIND.get(F.kind, (700, 100)); sf.unseen(F, ('under', 'glove', 'boot', 'light', 'slit', 'slot', 'sign', 'wing', 'cape', 'skin', 'cowl', 'recess')); share(F); sf.save(F, far=far, finishes=[('Kit', {})], moves=moves or {}); n = sum(len(q[1]) for q in F.buf); print(f'{F.id}: {n} triangles of {near}'+('' if n <= near else '   TOO MANY'), flush=True)
def kind_of(q):
    n = q[6]
    if n == 'light': c = q[0].mean(0); return 'boots' if c[1] < .50 else 'gauntlets' if abs(c[0]) > .36 and c[1] < 1.28 else 'body' if c[1] < .96 else 'chest'
    return WHERE.get(n) or ('shoulders' if n.startswith('shoulder') else 'chest' if n.startswith(('rib', 'spine')) else 'body')

def tree(bufs):
    from mathutils.bvhtree import BVHTree
    b = np.cumsum([0]+[len(q[0]) for q in bufs]); return BVHTree.FromPolygons(np.concatenate([q[0] for q in bufs]).tolist(), np.concatenate([q[1]+k for q, k in zip(bufs, b)]).tolist())
def outer(T_, C, D, far):                                      # the outermost point of the body on the ray from C along D, seen from `far` metres away; and the direction the surface looks there
    from mathutils import Vector
    out = []
    for c, d in zip(np.broadcast_to(C, np.shape(D)), D): d = unit(d); h = T_.ray_cast(Vector(c+d*far), Vector(-d), far); out.append(None if h[0] is None else [*np.round(h[0], 4).tolist(), *np.round(V(*h[1])*(np.sign(V(*h[1])@d) or 1), 3).tolist()])
    return out
def edges(T_):
    a = np.radians(np.arange(0, 360, 15)); round_ = np.stack([np.sin(a), 0*a, np.cos(a)], 1); r = {}; fl, sl_ = float(FR['FA'].L), float(FR['SN'].L)
    ring = lambda y, z, far: outer(T_, V(0, y, z), round_, far); limb_ = lambda b, s: outer(T_, FR[b].a+FR[b].z*s, FR[b].dir(-a), .13)
    r['head'] = dict(bone=['head', 'neck'], ring=ring(1.600, -.034, .13), text='The neck of the under-suit ends at y 1.640. A head closes round it down to y 1.600 and stays inside radius 0.112 round (0, y, -0.022) below y 1.70, so that every collar clears it. Weight: head above y 1.665, neck below 1.60.')
    r['collar'] = dict(bone=['chest'], radius_from=.1165, centre=[0, -.022], y=[1.538, 1.716], text='A collar (cape, wings or shoulders) stays outside radius 0.1165 round (0, y, -0.022), from y 1.538 up; at the sides not above 1.68, or the head cannot turn; open in front, 25 degrees to each side.')
    t = np.radians(np.arange(-80, 81, 16)); r['shoulders'] = dict(bone=['chest', 'shoulderL', 'armL'], inner=outer(T_, V(.098, 1.44, -.022), np.stack([0*t, np.cos(t), np.sin(t)], 1), .20), outer=limb_('UA', .235), text='From the line at x 0.098 (under the collar) to 0.235 m down the upper arm. Left side given, the right side is x mirrored. Between x 0.115 and 0.190 the weight goes over from chest to shoulderL; what lies on the arm alone: armL. Keep the armpit free, 6 cm in front and behind.')
    r['gauntlets'] = dict(bone=['foreL'], elbow=limb_('FA', .030), wrist=limb_('FA', fl-.018), length=round(fl, 4), text='From 0.030 m below the elbow to the wrist. The glove with its finger plates belongs to the body. Nothing past the elbow line on the inside of the arm. Fins stand off to the outside and back.')
    r['boots'] = dict(bone=['shinL', 'footL', 'toeL'], knee=limb_('SN', .046), ankle=limb_('SN', sl_-.06), length=round(sl_, 4), text='Everything from 0.046 m below the middle of the knee downward: shin, calf, boot, sole. The under-suit ends inside at y 0.115. Lowest point of the sole y 0.')
    r['belt'] = dict(bone=['hips'], top=ring(1.062, -.012, .30), bottom=ring(1.010, -.012, .30), text='A ring between y 1.010 and 1.062 over the hip plates.')
    q = np.radians(np.arange(110, 251, 14)); D = np.stack([np.sin(q), 0*q, np.cos(q)], 1); r['back'] = dict(bone=['chest'], top=outer(T_, V(0, 1.505, -.030), D, .30), low=outer(T_, V(0, 1.330, -.030), D, .30), clasp_left=outer(T_, V(.105, 1.500, -.02), np.array([[0, .35, 1.]]), .2)[0], text='A cape hangs from the line `top` and from a clasp on each side of the chest (clasp_left, mirrored for the right). Wings: roots between x 0.054 and 0.098, y 1.40 to 1.524, z -0.150 to -0.206, as on the first suit (blades.json). Leave the spine free, 3 cm to each side. Weight: chest at the root; bones of its own from there.')
    xs, ys = np.linspace(-.11, .11, 9), np.linspace(1.34, 1.50, 7); r['sign'] = dict(bone=['chest'], grid=[[outer(T_, V(x, y, -.02), np.array([[0, 0, 1.]]), .3)[0] for x in xs] for y in ys], text='Rows from y 1.34 to 1.50, columns from x -0.11 to 0.11. The sign stands 2 to 4 mm off, in colour 12 (sign light).')
    return r
OFF = ('ham2', 'hip2', 'seat', 'light', 'thigh2', 'uparm', 'tricep')                        # not on the body of the kit
def base():
    hn.HIPTOP = 1.005; hn.TRIMBY = lambda q: kind_of(q) == 'body' and q[6] not in OFF; F = hn.build(False, True); parts = {}; size = {}; roots = [(b, 'chest', F.J[b]) for b in F.bones[48:]]
    for q in F.buf: parts.setdefault(kind_of(q), []).append(q)
    parts.pop('scar', None); E_ = edges(tree([q for k in ('body', 'chest') for q in parts[k]]))
    for k, L in parts.items():
        G = part(k, 'body' if k == 'body' else f'blackline_{k}', roots if k == 'back' else ()); L = [q for q in L if k != 'body' or q[6] not in OFF]; G.buf = [(v, t, n, np.where(np.asarray(m) == hn.CORE, EYE, m), w[:, :len(G.bones)], ao, nm) for v, t, n, m, w, ao, nm in L]; G.extra = F.extra if k in ('body', 'boots') else []
        if k == 'body': import hero_heads; hero_heads.throat(G)      # under an open cowl the cloth ends below the jaw; every head closes the neck down to y 1.600
        if k == 'body': bones_ = (G.bones, [G.B[p] if p else -1 for p in G.parent], [np.round(G.J[b], 4).tolist() for b in G.bones])
        save(G, hn.moves() if k == 'back' else None); size[k] = sum(len(q[1]) for q in G.buf)
    json.dump(dict(what='The kit of the night suits: what every maker of a part needs. Metres, rest pose, +x his left, +y up, +z front. A ring is a list of [x, y, z, nx, ny, nz] on the outside of body and chest plates of the first suit, every 15 degrees; null where the ray meets nothing.', budget={k: dict(near=a, far=b) for k, (a, b) in KIND.items()}, first_suit=size, whole=dict(near=18000, far=2500, bytes=700000, own_bones=12), palette=[p['name'] for p in PAL16], bones=bones_[0], parents=bones_[1], joints=bones_[2], edges=E_), open(f'{OUT}/kit.json', 'w')); say('kit.json')
if __name__ == '__main__' and sys.argv[1:2] == ['base']: base()
