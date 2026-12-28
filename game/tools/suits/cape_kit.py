"""Capes for the kit of the night suits: boards or tails of cloth on two joints each, cut at the hem as a staircase, at a slant or with square teeth. Built by back_part.py. Hems have neither points nor arcs."""
import os, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
import numpy as np
import suit_flesh as sf
from suit_flesh import V, unit, length, step_, orient
from scipy.ndimage import gaussian_filter, maximum_filter
class Cut:
    def __init__(C, **k):
        C.__dict__.update(dict(n=5, xs=(.186, .095, 0, -.095, -.186), top=1.470, knee=.930, z=(-.165, -.200), tip=.62, flare=1.34, wide=(.205, .385), wrap=.075, thick=.0040, pleats=7, deep=.030, seed=3, slit=.12, rows=11, cols=4, rib=.013, band=.006, teeth=None, lap=.028, places=None, open_=127, yoke=True, collar=None, split=None, joints=2), **k)
        C.names = [[f'cape{i+1}{q}' for q in 'AB'[:C.joints]] for i in range(C.n)]; C.props = []
        for (x, q) in zip(C.xs, C.names):
            for j, b in enumerate(q): C.props.append((b, q[j-1] if j else 'chest', C.places[b] if C.places else (x*(C.flare if j else 1), C.knee if j else C.top, C.z[j])))
MANTLE = dict(cape1A=(.186, 1.47, -.158), cape1B=(.2502, .93, -.197), cape2A=(.095, 1.47, -.172), cape2B=(.1244, .93, -.207), cape3A=(0, 1.47, -.158), cape3B=(0, .93, -.1898), cape4A=(-.095, 1.47, -.172), cape4B=(-.1244, .93, -.207), cape5A=(-.186, 1.47, -.158), cape5B=(-.2502, .93, -.197))
# hem: from his left to his right, one entry to each panel: height above the ground at its left end, in the middle and at its right end. at: where the panels meet, -1 left .. 1 right; tips: where the rib of each runs
LONG = Cut(places=MANTLE, hem=[(h, h, h) for h in (.215, .305, .395, .485, .575)], at=[-1, -.61, -.21, .21, .61, 1], tips=[-.80, -.41, 0, .41, .80])      # Mantle: five boards cut off square, each 9 cm longer than the one to its right
SPLIT = Cut(n=2, xs=(.105, -.105), top=1.470, knee=1.000, z=(-.160, -.190), flare=1.15, wide=(.198, .290), wrap=.060, hem=[(.465, .500, .535), (.465, .500, .535)], at=[-1, 0, 1], tips=[-.5, .5], split=.050, cols=7, rows=12, pleats=5, deep=.011, lap=.0, rib=.010)      # Eavesdrop: slit in the middle, both tails slant the same way
BROAD = Cut(places=MANTLE, wide=(.225, .470), wrap=.110, thick=.0080, pleats=5, deep=.014, seed=5, hem=[(.165, .165, .165)]*5, at=[-1, -.6, -.2, .2, .6, 1], tips=[-.8, -.4, 0, .4, .8], lap=0., rib=0, cols=4, rows=11, teeth=(5, .055))      # Portcullis: level hem, one square tooth to each board, gaps as wide as the teeth, so that no tooth lies across a slit

def shell(F, leave=('head',)):                                   # rays against everything the suit wears so far
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    q = [b for b in F.buf if not any(b[6].startswith(n) for n in leave)]; off = np.cumsum([0]+[len(b[0]) for b in q]); T = BVHTree.FromPolygons(np.concatenate([b[0] for b in q]).tolist(), np.concatenate([b[1]+k for b, k in zip(q, off)]).tolist())
    def cast(o, d, far):
        h = T.ray_cast(Vector(o), Vector(d), far); return h[3] if h[0] is not None else None
    return cast
def pleat(s, y, C):                                              # -1 .. 1: uneven folds that run together towards the shoulders
    k = C.seed; u = s*C.pleats/2+.22*np.sin(s*4.1+k)+.13*np.sin(s*9.7+2*k)+.10*np.sin(y*3.1+s*2.3); w = 2*np.abs((u+.25) % 1-.5)*2-1; return np.sin(w*np.pi/2)*(.72+.28*np.sin(s*5.3+k*1.7))
