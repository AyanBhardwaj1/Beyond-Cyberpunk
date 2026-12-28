// Combat hub. moves.js holds the data, player.js Reid's side, choir.js the gang's attacks, react.js what hits do, pose.js + clips.js the acting.
//
// For other modules:
//   moves                        the table in moves.js. Moves may be added at run time, with `by` and `clip` (cond_sweep, cond_thrust, cond_drop are for the finale)
//   clips                        the table in clips.js, same rule. An act without a move may play one: H.act = { name, clip, phase: 0..3 } and its owner moves `phase` on. With { still: true, posed: true } combat leaves the pose alone
//   contact(attacker, H, act, move)   an attack reaches him: evaded, shielded, parried or hurt.   foeHooks is true: machines (actor.foe) are asked instead of posed:
//     foe.struck(from, o, dx, dz) -> true if it landed, foe.advance(dt) while it has an attack act, foe.parried(perfect, dx, dz), foe.react(name, secs, dx, dz, speed)
//   react(a, 'held'|'hoisted')   leaves the actor's position to the caller until a.act is cleared.   a.firm 0..1 keeps an actor on their feet against light hits
//   figures                      hp, poise, weight, thick by figure. Other enemies add theirs before the first of them spawns
//   actor.crew                   enemies with rules of their own, every field optional: options(a) their list; struck(from, o, dx, dz) -> true landed, false did not, undefined the usual;
//                                parried(H, m, perfect) -> true: they did everything a parry does; big: treated like a brute; nerve: metres in which they falter at a perfect parry (3.5);
//                                advance(act, dt) -> true: they moved themselves this frame of the attack, contact through contact()
//   flying                       a list, empty by default, of things in the air aimed at somebody, seen by threats and parried like a blow (choir.js)
//   setup(actor)                 hp and weight at spawn            options(actor) -> [{ name, min, max, windup }]  (shared, read only)
//   attack(actor, name, {feint}) -> bool, lands on the beat        threats(actor) -> [{ from, t, name, parry }]    (shared, valid this frame)
//   hit(from, to, opts)          one hit from outside              target, prompt, flow, shield, counter, numb     for the interface and effects
//   flow: unbroken blows (reset when he is hurt, running out after 4.5 s without one).  charge 0..16 and tier 0, 1, 2: what the flow has earned. tier 1 (8 blows) offers `carousel`, tier 2 (16) `undertow`, both with `use`; finisher(H) names the one that would start now, or null
//   good: the last press of strike was on the beat.   count(H): one more blow landed (for suits and gadgets that strike through C.strike).   stagger(a, secs, dx, dz, 'high'|'mid'|'low', force 0..1)
//   Suits: H.suit has parry (guard window), frail (damage taken), breaks (guards), above (takedowns from height), all factors, 1 = normal. H.suit.set = { role: 'move' } puts their own move in the place of a normal one, see `like`, `at`, `hit` in moves.js.   Gadgets: tool.weave(H, target) -> true throws it in the middle of a string
//   numb 0..1: how hardened the gang is against off-beat hits.  prompt is null or { kind: 'hush_back'|'hush_drop'|'hush_hoist'|'pin'|'counter', actor }
// Events besides those in ENGINE.md: tell {from,to,t,parry,move,feint}, swing {from,to,t,parry,color}, evade, blocked {broken}, shield {on}, burst {p,r,kind}, quake {p,r},
//   slammed {actor,p,n,force}, floored {actor,p,speed}, caught {actor,p}, pinned {actor,p}, swish {p,kind}, empty {p}, crate {p,v} (a thrown crate hit something, or somebody was thrown into it),
//   flow {p,n,tier} a finisher has been earned, finisher {p,kind,n} it starts, roped {actor,p} a line takes hold of one of them, haul {p,n} he pulls them in, weave {p,id} a tool inside a string. `parry` has how: 'parry_side'|'parry_over'|'parry_back'|'parry_two'|'parry_catch', `hit` has place and force 0..1. from is whoever threw them when somebody is thrown into a wall or into others
import { clamp, wrap } from '../engine/math.js';
import { MOVES, FIGURES, optionsOf } from './moves.js';
import { createReact, lying } from './react.js';
import { createPlayer } from './player.js';
import { createChoir } from './choir.js';
import { createPoser } from './pose.js';
import { CLIPS } from './clips.js';
import { createStyles } from './styles.js';
const len = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage on every call

