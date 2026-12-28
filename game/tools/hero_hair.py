"""Reid's hair: short sides, a longer top swept up and back with a loose lock. Curves for the beauty pictures, tapered locks for the game.
Everything is in head space (eye line y = 0, x = his left, z forward, metres)."""
import numpy as np
from hero_form import V, HEADF, UPL, LOL, EYE, ER, HO, length, normals, spline, smin, base as _skull, _NK
base = lambda p: smin(_skull(p), _NK(p+HO), .018)              # what the hair grows on: skull and nape, no ears
S_ = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def unit(v): return v/np.maximum(length(v)[..., None], 1e-9)
def nrm(p, e=.002): return normals(base, p, e)
# hairline: height against the angle round the skull, 0 front, 180 nape
HL = np.array([(0, 66), (7, 67), (15, 70.5), (22, 71), (29, 66), (36, 56.5), (43, 46), (50, 37), (55.5, 29), (59, 18), (61.5, 2), (64, -14), (70.5, -16), (73.5, -5), (77, 16), (83, 25), (96, 25), (106, 18), (114, 2), (122, -22), (134, -46), (150, -58), (180, -62)], float)
def edge(p):                                                   # metres inside the hairline, positive under hair
    a = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2]+.020)); y = np.interp(a, HL[:, 0], HL[:, 1])*1e-3; sl = np.interp(a, HL[:-1, 0]+.1, np.diff(HL[:, 1])/np.diff(HL[:, 0]))*1e-3/.0016; return (p[:, 1]-y)/np.sqrt(1+np.minimum(sl*sl, 12))
def scatter(n, rng, lo=.0):                                    # even scatter over the scalp
    d = unit(rng.normal(size=(int(n*2.6), 3))); r = np.full(len(d), .16); c = V(0, .006, -.012)
    for _ in range(12): r -= base(c+d*r[:, None])
    p = c+d*r[:, None]; p = p[edge(p) > lo]; return p[:n]
PART = -.0310                                                  # parting on his right
def topness(p): return S_(p[:, 1], .064+.012*S_(-p[:, 2], -.02, .06), .080+.010*S_(-p[:, 2], -.02, .06))*S_(p[:, 2], -.100, -.070)
def height(p):                                                 # how far the hair stands off the skull
    x, z = np.abs(p[:, 0]), p[:, 2]; return (.0085+.0235*S_(z, -.005, .060)+.0055*S_(z, -.07, .01))*(1-.60*S_(x-.006*np.sign(p[:, 0]), .026, .056))
def flow(p):
    fr = S_(p[:, 2], .0, .07); s = np.clip((p[:, 0]-PART)/.010, -.35, 1); x = p[:, 0]; return unit(np.stack([.10+.22*fr*s+.04*s+3.0*x*(1-fr), -.10*np.ones(len(p)), -np.ones(len(p))], 1))
def ride(p, L, k, H, turn=0, wave=0, phase=0, lift=1):         # walk along the skull with the flow, at a height that rises then settles
    P = np.empty((len(p), k, 3)); q = p.copy(); f0 = flow(p); u = np.linspace(0, 1, k); L, H = np.broadcast_to(L, len(p)), np.broadcast_to(H, len(p)); turn = np.broadcast_to(turn, len(p))
    for i, s in enumerate(u):
        n = nrm(q); f = unit(.35*f0+.65*flow(q)); b = np.cross(n, f); a = turn*(1-.4*s)+wave*np.cos(phase+s*5.5); f = f*np.cos(a)[:, None]+b*np.sin(a)[:, None]; f = unit(f-n*(f*n).sum(1)[:, None])
        rise = 1-(1-np.minimum(s/.46, 1))**2.0; P[:, i] = q+n*(H*rise*(1-.30*s**3)+.0006)[:, None]; pace = .30+1.35*S_(np.full(1, s), .05, .55); q = q+f*(L/(k-1)*pace)[:, None]; q = q-nrm(q)*base(q)[:, None]
    return P
