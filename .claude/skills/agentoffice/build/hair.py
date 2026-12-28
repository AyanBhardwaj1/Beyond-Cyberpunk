"""Hair as strips of strands, grown from the scalp: each strip follows a flow, keeps clear of the skull and falls with its own weight. Millimetres, head space.

Every style returns a list of strips dict(p=(n,k,3) centre lines, w=(n,k) half widths, up=(n,k,3) which way the flat side faces, seed, shade) and of solid meshes.
"""
import numpy as np
from figure import V, length, tube
from sculpt import grad, fit_to
from head import ss, gs

nrm = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
LINE = [(0, 67), (18, 67.5), (30, 63), (41, 56), (48, 38), (53, 14), (58, -8), (64, -15), (71, -12), (76, 20), (92, 27), (110, 22), (122, -6), (132, -38), (150, -55), (180, -58)]
def scalp(c=None, front=0., recede=0., line=LINE):
    a, h = np.array(line, float).T
    def f(p):
        t = np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2]+10)); y = np.interp(t, a, h)+front*gs(t/45, 1)+recede*gs((t-34)/13, 1); from skin import noise; return ss(-1.5, 3.5, p[..., 1]-y+2.4*noise(p, 3.1)+1.5*noise(p, 9.))
    return f
def roots(F, n, mask, rng, jit=.35):
    i = np.arange(n)+.5; ph = np.arccos(1-2*i/n); th = i*2.399963; d = np.stack([np.sin(ph)*np.sin(th), np.cos(ph), np.sin(ph)*np.cos(th)], -1)+rng.normal(0, jit*2/np.sqrt(n), (n, 3)); p = fit_to(F.base, nrm(d)*90, .8, 4)
    for _ in range(6): p = p-grad(F.base, p, .8)*F.base(p)[:, None]*.9
    k = mask(p) > rng.random(n)*.9+.05; return p[k]
def grow(F, r, d0, L, K, aim, stiff, clear, rng, wob=0.):
    """Walks every root K-1 steps. aim(p, t) is the wanted direction, stiff how fast it turns there, clear(t) the least height over the skin."""
    p = r+grad(F.base, r, .8)*.2; d = nrm(d0); out = [p.copy()]; n = len(r); L = np.broadcast_to(L, n); ph = rng.random((n, 3))*6.28
    for k in range(1, K):
        t = k/(K-1); a = nrm(aim(p, t)); d = nrm(d*(1-stiff)+a*stiff+(wob*np.sin(ph+t*7) if wob else 0)); p = p+d*(L/(K-1))[:, None]
        g = grad(F.base, p, .8); s = F.base(p); lift = np.maximum(clear(t)-s, 0); p = p+g*lift[:, None]; d = nrm(p-out[-1]); out.append(p.copy())
    return np.stack(out, 1)
def strips(F, P, w, rng, seedbase=0, shade=1., facing=None, twist=.35, root=.6, tip=.55):
    n, K, _ = P.shape; t = np.linspace(0, 1, K); g = grad(F.base, P.reshape(-1, 3), 1.).reshape(P.shape) if facing is None else facing; T = nrm(np.gradient(P, axis=1)); g = g+nrm(np.cross(T, g))*(rng.normal(0, twist, (n, 1, 1)))
    prof = np.minimum(root+(1-root)*np.minimum(t/.25, 1), 1-(1-tip)*np.maximum(t-.55, 0)/.45); return dict(p=P, w=np.broadcast_to(np.asarray(w).reshape(-1, 1), (n, 1))*prof*rng.uniform(.75, 1.2, (n, 1)), up=g, seed=rng.random(n), shade=np.broadcast_to(shade, n)*rng.uniform(.80, 1.18, n))
RIGHT = V(1, 0, 0); UP = V(0, 1, 0); FWD = V(0, 0, 1); A = lambda *v: np.array(v, float)

def short(F, mask, rng, n=420, L=(9, 15), w=3.6, clear=1.2, flow=None):          # clipped sides, lying down
    r = roots(F, n, mask, rng); g = grad(F.base, r, 1.); fl = flow or (lambda p: A(0, -1, -.55)+0*p); d = nrm(fl(r)-g*(fl(r)*g).sum(-1, keepdims=True)+g*.35); return strips(F, grow(F, r, d, rng.uniform(*L, len(r)), 4, lambda p, t: fl(p), .35, lambda t: clear*(.3+t), rng), w, rng, twist=.25)

