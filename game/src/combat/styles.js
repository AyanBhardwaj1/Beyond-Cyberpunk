// What kind of fighter he is: chosen by the player, apart from the suit. The style brings stance, chain, heavy blows, answers, launcher, finishers and rhythm.
// The suit adds its weight (how hard, how slow), what its blows do on top (hit, at) and everything the style leaves alone: the air, the slide, takedowns, its power.
//
//   W.style = { id, now, list: [{ id, name, line, good, bad, moves: [[name, what it does]], demo }], set(id) -> bool, why }      event 'style' { id }
//   demo      one entry for each of moves, in the same order: [{ clip, windup, active, recover, mirror }] one after another, for C.pose.preview, or null. His stance is the clip 'stance_'+id
//   set() says no in the middle of a fight, and why is then a sentence for the player. The choice is kept in the browser.
//
// A style is one file in styles/, default export:
//   id, name, line, good, bad, moves     for the card in the loadout. A line of moves is [name, what it does, [the blows of `table` that show it]]
//   stance   a pose, written as in clips.js: what differs from READY. EVERY pose in this style's clips lists only what differs from this stance
//   bob      [metres, seconds] how he moves on the spot between two blows, or idle: { loop, keys } for a stance with a movement of its own        fist  hands in the stance: 1 closed, 0 loose, -1 flat
//   rhythm   { soon, keep, stride, leap }  seconds after contact at which the next press goes on, seconds a chain stays open, metres a second into a blow and into a leap. What is missing stays as it is
//   chain    four or five light blows in order, each a name or [name, name on the beat].   chain2  the same for every second round
//   swap     true: every second round is the mirror image of the first, he changes his leading side
//   set      { role: name } or { role: [name, name for every second time] }, null for the first: what the suit has there. Roles: elbow_back heel_back (somebody behind him), step_palm (2 to 3.5 m away), leap_knee (further), both_palms (the heavy at the end), over (the heavy on the beat),
//            lift_palm (the launcher: the press held back), counter (after a parry), pin (somebody on the ground), guard parry_side parry_over parry_back parry_two, carousel (finisher at 8), undertow (finisher at 16), wall_throw wall_turn ledge_throw prop_throw rail_fold. Without a line for the walls the heavy does it
//   table    the blows, as in moves.js without `by`. In addition:
//     fist     1 closed (the default here), 0 loose, -1 flat        limb  also footL kneeL elbowL        big  the blow used instead on a brute or a machine
//     dust     .2 to 1: his feet raise dust (or spray) at contact, event 'stamp'. A pivot .2, a sweep .35, a stamp .5. With `low` it gets a direction. Not for holds and slams, those have their own
//     carry(H, act, move, s, dt)   he takes hold at contact instead of striking; s runs 0..1 over `active` and the function places act.grip (p, yaw, act.clip, act.phase), and moves and turns him: H.v and H.yaw are its own meanwhile.
//              act.ux, act.uz is where they will fly, known from contact on; what carry writes there counts. Then the blow lands, with damage, push and lift as always
//     jolts    [{ s, damage, place }]  blows during a hold, at s of it: knees in the clinch
//     ring     { r, damage, push, lift, stun }  whoever stands within r of the one it lands on goes down too
//     steps    (finishers) [{ t, who, ... }] blows at t seconds after contact, over `active`. who: 'same' the one he is at, 'next' the nearest he has not had yet (he goes there in the time between), 'ring' everybody within r. damage push lift stun kind effect place as in a blow, from the move where missing
//   clips    its poses. Phase 0..1 windup, 1 contact, 1..2 active, 2..3 recover
import { clamp } from '../engine/math.js';
import { MOVES } from './moves.js';
import { CLIPS } from './clips.js';
import boxing from './styles/boxing.js';
import muaythai from './styles/muaythai.js';
import karate from './styles/karate.js';
import wingchun from './styles/wingchun.js';
import wrestling from './styles/wrestling.js';
import MORE from './styles/more.js';

