// Static collision for the city: yaw-rotated boxes in a hash grid. Metres, y up.
// box: { c:[x,y,z] centre, h:[hx,hy,hz] half sizes, yaw, kind, block, id }. Moving ones also carry moving: true and vel: [vx,vy,vz] in m/s
import { clamp } from './math.js';
const CELL = 12, key = (x, z) => (x+4096)*8192+(z+4096);
const cells = b => [Math.floor((b.c[0]-b.ex)/CELL), Math.floor((b.c[0]+b.ex)/CELL), Math.floor((b.c[2]-b.ez)/CELL), Math.floor((b.c[2]+b.ez)/CELL)];
export class Solid {
  constructor() { this.boxes = []; this.grid = new Map(); this.stamp = 0; }
  add(b) {
    b.id = this.boxes.length; b.cos = Math.cos(b.yaw || 0); b.sin = Math.sin(b.yaw || 0); b.seen = 0; b.off = false; this.boxes.push(b);
    this.file(b); return b;
  }
  // puts a box into the lists of the cells it covers, and remembers them in b.cells
  file(b) {
    b.ex = Math.abs(b.cos)*b.h[0]+Math.abs(b.sin)*b.h[2]; b.ez = Math.abs(b.sin)*b.h[0]+Math.abs(b.cos)*b.h[2]; const g = b.cells = cells(b);
    for (let x = g[0]; x <= g[1]; x++) for (let z = g[2]; z <= g[3]; z++) { const k = key(x, z); let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(b); }
  }
  // moves a box that was added before (trams, lifters, boats). Its lists change only when it reaches other cells. Not from inside near() or a ray's skip
  move(b, x, y, z, yaw = b.yaw || 0) {
    b.c[0] = x; b.c[1] = y; b.c[2] = z; if (yaw !== (b.yaw || 0)) { b.yaw = yaw; b.cos = Math.cos(yaw); b.sin = Math.sin(yaw); b.ex = Math.abs(b.cos)*b.h[0]+Math.abs(b.sin)*b.h[2]; b.ez = Math.abs(b.sin)*b.h[0]+Math.abs(b.cos)*b.h[2]; }
    const g = b.cells; if (Math.floor((x-b.ex)/CELL) === g[0] && Math.floor((x+b.ex)/CELL) === g[1] && Math.floor((z-b.ez)/CELL) === g[2] && Math.floor((z+b.ez)/CELL) === g[3]) return b;
    for (let i = g[0]; i <= g[1]; i++) for (let j = g[2]; j <= g[3]; j++) { const k = key(i, j), l = this.grid.get(k), n = l ? l.indexOf(b) : -1; if (n >= 0) { l[n] = l[l.length-1]; l.pop(); if (!l.length) this.grid.delete(k); } }
    this.file(b); return b;
  }
  // every box whose cells touch the square around (x,z); calls fn once per box
  near(x, z, r, fn) { const s = ++this.stamp; for (let i = Math.floor((x-r)/CELL); i <= Math.floor((x+r)/CELL); i++) for (let j = Math.floor((z-r)/CELL); j <= Math.floor((z+r)/CELL); j++) { const l = this.grid.get(key(i, j)); if (l) for (const b of l) if (b.seen !== s) { b.seen = s; if (!b.off) fn(b); } } }
  // nearest hit along a unit direction: { t, p, n, box } or null
  ray(o, d, max = 200, skip) {
    const s = ++this.stamp; let best = max, hit = null, hn = null;
    let x = Math.floor(o[0]/CELL), z = Math.floor(o[2]/CELL); const sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1, dx = Math.abs(CELL/(d[0] || 1e-9)), dz = Math.abs(CELL/(d[2] || 1e-9));
    let tx = d[0] ? ((x+(sx > 0 ? 1 : 0))*CELL-o[0])/d[0] : 1e9, tz = d[2] ? ((z+(sz > 0 ? 1 : 0))*CELL-o[2])/d[2] : 1e9, t = 0;
    for (let n = 0; n < 400 && t <= best; n++) {
      const l = this.grid.get(key(x, z)); if (l) for (const b of l) { if (b.seen === s || b.off || (skip && skip(b))) continue; b.seen = s; const r = rayBox(o, d, b); if (r && r.t < best) { best = r.t; hit = b; hn = r.n; } }
      if (tx < tz) { t = tx; tx += dx; x += sx; } else { t = tz; tz += dz; z += sz; }
    }
    return hit && { t: best, p: [o[0]+d[0]*best, o[1]+d[1]*best, o[2]+d[2]*best], n: hn, box: hit };
  }
  clear(a, b, skip) { const d = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], l = Math.hypot(...d); return l < 1e-4 || !this.ray(a, d.map(x => x/l), l, skip); }   // line of sight
  // push a standing capsule (feet at p, radius r, height h) out of the world; returns contacts [{n,box,depth}]
  push(p, r, h) {
    const hits = [];
    for (let it = 0; it < 3; it++) { let any = false;
      this.near(p[0], p[2], r+.1, b => {
        const lo = p[1]+r, hi = p[1]+h-r, by0 = b.c[1]-b.h[1], by1 = b.c[1]+b.h[1]; if (p[1] > by1 || p[1]+h < by0) return;
        const wx = p[0]-b.c[0], wz = p[2]-b.c[2], lx = wx*b.cos-wz*b.sin, lz = wx*b.sin+wz*b.cos, y = clamp(clamp(b.c[1], lo, hi), Math.min(lo, hi), Math.max(lo, hi)), yy = y < by0 ? Math.min(hi, by0) : y > by1 ? Math.max(lo, by1) : y;
        const qx = clamp(lx, -b.h[0], b.h[0]), qy = clamp(yy, by0, by1), qz = clamp(lz, -b.h[2], b.h[2]); let nx = lx-qx, ny = yy-qy, nz = lz-qz, d = Math.hypot(nx, ny, nz), depth;
        if (d > r) return;
        if (d > 1e-5) { nx /= d; ny /= d; nz /= d; depth = r-d; }
        else { const a = b.h[0]-Math.abs(lx), c = b.h[2]-Math.abs(lz), u = by1-p[1]; nx = ny = nz = 0; if (u < a && u < c) { ny = 1; depth = u; } else if (a < c) { nx = Math.sign(lx) || 1; depth = a+r; } else { nz = Math.sign(lz) || 1; depth = c+r; } }
        if (depth < 1e-5) return; const n = [nx*b.cos+nz*b.sin, ny, -nx*b.sin+nz*b.cos]; p[0] += n[0]*depth; p[1] += n[1]*depth; p[2] += n[2]*depth; hits.push({ n, box: b, depth }); any = true; });
      if (!any) break; }
    return hits;
  }
  // where a round foot of radius r comes to rest near p, looking down by `down`: it rolls over edges, so stairs feel like a slope. { y, box } or null
  foot(p, r, down) { let y = -1e9, box = null; this.near(p[0], p[2], r, b => { const top = b.c[1]+b.h[1]; if (top > p[1]+.1 || top < p[1]-down-.1) return; const wx = p[0]-b.c[0], wz = p[2]-b.c[2], dx = Math.max(0, Math.abs(wx*b.cos-wz*b.sin)-b.h[0]), dz = Math.max(0, Math.abs(wx*b.sin+wz*b.cos)-b.h[2]), d = dx*dx+dz*dz; if (d >= r*r) return; const q = top-r+Math.sqrt(r*r-d); if (q > y) { y = q; box = b; } }); return box && y > p[1]-down-.1 ? { y, box } : null; }
  // walkable height under a point, or null
  ground(x, y, z, down = 50) { const h = this.ray([x, y, z], [0, -1, 0], down); return h && h.n[1] > .5 ? h : null; }
}
function rayBox(o, d, b) {
  const wx = o[0]-b.c[0], wz = o[2]-b.c[2], O = [wx*b.cos-wz*b.sin, o[1]-b.c[1], wx*b.sin+wz*b.cos], D = [d[0]*b.cos-d[2]*b.sin, d[1], d[0]*b.sin+d[2]*b.cos]; let t0 = -1e9, t1 = 1e9, ax = 0, sg = 1;
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (Math.abs(O[i]) > b.h[i]) return null; continue; } let a = (-b.h[i]-O[i])/D[i], c = (b.h[i]-O[i])/D[i], s = -1; if (a > c) { [a, c] = [c, a]; s = 1; } if (a > t0) { t0 = a; ax = i; sg = s; } t1 = Math.min(t1, c); }
  if (t0 > t1 || t0 < 0) return null; const n = [0, 0, 0]; n[ax] = sg; return { t: t0, n: [n[0]*b.cos+n[2]*b.sin, n[1], -n[0]*b.sin+n[2]*b.cos] };
}
// shared character controller: moves actor {p, v, r, h} with substeps, slides, steps up kerbs; sets grounded, wall, floor
export function moveActor(solid, a, dt, { step = .45, gravity = 0 } = {}) {
  const walking = a.v[1] <= .1; a.v[1] -= gravity*dt; const sp = Math.hypot(...a.v)*dt, n = Math.min(24, Math.max(1, Math.ceil(sp/(a.r*.6)))), k = dt/n, was = a.grounded; a.grounded = false; a.wall = null; a.ceiling = false;
  for (let i = 0; i < n; i++) {
    const y0 = a.p[1]; a.p[0] += a.v[0]*k; a.p[1] += a.v[1]*k; a.p[2] += a.v[2]*k;
    for (const c of solid.push(a.p, a.r, a.h)) { const d = a.v[0]*c.n[0]+a.v[1]*c.n[1]+a.v[2]*c.n[2];
      if (c.n[1] > .6) { a.grounded = true; a.floor = c.box; } else if (c.n[1] < -.6) a.ceiling = true;
      else { if (was && step && d < 0) { const top = c.box.c[1]+c.box.h[1]; if (top-y0 > 0 && top-y0 < step) { const f = solid.ground(a.p[0]-c.n[0]*(a.r+.06), top+.05, a.p[2]-c.n[2]*(a.r+.06), .2); if (f) { a.p[1] = top+.005; a.p[0] -= c.n[0]*.06; a.p[2] -= c.n[2]*.06; a.grounded = true; a.floor = c.box; continue; } } } a.wall = c; }
      if (d < 0) { a.v[0] -= c.n[0]*d; a.v[1] -= c.n[1]*d; a.v[2] -= c.n[2]*d; } }
  }
  if (was && step && walking) { if (a.v[1] > 0) a.v[1] = 0;                                 // sliding up over an edge is not a jump
    if (!a.grounded) { const f = solid.foot(a.p, a.r, step); if (f) { a.p[1] = f.y; a.grounded = true; a.floor = f.box; a.v[1] = 0; } } }
  return a;
}
