"""Takes triangles out of finished machine models: python foes_lean.py <folder with the full .bin files and foes.json> [name ...] [--out folder]
Edges fall in the order in which the shape changes least (quadric error, weighted by area), never across the border of two paints. The far model starts from the coarse one, without what nobody can see and without the small loose parts. Shade in corners and worn edges are taken from the full model, so nothing is baked again.
Run foes_build.py first for the full models, then this. TARGET: triangles near and far, and the smallest loose part (metres) that the far model keeps."""
import sys, os, json, struct, heapq, math, time
import numpy as np
import bpy  # noqa: F401  brings mathutils
from mathutils.bvhtree import BVHTree
from mathutils import Vector
TARGET = {'warden': (9600, 1950, .07), 'mule': (9800, 1950, .07), 'needle': (9200, 1950, .055), 'stage': (5200, 1600, .07), 'cradle': (17000, 3900, .11)}
DT = np.dtype([('p', '<f4', 3), ('n', 'i1', 3), ('ao', 'u1'), ('m', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)])


def load(path): b = open(path, 'rb').read(); nv, ni, _, _ = struct.unpack('<4I', b[:16]); return np.frombuffer(b, DT, nv, 16).copy(), np.frombuffer(b, '<u4', ni, 16+nv*28).reshape(-1, 3).astype(int)


def quad(n, d, w): q = np.append(n, d); return np.outer(q, q)*w
def best(Q, a, b):
    """where the joined corner should lie, and what that costs"""
    c = [a, b, (a+b)/2]; A = Q[:3, :3]
    if abs(np.linalg.det(A)) > 1e-12*max(1e-9, np.trace(A))**3:
        x = np.linalg.solve(A, -Q[:3, 3])
        if np.linalg.norm(x-c[2]) < 1.5*np.linalg.norm(a-b): c.append(x)
    e = [float(np.append(x, 1)@Q@np.append(x, 1)) for x in c]; k = int(np.argmin(e)); return max(0., e[k]), c[k]


GOLD = np.random.default_rng(4).normal(size=(48, 3)); GOLD /= np.linalg.norm(GOLD, axis=1)[:, None]
def hidden(P, T, B, all_=False):
    """triangles nobody can ever see: every way out from their middle is closed by their own bone (all_: by the whole machine as it stands, close by)"""
    a, b, c = (P[T[:, i]] for i in range(3)); n = np.cross(b-a, c-a); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-14)[:, None]; mid = (a+b+c)/3; o = np.zeros(len(T), bool); L = P.tolist()
    for bo in ([None] if all_ else np.unique(B)):
        i = np.arange(len(T)) if all_ else np.where(B == bo)[0]; tree = BVHTree.FromPolygons(L, T[i].tolist()); far = .3 if all_ else 9.
        def shut(x, m):
            q = GOLD+m*1.02; q /= np.linalg.norm(q, axis=1)[:, None]; v = Vector(x+m*.0015); return all(tree.ray_cast(v, Vector(d), far)[0] is not None for d in q)
        for f in i:              # the middle first, then the corners and the edges, a little drawn in: one place that shows is enough to stay
            p = [mid[f]]+[k+(mid[f]-k)*.1 for k in (a[f], b[f], c[f], (a[f]+b[f])/2, (b[f]+c[f])/2, (c[f]+a[f])/2)]; o[f] = all(shut(x, n[f]) for x in p)
    return o


