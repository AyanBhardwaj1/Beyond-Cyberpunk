"""Faces for everybody but the hero, on the head of flesh.py. Same points and triangles as the body, moved; eyes, lashes and brows are small extra parts.

  sh = flesh_shape.shape('woman', 'mara')      a build with a face; sh.to(), sh.form() and sh.skin() then know that face, so masks and glasses fit it
  parts(sh, look='brown')                      [(v, t, n, kind, bone)]: kind 'white' 'iris' 'pupil' 'lash' 'brow'; every point belongs to the bone 'head'. About 500 triangles
Lengths in metres in head space (eyes at height 0, before HEAD_SIZE). Left and right are the same: nobody's face is, but at street distance it does not show.
"""
import numpy as np
import flesh as fl, hero_form as hf
from figure import V, length
EYE, ER = hf.EYE, hf.ER; unit = fl.unit; step = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
# brow: bone over the eyes further back (+) or forward; jaw, chinw: narrower (+), as a share; chin: longer (+); chinf: forward; nosew: wider, share; nose: longer forward; drop: tip lower (+); hump: bridge
# eyes: larger, share; soft: less of the lines at chin and mouth; lips: fuller; mouth: wider, share; cheek: hollow (+) or full (-); bone: cheekbones out; skull: higher; wide: broader skull, share
FACES = dict(
    plain=dict(brow=.0035),
    anton=dict(brow=.0010, jaw=-.05, chinw=-.10, nosew=.18, hump=.0030, drop=.0015, bone=.0010),                       # square, nose broken once
    ilir=dict(brow=.0040, jaw=.09, chinw=.10, chin=.0060, nose=.0040, hump=.0025, nosew=-.10, cheek=.0025, skull=.004),       # long and narrow
    sami=dict(brow=.0050, jaw=-.03, chinw=-.05, chin=-.0040, nose=-.0020, nosew=.30, lips=.0030, mouth=.06, cheek=-.0040),    # round, broad nose, full lips
    osei=dict(brow=.0030, jaw=.02, nosew=.36, nose=.0005, lips=.0036, mouth=.10, bone=.0030, cheek=.0010, skull=.003),        # high cheekbones
    bruno=dict(brow=.0025, jaw=-.13, chinw=-.16, chin=.0010, nosew=.22, nose=.0020, cheek=-.0060, wide=.02),               # heavy jowls
    wen=dict(brow=.0055, jaw=.03, chinw=.03, nose=-.0035, nosew=.10, bone=.0035, cheek=-.0008, lips=.0010),              # flat bridge, broad cheekbones
    emil=dict(brow=.0030, jaw=.06, chinw=.05, nose=.0030, drop=.0040, nosew=.12, lips=-.0016, cheek=.0050, bone=.0018),       # old, hollow cheeks, thin lips
    mara=dict(eyes=.17, soft=1, brow=.0075, jaw=.17, chinw=.10, chin=-.0135, wide=-.02, nose=-.0030, nosew=-.16, lips=.0008, mouth=.02, cheek=-.0012, bone=.0014),      # women from here on
    nadia=dict(eyes=.13, soft=1, brow=.0070, jaw=.13, chinw=.08, chin=-.0100, nose=.0010, hump=.0014, nosew=-.06, lips=.0012, mouth=.05, bone=.0030, cheek=.0010),
    ife=dict(eyes=.17, soft=1, brow=.0075, jaw=.15, chinw=.09, chin=-.0120, nose=-.0025, nosew=.16, lips=.0024, mouth=.08, bone=.0026, cheek=-.0014, skull=.003),
    ruth=dict(eyes=.08, soft=1, brow=.0060, jaw=.09, chinw=.14, chin=-.0070, nose=.0015, drop=.0020, nosew=.04, lips=-.0006, cheek=-.0030))
