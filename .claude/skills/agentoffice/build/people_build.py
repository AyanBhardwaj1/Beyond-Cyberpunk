"""Builds the office characters, seated in their chairs, and writes app/assets/people/*.bin + people.json.

Usage: python build/people_build.py [id ...] [--preview out.png]
Vertex, 28 bytes: position f32x3, normal i8x3 + occlusion u8, material u8x4 (id,0,0,0), bones u8x4, weights u8x4.
"""
import bpy, sys, os, json, struct
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figure import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'assets', 'people')
SKIN, CLOTH, HAIR, EYE, PANTS, SHOE, GEAR, CHAIR, FRAME, CLOTH2 = range(10)
BONES = ['root', 'pelvis', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'fingAL', 'fingBL', 'armR', 'foreR', 'handR', 'fingAR', 'fingBR', 'browL', 'browR']
PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 8, 3, 11, 12, 13, 13, 5, 5]
B = {n: i for i, n in enumerate(BONES)}

PEOPLE = {
    'iris':    dict(skin=(.60, .37, .26), hair=(.50, .50, .52), eye=(.10, .20, .24), cloth=(.022, .024, .03), cloth2=(.03, .19, .21), pants=(.13, .12, .11), shoe=(.05, .025, .016), chair=(.42, .38, .32), style='bob', build=.94, top='turtleneck', glasses='round', face=dict(jaw=.94, nose=1.05, cheek=.92)),
    'dex':     dict(skin=(.115, .052, .028), hair=(.012, .009, .008), eye=(.055, .025, .012), cloth=(.72, .20, .035), cloth2=(.62, .56, .46), pants=(.035, .045, .06), shoe=(.70, .68, .62), chair=(.06, .10, .11), style='locs', build=.98, top='windbreaker', face=dict(jaw=1.0, nose=1.12, cheek=1.0, wide=1.18)),
    'noor':    dict(skin=(.42, .225, .125), hair=(.016, .010, .008), eye=(.07, .035, .014), cloth=(.25, .028, .035), cloth2=(.60, .54, .45), pants=(.02, .02, .024), shoe=(.40, .38, .35), chair=(.17, .072, .035), style='braid', build=1.03, top='hoodie', face=dict(jaw=.98, nose=1.1, cheek=1.0)),
    'sol':     dict(skin=(.36, .185, .10), hair=(.028, .019, .014), eye=(.05, .06, .025), cloth=(.10, .12, .055), cloth2=(.50, .45, .37), pants=(.06, .05, .045), shoe=(.10, .05, .025), chair=(.08, .08, .085), style='beanie', build=1.1, top='cardigan', beard=1, hat=(.36, .12, .045), face=dict(jaw=1.1, nose=1.15, cheek=1.0)),
    'juniper': dict(skin=(.74, .47, .36), hair=(.36, .095, .022), eye=(.05, .16, .08), cloth=(.62, .33, .05), cloth2=(.72, .68, .60), pants=(.05, .085, .14), shoe=(.28, .05, .04), chair=(.035, .14, .155), style='curls', build=.93, top='sweater', phones=1, face=dict(jaw=.9, nose=.9, cheek=1.08)),
    'pax':     dict(skin=(.66, .42, .28), hair=(.012, .012, .015), eye=(.045, .025, .015), cloth=(.11, .19, .27), cloth2=(.70, .67, .62), pants=(.16, .13, .095), shoe=(.55, .50, .42), chair=(.42, .17, .075), style='sweep', build=1.2, top='shirt', headset=1, face=dict(jaw=1.12, nose=.95, cheek=1.16)),
}
PEOPLE['chief'] = dict(skin=(.245, .118, .066), hair=(.030, .027, .028), eye=(.045, .024, .012), cloth=(.022, .040, .085), cloth2=(.66, .60, .50), pants=(.026, .034, .055), shoe=(.12, .055, .026), chair=(.30, .135, .055), style='bun', build=1.0, top='cardigan', face=dict(jaw=.97, nose=1.08, cheek=.98, wide=1.1, brow=.0062))
P0 = 1.17        # head pivot height
HS = 1.13        # heads a touch larger than life
EZ = .0700       # eyeball depth
DROP = .022      # how far the head sits down into the collar
def hp(x, y, z): return (x*HS, P0-DROP+(y-P0)*HS, z*HS)     # place a head feature

