// Reid's side of the fight: what a press of strike, parry or burst turns into, and how he travels while doing it.
// The hero module integrates H.v while H.act is set; this file only writes H.v, H.yaw, H.act.gravity and H.act.free.
import { clamp, lerp, wrap } from '../engine/math.js';
import { Act } from './acts.js';
import { MOVES, roleOf, bigOf } from './moves.js';
import { createFinish } from './finish.js';
import { standing, lying, pinned } from './react.js';
const len = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage on every call

export const TUNE = {
  reach: 6.4,          // how far a strike can carry him to a target
  rush: 10,            // with nobody nearer: this far, in one long leap
  airReach: 9,         // the same while flying or falling
  keep: 1.0,           // seconds after a move in which the next press continues the chain
  held: .24,           // waiting this long before the ending turns it into the rising palm
  beat: .125,          // how close to the beat a press must be, seconds each way
  mash: .27,           // two presses closer together than this are noise: no beat bonus
  buffer: .42,         // a strike pressed this early still comes out: no press is lost inside a move
  busy: .9, busyGuard: .36,     // and while he is busy a press does not grow old at all, up to this long: a heavy blow or a fall takes longer than the time above
  land: 9, landFor: .7,     // after the last blow of a string in the air he comes down this fast, if the next press comes within this time
  soon: .085,          // with the next press already waiting, a blow gives him free this soon after contact
  stride: 15, leap: 19, turn: 38,      // metres a second into a blow on the ground and in a leap, and radians a second of turning: faster than that he slides and flips round instead of stepping
  magnet: .055,        // a blow this close to a beat, or to the half beat, is moved onto it
  flowFor: 4.5,        // seconds without a blow before the flow begins to run out
  tiers: [8, 16],      // unbroken blows for the first and the second group finisher
  guardBuffer: .18,    // the same for a parry
  parry: .28, perfect: .105,    // seconds a raised guard catches; pressed this shortly before contact it is perfect
  tired: .12, tiredFor: .75,    // a guard raised again within tiredFor of an empty one only catches this long, so hammering the button is not a plan
  late: .075,          // a parry pressed this late still counts
  mercy: .60,          // seconds after being hit in which he cannot be hit again
  slowParry: .34,      // real seconds of slow motion after a perfect parry
};