def bob(F, c, rng, sc):                                        # chin length, side parting, swept fringe
    px = 20.; out = []
    for layer, (n, lift, w) in enumerate(((900, 2.5, 6.5), (1000, 6.5, 6.), (700, 10., 5.))):
        r = roots(F, n, sc, rng); side = np.where(r[:, 0] > px-.02*np.maximum(-r[:, 2], 0)*8, 1., -1.); front = ss(25, 62, r[:, 2])*ss(40, 62, r[:, 1]); g = grad(F.base, r, 1.); d = nrm(g*.7+np.stack([side*.9, .15+0*side, -.05-front*.0], -1)); top = r[:, 1]
        bottom = -70-6*rng.random(len(r))-8*gs(r[:, 2]/50, 1); L = np.clip((top-bottom)*1.05+18+22*(top > 80), 40, 240); fr = (front > .4) & (side < 0); L = np.where(fr, rng.uniform(78, 118, len(r)), L)
        s2 = side[:, None]; f2 = front[:, None]
        def aim(p, t):
            around = nrm(np.stack([np.sign(p[:, 0])*np.abs(p[:, 2])*0, -np.ones(len(p)), 0*p[:, 2]], -1)); a = A(0, -1, 0)+s2*A(1, 0, 0)*max(0, .75-t*1.6); a = a+f2*(s2 < 0)*A(-1.1, .25, .10)*max(0, .95-t*1.0); a = a+np.stack([-np.sign(p[:, 0])*ss(-45, -78, p[:, 1])*.55, 0*p[:, 0], .10*ss(-20, -70, p[:, 1])], -1); return a
        P = grow(F, r, d, L, 9, aim, .52, lambda t: lift*(.35+.8*min(t*2.2, 1)), rng, .02); P = keepoff(F, P); out.append(strips(F, P, w, rng, shade=[.82, 1., 1.1][layer], twist=.20, tip=.8))
    return out, []
def keepoff(F, P, face=True):                                 # nothing hangs over the eyes
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; w = ss(52, 40, x)*ss(24, 8, y)*ss(30, 50, z); Q = P.copy(); Q[..., 0] += np.sign(P[..., 0])*w*(54-x); return Q
def sweep(F, c, rng, sc):                                     # clipped sides and a full top brushed up and back
    topm = lambda p: sc(p)*ss(58, 66, p[..., 1]+.10*np.abs(p[..., 2])-.10*np.abs(p[..., 0])); out = [short(F, lambda p: sc(p)*(1-topm(p)*.8), rng, 1500, (8, 15), 3.6, .8, lambda p: A(0, -1, -.75)+0*p)]
    for n, lift, w, sh in ((900, 6, 6.0, .8), (1100, 13, 5.2, 1.), (800, 19, 4.4, 1.12)):
        r = roots(F, n, topm, rng); g = grad(F.base, r, 1.); fr = ss(-20, 66, r[:, 2]); d = nrm(g*1.0+np.stack([.10+0*fr, .5+0*fr, .25*fr], -1)); L = 34+46*fr+rng.uniform(-7, 9, len(r)); f2 = fr[:, None]
        P = grow(F, r, d, L, 8, lambda p, t: A(-.42, .55-1.5*t, -.95)+g*.45*(1-t)+f2*A(-.10, .75-.95*t, .30-.4*t), .36, lambda t: lift*(.25+.75*min(1, t*2))*(1-.35*max(0, t-.6)/.4), rng, .05); out.append(strips(F, P, w, rng, shade=sh, twist=.45, tip=.35))
    return out, []