def joints(b):
    w = .165*(.72+.28*b)
    def elbow(s, h):   # two-bone solve, elbow out and down
        d = h-s; L = np.linalg.norm(d); a, c = .275, .255; x = (a*a-c*c+L*L)/(2*L); y = np.sqrt(max(a*a-x*x, 0)); n = d/L; pole = V(np.sign(s[0])*.55, -1, -.25); pole -= n*(pole@n); return s+n*x+pole/np.linalg.norm(pole)*y
    J = dict(root=V(0, 0, 0), pelvis=V(0, .55, -.01), spine=V(0, .70, -.03), chest=V(0, .88, -.035), neck=V(0, 1.085, -.03), head=V(0, P0-DROP, -.012))
    for n, s in (('L', 1), ('R', -1)):
        sh = V(s*w, 1.025, -.035); wr = V(s*.135, .80, .375); J['arm'+n] = sh; J['fore'+n] = elbow(sh, wr); J['hand'+n] = wr; J['fingA'+n] = V(s*.115, .803, .455); J['fingB'+n] = V(s*.115, .803, .455); J['brow'+n] = V(*hp(s*.034, 1.312, .085))
    return J

def head_sdf(c):
    f = c['face']; j, nz, ch, wd = f['jaw'], f['nose'], f['cheek'], f.get('wide', 1)
    parts = [ellipsoid(hp(0, 1.305, -.012), V(.076, .090, .094)*HS), ellipsoid(hp(0, 1.238, .026), V(.056*j, .058, .060)*HS), sphere(hp(0, 1.196, .066), .0185*HS*j)]
    for s in (1, -1): parts += [sphere(hp(s*.037*ch, 1.250, .050), .034*HS*ch), cone(hp(s*.016, 1.305, .082), hp(s*.050, 1.303, .066), .0125*HS, .010*HS)]
    face = union(*parts, k=.045)
    for s in (1, -1): face = cut(face, sphere(hp(s*.0335, 1.279, .108), .0205*HS), .018)
    lids = []
    for s in (1, -1):
        e = hp(s*.0335, 1.279, EZ); shell = grow(sphere(e, .0192*HS), .0021); lids.append(cut(shell, ellipsoid((e[0], e[1]-.0008, e[2]+.020), (.0182*HS, f.get('open', .0118)*HS, .030), (0, 0, s*.10)), .003))
    face = union(face, union(*lids, k=.001), k=.007)
    nose = union(cone(hp(0, 1.293, .086), hp(0, 1.257, .1065), .0062*HS, .0092*HS*nz), sphere(hp(.0088*nz*wd, 1.2535, .097), .0068*HS*nz), sphere(hp(-.0088*nz*wd, 1.2535, .097), .0068*HS*nz), k=.010)
    lips = union(cone(hp(-.022, 1.2220, .083), hp(0, 1.2245, .0935), .0042*HS, .0056*HS), cone(hp(.022, 1.2220, .083), hp(0, 1.2245, .0935), .0042*HS, .0056*HS), cone(hp(-.013, 1.2150, .0862), hp(.013, 1.2150, .0862), .0050*HS), k=.006)
    neck = cone((0, 1.02, -.045), hp(0, 1.215, -.018), .054*(.75+.25*c['build']), .050*HS)
    ears = union(*[union(ellipsoid(hp(s*.080, 1.268, -.008), V(.0075, .027, .0165)*HS, (0, s*-.45, 0)), sphere(hp(s*.077, 1.247, -.002), .0075*HS), k=.01) for s in (1, -1)], k=.001)
    ears = cut(ears, union(*[ellipsoid(hp(s*.089, 1.271, -.004), V(.006, .016, .009)*HS, (0, s*-.45, 0)) for s in (1, -1)], k=.001), .006)
    return union(union(union(face, neck, k=.03), nose, k=.013), union(lips, ears, k=.001), k=.008)

