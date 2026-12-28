"""mask_dial, Curfew's face: a closed dark head and in front of it a round gauge. python mask_dial.py
The ring is open at the bottom: full low on the right of who looks at him, empty low on the left, the last sixth before empty only painted. One hand on a joint of its own (dialHand): it rests at full, a positive turn runs over the top to empty.
  KIT_PARTS   folder with the finished parts (body.bin and the others)
  CAST_OUT    folder the new part is written to      CAST_CACHE   folder for what takes long to work out
"""
import os, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
import sys, os, json, hero_kit as kit, suit_flesh as sf, suit_lib as sl
from suit_flesh import *
KIT = os.path.join(os.environ['KIT_PARTS'], ''); id = 'mask_dial'; LEAN = np.radians(6.); N_ = V(0, np.sin(LEAN), np.cos(LEAN)); U_ = V(0, np.cos(LEAN), -np.sin(LEAN)); X_ = V(1, 0, 0); O_ = V(0, 1.750, .113); HUB = O_+N_*.0045
FULL = np.radians(135.); SPAN = 2*FULL; PAINT = SPAN/6      # the ring runs from +135 to -135 degrees off the top, + towards his left; painted: the sixth next to empty
P2 = lambda r, a, h: O_+X_*(r*np.sin(a))+U_*(r*np.cos(a))+N_*h                # a: 0 = twelve o'clock, growing towards his left
def read(n):
    raw = open(KIT+n+'.bin', 'rb').read(); nv, ni, st, _ = (int(q) for q in np.frombuffer(raw, '<u4', 4)); a = np.frombuffer(raw, np.uint8, nv*st, 16).reshape(nv, st); W = np.zeros((nv, 48))
    for j in range(4): b = a[:, 20+j].astype(int); ok = b < 48; W[np.where(ok)[0], b[ok]] += a[ok, 24+j]/255
    return a[:, :12].copy().view('<f4').astype(float), np.frombuffer(raw, '<u4', ni, 16+nv*st).reshape(-1, 3).astype(int), unit(a[:, 12:15].copy().view(np.int8).astype(float)), a[:, 16].astype(int), W/np.maximum(W.sum(1, keepdims=True), 1e-9)
#        height, half width, back, front
SHELL = np.array([(1.600, .132, -.108, .100), (1.622, .124, -.104, .097), (1.643, .099, -.095, .087), (1.664, .083, -.087, .082), (1.692, .085, -.092, .087), (1.724, .088, -.102, .091), (1.762, .088, -.109, .092), (1.796, .083, -.105, .086), (1.820, .073, -.093, .074), (1.837, .058, -.076, .058), (1.847, .036, -.050, .036)]); TOP = V(0, 1.8505, -.007)
def clear(G, air):                                              # the lowest rows of the shell stay outside the body's own neck
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    v, t = worn[0][:2]; tb = BVHTree.FromPolygons(v.tolist(), t.tolist()); G = G.copy()
    for i in range(len(G)):
        if not 1.61 < G[i, 0, 1] < 1.68: continue
        for j in range(G.shape[1]):
            o = V(0, G[i, j, 1], -.02); d = G[i, j]-o; l = length(d); d = d/l; r = 0
            for dy in (-.010, 0, .010): h = tb.ray_cast(Vector(o+V(0, dy, 0)+d*.3), Vector(-d), .3); r = max(r, .3-h[3] if h[0] is not None else 0)
            if r+air > l: G[i, j] = o+d*min(r+air, l+.014)
    return G
