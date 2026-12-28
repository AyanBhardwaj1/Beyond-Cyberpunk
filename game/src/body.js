/* body.js: skeleton evaluation and base clips for everyone in assets/cast.

SPACES
  Body space: x = the figure's left, y = up, z = forward, metres, feet on y = 0, origin between the feet. L is +x, R is -x.
  Rest pose is a relaxed A-pose. Every bone's rest rotation is identity, so a rotation is always "away from rest", in the parent bone's axes.

QUICK START
  const body = new Body(W.figures.defs.choir_blade);
  phase += speed*dt/strideOf('run', speed, body);                         // advance gait phase by distance, never by time
  const a = body.pose(walk, t, { phase, speed }), b = body.pose(run, t, { phase, speed });
  body.blend(a, b, w);                                                    // the result is now the current pose
  body.write(modelMatrix, skin);                                          // skin: Float32Array(16*body.count)
  const [x, y, z] = body.socket('handL', [0, -.09, 0]);                   // world space, uses the last matrix given to write()

CLASS Body
  new Body(def)            def is one entry of cast.json (bones, parents, joints; optional helpers, props, fins, sockets).
  body.count               number of bones, so skin arrays are 16*count floats. body.bones is the name list, body.index maps name to number.
  body.pose(fn, t, ctx)    Clears to rest, calls fn(R, t, ctx), solves IK. Becomes the current pose and is returned.
  body.blend(a, b, w)      Mixes two poses: w = 0 gives a, w = 1 gives b. Becomes the current pose and is returned, so blends can be nested.
                           Rotations use slerp. When both poses place the same hand or foot with IK the target is mixed and solved again, so planted feet stay planted.
  body.mask(a, b, w, list) As blend, but only for the named bones. body.UPPER and body.LOWER are ready-made lists. Example: running legs under a punch.
  body.keep(pose?)         A private copy. Poses from pose/blend/mask live in a ring of 16 and are overwritten later: keep() anything you hold across frames.
  body.use(pose)           Makes an earlier pose current.
  body.write(matrix, out)  matrix: 16 floats, model to world, column-major. out: skin matrices, column-major, ready for the vertex shader. Returns out.
  body.socket(name, offset?, out?) World position of a point fixed to a bone. offset is in body axes at rest, from the bone's joint. name may also be a key of def.sockets.
  body.bone(name)          { p:[x,y,z], q:[x,y,z,w] } of a bone in body space.

R, passed to pose functions.
  R.rot(bone, x, y, z)     Radians. Applied z first, then x, then y, about the parent's axes. Last call wins. For foreL/R and handL/R the axes follow the limb instead:
                           x = the elbow hinge, y = along the arm (twist), z = the third.
      +x tips forward for hips, spine, chest, neck, head.  Knees: +x bends.  Elbows: -x bends.  Whole leg or arm: -x swings it forward.
      +y turns to the figure's left.  +z leans to its right (raises the left arm, drops the right one).
      Mirrored poses: same x, opposite y and z.
  R.quat(bone, [x,y,z,w])  The same local rotation as a quaternion, always in the parent's plain axes (no limb frames), relative to rest. Last call wins.
  R.hips(x, y, z)          Moves the pelvis, metres from rest. Call R.rot('hips', ..) to turn it.
  R.hand(side, [x,y,z], [pole])    side 'L' or 'R'. Puts the WRIST joint at a body-space point. The palm centre is about 9 cm further on. pole: direction the elbow points; sensible if omitted.
  R.foot(side, [x,y,z], pitch, yaw, [pole])   The point is where the foot would stand if flat: y = 0 is planted. Pitch > 0 lifts the heel and rolls over the ball, < 0 lifts the toes and rolls on the heel,
                           so contact points never slide. Yaw > 0 turns the foot to the figure's left. pole: direction the knee points. The foot keeps this angle whatever the hips do.
  R.grip(side, [x,y,z], w) Turns the wrist so that whatever that hand holds (baton, lantern pole) points along this body-space direction: its working end goes that way. w 0..1, 1 by default.
                           Works with R.hand and with rot/arm. Use it to aim a strike or keep a pole upright.
  R.ik(limb, w)            Weight 0..1 of the IK already set for 'handL', 'handR', 'footL' or 'footR'. 1 by default. Below 1 it mixes with that limb's rot/quat/arm/leg values.
  R.fins(open, spread)     open 0 = folded, 1 = fully out. spread 1 = full fan, 0 = the ribs of a side close together. Default 1. Ignored on figures without fins.
  R.prop(name, on)         Shows or hides a prop bone (0..1). Props start visible.
  R.arm(side, swing, out, twist, bend)    Forward kinematics measured from an arm hanging straight down: swing > 0 forward, out > 0 away from the body, bend >= 0. Same signs on both sides.
  R.leg(side, swing, out, twist, bend)    As R.arm, for a leg.
  R.fist(side, k)                           how closed the hand is: 1 a fist, 0 loose, -1 flat. Only seen on bodies with finger bones
  R.turn(bone), R.step(side, [x,y,z], [pole]), R.limb(side, arm)     The same as R.rot, R.foot, and R.arm / R.leg (arm true or false), but their numbers wait in R.n: n[0..2] = x, y, z | n[0], n[1] = pitch, yaw |
                           n[0..3] = swing, out, twist, bend. For clips that many bodies run every frame: decimal numbers given to a function make garbage, numbers in R.n do not.
                           A rig laid over this one that changes rot, foot, arm or leg gets these calls through its own versions, so nothing is skipped.
  R.dim                    { scale, leg, arm, height, hipX, hipY, shoulderY, footX }: use it so one clip fits every size. scale is 1 for a leg with its hip joint at .88 m.
  R.body                   The Body.

CLIPS, all (R, t, ctx)
  idle, crouchIdle         t only.
  walk, run, crouchWalk    ctx.phase 0..1 (one full cycle, left heel lands at 0), ctx.speed in m/s. Optional: ctx.move [x, z] travel direction in body space (default straight ahead),
                           ctx.lean and ctx.turn (-1..1, positive to the figure's left).
  Any of them              ctx.guard 0..1 brings the hands up ready.
  Figures that carry something tall (def.carry = 'R', the lantern) hold it upright in all of these; pass ctx.carry = false to leave that arm to you.
  carry(R, bob, tilt)      The same hold, for use at the end of your own clips. Does nothing for figures without def.carry. tilt > 0 leans the top forward.
  strideOf(name, speed, body)   Metres covered per cycle. Feet only stay planted if phase advances by distance/strideOf(..) with the same speed the clip gets.

OPTIONAL DATA in a cast.json entry
  helpers { kneeL: { of: 'shinL', mix: .5 } }   bones that follow a joint part of the way, for clean deep bends. Driven automatically, after every clip, for all who have them.
          mix: share of the joint's whole rotation. With axis [x,y,z] (unit, the limb's length at rest) the turn about the limb is taken by itself: twist is the share of that turn, mix the share of the bend that is left.
          The joint's rotation is bend * turn (the turn about the limb first), the helper's is bend^mix * turn^twist. twist may be negative: a bone that holds back what its parent turns.
          push [x,y,z]: metres the helper moves when the joint is bent by 90 degrees, in its parent's axes, growing with the angle and held from 130 degrees on.
          A helper on the joint of `of` goes with that joint; any other one turns about its own joint, under its own parent.
          curl { axis, fist, flat } instead of `of`: a finger. R.fist(side, k) closes it by fist (radians) at 1 and opens it by flat at -1; 0, the rest pose, is a loose hand. A held rod closes the hand by itself.
  fins [{ bone, side: 1|-1, dir: [x,y,z] unit rest direction, fan: angle to swing out (radians), mid: angle of the middle rib, sweep, grow: length factor when open, rest: length factor when folded (1), late: 0..1 }]
       Left out, bones named finL1..3 and finR1..3 get sensible values.
  sockets { name: [bone, [x,y,z]] }
  grip { L: [x,y,z], R: [x,y,z] }   rest direction of a held rod in each hand
  carry 'R'                         that hand holds something upright in the idle, walk, run and crouch clips (ctx.carry = false lets go)
  hold [x, y, z]                    where it holds it, as parts of the shoulder height (x, y) and metres in front (z)
  build { bone: [w, h, d] | [length, thickness] }   another body from the same mesh: torso, head, hands and feet scale along the axes, arm, fore, leg and shin along the limb.
                                    Names without L/R mean both sides. Joints, stride, IK and sockets follow; the stretch is in the matrices write() gives, so all builds share one mesh.
                                    Ready ones are in assets/cast/builds.json: new Body({ ...def, build: builds.child })
*/
import { clamp, lerp, smooth } from './engine/math.js';

