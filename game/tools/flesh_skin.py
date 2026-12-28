"""Mesh and weights of the body in flesh.py.

  skin(level)            v, t, n: one closed skin, both sides, smooth normals. level 'near' (hero), 'mid' (enemies), 'far'
  weights(p)             (n, 48) for any points on or up to 6 cm off the skin, at most 4 per point, sum 1
  drive(M)               for tests: matrices of the 20 main bones -> all 48, by the rules in HELPERS
Results are kept in CAST_CACHE under a name made from flesh.py, so they are worked out again when the form changes.
"""
import os, sys, hashlib, time
import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.sparse.linalg import splu
from scipy.sparse.csgraph import connected_components
from skimage import measure
from figure import V, length, normals, snap
import flesh as fl
from flesh import unit, flip, S, E, W, H, K, A, T, HO, HX, HY, HZ, HM, FINGERS, THUMB
CACHE = os.environ.get('CAST_CACHE') or '/tmp'; TAG = hashlib.md5(b''.join(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), n), 'rb').read() for n in ('flesh.py', 'flesh_hand.py') if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), n)))).hexdigest()[:10]
step = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def kept(name, make):
    p = f'{CACHE}/flesh_{TAG}_{name}.npz'
    if os.path.exists(p): z = np.load(p); return [z[f'a{i}'] for i in range(len(z.files))]
    r = make(); np.savez(p+f'.{os.getpid()}.npz', **{f'a{i}': x for i, x in enumerate(r)}); os.replace(p+f'.{os.getpid()}.npz', p); return r

# ================================================================ skeleton
MAIN = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'toeL', 'legR', 'shinR', 'footR', 'toeR']
MPAR = ['', 'root', 'hips', 'spine', 'chest', 'neck', 'chest', 'armL', 'foreL', 'chest', 'armR', 'foreR', 'hips', 'legL', 'shinL', 'footL', 'hips', 'legR', 'shinR', 'footR']
h_ = lambda q: W+np.asarray(q, float)@HM.T
import flesh_hand as fh
_hb = lambda b: dict(curl=dict(axis=-unit(HM@fh.CURL[b]['axis']), fist=fh.CURL[b]['fist'], flat=fh.CURL[b]['flat']))      # minus: the axes of the hand are a left-handed set
#        name       parent    joint                       how it moves
_NEW = [('armTwist', 'arm', S+(E-S)*.30, dict(of='arm', twist=-.5, axis=unit(E-S))), ('foreTwist', 'fore', E+(W-E)*.55, dict(of='hand', twist=.55, axis=unit(W-E))), ('wrist', 'fore', W, dict(of='hand', mix=.5, twist=.9, axis=unit(W-E))), ('legTwist', 'leg', H+(K-H)*.30, dict(of='leg', twist=-.5, axis=unit(K-H))),
        ('clav', 'chest', V(.025, 1.535, .020), dict(of='arm', mix=.10)), ('bicep', 'arm', S+(E-S)*.60, dict(of='fore', mix=0, push=V(.004, 0, .010))), *[(b, par, h_(fh.JOINTS[b]*fl.HAND_SIZE), _hb(b)) for b, par in (('fingers', 'hand'), ('tips', 'fingers'), ('thumb', 'hand'), ('thumbTip', 'thumb'))]]
BONES, PARENTS, J, HELPERS = list(MAIN), list(MPAR), dict(root=V(0, 0, 0), hips=V(0, 1.005, -.008), spine=V(0, 1.12, -.018), chest=V(0, 1.27, -.028), neck=V(0, 1.585, -.04), head=V(0, 1.672, -.014)), {}
for s_, side in ((1, 'L'), (-1, 'R')):
    for n_, p_ in (('arm', S), ('fore', E), ('hand', W), ('leg', H), ('shin', K), ('foot', A), ('toe', T)): J[n_+side] = p_*V(s_, 1, 1)
for n_, par, of in (('hip', 'hips', 'leg'), ('knee', 'leg', 'shin'), ('shoulder', 'chest', 'arm'), ('elbow', 'arm', 'fore')):
    for side in 'LR': BONES.append(n_+side); PARENTS.append(par if par in MAIN else par+side); J[n_+side] = J[of+side]; HELPERS[n_+side] = dict(of=of+side, mix=.5)
