"""Paints the ward's tileable surfaces and its sign atlas with numpy and Pillow. Every pattern, glyph and shop name is made up here."""
import numpy as np, math, random, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ND
N = 512
# name: metres covered by one repeat, how strongly it is wetted by rain (0..1), base roughness is painted in
SURF = [('pave', 4.0), ('cut', 4.0), ('plaster', 6.0), ('brick', 2.4), ('concrete', 6.8), ('tiles', 2.4), ('roof', 6.0), ('metal', 3.0), ('wood', 2.0), ('cloth', 1.2), ('leaf', 1.6), ('trim', 3.0), ('bed', 3.0), ('panel', 6.8), ('step', 3.0)]
INDEX = {n: i for i, (n, _) in enumerate(SURF)}
RS = np.random.RandomState(5)

def noise(beta=1.0, lo=1, hi=N/2, seed=None, ax=(1, 1)):
    """tileable noise with a 1/f^beta spectrum between lo and hi cycles per tile, scaled to about -1..1"""
    rs = RS if seed is None else np.random.RandomState(seed); f = np.fft.fft2(rs.randn(N, N)); y = np.fft.fftfreq(N)*N; k = np.hypot(y[:, None]*ax[0], y[None]*ax[1]); k[0, 0] = 1
    a = np.where((k >= lo) & (k <= hi), k**-beta, 0); a[0, 0] = 0; o = np.fft.ifft2(f*a).real; return o/(np.abs(o).max()*.55+1e-9)
def blur(a, s): return ND.gaussian_filter(a, s, mode='wrap')
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
Y, X = np.mgrid[0:N, 0:N]/N
def warp(a, amt, seed): dx, dy = noise(1.6, 2, 24, seed)*amt, noise(1.6, 2, 24, seed+1)*amt; return ND.map_coordinates(a, [(Y*N+dy) % N, (X*N+dx) % N], order=1, mode='wrap')

def courses(rows, per, gap, jitter=.0, offset=.5, seed=1, vary=0.0):
    """bricks or slabs: returns distance to the joint (in tile units), a random value per piece, and the height of the row"""
    r = random.Random(seed); hs = [1+vary*(r.random()-.5) for _ in range(rows)]; t = sum(hs); e = np.cumsum([0]+[h/t for h in hs]); row = np.clip(np.searchsorted(e, Y[:, 0], 'right')-1, 0, rows-1); dist = np.ones((N, N)); idv = np.zeros((N, N))
    for j in range(rows):
        m = row == j; n = per if isinstance(per, int) else r.randint(*per); xs = [((i+(offset*(j % 2))+jitter*(r.random()-.5))/n) % 1 for i in range(n)]; xs = sorted(xs); x = X[m]; dx = np.min([np.abs((x-q+.5) % 1-.5) for q in xs], axis=0); dy = np.minimum(Y[m]-e[j], e[j+1]-Y[m]); dist[m] = np.minimum(dx, dy); k = np.searchsorted(xs, x) % n; rv = np.array([r.random() for _ in range(n)]); idv[m] = rv[k]
    return dist, idv
def cells(n, seed, jit=.9):
    r = np.random.RandomState(seed); p = np.array([((i+.5+jit*(r.rand()-.5))/n, (j+.5+jit*(r.rand()-.5))/n) for i in range(n) for j in range(n)]); d1 = np.full((N, N), 9.); d2 = d1.copy(); idx = np.zeros((N, N), int)
    for i, (a, b) in enumerate(p): d = np.hypot((Y-a+.5) % 1-.5, (X-b+.5) % 1-.5); c = d < d1; d2 = np.where(c, d1, np.minimum(d2, d)); d1 = np.where(c, d, d1); idx[c] = i
    return d1, d2, r.rand(n*n)[idx]

