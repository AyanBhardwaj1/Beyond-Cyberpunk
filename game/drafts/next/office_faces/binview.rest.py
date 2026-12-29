"""binview.py out.png WxH id:yaw[:dist[:y[:fov]]] ... : draws finished .bin files without a browser. A rough copy of the page's shading, for judging shape and hair. OUT=dir of the bins."""
import sys, os, json, io, struct, time
import numpy as np
from PIL import Image
D = os.environ.get('OUT') or os.path.dirname(os.path.abspath(__file__))+'/out'; M = json.load(open(D+'/people.json'))['people']
V = lambda *a: np.array(a, float); nz = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
VT = np.dtype([('p', 'u2', 3), ('j', 'u1'), ('l', 'i1'), ('n', 'i2', 2), ('b', 'i1', 3), ('o', 'u1'), ('uv', 'u2', 2), ('B', 'u1', 3), ('m', 'u1'), ('W', 'u1', 3), ('c', 'u1')])
def octd(e): v = np.stack([e[:, 0], e[:, 1], 1-np.abs(e).sum(1)], 1); m = v[:, 2] < 0; w = (1-np.abs(v[:, 1::-1]))*np.where(v[:, :2] >= 0, 1, -1); v[m, :2] = w[m]; return nz(v)
h1 = lambda n: (lambda x: x-np.floor(x))(np.sin(n)*43758.5453); _T = np.random.default_rng(3).random((64, 64, 64))
def n3(p): from scipy.ndimage import map_coordinates; return map_coordinates(_T, (p % 64).T, order=1, mode='grid-wrap')
def load(id):
    m = M[id]; raw = open(f'{D}/{id}.bin', 'rb').read(); nv, w, st, _ = struct.unpack('<4I', raw[:16]); a = np.frombuffer(raw, VT, nv, 16); I = np.frombuffer(raw, '<u4' if m['wide'] else '<u2', m['tris']*3, 16+nv*28).reshape(-1, 3).astype(int); o = 16+nv*28+w*4; im = []
    while o+4 <= len(raw) and len(im) < 2: n = struct.unpack('<I', raw[o:o+4])[0]; im.append(np.asarray(Image.open(io.BytesIO(raw[o+4:o+4+n])).convert('RGB'), float)/255); o += 4+n+(-n % 4)
    fig = int(os.environ.get('FIG', 0))
    if fig and raw[o:o+4] == b'FAR1': c1, c2 = struct.unpack('<2I', raw[o+4:o+12]); w_ = 4 if m['wide'] else 2; o += 12+(c1*w_ if fig == 2 else 0); I = np.frombuffer(raw, '<u4' if m['wide'] else '<u2', c2 if fig == 2 else c1, o).reshape(-1, 3).astype(int)
    lo, hi = V(*m['lo']), V(*m['hi']); return m, a, I, lo+a['p']/65535.*(hi-lo), im
