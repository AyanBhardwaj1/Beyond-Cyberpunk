// How the people move: what they do at the desk, how they turn to a visitor, how a face talks.
//
// Nothing here is a recorded clip. A person always has one activity (typing, reading, a sip of coffee, ...) that says where the hands, the back,
// the chair and the eyes would like to be. Springs carry the body there, so one movement always flows into the next, whatever interrupts it.
import { v3, quat, clamp, lerp, damp, smooth, wrap, rng } from '../engine/math.js';
import { step, maybe, manner, recall, swing, outdoors, benched } from './stroll.js';
export { setRoom } from './stroll.js';

const TAU = Math.PI*2, { sin, cos, abs, max, min, PI } = Math, q = quat.axis, qm = quat.mul, rot = quat.rot, X = (sg, p) => [p[0]*sg, p[1], p[2]];
const EDGE = .27, KEYTOP = .7716;                                         // the desk begins this far in front of the seat; height of the key caps
let TEAM = [];                                                   // everyone in the room, so that they can look at each other. Who has not moved for two seconds has left

// ---------------- small tools
// A critically damped spring: quick, never overshoots, and its speed never jumps. Exact for any step length.
function spring(s, to, w, dt) { const e = s.x-to, j = s.v+w*e, k = Math.exp(-w*dt); s.x = to+(e+j*dt)*k; s.v = (s.v-w*j*dt)*k; return s.x; }
function spring3(s, to, w, dt) { const k = Math.exp(-w*dt); for (let i = 0; i < 3; i++) { const e = s.x[i]-to[i], j = s.v[i]+w*e; s.x[i] = to[i]+(e+j*dt)*k; s.v[i] = (s.v[i]-w*j*dt)*k; } return s.x; }
const S = (x = 0) => ({ x, v: 0 }), bell = x => x <= 0 || x >= 1 ? 0 : sin(x*PI)**2;
// A hand's direction: which way the fingers point, and which way the back of the hand faces.
function aim(z, y) { z = v3.norm(z); const x = v3.norm(v3.cross(y, z)); y = v3.cross(z, x); const t = x[0]+y[1]+z[2]; let o;
  if (t > 0) { const s = Math.sqrt(t+1)*2; o = [(y[2]-z[1])/s, (z[0]-x[2])/s, (x[1]-y[0])/s, s/4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1+x[0]-y[1]-z[2])*2; o = [s/4, (y[0]+x[1])/s, (z[0]+x[2])/s, (y[2]-z[1])/s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1+y[1]-x[0]-z[2])*2; o = [(y[0]+x[1])/s, s/4, (z[1]+y[2])/s, (z[0]-x[2])/s]; } else { const s = Math.sqrt(1+z[2]-x[0]-y[1])*2; o = [(z[0]+x[2])/s, (z[1]+y[2])/s, s/4, (x[1]-y[0])/s]; } return o; }
// The same vector and rotation tools once more for pose(), which needs hundreds of them per person and frame: the results lie in arrays that are used again,
// so nothing is left behind for the browser to tidy up. They are only good until the next call of pose(): what has to last longer is copied with keep().
// An array for decimal numbers from the first moment: one that starts with whole numbers is stored differently, and code that meets both kinds is slower
const point = (x, y, z) => { const o = [.5, .5, .5]; o[0] = x; o[1] = y; o[2] = z; return o; };
const T3 = [], T4 = []; let n3 = 0, n4 = 0; const keep = (to, a) => { for (let i = 0; i < a.length; i++) to[i] = a[i]; return to; };
// Every tool writes into its result itself: a number handed to another function one by one can cost the browser a small object each time.
const N3 = () => T3[n3++] ??= [.5, .5, .5], N4 = () => T4[n4++] ??= [.5, .5, .5, .5];
const a3 = (x, y, z) => { const o = N3(); o[0] = x; o[1] = y; o[2] = z; return o; };
const V = { add: (a, b) => { const o = N3(); o[0] = a[0]+b[0]; o[1] = a[1]+b[1]; o[2] = a[2]+b[2]; return o; }, sub: (a, b) => { const o = N3(); o[0] = a[0]-b[0]; o[1] = a[1]-b[1]; o[2] = a[2]-b[2]; return o; },
  mul: (a, s) => { const o = N3(); o[0] = a[0]*s; o[1] = a[1]*s; o[2] = a[2]*s; return o; }, mad: (a, b, s) => { const o = N3(); o[0] = a[0]+b[0]*s; o[1] = a[1]+b[1]*s; o[2] = a[2]+b[2]*s; return o; }, dot: v3.dot, len: a => Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),
  cross: (a, b) => { const o = N3(); o[0] = a[1]*b[2]-a[2]*b[1]; o[1] = a[2]*b[0]-a[0]*b[2]; o[2] = a[0]*b[1]-a[1]*b[0]; return o; }, norm: a => { const l = Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]) || 1, o = N3(); o[0] = a[0]/l; o[1] = a[1]/l; o[2] = a[2]/l; return o; } };
const U = { id: () => { const o = N4(); o[0] = o[1] = o[2] = 0; o[3] = 1; return o; }, axis: (x, y, z, a) => { const s = sin(a/2), o = N4(); o[0] = x*s; o[1] = y*s; o[2] = z*s; o[3] = cos(a/2); return o; }, inv: q => { const o = N4(); o[0] = -q[0]; o[1] = -q[1]; o[2] = -q[2]; o[3] = q[3]; return o; },
  mul: (a, b) => { const o = N4(), ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw*bx+ax*bw+ay*bz-az*by; o[1] = aw*by-ax*bz+ay*bw+az*bx; o[2] = aw*bz+ax*by-ay*bx+az*bw; o[3] = aw*bw-ax*bx-ay*by-az*bz; return o; },
  rot: (q, v) => { const o = N3(), x = q[0], y = q[1], z = q[2], w = q[3], a = v[0], b = v[1], c = v[2], i = (y*c-z*b)*2, j = (z*a-x*c)*2, k = (x*b-y*a)*2; o[0] = a+i*w+(y*k-z*j); o[1] = b+j*w+(z*i-x*k); o[2] = c+k*w+(x*j-y*i); return o; },
  between: (a, b) => { a = V.norm(a); b = V.norm(b); const c = V.cross(a, b), w = 1+v3.dot(a, b), o = N4(); if (w < 1e-5) { o[0] = 1; o[1] = o[2] = o[3] = 0; return o; } const l = Math.sqrt(c[0]*c[0]+c[1]*c[1]+c[2]*c[2]+w*w); o[0] = c[0]/l; o[1] = c[1]/l; o[2] = c[2]/l; o[3] = w/l; return o; } };
// Turn from a to b by the share t, written into o
const turnTo = (o, a, b, t) => { const s = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3] < 0 ? -t : t, u = 1-t, x = a[0]*u+b[0]*s, y = a[1]*u+b[1]*s, z = a[2]*u+b[2]*s, w = a[3]*u+b[3]*s, l = Math.sqrt(x*x+y*y+z*z+w*w); o[0] = x/l; o[1] = y/l; o[2] = z/l; o[3] = w/l; return o; };
function aimAt(z, y) { z = V.norm(z); const x = V.norm(V.cross(y, z)); y = V.cross(z, x); const t = x[0]+y[1]+z[2]; const o = N4();
  if (t > 0) { const s = Math.sqrt(t+1)*2; o[0] = (y[2]-z[1])/s; o[1] = (z[0]-x[2])/s; o[2] = (x[1]-y[0])/s; o[3] = s/4; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1+x[0]-y[1]-z[2])*2; o[0] = s/4; o[1] = (y[0]+x[1])/s; o[2] = (z[0]+x[2])/s; o[3] = (y[2]-z[1])/s; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1+y[1]-x[0]-z[2])*2; o[0] = (y[0]+x[1])/s; o[1] = s/4; o[2] = (z[1]+y[2])/s; o[3] = (z[0]-x[2])/s; } else { const s = Math.sqrt(1+z[2]-x[0]-y[1])*2; o[0] = (z[0]+x[2])/s; o[1] = (z[1]+y[2])/s; o[2] = s/4; o[3] = (x[1]-y[0])/s; } return o; }
const meet_ = p => p.focus || p.re?.face, pick = (r, table) => { let n = 0; for (const k in table) n += table[k]; n *= r(); for (const k in table) if ((n -= table[k]) <= 0) return k; return Object.keys(table)[0]; };

