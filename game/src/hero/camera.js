// The camera: close and weighty on foot, wide and leaning in flight. It never cuts through walls and never fights the player's hand.
// Settings read here: W.settings.cameraMotion (0..1, sway shake and roll), reduceMotion (true cuts them hard), fov (multiplier, 1 = normal), cameraHelp (false stops automatic turning).
import { clamp, lerp, damp, smooth, wrap } from '../engine/math.js';
import { T } from './tune.js';
const C = T.cam, hyp = Math.hypot, noise = (t, s) => Math.sin(t*1.0+s*7.1)*.5+Math.sin(t*2.13+s*3.7)*.3+Math.sin(t*4.31+s*1.3)*.2;
export function createCamera(W, H, M) {
  const K = { yaw: H.yaw, pitch: C.rest, dist: C.dist, near: C.dist, feel: C.dist, block: 0, sink: 0, level: 0, wasFly: false, still: 9, roll: 0, fov: C.fov, trauma: 0, kick: [0, 0, 0], dip: 0, dipV: 0, side: C.shoulder, fight: 0, fx: 0, fz: 0, py: H.p[1], look: null, lookT: 0, shot: null, shotK: 0, title: 0, fade: 0, base: null, cut: true, ahead: [0, 0, 0], height: C.height, t: 0 };
  const FEEL = [.15, -.15, .32, -.32, .55, -.55, 0], FEEL_UP = [0, 0, 0, 0, 0, 0, .28], FEEL_W = [.12, .12, .42, .42, .78, .78, .3], probe = [0, 0, 0];      // feelers: angle to the side, tilt, how little each one counts
  const place = k => { pos[0] = pivot[0]-dir[0]*k; pos[1] = pivot[1]-dir[1]*k; pos[2] = pivot[2]-dir[2]*k; if (k < 1.6) { const up = (1.6-k)*.22, q = P.ray(pos[0], pos[1], pos[2], 0, 1, 0, up+C.radius); pos[1] += q ? Math.max(0, q.t-C.radius) : up; } return P.free(pos[0], pos[1], pos[2], .11); };
  const pivot = [0, 0, 0], dir = [0, 0, 1], back = [0, 0, 0], at = [0, 0, 0], from = [0, 0, 0], pos = [0, 0, 0], P = M.P;
  H.shake = (a, d) => { K.trauma = Math.min(1, K.trauma+a); if (d) { const s = a*7; K.kick[0] += d[0]*s; K.kick[1] += (d[1] ?? 0)*s; K.kick[2] += d[2]*s; } };
  H.lookAt = (p, secs = .5) => { K.look = p; K.lookT = p ? secs : 0; };
  H.shot = s => { K.shot = s ? { fov: C.fov, time: 1, ...s, age: 0 } : null; };
  W.on('land', e => { const s = e.speed; K.dipV -= Math.min(C.dipMax, s*C.dip)*(e.wall ? 4 : 11); });
  K.update = dt => {
    const I = W.input, S = W.settings, motion = S.reduceMotion ? .15 : S.cameraMotion ?? 1, play = W.state === 'play', dead = W.state === 'dead'; K.t += dt;
    if (W.ui?.camera?.(dt)) { K.cut = true; return; } if (W.state === 'title') return title(dt);
    const [lx, ly] = play ? I.look : [0, 0], moved = Math.abs(lx)+Math.abs(ly); if (moved > 1e-5) { K.still = 0; if (K.shot && moved > .004) K.shot = null; } else K.still += dt; if (moved > .02) K.lookT = 0;
    K.yaw = wrap(K.yaw-lx); K.pitch = clamp(K.pitch-ly, C.pitchMin, C.pitchMax);
    const p = H.p, v = H.v, st = H.state, fly = st === 'glide' || st === 'tether' || (st === 'air' && (H.above > 7 || H.diving)), sp = H.speed, flat = hyp(v[0], v[2]), fast = smooth(C.fast0, C.fast1, sp), help = S.cameraHelp !== false && play;
    // turn towards travel when the hand is off the mouse: firm in flight, a nudge on foot
    if (help && st === 'glide' && K.still > C.flyAfter) { const e = smooth(C.flyAfter, C.flyAfter+.5, K.still)*C.flyHelp; K.yaw = wrap(K.yaw+wrap(M.F.heading-K.yaw)*(1-Math.exp(-e*dt*1.5))); K.pitch = damp(K.pitch, clamp(C.restFly+M.F.path*.55, -1.0, .35), e, dt); }
    else if (help && K.still > C.helpAfter && flat > 3 && st !== 'ledge' && M.len > .2) { const e = smooth(C.helpAfter, C.helpAfter+.8, K.still), d = wrap(Math.atan2(v[0], v[2])-K.yaw), w = Math.abs(d) > 2.4 ? 0 : clamp(d, -1, 1); K.yaw = wrap(K.yaw+w*C.turnHelp*e*(st === 'wall' ? 1.6 : 1)*dt); if (st === 'ground') K.pitch = damp(K.pitch, C.rest, .7*e, dt); }
    // a long fall tips the view down by itself, and landing takes it back, whatever the mouse is doing
    const sink = help && st === 'air' && v[1] < -14 && K.still > C.helpAfter ? Math.min(0, -.62-K.pitch) : 0; K.sink = damp(K.sink, sink, sink < K.sink ? 1.1 : 4.5, dt); if (K.wasFly && st === 'ground' && help && K.pitch < C.fightPitch) K.level = .7; K.wasFly = st === 'glide' || st === 'air' && K.wasFly; if (K.level > 0) { K.level -= dt; if (moved > .02) K.level = 0; else K.pitch = damp(K.pitch, C.fightPitch, 5, dt); }
    // fights: step back, take in the whole ring, tip down a little
    let n = 0, ax = 0, az = 0; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || !((a.alert ?? 0) > .6)) continue; const dx = a.p[0]-p[0], dz = a.p[2]-p[2], q = hyp(dx, dz); if (q < C.fightR && Math.abs(a.p[1]-p[1]) < 5) { const w = 1-q/C.fightR; n += w; ax += dx*w; az += dz*w; } }
    const fight = n > 0 && !fly ? Math.min(1, n*1.4+.25) : 0; K.fight = damp(K.fight, fight, fight > K.fight ? 2.4 : 1.1, dt); K.fx = damp(K.fx, n ? ax/n : 0, 2.6, dt); K.fz = damp(K.fz, n ? az/n : 0, 2.6, dt); H.fighting = K.fight; if (K.fight > .1 && K.still > .5 && help) K.pitch = damp(K.pitch, C.fightPitch, .9*K.fight, dt);
    if (K.lookT > 0 && K.look) { K.lookT -= dt; const q = K.look, dx = q[0]-p[0], dy = (q[1] ?? p[1])+1.1-p[1]-C.height, dz = q[2]-p[2], e = 1-Math.exp(-3.4*dt); K.yaw = wrap(K.yaw+wrap(Math.atan2(dx, dz)-K.yaw)*e); K.pitch += (clamp(Math.atan2(dy, Math.max(4, hyp(dx, dz)))-.10, -.8, .7)-K.pitch)*e*.7; }      // q is where somebody stands: look at the chest, and never tip over because they are close
    // on something that moves: go exactly with it
    { const c = M.carried; if (c && (c[0] || c[1] || c[2] || c[3])) { K.py += c[1]; K.yaw = wrap(K.yaw+c[3]); c[0] = c[1] = c[2] = c[3] = 0; } }
    // the point it looks from: his shoulders, carried with his speed so it never trails or jitters; height is eased on stairs
    const rate = st === 'ground' || st === 'slide' || st === 'perch' ? 12 : 40; K.py += v[1]*dt*(rate > 20 ? 1 : 0); K.py = K.cut ? p[1] : damp(K.py, p[1], rate, dt); if (Math.abs(K.py-p[1]) > 2.2) K.py = p[1]+Math.sign(K.py-p[1])*2.2;
    const crouch = H.h < 1.3 ? .42 : 0; K.height = damp(K.height, (fly ? C.heightFly : C.height)-crouch, 7, dt); const lead = 1-Math.exp(-3.2*dt); for (let i = 0; i < 3; i++) { const w = clamp(v[i]*C.ahead*(i === 1 ? .55 : 1), -C.aheadMax, C.aheadMax)*(st === 'ground' ? .45 : 1); K.ahead[i] = K.cut ? w : K.ahead[i]+(w-K.ahead[i])*lead; }
    K.dipV += (-C.spring*K.dip-C.damp*K.dipV)*dt; K.dip = clamp(K.dip+K.dipV*dt, -C.dipMax, C.dipMax*.5);
    const tip = K.pitch+K.sink, cp = Math.cos(tip), sy = Math.sin(K.yaw), cy = Math.cos(K.yaw); dir[0] = sy*cp; dir[1] = Math.sin(tip); dir[2] = cy*cp; const rx = -cy, rz = sy;
    const wantSide = fly || st === 'wall' && !H.wallUp ? 0 : st === 'ledge' ? .2 : C.shoulder*(1-K.fight*.6); K.side = damp(K.side, wantSide, 3.5, dt);
    pivot[0] = p[0]+K.fx*C.fightPull*K.fight; pivot[1] = K.py+K.height+K.dip*motion; pivot[2] = p[2]+K.fz*C.fightPull*K.fight;
    // the shoulder and the lead are only used as far as there is room for them
    at[0] = rx*K.side+K.ahead[0]; at[1] = K.ahead[1]; at[2] = rz*K.side+K.ahead[2]; let l = hyp(at[0], at[1], at[2]); if (l > .01) { from[0] = p[0]; from[1] = p[1]+Math.min(K.height, H.h-.25); from[2] = p[2]; at[0] += pivot[0]-from[0]; at[1] += pivot[1]-from[1]; at[2] += pivot[2]-from[2]; l = hyp(at[0], at[1], at[2]); if (l > .001) { at[0] /= l; at[1] /= l; at[2] /= l; const m = P.sweep(from, at, l, C.radius*.8); K.lead = m < l*(K.lead ?? 1) || K.cut ? m/l : damp(K.lead, m/l, 6, dt); const q = l*Math.min(1, K.lead, m/l); pivot[0] = from[0]+at[0]*q; pivot[1] = from[1]+at[1]*q; pivot[2] = from[2]+at[2]*q; } }
    // distance: wider with speed, closer when looking up from the ground, wider for a fight
    let want = fly ? lerp(C.distFly, C.distFast, fast) : st === 'air' || st === 'wall' ? lerp(C.distAir, C.distFast, fast) : lerp(C.dist, C.dist+1.1, smooth(5, 14, sp)); if (H.crouch) want -= .7; if (st === 'perch') want += .8; if (K.pitch > .15 && !fly) want -= (K.pitch-.15)*1.8; want = lerp(want, Math.max(want, C.fight), K.fight); if (H.launching > 0) want += 1.2; K.dist = damp(K.dist, want, 2.8, dt);
    back[0] = -dir[0]; back[1] = -dir[1]; back[2] = -dir[2]; const wall = P.sweep(pivot, back, K.dist, C.radius, false), all = P.sweep(pivot, back, Math.min(K.dist, wall), C.radius);
    // feelers to both sides and above: a corner that is about to come between us draws the camera in early, so it never has to jump
    let feel = K.dist; for (let i = 0; i < 7; i++) { const o = FEEL[i], c = Math.cos(o), s = Math.sin(o); probe[0] = back[0]*c+back[2]*s; probe[1] = back[1]+FEEL_UP[i]; probe[2] = back[2]*c-back[0]*s; const l2 = hyp(probe[0], probe[1], probe[2]); probe[0] /= l2; probe[1] /= l2; probe[2] /= l2; const w = P.sweep(pivot, probe, K.dist, C.radius*.6, false); if (w < K.dist) feel = Math.min(feel, lerp(Math.max(w, 1.3), K.dist, FEEL_W[i])); } K.feel = K.cut ? feel : damp(K.feel, feel, feel < K.feel ? C.feelIn : 2.2, dt);
    // signs, awnings and posts only count when they stay in the way
    K.block = all < wall-.3 ? K.block+dt : Math.max(0, K.block-dt*2); const soft = K.block > .14 ? all : 99;
    const goal = Math.max(.12, Math.min(K.dist, wall, soft, Math.max(K.feel, .9))), was = K.cut ? goal : K.near; let k = goal < was ? damp(was, goal, C.in, dt) : damp(was, goal, C.out, dt); if (Math.abs(k-goal) < .01) k = goal;
    // while it eases in, the lens itself must stay in clear air: the furthest clear point on the way in wins
    if (!place(k)) { const top = k, low = Math.min(goal, k); let ok = false; for (let i = 1; i <= 10 && !ok; i++) { k = lerp(top, low, i/10); ok = place(k); } for (let i = 0; i < 9 && !ok && k > 0; i++) { k = Math.max(0, k-.16); ok = place(k); } if (!ok) { k = 0; pos[0] = p[0]; pos[1] = p[1]+Math.min(K.height, H.h-.25); pos[2] = p[2]; } } K.near = k;
    // lean, shake, width
    const lean = st === 'glide' ? H.bank*C.roll*(1-.25*fast) : st === 'wall' && !H.wallUp ? -H.wallSide*C.rollWall : st === 'tether' ? clamp((v[0]*rx+v[2]*rz)*.012, -.2, .2) : clamp(-M.S.turn*.012, -1, 1)*C.rollRun*smooth(5, 11, sp); K.roll = damp(K.roll, lean*motion, 5, dt);
    K.trauma = Math.max(0, K.trauma-C.decay*dt*(.35+K.trauma)); const buffet = (H.stall && st === 'glide' ? .16 : 0)+(sp > 34 && st !== 'ground' ? smooth(34, 80, sp)*.2 : 0), sh = (K.trauma*K.trauma+buffet*buffet*2)*motion, t = K.t*C.freq; for (let i = 0; i < 3; i++) K.kick[i] = damp(K.kick[i], 0, 9, dt);
    const s1 = noise(t, 1)*sh*C.shake, s2 = noise(t, 2)*sh*C.shake, s3 = noise(t, 3)*sh*C.shakeRoll, kx = K.kick[0]*motion*.035, ky = K.kick[1]*motion*.035, kz = K.kick[2]*motion*.035;
    K.fov = damp(K.fov, lerp(C.fov, lerp(C.fov, C.fovFast, motion < .3 ? .3 : 1), fast)+(H.launching > 0 ? .07*motion : 0)+(M.S.burst > 0 ? .08*motion : 0), 5, dt);
    const cam = W.cam, q = cam.p; let ex = pos[0]+kx, ey = pos[1]+ky, ez = pos[2]+kz, dx = dir[0]+rx*s1, dy = dir[1]+s2, dz = dir[2]+rz*s1, fov = K.fov, roll = K.roll+s3;
    // a takedown may borrow the camera for a moment
    const want2 = K.shot && K.shot.age < K.shot.time ? 1 : 0; if (K.shot) { K.shot.age += dt; if (want2) { K.sp = K.shot.p; K.sl = K.shot.look; K.sf = K.shot.fov; } else if (K.shotK < .02) K.shot = null; } K.shotK = want2 ? Math.min(1, K.shotK+dt/.16) : Math.max(0, K.shotK-dt/.28); if (K.shotK > 0 && K.sp) { const e = K.shotK*K.shotK*(3-2*K.shotK); let a = K.sp[0]-from[0], b = K.sp[1]-from[1], c = K.sp[2]-from[2]; const L = hyp(a, b, c) || 1, m = P.sweep(from, [a/L, b/L, c/L], L, C.radius)/L; a = from[0]+a*m; b = from[1]+b*m; c = from[2]+c*m; ex = lerp(ex, a, e); ey = lerp(ey, b, e); ez = lerp(ez, c, e); const gx = K.sl[0]-ex, gy = K.sl[1]-ey, gz = K.sl[2]-ez, g = hyp(gx, gy, gz) || 1; dx = lerp(dx, gx/g, e); dy = lerp(dy, gy/g, e); dz = lerp(dz, gz/g, e); fov = lerp(fov, K.sf, e); roll *= 1-e; }
    const m = hyp(dx, dy, dz) || 1; cam.p = q; q[0] = ex; q[1] = ey; q[2] = ez; cam.dir[0] = dx/m; cam.dir[1] = dy/m; cam.dir[2] = dz/m; cam.fov = clamp(fov*(S.fov ?? 1), .5, 1.75); cam.roll = roll; K.cut = false; M.camYaw = K.yaw; M.camPitch = tip; M.aim = K.still; H.hidden = K.near < .5 && K.shotK < .5; };
  // behind the title: high over the ward, drifting slowly round its brightest streets
  function title(dt) { K.title += dt; const a = K.title*.035+.7, s = W.city.spawn.p, R = 62, y = 44+Math.sin(K.title*.05)*5, x = s[0]+Math.sin(a)*R, z = s[2]+Math.cos(a)*R, q = W.cam.p; const f = P.ray(x, y+90, z, 0, -1, 0, 90); q[0] = x; q[1] = damp(q[1], Math.max(y, f ? f.p[1]+7 : 0), K.title < .1 ? 999 : .6, dt); q[2] = z; const tx = s[0]-x, ty = s[1]+13-q[1], tz = s[2]-z, l = hyp(tx, ty, tz); W.cam.dir[0] = tx/l; W.cam.dir[1] = ty/l; W.cam.dir[2] = tz/l; W.cam.fov = .82; W.cam.roll = 0; K.cut = true; }
  K.behind = () => { K.yaw = H.yaw; K.pitch = C.rest; K.cut = true; M.camYaw = K.yaw; K.trauma = 0; };
  return K;
}
