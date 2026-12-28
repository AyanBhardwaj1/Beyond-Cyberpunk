"""More rooms for the floors of the tower, in the same shell and light as the studio (office_build.py).

Usage: python build/rooms_build.py <lab|forum> preview <folder> [views]      or      <lab|forum> bake [--fast]
After a bake the files go through build/lean.mjs (node build/lean.mjs <folder of meshoptimizer 1.x> <baked folder> <app/assets/floors/NAME>): it thins the meshes and sorts them
into the cells that app/office/rooms.js draws. Then node scripts/rooms.test.mjs counts what every view costs. Keep the baked files: thinned ones cannot be thinned again.
`studio bake` makes the room of office_build.py again with the opening for the lift in its wall; its files belong in app/assets itself.
Each room keeps the seven places, the lift and the wall with the screens where they are, and is written to app/assets/floors/<name>/.
"""
import sys, os, math, random, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import office_build as B
from office_build import box, cyl, lathe, tube, cushion, collide, desk, mug, pendant, shell_chair, armchair, fig, monstera, snakeplant, pot, sticky, rnd, W, D, H, COLL
import bpy, bmesh
from mathutils import Euler
P = math.pi
# materials the studio does not have. 34 to 39 belong to the lift, so these come after it.
B.MATLIST += [None]*(40-len(B.MATLIST))
for n, m in dict(screed=((.50, .48, .455), .55, 0, 0, 4), board=((.80, .80, .78), .22, 0, 0, 0), led=((.20, .95, .62), .5, 0, 5, 0), ledb=((.22, .50, 1.), .5, 0, 5, 0), felt=((.33, .34, .33), 1., 0, 0, 6), cork=((.34, .235, .145), .95, 0, 0, 4), globe=((1., .74, .48), .5, 0, 1.9, 0), graphite=((.055, .056, .060), .5, 0, 0, 3)).items():
    B.MATS[n] = m; B.MATLIST.append(n)
START = dict(lab=dict(p=[6.6, 1.64, -5.6], yaw=2.35, pitch=-.04), forum=dict(p=[7.4, 1.64, -4.2], yaw=2.30, pitch=-.04))       # where the page puts you on this floor: page coordinates
sq = lambda x, y, r: [round(x-r, 2), round(-y-r, 2), round(x+r, 2), round(-y+r, 2)]
SOFT = dict(lab=[[2.3, -3.9, 5.7, -1.7], [7.75, -10.9, 15.75, -6.3], [18.8, -14.4, 23.2, -10], sq(11.6, 2.6, 1.4)], forum=[[2.3, -3.9, 5.7, -1.7], [8.7, -8.25, 15.3, -4.35], sq(8.4, 11.7, 1.9), sq(13.4, 12, 1.9), sq(18.5, 11.3, 1.9), sq(20.4, 5.6, 1.9), sq(2.6, 12.6, 1.6)])       # carpets, for the sound of steps
GLASS = []       # panes for the page: centre, half width, half height, normal, in page coordinates
def pane(x0, y0, x1, y1, z0=.03, z1=2.78):
    c = [(x0+x1)/2, (z0+z1)/2, -(y0+y1)/2]; u = [(x1-x0)/2, 0, -(y1-y0)/2]; l = math.hypot(u[0], u[2]); GLASS.append([[round(v, 3) for v in c], [round(v, 3) for v in u], [0, round((z1-z0)/2, 3), 0], [round(-u[2]/l, 3), 0, round(u[0]/l, 3)]])
def windows(): pane(0, D+.04, W, D+.04, 0, 3.7); pane(W+.04, 0, W+.04, D, 0, 3.7)
def area(x, y, z, sx, sy, e, col=(1, .72, .46), up=False):
    L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = sx; L.size_y = sy; L.energy = e; L.color = col; o = bpy.data.objects.new('a', L); o.location = (x, y, z); o.rotation_euler = (P if up else 0, 0, 0); B.scene.collection.objects.link(o)
def bar(x, y, L, z=2.75, along_x=True, r=0):
    """A long lamp on two thin cables. It lights the floor, and the ceiling a little."""
    area(x, y, z-.05, sx0 := L if along_x else .07, .07 if along_x else L, 7*L, (1, .80, .60)); area(x, y, z+.09, sx0, .07 if along_x else L, 3.5*L, (1, .80, .60), True)
    sx, sy = (L, .07) if along_x else (.07, L); box('black', x, y, z, sx, sy, .06, .004); box('stripglow', x, y, z-.012, sx-.04, sy-.02, .012, 0)
    for s in (-1, 1): tube('black', [(x+s*(L*.42 if along_x else 0), y+s*(0 if along_x else L*.42), H), (x+s*(L*.42 if along_x else 0), y+s*(0 if along_x else L*.42), z+.06)], .004, 5)
def frame(x0, y0, x1, y1, top=2.8, solid=True):
    """One side of a glass room."""
    L = math.hypot(x1-x0, y1-y0); ax = abs(x1-x0) > abs(y1-y0); cx, cy = (x0+x1)/2, (y0+y1)/2
    for z in (0, top-.05): box('black', cx, cy, z, L if ax else .05, .05 if ax else L, .06, .004)
    for q in ((x0, y0), (x1, y1)): box('black', *q, 0, .05, .05, top, .004)
    pane(x0, y0, x1, y1, .05, top-.05)
    if solid: COLL.append([min(x0, x1)-.08 if not ax else min(x0, x1), min(y0, y1)-.08 if ax else min(y0, y1), max(x0, x1)+.08 if not ax else max(x0, x1), max(y0, y1)+.08 if ax else max(y0, y1)])
