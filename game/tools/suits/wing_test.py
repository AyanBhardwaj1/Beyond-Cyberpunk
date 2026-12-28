"""Folding wings against him: python wing_test.py <what> <wing part> [...]
  reach <part> <poses.json>          for every slat of the first panel: from which place along its bar outwards it stays 3 cm clear of him (needs the plan only, before anything is built)
  open <part> <poses.json> [lean]    mesh against mesh while the wing is open, or opening in recorded frames; lean: how far the driver leans it, radians
  foot <part> <poses.json>           mesh against mesh with the wing folded
KIT_PARTS: folder with the finished parts, CAST_OUT: where the wing was written. The poses come from wing_poses.mjs (all the clips can ask for) or wing_record.js (the real glide out of the simulator).
Opening is driven by the springs of src/suits/parts/wings.js. Exit code 1 if anything crosses."""
import os, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
import bpy, json, numpy as np
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
KIT = os.path.join(os.environ['KIT_PARTS'], ''); OUT = os.path.join(os.environ['CAST_OUT'], ''); WEAR = os.environ.get('WEAR', 'mask_dial,body,shoulders_light,chest_heavy,gauntlets_swept,boots_soft').split(',')
def read(f): raw = open(f+'.bin', 'rb').read(); nv, ni, st, _ = (int(q) for q in np.frombuffer(raw, '<u4', 4)); a = np.frombuffer(raw, np.uint8, nv*st, 16).reshape(nv, st); return a[:, :12].copy().view('<f4').astype(float), np.frombuffer(raw, '<u4', ni, 16+nv*st).reshape(-1, 3).astype(int), a[:, 20:24].astype(int), a[:, 24:28]/255.
def rot(x, a): x = np.array(x, float); x /= np.linalg.norm(x); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
body = json.load(open(KIT+'body.json')); B, P = body['bones'], body['parents']; HEAD = B.index('head')
def move(G, v, b, w): X = (G[b]*w[..., None, None]).sum(1); return np.einsum('nij,nj->ni', X[:, :3, :3], v)+X[:, :3, 3]
def frame(shot):                                                 # every bone of the kit's body in the frame of the chest; a bone the record lacks follows its parent
    m = {n: np.array(x).reshape(4, 4).T for n, x in shot['m'].items()}; C = np.linalg.inv(m['chest']); G = []
    for i, b in enumerate(B): G.append(C@m[b] if b in m else G[P[i]])
    return np.array(G)
def worn(G, D): return move(G, D[0], np.where(D[2] < len(B), D[2], HEAD), D[3])
def reach(part, shots, air=.03):
    import wing_plans as plans; C = getattr(plans, next(v for k, v, _ in plans.LIST if k == part)); D = [read(KIT+w) for w in WEAR]; pick = []
    for v, t, b, w in D: a = np.linalg.norm(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]), axis=1); g = np.random.default_rng(5); k = g.choice(len(t), int(27000*a.sum())+500, p=a/a.sum()); pick.append((k, g.dirichlet((1, 1, 1), len(k))))
    trees = {}
    for s, q in shots.items(): G = frame(q); trees[s] = cKDTree(np.concatenate([np.einsum('nk,nkd->nd', c, worn(G, d)[d[1][k]]) for d, (k, c) in zip(D, pick)]))
    p = C.panels[0]; u = np.linspace(0, p['long']-.02, 60)
    for j in range(p['slats']):
        q, s = C.slat(1, j); f = lambda x: C.open(1, x)*(1-s)+C.open(C.slider.get(1, 1), x)*s; a, b = (x-p['d']*((x-C.P[1])@p['d']) for x in (q[0], q[3])); row = {}
        for k, t in trees.items(): d = np.min([t.query(f(a+(b-a)*w+p['d']*u[:, None]))[0] for w in np.linspace(0, 1, 7)], 0); bad = np.where(d < air)[0]; row[k] = 0. if not len(bad) else round(float(u[min(bad.max()+1, 59)]), 2)
        print('slat', j, 'starts at', p['steps'][j] if 'steps' in p else p.get('ends', (0,))[0], '| must start at', sorted(row.items(), key=lambda q: -q[1])[:4])
    return 0
def crossing(part, shots, folded, lean=0.):
    e = json.load(open(f'{OUT}{part}.json')); names, up, J, mv = e['bones'], e['parents'], np.array(e['joints'], float).reshape(-1, 3), e['moves']; W = read(OUT+part); n = max(int(k[-1]) for k in mv); own = (W[2] >= len(B)).any(1); mesh = W[1][own[W[1]].all(1)]; D = {w: read(KIT+w) for w in WEAR}
    a, v, way = np.zeros(n), np.zeros(n), [np.zeros(n)]
    for _ in range(400):                                         # the springs, 60 pictures a second
        for j in range(n):
            to = a[j-1]*.9+.1 if j else 1.
            for _ in range(2): v[j] += ((to-a[j])*190-v[j]*190*(.092+.012*j))/120; a[j] += v[j]/120
            a[j] = max(a[j], 0)
        way.append(a.copy())
    def wing(a):
        T = np.eye(4); R = rot((1, 0, 0), -lean*min(1, a[0])); c = np.array([0, 1.40, -.12]); T[:3, :3] = R; T[:3, 3] = c-R@c; G = [np.eye(4)]*len(B)
        for i in range(len(B), len(names)): m = mv[names[i]]; q = a[int(names[i][-1])-1]; L = np.eye(4); R = rot(m['axis'], m['open']*q); L[:3, :3] = R; L[:3, 3] = J[i]-R@J[i]+np.array(m['axis'])*m['slide']*min(1, q); G.append((G[up[i]] if up[i] >= len(B) else T)@L)
        return move(np.array(G), W[0], W[2], W[3])
    bad = 0
    for s, q in shots.items():
        t = BVHTree.FromPolygons(wing(way[0] if folded else way[min(q.get('frame', 400), 400)]).tolist(), mesh.tolist()); G = frame(q); row = {w: k for w, d in D.items() if (k := len(t.overlap(BVHTree.FromPolygons(worn(G, d).tolist(), d[1].tolist()))))}; bad += bool(row)
        if row: print(s, 'crosses', row)
    print(f'{part}: {len(shots)-bad} of {len(shots)} poses clear'); return 1 if bad else 0
if __name__ == '__main__':
    what, part, file = sys.argv[1:4]; shots = json.load(open(file))['shots']; sys.exit(reach(part, shots) if what == 'reach' else crossing(part, shots, what == 'foot', float(sys.argv[4]) if len(sys.argv) > 4 else 0.))