for n_, x_ in (('elbow', unit(E-S)*.012), ('knee', unit(K-H)*.008), ('hip', V(-.001, -.007, -.010))): HELPERS[n_+'L']['push'], HELPERS[n_+'R']['push'] = x_, flip(x_)      # keeps the flesh round a bent joint, measured with flesh_test.py
def _mirror(r, side):
    o = {}
    for k, x in r.items(): o[k] = x+side if k == 'of' else _mirror(x, side) if k == 'curl' else x if side == 'L' or np.ndim(x) == 0 else x*V(-1, 1, 1) if k != 'axis' or 'fist' not in r else x*V(1, -1, -1)      # a turning axis mirrors the other way round than a direction
    return o
for n_, par, p_, r_ in _NEW:
    for s_, side in ((1, 'L'), (-1, 'R')): BONES.append(n_+side); PARENTS.append(par if par == 'chest' else par+side); J[n_+side] = p_*V(s_, 1, 1); HELPERS[n_+side] = _mirror(r_, side)
B = {n: i for i, n in enumerate(BONES)}; SWAP = [B[n[:-1]+'R'] if n[-1] == 'L' else B[n[:-1]+'L'] if n[-1] == 'R' else i for i, n in enumerate(BONES)]

# ================================================================ dense surface, left half, open at x = 0
def _axis(knots):
    """knots: position, step. Steps change smoothly between them."""
    x = [knots[0][0]]; kp, ks = np.array(knots, float).T
    while x[-1] < kp[-1]: x.append(x[-1]+np.interp(x[-1], kp, ks))
    return np.array(x)
