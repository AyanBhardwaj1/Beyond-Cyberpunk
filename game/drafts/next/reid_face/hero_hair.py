"""Reid's hair: short sides, a longer top swept up and back with a loose lock. Curves for the beauty pictures, tapered locks for the game.
Everything is in head space (eye line y = 0, x = his left, z forward, metres)."""
import numpy as np
from hero_form import V, HEADF, UPL, LOL, EYE, ER, HO, length, normals, spline, smin, base as _skull, _NK
base = lambda p: smin(_skull(p), _NK(p+HO), .018)              # what the hair grows on: skull and nape, no ears
S_ = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def unit(v): return v/np.maximum(length(v)[..., None], 1e-9)
def nrm(p, e=.002): return normals(base, p, e)
# hairline: height against the angle round the skull, 0 front, 180 nape
HL = np.array([(0, 68.5), (5, 69.2), (11, 70.0), (17, 71.0), (22, 69.5), (29, 63), (36, 56.5), (43, 46), (50, 37), (55.5, 29), (59, 19), (61.5, 10), (64.5, 4), (68, 2), (71.5, 5), (74.5, 12), (77, 20), (83, 25), (96, 25), (106, 18), (114, 2), (122, -22), (134, -46), (150, -58), (180, -62)], float)
def edge(p):                                                   # metres inside the hairline, positive under hair
    a = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2]+.020)); y = np.interp(a, HL[:, 0], HL[:, 1])*1e-3; sl = np.interp(a, HL[:-1, 0]+.1, np.diff(HL[:, 1])/np.diff(HL[:, 0]))*1e-3/.0016; return (p[:, 1]-y)/np.sqrt(1+np.minimum(sl*sl, 12))
def scatter(n, rng, lo=.0):                                    # even scatter over the scalp
    d = unit(rng.normal(size=(int(n*2.6), 3))); r = np.full(len(d), .16); c = V(0, .006, -.012)
    for _ in range(12): r -= base(c+d*r[:, None])
    p = c+d*r[:, None]; p = p[edge(p) > lo]; return p[:n]
PART = -.0310                                                  # parting on his right
TL = np.array([(0, 70.5), (17, 72.5), (29, 65), (40, 59), (60, 55), (90, 51), (120, 47), (150, 42), (180, 40)], float)
def over_(p): a = np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2]+.020)); r = np.arctan2(p[..., 0], p[..., 2]+.020); return (p[..., 1]-np.interp(a, TL[:, 0], TL[:, 1])*1e-3+.0016*np.sin(r*23+2*np.sin(r*9))*S_(a, 25, 60))*.9      # metres above the line where the longer hair of the top begins; below it he is clipped short, and that is painted on the skin
def topness(p): return S_(p[:, 1], .064+.012*S_(-p[:, 2], -.02, .06), .080+.010*S_(-p[:, 2], -.02, .06))*S_(p[:, 2], -.100, -.070)
def height(p):                                                 # how far the hair stands off the skull
    x, z = np.abs(p[:, 0]), p[:, 2]; return (.0060+.0062*S_(z, -.005, .055)+.0030*S_(z, -.07, .01)+.0030*S_(p[:, 0], -.01, .03)*S_(z, .0, .05))*(1-.55*S_(x-.006*np.sign(p[:, 0]), .026, .056))*(1-.62*S_(-p[:, 0], -.004, .026))
def flow(p):
    fr = S_(p[:, 2], -.005, .062); s = np.clip((p[:, 0]-PART)/.010, .35, 1); x = p[:, 0]; return unit(np.stack([(.40+.60*fr)*s+1.2*x*(1-fr), -.10*np.ones(len(p)), -1+.72*fr], 1))
def ride(p, L, k, H, turn=0, wave=0, phase=0, lift=1):         # walk along the skull with the flow, at a height that rises then settles
    P = np.empty((len(p), k, 3)); q = p.copy(); f0 = flow(p); u = np.linspace(0, 1, k); L, H = np.broadcast_to(L, len(p)), np.broadcast_to(H, len(p)); turn = np.broadcast_to(turn, len(p))
    for i, s in enumerate(u):
        n = nrm(q); f = unit(.35*f0+.65*flow(q)); b = np.cross(n, f); a = turn*(1-.4*s)+wave*np.cos(phase+s*5.5); f = f*np.cos(a)[:, None]+b*np.sin(a)[:, None]; f = unit(f-n*(f*n).sum(1)[:, None])
        rise = 1-(1-np.minimum(s/.46, 1))**2.0; P[:, i] = q+n*(H*rise*(1-.30*s**3)+.0006)[:, None]; pace = .30+1.35*S_(np.full(1, s), .05, .55); q = q+f*(L/(k-1)*pace)[:, None]; q = q-nrm(q)*base(q)[:, None]
    return P