LOOSE = [(np.array([(.0060, .0690, .0690), (.0060, .0900, .0830), (.0130, .0905, .0995), (.0225, .0740, .1060), (.0275, .0560, .1015), (.0245, .0420, .0950), (.0185, .0360, .0935)]), .0050), (np.array([(.0090, .0690, .0690), (.0110, .0885, .0830), (.0200, .0860, .0980), (.0300, .0700, .1010), (.0340, .0560, .0955), (.0315, .0465, .0905)]), .0027)]
def locks(rng, n=300, k=14):                                   # centre lines of the top: positions, half-widths
    p = scatter(int(n*2.4), rng, .0015); p = p[topness(p) > .10]; keep = []
    for i in range(len(p)):                                    # thin out the crowded ones
        if all(((p[i]-p[j])**2).sum() > .0052**2 for j in keep): keep.append(i)
    p = p[keep[:n]]; fr = S_(p[:, 2], -.03, .065); t = topness(p); L = (.030+.052*fr+.012*rng.random(len(p)))*(.45+.55*t); H = height(p)*(.62+.42*rng.random(len(p)))*(.35+.65*t)
    return p, ride(p, L, k, H, rng.normal(size=len(p))*.12, .04+.09*rng.random(len(p)), rng.uniform(0, 6.3, len(p)))
def resample(C, k): t = np.linspace(0, len(C)-1, k); i = np.minimum(t.astype(int), len(C)-2); f = (t-i)[:, None]; return C[i]*(1-f)+C[i+1]*f
def strands(rng, ntop=26000, nside=15000, k=14):               # list of (n, points, 3)
    lp, G = locks(rng, 300, k); p = scatter(int((ntop+nside)*1.25), rng, .0); t = topness(p); top = rng.random(len(p)) < t*1.6; a, b = p[top][:ntop], p[~top][:nside]; out = []
    from scipy.spatial import cKDTree
    own = cKDTree(lp).query(a+rng.normal(size=a.shape)*.0012)[1]; off = a-lp[own]; s = np.linspace(0, 1, k); ln = .80+.28*rng.random(len(a)); q = np.empty((len(a), k, 3)); idx = np.minimum(s[None]*ln[:, None], 1)*(k-1); i0 = np.minimum(idx.astype(int), k-2); fr = (idx-i0)[..., None]; g = G[own]; r = np.arange(len(a))[:, None]; q = g[r, i0]*(1-fr)+g[r, i0+1]*fr
    sw = (1-.80*s**.8)[None, :, None]; jit = unit(rng.normal(size=a.shape))*rng.random(len(a))[:, None]**.5; q = q+off[:, None]*sw+jit[:, None]*(.0024*np.sin(np.pi*np.clip(s*.9+.03, 0, 1))[None, :, None]+.0006*s[None, :, None]); fly = rng.random(len(a)) < .05; q[fly] += (rng.normal(size=(fly.sum(), 1, 3))*.006+V(0, .003, 0))*(s**1.6)[None, :, None]; q[:, 0] = a-nrm(a)*.0008; out.append(q)
    for C, w in LOOSE:                                         # the locks that will not stay put
        c = resample(spline(C, 8, False), k); m = int(200*(w/.005)); d = unit(rng.normal(size=(m, 3)))*(rng.random(m)**.5)[:, None]*w; wd = (1-.74*s**1.1)[None, :, None]; le = .66+.36*rng.random(m)**.7; tt = np.minimum(s[None]*le[:, None], 1)*(k-1); i0 = np.minimum(tt.astype(int), k-2); fr = (tt-i0)[..., None]; out.append(c[i0]*(1-fr)+c[i0+1]*fr+d[:, None]*wd*V(1.15, .5, .7)+rng.normal(size=(m, 1, 3))*.0005*s[None, :, None])
    n = nrm(b); e = edge(b); up = S_(b[:, 1], -.02, .062); ln = (.0045+.0100*up)*S_(e, -.002, .012)*(.8+.4*rng.random(len(b)))+.0022; ks = 6; back = S_(-b[:, 2], .02, .09); d = np.stack([0*e, -.75-.35*back, -.75+.55*back], 1); front = S_(b[:, 2], .0, .05); d = d*(1-.0*front[:, None])+rng.normal(size=b.shape)*.10; d = unit(d-n*(d*n).sum(1)[:, None]); q = np.empty((len(b), ks, 3)); c = b-n*.0006
    for i in range(ks): q[:, i] = c; m = nrm(c); s_ = i/(ks-1); dr = unit(d*(.75+.5*s_)+m*(.62*(1-s_)+.06)); c = c+dr*(ln/(ks-1))[:, None]
    thin = rng.random(len(b)) < .35+.65*S_(e, 0, .008); out.append(q[thin]); return out
