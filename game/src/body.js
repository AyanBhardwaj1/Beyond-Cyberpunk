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
  body.socket(name, offset?) World position of a point fixed to a bone. offset is in body axes at rest, from the bone's joint. name may also be a key of def.sockets.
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
  helpers { kneeL: { of: 'shinL', mix: .5 } }   bones that follow a joint part of the way, for clean deep bends. Driven automatically.
  fins [{ bone, side: 1|-1, dir: [x,y,z] unit rest direction, fan: angle to swing out (radians), mid: angle of the middle rib, sweep, grow: length factor when open, late: 0..1 }]
       Left out, bones named finL1..3 and finR1..3 get sensible values.
  sockets { name: [bone, [x,y,z]] }
  grip { L: [x,y,z], R: [x,y,z] }   rest direction of a held rod in each hand
  carry 'R'                         that hand holds something upright in the idle, walk, run and crouch clips (ctx.carry = false lets go)
  hold [x, y, z]                    where it holds it, as parts of the shoulder height (x, y) and metres in front (z)

PASSERS-BY: dress(kit, bin, look, opt) at the end of this file puts a person together from assets/cast/kit.json.
*/
import { clamp, lerp, smooth } from './engine/math.js';

const RING = 16, LIMBS = ['handL', 'handR', 'footL', 'footR'], IKN = 12;      // per limb: weight, x, y, z, pole xyz, has pole, pitch, yaw
const TAU = Math.PI*2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;

// ---- small allocation-free helpers on flat arrays
function qmul(o, i, a, j, b, k) {
  const ax = a[j], ay = a[j+1], az = a[j+2], aw = a[j+3], bx = b[k], by = b[k+1], bz = b[k+2], bw = b[k+3];
  o[i] = aw*bx+ax*bw+ay*bz-az*by; o[i+1] = aw*by-ax*bz+ay*bw+az*bx; o[i+2] = aw*bz+ax*by-ay*bx+az*bw; o[i+3] = aw*bw-ax*bx-ay*by-az*bz;
}
function qrot(o, i, q, j, x, y, z) {
  const qx = q[j], qy = q[j+1], qz = q[j+2], qw = q[j+3], tx = 2*(qy*z-qz*y), ty = 2*(qz*x-qx*z), tz = 2*(qx*y-qy*x);
  o[i] = x+qw*tx+qy*tz-qz*ty; o[i+1] = y+qw*ty+qz*tx-qx*tz; o[i+2] = z+qw*tz+qx*ty-qy*tx;
}
function slerp(o, i, a, j, b, k, t) {
  let bx = b[k], by = b[k+1], bz = b[k+2], bw = b[k+3], d = a[j]*bx+a[j+1]*by+a[j+2]*bz+a[j+3]*bw;
  if (d < 0) { d = -d; bx = -bx; by = -by; bz = -bz; bw = -bw; }
  let p = 1-t, r = t; if (d < .9995) { const w = Math.acos(d), s = 1/sin(w); p = sin(p*w)*s; r = sin(r*w)*s; }
  const x = a[j]*p+bx*r, y = a[j+1]*p+by*r, z = a[j+2]*p+bz*r, w = a[j+3]*p+bw*r, l = 1/hyp(x, y, z, w); o[i] = x*l; o[i+1] = y*l; o[i+2] = z*l; o[i+3] = w*l;
}
function part(o, i, q, j, t) {      // a fraction of a rotation
  let x = q[j], y = q[j+1], z = q[j+2], w = q[j+3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const h = Math.acos(Math.min(1, w)), s = h > 1e-4 ? sin(h*t)/sin(h) : t; o[i] = x*s; o[i+1] = y*s; o[i+2] = z*s; o[i+3] = cos(h*t);
}
function euler(o, i, x, y, z) {      // y * x * z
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
const T4 = new Float64Array(4), U4 = new Float64Array(4), V4 = new Float64Array(4), T3 = new Float64Array(3), OA = new Float64Array(4), OC = new Float64Array(4), VU = new Float64Array(3), VF = new Float64Array(3), VH = new Float64Array(3);
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], unit = a => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }, cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

class Pose {
  constructor(n) { this.q = new Float32Array(n*4); this.k = new Float32Array(n); this.hips = new Float32Array(3); this.ik = new Float32Array(IKN*4); this.open = new Float32Array(3); this.grip = new Float32Array(8); }      // open: fins open, spread, posed by hand
  copy(p) { this.q.set(p.q); this.k.set(p.k); this.hips.set(p.hips); this.ik.set(p.ik); this.open.set(p.open); this.grip.set(p.grip); return this; }
}

