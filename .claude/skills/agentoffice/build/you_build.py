"""Builds the founder's own body: one ordinary man, standing, with full arms, hands with three joints per finger, legs and shoes.

Writes app/assets/people/you.bin and you.json. Usage: python build/you_build.py [--fast] [--head-from cache.pkl]
Same sculpting, painting and packing as people_build.py, and the same first 18 bone numbers where they matter to the shader (head 5, brows 16 and 17).
"""
import sys, os, json, time, pickle, base64, struct
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figure import *
import rig, head as H, hair, clothes, people_build as P, drape as D
from rig import Figure, mesh_normals, oct_, SKIN, CLOTH, HAIR, EYE, PANTS, SHOE, GEAR, CLOTH2, HAND, METAL, CLOTH3
from sculpt import band_mesh, reduce_, grad, fit_to
from head import ss, gs
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
OUT = os.environ.get('PEOPLE_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'assets', 'people'); FAST = '--fast' in sys.argv
EY, ZH = 1.640, .012
for m in (rig, clothes, P): m.EY, m.ZH = EY, ZH                # the head sits at standing height

# ---- the bones. 0 to 17 keep the numbers the shader knows; the rest are what a body needs to walk and to use its hands
FING = ('ind', 'mid', 'rin', 'pin'); BONES = ['root', 'pelvis', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'ind1L', 'ind2L', 'armR', 'foreR', 'handR', 'ind1R', 'ind2R', 'browL', 'browR']
for n in 'LR': BONES += [b+n for f in FING for b in (f+'1', f+'2', f+'3') if b+n not in BONES]+[f'thu{k}{n}' for k in (1, 2, 3)]
BONES += ['clavL', 'clavR', 'twiL', 'twiR']+[b+n for n in 'LR' for b in ('thigh', 'shin', 'foot', 'toe')]; B = {n: i for i, n in enumerate(BONES)}
def parent(b):
    if b in ('root',): return -1
    c, n = b[:-1], b[-1]
    if b in ('pelvis', 'spine', 'chest', 'neck', 'head'): return B[{'pelvis': 'root', 'spine': 'pelvis', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}[b]]
    up = {'brow': 'head', 'clav': 'chest', 'arm': 'clav'+n, 'fore': 'arm'+n, 'twi': 'fore'+n, 'hand': 'fore'+n, 'thigh': 'pelvis', 'shin': 'thigh'+n, 'foot': 'shin'+n, 'toe': 'foot'+n}
    if c in up: return B[up[c]]
    return B['hand'+n] if c[-1] == '1' else B[f'{c[:-1]}{int(c[-1])-1}{n}']
assert len(BONES) == 56

nz = lambda v: v/np.linalg.norm(v)
def rot(ax, a): x, y, z = nz(V(*ax)); c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3)+s*K+(1-c)*K@K
A1, A2 = np.radians(40), np.radians(35); UP, LO = .286, .258
def arm_joints(s): sh = V(s*.182, 1.402, -.034); d = nz(V(s*np.sin(A1), -np.cos(A1), .05)); el = sh+d*UP; e = nz(V(s*np.sin(A2), -np.cos(A2), .26)); return sh, el, el+e*LO, e
def hand_frame(s):                                            # columns: toward the thumb, out of the back of the hand, along the fingers
    f = nz(arm_joints(s)[3]+V(0, 0, .02)); b = nz(V(s*np.cos(A2), np.sin(A2), .10)); b = nz(b-f*(b@f)); t = np.cross(b, f)*s; t = t if t[2] > 0 else -t; return np.stack([t, b, f], 1)

# ---- the hand, in millimetres round the wrist: x to the thumb, y out of the back, z to the fingertips
KN = V((25.5, 2.5, 87), (7.5, 4.8, 90), (-11, 3.2, 85), (-27.5, -.8, 76)); LEN = ((44.5, 26.5, 20), (49, 30.5, 21), (45, 28.5, 21), (34.5, 21, 19)); RAD = ((9.9, 9.0, 8.2, 7.3), (10.1, 9.2, 8.4, 7.5), (9.5, 8.6, 7.9, 7.1), (8.3, 7.5, 6.9, 6.2))
SPLAY = (.095, .015, -.075, -.175); FLEX = (.20, .28, .16)
def finger(i):                                                # knuckle, two joints, tip, and which way its back faces
    a = KN[i]; p = [a]; g = 0.; o = V(np.sin(SPLAY[i]), 0, np.cos(SPLAY[i])); n = []
    for L, f in zip(LEN[i], FLEX): g += f; d = V(o[0]*np.cos(g), -np.sin(g), o[2]*np.cos(g)); n.append(V(o[0]*np.sin(g), np.cos(g), o[2]*np.sin(g))); p.append(p[-1]+d*L)
    return p, n
