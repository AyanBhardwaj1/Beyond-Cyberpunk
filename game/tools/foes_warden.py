"""The Warden: a three-armed lifter that carried people out of high windows. Hangs under one wide ducted fan, with a rail all round for hands to hold."""
from foes_kit import *
from foes_marks import CELL

BODY = Loft([(.40, .015, .015, 2), (.415, .12, .12, 2), (.46, .205, .20, 2.2), (.54, .275, .265, 2.5), (.66, .325, .31, 2.8), (.82, .348, .33, 3), (1.00, .345, .325, 3), (1.14, .315, .30, 2.7), (1.24, .262, .255, 2.4), (1.31, .19, .19, 2.1), (1.345, .13, .13, 2)])


def finger(l=.175, w=.052, m=RUBBER):
    """one padded finger, hanging, curling towards +z"""
    path = [(0, 0, 0), (0, -l*.35, -.012), (0, -l*.7, -.004), (0, -l, .022)]; s = tube(bend(path, .05, 3), [w*.5, w*.54, w*.56, w*.55, w*.54, w*.52, w*.5, w*.47, w*.44, w*.30][:len(bend(path, .05, 3))], 10, m, flat=.62)
    return s + rbox(w*.86, l*.46, .020, .009, 2, CORAL).move(0, -l*.36, -.030)


def arm(M, k, sh):
    up, lo, ha = f'up{k}', f'lo{k}', f'ha{k}'; x, y, z = sh; M.bone(up, x, y, z); M.bone(lo, x, y-.50, z); M.bone(ha, x, y-1.0, z); at = lambda s, dy=0: s.move(x, y+dy, z)
    M.add(at(ball(.076, DARK, 18, 9)), up); M.add(at(limb([(.045, .050, .050), (.10, .058, .055), (.22, .062, .058), (.36, .055, .052), (.43, .047, .046)], 18, DARK)), up)
    U = Loft([(-.42, .060, .060, 2.6), (-.36, .071, .070, 2.8), (-.22, .080, .077, 3), (-.10, .072, .072, 2.7), (-.06, .060, .060, 2.4)]); M.add(at(U.shape(seg=24, m=CORAL)), up); M.add(at(U.plate(-62, 62, -.355, -.115, .011, .007, m=CORAL)), up); M.add(at(lathe([(.079, -.238), (.0845, -.234), (.0845, -.216), (.079, -.212)], 24, CREAM)), up)
    M.add(at(rod(.066, .118, 20, .008, STEEL, 'x'), -.50), lo); M.add(at(rod(.050, .132, 20, .006, DARK, 'x'), -.50), lo); M.add(at(rod(.036, .138, 16, .004, JOINT, 'x'), -.50), lo); M.add(at(rbox(.070, .10, .062, .020, 2, DARK), -.445), up)
    F = Loft([(-.445, .046, .046, 2.2), (-.40, .056, .057, 2.6), (-.30, .073, .076, 3), (-.18, .079, .083, 3), (-.09, .066, .070, 2.7), (-.045, .050, .052, 2.3)]); M.add(at(F.shape(seg=24, m=CREAM), -.50), lo); M.add(at(F.plate(-48, 48, -.33, -.13, .010, .006, m=CREAM), -.50), lo)
    M.add(at(F.shape([-.42, -.40, -.375, -.35], 24, cap=False).scale(1.035, 1, 1.035).paint(HAZARD), -.50), lo); M.add(at(tube([(.0, -.06, -.079), (.0, -.12, -.096), (.0, -.26, -.092), (.0, -.36, -.062)], .011, 7, RUBBER), -.50), lo)
    M.add(at(ball(.047, DARK, 16, 8), -1.0), ha); M.add(at(rod(.052, .030, 18, .006, STEEL), -1.045), ha); M.add(at(rbox(.150, .070, .130, .030, 3, RUBBER), -1.085), ha); M.add(at(rbox(.128, .052, .024, .011, 2, CORAL).move(0, 0, -.066), -1.085), ha); M.add(at(rod(.026, .012, 14, .003, JOINT), -1.122), ha)
    for i, (fx, fz, yaw) in enumerate([(-.046, .052, 180), (.046, .052, 180), (0, -.052, 0)]):
        b = f'f{k}{i}'; M.bone(b, x+fx, y-1.105, z+fz); M.add(finger().turn('y', yaw).move(x+fx, y-1.105, z+fz), b); M.add(rod(.017, .058, 10, .003, STEEL, 'x').move(x+fx, y-1.105, z+fz), b)


