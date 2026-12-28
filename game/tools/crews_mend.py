"""Closes two holes in finished people: python crews_mend.py <folder with crews.json> <out folder> [id ...]. Run after crews_lean.py and crews_ship.py, on what is in the game.
neck: under a scarf or a high collar the skin was cut away too far, so that one looks through between head and shoulders from the side. A short neck of skin goes from inside the collar to inside the jaw and bends with both.
hem: threads of a trouser leg that hang off sideways or reach over to the other foot are brought back to the leg."""
import sys, os, json, struct, shutil
import numpy as np
from figure import VTX, read_bin
CHEST, NECK, HEAD = 3, 4, 5
RINGS = [(-.345, -.036, .066, .062, ((CHEST, 150), (NECK, 105)), 60), (-.250, -.026, .060, .060, ((NECK, 255),), 95), (-.180, -.018, .062, .058, ((HEAD, 165), (NECK, 90)), 80)]      # below the crown, middle z, half wide, half deep, bones, light
def neck(V, T, skin, seg, rings):
    top = V['p'][:, 1].max(); A = np.zeros(seg*len(rings), VTX); I = []
    for r, (y, z, w, d, bones, shade) in enumerate(rings):
        t = np.arange(seg)*2*np.pi/seg; k = slice(r*seg, r*seg+seg); A['p'][k] = np.stack([np.sin(t)*w, np.full(seg, top+y), z+np.cos(t)*d], 1); n = np.stack([np.sin(t)/w, np.zeros(seg), np.cos(t)/d], 1); A['n'][k] = np.round(n/np.linalg.norm(n, axis=1)[:, None]*127); A['o'][k] = shade; A['m'][k, 0] = skin
        for j, (b, q) in enumerate(bones): A['b'][k, j] = b; A['w'][k, j] = q
    for r in range(len(rings)-1):
        for i in range(seg): a, b = r*seg+i, r*seg+(i+1) % seg; I += [(a, b, b+seg), (a, b+seg, a+seg)]
    return np.concatenate([V, A]), np.concatenate([T, np.array(I, '<u4')+len(V)])
# the leg a hand above the hem says where its middle is and how wide it may be; whatever hangs out further is brought back to that
def tuck(V, paint):
    s = np.isin(V['m'][:, 0], paint); P = V['p'].copy(); n = 0
    for side in (1, -1):
        leg = s & (P[:, 0]*side > 0); up = leg & (P[:, 1] > .15) & (P[:, 1] < .36); lo = leg & (P[:, 1] <= .15); lo0, hi0 = np.quantile(P[up][:, [0, 2]], .03, axis=0), np.quantile(P[up][:, [0, 2]], .97, axis=0); mid, half = (lo0+hi0)/2, (hi0-lo0)/2
        q = (P[lo][:, [0, 2]]-mid)/half; d = np.hypot(q[:, 0], q[:, 1]); k = np.where(d > 1.06, 1.06/np.maximum(d, 1e-6), 1); w = mid+q*k[:, None]*half; r = P[lo]; r[:, 0], r[:, 2] = w[:, 0], w[:, 1]; P[lo] = r; n += int((k < 1).sum())
    V['p'] = P; return n
def through(V, T):      # the gap one sees from the side between head and collar, in picture dots of 2 mm
    from PIL import Image, ImageDraw
    p = V['p']; top = p[:, 1].max(); im = Image.new('1', (160, 200)); d = ImageDraw.Draw(im); q = np.stack([80+p[:, 2]*500, (top-p[:, 1])*500], 1); [d.polygon([tuple(c) for c in r], fill=1) for r in q[T] if r[:, 1].min() < 200]; a = np.array(im)[90:175]; return int(sum((~a[:, x]).sum() for x in range(50, 90)))
if __name__ == '__main__':
    src, dst, ids = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(dst, exist_ok=True); J = json.load(open(src+'/crews.json'))
    for id, e in J['people'].items():
        skin = next(i for i, p in enumerate(e['palette']) if p['name'] == 'skin'); legs = [i for i, p in enumerate(e['palette']) if any(w in p['name'] for w in ('trouser', 'jeans', 'pants', 'legs'))]; said = []
        for f, far in ((e['file'], False), (e['far']['file'], True)):
            V, T = read_bin(f'{src}/{f}'); V, T = V.copy(), T.astype('<u4').reshape(-1, 3); gap = through(V, T)
            if (not ids or id in ids) and gap > 6: V, T = neck(V, T, skin, 8 if far else 14, RINGS[::2] if far else RINGS)
            n = 0
            if id == 'crew_answer': q = V['p'][T]; T = T[~((q[:, :, 1].min(1) < .2) & (q[:, :, 0].min(1) < 0) & (q[:, :, 0].max(1) > 0))]; n = tuck(V, legs)
            out = f'{dst}/{f}'; open(out+'.tmp', 'wb').write(struct.pack('<4I', len(V), T.size, 28, 0)+V.tobytes()+T.tobytes()); os.replace(out+'.tmp', out); size = os.path.getsize(out); said.append(f'{"far" if far else "near"} {len(T)} triangles, gap {gap} -> {through(V, T)}, hem {n}')
            if far: e['far']['bytes'] = size
            else: e.update(bytes=size, triangles=len(T), vertices=len(V))
        print(f'{id:16s}', '; '.join(said), [e['palette'][i]['name'] for i in legs])
    json.dump(J, open(dst+'/crews.json.tmp', 'w')); os.replace(dst+'/crews.json.tmp', dst+'/crews.json')