def hair_sdf(c, rng):
    st = c['style']; skull = ellipsoid(hp(0, 1.312, -.014), V(.080, .092, .099)*HS); g = lambda p, n, a: a*np.sin(np.arctan2(p[..., 0], p[..., 2]+.02)*n)
    faceopen = lambda top, w: ellipsoid(hp(0, top-.085, .115), V(w, .098, .085)*HS)
    if st == 'bob':
        s = union(ellipsoid(hp(0, 1.318, -.018), V(.092, .094, .108)*HS), ellipsoid(hp(0, 1.250, -.030), V(.099, .072, .088)*HS), k=.04)
        s = cut(s, faceopen(1.336, .066), .012); s = both(s, lambda p: (P0-DROP+(1.205-P0)*HS)-p[..., 1], .012)
        s = union(s, ellipsoid(hp(.028, 1.340, .066), V(.062, .018, .040)*HS, (0, 0, -.38)), k=.022)
        return disp(s, lambda p: g(p, 34, .0011)+g(p, 13, .0016)), .012
    if st == 'locs':
        fs = [grow(skull, .002)]; band = []
        for i in range(74):
            t = (i+.5)/74; ph = np.arccos(1-t*1.28); th = i*2.39996; d = V(np.sin(ph)*np.sin(th), np.cos(ph), np.sin(ph)*np.cos(th))
            if d[2] > .52 and d[1] < .62: continue
            a = V(*hp(0, 1.312, -.014))+d*V(.078, .090, .096)*HS; out = V(d[0]*.9, max(d[1], -.1)*.55, d[2]*.8-.18); L = rng.uniform(.035, .055); m = a+out*L; e = m+V(d[0]*.012, -L*rng.uniform(.9, 1.6), d[2]*.012-.01)
            fs += [cone(a, m, .0105, .0098), cone(m, e, .0098, .0078)]
        return cut(union(*fs, k=.007), faceopen(1.330, .070), .006), .009
    if st == 'braid':
        s = cut(union(ellipsoid(hp(0, 1.316, -.018), V(.086, .094, .104)*HS), ellipsoid(hp(0, 1.270, -.055), V(.070, .060, .062)*HS), k=.03), faceopen(1.343, .069), .010)
        s = disp(s, lambda p: .0013*np.sin((np.abs(p[..., 0])*1.0+(p[..., 1])*.5)*230)); path = [V(*hp(.030, 1.235, -.095)), V(.080, 1.135, -.105), V(.118, 1.105, -.010), V(.112, 1.000, .098), V(.100, .860, .128)]
        fs = [s]; N = 17
        for i in range(N): t = i/(N-1)*3.999; k = int(t); q = path[k]*(1-t+k)+path[k+1]*(t-k); o = (-1)**i*.0085; r = .0205-.006*i/N; fs.append(ellipsoid(q+V(o, 0, abs(o)*.3), (r, r*.95, r*.82), (0, 0, (-1)**i*.6)))
        fs.append(ellipsoid(path[-1]+V(0, -.032, .0), (.010, .026, .010))); return union(*fs, k=.006), .012
    if st == 'bun':
        s = cut(union(ellipsoid(hp(0, 1.316, -.018), V(.084, .094, .103)*HS), ellipsoid(hp(0, 1.268, -.052), V(.066, .054, .056)*HS), k=.03), faceopen(1.350, .071), .010)
        s = disp(s, lambda p: .0012*np.sin((p[..., 1]*.7-p[..., 2])*250)); c0 = V(*hp(0, 1.425, -.050)); twist = lambda p: .0026*np.sin(np.arctan2(p[..., 0]-c0[0], p[..., 2]-c0[2])*3+(p[..., 1]-c0[1])*190)
        return union(s, disp(ellipsoid(c0, V(.046, .038, .046)*HS), twist), k=.010), .010
    if st == 'beanie':
        s = cut(union(ellipsoid(hp(0, 1.300, -.024), V(.083, .085, .096)*HS), cone(hp(0, 1.23, -.07), hp(0, 1.27, -.07), .048*HS), k=.02), faceopen(1.352, .076), .010); return both(s, lambda p: (P0-DROP+(1.222-P0)*HS)-p[..., 1], .01), .008
    if st == 'curls':
        fs = [grow(skull, .006)]
        for i in range(210):
            t = (i+.5)/210; ph = np.arccos(1-t*1.72); th = i*2.39996; d = V(np.sin(ph)*np.sin(th), np.cos(ph), np.sin(ph)*np.cos(th))
            if d[2] > .42 and d[1] < .60: continue
            low = max(0, -d[1]); q = V(*hp(0, 1.302, -.022))+d*V(.112+.026*low, .108+.075*low, .116)*HS*rng.uniform(.93, 1.07); fs.append(sphere(q, rng.uniform(.016, .026)))
        fs += [sphere(hp(x, 1.372-abs(x-.01)*.42, .076), .0165) for x in np.linspace(-.055, .06, 7)]
        s = union(*fs, k=.013); return cut(disp(s, lambda p: .0022*np.sin(p[..., 0]*330+np.sin(p[..., 1]*210)*1.6)*np.sin(p[..., 1]*300+p[..., 2]*250)), faceopen(1.330, .069), .006), .010
    if st == 'sweep':
        side = cut(grow(skull, .0015), faceopen(1.342, .074), .006); side = both(side, lambda p: (P0-DROP+(1.262-P0)*HS)-p[..., 1], .01)
        top = union(ellipsoid(hp(.004, 1.378, .002), V(.074, .034, .092)*HS, (.10, 0, -.10)), ellipsoid(hp(-.020, 1.392, .052), V(.056, .026, .040)*HS, (-.25, .2, .30)), k=.03)
        return union(side, disp(top, lambda p: .0020*np.sin((p[..., 0]*.9-p[..., 2]*.35)*290)), k=.008), .009