LOOSE = []                                                     # no lock falls into his face: the helmet has pressed it all back
def locks(rng, n=300, k=14):                                   # centre lines of the top: positions, half-widths
    p = scatter(int(n*2.4), rng, .0015); p = p[topness(p) > .10]; keep = []
    for i in range(len(p)):                                    # thin out the crowded ones
        if all(((p[i]-p[j])**2).sum() > .0044**2 for j in keep): keep.append(i)
    p = p[keep[:n]]; fr = S_(p[:, 2], -.03, .065); t = topness(p); L = (.027+.010*fr)*(.75+.40*rng.random(len(p)))*(.60+.40*t); H = height(p)*(.62+.42*rng.random(len(p)))*(.35+.65*t)
    return p, ride(p, L, k, H, rng.normal(size=len(p))*.16, .05+.10*rng.random(len(p)), rng.uniform(0, 6.3, len(p)))
def resample(C, k): t = np.linspace(0, len(C)-1, k); i = np.minimum(t.astype(int), len(C)-2); f = (t-i)[:, None]; return C[i]*(1-f)+C[i+1]*f
def strands(rng, ntop=26000, nside=15000, k=14):               # list of (n, points, 3)
    lp, G = locks(rng, 300, k); p = scatter(int((ntop+nside)*1.25), rng, .0); t = topness(p); top = rng.random(len(p)) < t*1.6; a, b = p[top][:ntop], p[~top][:nside]; out = []
    from scipy.spatial import cKDTree
    own = cKDTree(lp).query(a+rng.normal(size=a.shape)*.0012)[1]; off = a-lp[own]; s = np.linspace(0, 1, k); ln = .80+.28*rng.random(len(a)); q = np.empty((len(a), k, 3)); idx = np.minimum(s[None]*ln[:, None], 1)*(k-1); i0 = np.minimum(idx.astype(int), k-2); fr = (idx-i0)[..., None]; g = G[own]; r = np.arange(len(a))[:, None]; q = g[r, i0]*(1-fr)+g[r, i0+1]*fr
    sw = (1-.80*s**.8)[None, :, None]; jit = unit(rng.normal(size=a.shape))*rng.random(len(a))[:, None]**.5; q = q+off[:, None]*sw+jit[:, None]*(.0024*np.sin(np.pi*np.clip(s*.9+.03, 0, 1))[None, :, None]+.0006*s[None, :, None]); fly = rng.random(len(a)) < .05; q[fly] += (rng.normal(size=(fly.sum(), 1, 3))*.006+V(0, .003, 0))*(s**1.6)[None, :, None]; q[:, 0] = a-nrm(a)*.0008; out.append(q)
    for C, w in LOOSE:                                         # the locks that will not stay put
        c = resample(spline(C, 8, False), k); m = int(170*(w/.005)); d = unit(rng.normal(size=(m, 3)))*(rng.random(m)**.5)[:, None]*w; wd = (1-.52*s**1.2)[None, :, None]; le = .52+.50*rng.random(m)**.8; tt = np.minimum(s[None]*le[:, None], 1)*(k-1); i0 = np.minimum(tt.astype(int), k-2); fr = (tt-i0)[..., None]; out.append(c[i0]*(1-fr)+c[i0+1]*fr+d[:, None]*wd*V(1.15, .5, .7)+rng.normal(size=(m, 1, 3))*.0005*s[None, :, None])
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
BROW = np.array([(.0120, .0163, .0046), (.0190, .0172, .0055), (.0280, .0186, .0056), (.0380, .0194, .0050), (.0460, .0182, .0045), (.0550, .0150, .0021)])     # x, centre height, half thickness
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
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; top = np.interp(x, [0, .018, .030, .045, .056, .062, .068], [-.0465, -.0460, -.0480, -.0450, -.0310, -.0020, .0100]); soft = np.interp(x, [0, .020, .036, .056, .064], [.006, .008, .026, .024, .010]); lip = S_(np.hypot(np.where(y > -.069, y+.069, -.069-y)/np.where(y > -.069, .0105, .0150), x/.0330), .75, 1.75)
    return S_(top-y, -.001, soft)*lip*S_(z, -.014, .004)*S_(y, -.150, -.118)*np.interp(x, [0, .006, .014], [.55, .8, 1])**(y > -.060)
