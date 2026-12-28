"""Clothes that hang. A garment is cut a little larger than the body, then gravity, the body under it and the places where it is held decide the folds.

  net(f, box, h, keep)            even quads over f = 0 (surface nets), only where keep(p) < 0; the open edges lie exactly on keep = 0. -> v, t, edge (bool per vertex)
  Solid(fs, box, step)            many distance fields as one grid: solid(p) -> distance, solid.push(p, gap) -> p outside of it
  drape(v, t, solid, ...)         -> v hanging. hold(v) 0..1: how firmly each point stays where it was cut (seams, belts, cuffs); room(v) -> (x) how much longer the cloth is than its cut
  hem(v, t, n, edge, w)           the edge turned in, so that cloth has a thickness where you see it
  finish(v, t, n_tris)            fewer triangles where it is flat, normals of the fine cloth
Units metres, y up. Nothing here knows about figures or bones.
"""
import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import dijkstra
from scipy.ndimage import map_coordinates
from figure import length, _decimate, weld
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

def grad(f, p, e=.003): return unit(np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)], -1))
def vnormals(v, t):
    f = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); n = np.zeros_like(v)
    for k in range(3): n[:, 0] += np.bincount(t[:, k], f[:, 0], len(v)); n[:, 1] += np.bincount(t[:, k], f[:, 1], len(v)); n[:, 2] += np.bincount(t[:, k], f[:, 2], len(v))
    return unit(n)

