// Where a shot, a beam or a body in flight meets a machine. One box for every bone (shapes.js), tested in the bone's own space, so it fits every pose and follows every leg.
//   actor.foe.line(o, d, most, r) -> metres along d (length 1) until something r thick touches it, or -1.      W.foes.mark { p, part, bone } says where, right after a hit: one object for all, copy it
//   part: 'eye' | 'plate' | 'joint' | 'fan' | 'drum' | 'body' | 'box' | 'hook' | 'lamp'
//   W.foes.ram(H, v, dt) -> null | { actor, p, speed, stop }: he flies into something. Call it before he is moved, with the velocity he is about to be moved with. It deals the blow, once for every pass. stop: the share of his speed that is gone. One object for all
// A blow that came through the air or out of a gadget says so: by: 'bolt' | 'charge' | 'beam' | 'dart' | 'ram', with p (where), part, d (direction), secs (a slice of a beam), charm ('frost' | 'net' | 'flash', a suit's kind of dart). What each does stands in the machine's own `shot`
import { SHAPES } from './shapes.js';
export const mark = { p: [0, 0, 0], part: '', bone: -1 };
const A = new Float64Array(3), B = new Float64Array(3);
const put = (o, d, t, part, bone) => { for (let i = 0; i < 3; i++) mark.p[i] = o[i]+d[i]*t; mark.part = part; mark.bone = bone; return t; };
// against a ball
export function ball(c, size, part, o, d, most, r = .05) { const x = c[0]-o[0], y = c[1]-o[1], z = c[2]-o[2], R = size+r, f = x*d[0]+y*d[1]+z*d[2], q = x*x+y*y+z*z-f*f; if (q > R*R) return -1; const t = f-Math.sqrt(R*R-q); if (t > most || f+R < 0) return -1; if (t < 0 && x*x+y*y+z*z > R*R) return -1; return put(o, d, Math.max(0, t), part, -1); }
// against the bones of M. Parts that are no longer on it (M.off[bone]) do not count
export function line(M, o, d, most, r = .05) {
  const c = M.draw.c, big = M.draw.r+1+r, X = c[0]-o[0], Y = c[1]-o[1], Z = c[2]-o[2], f = X*d[0]+Y*d[1]+Z*d[2]; if (f < -big || f > most+big || X*X+Y*Y+Z*Z-f*f > big*big) return -1;
  const S = SHAPES[M.kind], m = M.rig.m, size = M.rig.size; let best = most+1e-6, part = '', bone = -1;
  for (let k = 0; k < S.length; k++) { const s = S[k], i = s[0], e = i*16; if (size[i] < .5 || M.off && M.off[i]) continue; const x = o[0]-m[e+12], y = o[1]-m[e+13], z = o[2]-m[e+14]; let a = 0, b = best, out = false;
    for (let j = 0; j < 3 && !out; j++) { const c0 = m[e+j*4], c1 = m[e+j*4+1], c2 = m[e+j*4+2], q = c0*x+c1*y+c2*z-s[2+j], v = c0*d[0]+c1*d[1]+c2*d[2], h = s[5+j]+r; if (Math.abs(v) < 1e-7) { if (Math.abs(q) > h) out = true; continue; } let u = (-h-q)/v, w = (h-q)/v; if (u > w) { const t = u; u = w; w = t; } if (u > a) a = u; if (w < b) b = w; if (a > b) out = true; }
    if (!out && a < best) { best = a; part = s[1]; bone = i; } }
  return bone < 0 ? -1 : put(o, d, best, part, bone); }
// the blow of his landing (a dive's wave, a slam) right after he has flown into it: the same hit, so it does not count again
export const samehit = (a, k, now) => (k.move === 'dive' || k.move === 'slam' || k.drop === true) && now-(a.ramAt ?? -9) < .5;
const LEAST = 12, HALF = .42, BLOW = { move: 'boost', by: 'ram', kind: 'heavy', effect: 'down', damage: 0, push: 0, lift: 2, stun: 1, speed: 0, p: [0, 0, 0], d: [0, 0, 0], part: '' }, out = { actor: null, p: BLOW.p, speed: 0, stop: 0 };
export function createRam(W) {
  return (H, v, dt) => { const s = Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]); if (s < LEAST || H.dead || H.act?.ride) return null; let who = null, best = s*dt+.35; const all = W.actors;
    for (let i = 0; i < all.length; i++) { const a = all[i]; if (!a.foe || !a.foe.line || a.dead || a.hidden) continue; for (let j = 0; j < 3; j++) { A[j] = H.p[j]+(j === 1 ? .9 : 0); B[j] = v[j]/s; } const t = a.foe.line(A, B, best, HALF); if (t < 0) continue; if (W.time-(a.ramAt ?? -9) < .35) { a.ramAt = W.time; continue; } who = a; best = t; for (let j = 0; j < 3; j++) BLOW.p[j] = mark.p[j]; BLOW.part = mark.part; }
    if (!who) return null; who.ramAt = W.time; const l = Math.sqrt(B[0]*B[0]+B[2]*B[2]), dx = l > .05 ? B[0]/l : Math.sin(H.yaw), dz = l > .05 ? B[2]/l : Math.cos(H.yaw); for (let j = 0; j < 3; j++) BLOW.d[j] = B[j]; BLOW.speed = s; BLOW.damage = Math.min(60, 14+(s-LEAST)*1.3); BLOW.push = Math.min(14, s*.4); const stop = who.foe.stop ? who.foe.stop(BLOW) : .5;
    if (!W.combat.strike(H, who, BLOW, dx, dz)) return null; W.combat.count?.(H); out.actor = who; out.speed = s; out.stop = stop; return out; };
}