def dense():
    ax = [_axis([(0, .0026), (.08, .0026), (.13, .0034), (.50, .0034), (.54, .0021), (.68, .0021)]), _axis([(-.006, .0034), (.02, .0026), (.05, .0034), (.80, .0034), (.85, .0021), (1.03, .0021), (1.08, .0034), (1.55, .0034), (1.62, .0022), (1.88, .0022)]), _axis([(-.20, .0034), (-.04, .0034), (-.02, .0017), (.12, .0017), (.14, .0026), (.25, .0026)])]
    b = 8; ax = [np.concatenate([a, a[-1]+(a[-1]-a[-2])*np.arange(1, 1+(-len(a)) % b)]) for a in ax]; nb = [len(a)//b for a in ax]; mid = [a.reshape(-1, b).mean(1) for a in ax]; half = [(a.reshape(-1, b)[:, -1]-a.reshape(-1, b)[:, 0])/2+.004 for a in ax]
    C = np.stack(np.meshgrid(*mid, indexing='ij'), -1).reshape(-1, 3); R = np.sqrt(sum(np.meshgrid(*[h*h for h in half], indexing='ij'))).ravel(); d = np.concatenate([fl.whole(C[i:i+60000]) for i in range(0, len(C), 60000)]); vol = np.repeat(np.repeat(np.repeat((np.sign(d)*.02).reshape(nb), b, 0), b, 1), b, 2).astype(np.float32); act = np.argwhere((np.abs(d) < R*1.8).reshape(nb)); o = np.stack(np.meshgrid(*[np.arange(b)]*3, indexing='ij'), -1).reshape(-1, 3)
    for i in range(0, len(act), 260): g = (act[i:i+260, None]*b+o[None]).reshape(-1, 3); vol[g[:, 0], g[:, 1], g[:, 2]] = fl.whole(np.stack([ax[k][g[:, k]] for k in range(3)], -1))
    v, t, *_ = measure.marching_cubes(vol, 0); v = np.stack([np.interp(v[:, k], np.arange(len(ax[k])), ax[k]) for k in range(3)], -1); t = t[:, ::-1]
    c = connected_components(sparse.coo_matrix((np.ones(3*len(t)), (t.ravel(), np.roll(t, 1, 1).ravel())), (len(v),)*2))[1]; k = np.bincount(c).argmax(); t = t[c[t[:, 0]] == k]; u, t = np.unique(t, return_inverse=True); return v[u], t.reshape(-1, 3)

# ================================================================ an even mesh over it
SIZE = dict(near=1., mid=1.55, far=3.6)
def edge(p, level='near'):
    """Wanted edge length at a point of the left half."""
    k = SIZE[level]; h = np.full(len(p), .0125); m = lambda c, r, r2, e: (lambda t: np.minimum(h, e*(1-t)+h*t))(step(length(p-c), r, r2))
    for c, r, r2, e in ((E, .055, .11, .0095), (K, .070, .14, .0105), (S, .070, .16, .0105), (H+V(-.02, -.02, .05), .06, .14, .0105), (A, .05, .10, .0085), (W, .03, .08, .0062)): h = m(c, r, r2, e)
    q = (p-W)@HM/fl.HAND_SIZE; hand = step(q[:, 2], -.02, .05)*(length(p-W) < .26); h = h*(1-hand)+hand*np.where(q[:, 2] > .078, .0036, .0046); h = np.where((p[:, 2] > .10) & (p[:, 1] < .06), np.minimum(h, .0056), h)
    q = (p-HO)/fl.HEAD_SIZE; hd = step(q[:, 1], -.17, -.10); f = np.where(q[:, 2] > .02, .0050, .0088); f = np.where((q[:, 2] > .05) & (np.abs(q[:, 1]) < .020) & (q[:, 0] > .010) & (q[:, 0] < .055), .0024, f); f = np.where((q[:, 2] > .06) & (q[:, 0] < .032) & (q[:, 1] < -.025) & (q[:, 1] > -.088), .0030, f); f = np.where((q[:, 0] > .064) & (length(q-V(.075, -.002, -.018)) < .040), .0032, f); h = h*(1-hd)+f*hd
    return h*(k if level != 'far' else np.clip(k*(.0085/np.maximum(h, 1e-4))**.35, 2.2, 5.))
def split_long(v, t, h, rounds=3):
    """Cuts edges longer than h, so that every cell gets enough points."""
    for _ in range(rounds):
        e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.reshape(3, -1).T; long_ = length(v[u[:, 0]]-v[u[:, 1]]) > np.minimum(h[u[:, 0]], h[u[:, 1]])
        if long_.mean() < .002: break
        nid = np.full(len(u), -1); nid[long_] = len(v)+np.arange(long_.sum()); v = np.concatenate([v, v[u[long_]].mean(1)]); h = np.concatenate([h, h[u[long_]].mean(1)]); m = nid[inv]; c = (m >= 0).sum(1); out = [t[c == 0]]
        for k in range(3):
            a, b, d = t[:, k], t[:, (k+1) % 3], t[:, (k+2) % 3]; ab, bd, da = m[:, k], m[:, (k+1) % 3], m[:, (k+2) % 3]; q = (c == 1) & (ab >= 0); out += [np.stack([a, ab, d], 1)[q], np.stack([ab, b, d], 1)[q]]; q = (c == 2) & (da < 0); out += [np.stack([b, bd, ab], 1)[q], np.stack([a, ab, bd], 1)[q], np.stack([a, bd, d], 1)[q]]
        q = c == 3; out += [np.stack([t[:, 0], m[:, 0], m[:, 2]], 1)[q], np.stack([m[:, 0], t[:, 1], m[:, 1]], 1)[q], np.stack([m[:, 2], m[:, 1], t[:, 2]], 1)[q], m[q]]; t = np.concatenate(out)
    return v, t
def _areas(v, t): n = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); a = np.linalg.norm(n, axis=1)/2; N = np.zeros_like(v); [np.add.at(N, t[:, k], n) for k in range(3)]; return np.bincount(t.ravel(), np.repeat(a/3, 3), len(v)), unit(N)
def even(v, t, level, seed=5, rounds=36):
    """Spreads points over the surface so that every point owns the same share (Lloyd), then joins neighbours."""
    v, t = split_long(v, t, edge(v, level)*.36); h = edge(v, level); a, N = _areas(v, t); lam = .9*h; F = np.concatenate([v, N*lam[:, None]], 1); rng = np.random.default_rng(seed); on = v[:, 0] < 1e-6
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, cnt = np.unique(e, axis=0, return_counts=True); rim = np.zeros(len(v), bool); rim[u[cnt == 1]] = True; rim &= on
    # points on the middle line first: along the outline, evenly
    bi = np.flatnonzero(rim); be = u[(cnt == 1) & rim[u].all(1)]; ln = np.bincount(be.ravel(), np.repeat(length(v[be[:, 0]]-v[be[:, 1]])/2, 2), len(v))[bi]; nb = max(8, int((ln/h[bi]).sum())); sb = F[rng.choice(bi, nb, False, (ln/h[bi]+1e-12)/(ln/h[bi]+1e-12).sum())]; wb = ln/h[bi]**3+1e-9
    for _ in range(80): l = cKDTree(sb).query(F[bi])[1]; m = np.bincount(l, wb, nb); sb = np.where(m[:, None] > 0, np.stack([np.bincount(l, wb*F[bi, k], nb) for k in range(6)], 1)/np.maximum(m, 1e-12)[:, None], sb)
    sb[:, 0] = 0; w = a/h**4; pr = np.where(rim, 0, a/h**2); n = int((a/h**2).sum()*1.1547)-nb//2; sd = F[rng.choice(len(v), n, False, pr/pr.sum())]
    for r in range(rounds):
        l = cKDTree(np.concatenate([sb, sd])).query(F, workers=2)[1]; q = l >= nb; m = np.bincount(l[q]-nb, w[q], n); c = np.stack([np.bincount(l[q]-nb, w[q]*F[q, k], n) for k in range(6)], 1); sd = np.where(m[:, None] > 0, c/np.maximum(m, 1e-20)[:, None], sd)
        if r < rounds-8: d = m == 0; sd[d] = F[rng.choice(len(v), d.sum(), False, pr/pr.sum())]
    al = np.concatenate([sb, sd]); l = cKDTree(al).query(F, workers=2)[1]; l[bi] = cKDTree(sb).query(F[bi])[1]
    for _ in range(12):                                          # every share one piece: loose bits go to a neighbour
        same = u[l[u[:, 0]] == l[u[:, 1]]]; c = connected_components(sparse.coo_matrix((np.ones(len(same)), (same[:, 0], same[:, 1])), (len(v),)*2), False)[1]; sz = np.bincount(c); o = np.lexsort((sz[c], l)); last = np.r_[l[o][1:] != l[o][:-1], True]; best = np.full(len(al), -1); best[l[o][last]] = c[o][last]; bad = c != best[l]
        if not bad.any(): break
        x = np.concatenate([u, u[:, ::-1]]); x = x[bad[x[:, 0]] & ~bad[x[:, 1]]]; l[x[:, 0]] = l[x[:, 1]]
    q = l[t]; q = q[(q[:, 0] != q[:, 1]) & (q[:, 1] != q[:, 2]) & (q[:, 2] != q[:, 0])]; k = q.argmin(1); q = np.stack([q[np.arange(len(q)), (k+i) % 3] for i in range(3)], 1); q = np.unique(q, axis=0); used, q = np.unique(q, return_inverse=True); P = al[used, :3]; mid = used < nb; return P, q.reshape(-1, 3), mid
