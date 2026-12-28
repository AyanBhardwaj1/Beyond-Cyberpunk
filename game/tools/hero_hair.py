"""Reid's hair: short sides, a longer top swept up and back with a loose lock. Curves for the beauty pictures, tapered locks for the game.
Everything is in head space (eye line y = 0, x = his left, z forward, metres)."""
import numpy as np
from hero_form import V, base, HEADF, UPL, LOL, EYE, ER, length, normals, spline, ndimage
S_ = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def unit(v): return v/np.maximum(length(v)[..., None], 1e-9)
def nrm(p, e=.002): return normals(base, p, e)
# hairline: height against the angle round the skull, 0 front, 180 nape
HL = np.array([(0, 66), (7, 67), (15, 70.5), (22, 71), (29, 66), (36, 56.5), (43, 46), (50, 37), (57, 30), (62, 20), (65, 2), (68, -15), (74, -17), (77, -6), (80, 16), (86, 25), (96, 25), (106, 18), (114, 2), (122, -22), (134, -46), (150, -58), (180, -62)], float)
def edge(p):                                                   # metres inside the hairline, positive under hair
    a = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2]+.020)); y = np.interp(a, HL[:, 0], HL[:, 1])*1e-3; sl = np.interp(a, HL[:-1, 0]+.1, np.diff(HL[:, 1])/np.diff(HL[:, 0]))*1e-3/.0016; return (p[:, 1]-y)/np.sqrt(1+np.minimum(sl*sl, 12))
def scatter(n, rng, lo=.0):                                    # even scatter over the scalp
    d = unit(rng.normal(size=(int(n*2.6), 3))); r = np.full(len(d), .16); c = V(0, .006, -.012)
    for _ in range(12): r -= base(c+d*r[:, None])
    p = c+d*r[:, None]; p = p[edge(p) > lo]; return p[:n]
PART = -.0310                                                  # parting on his right
def topness(p): return S_(p[:, 1], .064+.012*S_(-p[:, 2], -.02, .06), .080+.010*S_(-p[:, 2], -.02, .06))*S_(p[:, 2], -.100, -.070)
def height(p):                                                 # how far the hair stands off the skull
    x, z = np.abs(p[:, 0]), p[:, 2]; return (.0085+.0195*S_(z, .000, .066)+.0045*S_(z, -.06, .02))*(1-.55*S_(x, .026, .056))
def flow(p):
    fr = S_(p[:, 2], .0, .07); s = np.where(p[:, 0] > PART, 1, -1); x = p[:, 0]; return unit(np.stack([.10+.30*fr*s+.10*s+4.0*x*(1-fr), -.10*np.ones(len(p)), -np.ones(len(p))], 1))
def ride(p, L, k, H, turn=0, wave=0, phase=0, lift=1):         # walk along the skull with the flow, at a height that rises then settles
    P = np.empty((len(p), k, 3)); q = p.copy(); f0 = flow(p); u = np.linspace(0, 1, k); L, H = np.broadcast_to(L, len(p)), np.broadcast_to(H, len(p)); turn = np.broadcast_to(turn, len(p))
    for i, s in enumerate(u):
        n = nrm(q); f = unit(.35*f0+.65*flow(q)); b = np.cross(n, f); a = turn*(1-.4*s)+wave*np.cos(phase+s*5.5); f = f*np.cos(a)[:, None]+b*np.sin(a)[:, None]; f = unit(f-n*(f*n).sum(1)[:, None])
        rise = 1-(1-np.minimum(s/.46, 1))**2.0; P[:, i] = q+n*(H*rise*(1-.30*s**3)+.0006)[:, None]; pace = .30+1.35*S_(np.full(1, s), .05, .55); q = q+f*(L/(k-1)*pace)[:, None]; q = q-nrm(q)*base(q)[:, None]
    return P
