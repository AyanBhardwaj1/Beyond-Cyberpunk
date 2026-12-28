"""The Cradle: the crane that built Tenfold and brought people down from it. A mast with sliding collars, each holding a piece of floor on a long arm; a slow kind head at the top; and the basket it was named after."""
from foes_kit import *
from foes_marks import CELL
FINE = (.5, .24); REACH = 1.6; TOP = 14.4


def pbox(x, y, z, r, n=1, m=0):      # plain, for small things and things there are eight of
    q = Q[0]; Q[0] = .2; b = rbox(x, y, z, r, 1, m); Q[0] = q; return b


def at(k, dy=0): return (24+4.2*(k % 4), dy, -8+6*(k//4))


def base(M):
    b = lambda q, c=38: M.add(q, 'base', c); K = Loft([(.0, 1.02, 1.02, 4.2), (.9, .98, .98, 4.2), (1.2, .84, .84, 4.2), (13.6, .78, .78, 4.2), (13.9, .92, .92, 4), (14.2, .92, .92, 4)]); b(K.shape([0, .5, .9, 1.2, 3.6, 6, 8.4, 10.8, 13.6, 13.9, 14.2], 28, DARK))
    for i in range(10):
        y = 1.55+i*1.22
        for s in range(4): b(rbox(.98, .92, .06, .028, 2, CREAM if (i+s) % 5 else CORAL).move(0, y, .800).turn('y', 90*s))
        for s in (45, 135, 225, 315): b(tube([(0, y-.50, .985), (0, y+.50, .985)], .035, 6, STEEL).turn('y', s))
    for s in (1, -1):
        for i in range(34): b(tube([(-.24, 1.3+i*.37, s*.93), (.24, 1.3+i*.37, s*.93)], .018, 5, HOLD))
        b(tube([(-.25, 1.1, s*.92), (-.25, 13.7, s*.92)], .022, 6, STEEL)); b(tube([(.25, 1.1, s*.92), (.25, 13.7, s*.92)], .022, 6, STEEL))
    for a in range(4):      # outriggers with broad soft feet
        leg = join(tube([(0, .75, .8), (0, .72, 1.9), (0, .34, 2.75)], [.24, .20, .15], 14, CORAL), lathe([(0, -.0), (.42, 0), (.50, .05), (.44, .13), (.18, .20), (0, .22)], 26, RUBBER).move(0, 0, 2.85), rod(.13, .30, 14, .02, STEEL).move(0, .26, 2.80), rbox(.30, .30, .34, .08, 3, DARK).move(0, .78, 1.02), tube([(0, 1.15, .95), (0, .82, 1.95)], .055, 9, STEEL)); b(leg.turn('y', 45+90*a))
    # balcony under the head: a floor with a rail, where people waited
    b(rbox(3.5, .16, 3.5, .07, 3, DARK).move(0, TOP-.10, 0)); b(rbox(3.56, .09, 3.56, .04, 2, CORAL).move(0, TOP-.10, 0)); b(rbox(3.2, .03, 3.2, .012, 1, STRAP).move(0, TOP-.005, 0))
    for s in range(4):
        r = lambda q: b(q.turn('y', 90*s)); r(tube(bend([(-1.66, TOP, 1.66), (-1.66, TOP+.95, 1.66), (-.72, TOP+.95, 1.66), (-.72, TOP, 1.66)], .12, 3), .024, 7, HOLD)); r(tube(bend([(1.66, TOP, 1.66), (1.66, TOP+.95, 1.66), (.72, TOP+.95, 1.66), (.72, TOP, 1.66)], .12, 3), .024, 7, HOLD)); r(rbox(.5, .05, .05, .02, 1, STATE).move(0, TOP-.10, 1.79))
    b(rod(.62, 1.4, 28, .04, DARK).move(0, TOP+.7, 0)); b(rod(.68, .12, 28, .03, CORAL).move(0, TOP+.5, 0)); M.decal(CELL['big'], 'base', (0, 7.4, 3), (0, 0, -1), (0, 1, 0), 1.0, 1.0); M.decal(CELL['nomen'], 'base', (3, 5.6, 0), (-1, 0, 0), (0, 1, 0), .92, .185, (10, 2)); M.decal(CELL['big'], 'base', (-3, 9.2, 0), (1, 0, 0), (0, 1, 0), 1.0, 1.0)


def crown(M):
    y = TOP+1.4; M.bone('slew', 0, y, 0); a = lambda q, c=38: M.add(q, 'slew', c); a(lathe([(0, 0), (1.05, 0), (1.12, .07), (1.12, .26), (1.0, .34), (0, .34)], 36, STEEL).move(0, y, 0)); a(rbox(1.9, .8, 2.6, .30, 4, CREAM).move(0, y+.80, -.2)); a(rbox(1.96, .16, 2.66, .07, 2, CORAL).move(0, y+.62, -.2))
    Y = y+1.35                                                                                                        # the jib: three chords, laced
    ch = [(-.42, Y, 1), (.42, Y, 1), (0, Y+.78, 1)]; n = 13; z = lambda i: .4+i*1.12; sh = lambda i: 1-.45*max(0, i-6)/7
    pt = lambda c, i: ((-.42 if c == 0 else .42 if c == 1 else 0)*sh(i), Y+(.78*sh(i) if c == 2 else 0), z(i))
    for c in range(3): a(tube([pt(c, 0), pt(c, 6), pt(c, n)], .058 if c < 2 else .066, 8, CORAL))
    for i in range(n):
        m = CREAM if i % 4 == 1 else STEEL
        for (c, d) in ((0, 1), (1, 2), (2, 0)): a(tube([pt(c, i+(c == 1)), pt(d, i+(c != 1))], .028, 5, m))
        a(rbox(.84*sh(i), .05, .10, .02, 1, DARK).move(0, Y, z(i)))
    a(rbox(.5, .5, .5, .16, 3, HAZARD).move(0, Y+.2, z(n)+.15)); a(ball(.09, BEACON, 14, 7).move(0, Y+.58, z(n)+.15))
    a(tube([(0, y+1.2, -.6), (0, y+4.1, -.35)], [.15, .09], 12, CREAM)); a(tube([(.5, y+1.2, .5), (0, y+4.0, -.35)], .06, 8, STEEL)); a(tube([(-.5, y+1.2, .5), (0, y+4.0, -.35)], .06, 8, STEEL)); a(ball(.13, BEACON, 16, 8).move(0, y+4.25, -.35))
    for e in (z(6), z(n)-.5): a(tube([(0, y+4.05, -.35), (0, Y+.78*(1 if e < 8 else .6), e)], .020, 5, DARK))
    for s in (1, -1): a(tube([(s*.42, Y-.1, -1.2), (s*.42, Y-.1, -5.6)], .075, 8, CORAL)); a(tube([(0, y+4.05, -.35), (s*.40, Y, -5.4)], .020, 5, DARK)); a(rod(.62, .92, 28, .16, CREAM if s > 0 else CORAL, 'x').move(s*.52, Y-.55, -4.9)); a(rod(.635, .12, 28, .02, DARK, 'x').move(s*.52, Y-.55, -4.9)); a(tube([(s*.42, Y-.1, -2.4), (-s*.42, Y-.1, -3.8)], .03, 5, STEEL))
    a(rbox(1.0, .06, 4.2, .02, 1, DARK).move(0, Y-.02, -3.3))
    # the head
    h = (0, y+.10, 1.95); M.bone('head', 0, y+.55, 1.15); g = lambda q, c=40: M.add(q, 'head', c); g(tube([(0, y+.55, .8), (0, y+.40, 1.5)], [.42, .50], 18, RUBBER)); g(rbox(2.1, 1.62, 1.7, .62, 6, CREAM).move(*h)); H = Loft([(.0, 1.07, .87, 3.4), (.25, 1.09, .89, 3.5), (.55, .95, .77, 3.2), (.80, .62, .48, 2.8)]); g(H.shape([0, .04, .25, .4, .55, .7, .80], 36, CORAL).move(h[0], h[1]+.10, h[2]))
    e = lambda q: q.turn('x', 90).move(0, h[1]-.06, h[2]+.82); g(e(lathe([(.46, -.10), (.58, -.06), (.61, .05), (.55, .13), (.47, .10)], 40, STEEL))); g(e(lathe([(.33, .02), (.47, .05), (.455, .09), (.32, .065)], 40, EYE))); g(e(lathe([(.335, .05), (.27, .12), (.14, .17), (0, .185)], 34, GLASS))); g(e(lathe([(.10, .150), (.13, .160), (.125, .175), (.09, .168)], 24, EYE, closed=True)))
    M.bone('lid', 0, h[1]-.06, h[2]+.72); M.add(shell(.60, .68, 88, 10, 84, z=.62).move(0, h[1]-.06, h[2]+.72).paint(CORAL), 'lid')
    for s in (1, -1): g(e(lathe([(0, .0), (.10, 0), (.115, .05), (.08, .09), (0, .10)], 18, BELLY)).move(s*.78, .10, -.20)); g(rod(.27, .16, 26, .05, DARK, 'x').move(s*1.06, h[1]+.05, h[2]-.1)); g(rod(.17, .19, 22, .02, JOINT, 'x').move(s*1.06, h[1]+.05, h[2]-.1)); g(tube([(s*.8, h[1]+.75, h[2]-.4), (s*.95, h[1]+1.3, h[2]-.55)], .03, 7, DARK)); g(ball(.065, BEACON, 12, 6).move(s*.96, h[1]+1.35, h[2]-.56))
    g(rbox(.9, .06, .06, .025, 2, STATE).move(0, h[1]-.70, h[2]+.70)); M.decal(CELL['name'], 'head', (0, h[1]+.40, 6), (0, 0, -1), (0, 1, 0), .9, .11, (12, 2))


def basket(M):
    M.bone('trolley', 0, TOP+2.62, 6); t = lambda q: M.add(q, 'trolley'); t(rbox(.72, .22, .80, .07, 3, CORAL).move(0, TOP+2.62, 6)); [t(rod(.10, .08, 16, .01, STEEL, 'x').move(s*.36, TOP+2.70, 6+f*.28)) for s in (1, -1) for f in (1, -1)]
    M.bone('cable', 0, 0, 30); [M.add(tube([(x, 0, 30), (x, -1, 30)], .018, 5, DARK), 'cable') for x in (.09, -.09)]
    M.bone('hook', 0, 8, 30); o = (0, 8, 30); k = lambda q, c=38: M.add(q.move(*o), 'hook', c); k(rbox(.42, .46, .30, .11, 4, CORAL).move(0, -.24, 0)); k(rod(.16, .34, 20, .02, STEEL, 'x').move(0, -.14, 0)); k(rod(.05, .30, 10, .01, DARK).move(0, -.58, 0)); k(ball(.10, DARK, 14, 7).move(0, -.74, 0))
    for i in range(5): t = i*2*math.pi/5; k(tube([(0, -.74, 0), (.62*math.cos(t), -1.42, .62*math.sin(t)), (.84*math.cos(t), -2.10, .84*math.sin(t))], .022, 6, STRAP))
    c = lambda r, y, q, m, seg: tube([(r*math.cos(a), y, r*math.sin(a)) for a in np.linspace(0, 2*math.pi, 30, endpoint=False)], q, seg, m, closed=True)
    k(c(.86, -2.10, .070, CREAM, 10).where(lambda x, y, z: np.sin(np.arctan2(z, x)*5) > .6, CORAL)); k(c(.80, -2.55, .045, HOLD, 8)); k(c(.74, -3.0, .055, CORAL, 8)); k(lathe([(0, -3.06), (.70, -3.06), (.76, -3.0), (.70, -2.95), (0, -2.93)], 30, STRAP)); [k(tube([(.86*math.cos(a), -2.10, .86*math.sin(a)), (.74*math.cos(a), -3.0, .74*math.sin(a))], .022, 6, STEEL)) for a in np.linspace(0, 2*math.pi, 10, endpoint=False)]; k(c(.62, -2.84, .085, STRAP, 8))


def floors(M):
    for i in range(8):
        x, y, z = at(i); M.bone(f'k{i}', x, y, z); k = lambda q: M.add(q.move(x, y, z), f'k{i}'); k(rbox(2.16, .34, .30, .10, 1, CORAL).move(0, 0, 1.06)); k(pbox(2.16, .34, .22, .08, 3, DARK).move(0, 0, -1.04)); [k(pbox(.22, .34, 1.9, .08, 3, DARK).move(s*1.0, 0, 0)) for s in (1, -1)]; k(rbox(.46, .40, .30, .09, 1, STEEL).move(0, 0, 1.24))
        x2, z2 = x, z+40; M.bone(f'a{i}', x2, y, z2); M.add(join(pbox(.30, .26, 1, .02, 1, CREAM).move(0, 0, .5), pbox(.33, .05, 1, .01, 1, DARK).move(0, -.10, .5)).move(x2, y, z2), f'a{i}')
        x3, z3 = x, z+80; M.bone(f's{i}', x3, y, z3); s = lambda q, c=38: M.add(q.move(x3, y, z3), f's{i}', c); s(rbox(2.4, .24, 2.4, .08, 2, STRAP).move(0, -.13, 0)); s(rbox(2.48, .12, 2.48, .05, 2, CORAL if i % 2 else CREAM).move(0, -.16, 0)); [s(pbox(2.0, .035, .16, .012, 1, HAZARD).move(0, .0, 1.06).turn('y', 90*q)) for q in range(4)]; [s(pbox(.30, .10, .06, .025, 2, STATE).move(u, -.16, 1.25).turn('y', 90*q)) for q in range(4) for u in (.8, -.8)]; s(pbox(.5, .22, .5, .07, 2, DARK).move(0, -.32, 0)); [s(pbox(.10, .14, 2.2, .03, 1, STEEL).move(u, -.29, 0)) for u in (.7, -.7)]
    for i, m in enumerate((JOINT, STONE, SPARE)):      # what holds it to its orders: three sealed boxes with a light each
        x, y, z = 44+3*i, 0, 0; M.bone(f'j{i}', x, y, z); j = lambda q: M.add(q.move(x, y, z), f'j{i}'); j(rbox(.62, .78, .34, .11, 4, DARK)); j(rbox(.70, .20, .42, .08, 3, CORAL).move(0, .36, 0)); j(rbox(.70, .14, .42, .06, 3, CORAL).move(0, -.36, 0)); j(lathe([(0, 0), (.17, 0), (.19, .04), (.13, .10), (0, .12)], 26, m).turn('x', 90).move(0, 0, .16)); j(lathe([(.18, -.02), (.23, .0), (.235, .06), (.19, .07)], 26, STEEL, closed=True).turn('x', 90).move(0, 0, .16)); [j(tube([(s*.24, .3, .02), (s*.38, .1, .02), (s*.38, -.2, .0), (s*.24, -.32, 0)], .028, 7, RUBBER)) for s in (1, -1)]


def build():
    M = Model('cradle'); M.bone('base', 0, 0, 0); base(M); crown(M); basket(M); floors(M); return M


def _pose():
    I = np.eye(3); P = {}; ry = lambda d: rot('y', d)
    for i in range(8): a = i*52; h = 1.6+i*1.42; x, y, z = at(i); c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); P[f'k{i}'] = (ry(a), (-x, h-.3, -z)); L = 1.9; P[f'a{i}'] = (ry(a)@np.diag([1, 1, L]), (-x+1.2*s, h-.3, -(z+40)+1.2*c)); P[f's{i}'] = (ry(a), (-x+3.1*s, h, -(z+80)+3.1*c))
    for i in range(3): a = (156, 312, 468)[i]; h = 5.8+i*3.7; c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); P[f'j{i}'] = (ry(a), (-(44+3*i)+1.0*s, h, 1.0*c))
    P['hook'] = (I, (0, 2.0, -24)); P['cable'] = (np.diag([1, 7.0, 1]), (0, TOP+2.6, -24)); return P


POSE = _pose()
