"""Draws the art sheet of the great signs: our own wide letters and digits, and four pictures, all as distance fields, so they stay sharp at the height of a house.
Usage: python tools/heights_art.py [preview.png]. Writes assets/heights/art.webp (grey, 2048 x 1728) and art.json (where everything is)."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ND
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'heights'); W, H, SS = 2048, 1728, 4
sheet = np.zeros((H, W), np.uint8)
def field(mask, reach):
    """signed distance in final pixels, .5 at the edge, brighter inside"""
    a = np.asarray(mask) > 127; d = ND.distance_transform_edt(a)-ND.distance_transform_edt(~a); d = np.clip(d/SS/reach*.5+.5, 0, 1); h, w = d.shape; return (d.reshape(h//SS, SS, w//SS, SS).mean((1, 3))*255+.5).astype(np.uint8)
# ---------------------------------------------------------------- letters: one even stroke, square shoulders with one cut corner. Unit box, y down
ST = .17
def arc(cx, cy, rx, ry, a, b, n=18): return [(cx+rx*math.cos(math.radians(a+(b-a)*i/n)), cy+ry*math.sin(math.radians(a+(b-a)*i/n))) for i in range(n+1)]
C = .2
GL = {
 'A': [[(0, 1), (0, C), (C, 0), (1, 0), (1, 1)], [(0, .6), (1, .6)]], 'B': [[(0, 0), (.82, 0), (.95, .13), (.95, .36), (.82, .49), (0, .49)], [(.82, .49), (1, .64), (1, .85), (.85, 1), (0, 1), (0, 0)]], 'C': [[(1, 0), (C, 0), (0, C), (0, 1-C), (C, 1), (1, 1)]], 'D': [[(0, 0), (1-C, 0), (1, C), (1, 1-C), (1-C, 1), (0, 1), (0, 0)]],
 'E': [[(1, 0), (0, 0), (0, 1), (1, 1)], [(0, .5), (.82, .5)]], 'F': [[(1, 0), (0, 0), (0, 1)], [(0, .5), (.82, .5)]], 'G': [[(1, 0), (C, 0), (0, C), (0, 1-C), (C, 1), (1, 1), (1, .52), (.52, .52)]], 'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]], 'I': [[(.5, 0), (.5, 1)]], 'J': [[(1, 0), (1, 1-C), (1-C, 1), (C, 1), (0, 1-C), (0, .7)]],
 'K': [[(0, 0), (0, 1)], [(1, 0), (.3, .5), (1, 1)], [(0, .5), (.3, .5)]], 'L': [[(0, 0), (0, 1), (1, 1)]], 'M': [[(0, 1), (0, 0), (.5, .5), (1, 0), (1, 1)]], 'N': [[(0, 1), (0, 0), (1, 1), (1, 0)]], 'O': [[(C, 0), (1, 0), (1, 1-C), (1-C, 1), (0, 1), (0, C), (C, 0)]], 'P': [[(0, 1), (0, 0), (1-C, 0), (1, C), (1, .42), (.85, .57), (0, .57)]],
 'Q': [[(C, 0), (1, 0), (1, 1-C), (1-C, 1), (0, 1), (0, C), (C, 0)], [(.62, .62), (1, 1)]], 'R': [[(0, 1), (0, 0), (1-C, 0), (1, C), (1, .38), (.85, .54), (0, .54)], [(.5, .54), (1, 1)]], 'S': [[(1, 0), (C, 0), (0, .14), (0, .38), (.14, .5), (.86, .5), (1, .62), (1, .86), (1-C, 1), (0, 1)]], 'T': [[(0, 0), (1, 0)], [(.5, 0), (.5, 1)]],
 'U': [[(0, 0), (0, 1-C), (C, 1), (1, 1), (1, 0)]], 'V': [[(0, 0), (.5, 1), (1, 0)]], 'W': [[(0, 0), (.22, 1), (.5, .4), (.78, 1), (1, 0)]], 'X': [[(0, 0), (1, 1)], [(1, 0), (0, 1)]], 'Y': [[(0, 0), (.5, .48), (1, 0)], [(.5, .48), (.5, 1)]], 'Z': [[(0, 0), (1, 0), (0, 1), (1, 1)]],
 '0': [[(C, 0), (1, 0), (1, 1-C), (1-C, 1), (0, 1), (0, C), (C, 0)]], '1': [[(.12, .2), (.5, 0), (.5, 1)]], '2': [[(0, 0), (1-C, 0), (1, C), (1, .4), (0, .8), (0, 1), (1, 1)]], '3': [[(0, 0), (1, 0), (1, 1-C), (1-C, 1), (0, 1)], [(.25, .5), (1, .5)]], '4': [[(.72, 1), (.72, 0), (0, .68), (1, .68)]], '5': [[(1, 0), (0, 0), (0, .45), (1-C, .45), (1, .62), (1, 1-C), (1-C, 1), (0, 1)]],
 '6': [[(1, 0), (C, 0), (0, C), (0, 1), (1-C, 1), (1, 1-C), (1, .48), (0, .48)]], '7': [[(0, 0), (1, 0), (.35, 1)]], '8': [[(C, 0), (1, 0), (1, 1-C), (1-C, 1), (0, 1), (0, C), (C, 0)], [(0, .49), (1, .49)]], '9': [[(0, 1), (1-C, 1), (1, 1-C), (1, 0), (C, 0), (0, C), (0, .52), (1, .52)]],
 '&': [[(1, 1), (.18, .28), (.18, .1), (.3, 0), (.6, 0), (.7, .12), (.7, .28), (0, .66), (0, .86), (.14, 1), (.6, 1), (1, .62)]], '-': [[(.1, .5), (.9, .5)]], '.': [[(.42, .98), (.5, .98)]], "'": [[(.5, 0), (.5, .2)]] }
THIN = {'I': .30, '1': .62, '.': .34, "'": .3, '-': .7, 'M': 1.15, 'W': 1.2, 'J': .9, 'E': .88, 'F': .88, 'L': .85, 'T': .95}
CELL, COLS = 96, 21; glyphs = {}
for i, (ch, strokes) in enumerate(GL.items()):
    n = CELL*SS; im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); w = THIN.get(ch, 1); hh = 58*SS; ww = 50*SS*w; x0, y0 = (n-ww)/2, (n-hh)/2; t = ST*hh
    for s in strokes:
        p = [(x0+x*ww, y0+y*hh) for x, y in s]; d.line(p, fill=255, width=round(t), joint='curve')
        for q in (p[0], p[-1]): d.rectangle([q[0]-t/2, q[1]-t/2, q[0]+t/2, q[1]+t/2], fill=255)
        for q in p[1:-1]: d.ellipse([q[0]-t/2, q[1]-t/2, q[0]+t/2, q[1]+t/2], fill=255)
    X, Y = i % COLS*CELL, i//COLS*CELL; sheet[Y:Y+CELL, X:X+CELL] = field(im, 9); glyphs[ch] = [i, round((50*w+ST*58)/CELL, 4)]
# ---------------------------------------------------------------- pictures, each 512 x 768 in two layers side by side: the big shape, and the lines in it
PW, PH, TOP = 512, 768, 192
def curve(pts, closed=True, n=14):
    """a smooth line through points (Catmull-Rom). A point given as (x, y, 0) is a sharp corner"""
    P = [tuple(p[:2]) for p in pts]; sharp = [len(p) > 2 for p in pts]; m = len(P); out = []
    for i in range(m if closed else m-1):
        p0, p1, p2, p3 = P[(i-1) % m] if closed or i else P[i], P[i], P[(i+1) % m], P[(i+2) % m] if closed or i+2 < m else P[(i+1) % m]
        if sharp[i]: p0 = p1
        if sharp[(i+1) % m]: p3 = p2
        for k in range(n):
            t = k/n; out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a, b, c, d in zip(p0, p1, p2, p3)))
    if not closed: out.append(P[-1])
    return out
class Art:
    def __init__(s): s.im = Image.new('L', (PW*SS, PH*SS), 0); s.d = ImageDraw.Draw(s.im)
    def fill(s, pts, v=255): s.d.polygon([(x*SS, y*SS) for x, y in pts], fill=v); return s
    def line(s, pts, w, v=255, w2=None):
        n = len(pts)
        for i, (x, y) in enumerate(pts):
            t = i/max(1, n-1); r = (w if w2 is None else w+(w2-w)*t)/2*SS; r = max(r, 1); s.d.ellipse([x*SS-r, y*SS-r, x*SS+r, y*SS+r], fill=v)
            if i: a = pts[i-1]; s.d.line([(a[0]*SS, a[1]*SS), (x*SS, y*SS)], fill=v, width=max(1, round(2*r)))
        return s
    def oval(s, x, y, rx, ry, v=255): s.d.ellipse([(x-rx)*SS, (y-ry)*SS, (x+rx)*SS, (y+ry)*SS], fill=v); return s
def sella():
    """a woman with her face turned up into the rain; her hair is the tide"""
    a, b = Art(), Art()
    face = curve([(196, 768, 0), (206, 640), (214, 560), (196, 470), (176, 380), (182, 290), (226, 214), (292, 176), (338, 178), (366, 196), (384, 226), (394, 258), (418, 286), (438, 304, 0), (430, 322), (410, 330), (414, 344), (428, 354), (420, 368), (408, 372), (418, 384), (414, 400), (394, 408), (392, 428), (376, 452), (340, 460), (306, 470), (292, 510), (292, 570), (318, 630), (392, 676), (470, 706), (512, 716, 0), (512, 768, 0)]); a.fill(face)
    # closed eye, lashes, brow, lips, the line of the jaw, an ear ring
    b.line(curve([(338, 296), (354, 306), (372, 306), (388, 296)], False), 3, w2=5); [b.line([(x, y), (x+dx, y+dy)], 3, w2=1.4) for x, y, dx, dy in ((358, 307, 3, 13), (368, 307, 7, 13), (378, 303, 11, 11), (387, 297, 13, 8))]
    b.line(curve([(328, 252), (350, 240), (378, 246)], False), 6, w2=2.4); b.line(curve([(424, 362), (404, 360), (386, 366)], False), 3, w2=1.6); b.line(curve([(300, 470), (282, 440), (262, 392)], False), 2.4, w2=1.2); b.oval(252, 418, 9, 13); b.oval(252, 418, 4, 7, 0)
    for i in range(19):   # hair: strands that leave the brow and the temple, sweep back over the skull and run out to the left as waves of the tide
        t = i/18; p = [(360-112*t, 190+142*t**1.3), (318-92*t, 160+128*t), (246-60*t, 176+176*t), (178-34*t, 236+232*t)]; x = p[-1][0]-34
        while x > -40: g = (170-x)/210; p.append((x, 268+300*t+90*g+(16+22*g)*math.sin(x*.036+t*2.6)+110*t*g)); x -= 22
        b.line(curve(p, False), 6.5-1.5*t, w2=3.4)
    return a, b
def moth():
    """a night moth over a cup that a thin moon is pouring into. Its wings lie wide and round, so that it is a moth from any distance and never a pair of ears"""
    a, b = Art(), Art(); m = lambda pts: [(512-p[0], *p[1:]) for p in pts]
    fore = [(262, 196, 0), (316, 158), (390, 134), (456, 142), (496, 180), (502, 230), (472, 276), (410, 300), (336, 298), (262, 262, 0)]; hind = [(262, 250, 0), (330, 286), (400, 296), (444, 324), (450, 368), (418, 408), (364, 420), (314, 396), (280, 350), (262, 310, 0)]
    for w in (fore, hind): a.fill(curve(w)); a.fill(curve(m(w)))
    a.oval(256, 166, 21, 18); a.oval(256, 214, 33, 40); a.fill(curve([(228, 226), (256, 214), (284, 226), (287, 290), (276, 352), (256, 398), (236, 352), (225, 290)]))
    for s in (-1, 1):
        q = lambda l: [(256+s*(x-256), y) for x, y in l]; feel = curve(q([(264, 154), (288, 126), (324, 108), (360, 106)]), False); a.line(feel, 7, w2=3)          # feathered feelers, held out to the sides
        for i in range(6, len(feel), 5): x, y = feel[i]; r = 15*(1-.55*i/len(feel)); a.line([(x, y), (x-s*2, y-r)], 4, w2=2); a.line([(x, y), (x+s*7, y+r*.8)], 4, w2=2)
        b.line(curve(q([(306, 176), (318, 216), (306, 286)]), False), 6, w2=3); b.line(curve(q([(456, 158), (464, 200), (444, 244), (404, 284)]), False), 7, w2=4); b.line(curve(q([(476, 172), (484, 208), (466, 252), (430, 282)]), False), 3, w2=2); b.line(curve(q([(426, 326), (428, 364), (398, 394), (352, 400)]), False), 6, w2=3); b.line(curve(q([(266, 256), (330, 290), (410, 298)]), False), 5, w2=3)
        x, y = q([(386, 210)])[0]; b.oval(x, y, 31, 31); b.oval(x, y, 21, 21, 0); b.oval(x, y, 11, 11); x, y = q([(364, 344)])[0]; b.oval(x, y, 21, 21); b.oval(x, y, 14, 14, 0); b.oval(x, y, 6, 6)
    for i, y in enumerate((262, 286, 310, 334, 356)): w = 27-3*i; b.line(curve([(256-w, y-5), (256, y+3), (256+w, y-5)], False), 5)
    # moon, thread of milk, cup
    n = PW*SS; moon = Image.new('L', (PW*SS, PH*SS), 0); d = ImageDraw.Draw(moon); d.ellipse([(256-86)*SS, 440*SS, (256+86)*SS, 612*SS], fill=255); d.ellipse([(256-66)*SS, 412*SS, (256+106)*SS, 580*SS], fill=0); a.im = Image.fromarray(np.maximum(np.asarray(a.im), np.asarray(moon))); a.d = ImageDraw.Draw(a.im)
    a.line(curve([(222, 604), (240, 634), (250, 670), (252, 700)], False), 8, w2=5); a.fill([(150, 690), (362, 690), (344, 734), (306, 758), (206, 758), (168, 734)]); b.line([(160, 704), (352, 704)], 3); b.line(curve([(200, 744), (256, 750), (312, 744)], False), 3); return a, b
def heron():
    """a heron in the middle of a slow step"""
    a, b = Art(), Art()
    a.fill(curve([(60, 470), (110, 424), (176, 384), (248, 352), (300, 340), (330, 316), (340, 272), (318, 228), (298, 186), (300, 138), (328, 100), (368, 88), (404, 100), (418, 112), (498, 136, 0), (418, 130), (384, 134), (352, 142), (342, 170), (356, 210), (380, 262), (384, 320), (364, 380), (320, 424), (250, 450), (180, 456), (120, 470), (74, 494)]))
    a.line(curve([(376, 92), (322, 70), (258, 66), (214, 80)], False), 9, w2=1.5); a.line([(262, 440), (276, 520), (258, 590), (262, 742)], 11, w2=8); a.line([(262, 742), (330, 752)], 7, w2=3); a.line([(262, 742), (216, 750)], 6, w2=3); a.line([(300, 428), (352, 500), (416, 520), (392, 620), (420, 640)], 11, w2=5); a.line([(392, 620), (376, 650)], 5, w2=3); a.line([(392, 620), (400, 660)], 5, w2=3)
    for i in range(8): t = i/7; b.line(curve([(330-24*t, 350+10*t), (240-10*t, 380+12*t), (150-6*t, 410+16*t), (78+14*t, 474+6*t)], False), 5, w2=2)
    b.oval(372, 108, 7, 7); b.line(curve([(350, 180), (362, 230), (372, 290), (362, 350)], False), 4, w2=2); b.line([(420, 121), (486, 135)], 2.4); return a, b
def eel():
    """an eel winding up out of a bowl"""
    a, b = Art(), Art(); n = 90; mid = []
    for i in range(n+1): t = i/n; mid.append((256+math.sin(t*9.2+.4)*(150-70*t), 690-560*t))
    w = lambda t: 66*min(1, .25+t*2.2)*(1-.32*max(0, t-.86)/.14); a.line(mid, 10); [a.oval(x, y, w(i/n)/2, w(i/n)/2) for i, (x, y) in enumerate(mid)]; hx, hy = mid[-1]
    a.fill(curve([(hx-24, hy+20), (hx-20, hy-24), (hx+10, hy-54), (hx+58, hy-62), (hx+74, hy-50), (hx+48, hy-38), (hx+70, hy-26), (hx+44, hy-12), (hx+26, hy+20)])); a.fill([(96, 694), (416, 694), (384, 744), (330, 764), (182, 764), (128, 744)])
    b.line([(p[0]+math.cos(i*.1)*0+w(i/n)*.30, p[1]) for i, p in enumerate(mid)], 3, w2=3); [b.line([(x-w(i/n)*.36, y+5), (x-w(i/n)*.05, y-5)], 3) for i, (x, y) in enumerate(mid) if i % 4 == 0]; b.oval(hx+14, hy-34, 7, 7); b.line([(116, 712), (396, 712)], 3); return a, b
pics = {}
for i, f in enumerate((sella, moth, heron, eel)):
    for j, l in enumerate(f()): x, y = (i % 2*2+j)*PW, TOP+i//2*PH; sheet[y:y+PH, x:x+PW] = field(l.im, 20)
    pics[f.__name__] = i
os.makedirs(OUT, exist_ok=True); Image.fromarray(sheet).convert('RGB').save(f'{OUT}/art.webp', quality=88, method=6)
json.dump({'size': [W, H], 'cell': CELL, 'cols': COLS, 'top': TOP, 'pic': [PW, PH], 'pics': pics, 'glyphs': glyphs, 'bytes': os.path.getsize(f'{OUT}/art.webp')}, open(f'{OUT}/art.json', 'w'), separators=(',', ':')); print('art', os.path.getsize(f'{OUT}/art.webp'), 'bytes')
if len(sys.argv) > 1: Image.fromarray(((sheet > 127)*150+(sheet > 140)*60).astype(np.uint8)).resize((W//2, H//2)).save(sys.argv[1])
