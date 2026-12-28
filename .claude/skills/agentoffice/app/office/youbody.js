// How your own body moves: steps, arms, hands and gestures. No page access in here, so Node can test it.
//
// Nothing is a recorded clip. A foot is planted on the floor and stays exactly there until it takes the next step; hips, back and arms follow from that.
// Directions are the room's: y up. At yaw 0 the man looks along +z and his left hand is at +x.
import { clamp, damp, lerp, smooth, wrap } from '../engine/math.js';
const { sin, cos, abs, max, min, PI, hypot, sqrt, atan2, exp } = Math, TAU = PI*2, SIDES = ['L', 'R'], FINGERS = ['ind', 'mid', 'rin', 'pin'];

// ---------------- vectors and turns. Results live in a ring of ready-made arrays, so a frame leaves nothing to clean up. Copy with keep() what must last.
const ring = Array.from({ length: 2048 }, () => [0, 0, 0, 0]); let at = 0;
export const V = (x, y, z, w = 0) => { const o = ring[at = (at+1)&2047]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; return o; };
export const keep = (o, a, n = 3) => { for (let i = 0; i < n; i++) o[i] = a[i]; return o; };
export const add = (a, b) => V(a[0]+b[0], a[1]+b[1], a[2]+b[2]), sub = (a, b) => V(a[0]-b[0], a[1]-b[1], a[2]-b[2]), mul = (a, s) => V(a[0]*s, a[1]*s, a[2]*s), mad = (a, b, s) => V(a[0]+b[0]*s, a[1]+b[1]*s, a[2]+b[2]*s), dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a, b) => V(a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]), len = a => hypot(a[0], a[1], a[2]), norm = a => mul(a, 1/(len(a) || 1)), mix = (a, b, k) => V(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
export const qaxis = (a, r) => { const s = sin(r/2); return V(a[0]*s, a[1]*s, a[2]*s, cos(r/2)); }, qx = r => V(sin(r/2), 0, 0, cos(r/2)), qy = r => V(0, sin(r/2), 0, cos(r/2)), qz = r => V(0, 0, sin(r/2), cos(r/2)), qinv = q => V(-q[0], -q[1], -q[2], q[3]);
export const qmul = (a, b) => V(a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]);
export const qrot = (q, v) => { const x = 2*(q[1]*v[2]-q[2]*v[1]), y = 2*(q[2]*v[0]-q[0]*v[2]), z = 2*(q[0]*v[1]-q[1]*v[0]); return V(v[0]+q[3]*x+q[1]*z-q[2]*y, v[1]+q[3]*y+q[2]*x-q[0]*z, v[2]+q[3]*z+q[0]*y-q[1]*x); };
export const qmix = (a, b, k) => { const s = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3] < 0 ? -k : k, x = a[0]*(1-k)+b[0]*s, y = a[1]*(1-k)+b[1]*s, z = a[2]*(1-k)+b[2]*s, w = a[3]*(1-k)+b[3]*s, l = 1/(hypot(x, y, z, w) || 1); return V(x*l, y*l, z*l, w*l); };
const qbasis = (x, y, z) => { const t = x[0]+y[1]+z[2]; let s; if (t > 0) { s = sqrt(t+1)*2; return V((y[2]-z[1])/s, (z[0]-x[2])/s, (x[1]-y[0])/s, s/4); } if (x[0] > y[1] && x[0] > z[2]) { s = sqrt(1+x[0]-y[1]-z[2])*2; return V(s/4, (y[0]+x[1])/s, (z[0]+x[2])/s, (y[2]-z[1])/s); } if (y[1] > z[2]) { s = sqrt(1+y[1]-x[0]-z[2])*2; return V((y[0]+x[1])/s, s/4, (z[1]+y[2])/s, (z[0]-x[2])/s); } s = sqrt(1+z[2]-x[0]-y[1])*2; return V((z[0]+x[2])/s, (z[1]+y[2])/s, s/4, (x[1]-y[0])/s); };
const ease = x => { x = clamp(x); return x*x*x*(10-15*x+6*x*x); }, seg = (t, a, b) => ease((t-a)/(b-a)), frac = x => x-Math.floor(x), table = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x < X[i]) return lerp(Y[i-1], Y[i], (x-X[i-1])/(X[i]-X[i-1])); return Y.at(-1); };

// ---------------- steps
const SPEED = [0, .6, 1.3, 2.1, 2.7, 3.8, 5.2, 6.6];                                   // metres a second: strolling, walking, from about 2.4 a light jog, then running
const CADENCE = [1.3, 1.5, 1.85, 2.2, 2.5, 2.72, 2.95, 3.2], DUTY = [.70, .67, .62, .55, .42, .325, .28, .24];      // steps a second; the part of a cycle a foot spends on the floor
export const stepLength = v => max(.42, v/table(v, SPEED, CADENCE)), stride = v => PI/stepLength(v);                 // stride(v): what main.js counts footsteps with, radians a metre, one step every half turn