def make(F, fine):
    nb = len(F.bones); B = F.B
    def band(p0, p1, seg, m, name, w='head', c=O_, ax=N_, e1=X_, e2=U_):         # one ring of a turned shape, flat across, smooth round
        a = np.linspace(0, 2*np.pi, seg, endpoint=False); d = np.sin(a)[:, None]*e1+np.cos(a)[:, None]*e2; (r0, h0), (r1, h1) = p0, p1; n = unit(d*(h0-h1)+ax*(r0-r1)); k = np.arange(seg); z = (k+1) % seg
        if r1 == 0: v = np.concatenate([c+d*r0+ax*h0, (c+ax*h1)[None]]); t = np.stack([k, z, np.full(seg, seg)], 1); nn = np.concatenate([n, unit(n.mean(0))[None]])
        else: v = np.concatenate([c+d*r0+ax*h0, c+d*r1+ax*h1]); t = np.concatenate([np.stack([k, z, z+seg], 1), np.stack([k, z+seg, k+seg], 1)]); nn = np.concatenate([n, n])
        F.put(v, orient(v, t, nn), nn, m, w, c[0] != 0, True, name)
    S = SHELL if fine else SHELL[[0, 2, 4, 6, 8, 10]]; q = 28 if fine else 12; a = np.linspace(0, 2*np.pi, q, endpoint=False); s, c = np.sin(a), np.cos(a); pw = lambda x: np.sign(x)*np.abs(x)**(2/2.25)
    G = np.stack([np.stack([w*pw(s), np.full(q, y), np.where(c > 0, f, -bk)*pw(c)], 1) for y, w, bk, f in S]); G = clear(G, .0035); k = np.arange(q); z = (k+1) % q; R = len(S); v = np.concatenate([G.reshape(-1, 3), TOP[None]]); t = np.concatenate([np.concatenate([np.stack([k+i*q, z+i*q, z+i*q+q], 1), np.stack([k+i*q, z+i*q+q, k+i*q+q], 1)]) for i in range(R-1)]+[np.stack([k+(R-1)*q, z+(R-1)*q, np.full(q, R*q)], 1)])
    dn = np.gradient(G, axis=0); da = (np.roll(G, -1, 1)-np.roll(G, 1, 1)); n = unit(np.cross(da, dn)); n = n*np.where((n*(G-V(0, 1.74, -.01))).sum(-1, keepdims=True) < 0, -1, 1); n = np.concatenate([n.reshape(-1, 3), V(0, 1, 0)[None]]); t = orient(v, t, n); x = np.clip((v[:, 1]-1.600)/.066, 0, 1); hw = x*x*(3-2*x)*.99+.01; W = np.zeros((len(v), nb)); W[:, B['head']] = hw; W[:, B['neck']] = 1-hw
    low = np.arange(len(t)) < 2*q*int((S[1:, 0] < 1.65).sum())      # whole rows, so that the seam runs level
    for on, m, nm in ((low, kit.UNDER, 'maskneck'), (~low, kit.PLATE, 'maskshell')):
        u, i = np.unique(t[on], return_inverse=True); F.put(v[u], i.reshape(-1, 3), n[u], m, lambda x, W=W[u]: W, False, True, nm)
    if fine:                                                     # the disc hangs between two flat pivots, like the glass of a clock
        for p0, p1, m in (((.031, -.010), (.031, .003), kit.PLATE), ((.031, .003), (.028, .006), kit.EDGE), ((.028, .006), (.012, .006), kit.PLATE), ((.012, .006), (.010, .003), kit.UNDER), ((.010, .003), (0, .003), kit.UNDER)): band(p0, p1, 14, m, 'maskpivot', c=V(.0865, 1.752, -.012), ax=V(1, 0, 0), e1=V(0, 0, 1), e2=V(0, 1, 0))
    seg = 48 if fine else 24; a = np.linspace(0, 2*np.pi, seg, endpoint=False); mid = (a+np.pi/seg+np.pi) % (2*np.pi)-np.pi; lit = np.abs(mid) < FULL; paint = lit & (mid < -FULL+PAINT)
    def arc(p0, p1, m, on, name):                                # like band, but only the pieces `on`
        k = np.where(on)[0]; z = (k+1) % seg; d = np.sin(a)[:, None]*X_+np.cos(a)[:, None]*U_; (r0, h0), (r1, h1) = p0, p1; n = unit(d*(h0-h1)+N_*(r0-r1)); u = np.unique(np.concatenate([k, z])); w = np.full(seg, -1); w[u] = np.arange(len(u)); q = len(u); v = np.concatenate([O_+d[u]*r0+N_*h0, O_+d[u]*r1+N_*h1]); t = np.concatenate([np.stack([w[k], w[z], w[z]+q], 1), np.stack([w[k], w[z]+q, w[k]+q], 1)]); nn = np.concatenate([n[u], n[u]]); F.put(v, orient(v, t, nn), nn, m, 'head', False, True, name)
    outer = [((.040, -.024), (.106, -.021), kit.UNDER), ((.106, -.021), (.110, -.016), kit.PLATE), ((.110, -.016), (.110, .0025), kit.PLATE), ((.110, .0025), (.1077, .0055), kit.EDGE), ((.1077, .0055), (.1035, .0055), kit.PLATE)] if fine else [((.040, -.024), (.110, -.018), kit.UNDER), ((.110, -.018), (.110, .004), kit.PLATE), ((.110, .004), (.1022, .0040), kit.PLATE)]
    for p0, p1, m in outer: band(p0, p1, seg, m, 'dialback' if p0[1] < -.02 else 'dial')
    if fine: arc((.1035, .0055), (.1022, .0015), kit.UNDER, lit, 'dial')
    arc((.1022, .0015), (.0942, .0015), kit.EYE, lit & ~paint, 'diallight'); arc((.1022, .0015), (.0942, .0015), kit.ACCENT, paint, 'dialpaint')
    if fine: arc((.0942, .0015), (.0930, .0035), kit.UNDER, lit, 'dial')
    arc((.1035, .0055) if fine else (.1022, .0040), (.0930, .0045) if fine else (.0942, .0040), kit.PLATE, ~lit, 'dial')      # the open stretch is one solid piece with the rim
    band((.0930, .0035) if fine else (.0942, .0015), (0, 0), seg, kit.UNDER, 'dial')
    if fine:
        arc((.0930, .0045), (.0930, .0030), kit.PLATE, ~lit, 'dial')
        for sg in (1, -1):                                       # the two ends of the ring
            an = sg*FULL; q = np.array([P2(.1035, an, .0055), P2(.0930, an, .0045), P2(.0930, an, .0010), P2(.1035, an, .0010)]); n = unit(X_*np.cos(an)*-sg+U_*np.sin(an)*sg); F.put(q, orient(q, np.array([(0, 1, 2), (0, 2, 3)]), np.repeat(n[None], 4, 0)), np.repeat(n[None], 4, 0), kit.PLATE, 'head', False, False, 'dialend')
    if fine: band((.074, -.060), (.074, -.020), 24, kit.UNDER, 'dialdrum')      # a short drum carries the disc: from the side it does not float
    def box(corners, h0, h1, m, w, name):                        # a flat bar: four corners in the plane of the disc (x, up), from h0 to h1
        p = np.array(corners, float); lo, hi = (O_+p[:, :1]*X_+p[:, 1:]*U_+N_*h for h in (h0, h1)); Q = [(hi, N_)]+[(np.stack([lo[i], lo[(i+1) % 4], hi[(i+1) % 4], hi[i]]), unit((lo[i]+lo[(i+1) % 4])/2-lo.mean(0))) for i in range(4)]; v = np.concatenate([a for a, _ in Q]); n = np.array([unit(np.cross(a[1]-a[0], a[3]-a[0])) for a, _ in Q]); n = n*np.where((n*np.array([o for _, o in Q])).sum(1) < 0, -1, 1)[:, None]; nn = np.repeat(n, 4, 0); t = (np.array([(0, 1, 2), (0, 2, 3)])[None]+4*np.arange(5)[:, None, None]).reshape(-1, 3); F.put(v, orient(v, t, nn), nn, m, w, False, False, name)
    dr, sd = V(np.sin(FULL), np.cos(FULL)), V(np.cos(FULL), -np.sin(FULL)); box([dr*l+sd*w for l, w in ((-.024, -.0058), (-.024, .0058), (.0885, .0036), (.0885, -.0036))], .0060, .0090, kit.SIGN, 'dialHand', 'dialhandlight')
    if fine:
        for p0, p1, m in (((.0125, .002), (.0125, .0095), kit.PLATE), ((.0125, .0095), (.0105, .0115), kit.EDGE), ((.0105, .0115), (0, .0115), kit.PLATE)): band(p0, p1, 12, m, 'dialhub', w='dialHand')