def body_sdfs(c, J):
    b = c['build']; t = c['top']; bulk = dict(turtleneck=.0, windbreaker=.012, hoodie=.013, cardigan=.008, sweater=.011, shirt=.003)[t]
    parts = [ellipsoid((0, .585, -.015), (.158*b, .10, .118*b)), ellipsoid((0, .73, -.025), (.135*b, .15, .100*b)), ellipsoid((0, .915, -.030), (.155*(.6+.4*b), .150, .104*(.6+.4*b))), cone((-.10, 1.035, -.036), (.10, 1.035, -.036), .052)]
    if c['style'] in ('bob', 'braid', 'curls', 'bun'): parts += [sphere((s*.062, .915, .052), .050) for s in (1, -1)]
    if b > 1.15: parts.append(ellipsoid((0, .70, .035), (.135, .125, .105)))
    torso = union(*parts, k=.07); arms = []
    for n in 'LR':
        sh, el, wr = J['arm'+n], J['fore'+n], J['hand'+n]; r = .046*(.55+.45*b); arms.append(union(cone(sh, el, r+.007, r-.003), cone(el, wr+(el-wr)*.10, r-.002, r-.011), k=.02))
    wr_ = lambda p: .0035*np.sin(p[..., 1]*64+3*np.sin(p[..., 0]*19)+p[..., 2]*31)*np.exp(-((p[..., 1]-.68)/.10)**2)      # folds at the waist
    f = union(torso, *arms, k=.035); f = grow(f, bulk); f = disp(f, wr_); f = both(f, lambda p: .545-p[..., 1], .012)
    extra = None
    for n in 'LR':
        el, wr = J['fore'+n], J['hand'+n]; q = wr+(el-wr)*.13; q2 = wr+(el-wr)*.21; f = union(f, cone(q, q2, .034*(.6+.4*b)+bulk*.7), k=.004)
    if t in ('hoodie', 'windbreaker'):
        f = union(f, cut(ellipsoid((0, 1.085, -.095), (.122, .072, .082), (-.35, 0, 0)), ellipsoid((0, 1.125, -.070), (.070, .060, .062)), .02), k=.012)
    if t == 'turtleneck': f = union(f, cone((0, 1.06, -.036), (0, 1.135, -.022), .064, .061), k=.02)
    if t in ('sweater', 'shirt'): f = union(f, lambda p: np.sqrt((np.sqrt(p[..., 0]**2+((p[..., 2]+.032)*1.05)**2)-.066)**2+(p[..., 1]-1.076-(-.35)*(p[..., 2]+.03)*1.0)**2)-.012, k=.006)
    if t in ('windbreaker', 'cardigan'):
        slot = lambda p: np.maximum(np.abs(p[..., 0])-(.012 if t == 'windbreaker' else .030+.05*np.clip(p[..., 1]-.85, 0, .3)), .02-p[..., 2]); inner = grow(union(torso, k=.07), .001); f = cut(f, both(slot, grow(inner, .03), .001), .004); extra = both(grow(torso, .0045), lambda p: .60-p[..., 1], .01)
    else: f = cut(f, cone((0, 1.05, -.036), (0, 1.3, -.01), .052 if t != 'turtleneck' else .055), .004)
    legs = [ellipsoid((0, .555, -.015), (.155*b, .088, .125*b))]
    for s in (1, -1): h, k_, a = V(s*.085*b, .545, .0), V(s*.115*b, .535, .435), V(s*.110, .115, .400); legs.append(union(cone(h, k_, .083*(.4+.6*b), .058*(.6+.4*b)), cone(k_, a, .057*(.6+.4*b), .043), k=.03))
    legs = disp(union(*legs, k=.03), lambda p: .0026*np.sin(p[..., 1]*70+p[..., 0]*40)*np.exp(-((p[..., 1]-.16)/.08)**2)); shoes = []
    for s in (1, -1): x = s*.112; shoes.append(both(union(ellipsoid((x, .060, .425), (.046, .056, .070)), ellipsoid((x+s*.006, .040, .505), (.047, .038, .085)), k=.03), lambda p: .004-p[..., 1], .008))
    return f, extra, both(legs, lambda p: .088-p[..., 1], .008), union(*shoes, k=.002)

