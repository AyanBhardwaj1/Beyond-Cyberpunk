"""Bodies, clothes, hands and the chair."""
import numpy as np
from figure import *
from rig import *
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


def dress(fig, c, J, f, place, fast=False):
    from sculpt import band_mesh, reduce_, grad
    top, inner, legs, shoes = body_sdfs(c, J); L = [(top, CLOTH, ([-.36, .50, -.22], [.36, 1.20, .44]), .0068, 7500, 'body'), (legs, PANTS, ([-.26, .06, -.2], [.26, .68, .56]), .008, 2600, 'legs'), (shoes, SHOE, ([-.2, -.01, .32], [.2, .14, .62]), .006, 1200, 'legs')]
    if inner: L.append((inner, CLOTH2, ([-.2, .58, -.05], [.2, 1.1, .16]), .008, 900, 'body'))
    for n in 'LR': w = J['hand'+n]; L.append((hand_sdf(J, n), HAND, (w-V(.075, .05, .08), w+V(.075, .05, .17)), .0032, 1700, 'hand'+n))
    for g, m, (lo, hi), h, k, part in L+[(*q[:4], q[4]//2, 'root') for q in chair()]:
        v, t = mesh(g, lo, hi, h); v, t = decimate(v, t, k); v = snap(g, v, 2); n = normals(g, v); fn = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); fl = (fn*n[t[:, 0]]).sum(1) < 0; t[fl] = t[fl][:, ::-1]; fig.add(v, t, n, m, body_weights(v, J, part), np.stack([v[:, 0]+.5, v[:, 1]*.6], 1))