const STREET = { id: 'street', name: 'Street', line: 'Open hands, turns and trips. He moves people more than he hits them.', good: 'Everything a little, throwing one into another most.', bad: 'Nothing it does is the best of its kind.',
  moves: [['Palm, turn, reap', 'three open blows, the last takes the legs away', ['palm', 'turn', 'reap']], ['Both palms', 'the push that ends a string', ['both_palms']], ['Over the hip', 'on the beat: a throw into whoever stands near', ['over']], ['Rising palm', 'wait a moment, then up into the air', ['lift_palm']], ['Whirl', 'finisher: one of them round through the others', ['carousel']]], stance: {}, bob: [.012, .9], fist: .3 };
// What a suit's blow does at contact always comes along, whatever limb strikes: often it is the suit's rule. If something only fits a hand, such as a line, the suit looks at H.act.move.limb itself
const legs = m => /foot|feet|knee/i.test(m.limb ?? '');
// What a suit writes on its blows for itself, such as the cold of Rime: every field combat does not know. It goes along with the style's blow, numbers always, a shape or a blade only with the same kind of limb
const KNOWN = new Set(['at', 'hit', 'own', 'name', 'clip', 'by', 'like', 'say', 'fist', 'fistL', 'fistR', 'snap', 'group', 'big', 'steps', 'jolts', 'ring', 'sweep', 'carry']); for (const n in MOVES) for (const k in MOVES[n]) KNOWN.add(k);
const KEY = 'beyond-halflight-style', OWN = ['style'], LIKE = ['palm', 'palm_off', 'turn', 'palm', 'turn'], ALL = [STREET, boxing, muaythai, karate, wingchun, wrestling], BASE = {}, PACE = { soon: .085, keep: 1, stride: 15, leap: 19 };
for (const n in MOVES) BASE[n] = { ...MOVES[n] };
// the heavy blow, given to a wall, over an edge or into a crate: harder pushed, nothing else
const WALLS = { wall_throw: { push: 13, lift: 1.8 }, wall_turn: { push: 13, lift: 1.4 }, ledge_throw: { push: 9, lift: 3 }, prop_throw: { push: 11, lift: 1.6 } };