const far2 = (x, y) => Math.sqrt(x*x+y*y);            // Math.hypot makes garbage each time it is called
// ---------------- where a hand can be. Written for the left hand; the right one mirrors it.
// p wrist, d fingers, u back of the hand, c curl of index, middle, ring, little finger and thumb, under: below the desk top, on: 'desk' or 'head' if the place belongs to that
const HANDS = {
  keys: { p: [.135, .799, .366], d: [-.04, .03, 1], u: [.10, 1, 0], c: [0, 0, 0, 0, 0], on: 'desk' },
  mouse: { p: [.292, .803, .408], d: [.02, -.02, 1], u: [.16, 1, 0], c: [.04, .05, .12, .20, .10], on: 'desk' },
  rest: { p: [.150, .783, .330], d: [-.34, -.02, .94], u: [.16, 1, 0], c: [.16, .20, .24, .28, .10], on: 'desk' },
  foldA: { p: [.105, .781, .352], d: [-.97, .0, .22], u: [.05, 1, .05], c: [.12, .14, .17, .22, .05], on: 'desk', pole: [1, -.35, -.1] },
  foldB: { p: [.120, .806, .345], d: [-.99, -.04, .06], u: [.05, 1, .15], c: [.16, .2, .25, .3, .05], on: 'desk', pole: [1, -.35, -.1] },
  lap: { p: [.118, .652, .215], d: [-.26, -.14, .95], u: [.10, 1, .1], c: [.22, .26, .30, .34, .15], under: 1 },
  claspA: { p: [.098, .662, .200], d: [-.80, -.12, .58], u: [.12, 1, .15], c: [.30, .34, .38, .42, .15], under: 1, pole: [.9, -.7, -.35] },
  claspB: { p: [.105, .690, .212], d: [-.86, -.10, .48], u: [.10, 1, .22], c: [.34, .38, .42, .46, .2], under: 1, pole: [.9, -.7, -.35] },
  arm: { p: [.272, .690, .110], d: [-.10, -.10, .98], u: [.18, 1, .05], c: [.30, .36, .42, .46, .2], under: 1, pole: [.42, -1, -.45] },
  chin: { p: [-.004, -.168, .122], d: [-.10, .97, .06], u: [.42, .02, .90], c: [.10, .82, .92, .95, .25], on: 'head', pole: [.35, -1, .30] },
  fist: { p: [.030, -.170, .112], d: [-.30, .93, .05], u: [.55, .05, .82], c: [.85, .90, .92, .95, .5], on: 'head', pole: [.35, -1, .30] },
  temple: { p: [.140, -.040, .098], d: [-.36, .90, -.10], u: [.80, .05, .55], c: [.14, .18, .26, .36, .2], on: 'head', pole: [.45, -1, .35] },
  brow: { p: [.072, -.012, .182], d: [-.42, .90, -.12], u: [.25, .10, .95], c: [.30, .34, .60, .70, .35], on: 'head', pole: [.55, -1, .15] },
  neck: { p: [.170, -.075, .050], d: [-.42, .22, -.88], u: [.80, .55, -.10], c: [.30, .32, .35, .40, .1], on: 'head', pole: [1, -.35, .45] },
  // standing: beside the body, held in front of it, at a machine or a shelf
  side: { p: [.214, .535, .030], d: [-.10, -1, .16], u: [.94, -.06, .30], c: [.30, .34, .38, .42, .12], under: 1, pole: [.30, -.10, -1] },
  frontA: { p: [.082, .640, .178], d: [-.80, -.42, .42], u: [.30, .35, .88], c: [.34, .38, .42, .46, .15], under: 1, pole: [1, -.5, -.45] },
  frontB: { p: [.092, .618, .196], d: [-.84, -.34, .40], u: [.26, .40, .88], c: [.38, .42, .46, .50, .2], under: 1, pole: [1, -.5, -.45] },
  press: { p: [.120, .800, .400], d: [-.10, .10, 1], u: [.15, 1, -.1], c: [.02, .75, .85, .90, .4], pole: [.7, -1, -.2] },
  push: { p: [.062, 1.085, .470], d: [-.94, .06, .30], u: [.10, .05, -1], c: [.30, .32, .34, .36, .05], pole: [1, -.55, 0] },
  high: { p: [.062, 1.275, .415], d: [-.94, .10, .10], u: [.05, -.55, -.85], c: [.30, .32, .34, .36, .05], pole: [1, .10, .10] },
  offer: { p: [.200, .915, .300], d: [.16, .26, .95], u: [.82, -.52, .18], c: [-.26, -.22, -.15, -.05, -.15], pole: [.7, -1, -.3] },
  open: { p: [.245, .930, .265], d: [.42, .30, .86], u: [.62, -.70, .30], c: [-.38, -.34, -.28, -.18, -.2], pole: [.8, -1, -.3] },
  chop: { p: [.150, .925, .310], d: [-.10, .34, .94], u: [.97, .16, .05], c: [-.30, -.26, -.20, -.12, .0], pole: [.7, -1, -.3] },
  point: { p: [.165, .930, .310], d: [-.05, .34, .92], u: [.90, .40, .05], c: [.02, .80, .90, .95, .45], pole: [.7, -1, -.3] },
};
// answers to the founder
Object.assign(HANDS, {
  thumb: { p: [.170, 1.000, .315], d: [-.42, .10, .90], u: [.90, .06, .42], c: [.92, .95, .97, .98, -.45], pole: [.6, -1, -.3] },
  five: { p: [.215, 1.225, .345], d: [.04, 1, .10], u: [.05, .10, -1], c: [-.46, -.46, -.44, -.40, -.35], pole: [.75, -1, -.1] },
  wave: { p: [.300, 1.215, .215], d: [.12, 1, .06], u: [.05, .06, -1], c: [-.44, -.42, -.38, -.32, -.3], pole: [.7, -1, -.3] },
  clap: { p: [.052, .985, .290], d: [-.02, .46, .88], u: [1, .02, .02], c: [-.44, -.44, -.42, -.36, -.1], pole: [.9, -.8, -.2] },
  take: { p: [.110, .985, .395], d: [-.34, .06, .94], u: [.94, .05, .34], c: [.18, .20, .22, .26, -.15], pole: [.7, -1, -.2] },
});
// Where a hand goes in one of these, for the left (1) or the right (-1) side: worked out once
const sided = (P, sg) => P[sg] ??= { p: X(sg, P.p), q: aim(X(sg, P.d), X(sg, P.u)), pole: X(sg, P.pole ?? POLE) };
const SOLE = .0055, POLE = [.55, -1, -.25], FT = { up: [.110, .330, 0], flat: [.110, .400, 0], back: [.105, .235, .32], out: [.125, .520, 0], wide: [.165, .385, 0] };        // feet: sideways, forward, heel up. SOLE: how far the shoes were modelled above the floor; at the desks a rug takes that up

// the cup on the desk, on a knee, under the machine, before the chest: its foot, which way is up in it, and where the back of the hand looks
const CUP = { cupDesk: { up: [0, 1, 0], y: [.90, .06, .42], on: 'desk' }, cupKnee: { foot: [.120, .705, .330], up: [-.05, 1, .02], y: [.90, .05, .42] }, cupFill: { foot: [-.02, .565, .430], up: [0, 1, 0], y: [.93, .05, .36] }, cupChest: { foot: [.115, .865, .225], up: [-.05, 1, -.04], y: [.93, .05, .36] } };
const SPINE = ['pelvis', 'spine', 'chest', 'neck', 'head'], PARTS = { pelvis: null, spine: null, chest: null, neck: null, head: null }, ZERO3 = point(0, 0, 0), STEP = [.5, 0, .5], ZERO = [-0, -0], CUPSEEN = [.33, .86, .43], LOOK = [.5, .5], give = (a, b) => { LOOK[0] = a; LOOK[1] = b; return LOOK; };        // where the eyes go, read at once by body()
const GRIP = [0, -.0545, .068], CURL = [.50, .50, .52, .56, .30], CUPPOLE = [.75, -1, -.15], SIDE = [-1, 0, 0], UP = [0, 1, 0], MOUTHY = [.90, .10, .42];

// ---------------- what somebody at a desk does, how often in each state, and for how long
const MIX = {
  working: { type: 46, mouse: 18, read: 14, think: 8, back: 4, sip: 4, stretch: 1.6, neck: 1.6, mate: 3 },
  reviewing: { mouse: 32, read: 30, think: 13, type: 9, back: 5, sip: 4, mate: 4, stretch: 1.5 },
  waiting: { fold: 24, drum: 13, back: 16, room: 14, mate: 12, sip: 10, read: 8, stretch: 3, neck: 3 },
  blocked: { think: 22, rub: 18, read: 18, head: 12, sigh: 11, type: 9, mate: 4, sip: 3, neck: 3 },
  done: { ease: 32, room: 20, sip: 14, mate: 14, fold: 10, stretch: 5 },
  free: { ease: 20, back: 14, room: 22, mate: 14, fold: 11, sip: 10, drum: 4, stretch: 3, neck: 2 },
  bench: { room: 40, bend: 26, sky: 9 },
};
// The same person, by what the live feed says they are doing this minute.
const DOES = {
  edit: { type: 62, mouse: 10, read: 10, think: 5, sip: 3, back: 2, neck: 1, stretch: 1 }, run: { read: 24, back: 24, fold: 15, drum: 11, sip: 11, mate: 5, neck: 2, stretch: 2 },
  read: { read: 50, mouse: 26, think: 12, back: 5, sip: 5, neck: 1 }, look: { mouse: 34, read: 34, think: 11, back: 10, sip: 4 }, think: { think: 55, back: 20, room: 6, sip: 6, mouse: 5 }, talk: { type: 40, mate: 28, read: 16, back: 6, sip: 4 } };
const PACE = { quick: { key: .72, body: 1.14, m: { type: 1.5, think: .4, back: .4, sip: .7, stretch: .5 } }, normal: { key: 1, body: 1, m: {} }, careful: { key: 1.35, body: .88, m: { think: 2.6, read: 1.6, back: 1.3, type: .75 } } };
const REACT = { pat: 3.4, coffee: 5.2, slow: 2.6, thumbs: 2.6, highfive: 2.4, wave: 2.8, clap: 2.9 };
const TIME = { type: [9, 23], mouse: [5, 12], read: [5, 11], think: [4.5, 8.5], back: [6, 13], sip: [7, 9.5], stretch: [5.4, 5.8], neck: [4.2, 4.8], mate: [3, 5.5], fold: [8, 18], drum: [4, 7], room: [6, 12], rub: [3.6, 5.2], head: [6, 11], sigh: [6, 9], ease: [10, 22], bend: [8, 16], sky: [4, 7] };
// Mood of a face at rest: smile, brows up, brows drawn together, heavier lids, how far the back sinks. A model whose face is made with a smile or with
// relaxed lids says so in people.json, calm: { smile: .10, lid: .06 }, and that much is taken off here, so that it is not there twice.
const NONE = { smile: 0, lid: 0 }, FACE = { working: [.10, 0, .12, 0, 0], reviewing: [.08, .08, .20, .03, 0], waiting: [.14, .12, 0, .05, .02], blocked: [-.22, -.10, .85, .08, .05], done: [.46, .14, 0, .02, -.02], free: [.24, .06, 0, .03, 0], bench: [.24, .06, 0, .03, 0] };

