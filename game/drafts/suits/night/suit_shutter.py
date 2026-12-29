"""Mantle's cape, second version: the shutter of a shop, carried on one shoulder.   CAST_OUT=<folder> KIT_PARTS=<parts of the kit> python suit_shutter.py
A square housing is bolted behind his left shoulder. Out of it hangs one stiff curtain of eleven slats that ends at the knee in a straight foot bar, wider than the slats. His right side stays free. Rust outside with a narrow and a broad pale band, dark inside.
capeArm is an upright pin in front of his shoulder joint: turned by -90 degrees about y it brings housing and curtain from his back to his outer left side, slats outwards, as a shield. On it one chain of three bones, because a rolling door only bends about level axes: cape1A, cape1B, cape1C. Every slat moves as one piece. No light of its own. Our own design."""
import hero_kit as kit
from hero_kit import *
from suit_stormcoat import skin_
from suit_joints import On
from hero_heads import step_
kit.KIND['shutter'] = (2300, 260)
JA, JB, JC, END = V(.160, 1.480, -.186), V(.164, 1.150, -.202), V(.168, .820, -.218), .497      # where it hangs, bends, bends again, and the lower edge of the foot bar
PIN = V(.194, 1.460, .038)      # so that the inner face of the housing (z -.108) passes the shoulder plate at 14 cm and ends 34 cm beside his middle
N, TOP, LOW = 11, 1.496, .548; PITCH = (TOP-LOW)/N; BAND = SKIN; PALE, OTHER = (3, 6, 7), (1, 8)      # the skin's place in the palette carries the pale bands, as in kit.py; OTHER: slats that came from another door
EDGE_X = lambda i: ((.004, .312), (-.012, .336), (-.028, .360))[0 if i < 4 else 1 if i < 8 else 2]      # he and the door both widen downwards, in two steps
line = lambda y: np.stack([np.interp(-np.asarray(y, float), [-JA[1], -JB[1], -JC[1], -.40], [q[k] for q in (JA, JB, JC, JC+(JC-JB)*1.29)]) for k in (0, 2)], -1)      # middle line of the curtain: x, z at a height
bow = lambda x, c: .020*((x-c)/.18)**2                      # it is bent round him a little
# a slat in section: how far down (1: one pitch), how far out from the middle line, and the colour of the face that begins there
SECT = [(-.16, .0000, UNDER), (.07, .0030, UNDER), (.30, .0100, CLOTH), (.975, .0142, EDGE), (1.010, .0118, UNDER), (1.010, .0035, LINING), (-.16, -.0055, None)]
def chain(F, y):                                               # weights of a whole slat, from the height of its middle
    b, c = step_(-y, -JB[1]-.12, -JB[1]+.12), step_(-y, -JC[1]-.12, -JC[1]+.12); return lambda v: F._row(len(v), {'cape1A': (1-b), 'cape1B': b*(1-c), 'cape1C': b*c})
def slat(F, i):
    x0, x1 = EDGE_X(i); y0 = TOP-PITCH*i; ym = y0-PITCH/2; w = chain(F, ym); xc = line(ym)[0]; skew = i == 8; cap = (.030, .016)[i % 2]; m_ = BAND if i in PALE else ACCENT if i in OTHER else CLOTH
    if skew: x0 -= .024; x1 -= .024                           # one slat was hit and never went back into line
    X = np.array([x0, x0+cap, *np.linspace(x0+cap, x1-cap, 6)[1:-1], x1-cap, x1])
    def at(s, o, x): y = y0-PITCH*s+(np.asarray(x)-xc)*(.016 if skew else 0); z = line(y)[..., 1]; return np.stack([np.asarray(x)+0*y, y, z-o+bow(np.asarray(x), xc)], -1)
    dirt = .13+.17*np.abs(np.sin(X*43+i*2.3)*np.cos(X*89-i*1.1)); G = [at(dirt if j == 2 else s, o, X) for j, (s, o, _) in enumerate(SECT)];      # soot under the lip of the slat above, with an uneven edge
    tilt = lambda a, b: unit(np.cross(np.gradient(G[a], axis=0), G[b]-G[a])); face = []
    for k in range(6): n = tilt(k, k+1); away = V(0, 0, -1) if k < 4 else V(0, -1, -.2) if k == 4 else V(0, 0, 1); face.append(n*np.sign((n*away).sum(-1))[:, None])
    for k in range(6):
        m = SECT[k][2]; a, b = face[k], face[k]
        if k == 1: b = unit(face[1]+face[2])                  # rolled, not folded
        if k == 2: a = unit(face[1]+face[2])
        g, n = np.stack([G[k], G[k+1]]), np.stack([a, b])
        if m == CLOTH:
            for u, v, c in ((0, 2, PLATE), (1, 7, m_), (6, 8, PLATE)): skin_(F, 'cape', g[:, u:v], c, w, n=n[:, u:v].reshape(-1, 3))
        else: skin_(F, 'cape', g, m, w, n=n.reshape(-1, 3))
    for c, d in ((0, -1), (-1, 1)): v = np.stack([g[c] for g in G]); t = np.array([(0, j, j+1) for j in range(1, len(v)-1)]); n = np.tile(V(d, 0, 0), (len(v), 1)); F.put(v, orient(v, t, n), n, UNDER, w, False, True, 'cape')
