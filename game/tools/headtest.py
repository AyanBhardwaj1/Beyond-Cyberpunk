"""Clay check of a head. Not used by the game."""
from human import *
import sys
c = dict(FACE); [c.__setitem__(k, float(v)) for k, v in (a.split('=') for a in sys.argv[1:] if '=' in a)]
J = skeleton((0, .9, 0), (0, 1.0, 0), (0, 1.15, 0), (0, 1.4, 0), (0, 1.5, 0), (.2, 1.4, 0), (.4, 1.1, 0), (.5, .9, .05), (.1, .88, 0), (.1, .48, .01), (.1, .1, 0), (.1, .03, .1)); O = V(0, 1.6, 0)
F = Figure('headtest', J, [mat('skin', (.48, .27, .18), .5), mat('white', (.75, .72, .68), .15), mat('iris', (.10, .22, .24), .12), mat('pupil', (.004, .004, .004), .08)], arm_div=[(2, .5), (0, .5)], groin=(.8, .1, .1)); f = head(c); H = lambda p: p+O
F.add('head', lambda p: f(p-O), 0, (O-V(.11, .20, .13), O+V(.11, .13, .14)), .0017, 0, 'head', hard=False, regions=face_regions(lambda p: p-O, c, [900, 1300, 1500, 700])); eyes(F, H, c, (1, 2, 3)); F.export(16)
