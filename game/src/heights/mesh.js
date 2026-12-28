// Shapes for the city above the roofs: every quad goes into one shared vertex buffer, every box that matters also into the collision.
// One vertex is 28 bytes: position 3f | normal xyz + openness, 4 x i8 | place on its face and size of that face in 1/32 m, 4 x i16 | material, seed, tint, par: 4 x u8
// Three index lists: SOLID always drawn, FINE only from near, VEIL blended (tower tops that dissolve in cloud, glass walls). Lists are cut into chunks for culling.
export const STONE = 0, GLASS = 1, METAL = 2, DECK = 3, ROAD = 4, STRIP = 5, LINE = 6, SOFFIT = 7, LOBBY = 8, GARDEN = 9, PLATE = 10, WALL = 11, RAW = 12;
export const COOL = 0, TEAL = 1, AMBER = 2, CORAL = 3, GREEN = 4, WARM = 5, DIM = 6;          // tints, see TINTS in shade.js
export const SOLID = 0, FINE = 1, VEIL = 2, CLOUD = 176;                            // CLOUD: walls are cut at this height, above it they may fade
export const LEFT = 1, RIGHT = 2, FOOT = 4, HEAD = 8;                               // which edges of a face have a light line beside them (low half of par)
export class Mesh {
  constructor(n = 60000) { this.f = new Float32Array(n*7); this.bind(); this.n = 0; this.chunks = []; this.cur = null; }
  bind() { const b = this.f.buffer; this.i8 = new Int8Array(b); this.i16 = new Int16Array(b); this.u8 = new Uint8Array(b); }
  chunk(name) { this.cur = { name, ix: [[], [], []], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; this.chunks.push(this.cur); return this.cur; }
  vert(x, y, z, nx, ny, nz, ao, u, v, w, h, mat, seed, tint, par) {
    if ((this.n+1)*7 > this.f.length) { const g = new Float32Array(this.f.length*2); g.set(this.f); this.f = g; this.bind(); }
    const n = this.n++, f = n*7, o = n*28, s = n*14; this.f[f] = x; this.f[f+1] = y; this.f[f+2] = z; this.i8[o+12] = nx*127; this.i8[o+13] = ny*127; this.i8[o+14] = nz*127; this.i8[o+15] = ao*127; this.i16[s+8] = u*32; this.i16[s+9] = v*32; this.i16[s+10] = w*32; this.i16[s+11] = h*32; this.u8[o+24] = mat; this.u8[o+25] = seed; this.u8[o+26] = tint; this.u8[o+27] = par;
    const { lo, hi } = this.cur; if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z; return n;
  }
  // four corners, anticlockwise seen from outside, starting low left. o: { mat, seed, tint, par, ao: [low, high] }, u v w h: where the quad lies on its face
  quad(a, b, c, d, o, list = SOLID, u0 = 0, v0 = 0, u1, v1, w, h) {
    const ex = b[0]-a[0], ey = b[1]-a[1], ez = b[2]-a[2], fx = d[0]-a[0], fy = d[1]-a[1], fz = d[2]-a[2]; let nx = ey*fz-ez*fy, ny = ez*fx-ex*fz, nz = ex*fy-ey*fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    u1 ??= u0+Math.hypot(ex, ey, ez); v1 ??= v0+Math.hypot(fx, fy, fz); w ??= u1; h ??= v1; const A = o.ao?.[0] ?? 1, H = o.ao?.[1] ?? 1, m = o.mat ?? STONE, s = o.seed ?? 0, t = o.tint ?? 0, p = o.par ?? 0;
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, A, u0, v0, w, h, m, s, t, p); this.vert(b[0], b[1], b[2], nx, ny, nz, A, u1, v0, w, h, m, s, t, p); this.vert(c[0], c[1], c[2], nx, ny, nz, H, u1, v1, w, h, m, s, t, p); this.vert(d[0], d[1], d[2], nx, ny, nz, H, u0, v1, w, h, m, s, t, p); this.cur.ix[list].push(i, i+1, i+2, i, i+2, i+3);
  }
}
const SIDES = ['x+', 'z+', 'x-', 'z-'];
// Everything is built in a frame: local x right, z forward, turned by yaw, y is height above the sea as everywhere.
export function frame(M, solid, ox, oz, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), F = { M, solid, ox, oz, yaw, boxes: [] }, P = F.at = (x, y, z) => [ox+x*c+z*s, y, oz-x*s+z*c];
  F.solidBox = (x0, y0, z0, x1, y1, z1, kind = 'building') => { const p = P((x0+x1)/2, (y0+y1)/2, (z0+z1)/2), b = solid.add({ c: p, h: [(x1-x0)/2, (y1-y0)/2, (z1-z0)/2], yaw, kind, block: -1 }); F.boxes.push(b); return b; };
  // an upright wall on one side of a box, cut where the cloud begins
  F.wall = (side, x0, y0, z0, x1, y1, z1, o, list = SOLID, base = y0, top = y1) => {
    const w = side[0] === 'x' ? z1-z0 : x1-x0, q = y => side === 'x+' ? [P(x1, y, z1), P(x1, y, z0)] : side === 'x-' ? [P(x0, y, z0), P(x0, y, z1)] : side === 'z+' ? [P(x0, y, z1), P(x1, y, z1)] : [P(x1, y, z0), P(x0, y, z0)];
    const cut = list === SOLID && y0 < CLOUD && y1 > CLOUD ? [[y0, CLOUD, list], [CLOUD, y1, VEIL]] : [[y0, y1, list === SOLID && y0 >= CLOUD ? VEIL : list]];
    for (const [a, b, l] of cut) { const [p, r] = q(a), [t, e] = q(b); M.quad(p, r, e, t, { ...o, ao: [a === y0 ? o.ao?.[0] ?? 1 : 1, b === y1 ? o.ao?.[1] ?? 1 : 1] }, l, 0, a-base, w, b-base, w, top-base); }
  };
  F.top = (x0, z0, x1, z1, y, o, list = SOLID) => M.quad(P(x0, y, z1), P(x1, y, z1), P(x1, y, z0), P(x0, y, z0), o, y >= CLOUD && list === SOLID ? VEIL : list);
  F.under = (x0, z0, x1, z1, y, o, list = SOLID) => M.quad(P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1), o, y >= CLOUD && list === SOLID ? VEIL : list);
  // a box. o.skin: one look, or { 'x+': look, ... , side, top, under }; a look is { mat, seed, tint, par, ao }. o.no: sides to leave out. o.solid: kind, or true for a building
  F.box = (x0, y0, z0, x1, y1, z1, o = {}, list = SOLID) => {
    const skin = o.skin ?? o, no = o.no ?? '', look = n => skin.mat === undefined ? skin[n] ?? skin.side ?? { mat: STONE } : skin;
    for (const n of SIDES) if (!no.includes(n)) F.wall(n, x0, y0, z0, x1, y1, z1, look(n), list);
    if (!no.includes('top')) F.top(x0, z0, x1, z1, y1, look('top'), list); if (!no.includes('under')) F.under(x0, z0, x1, z1, y0, look('under'), list);
    if (o.solid) F.solidBox(x0, y0, z0, x1, y1, z1, o.solid === true ? 'building' : o.solid);
  };
  return F;
}
// a line on the map with rounded corners, cut into pieces: { x, z, yaw, s } at every cut, long pieces on the straight, short ones in bends
export function track(pts, { straight = 16, bend = 4.5 } = {}) {
  const line = [], n = pts.length, dir = (a, b) => { const x = b[0]-a[0], z = b[1]-a[1], l = Math.hypot(x, z) || 1; return [x/l, z/l, l]; }; let from = pts[0];
  const run = (a, b) => { const [dx, dz, l] = dir(a, b), k = Math.max(1, Math.round(l/straight)), yaw = Math.atan2(dx, dz); if (l < .05) return; for (let i = 0; i <= k; i++) line.push([a[0]+dx*l*i/k, a[1]+dz*l*i/k, yaw]); };
  for (let i = 1; i < n; i++) {
    const p = pts[i]; if (i === n-1) { run(from, p); break; } const d0 = dir(pts[i-1], p), d1 = dir(p, pts[i+1]), y0 = Math.atan2(d0[0], d0[1]), y1 = Math.atan2(d1[0], d1[1]), turn = Math.atan2(Math.sin(y1-y0), Math.cos(y1-y0)), R = p[2] ?? 30, back = R*Math.tan(Math.abs(turn)/2), a = [p[0]-d0[0]*back, p[1]-d0[1]*back]; run(from, a);
    const sg = Math.sign(turn), cx = a[0]+Math.cos(y0)*R*sg, cz = a[1]-Math.sin(y0)*R*sg, k = Math.max(2, Math.ceil(R*Math.abs(turn)/bend)); for (let j = 1; j <= k; j++) { const y = y0+turn*j/k; line.push([cx-Math.cos(y)*R*sg, cz+Math.sin(y)*R*sg, y]); } from = [p[0]+d1[0]*back, p[1]+d1[1]*back]; }
  const out = []; let s = 0; for (const [x, z, yaw] of line) { const l = out[out.length-1]; if (l) { const d = Math.hypot(x-l.x, z-l.z); if (d < .05) continue; s += d; } out.push({ x, z, yaw, s }); } return out;
}