LOOSE = [(np.array([(.0100, .0690, .0690), (.0115, .0890, .0850), (.0190, .0860, .1010), (.0265, .0660, .1035), (.0275, .0480, .0975), (.0225, .0375, .0925)]), .0062), (np.array([(.0030, .0700, .0700), (.0040, .0890, .0850), (.0090, .0850, .0985), (.0140, .0690, .1010), (.0135, .0560, .0970)]), .0040), (np.array([(.0190, .0700, .0655), (.0230, .0860, .0800), (.0330, .0800, .0920), (.0400, .0620, .0905), (.0400, .0500, .0850)]), .0036)]
def locks(rng, n=300, k=14):                                   # centre lines of the top: positions, half-widths
    p = scatter(int(n*2.4), rng, .0015); p = p[topness(p) > .10]; keep = []
    for i in range(len(p)):                                    # thin out the crowded ones
        if all(((p[i]-p[j])**2).sum() > .0052**2 for j in keep): keep.append(i)
    p = p[keep[:n]]; fr = S_(p[:, 2], -.03, .065); t = topness(p); L = (.030+.052*fr+.012*rng.random(len(p)))*(.45+.55*t); H = height(p)*(.62+.42*rng.random(len(p)))*(.35+.65*t)
    return p, ride(p, L, k, H, rng.normal(size=len(p))*.13, .10+.10*rng.random(len(p)), rng.uniform(0, 6.3, len(p)))
def resample(C, k): t = np.linspace(0, len(C)-1, k); i = np.minimum(t.astype(int), len(C)-2); f = (t-i)[:, None]; return C[i]*(1-f)+C[i+1]*f
def strands(rng, ntop=26000, nside=15000, k=14):               # list of (n, points, 3)
    lp, G = locks(rng, 300, k); p = scatter(int((ntop+nside)*1.25), rng, .0); t = topness(p); top = rng.random(len(p)) < t*1.6; a, b = p[top][:ntop], p[~top][:nside]; out = []
    from scipy.spatial import cKDTree
    own = cKDTree(lp).query(a+rng.normal(size=a.shape)*.0012)[1]; off = a-lp[own]; s = np.linspace(0, 1, k); ln = .80+.28*rng.random(len(a)); q = np.empty((len(a), k, 3)); idx = np.minimum(s[None]*ln[:, None], 1)*(k-1); i0 = np.minimum(idx.astype(int), k-2); fr = (idx-i0)[..., None]; g = G[own]; r = np.arange(len(a))[:, None]; q = g[r, i0]*(1-fr)+g[r, i0+1]*fr
    sw = (1-.80*s**.8)[None, :, None]; jit = unit(rng.normal(size=a.shape))*rng.random(len(a))[:, None]**.5; q = q+off[:, None]*sw+jit[:, None]*(.0024*np.sin(np.pi*np.clip(s*.9+.03, 0, 1))[None, :, None]+.0006*s[None, :, None]); fly = rng.random(len(a)) < .035; q[fly] += (rng.normal(size=(fly.sum(), 1, 3))*.006+V(0, .003, 0))*(s**1.6)[None, :, None]; q[:, 0] = a-nrm(a)*.0008; out.append(q)
    for C, w in LOOSE:                                         # the locks that will not stay put
        c = resample(spline(C, 8, False), k); m = int(260*(w/.005)); d = unit(rng.normal(size=(m, 3)))*(rng.random(m)**.5)[:, None]*w; wd = (1-.86*s**1.15)[None, :, None]; le = .82+.2*rng.random(m); tt = np.minimum(s[None]*le[:, None], 1)*(k-1); i0 = np.minimum(tt.astype(int), k-2); fr = (tt-i0)[..., None]; out.append(c[i0]*(1-fr)+c[i0+1]*fr+d[:, None]*wd*V(1.15, .5, .7)+rng.normal(size=(m, 1, 3))*.0005*s[None, :, None])
    n = nrm(b); e = edge(b); up = S_(b[:, 1], -.02, .062); ln = (.0045+.0100*up)*S_(e, -.002, .012)*(.8+.4*rng.random(len(b)))+.0022; ks = 6; back = S_(-b[:, 2], .02, .09); d = np.stack([0*e, -.75-.35*back, -.75+.55*back], 1); front = S_(b[:, 2], .0, .05); d = d*(1-.0*front[:, None])+rng.normal(size=b.shape)*.10; d = unit(d-n*(d*n).sum(1)[:, None]); q = np.empty((len(b), ks, 3)); c = b-n*.0006
    for i in range(ks): q[:, i] = c; m = nrm(c); s_ = i/(ks-1); dr = unit(d*(.75+.5*s_)+m*(.62*(1-s_)+.06)); c = c+dr*(ln/(ks-1))[:, None]
    thin = rng.random(len(b)) < .35+.65*S_(e, 0, .008); out.append(q[thin]); return out
