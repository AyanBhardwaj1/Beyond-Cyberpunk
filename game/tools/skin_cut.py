"""One seamless skin, cut like cloth: lines drawn on a closed mesh become real edges of it, panels are what lies between the seams, light lines are let into the surface.

  c = Cloth(v, t, snap)            a welded, closed triangle mesh; snap(points) -> points puts new points back on the surface
  c.seam(name, P, N)               a seam along the polyline P (n, 3) with surface normals N. Splits every triangle it crosses, never leaves a gap
  c.light(name, P, N, width)       a lens-shaped opening along P: `width` per point, it should be 0 at open ends
  c.panels()                       -> label per triangle: pieces of cloth between the seams (light openings are pieces of their own, see c.lit)
  c.edges(name)                    -> polylines (lists of vertex numbers) of a seam as it was cut
"""
import numpy as np
from scipy.spatial import cKDTree
from figure import length

class Line:
    """A curve on the surface as a coordinate: s along it, d sideways (signed) from the nearest place, h off the curve's tangent plane (an edge that spans a bulge is still on its line)."""
    def __init__(L, P, N, step=.0015):
        P, N = np.asarray(P, float), np.asarray(N, float); u = np.concatenate([[0], np.cumsum(length(np.diff(P, axis=0)))]); n = max(3, int(u[-1]/step)+1); s = np.linspace(0, u[-1], n); f = lambda A: np.stack([np.interp(s, u, A[:, i]) for i in range(3)], 1)
        L.P, L.N, L.s, L.L, L.knots = f(P), f(N), s, u[-1], u; L.N /= length(L.N)[:, None]; T = np.gradient(L.P, axis=0); L.T = T/length(T)[:, None]; S = np.cross(L.N, L.T); L.S = S/length(S)[:, None]; L.tree = cKDTree(L.P)
    def at(L, p, far=.16):                                     # -> s (may run over both ends), d, height off the curve's tangent plane
        r, i = L.tree.query(p, distance_upper_bound=far); m = i < len(L.P); i = np.where(m, i, 0); q = p-L.P[i]; a = (q*L.T[i]).sum(1); s = L.s[i]+a; q = q-L.T[i]*a[:, None]; h = (q*L.N[i]).sum(1); d = (q*L.S[i]).sum(1); return np.where(m, s, 1e3), np.where(m, d, 1e3), np.where(m, h, 1e3)