def surface(name):
    """returns albedo (N,N,3) around .5, height in centimetres, roughness"""
    n1, n2, fine, mid = noise(1.2, 1, 16, 21), noise(1.0, 4, 64, 22), noise(.4, 40, 256, 23), noise(1.4, 2, 40, 24); g = lambda v, c=(1, 1, 1): np.stack([v*k for k in c], -1)
    if name in ('pave', 'step'):
        d, idv = courses(4 if name == 'pave' else 3, (3, 5) if name == 'pave' else (2, 3), 0, .5, .5, 3, .35); d = warp(d, 3, 31); j = ss(.004, .016, d); chips = ss(.35, .9, n2+fine*.5)*.35; h = j*1.6+(idv-.5)*.55+n2*.10+fine*.05-chips*.3; v = (.40+.16*(idv-.5)+.05*n1+.04*fine)*(.42+.58*j); a = g(v, (1.0, .985, .95)); a[..., 1] += (1-j)*.03*(n1 > 0); r = .62+.16*fine-.10*(idv-.5)-(1-j)*.0; return a, h, r
    if name == 'cut':
        d, idv = courses(5, (3, 4), 0, .35, .5, 9, .3); d = warp(d, 4, 41); j = ss(.004, .022, d); rock = noise(1.3, 3, 90, 42); h = j*2.6+rock*1.0*j+(idv-.5)*.9; v = (.40+.18*(idv-.5)+.07*rock+.04*fine)*(.36+.64*j); a = g(v, (1.0, .97, .90)); moss = ss(.25, 1.0, n1+.7*(1-j)+.3*n2); a = a*(1-moss[..., None]*.65)+np.array([.16, .22, .13])*moss[..., None]*.65; return a, h, .82-.1*rock
    if name == 'plaster':
        cr = np.abs(noise(1.3, 3, 40, 51)); crack = ss(.03, .0, cr)*ss(.2, .8, n1); patch = .75*ss(.66, .88, noise(1.5, 2, 20, 52)); streak = noise(1.0, 2, 60, 53, (1, .12))*.5+.5; h = n2*.18+fine*.05-crack*.5-patch*.55; v = .56+.05*n1+.03*fine-.13*streak*ss(.0, .8, n1+.5)-crack*.12; a = g(v, (1, .985, .96)); br, _ = courses(24, 8, 0, 0, .5, 7); under = g(.38+.1*ss(.002, .008, br), (1.04, .88, .77)); a = a*(1-patch[..., None])+under*patch[..., None]; return a, h, .84+.06*fine
    if name == 'brick':
        d, idv = courses(20, 6, 0, .06, .5, 17); d = warp(d, 1.2, 61); j = ss(.0018, .0062, d); h = j*.75+(idv-.5)*.28+fine*.05; v = (.46+.26*(idv-.5)+.05*n1+.03*fine)*(.40+.60*j); a = g(v, (1.02, .97, .93)); return a, h, .50+.25*(1-j)+.12*(idv-.5)+.05*fine
    if name == 'concrete':
        d, idv = courses(2, 2, 0, 0, 0, 19); j = ss(.0012, .0045, d); board = np.abs((Y*32) % 1-.5)*2; bid = np.random.RandomState(8).rand(32)[(Y*32).astype(int) % 32]; streak = noise(1.0, 2, 80, 71, (1, .08)); hole = np.zeros((N, N))
        for a0 in (.25, .75):
            for b0 in (.125, .375, .625, .875): hole = np.maximum(hole, ss(.009, .006, np.hypot(Y-a0, X-b0)))
        h = j*.9+(bid-.5)*.12+ss(.0, .12, board)*.10+n2*.08-hole*1.2; v = .50+.05*(bid-.5)+.06*n1-.09*ss(.1, 1, streak)+.02*fine-hole*.2; return g(v*(.6+.4*j), (.98, 1, 1.0)), h, .74+.08*fine-.08*ss(.1, 1, streak)
    if name == 'tiles':
        cols, rows = 10, 8; col = (X*cols) % 1; ry = (Y*rows) % 1; rid = np.random.RandomState(4).rand(rows, cols)[(Y*rows).astype(int) % rows, (X*cols).astype(int) % cols]; cap = np.sqrt(np.clip(1-((col-.5)*2.5)**2, 0, 1)); pan = 1-cap; lip = ry; h = cap*4.2+lip*2.2+fine*.10+(rid-.5)*.6; edge = ss(.0, .09, ry)*ss(1, .95, ry); v = (.44+.22*(rid-.5)+.05*n1+.03*fine)*(.45+.55*edge)*(.55+.45*ss(0, .3, cap)); a = g(v, (1, .98, .96)); m = ss(.5, 1.1, n1+.4*n2)[..., None]*.4; return a*(1-m)+np.array([.20, .25, .17])*m, h, .55+.12*rid
    if name == 'roof':
        d, idv = courses(5, 1, 0, .8, .37, 23); seam = ss(.0015, .006, d); pud = ss(.1, .6, noise(1.7, 2, 14, 81)); h = seam*.25+fine*.16*(1-pud)-pud*.5+n1*.2; v = .36+.05*(idv-.5)+.05*n1+.05*fine-.07*pud; return g(v*(.75+.25*seam), (.98, 1, 1.01)), h, .85-.30*pud
    if name == 'metal':
        d, idv = courses(4, 2, 0, 0, .5, 29); j = ss(.001, .005, d); riv = np.zeros((N, N))
        for q in range(16): riv = np.maximum(riv, ss(.0062, .004, np.hypot(((Y*4+.5) % 1-.5)/4-.018, (X-q/16-.03+.5) % 1-.5)))
        rust = ss(.45, 1.0, n1+.45*n2+.4*(1-j)); h = j*.35+riv*.5+n2*.04+rust*.10; v = .46+.05*(idv-.5)+.02*fine; a = g(v*(.6+.4*j)); return a*(1-rust[..., None]*.8)+np.stack([.30+.1*n2, .16+.05*n2, .09+.02*n2], -1)*rust[..., None]*.8, h, .42+.42*rust+.05*fine
    if name == 'wood':
        k = 9; R = np.random.RandomState(6); c = (X*k).astype(int) % k; pid = R.rand(k)[c]; e = np.abs((X*k) % 1-.5)*2; end = R.rand(k)[c]; de = np.minimum(np.abs((Y-end+.5) % 1-.5), np.abs((Y-end-.37*(.6+pid)+.5) % 1-.5)); j = ss(1, .90, e)*ss(.0012, .005, de); part = ((Y-end) % 1 < .37*(.6+pid)); pid = np.where(part, pid, (pid*7.3+.31) % 1)
        flow = warp(noise(.9, 3, 200, 91, (1, .045)), 5, 92); row = (Y*N).astype(int); gr = flow[(row+(end*N).astype(int)) % N, (X*N).astype(int)]; kn = np.zeros((N, N)); ring = np.zeros((N, N))
        for q in range(12): d = np.hypot(((X-R.rand()+.5) % 1-.5)*1.7, ((Y-R.rand()+.5) % 1-.5)); kn = np.maximum(kn, ss(.014, .006, d)); ring += np.sin(d*620)*ss(.045, .012, d)*.5
        nail = np.zeros((N, N))
        for o in (.018, -.018): nail = np.maximum(nail, ss(.0042, .0022, np.hypot(np.abs(e/2/k-.25/k), (Y-end-o+.5) % 1-.5)))
        wear = ss(.2, 1, n1+.4*n2); gr = gr+ring; h = j*.7+gr*.14+(pid-.5)*.2-nail*.2-kn*.15; v = (.38+.20*(pid-.5)+.13*gr+.05*n1)*(.32+.68*j)*(1-.55*kn)*(1-.6*nail); a = g(v, (1.08, .90, .72)); gy = v[..., None]*np.array([.92, .94, .94]); return a*(1-.55*wear[..., None])+gy*.55*wear[..., None], h, .76+.08*gr-.1*kn
    if name == 'cloth':
        weave = np.sin(X*2*np.pi*96)*np.sin(Y*2*np.pi*96); fold = noise(1.6, 1, 8, 95, (.3, 1)); stripe = ss(.46, .5, np.abs((X*4) % 1-.5)*2)*.0+((X*4).astype(int) % 2); v = np.where(stripe > .5, .60, .40)+.04*n1+.02*weave; return g(v), fold*.7+weave*.03, .90+.0*v
    if name == 'leaf':
        d1, d2, i1 = cells(9, 101); a1, b1, i2 = cells(17, 102); c1, e1, i3 = cells(29, 103); top = i1 > .45; h = np.where(top, 2.2-d1*9*2.0, 0)+(1-a1*17)*1.3*i2+(1-c1*29)*.5; v = .05+.17*np.clip(1-a1*13, 0, 1)*(.4+.8*i2)+.10*np.clip(1-c1*22, 0, 1)*i3+np.where(top, .12*np.clip(1-d1*8, 0, 1), 0)
        return np.stack([v*(.55+.25*i2), v*(.95+.1*i3), v*(.42+.12*i1)], -1), h*1.3, .50+.25*i2
    if name == 'trim': d, idv = courses(3, (3, 4), 0, .3, .5, 37, .2); d = warp(d, 1.5, 38); j = ss(.002, .009, d); pit = ss(.35, .9, n2*.6+fine*.7); run = ss(.15, .9, noise(1.0, 2, 80, 72, (1, .08))); lime = ss(.55, 1., noise(1.1, 2, 60, 73, (1, .1)))*.10; moss = ss(.55, 1.3, n1+.6*(1-j)+.3*n2)[..., None]*.45; h = j*1.1-pit*.5+n1*.12+(idv-.5)*.3; v = .50+.13*(idv-.5)+.07*n1+.04*fine-.17*run+lime-.08*pit; a = g(v*(.42+.58*j), (1, .975, .92)); return a*(1-moss)+np.array([.15, .20, .13])*moss, h, .72+.10*fine-.16*run
    if name == 'bed': d1, d2, i1 = cells(11, 111); e = ss(.004, .022, d2-d1); h = e*2.6+(i1-.5)*.8; v = (.28+.2*(i1-.5)+.05*n1)*(.35+.65*e); return g(v, (.9, 1.0, .92)), h, .6+0*v
    if name == 'panel': d, idv = courses(4, 4, 0, 0, 0, 43); j = ss(.0009, .0034, d); brushed = noise(.4, 20, 256, 97, (.06, 1)); h = j*.55+(idv-.5)*.10+n1*.05; v = .48+.05*(idv-.5)+.03*n1+.02*brushed; return g(v*(.45+.55*j), (.98, 1, 1.02)), h, .36+.05*brushed+.10*(idv-.5)+.2*(1-j)

