"""Building blocks for Lantern Ward: the collection of solids, facades, props and lamps that city_ward.py fills in.

Units are metres, y is up, yaw 0 faces +z. A frame with yaw a has x axis (cos a, 0, -sin a) and z axis (sin a, 0, cos a),
which is the same convention as src/engine/solid.js.
"""
import math, random

AMBER, CORAL, CYAN, WARM = (1, .55, .20), (1, .34, .26), (.25, .85, .95), (1, .72, .38)
KINDS = ['street', 'building', 'ledge', 'sign', 'post', 'canopy', 'bridge', 'rail', 'water', 'crate']


class Frame:
    """A position and a yaw. at(x, y, z) turns local metres into world metres."""
    def __init__(s, x, y, z, a=0.0): s.o, s.a, s.c, s.s = (x, y, z), a, math.cos(a), math.sin(a)
    def at(s, x, y, z): return (s.o[0]+x*s.c+z*s.s, s.o[1]+y, s.o[2]-x*s.s+z*s.c)
    def dir(s, x, z): return (x*s.c+z*s.s, 0.0, -x*s.s+z*s.c)
    def sub(s, x, y, z, a=0.0): return Frame(*s.at(x, y, z), s.a+a)


class Ward:
    def __init__(s, seed=11):
        s.r = random.Random(seed); s.solids = []; s.facades = []; s.props = []; s.lamps = []; s.blocks = []; s.surfs = []
        s.perches = []; s.patrols = []; s.encounters = []; s.vents = []; s.grid = {}

    # ---- solids. mat names the look of its faces, None means something else draws it (a prop or a facade)
    def obox(s, f, x0, y0, z0, x1, y1, z1, kind, block=-1, mat=None, tint=(1, 1, 1), faces='all', **k):
        c = f.at((x0+x1)/2, (y0+y1)/2, (z0+z1)/2); h = (abs(x1-x0)/2, abs(y1-y0)/2, abs(z1-z0)/2)
        b = dict(c=c, h=h, yaw=f.a, kind=kind, block=block, mat=mat, tint=tint, faces=faces, id=len(s.solids), **k); s.solids.append(b)
        ex = abs(f.c)*h[0]+abs(f.s)*h[2]; ez = abs(f.s)*h[0]+abs(f.c)*h[2]; b['aabb'] = (c[0]-ex, c[1]-h[1], c[2]-ez, c[0]+ex, c[1]+h[1], c[2]+ez)
        for i in range(int((c[0]-ex)//12), int((c[0]+ex)//12)+1):
            for j in range(int((c[2]-ez)//12), int((c[2]+ez)//12)+1): s.grid.setdefault((i, j), []).append(b)
        return b
    def box(s, x0, y0, z0, x1, y1, z1, kind, block=-1, mat=None, **k): return s.obox(Frame(0, 0, 0), min(x0, x1), y0, min(z0, z1), max(x0, x1), y1, max(z0, z1), kind, block, mat, **k)

    # ---- light. gain and r have the same meaning as in src/render/light.js
    def lamp(s, p, color, r, gain, kind, block, n=(0, -1, 0), size=(.3, .3, .3)):
        l = dict(id=len(s.lamps), p=tuple(p), n=tuple(n), color=color, r=r, gain=gain, kind=kind, block=block, size=size); s.lamps.append(l); return l
    def prop(s, mod, f, block=-1, scale=(1, 1, 1), tint=(1, 1, 1), lamp=None, seed=None, **k):
        p = dict(mod=mod, p=f.o, yaw=f.a, scale=scale, tint=tint, block=block, lamp=-1 if lamp is None else lamp['id'], seed=s.r.randrange(256) if seed is None else seed, **k); s.props.append(p); return p

    # ---- questions about the world so far
    def inside(s, p, e=.0, skip=None):
        for b in s.grid.get((int(p[0]//12), int(p[2]//12)), ()):
            if b is skip: continue
            wx, wz = p[0]-b['c'][0], p[2]-b['c'][2]; c, q = math.cos(b['yaw']), math.sin(b['yaw'])
            if abs(wx*c-wz*q) < b['h'][0]+e and abs(p[1]-b['c'][1]) < b['h'][1]+e and abs(wx*q+wz*c) < b['h'][2]+e: return b
        return None
    def top(s, x, z, y=400.0):
        """(height, box) of the highest solid top at or below y over the point, or None"""
        best = None
        for b in s.grid.get((int(x//12), int(z//12)), ()):
            wx, wz = x-b['c'][0], z-b['c'][2]; c, q = math.cos(b['yaw']), math.sin(b['yaw'])
            if abs(wx*c-wz*q) <= b['h'][0] and abs(wx*q+wz*c) <= b['h'][2]:
                t = b['c'][1]+b['h'][1]
                if t <= y+1e-6 and (best is None or t > best[0]): best = (t, b)
        return best
    def free(s, x, y, z, r=.6, h=1.9):
        """room for someone standing with feet at y"""
        for i in range(8):
            a = i*math.pi/4
            for q in (.25, .5, 1.0):
                if s.inside((x+math.cos(a)*r, y+.1+h*q*.95, z+math.sin(a)*r)): return False
        return s.inside((x, y+h/2, z)) is None
    def ground(s, x, z, y):
        t = s.top(x, z, y+.3)
        return t[0] if t and y-t[0] < 1.2 else None
