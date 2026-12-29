// Picks and blends the clips for one body. One clip is evaluated in steady state, two while blending. Head turns, flinches and
// surprise are added on top by a thin wrapper round the rig, so every clip gets them for free.
import * as K from './clips.js';
import { strideOf, carry } from '../body.js';
import { clamp, damp, smooth } from '../engine/math.js';
import { hypot, TYPE } from './tune.js';
const ADD = { hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0] }, arms = { swing: 0, out: 0, bend: 0, fade: 0 };
// the same rig with the extra turns mixed in. It inherits everything else (grip, hand, foot ..), so new calls on the rig keep working
const dress = R => Object.assign(Object.create(R), { rot(b, x = 0, y = 0, z = 0) { const a = ADD[b]; a ? R.rot(b, x+a[0], y+a[1], z+a[2]) : R.rot(b, x, y, z); }, arm(s, a = 0, b = 0, c = 0, d = 0) { R.arm(s, a+arms.swing, b+arms.out, c, d+arms.bend); },
  // the same two with their numbers in R.n (see R.turn in body.js)
  turn(b) { const a = ADD[b]; if (a) { const n = R.n; n[0] += a[0]; n[1] += a[1]; n[2] += a[2]; } R.turn(b); }, limb(s, arm) { if (arm) { const n = R.n; n[0] += arms.swing; n[1] += arms.out; n[3] += arms.bend; } R.limb(s, arm); } });