def warp(q, f):
    """How far points in head space move for the face f (a name or a dict)."""
    f = FACES[f] if isinstance(f, str) else f; g = lambda k: f.get(k, 0.); x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; sg = np.sign(q[:, 0]); d = np.zeros_like(q); R = lambda c, s: np.exp(-(((x-c[0])/s[0])**2+((y-c[1])/s[1])**2+((z-c[2])/s[2])**2)); on = step(y, -.150, -.118)
    X, Yy, Z = np.zeros(len(q)), np.zeros(len(q)), np.zeros(len(q)); front = step(z, .030, .062)
    r = np.exp(-((y-.0185)/.0115)**2)*(1-step(x, .044, .066))*front; Z -= g('brow')*r; Yy += g('brow')*.30*r
    X -= g('jaw')*x*step(-y, .022, .078)*step(z, -.050, .010); X -= g('chinw')*x*np.exp(-((y+.100)/.022)**2)*step(z, .030, .060)*(1-step(x, .030, .060)*.6)
    Yy -= g('chin')*step(-y, .036, .112)*step(z, -.04, .04); Z += g('chinf')*R((0, -.098, .082), (.028, .016, .03))
    r = R((.010, -.036, .090), (.013, .013, .022)); X += g('nosew')*x*r*1.25; r = R((0, -.030, .100), (.012, .017, .020)); Z += g('nose')*r; Yy -= g('drop')*r; Z += g('hump')*R((0, -.010, .088), (.009, .009, .022))
    r = R((0, -.068, .086), (.023, .0095, .024)); Z += g('lips')*r; Yy += g('lips')*.55*r*np.tanh((y+.068)/.004); r = R((.018, -.068, .078), (.020, .012, .030)); X += (g('mouth')+.14)*x*r; Z -= .0022*R((0, -.068, .090), (.012, .011, .02))      # the hero's mouth is set for a frown: a little wider and flatter for everybody else
    r = g('cheek')*R((.052, -.056, .040), (.024, .024, .034)); X -= r*.8; Z -= r*.5; r = g('bone')*R((.056, -.020, .052), (.020, .013, .026)); X += r*.8; Z += r*.5
    r = g('eyes')*np.exp(-(((x-EYE[0])**2+(y-EYE[1])**2)/.024**2))*front; X += (x-EYE[0])*r; Yy += (y-EYE[1])*r
    Yy += g('skull')*step(y, .035, .115); X += g('wide')*x*step(y, -.02, .04); return np.stack([sg*X, Yy, Z], 1)*on[:, None]

at = lambda q: np.asarray(q)*fl.HEAD_SIZE+fl.HO
def _grid(P):                                                  # rows x columns of points -> triangles, both faces the same way round as the rows go
    a, b = P.shape[:2]; i = np.arange((a-1)*b).reshape(a-1, b)[:, :-1].ravel(); return np.concatenate([np.stack([i, i+1, i+b], 1), np.stack([i+1, i+b+1, i+b], 1)])
def parts(sh, look=V(0, -.012, 1), brows=1.):
    o = []; look = unit(look); sx = unit(np.cross(V(0, 1, 0), look)); sy = np.cross(look, sx); size = sh.k['head'] if sh else 1; H = (lambda q: sh.HO+np.asarray(q)*fl.HEAD_SIZE*size) if sh else at
    def add(v, t, n, k): c = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); t = np.where(((c*n[t[:, 0]]).sum(1) < 0)[:, None], t[:, ::-1], t); o.append((v, t[length(c) > 1e-12], n, k, 'head'))
    fc = sh.k.get('face') if sh else None; big = 1+.86*(FACES[fc] if isinstance(fc, str) else fc or {}).get('eyes', 0)
    for s in (1, -1):
        c = EYE*V(s, 1, 1); Hb = lambda q: H(c+(q-c)*V(big, big, 1+(big-1)*.35)); ring = lambda a, n, r: c+np.stack([(sx*np.cos(b)+sy*np.sin(b))*np.sin(a)+look*np.cos(a) for b in np.linspace(0, 2*np.pi, n+1)])*r
        for k, A, n, up in (('white', (.40, .85, 1.35), 14, 0), ('iris', (.17, .46), 14, .00022), ('pupil', (0, .20), 10, .00030)): P = np.stack([ring(a, n, ER+up) for a in A]); v = P.reshape(-1, 3); add(Hb(v), _grid(P), unit(v-c), k)      # eyes stay round whatever the face
        u = np.linspace(-.0142, .0146, 10); b = np.stack([u*s, hf.UPL(u*1.)+.0002, np.zeros(10)], 1); r = ER+.0022; b[:, 2] = np.sqrt(np.maximum(r*r-(b[:, 0]/1.16)**2-b[:, 1]**2, 1e-7)); b = c+b; out = unit(V(s*.10, .16, 1)); w = (.0011+.0009*np.clip((u+.004)/.018, 0, 1))[:, None]; P = np.stack([b-V(0, .0004, 0), b+out*w+V(0, .0006, 0)]); add(Hb(P.reshape(-1, 3)), _grid(P), np.tile(unit(V(0, .3, 1)), (20, 1)), 'lash')
        if brows:
            m = 11; t = np.linspace(0, 1, m); x = .0125+.0400*t; y = .0196+.0052*np.sin(np.pi*np.clip(t*.78, 0, 1)**1.1)-.0046*t**3; h = .0027*brows*(1-.70*t**2)*(.45+.55*np.clip(t/.22, 0, 1)); P = np.stack([np.stack([x*s, y+k*h, np.full(m, .078)-.030*t**2], 1) for k in (-1, 0, 1)]); v = P.reshape(-1, 3); gr = lambda q, e: unit(np.stack([hf.HEADF(q+d)-hf.HEADF(q-d) for d in np.eye(3)*e], 1))
            for _ in range(8): v = v-gr(v, .003)*(hf.HEADF(v)-.0017)[:, None]*.9
            P = v.reshape(3, m, 3)
            for _ in range(3): P[:, 1:-1] = P[:, 1:-1]*.5+(P[:, 2:]+P[:, :-2])*.25
            v = P.reshape(-1, 3); n = gr(v, .005); v[:m] -= n[:m]*.0016; v[2*m:] -= n[2*m:]*.0016; w = at(v); add(sh.face_to(w) if sh else w, _grid(P), n, 'brow')
    return o