def fine(rng, n=2600):                                         # sparse, very fine hairs that carry the hairline into the skin
    p = scatter(n*9, rng, -.0035); e = edge(p); p = p[(e < .0045) & (rng.random(len(p)) < S_(e, -.0042, .003))][:n]; m = nrm(p); f = p[:, 2] > .035; d = np.where(f[:, None], V(.12, .75, -.75), V(0, -.62, -.62)); d = d+rng.normal(size=p.shape)*.16; d = unit(d-m*(d*m).sum(1)[:, None]); ln = .0035+.0045*rng.random(len(p)); u = np.linspace(0, 1, 5); return np.stack([p-m*.0004+d*(ln*q)[:, None]+m*(ln*(.42*q-.30*q*q))[:, None] for q in u], 1)
# ---- brows, lashes, stubble
def front(x, y):                                               # drop points at (x, y) onto the face from the front
    z = np.full(len(x), .125); s = np.abs(x)
    for _ in range(50): z = z-np.maximum(HEADF(np.stack([s, y, z], 1)), 1e-6)*.85
    return np.stack([x, y, z], 1)
BROW = np.array([(.0120, .0146, .0052), (.0190, .0160, .0061), (.0280, .0180, .0060), (.0380, .0194, .0053), (.0460, .0182, .0045), (.0550, .0150, .0021)])     # x, centre height, half thickness
def brows(rng, n=2600):
    t = rng.random(n)**.95; x = .0115+t*.0435; c, h = np.interp(x, BROW[:, 0], BROW[:, 1]), np.interp(x, BROW[:, 0], BROW[:, 2]); v = np.clip(rng.normal(size=n)*.45, -1, 1); y = c+v*h; s = np.where(rng.random(n) < .5, 1, -1); p = front(x*s, y); m = normals(HEADF, p, .0015)
    lean = S_(x, .012, .024); d = np.stack([s*(.25+.95*lean), (1-lean)*.95+lean*(.18-.50*v-.55*S_(t, .55, 1)), 0*x], 1)+rng.normal(size=(n, 3))*.10; d = unit(d-m*(d*m).sum(1)[:, None]); ln = (.0052+.0030*rng.random(n))*(1-.35*t); u = np.linspace(0, 1, 6); return np.stack([p-m*.0004+d*(ln*q)[:, None]+m*(.0032*q*(1-q)+.0004*q) for q in u], 1)
def lashes(rng, up=True, n=300):
    x = rng.uniform(-.0128, .0148, n); s = np.where(rng.random(n) < .5, 1, -1); y = (UPL if up else LOL)(x)+(.0002 if up else -.0002); r = ER+.0014; z = np.sqrt(np.maximum(r*r-(x/1.16)**2-y**2, 2.2e-5)); p = np.stack([(EYE[0]+x)*s, EYE[1]+y, EYE[2]+z], 1); d = unit(np.stack([s*x*34, np.full(n, .18 if up else -.55), np.full(n, .95)], 1)+rng.normal(size=(n, 3))*.10); ln = (.0062+.0014*rng.random(n))*(1 if up else .48)*(.7+.3*S_(x, -.012, .004)); u = np.linspace(0, 1, 6); return np.stack([p+d*(ln*q)[:, None]+V(0, .0036 if up else -.0002, 0)*q*q for q in u], 1)
def beard(rng, n=14000):
    d = unit(rng.normal(size=(n*5, 3))*V(1, 1, 1)+V(0, -.9, .9)); r = np.full(len(d), .15); c = V(0, -.03, .01)
    for _ in range(16): r -= HEADF((c+d*r[:, None])*1.)*.8
    p = c+d*r[:, None]; w = stubble(p); m = rng.random(len(p)) < w; p = p[m][:n]; e = normals(HEADF, p, .001); g = unit(e*.75+V(0, -.75, .1)+rng.normal(size=p.shape)*.22); return np.stack([p-e*.0002, p+g*.0005, p+g*.0010], 1)
