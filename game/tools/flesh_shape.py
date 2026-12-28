"""Other people from the one body in flesh.py: same points, same triangles, same weights, same 48 bones, other joints and other girth.

  sh = shape('woman')         a name from KINDS, or a dict like those in KINDS; shape('woman', 'mara') with a face from flesh_face.py
  sh.J                        joints by bone name, for cast.json; sh.helpers: the rules, push fitted to the size
  sh.skin(level)              v, t, n of that person. Weights: flesh_skin.skin_weights(level), as for the man
  sh.to(p, n=None)            carries ANY points near the man's body at rest (clothes, straps, tools) over to that person; with n also their normals
  sh.form(p)                  signed distance to that person's skin, good to about 8 cm outside, for cloth that is draped on them
  sh.rebone(M)                for tests: the man's 20 posed matrices -> the same pose on that person's joints
Build a garment once on the man, take its weights there, then sh.to() for each person. Nothing has to be weighted again.
"""
import numpy as np
from scipy import sparse
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
import flesh_skin as fs, flesh_face as fc
from flesh_skin import V, B, BONES, PARENTS, HELPERS, step, unit, length, S, E, W, H, K, A, HO

Y = [0, .80, .90, .962, 1.02, 1.12, 1.20, 1.27, 1.36, 1.44, 1.52, 1.585, 1.672, 1.735, 2.0]              # heights on the man that the tables below speak of
# y: where these heights go. kx, kz: width and depth of the trunk there. dz: moved forward. arm, fore, leg, shin: girth at 0, 1/3, 2/3, 1 of the limb. al: length of the arms. hand, foot, head: size. relief: how much of the fine muscle stays
_h = lambda s, **k: [y*s+k.get(f'y{int(round(y*1000))}', 0) for y in Y]
def _long(s, legs): return [y*s*legs if y < .9 else .962*s*legs+(y-.962)*s*(2-legs) for y in Y]          # legs > 1: longer legs, shorter trunk
KINDS = dict(
    man=dict(y=Y, kx=[1]*15, kz=[1]*15, dz=[0]*15, arm=[1]*4, fore=[1]*4, leg=[1]*4, shin=[1]*4, al=1, hand=1, foot=1, head=1, relief=1),
    woman=dict(y=_h(.915, y1120=.016, y1200=.012, y1270=.006), kx=[.97, .97, .985, .985, .945, .825, .805, .800, .805, .810, .820, .700, .70, .86, .9], kz=[.97, .97, .97, .97, .93, .83, .82, .82, .83, .83, .81, .72, .75, .86, .9], dz=[0]*15,
               arm=[.77, .70, .72, .76], fore=[.76, .72, .76, .80], leg=[.98, .92, .87, .86], shin=[.87, .87, .83, .83], al=.905, hand=.87, foot=.89, head=.93, relief=.42, bust=.036, hips=.008, trap=.020),
    heavy=dict(y=_h(1.0), kx=[1.18, 1.20, 1.24, 1.26, 1.32, 1.46, 1.44, 1.34, 1.24, 1.17, 1.11, 1.28, 1.20, 1.08, 1.03], kz=[1.16, 1.20, 1.26, 1.32, 1.46, 1.72, 1.70, 1.54, 1.34, 1.22, 1.15, 1.24, 1.16, 1.05, 1.03], dz=[0, 0, .004, .010, .024, .044, .042, .028, .014, .005, 0, 0, 0, 0, 0],
               arm=[1.20, 1.30, 1.28, 1.20], fore=[1.20, 1.22, 1.16, 1.10], leg=[1.26, 1.26, 1.20, 1.14], shin=[1.16, 1.20, 1.12, 1.08], al=1.0, hand=1.07, foot=1.05, head=1.03, relief=.12),
    broad=dict(y=_h(.985), kx=[1.04, 1.04, 1.05, 1.05, 1.06, 1.08, 1.10, 1.14, 1.18, 1.19, 1.18, 1.22, 1.14, 1.04, 1.02], kz=[1.04, 1.05, 1.06, 1.06, 1.08, 1.12, 1.15, 1.18, 1.20, 1.18, 1.16, 1.18, 1.10, 1.04, 1.02], dz=[0]*15,
               arm=[1.20, 1.24, 1.22, 1.14], fore=[1.18, 1.22, 1.16, 1.08], leg=[1.06, 1.08, 1.06, 1.03], shin=[1.05, 1.08, 1.04, 1.02], al=1.0, hand=1.08, foot=1.03, head=.99, relief=.9),
    lean=dict(y=_h(.955), kx=[.9, .90, .90, .90, .88, .85, .84, .84, .86, .88, .90, .86, .90, .95, .95], kz=[.9, .88, .87, .86, .85, .83, .82, .82, .82, .83, .86, .86, .90, .95, .95], dz=[0]*15,
              arm=[.86, .80, .80, .84], fore=[.84, .80, .84, .90], leg=[.88, .84, .84, .86], shin=[.86, .82, .85, .90], al=.965, hand=.95, foot=.96, head=.965, relief=.65, trap=.012),
    tall=dict(y=_long(1.055, 1.025), kx=[.98, .97, .97, .97, .96, .95, .95, .95, .96, .97, .99, .96, .98, 1, 1], kz=[.98, .97, .97, .96, .95, .94, .94, .94, .94, .95, .97, .96, .98, 1, 1], dz=[0]*15,
              arm=[.96, .92, .92, .96], fore=[.96, .92, .95, 1], leg=[.97, .95, .95, .98], shin=[.98, .95, .96, 1], al=1.085, hand=1.06, foot=1.06, head=1.0, relief=.7),
    short=dict(y=_long(.885, .975), kx=[.98, .97, .98, .98, .98, .98, .98, .98, .97, .96, .95, .95, .94, .95, .95], kz=[.98, .97, .98, .98, .99, 1.0, 1.0, .99, .98, .96, .95, .95, .94, .95, .95], dz=[0]*15,
               arm=[.98, .98, .98, .96], fore=[.98, .98, .96, .94], leg=[.99, .99, .97, .95], shin=[.97, .98, .95, .93], al=.88, hand=.93, foot=.92, head=.965, relief=.7),
    old=dict(y=_h(.925, y1440=-.006, y1520=-.012, y1585=-.016, y1672=-.018, y1735=-.018, y2000=-.018), kx=[.92, .92, .95, .97, 1.01, 1.09, 1.05, .96, .88, .85, .84, .78, .86, .94, .94], kz=[.92, .90, .90, .95, 1.08, 1.32, 1.27, 1.08, .94, .90, .90, .82, .88, .94, .94], dz=[0, 0, 0, .002, .012, .028, .022, .006, 0, .008, .022, .038, .052, .056, .056],
             arm=[.80, .72, .74, .84], fore=[.82, .75, .80, .90], leg=[.86, .79, .80, .88], shin=[.85, .77, .82, .92], al=.95, hand=.96, foot=.97, head=.955, relief=.15, trap=.022))