# ================================================================ hair: a shell over the scalp, made in head space and carried over with the face
_O = V(0, .040, -.012)                                         # rays go out from here
_TH = np.array([0, .35, .70, .95, 1.15, 1.35, 1.60, 1.90, 2.20, 2.60, np.pi])
_LINE = dict(man=[.069, .067, .057, .044, .012, -.012, .034, .012, -.030, -.056, -.060], woman=[.066, .062, .052, .036, .012, .004, .030, .008, -.034, -.058, -.062], old=[.094, .090, .080, .056, .014, -.012, .034, .012, -.030, -.056, -.060])
line = lambda th, k: np.interp(np.abs(th), _TH, _LINE[k])      # height of the hairline at the angle th from the front
# top, side: thickness; wave: how strong the strands; n: strands round the head; lean: parted to one side; drop: how far it hangs below the hairline at sides and back
STYLES = dict(buzz=dict(top=.0030, side=.0022, wave=.10, n=24), crop=dict(top=.0130, side=.0050, wave=.42, n=11, lean=.25), side=dict(top=.0230, side=.0070, wave=.40, n=8, lean=.75), back=dict(top=.0170, side=.0100, wave=.42, n=12, lean=0), curls=dict(top=.0270, side=.0170, wave=.36, n=7, curl=1),
              bob=dict(top=.0170, side=.0150, wave=.28, n=10, lean=.35, drop=.085, line='woman'), knot=dict(top=.0090, side=.0070, wave=.22, n=16, line='woman', knot=.030), thin=dict(top=.0050, side=.0065, wave=.30, n=14, line='old'))
def _hit(d):
    a, b = np.zeros(len(d)), np.full(len(d), .22)
    for _ in range(22): m = (a+b)/2; i = hf.HEADF(_O+d*m[:, None]) < 0; a = np.where(i, m, a); b = np.where(i, b, m)
    return a
def scalp(p, sh=None, style='crop'):
    """True where the skin (points of the MAN's skin at rest) lies under hair: give these points the hair colour, then no skin shows through."""
    q = (np.asarray(p)-fl.HO)/fl.HEAD_SIZE; return q[:, 1] > line(np.arctan2(q[:, 0], q[:, 2]-_O[2]), STYLES[style].get('line', 'man'))+.004
