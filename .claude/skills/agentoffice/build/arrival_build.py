"""The arrival: the plaza in front of the tower, and the lobby. Built in Blender (as a Python module), light baked, exported.

Usage: nice -n 10 python build/arrival_build.py preview <dir> [views]     a few camera pictures with Cycles
       nice -n 10 python build/arrival_build.py bake [--fast]             writes app/assets/arrival/*
                                                    --geometry            only writes the shapes again, with the light of the last bake
Same axes and same helpers as office_build.py: Blender is Z-up, the page gets (x, z, -y). The lift stands exactly where it stands on every
floor (opening at x = 2.6 in the wall y = 0), so one cabin fits here too. The tower above, the city, cars and water are made in the page.
"""
import sys, os, json, math, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import office_build as B
from office_build import bpy, bmesh, np, Vector, Matrix, Euler, box, tube, cyl, lathe, cushion, collide, leaf, pot, monstera, armchair, rnd
OUT = os.path.join(B.OUT, 'arrival'); CACHE = os.environ.get('OFFICE_BAKE_CACHE', '/tmp'); THREADS = int(os.environ.get('THREADS', 2))
C, EX = 4.0, B.EX                                   # middle of the building, middle of the lift
X0, X1, DEEP, H = C-14, C+14, 18.0, 8.4             # the hall inside
T0, T1, TF = C-17, C+17, 21.0                       # the tower's edges above it
PX0, PX1, PY1 = -44.0, 52.0, 79.0                   # the ground that carries baked light
STREET = (60.0, 74.0)
LMAX = 6.0

# places 34 to 39 belong to the lift, see lift_build.py
OWN = {
    'paver':    ((.40, .365, .325), .62, 0, 0, 4), 'paverdark': ((.135, .125, .12), .50, 0, 0, 4), 'asphalt': ((.060, .058, .060), .78, 0, 0, 4), 'kerb': ((.34, .32, .30), .8, 0, 0, 4),
    'travertin':((.60, .50, .385), .42, 0, 0, 8), 'bronze': ((.36, .225, .12), .30, 1, 0, 0), 'hallfloor': ((.50, .435, .36), .17, 0, 0, 8), 'darkstone': ((.040, .038, .038), .16, 0, 0, 8),
    'grass':    ((.10, .15, .045), .7, 0, 0, 0), 'bark': ((.105, .075, .052), .9, 0, 0, 4), 'cove': ((1., .70, .42), .5, 0, 7, 0), 'spot': ((1., .78, .55), .5, 0, 22, 0),
    'paint':    ((.55, .54, .50), .7, 0, 0, 4), 'flute': ((.150, .078, .043), .42, 0, 0, 2), 'gravel': ((.33, .285, .23), 1., 0, 0, 4), 'liftdoor': ((.46, .44, .42), .30, 1, 0, 0),
}
def materials():
    for i in range(34, 40): B.MATS[f'lift{i}'] = ((.5, .5, .5), .5, 0, 0, 0)
    B.MATS.update(OWN); B.MATLIST[:] = list(B.MATS)