def stubble(p):                                                # 0..1: where a day of beard shows, fading out up the cheek
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; top = np.interp(x, [0, .018, .030, .045, .056, .062, .068], [-.0465, -.0460, -.0480, -.0450, -.0330, -.0140, .0020]); soft = np.interp(x, [0, .020, .036], [.006, .008, .026]); lip = S_(np.maximum(np.abs(y+.069)/.0125, x/.0285), .92, 1.30)
    return S_(top-y, -.001, soft)*lip*S_(z, -.014, .004)*S_(y, -.150, -.118)*np.interp(x, [0, .006, .014], [.55, .8, 1])**(y > -.060)
# ================================================================ the game version: a bare head of about 13,000 triangles
# In hero_cast.py: PALETTE = [... 8 entries, number 5 the skin ...]+GAME_PALETTE, then in place of the helmet parts (h_shell, h_face, h_rim, helmfin, helmet lines)
#     bare_head(F, skin=5, first=8, bones=bw)          F is the rig.Figure, bw its body weights; needs about a minute, then kept in CAST_CACHE
# and end the 'suit' part at hs.COLLAR(p)-.004 instead of y = 1.672, or the suit's own neck covers his.
# The skin is cut along the edges of lips, brows and hairline, so flat palette colours still give clean outlines.
BROWN, LIPS, HAIR, SHINE, WHITE, IRIS, PUPIL = range(7)
_m = lambda name, color, rough, emit=(0, 0, 0): dict(name=name, color=list(color), rough=rough, metal=0., emit=list(emit))
GAME_SKIN = (.60, .372, .268)
GAME_PALETTE = [_m('brow', (.050, .031, .022), .62), _m('lips', (.470, .205, .170), .42), _m('hair', (.0105, .0100, .0120), .46), _m('hair sheen', (.026, .028, .036), .34), _m('eye white', (.66, .63, .61), .16), _m('iris', (.070, .190, .360), .10, (.004, .012, .024)), _m('pupil', (.004, .005, .008), .06)]
def split(v, t, g):                                            # cut triangles along g = 0; returns vertices, triangles, and which side each one is on
    d = g(v); d = np.where(np.abs(d) < 6e-5, 6e-5, d); v = list(v); new = {}; T, side = [], []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: q = d[a]/(d[a]-d[b]); new[k] = len(v); v.append(v[a]*(1-q)+v[b]*q)
        return new[k]
    for tri in t:
        s = [d[i] > 0 for i in tri]; n = sum(s)
        if n in (0, 3): T.append(tuple(tri)); side.append(n == 3); continue
        lone = [i for i in range(3) if s[i] == (n == 1)][0]; a, b, c = tri[lone], tri[(lone+1) % 3], tri[(lone+2) % 3]; p, q = mid(a, b), mid(a, c); T += [(a, p, q), (p, b, c), (p, c, q)]; side += [n == 1, n != 1, n != 1]
    return np.array(v), np.array(T), np.array(side)
def blade(C, N, w, h):                                         # a lock: a tapered strip with a raised spine along C, lying on normals N
    n = len(C); h = np.broadcast_to(h, n)*np.clip(w/max(w.max(), 1e-9)*1.25, 0, 1); D = np.gradient(C, axis=0); D = unit(D); S = unit(np.cross(N, D)); N = unit(np.cross(D, S)); v, m, t = [], [], []
    for i in range(n-1): v += [C[i]-S[i]*w[i]-N[i]*h[i]*.5, C[i]+N[i]*h[i]*.6, C[i]+S[i]*w[i]-N[i]*h[i]*.5]; m += [N[i]*.75-S[i]*.8, N[i], N[i]*.75+S[i]*.8]
    v.append(C[-1]); m.append(N[-1])
    for i in range(n-2):
        for k in (0, 1): a, b, c, d = i*3+k, i*3+k+1, i*3+k+4, i*3+k+3; t += [(a, b, c), (a, c, d)]
    e = (n-2)*3; t += [(e, e+1, e+3), (e+1, e+2, e+3)]; return np.array(v), np.array(t), unit(np.array(m))