def _onto(P, mid, it=3): P = snap(fl.FORM, P, it, .006); P[mid, 0] = 0; return P
def relax(P, t, mid, rounds=4):
    for _ in range(rounds):
        e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); G = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(P),)*2).tocsr(); G = ((G+G.T) > 0).astype(float); c = (G@P)/np.asarray(G.sum(1)); N = normals(fl.FORM, P); d = c-P; d -= N*(d*N).sum(1)[:, None]; d[mid] = 0; P = _onto(P+d*.45, mid, 2)
    return P
def _skin(level):
    v, t = kept('dense', dense); P, q, mid = even(v, t, level); P = relax(_onto(P, mid), q, mid); n = len(P); N = normals(fl.FORM, P, .0011 if level == 'near' else .0022); N[mid, 0] = 0; N = unit(N); other = np.cumsum(~mid)-1+n; other[mid] = np.flatnonzero(mid); P2 = np.concatenate([P, flip(P[~mid])]); N2 = np.concatenate([N, flip(N[~mid])]); return P2, np.concatenate([q[:, ::-1], other[q]]), N2
def closed(v, t, n):
    """Tiny holes, at the lips of the far version, are closed with a fan. No new points."""
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); have = set(map(tuple, e.tolist())); nxt = {}
    for a, b in have:
        if (b, a) not in have: nxt[b] = a                      # the open side, walked the other way round
    new = []
    while nxt:
        a = next(iter(nxt)); L = [a]; x = nxt.pop(a)
        while x != a and x in nxt: L.append(x); x = nxt.pop(x)
        if x == a and len(L) > 2: new += [(L[0], L[i], L[i+1]) for i in range(1, len(L)-1)]
    return v, (np.concatenate([t, np.array(new, t.dtype)]) if new else t), n
