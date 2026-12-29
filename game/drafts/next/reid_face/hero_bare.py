"""Reid's bare head as a file of its own: assets/cast/reid_head.bin and reid_head.json. For the title and story scenes; src/hero/bare.js joins it to the suit while the game runs.
The shape is the face artist's (hero_hair.py, hero_form.py). Here it gets fewer triangles, eyes that turn, lids that close, and weights that keep the chin firm when he turns his head.
BARE_OUT=<dir> nice -n 15 python hero_bare.py          needs halflight.bin and cast.json of the suit, for the shade his collar throws on his neck: from assets/cast, or from BARE_SUIT"""
import sys, os, json
import bpy                                                     # first: it brings mathutils along
import numpy as np
import figure
import hero_form as hf
import hero_hair as hh
from hero_form import V, HEADF, EYE, ER, HO, UPL, LOL, SKINF, length, normals
from figure import orient, strip, occlusion, write_bin
HERE = '/home/user/GameCreate/game/tools'; CAST = HERE+'/../assets/cast'; OUT = os.environ.get('BARE_OUT') or CAST; SUIT = os.environ.get('BARE_SUIT') or CAST
import flesh, flesh_skin
HS = 1.0; world = lambda p: np.asarray(p)*HS+HO        # the head of the frozen body is a little larger than the one the face was made on
EDGE = [1.600, .048, .1, 1.7, -.034]                           # the upper line of the suit's collar (hero_fabric.neck_y): height in front, rise to the sides, between these angles, about this z
over = lambda w: w[:, 1]-EDGE[0]-EDGE[1]*S(np.abs(np.arctan2(w[:, 0], w[:, 2]-EDGE[4])), EDGE[2], EDGE[3])
BONES = ['chest', 'neck', 'head', 'eyeL', 'eyeR', 'lids']; CHEST, NECK, HEAD, EYEL, EYER, LIDS = range(6)
PALETTE = [dict(name='skin', color=list(hh.GAME_SKIN), rough=.60, metal=0., emit=[0, 0, 0])]+[dict(q) for q in hh.GAME_PALETTE]; SKIN = 0      # material m of hero_hair is entry m+1 here
PALETTE[hh.IRIS+1].update(color=[.115, .142, .108], emit=[.008, .0105, .008])              # under a brow at night the painted blue turned black, so his eyes carry a little light of their own
S = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); unit = hh.unit
LID = ER+.0011; WIDE = 1.16                                    # the lids lie on an egg that is round about the x axis, so they slide over the eye when they turn about it

# ---- the triangles go where people look: full locks over the forehead, short ones behind; a fine mesh at brows, eyes and mouth
_blade, _decimate = hh.blade, figure.decimate; POINTS = {.0012: 4, .0010: 3}       # the height a lock is asked for tells which kind it is: .0030 long, .0024 the loose one, .0012 a fine strand, .0010 the short sides
def blade(C, N, w, h):
    k = POINTS.get(h, (6 if C[0][2] > .005 else 4) if h == .0030 else len(C)); return _blade(C, N, w, h) if k >= len(C) else _blade(hh.resample(C, k), unit(hh.resample(N, k)), hh.resample(np.asarray(w, float)[:, None], k)[:, 0], h)
def decimate(v, t, target, regions=None):
    if regions is None: return _decimate(v, t, 430)            # the cap under the locks
    lab, q = regions; n = sum(q)
    def lab2(p): L = np.array(lab(p)); x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; L[(z > .03) & (x > .009) & (x < .058) & (y > .0125) & (y < .0265)] = 4; return L
    return _decimate(v, t, target, (lab2, [int(n*k) for k in (.20, .22, .38, .10, .10)]))
hh.blade, figure.decimate = blade, decimate

def warp(p):                                                   # his nose was broken once, one brow stands higher, one lid hangs lower, one corner of the mouth smiles first
    x, y, z = p.T; f = S(z, .040, .072); g = lambda cx, cy, rx, ry: np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)*f
    dx = .0021*g(0, -.013, .015, .0105)-.0011*g(0, -.034, .018, .0110)-.0012*g(0, -.115, .03, .016); dy = .0010*g(-.034, .019, .019, .011)-.0007*g(.032, .0032, .012, .0036)+.0019*g(.0245, -.068, .009, .010)+.0009*g(-.0245, -.068, .009, .010); dx = dx+np.sign(x)*.0022*S(np.abs(x), .0685, .0780)*S(y, -.060, -.030)
    return p+np.stack([dx, dy, 0*dx], 1)