export class Body {
  constructor(def) {
    this.def = def; this.bones = def.bones; const n = this.count = def.bones.length, I = this.index = {}, at = b => def.joints[I[b]]; def.bones.forEach((b, i) => I[b] = i); this.parent = Int16Array.from(def.parents);
    this.J = Float32Array.from(def.joints.flat()); this.off = new Float32Array(n*3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) this.off[i*3+c] = this.J[i*3+c]-(this.parent[i] < 0 ? 0 : this.J[this.parent[i]*3+c]);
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
    this.helpers = Object.entries(def.helpers || {}).filter(([k]) => k in I).map(([k, h]) => [I[k], I[h.of], h.mix]); this.isHelper = new Uint8Array(n); this.helpers.forEach(h => this.isHelper[h[0]] = 1);
    const fins = def.fins || def.bones.filter(b => /^fin[LR][123]$/.test(b)).map(b => { const k = +b[4]-1, s = b[3] === 'L' ? 1 : -1; return { bone: b, side: s, dir: [0, -1, 0], fan: [2.0, 1.52, 1.0][k], mid: 1.52, sweep: -.05, grow: 1, late: k*.08 }; });
    this.fins = fins.filter(f => f.bone in I).map(f => ({ sweep: 0, grow: 1, late: 0, mid: f.fan, ...f, i: I[f.bone] })); this.stretch = []; for (const f of this.fins) this.stretch[f.i] = f.dir;
    this.isProp = new Uint8Array(n); for (const p of def.props || []) this.isProp[I[p]] = 1;
    const leg = this.limb[2].la+this.limb[2].lb, arm = this.limb[0].la+this.limb[0].lb; this.dim = { scale: at('legL')[1]/.88, leg, arm, height: def.height ?? at('head')[1]+.23, hipX: at('legL')[0], hipY: at('legL')[1], shoulderY: at('armL')[1], footX: at('footL')[0] };
    const low = /^(root|hips|leg|shin|foot|toe)/; this.LOWER = def.bones.filter((b, i) => low.test(b) && !this.isHelper[i]); this.UPPER = def.bones.filter((b, i) => !low.test(b) && !this.isHelper[i]); this.masks = new Map();
    this.held = ['L', 'R'].map(s => unit(def.grip?.[s] || [0, 0, 1])); this.rig = this.makeRig(); this.pose(() => {}, 0, {});
  }
  next(a, b) { do this.slot = (this.slot+1)%RING; while (this.ring[this.slot] === a || this.ring[this.slot] === b); return this.ring[this.slot]; }
  makeRig() {
    const B = this, I = this.index, id = b => { const i = I[b]; if (i === undefined) throw new Error('body.js: no bone called '+b); return i; };
    const target = (o, p, pole) => { const k = B.cur.ik; k[o] = 1; k[o+1] = p[0]; k[o+2] = p[1]; k[o+3] = p[2]; k[o+7] = pole ? 1 : 0; if (pole) { k[o+4] = pole[0]; k[o+5] = pole[1]; k[o+6] = pole[2]; } };
    return {
      body: B, dim: B.dim,
      rot(bone, x = 0, y = 0, z = 0) {
        const i = id(bone), q = B.cur.q, F = B.frame[i]; euler(T4, 0, x, y, z); if (B.stretch[i]) B.cur.open[2] = 1;
        if (F) { qmul(U4, 0, F, 0, T4, 0); V4[0] = -F[0]; V4[1] = -F[1]; V4[2] = -F[2]; V4[3] = F[3]; qmul(q, i*4, U4, 0, V4, 0); } else q.set(T4, i*4);
      },
      quat(bone, v) { const i = id(bone), l = 1/(hyp(v[0], v[1], v[2], v[3]) || 1), q = B.cur.q, o = i*4; if (B.stretch[i]) B.cur.open[2] = 1; q[o] = v[0]*l; q[o+1] = v[1]*l; q[o+2] = v[2]*l; q[o+3] = v[3]*l; },
      hips(x = 0, y = 0, z = 0) { const h = B.cur.hips; h[0] = x; h[1] = y; h[2] = z; },
      hand(side, p, pole) { target(side === 'L' ? 0 : IKN, p, pole); },
      foot(side, p, pitch = 0, yaw = 0, pole) { const o = side === 'L' ? 2*IKN : 3*IKN; target(o, p, pole); B.cur.ik[o+8] = pitch; B.cur.ik[o+9] = yaw; },
      grip(side, d, w = 1) { const g = B.cur.grip, o = side === 'L' ? 0 : 4, l = 1/(hyp(d[0], d[1], d[2]) || 1); g[o] = clamp(w); g[o+1] = d[0]*l; g[o+2] = d[1]*l; g[o+3] = d[2]*l; },
      ik(limb, w) { B.cur.ik[LIMBS.indexOf(limb)*IKN] = clamp(w); },
      fins(open = 0, spread = 1) { B.cur.open[0] = open; B.cur.open[1] = spread; },
      prop(name, on = 1) { const i = I[name]; if (i !== undefined) B.cur.k[i] = +on; },
      arm(side, swing = 0, out = 0, twist = 0, bend = 0) { const l = side === 'L' ? 0 : 1, s = 1-2*l; B.limbFk(B.limb[l], -swing, s*(out-B.hang[l]), s*twist, bend); },
      leg(side, swing = 0, out = 0, twist = 0, bend = 0) { const l = side === 'L' ? 0 : 1, s = 1-2*l; B.limbFk(B.limb[2+l], -swing, s*out, s*twist, bend); },
    };
  }
  limbFk(L, x, z, twist, bend) {      // twist about the limb itself first, then body axes; the bend is about the joint's own hinge
    const q = this.cur.q, h = -twist/2, s = sin(h); T4[0] = L.u[0]*s; T4[1] = L.u[1]*s; T4[2] = L.u[2]*s; T4[3] = cos(h); euler(U4, 0, x, 0, z); qmul(q, L.A*4, U4, 0, T4, 0);
    const b = sin(bend/2), i = L.C*4; q[i] = L.hf[0]*b; q[i+1] = L.hf[1]*b; q[i+2] = L.hf[2]*b; q[i+3] = cos(bend/2);
  }

