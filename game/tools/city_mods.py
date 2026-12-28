"""The model kit: facade panels with real reveals and frames, and every prop. Modules are small meshes; the game stamps them at load.

Vertex: position, normal, uv, material, colour, tinted by the instance or not. Materials below 15 are the painted surfaces in
city_tex.py; the special ones are listed here. A panel is 3.3 m wide and 3.4 m tall, the wall face is z = 0 and it is cut inwards.
"""
import math, numpy as np
from city_tex import INDEX as T
WALL, PANE, SHOP, BLADE, BOARD, GLOW, GLOWP, TICK = 15, 20, 24, 21, 22, 23, 25, 26     # WALL takes the facade's own surface; GLOW follows the lamp, GLOWP is a paper shade
W, H, G = 3.3, 3.4, 4.4
DARK, IRON, PALE, BRASS = (.16, .17, .18), (.24, .26, .28), (.86, .84, .80), (.62, .46, .24)

class M:
    def __init__(s): s.v = []; s.t = []
    def quad(s, a, b, c, d, mat, col=(1, 1, 1), tint=0, uv=None, n=None):
        """counter-clockwise seen from outside"""
        a, b, c, d = [np.array(q, float) for q in (a, b, c, d)]
        if n is None: n = np.cross(b-a, d-a) if np.linalg.norm(np.cross(b-a, d-a)) > 1e-9 else np.cross(c-b, d-b); n = n/np.linalg.norm(n)
        k = len(s.v); uv = uv or [(0, 0)]*4; nn = n if isinstance(n, list) else [n]*4
        for p, q, m in zip((a, b, c, d), uv, nn): s.v.append((*p, *m, *q, mat, *col, tint))
        s.t += [(k, k+1, k+2), (k, k+2, k+3)]; return s
    def rect(s, x0, y0, x1, y1, z, mat, col=(1, 1, 1), tint=0, uv=None): return s.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), mat, col, tint, uv)
    def box(s, x0, y0, z0, x1, y1, z1, mat, col=(1, 1, 1), tint=0, skip=''):
        P = lambda i, j, k: ((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])
        for f, q in (('f', ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1))), ('b', ((1, 0, 0), (0, 0, 0), (0, 1, 0), (1, 1, 0))), ('r', ((1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1))), ('l', ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0))), ('t', ((0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0))), ('d', ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)))):
            if f not in skip: s.quad(*[P(*c) for c in q], mat, col, tint)
        return s
    def cyl(s, x, y0, z, r0, y1, r1, n, mat, col=(1, 1, 1), tint=0, cap='t', uv=False, sweep=1.0):
        A = [i/n*2*math.pi*sweep for i in range(n+1)]; sl = (r0-r1)/max(1e-6, abs(y1-y0))
        for i in range(n):
            a, b = A[i], A[i+1]; p = lambda q, r, y: (x+math.sin(q)*r, y, z+math.cos(q)*r); m = lambda q: np.array((math.sin(q), sl, math.cos(q)))/math.hypot(1, sl)
            s.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1), mat, col, tint, [(i/n, 0), ((i+1)/n, 0), ((i+1)/n, 1), (i/n, 1)] if uv else None, [m(a), m(b), m(b), m(a)])
            for f, r, y in (('t', r1, y1), ('d', r0, y0)):
                if f in cap and r > .01 and i % 2 == 0 and sweep == 1: q = [p(A[i], r, y), p(A[i+1], r, y), p(A[min(n, i+2)], r, y), (x, y, z)]; s.quad(*(q if f == 't' else q[::-1]), mat, col, tint, n=np.array((0, 1. if f == 't' else -1., 0)))
        return s
    def tube(s, pts, r, n, mat, col=(1, 1, 1), tint=0):
        """a round bar through points"""
        pts = [np.array(p, float) for p in pts]; rings = []
        for i, p in enumerate(pts):
            d = pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]; d /= np.linalg.norm(d); u = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); rings.append([(p+(u*math.cos(k/n*2*math.pi)+w*math.sin(k/n*2*math.pi))*r, u*math.cos(k/n*2*math.pi)+w*math.sin(k/n*2*math.pi)) for k in range(n)])
        for a, b in zip(rings, rings[1:]):
            for k in range(n): q = (k+1) % n; s.quad(a[q][0], b[q][0], b[k][0], a[k][0], mat, col, tint, None, [a[q][1], b[q][1], b[k][1], a[k][1]])
        return s
    def pane(s, x0, y0, x1, y1, z, kind=PANE, h=H): return s.rect(x0, y0, x1, y1, z, kind, uv=[((x)/W+.5, y/h) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
    def wall(s, holes, h=H, d=.26, mat=WALL, x0=-W/2, x1=W/2, reveal=None):
        """the wall face around holes (x0, y0, x1, y1), sorted left to right and not overlapping in x, with their reveals"""
        x = x0
        for a, b, c, e in holes:
            if a > x+1e-6: s.rect(x, 0, a, h, 0, mat, tint=1)
            if b > 0: s.rect(a, 0, c, b, 0, mat, tint=1)
            if e < h: s.rect(a, e, c, h, 0, mat, tint=1)
            m = reveal or mat; s.quad((a, b, 0), (a, b, -d), (a, e, -d), (a, e, 0), m, (.9, .9, .9), 1); s.quad((c, b, -d), (c, b, 0), (c, e, 0), (c, e, -d), m, (.9, .9, .9), 1); s.quad((a, e, 0), (a, e, -d), (c, e, -d), (c, e, 0), m, (.8, .8, .8), 1); b > 0 and s.quad((a, b, -d), (a, b, 0), (c, b, 0), (c, b, -d), T['trim'], (.9, .9, .9), 1); x = c
        if x1 > x+1e-6: s.rect(x, 0, x1, h, 0, mat, tint=1)
        return s
    def sash(s, a, b, c, e, z, nx, ny, t=.05, col=DARK, kind=PANE, h=H, mat=None):
        """glass with a frame and glazing bars, set at depth z"""
        m = T['metal'] if mat is None else mat; s.pane(a, b, c, e, z, kind, h); f = z+.045
        for x in [a+t/2+(c-a-t)*i/nx for i in range(nx+1)]: s.box(x-t/2, b, z, x+t/2, e, f, m, col, 0, 'bdt')
        for y in [b+t/2+(e-b-t)*i/ny for i in range(ny+1)]: s.rect(a, y-t/2, c, y+t/2, f-.004, m, col); s.quad((a, y+t/2, f), (c, y+t/2, f), (c, y+t/2, z), (a, y+t/2, z), m, col)
        return s
    def surround(s, a, b, c, e, t=.13, d=.06, mat=None, col=(1.18, 1.16, 1.12), sill=.16):
        m = T['trim'] if mat is None else mat; s.box(a-t, b, 0, a, e, d, m, col, 1, 'brdt'); s.quad((a, b, d), (a, b, 0), (a, e, 0), (a, e, d), m, col, 1); s.box(c, b, 0, c+t, e, d, m, col, 1, 'bldt'); s.quad((c, b, 0), (c, b, d), (c, e, d), (c, e, 0), m, col, 1)
        s.box(a-t-.05, e, 0, c+t+.05, e+t*1.3, d+.05, m, col, 1, 'b'); sill and s.box(a-t-.04, b-.11, 0, c+t+.04, b, sill, m, col, 1, 'b'); return s

PANELS, PROPS = {}, {}
def panel(f): PANELS[f.__name__[2:]] = f; return f
def prop(f): PROPS[f.__name__[2:]] = f; return f

# ---------------------------------------------------------------- facade panels
@panel
def p_old_a(m):
    a, b, c, e = -.6, .92, .6, 2.62; m.wall([(a, b, c, e)]).sash(a, b, c, e, -.26, 2, 3).surround(a, b, c, e)
    for x in (a-.14-.56, c+.14):
        m.box(x, b, .02, x+.56, e, .075, T['wood'], (.62, .80, .80), 0, 'b')
        for y in (b+.12, b+.92): m.rect(x+.07, y, x+.49, y+.66, .082, T['wood'], (.40, .54, .55))
@panel
def p_old_b(m):
    q = [(-1.02, .95, -.22, 2.55), (.22, .95, 1.02, 2.55)]; m.wall(q)
    for a, b, c, e in q: m.sash(a, b, c, e, -.26, 1, 2)
    m.surround(-1.02, .95, -.22, 2.55, .10); m.surround(.22, .95, 1.02, 2.55, .10); m.box(-1.32, 2.86, 0, 1.32, 3.0, .10, T['trim'], (1.1, 1.08, 1.05), 1, 'b')
@panel
def p_old_c(m): a, b, c, e = -.72, .06, .72, 2.55; m.wall([(a, b, c, e)]).sash(a, b, c, e, -.26, 2, 3).surround(a, b, c, e, .12, .05, sill=.08)
@panel
def p_old_blank(m): m.rect(-W/2, 0, W/2, H, 0, WALL, tint=1); m.box(-.42, 1.5, 0, .42, 2.2, .05, T['metal'], IRON, 0, 'b'); [m.rect(-.36, 1.58+i*.14, .36, 1.66+i*.14, .056, T['metal'], DARK) for i in range(4)]
@panel
def p_mid_a(m):
    a, b, c, e = -1.2, .95, 1.2, 2.7; m.wall([(a, b, c, e)], d=.24).sash(a, b, c, e, -.24, 3, 2, .055); m.box(-1.32, .80, 0, 1.32, .95, .13, T['trim'], (1.12, 1.1, 1.06), 1, 'b'); m.box(-1.32, 2.7, 0, 1.32, 2.95, .07, T['trim'], (1.12, 1.1, 1.06), 1, 'b')
    for x in (-1.0, -.34, .34): m.box(x, .18, 0, x+.6, .68, .04, WALL, (.8, .8, .8), 1, 'b')
@panel
def p_mid_b(m):                                                                # a bay window standing out of the wall
    d, a, c, b, e = .55, -1.15, 1.15, .62, 2.86; k = .35; m.wall([(a, b, c, e)], d=.02); I, col = T['metal'], IRON
    for p, q in (((a, 0), (a+k, d)), ((a+k, d), (c-k, d)), ((c-k, d), (c, 0))):
        m.quad((p[0], b+.35, p[1]), (q[0], b+.35, q[1]), (q[0], e-.1, q[1]), (p[0], e-.1, p[1]), PANE, uv=[(p[0]/W+.5, (b+.35)/H), (q[0]/W+.5, (b+.35)/H), (q[0]/W+.5, (e-.1)/H), (p[0]/W+.5, (e-.1)/H)])
        m.quad((p[0], b, p[1]), (q[0], b, q[1]), (q[0], b+.35, q[1]), (p[0], b+.35, p[1]), T['panel'], (.8, .84, .86), 1); m.quad((p[0], e-.1, p[1]), (q[0], e-.1, q[1]), (q[0], e+.12, q[1]), (p[0], e+.12, p[1]), T['trim'], (1.1, 1.1, 1.1), 1)
    for x, z in ((a+k, d), (c-k, d), (0, d+.01)): m.box(x-.04, b, z-.03, x+.04, e, z+.035, I, DARK, 0, 'dtb')
    for y, f in ((b, -1), (e+.12, 1)): q = [(a, y, 0), (a+k, y, d), (c-k, y, d), (c, y, 0)]; m.quad(*(q if f > 0 else q[::-1]), T['trim'], (.9, .9, .9), 1)
@panel
def p_mid_c(m):
    q = [(-1.25, .5, -.35, 2.75), (.35, .5, 1.25, 2.75)]; m.wall(q, d=.30)
    for a, b, c, e in q: m.sash(a, b, c, e, -.30, 1, 3, .05)
    m.box(-.2, 0, 0, .2, H, .14, T['trim'], (1.05, 1.05, 1.05), 1, 'bdt'); m.box(-W/2, 3.12, 0, W/2, H, .10, T['trim'], (1.1, 1.08, 1.05), 1, 'blr')
@panel
def p_mid_blank(m): m.rect(-W/2, 0, W/2, H, 0, WALL, tint=1); m.box(-W/2, 3.12, 0, W/2, H, .10, T['trim'], (1.1, 1.08, 1.05), 1, 'blr'); m.box(-.7, .5, 0, .7, 2.6, .05, WALL, (.86, .86, .86), 1, 'b')
@panel
def p_slab_a(m): a, b, c, e = -W/2, .95, W/2, 2.8; m.wall([(a, b, c, e)], d=.42); m.sash(a, b, c, e, -.42, 3, 1, .06); m.box(a, .72, 0, c, .95, .20, T['concrete'], (1.1, 1.1, 1.1), 1, 'blr'); m.box(a, 2.8, 0, c, 3.0, .12, T['concrete'], (1.05, 1.05, 1.05), 1, 'blr')
@panel
def p_slab_b(m):
    a, b, c, e = -1.28, .55, 1.28, 2.95; m.wall([(a, b, c, e)], d=.2); m.sash(a, b, c, e, -.2, 2, 1, .06); t, d = .12, .40; k = T['panel']
    m.box(a-t, b-t, 0, a, e+t, d, k, (1.15, 1.15, 1.15), 1, 'b'); m.box(c, b-t, 0, c+t, e+t, d, k, (1.15, 1.15, 1.15), 1, 'b'); m.box(a, e, 0, c, e+t, d, k, (1.15, 1.15, 1.15), 1, 'blr'); m.box(a, b-t, 0, c, b, d, k, (1.15, 1.15, 1.15), 1, 'blr')
@panel
def p_slab_blank(m): m.rect(-W/2, 0, W/2, H, 0, WALL, tint=1); [m.box(x, 0, 0, x+.16, H, .16, T['concrete'], (1.05, 1.05, 1.05), 1, 'bdt') for x in (-1.3, -.6, .1, .8)]
@panel
def p_glass_a(m):
    m.rect(-W/2, 0, W/2, .55, 0, T['panel'], (.75, .8, .84), 1); z = -.05; m.pane(-W/2, .55, W/2, H, z); m.quad((-W/2, .55, z), (-W/2, .55, 0), (W/2, .55, 0), (W/2, .55, z), T['metal'], IRON)
    for x in (-W/2, 0): m.box(x-.035+(.035 if x < 0 else 0), 0, z, x+.035+(.035 if x < 0 else 0), H, .20, T['metal'], (.42, .46, .50), 0, 'bdt')
    m.box(-W/2, 2.35, z, W/2, 2.41, .05, T['metal'], IRON, 0, 'blr'); m.box(-W/2, .5, 0, W/2, .58, .12, T['metal'], (.42, .46, .50), 0, 'blr')
@panel
def p_glass_b(m):
    m.rect(-W/2, 0, W/2, .4, 0, T['panel'], (.7, .74, .78), 1); z = -.12; m.pane(-W/2, .4, W/2, H, z); m.quad((-W/2, .4, z), (-W/2, .4, 0), (W/2, .4, 0), (W/2, .4, z), T['metal'], IRON); m.box(-W/2, 0, 0, -W/2+.3, H, .32, T['panel'], (1.1, 1.12, 1.15), 1, 'bdt')
    for y in (2.3, 2.6, 2.9): m.box(-W/2+.3, y, 0, W/2, y+.05, .26, T['metal'], (.42, .46, .50), 0, 'blr')
    m.box(.12, .4, z, .19, H, -.02, T['metal'], IRON, 0, 'bdt')
@panel
def p_shop_a(m):
    a, b, c, e = -1.36, .55, 1.36, 2.75; m.wall([(a, 0, c, 3.25)], G, .34, reveal=T['wood']); z = -.34; m.sash(a, b, c, e, z, 3, 1, .06, (.20, .24, .24), SHOP, G); m.pane(a, e+.06, c, 3.25, z, SHOP, G); m.box(a, 0, z, c, b, z+.14, T['wood'], (.36, .52, .52), 0, 'blrd'); m.box(a, e, z, c, e+.07, z+.10, T['wood'], (.30, .42, .42), 0, 'blr')
    for x in (a-.24, c+.02): m.box(x, 0, 0, x+.22, 3.4, .11, T['trim'], (1.05, 1.03, 1.0), 1, 'bd')
    m.box(-W/2, 3.4, 0, W/2, 3.62, .16, T['trim'], (1.1, 1.08, 1.05), 1, 'blr')
@panel
def p_shop_b(m):
    m.wall([(-1.3, 0, -.25, 2.6), (.15, .8, 1.3, 2.6)], G, .30, reveal=T['wood']); m.rect(-1.3, 0, -.25, 2.6, -.30, T['wood'], (.42, .30, .24)); m.pane(-1.12, 1.15, -.43, 2.35, -.285, SHOP, G); m.sash(.15, .8, 1.3, 2.6, -.30, 2, 2, .05, DARK, SHOP, G); m.box(-1.45, 0, 0, -.1, .14, .42, T['trim'], (1, 1, 1), 1, 'b'); m.surround(-1.3, .14, -.25, 2.6, .13, .06, sill=0); m.surround(.15, .8, 1.3, 2.6, .11, .05); m.box(-.36, 1.15, -.30, -.30, 1.35, -.22, T['metal'], BRASS)
    m.box(-W/2, 3.4, 0, W/2, 3.62, .16, T['trim'], (1.1, 1.08, 1.05), 1, 'blr')
@panel
def p_shop_shut(m):
    a, c = -1.36, 1.36; m.wall([(a, 0, c, 3.0)], G, .22); n = 15
    for i in range(n): y = 3.0*i/n; k = 3.0/n; m.quad((a, y, -.20), (c, y, -.20), (c, y+k*.8, -.15), (a, y+k*.8, -.15), T['metal'], (.50, .56, .56)); m.quad((a, y+k*.8, -.15), (c, y+k*.8, -.15), (c, y+k, -.20), (a, y+k, -.20), T['metal'], (.50, .56, .56))
    m.box(a, 3.0, -.05, c, 3.36, .16, T['metal'], (.42, .46, .46), 0, 'b'); m.box(-W/2, 3.4, 0, W/2, 3.62, .16, T['trim'], (1.1, 1.08, 1.05), 1, 'blr')
@panel
def p_lobby(m):
    m.wall([(-1.5, 0, 1.5, 3.75)], G, .5, T['panel']); m.sash(-1.5, 0, 1.5, 3.75, -.5, 3, 2, .06, IRON, SHOP, G); m.box(-1.65, 3.75, 0, 1.65, 3.95, .55, T['metal'], (.4, .44, .48), 0, 'blr')
@panel
def p_base(m):
    m.rect(-W/2, 0, W/2, G, 0, WALL, tint=1); m.box(-W/2, 0, 0, W/2, .75, .10, T['cut'], (1, 1, 1), 1, 'blrd'); m.box(-W/2, 3.4, 0, W/2, 3.62, .16, T['trim'], (1.1, 1.08, 1.05), 1, 'blr'); a, b, c, e = -.5, 1.5, .5, 2.5; m.pane(a, b, c, e, .02, PANE, G); m.surround(a, b, c, e, .10, .06, sill=.10); [m.box(x-.015, b, .05, x+.015, e, .08, T['metal'], DARK, 0, 'bdt') for x in (-.3, -.1, .1, .3)]

def loggia(m, d=1.15):
    """a balcony cut into the building: side walls, floor, ceiling, and a glazed door at the back"""
    a, b, c, e = -1.52, .02, 1.52, 2.92; m.wall([(a, b, c, e)], d=d); z = -d; x0, x1, y1 = -1.05, .75, 2.45; m.rect(a, b, x0, e, z, WALL, (.86, .86, .86), 1); m.rect(x1, b, c, e, z, WALL, (.86, .86, .86), 1); m.rect(x0, y1, x1, e, z, WALL, (.86, .86, .86), 1)
    m.sash(x0, .06, x1, y1, z+.02, 2, 1, .07); m.box(a-.13, -.10, 0, c+.13, .06, .10, T['trim'], (1.12, 1.1, 1.06), 1, 'b'); m.box(1.05, 1.9, z, 1.35, 2.15, z+.12, T['metal'], IRON, 0, 'b')
@panel
def p_log_a(m):                                                                # solid front, plants on the rail
    loggia(m); m.box(-1.52, .06, -.02, 1.52, .92, .07, T['panel'], (1.05, 1.08, 1.1), 1, 'b'); m.box(-1.56, .92, -.06, 1.56, 1.0, .12, T['trim'], (1.1, 1.1, 1.08), 1, 'b'); m.box(-1.1, 1.0, -.10, -.1, 1.18, .08, T['wood'], (.55, .42, .32), 0, 'b')
    for i, x in enumerate((-.95, -.62, -.30)): bush(m, x, 1.22, 0, .20, 4, i+7)
@panel
def p_log_b(m):                                                                # iron bars, washing, an air unit
    loggia(m); I = T['metal']; m.box(-1.52, .94, .0, 1.52, 1.0, .05, I, DARK); m.box(-1.52, .10, .01, 1.52, .14, .04, I, DARK, 0, 'b'); [m.box(x-.012, .14, .012, x+.012, .94, .036, I, DARK, 0, 'bdt') for x in np.linspace(-1.42, 1.42, 15)]
    m.box(.80, .06, -.62, 1.45, .62, -.22, I, (.62, .66, .66), 0, 'bd'); m.rect(.90, .16, 1.34, .54, -.215, I, DARK); m.tube([(-1.5, 2.25, -.30), (0, 2.18, -.30), (1.5, 2.25, -.30)], .008, 3, I, DARK)
    for x, w, h, c in ((-1.15, .42, .75, (.95, .92, .85)), (-.62, .34, .55, (.70, .30, .24)), (-.18, .46, .85, (.30, .46, .52)), (.42, .36, .60, (.86, .62, .34))): m.quad((x, 2.21-h, -.27), (x+w, 2.21-h, -.27), (x+w, 2.21, -.30), (x, 2.21, -.30), T['cloth'], c); m.quad((x+w, 2.21-h, -.28), (x, 2.21-h, -.28), (x, 2.21, -.31), (x+w, 2.21, -.31), T['cloth'], c)
def airbox(m, x, y):
    I = T['metal']; m.box(x-.40, y, .06, x+.40, y+.56, .42, I, (.66, .68, .66), 0, 'b'); m.rect(x-.32, y+.08, x+.12, y+.48, .424, I, DARK); [m.box(x-.32, y+.12+i*.09, .424, x+.12, y+.14+i*.09, .436, I, IRON, 0, 'bd') for i in range(4)]
    for q in (-.34, .30): m.box(x+q, y-.10, 0, x+q+.04, y, .40, I, DARK, 0, 'b')
    m.tube([(x+.40, y+.2, .2), (x+.52, y+.15, .08), (x+.52, 0, .06)], .025, 4, I, PALE)
@panel
def p_old_ac(m): a, b, c, e = -1.05, .95, .25, 2.6; m.wall([(a, b, c, e)]).sash(a, b, c, e, -.26, 2, 2).surround(a, b, c, e); airbox(m, .92, .62)
@panel
def p_mid_ac(m): a, b, c, e = -1.2, .95, 1.2, 2.7; m.wall([(a, b, c, e)], d=.24).sash(a, b, c, e, -.24, 2, 2, .055); m.box(-1.32, .80, 0, 1.32, .95, .13, T['trim'], (1.12, 1.1, 1.06), 1, 'b'); m.box(-1.32, 2.7, 0, 1.32, 2.95, .07, T['trim'], (1.12, 1.1, 1.06), 1, 'b'); airbox(m, .35, .14)
@panel
def p_pipes(m):                                                                # a service bay: pipes, a duct and a cable tray up the whole wall
    m.rect(-W/2, 0, W/2, H, 0, WALL, (.92, .92, .92), 1); I = T['metal']
    for x, k, c in ((-1.05, .09, (.52, .54, .54)), (-.78, .06, (.42, .30, .24)), (.95, .11, (.52, .54, .54))): m.cyl(x, 0, k+.07, k, H, k, 7, I, c, cap=''); [m.box(x-k-.03, y, 0, x+k+.03, y+.06, k*2+.09, I, IRON, 0, 'b') for y in (.5, 2.2)]
    m.box(-.35, 0, 0, .45, H, .34, I, (.56, .58, .58), 0, 'bdt'); m.box(-.40, 1.60, 0, .50, 1.70, .38, I, IRON, 0, 'b'); m.box(1.25, 0, .02, 1.42, H, .10, I, DARK, 0, 'bdt')
@panel
def p_louvre(m):                                                               # a plant floor
    I = T['metal']; m.wall([(-W/2, .25, W/2, 3.15)], d=.45, reveal=I); m.rect(-W/2, .25, W/2, 3.15, -.45, I, DARK)
    for i in range(11): y = .30+i*.26; m.quad((-W/2, y, .02), (W/2, y, .02), (W/2, y+.20, -.20), (-W/2, y+.20, -.20), I, (.46, .50, .52)); m.quad((-W/2, y+.20, -.21), (W/2, y+.20, -.21), (W/2, y, .01), (-W/2, y, .01), I, (.3, .32, .34))
    for x in (-W/2, 0): m.box(x-(.05 if x == 0 else 0), .25, -.2, x+.05, 3.15, .06, I, IRON, 0, 'bdt')

# ---------------------------------------------------------------- props. Those stamped with a size are drawn in a unit box
@prop
def m_railing(m):
    I = T['metal']; m.box(-.5, .93, .94, .5, 1, 1, I, DARK); m.box(-.5, .06, .955, .5, .11, .985, I, DARK, 0, 'b'); [m.box(x-.006, .1, .96, x+.006, .94, .98, I, DARK, 0, 'bdt') for x in np.linspace(-.48, .48, 13)]
    for x in (-.5, .49): m.box(x, .93, 0, x+.01, 1, .96, I, DARK, 0, 'fb'); m.box(x, .06, 0, x+.01, .11, .96, I, DARK, 0, 'fb'); [m.box(x, .1, z-.01, x+.01, .94, z+.01, I, DARK, 0, 'dt') for z in (.2, .4, .6, .8)]
@prop
def m_awning(m):
    n = 6; z = lambda i: i/n
    for i in range(n): x0, x1 = -.5+i/n, -.5+(i+1)/n; c = (1, 1, 1) if i % 2 else (1.7, 1.62, 1.5); m.quad((x0, -.30, 1), (x1, -.30, 1), (x1, 0, .02), (x0, 0, .02), T['cloth'], c, 1); m.quad((x1, -.31, 1), (x0, -.31, 1), (x0, -.01, .02), (x1, -.01, .02), T['cloth'], (c[0]*.8, c[1]*.8, c[2]*.8), 1); m.quad((x0+.01, -.50, 1.005), (x1-.01, -.50, 1.005), (x1, -.30, 1), (x0, -.30, 1), T['cloth'], c, 1)
    for x in (-.5, .5): m.tube([(x, -.32, .98), (x, -.32, .02)], .012, 4, T['metal'], DARK); s = 1 if x > 0 else -1; q = [(x, -.30, 1), (x, -.01, .02), (x, -.30, .02), (x, -.30, .5)]; m.quad(*(q[::-1] if s > 0 else q), T['cloth'], (1, 1, 1), 1, n=np.array((float(s), 0, 0)))
@prop
def m_board(m): m.box(-.5, 0, 0, .5, 1, .86, T['metal'], DARK, 0, 'bf'); m.rect(-.5, 0, .5, 1, .86, T['metal'], DARK); m.rect(-.49, .03, .49, .97, 1.0, BOARD, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
@prop
def m_blade(m):
    m.box(-.36, 0, 0, .36, 1, 1, T['metal'], DARK); 
    for s in (-1, 1): q = [(s*.5, .01, .02), (s*.5, .01, .98), (s*.5, .99, .98), (s*.5, .99, .02)]; u = [(0, 0), (1, 0), (1, 1), (0, 1)]; q, u = (q, u) if s < 0 else ([q[1], q[0], q[3], q[2]], u); m.quad(*q, BLADE, uv=u)
    for y in (.08, .92): m.box(-.12, y-.012, -.16, .12, y+.012, 0, T['metal'], IRON, 0, 'fb')
@prop
def m_pots(m):
    for x, k in ((-.34, 1), (.1, .8), (.42, 1.1)): m.cyl(x, 0, 0, .10*k, .24*k, .14*k, 8, T['trim'], (.70, .42, .30)); bush(m, x, .30*k, 0, .24*k, 5, int(x*100))
def leaves(m, at, r, n, size, R, col, up=.35):
    """single pointed leaves on a round crown, each folded along its middle; seen from outside only"""
    at, r = np.array(at, float), np.array(r, float)
    for i in range(n):
        d = R.randn(3); d[1] = abs(d[1])*1.1-.35; d /= np.linalg.norm(d); b = at+d*r*(.74+.30*R.rand()); g = R.randn(3)*.8+d*.55+np.array((0, -.35, 0)); g /= np.linalg.norm(g); nn = d+R.randn(3)*.38+np.array((0, up, 0)); nn -= g*(nn@g); nn /= max(1e-6, np.linalg.norm(nn)); s = np.cross(g, nn); L = size*(.75+.6*R.rand()); W = L*(.24+.10*R.rand())
        c = tuple(np.array(col)*(.45+.75*R.rand())*(.55+.45*(d[1]+.5))); q = [b, b+g*L*.42+s*W-nn*L*.05, b+g*L, b+g*L*.42-s*W-nn*L*.05]; q = q if np.cross(q[1]-q[0], q[2]-q[0])@nn > 0 else q[::-1]; e = nn*.55+d*.6; m.quad(*[tuple(k) for k in q], T['leaf'], c, 0, n=e/np.linalg.norm(e))
def clump(m, at, r, col, n=7, k=4):
    """the dark inside of a crown: a lumpy ball that keeps the sky from showing between the leaves"""
    at = np.array(at, float); r = np.array(r, float); P = lambda i, j: tuple(at+r*np.array((math.sin(i/n*6.2832)*math.sin(j/k*3.1416), math.cos(j/k*3.1416), math.cos(i/n*6.2832)*math.sin(j/k*3.1416)))*(1+.16*math.sin(i*2.4+j*1.7)*(0 < j < k)))
    for i in range(n):
        for j in range(k): a = (P(i, j+1), P(i+1, j+1), P(i+1, j), P(i, j)); c = np.mean([np.array(q) for q in a], 0)-at; m.quad(*a, T['leaf'], col, 0, n=c/max(1e-6, np.linalg.norm(c)))
def bush(m, x, y, z, r, n, seed, col=(.55, .80, .50)):
    """a small plant: a dark middle and a coat of pointed leaves"""
    R = np.random.RandomState(abs(seed)+3); clump(m, (x, y+r*.25, z), (r*.72, r*.62, r*.72), tuple(np.array(col)*.30), 6, 3); leaves(m, (x, y+r*.25, z), (r*.95, r*.9, r*.95), n*9, r*.62, R, tuple(np.array(col)*.85))
@prop
def m_pipe(m): m.cyl(0, 0, 0, .07, 1, .07, 6, T['metal'], (.50, .52, .52), cap=''); [m.box(-.10, y, -.16, .10, y+.008, .09, T['metal'], IRON, 0, 'b') for y in (.05, .3, .55, .8)]
@prop
def m_lantern(m):
    pr = [(-.32, .16), (-.22, .26), (0, .31), (.22, .26), (.32, .16)]
    for (y0, r0), (y1, r1) in zip(pr, pr[1:]): m.cyl(0, y0, 0, r0, y1, r1, 10, GLOWP, cap='', uv=True)
    m.cyl(0, .32, 0, .17, .38, .12, 8, T['wood'], (.3, .2, .15)); m.cyl(0, -.38, 0, .12, -.32, .17, 8, T['wood'], (.3, .2, .15), cap='d'); m.tube([(0, .38, 0), (0, .66, 0)], .012, 4, T['metal'], DARK); m.tube([(0, -.38, 0), (0, -.62, 0)], .02, 4, T['cloth'], (.8, .25, .16))
@prop
def m_stringlamp(m): m.cyl(0, .02, 0, .22, .16, .05, 8, T['metal'], (.30, .42, .42), cap=''); m.cyl(0, .16, 0, .05, .02, .21, 8, T['metal'], PALE, cap=''); m.cyl(0, -.10, 0, .05, .06, .09, 7, GLOW, cap='d'); m.tube([(0, .16, 0), (0, .5, 0)], .012, 4, T['metal'], DARK)
@prop
def m_tram(m):
    for x in (-.3, .3): m.box(x-.05, -.55, -.12, x+.05, .06, .12, T['metal'], IRON)
    m.box(-.55, -.62, -.55, .55, -.50, .55, T['metal'], IRON); m.box(-.55, -2.9, -.55, .55, -2.78, .55, T['metal'], IRON); [m.quad(*[(x*ca+z*sa, y, -x*sa+z*ca) for x, y, z in ((-.42, -2.74, .44), (.42, -2.74, .44), (.42, -.66, .44), (-.42, -.66, .44))], GLOWP, uv=[(-.05, 0), (-.95, 0), (-.95, 1), (-.05, 1)]) for ca, sa in ((1, 0), (0, 1), (-1, 0), (0, -1))]
    for y in (-2.86, -.62): m.box(-.60, y, -.60, .60, y+.10, .60, T['metal'], BRASS, 0, '')
    for x in (-.5, .5): [m.box(x-.035, -2.8, z-.035, x+.035, -.6, z+.035, T['metal'], DARK, 0, 'dt') for z in (-.5, .5)]
    for y in (-2.28, -1.12): m.box(-.51, y, -.51, .51, y+.035, .51, T['metal'], DARK, 0, 'td')
@prop
def m_lamppost(m):
    I = T['metal']; m.cyl(0, 0, 0, .20, .28, .15, 8, I, IRON); m.cyl(0, .28, 0, .085, 4.0, .06, 8, I, IRON, cap=''); m.cyl(0, .9, 0, .11, 1.0, .11, 8, I, BRASS); m.cyl(0, 4.0, 0, .10, 4.1, .26, 8, I, IRON, cap='t'); m.cyl(0, 4.1, 0, .17, 4.56, .23, 8, GLOWP, cap='', uv=True); m.cyl(0, 4.56, 0, .32, 4.78, .05, 8, I, IRON, cap='td'); [m.box(x*.22-.012, 4.1, z*.22-.012, x*.22+.012, 4.58, z*.22+.012, I, DARK, 0, 'dt') for x, z in ((1, 0), (-1, 0), (0, 1), (0, -1))]
@prop
def m_vending(m):
    m.box(-.55, 0, 0, .55, 2.0, .80, T['metal'], (.50, .62, .64), 0, 'b'); m.rect(-.46, .82, .30, 1.86, .81, GLOW, (.20, .22, .22)); m.box(-.50, .78, .80, .34, .82, .86, T['metal'], IRON, 0, 'b'); m.box(-.50, 1.86, .80, .34, 1.92, .88, T['metal'], IRON, 0, 'b'); m.rect(.36, 1.2, .49, 1.5, .81, GLOW, (.8, .8, .8)); m.box(-.4, .3, .80, .4, .5, .83, T['metal'], DARK, 0, 'b')
    for j in range(3):
        for i in range(5): m.cyl(-.38+i*.15, .88+j*.33, .84, .045, 1.10+j*.33, .035, 5, T['trim'], [(.8, .35, .25), (.3, .6, .6), (.85, .7, .35)][(i+j) % 3], cap='')
@prop
def m_door(m): m.box(-.55, 0, 0, .55, 2.15, .06, T['trim'], (.8, .8, .8), 0, 'b'); m.rect(-.46, .02, .46, 2.06, .065, T['metal'], (.34, .46, .46)); m.box(.30, 1.0, .06, .36, 1.12, .12, T['metal'], BRASS)
@prop
def m_bulkhead(m): m.box(-.18, -.05, 0, .18, .17, .06, T['metal'], IRON, 0, 'b'); m.cyl(0, -.06, .12, .09, .10, .09, 7, GLOW, cap='td'); m.box(-.2, .13, 0, .2, .17, .28, T['metal'], IRON)
@prop
def m_cable(m): m.tube([(-.5, 0, 0), (.5, 0, 0)], .022, 4, T['metal'], DARK); m.tube([(-.5, -.02, 0), (-.25, -.13, 0), (0, -.17, 0), (.25, -.13, 0), (.5, -.02, 0)], .012, 3, T['metal'], DARK)
@prop
def m_vent(m): m.box(-.42, 0, -.42, .42, .28, .42, T['metal'], (.56, .58, .58), 0, 'd'); m.cyl(0, .28, 0, .26, .62, .26, 9, T['metal'], (.60, .62, .62), cap=''); m.cyl(0, .62, 0, .45, .9, .10, 9, T['metal'], (.60, .62, .62), cap='td')
@prop
def m_tank(m):
    for x in (-.34, .34): [m.box(x-.03, 0, z-.03, x+.03, .30, z+.03, T['metal'], IRON, 0, 'dt') for z in (-.34, .34)]
    m.box(-.45, .28, -.45, .45, .31, .45, T['wood'], (.6, .55, .5)); m.cyl(0, .31, 0, .46, .82, .44, 14, T['wood'], (.95, .82, .70), cap=''); m.cyl(0, .82, 0, .49, 1.0, .04, 14, T['metal'], (.42, .48, .48), cap='d'); [m.cyl(0, y, 0, .468, y+.012, .468, 14, T['metal'], DARK, cap='') for y in (.40, .54, .68)]; m.tube([(.48, .02, 0), (.48, .85, 0)], .012, 4, T['metal'], IRON)
@prop
def m_chiller(m):
    m.box(-.5, .06, -.5, .5, 1, .5, T['metal'], (.62, .66, .66), 0, 'd'); m.cyl(0, 1.0, 0, .32, 1.04, .32, 10, T['metal'], DARK); [m.rect(-.44, .16+i*.13, .44, .24+i*.13, .506, T['metal'], DARK) for i in range(6)]
    for x in (-.4, .4): m.box(x-.05, 0, -.45, x+.05, .06, .45, T['metal'], DARK, 0, 'dt')
@prop
def m_planter(m): m.box(-.5, 0, -.5, .5, .85, .5, T['wood'], (.62, .56, .50), 0, 'd'); [bushx(m, x, 1.0, .0, i) for i, x in enumerate((-.36, -.12, .12, .36))]
def bushx(m, x, y, z, i):                                                      # leaves for the long planter, squeezed so they come out round
    k = M(); bush(k, 0, 0, 0, .55, 6, i*7+1); o = len(m.v); m.v += [(v[0]/3.0+x, v[1]/.55*1.0+y, v[2]/.9+z, *v[3:]) for v in k.v]; m.t += [(a+o, b+o, c+o) for a, b, c in k.t]
@prop
def m_skylight(m): m.box(-.5, 0, -.5, .5, .5, .5, T['trim'], (.8, .8, .8), 0, 'dt'); q = [(-.5, .5, .5), (.5, .5, .5), (.5, 1, 0), (-.5, 1, 0)]; m.quad(*q, SHOP, uv=[(0, .3), (1, .3), (1, .8), (0, .8)]); m.quad((.5, .5, -.5), (-.5, .5, -.5), (-.5, 1, 0), (.5, 1, 0), SHOP, uv=[(0, .3), (1, .3), (1, .8), (0, .8)]); [m.box(x-.01, .5, -.5, x+.01, .53, .5, T['metal'], DARK) for x in (-.5, 0, .5)]
@prop
def m_antenna(m):
    m.cyl(0, 0, 0, .07, 1, .025, 5, T['metal'], IRON, cap=''); m.box(-.2, 0, -.2, .2, .015, .2, T['metal'], IRON, 0, 'd')
    for y, w in ((.55, .5), (.68, .42), (.80, .34), (.9, .24)): m.box(-w, y, -.012, w, y+.004, .012, T['metal'], IRON)
    for x, z in ((.9, .6), (-.9, .5), (0, -1.0)): m.tube([(0, .7, 0), (x, 0, z)], .008, 3, T['metal'], DARK)
@prop
def m_crate(m):
    m.box(-.47, .03, -.47, .47, .97, .47, T['wood'], (.80, .68, .54)); b = (.62, .52, .42)
    for x in (-.5, .40): [m.box(x, 0, z, x+.10, 1, z+.10, T['wood'], b) for z in (-.5, .40)]
    for y in (0, .90): m.box(-.4, y, .44, .4, y+.10, .5, T['wood'], b); m.box(-.4, y, -.5, .4, y+.10, -.44, T['wood'], b); m.box(.44, y, -.4, .5, y+.10, .4, T['wood'], b); m.box(-.5, y, -.4, -.44, y+.10, .4, T['wood'], b)
@prop
def m_barrel(m):
    pr = [(0, .42), (.25, .49), (.5, .5), (.75, .49), (1, .42)]; [m.cyl(0, a, 0, r, b, q, 10, T['wood'], (.75, .60, .46), cap='t' if b == 1 else '') for (a, r), (b, q) in zip(pr, pr[1:])]; [m.cyl(0, y, 0, .503, y+.05, .503, 10, T['metal'], IRON, cap='') for y in (.16, .78)]
@prop
def m_stall(m):
    w = 1.6; m.box(-w, 0, -.55, w, .86, .55, T['wood'], (.70, .56, .44), 0, 'd'); m.box(-w-.06, .86, -.62, w+.06, .95, .66, T['wood'], (.86, .74, .60)); m.quad((-w-.2, 2.35, 1.3), (w+.2, 2.35, 1.3), (w+.2, 2.66, -1.1), (-w-.2, 2.66, -1.1), T['cloth'], (.56, .56, .57), 1); m.quad((w+.2, 2.34, 1.3), (-w-.2, 2.34, 1.3), (-w-.2, 2.65, -1.1), (w+.2, 2.65, -1.1), T['cloth'], (.42, .42, .42), 1)
    for i in range(8): x0 = -w-.2+i*(2*w+.4)/8; x1 = x0+(2*w+.4)/8; m.quad((x0+.02, 2.10, 1.31), (x1-.02, 2.10, 1.31), (x1, 2.36, 1.30), (x0, 2.36, 1.30), T['cloth'], (1.0, .95, .90) if i % 2 else (.60, .60, .60), 1)
    for x in (-w, w): m.box(x-.04, 0, -.95, x+.04, 2.64, -.87, T['wood'], (.5, .4, .3))
    R = np.random.RandomState(2)
    for i, kind in enumerate(('fruit', 'greens', 'fish', 'tins', 'fruit', 'roots')):
        x = -1.35+i*.54; m.box(x-.23, .95, -.36, x+.23, 1.05, .46, T['wood'], (.56, .45, .34), 0, 'd'); goods(m, kind, x, 1.05, .05, R, i); t = .47; m.quad((x-.07, 1.03, t+.02), (x+.07, 1.03, t+.02), (x+.07, 1.13, t), (x-.07, 1.13, t), T['trim'], (1.15, 1.1, .95))
def goods(m, kind, x, y, z, R, i):
    """what a stall sells, in a tray of 44 x 80 cm: every piece has its own size, place and turn"""
    def top(q, mat, c): q = [np.array(k, float) for k in q]; n = np.cross(q[1]-q[0], q[2]-q[0]); m.quad(*[tuple(k) for k in (q if n[1] >= 0 else q[::-1])], mat, c)
    def ball(a, b, h, r, c): m.cyl(a, h-r*.9, b, r*.55, h, r, 6, T['trim'], c, cap=''); m.cyl(a, h, b, r, h+r*.62, r*.72, 6, T['trim'], c, cap=''); m.cyl(a, h+r*.62, b, r*.72, h+r*.9, r*.12, 6, T['trim'], tuple(np.array(c)*.9), cap='')
    if kind == 'fruit':
        base = np.array(((.98, .48, .10), (.72, .10, .10))[i > 2]); m.box(x-.20, y, z-.37, x+.20, y+.015, z+.37, T['cloth'], (.20, .30, .22), 0, 'd')
        for j in range(14): lay = j > 9; a = x+(-.13+.13*(j % 3) if not lay else -.07+.14*(j % 2))+R.uniform(-.02, .02); b = z+(-.27+.18*(j//3) if not lay else -.17+.2*((j-10)//2))+R.uniform(-.025, .025); ball(a, b, y+.06+.085*lay, R.uniform(.052, .070), tuple(base*R.uniform(.72, 1.15)*np.array((1, R.uniform(.85, 1.2), 1))))
    if kind == 'greens':
        for j in range(6): a, b = x-.10+.20*(j % 2)+R.uniform(-.02, .02), z-.25+.25*(j//2)+R.uniform(-.03, .03); m.cyl(a, y, b, .035, y+.09, .06, 5, T['trim'], (.62, .74, .48), cap=''); leaves(m, (a, y+.12, b), (.095, .085, .115), 15, .13, R, (.50, .86, .36) if j % 3 else (.42, .62, .44), .7)
    if kind == 'fish':
        m.box(x-.20, y, z-.37, x+.20, y+.05, z+.37, T['cut'], (1.5, 1.75, 1.9), 0, 'd')
        for j in range(7): a, b, t, L = x+R.uniform(-.03, .03), z-.30+.10*j, R.uniform(-.35, .35)+(3.14 if j % 2 else 0), R.uniform(.13, .17); u, v = np.array((math.cos(t), 0, -math.sin(t))), np.array((math.sin(t), 0, math.cos(t))); o = np.array((a, y+.055, b)); up = np.array((0, .035, 0)); c = ((.62, .72, .78), (.80, .52, .46), (.50, .60, .58))[j % 3]; nose, tail = o+u*L, o-u*L*.72; [top((nose, o+v*w*L*.30, tail, o+up), T['metal'], tuple(np.array(c)*k)) for w, k in ((1, 1.25), (-1, .85))]; top((tail, tail-u*L*.30+v*L*.22, tail-u*L*.18, tail-u*L*.30-v*L*.22), T['metal'], c)
    if kind == 'tins':
        for j in range(11): lay = j > 7; a = x-.11+.22*(j % 2)+R.uniform(-.02, .02) if not lay else x+R.uniform(-.04, .04); b = z-.28+.18*(j//2) if not lay else z-.22+.2*(j-8); q = R.uniform(.05, .066); h = R.uniform(.10, .13); o = y+(.13 if lay else 0); c = ((.72, .16, .12), (.12, .40, .42), (.85, .66, .22), (.22, .24, .40))[j*3 % 4]; m.cyl(a, o, b, q, o+h, q, 7, T['trim'], c, cap=''); m.cyl(a, o+h, b, q*1.04, o+h+.012, q*.96, 7, T['metal'], (.72, .72, .70))
    if kind == 'roots':
        for j in range(9): a, b = x-.13+.13*(j % 3)+R.uniform(-.02, .02), z-.24+.24*(j//3)+R.uniform(-.03, .03); q = R.uniform(.040, .058); c = ((.86, .80, .70), (.50, .16, .26), (.74, .44, .18))[j//3]; ball(a, b, y+.05, q, c); leaves(m, (a, y+.10, b), (.035, .05, .035), 5, .12, R, (.40, .62, .30), .9)
@prop
def m_laundry(m):
    m.cyl(-.5, 0, 0, .012, 1, .012, 5, T['metal'], IRON); m.cyl(.5, 0, 0, .012, 1, .012, 5, T['metal'], IRON); m.tube([(-.5, .97, 0), (.5, .97, 0)], .005, 3, T['metal'], PALE); C = [(1.3, 1.25, 1.15), (.4, .62, .70), (1.2, .55, .40), (1.1, .9, .55), (.55, .55, .75)]
    for i, (x, w, h) in enumerate(((-.40, .13, .55), (-.22, .10, .38), (-.07, .15, .62), (.14, .11, .42), (.31, .14, .50))):
        for f in (1, -1): q = [(x, .97-h, .05*(i % 2)), (x+w, .97-h, .03), (x+w, .97, 0), (x, .97, 0)]; m.quad(*(q if f > 0 else q[::-1]), T['cloth'], C[i])
@prop
def m_arch(m):
    n = 12; f = lambda x: .52+.42*math.sqrt(max(0, 1-(2*x)**2)); X = [-.5*math.cos(i/n*math.pi) for i in range(n+1)]; C = T['cut']
    for a, b in zip(X, X[1:]):
        m.quad((a, f(a), .5), (b, f(b), .5), (b, 1, .5), (a, 1, .5), C); m.quad((b, f(b), -.5), (a, f(a), -.5), (a, 1, -.5), (b, 1, -.5), C); m.quad((a, f(a), -.5), (b, f(b), -.5), (b, f(b), .5), (a, f(a), .5), C, (.85, .85, .85))
        o = .10; ga, gb = (a*1.0, f(a)), (b*1.0, f(b)); m.quad((gb[0], gb[1], -.56), (ga[0], ga[1], -.56), (ga[0], min(1, ga[1]+o), -.56), (gb[0], min(1, gb[1]+o), -.56), T['trim'], (1.05, 1.03, .98)); m.quad((ga[0], ga[1], -.56), (gb[0], gb[1], -.56), (gb[0], gb[1], -.5), (ga[0], ga[1], -.5), T['trim'], (1, 1, 1))
@prop
def m_span(m):
    n = 14; f = lambda x: -1+.90*math.sqrt(max(0, 1-(2*x)**2)); X = [-.5*math.cos(i/n*math.pi) for i in range(n+1)]; C = T['cut']
    for a, b in zip(X, X[1:]): m.quad((a, f(a), .47), (b, f(b), .47), (b, 0, .47), (a, 0, .47), C); m.quad((b, f(b), -.47), (a, f(a), -.47), (a, 0, -.47), (b, 0, -.47), C); m.quad((a, f(a), -.47), (b, f(b), -.47), (b, f(b), .47), (a, f(a), .47), C, (.8, .8, .8)); [m.quad(*[(x, y, z*1.03) for x, y, z in (((a, f(a), .47), (b, f(b), .47), (b, min(0, f(b)+.13), .47), (a, min(0, f(a)+.13), .47)) if s > 0 else ((b, f(b), -.47), (a, f(a), -.47), (a, min(0, f(a)+.13), -.47), (b, min(0, f(b)+.13), -.47)))], T['trim']) for s in (1, -1)]
@prop
def m_grate(m): m.box(-.9, 0, -.6, .9, .02, .6, T['metal'], DARK, 0, 'd'); [m.box(-.82+i*.19, .02, -.52, -.74+i*.19, .035, .52, T['metal'], IRON, 0, 'dfb') for i in range(9)]
@prop
def m_mastpole(m): m.cyl(0, 0, 0, .09, 1, .07, 7, T['metal'], IRON); m.cyl(0, 0, 0, .18, .04, .14, 7, T['metal'], IRON)
@prop
def m_lattice(m):
    I = T['metal']; c = (.52, .56, .58)
    for k in range(3):
        a, b = k/3, (k+1)/3
        for i in range(4): t = i*math.pi/2; R = lambda x, y, z: (x*math.cos(t)+z*math.sin(t), y, -x*math.sin(t)+z*math.cos(t)); m.tube([R(-.5, a, .5), R(.5, b, .5)], .016, 4, I, c); m.tube([R(.5, a, .5), R(-.5, b, .5)], .016, 4, I, c); m.tube([R(-.5, b, .5), R(.5, b, .5)], .020, 4, I, c)
@prop
def m_barge(m):
    P = [(-1.7, -5.2), (1.7, -5.2), (1.7, 3.2), (1.0, 4.7), (0, 5.2), (-1.0, 4.7), (-1.7, 3.2)]; C, n = T['wood'], len(P)
    for i in range(n): a, b = P[i], P[(i+1) % n]; m.quad((b[0]*.86, -.3, b[1]*.95), (a[0]*.86, -.3, a[1]*.95), (a[0], .75, a[1]), (b[0], .75, b[1]), C, (.34, .42, .42)); m.quad((b[0]*1.02, .62, b[1]*1.01), (a[0]*1.02, .62, a[1]*1.01), (a[0]*1.02, .80, a[1]*1.01), (b[0]*1.02, .80, b[1]*1.01), C, (.80, .42, .28)); m.quad((b[0]*1.02, .80, b[1]*1.01), (a[0]*1.02, .80, a[1]*1.01), (a[0]*.92, .80, a[1]*.97), (b[0]*.92, .80, b[1]*.97), C, (.80, .42, .28))
    m.rect(0, 0, 0, 0, 0, C) if False else None; m.quad((-1.65, .74, 3.2), (1.65, .74, 3.2), (1.65, .74, -5.1), (-1.65, .74, -5.1), C, (.72, .62, .50)); m.quad((-1, .74, 4.65), (1, .74, 4.65), (1.65, .74, 3.2), (-1.65, .74, 3.2), C, (.72, .62, .50))
@prop
def m_cabin(m): m.box(-.5, 0, -.5, .5, .9, .5, T['wood'], (.50, .60, .58), 0, 'd'); m.box(-.58, .9, -.56, .58, 1, .56, T['wood'], (.62, .36, .26)); [m.quad(*q, PANE, uv=[(.1, .3), (.9, .3), (.9, .8), (.1, .8)]) for q in (((-.505, .35, -.3), (-.505, .35, .3), (-.505, .75, .3), (-.505, .75, -.3)), ((.505, .35, .3), (.505, .35, -.3), (.505, .75, -.3), (.505, .75, .3)))]
@prop
def m_mastlamp(m):
    I = T['metal']; m.box(-.5, 0, -.5, .5, .06, .5, I, IRON); m.cyl(0, .10, 0, .30, .86, .30, 12, GLOWP, cap='', uv=True); m.box(-.5, .9, -.5, .5, .96, .5, I, IRON); m.cyl(0, .96, 0, .3, 1.1, .05, 8, I, IRON)
    for x in (-.45, .45): [m.box(x-.02, .06, z-.02, x+.02, .9, z+.02, I, DARK, 0, 'dt') for z in (-.45, .45)]
@prop
def m_worklamp(m): m.box(-.35, -.18, -.08, .35, .18, .05, T['metal'], BRASS); m.rect(-.30, -.14, .30, .14, .06, GLOW); m.quad((.30, -.14, -.09), (-.30, -.14, -.09), (-.30, .14, -.09), (.30, .14, -.09), GLOW); m.tube([(0, .18, 0), (0, 2.2, 0)], .015, 4, T['metal'], DARK)
@prop
def m_treebed(m):
    m.box(-.5, 0, -.5, .5, 1, .5, T['cut'], (1, 1, 1), 0, 'dt'); m.box(-.53, .9, -.53, .53, 1.06, .53, T['trim'], (1.05, 1.03, 1), 0, 'dt'); m.quad((-.53, 1.06, .53), (.53, 1.06, .53), (.53, 1.06, -.53), (-.53, 1.06, -.53), T['leaf'], (.42, .5, .34)); sx, sy = 1/3.6, 1/.8; k = M()
    k.tube([(0, .8, 0), (.12, 1.8, .05), (-.05, 2.8, .12), (.1, 3.7, 0)], .15, 6, T['wood'], (.42, .34, .28)); R = np.random.RandomState(12)
    for a in range(5): t = a*1.26; k.tube([(.05, 2.6+a*.2, .05), (math.sin(t)*.9, 3.5+a*.15, math.cos(t)*.9), (math.sin(t)*1.6, 4.0+a*.12, math.cos(t)*1.6)], .06, 4, T['wood'], (.42, .34, .28))
    for i, (cx, cy, cz, cr) in enumerate(((0, 4.9, 0, 1.15), (1.15, 4.25, .35, .95), (-.95, 4.35, .80, .95), (-.70, 4.15, -1.0, .90), (.65, 4.45, -1.05, .90), (.35, 4.05, 1.30, .80))): clump(k, (cx, cy, cz), (cr*.86, cr*.66, cr*.86), (.13, .20, .13)); leaves(k, (cx, cy, cz), (cr*1.05, cr*.86, cr*1.05), int(165*cr*cr)+30, .34, R, (.34, .55, .33) if i != 3 else (.52, .46, .24))
    o = len(m.v); m.v += [(v[0]*sx, v[1]*sy, v[2]*sx, *v[3:]) for v in k.v]; m.t += [(a+o, b+o, c+o) for a, b, c in k.t]
@prop
def m_bench(m): [m.box(-1, .40, z, 1, .46, z+.16, T['wood'], (.74, .60, .48)) for z in (-.28, -.08, .12)]; [m.box(x-.05, 0, -.25, x+.05, .40, .25, T['metal'], IRON, 0, 'dt') for x in (-.8, .8)]

@prop
def m_duct(m):
    I, C = T['metal'], (.60, .64, .64); m.box(-.5, .18, -.36, .5, .92, .36, I, C); [m.box(x-.008, .14, -.42, x+.008, .96, .42, I, (.44, .47, .48)) for x in (-.42, -.21, 0, .21, .42)]; [m.box(x-.01, 0, z-.05, x+.01, .2, z+.05, I, IRON, 0, 'dt') for x in (-.32, .32) for z in (-.28, .28)]
    m.box(.30, .92, -.26, .42, 1.35, .26, I, C, 0, 'd'); [m.rect(.31, .98+i*.08, .41, 1.03+i*.08, .262, I, DARK) for i in range(4)]
@prop
def m_dial(m):                                                                 # a clock with ten hours
    n = 30; A = [i/n*2*math.pi for i in range(n+1)]; P = lambda a, r, z: (math.sin(a)*r, .5+math.cos(a)*r, z); u = [(0, 0)]*4
    for i in range(n):
        a, b = A[i], A[i+1]; m.quad(P(b, .46, .8), P(a, .46, .8), P(a, .46, 1), P(b, .46, 1), T['metal'], IRON); m.quad(P(b, .5, 1), P(a, .5, 1), P(a, .5, 0), P(b, .5, 0), T['metal'], IRON); m.quad(P(a, .46, 1), P(b, .46, 1), P(b, .5, 1), P(a, .5, 1), T['metal'], BRASS, n=np.array((0, 0, 1.)))
        if i % 2 == 0: m.quad((0, .5, .8), P(A[i+2], .465, .8), P(b, .465, .8), P(a, .465, .8), GLOWP, uv=u, n=np.array((0, 0, 1.)))
    def bar(a, r0, r1, w0, w1, z): d = np.array((math.sin(a), math.cos(a))); s = np.array((d[1], -d[0])); q = [d*r0-s*w0, d*r1-s*w1, d*r1+s*w1, d*r0+s*w0]; m.quad(*[(x, .5+y, z) for x, y in q][::-1], T['metal'], (.05, .05, .06), n=np.array((0, 0, 1.)))
    for k in range(10): bar(k/10*2*math.pi, .345 if k % 5 else .30, .435, .010, .014, .86)
    for k in range(50): k % 5 and bar(k/50*2*math.pi, .415, .435, .003, .003, .86)
    bar(2.55, -.07, .25, .014, .009, .92); bar(5.35, -.09, .39, .010, .005, .96)
def smooth(q, n=3):
    """a round line through points"""
    q = [np.array(p, float) for p in q]; out = []
    for i in range(len(q)-1):
        a, b, c, d = q[max(0, i-1)], q[i], q[i+1], q[min(len(q)-1, i+2)]
        for k in range(n): t = k/n; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[q[-1]]
@prop
def m_herons(m):                                                               # two herons of bent glass tube on a sign gate, with their frame, wires and transformers
    I = T['metal']; BODY, LEG, PLUME = (.03, .27, .38), (.40, .085, .05), (.40, .21, .05)
    parts = [(BODY, .030, [(1.22, 1.92), (.80, 2.06), (.62, 2.12), (.50, 2.03), (.52, 1.86), (.67, 1.66), (.66, 1.47), (.48, 1.32), (.18, 1.27), (-.22, 1.15), (-.64, .92), (-.98, .70)]), (BODY, .030, [(.66, 1.47), (.63, 1.22), (.42, 1.0), (.10, .86), (-.32, .79), (-.98, .70)]), (BODY, .022, [(1.22, 1.92), (.78, 1.95), (.55, 1.90)]),
             (PLUME, .020, [(.52, 2.09), (.22, 2.20), (-.04, 2.10)]), (PLUME, .022, [(.34, 1.16), (-.02, .99), (-.52, .84)]), (PLUME, .020, [(.20, 1.06), (-.10, .92), (-.40, .84)]), (LEG, .024, [(.12, .86), (.16, .46), (.10, .04), (.34, .02)]), (LEG, .024, [(0, .84), (-.24, .56), (.02, .36), (.12, .30)])]
    for side in (-1, 1):
        X = lambda x, y, z=0: (side*(3.25-x*1.12), 7.62+y*1.12, z)
        for c, r, q in parts: m.tube([X(*p) for p in smooth([(x, y, 0) for x, y in q])], r, 5, GLOW, c)
        m.cyl(X(.70, 0)[0], X(0, 1.99)[1], 0, .03, X(0, 2.03)[1], .03, 5, GLOW, PLUME)
        for a, b in (((.30, 0), (.40, 1.9)), ((-.55, 0), (-.40, 1.0))): m.tube([X(*a, -.0), X(*b, -.0)], .018, 4, I, DARK)
        for a, b in (((-.62, .55), (.66, .55)), ((-.45, .98), (.64, 1.30))): m.tube([X(*a, 0), X(*b, 0)], .014, 4, I, DARK)
        m.box(side*4.62-.22, 7.62, -.16, side*4.62+.22, 7.98, .16, I, (.42, .46, .46), 0, 'd'); m.tube(smooth([(side*4.62, 7.7, .17), (side*4.3, 7.40, .30), (side*3.9, 7.5, .34), (side*3.4, 7.34, .30)], 4), .018, 4, I, (.05, .05, .06)); m.tube(smooth([(side*4.7, 7.8, 0), (side*5.6, 7.1, .05), (side*5.32, 5.6, .1), (side*5.34, .6, .14)], 4), .022, 4, I, (.05, .05, .06))
        for y in (5.0, 7.3): m.tube([(side*5.1, y, 0), (side*4.0, 6.15, -.02)], .03, 4, I, IRON)
    m.tube(smooth([(-3.4, 7.62, .02), (-1.6, 7.72, .03), (0, 7.66, .03), (1.6, 7.72, .03), (3.4, 7.62, .02)], 5), .016, 4, GLOW, BODY)
@prop
def m_kite(m):
    q = [(0, 1.5, 0), (-.95, .45, 0), (0, -1.7, 0), (.95, .45, 0)]; k = (0, .3, .22); c = T['cloth']
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)): col = (1.5, 1.45, 1.35) if a % 2 else (1, 1, 1); m.quad(k, q[a], q[b], k, c, col, 1, n=np.cross(np.array(q[a])-k, np.array(q[b])-k)/np.linalg.norm(np.cross(np.array(q[a])-k, np.array(q[b])-k))); m.quad(k, q[b], q[a], k, c, col, 1, n=np.cross(np.array(q[b])-k, np.array(q[a])-k)/np.linalg.norm(np.cross(np.array(q[b])-k, np.array(q[a])-k)))
    m.tube([q[1], q[3]], .02, 4, T['wood'], (.3, .24, .18)); m.tube([q[2], (.15, -2.5, .1), (-.2, -3.3, .15), (.1, -4.2, .05)], .012, 3, T['metal'], PALE)
    for y, x in ((-2.4, .13), (-3.1, -.12), (-3.9, 0)): m.quad((x-.22, y-.1, .12), (x+.22, y+.1, .12), (x+.22, y-.12, .12), (x-.22, y+.12, .12), c, (1.4, 1.3, 1.2), 1, n=np.array((0, 0, 1.)))
@prop
def m_glasshouse(m):
    I = T['metal']; m.box(-.5, 0, -.5, .5, .16, .5, T['trim'], (.7, .66, .6), 0, 'd'); h = .74; U = lambda a, b: [(a, .1), (b, .1), (b, .72), (a, .72)]
    m.quad((-.48, .16, .48), (.48, .16, .48), (.48, h, .48), (-.48, h, .48), SHOP, uv=U(.02, .98)); m.quad((.48, .16, -.48), (-.48, .16, -.48), (-.48, h, -.48), (.48, h, -.48), SHOP, uv=U(.02, .98)); m.quad((.48, .16, .48), (.48, .16, -.48), (.48, h, -.48), (.48, h, .48), SHOP, uv=U(.1, .9)); m.quad((-.48, .16, -.48), (-.48, .16, .48), (-.48, h, .48), (-.48, h, -.48), SHOP, uv=U(.1, .9))
    for z in (.48, -.48): a, b, c = (-.48*(1 if z > 0 else -1), h, z), (.48*(1 if z > 0 else -1), h, z), (0, 1, z); m.quad(a, b, c, c, I, (.3, .36, .36))
    m.quad((.5, h, .5), (.5, h, -.5), (0, 1, -.5), (0, 1, .5), PANE, uv=U(.1, .9)); m.quad((-.5, h, -.5), (-.5, h, .5), (0, 1, .5), (0, 1, -.5), PANE, uv=U(.1, .9))
    for x in (-.49, -.25, 0, .25, .49): [m.box(x-.008, .16, z-.01, x+.008, h, z+.01, I, PALE, 0, 'dt') for z in (.485, -.485)]
    for z in (-.49, -.16, .16, .49): [m.box(x-.008, .16, z-.01, x+.008, h, z+.01, I, PALE, 0, 'dt') for x in (.485, -.485)]; m.tube([(-.5, h, z), (0, 1.0, z), (.5, h, z)], .010, 3, I, PALE)

# ---- the newer city, bolted onto the old one
BLACK, STEEL = (.10, .115, .125), (.34, .37, .39)
@prop
def m_strip(m): m.box(-.5, -.05, 0, .5, .05, .07, T['metal'], BLACK, 0, 'bfd'); m.rect(-.499, -.03, .499, .03, .075, GLOW, (.62, .62, .62)); m.quad((-.499, -.05, .01), (.499, -.05, .01), (.499, -.05, .065), (-.499, -.05, .065), GLOW, (.62, .62, .62))
@prop
def m_vstrip(m): m.box(-.09, 0, 0, .09, 1, .08, T['metal'], BLACK, 0, 'bf'); m.rect(-.05, .002, .05, .998, .085, GLOW, (.62, .62, .62))
@prop
def m_bundle(m):
    for z, y, d, r, c in ((-.10, 0, .30, .045, BLACK), (.03, .03, .46, .035, (.16, .13, .12)), (.13, -.01, .38, .028, (.10, .16, .17)), (-.02, -.04, .66, .022, (.30, .12, .08)), (.08, .05, .56, .018, STEEL)): m.tube([(x, y-d*(1-(2*x)**2), z*(1-.5*abs(2*x))) for x in (-.5, -.36, -.2, 0, .2, .36, .5)], r, 5, T['metal'], c)
@prop
def m_riser(m):
    for x, r, c in ((-.16, .05, BLACK), (-.05, .035, (.16, .13, .12)), (.03, .028, (.30, .12, .08)), (.12, .05, (.12, .15, .16))): m.cyl(x, 0, .07, r, 1, r, 5, T['metal'], c, cap='')
    [m.box(-.25, y, 0, .22, y+.006, .14, T['metal'], STEEL, 0, 'b') for y in (.04, .27, .5, .73, .96)]
@prop
def m_pylon(m):                                                                # a leaning black blade that Meridian put up in the middle of other people's yards
    I = T['metal']; m.box(-1.0, 0, -.72, 1.0, .5, .72, T['concrete'], (.62, .66, .68), 0, 'd'); m.box(-.86, .5, -.58, .86, .62, .58, I, STEEL, 0, 'd')
    R = [(-.62, 0), (.08, .32), (.62, 0), (.08, -.32)]; lv = [(.62, 1, 0), (8.2, .72, .10), (14.4, .34, .52), (15.0, .04, .66)]
    P = lambda i, k: (R[i % 4][0]*lv[k][1]+lv[k][2], lv[k][0], R[i % 4][1]*lv[k][1])
    for k in range(3): [m.quad(P(i, k), P(i+1, k), P(i+1, k+1), P(i, k+1), I, BLACK) for i in range(4)]
    for s in (1, -1):                                                          # two bright lines down its long faces
        e = lambda k, u: ((R[1][0]*(1-u)+R[2][0]*u)*lv[k][1]+lv[k][2]+.012, lv[k][0], s*((R[1][1]*(1-u)+R[2][1]*u)*lv[k][1]+.014))
        for k in (0, 1): q = [e(k, .10), e(k, .24), e(k+1, .24), e(k+1, .10)]; m.quad(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), GLOW, (.75, .75, .75))
    for y, w in ((10.4, .95), (11.6, .75), (12.8, .55)): x = .10+(y-8.2)*.068; m.box(x-w, y, -.05, x+w, y+.09, .05, I, STEEL); [m.box(x+s*w-.05, y-.16, -.06, x+s*w+.05, y+.02, .06, GLOW, (.5, .5, .5)) for s in (-1, 1)]
    m.rect(-.5, .20, .5, .30, .725, GLOW, (.30, .30, .30))
    for s in (-1, 1): m.tube([(s*.8, .3, .5*s), (s*1.3, .07, .8*s), (s*2.1, .05, .7*s), (s*2.9, .05, 1.3*s)], .06, 5, I, BLACK); m.tube([(s*.7, .3, -.4*s), (s*1.25, .06, -.7*s), (s*2.4, .05, -.5*s)], .045, 5, I, (.30, .12, .08))
    m.box(-.40, .62, .20, .10, 1.7, .34, I, STEEL, 0, 'd'); m.rect(-.32, 1.25, .02, 1.6, .345, GLOW, (.16, .16, .16))
@prop
def m_ticker(m): m.box(-.5, 0, 0, .5, 1, .9, T['metal'], BLACK, 0, 'bf'); m.rect(-.5, 0, .5, 1, .9, T['metal'], BLACK); m.rect(-.492, .06, .492, .94, 1.0, TICK, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
@prop
def m_charger(m):
    I = T['metal']; m.box(-.30, 0, -.22, .30, .08, .22, T['concrete'], (.7, .7, .7), 0, 'd'); m.box(-.20, .08, -.10, .20, 1.45, .10, I, BLACK, 0, 'dt'); m.quad((-.20, 1.45, .10), (.20, 1.45, .10), (.20, 1.62, -.10), (-.20, 1.62, -.10), I, STEEL); m.quad((.20, 1.45, -.10), (-.20, 1.45, -.10), (-.20, 1.62, -.10), (.20, 1.62, -.10), I, BLACK)
    m.rect(-.155, 1.00, .155, 1.36, .103, I, (.04, .04, .045)); m.rect(-.13, 1.20, .13, 1.33, .106, TICK, (.8, .8, .8), uv=[(0, 0), (.25, 0), (.25, 1), (0, 1)]); [m.rect(-.13, 1.03+k*.05, -.13+.26*(.9, .55, .72)[k], 1.055+k*.05, .106, GLOW, (.34, .34, .34)) for k in range(3)]; m.rect(-.17, .14, -.14, .96, .105, GLOW, (.75, .75, .75)); m.quad((.17, .14, -.105), (.14, .14, -.105), (.14, 1.34, -.105), (.17, 1.34, -.105), GLOW, (.75, .75, .75)); m.tube([(.20, .95, 0), (.34, .8, .03), (.36, .4, .05), (.27, .22, .04), (.24, .5, .08), (.21, .62, .09)], .022, 5, I, (.05, .05, .055))
@prop
def m_dronepad(m):
    I = T['metal']; m.cyl(0, 0, 0, .56, .07, .56, 10, I, BLACK); [m.cyl(math.sin(a)*.42, .07, math.cos(a)*.42, .05, .085, .05, 4, GLOW, (.6, .6, .6)) for a in (0, 1.571, 3.142, 4.712)]; m.box(-.05, -.30, -.70, .05, .02, .2, I, STEEL)
@prop
def m_drone(m):                                                                # asleep on its pad: a flat shell, four ducts and one eye
    I = T['metal']; m.cyl(0, .16, 0, .15, .24, .30, 8, I, STEEL, cap=''); m.cyl(0, .24, 0, .30, .33, .12, 8, I, BLACK)
    for a in (.785, 2.356, 3.927, 5.498): x, z = math.sin(a)*.44, math.cos(a)*.44; m.cyl(x, .20, z, .19, .28, .17, 8, I, BLACK, cap=''); m.cyl(x, .28, z, .13, .20, .15, 8, I, STEEL, cap=''); m.tube([(math.sin(a)*.2, .24, math.cos(a)*.2), (x, .24, z)], .025, 4, I, STEEL); m.tube([(x, .22, z), (math.sin(a)*.40, .085, math.cos(a)*.40)], .012, 3, I, STEEL)
    m.rect(-.06, .20, .06, .25, .315, GLOW, (.9, .9, .9))
@prop
def m_pump(m):                                                                 # keeps the old city from drowning a little more
    I = T['metal']; R = (.44, .20, .13); m.box(-.85, 0, -.5, .85, .22, .5, T['concrete'], (.7, .72, .72), 0, 'd'); m.cyl(-.38, .22, 0, .36, 1.25, .36, 10, I, (.24, .32, .33), cap=''); m.cyl(-.38, 1.25, 0, .36, 1.5, .14, 10, I, (.24, .32, .33)); m.cyl(-.38, .72, 0, .40, .80, .40, 10, I, STEEL, cap='td'); m.box(.10, .22, -.32, .78, 1.02, .32, I, BLACK, 0, 'd'); m.rect(.18, .66, .50, .92, .325, GLOW, (.45, .45, .45)); [m.rect(.56, .40+i*.12, .72, .46+i*.12, .325, I, STEEL) for i in range(4)]
    for x in (-.38, .30): m.tube([(x, .55, -.30), (x, .55, -.72), (x, .85, -.95), (x, .85, -1.75), (x, .4, -2.0), (x, -4.6, -2.0)], .11, 7, I, R); m.box(x-.16, .39, -.62, x+.16, .71, -.56, I, STEEL)
    m.tube([(-.05, .9, .2), (.1, .9, .2)], .05, 5, I, R)
@prop
def m_datamast(m):
    I = T['metal']; L = [(math.sin(a)*.34, math.cos(a)*.34) for a in (0, 2.094, 4.189)]
    for x, z in L: m.tube([(x, 0, z), (x*.45, 8.4, z*.45)], .045, 4, I, BLACK)
    for i in range(7): k = lambda t: 1-.55*t/8.4; a, b = i*1.2, i*1.2+1.2; [m.tube([(L[j][0]*k(a), a, L[j][1]*k(a)), (L[(j+1) % 3][0]*k(b), b, L[(j+1) % 3][1]*k(b))], .018, 3, I, STEEL) for j in range(3)]
    for y, r, a in ((4.3, .52, .3), (5.7, .40, 2.6), (6.9, .32, 4.4)):
        c, s = math.cos(a), math.sin(a); Q = lambda p: (p[0]*c+p[2]*s, p[1]+y, -p[0]*s+p[2]*c); N = 10; A = [i/N*2*math.pi for i in range(N+1)]; F = lambda t, z: Q((math.sin(t)*r, math.cos(t)*r, z))
        for i in range(N): m.quad(F(A[i], .25), F(A[i], .55), F(A[i+1], .55), F(A[i+1], .25), I, STEEL)
        for i in range(0, N, 2): m.quad(Q((0, 0, .55)), F(A[i+2], .55), F(A[i+1], .55), F(A[i], .55), I, (.50, .53, .54)); m.quad(Q((0, 0, .25)), F(A[i], .25), F(A[i+1], .25), F(A[i+2], .25), I, BLACK)
    m.box(-.03, .4, .32, .03, 3.6, .35, GLOW, (.6, .6, .6)); m.cyl(0, 8.4, 0, .07, 8.62, .07, 5, GLOW, (1, .10, .06))

# ---------------------------------------------------------------- light versions for the distance
@prop
def m_lantern_(m): m.cyl(0, -.32, 0, .18, 0, .31, 5, GLOWP, cap='', uv=True); m.cyl(0, 0, 0, .31, .32, .18, 5, GLOWP, cap='', uv=True)
@prop
def m_lamppost_(m): m.cyl(0, 0, 0, .09, 4.1, .07, 3, T['metal'], IRON, cap=''); m.cyl(0, 4.1, 0, .17, 4.56, .23, 4, GLOWP, cap='', uv=True); m.cyl(0, 4.56, 0, .32, 4.78, .05, 4, T['metal'], IRON, cap='')
@prop
def m_awning_(m): m.quad((-.5, -.30, 1), (.5, -.30, 1), (.5, 0, .02), (-.5, 0, .02), T['cloth'], (1.3, 1.28, 1.2), 1); m.quad((.5, -.31, 1), (-.5, -.31, 1), (-.5, -.01, .02), (.5, -.01, .02), T['cloth'], (1, 1, 1), 1); m.quad((-.5, -.50, 1), (.5, -.50, 1), (.5, -.30, 1), (-.5, -.30, 1), T['cloth'], (1.3, 1.28, 1.2), 1)
@prop
def m_tank_(m): m.cyl(0, .1, 0, .44, .82, .44, 7, T['wood'], (.95, .82, .70), cap=''); m.cyl(0, .82, 0, .49, 1.0, .04, 7, T['metal'], (.42, .48, .48), cap='')
@prop
def m_antenna_(m): m.cyl(0, 0, 0, .06, 1, .03, 3, T['metal'], IRON, cap=''); m.box(-.4, .7, -.012, .4, .704, .012, T['metal'], IRON, 0, 'td')
@prop
def m_treebed_(m):
    m.box(-.5, 0, -.5, .5, 1, .5, T['cut'], (1, 1, 1), 0, 'd'); k = M(); k.cyl(0, .8, 0, .16, 3.6, .1, 4, T['wood'], (.42, .34, .28), cap=''); R = np.random.RandomState(12)
    for cx, cy, cz, cr in ((0, 4.8, 0, 1.25), (1.0, 4.3, .4, 1.0), (-.9, 4.3, .7, 1.0), (-.2, 4.2, -1.1, 1.05)): clump(k, (cx, cy, cz), (cr, cr*.8, cr), (.26, .42, .26), 6, 3)
    o = len(m.v); m.v += [(v[0]/3.6, v[1]/.8, v[2]/3.6, *v[3:]) for v in k.v]; m.t += [(a+o, b+o, c+o) for a, b, c in k.t]
@prop
def m_stall_(m): m.box(-1.6, 0, -.55, 1.6, .95, .55, T['wood'], (.70, .56, .44), 0, 'd'); m.quad((-1.8, 2.35, 1.3), (1.8, 2.35, 1.3), (1.8, 2.66, -1.1), (-1.8, 2.66, -1.1), T['cloth'], (.70, .69, .66), 1); m.quad((1.8, 2.34, 1.3), (-1.8, 2.34, 1.3), (-1.8, 2.65, -1.1), (1.8, 2.65, -1.1), T['cloth'], (.42, .42, .42), 1); m.quad((-1.8, 2.10, 1.31), (1.8, 2.10, 1.31), (1.8, 2.36, 1.30), (-1.8, 2.36, 1.30), T['cloth'], (.70, .69, .66), 1)
@prop
def m_chiller_(m): m.box(-.5, 0, -.5, .5, 1, .5, T['metal'], (.56, .60, .60), 0, 'd')
@prop
def m_vending_(m): m.box(-.55, 0, 0, .55, 2.0, .80, T['metal'], (.50, .62, .64), 0, 'bd'); m.rect(-.46, .82, .30, 1.86, .81, GLOW, (.13, .14, .14))
@prop
def m_bulkhead_(m): m.cyl(0, -.06, .12, .09, .10, .09, 4, GLOW, cap='')
FAR = {k: k for k in ('board', 'blade', 'tram', 'mastlamp', 'worklamp', 'arch', 'span', 'lattice', 'barge', 'cabin', 'crate', 'skylight', 'dial', 'kite', 'glasshouse', 'herons', 'strip', 'vstrip', 'pylon', 'ticker', 'dronepad')}
FAR.update({k: k+'_' for k in ('lantern', 'lamppost', 'awning', 'tank', 'antenna', 'treebed', 'stall', 'chiller', 'vending', 'bulkhead')}); FAR['stringlamp'] = 'bulkhead_'; FAR['duct'] = 'chiller_'; FAR['datamast'] = 'antenna_'; FAR['bundle'] = 'cable'

def occlusion(V, F, wall):
    """how open each vertex is, by casting rays against the module itself"""
    P, Nn = V[:, :3], V[:, 3:6]; tri = P[F]; e1, e2 = tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0]; k = 48; g = np.arange(k)+.5; ph = np.arccos(1-2*g/k); th = np.pi*(1+5**.5)*g; D = np.stack([np.cos(th)*np.sin(ph), np.cos(ph), np.sin(th)*np.sin(ph)], -1); cen = P[F].mean(1); push = {}
    for f, c in zip(F, cen): [push.setdefault(i, c) for i in f]
    out = np.ones(len(P))
    for i in range(len(P)):
        n = Nn[i]; w = D@n; d = D[w > .05]; w = w[w > .05]; o = P[i]+n*.03+(push.get(i, P[i])-P[i])*.10; h = np.cross(d[:, None], e2[None]); a = np.einsum('ijk,jk->ij', h, e1); a = np.where(np.abs(a) < 1e-9, 1e9, a); s = o-tri[:, 0]; u = np.einsum('ijk,jk->ij', h, s)/a; q = np.cross(s, e1); v = d@q.T/a; t = np.einsum('jk,jk->j', e2, q)[None]/a; hit = ((u >= 0) & (v >= 0) & (u+v <= 1) & (t > .01) & (t < 1.6)).any(1)
        if wall: hit |= (d[:, 2] < -.05) & (o[2] > 0) & (o[2]/np.maximum(-d[:, 2], 1e-6) < 1.6)
        out[i] = (w*~hit).sum()/w.sum()
    return out
SIZES = dict(tank=(2.7, 4.1, 2.7), chiller=(1.5, 1.15, 1), planter=(3, .55, .9), crate=(1, 1, 1), barrel=(.7, 1, .7), arch=(4.6, 5, 1.2), span=(26, 3, 10), board=(3, .8, .24), blade=(.24, 5, 1.4), railing=(2.8, 1, 1.25), awning=(3, 1, 1.7), laundry=(4.4, 2.1, 1), treebed=(3.6, .8, 3.6), mastlamp=(2.2, 2.6, 2.2), lattice=(4.4, 11.4, 4.4), skylight=(2.8, .5, 2), cabin=(1.9, 1.5, 2.8), duct=(6, .8, .9), dial=(6.4, 6.4, .5), glasshouse=(4, 2.6, 3), strip=(10, 1, 1), vstrip=(1, 14, 1), bundle=(9, 1, 1), riser=(1, 14, 1), ticker=(3.6, .45, .14))
def library():
    out = {}
    for kind, D in (('panel', PANELS), ('prop', PROPS)):
        for name, f in D.items():
            m = M(); f(m); V = np.array(m.v, float); F = np.array(m.t, int); k = np.array(SIZES.get(name.rstrip('_'), (1, 1, 1))) if kind == 'prop' else np.ones(3); S = V.copy(); S[:, :3] *= k; S[:, 3:6] /= k; S[:, 3:6] /= np.linalg.norm(S[:, 3:6], axis=1)[:, None]; lf = V[:, 8] == T['leaf']; ao = np.ones(len(V)); ao[~lf] = occlusion(S[~lf], (np.cumsum(~lf)-1)[F[~lf[F[:, 0]]]], kind == 'panel' or name.rstrip('_') in ('railing', 'awning', 'board', 'pipe', 'vending', 'door', 'bulkhead')); out[name] = dict(kind=kind, v=V, f=F, ao=ao)
    return out
if __name__ == '__main__':
    import time; t = time.time(); L = library(); print(round(time.time()-t, 1), 's', {k: len(v['f']) for k, v in L.items()})