TH = [V(20, -7, 17), V(41, -15, 50), V(52.5, -18, 79.5), V(59.5, -19.5, 105)]; THB = nz(V(.62, .74, -.25))          # thumb: root, two joints, tip; its nail looks up and outward
def nail_frame(q, e, up): z = nz(e-q); y = nz(up-z*(up@z)); return np.stack([np.cross(y, z), y, z], 1)
NAILS = [(finger(i)[0][2], finger(i)[0][3], finger(i)[1][2], RAD[i][3]) for i in range(4)]+[(TH[2], TH[3], THB, 8.8)]
def hand_field():
    fs = []; pal = []
    for i in range(4):
        (a, b, c, e), n = finger(i); r = RAD[i]; pal.append(cone(V((8, 1, -5, -13)[i], 0, 10), a+V(0, -4.5, -5), 13.5, 11.8-.4*i)); q = lambda k, y, rr: k+n[1]*y
        chain = union(cone(a+V(0, -1, 0), b, r[0]*1.02, r[1]*1.0), cone(b+n[1]*.25, c, r[1]*.985, r[2]*.995), cone(c, e-nz(e-c)*r[3]*.95, r[2]*.98, r[3]), k=1.3)
        pad = union(ellipsoid(c+(e-c)*.56-n[2]*2.0, (r[3]*.95, r[3]*.80, 9.)), ellipsoid(a+(b-a)*.58-n[0]*2.4, (r[0]*.86, r[0]*.74, 15.)), ellipsoid(b+(c-b)*.52-n[1]*1.8, (r[1]*.84, r[1]*.72, 10.)), k=1.5); fs.append(union(chain, pad, k=2.2))
    th = union(cone(TH[0], TH[1], 14.8, 11.9), cone(TH[1], TH[2], 11.5, 10.1), cone(TH[2], TH[3]-nz(TH[3]-TH[2])*8., 9.9, 8.8), ellipsoid(TH[2]+(TH[3]-TH[2])*.60-THB*2.2, (8.8, 7.6, 11.5)), k=2.)
    palm = union(*pal, ellipsoid((21, -12.5, 40), (16.5, 13.5, 30), (0, .34, 0)), ellipsoid((-22, -10.5, 40), (13.5, 13, 34), (0, -.10, 0)), ellipsoid((-1, -6.5, 80), (36, 8.5, 13)), k=13.)
    webs = [ellipsoid((KN[i]+KN[i+1])/2+V(0, -3.5, 13.5), (7.5, 5.0, 9.5)) for i in range(3)]+[union(cone((33, -10, 42), (35, -7, 66), 6., 4.), k=1)]
    kn = [ellipsoid(KN[i]+V(0, 6.6-.7*i, -1), (6.6, 4.4, 8.)) for i in range(4)]; tendon = [cone(V((5, 1.5, -2, -6)[i], 13.2, 14), KN[i]+V(0, 9.0-.8*i, -8), 1.9, 2.5) for i in range(4)]
    wrist = lambda p: (length(p*V(1/1.28, 1/.90, 1)*V(1, 1, 0))-22.5)*.9
    fore = lambda p: np.maximum((length(p*V(1, 1, 0)/V(1.27, .92, 1))-(21.6+np.clip(-p[..., 2:]-18, 0, 90)[..., 0]*.082))*.92, p[..., 2]-22)
    f = union(union(palm, *kn, *tendon, k=6.), th, k=11.); f = union(f, *webs, k=8.)
    for i in range(4): f = union(f, fs[i], k=4.2)
    f = union(f, fore, ellipsoid((-23, 6.5, -9), (6., 7., 9.)), k=17.); f = cut(f, ellipsoid((2, -27.5, 56), (15, 9.5, 27)), 14.); near = [(finger(i)[0], finger(i)[1], RAD[i]) for i in range(4)]
    def g(p):                                                 # creases inside the joints, wrinkles over them, the lines of the palm, nails set into their beds
        d = f(p); h = np.zeros_like(d)
        for (a, b, c, e), n, r in near:
            for (k0, k1, k2, nn, rr, w) in ((a, b, c, n[1], r[1], 1.), (b, c, e, n[2], r[2], .8)):
                q = p-k1; m = nz(nz(k1-k0)+nz(k2-k1)); z = q@m; y = q@nn; x = length(q-z[..., None]*m-y[..., None]*nn); in_ = (np.abs(z) < 11) & (x < rr*1.35) & (np.abs(y) < rr*1.7)
                h -= np.where(in_, w*(.50*gs(z, 1.0)*ss(-1., -5., y)+(.36*gs(z, .85)+.28*gs(np.abs(z)-3.1, .8)+.18*gs(np.abs(z)-5.8, .8))*ss(1., 4.5, y)*gs(x/rr, .75)), 0)
        q = p-TH[2]; m = nz(TH[3]-TH[1]); z = q@m; y = q@THB; h -= np.where(length(q) < 15, (.65*gs(z, 1.)*ss(-1, -5, y)+(.42*gs(z, .85)+.3*gs(np.abs(z)-3.1, .8))*ss(1.5, 5, y)), 0); x, y, z = p[..., 0], p[..., 1], p[..., 2]; pm = ss(-8, -14, y)*(z > 5)*(z < 92)
        h -= pm*(.85*gs(np.hypot(x-34, (z-22)*.80)-39, 1.3)*ss(12, 28, z)+.7*gs(z-73-.010*(x+8)**2+.12*x, 1.2)*ss(20, 10, x)+.6*gs(z-60+.35*(x-20)-.006*(x-20)**2, 1.2)*ss(26, 20, x)*ss(-24, -12, x)); h -= ss(-6, -12, y)*(.6*gs(z+1, 1.)+.4*gs(z+7, 1.))
        for a, e, up, r in NAILS: M = nail_frame(a, e, up); q = (p-e)@M+V(0, 0, 7.3); w = r*.82; X, Z = q[..., 0]/w, q[..., 2]/6.6; rr = np.maximum(np.abs(X)**3+np.abs(np.minimum(Z, 0))**2.6, 0)**(1/3.); on = (length(p-e) < 19) & (q[..., 1] > 0); h += np.where(on, .40*ss(1.0, .86, rr)*(q[..., 2] < 9)-.62*gs(rr-1.10, .10)*(q[..., 2] < 5), 0)
        return d-h
    return g
def hand_tone(p):                                             # .5 plain, higher redder, lower paler, near 0 a nail
    t = np.full(len(p), .50); t -= .13*ss(-4, -12, p[:, 1])*(p[:, 2] > 0)                        # palms are paler
    for i in range(4):
        (a, b, c, e), n = finger(i)
        for k, w, r in ((a+V(0, 9, 0), .07, 12), (b+n[1]*8, .08, 9), (c+n[2]*7, .05, 8), (e, .07, 10)): t += w*gs(length(p-k), r)
    t += .06*gs(length(p-TH[2]-THB*8), 10)+.06*gs(length(p-TH[3]), 11); t -= .07*ss(-10, -60, p[:, 2])
    for a, e, up, r in NAILS: M = nail_frame(a, e, up); q = (p-e)@M+V(0, 0, 7.3); X, Z = q[:, 0]/(r*.82), q[:, 2]/6.6; rr = np.maximum(np.abs(X)**3+np.abs(np.minimum(Z, 0))**2.6, 0)**(1/3.); t = np.where((length(p-e) < 19) & (q[:, 1] > 1.) & (rr < .97) & (q[:, 2] < 8.2), .02, t)
    return np.clip(t, .02, .95)
def hand_weights(p, n):                                       # p in hand millimetres
    W = np.zeros((len(p), len(BONES))); chains = [finger(i)[0] for i in range(4)]+[TH]; names = [*FING, 'thu']; D_ = []
    seg = lambda a, b: (lambda t: length(p-a-t[:, None]*(b-a)))(np.clip(((p-a)@(b-a))/((b-a)@(b-a)), 0, 1))
    for i, c in enumerate(chains): r = RAD[i] if i < 4 else (13, 11, 9.5, 8.5); D_.append(np.min([seg(c[k], c[k+1])-r[min(k, 3)] for k in range(3)], 0))
    D_ = np.stack(D_, 1); D_[:, 4] += 3*ss(30, 18, p[:, 0])+20*ss(8, 0, p[:, 0]); s = np.exp(-(D_-D_.min(1, keepdims=True))/1.6); s /= s.sum(1, keepdims=True)
    for i, c in enumerate(chains):
        nb = [f'{names[i]}{k}{n}' for k in (1, 2, 3)]; e = []
        for k in range(3): pr = c[k-1] if k else (KN[i]+V(0, 0, -30) if i < 4 else V(8, -2, 0)); m = nz(nz(c[k]-pr)+nz(c[k+1]-c[k])); z = (p-c[k])@m; w = ((9., 6.5, 5.) if i < 4 else (17., 9., 6.5))[k]; e.append(ss(-w, w, z-(1.5 if k == 0 and i < 4 else 0)))
        W[:, B[nb[0]]] += s[:, i]*e[0]*(1-e[1]); W[:, B[nb[1]]] += s[:, i]*e[0]*e[1]*(1-e[2]); W[:, B[nb[2]]] += s[:, i]*e[0]*e[1]*e[2]
    W[:, B['hand'+n]] = 1-W.sum(1); f = ss(12, -22, p[:, 2]); W *= (1-f)[:, None]; W[:, B['twi'+n]] = f; return W

def joints():
    J = dict(root=V(0, 0, 0), pelvis=V(0, .955, -.012), spine=V(0, 1.075, -.026), chest=V(0, 1.235, -.036), neck=V(0, 1.472, -.034), head=V(0, 1.568, -.008))
    for n, s in (('L', 1), ('R', -1)):
        sh, el, wr, e = arm_joints(s); M = hand_frame(s); J['clav'+n] = V(s*.030, 1.428, -.012); J['arm'+n], J['fore'+n], J['hand'+n] = sh, el, wr; J['twi'+n] = el+(wr-el)*.5; J['brow'+n] = V(s*.034, EY+.019, ZH+.084)
        for i, f in enumerate([*[finger(i)[0] for i in range(4)], TH]):
            for k in range(3): J[f'{(*FING, "thu")[i]}{k+1}{n}'] = wr+M@(f[k]/1000)
        J['thigh'+n], J['shin'+n], J['foot'+n], J['toe'+n] = V(s*.092, .915, -.008), V(s*.108, .500, .006), V(s*.114, .088, -.034), V(s*.126, .028, .098)
    return J