export class Person {
  constructor(c, people, i) {
    this.c = c; this.names = people.bones; this.parent = people.parent; this.rest = c.joints.map(p => point(p[0], p[1], p[2])); this.B = Object.fromEntries(this.names.map((n, k) => [n, k])); let h = 7; for (const x of String(c.id)) h = Math.imul(h^x.charCodeAt(0), 16777619); const r = this.r = rng(h); this.seed = (h>>>0)%1000/83; this.i = (h>>>3)%7;
    // Everything a person will ever carry is laid out here, in one order: if it came along one by one, no two people would be built alike inside, and the
    // browser would throw its fast version of all this away again and again
    Object.assign(this, { asked: null, accent: 0, step: 0, lastPlayer: null, did: null, fast: 1, was: null, wish: null, typing: false, talkK: 0, shakeY: 0, tick: 0, tiny: null, air: 0, deep: 1, speech: 0, mugAt: null, first: null, seatYaw: null, near: false, bench: false, met: false, bare: 0, bounce: 0, plain: false, tall: null, looked: 0, beatN: 0, beat: 0, listen: undefined, blind: false, since: 0, keep: false, away: 0, bye: 0, shade: null, top: .75, mouse: true, screens: null });
    this.home = c.desk.yaw+PI; this.bones = new Float32Array(this.names.length*16); this.off = this.rest.map((p, k) => this.parent[k] < 0 ? p : v3.sub(p, this.rest[this.parent[k]])); this.Q = this.rest.map(() => quat.id()); this.P = this.rest.map(p => [...p]); this.visible = true; this.focus = false; this.talking = false; this.speechTarget = 0; this.idle = false; this.mood = .25; this.state = null; this.brow = 0; this.fill = 0; this.nod = 0; this.pace = 'normal'; this.doing = null; this.re = null; this.rush = 0; this.stale = 0;
    this.mouth = this.wide = this.lids = this.blink = this.think = this.turn = 0; this.smile = .2; this.eyeY = this.eyeP = 0;
    // every body part's angle to the side is kept in the room, counted from the desk, so that eyes, head, shoulders and chair can follow each other
    Object.assign(this, { chair: S(), chest: S(), headY: S(), headP: S(), lag: { chest: 0, head: 0, pitch: 0, chair: 0 }, gaze: [0, 0], lean: S(.04), roll: S(), tilt: S(), hr: S(), up: S(), frown: S(), nodS: S(), breathT: r()*9, clock: r()*50, rate: .92+r()*.18, breathRate: .23+r()*.06, slouch: r()*.05-.01, cant: (r()-.5)*.05 });
    this.hand = Object.fromEntries(['L', 'R'].map(s => { const sg = s === 'L' ? 1 : -1, h = HANDS.keys; return [s, { sg, x: X(sg, h.p), v: point(0, 0, 0), to: X(sg, h.p), q: aim(X(sg, h.d), X(sg, h.u)), q1: aim(X(sg, h.d), X(sg, h.u)), curl: [0, 0, 0, 0, 0], pole: X(sg, POLE), frame: 'desk', under: 0, via: 0, keys: 1, shift: point(0, 0, 0), goal: point(0, 0, 0), hit: [9, 9, 9, 9, 9], far: 9, press: [0, 0, 0, 0, 0], fine: 0, at: null, rq: null, el: null, eu: null, click: 1 }]; }));
    this.foot = ['L', 'R'].map((s, k) => ({ sg: 1-2*k, at: null, from: null, k: 1, set: 'flat', heel: 0, head: 0, now: null, lead: 0, h0: 0, dur: .4 })); this.cup = { held: 0, on: false, p: null, q: null }; this.measure(); this.key = { next: r()*2, word: 0, left: 4, side: null };
    this.nextBlink = 1+r()*3; this.blinkT = undefined; this.spot = { kind: 'screen', next: 0, u: .2, v: .3, s: 0, p: null, g: [0, -.12], n: 0, off: null, who: null }; this.syl = { t: 0, d: .2, peak: .5, w: 0, quiet: 0, rest: false }; this.gest = { name: { L: 'lap', R: 'lap' }, next: 0, beat: S(), was: false }; this.noticed = 0; this.cool = 0; this.hand0 = 0;
    this.headAt = { p: [0, 1.188, -.008], q: [-0, -0, -0, 1] }; this.act = { name: 'type', t: r()*4, d: 6+r()*10, r: r(), s: 'L', from: null, who: null, asked: false }; this.org = point(...c.desk.seat); this.rise = 0; this.trip = null; this.chat = 0; this.legs = 8+r()*35; this.join();
  }
  // Sit somebody down at another desk (one entry of `desks` in office.json), or take them out of the room.
  place(desk) { this.c.desk = desk; this.home = desk.yaw+PI; this.yaw = this.home; for (const k of ['chair', 'chest', 'headY', 'headP']) this[k].v = 0; this.foot.forEach(f => { f.at = null; f.k = 1; }); this.cup.on = false; this.cup.held = 0; this.re = this.trip = null; this.org = point(...desk.seat); this.rise = this.chat = 0; this.focus = this.met = this.bench = false; this.bare = 0; this.spot.next = 0; this.spot.p = null; this.spot.g = [0, -.12]; this.spot.kind = ''; this.measure(); this.join(); this.begin('read'); return this; }
  join() { const now = performance.now(); this.beat = now; TEAM = TEAM.filter(p => p !== this && now-p.beat < 2000); TEAM.push(this); }
  free() { TEAM = TEAM.filter(p => p !== this); for (const p of TEAM) { if (p.act.who === this) p.act.who = null; if (p.asked?.by === this) p.asked = null; } }
  measure() { const d = this.c.desk, scr = this.screens = d.screens ?? [], glass = scr.length === 1 && scr[0].w < .7; this.top = d.top ?? (glass ? .7556 : .7502); this.mouse = d.mouse ?? !glass; }        // the desk in the glass room is a little higher and has no mouse
  get yaw() { return this.home+this.chair.x; }
  set yaw(a) { this.chair.x = this.chest.x = this.headY.x = this.lag.chest = this.lag.head = this.lag.chair = wrap(a-this.home); }
  set yawV(v) { this.chair.v = v; }
  get head() { return [this.org[0], 1.27+this.rise, this.org[2]]; }
  get status() { return this.bench ? 'bench' : this.doing === 'wait' && this.state !== 'blocked' ? 'waiting' : this.doing === 'done' ? 'done' : this.state && MIX[this.state] ? this.state : this.mood < 0 ? 'blocked' : this.mood > .4 ? 'done' : this.idle ? 'waiting' : 'working'; }

  // ---------------- choosing the next thing to do
  begin(name, d) { const [a, b] = TIME[name] ?? [5, 9], r = this.r; this.act = { name, t: 0, d: d ?? lerp(a, b, r()), r: r(), s: r() < .5 ? 'L' : 'R', from: this.act?.name, who: null, asked: false }; this.slouch = lerp(this.slouch, r()*.06-.01, .7); this.cant = (r()-.5)*.055; const f = r(); this.foot[0].set = f < .5 ? 'flat' : f < .68 ? 'back' : f < .84 ? 'out' : 'wide'; this.foot[1].set = r() < .6 ? this.foot[0].set : r() < .5 ? 'back' : 'flat';
    this.bounce = r() < [0, .05, .35, .15, 0, .30, .12][this.i%7] ? 1 : 0; if (name === 'mate') { const o = this.mates(); this.act.who = o.length ? o[Math.floor(r()*min(3, o.length))] : null; if (this.act.who && !this.act.who.focus && !this.act.asked && r() < .6) this.act.who.asked = { by: this, in: .5+r()*.7 }; } this.spot.next = 0; }
  mates() { const s = this.org, now = performance.now(); return TEAM.filter(p => p !== this && now-p.beat < 2000).map(p => { const o = p.org, a = wrap(Math.atan2(o[0]-s[0], o[2]-s[2])-this.home); return { p, a: abs(this.trip ? wrap(a-this.chair.x) : a), d: far2(o[0]-s[0], o[2]-s[2]) }; }).filter(o => o.a < 2.3 && o.d < 14).sort((a, b) => a.d-b.d).map(o => o.p); }
  next(st) { const at = st === 'working' || st === 'reviewing', m = { ...(at && DOES[this.doing] || MIX[st]) }, was = this.act.name, how = PACE[this.pace] ?? PACE.normal; if (at) for (const k in how.m) if (m[k]) m[k] *= how.m[k]; if (this.rush > 0 && m.type) m.type *= 2; delete m[was]; if (was !== 'type' && st === 'working') m.type *= 1.6; if (this.cool > 0) { delete m.sip; delete m.stretch; delete m.neck; } if (!this.mouse) { m.read = (m.read ?? 0)+(m.mouse ?? 0); delete m.mouse; } const n = pick(this.r, m); if (/sip|stretch|neck/.test(n)) this.cool = 25+this.r()*30; this.begin(n, st === 'blocked' && n === 'type' ? 3+this.r()*3 : undefined); }

  // ---------------- an answer to something the founder does. Returns where and when hands meet: { at: seconds from now, p: [x, y, z] in the room }, or null
  react(name) {
    if (!REACT[name]) return null; const near = this.lastPlayer, seat = this.org, a = near ? wrap(Math.atan2(near[0]-seat[0], near[2]-seat[2])-this.yaw) : 0, turn = name === 'coffee' || name === 'highfive' || (abs(a) > 1.25 && name !== 'pat'), wait = this.focus || !turn ? 0 : .25+.55*min(abs(a), PI)/PI*2;
    const s = this.cup.on ? 'R' : a > 0 ? 'L' : 'R'; if (name === 'clap' && this.cup.on) name = 'thumbs'; this.re = { name, t: -wait, d: REACT[name], face: turn, s, got: false }; this.asked = null;
    if (name === 'pat' || name === 'coffee') { this.rush = 75; if (this.pace === 'careful') this.rush = 30; } if (name === 'slow') this.rush = 0; this.accent = max(this.accent ?? 0, name === 'pat' ? .8 : .45); if (name === 'pat') this.blinkT ??= 0; this.nextBlink = max(this.nextBlink, .5);
    const P = { highfive: [s === 'L' ? .215 : -.215, 1.31, .385], coffee: [.09, 1.03, .47], pat: [a > 0 ? .13 : -.13, 1.045, -.03] }[name]; if (!P) return { at: wait+.5, p: null }; const y = turn && near ? this.home+this.chair.x+a : this.yaw; return { at: wait+{ highfive: .85, coffee: .95, pat: 0 }[name], p: [seat[0]+P[0]*cos(y)+P[2]*sin(y), P[1]+this.rise, seat[2]-P[0]*sin(y)+P[2]*cos(y)] };
  }
  answer(dt, D, A) {
    const R = this.re, k = R.t += dt, left = R.d-k, s = R.s, o = s === 'L' ? 'R' : 'L', on = k > 0; if (k < 0) { D.eyes = 'you'; D.up += .2; return; } const calm = p => { if (HANDS[D[p]]?.on === 'head') D[p] = 'lap'; };
    if (left > .25) D.eyes = 'you'; D.smile += .34*smooth(.15, .6, k)*smooth(0, .5, left); D.shut = 0; D.chin *= .3;
    switch (R.name) {
      case 'pat': D.lean -= .05*bell(k/1.6); this.slouch = damp(this.slouch, -.03, 3, dt); D.up += .45*bell(k/.8); D.nod += .10*bell((k-1.0)/.5)+.07*bell((k-1.5)/.45); if (k > 2.3) D.eyes = 'screen'; if (k < 1.6) this.typing = false; break;
      case 'wave': case 'thumbs': case 'highfive': { calm(o); if (k < R.d-.75) D[s] = { wave: 'wave', thumbs: 'thumb', highfive: 'five' }[R.name]; D.nod += .10*bell((k-.7)/.5); D.up += .22*bell(k/1.2); this.typing = false; if (HANDS[D[o]]?.on === 'desk' && R.face) D[o] = 'lap'; break; }
      case 'clap': D.L = D.R = left > .7 ? 'clap' : 'lap'; D.up += .2; this.typing = false; break;
      case 'coffee': D.R = 'lap'; D.L = k < 1.0 ? 'take' : k < 2.0 ? 'cupChest' : k < 3.8 ? 'cupMouth' : 'cupChest'; if (k > .95 && !R.got) { R.got = this.cup.on = true; this.cup.held = 1; } D.tip = smooth(2.5, 3.0, k)*smooth(3.8, 3.4, k); D.chin = .14*D.tip; D.shut = .3*D.tip; D.nod += .13*bell((k-1.15)/.55); D.up += .3*bell((k-.2)/1); if (k > 2.4 && k < 3.6) D.eyes = 'low'; this.typing = false; break;
      case 'slow': D.nod += .13*bell(k/.8)+.11*bell((k-.85)/.8); D.smile -= .18; D.tilt = max(D.tilt, .10*smooth(.6, 1.6, k)); this.typing = false; break;
    }
    if (left <= 0) { this.re = null; if (R.name === 'coffee') this.keep = true; if (!this.focus) { if (R.name === 'slow') { this.begin('think', 7+this.r()*4); this.act.r = .8; } else if (R.name === 'pat') this.begin('type'); } else this.gest.next = min(this.gest.next, .4); }
  }

