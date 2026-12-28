// Builds the moving things of the ward out of boxes, sections drawn along a line, tubes and turned shapes. Runs once, at load.
// A vertex is 24 bytes: position 3f | normal xyz + openness 4 x i8 | colour rgb + material 4 x u8 | uv 2 x i16 (steps of 1/256).
// Faces turn counter-clockwise seen from outside. x right, y up, z forward.
export const M = { PAINT: 0, TRIM: 1, METAL: 2, PLAIN: 3, LAMP: 4, LINE: 5, INSIDE: 6, PANE: 7, CLOTH: 8, BODY: 9, LED: 10, GLASS: 11, HOLO: 12, FUR: 13 };
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
export class Mesh {
  constructor() { this.v = []; this.i = []; this.n = 0; this.mat = 0; this.col = [1, 1, 1]; this.uv = [0, 0]; this.ao = null; this.mx = null; }
  // what the next pieces are made of. uv is a pair for things that need one (the limb of a body, metres along a window)
  use(mat, col = this.col, uv = [0, 0]) { this.mat = mat; this.col = col; this.uv = uv; return this; }
  vert(p, n, uv = this.uv, col = this.col) { let q = p, m = n; if (this.mx) { q = this.mx.p(p); m = this.mx.n(n); } this.v.push(q[0], q[1], q[2], m[0], m[1], m[2], this.ao ? this.ao(q, m) : 1, col[0], col[1], col[2], this.mat, uv[0], uv[1]); return this.n++; }
  tri(a, b, c) { this.i.push(a, b, c); return this; }
  // place what `fn` builds: moved, turned round y by yaw (then tipped by pitch round x)
  at(x, y, z, yaw, fn, s = 1, pitch = 0) { const c = Math.cos(yaw), d = Math.sin(yaw), e = Math.cos(pitch), f = Math.sin(pitch), old = this.mx, r = q => { const Y = q[1]*e-q[2]*f, Z = q[1]*f+q[2]*e; return [q[0]*c+Z*d, Y, -q[0]*d+Z*c]; }; this.mx = { p: q => { const t = r(q), k = [t[0]*s+x, t[1]*s+y, t[2]*s+z]; return old ? old.p(k) : k; }, n: q => old ? old.n(r(q)) : r(q) }; fn(this); this.mx = old; return this; }
  // build a half, get the other one: x turned round
  mirror(fn) { const v0 = this.v.length, i0 = this.i.length, n0 = this.n; fn(this); const v1 = this.v.length, i1 = this.i.length, n1 = this.n; for (let k = v0; k < v1; k += 13) { for (let j = 0; j < 13; j++) this.v.push(this.v[k+j]); const e = this.v.length-13; this.v[e] *= -1; this.v[e+3] *= -1; } this.n += n1-n0; for (let k = i0; k < i1; k += 3) this.i.push(this.i[k]+n1-n0, this.i[k+2]+n1-n0, this.i[k+1]+n1-n0); return this; }
  quad(a, b, c, d, uvs) { const n = norm(cross(sub(b, a), sub(c, a))), k = this.n; [a, b, c, d].forEach((p, i) => this.vert(p, n, uvs ? uvs[i] : this.uv)); this.i.push(k, k+1, k+2, k, k+2, k+3); return this; }
  // a box; with a bevel its edges are cut and catch the light. skip: names of sides to leave out, of 'xXyYzZ' (capital: the far side)
  box(x0, y0, z0, x1, y1, z1, e = 0, skip = '') {
    const X = [x0, x1], Y = [y0, y1], Z = [z0, z1], N = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]], id = {}, inn = (a, k) => a[k]+(k ? -e : e);
    const corner = (i, j, k, f) => { const K = i*4+j*2+k+f*8; return id[K] ??= this.vert([f === 0 ? X[i] : inn(X, i), f === 1 ? Y[j] : inn(Y, j), f === 2 ? Z[k] : inn(Z, k)], N[f*2+(f === 0 ? i : f === 1 ? j : k)]); };
    const face = (a, b, c, d, out) => { const p = q => this.v.slice(q*13, q*13+3), n = cross(sub(p(b), p(a)), sub(p(c), p(a))), m = this.mx ? this.mx.n(out) : out; if (n[0]*m[0]+n[1]*m[1]+n[2]*m[2] < 0) this.i.push(a, c, b, a, d, c); else this.i.push(a, b, c, a, c, d); };
    for (const s of [0, 1]) { if (!skip.includes('xX'[s])) face(corner(s, 0, 0, 0), corner(s, 1, 0, 0), corner(s, 1, 1, 0), corner(s, 0, 1, 0), N[s]); if (!skip.includes('yY'[s])) face(corner(0, s, 0, 1), corner(1, s, 0, 1), corner(1, s, 1, 1), corner(0, s, 1, 1), N[2+s]); if (!skip.includes('zZ'[s])) face(corner(0, 0, s, 2), corner(1, 0, s, 2), corner(1, 1, s, 2), corner(0, 1, s, 2), N[4+s]); }
    if (e) { const S = [-1, 1]; for (const i of [0, 1]) for (const j of [0, 1]) { face(corner(i, j, 0, 0), corner(i, j, 1, 0), corner(i, j, 1, 1), corner(i, j, 0, 1), [S[i], S[j], 0]); face(corner(0, i, j, 1), corner(1, i, j, 1), corner(1, i, j, 2), corner(0, i, j, 2), [0, S[i], S[j]]); face(corner(i, 0, j, 0), corner(i, 1, j, 0), corner(i, 1, j, 2), corner(i, 0, j, 2), [S[i], 0, S[j]]); for (const k of [0, 1]) { const a = corner(i, j, k, 0); face(a, corner(i, j, k, 1), corner(i, j, k, 2), a, [S[i], S[j], S[k]]); this.i.length -= 3; } } }
    return this;
  }
  // a section [[x, y], ...] drawn along z. Counter-clockwise seen from +z means outwards. Soft where neighbours turn less than `soft` radians.
  // ends: a [scale x, scale y] at z1 narrows it there, about `mid`
  sweep(pts, z0, z1, { soft = .9, uv, end = [1, 1], mid = [0, 0] } = {}) {
    const m = pts.length-1, nrm = []; for (let i = 0; i < m; i++) { const dx = pts[i+1][0]-pts[i][0], dy = pts[i+1][1]-pts[i][1], l = Math.hypot(dx, dy) || 1; nrm.push([dy/l, -dx/l]); } const cs = Math.cos(soft), far = p => [mid[0]+(p[0]-mid[0])*end[0], mid[1]+(p[1]-mid[1])*end[1]];
    const round = pts[0][0] === pts[m][0] && pts[0][1] === pts[m][1], mix = (a, b) => { if (!b || a[0]*b[0]+a[1]*b[1] < cs) return a; const x = a[0]+b[0], y = a[1]+b[1], l = Math.hypot(x, y); return [x/l, y/l]; };
    for (let i = 0; i < m; i++) { const p = pts[i], q = pts[i+1], a = mix(nrm[i], nrm[i-1] ?? (round ? nrm[m-1] : null)), b = mix(nrm[i], nrm[i+1] ?? (round ? nrm[0] : null)), P = far(p), Q = far(q), k = this.n, U = uv ? (r, z) => uv(r, z) : () => this.uv, tilt = (P, p, n) => { const s = -((P[0]-p[0])*n[0]+(P[1]-p[1])*n[1])/(z1-z0); return norm([n[0], n[1], s]); };
      this.vert([p[0], p[1], z0], tilt(P, p, a), U(p, z0)); this.vert([q[0], q[1], z0], tilt(Q, q, b), U(q, z0)); this.vert([Q[0], Q[1], z1], tilt(Q, q, b), U(q, z1)); this.vert([P[0], P[1], z1], tilt(P, p, a), U(p, z1)); z1 > z0 ? this.i.push(k, k+1, k+2, k, k+2, k+3) : this.i.push(k, k+2, k+1, k, k+3, k+2); }
    return this;
  }
  // a flat lid over a round outline at z, facing dir (+1 or -1)
  lid(pts, z, dir) { const c = [0, 0]; for (const p of pts) { c[0] += p[0]/pts.length; c[1] += p[1]/pts.length; } const o = this.vert([c[0], c[1], z], [0, 0, dir]), k = this.n; for (const p of pts) this.vert([p[0], p[1], z], [0, 0, dir]); for (let i = 0; i < pts.length-1; i++) dir > 0 ? this.i.push(o, k+i, k+i+1) : this.i.push(o, k+i+1, k+i); return this; }
  // a ring between two outlines with the same number of points: a wall with a hole in it
  frame(outer, inner, z, dir) { const k = this.n, m = outer.length; for (let i = 0; i < m; i++) { this.vert([outer[i][0], outer[i][1], z], [0, 0, dir]); this.vert([inner[i][0], inner[i][1], z], [0, 0, dir]); } for (let i = 0; i < m-1; i++) { const a = k+i*2; dir > 0 ? this.i.push(a, a+2, a+3, a, a+3, a+1) : this.i.push(a, a+3, a+2, a, a+1, a+3); } return this; }
  // a round bar from a to b; r1: thickness at b. cap: close the ends
  tube(a, b, r, sides = 6, r1 = r, cap = false) { const d = norm(sub(b, a)), u = norm(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), w = cross(d, u), k = this.n, sl = (r-r1)/(Math.hypot(...sub(b, a)) || 1); for (let i = 0; i <= sides; i++) { const t = i/sides*Math.PI*2, c = Math.cos(t), s = Math.sin(t), n = [u[0]*c+w[0]*s, u[1]*c+w[1]*s, u[2]*c+w[2]*s], m = norm([n[0]+d[0]*sl, n[1]+d[1]*sl, n[2]+d[2]*sl]); this.vert([a[0]+n[0]*r, a[1]+n[1]*r, a[2]+n[2]*r], m); this.vert([b[0]+n[0]*r1, b[1]+n[1]*r1, b[2]+n[2]*r1], m); } for (let i = 0; i < sides; i++) { const q = k+i*2; this.i.push(q, q+2, q+3, q, q+3, q+1); }
    if (cap) for (const [c, R, s] of [[a, r, -1], [b, r1, 1]]) { const o = this.vert(c, [d[0]*s, d[1]*s, d[2]*s]), e = this.n; for (let i = 0; i <= sides; i++) { const t = i/sides*Math.PI*2, x = Math.cos(t)*R, y = Math.sin(t)*R; this.vert([c[0]+u[0]*x+w[0]*y, c[1]+u[1]*x+w[1]*y, c[2]+u[2]*x+w[2]*y], [d[0]*s, d[1]*s, d[2]*s]); } for (let i = 0; i < sides; i++) s > 0 ? this.i.push(o, e+i, e+i+1) : this.i.push(o, e+i+1, e+i); } return this; }
  // rings of points [[x, y, z], ...] joined into a skin, soft all over. closed: each ring comes back to its start. Points run counter-clockwise seen from the far end
  skin(rings, closed = true) { const m = rings[0].length, w = closed ? m : m-1, nr = rings.map(r => r.map(() => [0, 0, 0])), f = []; for (let i = 0; i < rings.length-1; i++) for (let j = 0; j < w; j++) { const e = (j+1)%m, a = [i, j], b = [i, e], c = [i+1, e], d = [i+1, j], P = q => rings[q[0]][q[1]], n = cross(sub(P(c), P(a)), sub(P(d), P(b))); f.push([a, b, c, d]); for (const q of [a, b, c, d]) for (let k = 0; k < 3; k++) nr[q[0]][q[1]][k] += n[k]; } const k = this.n; rings.forEach((r, i) => r.forEach((p, j) => this.vert(p, norm(nr[i][j])))); for (const [a, b, c, d] of f) { const I = q => k+q[0]*m+q[1]; this.i.push(I(a), I(b), I(c), I(a), I(c), I(d)); } return this; }
  // a shape turned round the y axis: [[radius, y], ...] from bottom to top
  turn(pts, sides = 8, x = 0, z = 0) { return this.skin(pts.map(([r, y]) => Array.from({ length: sides }, (_, i) => { const t = -i/sides*Math.PI*2; return [x+Math.cos(t)*r, y, z+Math.sin(t)*r]; }))); }
  get tris() { return this.i.length/3; }
}
// many meshes in one pair of buffers. Returns the bytes, the index list and where each one starts
export function pack(list) {
  let nv = 0, ni = 0; for (const m of list) { nv += m.n; ni += m.i.length; } const f = new Float32Array(nv*6), b = f.buffer, i8 = new Int8Array(b), u8 = new Uint8Array(b), i16 = new Int16Array(b), ix = new Uint32Array(ni), at = []; let v = 0, i = 0; const c8 = x => Math.max(0, Math.min(255, Math.round(x*255))), s8 = x => Math.max(-127, Math.min(127, Math.round(x*127)));
  for (const m of list) { at.push({ start: i*4, count: m.i.length }); for (const q of m.i) ix[i++] = q+v; for (let k = 0; k < m.n; k++, v++) { const o = k*13, s = m.v; f[v*6] = s[o]; f[v*6+1] = s[o+1]; f[v*6+2] = s[o+2]; const e = v*24; for (let j = 0; j < 4; j++) i8[e+12+j] = s8(s[o+3+j]); for (let j = 0; j < 3; j++) u8[e+16+j] = c8(Math.sqrt(s[o+7+j])); u8[e+19] = s[o+10]; i16[e/2+10] = Math.round(s[o+11]*256); i16[e/2+11] = Math.round(s[o+12]*256); } }
  return { verts: new Uint8Array(b), index: ix, at, nv, ni };
}