b = lambda *a, **k: box(*a, **k)
def cutup(o, step):
    """Small faces, so that light kept at the corners looks smooth."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for a in range(3):
        c = [v.co[a] for v in bm.verts]; lo, hi = min(c), max(c); n = min(60, math.ceil((hi-lo)/step))
        for k in range(1, n):
            q = [0, 0, 0]; q[a] = lo+(hi-lo)*k/n; d = [0, 0, 0]; d[a] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=q, plane_no=d)
    bm.to_mesh(o.data); bm.free(); return o
def light(kind, loc, energy, color=(1, .74, .48), size=.1, size_y=None, look=None):
    L = bpy.data.lights.new('l', kind); L.energy = energy; L.color = color
    if kind == 'AREA': L.shape = 'RECTANGLE'; L.size = size; L.size_y = size_y or size
    else: L.shadow_soft_size = size
    if kind == 'SPOT': L.spot_size = 1.5; L.spot_blend = .8
    o = bpy.data.objects.new('l', L); o.location = loc; B.scene.collection.objects.link(o)
    if look: o.rotation_euler = (Vector(look)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
def COL(x, y, sx, sy): B.COLL.append([round(x-sx/2, 3), round(y-sy/2, 3), round(x+sx/2, 3), round(y+sy/2, 3)])

# ---------------------------------------------------------------- the ground, one flat sheet of many stones
def sheet(name, parts):
    """parts: (material, x0, y0, x1, y1, z), later ones lie over earlier ones."""
    xs = sorted({round(v, 3) for p in parts for v in (p[1], p[3])}); ys = sorted({round(v, 3) for p in parts for v in (p[2], p[4])}); bm = bmesh.new(); mats = []; seen = {}
    def at(x, y, z):
        if (x, y, z) not in seen: seen[(x, y, z)] = bm.verts.new((x, y, z))
        return seen[(x, y, z)]
    for x0, x1 in zip(xs, xs[1:]):
        for y0, y1 in zip(ys, ys[1:]):
            mx, my = (x0+x1)/2, (y0+y1)/2; top = None
            for p in parts:
                if p[1] < mx < p[3] and p[2] < my < p[4]: top = p
            if not top or top[0] is None: continue
            f = bm.faces.new([at(x, y, top[5]) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
            if top[0] not in mats: mats.append(top[0])
            f.material_index = mats.index(top[0])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); B.scene.collection.objects.link(o)
    for m in mats: me.materials.append(B.mat(m))
    return o
POOL = (10.0, 30.0, 25.0, 52.0)
def ground():
    s0, s1 = STREET; g = [('paver', PX0, DEEP, PX1, s0, 0)]
    for y in (26.0, 34.0, 42.0, 50.0): g += [('paverdark', PX0, y, PX1, y+.4, 0)]
    g.append(('paver', C-5.0, DEEP, C+5.0, s0, 0))
    for x in (C-5.0, C+4.4): g.append(('paverdark', x, DEEP, x+.6, s0, 0))                          # two dark bands lead to the doors
    g += [('gravel', -27, 28.4, -7, 40.0, 0), ('gravel', -27, 43.0, -7, 54.0, 0), ('gravel', 29, 28.4, 45, 54.0, 0)]
    g += [('asphalt', PX0, s0, PX1, s1, -.13), ('paver', PX0, s1, PX1, PY1, 0)]
    for y in (s0+.55, s1-.62): g.append(('paint', PX0, y, PX1, y+.10, -.13))
    for i in range(12): x = PX0+4+i*8; g.append(('paint', x, 66.94, x+3.2, 67.06, -.13))
    for i in range(9): g.append(('paint', C-4.0+i*.95, s0+1.2, C-4.0+i*.95+.5, s1-1.2, -.13))         # the crossing in front of the axis
    g.append((None, *POOL, 0)); return sheet('ground', g)
def hallfloor():
    g = [('hallfloor', X0, 0, X1, DEEP, 0)]
    for x in (C-2.2, C+2.14): g.append(('bronze', x, 6.5, x+.06, DEEP, 0))
    g += [('darkstone', C-3.4, 5.9, C+3.4, 6.5, 0), ('black', C-2.0, DEEP-2.3, C+2.0, DEEP-.35, 0)]; return sheet('hallfloor', g)

# ---------------------------------------------------------------- outside
def plaza():
    s0, s1 = STREET; x0, y0, x1, y1 = POOL
    b('kerb', C, s0-.09, -.13, PX1-PX0, .18, .145, .012); b('kerb', C, s1+.09, -.13, PX1-PX0, .18, .145, .012)
    # the mirror pool: a low slab of black stone, the water lies in it (drawn by the page)
    for ax, ay, sx, sy in (((x0+x1)/2, y0+.2, x1-x0, .4), ((x0+x1)/2, y1-.2, x1-x0, .4), (x0+.2, (y0+y1)/2, .4, y1-y0-.8), (x1-.2, (y0+y1)/2, .4, y1-y0-.8)): b('darkstone', ax, ay, 0, sx, sy, .42, .015)
    b('darkstone', (x0+x1)/2, (y0+y1)/2, .20, x1-x0-.8, y1-y0-.8, .02, 0); collide((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0)
    # benches: thick oak on dark stone, along the pool and under the trees
    for x, y, L, r in ((8.6, 35.5, 3.4, math.pi/2), (8.6, 45.5, 3.4, math.pi/2), (-5.6, 34.2, 3.6, math.pi/2), (-5.6, 48.5, 3.6, math.pi/2), (-17, 41.5, 4.2, 0), (37, 26.6, 4.2, 0)):
        b('oak', x, y, .37, L, .62, .09, .02, (0, 0, r)); collide(x, y, L, .62, r)
        for s in (-1, 1): b('darkstone', x+s*(L/2-.5)*math.cos(r), y+s*(L/2-.5)*math.sin(r), 0, .34, .5, .37, .01, (0, 0, r))
    # low planters with grass on both sides of the way in
    for x, y, sx, sy in ((-5.6, 23.6, 7.0, 1.7), (15.0, 26.4, 9.0, 1.7), (-20, 24.0, 12.0, 1.7), (30, 23.2, 14, 1.7)): planter(x, y, sx, sy)
    for x in np.linspace(-40, 48, 23):
        if abs(x-C) > 1.0: cyl('bronze', x, s0-1.0, 0, .075, .82, seg=20, small=True); cyl('cove', x, s0-1.0, .70, .078, .035, seg=20, small=True, bevel=0); collide(x, s0-1.0, .16, .16)
    for x in (-32, -12, 20, 40): streetlamp(x, s0-1.9)
    for x in (-24, 0, 28): streetlamp(x, s1+1.6, -1)
    sculpture((x0+x1)/2+.6, (y0+y1)/2-1.2)
def planter(x, y, sx, sy):
    b('darkstone', x, y, .06, sx, sy, .46, .02); b('cove', x, y, .02, sx-.12, sy-.12, .035, 0); b('soil', x, y, .50, sx-.16, sy-.16, .03, 0); collide(x, y, sx, sy); bm = bmesh.new(); n = int(sx*sy*42)
    for i in range(n):
        px, py = x+(rnd.random()-.5)*(sx-.3), y+(rnd.random()-.5)*(sy-.3); a = rnd.random()*6.28; k = rnd.uniform(.25, .75)
        leaf(bm, (px, py, .52), (math.cos(a)*.35, math.sin(a)*.35, 1), (math.cos(a), math.sin(a), 0), k, .016, .5, .3, 3)
    B.add(bm, 'grass', 'grass', small=True, smooth=True)
def streetlamp(x, y, s=1):
    tube('black', [(x, y, 0), (x, y, 2.5), (x, y, 5.6), (x, y+s*.12, 6.1), (x, y+s*.5, 6.42), (x, y+s*1.5, 6.5)], [.07, .06, .05, .045, .04, .035], 10); b('black', x, y+s*1.5, 6.44, .20, .9, .06, .02, small=True); b('spot', x, y+s*1.5, 6.43, .12, .7, .012, 0, small=True); cyl('black', x, y, 0, .13, .25, seg=20, small=True); collide(x, y, .22, .22)
def sculpture(x, y):
    """A bronze band that closes on itself after three half turns."""
    bm = bmesh.new(); n = 160; w = 10; rings = []
    for i in range(n):
        t = i/n*2*math.pi; R = 2.15; out = Vector((math.sin(t), 0, math.cos(t))); side = Vector((0, 1, 0)); tw = t/2*3+.6; u = out*math.cos(tw)+side*math.sin(tw); v = side*math.cos(tw)-out*math.sin(tw); ww = .74
        c = Vector((x+R*math.sin(t), y+.35*math.sin(2*t), 3.05+R*math.cos(t))); rings.append([c+u*ww*math.cos(a)+v*.075*math.sin(a) for a in [k*2*math.pi/w for k in range(w)]])
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    for i in range(n):
        a, c = vs[i], vs[(i+1) % n]; off = 0 if i < n-1 else w//2
        for k in range(w): bm.faces.new((a[k], a[(k+1) % w], c[(k+1+off) % w], c[(k+off) % w]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); B.add(bm, 'sculpture', 'bronze', small=True, smooth=True); cyl('darkstone', x, y, .2, .75, .34, seg=40, small=True)

TREES = [(-23.5, 31.5, 1.0, 0), (-17.0, 32.4, 1.1, 1), (-10.6, 31.2, .95, 2), (-24.0, 46.2, 1.05, 1), (-17.4, 50.2, .95, 0), (-10.4, 46.8, 1.1, 2), (-23.0, 52.4, .9, 2), (32.0, 32.0, 1.05, 2), (39.0, 35.0, 1.1, 0), (32.6, 41.6, 1.0, 1), (40.0, 44.5, 1.05, 2), (33.4, 50.6, .95, 0), (-34, 57.2, .95, 1), (14, 56.6, .9, 1), (30, 57.2, .95, 2), (-20, 76.8, .95, 0), (10, 76.8, 1.0, 2), (36, 76.8, 1.05, 1)]
def treemesh(seed):
    """Two meshes: bark and leaves. A clear stem, some boughs, twigs, and leaves in loose clouds at their ends."""
    import random; r = random.Random(seed); keep = len(B.SMALL); segs = []; tips = []
    def grow(p, d, L, R, lv):
        pts, rad = [p], [R]; n = 5
        for i in range(n): k = .05 if lv == 0 else .16; d = (d+Vector((r.uniform(-k, k), r.uniform(-k, k), r.uniform(-.02, .14)))).normalized(); p = p+d*L/n; pts.append(p); rad.append(R*(1-.62*(i+1)/n))
        segs.append((pts, rad, 8 if lv == 0 else 5 if lv == 1 else 3))
        if lv == 2: tips.extend(pts[2:]); return
        k = 8 if lv == 0 else 4
        for i in range(k):
            a = i*2.4+r.random(); at = pts[-1-(i % (3 if lv == 0 else 4))]; e = Vector((math.cos(a), math.sin(a), r.uniform(.45, 1.0) if lv == 0 else r.uniform(-.05, .7))).normalized(); grow(at, (e+d*.35).normalized(), L*(.62 if lv == 0 else .55)*r.uniform(.85, 1.15), R*(.42 if lv == 0 else .4), lv+1)
    grow(Vector((0, 0, 0)), Vector((0, 0, 1)), 4.4, .15, 0)
    for pts, rad, s in segs: tube('bark', pts, rad, s)
    bark = B.SMALL[keep:]; del B.SMALL[keep:]; mid = sum(tips, Vector())/len(tips); bm = bmesh.new()
    for i in range(3000):
        p = r.choice(tips)+Vector((r.gauss(0, .34), r.gauss(0, .34), r.gauss(.05, .26))); a = r.random()*6.28; d = Vector((math.cos(a), math.sin(a), r.uniform(-.9, .2))).normalized(); s = d.cross(Vector((r.uniform(-.4, .4), r.uniform(-.4, .4), 1))).normalized(); L = r.uniform(.19, .34); w = L*.34
        bm.faces.new([bm.verts.new(p), bm.verts.new(p+d*L*.5+s*w), bm.verts.new(p+d*L), bm.verts.new(p+d*L*.5-s*w)])
    me = bpy.data.meshes.new('leaves'); bm.to_mesh(me); bm.free(); me.materials.append(B.mat('leaf2')); return B.join(bark, f'bark{seed}'), me, mid

# ---------------------------------------------------------------- the building at street level
def shell():
    b('travertin', X0-1.5, 4, 0, 3.0, 34.0, H, 0, name='wing'); collide(X0-1.5, 4, 3.0, 34)               # the solid side of the tower
    # back wall with the opening for the lift; stone at the sides, fluted walnut in the middle
    l0, l1 = C-7.0, C+7.0; w = B.LIFT_W/2; top = B.LIFT_H
    b('travertin', (X0+l0)/2, -.1, 0, l0-X0, .2, H, 0); b('travertin', (l1+X1)/2, -.1, 0, X1-l1, .2, H, 0)
    b('flute', (l0+EX-w)/2, -.1, 0, EX-w-l0, .2, H, 0); b('flute', (EX+w+l1)/2, -.1, 0, l1-EX-w, .2, H, 0); b('flute', EX, -.1, top, 2*w, .2, H-top, 0)
    b('bronze', C, .02, 3.18, 14.0, .10, .05, .004); b('cove', C, .045, 3.235, 13.9, .03, .02, 0)
    for x in (l0, l1): b('bronze', x, .04, 0, .06, .14, H, .004)
    for i in range(4): liftfront(EX+(i-1)*2.8, i == 1)
    # ceiling inside and the underside of the tower outside are one plane of oak slats
    b('deepwall', C, TF/2, H+.02, T1-T0, TF, .5, 0, name='ceiling'); n = 62
    for i in range(n): cutup(b('slat', T0+.4+i*(T1-T0-.8)/(n-1), TF/2, H-.16, .07, TF-.3, .18, 0, small=True), 1.4)
    for y in (4.2, 9.4, 14.6): b('cove', C, y, H-.02, 24.0, .10, .03, 0)
    b('bronze', C, TF-.03, H-.20, T1-T0, .10, .85, .006); b('bronze', T1-.03, TF/2, H-.20, .10, TF, .85, .006)
    # glass front: slim bronze posts, a rail above the doors; the glass itself is drawn by the page
    n = 12
    for i in range(n+1):
        x = X0+i*(X1-X0)/n
        if abs(x-C) < .1: b('bronze', x, DEEP, 3.0, .07, .24, H-3.0, .006)
        else: b('bronze', x, DEEP, 0, .07, .24, H, .006)
    for i in range(8): b('bronze', X1, i*DEEP/7, 0, .24, .07, H, .006)
    b('bronze', C, DEEP, 3.0, X1-X0, .16, .16, .006); b('bronze', X1, DEEP/2, 3.0, .16, DEEP, .16, .006); b('bronze', X1, DEEP/2, 0, .16, DEEP, .10, .006)
    for s in (-1, 1):
        b('bronze', C+s*(14+1.6)/2, DEEP, 0, 14-1.6, .16, .10, .006); b('bronze', C+s*1.66, DEEP, 0, .12, .26, 3.0, .006); x, y = sorted((C+s*1.62, C+s*14.2)); B.COLL.append([x, DEEP-.12, y, DEEP+.12])
    B.COLL.append([X1-.1, 0, X1+.12, DEEP])
    # canopy over the doors, the name stands on its edge
    b('bronze', C, (DEEP+24.6)/2, 3.18, 9.4, 24.6-DEEP, .16, .02); b('slat', C, (DEEP+24.4)/2, 3.155, 9.0, 24.2-DEEP, .03, .004)
    for i in range(3):
        for s in (-1, 1): b('spot', C+s*2.6, 19.6+i*1.9, 3.145, .12, .12, .012, 0, small=True); light('SPOT', (C+s*2.6, 19.6+i*1.9, 3.12), 45, look=(C+s*2.6, 19.6+i*1.9, 0))
    for x in (C-13.6, C-8.2, C+8.2, C+13.6): cyl('travertin', x, 20.0, 0, .42, H-.1, seg=48, bevel=0); collide(x, 20.0, .8, .8)
def liftfront(x, real):
    w, h = B.LIFT_W/2, B.LIFT_H
    for s in (-1, 1): b('bronze', x+s*(w+.06), .035, 0, .12, .11, h, .006)
    b('bronze', x, .035, h, B.LIFT_W+.24, .11, .14, .006)
    if not real:
        for s in (-1, 1): b('liftdoor', x+s*(w/2+.002), .008, 0, w-.004, .03, h, .003)
        b('brass', x+w+.32, .03, 1.10, .08, .03, .22, .008, small=True); b('black', x, .055, 2.68, .40, .03, .15, .004, small=True)

RECEPTION = (13.6, 5.4, .42); SCREENS, CHAIR = [], []
def desk():
    """Reception: a long block with a fluted front and a warm line of light under the top."""
    x, y, r = RECEPTION; M = lambda px, py: (x+px*math.cos(r)-py*math.sin(r), y+px*math.sin(r)+py*math.cos(r)); R = (0, 0, r)
    q = M(0, .62); b('flute', q[0], q[1], .08, 4.2, .20, .84, .01, R); b('darkstone', q[0], q[1], 0, 4.1, .14, .08, .004, R); q = M(0, .60); b('darkstone', q[0], q[1], .955, 4.44, .46, .055, .012, R); q = M(0, .735); b('cove', q[0], q[1], .925, 4.1, .012, .022, 0, R)
    for s in (-1, 1): q = M(s*2.11, .20); b('darkstone', q[0], q[1], 0, .10, 1.06, .955, .01, R)
    q = M(0, .16); b('walnut', q[0], q[1], .715, 4.1, .72, .032, .008, R); q = M(0, .15); collide(q[0], q[1], 4.4, 1.25, r)
    # screen, keyboard, a bell, flowers
    a = r+.35; c = M(-.62, .34); b('black', c[0], c[1], .80, .60, .026, .35, .006, (0, 0, a), small=True); cyl('black', c[0]-math.sin(a)*.05, c[1]+math.cos(a)*.05, .747, .09, .012, small=True); SCREENS.append(dict(c=(c[0]+math.sin(a)*.015, c[1]-math.cos(a)*.015, .975), w=.57, h=.32, yaw=a))
    q = M(0, -.05); b('black', q[0], q[1], .747, .36, .125, .016, .005, R, small=True); q = M(1.55, .60); lathe('ceramic', [(0, 0), (.07, 0), (.12, .10), (.10, .24), (.055, .30), (.065, .34)], q[0], q[1], 1.01, 32); bm = bmesh.new()
    for i in range(16):
        a = i*2.4; h = rnd.uniform(.35, .75); t = (q[0]+.26*math.cos(a)*h, q[1]+.26*math.sin(a)*h, 1.30+h); tube('stem', [(q[0], q[1], 1.28), ((q[0]+t[0])/2-.02*math.cos(a), (q[1]+t[1])/2, 1.30+h*.6), t], .004, 5)
        for k in range(5): leaf(bm, t, (math.cos(a+k*1.26), math.sin(a+k*1.26), .5), (0, 0, 1), .13, .035, .5, .2, 3)
    B.add(bm, 'flower', 'leaf2', small=True, smooth=True)
    q = M(-1.5, .60); cyl('brass', q[0], q[1], 1.01, .055, .012, small=True); lathe('brass', [(0, .05), (.03, .043), (.045, .015), (.046, .012)], q[0], q[1], 1.012, 24)
    for i in range(3): q = M(.9+.02*i, .60); b(('b2', 'b6', 'b4')[i], q[0], q[1], 1.01+i*.012, .22, .15, .011, .002, (0, 0, r+.1*i), small=True)
    s = M(0, -.62); CHAIR.append((s[0], s[1], r)); light('POINT', (*M(0, .45), 1.45), 5, size=.3)
    # the wall behind: a panel of walnut with light round it, the name is drawn on it
    b('walnut', 14.4, .10, 1.2, 5.6, .06, 3.3, .008); b('cove', 14.4, .04, 1.15, 5.7, .02, 3.4, 0)
def gates():
    y = 6.2
    for i in range(7): x = C-3.3+i*1.1; b('darkstone', x, y, 0, .16, 1.25, .94, .02); b('bronze', x, y, .94, .18, 1.29, .025, .006, small=True); b('cove', x, y+.628, .80, .07, .006, .07, 0, small=True); COL(x, y, .16, 1.25)
    for s in (-1, 1):       # glass sides back to the wall
        x = C+s*7.0; b('bronze', C+s*5.15, y, 0, 3.7, .05, .06, .004); b('bronze', C+s*5.15, y, 1.02, 3.7, .045, .035, .004); COL(C+s*5.15, y, 3.7, .10); b('bronze', x, y/2, 0, .05, y, .06, .004); b('bronze', x, y/2, 1.02, .045, y, .035, .004); COL(x, y/2, .10, y)
def lounge():
    cx, cy = -5.2, 12.6; b('rug', cx, cy, 0, 6.2, 4.6, .022, .008); b('rug2', cx, cy, .002, 6.35, 4.75, .012, .004)
    def sofa(x, y, r, L, m, seats):
        M = lambda px, py: (x+px*math.cos(r)-py*math.sin(r), y+px*math.sin(r)+py*math.cos(r))
        def c(px, py, z, sx, sy, sz, puff, rx=0): q = M(px, py); cushion(m, q[0], q[1], z, sx, sy, sz, puff, (rx, 0, r), n=6)
        c(0, 0, .10, L, .92, .20, 0); w = (L-.44)/seats
        for i in range(seats): px = -L/2+.22+w*(i+.5); c(px, .06, .27, w-.012, .76, .19, .5); c(px, -.30, .42, w-.02, .22, .44, .18, -.17)
        c(0, -.40, .12, L, .17, .62, 0)
        for s in (-1, 1): c(s*(L/2-.11), .02, .10, .21, .92, .50, .1)
        collide(x, y, L, .95, r)
    sofa(cx, cy-1.75, 0, 3.0, 'linen', 3); sofa(cx-2.35, cy+.2, -math.pi/2, 2.2, 'sofa', 2); armchair(cx+2.0, cy-.5, 1.3); armchair(cx+2.0, cy+.9, 1.8)
    cyl('marble', cx, cy+.1, .33, .62, .035, seg=56); cyl('walnut', cx+.66, cy+.55, .24, .36, .03, seg=48)
    for a in range(3): t = a*2.094+.4; tube('black', [(cx+.4*math.cos(t), cy+.1+.4*math.sin(t), .33), (cx+.46*math.cos(t), cy+.1+.46*math.sin(t), .022)], .012); tube('black', [(cx+.66+.25*math.cos(t), cy+.55+.25*math.sin(t), .24), (cx+.66+.29*math.cos(t), cy+.55+.29*math.sin(t), .022)], .01)
    collide(cx+.15, cy+.2, 1.4, 1.2)
    for i, m in enumerate(('b2', 'b6', 'b4')): b(m, cx+.12, cy-.02, .365+i*.026, .29-.02*i, .21-.01*i, .025, .003, (0, 0, .3+i*.25), small=True)
    lathe('ceramic', [(0, 0), (.06, 0), (.085, .06), (.06, .15), (.03, .2), (.035, .23)], cx-.2, cy+.3, .365)
    lx, ly = cx-2.6, cy-2.1; cyl('marble', lx, ly, 0, .17, .06); tube('brass', [(lx, ly, .05), (lx, ly, 1.3), (lx+.06, ly+.05, 1.75), (lx+.3, ly+.2, 2.05), (lx+.6, ly+.4, 2.05), (lx+.78, ly+.52, 1.93)], .013); lathe('brass', [(.02, .16), (.1, .12), (.16, 0), (.152, 0), (.09, .11)], lx+.78, ly+.52, 1.78); lathe('lampglow', [(0, 0), (.05, .02), (.06, .07), (0, .11)], lx+.78, ly+.52, 1.79); light('POINT', (lx+.78, ly+.52, 1.75), 32, (1, .62, .32), .08); collide(lx, ly, .3, .3)
    # two more seats by the window on the other side
    armchair(15.6, 13.4, 1.9); armchair(15.4, 11.6, 1.2); cyl('walnut', 14.4, 12.5, .40, .30, .03, seg=40); cyl('black', 14.4, 12.5, 0, .03, .4, seg=12, small=True); cyl('black', 14.4, 12.5, 0, .2, .015, seg=30, small=True); collide(14.4, 12.5, .5, .5)
def hanging():
    """Thin bronze rods in a long wave over the way from the doors to the lifts, each with a warm end."""
    for i in range(11):
        for k in range(4): x = C-2.1+k*1.4+.18*math.sin(i*1.9+k); y = 8.2+i*.80; z = 4.7+.85*math.sin(i*.55+k*.75)+.25*math.cos(k*1.7); tube('black', [(x, y, H-.1), (x, y, z+.9)], .004, 4); cyl('bronze', x, y, z, .020, .92, seg=10, small=True, bevel=0); cyl('lampglow', x, y, z-.16, .017, .16, seg=10, small=True, bevel=0)
    for y in (9.2, 12.2, 15.2): light('POINT', (C, y, 4.6), 120, (1, .70, .42), .7)
def indoortree(x, y, s=1.0):
    pot(x, y, .50*s, .62*s, 'darkstone'); collide(x, y, .95*s, .95*s); bm = bmesh.new()
    for k in range(3):
        a = k*2.1+x; tr = [(x+.08*math.cos(a), y+.08*math.sin(a), .5*s), (x+.25*math.cos(a), y+.25*math.sin(a), 1.9*s), (x+.45*math.cos(a+.4), y+.45*math.sin(a+.4), 3.5*s+.3*k)]; tube('stem', tr, [.035*s, .026*s, .012*s], 8); p1, p2 = Vector(tr[1]), Vector(tr[2])
        for i in range(34): t = i/33; p = p1.lerp(p2, t); g = i*2.4; leaf(bm, p, (math.cos(g), math.sin(g), .45+.5*t), (0, 0, 1), rnd.uniform(.34, .5)*s, .13*s, .8, .18, 5)
    B.add(bm, 'leaf', 'leaf', small=True, smooth=True)
def lights():
    B.lights()
    for y in (4.2, 9.4, 14.6): light('AREA', (C, y, H-.25), 330, (1, .76, .52), 24, .3)
    light('AREA', (C, .35, 3.25), 60, size=14, size_y=.1, look=(C, .1, 8)); light('AREA', (14.4, .5, 4.7), 26, size=5.4, size_y=.15, look=(14.4, 0, 2.0)); light('AREA', (-6.6, .9, 5.2), 46, size=5.4, size_y=.15, look=(-6.6, 0, 1.6)); light('AREA', (X0+.5, 9, H-.4), 120, size=.15, size_y=17, look=(X0, 9, 1))
    for i in range(4): light('SPOT', (EX+(i-1)*2.8, 1.0, 3.6), 26, look=(EX+(i-1)*2.8, .9, 0))
def tower():
    """Only for the light: the dark mass of the tower, so that the plaza knows it is there. Not exported."""
    o = b('concrete', C, 4, H+.6, T1-T0, T1-T0, 210, 0); B.BIG.remove(o); return o
DIRECTORY = dict(c=(-6.6, .075, 2.55), w=5.2, h=3.5)
def build():
    materials(); g, f = ground(), hallfloor(); shell(); plaza(); desk(); gates(); lounge(); hanging()
    for x, y, s in ((-8.5, 16.2, 1.15), (16.4, 16.2, 1.2), (16.6, 9.2, .95), (-9.0, 8.4, 1.0)): indoortree(x, y, s)
    monstera(12.4, 1.2, 1.2, 'darkstone'); monstera(17.0, 1.4, 1.2, 'darkstone'); b('black', DIRECTORY['c'][0], .035, DIRECTORY['c'][2]-DIRECTORY['h']/2-.06, DIRECTORY['w']+.12, .06, DIRECTORY['h']+.12, .008); lights(); tower()
    meshes = [treemesh(s) for s in (3, 11, 23)]
    for x, y, s, k in TREES:
        for m in (meshes[k][0].data, meshes[k][1]): o = bpy.data.objects.new('t', m); o.matrix_world = Matrix.Translation((x, y, -.02)) @ Matrix.Rotation((x*7+y*3) % 6.28, 4, 'Z') @ Matrix.Scale(s, 4); B.scene.collection.objects.link(o)
        COL(x, y, .36, .36)
    for bark, lm, mid in meshes: bark.hide_render = True
    x, y, r = CHAIR[0]
    for px, py, z, sx, sy, sz in ((x, y, .44, .5, .5, .09), (x, y, .52, .40, .26, .62), (x, y, 1.14, .19, .2, .26)): o = box('linen', px, py, z, sx, sy, sz, .05, (0, 0, r)); B.BIG.remove(o)
    return g, f, meshes

# ---------------------------------------------------------------- light and files
def cycles(n):
    B.cycles(n); B.scene.render.threads_mode = 'FIXED'; B.scene.render.threads = THREADS
def get(src, attr, k, t=np.float32): a = np.empty(len(src)*k, t); src.foreach_get(attr, a); return a.reshape(-1, k)
def pack(o, name, light=None):
    """The same 20 bytes a corner as office_build.export (texture in 1/256 m), with bounds of its own. Returns the bounds."""
    me = o.data; me.calc_loop_triangles(); n = len(me.loops); co = get(me.vertices, 'co', 3); lv = get(me.loops, 'vertex_index', 1, np.int32)[:, 0]; nr = get(me.corner_normals, 'vector', 3); tri = get(me.loop_triangles, 'loops', 3, np.int32)
    pm = get(me.polygons, 'material_index', 1, np.int32)[:, 0]; lt = get(me.polygons, 'loop_total', 1, np.int32)[:, 0]; remap = np.array([B.MATLIST.index(m.name) for m in me.materials]); mi = remap[np.repeat(pm, lt)]
    P = co[lv]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); N = np.stack([nr[:, 0], nr[:, 2], -nr[:, 1]], 1); lo, hi = P.min(0)-.01, P.max(0)+.01
    v = np.zeros(n, dtype=[('p', 'u2', 3), ('m', 'u2'), ('n', 'i1', 4), ('u', 'i2', 2), ('l', 'u2', 2)])
    v['p'] = np.round((P-lo)/(hi-lo)*65535); v['m'] = mi; v['n'][:, :3] = np.round(N*127); v['u'] = np.round(get(me.uv_layers['uv0'].uv, 'vector', 2)*256).clip(-32767, 32767)
    if light is None: v['l'] = np.round(get(me.uv_layers['uv1'].uv, 'vector', 2).clip(0, 1)*65535)
    else: q = np.zeros((n, 4), np.uint8); q[:, :light.shape[1]] = np.round(np.clip(light, 0, 1)*255); v['l'] = q.view('u2')
    uq, inv = np.unique(v.view(np.void).view(f'V{v.itemsize}'), return_inverse=True); idx = inv.reshape(-1)[tri].astype(np.uint32)
    with open(f'{OUT}/{name}.bin', 'wb') as f: f.write(struct.pack('<4I', len(uq), idx.size, 20, 0)); f.write(uq.tobytes()); f.write(idx.tobytes())
    print(name, 'verts', len(uq), 'tris', idx.size//3, 'bytes', 16+len(uq)*20+idx.size*4, flush=True); return dict(lo=[round(float(x), 4) for x in lo], hi=[round(float(x), 4) for x in hi])
def plane_uv(o, x0, y0, x1, y1):
    me = o.data; uv = me.uv_layers.new(name='uv1')
    for l in me.loops: v = me.vertices[l.vertex_index].co; uv.uv[l.index].vector = ((v.x-x0)/(x1-x0), (v.y-y0)/(y1-y0)); me.uv_layers['uv0'].uv[l.index].vector = (v.x, v.y)      # the stones' own pattern runs on from one to the next
def lightmap(o, w, h, n, name):
    img = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False)
    for sl in o.data.materials: nt = sl.node_tree; q = nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); q.image = img; q.name = 'BK'; nt.nodes.active = q
    o.data.uv_layers.active = o.data.uv_layers['uv1']; B.activate(o); cycles(n); B.scene.cycles.use_adaptive_sampling = False
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, target='IMAGE_TEXTURES', use_clear=True)
    a = np.empty(w*h*4, np.float32); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; a = np.maximum(B.denoise(a), 0); np.save(f'{CACHE}/_arrival_{name}.npy', a); save(name, a); print('light', name, a.max(), flush=True)
def save(name, a):
    from PIL import Image
    e = np.sqrt(np.clip(a/LMAX, 0, 1))*255+np.random.default_rng(1).random(a.shape)-.5; Image.fromarray(np.clip(e+.5, 0, 255).astype(np.uint8)[::-1]).save(f'{OUT}/{name}.webp', quality=90, method=6)
def cornerlight(small, n):
    ca = small.data.color_attributes.new('L', 'FLOAT_COLOR', 'CORNER'); small.data.color_attributes.active_color = ca; B.activate(small); cycles(n); B.scene.cycles.use_adaptive_sampling = False
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS'); me = small.data; L = get(ca.data, 'color', 4)[:, :3]; lv = get(me.loops, 'vertex_index', 1, np.int32)[:, 0]
    # every corner at one place with one direction gets the same light, which also calms the noise
    key = np.round(np.concatenate([get(me.vertices, 'co', 3)[lv]*500, get(me.corner_normals, 'vector', 3)*4], 1)).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); s = np.zeros((inv.max()+1, 3)); np.add.at(s, inv, L); L = (s/np.bincount(inv)[:, None])[inv].astype(np.float32); np.save(f'{CACHE}/_arrival_things.npy', L); return L
def bake(parts, fast):
    os.makedirs(OUT, exist_ok=True); g, f, trees = parts; big, small = B.BIG[:], B.SMALL[:]; only = '--geometry' in sys.argv; k = 2 if fast else 1; n = 24 if fast else 160
    for o in [g, f]+big+small+[t[0] for t in trees]: B.set_uv0(o)
    for bark, lm, mid in trees: lm.uv_layers.new(name='uv0')
    for o in big+small: o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    plane_uv(g, PX0, DEEP, PX1, PY1); plane_uv(f, X0, 0, X1, DEEP); big = B.join(big, 'house'); small = B.join(small, 'things'); B.pack_uv1(big)
    for m in bpy.data.materials:
        q = next((q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None) if m.use_nodes else None
        if q: q.inputs['Metallic'].default_value = 0                       # metal takes no diffuse light, and the page wants to know how bright it is there
    if not only: lightmap(g, 2048//k, 1301//k, n, 'ground'); lightmap(f, 1024//k, 658//k, n, 'hallfloor'); lightmap(big, 2048//k, 2048//k, n, 'house'); L = cornerlight(small, n)
    else: L = np.load(f'{CACHE}/_arrival_things.npy')
    bb = {'ground': pack(g, 'ground'), 'hallfloor': pack(f, 'hallfloor'), 'house': pack(big, 'house'), 'things': pack(small, 'things', np.sqrt(np.clip(L/LMAX, 0, 1)))}
    for i, (bark, lm, mid) in enumerate(trees):
        # leaves: how far out in the crown (r), own number (g), stem to tip (b); wood gets r = b = 1
        lo = bpy.data.objects.new('leaves', lm); B.scene.collection.objects.link(lo); co = get(lm.vertices, 'co', 3); d = np.linalg.norm((co-np.array(mid))*np.array([1, 1, 1.25]), axis=1); q = len(co)//4
        c = np.stack([np.clip(d/np.percentile(d, 92), 0, 1), np.repeat(np.random.default_rng(i).random(q), 4), np.tile([0, .45, .9, .45], q)], 1)[get(lm.loops, 'vertex_index', 1, np.int32)[:, 0]]; wood = np.tile([1., .5, 1.], (len(bark.data.loops), 1)); bark.hide_render = False
        o = B.join([bark, lo], f'tree{i}'); bb[f'tree{i}'] = pack(o, f'tree{i}', np.concatenate([wood, c])); bb[f'tree{i}']['mid'] = [round(mid[0], 3), round(mid[2], 3), round(-mid[1], 3)]
    yup = lambda p: [round(float(p[0]), 4), round(float(p[2]), 4), round(float(-p[1]), 4)]; x, y, r = CHAIR[0]
    meta = dict(bounds=bb, lmax=LMAX, collide=[[round(float(c[0]), 3), round(float(-c[3]), 3), round(float(c[2]), 3), round(float(-c[1]), 3)] for c in B.COLL], materials=[dict(name=k, color=v[0], rough=v[1], metal=v[2], emit=v[3], tex=v[4]) for k, v in B.MATS.items()],
        hall=dict(lo=[X0, 0, -DEEP], hi=[X1, H, 0]), tower=dict(x=C, z=-4, half=(T1-T0)/2, base=H+.6), door=dict(x=C, z=-DEEP, w=1.6, h=3.0), sign=dict(c=yup((C, 24.62, 3.34)), w=9.0, h=1.35), name=dict(c=yup((14.4, .14, 3.4)), w=5.0, h=.9), directory=dict(c=yup(DIRECTORY['c']), w=DIRECTORY['w'], h=DIRECTORY['h']),
        gates=dict(z=-6.2, x=[round(C-2.75+i*1.1, 3) for i in range(6)], w=.94), sides=[[C-7.0, 6.2], [C+7.0, 6.2]], pool=dict(lo=[POOL[0]+.4, -POOL[3]+.4], hi=[POOL[2]-.4, -POOL[1]-.4], y=.385), desk=dict(seat=yup((x, y, 0)), kb=yup((x-.47*math.sin(r), y+.47*math.cos(r), .765)), yaw=r, screens=[dict(c=yup(s['c']), w=s['w'], h=s['h'], yaw=s['yaw']) for s in SCREENS]),
        trees=[[x, round(-y, 3), s, k, round((x*7+y*3) % 6.28, 3)] for x, y, s, k in TREES], street=[-STREET[1], -STREET[0]], ground=[PX0, PX1, -PY1, -DEEP])
    json.dump(meta, open(f'{OUT}/arrival.json', 'w'), separators=(',', ':'))

if __name__ == '__main__':
    stage = sys.argv[1]; parts = build(); tri = lambda L: sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in L); print('objects', len(B.BIG), len(B.SMALL), 'tris', tri(B.BIG), tri(B.SMALL), flush=True)
    if stage == 'preview':
        cycles(10); B.scene.cycles.use_denoising = True; B.scene.render.resolution_x, B.scene.render.resolution_y = 640, 360; B.scene.view_settings.view_transform = 'AgX'; B.scene.view_settings.exposure = .3
        views = [((4, 55, 1.65), (4, 18, 4.5)), ((4, 24, 1.65), (3, 0, 2.6)), ((4, 15, 1.65), (14, 4, 1.4)), ((9, 9, 1.65), (-8, 6, 2.0)), ((-22, 58, 1.7), (20, 30, 1)), ((4, 12, 1.65), (2.6, 0, 1.8))]
        for i in map(int, sys.argv[3] if len(sys.argv) > 3 else '0123'): B.camera(*views[i]); B.scene.render.filepath = f'{sys.argv[2]}/p{i}.png'; bpy.ops.render.render(write_still=True); print('view', i, flush=True)
    if stage == 'bake': bake(parts, '--fast' in sys.argv)