const RING = 16, LIMBS = ['handL', 'handR', 'footL', 'footR'], IKN = 12;      // per limb: weight, x, y, z, pole xyz, has pole, pitch, yaw
const TAU = Math.PI*2, sin = Math.sin, cos = Math.cos, root = Math.sqrt, hyp = Math.hypot;      // hypot is never compiled in and makes garbage: only for building a Body

// ---- small allocation-free helpers on flat arrays. Decimal numbers go in through these three and not as arguments: an argument becomes an object whenever the call is not inlined
const N = new Float64Array(5), T3 = new Float64Array(3), F1 = new Float64Array(1), HELD = 130*Math.PI/180;      // N: what rot, foot and arm are asked for. T3: the vector qrot turns. F1: the share for slerp and part
function qmul(o, i, a, j, b, k) {
  const ax = a[j], ay = a[j+1], az = a[j+2], aw = a[j+3], bx = b[k], by = b[k+1], bz = b[k+2], bw = b[k+3];
  o[i] = aw*bx+ax*bw+ay*bz-az*by; o[i+1] = aw*by-ax*bz+ay*bw+az*bx; o[i+2] = aw*bz+ax*by-ay*bx+az*bw; o[i+3] = aw*bw-ax*bx-ay*by-az*bz;
}
function qrot(q, j) {      // turns T3
  const x = T3[0], y = T3[1], z = T3[2], qx = q[j], qy = q[j+1], qz = q[j+2], qw = q[j+3], tx = 2*(qy*z-qz*y), ty = 2*(qz*x-qx*z), tz = 2*(qx*y-qy*x);
  T3[0] = x+qw*tx+qy*tz-qz*ty; T3[1] = y+qw*ty+qz*tx-qx*tz; T3[2] = z+qw*tz+qx*ty-qy*tx;
}
function slerp(o, i, a, j, b, k) {
  const t = F1[0]; let bx = b[k], by = b[k+1], bz = b[k+2], bw = b[k+3], d = a[j]*bx+a[j+1]*by+a[j+2]*bz+a[j+3]*bw;
  if (d < 0) { d = -d; bx = -bx; by = -by; bz = -bz; bw = -bw; }
  let p = 1-t, r = t; if (d < .9995) { const w = Math.acos(d), s = 1/sin(w); p = sin(p*w)*s; r = sin(r*w)*s; }
  const x = a[j]*p+bx*r, y = a[j+1]*p+by*r, z = a[j+2]*p+bz*r, w = a[j+3]*p+bw*r, l = 1/root(x*x+y*y+z*z+w*w); o[i] = x*l; o[i+1] = y*l; o[i+2] = z*l; o[i+3] = w*l;
}
function part(o, i, q, j) {      // a fraction of a rotation
  const t = F1[0]; let x = q[j], y = q[j+1], z = q[j+2], w = q[j+3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const h = Math.acos(Math.min(1, w)), s = h > 1e-4 ? sin(h*t)/sin(h) : t; o[i] = x*s; o[i+1] = y*s; o[i+2] = z*s; o[i+3] = cos(h*t);
}
function euler(o, i) {      // y * x * z, from N
  const x = N[0], y = N[1], z = N[2];
  const cx = cos(x/2), sx = sin(x/2), cy = cos(y/2), sy = sin(y/2), cz = cos(z/2), sz = sin(z/2);
  const ax = cy*sx, ay = sy*cx, az = -sy*sx, aw = cy*cx; o[i] = ax*cz+ay*sz; o[i+1] = ay*cz-ax*sz; o[i+2] = aw*sz+az*cz; o[i+3] = aw*cz-az*sz;
}
function basis(o, i, u, h, U, H) {      // rotation taking the orthonormal pair (u, h) to (U, H)
  const w0 = u[1]*h[2]-u[2]*h[1], w1 = u[2]*h[0]-u[0]*h[2], w2 = u[0]*h[1]-u[1]*h[0], W0 = U[1]*H[2]-U[2]*H[1], W1 = U[2]*H[0]-U[0]*H[2], W2 = U[0]*H[1]-U[1]*H[0];
  const a = U[0]*u[0]+H[0]*h[0]+W0*w0, b = U[0]*u[1]+H[0]*h[1]+W0*w1, c = U[0]*u[2]+H[0]*h[2]+W0*w2, d = U[1]*u[0]+H[1]*h[0]+W1*w0, e = U[1]*u[1]+H[1]*h[1]+W1*w1, f = U[1]*u[2]+H[1]*h[2]+W1*w2,
    g = U[2]*u[0]+H[2]*h[0]+W2*w0, k = U[2]*u[1]+H[2]*h[1]+W2*w1, m = U[2]*u[2]+H[2]*h[2]+W2*w2, tr = a+e+m; let x, y, z, w;
  if (tr > 0) { const s = Math.sqrt(tr+1)*2; w = s/4; x = (k-f)/s; y = (c-g)/s; z = (d-b)/s; } else if (a > e && a > m) { const s = Math.sqrt(1+a-e-m)*2; w = (k-f)/s; x = s/4; y = (b+d)/s; z = (c+g)/s; }
  else if (e > m) { const s = Math.sqrt(1+e-a-m)*2; w = (c-g)/s; x = (b+d)/s; y = s/4; z = (f+k)/s; } else { const s = Math.sqrt(1+m-a-e)*2; w = (d-b)/s; x = (c+g)/s; y = (f+k)/s; z = s/4; }
  o[i] = x; o[i+1] = y; o[i+2] = z; o[i+3] = w;
}
const T4 = new Float64Array(4), U4 = new Float64Array(4), V4 = new Float64Array(4), OA = new Float64Array(4), OC = new Float64Array(4), VU = new Float64Array(3), VF = new Float64Array(3), VH = new Float64Array(3);
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], unit = a => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }, cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

class Pose {
  constructor(n) { this.q = new Float32Array(n*4); this.k = new Float32Array(n); this.hips = new Float32Array(3); this.ik = new Float32Array(IKN*4); this.open = new Float32Array(3); this.grip = new Float32Array(8); this.fist = new Float32Array(2); }      // open: fins open, spread, posed by hand. fist: left and right hand, -1 flat, 0 loose, 1 closed
  copy(p) { this.q.set(p.q); this.k.set(p.k); this.hips.set(p.hips); this.ik.set(p.ik); this.open.set(p.open); this.grip.set(p.grip); this.fist.set(p.fist); return this; }
}