# ================================================================ the game version: a bare head of about 13,000 triangles
# In hero_cast.py: PALETTE = [... 8 entries, number 5 the skin ...]+GAME_PALETTE, then in place of the helmet parts (h_shell, h_face, h_rim, helmfin, helmet lines)
#     bare_head(F, skin=5, first=8, bones=bw)          F is the rig.Figure, bw its body weights; needs about a minute, then kept in CAST_CACHE
# and end the 'suit' part at hs.COLLAR(p)-.004 instead of y = 1.672, or the suit's own neck covers his.
# The skin is cut along the edges of lips, brows and hairline, so flat palette colours still give clean outlines.
BROWN, LIPS, HAIR, SHINE, WHITE, IRIS, PUPIL = range(7)
_m = lambda name, color, rough, emit=(0, 0, 0): dict(name=name, color=list(color), rough=rough, metal=0., emit=list(emit))
GAME_SKIN = (.60, .372, .268)
GAME_PALETTE = [_m('brow', (.062, .036, .022), .62), _m('lips', (.505, .258, .200), .60), _m('hair', (.0215, .0122, .0074), .56), _m('hair sheen', (.0285, .0162, .0098), .52), _m('eye white', (.50, .465, .44), .20), _m('iris', (.115, .165, .120), .10, (.006, .010, .007)), _m('pupil', (.004, .005, .008), .06)]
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
    cap = lambda p: base(p)-(.0003+S_(over_(p), .0, .022)*(.0016+.40*(height(p.reshape(-1, 3))*topness(p.reshape(-1, 3))).reshape(p.shape[:-1])))
    v, t = mesh(cap, (-.095, -.075, -.13), (.095, .15, .10), .0045); from figure import compact; from hero_form import EAR; clear = lambda p: EAR(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)) > .0030; line = lambda p: np.minimum(over_(p), EAR(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1))-.0066); k = (line(v) > -.006)[t].any(1); t, v = compact(t[k], v); v, t = decimate(v, t, 700); v, t, side = split(v, t, line); t, v = compact(t[side], v); n = normals(cap, v, .002); out.append((v, orient(v, t, n), n, HAIR))
    lp, G = locks(rng, 330, 8); keep = []
    for i in range(len(G)):                                    # the front edge is uneven, but no single lock hangs down his forehead
        e = edge(G[i]); far = -.0012*rng.random(); out_ = np.nonzero(e < far)[0]
        if len(out_) and G[i][0, 2] > 0: k = max(float(out_[0])-.4, 2.); G[i] = np.stack([np.interp(np.linspace(0, k, 8), np.arange(8), G[i][:, c]) for c in range(3)], 1)
    for i in range(len(lp)):
        if all(((lp[i]-lp[j])**2).sum() > .0056**2 for j in keep): keep.append(i)
    prof = np.interp(np.linspace(0, 1, 8), [0, .15, .55, .85, 1], [.70, 1, .80, .30, .02])
    for i in keep:
        C = G[i]; n = nrm(C); v, t, m = blade(C, n, prof*(.0046+.0016*rng.random()), .0030); m = unit(m*.34+np.repeat(n, 3, 0)[:len(m)]*.8); out.append((v, orient(v, t, m), m, SHINE if rng.random() < .22 else HAIR))
    for i in rng.permutation(len(G))[:26]:                     # fine strands riding on top of the locks
        C = G[i]+nrm(G[i])*(.0016+.0030*rng.random())*np.linspace(0, 1, 8)[:, None]+np.cross(nrm(G[i]), unit(np.gradient(G[i], axis=0)))*(rng.normal()*.0030)*np.linspace(0, 1, 8)[:, None]; n = nrm(C); v, t, m = blade(C, n, prof*.0015, .0012); m = unit(m*.5+np.repeat(n, 3, 0)[:len(m)]*.6); out.append((v, orient(v, t, m), m, SHINE))
    p = scatter(5200, rng, .002); p = p[(np.abs(over_(p)-.0125) < .0055) & (np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2]+.02)) > 34)]; keep = []
    for i in range(len(p)):
        if all(((p[i]-p[j])**2).sum() > .0078**2 for j in keep): keep.append(i)
    p = p[keep]; e = edge(p); up = S_(p[:, 1], -.02, .062); back = S_(-p[:, 2], .02, .09)
    for i in range(len(p)):
        c = p[i:i+1]; d = np.array([[0, -.75-.35*back[i], -.75+.55*back[i]]])+rng.normal(size=(1, 3))*.10; L = .0095+.0045*rng.random(); C = []
        if L < .0035: continue
        for s in range(4): m = nrm(c); C.append((c+m*(.0010+(.0014+.0010*up[i])*[.3, 1, .8, .1][s]*S_(e[i], -.002, .012)))[0]); f = unit(d-m*(d*m).sum(1)[:, None]); c = c+f*L/3; c = c-nrm(c)*base(c)[:, None]
        C = np.array(C); n = nrm(C)
        if not (EAR(np.stack([np.abs(C[:, 0]), C[:, 1], C[:, 2]], 1)) > .0042).all() or (edge(C[1:])-FADE(C[1:])).min() < .0004: continue
        v, t, m = blade(C, n, np.array([.0026, .0038, .0032, .0003])*(1.05+.5*rng.random()), .0010); m = unit(m*.28+np.repeat(n, 3, 0)[:len(m)]); out.append((v, orient(v, t, m), m, HAIR))
    for C, w in LOOSE:
        for q in (0, 1): c = resample(spline(C, 8, False), 8)+np.linspace(0, 1, 8)[:, None]*(V(.0022, .0030, .0010)*q); n = unit(c-V(0, .045, .02)); v, t, m = blade(c, n, w*(.95-.35*q)*np.interp(np.linspace(0, 1, 8), [0, .3, .7, 1], [.8, 1, .50, .02]), .0024); out.append((v, orient(v, t, m), m, HAIR)); back_ = t[:, ::-1]; out.append((v-n.mean(0)*.0005, back_, -m, HAIR))
    return out
