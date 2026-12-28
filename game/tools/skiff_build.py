"""The Lark, Reid's old ambulance skiff: python skiff_build.py [--look out.png[:yaw[:elev]]] [--span m] [--at x,y,z] [--shut]. Writes assets/skiff/lark.bin, lark_far.bin, lark.json, marks.webp

A stretcher that learned to fly: a narrow keel with a pad to lie on, hung between two long poles whose rear ends are still the grips two people once carried it by.
Metres, y up, +z the bow, +x its left. Origin in the middle of the keel. Bones: hull, lamp (floodlight), drum (winch), rail (the litter, slides back), and the ribs of the
light vanes, which are modelled folded: lying aft along the poles from their hinge. src/skiff/model.js turns them out.
"""
import sys, os, json, math
import bpy  # noqa: F401  brings mathutils
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import foes_kit as K
from foes_kit import Loft, rbox, tube, rod, bend, lathe, Model
from foes_marks import text
from PIL import Image, ImageDraw
COAT, PLATE, PAD, STEEL, DARK, GLASS, CLOTH, GHOST, LINE, CELL, FLOOD, BEACON, EDGE, LOUVRE = range(14)
OUT = os.path.join(D, '..', 'assets', 'skiff'); os.makedirs(OUT, exist_ok=True)
# where the vanes hinge and how long their ribs are: src/skiff/model.js reads the same numbers from lark.json
VANES = [dict(name='R', at=(.485, .085, -.42), ribs=(1.34, 1.42, 1.22)), dict(name='F', at=(.470, .085, 1.02), ribs=(.66, .74))]
S = 512; KQ = 3
def marks(path):
    im = Image.new('L', (S*KQ, S//2*KQ), 0); d = ImageDraw.Draw(im)
    text(d, 'LARK', 10, 14, 230, 62, 15); text(d, 'WARD RESCUE', 262, 14, 240, 22, 5.5); text(d, '7', 262, 48, 30, 40, 9); text(d, 'LIFT HERE', 310, 52, 190, 20, 5)
    for i in range(7): x = 8+i*30; d.polygon([(x*KQ, 180*KQ), ((x+15)*KQ, 180*KQ), ((x+45)*KQ, 120*KQ), ((x+30)*KQ, 120*KQ)], fill=255)
    d.line([(300*KQ, 170*KQ), (420*KQ, 170*KQ)], fill=255, width=9*KQ); d.line([(392*KQ, 144*KQ), (424*KQ, 170*KQ), (392*KQ, 196*KQ)], fill=255, width=9*KQ, joint='curve')
    im.resize((S, S//2), Image.LANCZOS).convert('RGB').save(path, quality=88, method=6)
uv = lambda x, y, w, h: (x/S, y/(S/2), (x+w)/S, (y+h)/(S/2))
MARK = dict(name=uv(0, 4, 252, 82), ward=uv(254, 6, 256, 38), seven=uv(254, 42, 44, 52), lift=uv(302, 44, 206, 36), bars=uv(4, 116, 256, 68), arrow=uv(294, 136, 136, 68))

along = lambda rows: Loft([(z, hw, hh, e, 0, -y) for z, hw, hh, e, y in rows])          # a hull from cross sections: z, half width, half height, squareness, middle
fore = lambda s: s.turn('x', 90)                                                       # lofts stand on end: lay them down, bow forward
def tapered(p, q, w0, h0, w1, h1, m, r=.35):
    """a flat bar from p to q, w across (sideways), h thick"""
    p, q = np.asarray(p, float), np.asarray(q, float); t = q-p; l = np.linalg.norm(t); t /= l; s = np.cross((0, 1, 0), t); s /= np.linalg.norm(s); u = np.cross(t, s); P = []
    for k in (0, .012/l, .5, 1-.012/l, 1):
        e = .72 if k in (0, 1) else 1; w, h = (w0+(w1-w0)*k)/2*e, (h0+(h1-h0)*k)/2*e; c = p+t*l*k; b = min(w, h)*r
        P.append([c+s*x+u*y for x, y in ((w-b, -h), (w, -h+b), (w, h-b), (w-b, h), (b-w, h), (-w, h-b), (-w, b-h), (b-w, -h))])
    g = K.grid(P, closed_u=True); n = 8
    for j, up in ((0, False), (len(P)-1, True)): k = len(g.P); g = K.Shape(np.vstack([g.P, np.mean(P[j], 0)]), np.vstack([g.T, [(k, j*n+i, j*n+(i+1)%n) if up else (k, j*n+(i+1)%n, j*n+i) for i in range(n)]]))
    return K.fix(g).paint(m)

HULL = along([(-1.62, .085, .060, 3.0, .015), (-1.50, .130, .085, 3.4, .010), (-1.15, .165, .118, 3.8, -.010), (-.60, .190, .135, 4.0, -.025), (0, .200, .138, 4.0, -.028), (.55, .188, .128, 3.8, -.020), (1.05, .150, .108, 3.4, 0), (1.45, .098, .092, 3.0, .028), (1.78, .046, .084, 2.6, .060), (1.93, .016, .076, 2.4, .078)])

def build():
    M = Model('lark'); M.bone('hull')
    zs = [-1.62, -1.57, -1.50, -1.32, -1.15, -.88, -.60, -.30, 0, .28, .55, .80, 1.05, 1.25, 1.45, 1.62, 1.78, 1.87, 1.93]
    M.add(fore(HULL.shape(zs, 30, COAT)), 'hull', 32)
    # the coat is laid on in plates over the old hull: two long flanks and a bow cap in the old colour
    at = lambda th, z, off: (lambda p: np.array((p[0], -p[2], p[1])))(HULL.at(th, z, off))
    flank = lambda s, a, b, z0, z1, h, m, nv: fore(HULL.plate(min(s*a, s*b), max(s*a, s*b), z0, z1, h, .008, m=m, nu=8, nv=nv))
    for s in (1, -1):
        M.add(flank(s, 62, 118, -1.36, -.30, .013, PLATE, 12), 'hull', 34); M.add(flank(s, 60, 120, -.24, 1.02, .013, PLATE, 14), 'hull', 34); M.add(flank(s, 52, 124, 1.10, 1.74, .011, GHOST, 9), 'hull', 34)
        # the line of light, let into the flank from bow to stern, broken once
        M.add(tube([at(s*90, z, .0145) for z in np.linspace(-.20, 1.00, 14)], .0062, 5, LINE), 'hull'); M.add(tube([at(s*90, z, .0145) for z in np.linspace(-1.30, -.36, 10)], .0062, 5, LINE), 'hull')
        # the lumen cell shows through a row of slots low on the flank
        for i in range(6): M.add(rbox(.012, .040, .080, .005, 2, CELL).turn('z', s*-44).move(*at(s*46, -1.18+i*.13, .004)), 'hull')
    M.add(rbox(.070, .060, 2.20, .022, 3, DARK).move(0, -.165, -.14), 'hull'); M.add(rbox(.040, .030, 1.30, .012, 2, STEEL).move(0, -.200, -.30), 'hull')
    # the two poles. Seen from above they close at the bow like a boat, and run out behind into grips
    for s in (1, -1):
        pole = bend([(s*.030, .092, 1.90), (s*.30, .092, 1.50), (s*.440, .085, 1.08), (s*.455, .085, -.30), (s*.440, .085, -1.62)], .26, 7); M.add(tube(pole, .030, 10, COAT, flat=.80, up=(0, 1, 0)), 'hull', 50)
        M.add(tube([(s*.440, .085, -1.60), (s*.438, .087, -1.78), (s*.432, .096, -2.06)], [.027, .026, .024], 10, STEEL), 'hull'); M.add(tube([(s*.436, .090, -1.80), (s*.434, .093, -1.94), (s*.431, .098, -2.09)], [.035, .037, .034], 12, PAD), 'hull', 46)
        for z in (-1.83, -1.89, -1.95, -2.01): M.add(lathe([(.034, -.006), (.0395, 0), (.034, .006)], 12, PAD).turn('x', 90).move(s*.434, .093, z), 'hull')
        # light on the outer edge of each pole
        M.add(tube([(s*x, .085, z) for x, z in ((.4705, .88), (.4760, .50), (.4840, .10), (.4860, -.22))], .0058, 5, LINE), 'hull'); M.add(tube([(s*x, .085, z) for x, z in ((.4835, -.62), (.4775, -1.05), (.4700, -1.50))], .0058, 5, LINE), 'hull')
        # struts: swept, flat, with the bolts they always had
        for z0, z1, w in ((1.12, .98, .085), (.30, .16, .10), (-.52, -.66, .10), (-1.28, -1.42, .080)):
            hw = HULL.row(z0)[1]; M.add(tapered((s*(hw-.02), .010, z0), (s*.440, .080, z1), w, .034, w*.62, .026, PLATE), 'hull', 30); M.add(rod(.022, .012, 12, .004, STEEL).move(s*.385, .094, z1+.012), 'hull')
        # hinge housings of the vanes
        for v in VANES:
            x, y, z = v['at']; M.add(rod(.052, .078, 20, .012, DARK).move(s*x, y, z), 'hull'); M.add(rod(.034, .094, 18, .005, STEEL).move(s*x, y, z), 'hull'); M.add(rbox(.075, .058, .20, .020, 3, COAT).move(s*(x-.035), y, z), 'hull')
        # grips: a bar rises from the poles, bends in and ends in his hands
        M.add(tube(bend([(s*.436, .095, .86), (s*.400, .245, .93), (s*.300, .268, .965), (s*.205, .262, .985)], .07, 5), .0155, 9, STEEL), 'hull', 50); M.add(tube([(s*.345, .262, .953), (s*.300, .268, .965), (s*.215, .263, .983)], [.0235, .0245, .023], 12, PAD), 'hull', 50); M.add(rbox(.018, .030, .055, .007, 2, LINE).move(s*.195, .262, 1.000), 'hull')
        # knees and feet
        M.add(rbox(.125, .040, .24, .019, 3, PAD).turn('x', -6).move(s*.135, .135, -.86), 'hull'); M.add(tube(bend([(s*.10, .045, -1.27), (s*.21, .080, -1.30), (s*.345, .080, -1.32)], .05, 3), .015, 8, STEEL), 'hull'); M.add(rod(.022, .130, 12, .005, PAD, 'x').move(s*.275, .080, -1.312), 'hull')
    M.add(lathe([(0, -.05), (.040, -.045), (.050, -.02), (.052, .03), (.040, .055), (0, .060)], 18, DARK).turn('x', 90).move(0, .090, 1.905), 'hull')        # the nose where the poles meet
    # what he lies on: one pad from hip to collarbone in three quilted pieces, higher towards the bow
    for z, y, w, l, a in ((-.36, .140, .285, .36, -2), (.03, .168, .300, .34, -6), (.40, .214, .275, .33, -9)): M.add(rbox(w, .075, l, .034, 4, PAD).turn('x', a).move(0, y, z), 'hull', 60); M.add(rbox(w*.52, .012, l*.62, .005, 2, CLOTH).turn('x', a).move(0, y+.036, z), 'hull')
    M.add(rbox(.20, .10, .92, .030, 3, DARK).turn('x', -5).move(0, .105, .06), 'hull')
    M.add(fore(HULL.plate(157, 203, .70, 1.42, .020, .010, m=COAT, nu=8, nv=9)), 'hull', 34)
    # screen: a low bent pane in a dark hoop, open above his head
    a = np.radians(np.linspace(-78, 78, 15)); hoop = lambda r, y, z, k: [(r*math.sin(t), y+k*math.cos(t), z+.10*math.cos(t)) for t in a]; lo, hi = np.array(hoop(.215, .110, 1.27, .012)), np.array(hoop(.175, .215, 1.10, .155)); pts = [lo+(hi-lo)*t+np.array([(0, .012*math.sin(t*math.pi), .035*math.sin(t*math.pi))]*len(a)) for t in np.linspace(0, 1, 6)]
    M.add(K.grid(pts).paint(GLASS), 'hull', 80); M.add(K.grid(pts, flip=True).paint(GLASS).move(0, -.004, -.006), 'hull', 80); M.add(tube(hi, .0085, 7, DARK), 'hull', 60); M.add(tube(lo, .0110, 7, DARK), 'hull', 60)
    for i in (0, -1): M.add(tube([lo[i], hi[i]], .0085, 7, DARK), 'hull', 60)
    # stern: a stack of louvres in the keel and one at the end of each pole, light instead of fire
    for i, y in enumerate((-.030, .004, .038)): M.add(rbox(.150-.02*abs(i-1), .015, .050, .005, 2, LOUVRE).move(0, y+.012, -1.618), 'hull')
    M.add(rbox(.205, .150, .055, .024, 3, DARK).move(0, .015, -1.575), 'hull')
    for s in (1, -1): M.add(rbox(.066, .090, .150, .020, 3, DARK).move(s*.440, .035, -1.50), 'hull'); M.add(rbox(.040, .012, .030, .004, 1, LOUVRE).move(s*.440, .050, -1.582), 'hull'); M.add(rbox(.040, .012, .030, .004, 1, LOUVRE).move(s*.440, .020, -1.582), 'hull')
    # the beacon he never took off, dark, on its bent stalk
    M.add(tube(bend([(-.440, .11, -1.36), (-.440, .27, -1.40), (-.430, .31, -1.44)], .05, 3), .010, 7, STEEL), 'hull'); M.add(lathe([(0, 0), (.032, 0), (.036, .022), (.028, .052), (0, .062)], 14, BEACON).move(-.429, .312, -1.442), 'hull'); M.add(lathe([(.037, -.010), (.040, 0), (.037, .010)], 14, DARK).move(-.429, .312, -1.442), 'hull')
    # gear rail on the left pole: clamps, a canister, a coiled line, a folded splint
    M.add(tube([(.505, .040, .70), (.505, .040, -.22)], .010, 7, STEEL), 'hull')
    for z in (.66, .24, -.18): M.add(rbox(.050, .070, .034, .010, 2, DARK).move(.487, .058, z), 'hull')
    M.add(rod(.040, .26, 16, .012, GHOST, 'z').move(.545, .020, .45), 'hull'); M.add(rod(.0425, .030, 16, .004, DARK, 'z').move(.545, .020, .45), 'hull'); M.add(rod(.022, .035, 12, .004, STEEL, 'z').move(.545, .020, .595), 'hull')
    for i in range(3): M.add(lathe([(.050+.004*i, -.007), (.058+.004*i, 0), (.050+.004*i, .007)], 18, CLOTH).turn('z', 90).move(.532+.013*i, .020, .05), 'hull')
    M.add(rbox(.020, .055, .30, .008, 2, CLOTH).move(-.500, .050, .42), 'hull'); M.add(rbox(.024, .016, .32, .006, 2, STEEL).move(-.503, .082, .42), 'hull')
    # floodlight under the bow, on its own hinge: a slot, not an eye
    M.bone('lamp', 0, -.100, 1.18); M.add(rbox(.250, .062, .105, .024, 3, DARK).move(0, -.128, 1.20), 'lamp'); M.add(rbox(.208, .024, .020, .008, 2, FLOOD).move(0, -.128, 1.252), 'lamp'); M.add(rbox(.262, .014, .085, .005, 2, COAT).move(0, -.093, 1.222), 'lamp')
    for s in (1, -1): M.add(rod(.020, .030, 12, .005, STEEL, 'x').move(s*.135, -.110, 1.18), 'lamp')
    # winch under the keel: the tow line comes from here
    M.bone('drum', 0, -.225, -1.02); M.add(lathe([(.020, -.085), (.078, -.085), (.080, -.072), (.050, -.066), (.052, 0), (.050, .066), (.080, .072), (.078, .085), (.020, .085)], 22, lambda r, y: STEEL if abs(y) > .06 else CLOTH).turn('z', 90).move(0, -.225, -1.02), 'drum')
    for i in range(3): M.add(rod(.010, .176, 8, .003, DARK, 'x').move(.0, -.225+.060*math.cos(i*2.094), -1.02+.060*math.sin(i*2.094)), 'drum')
    for s in (1, -1): M.add(rbox(.018, .150, .120, .008, 2, DARK).move(s*.106, -.180, -1.02), 'hull')
    M.add(rbox(.10, .036, .050, .012, 2, DARK).move(0, -.262, -1.145), 'hull')
    # the litter: nested over the stern, slides back when somebody has to be carried
    M.bone('rail', 0, .150, -1.10); fr = [(.185, .150, -.98), (.185, .150, -1.66), (.150, .150, -1.74), (-.150, .150, -1.74), (-.185, .150, -1.66), (-.185, .150, -.98)]; M.add(tube(bend(fr, .05, 3), .0125, 8, STEEL), 'rail', 50); M.add(rbox(.335, .012, .70, .005, 2, CLOTH).move(0, .150, -1.34), 'rail')
    for z in (-1.10, -1.36, -1.58): M.add(rbox(.385, .016, .050, .006, 2, PAD).move(0, .156, z), 'rail'); M.add(rbox(.045, .024, .060, .008, 2, STEEL).move(.12, .162, z), 'rail')
    # the ribs. Blade cross section, light along the trailing edge, a heel at the hinge
    for v in VANES:
        for s, n in ((1, 'L'), (-1, 'R')):
            x, y, z = v['at']
            for i, l in enumerate(v['ribs']):
                b = f"{v['name']}{n}{i}"; py = y+(i-(len(v['ribs'])-1)/2)*.020; M.bone(b, s*x, py, z); w = .058 if v['name'] == 'R' else .046
                M.add(tapered((s*x, py, z), (s*x, py, z-l*.55), w, .0135, w*.70, .010, COAT), b, 30); M.add(tapered((s*x, py, z-l*.54), (s*x, py, z-l), w*.66, .0095, .012, .005, PLATE), b, 30); M.add(rod(.030, .018, 14, .005, DARK).move(s*x, py, z), b)
                M.add(tube([(s*(x+w*.36), py+.0062, z-.06), (s*(x+w*.24), py+.0052, z-l*.55), (s*(x+.004), py+.003, z-l*.985)], [.0040, .0034, .0022], 4, EDGE), b)
    # what is left of the old paint
    for s in (1, -1): M.decal(MARK['name'], 'hull', (s*2, -.055, .52), (-s, 0, 0), (0, 1, 0), .30, .080, (10, 3)); M.decal(MARK['ward'], 'hull', (s*2, -.050, -.86), (-s, 0, 0), (0, 1, 0), .44, .066, (10, 2))
    return M

def pose(open_=1.0):
    """the ribs turned out, for a look"""
    P = {}
    for v, ang in ((VANES[0], (52, 84, 112)), (VANES[1], (60, 96))):
        for s, n in ((1, 'L'), (-1, 'R')):
            for i, a in enumerate(ang): P[f"{v['name']}{n}{i}"] = (K.rot('z', s*9*open_)@K.rot('y', -s*a*open_), (0, 0, 0))
    return P

if __name__ == '__main__':
    A = sys.argv[1:]; opt = {}; shut = '--shut' in A; A = [a for a in A if a != '--shut']
    while A: a = A.pop(0); opt.setdefault(a[2:], []).append(A.pop(0))
    dull = ((.2, .2, .2), .5, 0); K.PAL.clear(); K.PAL.update({COAT: ((.016, .019, .026), .42, .15), PLATE: ((.028, .033, .043), .36, .2), PAD: ((.020, .020, .022), .82, 0), STEEL: ((.36, .37, .38), .32, 1), DARK: ((.030, .033, .038), .5, .6), GLASS: ((.010, .016, .020), .05, 0), CLOTH: ((.055, .050, .045), .92, 0), GHOST: ((.30, .27, .21), .55, 0), LINE: ((1, .42, .08), .4, 0), CELL: ((1, .55, .16), .4, 0), FLOOD: ((1, .93, .80), .3, 0), BEACON: ((.35, .05, .03), .2, 0), EDGE: ((1, .50, .13), .4, 0), LOUVRE: ((1, .50, .13), .4, 0), 14: dull, 15: dull}); K.STATE, K.BELLY = LINE, LOUVRE
    marks(os.path.join(OUT, 'marks.webp')); info = dict(marks=os.path.getsize(os.path.join(OUT, 'marks.webp')), vanes=VANES)
    for far in (1, 0):
        K.Q[0] = (.95, .36)[far]; m = build().finish(rays=int(opt.get('rays', ['36'])[0]), reach=.5); r = m.write(os.path.join(OUT, 'lark'+('_far' if far else '')+'.bin')); print('far' if far else 'near', r['tris'], 'triangles', r['verts'], 'vertices', len(m.bones), 'bones', r['bytes'], 'bytes', flush=True)
        if far: back = dict(file=r['file'], bytes=r['bytes'], tris=r['tris'])
    json.dump({**r, 'far': back, **info}, open(os.path.join(OUT, 'lark.json'), 'w'), separators=(',', ':'))
    for l in opt.get('look', []): p = l.split(':'); K.preview(m, p[0], float(p[1]) if len(p) > 1 else 30, float(p[2]) if len(p) > 2 else 12, float(opt.get('span', ['2.6'])[0]), tuple(map(float, opt.get('at', ['0,0,-.05'])[0].split(','))), size=(900, 560), spp=12, pose=None if shut else pose())
