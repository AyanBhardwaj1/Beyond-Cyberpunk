// Picks and blends the clips for one body. One clip is evaluated in steady state, two while blending. Head turns, flinches and
// surprise are added on top by a thin wrapper round the rig, so every clip gets them for free.
import * as K from './clips.js';
import { strideOf } from '../body.js';
import { clamp, damp, smooth } from '../engine/math.js';
import { TYPE } from './tune.js';
const ADD = { hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0] }, arms = { swing: 0, out: 0, bend: 0, fade: 0 }; let cur = null;
const Q = { get dim() { return cur.dim; }, get body() { return cur.body; }, rot(b, x = 0, y = 0, z = 0) { const a = ADD[b]; a ? cur.rot(b, x+a[0], y+a[1], z+a[2]) : cur.rot(b, x, y, z); }, quat: (b, v) => cur.quat(b, v), hips: (x, y, z) => cur.hips(x, y, z), hand: (s, p, o) => cur.hand(s, p, o), foot: (s, p, a, b, o) => cur.foot(s, p, a, b, o), ik: (l, w) => cur.ik(l, w), grip: (s, d, w) => cur.grip(s, d, w), fins: (a, b) => cur.fins(a, b), prop: (n, o) => cur.prop(n, o), arm: (s, a = 0, b = 0, c = 0, d = 0) => cur.arm(s, a+arms.swing, b+arms.out, c, d+arms.bend), leg: (s, a, b, c, d) => cur.leg(s, a, b, c, d) };
const DO = { talk: K.talk, lean: K.lean, sit: K.sit, rain: K.rain, look: K.idle, idle: K.idle, search: K.searching, peer: K.peer, kneel: K.kneel, huddle: K.huddle, raise: K.raise, count: K.count, captive: K.captive, watch: K.watch, cower: K.cower, shelter: K.shelter, thanks: K.thanks, fight: K.stance, folded: K.folded, startled: K.startled };
export function createAnimate(X) {
  const { W, nerve } = X, beat = nerve.beat, H1 = [0, 0, 0], ctx = { phase: 0, speed: 0, move: [0, 1], turn: 0, lean: 0, k: 1, beat: 0, beats: 0, pulse: 0, big: false, seed: 0, lamp: false, coil: 0 }; let now = null, torch = 0, ly = 0, lp = 0, lampArm = false;
  const layer = (R, t, c) => { cur = R; now(Q, t, c); if (torch > .02) { const k = R.dim.arm/.518, y = R.dim.shoulderY, s = Math.sin(ly), o = Math.cos(ly); H1[0] = (s*.40+o*.15)*k; H1[1] = y+(lampArm ? .02 : -.05)*k+Math.sin(lp)*.30*k; H1[2] = (o*.40-s*.15)*k; R.hand('L', H1, [.8, -.8, -.2]); R.ik('handL', torch); } };
  return {
    setup(a) { const D = W.figures?.defs?.[a.figure]; if (W.figures?.Body && D) { a.body = new W.figures.Body(D); a.anim = { hold: a.body.keep(), fade: 0, len: .25, fn: null, skip: 0, t: Math.random()*9, owned: false }; } a.phase = Math.random(); },
    // gait phase follows real distance, so feet stay planted. Runs even without a body: the march uses it
    phase(a, dt) { const m = a.m, sp = m.sp; m.gait = m.gait === 'run' ? sp > 2.5 ? 'run' : 'walk' : sp > 3.1 ? 'run' : 'walk'; if (sp > .05) a.phase = (a.phase+sp*dt/strideOf(m.gait, Math.max(sp, .3), a.body))%1; },
    // calm walkers fall into step with the pulse: a factor on the walking speed
    inStep(a) { return 1+.13*Math.sin((beat.phase-a.phase)*6.283); },
    update(a, dt, far) {
      const b = a.body, s = a.anim; if (!b) return; if (a.act) { s.owned = true; return; }
      if (s.owned) { s.owned = false; s.hold.copy(b.cur); s.fade = s.len = .30; s.fn = null; s.skip = 0; }
      s.t += dt; s.acc = (s.acc ?? 0)+dt; if (--s.skip > 0) return; s.skip = far > 60 ? 6 : far > 32 ? 3 : far > 18 ? 2 : 1; const step = s.acc; s.acc = 0;
      const n = a.n, m = a.m, civ = a.team === 'civ', sp = m.sp, fight = a.mode === 'fight', big = a.figure === 'choir_brute', cantor = a.figure === 'choir_lantern', off = civ || n.nerves > .4 || n.lost > 0; let fn, k = 1, t = off ? s.t+n.seed : (beat.count+beat.phase)*1.0134;
      if (m.hop > 0) fn = K.run; else if (sp > .22) { if (civ) fn = n.scared > 0 ? sp > 2.4 ? K.flee : K.wary : m.gait === 'run' ? K.run : K.stroll; else if (m.gait === 'run') fn = K.hunt; else fn = fight ? K.circle : a.mode !== 'calm' || n.wary > 0 || n.nerves > .3 || a.group?.wary > 0 ? K.wary : K.patrol; }
      else { fn = DO[n.doing] ?? K.idle; if (n.doing === 'talk') { k = n.talkK = damp(n.talkK ?? 0, n.talk, 5, step); if (!n.talk && n.seed > 50) fn = K.folded; } else if (n.doing === 'captive') k = n.grip ?? .5; else if (n.doing === 'thanks') t = n.doT ?? 0; if (n.startle > .35 && !fight && n.doing !== 'captive') { fn = K.startled; k = smooth(.2, .7, n.startle); } }
      if (fn !== s.fn) { if (s.fn) { s.hold.copy(b.cur); s.len = s.fade = n.startle > .5 ? .13 : fight ? .18 : .34; } s.fn = fn; }
      const f = n.flinch, g = n.startle, tw = n.seed > 50 ? 1 : -1; ly = clamp(n.lookYaw, -1.2, 1.2); lp = n.lookPitch; const el = sp < .22 && (n.doing === 'kneel' || n.doing === 'captive' || n.doing === 'cower' || n.doing === 'sit') ? .45 : 1; ADD.head[1] = ly*.46*el; ADD.neck[1] = ly*.20*el; ADD.chest[1] = ly*.20*el+.16*f*tw; ADD.spine[1] = ly*.12*el; ADD.hips[1] = 0;
      ADD.head[0] = -lp*.46*el-.10*f; ADD.neck[0] = -lp*.26*el+.16*f; ADD.chest[0] = -lp*.18*el+.26*f-.10*g; ADD.spine[0] = -lp*.08*el+.20*f-.05*g; ADD.head[2] = .10*f*tw; ADD.chest[2] = .10*f*tw; const pulse = off ? 0 : beat.pulse; ADD.hips[2] = !civ && !fight && sp < .2 ? .022*Math.sin((beat.count+beat.phase)*Math.PI)*(1-n.nerves) : 0; arms.swing = .25*g+.2*f; arms.out = .12*g+.1*f; arms.bend = .55*g+.35*f;
      torch = civ || (cantor && n.doing === 'raise') ? 0 : a.torch.on*(n.doing === 'kneel' ? .3 : cantor ? 1 : .92); lampArm = cantor; ctx.phase = a.phase; ctx.speed = Math.max(sp, .25); const l = Math.hypot(m.fwd, m.side) || 1; ctx.move[0] = m.side/l; ctx.move[1] = m.fwd/l; if (!m.dirX && !m.dirZ) { m.dirX = ctx.move[0]; m.dirZ = ctx.move[1]; } m.dirX = damp(m.dirX, ctx.move[0], 10, step); m.dirZ = damp(m.dirZ, ctx.move[1], 10, step); ctx.move[0] = m.dirX; ctx.move[1] = m.dirZ;
      ctx.turn = clamp(m.turn/4, -1, 1); ctx.lean = clamp(m.turn*sp/22, -1, 1); ctx.k = k; ctx.beat = beat.phase; ctx.beats = beat.count+beat.phase; ctx.pulse = pulse; ctx.big = big; ctx.seed = n.seed; ctx.lamp = cantor; n.coil = damp(n.coil ?? 0, n.role === 'go' ? 1 : 0, 9, step); ctx.coil = n.coil; now = fn; const pose = b.pose(layer, t, ctx);
      if (s.fade > 0) { s.fade -= step; if (s.fade > 0) b.blend(s.hold, pose, smooth(0, 1, 1-s.fade/s.len)); }
    },
  };
}
