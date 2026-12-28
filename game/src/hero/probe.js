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
  // ---- for the camera. Every box is one of: 0 nothing (rails, wires, hairline poles), 1 a post to walk round, 2 a plate (sign, awning, cornice) that may whip by, 3 solid
  const NARROW = .27; let eye = 0; const sort = b => { const a = Math.min(b.h[0], b.h[2]), c = Math.max(b.h[0], b.h[2]), up = b.h[1]; if (b.kind === 'rail' || b.kind === 'water') return 0; if (c < .36 && up > .5) return 1;
    if (Math.min(a, up) >= NARROW) return 3; if (up < NARROW) return b.c[1]+up < eye-.5 && a > .6 ? 3 : 2;      // a deck under him is a floor however thin it is
    return b.kind !== 'sign' && c > 1.1 && up > .9 ? 3 : 2; };
  // moves a ball along a line: how far does it get? P.face then holds the face it met: its normal and where that plane lies
  let sx = 0, sy = 0, sz = 0, vx = 0, vy = 0, vz = 0, ball = 0, bestT = 0, plates = true, t0 = 0, t1 = 0, axis = 0, sign = 1, bAxis = 0, bSign = 1, bBox = null; P.face = { n: [0, 0, 0], c: 0, box: null };
  const slab = (e, o, h, ax) => { if (Math.abs(e) < 1e-7) { if (Math.abs(o) > h) t1 = -1; return; } const a = (-h-o)/e, c = (h-o)/e, lo = Math.min(a, c); if (lo > t0) { t0 = lo; axis = ax; sign = e > 0 ? -1 : 1; } t1 = Math.min(t1, Math.max(a, c)); };
  const swept = b => { const s = sort(b); if (s < 2 || s === 2 && !plates) return; const wx = sx-b.c[0], wz = sz-b.c[2], ox = wx*b.cos-wz*b.sin, oy = sy-b.c[1], oz = wx*b.sin+wz*b.cos, ex = vx*b.cos-vz*b.sin, ez = vx*b.sin+vz*b.cos;
    const gap = Math.max(Math.abs(ox)-b.h[0], Math.abs(oy)-b.h[1], Math.abs(oz)-b.h[2]); if (gap <= 0) return; const r = Math.min(ball, gap*.92);      // starting close to a wall: use only the room there is
    t0 = 0; t1 = bestT; axis = -1; slab(ex, ox, b.h[0]+r, 0); slab(vy, oy, b.h[1]+r, 1); slab(ez, oz, b.h[2]+r, 2); if (t0 >= t1 || axis < 0) return; bestT = t0; bAxis = axis; bSign = sign; bBox = b; };
  P.sweep = (p, dir, len, r, all = true) => { sx = p[0]; sy = p[1]; sz = p[2]; vx = dir[0]; vy = dir[1]; vz = dir[2]; ball = r; bestT = len; plates = all; eye = sy; bBox = null; const flat = Math.hypot(vx, vz)*len*.5; solid.near(sx+vx*len*.5, sz+vz*len*.5, flat+r+.1, swept);
    const f = P.face, b = bBox, n = f.n; f.box = b; if (b) { n[0] = bAxis === 0 ? b.cos*bSign : bAxis === 2 ? b.sin*bSign : 0; n[1] = bAxis === 1 ? bSign : 0; n[2] = bAxis === 0 ? -b.sin*bSign : bAxis === 2 ? b.cos*bSign : 0; f.c = n[0]*b.c[0]+n[1]*b.c[1]+n[2]*b.c[2]+b.h[bAxis]; } return bestT; };
  // puts the lens in clear air: round posts, to the near side of plates. False when it is inside something solid
  let lens = null, gr = 0, open = true, pushed = 0; const clear = b => { const s = sort(b); if (!s) return; const wx = lens[0]-b.c[0], wy = lens[1]-b.c[1], wz = lens[2]-b.c[2];
    if (s === 1) { if (Math.abs(wy) > b.h[1]+gr) return; const R = Math.max(b.h[0], b.h[2])*1.15+gr+.12, d = Math.hypot(wx, wz); if (d >= R-1e-4) return; pushed++; const k = d > 1e-4 ? R/d : 0; lens[0] = b.c[0]+(k ? wx*k : R); lens[2] = b.c[2]+wz*k; return; }
    const lx = wx*b.cos-wz*b.sin, lz = wx*b.sin+wz*b.cos, ox = b.h[0]+gr-Math.abs(lx), oy = b.h[1]+gr-Math.abs(wy), oz = b.h[2]+gr-Math.abs(lz); if (ox <= 1e-4 || oy <= 1e-4 || oz <= 1e-4) return; pushed++; const m = Math.min(ox, oy, oz); if (s === 3 && m > gr*1.05) { open = false; return; }
    if (oy === m) lens[1] += wy < 0 ? -m : m; else { const a = ox === m ? (lx < 0 ? -m : m) : 0, c = ox === m ? 0 : lz < 0 ? -m : m; lens[0] += a*b.cos+c*b.sin; lens[2] += -a*b.sin+c*b.cos; } };
  P.clear = (at, r) => { lens = at; gr = r; for (let i = 0; i < 4; i++) { open = true; pushed = 0; solid.near(at[0], at[2], r+.7, clear); if (!open) return false; if (!pushed) return true; } return false; };      // (two panels back to back push against each other: that is not clear)
  // a slim post between the lens and him: how far beside the line it stands (left -, right +) and how far along, or null
  const post = { side: 0, t: 0, w: 0 }; let near = 9, hit = false; const inLine = b => { if (sort(b) !== 1) return; const wx = b.c[0]-sx, wz = b.c[2]-sz, l = Math.hypot(vx, vz) || 1, ux = vx/l, uz = vz/l, t = wx*ux+wz*uz; if (t < .7 || t > bestT-.35) return; const y = sy+vy/l*t; if (Math.abs(y-b.c[1]) > b.h[1]) return; const s = wx*-uz+wz*ux; const w = Math.max(b.h[0], b.h[2]); if (w > .055 && Math.abs(s) < w+near) { near = Math.abs(s)-w; post.side = s; post.t = t; post.w = w; hit = true; } };
  P.postOn = (p, dir, len, w) => { sx = p[0]; sy = p[1]; sz = p[2]; vx = dir[0]; vy = dir[1]; vz = dir[2]; bestT = len; near = w; hit = false; const h = len*.5; solid.near(sx+vx*h, sz+vz*h, h+.2, inLine); return hit ? post : null; };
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
