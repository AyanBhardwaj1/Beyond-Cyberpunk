"""Builds the office characters, seated in their chairs, and writes app/assets/people/*.bin + people.json.

Usage: python build/people_build.py [id ...]        needs bpy, numpy, scipy, scikit-image, Pillow
head.py sculpts the head, skin.py paints it, hair.py grows the hair, clothes.py makes the body and clothes, rig.py packs the file.
"""
import sys, os, json, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figure import *
from rig import *
import head as H, skin, hair, clothes, bones
from sculpt import band_mesh, reduce_, grad, fit_to
from head import ss, gs

OUT = os.environ.get('PEOPLE_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'assets', 'people')
from cast import PEOPLE

def joints(b, S):
    w = .150*(.72+.28*b)
    def elbow(s, h):   # two-bone solve, elbow out and down
        d = h-s; L = np.linalg.norm(d); a, c = .275, .255; x = (a*a-c*c+L*L)/(2*L); y = np.sqrt(max(a*a-x*x, 0)); n = d/L; pole = V(np.sign(s[0])*.55, -1, -.25); pole -= n*(pole@n); return s+n*x+pole/np.linalg.norm(pole)*y
    J = dict(root=V(0, 0, 0), pelvis=V(0, .55, -.01), spine=V(0, .70, -.03), chest=V(0, .88, -.035), neck=V(0, 1.095, -.030), head=V(0, 1.188, -.008))
    for n, s in (('L', 1), ('R', -1)):
        sh = V(s*w, 1.018, -.035); wr = V(s*.135, .80, .375); J['arm'+n] = sh; J['fore'+n] = elbow(sh, wr); J['hand'+n] = wr; J['fingA'+n] = V(s*.115, .803, .455); J['fingB'+n] = V(s*.115, .803, .455); J['brow'+n] = V(s*.032, EY+.018*S, ZH+.080*S)
    return J

TURN = np.sign((V(1, 0, 1)@rot_m((0, .3, 0)))[2]-(V(1, 0, 1)@rot_m((0, -.3, 0)))[2])     # the sense in which rot_m turns toward +x
def ball(c, r, nu=26, nv=18, cut=1.9):                        # front of an eyeball, pole forward, with the cornea standing out
    A, Bt = np.meshgrid(np.linspace(0, 1, nv)**1.05*cut, np.arange(nu)*2*np.pi/nu, indexing='ij'); d = np.stack([np.sin(A)*np.cos(Bt), np.sin(A)*np.sin(Bt), np.cos(A)], -1).reshape(-1, 3); R = r+1.05*np.maximum(np.cos(np.minimum(A/.52, 1)*np.pi/2), 0).reshape(-1)**.8
    I = np.arange((nv-1)*nu).reshape(nv-1, nu); J = np.roll(I, -1, 1); t = np.concatenate([np.stack([I, I+nu, J+nu], -1).reshape(-1, 3), np.stack([I, J+nu, J], -1).reshape(-1, 3)]); return V(*c)+d*R[:, None], t, d

def head(fig, c, fast=False):
    f = H.Face(**c['face']); S = c.get('size', 1.)/1000; org = V(0, EY, ZH); place = lambda p: p*S+org; rng = np.random.default_rng(sum(map(ord, fig.id))); t0 = time.time()
    v, t = band_mesh(f.field, (-104, -222, -122), (104, 128, 122), 1.3 if fast else 1.1); X = np.abs(v[:, 0]); y, z = v[:, 1], v[:, 2]; line = hair.scalp(c, **c.get('hairline', {})); sc = line(v)
    fine = np.clip(gs(np.hypot((X-f.E[0]-1)/22, (y+1)/14), 1)*1.25+gs(np.hypot(X/31, (y-f.MY)/14), 1)*1.2, 0, 1)*ss(38, 55, z); mid = np.clip(gs(np.hypot(X/22, (y+34)/16), 1)*ss(60, 75, z)+ss(67, 73, X)*gs((y+8)/40, 1)*ss(16, 4, z)*ss(-48, -36, z), 0, 1); face = ss(5, 45, z)*ss(-128, -105, y)
    size = 9-5.2*face; size = np.where(sc > .5, 9.+0*size, size); size = size+(2.2-size)*mid; size = size+(1.5-size)*fine
    v, t = reduce_(v, t, c.get('headtris', 12500), size); v = fit_to(f.field, v, .5); t = t[(v[t][:, :, 1].min(1) > c.get('neckcut', -214)) & ~((v[t][:, :, 1].min(1) < -128) & ((np.abs(v[t][:, :, 0]).min(1) > 46*c['face'].get('neck', 1)) | (v[t][:, :, 2].max(1) < -46)) & (np.hypot(v[t][:, :, 0], v[t][:, :, 2]+44).max(1) > 82))]; used = np.unique(t); m = np.zeros(len(v), int); m[used] = np.arange(len(used)); v, t = v[used], m[t]
    v, t, side, loop = cut_mouth(f, v, t); w = f.c['mouthw']; dy = np.abs(v[:, 1]-f.mouthline(v[:, 0])); a = np.clip(1-(np.abs(v[:, 0])/(w+.5))**4, 0, 1); near = (dy < 2.4) & (v[:, 2] > 60) & (np.abs(v[:, 0]) < w+.5); roll = np.where(near, 1.0*a*(1-np.sqrt(np.clip(1-(1-dy/2.4)**2, 0, 1))), 0)
    q = v.copy(); q[:, 1] += np.where(side != 0, side*.5, 0); n = grad(f.field, q, .55); nm = mesh_normals(v-V(0, 0, 1)*roll[:, None], t); fl = (n*nm).sum(1) < 0; n[fl] = nm[fl]; k = ss(3.4, 1.6, dy)*near; n = n*(1-k[:, None])+nm*k[:, None]; lw = lid_weight(f, v); rad = v-f.E*np.stack([np.sign(v[:, 0]), np.ones(len(v)), np.ones(len(v))], 1); rad = rad/length(rad)[:, None]; k = .85*ss(.10, .45, lw)*(v[:, 2] > f.E[2]+6); n = n*(1-k[:, None])+rad*k[:, None]; n = n/length(n)[:, None]; pos = v-V(0, 0, 1)*roll[:, None]; jw = jaw_weight(f, v, side); lw = lid_weight(f, v)
    fig.add(place(pos), t, n, SKIN, brow_w(f, c, v), skin.uv(v), jw, lw, tone=.5+.5*ss(69, 78, np.abs(v[:, 0])/f.c['width'])*ss(-50, -40, v[:, 1])*ss(34, 26, v[:, 1])); fig.parts[-1]['floor'] = np.maximum(.62*ss(5, 1.5, dy)*(v[:, 2] > 60)*(np.abs(v[:, 0]) < w+3), .86*ss(.02, .25, np.abs(lw))); print(' head', len(t), round(time.time()-t0, 1), flush=True)
    # inside of the lips, teeth, gums, tongue and the dark behind them
    W1 = np.zeros((1, len(BONES))); W1[0, B['head']] = 1; hw = lambda k: np.repeat(W1, k, 0)
    lp = v[loop]; up_ = np.concatenate([loop[:1], loop[1:-1], loop[-1:]]); lo_ = up_.copy(); nl = len(loop)-2; lo_[1:-1] = np.arange(len(v)-nl, len(v))
    for ids, s in ((up_, 1), (lo_, -1)):
        e = pos[ids]; ta = np.clip(1.15-(np.abs(e[:, :1])/(w+.5))**4, .12, 1); rows = [e]+[e+V(0, s*oy, oz)*np.concatenate([ta*0+1, ta, ta*0+1], 1) for oy, oz in ((1.6, -3.), (5, -5.5), (10, -8))]; g = np.concatenate(rows); m = len(e); I = np.arange(3*m).reshape(3, m)[:, :-1].reshape(-1); T = np.concatenate([np.stack([I, I+1, I+m+1], 1), np.stack([I, I+m+1, I+m], 1)]); N = mesh_normals(g, T); fl = (N[:, 2].mean() < 0); T = T[:, ::-1] if fl else T; N = -N if fl else N; fig.add(place(g), T, N, MOUTH, hw(len(g)), None, np.tile(jw[ids], 4), 0, .10, casts=0)
    ml = f.mouthline(0.); arch = lambda x: 78.5+f.c['mouthz']*.6-x*x/27.-(np.abs(x)/19)**4*2.5
    slope = lambda x: 2*x/27.+4*(x/19)**3/19*2.5; ax = np.linspace(0, 32, 800); al = np.r_[0, np.cumsum(np.hypot(np.diff(ax), np.diff(arch(ax))))]
    def teeth(up):                                            # side by side along the arch, each one turned outward
        ws, hs = ((8.3, 6.5, 7.4, 6.8, 6.8), (5.2, 4.6, 5.0, 4.4, 4.2)) if up else ((5.4, 5.8, 6.7, 6.8, 6.8), (4.4, 4.3, 4.6, 4.1, 3.9)); fs = []
        for x0, w_, L in zip(np.interp(np.cumsum(ws)-np.array(ws)/2, al, ax), ws, hs):
            for s in (1, -1): fs.append(rbox((s*x0, ml+(-1.3+L if up else -2.4-L), arch(x0)-(0 if up else 2.4)), (w_*.5+.05, L, 2.2), 1.1, (0, s*TURN*np.arctan(slope(x0)), 0)))
        gum = lambda p: np.maximum(np.abs(p[..., 2]-arch(np.abs(p[..., 0]))+(1.2 if up else 3.4))/np.sqrt(1+slope(np.abs(p[..., 0]))**2)-2.4, np.maximum(np.abs(p[..., 0])-25, (ml+5.4-p[..., 1]) if up else (p[..., 1]-ml+10.))); return union(union(*fs, k=.7), gum, k=1.2)
    for up in (1, 0):
        g = teeth(up); a, b = band_mesh(g, (-28, ml+(-3 if up else -17), 38), (28, ml+(15 if up else 0), 83+f.c['mouthz']*.6), .7, lip=1.6); a, b = reduce_(a, b, 900); a = fit_to(g, a, .3, 1); fig.add(place(a), b, grad(g, a, .3), MOUTH, hw(len(a)), None, 0 if up else 1., 0, np.where((a[:, 1] > ml+6.8) if up else (a[:, 1] < ml-10.6), .30, .95), casts=0)
    g = ellipsoid((0, ml-9.5, 54), (17, 6.5, 20)); a, b = band_mesh(g, (-20, ml-18, 30), (20, ml, 78), 3.2, lip=2); fig.add(place(a), b, grad(g, a, .3), MOUTH, hw(len(a)), None, .85, 0, .42, casts=0)
    g = ellipsoid((0, ml-1, 46), (31, 24, 26)); a, b = band_mesh(g, (-34, ml-28, 15), (34, ml+26, 76), 5., lip=2); fig.add(place(a), b[:, ::-1], -grad(g, a, .3), MOUTH, hw(len(a)), None, .5, 0, .02, casts=0)
    for s in (1, -1): a, b, n = ball(f.E*V(s, 1, 1), H.EYER); fig.add(place(a), b, n, EYE, hw(len(a)), np.stack([np.full(len(a), 0. if s > 0 else 1.), np.zeros(len(a))], 1), tone=.5, casts=0)
    # hair
    HW = head_weights; J = lambda q: jaw_weight(f, q); st = hair.STYLES[c['style']]; strips, solids = st(f, c, rng, line); strips = [hair.offface(s, f, wide=38. if c['style'] == 'curls' else 56.) for s in strips]
    if c['style'] == 'braid' or c.get('hairopt', {}).get('front'): HW = lambda q: braid_w(q)
    for s in strips: fig.strips(s, place, HW)
    for kind, g in solids:
        if kind == 'tube': pth, r, tone = g; ns = 5 if c['style'] == 'locs' else 7; a, b, n = tube(pth, r, ns); u = np.stack([np.tile(np.arange(ns)/ns, len(pth)), np.repeat(np.linspace(0, 1, len(pth)), ns)], 1); b = b[:, ::-1] if ((np.cross(a[b[:, 1]]-a[b[:, 0]], a[b[:, 2]]-a[b[:, 0]])*n[b[:, 0]]).sum() < 0) else b; fig.add(place(a), b, n, LOCK, HW(a), u, tone=np.clip(tone*.5, 0, 1))
        elif kind == 'cap': a, b, n, d, tone, edge, casts = g; e = oct_(d)*.5+.5; fig.add(place(a), b, n, CAP, HW(a), e, lid=edge, tone=tone*.5, casts=casts); fig.parts[-1]['floor'] = .50*np.ones(len(a))
        else: (a, b, n) = g[0] if len(g) == 1 else g; b = b[:, ::-1] if ((np.cross(a[b[:, 1]]-a[b[:, 0]], a[b[:, 2]]-a[b[:, 0]])*n[b[:, 0]]).sum() < 0) else b; fig.add(place(a), b, n, GEAR, HW(a))
    for s in (1, -1):                                         # lashes, and the dark line they grow from
        fl = lambda q: {**q, 'p': q['p']*V(s, 1, 1), 'up': q['up']*V(s, 1, 1), 'shade': q['shade']*.01}; edge = lambda x, u: lid_weight(f, f.E+np.stack([x, f.lidline(x, 1 if u else 0)+(.3 if u else -.3), 13.+0*x], -1))
        for u in (True, False): q, x = hair.lashes(f, rng, u, L=(6.6 if u else 3.2)*c.get('lash', 1.)*(.80+.20*f.c['fem'])); L_ = edge(x, u); k = q['p'].shape[1]; fig.strips(fl(q), place, lambda p: hw(len(p)), casts=0, lid=lambda p, L_=L_, k=k: np.repeat(L_, k*2))
        q, x = hair.lashline(f, .62+.30*f.c['fem']); L_ = edge(np.minimum(x, f.corners()[1]-.6), True); fig.strips(fl(q), place, lambda p: hw(len(p)), casts=0, lid=lambda p, L_=L_: np.tile(np.repeat(L_, 2), 2))
    if 'beard' in c: fig.strips(hair.beard(f, rng, **c['beard']), place, HW, jaw=J, casts=.3)
    P = c['paint']; cp = dict(P, hair=c['hair'][:3], browc=c.get('browc', c['hair'])[:3], scalp=hair.scalp(c, **c.get('hairline', {}), soft=(-6, 9))); col, rel = skin.maps(f, v, t, cp); print(' strips', sum(len(s['p']) for s in strips), round(time.time()-t0, 1), flush=True)
    return f, S, place, [webp(col, 93), webp(rel, 85)]
def brow_w(f, c, v):                                          # the skin under the brows goes with them
    W = head_weights(v); x, y = np.abs(v[:, 0]), v[:, 1]; Bk = c['paint']['brow']; t = np.clip((x-Bk.get('x0', 11.5))/Bk.get('len', 43), 0, 1); by = skin.browline(f, Bk, t)[1]; b = .92*gs((y-by)/8.5, 1)*ss(4, 12, x)*ss(66, 54, x)*ss(30, 45, v[:, 2])*ss(f.E[1]+4, f.E[1]+10, y)
    W = W*(1-b)[:, None]; W[:, B['browL']] += b*(v[:, 0] > 0); W[:, B['browR']] += b*(v[:, 0] < 0); return W
def braid_w(q):
    t = ss(-150, -60, q[:, 1]+.35*np.maximum(q[:, 2], 0)*0); W = head_weights(q); W2 = np.zeros_like(W); W2[:, B['chest']] = 1; k = ((q[:, 1] < -40) & (np.hypot(q[:, 0], q[:, 2]+20) > 60))[:, None]*(1-t[:, None]); return W*(1-k)+W2*k

def dress(fig, c, J, f, place, fast):
    d = os.environ.get('DRESS_CACHE'); p = f'{d}/{fig.id}{"_fast" if fast else ""}.pkl'; import pickle; clothes.gear(fig, c, J, f, place); n = len(fig.parts)
    if d and os.path.exists(p): clothes.FIT['g'] = None; fig.parts += pickle.load(open(p, 'rb')); return
    clothes.dress(fig, c, J, f, place, fast); d and pickle.dump(fig.parts[n:], open(p, 'wb'))

def build(id, fast=False):
    c = PEOPLE[id]; S = c.get('size', 1.); J = joints(c['build'], S); fig = Figure(id, J); f, s, place, images = head(fig, c, fast); dress(fig, c, J, f, place, fast); t0 = time.time(); fig.bake(12 if fast else 20);
    for p in fig.parts:                                       # lids turn, so the light on them must not come from where the open fold let it in
        if 'floor' in p and p['mat'] == SKIN: k = ss(.5, .8, p['floor'])[:, None]; b = p['bent']*(1-k)+p['n']*k; p['bent'] = b/np.maximum(length(b)[:, None], 1e-9)
    print(' bake', round(time.time()-t0, 1), flush=True)
    os.makedirs(OUT, exist_ok=True); m = fig.save(f'{OUT}/{id}.bin', images); print(id, m['verts'], 'verts', m['tris'], 'tris', os.path.getsize(f'{OUT}/{id}.bin')//1024, 'KB', [len(i)//1024 for i in images], flush=True)
    pal = [[.5, .5, .5, 0] for _ in range(16)]
    for k, i in dict(skin=SKIN, cloth=CLOTH, hair=HAIR, eye=EYE, pants=PANTS, shoe=SHOE, chair=CHAIR, cloth2=CLOTH2, cloth3=CLOTH3).items():
        if k in c: pal[i] = [*c[k][:3], c[k][3] if len(c[k]) > 3 else 0]
    pal[SKIN] = [*c['paint']['tone'], 0]; pal[HAND] = pal[SKIN]; pal[LOCK] = pal[CAP] = pal[HAIR]; pal[GEAR] = [*c.get('gear', (.03, .03, .035)), 0]; pal[FRAME] = [.03, .03, .033, 0]; pal[METAL] = [*c.get('metal', (.62, .42, .18)), 0]
    r3 = lambda a: [round(float(x), 5) for x in a]
    return dict(**({'far': c['far']} if 'far' in c else {}), joints=[r3(J[n]) for n in BONES], calm=dict(smile=.10, lid=.06), palette=pal, org=r3((0, EY, ZH)), s=s, eye=r3(f.E), lid=LIDMAX, mouth=r3((f.c['mouthw'], f.mouthline(0.))), hinge=r3(HINGE), **m)

if __name__ == '__main__':
    ids = [a for a in sys.argv[1:] if a in PEOPLE] or list(PEOPLE); pj = f'{OUT}/people.json'
    for i in ids:
        one, names, par = bones.upgrade(f'{OUT}/{i}.bin', i, build(i, '--fast' in sys.argv), BONES, PARENT); meta = json.load(open(pj)) if os.path.exists(pj) else {}; meta.update(bones=names, parent=par, version=3); meta.setdefault('people', {})[i] = one; meta['people'] = {k: meta['people'][k] for k in PEOPLE if k in meta['people']}; open(pj, 'w').write(json.dumps(meta, separators=(',', ':')))