  pose(fn, t = 0, ctx = {}) {
    const p = this.cur = this.next(), q = p.q; q.fill(0); for (let i = 3; i < q.length; i += 4) q[i] = 1; p.k.fill(1); p.hips.fill(0); p.ik.fill(0); p.grip.fill(0); p.open[0] = p.open[2] = 0; p.open[1] = 1;
    fn(this.rig, t, ctx); this.solve(p); return p;
  }
  blend(a, b, w) { return this.combine(a, b, w, null); }
  mask(a, b, w, list) { let m = this.masks.get(list); if (!m) { m = new Uint8Array(this.count); for (const n of list) m[this.index[n]] = 1; this.masks.set(list, m); } return this.combine(a, b, w, m); }
  combine(a, b, w, m) {
    w = clamp(w); const p = this.next(a, b), n = this.count;
    for (let i = 0; i < n; i++) { const v = !m || m[i] ? w : 0; slerp(p.q, i*4, a.q, i*4, b.q, i*4, v); p.k[i] = lerp(a.k[i], b.k[i], v); }
    const h = !m || m[this.hipsI] ? w : 0; for (let c = 0; c < 3; c++) p.hips[c] = lerp(a.hips[c], b.hips[c], h);
    for (let l = 0; l < 4; l++) {
      const o = l*IKN, v = !m || m[this.limb[l].A] ? w : 0, wa = a.ik[o]*(1-v), wb = b.ik[o]*v, s = wa+wb; p.ik[o] = s; if (s < 1e-4) { p.ik[o] = 0; continue; } const f = wb/s;
      for (let c = 1; c < IKN; c++) p.ik[o+c] = lerp(a.ik[o+c], b.ik[o+c], f); const pa = a.ik[o+7], pb = b.ik[o+7]; if (pa !== pb) { const src = pa ? a : b; p.ik[o+7] = (pa ? 1-f : f) > .5 ? 1 : 0; for (let c = 4; c < 7; c++) p.ik[o+c] = src.ik[o+c]; }
    }
    for (let l = 0; l < 2; l++) { const o = l*4, v = !m || m[this.limb[l].end] ? w : 0, wa = a.grip[o]*(1-v), wb = b.grip[o]*v, s = wa+wb; p.grip[o] = s; if (s > 1e-4) { let r = 0; for (let c = 1; c < 4; c++) { const x = (a.grip[o+c]*wa+b.grip[o+c]*wb)/s; p.grip[o+c] = x; r += x*x; } r = 1/(Math.sqrt(r) || 1); for (let c = 1; c < 4; c++) p.grip[o+c] *= r; } }
    const v = !m || (this.fins[0] && m[this.fins[0].i]) ? w : 0; p.open[0] = lerp(a.open[0], b.open[0], v); p.open[1] = lerp(a.open[1], b.open[1], v); p.open[2] = Math.max(v < 1 ? a.open[2] : 0, v > 0 ? b.open[2] : 0); this.cur = p; this.solve(p); return p;
  }
  keep(p = this.cur) { return new Pose(this.count).copy(p); }
  use(p) { this.cur = p; this.stale = true; return p; }

  // ---- forward kinematics for one bone; parents always come first in the list
  fk(p, i) {
    const q = p.q, wq = this.wq, wp = this.wp, o = this.off, a = this.parent[i], i4 = i*4, i3 = i*3; if (a < 0) { for (let c = 0; c < 4; c++) wq[i4+c] = q[i4+c]; for (let c = 0; c < 3; c++) wp[i3+c] = o[i3+c]; return; }
    let x = o[i3], y = o[i3+1], z = o[i3+2]; const s = this.shift; if (i === this.hipsI) { x += p.hips[0]; y += p.hips[1]; z += p.hips[2]; } else if (i === this.limb[0].A) { x += s[0]; y += s[1]; z += s[2]; } else if (i === this.limb[1].A) { x += s[3]; y += s[4]; z += s[5]; }
    qrot(T3, 0, wq, a*4, x, y, z); wp[i3] = wp[a*3]+T3[0]; wp[i3+1] = wp[a*3+1]+T3[1]; wp[i3+2] = wp[a*3+2]+T3[2]; qmul(wq, i4, wq, a*4, q, i4);
  }
  // The collar bone: a shoulder rides up and in as its arm lifts, and forward as it reaches. Zero at rest.
  collar(q, L) {
    qrot(T3, 0, q, L.A*4, L.u[0], L.u[1], L.u[2]); const k = this.dim.arm/.518, y = smooth(-.35, 1, T3[1]), z = T3[2]-L.u[2], o = L.li*3, s = this.shift; s[o] = -L.s*.020*y*k; s[o+1] = .038*y*k; s[o+2] = (z > 0 ? .022 : .012)*z*k;
  }