def net(f, box, h=.012, keep=None, relax=5, block=8):
    lo, hi = np.array(box[0], float), np.array(box[1], float); nb = np.ceil((hi-lo)/h/block).astype(int); n = nb*block; C = np.stack(np.meshgrid(*[lo[i]+(np.arange(nb[i])+.5)*block*h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); d = f(C); R = block*h*.87
    g = np.repeat(np.repeat(np.repeat(np.sign(d).reshape(nb), block, 0), block, 1), block, 2).astype(np.float32)*R; act = np.argwhere((np.abs(d) < R*1.9+h).reshape(nb)); o = np.stack(np.meshgrid(*[np.arange(block)]*3, indexing='ij'), -1).reshape(-1, 3)
    for i in range(0, len(act), 200): q = (act[i:i+200, None]*block+o[None]).reshape(-1, 3); g[q[:, 0], q[:, 1], q[:, 2]] = f(lo+q*h)
    s = g < 0; c = np.zeros(np.array(s.shape)-1, np.int8)
    for a in (0, 1):
        for b in (0, 1):
            for e in (0, 1): c += s[a:s.shape[0]-1+a, b:s.shape[1]-1+b, e:s.shape[2]-1+e]
    cells = np.argwhere((c > 0) & (c < 8)); at = -np.ones(c.shape, np.int32); at[tuple(cells.T)] = np.arange(len(cells)); P, N = np.zeros((len(cells), 3)), np.zeros(len(cells))
    for ax in range(3):
        u, w = [k for k in range(3) if k != ax]
        for a in (0, 1):
            for b in (0, 1):
                p0 = cells.copy(); p0[:, u] += a; p0[:, w] += b; p1 = p0.copy(); p1[:, ax] += 1; g0, g1 = g[tuple(p0.T)], g[tuple(p1.T)]; x = (g0 < 0) != (g1 < 0); r = p0[x].astype(float); r[:, ax] += g0[x]/(g0[x]-g1[x]); P[x] += r; N[x] += 1
    v = lo+P/N[:, None]*h; Q = []
    for ax in range(3):      # one quad for every edge of the grid that passes through the surface
        u, w = (ax+1)%3, (ax+2)%3; a = np.moveaxis(s, ax, 0); x = np.argwhere(a[1:] != a[:-1]); rest = [k for k in range(3) if k != ax]; e = np.zeros((len(x), 3), int); e[:, ax] = x[:, 0]; e[:, rest[0]] = x[:, 1]; e[:, rest[1]] = x[:, 2]
        ok = (e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < s.shape[u]-1) & (e[:, w] < s.shape[w]-1); e = e[ok]; inside = s[tuple(e.T)]; q = []
        for a_, b_ in ((-1, -1), (0, -1), (0, 0), (-1, 0)): k = e.copy(); k[:, u] += a_; k[:, w] += b_; q.append(at[tuple(k.T)])
        q = np.stack(q, 1); q[~inside] = q[~inside][:, ::-1]; Q.append(q)
    Q = np.concatenate(Q); Q = Q[(Q >= 0).all(1)]
    if keep is not None: Q = Q[(keep(v) < 0)[Q].sum(1) >= 2]
    used, Q = np.unique(Q, return_inverse=True); v, Q = v[used], Q.reshape(-1, 4); E = np.sort(np.concatenate([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]]), 1); E, cnt = np.unique(E, axis=0, return_counts=True); B = E[cnt == 1]; edge = np.zeros(len(v), bool); edge[B.reshape(-1)] = True
    A = _avg(E, len(v)); AB = _avg(B, len(v)) if len(B) else None
    for k in range(relax):
        m = A@v
        if AB is not None: m[edge] = (AB@v)[edge]
        n_ = grad(f, v); d = m-v; d -= n_*(d*n_).sum(1)[:, None]*.9; v = v+d*.6; v = v-grad(f, v)*f(v)[:, None]*.8
        if keep is not None and edge.any(): b = v[edge]; gk, gf = grad(keep, b), grad(f, b); gk = gk-gf*(gk*gf).sum(1)[:, None]; l = np.maximum((gk*gk).sum(1), .1)[:, None]; v[edge] = b-gk/l*np.clip(keep(b), -h, h)[:, None]*.8
    a = np.abs(length(v[Q[:, 0]]-v[Q[:, 2]])) < length(v[Q[:, 1]]-v[Q[:, 3]]); t = np.concatenate([Q[a][:, [0, 1, 2]], Q[a][:, [0, 2, 3]], Q[~a][:, [0, 1, 3]], Q[~a][:, [1, 2, 3]]]); return v, t, edge
def _avg(E, n): i = np.concatenate([E[:, 0], E[:, 1]]); j = np.concatenate([E[:, 1], E[:, 0]]); M = sparse.csr_matrix((np.ones(len(i)), (i, j)), (n, n)); d = np.maximum(np.asarray(M.sum(1)).ravel(), 1); return sparse.diags(1/d)@M

class Solid:
    def __init__(S, fs, box, step=.012):
        S.lo, S.step = np.array(box[0], float), step; n = np.ceil((np.array(box[1])-S.lo)/step).astype(int)+1; ax = [S.lo[i]+np.arange(n[i])*step for i in range(3)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); S.g = np.empty(len(P), np.float32)
        for i in range(0, len(P), 200000): S.g[i:i+200000] = np.min([f(P[i:i+200000]) for f in fs], 0)
        S.g = S.g.reshape(n)
    def __call__(S, p): return map_coordinates(S.g, ((p-S.lo)/S.step).T, order=1, mode='nearest')
    def push(S, p, gap):
        d = S(p)-gap; k = d < 0
        if not k.any(): return p, k
        q = p[k]; e = S.step*.6; g = unit(np.stack([S(q+e*np.eye(3)[i])-S(q-e*np.eye(3)[i]) for i in range(3)], -1)); p = p.copy(); p[k] = q-g*d[k][:, None]; return p, k

def drape(v, t, solid, hold=None, room=None, gap=.006, steps=110, inner=12, stiff=.30, g=9.8, dt=1/75, damp=.94, seed=1, wind=None, noise=.0015, belts=()):
    """hold: function of the cut points, 1 = sewn fast, 0 = free. room: function -> factor(s) by which the cloth is longer than its cut, (n,) or (n, 3) by direction. belts: [(function -> bool, gap)] cloth pressed onto the body there."""
    n = len(v); E = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); es = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); op = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); o = np.lexsort(es.T); es, op = es[o], op[o]; same = (es[1:] == es[:-1]).all(1); K = np.stack([op[1:][same], op[:-1][same]], 1)      # K: the two far corners of neighbouring triangles, they keep it from creasing like paper
    def rest(E):
        d = v[E[:, 1]]-v[E[:, 0]]
        if room is not None: r = np.asarray(room(v)); r = r[:, None]*np.ones(3) if r.ndim == 1 else r; d = d*(r[E[:, 0]]+r[E[:, 1]])/2
        return length(d)
    free = np.ones(n) if hold is None else 1-np.clip(hold(v), 0, 1)**3; free[free < .02] = 0; x0 = v.copy(); rng = np.random.default_rng(seed); x = v+rng.normal(0, noise, v.shape)*free[:, None]; old = x.copy(); sets = []
    for E_, soft in ((E, 1.), (K, stiff)): L = rest(E_); m = len(E_); wa, wb = free[E_[:, 0]], free[E_[:, 1]]; s = np.maximum(wa+wb, 1e-6); I = np.arange(m); val = np.maximum(np.bincount(E_.reshape(-1), minlength=n), 1); D = sparse.csr_matrix((np.concatenate([-np.ones(m), np.ones(m)]), (np.concatenate([I, I]), np.concatenate([E_[:, 0], E_[:, 1]]))), (m, n)); B = sparse.csr_matrix((np.concatenate([wa/s, -wb/s])*soft*2.3/np.concatenate([val[E_[:, 0]], val[E_[:, 1]]]), (np.concatenate([E_[:, 0], E_[:, 1]]), np.concatenate([I, I]))), (n, m)); sets.append((D, B, L, soft < 1))
    # cloth does not stretch: long threads through the weave carry the weight at once, instead of from stitch to stitch
    w0 = rest(E); G = sparse.csr_matrix((np.concatenate([w0, w0]), (np.concatenate([E[:, 0], E[:, 1]]), np.concatenate([E[:, 1], E[:, 0]]))), (n, n)); src = rng.choice(n, min(n, 420), replace=False); far = dijkstra(G, indices=src, limit=.34); A_, L_ = [], []
    for lo, hi, m in ((.05, .12, 14), (.12, .34, 16)):
        for q, i in zip(far, src): j = np.nonzero((q > lo) & (q < hi))[0]; j = rng.choice(j, min(m, len(j)), replace=False) if len(j) else j; A_.append(np.stack([np.full(len(j), i), j], 1)); L_.append(q[j]*.955)
    A_, L_ = np.concatenate(A_), np.concatenate(L_); m = len(A_); wa, wb = free[A_[:, 0]], free[A_[:, 1]]; sm = np.maximum(wa+wb, 1e-6); I = np.arange(m); val = np.maximum(np.bincount(A_.reshape(-1), minlength=n), 1); D = sparse.csr_matrix((np.concatenate([-np.ones(m), np.ones(m)]), (np.concatenate([I, I]), np.concatenate([A_[:, 0], A_[:, 1]]))), (m, n)); B = sparse.csr_matrix((np.concatenate([wa/sm, -wb/sm])*1.6/np.concatenate([val[A_[:, 0]], val[A_[:, 1]]]), (np.concatenate([A_[:, 0], A_[:, 1]]), np.concatenate([I, I]))), (n, m)); sets.append((D, B, L_, None))
    pull = np.zeros(3) if wind is None else np.asarray(wind, float)
    for k in range(steps):
        vel = (x-old)*damp; sp = length(vel)[:, None]; vel *= np.minimum(1, .012/np.maximum(sp, 1e-9)); old = x; x = x+(vel+(np.array([0, -g, 0])+pull)*dt*dt)*free[:, None]
        for i in range(inner):
            for D, B, L, bend in sets:
                d = D@x; l = length(d); c = (l-L)/np.maximum(l, 1e-9)
                if bend is None: c = np.maximum(c, 0)
                elif bend: c = np.minimum(c, 0)      # they only push apart: a fold may open, it may not close to a knife edge
                x = x+B@(d*c[:, None])
            if i%3 == 2 or i == inner-1: x, hit = solid.push(x, gap); old = np.where(hit[:, None], old+(x-old)*.55, old)
        if hold is not None: a = (1-free)[:, None]; x = x*(1-a*.5)+x0*a*.5
        for where, off in belts: b = where(x0); d = solid(x[b])-off; e = .008; q = x[b]; gr = unit(np.stack([solid(q+e*np.eye(3)[i])-solid(q-e*np.eye(3)[i]) for i in range(3)], -1)); x[b] = q-gr*np.maximum(d, 0)[:, None]*.5
    return x
