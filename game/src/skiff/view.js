// The camera while he rides: behind and a little above, wider with speed, thrown back by the boost, leaning with the craft. It hands the picture back to the hero's own camera without a cut.
import { clamp, lerp, damp, smooth, wrap } from '../engine/math.js';
import { T } from './tune.js';
const { sin, cos, sqrt } = Math, hypot = (x, y, z) => sqrt(x*x+y*y+z*z), noise = (t, s) => sin(t+s*7.1)*.5+sin(t*2.13+s*3.7)*.3+sin(t*4.31+s*1.3)*.2;
export function createView(W, H, F) {
  const C = T.cam, V = { yaw: 0, tip: 0, still: 9, dist: C.dist, near: C.dist, lag: 0, fov: 1.02, roll: 0, k: 1, back: 9, t: 0, last: 0, side: 0 }, K = H.cam, P = H.move.P, piv = [0, 0, 0], back = [0, 0, 0], dir = [0, 0, 1], from = [0, 0, 0], fdir = [0, 0, 1], q = [0, 0, 0], start = [0, 0, 0]; const f = new Float64Array(4);      // field of view and roll of the picture he came from, and what is left of their difference after he left
  const seen = V.seen = [...H.p], hold = () => { const c = W.cam; for (let i = 0; i < 3; i++) { from[i] = c.p[i]-seen[i]; fdir[i] = c.dir[i]; } f[0] = c.fov/(W.settings.fov ?? 1); f[1] = c.roll ?? 0; };
  V.begin = () => { V.yaw = K.yaw; V.tip = clamp(K.pitch, -1.2, .9); V.still = 9; hold(); V.k = 0; V.dist = V.near = clamp(K.dist ?? C.dist, 3, C.far); V.lag = 0; V.roll = f[1]; V.fov = f[0]; V.last = F.speed; V.back = 9; };
  // give it back: the hero's camera goes on from here, and what little it differs melts away
  V.end = () => { hold(); V.back = 0; const s = { yaw: V.yaw, pitch: V.tip, dist: V.dist, near: V.near, fov: V.fov, roll: V.roll }; K.resume(s); };
  // the craft turned by itself (stick, walls, the edge of the ward): the view goes with it. What the hand on the mouse asked for stays where it is
  V.carry = a => { V.yaw = wrap(V.yaw+a); };
  V.update = dt => { const S = W.settings, motion = S.reduceMotion ? .15 : S.cameraMotion ?? 1, I = W.input, play = W.state === 'play', lx = play ? I.look[0] : 0, ly = play ? I.look[1] : 0; V.t += dt; if (Math.abs(lx)+Math.abs(ly) > 1e-5) V.still = 0; else V.still += dt;
    V.yaw = wrap(V.yaw-lx); V.tip = clamp(V.tip-ly, -1.25, .95); { const e = wrap(V.yaw-F.yaw); if (Math.abs(e) > 2.3) V.yaw = wrap(F.yaw+Math.sign(e)*2.3); }
    const p = H.p, v = F.v, sp = hypot(v[0], v[1], v[2]), fast = smooth(9, 45, sp), acc = dt > 0 ? clamp((sp-V.last)/dt, -60, 60) : 0; V.last = sp; V.lag = damp(V.lag, clamp(acc*.030, -1.25, 1.0)*motion, 5, dt); V.dist = damp(V.dist, lerp(C.dist, C.far, fast), 2.6, dt); V.roll = damp(V.roll, F.roll*C.roll*motion*(1-.2*fast), 6, dt); V.side = damp(V.side, clamp(F.roll, -1, 1)*.75, 3.5, dt);
    const sy = sin(V.yaw), cy = cos(V.yaw), cp = cos(V.tip); dir[0] = sy*cp; dir[1] = sin(V.tip); dir[2] = cy*cp; const rx = -cy, rz = sy, s = F.p; start[0] = s[0]; start[1] = s[1]+.75; start[2] = s[2];
    // the point it looks from: over the craft, a little into the turn and ahead of it, as far as there is room
    piv[0] = s[0]+rx*V.side+v[0]*C.ahead*.6; piv[1] = s[1]+C.height+v[1]*C.ahead*.35; piv[2] = s[2]+rz*V.side+v[2]*C.ahead*.6; { const x = piv[0]-start[0], y = piv[1]-start[1], z = piv[2]-start[2], l = hypot(x, y, z) || 1; q[0] = x/l; q[1] = y/l; q[2] = z/l; const m = P.sweep(start, q, l, C.r); if (m < l) for (let i = 0; i < 3; i++) piv[i] = start[i]+q[i]*m; }
    back[0] = -dir[0]; back[1] = -dir[1]; back[2] = -dir[2]; const want = Math.max(2.2, V.dist+V.lag), room = P.sweep(piv, back, want, C.r); V.near = room < V.near ? damp(V.near, room, C.in, dt) : damp(V.near, room, C.out, dt); const d = Math.min(V.near, room);
    K.trauma = Math.max(0, (K.trauma ?? 0)-1.9*dt*(.35+(K.trauma ?? 0))); const tr = K.trauma, sh = (tr*tr*.055+smooth(33, 45, sp)*.0032+F.scrape*.008+F.boost*.0022)*motion, n = V.t*17, s1 = noise(n, 1)*sh, s2 = noise(n, 2)*sh, s3 = noise(n, 3)*sh*.6;
    V.fov = damp(V.fov, lerp(C.fov, motion < .3 ? lerp(C.fov, C.fast, .3) : C.fast, fast)+F.boost*.07*motion, F.boost > .5 ? 6 : 3.4, dt);
    const c = W.cam; let ex = piv[0]+back[0]*d, ey = piv[1]+back[1]*d, ez = piv[2]+back[2]*d, dx = dir[0]+rx*s1, dy = dir[1]+s2, dz = dir[2]+rz*s1, fov = V.fov, roll = V.roll+s3;
    if (V.k < 1) { V.k = Math.min(1, V.k+dt/.5); const e = 1-V.k*V.k*(3-2*V.k); ex += (p[0]+from[0]-ex)*e; ey += (p[1]+from[1]-ey)*e; ez += (p[2]+from[2]-ez)*e; dx += (fdir[0]-dx)*e; dy += (fdir[1]-dy)*e; dz += (fdir[2]-dz)*e; fov += (f[0]-fov)*e; roll += (f[1]-roll)*e; }
    const l = hypot(dx, dy, dz) || 1; c.p[0] = ex; c.p[1] = ey; c.p[2] = ez; c.dir[0] = dx/l; c.dir[1] = dy/l; c.dir[2] = dz/l; c.fov = clamp(fov*(S.fov ?? 1), .5, 1.8); c.roll = roll; H.hidden = d < .7; const M = H.move; M.camYaw = K.yaw = V.yaw; M.camPitch = K.pitch = V.tip; M.aim = V.still; };
  // after he left: the difference between his picture and the hero's own camera, found on the first frame, melts away
  const dp = [0, 0, 0], dd = [0, 0, 0]; 
  V.after = dt => { if (V.back >= C.back) return; const c = W.cam, S = W.settings; if (V.back <= 0) { for (let i = 0; i < 3; i++) { dp[i] = H.p[i]+from[i]-c.p[i]; dd[i] = fdir[i]-c.dir[i]; } f[2] = f[0]*(S.fov ?? 1)-c.fov; f[3] = f[1]-(c.roll ?? 0); if (hypot(dp[0], dp[1], dp[2]) > 6) { V.back = 9; return; } } V.back += dt; const k = clamp(V.back/C.back), e = 1-k*k*(3-2*k); for (let i = 0; i < 3; i++) { c.p[i] += dp[i]*e; c.dir[i] += dd[i]*e; } const l = hypot(c.dir[0], c.dir[1], c.dir[2]) || 1; for (let i = 0; i < 3; i++) c.dir[i] /= l; c.fov += f[2]*e; c.roll = (c.roll ?? 0)+f[3]*e; };
  return V;
}