def cape(F, C, outer, lining, edge, ribs, lift=.012):
    cast = shell(F); ys = np.linspace(1.62, .10, 77); xs = np.linspace(-.30, .30, 31)
    # how far his back, his belt and what he wears stand out, seen from behind; cloth falls straight from the furthest point above
    Z = np.array([[(lambda d: -.6+d if d is not None and d < .75 else .10)(cast((x, y, -.6), (0, 0, 1), 1.2)) for x in xs] for y in ys]); Z = -maximum_filter(-Z, (3, 3)); body = gaussian_filter(Z, (1.2, 1.0))
    mid = np.minimum.accumulate(body[:, 9:22].min(1)); from_ = lambda y: np.interp(y, ys[::-1], mid[::-1]); near = lambda x, y: (lambda i, j: body[i, j])(np.clip(np.round((1.62-y)/.02).astype(int), 0, 76), np.clip(np.round((np.asarray(x)+.30)/.02).astype(int), 0, 30))
    y0 = C.top+.045; low = min(min(q) for q in C.hem)
    def surf(s, y):                                              # the cloth at rest: s -1 (his right) .. 1 (his left), y up
        t = np.clip((y0-y)/(y0-low), 0, 1); w = C.wide[0]+(C.wide[1]-C.wide[0])*t**.85; a = s*1.15; x = w*np.sin(a)/np.sin(1.15); k = np.clip((t-.03)/.30, 0, 1); back = from_(np.maximum(y, .60))-lift-.030*t
        z = back+(C.wrap+.035*t)*(1-np.cos(a))/(1-np.cos(1.15)); f = pleat(s, y, C)*C.deep*(.10+.90*t**.8)*k; z = np.minimum(z+f, near(x, y)-lift*.75) if y.min() > .55 else z+f; x = x+pleat(s+.05, y, C)*C.deep*.35*t; return np.stack([x, y, z], -1)
    sx = np.array(C.xs)/C.wide[0]*np.sin(1.15); sx = np.arcsin(np.clip(sx, -1, 1))/1.15      # where the chains run in the cloth
    nb = len(F.bones); B = F.B
    def weights(s, y, own=None):
        W = np.zeros((len(s), nb)); o = np.argsort(sx); g = sx[o]; i = np.clip(np.searchsorted(g, s)-1, 0, len(g)-2); k = np.clip((s-g[i])/(g[i+1]-g[i]), 0, 1); k = k*k*(3-2*k); c = step_(-y, -(C.top-.005), -(C.top-.085)); b = step_(-y, -(C.knee+.11), -(C.knee-.11)) if C.joints > 1 else 0*y
        for q, m in ((i, 1-k), (i+1, k)):
            n = o[q]
            for j in range(C.n):
                h = n == j; W[h, B[C.names[j][0]]] += (m*c*(1-b))[h]
                if C.joints > 1: W[h, B[C.names[j][1]]] += (m*c*b)[h]
        W[:, B['chest']] += 1-c
        if own is not None:                                      # below the slit a tail belongs to its own chain alone
            q = np.zeros_like(W); q[:, B[C.names[own][0]]], q[:, B[C.names[own][-1]]] = 1-b, b*(C.joints > 1); k = step_(-y, -1.30, -1.12)[:, None]; W = W*(1-k)+q*k
        return W
    P_ = len(C.hem); R = C.rows; tri = 0; at = np.array(C.at, float)[::-1] if C.at[0] > C.at[-1] else np.array(C.at, float)
    for p in range(P_):                                          # one panel after the other; above the slits their edges lie on each other, so the cloth is whole there
        s1, s0 = -at[p], -at[p+1]; hl, hp, hr = C.hem[p]; ut = np.clip((C.tips[p]-at[p])/(at[p+1]-at[p]), .06, .94); K = C.cols+(1 if (at[p+1]-at[p]) > .44 else 0); kt = int(np.clip(round(ut*K), 1, K-1)); u = np.concatenate([np.linspace(0, ut, kt+1), np.linspace(ut, 1, K-kt+1)[1:]]); s = s1+(s0-s1)*u; hem = np.interp(u, [0, ut, 1], [hl, hp, hr]); v = np.linspace(0, 1, R+1)**.92; S = np.tile(s, (R+1, 1)); Y = y0+(hem-y0)*v[:, None]
        Yf = Y; G = np.stack([surf(S[r], Yf[r]) for r in range(R+1)]); e = 1e-3
        dS = (np.stack([surf(S[r]+e, Yf[r]) for r in range(R+1)])-np.stack([surf(S[r]-e, Yf[r]) for r in range(R+1)])); dY = (np.stack([surf(S[r], Yf[r]+e) for r in range(R+1)])-np.stack([surf(S[r], Yf[r]-e) for r in range(R+1)])); N = unit(np.cross(dS, dY)); N = N*(-1 if N[..., 2].mean() > 0 else 1)      # one direction for the whole board: point by point, inside and outside would change places on a steep fold
        # below the slit a panel is a little narrower and lies like a feather over the next one
        free = np.where(u < ut, np.clip((hl+C.slit-Y)/C.slit, 0, 1), np.clip((hr+C.slit-Y)/C.slit, 0, 1)); T_ = unit(G[:, -1]-G[:, 0])[:, None]; side = (u-.5)*2; lap = np.clip((C.top-.06-Y)/.45, 0, 1); ends = (0 if p == 0 else 1)*(side < 0)+(0 if p == P_-1 else 1)*(side >= 0); G = G+T_*(side*(lap*C.lap*.55*ends-free*.0075))[..., None]+N*(lap*C.lap*.5*ends*(np.abs(side) if 2*p == P_-1 else -side*(1 if p < P_/2 else -1)))[..., None]      # like boards one over the other, stepping down from the middle to both sides
        if C.split: G = G-T_*(side*np.clip((1.25-Y)/.75, 0, 1)*C.split*((side > 0) if p == 0 else (side < 0)))[..., None]
        dn, ds = np.gradient(G, axis=0), np.gradient(G, axis=1); N = unit(np.cross(ds, dn)); N = N*(-1 if N[..., 2].mean() > 0 else 1)
        i = np.arange(R)[:, None]*(K+1)+np.arange(K)[None]; i = i.ravel(); t = np.concatenate([np.stack([i, i+1, i+K+2], 1), np.stack([i, i+K+2, i+K+1], 1)]); g, n = G.reshape(-1, 3), N.reshape(-1, 3); q = (S.ravel(), Y.ravel()); w = weights(*q, own=p if C.split else None); th = C.thick; C.corner = {**getattr(C, 'corner', {}), **({'left': G[-1, 0]} if p == 0 else {}), **({'right': G[-1, -1]} if p == P_-1 else {})}
        F.put(g+n*th/2, orient(g, t, n), n, outer, lambda x, w=w: w, False, True, 'cape'); F.put(g-n*th/2, orient(g, t, -n), -n, lining, lambda x, w=w: w, False, True, 'capein')
        ring = np.concatenate([np.arange(R)*(K+1), R*(K+1)+np.arange(K+1), (np.arange(R)[::-1])*(K+1)+K]); lowp = ring[3:-3] if 0 < p < P_-1 else ring[:-3] if p == 0 else ring[3:]      # the cut edge, right up the sides, because the boards lie apart there
        a, b = g[lowp]+n[lowp]*th/2, g[lowp]-n[lowp]*th/2; m = g.mean(0); T2 = unit(np.gradient(g[lowp], axis=0)); no = np.cross(T2, n[lowp]); no = no*np.sign((no*(g[lowp]-m)).sum(1))[:, None]; k = len(lowp); j = np.arange(k-1); et = np.concatenate([np.stack([j, j+1, j+k+1], 1), np.stack([j, j+k+1, j+k], 1)]); ev = np.concatenate([a, b]); en = unit(np.concatenate([no, no])); F.put(ev, orient(ev, et, en), en, edge, lambda x, w=w[lowp]: np.concatenate([w, w]), False, True, 'capeedge'); tri += 2*len(t)+len(et)
        for col, o in ((0, 1), (K, -1)):                         # a line on the edges that lie on top
            if (p == 0 and col == K) or (p == P_-1 and col == 0) or (0 < p < P_-1 and 2*p != P_-1 and (col == 0) != (p < P_/2)): continue
            c = np.arange(2, R+1)*(K+1)+col; a = g[c]+n[c]*(th/2+.0009); b = a+unit(g[c+o]-g[c])*.0045; j = np.arange(R-2); L_ = R-1; et = np.concatenate([np.stack([j, j+1, j+L_+1], 1), np.stack([j, j+L_+1, j+L_], 1)]); en = np.concatenate([n[c], n[c]]); F.put(np.concatenate([a, b]), orient(np.concatenate([a, b]), et, en), en, edge, lambda x, w=w[c]: np.concatenate([w, w]), False, False, 'capeline'); tri += len(et)
        if C.rib:                                                # the rib that ends in the point
            c = np.arange(R+1)*(K+1)+kt; cn = n[c]; cg = g[c]+cn*(th/2+.0035); x_ = unit(np.cross(cn, unit(np.gradient(g[c], axis=0)))); h = C.rib/2*np.linspace(1, .55, R+1)[:, None]; rv = np.concatenate([cg-cn*.0035-x_*h, cg, cg-cn*.0035+x_*h]); j = np.arange(R); L_ = R+1; rt = np.concatenate([np.stack([j+a_, j+1+a_, j+1+b_], 1) for a_, b_ in ((0, L_), (L_, 2*L_))]+[np.stack([j+a_, j+1+b_, j+b_], 1) for a_, b_ in ((0, L_), (L_, 2*L_))]); rn = unit(np.concatenate([cn-x_*.9, cn, cn+x_*.9])); F.put(rv, orient(rv, rt, rn), rn, ribs, lambda x, w=w[c]: np.concatenate([w, w, w]), False, True, 'caperib'); tri += len(rt)
    if C.teeth:
        nt, dy = C.teeth; g_ = (np.arange(2*nt)+.5)/nt-1; yb = C.hem[0][0]; th = C.thick
        for k in range(nt):
            s = np.repeat(np.linspace(-g_[2*k], -g_[2*k+1], 3)[None], 2, 0); y = np.array([[yb]*3, [dy]*3]); e = 1e-3; G = np.stack([surf(s[r_], np.full(3, yb))+V(0, y[r_, 0]-yb, 0) for r_ in (0, 1)]); N = np.stack([unit(np.cross(surf(s[0]+e, y[0])-surf(s[0]-e, y[0]), V(0, 1, 0)[None]))]*2); N = N*(-1 if N[..., 2].mean() > 0 else 1); g, n = G.reshape(-1, 3), N.reshape(-1, 3); w = weights(s.ravel(), np.full(6, yb)); t = np.array([(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)])
            for o, m in ((1, outer), (-1, lining)): F.put(g+n*o*th/2, orient(g, t, n*o), n*o, m, lambda x, w=w: w, False, True, 'cape' if o > 0 else 'capein')
            r_ = np.array([0, 3, 4, 5, 2]); a, b = g[r_]+n[r_]*th/2, g[r_]-n[r_]*th/2; no = unit(np.array([g[0]-g[2], g[0]-g[2]+V(0, -.1, 0), V(0, -1, 0), g[2]-g[0]+V(0, -.1, 0), g[2]-g[0]])); j = np.arange(4); et = np.concatenate([np.stack([j, j+1, j+6], 1), np.stack([j, j+6, j+5], 1)]); ev, en = np.concatenate([a, b]), np.concatenate([no, no]); F.put(ev, orient(ev, et, en), en, edge, lambda x, w=w[r_]: np.concatenate([w, w]), False, True, 'capeedge'); tri += 16
    if C.yoke: tri += yoke(F, C, cast, outer, lining, edge)
    if C.collar: tri += collar(F, C, cast, outer, lining, edge)
    print(f'   cape: {tri} triangles, {len(C.props)} moving parts', flush=True); return tri
