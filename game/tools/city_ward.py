"""Lantern Ward, laid out by hand and filled in by rule. Everything the player can touch is decided here.

South (z -205) is the low quay at y 0. The middle terrace is y 7, the high terrace y 14. The Long Cut, a flooded
canal, runs north through all three and ends at the stump of Tenfold. Run city_build.py to turn this into files.
"""
import math
from city_kit import Ward, Frame, AMBER, CORAL, CYAN, WARM

PI = math.pi
FH, GH = 3.4, 4.4                     # floor height, ground floor height
LOW, MID, HIGH = 0.0, 7.0, 14.0
WATER = -4.6                          # what you can stand on; the drawn surface is .12 higher
ARC = -3.9                            # floor of the sunken arcades
COLS = [(-205, -150), (-138, -84), (-70, -25), (25, 78), (92, 140), (152, 205)]
COLS_HIGH = [(-205, -142), (-130, -92), (-78, -25), (25, 64), (78, 126), (138, 205)]      # the high terrace is cut differently, so no street runs straight through
ROWS = [('A', -205, -165, LOW), ('B', -153, -118, LOW), ('C', -80, -58, LOW), ('D', -42, 2, MID), ('E', 14, 58, MID), ('F', 78, 125, HIGH), ('G', 137, 205, HIGH)]
NAMES = {'A0': 'Saltfold', 'A1': 'Low Reed Court', 'A2': 'Tarrow Wharf', 'A3': 'Netmenders', 'A4': 'Quillon Yard', 'A5': 'Brine Steps',
         'B0': 'Ostler Row', 'B1': 'Underlamp', 'B2': 'Moth Lane', 'B3': 'Halyard Market', 'B4': 'Copper Ditch', 'B5': 'Farrow End',
         'C0': 'Sluice Side', 'C1': 'Candle Rents', 'C2': 'Wick Corner', 'C3': 'Tallow Bank', 'C4': 'Nine Doors', 'C5': 'Eelgate',
         'D0': 'Marrow Hill', 'D1': 'Pewter Rise', 'D2': 'Lantern Row', 'D3': 'Sable Stair', 'D4': 'Sister Court', 'D5': 'Ganton Heights',
         'E0': 'Ashlar Side', 'E1': 'Thimble Court', 'E2': 'Dovetail', 'E3': 'Glassblowers', 'E4': 'Orrery Street', 'E5': 'Linden Stack',
         'F0': 'High Ansel', 'F1': 'Kite Row', 'F2': 'Mast Yard', 'F3': 'Bellwether', 'F4': 'Upper Orrery', 'F5': 'Cinder Park',
         'G0': 'Northlight', 'G1': 'Vesper Stack', 'G2': 'Basin West', 'G3': 'Basin East', 'G4': 'Corbel Heights', 'G5': 'Skein Tower'}
COURTS = {'A1', 'D4', 'E1'}
YARDS = {'A4': 2, 'B1': 1, 'D3': 3, 'E2': 0, 'E4': 1, 'F4': 0, 'G1': 2, 'B5': 0, 'D0': 3}          # lots left open: small squares with a tree
# floors for the tallest part of each block: low by the water, tall at the back and the sides
FLOORS = {'A': [(8, 13), (3, 6), (3, 6), (3, 5), (4, 7), (7, 12)], 'B': [(6, 10), (3, 6), (2, 4), None, (3, 6), (6, 10)], 'C': [(3, 5), (2, 4), (2, 3), (2, 3), (2, 4), (3, 6)],
          'D': [(10, 17), (5, 9), (3, 6), (3, 6), (3, 5), (9, 16)], 'E': [(12, 21), (3, 6), (4, 8), (5, 9), (7, 13), (13, 22)],
          'F': [(18, 30), (8, 16), (4, 7), (5, 10), (10, 18), (16, 28)], 'G': [(24, 35), (16, 27), (5, 9), (6, 10), (18, 28), (26, 36)]}
TINTS_OLD = [(.86, .74, .60), (.72, .62, .54), (.60, .66, .64), (.80, .58, .46), (.66, .56, .58), (.52, .60, .62), (.90, .82, .68)]
TINTS_NEW = [(.50, .57, .61), (.44, .48, .54), (.58, .56, .54), (.38, .46, .50), (.62, .60, .58)]


# one strong colour per street: a sign takes the colour of the street it faces
JADE = (.24, 1.0, .58); ICE = (.66, .86, 1.0)
STREETS = [('x', 19, -999, 999, CORAL), ('x', -19, -999, 999, CYAN), ('x', 85, -999, 70, AMBER), ('x', 71, 70, 999, AMBER), ('x', 146, -999, 70, JADE), ('x', 132, 70, 999, JADE), ('x', -77, -999, 70, CORAL), ('x', -85, 70, 999, CORAL), ('x', -144, -999, 70, AMBER), ('x', -136, 70, 999, AMBER),
           ('z', -159, 0, 0, CYAN), ('z', -99, 0, 0, AMBER), ('z', -51, 0, 0, CYAN), ('z', 8, 0, 0, JADE), ('z', 66, 0, 0, CORAL), ('z', 131, 0, 0, CYAN)]
def hue(x, z):
    best = (1e9, CORAL)
    for a, c, lo, hi, col in STREETS:
        if a == 'x' and not lo <= z < hi: continue
        best = min(best, (abs((x if a == 'x' else z)-c), col))
    return best[1]
KEEP = [(-192, -20), (-169, -16), (-146, -17), (-144, -190), (-144, -160), (-144, -130), (-144, -100), (-144, -70), (-144, -40), (-144, -11), (-144, 18), (-142, 48), (-136, 76), (-136, 106), (-136, 135), (-136, 165), (-136, 194), (-125, -190), (-125, -183), (-124, -190), (-124, -187), (-122, -181), (-122, -18), (-122, 32), (-122, 35), (-121, 31), (-121, 42), (-120, -192), (-120, -183), (-113, -181), (-112, -188), (-112, 44), (-111, 38), (-110, -190), (-109, 36), (-108, -188), (-105, -185), (-105, -180), (-104, -100), (-101, 41), (-100, 31), (-100, 39), (-100, 42), (-99, -20), (-98, 23), (-97, 21), (-92, 44), (-76, -100), (-76, -20), (-74, 173), (-65, 147), (-64, 92), (-60, 53), (-60, 90), (-57, 27), (-57, 47), (-56, 45), (-56, 100), (-54, 78), (-53, 90), (-52, -21), (-52, 84), (-52, 100), (-50, 124), (-49, -100), (-40, 54), (-37, 20), (-37, 99), (-36, -33), (-34, -6), (-29, -18), (-29, 73), (-28, 46), (-27, 192), (-26, -114), (-26, 167), (-26, 168), (-25, -86), (-24, -31), (-23, -58), (-23, 192), (-22, -141), (-21, -100), (-21, -80), (-20, -196), (-20, -169), (-20, -106), (-20, -89), (-19, -137), (-19, -118), (-19, -99), (-19, -92), (-19, -74), (-19, -43), (-18, -108), (-17, -192), (-17, -12), (-16, 198), (-9, 150), (-8, -166), (-6, -19), (-5, 152), (-3, 16), (-1, 33), (0, -200), (0, -196), (0, -190), (0, -164), (0, -137), (0, -111), (0, -84), (0, -66), (0, -58), (0, -33), (0, -31), (0, 48), (0, 62), (0, 74), (0, 90), (0, 101), (0, 118), (1, 203), (6, -100), (6, 45), (10, 64), (10, 201), (12, 142), (15, 75), (18, -133), (18, -20), (18, 8), (20, -196), (20, -178), (20, -152), (20, 159), (21, -184), (24, 191), (26, 104), (26, 165), (28, 183), (34, -132), (34, -99), (36, -113), (41, -19), (41, 73), (49, 125), (52, -138), (57, -121), (60, -134), (60, -132), (60, -130), (60, -128), (60, -126), (60, -119), (60, -93), (62, -138), (64, -18), (67, -128), (70, 104), (71, 114), (72, 87), (72, 102), (74, 73), (79, -74), (79, 61), (80, -113), (80, 99), (80, 100), (80, 131), (82, -29), (84, -54), (84, -52), (84, -44), (84, -10), (84, 2), (84, 28), (84, 34), (84, 62), (84, 80), (84, 84), (84, 100), (85, -47), (85, -20), (85, 8), (85, 35), (86, -86), (88, 74), (95, -4), (104, -184), (106, -86), (107, 73), (111, -87), (111, 131), (112, -86), (116, -203), (116, -186), (117, -193), (119, -197), (121, -191), (122, -201), (122, -190), (127, -188), (128, -190), (128, -186), (131, -188), (133, -203), (133, -190), (134, -202), (135, -191), (138, -192), (138, 64), (142, 131), (146, -198), (146, -166), (146, -133), (146, -100), (146, -66), (146, -33), (146, 0), (146, 33), (149, -146), (149, -135), (150, -144), (150, -141), (150, -137), (150, -136), (151, -149), (151, -139), (156, -150), (156, -139), (158, -151), (168, -139), (170, -148)]      # places the missions use

