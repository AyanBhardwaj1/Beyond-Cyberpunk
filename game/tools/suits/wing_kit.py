"""Mesh for the folding shutters of wing_plan.py: level slats with square ends, a thick back edge, a post at each end of a panel. Outside `cape cloth`, inside `cape lining`, the back edge of the lowest slat `amber seam`. Built by back_part.py."""
import os, sys
_T = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if _T not in sys.path: sys.path.append(_T)
import numpy as np, suit_flesh as sf, suit_lib as sl
from suit_flesh import V, unit, length, orient
from wing_plan import BACK
def props(C): return [(f'wing{s}{b}', 'chest' if C.par[b] is None else f'wing{s}{C.par[b]}', tuple(C.P[b]*V(m, 1, 1))) for s, m in (('L', 1), ('R', -1)) for b in sorted(C.P)]
def moves(C): return {f'wing{s}{b}': dict(axis=np.round(x*(V(m, 1, 1) if sl_ else V(1, m, m)), 5).tolist(), open=round(float(w), 5), slide=round(float(sl_), 4)) for s, m in (('L', 1), ('R', -1)) for b, (x, w, sl_) in sorted(C.moves.items())}      # a turn mirrors as (x, -y, -z), a shift as (-x, y, z)
def sockets(C):                                                  # the outer end of each wing, in the middle of its upper corner: the light trails start there
    i = len(C.panels); q, _ = C.slat(i, 0); p = q[1]*.8+q[2]*.2; J = C.P[i]; d = C.panels[-1]['d']; r = lambda a: np.round(a, 4).tolist(); m = V(-1, 1, 1); return dict(tipL=[f'wingL{i}', r(p-J), r(d)], tipR=[f'wingR{i}', r((p-J)*m), r(d*m)])
