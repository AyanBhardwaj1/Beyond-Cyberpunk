// What every member of a crew can do. One object per person, kept in actor.crew; combat asks it (options, struck, parried, advance), the ring asks it (move), crews.js calls live() every frame.
//   options(a) what they may choose from now        struck(from, o, dx, dz) true: it met them and I did the rest, false: it did not land, undefined: the usual rules
//   parried(H, m, perfect)                          advance(act, dt) true: I moved this blow on myself
//   move(dt) true: I walked myself this frame       live(dt) once a frame while they are up      lost() when they are out of it
// Every field is given here, so that all of them are one kind of object and nothing is made while they fight.
import { moveActor } from '../../engine/solid.js';
import { clamp, wrap } from '../../engine/math.js';
import { run, strideOf } from '../../body.js';
export { clamp, wrap };
export const YES = [.25, .85, 1], PERFECT = [1, .86, .55], NO = [1, .30, .22], NONE = [], FALLS = { gravity: 21 };
export const len = (x, z) => Math.sqrt(x*x+z*z), cueOf = m => m.parry === 'yes' ? YES : m.parry === 'no' ? NO : PERFECT;
// What somebody does, in one shape for all: combat reads it for everybody who fights, and objects whose fields come in another order are another kind to the browser. blow() has the order of an attack in combat/choir.js,
// pose() is for what is no blow: a gesture, giving up, hovering
export const blow = () => ({ move: null, name: '', clip: '', mirror: false, t: 0, wind: 0, left: 0, on: 0, target: null, dx: 0, dz: 0, free: false, feint: false, met: false, hit: false, blow: 0, swung: false, gravity: undefined, missed: false });
export const pose = (name, clip, secs) => ({ move: null, name, clip, mirror: false, t: 0, wind: secs, left: 0, react: false, phase: 0, blendT: 0, blend: 0, posed: false, still: false, loop: false });
const RUN = { phase: 0, speed: 6, move: [0, 1], turn: 0, lean: 0, k: 1, beat: 0, beats: 0, pulse: 0, big: false, seed: 0, lamp: false, coil: 0 };
// how his chain ends. Off the beat nobody who has learned this lets it happen to them
// A blow of his chain that ignores the beat: any suit, any name. What he does on purpose (burst, dive, vault, pin, the powers of a suit, somebody thrown at them) is never one, so it always gets through
let HERO = null; export const idle = o => { if (o.beat || o.over || o.effect === 'pin' || o.kind !== 'light' && o.kind !== 'heavy' && o.kind !== 'throw') return false; const m = HERO?.act?.move; return !!m && m.name === o.move && !m.drop && !m.air; }, ends = o => o.kind !== 'light' && idle(o);
// The numbers that the shared step reads for everybody, every picture. They live in an object of their own because every kind of mind is a class of its own: where more than four classes meet,
// each number read becomes a new object. This one is the same for all. t: seconds alive, stT: seconds in this state, shown: until his health is hidden again, late: time not thought about yet,
// open: how long he can be hit, wait: until he may strike, slipT: left of a slip, holdW: how much of the hold is in the arms, fade: how far he is out of sight, look, way: when he looks for a way out again, and the last one
class Clock { constructor(wait, late) { this.look = 0; this.way = 0; this.t = 0; this.since = 0; this.last = -late; this.shown = 0; this.open = 0; this.wait = wait; this.slipT = 0; this.holdW = 0; this.fade = 0; } }
{ const q = new Clock(.5, .5); for (const k in q) q[k] = .5; }      // the first one holds a fraction everywhere, so that no later one changes the shape for all
export class Mind {
  constructor(a, kind, K, level, S) {
    HERO = S.H; this.a = a; this.kind = kind; this.k = K; this.S = S; this.level = level; this.lines = K.lines; this.big = !!K.big; this.nerve = 3.5; this.group = null; this.T = new Clock(K.role === 'street' ? .8+S.rand()*1.2 : .35+S.rand()*.6, S.rand()*.1); this.st = ''; this.inView = true; this.byHim = true; this.no = 0; this.wide = false; this.held = null; this.heldAs = ''; this.armsOf = null; this.hold = K.hold ?? ''; this.gone = ''; this.goneT = 0; this.fled = false; this.x = 0; this.z = 0; this.w = 0; this.n = 0; this.side = S.rand() < .5 ? -1 : 1; this.guard = 0; this.was = 0; this.told = false; this.mate = null; this.p = [0, 0, 0]; this.q = [0, 0, 0]; this.swings = 0; this.hits = 0; this.airT = 0; this.run = 0; this.runT = -9; this.slipC = 0; this.loud = 0; this.rings = 0; this.ringT = -9; this.due = false; this.shots = 0; this.shotT = -9; this.sx = 0; this.sz = 0; this.glint = false; this.mark = null; this.mended = false; this.goal = [0, 0, 0]; this.s = [0, 0, 0]; this.e = [0, 0, 0];
  }
  get t() { return this.T.t; } set t(v) { this.T.t = v; } get stT() { return this.T.t-this.T.since; } set stT(v) { this.T.since = this.T.t-v; } get shown() { return this.T.shown; } set shown(v) { this.T.shown = v; } get late() { return this.T.t-this.T.last; } set late(v) { this.T.last = this.T.t-v; } get open() { return this.T.open; } set open(v) { this.T.open = v; } get wait() { return this.T.wait; } set wait(v) { this.T.wait = v; } get slipT() { return this.T.slipT; } set slipT(v) { this.T.slipT = v; } get holdW() { return this.T.holdW; } set holdW(v) { this.T.holdW = v; } get fade() { return this.T.fade; } set fade(v) { this.T.fade = v; }
  // ---- what combat asks
  options() { return this.S.busy() >= this.S.most(this.level) ? NONE : this.S.listOf(this.kind, this.a.lastMove); }
  struck() { return undefined; }
  // how many light blows in a row they take before they slip out of it. 0: they never do. A blow on the beat, a heavy one or an opening holds them, so rhythm is what beats people who know what they are doing
  poise() { const p = this.k.slip ?? 0; return p ? Math.max(1, p+(this.level < 3 ? 1 : this.level > 4 ? -1 : 0)) : 0; }
  slips(from, o, dx, dz) {
    const a = this.a, S = this.S; if (this.slipT > 0) return true; if (from !== S.H || !o.damage || a.scripted) return false; const p = this.poise(); if (!p) return false; if (S.W.time-this.runT > 1.4) this.run = 0; this.runT = S.W.time; if (this.open > 0 || o.beat || o.kind && o.kind !== 'light' && !ends(o) || a.grounded === false && a.act?.name !== 'splat' || a.act?.move && !a.act.react || a.act?.name === 'lying' || a.act?.name === 'rise') return false;
    if (++this.run <= p && !ends(o) || this.slipC > 0) return false; return this.slip(dx, dz);
  }
  // aside, out of the way of something that comes along dx, dz. false: there is no room
  slip(dx, dz) {
    const a = this.a, S = this.S, r = this.side, y0 = Math.atan2(dx-dz*r*.9, dz+dx*r*.9), y1 = Math.atan2(dx+dz*r*.9, dz-dx*r*.9), y = this.room(y0) ? y0 : this.room(y1) ? y1 : null; if (y === null) return false; if (y === y1) this.side = -r;
    this.run = 0; this.slipC = 1.5-this.level*.15; this.slipT = .46; this.sx = Math.sin(y); this.sz = Math.cos(y); S.C.cancel(a); a.act = null; a.stun = 0; this.gesture('crew_slip', .46); if (a.act) a.act.mirror = this.side > 0; this.wait = Math.min(this.wait, .2); S.W.emit('slip', { actor: a, p: a.p }); this.slipped(); return true;
  }
  slipped() {}
  // could they still get out of the way, or are they lying, falling, striking, wide open
  get nimble() { const a = this.a, r = a.act; return !a.scripted && this.open <= 0 && this.slipC <= 0 && this.T.slipT <= 0 && a.grounded !== false && !(a.blind > 0) && !(r?.move && !r.react) && r?.name !== 'lying' && r?.name !== 'rise'; }
  // ---- tools: o.by is 'bolt', 'charge' (the big shot), 'beam' (strikes ten times a second while it is on them) or 'dart'. true: it met them and I did the rest, false: stopped or dodged, undefined: a hit like any other
  tooled() { return undefined; }
  row() { const t = this.S.W.time; if (t-this.shotT > 1.6) this.shots = 0; this.shotT = t; return ++this.shots; }      // the how manyeth without a pause
  // it rings on something in front of them
  ping(dx, dz, high, force) { const a = this.a, S = this.S; this.e[0] = a.p[0]-dx*.5; this.e[1] = a.p[1]+high; this.e[2] = a.p[2]-dz*.5; S.W.fx?.spark?.('parry', this.e, [-dx, .3, -dz], 'choir'); S.W.emit('clang', { p: [this.e[0], this.e[1], this.e[2]], force, actor: a }); S.W.ai.brain.spot(a); }
  // armour, a door, a palm, a mote was in the way of a blow that ignored the beat. The third one in a row is answered
  rang() { const t = this.S.W.time; if (t-this.ringT > 1.6) this.rings = 0; this.ringT = t; if (++this.rings >= (this.level > 3 ? 2 : 3)) { this.rings = 0; this.due = true; } }
  kit() { const l = this.S.listOf(this.kind, this.a.lastMove); return l.length ? l : this.S.listOf(this.kind, ''); }      // whoever knows only one blow may repeat it
  room(y) { const a = this.a, p = this.q; p[0] = a.p[0]+Math.sin(y)*2.1; p[1] = a.p[1]; p[2] = a.p[2]+Math.cos(y)*2.1; return this.S.W.ai.nav.node(p, 0, 1) >= 0; }
  slipping(dt) { const q = this.T; if (this.slipC > 0) this.slipC -= dt; if (q.slipT <= 0) return false; const a = this.a, r = a.act; q.slipT -= dt; if (r?.clip !== 'crew_slip') { this.slipT = 0; return false; } r.t += dt; r.phase = Math.min(3, r.t/r.wind*3); const v = 7.4*Math.max(0, this.slipT/.46); a.v[0] = this.sx*v; a.v[2] = this.sz*v; a.yaw += clamp(wrap(this.toHero()-a.yaw), -dt*12, dt*12); this.slide(dt); if (this.slipT <= 0) { this.end(); this.comeback(); } return true; }
  // whoever is hit without rhythm answers: out of the slip straight into a blow, announced like any other
  comeback() { const a = this.a, S = this.S; if (!this.fighting || !this.sees() || S.H.hp <= 0 || S.W.beat.broken > 0 || S.busy() >= S.most(this.level)) return false; const d = this.far(), l = this.kit(), k = Math.floor(S.rand()*l.length); for (let i = 0; i < l.length; i++) { const m = l[(k+i)%l.length]; if (d >= m.min && d <= m.max+.5 && S.C.attack(a, m.name)) { S.took(); return true; } } return false; }
  // it holds a moment past the contact: combat waits that long for a late parry, and a hit in between would take the blow back
  // once a blow is on its way, hits without rhythm do not stop it any more, the end of such a chain neither: it has to be parried, dodged, or broken on the beat, with a heavy hit or a burst. Beginners of the street never get that far
  brace(o) { const a = this.a, r = a.act; a.firm = this.loud; if (!idle(o) || this.open > 0 || !r?.move || r.react || r.left < -(r.move.active ?? .08)-.05 || this.k.role === 'street' && this.level < 3) return; a.firm = 3; }
  parried() { this.open = Math.max(this.open, 1.1); return false; }
  advance() { return false; }
  move() { return false; }
  live() {}
  lost() {}
  // ---- the words of the plan, for the minds
  set(st) { this.st = st; this.stT = 0; }
  get fighting() { return this.a.mode === 'fight' && !this.a.dead; }
  get free() { const a = this.a; return !a.act && !(a.stun > 0) && !(a.blind > 0) && !(a.n.daze > 0) && !(a.n.lost > 0) && !(a.n.dodge > 0) && a.grounded !== false; }
  far() { const a = this.a.p, h = this.S.H.p; return len(a[0]-h[0], a[2]-h[2]); }
  sees() { return this.a.n.sees > 0; }
  toHero() { const a = this.a.p, h = this.S.H.p; return Math.atan2(h[0]-a[0], h[2]-a[2]); }
  // did it come from in front of them? dx, dz: the way the blow goes
  front(dx, dz, wide = -.2) { return dx*Math.sin(this.a.yaw)+dz*Math.cos(this.a.yaw) < wide; }
  // the clock of a blow of my own: it lands on its beat, turning after him until `lock` seconds before
  count(act, dt, lock = .1, turn = 7) {
    const C = this.S.C, a = this.a; act.t += dt; act.left -= dt; if (act.left <= 0) return false;
    if (!act.swung) { const e = C.beatIn(act.on-C.beat().count)+(act.move.off ?? 0)*60/C.beat().bpm-act.left; if (Math.abs(e) < .14) { act.left += e*Math.min(1, dt*9); act.wind = act.t+act.left; } }
    if (act.left > lock) { const w = wrap(this.toHero()-a.yaw); a.yaw += clamp(w, -dt*turn, dt*turn); act.dx = Math.sin(a.yaw); act.dz = Math.cos(a.yaw); }
    if (act.left <= act.move.swing && !act.swung) { act.swung = true; this.S.cue(a, act); } return true;
  }
  // jumps at him: off the ground with the swing, down at him on the beat, and on past him
  leap(act, dt, high = 1.5, past = 2.2) {
    const S = this.S, a = this.a, m = act.move, H = act.target; if (act.left > m.swing) { this.count(act, dt, .1, 8); this.still(dt); this.slide(dt); if (act.left <= m.swing) { for (let i = 0; i < 3; i++) this.s[i] = a.p[i]; const d = Math.max(.1, this.far()-1.0); this.e[0] = a.p[0]+act.dx*d; this.e[1] = H.grounded ? H.p[1] : a.p[1]; this.e[2] = a.p[2]+act.dz*d; } return true; }
    this.count(act, dt, 9, 0); const k = clamp(1-act.left/m.swing, 0, 1); if (act.left > 0) { a.v[0] = a.v[1] = a.v[2] = 0; for (let i = 0; i < 3; i++) a.p[i] = this.s[i]+(this.e[i]-this.s[i])*k+(i === 1 ? Math.sin(k*Math.PI*.82)*high : 0); a.grounded = false; S.solid.push(a.p, a.r, a.h); return true; }
    const s = -act.left, dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (!act.met && s < m.active && d < m.reach && Math.abs(H.p[1]-a.p[1]) < 1.7) { act.met = true; S.C.contact(a, H, act, m); if (a.act !== act) return true; }
    if (s < m.active+.12) { a.v[0] = act.dx*past*3; a.v[2] = act.dz*past*3; } else this.still(dt); this.slide(dt); if (a.act === act && s > m.active+m.recover) this.end(); return true;
  }
  still(dt) { const v = this.a.v, f = Math.exp(-9*dt); v[0] *= f; v[2] *= f; }
  slide(dt) { const a = this.a; moveActor(this.S.solid, a, dt, FALLS); if (a.grounded) this.airT = 0; else if ((this.airT += dt) > .35) { this.airT = 0; this.S.C.throwBody(a, 1.5, 0, a.act?.dx ?? 0, a.act?.dz ?? 1); return false; } return true; }
  end() { const a = this.a; if (!a.act?.react) { a.act = null; a.state = ''; } }
  // the legs run under a clip that only holds the arms: used while they are carried by their own momentum
  runUnder(clip, phase, speed, dt) { const a = this.a, b = a.body, act = a.act; if (!b || !act) return; act.still = act.posed = true; a.phase = (a.phase+speed*dt/strideOf('run', speed, b))%1; RUN.phase = a.phase; RUN.speed = speed; const top = this.S.C.pose.preview(b, clip, phase, act.mirror, a.figure), legs = b.pose(run, this.S.W.time, RUN); b.mask(legs, top, 1, b.UPPER); }
  // something done with the hands that is not a blow: combat plays the clip, I count
  gesture(clip, secs) { const a = this.a; if (a.act) return false; a.act = pose('gesture', clip, secs); a.v[0] = a.v[2] = 0; this.S.C.pose.start(a, a.act, .2); return true; }
  gesturing(dt, turn = 0) { const a = this.a, r = a.act; if (r?.name !== 'gesture') return false; r.t += dt; r.phase = Math.min(3, r.t/r.wind*3); if (turn) { const w = wrap(this.toHero()-a.yaw); a.yaw += clamp(w, -dt*turn, dt*turn); } if (r.t >= r.wind) this.end(); return true; }
  // where a joint is in the world, from this picture's own matrices
  joint(name, o, out = 0) { const a = this.a, b = a.body; if (!b) { o[0] = a.p[0]; o[1] = a.p[1]+1.1; o[2] = a.p[2]; return o; } const S = this.S.W.figures.matrices(a), i = b.index[name], m = i*16, x = b.J[i*3], y = b.J[i*3+1]-out, z = b.J[i*3+2]; for (let k = 0; k < 3; k++) o[k] = S[m+k]*x+S[m+4+k]*y+S[m+8+k]*z+S[m+12+k]; return o; }
  axis(name, col, o) { const a = this.a, b = a.body; if (!b) { o[0] = Math.sin(a.yaw); o[1] = 0; o[2] = Math.cos(a.yaw); return o; } const S = this.S.W.figures.matrices(a), m = b.index[name]*16+col*4, l = 1/(a.scale ?? 1); o[0] = S[m]*l; o[1] = S[m+1]*l; o[2] = S[m+2]*l; return o; }
  // ---- giving up. Nobody here fights to the end: 'hands' puts them up and sits down, 'run' leaves, 'bow' ends it with respect, 'kneel' has had enough
  yield(how, words) { const a = this.a, S = this.S; if (a.dead || this.gone) return; S.C.cancel(a); a.act = null; this.gone = how; this.goneT = 0; if (words) S.say(a, words); a.v[0] = a.v[2] = 0; a.stun = 0; a.n.found = true; S.C.finish(a, S.H, a.p); a.hp = 0; S.W.emit('gaveup', { actor: a, how }); if (how === 'run') { a.n.doing = 'idle'; S.away(a); } else a.act = pose('gaveup', how === 'bow' ? 'crew_bow' : how === 'kneel' ? 'crew_spent' : 'crew_hands_up', 1); if (a.act) S.C.pose.start(a, a.act, .22); }
  // after they gave up
  after(dt) {
    const a = this.a, act = a.act; if (!this.gone) return; this.goneT += dt;
    if (this.gone === 'run') { if (a.act) { this.gone = 'down'; return; } this.S.W.ai.walk.update(a, dt); const s = a.m.sp; if (s > .05) a.phase = (a.phase+s*dt/strideOf(s > 2.8 ? 'run' : 'walk', Math.max(.3, s), a.body))%1; if (a.m.mode !== 1 && this.goneT%2 < dt) this.S.away(a); if (this.goneT > 1.5 && (this.S.unseen(a) || this.far() > 46)) { this.fled = true; this.S.drop(this); } return; }
    if (act?.name !== 'gaveup') return; act.phase = Math.min(1, act.phase+dt/(this.gone === 'bow' ? 2.6 : .7)); if (this.gone === 'hands' && this.goneT > 2.6 && act.clip !== 'crew_spent') { act.clip = 'crew_spent'; act.phase = 0; this.S.C.pose.start(a, act, .4); } if (this.goneT > 5 && act.phase >= 1) act.still = true;
  }
}
// something in the right (or left) fist, its +y along the grip and its +z away from the forearm
const H0 = [0, 0, 0], T0 = [0, 0, 0], M = new Float32Array(16);
const HAND = { R: 'handR', L: 'handL' }, FORE = { R: 'foreR', L: 'foreL' }, G0 = [0, 0, 0], AHEAD = [0, 0, 1];
// a matrix that stands at `at`, its y along `up`, its z as far away from `off` as that allows
function stand(o, up, off, at) { let x = up[0], y = up[1], z = up[2], l = 1/(Math.sqrt(x*x+y*y+z*z) || 1); x *= l; y *= l; z *= l; let p = z*off[1]-y*off[2], q = x*off[2]-z*off[0], r = y*off[0]-x*off[1]; l = 1/(Math.sqrt(p*p+q*q+r*r) || 1); p *= l; q *= l; r *= l; o[0] = p; o[1] = q; o[2] = r; o[3] = 0; o[4] = x; o[5] = y; o[6] = z; o[7] = 0; o[8] = q*z-r*y; o[9] = r*x-p*z; o[10] = p*y-q*x; o[11] = 0; o[12] = at[0]; o[13] = at[1]; o[14] = at[2]; o[15] = 1; }
function turn(S, m, g, o) { const x = g[0], y = g[1], z = g[2]; o[0] = S[m]*x+S[m+4]*y+S[m+8]*z; o[1] = S[m+1]*x+S[m+5]*y+S[m+9]*z; o[2] = S[m+2]*x+S[m+6]*y+S[m+10]*z; }
export function held(c, P, form, light, k, side = 'R') { const a = c.a, b = a.body; if (!b) return; c.joint(HAND[side], H0, .075); c.axis(FORE[side], 1, T0); const F = c.S.W.figures, G = F.defs[a.figure].grip; turn(F.matrices(a), b.index[HAND[side]]*16, G?.[side] ?? G?.R ?? AHEAD, G0); stand(M, G0, T0, H0); P.put(form, M, 0, light, k); }
// something long between both hands: +z from the right hand to the left, `ahead` metres further on
const L1 = [0, 0, 0], R1 = [0, 0, 0];
export function between(c, o, ahead = .12, drop = .08) { const a = c.a; c.joint('handL', L1, .06); c.joint('handR', R1, .06); let dx = L1[0]-R1[0], dy = L1[1]-R1[1], dz = L1[2]-R1[2], l = Math.sqrt(dx*dx+dy*dy+dz*dz); if (l < .12) { dx = Math.sin(a.yaw); dy = 0; dz = Math.cos(a.yaw); l = 1; } dx /= l; dy /= l; dz /= l; const h = Math.sqrt(dx*dx+dz*dz) || .01, rx = dz/h, rz = -dx/h; o[0] = rx; o[1] = 0; o[2] = rz; o[3] = 0; o[4] = -dy*dx/h; o[5] = h; o[6] = -dy*dz/h; o[7] = 0; o[8] = dx; o[9] = dy; o[10] = dz; o[11] = 0; o[12] = (L1[0]+R1[0])/2+dx*ahead; o[13] = (L1[1]+R1[1])/2-drop; o[14] = (L1[2]+R1[2])/2+dz*ahead; o[15] = 1; return o; }