/** def.build turned into one symmetric 3x3 per bone, and the joints it moves. */
function shapeOf(def, I) {
  const n = def.bones.length, J = def.joints, m = new Float32Array(n*9), N = [], next = { arm: 'fore', fore: 'hand', leg: 'shin', shin: 'foot' };
  for (let i = 0; i < n; i++) {
    const b = def.bones[i], s = def.build[b] ?? def.build[b.replace(/[LR]$/, '')] ?? [1, 1, 1], limb = s.length === 2, u = limb ? unit(sub(J[I[next[b.slice(0, -1)]+b.at(-1)]], J[i])) : null; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[i*9+r*3+c] = limb ? (r === c ? s[1] : 0)+(s[0]-s[1])*u[r]*u[c] : r === c ? s[r] : 0;
    const p = def.parents[i]; if (p < 0) { N.push([...J[i]]); continue; } const d = sub(J[i], J[p]), q = p*9; N.push([0, 1, 2].map(r => N[p][r]+m[q+r*3]*d[0]+m[q+r*3+1]*d[1]+m[q+r*3+2]*d[2]));
  }
  const lift = J[I.footL][1]*m[I.footL*9+4]-N[I.footL][1]; for (let i = 0; i < n; i++) { let q = i; while (q >= 0 && q !== I.hips) q = def.parents[q]; if (q >= 0) N[i][1] += lift; }      // stand on the floor again
  return { m, joints: N };
}