_SEG = dict(trunk=[('root', 1), ('hips', 1), ('spine', 1), ('chest', 1), ('neck', 1), ('clavL', 1), ('clavR', 1)]+[(j+s, .5) for j in ('shoulder', 'hip') for s in 'LR'], head=[('head', 1)])
for s in 'LR': _SEG |= {'arm'+s: [('arm'+s, 1), ('armTwist'+s, 1), ('bicep'+s, 1), ('shoulder'+s, .5), ('elbow'+s, .5)], 'fore'+s: [('fore'+s, 1), ('foreTwist'+s, 1), ('elbow'+s, .5), ('wrist'+s, .5)], 'hand'+s: [('hand'+s, 1), ('wrist'+s, .5)]+[(k+s, 1) for k in ('fingers', 'tips', 'thumb', 'thumbTip')],
                         'leg'+s: [('leg'+s, 1), ('legTwist'+s, 1), ('hip'+s, .5), ('knee'+s, .5)], 'shin'+s: [('shin'+s, 1), ('knee'+s, .5)], 'foot'+s: [('foot'+s, 1), ('toe'+s, 1)]}
NAMES = list(_SEG); _G = np.zeros((48, len(NAMES)))
for i, k in enumerate(NAMES):
    for b, x in _SEG[k]: _G[B[b], i] = x