def frame(id, yaw, dist, cy, fov, w, h, pitch=0.):
    m, a, I, P, im = load(id); s = int(os.environ.get("SS", 2)); W, Hh = w*s, h*s; hd = V(*m['org']); org, S = hd, m['s']; t = V(0, cy, hd[2]*.6); fw = -V(np.sin(yaw)*np.cos(pitch), np.sin(pitch), np.cos(yaw)*np.cos(pitch)); eye = t-fw*dist; rt = nz(np.cross(fw, V(0, 1, 0))); up = np.cross(rt, fw); f = Hh/2/np.tan(fov/2)
    H = (P-org)/S; mat = a['m'].astype(int); uv = a['uv']/65535.; lid = a['l']/127.
    E = V(*m['eye']); e = mat == 3; Hx = H.copy(); sx = np.where(H[:, 0] < 0, -1, 1); c = E*np.stack([sx, 0*sx+1, 0*sx+1], 1); EL = (H-c)*V(1, 1, 1); Hx[e] = (c+(H-c)*V(1.17, 1, 1))[e]; P = np.where(e[:, None], org+Hx*S, P); NN = octd(a['n']/32767.); mo_, li_ = float(os.environ.get('MOUTH', 0)), float(os.environ.get('LIDS', 0))
    if mo_ or li_:          # the page's own jaw and eyelids (people.js, vertex program)
        B_ = a['B'].astype(int); W_ = a['W']/255.; head = ((B_ == 5)*W_).sum(1) > .5; j = a['j']/255.*mo_; h_ = H.copy(); g_ = V(*m['hinge']); rot = lambda v, an: np.stack([v[:, 0], v[:, 1]*np.cos(an)-v[:, 2]*np.sin(an), v[:, 2]*np.cos(an)+v[:, 1]*np.sin(an)], 1); an = j*.17; h_ = g_+rot(h_-g_, an)+np.outer(1.2*j, V(0, 0, 1)); NN = np.where(head[:, None], rot(NN, an), NN); li = head & (a['l'] != 0) & (mat != 15) & ~e; an = lid*li_*m['lid']; h_ = np.where(li[:, None], c+rot(h_-c, an), h_); NN = np.where(li[:, None], rot(NN, an), NN); P = np.where((head & ~e)[:, None], org+h_*S, P)
    q = P-eye; z = q@fw; sc = np.stack([W/2+(q@rt)/z*f, Hh/2-(q@up)/z*f], 1); keep = (z[I] > .05).all(1); xy = sc[I]; mn, mx = xy.min(1), xy.max(1); keep &= (mx[:, 0] > 0) & (mx[:, 1] > 0) & (mn[:, 0] < W) & (mn[:, 1] < Hh); strip = mat[I[:, 2]] == 2; area = (xy[:, 1, 0]-xy[:, 0, 0])*(xy[:, 2, 1]-xy[:, 0, 1])-(xy[:, 2, 0]-xy[:, 0, 0])*(xy[:, 1, 1]-xy[:, 0, 1]); keep &= strip | (area < 0); tri = np.where(keep)[0]
    sz = np.ceil(np.maximum(mx-mn, 1)).max(1).astype(int)+1; zb = np.full(W*Hh, 1e9); best = [np.zeros(W*Hh, int)-1, np.zeros(W*Hh), np.zeros(W*Hh)]
    for lo_, hi_ in ((0, 3), (3, 6), (6, 12), (12, 25), (25, 60), (60, 200), (200, 4000)):
        T = tri[(sz[tri] > lo_) & (sz[tri] <= hi_)]; hi_ = min(hi_, int(sz[T].max()) if len(T) else 0)
        for k in range(0, len(T), max(1, 3000000//max(1, hi_*hi_))):
            t_ = T[k:k+max(1, 3000000//(hi_*hi_))]; bx = np.floor(mn[t_]).astype(int); gx, gy = np.meshgrid(np.arange(hi_), np.arange(hi_)); X = (bx[:, :1]+gx.ravel()[None]); Y = (bx[:, 1:]+gy.ravel()[None]); A, B, C = xy[t_, 0], xy[t_, 1], xy[t_, 2]; d = area[t_]; d = np.where(np.abs(d) < 1e-9, 1e-9, d)[:, None]; px, py = X+.5-A[:, :1], Y+.5-A[:, 1:]; w1 = (px*(C[:, 1:]-A[:, 1:])-(C[:, :1]-A[:, :1])*py)/d; w2 = ((B[:, :1]-A[:, :1])*py-px*(B[:, 1:]-A[:, 1:]))/d; ok = (w1 >= 0) & (w2 >= 0) & (w1+w2 <= 1) & (X >= 0) & (Y >= 0) & (X < W) & (Y < Hh); i, j = np.where(ok)
            if not len(i): continue
            tt = t_[i]; a1, a2 = w1[i, j], w2[i, j]; iz = 1/z[I[tt]]; w0 = 1-a1-a2; zz = 1/(w0*iz[:, 0]+a1*iz[:, 1]+a2*iz[:, 2]); b1, b2 = a1*iz[:, 1]*zz, a2*iz[:, 2]*zz; pix = Y[i, j]*W+X[i, j]
            it = lambda A_: A_[I[tt, 0]]*(1-b1-b2)[(...,)+(None,)*(A_.ndim-1)]+A_[I[tt, 1]]*b1[(...,)+(None,)*(A_.ndim-1)]+A_[I[tt, 2]]*b2[(...,)+(None,)*(A_.ndim-1)]; mt = mat[I[tt, 2]]; al = np.ones(len(tt)); sm = mt == 2
            if sm.any(): u = it(uv); kk = np.floor(u[:, 0]*256+.03); x = np.clip((u[:, 0]*256-kk)*1.172, 0, 1); vv = u[:, 1]; dark = it(a['c']/255.) < .02; ns = np.where(dark, 2., 10.); s_ = x*ns+.55*np.sin(vv*6+kk)*vv; ii = np.floor(s_)+kk*13; ff = np.abs(s_-np.floor(s_)-.5)*2; cut = .62+.42*h1(ii); ww = (1.06-.55*ss(.55, 1, vv))*ss(0, 1, np.clip((cut-vv)/.22, 0, 1))*(.72+.35*h1(ii+3))*ss(0, .1, np.minimum(x, 1-x)+.05)*ss(-.02, .05, vv-.1*h1(ii+5)); al = np.where(sm, np.where(ff < ww, 1, ww*.35), al)
            cm = mt == 15
            if cm.any(): g = it(lid)-0; hh = it(H); dd = octd(it(uv)*2-1); s1 = sum(n3(hh*2.1+dd*i_*1.7) for i_ in range(-3, 4))/7; s1 = np.clip((s1-.5)*3.4+.5, 0, 1); al = np.where(cm, (g >= .10+.8*s1)*1., al)
            al = al if not os.environ.get('FIG') else al*0+1; on = al > np.random.default_rng(k).random(len(al))*.98; pix, zz, tt, b1, b2 = pix[on], zz[on], tt[on], b1[on], b2[on]; o = np.lexsort((zz, pix)); pix, zz, tt, b1, b2 = pix[o], zz[o], tt[o], b1[o], b2[o]; first = np.r_[True, pix[1:] != pix[:-1]] if len(pix) else np.zeros(0, bool); pix, zz, tt, b1, b2 = pix[first], zz[first], tt[first], b1[first], b2[first]; n = zz < zb[pix]; zb[pix[n]] = zz[n]; best[0][pix[n]] = tt[n]; best[1][pix[n]] = b1[n]; best[2][pix[n]] = b2[n]
    r = np.where(best[0] >= 0)[0]; tt, b1, b2 = best[0][r], best[1][r], best[2][r]; it = lambda A_: A_[I[tt, 0]]*(1-b1-b2)[(...,)+(None,)*(A_.ndim-1)]+A_[I[tt, 1]]*b1[(...,)+(None,)*(A_.ndim-1)]+A_[I[tt, 2]]*b2[(...,)+(None,)*(A_.ndim-1)]
    mt = mat[I[tt, 2]]; pos = it(P); v = nz(eye-pos); n = nz(it(NN)); op = nz(it(a['b']/127.)+n*.01); ao = np.clip(it(a['o']/255.), .02, 1); T = it(a['c']/255.); pal = np.array(m['palette'])[np.minimum(mt, 16)]; alb = pal[:, :3]*T[:, None]*2; u = it(uv); hh = it(H)
    side = nz(np.cross(v, V(0, 1, 0))); key = nz(v*.78+V(0, .66, 0)+side*.78); fl = nz(v*.8-side*.72+V(0, .1, 0)); SUN = nz(rt*.86+V(0, .27, 0)-fw*.35); KC, SC = V(1.02, .96, .92)*.68, V(1, .60, .30)*2.39*.45; irr = lambda n_: V(.40, .35, .30)[None]*(.75+.25*n_[:, 1:2])
    sk = (mt == 0) | (mt == 10); sm = mt == 0; tx = np.clip((u*V(1, -1)+V(0, 1))*(im[0].shape[0]-1), 0, im[0].shape[0]-1).astype(int); alb = np.where(sm[:, None], im[0][tx[:, 1], tx[:, 0]]**2.2*.87, alb); vis = lambda l: ss(-.38, .22, (op@l if l.ndim == 1 else (op*l).sum(1))-(1-ao)+.06)
    c = alb*irr(n)*ao[:, None]
    for l, lc, wr in ((np.broadcast_to(SUN, n.shape), SC*np.where(sk[:, None], V(.86, .98, 1.22), 1), .25), (key, KC*.92, .25), (fl, KC*np.where(sk[:, None], .31, .2), .5)): nl = np.clip(((n*l).sum(1)+wr)/(1+wr), 0, 1); hv = nz(l+v); c = c+(alb*nl[:, None]+(.03*np.maximum((n*hv).sum(1), 0)**20)[:, None])*lc*(.35+.65*vis(l))[:, None]
    hr = (mt == 2) | (mt == 15) | (mt == 12)
    if hr.any():
        t_ = np.where((mt == 2)[:, None], n, np.where((mt == 15)[:, None], octd(u*2-1), nz(np.cross(n, side)+1e-6))); up_ = np.where((mt == 2)[:, None], op, n); up_ = nz(up_*np.sign((up_*v).sum(1)+1e-6)[:, None]); s1 = np.where(mt == 15, np.clip((sum(n3(hh*2.1+t_*i_*1.7) for i_ in range(-3, 4))/7-.5)*3.4+.5, 0, 1), h1(np.floor(u[:, 0]*2560)+1.7)); ah = alb*(.74+.52*s1)[:, None]; ch = ah*irr(up_)*ao[:, None]
        for l, lc in ((np.broadcast_to(SUN, n.shape), SC), (key, KC*.62)): nl = np.clip(((up_*l).sum(1)+.35)/1.35, 0, 1); tl = (t_*l).sum(1); sd = np.sqrt(np.maximum(1-tl*tl, 0)); hv = nz(l+v); a1 = (nz(t_-up_*.06)*hv).sum(1); a2 = (nz(t_+up_*.1)*hv).sum(1); ch = ch+lc*(ah*(sd*nl*.95)[:, None]+((.055*np.maximum(1-a1**2, 0)**90)[:, None]+(.2*np.maximum(1-a2**2, 0)**16)[:, None]*(alb*2.4+.03))*(nl*np.sqrt(ao))[:, None])*(.35+.65*vis(l))[:, None]
        c = np.where(hr[:, None], ch, c)
    ey = mt == 3
    if ey.any(): q = it(EL)*V(1.17, 1, 1); rr = np.hypot(q[:, 0], q[:, 1])/1.05; ir = ss(0, 1, (5.9-rr)/.5+.5); lx = np.clip(q[:, 0]/14.8, -1, 1); lid_ = (4.7*np.maximum(1-lx**2, 1e-5)**.7)*(1-li_)-3.8*li_; sh = .16+.84*ss(0, 1, (lid_+.6-q[:, 1])/5.); a_ = np.where((rr < 2.5)[:, None], .003, V(.385, .365, .352)*(1-ir)[:, None]+pal[:, :3]*(1.3-.8*ss(4.3, 5.8, rr))[:, None]*ir[:, None]); ce = a_*(irr(n)+KC*.9+SC*.25)*sh[:, None]*(1-.55*ss(7, 14.5, np.abs(q[:, 0])))[:, None]+ss(.985, .99, (nz(2*(n*v).sum(1)[:, None]*n-v)*nz(v*.55+V(0, .62, 0)+side*.52)).sum(1))[:, None]*1.6; c = np.where(ey[:, None], ce, c)
    out = np.ones((W*Hh, 3))*V(.16, .10, .055); out[r] = c; x = np.maximum(out*1.05, 0); x = np.clip(x*(2.43*x+.05)/(x*(2.31*x+.62)+.16), 0, 1)**(1/2.2); x = x.reshape(Hh, W, 3).reshape(h, s, w, s, 3).mean((1, 3)); return (x*255).astype(np.uint8)
if __name__ == '__main__':
    w, h = map(int, sys.argv[2].split('x')); R = []; t0 = time.time()
    for a in sys.argv[3:]: q = a.split(':'); R.append(frame(q[0], float(q[1]), *[float(x) for x in (q[2:5]+['.8', '1.24', '.36'][len(q)-2:])], w, h))
    n = min(int(os.environ.get('COLS', 4)), len(R)); R += [np.zeros_like(R[0])]*(-len(R) % n); Image.fromarray(np.concatenate([np.concatenate(R[i:i+n], 1) for i in range(0, len(R), n)])).save(sys.argv[1]); print('drawn', round(time.time()-t0, 1))