  solve(p) {
    this.stale = true; for (let i = 0; i < 6; i++) this.fk(p, i); if (this.fins.length && !p.open[2]) this.poseFins(p);
    for (let l = 0; l < 4; l++) { const w = p.ik[l*IKN]; if (w > 0) { const L = this.limb[l]; if (L.arm) this.collar(p.q, L); this.reach(p, L, w); } }
    for (let l = 0; l < 2; l++) if (p.grip[l*4] > 1e-4) this.aim(p, this.limb[l], l*4);
  }
  aim(p, L, o) {      // turn the hand by the shortest arc that brings the held rod onto its target
    const g = p.grip, w = g[o], h = this.held[L.li], wq = this.wq, e = L.end; if (!(p.ik[L.li*IKN] > 0)) { this.collar(p.q, L); this.fk(p, L.A); this.fk(p, L.C); } this.fk(p, e); qrot(T3, 0, wq, e*4, h[0], h[1], h[2]);
    const ax = T3[0], ay = T3[1], az = T3[2], bx = g[o+1], by = g[o+2], bz = g[o+3]; let x = ay*bz-az*by, y = az*bx-ax*bz, z = ax*by-ay*bx, c = 1+ax*bx+ay*by+az*bz; if (c < 1e-4) { x = 1; y = z = 0; c = 0; } const n = 1/hyp(x, y, z, c); T4[0] = x*n; T4[1] = y*n; T4[2] = z*n; T4[3] = c*n;
    if (w < 1) { part(U4, 0, T4, 0, w); T4.set(U4); } qmul(U4, 0, T4, 0, wq, e*4); this.local(p.q, e, L.C, U4);
  }
  reach(p, L, w) {      // two-bone IK
    const k = p.ik, q = p.q, o = L.li*IKN, wq = this.wq, wp = this.wp, a3 = L.A*3, par = this.parent[L.A], p4 = par*4, pitch = k[o+8], yaw = k[o+9]; let tx = k[o+1], ty = k[o+2], tz = k[o+3];
    if (!L.arm) {      // ground point to ankle, rolling over the ball or the heel
      const c = cos(pitch), s = sin(pitch), h = this.ankle, r = pitch > 0 ? this.ball : -this.heel, z = r+h*s-r*c; tx += sin(yaw)*z; ty += h*c+r*s; tz += cos(yaw)*z;
    }
    if (w < 1) for (let c = 0; c < 4; c++) { OA[c] = q[L.A*4+c]; OC[c] = q[L.C*4+c]; }
    for (let it = L.arm ? 3 : 1; it--;) {
      this.fk(p, L.A); let dx = tx-wp[a3], dy = ty-wp[a3+1], dz = tz-wp[a3+2], d = hyp(dx, dy, dz) || 1e-4; const la = L.la, lb = L.lb, max = la+lb, soft = max*.985; dx /= d; dy /= d; dz /= d;
      if (d > soft) d = soft+max*.0145*(1-Math.exp(-(d-soft)/(max*.0145))); d = Math.max(d, Math.abs(la-lb)+max*.10); let nx, ny, nz;
      if (k[o+7]) { nx = k[o+4]; ny = k[o+5]; nz = k[o+6]; }
      else if (L.arm) { V4[0] = -wq[p4]; V4[1] = -wq[p4+1]; V4[2] = -wq[p4+2]; V4[3] = wq[p4+3]; qrot(T3, 0, V4, 0, dx, dy, dz); const y = T3[1]; qrot(T3, 0, wq, p4, L.s*.42, -.72, .8*smooth(.3, 1, y)-.95*smooth(.3, 1, -y)); nx = T3[0]; ny = T3[1]; nz = T3[2]; }
      else { const a = yaw*.6+L.s*.10; qrot(T3, 0, wq, p4, cos(a), 0, -sin(a)); const hx = T3[0], hy = T3[1], hz = T3[2]; nx = dy*hz-dz*hy; ny = dz*hx-dx*hz; nz = dx*hy-dy*hx; }
      for (let tries = 0; tries < 3; tries++) { let m = nx*dx+ny*dy+nz*dz; nx -= dx*m; ny -= dy*m; nz -= dz*m; m = hyp(nx, ny, nz); if (m > 1e-4) { nx /= m; ny /= m; nz /= m; break; } nx = 0; ny = tries ? 0 : L.arm ? -1 : 1; nz = tries ? 1 : 0; }
      const x = (la*la-lb*lb+d*d)/(2*d), y = Math.sqrt(Math.max(la*la-x*x, 0)); VU[0] = (dx*x+nx*y)/la; VU[1] = (dy*x+ny*y)/la; VU[2] = (dz*x+nz*y)/la; VF[0] = (dx*(d-x)-nx*y)/lb; VF[1] = (dy*(d-x)-ny*y)/lb; VF[2] = (dz*(d-x)-nz*y)/lb; VH[0] = ny*dz-nz*dy; VH[1] = nz*dx-nx*dz; VH[2] = nx*dy-ny*dx;
      basis(T4, 0, L.u, L.hu, VU, VH); this.local(q, L.A, par, T4); wq.set(T4, L.A*4); basis(U4, 0, L.f, L.hf, VF, VH); this.local(q, L.C, L.A, U4); if (L.arm) this.collar(q, L);
    }
    if (w < 1) { slerp(q, L.A*4, OA, 0, q, L.A*4, w); slerp(q, L.C*4, OC, 0, q, L.C*4, w); if (L.arm) this.collar(q, L); }
    this.fk(p, L.A); this.fk(p, L.C); if (L.arm) return;
    const f = this.footI[L.li-2], t = this.toe[L.li-2]*4, f4 = f*4; for (let c = 0; c < 4; c++) OA[c] = q[f4+c]; euler(T4, 0, pitch, yaw, 0); this.local(q, f, L.C, T4); if (w < 1) slerp(q, f4, OA, 0, q, f4, w);      // the foot holds its own angle in body space
    const g = pitch > 0 ? -Math.min(pitch, 1.05)*(1-smooth(.03, .16, k[o+2]))/2 : 0; T4[0] = sin(g); T4[1] = T4[2] = 0; T4[3] = cos(g); slerp(q, t, q, t, T4, 0, w);      // toes flatten against the ground
  }
  local(q, i, par, world) { const w = this.wq, a = par*4; V4[0] = -w[a]; V4[1] = -w[a+1]; V4[2] = -w[a+2]; V4[3] = w[a+3]; qmul(q, i*4, V4, 0, world, 0); }
  poseFins(p) { const e = clamp(p.open[0]), sp = p.open[1]; for (const f of this.fins) { const v = smooth(f.late, 1, e); euler(T4, 0, .16*sin(v*Math.PI)+f.sweep*v, 0, f.side*(f.mid+(f.fan-f.mid)*sp)*v); p.q.set(T4, f.i*4); p.k[f.i] = 1+(f.grow-1)*v; } }

