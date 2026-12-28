// Questions the movement asks of the city: is there a wall, where is its top, do I fit there, where is the edge.
// Only W.city.solid is used, so it works in any district. Results are reused objects: copy what you keep.
import { clamp } from '../engine/math.js';
const THIN = { post: 1, rail: 1, water: 1 };                       // not something to run along or climb
export function createProbe(W) {
  const solid = W.city.solid, o = [0, 0, 0], d = [0, 0, 0], q = [0, 0, 0], P = {};
  const ray = (x, y, z, dx, dy, dz, len, skip) => { o[0] = x; o[1] = y; o[2] = z; d[0] = dx; d[1] = dy; d[2] = dz; return solid.ray(o, d, len, skip); };
  const thin = b => THIN[b.kind] === 1;
  P.ray = ray;
  // metres to the first floor under the feet, up to `max`
  P.above = (p, max = 60) => { const h = ray(p[0], p[1]+.3, p[2], 0, -1, 0, max+.3); return h ? Math.max(0, h.t-.3) : max; };
  P.floor = (x, y, z, down) => { const h = ray(x, y, z, 0, -1, 0, down); return h && h.n[1] > .5 ? h : null; };
  // upright wall in a flat direction, seen at two heights so that kerbs and rails do not count
  const out = { nx: 0, nz: 0, t: 0, box: null };
  P.wall = (p, dx, dz, len, lo = .35, hi = 1.35) => {
    const a = ray(p[0], p[1]+hi, p[2], dx, 0, dz, len, thin); if (!a || Math.abs(a.n[1]) > .3) return null; const { t, box } = a, nx = a.n[0], nz = a.n[2];
    const b = ray(p[0], p[1]+lo, p[2], dx, 0, dz, len+.25, thin); if (!b || Math.abs(b.n[1]) > .3) return null;
    out.t = t; out.nx = nx; out.nz = nz; out.box = box; return out; };
  // does a capsule stand here without touching anything?
  let fx = 0, fy = 0, fz = 0, fr = 0, fh = 0, free = true;
  const test = b => { if (!free) return; const y0 = b.c[1]-b.h[1], y1 = b.c[1]+b.h[1]; if (fy >= y1 || fy+fh <= y0) return; const wx = fx-b.c[0], wz = fz-b.c[2], lx = Math.abs(wx*b.cos-wz*b.sin)-b.h[0], lz = Math.abs(wx*b.sin+wz*b.cos)-b.h[2], ly = Math.max(y0-(fy+fh-fr), fy+fr-y1, 0), hx = Math.max(lx, 0), hz = Math.max(lz, 0); if (hx*hx+hz*hz+ly*ly < fr*fr) free = false; };
  P.fits = (x, y, z, r, h) => { fx = x; fy = y+.03; fz = z; fr = r-.02; fh = h-.05; free = true; solid.near(x, z, r+.1, test); return free; };
  // top of whatever stands in front, between lo and hi above the feet. Edge point, height and outward normal.
  const top = { x: 0, y: 0, z: 0, nx: 0, nz: 0, rise: 0, box: null, dist: 0 }, LOOK = [.55, 1.05, 1.55, .3, 2.0];
  P.top = (p, dx, dz, len, lo, hi) => {
    let w = null; for (let i = 0; i < 5 && !w; i++) { if (LOOK[i] > hi) continue; const h = ray(p[0], p[1]+LOOK[i], p[2], dx, 0, dz, len, thin); if (h && Math.abs(h.n[1]) < .3 && -(h.n[0]*dx+h.n[2]*dz) > .35) w = h; } if (!w) return null;
    const nl = Math.hypot(w.n[0], w.n[2]), nx = w.n[0]/nl, nz = w.n[2]/nl, ex = w.p[0], ez = w.p[2], dist = w.t, box = w.box;
    const f = ray(ex-nx*.16, p[1]+hi+.05, ez-nz*.16, 0, -1, 0, hi-lo+.05, thin); if (!f || f.n[1] < .5) return null; const y = f.p[1];
    const c = ray(p[0], y+.14, p[2], dx, 0, dz, dist+.5); if (c) return null;                                  // something still stands above that floor
    const u = ray(p[0], p[1]+1, p[2], 0, 1, 0, Math.max(.1, y+.35-p[1]-1)); if (u && y > p[1]+1) return null;     // a roof between me and the edge
    top.x = ex; top.y = y; top.z = ez; top.nx = nx; top.nz = nz; top.rise = y-p[1]; top.box = f.box ?? box; top.dist = dist; return top; };
  // nearest roof edge around a standing point, preferring the way he faces: { x, z, nx, nz } with the drop outside it
  const edge = { x: 0, y: 0, z: 0, nx: 0, nz: 0, drop: 0 };
  P.edge = (p, yaw, reach, drop) => { let best = 1e9;
    for (let i = 0; i < 12; i++) { const a = yaw+(i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/6, sx = Math.sin(a), sz = Math.cos(a), bias = Math.abs(Math.ceil(i/2))*.09;
      for (let s = .15; s <= reach; s += .15) { if (s+bias >= best) break; if (ray(p[0], p[1]+.5, p[2], sx, 0, sz, s)) break; const f = ray(p[0]+sx*s, p[1]+.4, p[2]+sz*s, 0, -1, 0, drop+.4); if (f && f.p[1] > p[1]-.6) continue; if (f) break; best = s+bias; let a0 = s-.15, a1 = s; for (let k = 0; k < 4; k++) { const m = (a0+a1)/2, g = ray(p[0]+sx*m, p[1]+.4, p[2]+sz*m, 0, -1, 0, drop+.4); if (g) a0 = m; else a1 = m; } edge.x = p[0]+sx*a0; edge.z = p[2]+sz*a0; edge.y = p[1]; edge.nx = sx; edge.nz = sz; break; } }
    return best < 1e9 ? edge : null; };
  // Moves a ball along a line and says how far it gets. Used by the camera. Rails and wires never count. `plates` false also looks past posts and thin things
  // (signs, awnings, trims): those whip by in flight. If the ball would stop inside one, it stops just before or just behind it instead.
  const NARROW = .27; let sx = 0, sy = 0, sz = 0, vx = 0, vy = 0, vz = 0, ball = 0, bestT = 0, plates = true, goal = 0, alt = -1, t0 = 0, t1 = 0;
  const slab = (e, o, h) => { if (Math.abs(e) < 1e-7) { if (Math.abs(o) > h) t1 = -1; return; } const a = (-h-o)/e, c = (h-o)/e; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); };
  const swept = b => { if (THIN[b.kind] === 1 && !(plates && b.kind === 'post' && Math.min(b.h[0], b.h[2]) > .055)) return; const thin = Math.min(b.h[0], b.h[1], b.h[2]) < NARROW && !(b.h[1] < NARROW && b.c[1]+b.h[1] < sy-.5 && Math.min(b.h[0], b.h[2]) > .6); const wx = sx-b.c[0], wz = sz-b.c[2], ox = wx*b.cos-wz*b.sin, oy = sy-b.c[1], oz = wx*b.sin+wz*b.cos, ex = vx*b.cos-vz*b.sin, ez = vx*b.sin+vz*b.cos;
    const gap = Math.max(Math.abs(ox)-b.h[0], Math.abs(oy)-b.h[1], Math.abs(oz)-b.h[2]); if (gap <= 0) return; const r = Math.min(ball, gap*.92);      // starting close to a wall: use only the room there is
    t0 = 0; t1 = thin && !plates ? goal+2 : bestT; slab(ex, ox, b.h[0]+r); slab(vy, oy, b.h[1]+r); slab(ez, oz, b.h[2]+r); if (t0 >= t1) return;
    if (thin && !plates) { if (goal > t0 && goal < t1) { const q = t1-goal < goal-t0 && t1 < goal+1.4 ? t1+.02 : t0; if (alt < 0 || Math.abs(q-goal) < Math.abs(alt-goal)) alt = q; } return; } bestT = t0; };
  // (a deck under him is a floor however thin it is, so the lens never drops through it)
  P.sweep = (p, dir, len, r, all = true) => { sx = p[0]; sy = p[1]; sz = p[2]; vx = dir[0]; vy = dir[1]; vz = dir[2]; ball = r; bestT = len; goal = len; plates = all; alt = -1; const flat = Math.hypot(vx, vz)*len*.5; solid.near(sx+vx*len*.5, sz+vz*len*.5, flat+r+.1, swept); if (alt >= 0 && bestT >= alt) return alt; return bestT; };
  // is this point clear of everything by `r`?
  let gx = 0, gy = 0, gz = 0, gr = 0, open = true; const touch = b => { if (!open || THIN[b.kind] === 1 && b.kind !== 'post') return; const wx = gx-b.c[0], wz = gz-b.c[2]; if (Math.abs(wx*b.cos-wz*b.sin) < b.h[0]+gr && Math.abs(gy-b.c[1]) < b.h[1]+gr && Math.abs(wx*b.sin+wz*b.cos) < b.h[2]+gr) open = false; };
  P.free = (x, y, z, r) => { gx = x; gy = y; gz = z; gr = r; open = true; solid.near(x, z, r+.1, touch); return open; };
  // a place for the line of light: the edge of a ledge, bridge, rail or roof ahead and above
  const KIND = { ledge: 1, bridge: 1, rail: 1, canopy: .8, building: .75, sign: .7, post: .5 }, hold = { p: [0, 0, 0], n: [0, 0, 0], box: null, d: 0 }, list = [];
  P.anchor = (p, fx, fz, t) => { list.length = 0; const ix = p[0]+fx*t.ahead, iy = p[1]+t.over, iz = p[2]+fz*t.ahead;
    solid.near(p[0]+fx*t.range*.4, p[2]+fz*t.range*.4, t.range*.75, b => { const w = KIND[b.kind]; if (!w) return; const y = b.c[1]+b.h[1]; if (y < p[1]+t.minUp && !(b.kind === 'building')) return;
      const wx = ix-b.c[0], wz = iz-b.c[2]; let lx = clamp(wx*b.cos-wz*b.sin, -b.h[0], b.h[0]), lz = clamp(wx*b.sin+wz*b.cos, -b.h[2], b.h[2]); const px = p[0]-b.c[0], pz = p[2]-b.c[2], hx = px*b.cos-pz*b.sin, hz = px*b.sin+pz*b.cos;
      if (Math.abs(lx) < b.h[0] && Math.abs(lz) < b.h[2]) { if (b.h[0]-Math.abs(lx) < b.h[2]-Math.abs(lz)) lx = Math.sign(lx || hx)*b.h[0]; else lz = Math.sign(lz || hz)*b.h[2]; }
      const gx = b.c[0]+lx*b.cos+lz*b.sin, gz = b.c[2]-lx*b.sin+lz*b.cos, gy = Math.min(y, Math.max(p[1]+t.minUp+2, Math.min(y, iy+6))), dx = gx-p[0], dy = gy-p[1], dz = gz-p[2], D = Math.hypot(dx, dy, dz); if (gy > y || dy < t.minUp || D > t.range || D < 4) return;
      const fwd = (dx*fx+dz*fz)/(Math.hypot(dx, dz) || 1), off = Math.hypot(gx-ix, (gy-iy)*.8, gz-iz); if (fwd < -.25) return;
      let nx = 0, nz = 0; if (b.h[0]-Math.abs(lx) < 1e-3) { nx = Math.sign(lx)*b.cos; nz = -Math.sign(lx)*b.sin; } else { nx = Math.sign(lz)*b.sin; nz = Math.sign(lz)*b.cos; }
      const face = b.kind === 'rail' || b.kind === 'bridge' || b.kind === 'post' ? 0 : Math.max(0, -(nx*fx+nz*fz)-.35);      // a wall straight ahead is a poor thing to swing from
      list.push({ s: (28-off)*w+fwd*4-face*22, x: gx, y: gy, z: gz, nx, nz, box: b }); });
    // things that move and can be swung from: W.city.holds = [{ p: [x, y, z], r, gone? }], p is read live
    const live = W.city.holds; if (live) for (const h of live) { if (h.gone) continue; const dx = h.p[0]-p[0], dy = h.p[1]-p[1], dz = h.p[2]-p[2], D = Math.hypot(dx, dy, dz); if (dy < t.minUp || D > t.range || D < 4) continue; const fwd = (dx*fx+dz*fz)/(Math.hypot(dx, dz) || 1); if (fwd < -.1) continue; list.push({ s: 34-Math.hypot(h.p[0]-ix, (h.p[1]-iy)*.6, h.p[2]-iz)*.8+fwd*6, x: h.p[0], y: h.p[1], z: h.p[2], nx: 0, nz: 0, box: null, live: h }); }
    list.sort((a, b) => b.s-a.s);
    for (let i = 0; i < Math.min(9, list.length); i++) { const c = list[i], tx = c.x+c.nx*.15, ty = c.y+.05, tz = c.z+c.nz*.15, ex = tx-p[0], ey = ty-p[1]-1.4, ez = tz-p[2], L = Math.hypot(ex, ey, ez); if (c.s < 0) break; if (ray(p[0], p[1]+1.4, p[2], ex/L, ey/L, ez/L, L-.1, b => b === c.box || THIN[b.kind] === 1)) continue;
      hold.p[0] = c.x; hold.p[1] = c.y; hold.p[2] = c.z; hold.n[0] = c.nx; hold.n[2] = c.nz; hold.box = c.box; hold.live = c.live ?? null; hold.d = L; return hold; }
    return null; };
  return P;
}
