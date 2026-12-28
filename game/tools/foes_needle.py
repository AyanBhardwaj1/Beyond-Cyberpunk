"""The Needle: it climbed the outsides of buildings and threw a line across to people who could not get out. A drum of rope, a long throwing tube, a life ring on its back, four legs with cups that hold on wet stone."""
from foes_kit import *
from foes_marks import CELL
FINE = (.62, .27); REACH = .8
HIP = [('FL', 1, 1), ('FR', -1, 1), ('BL', 1, -1), ('BR', -1, -1)]; Y = .70
UNDER = Loft([(.46, .13, .40, 2.6), (.50, .24, .58, 2.8), (.58, .32, .72, 3), (.70, .355, .78, 3.1), (.80, .33, .74, 3)])
BACK = Loft([(.70, .375, .80, 2.9), (.78, .385, .82, 2.9), (.88, .345, .76, 2.7), (.96, .26, .62, 2.5), (1.00, .15, .42, 2.3)])


def leg(M, tag, sx, sz):
    x, y, z = sx*.34, Y, sz*.48; up, lo, ft = 'up'+tag, 'lo'+tag, 'ft'+tag; M.bone(up, x, y, z); M.bone(lo, x, y-.72, z); M.bone(ft, x, y-1.67, z); at = lambda s, dy=0., dx=0.: s.move(x+dx, y+dy, z)
    M.add(at(ball(.125, DARK, 22, 10)), up); M.add(at(rod(.090, .27, 20, .012, STEEL, 'x')), up); M.add(at(rod(.055, .285, 16, .006, JOINT, 'x')), up)
    U = Loft([(-.66, .060, .066, 2.4), (-.54, .078, .092, 2.8), (-.34, .094, .120, 3), (-.16, .092, .118, 2.8), (-.07, .062, .076, 2.4)]); M.add(at(U.shape(None, 22, CORAL if sz > 0 else CREAM)), up, 34); M.add(at(U.shape([-.585, -.575, -.535, -.525], 22, cap=False).scale(1.05, 1, 1.05).paint(DARK)), up); M.add(at(tube([(0, -.10, -.085), (0, -.34, -.140), (0, -.60, -.095)], .020, 7, STEEL)), up)
    M.add(at(rod(.092, .165, 20, .016, DARK, 'x'), -.72), lo); M.add(at(rod(.062, .185, 16, .006, JOINT, 'x'), -.72), lo)
    S = Loft([(-.80, .034, .036, 2), (-.66, .044, .050, 2.2), (-.40, .062, .078, 2.6), (-.16, .070, .092, 2.8), (-.06, .050, .062, 2.4)]); M.add(at(S.shape(None, 18, CREAM if sz > 0 else CORAL), -.72), lo, 34); M.add(at(S.shape([-.50, -.49, -.43, -.42], 18, cap=False).scale(1.06, 1, 1.06).paint(HAZARD), -.72), lo); M.add(at(tube([(0, -.78, 0), (0, -.92, 0)], .026, 10, STEEL), -.72), lo)
    M.add(at(ball(.048, DARK, 14, 7), -1.67), ft); M.add(at(lathe([(0, -.012), (.050, -.014), (.085, -.030), (.080, -.040), (0, -.042)], 24, STEEL), -1.67), ft); M.add(at(lathe([(0, -.090), (.120, -.092), (.168, -.084), (.172, -.070), (.130, -.046), (.070, -.034), (0, -.032)], 26, RUBBER), -1.67), ft); M.add(at(lathe([(.098, -.052), (.112, -.044), (.106, -.036), (.092, -.042)], 24, STATE, closed=True), -1.67), ft)