def game_hair(seed=11):                                        # cap, long locks on top, short ones on the sides. Yields (v, t, n, material)
    from figure import mesh, decimate, orient, snap
    rng = np.random.default_rng(seed); out = []
    cap = lambda p: base(p)-(.0014+.34*(S_(edge(p.reshape(-1, 3)), .0, .030)*height(p.reshape(-1, 3))*topness(p.reshape(-1, 3))).reshape(p.shape[:-1])+.0022*S_(edge(p.reshape(-1, 3)), 0, .02).reshape(p.shape[:-1]))
    v, t = mesh(cap, (-.095, -.075, -.13), (.095, .15, .10), .0045); from figure import compact; from hero_form import EAR; clear = lambda p: EAR(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)) > .0030; k = ((edge(v) > .0016) & clear(v))[t].all(1); t, v = compact(t[k], v); v, t = decimate(v, t, 700); n = normals(cap, v, .002); out.append((v, orient(v, t, n), n, HAIR))
    lp, G = locks(rng, 330, 8); keep = []
    for i in range(len(lp)):
        if all(((lp[i]-lp[j])**2).sum() > .0076**2 for j in keep): keep.append(i)
    prof = np.interp(np.linspace(0, 1, 8), [0, .15, .55, .85, 1], [.70, 1, .80, .30, .02])
    for i in keep:
        C = G[i]; n = nrm(C); v, t, m = blade(C, n, prof*(.0062+.0022*rng.random()), .0030); m = unit(m*.7+np.repeat(n, 3, 0)[:len(m)]*.5); out.append((v, orient(v, t, m), m, SHINE if rng.random() < .22 else HAIR))
    for i in rng.permutation(len(G))[:26]:                     # fine strands riding on top of the locks
        C = G[i]+nrm(G[i])*(.0016+.0030*rng.random())*np.linspace(0, 1, 8)[:, None]+np.cross(nrm(G[i]), unit(np.gradient(G[i], axis=0)))*(rng.normal()*.0030)*np.linspace(0, 1, 8)[:, None]; n = nrm(C); v, t, m = blade(C, n, prof*.0015, .0012); m = unit(m*.5+np.repeat(n, 3, 0)[:len(m)]*.6); out.append((v, orient(v, t, m), m, SHINE))
    p = scatter(5200, rng, .002); p = p[topness(p) < .35]; keep = []
    for i in range(len(p)):
        if all(((p[i]-p[j])**2).sum() > .0092**2 for j in keep): keep.append(i)
    p = p[keep]; e = edge(p); up = S_(p[:, 1], -.02, .062); back = S_(-p[:, 2], .02, .09)
    for i in range(len(p)):
        c = p[i:i+1]; d = np.array([[0, -.75-.35*back[i], -.75+.55*back[i]]])+rng.normal(size=(1, 3))*.10; L = (.021+.013*up[i])*(.38+.62*S_(e[i], .002, .022)); C = []
        for s in range(4): m = nrm(c); C.append((c+m*(.0010+(.0026+.0030*up[i])*[.3, 1, .9, .35][s]*S_(e[i], -.002, .012)))[0]); f = unit(d-m*(d*m).sum(1)[:, None]); c = c+f*L/3; c = c-nrm(c)*base(c)[:, None]
        C = np.array(C); n = nrm(C)
        if not clear(C).all(): continue
        v, t, m = blade(C, n, np.array([.0026, .0038, .0032, .0003])*(1.05+.5*rng.random()), .0010); m = unit(m*.28+np.repeat(n, 3, 0)[:len(m)]); out.append((v, orient(v, t, m), m, HAIR))
    for C, w in LOOSE:
        for q in (0, 1): c = resample(spline(C, 8, False), 8)+np.linspace(0, 1, 8)[:, None]*(V(.0022, .0030, .0010)*q); n = unit(c-V(0, .045, .02)); v, t, m = blade(c, n, w*(.95-.35*q)*np.interp(np.linspace(0, 1, 8), [0, .3, .7, 1], [.8, 1, .50, .02]), .0024); out.append((v, orient(v, t, m), m, HAIR)); back_ = t[:, ::-1]; out.append((v-n.mean(0)*.0005, back_, -m, HAIR))
    return out