# ---- the bare body under the clothes, and its weights from Blender's heat solver
def torso(J):
    q = [ellipsoid((0, 1.255, -.024), (.148, .200, .104)), ellipsoid((0, 1.085, -.012), (.136, .130, .094)), ellipsoid((0, .955, -.016), (.156, .110, .106)), cone((-.140, 1.385, -.040), (.140, 1.385, -.040), .050)]
    for s in (1, -1): q += [ellipsoid((s*.070, 1.318, .046), (.074, .056, .036), (0, s*.22, s*.12)), ellipsoid((s*.098, 1.265, -.062), (.062, .125, .046)), cone((s*.030, 1.492, -.046), (s*.168, 1.418, -.044), .036, .028), ellipsoid((s*.068, .895, -.066), (.078, .086, .066)), ellipsoid((s*.196, 1.378, -.034), (.046, .072, .053), (0, 0, s*.45))]
    return union(*q, k=.055)
def legs(J):
    q = []
    for n, s in (('L', 1), ('R', -1)): h, k, a = J['thigh'+n], J['shin'+n], J['foot'+n]; q.append(union(cone(h+V(s*.002, .02, 0), k, .087, .057), ellipsoid(h+(k-h)*.40+V(0, 0, .018), (.070, .15, .070)), cone(k, a, .054, .039), ellipsoid(k+(a-k)*.30+V(0, 0, -.022), (.046, .105, .044)), k=.03))
    return lambda p: np.minimum(q[0](p), q[1](p))
def arm(J, n): sh, el, wr = J['arm'+n], J['fore'+n], J['hand'+n]; m = el+(wr-el)*.28; return union(cone(sh, el, .0455, .0350), ellipsoid(sh+(el-sh)*.52+V(0, 0, .010), (.036, .085, .036), (0, 0, .7*(1 if n == 'L' else -1))), cone(el, m, .0350, .0372), cone(m, wr, .0368, .0258), k=.03)
def bare(J): t, l, a, b = torso(J), legs(J), arm(J, 'L'), arm(J, 'R'); nk = cone((0, 1.40, -.036), (0, 1.60, -.020), .060, .056); return lambda p: smin(smin(smin(t(p), l(p), .045), np.minimum(a(p), b(p)), .026), nk(p), .035)
def heat(J):
    """Bone weights over the bare body, solved as heat in Blender; the clothes take them over from the nearest skin."""
    import bpy
    f = bare(J); v, t = band_mesh(f, (-.62, .05, -.24), (.62, 1.66, .24), .012, lip=1.5); v, t = reduce_(v, t, 9000); Z = D.Z
    me = bpy.data.meshes.new('b'); me.from_pydata(Z(v).tolist(), [], t.tolist()); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); ar = bpy.data.armatures.new('a'); ao = bpy.data.objects.new('a', ar); bpy.context.scene.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    end = dict(pelvis=J['spine'], spine=J['chest'], chest=V(0, 1.44, -.036), neck=J['head'], head=V(0, 1.66, 0))
    for n in 'LR': end.update({'clav'+n: J['arm'+n], 'arm'+n: J['fore'+n], 'fore'+n: J['twi'+n], 'twi'+n: J['hand'+n], 'thigh'+n: J['shin'+n], 'shin'+n: J['foot'+n]})
    for b, e in end.items(): eb = ar.edit_bones.new(b); eb.head = Z(J[b][None])[0].tolist(); eb.tail = Z(e[None])[0].tolist()
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); W = np.zeros((len(v), len(BONES))); G = {g.index: B[g.name] for g in ob.vertex_groups}
    for i, q in enumerate(ob.data.vertices):
        for g in q.groups: W[i, G[g.group]] = g.weight
    bad = W.sum(1) < 1e-4; print(' heat: unweighted', int(bad.sum()), 'of', len(v), flush=True); assert bad.mean() < .02, 'heat solver failed'
    W[bad] = W[~bad][cKDTree(v[~bad]).query(v[bad])[1]]; W /= W.sum(1, keepdims=True); bpy.data.objects.remove(ob); bpy.data.objects.remove(ao)
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); c = np.zeros(len(v)); np.add.at(c, e[:, 0], 1)
    for _ in range(3): a = np.zeros_like(W); np.add.at(a, e[:, 0], W[e[:, 1]]); W = W*.5+a/c[:, None]*.5
    for s, n in ((1, 'L'), (-1, 'R')): W[v[:, 0]*s < -.03, B['thigh'+n]] *= 0                       # nothing of one leg on the other
    W /= W.sum(1, keepdims=True); K = cKDTree(v)
    def at(q, k=10): d, i = K.query(q, k=k); w = 1/(d+.004)**2; w /= w.sum(1, keepdims=True); return (W[i]*w[..., None]).sum(1)
    return at

# ---- parts
def part(fig, v, t, n, mat, W, uv=None, fp=True, **k):
    """W: weights or one bone's name. fp: seen by its owner in first person."""
    fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); fl = (fn*n[t[:, 0]]).sum(1) < 0; t = t.copy(); t[fl] = t[fl][:, ::-1]
    if isinstance(W, str): w = np.zeros((len(v), len(BONES))); w[:, B[W]] = 1; W = w
    fig.add(v, t, n, mat, W, np.stack([v[:, 0]+.65, v[:, 1]*.6], 1)/1.3 if uv is None else uv, **k); fig.parts[-1]['fp'] = fp
def solid(fig, f, lo, hi, h, target, mat, W, **k): v, t = band_mesh(f, lo, hi, h, lip=1.7); v, t = reduce_(v, t, target); v = fit_to(f, v, h*.4); part(fig, v, t, grad(f, v, h*.4), mat, W(v) if callable(W) else W, **k); return v
def hands(fig, J, at):
    g = hand_field()
    for n, s in (('L', 1), ('R', -1)):
        wr = J['hand'+n]; M = hand_frame(s); a = arm(J, n); wo = lambda p: wr+(p/1000)@M.T
        def f(p): z = p[..., 2]; k = ss(-22, -120, z); near = z > -122; d = a(wo(p))*1000; e = d.copy(); e[near] = g(p[near])*(1-k[near])+d[near]*k[near]; return e
        cutoff = J['arm'+n]+(J['fore'+n]-J['arm'+n])*.42; end = (cutoff-wr)@M*1000; lo, hi = np.minimum(V(-75, -75, -330), end-66), np.maximum(V(85, 60, 192), end+66); ax = nz(J['fore'+n]-J['arm'+n]); h = 2.3 if FAST else 1.5; v, t = band_mesh(f, lo-V(0, 0, 0), hi, h, lip=1.5); X = v
        tip = np.min([length(v-e) for _, e, _, _ in NAILS], 0); size = np.where(v[:, 2] > 0, 4.4, 12.); size = size+(2.0-size)*ss(17, 10, tip); size = np.where((v[:, 2] > -40) & (v[:, 2] <= 0), 4.4+ss(0, -40, v[:, 2])*7, size)
        keep = ((wo(v)-cutoff)@ax > 0)[t].all(1); t = t[keep]; u = np.unique(t); m = np.zeros(len(v), int); m[u] = np.arange(len(u)); v, t, size = v[u], m[t], size[u]; v, t = reduce_(v, t, 3500 if FAST else 5400, size); v = fit_to(f, v, .5); nn = grad(f, v, .55); w = wo(v); W1 = hand_weights(v, n); W2 = at(w); k = ss(-30, -70, v[:, 2])[:, None]
        L = (w-J['fore'+n])@nz(J['hand'+n]-J['fore'+n])/LO; tw = ss(.12, .92, L); W3 = np.zeros_like(W1); W3[:, B['fore'+n]] = 1-tw; W3[:, B['twi'+n]] = tw; up = ss(.10, -.02, L)[:, None]; W2 = W3*(1-up)+W2*up; W = W1*(1-k)+W2*k
        part(fig, w, t, nn@M.T, HAND, W/W.sum(1, keepdims=True), tone=hand_tone(v)); print(' hand', n, len(v), 'verts', len(t), 'tris', flush=True)