def bend(v, n):                                                # points and their normals through warp
    v = np.asarray(v, float); h = 2e-4; J = np.stack([(warp(v+h*e)-warp(v-h*e))/(2*h) for e in np.eye(3)], 2); return warp(v), unit(np.einsum('nji,nj->ni', np.linalg.inv(J), n))
def eyes():                                                    # (v, t, n, material, bone)
    look = unit(V(0, -.01, 1)); sx = unit(np.cross(V(0, 1, 0), look)); sy = np.cross(look, sx)
    for s, bone in ((1, EYEL), (-1, EYER)):
        o = EYE*V(s, 1, 1); ring = lambda a, n, r: o+np.stack([sx*np.cos(b)*np.sin(a)+sy*np.sin(b)*np.sin(a)+look*np.cos(a) for b in np.arange(n)*2*np.pi/n])*r
        for m, A, n, lift, b in ((hh.WHITE, (0, .62, 1.62), 14, 0, HEAD), (hh.IRIS, (.19, .30, .42, .505), 16, .00026, bone), (hh.PUPIL, (0, .195), 10, .00034, bone)):
            if A[0] == 0: v = np.concatenate([[o+look*(ER+lift)]]+[ring(a, n, ER+lift) for a in A[1:]]); t = [(0, 1+k, 1+(k+1) % n) for k in range(n)]; j0, rows = 1, len(A)-1
            else: v = np.concatenate([ring(a, n, ER+lift) for a in A]); t = []; j0, rows = 0, len(A)
            for i in range(rows-1):
                for k in range(n): a, b_, c, d = (j0+i*n+k, j0+(i+1)*n+k, j0+(i+1)*n+(k+1) % n, j0+i*n+(k+1) % n); t += [(a, b_, c), (a, c, d)]
            nn = unit(v-o); yield v, orient(v, np.array(t), nn), nn, m, b
        x = np.linspace(-.0135, .0150, 10); y = UPL(x)+.0004; z = np.sqrt(np.maximum((ER+.0019)**2-(x/WIDE)**2-y**2, 2.4e-5)); P = (np.stack([x, y, z], 1)+EYE)*V(s, 1, 1); N = np.tile(unit(V(0, .25, 1)), (10, 1)); v, t, nn = strip(P, N, .0021, .0004); yield v, orient(v, t, nn), nn, hh.HAIR, HEAD

def lids():                                                    # modelled shut, stored open. Returns the pieces and the angle that shuts them
    x = np.linspace(-.0140, .0149, 9); rho = np.sqrt(np.maximum(LID**2-(x/WIDE)**2, 1e-6)); lo = np.arcsin(np.clip((LOL(x)-.0004)/rho, -.95, .95)); hi = np.arcsin(np.clip((UPL(x)+.0016)/rho, -.95, .95))
    turn = float(np.max(hi-lo))+.06; out = []; u = np.array([0, .45, 1.0]); on = lambda th, r=0: np.stack([x, (rho+r)*np.sin(th), (rho+r)*np.cos(th)], 1)
    P = np.concatenate([on(lo+(np.maximum(hi, lo+.1)-lo)*k+turn) for k in u]); n = len(x); t = np.array([q for i in range(len(u)-1) for k in range(n-1) for q in ((i*n+k, i*n+k+1, (i+1)*n+k+1), (i*n+k, (i+1)*n+k+1, (i+1)*n+k))]); N = unit(P*V(1/WIDE**2, 1, 1))
    E = on(lo+turn, .0003); EN = unit(E*V(1/WIDE**2, 1, 1)); ev, et, en = strip(E, EN, .0012, .0003)
    for s in (1, -1):
        f = V(s, 1, 1); inside = SKINF((P+EYE)*f); out.append(((P+EYE)*f, orient((P+EYE)*f, t, N*f), N*f, SKIN-1, LIDS)); out.append(((ev+EYE)*f, orient((ev+EYE)*f, et, en*f), en*f, hh.HAIR, LIDS))
    print('lids: turn %.3f rad, open they lie at most %.2f mm outside the skin' % (turn, inside.max()*1e3)); return out, turn