def skin(level='near'): return kept('skin_'+level, lambda: closed(*_skin(level)))

# ================================================================ weights
def _graph(v, t):
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); c = 0
    G = sparse.csr_matrix((len(v),)*2)
    for k in range(3):                                           # cotangent weights, kept positive
        a, b, o = t[:, k], t[:, (k+1) % 3], t[:, (k+2) % 3]; x, y = v[a]-v[o], v[b]-v[o]; w = np.clip((x*y).sum(1)/np.maximum(np.linalg.norm(np.cross(x, y), axis=1), 1e-12), .05, 5)/2; G = G+sparse.coo_matrix((w, (a, b)), (len(v),)*2).tocsr()
    return G+G.T
def flow(G, zero, one):
    """0 where `zero`, 1 where `one`, and in between as heat would spread over the skin."""
    x = one.astype(float); f = ~(zero | one); L = sparse.diags(np.asarray(G.sum(1)).ravel())-G; x[f] = splu(L[f][:, f].tocsc()).solve(G[f][:, one]@np.ones(one.sum())); return np.clip(x, 0, 1)
def _weights(level='near'):
    v, t, n = skin(level); G = _graph(v, t); Q = np.zeros((len(v), len(BONES))); left = v[:, 0] >= -1e-9; put = lambda k, x: Q.__setitem__((slice(None), B[k]), Q[:, B[k]]+x)
    def three(a, A_, H_, C_, m): put(A_, m*np.clip(1-2*a, 0, 1)); put(H_, m*(1-np.abs(2*a-1))); put(C_, m*np.clip(2*a-1, 0, 1))
    p = v*V(1, 1, 1); d_arm, d_leg, d_tr = fl._armhand(np.abs(p*V(1, 0, 0))+p*V(0, 1, 1)), fl._leg(np.abs(p*V(1, 0, 0))+p*V(0, 1, 1)), fl._trunk(np.abs(p*V(1, 0, 0))+p*V(0, 1, 1)); ua, th = unit(E-S), unit(K-H)
    ta = (v-S)@ua; arm = flow(G, (d_arm > .060) | (ta < -.085) | (v[:, 0] < .02), (ta > .115) & (d_arm < .012) & (v[:, 0] > 0)); tl = (v-H)@th; leg = flow(G, (v[:, 1] > 1.075) | (v[:, 0] <= 1e-6) | ((d_leg > .060) & (v[:, 1] > .72)), (tl > .135) & (v[:, 0] > 1e-6) & ((d_leg < .02) | (v[:, 1] < .60)))
    ho = (v-HO)/fl.HEAD_SIZE; dh = fl.hf.HEADF(np.where(np.abs(ho) < .3, ho, .3)); jaw = (v[:, 1] > 1.60) & (dh < .004) & ((ho[:, 1] > -.045) | (ho[:, 2] > .028)); hd = flow(G, v[:, 1]+.25*v[:, 2] < 1.590, jaw); nk = step(v[:, 1]+.45*v[:, 2], 1.500, 1.605)
    y = v[:, 1]+.10*v[:, 2]; sp, ch = step(y, J['spine'][1]-.075, J['spine'][1]+.070), step(y, J['chest'][1]-.080, J['chest'][1]+.075)
    # one side, then the mirror image through nearest points of the other half
    m = arm; three(arm, 'chest', 'shoulderL', 'armL', m*0+(arm > 0)*1.); body = 1-(arm > 0); ub = Q[:, B['chest']]+body; Q[:, B['chest']] = 0; upper = Q[:, B['armL']].copy()
    lowers = np.zeros(len(v)); L0 = Q.copy()*0; hb, hc = np.clip(1-2*leg, 0, 1), 1-np.abs(2*leg-1); hl = np.clip(2*leg-1, 0, 1)
    # arm chain
    u = ta/np.linalg.norm(E-S); el = step((v-E)@unit(ua+unit(W-E)), -.062, .062); uf = ((v-E)@unit(W-E))/np.linalg.norm(W-E); z = (v-W)@HZ; Q[:, B['armL']] = 0; up1 = upper*np.clip(1-2*el, 0, 1); put('elbowL', upper*(1-np.abs(2*el-1))); fo = upper*np.clip(2*el-1, 0, 1)
    tw = 1-step(u, .22, .66); N_ = n; front = step((n@unit(V(.1, .1, 1))), -.1, .75); bi = .75*front*step(u, .30, .52)*(1-step(u, .70, .90)); put('armTwistL', up1*tw); put('bicepL', up1*(1-tw)*bi); put('armL', up1*(1-tw)*(1-bi))
    f1, wr, ha = step(uf, .16, .60), step(z, -.050, -.006), step(z, -.010, .026); put('foreL', fo*(1-f1)); put('foreTwistL', fo*f1*(1-wr)); put('wristL', fo*wr*(1-ha)); hn = fo*ha
    fw = fh.WEIGHTS((v-W)@HM/fl.HAND_SIZE)
    for k, b in enumerate(('hand', 'fingers', 'tips', 'thumb', 'thumbTip')): put(b+'L', hn*fw[:, k])
    # leg chain
    put('hipL', hc*(leg > 0)); ul = tl/np.linalg.norm(K-H); kn = step((v-K)@unit(th+unit(A-K)), -.068, .068); lt = 1-step(ul, .24, .62); g1 = hl*np.clip(1-2*kn, 0, 1); put('legTwistL', g1*lt); put('legL', g1*(1-lt)); put('kneeL', hl*(1-np.abs(2*kn-1))); s1 = hl*np.clip(2*kn-1, 0, 1)
    an = step((v-A)@unit(unit(A-K)*.8+V(0, 0, .45)), -.045, .035); to = step((v-T)@unit(T-A)*1., -.020, .018); put('shinL', s1*(1-an)); put('toeL', s1*an*to); put('footL', s1*an*(1-to))
    # collarbone: takes skin of the upper chest and shoulder blade along
    cl = step(v[:, 0], .000, .125)*step(v[:, 1], 1.33, 1.46)*(1-step(v[:, 1]-.30*np.abs(v[:, 0]), 1.555, 1.655)); hips_share = np.where(leg > 0, hb, 1.)
    i = cKDTree(v).query(flip(v))[1]; QR = Q[i][:, SWAP]; ubR, hR, clR = ub[i], hips_share[i], cl[i]; trunk = np.clip(ub+ubR-1, 0, 1)*np.clip(hips_share+hR-1, 0, 1); O = Q+QR
    c_ = trunk*sp*ch*(1-nk); O[:, B['hips']] += trunk*(1-sp); O[:, B['spine']] += trunk*sp*(1-ch); k = np.where(left, cl, 0)*.85; kR = np.where(v[:, 0] < 1e-9, clR, 0)*.85; O[:, B['clavL']] += c_*k; O[:, B['clavR']] += c_*kR; O[:, B['chest']] += c_*(1-k-kR); O[:, B['neck']] += trunk*sp*ch*nk*(1-hd); O[:, B['head']] += trunk*sp*ch*nk*hd
    O = np.maximum(O, 0); O /= np.maximum(O.sum(1, keepdims=True), 1e-9); g = sparse.diags(1/np.asarray(G.sum(1)).ravel())@G; fine = (step(np.abs(z), .04, .07)*(np.abs(v[:, 0]) > .5)); fine = np.maximum(fine, fine[i])[:, None]
    for _ in range(3): O = O*(.5+.5*fine)+(g@O)*(.5-.5*fine)
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); U = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),)*2).tocsr(); U = ((U+U.T) > 0).astype(float); U = sparse.diags(1/np.asarray(U.sum(1)).ravel())@U; a = np.abs(v*V(1, 0, 0))+v*V(0, 1, 1); k = (1-step(length(a-V(.178, 1.425, -.030)), .085, .170))[:, None]*.65
    for _ in range(40): O = O*(1-k)+(U@O)*k                      # wide weights round the armpit: with the arm overhead the back runs into it in one line
    return [four(O)]