def surfaces(out):
    A, B = [], []
    for i, (name, m) in enumerate(SURF):
        a, h, r = surface(name); px = m*100/N; gx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))/(2*px); gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))/(2*px); k = 1.0; nz = 1/np.sqrt(1+(gx*k)**2+(gy*k)**2); ao = np.clip(1+(h-blur(h, 5))*.22, .45, 1.12)
        A.append(np.clip(np.sqrt(np.clip(a*ao[..., None], 0, 1)), 0, 1)); B.append(np.stack([.5-gx*k*nz*.5, .5-gy*k*nz*.5, np.clip(r, .04, 1)], -1))
    f = lambda q: Image.fromarray((np.clip(np.concatenate(q, 0), 0, 1)*255+.5).astype(np.uint8)); f(A).save(f'{out}/surf_a.webp', quality=82, method=6); f(B).save(f'{out}/surf_n.webp', quality=88, method=6); return f(A), f(B)

# ---------------------------------------------------------------- lettering
ARC = lambda cx, cy, rx, ry, a, b: [(cx+rx*math.cos(math.radians(a+(b-a)*i/14)), cy+ry*math.sin(math.radians(a+(b-a)*i/14))) for i in range(15)]
L = {'A': [[(0, 1), (.5, 0), (1, 1)], [(.2, .64), (.8, .64)]], 'B': [[(0, 0), (0, 1)], [(0, 0), (.5, 0)]+ARC(.5, .24, .38, .24, -90, 90)+[(0, .48)], [(.5, .48)]+ARC(.55, .74, .45, .26, -90, 90)+[(0, 1)]], 'C': [ARC(.55, .5, .55, .5, -50, -310)], 'D': [[(0, 0), (0, 1), (.4, 1)]+ARC(.4, .5, .6, .5, 90, -90)+[(0, 0)]], 'E': [[(.9, 0), (0, 0), (0, 1), (.9, 1)], [(0, .48), (.7, .48)]], 'F': [[(.9, 0), (0, 0), (0, 1)], [(0, .48), (.7, .48)]], 'G': [ARC(.55, .5, .55, .5, -50, -330)+[(1, .55), (.62, .55)]], 'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]], 'I': [[(.5, 0), (.5, 1)]], 'J': [[(.8, 0), (.8, .7)]+ARC(.42, .7, .38, .3, 0, 170)], 'K': [[(0, 0), (0, 1)], [(.95, 0), (0, .58)], [(.32, .4), (1, 1)]], 'L': [[(0, 0), (0, 1), (.85, 1)]], 'M': [[(0, 1), (.06, 0), (.5, .7), (.94, 0), (1, 1)]], 'N': [[(0, 1), (0, 0), (1, 1), (1, 0)]], 'O': [ARC(.5, .5, .5, .5, 0, 360)], 'P': [[(0, 1), (0, 0), (.5, 0)]+ARC(.5, .28, .45, .28, -90, 90)+[(0, .56)]], 'Q': [ARC(.5, .5, .5, .5, 0, 360), [(.6, .7), (1, 1.06)]], 'R': [[(0, 1), (0, 0), (.5, 0)]+ARC(.5, .27, .42, .27, -90, 90)+[(0, .54)], [(.45, .54), (.95, 1)]], 'S': [ARC(.5, .26, .42, .26, -20, -270)+ARC(.5, .75, .45, .25, -90, 160)], 'T': [[(0, 0), (1, 0)], [(.5, 0), (.5, 1)]], 'U': [[(0, 0), (0, .55)]+ARC(.5, .55, .5, .45, 180, 0)+[(1, 0)]], 'V': [[(0, 0), (.5, 1), (1, 0)]], 'W': [[(0, 0), (.22, 1), (.5, .3), (.78, 1), (1, 0)]], 'X': [[(0, 0), (1, 1)], [(1, 0), (0, 1)]], 'Y': [[(0, 0), (.5, .5), (1, 0)], [(.5, .5), (.5, 1)]], 'Z': [[(0, 0), (1, 0), (0, 1), (1, 1)]], '&': [[(1, 1), (.25, .3)]+ARC(.45, .2, .2, .2, 160, 380)+[(.1, .65)]+ARC(.4, .75, .34, .25, 180, 20)+[(.95, .5)]], '-': [[(.2, .5), (.8, .5)]]}
WIDE = {'I': .22, 'M': 1.15, 'W': 1.2, 'E': .8, 'F': .8, 'L': .75, 'J': .8, ' ': .6, 'S': .85, '-': .6, 'T': .9}
NAMES = ['ORU & DAUGHTERS', 'NIGHTMILK', 'SELLA TIDE', 'TWO HERONS', 'VANTER REPAIRS', 'OPEN TILL RAIN', 'MOTHWING TAILOR', 'BRINE & BARLEY', 'LAMP OIL', 'HALF MOON BATHS', 'TIN SPARROW', 'WREN ROOMS', 'EEL COUNTER', 'GLASS MENDED', 'QUIET TEA', 'NINTH DOOR', 'WARM BROTH', 'UMBRELLAS', 'OLD MAPS', 'TOOTH & PEARL', 'LOW TIDE BAR', 'KNIVES KEPT KEEN', 'SOFT BREAD', 'ANSEL CLOCKS']
Q = 3
class Pen:
    """draws neon strokes into three masks: R main tubes, G lit panel, B second colour"""
    def __init__(s, w, h): s.w, s.h = w, h; s.im = [Image.new('L', (w*Q, h*Q)) for _ in range(3)]; s.d = [ImageDraw.Draw(i) for i in s.im]
    def line(s, pts, t, ch=0, v=255):
        p = [(x*Q, y*Q) for x, y in pts]; s.d[ch].line(p, fill=v, width=max(1, int(t*Q)), joint='curve')
        for x, y in (p[0], p[-1]): r = t*Q/2; s.d[ch].ellipse((x-r, y-r, x+r, y+r), fill=v)
    def rect(s, a, b, c, d, ch, v, rad=0): s.d[ch].rounded_rectangle((a*Q, b*Q, c*Q, d*Q), rad*Q, fill=v)
    def frame(s, a, b, c, d, t, ch=0, rad=6): s.d[ch].rounded_rectangle((a*Q, b*Q, c*Q, d*Q), rad*Q, outline=255, width=int(t*Q))
    def text(s, t, x, y, w, h, th, ch=0, v=255):
        ws = [WIDE.get(c, 1)*.72 for c in t]; gap = .26; tot = sum(ws)+gap*(len(t)-1); k = min(h, w/tot); x += (w-tot*k)/2; y += (h-k)/2
        for c, cw in zip(t, ws):
            for st in L.get(c, []): s.line([(x+(px*cw if c != 'I' else cw/2)*k, y+py*k) for px, py in st], min(th, k*.24 if v == 0 or th > 10 else k*.16), ch, v)
            x += (cw+gap)*k
    def done(s): return np.stack([np.asarray(i.resize((s.w, s.h), Image.BOX), float)/255 for i in s.im], -1)
def glyph(r):
    """one letter of the ward's own script: a spine or a bowl, a hook, a bar, sometimes a dot. Not any real alphabet."""
    s = []; k = r.random()
    if k < .45: x = r.choice((.2, .5, .8)); s.append([(x, .06), (x, .94)])
    elif k < .75: a = r.choice((0, 90, 180, 270)); s.append(ARC(.5, .5, .42, .44, a, a+r.choice((200, 250, 290))))
    else: s.append([(.12, .1), (.88, .1), (.5, .5), (.5, .92)])
    for _ in range(r.choice((1, 2, 2))):
        q = r.random(); y = r.choice((.22, .5, .78))
        if q < .3: s.append([(.1, y), (.9, y)])
        elif q < .6: s.append(ARC(r.choice((.3, .7)), y, .24, .20, r.choice((0, 180)), r.choice((180, 360))+90))
        elif q < .8: s.append([(.12, y), (.5, y+.16), (.88, y)])
        else: s.append([(.15, .92), (.85, .92)])
    dot = (r.choice((.12, .88)), r.choice((.12, .88))) if r.random() < .35 else None; return s, dot
def icon(p, k, x, y, s, t, ch):
    A = lambda cx, cy, rx, ry, a, b: [(x+q[0]*s, y+q[1]*s) for q in ARC(cx, cy, rx, ry, a, b)]; T = lambda *q: [(x+a*s, y+b*s) for a, b in q]
    if k == 0: p.line(A(.5, .5, .36, .32, 0, 360), t, ch); p.line(T((.3, .12), (.7, .12)), t, ch); p.line(T((.3, .88), (.7, .88)), t, ch); p.line(T((.5, 0), (.5, .12)), t, ch)          # lantern
    if k == 1: p.line(A(.42, .5, .38, .24, 0, 360), t, ch); p.line(T((.8, .5), (1, .25), (1, .75), (.8, .5)), t, ch)                                                                    # fish
    if k == 2: p.line(A(.5, .5, .42, .42, 60, 300), t, ch); p.line(A(.72, .5, .38, .37, 110, 250), t, ch)                                                                              # moon
    if k == 3: p.line(T((.05, .45), (.95, .45)), t, ch); p.line(A(.5, .45, .42, .42, 0, 180), t, ch); [p.line(T((a, .3), (a+.06, .17), (a-.03, .04)), t*.8, ch) for a in (.32, .5, .68)]   # bowl
    if k == 4: p.line(T((.5, 0), (.95, .4), (.5, 1), (.05, .4), (.5, 0)), t, ch); p.line(T((.05, .4), (.95, .4)), t*.8, ch); p.line(T((.5, 0), (.5, 1)), t*.8, ch)                       # kite
    if k == 5: p.line(A(.5, .3, .26, .26, 0, 360), t, ch); p.line(T((.5, .56), (.5, 1), (.72, 1)), t, ch); p.line(T((.5, .8), (.68, .8)), t, ch)                                         # key
def signs(out):
    S = 2048; atlas = np.zeros((S, S, 3)); r = random.Random(77); bw, bh = 170, 680; pw, ph = 512, 114
    for i in range(24):
        p = Pen(bw, bh); st = i % 4; m = 14; t = 8.5
        if st == 0: p.rect(8, 8, bw-8, bh-8, 1, 70, 10); p.frame(8, 8, bw-8, bh-8, 6, 0, 12); n = r.choice((3, 4)); top = m+6
        elif st == 1: p.rect(8, 8, bw-8, bh-8, 1, 235, 8); n = 4; top = m+6
        elif st == 2: p.frame(8, 8, bw-8, bh-8, 5, 2, 40); n = 3; k = r.randrange(6); icon(p, 0 if i == 6 else k, 38, 34, 94, 7, 2); top = 150
        else: n = 5; top = m; p.line([(14, 14), (14, bh-14)], 6, 2); p.line([(bw-14, 14), (bw-14, bh-14)], 6, 2)
        ch = (bh-top-m-8)/n; g = min(ch*.80, bw-58)
        for j in range(n):
            s, dot = glyph(r); x, y = (bw-g)/2, top+j*ch+(ch-g)/2
            for q in s: p.line([(x+a*g, y+b*g) for a, b in q], t if st != 1 else 13, 0)
            if dot: p.line([(x+dot[0]*g, y+dot[1]*g), (x+dot[0]*g+.1, y+dot[1]*g)], 13, 0)
        a = p.done(); u, v = (i % 12)*bw, (i//12)*bh; atlas[v:v+bh, u:u+bw] = a
    for i in range(24):
        p = Pen(pw, ph); st = i % 3
        if i == 3:                                                                 # the first sign a player sees: letters of doubled tube on a dark panel, over water
            p.rect(4, 4, pw-4, ph-4, 1, 24, 4); p.frame(6, 6, pw-6, ph-6, 3, 2, 5); p.text(NAMES[i], 30, 16, pw-60, 60, 11.5, 0); p.text(NAMES[i], 30, 16, pw-60, 60, 5, 0, 0)
            for q, y in enumerate((88, 98)): p.line([(26+q*22+x*4, y+2.6*math.sin(x*.42+q*2)) for x in range(116-q*11)], 3, 2)
        elif st == 0: p.rect(5, 5, pw-5, ph-5, 1, 215, 8); p.text(NAMES[i], 24, 26, pw-48, ph-52, 10, 0)
        elif st == 1: p.frame(5, 5, pw-5, ph-5, 4, 2, 14); icon(p, i//3 % 6, 22, 24, 66, 6, 2); p.text(NAMES[i], 108, 28, pw-134, ph-56, 9, 0)
        else:
            p.rect(5, 5, pw-5, ph-5, 1, 60, 6); g = ph-66
            for j in range(3): s, dot = glyph(r); x = 22+j*(g+12); [p.line([(x+a*g, 32+b*g) for a, b in q], 7, 2) for q in s]
            p.text(NAMES[i], 30+3*(g+12), 30, pw-60-3*(g+12), ph-60, 9, 0)
        a = p.done(); u, v = (i % 4)*pw, 1360+(i//4)*ph; atlas[v:v+ph, u:u+pw] = a
    halo = np.stack([ND.gaussian_filter(atlas[..., 0], 5), atlas[..., 1]*0, ND.gaussian_filter(atlas[..., 2], 5)], -1); atlas = np.clip(np.maximum(atlas, halo*1.1), 0, 1)
    im = Image.fromarray((atlas*255+.5).astype(np.uint8)); im.save(f'{out}/signs.webp', quality=86, method=6); return im
if __name__ == '__main__':
    import sys; o = sys.argv[1]; os.makedirs(o, exist_ok=True); a, b = surfaces(o); s = signs(o); sheet = Image.new('RGB', (5*300, 3*300))
    for i in range(len(SURF)): sheet.paste(a.crop((0, i*N, N, i*N+N)).resize((296, 296)), ((i % 5)*300, (i//5)*300))
    sheet.save(f'{o}/sheet.png'); s.resize((1024, 1024)).save(f'{o}/signs.png'); print({f: os.path.getsize(f'{o}/{f}')//1024 for f in os.listdir(o)})