WEIGHT = np.ones(16); WEIGHT[[9, 5]] = 9; WEIGHT[[8, 11, 12]] = 3; WEIGHT[[2, 4]] = .6; WEIGHT[0] = 3      # eyes and lamps are what a player reads; the coral panels carry thin slats
FARW = WEIGHT.copy(); FARW[0] = 1; FARW[11] = 14
def lean(P, T, M, B, most, W=WEIGHT):
    """P corners (welded by place and bone), T triangles, M paint and B bone of each triangle -> the same with at most `most` triangles"""
    P = P.copy(); T = T.copy(); alive = np.ones(len(T), bool); of = [set() for _ in P]
    for f, t in enumerate(T):
        for v in t: of[v].add(f)
    a, b, c = (P[T[:, i]] for i in range(3)); N = np.cross(b-a, c-a); L = np.linalg.norm(N, axis=1); N = N/np.maximum(L, 1e-14)[:, None]; Q = np.zeros((len(P), 4, 4)); edge = {}
    for f, t in enumerate(T):
        q = quad(N[f], -N[f]@P[t[0]], L[f]/2*W[M[f]])
        for v in t: Q[v] += q
        for i in range(3): e = tuple(sorted((int(t[i]), int(t[(i+1) % 3])))); edge.setdefault(e, []).append(f)
    for (u, v), fs in edge.items():          # open edges and borders between paints hold their line
        if len(fs) == 2 and M[fs[0]] == M[fs[1]]: continue
        for f in fs:
            d = P[v]-P[u]; l2 = d@d; m = np.cross(d, N[f]); k = np.linalg.norm(m)
            if k > 1e-12: m = m/k; q = quad(m, -m@P[u], l2*(1.2 if len(fs) == 2 else .8)*W[M[f]]); Q[u] += q; Q[v] += q
    stamp = np.zeros(len(P), int); heap = []; gone = np.zeros(len(P), bool); n = len(T)
    def push(u, v): e, x = best(Q[u]+Q[v], P[u], P[v]); heapq.heappush(heap, (e+1e-12*float((P[u]-P[v])@(P[u]-P[v])), u, v, int(stamp[u]), int(stamp[v]), tuple(x)))
    for u, v in edge: push(u, v)
    while n > most and heap:
        e, u, v, su, sv, x = heapq.heappop(heap)
        if gone[u] or gone[v] or stamp[u] != su or stamp[v] != sv: continue
        x = np.array(x); both = of[u] & of[v]; ring = lambda w: {int(k) for f in of[w] for k in T[f]}-{u, v}; third = {int(k) for f in both for k in T[f]}-{u, v}
        if ring(u) & ring(v) != third: continue                                 # it would pinch the surface
        ok = True
        for w, o in ((u, v), (v, u)):
            for f in of[w]-both:
                t = T[f]; q = [x if k == w else P[k] for k in t]; m = np.cross(q[1]-q[0], q[2]-q[0]); l = math.sqrt(m@m); p = [P[k] for k in t]; m0 = np.cross(p[1]-p[0], p[2]-p[0]); l0 = math.sqrt(m0@m0)
                if l < 1e-10 or l0 > 1e-10 and m@m0 < .35*l*l0: ok = False; break
            if not ok: break
        if not ok: continue
        P[u] = x; Q[u] += Q[v]; gone[v] = True; stamp[u] += 1
        for f in both:
            alive[f] = False; n -= 1
            for k in T[f]: of[k].discard(f)
        for f in list(of[v]): T[f][T[f] == v] = u; of[u].add(f)
        of[v] = set()
        for w in {int(k) for f in of[u] for k in T[f]}-{u}: push(min(u, w), max(u, w))
    return P, T[alive], M[alive], B[alive]


def parts(T, n):
    up = np.arange(n)
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for t in T:
        r = root(t[0])
        for k in t[1:]: up[root(k)] = r
    return np.array([root(t[0]) for t in T])