// ---------------- what the hands do. A pose for the right hand, seen from the eyes: [right, up, forward] of the wrist, where the fingers point, where the back of the hand
// looks, how far index, middle, ring, little finger and thumb are bent (1 a fist, below 0 stretched, a thumb below 0 stands off), and which way the elbow points. The left hand mirrors it.
const P = (p, d, u, c, pole = [.6, -1, -.2]) => [...p, ...d, ...u, ...c, ...pole], FLAT = [-.12, -.14, -.12, -.08, -.25], FIST = [1, 1, 1, 1, -1];
const five = [-.30, -.30, -.28, -.22, -.55];
// [first person, third person]
const POSE = {
  wave: [P([.200, -.100, .46], [-.06, .93, .34], [.05, .33, -.94], five, [.42, -1, -.05]), P([.40, .00, .13], [.10, 1, .05], [.04, .05, -1], five, [.8, -1, -.15])],
  thumb: [P([.115, -.125, .43], [-.50, .06, .86], [.86, .06, .50], FIST), P([.17, -.40, .37], [-.38, .10, .92], [.92, .06, .38], FIST)],
  thumbUp: [P([.105, -.075, .45], [-.50, .10, .86], [.86, .04, .50], FIST), P([.17, -.33, .42], [-.38, .12, .92], [.92, .06, .38], FIST)],
  fiveBack: [P([.17, -.10, .30], [.10, 1, -.10], [.02, -.10, -1], five, [.8, -1, -.2]), P([.28, .00, .16], [.12, 1, -.10], [.02, -.10, -1], five, [.9, -.8, -.3])],
  five: [P([.06, -.08, .50], [-.04, 1, .22], [0, .22, -1], five, [.7, -1, -.2]), P([.10, -.04, .48], [-.04, 1, .22], [0, .22, -1], five, [.8, -1, -.2])],
  calmUp: [P([.135, -.085, .42], [-.16, .34, 1], [.02, 1, -.34], FLAT, [1, -.6, -.2]), P([.21, -.34, .36], [-.12, .30, 1], [.05, 1, -.30], FLAT, [1, -.6, -.3])],
  calmDown: [P([.150, -.190, .43], [-.14, .02, 1], [.02, 1, -.02], FLAT, [1, -.6, -.2]), P([.22, -.53, .37], [-.10, -.02, 1], [.05, 1, .02], FLAT, [1, -.6, -.3])],
  pointBack: [P([.19, -.20, .34], [-.10, .10, 1], [.45, .89, 0], [-.3, .95, 1, 1, .7]), P([.21, -.36, .26], [-.10, .12, 1], [.45, .89, 0], [-.3, .95, 1, 1, .7])],
  point: [P([.185, -.145, .53], [-.10, .14, 1], [.30, .95, 0], [-.50, .98, 1, 1, .8], [1, -.6, 0]), P([.13, -.22, .50], [-.08, .06, 1], [.16, .99, 0], [-.50, .98, 1, 1, .8])],
  clapOpen: [P([.145, -.155, .37], [-.20, .62, .76], [.96, .06, .20], FLAT, [1, -.8, -.2]), P([.15, -.42, .32], [-.16, .52, .84], [.97, .06, .16], FLAT, [1, -.8, -.3])],
  clap: [P([.021, -.140, .38], [-.015, .62, .78], [.985, .03, .06], FLAT, [1, -.8, -.2]), P([.021, -.405, .33], [-.012, .52, .85], [.985, .03, .05], FLAT, [1, -.8, -.3])],
  knockUp: [P([.11, -.15, .40], [-.12, .10, 1], [.12, 1, -.08], [1, 1, 1, 1, .5]), P([.15, -.44, .36], [-.12, .10, 1], [.12, 1, -.08], [1, 1, 1, 1, .5])],
  knock: [P([.11, -.225, .42], [-.12, -.45, .9], [.12, .9, .45], [1, 1, 1, 1, .5]), P([.15, -.55, .38], [-.12, -.45, .9], [.12, .9, .45], [1, 1, 1, 1, .5])],
  patUp: [P([.09, -.07, .42], [-.14, .12, 1], [.05, 1, -.12], [.05, .04, .06, .10, -.2]), P([.14, -.14, .40], [-.14, .12, 1], [.05, 1, -.12], [.05, .04, .06, .10, -.2])],
  pat: [P([.08, -.15, .52], [-.14, -.12, 1], [.05, 1, .12], [.14, .14, .16, .20, -.1]), P([.10, -.28, .50], [-.14, -.12, 1], [.05, 1, .12], [.14, .14, .16, .20, -.1])],
  cup: [P([.145, -.150, .40], [-.40, .05, .92], [.90, .10, .40], [.40, .42, .44, .48, .10]), P([.19, -.42, .34], [-.34, .04, .94], [.92, .08, .34], [.40, .42, .44, .48, .10])],
  cupGive: [P([.075, -.135, .53], [-.24, .04, .97], [.95, .10, .24], [.40, .42, .44, .48, .10]), P([.10, -.38, .50], [-.22, .04, .97], [.96, .10, .22], [.40, .42, .44, .48, .10])],
  cupGone: [P([.09, -.17, .47], [-.20, .08, .97], [.85, .50, .18], [.05, .06, .10, .16, -.35]), P([.12, -.40, .42], [-.18, .06, .97], [.85, .50, .18], [.05, .06, .10, .16, -.35])],
  tablet: [P([.145, -.285, .36], [.30, .42, .84], [.52, -.78, .30], [.10, .12, .16, .22, -.05], [1, -.8, -.2]), P([.125, -.44, .30], [.26, .30, .90], [.55, -.80, .20], [.10, .12, .16, .22, -.05], [1, -.8, -.3])],
};
// name: { keys for the right hand (and the left): [seconds, pose], out: when the hands go down again, end, peak: the moment that counts }
export const GESTURES = {
  wave: { R: [[.38, 'wave'], [1.45, 'wave']], out: 1.40, end: 1.95, peak: .50, smile: .7 },
  thumbs: { R: [[.34, 'thumb'], [.52, 'thumbUp'], [.70, 'thumb'], [1.1, 'thumb']], out: 1.15, end: 1.65, peak: .52, smile: .6 },
  highfive: { R: [[.32, 'fiveBack'], [.52, 'five'], [.60, 'five'], [.80, 'fiveBack']], out: .78, end: 1.35, peak: .52, smile: .9, touch: 'palm', reach: .60 },
  pat: { R: [[.30, 'patUp'], [.46, 'pat'], [.60, 'patUp'], [.74, 'pat'], [.98, 'pat']], out: 1.00, end: 1.60, peak: .46, smile: .5, touch: 'shoulder', reach: .50 },
  coffee: { R: [[.42, 'cup'], [.60, 'cup'], [1.02, 'cupGive'], [1.20, 'cupGive'], [1.42, 'cupGone']], out: 1.36, end: 1.95, peak: 1.06, smile: .6, touch: 'cup', reach: .62, prop: 'cup', until: 1.10 },
  slow: { R: [[.36, 'calmUp'], [.74, 'calmDown'], [1.02, 'calmUp'], [1.44, 'calmDown']], both: true, out: 1.50, end: 2.05, peak: .74, smile: .2 },
  point: { R: [[.26, 'pointBack'], [.46, 'point'], [1.0, 'point']], out: 1.05, end: 1.55, peak: .46, smile: .1 },
  clap: { R: [[.30, 'clapOpen'], [.40, 'clap'], [.52, 'clapOpen'], [.62, 'clap'], [.74, 'clapOpen'], [.84, 'clap'], [.96, 'clapOpen'], [1.06, 'clap'], [1.18, 'clapOpen']], both: true, out: 1.16, end: 1.65, peak: .40, smile: .8, sound: [.40, .62, .84, 1.06] },
  knock: { R: [[.30, 'knockUp'], [.40, 'knock'], [.51, 'knockUp'], [.61, 'knock'], [.72, 'knockUp'], [.82, 'knock'], [.95, 'knockUp']], out: .95, end: 1.45, peak: .40, smile: .1, touch: 'desk', reach: .46, sound: [.40, .61, .82] },
};
const PALM = .088, SKIN = .016;                                                        // from the wrist to the middle of the palm, and half as thick as a hand

