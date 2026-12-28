"""Black outline test for suits: python outline.py out.png suit_a suit_b ...   front, side and back filled black. Reads CAST_OUT."""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
D = os.environ['CAST_OUT']; C = json.load(open(D+'/cast.json'))['people']; ids = sys.argv[2:]; H, W = 620, 330; im = Image.new('L', (W*3*len(ids), H+20), 255); d = ImageDraw.Draw(im)
for i, s in enumerate(ids):
    b = open(f"{D}/{C[s]['file']}", 'rb').read(); nv, ni, st, _ = np.frombuffer(b, '<u4', 4); v = np.frombuffer(b, np.uint8, nv*st, 16).reshape(nv, st)[:, :12].copy().view('<f4'); t = np.frombuffer(b, '<u4', ni, 16+nv*st).reshape(-1, 3)
    for k, a in enumerate((0, np.pi/2, np.pi)):
        x = v[:, 0]*np.cos(a)+v[:, 2]*np.sin(a); q = np.stack([W*(3*i+k+.5)+x*300, H-v[:, 1]*300], 1)
        for r in q[t]: d.polygon([tuple(p) for p in r], fill=0)
    d.text((W*3*i+8, 4), s, fill=90)
im.save(sys.argv[1])