def smooth(v, t, k=1, a=.5, edge=None):
    E = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); A = _avg(E, len(v))
    for _ in range(k): d = (A@v-v)*a; v = v+(d if edge is None else np.where(edge[:, None], 0, d))
    return v
def border(t): E = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); s = np.sort(E, 1); _, i, c = np.unique(s, axis=0, return_index=True, return_counts=True); return E[i[c == 1]]
def seam(v, t, k=10):
    """Runs a flat iron along the open edges, so that a hem is a line and not a fringe."""
    B = border(t)
    if not len(B): return v
    A = _avg(np.sort(B, 1), len(v)); e = np.zeros(len(v), bool); e[B.reshape(-1)] = True; v = v.copy()
    for _ in range(k): v[e] = v[e]*.45+(A@v)[e]*.55
    return v
def finish(v, t, tris): v = seam(v, t); fine, n = v, vnormals(v, t); q, k = _decimate(v, t, tris); q, k = weld(q, k, 1e-5); d, i = cKDTree(fine).query(q, k=6); w = 1/np.maximum(d, 1e-4); m = unit((n[i]*w[..., None]).sum(1)); m = np.where(length((n[i]*w[..., None]).sum(1))[:, None] < 1e-6, n[i[:, 0]], m); return q, k, m
def big(v, t, share=.08):
    """Without the scraps: pieces that hang on nothing would only fall to the floor."""
    from scipy.sparse.csgraph import connected_components
    m = len(v); c = connected_components(sparse.coo_matrix((np.ones(len(t)*2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(m, m)), directed=False)[1]; k = np.bincount(c[t[:, 0]], minlength=c.max()+1); t = t[k[c[t[:, 0]]] > share*len(t)]; u, i = np.unique(t, return_inverse=True); return v[u], i.reshape(-1, 3), u
def even(v, t, times=5):
    """Runs along every open edge and takes the jags out of it: a hem is a line."""
    B = border(t)
    if not len(B): return v
    v = v.copy(); u, b = np.unique(B, return_inverse=True); b = b.reshape(-1, 2); e = v[u]; k = np.bincount(b.ravel(), minlength=len(u))[:, None]
    for _ in range(times): s = np.zeros_like(e); np.add.at(s, b[:, 0], e[b[:, 1]]); np.add.at(s, b[:, 1], e[b[:, 0]]); e = e*.45+s/k*.55
    v[u] = e; return v
def hem(v, t, n, w=.010, inside=.005):
    """Turns every open edge inwards: a strip that runs from the edge back along the inside, square to the edge. Returns v, t, n of the whole."""
    B = border(t)
    if not len(B): return v, t, n
    u, B = np.unique(B, return_inverse=True); B = B.reshape(-1, 2); r = len(u); T = np.zeros((r, 3)); d = v[u][B[:, 1]]-v[u][B[:, 0]]
    for i in (0, 1): np.add.at(T, B[:, i], unit(d))
    m = unit(n[u]); T = unit(T); back = unit(np.cross(m, T)); sm = np.zeros_like(back); np.add.at(sm, B[:, 0], back[B[:, 1]]); np.add.at(sm, B[:, 1], back[B[:, 0]]); back = unit(back+sm*.5); e = v[u]; A, D = e-m*inside*.45-back*.0015, e-m*inside+back*w; k = len(v); F = np.concatenate([np.stack([B[:, 1], B[:, 0], B[:, 0]+r], 1), np.stack([B[:, 1], B[:, 0]+r, B[:, 1]+r], 1)])+k; J = np.concatenate([np.stack([B[:, 1]+k, B[:, 0]+k, B[:, 0]], 1), np.stack([B[:, 1]+k, B[:, 0], B[:, 1]], 1)]); near = J < k; J = np.where(near, u[np.where(near, J, 0)], J)
    return np.concatenate([v, A, D]), np.concatenate([t, F, J]), np.concatenate([n, unit(-back+m*.35), -m])