SCAR = np.array([(.0375, .0390), (.0352, .0300), (.0330, .0210), (.0318, .0140), (.0316, .0098)])      # x, y from above the brow to just over the lid, his left
def scar(p): return np.where(p[:, 0] > 0, p[:, 0]-np.interp(p[:, 1], SCAR[::-1, 1], SCAR[::-1, 0]), .1)
def game_scar():                                               # a thin, slightly raised line; it runs through the gap in the brow
    from figure import orient, strip
    y = np.linspace(SCAR[0, 1], SCAR[-1, 1], 9); x = np.interp(y, SCAR[::-1, 1], SCAR[::-1, 0]); P = front(x, y); N = normals(HEADF, P, .0015); T = unit(np.gradient(P, axis=0)); B = unit(np.cross(N, T)); w = .00125*np.interp(np.linspace(0, 1, 9), [0, .2, .8, 1], [.25, 1, 1, .25]); v = np.concatenate([P-B*w[:, None]+N*.00005, P+N*.00030, P+B*w[:, None]+N*.00005]); n = len(y); t = np.array([q for k in (0, 1) for i in range(n-1) for q in ((k*n+i, k*n+i+1, (k+1)*n+i+1), (k*n+i, (k+1)*n+i+1, (k+1)*n+i))]); m = np.concatenate([unit(N*.8-B*.6), N, unit(N*.8+B*.6)]); yield v, orient(v, t, m), m, LIPS