def edge_loops(v, f): return [l for l in clothes.loops(f) if len(l) > 12]
def smooth_edges(v, L, it=10):
    for l in L:
        for _ in range(it): p = v[l]; v[l] = p*.5+(np.roll(p, 1, 0)+np.roll(p, -1, 0))*.25
    return v
def hem(fig, v, l, into, depth, mat, at, th=.0024, fp=True):
    """Turns an open edge into a real hem: over the lip and a little way back inside. into: which way the inside runs."""
    p = v[l]; c = p.mean(0); into = nz(V(*into)); o = p-c; o -= (o@into)[:, None]*into; o /= length(o)[:, None]; m = len(l); rows = np.stack([p+o*.0006, p-into*.0016-o*th*.5, p-o*th+into*.001, p-o*th*1.5+into*depth*.4, p-o*th*2.2+into*depth], 1); I = np.arange(m*5).reshape(m, 5); K = np.roll(I, -1, 0); a, b, d, e = I[:, :-1].ravel(), K[:, :-1].ravel(), K[:, 1:].ravel(), I[:, 1:].ravel(); t = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, e], 1)]); q = rows.reshape(-1, 3); n = mesh_normals(q, t); tst = (n.reshape(m, 5, 3)[:, 4]*o).sum() > 0
    if tst: n = -n
    s = np.r_[0, np.cumsum(length(np.diff(p, axis=0)))]; uv = np.stack([np.repeat(s, 5)+.2, np.tile(np.arange(5)*.004, m)+.3], 1)/1.3; part(fig, q, t, n, mat, at(np.repeat(p, 5, 0)), uv, fp=fp, tone=.47)
def clip(v, n, t, G):
    """Cuts a mesh along exact lines: everything where one of the rows of G is above 0 goes. The new edges are smooth, whatever the triangles are like."""
    G = [np.where(np.abs(g) < .0012, 0, g) for g in G]
    for i in range(len(G)):
        g = G[i]; T, new, X = [], {}, []
        def mid(a, b):
            key = (min(a, b), max(a, b))
            if key not in new: a, b = key; k = g[a]/(g[a]-g[b]); new[key] = len(g)+len(X); X.append((a, b, k))
            return new[key]
        for q in t.tolist():
            o = [g[x] > 0 for x in q]; c = sum(o)
            if c == 0: T.append(q)
            elif c < 3:
                j = o.index(True) if c == 1 else o.index(False); a, b, d = q[j], q[(j+1) % 3], q[(j+2) % 3]
                if c == 1: e, f = (b if g[b] == 0 else mid(a, b)), (d if g[d] == 0 else mid(a, d)); T += [x for x in ([e, b, d], [e, d, f]) if len(set(x)) == 3]
                elif g[a] < 0: T.append([a, mid(a, b), mid(a, d)])
        if X: a, b, k = (np.array(x) for x in zip(*X)); k = k[:, None]; v = np.concatenate([v, v[a]*(1-k)+v[b]*k]); n = np.concatenate([n, n[a]*(1-k)+n[b]*k]); G = [np.concatenate([h, h[a]*(1-k[:, 0])+h[b]*k[:, 0]]) for h in G]
        t = np.array(T)
    u = np.unique(t); m = np.zeros(len(v), int); m[u] = np.arange(len(u)); n = n[u]; return v[u], n/length(n)[:, None], m[t]
def biggest(v, n, t):                                         # the garment itself, without scraps the cuts left lying about
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    m = len(v); a = np.concatenate([t[:, 0], t[:, 1]]); b = np.concatenate([t[:, 1], t[:, 2]]); _, l = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (m, m)), False); t = t[l[t[:, 0]] == np.bincount(l[t[:, 0]]).argmax()]; u = np.unique(t); q = np.zeros(m, int); q[u] = np.arange(len(u)); return v[u], n[u], q[t]
def cloth(fig, shell, body, lo, hi, step, out, cuts, pins, mat, at, uvs, target, frames, after=None, **k):
    """A garment: a loose shell, cut open, let go in the cloth solver, thinned out and packed. uvs: list of (chart uv, distance) functions."""
    v, f = D.quads(shell, lo, hi, step); cen = v[f].mean(1); v, f = D.prune(v, f[~out(cen)]); L = edge_loops(v, f); v = smooth_edges(v, L, 6); pin = pins(v, L); G = np.stack(cuts(v), 1); hull = band_mesh(body, V(*lo)-.02, V(*hi)+.02, .011, lip=1.5); hull = reduce_(*hull, 9000)
    v = D.smooth(D.drape(v, f, pin, hull, frames=frames, **k), f, 4, .5); v = smooth_edges(v, L); v = v if after is None else after(v); t = np.concatenate([f[:, [0, 1, 2]], f[f[:, 2] != f[:, 3]][:, [0, 2, 3]]]); n = mesh_normals(v, t)
    v2, t2 = reduce_(v, t, target); ds, ix = cKDTree(v).query(v2, k=4); w = 1/(ds+1e-4)**2; w = (w/w.sum(1, keepdims=True))[..., None]; v2, n2, t2 = clip(v2, (n[ix]*w).sum(1), t2, list((G[ix]*w).sum(1).T)); v2, n2, t2 = biggest(v2, n2, t2); L = edge_loops(v2, t2); v2 = smooth_edges(v2, L, 2)
    al = [u(v2) for u in uvs]; cl = np.stack([a[1] for a in al]).argmin(0); c = cl[t2]; kk = np.where(c[:, 1] == c[:, 2], c[:, 1], c[:, 0]); keep, nv, nu = {}, [], []; T = np.empty_like(t2)
    for i in range(len(t2)):
        q = al[kk[i]][0][t2[i]].copy(); p = al[kk[i]][2]; q[:, 0] -= np.round((q[:, 0]-q[0, 0])/p)*p
        for j in range(3):
            key = (t2[i, j], kk[i], round(q[j, 0]*2000))
            if key not in keep: keep[key] = len(nv); nv.append(t2[i, j]); nu.append(q[j])
            T[i, j] = keep[key]
    return v2, n2, np.array(nv), T, np.array(nu)/1.3, L
def round_uv(a, b, r, off=0.):                                # metres round and along a limb
    a, b = V(*a), V(*b); d = nz(b-a); u = np.cross(d, V(0, 0, 1)); u = nz(u); w = np.cross(d, u); Ld = np.linalg.norm(b-a)
    def f(v): g = v-a; t = g@d; q = g-t[:, None]*d; return np.stack([np.arctan2(q@w, q@u)*r+.65, .05+off+t], 1), length(q)+np.maximum(0, np.maximum(-t, t-Ld))*1.3, 2*np.pi*r
    return f