def four(O): o = np.sort(O, 1)[:, -5][:, None]; O = np.where((O > o) & (O >= 1e-3), O, 0); return O/O.sum(1, keepdims=True)      # above the fifth: where the fourth and fifth are equal, on the middle line, both go
def skin_weights(level='near'): return kept('w_'+level, lambda: _weights(level))[0]
class _Near: tree = None
def weights(p, k=6):
    p = np.asarray(p, float)
    if _Near.tree is None: _Near.v, _, _Near.n = skin('near'); _Near.w = skin_weights('near'); _Near.tree = cKDTree(_Near.v)
    q = p.copy(); d = fl.FORM(q); m = np.abs(d) > .0015
    for _ in range(3):
        if m.any(): q[m] -= normals(fl.FORM, q[m], .003)*fl.FORM(q[m])[:, None]*.95
    r, i = _Near.tree.query(q, k); w = 1/np.maximum(r, 1e-5)**2; w /= w.sum(1, keepdims=True); return four((_Near.w[i]*w[..., None]).sum(1))

# ================================================================ the three spare bytes of a vertex (offsets 17, 18, 19), read by src/render/figures.js
def fold_marks(p, w=None):
    """For cloth and suit: which joint a point folds with (1 elbow L, 2 R, 3 knee L, 4 R, 5 shoulder L, 6 R, 7 hip L, 8 R, 9 waist) and how strongly. (n, 3) bytes: 0, joint, strength."""
    w = weights(p) if w is None else w; near = lambda a, b, h: (lambda s: 4*s*(1-s))(np.clip(a/np.maximum(a+b+h, 1e-9)+h/np.maximum(a+b+h, 1e-9)/2, 0, 1)); c = lambda *n: sum(w[:, B[k]] for k in n); L = []
    for s_ in 'LR': L += [(1+(s_ == 'R'), near(c('arm'+s_, 'bicep'+s_, 'armTwist'+s_), c('fore'+s_, 'foreTwist'+s_), c('elbow'+s_))), (3+(s_ == 'R'), near(c('leg'+s_, 'legTwist'+s_), c('shin'+s_), c('knee'+s_))), (5+(s_ == 'R'), near(c('chest', 'clav'+s_), c('arm'+s_, 'armTwist'+s_), c('shoulder'+s_))*(c('shoulder'+s_, 'arm'+s_, 'armTwist'+s_) > .02)), (7+(s_ == 'R'), near(c('hips'), c('leg'+s_, 'legTwist'+s_), c('hip'+s_))*(c('hip'+s_, 'leg'+s_, 'legTwist'+s_) > .02))]
    L.append((9, near(c('hips'), c('chest'), c('spine'))*(c('spine') > .02))); K_ = np.array([k for k, _ in L]); G = np.stack([g for _, g in L], 1); o = np.sort(G, 1); i = G.argmax(1); return np.stack([np.zeros(len(p)), K_[i], np.clip(o[:, -1]-o[:, -2], 0, 1)*255], 1).astype(np.uint8)      # minus the second strongest: 0 where the joint changes
