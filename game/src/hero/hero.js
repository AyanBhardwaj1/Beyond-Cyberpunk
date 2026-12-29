// Reid Calloway in play. Puts together: move.js (states), flight.js (wing), rig.js (light as fuel), camera.js, pose.js (animation).
// Fields and methods other systems may use are listed in ENGINE.md. Extra, all safe to read:
//   H.above metres to the ground, H.diving, H.wing 0..1 fins open, H.bank, H.pitch, H.charge 0..1 launch gathering, H.launching seconds,
//   H.flare 0..1 seams just flashed, H.tether {p: hold, d: length} or null, H.chain skims in a row, H.draining, H.safe seconds untouchable,
//   H.landSpeed, H.stall, H.hands [left, right] world points, H.fins (see pose.js), H.shot() borrow the camera, H.respawn()
import { createRig } from './rig.js';
import { createMove } from './move.js';
import { createCamera } from './camera.js';
import { createPose } from './pose.js';
import { T } from './tune.js';
import { createBare } from './bare.js';
import { clamp, damp } from '../engine/math.js';
export function createHero(W) {
  const s = W.city.spawn, H = { id: 'hero', team: 'hero', figure: 'halflight', p: [...s.p], v: [0, 0, 0], yaw: s.yaw, r: T.body.r, h: T.body.h, hp: 100, maxHp: 100, lumen: 60, state: 'ground', grounded: true, stealth: 0, seams: 1, crouch: false, speed: 0, gliding: false, diving: false, above: 0, wing: 0, bank: 0, pitch: 0, charge: 0, launching: 0, flare: 0, safe: 0, brace: 0, stun: 0, flash: 0, landSpeed: 0, dead: false, stall: false, vent: 0, wallUp: false, wallSide: 1, poseFrom: null, skin: null, skin0: null, swift: null, skinAt: -1, skinFrame: -9, tether: null, edge: null, vault: '', act: null };
  if (W.figures.Body && W.figures.defs.halflight) H.body = new W.figures.Body(W.figures.defs.halflight); W.actors.push(H);
  createBare(W, H);      // his bare head for scenes: H.bare(true). Nothing is loaded and nothing runs until somebody calls it
  const R = createRig(W, H), M = createMove(W, H, R), K = createCamera(W, H, M), A = createPose(W, H, M); H.camera = null; let veil = 0, dead = 0, base = null, last = null;
  H.carries = true;      // move.js moves him along with trams and lifters (ride.js); nobody else needs to
  H.move = M; H.cam = K; H.tune = T; M.pose = A;
  H.impulse = v => { H.v[0] += v[0]; H.v[1] += v[1]; H.v[2] += v[2]; if (v[1] > 1) H.grounded = false; if (H.state === 'glide') { const F = M.F; F.speed = Math.hypot(...H.v); F.heading = Math.atan2(H.v[0], H.v[2]); F.path = Math.asin(clamp(H.v[1]/(F.speed || 1), -1, 1)); } };
  H.update = dt => { M.update(dt); const busy = H.state === 'attack' || H.state === 'down' || H.state === 'dash'; R.drain(dt, W.input.down('drain') && !busy && !H.act); const air = !H.grounded && H.state !== 'ledge' && H.state !== 'perch'; R.skim(dt, air); if (H.state !== 'glide') R.push(dt); R.trickle(dt); R.watch(dt);
    if (M.lost > 0) { const t = M.lost; M.lost -= dt; veil = clamp(1-Math.abs(t/T.recover.time-.45)*2.6); if (t > T.recover.time*.45 && M.lost <= T.recover.time*.45) { M.toSafe(); if (!M.again) H.lumen = Math.max(0, H.lumen-T.recover.cost); M.again = false; K.behind(); W.emit('respawn', { p: H.p, fall: true, wet: M.wet }); } } else if (!dead) veil = 0;
    const low = H.hp/H.maxHp; H.seams = (.55+.45*clamp(H.lumen/60))*(low < .3 ? .7+.3*Math.sin(W.time*9) : 1)+H.flare*2.6+H.charge*2.2+(H.draining ? 1.1+.4*Math.sin(W.time*21) : 0); A.update(dt); M.J.flames(dt); };
  // combat emits `died`; the interface closes the light, then calls respawn(). If nobody has after a while, we do it ourselves.
  W.on('died', () => { dead = .001; }); W.on('respawn', e => { if (!e?.fall) { dead = 0; if (H.hp <= 0) H.hp = H.maxHp; } });
  H.respawn = () => { dead = 0; veil = 0; W.slow = 1; W.freeze = 0; H.act = null; H.dead = false; H.stun = 0; H.hp = H.maxHp; H.lumen = Math.max(H.lumen, 45); M.lost = 0; M.toSafe(); K.behind(); W.emit('respawn', { p: H.p }); };
  H.camera = real => { if (dead && (dead += real) > 9) { H.respawn(); W.state = 'play'; }
    K.update(real); const c = W.cam; if (veil > 0) { if (last === null || c.exposure !== last) base = c.exposure ?? 1.5; c.exposure = last = base*(1-veil); } else if (last !== null) { if (c.exposure === last) c.exposure = base; last = null; } };
  return H;
}
