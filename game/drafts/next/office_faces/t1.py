import sys; sys.path.insert(0, '$WORK/ofaces/build'); sys.path.insert(0, '$WORK/ofaces')
import numpy as np, look, head as H, time
from PIL import Image
c = dict(eye=(.05, .03, .015)); R = []
for f in (0., 1.):
    t = time.time(); F = H.Face(fem=f, eyeh=1+.06*f); R.append(np.concatenate([look.shot(F, c, y, 0, 300, 380, clay=True) for y in (0, .6, 1.5)], 1)); print(time.time()-t)
Image.fromarray(np.concatenate(R)).save('$WORK/ofaces/c0.png')