def stool(x, y, h=.66, m='leather'):
    cyl(m, x, y, h, .175, .06, seg=32, bevel=.02)
    for a in range(4): t = a*P/2+.78; tube('black', [(x+.1*math.cos(t), y+.1*math.sin(t), h), (x+.2*math.cos(t), y+.2*math.sin(t), 0)], .011)
    collide(x, y, .36, .36)
def sofa(x, y, r, L, m, seats):
    M = lambda px, py: (x+px*math.cos(r)-py*math.sin(r), y+px*math.sin(r)+py*math.cos(r))
    def c(px, py, z, sx, sy, sz, puff, rx=0): q = M(px, py); cushion(m, q[0], q[1], z, sx, sy, sz, puff, (rx, 0, r))
    c(0, 0, .10, L, .92, .20, 0); w = (L-.44)/seats
    for i in range(seats): px = -L/2+.22+w*(i+.5); c(px, .06, .27, w-.012, .76, .19, .5); c(px, -.30, .42, w-.02, .22, .44, .18, -.17)
    c(0, -.40, .12, L, .17, .62, 0)
    for s in (-1, 1): c(s*(L/2-.11), .02, .10, .21, .92, .50, .1)
    for a in (-1, 1):
        for b in (-1, 1): q = M(a*(L/2-.14), b*.34); cyl('walnut', q[0], q[1], 0, .022, .11, .03, 12, small=True)
    collide(x, y, L, .95, r)
def disc(m, x, y, r, z=0, h=.018): cyl(m, x, y, z, r, h, seg=72, bevel=.006)
def entrance():
    """The corner by the lift and the wall with the screens, the same on every floor."""
    box('walnut', .30, 5.6, .14, .48, 2.6, .52, .008, solid=True)
    for y in (4.5, 6.7): box('brass', .30, y, 0, .4, .03, .14, .004)
    box('walnut', .03, 5.6, 1.45, .04, 3.4, 1.05, .006, name='sign'); box('rug', 4.0, 2.8, 0, 3.4, 2.2, .014, .005)

