"""What all suits share: Reid's body on the skeleton of Halflight, builders for crisp plates and boards, saving, checking and shipping.
   import suit_lib as sl;  F = sl.figure('suit_x', palette);  sl.base(F, 0);  ... F.add / F.put / sl.plate ...;  sl.save(F, finishes=...)
   python suit_lib.py check|ship suit_x        checks CAST_OUT/suit_x.*, ship also copies it into assets/cast and enters it under `suits` in cast.json
hero_form, hero_suit and hero_cast belong to the hero suit artist, hero_hair to the hero face artist: only read here. hero_cast has to be imported before anything else that uses hero_form."""
import os, sys, json
import bpy                                                     # first: it brings mathutils along
import hero_cast as hc, hero_suit as hs, hero_form as hf
from human import grid, lay, band, bevel_box
from rig import *
from rig import S as step_, pack_weights
from figure import tube, spline, weld, occlusion, write_bin, read_bin, cull, _decimate
GAME = os.path.normpath(os.environ.get('CAST_GAME') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'cast')); QUICK = 'quick' in sys.argv
FORM, J0, HO, DEG = hs.FORM, hc.J, hf.HO, np.pi/180; SH, EL, WR, HI, KN, AN, TOE = hf.S, hf.E, hf.W, hf.H, hf.K, hf.A, hf.T      # his form as a distance field; head origin (eye line); joints of the left side
LIMIT = dict(near=40000, bytes=1_000_000, bones=40, palette=16)
def unit(v): v = np.asarray(v, float); return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def flip(v): return v*V(-1, 1, 1)
def figure(id, pal, props=()):
    """props: extra bones [(name, parent, (x, y, z))], parents first, at most 12. Order: the 20 body bones, the 8 helpers that body.js bends, then these."""
    F = Figure(id, J0, pal, props=list(props), arm_div=[(1.62, .150), (1.56, .172), (1.50, .180), (1.42, .190), (1.32, .240), (1.12, .31), (.78, .38), (0, .46)], groin=(.885, .165, .125))
    o = [*range(20), *range(len(F.bones)-8, len(F.bones)), *range(20, len(F.bones)-8)]; inv = np.argsort(o); F.bones, F.parent, F.swap = [F.bones[i] for i in o], [F.parent[i] for i in o], [int(inv[F.swap[i]]) for i in o]; F.B = {n: i for i, n in enumerate(F.bones)}; return F

# ---------------------------------------------------------------- the shared body
def shared(F, m, name, *a, **k):                               # a piece that is the same in every suit: sculpted once, kept in CAST_CACHE as calloway.*
    old, F.id = F.id, 'calloway'; i = len(F.buf); F.add(name, a[0], 0, *a[1:], **k); F.id = old; F.buf[i:] = [(v, t, n, m, w, ao, nm) for v, t, n, _, w, ao, nm in F.buf[i:]]
def base(F, m, g=.0020, hide=()):
    """The undersuit: neck to ankles, 7,000 triangles, 2 mm over the skin, open at the neck (y = 1.672) under a helmet or a collar. hide = distance fields of closed shells that lie over it: what is hidden there is dropped."""
    shared(F, m, 'suitq', both(grow(FORM, .0020), lambda p: p[..., 1]-1.672, .003), ((-.62, -.02, -.24), (.62, 1.692, .24)), .0068, 7000, F.body_w, hard=False, depth=.002)
    if g != .0020 or hide:
        v, t, n, m, w, ao, nm = F.buf[-1]
        if hide: t = t[cull(v, t, list(hide), .003)]
        F.buf[-1] = (v+n*(g-.0020), t, n, m, w, ao, nm)