def band(fig, v, L, h=.017):
    """The ribbed neckband. It starts from the edge the cloth really has, so there is never a gap."""
    l = max((q for q in L if v[q][:, 1].mean() > 1.42), key=len); p = v[l]; a = np.arctan2(p[:, 0], p[:, 2]+.034); o = np.argsort(a); th = np.linspace(-np.pi, np.pi, 64, endpoint=False); r = np.hypot(p[:, 0], p[:, 2]+.034); f = lambda q: gaussian_filter1d(np.interp(th, a[o], q[o], period=2*np.pi), 1.6, mode='wrap'); R, Y = f(r), f(p[:, 1])
    rows = []
    for u, out_, up in ((0, .0030, -.0075), (.12, .0052, -.0040), (.40, .0050, .0025), (.75, .0030, .0100), (1., .0004, h-.004)):
        y = Y+up; full = np.maximum(clothes.neck_r(th, y)+.0045, R-.0065*u-.55*np.maximum(up, 0)); rad = full+out_*(1-.5*u); rows.append(np.stack([rad*np.sin(th), y, -.034+rad*np.cos(th)], 1))
    clothes.lay(fig, np.stack(rows, 1), .0034, CLOTH, SEAT, 'body', True)
def shirt(fig, J, F, S, place, at):
    clothes.FIT['g'] = lambda p: F.field((p-V(0, EY, ZH))/S*1000); bb, ts = bare(J), trouser_shell(J); body = lambda p: np.minimum(bb(p), ts(p)-.004); t_, a_, b_ = torso(J), arm(J, 'L'), arm(J, 'R'); yk = 1.478; ta = np.linspace(-np.pi, np.pi, 72); line = lambda a: yk-.031*np.cos(a)+clothes.SIDE*np.sin(a)**2; tr = clothes.neck_r(ta, line(ta)); an_ = lambda p: np.arctan2(p[..., 0], p[..., 2]+.034)
    nk = lambda p: np.hypot(p[..., 0], p[..., 2]+.034)-np.interp(an_(p), ta, tr)-.0095
    def folds(p):                                             # where a T-shirt really creases: from the armpits, round the waist, down to the hem
        x, y, z = p[..., 0], p[..., 1], p[..., 2]+.034; a = np.arctan2(x, z); d = 0*x; f = ss(-.02, .05, z); ax = np.abs(x); sg = np.where(x > 0, 1., .8)
        for y0, sl, w, h, e in ((1.315, .55, .011, .0042, .020), (1.275, .85, .013, .0050, .035), (1.225, 1.25, .014, .0036, .060)):       # front and back, falling from the armpit
            q = y-(y0+sl*(ax-.175)+.012*np.sin(x*19+y0*40)); d = d+sg*h*gs(q/w, 1)*ss(e, e+.05, ax)*ss(.235, .185, ax)*(.55+.45*f)
        for y0, h, ph in ((1.125, .0034, .4), (1.072, .0044, 2.1), (1.022, .0050, 4.2), (.968, .0036, 1.2)):                                       # the soft rolls round the waist, deepest at the sides and the small of the back
            q = y-(y0+.013*np.sin(a*2+ph)+.006*np.sin(a*5+ph*2)); d = d+h*gs(q/.014, 1)*(.25+.75*np.abs(np.sin(a+.35*np.sin(ph)))**2+.35*(1-f))*(.6+.4*np.sin(a*3+ph))
        for x0, x1, h, w in ((.092, .030, .0050, .017), (-.078, -.018, .0042, .015), (.128, .098, .0030, .013)):                                  # long soft ones down the back, from the shoulder blades to the small of the back
            u = np.clip((1.36-y)/.30, 0, 1); d = d+h*gs((x-(x0+(x1-x0)*u+.006*np.sin(u*5+x0*40)))/w, 1)*np.sin(np.pi*np.clip((1.385-y)/.33, 0, 1))**.8*(1-f)
        k = ss(1.10, .88, y); return d+k*(.0048*np.sin(a*5+.8+2.2*y)+.0030*np.sin(a*9+1.7))+.0016*np.sin(x*31+y*22)*np.sin(y*27-z*19)
    def shell(p):
        y = p[..., 1]; ez = .010+.012*ss(1.36, 1.16, y)-.003*ss(1.08, .92, y)+.012*gs((y-1.045)/.085, 1)+.0065*gs((y-1.275)/.085, 1)*ss(.02, -.06, p[..., 2]+.034); d = smin(smin(t_(p), legs_(p), .05)-ez, nk(p)-.008, .035)
        d = d-folds(p)*1.05
        for n, q in (('L', a_), ('R', b_)): ax_ = nz(J['fore'+n]-J['arm'+n]); g = p-J['arm'+n]; u = g@ax_; w = g-u[..., None]*ax_; an = np.arctan2(w[..., 2], w[..., 0]*(1 if n == 'L' else -1)); uu = np.clip(u/UP, 0, 1); d = smin(d, q(p)-.010-.017*uu-ss(.02, .07, u)*(.0032*np.sin(u*105+2.2*np.sin(an+.6))*(.5-.5*np.sin(an))+.0035*uu*np.sin(an*3+1)), .035)
        return smin(d, ts(p)-.013-.004*ss(1.0, .90, y), .03)
    legs_ = legs(J); cut_ = .60; along = lambda c, n: (c-J['arm'+n])@nz(J['fore'+n]-J['arm'+n])
    hemy = lambda c: .876+.010*np.clip(c[:, 2]/.1, -1, 1)-.008*np.cos(2*an_(c)); above = lambda c: c[:, 1]-line(an_(c))+.007-.45*np.maximum(np.hypot(c[:, 0], c[:, 2]+.034)-np.interp(an_(c), ta, tr)-.017, 0); arm_ = lambda c, s=1: (c[:, 0]*s > .20) & (c[:, 1] > 1.12)
    def out(c):                                               # cut a little generously here, exactly after the cloth has settled
        o = (c[:, 1] < hemy(c)-.022) | ((above(c) > .018) & (np.abs(c[:, 0]) < .13))
        for n in 'LR': o |= (along(c, n) > UP*cut_+.022) & arm_(c, 1 if n == 'L' else -1)
        return o
    def cuts(v): return [hemy(v)-v[:, 1], np.where(np.abs(v[:, 0]) < .13, above(v), -1.)]+[np.where(arm_(v, q), along(v, n)-UP*cut_, -1.) for n, q in (('L', 1), ('R', -1))]
    def pins(v, L):
        p = np.zeros(len(v)); p = np.maximum(p, .9*ss(1.425, 1.455, v[:, 1]))
        for l in L: p[l] = np.maximum(p[l], 1. if v[l][:, 1].mean() > 1.44 else .0)
        for n in 'LR': d = nz(J['fore'+n]-J['arm'+n]); u = (v-J['arm'+n])@d/UP; p = np.maximum(p, .12*ss(cut_-.12, cut_-.02, u)*arm_(v, 1 if n == 'L' else -1))
        return np.maximum(p, .05*ss(.90, .87, v[:, 1]))
    tu = lambda v: (np.stack([np.arctan2(v[:, 0], v[:, 2]+.035)*.155+.65, v[:, 1]*.72], 1), np.where(np.abs(v[:, 0]) > .215, 1., 0.03+ss(.165, .215, np.abs(v[:, 0]))*.05*ss(1.25, 1.33, v[:, 1])), 2*np.pi*.155)
    uvs = [tu]+[round_uv(J['arm'+n], J['fore'+n], .058, .3) for n in 'LR']; v, n, nv, T, uv, L = cloth(fig, shell, body, (-.46, .82, -.24), (.46, 1.56, .24), .0105 if FAST else .0085, out, cuts, pins, CLOTH, at, uvs, 6200, 8 if FAST else 16, grow=.012, bend=6., stiff=22., quality=4 if FAST else 7)
    W = at(v); top = (v[nv][T].mean(1)[:, 1] > 1.425) & (np.abs(v[nv][T].mean(1)[:, 0]) < .115)
    for k, fp in ((~top, True), (top, False)): u, i = np.unique(T[k], return_inverse=True); part(fig, v[nv[u]], i.reshape(-1, 3), n[nv[u]], CLOTH, W[nv[u]], uv[u], fp=fp)
    k = len(fig.parts); band(fig, v, L); clothes.yoke(fig, SEAT, body, CLOTH, yk, .069, .031)
    for q in fig.parts[k:]: q['W'] = at(q['v']); q['fp'] = False
    for l in L:
        c = v[l].mean(0)
        if c[1] > 1.44: continue
        hem(fig, v, l, (0, 1, 0) if c[1] < 1.0 else nz(J['armL' if c[0] > 0 else 'armR']-J['foreL' if c[0] > 0 else 'foreR']), .05, CLOTH, at)