const DO = { talk: K.talk, lean: K.lean, sit: K.sit, rain: K.rain, look: K.idle, idle: K.idle, search: K.searching, peer: K.peer, kneel: K.kneel, huddle: K.huddle, raise: K.raise, count: K.count, captive: K.captive, watch: K.watch, cower: K.cower, cover: K.crouchIdle, shelter: K.shelter, thanks: K.thanks, fight: K.stance, folded: K.folded, startled: K.startled };
export function createAnimate(X) {
  const { W, nerve } = X, beat = nerve.beat, H1 = [0, 0, 0], ctx = { phase: 0, speed: 0, move: [0, 1], turn: 0, lean: 0, k: 1, beat: 0, beats: 0, pulse: 0, big: false, seed: 0, lamp: false, coil: 0 }; let now = null; const V = new Float64Array(3), OUT = [.8, -.8, -.2];      // V: torch, look yaw, look pitch. Kept there because a decimal number in a variable of the outer function is made anew at every write
  const G1 = [0, 0, 0], SELF = new Set([K.run, K.hunt, K.flee, K.raise, K.patrol, K.wary, K.circle]);
  const layer = (R, t, c) => {
    now(R.q ??= dress(R), t, c); const torch = V[0], ly = V[1], lp = V[2], k = R.dim.arm/.518, y = R.dim.shoulderY, s = Math.sin(ly), o = Math.cos(ly);
    if (R.body.def.carry) { if (!SELF.has(now)) carry(R, now === K.kneel ? -.24*R.dim.scale : now === K.sit ? -.40*R.dim.scale : 0, now === K.stance ? .16 : .05); return; }      // the pole stays upright whatever the rest of the body does
    if (torch > .02) { H1[0] = (s*.40+o*.15)*k; H1[1] = y-.05*k+Math.sin(lp)*.30*k; H1[2] = (o*.40-s*.15)*k; R.hand('L', H1, OUT); R.ik('handL', torch); G1[0] = s; G1[1] = Math.tan(clamp(lp, -.9, .9)); G1[2] = o; R.grip('L', G1, torch); }
  };
  // turn the searchlight on its yoke so the drum faces the way the light goes
  const B0 = [0, 0, 0], U0 = [0, 0, 0], F1 = [0, 0, 0], X0 = [0, 0, 0], X1 = [0, 0, 0], U1 = [0, 0, 0], M = new Float64Array(9), qa = new Float64Array(4), cross = (a, b, o) => { o[0] = a[1]*b[2]-a[2]*b[1]; o[1] = a[2]*b[0]-a[0]*b[2]; o[2] = a[0]*b[1]-a[1]*b[0]; }, unit = v => { const l = 1/(Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]) || 1); v[0] *= l; v[1] *= l; v[2] *= l; return v; };
  function aimLamp(a, b) {
    const S = b.def.sockets, i = b.index.lamp, p = b.index.pole; if (!S?.beam || i === undefined || p === undefined) return; b.evaluate(); const g = b.def.grip?.R ?? U1, q = b.wq, sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), d = a.torch.d;
    for (let c = 0; c < 3; c++) { B0[c] = S.beam[1][c]-S.lamp[1][c]; U0[c] = g[c]; } unit(B0); cross(U0, B0, X0); unit(X0); cross(B0, X0, U0); F1[0] = d[0]*cs-d[2]*sn; F1[1] = d[1]; F1[2] = d[0]*sn+d[2]*cs; unit(F1); U1[0] = 0; U1[1] = 1; U1[2] = 0; cross(U1, F1, X1); unit(X1); cross(F1, X1, U1);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M[r*3+c] = X1[r]*X0[c]+U1[r]*U0[c]+F1[r]*B0[c];
    const t = M[0]+M[4]+M[8]; if (t > 0) { const s = Math.sqrt(t+1)*2; qa[3] = s/4; qa[0] = (M[7]-M[5])/s; qa[1] = (M[2]-M[6])/s; qa[2] = (M[3]-M[1])/s; } else if (M[0] > M[4] && M[0] > M[8]) { const s = Math.sqrt(1+M[0]-M[4]-M[8])*2; qa[3] = (M[7]-M[5])/s; qa[0] = s/4; qa[1] = (M[1]+M[3])/s; qa[2] = (M[2]+M[6])/s; } else if (M[4] > M[8]) { const s = Math.sqrt(1+M[4]-M[0]-M[8])*2; qa[3] = (M[2]-M[6])/s; qa[0] = (M[1]+M[3])/s; qa[1] = s/4; qa[2] = (M[5]+M[7])/s; } else { const s = Math.sqrt(1+M[8]-M[0]-M[4])*2; qa[3] = (M[3]-M[1])/s; qa[0] = (M[2]+M[6])/s; qa[1] = (M[5]+M[7])/s; qa[2] = s/4; }
    const x = -q[p*4], y = -q[p*4+1], z = -q[p*4+2], w = q[p*4+3], o = b.cur.q, n = i*4; o[n] = w*qa[0]+x*qa[3]+y*qa[2]-z*qa[1]; o[n+1] = w*qa[1]-x*qa[2]+y*qa[3]+z*qa[0]; o[n+2] = w*qa[2]+x*qa[1]-y*qa[0]+z*qa[3]; o[n+3] = w*qa[3]-x*qa[0]-y*qa[1]-z*qa[2]; b.use(b.cur);
  }
  return {
    setup(a) { const D = W.figures?.defs?.[a.figure]; if (W.figures?.Body && D) { a.body = new W.figures.Body(D); a.anim = { hold: a.body.keep(), fade: 0, len: .25, fn: null, skip: 0, t: Math.random()*9, owned: false, acc: 0 }; } a.phase = Math.random(); },
    // gait phase follows real distance, so feet stay planted. Runs even without a body: the march uses it
    phase(a, dt) { const m = a.m, sp = m.sp; m.gait = m.gait === 'run' ? sp > 2.5 ? 'run' : 'walk' : sp > 3.1 ? 'run' : 'walk'; if (sp > .05) a.phase = (a.phase+sp*dt/strideOf(m.gait, Math.max(sp, .3), a.body))%1; },
    // calm walkers fall into step with the pulse: a factor on the walking speed
    inStep(a) { return 1+.13*Math.sin((beat.phase-a.phase)*6.283); },
    update(a, dt, d) {
      const b = a.body, s = a.anim; if (!b) return; const far = d === undefined ? a.n.far : d; if (a.act) { s.owned = true; return; }
      if (s.owned) { s.owned = false; s.hold.copy(b.cur); s.fade = s.len = .30; s.fn = null; s.skip = 0; }
      s.t += dt; s.acc = (s.acc ?? 0)+dt; if (--s.skip > 0 || W.last === false) return; s.skip = far > 45 ? 6 : far > 25 ? 3 : far > 18 ? 2 : 1; const step = s.acc; s.acc = 0;
      const n = a.n, m = a.m, civ = a.team === 'civ', sp = m.sp, fight = a.mode === 'fight', big = a.figure === 'choir_brute', cantor = a.figure === 'choir_lantern', off = civ || n.nerves > .4 || n.lost > 0; let fn, k = 1, t = off ? s.t+n.seed : (beat.count+beat.phase)*1.0134;
      if (m.hop > 0) fn = K.run; else if (sp > .22) { if (civ) fn = n.scared > 0 ? sp > 2.4 ? K.flee : K.wary : m.gait === 'run' ? K.run : K.stroll; else if (m.gait === 'run') fn = n.dodge > 0 ? K.aside : K.hunt; else fn = fight ? K.circle : a.mode !== 'calm' || n.wary > 0 || n.nerves > .3 || a.group?.wary > 0 ? K.wary : K.patrol; }
      else { fn = DO[n.doing] ?? K.idle; if (n.doing === 'talk') { k = n.talkK = damp(n.talkK ?? 0, n.talk, 5, step); if (!n.talk && n.seed > 50) fn = K.folded; } else if (n.doing === 'captive') k = n.grip ?? .5; else if (n.doing === 'thanks') t = n.doT ?? 0; if (n.startle > .35 && !fight && n.doing !== 'captive') { fn = K.startled; k = smooth(.2, .7, n.startle); } }
      if (fn !== s.fn) { if (s.fn) { s.hold.copy(b.cur); s.len = s.fade = n.startle > .5 ? .13 : fight ? .18 : .34; } s.fn = fn; }
      const f = n.flinch, g = n.startle, tw = n.seed > 50 ? 1 : -1; const ly = Math.min(1.2, Math.max(-1.2, n.lookYaw)), lp = n.lookPitch; V[1] = ly; V[2] = lp; const el = sp < .22 && (n.doing === 'kneel' || n.doing === 'captive' || n.doing === 'cower' || n.doing === 'sit') ? .45 : 1; ADD.head[1] = ly*.46*el; ADD.neck[1] = ly*.20*el; ADD.chest[1] = ly*.20*el+.16*f*tw; ADD.spine[1] = ly*.12*el; ADD.hips[1] = 0;
      ADD.head[0] = -lp*.46*el-.10*f; ADD.neck[0] = -lp*.26*el+.16*f; ADD.chest[0] = -lp*.18*el+.26*f-.10*g; ADD.spine[0] = -lp*.08*el+.20*f-.05*g; ADD.head[2] = .10*f*tw; ADD.chest[2] = .10*f*tw; const pulse = off ? 0 : beat.pulse; ADD.hips[2] = !civ && !fight && sp < .2 ? .022*Math.sin((beat.count+beat.phase)*Math.PI)*(1-n.nerves) : 0; arms.swing = .25*g+.2*f; arms.out = .12*g+.1*f; arms.bend = .55*g+.35*f;
      V[0] = civ || cantor ? 0 : a.torch.on*(n.doing === 'kneel' ? .3 : .95); ctx.phase = a.phase; ctx.speed = Math.max(sp, .25); const l = Math.sqrt(m.fwd*m.fwd+m.side*m.side) || 1; ctx.move[0] = m.side/l; ctx.move[1] = m.fwd/l; if (!m.dirX && !m.dirZ) { m.dirX = ctx.move[0]; m.dirZ = ctx.move[1]; } m.dirX = damp(m.dirX, ctx.move[0], 10, step); m.dirZ = damp(m.dirZ, ctx.move[1], 10, step); ctx.move[0] = m.dirX; ctx.move[1] = m.dirZ;
      ctx.turn = clamp(m.turn/4, -1, 1); ctx.lean = clamp(m.turn*sp/22, -1, 1); ctx.k = k; ctx.beat = beat.phase; ctx.beats = beat.count+beat.phase; ctx.pulse = pulse; ctx.big = big; ctx.seed = n.seed; ctx.lamp = cantor; n.coil = damp(n.coil ?? 0, n.role === 'go' ? 1 : 0, 9, step); ctx.coil = n.coil; now = fn; const pose = b.pose(layer, t, ctx);
      if (s.fade > 0) { s.fade -= step; if (s.fade > 0) b.blend(s.hold, pose, smooth(0, 1, 1-s.fade/s.len)); }
      if (cantor && far < 45) aimLamp(a, b);
    },
  };
}