  // ---- output
  evaluate() {
    if (!this.stale) return; const p = this.cur, n = this.count, q = p.q, wp = this.wp; this.collar(q, this.limb[0]); this.collar(q, this.limb[1]);
    for (const h of this.helpers) part(q, h[0]*4, q, h[1]*4, h[2]); for (let i = 0; i < n; i++) this.fk(p, i); for (const h of this.helpers) for (let c = 0; c < 3; c++) wp[h[0]*3+c] = wp[h[1]*3+c]; this.stale = false;
  }
  write(M, out) {
    this.evaluate(); if (M) this.world.set(M); M = this.world; const p = this.cur, n = this.count, J = this.J, wq = this.wq, wp = this.wp;
    for (let i = 0; i < n; i++) {
      const a = i*4, x = wq[a], y = wq[a+1], z = wq[a+2], w = wq[a+3], b = i*3, jx = J[b], jy = J[b+1], jz = J[b+2], dir = this.stretch[i]; let k = p.k[i];
      let m0 = 1-2*(y*y+z*z), m1 = 2*(x*y+z*w), m2 = 2*(x*z-y*w), m4 = 2*(x*y-z*w), m5 = 1-2*(x*x+z*z), m6 = 2*(y*z+x*w), m8 = 2*(x*z+y*w), m9 = 2*(y*z-x*w), m10 = 1-2*(x*x+y*y);
      if (dir) { if (k !== 1) { const s = k-1, u = dir[0], v = dir[1], t = dir[2], e = (m0*u+m4*v+m8*t)*s, f = (m1*u+m5*v+m9*t)*s, g = (m2*u+m6*v+m10*t)*s; m0 += e*u; m1 += f*u; m2 += g*u; m4 += e*v; m5 += f*v; m6 += g*v; m8 += e*t; m9 += f*t; m10 += g*t; } }
      else if (this.isProp[i]) { for (let q = this.parent[i]; q >= 0 && this.isProp[q]; q = this.parent[q]) k *= p.k[q]; if (k !== 1) { m0 *= k; m1 *= k; m2 *= k; m4 *= k; m5 *= k; m6 *= k; m8 *= k; m9 *= k; m10 *= k; } }
      const tx = wp[b]-(m0*jx+m4*jy+m8*jz), ty = wp[b+1]-(m1*jx+m5*jy+m9*jz), tz = wp[b+2]-(m2*jx+m6*jy+m10*jz), o = i*16;
      for (let r = 0; r < 4; r++) { const A = M[r], B = M[4+r], C = M[8+r]; out[o+r] = A*m0+B*m1+C*m2; out[o+4+r] = A*m4+B*m5+C*m6; out[o+8+r] = A*m8+B*m9+C*m10; out[o+12+r] = A*tx+B*ty+C*tz+M[12+r]; }
    }
    return out;
  }
  socket(name, off) {
    this.evaluate(); const s = this.def.sockets?.[name]; let x = 0, y = 0, z = 0; if (s) { name = s[0]; x = s[1][0]; y = s[1][1]; z = s[1][2]; } if (off) { x += off[0]; y += off[1]; z += off[2]; } const i = this.index[name]; if (i === undefined) throw new Error('body.js: no bone or socket called '+name);
    const dir = this.stretch[i]; if (dir) { const m = (x*dir[0]+y*dir[1]+z*dir[2])*(this.cur.k[i]-1); x += dir[0]*m; y += dir[1]*m; z += dir[2]*m; }
    qrot(T3, 0, this.wq, i*4, x, y, z); x = T3[0]+this.wp[i*3]; y = T3[1]+this.wp[i*3+1]; z = T3[2]+this.wp[i*3+2]; const M = this.world; return [M[0]*x+M[4]*y+M[8]*z+M[12], M[1]*x+M[5]*y+M[9]*z+M[13], M[2]*x+M[6]*y+M[10]*z+M[14]];
  }
  bone(name) { this.evaluate(); const i = this.index[name]; return { p: Array.from(this.wp.subarray(i*3, i*3+3)), q: Array.from(this.wq.subarray(i*4, i*4+4)) }; }
}