  // ---------------- one step of time
  // seen = false: nobody has this person in the picture. Clock, plan, chair and way go on, but no hands, face or bones are worked out, and the first
  // step in which they are seen again puts everything where it belongs at once. A step may be up to half a second long.
  update(dt, _t, player, near, seen = true) {
    this.beat = performance.now(); dt = min(dt, .5); if (seen && !this.visible && !this.focus && !this.re && (this.stale += dt) < .2) return; dt = max(dt, this.stale); this.stale = 0; this.step = dt;      // for a caller who does not say who is seen: five times a second is enough for whoever is not visible
    const r = this.r, seat = this.org, st = this.status; let A = this.act; this.lastPlayer = player; this.rush = max(0, this.rush-dt); const fast = (PACE[this.pace] ?? PACE.normal).body*(this.rush > 0 ? 1.1 : 1); this.clock += dt*this.rate; this.cool -= dt; const t = this.clock, meet = this.focus || !!this.re?.face; if (this.doing !== this.did) { this.did = this.doing; const at = DOES[this.doing]; if (at && !at[A.name] && !/meet|sip/.test(A.name)) A.d = min(A.d, A.t+.8+r()*1.8); }
    // ---- the plan
    this.fast = fast; if (st !== this.was) { if (this.was && !meet && A.name !== 'sip') A.d = min(A.d, A.t+.6); this.was = st; }
    if (meet) { if (this.met !== true) { this.met = true; this.since = 0; this.keep = this.cup.on; this.begin('meet', 1e9); this.gest.next = 1.6; } this.since += dt; }
    else if (this.met) { this.met = false; this.away = .25+r()*.3; if (this.trip) this.begin('out', 1e9); else this.begin(st === 'working' || st === 'reviewing' ? 'read' : 'back', 3+r()*2.5); this.bye = 1; }
    // ---- up and about. Only somebody who has nothing to do gets up, and whoever is wanted at the desk comes back
    this.legs -= dt; if (this.legs < 0 && !meet && !this.trip && !this.re) { this.legs = 4+r()*6; if ((st === 'free' || st === 'done') && !near && !/sip|stretch|rub|neck|mate/.test(A.name) && maybe(this, this.team(), player)) this.begin('out', 1e9); }
    if (this.trip) { const d = this.c.desk.seat, call = player && !meet && far2(player[0]-d[0], player[2]-d[2]) < 1.9 && far2(player[0]-seat[0], player[2]-seat[2]) > 1.9; this.looked = call ? (this.looked ?? 0)+dt : 0; const n = Math.ceil(dt/.045), busy = st === 'working' || st === 'reviewing' || this.looked > 1.6, all = this.team(); for (let i = 0; i < n && this.trip; i++) step(this, dt/n, all, meet, player, busy); A = this.act; }
    A.t += dt; if (!meet && !this.trip && this.keep && this.cup.on) { this.keep = false; this.begin('sip'); this.act.t = this.act.d-3.4; } if (!meet && !this.trip && this.act.t > this.act.d && !(this.act.name === 'sip' && this.cup.on)) this.next(st);
    if (this.asked) { this.asked.in -= dt; if (this.asked.in < 0) { const by = this.asked.by; this.asked = null; if (!meet && !this.trip && !/sip|stretch/.test(this.act.name) && this.mates().includes(by)) { this.begin('mate', 2+r()*1.5); this.act.who = by; } } }
    if (!seen) { this.blind = true; this.hand.L.far = this.hand.R.far = 0; } const D = this.plan(dt, t, st, player, near);
    if (!seen) this.swivel(dt, D, meet, player); else {
      if (this.blind) { this.blind = false; this.chest.x = this.headY.x = this.lag.chest = this.lag.head = this.chair.x; this.chest.v = this.headY.v = 0; for (let i = 0; i < 2; i++) { this.body(1e-3, t, st, D, meet, player, near, true); this.hand.L.el = this.hand.R.el = null; this.pose(t); } }
      this.body(dt, t, st, D, meet, player, near, false); }
    if (!this.trip?.feet) this.feet(dt); this.think = this.act.name === 'think' ? 1 : 0; this.turn = !meet && this.typing && !this.trip ? 0 : 1; this.chat = max(0, this.chat-dt); if (seen) this.pose(t);
  }
  // The chair, or whoever stands: which way the whole body faces
  swivel(dt, D, meet, player) {
    const L = this.lag, seat = this.org, ch = this.chair.x;
    const free = this.offDesk(), you = meet ? ch+wrap(Math.atan2(player[0]-seat[0], player[2]-seat[2])-this.home-ch) : 0, wantChair = this.bench ? clamp(you, -.16, .16) : meet ? (abs(you-ch) < .22 && abs(L.chair-you) < .3 ? L.chair : you) : this.away > 0 ? L.chair : D.swivel+TAU*Math.round(ch/TAU); if (this.away > 0) this.away -= dt; const T = this.trip, go = T && T.turn !== null && T.turn !== undefined; if (go) { if (free > .5 || T.s > 0) L.chair = damp(L.chair, ch+wrap(T.turn-this.home-ch), T.feet ? 7 : 3, dt); } else if (!meet || free > .5) L.chair = damp(L.chair, T && !meet ? L.chair : wantChair, meet ? 4.5 : 2.6, dt);
    spring(this.chair, L.chair, T?.feet ? 6 : meet ? 4.2 : 3.2, dt);
  }
  // Eyes, head, back, face and hands. snap: be there at once
  body(real, t, st, D, meet, player, near, snap) {
    const dt = snap ? 12 : real, r = this.r, F = FACE[st];
    // ---- the eyes lead, the head comes after them, then the shoulders, and the chair last
    n3 = n4 = 0; const at = this.look(real, t, st, D, player, near), gp = at[1], ch = this.chair.x, gy = ch+(meet ? wrap(at[0]-ch) : clamp(at[0]-ch, -2.2, 2.2)); const L = this.lag;
    if (abs(gy-this.gaze[0])+abs(gp-this.gaze[1]) > .34 && r() < .55 && this.blinkT === undefined) this.blinkT = 0; this.gaze[0] = gy; this.gaze[1] = gp;
    if (!snap) this.swivel(real, D, meet, player); const side = gy-ch, turned = x => Math.sign(x)*max(abs(x)-.10, 0);
    L.chest = damp(L.chest, ch+clamp(meet ? side : turned(side)*(this.re?.name === 'pat' ? .44 : .30)+D.twist, -.60, .60), meet ? 5 : 3.5, dt); spring(this.chest, L.chest, 6, dt);
    const hs = gy-this.chest.x, wantHead = this.chest.x+clamp(meet ? hs*.94 : turned(hs)*.86, -1.15, 1.15); L.head = damp(L.head, wantHead, meet ? 10 : 7, dt); spring(this.headY, L.head, meet ? 8 : 6.5, dt); L.pitch = damp(L.pitch, clamp(gp*.78+D.chin, -.62, .55), 7, dt); spring(this.headP, L.pitch, 7, dt);
    const ey = clamp(gy-this.headY.x, -.62, .62), ep = clamp(gp-this.headP.x, -.38, .34), jump = 1-Math.exp(-42*dt); this.eyeY += (ey-this.eyeY)*jump; this.eyeP += (ep-this.eyeP)*jump;
    // ---- back, breath, face
    this.breathT += real*this.breathRate*(1+.25*this.talkK)*(D.breath ?? 1); const b = this.breathT%1; this.air = b < .4 ? smooth(0, .4, b) : 1-smooth(.4, .95, b); this.deep = damp(this.deep ?? 1, D.deep ?? 1, 2, dt);
    spring(this.lean, D.lean+this.slouch+F[4], 3.4, dt); spring(this.roll, D.roll+this.cant, 3, dt); spring(this.tilt, D.tilt, 3, dt); spring(this.hr, D.hroll, 4.5, dt);
    spring(this.up, F[1]+D.up+this.brow*.9+(this.accent ?? 0), 11, dt); spring(this.frown, clamp(F[2]*(meet ? .45 : 1)+D.frown, 0, 1), 6, dt); spring(this.nodS, D.nod, 13, dt); this.fill = damp(this.fill, meet ? .68 : .10, 3, dt);
    const calm = this.c.calm ?? NONE; this.smile = damp(this.smile, clamp(F[0]-calm.smile*(F[0] > 0 ? 1 : .3)+D.smile+(near && !meet ? .14 : 0)+(meet ? .12 : 0), -.35, .85), 3.5, dt); this.speak(real, t);
    this.nextBlink -= real; if (this.nextBlink < 0) { this.blinkT ??= 0; this.nextBlink = r() < .16 ? .25 : 1.6+r()*4.2+(this.act.name === 'read' ? 1.5 : 0); } if (this.blinkT !== undefined) { this.blinkT += real; const k = this.blinkT; this.blink = k < .07 ? smooth(0, .07, k) : 1-smooth(.09, .26, k); if (k > .26) { this.blinkT = undefined; this.blink = 0; } }
    this.lids = clamp(max(this.blink, D.shut)+max(0, -this.eyeP)*1.15-max(0, this.eyeP)*.25+.06-calm.lid+F[3]+.10*max(this.smile-.3, 0)-.05*max(this.up.x, 0), -.10, 1);
    this.hands(real, D, snap);
  }
  team() { const now = performance.now(); return TEAM.filter(p => now-p.beat < 2000); }
  // The founder is on the way to this desk: come back to it. settle(from): somebody wants to talk now, and this person is not beside them
  // Send them off now: 'coffee', 'window', 'books' or 'mate'. False if there is no such place here or no way to it
  // Out of doors, without a desk: see outdoors() in stroll.js
  outdoors(o) { return outdoors(this, o); }
  stroll(kind) { const yes = !this.focus && maybe(this, this.team(), null, kind); if (yes) this.begin('out', 1e9); return yes; }
  recall() { recall(this); }
  settle(from) { const T = this.trip; if (T && far2(from[0]-this.org[0], from[2]-this.org[2]) > 3) { this.place(this.c.desk); this.legs = 60; } }
  // Are both hands clear of the desk, so that the chair can turn?
  offDesk() { if (this.blind) return 1; let k = 1; for (const s of 'LR') { const h = this.hand[s]; if (h.frame !== 'desk') continue; k = min(k, h.x[2] < .22 ? 1 : 0); } if (this.cup.on && this.hand.L.frame === 'desk') k = 0; return k; }