def curls(F, c, rng, sc):
    out = []
    for n, lift, w, sh in ((420, 5, 7.5, .72), (460, 15, 7., 1.), (330, 25, 6.5, 1.12)):
        r = roots(F, n, sc, rng); g = grad(F.base, r, 1.); side = np.where(r[:, 0] > -12, 1., -1.); top = ss(20, 90, r[:, 1]); fr = ss(30, 65, r[:, 2]); d = nrm(g*1.2+np.stack([side*.35, .4+0*side, .1*fr], -1)); L = np.clip((r[:, 1]+78)*.95+34, 60, 200)*rng.uniform(.82, 1.08, len(r)); K = 15
        L = np.where(fr > .5, np.minimum(L, rng.uniform(80, 130, len(r))), L); s2 = side[:, None]
        P = grow(F, r, d, L, K, lambda p, t: A(0, -1, 0)+s2*A(1.0, 0, 0)*max(0, .7-t*1.5)+nrm(p*V(1, 0, 1))*.32*(t < .75)-nrm(p*V(1, 0, 1))*.25*(t > .8), .34, lambda t: lift*(.4+.9*min(1, t*2)), rng, .10)
        P = keepoff(F, P); T = nrm(np.gradient(P, axis=1)); N1 = nrm(np.cross(T, UP+.3*FWD)); N2 = np.cross(T, N1); t = np.linspace(0, 1, K); s = t*L[:, None]; wl = rng.uniform(21, 31, (len(r), 1)); a = rng.random((len(r), 1))*6.28+s/wl*6.283*np.where(rng.random((len(r), 1)) < .5, 1, -1); R = (rng.uniform(3.6, 6.2, (len(r), 1))*np.minimum(t*3.2, 1))[..., None]
        off = N1*np.cos(a)[..., None]+N2*np.sin(a)[..., None]; Q = P+off*R; k = F.base(Q)[..., None]; Q = Q+grad(F.base, Q.reshape(-1, 3), 1.).reshape(Q.shape)*np.maximum(1.5-k, 0); q = strips(F, Q, w, rng, shade=sh, facing=off, twist=.2, tip=.55); out.append(q)
    return out, []
def back(F, c, rng, sc, knot, tight=3.):                      # brushed back to one point
    out = []
    for n, lift, w, sh in ((900, 1.2, 6.8, .85), (1100, 2.8, 6., 1.)):
        r = roots(F, n, sc, rng); g = grad(F.base, r, 1.); to = nrm(knot-r); d = nrm(to-g*(to*g).sum(-1, keepdims=True)+g*.12); L = length(knot-r)*1.10+6
        P = grow(F, r, d, L, 9, lambda p, t: (knot-p)-grad(F.base, p, 1.)*((knot-p)*grad(F.base, p, 1.)).sum(-1, keepdims=True)*.85, .55, lambda t: lift*(.4+min(1, t*2)), rng, .012); e = ss(16, 0, length(P-knot))[..., None]; out.append(strips(F, P, w, rng, shade=sh, twist=.10, tip=.7))
    return out
def wrap(path, R, rng, n, w, turns=(.0, .5), flat=1., shade=1., K=None):                 # strips that follow a thick tube, for braids, buns and locks
    path = np.asarray(path, float); m = len(path); T = nrm(np.gradient(path, axis=0)); u = nrm(np.cross(T, V(.31, .2, .93))); v = np.cross(T, u); s = np.linspace(0, 1, m); a = (np.arange(n)/n*6.283+rng.uniform(-.2, .2, n))[:, None]+rng.uniform(*turns, n)[:, None]*6.283*s; o = u*np.cos(a)[..., None]+v*np.sin(a)[..., None]*flat; return dict(p=path+o*np.asarray(R).reshape(-1, 1), w=np.full((n, m), w)*rng.uniform(.8, 1.2, (n, 1)), up=o, seed=rng.random(n), shade=np.full(n, shade)*rng.uniform(.8, 1.18, n))
def braid(F, c, rng, sc):
    kn = V(16, -46, -98); out = back(F, c, rng, sc, kn); path = np.array([(16, -44, -97), (30, -72, -98), (62, -118, -88), (96, -158, -52), (112, -192, 8), (112, -236, 58), (108, -290, 82), (104, -345, 92), (102, -392, 96)], float); from scipy.interpolate import CubicSpline as CS; q = CS(np.linspace(0, 1, len(path)), path); M = 66; t = np.linspace(0, 1, M); C = q(t); T = nrm(q(t, 1)); sd = nrm(np.cross(T, nrm(C*V(1, 0, 1)+V(0, 0, 30)))); up = np.cross(sd, T); R = (12.5*(1-.45*t)*np.minimum(1, .55+t*8)); per = 9.5; solids = []
    for j in range(3): a = t*per*np.pi*2/1.5*.75+j*2.0944; X = np.sin(a); Z = np.sin(2*a); pth = C+sd*(X*R*.86)[:, None]+up*(Z*R*.42)[:, None]; solids.append((pth, R*.62, .9)); out.append(wrap(pth, R*.66, rng, 9, 3.6, (-.4, .4), shade=1.))
    end = C[-1]; tail = np.stack([end+(V(0, -1, .05)*k*7+0) for k in range(6)]); r = rng.normal(0, 3.4, (26, 1, 3))*np.linspace(.6, 1.6, 6)[None, :, None]*V(1, .2, 1); P = tail[None]+r; out.append(dict(p=P, w=np.full((26, 6), 2.6), up=nrm(r+1e-3), seed=rng.random(26), shade=np.ones(26))); band = (tube(np.stack([end+V(0, 3, 0), end+V(0, -4, 0)]), 6.8, 10), 'band'); return out, [('tube', s) for s in solids]+[band]
