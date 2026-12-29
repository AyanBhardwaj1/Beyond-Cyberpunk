// What every machine has in common: a place among the actors, damage, lamps, springs, words, and a steady light of its own.
import { clamp, wrap } from '../engine/math.js';
import { Rig, $ } from './rig.js';
import { MOOD, WORDS } from './tune.js';
import { line } from './hits.js';
let serial = 0;
export const thin = b => b.kind === 'rail' || b.kind === 'sign' || b.kind === 'post' || b.kind === 'canopy';
export const hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);
// a spring that remembers its speed: s = [value, speed]
export const spring = (s, to, k, c, dt) => { if (dt < .025) s[1] += ((to-s[0])*k-s[1]*c)*dt; else s[1] = (s[1]+dt*k*(to-s[0]))/(1+dt*c+dt*dt*k); s[0] += s[1]*dt; };      // long steps far away: the form that cannot run off
export function createMachine(X, kind, p, { yaw = 0, r = .8, h = 1.6, hp = 100, name = 'Machine', middle = 1, radius = 1.8 } = {}) {
  const { W } = X, def = X.skin.info[kind], rig = new Rig(def), C = W.combat, words = WORDS[kind] ?? {}, lamps = new Float32Array(24), want = new Float32Array(24), light = { p: [0, 0, 0], color: [1, .7, .4], r: 9, power: 0, age: 0, life: 1e9 }; let speakAt = -99, lit = false, last = '';
  const body = { def: { sockets: {} }, J: rig.J, index: {}, cur: null, count: rig.n, dim: { scale: 1 }, keep: () => null, pose() {}, blend() {}, evaluate() {}, write(place, out) { out.set(rig.m); }, socket: () => [a.p[0], a.p[1]+h*.7, a.p[2]] };
  const a = { id: kind+(++serial), team: 'choir', figure: kind, machine: true, p: [p[0], p[1], p[2]], v: [0, 0, 0], yaw, r, h, hp, maxHp: hp, weight: 3, grounded: false, wall: null, hidden: false, asleep: false, flash: 0, seams: 1, seams0: 1, state: '', stun: 0, blind: 0, poise: 0, dead: false, gone: false, alert: 0, mode: 'calm', group: null, channel: null, act: null, hurtAt: -9, voice: name, body, pal: new Float32Array(64), glow: new Float32Array(64), torch: { p: [p[0], p[1]+1, p[2]], d: [0, 0, 1], on: 0, range: 20, angle: .24, kind: 'lamp', actor: null } };
  a.torch.actor = a; const M = { a, rig, C, kind, lamps, light, words, draw: { kind, rig, lamps, flash: 0, hurt: 0, seed: serial*3.7, c: [0, 0, 0], r: radius }, stay: 0, home: [p[0], p[1], p[2]],
    // posing is the dear part. foes.js says how often (every, in seconds, by distance); between two poses the whole machine glides along with its place. due(dt): seconds since the last pose, or 0 when it is not time yet
    every: 0, since: 0, at: a.p, stood: new Float64Array(3), moved: new Float64Array(3),
    due(dt) { const q = M.at, s = M.stood, m = M.moved; M.since += dt; if (M.since+.004 < M.every && !a.act && !a.flash) { const x = q[0]-s[0]-m[0], y = q[1]-s[1]-m[1], z = q[2]-s[2]-m[2]; m[0] += x; m[1] += y; m[2] += z; $[0] = x; $[1] = y; $[2] = z; rig.drift(); return 0; } for (let i = 0; i < 3; i++) { s[i] = q[i]; m[i] = 0; } const h = M.since; M.since = 0; return h; },
    lamp(i, c) { const o = i*3, k = $[0]; want[o] = c[0]*k; want[o+1] = c[1]*k; want[o+2] = c[2]*k; },
    say(key, gap = 0) { const l = words[key]; if (!l || W.time < speakAt+gap || (gap && W.time < X.quiet)) return false; let i = Math.floor(X.rand()*l.length); if (l.length > 1 && l[i] === last) i = (i+1)%l.length; const text = last = l[i], secs = 1.3+text.length*.055; speakAt = W.time; X.quiet = W.time+secs+2.5; if (hyp(a.p[0]-W.hero.p[0], a.p[1]-W.hero.p[1], a.p[2]-W.hero.p[2]) < 45) W.emit('say', { who: name, text, secs, actor: a, p: a.p }); return true; },
    noise(what, k = 1) { W.emit('machine', { kind, what, k, p: a.p, actor: a }); },
    // an attack, in the form combat, the interface and the sound already understand
    attack(move, H = W.hero) { const mv = C.moves[move], dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = Math.hypot(dx, dz) || 1; a.act = { move: mv, name: move, clip: mv.clip, mirror: false, t: 0, wind: mv.windup, left: mv.windup, on: 0, target: H, dx: dx/d, dz: dz/d, free: false, feint: false, met: false, hit: false, blow: 0, swung: false, missed: false, still: true, posed: true }; W.emit('tell', { from: a, to: H, t: mv.windup, parry: mv.parry, move, feint: false }); return a.act; },
    // moves its clock on; true while there is still time before contact
    tick(dt) { const r = a.act; if (!r) return false; r.t += dt; r.left -= dt; if (!r.swung && r.left <= r.move.swing) { r.swung = true; W.emit('swing', { from: a, to: r.target, t: r.left, parry: r.move.parry, move: r.name, color: r.move.parry === 'no' ? NO : YES }); } return r.left > 0; },
    meet() { const r = a.act, H = r.target, dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = Math.hypot(dx, dz) || 1; r.met = true; r.dx = dx/d; r.dz = dz/d; C.contact(a, H, r, r.move); },
    // damage by combat's rules; returns true when that was the last of it
    hurt(from, o, dx, dz, k = 1, at) { const dmg = (o.damage ?? 0)*(o.beat ? 1.5 : 1)*(o.scale ?? 1)*k, q = at ?? o.p ?? [a.p[0]-dx*r*.7, clamp((from?.p[1] ?? a.p[1])+1.2, a.p[1]+.2, a.p[1]+h*.85), a.p[2]-dz*r*.7]; a.hp -= dmg; a.flash = o.kind === 'light' ? .12 : .2; a.hurtAt = W.time; const out = a.hp <= 0; if (from) C.impact(from, a, o, q, dx, dz, dmg, out); if (out) { a.act = null; C.finish(a, from, q); } return out; },
    // sees him: 0..1 how clearly, from the lamp's place along its direction
    sees(q, d, range, angle, wide = 0) { const H = W.hero, x = H.p[0]-q[0], y = H.p[1]+1-q[1], z = H.p[2]-q[2], l = hyp(x, y, z); if (l > range || H.dead) return 0; const c = (x*d[0]+y*d[1]+z*d[2])/(l || 1), off = Math.acos(clamp(c, -1, 1)), far = off > angle && !(wide && l < wide); if (far && l > 22) return 0; eye[0] = H.p[0]; eye[1] = H.p[1]+1.1; eye[2] = H.p[2]; if (!W.city.solid.clear(q, eye, thin)) return 0; const E = Math.max(W.ai.eyes?.exposure ?? .5, H.crouch ? 0 : .10+.0030*(H.lumen ?? 60)), sp = hyp(H.v[0], H.v[1], H.v[2]), move = clamp((sp-.5)/2.5); if (far) return E < .18 ? 0 : clamp(E*.75+move*.1)*(1-l/26);      // outside the lamp's cone it still notices somebody who shines, and his seams do. Crouch, and they go dark
      return l < 2.4 ? 1 : clamp(.06+E*.9+(off < angle ? move*.75 : 0))*(1-.5*l/range); },
    ground(x, y, z, down = 40) { const g = W.city.solid.ground(x, y, z, down); return g ? g.p[1] : null; },
    glowing(on, k = 1) { const F = W.light.flashes; if (on && !lit) { light.age = 0; F.unshift(light); lit = true; } else if (!on && lit) { light.age = 2e9; lit = false; } if (on) light.power = k; },      // first in the list: short flashes go before it
    shine(dt) { const e = 1-Math.exp(-dt*11); for (let i = 0; i < 24; i++) lamps[i] += (want[i]-lamps[i])*e; const D = M.draw; D.flash = a.flash; D.hurt = clamp(1-a.hp/a.maxHp)*.8; D.c[0] = a.p[0]; D.c[1] = a.p[1]+middle; D.c[2] = a.p[2]; } };
  // what gadgets leave behind: burn() adds up the time a beam stays on one place, tally() the bolts within two seconds, snag is the time until which a dart holds something
  let hot = '', hotAt = -9, heat = 0, bolts = 0, boltAt = -9; M.snag = -1; M.snagged = () => M.snag > W.time; M.cool = () => { heat = bolts = 0; };
  M.burn = (k, at) => { if (at !== hot || W.time-hotAt > .35) heat = 0; hot = at; hotAt = W.time; return heat += k.secs ?? .1; }; M.tally = () => { if (W.time-boltAt > 2) bolts = 0; boltAt = W.time; return ++bolts; };
  a.foe = { struck: () => false, advance() {}, parried() {}, react() {}, stop: () => .5, line: (o, d, most, r) => a.hidden ? -1 : line(M, o, d, most, r), machine: M };
  return M;
}
const eye = [0, 0, 0], YES = [.25, .85, 1], NO = [1, .30, .22];