export class Body {
  // d: assets/people/you.json
  constructor(d) {
    const J = d.man.joints, n = d.bones.length, B = this.B = Object.fromEntries(d.bones.map((b, i) => [b, i])); this.rest = J; this.parent = d.parent; this.names = d.bones; this.bones = new Float32Array(n*16);
    this.P = J.map(p => [...p]); this.Q = J.map(() => [0, 0, 0, 1]); this.T = J.map(() => [0, 0, 0, 1]);                // where every joint is, how it is turned in the room, and against its parent
    const limb = (i, j, k, u) => { const r1 = norm(sub(J[j], J[i])), r2 = norm(sub(J[k], J[j])), n0 = norm(cross(r1, u)), n1 = norm(mad(n0, r2, -dot(n0, r2))); return { i, j, k, l1: len(sub(J[j], J[i])), l2: len(sub(J[k], J[j])), a: keep([0, 0, 0, 0], qinv(qbasis(r1, cross(n0, r1), n0)), 4), b: keep([0, 0, 0, 0], qinv(qbasis(r2, cross(n1, r2), n1)), 4), along: keep([0, 0, 0], r2) }; };
    this.arm = {}; this.leg = {}; this.hand = {}; this.feet = []; this.tipsAt = [0, 0, 0];
    for (const [k, s] of SIDES.entries()) { const [t0, b0, f0] = d.hand[s], sg = 1-2*k; this.arm[s] = limb(B['arm'+s], B['fore'+s], B['hand'+s], V(0, 0, 1)); this.leg[s] = limb(B['thigh'+s], B['shin'+s], B['foot'+s], V(0, 0, -1));
      const x = keep([0, 0, 0], cross(b0, f0)), th = norm(sub(J[B['thu3'+s]], J[B['thu2'+s]]));
      this.hand[s] = { sg, inv: keep([0, 0, 0, 0], qinv(qbasis(x, b0, f0)), 4), bend: x, back: [...b0], f0: [...f0], oppose: keep([0, 0, 0], norm(cross(t0, mul(b0, -1)))), close: keep([0, 0, 0], norm(cross(t0, f0))), fold: keep([0, 0, 0], norm(cross(th, add(add(mul(t0, -.75), mul(b0, -.40)), mul(f0, .15))))),
        c: [.3, .34, .38, .42, .1], p: [0, 0, 0], q: [0, 0, 0, 1], pole: [0, -1, 0], dp: [0, 0, 0], dq: [0, 0, 0, 1], dc: [0, 0, 0, 0, 0], dk: 0, w: 0, fl: Array.from({ length: 3 }, () => [0, 0, 0]), ids: FINGERS.map(f => [1, 2, 3].map(i => B[f+i+s])), thumb: [1, 2, 3].map(i => B['thu'+i+s]), pose: new Float64Array(17) };
      this.feet.push({ s, sg, on: true, f: [0, 0], yaw: 0, from: [0, 0], y0: 0, u: 1, th: 0, th0: 0, lift: 0, q: [0, 0, 0, 1], a: [0, 0, 0], free: false }); }
    this.ankle = J[B.footL][1]; this.ball = [0, J[B.toeL][1]-this.ankle, J[B.toeL][2]-J[B.footL][2]];
    Object.assign(this, { x: 0, z: 0, yaw: 0, yawV: 0, vx: 0, vz: 0, v: 0, acc: 0, t: 3, still: 0, going: false, turning: false, drop: 0, ph: 0, bobWas: 0, sway: 0, fresh: true, headY: 0, headP: 0, chestY: 0, chestP: 0, lean: 0, leanTo: 0, breath: 0, g: null, held: null, heldK: 0, blinkIn: 2, lids: .22, smile: .18, eyeY: 0, eyeP: 0, steps: 0, run: 0, offX: 0, offZ: 0, F: { o: [0, 0, 0], q: [0, 0, 0, 1], sx: 1, sy: 1 }, reachOff: 0 });
  }
  // Stands you somewhere at once
  put(x, z, yaw) { Object.assign(this, { x, z, yaw, yawV: 0, vx: 0, vz: 0, v: 0, acc: 0, fresh: false, going: false, turning: false }); for (const f of this.feet) { const h = this.home(f); f.on = true; f.f[0] = h[0]; f.f[1] = h[2]; f.yaw = yaw+f.sg*.13; f.th = f.lift = 0; f.u = 1; } }
  home(f, wide = .108) { const c = cos(this.yaw), s = sin(this.yaw), x = f.sg*wide, z = -.030+f.sg*.022; return V(this.x+x*c+z*s, 0, this.z-x*s+z*c); }