export function createPlayer(W, C) {
  const chain = { n: 0, land: -9, until: -9, freeAt: -9, target: null, odd: false }, buf = { strike: -9, parry: -9, burst: -9, use: -9, dash: -9, last: -9, guard: -9, good: false }, meant = { on: false, push: .5, x: .5, z: .5, sx: .5, sz: .5 }, one = [0, 0, 0], two = [0, 0, 0], dir = [0, 0, 0]; let clock = 0, emptyGuard = -9, runs = 0, lent = false;
  const PACE = C.style.pace; C.chain = chain; C.counter = { from: null, until: -9 }; C.flow = 0; C.charge = 0; C.tier = 0; C.flowAt = -9; C.good = false; C.shield = 0; C.crate = null; C.quietHow = null;
  const UPRIGHT = { hurt_front: 1, hurt_back: 1, hurt_left: 1, hurt_right: 1, falter: 1, parried: 1, dazzled: 1 }, flat = (a, b) => len(a[0]-b[0], a[2]-b[2]), aware = a => (a.alert ?? 1) >= .6 && !(a.blind > 0);
  const stick = o => { const I = W.input, x = I.move[0], z = I.move[1], d = W.cam.dir, l = len(d[0], d[2]) || 1, fx = d[0]/l, fz = d[2]/l; o[0] = fx*z-fz*x; o[2] = fz*z+fx*x; return len(x, z); };
  const eyeOf = (a, o) => { o[0] = a.p[0]; o[1] = a.p[1]+(a.h ?? 1.72)*.7; o[2] = a.p[2]; return o; }, thin = q => q.kind === 'rail' || q.kind === 'sign' || q.kind === 'post' || q.kind === 'canopy';
  const sees = (a, b) => W.city.solid.clear(eyeOf(a, one), eyeOf(b, two), thin);

  // Who is meant. With the stick: whoever stands where it points. Without it: whoever is near, in view and in front, the one he is busy with, and whoever is about to strike
  C.pick = (H, reach = TUNE.reach) => {
    let push = stick(dir), sx = dir[0], sz = dir[2]; if (meant.on && meant.push > .25 && (push <= .25 || Math.abs(W.input.move[0]-meant.sx)+Math.abs(W.input.move[1]-meant.sz) < .35)) { push = meant.push; sx = meant.x; sz = meant.z; }      // the direction he pressed in, not the one it has become while he was still busy: he and the camera have turned since
    const aim = push > .25, air = !H.grounded, d3 = W.cam.dir, cl = len(d3[0], d3[2]) || 1, vx = d3[0]/cl, vz = d3[2]/cl; let best = null, cost = 1e9;
    for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || a.act?.name === 'hoisted' || a.act?.name === 'hanging' || pinned(a)) continue; const flies = a.act?.name === 'thrown', px = a.p[0]+(flies ? a.v[0]*.15 : 0), pz = a.p[2]+(flies ? a.v[2]*.15 : 0), dx = px-H.p[0], dz = pz-H.p[2], dy = a.p[1]-H.p[1], d = len(dx, dz); if (d > reach || dy > (air || flies ? 3 : 2.4) || dy < (air ? -9 : -1.6)) continue;
      const ux = d > .1 ? dx/d : Math.sin(H.yaw), uz = d > .1 ? dz/d : Math.cos(H.yaw), turn = Math.abs(wrap(Math.atan2(ux, uz)-H.yaw)); let c = d*.42+Math.abs(dy)*.2;
      if (aim) { const off = Math.acos(clamp((ux*sx+uz*sz)/push, -1, 1)); if (off > 1.25 && d > 1.3) { if (d > 3.4) continue; c += 3; } c += off*2.6+turn*.1; } else c += turn*.45+Math.acos(clamp(ux*vx+uz*vz, -1, 1))*.35;
      if (a === chain.target && clock < chain.until && !aim) c -= .9; if (lying(a)) c += aim ? .4 : 1.9; else if (flies) c += a.act.float ? -.2 : 1.1; if (a.act?.move && a.act.target === H && !a.act.feint && a.act.left > 0 && a.act.left < .5) c -= .5;
      if (c < cost && sees(H, a)) { cost = c; best = a; } }
    return best;
  };

  C.nearest = (H, r) => { let best = null; for (const a of W.actors) if (a.team === 'choir' && !a.dead && aware(a) && Math.abs(a.p[1]-H.p[1]) < 4) { const d = flat(a.p, H.p); if (d < r) { r = d; best = a; } } return best; };

  // someone who has no idea: from behind, from above, or lifted from a perch in the dark. Never a boss, blind or not: their scene could not go on
  C.quiet = H => {
    if (H.act && !H.act.free) return null; let best = null, how = null, cost = 1e9; const far = H.suit?.above ?? 1;
    for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.foe || a.boss || a.act?.react && a.act.name !== 'dazzled' || aware(a)) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = len(dx, dz), up = H.p[1]-a.p[1]; let w = null;
      if (Math.abs(up) < 1 && d < 2.3 && H.grounded) { if (Math.abs(wrap(Math.atan2(-dx, -dz)-a.yaw)) > 1.75) w = 'hush_back'; }
      else if (up > 2.4 && up < 15*far && d < 2+up*.45 && d < 5.5*far) w = (H.state === 'perch' || (H.crouch && H.grounded)) && up < 10*far && W.city.lightAt(H.p) < .4 ? 'hush_hoist' : 'hush_drop';
      if (w && d+up*.1 < cost && sees(H, a)) { cost = d+up*.1; best = a; how = w; } }
    C.quietHow = how; return best;
  };

  // what stands behind the target: a wall, a rail, a crate, a drop, or nothing
  const ground = (t, x, z) => W.city.solid.ground(t.p[0]+x, t.p[1]+.6, t.p[2]+z, 3.6);
  const room = (t, ux, uz) => {
    const S = W.city.solid, low = S.ray([t.p[0], t.p[1]+.45, t.p[2]], [ux, 0, uz], 2.6); if (low && low.t > .2) { const k = low.box?.kind; if (k === 'rail' && low.t < 1.8) return 'rail'; if (k === 'crate' && low.box.h[1] < .6) return 'crate'; }
    const h = S.ray([t.p[0], t.p[1]+1, t.p[2]], [ux, 0, uz], 3.4, thin); if (h) return Math.abs(h.n[1]) < .3 && ux*h.n[0]+uz*h.n[2] < -.55 ? 'wall' : null;
    return ground(t, ux*1.9, uz*1.9) && ground(t, ux*3, uz*3) ? null : 'drop'; };
  const backed = (H, ux, uz) => { const h = W.city.solid.ray([H.p[0], H.p[1]+1.1, H.p[2]], [-ux, 0, -uz], 1.5, thin); return h && Math.abs(h.n[1]) < .3 && ux*h.n[0]+uz*h.n[2] > .7 && !W.city.solid.ray([H.p[0], H.p[1]+1.6, H.p[2]], [0, 1, 0], 2.4) ? h : null; };

  const choose = (H, t, beat) => {
    const c = chain, n = c.n, dx = t.p[0]-H.p[0], dz = t.p[2]-H.p[2], d = len(dx, dz), dy = t.p[1]-H.p[1], turn = Math.abs(wrap(Math.atan2(dx, dz)-H.yaw));
    if (lying(t) && H.grounded && Math.abs(dy) < .9) return d > 3.5 ? MOVES.leap_knee : MOVES.pin;
    if (H.flying && !H.grounded) return d > 3 || Math.abs(dy) > 2.2 || n > 2 ? MOVES.swoop : n === 2 ? MOVES.air_wheel : MOVES.air_turn;      // on thrusters only the legs strike, never an open palm
    if (!H.grounded || dy > .9 || t.act?.float && t.v[1] > -2) return d > 3 || Math.abs(dy) > 2.2 ? MOVES.swoop : n === 0 ? MOVES.air_palm : n === 1 ? MOVES.air_turn : n === 2 && (beat || crowd(H, 2.3) > 1) ? MOVES.air_wheel : MOVES.air_drive;
    if (H.state === 'slide' || (W.input.down('crouch') && (H.speed ?? len(H.v[0], H.v[2])) > 5)) return MOVES.sweep;
    if (C.counter.until > clock && C.counter.from === t) return MOVES.counter;
    const line = c.odd ? C.style.chain2 : C.style.chain; if (n >= (line ? line.length : 3) && d < 4.2) {
      const l = d || 1, big = bigOf(t) && (t.poise ?? 0) < .7 && standing(t) && t.act?.name !== 'parried', q = room(t, dx/l, dz/l); if (clock-c.freeAt > TUNE.held) return MOVES.lift_palm;
      if (!big && q) return q === 'wall' ? (c.odd ? MOVES.wall_turn : MOVES.wall_throw) : q === 'rail' ? MOVES.rail_fold : q === 'crate' ? MOVES.prop_throw : MOVES.ledge_throw;
      if (d < 2.4 && standing(t) && backed(H, dx/l, dz/l)) return MOVES.wall_spring; return beat && !big ? MOVES.over : MOVES.both_palms; }
    if (turn > 2.1 && d < 2) return n%2 ? MOVES.heel_back : MOVES.elbow_back;
    if (d > 3.5) return MOVES.leap_knee; if (d > C.style.near) return MOVES.step_palm; if (line) { const e = line[Math.min(n, line.length-1)]; return beat && e.beat || e.move; }
    return n === 0 ? (c.odd ? MOVES.palm_off : MOVES.palm) : n === 1 ? MOVES.turn : beat ? MOVES.reap : c.odd ? MOVES.palm : MOVES.palm_off;
  };
  const crowd = (H, r) => { let n = 0; for (const a of W.actors) if (a.team === 'choir' && !a.dead && flat(a.p, H.p) < r && Math.abs(a.p[1]-H.p[1]) < 1.6) n++; return n; };

  // a suit may bring its own move for a role: H.suit.set = { palm: 'its_palm', ... }
  // and before the suit the style he fights in has its say, see styles.js
  const suited = (H, m, t) => {
    if (!m.style) { const Y = C.style, r = roleOf(m); Y.fresh(); const s = Y.second[r] && Y.off[r] || Y.of[r]; if (s) m = s; else { const n = !m.like && H.suit?.set?.[m.name], q = n && MOVES[n]; if (q) { q.name ??= n; q.clip ??= n; q.like ??= m.name; m = q; } } }
    return m.big && t && (t.foe || bigOf(t)) ? MOVES[m.big] ?? m : m; };
  // begin a move on the hero
  const begin = (H, m, target, o) => {
    m = suited(H, m, target); const act = new Act(); act.move = m; act.role = roleOf(m); act.name = m.name; act.clip = m.clip; if (C.style.off[act.role]) C.style.second[act.role] = !C.style.second[act.role]; act.mirror = !!m.mirror !== (chain.odd && m.style !== undefined && m.kind !== 'guard' && C.style.now.swap === true); act.wind = act.left = m.windup; act.target = target; act.dx = Math.sin(H.yaw); act.dz = Math.cos(H.yaw); if (o) Object.assign(act, o);
    if (target) { const x = target.p[0]-H.p[0], z = target.p[2]-H.p[2], l = len(x, z); if (l > .05) { act.dx = x/l; act.dz = z/l; } } H.act = act; H.state = 'attack'; C.pose.start(H, act, Math.min(.09, Math.max(.05, m.windup*.5))); return act;
  };
  C.start = (name, target, o) => { const H = W.hero; if (!H || H.hp <= 0 || !MOVES[name] || (H.act && !H.act.free)) return false; const m = MOVES[name]; m.name ??= name; m.clip ??= name; begin(H, m, target, o); return true; };

  // where the stick pointed, in the world, when the button went down
  const strike = H => { meant.on = true; aimed(H); meant.on = false; };
  const aimed = H => {
    const q = C.quiet(H); if (q) return hush(H, q, C.quietHow);
    C.good = buf.good; if (W.suits?.strike?.(H, C)) return;                                           // a suit with its own way to strike
    if (clock > chain.until) chain.n = 0;
    const beat = buf.good, air = !H.grounded, high = air && (H.above ?? 9) > 1.6 || HOLDS[H.state] === 1 && (H.state !== 'perch' || !!edge(H)), t = high && H.state === 'perch' ? C.pick(H, 4) : air && W.input.down('crouch') ? null : C.pick(H, air ? TUNE.airReach : TUNE.reach) ?? (high ? null : C.pick(H, TUNE.rush));
    // The blow that closes a string in the air also ends it: he comes down first, and the press waits for the ground. Only somebody who is still flying is followed at once
    if (chain.land > clock && air && !high && !H.flying && t && !lying(t) && t.p[1]-H.p[1] < .9 && !(t.act?.float && t.v[1] > -2)) { if (H.act) done(H); H.v[1] = Math.min(H.v[1], -TUNE.land); buf.strike = clock; return; }
    chain.land = -9; if (!t) return astray(H, high);
    const m = suited(H, choose(H, t, beat), t), k = roleOf(m), d = flat(t.p, H.p), dy = t.p[1]-H.p[1]; let wind = Math.max(m.windup, (len(d, dy)-(m.reach ?? 1)*.8)/(m.air ? 23 : m.leap ? PACE.leap : PACE.stride));
    if (wind < .4 && W.beat) { const g = 30/W.beat.bpm, x = C.beatIn(1)-wind, e = x-Math.round(x/g)*g; if (Math.abs(e) < TUNE.magnet && wind+e > m.windup*.8) wind += e; }      // close to the beat or the half beat: exactly on it
    const a = begin(H, m, t, { beat, wind, left: wind }); runs = 0;
    a.fly = !!(m.leap || m.air || Math.abs(dy) > .5); if (k === 'sweep' || k === 'air_wheel') a.seen = []; if (k === 'wall_spring') a.from = [H.p[0], H.p[1], H.p[2]]; chain.target = t; if (k === 'counter') C.counter.until = -9;
    if (m.air && m.kind !== 'light') chain.land = clock+wind+TUNE.landFor; if (m.kind === 'light' && k !== 'sweep') chain.n++; else { chain.n = 0; chain.odd = !chain.odd; }
  };
  // Nobody he can reach. He does not strike the air while there is a fight: he waits for whoever is getting up, or closes in and strikes then
  const astray = (H, high) => {
    if (high) { if (H.flying && !W.input.down('crouch')) return; drop(H); return; }      // with thrusters a press into empty air does nothing; with C it is still the drop
    const near = C.nearest(H, 2.6), e = C.nearest(H, 18); if (near?.act?.pinned || near?.act?.name === 'hanging') { if (clock-buf.last < .3) buf.strike = buf.last; return; }
    if (stick(dir) > .25) H.yaw = Math.atan2(dir[0], dir[2]); else if (e) H.yaw = Math.atan2(e.p[0]-H.p[0], e.p[2]-H.p[2]);
    const over = edge(H); if (over && below(H, over)) { drop(H); return; }                 // at the edge of a roof with somebody down there
    if (e && !over && H.grounded && runs < 4) { runs++; begin(H, MOVES.close_in, null, { towards: stick(dir) > .25 ? null : e, again: true }); return; }
    runs = 0; begin(H, chain.odd ? MOVES.palm_off : MOVES.palm, null); chain.odd = !chain.odd; chain.n = 0; };

  // ---- parry: turn to whatever lands first and give it back
  // From in front he turns it past him. From behind he takes it over the shoulder. Two at once he lets meet. A thing thrown at him goes back
  const guard = H => { const late = C.pending(); if (late) { C.parry(H, late.from, late.move, false); return; } const t = C.soonest(H, .6); let behind = false, to; if (t) { const w = Math.atan2(t.p[0]-H.p[0], t.p[2]-H.p[2]); behind = Math.abs(wrap(w-H.yaw)) > 2 && !t.act.move.ray; if (!behind) to = w; } begin(H, MOVES.guard, t, { behind, to, since: clock, window: (clock-emptyGuard < TUNE.tiredFor ? TUNE.tired : TUNE.parry)*(H.suit?.parry ?? 1) }); };
  const partner = (H, from, ux, uz) => { let best = null, l = .2; for (const a of W.actors) { const q = a.act; if (a === from || a.foe || a.dead || !q?.move || q.target !== H || q.feint || q.met || q.move.ray || q.move.parry !== 'yes' || q.left > l || q.left < -q.move.active) continue; const x = a.p[0]-H.p[0], z = a.p[2]-H.p[2], d = len(x, z) || 1; if (d < 3 && (x*ux+z*uz)/d < .35) { l = q.left; best = a; } } return best; };
  C.parry = (H, from, m, perfect) => {
    if (from.crew?.parried?.(H, m, perfect) === true) return;                       // another kind of enemy with an answer of its own: it does all of it
    const dx = from.p[0]-H.p[0], dz = from.p[2]-H.p[2], l = len(dx, dz) || 1, ux = dx/l, uz = dz/l, brute = bigOf(from), heavy = m.name === 'brute_crush' || m.name === 'brute_swing' || m.over === true, side = chain.odd = !chain.odd, sx = side ? uz : -uz, sz = side ? -ux : ux; emptyGuard = -9;
    const two = m.ray || from.foe ? null : partner(H, from, ux, uz), behind = !two && !m.ray && !from.foe && (H.act?.behind || Math.abs(wrap(Math.atan2(ux, uz)-H.yaw)) > 2.2), how = m.toss ? 'parry_catch' : two ? 'parry_two' : behind ? 'parry_back' : heavy || m.ray ? 'parry_over' : 'parry_side';
    if (!behind) H.yaw = Math.atan2(ux, uz); begin(H, MOVES[how], from, { mirror: side, perfect, dx: behind ? -ux : ux, dz: behind ? -uz : uz }); const back = brute && !perfect ? 5 : 1; H.v[0] = -ux*back; H.v[2] = -uz*back;
    const p = [H.p[0]+ux*.55, H.p[1]+1.25, H.p[2]+uz*.55];
    if (from.foe) from.foe.parried?.(!!perfect, ux, uz);
    else if (m.toss) C.giveBack(H, from, perfect);
    else if (two) for (const [e, f, k] of [[from, two, 1], [two, from, -1]]) { const x = f.p[0]-e.p[0], z = f.p[2]-e.p[2], q = len(x, z) || 1; e.act.met = true; C.strike(H, e, { move: 'parry_two', damage: perfect ? 16 : 10, push: 3.4, lift: 2.6, stun: 1.2, kind: 'heavy', effect: 'down', quiet: true, place: 'high' }, x/q*.8-uz*k*.6, z/q*.8+ux*k*.6); }      // each one's own swing carries them into the other
    else if (behind && !brute) { from.hp -= perfect ? 8 : 3; if (from.hp <= 0) C.finish(from, H, p); C.throwBody(from, 5.2, 4.6, -ux, -uz, perfect).by = H; }                                             // over the shoulder, down in front of him
    else if (m.ray) { from.blind = perfect ? 3 : 1.6; from.stun = from.blind; C.react(from, 'dazzled', from.blind, ux, uz); }                                             // their light, sent back
    else if (brute) { if (perfect) from.poise = 1.2; from.v[0] = -ux*2+sx*2; from.v[2] = -uz*2+sz*2; from.stun = perfect ? 2 : 1.1; C.react(from, 'parried', from.stun, -ux, -uz); }
    else if (perfect) { from.hp -= 6; if (from.hp <= 0) C.finish(from, H, p); C.throwBody(from, 6.5, 2.4, -ux*.55+sx*.83, -uz*.55+sz*.83, true).by = H; }      // carried on past him by its own speed, and tripped
    else { from.v[0] = -ux*3.6+sx*3.4; from.v[2] = -uz*3.6+sz*3.4; from.stun = 1.15; C.react(from, 'parried', 1.15, -ux, -uz); }
    C.counter.from = from; C.counter.until = clock+(perfect ? 1.3 : .95); chain.until = clock+1.2; chain.target = from; H.gain?.(perfect ? 14 : 5); C.flow++; C.flowAt = clock; C.charge = Math.min(TUNE.tiers[1], C.charge+1); C.numb = perfect ? 0 : C.numb*.5; W.freeze = Math.max(W.freeze, perfect ? .10 : .055); H.shake?.(perfect ? .3 : .16, [-ux, 0, -uz]);
    W.light.flash({ p, color: [1, .78, .42], r: perfect ? 10 : 6, power: perfect ? 24 : 11, life: perfect ? .24 : .14 }); W.emit('parry', { from, to: H, p, perfect: !!perfect, dir: [ux, 0, uz], how });
    for (const a of W.actors) { if (a === from || a === two || a.team !== 'choir' || a.dead || a.foe) continue; const near = flat(a.p, H.p) < (a.crew ? a.crew.nerve ?? 3.5 : from.crew ? 0 : 8), r = a.act;      // the Choir feel each other, others are only startled when they stand close
      if (perfect && near && (a.alert ?? 1) >= .6 && !r?.react) { a.stun = .8; C.react(a, 'falter', .7+.05*(W.actors.indexOf(a)%4)); }                   // what one feels, all feel
      else if (!perfect && r?.move && r.target === H && !r.feint && r.left < .1 && r.left > -r.move.active && !r.met && r.move.parry === 'yes') { a.stun = .8; C.react(a, 'parried', .8); } }      // two at once: one guard takes both
    if (perfect) C.slowmo(.3, TUNE.slowParry);
  };

  // ---- light
  const fizz = H => { W.emit('empty', { p: H.p }); begin(H, MOVES.gather, null, { fizz: true }); };
  const burst = H => { if (!(W.input.down('crouch') && H.grounded)) begin(H, MOVES.gather, null); else if (H.spend?.(suited(H, MOVES.flare).cost)) begin(H, MOVES.flare, null); else fizz(H); };
  const wave = (H, m, reach, scale) => {
    for (const a of W.actors) { if (a.team !== 'choir' || a.dead) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = len(dx, dz); if (d > reach || Math.abs(a.p[1]-H.p[1]) > 2.6 || !sees(H, a)) continue; const k = clamp(1.25-d/reach*.6, .5, 1); C.strike(H, a, { move: m.name, damage: m.damage*k, stun: m.stun, kind: m.kind, effect: m.effect, scale, push: m.push*k, lift: m.lift*k, quiet: true }, d ? dx/d : 1, d ? dz/d : 0) && m.hit?.(H, a, H.act, m); }
    const p = [H.p[0], H.p[1]+1, H.p[2]]; W.freeze = Math.max(W.freeze, .07); H.shake?.(.5, [0, -1, 0]); W.light.flash({ p: [p[0], H.p[1]+.25, p[2]], color: [1, .62, .25], r: 13, power: m.drop ? 20 : 28, life: .26 }); W.emit('burst', { p, r: reach, kind: m.name }); W.emit('noise', { p: H.p, loud: 14 }); };
  const flare = (H, m = MOVES.flare) => {
    for (const a of W.actors) { if (a.team !== 'choir' || a.dead || (a.act?.react && !standing(a))) continue; const d = flat(a.p, H.p); if (d > m.reach || Math.abs(a.p[1]-H.p[1]) > 5 || !sees(H, a)) continue; const s = m.stun*(bigOf(a) ? .7 : 1)*clamp(1.3-d/14, .7, 1); a.blind = s; if (!a.foe) a.stun = s; C.react(a, 'dazzled', s, (a.p[0]-H.p[0])/(d || 1), (a.p[2]-H.p[2])/(d || 1)); }
    const p = [H.p[0], H.p[1]+1.7, H.p[2]]; W.light.flash({ p, color: [1, .86, .6], r: 26, power: 140, life: .7 }); W.emit('burst', { p, r: m.reach, kind: 'flare' }); };

  // ---- silent takedowns
  const hush = (H, a, name) => {
    const act = begin(H, MOVES[name], a, { hush: true }), S = W.city.solid, high = name !== 'hush_back'; a.v[0] = a.v[2] = 0; if (name !== 'hush_drop') C.react(a, name === 'hush_hoist' ? 'hoisted' : 'held', name === 'hush_hoist' ? 9 : 1.2, act.dx, act.dz).keeper = act;
    const look = high ? [(a.p[0]+H.p[0])/2, a.p[1]+1.6, (a.p[2]+H.p[2])/2] : [a.p[0], a.p[1]+1.15, a.p[2]], r = high ? 5.2 : 2.7; if (!H.shot) return;
    for (const s of [1, -1]) { const g = Math.atan2(act.dx, act.dz)+s*1.95, y = high ? .30 : .22, l = len(1, y), u = [Math.sin(g)/l, y/l, Math.cos(g)/l]; if (!S.ray(look, u, r+.3)) { H.shot({ p: look.map((q, i) => q+u[i]*r), look, fov: .82, time: name === 'hush_hoist' ? 1.3 : 1.05 }); break; } } };
  const hushed = (H, a, m) => { W.emit('takedown', { to: a, p: [a.p[0], a.p[1]+1, a.p[2]], kind: m.how }); C.finish(a, H, a.p); if (m.loud) W.emit('noise', { p: a.p, loud: m.loud }); H.gain?.(8); m.at?.(H, H.act, m); m.hit?.(H, a, H.act, m); };
  // ---- crates: picked up and thrown in one motion, only where the city hands them out:
  //   W.city.crate.take(p, yaw, reach) -> c or null, lifted out of the world and its solid   .move(c, p, yaw, pitch) while it is held or flying
  //   W.city.crate.drop(c, p, v)   it hit something: break it or let it lie
  const air = { c: null, p: [0, 0, 0], v: [0, 0, 0], d: [0, 0, 0], yaw: 0, spin: 0, t: 0 }, let_go = (c, p, v) => { W.city.crate?.drop?.(c, p, v); C.crate = null; };
  const from = [0, 0, 0], smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  C.canGrab = H => H.grounded && !air.c && !C.crate && !(H.act && !H.act.free) && !W.story?.X?.cast?.carried ? (c => c && C.pick(H, 14) ? c : null)(W.city.crate?.find?.(H.p, H.yaw, 1.9)) : null;      // E also lifts people and opens things, so only with somebody to throw at
  const grab = H => { if (!C.canGrab(H)) return false; const c = W.city.crate?.take?.(H.p, H.yaw, 1.9); if (!c) return false; C.crate = c; const b = c.box?.c; from[0] = b ? b[0] : H.p[0]+Math.sin(H.yaw)*.8; from[1] = b ? b[1] : H.p[1]+.5; from[2] = b ? b[2] : H.p[2]+Math.cos(H.yaw)*.8; air.p[0] = from[0]; air.p[1] = from[1]; air.p[2] = from[2]; H.yaw = Math.atan2(from[0]-H.p[0], from[2]-H.p[2]); begin(H, MOVES.crate_lift, C.pick(H, 14)); return true; };
  // it stays where it stands until his hands close on its sides, rises with them and rests on his palms overhead
  const hold = [0, 0, 0]; C.carry = H => {
    const c = C.crate, a = H.act, b = H.body, p = air.p; if (!c || !a) return; const tall = c.box?.h?.[1] ?? .4, sn = Math.sin(H.yaw), cs = Math.cos(H.yaw); let x = 0, y = 1.2, z = .5;
    if (b) { b.evaluate(); const l = b.index.handL*3, r = b.index.handR*3, w = b.wp; x = (w[l]+w[r])/2; y = (w[l+1]+w[r+1])/2; z = (w[l+2]+w[r+2])/2; }
    const up = smooth((y-.8)/.7); z += .14*(1-up); y += up*(tall+.10); hold[0] = H.p[0]+x*cs+z*sn; hold[1] = H.p[1]+y; hold[2] = H.p[2]-x*sn+z*cs;
    const w = a.role === 'crate_lift' ? smooth((a.t-a.wind*.8)/.14) : 1; for (let i = 0; i < 3; i++) p[i] = lerp(from[i], hold[i], w); air.yaw = H.yaw; W.city.crate.move?.(c, p, air.yaw, 0); };
  C.hurl = (H, t, a) => {                                                          // flat and hard, arriving where the target will be
    const c = C.crate, p = air.p, v = air.v; if (!c) return; C.crate = null; const x = (t ? t.p[0]+t.v[0]*.25 : H.p[0]+a.dx*9)-p[0], y = (t ? t.p[1]+1 : H.p[1]+.3)-p[1], z = (t ? t.p[2]+t.v[2]*.25 : H.p[2]+a.dz*9)-p[2], d = len(x, z) || 1, secs = Math.max(.12, d/19);
    v[0] = x/secs; v[2] = z/secs; v[1] = y/secs+7*secs; air.c = c; air.t = 0; air.spin = 0; H.shake?.(.12, [v[0]/20, 0, v[2]/20]); W.emit('swish', { p, kind: 'throw' }); };
  C.updateCrate = (H, dt) => {
    if (C.crate) { const m = H.act?.role; if (m !== 'crate_lift' && m !== 'crate_hurl') { one[0] = one[1] = one[2] = 0; let_go(C.crate, air.p, one); } }
    const c = air.c, p = air.p, v = air.v; if (!c) return; air.t += dt; v[1] -= 14*dt; air.spin += dt*7; const l = len(v[0], v[1], v[2]) || 1, d = air.d; d[0] = v[0]/l; d[1] = v[1]/l; d[2] = v[2]/l; let end = air.t > 3;
    for (const e of W.actors) { if (e.team !== 'choir' || e.dead) continue; const x = e.p[0]-p[0], z = e.p[2]-p[2], y = p[1]-e.p[1]; if (x*x+z*z > .72*.72 || y < -.2 || y > (e.h ?? 1.8)+.4) continue; const m = MOVES.crate_hurl, h = len(d[0], d[2]) || 1; C.strike(H, e, { move: m.name, damage: m.damage, push: m.push, lift: m.lift, stun: m.stun, kind: m.kind, effect: m.effect, quiet: true }, d[0]/h, d[2]/h); end = true; break; }
    const q = end ? null : W.city.solid.ray(p, d, l*dt+.35); if (q) { end = true; p[0] = q.p[0]; p[1] = q.p[1]; p[2] = q.p[2]; } else if (!end) { p[0] += v[0]*dt; p[1] += v[1]*dt; p[2] += v[2]*dt; }
    if (end) { air.c = null; W.emit('noise', { p: [p[0], p[1], p[2]], loud: 16, kind: 'crate' }); W.emit('crate', { p: [p[0], p[1], p[2]], v: [v[0], v[1], v[2]] }); let_go(c, p, v); } else W.city.crate.move?.(c, p, air.yaw, air.spin); };

  // ---- the act he is in
  const damp = (H, k, dt) => { const f = Math.exp(-k*dt); H.v[0] *= f; H.v[2] *= f; };
  const done = H => { const again = H.act?.again; H.act = null; if (again) buf.strike = clock; if (H.state === 'attack' || H.state === 'down') H.state = H.grounded ? 'ground' : 'air'; };
  const release = a => { if (!a.free) { a.free = true; chain.freeAt = clock; chain.until = clock+PACE.keep; } };
  const advance = (H, dt) => {
    const a = H.act, m = a.move, t = a.target, k = a.role; a.t += dt; a.left -= dt;
    if (a.free && H.state !== 'attack') { H.act = null; return; }                   // the hero module took over with a dash or a jump
    if (a.hush) return quietly(H, a, m, t, dt); if (m.group) return X.group(H, a, m, dt);
    if (m.kind === 'step') { const e = a.towards, x = e ? e.p[0]-H.p[0] : a.dx, z = e ? e.p[2]-H.p[2] : a.dz, l = len(x, z) || 1; a.dx = x/l; a.dz = z/l; H.v[0] = a.dx*11; H.v[2] = a.dz*11; H.yaw += wrap(Math.atan2(a.dx, a.dz)-H.yaw)*Math.min(1, dt*20); if (a.t >= m.windup) done(H); return; }
    if (m.kind === 'guard') { damp(H, 8, dt); if (a.to !== undefined) H.yaw += clamp(wrap(a.to-H.yaw), -dt*TUNE.turn, dt*TUNE.turn); a.free = a.t > m.free || k === 'guard' && a.t > .06 && buf.last > a.since; if (k === 'guard' && a.t > m.active && !a.spent) { a.spent = true; emptyGuard = clock; } if (a.t > m.active+m.recover) done(H); return; }
    if (k === 'gather') return gather(H, a, m, dt); if (k === 'shield') return shield(H, a, m, dt); if (m.drop) return slam(H, a, m, dt);
    if (k === 'crate_lift' || k === 'crate_hurl' || k === 'flare' || k === 'wave' || k === 'weave') { damp(H, 8, dt); if (!H.grounded) a.gravity = 9; if (!a.struck && a.left <= 0) { a.struck = true; m.at?.(H, a, m); if (k === 'crate_hurl') C.hurl(H, t, a); if (k === 'flare') flare(H, m); if (k === 'wave') wave(H, m, m.reach, 1); if (k === 'weave') X.woven(H, a); }
      if (k === 'crate_lift' && a.struck && -a.left > m.free) { if (!C.crate) return done(H); return begin(H, MOVES.crate_hurl, t && !t.dead ? t : C.pick(H, 14)); } }
    else if (k === 'sweep') {
      if (!a.told && a.left <= 0) { a.told = true; m.at?.(H, a, m); } if (a.left > -m.active) { const s = m.slide*clamp(1+a.left*1.2, .55, 1); H.v[0] = a.dx*s; H.v[2] = a.dz*s; } else damp(H, 9, dt);
      if (a.left <= 0 && a.left > -m.active) for (const e of W.actors) { if (e.team !== 'choir' || e.dead || a.seen.includes(e) || lying(e)) continue; const dx = e.p[0]-H.p[0], dz = e.p[2]-H.p[2], d = len(dx, dz) || 1; if (d < m.reach && Math.abs(e.p[1]-H.p[1]) < 1.2) { a.seen.push(e); land(H, e, a, m, a.dx*.6+dx/d*.4, a.dz*.6+dz/d*.4); } }
    } else if (!a.struck) { if (a.left > 0) travel(H, a, m, t, dt); else contact(H, a, m, t); }
    else if (a.grip) held(H, a, m, dt);
    else { damp(H, m.leap || m.air || m.over ? 7 : 11, dt); if (k === 'air_wheel' && a.left > -m.active) wheel(H, a, m); if (m.air && !H.grounded) { a.gravity = 8; if (H.v[1] < -2.5) H.v[1] = -2.5; } else a.gravity = undefined; }
    if (!a.grip) H.yaw += clamp(wrap(Math.atan2(a.dx, a.dz)+((m.back || a.from && a.struck) && a.left > -m.free ? Math.PI : 0)-H.yaw)*Math.min(1, dt*(a.left > 0 ? 26 : 12)), -dt*TUNE.turn, dt*TUNE.turn); if (t && !t.dead) H.lookAt?.(t.p);
    if (a.left <= -(m.free ?? .1) || a.struck && a.left <= -PACE.soon && !a.from && m.limb !== 'hold' && clock-buf.strike < TUNE.buffer) release(a); if (a.left < -(m.active+m.recover)) done(H);
  };
  const travel = (H, a, m, t, dt) => {                                             // arrive at arm's length exactly at contact
    if (!t) { H.v[0] = a.dx*2.6; H.v[2] = a.dz*2.6; return; } if (a.from) return spring(H, a, m, t, dt);
    const dx = t.p[0]-H.p[0], dz = t.p[2]-H.p[2], d = len(dx, dz), left = Math.max(a.left, .014), lead = d > 2 ? .5 : .15; if (d > .25) { a.dx = dx/d; a.dz = dz/d; }
    const gap = d-m.reach*(m.low ? .55 : .8), ease = a.wind > .16 ? clamp(.62+.85*(1-a.left/a.wind), 0, 1.25) : 1, s = clamp(gap/left*ease, m.low ? -6 : -3, a.fly ? 27 : PACE.stride*1.3); H.v[0] = a.dx*s+t.v[0]*lead; H.v[2] = a.dz*s+t.v[2]*lead;
    if (a.fly) { const g = m.leap ? 24 : 0, dy = t.p[1]-H.p[1]; a.gravity = g; if (!g) H.v[1] = clamp(dy/left, -30, 22); else if (!a.up) { a.up = true; H.v[1] = clamp(dy/left+g*left*.5, -14, 14); H.grounded = false; } }
  };
  // his back to a wall and somebody in front of him: up the wall in two steps, over their head, and both heels send them where he stood
  const spring = (H, a, m, t, dt) => {
    const u = 1-a.left/a.wind, f = a.from, q = Math.min(1, u+dt/a.wind), w = clamp(q/.36), o = clamp((q-.36)/.64), e = o*o*(3-2*o), y = q < .36 ? 1.25*Math.sin(w*1.571) : 1.25+(1-(2*o-.62)**2)*1.15-.708-.42*o-.1*o*o;
    one[0] = f[0]-a.dx*.42*w*(1-e)+(t.p[0]+a.dx*1.15-f[0])*e; one[1] = f[1]+Math.max(.1, y); one[2] = f[2]-a.dz*.42*w*(1-e)+(t.p[2]+a.dz*1.15-f[2])*e;
    for (let i = 0; i < 3; i++) H.v[i] = clamp((one[i]-H.p[i])/Math.max(dt, .004), -24, 24); H.grounded = false; a.gravity = 0; if (!t.act || UPRIGHT[t.act.name]) { t.v[0] *= .8; t.v[2] *= .8; } };
  const wheel = (H, a, m) => { for (const e of W.actors) { if (e.team !== 'choir' || e.dead || a.seen.includes(e)) continue; const dx = e.p[0]-H.p[0], dz = e.p[2]-H.p[2], d = len(dx, dz) || 1; if (d < m.wheel && Math.abs(e.p[1]-H.p[1]) < 1.9) { a.seen.push(e); land(H, e, a, m, dx/d, dz/d); } } };
  const contact = (H, a, m, t) => {
    const k = a.role; a.struck = true; m.at?.(H, a, m); const miss = () => { a.missed = true; chain.n = 0; a.gravity = undefined; W.emit('swish', { p: H.p, kind: m.kind }); }; if (!t) return miss();
    const dx = t.p[0]-H.p[0], dz = t.p[2]-H.p[2], d = len(dx, dz); if (t.dead || d > m.reach+.75 || Math.abs(t.p[1]-H.p[1]) > (m.air ? 1.8 : 1.5)) return miss();
    if (d > .1) { a.dx = dx/d; a.dz = dz/d; } let ux = a.dx, uz = a.dz; if (a.from) { a.gravity = undefined; H.v[0] = a.dx*1.5; H.v[1] = 2.2; H.v[2] = a.dz*1.5; } if (k === 'air_wheel') a.seen.push(t);
    a.ux = ux; a.uz = uz; if (m.effect === 'fling' && !m.how && k !== 'wall_throw' && k !== 'ledge_throw' && k !== 'air_drive') whither(a, t);
    if (m.carry && !t.foe) { take(H, t, a); m.carry(H, a, m, 0, 0); return; }
    if (m.raise) W.emit('stamp', { p: H.p, k: m.raise, dir: m.low ? [a.dx, 0, a.dz] : null, move: a.name }); land(H, t, a, m, a.ux, a.uz); if (m.ring) around(H, t, m); if (m.air) H.v[1] = 3.2;
  };
  // throws go where the stick points, else at the nearest other target
  const whither = (a, t) => { const k = stick(dir); if (k > .4) { a.ux = dir[0]/k; a.uz = dir[2]/k; return; } let best = null, c = 7; for (const e of W.actors) if (e !== t && e.team === 'choir' && !e.dead && standing(e)) { const q = flat(e.p, t.p); if (q < c && q > .8) { c = q; best = e; } } a.towards = best; if (best) { a.ux = (best.p[0]-t.p[0])/c; a.uz = (best.p[2]-t.p[2])/c; } };
  // ---- somebody he has hold of (a style's move with `carry`): the move places them until its active part is over, then the blow lands. If he is hit or dodges away they fall where they are (react.js)
  const take = (H, t, a) => { a.grip = t; C.react(t, 'swung', 9, a.dx, a.dz, 1); W.emit('hit', { from: H, to: t, damage: 0, kind: 'light', p: [t.p[0], t.p[1]+1.2, t.p[2]], dir: [a.dx, 0, a.dz], beat: false, move: a.name, out: false, numb: 0 }); };
  const held = (H, a, m, dt) => {
    const t = a.grip, s = clamp(-a.left/m.active); if (t.act?.name !== 'swung') { a.grip = null; return; } t.v[0] = t.v[1] = t.v[2] = 0; t.grounded = true; m.carry(H, a, m, s, dt); if (m.jolts && a.n < m.jolts.length && s >= m.jolts[a.n].s) jolt(H, t, a, m.jolts[a.n++]); if (m.sweep && s > m.sweep.from && s < m.sweep.to) swept(H, t, a, m); if (s < 1) return;
    a.grip = null; a.dx = Math.sin(H.yaw); a.dz = Math.cos(H.yaw); t.act = null; land(H, t, a, m, a.ux, a.uz); if (m.ring) around(H, t, m); };
  // a knee, a short blow while he has them: they feel it and stay in his hands. The one that ends it is the blow of the move itself
  const jolt = (H, t, a, q) => { t.hp = Math.max(1, t.hp-(q.damage ?? 4)*C.style.weight.power); t.flash = .11; W.freeze = Math.max(W.freeze, .045); H.shake?.(.12, [a.dx, 0, a.dz]); W.emit('hit', { from: H, to: t, damage: q.damage ?? 4, kind: q.kind ?? 'light', p: [t.p[0], t.p[1]+(q.place === 'high' ? 1.5 : q.place === 'low' ? .5 : 1.1), t.p[2]], dir: [a.dx, 0, a.dz], beat: false, move: a.name, place: q.place ?? 'mid', force: .5, out: false, numb: 0 }); C.count(H); };
  // whoever stands too near while he goes round with somebody on his shoulders: once each, away from him and along with the turn (a.th: his direction one picture ago)
  const swept = (H, t, a, m) => { const q = m.sweep, w = wrap(H.yaw-(a.th ?? H.yaw)) < 0 ? -1 : 1; a.th = H.yaw; a.seen ??= [t]; for (const e of W.actors) { if (e === t || e.team !== 'choir' || e.dead || e.hidden || a.seen.includes(e) || lying(e) || Math.abs(e.p[1]-H.p[1]) > 1.6) continue; const x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], d = len(x, z) || 1; if (d > q.r) continue; a.seen.push(e); if (C.strike(H, e, { move: m.name, damage: q.damage, push: q.push, lift: q.lift, stun: q.stun, kind: 'heavy', effect: 'down', place: 'high', quiet: a.seen.length > 3 }, x/d*.6+z/d*w*.8, z/d*.6-x/d*w*.8)) C.count(H); } };
  const around = (H, t, m) => { const q = m.ring; let n = 0; for (const e of W.actors) { if (e === t || e.team !== 'choir' || e.dead || e.hidden || lying(e)) continue; const x = e.p[0]-t.p[0], z = e.p[2]-t.p[2], d = len(x, z) || 1; if (d > q.r || Math.abs(e.p[1]-t.p[1]) > 1.8) continue; if (C.strike(H, e, { move: m.name, damage: q.damage ?? 10, push: q.push ?? 5, lift: q.lift ?? 2.4, stun: q.stun ?? 1.1, kind: 'heavy', effect: q.effect ?? 'down', place: 'mid', quiet: n++ > 1 }, x/d, z/d)) C.count(H); } };
  // one blow has landed: the flow grows, and with it the charge for a finisher
  const tier = () => C.charge >= TUNE.tiers[1] ? 2 : C.charge >= TUNE.tiers[0] ? 1 : 0;
  C.count = H => { C.flow++; C.flowAt = clock; const was = C.tier; if (!H.act?.move?.group) C.charge = Math.min(TUNE.tiers[1], C.charge+1); C.tier = tier(); if (C.tier > was) W.emit('flow', { p: H.p, n: C.flow, tier: C.tier }); };
  const land = (H, t, a, m, ux, uz) => { const k = a.role; if (!C.strike(H, t, { move: m.name, damage: m.damage, push: m.push, lift: m.lift, stun: m.stun, kind: m.kind, effect: m.effect, beat: a.beat, place: m.place, over: m.over_rail, low: m.low || !m.style && k === 'reap' || k === 'sweep' }, ux, uz)) return; C.count(H); H.gain?.(a.beat ? 3 : 1); m.hit?.(H, t, a, m); if (k === 'pin') W.emit('pinned', { actor: t, p: t.p }); };
  const gather = (H, a, m, dt) => {
    damp(H, 6, dt); a.gravity = H.grounded ? undefined : 7; if (a.fizz) { a.free = a.t > .2; if (a.t > .4) done(H); return; } if (a.t < m.windup) return;
    if (W.input.down('burst') && (H.lumen ?? 0) > MOVES.shield.cost+3 && H.spend?.(MOVES.shield.cost)) { begin(H, MOVES.shield, null); W.emit('shield', { on: true, p: H.p }); } else if (W.suits?.wave?.(H, C)) return; else if (H.spend?.(suited(H, MOVES.wave).cost)) begin(H, MOVES.wave, null); else { a.fizz = true; W.emit('empty', { p: H.p }); } };
  const shield = (H, a, m, dt) => {
    damp(H, 6, dt); a.gravity = H.grounded ? undefined : 9; const s = C.soonest(H, .9); if (s) { const w = Math.atan2(s.p[0]-H.p[0], s.p[2]-H.p[2]); H.yaw += wrap(w-H.yaw)*Math.min(1, dt*12); a.dx = Math.sin(H.yaw); a.dz = Math.cos(H.yaw); }
    if (a.stop === undefined) { C.shield = Math.min(1, C.shield+dt*9); if (a.t < m.active && !a.broken && (W.input.down('burst') || a.t < .2) && H.spend?.(m.drain*dt)) return; a.stop = a.t; a.free = true; a.left = 0; W.emit('shield', { on: false, p: H.p, broken: !!a.broken }); } if (a.t > a.stop+m.recover) done(H); };
  // ---- the drop: from the air, the wings, a wall, a line, a ledge or a perch. It bends towards somebody below him, or keeps the speed he had
  const FALL = 36, HOLDS = { perch: 1, ledge: 1, wall: 1, tether: 1, glide: 1 };
  const below = (H, out) => { let best = null, c = 1e9; for (const e of W.actors) { if (e.team !== 'choir' || e.dead || e.hidden || e.act?.name === 'hanging' || e.act?.name === 'hoisted') continue; const drop = H.p[1]-e.p[1]; if (drop < 2.2) continue; const t = .2+drop/FALL, x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], q = len(x-H.v[0]*t*.6, z-H.v[2]*t*.6), l = len(x, z); if (Math.min(q, l) > Math.max(3, drop*.7) || l/t > 34) continue; if (q+l*.3 < c && (sees(H, e) || out && W.city.solid.clear([H.p[0]+out[0]*1.8, H.p[1]+1, H.p[2]+out[1]*1.8], eyeOf(e, two), thin))) { c = q+l*.3; best = e; } } return best; };
  const edge = H => { const s = stick(dir), x = s > .3 ? dir[0]/s : Math.sin(H.yaw), z = s > .3 ? dir[2]/s : Math.cos(H.yaw); return !W.city.solid.ground(H.p[0]+x*1.6, H.p[1]+.5, H.p[2]+z*1.6, 2.6) && [x, z]; };
  const drop = H => {
    const was = H.state, off = was === 'perch' || was === 'ledge' || was === 'wall' || H.grounded, out = off ? edge(H) : null, t = below(H, out); let ux = 0, uz = 0; if (t) { const x = t.p[0]-H.p[0], z = t.p[2]-H.p[2], l = len(x, z) || 1; ux = x/l; uz = z/l; } else if (out) { [ux, uz] = out; } else { const l = len(H.v[0], H.v[2]); if (l > .5) { ux = H.v[0]/l; uz = H.v[2]/l; } else { ux = Math.sin(H.yaw); uz = Math.cos(H.yaw); } }
    H.edge = null; H.tether = null; const a = begin(H, MOVES.slam, t, { y0: H.p[1], off, dx: ux, dz: uz }); if (off) { H.grounded = false; H.p[1] += .04; H.v[0] = ux*8; H.v[1] = 4.2; H.v[2] = uz*8; a.wind = a.left = .28; } a.keep = Math.min(16, len(H.v[0], H.v[2])); return true; };
  const slam = (H, a, m, dt) => {
    const t = a.target;
    if (a.struck) { a.gravity = undefined; const s = a.t-a.hitAt; a.left = -s; damp(H, 14, dt); if (s > .12) { release(a); const k = stick(dir); if (k > .3) { const v = 8.5+Math.min(2.5, a.fall*.12); H.v[0] = dir[0]/k*v; H.v[2] = dir[2]/k*v; H.yaw = Math.atan2(dir[0], dir[2]); done(H); return; } } if (s > m.active+m.recover) done(H); return; }      // with the stick held he is running again after an eighth of a second
    a.gravity = 0; if (a.t < a.wind) { if (!a.off) { damp(H, 1, dt); H.v[1] = 1.4; } else H.v[1] -= 14*dt; a.left = Math.max(.03, a.wind-a.t); return; }
    if (t && !t.dead) { const x = t.p[0]+t.v[0]*.1-H.p[0], z = t.p[2]+t.v[2]*.1-H.p[2], d = len(x, z) || 1, left = Math.max(.03, (H.p[1]-t.p[1])/FALL), s = Math.min(40, Math.max(0, d-.7)/left); if (d > .2) { a.dx = x/d; a.dz = z/d; } H.v[0] = a.dx*s; H.v[2] = a.dz*s; H.lookAt?.(t.p); } else { H.v[0] = a.dx*a.keep; H.v[2] = a.dz*a.keep; }
    H.yaw += wrap(Math.atan2(a.dx, a.dz)-H.yaw)*Math.min(1, dt*10); H.v[1] = -FALL; a.left = .02; const g = W.city.solid.ground(H.p[0], H.p[1]+.2, H.p[2], 6); a.near = g ? Math.max(0, H.p[1]-g.p[1])/FALL : 1;
    if (H.grounded) { a.struck = true; m.at?.(H, a, m); a.hitAt = a.t; a.left = 0; H.v[1] = 0; const fall = a.fall = Math.max(0, a.y0-H.p[1]); wave(H, m, m.reach+Math.min(2.4, fall*.1), 1+Math.min(1, fall*.05)); W.emit('land', { p: H.p, speed: FALL, slam: true }); } else if (a.t > 7) done(H); };
  const quietly = (H, a, m, t, dt) => {
    const l = Math.max(a.left, .016), s = clamp(-a.left/m.active); H.yaw += wrap(Math.atan2(a.dx, a.dz)-H.yaw)*Math.min(1, dt*18);
    if (a.role === 'hush_back') {
      if (a.left > 0) { const k = Math.min(9, 1/Math.max(a.left-a.wind*.4, .06)); H.v[0] = (t.p[0]-Math.sin(t.yaw)*.42-H.p[0])*k; H.v[2] = (t.p[2]-Math.cos(t.yaw)*.42-H.p[2])*k; a.dx = Math.sin(t.yaw); a.dz = Math.cos(t.yaw); } else damp(H, 14, dt);
      if (!a.struck && a.left <= 0) { a.struck = true; H.shake?.(.06); hushed(H, t, m); } if (a.struck && !a.laid && -a.left > m.hold) { a.laid = true; C.lay(t, true, a.dx, a.dz, -1, 'asleep'); } }
    else if (a.role === 'hush_drop') {
      if (a.left > 0) { const g = 30; a.gravity = g; H.v[0] = (t.p[0]-a.dx*.35-H.p[0])/l; H.v[2] = (t.p[2]-a.dz*.35-H.p[2])/l; H.v[1] = (t.p[1]+.5-H.p[1])/l+g*l*.5; }
      else if (a.struck) damp(H, 12, dt); else { a.struck = true; a.gravity = undefined; H.v[1] = Math.min(0, H.v[1]*.2); W.freeze = Math.max(W.freeze, .07); H.shake?.(.3, [0, -1, 0]); hushed(H, t, m); t.v[0] = a.dx*1.5; t.v[2] = a.dz*1.5; C.lay(t, true, a.dx, a.dz, 1); W.light.flash({ p: [t.p[0], t.p[1]+.6, t.p[2]], color: [1, .6, .25], r: 6, power: 14, life: .25 }); } }
    else { H.v[0] = H.v[1] = H.v[2] = 0; a.gravity = 0; if (a.left <= 0 && !a.laid) {
      if (!a.struck) { a.struck = true; a.ty = t.p[1]; t.line = [H.p[0]+a.dx*.5, H.p[1]+.2, H.p[2]+a.dz*.5]; W.light.flash({ p: [t.p[0], t.p[1]+1.5, t.p[2]], color: [1, .6, .25], r: 5, power: 9, life: .3 }); }
      const e = s*s*(3-2*s), top = H.p[1]-2.3, f = Math.min(1, dt*6); t.p[0] += (H.p[0]+a.dx*.62-t.p[0])*f; t.p[2] += (H.p[2]+a.dz*.62-t.p[2])*f; t.p[1] = a.ty+(top-a.ty)*e;
      if (s >= 1) { a.laid = true; hushed(H, t, m); const r = C.react(t, 'hanging', undefined, a.dx, a.dz); r.line = t.line; r.rest = top; r.x = t.p[0]; r.z = t.p[2]; } } }
    if (-a.left > m.free) release(a); if (-a.left > m.active+m.recover) done(H);
  };

  // ---- finishers for a group and tools in between: finish.js
  const X = createFinish(W, C, { begin, done, release, land, stick, dir, chain, sees, flat, damp, take, held, whither });

  // ---- each frame
  C.updatePlayer = (H, dt) => {
    if (C.crate || air.c) C.updateCrate(H, dt); clock += dt; C.clock = clock; const I = W.input; if (C.shield > 0 && H.act?.name !== 'shield') C.shield = Math.max(0, C.shield-dt*7); if (H.hp <= 0) return;
    if (I.hit('strike')) { const b = C.beat(), gap = 60/b.bpm; buf.good = Math.min(b.phase, 1-b.phase)*gap <= TUNE.beat && clock-buf.last > TUNE.mash; buf.strike = buf.last = clock; meant.push = stick(dir); meant.x = dir[0]; meant.z = dir[2]; meant.sx = I.move[0]; meant.sz = I.move[1]; }
    if (I.hit('parry')) buf.parry = buf.guard = clock; if (I.hit('burst')) buf.burst = clock; if (I.hit('use')) buf.use = clock; if (I.hit('dash') || I.hit('jump')) buf.dash = clock;
    const q0 = H.act, was = lent; lent = !!q0 && (!!q0.ride || !!q0.gear || !!q0.skiff || q0.name === 'held'); if (lent || was) { buf.strike = buf.parry = buf.burst = buf.use = buf.dash = -9; return; }      // on a machine, in its hands, at a tool or at the helm the buttons mean something else: the press that throws the Warden must not start a blow as well. Nor in the picture in which he comes free: the others may have run before this one
    X.keys(H);
    if (C.flow && clock-C.flowAt > TUNE.flowFor) { C.flowAt = clock-TUNE.flowFor+.3; C.flow--; C.charge = Math.max(0, C.charge-1); C.tier = tier(); }
    if (H.act?.move) advance(H, dt); const a = H.act, open = !a || a.free;
    if (!open) { if (clock-buf.strike < TUNE.buffer && clock-buf.last < TUNE.busy) buf.strike += dt; if (clock-buf.parry < TUNE.guardBuffer && clock-buf.guard < TUNE.busyGuard) buf.parry += dt; }
    // A blow can be broken off at any moment but the one of contact, for a guard, a dodge or a jump. A throw that already has hold of someone cannot
    const early = a?.role === 'flare' || a?.role === 'crate_hurl', loose = a?.move && (a.role === 'gather' || a.role === 'weave' || a.role === 'crate_lift' || early && a.left > .07 || a.move.kind === 'step' || (a.move.kind === 'light' ? a.left > .03 || a.left < -.02 : !a.hush && !a.move.group && (a.grip || a.move.limb && a.move.limb !== 'hold') && !a.from && (a.left > .07 || a.left < -.05)));
    if (loose && !open && a.role === 'flare' && (clock-buf.dash < TUNE.guardBuffer || clock-buf.parry < TUNE.guardBuffer)) H.gain?.(suited(H, MOVES.flare).cost);      // the light he had gathered for it is his again
    if (clock-buf.dash < TUNE.guardBuffer && loose && !open) { buf.dash = -9; a.free = true; a.again = false; a.yielded = clock; return; }      // the hero module sees that he is free and dodges with the next step
    if (clock-buf.parry < TUNE.guardBuffer && (open || loose)) { if (a) a.again = false; buf.parry = -9; guard(H); }
    else if (!open || clock-a?.yielded < .05) return;
    else if (clock-buf.burst < TUNE.guardBuffer) { buf.burst = -9; burst(H); }
    else if (X.weave(H)) return;
    else if (clock-buf.use < TUNE.guardBuffer && C.tier && X.finish(H)) buf.use = -9;
    else if (clock-buf.strike < TUNE.buffer) { buf.strike = -9; strike(H); }
    else if (clock-buf.use < .1) { buf.use = -9; const q = C.quiet(H); if (q) hush(H, q, C.quietHow); else grab(H); }
  };
  C.resetPlayer = () => { chain.n = 0; chain.until = chain.land = -9; buf.strike = buf.parry = buf.burst = buf.use = buf.dash = buf.last = buf.guard = emptyGuard = -9; X.reset(); runs = 0; C.charge = C.tier = 0; C.counter.until = -9; C.shield = 0; C.flow = 0; C.numb = 0; };
}
