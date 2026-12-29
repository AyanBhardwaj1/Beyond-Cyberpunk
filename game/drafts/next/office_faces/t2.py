import sys; S='$WORK/ofaces'; sys.path[:0]=[S, S+'/build']
import numpy as np, look, head as H, time, hair, skin
from cast import PEOPLE
from PIL import Image
R=[]
import os; W_, H_ = map(int, os.environ.get("SZ", "380x470").split("x")); n = int(os.environ.get("COLS", 1))
for name in sys.argv[2:]:
    c = PEOPLE[name]; t=time.time(); F = H.Face(**c['face']); k = dict(c['paint'], hair=c['hair'][:3], browc=c.get('browc', c['hair'])[:3], scalp=hair.scalp(c, **c.get('hairline', {}), soft=(-6, 9))); c['paint_']=k
    I = skin.inks(F, k); print('inks', time.time()-t); old = skin.paint; skin.paint = lambda F, P, k, _=I, old=old: old(F, P, k, _)
    R.append(np.concatenate([look.shot(F, c, y, 0, W_, H_) for y in (0, .6)], 1)); skin.paint = old; print(name, time.time()-t)
Image.fromarray(np.concatenate([np.concatenate(R[i:i+n], 1) for i in range(0, len(R), n)])).save(S+'/'+sys.argv[1])
