"""Hair. Millimetres, head space.

A style is a shape (how far the hair stands off the skull, and what hangs below it), a flow (which way it is combed) and strands that ride on that shape.
The body of the hair is one soft shell which carries the flow; on top lie strips of strands. The hairline itself is drawn into the skin (skin.py), so it never ends in an edge.
Every style returns a list of strips dict(p=(n,k,3) centre lines, w=(n,k) half widths, up=(n,k,3) which way the flat side faces, seed, shade) and of solid meshes.
"""
import numpy as np
from scipy.interpolate import CubicSpline as CS
from scipy.spatial import cKDTree
from figure import V, length, tube, ellipsoid, cone, smin, union
from sculpt import grad, fit_to, band_mesh, reduce_
from head import ss, gs

nrm = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
RIGHT = V(1, 0, 0); UP = V(0, 1, 0); FWD = V(0, 0, 1); A = lambda *v: np.array(v, float); st = lambda *a: np.stack(np.broadcast_arrays(*a), -1).astype(float)
# height of the hairline against the angle round the skull, 0 in front, 180 at the nape
MAN = [(0, 67), (7, 67.5), (15, 70), (22, 70), (29, 65.5), (36, 57), (43, 46.5), (50, 37), (55.5, 29), (59, 18), (61.5, 2), (64, -13), (70.5, -15), (73.5, -5), (77, 16), (83, 25), (96, 25), (106, 18), (114, 2), (122, -22), (134, -46), (150, -58), (180, -62)]
WOMAN = [(0, 64.5), (8, 65), (17, 65.5), (26, 62), (34, 55), (42, 45), (49, 35), (55, 25), (60, 12), (64, 1), (69, -3), (74, 4), (79, 18), (86, 25), (96, 25), (106, 18), (114, 2), (122, -20), (134, -42), (150, -54), (180, -58)]
def scalp(c=None, front=0., recede=0., line=None, soft=(-1.5, 3.5), rough=1.):
    """0 on bare skin, 1 under hair, soft over the given millimetres."""
    from skin import noise
    a, h = np.array(line or (WOMAN if c and c['face'].get('fem', 0) > .5 else MAN), float).T; sl = np.gradient(h, a)/1.5
    def f(p):
        t = np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2]+20)); y = np.interp(t, a, h)+front*gs(t/45, 1)+recede*gs((t-27)/12, 1); return ss(*soft, (p[..., 1]-y)/np.sqrt(1+np.minimum(np.interp(t, a, sl)**2, 12))+(rough*(1.5*noise(p, 3.1)+1.8*noise(p, 9.)) if rough else 0))
    return f
def deep(c, lo=-1, hi=24): return scalp(c, **c.get('hairline', {}), soft=(lo, hi), rough=0.)        # 0 at the hairline, 1 well inside it
def roots(F, n, mask, rng, jit=.35):
    i = np.arange(n)+.5; ph = np.arccos(1-2*i/n); th = i*2.399963; d = np.stack([np.sin(ph)*np.sin(th), np.cos(ph), np.sin(ph)*np.cos(th)], -1)+rng.normal(0, jit*2/np.sqrt(n), (n, 3)); p = nrm(d)*95
    for _ in range(9): p = p-grad(F.base, p, .8)*F.base(p)[:, None]*.92
    k = mask(p) > rng.random(n)*.9+.05; return p[k]
def pick(p, n, rng): return p if len(p) <= n else p[rng.choice(len(p), n, replace=False)]
def strips(P, up, w, rng, shade=1., twist=.2, root=.5, tip=.4):
    n, K, _ = P.shape; t = np.linspace(0, 1, K); T = nrm(np.gradient(P, axis=1)); g = up+nrm(np.cross(T, up))*(rng.normal(0, twist, (n, 1, 1))); prof = np.minimum(root+(1-root)*np.minimum(t/.25, 1), 1-(1-tip)*np.maximum(t-.55, 0)/.45)
    return dict(p=P, w=np.broadcast_to(np.asarray(w, float).reshape(-1, 1), (n, 1))*prof*rng.uniform(.75, 1.2, (n, 1)), up=g, seed=rng.random(n), shade=np.broadcast_to(shade, n)*rng.uniform(.90, 1.10, n))
def lockwise(p, rng, gap, *spread):                           # neighbours share their bend and length, which makes locks
    m = max(8, int(len(p)/gap)); c = p[rng.choice(len(p), min(m, len(p)), replace=False)]; own = cKDTree(c).query(p)[1]; return [rng.normal(size=len(c))[own]*s for s in spread]
def comb(g, p, flow, L, lift, rng, k=8, wave=0., wl=60., phase=0., gather=None, w=3., shade=1., tip=.4, root=.5, twist=.12, start=.35, free=0., bow=0.):
    """Strands that start at p and ride on the shape g along the flow. lift: how high over it. wave, wl: size and length of the waves. free: how far the ends may leave the shape."""
    n0 = len(p); P = np.empty((n0, k, 3)); U = np.empty((n0, k, 3)); q = p.copy(); L, lift, wave, phase = (np.broadcast_to(np.asarray(a, float), n0) for a in (L, lift, wave, phase)); f0 = flow(p); f0 = nrm(f0)
    for i, s in enumerate(np.linspace(0, 1, k)):
        n = grad(g, q, 1.); f = nrm(flow(q)); f = nrm((1-start*(1-s))*f+start*(1-s)*f0); f = nrm(f-n*(f*n).sum(1)[:, None]); b = np.cross(n, f); a = s*L/wl*6.283+phase; amp = wave*min(1, s*3.5)
        P[:, i] = q+n*(lift*min(1, .45+s*5)*(1+free*s*s)+bow*np.sin(np.pi*min(1, s*2.2)))[:, None]+b*(amp*np.sin(a))[:, None]+n*(amp*.45*np.cos(a))[:, None]; U[:, i] = nrm(n+b*(np.cos(a)*np.minimum(amp*.09, .8))[:, None])
        q = q+f*(L/(k-1)*(.50+1.*ss(0, .5, s)))[:, None]; q = q-grad(g, q, 1.)*g(q)[:, None]*.95
    return strips(P, U, w, rng, shade, twist, root, tip)