def game_skin(step=.0014, tris=4800):                          # Yields (v, t, n, material); -1 is the skin itself
    from figure import mesh, decimate, orient, snap, compact, union, cone
    from hero_form import SKINF as f, EAR, lipco, aperture
    v, t = mesh(f, (-.1, -.165, -.125), (.1, .125, .125), step, slack=1.2); v = snap(f, v, 1); keep = ((edge(v) < .010) | (np.abs(v[:, 0]) > .0665))[t].any(1); t, v = compact(t[keep], v)          # nothing under the hair
    def lab(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; L = np.zeros(len(p)); L[(z > .030) & (y > -.125) & (y < .050)] = 1; L[((np.abs(x-.032) < .019) & (np.abs(y-.001) < .013) & (z > .05)) | ((x < .020) & (y > -.050) & (y < -.024) & (z > .078)) | ((x < .029) & (np.abs(y+.069) < .0135) & (z > .068))] = 2; L[(x > .0685) & (np.abs(y+.010) < .036) & (np.abs(z+.016) < .032)] = 3; return L
    q = np.array([.13, .29, .42, .16])*tris; v, t = decimate(v, t, tris, (lab, q.astype(int).tolist())); v = snap(f, v, 2)
    ab = lambda p: np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1); jag = lambda p, a, k: a*np.sin(p[:, 0]*k+np.sin(p[:, 1]*k*1.7)*2)
    def lip(p): x, dy, u, l = lipco(p); return np.where(p[:, 2] > .06, np.minimum(np.maximum(.0012, 1.02-np.where(dy > 0, u, l))*.006*0+(1.02-np.where(dy > 0, u, l))*.008, .0262-x), -.01)
    def brow(p): x = np.abs(p[:, 0]); c, h = np.interp(x, BROW[:, 0], BROW[:, 1]), np.interp(x, BROW[:, 0], BROW[:, 2]); return np.where(p[:, 2] > .03, np.minimum(np.minimum(h*.60-np.abs(p[:, 1]-c), x-.0132), .0525-x), -.01)
    def scalp(p): return np.where(EAR(ab(p)) < .0030, -.01, edge(p)-.0004+jag(p, .0009, 900))
    def nostril(p): return np.where(p[:, 1] < -.036, (1.0-length((ab(p)-V(.0064, -.0432, .0940))/V(.0027, .0040, .0052)))*.003, -.01)
    M = np.full(len(t), -1)
    for g, m, only in ((lip, LIPS, None), (brow, BROWN, None), (scalp, HAIR, None), (nostril, HAIR, None)):
        v2, t2, s = split(v, t, g); cen = np.concatenate([v2, v2[:0]]); own = np.empty(len(t2), int); k = 0                         # carry the older materials over to the split triangles
        d = g(v); d = np.where(np.abs(d) < 6e-5, 6e-5, d); cnt = np.where(np.isin((d[t] > 0).sum(1), (0, 3)), 1, 3); own = np.repeat(M, cnt); M = np.where(s, m, own); v, t = v2, t2
    n = normals(f, v, .0008); c = v[t].mean(1); a = ab(c); M[(aperture(a) < .0007) & (np.abs(a[:, 1]) < .008) & (a[:, 2] > .045)] = LIPS; t = orient(v, t, n)
    for m in np.unique(M): tt, vv, nn = compact(t[M == m], v, n); yield vv, tt, nn, int(m)
