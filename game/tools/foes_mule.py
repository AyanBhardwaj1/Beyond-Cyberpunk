"""The Mule: a walking carrier, three metres tall. It brought blankets, water and people who could not walk through streets no truck could use. Painted plates over a dark frame; they come off one by one."""
from foes_kit import *
from foes_marks import CELL
FINE = (.55, .25); REACH = 1.0
FRAME = Loft([(1.36, .30, .78, 2.6), (1.44, .44, .98, 3), (1.62, .54, 1.12, 3.4), (1.90, .58, 1.18, 3.6), (2.16, .55, 1.14, 3.4), (2.32, .46, 1.02, 3), (2.40, .32, .84, 2.8)])
SHELL = Loft([(1.40, .47, 1.00, 2.8), (1.50, .56, 1.12, 3.1), (1.66, .625, 1.20, 3.4), (1.92, .655, 1.24, 3.6), (2.18, .625, 1.20, 3.4), (2.34, .55, 1.10, 3), (2.42, .47, 1.00, 2.8)])
HIP = [('FL', 1, 1), ('FR', -1, 1), ('BL', 1, -1), ('BR', -1, -1)]


def plate(M, name, th0, th1, y0, y1, m, nu=12, nv=8):
    a = math.radians((th0+th1)/2); c = SHELL.at((th0+th1)/2, (y0+y1)/2); M.bone(name, *c)
    M.add(SHELL.plate(th0, th1, y0, y1, .050, .020, m=m, nu=nu, nv=nv), name, 32); inner = SHELL.plate(th0+1, th1-1, y0+.015, y1-.015, .010, .004, m=DARK, nu=max(4, nu//2), nv=4); M.add(Shape(inner.P, inner.T[:, ::-1], inner.m), name, 50)
    for t in (th0+(th1-th0)*.17, th1-(th1-th0)*.17):
        for y in (y0+(y1-y0)*.15, y1-(y1-y0)*.15): p, q = SHELL.at(t, y, .047), SHELL.at(t, y, .060); d = (q-p)/np.linalg.norm(q-p); M.add(tube([p, q], .020, 7, STEEL), name)


def leg(M, tag, sx, sz):
    x, y, z = sx*.60, 1.66, sz*.80; up, lo, ft = 'up'+tag, 'lo'+tag, 'ft'+tag; M.bone(up, x, y, z); M.bone(lo, x, y-.80, z); M.bone(ft, x, y-1.55, z); at = lambda s, dy=0., dx=0.: s.move(x+dx, y+dy, z)
    M.add(at(rod(.215, .20, 28, .030, DARK, 'x'), 0, sx*.02), up); M.add(at(rod(.150, .26, 24, .020, STEEL, 'x'), 0, sx*.03), up); M.add(at(rod(.105, .30, 20, .010, JOINT, 'x'), 0, sx*.03), up); M.add(at(rod(.070, .325, 18, .012, DARK, 'x'), 0, sx*.03), up)
    U = Loft([(-.74, 0.124, 0.136, 2.6), (-.62, 0.167, 0.192, 3), (-.38, 0.198, 0.248, 3.2), (-.16, 0.186, 0.254, 3), (-.02, 0.136, 0.186, 2.6), (.05, 0.074, 0.112, 2.2)]); M.add(at(U.shape([-.74, -.62, -.50, -.38, -.27, -.16, -.02, .05], 28, CREAM)), up, 34); M.add(at(U.plate(-58, 58, -.60, -.10, .022, .012, m=CORAL, nu=8)), up)
    M.add(at(tube([(sx*.0, -.10, -.25), (0, -.36, -.295), (0, -.62, -.225)], .044, 9, STEEL)), up); M.add(at(tube([(sx*.0, -.12, -.258), (0, -.34, -.292)], .068, 10, DARK)), up)                    # ram behind the thigh
    M.add(at(rod(.185, .285, 26, .024, DARK, 'x'), -.80), lo); M.add(at(rod(.142, .315, 22, .012, STEEL, 'x'), -.80), lo); M.add(at(rod(.105, .330, 18, .006, JOINT, 'x'), -.80), lo); M.add(at(rbox(.21, .19, .12, .045, 2, RUBBER).move(0, 0, .160), -.80), lo)      # knee pad
    F = Loft([(-.70, 0.089, 0.097, 2.2), (-.60, 0.109, 0.122, 2.6), (-.40, 0.146, 0.174, 3), (-.20, 0.155, 0.186, 3), (-.08, 0.124, 0.146, 2.6)]); M.add(at(F.shape(None, 24, DARK), -.80), lo); S = Loft([(-.60, 0.122, 0.136, 2.7), (-.50, 0.144, 0.164, 3), (-.36, 0.171, 0.201, 3.1), (-.20, 0.179, 0.213, 3), (-.11, 0.149, 0.176, 2.7)]); M.add(at(S.shape([-.60, -.50, -.43, -.36, -.28, -.20, -.11], 26, CREAM), -.80), lo, 34)
    M.add(at(S.shape([-.475, -.462, -.40, -.387], 26, cap=False).scale(1.035, 1, 1.035).paint(HAZARD), -.80), lo); M.add(at(tube([(sx*.16, -.10, -.05), (sx*.20, -.24, -.06), (sx*.185, -.46, -.05), (sx*.11, -.64, -.03)], .016, 7, RUBBER), -.80), lo)
    M.add(at(ball(.100, DARK, 18, 8), -1.55), ft); M.add(at(lathe([(.0, -.02), (.110, -.02), (.170, -.040), (.215, -.060), (.195, -.066)], 28, STEEL), -1.55), ft); M.add(at(lathe([(.0, -.112), (.200, -.112), (.250, -.105), (.268, -.082), (.258, -.058), (.215, -.046), (.0, -.044)], 32, RUBBER), -1.55), ft)
    for i in range(8): M.add(at(rbox(.055, .044, .030, .008, 1, DARK).move(0, -.084, .262).turn('y', i*45+22.5), -1.55), ft)


def build():
    M = Model('mule'); M.bone('body', 0, 1.90, 0); M.add(FRAME.shape([1.36, 1.44, 1.53, 1.62, 1.76, 1.90, 2.03, 2.16, 2.32, 2.40], 48, DARK), 'body', 34)
    for y in (1.60, 1.80, 2.0, 2.20): M.add(FRAME.shape([y-.018, y-.012, y+.012, y+.018], 48, cap=False).scale(1.022, 1, 1.012).paint(STEEL), 'body')
    for t in (-18, 18, 62, 118, 162, 198, 242, 298): M.add(tube([FRAME.at(t, y, .016) for y in np.linspace(1.50, 2.30, 7)], .017, 7, STEEL), 'body')
    for t in (0, 78, 102, 180, 258, 282):       # lit vents that only show when the plate over them is gone
        for y in (1.70, 1.90, 2.10): p = FRAME.at(t, y, .012); n = FRAME.at(t, y, .03)-p; M.add(rbox(.20, .055, .030, .012, 2, JOINT).turn('y', math.degrees(math.atan2(n[0], n[2]))).move(*p), 'body')
    M.add(rbox(.60, .10, 1.50, .045, 3, RUBBER).move(0, 1.345, 0), 'body')
    # the load bed: padded bench, rails to hold, rolled blankets, two water cans
    M.add(rbox(.98, .09, 1.86, .040, 3, CREAM).move(0, 2.435, -.02), 'body'); M.add(rbox(.60, .10, .98, .048, 3, STRAP).move(0, 2.505, .30), 'body')
    for z in (-.02, .31, .62): M.add(rbox(.615, .012, .022, .005, 1, DARK).move(0, 2.555, z), 'body')
    for s in (1, -1):
        M.add(tube(bend([(s*.46, 2.46, .92), (s*.50, 2.76, .84), (s*.50, 2.76, -.26), (s*.46, 2.47, -.34)], .09, 4), .021, 9, HOLD), 'body')
        for z in (.50, .06): M.add(tube([(s*.47, 2.46, z), (s*.50, 2.75, z)], .015, 7, STEEL), 'body')
        M.add(rod(.135, .40, 22, .040, STRAP, 'x').move(s*.225, 2.605, -.52), 'body'); M.add(rod(.139, .035, 22, .004, DARK, 'x').move(s*.225, 2.605, -.52), 'body')
        M.add(rbox(.36, .30, .22, .055, 3, CORAL if s > 0 else CREAM).move(s*.225, 2.63, -.80), 'body'); M.add(rod(.045, .05, 14, .008, DARK).move(s*.225, 2.80, -.80), 'body')
        M.add(tube([(s*.40, 2.45, -.80), (s*.42, 2.80, -.80)], .012, 6, STEEL), 'body'); M.add(tube([(s*.44, 2.46, -.97), (s*.46, 2.92, -.99)], .014, 7, DARK), 'body'); M.add(lathe([(0, 0), (.040, 0), (.044, .03), (.034, .062), (0, .074)], 14, BEACON).move(s*.46, 2.92, -.99), 'body')
    for y in (1.52, 1.72): M.add(tube(bend([(-.20, y, -1.17), (-.20, y-.02, -1.34), (.20, y-.02, -1.34), (.20, y, -1.17)], .05, 3), .019, 8, HOLD), 'body')        # steps for people climbing up
    # head: a broad kind face, two lamps, a rubber bumper for pushing rubble aside
    M.add(tube([(0, 1.86, 1.02), (0, 1.88, 1.18), (0, 1.86, 1.30)], [.27, .25, .24], 20, RUBBER), 'body')
    for z in (1.08, 1.15, 1.22): M.add(lathe([(.262, -.012), (.286, 0), (.262, .012)], 24, DARK).turn('x', 90).move(0, 1.875, z), 'body')
    M.bone('head', 0, 1.88, 1.24); hx, hy, hz = 0, 1.86, 1.50; M.bone('pH', 0, hy+.26, hz+.02); M.add(rbox(.92, .60, .50, .17, 5, CREAM).move(hx, hy, hz), 'head', 40); M.add(rbox(.80, .33, .12, .055, 3, DARK).move(0, hy+.02, hz+.215), 'head')
    for s in (1, -1):
        e = lambda q: q.turn('x', 90).move(s*.22, hy+.03, hz+.275); M.add(e(lathe([(.105, -.02), (.135, -.012), (.140, .014), (.125, .030), (.106, .022)], 30, STEEL)), 'head'); M.add(e(lathe([(.072, .004), (.107, .008), (.104, .018), (.070, .014)], 30, EYE)), 'head'); M.add(e(lathe([(.074, .008), (.060, .026), (.034, .036), (0, .039)], 24, GLASS)), 'head'); M.add(shell(.146, .160, 84, 16, 84).move(s*.22, hy+.03, hz+.245).paint(CORAL), 'pH', 40)
        M.add(rod(.10, .10, 22, .020, DARK, 'x').move(s*.475, hy+.05, hz-.03), 'head'); M.add(rod(.060, .125, 18, .006, JOINT, 'x').move(s*.475, hy+.05, hz-.03), 'head')
        M.bone('ear'+('L' if s > 0 else 'R'), s*.40, hy+.26, hz-.10); M.add(tube([(s*.40, hy+.26, hz-.10), (s*.44, hy+.42, hz-.15), (s*.47, hy+.56, hz-.19)], [.030, .024, .018], 8, DARK), 'ear'+('L' if s > 0 else 'R')); M.add(ball(.036, BEACON, 14, 7).move(s*.475, hy+.585, hz-.195), 'ear'+('L' if s > 0 else 'R'))
    M.add(rbox(.62, .034, .035, .012, 2, STATE).move(0, hy-.175, hz+.255), 'head'); M.add(rbox(.90, .16, .20, .07, 4, RUBBER).move(0, hy-.285, hz+.16), 'head'); M.add(rbox(.30, .05, .05, .02, 2, BELLY).move(0, hy-.315, hz+.245), 'head')
    H = Loft([(.0, .44, .235, 3.6), (.10, .465, .255, 3.8), (.20, .44, .235, 3.4), (.262, .34, .16, 3)]); M.add(H.shape([0, .02, .10, .16, .20, .24, .262], 36, CORAL).move(0, hy+.125, hz+.01), 'pH', 36); M.add(rbox(.62, .022, .020, .006, 1, CREAM).move(0, hy+.235, hz+.262), 'pH')
    # plates: chest, rump, shoulders, hips
    plate(M, 'pC', -33, 33, 1.50, 2.30, CORAL); plate(M, 'pR', 149, 211, 1.56, 2.32, CORAL)
    plate(M, 'pFL', 38, 88, 1.50, 2.32, CREAM); plate(M, 'pFR', -88, -38, 1.50, 2.32, CREAM); plate(M, 'pBL', 92, 142, 1.50, 2.32, CORAL); plate(M, 'pBR', -142, -92, 1.50, 2.32, CORAL)
    for tag, sx, sz in HIP: leg(M, tag, sx, sz)
    M.decal(CELL['big'], 'pR', (0, 2.0, -3), (0, 0, 1), (0, 1, 0), .44, .44)
    for s in (1, -1): M.decal(CELL['name'], 'pF'+('L' if s > 0 else 'R'), (s*3, 2.17, .56), (-s, 0, 0), (0, 1, 0), .74, .092, (10, 2)); M.decal(CELL['m4'], 'pB'+('L' if s > 0 else 'R'), (s*3, 1.98, -.56), (-s, 0, 0), (0, 1, 0), .44, .35); M.decal(CELL['clear'], 'pF'+('L' if s > 0 else 'R'), (s*3, 1.66, .56), (-s, 0, 0), (0, 1, 0), .72, .094, (10, 2))
    return M