HOME = dict(hips='trunk', spine='trunk', chest='trunk', neck='trunk', clav='trunk', shoulder='arm', elbow='fore', hip='leg', knee='shin', wrist='hand', arm='arm', armTwist='arm', bicep='arm', fore='fore', foreTwist='fore', hand='hand', leg='leg', legTwist='leg', shin='shin', foot='foot', toe='foot')

class Shape:
    def __init__(s, k):
        s.k = k; f = {n: PchipInterpolator(Y, k[n], extrapolate=True) for n in ('y', 'kx', 'kz', 'dz')}; s.f = f
        s.S, s.H = s._trunk(S[None])[0], s._trunk(H[None])[0]; s.E = s.S+(E-S)*k['al']; s.W = s.E+(W-E)*k['al']; ay = A[1]*k['foot']; s.r = r = (s.H[1]-ay)/(H[1]-A[1]); s.K = s.H+(K-H)*r; s.A = s.K+(A-K)*r; s.HO = s._trunk(HO[None])[0]; s._d = {}
        s.J = {b: s._home(b) for b in BONES}; s.size = dict(elbow=np.mean(k['arm'][2:]+k['fore'][:2]), knee=np.mean(k['leg'][2:]+k['shin'][:2]), hip=k['leg'][0], bicep=k['arm'][2])
        s.helpers = {b: (dict(r, push=r['push']*s.size[b[:-1]]) if 'push' in r else dict(r)) for b, r in HELPERS.items()}
    def _trunk(s, p): y = np.clip(p[:, 1], 0, 2); return np.stack([p[:, 0]*s.f['kx'](y), s.f['y'](y), p[:, 2]*s.f['kz'](y)+s.f['dz'](y)], 1)
    def _limb(s, p, a, b, a2, r, g): d = b-a; L = length(d); d = d/L; t = (p-a)@d; c = PchipInterpolator([-.15, 0, 1/3, 2/3, 1, 1.15], [g[0], *g, g[3]])(np.clip(t/L, -.15, 1.15)); return a2+d*(t*r)[:, None]+((p-a)-d*t[:, None])*c[:, None]
    def _seg(s, n, p):
        k = s.k
        if n == 'trunk': return s._trunk(p)
        if n == 'head': return s.HO+(p-HO)*k['head']
        m = V(-1, 1, 1) if n[-1] == 'R' else V(1, 1, 1); q = p*m; n = n[:-1]
        o = s._limb(q, S, E, s.S, k['al'], k['arm']) if n == 'arm' else s._limb(q, E, W, s.E, k['al'], k['fore']) if n == 'fore' else s.W+(q-W)*k['hand'] if n == 'hand' else s._limb(q, H, K, s.H, s.r, k['leg']) if n == 'leg' else s._limb(q, K, A, s.K, s.r, k['shin']) if n == 'shin' else s.A+(q-A)*k['foot']
        return o*m
    def _home(s, b):
        j = fs.J[b][None]
        if b == 'root': return V(0, 0, 0)
        if b == 'head': return s._trunk(j)[0]
        n = b[:-1] if b[-1] in 'LR' else b; g = 'hand' if n in ('fingers', 'tips', 'thumb', 'thumbTip') else HOME[n]; return s._seg(g if g == 'trunk' else g+b[-1], j)[0]
    def to(s, p, n=None, w=None):
        p = np.asarray(p, float).reshape(-1, 3); w = fs.weights(p) if w is None else w; g = w@_G; g /= g.sum(1, keepdims=True); o = np.zeros_like(p)
        for i, k in enumerate(NAMES):
            m = g[:, i] > 1e-4
            if m.any(): o[m] += s._seg(k, p[m])*g[m, i:i+1]
        o += s._extra(p, g)
        if s.k.get('face'): m = p[:, 1] > HO[1]-.16; o[m] += fc.warp((p[m]-HO)/fs.fl.HEAD_SIZE, s.k['face'])*fs.fl.HEAD_SIZE*s.k['head']
        if n is None: return o
        n = unit(np.asarray(n, float)); a = unit(np.cross(n, np.where(np.abs(n[:, :1]) < .7, V(1, 0, 0), V(0, 1, 0)))); b = np.cross(n, a); h = .003      # two directions in the surface go along, the normal stands on them
        N = unit(np.cross(s.to(p+a*h)-s.to(p-a*h), s.to(p+b*h)-s.to(p-b*h))); return o, N
    def face_to(s, p): w = np.zeros((len(p), 48)); w[:, B['head']] = 1; return s.to(p, w=w)              # for what sits on the head alone
    def _extra(s, p, g):
        o = np.zeros_like(p); k = s.k; x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; sg = np.sign(p[:, 0]); tr = g[:, 0]
        if k.get('bust'):
            c = V(.090, 1.338, 0); u, v = (x-c[0])/.078, (y-c[1]); v = np.where(v > 0, v/.105, v/.062); r = np.sqrt(u*u+v*v); d = k['bust']*np.cos(np.clip(r, 0, 1)*np.pi/2)**1.6*step(z, .010, .075)*tr; o += np.stack([sg*d*.10, -d*.16, d], 1)
        if k.get('trap'): o[:, 1] -= k['trap']*np.exp(-((y-1.595+.35*(x-.06))/.050)**2)*step(x, .030, .070)*(1-step(x, .135, .185))*(1-g[:, 1])      # the muscle from neck to shoulder lower
        if k.get('hips'): d = k['hips']*np.exp(-((y-.90)/.085)**2)*step(x, .06, .16)*(1-g[:, [NAMES.index(q+s_) for q in ('arm', 'fore', 'hand') for s_ in 'LR']].sum(1)); o[:, 0] += sg*d; o[:, 2] -= d*.5*step(-z, .02, .08)
        return o
    def skin(s, level='near'):
        if level in s._d: return s._d[level]
        v, t, n = fs.skin(level); w = fs.skin_weights(level); q = s.to(v, w=w); r = 1-s.k['relief']
        if r > 0:                                              # softer: part of the fine relief goes, head, hands and feet stay
            e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); U = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),)*2).tocsr(); U = ((U+U.T) > 0).astype(float); U = sparse.diags(1/np.asarray(U.sum(1)).ravel())@U; g = w@_G; m = np.clip(1-g[:, [i for i, k in enumerate(NAMES) if k[:4] in ('head', 'hand', 'foot')]].sum(1)*2.5, 0, 1)*(1-step(v[:, 1], 1.56, 1.62)); m = (U@(U@m))[:, None]; o = q
            for _ in range(dict(near=44, mid=18, far=4)[level]): o = o+(.55 if _ % 2 == 0 else -.57)*(U@o-o)      # there and back: smooth without losing girth
            q = q+(o-q)*r*m
        if s.k.get('face'):                                    # the lobe of the ear ends in a hook on the hero's head, women get less of the lines at chin and mouth
            f = s.k['face']; f = fc.FACES[f] if isinstance(f, str) else f; h = (v-HO)/fs.fl.HEAD_SIZE; g = lambda c, r: np.exp(-(((np.abs(h[:, 0])-c[0])/r[0])**2+((h[:, 1]-c[1])/r[1])**2+((h[:, 2]-c[2])/r[2])**2)); m = np.clip(1.6*g((.070, -.036, -.012), (.013, .013, .016)), 0, 1)
            if f.get('soft'): m = np.maximum(m, f['soft']*.8*np.maximum(np.clip(1.5*g((0, -.100, .080), (.030, .014, .04)), 0, 1), .8*g((.036, -.060, .060), (.012, .026, .03))))
            e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); U = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),)*2).tocsr(); U = ((U+U.T) > 0).astype(float); U = sparse.diags(1/np.asarray(U.sum(1)).ravel())@U; o = q
            for _ in range(dict(near=30, mid=10, far=2)[level]): o = o+(U@o-o)*(.6*m)[:, None]
            q = o
        a = np.cross(q[t[:, 1]]-q[t[:, 0]], q[t[:, 2]]-q[t[:, 0]]); N = np.zeros_like(q)
        for i in range(3): e1, e2 = unit(q[t[:, (i+1) % 3]]-q[t[:, i]]), unit(q[t[:, (i+2) % 3]]-q[t[:, i]]); np.add.at(N, t[:, i], unit(a)*np.arccos(np.clip((e1*e2).sum(1), -1, 1))[:, None])
        s._d[level] = q, t, unit(N); return s._d[level]
    def form(s, p):
        p = np.asarray(p, float); q = p.reshape(-1, 3)
        if 'tree' not in s._d: v, _, n = s.skin('near'); s._d['tree'] = cKDTree(v), v, n
        T, v, n = s._d['tree']; r, i = T.query(q, 6); w = 1/np.maximum(r, 1e-5)**2; w /= w.sum(1, keepdims=True); d = (((q[:, None]-v[i])*n[i]).sum(-1)*w).sum(1); return np.where(np.abs(d) > .012, np.sign(d)*np.maximum(np.abs(d), r[:, 0]*.97), d).reshape(p.shape[:-1])
    def rebone(s, M):
        O = np.tile(np.eye(4), (20, 1, 1)); k = s.J['hips'][1]/fs.J['hips'][1]
        for i, b in enumerate(BONES[:20]):
            O[i, :3, :3] = M[i, :3, :3]; j = s.J[b]
            if i < 2: c = (M[i, :3, :3]@fs.J[b]+M[i, :3, 3])*k
            else: q = O[B[PARENTS[i]]]; c = q[:3, :3]@j+q[:3, 3]
            O[i, :3, 3] = c-O[i, :3, :3]@j
        return O