  // ---------------- a gesture: its hands move from wherever they are now, so any of them can break off any other
  start(name, o = {}) { const def = GESTURES[name]; if (!def) return null; this.loosen(); return this.g = { name, def, t: 0, heard: 0, ...o }; }
  loosen() { for (const s of SIDES) this.hand[s].dk = -1; }                                      // -1: take the distance between the hand and where the new movement wants it, and let it melt away
  hold(name) { if (this.held === name) return; if (name) this.heldName = name; this.held = name; }

  // ---------------- one frame
  // I: x, z where you stand; yaw, pitch where you look; fp first person; eye [x, y, z] your eyes in first person; bob the step counter from main.js; low how far the eyes are below standing height;
  // face: turn the body this way (or null); look: a place to look at (or null); sx, sy: how much narrower the picture is than usual; reach: { p, w } a place for the right hand
  step(dt, I) {
    dt = max(dt, 1e-4); this.t += dt; const { B, feet } = this; let dx = I.x-this.x, dz = I.z-this.z; if (this.fresh || hypot(dx, dz) > 1.4) { this.put(I.x, I.z, I.fp ? I.yaw : I.face ?? I.yaw); dx = dz = 0; this.bobWas = I.bob; }
    this.x = I.x; this.z = I.z; const k = 1-exp(-15*dt), was = this.v; this.vx += (dx/dt-this.vx)*k; this.vz += (dz/dt-this.vz)*k; const v = this.v = hypot(this.vx, this.vz); this.acc = damp(this.acc, (v-was)/dt, 7, dt); const fast = this.run = damp(this.run, smooth(2.05, 2.9, v), 10, dt), amp = clamp(v/1.1), dir = atan2(this.vx, this.vz); this.still = v < .15 ? this.still+dt : 0;

    // which way the body turns
    let want = this.yaw; const off = wrap(I.yaw-this.yaw);
    if (I.face !== null && I.face !== undefined) want = I.face;
    else if (v > .3) { if (I.fp) { let s = wrap(dir-I.yaw); if (abs(s) > PI/2+.1) s = wrap(s+PI); want = I.yaw+s*.45; } else want = dir; this.turning = false; }
    else { if (abs(off) > (I.fp ? .75 : 1.15) && this.still > (I.fp ? 0 : .3)) this.turning = true; if (abs(off) < .06) this.turning = false; if (this.turning) want = I.yaw; }
    const w = v > .3 ? 10 : 6.5, e = wrap(this.yaw-want), j = this.yawV+w*e, kk = exp(-w*dt), nv = clamp((this.yawV-w*j*dt)*kk, -9, 9), ne = (e+j*dt)*kk; this.yaw = wrap(this.yaw+clamp(ne-e, -9*dt, 9*dt)); this.yawV = nv; const cy = cos(this.yaw), sy = sin(this.yaw);

    this.walk(dt, I, v, dir);

    // ---------------- hips, back and head
    const ph = this.ph, duty = this.duty, t = this.t, low = I.low ?? 0, br = sin(t*1.55), idle = 1-amp, shift = sin(t*.43)*.7+sin(t*.27+1)*.5, A = 2*TAU*(ph-duty/2);
    const bob = amp*(1-fast)*.017*cos(A)-fast*.030*cos(A), dipTo = table(v, SPEED, [.004, .014, .024, .040, .056, .070, .088, .104]); this.dip = damp(this.dip ?? 0, dipTo, 9, dt);
    const sway = amp*lerp(.022, .007, fast)*cos(TAU*(ph-duty/2))+idle*.017*shift, fw = this.vx*sy+this.vz*cy, side = this.vx*cy-this.vz*sy;
    this.lean = damp(this.lean, table(v, SPEED, [0, .012, .025, .045, .070, .100, .135, .165])*clamp(fw/max(v, .1), -.5, 1)+clamp(this.acc*.012, -.10, .10), 7, dt); this.leanTo = damp(this.leanTo, I.stoop ?? 0, 8, dt);
    const lean = this.lean+this.leanTo+low*.35, tilt = clamp(-this.yawV*v*.012, -.12, .12), py = -(lerp(.10, .15, fast))*amp*cos(TAU*ph), roll = amp*.035*cos(TAU*(ph-duty/2))+idle*.020*shift, root = this.P[B.pelvis], rest = this.rest;
    let hy = rest[B.pelvis][1]-this.dip+bob-low*.80; this.chestY = I.fp ? wrap(I.yaw-this.yaw) : damp(this.chestY, clamp(wrap(I.yaw-this.yaw), -.9, .9)*.30*idle, 5, dt); const twist = clamp(this.chestY, -1.2, 1.2);
    keep(this.T[B.pelvis], qmul(qy(py+twist*.25), qmul(qz(-roll), qx(lean*.35))), 4); keep(this.T[B.spine], qmul(qy(-py*.6+twist*.35), qmul(qz(roll*.7+tilt*.5), qx(lean*.35+low*.25))), 4); keep(this.T[B.chest], qmul(qy(-py*1.1+twist*.40), qmul(qz(roll*.5+tilt*.5), qx(lean*.30+low*.25-.012-.010*br))), 4);
    this.place(I, sway, hy, cy, sy); const at = [root[0], root[2]]; this.spine();
    if (I.fp) { this.headTo(dt, I, twist, 1); this.spine(); const c = I.eye, h = this.eyes(), back = .035+.10*smooth(.25, 1.0, -I.pitch); root[0] += c[0]-h[0]-sin(I.yaw)*back; root[2] += c[2]-h[2]-cos(I.yaw)*back; root[1] += clamp(c[1]-h[1], -.5, lerp(.10, .015, amp)); this.spine(); }
    else this.headTo(dt, I, twist, 0);
    this.offX = damp(this.offX, I.fp ? amp*(root[0]-at[0]) : 0, 9, dt); this.offZ = damp(this.offZ, I.fp ? amp*(root[2]-at[1]) : 0, 9, dt);   // hung from your eyes the hips are further back: the feet walk under the hips

    // ---------------- legs: the feet are where they are, the hips come down as far as the legs need
    let top = 9; for (const f of feet) { this.foot(f); const L = this.leg[f.s], hip = this.fk(L.i), R = (L.l1+L.l2)*(f.on ? .996 : .999), h = min(hypot(hip[0]-f.a[0], hip[2]-f.a[2]), R*.995), y = f.a[1]+sqrt(R*R-h*h); const g = y-hip[1]; top = min(top, f.on ? g : min(g, 0)*smooth(.55, 1, f.u)); }
    this.drop = max(top < 0 ? min(this.drop*exp(-10*dt), top) : this.drop*exp(-10*dt), this.drop-1.6*dt); if (this.drop < -.0002) { root[1] += max(this.drop, -.20); this.spine(); }
    for (const f of feet) { const L = this.leg[f.s], yw = f.yaw+wrap(this.yaw-f.yaw)*.45; this.fk(L.i); this.solve(L, f.a, V(sin(yw)+f.sg*.10*cos(yw), .05, cos(yw)-f.sg*.10*sin(yw)), .9995); keep(this.Q[L.k], f.q, 4); keep(this.T[B['toe'+f.s]], qx(f.th > 0 ? -f.th*(f.on ? .92 : .35) : 0), 4); this.fk(B['toe'+f.s]); }

    // ---------------- arms
    this.frame(I); this.gesture(dt, I); for (let i = 0; i < 2; i++) this.reach(SIDES[i], 1-2*i, dt, I, v, amp, fast, lean);
    this.face(dt, I); this.write(); return this;
  }
  place(I, sway, hy, cy, sy) { const r = this.P[this.B.pelvis], z = this.rest[this.B.pelvis][2]-this.lean*.10; r[0] = this.x+sway*cy+z*sy; r[1] = hy; r[2] = this.z-sway*sy+z*cy; keep(this.P[this.B.root], V(this.x, 0, this.z)); keep(this.Q[this.B.root], qy(this.yaw), 4); }
  fk(i) { const p = this.parent[i], P = this.P, r = this.rest; keep(this.Q[i], qmul(this.Q[p], this.T[i]), 4); return keep(P[i], add(P[p], qrot(this.Q[p], sub(r[i], r[p])))); }
  spine() { const B = this.B, r = this.P[B.pelvis], x = r[0], y = r[1], z = r[2]; this.fk(B.pelvis); r[0] = x; r[1] = y; r[2] = z; for (const b of ['spine', 'chest', 'neck', 'head']) this.fk(B[b]); }
  eyes() { return add(this.P[this.B.head], qrot(this.Q[this.B.head], V(0, .072, .100))); }
  // The head looks where you look, or at whoever is in front of you, and stays level while the body moves
  headTo(dt, I, twist, fp) { const B = this.B, c = this.Q[B.chest], f = qrot(c, V(0, 0, 1)), cy = atan2(f[0], f[2]), cp = Math.asin(clamp(f[1], -1, 1)); let ty = I.yaw, tp = I.pitch; if (I.look && !fp) { const e = this.eyes(), d = sub(I.look, e); ty = atan2(d[0], d[2]); tp = atan2(d[1], hypot(d[0], d[2])); }
    const y = clamp(wrap(ty-cy), -1.15, 1.15), p = clamp(tp, -.55, .45)*(fp ? .7 : 1); this.headY = fp ? y : damp(this.headY, abs(wrap(ty-cy)) > 2.5 ? 0 : y, 7, dt); this.headP = fp ? p : damp(this.headP, p, 7, dt); keep(this.T[B.neck], qmul(qy(this.headY*.42), qx((cp-this.headP)*.45)), 4); keep(this.T[B.head], qmul(qy(this.headY*.58), qx((cp-this.headP)*.55)), 4); }