def trouser_shell(J):
    t_ = torso(J); q = []
    for n, s in (('L', 1), ('R', -1)): h, k, a = J['thigh'+n], J['shin'+n], J['foot'+n]; q.append(union(cone(h+V(s*.004, .01, -.002), k+V(0, 0, -.002), .097, .069), cone(k+V(0, 0, -.002), a+V(0, -.02, -.012), .069, .063), k=.03))
    legs2 = lambda p: smin(q[0](p), q[1](p), .012); hip = lambda p: np.maximum(t_(p)-.008, p[..., 1]-1.04); return lambda p: smin(hip(p), legs2(p), .040)
def trousers(fig, J, at):
    l = legs(J); t_ = torso(J); heel = [cone(J['foot'+n]+V(0, .07, -.006), J['foot'+n]+V(0, -.08, -.010), .046, .053) for n in 'LR']; body = lambda p: np.minimum(smin(t_(p), l(p), .045), np.minimum(heel[0](p), heel[1](p))); shell = trouser_shell(J); hemy = lambda c: .090+.010*np.clip((c[:, 2]+.034)/.07, -1, 1); out = lambda c: (c[:, 1] > 1.005) | (c[:, 1] < hemy(c)-.022); cuts = lambda v: [hemy(v)-v[:, 1]]
    def after(v): k = ss(.875, .905, v[:, 1]); return v-grad(shell, v, .003)*(np.maximum(shell(v)+.0035, 0)*k)[:, None]          # stays under the shirt
    def pins(v, L): return np.maximum(ss(.93, .99, v[:, 1]), .15*ss(.13, .10, v[:, 1]))
    uvs = [round_uv(J['thigh'+n]+V(0, .12, 0), J['foot'+n]+V(0, -.09, 0), .075) for n in 'LR']; v, n, nv, T, uv, L = cloth(fig, shell, body, (-.27, .02, -.22), (.27, 1.06, .20), .0135 if FAST else .0105, out, cuts, pins, PANTS, at, uvs, 6000, 14 if FAST else 30, after=after, grow=.040, bend=5., stiff=18., quality=4 if FAST else 7, selfhit=False)
    W = at(v); part(fig, v[nv], T, n[nv], PANTS, W[nv], uv)
    for l in L:
        if v[l][:, 1].mean() < .2: hem(fig, v, l, (0, 1, 0), .045, PANTS, at, .003)
SEAT = {n: V(0, 0, 0) for n in rig.BONES}; SEAT.update({n: V(.1*i, 1, 0) for i, n in enumerate(rig.BONES)})          # clothes.py asks for seated joints only to make weights we replace
def shoes(fig, J):
    for n, s in (('L', 1), ('R', -1)):
        a, b = J['foot'+n], J['toe'+n]; d = nz((b-a)*V(1, 0, 1)); R = np.stack([np.cross(V(0, 1, 0), d)*s, V(0, 1, 0), d], 1); o = V(a[0], 0, a[2])+d*.0      # x to the outside, z to the toe, from under the ankle
        wo = lambda p: o+p@R.T; lo_ = lambda f: (lambda p: f(p)); W = lambda v: (lambda w: (lambda t: (w.__setitem__((slice(None), B['foot'+n]), 1-t), w.__setitem__((slice(None), B['toe'+n]), t), w)[2])(ss(.105, .150, v[:, 2]+.10*np.maximum(v[:, 1]-.03, 0))))(np.zeros((len(v), len(BONES))))
        mid = lambda z: .004*np.sin(np.clip((z+.06)/.25, 0, 1)*np.pi)*1.5
        shape = lambda p, g=0.: (lambda z, x: (length(np.stack([np.maximum(np.abs(x)-(np.interp(z, [-.07, -.04, .03, .10, .14, .185, .205], [.012, .024, .027, .036, .036, .022, .008])+g), 0), np.maximum(np.maximum(z-.190-g, -.060-g-z), 0)], -1))-.012))(p[..., 2], p[..., 0]-np.interp(p[..., 2], [-.07, .05, .12, .20], [0, .004, .004, -.006]))
        spring = lambda z: .020*np.clip((z-.10)/.10, 0, 1)**2
        sole = lambda p: (lambda y: smin_max(shape(p, .003+.002*np.sin(y*300)), np.maximum(y-.0265-.007*ss(.02, -.05, p[..., 2]), .001-y), .006))(p[..., 1]-spring(p[..., 2]))
        top = lambda z: np.interp(z, [-.07, -.045, 0., .045, .085, .13, .17, .20], [.092, .094, .088, .090, .076, .060, .050, .030])
        upper0 = union(ellipsoid((0, .050, -.030), (.036, .056, .040)), cone((0, .066, -.012), (.002, .050, .075), .036, .034), ellipsoid((.003, .034, .110), (.046, .036, .055), (.10, 0, 0)), ellipsoid((.000, .033, .160), (.040, .030, .044), (.05, 0, 0)), k=.030)
        upper = lambda p: np.maximum(smin(upper0(p-np.stack([0*p[..., 0], spring(p[..., 2])*.7, 0*p[..., 0]], -1)), shape(p, -.004)*1.+np.maximum(p[..., 1]-.045, 0)*2., .012), .018-p[..., 1])
        open_ = lambda p: cone((0, .118, -.026), (0, .118, .030), .034, .028)(p); body = cut(upper, open_, .010)
        def emit(f, box, h, k, mat, **kw): v, t = band_mesh(f, *box, h, lip=1.7); v, t = reduce_(v, t, k); v = fit_to(f, v, h*.4); part(fig, wo(v), t, grad(f, v, h*.4)@R.T, mat, W(v), np.stack([v[:, 0]+v[:, 1]+.3, v[:, 2]+.3], 1)/1.3, **kw)
        emit(body, ((-.065, .010, -.085), (.065, .125, .225)), .0036, 1500, SHOE, tone=.5); emit(sole, ((-.070, -.004, -.090), (.070, .062, .225)), .0036, 900, CLOTH3)
        sock = cone((0, .060, -.020), (0, .150, -.012), .0345, .0345); emit(both(sock, lambda p: np.maximum(p[..., 1]-.145, .060-p[..., 1]), .004), ((-.05, .05, -.08), (.05, .155, .02)), .006, 220, CLOTH2)
        tongue = both(grow(upper, .0022), lambda p: np.maximum(np.abs(p[..., 0])-.0165, np.maximum(p[..., 2]-.098, .018-p[..., 2])), .004); emit(union(tongue, rbox((0, .098, .020), (.0165, .016, .004), .0035, (-.45, 0, 0)), k=.008), ((-.03, .03, .0), (.03, .13, .11)), .0034, 300, SHOE, tone=.44)
        for i, z in enumerate((.036, .053, .070, .086)):          # laces, resting on the upper
            x = np.linspace(-1, 1, 9)*(.0215-.001*i); q = np.stack([x, np.full(9, .16), z+.004*(1 if i % 2 else -1)*x/.02], 1)
            for _ in range(26): q[:, 1] -= np.clip(upper(q)*.8, -.01, .01)
            q[:, 1] += .0045-.0035*(np.abs(x)/.0215)**4; v, t, nn = tube(q, .0026, 6); part(fig, wo(v), t, nn@R.T, CLOTH2, W(v), tone=.55)
        for sx in (1, -1):                                        # and the bow
            c = V(0, .16, .032); 
            for _ in range(26): c[1] -= float(np.clip(upper(c[None])*.8, -.01, .01)[0])
            th = np.linspace(0, 1, 11); q = c+V(0, .006, 0)+np.stack([sx*(.004+.024*np.sin(np.pi*th*.95)), .005*np.sin(np.pi*th)-.007*th*np.sin(np.pi*th), .006*np.cos(2*np.pi*th)-.004], 1); v, t, nn = tube(q, .0022, 6); part(fig, wo(v), t, nn@R.T, CLOTH2, W(v), tone=.55)