export class Body {
  constructor(def) {
    this.def = def; this.bones = def.bones; const n = this.count = def.bones.length, I = this.index = {}, at = b => joints[I[b]]; def.bones.forEach((b, i) => I[b] = i); this.parent = Int16Array.from(def.parents);
    const B = def.build && shapeOf(def, I), joints = B ? B.joints : def.joints; this.shape = B && B.m; this.bind = Float32Array.from(def.joints.flat()); this.J = Float32Array.from(joints.flat()); this.off = new Float32Array(n*3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) this.off[i*3+c] = this.J[i*3+c]-(this.parent[i] < 0 ? 0 : this.J[this.parent[i]*3+c]);
    this.wq = new Float32Array(n*4); this.wp = new Float32Array(n*3); this.shift = new Float32Array(6); this.world = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); this.stale = true;
    this.ring = Array.from({ length: RING }, () => new Pose(n)); this.slot = 0; this.hipsI = I.hips;
    // limb geometry, taken from the rest pose
    this.limb = LIMBS.map((end, li) => {
      const s = end.at(-1), arm = li < 2, A = (arm ? 'arm' : 'leg')+s, C = (arm ? 'fore' : 'shin')+s, a = sub(at(C), at(A)), b = sub(at(end), at(C)), u = unit(a), f = unit(b); let h = cross(u, f);
      if (hyp(...h) < .02) h = arm ? [-1, 0, 0] : [1, 0, 0]; if (!arm) h = [1, 0, 0]; h = unit(h);
      const flat = d => { const m = dot(h, d); return unit([h[0]-d[0]*m, h[1]-d[1]*m, h[2]-d[2]*m]); }; return { end: I[end], A: I[A], C: I[C], la: hyp(...a), lb: hyp(...b), u, f, hu: flat(u), hf: flat(f), arm, s: s === 'L' ? 1 : -1, li };
    });
    this.frame = {};      // rot() axes for forearm and hand: x = hinge (negative bends), y = up the limb
    for (const L of this.limb) if (L.arm) { const q = new Float64Array(4); basis(q, 0, [1, 0, 0], [0, 1, 0], L.hf.map(v => -v), L.f.map(v => -v)); this.frame[L.C] = this.frame[L.end] = q; }
    this.hang = this.limb.slice(0, 2).map(L => Math.atan2(Math.abs(L.u[0]), -L.u[1]));      // how far the rest arm stands off the body
    this.ankle = at('footL')[1]; this.ball = at('toeL')[2]-at('footL')[2]; this.heel = this.ball*.62; this.toe = [I.toeL, I.toeR]; this.footI = [I.footL, I.footR];
    this.helpers = Object.entries(def.helpers || {}).filter(([k, h]) => k in I && (h.curl || h.of in I)).sort((a, b) => I[a[0]]-I[b[0]]).map(([k, h]) => { const i = I[k], c = h.curl, of = c ? -1 : I[h.of], ax = c ? c.axis : h.axis, sc = B ? at('legL')[1]/def.joints[I.legL][1] : 1, u = unit(ax || [0, 1, 0]);
      return { i, of, side: k.at(-1) === 'R' ? 1 : 0, curl: !!c, axis: !!ax, on: !c && hyp(...sub(at(k), at(h.of))) < 1e-4, push: !!h.push, n: Float64Array.of(h.mix ?? 0, h.twist ?? 0, ...u, ...(h.push || [0, 0, 0]).map(v => v*sc), c?.fist ?? 0, c?.flat ?? 0, 0) }; });      // n: mix, twist, axis, push, fist, flat, how far it is pushed now
    this.isHelper = new Uint8Array(n); this.helpers.forEach(h => this.isHelper[h.i] = 1);
    const fins = def.fins || def.bones.filter(b => /^fin[LR][123]$/.test(b)).map(b => { const k = +b[4]-1, s = b[3] === 'L' ? 1 : -1; return { bone: b, side: s, dir: [0, -1, 0], fan: [2.0, 1.52, 1.0][k], mid: 1.52, sweep: -.05, grow: 1, late: k*.08 }; });
    this.fins = fins.filter(f => f.bone in I).map(f => ({ sweep: 0, grow: 1, rest: 1, late: 0, mid: f.fan, ...f, i: I[f.bone] })); this.stretch = []; for (const f of this.fins) this.stretch[f.i] = f.dir;
    this.isProp = new Uint8Array(n); for (const p of def.props || []) this.isProp[I[p]] = 1;
    const leg = this.limb[2].la+this.limb[2].lb, arm = this.limb[0].la+this.limb[0].lb; this.dim = { scale: at('legL')[1]/.88, leg, arm, height: B ? at('head')[1]+((def.height ?? def.joints[I.head][1]+.23)-def.joints[I.head][1])*B.m[I.head*9+4] : def.height ?? at('head')[1]+.23, hipX: at('legL')[0], hipY: at('legL')[1], shoulderY: at('armL')[1], footX: at('footL')[0] };
    const low = /^(root|hips|leg|shin|foot|toe)/; this.LOWER = def.bones.filter((b, i) => low.test(b) && !this.isHelper[i]); this.UPPER = def.bones.filter((b, i) => !low.test(b) && !this.isHelper[i]); this.masks = new Map();
    this.held = ['L', 'R'].map(s => unit(def.grip?.[s] || [0, 0, 1])); this.rig = this.makeRig(); this.pose(() => {}, 0, {});
  }
  next(a, b) { do this.slot = (this.slot+1)%RING; while (this.ring[this.slot] === a || this.ring[this.slot] === b); return this.ring[this.slot]; }
  makeRig() {
    const B = this, I = this.index, id = b => { const i = I[b]; if (i === undefined) throw new Error('body.js: no bone called '+b); return i; };
    const target = (o, p, pole) => { const k = B.cur.ik; k[o] = 1; k[o+1] = p[0]; k[o+2] = p[1]; k[o+3] = p[2]; k[o+7] = pole ? 1 : 0; if (pole) { k[o+4] = pole[0]; k[o+5] = pole[1]; k[o+6] = pole[2]; } };
    const rig = {
      body: B, dim: B.dim, n: N,
      rot(bone, x = 0, y = 0, z = 0) { N[0] = x; N[1] = y; N[2] = z; rig.turn(bone); },
      turn(bone) {
        if (this.rot !== rig.rot) { this.rot(bone, N[0], N[1], N[2]); return; } const i = id(bone), q = B.cur.q, F = B.frame[i]; euler(T4, 0); if (B.stretch[i]) B.cur.open[2] = 1;
        if (F) { qmul(U4, 0, F, 0, T4, 0); V4[0] = -F[0]; V4[1] = -F[1]; V4[2] = -F[2]; V4[3] = F[3]; qmul(q, i*4, U4, 0, V4, 0); } else { const o = i*4; q[o] = T4[0]; q[o+1] = T4[1]; q[o+2] = T4[2]; q[o+3] = T4[3]; }
      },
      quat(bone, v) { const i = id(bone), l = 1/(root(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]+v[3]*v[3]) || 1), q = B.cur.q, o = i*4; if (B.stretch[i]) B.cur.open[2] = 1; q[o] = v[0]*l; q[o+1] = v[1]*l; q[o+2] = v[2]*l; q[o+3] = v[3]*l; },
      hips(x = 0, y = 0, z = 0) { const h = B.cur.hips; h[0] = x; h[1] = y; h[2] = z; },
      hand(side, p, pole) { target(side === 'L' ? 0 : IKN, p, pole); },
      fist(side, k) { B.cur.fist[side === 'L' ? 0 : 1] = k; },      // 1 closed, 0 loose, -1 flat
      foot(side, p, pitch = 0, yaw = 0, pole) { N[0] = pitch; N[1] = yaw; rig.step(side, p, pole); },
      step(side, p, pole) { if (this.foot !== rig.foot) { this.foot(side, p, N[0], N[1], pole); return; } const o = side === 'L' ? 2*IKN : 3*IKN; target(o, p, pole); B.cur.ik[o+8] = N[0]; B.cur.ik[o+9] = N[1]; },
      grip(side, d, w = 1) { const g = B.cur.grip, o = side === 'L' ? 0 : 4, l = 1/(root(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]) || 1); g[o] = clamp(w); g[o+1] = d[0]*l; g[o+2] = d[1]*l; g[o+3] = d[2]*l; },
      ik(limb, w) { B.cur.ik[LIMBS.indexOf(limb)*IKN] = clamp(w); },
      fins(open = 0, spread = 1) { B.cur.open[0] = open; B.cur.open[1] = spread; },
      prop(name, on = 1) { const i = I[name]; if (i !== undefined) B.cur.k[i] = +on; },
      arm(side, swing = 0, out = 0, twist = 0, bend = 0) { N[0] = swing; N[1] = out; N[2] = twist; N[3] = bend; rig.limb(side, true); },
      leg(side, swing = 0, out = 0, twist = 0, bend = 0) { N[0] = swing; N[1] = out; N[2] = twist; N[3] = bend; rig.limb(side, false); },
      limb(side, arm) { if (arm ? this.arm !== rig.arm : this.leg !== rig.leg) { this[arm ? 'arm' : 'leg'](side, N[0], N[1], N[2], N[3]); return; } const l = side === 'L' ? 0 : 1; B.limbFk(B.limb[arm ? l : 2+l], 1-2*l, arm ? l : -1); },
    };
    return rig;
  }
  limbFk(L, m, h0) {      // from N: twist about the limb itself first, then body axes; the bend is about the joint's own hinge. m: 1 left, -1 right. h0: which arm's hang to take off, -1 none
    const q = this.cur.q, bend = N[3], h = -(m*N[2])/2, s = sin(h); N[0] = -N[0]; N[2] = m*(h0 < 0 ? N[1] : N[1]-this.hang[h0]); N[1] = 0; T4[0] = L.u[0]*s; T4[1] = L.u[1]*s; T4[2] = L.u[2]*s; T4[3] = cos(h); euler(U4, 0); qmul(q, L.A*4, U4, 0, T4, 0);
    const b = sin(bend/2), i = L.C*4; q[i] = L.hf[0]*b; q[i+1] = L.hf[1]*b; q[i+2] = L.hf[2]*b; q[i+3] = cos(bend/2);
  }

  pose(fn, t = 0, ctx = {}) {
    const p = this.cur = this.next(), q = p.q; q.fill(0); for (let i = 3; i < q.length; i += 4) q[i] = 1; p.k.fill(1); p.hips.fill(0); p.ik.fill(0); p.grip.fill(0); p.fist[0] = p.fist[1] = 0; p.open[0] = p.open[2] = 0; p.open[1] = 1;
    fn(this.rig, t, ctx); this.solve(p); return p;
  }
  blend(a, b, w) { return this.combine(a, b, w, null); }
  mask(a, b, w, list) { let m = this.masks.get(list); if (!m) { m = new Uint8Array(this.count); for (const n of list) m[this.index[n]] = 1; this.masks.set(list, m); } return this.combine(a, b, w, m); }
  combine(a, b, w, m) {
    w = clamp(w); const p = this.next(a, b), n = this.count;
    for (let i = 0; i < n; i++) { const v = !m || m[i] ? w : 0; p.k[i] = lerp(a.k[i], b.k[i], v); if (this.isHelper[i]) { const j = i*4; for (let c = 0; c < 4; c++) p.q[j+c] = a.q[j+c]; continue; } F1[0] = v; slerp(p.q, i*4, a.q, i*4, b.q, i*4); }
    const h = !m || m[this.hipsI] ? w : 0; for (let c = 0; c < 3; c++) p.hips[c] = lerp(a.hips[c], b.hips[c], h);
    for (let l = 0; l < 4; l++) {
      const o = l*IKN, v = !m || m[this.limb[l].A] ? w : 0, wa = a.ik[o]*(1-v), wb = b.ik[o]*v, s = wa+wb; p.ik[o] = s; if (s < 1e-4) { p.ik[o] = 0; continue; } const f = wb/s;
      for (let c = 1; c < IKN; c++) p.ik[o+c] = lerp(a.ik[o+c], b.ik[o+c], f); const pa = a.ik[o+7], pb = b.ik[o+7]; if (pa !== pb) { const src = pa ? a : b; p.ik[o+7] = (pa ? 1-f : f) > .5 ? 1 : 0; for (let c = 4; c < 7; c++) p.ik[o+c] = src.ik[o+c]; }
    }
    for (let l = 0; l < 2; l++) { const o = l*4, v = !m || m[this.limb[l].end] ? w : 0; p.fist[l] = a.fist[l]*(1-v)+b.fist[l]*v; const wa = a.grip[o]*(1-v), wb = b.grip[o]*v, s = wa+wb; p.grip[o] = s; if (s > 1e-4) { let r = 0; for (let c = 1; c < 4; c++) { const x = (a.grip[o+c]*wa+b.grip[o+c]*wb)/s; p.grip[o+c] = x; r += x*x; } r = 1/(Math.sqrt(r) || 1); for (let c = 1; c < 4; c++) p.grip[o+c] *= r; } }
    const v = !m || (this.fins[0] && m[this.fins[0].i]) ? w : 0; p.open[0] = lerp(a.open[0], b.open[0], v); p.open[1] = lerp(a.open[1], b.open[1], v); p.open[2] = Math.max(v < 1 ? a.open[2] : 0, v > 0 ? b.open[2] : 0); this.cur = p; this.solve(p); return p;
  }
  keep(p = this.cur) { return new Pose(this.count).copy(p); }
  use(p) { this.cur = p; this.stale = true; return p; }

  // ---- forward kinematics for one bone; parents always come first in the list
  fk(p, i) {
    const q = p.q, wq = this.wq, wp = this.wp, o = this.off, a = this.parent[i], i4 = i*4, i3 = i*3; if (a < 0) { for (let c = 0; c < 4; c++) wq[i4+c] = q[i4+c]; for (let c = 0; c < 3; c++) wp[i3+c] = o[i3+c]; return; }
    let x = o[i3], y = o[i3+1], z = o[i3+2]; const s = this.shift; if (i === this.hipsI) { x += p.hips[0]; y += p.hips[1]; z += p.hips[2]; } else if (i === this.limb[0].A) { x += s[0]; y += s[1]; z += s[2]; } else if (i === this.limb[1].A) { x += s[3]; y += s[4]; z += s[5]; }
    T3[0] = x; T3[1] = y; T3[2] = z; qrot(wq, a*4); wp[i3] = wp[a*3]+T3[0]; wp[i3+1] = wp[a*3+1]+T3[1]; wp[i3+2] = wp[a*3+2]+T3[2]; qmul(wq, i4, wq, a*4, q, i4);
  }
  // The collar bone: a shoulder rides up and in as its arm lifts, and forward as it reaches. Zero at rest.
  collar(q, L) {
    const u = L.u; T3[0] = u[0]; T3[1] = u[1]; T3[2] = u[2]; qrot(q, L.A*4); const k = this.dim.arm/.518, t = Math.min(1, Math.max(0, (T3[1]- -.35)/(1- -.35))), y = t*t*(3-2*t), z = T3[2]-u[2], o = L.li*3, s = this.shift; s[o] = -L.s*.020*y*k; s[o+1] = .038*y*k; s[o+2] = (z > 0 ? .022 : .012)*z*k;
  }

  solve(p) {
    this.stale = true; for (let i = 0; i < 6; i++) this.fk(p, i); if (this.fins.length && !p.open[2]) this.poseFins(p);
    for (let l = 0; l < 4; l++) { const w = p.ik[l*IKN]; if (w > 0) { const L = this.limb[l]; if (L.arm) this.collar(p.q, L); this.reach(p, L, w); } }
    for (let l = 0; l < 2; l++) if (p.grip[l*4] > 1e-4) this.aim(p, this.limb[l], l*4);
  }
  aim(p, L, o) {      // turn the hand by the shortest arc that brings the held rod onto its target
    const g = p.grip, w = g[o], h = this.held[L.li], wq = this.wq, e = L.end; if (!(p.ik[L.li*IKN] > 0)) { this.collar(p.q, L); this.fk(p, L.A); this.fk(p, L.C); } this.fk(p, e); T3[0] = h[0]; T3[1] = h[1]; T3[2] = h[2]; qrot(wq, e*4);
    const ax = T3[0], ay = T3[1], az = T3[2], bx = g[o+1], by = g[o+2], bz = g[o+3]; let x = ay*bz-az*by, y = az*bx-ax*bz, z = ax*by-ay*bx, c = 1+ax*bx+ay*by+az*bz; if (c < 1e-4) { x = 1; y = z = 0; c = 0; } const n = 1/root(x*x+y*y+z*z+c*c); T4[0] = x*n; T4[1] = y*n; T4[2] = z*n; T4[3] = c*n;
    if (w < 1) { F1[0] = w; part(U4, 0, T4, 0); T4.set(U4); } qmul(U4, 0, T4, 0, wq, e*4); this.local(p.q, e, L.C, U4);
  }
  reach(p, L, w) {      // two-bone IK
    const k = p.ik, q = p.q, o = L.li*IKN, wq = this.wq, wp = this.wp, a3 = L.A*3, par = this.parent[L.A], p4 = par*4, pitch = k[o+8], yaw = k[o+9]; let tx = k[o+1], ty = k[o+2], tz = k[o+3];
    if (!L.arm) {      // ground point to ankle, rolling over the ball or the heel
      const c = cos(pitch), s = sin(pitch), h = this.ankle, r = pitch > 0 ? this.ball : -this.heel, z = r+h*s-r*c; tx += sin(yaw)*z; ty += h*c+r*s; tz += cos(yaw)*z;
    }
    if (w < 1) for (let c = 0; c < 4; c++) { OA[c] = q[L.A*4+c]; OC[c] = q[L.C*4+c]; }
    for (let it = L.arm ? 3 : 1; it--;) {
      this.fk(p, L.A); let dx = tx-wp[a3], dy = ty-wp[a3+1], dz = tz-wp[a3+2], d = root(dx*dx+dy*dy+dz*dz) || 1e-4; const la = L.la, lb = L.lb, max = la+lb, soft = max*.985; dx /= d; dy /= d; dz /= d;
      if (d > soft) d = soft+max*.0145*(1-Math.exp(-(d-soft)/(max*.0145))); d = Math.max(d, Math.abs(la-lb)+max*.10); let nx, ny, nz;
      if (k[o+7]) { nx = k[o+4]; ny = k[o+5]; nz = k[o+6]; }
      else if (L.arm) { V4[0] = -wq[p4]; V4[1] = -wq[p4+1]; V4[2] = -wq[p4+2]; V4[3] = wq[p4+3]; T3[0] = dx; T3[1] = dy; T3[2] = dz; qrot(V4, 0); const y = T3[1], u = Math.min(1, Math.max(0, (y-.3)/(1-.3))), v = Math.min(1, Math.max(0, (-y-.3)/(1-.3))); T3[0] = L.s*.42; T3[1] = -.72; T3[2] = .8*(u*u*(3-2*u))-.95*(v*v*(3-2*v)); qrot(wq, p4); nx = T3[0]; ny = T3[1]; nz = T3[2]; }
      else { const a = yaw*.6+L.s*.10; T3[0] = cos(a); T3[1] = 0; T3[2] = -sin(a); qrot(wq, p4); const hx = T3[0], hy = T3[1], hz = T3[2]; nx = dy*hz-dz*hy; ny = dz*hx-dx*hz; nz = dx*hy-dy*hx; }
      for (let tries = 0; tries < 3; tries++) { let m = nx*dx+ny*dy+nz*dz; nx -= dx*m; ny -= dy*m; nz -= dz*m; m = root(nx*nx+ny*ny+nz*nz); if (m > 1e-4) { nx /= m; ny /= m; nz /= m; break; } nx = 0; ny = tries ? 0 : L.arm ? -1 : 1; nz = tries ? 1 : 0; }
      const x = (la*la-lb*lb+d*d)/(2*d), y = Math.sqrt(Math.max(la*la-x*x, 0)); VU[0] = (dx*x+nx*y)/la; VU[1] = (dy*x+ny*y)/la; VU[2] = (dz*x+nz*y)/la; VF[0] = (dx*(d-x)-nx*y)/lb; VF[1] = (dy*(d-x)-ny*y)/lb; VF[2] = (dz*(d-x)-nz*y)/lb; VH[0] = ny*dz-nz*dy; VH[1] = nz*dx-nx*dz; VH[2] = nx*dy-ny*dx;
      basis(T4, 0, L.u, L.hu, VU, VH); this.local(q, L.A, par, T4); wq.set(T4, L.A*4); basis(U4, 0, L.f, L.hf, VF, VH); this.local(q, L.C, L.A, U4); if (L.arm) this.collar(q, L);
    }
    F1[0] = w; if (w < 1) { slerp(q, L.A*4, OA, 0, q, L.A*4); slerp(q, L.C*4, OC, 0, q, L.C*4); if (L.arm) this.collar(q, L); }
    this.fk(p, L.A); this.fk(p, L.C); if (L.arm) return;
    const f = this.footI[L.li-2], t = this.toe[L.li-2]*4, f4 = f*4; for (let c = 0; c < 4; c++) OA[c] = q[f4+c]; N[0] = pitch; N[1] = yaw; N[2] = 0; euler(T4, 0); this.local(q, f, L.C, T4); if (w < 1) slerp(q, f4, OA, 0, q, f4);      // the foot holds its own angle in body space
    const v = Math.min(1, Math.max(0, (k[o+2]-.03)/(.16-.03))), g = pitch > 0 ? -Math.min(pitch, 1.05)*(1-v*v*(3-2*v))/2 : 0; T4[0] = sin(g); T4[1] = T4[2] = 0; T4[3] = cos(g); slerp(q, t, q, t, T4, 0);      // toes flatten against the ground
  }
  local(q, i, par, world) { const w = this.wq, a = par*4; V4[0] = -w[a]; V4[1] = -w[a+1]; V4[2] = -w[a+2]; V4[3] = w[a+3]; qmul(q, i*4, V4, 0, world, 0); }
  poseFins(p) { const e = clamp(p.open[0]), sp = p.open[1]; for (const f of this.fins) { const v = smooth(f.late, 1, e); N[0] = .16*sin(v*Math.PI)+f.sweep*v; N[1] = 0; N[2] = f.side*(f.mid+(f.fan-f.mid)*sp)*v; euler(T4, 0); p.q.set(T4, f.i*4); p.k[f.i] = f.rest+(f.grow-f.rest)*v; } }

  // ---- output
  evaluate() {
    if (!this.stale) return; const p = this.cur, n = this.count, q = p.q, wp = this.wp; this.collar(q, this.limb[0]); this.collar(q, this.limb[1]);
    const H = this.helpers; for (let k = 0; k < H.length; k++) this.help(p, H[k]); for (let i = 0; i < n; i++) this.fk(p, i);
    for (let k = 0; k < H.length; k++) { const h = H[k], a = h.i*3; if (h.on) { const b = h.of*3; wp[a] = wp[b]; wp[a+1] = wp[b+1]; wp[a+2] = wp[b+2]; } if (h.push) { const m = h.n, v = m[10]; T3[0] = m[5]*v; T3[1] = m[6]*v; T3[2] = m[7]*v; qrot(this.wq, this.parent[h.i]*4); wp[a] += T3[0]; wp[a+1] += T3[1]; wp[a+2] += T3[2]; } } this.stale = false;
  }
  help(p, h) {      // one helper bone from the joint it follows, or one finger from how closed the hand is
    const q = p.q, n = h.n, i = h.i*4;
    if (h.curl) { const o = h.side*4, g = p.grip[o], k = Math.max(-1, Math.min(1, p.fist[h.side])), c = k+(1-k)*g, a = (c > 0 ? c*n[8] : -c*n[9])/2, s = sin(a); q[i] = n[2]*s; q[i+1] = n[3]*s; q[i+2] = n[4]*s; q[i+3] = cos(a); return; }
    const j = h.of*4; let bend = q[j+3];
    if (h.axis) {
      let x = q[j], y = q[j+1], z = q[j+2], w = q[j+3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const d = x*n[2]+y*n[3]+z*n[4], l = root(d*d+w*w), a = l > 1e-6 ? d/l : 0, c = l > 1e-6 ? w/l : 1; T4[0] = n[2]*a; T4[1] = n[3]*a; T4[2] = n[4]*a; T4[3] = c;
      V4[0] = -T4[0]; V4[1] = -T4[1]; V4[2] = -T4[2]; V4[3] = c; OA[0] = x; OA[1] = y; OA[2] = z; OA[3] = w; qmul(U4, 0, OA, 0, V4, 0); bend = U4[3]; F1[0] = n[1]; part(T4, 0, T4, 0); F1[0] = n[0]; part(U4, 0, U4, 0); qmul(q, i, U4, 0, T4, 0);
    } else { F1[0] = n[0]; part(q, i, q, j); }
    if (h.push) n[10] = Math.min(HELD, 2*Math.acos(Math.min(1, Math.abs(bend))))/(Math.PI/2);
  }
  write(M, out) {
    this.evaluate(); if (M) this.world.set(M); M = this.world; const p = this.cur, n = this.count, J = this.bind, S = this.shape, wq = this.wq, wp = this.wp;
    for (let i = 0; i < n; i++) {
      const a = i*4, x = wq[a], y = wq[a+1], z = wq[a+2], w = wq[a+3], b = i*3, jx = J[b], jy = J[b+1], jz = J[b+2], dir = this.stretch[i]; let k = p.k[i];
      let m0 = 1-2*(y*y+z*z), m1 = 2*(x*y+z*w), m2 = 2*(x*z-y*w), m4 = 2*(x*y-z*w), m5 = 1-2*(x*x+z*z), m6 = 2*(y*z+x*w), m8 = 2*(x*z+y*w), m9 = 2*(y*z-x*w), m10 = 1-2*(x*x+y*y);
      if (dir) { if (k !== 1) { const s = k-1, u = dir[0], v = dir[1], t = dir[2], e = (m0*u+m4*v+m8*t)*s, f = (m1*u+m5*v+m9*t)*s, g = (m2*u+m6*v+m10*t)*s; m0 += e*u; m1 += f*u; m2 += g*u; m4 += e*v; m5 += f*v; m6 += g*v; m8 += e*t; m9 += f*t; m10 += g*t; } }
      else if (this.isProp[i]) { for (let q = this.parent[i]; q >= 0 && this.isProp[q]; q = this.parent[q]) k *= p.k[q]; if (k !== 1) { m0 *= k; m1 *= k; m2 *= k; m4 *= k; m5 *= k; m6 *= k; m8 *= k; m9 *= k; m10 *= k; } }
      if (S) { const s = i*9, a0 = m0, a1 = m1, a2 = m2, b0 = m4, b1 = m5, b2 = m6, c0 = m8, c1 = m9, c2 = m10; m0 = a0*S[s]+b0*S[s+1]+c0*S[s+2]; m1 = a1*S[s]+b1*S[s+1]+c1*S[s+2]; m2 = a2*S[s]+b2*S[s+1]+c2*S[s+2]; m4 = a0*S[s+3]+b0*S[s+4]+c0*S[s+5]; m5 = a1*S[s+3]+b1*S[s+4]+c1*S[s+5]; m6 = a2*S[s+3]+b2*S[s+4]+c2*S[s+5]; m8 = a0*S[s+6]+b0*S[s+7]+c0*S[s+8]; m9 = a1*S[s+6]+b1*S[s+7]+c1*S[s+8]; m10 = a2*S[s+6]+b2*S[s+7]+c2*S[s+8]; }
      const tx = wp[b]-(m0*jx+m4*jy+m8*jz), ty = wp[b+1]-(m1*jx+m5*jy+m9*jz), tz = wp[b+2]-(m2*jx+m6*jy+m10*jz), o = i*16;
      for (let r = 0; r < 4; r++) { const A = M[r], B = M[4+r], C = M[8+r]; out[o+r] = A*m0+B*m1+C*m2; out[o+4+r] = A*m4+B*m5+C*m6; out[o+8+r] = A*m8+B*m9+C*m10; out[o+12+r] = A*tx+B*ty+C*tz+M[12+r]; }
    }
    return out;
  }
  socket(name, off, out = [0, 0, 0]) {
    this.evaluate(); const s = this.def.sockets?.[name]; let x = 0, y = 0, z = 0; if (s) { name = s[0]; x = s[1][0]; y = s[1][1]; z = s[1][2]; } if (off) { x += off[0]; y += off[1]; z += off[2]; } const i = this.index[name]; if (i === undefined) throw new Error('body.js: no bone or socket called '+name);
    if (this.shape) { const S = this.shape, s = i*9, a = x, b = y, c = z; x = S[s]*a+S[s+3]*b+S[s+6]*c; y = S[s+1]*a+S[s+4]*b+S[s+7]*c; z = S[s+2]*a+S[s+5]*b+S[s+8]*c; }
    const dir = this.stretch[i]; if (dir) { const m = (x*dir[0]+y*dir[1]+z*dir[2])*(this.cur.k[i]-1); x += dir[0]*m; y += dir[1]*m; z += dir[2]*m; }
    T3[0] = x; T3[1] = y; T3[2] = z; qrot(this.wq, i*4); x = T3[0]+this.wp[i*3]; y = T3[1]+this.wp[i*3+1]; z = T3[2]+this.wp[i*3+2]; const M = this.world; out[0] = M[0]*x+M[4]*y+M[8]*z+M[12]; out[1] = M[1]*x+M[5]*y+M[9]*z+M[13]; out[2] = M[2]*x+M[6]*y+M[10]*z+M[14]; return out;
  }
  bone(name) { this.evaluate(); const i = this.index[name]; return { p: Array.from(this.wp.subarray(i*3, i*3+3)), q: Array.from(this.wq.subarray(i*4, i*4+4)) }; }
}