def make(name, src, out, far):
    V, T = load(os.path.join(src, name+('_far' if far else '')+'.bin')); near, less, small = TARGET[name]; most = less if far else near; P = V['p'].astype(float); fb, fm = V['b'][T[:, 0], 0].astype(int), V['m'][T[:, 0], 0].astype(int); uv = V['m'][:, 2:].astype(int); print_ = (uv[T].sum(2) > 0).any(1)
    # corners that lie at the same place on the same bone are one
    key = np.column_stack([np.round(P/1e-5).astype(np.int64), V['b'][:, 0].astype(np.int64)]); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); W = P[first]; F = inv[T]; ok = ~print_ & (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F0, M0, B0 = F[ok], fm[ok], fb[ok]
    gone = hidden(W, F0, B0) | hidden(W, F0, B0, True) if far else np.zeros(len(F0), bool)
    F0, M0, B0 = F0[~gone], M0[~gone], B0[~gone]
    if far:          # what is smaller than a few pixels at that distance goes as a whole; lamps stay, they speak
        r = parts(F0, len(W)); keep = np.ones(len(F0), bool)
        for k in np.unique(r):
            i = r == k; q = W[F0[i]].reshape(-1, 3); d = np.sort(q.max(0)-q.min(0)); eye = M0[i].max() == 9
            if d[1]*d[2] < small*small and not eye: keep[i] = False
        F0, M0, B0 = F0[keep], M0[keep], B0[keep]
    print(f"  {name} {'far' if far else 'near'}: {gone.sum()} never seen, {len(F0)} left to thin out", flush=True); D = np.where(print_)[0]; kept = len(D) if not far else 0; P1, F1, M1, B1 = lean(W, F0, M0, B0, most-kept, FARW if far else WEIGHT)
    # shade, wear: from the nearest place of the full model on the same bone
    solid = np.where(~print_)[0]; tree = {b: (BVHTree.FromPolygons(P.tolist(), T[solid[fb[solid] == b]].tolist()), solid[fb[solid] == b]) for b in np.unique(fb[solid])}
    a, b, c = (P1[F1[:, i]] for i in range(3)); fn = np.cross(b-a, c-a); ar = np.linalg.norm(fn, axis=1); fn /= np.maximum(ar, 1e-14)[:, None]; mid = (a+b+c)/3; of = {}
    for f, t in enumerate(F1):
        for k in range(3): of.setdefault((int(t[k]), int(B1[f])), []).append((f, k))
    rows, index, cos, recs = {}, np.zeros((len(F1), 3), int), math.cos(math.radians(42)), []
    for (v, bo), l in of.items():
        fs = np.array([f for f, _ in l]); N = fn[fs]
        for i, (f, k) in enumerate(l):
            n = (N*(ar[fs]*(N@N[i] > cos))[:, None]).sum(0); n /= max(1e-12, np.linalg.norm(n)); q = np.round(n*127).astype(int); kk = (v, bo, *q, int(M1[f]))
            if kk not in rows:
                x = P1[v]+(mid[f]-P1[v])*.22; t, ids = tree[bo]; h = t.find_nearest(Vector(x)); s = T[ids[h[2]]]; y = np.array(h[0]); d = 1/(np.linalg.norm(P[s]-y, axis=1)+1e-4); d /= d.sum(); rows[kk] = len(recs); recs.append((P1[v], q, V['ao'][s]@d, (int(M1[f]), V['m'][s, 1]@d, 0, 0), bo))
            index[f, k] = rows[kk]
    if not far and len(D):       # what is printed on the skin follows the new skin, two millimetres above it
        skin = {b: BVHTree.FromPolygons(P1.tolist(), F1[B1 == b].tolist()) for b in np.unique(fb[D])}; new = {}; add = []
        for f in D:
            r = []
            for v in T[f]:
                if v not in new:
                    n = V['n'][v].astype(float); n /= np.linalg.norm(n); h = skin[int(fb[f])].ray_cast(Vector(P[v]+n*.06), Vector(-n), .12); p = np.array(h[0])+n*.0024 if h[0] is not None else P[v]+n*.002; new[v] = len(recs); recs.append((p, V['n'][v], V['ao'][v], tuple(V['m'][v]), int(fb[f])))
                r.append(new[v])
            add.append(r)
        index = np.vstack([index, add]); B1 = np.concatenate([B1, fb[D]])
    X = np.zeros(len(recs), DT); X['p'] = [r[0] for r in recs]; X['n'] = np.clip([r[1] for r in recs], -127, 127); X['ao'] = np.round([r[2] for r in recs]); X['m'] = np.round([r[3] for r in recs]); X['b'][:, 0] = [r[4] for r in recs]; X['w'][:, 0] = 255
    I = index[np.argsort(B1, kind='stable')]; seen = {}; [seen.setdefault(int(v), len(seen)) for v in I.reshape(-1)]; o = np.array(list(seen)); I = np.array([seen[int(v)] for v in I.reshape(-1)], '<u4'); X = X[o]; file = name+('_far' if far else '')+'.bin'
    open(os.path.join(out, file), 'wb').write(struct.pack('<4I', len(X), len(I), 28, 0)+X.tobytes()+I.tobytes()); return dict(file=file, bytes=16+X.nbytes+I.nbytes, tris=len(I)//3, verts=len(X))


if __name__ == '__main__':
    A = sys.argv[1:]; src = A.pop(0); out = src; names = []; near_too = True
    while A:
        a = A.pop(0)
        if a == '--out': out = A.pop(0)
        elif a == '--far': near_too = False
        else: names.append(a)
    os.makedirs(out, exist_ok=True); info = json.load(open(os.path.join(src, 'foes.json'))); J = os.path.join(out, 'foes.json'); done = json.load(open(J)) if os.path.exists(J) else dict(info)
    for n in names or list(TARGET):
        t = time.time(); far = make(n, src, out, True); near = make(n, src, out, False) if near_too else {k: done[n][k] for k in ('file', 'bytes', 'tris', 'verts')}; done[n] = {**info[n], **near, 'far': {k: far[k] for k in ('file', 'bytes', 'tris')}}; print(f"{n}: near {info[n]['tris']} -> {near['tris']}, far {info[n]['far']['tris']} -> {far['tris']} triangles, {(near['bytes']+far['bytes'])/1024:.0f} kB, {time.time()-t:.0f} s", flush=True)
    json.dump(done, open(J, 'w'), separators=(',', ':'))