def smin_max(a, b, k): return -smin(-a, -b, k)
def watch(fig, J):
    n = 'L'; wr = J['hand'+n]; M = hand_frame(1); w = lambda p: wr+(p/1000)@M.T; a = np.linspace(0, 2*np.pi, 40, endpoint=False); f = hand_field(); rows = []; tw = 'twi'+n
    def reach(z):                                             # how far the wrist reaches at z, all round
        q = np.linspace(14, 44, 121); d = np.stack([np.sin(a), np.cos(a), 0*a], 1); k = (f(d[:, None]*q[None, :, None]+V(0, 0, z)) > 0).argmax(1); return gaussian_filter1d(q[k], 1.2, mode='wrap')
    ring = np.maximum(reach(-21), np.maximum(reach(-28), reach(-14))-.6); o = np.stack([np.sin(a), np.cos(a), 0*a], 1)
    for dz, up in ((-9, -1.5), (-9, 1.5), (-8, 2.2), (0, 2.5), (8, 2.2), (9, 1.5), (9, -1.5)): rows.append(o*(np.maximum(reach(-21+dz*.95), ring-1.6)+up+.35)[:, None]+V(0, 0, -21+dz*.95))
    g = np.stack(rows, 1); m, k = g.shape[:2]; I = np.arange(m*k).reshape(m, k); K = np.roll(I, -1, 0); t = np.concatenate([np.stack([I[:, :-1].ravel(), K[:, :-1].ravel(), K[:, 1:].ravel()], 1), np.stack([I[:, :-1].ravel(), K[:, 1:].ravel(), I[:, 1:].ravel()], 1)]); v = g.reshape(-1, 3); nn = mesh_normals(v, t); nn *= np.sign((nn*np.repeat(o, k, 0)).sum()); part(fig, w(v), t, nn@M.T, GEAR, tw)
    y = ring[0]+1.; c = V(0, y, -21); L = clothes.lathe(c-V(0, 2, 0), c+V(0, 7.6, 0), [(0, 16.), (.12, 18.2), (.72, 18.6), (.90, 17.6), (.94, 15.8), (.90, 15.2)], 28); L = L.reshape(-1, 3); k = 6; I = np.arange(28*k).reshape(28, k); K = np.roll(I, -1, 0); t = np.concatenate([np.stack([I[:, :-1].ravel(), K[:, :-1].ravel(), K[:, 1:].ravel()], 1), np.stack([I[:, :-1].ravel(), K[:, 1:].ravel(), I[:, 1:].ravel()], 1)]); nn = mesh_normals(L, t); nn *= np.sign((nn*(L-c)).sum()); part(fig, w(L), t, nn@M.T, METAL, tw)
    th = np.arange(24)*2*np.pi/24; R_ = np.concatenate([[c+V(0, 7.0, 0)], c+V(0, 7.0, 0)+np.stack([15.3*np.sin(th), 0*th, 15.3*np.cos(th)], 1)]); t = np.stack([np.zeros(24, int), 1+np.arange(24), 1+(np.arange(24)+1) % 24], 1); part(fig, w(R_), t, np.repeat((M@V(0, 1, 0))[None], 25, 0), GEAR, tw, tone=.15)
    for ang, l, r in ((.9, 9.5, .55), (-1.9, 6.5, .7)): d = V(np.sin(ang), 0, np.cos(ang)); v, t, nn = tube([c+V(0, 7.4, 0)-d*1.5, c+V(0, 7.4, 0)+d*l], r, 5); part(fig, w(v), t, nn@M.T, METAL, tw, tone=.5)

# ---- the man himself
WOVEN, KNIT, RIB, FLEECE, NYLON, DENIM, TWILL, HIDE = range(8)
MAN = dict(size=1.045, build=1.1, style='crop', hair=(.020, .013, .009), browc=(.016, .010, .007), eye=(.045, .021, .009), headtris=8600, lash=1.0,
    face=dict(width=1.02, cheekout=2.6, cheek=.4, jaw=4.2, chin=1.4, chinw=1.5, brow=.7, full=-.6, nose=.99, nosew=.95, bridge=.6, bridgew=.96, tipr=.98, mouthw=25.8, upper=.92, lower=1.04, corner=.75, eyeh=.77, eyew=1.05, tilt=2.2, hood=.55, neck=1.07, adam=1.6, scm=1.1),
    paint=dict(tone=(.392, .206, .117), red=.30, age=.12, stubble=.30, lip=(.335, .135, .105), brow=dict(th=4.7, arch=3.8)))
def crop(F, c, rng, sc):
    """Short sides, a little longer and loose on top, pushed to one side at the front."""
    from hair import nrm, deep, cap, clipped, roots, ride, lockwise, fringe_fuzz, strips, A
    cr = V(14, 96, -58); top = lambda p: ss(50, 72, p[..., 1]+.10*np.clip(-p[..., 2], -20, 60)-.05*np.abs(p[..., 0])); side = lambda p: A(0, -1, -.55)+0*p
    def fl(p): d = nrm(p-cr); s = np.cross(d, V(0, 1, 0)); f = ss(-10, 60, p[:, 2])[:, None]; return nrm(d*(1-.45*f)+s*.35*(1-f)+f*A(-.85, .10, .28))
    both_ = lambda p: nrm(fl(p)*top(p)[:, None]+side(p)*(1-top(p))[:, None]*.8); ht = lambda p: (6.5+6.5*ss(-10, 62, p[..., 2]))*(1-.45*ss(26, 60, np.abs(p[..., 0]))); dp = deep(c)
    Hh = lambda p: ss(.3, .9, sc(p))*(1.3+top(p)*(.30+.70*dp(p))*(ht(p)*.62+1.3*np.sin(p[..., 0]*.34+.10*p[..., 2]+2*np.sin(p[..., 2]*.07))))-.9; out = [clipped(F, lambda p: sc(p)*(1-top(p)*.8), rng, 900, side, (4, 8), .62)]
    for n, a, b, w, sh in ((360, -1., 1., 2.3, .85), (520, 0., 2., 1.8, 1.), (360, .8, 2.8, 1.25, 1.14)):
        r = roots(F, n, lambda p: sc(p)*top(p), rng); tn, wv, dl, dh = lockwise(r, rng, 5, .26, .10, .14, .16); fr = ss(-20, 60, r[:, 2]); L = (24+12*fr)*(1+dl)*rng.uniform(.88, 1.1, len(r)); out.append(strips(F, ride(F, r, L, 6, np.maximum(ht(r)*.66*(1+dh)*top(r)*(.30+.70*dp(r))+rng.uniform(a, b, len(r))+.6, .5), fl, tn, .06+np.abs(wv), wv*40, .10), w, rng, shade=sh, twist=.14, tip=.30, root=.45))
    return out+[fringe_fuzz(F, rng, sc, 380, .3, (4, 9))], [cap(F, Hh, both_, .78)]