def hand_sdf(J, n):
    s = 1 if n == 'L' else -1; w = J['hand'+n]; kn = w+V(-s*.014, .004, .078); el = J['fore'+n]
    f = [cone(w+(el-w)*.22, w, .025, .023), rbox((w+kn)/2+V(0, 0, .006), (.036, .0135, .046), .013, (0, s*.17, 0))]
    for i in range(4): o = (i-1.5)*.0185; L = (.036, .042, .039, .030)[i]; a = kn+V(-s*o, 0, -.002*abs(i-1)); m = a+V(-s*o*.12, .005, L*.72); f.append(union(cone(a, m, .0095, .0088), cone(m, m+V(0, -.020, L*.42), .0088, .0075), k=.004))
    th = w+V(-s*.030, -.002, .030); f.append(union(cone(th, th+V(-s*.022, -.004, .034), .0115, .010), cone(th+V(-s*.022, -.004, .034), th+V(-s*.024, -.012, .062), .010, .0085), k=.005)); return union(*f, k=.008)

def chair():
    P = []
    P.append((union(rbox((0, .445, .02), (.245, .040, .245), .038), k=.01), CHAIR, ([-.27, .39, -.25], [.27, .51, .29]), .009, 1500))
    back = lambda p: rbox((0, .80, -.205), (.215, .285, .026), .025)(p-np.stack([np.zeros_like(p[..., 0]), np.zeros_like(p[..., 0]), 1.15*p[..., 0]**2-.10*(p[..., 1]-.8)], -1)); P.append((back, CHAIR, ([-.25, .49, -.29], [.25, 1.11, -.06]), .009, 2200))
    fr = [cone((0, .10, 0), (0, .42, 0), .026), cone((0, .41, -.14), (0, .41, .12), .030), cone((0, .41, -.14), (0, .55, -.262), .019), cone((0, .55, -.262), (0, .76, -.262), .019)]
    for i in range(5): a = i*2*np.pi/5+.3; e = V(np.sin(a)*.29, .075, np.cos(a)*.29); fr += [cone((0, .115, 0), e, .024, .015), sphere(e-V(0, .043, 0), .031)]
    for s in (1, -1): fr += [cone((s*.18, .41, -.05), (s*.285, .43, -.05), .014), cone((s*.285, .43, -.05), (s*.285, .635, -.06), .014), cone((s*.285, .648, -.14), (s*.285, .648, .075), .020)]
    P.append((union(*fr, k=.008), FRAME, ([-.35, 0, -.35], [.35, .80, .35]), .008, 4200)); return P

def weights(v, J, part):
    seg = {'pelvis': (J['pelvis']-V(0, .1, 0), J['spine'], .13), 'spine': (J['spine'], J['chest'], .12), 'chest': (J['chest'], J['neck']-V(0, .02, 0), .13), 'neck': (J['neck'], J['head'], .05)}
    for n in 'LR': seg['arm'+n] = (J['arm'+n], J['fore'+n], .045); seg['fore'+n] = (J['fore'+n], J['hand'+n], .04); seg['hand'+n] = (J['hand'+n], J['fingA'+n], .03)
    W = np.zeros((len(v), len(BONES)))
    if part == 'root': W[:, 0] = 1
    elif part == 'legs': W[:, B['root']] = 1
    elif part == 'head': t = np.clip((v[:, 1]-1.095)/.10, 0, 1); t = t*t*(3-2*t); W[:, B['head']] = t; k = np.clip((v[:, 1]-1.03)/.07, 0, 1); W[:, B['neck']] = (1-t)*k; W[:, B['chest']] = (1-t)*(1-k)
    elif part == 'braid':
        t = np.clip((v[:, 1]-1.10)/.10, 0, 1); W[:, B['head']] = t; W[:, B['chest']] = 1-t
    elif part in ('browL', 'browR'): W[:, B[part]] = 1
    elif part in ('handL', 'handR'):
        n = part[-1]; s = 1 if n == 'L' else -1; z = np.clip((v[:, 2]-(J['fingA'+n][2]-.012))/.022, 0, 1); lane = np.floor(np.clip((-(v[:, 0]-J['fingA'+n][0]-s*-.006)*s/.0185)+2, 0, 3.99)).astype(int)
        thumb = (v[:, 0]-J['hand'+n][0])*s < -.042; z = np.where(thumb & (v[:, 2] < J['fingA'+n][2]+.004), 0, z); f = np.clip((J['hand'+n][2]+.012-v[:, 2])/.03, 0, 1)
        W[:, B['fingA'+n]] = z*(lane % 2 == 0); W[:, B['fingB'+n]] = z*(lane % 2 == 1); W[:, B['fore'+n]] = (1-z)*f; W[:, B['hand'+n]] = (1-z)*(1-f)
    else:
        for n, (a, b, r) in seg.items(): d = np.maximum(cone(a, b, r)(v), -.012)+.012; W[:, B[n]] = 1/(d+.006)**3.2
        hip = np.clip((.66-v[:, 1])/.08, 0, 1)[:, None]; body = np.abs(v[:, 0]) < .19; R = np.zeros_like(W); R[:, 0] = 1; W = W/W.sum(1, keepdims=True); W = np.where(body[:, None], W*(1-hip)+R*hip, W)
    top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w = w/w.sum(1, keepdims=True); q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1); return top.astype(np.uint8), q.astype(np.uint8)