def build():
    w = Ward(); r = w.r; block_of = {}
    pick = lambda a: a[r.randrange(len(a))]
    def block(key, name, x0, x1, z0, z1, y):
        b = dict(id=len(w.blocks), key=key, name=name, rect=(x0, z0, x1, z1), y=y, c=((x0+x1)/2, y, (z0+z1)/2), r=max(x1-x0, z1-z0)*.62); w.blocks.append(b); block_of[key] = b['id']; return b
    for row, z0, z1, y in ROWS:
        for c, (x0, x1) in enumerate(COLS_HIGH if y == HIGH else COLS):
            if row == 'G' and c == 2: x1 = -46
            if row == 'G' and c == 3: x0 = 46
            block(f'{row}{c}', NAMES[f'{row}{c}'], x0, x1, z0, z1, y)
    block('S', 'The Long Cut, south', -13, 13, -205, -90, LOW); block('M', 'The Long Cut', -13, 13, -90, 70, LOW); block('N', 'The Long Cut, north', -13, 13, 70, 150, MID); block('T', 'Tenfold', -36, 36, 150, 205, LOW)
    def near(x, z):
        best = (1e9, 0)
        for b in w.blocks:
            x0, z0, x1, z1 = b['rect']; d = math.hypot(max(x0-x, 0, x-x1), max(z0-z, 0, z-z1)); best = min(best, (d, b['id']))
        return best[1]
    G0 = Frame(0, 0, 0)

    # ------------------------------------------------------------------ ground, canals and terraces
    E = 236
    for a in ((-13, -E, 13, 150), (-36, 150, 36, 205)): w.box(a[0], -8, a[1], a[2], WATER, a[3], 'water', -1, 'bed')
    for s in (-1, 1): w.box(s*13, -8, -110, s*E, WATER, -88, 'water', -1, 'bed')
    ST = {-50: [(78, 92, 14), (140, 152, 9), (-84, -70, 14), (-150, -138, 9)], 70: [(64, 78, 14), (126, 138, 9), (-92, -78, 14), (-142, -130, 9)]}           # stepped streets: x range and width of the steps
    for s in (-1, 1):
        w.box(s*19, -7, -E, s*E, LOW, -110, 'street', -1, 'pave'); w.box(s*19, -7, -88, s*E, LOW, -50, 'street', -1, 'pave')
        for z0, z1, y in ((-50, 70, MID), (70, E, HIGH)):
            gaps = sorted((a, b) for a, b, _ in ST[z0] if a*s > 0); x = 19*s if s > 0 else -E; end = E if s > 0 else -19; cut = z0+32
            for a, b in gaps+[(end, end)]:
                if a > x: w.box(x, -7, z0, a, y, cut, 'street', -1, 'pave')
                if b > a: w.box(a, -7, z0, b, y-7, cut, 'street', -1, 'pave')
                x = b
            if z1 == E:                                                             # the basin around Tenfold is cut into the high terrace
                w.box(19*s, -7, cut, E*s, y, 150, 'street', -1, 'pave'); w.box(36*s, -7, 150, E*s, y, 205, 'street', -1, 'pave')
            else: w.box(19*s, -7, cut, E*s, y, z1, 'street', -1, 'pave')
    w.box(-E, -7, 205, E, HIGH, E, 'street', -1, 'pave')
    def flight(f, width, y0, rise, n, run, base=None, mat='step', bl=-1):
        """n steps going up along local +z from z = 0"""
        for i in range(n): w.obox(f, -width/2, (y0 if base is None else base)-f.o[1], i*run, width/2, y0+rise*(i+1)-f.o[1], (i+1)*run, 'street', bl, mat)
    for z0, y in ((-50, LOW), (70, MID)):
        for a, b, wd in ST[z0]:
            z, yy, cx = z0, y, (a+b)/2
            for k in range(4):                                                      # four short flights with landings for stalls
                flight(Frame(cx, 0, z), wd, yy, .25, 7, .42, y); z += 2.94; yy += 1.75
                if k < 3: w.box(cx-wd/2, y, z, cx+wd/2, yy, z+6.746, 'street', -1, 'step'); z += 6.746
            for side in (-1, 1):                                                    # flat shelves beside the narrower outer steps
                if wd < b-a: x0 = cx+side*wd/2; w.box(x0, y, z0, cx+side*(b-a)/2, y+3.5, z0+32, 'street', near(cx, z0+16), 'cut')

    # ------------------------------------------------------------------ sunken arcades and galleries on both sides of the Long Cut
    def deck(s, top, thick, z0, z1, holes, tops):
        z = z0
        for a, b in sorted(holes)+[(z1, z1)]:
            if a > z: w.box(s*13, top-thick, z, s*19, top, a, 'street', -1, 'pave')
            if b > a:                                                               # the stair well, with a low wall on its open sides
                w.box(s*13, top-thick, a, s*16.8, top, b, 'street', -1, 'pave'); w.box(s*16.5, top, a-.3, s*16.8, top+.95, b-1.4, 'ledge', near(s*13, a), 'trim'); w.box(s*16.8, top, a-.3, s*19, top+.95, a, 'ledge', near(s*13, a), 'trim')
                if top == LOW and z0 < -50 or top == HIGH or (top == MID and z0 < 70 and len(tops) == 2): w.box(s*19, top, a-.3, s*19.3, top+.95, b-1.4, 'ledge', near(s*13, a), 'trim')
            z = b
    spots = {-1: dict(low=[-190, -72, 24, 128], one=[-14, 88], two=[118]), 1: dict(low=[-140, -80, 46, 98], one=[-30, 112], two=[84])}
    for s in (-1, 1):
        q = spots[s]; lows = [(z, z+16*.42) for z in q['low']]; ones = [(z, z+28*.42) for z in q['one']]; twos = [(z, z+28*.42) for z in q['two']]
        for z0, z1, tops in ((-E, -110, [LOW]), (-88, -50, [LOW]), (-50, 70, [LOW, MID]), (70, 150, [LOW, MID, HIGH])):
            w.box(s*13, -7, z0, s*19, ARC, z1, 'street', -1, 'pave')
            for k, top in enumerate(tops):
                holes = [h for h in (lows, ones, twos)[k] if z0 <= h[0] < z1]; deck(s, top, .8, z0, z1, holes, tops); lo = ARC if k == 0 else tops[k-1]
                n = max(1, round((z1-z0)/6)); d = (z1-z0)/n
                for i in range(n+1):
                    z = min(max(z0+i*d, z0+.7), z1-.7); w.box(s*13, lo, z-.7, s*14.2, top-.8, z+.7, 'post', near(s*13, z), 'pier')
                    if i < n:
                        zc = z0+(i+.5)*d; w.prop('arch', Frame(s*13.6, lo, zc, PI/2*s), near(s*13, zc), (d-1.4, top-.8-lo, 1.2), side=s)
                        w.box(s*13, top-1.35, z0+i*d+.7, s*14.2, top-.8, z0+(i+1)*d-.7, 'bridge', near(s*13, zc), None)
                        if k: w.box(s*13, lo, z0+i*d+.7, s*13.3, lo+.9, z0+(i+1)*d-.7, 'ledge', near(s*13, zc), 'trim')
        for z in q['low']: flight(Frame(s*17.9, 0, z), 2.0, ARC, .24375, 16, .42, ARC)
        for z in q['one']: flight(Frame(s*17.9, 0, z), 2.0, LOW, .25, 28, .42, LOW)
        for z in q['two']: flight(Frame(s*17.9, 0, z), 2.0, MID, .25, 28, .42, MID)
        for z0, z1 in ((-205, -110), (-88, 150)):                                  # lamps under the vaults
            z = z0+9
            while z < z1-4:
                bl = near(s*13, z); y = -1.5; l = w.lamp((s*16, y, z), pick([AMBER, WARM, AMBER, CYAN]), 11, 9, 'lantern', bl, size=(.3, .5, .3)); w.prop('lantern', Frame(s*16, y, z), bl, tint=l['color'], lamp=l); z += r.choice((12, 18, 18, 24))
    for z0, z1, tops in ((-50, 70, [MID]), (70, 150, [MID, HIGH])):
        for s in (-1, 1):
            for top in tops:
                z = z0+6
                while z < z1-4: bl = near(s*13, z); l = w.lamp((s*16, top-1.5, z), pick([AMBER, AMBER, CORAL, WARM]), 13, 12, 'lantern', bl, size=(.3, .5, .3)); w.prop('lantern', Frame(s*16, top-1.5, z), bl, tint=l['color'], lamp=l); z += r.choice((12, 18, 24))

    # ------------------------------------------------------------------ bridges
    def bridge(x0, x1, z0, z1, y, along, bl, thick=.7, rail=1.0, w_rail=.35):
        w.box(x0, y-thick, z0, x1, y, z1, 'bridge', bl, 'pave')
        for e in (0, 1):
            if along == 'x': z = z0 if e == 0 else z1-w_rail; w.box(x0, y, z, x1, y+rail, z+w_rail, 'ledge', bl, 'trim')
            else: x = x0 if e == 0 else x1-w_rail; w.box(x, y, z0, x+w_rail, y+rail, z1, 'ledge', bl, 'trim')
        if along == 'x': w.prop('span', Frame((x0+x1)/2, y-thick, (z0+z1)/2), bl, (x1-x0, 3.0 if y < 6 else 3.4, z1-z0))
        else: w.prop('span', Frame((x0+x1)/2, y-thick, (z0+z1)/2, PI/2), bl, (z1-z0, 3.0, x1-x0))
    MAIN = [(-164, -154, LOW), (-77, -69, LOW), (33, 36.4, LOW), (104, 107.4, LOW), (3, 13, MID), (126, 136, HIGH)]
    for z0, z1, y in MAIN: bridge(-13, 13, z0, z1, y, 'x', near(0, (z0+z1)/2), rail=1.0)
    CROSS = [(14, 24), (-24, -14), (80, 90), (-82, -72), (142, 150), (-148, -140)]
    for x0, x1 in CROSS: bridge(x0, x1, -110, -88, LOW, 'z', near((x0+x1)/2, -99))
    for z0, y in ((-50, MID), (70, HIGH)):                                          # promenades carried over the stepped streets
        for a, b, _ in ST[z0]: bridge(a, b, z0, z0+8, y, 'x', near((a+b)/2, z0), thick=.8)

    # ------------------------------------------------------------------ parapets along every drop
    def parapet(x0, z0, x1, z1, y, gaps, h=1.0, t=.3):
        """a low wall from (x0,z0) to (x1,z1), axis aligned, leaving out the gaps (ranges along its length)"""
        ax = abs(x1-x0) > abs(z1-z0); a, b = (x0, x1) if ax else (z0, z1); p = a
        for g0, g1 in sorted(gaps)+[(b, b)]:
            if g0 > p+.2:
                if ax: w.box(p, y, z0, g0, y+h, z0+t, 'ledge', near((p+g0)/2, z0), 'trim')
                else: w.box(x0, y, p, x0+t, y+h, g0, 'ledge', near(x0, (p+g0)/2), 'trim')
            p = max(p, g1)
    for s in (-1, 1):
        x = 13 if s > 0 else -13.3
        gap = lambda y: [(a, b) for a, b, q in MAIN if q == y]
        parapet(x, -205, x, -110, LOW, gap(LOW)); parapet(x, -88, x, -50, LOW, gap(LOW)); parapet(x, -50, x, 70, MID, gap(MID)); parapet(x, 70, x, 150, HIGH, gap(HIGH))
        xs = [c for c in CROSS if c[0]*s > 0]; side = (13, 205) if s > 0 else (-205, -13)
        for z in (-110.3, -88): parapet(side[0], z, side[1], z, LOW, xs)
        for z, y, up in ((-50, MID, LOW), (70, HIGH, MID)):
            over = [(a, b) for a, b, _ in ST[z] if a*s > 0]; land = (47, 50.2) if s > 0 else (-50.2, -47); parapet(side[0]+(6 if s > 0 else 0), z, side[1]-(0 if s > 0 else 6), z, y, over+[land])
            f = Frame(s*62.0, 0, z-1.9, -PI/2*s); flight(f, 3.4, up, .25, 28, .42, up); w.box(s*47, up, z-3.6, s*50.24, up+7, z, 'street', -1, 'step')
            w.box(s*47, up+7, z-3.6, s*62, up+7.0, z-3.3, 'ledge', -1, None) if False else None
        parapet(36 if s > 0 else -36.3, 150, 36 if s > 0 else -36.3, 205, HIGH, [])
        parapet(19 if s > 0 else -36, 149.7, 36 if s > 0 else -19, 149.7, HIGH, [])
    parapet(-36, 205, 36, 205, HIGH, [])
    for x, z, d in ((60, -110, 1), (-112, -110, 1), (170, -110, 1), (-52, -88, -1), (116, -88, -1), (-176, -88, -1)):       # landings by the cross canal, with steps down to the water
        w.box(x-9, -7, z, x+9, ARC, z+3.2*d, 'street', -1, 'pave'); flight(Frame(x-8.8, 0, z+.9*d, PI/2), 1.6, ARC, .24375, 16, .42, ARC)
        for b in w.solids:
            if b['kind'] == 'ledge' and abs(b['c'][2]-z) < .4 and b['aabb'][0] < x-2 and b['aabb'][3] > x+2 and b['h'][0] > 3:       # open the wall where the steps arrive
                a0, a1 = b['aabb'][0], b['aabb'][3]; b['off'] = True; zz = b['aabb'][2]; w.box(a0, 0, zz, x-2.1, 1, zz+.3, 'ledge', b['block'], 'trim'); w.box(x+.6, 0, zz, a1, 1, zz+.3, 'ledge', b['block'], 'trim'); break

    # ------------------------------------------------------------------ buildings
    def sign(f, x, y, z, sw, sh, color, bl, art, proj=0, gain=None, thick=.24):
        """a flat sign on a wall (proj 0) or a blade standing out from it"""
        big = sw*sh; q = f.at(x, 0, z+3.5)
        if (gain or 0) < 40 and math.sin(q[0]*12.9898+q[2]*78.233)*43758.5453 % 1 > .14: color = hue(q[0], q[2])
        if proj: b = w.obox(f, x-thick/2, y, z+.18, x+thick/2, y+sh, z+.18+sw, 'sign', bl, None); p = f.at(x, y+sh/2, z+sw+.75); n = f.dir(0, 1); size = (.2, sh*.42, sw*.4)
        else: b = w.obox(f, x-sw/2, y, z, x+sw/2, y+sh, z+thick, 'sign', bl, None); p = f.at(x, y+sh/2, z+thick+.55); n = f.dir(0, 1); size = (sw*.42, sh*.4, .1)
        l = w.lamp(p, color, 12+min(14, big*.75), gain or 9+min(34, big*2.0), 'sign', bl, n, size); l['yaw'] = f.a; b['lamp'] = l['id']
        w.prop('blade' if proj else 'board', f.sub(x, y, z+(.18 if proj else 0)), bl, (thick, sh, sw) if proj else (sw, sh, thick), color, l, art=art); return l
    def balcony(f, x, y, bw, bl, depth=1.25):
        w.obox(f, x-bw/2, y-.18, 0, x+bw/2, y, depth, 'ledge', bl, 'trim'); w.obox(f, x-bw/2, y, depth-.08, x+bw/2, y+1.0, depth, 'ledge', bl, None); w.prop('railing', f.sub(x, y, 0), bl, (bw, 1.0, depth))
        if r.random() < .45: w.prop('pots', f.sub(x+(r.random()-.5)*(bw-1), y, depth-.4), bl)
    def awning(f, x, y, aw, bl, tint, depth=1.7): w.obox(f, x-aw/2, y-.34, 0, x+aw/2, y, depth, 'canopy', bl, None); w.prop('awning', f.sub(x, y, 0), bl, (aw, 1, depth), tint)
    def ring(f, hw, hd, y, bl, up=.7, out=.38, inn=.28, down=.4):
        for x0, z0, x1, z1 in ((-hw-out, hd-inn, hw+out, hd+out), (-hw-out, -hd-out, hw+out, -hd+inn), (hw-inn, -hd+inn, hw+out, hd-inn), (-hw-out, -hd+inn, -hw+inn, hd-inn)): w.obox(f, x0, y-down, z0, x1, y+up, z1, 'ledge', bl, 'trim')
        for sx in (-1, 1):
            for sz in (-1, 1): w.perches.append((f.at(sx*(hw+.05), y+up, sz*(hd+.05)), bl))
    AWN = [(.72, .22, .16), (.16, .42, .44), (.80, .52, .20), (.30, .34, .46), (.62, .60, .50)]
    def roof_kit(f, hw, hd, y, bl, tall):
        """things that stand on a flat roof"""
        put = []
        def spot(rx, rz):
            for _ in range(12):
                x, z = (r.random()*2-1)*(hw-rx-.9), (r.random()*2-1)*(hd-rz-.9)
                if hw-rx < 1 or hd-rz < 1: return None
                if all(abs(x-a) > rx+c+.8 or abs(z-b) > rz+d+.8 for a, b, c, d in put): put.append((x, z, rx, rz)); return x, z
            return None
        def add(rx, rz, h, kind, mod, scale=None, **k):
            p = spot(rx, rz)
            if p: w.obox(f, p[0]-rx, y, p[1]-rz, p[0]+rx, y+h, p[1]+rz, kind, bl, None); w.prop(mod, f.sub(p[0], y, p[1]), bl, scale or (rx*2, h, rz*2), **k); return p
        area = hw*hd
        if area > 28 and (p := spot(1.5, 1.9)): w.obox(f, p[0]-1.5, y, p[1]-1.9, p[0]+1.5, y+2.8, p[1]+1.9, 'building', bl, 'plaster', tint=(.7, .72, .72)); w.prop('door', f.sub(p[0], y, p[1]+1.9), bl); l = w.lamp(f.at(p[0], y+2.55, p[1]+2.35), WARM, 8, 5, 'lamp', bl); w.prop('bulkhead', f.sub(p[0], y+2.5, p[1]+1.9), bl, tint=WARM, lamp=l)
        if area > 38 and r.random() < .50 and (p := spot(3.1, 2.4)):                 # a roof garden: deck, tree, bench and a string of lamps
            g = f.sub(p[0], y, p[1]); w.obox(g, -3.0, 0, -2.3, 3.0, .12, 2.3, 'ledge', bl, 'wood', tint=(.62, .48, .38)); w.obox(g, -2.9, .12, -1.7, .7, .92, 1.9, 'crate', bl, None); w.prop('treebed', g.sub(-1.1, .12, .1), bl, (3.6, .8, 3.6)); w.obox(g, 1.3, .12, 1.0, 2.9, .58, 1.6, 'crate', bl, None); w.prop('bench', g.sub(2.1, .12, 1.3, PI), bl, (.8, 1, 1))
            for sx in (-2.95, 2.95): w.obox(g, sx-.05, 0, -2.25, sx+.05, 3.0, -2.15, 'post', bl, 'metal')
            w.prop('cable', g.sub(0, 2.96, -2.2), bl, (5.9, .5, 1))
            for i in range(3): c = pick([WARM, AMBER, WARM, CORAL]); l = w.lamp(g.at(-1.9+i*1.9, 2.45, -2.2), c, 11, 7, 'lantern', bl); w.prop('stringlamp', Frame(*l['p']), bl, tint=c, lamp=l)
        if area > 22 and r.random() < .72: add(1.35, 1.35, 4.1, 'building', 'tank')
        if area > 30 and r.random() < .34 and (p := add(2, 1.5, 2.6, 'building', 'glasshouse')): w.lamp(f.at(p[0], y+1.5, p[1]+2.0), WARM, 10, 8, 'window', bl, f.dir(0, 1), (1.6, .8, .05))
        if area > 18 and r.random() < .85: L = min(hw*2-3.4, 3+r.random()*6); L > 2.5 and add(L/2, .45, .8, 'crate', 'duct', (L, .8, .9))
        for _ in range(int(min(7, area/12)*r.random()+.9)): add(.75, .5, 1.15, 'crate', 'chiller')
        if r.random() < .7 and (p := add(.45, .45, .9, 'crate', 'vent')): w.vents.append(f.at(p[0], y+1.0, p[1]))
        for _ in range(1+(area > 45)): r.random() < .6 and add(1.5, .45, .55, 'crate', 'planter')
        for _ in range(1+(area > 60)+(area > 110)): r.random() < .6 and area > 24 and add(1.4, 1.0, .5, 'crate', 'skylight')
        if r.random() < (.8 if tall else .4) and (p := spot(.3, .3)): h = 4+r.random()*(8 if tall else 3); w.obox(f, p[0]-.09, y, p[1]-.09, p[0]+.09, y+h, p[1]+.09, 'post', bl, None); w.prop('antenna', f.sub(p[0], y, p[1]), bl, (1, h, 1)); w.perches.append((f.at(p[0], y+h, p[1]), bl)) if tall else None
        for _ in range(1+(area > 50)):
            if r.random() > .6 or not (p := spot(2.2, .3)): continue
            for sx in (-2.2, 2.2): w.obox(f, p[0]+sx-.05, y, p[1]-.05, p[0]+sx+.05, y+2.1, p[1]+.05, 'post', bl, None)
            w.prop('laundry', f.sub(p[0], y, p[1]), bl, (4.4, 2.1, 1))
        for k in range(12):                                                        # no large roof stays bare
            if len(put) >= min(9, area/9): break
            m = pick(['skylight', 'chiller', 'planter', 'duct', 'vent', 'chiller']); a, b, h = dict(skylight=(1.4, 1.0, .5), chiller=(.75, .5, 1.15), planter=(1.5, .45, .55), duct=(1.9, .45, .8), vent=(.45, .45, .9))[m]; add(a, b, h, 'crate', m, (3.8, .8, .9) if m == 'duct' else None)
    stacks = []
    def tower(f, hw, hd, tiers, bl, style, tint, sides=(1, 1, 1, 1), roof='flat', shops=(1, 1, 1, 1), balc=.5):
        """tiers: [(inset, floors)], stacked. f stands on the ground in the middle. style: old, mid, slab, glass"""
        y = 0
        for k, (inset, n) in enumerate(tiers):
            a, b = hw-inset, hd-inset; h = n*FH+(GH-FH if k == 0 else 0); last = k == len(tiers)-1
            w.obox(f, -a, y-(.0 if k else .3), -b, a, y+h, b, 'building', bl, 'roof', faces='top', tint=tint, facade=True)
            for q in range(4):
                fw, fd = (a, b) if q % 2 == 0 else (b, a); g = f.sub(0, y, 0, q*PI/2).sub(0, 0, fd); w.facades.append(dict(f=g, w=fw*2, h=h, floors=n, ground=k == 0, style=style, tint=tint, block=bl, shop=k == 0 and shops[q] and sides[q], side=sides[q], seed=r.randrange(1 << 16)))
                if not sides[q]: continue
                bays = max(1, round(fw*2/3.3)); bw = fw*2/bays
                if style in ('old', 'mid') and k == 0 and n > 1 and balc:
                    for i in range(bays):
                        if r.random() < balc*.55:
                            for fl in range(1, n):
                                if r.random() < .72 and w.inside(g.at(-fw+(i+.5)*bw, GH+(fl-1)*FH+.6, .9)) is None: balcony(g, -fw+(i+.5)*bw, GH+(fl-1)*FH, bw*.86, bl)
                if style in ('slab', 'glass') and k and n > 3 and r.random() < .5:
                    for fl in range(2, n, 4): w.obox(g, -fw, fl*FH-.22, 0, fw, fl*FH, .7, 'ledge', bl, 'trim')
            y += h
            if last and roof == 'tiles':
                long = a >= b; L, D = (a, b) if long else (b, a); g = f if long else f.sub(0, 0, 0, PI/2); m = max(3, round((D+.7)/1.25)); d = (D+.7)/m
                for i in range(m): w.obox(g, -L-.55+i*.12, y+i*.4-.12*(i == 0), -(D+.7)+i*d, L+.55-i*.12, y+(i+1)*.4, (D+.7)-i*d, 'building', bl, 'tiles', tint=(.55, .42, .38) if r.random() < .5 else (.36, .44, .46), course=True)
                w.perches.append((g.at(0, y+m*.4, 0), bl)); w.perches.append((g.at(L*.8, y+m*.4, 0), bl)); y += m*.4
            else: ring(f, a, b, y, bl)
        stacks.append((f, hw, hd, tiers, y, bl, style, roof))
        if roof != 'tiles':
            a, b = hw-tiers[-1][0], hd-tiers[-1][0]; roof_kit(f, a, b, y, bl, y > 45)
        return y
    def lots(x0, x1, z0, z1, nx, nz, gap):
        out = []; ws = [(1+r.random()*.5) for _ in range(nx)]; t = sum(ws); x = x0
        for i in range(nx):
            dx = (x1-x0-gap*(nx-1))*ws[i]/t; zs = [(1+r.random()*.5) for _ in range(nz)]; tz = sum(zs); z = z0
            for j in range(nz): dz = (z1-z0-gap*(nz-1))*zs[j]/tz; out.append((x, x+dx, z, z+dz, i, j)); z += dz+gap
            x += dx+gap
        return out
    def raise_one(lot, y, bl, lo, hi, row, tw=0.0):
        x0, x1, z0, z1 = lot[:4]; hw, hd = (x1-x0)/2, (z1-z0)/2; n = r.randint(lo, hi); f = Frame((x0+x1)/2, y, (z0+z1)/2, tw)
        if tw: k = abs(math.cos(tw))+abs(math.sin(tw))*max(hw, hd)/min(hw, hd); hw, hd = hw/k, hd/k
        if n <= 6:
            tiles = r.random() < .62 and min(hw, hd) < 11
            return tower(f, hw, hd, [(0, n)], bl, 'old', pick(TINTS_OLD), roof='tiles' if tiles else 'flat', balc=.7)
        if n <= 14:
            base = r.randint(2, 4); t = [(0, base), (min(1.6, hw*.14), n-base)] if n < 9 else [(0, base), (min(1.4, hw*.12), n-base-2), (min(3.0, hw*.3), 2)]
            return tower(f, hw, hd, t, bl, pick(['mid', 'mid', 'slab']), pick(TINTS_OLD+TINTS_NEW), balc=.6)
        base = r.randint(2, 4); up = r.randint(2, 4); mid = n-base-up; a = min(1.8, hw*.16); t = [(0, base), (a, mid//2), (a+min(1.4, hw*.12), mid-mid//2), (a+min(3.6, hw*.36), up)]
        return tower(f, hw, hd, t, bl, pick(['slab', 'glass', 'glass']), pick(TINTS_NEW))
    def yard(lot, y, bl):
        x0, x1, z0, z1 = lot[:4]; cx, cz = (x0+x1)/2, (z0+z1)/2; f = Frame(cx, y, cz); w.obox(f, -1.8, 0, -1.8, 1.8, .8, 1.8, 'crate', bl, None); w.prop('treebed', f, bl, (3.6, .8, 3.6))
        for k in range(3): a = k*2.1+r.random(); l = w.lamp((cx+math.cos(a)*4.2, y+3.0+k*.4, cz+math.sin(a)*4.2), pick([WARM, AMBER, CORAL, CYAN]), 13, 12, 'lantern', bl); w.prop('stringlamp', Frame(*l['p']), bl, tint=l['color'], lamp=l)
        for sx, sz, a in ((-1, 0, PI/2), (1, 0, PI/2), (0, -1, 0)): g = Frame(cx+sx*4.4, y, cz+sz*4.4, a); w.obox(g, -1, 0, -.28, 1, .46, .28, 'crate', bl, None); w.prop('bench', g, bl)
        for _ in range(5): x, z = x0+1.5+r.random()*(x1-x0-3), z0+1.5+r.random()*(z1-z0-3); w.free(x, y+.05, z, 1.0) and crates(w, r, x, y, z, bl)
        w.encounters.append(((cx+2.8, y, cz+2.8), bl, 'yard'))
    for bi, b in enumerate(list(w.blocks)):
        key = b['key']; x0, z0, x1, z1 = b['rect']; y = b['y']
        if len(key) < 2: continue
        row, col = key[0], int(key[1]); fl = FLOORS[row][col]
        if key == 'B3': continue                                                  # the market square, below
        if key in COURTS:                                                          # a ring of houses around a quiet court, with four ways in
            d = 11.5; g = 4.2; cx, cz = (x0+x1)/2, (z0+z1)/2; a = (x0, cx-g/2-2, z0, z0+d); lo, hi = fl
            ring_lots = [(x0, cx-g/2, z0, z0+d), (cx+g/2, x1, z0, z0+d), (x0, cx-3-g/2, z1-d, z1), (cx-3+g/2, x1, z1-d, z1), (x0, x0+d, z0+d+g*.8, z1-d), (x1-d, x1, z0+d, z1-d-g*.8)]
            for L in ring_lots: raise_one(L, y, bi, lo, hi, row)
            b['court'] = (cx, cz)
            for k in range(4): a = k*PI/2+.6; l = w.lamp((cx+math.cos(a)*6.5, y+3.1, cz+math.sin(a)*6), pick([WARM, AMBER, CORAL]), 13, 13, 'lantern', bi); w.prop('stringlamp', Frame(*l['p']), bi, tint=l['color'], lamp=l)
            w.obox(Frame(cx, y, cz), -1.3, 0, -1.3, 1.3, .8, 1.3, 'crate', bi, None); w.prop('treebed', Frame(cx, y, cz), bi, (2.6, .8, 2.6))
            for _ in range(7): cx2, cz2 = cx+(r.random()-.5)*(x1-x0-2*d-3), cz+(r.random()-.5)*(z1-z0-2*d-3); crate_at = (cx2, cz2); w.free(cx2, y+.05, cz2, .9) and crates(w, r, cx2, y, cz2, bi)
            continue
        if row == 'C': L = lots(x0, x1, z0, z1, 3, 1, 3.6)
        elif row == 'B': L = lots(x0, x1, z0, z1, 2, 2, 3.6)
        elif row == 'G' and col in (2, 3): L = lots(x0, x1, z0, z1, 1, 3, 5)
        elif fl[1] > 20: L = lots(x0, x1, z0, z1, 2, 1, 7) if row != 'G' else lots(x0, x1, z0, z1, 2, 2, 7)
        else: L = lots(x0, x1, z0, z1, 2, 2, 4.2)
        tallest = r.randrange(len(L)); lo, hi = fl
        for i, lot in enumerate(L):
            if key == 'F2' and i == 0: continue                                   # room for the Kite Mast
            if YARDS.get(key) == i: yard(lot, y, bi); continue
            top = hi if i == tallest else max(lo, (lo+hi)//2); raise_one(lot, y, bi, lo if i != tallest else (lo+hi)//2, top, row, r.choice((0, 0, 0, .10, -.12, .16)) if row in 'AEFG' and len(L) > 2 else 0)
        if key == 'F2': b['mast'] = L[0]

    # ------------------------------------------------------------------ Halyard Market
    mk = block_of['B3']; x0, z0, x1, z1 = w.blocks[mk]['rect']
    tower(Frame(70.5, 0, -124.5), 5.2, 5.2, [(0, 3), (.7, 11), (1.6, 3)], mk, 'mid', (.80, .70, .56), balc=0, roof='crown'); lt = Frame(70.5, 0, -124.5)      # the Lampwright's Tower, first of the high places
    for q in range(4):                                                              # its clock counts ten hours, and a lantern the size of a house burns on top
        g = lt.sub(0, 0, 0, q*PI/2).sub(0, 0, 4.5); w.obox(g, -3.2, 40.4, 0, 3.2, 46.8, .5, 'sign', mk, None); l = w.lamp(g.at(0, 43.6, 1.3), WARM, 30, 26, 'sign', mk, g.dir(0, 1), (2.4, 2.4, .1)); w.prop('dial', g.sub(0, 40.4, 0), mk, (6.4, 6.4, .5), tuple(c*.34 for c in WARM), l)
    ty = 17*FH+GH-FH; w.obox(lt, -2.5, ty, -2.5, 2.5, ty+.43, 2.5, 'ledge', mk, None); w.obox(lt, -2.5, ty+6.48, -2.5, 2.5, ty+7.0, 2.5, 'ledge', mk, None); [w.obox(lt, x-.1, ty, z-.1, x+.1, ty+6.6, z+.1, 'post', mk, None) for x in (-2.25, 2.25) for z in (-2.25, 2.25)]; l = w.lamp((70.5, ty+4.2, -124.5), AMBER, 46, 90, 'lamp', mk, size=(2.6, 2.6, 2.6)); w.prop('mastlamp', lt.sub(0, ty, 0), mk, (5, 7.2, 5), AMBER, l); w.perches.append(((70.5, ty+7.0, -124.5), mk))
    tower(Frame(66, 0, -146.5), 10.5, 5, [(0, 3)], mk, 'old', TINTS_OLD[3], roof='tiles', balc=.9)
    for i in range(4):                                                              # an open market hall: posts and a deep tiled roof
        for j in range(2): w.box(33+i*7-.2, 0, -149+j*7-.2, 33+i*7+.2, 4.2, -149+j*7+.2, 'post', mk, 'pier')
    hall = Frame(43.5, 0, -145.5)
    for i in range(4): w.obox(hall, -13+i*.12, 4.2+i*.4, -5.2+i*1.3, 13-i*.12, 4.6+i*.4, 5.2-i*1.3, 'canopy', mk, 'tiles', tint=(.55, .40, .34), course=True)
    w.obox(hall, -12.7, 4.08, -4.95, 12.7, 4.2, 4.95, 'canopy', mk, 'wood', tint=(.95, .80, .66), chart=True)      # planks and rafters, lit from below
    for i in range(11): w.obox(hall, -12.5+i*2.5-.09, 3.84, -5.0, -12.5+i*2.5+.09, 4.08, 5.0, 'canopy', mk, 'wood', tint=(.80, .62, .48), under=True)
    for z in (-3.5, 3.5): w.obox(hall, -12.9, 3.62, z-.12, 12.9, 3.86, z+.12, 'canopy', mk, 'wood', tint=(.72, .56, .44), under=True)
    for i in range(3): l = w.lamp((36.5+i*7, 3.0, -145.5), WARM, 13, 15, 'lantern', mk); w.prop('lantern', Frame(*l['p']), mk, tint=WARM, lamp=l)
    def stall(f, bl, tint, sw=3.2):
        w.obox(f, -sw/2, 0, -.55, sw/2, .95, .55, 'crate', bl, None); w.obox(f, -sw/2-.2, 2.35, -1.1, sw/2+.2, 2.6, 1.3, 'canopy', bl, None); w.prop('stall', f, bl, (sw/3.2, 1, 1), tint)
        for sx in (-1, 1): w.obox(f, sx*sw/2-.05, 0, -.95, sx*sw/2+.05, 2.4, -.85, 'post', bl, None)
        c = pick([WARM, AMBER, CORAL, CYAN]); l = w.lamp(f.at(0, 2.05, .2), c, 9, 9, 'lantern', bl, size=(.9, .1, .1)); w.prop('stringlamp', f.sub(0, 2.05, .2), bl, tint=c, lamp=l)
    for i, (x, z, a) in enumerate([(31, -136, .1), (36.5, -135, -.1), (42, -136.2, .05), (47.5, -135.2, PI), (53, -136.2, PI+.1), (31.5, -127, PI), (37, -126, PI-.1), (43.5, -127.2, .1), (49, -126.2, 0), (54.6, -127, PI/2), (60.5, -134, PI/2), (30, -120.8, PI), (40, -120.8, PI), (50, -120.8, PI)]): stall(Frame(x, 0, z, a), mk, AWN[i % 5])
    w.obox(Frame(60, 0, -124), -1.8, 0, -1.8, 1.8, .8, 1.8, 'crate', mk, None); w.prop('treebed', Frame(60, 0, -124), mk, (3.6, .8, 3.6))
    for i in range(3):                                                              # lantern strings over the square
        z = -139+i*7.5; w.box(26, 7.4, z-.04, 64.8 if i == 2 else 78, 7.48, z+.04, 'rail', mk, None); w.prop('cable', Frame(26 if False else 45, 7.44, z, 0), mk, (38, 1, 1))
        for j in range(4): c = [WARM, CORAL, AMBER, CYAN][(i+j) % 4]; l = w.lamp((30+j*9.4, 6.6, z), c, 15, 13, 'lantern', mk); w.prop('lantern', Frame(*l['p']), mk, tint=c, lamp=l)
    for x in (26, 78):
        for i in range(3): z = -139+i*7.5; (x == 26 or i < 2) and (w.box(x-.09, 0, z-.09, x+.09, 7.5, z+.09, 'post', mk, None), w.prop('mastpole', Frame(x, 0, z), mk, (1, 7.5, 1)))

    # ------------------------------------------------------------------ the Kite Mast: a bare 126 m mast with platforms
    m0, m1, m2, m3 = w.blocks[block_of['F2']]['mast'][:4]; mx, mz, mb = (m0+m1)/2, (m2+m3)/2, block_of['F2']; f = Frame(mx, HIGH, mz)
    w.obox(f, -5, 0, -5, 5, 4.4, 5, 'building', mb, 'cut', facade=False); ring(f, 5, 5, 4.4, mb)
    for sx in (-1, 1):
        for sz in (-1, 1): w.obox(f, sx*2.2-.25, 4.4, sz*2.2-.25, sx*2.2+.25, 118, sz*2.2+.25, 'post', mb, 'metal')
    for i, h in enumerate((22, 40, 58, 76, 94, 112)):
        q = 4.6-i*.3; w.obox(f, -q, h, -q, q, h+.35, q, 'ledge', mb, 'metal'); c = CORAL if i % 2 else AMBER; l = w.lamp(f.at(0, h+2.2, 0), c, 26, 34, 'lamp', mb, size=(1.4, 1, 1.4)); w.prop('mastlamp', f.sub(0, h+.35, 0), mb, (2.2, 2.6, 2.2), c, l)
        for sx in (-1, 1): w.perches.append((f.at(sx*(q-.5), h+.35, q-.5), mb))
        for k in range(3):                                                         # kites on poles around every platform
            g = f.sub(0, 0, 0, i*.7+k*2.094+.4); w.obox(g, -.05, h+.15, 2, .05, h+.25, q+4.2, 'rail', mb, 'metal'); w.prop('kite', g.sub(0, h-1.3, q+4.1, .3), mb, (1.25, 1.25, 1.25), [(.86, .30, .20), (.20, .62, .66), (.92, .62, .22)][(i+k) % 3])
    for i in range(10): w.prop('lattice', f.sub(0, 4.4+i*11.36, 0), mb, (4.4, 11.36, 4.4))
    w.obox(f, -1.6, 118, -1.6, 1.6, 118.4, 1.6, 'ledge', mb, 'metal'); w.obox(f, -.12, 118.4, -.12, .12, 126, .12, 'post', mb, None); w.prop('antenna', f.sub(0, 118.4, 0), mb, (1.6, 7.6, 1.6)); w.perches.append((f.at(.9, 118.4, -.9), mb))

    # ------------------------------------------------------------------ the stump of Tenfold, broken open on the south side
    tb = block_of['T']; f = Frame(0, 0, 178, .14); FT = 6.2
    w.obox(f, -19, -7, -19, 19, -2.2, 19, 'street', tb, 'cut'); w.obox(f, -17, -2.2, -17, 17, 1.0, 17, 'street', tb, 'cut')
    w.obox(f, -6, 1, -5, 6, 98, 7, 'building', tb, 'concrete', tint=(.62, .64, .66))
    legs = [(-15, -15, 38), (15, -15, 27), (-15, 15, 92), (15, 15, 74), (0, 15.4, 83), (-15.4, 0, 58), (15.4, 0, 44)]
    for lx, lz, h in legs: w.obox(f, lx-1.1, 1, lz-1.1, lx+1.1, h, lz+1.1, 'building', tb, 'concrete', tint=(.56, .58, .60)); w.perches.append((f.at(lx, h, lz), tb))
    for i in range(1, 15):
        y = 1+i*FT; cut = -16+min(26, max(0, (i-2)*2.6))+(r.random()-.5)*5; ex = 16-max(0, i-10)*2.0-r.random()*1.5; wx = -16+max(0, i-9)*.6
        if cut < 13: w.obox(f, wx, y-.45, max(cut, -16), ex, y, 16, 'ledge', tb, 'concrete', tint=(.5, .52, .54), slab=True); r.random() < .6 and w.perches.append((f.at(-10+r.random()*18, y, max(cut, -16)+.9), tb))
        if i % 3 == 0: l = w.lamp(f.at((9+r.random()*4)*(1 if i % 2 else -1), y+2.4, max(cut, -16)+2.5), CORAL if i % 2 else AMBER, 18, 17, 'lamp', tb); w.prop('worklamp', Frame(*l['p'], PI+.14), tb, tint=l['color'], lamp=l)
    w.perches += [(f.at(5, 98, 0), tb), (f.at(-5, 98, 6), tb), (f.at(0, 98, -4), tb)]
    g = f.sub(-4.4, 0, -5.5, PI/2); l = sign(g, 0, 50, 0, 8.6, 34.4, CORAL, tb, 6, proj=1, gain=150, thick=.5); l.update(p=f.at(0, 67, -7.4), n=f.dir(0, -1), size=(3.8, 15, .1), r=64)      # the lift company's sign, still burning
    for sx in (-1, 1): l = w.lamp(f.at(sx*9.5, 41, -8.5), AMBER, 60, 95, 'lamp', tb, size=(.8, .4, .8)); w.prop('worklamp', f.sub(sx*9.5, 41, -8.5, PI), tb, (2.2, 2.2, 2.2), AMBER, l)
    l = w.lamp(f.at(0, 100.2, 1), CORAL, 34, 60, 'lamp', tb, size=(1, 1, 1)); w.prop('mastlamp', f.sub(0, 98, 1), tb, (2, 2.6, 2), CORAL, l)
    for s in (-1, 1): bridge(min(s*18.4, s*36), max(s*18.4, s*36), 174.5, 178.5, -2.2, 'x', tb, thick=.6)         # causeways to the island
    for s in (-1, 1): w.box(s*36, -7, 170, s*32.8, ARC+1.7, 183, 'street', tb, 'pave'); flight(Frame(s*34.4, 0, 183, 0), 2.6, -2.2, .25, 65, .33, -4.7)

    # ------------------------------------------------------------------ the lantern line: two rails down the Long Cut
    RY = 25.0
    for s in (-1, 1): w.box(s*2.3-.13, RY, -205, s*2.3+.13, RY+.3, 150, 'rail', block_of['M'], 'metal')
    z = -200
    while z < 152:
        base = LOW if z < -50 else MID if z < 70 else HIGH
        if -110 < z < -88: z += 6; continue
        for s in (-1, 1): w.box(s*13.9, base, z-.3, s*14.5, RY+1.6, z+.3, 'post', near(0, z), 'metal')
        w.box(-15, RY+.3, z-.35, 15, RY+1.1, z+.35, 'ledge', near(0, z), 'metal'); w.perches += [((-14, RY+1.6, z), near(0, z)), ((6, RY+1.1, z), near(0, z))]; z += 38
    z = -196
    while z < 148:
        s = 1 if int(z) % 24 < 12 else -1; bl = near(0, z); c = AMBER if int(z/12) % 5 else CORAL; l = w.lamp((s*2.3, RY-1.9, z), c, 22, 26, 'lantern', bl, size=(.5, .9, .5)); w.prop('tram', Frame(s*2.3, RY, z), bl, tint=c, lamp=l); w.box(s*2.3-.55, RY-2.9, z-.55, s*2.3+.55, RY-.5, z+.55, 'sign', bl, None); z += 12

    # ------------------------------------------------------------------ signs, awnings and shop fronts on the faces that look at a street
    lanes = 0
    for q in w.facades:
        if not q['side'] or not q['ground']: continue
        g, fw, bl = q['f'], q['w'], q['block']; op = 0
        while op < 16 and w.inside(g.at(0, 2.2, 1.2+op)) is None: op += 1.0
        q['open'] = op
        if op < 5: q['shop'] = False
        if op < 7: continue
        bays = max(1, round(fw/3.3)); bw = fw/bays; tall = q['h']; y0 = w.blocks[bl]['y']
        if q['shop']:
            for i in range(bays):
                x = -fw/2+(i+.5)*bw
                if w.inside(g.at(x, 2, .9)): continue
                k = r.random()
                if k < .42: awning(g, x, 3.35, bw*.94, bl, pick(AWN))
                if k > .30 and w.inside(g.at(x, 3.9, .6)) is None and r.random() < .34: sign(g, x, 3.45, .05, bw*(.7+.2*r.random()), .8, pick([AMBER, CORAL, CYAN, WARM]), bl, r.randrange(24))
                if r.random() < .24: l = w.lamp(g.at(x, 1.9, .9), WARM, 9, 9, 'window', bl, g.dir(0, 1), (bw*.35, .8, .05)); q.setdefault('lit', {})[i] = l['id']
        if tall > 9:                                                               # blades hang in lanes along the streets
            edge = -1 if r.random() < .5 else 1; done = 0
            for e in (edge, -edge):
                if done >= (2 if tall > 24 else 1) or r.random() < .30: continue
                x = e*(fw/2-.5); sh = min(9.5, 3+r.random()*min(8, tall*.25)); y = 5.4+r.random()*max(0, min(16, tall-sh-6.5)); sw = min(1.9, .9+sh*.12)
                if w.inside(g.at(x, y+sh/2, .9), .3) is None and w.inside(g.at(x, y+.2, .9), .3) is None: sign(g, x, y, 0, sw, sh, pick([AMBER, CORAL, CYAN, CORAL, AMBER, CYAN, WARM]), bl, r.randrange(24), proj=1); done += 1
        if tall > 14 and r.random() < .30 and op > 9: sw = min(fw*.6, 7+r.random()*4); y = tall-3.4-r.random()*2; w.inside(g.at(0, y+1.2, .6), .1) is None and sign(g, 0, y, .05, sw, 2.3, pick([CORAL, CYAN, AMBER]), bl, r.randrange(12))
    # big roof signs, few and readable from far away
    for key, k, col in (('C2', 1, CORAL), ('D3', 0, CYAN), ('D2', 2, AMBER), ('E3', 1, CORAL), ('A3', 0, CYAN), ('E2', 0, CYAN), ('F3', 1, AMBER), ('B2', 0, AMBER), ('F1', 0, CORAL), ('E4', 2, AMBER), ('B4', 1, CORAL), ('A2', 1, AMBER)):
        tops = [b for b in w.solids if b.get('facade') and b['block'] == block_of[key]]; tops.sort(key=lambda b: -(b['c'][1]+b['h'][1])); b = tops[min(k, len(tops)-1)]; t = w.top(b['c'][0], b['c'][2]);
        if t[1] is not b: continue
        toward = -1 if b['c'][0] > 0 else 1; f = Frame(b['c'][0], b['c'][1]+b['h'][1], b['c'][2], b['yaw']+toward*PI/2); hd = b['h'][0]; sw = min(11, b['h'][2]*1.5)
        if w.inside(f.at(0, 3.2, hd-1.1), .4): continue
        l = sign(f, 0, 1.9, hd-1.3, sw, 3.0, col, block_of[key], r.randrange(12), gain=52); l['r'] = 34
        for sx in (-1, 1): w.obox(f, sx*sw*.38-.08, 0, hd-1.3, sx*sw*.38+.08, 1.9, hd-1.14, 'post', block_of[key], 'metal')

    # ------------------------------------------------------------------ big signs high up: boards on roofs and tall blades on tower corners, so the lanes above the streets have colour and marks to fly by
    def clear(f, x0, x1, y0, y1, z0, z1): return all(w.inside(f.at(x0+(x1-x0)*i/6, y0+(y1-y0)*j/4, z0+(z1-z0)*k/2), .05) is None for i in range(7) for j in range(5) for k in range(3))
    def outward(f, sides=(0, 1, 2, 3)):
        """the faces of a building, the one that looks at the Long Cut first, then the one towards the spawn"""
        c = f.at(0, 0, 0); return sorted(sides, key=lambda q: -(f.sub(0, 0, 0, q*PI/2).dir(0, 1)[0]*(-1 if c[0] > 0 else 1)*1.0+f.sub(0, 0, 0, q*PI/2).dir(0, 1)[2]*-.7))
    tops, blades = [], []; r.shuffle(stacks)
    for f, hw, hd, tiers, y, bl, style, roof in stacks:
        a, b = hw-tiers[-1][0], hd-tiers[-1][0]; far = lambda l, d: all(math.dist(q, f.at(0, y, 0)) > d for q in l)
        if roof == 'flat' and len(tops) < 22 and 11 < y < 95 and min(a, b) > 3 and far(tops, 34):
            for q in outward(f)[:2]:
                fw, fd = (a, b) if q % 2 == 0 else (b, a); g = f.sub(0, 0, 0, q*PI/2); sw = min(fw*2-1.2, 13 if y > 30 else 8.5); sh = sw/4.1; z = fd-1.0
                if sw < 5 or not clear(g, -sw/2, sw/2, y+.75, y+2.3+sh, z-.3, z+.5): continue
                sign(g, 0, y+1.9, z, sw, sh, pick([CORAL, CYAN, AMBER, CORAL, CYAN]), bl, r.randrange(24), gain=34, thick=.32); tops.append(f.at(0, y, 0)); w.perches.append((g.at(0, y+1.9+sh, z+.16), bl))
                for sx in (-.38, 0, .38): w.obox(g, sw*sx-.09, y, z-.22, sw*sx+.09, y+2.1+sh*.6, z-.04, 'post', bl, 'metal')
                break
        if len(blades) < 34 and y > 21 and len(tiers) > 1 and far(blades, 15):
            for q in outward(f)[:3]:
                base = tiers[0][1]*FH+GH-FH; ins = tiers[1][0]; fw, fd = (hw-ins, hd-ins) if q % 2 == 0 else (hd-ins, hw-ins); g = f.sub(0, 0, 0, q*PI/2); top = base+tiers[1][1]*FH; sh = min(11.5, (top-base)-2.2); sw = sh/4; ok = False
                if sh < 5: break
                for sx in (1, -1):
                    x, y0 = sx*(fw-.9), base+1.3+r.random()*max(0, top-base-sh-2)
                    if clear(g, x-.4, x+.4, y0-.2, y0+sh+.2, fd+.12, fd+sw+1.3): sign(g, x, y0, fd, sw, sh, pick([CORAL, CYAN, AMBER, CYAN, CORAL]), bl, r.randrange(24), proj=1, gain=32, thick=.36); blades.append(f.at(0, y, 0)); w.perches.append((g.at(x, y0+sh, fd+sw*.5), bl)); ok = True; break
                if ok: break
    # sign gates across the promenades: the first one stands in the player's opening view
    for gx, gy, gz, col, col2, a1, a2 in ((20.0, LOW, -126, CORAL, CYAN, 3, 9), (-20.0, LOW, -140, CYAN, AMBER, 5, 14), (20.0, MID, 12, CYAN, CORAL, 7, 1), (-20.0, MID, 34, CORAL, AMBER, 11, 16), (20.0, HIGH, 92, AMBER, CYAN, 2, 19), (-20.0, HIGH, 104, CYAN, CORAL, 8, 21)):
        f = Frame(gx, gy, gz, PI); bl = min(w.blocks, key=lambda b: math.dist((b['c'][0], b['c'][2]), (gx*1.6, gz)))['id']
        if not (clear(f, -5.6, 5.6, 4.6, 7.9, -.8, .8) and all(clear(f, x-.25, x+.25, .1, 4.6, -.25, .25) for x in (-5.2, 5.2))): print('no room for a gate at', gx, gz); continue
        for x in (-5.2, 5.2): w.obox(f, x-.14, 0, -.14, x+.14, 7.7, .14, 'post', bl, 'metal'); w.obox(f, x-.34, 0, -.34, x+.34, .5, .34, 'post', bl, 'trim')
        for y in (4.75, 7.45): w.obox(f, -5.2, y, -.10, 5.2, y+.16, .10, 'rail', bl, 'metal')
        sign(f, 0, 4.98, .06, 9.4, 2.32, col, bl, a1, gain=40, thick=.22); sign(f.sub(0, 0, 0, PI), 0, 4.98, .06, 9.4, 2.32, col2, bl, a2, gain=40, thick=.22); w.perches.append((f.at(0, 7.61, 0), bl)); a1 == 3 and w.prop('herons', f, bl, lamp=w.lamps[-2])
    print(len(tops), 'roof signs', len(blades), 'tall blades')

    # ------------------------------------------------------------------ street lamps, lantern strings, crates and clutter
    def lamppost(x, z, y, c=AMBER):
        if not w.free(x, y+.05, z, .5, 5) or any(w.inside((x, y+q, z), .35) for q in (2.6, 3.4, 4.35, 4.9)): return
        bl = near(x, z); w.box(x-.09, y, z-.09, x+.09, y+4.5, z+.09, 'post', bl, None); l = w.lamp((x, y+4.35, z), c, 16, 24, 'lamp', bl, size=(.25, .3, .25)); w.prop('lamppost', Frame(x, y, z), bl, tint=c, lamp=l); w.perches.append(((x, y+4.5, z), bl)) if r.random() < .12 else None
    for s in (-1, 1):
        for z in range(-198, -112, 17): lamppost(s*23.2, z, LOW)
        for z in range(-84, -52, 15): lamppost(s*23.2, z, LOW)
        for z in range(-38, 66, 20): lamppost(s*23.2, z, MID)
        for z in range(82, 148, 18): lamppost(s*23.2, z, HIGH)
        for x in range(34, 204, 24): lamppost(s*x, -164.2, LOW); lamppost(s*(x+12), -111.4, LOW); lamppost(s*x, -86.8, LOW); lamppost(s*(x+10), -57.2, LOW); lamppost(s*x, -43.0, MID); lamppost(s*(x+9), 3.2, MID); lamppost(s*x, 59.2, MID); lamppost(s*(x+11), 77.0, HIGH); lamppost(s*(x+4), 126.2, HIGH)
    def span(x, z, y, axis):
        """distance to a wall on each side of a street"""
        out = []
        for d in (-1, 1):
            t = 0.0
            while t < 13:
                p = (x+d*t, y, z) if axis == 'x' else (x, y, z+d*t); b = w.inside(p)
                if b: out.append(t if b['kind'] == 'building' else None); break
                t += .1
            else: out.append(None)
        return out if None not in out else None
    def string(x, z, y, axis, n=5):
        q = span(x, z, y, axis)
        if not q or sum(q) < 5: return
        a, b = q; L = a+b; mid = (b-a)/2; bl = near(x, z); fx = Frame(x+(mid if axis == 'x' else 0), y, z+(mid if axis == 'z' else 0), 0 if axis == 'x' else PI/2)
        w.obox(fx, -L/2, -.04, -.04, L/2, .04, .04, 'rail', bl, None); w.prop('cable', fx, bl, (L, 1, 1)); c = pick([AMBER, CORAL, WARM, CYAN, AMBER]); l = w.lamp(fx.at(0, -.75, 0), c, 15, 17, 'lantern', bl, size=(L*.35, .2, .2)); n = max(3, int(L/2.4))
        for i in range(n): u = (i+.5)/n-.5; w.prop('lantern', fx.sub(u*L, -.62-.18*math.cos(u*PI), 0), bl, (.8, .8, .8), c, l)
    for x, x2 in ((85, 71), (-77, -85)):
        for z in (-198, -188, -178, -146, -136, -126, -76, -66): string(x, z, LOW+6.4+r.random()*2.4, 'x')
        for z in (-38, -30, -20, -10, -2, 20, 30, 40, 50): string(x, z, MID+6.2+r.random()*3, 'x')
        for z in (84, 94, 104, 114, 142, 154, 166, 178, 190): string(x2, z, HIGH+6.4+r.random()*4, 'x')
    for x, x2 in ((146, 132), (-144, -136)):
        for z in (-190, -174, -140, -124, -30, -8, 24, 44, 90, 110, 150, 172): string(x if z < 70 else x2, z, (LOW if z < -50 else MID if z < 70 else HIGH)+7+r.random()*3, 'x')
    for z, y in ((-159, LOW), (8, MID), (131, HIGH)):
        for x in (36, 50, 64, 100, 114, 128, 160, 176, 192, -36, -50, -62, -92, -106, -122, -158, -172, -190): string(x, z, y+6.6+r.random()*3, 'z')
    for _ in range(900):                                                           # crates and barrels against walls and in corners
        x, z = (r.random()*2-1)*200, (r.random()*2-1)*200
        y = LOW if z < -50 else MID if z < 70 else HIGH
        if -112 < z < -86 or abs(x) < 25 or not w.free(x, y+.05, z, 1.0) or w.ground(x, z, y) is None: continue
        if any(w.inside((x+a*2.2, y+1, z+b*2.2)) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): crates(w, r, x, y, z, near(x, z))
    for q in w.facades:                                                            # vending niches, meters and pipes near the ground
        if not q['ground'] or not q['side']: continue
        g, fw, bl = q['f'], q['w'], q['block']
        if r.random() < .30 and q.get('open', 0) >= 7:
            x = (r.random()-.5)*(fw-2.4)
            if w.free(*g.at(x, .05, .9), .5) : c = pick([CYAN, CORAL, WARM]); w.obox(g, x-.55, 0, .02, x+.55, 2.0, .82, 'crate', bl, None); l = w.lamp(g.at(x, 1.3, 1.25), c, 7, 6, 'sign', bl, g.dir(0, 1), (.4, .7, .05)); w.prop('vending', g.sub(x, 0, .02), bl, tint=c, lamp=l)
        for _ in range(2):
            if q['h'] > 7 and r.random() < .6: x = (1 if r.random() < .5 else -1)*(fw/2-.28-r.random()*.3); w.prop('pipe', g.sub(x, 0, .16), bl, (1, q['h']-.5, 1))
    for z0, y, xs in ((-50, LOW, (85, -77)), (70, MID, (71, -85))):                # stalls on the landings of the stepped streets
        for cx in xs:
            for k in range(3):
                zl = z0+2.94*(k+1)+6.746*k+3.4; yy = y+1.75*(k+1)
                for sx in (-1, 1): r.random() < .8 and stall(Frame(cx+sx*5.2, yy, zl, -sx*PI/2), near(cx, zl), pick(AWN), 2.8)
    for x, z, y in ((40, -159, LOW), (-60, -159, LOW), (85, -100, LOW), (-77, -140, LOW), (110, -159, LOW), (54, 8, MID), (-48, 8, MID), (120, 8, MID), (-110, 64, MID), (62, 64, MID), (-40, 131, HIGH), (100, 131, HIGH), (-120, 131, HIGH), (20, -130, LOW), (-20, -180, LOW), (22, 30, MID), (-21, 100, HIGH)): w.prop('grate', Frame(x, y, z), near(x, z)); w.vents.append((x, y+.05, z))
    for x, z, a in ((-7, -182, .08), (7.5, -128, -.1), (-8, -40, .05), (8, 22, .1), (-7.5, 62, -.06), (60, -100, PI/2+.1), (-110, -95, PI/2), (120, -103, PI/2-.08), (22, 160, .7)):   # barges
        f = Frame(x, WATER, z, a); bl = near(x, z); w.obox(f, -1.7, -.3, -5.2, 1.7, .75, 5.2, 'crate', bl, None); w.prop('barge', f, bl); l = w.lamp(f.at(0, 2.3, -3.6), pick([AMBER, WARM, CORAL]), 13, 12, 'lantern', bl); w.prop('lantern', f.sub(0, 2.3, -3.6), bl, tint=l['color'], lamp=l)
        w.obox(f, -.95, .75, 1.2, .95, 2.3, 4.0, 'crate', bl, None); w.prop('cabin', f.sub(0, .75, 2.6), bl, (1.9, 1.55, 2.8)); w.obox(f, -.05, .75, -3.65, .05, 2.7, -3.55, 'post', bl, None); w.prop('mastpole', f.sub(0, .75, -3.6), bl, (.6, 1.95, .6))

    # ------------------------------------------------------------------ the future, bolted onto the old brick. Its own dice, so nothing above moves
    import random; d = random.Random(2079); seed = lambda: d.randrange(256); far2 = lambda l, p, m: all(math.hypot(p[0]-q[0], p[2]-q[2]) > m for q in l); keep = lambda x, z, m=3.4: all(math.hypot(x-a, z-b) > m for a, b in KEEP); dim = lambda c, k: tuple(v*k for v in c); count = {}
    def note(k): count[k] = count.get(k, 0)+1
    # Meridian pylons, in the middle of yards, courts, squares and landings
    pyl = []
    def pylon(x, z, y, a, reach=5):
        for q in range(36):
            t = q*2.4; X, Z = x+math.cos(t)*reach*math.sqrt(q/36), z+math.sin(t)*reach*math.sqrt(q/36); level = lambda i, j: (w.top(X+i, Z+j, y+.3) or (-99,))[0]
            if not keep(X, Z) or w.ground(X, Z, y) is None or not w.free(X, y+.05, Z, 1.7, 2.4) or not w.free(X, y+3, Z, .9, 12) or any(abs(level(i*1.2, j)-y) > .06 for i in (-1, 1) for j in (-1, 1)): continue
            f = Frame(X, y, Z, a); bl = near(X, Z); w.obox(f, -1.0, 0, -.72, 1.0, .62, .72, 'post', bl, None); w.obox(f, -.55, .62, -.26, .58, 8.2, .26, 'post', bl, None); w.obox(f, -.05, 8.2, -.14, .72, 14.9, .14, 'post', bl, None)
            l = w.lamp(f.at(.4, 6.5, 1.0), ICE, 17, 26, 'sign', bl, f.dir(0, 1), (.2, 5.5, .1)); w.prop('pylon', f, bl, (1, 1, 1), dim(ICE, .62), l, seed()); w.perches.append((f.at(.45, 14.9, 0), bl)); pyl.append((X, y, Z)); note('pylon'); return True
        return False
    for b in list(w.blocks):
        if 'court' in b: pylon(b['court'][0]-4.2, b['court'][1]-3.6, b['y'], .5+d.random())
    for p, _, k in list(w.encounters):
        if k == 'yard': pylon(p[0]-5.4, p[2]-4.2, p[1], d.random()*6.28)
    for x, z, y in ((20.5, -96, LOW), (-20.5, -172, LOW), (-20.5, -6, MID), (20.5, 46, MID), (-20.5, 118, HIGH), (20.5, 132, HIGH), (52, -128, LOW), (85, -160, LOW), (-77, -114, LOW), (146, -100, LOW), (-144, 8, MID), (120, 66, MID), (-40, 131, HIGH), (71, 150, HIGH), (150, 131, HIGH)):
        if far2(pyl, (x, 0, z), 24): pylon(x, z, y, d.random()*6.28)
    # light strips under eaves and down corners, on the side that faces a street
    eaves = []
    for f, hw, hd, tiers, y, bl, style, roof in stacks:
        if roof == 'crown' or y < 8: continue
        for q in outward(f)[:2 if style in ('slab', 'glass') else 1]:
            hh = sum(n for _, n in tiers)*FH+GH-FH; ins = tiers[-1][0]; fw, fd = (hw-ins, hd-ins) if q % 2 == 0 else (hd-ins, hw-ins); g = f.sub(0, 0, 0, q*PI/2); top, z = (hh-.17, fd+.50) if roof == 'tiles' else (hh-.45, fd+.28); e = g.at(0, 0, fd+5); col = hue(e[0], e[2])
            if top < 6 or not clear(g, -fw+.3, fw-.3, top-.35, top-.07, z+.16, z+1.2) or not far2(eaves, g.at(0, 0, fd), 13) or d.random() < .22: continue
            l = w.lamp(g.at(0, top-.5, fd+.85), col, 11+min(6, fw*.5), 13+fw*1.6, 'window', bl, (0, -1, 0), (fw*.8, .05, .05)); l['yaw'] = g.a; w.prop('strip', g.sub(0, top, z), bl, (fw*2-.5, 1, 1), dim(col, .66), l, seed()); eaves.append(g.at(0, 0, fd)); note('eave strip')
            if style in ('slab', 'glass', 'mid') and len(tiers) > 1 and tiers[1][1] > 3 and d.random() < .62:
                i1 = tiers[1][0]; a1, b1 = (hw-i1, hd-i1) if q % 2 == 0 else (hd-i1, hw-i1); y0 = tiers[0][1]*FH+GH-FH+1.0; h1 = min(46, tiers[1][1]*FH-1.8); sx = 1 if d.random() < .5 else -1
                if all((w.inside(g.at(sx*(a1-.35), y0+h1*j/16, b1+.3)) or dict(kind='ledge'))['kind'] == 'ledge' for j in range(17)): l = w.lamp(g.at(sx*(a1-.35), y0+h1/2, b1+.9), col, 13, 16+h1*.7, 'window', bl, g.dir(0, 1), (.05, h1*.42, .05)); w.prop('vstrip', g.sub(sx*(a1-.35), y0, b1+.01), bl, (1, h1, 1), dim(col, .66), l, seed()); note('corner strip')
    # cable bundles over the streets, and what they feed down the walls
    for x, z, y, ax in [(x, z, y, 'x') for x, zs, y in ((85, (-193, -141, -71), LOW), (-77, (-183, -131, -62), LOW), (85, (-34, -15, 25, 46), MID), (-77, (-25, -6, 35), MID), (71, (89, 110, 160, 184), HIGH), (-85, (99, 148, 172), HIGH), (146, (-182, -132), LOW), (-144, (-160, -35), LOW), (146, (-19, 36), MID), (132, (100, 161), HIGH), (-136, (100, 160), HIGH)) for z in zs]+[(x, z, y, 'z') for z, y in ((-159, LOW), (8, MID), (131, HIGH)) for x in (43, 57, 107, 121, 168, 184, -43, -56, -99, -114, -165, -182)]:
        yy = y+9.6+d.random()*5; q = span(x, z, yy, ax)
        if not q or sum(q) < 4.5: continue
        a, b = q; L = a+b; mid = (b-a)/2; bl = near(x, z); fx = Frame(x+(mid if ax == 'x' else 0), yy, z+(mid if ax == 'z' else 0), 0 if ax == 'x' else PI/2)
        if any(w.inside(fx.at(L*(i/12-.5), h, 0), .15) for i in range(1, 12) for h in (.1, -.35, -.7)): continue
        w.obox(fx, -L/2, -.14, -.14, L/2, .06, .14, 'rail', bl, None); w.prop('bundle', fx, bl, (L, 1, 1), seed=seed()); note('bundle')
    ticks = []
    for q in w.facades:
        if not q['ground'] or not q['side']: continue
        g, fw, bl, h = q['f'], q['w'], q['block'], q['h']
        if h > 9 and d.random() < .26: x = (1 if d.random() < .5 else -1)*(fw/2-.78); hh = min(h-.6, 30); clear(g, x-.3, x+.3, 4.7, hh, .10, .3) and (w.prop('riser', g.sub(x, 4.4, .02), bl, (1, hh-4.4, 1), seed=seed()), note('riser'))
        if q.get('open', 0) < 6 or fw < 5: continue
        at = g.at(0, 0, 3); col = hue(at[0], at[2])
        if d.random() < .42 and far2(ticks, at, 25):                               # running text over the shutters
            for x in (0, fw*.22, -fw*.22):
                W2 = min(3.9, fw-1.4); y0 = 3.86
                if clear(g, x-W2/2, x+W2/2, y0, y0+W2/8, .10, .5): l = w.lamp(g.at(x, y0+.2, .75), col, 8, 7, 'sign', bl, g.dir(0, 1), (W2*.4, .1, .05)); w.obox(g, x-W2/2, y0, 0, x+W2/2, y0+W2/8, .14, 'sign', bl, None); w.prop('ticker', g.sub(x, y0, 0), bl, (W2, W2/8, .14), dim(col, .9), l, seed(), art=d.randrange(24)); ticks.append(at); note('ticker'); break
        elif h > 15 and d.random() < .5 and far2(ticks, at, 26):                   # a long one between the floors
            W2 = min(13, fw-1.6); y0 = GH+FH*(2 if h < 22 else 3)-.75
            if W2 > 6 and clear(g, -W2/2, W2/2, y0, y0+W2/8, .10, .7): l = w.lamp(g.at(0, y0+.7, 1.2), col, 15, 24, 'sign', bl, g.dir(0, 1), (W2*.42, .5, .05)); w.obox(g, -W2/2, y0, 0, W2/2, y0+W2/8, .24, 'sign', bl, None); w.prop('ticker', g.sub(0, y0, 0), bl, (W2, W2/8, .24), dim(col, .9), l, seed(), art=d.randrange(24)); ticks.append(at); note('long ticker')
    # charging posts at the kerb, pumps on the quays, pads for drones, masts on the high roofs
    posts = []
    for x, z, y in [(s*22.2, z, LOW) for s in (-1, 1) for z in range(-190, -60, 26)]+[(s*22.2, z, MID) for s in (-1, 1) for z in range(-30, 64, 27)]+[(s*22.2, z, HIGH) for s in (-1, 1) for z in range(90, 148, 27)]+[(s*x, z, y) for s in (-1, 1) for x in range(44, 200, 31) for z, y in ((-162, LOW), (-84.4, LOW), (5, MID), (128.6, HIGH))]:
        if keep(x, z, 2.2) and far2(posts, (x, 0, z), 15) and w.free(x, y+.05, z, .75, 2) and w.ground(x, z, y) is not None: f = Frame(x, y, z, (PI/2 if x < 0 else -PI/2) if abs(x) < 25 else PI*(d.random() < .5)); bl = near(x, z); col = hue(x, z); w.obox(f, -.22, 0, -.12, .22, 1.6, .12, 'post', bl, None); l = w.lamp(f.at(0, 1.1, .7), col, 6, 4, 'window', bl, f.dir(0, 1), (.1, .4, .05)); w.prop('charger', f, bl, tint=dim(col, .8), lamp=l, seed=seed()); posts.append((x, y, z)); note('charger')
    for s in (-1, 1):
        for z, y in ((-186, LOW), (-134, LOW), (-68, LOW), (-24, MID), (38, MID), (110, HIGH)):
            f = Frame(s*14.9, y, z, s*PI/2)
            if keep(s*14.9, z, 2.5) and w.free(s*14.9, y+.05, z, 1.15, 1.7) and w.ground(s*14.9, z, y) is not None: bl = near(s*14, z); w.obox(f, -.85, 0, -.5, .85, 1.25, .5, 'crate', bl, None); l = w.lamp(f.at(.34, .8, .8), AMBER, 5, 4, 'window', bl, f.dir(0, 1), (.2, .1, .05)); w.prop('pump', f, bl, tint=dim(AMBER, .8), lamp=l, seed=seed()); note('pump')
    pads, masts = [], []
    for f, hw, hd, tiers, y, bl, style, roof in stacks:
        if roof != 'flat': continue
        a, b = hw-tiers[-1][0], hd-tiers[-1][0]; k = [(sx, sz) for sx in (-1, 1) for sz in (-1, 1)]; d.shuffle(k)
        if y > 24 and min(a, b) > 3 and far2(masts, f.at(0, 0, 0), 34):
            for sx, sz in k:
                g = f.sub(sx*(a-1.5), y, sz*(b-1.5), d.random()*6.28)
                if w.free(*g.at(0, .05, 0), .7, 8): e = g.at(0, 0, 0); w.obox(g, -.30, 0, -.30, .30, 4.2, .30, 'post', bl, None); w.obox(g, -.17, 4.2, -.17, .17, 8.5, .17, 'post', bl, None); l = w.lamp(g.at(0, 2, .9), hue(e[0], e[2]), 8, 7, 'window', bl, g.dir(0, 1), (.05, 1.4, .05)); w.prop('datamast', g, bl, tint=dim(l['color'], .7), lamp=l, seed=seed()); w.perches.append((g.at(0, 8.5, 0), bl)); masts.append(e); note('data mast'); break
        if 7 < y < 70 and far2(pads, f.at(0, 0, 0), 24):
            for sx, sz in k:
                g = f.sub(sx*(a+.75), y+.74, sz*(b-1.4), sx*PI/2)
                if clear(g, -.6, .6, .08, .9, -.5, .6):
                    e = g.at(0, 0, 2); c = hue(e[0], e[2]); l = w.lamp(g.at(0, .55, .5), c, 5, 3, 'window', bl, (0, 1, 0), (.3, .05, .3)); w.obox(g, -.5, 0, -.5, .5, .07, .5, 'ledge', bl, None); w.prop('dronepad', g, bl, tint=dim(c, .9), lamp=l, seed=seed()); pads.append(e); note('pad')
                    if d.random() < .6: w.prop('drone', g, bl, tint=dim(c, .9), lamp=l, seed=seed()); w.obox(g, -.42, .07, -.42, .42, .32, .42, 'crate', bl, None); note('drone')
                    else: w.perches.append((g.at(0, .07, 0), bl))
                    break
    print('grafted:', count)

    # ------------------------------------------------------------------ places for people: perches, patrols, encounters
    w.solids = [b for b in w.solids if not b.get('off')]; w.grid = {}
    for i, b in enumerate(w.solids):
        b['id'] = i; a = b['aabb']
        for gx in range(int(a[0]//12), int(a[3]//12)+1):
            for gz in range(int(a[2]//12), int(a[5]//12)+1): w.grid.setdefault((gx, gz), []).append(b)
    w.perches = [(p, b) for p, b in w.perches if w.ground(p[0], p[2], p[1]) is not None and w.free(p[0], p[1]+.02, p[2], .3) and abs(p[0]) < 205 and abs(p[2]) < 205]
    w.vents = [v for v in w.vents if w.top(v[0], v[2], v[1]+.2)]
    def walk(a, b):
        """a straight walk on the ground: returns the points where it stands, or None if something is in the way"""
        L = math.hypot(b[0]-a[0], b[2]-a[2]); n = max(1, int(L/.5)); y = a[1]
        for i in range(n+1):
            x, z = a[0]+(b[0]-a[0])*i/n, a[2]+(b[2]-a[2])*i/n; t = w.top(x, z, y+.46)
            if not t or abs(t[0]-y) > .8 or t[1]['kind'] == 'water': return None
            y = t[0]
            if not w.free(x, y+.5, z, .42, 1.4): return None
        return y
    def stand(x, z, y):
        for q in range(40):
            a = q*2.4; d = .28*math.sqrt(q)*1.2; X, Z = x+math.cos(a)*d, z+math.sin(a)*d; g = w.ground(X, Z, y)
            if g is not None and w.free(X, g+.05, Z, .5): return (X, g, Z)
        return None
    for b in w.blocks:
        x0, z0, x1, z1 = b['rect']; y = b['y']
        if len(b['key']) == 2:
            best = []
            for off in (2.2, 3.4, 4.6):
                c = [stand(x, z, y) for x, z in ((x0-off, z0-off), (x1+off, z0-off), (x1+off, z1+off), (x0-off, z1+off))]; loop = []
                for i in range(4):
                    if c[i] and c[(i+1) % 4] and walk(c[i], c[(i+1) % 4]) is not None: loop.append(i)
                if len(loop) == 4: best = c; break
                if len(loop) >= 1 and not best:                                     # a beat along the sides that are open, there and back
                    run = [i for i in range(4) if i in loop]; i = run[0]; seq = [c[i], c[(i+1) % 4]]; j = (i+1) % 4
                    while j in loop and j != i: seq.append(c[(j+1) % 4]); j = (j+1) % 4
                    best = seq+seq[-2:0:-1]
            if best: w.patrols.append(dict(block=b['id'], pts=best))
    for z0, z1, y in ((-200, -170, LOW), (-150, -115, LOW), (-45, -4, LOW), (40, 100, LOW), (-40, 0, MID), (18, 64, MID), (76, 122, HIGH)):
        for s in (-1, 1):
            for x in (15.4, 20.5):
                a, c = stand(s*x, z0, y), stand(s*x, z1, y)
                if a and c and abs(a[1]-y) < .1 and abs(c[1]-y) < .1 and walk(a, c) is not None: w.patrols.append(dict(block=near(s*13, z0), pts=[a, c])); break
    for b in w.blocks:
        if 'court' in b: p = stand(b['court'][0]+4, b['court'][1]+3, b['y']); p and w.encounters.append((p, b['id'], 'court'))
    for x, z, y, k in ((46, -131, LOW, 'market'), (34, -141, LOW, 'market'), (0, -73, LOW, 'bridge'), (0, 8, MID, 'bridge'), (0, 131, HIGH, 'bridge'), (85, -66, LOW, 'steps'), (-85, 79, MID+1.75, 'steps'), (16, 60, LOW, 'gallery'), (-16, -20, LOW, 'gallery'), (16, -180, ARC, 'arcade'), (-16, 30, ARC, 'arcade'), (-30, 131, HIGH, 'street'), (110, 131, HIGH, 'street'), (110, -159, LOW, 'street'), (-110, 8, MID, 'street')):
        p = stand(x, z, y); p and w.encounters.append((p, near(x, z), k))
    roofs = [b for b in w.solids if b.get('facade') and 9 < b['c'][1]+b['h'][1] < 46 and min(b['h'][0], b['h'][2]) > 6]; r.shuffle(roofs)
    for b in roofs[:26]: p = stand(b['c'][0], b['c'][2], b['c'][1]+b['h'][1]); p and abs(p[1]-b['c'][1]-b['h'][1]) < .1 and w.encounters.append((p, b['block'], 'roof'))
    def roomy(x, y, z, q=.62): return w.free(x, y, z) and not any(w.inside((x+math.cos(a*PI/6)*q*k, y+h, z+math.sin(a*PI/6)*q*k)) for a in range(12) for k in (.5, 1) for h in (.12, .3, .5))
    for i, (p, bl, k) in enumerate(w.encounters):                                  # step aside from low things like skylights and planters
        if roomy(*p): continue
        for n in range(1, 90):
            x, z = p[0]+math.cos(n*2.4)*n**.5*.32, p[2]+math.sin(n*2.4)*n**.5*.32; t = w.top(x, z, p[1]+.3)
            if t is not None and abs((t[0] if isinstance(t, tuple) else t)-p[1]) < .05 and roomy(x, p[1], z): w.encounters[i] = ((x, p[1], z), bl, k); break
        else: print('encounter', i, 'has no room', p)
    w.spawn = dict(p=(21.3, 0.0, -152.0), yaw=-.06); w.bounds = (-205, -205, 205, 205)
    return w


def crates(w, r, x, y, z, bl):
    k = r.random(); f = Frame(x, y, z, r.random()*.6-.3)
    if k < .3: w.obox(f, -.34, 0, -.34, .34, .95, .34, 'crate', bl, None); w.prop('barrel', f, bl, (.68, .95, .68)); return
    s = .8+r.random()*.5; w.obox(f, -s/2, 0, -s/2, s/2, s*.9, s/2, 'crate', bl, None); w.prop('crate', f, bl, (s, s*.9, s))
    if k > .6:
        t = s*.8; g = f.sub(.1, s*.9, -.05, .35)
        if w.free(*g.at(0, .05, 0), .3, .8): w.obox(g, -t/2, 0, -t/2, t/2, t*.9, t/2, 'crate', bl, None); w.prop('crate', g, bl, (t, t*.9, t))
    g = f.sub(s*.5+.62, 0, .1, .2)
    if k > .45 and w.free(*g.at(0, .05, 0), .45, 1): w.obox(g, -.4, 0, -.4, .4, .7, .4, 'crate', bl, None); w.prop('crate', g, bl, (.8, .7, .8))


if __name__ == '__main__':
    import time, collections; t = time.time(); w = build(); print('built in', round(time.time()-t, 1), 's'); print(len(w.solids), 'solids', dict(collections.Counter(b['kind'] for b in w.solids)))
    print(len(w.facades), 'facades', len(w.props), 'props', len(w.lamps), 'lamps', dict(collections.Counter(l['kind'] for l in w.lamps))); print(len(w.perches), 'perches', len(w.patrols), 'patrols', len(w.encounters), 'encounters', len(w.vents), 'vents')
    print('panels', sum(q['floors']*max(1, round(q['w']/3.3)) for q in w.facades), 'height', max(b['aabb'][4] for b in w.solids)); print(collections.Counter(p['mod'] for p in w.props))