def gloves(F, m, g=.0015, n=900): shared(F, m, f'glove{g*1e4:.0f}', grow(hf.HAND, g), (hf.W-V(.06, .14, .07), hf.W+V(.12, .05, .10)), .0028, n, {'handL': 1}, mirror=True, hard=False); d = unit(WR-EL); cover(F, lambda p: np.maximum(.012-(p-WR)@d, length(p-WR)-.25))
def boots(F, up, sole, g=.0070, top=.160, n=520):
    w = lambda v: hc.boot_w(F, v); shared(F, up, f'boot{g*1e4:.0f}_{top*1e3:.0f}', both(both(grow(hs.BT, g), lambda p: p[..., 1]-(top+.10*(p[..., 2]+.03)), .003), lambda p: .018-p[..., 1], .002), ((.02, -.02, -.16), (.30, top+.08, .27)), .0040, n, w, mirror=True); shared(F, sole, 'sole', both(hs.LG(.0112), lambda p: p[..., 1]-.0255, .003), ((.02, -.02, -.16), (.30, .05, .27)), .0040, 170, w, mirror=True); cover(F, lambda p: p[..., 1]-(top+.10*(p[..., 2]+.03)-.012))
def neck_w(F): return lambda v: (lambda k: F._row(1, {'head': 1})*k+F._row(1, {'neck': 1})*(1-k))(step_(v[:, 1], 1.60, 1.665)[:, None])
def face(F, skin, lips, dark, below=.040, eyes=None, above=-1.):
    """His own face up to `below` (head space, eye line 0), from `above` where a neck tube or collar hides the rest: for helmets that leave the jaw or more open. eyes = (white, iris, pupil) palette numbers. Skin colour: hero_hair.GAME_SKIN. A whole bare head with hair is hero_hair.bare_head(F, ...), 13,800 triangles."""
    import hero_hair as hh
    for v, t, _, m in hh.game_skin(): v, t, side = hh.split(v, t, lambda p: np.minimum(below-p[:, 1], p[:, 1]-above)); F.put(v+HO, t[side], normals(hf.SKINF, v, .0008), {-1: skin, 1: lips}.get(m, dark), neck_w(F), name='face')
    if eyes:
        for v, t, n, m in hh.game_eyes(): F.put(v+HO, t, n, {1: lips, 2: dark, 4: eyes[0], 5: eyes[1], 6: eyes[2]}.get(m, dark), 'head', name='eyes')

# ---------------------------------------------------------------- cloth over the body
def folds(p, amp=.0040, at=((0, .985, .02), (.12, .90, .06), (.12, .512, -.03), (.38, 1.28, -.02), (.20, 1.46, -.03)), spread=.13):
    """Creases: strong round the points `at` (groin, hip, knee, elbow, armpit; one side is enough), faint everywhere else. Metres to add to the thickness of the cloth."""
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; k = np.full(x.shape, .22)
    for q in at: k = np.maximum(k, np.exp(-((x-q[0])**2+(y-q[1])**2+(z-q[2])**2)/(2*spread**2)))
    u = 47*y+9*np.sin(11*x+6*z)+4.0*np.sin(23*z+9*y); s = .62*np.sin(u)+.38*np.sin(1.9*u+13*x+17*z); return amp*k*(np.abs(s)**.8*np.sign(s)+.35)
def cloth(F, name, m, region, g=.0080, amp=.0040, box=((-.62, -.02, -.26), (.62, 1.70, .26)), step=.0060, tris=3000, w=None, body=None, drape=0., mirror=False, **k):
    """Clothing that follows his build: region(p) < 0 is where it goes. g = thickness over the skin, amp = depth of the creases, drape = how much wider it hangs between the legs and in hollows. What it covers is dropped from the base body."""
    f0 = body or FORM; loose = (lambda p: f0(p)-drape) if not drape else (lambda p: (f0(p)+f0(p+V(0, .018, 0))+f0(p-V(0, .018, 0)))/3-drape); F.add(name, both(lambda p: loose(p)-g-folds(p, amp), region, .0030), m, box, step, tris, w or F.body_w, mirror=mirror, **k); cover(F, lambda p: np.maximum(region(p)+.008, f0(p)-.012), mirror, 1); F.soft = getattr(F, 'soft', ())+(name,)
def strap(F, name, m, B, d, R, s, width=.030, g=.012, tilt=0., n=16, base=None, w=None, mirror=True, lip=.005):
    """A band round a limb, s metres along the bone, leaning by tilt; g = how far it stands off the skin (more than the cloth under it)."""
    f = hs.Frame(B.a, B.b, d, R); a = np.arange(n)*2*np.pi/n; F.put(*lay(base or (hs.ARM if B in (hf.UA, hf.FA) else hs.BT), f, np.tile(a*R, (2, 1)), np.stack([s+k+tilt*np.cos(a) for k in (0, width)]), g, closed=True, lip=lip, far=.17), m, w or F.body_w, mirror, name=name)
