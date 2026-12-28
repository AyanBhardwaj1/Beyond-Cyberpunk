#!/usr/bin/env python3
"""Coarser versions of everything the crowd wears and uses -> assets/folk/crowd.bin and crowd.json.
    python3 game/tools/folk_lod.py [--out folder]        needs numpy only, runs a minute, one core
From the kit (assets/cast/kit.*) and the things (assets/folk/things.*) as they are, so run it again after either has changed.
  mid   12 to 30 m from the camera, about 1,500 triangles for somebody dressed, at most two bones a corner
  far   beyond 30 m, about 300 for somebody dressed, one bone a corner. Counts fill whole pieces of 24 (T in draw.js), so nothing is wasted
Edges are folded away in the order in which it shows least (quadric error, Garland and Heckbert); seams, hems and the borders between two colours hold on longer. Bones, normals and shade come from the nearest places of the full mesh.
"""
import heapq, json, math, os, struct, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE); T = 24
OUT = sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else os.path.join(GAME, 'assets/folk')
DT = np.dtype([('p', '<f4', 3), ('n', 'i1', 3), ('ao', 'u1'), ('mat', 'u1'), ('x', 'u1', 3), ('b', 'u1', 4), ('w', 'u1', 4)])
# pieces of 24 triangles for each slot: (mid, far). hands: far ones are one part of their own
WANT = {'head': (15, 2), 'hair': (7, 2), 'top': (20, 4), 'bottom': (9, 2), 'shoes': (5, 2), 'bag': (5, 1), 'handL': (2, 0), 'handR': (2, 0)}
EYES = {7: 6., 8: 6., 9: 3.}      # eyewhite, iris, lips are small and count for more

def load(path):
    b = open(path, 'rb').read(); nv, ni, stride = struct.unpack_from('<3I', b, 0); assert stride == 28
    return np.frombuffer(b, DT, nv, 16), np.frombuffer(b, '<u4', ni, 16+nv*28)

def simplify(V, F, target, mats):
    """V: (n,3), F: list of (a,b,c), mats: a colour per face. Returns new V, F, mats"""
    n = len(V); P = [np.array(v, float) for v in V]; Q = np.zeros((n, 4, 4)); faces = {i: list(f) for i, f in enumerate(F)}; mat = dict(enumerate(mats)); at = [set() for _ in range(n)]; edge = {}
    for i, f in faces.items():
        a, b, c = (P[k] for k in f); m = np.cross(b-a, c-a); l = np.linalg.norm(m)
        for k in f: at[k].add(i)
        for k in range(3): edge.setdefault(tuple(sorted((f[k], f[(k+1)%3]))), []).append(i)
        if l < 1e-12: continue
        m /= l; p = np.append(m, -m@a); K = np.outer(p, p)*l*.5*EYES.get(mats[i], 1.)
        for k in f: Q[k] += K
    for (a, b), l in edge.items():
        rim = len(l) == 1; border = len(l) == 2 and mat[l[0]] != mat[l[1]]
        if not rim and not border: continue
        d = P[b]-P[a]; L = np.linalg.norm(d)
        if L < 1e-9: continue
        for i in l:
            q = [P[k] for k in faces[i]]; m = np.cross(q[1]-q[0], q[2]-q[0]); e = np.cross(d, m); s = np.linalg.norm(e)
            if s < 1e-14: continue
            e /= s; p = np.append(e, -e@P[a]); K = np.outer(p, p)*L*L*(1.6 if rim else .5); Q[a] += K; Q[b] += K
    stamp = [0]*n
    def cost(a, b):
        K = Q[a]+Q[b]; best = None; A = K[:3, :3]
        try:
            if abs(np.linalg.det(A)) > 1e-14*max(1e-9, np.trace(A))**3*1e6: v = np.linalg.solve(A, -K[:3, 3]); best = v if np.linalg.norm(v-(P[a]+P[b])/2) < 1.2*np.linalg.norm(P[a]-P[b]) else None
        except np.linalg.LinAlgError: pass
        o = [] if best is None else [best]; o += [P[a], P[b], (P[a]+P[b])/2]; e = [float(np.append(v, 1)@K@np.append(v, 1)) for v in o]; i = int(np.argmin(e)); return max(e[i], 0)+1e-7*float(np.sum((P[a]-P[b])**2)), o[i]
    heap = []; push = lambda a, b: heapq.heappush(heap, (*(lambda c: (c[0], a, b, stamp[a], stamp[b], tuple(c[1])))(cost(a, b)),))
    for a, b in edge: push(a, b)
    alive = len(faces); strict = True
    while alive > target:
        if not heap:
            if not strict: break
            strict = False; [push(a, b) for a, b in {tuple(sorted((f[k], f[(k+1)%3]))) for f in faces.values() for k in range(3)}]; continue      # nothing left that is clean: now anything goes
        c, a, b, sa, sb, v = heapq.heappop(heap)
        if stamp[a] != sa or stamp[b] != sb: continue
        v = np.array(v); shared = at[a] & at[b]; bad = False
        for k in (a, b):      # nothing may turn over
            for i in at[k]-shared:
                f = faces[i]; q = [P[j] for j in f]; m0 = np.cross(q[1]-q[0], q[2]-q[0]); q = [v if j == k else P[j] for j in f]; m1 = np.cross(q[1]-q[0], q[2]-q[0])
                if m0@m1 < (.15 if strict else -.5)*np.linalg.norm(m0)*np.linalg.norm(m1): bad = True; break
            if bad: break
        if bad: continue
        near = lambda k: {j for i in at[k] for j in faces[i]}-{k}
        if strict and len((near(a) & near(b))) > len(shared)+(0 if len(at[a]) > 3 and len(at[b]) > 3 else 1): continue      # it would tie the sheet into a knot
        for i in shared:
            for k in faces[i]: at[k].discard(i)
            del faces[i]; alive -= 1
        for i in list(at[b]): faces[i] = [a if j == b else j for j in faces[i]]; at[a].add(i)
        at[b] = set(); P[a] = v; Q[a] = Q[a]+Q[b]; stamp[a] += 1; stamp[b] = -1
        for j in near(a): push(min(a, j), max(a, j))
    used = sorted({k for f in faces.values() for k in f}); new = {k: i for i, k in enumerate(used)}
    return np.array([P[k] for k in used]), [[new[k] for k in f] for f in faces.values()], [mat[i] for i in faces]