export function createCombat(W) {
  const C = { foeHooks: true, clock: 0, target: null, prompt: null, hurtAt: -99, engaged: 0, moves: MOVES, clips: CLIPS, figures: FIGURES }, own = { bpm: 100, phase: 0, count: 0 }, live = [], out = [], hint = { kind: '', actor: null }; let slowT = 0, slowK = 1, foes = 0, tick = 0;
  C.beat = () => W.beat ?? own; C.beatIn = n => W.beat?.in ? W.beat.in(n) : (n-C.beat().phase)*60/C.beat().bpm;
  C.slowmo = (k, secs) => { if (slowT > 0 && slowK < k) return; slowK = k; slowT = secs; W.slow = k; };
  createStyles(W, C); C.pose = createPoser(W, C); createReact(W, C); createPlayer(W, C); createChoir(W, C);
  C.options = a => a.crew?.options?.(a) ?? optionsOf(a.figure, a.lastMove);
  C.threats = actor => { out.length = 0; let n = 0; for (let i = 0, k = W.actors.length, l = k+C.flying.length; i < l; i++) { const a = i < k ? W.actors[i] : C.flying[i-k], r = a.act; if (!r?.move || r.target !== actor || r.feint || r.met || !r.move.swing || r.left < -r.move.active) continue; const e = live[n] ??= { from: null, t: 0, name: '', parry: 'yes' }; n++; e.from = a; e.t = Math.max(0, r.left); e.name = r.name; e.parry = r.move.parry; out.push(e); } return out; };
  C.hit = (from, to, o = {}) => { const d = o.dir ?? [to.p[0]-from.p[0], 0, to.p[2]-from.p[2]], l = len(d[0], d[2]) || 1; return to === W.hero ? false : C.strike(from, to, { effect: o.kind === 'light' || !o.kind ? 'stagger' : 'down', ...o }, d[0]/l, d[2]/l); };

  // keep bodies apart while combat owns one of the two. Only enemies give way: the hero belongs to the hero module
  const apart = (H, dt) => { if (H.act?.hush) return; for (const a of W.actors) { if (a === H || a.team !== 'choir' || a.dead || (!a.act && !H.act) || (a.act?.react && !a.grounded) || lying(a)) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = len(dx, dz), need = a.r+H.r+.06; if (d >= need || Math.abs(a.p[1]-H.p[1]) > 1.4) continue; const k = (need-d)*Math.min(1, dt*14), ux = d > .02 ? dx/d : Math.sin(H.yaw), uz = d > .02 ? dz/d : Math.cos(H.yaw); a.p[0] += ux*k; a.p[2] += uz*k; if (!a.foe?.machine) W.city.solid.push(a.p, a.r, a.h); } };      // machines keep out of walls themselves, and their own back is solid: pushed out of it they leapt 1.5 m in one frame

  const NEAR = new Float64Array(1);      // how near the nearest one who knows of him is
  // Small functions on purpose: the browser compiles them early, and throws away only one of them when something new comes along. As one large loop they left 2.4 kB behind every frame
  const STEP = new Float64Array(2);      // the length of this step, and the same without slow motion
  const age = a => { const f = a.flash, p = a.poise; if (f > 0) a.flash = Math.max(0, f-STEP[1]*1.5); if (p > 0) a.poise = Math.max(0, p-STEP[0]*.35); if (a.blind > 0) a.blind -= STEP[0]; if (a.stun > 0) a.stun -= STEP[0]; };
  const onward = (a, H, dt) => { if (a.act.react) C.advanceReact(a, dt); else if (a !== H && a.act.move) C.advanceAttack(a, dt); };
  const nearby = (a, H) => { if (a.dead || (a.alert ?? 0) < .6) return 0; const x = a.p[0]-H.p[0], z = a.p[2]-H.p[2], q = x*x+z*z; if (q >= 900) return 0; const d = Math.sqrt(q); if (d < NEAR[0]) NEAR[0] = d; return 1; };
  C.update = dt => {
    const H = W.hero, real = Math.min(.05, dt/(W.slow*(W.freeze > 0 ? .02 : 1))); if (!H) return; tick++;
    if (!W.beat) { own.phase += dt*own.bpm/60; while (own.phase >= 1) { own.phase--; own.count++; } }
    if (slowT > 0) { slowT -= real; W.slow = slowT <= 0 ? 1 : slowT < .12 ? slowK+(1-slowK)*(1-slowT/.12) : slowK; }
    C.updatePlayer(H, dt); let engaged = 0; NEAR[0] = 99;
    STEP[0] = dt; STEP[1] = real; for (let i = 0; i < W.actors.length; i++) { const a = W.actors[i]; age(a); if (a.act !== null && a.act !== undefined) onward(a, H, dt); if (a.team === 'choir') engaged += nearby(a, H); }
    if (C.numb > 0) C.numb = Math.max(0, C.numb-dt*.10); C.updatePending(dt); C.updateThrown(dt); apart(H, dt); C.engaged = engaged; if (engaged > foes) foes = engaged; if (!engaged) foes = 0;
    if (H.hp > 0 && H.hp < H.maxHp && C.clock-C.hurtAt > 5 && NEAR[0] > 14) H.hp = Math.min(H.maxHp, H.hp+7*dt);
    C.pose.stand(H, dt, engaged > 0 && H.hp > 0 && H.grounded && !H.crouch && (H.state === 'ground' || H.state === 'idle' || !H.state));
    if (tick%5 === 0) { look(H); C.ready = H.hp > 0 && !C.prompt?.kind?.startsWith('hush') ? C.finisher(H) : null; C.crateNear = H.hp > 0 && !C.prompt && !C.ready ? C.canGrab(H) : null; } if (C.ready) { spot[0] = H.p[0]; spot[1] = H.p[1]+2.25; spot[2] = H.p[2]; W.ui?.prompt?.('use', C.style.of[C.ready]?.say ?? (C.ready === 'undertow' ? 'Haul them in' : 'Whirl one round'), spot); } if (C.crateNear) { const q = C.crateNear.box.c; spot[0] = q[0]; spot[1] = q[1]+C.crateNear.box.h[1]+.35; spot[2] = q[2]; W.ui?.prompt?.('use', 'Throw', spot); } for (const a of W.actors) if (a.act) C.pose.drive(a, dt); if (C.crate) C.carry(H); C.pose.limits.warm(MOVES, engaged > 0);
  };
  const spot = [0, 0, 0];
  const look = H => {                                                     // what the next press would do, for the interface
    C.target = NEAR[0] < 9 && H.hp > 0 ? C.pick(H, H.grounded ? undefined : 9) : null; const q = H.hp > 0 ? C.quiet(H) : null;
    if (q) { hint.kind = C.quietHow; hint.actor = q; } else if (C.counter.until > C.clock && !C.counter.from.dead) { hint.kind = 'counter'; hint.actor = C.counter.from; } else if (C.target && lying(C.target)) { hint.kind = 'pin'; hint.actor = C.target; } else { C.prompt = null; return; } C.prompt = hint; };

  W.on('down', e => { if (foes >= 2 && !W.actors.some(a => a !== e.actor && a.team === 'choir' && !a.dead && (a.alert ?? 0) >= .6 && len(a.p[0]-W.hero.p[0], a.p[2]-W.hero.p[2]) < 30)) { foes = 0; C.slowmo(.3, .6); } });      // the last one standing falls slowly
  W.on('land', e => { const H = W.hero; if (!e.dive || !e.ring || e.slam || H.act?.move?.drop) return; for (const a of W.actors) { if (a.team !== 'choir' || a.dead) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = len(dx, dz) || 1; if (d < e.ring && Math.abs(a.p[1]-H.p[1]) < 2 && C.strike(H, a, { move: 'dive', damage: 14, push: 6, lift: 3.4, stun: 1.1, kind: 'heavy', effect: 'down', quiet: true }, dx/d, dz/d)) C.count(H); } });
  W.on('respawn', () => { const H = W.hero; H.act = null; H.dead = false; C.hurtAt = -99; C.resetPlayer(); C.clearPending(); slowT = 0; W.slow = 1; W.freeze = 0; for (const a of W.actors) C.cancel(a); });
  return C;
}