def pouch(F, name, m, p, out, size=(.034, .042, .016), flap=None, w='hips', mirror=False):
    """A box pouch with a flap, its back at p, looking along out."""
    z = unit(out); x = unit(np.cross((0, 1, 0), z)); R = np.stack([x, np.cross(z, x), z], 1); s = V(*size); F.put(*bevel_box(p+z*s[2], s, .005, R), m, w, mirror, name=name); F.put(*bevel_box(p+z*s[2]*1.12+R[:, 1]*s[1]*.55, s*V(1.06, .52, 1.10), .004, R), m if flap is None else flap, w, mirror, name=name)

# ---------------------------------------------------------------- builders with crisp edges
def join(L):
    b = np.cumsum([0]+[len(v) for v, _, _ in L]); return np.concatenate([q[0] for q in L]), np.concatenate([q[1]+k for q, k in zip(L, b)]), np.concatenate([q[2] for q in L])
def facets(P, rows=1, cols=1, **k): P = np.concatenate([P, P[:, :1]], 1); return grid(P, rows=rows, cols=cols, edges=(0, 0, 0, 0), **k)      # closed rings (rows, n, 3) with a crisp edge between all faces
def slab(P, X, w, th, trim=.007, lift=.0022):
    """A stiff board: P = points down its middle, X = its sideways direction, w = half width at each point, th = half thickness. Returns (board, trim); the trim frames both long sides and the lower end."""
    P, X = np.asarray(P, float), unit(np.broadcast_to(X, np.shape(P))); w = np.broadcast_to(w, len(P))[:, None]; D = unit(np.gradient(P, axis=0)); N = unit(np.cross(X, D)); e = lambda s, a, b: P+X*(w*s+a)+N*b
    core = hs.rails([e(-1, trim*.5, th), e(1, -trim*.5, th), e(1, -trim*.5, -th), e(-1, trim*.5, -th)]); k = th+lift; tr = [hs.rails([e(s, 0, k), e(s, -s*trim, k), e(s, -s*trim, -k), e(s, 0, -k)]) for s in (1, -1)]
    q = hc.Flat(); a, b, n, x = P[-1], D[-1], N[-1], X[-1]*w[-1]; c = lambda u, v, d: a+x*u+n*v+b*d
    q.add([c(-1, k, -trim), c(1, k, -trim), c(1, k, .002), c(-1, k, .002)], n); q.add([c(-1, -k, -trim), c(1, -k, -trim), c(1, -k, .002), c(-1, -k, .002)], -n); q.add([c(-1, k, .002), c(1, k, .002), c(1, -k, .002), c(-1, -k, .002)], b)
    a, n, x = P[0], N[0], X[0]*w[0]; q.add([a+x*u+n*v for u, v in ((-1, th), (1, th), (1, -th), (-1, -th))], -D[0]); tr.append(q.out()); return core, join(tr)
def two_bones(F, a, b, p, d, h=.05): return lambda v: (lambda t: F._row(1, {a: 1})*(1-t)+F._row(1, {b: 1})*t)(step_((v-p)@d, -h, h)[:, None])
def on_trunk(F, name, q, m, g=.005, r=.0020, mirror=True, w=None, **k):
    """A plate round the trunk from corners (degrees from the front, height); a third value keeps that corner sharp. g = how far it stands off. A corner more than 4 mm off the body stops the build."""
    f = hs.trunk([r_ for d in q for r_ in ([hs.tdeg([d[:2]])[0]]*2 if len(d) > 2 else hs.tdeg([d]))], g, r); F.put(*hc.panel(*f.outline, r=r, **k), m, w or F.body_w, mirror, name=name)
def on_limb(F, name, B, d, R, q, m, g=.005, r=.0020, w=None, mirror=True, **k):
    """A plate on a limb: B = hf.UA, FA, TH or SN (upper arm, forearm, thigh, shin), d = the way it faces, q = corners (arc in metres, metres along the bone)."""
    f = hs.limb(B, d, R, [p for a in q for p in (a, a)], g); F.put(*hc.panel(*f.outline, r=r, **k), m, w or F.body_w, mirror, name=name)