// ---------------------------------------------------------------- gait
const fract = x => x-Math.floor(x), bump = (x, a, b) => x <= a || x >= b ? 0 : sin((x-a)/(b-a)*Math.PI), herm = (a, b, ma, mb, t) => { const t2 = t*t, t3 = t2*t; return a*(2*t3-3*t2+1)+b*(3*t2-2*t3)+ma*(t3-2*t2+t)+mb*(t3-t2); };
const GAIT = {      // stride: metres per cycle at scale 1. travel: how far a foot moves back under the body while planted. front: the share of that ahead of the hips.
  walk: { stride: v => clamp(.72+.36*v, .7, 1.55), travel: s => s*.62, front: .42 },
  run: { stride: v => clamp(1.15+.27*v, 1.3, 4.2), travel: s => clamp(.52+.10*s, .6, .86), front: .40 },
  crouchWalk: { stride: v => clamp(.62+.24*v, .6, 1.25), travel: s => s*.66, front: .50 },
};
export function strideOf(name, speed = 1.4, body) { const k = body ? body.dim.scale : 1, g = GAIT[name] || GAIT.walk; return g.stride(Math.abs(speed)/k)*k; }
/** One foot at cycle position p. z is metres along the travel direction from under the hips. */
function step(F, g, S, p, lift, strike, push) {
  const T = g.travel(S), duty = T/S, a = T*g.front, b = a-T; p = fract(p);
  if (p < duty) { const s = p/duty; F.z = a-S*p; F.y = 0; F.stance = 1; F.s = s; F.pitch = -strike*(1-smooth(0, .22, s))+push*Math.pow(smooth(.52, 1, s), 1.4); }
  else { const s = (p-duty)/(1-duty), m = -S*(1-duty); F.z = herm(b, a, m*.55, m*.8, s); F.y = lift*sin(Math.PI*Math.pow(s, .72))*(1-.35*s); F.stance = 0; F.s = s; F.pitch = push*(1-smooth(0, .62, s))-strike*smooth(.55, 1, s); }
  return F;
}
const FL = {}, FR = {}, dirOf = c => { const m = c.move; if (!m) return [0, 1]; const l = hyp(m[0], m[1]); return l > 1e-3 ? [m[0]/l, m[1]/l] : [0, 1]; };
function plant(R, F, side, dir, width) { const s = side === 'L' ? 1 : -1, f = dir[1]; R.foot(side, [s*width+dir[0]*F.z, F.y, f*F.z], F.pitch*(Math.abs(f) < .35 ? .35 : f > 0 ? 1 : .5), s*.10); }
function ready(R, g, bob) { if (!(g > 0)) return; const k = R.dim.arm/.518, y = R.dim.shoulderY; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; R.hand(s, [m*.14*k, y-(m > 0 ? .06 : .10)*k+bob, (m > 0 ? .36 : .27)*k], [m*.6, -1, -.1]); R.ik('hand'+s, g); } }

