"""look.py id out.png [w h] : sphere-traces one face with its painted skin, several views, no page needed. View angles in VIEWS (yaw, pitch)."""
import sys, os, time, importlib
sys.path.insert(0, os.environ.get('BUILD') or os.path.dirname(os.path.abspath(__file__))+'/build')
import numpy as np
from PIL import Image
from figure import V, length
import head as H, skin, hair
from cast import PEOPLE
nz = lambda a: a/np.maximum(length(a)[..., None], 1e-9)
def grad(f, p, e=.25): return nz(np.stack([f(p+V(*o)*e)-f(p-V(*o)*e) for o in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], -1))
def shot(F, c, yaw, pitch, w, h, D=1150., span=270., cy=-14., clay=False):
    ca, sa, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch); fw = -V(sa*cp, sp, ca*cp); eye = V(0, cy, 0)-fw*D; rt = nz(np.cross(fw, V(0, 1, 0))); up = np.cross(rt, fw); X, Y = np.meshgrid((np.arange(w)+.5)/w-.5, .5-(np.arange(h)+.5)/h); d = nz(fw+rt*(X[..., None]*span*w/h/D)+up*(Y[..., None]*span/D)).reshape(-1, 3)
    t = np.full(len(d), D-150.); live = np.ones(len(d), bool); hit = np.zeros(len(d), bool)
    for _ in range(60):
        i = np.where(live)[0]
        if not len(i): break
        s = F.field(eye+d[i]*t[i, None]); t[i] += np.clip(s*.8, -4, 40); done = np.abs(s) < .06; hit[i[done]] = 1; live[i[done]] = 0; live[i[t[i] > D+170]] = 0
    p = eye+d*t[:, None]; col = np.ones((len(d), 3))*V(.62, .52, .42)*.55; i = np.where(hit)[0]; P = p[i]; n = grad(F.field, P); alb = np.ones((len(i), 3))*V(.55, .40, .33)
    if not clay: k = c['paint']; cp_ = dict(k, hair=c['hair'][:3], browc=c.get('browc', c['hair'])[:3], scalp=hair.scalp(c, **c.get('hairline', {}), soft=(-6, 9))); r = skin.paint(F, P, cp_); alb = r[0]
    v = -d[i]
    # eyeballs in front of the socket floor
    ey = np.zeros(len(i), bool)
    for sx in (1, -1):
        q = P-F.E*V(sx, 1, 1); m = (length(q/V(H.EYEX, 1, 1)) < H.EYER+.5) & (q[:, 2] > 0); rr = np.hypot(q[:, 0], q[:, 1]); ir = ss_(6.1, 5.6, rr); e = V(*c['eye']); a = V(.50, .485, .47)*(1-ir[:, None])+e[None]*(1.2-.8*ss_(4.4, 5.8, rr))[:, None]*ir[:, None]; a = np.where((rr < 2.4)[:, None], .004, a); lu = F.lidline((q[:, 0])*sx, 1); sh = .45+.55*ss_(0, 3.4, lu-q[:, 1]); alb[m] = (a*sh[:, None])[m]; n[m] = nz(q[m]); ey |= m
    occ = np.ones(len(i))
    for h_, w_ in ((3., .30), (8., .30), (18., .28)): occ -= w_*np.clip(1-F.field(P+n*h_)/h_, 0, 1)
    occ = np.clip(occ, .12, 1); L = 0
    for l, cl, wr in ((nz(V(-.75, .55, .65)), V(1.25, 1.02, .82), .22), (nz(V(.8, .25, .75)), V(.42, .46, .56), .45), (V(0, 1, .1), V(.30, .31, .34), .8)):
        l = l@np.stack([rt*V(1, 0, 1), V(0, 1, 0), -fw*V(1, 0, 1)]) if True else l; nl = (n@l+wr)/(1+wr); hv = nz(l+v); nh = np.maximum((n*hv).sum(1), 0); L = L+alb*cl*np.clip(nl, 0, 1)[:, None]**V(1, 1.12, 1.2)*occ[:, None]**V(.75, .95, 1.); L = L+cl*np.clip(nl, 0, 1)[:, None]*(np.where(ey, .8*nh**400, .045*nh**18))[:, None]*occ[:, None]
    L = L+alb*.13*occ[:, None]; col[i] = L; x = np.clip(col*1.05, 0, None); x = x*(2.43*x+.05)/(x*(2.31*x+.62)+.16); return (np.clip(x, 0, 1)**(1/2.2)*255).astype(np.uint8).reshape(h, w, 3)
def ss_(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
if __name__ == '__main__':
    ids = sys.argv[1].split(','); out = sys.argv[2]; w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (300, 380); rows = []
    for id in ids:
        t0 = time.time(); c = PEOPLE[id]; F = H.Face(**c['face']); A = [shot(F, c, y, p, w, h, clay=q) for y, p, q in ((0, 0, 'clay' in sys.argv), (.6, .03, 'clay' in sys.argv), (1.5, 0, True))[:(3 if 'nofull' not in sys.argv else 2)]]; rows.append(np.concatenate(A, 1)); print(id, round(time.time()-t0, 1), flush=True)
    n = int(os.environ.get('COLS', 1)); rows += [np.zeros_like(rows[0])]*(-len(rows) % n); Image.fromarray(np.concatenate([np.concatenate(rows[i:i+n], 1) for i in range(0, len(rows), n)])).save(out)