print('vertex', sf.VTX); WITH = ['body']+[p for p in ('chest_heavy', 'shoulders_light', 'sign_curfew', 'belt_clasp') if os.path.exists(KIT+p+'.bin')]; worn = [read(n) for n in WITH]; print(WITH)
LOOK = {'armour': dict(color=[.027, .026, .023]), 'armour below': dict(color=[.0151, .0146, .0129]), 'suit': dict(color=[.0135, .013, .0115]), 'worn edge': dict(color=[.043, .042, .037]), 'second colour': dict(color=[.135, .128, .070]), 'eye light': dict(color=[.66, 1, .46], emit=[2.6, 4.0, 1.6]), 'sign light': dict(color=[.66, 1, .46], emit=[3.9, 6.0, 2.4]), 'amber seam': dict(color=[.135, .128, .070], emit=[0, 0, 0])}
def build(w_):
    F = kit.part('head', id+('_worn' if w_ else ''), [('dialHand', 'head', tuple(HUB))]); full = lambda W: np.pad(W, ((0, 0), (0, len(F.bones)-48))); old, keep = sl.occlusion, sl.far_of
    if w_:
        for k, (v, t, n, m, W) in enumerate(worn): F.put(v, t, n, m, lambda x, W=W: full(W), False, True, 'zz%d' % k)
    make(F, True)
    if not w_:
        bv, bt = np.concatenate([q[0] for q in worn]), np.concatenate([q[1]+k for q, k in zip(worn, np.cumsum([0]+[len(q[0]) for q in worn]))]); sl.occlusion = lambda p, n, P, T, *a, **k: old(p, n, np.concatenate([P, bv]), np.concatenate([T, bt+len(P)]), *a, **k); G = kit.part('head', id, [('dialHand', 'head', tuple(HUB))]); make(G, False); sl.far_of = lambda *a: G.buf
    else:
        for q in F.palette: q.update(LOOK.get(q['name'], {}))
    mv = {'dialHand': dict(axis=np.round(N_, 5).tolist(), open=round(float(SPAN), 5), slide=0)}; sf.save(F, far=2400 if w_ else 370, finishes=[('Kit', {})], moves=mv); sl.occlusion, sl.far_of = old, keep; say('saved', F.id); return F