def weights(p):                                                # p in head space. Whatever belongs to the head stays rigid; the neck twists between collar and jaw
    y = world(p)[:, 1]; h = 1-S(HEADF(p), .003, .034); h = np.maximum(h, S(y, 1.690, 1.725)); f = flesh_skin.weights(world(p)); B = flesh_skin.B; W = np.zeros((len(p), len(BONES))); a, n = f[:, B['head']], f[:, B['neck']]      # below, as the cloth moves
    W[:, HEAD] = h+(1-h)*a; W[:, NECK] = (1-h)*n; W[:, CHEST] = (1-h)*(1-a-n); return W

def body():                                                    # the suit without helmet, to shade against
    d = open(f'{SUIT}/halflight.bin', 'rb').read(); nv, ni = np.frombuffer(d, '<u4', 2); a = np.frombuffer(d, np.uint8, nv*28, 16).reshape(nv, 28); t = np.frombuffer(d, '<u4', ni, 16+nv*28).reshape(-1, 3); p = a[:, :12].copy().view('<f4').astype(float)
    h = json.load(open(f'{SUIT}/cast.json'))['people']['halflight']['bones'].index('head'); on = ((a[:, 20:24] == h)*a[:, 24:28].astype(int)).sum(1) >= 250; q = p[t].mean(1); return p, t[~on[t].all(1) & ~((a[t[:, 0], 16] == 0) & (over(q) > 0) & (np.abs(q[:, 0]) < .12))]