def orient(v, t, n): q = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); f = (q*n[t[:, 0]]).sum(1) < 0; t = t.copy(); t[f] = t[f][:, ::-1]; return t
def tube(F, name, S_, X, m, w, ends=None, grow=0.):          # a straight housing: the section S_ (z, y) drawn along x, flat faces; ends: colour of its two ends
    S_ = np.asarray(S_, float); c = S_.mean(0); S_ = c+(S_-c)*(1+grow); k = len(S_)
    for i in range(k):
        a, b = S_[i], S_[(i+1) % k]; n2 = np.array([b[1]-a[1], a[0]-b[0]]); n2 /= np.linalg.norm(n2); n2 = n2*np.sign(n2@((a+b)/2-c)); n = np.tile(V(0, n2[1], n2[0]), (2*len(X), 1)); g = np.stack([np.stack([X, 0*X+p[1], 0*X+p[0]], -1) for p in (a, b)]); skin_(F, name, g, m[i] if isinstance(m, (list, tuple)) else m, w, n=n)
    if ends is not None:
        for x, d in ((X[0], -1), (X[-1], 1)): v = np.stack([np.full(k, x), S_[:, 1], S_[:, 0]], -1); t = np.array([(0, j, j+1) for j in range(1, k-1)]); n = np.tile(V(d, 0, 0), (k, 1)); F.put(v, orient(v, t, n), n, ends, w, False, True, name)
def on_slat(i, x, s):                                          # a point on the outer face of slat i: metres along it, share of its height
    y0 = TOP-PITCH*i; xc = line(y0-PITCH/2)[0]; x, s = np.asarray(x, float), np.asarray(s, float); y = y0-PITCH*s+(x-xc)*(.016 if i == 8 else 0); return np.stack([x, y, line(y)[..., 1]-np.interp(s, [q[0] for q in SECT[:4]], [q[1] for q in SECT[:4]])+bow(x, xc)], -1)
