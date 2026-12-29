// Questions the movement asks of the city: is there a wall, where is its top, do I fit there, where is the edge.
// Only W.city.solid is used, so it works in any district. Results are reused objects: copy what you keep.
// These questions are asked hundreds of times a frame. So what the box tests work on lies in one row of numbers (Q) and nothing new is made: no lists, no functions, no decimals handed from call to call.
import { clamp } from '../engine/math.js';
const THIN = { post: 1, rail: 1, water: 1 };                       // not something to run along or climb
export function createProbe(W) {
  const solid = W.city.solid, o = [0, 0, 0], d = [0, 0, 0], q = [0, 0, 0], P = {};
  const ray = (x, y, z, dx, dy, dz, len, skip) => { o[0] = x; o[1] = y; o[2] = z; d[0] = dx; d[1] = dy; d[2] = dz; return solid.ray(o, d, len, skip); };
  const thin = b => THIN[b.kind] === 1;
  const slim = b => b.kind !== 'rail' && THIN[b.kind] === 1;      // for whoever glides over something: a rail counts, a post or a line does not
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
  // Q: 0-2 where from, 3-5 which way, 6 radius, 7 best distance so far, 8 height of the eye, 9 height of the capsule, 10-12 spare for a search
  const Q = new Float64Array(16);
  // does a capsule stand here without touching anything?
  let free = true;
  const test = b => { if (!free) return; const h = b.h, c = b.c, y0 = c[1]-h[1], y1 = c[1]+h[1], fy = Q[1], fh = Q[9], fr = Q[6]; if (fy >= y1 || fy+fh <= y0) return; const wx = Q[0]-c[0], wz = Q[2]-c[2]; const lx = Math.max(Math.abs(wx*b.cos-wz*b.sin)-h[0], 0), lz = Math.max(Math.abs(wx*b.sin+wz*b.cos)-h[2], 0), ly = Math.max(y0-(fy+fh-fr), fy+fr-y1, 0); if (lx*lx+lz*lz+ly*ly < fr*fr) free = false; };
  P.fits = (x, y, z, r, h) => { Q[0] = x; Q[1] = y+.03; Q[2] = z; Q[6] = r-.02; Q[9] = h-.05; free = true; solid.near(x, z, r+.1, test); return free; };
  // top of whatever stands in front, between lo and hi above the feet. Edge point, height and outward normal.
  const top = { x: 0, y: 0, z: 0, nx: 0, nz: 0, rise: 0, box: null, dist: 0 }, LOOK = [.55, 1.05, 1.55, .3, 2.0];
  // a free hanging rail ahead of the feet: too thin for a ray to find, so it is worked out from the box. Gives the same as P.top, or null. BAR: x, y, z, way x, way z, length, highest, best
  const BAR = new Float64Array(8); let bar = null; const barAt = b => { const h = b.h; if (b.kind !== 'rail' || h[1] > .13 || b.moving) return; const long = h[0] >= h[2], thick = long ? h[2] : h[0]; if (thick > .2) return; const rise = b.c[1]+h[1]-BAR[1]; if (rise < .02 || rise > BAR[6]) return;
    const nx = long ? b.sin : b.cos, nz = long ? b.cos : -b.sin, wx = b.c[0]-BAR[0], wz = b.c[2]-BAR[2], dn = BAR[3]*nx+BAR[4]*nz; if (Math.abs(dn) < .5) return; const t = (wx*nx+wz*nz)/dn; if (t < .05 || t > BAR[7]) return; if (Math.abs((BAR[3]*t-wx)*nz-(BAR[4]*t-wz)*nx) > (long ? h[0] : h[2])+.2) return; BAR[7] = t; bar = b; };
  P.bar = (p, dx, dz, len, hi) => { BAR[0] = p[0]; BAR[1] = p[1]; BAR[2] = p[2]; BAR[3] = dx; BAR[4] = dz; BAR[5] = BAR[7] = len; BAR[6] = hi; bar = null; solid.near(p[0]+dx*len*.5, p[2]+dz*len*.5, len*.5+.3, barAt); if (!bar) return null; const h = bar.h, long = h[0] >= h[2], nx = long ? bar.sin : bar.cos, nz = long ? bar.cos : -bar.sin, dn = dx*nx+dz*nz, s = dn > 0 ? -1 : 1, t = Math.max(0, BAR[7]-(long ? h[2] : h[0])/Math.abs(dn));
    top.x = p[0]+dx*t; top.z = p[2]+dz*t; top.y = bar.c[1]+h[1]; top.nx = nx*s; top.nz = nz*s; top.rise = top.y-p[1]; top.box = bar; top.dist = t; return top; };
  const INTO = [.16, .10, .04, .28];      // how far behind the face its top is looked for. A rail is thinner than the first: whoever only glides over it (rail) also looks nearer and further
  P.top = (p, dx, dz, len, lo, hi, rail) => { const skip = rail ? slim : thin;
    let w = null; for (let i = 0; i < 5 && !w; i++) { if (LOOK[i] > hi) continue; const h = ray(p[0], p[1]+LOOK[i], p[2], dx, 0, dz, len, skip); if (h && Math.abs(h.n[1]) < .3 && -(h.n[0]*dx+h.n[2]*dz) > .35) w = h; } if (!w) return null;
    const l0 = Math.hypot(w.n[0], w.n[2]), nx0 = w.n[0]/l0, nz0 = w.n[2]/l0, ex0 = w.p[0], ez0 = w.p[2], dist0 = w.t, box = w.box;
    for (let i = 0; i < (rail ? 4 : 1); i++) { let nl = l0, nx = nx0, nz = nz0, ex = ex0, ez = ez0, dist = dist0; const f = ray(ex-nx*INTO[i], p[1]+hi+.05, ez-nz*INTO[i], 0, -1, 0, hi-lo+.05, skip); if (!f || f.n[1] < .5) continue; const y = f.p[1], on = f.box;
      const lip = ray(p[0], y-.06, p[2], dx, 0, dz, dist+(rail ? .3 : 0), skip); if (lip && (rail || lip.t < dist-.02) && Math.abs(lip.n[1]) < .3 && -(lip.n[0]*dx+lip.n[2]*dz) > .35) { nl = Math.hypot(lip.n[0], lip.n[2]); nx = lip.n[0]/nl; nz = lip.n[2]/nl; ex = lip.p[0]; ez = lip.p[2]; dist = lip.t; }      // the ledge sticks out over the wall that was seen: its lip is the edge
      const c = ray(p[0], y+.14, p[2], dx, 0, dz, dist+.5); if (c) continue;                                  // something still stands above that floor
      const u = ray(p[0], p[1]+1, p[2], 0, 1, 0, Math.max(.1, y+.35-p[1]-1)); if (u && y > p[1]+1) continue;     // a roof between me and the edge
      top.x = ex; top.y = y; top.z = ez; top.nx = nx; top.nz = nz; top.rise = y-p[1]; top.box = on ?? box; top.dist = dist; return top; } return null; };
  // nearest roof edge around a standing point, preferring the way he faces: { x, z, nx, nz } with the drop outside it
  const edge = { x: 0, y: 0, z: 0, nx: 0, nz: 0, drop: 0 };
  P.edge = (p, yaw, reach, drop) => { let best = 1e9;
    for (let i = 0; i < 12; i++) { const a = yaw+(i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/6, sx = Math.sin(a), sz = Math.cos(a), bias = Math.abs(Math.ceil(i/2))*.09;
      for (let s = .15; s <= reach; s += .15) { if (s+bias >= best) break; if (ray(p[0], p[1]+.5, p[2], sx, 0, sz, s)) break; const f = ray(p[0]+sx*s, p[1]+.4, p[2]+sz*s, 0, -1, 0, drop+.4); if (f && f.p[1] > p[1]-.6) continue; if (f) break; best = s+bias; let a0 = s-.15, a1 = s; for (let k = 0; k < 4; k++) { const m = (a0+a1)/2, g = ray(p[0]+sx*m, p[1]+.4, p[2]+sz*m, 0, -1, 0, drop+.4); if (g) a0 = m; else a1 = m; } edge.x = p[0]+sx*a0; edge.z = p[2]+sz*a0; edge.y = p[1]; edge.nx = sx; edge.nz = sz; break; } }
    return best < 1e9 ? edge : null; };
  // ---- for the camera. Every box is one of: 0 nothing (rails, wires, hairline poles), 1 a post to walk round, 2 a plate (sign, awning, cornice) that may whip by, 3 solid
  const NARROW = .27, sort = b => { const h = b.h, k = b.kind, x = h[0], z = h[2], up = h[1], a = Math.min(x, z), c = Math.max(x, z); if (k === 'rail' || k === 'water') return 0; if (c < .36 && up > .5) return 1;
    if (a >= NARROW && up >= NARROW) return 3; if (up < NARROW) return b.c[1]+up < Q[8]-.5 && a > .6 ? 3 : 2;      // a deck under him is a floor however thin it is
    return k !== 'sign' && c > 1.1 && up > .9 ? 3 : 2; };
  // moves a ball along a line: how far does it get? P.face then holds the face it met: its normal and where that plane lies
  let plates = true, bAxis = 0, bSign = 1, bBox = null; P.face = { n: [.5, .5, .5], c: .5, box: null };
  const swept = b => { const h = b.h, c = b.c, best = Q[7], vy = Q[4], oy = Q[1]-c[1], ball = Q[6], far = oy+vy*best, hy = h[1]+ball; if (oy > hy && far > hy || oy < -hy && far < -hy) return;      // all of the way above it or below it
    const s = sort(b); if (s < 2 || s === 2 && !plates) return; const cs = b.cos, sn = b.sin, wx = Q[0]-c[0], wz = Q[2]-c[2], ox = wx*cs-wz*sn, oz = wx*sn+wz*cs, vx = Q[3], vz = Q[5], ex = vx*cs-vz*sn, ez = vx*sn+vz*cs;
    const gap = Math.max(Math.abs(ox)-h[0], Math.abs(oy)-h[1], Math.abs(oz)-h[2]); if (gap <= 0) return; const r = Math.min(ball, gap*.92);      // starting close to a wall: use only the room there is
    let t0 = 0, t1 = best, axis = -1, sign = 1;
    { const w = h[0]+r; if (Math.abs(ex) < 1e-7) { if (Math.abs(ox) > w) return; } else { const p = (-w-ox)/ex, q = (w-ox)/ex, lo = Math.min(p, q); if (lo > t0) { t0 = lo; axis = 0; sign = ex > 0 ? -1 : 1; } t1 = Math.min(t1, Math.max(p, q)); } }
    { const w = h[1]+r; if (Math.abs(vy) < 1e-7) { if (Math.abs(oy) > w) return; } else { const p = (-w-oy)/vy, q = (w-oy)/vy, lo = Math.min(p, q); if (lo > t0) { t0 = lo; axis = 1; sign = vy > 0 ? -1 : 1; } t1 = Math.min(t1, Math.max(p, q)); } }
    { const w = h[2]+r; if (Math.abs(ez) < 1e-7) { if (Math.abs(oz) > w) return; } else { const p = (-w-oz)/ez, q = (w-oz)/ez, lo = Math.min(p, q); if (lo > t0) { t0 = lo; axis = 2; sign = ez > 0 ? -1 : 1; } t1 = Math.min(t1, Math.max(p, q)); } }
    if (t0 >= t1 || axis < 0) return; Q[7] = t0; bAxis = axis; bSign = sign; bBox = b; };
  P.sweep = (p, dir, len, r, all = true) => { const vx = dir[0], vz = dir[2]; Q[0] = p[0]; Q[1] = Q[8] = p[1]; Q[2] = p[2]; Q[3] = vx; Q[4] = dir[1]; Q[5] = vz; Q[6] = r; Q[7] = len; plates = all; bBox = null; solid.near(p[0]+vx*len*.5, p[2]+vz*len*.5, Math.sqrt(vx*vx+vz*vz)*len*.5+r+.1, swept);
    const f = P.face, b = bBox, n = f.n; f.box = b; if (b) { n[0] = bAxis === 0 ? b.cos*bSign : bAxis === 2 ? b.sin*bSign : 0; n[1] = bAxis === 1 ? bSign : 0; n[2] = bAxis === 0 ? -b.sin*bSign : bAxis === 2 ? b.cos*bSign : 0; f.c = n[0]*b.c[0]+n[1]*b.c[1]+n[2]*b.c[2]+b.h[bAxis]; } return Q[7]; };
  // puts the lens in clear air: round posts, to the near side of plates. False when it is inside something solid
  const side = x => x < 0 ? -1 : 1; let lens = null, open = true, pushed = 0; const clear = b => { const h = b.h, c = b.c, gr = Q[6], wy = lens[1]-c[1], ay = Math.abs(wy); if (ay > h[1]+gr) return; const s = sort(b); if (!s) return; const wx = lens[0]-c[0], wz = lens[2]-c[2];
    if (s === 1) { const R = Math.max(h[0], h[2])*1.15+gr+.12, d = Math.sqrt(wx*wx+wz*wz); if (d >= R-1e-4) return; pushed++; const k = d > 1e-4 ? R/d : 0; lens[0] = c[0]+(k ? wx*k : R); lens[2] = c[2]+wz*k; return; }
    const cs = b.cos, sn = b.sin, lx = wx*cs-wz*sn, lz = wx*sn+wz*cs, ox = h[0]+gr-Math.abs(lx), oy = h[1]+gr-ay, oz = h[2]+gr-Math.abs(lz); if (ox <= 1e-4 || oy <= 1e-4 || oz <= 1e-4) return; pushed++; const m = Math.min(ox, oy, oz); if (s === 3 && m > gr*1.05) { open = false; return; }
    const up = oy === m ? 1 : 0, a = up || ox !== m ? 0 : m*side(lx), e = up || ox === m ? 0 : m*side(lz); lens[0] += a*cs+e*sn; lens[1] += up*m*side(wy); lens[2] += e*cs-a*sn; };
  P.clear = (at, r) => { lens = at; Q[6] = r; for (let i = 0; i < 4; i++) { open = true; pushed = 0; solid.near(at[0], at[2], r+.7, clear); if (!open) return false; if (!pushed) return true; } return false; };      // (two panels back to back push against each other: that is not clear)
  // a slim post between the lens and him: how far beside the line it stands (left -, right +) and how far along, or null
  const post = { side: .5, t: .5, w: .5 }; let hit = false; const inLine = b => { if (sort(b) !== 1) return; const vx = Q[3], vz = Q[5], wx = b.c[0]-Q[0], wz = b.c[2]-Q[2], l = Math.sqrt(vx*vx+vz*vz) || 1, ux = vx/l, uz = vz/l, t = wx*ux+wz*uz; if (t < .7 || t > Q[7]-.35) return; if (Math.abs(Q[1]+Q[4]/l*t-b.c[1]) > b.h[1]) return; const s = wx*-uz+wz*ux, a = Math.abs(s), w = Math.max(b.h[0], b.h[2]); if (w > .055 && a < w+Q[10]) { Q[10] = a-w; post.side = s; post.t = t; post.w = w; hit = true; } };
  P.postOn = (p, dir, len, w) => { Q[0] = p[0]; Q[1] = p[1]; Q[2] = p[2]; Q[3] = dir[0]; Q[4] = dir[1]; Q[5] = dir[2]; Q[7] = len; Q[10] = w; hit = false; const h = len*.5; solid.near(p[0]+dir[0]*h, p[2]+dir[2]*h, h+.2, inLine); return hit ? post : null; };
  // ---- searches. Candidates go into fixed rows of numbers: value, x, y, z, normal x and z, and whether it is a perch; boxes and live holds beside them
  const MANY = 192, row = new Float64Array(MANY*7), rowBox = new Array(MANY).fill(null), rowLive = new Array(MANY).fill(null); let rows = 0, A = null;
  const add = (box, live) => { let i = rows; if (i >= MANY) { i = 0; for (let k = 1; k < MANY; k++) if (row[k*7] < row[i*7]) i = k; if (row[i*7] >= C[0]) return; } else rows++; const o = i*7; for (let k = 0; k < 7; k++) row[o+k] = C[k]; rowBox[i] = box; rowLive[i] = live; }, C = new Float64Array(7);
  const best = () => { let b = -1, v = -1e8; for (let i = 0; i < rows; i++) if (row[i*7] > v) { v = row[i*7]; b = i; } return b; };
  const done = () => { for (let i = 0; i < rows; i++) rowBox[i] = rowLive[i] = null; rows = 0; };
  // a place for the line of light: the edge of a ledge, bridge, rail or roof ahead and above
  const KIND = { ledge: 1, bridge: 1, rail: 1, canopy: .8, building: .75, sign: .7, post: .5 }, hold = { p: [.5, .5, .5], n: [.5, 0, .5], box: null, live: null, d: .5 }; let own = null; const others = b => b === own || THIN[b.kind] === 1;
  // Q: 0-2 him, 3 and 5 the way, 10-12 the ideal point
  const swingFrom = b => { const w = KIND[b.kind]; if (!w) return; const h = b.h, c = b.c, y = c[1]+h[1]; if (y < Q[1]+A.minUp && b.kind !== 'building') return; const cs = b.cos, sn = b.sin, fx = Q[3], fz = Q[5];
    const wx = Q[10]-c[0], wz = Q[12]-c[2], px = Q[0]-c[0], pz = Q[2]-c[2]; let lx = clamp(wx*cs-wz*sn, -h[0], h[0]), lz = clamp(wx*sn+wz*cs, -h[2], h[2]);
    if (Math.abs(lx) < h[0] && Math.abs(lz) < h[2]) { if (h[0]-Math.abs(lx) < h[2]-Math.abs(lz)) lx = Math.sign(lx || px*cs-pz*sn)*h[0]; else lz = Math.sign(lz || px*sn+pz*cs)*h[2]; }
    const gx = c[0]+lx*cs+lz*sn, gz = c[2]-lx*sn+lz*cs, gy = Math.min(y, Math.max(Q[1]+A.minUp+2, Math.min(y, Q[11]+6))), dx = gx-Q[0], dy = gy-Q[1], dz = gz-Q[2], flat = Math.sqrt(dx*dx+dz*dz), D = Math.sqrt(dx*dx+dy*dy+dz*dz); if (gy > y || dy < A.minUp || D > A.range || D < 4) return;
    const fwd = (dx*fx+dz*fz)/(flat || 1); if (fwd < -.25) return; const a = gx-Q[10], e = (gy-Q[11])*.8, g = gz-Q[12], off = Math.sqrt(a*a+e*e+g*g), long = h[0]-Math.abs(lx) < 1e-3, nx = long ? Math.sign(lx)*cs : Math.sign(lz)*sn, nz = long ? -Math.sign(lx)*sn : Math.sign(lz)*cs;
    const face = b.kind === 'rail' || b.kind === 'bridge' || b.kind === 'post' ? 0 : Math.max(0, -(nx*fx+nz*fz)-.35);      // a wall straight ahead is a poor thing to swing from
    C[0] = (28-off)*w+fwd*4-face*22; C[1] = gx; C[2] = gy; C[3] = gz; C[4] = nx; C[5] = nz; C[6] = 0; add(b, null); };
  // things that move and can be swung from: W.city.holds = [{ p: [x, y, z], r, gone? }], p is read live
  const swingLive = h => { if (h.gone) return; const q = h.p, dx = q[0]-Q[0], dy = q[1]-Q[1], dz = q[2]-Q[2], D = Math.sqrt(dx*dx+dy*dy+dz*dz); if (dy < A.minUp || D > A.range || D < 4) return; const fwd = (dx*Q[3]+dz*Q[5])/(Math.sqrt(dx*dx+dz*dz) || 1); if (fwd < -.1) return; const a = q[0]-Q[10], e = (q[1]-Q[11])*.6, g = q[2]-Q[12]; C[0] = 34-Math.sqrt(a*a+e*e+g*g)*.8+fwd*6; C[1] = q[0]; C[2] = q[1]; C[3] = q[2]; C[4] = C[5] = C[6] = 0; add(null, h); };
  P.anchor = (p, fx, fz, t) => { A = t; rows = 0; Q[0] = p[0]; Q[1] = p[1]; Q[2] = p[2]; Q[3] = fx; Q[5] = fz; Q[10] = p[0]+fx*t.ahead; Q[11] = p[1]+t.over; Q[12] = p[2]+fz*t.ahead;
    solid.near(p[0]+fx*t.range*.4, p[2]+fz*t.range*.4, t.range*.75, swingFrom); const live = W.city.holds; if (live) for (let i = 0; i < live.length; i++) swingLive(live[i]);
    for (let n = 0; n < 9; n++) { const i = best(), o = i*7; if (i < 0 || row[o] < 0) break; const x = row[o+1], y = row[o+2], z = row[o+3], nx = row[o+4], nz = row[o+5], ex = x+nx*.15-p[0], ey = y+.05-p[1]-1.4, ez = z+nz*.15-p[2], L = Math.sqrt(ex*ex+ey*ey+ez*ez); row[o] = -1e9; own = rowBox[i]; if (ray(p[0], p[1]+1.4, p[2], ex/L, ey/L, ez/L, L-.1, others)) continue;
      hold.p[0] = x; hold.p[1] = y; hold.p[2] = z; hold.n[0] = nx; hold.n[2] = nz; hold.box = own; hold.live = rowLive[i]; hold.d = L; own = null; done(); return hold; }
    own = null; done(); return null; };
  // ---- for the straight pull: the best edge or perch in view. The view may be far from exact, distance and direction are weighed together
  // Q: 0-2 him, 3 and 5 the way, 4 how far up he looks
  const goal = { p: [.5, .5, .5], n: [.5, .5], box: null, d: .5 };
  const rate = () => { const dx = C[1]-Q[0], dz = C[3]-Q[2], dy = C[2]-Q[1], f = Math.sqrt(dx*dx+dz*dz), D = Math.sqrt(f*f+dy*dy); C[0] = -1; if (D > A.range || D < A.near || dy > A.up || dy < -A.down || f < 2) return; const off = Math.acos(clamp((dx*Q[3]+dz*Q[5])/f, -1, 1)); if (off > A.cone) return; C[0] = 3-off/A.cone*1.7-Math.abs(Math.atan2(dy, f)-Q[4]*.6-.10)*1.1-Math.abs(D-(A.like ?? 20))/34; };
  const pullTo = b => { const h = b.h, c = b.c, k = b.kind; if (b.moving || !(k === 'building' || k === 'ledge' || k === 'bridge' || k === 'canopy') || Math.min(h[0], h[2]) < .3) return; const cs = b.cos, sn = b.sin, wx = Q[0]+Q[3]*6-c[0], wz = Q[2]+Q[5]*6-c[2], px = Q[0]-c[0], pz = Q[2]-c[2], hx = px*cs-pz*sn, hz = px*sn+pz*cs, ox = Math.abs(hx)-h[0], oz = Math.abs(hz)-h[2]; if (ox < 0 && oz < 0) return;
    let lx = clamp(wx*cs-wz*sn, .3-h[0], h[0]-.3), lz = clamp(wx*sn+wz*cs, .3-h[2], h[2]-.3), ax = 0, az = 0; if (ox > oz) { ax = Math.sign(hx); lx = ax*(h[0]-.05); } else { az = Math.sign(hz); lz = az*(h[2]-.05); }
    C[1] = c[0]+lx*cs+lz*sn; C[2] = c[1]+h[1]; C[3] = c[2]-lx*sn+lz*cs; rate(); if (C[0] <= 0) return; C[0] -= .35; C[4] = ax*cs+az*sn; C[5] = -ax*sn+az*cs; C[6] = 0; add(b, null); };
  P.mark = (p, yaw, pitch, z, perches) => { A = z; rows = 0; const fx = Math.sin(yaw), fz = Math.cos(yaw); Q[0] = p[0]; Q[1] = p[1]; Q[2] = p[2]; Q[3] = fx; Q[4] = pitch; Q[5] = fz;
    if (perches) for (let i = 0; i < perches.length; i++) { const q = perches[i].p ?? perches[i]; C[1] = q[0]; C[2] = q[1]; C[3] = q[2]; rate(); if (C[0] > 0) { C[4] = C[5] = 0; C[6] = 1; add(null, null); } }
    solid.near(p[0]+fx*z.range*.5, p[2]+fz*z.range*.5, z.range*.55, pullTo);
    for (let n = 0, most = z.tries ?? 10; n < most;) { const i = best(), o = i*7; if (i < 0) break; row[o] = -1e9; const x = row[o+1], y = row[o+2], w = row[o+3]; if (!P.fits(x, y, w, .26, 1.2)) continue; n++; const f = P.floor(x, y+.4, w, .8); if (!f || Math.abs(f.p[1]-y) > .3 || f.box.kind === 'water') continue; const ex = x-p[0], ey = y+.9-p[1]-1.2, ez = w-p[2], L = Math.sqrt(ex*ex+ey*ey+ez*ez); if (ray(p[0], p[1]+1.2, p[2], ex/L, ey/L, ez/L, L-.7, thin)) continue;
      const l = Math.sqrt(ex*ex+ez*ez) || 1; goal.p[0] = x; goal.p[1] = f.p[1]; goal.p[2] = w; goal.n[0] = row[o+4] || -ex/l; goal.n[1] = row[o+5] || -ez/l; goal.box = f.box; goal.d = L; done(); return goal; }
    done(); return null; };
  // a lamp post or pylon beside his way, on the side he steers to (side: +1 his right). Q: 0-2 him, 3 and 5 the way, 6 reach, 7 best so far
  const pole = { x: .5, z: .5, w: .5, top: .5, side: 0, d: .5, box: null }; let poleSide = 1;
  const poles = b => { const h = b.h, c = b.c, w = Math.max(h[0], h[2]), up = h[1]; if (b.kind === 'rail' || b.kind === 'water' || b.moving || w > .85 || w < .05 || up < .9 || c[1]+up < Q[1]+2 || c[1]-up > Q[1]+1.1) return; const dx = c[0]-Q[0], dz = c[2]-Q[2], d = Math.sqrt(dx*dx+dz*dz), on = dx*Q[3]+dz*Q[5], off = dz*Q[3]-dx*Q[5]; if (d > Q[6] || on < -.6 || Math.abs(off) < w+.1 && on > 0 && d < 1) return;
    if (off*poleSide < 0 && Math.abs(off) > .5) return; const q = 10-d-Math.abs(on-1.2)*.4; if (q > Q[7]) { Q[7] = q; pole.x = c[0]; pole.z = c[2]; pole.w = w; pole.top = c[1]+up; pole.side = poleSide; pole.d = d; pole.box = b; } };
  P.pole = (p, vx, vz, side, reach) => { const l = Math.sqrt(vx*vx+vz*vz) || 1; Q[0] = p[0]; Q[1] = p[1]; Q[2] = p[2]; Q[3] = vx/l; Q[5] = vz/l; Q[6] = reach; Q[7] = -1; poleSide = side; solid.near(p[0]+Q[3]*1.2, p[2]+Q[5]*1.2, reach, poles); return Q[7] > 0 ? pole : null; };
  // something at chest height ahead with room to slide through below it
  P.gap = (p, dx, dz, len, r, h) => { const a = ray(p[0], p[1]+1.35, p[2], dx, 0, dz, len) ?? ray(p[0], p[1]+1.7, p[2], dx, 0, dz, len); if (!a || Math.abs(a.n[1]) > .5) return false; if (ray(p[0], p[1]+.45, p[2], dx, 0, dz, a.t+1.1) || ray(p[0], p[1]+h-.12, p[2], dx, 0, dz, a.t+.5)) return false; const x = p[0]+dx*(a.t+.35), z = p[2]+dz*(a.t+.35), f = P.floor(x, p[1]+.5, z, 1); return !!f && Math.abs(f.p[1]-p[1]) < .3 && P.fits(x, f.p[1], z, r, h); };
  // A few hundred questions round the start while the game loads: the browser learns every branch now, not in the middle of the first jump
  P.warm = (p, n = 260) => { let r = 9; const next = () => (r = r*16807%2147483647)/2147483647, at = [.5, .5, .5], d = [.5, .5, .5]; for (let i = 0; i < n; i++) { const a = next()*6.283, e = i%5 ? next()-.5 : 0; at[0] = p[0]+(next()-.5)*70; at[1] = p[1]+next()*next()*24; at[2] = p[2]+(next()-.5)*70; d[0] = Math.sin(a)*Math.cos(e); d[1] = i%9 ? Math.sin(e) : 0; d[2] = Math.cos(a)*Math.cos(e); P.sweep(at, d, 1+next()*9, .2, i%2 === 0); P.postOn(at, d, 6, .3); P.fits(at[0], at[1], at[2], .34, 1.8); P.clear(at, .12); } };
  return P;
}