// ---------------------------------------------------------------- gait
const GAIT = {      // stride: metres per cycle at scale 1. travel: how far a foot moves back under the body while planted. Both: at least, at most, and base + slope * (speed or stride). front: the share of travel ahead of the hips.
  walk: { stride: [.7, 1.55, .72, .36], travel: [-9.5, 9.5, .0, .62], front: .42 },
  run: { stride: [1.3, 4.2, 1.15, .27], travel: [.6, .86, .52, .10], front: .40 },
  crouchWalk: { stride: [.6, 1.25, .62, .24], travel: [-9.5, 9.5, .0, .66], front: .50 },
};
const line = (l, x) => Math.min(l[1], Math.max(l[0], l[2]+l[3]*x));
export function strideOf(name, speed = 1.4, body) { const k = body ? body.dim.scale : 1, g = GAIT[name] || GAIT.walk; return line(g.stride, Math.abs(speed)/k)*k; }
/** One foot at cycle position p. z is metres along the travel direction from under the hips. N: stride, p, lift, strike, push. The smooth steps are written out on purpose: this runs for both feet of everybody, every frame. */
function step(F, g) {
  const S = N[0], lift = N[2], strike = N[3], push = N[4], l = g.travel, T = Math.min(l[1], Math.max(l[0], l[2]+l[3]*S)), duty = T/S, a = T*g.front, b = a-T, p = N[1]-Math.floor(N[1]);
  if (p < duty) { const s = p/duty, u = Math.min(1, Math.max(0, s/.22)), v = Math.min(1, Math.max(0, (s-.52)/(1-.52))); F.z = a-S*p; F.y = 0; F.stance = 1; F.s = s; F.pitch = -strike*(1-u*u*(3-2*u))+push*Math.pow(v*v*(3-2*v), 1.4); }
  else { const s = (p-duty)/(1-duty), m = -S*(1-duty), s2 = s*s, s3 = s2*s, u = Math.min(1, Math.max(0, s/.62)), v = Math.min(1, Math.max(0, (s-.55)/(1-.55))); F.z = b*(2*s3-3*s2+1)+a*(3*s2-2*s3)+m*.55*(s3-2*s2+s)+m*.8*(s3-s2); F.y = lift*sin(Math.PI*Math.pow(s, .72))*(1-.35*s); F.stance = 0; F.s = s; F.pitch = push*(1-u*u*(3-2*u))-strike*(v*v*(3-2*v)); }
}
const foot = () => ({ z: .5, y: .5, stance: 0, s: .5, pitch: .5, w: .5 }), FL = foot(), FR = foot(), DIR = new Float64Array(2), AT = new Float64Array(3), POLE = new Float64Array(3), SIDES = ['L', 'R'], HANDS = ['handL', 'handR'];
const heading = c => { const m = c.move; DIR[0] = 0; DIR[1] = 1; if (m) { const l = root(m[0]*m[0]+m[1]*m[1]); if (l > 1e-3) { DIR[0] = m[0]/l; DIR[1] = m[1]/l; } } };      // into DIR
function plant(R, F, side) { const s = side === 'L' ? 1 : -1, f = DIR[1]; AT[0] = s*F.w+DIR[0]*F.z; AT[1] = F.y; AT[2] = f*F.z; N[0] = F.pitch*(Math.abs(f) < .35 ? .35 : f > 0 ? 1 : .5); N[1] = s*.10; R.step(side, AT); }      // F.w: how far from the middle
function ready(R, g, bob) { if (!(g > 0)) return; const k = R.dim.arm/.518, y = R.dim.shoulderY; for (let i = 0; i < 2; i++) { const m = i ? -1 : 1; AT[0] = m*.14*k; AT[1] = y-(m > 0 ? .06 : .10)*k+bob; AT[2] = (m > 0 ? .36 : .27)*k; POLE[0] = m*.6; POLE[1] = -1; POLE[2] = -.1; R.hand(SIDES[i], AT, POLE); R.ik(HANDS[i], g); } }