# ---- brows, lashes, stubble
def front(x, y):                                               # drop points at (x, y) onto the face from the front
    z = np.full(len(x), .125); s = np.abs(x)
    for _ in range(50): z = z-np.maximum(HEADF(np.stack([s, y, z], 1)), 1e-6)*.85
    return np.stack([x, y, z], 1)
BROW = np.array([(.0125, .0142, .0056), (.0190, .0160, .0060), (.0280, .0185, .0054), (.0380, .0200, .0042), (.0460, .0183, .0028), (.0535, .0145, .0010)])     # x, centre height, half thickness
def brows(rng, n=1700):
    t = rng.random(n)**.92; x = .0125+t*.041; c, h = np.interp(x, BROW[:, 0], BROW[:, 1]), np.interp(x, BROW[:, 0], BROW[:, 2]); v = np.clip(rng.normal(size=n)*.45, -1, 1); y = c+v*h; s = np.where(rng.random(n) < .5, 1, -1); p = front(x*s, y); m = normals(HEADF, p, .0015)
    lean = S_(x, .012, .024); d = np.stack([s*(.25+.95*lean), (1-lean)*.95+lean*(.18-.50*v-.55*S_(t, .55, 1)), 0*x], 1)+rng.normal(size=(n, 3))*.10; d = unit(d-m*(d*m).sum(1)[:, None]); ln = (.0052+.0030*rng.random(n))*(1-.35*t); u = np.linspace(0, 1, 6); return np.stack([p-m*.0004+d*(ln*q)[:, None]+m*(.0016*q*(1-q)*2+.0004*q)[:, None] for q in u], 1)
def lashes(rng, up=True, n=300):
    x = rng.uniform(-.0128, .0148, n); s = np.where(rng.random(n) < .5, 1, -1); y = (UPL if up else LOL)(x)+(.0002 if up else -.0002); r = ER+.0014; z = np.sqrt(np.maximum(r*r-(x/1.16)**2-y**2, 2.2e-5)); p = np.stack([(EYE[0]+x)*s, EYE[1]+y, EYE[2]+z], 1); d = unit(np.stack([s*x*34, np.full(n, .18 if up else -.55), np.full(n, .95)], 1)+rng.normal(size=(n, 3))*.10); ln = (.0062+.0014*rng.random(n))*(1 if up else .48)*(.7+.3*S_(x, -.012, .004)); u = np.linspace(0, 1, 6); return np.stack([p+d*(ln*q)[:, None]+V(0, .0036 if up else -.0002, 0)*q*q for q in u], 1)
def beard(rng, n=14000):
    d = unit(rng.normal(size=(n*5, 3))*V(1, 1, 1)+V(0, -.9, .9)); r = np.full(len(d), .15); c = V(0, -.03, .01)
    for _ in range(16): r -= HEADF((c+d*r[:, None])*1.)*.8
    p = c+d*r[:, None]; w = stubble(p); m = rng.random(len(p)) < w; p = p[m][:n]; e = normals(HEADF, p, .001); g = unit(e*.75+V(0, -.75, .1)+rng.normal(size=p.shape)*.22); return np.stack([p-e*.0002, p+g*.0005, p+g*.0010], 1)
def stubble(p):                                                # 0..1: where a day of beard shows
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; jaw = S_(-y-.62*np.maximum(.052-x, -.02)*0, .040+.0*x, .066)*S_(-y, .034+.30*np.maximum(.050-x, 0)*1.0, .052+.30*np.maximum(.050-x, 0)); lipz = S_(np.maximum(np.abs(y+.069)/.0125, x/.0285), .92, 1.12); tash = S_(-y, .046, .050)*S_(-x, -.029, -.022)*(y > -.066); side = S_(x, .054, .062)*S_(z, -.004, .004)*S_(-y, -.004, .02)*S_(-z, -.040, -.026)
    return np.clip(np.maximum(np.maximum(jaw, tash), side), 0, 1)*lipz*S_(z, -.012, .002)*(1-.0*x)