def rim(outline, hit, g, base, width=.0046, lift=.0014, edge=.0140, keep=None):
    """A raised edge that runs round the outline of a plate made by hc.panel. keep(points) -> bool leaves parts of the edge plain."""
    q = np.asarray(outline, float); q = q[length(np.roll(q, -1, 0)-q) > 1e-6]; a, b = np.roll(q, 1, 0)-q, np.roll(q, -1, 0)-q; turn = np.degrees(np.arccos(np.clip(-(a*b).sum(1)/length(a)/length(b), -1, 1))); corner = np.where(turn > 24)[0]; corner = corner if len(corner) else np.array([0]); O = []
    for i, c in enumerate(corner):
        e = corner[(i+1) % len(corner)]; seg = q[np.arange(c, e+1 if e > c else e+1+len(q)) % len(q)]; d = np.concatenate([[0], np.cumsum(length(np.diff(seg, axis=0)))]); s = np.linspace(0, d[-1], max(1, int(round(d[-1]/edge)))+1)[:-1]; O += np.stack([np.interp(s, d, seg[:, k]) for k in (0, 1)], 1).tolist()
    O = np.array(O); r = np.roll(O, -1, 0); O = O if (O[:, 0]*r[:, 1]-O[:, 1]*r[:, 0]).sum() > 0 else O[::-1]; f = unit(np.roll(O, -1, 0)-O); e = np.roll(f, 1, 0); m = np.stack([-(e+f)[:, 1], (e+f)[:, 0]], 1); m /= np.maximum((m*np.stack([-f[:, 1], f[:, 0]], 1)).sum(1), .45)[:, None]
    A, B = hit(O-m*.0013), hit(O+m*width); NA, NB = normals(base, A, .003), normals(base, B, .003); h = g+lift; W = unit(A-B-NA*((A-B)*NA).sum(1)[:, None]); R = [(A-NA*.0010, W), (A+NA*h, W), (A+NA*h, unit(NA-W*.25)), (B+NB*(g-.0004), unit(NB-W*.25))]; n = len(O); i = np.arange(n); j = np.roll(i, -1); ok = np.ones(n, bool) if keep is None else keep((A+A[j])/2); i, j = i[ok], j[ok]; v, nn, t = [], [], []
    for k in (0, 2): c = len(v)*n; v += [R[k][0], R[k+1][0]]; nn += [R[k][1], R[k+1][1]]; t += [np.stack([i, j, j+n], 1)+c, np.stack([i, j+n, i+n], 1)+c]
    v, t, nn = np.concatenate(v), np.concatenate(t), np.concatenate(nn); return v, orient(v, t, nn), nn
def plate(F, name, f, m, rm=None, w=None, mirror=True, keep=None, width=.0050, lift=.0016, **k):
    """The plate of f = trunk_ / front_ / limb_(...), with an edge in colour rm. The base body under it is dropped when the suit is saved."""
    k = {'gap': .0205, 'edge': .0140, **k}; v, t, n = hc.panel(*f.outline, **k)
    v, t, n = face_only(v, t, n, rm is None or keep is not None)      # with a full rim the rim is its wall
    F.put(v, t, n, m, w or F.body_w, mirror, name=name); cover(F, f.reg, mirror)
    if rm is not None: F.put(*rim(*f.outline, width, lift, keep=keep), rm, w or F.body_w, mirror, name=name+'_rim')
def cover(F, reg, mirror=True, layer=2): F.covers = getattr(F, 'covers', [])+[(reg, mirror, layer)]      # reg(points) < 0 where something closed lies over the base body
def face_only(v, t, n, wall=False):
    """hc.panel puts the face first, then rings of the n edge points: bevel, wall, foot. Keeps the face, and with wall one slanted strip down to the body in place of three."""
    par = np.arange(len(v))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b, c in t: par[root(a)] = root(b); par[root(b)] = root(c)
    k = int(np.nonzero(np.array([root(i) for i in range(len(v))]) != root(0))[0][0]); e = (len(v)-k)//4; f = t[(t < k).all(1)]
    if not wall: return v[:k], f, n[:k]
    r = t[((t >= k) & (t < k+2*e)).all(1)]; return np.concatenate([v[:k+e], v[k+3*e:]]), np.concatenate([f, r]), n[:k+2*e]