hair.STYLES['crop'] = crop

def props():
    """A cup and a small tablet, packed like the figures, held by bone 0. Kept in the JSON file as text."""
    import bones as Bo; out = {}; A, N, T, O, tri = Bo.cup(); out['cup'] = (A, N, T, O, tri, 16)
    f = rbox((0, 0, 0), (.086, .0042, .120), .0040); g = both(rbox((0, 0, 0), (.086, .0042, .120), .0038), lambda p: np.maximum(np.maximum(np.abs(p[..., 0])-.0860, np.abs(p[..., 2])-.120), -1), .001); v, t = band_mesh(f, (-.1, -.012, -.135), (.1, .012, .135), .0028, lip=1.7); v, t = reduce_(v, t, 420); v = fit_to(f, v, .001); n = grad(f, v, .0008); out['tablet'] = (v, n, np.full(len(v), .5), np.full(len(v), .9), t, GEAR); r = {}
    for k, (v, n, to, ao, t, mat) in out.items():
        lo, hi = v.min(0)-1e-4, v.max(0)+1e-4; a = np.zeros(len(v), dtype=[('p', 'u2', 3), ('j', 'u1'), ('l', 'i1'), ('n', 'i2', 2), ('b', 'i1', 3), ('o', 'u1'), ('uv', 'u2', 2), ('B', 'u1', 3), ('m', 'u1'), ('W', 'u1', 3), ('c', 'u1')]); a['p'] = np.round((v-lo)/(hi-lo)*65535); a['n'] = np.round(oct_(n)*32767); a['b'] = np.round(n*127); a['o'] = np.round(ao*255); a['m'] = mat; a['W'][:, 0] = 255; a['c'] = np.round(to*255); a['uv'][:, 0] = np.round((v[:, 0]+.3)*60000)
        r[k] = dict(lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), nv=len(v), tris=len(t), verts=base64.b64encode(a.tobytes()).decode(), index=base64.b64encode(t.astype('<u2').tobytes()).decode())
    return r
def main():
    t0 = time.time(); J = joints(); fig = Figure('you', J); cache = sys.argv[sys.argv.index('--head-from')+1] if '--head-from' in sys.argv else None; HB = rig.BONES
    if cache and os.path.exists(cache): parts, images = pickle.load(open(cache, 'rb')); f = H.Face(**MAN['face']); s = MAN['size']/1000
    else:
        f, s, place, images = P.head(fig, MAN, FAST); parts = fig.parts; fig.parts = []
        if cache: pickle.dump((parts, images), open(cache, 'wb'))
    print(' head done', round(time.time()-t0, 1), flush=True); place = lambda p: p*s+V(0, EY, ZH); at = heat(J)
    hands(fig, J, at); watch(fig, J); shoes(fig, J); print(' shoes done', round(time.time()-t0, 1), flush=True); trousers(fig, J, at); shirt(fig, J, f, s*1000, place, at); print(' clothes done', round(time.time()-t0, 1), flush=True)
    h_ = parts[0]; u = h_['uv'][:, 0]; w = np.ptp(u[h_['t']], 1) > .5; m = np.unique(h_['t'][w]); m = m[u[m] < .5]; new = np.arange(len(u)); new[m] = len(u)+np.arange(len(m)); h_['t'] = np.where(w[:, None], new[h_['t']], h_['t'])          # triangles across the seam at the back of the head get a side of their own
    for k in ('v', 'n', 'W', 'uv', 'jaw', 'lid', 'tone', 'floor'): h_[k] = np.concatenate([h_[k], h_[k][m]])
    h_['uv'][len(u):, 0] = 1.
    for q in parts:                                           # the head's weights use the old numbers: head, neck, chest and brows are the same here
        w = np.zeros((len(q['v']), len(BONES)))
        for i, b in enumerate(HB):
            if b in B and q['W'][:, i].any(): w[:, B[b]] = q['W'][:, i]
        w[:, B['chest']] = 0; w2 = at(q['v']); rest = np.clip(1-w.sum(1), 0, 1)[:, None]; w2[:, B['head']] = 0; w2 /= np.maximum(w2.sum(1, keepdims=True), 1e-6); q['W'] = w+w2*rest; q['fp'] = False
    fig.parts = [p for p in fig.parts if p['fp']]+[p for p in fig.parts if not p['fp']]+parts; fig.bake(10 if FAST else 20); print(' bake done', round(time.time()-t0, 1), flush=True)
    os.makedirs(OUT, exist_ok=True); m = fig.save(f'{OUT}/you.bin', images); near = sum(len(p['t'])*3 for p in fig.parts if p['fp']); c = MAN; pal = [[.5, .5, .5, 0] for _ in range(17)]; r5 = lambda a: [round(float(x), 5) for x in a]
    base = dict(skin=c['paint']['tone'], hair=c['hair'], eye=c['eye'])
    pal[SKIN] = pal[HAND] = [*base['skin'], 0]; pal[HAIR] = pal[12] = pal[15] = [*base['hair'], 0]; pal[EYE] = [*base['eye'], .20]; pal[GEAR] = [.020, .020, .023, 0]; pal[METAL] = [.55, .54, .52, 0]; pal[16] = [.62, .58, .52, 0]
    pal[CLOTH] = [.30, .335, .34, WOVEN]; pal[CLOTH2] = [.62, .61, .58, WOVEN]; pal[CLOTH3] = [.60, .585, .55, WOVEN]; pal[PANTS] = [.020, .024, .034, TWILL]; pal[SHOE] = [.40, .39, .37, WOVEN]
    man = dict(joints=[r5(J[n]) for n in BONES], palette=pal, near=int(near), org=r5((0, EY, ZH)), s=s, eye=r5(f.E), lid=rig.LIDMAX, mouth=r5((f.c['mouthw'], f.mouthline(0.))), hinge=r5(rig.HINGE), **m)
    hf = {n: [r5(hand_frame(q)[:, i]) for i in range(3)] for n, q in (('L', 1), ('R', -1))}
    json.dump(dict(version=1, bones=BONES, parent=[parent(b) for b in BONES], hand=hf, man=man, props=props()), open(f'{OUT}/you.json', 'w'), separators=(',', ':'))
    print('you:', m['verts'], 'verts', m['tris'], 'tris', os.path.getsize(f'{OUT}/you.bin')//1024, 'KB, pictures', [len(i)//1024 for i in images], 'near', near//3, round(time.time()-t0, 1), 's', flush=True)
if __name__ == '__main__': main()