export function createStyles(W, C) {
  const by = {}, S = { id: 'street', now: STREET, list: [], why: '', of: {}, off: {}, second: {}, chain: null, chain2: null, near: 1.95, pace: { ...PACE }, weight: { power: 1, push: 1, slow: 1 } }; let suit, palm;
  const names = v => Array.isArray(v) ? v : [v];
  // the blows of styles/more.js come every second time in the place of the one that is there. In Street that is the suit's own blow
  for (const d of ALL) { const x = MORE[d.id]; if (!x || d.more) continue; d.more = true; d.clips = { ...d.clips, ...x.clips }; d.table = { ...d.table, ...x.table }; d.set = { ...d.set }; for (const r in x.set) d.set[r] = [names(d.set[r])[0] ?? null, x.set[r]]; d.moves = [...d.moves, ...x.moves]; }
  for (const d of ALL) {
    by[d.id] = d; S.list.push({ id: d.id, name: d.name, line: d.line, good: d.good, bad: d.bad, moves: d.moves.map(r => [r[0], r[1]]), demo: d.moves.map(r => r[2]?.map(n => { const m = d.table?.[n] ?? MOVES[n]; if (!m) { console.warn(`styles: ${d.id} shows ${n}, which is missing`); return null; } return { clip: m.clip ?? n, windup: m.windup, active: m.active, recover: m.recover, mirror: !!m.mirror }; }).filter(Boolean) ?? null) });
    for (const n in d.clips) { CLIPS[n] = d.clips[n]; CLIPS[n].stance = d.stance; }
    const [y, secs] = d.bob ?? [.012, .9], h = d.stance.hip ?? [0, -.11, 0]; CLIPS['stance_'+d.id] = { stance: d.stance, ...(d.idle ?? { loop: secs, keys: [[0, {}], [.5, { hip: [h[0], h[1]-y, h[2]] }], [1, {}]] }) };
    for (const n in d.table) { const m = d.table[n]; if (m.like) continue; const r = Object.keys(d.set ?? {}).find(k => names(d.set[k]).includes(n)); let i = -1; for (const l of [d.chain, d.chain2]) if (l && i < 0) i = l.findIndex(e => names(e).includes(n)); m.like = i >= 0 ? LIKE[i] ?? 'palm' : r ?? 'palm'; }
  }
  const worn = r => MOVES[W.hero?.suit?.set?.[r]] ?? MOVES[r], part = (r, k) => (worn(r)?.[k] ?? 1)/(BASE[r][k] || 1), both = k => (part('palm', k)+part('both_palms', k))/2;
  // his blows for this style in this suit. Made anew when one of the two changes, never while he fights
  const build = () => {
    const d = S.now, w = S.weight, of = S.of = {}, off = S.off = {}; S.second = {}; suit = W.hero?.suit; palm = MOVES.palm; w.power = clamp(both('damage')**.6, .9, 1.22); w.push = clamp(both('push')**.4, .85, 1.3); w.slow = clamp(1+(both('windup')-1)*.12, .95, 1.18);
    for (const n in d.table) {
      const m = d.table[n], own = worn(m.like), v = MOVES[n] = { stun: .5, push: 0, lift: 0, damage: 0, arc: 1.2, reach: 1.25, ...m, name: n, clip: m.clip ?? n, by: OWN, style: d.id, windup: m.windup*(m.kind === 'guard' ? 1 : w.slow), damage: (m.damage ?? 0)*w.power, push: (m.push ?? 0)*w.push, fist: m.fist ?? 1 };
      v.raise = m.dust; v.dust = undefined; if (own?.own) for (const k in own) if (!KNOWN.has(k) && v[k] === undefined && (typeof own[k] === 'number' || legs(own) === legs(m))) v[k] = own[k];
      if (own?.own) { const at = own.at, hit = own.hit; if (at) v.at = (H, a) => { at(H, a, own); m.at?.(H, a, v); }; if (hit) v.hit = (H, t, a) => { hit(H, t, a, own); m.hit?.(H, t, a, v); }; }      // what the suit's blow does on top, it does here too
    }
    for (const r in d.set) names(d.set[r]).forEach((n, i) => { if (!n) return; const v = MOVES[n]; if (!v?.style) return console.warn(`styles: ${d.id} has no ${n}`); (i ? off : of)[r] = v.like === r ? v : { ...v, like: r }; });
    const line = l => l?.map(e => ({ move: MOVES[names(e)[0]], beat: MOVES[names(e)[1]] ?? null })) ?? null; S.chain = line(d.chain); S.chain2 = line(d.chain2) ?? S.chain;
    if (S.chain) { of.palm ??= S.chain[0].move; of.palm_off ??= S.chain[1].move; S.near = S.chain[0].move.reach+.7; const h = of.both_palms; if (h && !h.carry) for (const r in WALLS) of[r] ??= { ...h, like: r, effect: 'fling', how: BASE[r].how, ...WALLS[r] }; } else S.near = 1.95;
    Object.assign(S.pace, PACE, d.rhythm);
  };
  S.fresh = () => { if (suit !== W.hero?.suit || palm !== MOVES.palm) build(); };
  S.set = id => { const d = by[id]; S.why = ''; if (!d || d === S.now) return false; if (C.engaged > 0 || W.hero?.act?.move && !W.hero.act.free) { S.why = 'Not in the middle of a fight.'; return false; } S.now = d; S.id = id; build(); try { localStorage.setItem(KEY, id); } catch {} W.emit('style', { id }); return true; };
  try { const id = localStorage.getItem(KEY); if (by[id]) { S.now = by[id]; S.id = id; } } catch {}
  C.style = W.style = S; build(); return S;
}