def bun(F, c, rng, sc):
    kn = V(0, 104, -52); out = back(F, c, rng, sc, kn); ctr = V(0, 124, -60); ax = nrm(V(0, 1, -.35)); u = nrm(np.cross(ax, FWD)); v = np.cross(ax, u); solids = []
    for j, (r0, h, rr) in enumerate(((25, -6, 11.5), (21, 6, 11.), (12, 15, 11.), (5, 18, 9.))):
        a = np.linspace(0, 6.6, 30)+j*1.9; pth = ctr+u*(np.cos(a)*r0)[:, None]+v*(np.sin(a)*r0)[:, None]+ax*(h+3*np.sin(a*1.5+j))[:, None]; solids.append(('tube', (pth, np.full(30, rr), .85))); out.append(wrap(pth, rr*1.06, rng, 16, 4.6, (.25, .6), shade=1.05))
    return out, solids
def locs(F, c, rng, sc):
    out, solids = [], []; r = roots(F, 210, sc, rng, .2); g = grad(F.base, r, 1.); r = r[g[:, 1] > -.55]; g = grad(F.base, r, 1.); fr = ss(20, 60, r[:, 2]); side = np.sign(r[:, 0]+rng.normal(0, 14, len(r))); L = rng.uniform(62, 104, len(r))*(1-.30*fr); d = nrm(g*1.1+UP*.30); s2 = side[:, None]
    P = grow(F, r, d, L, 11, lambda p, t: A(0, .55-2.3*t, 0)+s2*A(.75, 0, 0)*(1-t*.6)+nrm(p*V(1, 0, 1))*.35-A(0, 0, .25), .30, lambda t: 6+13*min(1, t*2), rng, .16); P = keepoff(F, P)
    for i, q in enumerate(P): s = np.linspace(0, 1, 11); solids.append(('tube', (q, 5.2*(1-.25*s)*(1+.10*np.sin(s*23+i))*np.where(s > .97, .55, 1), rng.uniform(.75, 1.2))))
    return [short(F, sc, rng, 500, (6, 10), 4., 1.)], solids
def beanie(F, c, rng, sc): return [short(F, lambda p: sc(p)*ss(30, 12, p[..., 1]), rng, 1100, (10, 20), 3.6, 1.2, lambda p: A(0, -1, -.45)+0*p)], []
STYLES = dict(bob=bob, sweep=sweep, curls=curls, braid=braid, bun=bun, locs=locs, beanie=beanie)

def brows(F, B, rng, n=95):
    """Short hairs that rise at the nose and lie toward the temple."""
    bx = np.sort(rng.random(n)**.9); X = B.get('x0', 13)+bx*B.get('len', 40); cen = 15.5+B.get('y', 0)+B.get('arch', 4.5)*np.sin(np.pi*bx**.85)+B.get('slope', 1.5)*(bx-.5)-B.get('drop', 3)*np.maximum(bx-.62, 0)*2.2; th = B.get('th', 4.2)*(1-.72*ss(.45, 1.05, bx)); Y = cen+rng.uniform(-.85, .75, n)*th; p = np.stack([X, Y, np.sqrt(np.maximum(90**2-X**2-Y**2, 100))], -1)
    for _ in range(8): g = grad(F.field, p, .6); p = p-V(0, 0, 1)*(F.field(p)/np.maximum(g[:, 2], .35))[:, None]
    lean = ss(0, .35, bx); d = nrm(np.stack([.25+.95*lean, 1-.95*lean+.25*np.sign(cen-Y)*lean, .15+0*bx], -1)); L = rng.uniform(5.5, 9., n)*(1-.35*bx); P = [p-grad(F.field, p, .6)*.2]; k = 3
    for i in range(1, k): q = P[-1]+d*(L/(k-1))[:, None]; g = grad(F.field, q, .6); q = q-g*(F.field(q)-.75*(1 if i == 1 else .7))[:, None]; P.append(q); d = nrm(d+np.stack([.25+0*bx, -.10*np.ones(n), 0*bx], -1))
    P = np.stack(P, 1); return dict(p=P, w=np.outer(rng.uniform(1.1, 1.7, n), [.8, 1, .45]), up=np.stack([grad(F.field, P[:, i], .6) for i in range(k)], 1), seed=rng.random(n), shade=rng.uniform(.85, 1.2, n))