def build(face=2500, rays=40):
    P, T, N, M, W, K, base, count = [], [], [], [], [], [], 0, {}
    def put(name, v, t, n, m, w):
        nonlocal base
        K.append(hh.paint(v)*(m == -1)*(name == 'face')); v, n = (v, n) if name == 'eyes' and m != hh.HAIR else bend(v, n); w = weights(v) if w is None else np.eye(len(BONES))[np.full(len(v), w)]; P.append(world(v)); T.append(np.asarray(t)+base); N.append(n); M.append(np.full(len(v), m+1)); W.append(w); base += len(v); count[name] = count.get(name, 0)+len(t)
    for v, t, n, m in hh.game_skin(tris=face):
        NECK_END = np.array([(0, 1.5843), (20, 1.5843), (40, 1.5856), (60, 1.5903), (80, 1.5936), (100, 1.5986), (120, 1.6036), (140, 1.6082), (160, 1.6101), (180, 1.6109)]); cutat = lambda w: np.interp(np.degrees(np.arctan2(np.abs(w[:, 0]), w[:, 2]+.034)), NECK_END[:, 0], NECK_END[:, 1]); v, t, below = hh.split(v, t, lambda p: cutat(world(p))-world(p)[:, 1]); n = normals(SKINF, v, .0008); t, v, n = figure.compact(t[~below], v, n)       # the skin ends 16 mm down inside the collar
        k = np.zeros(len(v)); w = world(v); q = figure.snap(flesh.FORM, w, 4, .008); fn = normals(flesh.FORM, q, .002); q -= fn*.0006; v = (w+(q-w)*k[:, None]-HO)/HS; n = unit(n+(fn-n)*k[:, None]); print('neck: at most %.1f mm from the face artist\'s form to the body' % (length(q-w)[k > .5].max(initial=0)*1e3)) if k.any() else None; put('face', v, t, n, m, None)
    for v, t, n, m, b in eyes(): put('eyes', v, t, n, m, b)
    L, turn = lids()
    for v, t, n, m, b in L: put('lids', v, t, n, m, b)
    for v, t, n, m in hh.game_scar(): put('scar', v, t, n, m, HEAD)
    for v, t, n, m in hh.game_hair(): put('hair', v, t, n, m, HEAD)
    P, T, N, M, W = map(np.concatenate, (P, T, N, M, W)); K = np.concatenate(K); bp, bt = body(); O = occlusion(P, N, np.concatenate([P, bp]), np.concatenate([T, bt+len(P)]), rays); h = (P-HO)/HS; on = M == 0; x, y = np.abs(h[:, 0]), h[:, 1]; bag = np.exp(-(((x-.0300)/.0125)**2+((y+.0125)/.0042)**2))*(h[:, 2] > .045); O[on] *= 1-.26*bag[on]; O[W[:, LIDS] > 0] = .82      # the open lids are hidden, but shut they lie in the light
    a = np.abs(h)*V(1, 0, 0)+h*V(0, 1, 1); near = (y < -.030) & (y > -.052) & (h[:, 2] > .078) & (x < .018); O[near] *= .10+.90*S(hf.NOSTRIL(a[near]), .0001, .0027)       # the light fails towards the opening instead of ending at its edge
    from_ear = hf.EAR(np.abs(h)*V(1, 0, 0)+h*V(0, 1, 1)); O[on] *= 1-.35*(1-S(from_ear[on], .0, .003))*S(y[on], .0, .015); top = (M == hh.HAIR+1) | (M == hh.SHINE+1); O[top & (h[:, 1] > .02)] = np.maximum(O[top & (h[:, 1] > .02)], .55); O[top] *= .42+.58*S(hh.over_(h[top]), -.004, .022)*1.+.58*(1-S(np.degrees(np.arctan2(x[top], h[top, 2]+.02)), 20, 45))*(1-S(hh.over_(h[top]), -.004, .022)); e = hh.edge(h); O[on & (e > -.014)] = np.maximum(O[on & (e > -.014)], .80); side = S(x, .0045, .0080)*(1-S(x, .0170, .0230))*S(y, -.0370, -.0290)*(1-S(y, .0020, .0130))*(h[:, 2] > .058)*on; N = N+side[:, None]*V(0, 0, .60); O = O*(1-.22*side); N = N/length(N)[:, None]        # lamps behind him do not reach the side of his nose, his cheek is in the way; the game has no shadow that fine
    # the iris: lighter in the middle, dark towards its rim, and the upper lid throws its shade on the whole eye
    for s in (1, -1):
        c = EYE*V(s, 1, 1); q = (h-c)/np.maximum(length(h-c), 1e-9)[:, None]; ball = np.isin(M, (hh.WHITE+1, hh.IRIS+1, hh.PUPIL+1)) & (length(h-c) < ER*1.1); a = np.arccos(np.clip(q@unit(V(0, -.01, 1)), -1, 1)); i = ball & (M == hh.IRIS+1); O[ball] = 1; O[i] = np.interp(a[i], [.19, .30, .42, .505], [.62, 1, .78, .16]); w_ = ball & (M == hh.WHITE+1); O[w_] = 1-.40*S(a[w_], .45, 1.1); O[ball] *= 1-.50*S(q[ball, 1], .02, .30)
    lp = M == hh.LIPS+1; rng = np.random.default_rng(2); mouth = lp & (h[:, 2] > .062) & (y < -.055); N[mouth] += rng.normal(size=(mouth.sum(), 3))*.07; O[mouth] *= rng.uniform(.78, 1, mouth.sum()); N = N/length(N)[:, None]; hang = np.exp(-((x-.0258)**2+(y+.0679)**2)/.0030**2)*(h[:, 2] > .055); O *= 1-.12*hang
    os.makedirs(OUT, exist_ok=True); write_bin(f'{OUT}/reid_head.bin', P, N, O, M, W, T); raw = np.fromfile(f'{OUT}/reid_head.bin', np.uint8); raw[16+17:16+28*len(P):28], raw[16+18:16+28*len(P):28] = np.round(K*255).T; raw.tofile(f'{OUT}/reid_head.bin'); eye = lambda s: np.round(world(EYE*V(s, 1, 1)), 5).tolist()
    json.dump(dict(mesh='reid_head.bin', size=os.path.getsize(f'{OUT}/reid_head.bin'), vertices=len(P), triangles=len(T), bones=BONES, joints=dict(eyeL=eye(1), eyeR=eye(-1), lids=eye(0)), shut=round(turn, 4), palette=PALETTE), open(f'{OUT}/reid_head.json', 'w'), indent=1); print('reid_head', len(P), 'vertices', len(T), 'triangles', count)
if __name__ == '__main__': build(*[int(a) for a in sys.argv[1:]])