export function carry(R, bob = 0, tilt = 0) {
  const s = R.body.def.carry; if (!s) return; const k = R.dim.scale, m = s === 'L' ? 1 : -1; const h = R.body.def.hold, y = R.dim.shoulderY; if (h) tilt *= .45; R.hand(s, h ? [m*h[0]*y, h[1]*y+bob*.6, h[2]*k] : [m*(y*.182), y*.64+bob, (.17+.10*tilt)*k], [m*.7, -1, -.5]); R.grip(s, [m*.02, 1, tilt]);
}
const held = (R, c, bob, tilt) => { if (c.carry !== false) carry(R, bob, tilt); };
export function idle(R, t, c = {}) {
  const k = R.dim.scale, b = sin(t*1.55), b2 = sin(t*1.55-.6), w = sin(t*.37)*.5+sin(t*.23+1)*.3, x = R.dim.footX;
  R.hips((.020+.014*w)*k, (-.014-.004*b)*k, -.004*k); R.rot('hips', .02, .05+.03*w, -.035-.02*w); R.rot('spine', .03+.008*b, -.03, .030+.015*w); R.rot('chest', -.035-.022*b2, -.05-.03*w, .022); R.rot('neck', .04, .02, -.01); R.rot('head', -.02+.012*b2, .06+.10*sin(t*.31), .015*w);
  R.foot('L', [x*1.02, 0, -.015*k], 0, .14); R.foot('R', [-x*1.16, 0, .055*k], 0, -.30);
  R.arm('L', .05+.012*b, .17+.012*b2, .10, .26); R.arm('R', .02+.012*b2, .20+.012*b2, .14, .34); R.rot('handL', 0, 0, -.06); R.rot('handR', 0, 0, .06); R.fins(.02+.012*b); held(R, c, 0, 0); ready(R, c.guard, .006*b*k);
}
export function walk(R, t, c = {}) {
  const k = R.dim.scale, v = Math.abs(c.speed ?? 1.4)/k, S = GAIT.walk.stride(v), p = c.phase || 0, d = dirOf(c), e = smooth(0, 1.4, v), a = p*TAU, L = step(FL, GAIT.walk, S, p, .085+.02*v, .30*e, .85*e+.1), r = step(FR, GAIT.walk, S, p+.5, .085+.02*v, .30*e, .85*e+.1), turn = c.turn || 0, lean = c.lean || 0;
  L.z *= k; L.y *= k; r.z *= k; r.y *= k; plant(R, L, 'L', d, R.dim.footX*.62); plant(R, r, 'R', d, R.dim.footX*.62);
  const sway = cos(a-1.9), sw = sin(a+Math.PI/2), up = cos(2*(a-1.95)); R.hips(.022*sway*k, (-.030-.022*e+.017*up*e)*k, .004*k); R.rot('hips', .035, -.13*sw*e*d[1]+.10*turn, -.045*sway*e); R.rot('spine', .02, .05*sw*e, .03*sway*e); R.rot('chest', .015-.012*up, .16*sw*e, .02*sway*e-.05*lean); R.rot('neck', .03, -.03*sw*e); R.rot('head', -.03+.01*up, -.05*sw*e+.18*turn, -.01*sway);
  for (const s of ['L', 'R']) { const m = s === 'L' ? -1 : 1, q = m*cos(a-.15)*e; R.arm(s, .06+.42*q, .13, .12, .30+.20*Math.max(q, 0)+.06*e); R.rot('hand'+s, 0, 0, m*.05); } R.fins(.015+.012*up); held(R, c, (.05+.012*up)*k, .06+.03*sw*e); ready(R, c.guard, .008*up*k);
}
export function run(R, t, c = {}) {
  const k = R.dim.scale, v = Math.abs(c.speed ?? 6.5)/k, S = GAIT.run.stride(v), p = c.phase || 0, d = dirOf(c), f = smooth(2, 10, v), a = p*TAU, lift = lerp(.20, .42, f), L = step(FL, GAIT.run, S, p, lift, .12, 1.15), r = step(FR, GAIT.run, S, p+.5, lift, .12, 1.15), turn = c.turn || 0, lean = c.lean || 0, duty = GAIT.run.travel(S)/S;
  for (const F of [L, r]) { if (!F.stance) F.pitch = 1.15*(1-smooth(0, .25, F.s))+1.25*bump(F.s, 0, .75)-.12*smooth(.7, 1, F.s); F.z *= k; F.y *= k; } plant(R, L, 'L', d, R.dim.footX*.40); plant(R, r, 'R', d, R.dim.footX*.40);
  const mid = TAU*duty*.5, up = -cos(2*(a-mid)), sway = cos(a-mid), sw = cos(a-.25), tilt = lerp(.10, .24, f); R.hips(.016*sway*k, (-.062-.015*f+lerp(.022, .036, f)*up)*k, .01*k); R.rot('hips', tilt*.75, -lerp(.18, .30, f)*sw*d[1]+.08*turn, -.055*sway-.10*lean); R.rot('spine', tilt*.35, .10*sw, .03*sway-.05*lean); R.rot('chest', tilt*.25-.02*up, lerp(.26, .42, f)*sw, .02*sway-.05*lean); R.rot('neck', -tilt*.45, -.10*sw); R.rot('head', -tilt*.55-.015*up, -.14*sw+.16*turn, .06*lean);
  for (const s of ['L', 'R']) { const m = s === 'L' ? -1 : 1, q = m*cos(a-.30); R.arm(s, -.12+lerp(.62, .98, f)*q, .16-.05*q, .10+.18*Math.max(q, 0), 1.45+.38*q); R.rot('hand'+s, 0, 0, -m*.04); } R.fins(.03+.02*up*f); held(R, c, (.10+.02*up)*k, .55+.05*sw); ready(R, c.guard, .012*up*k);
}
function low(R, k, bob, x) { R.hips(x*k, (-.285+bob)*k, -.055*k); R.rot('hips', .46, .16, 0); R.rot('spine', .26, -.02, 0); R.rot('chest', .10+bob, -.10, 0); R.rot('neck', -.28, 0, 0); R.rot('head', -.40, -.02, 0); }
export function crouchIdle(R, t, c = {}) {
  const k = R.dim.scale, b = sin(t*1.3), w = sin(t*.4), x = R.dim.footX; low(R, k, .006*b, .012*w); R.rot('head', -.42+.01*b, .16*sin(t*.33), 0); R.foot('L', [x*1.32, 0, .175*k], 0, .16); R.foot('R', [-x*1.28, 0, -.150*k], .42, -.30);
  R.arm('L', .52+.01*b, .22, .20, .95); R.arm('R', .16+.01*b, .30, .24, .95); R.rot('handL', 0, 0, -.12); R.rot('handR', 0, 0, .12); R.fins(.03); held(R, c, -.02*k, .30); ready(R, c.guard, .006*b*k);
}
export function crouchWalk(R, t, c = {}) {
  const k = R.dim.scale, v = Math.abs(c.speed ?? 1.6)/k, S = GAIT.crouchWalk.stride(v), p = c.phase || 0, d = dirOf(c), e = smooth(0, 1.2, v), a = p*TAU, L = step(FL, GAIT.crouchWalk, S, p, .11, -.10*e, .60*e), r = step(FR, GAIT.crouchWalk, S, p+.5, .11, -.10*e, .60*e), turn = c.turn || 0;
  L.z *= k; L.y *= k; r.z *= k; r.y *= k; plant(R, L, 'L', d, R.dim.footX); plant(R, r, 'R', d, R.dim.footX); const up = cos(2*(a-1.95)), sway = cos(a-1.9), sw = sin(a+Math.PI/2);
  low(R, k, .012*up*e, .024*sway); R.rot('hips', .48, -.14*sw*d[1]+.08*turn, -.04*sway); R.rot('chest', .10, .16*sw, .02*sway); R.rot('head', -.42, -.06*sw+.16*turn, 0);
  for (const s of ['L', 'R']) { const m = s === 'L' ? -1 : 1, q = m*cos(a-.15)*e; R.arm(s, .40+.26*q, .24, .20, 1.0+.12*q); R.rot('hand'+s, 0, 0, m*.10); } R.fins(.03); held(R, c, (.03+.006*up)*k, .34); ready(R, c.guard, .006*up*k);
}
export const clips = { idle, walk, run, crouchIdle, crouchWalk };

// ---------------------------------------------------------------- the crowd kit
const mulberry = s => () => { s = s+0x6D2B79F5 | 0; let t = Math.imul(s^s >>> 15, 1|s); t = t+Math.imul(t^t >>> 7, 61|t)^t; return ((t^t >>> 14) >>> 0)/4294967296; };
/** Puts one person together from assets/cast/kit.json (kit) and kit.bin (bin: what load.bin gives, { verts, index }).
    look: a name in kit.looks, or { build, parts: { head, hair, top, bottom, shoes, handL, handR, bag, hold }, colours: { slot: [r,g,b] } }; any part may be left out.
    opt:  { far: true for the cheap version, seed: picks the colours the look leaves open, height: metres }
    Returns { def, verts, index, stride }: the same 28-byte vertices as the .bin files, and a def for new Body(def) and for the palette. Near and far share def and pose. */