  // ---------------- feet
  walk(dt, I, v, dir) {
    const feet = this.feet, was = this.ph, go = this.going ? v > .16 : v > .30; let bob = I.bob;
    if (go && !this.going) { const s = sin(dir), c = cos(dir), a = feet.map(f => (f.f[0]-this.x)*s+(f.f[1]-this.z)*c), i = feet[0].on && feet[1].on ? (a[0] < a[1] ? 0 : 1) : feet[0].on ? 1 : 0; bob = I.setBob(TAU*frac(table(v, SPEED, DUTY)-i*.5+1)); this.bobWas = bob; for (const f of feet) if (!f.on) { f.u = 0; keep(f.from, f.f, 2); f.y0 = f.yaw; f.th0 = f.th; } }      // the foot that is further back steps first
    this.going = go; this.duty = table(v, SPEED, DUTY); const dp = clamp((bob-this.bobWas)/TAU, 0, .25); this.bobWas = bob; this.ph = frac(bob/TAU); const { duty } = this, freq = max(table(v, SPEED, CADENCE)/2, dp/dt*.6, .4), sx = sin(dir), sz = cos(dir), cy = cos(this.yaw), sy = sin(this.yaw), wide = lerp(.108, table(v, SPEED, [.10, .085, .070, .060, .050, .042, .036, .030]), clamp(v/.8)), fast = this.run; void was;
    for (const [i, f] of feet.entries()) { const o = feet[1-i], before = f.on ? 0 : f.ph ?? 0, ph = f.ph = frac(this.ph+i*.5), hx = this.x+this.offX+f.sg*wide*cy-.030*sy, hz = this.z+this.offZ-f.sg*wide*sy-.030*cy;
      if (f.on) { const far = hypot(f.f[0]-hx, f.f[1]-hz), turn = abs(wrap(f.yaw-f.sg*.13-this.yaw)), h = this.home(f), err = hypot(f.f[0]-h[0], f.f[1]-h[2])+turn*.22;
        if (go ? (ph >= duty && ph < .90) || (far > .72 && (o.on || fast > .5 || o.u > .5 || far > .84)) : o.on && err > (this.still > .12 ? .055 : .13) && err >= hypot(o.f[0]-this.home(o)[0], o.f[1]-this.home(o)[2])) { f.on = false; f.u = 0; keep(f.from, f.f, 2); f.y0 = f.yaw; f.th0 = f.th; f.size = err; } }
      if (!f.on) {
        const near = 1-f.u, late = go && before >= duty*.8 && ph < duty*.8, rem = go ? (ph >= duty*.8 ? 1-ph : .3) : 0; f.u = go ? min(1, f.u+(late || ph < duty*.5 && f.u > .5 ? 1 : near*dp/max(rem+dp, 1e-3)+(dp ? 0 : dt/.3))) : min(1, f.u+dt/(.24+.12*clamp((f.size ?? .2)/.3)));
        const tau = go ? (late ? -ph : ph >= duty*.8 ? 1-ph : (1-f.u)*.3)/freq : (1-f.u)*.3, ahead = go ? min(v*duty/freq*lerp(.40, .36, fast), .46) : 0, tx = hx+this.vx*tau+sx*ahead, tz = hz+this.vz*tau+sz*ahead, h = go ? null : this.home(f), gx = go ? tx : h[0]+this.vx*tau, gz = go ? tz : h[2]+this.vz*tau, m = go ? lerp((ease(f.u)+smooth(0, 1, f.u))*.5, f.u-.095*sin(TAU*f.u), fast) : ease(f.u);
        f.f[0] = lerp(f.from[0], gx, m); f.f[1] = lerp(f.from[1], gz, m); f.yaw = f.y0+wrap(this.yaw+this.yawV*tau*.5+f.sg*(go ? .07 : .13)-f.y0)*m;
        const high = go ? lerp(.040, table(v, SPEED, [.03, .03, .035, .05, .10, .17, .25, .32]), clamp(v/1.2)) : .035+.05*clamp((f.size ?? 0)/.4); f.lift = high*sin(PI*Math.pow(f.u, lerp(.9, .72, fast)))**1.15;
        const land = go ? lerp(-.26, -.03, fast)*clamp(v/1.2) : 0, peak = go ? lerp(.95, 1.25, fast)*clamp(v/1.6, .3, 1) : .18, u = f.u; f.th = u < .22 ? lerp(f.th0, peak, smooth(0, .22, u)) : u < .80 ? lerp(peak, land-.05, smooth(.22, .80, u)) : lerp(land-.05, land, smooth(.8, 1, u));
        if (f.u >= 1) { f.on = true; f.lift = 0; f.f[0] = gx; f.f[1] = gz; this.steps++; } }
      else { const p = ph/duty, land = lerp(-.26, -.03, fast)*clamp(v/1.2), rise = lerp(.44, .38, fast), push = lerp(.92, 1.10, fast)*clamp(v/1.5, .25, 1), th = go && ph < duty+.02 ? (p < .20 ? land*(1-smooth(0, .20, p)) : p > rise ? push*Math.pow(clamp((p-rise)/(1-rise)), 1.35) : 0) : go ? f.th : 0; f.th = damp(f.th, th, go ? 45 : 12, dt); f.lift = 0; } }
  }
  // Where the ankle is: a flat foot on its place, heel up over the ball of the foot, or toes up over the heel
  foot(f) { const y = f.yaw, th = f.th, c = cos(y), s = sin(y), H = this.ankle, [, by, bz] = this.ball, ct = cos(th), st = sin(th); let up, fw; if (th >= 0) { up = H+by+(-by)*ct+bz*st; fw = bz+(-by)*st-bz*ct; } else { const hz = .045; up = H*ct-hz*st; fw = -hz+H*st+hz*ct; } keep(f.a, V(f.f[0]+fw*s, up+f.lift, f.f[1]+fw*c)); keep(f.q, qmul(qy(y), qx(th)), 4); }