def build(id):
    c = PEOPLE[id]; J = joints(c['build']); rng = np.random.default_rng(sum(map(ord, id))); H = head_sdf(c); hr, hv = hair_sdf(c, rng); top, inner, legs, shoes = body_sdfs(c, J); L = []
    hb = ([-.17, 1.0, -.20], [.17, 1.52, .16]); L.append((H, SKIN, ([-.12, 1.03, -.15], [.12, 1.45, .15]), .0036, 8000, 'head'))
    L.append((hr, HAIR, ([-.19, .74 if c['style'] == 'braid' else 1.0, -.21], [.19, 1.54, .18]), .0046, 9500, 'braid' if c['style'] == 'braid' else 'head'))
    L.append((top, CLOTH, ([-.36, .50, -.22], [.36, 1.20, .44]), .0068, 7500, 'body'))
    if inner: L.append((inner, CLOTH2, ([-.2, .58, -.05], [.2, 1.1, .16]), .008, 900, 'body'))
    L.append((legs, PANTS, ([-.26, .06, -.2], [.26, .68, .56]), .008, 3600, 'legs')); L.append((shoes, SHOE, ([-.2, -.01, .32], [.2, .14, .62]), .006, 1800, 'legs'))
    for n in 'LR': w = J['hand'+n]; L.append((hand_sdf(J, n), SKIN, (w-V(.075, .05, .08), w+V(.075, .05, .17)), .0032, 2200, 'hand'+n))
    for n, s in (('L', 1), ('R', -1)):
        bi = c['face'].get('brow', 0); k = (.0066 if c['style'] in ('locs', 'beanie', 'sweep', 'braid') else .0052)*HS; pts = [V(*hp(s*.013, 1.3035+bi, 0)), V(*hp(s*.034, 1.3115, 0)), V(*hp(s*.057, 1.3030, 0))]
        flat = lambda f_: (lambda p: f_(p*V(1, 1, 0))); band = flat(union(cone(pts[0], pts[1], k*.85, k), cone(pts[1], pts[2], k, k*.35), k=.004))
        L.append((both(both(grow(H, .0034), band, .003), lambda p: .03-p[..., 2], .004), HAIR, (hp(s*.036-.034, 1.285, .035), hp(s*.036+.034, 1.33, .125)), .0024, 420, 'brow'+n))
        L.append((sphere(hp(s*.0335, 1.279, EZ), .0192*HS), EYE, (V(*hp(s*.0335, 1.279, EZ))-.026, V(*hp(s*.0335, 1.279, EZ))+.026), .0032, 900, 'head'))
    if c.get('beard'):
        bd = both(grow(H, .0065), lambda p: p[..., 1]-(P0-DROP+(1.232-P0)*HS)-np.clip(np.abs(p[..., 0])-.040, 0, .05)*1.5, .008); bd = both(bd, lambda p: (P0-DROP+(1.182-P0)*HS)-p[..., 1], .008); bd = both(bd, lambda p: -p[..., 2]+.004, .01); bd = cut(bd, ellipsoid(hp(0, 1.2195, .096), V(.0215, .0085, .03)*HS), .003)
        ms = union(cone(hp(0, 1.2375, .0935), hp(.025, 1.2275, .0815), .0062*HS, .0035*HS), cone(hp(0, 1.2375, .0935), hp(-.025, 1.2275, .0815), .0062*HS, .0035*HS), k=.004); L.append((disp(union(bd, ms, k=.006), lambda p: .0009*np.sin(p[..., 0]*620)*np.sin(p[..., 1]*560)), HAIR, ([-.12, 1.15, -.02], [.12, 1.27, .15]), .0036, 2600, 'head'))
    if c['style'] == 'beanie':
        cap = both(ellipsoid(hp(0, 1.325, -.018), V(.090, .100, .108)*HS), lambda p: (P0-DROP+(1.326-P0)*HS)-.18*(p[..., 2])-p[..., 1], .006); band = both(ellipsoid(hp(0, 1.322, -.018), V(.0955, .106, .1135)*HS), lambda p: np.abs(p[..., 1]-(P0-DROP+(1.337-P0)*HS)+.18*p[..., 2])-.019, .006)
        L.append((disp(union(cap, band, k=.004), lambda p: .0011*np.sin(np.arctan2(p[..., 0], p[..., 2]+.02)*58)), CLOTH2, hb, .0042, 5200, 'head'))
    if c['style'] == 'locs': L.append((both(ellipsoid(hp(0, 1.312, -.014), V(.0855, .098, .1035)*HS), lambda p: np.abs(p[..., 1]-(P0-DROP+(1.350-P0)*HS)+.12*p[..., 2])-.013, .005), CLOTH, hb, .0044, 2200, 'head'))
    if c['top'] == 'turtleneck':     # scarf
        L.append((disp(union(lambda p: np.sqrt((np.sqrt((p[..., 0]*.92)**2+(p[..., 2]+.022)**2)-.082)**2+((p[..., 1]-1.082+.30*p[..., 2])*.75)**2)-.027, cone((.045, 1.05, .065), (.060, .80, .098), .026, .030), k=.03), lambda p: .0032*np.sin(np.arctan2(p[..., 0], p[..., 2])*9+p[..., 1]*70)), CLOTH2, ([-.14, .74, -.15], [.14, 1.16, .15]), .006, 3200, 'body'))
    ch = [(*q, 'root') for q in chair()]; tris = []
    if c.get('glasses'):
        for s in (1, -1): tris.append((tube([V(*hp(s*.0335+.0235*np.cos(a), 1.278+.0225*np.sin(a), .1015-abs(np.cos(a)*s*.0235+.0335)*.09)) for a in np.arange(28)*2*np.pi/28], .0016, 7, True), GEAR, 'head')); tris.append((tube([hp(s*.057, 1.283, .096), hp(s*.074, 1.283, .070), hp(s*.081, 1.279, .010), hp(s*.082, 1.262, -.018)], .0015, 6), GEAR, 'head'))
        tris.append((tube([hp(-.0105, 1.283, .1015), hp(0, 1.286, .1035), hp(.0105, 1.283, .1015)], .0015, 6), GEAR, 'head'))
    if c.get('phones') or c.get('headset'):
        up = bool(c.get('headset'))
        if up: arc = [hp(.094*np.sin(a), 1.300+.104*np.cos(a), -.012) for a in np.linspace(-1.75, 1.75, 22)]; cups = [hp(s*.090, 1.272, -.008) for s in (1, -1)]; pt = 'head'
        else: arc = [(.098*np.sin(a), 1.098+.012*np.cos(a), -.03-.098*np.cos(a)) for a in np.linspace(-2.1, 2.1, 22)]; cups = [(s*.082, 1.070, .062) for s in (1, -1)]; pt = 'body'
        tris.append((tube(arc, .0068 if up else .0075, 9), GEAR, pt))
        for i, s in enumerate((1, -1)): L.append((ellipsoid(cups[i], (.017, .035, .031) if up else (.032, .036, .017), (0, 0, 0)), GEAR, (V(*cups[i])-.045, V(*cups[i])+.045), .005, 700, pt))
        if up: tris.append((tube([hp(.092, 1.262, .006), hp(.086, 1.225, .060), hp(.052, 1.212, .098)], [.0032, .0028, .0045], 7), GEAR, 'head'))
    if c['top'] == 'windbreaker': tris.append((tube([(0, y, .001+.106*np.sqrt(max(0, 1-((y-.86)/.36)**2))) for y in np.linspace(.60, 1.03, 14)], .0025, 6), GEAR, 'body'))
    if c['top'] == 'shirt':
        for y in np.linspace(.66, 1.02, 6): z = np.linspace(-.05, .22, 400); f_ = top(np.stack([np.zeros(400), np.full(400, y), z], -1)); zz = z[np.where(f_ < 0)[0].max()] if (f_ < 0).any() else 0; L.append((ellipsoid((0, y, zz+.001), (.0062, .0062, .003)), CLOTH2, ((-.01, y-.01, zz-.008), (.01, y+.01, zz+.008)), .0018, 90, 'body'))
    everything = lambda p: np.minimum.reduce([q[0](p) for q in L if q[1] != EYE and q[4] > 500]+[q[0](p) for q in ch]); buf = []; idx = []; base = 0
    def emit(v, t, n, m, part):
        nonlocal base
        ao = np.ones(len(v))
        for d, k in ((.012, .5), (.035, .9), (.08, .8)): ao *= 1-k*np.clip((d-everything(v+n*d))/d, 0, 1)*.62
        a = np.zeros(len(v), dtype=[('p', 'f4', 3), ('n', 'i1', 3), ('o', 'u1'), ('m', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)]); a['p'] = v; a['n'] = np.round(n*127); a['o'] = np.round(np.clip(ao, .08, 1)*255); a['m'][:, 0] = m; a['b'], a['w'] = weights(v, J, part); buf.append(a.tobytes()); idx.append(t+base); base += len(v)
    for f, m, (lo, hi), step, target, part in L+ch:
        v, t = mesh(f, lo, hi, step); v, t = decimate(v, t, target); v = snap(f, v, 2); n = normals(f, v)
        fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); flip = (fn*n[t[:, 0]]).sum(1) < 0; t[flip] = t[flip][:, ::-1]; emit(v, t, n, m, part)
    for (v, t, n), m, part in tris: emit(v, t, n, m, part)
    I = np.concatenate(idx).astype(np.uint32); os.makedirs(OUT, exist_ok=True)
    with open(f'{OUT}/{id}.bin', 'wb') as f: f.write(struct.pack('<4I', base, I.size, 28, 0)); f.write(b''.join(buf)); f.write(I.tobytes())
    print(id, 'verts', base, 'tris', I.size//3, flush=True)
    eye = [hp(s*.0335, 1.279, EZ) for s in (1, -1)]; col = {'skin': SKIN, 'cloth': CLOTH, 'hair': HAIR, 'eye': EYE, 'pants': PANTS, 'shoe': SHOE, 'chair': CHAIR, 'cloth2': CLOTH2}
    pal = [[.5, .5, .5] for _ in range(10)]
    for k, i in col.items(): pal[i] = list(c[k])
    if c.get('hat'): pal[CLOTH2] = list(c['hat'])
    pal[GEAR] = [.55, .36, .14] if c.get('glasses') else [.03, .03, .035]; pal[FRAME] = [.03, .03, .033]
    return dict(joints=[J[n].round(4).tolist() for n in BONES], palette=pal, eyes=[list(map(float, e)) for e in eye], eyeR=.0192*HS, mouth=list(map(float, hp(0, 1.2195, .092))), hs=HS)

if __name__ == '__main__':
    ids = [a for a in sys.argv[1:] if a in PEOPLE] or list(PEOPLE); pj = f'{OUT}/people.json'; meta = json.load(open(pj)) if os.path.exists(pj) else {}
    meta.update(bones=BONES, parent=PARENT); meta.setdefault('people', {})
    for i in ids: meta['people'][i] = build(i)
    json.dump(meta, open(pj, 'w'), indent=1)
    if '--preview' in sys.argv:
        dst = sys.argv[sys.argv.index('--preview')+1]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
        for k, i in enumerate(ids):
            d = open(f'{OUT}/{i}.bin', 'rb').read(); nv, ni, st, _ = struct.unpack('<4I', d[:16]); a = np.frombuffer(d, dtype=[('p', 'f4', 3), ('n', 'i1', 3), ('o', 'u1'), ('m', 'u1', 4), ('b', 'u1', 4), ('w', 'u1', 4)], count=nv, offset=16); I = np.frombuffer(d, 'u4', ni, 16+nv*st).reshape(-1, 3)
            p = a['p']; me = bpy.data.meshes.new(i); me.from_pydata(np.stack([p[:, 0]+(k % 3)*1.05, -p[:, 2]+(k//3)*1.6, p[:, 1]+(k//3)*.0], 1).tolist(), [], I.tolist())
            for m in range(10):
                mt = bpy.data.materials.new(f'{i}{m}'); mt.use_nodes = True; b = next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); q = meta['people'][i]['palette'][m]; b.inputs['Base Color'].default_value = (*((.75, .73, .70) if m == EYE else q), 1); b.inputs['Roughness'].default_value = .15 if m == EYE else .5 if m in (SKIN, HAIR) else .85; me.materials.append(mt)
            me.polygons.foreach_set('material_index', a['m'][I[:, 0], 0].astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(I), bool)); o = bpy.data.objects.new(i, me); sc.collection.objects.link(o)
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .60, .70, 1); bg.inputs[1].default_value = .7
        s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.2; s.angle = .25; s.color = (1, .84, .66); so = bpy.data.objects.new('s', s); so.rotation_euler = (.85, .1, -.7); sc.collection.objects.link(so)
        zoom = '--face' in sys.argv; c = bpy.data.cameras.new('c'); c.angle = .62 if zoom else .5; co = bpy.data.objects.new('c', c); n = min(3, len(ids)); co.location = ((n-1)*.525+(.25 if zoom else .9), -1.35*max(n, 1)-(.0 if zoom else 1.8), 1.36 if zoom else 1.5); sc.collection.objects.link(co)
        co.rotation_euler = (Vector_ := __import__('mathutils').Vector)(((n-1)*.525, 0 if zoom else .3, 1.29 if zoom else .75)).__sub__(co.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1500, 620 if zoom else 900; sc.view_settings.view_transform = 'AgX'; sc.render.filepath = dst; bpy.ops.render.render(write_still=True)