  // ---------------- what each activity asks of the body right now
  plan(dt, t, st, player, near) {
    const A = this.act, k = A.t, left = A.d-A.t, r = this.r, D = this.wish ??= { L: '', R: '', lean: .5, roll: .5, tilt: .5, twist: .5, swivel: .5, chin: .5, hroll: .5, nod: .5, up: .5, frown: .5, smile: .5, shut: .5, tip: .5, deep: .5, breath: .5, rub: .5, shake: .5, drum: 0, eyes: '' };
    D.L = D.R = 'keys'; D.eyes = 'screen'; D.lean = .05; D.hroll = .03*sin(t*.47); D.roll = D.tilt = D.twist = D.swivel = D.chin = D.nod = D.up = D.frown = D.smile = D.shut = D.tip = D.rub = D.shake = D.drum = 0; D.deep = D.breath = 1; this.typing = false; this.talkK = damp(this.talkK ?? 0, this.talking ? 1 : 0, 5, dt); this.accent = damp(this.accent ?? 0, 0, 5, dt);
    const other = A.s === 'L' ? 'R' : 'L';
    switch (A.name) {
      case 'type': this.typing = true; D.lean = .06+.03*A.r; break;
      case 'mouse': D.R = 'mouse'; D.L = A.r < .5 ? 'keys' : 'rest'; D.lean = .07+.05*A.r; D.twist = -.05; break;
      case 'read': D.L = A.r < .35 ? 'rest' : 'keys'; D.R = A.r > .5 ? 'mouse' : 'keys'; if (!this.mouse) D.R = 'rest'; D.lean = .10+.13*A.r; D.chin = .05; D.frown = .15; break;
      case 'think': { const deep = A.r < .55; D[A.s] = deep ? 'chin' : 'fist'; D[other] = deep ? 'foldA' : 'lap'; D.lean = deep ? .30 : .10; D.tilt = deep ? 0 : .06; D.hroll = (A.s === 'L' ? -1 : 1)*.07; D.eyes = k%4.4 < 2.6 ? 'up' : 'screen'; D.up = .15; D.chin = deep ? .06 : 0; break; }
      case 'back': case 'ease': { const arms = A.name === 'ease' ? A.r < .6 : A.r < .4; D.L = arms ? 'arm' : 'claspA'; D.R = arms ? 'arm' : 'claspB'; D.tilt = .15+.06*A.r+.012*sin(t*.8); D.lean = -.03; D.swivel = .14*sin(t*.33+this.seed)+(A.r-.5)*.3; D.eyes = A.name === 'ease' ? 'room' : k%7 < 4.6 ? 'screen' : 'room'; break; }
      case 'room': D.L = 'claspA'; D.R = 'claspB'; D.tilt = .08; D.lean = 0; D.swivel = (A.r-.5)*1.5+.10*sin(t*.4); D.eyes = 'room'; break;
      case 'mate': { const a = A.who ? clamp(wrap(Math.atan2(A.who.org[0]-this.org[0], A.who.org[2]-this.org[2])-this.home), -2, 2) : .5; const far = abs(a) > .75; D.L = far ? 'lap' : 'rest'; D.R = far ? 'lap' : 'rest'; D.swivel = far ? a*.55 : 0; D.twist = far ? 0 : a*.3; D.eyes = 'mate'; D.smile = .22; D.up = .35*bell((k-.5)/.7); D.nod = .10*bell((k-1.1)/.5)+.06*bell((k-1.55)/.45); break; }
      case 'fold': D.L = 'foldA'; D.R = 'foldB'; D.lean = .17; D.eyes = k%6 < 3.2 ? 'screen' : 'room'; break;
      case 'drum': D.R = 'rest'; D.L = A.r < .5 ? 'fist' : 'foldA'; D.lean = A.r < .5 ? .24 : .12; if (A.r < .5) D.hroll = -.10; D.drum = k > .8 && left > .7 ? 1 : 0; D.eyes = 'room'; break;
      case 'rub': D[A.s] = 'brow'; D[other] = 'lap'; D.lean = .16; D.chin = -.30; D.shut = smooth(.5, .9, k)*smooth(.7, 1.1, left); D.rub = D.shut; D.deep = 1.6; D.frown = .3; D.eyes = 'down'; break;
      case 'head': D.L = 'temple'; D.R = 'temple'; D.lean = .34; D.chin = -.26; D.eyes = k%5 < 3.4 ? 'screen' : 'down'; D.nod = 0; D.hroll = .02*sin(t*.7); D.frown = .4; break;
      case 'sigh': D.L = 'arm'; D.R = 'arm'; D.tilt = .16; D.lean = 0; D.deep = 1+1.8*bell(k/3.2); D.eyes = k < 2.6 ? 'up' : 'screen'; D.shut = .75*bell((k-.8)/1.8); D.twist = 0; D.shake = bell((k-2.6)/2.2); break;
      case 'neck': D.L = 'lap'; D.R = A.r < .5 ? 'neck' : 'lap'; D.hroll = -.22*smooth(.4, 1.3, k)*smooth(.3, 1.1, left)*cos((k-.8)*.9); D.chin = -.16*bell((k-.4)/3.4); D.shut = smooth(.7, 1.1, k)*smooth(.8, 1.2, left)*.95; D.eyes = 'ahead'; D.deep = 1.4; break;
      case 'stretch': { const u = smooth(1.5, 2.5, k)*smooth(1.2, 2.2, left); D.L = D.R = k > A.d-1.25 ? 'lap' : k > 1.9 && left > 2.0 ? 'high' : 'push'; D.lean = -.05-.09*u; D.tilt = .05+.07*u; D.chin = .20*u; D.shut = .9*smooth(1.6, 2.2, k)*smooth(1.6, 2.1, left); D.deep = 1+1.2*u; D.eyes = 'ahead'; D.frown = .12*u; break; }
      case 'sip': { const away = left < 1.9, drink = smooth(2.3, 2.9, k)*smooth(4.1, 3.6, k); D.R = this.mouse && A.r < .6 ? 'mouse' : 'lap'; D.L = k < 1.25 || (away && left < 1.0) ? 'cupDesk' : !away && k < 4.1 ? 'cupMouth' : away ? 'cupDesk' : 'cupChest'; if (left < .45) D.L = 'keys'; const there = this.hand.L.far < .02; if (k > 1.05 && k < 1.3 && !this.cup.on && !there) A.t -= dt; else if (left < .55 && this.cup.on && !there) A.t = A.d-.55; else this.cup.on = k > 1.05 && left > .55; D.tip = drink; D.chin = .16*drink; D.lean = .03; D.tilt = .05*smooth(1.5, 2.5, k)*smooth(1.5, 2.3, left); D.eyes = k < 1.1 || (away && left > .5) ? 'cup' : k > 2.2 && k < 3.8 ? 'low' : A.r < .4 ? 'room' : 'screen'; D.shut = .35*drink; D.smile = .10*smooth(3.9, 4.4, k); break; }
      case 'meet': { const s = this.since, G = this.gest, wait = G.name; D.lean = .03+.05*this.talkK; D.eyes = 'you'; D.hroll = .035*sin(t*.6)+(this.talking ? 0 : .05*(this.seed%2 < 1 ? 1 : -1)); G.next -= dt; D.up = .30*bell((s-.35)/.9); D.smile = .18*bell((s-.3)/2.4);
        if (G.next < 0) { if (this.talking) { const w = pick(r, { offer: 26, open: 12, chop: 20, both: 13, point: 5, rest: 24 }), one = r() < .62 ? 'R' : 'L', two = one === 'L' ? 'R' : 'L', low = r() < .5 ? 'lap' : G.name[two]; G.name = w === 'rest' ? { L: 'lap', R: 'lap' } : w === 'both' ? { L: 'open', R: 'open' } : { [one]: w, [two]: /lap|clasp/.test(low) ? 'lap' : low }; G.next = .9+r()*1.7; } else { const c = r() < .55; G.name = c ? { L: 'claspA', R: 'claspB' } : { L: 'lap', R: 'lap' }; G.next = 3+r()*4; if (s > 2 && r() < .6) this.listen = 0; } }
        if (!this.talking && G.was) { G.next = min(G.next, .35); } G.was = this.talking; D.L = G.name.L; D.R = G.name.R; if (this.listen !== undefined) { this.listen += dt; D.nod += .11*bell(this.listen/.42)+.07*bell((this.listen-.45)/.4); if (this.listen > 1) this.listen = undefined; } break; }
    }
    if (this.re) this.answer(dt, D, A); if (this.cup.on && this.re?.name !== 'coffee' && (this.re || (A.name === 'meet' && this.keep))) { D.L = 'cupChest'; if (A.name === 'sip') A.t = min(A.t, A.d-1.9); }
    if (this.trip) { manner(this, D, meet_(this) || (this.re && this.re.t > 0)); return D; } if (this.bench) { benched(this, D, meet_(this) || (this.re && this.re.t > 0)); return D; }
    if (this.cup.on && D.L === 'cupDesk' && abs(wrap(this.chair.x)) > .30) { D.L = 'cupChest'; A.t = min(A.t, A.d-1.9); }
    // hands wait in the lap until the chair faces the desk again
    if (A.name !== 'meet' && !this.re && abs(wrap(this.chair.x)) > .38) for (const s of 'LR') if (HANDS[D[s]]?.on || (D[s] === 'cupDesk' && !this.cup.on)) { D[s] = 'lap'; this.typing = false; if (A.name !== 'mate') D.lean = min(D.lean, .06); }
    if (D.shake) this.shakeY = .10*D.shake*sin(t*5.2); else this.shakeY = damp(this.shakeY ?? 0, 0, 6, dt); if (st === 'blocked' && this.act.name === 'read') { const w = (k-1.5)%5; this.shakeY += .07*bell(w/1.5)*sin(w*8); }
    if (this.bye) { D.smile += .15; this.bye = max(0, this.bye-dt*.5); } return D;
  }

