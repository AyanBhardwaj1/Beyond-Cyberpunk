"""Does Reid's own mouth and jaw show under an open cowl, without a gap?   PY jaw.py <picture.png> <file.bin with its .json> [more parts, body first]     or     jaw.py <picture.png> <cast.json> <suit id>
Every triangle near the head is drawn from 45 directions. What is asked at each point: is the nearest surface seen from its back? Then one looks through a gap into the shell. And how far the skin lies from the face of the bare head (hero_form.SKINF)."""
import json, os, struct, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__))); LO, HI = (1.575, 1.80)
def raw(f, r=None):
    b = open(f, 'rb').read(); nv, ni, st = struct.unpack('<3I', b[:12]); v = np.frombuffer(b, np.uint8, nv*28, 16).reshape(nv, 28); ix = np.frombuffer(b, np.uint32, ni, 16+nv*28)
    if r: v = v[r[0]:r[0]+r[1]]; ix = ix[r[2]:r[2]+r[3]]
    return v[:, :12].copy().view('<f4').reshape(-1, 3).astype(float), v[:, 16], ix.reshape(-1, 3).astype(int)
out, a = sys.argv[1], sys.argv[2:]; P, M, T, n = [], [], [], 0
if a[0].endswith('cast.json'):
    d = json.load(open(a[0]))['suits']['suit_'+a[1]]; p, m, t = raw(os.path.dirname(a[0])+'/'+d['mesh'], d['near']); P, M, T = [p], [np.array([d['palette'][i]['name'] for i in m[t[:, 2]]])], [t]
else:
    for f in a:
        p, m, t = raw(f); pal = json.load(open(f[:-4]+'.json'))['palette']; P.append(p); M.append(np.array([pal[i]['name'] for i in m[t[:, 2]]])); T.append(t+n); n += len(p)
P, M, T = np.concatenate(P), np.concatenate(M), np.concatenate(T); q = P[T]; k = (q[:, :, 1].max(1) > LO-.05) & (q[:, :, 1].min(1) < HI+.1); T, M, q = T[k], M[k], q[k]
import colorsys; names = sorted(set(M)); COL = {'skin': (225, 165, 130), 'lips': (190, 95, 85), 'eye light': (240, 240, 200)}; num = {m: i for i, m in enumerate(names)}
def view(az, el, N=220, W=.30):
    c, s, e, g = np.cos(az), np.sin(az), np.cos(el), np.sin(el); D = np.array([s*e, g, c*e]); R = np.array([c, 0, -s]); U = np.cross(D, R); C = np.array([0, 1.69, .01]); x = ((q-C)@R/W+.5)*N; y = (.5-(q-C)@U/W)*N; z = (q-C)@D
    Z = np.full((N, N), -9.); I = np.full((N, N), -1)
    for t in range(len(q)):
        X, Y = x[t], y[t]; x0, x1, y0, y1 = max(0, int(X.min())), min(N-1, int(X.max())+1), max(0, int(Y.min())), min(N-1, int(Y.max())+1)
        if x0 > x1 or y0 > y1: continue
        A = (X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(A) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1+1)+.5, np.arange(y0, y1+1)+.5); b = ((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/A; c_ = ((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/A; w = (b >= 0) & (c_ >= 0) & (b+c_ <= 1); h = z[t, 0]*(1-b-c_)+z[t, 1]*b+z[t, 2]*c_; r = Z[y0:y1+1, x0:x1+1]; j = I[y0:y1+1, x0:x1+1]; w &= h > r; r[w] = h[w]; j[w] = t
    nrm = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]); L = np.linalg.norm(nrm, axis=1); nrm /= np.maximum(L, 1e-12)[:, None]; f = nrm@D; H = C[1]+(.5-(np.arange(N)+.5)/N)*W*1; seen = I >= 0; back = seen & (f[I] < -.02); y3 = np.where(seen, 0., 0); P3y = (Z*D[1]+((.5-(np.arange(N)[:, None]+.5)/N)*W)*U[1]+((np.arange(N)[None]+.5)/N-.5)*W*R[1])+C[1]
    band = (P3y > LO) & (P3y < HI); img = np.zeros((N, N, 3), np.uint8)+18; col = np.array([COL.get(m, (95+hash(m)%3*20,)*3) for m in names], float); lit = np.clip(.25+.75*np.abs(nrm@np.array([.35*c+.3*s, .5, .8*c-.3*s])), 0, 1); img[seen] = (col[[num[m] for m in M[I[seen]]]]*lit[I[seen]][:, None]).astype(np.uint8); img[back & band] = (255, 0, 255); return img, int((back & band).sum()), int((seen & band).sum()), M[I[back & band]]
az = np.radians([-80, -60, -40, -20, 0, 20, 40, 60, 80]); el = np.radians([-40, -20, 0, 20, 40]); rows, tot, worst = [], 0, []
for e in el:
    r = []
    for z in az: im, b, s_, w = view(z, e); r.append(im); tot += b; worst.append((b, round(float(np.degrees(z))), round(float(np.degrees(e))), dict(zip(*[x.tolist() for x in np.unique(w, return_counts=True)]))))
    rows.append(np.concatenate(r, 1))
from PIL import Image; Image.fromarray(np.concatenate(rows, 0)).save(out); worst.sort(key=lambda w: -w[0]); print(f'triangles near the head {len(q)}, kinds {names}'); print('points where one sees the back of a surface, all 45 views:', tot, 'worst (points, turned, from below/above, whose back):', worst[:4])
sk = np.unique(T[(M == 'skin') | (M == 'lips')]) if 'skin' in num else []
if len(sk):
    import hero_form as hf, flesh; f = hf.SKINF((P[sk]-flesh.HO)/flesh.HEAD_SIZE)*flesh.HEAD_SIZE*1000; print(f'skin and lips: {len(sk)} points, off the face of the bare head {np.median(np.abs(f)):.2f} mm in the middle, {np.abs(f).max():.2f} at most')
    t = T[(M == 'skin') | (M == 'lips')]; key = np.round(P*2e4).astype(int); _, g = np.unique(key, axis=0, return_inverse=True); g = g.ravel(); e = np.sort(np.concatenate([g[t[:, [0, 1]]], g[t[:, [1, 2]]], g[t[:, [2, 0]]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); print('open edges of the skin:', int((c == 1).sum()), 'inner cracks would show here as edges away from the cowl')