export function carry(R, bob = 0, tilt = 0) {
  const s = R.body.def.carry; if (!s) return; const k = R.dim.scale, m = s === 'L' ? 1 : -1; const h = R.body.def.hold, y = R.dim.shoulderY; if (h) { tilt *= .45; AT[0] = m*h[0]*y; AT[1] = h[1]*y+bob*.6; AT[2] = h[2]*k; } else { AT[0] = m*(y*.182); AT[1] = y*.64+bob; AT[2] = (.17+.10*tilt)*k; }
  POLE[0] = m*.7; POLE[1] = -1; POLE[2] = -.5; R.hand(s, AT, POLE); AT[0] = m*.02; AT[1] = 1; AT[2] = tilt; R.grip(s, AT);
}
const held = (R, c, bob, tilt) => { if (c.carry !== false) carry(R, bob, tilt); };
export function idle(R, t, c = {}) {      // numbers go through R.n here too, see below
  const k = R.dim.scale, b = sin(t*1.55), b2 = sin(t*1.55-.6), w = sin(t*.37)*.5+sin(t*.23+1)*.3, x = R.dim.footX, h = R.body.cur.hips, o = R.body.cur.open;
  h[0] = (.020+.014*w)*k; h[1] = (-.014-.004*b)*k; h[2] = -.004*k; N[0] = .02; N[1] = .05+.03*w; N[2] = -.035-.02*w; R.turn('hips'); N[0] = .03+.008*b; N[1] = -.03; N[2] = .030+.015*w; R.turn('spine'); N[0] = -.035-.022*b2; N[1] = -.05-.03*w; N[2] = .022; R.turn('chest'); N[0] = .04; N[1] = .02; N[2] = -.01; R.turn('neck'); N[0] = -.02+.012*b2; N[1] = .06+.10*sin(t*.31); N[2] = .015*w; R.turn('head');
  AT[0] = x*1.02; AT[1] = 0; AT[2] = -.015*k; N[0] = 0; N[1] = .14; R.step('L', AT); AT[0] = -x*1.16; AT[1] = 0; AT[2] = .055*k; N[0] = 0; N[1] = -.30; R.step('R', AT);
  N[0] = .05+.012*b; N[1] = .17+.012*b2; N[2] = .10; N[3] = .26; R.limb('L', true); N[0] = .02+.012*b2; N[1] = .20+.012*b2; N[2] = .14; N[3] = .34; R.limb('R', true); N[0] = N[1] = 0; N[2] = -.06; R.turn('handL'); N[0] = N[1] = 0; N[2] = .06; R.turn('handR'); o[0] = .02+.012*b; o[1] = 1; if (c.carry !== false && R.body.def.carry) carry(R, 0, 0); if (c.guard > 0) ready(R, c.guard, .006*b*k);
}
// walk and run are what a crowd does every frame, so their numbers go through R.n (see R.turn above) and the hips and fins are set directly
export function walk(R, t, c = {}) {
  const k = R.dim.scale, v = Math.abs(c.speed ?? 1.4)/k, S = Math.min(1.55, Math.max(.7, .72+.36*v)), p = c.phase || 0, e0 = Math.min(1, Math.max(0, v/1.4)), e = e0*e0*(3-2*e0), a = p*TAU, turn = c.turn || 0, lean = c.lean || 0, L = FL, r = FR; heading(c);
  N[0] = S; N[1] = p; N[2] = .085+.02*v; N[3] = .30*e; N[4] = .85*e+.1; step(L, GAIT.walk); N[1] = p+.5; step(r, GAIT.walk); L.z *= k; L.y *= k; r.z *= k; r.y *= k; L.w = r.w = R.dim.footX*.62; plant(R, L, 'L'); plant(R, r, 'R');
  const sway = cos(a-1.9), sw = sin(a+Math.PI/2), up = cos(2*(a-1.95)), h = R.body.cur.hips, o = R.body.cur.open, guard = c.guard; h[0] = .022*sway*k; h[1] = (-.030-.022*e+.017*up*e)*k; h[2] = .004*k;
  N[0] = .035; N[1] = -.13*sw*e*DIR[1]+.10*turn; N[2] = -.045*sway*e; R.turn('hips'); N[0] = .02; N[1] = .05*sw*e; N[2] = .03*sway*e; R.turn('spine'); N[0] = .015-.012*up; N[1] = .16*sw*e; N[2] = .02*sway*e-.05*lean; R.turn('chest');
  N[0] = .03; N[1] = -.03*sw*e; N[2] = 0; R.turn('neck'); N[0] = -.03+.01*up; N[1] = -.05*sw*e+.18*turn; N[2] = -.01*sway; R.turn('head');
  for (let i = 0; i < 2; i++) { const m = i ? 1 : -1, q = m*cos(a-.15)*e; N[0] = .06+.42*q; N[1] = .13; N[2] = .12; N[3] = .30+.20*Math.max(q, 0)+.06*e; R.limb(SIDES[i], true); N[0] = N[1] = 0; N[2] = m*.05; R.turn(HANDS[i]); }
  o[0] = .015+.012*up; o[1] = 1; if (c.carry !== false && R.body.def.carry) carry(R, (.05+.012*up)*k, .06+.03*sw*e); if (guard > 0) ready(R, guard, .008*up*k);
}
export function run(R, t, c = {}) {
  const k = R.dim.scale, v = Math.abs(c.speed ?? 6.5)/k, S = Math.min(4.2, Math.max(1.3, 1.15+.27*v)), p = c.phase || 0, f0 = Math.min(1, Math.max(0, (v-2)/(10-2))), f = f0*f0*(3-2*f0), a = p*TAU, turn = c.turn || 0, lean = c.lean || 0, duty = Math.min(.86, Math.max(.6, .52+.10*S))/S, L = FL, r = FR; heading(c);
  N[0] = S; N[1] = p; N[2] = .20+(.42-.20)*f; N[3] = .12; N[4] = 1.15; step(L, GAIT.run); N[1] = p+.5; step(r, GAIT.run);
  for (let i = 0; i < 2; i++) { const F = i ? r : L; if (!F.stance) { const s = F.s, u = Math.min(1, Math.max(0, s/.25)), q = Math.min(1, Math.max(0, (s-.7)/(1-.7))); F.pitch = 1.15*(1-u*u*(3-2*u))+1.25*(s <= 0 || s >= .75 ? 0 : sin(s/.75*Math.PI))-.12*(q*q*(3-2*q)); } F.z *= k; F.y *= k; F.w = R.dim.footX*.40; } plant(R, L, 'L'); plant(R, r, 'R');
  const mid = TAU*duty*.5, up = -cos(2*(a-mid)), sway = cos(a-mid), sw = cos(a-.25), tilt = .10+(.24-.10)*f, h = R.body.cur.hips, o = R.body.cur.open, guard = c.guard; h[0] = .016*sway*k; h[1] = (-.062-.015*f+(.022+(.036-.022)*f)*up)*k; h[2] = .01*k;
  N[0] = tilt*.75; N[1] = -(.18+(.30-.18)*f)*sw*DIR[1]+.08*turn; N[2] = -.055*sway-.10*lean; R.turn('hips'); N[0] = tilt*.35; N[1] = .10*sw; N[2] = .03*sway-.05*lean; R.turn('spine'); N[0] = tilt*.25-.02*up; N[1] = (.26+(.42-.26)*f)*sw; N[2] = .02*sway-.05*lean; R.turn('chest');
  N[0] = -tilt*.45; N[1] = -.10*sw; N[2] = 0; R.turn('neck'); N[0] = -tilt*.55-.015*up; N[1] = -.14*sw+.16*turn; N[2] = .06*lean; R.turn('head');
  for (let i = 0; i < 2; i++) { const m = i ? 1 : -1, q = m*cos(a-.30); N[0] = -.12+(.62+(.98-.62)*f)*q; N[1] = .16-.05*q; N[2] = .10+.18*Math.max(q, 0); N[3] = 1.45+.38*q; R.limb(SIDES[i], true); N[0] = N[1] = 0; N[2] = -m*.04; R.turn(HANDS[i]); }
  o[0] = .03+.02*up*f; o[1] = 1; if (c.carry !== false && R.body.def.carry) carry(R, (.10+.02*up)*k, .55+.05*sw); if (guard > 0) ready(R, guard, .012*up*k);
}
function low(R, k, bob, x) { R.hips(x*k, (-.285+bob)*k, -.055*k); R.rot('hips', .46, .16, 0); R.rot('spine', .26, -.02, 0); R.rot('chest', .10+bob, -.10, 0); R.rot('neck', -.28, 0, 0); R.rot('head', -.40, -.02, 0); }
export function crouchIdle(R, t, c = {}) {
  const k = R.dim.scale, b = sin(t*1.3), w = sin(t*.4), x = R.dim.footX; low(R, k, .006*b, .012*w); R.rot('head', -.42+.01*b, .16*sin(t*.33), 0); R.foot('L', [x*1.32, 0, .175*k], 0, .16); R.foot('R', [-x*1.28, 0, -.150*k], .42, -.30);
  R.arm('L', .52+.01*b, .22, .20, .95); R.arm('R', .16+.01*b, .30, .24, .95); R.rot('handL', 0, 0, -.12); R.rot('handR', 0, 0, .12); R.fins(.03); held(R, c, -.02*k, .30); ready(R, c.guard, .006*b*k);
}
export function crouchWalk(R, t, c = {}) {
  const k = R.dim.scale, v = Math.abs(c.speed ?? 1.6)/k, S = line(GAIT.crouchWalk.stride, v), p = c.phase || 0, e = smooth(0, 1.2, v), a = p*TAU, L = FL, r = FR, turn = c.turn || 0; heading(c);
  N[0] = S; N[1] = p; N[2] = .11; N[3] = -.10*e; N[4] = .60*e; step(L, GAIT.crouchWalk); N[1] = p+.5; step(r, GAIT.crouchWalk); L.z *= k; L.y *= k; r.z *= k; r.y *= k; L.w = r.w = R.dim.footX; plant(R, L, 'L'); plant(R, r, 'R'); const up = cos(2*(a-1.95)), sway = cos(a-1.9), sw = sin(a+Math.PI/2);
  low(R, k, .012*up*e, .024*sway); R.rot('hips', .48, -.14*sw*DIR[1]+.08*turn, -.04*sway); R.rot('chest', .10, .16*sw, .02*sway); R.rot('head', -.42, -.06*sw+.16*turn, 0);
  for (const s of ['L', 'R']) { const m = s === 'L' ? -1 : 1, q = m*cos(a-.15)*e; R.arm(s, .40+.26*q, .24, .20, 1.0+.12*q); R.rot('hand'+s, 0, 0, m*.10); } R.fins(.03); held(R, c, (.03+.006*up)*k, .34); ready(R, c.guard, .006*up*k);
}
export const clips = { idle, walk, run, crouchIdle, crouchWalk };