  // ---------------- where the eyes go: a direction counted from the desk, sideways and up
  look(dt, t, st, D, player, near) {
    const E = this.spot, r = this.r, seat = this.org, T = this.trip, y0 = 1.262+this.rise, home = this.home, dir = p => { const x = p[0]-seat[0], y = p[1]-y0, z = p[2]-seat[2], o = N3(); o[0] = wrap(Math.atan2(x, z)-home); o[1] = Math.atan2(y, Math.sqrt(x*x+z*z)); return o; }; E.next -= dt; const fresh = E.next < 0 || E.kind !== D.eyes; if (E.kind !== D.eyes) { E.kind = D.eyes; E.n = 0; }
    this.tick = (this.tick ?? 0)-dt; if (this.tick < 0) { this.tick = .25+r()*.9; this.tiny = [(r()-.5)*.022, (r()-.5)*.016]; } const small = this.tiny ?? ZERO;
    if (D.eyes === 'you') { const g = dir(player); if (!meet_(this) && abs(g[0]-this.chair.x) > 2.0) g[0] = this.chair.x+Math.sign(g[0]-this.chair.x)*1.75; E.off ??= [0, 0]; if (this.re) E.off = [0, 0]; if (fresh) { E.next = r() < .22 ? .5+r()*.7 : 1.4+r()*2.6; E.off = (this.since ?? 0) > 2.2 && E.next < 1.2 ? [(r() < .5 ? -1 : 1)*(.16+r()*.22), (r()-.62)*.22] : [0, 0]; } return give(g[0]+E.off[0]+small[0]*.8, g[1]+E.off[1]+small[1]); }
    // somebody walks up to the desk: look up, now and then again, but there is work to do
    this.noticed -= dt; if (near && !this.near) { this.noticed = 1.6+r()*1.6; this.accent = .30; } else if (near && this.noticed < -5-this.seed%4) this.noticed = 1+r()*1.4; this.near = near; if (near && this.noticed > 0 && !/stretch|sip|rub/.test(this.act.name)) { const g = dir(player); if (T) g[0] = this.chair.x+wrap(g[0]-this.chair.x); if (abs(g[0]-this.chair.x) < 1.75) return give(g[0]+small[0], g[1]+small[1]); }
    const scr = this.screens, on = (s, u, v) => dir([s.c[0]+cos(s.yaw)*(u-.5)*s.w, s.c[1]+(.5-v)*s.h, s.c[2]-sin(s.yaw)*(u-.5)*s.w]);
    switch (D.eyes) {
      case 'screen': if (fresh) { if (this.typing && r() < .13) { E.next = .35+r()*.45; E.g = [(r()-.5)*.25, -.62]; } else { if (r() < .07) E.s = Math.floor(r()*scr.length); E.next = this.typing ? .5+r()*1.4 : .20+r()*.22; if (E.u > .80 || r() < .05) { E.u = .10+r()*.10; E.v += .07; if (E.v > .85 || r() < .06) E.v = .12+r()*.4; } else E.u += this.typing ? (r()-.4)*.12 : .10+r()*.13; E.u = clamp(E.u, .06, .92); E.g = scr.length ? [...on(scr[min(E.s, scr.length-1)], E.u, E.v)] : [(E.u-.5)*.5, -.18-.2*E.v]; } } return give(E.g[0]+small[0]*.5, E.g[1]+small[1]*.4);
      case 'up': if (fresh) { E.next = .9+r()*1.5; E.g = [(this.act.s === 'L' ? 1 : -1)*(.25+r()*.35), .16+r()*.14]; } break;
      case 'down': if (fresh) { E.next = 1+r(); E.g = [(r()-.5)*.2, -.55]; } break;
      case 'low': return give(this.chair.x+small[0], -.12); case 'ahead': return give(this.chair.x, .02);
      case 'way': if (fresh) { const m = this.mates(), far = r() < .30 && m.length ? m[Math.floor(r()*min(4, m.length))] : null; E.who = far; E.next = far ? .8+r()*.8 : 1.2+r()*2.2; E.g = [(r()-.5)*.24, -.05-r()*.14]; } { const g = E.who ? dir([E.who.org[0], 1.24+E.who.rise, E.who.org[2]]) : null; return g && abs(wrap(g[0]-this.chair.x)) < 1.3 ? give(this.chair.x+wrap(g[0]-this.chair.x)+small[0], g[1]+small[1]) : give(this.chair.x+E.g[0]+small[0], E.g[1]+small[1]); }
      case 'goal': { const g = dir(T.goal.at ?? [T.goal.x, 1.2, T.goal.z]); if (fresh) { E.next = .9+r()*2.4; E.g = T.goal.kind === 'window' ? [(r()-.5)*.8, (r()-.6)*.24] : T.goal.kind === 'books' ? [(r()-.5)*.7, (r()-.5)*.5] : [(r()-.5)*.12, (r()-.5)*.12]; } return give(this.chair.x+clamp(wrap(g[0]-this.chair.x), -1.1, 1.1)+E.g[0]+small[0], g[1]+E.g[1]+small[1]); }
      case 'cup': return dir(V.add(this.c.desk.seat, U.rot(U.axis(0, 1, 0, this.home), CUPSEEN)));
      case 'mate': if (T ? T.goal.who : this.act.who) { const w = T ? T.goal.who : this.act.who, o = w.org, g = dir([o[0], 1.24+w.rise, o[2]]); if (T) g[0] = this.chair.x+wrap(g[0]-this.chair.x); return give(g[0]+small[0], g[1]+small[1]); }   // falls through: nobody there
      case 'room': if (fresh) { E.next = 1.1+r()*2.6; const m = this.mates(), p = m.length && r() < .4 ? m[Math.floor(r()*min(4, m.length))] : null; E.g = p ? [...dir([p.org[0], 1.2+p.rise, p.org[2]])] : [this.chair.x+(r()-.5)*1.7, (r()-.42)*.26]; if (T && p) E.g[0] = this.chair.x+wrap(E.g[0]-this.chair.x); if (abs(E.g[0]-this.chair.x) > 1.5) E.g = [this.chair.x+(r()-.5), .03]; } break;
    } return give(E.g[0]+small[0], E.g[1]+small[1]);
  }

  // ---------------- a talking face: syllables open the jaw, vowels shape the lips, stress lifts the brows
  speak(dt, t) {
    const Y = this.syl, r = this.r; Y.quiet = this.talking && this.speechTarget > .06 ? 0 : Y.quiet+dt; const on = (this.talking && Y.quiet < .09) || this.chat > .12;
    if (on) { if (Y.rest) { Y.t = Y.d; this.stress(r() < .6 ? 1 : .5); } Y.rest = false; Y.t += dt; if (Y.t >= Y.d) { Y.t = 0; Y.d = .15+r()*.09; const v = pick(r, { a: 30, e: 28, o: 22, m: 12, s: 14 }); [Y.peak, Y.w] = { a: [.62+r()*.3, .15], e: [.34+r()*.15, .85], o: [.46+r()*.2, -.85], m: [.03, -.1], s: [.13, .5] }[v]; if (r() < .16) { Y.peak *= 1.15; this.stress(.7+r()*.5); } } } else Y.rest = true;
    const want = on ? Y.peak*(.22+.78*sin(clamp(Y.t/Y.d)*PI)) : 0; this.speech = damp(this.speech ?? 0, want, 26, dt); this.mouth = this.speech; this.wide = damp(this.wide, on ? Y.w : 0, 13, dt);
  }
  stress(k) { this.accent = max(this.accent, .42*k); this.gest.beat.v -= .42*k; this.beatN = (this.beatN ?? 0)-.0; this.nodS.v += .55*k; }

  // ---------------- keys: words with pauses between them; each stroke lifts a finger, hits, and lets go
  strokes(dt) {
    const K = this.key, r = this.r; if (!this.typing) { K.next = max(K.next, .25); return; } K.next -= dt/((PACE[this.pace] ?? PACE.normal).key*(this.rush > 0 ? .74 : 1)); let n = 0; while (K.next < 0 && n++ < 4) {
      if (K.left-- <= 0) { K.word++; K.left = 2+Math.floor(r()*7); const h = this.hand[r() < .7 ? 'R' : 'L']; h.hit[4] = 0; const stop = r(); K.next += stop < .13 ? .9+r()*2.4 : stop < .35 ? .3+r()*.4 : .12+r()*.1; continue; }
      K.side = r() < .66 ? (K.side === 'L' ? 'R' : 'L') : K.side ?? 'L'; const h = this.hand[K.side], f = +pick(r, { 0: 42, 1: 30, 2: 17, 3: 11 }), row = pick(r, { '-1': 22, 0: 50, 1: 28 }); if (h.hit[f] < .12) { K.next += .06; continue; } h.hit[f] = 0; h.goal = [h.sg*((r()-.55)*.03), 0, row*.017+(r()-.5)*.006]; K.next += (.095+r()*.085)*(K.word%5 ? 1 : 1.25); } }