def yoke(F, C, cast, outer, lining, edge, lift=.006):
    """The band from clasp to clasp over the shoulders. It stays outside the collar's circle (0.1165 m round x 0, z -0.022), so that the head can turn; the shoulder plates lie on top of it."""
    A = 33; E_ = 4; a = np.linspace(-1, 1, A)*C.open_; r = np.linspace(0, 1, E_); ab = np.abs(a); r1 = np.interp(ab, [0, 35, 70, 100, 117, C.open_], [.150, .168, .190, .172, .156, .136]); R = .1195+(r1-.1195)[:, None]*r[None]; ra = np.radians(a)[:, None]; X, Z = np.sin(ra)*R, -.022-np.cos(ra)*R; Y = np.zeros((A, E_))
    for i in range(A):
        for j in range(E_): h = cast((X[i, j], 1.80, Z[i, j]), (0, -1, 0), .40); Y[i, j] = max(1.80-h if h is not None else 0, 1.528-.35*(R[i, j]-.1195) if ab[i] < 62 else 1.43)
    Y = gaussian_filter(maximum_filter(Y, (3, 1)), (1.0, .5), mode='nearest')+lift; G = np.stack([X, Y, Z], -1); n = unit(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); n = n*(np.sign(n[..., 1].mean()) or 1); i = (np.arange(A-1)[:, None]*E_+np.arange(E_-1)[None]).ravel(); t = np.concatenate([np.stack([i, i+1, i+E_+1], 1), np.stack([i, i+E_+1, i+E_], 1)]); g, n = G.reshape(-1, 3), n.reshape(-1, 3); w = F.body_w(g); th = C.thick
    F.put(g+n*th, orient(g, t, n), n, outer, lambda x: w, False, True, 'capeyoke'); ring = np.concatenate([np.arange(E_), np.arange(1, A)*E_+E_-1, (A-1)*E_+np.arange(E_-1)[::-1]]); k = len(ring); j = np.arange(k-1); c0 = V(0, 1.52, -.022); no = unit((g[ring]-c0)*V(1, .2, 1))
    ev = np.concatenate([g[ring]+n[ring]*th, g[ring]-n[ring]*.004]); et = np.concatenate([np.stack([j, j+1, j+k+1], 1), np.stack([j, j+k+1, j+k], 1)]); en = np.concatenate([no, no]); F.put(ev, orient(ev, et, en), en, edge, lambda x: np.concatenate([w[ring], w[ring]]), False, True, 'capeyokeedge'); tri = len(t)+len(et)
    for s in (0, A-1): p = G[s].mean(0)+n.reshape(A, E_, 3)[s].mean(0)*(th+.001); q = unit(n.reshape(A, E_, 3)[s].mean(0)+V(0, 0, .5)); v, tt, nn = sf.turned(p, q, [(.009, .007), (.0145, .003), (.0150, -.006)], 6); F.put(v, tt, nn, edge, lambda x, k=(s, 1): np.repeat(w.reshape(A, E_, -1)[k][None], len(x), 0), False, True, 'capeclasp'); tri += len(tt)
    return tri
