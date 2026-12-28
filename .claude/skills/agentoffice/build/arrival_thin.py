"""Makes the plaza and the lobby light enough for a small computer: takes what arrival_build.py wrote, leaves out triangles nobody can see, and sorts the rest into parts that are drawn one by one.
   python arrival_thin.py IN OUT      IN: assets/arrival as the build wrote it. Only numpy is needed.
   house, things:  far (the lobby seen from the plaza), out (on the plaza), hall (the lobby from near): what is drawn together lies together
   tree0..2:       near, mid, far: fewer and larger cards with leaves, each card carries its number of twigs in L.w"""
import json, os, shutil, struct, sys
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
meta = json.load(open(f'{SRC}/arrival.json')); NAMES = [m['name'] for m in meta['materials']]; rnd = np.random.default_rng(7)

def read(n):
    b = open(f'{SRC}/{n}.bin', 'rb').read(); nv, ni, st, _ = struct.unpack('<4I', b[:16])
    return np.frombuffer(b, np.uint8, nv*st, 16).reshape(nv, st).copy(), np.frombuffer(b, np.uint32, ni, 16+nv*st).reshape(-1, 3).astype(np.int64).copy()
def write(n, v, parts):
    """the parts one behind the other; every corner is stored where it is first needed"""
    I = np.concatenate([t for _, t in parts]).ravel(); used, first = np.unique(I, return_index=True); order = used[np.argsort(first)]; to = np.full(len(v), -1); to[order] = np.arange(len(order)); I = to[I]
    open(f'{OUT}/{n}.bin', 'wb').write(struct.pack('<4I', len(order), len(I), v.shape[1], 0)+v[order].tobytes()+I.astype(np.uint32).tobytes())
    out, o = {}, 0
    for k, t in parts: out[k] = [o, len(t)*3]; o += len(t)*3
    meta.setdefault('parts', {})[n] = out; print(n, len(order), 'corners', {k: len(t) for k, t in parts})
def place(v, n): b = meta['bounds'][n]; lo, hi = np.array(b['lo']), np.array(b['hi']); return lo+v[:, :6].copy().view(np.uint16).astype(float)/65535*(hi-lo)
def put(v, n, i, p): b = meta['bounds'][n]; lo, hi = np.array(b['lo']), np.array(b['hi']); v[i, :6] = np.clip(np.round((p-lo)/(hi-lo)*65535), 0, 65535).astype(np.uint16).view(np.uint8).reshape(-1, 6)
def mat(v): return v[:, 6:8].copy().view(np.uint16)[:, 0].astype(int)
def nor(v): return v[:, 8:12].copy().view(np.int8).astype(float)[:, :3]/127
def pieces(n, t):
    lab = np.arange(n)
    while True:
        m = lab[t].min(1); new = lab.copy()
        for k in range(3): np.minimum.at(new, t[:, k], m)
        new = new[new]
        if (new == lab).all(): return lab
        lab = new
def thin(P, N, tag, tri, cell, split=1.):
    """corners in one small cube with the same direction and the same tag become one"""
    if not len(tri): return tri
    used = np.unique(tri); key = np.concatenate([np.floor(P[used]/cell+.5), tag[used, None], np.round(N[used]*split)], 1).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max()+1
    mean = np.zeros((n, 3)); np.add.at(mean, inv, P[used]); mean /= np.bincount(inv)[:, None]; order = np.lexsort((((P[used]-mean[inv])**2).sum(1), inv)); rep = used[order[np.unique(inv[order], return_index=True)[1]]]; to = np.arange(len(P)); to[used] = rep[inv]
    t = to[tri]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; t = t[np.sort(np.unique(np.sort(t, 1), axis=0, return_index=True)[1])]
    return t[np.linalg.norm(np.cross(P[t[:, 1]]-P[t[:, 0]], P[t[:, 2]]-P[t[:, 0]]), axis=1) > 1e-7]

def few(P, h, name):
    # of the plants every second leaf is enough from far away
    if name[:4] != 'leaf' or not len(h): return h
    lab = pieces(len(P), h)[h[:, 0]]; ids = np.unique(lab); return h[np.isin(lab, ids[::2])]