def shell(g, box, flow, edge, tone=.8, tris=2200, h=2.8, casts=.6):
    """The body of the hair. edge(p): 0 where it has thinned out to nothing, 1 where it is full."""
    v, t = band_mesh(g, box[0], box[1], h, lip=1.6); e = edge(v); t = t[e[t].max(1) > .015]; v, t = reduce_(v, t, tris); u, t = np.unique(t, return_inverse=True); v = fit_to(g, v[u], 1.); t = t.reshape(-1, 3); n = grad(g, v, 1.4); d = flow(v); d = nrm(d-n*(d*n).sum(-1, keepdims=True)); return 'cap', (v, t, n, d, tone, np.clip(edge(v), 0, 1), casts)
HEADBOX = ((-108, -98, -146), (108, 160, 116))
def clipped(F, mask, rng, n, flow, L=(5, 11), w=.75, shade=.95):                          # short sides: many fine hairs lying almost flat
    r = roots(F, n, mask, rng); g = grad(F.base, r, 1.); d = flow(r)+rng.normal(0, .10, r.shape); d = nrm(d-g*(d*g).sum(-1, keepdims=True)); L = rng.uniform(*L, len(r)); P = [r-g*.2]
    for s in (0., 1.): q = P[-1]+nrm(d*(.8+.5*s)+grad(F.base, P[-1], 1.)*(.42*(1-s)+.04))*(L/2)[:, None]; P.append(q)
    P = np.stack(P, 1); return strips(P, grad(F.base, P.reshape(-1, 3), 1.).reshape(P.shape), w, rng, shade, .12, .5, .35)
def wisps(F, rng, sc, n=300, flow=None, L=(8, 16), w=.5):      # sparse fine hairs that carry the hairline into the skin
    e = lambda p: sc(p)*(1-sc(p))*4*(p[..., 2] > -30); r = pick(roots(F, n*9, e, rng), n, rng); g = grad(F.base, r, 1.); d = (flow(r) if flow else np.where((r[:, 2] > 38)[:, None], A(.05, .5, -.8), A(0, -.6, -.6)))+rng.normal(0, .16, r.shape); d = nrm(d-g*(d*g).sum(-1, keepdims=True)); L = rng.uniform(*L, len(r))[:, None]; P = np.stack([r-g*.2, r+d*L*.5+g*.9, r+d*L+g*.6], 1); return strips(P, np.repeat(g[:, None], 3, 1), w, rng, .95, .1, .7, .2)