FADE = lambda p: .0135*S_(-p[:, 2], .015, .065)*S_(-p[:, 1], -.012, .018)     # clipped short towards the nape: there the hair is only painted on the skin
def paint(p):                                                  # two numbers 0..1 for every point of the skin, read by the skin part of figures.js. First: up to .5 a day of beard, above it hair. Second: how red
    from hero_form import EAR
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; ear = EAR(np.stack([x, y, z], 1)); g = lambda cx, cy, rx, ry: np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)*S_(z, .02, .05)
    red = np.maximum.reduce([.75*g(.043, -.030, .018, .016), .95*g(0, -.032, .013, .012), .55*g(.031, -.009, .013, .006), .85*S_(-ear, -.004, .0)*S_(x, .062, .070), .5*g(0, -.112, .016, .012)])
    c, h = np.interp(x, BROW[:, 0], BROW[:, 1]), np.interp(x, BROW[:, 0], BROW[:, 2]); inner, outer = S_(x, .0085, .0165), 1-S_(x, .046, .0580); d = (1-S_(np.abs(y-c)/(h*.86), .15, 1.50))*inner*outer*S_(z, .02, .04); gap = 1-(1-S_(np.abs(scar(p)), .0009, .0030))*S_(y, .008, .012); brow = d*gap*(.80-.06*S_(x, .036, .052))
    e = edge(p); side = S_(np.degrees(np.arctan2(x, z+.020)), 34, 56); low = y-np.interp(np.degrees(np.arctan2(x, z+.020)), HL[:, 0], HL[:, 1])*1e-3; way = low/np.maximum(low-over_(p)/.9, .004); hair = S_(e, -.0045, .0016)*(1-side)+side*(.88*S_(way, -.10, .42)+.12*S_(way, .4, .95))*S_(e, -.0035, .0025)*S_(ear, .0004, .0040)      # way: 0 at the hairline, 1 where the longer hair begins, so the two always meet in the same tone
    return np.stack([np.clip(np.maximum.reduce([.27*stubble(p)*S_(ear, .001, .006), brow, hair]), 0, 1), np.clip(red, 0, 1)*(1-S_(np.maximum(brow, hair), .2, .6))], 1)
def refine(v, t, f, where, size, rounds=3):                    # halve every edge that is longer than size where it matters; the neighbours follow, so no gap opens
    from figure import snap
    for _ in range(rounds):
        e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.reshape(3, -1).T; m = (v[u[:, 0]]+v[u[:, 1]])/2; on = (length(v[u[:, 0]]-v[u[:, 1]]) > size) & where(m)
        if not on.any(): break
        idx = np.full(len(u), -1); idx[on] = len(v)+np.arange(on.sum()); v = np.concatenate([v, snap(f, m[on], 2)]); T = []
        for q, k in zip(t.tolist(), idx[inv].tolist()):
            c = sum(i >= 0 for i in k)
            if c == 0: T.append(q); continue
            while (c == 1 and k[0] < 0) or (c == 2 and k[2] >= 0): q, k = q[1:]+q[:1], k[1:]+k[:1]
            a, b, d = q; x, y, z = k; T += [[a, x, d], [x, b, d]] if c == 1 else [[x, b, y], [a, x, y], [a, y, d]] if c == 2 else [[a, x, z], [x, b, y], [z, y, d], [x, y, z]]
        t = np.array(T)
    return v, t
def hairs(p, n, d, L, w):                                      # one flat splinter for each hair, lit like the skin below it, so that nothing glitters
    d = d-n*(d*n).sum(1)[:, None]; d = unit(unit(d)+n*.16); s = unit(np.cross(n, d))*(w/2)[:, None]; q = p+n*.00012; k = len(p); i = np.arange(k); return np.concatenate([q-s, q+s, q+d*L[:, None]]), np.stack([i, i+k, i+2*k], 1), np.concatenate([n]*3)
def game_stubble(n=2100, fringe=430, seed=5):                  # a day of beard as single short hairs, and loose hairs along temples and sideburns, where the hair would otherwise end like a cut-out
    from figure import orient
    from hero_form import EAR
    rng = np.random.default_rng(seed); d = unit(rng.normal(size=(n*60, 3))+V(0, -.35, .55)); r = np.full(len(d), .16); c = V(0, -.03, .01)
    for _ in range(18): r -= HEADF(c+d*r[:, None])*.8
    p = c+d*r[:, None]; p = p[np.abs(HEADF(p)) < .0004]; e = edge(p); ear = EAR(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)) > .002; far = lambda P, gap: P[[i for i, q in enumerate(P) if not any(((q-P[j])**2).sum() < gap*gap for j in seen.setdefault('k', []) if abs(q[1]-P[j][1]) < gap) and not seen['k'].append(i)]]
    seen = {}; a = p[ear & (e < .0005) & (rng.random(len(p)) < stubble(p))]; a = far(a[:n*3], .0016)[:n]
    seen = {}; ang = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2])); b = p[ear & (e > -.0085) & (e < .0008) & (p[:, 2] > -.02) & (rng.random(len(p)) < np.exp(np.minimum(e, 0)/np.where(p[:, 1] < .012, .0032, .0014)))]; b = far(b[:fringe*4], .0012)[:fringe]
    for P, L, w, m, back in ((a, (.0015, .0013), (.00042, .00022), -1, 0.), (b, (.0034, .0026), (.00052, .00026), HAIR, .8)):
        N = normals(HEADF, P, .0015); k = len(P); g = np.where((np.abs(P[:, :1]) < .034) & (P[:, 1:2] > .04), V(0, 1, -.6), V(0, -1, .12-back))+rng.normal(size=(k, 3))*.28; v, t, nn = hairs(P, N, g, L[0]+L[1]*rng.random(k), w[0]+w[1]*rng.random(k)); yield v, orient(v, t, nn), nn, m
