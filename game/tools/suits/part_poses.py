"""Poses for pictures without the game: python part_poses.py <part>. Capes: rest, glide, wide, out, swing. Wings: opened by 0, 33, 66 and 100 per cent, and fly. Reads CAST_OUT/<part>.json, writes p_<part>.json next to it, for tools/preview.py --poses."""
import json, os, sys, numpy as np
O = os.path.join(os.environ['CAST_OUT'], '')
id = sys.argv[1]; e = json.load(open(f'{O}{id}.json')); B, P, J = e['bones'], e['parents'], np.array(e['joints'], float); n = len(B); unit = lambda v: np.asarray(v, float)/np.linalg.norm(v)
def rot(x, a): x = unit(x); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def between(a, b): a, b = unit(a), unit(b); x = np.cross(a, b); s = np.linalg.norm(x); return rot(x, np.arctan2(s, a@b)) if s > 1e-9 else np.eye(3)
def pose(local):                                               # local[bone] = rotation about its own joint, in the frame of the rest pose
    M = []
    for i in range(n): L = np.eye(4); R = local.get(B[i], np.eye(3)); R, sh = R if isinstance(R, tuple) else (R, 0); L[:3, :3] = R; L[:3, 3] = J[i]-R@J[i]+sh; M.append(L if P[i] < 0 else M[P[i]]@L)
    return np.round(np.array(M).transpose(0, 2, 1), 5).ravel().tolist()
out = {'rest': pose({})}; cape = [b for b in B if b.startswith('cape')]
if cape:
    N = sorted({b[4] for b in cape}); c = (len(N)-1)/2
    def chains(f):
        L = {}
        for k, i in enumerate(N):
            a, b = f'cape{i}A', f'cape{i}B'; d = J[B.index(b)]-J[B.index(a)]; w, fold = f(c-k, J[B.index(a)][0]); L[a] = between(d, w); L[b] = rot((1, 0, 0), fold)
        return pose(L)
    top = np.radians(17 if len(N) == 2 else 24); out['out'] = chains(lambda s, x: ((np.sin(s/c*top), -np.cos(s/c*top), -.06), -.14))      # as the game holds the two in the glide: outer boards 17 (two tails) or 24 degrees out
    g = 2/c; out['glide'] = chains(lambda s, x: ((np.sin(s*g*.175), -np.cos(s*g*.175), -.06), -.14)); out['wide'] = chains(lambda s, x: ((np.sin(s*g*.42), -np.cos(s*g*.42), -.10), -.10)); out['swing'] = chains(lambda s, x: ((.10+s*.05, -1, -.55), .25))
for k in (0, .33, .66, 1):
    if e.get('moves'): out[f'open{int(k*100)}'] = pose({b: (rot(m['axis'], m['open']*k), np.array(m['axis'])*m.get('slide', 0)*k) for b, m in e['moves'].items()})
if e.get('moves'):                                             # as the player sees it: he lies on the air, flying away from the camera, which is a little above him
    out['fly'] = pose({B[0]: rot((1, 0, 0), 1.33), **{b: (rot(m['axis'], m['open']), np.array(m['axis'])*m.get('slide', 0)) for b, m in e['moves'].items()}})
w = id+'_worn'; json.dump({f'{w}.{k}': v for k, v in out.items()}, open(f'{O}p_{id}.json', 'w')); print(list(out))