  // ---------------- two bones that reach for a place. pole: where the knee or the elbow points
  solve(L, to, pole, far = .9985) { const S = this.P[L.i], d0 = sub(to, S), l = clamp(len(d0), abs(L.l1-L.l2)+.02, (L.l1+L.l2)*far), d = norm(d0), p = norm(mad(pole, d, -dot(pole, d))), ca = clamp((L.l1*L.l1+l*l-L.l2*L.l2)/(2*L.l1*l), -1, 1), sa = sqrt(1-ca*ca), E = add(S, add(mul(d, L.l1*ca), mul(p, L.l1*sa))), W = mad(S, d, l), a1 = mul(sub(E, S), 1/L.l1), a2 = mul(sub(W, E), 1/L.l2), n = norm(cross(d, mul(p, -1)));
    keep(this.Q[L.i], qmul(qbasis(a1, cross(n, a1), n), L.a), 4); keep(this.Q[L.j], qmul(qbasis(a2, cross(n, a2), n), L.b), 4); keep(this.P[L.j], E); keep(this.P[L.k], W); return W; }

  // ---------------- hands
  // The place gestures are measured from: your eyes in first person, eye height above the feet in third
  frame(I) { const F = this.F; if (I.fp) { keep(F.o, I.eye); keep(F.q, qmul(qy(I.yaw), qx(-clamp(I.pitch, -.75, .60)*.9)), 4); F.sx = I.sx ?? 1; F.sy = I.sy ?? 1; } else { const c = this.P[this.B.chest], q = this.Q[this.B.chest], f = qrot(q, V(0, 0, 1)); keep(F.o, add(c, qrot(q, V(0, 1.64-this.rest[this.B.chest][1], .036)))); keep(F.q, qy(atan2(f[0], f[2])), 4); F.sx = F.sy = 1; } }
  dir(sg, x, y, z) { return qrot(this.F.q, V(-x*sg, y, z)); }                                     // sg 1: the right hand's [right, up, forward], sg -1: mirrored
  turned(s, d, u) { const h = this.hand[s], f = norm(d), x = norm(cross(u, f)), b = cross(f, x); return qmul(qbasis(x, b, f), h.inv); }
  gesture(dt, I) {
    const g = this.g; for (const s of SIDES) this.hand[s].w = 0; this.heldK = damp(this.heldK, this.held ? 1 : 0, 8, dt);
    if (this.heldK > .01 && this.heldName === 'tablet') for (const s of SIDES) { const p = POSE.tablet[I.fp ? 0 : 1], h = this.hand[s]; for (let i = 0; i < 17; i++) h.pose[i] = p[i]; h.w = this.heldK; }
    if (!g) return; const was = g.t; g.t += dt; const { def, t } = g, K = def.R, w = seg(t, 0, K[0][0])*(1-seg(t, def.out, def.end)), v = I.fp ? 0 : 1;
    let i = 0; while (i < K.length-1 && t > K[i+1][0]) i++; const a = POSE[K[i][1]][v], b = POSE[K[min(i+1, K.length-1)][1]][v], q = i < K.length-1 ? seg(t, K[i][0], K[i+1][0]) : 0;
    for (const s of def.both ? SIDES : ['R']) { const h = this.hand[s], late = s === 'L' ? .02 : 0; for (let n = 0; n < 17; n++) h.pose[n] = lerp(a[n], b[n], late ? clamp(q*1.02-late) : q); h.w = max(h.w*(1-w), w); }
    const r = this.hand.R; if (g.name === 'wave') { const e = seg(t, .22, .5)*(1-seg(t, 1.25, 1.55)), s = sin((t-.30)*TAU*2.15), l = sin((t-.36)*TAU*2.15); r.pose[3] += .34*s*e; r.pose[0] += .040*s*e; r.pose[1] -= .012*abs(s)*e; for (let n = 9; n < 13; n++) r.pose[n] += .10*l*e*(n-8)/4; }
    if (def.sound) while (g.heard < def.sound.length && t >= def.sound[g.heard]) { g.heard++; g.on?.('sound', g.heard); }
    if (was < def.peak && t >= def.peak) { g.done = true; g.on?.('peak'); } if (def.until && was < def.until && t >= def.until) g.on?.('gave'); if (t >= def.end) { this.g = null; g.on?.('end'); }
  }
  reach(s, sg, dt, I, v, amp, fast, lean) {
    const B = this.B, h = this.hand[s], A = this.arm[s], F = this.F, t = this.t, g = this.g, G = -sg, clav = B['clav'+s];           // G: 1 for the right hand, whose poses are written down
    // hanging and swinging: opposite the leg on the same side, elbows bent the more the quicker you go
    const c = cos(TAU*(this.ph+.03))*sg*-1, late = cos(TAU*(this.ph-.03))*sg*-1, S = table(v, SPEED, [0, .18, .40, .50, .54, .58, .72, .86])*amp, al = c*S-lerp(.02, .20, fast)+.02*sin(t*.9+sg)*(1-amp), be = lerp(.20+.10*amp, 1.45, fast)+late*lerp(.13*amp, .22, fast), ab = lerp(.13, .17, fast)+.010*sin(t*1.55), q = qmul(qy(atan2(...this.ahead())), qx(lean*.35));
    // the shoulder itself takes part when the hand goes up or forward
    const pose = h.pose, low = I.fp && F.sx < .7 && g?.name === 'point' ? 1 : 0, W0 = h.w > 0 ? add(F.o, this.dir(G, pose[0]*F.sx+low*.05, pose[1]*F.sy-low*.05, pose[2])) : null; keep(this.T[clav], V(0, 0, 0, 1), 4); this.fk(clav); let sh = this.fk(A.i); let rise = 0, fwd = 0; if (W0) { const d = sub(g?.aim && s === 'R' ? mix(W0, g.aim, g.aimK ?? 0) : W0, sh); rise = clamp((d[1]+.10)/.45, 0, 1)*h.w; fwd = clamp((hypot(d[0], d[2])-.30)/.25, 0, 1)*h.w; }
    keep(this.T[clav], qmul(qz(sg*(.006*sin(t*1.55)+.30*rise)), qy(-sg*(.26*fwd+.10*late*fast*.6))), 4); this.fk(clav); sh = this.fk(A.i);
    const up = qrot(q, V(sg*sin(ab), -cos(ab)*cos(al), sin(al)*cos(ab))), inw = lerp(.10, .34, fast), a2 = qrot(q, norm(V(sg*(sin(ab)*.6-inw*sin(be)*.8), -cos(al+be), sin(al+be)))), E = mad(sh, up, A.l1), W = mad(E, a2, A.l2), hd = norm(add(a2, mul(up, .15*(1-fast)))), hu = qrot(q, norm(V(sg*lerp(.93, .80, fast), lerp(.05, .55, fast), lerp(.36, -.10, fast)))), pole = sub(E, mad(sh, sub(W, sh), .5)), qh = this.turned(s, hd, hu);
    let p = W, r = qh, el = pole, w = h.w; const curl = lerp(.26, .52, fast);
    if (w > 0) {
      let d = this.dir(G, pose[3], pose[4], pose[5]); const u = this.dir(G, pose[6], pose[7], pose[8]); if (g?.toward && s === 'R') { const w0 = norm(sub(g.toward, W0)), k = dot(w0, norm(d)); if (k > .35) d = mix(norm(d), w0, smooth(.35, .6, k)*smooth(.10, .40, g.t)); } let q1 = this.turned(s, d, u), p1 = W0; const ac = s === 'R' && g?.aim ? g.aimK ?? 0 : 0;
      if (ac > 0) p1 = mix(p1, this.touch(g, s, q1), ac);
      p = mix(p, p1, w); const arc = sin(PI*w); p = add(p, mul(this.dir(G, .05, -.01, .06), arc*.8)); r = qmix(r, q1, w); el = add(mul(norm(el), 1-w), mul(this.dir(G, pose[14], pose[15], pose[16]), w)); }
    // whatever the hand was doing before melts into it
    if (h.dk === -1) { keep(h.dp, sub(h.p, p)); keep(h.dq, qmul(h.q, qinv(r)), 4); for (let i = 0; i < 5; i++) h.dc[i] = h.c[i]-this.bend(h, i, w, curl); h.dk = len(h.dp) < 1.2 ? 1 : 0; }
    if (h.dk > 0) { h.dk = max(0, h.dk-dt/.30); const m = ease(h.dk); p = mad(p, h.dp, m); r = qmul(qmix(V(0, 0, 0, 1), h.dq, m), r); for (let i = 0; i < 5; i++) h.c[i] = this.bend(h, i, w, curl)+h.dc[i]*m; } else for (let i = 0; i < 5; i++) h.c[i] = this.bend(h, i, w, curl);
    keep(h.p, p); keep(h.q, r, 4); this.solve(A, p, el, .997);
    // the turn of the wrist goes through the forearm, not all of it in the joint
    const hi = A.k, tw = B['twi'+s], rel = qmul(qinv(this.Q[A.j]), r), a = 2*atan2(dot(rel, A.along), rel[3]), an = wrap(a); keep(this.T[tw], qaxis(A.along, an*.62), 4); this.fk(tw); keep(this.Q[hi], r, 4);
    for (let f = 0; f < 4; f++) { const c1 = h.c[f], o = c1 < 0, sp = (f-1.35)*(o ? .105*min(1, -c1*3) : -.03*c1)*sg; for (let i = 0; i < 3; i++) { const id = h.ids[f][i], bend = qaxis(h.bend, c1*(o ? [.55, .45, .35][i] : [1.32, 1.62, 1.02][i])); keep(this.T[id], i ? bend : qmul(qaxis(h.back, sp), bend), 4); this.fk(id); } }
    const th = h.c[4], open = min(0, th), shut = max(0, th); keep(this.T[h.thumb[0]], qmul(qaxis(h.close, open*.62+shut*.15), qaxis(h.oppose, shut*.55+open*.10)), 4); keep(this.T[h.thumb[1]], qaxis(h.fold, shut*.70+open*.16), 4); keep(this.T[h.thumb[2]], qaxis(h.fold, shut*.95+open*.30), 4); for (const id of h.thumb) this.fk(id);
  }
  ahead() { const f = qrot(this.Q[this.B.chest], V(0, 0, 1)); return [f[0], f[2]]; }
  bend(h, i, w, curl) { const own = i === 4 ? .12 : curl+i*.045+.02*sin(this.t*.8+i*1.3+h.sg); return lerp(own, h.pose[9+i], w > 0 ? clamp(w*1.25-.05*i) : 0); }
  // The wrist's place so that the palm (or the cup, or the knuckles) meets g.aim
  touch(g, s, q) { const h = this.hand[s], f = qrot(q, h.f0), b = qrot(q, h.back); if (g.def.touch === 'desk') return mad(mad(g.aim, f, -.075), b, -.030); if (g.def.touch === 'cup') return mad(mad(g.aim, f, -.085), b, .046); return mad(mad(g.aim, f, -PALM), b, SKIN); }
  // Where something held in the hand sits: its middle, and how the hand is turned
  grip(s = 'R', out = .046, along = .085) { const h = this.hand[s], q = this.Q[this.arm[s].k]; return mad(mad(this.P[this.arm[s].k], qrot(q, h.f0), along), qrot(q, h.back), -out); }