def make(F, C, no, fine=True):
    B = F.B; F.flat = 0; nb = len(F.bones)
    for b in C.P: F.swap[B[f'wingL{b}']], F.swap[B[f'wingR{b}']] = B[f'wingR{b}'], B[f'wingL{b}']
    def row(i, s): w = np.zeros(nb); w[B[f'wingL{i}']] = 1-s; w[B[f'wingL{C.slider.get(i, i)}']] += s; return w
    def faces(P, W, out, m, name, ao=False):                     # quads (n, 4, 3) in order round their edge, weights per corner, flat
        P = np.asarray(P, float); n = unit(np.cross(P[:, 2]-P[:, 0], P[:, 3]-P[:, 1])); n = n*np.where((n*np.asarray(out)).sum(1) < 0, -1, 1)[:, None]; k = len(P); v = P.reshape(-1, 3); nn = np.repeat(n, 4, 0); t = (np.array([(0, 1, 2), (0, 2, 3)])[None]+4*np.arange(k)[:, None, None]).reshape(-1, 3); W = np.asarray(W).reshape(-1, nb); F.put(v, orient(v, t, nn), nn, np.repeat(np.broadcast_to(m, k), 4), lambda x: W, True, ao, name); F.flat += 4*k
    outer, inner, dark, bright, glow, plate = (no[k] for k in ('outer', 'lining', 'ribs', 'edge', 'glow', 'armour')); T = C.thick
    for i, p in enumerate(C.panels, 1):
        d, c, last = p['d'], p['c'], p['slats']-1
        for j in range(-1 if 'spar' in p else 0, p['slats']):
            q, s = C.slat(i, j) if j >= 0 else (C.spar(i), 0); w = row(i, s); a, b, b1, a1 = q-BACK*T*.5; arm = j < 0 or p.get('arm') == j or p['slats'] == 1; t = T*2.2 if arm else T; f = lambda u, v, h: (a if u == 0 else b)-c*v+BACK*h; D = p['deep'] if j >= 0 else p['spar']; low = 0. if arm else -.0125 if j == last else -.0055      # v: from the front edge backwards, h: height
            prof = [(0, 0), (0, t*.40), (.010, t), (D, t), (D, low), (D-.012, low), (D-.012, 0)] if fine else [(0, 0), (0, t), (D, t), (D, low)]; k = len(prof); mid = V(D*.5, t*.3)
            col = ([bright if j <= 0 else dark, bright if j <= 0 else dark, plate if arm else outer, dark, dark, dark, inner] if fine else [dark, plate if arm else outer, dark, inner]); L = [(prof[x], prof[(x+1) % k], col[x]) for x in range(k)]
            if j == last and not arm:                            # the back edge of the lowest slat: dark, light, dark
                x = next(z for z in range(k) if prof[z] == (D, t)); hs_ = [t, t*.30, low+.0035, low]; L[x:x+1] = [((D, hs_[y]), (D, hs_[y+1]), m) for y, m in enumerate((dark, glow, dark))]
            P, O, K = [], [], []
            for (v0, h0), (v1, h1), m in L: P.append([f(0, v0, h0), f(1, v0, h0), f(1, v1, h1), f(0, v1, h1)]); o = V((v0+v1)/2, (h0+h1)/2)-mid; e = V(v1-v0, h1-h0); nrm = V(e[1], -e[0]); nrm = nrm*(1 if nrm@o > 0 else -1); O.append(-c*nrm[0]+BACK*nrm[1]); K.append(m)
            for u, sg in ((0, -1), (1, 1)) if fine or arm else ():      # square ends; far away the posts hide them
                P.append([f(u, 0, 0), f(u, 0, t), f(u, D, t), f(u, D, 0)]); O.append(d*sg); K.append(dark)
                if fine and low: P.append([f(u, D-.012, 0), f(u, D, 0), f(u, D, low), f(u, D-.012, low)]); O.append(d*sg); K.append(dark)
            faces(P, np.broadcast_to(w, (len(P), 4, nb)), O, np.array(K), 'wingslat')
            if fine and not arm: faces([[f(0, D*.5+x, t+.0008)+d*(-0+.05), f(1, D*.5+x, t+.0008)-d*.05, f(1, D*.5+x+.004, t+.0008)-d*.05, f(0, D*.5+x+.004, t+.0008)+d*.05] for x in (-.018, .014)], np.broadcast_to(w, (2, 4, nb)), [BACK]*2, dark, 'wingline')      # two grooves along the slat
        if last > 0:                                             # posts: they grow with the panel, because their lower end hangs on the lowest slat
            q0, s0 = C.slat(i, 0); q1, s1 = C.slat(i, last); w0, w1 = row(i, s0), row(i, s1)
            for x, sg in ((0, -1), (1, 1)):
                if x == 0: q0, s0 = C.slat(i, p.get('post', 0)); w0 = row(i, s0)
                A0 = (q0[0] if x == 0 else q0[1])+c*.006; A1 = (q1[3] if x == 0 else q1[2])-c*.006; e0, e1 = d*sg*.002, d*sg*.020; h0, h1 = -BACK*T*.5-BACK*.0065, BACK*T*.5+BACK*.0025; Q0 = [A0+e0+h0, A0+e1+h0, A0+e1+h1, A0+e0+h1]; Q1 = [A1+e0+h0, A1+e1+h0, A1+e1+h1, A1+e0+h1]; O = [-BACK, d*sg, BACK, -d*sg]
                faces([[Q0[y], Q0[(y+1) % 4], Q1[(y+1) % 4], Q1[y]] for y in range(4)]+([Q0, Q1] if fine else []), [[w0, w0, w1, w1]]*4+([[w0]*4, [w1]*4] if fine else []), O+([c, -c] if fine else []), np.array([dark, bright if (i == len(C.panels) and sg > 0) else dark, plate, dark, dark, dark][:6 if fine else 4]), 'wingpost')
        if fine:
            v, t_, n = sf.turned(V(C.P[i][0], C.P[i][1], (C.slat(i, last)[0][0]+BACK*T*.5)[2]), BACK, [(.009, .0045), (.0165, .0022), (.0170, -.004)], 8); W = np.repeat(row(i, 0)[None], len(v), 0); F.put(v, t_, n, dark, lambda x, W=W: W, True, False, 'wingpin'); F.flat += 2*len(t_)
    q = np.array([V(x, y, C.z0+.002) for x, y in C.mount]); k = len(q); m = q.mean(0); inn = q+(m-q)*V(.16, .10, 0)-V(0, 0, .010); W = np.zeros((1, 4, nb)); W[..., B['chest']] = 1; ring = [[q[x], q[(x+1) % k], inn[(x+1) % k], inn[x]] for x in range(k)]; base = [[q[x], q[(x+1) % k], q[(x+1) % k]+V(0, 0, .050), q[x]+V(0, 0, .050)] for x in range(k)]; O = [((q[x]+q[(x+1) % k])/2-m) for x in range(k)]
    base, Ob = (base, O) if fine else ([], [])
    if not fine and any('spar' in p for p in C.panels): ring, O2 = [], []      # six joints a side leave no triangles for it far away
    else: O2 = O
    faces(ring+base+[list(inn)], np.repeat(W, len(ring)+len(base)+1, 0), [o+BACK*.05 for o in O2]+Ob+[BACK], dark, 'wingmount', True)
