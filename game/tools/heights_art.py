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
    for i in range(17):   # hair: strands that start at the brow, sweep over the skull and break into waves
        t = i/16; x0, y0 = 352-150*t, 178-2*t+70*t*t; am = 16+30*t; p = [(x0, y0), (x0-70-40*t, y0-34+70*t), (150-60*t, 230+110*t), (96-60*t, 330+105*t), (110-74*t+am, 430+80*t), (56-50*t, 530+60*t), (88-70*t+am, 630+40*t), (30-50*t, 760+20*t)]; b.line(curve(p, False), 7.5-2*t, w2=2.2)
    return a, b
def moth():
    """a night moth over a cup that a thin moon is pouring into"""
    a, b = Art(), Art(); m = lambda pts: [(512-x, y) if len(q) < 3 else (512-x, y, 0) for q in pts for x, y in [q[:2]]]
    fore = [(262, 236, 0), (300, 168), (372, 96), (470, 58), (500, 72), (486, 136), (440, 214), (372, 262), (300, 276), (262, 262, 0)]; hind = [(262, 262, 0), (320, 282), (392, 290), (428, 330), (410, 392), (376, 420), (366, 470), (344, 420), (300, 372), (264, 306, 0)]
    for w in (fore, hind): a.fill(curve(w)); a.fill(curve(m(w)))
    a.fill(curve([(256, 176), (276, 200), (280, 250), (270, 330), (256, 386), (242, 330), (232, 250), (236, 200)])); [a.line(curve([(256+s*8, 186), (256+s*34, 140), (256+s*74, 116), (256+s*92, 126)], False), 7, w2=2) for s in (-1, 1)]
    for s in (-1, 1):
        q = lambda l: [(256+s*(x-256), y) for x, y in l]
        for e in ((470, 74), (452, 158), (400, 232)): b.line(curve(q([(268, 240), (340, 190+(e[1]-74)*.25), e]), False), 5, w2=2)
        for e in ((412, 318), (392, 396), (350, 420)): b.line(curve(q([(268, 268), (330, 300+(e[1]-318)*.2), e]), False), 4, w2=2)
        x, y = q([(396, 150)])[0]; b.oval(x, y, 25, 25); b.oval(x, y, 17, 17, 0); b.oval(x, y, 9, 9); x, y = q([(364, 340)])[0]; b.oval(x, y, 18, 18); b.oval(x, y, 12, 12, 0); b.oval(x, y, 5, 5)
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
def hand():
    """a hand that holds a lit filament between two fingers: the lamp repairers"""
    a, b = Art(), Art()
    a.fill(curve([(150, 768, 0), (158, 660), (140, 560), (150, 480), (196, 430), (226, 372), (244, 300), (262, 268), (286, 272), (292, 300), (284, 350), (280, 396), (302, 380), (330, 330), (352, 300), (376, 302), (382, 326), (368, 372), (346, 424), (376, 420), (404, 430), (406, 456), (380, 476), (392, 496), (386, 524), (362, 536), (366, 560), (350, 586), (324, 594), (318, 650), (330, 700), (336, 768, 0)]))
    b.line(curve([(284, 396), (276, 430), (250, 462)], False), 5, w2=2); b.line(curve([(346, 424), (322, 452), (300, 470)], False), 5, w2=2); b.line(curve([(380, 476), (346, 484), (318, 500)], False), 4, w2=2); b.line(curve([(362, 536), (336, 536), (312, 546)], False), 4, w2=2)
    b.line([(300, 262), (300, 196)], 5); b.line(curve([(300, 200), (262, 160), (262, 104), (300, 70), (338, 104), (338, 160), (300, 200)], False), 6); b.line(curve([(284, 190), (282, 140), (294, 116), (300, 146), (306, 116), (318, 140), (316, 190)], False), 5)
    for i in range(9): t = math.radians(180+22.5*i); b.line([(300+math.cos(t)*72, 124+math.sin(t)*72), (300+math.cos(t)*104, 124+math.sin(t)*104)], 6, w2=3)
    return a, b
pics = {}
for i, f in enumerate((sella, moth, heron, hand)):
    for j, l in enumerate(f()): x, y = (i % 2*2+j)*PW, TOP+i//2*PH; sheet[y:y+PH, x:x+PW] = field(l.im, 20)
    pics[f.__name__] = i
os.makedirs(OUT, exist_ok=True); Image.fromarray(sheet).convert('RGB').save(f'{OUT}/art.webp', quality=88, method=6)
json.dump({'size': [W, H], 'cell': CELL, 'cols': COLS, 'top': TOP, 'pic': [PW, PH], 'pics': pics, 'glyphs': glyphs, 'bytes': os.path.getsize(f'{OUT}/art.webp')}, open(f'{OUT}/art.json', 'w'), separators=(',', ':')); print('art', os.path.getsize(f'{OUT}/art.webp'), 'bytes')
if len(sys.argv) > 1: Image.fromarray(((sheet > 127)*150+(sheet > 140)*60).astype(np.uint8)).resize((W//2, H//2)).save(sys.argv[1])