  hands(real, D, snap) {
    const v3 = V, quat = U, q = U.axis, qm = U.mul, rot = U.rot; this.strokes(real); const dt = snap ? 12 : real, d = this.chair.x-TAU*Math.round(this.chair.x/TAU), cd = cos(d), sd = sin(d), t = this.clock, G = this.gest; spring(G.beat, 0, 15, dt);
    // the cup: on the desk, or in the left hand
    const C = this.cup, spot = this.mugAt ??= [.335, .75, .415]; spot[1] = this.top; C.held = damp(C.held, C.on ? 1 : 0, C.on ? 30 : 30, dt); if (!C.on && C.held < .02) C.held = 0;
    for (const s of 'LR') { const h = this.hand[s], sg = h.sg; let P = HANDS[D[s]], pole, name = D[s];
      let p, qt, on; if (P) { const H = sided(P, sg); p = H.p; qt = H.q; pole = H.pole; on = P.on; } else { let c = CUP[name], foot, up, y;       // no entry: this hand holds the cup
        if (c) { foot = name === 'cupDesk' ? spot : c.foot; up = c.up; y = c.y; on = c.on; } else { const f = .10+.80*(D.tip ?? 0), hq = this.headAt.q, lip = v3.add(this.headAt.p, rot(hq, a3(0, 1.256+this.c.mouth[1]*this.c.s-1.188-.008, .117))), b = rot(hq, a3(0, -sin(f), -cos(f))); up = rot(hq, a3(0, cos(f), -sin(f))); foot = v3.mad(v3.mad(lip, up, -.090), b, -.040+.012*(1-(D.tip ?? 0))); y = rot(hq, MOUTHY); }
        const x = v3.mul(v3.norm(up), -1), Y = v3.norm(v3.mad(y, x, -v3.dot(y, x))); qt = aimAt(v3.cross(x, Y), Y); p = v3.sub(v3.mad(foot, up, .048), rot(qt, GRIP)); pole = CUPPOLE; }
      const frame = on === 'desk' ? 'desk' : 'body';
      if (on === 'head') { p = v3.add(this.headAt.p, rot(this.headAt.q, p)); qt = qm(this.headAt.q, qt); }
      if (h.frame !== frame) { const a = frame === 'desk' ? d : -d, ro = q(0, 1, 0, a); keep(h.x, rot(ro, h.x)); keep(h.v, rot(ro, h.v)); keep(h.to, rot(ro, h.to)); keep(h.q, qm(ro, h.q)); keep(h.q1, qm(ro, h.q1)); h.frame = frame; }          // the same place, now counted from the desk or from the chair
      if (name === 'offer' || name === 'open' || name === 'chop' || name === 'point' || name === 'thumb') { p = v3.add(p, a3(.012*sin(t*1.3+sg), G.beat.x*(name === 'chop' ? 1.5 : 1)+.010*sin(t*1.9+sg*2), .012*sin(t*1.1+sg))); qt = qm(qt, q(1, 0, 0, -G.beat.x*5)); }
      if (name === 'wave') { const e = this.re.t, k = smooth(.45, .7, e)*smooth(.2, .5, this.re.d-.75-e); qt = qm(q(0, 0, 1, .34*k*sin(e*12.5)), qt); p = v3.add(p, [-.045*k*sin(e*12.5), 0, 0]); const a = clamp(this.gaze[0]-this.chair.x, -1.1, 1.1), ro = q(0, 1, 0, a*(a*sg > 0 ? .62 : .85)); p = rot(ro, p); qt = qm(q(0, 1, 0, a*.9), qt); }
      if (name === 'five') { const e = this.re.t, hit = bell((e-.62)/.46), back = bell((e-.92)/.5); p = v3.add(p, [0, .035*hit, .055*hit-.045*back]); }
      if (D.rub && on === 'head') p = v3.add(p, rot(this.headAt.q, [sg*.010*sin(t*7), .006*sin(t*3.5), 0]));
      // from below the desk to above it, or back: first away from the edge, then up or down, then forward
      const under = P?.under ? 1 : 0, out = this.bench || (this.trip && this.trip.s > 0); if (out || snap) { h.via = 0; h.under = under; } if (under === h.under && h.via === 1) h.via = 0; if (under !== h.under && !h.via) h.via = abs(d) > .7 || h.x[2] < .06 ? 2 : 1; if (abs(d) > .7 && h.via) { h.via = 0; h.under = under; }
      if (h.via === 1) { p = [clamp(h.x[0], -.26, .26), h.under ? .665 : max(h.x[1], this.top+.05), .085]; if (h.x[2] < .125) h.via = 2; } else if (h.via === 2) { const y = under ? .672 : this.top+.075; p = [lerp(h.x[0], p[0], .5), y, .095]; if (abs(h.x[1]-y) < .022) { h.via = 0; h.under = under; } }
      const far = h.far = v3.len(v3.sub(p, h.x)), w = (h.via ? 13 : on === 'head' || !P ? 8.5 : this.focus ? 8 : 9)*(this.fast ?? 1)*(this.re ? 1.12 : 1); for (let i = 0; i < 3; i++) h.to[i] = damp(h.to[i], p[i], w*1.4, dt); spring3(h, h.to, w, dt); const kq = 1-Math.exp(-w*1.1*dt); turnTo(h.q1, h.q1, qt, kq); turnTo(h.q, h.q, h.q1, kq); const curl = P ? P.c : CURL; for (let i = 0; i < 3; i++) h.pole[i] = damp(h.pole[i], pole[i], 6, dt); for (let i = 0; i < 5; i++) h.curl[i] = damp(h.curl[i], curl[i]+(name === 'lap' || name === 'arm' ? .04*sin(t*.5+i+sg) : 0), 9, dt);
      // fast finger work sits on top, and only while the hand is really there
      const keys = name === 'keys' && far < .03 && !this.re ? 1 : 0; h.keys = damp(h.keys, keys, keys ? 6 : 16, dt); for (let i = 0; i < 3; i++) h.shift[i] = damp(h.shift[i], this.typing ? h.goal[i] : 0, out ? 7 : 17, dt); h.press ??= [0, 0, 0, 0, 0]; for (let i = 0; i < 5; i++) { const u = h.hit[i] += real; h.press[i] = (u < .055 ? -.24*sin(u/.055*PI/2) : u < .095 ? lerp(-.24, .085, (u-.055)/.04) : u < .125 ? .085 : .085*(1-smooth(.125, .24, u)))*h.keys; }
      if (name === 'mouse' && far < .02) { h.click = (h.click ?? 1)-real; if (h.click < 0) h.click = .5+this.r()*2.6; const c = h.click; h.press[0] = c < .12 ? .11*sin(c/.12*PI) : 0; h.press[1] = .10*max(0, sin(t*5.5))*smooth(.6, .9, sin(t*.8)); h.shift[0] = .006*sin(t*1.7)+.004*sin(t*4.1); h.shift[1] = 0; h.shift[2] = .005*sin(t*2.3+1); }
      if (name === 'clap') { const k = smooth(.45, .8, this.re.t); h.shift[0] = -sg*.031*k*cos((this.re.t-.6)*17); h.shift[1] = .006*k*sin((this.re.t-.6)*17); h.shift[2] = 0; }
      if (name === 'side' && this.trip) swing(this.trip, sg, h.shift);
      if (D.drum && s === 'R') for (let i = 0; i < 4; i++) { const u = (t*2.1+i*.13)%1; h.press[i] = u < .30 && t*2.1%4 < 3 ? -.34*sin(u/.30*PI) : 0; }
      h.fine = damp(h.fine ?? 0, name === 'mouse' || name === 'clap' || (name === 'side' && this.trip) ? 1 : name === 'keys' ? h.keys : 0, name === 'side' ? 5 : 14, dt); const at = v3.add(h.x, v3.mul(h.shift, h.fine)), ro = h.frame === 'desk' ? q(0, 1, 0, -d) : null; h.at = keep(h.at ?? point(0, 0, 0), ro ? rot(ro, at) : at); h.rq = keep(h.rq ?? [0, 0, 0, 1], ro ? qm(ro, h.q) : h.q);
      // a hand never goes through the desk top
      const zd = h.at[2]*cd-h.at[0]*sd, xd = h.at[0]*cd+h.at[2]*sd; if (!out && abs(xd) < .95 && h.at[1] > .69) { const lo = (this.top+.026)*smooth(EDGE-.09, EDGE+.01, zd); if (h.at[1] < lo) h.at[1] = lerp(h.at[1], lo, smooth(.69, .745, h.at[1])*smooth(.95, .85, abs(xd))); } }
    // the cup follows the hand that holds it
    const h = this.hand.L, k = C.held, hu = rot(h.rq, SIDE), inP = v3.mad(v3.add(h.at, rot(h.rq, GRIP)), hu, -.048), inQ = quat.between(UP, hu), ro = q(0, 1, 0, -d), onP = rot(ro, spot); C.p ??= point(0, 0, 0); for (let i = 0; i < 3; i++) C.p[i] = onP[i]+(inP[i]-onP[i])*k; turnTo(C.q ??= [0, 0, 0, 1], qm(ro, q(0, 1, 0, .5)), inQ, k);
  }

  // ---------------- feet stay where they stand until the chair has turned too far, then they step after it one by one
  feet(dt) {
    const yaw = this.yaw, seat = this.c.desk.seat, w = STEP; for (let n = 0; n < 2; n++) { const f = this.foot[n], want = this.focus ? 'flat' : f.set; if (f.k >= 1) f.now = want; const ft = FT[f.now ?? want], x = ft[0], z = ft[1], heel = ft[2], lead = f.k < 1 ? f.lead : f.lead = clamp(this.chair.v*.15, -.4, .4), a = yaw+lead, c = cos(a), s = sin(a), px = f.sg*x; w[0] = seat[0]+px*c+z*s; w[2] = seat[2]-px*s+z*c;
      if (!f.at) { f.at = point(w[0], 0, w[2]); f.head = a; } if (f.k >= 1) { const e = far2(w[0]-f.at[0], w[2]-f.at[2]), other = this.foot[1-n]; if (e > (abs(this.chair.v) > .5 ? .10 : .045) && (other.k >= 1 || other.k > .72)) { f.from = [...f.at]; f.h0 = f.head; f.k = 0; f.dur = lerp(.55, .31, smooth(.2, 1.6, abs(this.chair.v))); } }
      if (f.k < 1) { f.k = min(1, f.k+dt/f.dur); const e = smooth(0, 1, f.k); f.at[0] = lerp(f.from[0], w[0], e); f.at[1] = .035*sin(f.k*PI); f.at[2] = lerp(f.from[2], w[2], e); f.head = f.h0+wrap(a-f.h0)*e; } else f.at[1] = 0; f.heel = damp(f.heel, heel+(this.bounce && n === (this.i&1) && !this.focus ? .10+.10*sin(this.clock*26) : 0), this.bounce ? 30 : 5, dt); }
  }

