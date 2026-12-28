// Static collision for the city: yaw-rotated boxes in a hash grid. Metres, y up.
// box: { c:[x,y,z] centre, h:[hx,hy,hz] half sizes, yaw, kind, block, id }. Moving ones also carry moving: true and vel: [vx,vy,vz] in m/s
import { clamp } from './math.js';
const POOL = [], LISTS = [], list = n => LISTS[n] ??= POOL.slice(0, n);      // see push: the contacts, and one list for every number of them
const CELL = 12, NONE = Object.freeze([]), DOWN = [0, -1, 0], O = [.5, .5, .5], D = [.5, .5, .5], TO = new Float64Array(4), R = new Float64Array(1), key = (x, z) => (x+4096)*8192+(z+4096);
const cells = b => [Math.floor((b.c[0]-b.ex)/CELL), Math.floor((b.c[0]+b.ex)/CELL), Math.floor((b.c[2]-b.ez)/CELL), Math.floor((b.c[2]+b.ez)/CELL)];
// Every box has the same fields in the same order, whoever adds it. Boxes of different shapes are different kinds of object to V8, and every number read from them becomes garbage:
// that was a third of all of it in a fight. A field that several modules set later belongs in here. The .5 says "this will hold decimals" before the real value comes.
const three = l => { const o = [.5, .5, .5]; o[0] = l[0]; o[1] = l[1]; o[2] = l[2]; return o; };
class Box {
  constructor(o) {
    this.c = three(o.c); this.h = three(o.h); this.yaw = .5; this.cos = .5; this.sin = .5; this.ex = .5; this.ez = .5; this.yaw = o.yaw || 0; this.kind = o.kind; this.block = o.block; this.id = 0; this.seen = 0; this.off = false; this.cells = null;
    this.moving = o.moving; this.vel = o.vel; this.step = o.step; this.to = o.to; this.first = o.first; this.gone = o.gone; this.beam = o.beam; this.tram = o.tram; this.boat = o.boat; this.craft = o.craft; this.car = o.car; this.cart = o.cart; this.train = o.train; for (const k in o) if (!(k in this)) this[k] = o[k];
  }
}
export class Solid {
  constructor() { this.boxes = []; this.grid = new Map(); this.stamp = 0; }
  // gives back the box to keep: it is a new one with the same content, not the object handed in
  add(o) {
    const b = new Box(o); b.id = this.boxes.length; b.cos = Math.cos(b.yaw); b.sin = Math.sin(b.yaw); this.boxes.push(b);
    this.file(b); return b;
  }
  // puts a box into the lists of the cells it covers, and remembers them in b.cells
  file(b) {
    b.ex = Math.abs(b.cos)*b.h[0]+Math.abs(b.sin)*b.h[2]; b.ez = Math.abs(b.sin)*b.h[0]+Math.abs(b.cos)*b.h[2]; const g = b.cells = cells(b);
    for (let x = g[0]; x <= g[1]; x++) for (let z = g[2]; z <= g[3]; z++) { const k = key(x, z); let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(b); }
  }
  // moves a box that was added before (trams, lifters, boats). Its lists change only when it reaches other cells. Not from inside near() or a ray's skip
  move(b, x, y, z, yaw = b.yaw || 0) { TO[0] = x; TO[1] = y; TO[2] = z; TO[3] = yaw; return this.moveTo(b, TO); }
  // the same with the place in a list [x, y, z, yaw], for whoever moves many boxes every frame: handing over a list makes no garbage, four decimal numbers do
  moveTo(b, to = b.to) {
    const x = to[0], y = to[1], z = to[2], yaw = to[3], c = b.c; c[0] = x; c[1] = y; c[2] = z; if (yaw !== b.yaw) { b.yaw = yaw; b.cos = Math.cos(yaw); b.sin = Math.sin(yaw); b.ex = Math.abs(b.cos)*b.h[0]+Math.abs(b.sin)*b.h[2]; b.ez = Math.abs(b.sin)*b.h[0]+Math.abs(b.cos)*b.h[2]; }
    const g = b.cells; if (Math.floor((x-b.ex)/CELL) === g[0] && Math.floor((x+b.ex)/CELL) === g[1] && Math.floor((z-b.ez)/CELL) === g[2] && Math.floor((z+b.ez)/CELL) === g[3]) return b;
    for (let i = g[0]; i <= g[1]; i++) for (let j = g[2]; j <= g[3]; j++) { const k = key(i, j), l = this.grid.get(k), n = l ? l.indexOf(b) : -1; if (n >= 0) { l[n] = l[l.length-1]; l.pop(); if (!l.length) this.grid.delete(k); } }
    this.file(b); return b;
  }
  // every box whose cells touch the square around (x,z); calls fn once per box
  near(x, z, r, fn) { const s = ++this.stamp; for (let i = Math.floor((x-r)/CELL); i <= Math.floor((x+r)/CELL); i++) for (let j = Math.floor((z-r)/CELL); j <= Math.floor((z+r)/CELL); j++) { const l = this.grid.get(key(i, j)); if (l) for (const b of l) if (b.seen !== s) { b.seen = s; if (!b.off) fn(b); } } }
  // nearest hit along a unit direction: { t, p, n, box } or null
  ray(o, d, max = 200, skip) {
    const hit = this.cast(o, d, max, skip); if (!hit) return null; const t = R[0], ha = hitA, hs = hitS, nx = ha === 0 ? hs : 0, nz = ha === 2 ? hs : 0; return { t, p: [o[0]+d[0]*t, o[1]+d[1]*t, o[2]+d[2]*t], n: [nx*hit.cos+nz*hit.sin, ha === 1 ? hs : 0, -nx*hit.sin+nz*hit.cos], box: hit };
  }
  // the box a ray meets first, or null. Makes nothing new: the distance is left in R[0], the side in hitA and hitS
  cast(o, d, max, skip) {
    const s = ++this.stamp; let best = max, hit = null, ha = 0, hs = 1;
    let x = Math.floor(o[0]/CELL), z = Math.floor(o[2]/CELL); const sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1, dx = Math.abs(CELL/(d[0] || 1e-9)), dz = Math.abs(CELL/(d[2] || 1e-9));
    let tx = d[0] ? ((x+(sx > 0 ? 1 : 0))*CELL-o[0])/d[0] : 1e9, tz = d[2] ? ((z+(sz > 0 ? 1 : 0))*CELL-o[2])/d[2] : 1e9, t = 0;
    for (let n = 0; n < 400 && t <= best; n++) {
      const l = this.grid.get(key(x, z)); if (l) for (let i = 0; i < l.length; i++) { const b = l[i]; if (b.seen === s || b.off || (skip && skip(b))) continue; b.seen = s; R[0] = best; if (rayBox(o, d, b)) { best = R[0]; hit = b; ha = hitAx; hs = hitSg; } }
      if (tx < tz) { t = tx; tx += dx; x += sx; } else { t = tz; tz += dz; z += sz; }
    }
    R[0] = best; hitA = ha; hitS = hs; return hit;
  }
  // line of sight
  clear(a, b, skip) { const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2], l = Math.sqrt(x*x+y*y+z*z); if (l < 1e-4) return true; D[0] = x/l; D[1] = y/l; D[2] = z/l; return this.cast(a, D, l, skip) === null; }
  // push a standing capsule (feet at p, radius r, height h) out of the world; returns contacts [{n,box,depth}]. The list and the contacts are used again by the next push: read them at once, copy what you keep
  push(p, r, h) {
    let count = 0; const most = r*r*1.000001;                                             // NONE is one empty list for all: read it, do not add to it
    for (let it = 0; it < 3; it++) { let any = false; const s = ++this.stamp, x0 = Math.floor((p[0]-(r+.1))/CELL), x1 = Math.floor((p[0]+(r+.1))/CELL), z0 = Math.floor((p[2]-(r+.1))/CELL), z1 = Math.floor((p[2]+(r+.1))/CELL);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const l = this.grid.get(key(i, j)); if (!l) continue; for (let g = 0; g < l.length; g++) { const b = l[g]; if (b.seen === s) continue; b.seen = s; if (b.off) continue;
        const c = b.c, e = b.h, lo = p[1]+r, hi = p[1]+h-r, by0 = c[1]-e[1], by1 = c[1]+e[1]; if (p[1] > by1 || p[1]+h < by0) continue;
        const cos = b.cos, sin = b.sin, wx = p[0]-c[0], wz = p[2]-c[2], lx = wx*cos-wz*sin, lz = wx*sin+wz*cos, m = clamp(c[1], lo, hi), a0 = lo < hi ? lo : hi, a1 = lo < hi ? hi : lo, y = m < a0 ? a0 : m > a1 ? a1 : m, yy = y < by0 ? Math.min(hi, by0) : y > by1 ? Math.max(lo, by1) : y;
        const qx = lx < -e[0] ? -e[0] : lx > e[0] ? e[0] : lx, qy = yy < by0 ? by0 : yy > by1 ? by1 : yy, qz = lz < -e[2] ? -e[2] : lz > e[2] ? e[2] : lz; let nx = lx-qx, ny = yy-qy, nz = lz-qz; if (nx*nx+ny*ny+nz*nz > most) continue; const d = Math.hypot(nx, ny, nz); let depth = 0;
        if (d > r) continue;
        if (d > 1e-5) { nx /= d; ny /= d; nz /= d; depth = r-d; }
        else { const a = e[0]-Math.abs(lx), f = e[2]-Math.abs(lz), u = by1-p[1]; nx = ny = nz = 0; if (u < a && u < f) { ny = 1; depth = u; } else if (a < f) { nx = Math.sign(lx) || 1; depth = a+r; } else { nz = Math.sign(lz) || 1; depth = f+r; } }
        if (depth < 1e-5) continue; const k = POOL[count] ??= { n: [.5, .5, .5], box: null, depth: .5 }, n = k.n; n[0] = nx*cos+nz*sin; n[1] = ny; n[2] = -nx*sin+nz*cos; k.box = b; k.depth = depth; p[0] += n[0]*depth; p[1] += n[1]*depth; p[2] += n[2]*depth; count++; any = true; } }
      if (!any) break; }
    return count ? list(count) : NONE;
  }
  // where a round foot of radius r comes to rest near p, looking down by `down`: it rolls over edges, so stairs feel like a slope. { y, box } or null
  foot(p, r, down) { let y = -1e9, box = null; const s = ++this.stamp, x0 = Math.floor((p[0]-r)/CELL), x1 = Math.floor((p[0]+r)/CELL), z0 = Math.floor((p[2]-r)/CELL), z1 = Math.floor((p[2]+r)/CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const l = this.grid.get(key(i, j)); if (!l) continue; for (let g = 0; g < l.length; g++) { const b = l[g]; if (b.seen === s) continue; b.seen = s; if (b.off) continue; const top = b.c[1]+b.h[1]; if (top > p[1]+.1 || top < p[1]-down-.1) continue; const wx = p[0]-b.c[0], wz = p[2]-b.c[2], dx = Math.max(0, Math.abs(wx*b.cos-wz*b.sin)-b.h[0]), dz = Math.max(0, Math.abs(wx*b.sin+wz*b.cos)-b.h[2]), d = dx*dx+dz*dz; if (d >= r*r) continue; const q = top-r+Math.sqrt(r*r-d); if (q > y) { y = q; box = b; } } }
    return box && y > p[1]-down-.1 ? { y, box } : null; }
  // walkable height under a point, or null
  ground(x, y, z, down = 50) { O[0] = x; O[1] = y; O[2] = z; const h = this.ray(O, DOWN, down); return h && h.n[1] > .5 ? h : null; }
}
let hitAx = 0, hitSg = 1, hitA = 0, hitS = 1;
// does a ray meet this box nearer than R[0]? Makes nothing new: a frame asks this thousands of times. The distance is left in R[0], the side in hitAx and hitSg
function rayBox(o, d, b) { const most = R[0];
  const h = b.h, oy = o[1]-b.c[1], dy = d[1]; let t0 = -1e9, t1 = 1e9, ax = 0, sg = 1;
  if (dy < 1e-9 && dy > -1e-9 ? oy > h[1] || oy < -h[1] : dy > 0 ? oy > h[1] || (-h[1]-oy)/dy > most : oy < -h[1] || (h[1]-oy)/dy > most) return false;
  const wx = o[0]-b.c[0], wz = o[2]-b.c[2], c = b.cos, s = b.sin, ox = wx*c-wz*s, oz = wx*s+wz*c, dx = d[0]*c-d[2]*s, dz = d[0]*s+d[2]*c;
  if (dx < 1e-9 && dx > -1e-9) { if (ox > h[0] || ox < -h[0]) return false; } else { const p = (-h[0]-ox)/dx, q = (h[0]-ox)/dx; if (p > q) { t0 = q; t1 = p; sg = 1; } else { t0 = p; t1 = q; sg = -1; } }
  if (!(dy < 1e-9 && dy > -1e-9)) { const p = (-h[1]-oy)/dy, q = (h[1]-oy)/dy, a = p > q ? q : p, e = p > q ? p : q; if (a > t0) { t0 = a; ax = 1; sg = p > q ? 1 : -1; } if (e < t1) t1 = e; }
  if (dz < 1e-9 && dz > -1e-9) { if (oz > h[2] || oz < -h[2]) return false; } else { const p = (-h[2]-oz)/dz, q = (h[2]-oz)/dz, a = p > q ? q : p, e = p > q ? p : q; if (a > t0) { t0 = a; ax = 2; sg = p > q ? 1 : -1; } if (e < t1) t1 = e; }
  if (t0 > t1 || t0 < 0 || !(t0 < most)) return false; hitAx = ax; hitSg = sg; R[0] = t0; return true;
}
// shared character controller: moves actor {p, v, r, h} with substeps, slides, steps up kerbs; sets grounded, wall, floor
export function moveActor(solid, a, dt, o) { const step = o?.step ?? .45, gravity = o?.gravity ?? 0, V = a.v, C = a.p;
  const walking = a.v[1] <= .1; a.v[1] -= gravity*dt; const sp = Math.sqrt(V[0]*V[0]+V[1]*V[1]+V[2]*V[2])*dt, n = Math.min(24, Math.max(1, Math.ceil(sp/(a.r*.6)))), k = dt/n, was = a.grounded; a.grounded = false; a.wall = null; a.ceiling = false;
  for (let i = 0; i < n; i++) {
    const y0 = a.p[1]; a.p[0] += a.v[0]*k; a.p[1] += a.v[1]*k; a.p[2] += a.v[2]*k;
    const hits = solid.push(C, a.r, a.h); for (let j = 0; j < hits.length; j++) { const c = hits[j], d = a.v[0]*c.n[0]+a.v[1]*c.n[1]+a.v[2]*c.n[2];
      if (c.n[1] > .6) { a.grounded = true; a.floor = c.box; } else if (c.n[1] < -.6) a.ceiling = true;
      else { if (was && step && d < 0) { const top = c.box.c[1]+c.box.h[1]; if (top-y0 > 0 && top-y0 < step) { const f = solid.ground(a.p[0]-c.n[0]*(a.r+.06), top+.05, a.p[2]-c.n[2]*(a.r+.06), .2); if (f) { a.p[1] = top+.005; a.p[0] -= c.n[0]*.06; a.p[2] -= c.n[2]*.06; a.grounded = true; a.floor = c.box; continue; } } } a.wall = { n: [c.n[0], c.n[1], c.n[2]], box: c.box, depth: c.depth }; }
      if (d < 0) { a.v[0] -= c.n[0]*d; a.v[1] -= c.n[1]*d; a.v[2] -= c.n[2]*d; } }
  }
  if (was && step && walking) { if (a.v[1] > 0) a.v[1] = 0;                                 // sliding up over an edge is not a jump
    if (!a.grounded) { const f = solid.foot(a.p, a.r, step); if (f) { a.p[1] = f.y; a.grounded = true; a.floor = f.box; a.v[1] = 0; } } }
  return a;
}
