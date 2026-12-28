"""What hangs over the ninth floor, and what falls from it: seven work lamps on cords (each with a light of its own) and eight broken pieces of Tenfold."""
from foes_kit import *
FINE = (.6, .3); REACH = .5


def lamp(M, i):
    n = f'l{i}'; M.bone(n, 0, 0, 0); a = lambda q: M.add(q, n)
    a(rod(.035, .10, 14, .010, STEEL).move(0, -.05, 0)); a(tube([(.0, -.0, 0), (.0, .16, 0)], .012, 6, RUBBER)); a(lathe([(0, -.07), (.09, -.075), (.19, -.13), (.225, -.21), (.215, -.225), (.0, -.225)], 30, CORAL)); a(lathe([(.222, -.225), (.236, -.205), (.244, -.23), (.232, -.25), (.218, -.24)], 30, CREAM, closed=True))
    a(lathe([(.0, -.52), (.07, -.515), (.125, -.47), (.150, -.38), (.145, -.28), (.12, -.225), (.0, -.225)], 26, 8+i))
    for k in range(6): t = k*math.pi/3; c, s = math.cos(t), math.sin(t); a(tube([(c*.215, -.24, s*.215), (c*.222, -.36, s*.222), (c*.175, -.50, s*.175), (c*.06, -.575, s*.06)], .011, 6, STEEL))
    a(lathe([(.206, -.385), (.220, -.375), (.232, -.385), (.220, -.395)], 28, STEEL, closed=True)); a(lathe([(0, -.60), (.05, -.595), (.075, -.57), (.05, -.55), (0, -.55)], 18, RUBBER))


def chunk(M, i, rnd):
    n = f'r{i}'; M.bone(n, 0, 0, 0); x, y, z = (.9, .34, .7) if i % 2 else (.62, .42, .5); s = rbox(x, y, z, .05, 2, STRAP); p = s.P; q = np.zeros_like(p)
    for k in range(5):      # broken edges: a few planes cut across the block
        d = rnd.normal(size=3); d /= np.linalg.norm(d); lim = (abs(d[0])*x+abs(d[1])*y+abs(d[2])*z)*.5*rnd.uniform(.55, .85); over = np.maximum(0, p@d-lim); p -= over[:, None]*d
    p += np.sin(p[:, [1, 2, 0]]*19+i)*.012; M.add(s, n, 24)
    for k in range(3): o = rnd.uniform(-.2, .2, 2); M.add(tube([(x*.30, o[0]*.5, o[1]), (x*.56, o[0]*.5+.02, o[1]*1.1), (x*.72, o[0]*.5+rnd.uniform(-.1, .1), o[1]*1.2)], .012, 5, STEEL), n)
    if i % 3 == 0: M.add(rbox(x*.55, .02, z*.55, .006, 1, HAZARD).move(0, y*.36, 0), n)


def build():
    M = Model('stage'); rnd = np.random.default_rng(9)
    for i in range(7): lamp(M, i)
    for i in range(8): chunk(M, i, rnd)
    return M