def skin_marks(p, beard=0.):
    """For bare skin: beard shadow, blood under the skin, how thin it is. (n, 3) bytes."""
    q = np.abs(p-HO)*V(1, 0, 0)+(p-HO)*V(0, 1, 1); q = q/fl.HEAD_SIZE; g = lambda c, r: np.exp(-(length(q-V(*c))/r)**2); hd = q[:, 1] > -.16; ear = (q[:, 0] > .066)*step(q[:, 0], .066, .074)*(length(q-V(.075, -.002, -.018)) < .045); rim_ = step(length((q-V(.075, -.002, -.018))*V(0, 1, 1)), .020, .030)
    blood = np.maximum.reduce([90*g((.043, -.034, .066), .022), 140*g((0, -.032, .102), .015), 140*ear, 110*g((0, -.068, .086), .020)*(np.abs(q[:, 1]+.068) < .013)]); thin = np.maximum(ear*(150+105*rim_), 120*g((.010, -.041, .092), .007)); jaw = step(-q[:, 1], .045, .070)*step(q[:, 2], -.010, .030)*(1-step(-q[:, 1], .125, .150)); lip_ = (np.abs(q[:, 1]+.068) < .011)*(q[:, 0] < .026)
    a = np.abs(p[:, :1])*V(1, 0, 0)+p*V(0, 1, 1); u = (a-W)@HM/fl.HAND_SIZE; hand = (length(a-W) < .24) & (u[:, 2] > .02); kn = np.max([np.exp(-(length(u-P[i])/.011)**2) for P, _ in FINGERS for i in (0, 1)]+[np.exp(-(length(u-P[3])/.012)**2) for P, _ in FINGERS], 0); web_ = np.exp(-((u[:, 2]-.112)/.007)**2)*(np.min([np.abs(u[:, 0]-x) for x in (.0182, -.0038, -.0252)], 0) < .004)
    return np.stack([255*beard*jaw*(1-lip_)*hd, np.where(hand, 110*kn, blood*hd), np.where(hand, 100*web_, thin*hd)], 1).clip(0, 255).astype(np.uint8)