def game_brows(n=34):                                          # short strokes over the brow colour: they break its edge
    from figure import orient
    rng = np.random.default_rng(3); t = (np.arange(n)+rng.random(n)*.8)/n; x = .0122+t*.0420; up = np.arange(n) % 2 == 0; c, h = np.interp(x, BROW[:, 0], BROW[:, 1]), np.interp(x, BROW[:, 0], BROW[:, 2]); y = c+h*np.where(up, .12, -.66)*(1-.3*t); lean = S_(x, .012, .024)
    d = np.stack([.25+.95*lean, (1-lean)*1.0+lean*np.where(up, .40, .34)-.55*S_(t, .55, 1)], 1); d /= length(d)[:, None]; ln = (.0062+.0022*rng.random(n))*(1-.30*t); w = .00062*(1.15-.5*t); q = np.stack([-d[:, 1], d[:, 0]], 1); a = np.stack([x, y], 1); f = lambda k: front(k[:, 0], k[:, 1]); L_, R_, M_, E_ = f(a-q*w[:, None]), f(a+q*w[:, None]), f(a+d*(ln*.55)[:, None]+q*w[:, None]*.6), f(a+d*ln[:, None]); m = normals(HEADF, L_, .002); lift = lambda P, k: P+m*k
    v = np.concatenate([lift(L_, .0002), lift(R_, .0002), lift(M_, .0008), lift(E_, .0006)]); i = np.arange(n); T = np.concatenate([np.stack([i, i+n, i+2*n], 1), np.stack([i, i+2*n, i+3*n], 1)]); nn = np.concatenate([m]*4)
    for s in (1, -1): yield v*V(s, 1, 1), orient(v*V(s, 1, 1), T, nn*V(s, 1, 1)), nn*V(s, 1, 1), BROWN
def game_eyes():
    from figure import orient, strip
    look = unit(V(0, -.01, 1)); sx = unit(np.cross(V(0, 1, 0), look)); sy = np.cross(look, sx)
    for s in (1, -1):
        o = EYE*V(s, 1, 1); ring = lambda a, n, r: o+np.stack([sx*np.cos(b)*np.sin(a)+sy*np.sin(b)*np.sin(a)+look*np.cos(a) for b in np.arange(n)*2*np.pi/n])*r
        for m, A, n, lift in ((WHITE, (.47, .80, 1.25), 16, 0), (PUPIL, (.43, .505), 18, .00016), (IRIS, (.19, .44), 18, .00022), (PUPIL, (.0, .195), 12, .00030)):
            if A[0] == 0: v = np.concatenate([ring(A[1], n, ER+lift), [o+look*(ER+lift)]]); t = [(n, k, (k+1) % n) for k in range(n)]
            else: v = np.concatenate([ring(a, n, ER+lift) for a in A]); t = [q for i in range(len(A)-1) for k in range(n) for q in ((i*n+k, (i+1)*n+k, (i+1)*n+(k+1) % n), (i*n+k, (i+1)*n+(k+1) % n, i*n+(k+1) % n))]
            nn = unit(v-o); yield v, orient(v, np.array(t), nn), nn, m
        g = o+unit(look+sx*-.22+sy*.24)*(ER+.0005); v = g+np.stack([sx*np.cos(b)+sy*np.sin(b) for b in np.arange(6)*np.pi/3])*.00105; nn = np.tile(look, (6, 1)); yield v, orient(v, np.array([(0, k, k+1) for k in range(1, 5)]), nn), nn, WHITE               # a catch light
        x = np.linspace(-.0135, .0150, 10); y = UPL(x)+.0004; z = np.sqrt(np.maximum((ER+.0019)**2-(x/1.16)**2-y**2, 2.4e-5)); P = (np.stack([x, y, z], 1)+EYE)*V(s, 1, 1); N = np.tile(unit(V(0, .25, 1)), (10, 1)); v, t, nn = strip(P, N, .0021, .0004); yield v, orient(v, t, nn), nn, HAIR
def bare_head(F, skin=5, first=8, bones=None, cache=None):     # put the head on a figure whose neck joint fits hero_form.HO
    import os, pickle
    import hero_form as hf
    c = cache or os.environ.get('CAST_CACHE'); c = c and f'{c}/bare_head.pkl'; src = max(os.path.getmtime(q) for q in (hf.__file__, __file__))
    if c and os.path.exists(c) and os.path.getmtime(c) > src: parts = pickle.load(open(c, 'rb'))
    else:
        parts = [('face', *q) for q in game_skin()]+[('eye', *q) for q in game_eyes()]+[('brow', *q) for q in game_brows()]+[('hair', *q) for q in game_hair()]
        if c: pickle.dump(parts, open(c, 'wb'))
    for name, v, t, n, m in parts: F.put(v+hf.HO, t, n, skin if m < 0 else first+m, bones if bones and name == 'face' else 'head', name='bare_'+name)
    print('bare head:', {k: sum(len(q[2]) for q in parts if q[0] == k) for k in ('face', 'eye', 'brow', 'hair')}, 'triangles')