def hair(sh, style='crop', seed=1, N=72, M=11):
    """(v, t, n, 'hair', 'head'), 1,500 triangles; `bob` has 2,700, `curls` 2,000."""
    if STYLES[style].get('curl'): M = 15
    k = STYLES[style]; th = np.arange(N+1)*2*np.pi/N-np.pi; R_ = np.random.default_rng(seed); ph = R_.uniform(0, 6.28, 6); Lh = line(th, k.get('line', 'man')); Lh = Lh+(.0022*np.sin(9*th+ph[4])+.0016*np.sin(17*th+ph[5]))*(np.abs(th) < 1.1); cl = R_.normal(size=N); cl = np.r_[cl, cl[0]]*.55+np.r_[cl[1:], cl[:1], cl[1]]*.3; u = np.linspace(0, 1, M)**.9
    lo, hi = np.full(N+1, -1.35), np.full(N+1, 1.5)                 # elevation at which the skin reaches the hairline
    ray = lambda e, t: np.stack([np.sin(t)*np.cos(e), np.sin(e), np.cos(t)*np.cos(e)], -1)
    for _ in range(18): m = (lo+hi)/2; d = ray(m, th); up = _O[1]+d[:, 1]*_hit(d) > Lh; hi = np.where(up, m, hi); lo = np.where(up, lo, m)
    E_ = np.pi/2+(hi-np.pi/2)*u[:, None]; T_ = np.broadcast_to(th, E_.shape); d = ray(E_, T_); r = _hit(d.reshape(-1, 3)).reshape(E_.shape); y = _O[1]+d[..., 1]*r; tp = step(y, .045, .100); h = k['side']+(k['top']-k['side'])*tp
    le = k.get('lean', 0); h = h*(1+le*.45*np.sin(T_)*tp*np.clip(np.cos(E_)*2, 0, 1)); f = np.clip(np.cos(E_)*2.2, 0, 1)
    a = k['n']*(T_+.5*le*u[:, None]+.10*np.sin(3*T_+ph[0])); w = .55*np.sin(a+ph[1])+.30*np.sin(2.1*a+ph[2]+2.5*u[:, None])+.15*np.sin(3.7*a+ph[3]) if not k.get('curl') else np.sin(9*T_+ph[1]+2*u[:, None])*np.sin(u[:, None]*14+ph[2]+1.3*np.sin(3*T_))+.5*np.sin(14*T_+ph[3]-3*u[:, None])*np.sin(u[:, None]*21+ph[4])
    if not k.get('curl'):                                      # single strands: each column a little higher or lower, following the way the hair lies
        sh_ = (T_+le*.35*u[:, None]*np.sign(T_+1e-9)-th[0])/(2*np.pi)*N; w = .55*w+.75*np.interp(sh_ % N, np.arange(N+1), cl)
    edge = 1-step(u, .86, 1.)[:, None]*(0 if k.get('drop') else 1); op = step(np.abs(T_), .45, .85); h = h*(1+k['wave']*w*f)*np.where(np.abs(T_) < (.90 if k.get('drop') else 9), (1-step(u, .90, 1.)[:, None]*(.90-.35*(k['top'] > .012)))*(1-op)+(1-step(u, .86, 1.)[:, None])*op, edge)-.0010*(u[:, None] > .99); P = _O+d*(r+h)[..., None]
    if k.get('drop'):                                          # hanging part: straight down from the widest place, a little inwards at the end
        s_ = np.abs(th); on = step(s_, .98, 1.16); z = np.linspace(0, 1, 7)[1:]; B = P[-1]; c = B-V(0, 0, 0); c[:, 1] = 0; c[:, 2] -= _O[2]; q = length(c); wide = np.interp(s_, [0, 1.0, 1.3, 1.6, 2.2, np.pi], [.075, .076, .083, .092, .098, .100]); rows = []
        for g in z: y1 = B[:, 1]+(-.030-k['drop']*.62-B[:, 1])*g*on; rr = (q+(np.maximum(wide, q)-q)*step(g, 0, .45)*on)*(1-.10*step(g, .6, 1.)*on)*(1+.018*np.sin(k['n']*1.7*th+ph[4])*on); rows.append(np.stack([np.sin(th)*rr, y1, _O[2]+np.cos(th)*rr], 1))
        P = np.concatenate([P, np.stack(rows)])
    P[:, -1] = P[:, 0]; P[0] = P[0].mean(0); G = _grid(P); v = P.reshape(-1, 3); out = []
    def norm(v, t, seam=True):
        c = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); n = np.zeros_like(v); [np.add.at(n, t[:, i], c) for i in range(3)]
        if seam: q = n.reshape(-1, N+1, 3); q[:, 0] += q[:, -1]; q[:, -1] = q[:, 0]; q[0] = q[0].sum(0)
        return unit(n)
    c = np.cross(v[G[:, 1]]-v[G[:, 0]], v[G[:, 2]]-v[G[:, 0]]); ok = length(c) > 1e-10; G = G[ok]; n = norm(v, G)
    if (n*(v-_O)).sum(1).mean() < 0: G = G[:, ::-1]; n = -n
    if k.get('drop'): i = np.arange(len(v)) >= (M-2)*(N+1); g2 = G[i[G].all(1)][:, ::-1]; G = np.concatenate([G, g2+len(v)]); v, n = np.concatenate([v, v-n*.004]), np.concatenate([n, -n]); used = np.unique(G); ix = np.full(len(v), -1); ix[used] = np.arange(len(used)); v, n, G = v[used], n[used], ix[G]
    if k.get('knot'):
        a, b = np.meshgrid(np.linspace(0, np.pi, 8), np.linspace(0, 2*np.pi, 15), indexing='ij'); q = np.stack([np.sin(a)*np.cos(b), np.cos(a), np.sin(a)*np.sin(b)], -1); K_ = V(0, .070, -.112)+q*k['knot']*V(1.05, .95, .85)*(1+.06*np.sin(5*b+4*a))[..., None]; g3 = _grid(K_); v3 = K_.reshape(-1, 3); n3 = q.reshape(-1, 3); c = np.cross(v3[g3[:, 1]]-v3[g3[:, 0]], v3[g3[:, 2]]-v3[g3[:, 0]]); g3 = np.where(((c*n3[g3[:, 0]]).sum(1) < 0)[:, None], g3[:, ::-1], g3)[length(c) > 1e-10]; G = np.concatenate([G, g3+len(v)]); v, n = np.concatenate([v, v3]), np.concatenate([n, n3])
    return sh.face_to(at(v)), G, n, 'hair', 'head'