def lower(verts, index, target, bones, swap=None, grow=0.):
    """one part, given as its own vertices and triangles, with `target` triangles and at most `bones` bones a corner. swap: colours to change first; grow: metres outward"""
    if swap: verts = verts.copy(); verts['mat'] = [swap.get(int(m), int(m)) for m in verts['mat']]
    p = verts['p'].astype(float); key, where = np.unique(np.round(p/2e-5).astype(np.int64), axis=0, return_inverse=True); where = where.reshape(-1); W = np.zeros((len(key), 3)); W[where] = p
    tri = index.reshape(-1, 3); F, M, seen = [], [], set()
    for t in tri:
        f = [int(where[k]) for k in t]
        if len(set(f)) < 3 or tuple(sorted(f)) in seen: continue
        seen.add(tuple(sorted(f))); F.append(f); M.append(int(verts['mat'][t[2]]))
    if len(F) > target: P, F, M = simplify(W, F, target, M)
    else: P = W
    P = np.asarray(P); geo = np.zeros((len(P), 3))
    for f in F: a, b, c = P[f[0]], P[f[1]], P[f[2]]; m = np.cross(b-a, c-a); geo[f] += m
    N0 = verts['n'].astype(float); N0 /= np.maximum(np.linalg.norm(N0, axis=1, keepdims=True), 1e-6); B, Wt = verts['b'], verts['w'].astype(float); out, ids, tris = [], {}, []
    for f, m in zip(F, M):
        tri = []
        a, b, c = P[f[0]], P[f[1]], P[f[2]]; own = np.cross(b-a, c-a)
        for k in f:
            if (k, m) not in ids:
                g = geo[k]; g = g/max(np.linalg.norm(g), 1e-12) if np.linalg.norm(g) > 1e-12 else own/max(np.linalg.norm(own), 1e-12); d = np.sum((p-P[k])**2, axis=1)+np.where(N0@g < .1, .004, 0)+1e-7
                i = np.argpartition(d, min(6, len(d)-1))[:6]; w = 1/d[i]; w /= w.sum(); near = d+np.where(verts['mat'] == m, 0, .01); j = np.argpartition(near, min(4, len(d)-1))[:4]; q = 1/near[j]; q /= q.sum(); nn = (N0[j]*q[:, None]).sum(0)*.6+g*.4; nn /= max(np.linalg.norm(nn), 1e-9); ao = float((verts['ao'][j]*q).sum())
                sums = {}
                for x, y in zip(i, w):
                    for h in range(4):
                        if Wt[x][h]: sums[int(B[x][h])] = sums.get(int(B[x][h]), 0)+y*Wt[x][h]
                top = sorted(sums.items(), key=lambda s: -s[1])[:bones]; total = sum(s for _, s in top) or 1; r = np.zeros((), DT); r['p'] = P[k]+nn*grow; r['n'] = np.clip(np.round(nn*127), -127, 127); r['ao'] = round(ao); r['mat'] = m; bb, ww = [0]*4, [0]*4
                for h, (bone, s) in enumerate(top): bb[h] = bone; ww[h] = round(s/total*255)
                if not top: ww[0] = 255
                r['b'] = bb; r['w'] = ww; ids[(k, m)] = len(out); out.append(r)
            tri.append(ids[(k, m)])
        tris.append(tri)
    return np.array(out, DT), np.array(tris, np.uint32).reshape(-1)

