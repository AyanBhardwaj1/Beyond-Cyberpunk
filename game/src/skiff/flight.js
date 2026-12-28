// How the Lark flies. F is the craft: p the middle of the keel, v, and its attitude. Nothing here knows about the hero or draws anything, so it can be tested alone.
//   F.fly(dt, c)   c: { x, z, boost, sink, look, tip, gas }   stick, Lumen boost wanted, C held, view yaw relative to the nose, view pitch
//   F.steer(dt)    without a pilot: hover, face a point, go home
// After each step: F.scrape 0..1, F.hits (contacts this frame, F.hit(i) -> {p, n, v}), F.near (something passed close), F.above, F.room (free metres left, right)
import { clamp, lerp, damp, smooth, wrap } from '../engine/math.js';
import { T } from './tune.js';
const { sin, cos, abs, min, max, tan, atan2, sqrt, exp } = Math, THIN = { post: 1, rail: 1, sign: 1 }, NOTHING = -1e9, hypot = (x, y, z = 0) => sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage of each number it is given
// places in Z: the ball being tested, the nose (sines and cosines), what a wall does, the nearest things, and what lasts from frame to frame
const CX = 0, CY = 1, CZ = 2, CR = 3, OFF = 4, SY = 5, CY2 = 6, SP = 7, CP = 8, SPIN = 9, LIFT = 10, GAP = 11, GSIDE = 12, LE = 13, RI = 14, RUB = 15, WAIT = 16, PX = 17, PY = 18, PZ = 19, HOME = 20;
export function createFlight(W) {
  const solid = W.city.solid, F = { p: [0, 0, 0], v: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, rollV: 0, speed: 0, turn: 0, boost: 0, boosting: false, brake: 0, scrape: 0, above: 99, room: [9, 9], near: null, stuck: 0, thrust: 0, bump: 0, help: 0, n: 0, slip: [0, 0, 0] }, p = F.p, v = F.v;
  // ---- numbers that several functions share live in one fixed list: a decimal in a shared `let` makes garbage at every write
  const Z = new Float64Array(24); Z[CY2] = Z[CP] = 1; Z[GAP] = Z[LE] = Z[RI] = 9;
  // ---- contacts, kept in fixed places so a scrape costs no garbage
  const list = Array.from({ length: 12 }, () => ({ p: [0, 0, 0], n: [0, 0, 0], d: 0, v: 0, box: null })); let gapBox = null;
  F.hit = i => list[i];
  const nose = () => { Z[SY] = sin(F.yaw); Z[CY2] = cos(F.yaw); Z[SP] = sin(F.pitch); Z[CP] = cos(F.pitch); };
  // one ball of the hull against one box: moved out, and the speed into it taken away. Things that move push with their own speed
  const ball = b => {
    const thin = THIN[b.kind] === 1 && min(b.h[0], b.h[2]) < .14, r = thin ? T.hull.thin : Z[CR], wx = Z[CX]-b.c[0], wy = Z[CY]-b.c[1], wz = Z[CZ]-b.c[2]; if (abs(wy) > b.h[1]+r) return; const x = wx*b.cos-wz*b.sin, z = wx*b.sin+wz*b.cos; if (abs(x) > b.h[0]+r || abs(z) > b.h[2]+r) return;
    let qx = clamp(x, -b.h[0], b.h[0]), qy = clamp(wy, -b.h[1], b.h[1]), qz = clamp(z, -b.h[2], b.h[2]), nx = x-qx, ny = wy-qy, nz = z-qz, d = hypot(nx, ny, nz), dep; if (d > r) return;
    if (d > 1e-5) { nx /= d; ny /= d; nz /= d; dep = r-d; } else { const a = b.h[0]-abs(x), c = b.h[2]-abs(z), u = b.h[1]-wy; nx = ny = nz = 0; if (u < a && u < c) { ny = 1; dep = u+r; } else if (a < c) { nx = Math.sign(x) || 1; dep = a+r; } else { nz = Math.sign(z) || 1; dep = c+r; } }
    const gx = nx*b.cos+nz*b.sin, gz = -nx*b.sin+nz*b.cos; p[0] += gx*dep; p[1] += ny*dep; p[2] += gz*dep; Z[CX] += gx*dep; Z[CY] += ny*dep; Z[CZ] += gz*dep; const bv = b.vel, u = (v[0]-(bv?.[0] ?? 0))*gx+(v[1]-(bv?.[1] ?? 0))*ny+(v[2]-(bv?.[2] ?? 0))*gz;
    if (u < 0) { const e = (1+(u < -6 ? T.wall.bounce : 0))*u*(thin ? .6 : 1); v[0] -= gx*e; v[1] -= ny*e; v[2] -= gz*e; }
    // where it touched turns it: a wall at the bow swings the bow away
    if (!thin && abs(ny) < .6) { const side = gx*Z[CY2]-gz*Z[SY]; Z[SPIN] += side*(Z[OFF] > .5 ? 1 : Z[OFF] < -.5 ? -.35 : .4)*min(1, .25+abs(u)*.10); if (Z[OFF] > .5 && gx*Z[SY]+gz*Z[CY2] < -.75) Z[LIFT] = 1; }
    if (F.n < list.length) { const h = list[F.n++]; h.p[0] = Z[CX]-gx*r; h.p[1] = Z[CY]-ny*r; h.p[2] = Z[CZ]-gz*r; h.n[0] = gx; h.n[1] = ny; h.n[2] = gz; h.v = max(0, -u); h.box = b; h.d = thin ? .4 : 1; } };
  // how close everything else is, by side. Also which thing it is, so each is counted once
  const pass = b => { const wx = p[0]-b.c[0], wy = p[1]+T.hull.up-b.c[1], wz = p[2]-b.c[2]; if (abs(wy) > b.h[1]+1.2) return; const x = wx*b.cos-wz*b.sin, z = wx*b.sin+wz*b.cos, qx = clamp(x, -b.h[0], b.h[0])-x, qz = clamp(z, -b.h[2], b.h[2])-z, d = hypot(qx, qz); if (d > 6 || d < 1e-3) return; const gx = (qx*b.cos+qz*b.sin)/d, gz = (-qx*b.sin+qz*b.cos)/d, side = gx*Z[CY2]-gz*Z[SY]; if (abs(side) < .5) return; if (side > 0) Z[LE] = min(Z[LE], d); else Z[RI] = min(Z[RI], d); if (d < Z[GAP]) { Z[GAP] = d; Z[GSIDE] = side > 0 ? 1 : -1; gapBox = b; } };
  const o = [0, 0, 0], dn = [0, -1, 0], a = [0, 0, 0]; const floorAt = (x, y, z, down) => { o[0] = x; o[1] = y; o[2] = z; const b = solid.cast(o, dn, down, wire); if (!b) return NOTHING; const top = b.c[1]+b.h[1]; return top <= y+1e-6 ? top : NOTHING; }, wire = b => THIN[b.kind] === 1;
  let lastBox = null;
  function move(dt) {
    F.n = 0; Z[SPIN] = 0; Z[LIFT] = 0; nose(); const s = hypot(v[0], v[1], v[2]), n = min(12, max(1, Math.ceil(s*dt/.40))), k = dt/n;
    for (let i = 0; i < n; i++) { p[0] += v[0]*k; p[1] += v[1]*k; p[2] += v[2]*k; for (let j = 0; j < 3; j++) { Z[OFF] = T.hull.at[j]; Z[CR] = T.hull.r; Z[CX] = p[0]+Z[SY]*Z[CP]*Z[OFF]; Z[CY] = p[1]+Z[SP]*Z[OFF]+T.hull.up; Z[CZ] = p[2]+Z[CY2]*Z[CP]*Z[OFF]; solid.near(Z[CX], Z[CZ], Z[CR]+.05, ball); } }
    let worst = 0, touch = 0; for (let i = 0; i < F.n; i++) { const h = list[i]; worst = max(worst, h.v*h.d); touch = max(touch, h.d); } F.bump = worst; Z[RUB] = touch ? min(1, Z[RUB]+dt*9) : max(0, Z[RUB]-dt*7); const now = hypot(v[0], v[1], v[2]); F.scrape = Z[RUB]*smooth(3, 16, now);
    if (touch) { const l = exp(-T.wall.rub*touch*dt); v[0] *= l; v[2] *= l; }
    if (Z[SPIN]) F.yaw = wrap(F.yaw+clamp(Z[SPIN], -1, 1)*T.wall.turn*dt);
    // speed is what is left along the nose; the rest is slide
    nose(); F.speed = v[0]*Z[SY]*Z[CP]+v[1]*Z[SP]+v[2]*Z[CY2]*Z[CP]; if (worst > 7 && F.speed < s*.45) F.speed = max(F.speed, s*.30);
  }
  function around(dt) {
    Z[LE] = Z[RI] = Z[GAP] = 9; gapBox = null; nose(); solid.near(p[0], p[2], 6, pass); F.room[0] = Z[LE]; F.room[1] = Z[RI]; F.near = null; if (Z[WAIT] > 0) Z[WAIT] -= dt; const s = hypot(v[0], v[1], v[2]);
    if (gapBox && Z[GAP] < T.near.reach*.62 && s > T.near.speed && gapBox !== lastBox && Z[WAIT] <= 0 && !F.n) { lastBox = gapBox; Z[WAIT] = T.near.wait; F.near = { side: Z[GSIDE], d: Z[GAP], k: clamp((s-T.near.speed)/24)*clamp(1.4-Z[GAP]/T.near.reach) }; }
    const g = floorAt(p[0], p[1]+.5, p[2], 90); F.above = g > NOTHING ? p[1]-g : 90; }
  // the cushion: it never lands by accident, rides up steps and over low walls, and settles softly
  function cushion(dt, want) {
    let need = 0; const s = hypot(v[0], v[2]), look = clamp(s*.30, 0, 9), h = F.above; if (h < T.cushion) need = max(need, (T.hover-h)*7+(h < T.hover ? 0 : -3.2*(h-T.hover)));
    let low = h < T.cushion ? (T.hover-h)*6 : -99;
    if (s > 3) { const g = floorAt(p[0]+v[0]/s*look, p[1]+2.3, p[2]+v[2]/s*look, 5.2); if (g > NOTHING) low = max(low, (T.hover-(p[1]-g))*(s*.30 > 3 ? 4.6 : 3.2)); }
    if (v[1] < low) v[1] += (low-v[1])*(1-exp(-13*dt)); if (h < T.hover*.7 && v[1] < 0) v[1] = damp(v[1], 0, 20, dt); return need; }
  // the end of the ward: outwards ever slower, and the nose comes round until it points home again. Both sides together make one way home, so a corner does not hold him.
  // Z[HOME] is the turn it asks for (rad/s), so that the craft can lean into it
  function edges(dt) { const b = W.city.reach ?? W.city.bounds, E = T.edge; Z[HOME] = 0; if (b) { let ox = 0, oz = 0, far = 0; for (let i = 0; i < 2; i++) { const j = i*2, lo = b[i], hi = b[i+2], out = p[j] > hi ? p[j]-hi : p[j] < lo ? p[j]-lo : 0, s = Math.sign(out), q = abs(out); if (q <= E.soft) continue; const m = clamp((q-E.soft)/(E.hard-E.soft)); if (v[j]*s > 0) v[j] = s*min(v[j]*s, (1-m)*16); if (q > E.hard) p[j] -= s*(q-E.hard)*min(1, dt*6); if (j) oz = s*m; else ox = s*m; far = max(far, m); }
      if (far > 0) { const e = wrap(atan2(-ox, -oz)-F.yaw), k = smooth(E.home, E.home+.45, abs(e)); if (k > 0) { Z[HOME] = Math.sign(e)*k*min(1, .06+far*1.5)*E.turn; F.yaw = wrap(F.yaw+Z[HOME]*dt); } }
      // out there is no ground: he does not sink away into nothing
      if (far > 0 && F.above >= 90 && p[1] < E.low) { v[1] = max(v[1], 0); p[1] += (E.low-p[1])*min(1, dt*4); } }
    if (p[1] > E.top-12 && v[1] > 0) v[1] *= clamp((E.top-p[1])/12); }

  // a wall ahead that he is not already steering round: the craft leans away from it by itself, to the freer side. F.help 0..1 says how much, so the view can go along
  let side = 0; const O = [0, 0, 0]; function dodge(s, braking, own) {
    const h = hypot(v[0], v[2]); if (s < 11 || h < 9 || braking > .3) { side = 0; return F.help = 0; } const len = h*T.dodge.secs, x = v[0]/h, z = v[2]/h; O[0] = p[0]; O[1] = p[1]+.25; O[2] = p[2]; a[0] = x; a[1] = clamp(v[1]/h, -.5, .8); a[2] = z; const l = hypot(1, a[1]); a[0] /= l; a[1] /= l; a[2] /= l; const r = solid.ray(O, a, len, wire); if (!r || abs(r.n[1]) > .6) { side = 0; return F.help = 0; }
    if (!side) { let best = -1; for (const k of [1, -1]) { const e = .75*k, fx = x*cos(e)+z*sin(e), fz = z*cos(e)-x*sin(e); a[0] = fx; a[1] = 0; a[2] = fz; const f = solid.ray(O, a, len*1.4, wire), d = (f ? f.t : len*1.4)*(1+.35*clamp(k*(fx*r.n[0]+fz*r.n[2]-(x*r.n[0]+z*r.n[2])), -1, 1))+(own*k > .3 ? len : 0); if (d > best) { best = d; side = k; } } }
    const k = smooth(0, .62, 1-r.t/len); F.help = k; return side*k*T.dodge.k; }
  F.fly = (dt, c) => {
    const s0 = F.speed, S = T.speed, q = T.turn, fast = max(0, s0), braking = c.z < -.2 ? -c.z : 0; F.brake = damp(F.brake, braking, 12, dt);
    // ---- engine
    const on = c.boost && fast > -1; if (on && !F.boosting) { F.speed += T.boost.kick*clamp((S.top-F.speed)/12); } F.boosting = on; F.boost = damp(F.boost, on ? 1 : 0, on ? 9 : 4, dt); const gas = max(0, c.z), want = on ? S.top : gas > .1 ? lerp(S.coast, S.cruise, gas) : S.coast; let acc;
    if (braking && !on) acc = F.speed > .5 ? -S.brake*braking*clamp(.35+F.speed/14) : (-S.back*braking-F.speed)*4; else if (F.speed < want) acc = (on ? S.boost : S.accel*(gas > .1 ? 1 : .5))*clamp((want-F.speed)/7, .12, 1); else acc = -(F.speed-want)*(gas > .1 || on ? .55 : .42)-1.2;
    if (F.speed > 6) acc -= 9.8*S.dive*sin(F.pitch)*(F.speed > S.top-1 && F.pitch < 0 ? 0 : 1); F.speed += acc*dt; if (F.speed > S.top) F.speed = damp(F.speed, S.top, 1.6, dt); F.thrust = damp(F.thrust, on ? 1 : gas*.55+(F.speed < 3 ? .12 : .1), 8, dt);
    // ---- steering: the view leads, the stick leans. The craft has to lean before it turns
    const most = fast < 29 ? lerp(q.slow, q.mid, smooth(4, 29, fast)) : lerp(q.mid, q.fast, smooth(29, 45, fast)), hard = 1+(q.brake-1)*F.brake*smooth(8, 20, fast); const own = clamp(c.look*q.look, -1, 1)*most*hard-c.x*most*hard, help = dodge(fast, braking, own)*most, w = clamp(own+help+Z[HOME]*.5, -most*1.2*hard, most*1.2*hard);
    const aim = clamp(-atan2(w*max(fast, 3), q.g), -q.lean, q.lean); F.rollV += ((aim-F.roll)*q.k-F.rollV*q.c)*dt; F.roll = clamp(F.roll+F.rollV*dt, -1.35, 1.35);
    const air = smooth(6, 16, fast), arc = -q.g*tan(clamp(F.roll, -1.25, 1.25))/max(fast, 8); F.turn = lerp(damp(F.turn, w, 7, dt), arc, air); F.yaw = wrap(F.yaw+F.turn*dt);
    const C = T.climb, still = smooth(1.5, 9, abs(F.speed)); let up = clamp((c.tip-C.level)*C.gain, C.down, C.up); if (abs(up) < .05) up = 0; if (c.sink) up = min(up, -.34); up *= still; const dp = clamp((up-F.pitch)*C.k, -C.rate, C.rate); F.pitch += dp*dt;
    // ---- the way it really goes: along the nose, minus what still slides
    nose(); const nx = Z[SY]*Z[CP], nz = Z[CY2]*Z[CP], al = v[0]*nx+v[1]*Z[SP]+v[2]*nz, lx = v[0]-nx*al, ly = v[1]-Z[SP]*al, lz = v[2]-nz*al, l0 = hypot(lx, ly, lz), g = exp(-lerp(lerp(T.grip.slow, T.grip.fast, smooth(12, 40, fast)), T.grip.brake, F.brake*smooth(8, 20, fast))*dt); if (l0 > .2 && F.speed > 0) F.speed += (hypot(F.speed, l0)-hypot(F.speed, l0*g))*T.grip.keep;
    const vert = c.sink && still < 1 ? -T.sink*(1-still) : 0; v[0] = nx*F.speed+lx*g; v[1] = Z[SP]*F.speed+ly*g+vert*(1-exp(-5*dt)); v[2] = nz*F.speed+lz*g;
    // held against a wall it climbs it
    if (Z[LIFT] && gas > .1) { v[1] = max(v[1], T.wall.climb); F.pitch = min(C.up*.6, F.pitch+2*dt); }
    if (F.above < 90) cushion(dt); edges(dt); Z[PX] = p[0]; Z[PY] = p[1]; Z[PZ] = p[2]; move(dt); if (Z[LIFT] && gas > .1) v[1] = max(v[1], T.wall.climb);
    // truly wedged: look for the most open way and take it
    const went = hypot(p[0]-Z[PX], p[1]-Z[PY], p[2]-Z[PZ])/dt; if ((gas > .3 || on) && went < 1.2) { if ((F.stuck += dt) > .55) { F.stuck = 0; free(); } } else F.stuck = max(0, F.stuck-dt*2);
    around(dt); return F; };
  function free() { let best = -1, bx = 0, by = 1, bz = 0; o[0] = p[0]; o[1] = p[1]+.3; o[2] = p[2]; const O = [o[0], o[1], o[2]]; for (let i = 0; i < 17; i++) { const t = i*Math.PI/4, k = i === 16 ? 0 : 1, u = i >= 8 ? .8 : 0, l = hypot(k, u) || 1; a[0] = i === 16 ? 0 : sin(t)*k/l; a[1] = i === 16 ? 1 : u/l; a[2] = i === 16 ? 0 : cos(t)*k/l; const h = solid.ray(O, a, 14), d = (h ? h.t : 14)+(a[0]*sin(F.yaw)+a[2]*cos(F.yaw))*1.5; if (d > best) { best = d; bx = a[0]; by = a[1]; bz = a[2]; } } v[0] = bx*8; v[1] = max(1.5, by*8); v[2] = bz*8; if (hypot(bx, bz) > .3) F.yaw = atan2(bx, bz); F.speed = 8; }

  // ---- nobody on it: hold a place and look at something
  F.rest = (dt, x, y, z, face) => { const k = 1-exp(-3.2*dt), dx = x-p[0], dy = y-p[1], dz = z-p[2], d = hypot(dx, dz), m = min(9, d*1.7)/(d || 1); v[0] += (dx*m-v[0])*k; v[1] += (clamp(dy*2, -5, 5)-v[1])*k; v[2] += (dz*m-v[2])*k; F.yaw = wrap(F.yaw+wrap(face-F.yaw)*(1-exp(-1.8*dt))); level(dt); cushion(dt); move(dt); around(dt); };
  const level = dt => { nose(); const side = v[0]*-Z[CY2]+v[2]*Z[SY], ahead = v[0]*Z[SY]+v[2]*Z[CY2]; F.roll = damp(F.roll, clamp(side*.055, -.6, .6), 4, dt); F.pitch = damp(F.pitch, clamp(-ahead*.018, -.3, .3), 4, dt); F.rollV = 0; F.boost = damp(F.boost, 0, 4, dt); F.brake = damp(F.brake, 0, 4, dt); F.thrust = damp(F.thrust, .12, 4, dt); F.turn = 0; F.speed = hypot(v[0], v[1], v[2]); };
  // ---- on its way to him or home: through anything, along a curve. (ax ay az: acceleration wanted)
  F.glideTo = (dt, ax, ay, az) => { v[0] += ax*dt; v[1] += ay*dt; v[2] += az*dt; p[0] += v[0]*dt; p[1] += v[1]*dt; p[2] += v[2]*dt; const s = F.speed = hypot(v[0], v[1], v[2]); if (s > 2) { const f = hypot(v[0], v[2]); if (f > 1) { const y = atan2(v[0], v[2]), e = wrap(y-F.yaw); F.yaw = wrap(F.yaw+e*(1-exp(-9*dt))); const side = ax*-cos(F.yaw)+az*sin(F.yaw); F.roll = damp(F.roll, clamp(side/38, -1.15, 1.15), 7, dt); } F.pitch = damp(F.pitch, clamp(atan2(v[1], f), -1.2, 1.2), 8, dt); } F.rollV = 0; F.n = 0; F.scrape = 0; F.near = null; F.room[0] = F.room[1] = 9; };
  // out of anything it is standing in, at once. What it moved is left in F.slip, so the picture can take its time
  F.fit = () => { const a0 = p[0], a1 = p[1], a2 = p[2], v0 = v[0], v1 = v[1], v2 = v[2], y = F.yaw; for (let i = 0; i < 8; i++) { move(0); if (!F.n) break; } v[0] = v0; v[1] = v1; v[2] = v2; F.yaw = y; F.n = 0; F.bump = 0; F.scrape = Z[RUB] = 0; F.slip[0] += a0-p[0]; F.slip[1] += a1-p[1]; F.slip[2] += a2-p[2]; };
  F.look = around; F.set = (x, y, z, yaw) => { p[0] = x; p[1] = y; p[2] = z; F.yaw = yaw; F.pitch = F.roll = F.rollV = F.turn = F.speed = F.boost = F.brake = F.scrape = F.stuck = 0; v[0] = v[1] = v[2] = 0; F.n = 0; F.boosting = false; F.slip[0] = F.slip[1] = F.slip[2] = 0; };
  return F;
}
