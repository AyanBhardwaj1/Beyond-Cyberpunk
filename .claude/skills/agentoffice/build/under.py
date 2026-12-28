"""Keeps the shirt underneath from coming through the jacket when an arm swings.

Works on finished files, after far.mjs:  python build/under.py app/assets/people [id ...]
Every point of the shirt that the jacket covers takes the bones of the cloth above it and stays a little below it, the further from the opening the more.
Where the shirt can never be seen it also gets the colour and light of that cloth: where the armpit folds over, one looks at jacket and not at shirt.
In the two short lists a triangle between two materials takes the one the whole figure shows at that place: its corners are turned until such a point comes last, which gives the colour.
Points are found by material. Number and order of points and triangles stay as they are. The last number of the file's head says that it was done; nobody else reads that number.
"""
import numpy as np, json, struct, sys, os
VT = np.dtype([('p', 'u2', 3), ('j', 'u1'), ('l', 'i1'), ('n', 'i2', 2), ('b', 'i1', 3), ('o', 'u1'), ('uv', 'u2', 2), ('B', 'u1', 3), ('m', 'u1'), ('W', 'u1', 3), ('c', 'u1')])
CLOTH, UNDER, SLEEVE = 1, 9, ('arm', 'fore', 'hand', 'fing')
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def near(A, Q):                                               # for every point of Q the nearest one of A
    A, Q = A.astype('f4'), Q.astype('f4'); a2 = (A*A).sum(1); i = np.concatenate([np.argmin(a2-2*q@A.T, 1) for q in np.array_split(Q, len(Q)//200+1)]); return np.linalg.norm(A[i]-Q, axis=1), i
def roofed(P, N, C, reach=.3, lean=.8):                       # True where a look out of the shirt, straight and to eight sides, always ends at the jacket. C: its triangles
    A, E, G = C[:, 0], C[:, 1]-C[:, 0], C[:, 2]-C[:, 0]; ok = np.ones(len(P), bool); u = np.cross(N, [0, 1, 0]); u /= np.linalg.norm(u, axis=1, keepdims=True)+1e-9; w = np.cross(N, u)
    for q in [None, *np.arange(8)*np.pi/4]:
        D = N if q is None else N+lean*(np.cos(q)*u+np.sin(q)*w); D = D/(np.linalg.norm(D, axis=1, keepdims=True)+1e-9)
        for j in np.where(ok & (D[:, 1] > -.12))[0]:              # nobody looks up from below
            h = np.cross(D[j], G); k = (E*h).sum(1); k = np.where(np.abs(k) < 1e-12, 1e-12, k); s = P[j]-A; a = (s*h).sum(1)/k; c = np.cross(s, E); b = (c*D[j]).sum(1)/k; t = (c*G).sum(1)/k; ok[j] = ((a >= 0) & (b >= 0) & (a+b <= 1) & (t > -.002) & (t < reach)).any()
    return ok
def colours(P, mat, T, L):                                    # L: a short list. Turns the corners of triangles between two materials
    n = lambda t: (lambda f: f/(np.linalg.norm(f, axis=1, keepdims=True)+1e-12))(np.cross(P[t[:, 1]]-P[t[:, 0]], P[t[:, 2]]-P[t[:, 0]])); k = mat[L]; mix = np.where((k != k[:, :1]).any(1))[0]; A, N = P[T].mean(1), n(T); K = mat[T[:, 2]]; out = L.copy()
    vote = np.zeros((len(mix), 3)); M = n(L[mix])
    for w in ((1/3, 1/3, 1/3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6)):          # four places on the triangle, the middle counts double
        C = np.einsum('k,nkd->nd', np.array(w), P[L[mix]])+.006*M
        for j in range(len(mix)): d = ((A-C[j])**2).sum(1)+.004*(N@M[j] < .2); vote[j] += (k[mix[j]] == K[d.argmin()])*(2 if w[0] == w[1] == w[2] else 1)
    for j, q in enumerate(mix):
        if vote[j].max() > 0 and vote[j][2] < vote[j].max(): c = int(vote[j].argmax()); out[q] = np.roll(L[q], 2-c)
    return out, int((out != L).any(1).sum())
def short(raw, o, m):                                         # the two short lists of far.mjs, behind the pictures
    for _ in range(3):
        if o+12 > len(raw): return []
        n, = struct.unpack('<I', raw[o:o+4])
        if n == 0x31524146: k = struct.unpack('<2I', raw[o+4:o+12]); I = np.frombuffer(raw, '<u4' if m['wide'] else '<u2', sum(k), o+12).astype(int); return [I[:k[0]].reshape(-1, 3), I[k[0]:].reshape(-1, 3)]
        o += 4+n+(-n & 3)
    return []
def save(path, m, raw, a, T):
    nv, words, stride, done = struct.unpack('<4I', raw[:16]); rest = raw[16+nv*stride:]; L = short(raw, 16+nv*stride+words*4, m); P = np.array(m['lo'])+a['p']/65535.*(np.array(m['hi'])-np.array(m['lo']))
    if L: R = [colours(P, a['m'], T, q)[0] for q in L]; b = np.concatenate(R).astype('<u4' if m['wide'] else '<u2').tobytes(); i = rest.rfind(np.concatenate(L).astype('<u4' if m['wide'] else '<u2').tobytes()); assert i > 0; rest = rest[:i]+b+rest[i+len(b):]
    open(path+'.new', 'wb').write(struct.pack('<4I', nv, words, stride, done | 1)+a.tobytes()+rest); os.replace(path+'.new', path)
def repair(path, m, bones, deep=.020, edge=.004):
    raw = open(path, 'rb').read(); nv, words, stride, done = struct.unpack('<4I', raw[:16]); assert stride == VT.itemsize
    if done & 1: return 'done before'
    a = np.frombuffer(raw, VT, nv, 16).copy()
    T = np.frombuffer(raw, '<u4' if m['wide'] else '<u2', m['tris']*3, 16+nv*stride).reshape(-1, 3).astype(int); lo, hi = np.array(m['lo']), np.array(m['hi']); P = lo+a['p']/65535.*(hi-lo); W = a['W']/255.
    on = lambda names: (W*np.isin(a['B'], [i for i, b in enumerate(bones) if b.startswith(names)])).sum(1); v = np.where((a['m'] == UNDER) & (on('head') < .2))[0]; top = T[a['m'][T[:, 0]] == CLOTH]; sleeve = on(SLEEVE); top = top[sleeve[top].mean(1) < .35]
    if not len(v) or not len(top): save(path, m, raw, a, T); return 'nothing underneath'
    f = np.cross(P[top[:, 1]]-P[top[:, 0]], P[top[:, 2]]-P[top[:, 0]]); N = np.zeros_like(P); [np.add.at(N, top[:, k], f) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-12
    n = 5; b = np.array([[(i+1/3)/n, (j+1/3)/n] for i in range(n) for j in range(n-i)]); b = np.c_[1-b.sum(1), b]; spread = lambda X: np.einsum('kj,njd->nkd', b, X[top]).reshape(-1, X.shape[1]); O, NO = spread(P), spread(N)
    d, i = near(O, P[v]); s = ((P[v]-O[i])*NO[i]).sum(1); cov = (s < 0) & (d < .03)
    if cov.mean() < .5: save(path, m, raw, a, T); return f'lies on top ({cov.mean():.0%} covered), left alone'          # a scarf
    full = np.zeros((nv, len(bones))); [np.add.at(full, (np.arange(nv), a['B'][:, k]), W[:, k]) for k in range(3)]; up = (full[top[i//len(b)]]*b[i % len(b)][:, :, None]).sum(1); k = ss(.045, .02, d)[:, None]; w = full[v]*(1-k)+up*k
    B = np.argsort(-w, 1, kind='stable')[:, :3]; w = np.take_along_axis(w, B, 1); q = np.round(w/w.sum(1, keepdims=True)*255).astype(int); q[:, 0] += 255-q.sum(1); a['B'][v], a['W'][v] = B, q
    far = near(P[v[~cov]], P[v])[0] if (~cov).any() else np.ones(len(v)); g = edge+(deep-edge)*ss(.006, .045, far); push = np.where(cov, np.maximum(g+s, 0), 0); a['p'][v] = np.clip(np.round((P[v]-NO[i]*push[:, None]-lo)/(hi-lo)*65535), 0, 65535)
    U = [L[(a['m'][L] == UNDER).all(1)] for L in [T, *short(raw, 16+nv*stride+words*4, m)]]; M = np.zeros_like(P)
    for L in U: f = np.cross(P[L[:, 1]]-P[L[:, 0]], P[L[:, 2]]-P[L[:, 0]]); [np.add.at(M, L[:, k], f) for k in range(3)]
    hid = np.zeros(nv, bool); hid[v] = roofed(P[v], M[v]/(np.linalg.norm(M[v], axis=1, keepdims=True)+1e-12), P[T[a['m'][T[:, 0]] == CLOTH]])
    see = [np.unique(L[~hid[L].all(1)]) for L in U[:2]]
    for q in see: hid[q] = False      # only where every triangle round the point is hidden, on the two better figures
    h = hid[v]; own = top[i//len(b)][np.arange(len(v)), b[i % len(b)].argmax(1)]
    for k in 'moc': a[k][v[h]] = a[k][own[h]]
    save(path, m, raw, a, T); return f'{cov.sum()} of {len(v)} points covered, {(push > 5e-4).sum()} moved, at most {1000*push.max():.1f} mm, {h.sum()} in the colour of the cloth above'
if __name__ == '__main__':
    J = json.load(open(sys.argv[1]+'/people.json'))
    for id in sys.argv[2:] or J['people']: print(id, repair(f'{sys.argv[1]}/{id}.bin', J['people'][id], J['bones']))