def build():
    M = Model('warden'); M.bone('body', 0, .95, 0)
    ys = [.40, .415, .437, .46, .50, .54, .60, .658, .664, .668, .674, .74, .82, .91, 1.0, 1.07, 1.128, 1.134, 1.138, 1.144, 1.19, 1.24, 1.28, 1.31, 1.33, 1.345]; b = BODY.shape(ys, 56, CREAM)
    for y in (.666, 1.136):       # two seams right round the shell
        k = abs(np.abs(b.P[:, 1]-y)) < .0045; c = b.P[k]; c[:, [0, 2]] *= .972; b.P[k] = c
    b = b.where(lambda x, y, z: y < .666, CORAL).where(lambda x, y, z: (abs(y-.666) < .004)|(abs(y-1.136) < .004), DARK); M.add(b, 'body', 34)
    M.add(lathe([(.262, .512), (.292, .500), (.312, .518), (.314, .546), (.296, .566), (.27, .560)], 56, RUBBER), 'body')                        # belly bumper
    M.add(BODY.plate(108, 252, .73, 1.09, .015, .009, m=CREAM, nu=16), 'body'); M.add(BODY.plate(-34, 34, .985, 1.10, .013, .008, m=CORAL, nu=8, nv=4), 'body')      # back shell, brow
    for s in (1, -1):
        M.add(BODY.plate(s*72-24, s*72+24, .76, 1.07, .014, .009, m=CORAL, nu=8), 'body')
        for i in range(4): M.add(rbox(.090, .010, .018, .005, 1, DARK).turn('y', s*72).move(*BODY.at(s*72, .84+i*.045, .016)), 'body')           # cooling slots
    M.add(rod(.060, .02, 20, .004, BELLY).move(0, .402, 0), 'body'); M.add(lathe([(.062, .392), (.078, .392), (.088, .404), (.086, .424), (.064, .424)], 24, STEEL), 'body')
    M.add(lathe([(.13, 1.33), (.150, 1.335), (.150, 1.352), (.112, 1.36), (.105, 1.42), (.135, 1.435), (.135, 1.46)], 28, DARK), 'body')
    # eye: a lamp on a ball, with a lid that gives it a look
    ez = .325; M.add(lathe([(.128, -.03), (.158, -.022), (.166, .004), (.156, .026), (.130, .028)], 32, DARK).turn('x', 90).move(0, .82, ez-.012), 'body')
    M.bone('eye', 0, .82, ez-.03); M.add(ball(.128, DARK, 28, 14).move(0, .82, ez-.03), 'eye'); e = lambda s: s.turn('x', 90).move(0, .82, ez-.03)
    M.add(e(lathe([(.070, .098), (.092, .098), (.098, .108), (.096, .124), (.086, .128), (.080, .118), (.074, .110)], 32, STEEL)), 'eye'); M.add(e(lathe([(.056, .105), (.0785, .109), (.0785, .117), (.056, .113)], 32, EYE)), 'eye'); M.add(e(lathe([(.056, .1125), (.046, .124), (.026, .131), (.0, .133)], 28, GLASS)), 'eye'); M.add(e(rod(.020, .006, 16, .002, EYE).move(0, .1335, 0)), 'eye')
    M.bone('lid', 0, .82, ez-.03); M.add(shell(.139, .150, 88, 24, 88).move(0, .82, ez-.03).paint(CORAL), 'lid', 40)
    for s in (1, -1): M.add(rod(.026, .024, 14, .004, STEEL, 'x').move(s*.146, .82, ez-.03), 'lid')
    # the duct: a fat round lip, a lit line right round it, a rail to hold
    y0 = 1.46; M.bone('ring', 0, y0, 0); prof = bend([(.628, -.105), (.80, -.112), (.846, -.055), (.858, .055), (.805, .135), (.70, .142), (.632, .085)], .055, 4, closed=True); d = lathe([(r, y+y0) for r, y in prof], 72, CREAM, closed=True)
    d = d.where(lambda x, y, z: np.hypot(x, z) < .655, DARK).where(lambda x, y, z: (np.hypot(x, z) > .80)&(y < y0-.012), CORAL); M.add(d, 'ring', 30)
    M.add(lathe([(.838, y0-.012), (.861, y0-.010), (.861, y0+.012), (.838, y0+.014)], 72, STATE), 'ring'); M.add(lathe([(.838, y0-.022), (.867, y0-.020), (.867, y0-.010), (.838, y0-.008)], 72, DARK), 'ring'); M.add(lathe([(.838, y0+.012), (.866, y0+.013), (.866, y0+.023), (.838, y0+.025)], 72, DARK), 'ring')
    for a in range(0, 360, 120):
        r = math.radians(a+60); M.add(join(*[rbox(.052, .034, .56, .014, 2, DARK).move(0, yy, .36) for yy in (-.075,)]).turn('y', a+60).move(0, y0, 0), 'ring'); c = (math.sin(r)*.752, y0+.140, math.cos(r)*.752)
        M.add(lathe([(.0, 0), (.048, 0), (.052, .008), (.046, .018), (.036, .018)], 18, DARK).move(*c), 'ring'); M.add(lathe([(.034, .014), (.034, .034), (.025, .048), (.0, .053)], 16, BEACON).move(*c), 'ring')
    M.add(rod(.122, .115, 28, .012, CREAM).move(0, y0-.03, 0), 'ring'); M.add(lathe([(.09, .02), (.082, .055), (.05, .082), (.0, .092)], 24, CORAL).move(0, y0+.012, 0), 'ring')
    t = np.radians(np.arange(48)*7.5)
    for rr, hh in ((.26, .095), (.42, .108), (.56, .112)): M.add(tube([(math.sin(a)*rr, y0+hh, math.cos(a)*rr) for a in t], .0055, 5, DARK, closed=True), 'ring')
    for a in range(0, 360, 30): M.add(tube([(0, y0+.070, .115), (0, y0+.098, .26), (0, y0+.110, .45), (0, y0+.100, .645)], .0055, 5, DARK).turn('y', a), 'ring')
    M.add(tube([(math.sin(a)*.775, y0-.215, math.cos(a)*.775) for a in np.radians(np.arange(60)*6)], .0165, 8, HOLD, closed=True), 'ring')
    for a in range(0, 360, 40): M.add(tube(bend([(0, y0-.10, .735), (0, y0-.165, .775), (0, y0-.215, .775)], .03, 3), .011, 6, STEEL).turn('y', a), 'ring'); M.add(rbox(.034, .046, .046, .012, 1, RUBBER).move(0, y0-.213, .775).turn('y', a), 'ring')
    for name, y, tw in (('fanA', .034, 1), ('fanB', -.022, -1)):
        M.bone(name, 0, y0+y, 0); bl = []
        for r, ch, ang in ((.115, .085, 40), (.25, .115, 30), (.42, .118, 21), (.612, .080, 14)):
            a = math.radians(ang*tw); q = []
            for u, v in ((-.5, 0), (-.2, .010), (.15, .009), (.5, 0), (.15, -.003), (-.2, -.004)): X, Y = u*ch, v; q.append((X*math.cos(a)-Y*math.sin(a), y0+y+X*math.sin(a)+Y*math.cos(a), r))
            bl.append(q)
        B = fix(grid(bl, closed_u=True)); M.add(ring(lambda i: B, 7).paint(DARK), name, 50); M.add(rod(.118, .030, 24, .006, STEEL).move(0, y0+y, 0), name)
    # slings: what people sat in
    for k, s in (('slL', 1), ('slR', -1)):
        x = s*.255; M.bone(k, x, .60, .0); p = bend([(0, .60, -.13), (.012*s, .40, -.135), (.02*s, .30, -.06), (.02*s, .30, .06), (.012*s, .40, .135), (0, .60, .13)], .10, 5); M.add(tube(p, .032, 8, STRAP, flat=.16, up=(1, 0, 0)).move(x, 0, 0), k); M.add(rbox(.018, .055, .15, .008, 2, RUBBER).move(x+.02*s, .302, 0), k)
        for z in (-.13, .13): M.add(rbox(.030, .044, .078, .010, 2, STEEL).move(x, .598, z), 'body')
    for k, a in enumerate((58, -58, 180)):
        r = math.radians(a); M.add(rbox(.17, .17, .13, .045, 3, CORAL).move(0, .655, .285).turn('y', a), 'body'); M.add(rod(.084, .06, 20, .010, DARK).turn('x', 90).move(0, .640, .340).turn('y', a), 'body'); arm(M, k, (math.sin(r)*.375, .635, math.cos(r)*.375))
    for a in (14, 134, 254): r = math.radians(a); M.decal(CELL['name'], 'ring', (math.sin(r)*1.2, y0-.062, math.cos(r)*1.2), (-math.sin(r), 0, -math.cos(r)), (0, 1, 0), .44, .055, (12, 2))
    M.decal(CELL['mark'], 'body', (0, .955, -1), (0, 0, 1), (0, 1, 0), .21, .21); M.decal(CELL['two'], 'body', (0, .785, -1), (0, 0, 1), (0, 1, 0), .24, .06)
    for a in (20, 200): r = math.radians(a); M.decal(CELL['hold'], 'ring', (math.sin(r)*.752, 2.2, math.cos(r)*.752), (0, -1, 0), (-math.sin(r), 0, -math.cos(r)), .30, .06)
    for k, a in enumerate((58, -58, 180)): r = math.radians(a); M.decal(CELL['w17'], f'lo{k}', (math.sin(r)*.375, -.10, math.cos(r)*.375+.5), (0, 0, -1), (0, 1, 0), .075, .10, (4, 4))
    return M
