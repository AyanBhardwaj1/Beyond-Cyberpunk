"""Reid's bare head as a file of its own: assets/cast/reid_head.bin and reid_head.json. For the title and story scenes; src/hero/bare.js joins it to the suit while the game runs.
The shape is the face artist's (hero_hair.py, hero_form.py). Here it gets fewer triangles, eyes that turn, lids that close, and weights that keep the chin firm when he turns his head.
BARE_OUT=<dir> nice -n 15 python hero_bare.py          needs assets/cast/halflight.bin, for the shade his collar throws on his neck"""
import sys, os, json
import bpy                                                     # first: it brings mathutils along
import numpy as np
import figure
import hero_form as hf
import hero_hair as hh
from hero_form import V, HEADF, EYE, ER, HO, UPL, LOL, SKINF, length, normals
from figure import orient, strip, occlusion, write_bin
HERE = os.path.dirname(os.path.abspath(__file__)); CAST = os.path.join(HERE, '..', 'assets', 'cast'); OUT = os.environ.get('BARE_OUT') or CAST
BONES = ['chest', 'neck', 'head', 'eyeL', 'eyeR', 'lids']; CHEST, NECK, HEAD, EYEL, EYER, LIDS = range(6)
PALETTE = [dict(name='skin', color=list(hh.GAME_SKIN), rough=.46, metal=0., emit=[0, 0, 0])]+[dict(q) for q in hh.GAME_PALETTE]; SKIN = 0      # material m of hero_hair is entry m+1 here
PALETTE[hh.IRIS+1].update(color=[.130, .330, .580], emit=[.012, .040, .078])              # under a brow at night the painted blue turned black, so his eyes carry a little light of their own
S = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); unit = hh.unit
LID = ER+.0011; WIDE = 1.16                                    # the lids lie on an egg that is round about the x axis, so they slide over the eye when they turn about it

# ---- the triangles go where people look: full locks over the forehead, short ones behind; a fine mesh at brows, eyes and mouth
_blade, _decimate = hh.blade, figure.decimate; POINTS = {.0012: 4, .0010: 3}       # the height a lock is asked for tells which kind it is: .0030 long, .0024 the loose one, .0012 a fine strand, .0010 the short sides
def blade(C, N, w, h):
    k = POINTS.get(h, (8 if C[0][2] > .012 else 4) if h == .0030 else len(C)); return _blade(C, N, w, h) if k >= len(C) else _blade(hh.resample(C, k), unit(hh.resample(N, k)), hh.resample(np.asarray(w, float)[:, None], k)[:, 0], h)
def decimate(v, t, target, regions=None):
    if regions is None: return _decimate(v, t, 440)            # the cap under the locks
    lab, q = regions; n = sum(q)
    def lab2(p): L = np.array(lab(p)); x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; L[(z > .03) & (x > .009) & (x < .058) & (y > .0125) & (y < .0265)] = 4; return L
    return _decimate(v, t, target, (lab2, [int(n*k) for k in (.09, .23, .43, .12, .13)]))
hh.blade, figure.decimate = blade, decimate

def eyes():                                                    # (v, t, n, material, bone)
    look = unit(V(0, -.01, 1)); sx = unit(np.cross(V(0, 1, 0), look)); sy = np.cross(look, sx)
    for s, bone in ((1, EYEL), (-1, EYER)):
        o = EYE*V(s, 1, 1); ring = lambda a, n, r: o+np.stack([sx*np.cos(b)*np.sin(a)+sy*np.sin(b)*np.sin(a)+look*np.cos(a) for b in np.arange(n)*2*np.pi/n])*r
        for m, A, n, lift, b in ((hh.WHITE, (0, .62, 1.30), 14, 0, HEAD), (hh.PUPIL, (.42, .505), 16, .00020, bone), (hh.IRIS, (.19, .44), 16, .00026, bone), (hh.PUPIL, (0, .195), 10, .00034, bone)):
            if A[0] == 0: v = np.concatenate([[o+look*(ER+lift)]]+[ring(a, n, ER+lift) for a in A[1:]]); t = [(0, 1+k, 1+(k+1) % n) for k in range(n)]; j0, rows = 1, len(A)-1
            else: v = np.concatenate([ring(a, n, ER+lift) for a in A]); t = []; j0, rows = 0, len(A)
            for i in range(rows-1):
                for k in range(n): a, b_, c, d = (j0+i*n+k, j0+(i+1)*n+k, j0+(i+1)*n+(k+1) % n, j0+i*n+(k+1) % n); t += [(a, b_, c), (a, c, d)]
            nn = unit(v-o); yield v, orient(v, np.array(t), nn), nn, m, b
        g = o+unit(look+sx*-.22+sy*.24)*(ER+.0006); v = g+np.stack([sx*np.cos(b)+sy*np.sin(b) for b in np.arange(6)*np.pi/3])*.00105; nn = np.tile(look, (6, 1)); yield v, orient(v, np.array([(0, k, k+1) for k in range(1, 5)]), nn), nn, hh.WHITE, HEAD       # a catch light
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
    y = p[:, 1]+HO[1]; h = 1-S(HEADF(p), .003, .034); h = np.maximum(h, S(y, 1.690, 1.725)); c = 1-S(y, 1.575, 1.625); W = np.zeros((len(p), len(BONES))); W[:, HEAD] = h; W[:, NECK] = (1-h)*(1-c); W[:, CHEST] = (1-h)*c; return W