class Cloth:
    def __init__(c, v, t, snap=None): c.v, c.t, c.snap, c.marks, c.lit, c.log = np.asarray(v, float).copy(), np.asarray(t, int).copy(), snap or (lambda p: p), {}, {}, []

    def _edges(c):
        e = np.sort(np.concatenate([c.t[:, [0, 1]], c.t[:, [1, 2]], c.t[:, [2, 0]]]), 1); n = len(c.v); k, i = np.unique(e[:, 0]*n+e[:, 1], return_inverse=True); return np.stack([k//n, k % n], 1), i.reshape(3, -1).T      # edges, and per triangle its edges 01, 12, 20

    def cut(c, f, ok, pull=.22, name=None):
        """Make the zero line of f (one value per vertex, about metres) a line of edges wherever ok(points) holds. Returns the vertex numbers on it.
        Vertices closer than `pull` of the shortest edge around them are moved onto the line instead of being cut off as slivers."""
        F = f(c.v).copy(); E, TE = c._edges(); a, b = E.T; le = length(c.v[a]-c.v[b]); short = np.full(len(c.v), 1.); np.minimum.at(short, a, le); np.minimum.at(short, b, le); near = (np.abs(F) < short*pull) & (np.abs(F) < .5)
        held = np.zeros(len(c.v), bool)                        # what already lies on another line only slides if it stays there, so it stays
        for m in c.marks.values(): held[list({i for e in m for i in e})] = True
        i = np.where(near & ~held)[0]
        if len(i):
            i = i[ok(c.v[i])]; h = 4e-4; g = np.stack([(f(c.v[i]+h*np.eye(3)[k])-f(c.v[i]-h*np.eye(3)[k]))/(2*h) for k in range(3)], 1); good = (np.abs(g).max(1) < 3) & (length(g) > .3); i, g = i[good], g[good]
            c.v[i] = c.snap(c.v[i]-g*(F[i]/np.maximum((g*g).sum(1), 1e-6))[:, None]); F[i] = 0
        j = np.where(near & held)[0]; j = j[np.abs(F[j]) < short[j]*.10]; F[j] = 0
        x = F[a]*F[b] < 0; x &= (np.abs(F[a]) < .5) & (np.abs(F[b]) < .5); w = np.where(x, F[a]/np.where(x, F[a]-F[b], 1), 0); p = c.v[a]+(c.v[b]-c.v[a])*w[:, None]; k = np.where(x)[0]; k = k[ok(p[k])]
        new = np.full(len(E), -1); new[k] = len(c.v)+np.arange(len(k)); on = set(np.where((F == 0) & ok(c.v))[0].tolist()) | set(new[k].tolist()); c.v = np.concatenate([c.v, c.snap(p[k])]) if len(k) else c.v
        for m in c.marks.values():                             # lines that were cut before stay lines
            for i in k:
                e = (E[i, 0], E[i, 1])
                if e in m: m.discard(e); m.add(tuple(sorted((int(e[0]), int(new[i]))))); m.add(tuple(sorted((int(e[1]), int(new[i])))))
        N = new[TE]; cnt = (N >= 0).sum(1); T, out = c.t, [c.t[cnt == 0]]
        for r in range(3):
            q = np.where((cnt == 1) & (N[:, r] >= 0))[0]; A, B, C, m = T[q, r], T[q, (r+1) % 3], T[q, (r+2) % 3], N[q, r]; out += [np.stack([A, m, C], 1), np.stack([m, B, C], 1)]
            q = np.where((cnt == 2) & (N[:, (r+1) % 3] < 0))[0]; A, B, C, m, n = T[q, r], T[q, (r+1) % 3], T[q, (r+2) % 3], N[q, r], N[q, (r+2) % 3]; out.append(np.stack([A, m, n], 1)); d1, d2 = length(c.v[m]-c.v[C]) if len(q) else np.zeros(0), length(c.v[n]-c.v[B]) if len(q) else np.zeros(0); s = d1 < d2
            out += [np.stack([m[s], B[s], C[s]], 1), np.stack([m[s], C[s], n[s]], 1), np.stack([m[~s], B[~s], n[~s]], 1), np.stack([B[~s], C[~s], n[~s]], 1)]
        if (cnt == 3).any(): raise SystemExit(f'cut {name}: three crossings in one triangle')
        c.t = np.concatenate(out); fa = length(np.cross(c.v[c.t[:, 1]]-c.v[c.t[:, 0]], c.v[c.t[:, 2]]-c.v[c.t[:, 0]])); c.t = c.t[(c.t[:, 0] != c.t[:, 1]) & (c.t[:, 1] != c.t[:, 2]) & (c.t[:, 0] != c.t[:, 2])]; E, _ = c._edges(); s = np.zeros(len(c.v), bool); s[list(on)] = True; e = E[s[E[:, 0]] & s[E[:, 1]]]
        if name is not None and len(e): mid = (c.v[e[:, 0]]+c.v[e[:, 1]])/2; good = (np.abs(f(mid)) < .0010+.12*length(c.v[e[:, 0]]-c.v[e[:, 1]])) & ok(mid); c.marks.setdefault(name, set()).update(tuple(map(int, q)) for q in e[good])
        return np.array(sorted(on), int)

    def seam(c, name, P, N, over=.006, tall=.02):
        L = Line(P, N); c.cut(lambda p: L.at(p)[1], lambda p: (lambda q: (q[0] > -over) & (q[0] < L.L+over) & (np.abs(q[2]) < tall) & (np.abs(q[1]) < .02))(L.at(p)), name=name); return L

    def light(c, name, P, N, width, tall=.02):
        L = Line(P, N); wd = np.broadcast_to(np.asarray(width, float), len(P)); half = lambda s: np.interp(s, L.knots, wd)*.5; ok = lambda p: (lambda q: (q[0] > 0) & (q[0] < L.L) & (np.abs(q[2]) < tall) & (np.abs(q[1]) < .03))(L.at(p))
        c.cut(lambda p: L.at(p)[1], ok, pull=.30)              # first the middle, so that no edge jumps over the whole width
        side = lambda k: (lambda p: (lambda q: q[1]*k-half(q[0]))(L.at(p)))
        for k in (1, -1): c.cut(side(k), ok, pull=.30, name=f'{name}/{"ab"[k < 0]}')
        c.lit[name] = (L, half)
        return L

    def inside(c, name, p):                                    # is a point within the opening of a light line?
        L, half = c.lit[name]; s, d, h = L.at(p); return (s > 0) & (s < L.L) & (np.abs(d) < half(s)) & (np.abs(h) < .02)

    def panels(c, walls=None):
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        bar = {e for n, m in c.marks.items() if walls is None or walls(n) for e in m}; E, TE = c._edges(); n = len(c.v); key = np.array(sorted(a*n+b for a, b in bar), np.int64); w = np.isin(E[:, 0]*n+E[:, 1], key); o = np.argsort(TE.reshape(-1), kind='stable'); e = TE.reshape(-1)[o]; f = o//3; s = np.where(e[1:] == e[:-1])[0]; s = s[~w[e[s]]]
        return connected_components(coo_matrix((np.ones(len(s)), (f[s], f[s+1])), (len(c.t), len(c.t))), False)[1]

    def edges(c, name, drop=()):
        """The cut line as chains of vertices, longest first."""
        nb = {}
        for a, b in c.marks.get(name, ()):
            if (a, b) in drop: continue
            nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
        out, used = [], set()
        for start in sorted(nb, key=lambda q: len(nb[q]) != 1):
            for nx in nb[start]:
                if (min(start, nx), max(start, nx)) in used: continue
                ch = [start]; q, r = start, nx
                while r is not None: used.add((min(q, r), max(q, r))); ch.append(r); z = [x for x in nb[r] if (min(r, x), max(r, x)) not in used]; q, r = r, (z[0] if z else None)
                out.append(ch)
        return sorted(out, key=len, reverse=True)
