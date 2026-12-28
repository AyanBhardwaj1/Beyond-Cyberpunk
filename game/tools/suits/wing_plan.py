"""Folding shutters, geometry only (numpy). A side is a chain of panels that fold like a pocket knife. A panel is an arm with level slats under it: shut they lie stacked, open they spread downwards like a blind, moved by one joint that only slides. Every end is square."""
import numpy as np
V = lambda *q: np.array(q, float); unit = lambda v: np.asarray(v, float)/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def frame(d, n): n = unit(n-d*(d@n)); return np.stack([np.cross(d, n), n, d], 1)
def rotm(x, a): x = unit(x); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def spin(R):
    a = np.arccos(np.clip((np.trace(R)-1)/2, -1, 1))
    if a > np.pi-1e-3: S = R+np.eye(3); return unit(S[:, int(np.argmax(np.diag(S)))]), float(a)      # half a turn: the usual formula gives no axis
    return unit(V(R[2, 1]-R[1, 2], R[0, 2]-R[2, 0], R[1, 0]-R[0, 1])), float(a)
BACK = V(0, 0, -1.)
class Shutter:
    """Left side. panels = [dict(at=(x, y) of its joint when shut, long, shut, open = directions in degrees (0 out, 90 up), way = +1 counter-clockwise with x out and y up, z = height above the back in m, slats = number, slide = how far the lowest slat goes down)], inside out."""
    def __init__(C, **k):
        C.__dict__.update(dict(deep=.125, stair=.012, pile=.0060, thick=.0046, mount=None), **k); t, sw = np.radians(C.tilt), np.radians(C.sweep); C.up = V(0, np.cos(t), -np.sin(t)); C.out = unit(V(np.cos(sw), 0, -np.sin(sw))); C.n = unit(np.cross(C.up, C.out)); C.n = C.n*(-1 if C.n[2] > 0 else 1); C.par, C.P, C.moves, C.slider = {}, {}, {}, {}; R0 = None
        for i, p in enumerate(C.panels, 1):
            a, o = np.radians(p['shut']), np.radians(p['open']); d0 = V(np.cos(a), np.sin(a), 0); d1 = unit(C.out*np.cos(o)+C.up*np.sin(o)); R = frame(d1, unit(C.n+C.up*p.get('twist', 0)))@frame(d0, BACK).T; own = R if R0 is None else R0.T@R; x, w = spin(own); R0 = R
            if (x[2] < 0) == (p['way'] > 0): x, w = -x, 2*np.pi-w
            p.setdefault('deep', C.deep); p.setdefault('stair', C.stair); p.setdefault('pile', C.pile); p.setdefault('lead', (p['deep']+p['stair']*(p['slats']-1))/2)      # the hinge in the middle of the stack: then shut panels cover each other exactly
            p['d'], p['c'] = d0, V(-d0[1], d0[0], 0); C.par[i] = i-1 if i > 1 else None; C.P[i] = V(*p['at'], C.z0-p['z']); C.moves[i] = (x, w, 0.)      # c: across, towards the leading edge
        k = len(C.panels)
        for i, p in sorted(enumerate(C.panels, 1), key=lambda q: 'spar' in q[1]):      # a panel with a spar was added last, so its slide gets the last number
            if p.get('slide'): k += 1; C.slider[i] = k; C.par[k] = i; C.P[k] = C.P[i]+p['d']*p['long']*.5+p['c']*(p['lead']-p['deep']*.5-p['stair']*(p['slats']-1)); C.moves[k] = (-p['c'], 0., p['slide'])
    def matrix(C, b, k=1.):
        if b is None: return np.eye(3), np.zeros(3)
        A, t = C.matrix(C.par[b], k); x, w, s = C.moves[b]; R = rotm(x, w*k); p = C.P[b]; return A@R, A@(p-R@p+x*s*k)+t
    def open(C, b, p, k=1.): A, t = C.matrix(b, k); return p@A.T+t
    def slat(C, i, j):                                           # the four corners of slat j of panel i when shut (root front, tip front, tip back, root back), and its share of the slide
        p = C.panels[i-1]; n = p['slats']; z = BACK*(j*p['pile']+C.thick*.5+.004+p.get('over', 0)); a, b = p.get('ends', (0, p['long'])) if p.get('arm') != j else (0, p['long']); a = p['steps'][j] if 'steps' in p else a; b = p['outs'][j] if 'outs' in p else b; f = p['lead']-p['stair']*j; r = f-p['deep']; o = C.P[i]+z; return np.array([o+p['d']*u+p['c']*v for u, v in ((a, f), (b, f), (b, r), (a, r))]), (j/(n-1) if n > 1 else 0.)
    def spar(C, i):                                              # the bar that carries panel i out, on the turning joint alone
        p = C.panels[i-1]; o = C.P[i]+BACK*(C.thick*.5+.004); w = p['spar']/2; return np.array([o+p['d']*u+p['c']*v for u, v in ((0, w), (p['long'], w), (p['long'], -w), (0, -w))])