def main():
    kit = json.load(open(os.path.join(GAME, 'assets/cast/kit.json'))); KV, KI = load(os.path.join(GAME, 'assets/cast', kit['file'])); th = json.load(open(os.path.join(GAME, 'assets/folk/things.json'))); TV, TI = load(os.path.join(GAME, 'assets/folk/things.bin'))
    vs, ix, nv, ni = [], [], 0, 0; book = {'parts': {}, 'things': {}}
    def put(v, i):
        nonlocal nv, ni
        vs.append(v); ix.append(i.astype('<u4')); r = [nv, len(v), ni, len(i)]; nv += len(v); ni += len(i); return r
    part = lambda V, I, r: (V[r[0]:r[0]+r[1]], I[r[2]:r[2]+r[3]])
    for name, e in kit['parts'].items():
        v, i = part(KV, KI, e['near']); mid, far = WANT[e['slot']]; g = .008 if 'boots' in name else 0; b = {'mid': put(*lower(v, i, mid*T, 2, {7: 8}, g))}      # from 12 m on an eye is a dark spot
        if far: b['far'] = put(*lower(v, i, far*T, 1, {7: 0, 8: 0, 9: 0}, g*2.5))
        book['parts'][name] = b
    L, R = (part(KV, KI, kit['parts'][n]['near']) for n in ('handL_open', 'handR_open')); l, r = lower(*L, T//2, 1), lower(*R, T//2, 1); book['hands'] = put(np.concatenate([l[0], r[0]]), np.concatenate([l[1], r[1]+len(l[0])]))
    for name, levels in th['things'].items():
        v, i = part(TV, TI, levels[0]); full = len(i)//3; a, z = max(1, round(full*.42/T)), max(1, round(full*.13/T)); book['things'][name] = [put(*lower(v, i, a*T, 2)) if full > a*T else None, put(*lower(v, i, z*T, 1)) if full > z*T else None]
    V, I = np.concatenate(vs), np.concatenate(ix); data = struct.pack('<4I', len(V), len(I), 28, 0)+V.tobytes()+I.tobytes(); os.makedirs(OUT, exist_ok=True); open(os.path.join(OUT, 'crowd.bin'), 'wb').write(data)
    book = {'about': 'coarser versions of assets/cast/kit.json and things.json, made by tools/folk_lod.py: [first vertex, vertices, first index, indices]', 'file': 'crowd.bin', 'bytes': len(data), 'stride': 28, **book}; json.dump(book, open(os.path.join(OUT, 'crowd.json'), 'w'), separators=(',', ':'))
    for k in book['parts']: b = book['parts'][k]; print(k, kit['parts'][k]['near'][3]//3, '->', b['mid'][3]//3, b.get('far', [0]*4)[3]//3) if '-v' in sys.argv else None
    print({k: [th['things'][k][0][3]//3]+[r[3]//3 if r else '-' for r in b] for k, b in book['things'].items()}); print('hands', book['hands'][3]//3, 'file', len(data))
if __name__ == '__main__': main()