# ---------------------------------------------------------------- hair that is parted and falls
def parted(F, c, rng, sc):
    """h: options. part (x of the parting), top (height), ys, rx, rz, cz: the hanging shape from top to bottom, end: where it stops, open: z of its front edge at temple, cheek and below, wave, wl, back: how far it is combed back."""
    o = dict(part=18., top=12., ys=(30, -30, -75), rx=(80, 85, 80), rz=(92, 92, 84), cz=(-18, -18, -20), end=-82., open=(34, 26, 14), wave=0., wl=70., back=.45, bang=0., n=1000, w=2.7, curl=.35, front=None, rag=7., tuck=0); o.update(c.get('hairopt', {})); ys, rx, rz, cz = (np.array(o[k], float)[::-1] for k in ('ys', 'rx', 'rz', 'cz')); end = o['end']; W = F.c['width']*(1-.03*F.c['fem']); dp = deep(c, -2, 26); px = o['part']; from skin import noise
    ptx = lambda p: px*(1-.35*ss(40, -60, p[..., 2])); side = lambda p: np.where(p[..., 0] > ptx(p), 1., -1.); on = lambda p: ss(62, 84, p[..., 1])*ss(-72, -40, p[..., 2])
    hi = lambda p: ss(0, 1, dp(p))*(o['top']+o.get('lift', 5.)*gs((np.abs(p[..., 0]-ptx(p))-26)/22, 1)*ss(-40, 40, p[..., 2])*ss(40, 80, p[..., 1]))-1.7*gs((p[..., 0]-ptx(p))/2.4, 1)*on(p)*ss(.1, .6, dp(p))-1.0
    def hang(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a, b, m = (np.interp(y, ys, q) for q in (rx, rz, cz)); a = a*W; q = np.stack([x/a, (z-m)/b], -1); r = length(q); an = np.arctan2(x, z-m); rib = (1.8*np.sin(an*9+.02*y)+1.1*np.sin(an*17+1.3+.03*y))*ss(20, -30, y); d = (r-1)*np.minimum(a, b)*.95-rib; zf = np.interp(y, [end, -70, -20, 40], [o['open'][2], o['open'][2], o['open'][1], o['open'][0]]); fr = z-zf-.10*(np.abs(x)-60); d = -smin(-d, -fr, 9.); return -smin(-d, -np.maximum(y-46, end-y), 10.)
    g = lambda p: smin(F.base(p)-hi(p), hang(p), 14.)
    if o['front']: fb = [cone(a_, b_, ra, rb) for (a_, ra), (b_, rb) in zip(o['front'][:-1], o['front'][1:])]; g0 = g; lk = union(*fb, k=12.); g = lambda p: smin(g0(p), lk(p*V(1, 1, 1)), 14.)
    def flow(p):
        s = side(p); t = ss(30, 92, p[..., 1]); fr = ss(20, 70, p[..., 2]); low = ss(-40, end+6, p[..., 1]); a = st(s*(t*1.05+.10), -.12-1.0*(1-t)+.10*t*fr, -o['back']*(.35+1.1*fr*t)-.18*fr*(1-t)); a = a+st(-np.sign(p[..., 0])*low*o['curl'], 0*low, -np.sign(p[..., 2]+20)*low*o['curl']*.7)
        return a
    lowest = min(end, min(q[0][1] for q in o['front']) if o['front'] else end); bot = lambda p: ss(lowest+1, lowest+24, p[..., 1]+5*noise(p*V(1, .05, 1), 7.)) if not o['front'] else ss(0, 22, np.minimum(p[..., 1]-lowest, np.where((lk(p) < 5) & (p[..., 1] < end+30), 99, p[..., 1]-end))+5*noise(p*V(1, .05, 1), 7.))
    edge = lambda p: np.where(p[..., 1] > 8, np.maximum(ss(.02, .42, dp(p)), ss(3, 9, F.base(p))*(p[..., 1] < 50)), ss(.8, 4., F.base(p)))*bot(p); lo = (-112, min(lowest, end)-14, -150 if end > -160 else -170); sol = [shell(g, (lo, (112, 160, 118)), flow, edge, .84, o.get('tris', 3000), 3.2)]
    out = []; full = lambda p: sc(p)*(p[..., 1] > -30)
    for frac, lift, w, sh, dpth in ((.32, 1.0, 1.35, .86, 0), (.40, 2.0, 1., 1.0, 0), (.28, 3.2, .62, 1.10, 0)):
        n = int(o['n']*frac); r = pick(roots(F, n*3, full, rng), n, rng); p0 = r-grad(g, r, 1.)*g(r)[:, None]*.9*ss(.05, .5, dp(r))[:, None]; tn, ph, dl = lockwise(r, rng, 7, .10, 1.2, .10); y1 = end-rng.random(n if len(r) == n else len(r))*o['rag']; L = np.clip((r[:, 1]-y1)*1.02+np.maximum(r[:, 1]-40, 0)*.55, 40, 520)*(1+dl*.35)*rng.uniform(.93, 1.02, len(r))
        out.append(comb(g, p0, lambda q, s0=None: flow(q), L, lift+rng.uniform(-.3, .7, len(r)), rng, o.get('k', 11), o['wave']*rng.uniform(.7, 1.2, len(r)), o['wl'], ph+np.where(r[:, 0] > ptx(r), 0, 2.), w=o['w']*w, shade=sh, tip=.55, root=.45, free=.6))
    for m, lift, w, sh in ((320, 1.5, 1.8, .97), (270, 2.3, 1.2, 1.05)):
        r = pick(roots(F, m*9, lambda p: sc(p)*ss(48, 62, p[..., 1])*np.maximum(gs((np.abs(p[..., 0]-ptx(p))-5)/11, 1), .8*ss(40, 62, p[..., 2])), rng), m, rng); p0 = r-grad(g, r, 1.)*g(r)[:, None]*.95; tn, ph = lockwise(r, rng, 6, .1, 1.2); out.append(comb(g, p0, flow, rng.uniform(62, 105, len(r)), lift, rng, 6, o['wave']*.6, o['wl'], ph, w=w, shade=sh, tip=.25, root=.7, start=.1, bow=.8))
    if o['bang']:                                             # shorter hair that frames the face from the parting outward
        r = pick(roots(F, 2600, lambda p: sc(p)*(1-dp(p)*.9)*(p[..., 2] > 52), rng), 120, rng); s = side(r)[:, None]; L = o['bang']*rng.uniform(.86, 1.06, len(r)); K = 10; P = [r]; d = nrm(grad(F.base, r, 1.)*.8+s*A(.75, .25, .0)); X0 = 58*W
        for i in range(1, K): t = i/(K-1); d = nrm(d*.55+.45*(s*A(1.05-1.0*t, 0, 0)+A(0, -.25-1.4*t, .10-.40*t)+s*A(-.35, 0, 0)*ss(.75, 1, t))); q = P[-1]+d*(L/(K-1))[:, None]; q[:, 0] += np.sign(s[:, 0])*np.maximum(X0*ss(62, 22, q[:, 1])-np.abs(q[:, 0]), 0)*(q[:, 2] > 10); e = F.base(q); q += grad(F.base, q, 1.)*np.maximum((4+5*np.sin(np.pi*t)**.5)-e, 0)[:, None]; gg = g(q); q = q-grad(g, q, 1.)*(np.maximum(gg-3.5, 0)*ss(.35, .75, t))[:, None]; P.append(q)
        P = np.stack(P, 1); out.append(dict(strips(P, grad(F.base, P.reshape(-1, 3), 1.).reshape(P.shape), 2.2, rng, 1.06, .15, .4, .35), fringe=1))
    return out+[wisps(F, rng, sc, 200, flow, (10, 22))], sol

# ---------------------------------------------------------------- short hair with a longer top
def cropped(F, c, rng, sc):
    """h: options. top: height at the forehead, crown: at the back, L: length of the top, part: None or x of a side parting, go: which way the top is combed, wave, fade: how high the short sides reach."""
    o = dict(top=20., crown=9., L=(34, 74), part=None, go=(-.25, 0, -1.), wave=.6, wl=46., fade=(56, 78), n=960, w=1.95, sides=560, sideL=(6, 12), tight=1.1, spike=.4, gap=6, rise=38); o.update(c.get('hairopt', {})); dp = deep(c, -1, 20); long_ = deep(c, -1, o['rise']); from skin import noise
    ahead = lambda p: ss(22, 48, p[..., 2])*ss(66, 50, np.abs(p[..., 0])); full = lambda p: dp(p)+(long_(p)-dp(p))*ahead(p)          # above the forehead the hair gains its height over a longer way: a slope, not a ledge with a dark underside
    top = lambda p: ss(*o['fade'], p[..., 1]+.10*np.clip(-p[..., 2], -20, 70)-.05*np.abs(p[..., 0])); px = o['part']; sd = (lambda p: np.where(p[..., 0] > px, 1., -1.)) if px is not None else (lambda p: 0*p[..., 0]); dip = (lambda p: 3.*gs((p[..., 0]-px-.05*p[..., 2])/3.6, 1)*ss(-50, -20, p[..., 2])*top(p)) if px is not None else (lambda p: 0*p[..., 0])
    ht = lambda p: (o['crown']+(o['top']-o['crown'])*ss(-30, 62, p[..., 2]))*(1-.50*ss(24, 58, np.abs(p[..., 0]))); H = lambda p: ss(0, 1, full(p))*(o['tight']+top(p)*(ht(p)+.6*np.sin(p[..., 0]*.34+.05*p[..., 2]+2*np.sin(p[..., 2]*.06))*ss(-50, 20, p[..., 2])))-dip(p)-.9; g = lambda p: F.base(p)-H(p); go = V(*o['go'])
    def flow(p):
        t = np.maximum(top(p), ss(22, 46, p[..., 2])*ss(64, 50, np.abs(p[..., 0])))[..., None]; s = sd(p); a = np.where((s > 0)[..., None], go*V(-1 if px is not None else 1, 1, 1), go) if px is not None else go+0*p; a = a+st(.004*p[..., 0], 0*s, 0*s); return nrm(a)*t+A(0, -1, -.75)*(1-t)*.8
    edge = lambda p: ss(.03, .40, dp(p))*(.55+.45*ss(.0, .5, top(p))+.0); out = []
    def rising(p):                                            # along the hairline hair grows up first and then joins the rest
        k = (ss(.75, .15, long_(p))*ahead(p))[..., None]; return nrm(flow(p)*(1-k)+(V(.30*go[0], 1., -.45)+st(.006*p[..., 0], 0*p[..., 0], 0*p[..., 0]))*k)
    for frac, lift, w, sh in ((.13, .5, .95, .97), (.09, 1.5, .6, 1.12)):
        n = int(o['n']*frac); r = pick(roots(F, n*30, lambda p: sc(p)*ahead(p)*ss(.42, .12, long_(p)), rng), n, rng); p0 = r-grad(g, r, 1.)*g(r)[:, None]*.35; tn, ph, dl, dh = lockwise(r, rng, o['gap'], .20, 1.6, .16, .7); L = rng.uniform(22, 36, len(r))*(1+dl); fl = lambda q, a=tn: (lambda f: f*np.cos(a)[:, None]+st(-f[:, 2], 0*a, f[:, 0])*np.sin(a)[:, None])(rising(q)); out.append(comb(g, p0, fl, L, lift+rng.uniform(-.3, .5, len(r))+dh*o['spike'], rng, 7, o['wave']*.6, o['wl'], ph, w=o['w']*w, shade=sh, tip=.30, root=.40, free=.4*o['spike']))
    for frac, lift, w, sh, z0 in ((.30, -.8, 1.1, .86, 0), (.42, .6, .9, 1., 0), (.28, 1.9, .62, 1.12, 0), (.34, .5, 1.0, .96, 1), (.20, 1.7, .62, 1.10, 1)):          # the last one: more hair where it starts, above the forehead
        n = int(o['n']*frac); r = pick(roots(F, n*(12 if z0 else 5), lambda p: sc(p)*top(p)*(ss(12, 40, p[..., 2]) if z0 else 1), rng), n, rng); p0 = r-grad(g, r, 1.)*g(r)[:, None]*(.93 if z0 else .60); tn, ph, dl, dh = lockwise(r, rng, o['gap'], .16, 1.6, .12, .9); L = np.interp(r[:, 2], [-40, 62], o['L'])*(1+dl)*rng.uniform(.9, 1.08, len(r)); fl = lambda q, a=tn: (lambda f: f*np.cos(a)[:, None]+st(-f[:, 2], 0*a, f[:, 0])*np.sin(a)[:, None])(flow(q)); out.append(comb(g, p0, fl, L, lift+rng.uniform(-.4, .6, len(r))+dh*o['spike'], rng, 7, o['wave']*rng.uniform(.6, 1.3, len(r)), o['wl'], ph, w=o['w']*w, shade=sh, tip=.32, root=.45, free=.5*o['spike']))
    out.append(clipped(F, lambda p: sc(p)*(1-.85*top(p)), rng, o['sides']*2, lambda p: A(0, -1, -.75)+0*p, o['sideL'], .95)); return out+[wisps(F, rng, sc, 220, lambda p: np.where((p[:, 2] > 38)[:, None], nrm(flow(p))+A(0, .5, 0), A(0, -.7, -.6)))], [shell(lambda p: g(p)+2.2*ss(.0, .5, top(p)), HEADBOX, flow, edge, .84, 1500, 2.6)]
def beanie(F, c, rng, sc): return [clipped(F, lambda p: sc(p)*ss(42, 28, p[..., 1]), rng, 900, lambda p: A(0, -1, -.45)+0*p, (7, 13), .7)], [shell(lambda p: F.base(p)-(2.4*ss(0, .7, deep(c, -1, 14)(p))*ss(58, 44, p[..., 1])-.8), HEADBOX, lambda p: A(0, -1, -.45)+0*p, lambda p: ss(.03, .5, deep(c, -1, 14)(p))*ss(56, 48, p[..., 1]), .7, 1000)]

# ---------------------------------------------------------------- hair combed back to one point
def combed(p, knot): w = ss(-35, 35, p[..., 2])[..., None]; return nrm(nrm(knot-p)*(1-w)+w*st(.010*p[..., 0], (.30 if knot[1] > 0 else -.02), -1.))
def back(F, c, rng, sc, knot, h=4., n=560):
    dp = deep(c, -1, 22); k0 = V(*knot); a_ = lambda p: np.arctan2(p[..., 0]-k0[0], np.where(abs(k0[1]) > 80, p[..., 2]-k0[2], p[..., 1]-k0[1])); g = lambda p: F.base(p)-ss(0, 1, dp(p))*(h+.6*np.sin(a_(p)*22)+c.get('hairopt', {}).get('puff', 2.)*ss(40, 90, p[..., 1])*ss(-40, 30, p[..., 2]))+.9; fl = lambda p: combed(p, k0); out = []
    for frac, lift, w, sh in ((.4, .2, 3.4, .85), (.6, 1.2, 2.4, 1.05)):
        m = int(n*frac); r = pick(roots(F, m*3, sc, rng), m, rng); p0 = r-grad(g, r, 1.)*g(r)[:, None]*.8; L = length(k0-r)*np.where(r[:, 2] > 0, 1.24, 1.12)+4; s = comb(g, p0, fl, L, lift+rng.uniform(-.2, .5, len(r)), rng, 8, .5, 60., rng.uniform(0, 6, len(r)), w=w, shade=sh, tip=.7, root=.4, start=.2); out.append(s)
    return out+[wisps(F, rng, sc, 260, fl, (8, 18))], [shell(g, HEADBOX, fl, lambda p: ss(.03, .42, dp(p)), .72, 1700)]
def wrap(path, R, rng, n, w, turns=(.0, .5), flat=1., shade=1., K=None):                 # strips that follow a thick tube, for braids, buns and locks
    path = np.asarray(path, float); m = len(path); T = nrm(np.gradient(path, axis=0)); u = nrm(np.cross(T, V(.31, .2, .93))); v = np.cross(T, u); s = np.linspace(0, 1, m); a = (np.arange(n)/n*6.283+rng.uniform(-.2, .2, n))[:, None]+rng.uniform(*turns, n)[:, None]*6.283*s; o = u*np.cos(a)[..., None]+v*np.sin(a)[..., None]*flat; return dict(p=path+o*np.asarray(R).reshape(-1, 1), w=np.full((n, m), w)*rng.uniform(.8, 1.2, (n, 1)), up=o, seed=rng.random(n), shade=np.full(n, shade)*rng.uniform(.8, 1.18, n))
def loose(F, rng, pts, n=9, w=.75, spread=4.5):                # a few strands left out at the temples
    q = CS(np.linspace(0, 1, len(pts)), np.array(pts, float))(np.linspace(0, 1, 9)); out = []
    for s in (1, -1): P = q[None]*V(s, 1, 1)+rng.normal(0, 1, (n, 1, 3))*V(1, .3, 1.4)*spread*np.linspace(.3, 1, 9)[None, :, None]+rng.normal(0, 1.2, (n, 1, 3))*np.sin(np.linspace(0, 5, 9))[None, :, None]; e = F.base(P)[..., None]; P = P+grad(F.base, P.reshape(-1, 3), 1.).reshape(P.shape)*np.maximum(1.2-e, 0); out.append(strips(P, np.broadcast_to(nrm(q-V(0, 0, -10))*V(s, 1, 1), P.shape).copy(), w, rng, 1.05, .2, .4, .25))
    return out
def braid(F, c, rng, sc):
    kn = V(16, -44, -98); out, sol = back(F, c, rng, sc, kn); path = np.array([(16, -42, -97), (30, -70, -98), (62, -118, -88), (96, -158, -52), (112, -192, 8), (112, -236, 58), (108, -290, 82), (104, -345, 92), (102, -392, 96)], float); q = CS(np.linspace(0, 1, len(path)), path); M = 46; t = np.linspace(0, 1, M); C = q(t); T = nrm(q(t, 1)); sd = nrm(np.cross(T, nrm(C*V(1, 0, 1)+V(0, 0, 30)))); up = np.cross(sd, T); R = (13.5*(1-.42*t)*np.minimum(1, .55+t*8)); per = 9.5; solids = []
    for j in range(3): a = t*per*np.pi*2/1.5*.75+j*2.0944; X = np.sin(a); Z = np.sin(2*a); pth = C+sd*(X*R*.86)[:, None]+up*(Z*R*.42)[:, None]; solids.append((pth, R*.62, .9)); out.append(wrap(pth, R*.66, rng, 9, 3.6, (-.4, .4), shade=1.))
    end = C[-1]; tail = np.stack([end+(V(0, -1, .05)*k*7+0) for k in range(6)]); r = rng.normal(0, 3.4, (26, 1, 3))*np.linspace(.6, 1.6, 6)[None, :, None]*V(1, .2, 1); P = tail[None]+r; out.append(dict(p=P, w=np.full((26, 6), 2.6), up=nrm(r+1e-3), seed=rng.random(26), shade=np.ones(26))); band = ('band', tube(np.stack([end+V(0, 3, 0), end+V(0, -4, 0)]), 6.8, 10))
    return out+loose(F, rng, [(56, 46, 46), (66, 30, 40), (70, 4, 34), (69, -24, 32), (66, -48, 36)]), [('tube', s) for s in solids]+[band]+sol
def bun(F, c, rng, sc):
    kn = V(0, 100, -56); out, sol = back(F, c, rng, sc, kn, 5.); ctr = V(0, 121, -64); ax = nrm(V(0, 1, -.35)); u = nrm(np.cross(ax, FWD)); v = np.cross(ax, u); solids = []
    for j, (r0, h, rr) in enumerate(((25, -6, 12.5), (21, 6, 12.), (12, 15, 11.5), (5, 18, 9.))):
        a = np.linspace(0, 6.6, 30)+j*1.9; pth = ctr+u*(np.cos(a)*r0)[:, None]+v*(np.sin(a)*r0)[:, None]+ax*(h+3*np.sin(a*1.5+j))[:, None]; solids.append(('tube', (pth, np.full(30, rr), .85))); out.append(wrap(pth, rr*1.06, rng, 16, 4.6, (.25, .6), shade=1.05))
    return out, solids+sol

# ---------------------------------------------------------------- curls, coils and locs
def curls(F, c, rng, sc):
    """Loose ringlets: strands go down together and turn together."""
    o = dict(part=-14., end=-92., R=(5.5, 9.5), wl=(44, 66), puff=20., n=118, per=6); o.update(c.get('hairopt', {})); dp = deep(c, -2, 24); W = F.c['width']; g = lambda p: F.base(p)-ss(0, 1, dp(p))*(o['puff']*.62+3*np.sin(p[..., 0]*.17+np.sin(p[..., 2]*.11)*2)*np.sin(p[..., 1]*.13+p[..., 2]*.09))+1.; out = []; side = lambda x: np.where(x > o['part'], 1., -1.)
    fl = lambda p: st(.7*np.sin(p[..., 1]*.25+p[..., 2]*.2)+side(p[..., 0])*ss(40, 100, p[..., 1]), -np.ones(p.shape[:-1]), .6*np.cos(p[..., 1]*.22+p[..., 0]*.2))
    for m, lift, w, sh in ((o['n'], .45, 3.4, .78), (o['n'], .85, 3., 1.), (int(o['n']*.75), 1.15, 2.4, 1.12)):
        r = pick(roots(F, m*4, sc, rng), m, rng); m = len(r); n = grad(F.base, r, 1.); s = side(r[:, 0]+rng.normal(0, 7, m)); fr = ss(25, 60, r[:, 2]); K = 17; L = np.clip((r[:, 1]-o['end'])*.98+22, 60, 210)*rng.uniform(.80, 1.06, m); L = np.where(fr > .55, L*rng.uniform(.62, .9, m), L); d = nrm(n+st(s*.6, .35, -.35*fr)); q = r.copy(); G = [q]
        for i in range(1, K):
            t = i/(K-1); out_ = nrm(q*V(1, 0, 1)+V(0, 0, 14)); a = st(s*1.1*max(0, .55-t*1.4), -1., 0*s)+out_*(.42 if t < .6 else -.18); d = nrm(d*.64+.36*nrm(a)); q = q+d*(L/(K-1))[:, None]; e = F.base(q); need = o['puff']*lift*(.35+.65*min(1, t*2.5)); q = q+grad(F.base, q, 1.)*np.maximum(need-e, 0)[:, None]; x0 = 70*W*ss(58, 18, q[:, 1])*(q[:, 2] > 8); q[:, 0] += np.where(q[:, 0] > 0, 1, -1)*np.maximum(x0-np.abs(q[:, 0]), 0)*.8; G.append(q)
        G = np.stack(G, 1); T = nrm(np.gradient(G, axis=1)); N2 = nrm(grad(F.base, G.reshape(-1, 3), 1.).reshape(G.shape)); N1 = nrm(np.cross(T, N2)); N2 = np.cross(N1, T); t = np.linspace(0, 1, K); per = o['per']; j = np.repeat(np.arange(m), per); a0 = rng.random(m)*6.28; turn = np.where(rng.random(m) < .5, 1, -1); wl = rng.uniform(*o['wl'], m); R = rng.uniform(*o['R'], m); a = a0[j][:, None]+rng.normal(0, .30, (len(j), 1))+t*(L/wl*6.283*turn)[j][:, None]; rr = (R[j]*rng.uniform(.75, 1.15, len(j)))[:, None]*np.minimum(t*2.6, 1)*(1-.25*t); off = N1[j]*(np.cos(a)*rr)[..., None]+N2[j]*(np.sin(a)*rr*.8)[..., None]
        Q = G[j]+off+rng.normal(0, 1.6, (len(j), 1, 3)); e = F.base(Q)[..., None]; Q = Q+grad(F.base, Q.reshape(-1, 3), 1.).reshape(Q.shape)*np.maximum(1.5-e, 0); out.append(strips(Q, nrm(off+N2[j]*2.5), w, rng, sh, .15, .4, .35))
    return out+[wisps(F, rng, sc, 220, None, (10, 24), .6)], [shell(g, HEADBOX, fl, lambda p: ss(.03, .45, dp(p)), .42, 2200, 3.)]
def coils(F, c, rng, sc):
    """A round crown of small coils."""
    o = dict(puff=33., n=1000, r=3.3); o.update(c.get('hairopt', {})); dp = deep(c, -2, 30); from skin import noise
    hh = lambda p: ss(0, 1, dp(p))**.75*(o['puff']*(.30+.70*ss(-58, 74, p[..., 1]))+4.2*noise(p, 15.)+3.0*noise(p, 7., 2)); g = lambda p: F.base(p)-hh(p)+1.; fl = lambda p: st(np.sin(p[..., 1]*.9+p[..., 2]*.7), np.sin(p[..., 2]*.8+p[..., 0]*.9), np.sin(p[..., 0]*.7+p[..., 1]*.8)); r = pick(roots(F, o['n']*3, sc, rng), o['n'], rng); n = grad(g, r, 1.5)
    for _ in range(4): r = r-grad(g, r, 1.5)*g(r)[:, None]*.9
    n = grad(g, r, 2.); u = nrm(np.cross(n, rng.normal(size=n.shape))); v = np.cross(n, u); K = 6; t = np.linspace(0, 1, K); a = rng.random((len(r), 1))*6.28+t*rng.uniform(5., 7.5, (len(r), 1)); q = o['r']*rng.uniform(.7, 1.25, (len(r), 1)); depth = rng.uniform(-1.4, 1.8, len(r))
    P = r[:, None]+(u[:, None]*np.cos(a)[..., None]+v[:, None]*np.sin(a)[..., None])*q[..., None]+n[:, None]*((t-.35)*rng.uniform(2.5, 6, (len(r), 1))+depth[:, None])[..., None]; sh = np.interp(depth, [-1.4, 1.8], [.85, 1.25]); calm = lambda p: st(np.sin(p[..., 1]*.42+p[..., 2]*.33), np.sin(p[..., 2]*.38+p[..., 0]*.41), np.sin(p[..., 0]*.33+p[..., 1]*.37))+A(.15, -.35, .1); return [strips(P, np.repeat(n[:, None], K, 1), 1.15, rng, sh, .5, .7, .4), wisps(F, rng, sc, 380, None, (4, 9), .55)], [shell(g, ((-125, -90, -160), (125, 175, 125)), calm, lambda p: ss(.02, .32, dp(p)), .5, 2600, 3.2)]
def locs(F, c, rng, sc):
    """Shoulder-length locs, brought back from the face."""
    out, solids = [], []; under = lambda p: 6.5*gs((p[..., 1]-52+.26*(p[..., 2]-40))/15., 1) if c.get('band') else 0.; r = roots(F, 230, sc, rng, .2); n = grad(F.base, r, 1.); keep = (n[:, 1] > -.55) & ~((under(r) > 2.6) & (r[:, 2] > -5)) if c.get('band') else n[:, 1] > -.55; r, n = r[keep], n[keep]; fr = ss(10, 55, r[:, 2]); s = np.where(r[:, 0]+rng.normal(0, 9, len(r)) > 0, 1., -1.); L = np.clip((r[:, 1]+94)*.98+18, 84, 216)*rng.uniform(.88, 1.06, len(r)); K = 12; d = nrm(n*.5+st(0*s, .12+0*s, -.9*fr)); q = r+n*.5; G = [q]; W = F.c['width']
    for i in range(1, K):
        t = i/(K-1); bk = max(0, 1-t*2.3); a = st(s*(.34*bk-.05*(1-bk)), .06*bk-1.35*(1-bk)-.10, -1.35*fr*bk-.30*(1-fr)*bk); d = nrm(d*.55+.45*nrm(a)); q = q+d*(L/(K-1))[:, None]; e = F.base(q); q = q+grad(F.base, q, 1.)*(np.maximum(5.+4*min(1, t*2)*rng.uniform(.5, 1.5, len(r))+under(q)-e, 0)-.45*np.maximum(e-19-under(q), 0)*(q[:, 1] > -60))[:, None]; zf = np.interp(q[:, 1], [-80, 20, 60], [16, 26, 60]); q[:, 2] -= np.maximum(q[:, 2]-zf, 0)*.55*(q[:, 1] < 58); q[:, 0] += np.sign(q[:, 0])*np.maximum(78*W*ss(40, 10, q[:, 1])-np.abs(q[:, 0]), 0)*.7*(q[:, 2] > -30); G.append(q)
    G = np.stack(G, 1)
    for i, q in enumerate(G): u = np.linspace(0, 1, K); solids.append(('tube', (q, 4.7*(1-.22*u)*(1+.09*np.sin(u*23+i))*np.where(u > .97, .25, 1), rng.uniform(.78, 1.2))))
    fl = lambda p: st(.0*p[..., 0], .15, -1.); dp = deep(c, -1, 20); return [clipped(F, sc, rng, 900, fl, (5, 10), 1.2)], solids+[shell(lambda p: F.base(p)-(3.2*ss(0, 1, dp(p))-.9), HEADBOX, fl, lambda p: ss(.03, .42, dp(p)), .55, 1100)]
def offface(s, F, low=48., wide=56.):
    """Leaves out strands that would lie across the bare forehead."""
    if 'fringe' in s: return s
    P = s['p']; y = P[..., 1]; hl = np.interp(np.degrees(np.arctan2(np.abs(P[..., 0]), P[..., 2]+20)), *np.array(WOMAN if F.c['fem'] > .5 else MAN, float).T)
    bad = ((np.abs(P[..., 0]) < wide) & (P[..., 2] > 30) & (y < hl-6) & (y < low+12) & (F.base(P) < 7)).any(1); k = ~bad; return {a: (b[k] if isinstance(b, np.ndarray) and len(b) == len(k) else b) for a, b in s.items()}
STYLES = dict(parted=parted, cropped=cropped, curls=curls, coils=coils, braid=braid, bun=bun, locs=locs, beanie=beanie)

# ---------------------------------------------------------------- lashes and beard (brows are drawn in skin.py)
def lashes(F, rng, up=True, n=46, L=6.4):
    w0, w1 = F.corners(); t = np.linspace(.07, .985, n) if up else np.linspace(.34, .96, n); x = w0+t*(w1-w0); y = F.lidline(x, 1 if up else 0); R = np.sqrt(np.maximum(14.1**2-(x/1.17)**2-y**2, 20)); p = F.E+np.stack([x, y+(.15 if up else -.2), R-.35], -1); s = 1 if up else -1; f = (.50+.35*np.sin(np.pi*t**1.5)+.22*ss(.55, .95, t)); d = nrm(np.stack([(x/14)*.62, s*(.02 if up else .5)+0*x, 1.0+0*x], -1)); cl = np.sin(np.arange(n)*2.1)*.10; d = nrm(d+st(cl, 0*cl, 0*cl)); L = L*f*rng.uniform(.82, 1.08, n); k = 5; P = [p]
    for i in range(1, k): P.append(P[-1]+d*(L/(k-1))[:, None]); d = nrm(d+V(0, s*(.30 if up else .12), -.03))
    P = np.stack(P, 1); return dict(p=P, w=np.outer(np.ones(n), [.34, .30, .22, .13, .04])*(1. if up else .62), up=np.broadcast_to(V(0, 1, .2), P.shape).copy()+np.stack([x/14, 0*x, 0*x], -1)[:, None], seed=rng.random(n), shade=np.ones(n)), x
def lashline(F, thick=.75):
    """The dark line where the upper lashes grow, as a narrow ribbon along the edge of the lid: what is left of lashes at some distance."""
    w0, w1 = F.corners(); K = 15; t = np.linspace(1.03, .10, K); x = w0+t*(w1-w0); y = F.lidline(np.minimum(x, w1-.2), 1); y[0] += .7; R = np.sqrt(np.maximum(14.1**2-(np.minimum(x, w1)/1.17)**2-y**2, 20)); q = F.E+np.stack([x, y+.30, R+.25], -1); g = nrm(np.stack([x/16, .55+0*x, .8+0*x], -1)); w = thick*np.interp(t, [.1, .5, .85, 1.03], [.35, .75, 1., .35]); P = np.stack([q, q+V(0, .1, .35)]); return dict(p=P, w=np.stack([w, w*.8]), up=np.stack([g, g]), seed=np.array([.21, .63]), shade=np.ones(2)), x
def beard(F, rng, n=1900, L=(5, 10), full=1.):
    from skin import beardmask
    p = np.stack([rng.uniform(-70, 70, n*5), rng.uniform(-128, -30, n*5), rng.uniform(-14, 98, n*5)], -1)
    for _ in range(14): p = p-grad(F.field, p, .8)*(F.field(p)*.8)[:, None]
    g = grad(F.field, p, .8); k = (beardmask(F, p)**1.3 > rng.random(len(p))) & (g[:, 1] > -.95) & (np.abs(F.field(p)) < .5); p, g = p[k][:n], g[k][:n]; x, y = np.abs(p[:, 0]), p[:, 1]; my = F.MY; mo = y > my+2
    d = np.stack([np.sign(p[:, 0])*np.where(mo, .75, .10), np.where(mo, -.55, -1.), .10+0*x], -1)+rng.normal(0, .16, p.shape); d = nrm(d-g*(d*g).sum(-1, keepdims=True)+g*.24); L_ = rng.uniform(*L, len(p))*np.where(mo, .58, 1)*np.interp(y, [my-4, my+34], [1, .45]); P = [p-g*.4]; K = 2
    for i in range(1, K): q = P[-1]+d*(L_/(K-1))[:, None]; gg = grad(F.field, q, .8); q = q+gg*np.maximum(.8*i-F.field(q), 0)[:, None]; P.append(q); d = nrm(d+V(0, -.22, .02)+rng.normal(0, .10, d.shape))
    P = np.stack(P, 1); return dict(p=P, w=np.outer(rng.uniform(.34, .58, len(p)), [1., .45]), up=np.repeat(g[:, None], K, 1)+rng.normal(0, .25, (len(p), 1, 3)), seed=rng.random(len(p)), shade=rng.uniform(.75, 1.15, len(p)))
