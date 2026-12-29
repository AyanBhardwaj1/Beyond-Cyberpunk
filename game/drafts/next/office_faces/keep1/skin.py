"""Paints the skin of one head: colour, and a relief map for lip lines and folds. Millimetres, same space as head.py.

Brows, lash roots, stubble and the finest hairs of the hairline are drawn hair by hair into the picture (see inks), so they end softly instead of in an edge.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from figure import V, length
from sculpt import grad
from head import ss, gs

N = 1024; ZC = -12.; Y0, Y1 = -232., 122.
_v = lambda y: np.tanh((y+28)/120.)
def uv(p):                                                    # wrapped round the head, with more room for the face
    t = np.arctan2(p[..., 0], p[..., 2]-ZC)/np.pi; return np.stack([.5+.5*np.tanh(1.7*t)/np.tanh(1.7), (_v(p[..., 1])-_v(Y0))/(_v(Y1)-_v(Y0))], -1)
_rng = np.random.default_rng(4); _T = _rng.random((64, 64, 64)).astype(np.float32)
def noise(p, s, o=0): return map_coordinates(_T, ((p/s+31.7+o*7.3) % 64).reshape(-1, 3).T, order=1, mode='grid-wrap').reshape(p.shape[:-1])*2-1
def fbm(p, s, n=3): return sum(noise(p, s/2**i, i)*.5**i for i in range(n))/(2-.5**(n-1))
nrm = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

def raster(P, T, U, n=N):
    """Position under every texel. Triangles that straddle the seam at the back are skipped and filled from their neighbours."""
    out = np.full((n, n, 3), np.nan, np.float32); u = U*n-.5
    for a, b, c in T:
        q = u[[a, b, c]]
        if np.ptp(q[:, 0]) > n*.5: continue
        lo = np.maximum(np.floor(q.min(0)).astype(int), 0); hi = np.minimum(np.ceil(q.max(0)).astype(int), n-1); d = (q[1, 0]-q[0, 0])*(q[2, 1]-q[0, 1])-(q[2, 0]-q[0, 0])*(q[1, 1]-q[0, 1])
        if abs(d) < 1e-9 or (hi < lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]+1), np.arange(lo[1], hi[1]+1)); w1 = ((X-q[0, 0])*(q[2, 1]-q[0, 1])-(q[2, 0]-q[0, 0])*(Y-q[0, 1]))/d; w2 = ((q[1, 0]-q[0, 0])*(Y-q[0, 1])-(X-q[0, 0])*(q[1, 1]-q[0, 1]))/d; k = (w1 >= -.02) & (w2 >= -.02) & (w1+w2 <= 1.02)
        if not k.any(): continue
        p = P[a]+(P[b]-P[a])*w1[k][:, None]+(P[c]-P[a])*w2[k][:, None]; y, x = Y[k], X[k]; o = out[y, x]; r = np.isnan(o[:, 0]) | (o[:, 2] < p[:, 2]); out[y[r], x[r]] = p[r]
    m = ~np.isnan(out[..., 0]); g = np.where(m[..., None], out, 0)
    for s in (2, 6, 20, 80):
        w = gaussian_filter(m.astype(np.float32), s); f = np.stack([gaussian_filter(g[..., i], s) for i in range(3)], -1)/np.maximum(w, 1e-6)[..., None]; h = ~m & (w > 1e-3); g[h] = f[h]; m = m | h
    return g

# ---- drawn hairs
def front(F, x, y):                                           # drops points onto the face from in front
    p = np.stack([x, y, np.full(len(x), 128.)], -1)
    for _ in range(46): p[:, 2] -= np.maximum(F.field(p), .02)*.85
    return p
def browline(F, B, t):                                        # centre and half thickness of a brow, t 0 at the nose to 1 at the tail
    X = B.get('x0', 11.5)+t*B.get('len', 43); f = F.c['fem']; c = 15.6+2.0*f+B.get('y', 0)+B.get('arch', 3.2+1.0*f)*np.sin(np.pi*np.clip(t, 0, 1)**1.25)+B.get('slope', 2.0)*(t-.5)-B.get('drop', 3.)*np.clip(t-.66, 0, 1)*2.4; return X, c, B.get('th', 4.5-1.2*f)*(.58+.42*ss(0, .30, t))*(1-.80*ss(.40, 1.04, t))
def browhairs(F, B, rng, n=560, k=5):                         # rising at the nose, lying toward the temple, meeting along a middle line
    t = rng.random(n)**.80; X, c, th = browline(F, B, t); v = np.clip(rng.normal(size=n)*.50, -1, 1); y = c+v*th; p = front(F, X, y); lean = ss(0, .26, t); d = nrm(np.stack([.30+.95*lean, (1-lean)*.95+lean*(.22-.62*v-.50*ss(.6, 1, t)), 0*t], -1)+rng.normal(0, .10, (n, 3))); L = rng.uniform(4.6, 7.8, n)*(1-.34*t)*(.62+.38*ss(0, .22, t)); Q = [p]
    for i in range(1, k): q = Q[-1]+d*(L/(k-1))[:, None]; q[:, 2] -= F.field(q); Q.append(q); d = nrm(d+np.stack([.10+0*t, -.05-.10*v, 0*t], -1))
    return np.stack(Q, 1)
def draw(P, w, a, n=N, ss_=3):                                # polylines (n, k, 3) with half widths in mm and strengths, as coverage 0..1
    im = Image.new('L', (n*ss_, n*ss_)); d = ImageDraw.Draw(im); u = uv(P)*n*ss_-.5; px = n*ss_*4.2/1024
    for q, hw, s in zip(u, np.broadcast_to(w, len(P)), np.broadcast_to(a, len(P))):
        if np.ptp(q[:, 0]) > n*ss_*.4: continue
        k = len(q)
        for i in range(k-1): r = hw*(1-.75*(i/(k-1))**1.5); d.line([tuple(q[i]), tuple(q[i+1])], fill=int(255*min(s*min(1, r*2*px), 1)), width=max(1, int(round(r*2*px))))
    return np.asarray(im.resize((n, n), Image.BOX), np.float32)/255
def inks(F, k, rng=None):
    """Coverage pictures: brow, hairline, lash roots, stubble."""
    rng = rng or np.random.default_rng(7); B = k['brow']; out = {}; b = browhairs(F, B, rng, int(900*B.get('dense', 1.))); b = np.concatenate([b*V(s, 1, 1) for s in (1, -1)]); q = np.abs(b[:, 0, 0]); out['brow'] = draw(b, rng.uniform(.07, .13, len(b)), rng.uniform(.55, 1., len(b))*(.22+.78*ss(B.get('x0', 11.5)-1, B.get('x0', 11.5)+14, q)))
    if 'scalp' in k:                                          # short fine hairs across the edge of the hairline
        n = 26000; i = np.arange(n)+.5; ph = np.arccos(1-2*i/n); th = i*2.399963; r = np.stack([np.sin(ph)*np.sin(th), np.cos(ph), np.sin(ph)*np.cos(th)], -1); r = r+rng.normal(0, .008, r.shape); r = nrm(r)*95
        for _ in range(9): r = r-grad(F.base, r, .8)*F.base(r)[:, None]*.9
        e = k['scalp'](r); r = r[(rng.random(n) < .04+1.5*e) & (e > .001) & (e < .9)]; g = grad(F.base, r, 1.); fr = ss(25, 45, r[:, 2])[:, None]; d = fr*(V(.0, .55, -.8)+np.stack([r[:, 0]*.012, 0*r[:, 0], 0*r[:, 0]], 1))+(1-fr)*V(0, -.55, -.75)+rng.normal(0, .16, r.shape); d = nrm(d-g*(d*g).sum(-1, keepdims=True)); L = rng.uniform(4, 9, len(r))[:, None]; e = k['scalp'](r); out['line'] = draw(np.stack([r-d*L*.25, r+d*L*.25, r+d*L*.75], 1), rng.uniform(.07, .14, len(r)), .35+.65*np.sqrt(np.clip(e, 0, 1)))
    if k.get('stubble', 0):
        n = 26000; p = front(F, rng.uniform(-70, 70, n), rng.uniform(-134, -8, n)); w = beardmask(F, p); p = p[rng.random(n) < w]; g = grad(F.field, p, .8); d = nrm(V(0, -.8, .05)+rng.normal(0, .25, p.shape)); d = nrm(d-g*(d*g).sum(-1, keepdims=True)); L = rng.uniform(.5, 1.5, len(p))[:, None]; out['stub'] = draw(np.stack([p, p+d*L], 1), .11, rng.uniform(.3, .8, len(p)))
    return out
def beardmask(F, p):                                          # 0..1: where a day of beard shows, fading out up the cheek
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; up = F.MY+68; top = np.interp(x, [0, 18, 30, 45, 56, 62, 68], [-46.5, -46, -49, -47, -34, -15, 1])+up; soft = np.interp(x, [0, 20, 36], [6, 8, 24]); m, u, d = F.mouthline(x), F.lipup(x), F.lipdn(x); lip = np.maximum(np.maximum(y-u, d-y)/3., (x-F.c['mouthw'])/3.); return ss(-1, 1, (top-y)/soft)*ss(.1, .9, lip)*ss(-14, 4, z)*ss(-140, -116, y)*np.interp(x, [0, 6, 14], [.55, .8, 1])**(y > F.MY+8)

def paint(F, P, k, I=None):
    """k: tone (linear rgb), red, age, freckle, stubble, brow, lip colour. I: the pictures from inks. Returns colour (linear), height in millimetres, gloss, pores."""
    c = F.c; fem = c['fem']; x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; f = ss(-10, 25, z); tone = V(*k['tone']); lum = tone@V(.3, .6, .1); dark = 1-ss(.05, .30, lum); age = k.get('age', .3); red = k.get('red', 1.); my = F.MY; T = F.tipc
    if I is None: I = inks(F, k)
    u_ = uv(P); smp = lambda a: map_coordinates(a, np.stack([(u_[..., 1]*N-.5).ravel(), (u_[..., 0]*N-.5).ravel()]), order=1, mode='nearest').reshape(x.shape)
    X = x-F.E[0]; Y = y-F.E[1]; n1, n2, n3 = fbm(P, 38.), fbm(P+50, 11.), fbm(P+90, 2.6); C = np.ones(P.shape[:-1]+(3,))*tone
    mul = lambda w, m: C.__imul__(1+(V(*m)-1)*np.clip(w, 0, 1.6)[..., None])
    mul(.5+.5*n1, (1.05, 1.0, .96)); mul(.5-.5*n1, (.97, .98, 1.0)); mul(np.clip(n2, 0, 1), (1.05, .92, .89)); mul(np.clip(-n2, 0, 1), (.95, .97, .98)); mul(np.clip(n3, 0, 1)*.7, (1.02, .94, .92)); mul(np.clip(-n3, 0, 1)*.7, (.97, .985, 1.0))
    # blood close to the skin: cheeks, nose, ears, chin; forehead a little more golden; the jaw of men cooler
    a = red*(1-.50*dark); ck = gs(np.hypot((x-44)/19, (y+27)/15), 1)*f; ns = gs(np.hypot(x/13, (y-T[1])/12), 1)*ss(T[2]-17, T[2]-6, z); er = ss(68, 78, x/c['width'])*(1-f*.3)*ss(-50, -40, y)*ss(30, 22, y); ch = gs(np.hypot(x/16, (y-my+30)/11), 1)*f
    mul(ck*a*(1+.4*n2), (1.09, .84, .81)); mul(ns*a*.8, (1.07, .86, .83)); mul(er*a, (1.12, .76, .70)); mul(ch*a*.5, (1.06, .90, .88)); mul(gs(np.hypot((x-13)/7, (y-T[1]+5)/7), 1)*f*a*.8, (1.02, .84, .79)); fh = ss(28, 50, y)*f; mul(fh*.6, (1.02, 1.0, .94)); mul(ss(-92, -118, y)*.5, (.92, .90, .90)); mul((1-fem)*gs((y-my+10)/34, 1)*ss(15, 40, z)*.45*(1-dark), (.95, .97, 1.0))
    # around the eyes: thinner skin, a little darker, the lid with a soft shade of its own
    lu, ld = F.lidline(X, 1), F.lidline(X, 0); w0, w1 = F.corners(); inx = ss(w0-2.5, w0+1.5, X)*ss(w1+2.5, w1-.5, X); ey = gs(np.hypot(X/20, (Y-3)/11), 1)*f; mul(ey*(.45+.45*dark), (.90, .82, .83)); lid = ss(-1, .5, Y-lu)*ss(9, 2.5, Y-lu)*inx*f; mul(lid*(.45+.45*fem*k.get('shadow', .7)), (.80, .68, .66)); un = gs(np.hypot((X+3)/13, (Y+11)/5.), 1)*f; mul(un*(.30+.75*age), (.88, .83, .90)); mul(gs(np.hypot((X-w0+.5)/2.6, (Y-ld)/3.2), 1)*f, (1.0, .72, .68))
    out_ = ss(w0, w1, X); ln = np.maximum(np.exp(-np.maximum(Y-lu, 0)/(.55+1.0*out_*(.5+.5*fem)))*(Y > lu-1.2), np.exp(-np.maximum(ld-Y, 0)/.7)*(Y < ld+.8)*.42*out_)*inx*f; mul(ln*k.get('liner', .75+.25*fem), (.16, .12, .12)); wet = ss(.2, -.6, np.maximum(Y-lu, ld-Y))*inx*f; C += (V(.30, .125, .10)*(.5+.6*lum)-C)*(wet*.8)[..., None]
    # lips: full colour in the middle, soft at the border, deeper toward the seam
    m, u, d = F.mouthline(x), F.lipup(x), F.lipdn(x); w = c['mouthw']; e = .75+.3*np.clip(n3, -1, 1); sd = np.maximum(y-u, d-y); lip = ss(.55*e, -1.5*e, sd)*ss(w+1.0, w-2.2, x)*(z > 50); up = y > m; L = V(*k['lip']); body = np.where(up, .84+.06*ss(0, 1, (y-m)/np.maximum(u-m, .5)), 1.02+.10*gs(np.hypot(x/11, (y-(m+d)*.5)/3.6), 1)); lc = L*body[..., None]*(1+.06*n2[..., None]); C += (lc-C)*(lip*k.get('lipa', .86))[..., None]
    mul(gs(np.maximum(sd, 0)/1.3, 1)*(sd > -.4)*ss(w+2, w-3, x)*(z > 50)*(1-lip)*.6, (1.03, .97, .95)); seam = gs((y-m)/1.0, 1)*ss(w+1.5, w-2, x)*(z > 50); mul(seam, (.55, .40, .40)); mul(gs(np.hypot((x-w-.6)/2.8, (y-m-c['corner']*.6)/2.6), 1)*(z > 45)*.55, (.72, .60, .58)); mul(gs((y-d+3.2)/3.2, 1)*gs(x/15, 1)*(z > 50)*.45, (.88, .82, .81))
    H = np.zeros(P.shape[:-1]); ll = np.sin(P[..., 0]*4.2+1.6*n2+2.4*noise(P*V(1, .15, 0), 1.9)); H += lip*(.040*ll+.03*n3)+(1-lip)*(.035*noise(P, 1.9, 3)+.025*noise(P, 1.0, 5)+.035*n3)*ss(-20, 20, z); mul(lip*np.clip(-ll, 0, 1)*.22, (.86, .82, .82))
    # nostrils, folds
    nq = length((np.stack([x, y, z], -1)-F.nos)/V(2.7*c['nosew'], 3.5, 5.0)); C += (tone*V(.16, .07, .06)-C)*(ss(1.16, .80, nq)*.95)[..., None]; fx = 19+(-34-y)*.46; fold = gs((x-fx-.4)/2.2, 1)*ss(my-8, my+7, y)*ss(-31, -41, y)*f; mul(fold*(.14+.45*age), (.88, .81, .79)); H -= fold*(.03+.22*age)
    # age, lightly: forehead lines, crow's feet, lines under the eyes, neck
    wob = 1.6*noise(P*V(1, .2, 0), 14.)+.7*noise(P, 6.); fl = sum(gs((y-yy-wob*1.6-2.0*gs(x/30, 1))/.9, 1) for yy in (39, 48, 57))*gs(x/36, 1)*f; H -= fl*.20*max(age-.3, 0); mul(fl*max(age-.3, 0)*.35, (.88, .82, .82))
    A = np.arctan2(Y+1, X-9); rr = np.hypot(X-9, Y+1); cf = np.clip(np.cos(A*8+n2*1.2), 0, 1)**5*gs(A, .7)*ss(9, 13, rr)*ss(25, 15, rr)*f; H -= cf*.17*age; mul(cf*age*.25, (.88, .80, .79)); ul = sum(gs((Y+o+.013*X*X+wob*.3)/.7, 1) for o in (8.2, 11.4))*gs(X/12, 1)*f; H -= ul*.09*(.25+age); nr = sum(gs((y-yy+x*x*.004-wob)/1.2, 1) for yy in (-134, -160)); H -= nr*.18*(.2+age); mul(nr*.25, (.92, .87, .86)); cr = gs((Y-lu-4.0-1.2*c['crease']-c['creasey'])/.8, 1)*inx*f*min(c['crease'], 1); mul(cr*.45, (.72, .60, .59))
    # freckles, moles
    q = k.get('freckle', 0)
    if q: s = np.clip(noise(P, 1.5, 3)*1.0+noise(P, 2.6, 5)*.8-.62+.30*(gs(np.hypot((x-26)/34, (y+22)/22), 1)), 0, .5)*2; mul(s*f*q*(.15+gs(np.hypot((x-22)/36, (y+18)/26), 1))*(1-lip), (.72, .56, .47))
    for mx, my_, r in k.get('moles', ()): mul(1.4*gs(np.hypot(P[..., 0]-mx, y-my_)/r, 1)*(z > 20), (.34, .25, .22))
    st = k.get('stubble', 0); hc = V(*k['hair']); br = 0
    if st: br = beardmask(F, P)*(1-lip); C += (hc*1.1+tone*.30-C)*(br**1.5*k.get('full', 0)*(.85+.15*np.clip(n3, -1, 1)))[..., None]; mul(br*st*.8, (.76, .77, .82)); C += (hc*.7+tone*.10-C)*np.clip(smp(I['stub'])*1.1*st*(1-lip), 0, .7)[..., None]
    # brows: a soft shade of their own, then every hair
    B = k['brow']; bx = (x-B.get('x0', 11.5))/B.get('len', 43); _, by, th = browline(F, B, np.clip(bx, 0, 1)); soft = ss(1.35, .10, np.abs(y-by)/np.maximum(th, .4))*ss(-.06, .42, bx)*ss(1.04, .80, bx)*f; bc = V(*k['browc']); C += (bc*.9+tone*.16-C)*(soft*B.get('ink', .42))[..., None]; C += (bc*.8+tone*.03-C)*np.clip(smp(I['brow'])*1.35*B.get('hairs', 1.), 0, .86)[..., None]
    if 'scalp' in k:                                          # the scalp under the hair, and a hairline made of hairs
        sc = np.clip(k['scalp'](P), 0, 1); hs_ = noise(P*V(1, .22, .5), .9, 1)+.6*noise(P*V(1, .3, .6), 2.2, 2); C += (hc*(.80+.30*hs_[..., None])+tone*.02-C)*(ss(.55, 1.0, sc)*.98)[..., None]; C += (hc*.9+tone*.03-C)*np.clip(smp(I['line'])*1.6, 0, .92)[..., None]; mul(ss(.0, .7, sc)*(1-ss(.55, 1, sc))*.6, (.74, .70, .70)); sc = ss(.35, .9, sc)
    else: sc = 0*x
    H = H*(1-sc); gloss = np.clip(.33+.20*(gs(np.hypot(x/24, (y-40)/22), 1)+ns+ck*.3+gs(np.hypot(x/8, (y+8)/18), 1))*f-.20*br*st+.24*lip*k.get('gloss', .6)+.5*wet-.30*sc, 0, 1); pore = np.clip(.45+.55*(ck+ns+fh*.5)-lip-ey*.6-sc, 0, 1)
    return np.clip(C, .002, .95), H, gloss, pore

def maps(F, V_, T, k):
    P = raster(V_, T, uv(V_)).astype(np.float64); C, H, g, po = paint(F, P, k); H = gaussian_filter(H, .6)
    du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); su = np.clip(length(du), .08, 1.2); sv = np.clip(length(dv), .08, 1.2); nx = -np.gradient(H, axis=1)/su; ny = -np.gradient(H, axis=0)/sv; en = lambda a: np.clip(127.5+a*150, 0, 255)
    col = np.power(C, 1/2.2)*255; r = np.random.default_rng(1).random(C.shape)-.5; return np.clip(col+r*.8, 0, 255).astype(np.uint8)[::-1], np.stack([en(nx), en(ny), g*255], -1).astype(np.uint8)[::-1]