# ---------------------------------------------------------------- engineering: rows of desks, whiteboards, servers, a glass room at the corner of the tower
def drawing(x, y, w, h, z, n=(1, 0), seed=1):
    """A whiteboard with a plan on it. x, y: middle of the board's face. n: along the board."""
    R = random.Random(seed); f = (n[1], -n[0]); at = lambda u, v, d=.004: (x+n[0]*u+f[0]*d, y+n[1]*u+f[1]*d, z+v); rz = math.atan2(n[1], n[0])
    def line(a, b, m, t=.006):
        (u0, v0), (u1, v1) = a, b; L = math.hypot(u1-u0, v1-v0); c = at((u0+u1)/2, (v0+v1)/2); box(m, c[0], c[1], c[2]-t/2, L, .002, t, 0, (0, -math.atan2(v1-v0, u1-u0), rz), small=True) if L > .01 else None
    def rect(u, v, a, b, m): line((u, v), (u+a, v), m); line((u+a, v), (u+a, v+b), m); line((u+a, v+b), (u, v+b), m); line((u, v+b), (u, v), m)
    def words(u, v, a, m, k):
        for i in range(k):
            q = u
            while q < u+a*(1 if i < k-1 else .6)-.04: L = R.uniform(.03, .10); line((q, v-i*.045), (min(q+L, u+a), v-i*.045), m, .010); q += L+.022
    cols = max(2, int(w/.75)); ink = ('b2', 'black', 'b1', 'black', 'b5')
    for c in range(cols):
        u = -w/2+.12+c*(w-.2)/cols; cw = (w-.2)/cols-.14; words(u, h-.14, cw*.7, 'black', 1); kind = (c+seed) % 3; m = ink[(c+seed) % 5]
        if kind == 0:
            for k in range(3): v = h-.36-k*.27; rect(u+(.1 if k == 1 else 0), v, cw*.62, .15, m); words(u+.04+(.1 if k == 1 else 0), v+.09, cw*.5, 'black', 1); line((u+cw*.3, v), (u+cw*.3, v-.12), 'black') if k < 2 else None
        elif kind == 1:
            line((u, .22), (u, h-.3), 'black'); line((u, .22), (u+cw, .22), 'black'); p = [(u+cw*i/7, .26+(h-.65)*(i/7)**1.7+R.uniform(-.03, .05)) for i in range(8)]; [line(a, b, m, .012) for a, b in zip(p, p[1:])]
        else: words(u, h-.32, cw, m, 3); words(u, h-.58, cw*.9, 'black', 4); rect(u, .16, cw*.8, .20, 'b1')
        for i in range(R.randint(2, 5)): c0 = at(u+cw*.74+(i % 2)*.095, h-.42-(i//2)*.10+R.uniform(-.01, .01), .003); box(('b3', 'b6', 'mustard', 'b2')[(c+i//3) % 4], *c0, .082, .003, .082, 0, (0, R.uniform(-.08, .08), rz), small=True)
def whiteboard(x, y, w, h, z, r=0, seed=1):
    """On wheels, faces its own -y side."""
    M = lambda px, py: (x+px*math.cos(r)-py*math.sin(r), y+px*math.sin(r)+py*math.cos(r)); box('board', x, y, z, w, .03, h, .004, (0, 0, r)); q = M(0, -.03); box('steel', q[0], q[1], z-.03, w, .05, .02, .003, (0, 0, r))
    q = M(0, -.0155); drawing(q[0], q[1], w, h, z, (math.cos(r), math.sin(r)), seed); q = M(0, .0155); drawing(q[0], q[1], w, h, z, (-math.cos(r), -math.sin(r)), seed+1)
    for s in (-1, 1):
        q = M(s*(w/2+.02), 0); tube('black', [(*q, .06), (*q, z+h+.02)], .016, 10); a, b = M(s*(w/2+.02), -.28), M(s*(w/2+.02), .28); tube('black', [(*a, .06), (*b, .06)], .016, 8); [lathe('black', [(0, 0), (.03, .005), (.035, .03), (.02, .06), (0, .06)], *k, 0) for k in (a, b)]
    collide(x, y, w+.1, .3, r)
def rack(x, y, seed):
    R = random.Random(seed); box('graphite', x, y, .04, .62, .95, 2.12, .008); f = y+.476; box('black', x, f, .10, .54, .006, 1.98, 0)
    for k in range(20):
        z = .14+k*.095; kind = R.random(); box('graphite' if kind < .8 else 'steel', x, f+.008, z, .50, .012, .082, .002, small=True)
        if kind < .75:
            for i in range(R.randint(2, 7)): box(R.choice(('led', 'led', 'led', 'ledb', 'stripglow')), x-.22+i*.028, f+.016, z+.034, .010, .004, .010, 0, small=True)
        if kind > .35:
            for i in range(6): box('black', x+.02+i*.036, f+.016, z+.02, .024, .003, .04, 0, small=True)
def laptop(x, y, z, a=0):
    """Open, seen from +y."""
    box('steel', x, y, z, .32, .22, .012, .004, (0, 0, a), small=True); f = (math.sin(a), -math.cos(a)); box('steel', x+f[0]*.12, y+f[1]*.12, z+.01, .32, .008, .21, .003, (.24, 0, a), small=True); box('ledb', x+f[0]*.113, y+f[1]*.113, z+.022, .29, .003, .18, 0, (.24, 0, a), small=True)
    for row in range(4): box('black', x-f[0]*(row*.026-.05), y-f[1]*(row*.026-.05), z+.012, .27, .018, .003, 0, (0, 0, a), small=True)
def neon(text, x, y, z, size):
    """Glowing letters on the back wall, read from inside the room."""
    c = bpy.data.curves.new('neon', 'FONT'); c.body = text; c.size = size; c.align_x = 'CENTER'; c.fill_mode = 'NONE'; c.bevel_depth = .010; c.bevel_resolution = 1; c.resolution_u = 3; c.space_character = 1.12
    o = bpy.data.objects.new('neon', c); B.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear()
    B.add(me, 'neon', 'globe', (x, y, z), (P/2, 0, P), True, True); print('neon tris', sum(len(p.vertices)-2 for p in me.polygons), flush=True); area(x, y+.25, z+.15, 2.0, .3, 14, (1, .25, .25))
def lane(m, pts, w):
    """A line painted on the floor."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): box(m, (x0+x1)/2, (y0+y1)/2, 0, math.hypot(x1-x0, y1-y0), w, .003, 0, (0, 0, math.atan2(y1-y0, x1-x0)))
    for x, y in pts[1:-1]: cyl(m, x, y, 0, w/2, .0032, seg=24, bevel=0)
def lab():
    B.MATS['globe'] = ((1., .17, .22), .5, 0, 6, 0); B.shell('screed'); entrance(); windows()       # in this room `globe` is the red of the neon sign
    # bare ceiling: two air ducts, a cable tray, long lamps
    for y in (5.9, 11.2):
        cyl('steel', 5.8, y, H-.36, .19, 17.6, seg=28, rot=(0, P/2, 0), bevel=0, small=False)
        for i in range(9): cyl('steel', 6.6+i*2, y, H-.36, .20, .03, seg=28, rot=(0, P/2, 0), bevel=0, small=True)
        for i in range(5): box('black', 7.6+i*4, y, H-.17, .02, .02, .17, 0, small=True); box('black', 8.6+i*3.4, y, H-.58, .34, .14, .03, .003, small=True)
    for s in (-.16, .16): box('black', 12, 8.6+s, 3.16, 10.4, .02, .05, 0)
    for i in range(42): box('black', 6.9+i*.248, 8.6, 3.165, .02, .32, .015, 0, small=True)
    for i in range(5): box('black', 7.4+i*2.3, 8.6, 3.2, .015, .015, .5, 0, small=True)
    for y in (7.75, 9.45): bar(11.75, y, 7.6, 2.72)
    bar(13.6, 3.6, 6.0, 2.75); bar(4.4, 3.3, 4.4, 2.75); bar(2.4, 11.8, 3.6, 2.6, False); bar(20.6, 6.0, 3.2, 2.75)
    for x, y in ((6.4, 8.6), (17.15, 8.0)): box('concrete', x, y, 0, .5, .5, H, .03, name='column', solid=True)
    # two rows of desks, back to back, with a felt screen between them
    fn = (B.props_dex, B.props_noor, B.props_sol, B.props_pax, B.props_dex, B.props_juniper)
    for i, (id, x, r) in enumerate((('iris', 9.45, 0), ('dex', 11.75, 0), ('noor', 14.05, 0), ('sol', 9.45, P), ('juniper', 11.75, P), ('pax', 14.05, P))): desk(id, x, 8.6+(.43 if r else -.43), r, dict(dual=1, fn=fn[i], lamp=1 if i % 2 else -1, lightkb=i in (1, 4), mat=('rug2', 'leather', 'teal')[i % 3]), 1.95)
    for i in range(3): box('felt', 9.45+i*2.3, 8.6, .62, 1.9, .035, .50, .012)
    box('rug', 11.75, 8.6, 0, 8.0, 4.6, .012, .004)
    for i, x in enumerate((10.6, 12.9)):       # power and network come down from the tray, and run in a basket under the desks
        cyl('steel', x, 8.6, .75, .028, 2.42, seg=16, bevel=0); [tube(('b2', 'black', 'b1')[k], [(x+.05+k*.03, 8.6, 3.18), (x+.10+k*.05, 8.6, 2.9), (x+.045+k*.012, 8.6, 2.4), (x+.036+k*.014, 8.6, 1.2)], .007, 6) for k in range(3)]
    box('black', 11.75, 8.6, .46, 6.7, .20, .05, .004)
    for i in range(6): x, s = 9.45+(i % 3)*2.3, -1 if i < 3 else 1; [tube(('black', 'b2', 'black')[k], [(x+dx, 8.6+s*.30, .70), (x+dx*.8, 8.6+s*.26, .56), (x+dx*.6+.1, 8.6+s*.12, .52)], .006, 6) for k, dx in enumerate((-.5, .1, .55))]
    for k in range(3): tube(('black', 'b2', 'b1')[k], [(8.5, 8.55+k*.05, .47), (8.25, 8.5+k*.06, .30), (8.12, 8.4+k*.07, .03), (8.02, 8.2+k*.1, .022)], .008, 6)
    # the way from the lift along the desks to the glass room, painted on the floor, with plants beside it
    lane('deepwall', [(3.3, 3.95), (3.3, 4.2), (5.0, 5.75), (16.9, 5.75), (18.6, 7.4), (18.6, 9.3)], .16); lane('mustard', [(3.05, 3.95), (3.05, 4.3), (4.9, 5.99), (16.8, 5.99), (18.35, 7.5), (18.35, 9.3)], .05)
    for x in (9.4, 13.4): box('walnut', x, 5.0, 0, 1.7, .40, .52, .008, solid=True); [snakeplant(x+dx, 5.0, .46, .55, 9) for dx in (-.55, 0, .55)]
    # planters close the rows
    for x in (7.75, 15.75): box('walnut', x, 8.6, 0, .42, 1.6, .62, .008, solid=True); [snakeplant(x, 8.6+dy, .56, .62, 11) for dy in (-.5, 0, .5)]
    # the glass room at the corner of the tower, with the lead at the head of the table
    frame(17.9, 9.4, 17.9, 15); frame(19.3, 9.4, 24, 9.4); box('black', 18.6, 9.4, 2.75, 1.4, .05, .06, .004); box('rug', 21.0, 12.2, 0, 4.4, 4.4, .014, .005)
    box('oak', 21.0, 12.3, .71, 1.25, 3.0, .045, .018, solid=True); [box('black', 21.0, y, .014, .7, .08, .70, .01) for y in (11.4, 13.2)]
    for i, (x, y, r) in enumerate([(19.95, 11.5, -1.57), (19.95, 12.4, -1.5), (22.05, 11.5, 1.6), (22.05, 12.4, 1.5)]): shell_chair(x, y, r, 'teal' if i % 2 else 'linen')
    B.chief_place(21.0, 14.2, P); pendant(21.0, 11.7, 1.9); pendant(21.0, 13.0, 1.9)
    # servers behind glass in the other corner
    box('graphite', 21.45, 1.3, 0, 5.0, 2.6, .02, 0); frame(18.95, 2.62, 22.3, 2.62); frame(18.95, 0, 18.95, 2.62); box('black', 23.15, 2.62, 2.75, 1.7, .05, .06, .004); COLL.append([19.4, 0, 23.4, 1.15])
    for i in range(6): rack(19.75+i*.66, .58, 40+i)
    for i in range(7): tube(('b2', 'b1', 'b3')[i % 3], [(19.9+i*.55, .5, 2.16), (19.9+i*.55, .5, 2.5), (20.2+i*.5, .45, 2.75), (20.4+i*.5, .4, H)], .012, 6)
    box('ledb', 21.4, 1.12, .03, 4.0, .012, .012, 0); area(21.4, 1.9, 2.7, 3.6, .5, 16, (.55, .78, 1)); bar(21.4, 1.75, 4.2, 2.66)
    # the whole back wall between lift and coffee is a whiteboard
    box('board', 10.7, .02, .85, 5.0, .03, 1.75, .004); box('steel', 10.7, .06, .80, 5.0, .07, .02, .004); drawing(10.7, .036, 5.0, 1.75, .85, (-1, 0), 3)
    for i in range(5): cyl(('b1', 'b2', 'black', 'b5', 'black')[i], 9.6+i*.15, .06, .822, .009, .13, seg=10, rot=(0, P/2, 0), small=True, bevel=.002)
    whiteboard(6.9, 12.1, 1.7, 1.15, .85, -1.05, 5); whiteboard(16.6, 4.9, 1.7, 1.15, .85, .35, 7)
    # standing together in the morning: a high table in front of the screen on the dark wall
    box('black', .06, 12.1, .85, .08, 3.5, 1.75, .01, name='wallframe'); cyl('walnut', 2.6, 12.1, 1.03, .55, .035, seg=48); cyl('black', 2.6, 12.1, 0, .035, 1.03, seg=16); cyl('black', 2.6, 12.1, 0, .32, .015, seg=40); collide(2.6, 12.1, 1.0, 1.0)
    for a in (.5, 2.4, 3.9): stool(2.6+.95*math.cos(a), 12.1+.95*math.sin(a), .74)
    mug(2.4, 12.2, 1.065, 'b2'); box('b2', 2.8, 12.0, 1.065, .22, .16, .02, .003, (0, 0, .4), small=True)
    # by the lift: a place to sit and wait for somebody
    B.kitchen(16.0, False); disc('rug', 7.3, 3.0, 2.0); sofa(8.75, 3.0, P/2, 2.3, 'sofa', 2); armchair(6.35, 4.35, -2.5); armchair(6.45, 1.75, -.55); pendant(7.2, 3.0, 2.0, .24); cyl('marble', 7.2, 3.0, .36, .46, .03, seg=48); cyl('black', 7.2, 3.0, .018, .03, .345, seg=14); cyl('black', 7.2, 3.0, .018, .24, .012, seg=32); collide(7.2, 3.0, .8, .8)
    mug(7.05, 3.1, .39, 'b6'); mug(7.4, 2.85, .39, 'b2'); box('b2', 7.25, 3.2, .39, .24, .17, .02, .003, (0, 0, .4), small=True); box('paper', 7.26, 3.2, .41, .23, .16, .012, .002, (0, 0, .2), small=True); cushion('mustard', 8.85, 3.75, .46, .40, .16, .38, .3, (0, 0, P/2+.2))
    # work standing up, in front of the board
    box('oak', 11.6, 2.5, 1.02, 2.5, .8, .045, .015, solid=True); [box('black', 11.6+s*1.1, 2.5+t*.3, 0, .05, .05, 1.02, .005) for s in (-1, 1) for t in (-1, 1)]; box('black', 11.6, 2.5, .22, 2.2, .04, .04, .004); [stool(x, 3.2, .74, m) for x, m in ((10.9, 'teal'), (12.3, 'leather'))]
    for x, a in ((10.9, .1), (12.25, -.12)): laptop(x, 2.55, 1.065, a)
    mug(11.6, 2.4, 1.065, 'b4'); [box(('b3', 'b6', 'b2')[i % 3], 11.45+(i % 3)*.1, 2.72-(i//3)*.1, 1.065, .076, .076, .003, 0, (0, 0, .1*i-.2), small=True) for i in range(6)]; neon('{ ship it }', 10.7, .075, 2.86, .42)
    # table tennis
    box('deepwall', 20.6, 6.0, .735, 2.74, 1.525, .025, .003, solid=True); [box('paper', 20.6, 6.0+s*.752, .7602, 2.74, .02, .0008, 0) for s in (-1, 1)]; [box('paper', 20.6+s*1.36, 6.0, .7602, .02, 1.525, .0008, 0) for s in (-1, 1)]; box('paper', 20.6, 6.0, .7602, 2.74, .008, .0008, 0); box('black', 20.6, 6.0, .761, .006, 1.80, .135, 0); box('paper', 20.6, 6.0, .896, .010, 1.80, .016, 0)
    for s in (-1, 1): box('black', 20.6+s*.85, 6.0, .66, .05, 1.3, .075, .004); [box('black', 20.6+s*.85, 6.0+t*.55, 0, .05, .05, .66, .004) for t in (-1, 1)]; cyl('sofa' if s < 0 else 'teal', 20.6+s*1.05, 6.0+s*.3, .762, .078, .012, seg=32, small=True); box('oak', 20.6+s*1.05+.115, 6.0+s*.3, .762, .10, .028, .018, .005, small=True)
    lathe('paper', [(0, 0), (.012, .003), (.02, .02), (.012, .037), (0, .04)], 19.9, 6.25, .762, 16)
    for q in ((7.4, 14.2, 1.1), (16.9, 14.2, 1.1, 'terracotta'), (.7, 9.0, 1.0)): fig(*q)
    monstera(10.8, 14.2, 1.0); monstera(14.2, 14.3, 1.1, 'ceramic'); monstera(23.3, 7.6, 1.1); fig(23.3, 4.0, 1.0); monstera(14.0, .7, .9, 'ceramic'); fig(5.3, .75, .9, 'terracotta')
    B.lights()

# ---------------------------------------------------------------- product and customers: a workshop table, a wall of notes, a place to show things, telephone booths
def notes(x0, x1, z0, z1, y, seed=2):
    R = random.Random(seed); cols = int((x1-x0)/.62); inks = ('b3', 'b6', 'b2', 'mustard', 'paper', 'leaf2', 'sofa')
    for c in range(cols):
        cx = x0+(c+.5)*(x1-x0)/cols; box('paper', cx, y+.004, z1-.13, .36, .004, .10, 0, small=True); box('black', cx, y+.007, z1-.085, .24, .002, .014, 0, small=True); m = inks[(c*3+seed) % len(inks)]; k = R.randint(9, 34) if c % 4 != 2 else 0
        if not k:      # a sheet with a sketch of a page and what people said about it
            for j, z in enumerate((z1-.86, z1-1.44)): box('paper', cx, y+.004, z, .42, .004, .52, 0, small=True); box(inks[(c+j) % 7], cx, y+.0075, z+.34, .34, .001, .13, 0, small=True); [box('black', cx-.17+w/2, y+.0075, z+.27-q*.055, w, .001, .010, 0, small=True) for q, w in enumerate((.30, .34, .22, .32, .18))]
        for i in range(k):
            col, row = i % 3, i//3; q = m if R.random() < .72 else R.choice(inks); x, z = cx+(col-1)*.125+R.uniform(-.008, .008), z1-.32-row*.135+R.uniform(-.008, .008)
            if z < z0: break
            a = R.uniform(-.06, .06); box(q, x, y+.004, z, .10, .004, .10, 0, (0, a, 0), small=True)
            for l in range(R.randint(1, 3)): box('black', x+R.uniform(-.008, .004), y+.0075, z+.072-l*.022, R.uniform(.035, .07), .001, .005, 0, (0, a, 0), small=True)
def booth(x, y, m):
    """A cabin for one person and a call. The door side looks to +y."""
    w, d, h = 1.24, 1.16, 2.28; box('walnut', x-w/2+.03, y, 0, .06, d, h, .012); box('walnut', x+w/2-.03, y, 0, .06, d, h, .012); box('walnut', x, y-d/2+.03, 0, w-.12, .06, h, .008); box('walnut', x, y, h, w, d, .07, .014); box('black', x, y, 0, w-.1, d-.04, .035, .004)
    box(m, x, y-d/2+.075, .10, w-.16, .03, h-.2, .012); [box(m, x+s*(w/2-.075), y-.04, .10, .03, d-.26, h-.2, .012) for s in (-1, 1)]
    box('oak', x, y-.30, 1.0, w-.2, .34, .03, .006); stool(x+.12, y+.10, .66, m); COLL.pop(); box('stripglow', x, y-.38, h-.05, w-.4, .05, .02, 0); mug(x-.3, y-.3, 1.03, 'b4'); box('steel', x+.05, y-.28, 1.03, .30, .21, .012, .003, small=True); box('steel', x+.05, y-.405, 1.04, .30, .008, .2, .003, (.22, 0, 0), small=True)
    for z, k in ((.035, .05), (h-.06, .06)): box('black', x, y+d/2-.03, z, w-.12, .04, k, .003)
    for s in (-1, 1): box('black', x+s*(w/2-.08), y+d/2-.03, .035, .04, .04, h-.05, .003)
    box('brass', x-w/2+.14, y+d/2+.005, 1.0, .02, .03, .28, .006, small=True); pane(x-w/2+.08, y+d/2-.03, x+w/2-.08, y+d/2-.03, .07, h-.05); COLL.append([x-w/2, y-d/2, x+w/2, y+d/2]); area(x, y-.1, h-.12, .6, .4, 5)
def globe(x, y, z, r=.13):
    L = bpy.data.lights.new('g', 'POINT'); L.energy = 9; L.color = (1, .76, .52); L.shadow_soft_size = r; o = bpy.data.objects.new('g', L); o.location = (x, y, z+r-.02-r*1.3); B.scene.collection.objects.link(o)
    tube('black', [(x, y, H), (x, y, z+r*1.9)], .004, 5); lathe('globe', [(0, 0), (r*.5, r*.12), (r*.87, r*.5), (r, r), (r*.87, r*1.5), (r*.5, r*1.87), (0, r*2)], x, y, z, 24); cyl('brass', x, y, z+r*1.88, r*.3, .03, seg=16, small=True, bevel=.003)
def pods(a, b, x, y, i):
    """Two desks that face each other, on a round rug. The people sit to the left and right."""
    fn = (B.props_iris, B.props_juniper, B.props_pax, B.props_noor, B.props_iris, B.props_dex); disc(('rug', 'rug2', 'rug')[i], x, y, 2.35, 0, .014)
    for id, s, k in ((a, -1, 0), (b, 1, 1)): desk(id, x+s*.42, y, -P/2 if s < 0 else P/2, dict(dual=1, fn=fn[i*2+k], lamp=s, lightkb=k, mat=('leather', 'rug2')[k]), 1.75)
    box('cork', x, y, .72, .03, 1.7, .40, .01); [box(rnd.choice(('paper', 'b3', 'b6', 'b2')), x+s*.018, y-.7+j*.2+rnd.uniform(-.03, .03), .80+rnd.uniform(0, .16), .003, .09, .11, 0, small=True) for s in (-1, 1) for j in range(7)]
def forum():
    B.shell('oak'); entrance(); windows()
    # felt discs under a white ceiling and a cloud of glass globes over the big table
    for i, (x, y, r) in enumerate(((8.4, 11.6, 1.5), (13.4, 12.0, 1.7), (18.5, 11.2, 1.5), (20.4, 5.6, 1.9), (6.6, 4.4, 1.4), (2.9, 2.5, 1.0), (2.7, 12.0, 1.4))):
        cyl(('teal', 'felt', 'mustard')[i % 3], x, y, H-.36, r, .06, seg=64, bevel=.02); [tube('black', [(x+r*.6*math.cos(a), y+r*.6*math.sin(a), H), (x+r*.6*math.cos(a), y+r*.6*math.sin(a), H-.3)], .004, 5) for a in (.3, 2.4, 4.5)]; cyl('globe', x, y, H-.385, r*.42, .02, seg=48, bevel=0); area(x, y, H-.42, r*.8, r*.8, 34*r, (1, .80, .60)); area(x, y, H-.27, r*1.5, r*1.5, 7*r, (1, .80, .60), True)
    R = random.Random(5)
    for i in range(11): globe(9.9+i*.42, 6.3+(.42 if i % 2 else -.36)+R.uniform(-.1, .1), 2.0+R.uniform(0, .75), R.choice((.10, .13, .17)))
    for x, y in ((6.05, 8.4), (16.4, 7.2)): cyl('plaster', x, y, 0, .27, H, seg=40, bevel=0); collide(x, y, .5, .5)
    # the workshop table: twelve hands can work at it
    box('oak', 12, 6.3, .88, 4.6, 1.35, .06, .02, solid=True); [box('black', 12+s*1.75, 6.3+t*.42, 0, .07, .07, .88, .006) for s in (-1, 1) for t in (-1, 1)]; box('black', 12, 6.3, .16, 3.5, .06, .05, .004); box('rug', 12, 6.3, 0, 6.6, 3.9, .014, .005)
    for i in range(4): stool(10.35+i*1.1, 7.35, .64, ('sofa', 'teal')[i % 2]); stool(10.35+i*1.1, 5.25, .64, ('teal', 'sofa')[i % 2])
    for i in range(46):       # paper everywhere: sheets, notes, a paper model of a page
        x, y = 12+R.uniform(-2.1, 2.1), 6.3+R.uniform(-.55, .55); big = R.random() < .3; box('paper' if big else R.choice(('b3', 'b6', 'b2', 'mustard')), x, y, .94+i*.0006, .297 if big else .076, .21 if big else .076, .002, 0, (0, 0, R.uniform(-.5, .5)), small=True)
        if big: [box('black', x+R.uniform(-.03, .03), y+(k-2)*.03, .9425+i*.0006, R.uniform(.1, .2), .005, .001, 0, small=True) for k in range(4)]
    for x, c in ((10.5, 'b6'), (11.9, 'b3'), (13.3, 'b2')): lathe('ceramic', [(0, 0), (.045, 0), (.045, .11), (.038, .11), (.038, .01), (0, .01)], x, 6.42, .94, 20); [tube(('b1', 'b2', 'black', 'b3', 'b6')[k % 5], [(x+.02*math.cos(k*1.3), 6.42+.02*math.sin(k*1.3), .95), (x+.045*math.cos(k*1.3), 6.42+.045*math.sin(k*1.3), 1.11)], .0045, 6) for k in range(6)]
    for x, y, c in ((10.9, 5.95, 'b4'), (12.7, 6.7, 'terracotta'), (13.8, 6.0, 'b2')): mug(x, y, .94, c)
    # the wall of notes, from the floor sign to the booths
    box('cork', 11.5, .02, .62, 7.0, .035, 2.35, .006); [box('oak', 11.5, .045, z, 7.0, .05, .03, .004) for z in (.60, 2.96)]; notes(8.1, 14.9, .78, 2.86, .038); box('stripglow', 11.5, .16, 3.10, 6.6, .03, .02, 0); box('black', 11.5, .16, 3.12, 6.6, .05, .03, .003)
    box('oak', 11.5, .30, .40, 4.4, .38, .05, .012); [box('black', 11.5+s*1.9, .30, 0, .05, .30, .40, .004) for s in (-1, 1)]; collide(11.5, .30, 4.4, .38)
    for i, m in enumerate(('teal', 'sofa', 'mustard')): booth(17.0+i*1.42, .66, m)
    # by the lift: a place to wait for whoever you came to see
    disc('rug', 6.7, 3.9, 1.6); armchair(6.0, 4.6, -2.35); armchair(7.5, 4.5, 2.3); cushion('teal', 6.5, 2.95, 0, .56, .56, .40, .2); collide(6.5, 2.95, .5, .5); cyl('marble', 6.75, 3.85, .40, .34, .03, seg=44); cyl('black', 6.75, 3.85, .018, .03, .385, seg=14); cyl('black', 6.75, 3.85, .018, .2, .012, seg=32); collide(6.75, 3.85, .55, .55); mug(6.65, 3.9, .43, 'b6'); box('mustard', 6.85, 3.75, .43, .22, .16, .018, .003, (0, 0, .5), small=True)
    # where things are shown: seats around the big screen, and the thing itself on a stand
    for i, (id, a, x, y) in enumerate((('iris', 'dex', 8.4, 11.7), ('noor', 'sol', 13.4, 12.0), ('juniper', 'pax', 18.5, 11.3))): pods(id, a, x, y, i)
    disc('rug', 20.4, 5.6, 2.3); sofa(20.3, 7.2, P, 2.4, 'sofa', 2); sofa(18.2, 5.4, -P/2, 2.0, 'linen', 2); cushion('teal', 21.6, 5.0, 0, .62, .62, .42, .2); collide(21.6, 5.0, .55, .55); cushion('mustard', 20.9, 4.1, 0, .56, .56, .38, .2); collide(20.9, 4.1, .5, .5)
    box('black', 23.55, 5.6, .55, .07, 1.78, 1.04, .008); [tube('black', [(23.6, 5.6+s*.7, .7), (23.3+s*.0, 5.6+s*.85, 0)], .018, 8) for s in (-1, 1)]; tube('black', [(23.6, 5.6, .7), (23.9, 5.6, 0)], .018, 8); collide(23.6, 5.6, .5, 1.8)
    cyl('marble', 20.3, 5.7, .34, .5, .035, seg=52); [tube('black', [(20.3+.34*math.cos(t), 5.7+.34*math.sin(t), .34), (20.3+.4*math.cos(t), 5.7+.4*math.sin(t), .018)], .012) for t in (.4, 2.5, 4.6)]; collide(20.3, 5.7, .9, .9); mug(20.1, 5.8, .375, 'b2'); box('b6', 20.45, 5.6, .375, .24, .17, .02, .003, (0, 0, .5), small=True)
    # the lead's corner: a round table behind glass
    frame(0, 9.6, 3.5, 9.6); frame(5.0, 10.9, 5.0, 15); box('black', 4.25, 9.6, 2.75, 1.5, .05, .06, .004); box('black', 5.0, 10.25, 2.75, .05, 1.35, .06, .004); box('black', 5.0, 9.6, 0, .05, .05, 2.8, .004)
    disc('rug', 2.6, 12.6, 2.0); box('walnut', 2.6, 12.75, .715, 2.1, 1.05, .04, .02, (0, 0, 0)); [box('black', 2.6+s*.8, 12.75, .015, .06, .7, .70, .008) for s in (-1, 1)]; collide(2.6, 12.75, 2.1, 1.05); B.chief_place(2.6, 13.85, P); shell_chair(2.1, 11.55, P+.15, 'linen'); shell_chair(3.1, 11.55, P-.2, 'teal'); pendant(2.6, 12.6, 1.95)
    box('black', .06, 12.1, .85, .08, 3.5, 1.75, .01, name='wallframe'); box('leather', 4.9, .5, .36, 1.4, .42, .07, .02); [box('black', 4.9+s*.6, .5, 0, .04, .38, .36, .004) for s in (-1, 1)]; collide(4.9, .5, 1.4, .42)
    for q in ((5.9, 14.2, 1.1), (16.0, 14.2, 1.2, 'terracotta'), (.7, 8.4, 1.0), (22.9, 13.6, 1.15), (16.4, 3.0, .9, 'terracotta')): fig(*q)
    for q in ((10.9, 14.2, 1.1), (21.3, 14.2, 1.0, 'ceramic'), (23.2, 8.6, 1.1), (23.2, 2.4, 1.1, 'ceramic'), (7.6, 2.2, .9)): monstera(*q)
    B.lights()

if __name__ == '__main__':
    name, stage = sys.argv[1], sys.argv[2]; {'lab': lab, 'forum': forum, 'studio': B.build}[name](); base = B.cycles
    def cycles(n): base(n); B.scene.render.threads_mode = 'FIXED'; B.scene.render.threads = 2; B.scene.cycles.use_denoising = False
    B.cycles = cycles; B.OUT = os.path.join(os.environ.get('OFFICE_OUT', B.OUT), 'floors', name); B.CACHE = os.path.join(B.CACHE, f'bake_{name}'); os.makedirs(B.CACHE, exist_ok=True)
    tri = lambda L: sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in L); print(name, 'objects', len(B.BIG), len(B.SMALL), 'tris', tri(B.BIG), tri(B.SMALL), flush=True)
    if stage == 'preview':
        cycles(10); B.scene.cycles.use_denoising = True; B.scene.render.resolution_x, B.scene.render.resolution_y = 800, 450; B.scene.view_settings.view_transform = 'AgX'; B.scene.view_settings.exposure = .3
        views = [((2.6, 1.6, 1.65), (14, 9, 1.2)), ((16.5, 9.4, 1.65), (9.5, 0, 1.1)), ((7.5, 5.2, 1.6), (22, 9, 1.0)), ((14.5, 6.4, 1.6), (0, 11, 1.4)), ((15.6, 5.0, 1.6), (22, .6, 1.1)), ((12, 7.5, 13), (12, 7.45, 0))]
        for i in map(int, sys.argv[4] if len(sys.argv) > 4 else '01234'): B.camera(*views[i]); B.scene.render.filepath = f'{sys.argv[3]}/{name}{i}.png'; bpy.ops.render.render(write_still=True); print('view', i, flush=True)
    if stage == 'bake':
        B.bake('--fast' in sys.argv, (864, 554, 1152), (24, 18, 20), dict(lift=True, **(dict(glass=GLASS, start=START[name], soft=SOFT[name]) if name in START else {}))); f = f'{B.OUT}/office.json'; meta = json.load(open(f))
        meta['bytes'] = [os.path.getsize(f'{B.OUT}/{n}') for n in ('floor.bin', 'room.bin', 'props.bin', 'floor.webp', 'room.webp')]; json.dump(meta, open(f, 'w'), indent=1); print('bytes', meta['bytes'], sum(meta['bytes']), flush=True)
