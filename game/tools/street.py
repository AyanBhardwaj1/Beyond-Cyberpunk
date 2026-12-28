"""People of the ward on the real body: new parts for the crowd kit (kit.json / kit.bin), under the old names, for the old 20 bones and joints. Clothes are cut and hung on the man of flesh.py with the wardrobe of
the crews (crews_wear.py, only read here), then carried over to the average adult of the kit.
   python street.py hang [part ...]     cloth, slow; each part is kept in STREET_CACHE/<part>.npz
   python street.py pack                heads, hands and everything hung so far -> STREET_OUT/kit.bin + kit.json; parts that are missing are taken from the old kit"""
import sys, os, json, time
if os.environ.get('STREET_DEV'): sys.path.insert(0, os.environ['STREET_DEV'])      # newer faces and shapes, before they are installed
from crews_body import *
import crews_wear as w
from crews_wear import soft, tube_y, skirt_for, wrist
CDIR = os.environ.get('STREET_CACHE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'street')
SLOTS = 'skin hair top trim bottom shoes accent eyewhite iris lips metal umbrella strip leather hat bag'.split()
PAL = [mat(n, (.3, .3, .3), .8) for n in SLOTS]; PART = {}
def part(slot, tris, far, **meta):
    def deco(f): PART[f.__name__] = dict(slot=slot, tris=tris, far=far, make=f, meta=meta); return f
    return deco
def who(under=True, iron=9):                                   # under: room for the widest trousers below a top, for any top goes with any trousers. iron: smaller creases pressed out, only the big folds stay
    C = Crew('street', PAL); cut = C.cloth; C.cloth = lambda *a, **q: cut(*a, **{'relax': iron, **q})
    if under: C.layers.append(lambda p: np.where((p[..., 1] < .99) & (np.abs(p[..., 0]) < .34), FORM(p)-.026, 9.))
    return C
def tape(C, on, P, D, width, k, lift=.003, name='tape', even=3):
    """A straight band: every point of it is thrown at the clothes from P along D, so that it does not wander with the creases."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    L = [q for q in C.buf if any(q[6].startswith(o) for o in on)]; b = np.cumsum([0]+[len(q[0]) for q in L]); Q, N, T, W = np.concatenate([q[0] for q in L]), np.concatenate([q[2] for q in L]), np.concatenate([q[1]+o for q, o in zip(L, b)]), np.concatenate([q[4] for q in L]); tree = BVHTree.FromPolygons(Q.tolist(), T.tolist()); X, M, G = [], [], []
    for p, d in zip(np.asarray(P, float), np.broadcast_to(np.asarray(D, float), np.shape(P))):
        d = unit(d); at, _, i, _ = tree.ray_cast(Vector(p), Vector(d))
        if at is not None: a = N[T[i]].sum(0); X.append(np.array(at)); M.append(unit(a if a@d < 0 else -a)-d*.6); G.append(W[T[i]].mean(0))
    X, M, G = np.array(X), np.array(M), np.array(G)
    for _ in range(even): Y = X.copy(); Y[1:-1] = X[1:-1]*.5+(X[:-2]+X[2:])*.25; X = np.where(((Y-X)*M).sum(1)[:, None] > 0, Y, X+(Y-X)*.5); M[1:-1] = M[1:-1]*.5+(M[:-2]+M[2:])*.25; G[1:-1] = G[1:-1]*.5+(G[:-2]+G[2:])*.25
    M = unit(M); R_ = unit(np.cross(M, unit(np.gradient(X, axis=0))))*width/2; m = len(X); v = np.stack([X-R_-M*lift, X-R_*.94+M*lift, X+R_*.94+M*lift, X+R_-M*lift], 1).reshape(-1, 3); i = (np.arange(m-1)[:, None]*4+np.arange(3)[None]).reshape(-1); t = np.concatenate([np.stack([i, i+1, i+5], 1), np.stack([i, i+5, i+4], 1)]); n = np.repeat(M, 4, 0).reshape(m, 4, 3); n[:, 0] = unit(M*.4-R_/width*2); n[:, 3] = unit(M*.4+R_/width*2); n = n.reshape(-1, 3); G = np.repeat(G, 4, 0); C.put(name, v, orient(v, t, n), n, k, lambda _: G, ao=False)
def down(C, on, x, y0, y1, width, k, n=9, **q): tape(C, on, np.stack([np.full(n, x), np.linspace(y0, y1, n), np.full(n, .6)], 1), V(0, 0, -1), width, k, **q)      # upright on the chest
def round_(C, on, y, width, k, a0=-np.pi, a1=np.pi, n=30, **q): a = np.linspace(a0, a1, n); d = np.stack([np.sin(a), 0*a, np.cos(a)], 1); tape(C, on, d*V(.30, 1, .6)+V(0, y, -.012), -d*V(.30, 1, .6), width, k, **q)      # round the trunk, below the arms
def bare(C, keep, k='skin', g=.0):                             # a piece of the body itself where keep(p) < 0
    v, t, n = fs.skin('mid'); q = t[(keep(v) < 0)[t].all(1)]; i = np.unique(q); m = np.full(len(v), -1); m[i] = np.arange(len(i)); W = fs.skin_weights('mid')[i]; C.put('bare', v[i]+n[i]*g, m[q], n[i], k, lambda _: W)
side = lambda p: np.abs(p[..., 0]) > .30
def legs(top=.215): C = who(False, 5); C.boot = w.boot_form(top, 1.); C.boot_key = f'{top}'; return C      # trousers fall over the shoes, whichever they are
# ---------------------------------------------------------------- tops
@part('top', 2600, 170, long=True)
def top_raincoat(): C = who(); w.coat(C, 'top', hem=.60, open_=0, wide=.034, sleeve=.028, flare=.92, tris=3600); w.hood_down(C, 'top', fat=1.); down(C, ['coat'], .012, .625, 1.50, .036, 'top', 10, lift=.004, name='flap'); [w.box_at(C, 'button', 'trim', (.012, y, .4), (0, 0, 1), (.010, .010, .004), on=('flap', 'coat')) for y in (.78, .95, 1.12, 1.29, 1.45)]; [w.box_at(C, 'pocket', 'top', (s*.115, .99, .2), (s*.35, 0, 1), (.052, .016, .006), on=('coat',)) for s in (1, -1)]; return C
@part('top', 2700, 180, work=True)
def top_work():
    C = who(); w.jacket(C, 'top', wide=.028, sleeve=.024, hem=.90, neck=1.57); w.collar(C, 'top', .055); down(C, ['jacket'], 0, .915, 1.53, .014, 'metal', 8, lift=.002, name='zip')
    for s in (1, -1): w.box_at(C, 'pocket', 'top', (s*.085, 1.375, .2), (s*.25, 0, 1), (.040, .044, .006)); w.box_at(C, 'pocket2', 'top', (s*.105, 1.06, .2), (s*.35, 0, 1), (.050, .052, .007))
    round_(C, ['jacket'], 1.22, .040, 'strip', name='strip'); return C
@part('top', 2400, 160)
def top_sweater(): C = who(); w.jacket(C, 'top', wide=.019, sleeve=.020, hem=.92, neck=1.572, long=1.10, arms=1.16); w.collar(C, 'trim', .030); return C
@part('top', 2700, 170)
def top_hoodie(): C = who(); w.jacket(C, 'top', wide=.024, sleeve=.022, hem=.91, long=1.10, arms=1.15); w.hood_down(C, 'top'); down(C, ['jacket'], 0, .925, 1.51, .012, 'metal', 8, lift=.002, name='zip'); [w.box_at(C, 'pocket', 'top', (s*.095, 1.02, .2), (s*.3, 0, 1), (.050, .045, .006)) for s in (1, -1)]; return C
@part('top', 3000, 190, work=True)
def top_apron():
    C = who(); w.jacket(C, 'top', wide=.016, sleeve=.017, short=.150, hem=.94, vee=.03, arms=1.10); bare(C, lambda p: np.where(side(p), np.maximum(wrist(p, .035), -wrist(p, .185)), 1.)); w.apron(C, 'accent', low=.56)
    for s in (1, -1): down(C, ['apron', 'jacket'], s*.085, 1.37, 1.53, .022, 'accent', 6, name='band')
    round_(C, ['jacket', 'apron'], 1.045, .024, 'accent', name='tie'); return C
@part('top', 3300, 190, long=True)
def top_long(): C = who(); w.jacket(C, 'trim', wide=.012, sleeve=.008, hem=.95, long=1.04, arms=1.02, neck=1.595, tris=1500); w.coat(C, 'top', hem=.47, open_=.030, wide=.028, sleeve=.024, vee=.10, flare=.90, tris=3600); w.collar(C, 'top', .060); return C
@part('top', 2300, 160, long=True)
def top_tunic(): C = who(); w.jacket(C, 'top', wide=.018, sleeve=.024, hem=.76, neck=1.565, vee=.05, long=1.03, arms=1.05, band=False, skirt=[(1.10, .160, .122, 0), (1.00, .182, .140, 0), (.76, .205, .170, 0)], name='coat', tris=3000); return C
@part('top', 2900, 180)
def top_crop():
    C = who(); w.jacket(C, 'accent', wide=.010, sleeve=.006, hem=.955, long=1.05, arms=1.0, neck=1.54, vee=.07, tris=1500, key='blouse'); w.jacket(C, 'top', wide=.022, sleeve=.018, hem=1.045, long=1.02, arms=1.10, neck=1.57, open_=.050, vee=.05, name='jacket2', tris=2800); w.collar(C, 'top', .045); return C
# ---------------------------------------------------------------- legs
@part('bottom', 1300, 110)
def bottom_trousers(): C = legs(); w.trousers(C, 'bottom', wide=.014, calf=.024, long=1.05, cuff=.070); return C
@part('bottom', 1300, 110)
def bottom_loose(): C = legs(); w.trousers(C, 'bottom', wide=.026, calf=.042, long=1.06, cuff=.065); return C
@part('bottom', 1200, 110)
def bottom_slim(): C = legs(.100); w.trousers(C, 'bottom', wide=.006, calf=.008, long=1.03, cuff=.085); return C
@part('bottom', 1700, 130)
def bottom_skirt():
    C = who(False); bare(C, lambda p: np.maximum(p[..., 1]-.62, .055-p[..., 1]), 'trim', .0015); rows = [(1.02, .150, .118, 0), (.90, .198, .148, 0), (.70, .222, .185, .004), (.50, .240, .205, .006)]
    C.cloth('skirt', lambda p: np.maximum(smin(soft(p)-.010, tube_y(p, rows), .03), -9.), 'bottom', ((-.34, .44, -.32), (.34, 1.06, .32)), lambda p: np.maximum(np.maximum(.50-p[..., 1], p[..., 1]-.995), np.abs(p[..., 0])-.32), tris=1500, hold=lambda v: step_(v[:, 1], .94, .985), room=lambda v: np.stack([np.full(len(v), 1.05), np.full(len(v), 1.0), np.full(len(v), 1.05)], 1), under=[FORM], seed=9, w=skirt_for(1.0, .50, .72), key=f'skirt{rows}'); return C
# ---------------------------------------------------------------- shoes
@part('shoes', 1000, 90)
def shoes_boots(): C = who(False); w.boots(C, 'shoes', 'trim', .215, tris=420); return C
@part('shoes', 800, 80)
def shoes_low(): C = who(False); w.boots(C, 'shoes', 'trim', .100, tris=330, wide=.93); return C

def hang(names):
    for n in names:
        t0 = time.time(); C = PART[n]['make'](); b = [q for q in C.buf if len(q[1])]; o = np.cumsum([0]+[len(q[0]) for q in b])
        np.savez(f'{CDIR}/{n}.npz', v=np.concatenate([q[0] for q in b]), t=np.concatenate([q[1]+i for q, i in zip(b, o)]), n=np.concatenate([q[2] for q in b]), k=np.concatenate([np.full(len(q[0]), q[3]) for q in b]), w=np.concatenate([q[4] for q in b]), piece=np.concatenate([np.full(len(q[0]), i) for i, q in enumerate(b)]), names=np.array([q[6] for q in b]), nofar=np.array([not q[7] for q in b])); print(n, sum(len(q[1]) for q in b), 'triangles', f'{time.time()-t0:.0f} s', flush=True)

# ================================================================ from the man to the average adult of the kit
import figure as fg, flesh_shape as fh, flesh_face as fc
KIT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/cast')
# joints land on those of the kit (kit.py, skeleton), checked in pack(); the build is that of somebody who does not train: narrower shoulders, softer waist
FOLK = dict(y=[0, .752, .846, .900, .9665, 1.065, 1.142, 1.205, 1.283, 1.343, 1.395, 1.468, 1.552, 1.606, 1.856], kx=[.88, .90, .885, .8776, .93, 1.04, 1.02, .955, .875, .835, .800, .74, .82, .92, .94], kz=[.92, .93, .95, .97, 1.02, 1.12, 1.10, 1.00, .92, .88, .86, .80, .84, .92, .94],
            dz=[0, 0, .002, .0039, .004, .006, .005, .006, .000, -.004, -.005, .002, .0018, -.005, -.005], arm=[.84, .76, .80, .86], fore=[.86, .80, .84, .90], leg=[.92, .88, .88, .92], shin=[.90, .86, .90, .95], al=.8866, al2=.7426, K=(.096, .495, .010), A=(.104, .090, -.014), hand=.90, foot=.92, head=.942, relief=.12, trap=.014)
KB = 'root hips spine chest neck head armL foreL handL armR foreR handR legL shinL footL toeL legR shinR footR toeR'.split(); _T = np.zeros((48, 20))
for i, b in enumerate(fs.BONES):                               # 48 bones -> 20: helpers half to each side, the rest to the limb they belong to
    s_ = b[-1] if b[-1] in 'LR' else ''; n = b[:-1] if s_ else b
    for t, x in {'hip': (('hips', .5), ('leg', .5)), 'knee': (('leg', .5), ('shin', .5)), 'shoulder': (('chest', .5), ('arm', .5)), 'elbow': (('arm', .5), ('fore', .5)), 'wrist': (('fore', .5), ('hand', .5)), 'armTwist': (('arm', 1),), 'bicep': (('arm', 1),), 'foreTwist': (('fore', 1),), 'legTwist': (('leg', 1),), 'clav': (('chest', 1),),
                 'fingers': (('hand', 1),), 'tips': (('hand', 1),), 'thumb': (('hand', 1),), 'thumbTip': (('hand', 1),)}.get(n, ((n, 1),)): _T[i, KB.index(t if t in KB else t+s_)] += x
SKIN, HAIR, TOP, TRIM, BOTTOM, SHOES, ACCENT, WHITE, IRIS, LIPS, METAL, UMBRELLA, STRIP, LEATHER, HAT, BAG = range(16)
def thin(v, t, n, W, m, target, care=None, marks=None):
    """Fewer triangles; normals, weights and marks from the fine mesh. care: 0..1 per point, 1 = keep the detail."""
    marks = np.zeros((len(v), 3)) if marks is None else marks; u, j = np.unique(t.reshape(-1), return_inverse=True); v, n, W, marks, t = v[u], n[u], W[u], marks[u], j.reshape(-1, 3); care = None if care is None else care[u]
    if len(t) <= target: return v, t, n, W, marks
    a, b = decim(v, t, target, care); a, b = fg.weld(a, b, 1e-5); d, i = cKDTree(v).query(a, k=min(5, len(v))); x = 1/np.maximum(d, 1e-4); nn = (n[i]*x[..., None]).sum(1); f = np.zeros_like(a); c = np.cross(a[b[:, 1]]-a[b[:, 0]], a[b[:, 2]]-a[b[:, 0]]); [np.add.at(f, b[:, q], c) for q in range(3)]; f = unit(f)
    same = (unit(n[i])*unit(n[i[:, 0]])[:, None]).sum(-1) > .2; nn = (n[i]*(x*same)[..., None]).sum(1); nn = np.where(length(nn)[:, None] > 1e-6, unit(nn), f); nn = np.where(((nn*f).sum(1) < -.2)[:, None], f, nn); x = x*same; x /= x.sum(1, keepdims=True); return a, b, nn, (W[i]*x[..., None]).sum(1), (marks[i]*x[..., None]).sum(1)
def decim(v, t, target, care=None):
    import bpy
    me = bpy.data.meshes.new('d'); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target/len(t)
    if care is not None:
        g = o.vertex_groups.new(name='w'); k = np.round((1-np.clip(care, 0, 1))*10).astype(int); [g.add(np.flatnonzero(k == x).tolist(), max(x/10, .02), 'REPLACE') for x in np.unique(k)]; m.vertex_group = 'w'; m.vertex_group_factor = 3.
    g = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); g.calc_loop_triangles(); a = np.empty(len(g.vertices)*3); g.vertices.foreach_get('co', a); b = np.empty(len(g.loop_triangles)*3, np.int32); g.loop_triangles.foreach_get('vertices', b); bpy.data.objects.remove(o); return a.reshape(-1, 3), b.reshape(-1, 3)
class Buf:
    """One level of one part: pieces (v, t, n, w20, material, marks) -> arrays for the file."""
    def __init__(s): s.q = []
    def add(s, v, t, n, W, m, marks=None): u, j = np.unique(t.reshape(-1), return_inverse=True); s.q.append((v[u], j.reshape(-1, 3), n[u], W[u], np.full(len(u), m) if np.ndim(m) == 0 else m[u], np.zeros((len(u), 3)) if marks is None else marks[u]))
    def out(s): o = np.cumsum([0]+[len(q[0]) for q in s.q]); return [np.concatenate([q[0] for q in s.q]), np.concatenate([q[2] for q in s.q]), np.concatenate([q[4] for q in s.q]), np.concatenate([q[3] for q in s.q]), np.concatenate([q[1]+b for q, b in zip(s.q, o)]), np.concatenate([q[5] for q in s.q])]
    tris = property(lambda s: sum(len(q[1]) for q in s.q))
LEVELS = ('near', 'mid', 'far')
# ---------------------------------------------------------------- heads: name in the kit -> face, skin, age; the old names keep their skin
HEADS = dict(head_mira=('mara', (.52, .30, .20), 'adult'), head_sam=('osei', (.105, .052, .032), 'adult'), head_ines=('nadia', (.40, .215, .135), 'middle'), head_oleg=('anton', (.58, .35, .25), 'middle'), head_noor=('ruth', (.30, .155, .092), 'old'), head_abe=('emil', (.17, .085, .052), 'old'), head_yun=('lin', (.56, .345, .225), 'adult'),
             head_ilir=('ilir', (.47, .27, .18), 'adult'), head_jonas=('jonas', (.60, .37, .27), 'adult'), head_ife=('ife', (.13, .066, .042), 'adult'), head_sami=('sami', (.33, .175, .105), 'adult'), head_wen=('wen', (.50, .31, .20), 'middle'))
BEARD = dict(oleg=.45, ilir=.5, sam=.25, sami=.35, wen=.15, abe=.4)
def head_(id, near=2500, mid=940, far=150):
    face, skin, age = HEADS[id]; s = fh.shape(FOLK, face); f = fc.FACES[face]; m, _, _ = fs.skin('near'); v, t, n = s.skin('near'); w = fs.skin_weights('near')@_T; h = (m-fs.HO)/fs.fl.HEAD_SIZE; keep = (m[:, 1] > 1.475+.25*np.maximum(np.abs(m[:, 0])-.07, 0)) & (np.abs(m[:, 0]) < .150); t = t[keep[t].all(1)]; mk = fs.skin_marks(m, BEARD.get(id[5:], 0.)).astype(float)
    if not f.get('soft'): th = np.abs(np.arctan2(h[:, 0], h[:, 2]+.012)); mk[:, 0] = np.maximum(mk[:, 0], fc.shade(m, 'crop')*200*(th > .85))
    g = lambda c, r: np.exp(-(((np.abs(h[:, 0])-c[0])/r[0])**2+((h[:, 1]-c[1])/r[1])**2+((h[:, 2]-c[2])/r[2])**2)); care = np.clip(np.maximum.reduce([1.1*g((.030, 0, .075), (.022, .016, .04)), 1.1*g((0, -.068, .085), (.032, .018, .04)), 1.0*g((0, -.032, .10), (.020, .020, .04)), .55*g((.074, -.004, -.015), (.016, .036, .03)), .35*(h[:, 2] > .02)*(h[:, 1] > -.13)]), 0, 1); L = fc.lips(m); out = {}
    for lv, k in (('near', near-330), ('mid', mid-150), ('far', far)):
        a, b, nn, W, M = thin(v, t, n, w, SKIN, k, care if lv != 'far' else care*.5, np.concatenate([mk, L[:, None]*255], 1)); lip = M[b][..., 3].mean(1) > 118; B_ = Buf(); B_.add(a, b[~lip], nn, W, SKIN, M[:, :3])
        if lip.any() and lv != 'far': B_.add(a, b[lip], nn, W, LIPS)
        elif lip.any(): B_.add(a, b[lip], nn, W, SKIN)
        hd = np.zeros(20); hd[KB.index('head')] = 1
        if lv != 'far':
            for a, b, nn, k_, _ in fc.parts(s):
                if lv == 'mid' and k_ in ('lash', 'pupil'): continue
                if lv == 'mid': a, b, nn, _, _ = thin(a, b, nn, np.tile(hd, (len(a), 1)), 0, dict(white=26, iris=14, brow=18)[k_])
                B_.add(a, b, nn, np.tile(hd, (len(a), 1)), dict(white=WHITE, iris=IRIS, pupil=IRIS, lash=IRIS, brow=HAIR)[k_])
        out[lv] = B_
    return out, dict(slot='head', skin=list(skin), age=age, sex='w' if f.get('soft') else 'm', real=True)
STYLE = dict(hair_short='crop', hair_swept='side', hair_thin='thin', hair_bob='bob', hair_bun='knot', hair_curls='curls', hair_back='back', hair_buzz='buzz')
def hair_(id, near=1150, mid=430, far=80):
    s = fh.shape(FOLK, 'plain'); v, t, n, _, _ = fc.hair(s, STYLE[id], 4); hd = np.zeros(20); hd[KB.index('head')] = 1; w = np.tile(hd, (len(v), 1)); out = {}
    for lv, k in (('near', near), ('mid', mid), ('far', far)): a, b, nn, W, _ = thin(v, t, n, w, HAIR, k); out[lv] = Buf(); out[lv].add(a, b, nn, W, HAIR)
    return out, dict(slot='hair', real=True)
# ---------------------------------------------------------------- hands: the man's, closed to a loose hand or round a rod
def hand_(id, near=258, mid=130, far=36):
    side = id[4]; grip = id.endswith('grip'); s = fh.shape(FOLK); lv0 = 'near'; m = fs.skin(lv0)[0]; v, t, n = s.skin(lv0); w = fs.skin_weights(lv0); D = fs.drive(np.tile(np.eye(4), (20, 1, 1)), .80 if grip else .16, s.helpers, s.J); P = np.einsum('ij,jkl,il->ik', w, D[:, :3, :3], v)+np.einsum('ij,jk->ik', w, D[:, :3, 3]); N = unit(np.einsum('ij,jkl,il->ik', w, D[:, :3, :3], n)); sg = 1 if side == 'L' else -1
    keep = (m[:, 0]*sg > .3) & (w_wrist(m) > -.050); t = t[keep[t].all(1)]; W = w@_T; out = {}; mk = fs.skin_marks(m).astype(float)
    for lv, k in (('near', near), ('mid', mid), ('far', far)): a, b, nn, W2, M = thin(P, t, N, W, SKIN, k, None, mk); out[lv] = Buf(); out[lv].add(a, b, nn, W2, SKIN, M)
    return out, dict(slot='hand'+side, real=True)
def w_wrist(p): return (np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)-fs.W)@unit(fs.W-fs.E)      # > 0 on the hand
def cloth_(id):
    P = PART[id]; z = np.load(f'{CDIR}/{id}.npz', allow_pickle=True); s = fh.shape(FOLK); v, t, n, w, k, piece = z['v'], z['t'], z['n'], z['w'][:, :48], z['k'].astype(int), z['piece']; w = w/np.maximum(w.sum(1, keepdims=True), 1e-9); q, N = s.to(v, n, w); W = w@_T; tp = piece[t[:, 0]]; area = np.array([length(np.cross(q[t[tp == i]][:, 1]-q[t[tp == i]][:, 0], q[t[tp == i]][:, 2]-q[t[tp == i]][:, 0])).sum()/2 for i in range(len(z['names']))]); cnt = np.bincount(tp, minlength=len(area)); out = {}
    for lv, goal in (('near', P['tris']), ('mid', int(P['tris']*.43)), ('far', P['far'])):
        B_ = Buf(); small = cnt < 130; use = np.array([lv != 'far' or (not z['nofar'][i] or cnt[i] > 130) for i in range(len(area))])
        if lv == 'far': use &= (area > .012) | (area == area.max()) | (P['slot'] == 'shoes')
        fix = sum(min(cnt[i], cnt[i] if lv == 'near' else 24) for i in np.flatnonzero(use & small)); big = np.flatnonzero(use & ~small); share = area[big]**.75; share = share/share.sum()
        for i in np.flatnonzero(use):
            k_ = max(int((goal-fix)*share[list(big).index(i)]), 16) if i in big else cnt[i] if lv == 'near' else 24; tt = t[tp == i]; a, b, nn, W2, _ = thin(q, tt, N, W, 0, k_); B_.add(a+(nn*.003 if lv == 'far' else 0), b, nn, W2, k[tt[0, 0]])
        out[lv] = B_
    return out, dict(slot=P['slot'], **P['meta'], real=True)
def old(kit, raw, id):
    """A part of the old kit; its near version also serves as the middle one."""
    V_, T_ = raw; e = kit['parts'][id]; out = {}
    for lv in LEVELS: a, nv, b, ni = e['near' if lv == 'mid' and 'mid' not in e else lv]; x = V_[a:a+nv]; W = np.zeros((nv, 20)); np.add.at(W, (np.arange(nv)[:, None], x['b']), x['w']/255.); out[lv] = [x['p'].astype(float), x['n']/127., x['m'][:, 0], W, T_.reshape(-1)[b:b+ni].reshape(-1, 3).astype(int), x['m'][:, 1:4].astype(float), x['o']/255.]
    return out, {k: v for k, v in e.items() if k not in LEVELS}
LOOKS = json.load(open(os.path.join(CDIR, 'looks.json'))) if os.path.exists(os.path.join(CDIR, 'looks.json')) else {}
def pack(out, rays=40):
    kit = json.load(open(f'{KIT}/kit.json')); raw = fg.read_bin(f'{KIT}/kit.bin'); s = fh.shape(FOLK); bad = {b: np.round(s.J[b]-j, 3) for b, j in zip(KB, np.array(kit['joints'])) if length((s.J[b]-j)[None])[0] > .004}; print('joints off by more than 4 mm:', bad, flush=True); t0 = time.time(); done = {}
    for id in list(HEADS)+list(STYLE)+['handL_open', 'handR_open', 'handL_grip', 'handR_grip']+[p for p in PART if os.path.exists(f'{CDIR}/{p}.npz')]:
        L, meta = (head_ if id in HEADS else hair_ if id in STYLE else hand_ if id[:4] == 'hand' else cloth_)(id); done[id] = {k: b.out() for k, b in L.items()}, meta; print(id, [len(done[id][0][k][4]) for k in LEVELS], f'{time.time()-t0:.0f} s', flush=True)
    body = {'head': 'head_sam', 'top': 'top_sweater', 'bottom': 'bottom_trousers', 'shoes': 'shoes_low'}
    for id, (L, meta) in done.items():                         # how much sky each point sees, on a dressed person
        P, N = L['near'][:2]; oP, oT, b = [P], [L['near'][4]], len(P)
        for sl, d in body.items():
            if sl != meta['slot'] and d in done: q = done[d][0]['near']; oP.append(q[0]); oT.append(q[4]+b); b += len(q[0])
        A = np.clip(occlusion(P+N*.0015, N, np.concatenate(oP), np.concatenate(oT), rays)*1.05, 0, 1); T_ = cKDTree(P)
        for lv in LEVELS: q = L[lv]; q.append(A if lv == 'near' else A[T_.query(q[0])[1]])
    for id in kit['parts']:
        if id not in done: done[id] = old(kit, raw, id); done[id][1].update({'real': True} if id[:4] in ('hat_', 'bag_') else {})
    cols, table, vb, ib = [[] for _ in range(7)], {}, 0, 0
    for id, (L, meta) in done.items():
        table[id] = dict(meta)
        for lv in LEVELS:
            q = L[lv]; [c.append(x) for c, x in zip(cols, (q[0], q[1], q[6], q[2], q[3], q[4], q[5]))]; table[id][lv] = [vb, len(q[0]), ib, len(q[4])*3]; vb += len(q[0]); ib += len(q[4])*3
    P, N, O, M, W, T, K = [np.concatenate(c) for c in cols]; os.makedirs(out, exist_ok=True); f = f'{out}/kit.bin'; write_bin(f, P, N, O, M, W, T); d = bytearray(open(f, 'rb').read()); A = np.frombuffer(d, fg.VTX, len(P), 16); A['m'][:, 1:4] = np.clip(K, 0, 255)*((M == SKIN)[:, None]); open(f, 'wb').write(d)
    kit.update(bytes=len(d), parts=table, looks={**kit['looks'], **LOOKS}, about=kit['about'].split(' A body:')[0].replace('part.near / part.far =', 'part.near / part.mid / part.far =')+' real: built on the realistic body. A body: new Body({ ...kit, build: kit.builds.child }).'); json.dump(kit, open(f'{out}/kit.json', 'w'), separators=(',', ':')); print('kit', len(table), 'parts', len(d), 'bytes', len(T), 'triangles', f'{time.time()-t0:.0f} s')
    print({l: sum(table[p][l][3]//3 for p in ('head_sam', 'hair_short', 'top_raincoat', 'bottom_trousers', 'shoes_boots', 'handL_open', 'handR_open') if p in table) for l in LEVELS})
if __name__ == '__main__':
    os.makedirs(CDIR, exist_ok=True)
    if sys.argv[1:2] == ['hang']: hang(sys.argv[2:] or list(PART))
    if sys.argv[1:2] == ['pack']: pack(sys.argv[2] if len(sys.argv) > 2 else CDIR+'/kit')
