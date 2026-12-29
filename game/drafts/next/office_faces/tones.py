"""tones.py : the painted skin of every person, old (office 12) and new, linear RGB. Mean over the points of the face (material 0, front of the head), each weighted alike"""
import os, sys, numpy as np, json
os.environ['OUT'] = sys.argv[1]; import binview as B
for i in B.M:
    if i == 'you' or not os.path.exists(f'{B.D}/{i}.bin'): continue
    m, a, I, P, im = B.load(i); H = (P-np.array(m['org']))/m['s']; uv = a['uv']/65535.; n = im[0].shape[0]-1; k = (a['m'] == 0) & (H[:, 2] > 45) & (H[:, 1] > -75) & (H[:, 1] < 60); g = k & ~((abs(H[:, 1]) < 24) & (abs(H[:, 0]) > 10) & (abs(H[:, 0]) < 58)) & ~((H[:, 1] < -50) & (abs(H[:, 0]) < 32))      # without eyes, brows, lips
    tx = np.clip((uv[g]*[1, -1]+[0, 1])*n, 0, n).astype(int); c = (im[0][tx[:, 1], tx[:, 0]]**2.2*.87).mean(0); hand = np.array(m['palette'][10][:3]); print(f"{i:8} face {c.round(3)} lum {c@[.2126,.7152,.0722]:.3f}  hands {hand.round(3)}  skin entry {np.round(m['palette'][0][:3],3)}")