def body():                                                    # the suit without helmet, to shade against
    d = open(f'{CAST}/halflight.bin', 'rb').read(); nv, ni = np.frombuffer(d, '<u4', 2); a = np.frombuffer(d, np.uint8, nv*28, 16).reshape(nv, 28); t = np.frombuffer(d, '<u4', ni, 16+nv*28).reshape(-1, 3); p = a[:, :12].copy().view('<f4').astype(float)
    h = json.load(open(f'{CAST}/cast.json'))['people']['halflight']['bones'].index('head'); on = ((a[:, 20:24] == h)*a[:, 24:28].astype(int)).sum(1) >= 250; q = p[t].mean(1); return p, t[~on[t].all(1) & ~((a[t[:, 0], 16] == 0) & (q[:, 1] > 1.596-.22*(q[:, 2]+.02)) & (np.abs(q[:, 0]) < .12))]

def build(face=2500, rays=40):
    P, T, N, M, W, base, count = [], [], [], [], [], 0, {}
    def put(name, v, t, n, m, w):
        nonlocal base
        w = weights(v) if w is None else np.eye(len(BONES))[np.full(len(v), w)]; P.append(v+HO); T.append(np.asarray(t)+base); N.append(n); M.append(np.full(len(v), m+1)); W.append(w); base += len(v); count[name] = count.get(name, 0)+len(t)
    low = lambda p: p[:, 1]+HO[1]-(1.600-.22*(p[:, 2]+HO[2]+.02))                     # height over the lower edge of the collar's inside
    for v, t, n, m in hh.game_skin(tris=face):
        v, t, below = hh.split(v, t, lambda p: -.004-low(p)); n = normals(SKINF, v, .0008); t, v, n = figure.compact(t[~below], v, n); put('face', v, t, n, m, None)       # the skin ends inside the collar
    for v, t, n, m, b in eyes(): put('eyes', v, t, n, m, b)
    L, turn = lids()
    for v, t, n, m, b in L: put('lids', v, t, n, m, b)
    for v, t, n, m in hh.game_brows(34): put('brows', v, t, n, m, HEAD)
    for v, t, n, m in hh.game_hair(): put('hair', v, t, n, m, HEAD)
    P, T, N, M, W = map(np.concatenate, (P, T, N, M, W)); bp, bt = body(); O = occlusion(P, N, np.concatenate([P, bp]), np.concatenate([T, bt+len(P)]), rays); O[W[:, LIDS] > 0] = .82      # the open lids are hidden, but shut they lie in the light
    os.makedirs(OUT, exist_ok=True); write_bin(f'{OUT}/reid_head.bin', P, N, O, M, W, T); eye = lambda s: np.round(EYE*V(s, 1, 1)+HO, 5).tolist()
    json.dump(dict(mesh='reid_head.bin', size=os.path.getsize(f'{OUT}/reid_head.bin'), vertices=len(P), triangles=len(T), bones=BONES, joints=dict(eyeL=eye(1), eyeR=eye(-1), lids=eye(0)), shut=round(turn, 4), palette=PALETTE), open(f'{OUT}/reid_head.json', 'w'), indent=1); print('reid_head', len(P), 'vertices', len(T), 'triangles', count)
if __name__ == '__main__': build(*[int(a) for a in sys.argv[1:]])