def lashes(F, rng, up=True, n=34, L=8.5):
    c = F.c; t = np.linspace(.10, .97, n) if up else np.linspace(.30, .95, n); x = -14.3*c['eyew']+t*29.1*c['eyew']; y = F.lidline(x, 1 if up else 0); R = np.sqrt(np.maximum(13.4**2-(x/1.15)**2-y**2, 20)); p = F.E+np.stack([x, y+(.2 if up else -.2), R], -1); s = 1 if up else -1; f = (.55+.45*np.sin(np.pi*t**1.4)); d = nrm(np.stack([(x/14)*.7, s*(.10 if up else .5)+0*x, 1.0+0*x], -1)); L = L*f*rng.uniform(.8, 1.1, n); k = 4; P = [p]
    for i in range(1, k): P.append(P[-1]+d*(L/(k-1))[:, None]); d = nrm(d+V(0, s*.38, -.02))
    P = np.stack(P, 1); return dict(p=P, w=np.outer(np.ones(n), [.42, .36, .24, .06])*(1.25 if up else .8), up=np.broadcast_to(V(0, 1, .2), P.shape).copy()+np.stack([x/14, 0*x, 0*x], -1)[:, None], seed=rng.random(n), shade=np.ones(n))
def beard(F, rng, n=1500, L=(9, 17), sc=1.):
    p = np.stack([rng.uniform(-72, 72, n*3), rng.uniform(-124, -34, n*3), rng.uniform(-14, 96, n*3)], -1)
    for _ in range(14): p = p-grad(F.field, p, .8)*(F.field(p)*.8)[:, None]
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; g = grad(F.field, p, .8); line = np.interp(x, [0, 12, 26, 32, 48, 62, 75], [-45, -46.5, -57, -62, -56, -32, -14]); w = F.c['mouthw']; lip = (y < F.lipup(x)+1.6) & (y > F.lipdn(x)-1.8) & (x < w+1.); soul = (x > 5) & (x < 15) & (y < F.lipdn(x)) & (y > -84); sch = (y > -54) & (x < 3)
    k = (y < line) & ~lip & ~soul & ~sch & (z > np.interp(y, [-120, -70, -30], [22, -4, 8])) & (y > np.interp(z, [0, 60, 85], [-96, -122, -118])) & (g[:, 1] > -.93); p, g, x, y = p[k][:n], g[k][:n], x[k][:n], y[k][:n]
    mo = y > -61; d = np.stack([np.sign(p[:, 0])*np.where(mo, .8, .1), np.where(mo, -.55, -1.), .25+0*x], -1); d = nrm(d-g*(d*g).sum(-1, keepdims=True)*.9+g*.35); L_ = rng.uniform(*L, len(p))*np.where(mo, .62, 1)*sc*np.interp(y, [-70, -36], [1, .5]); P = [p-g*.4]; K = 5
    for i in range(1, K): q = P[-1]+d*(L_/(K-1))[:, None]; gg = grad(F.field, q, .8); q = q+gg*np.maximum(.9*i-F.field(q), 0)[:, None]; P.append(q); d = nrm(d+V(0, -.22, .02)+rng.normal(0, .10, d.shape))
    P = np.stack(P, 1); return dict(p=P, w=np.outer(rng.uniform(2.0, 3.2, len(p)), [.7, 1, 1, .8, .4]), up=np.repeat(g[:, None], K, 1)+rng.normal(0, .25, (len(p), 1, 3)), seed=rng.random(len(p)), shade=rng.uniform(.75, 1.2, len(p)))