Cut.far, Cut.moves = 380, {}; Cut.make = staticmethod(lambda F, C, no: cape(F, C, no['outer'], no['lining'], no['edge'], no['ribs']))
c_ = lambda *q: dict(color=list(q)); SLATE = {'cape cloth': c_(.0155, .0190, .0270), 'cape lining': c_(.0300, .0350, .0460), 'worn edge': c_(.130, .098, .052)}      # only for pictures; the real colours are a table in kit.py
LONG.look = SLATE; SPLIT.look = {'cape cloth': c_(.0080, .0150, .0125), 'cape lining': c_(.0260, .0400, .0360), 'worn edge': c_(.120, .135, .135)}; BROAD.look = {'cape cloth': c_(.0170, .0175, .0175), 'cape lining': c_(.0230, .0330, .0190), 'worn edge': c_(.085, .090, .078)}
PARTS = dict(cape_long=LONG, cape_split=SPLIT, cape_broad=BROAD)
class Folding:                                                   # a pair of shutters of wing_plan.py as a part; the far version is built, not worn down from the near one
    def __init__(C, plan, look): import wing_kit as sw; C.plan, C.look, C.far, C.props, C.moves, C.sockets = plan, look, 390, sw.props(plan), sw.moves(plan), sw.sockets(plan); C.make = lambda F, _, no, fine=True: sw.make(F, plan, no, fine)
def wings(): import wing_plans as plans; return {k: Folding(getattr(plans, v), look) for k, v, look in plans.LIST}