_made = {}
def shape(k, face=None):
    if isinstance(k, dict): return Shape(k | (dict(face=face) if face else {}))
    if (k, face) not in _made: _made[k, face] = Shape(KINDS[k] | (dict(face=face) if face else {}))
    return _made[k, face]
def person(build='man', face='plain', style='crop', level='mid', seed=1, beard=0.):
    """A whole person without clothes, ready to be put into a figure file: dict v, n, t, kind (one word per point: skin, hair, white, iris, pupil, lash, brow), w (n, 48), marks (n, 3: bytes 17-19), rest (the same points on the man, for cutting clothes; nan for eyes and hair).
    style: a name from flesh_face.STYLES or None. Joints and helpers: shape(build, face).J and .helpers"""
    s = shape(build, face); v, t, n = s.skin(level); m = fs.skin(level)[0]; w = fs.skin_weights(level); far = level == 'far'; kind = np.full(len(v), 'skin', object)
    if style: kind[fc.scalp(m, s, style)] = 'hair'
    L = [] if far else fc.parts(s)+([fc.hair(s, style, seed)] if style else []); V_, N_, T_, W_, K_, R_ = [v], [n], [t], [w], [kind], [m]; o = len(v); hd = np.zeros(48); hd[B['head']] = 1
    for a, b, c, k, _ in L: V_.append(a); T_.append(b+o); N_.append(c); W_.append(np.tile(hd, (len(a), 1))); K_.append(np.full(len(a), k, object)); R_.append(np.full((len(a), 3), np.nan)); o += len(a)
    kind = np.concatenate(K_); marks = np.zeros((o, 3), np.uint8); marks[:len(v)] = fs.skin_marks(m, beard); marks[kind != 'skin'] = 0
    return dict(v=np.concatenate(V_), n=np.concatenate(N_), t=np.concatenate(T_), kind=kind, w=np.concatenate(W_), marks=marks, rest=np.concatenate(R_))