corners = lambda q: [r for d in q for r in ([tuple(d[:2])]*2 if len(d) > 2 else [tuple(d)])]      # a third value keeps a corner sharp
def trunk_(q, g): return hs.trunk([r for d in q for r in ([hs.tdeg([d[:2]])[0]]*2 if len(d) > 2 else hs.tdeg([d]))], g, .002)      # (degrees from the front, height)
def front_(q, g, back=False): return hs.front(corners(q), g, back)      # (x, height) as seen from the front, one half
def limb_(B, d, R, q, g): return hs.limb(B, d, R, corners(q), g)      # (arc, metres along the bone)
def reuse(F, use):
    """Small plates of Halflight again, by the start of their names: finger, handguard, instep, heel, toe, thigh, calf, scap, ... = colour."""
    for n, f, box, st, m in hs.PARTS:
        k = [q for q in use if n.startswith(q)]
        if not k: continue
        hand, foot = n.startswith(('hand', 'finger')), n.startswith(('instep', 'heel', 'jet')); w = {'handL': 1} if hand else (lambda v: hc.boot_w(F, v)) if foot or n == 'toe' else F.body_w
        if n == 'toe': shared(F, use[k[0]], 'toe', f, box, .0036, 300, w, mirror=True); continue
        F.put(*hc.panel(*f.outline, **(dict(r=.0010, edge=.015, gap=.03) if hand else dict(r=.0012, edge=.017, gap=.03) if foot else dict(gap=.026, edge=.018))), use[k[0]], w, n in hs.MIRROR, name=k[0]); hand or foot or cover(F, f.reg, n in hs.MIRROR)

# ---------------------------------------------------------------- saving, checking, shipping
def far_of(F, n, skip=()):
    """The same suit with about n triangles: simplified per material, weights copied from the nearest near vertex."""
    from scipy.spatial import cKDTree
    mats, out = {}, []
    for v, t, nn, m, w, ao, nm in F.buf:
        if nm not in skip and not (nm.endswith('_rim') and len(t) < 150): mats.setdefault(int(m) if np.ndim(m) == 0 else int(m[0]), []).append((v, t, nn, w))
    ar = {m: sum(length(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])).sum() for v, t, _, _ in L) for m, L in mats.items()}; tot = sum(ar.values())
    for m, L in mats.items():
        k = max(24, int(n*(.15/len(mats)+.85*ar[m]/tot))); b = np.cumsum([0]+[len(q[0]) for q in L]); P, T = np.concatenate([q[0] for q in L]), np.concatenate([q[1]+o for q, o in zip(L, b)]); N, W = np.concatenate([q[2] for q in L]), np.concatenate([q[3] for q in L])
        v, t = weld(P, T, 1e-4); v, t = weld(*_decimate(v, t, k), 1e-4) if len(t) > k else (v, t); i = cKDTree(P).query(v, k=4)[1]; f = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); q = np.zeros_like(v); np.add.at(q, t.reshape(-1), np.repeat(f, 3, 0)); g = N[i].sum(1); q, g = unit(q), unit(g); q = np.where(((q*g).sum(1) < 0)[:, None], g, unit(q+g*.5)); q[length(q) < .5] = V(0, 1, 0); out.append((v, t, q, m, W[i[:, 0]]))
    return out