def wear(F):                                                   # years in the rain and at doors: a slat that was mended, places where the paint is gone, scratches. All of it moves with its slat
    back = V(0, 0, -1); w = lambda i: chain(F, TOP-PITCH*(i+.5))
    i = 9; L = on_slat(i, [.150, .200, .262], [.54, .60, .66]); plank(F, 'patch', L+back*.0008, back, .058, .0032, w(i), PLATE, e=EDGE, b=.0012, mirror=False, under=False)      # the mended slat
    for x, s_ in ((.158, .30), (.158, .80), (.252, .42), (.252, .92)): c = on_slat(i, x, s_)+back*.0042; r = .0040; a = np.radians(np.arange(6)*60); v = np.vstack([c+back*.0018, c+np.stack([np.cos(a)*r, np.sin(a)*r, 0*a], 1)]); t = np.array([(0, k+1, (k+1) % 6+1) for k in range(6)]); n = unit(v-c+back*.004); F.put(v, orient(v, t, n), n, METAL, w(i), False, True, 'rivet')
    def flake(i, pts, m):                                      # a flat piece with an uneven edge, a hair above the paint
        v = on_slat(i, [q[0] for q in pts], [q[1] for q in pts])+back*.0007; k = len(v); t = np.array([(0, j, j+1) for j in range(1, k-1)]); n = np.tile(back, (k, 1)); F.put(v, orient(v, t, n), n, m, w(i), False, True, 'scar')
    flake(10, [(.330, .97), (.330, .46), (.314, .60), (.300, .55), (.286, .80), (.262, .97)], UNDER); flake(0, [(.040, .97), (.044, .70), (.062, .76), (.080, .62), (.096, .97)], UNDER); flake(6, [(.300, .32), (.318, .36), (.318, .97), (.306, .88), (.296, .66)], UNDER); flake(4, [(.006, .40), (.030, .52), (.024, .74), (.046, .97), (.006, .97)], UNDER)
    for i, a, b in ((1, (.190, .34), (.258, .92)), (1, (.206, .32), (.262, .78)), (2, (.262, .10), (.300, .55)), (5, (.060, .86), (.150, .42)), (7, (.110, .36), (.176, .90)), (7, (.128, .34), (.182, .74)), (3, (.215, .88), (.268, .50))):
        q = np.linspace(a, b, 3); c = on_slat(i, q[:, 0], q[:, 1])+back*.0008; d = unit(c[2]-c[0]); x = np.cross(d, back)*np.array([.0004, .0017, .0003])[:, None]; v = np.vstack([c-x, c+x]); t = np.array([(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)]); n = np.tile(back, (6, 1)); F.put(v, orient(v, t, n), n, UNDER, w(i), False, True, 'scar')
def soot(path):                                                # what the rain does not reach: dirt under the lip of every slat, uneven along it, some slats darker than others. It is written into the shade of the points, so it costs nothing
    raw = bytearray(open(path, 'rb').read()); nv = int(np.frombuffer(raw, '<u4', 1)[0]); a = np.frombuffer(raw, sf.VTX, nv, 16); p = a['p'].astype(float); m = np.isin(a['m'][:, 0], (CLOTH, BAND, ACCENT)) & (a['n'][:, 2] < 0); i = np.clip(((TOP-p[:, 1])/PITCH), 0, N-1e-3); s_ = i % 1; i = i.astype(int); wave = .5+.5*np.sin(p[:, 0]*37+i*2.4)*np.cos(p[:, 0]*91-i*1.7); tone = np.array([.80, .96, .88, 1, .82, .94, 1, .90, .74, .92, .78])[i]
    top_ = np.clip((.34-s_)/.34, 0, 1); a['o'][m] = np.clip(a['o'][m]*(tone*(1-top_*(.38+.34*wave))*(1-.16*wave))[m], 0, 255).astype(np.uint8); open(path, 'wb').write(raw)