  // ---------------- from all of that to bones
  pose(t) {
    n3 = n4 = 0; const v3 = V, quat = U, q = U.axis, qm = U.mul, rot = U.rot;
    const { rest, B, parent, off, Q, P } = this, F1 = this.first ??= { L: ['ind', 'mid', 'rin', 'pin'].map(f => B[f+'1L']), R: ['ind', 'mid', 'rin', 'pin'].map(f => B[f+'1R']) }, n = off.length, br = (this.air-.4)*this.deep, id = quat.id(), child = i => { const p = parent[i]; return v3.add(P[p], rot(Q[p], off[i])); };
    const tilt = this.tilt.x, lean = this.lean.x, roll = this.roll.x, tw = this.chest.x-this.chair.x, piv = rest[B.chair]; Q[B.base] = id; Q[0] = q(1, 0, 0, -tilt); P[0] = v3.sub(piv, rot(Q[0], piv)); P[0][1] -= .02*tilt;
    const sp = lean*.62-.010*br, ct = lean*.38-.022*br, hp = this.headP.x+this.nodS.x*-1, fwd = lean-tilt-.03*br, hy = this.headY.x-this.chest.x+(this.shakeY ?? 0), L = PARTS;
    L.spine = qm(q(0, 1, 0, tw*.4), qm(q(1, 0, 0, sp), q(0, 0, 1, roll*.6))); L.chest = qm(q(0, 1, 0, tw*.6), qm(q(1, 0, 0, ct), q(0, 0, 1, -roll*.5))); const pit = -hp-fwd; L.neck = qm(q(0, 1, 0, hy*.38), q(1, 0, 0, clamp(pit, -.8, .8)*.42)); L.head = qm(q(0, 1, 0, hy*.62), qm(q(1, 0, 0, clamp(pit, -.8, .8)*.58), q(0, 0, 1, this.hr.x-roll*.2)));
    for (const b of SPINE) { const i = B[b]; P[i] = child(i); Q[i] = qm(Q[parent[i]], L[b] ?? id); } const at = this.headAt ??= { p: [0, 0, 0], q: [0, 0, 0, 1] }; keep(at.p, P[B.head]); keep(at.q, Q[B.head]);
    for (const s of 'LR') { const i = B['brow'+s], sg = s === 'L' ? 1 : -1, u = this.up.x, f = this.frown.x; P[i] = v3.add(child(i), rot(Q[B.head], a3(-sg*.0016*f, .0040*u-.0020*f, .0004*f))); Q[i] = qm(Q[B.head], q(0, 0, 1, sg*(.09*u*.6+.13*f))); }
    for (const s of 'LR') { const h = this.hand[s], sg = h.sg, a = B['arm'+s], f = B['fore'+s], w = B['hand'+s]; let T = h.at; P[a] = child(a);
      const hi = smooth(P[a][1]-.10, P[a][1]+.34, T[1]), out = smooth(.40, .56, v3.len(v3.sub(T, P[a]))); P[a] = v3.add(P[a], rot(Q[B.chest], a3(-sg*.018*hi, .034*hi+.0035*br, .022*out*(1-hi))));
      const la = v3.len(v3.sub(rest[f], rest[a])), lb = v3.len(v3.sub(rest[w], rest[f])); let D = v3.sub(T, P[a]), l = v3.len(D); const m = la+lb-.004, sf = .014; if (l > m-sf) { const to = m-sf*Math.exp((m-sf-l)/sf); D = v3.mul(D, to/l); l = to; T = v3.add(P[a], D); } const u = v3.mul(D, 1/l), x = (la*la-lb*lb+l*l)/(2*l), y = Math.sqrt(max(la*la-x*x, 0));
      let pole = v3.mad(h.pole, u, -v3.dot(h.pole, u)); const sure = v3.len(pole); if (h.el) { const e = v3.norm(rot(quat.between(h.eu, u), h.el)), an = Math.atan2(v3.dot(v3.cross(e, pole), u), v3.dot(e, pole)), most = 5.5*this.step; pole = rot(q(u[0], u[1], u[2], clamp(an*(1-Math.exp(-9*this.step))*smooth(.02, .35, sure), -most, most)), e); } pole = v3.norm(v3.mad(pole, u, -v3.dot(pole, u))); h.el = keep(h.el ?? point(0, 0, 0), pole); h.eu = keep(h.eu ?? point(0, 0, 0), u); P[f] = v3.add(v3.mad(P[a], u, x), v3.mul(pole, y)); P[w] = T; const r1 = v3.sub(rest[f], rest[a]), r2 = v3.sub(rest[w], rest[f]);
      Q[a] = qm(quat.between(rot(Q[B.chest], r1), v3.sub(P[f], P[a])), Q[B.chest]); Q[f] = qm(quat.between(rot(Q[a], r2), v3.sub(P[w], P[f])), Q[a]); Q[w] = h.rq;
      { const ax = v3.norm(v3.sub(P[w], P[f])), e = qm(Q[w], quat.inv(Q[f])), tws = 2*Math.atan2(v3.dot(e, ax), e[3]); Q[f] = qm(q(ax[0], ax[1], ax[2], wrap(tws)*.55), Q[f]); }                 // half of the wrist's twist happens in the forearm, as in a real arm
      for (let k = 0; k < 4; k++) { const i = F1[s][k], j = i+1, c = h.curl[k], p = h.press?.[k] ?? 0; P[i] = child(i); Q[i] = qm(Q[w], q(1, 0, 0, (c > 0 ? c*1.15 : c*.12)+p)); P[j] = child(j); Q[j] = qm(Q[i], q(1, 0, 0, c*1.45+max(-p, 0)*.35)); }
      const i = B['thu'+s], c = h.curl[4]; P[i] = child(i); Q[i] = qm(Q[w], qm(q(0, 1, 0, sg*c*.9), q(1, 0, 0, c*.5+(h.press?.[4] ?? 0)*.7))); const o = B['fingA'+s]; P[o] = P[o+1] = child(o); Q[o] = Q[o+1] = Q[w]; }
    const yaw = this.yaw, seat = this.c.desk.seat, cy = cos(yaw), sy = sin(yaw); const T9 = this.trip, up = this.rise, org = this.org; for (let k = 0; k < 2; k++) { const s = k ? 'R' : 'L', G = T9?.feet?.[k], F = this.foot[k], a = B['thigh'+s], f = B['shin'+s], w = B['foot'+s], at = G ? G.a : F.at, dx = at[0]-org[0], dz = at[2]-org[2], heel = G ? G.th : F.heel; P[a] = child(a); let T = a3(dx*cy-dz*sy, (G ? at[1]-SOLE : this.bench ? rest[w][1]+at[1]+.127*heel-SOLE : rest[w][1]+at[1]+.10*heel)-up, dx*sy+dz*cy-(G ? 0 : .02*heel));
      const la = v3.len(v3.sub(rest[f], rest[a])), lb = v3.len(v3.sub(rest[w], rest[f])); let D = v3.sub(T, P[a]), l = v3.len(D); if (l > la+lb-.002) { D = v3.mul(D, (la+lb-.002)/l); l = la+lb-.002; T = v3.add(P[a], D); } const u = v3.mul(D, 1/l), x = (la*la-lb*lb+l*l)/(2*l), y = Math.sqrt(max(la*la-x*x, 0)); let pole = a3(F.sg*.06, .72, .7); pole = v3.norm(v3.mad(pole, u, -v3.dot(pole, u)));
      P[f] = v3.add(v3.mad(P[a], u, x), v3.mul(pole, y)); P[w] = T; Q[a] = qm(quat.between(rot(Q[0], v3.sub(rest[f], rest[a])), v3.sub(P[f], P[a])), Q[0]); Q[f] = qm(quat.between(rot(Q[a], v3.sub(rest[w], rest[f])), v3.sub(P[w], P[f])), Q[a]); Q[w] = qm(q(0, 1, 0, clamp(wrap((G ? G.yaw : F.head)-yaw), -.9, .9)), q(1, 0, 0, heel)); }
    const gone = T9 && T9.s > 0, sway = T9?.sway ?? 0; P[B.chair] = gone ? rest[B.chair] : child(B.chair); Q[B.chair] = gone ? id : Q[0]; const left = gone && this.cup.held < .5; P[B.mug] = left ? a3(.335, this.top, .415) : this.cup.p; Q[B.mug] = left ? q(0, 1, 0, .5) : this.cup.q; if (gone) this.seatYaw ??= yaw; else this.seatYaw = null; const cq = gone ? cos(this.seatYaw) : cy, sq = gone ? sin(this.seatYaw) : sy;
    P[B.base] = ZERO3; const M = this.bones, ch = cos(this.home), sh = sin(this.home);
    for (let i = 0; i < n; i++) {                                      // straight into the array the graphics chip gets, without throwing anything away
      const Qi = Q[i], a = Qi[0], b = Qi[1], c = Qi[2], d = Qi[3], p = P[i], o = rest[i], s = i === B.chest ? 1+.009*br : 1, still = i === B.base || (left && i === B.mug), chair = gone && i === B.chair, C = still ? ch : chair ? cq : cy, S = still ? sh : chair ? sq : sy, k = i*16, own = !still && !chair, ox = own ? org[0]+sway*cy : seat[0], oz = own ? org[2]-sway*sy : seat[2], oy = own ? up : 0;
      const x0 = (1-2*(b*b+c*c))*s, x1 = 2*(a*b+c*d)*s, x2 = 2*(a*c-b*d)*s, y0 = 2*(a*b-c*d)*s, y1 = (1-2*(a*a+c*c))*s, y2 = 2*(b*c+a*d)*s, z0 = 2*(a*c+b*d)*s, z1 = 2*(b*c-a*d)*s, z2 = (1-2*(a*a+b*b))*s;
      const tx = p[0]-x0*o[0]-y0*o[1]-z0*o[2], ty = p[1]-x1*o[0]-y1*o[1]-z1*o[2], tz = p[2]-x2*o[0]-y2*o[1]-z2*o[2];
      M[k] = C*x0+S*x2; M[k+1] = x1; M[k+2] = C*x2-S*x0; M[k+4] = C*y0+S*y2; M[k+5] = y1; M[k+6] = C*y2-S*y0; M[k+8] = C*z0+S*z2; M[k+9] = z1; M[k+10] = C*z2-S*z0; M[k+12] = C*tx+S*tz+ox; M[k+13] = ty+oy; M[k+14] = C*tz-S*tx+oz; M[k+15] = 1;
    }
    if (this.bare) { M.fill(0, B.chair*16, B.base*16+16); if (this.bare > 1) M.fill(0, B.mug*16, B.mug*16+16); }                // no chair and no cup out of doors: nothing else hangs on these bones
  }
}