def under(F):
    """Drops the parts of the base body that lie under plates, and joins corners that are the same in everything."""
    out = []
    for v, t, n, m, w, ao, nm in F.buf:
        skin = nm.startswith('suitq'); L = [(r, s) for r, s, k in getattr(F, 'covers', []) if k == 2 or skin]
        if L and (skin or nm in getattr(F, 'soft', ())): B = v*V(0, 1, 1)+np.abs(v)*V(1, 0, 0); d = np.min([r(B if s else v) for r, s in L], 0); t = t[~(d < (-.0015 if skin else -.0060))[t].all(1)]
        key = np.concatenate([np.round(v*1e4), np.round(w*100), np.broadcast_to(np.reshape(m, (-1, 1)), (len(v), 1))], 1).astype(int); g = np.unique(key, axis=0, return_inverse=True)[1].reshape(-1); o = np.argsort(g, kind='stable'); head = np.arange(len(v)); s = 0; n = unit(n); N = n.copy()
        while s < len(o):
            e = s
            while e < len(o) and g[o[e]] == g[o[s]]: e += 1
            reps = []
            for i in o[s:e]:
                for r in reps:
                    if n[i]@n[r] > .906: head[i] = r; N[r] += n[i]; break
                else: reps.append(i)
            s = e
        t = head[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; u = np.unique(t); q = np.zeros(len(v), int); q[u] = np.arange(len(u)); out.append((v[u], q[t], unit(N[u]), m if np.ndim(m) == 0 else np.asarray(m)[u], w[u], ao, nm))
    F.buf = out
def _cat(L): b = np.cumsum([0]+[len(q[0]) for q in L]); return [np.concatenate(q) for q in ([q[0] for q in L], [q[2] for q in L], [np.full(len(q[0]), q[3]) if np.ndim(q[3]) == 0 else q[3] for q in L], [q[4] for q in L], [q[1]+k for q, k in zip(L, b)])]
def save(F, finishes=(), sockets=None, moves=None, far=2700, height=1.88, rays=None, skip=()):
    """Writes CAST_OUT/<id>.bin (near), <id>_far.bin and <id>.json. finishes = [(name, {palette name: colour or whole entry})]; the first is the palette as given."""
    if os.path.normpath(OUT) == GAME: raise SystemExit('set CAST_OUT to a scratch folder; `suit_lib.py ship` copies a checked suit into the game')
    os.makedirs(OUT, exist_ok=True); rays = rays or int(os.environ.get('RAYS', 12 if QUICK else 36)); under(F); P, N, M, W, T = _cat(F.buf); A = np.concatenate([np.full(len(q[0]), bool(q[5])) for q in F.buf]); g = np.array([[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]], float); O = np.ones(len(P)); O[A] = occlusion(P[A], N[A], np.concatenate([P, g]), np.concatenate([T, np.array([[0, 2, 1], [0, 3, 2]])+len(P)]), rays)
    from scipy.spatial import cKDTree
    L = far_of(F, far, skip); fP, fN, fM, fW, fT = _cat(L); fO = O[cKDTree(P).query(fP)[1]]; write_bin(f'{OUT}/{F.id}.bin', P, N, O, M, W, T); write_bin(f'{OUT}/{F.id}_far.bin', fP, fN, fO, fM, fW, fT)
    r = lambda a: np.round(np.asarray(a, float), 4).tolist(); looks = [dict(name=n, palette=[{**p, **(c.get(p['name']) if isinstance(c.get(p['name']), dict) else {'color': list(c[p['name']])} if p['name'] in c else {})} for p in F.palette]) for n, c in finishes]
    e = dict(height=height, bones=F.bones, parents=[F.B[p] if p else -1 for p in F.parent], joints=[r(F.J[b]) for b in F.bones], props=F.props, helpers=F.helpers, palette=F.palette, finishes=looks, sockets=sockets or {k: [b, r(p-F.J[b])] for k, (b, p) in getattr(F, 'sockets', {}).items()}, moves=moves or {}, **F.meta); json.dump(e, open(f'{OUT}/{F.id}.json', 'w'))
    for k, f, t in ((F.id, '.bin', T), (F.id+'_far', '_far.bin', fT)): register(k, dict(e, file=F.id+f, triangles=len(t)))      # so that preview.py and pose_dump.mjs can show it
    for i, q in enumerate(looks[1:], 2): register(f'{F.id}@{i}', dict(e, file=F.id+'.bin', triangles=len(T), palette=q['palette']))      # finish 2 and 3 for pictures
    by = {}
    for q in F.buf: b = by.setdefault(q[6], [0, 0]); b[0] += len(q[1]); b[1] += len(q[0])
    print(F.id, 'near', len(T), 'triangles', len(P), 'vertices, far', len(fT), 'triangles,', len(F.bones), 'bones; triangles/vertices:', ' '.join(f'{k} {a}/{b}' for k, (a, b) in sorted(by.items(), key=lambda q: -q[1][1])), flush=True)
def check(id, ship=False):
    """Limits, broken numbers, weights and bone order. ship: one file in the game (near, then far) and an entry under `suits`."""
    e = json.load(open(f'{OUT}/{id}.json')); parts = [open(f'{OUT}/{id}{f}.bin', 'rb').read() for f in ('', '_far')]; head = [np.frombuffer(b, '<u4', 4) for b in parts]; bad = []; hero = json.load(open(GAME+'/cast.json'))['people']['halflight']; say = lambda ok, s: ok or bad.append(s)
    for b, (nv, ni, st, _), nm in zip(parts, head, ('near', 'far')):
        a = np.frombuffer(b, np.uint8, nv*st, 16).reshape(nv, st); x = np.frombuffer(b, '<u4', ni, 16+nv*st); p = a[:, :12].copy().view('<f4'); n = a[:, 12:15].view(np.int8); say(np.isfinite(p).all(), nm+': broken positions'); say(not (n == 0).all(1).any(), nm+': normals of length zero'); say(x.max() < nv, nm+': index too large'); say((a[:, 24:28].astype(int).sum(1) == 255).all(), nm+': weights do not add up'); say(a[:, 20:24].max() < len(e['bones']), nm+': unknown bone'); say(a[:, 16].max() < len(e['palette']), nm+': unknown colour'); say(np.abs(p[:, 0]).max() < 1.2 and p[:, 1].min() > -.03 and p[:, 1].max() < 2.3, nm+f': out of bounds {p.min(0)} {p.max(0)}')
    size = 16+sum(len(b)-16 for b in parts); say(head[0][1]/3 <= LIMIT['near'], 'too many triangles'); say(size <= LIMIT['bytes'], f'{size} bytes, limit {LIMIT["bytes"]}'); say(len(e['bones']) <= LIMIT['bones'], 'too many bones'); say(len(e['palette']) <= LIMIT['palette'], 'too many colours'); say(e['bones'][:20] == hero['bones'][:20], 'bone order'); say(np.allclose(e['joints'][:20], hero['joints'][:20], atol=2e-4), 'joints differ from halflight'); say(len(e['finishes']) == 3, f'{len(e["finishes"])} finishes, 3 wanted')
    print(id, 'near', head[0][1]//3, 'far', head[1][1]//3, 'triangles', size, 'bytes', len(e['bones']), 'bones', '-> OK' if not bad else '-> '+'; '.join(bad))
    if not ship: return
    if bad: raise SystemExit('not shipped')
    (a, i, st, _), (b, j, _, _) = [[int(q) for q in h] for h in head]; v0, v1 = parts[0][16:16+a*st], parts[1][16:16+b*st]; t0, t1 = parts[0][16+a*st:], parts[1][16+b*st:]; f = f'{GAME}/{id}.bin'
    with open(f+'.tmp', 'wb') as h: h.write(np.array([a+b, i+j, st, 0], '<u4').tobytes()+v0+v1+t0+t1)
    os.replace(f+'.tmp', f); enter(id, dict(mesh=id+'.bin', size=size, vertices=a, triangles=i//3, near=[0, a, 0, i], far=[a, b, i, j], **e)); print('shipped', f)
def enter(id, entry):
    """Changes one key under `suits` in the game's cast.json, under the same lock as rig.register."""
    import fcntl
    lk = os.open(GAME, os.O_RDONLY)
    try:
        fcntl.flock(lk, fcntl.LOCK_EX); p = GAME+'/cast.json'; c = json.load(open(p)); c.setdefault('suits', {})[id] = entry
        with open(p+'.tmp', 'w') as f: json.dump(c, f, indent=1)
        os.replace(p+'.tmp', p)
    finally: os.close(lk)
if __name__ == '__main__' and sys.argv[1:2] and sys.argv[1] in ('check', 'ship'): [check(i, sys.argv[1] == 'ship') for i in sys.argv[2:]]