def shutter(F):
    on = On.parts(['body', 'helm_mantle', 'shoulders_layered', 'chest_heavy', 'joints_mantle']); chest, arm_ = 'chest', 'capeArm'
    for i in range(N): slat(F, i)
    wear(F)
    # foot bar: heavy, straight, wider than the slats, a grip in the middle, rubber at both ends
    w = chain(F, .52); xc, z = line(.52); x0, x1 = -.058, .402; B = [(z+.012, LOW+.006), (z-.020, LOW+.006), (z-.026, LOW), (z-.026, END+.008), (z-.018, END), (z+.010, END), (z+.016, END+.008), (z+.016, LOW)]; tube(F, 'bar', B, np.array([x0, x1]), PLATE, w, UNDER)
    for a, b in ((x0-.014, x0+.012), (x1-.012, x1+.014)): tube(F, 'bar', B, np.array([a, b]), SOLE, w, SOLE, .14)
    P = np.array([(xc-.050, .528, z-.026), (xc-.044, .520, z-.046), (xc+.044, .520, z-.046), (xc+.050, .528, z-.026)]); plank(F, 'grip', P, V(0, 1, 0), .012, .008, w, METAL, e=METAL, side=METAL, b=.0014, mirror=False)
    # housing behind the left shoulder
    S_ = [(-.146, 1.482), (-.108, 1.564), (-.126, 1.592), (-.198, 1.592), (-.236, 1.562), (-.236, 1.504), (-.218, 1.476)]; h0, h1 = -.022, .374; X = np.array([h0, h1]); tube(F, 'box', S_, X, PLATE, arm_); tube(F, 'box', S_, np.array([.1185, .1255]), UNDER, arm_, None, .012)
    for a, b in ((h0-.010, h0+.003), (h1-.003, h1+.010)): tube(F, 'box', S_, np.array([a, b]), UNDER, arm_, UNDER, .10)
    for x, d in ((h0-.010, -1), (h1+.010, 1)): plank(F, 'axle', np.array([(x+d*.001, 1.522, -.176), (x+d*.001, 1.550, -.176)]), V(d, 0, 0), .028, .007, arm_, METAL, e=METAL, side=METAL, b=.003, mirror=False, under=False)
    # it is held by a yoke over the shoulder and by one plate on the right shoulder blade
    for x, m, wd in ((.150, UNDER, .058), (.150, PLATE, .036)):
        g = np.radians(np.linspace(8, 128, 9)); D = np.stack([0*g, np.sin(g), np.cos(g)], 1); C = np.tile(V(x, 1.470, -.030), (9, 1)); r = np.max([((on.out(C+V(o, 0, 0), D, .26)[0]-C-V(o, 0, 0))*D).sum(1) for o in (-wd*.42, 0, wd*.42)], axis=0); r = np.maximum(r, np.convolve(np.pad(r, 1, mode='edge'), [.3, .4, .3], 'valid')); plank(F, 'yoke', C+D*(r+(.0015 if m == UNDER else .0065))[:, None], D, wd, .0070, chest, m, e=EDGE if m == PLATE else UNDER, b=.0018, mirror=False, under=False)
        if m == PLATE: F.last = (C+D*(r+.0135)[:, None], D)
    y = 1.616; plank(F, 'yoke', np.array([(PIN[0], y, PIN[2]+.030), (PIN[0], y, -.060), (PIN[0], y-.012, -.150)]), V(0, 1, 0), [.046, .042, .064], .0240, arm_, PLATE, e=EDGE, b=.0024, mirror=False); a = np.radians(np.arange(9)*45); c = np.stack([np.cos(a), 0*a, np.sin(a)], 1)      # the arm that swings, and its pin
    for r, y0, y1, w_, m in ((.013, 1.520, y+.001, chest, UNDER), (.016, y+.008, y+.018, arm_, METAL)): q = lambda y: V(PIN[0], y, PIN[2])+c*r; skin_(F, 'pin', np.stack([q(y0), q(y1)]), m, w_, n=np.concatenate([c, c])); v = np.vstack([V(PIN[0], y1, PIN[2]), q(y1)[:-1]]); F.put(v, orient(v, np.array([(0, k+1, (k+1) % 8+1) for k in range(8)]), np.tile(V(0, 1, 0), (9, 1))), np.tile(V(0, 1, 0), (9, 1)), m, w_, False, True, 'pin')
    p, d = F.last; plank(F, 'buckle', np.array([p[0]-V(.026, 0, 0), p[0]+V(.026, 0, 0)]), d[0], .020, .0060, chest, METAL, e=METAL, side=METAL, b=.0016, mirror=False, under=False)
    p, n = on.out(np.array([(-.006, 1.512, 0), (-.052, 1.488, 0), (-.094, 1.458, 0)]), V(0, 0, -1), .4); plank(F, 'yoke', p+V(0, 0, -.001), V(0, 0, -1), [.050, .044, .034], .012, chest, PLATE, e=EDGE, b=.0020, mirror=False, under=False)
def save(F):
    near, far = kit.KIND[F.kind]; share(F); z = float(line(END)[1]); F.sockets = {'tipL': ('cape1C', V(.416, END, z)), 'tipR': ('cape1C', V(-.072, END, z))}; sf.save(F, far=far, skip=('pin', 'grip', 'axle', 'buckle', 'rivet', 'scar', 'patch'), finishes=[('Kit', {})], moves={}); soot(f'{OUT}/{F.id}.bin'); soot(f'{OUT}/{F.id}_far.bin'); n = sum(len(q[1]) for q in F.buf); print(f'{F.id}: {n} triangles of {near}'+('' if n <= near else '   TOO MANY'), flush=True)
if __name__ == '__main__': F = kit.part('shutter', 'cape_shutter', [('capeArm', 'chest', PIN), ('cape1A', 'capeArm', JA), ('cape1B', 'cape1A', JB), ('cape1C', 'cape1B', JC)]); shutter(F); save(F)