  // ---------------- blinking, eyes and a small smile
  face(dt, I) { this.blinkIn -= dt; if (this.blinkIn < 0) { this.blinkT = 0; this.blinkIn = 2+3.5*frac(sin(this.t*91)*437); } if (this.blinkT !== undefined) { this.blinkT += dt; const x = this.blinkT/.16; this.lids = .22+.78*(x < .4 ? smooth(0, .4, x) : 1-smooth(.4, 1, x)); if (x > 1) { this.blinkT = undefined; this.lids = .22; } } this.smile = damp(this.smile, this.g ? .2+this.g.def.smile*.6 : I.look ? .46 : .34, 5, dt);
    const h = qrot(this.Q[this.B.head], V(0, 0, 1)); let ty = I.yaw, tp = I.pitch; if (I.look) { const d = sub(I.look, this.eyes()); ty = atan2(d[0], d[2]); tp = atan2(d[1], hypot(d[0], d[2])); } this.eyeY = damp(this.eyeY, clamp(wrap(ty-atan2(h[0], h[2])), -.45, .45), 14, dt); this.eyeP = damp(this.eyeP, clamp(tp-Math.asin(clamp(h[1], -1, 1)), -.3, .3), 14, dt); }
  write() { const B = this.B; for (const s of SIDES) { keep(this.T[B['brow'+s]], V(0, 0, 0, 1), 4); this.fk(B['brow'+s]); } const M = this.bones, R = this.rest; for (let i = 0; i < R.length; i++) matrix(M, i*16, this.P[i], this.Q[i], R[i]); }
}
// place · turn · minus the rest place, as the shader wants it
export function matrix(M, o, p, q, r) { const x = q[0], y = q[1], z = q[2], w = q[3], a = 1-2*(y*y+z*z), b = 2*(x*y+z*w), c = 2*(x*z-y*w), d = 2*(x*y-z*w), e = 1-2*(x*x+z*z), f = 2*(y*z+x*w), g = 2*(x*z+y*w), h = 2*(y*z-x*w), i = 1-2*(x*x+y*y); M[o] = a; M[o+1] = b; M[o+2] = c; M[o+3] = 0; M[o+4] = d; M[o+5] = e; M[o+6] = f; M[o+7] = 0; M[o+8] = g; M[o+9] = h; M[o+10] = i; M[o+11] = 0; M[o+12] = p[0]-(a*r[0]+d*r[1]+g*r[2]); M[o+13] = p[1]-(b*r[0]+e*r[1]+h*r[2]); M[o+14] = p[2]-(c*r[0]+f*r[1]+i*r[2]); M[o+15] = 1; }
