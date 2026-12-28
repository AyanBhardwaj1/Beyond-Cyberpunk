"""near against middle version of a suit, drawn with its own colours and normals at the height in pixels where the change happens: PY midview.py <out.png> <cast.json> <id> [pixels]. Third column: the difference, four times as strong"""
import json, os, struct, sys, numpy as np
from PIL import Image
out, cast, id = sys.argv[1:4]; PX = int(sys.argv[4]) if len(sys.argv) > 4 else 330; d = json.load(open(cast))['suits']['suit_'+id]; b = open(os.path.dirname(cast)+'/'+d['mesh'], 'rb').read(); nv, ni, st = struct.unpack('<3I', b[:12]); v = np.frombuffer(b, np.uint8, nv*28, 16).reshape(nv, 28)[:d['near'][1]]; ix = np.frombuffer(b, np.uint32, ni, 16+nv*28)
P = v[:, :12].copy().view('<f4').reshape(-1, 3).astype(float); N = v[:, 12:15].copy().view(np.int8).astype(float)/127; m = v[:, 16]&15; C = np.array([np.minimum(1, np.array(p['color'])*2.2+np.array(p.get('emit') or [0, 0, 0])*.3) for p in d['palette']]); near, mid = ix[:d['near'][3]].reshape(-1, 3).astype(int), ix[d['mid'][0]:sum(d['mid'])].reshape(-1, 3).astype(int); s = PX/1.9; W, H = int(PX*.75), PX+16
def draw(T, az):
    c, q = np.cos(az), np.sin(az); D, R = np.array([q, 0, c]), np.array([c, 0, -q]); x = P@R*s+W/2; y = H-8-P[:, 1]*s; z = P@D; Z = np.full((H, W), -9.); I = np.zeros((H, W, 3)); L1, L2 = np.array([-.46, .68, .57]), np.array([.7, .3, -.6]); L1, L2 = L1@np.array([[c, 0, -q], [0, 1, 0], [q, 0, c]]), L2/np.linalg.norm(L2)
    for t in T:
        X, Y = x[t], y[t]; x0, x1, y0, y1 = max(0, int(X.min()-.5)), min(W-1, int(X.max()+.5)), max(0, int(Y.min()-.5)), min(H-1, int(Y.max()+.5)); A = (X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if x0 > x1 or y0 > y1 or abs(A) < 1e-9: continue
        gx, gy = np.arange(x0, x1+1)+.5, (np.arange(y0, y1+1)+.5)[:, None]; b_ = ((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/A; c_ = ((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/A; w = (b_ >= 0) & (c_ >= 0) & (b_+c_ <= 1)
        if not w.any(): continue
        a_ = 1-b_-c_; h = z[t[0]]*a_+z[t[1]]*b_+z[t[2]]*c_; r = Z[y0:y1+1, x0:x1+1]; w &= h > r
        if not w.any(): continue
        r[w] = h[w]; n = a_[w][:, None]*N[t[0]]+b_[w][:, None]*N[t[1]]+c_[w][:, None]*N[t[2]]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-6)[:, None]; I[y0:y1+1, x0:x1+1][w] = C[m[t[2]]]*(.22+.9*np.clip(n@L1, 0, 1)+.5*np.clip(n@L2, 0, 1))[:, None]
    return np.minimum(1, np.maximum(I, 0))**(1/2.2)
rows = []
for a in (25, 205):
    A, B = draw(near, np.radians(a)), draw(mid, np.radians(a)); e = np.abs(A-B); on = (A.sum(2) > 0) | (B.sum(2) > 0); e1 = e.max(2)[on]; edge = ((A.sum(2) > 0) != (B.sum(2) > 0)).sum(); rows.append(np.concatenate([A, B, np.minimum(1, e*4)], 1)); print(f'{id} turned {a}: {on.sum()} points, changed by more than a tenth of white: {(e1 > .1).mean()*100:.1f} %, middle {e1.mean()*255:.1f} of 255; outline differs in {edge} points')
Image.fromarray((np.concatenate(rows, 0)*255).astype(np.uint8)).save(out)