F = build(False); e = json.load(open(f'{sl.OUT}/{id}.json')); near, far = (int(np.frombuffer(open(f'{sl.OUT}/{id}{s}.bin', 'rb').read(8), '<u4')[1])//3 for s in ('', '_far')); P = np.concatenate([q[0] for q in F.buf]); print(id, 'near', near, 'far', far, e['bones'][48:], [e['bones'][p] for p in e['parents'][48:]], e['moves'], 'from', P.min(0).round(3), 'to', P.max(0).round(3)); assert near <= 1800 and far <= 370, 'too many triangles'
# looking down and to the side: the head and all on it turned about its joint, against the clothes
from scipy.spatial import cKDTree
J = dict(zip(e['bones'], np.array(e['joints'], float).reshape(-1, 3)))['head']; D = np.concatenate([q[0] for q in F.buf if q[6].startswith('dial')]); rng = np.random.default_rng(1)
for name, (v, t, *_) in zip(WITH, worn):
    g = rng.dirichlet((1, 1, 1), (len(t), 6)); S = np.einsum('tkc,tcd->tkd', g, v[t]).reshape(-1, 3); tr = cKDTree(S); r = []
    for pitch, yaw in ((0, 0), (18, 0), (18, 30), (18, 60), (0, 60), (25, 0)): a, b = np.radians(pitch), np.radians(yaw); Rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Ry = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); r.append((pitch, yaw, round(float(tr.query((D-J)@(Ry@Rx).T+J)[0].min()*1000))))
    print('nearest to', name, '(down, side, mm)', r)
build(True)