def build():
    M = Model('needle'); M.bone('body', 0, Y, 0); M.add(UNDER.shape([.46, .50, .54, .58, .64, .70, .80], 40, DARK), 'body', 34); M.add(BACK.shape([.70, .72, .78, .83, .88, .92, .96, 1.00], 44, CREAM), 'body', 36)
    M.add(BACK.shape([.715, .720, .748, .753], 44, cap=False).scale(1.014, 1, 1.010).paint(STATE), 'body')
    M.add(BACK.plate(-38, 38, .765, .93, .020, .010, m=CORAL, nu=12), 'body'); M.add(BACK.plate(146, 214, .765, .90, .018, .010, m=CORAL, nu=10), 'body')
    for s in (1, -1):
        M.add(BACK.plate(*sorted((s*62, s*118)), .770, .905, .018, .010, m=CREAM, nu=12), 'body'); M.add(tube(bend([(s*.35, .80, .40), (s*.45, .86, .34), (s*.45, .86, -.10), (s*.36, .80, -.16)], .05, 3), .014, 8, HOLD), 'body')
        M.add(rbox(.07, .10, .22, .025, 2, STRAP).move(s*.385, .70, -.02), 'body')                                                      # a harness pouch on each side
        M.add(tube([(s*.16, .92, -.70), (s*.18, 1.24, -.80)], [.012, .007], 7, DARK), 'body'); M.add(ball(.026, BEACON, 12, 6).move(s*.18, 1.255, -.805), 'body')
    # life ring at the back, tied on
    ringp = [(.215*math.cos(t), .215*math.sin(t), 0) for t in np.linspace(0, 2*math.pi, 28, endpoint=False)]; R = tube(ringp, .062, 12, CREAM, closed=True).where(lambda x, y, z: np.abs((np.degrees(np.arctan2(y, x))+45) % 90-45) < 15, CORAL); M.add(R.turn('x', -24).move(0, .80, -.90), 'body')
    for a in (45, 135, 225, 315): c, s = math.cos(math.radians(a))*.215, math.sin(math.radians(a))*.215; M.add(tube([(c*.62, s*.62, .0), (c, s, .070), (c*1.36, s*1.36, 0)], .010, 6, STRAP).turn('x', -24).move(0, .80, -.90), 'body')
    # the drum, open to the sky: rope wound on it, the motor glows between the turns
    M.bone('reel', 0, 1.13, -.30); dr = lambda q: q.move(0, 1.13, -.30)
    M.add(dr(rod(.150, .40, 30, .010, JOINT, 'x')), 'reel')
    for i in range(9):
        if i != 4: M.add(dr(lathe([(.150+.024*math.cos(t), .024*math.sin(t)) for t in np.linspace(0, 2*math.pi, 9)], 30, STRAP).turn('z', 90).move((i-4)*.0445, 0, 0)), 'reel')
    for s in (1, -1):
        M.add(dr(lathe([(.0, -.014), (.225, -.014), (.236, 0), (.225, .014), (.0, .014)], 34, CORAL).turn('z', 90).move(s*.215, 0, 0)), 'reel')
        for a in range(5): M.add(dr(rod(.034, .036, 12, .004, DARK, 'x').move(s*.215, .15*math.cos(a*1.2566), .15*math.sin(a*1.2566))), 'reel')
        M.add(rbox(.045, .34, .16, .022, 2, DARK).move(s*.262, 1.02, -.30), 'body'); M.add(rod(.062, .055, 18, .010, STEEL, 'x').move(s*.275, 1.13, -.30), 'body')
    # the head: a round lens under a brow, and the long tube it throws with
    M.bone('gun', 0, 1.10, .22); M.add(rod(.17, .12, 30, .020, DARK).move(0, .995, .22), 'body'); G = Loft([(-.13, .150, .200, 2.8), (-.06, .190, .250, 3), (.04, .200, .262, 3), (.12, .165, .225, 2.8), (.165, .100, .150, 2.4)]); M.add(G.shape(None, 32, CREAM).move(0, 1.12, .22), 'gun', 36); M.add(G.plate(110, 250, -.05, .10, .016, .008, m=CORAL).move(0, 1.12, .22), 'gun')
    ax = lambda q, z, x=0, y=1.16: q.turn('x', 90).move(x, y, z)
    M.add(ax(lathe([(0, 0), (.098, 0), (.104, .02), (.104, .30), (.086, .33), (.0, .33)], 28, DARK), .34), 'gun')
    M.bone('tube', 0, 1.16, .60); M.add(ax(lathe([(.050, .0), (.062, .012), (.062, .42), (.052, .46), (.052, 1.36), (.066, 1.40), (.072, 1.50), (.072, 1.60), (.058, 1.63), (.040, 1.62), (.036, 1.50), (.0, 1.50)], 26, STEEL), .56), 'tube')
    for z, m in ((.70, CREAM), (1.00, CORAL), (1.60, CREAM)): M.add(ax(lathe([(.058, 0), (.076, .008), (.080, .03), (.080, .13), (.076, .152), (.058, .16)], 26, m), z), 'tube')
    M.add(ax(lathe([(.066, 0), (.078, .006), (.078, .066), (.066, .072)], 26, HAZARD), 2.00), 'tube'); M.add(ax(lathe([(.030, 0), (.047, .004), (.044, .012), (.028, .010)], 22, EYE, closed=True), 2.185), 'tube'); M.add(ax(lathe([(0, 0), (.020, .02), (.016, .075), (.0, .10)], 14, STRAP), 2.12), 'tube')     # the weighted end of the line looks out
    for z in (.80, 1.20, 1.55, 1.90): M.add(rbox(.022, .040, .034, .008, 1, DARK).move(0, 1.092, z), 'tube')
    M.add(tube([(0, 1.085, .66), (0, 1.075, 1.20), (0, 1.085, 2.06)], .010, 6, STRAP), 'tube')
    M.add(ax(lathe([(.076, -.05), (.100, -.045), (.108, .012), (.098, .040), (.078, .034)], 30, STEEL), .475, 0, 1.36), 'gun'); M.add(ax(lathe([(0, -.14), (.086, -.14), (.104, -.08), (.100, -.03), (.0, -.03)], 28, CORAL), .475, 0, 1.36), 'gun'); M.add(ax(lathe([(.052, .010), (.080, .014), (.077, .026), (.050, .021)], 28, EYE), .475, 0, 1.36), 'gun'); M.add(ax(lathe([(.054, .012), (.040, .028), (.020, .035), (0, .037)], 22, GLASS), .475, 0, 1.36), 'gun')
    M.add(rbox(.10, .13, .12, .030, 2, DARK).move(0, 1.27, .38), 'gun'); M.bone('lid', 0, 1.36, .45); M.add(shell(.106, .120, 86, 14, 82).move(0, 1.36, .47).paint(CORAL), 'lid')
    for s in (1, -1): M.add(ax(lathe([(0, 0), (.030, 0), (.034, .02), (.022, .036), (0, .038)], 16, BELLY), .455, s*.118, 1.255), 'gun'); M.add(rbox(.05, .05, .09, .014, 1, DARK).move(s*.118, 1.255, .43), 'gun')
    for tag, sx, sz in HIP: leg(M, tag, sx, sz)
    for s in (1, -1): M.decal(CELL['n9'], 'body', (s*2, .835, -.02), (-s, 0, 0), (0, 1, 0), .20, .10, (8, 4)); M.decal(CELL['name'], 'gun', (s*2, 1.135, .22), (-s, 0, 0), (0, 1, 0), .26, .033, (8, 2))
    M.decal(CELL['big'], 'gun', (0, 3, .16), (0, -1, 0), (0, 0, 1), .17, .17)
    return M
