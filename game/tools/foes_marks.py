"""Stencils of Meridian Lift, drawn stroke by stroke: the company's mark, unit names and notices. One 512 px sheet, only its brightness is used."""
import numpy as np, math, os
from PIL import Image, ImageDraw, ImageFilter
S, K = 512, 3
# cells in 0..1 of the sheet: u0, v0, u1, v1 with v downwards
box = lambda x, y, w, h: (x/S, y/S, (x+w)/S, (y+h)/S)
CELL = dict(mark=box(0, 0, 160, 160), name=box(168, 4, 340, 42), w17=box(168, 52, 90, 120), two=box(264, 56, 240, 60), hold=box(264, 122, 240, 48), m4=box(4, 172, 150, 120), clear=box(168, 180, 336, 44), n9=box(168, 232, 90, 120), big=box(264, 232, 240, 240), nomen=box(4, 300, 250, 50), arrow=box(4, 360, 120, 120), load=box(130, 360, 126, 60))
# letters on a 4 x 6 grid, as strokes; arcs are drawn by rounding the corners
G = {'M': ['06 00 23 40 46'], 'E': ['40 00 06 46', '03 33'], 'R': ['06 00 30 41 42 33 03', '23 46'], 'I': ['20 26'], 'D': ['00 06 26 45 41 20 00'], 'A': ['06 20 46', '14 34'], 'N': ['06 00 46 40'], 'L': ['00 06 46'], 'F': ['06 00 40', '03 33'], 'T': ['00 40', '20 26'], 'W': ['00 16 22 36 40'], 'H': ['00 06', '40 46', '03 43'], 'O': ['10 01 05 16 36 45 41 30 10'],
     'P': ['06 00 30 41 42 33 03'], 'S': ['41 30 10 01 02 13 33 44 45 36 16 05'], 'K': ['00 06', '40 04', '13 46'], 'C': ['41 30 10 01 05 16 36 45'], 'X': ['00 46', '40 06'], 'G': ['41 30 10 01 05 16 36 45 43 23'], 'U': ['00 05 16 36 45 40'], 'Y': ['00 23 40', '23 26'], 'V': ['00 26 40'], 'B': ['03 33 42 41 30 00 06 36 45 44 33'], '-': ['13 33'], ' ': [],
     '1': ['11 20 26', '16 36'], '2': ['01 10 30 41 42 06 46'], '3': ['00 40 22 33 44 45 36 16 05'], '4': ['36 30 04 44'], '7': ['00 40 16'], '0': ['10 01 05 16 36 45 41 30 10'], '9': ['43 33 13 02 01 10 30 41 44 36 16'], '6': ['30 10 01 05 16 36 45 44 33 13 04'], '8': ['13 02 01 10 30 41 42 33 13 04 05 16 36 45 44 33']}
def text(d, s, x, y, w, h, t):
    n = len(s); adv = w/(n*5-1); sy = h/6
    for i, c in enumerate(s):
        for st in G[c]:
            p = [((x+(i*5+int(a[0]))*adv)*K, (y+int(a[1])*sy)*K) for a in st.split()]; d.line(p, fill=255, width=round(t*K), joint='curve')
            for q in p: d.ellipse([q[0]-t*K/2, q[1]-t*K/2, q[0]+t*K/2, q[1]+t*K/2], fill=255)
def mark(d, x, y, s):
    """a globe's lines, open below, and one short bar lifted clear of them"""
    c, b = x+s/2, y+s*.90; w = lambda v: round(v*s*K)
    for rx, ry, t in ((.42, .62, .062), (.24, .62, .052)):
        p = [((c+math.cos(a)*rx*s)*K, (b-math.sin(a)*ry*s)*K) for a in np.linspace(0, math.pi, 60)]; d.line(p, fill=255, width=w(t), joint='curve')
        for q in (p[0], p[-1]): r = t*s*K/2; d.ellipse([q[0]-r, q[1]-r, q[0]+r, q[1]+r], fill=255)
    d.line([(c*K, b*K), (c*K, (b-.44*s)*K)], fill=255, width=w(.062)); r = .031*s*K; d.ellipse([c*K-r, b*K-r, c*K+r, b*K+r], fill=255); d.rounded_rectangle([(c-.17*s)*K, (y+.07*s)*K, (c+.17*s)*K, (y+.15*s)*K], radius=w(.04), fill=255)
def sheet(path):
    im = Image.new('L', (S*K, S*K), 0); d = ImageDraw.Draw(im); mark(d, 6, 4, 148)
    text(d, 'MERIDIAN LIFT', 178, 14, 320, 22, 6.5); text(d, 'W', 180, 62, 26, 34, 8); text(d, '17', 180, 108, 60, 54, 11); d.line([(222*K, 80*K), (246*K, 80*K)], fill=255, width=8*K); text(d, 'MAX 2 PEOPLE'.replace('PEOPLE', 'IN AIR') if False else 'CARRIES TWO', 272, 72, 224, 26, 6.5); text(d, 'HOLD ON HERE', 272, 134, 224, 24, 6)
    text(d, 'M4', 18, 186, 112, 88, 18); text(d, 'KEEP CLEAR OF LEGS', 176, 190, 320, 20, 5.5); text(d, 'N', 180, 242, 26, 34, 8); text(d, '09', 180, 288, 60, 54, 11); d.line([(222*K, 260*K), (246*K, 260*K)], fill=255, width=8*K); mark(d, 272, 236, 224); text(d, 'FIRST ONE UP LAST DOWN'[:12], 12, 312, 230, 24, 6)
    c = 64; d.line([(c*K, 470*K), (c*K, 385*K)], fill=255, width=15*K); d.line([((c-34)*K, 414*K), (c*K, 380*K), ((c+34)*K, 414*K)], fill=255, width=15*K, joint='curve'); text(d, '900', 140, 372, 100, 36, 9)
    im = im.resize((S, S), Image.LANCZOS); im.convert('RGB').save(path, quality=88, method=6); return im