FAR = {'sofa': .20, 'linen': .20, 'leather': .20, 'leaf': .16, 'leaf2': .16, 'lampglow': .14}          # the light is baked, so from far away nobody misses a rounded edge
SOFT = {'sofa': .045, 'linen': .05, 'leather': .05, 'leaf': .05, 'leaf2': .05, 'stem': .05, 'soil': .06, 'lampglow': .05, 'slat': .02, 'bronze': .02, 'black': .025, 'ceramic': .04, 'terracotta': .04, 'liftdoor': .02, 'marble': .02, 'brass': .025, 'walnut': .02, 'darkstone': .02, 'cove': .03, 'oak': .02}
for n in ('house', 'things'):
    v, I = read(n); P, N, M = place(v, n), nor(v), mat(v); tag = M*200000+(pieces(len(v), I) if n == 'house' else 0); c = P[I].mean(1); inn = (c[:, 2] > -18.1) & (c[:, 0] > -10.4) & (c[:, 0] < 18.2); m = M[I[:, 0]]; out, hall, far = [], [], []
    for k in np.unique(m):
        name, a, h = NAMES[k], I[(m == k) & ~inn], I[(m == k) & inn]; cell = SOFT.get(name, .015)
        if name == 'grass':          # blades of six triangles each: two of five stay, more than twice as wide, and bend once
            b = a[:len(a)//6*6].reshape(-1, 6, 3); keep = b[np.sort(rnd.permutation(len(b))[:len(b)*2//5])]; new = []
            for t in keep:
                u = np.unique(t); u = u[np.argsort(P[u][:, 1])]
                if len(u) < 8: new.append(t); continue
                u = u[:8].reshape(4, 2); w = P[u[0][1]]-P[u[0][0]]
                for r in range(1, 4):          # both edges in the same order
                    if np.dot(P[u[r][1]]-P[u[r][0]], w) < 0: u[r] = u[r][::-1]
                for r in range(4): p = P[u[r]]; q = p.mean(0); put(v, n, u[r], q+(p-q)*(2.3 if r < 3 else 1))
                for r, s in ((0, 2), (2, 3)): new.append([[u[r][0], u[r][1], u[s][1]], [u[r][0], u[s][1], u[s][0]]])
            out.append(np.concatenate([np.array(t).reshape(-1, 3) for t in new])); continue
        big = name == 'bronze' and n == 'things'          # the sculpture in the water stays round
        out.append(thin(P, N, tag, a, .075 if big else cell, 2. if big else 1.)); hall.append(thin(P, N, tag, h, cell)); far.append(thin(P, N, tag, few(P, h, name), FAR.get(name, .10), 0.) if name not in ('stem', 'soil') else h[:0])
    write(n, v, [('far', np.concatenate(far)), ('out', np.concatenate(out)), ('hall', np.concatenate(hall))])

for n in ('tree0', 'tree1', 'tree2'):
    v, I = read(n); P = place(v, n); bark = I[v[I[:, 0], 18] >= 243]; leaf = I[v[I[:, 0], 18] < 243]; two = np.array([c for c in leaf[:len(leaf)//2*2].reshape(-1, 6) if len(np.unique(c)) == 4]); quad = np.array([np.unique(c) for c in two])
    lab = pieces(len(v), bark); many = np.bincount(lab[bark[:, 0]], minlength=len(v)); size = many[lab[bark[:, 0]]]; big = np.argsort(-many, kind='stable'); V, parts = [v], []; base = len(v); order = rnd.permutation(len(quad))
    for name, count, scale, twigs, wood in (('near', 1600, 1.30, 1, bark[size >= 10]), ('mid', 1100, 1.60, 1, bark[size >= 20]), ('far', 420, 2.50, 1, bark[lab[bark[:, 0]] == big[0]])):
        pick = order[:count]; q = quad[pick]; w = v[q.ravel()].copy(); p = P[q]; mid = p.mean(1, keepdims=True); put(w, n, np.arange(len(w)), (mid+(p-mid)*scale).reshape(-1, 3)); w[:, 19] = twigs; V.append(w)
        loc = (two[pick][:, :, None] == q[:, None, :]).argmax(2); parts.append((name, np.concatenate([wood, (base+np.arange(len(pick))[:, None]*4+loc).reshape(-1, 3)]))); base += len(w)
    write(n, np.concatenate(V), parts)
for f in os.listdir(SRC):
    if f.endswith('.webp') or f in ('ground.bin', 'hallfloor.bin'): shutil.copy(f'{SRC}/{f}', f'{OUT}/{f}')
json.dump(meta, open(f'{OUT}/arrival.json', 'w'), separators=(',', ':'))
print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))//1024, 'kB, before', sum(os.path.getsize(f'{SRC}/{f}') for f in os.listdir(SRC))//1024)