def game_skin(step=.0014, tris=4800):                          # Yields (v, t, n, material); -1 is the skin itself
    from figure import mesh, decimate, orient, snap, compact, union, cone
    from hero_form import SKINF as f, EAR, lipco, aperture
    v, t = mesh(f, (-.1, -.165, -.125), (.1, .125, .125), step, slack=1.2); v = snap(f, v, 1); keep = (over_(v) < .0065)[t].any(1); t, v = compact(t[keep], v)          # nothing under the hair
    def lab(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; L = np.zeros(len(p)); L[(z > .030) & (y > -.125) & (y < .050)] = 1; L[((np.abs(x-.032) < .019) & (np.abs(y-.001) < .013) & (z > .05)) | ((x < .020) & (y > -.050) & (y < -.024) & (z > .078)) | ((x < .029) & (np.abs(y+.069) < .0135) & (z > .068))] = 2; L[(x > .0685) & (np.abs(y+.010) < .036) & (np.abs(z+.016) < .032)] = 3; return L
    q = np.array([.13, .29, .42, .16])*tris; v, t = decimate(v, t, tris, (lab, q.astype(int).tolist())); v = snap(f, v, 2)
    from hero_form import NOSTRIL
    v, t = refine(v, t, f, lambda p: length(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)-V(.0066, -.0425, .0940)) < .0066, .0022, 3); v, t = refine(v, t, f, lambda p: (np.abs(p[:, 0]) < .0315) & (np.abs(p[:, 1]+.069) < .012) & (p[:, 2] > .062), .0042, 2)
    v, t = refine(v, t, f, lambda p: (p[:, 2] > .02) & (np.abs(np.abs(p[:, 0])-.033) < .025) & (np.abs(p[:, 1]-.0185) < .0135), .0048, 3); v, t = refine(v, t, f, lambda p: np.abs(edge(p)+.002) < .0065, .0078, 2); v, t = refine(v, t, f, lambda p: (edge(p) < .006) & (edge(p) > -.024) & (np.abs(p[:, 0]) > .035) & (p[:, 2] > -.03), .017, 2); v, t = refine(v, t, f, lambda p: (over_(p) < .003) & (edge(p) > -.007) & (np.abs(p[:, 0]) > .035) & ((p[:, 2] > -.062) | (edge(p) < .010)), .0108, 2)
    ab = lambda p: np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1); jag = lambda p, a, k: a*np.sin(p[:, 0]*k+np.sin(p[:, 1]*k*1.7)*2)
    def lip(p): x, dy, u, l = lipco(p); return np.where(p[:, 2] > .06, np.minimum(np.maximum(.0012, 1.02-np.where(dy > 0, u, l))*.006*0+(1.02-np.where(dy > 0, u, l)-1.35*S_(x, .0185, .0270))*.008, .0262-x), -.01)
    def brow(p): x = np.abs(p[:, 0]); c, h = np.interp(x, BROW[:, 0], BROW[:, 1]), np.interp(x, BROW[:, 0], BROW[:, 2]); return np.where(p[:, 2] > .03, np.minimum(np.minimum(np.minimum(h*.60-np.abs(p[:, 1]-c), x-.0132), .0525-x), np.abs(scar(p))-.0019), -.01)
    def scalp(p): return np.minimum((EAR(ab(p))-.0034)*.8, edge(p)-.0004+jag(p, .0007, 900)*S_(p[:, 2], .02, .05))
    def nostril(p): return np.where((p[:, 1] < -.034) & (p[:, 2] > .08), -NOSTRIL(ab(p))-.0001, -.01)
    M = np.full(len(t), -1)
    for g, m, only in ((lip, LIPS, None), (nostril, HAIR, None)):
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