export function dress(kit, bin, look, opt = {}) {
  if (typeof look === 'string') look = kit.looks[look]; const I = {}, n = kit.bones.length, J = kit.joints, B = typeof look.build === 'string' ? kit.builds[look.build] : look.build; kit.bones.forEach((b, i) => I[b] = i);
  // a scale matrix per bone: torso along the axes, limbs [length, thickness] along the limb
  const M = kit.bones.map((b, i) => {
    const s = B?.[b.replace(/[LR]$/, '')] ?? [1, 1, 1]; if (s.length === 3) return [s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]]; const e = J[I[{ arm: 'fore', fore: 'hand', leg: 'shin', shin: 'foot' }[b.slice(0, -1)]+b.at(-1)]], u = unit(sub(e, J[i])), m = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push((r === c ? s[1] : 0)+(s[0]-s[1])*u[r]*u[c]); return m;
  }), inv = M.map((m, i) => { const s = B?.[kit.bones[i].replace(/[LR]$/, '')] ?? [1, 1, 1]; if (s.length === 3) return [1/s[0], 0, 0, 0, 1/s[1], 0, 0, 0, 1/s[2]]; const t = 1/s[1], k = (1/s[0]-t)/(s[0]-s[1] || 1); return m.map((v, q) => q%4 ? v*k : t+(v-s[1])*k); });
  const at = (m, d) => [m[0]*d[0]+m[1]*d[1]+m[2]*d[2], m[3]*d[0]+m[4]*d[1]+m[5]*d[2], m[6]*d[0]+m[7]*d[1]+m[8]*d[2]], N = []; for (let i = 0; i < n; i++) { const p = kit.parents[i]; N.push(p < 0 ? [...J[i]] : at(M[p], sub(J[i], J[p])).map((v, c) => v+N[p][c])); }
  const lift = J[I.footL][1]*M[I.footL][4]-N[I.footL][1]; for (let i = 1; i < n; i++) N[i][1] += lift;
  const list = Object.values(look.parts).filter(Boolean).map(p => { if (!kit.parts[p]) throw new Error('no part '+p); return kit.parts[p]; }), rows = list.map(p => opt.far ? p.far : p.near), nv = rows.reduce((a, r) => a+r[1], 0), ni = rows.reduce((a, r) => a+r[3], 0);
  const S = kit.stride, from = bin.verts, idx = bin.index, verts = new Uint8Array(nv*S), out = new DataView(verts.buffer), index = new Uint32Array(ni);
  const grow = opt.height ? opt.height/(N[I.head][1]+.23*M[I.head][4]) : 1; let v = 0, k = 0; for (const j of N) for (let c = 0; c < 3; c++) j[c] *= grow;
  for (const [v0, vc, i0, ic] of rows) {
    verts.set(from.subarray(v0*S, (v0+vc)*S), v*S); for (let i = 0; i < ic; i++) index[k+i] = idx[i0+i]+v; k += ic;
    for (let i = 0; i < vc; i++, v++) {
      const o = v*S, x = out.getFloat32(o, true), y = out.getFloat32(o+4, true), z = out.getFloat32(o+8, true), nx = out.getInt8(o+12), ny = out.getInt8(o+13), nz = out.getInt8(o+14); let X = 0, Y = 0, Z = 0, a1 = 0, b1 = 0, c1 = 0;
      for (let q = 0; q < 4; q++) { const w = verts[o+24+q]/255; if (!w) continue; const b = verts[o+20+q], m = M[b], r = inv[b], j = J[b], t = N[b], dx = x-j[0], dy = y-j[1], dz = z-j[2]; X += w*(t[0]+grow*(m[0]*dx+m[1]*dy+m[2]*dz)); Y += w*(t[1]+grow*(m[3]*dx+m[4]*dy+m[5]*dz)); Z += w*(t[2]+grow*(m[6]*dx+m[7]*dy+m[8]*dz)); a1 += w*(r[0]*nx+r[1]*ny+r[2]*nz); b1 += w*(r[3]*nx+r[4]*ny+r[5]*nz); c1 += w*(r[6]*nx+r[7]*ny+r[8]*nz); }
      const l = 127/(hyp(a1, b1, c1) || 1); out.setFloat32(o, X, true); out.setFloat32(o+4, Y, true); out.setFloat32(o+8, Z, true); out.setInt8(o+12, Math.round(a1*l)); out.setInt8(o+13, Math.round(b1*l)); out.setInt8(o+14, Math.round(c1*l));
    }
  }
  const rnd = mulberry(((opt.seed ?? 1)*2654435761) >>> 0), pick = l => l[Math.floor(rnd()*l.length)], face = kit.parts[look.parts.head] ?? {}, hold = kit.parts[look.parts.hold] ?? {}, C = kit.colours, own = look.colours ?? {};
  const palette = kit.palette.map(p => { const auto = p.name === 'skin' ? face.skin : p.name === 'hair' && (face.age === 'old' || face.age === 'middle' && rnd() < .4) ? pick(C.grey) : C[p.name] && pick(C[p.name]), c = own[p.name] ?? auto ?? p.color; return { ...p, color: [...c] }; });
  const skin = palette[0].color; palette[kit.slots.indexOf('lips')].color = [skin[0]*.86, skin[1]*.60, skin[2]*.62];
  const def = { bones: kit.bones, parents: kit.parents, joints: N, props: [], helpers: {}, palette, height: N[I.head][1]+.23*M[I.head][4]*grow, triangles: ni/3, grip: hold.grip, carry: hold.carry, hold: hold.hold };
  return { def, verts, index, stride: S };
}
