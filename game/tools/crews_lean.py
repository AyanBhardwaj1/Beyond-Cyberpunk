"""Takes triangles out of finished people: python crews_lean.py <folder with crew_*.bin and cast.json> <out folder> [id ...] [--near 8000] [--far 2300]
The cut itself is lean() of foes_lean.py: edges fall in the order in which the shape changes least, so folds and faces keep theirs and flat cloth pays. Nothing is baked or draped again:
normal, shade, bones and weights come from the nearest corner of the full model that faces the same way. crews_ship.py puts the result into the game."""
import sys, os, json, time, struct
import numpy as np
import foes_lean as fl
from scipy.spatial import cKDTree
from figure import VTX, read_bin
def cut(path, out, most, eyes=(), skin=(), fine=(), hair=()):
    V, T = read_bin(path); T = T.astype(int); P = V['p'].astype(float); M = V['m'][T[:, 2], 0].astype(int); n0 = len(T)
    if n0 <= most: open(out, 'wb').write(open(path, 'rb').read()); return n0, n0, os.path.getsize(out)
    _, first, inv = np.unique(np.round(P/2e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); W = P[first]; F = inv.reshape(-1)[T]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F, M = F[ok], M[ok]
    fl.WEIGHT = np.ones(16)
    for k in skin: fl.WEIGHT[k] = 45      # a face and a hand are read first
    for k in eyes: fl.WEIGHT[k] = 12
    # eyes and brows are the smallest things on a person and what one looks at: they are not touched
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as pieces
    c = pieces(coo_matrix((np.ones(len(F)*2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(W),)*2), directed=False)[1][F[:, 0]]; size = np.bincount(c)[c]; high = W[F].mean(1)[:, 1] > W[F].mean(1)[:, 1].max()*.86; stay = np.isin(M, fine) | (np.isin(M, hair) & (size < 90) & high)
    P1, F1, M1, _ = fl.lean(W, F[~stay], M[~stay], np.zeros((~stay).sum(), int), most-stay.sum()); F1, M1, P1 = np.concatenate([F1, F[stay]+len(P1)]), np.concatenate([M1, M[stay]]), np.concatenate([P1, W])
    # every corner takes what the full model has there: same paint, facing the same way, as near as possible
    a, b, c = (P1[F1[:, i]] for i in range(3)); fn = np.cross(b-a, c-a); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-14)[:, None]; N = V['n'].astype(float)/127; paint = np.full(len(P), -1); paint[T.reshape(-1)] = np.repeat(V['m'][T[:, 2], 0], 3); rows, X, I = {}, [], np.zeros((len(F1), 3), '<u4')
    for m in np.unique(M1):
        ids = np.flatnonzero(paint == m); tree = cKDTree(P[ids]); f = np.flatnonzero(M1 == m); q = P1[F1[f]].reshape(-1, 3); d, j = tree.query(q, k=min(8, len(ids))); d, j = d.reshape(len(q), -1), j.reshape(len(q), -1); g = np.repeat(fn[f], 3, 0); s = (N[ids[j]]*g[:, None]).sum(2); best = np.argmax(np.minimum(s, .80)-d*18, 1); src = ids[j[np.arange(len(q)), best]].reshape(-1, 3)
        for k, r in zip(f, src):
            for i in range(3):
                key = (int(F1[k, i]), int(r[i]), int(m))
                if key not in rows: rows[key] = len(X); X.append(key)
                I[k, i] = rows[key]
    X = np.array(X); A = np.zeros(len(X), VTX)
    for k in VTX.names: A[k] = V[k][X[:, 1]]
    A['p'] = P1[X[:, 0]]; A['m'][:, 0] = X[:, 2]; open(out, 'wb').write(struct.pack('<4I', len(A), I.size, 28, 0)+A.tobytes()+I.tobytes()); return n0, len(I), os.path.getsize(out)
if __name__ == '__main__':
    A = sys.argv[1:]; o = {}; L = []
    while A: a = A.pop(0); (o.__setitem__(a[2:], int(A.pop(0))) if a.startswith('--') else L.append(a))
    src, dst, ids = L[0], L[1], L[2:]; os.makedirs(dst, exist_ok=True); J = f'{dst}/cast.json'; book = json.load(open(f'{src}/cast.json')); done = json.load(open(J)) if os.path.exists(J) else {**book, 'people': {}}
    for id in ids or [k for k in book['people'] if k.startswith('crew_')]:
        e = json.loads(json.dumps(book['people'][id])); t = time.time(); eyes = [i for i, p in enumerate(e['palette']) if p['name'] in ('iris', 'eye white', 'lash') or max(p.get('emit') or [0]) > .1][:6]; skin = [i for i, p in enumerate(e['palette']) if p['name'] in ('skin', 'veil cloth')]; of = lambda *n: [i for i, p in enumerate(e['palette']) if p['name'] in n]; fine, hair = of('iris', 'eye white', 'lash'), of('hair')
        a = cut(f'{src}/{e["file"]}', f'{dst}/{e["file"]}', o.get('near', 8000), eyes, skin, fine, hair); b = cut(f'{src}/{e["far"]["file"]}', f'{dst}/{e["far"]["file"]}', o.get('far', 2300)); e.update(bytes=a[2], triangles=a[1]); e['far']['bytes'] = b[2]; done['people'][id] = e; json.dump(done, open(J, 'w'))
        print(f'{id:18s} near {a[0]:6d} -> {a[1]:6d}   far {b[0]:5d} -> {b[1]:5d}   {a[2]//1024} KB   {time.time()-t:.0f} s', flush=True)