# ================================================================ the helper rules in Python, for tests and pictures
def _q(R):
    t = np.trace(R); w = np.sqrt(max(0, 1+t))/2; x = V(R[2, 1]-R[1, 2], R[0, 2]-R[2, 0], R[1, 0]-R[0, 1])
    if w > 1e-3: return np.r_[x/(4*w), w]
    e, u = np.linalg.eigh((R+R.T)/2); return np.r_[u[:, 2], 0.]
_mul = lambda a, b: np.r_[a[3]*b[:3]+b[3]*a[:3]+np.cross(a[:3], b[:3]), a[3]*b[3]-a[:3]@b[:3]]
def _turn(ax, a): ax = unit(ax); x, y, z = ax; c, s = np.cos(a), np.sin(a); C = 1-c; return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s], [y*x*C+z*s, c+y*y*C, y*z*C-x*s], [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])
def _share(q, k): q = q if q[3] >= 0 else -q; s = np.linalg.norm(q[:3]); return np.eye(3) if s < 1e-6 else _turn(q[:3], 2*np.arctan2(s, q[3])*k)
def drive(M, fist=0., rules=None, joints=None):
    """M: (20, 4, 4) skin matrices of the main bones (points at rest -> posed). Returns (48, 4, 4)."""
    O = np.zeros((len(BONES), 4, 4)); O[:20] = M; rules = rules or HELPERS; J = joints or globals()['J']
    for i in range(20, len(BONES)):
        n = BONES[i]; r = rules[n]; P = O[B[PARENTS[i]]]; R = np.eye(3); push = 0
        if 'curl' in r: f = fist if np.ndim(fist) == 0 else fist[n[-1] == 'R']; R = _turn(r['curl']['axis'], r['curl']['fist']*f if f >= 0 else r['curl']['flat']*-f)
        else:
            o = r['of']; X = O[B[PARENTS[B[o]]]][:3, :3].T@O[B[o]][:3, :3]; q = _q(X); a = r.get('axis')
            if a is None: R = _share(q, r['mix']); bend = 2*np.arccos(min(1, abs(q[3])))
            else: tw = np.r_[a*(q[:3]@a), q[3]]; tw = tw/max(np.linalg.norm(tw), 1e-9); sw = _mul(q, np.r_[-tw[:3], tw[3]]); an = 2*np.arctan2(tw[:3]@a, tw[3]); an = (an+np.pi) % (2*np.pi)-np.pi; R = _share(sw, r.get('mix', 0))@_turn(a, an*r['twist']); bend = 2*np.arccos(min(1, abs(sw[3])))
            if 'push' in r: push = r['push']*min(bend/(np.pi/2), 1.444)
        j = J[n]; W_ = P[:3, :3]@R; O[i, :3, :3] = W_; O[i, :3, 3] = P[:3, :3]@(j+push)+P[:3, 3]-W_@j; O[i, 3, 3] = 1
        if 'of' in r and np.linalg.norm(j-J[r['of']]) < 1e-4: O[i, :3, 3] = O[B[r['of']], :3, :3]@j+O[B[r['of']], :3, 3]+P[:3, :3]@(push*np.ones(3))-W_@j      # it sits on the joint it serves, also when that joint is lifted
    return O
def bent(v, n, w, O): M = np.einsum('nb,bij->nij', w, O); p = np.einsum('nij,nj->ni', M[:, :3, :3], v)+M[:, :3, 3]; return p, unit(np.einsum('nij,nj->ni', M[:, :3, :3], n))

if __name__ == '__main__':
    for l in sys.argv[1:] or ['near']:
        t0 = time.time(); v, t, n = skin(l); e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); print(f'{l}: {len(v)} points, {len(t)} triangles, edges not shared by two {np.sum(c != 2)}, Euler {len(v)-len(u)+len(t)}, {time.time()-t0:.0f} s', flush=True); w = skin_weights(l); print('   weights', w.shape, 'most per point', (w > 0).sum(1).max(), 'bones used', (w.sum(0) > 0).sum(), f'{time.time()-t0:.0f} s', flush=True)
