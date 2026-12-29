// The blaster: light pressed into a bolt and shot out of the plates on his right forearm. Also while he runs, falls or glides.
//   tap       one bolt at once, five in a second at most. Whoever is near the middle of the picture is meant
//   hold      it gathers. Let go when the circle has closed: one heavy shot that breaks a guard and throws people off their feet
//   in a string   the key between two blows shoots whoever he is fighting, and the string goes on
//   beaten by whoever turns bolts aside, and by an empty gauge
// A suit may load it with something else: H.suit.gear = { blaster: 'frost' | 'scatter' | 'heavy' | 'hush' }, see KINDS.
// A blow of his carries by: 'bolt' | 'charge', p, d, part, charm, so that everybody can answer it in a way of their own.
// Events: gear { id: 'blaster', kind: 'shot' | 'hit' | 'stop' | 'wall' | 'full', p, big, actor }
import { clamp, damp } from '../engine/math.js';
const TUNE = { speed: 74, range: 46, cone: .13, r: .09, damage: 6, push: 1.6, stun: .32, full: .6, bigDamage: 24, bigPush: 8, bigStun: 1.2, bigCost: 9 }, ICE = [.42, .95, 1.6], NIGHT = [.42, .46, .62], IVORY = [2.0, 1.75, 1.35], AMBER = [1.9, .95, .30], TAU = 6.2832;
const KINDS = {
  frost: { name: 'Cold bolts', line: 'Whoever is hit stands stiff for a moment, after a charged shot for three seconds. The biggest half as long, machines never.', color: ICE, tune: { charm: 'frost', damage: 5, stiff: .7, bigStiff: 3, bigDamage: 16, bigPush: 0 } },
  scatter: { name: 'Scatter', line: 'Five short bolts in a fan. Strong up close, nothing beyond nine metres.', tune: { fan: 5, range: 9, speed: 60, cool: .5, price: 7, damage: 20, push: 6, stun: .7, bigDamage: 32, bigPush: 10 } },
  heavy: { name: 'Slow heavy bolts', line: 'Less than half as many bolts, but each one pushes them back.', tune: { speed: 52, cool: .5, price: 7, damage: 15, push: 7.5, stun: .7, r: .13, thick: 1.7, blow: 'heavy', bigDamage: 34, bigPush: 12 } },
  hush: { name: 'Quiet bolts', line: 'Nobody hears them. People who have not noticed you fall asleep, all but the biggest.', color: NIGHT, tune: { speed: 60, price: 5, damage: 5, silent: true, thick: .8 } } };
const COOL = .2, COST = 4, BASE = TUNE.damage, POINT = { turn: .55, len: 1 };
const CORNERS = new Float32Array([-1, .55, -1, 1, -1, 1, -.55, 1, 1, .55, 1, 1, 1, 1, .55, 1, -1, -.55, -1, -1, -1, -1, -.55, -1, 1, -.55, 1, -1, 1, -1, .55, -1]), CROSS = new Float32Array([-1, 0, -.35, 0, .35, 0, 1, 0, 0, -1, 0, -.35, 0, .35, 0, 1]);
export function createBlaster(X) {
  const { W, H, D, aim: A } = X, Q = D.Q, solid = W.city.solid, bolts = Array.from({ length: 14 }, () => ({ on: false, p: [0, 0, 0], d: [0, 0, 1], o: [0, 0, 0], t: 0, v: 0, most: 0, who: null, big: false, chain: false, bare: false })), hand = [0, 0, 0], goal = [0, 0, 0], tail = [0, 0, 0], head = [0, 0, 0], e = [0, 0, 0];
  let kind = null, flying = 0, shot = false, queued = false, held = 0, charge = 0, full = false, out = 9, seen = 0;
  const g = k => kind?.tune[k] ?? TUNE[k], color = () => kind?.color ?? AMBER, look = () => { kind = X.kind('blaster'); };
  // what a bolt does: the upgrade raises TUNE.damage, and what a suit loads rises with it.      how far: a fan never gets further than its card says
  const hurts = big => big ? g('bigDamage') : g('damage')*(kind?.tune.damage ? TUNE.damage/BASE : 1), far = big => g('range')*(big && !g('fan') ? 1.3 : 1);
  // whoever suspects nothing goes to sleep the way of a silent takedown. As an ordinary blow it would be felt by everybody within 46 m
  const lull = (a, p, dx, dz, big) => { const n = a.act?.name; if (a.dead || n === 'held' || n === 'hoisted') return false; const C = W.combat; a.v[0] = a.v[2] = 0; C.lay(a, true, dx, dz, undefined, 'asleep'); W.emit('takedown', { to: a, p, kind: 'bolt' }); C.finish(a, H, p); X.tell('blaster', 'hit', p, { actor: a, big }); return true; };
  const blow = { move: 'blaster', by: 'bolt', p: null, part: '', d: null, damage: 0, push: 0, lift: 0, stun: 0, kind: 'light', effect: 'stagger', place: 'high', charm: '', secs: 0, quiet: true };
  function strike(a, d, p, part, big, chain, damage, push) {
    const l = Math.sqrt(d[0]*d[0]+d[2]*d[2]), dx = l > .05 ? d[0]/l : Math.sin(H.yaw), dz = l > .05 ? d[2]/l : Math.cos(H.yaw), sleep = !!kind?.tune.silent && A.asleep(a), b = blow; b.by = big ? 'charge' : 'bolt'; b.p = [p[0], p[1], p[2]]; b.d = [d[0], d[1], d[2]]; b.part = part; b.charm = g('charm') ?? '';      // new places only here: combat keeps them
    if (sleep) return lull(a, b.p, dx, dz, big); b.damage = damage; b.push = push; b.lift = big ? 2.6 : 0; b.stun = big ? g('bigStun') : chain ? .7 : g('stun'); b.kind = big ? 'burst' : g('blow') ?? 'light'; b.effect = big && !b.charm ? 'down' : 'stagger';
    const ok = W.combat.strike(H, a, b, dx, dz), at = b.p; X.tell('blaster', ok ? 'hit' : 'stop', at, { actor: a, big }); if (!ok) return false; if (big || chain) W.combat.count?.(H); if (b.charm === 'frost' && !a.dead) A.chill(a, big ? g('bigStiff') : g('stiff')); if (big) { W.freeze = Math.max(W.freeze, .06); H.shake?.(.28, [dx, .1, dz]); } return true; }
  // the bolt flies from his shoulder, where nothing is in the way, and its light joins it from the hand within a few metres
  function send(big, chain, bare, turn, most) { let b = bolts[0]; for (const q of bolts) { if (!q.on) { b = q; break; } if (q.t > b.t) b = q; } if (!b.on) flying++; const c = Math.cos(turn), s = Math.sin(turn), f = A.from, d = A.d; b.on = true; for (let i = 0; i < 3; i++) { b.p[i] = f[i]; b.o[i] = hand[i]-f[i]; } b.d[0] = d[0]*c+d[2]*s; b.d[1] = d[1]; b.d[2] = d[2]*c-d[0]*s; b.t = 0; b.v = g('speed')*(big ? .86 : 1); b.most = most; b.who = turn ? null : A.who; b.big = big; b.chain = chain; b.bare = bare; }
  function fire(big, chain) {
    look(); X.body.wrist('R', hand); if (Math.abs(H.p[0]-hand[0])+Math.abs(H.p[2]-hand[2]) > 3) for (let i = 0; i < 3; i++) hand[i] = A.from[i]; const reach = far(big), n = g('fan'); A.line(g('speed')); for (let i = 0; i < 3; i++) goal[i] = A.p[i]; out = 0; api.wait = 1; H.seams = Math.max(H.seams ?? 0, big ? 2.5 : 1.2);
    if (n) { for (let i = 0; i < n; i++) send(big, chain, true, (i-(n-1)/2)*.11, reach); fan(big, chain, reach); } else send(big, chain, false, 0, reach);
    if (!chain) X.look(.8); X.tell('blaster', 'shot', H.p, { big }); A.fired(big ? 'charge' : 'bolt', reach, !!g('silent')); X.flash(hand, big ? 7 : 4.5, big ? 13 : 7, big ? .2 : .09, color()); if (!g('silent')) W.emit('noise', { p: H.p, loud: big ? .6 : .34, kind: 'blaster' });
    if (big) { H.shake?.(.2, [-A.d[0], 0, -A.d[2]]); if (!H.grounded) for (let i = 0; i < 3; i++) H.v[i] -= A.d[i]*2.2; X.shot('launch', { gain: .42, rate: 1.7, hp: 300, wet: .3 }); X.shot('dash1', { gain: .4, rate: 1.2, wet: .3 }); X.hum(57, 38, .3, .10, { up: .02, open: 5 }); }
    else { const s = g('silent') ? .35 : 1; X.shot('dash1', { gain: .30*s, rate: 2.3*(1+.08*Math.random()), hp: 600, wet: .15 }); X.hum(76, 57, .08, .05*s, { up: .01, open: 6 }); } }
  // the fan does not wait for its bolts: whoever stands in it is hit once, the harder the closer
  function fan(big, chain, reach) { const f = A.from, d = A.d; for (let n = W.actors.length-1; n >= 0; n--) { const a = W.actors[n]; if (!a || !A.foe(a)) continue; A.good(a, e, f); const x = e[0]-f[0], y = e[1]-f[1], z = e[2]-f[2], l = Math.sqrt(x*x+y*y+z*z) || .1; if (l > reach+(a.foe ? 1 : 0) || (x*d[0]+y*d[1]+z*d[2])/l < (l < 2 ? .5 : .90) || !solid.clear(f, e, A.thin)) continue; const k = 1-.72*clamp((l-1.5)/(reach-1.5)); tail[0] = x/l; tail[1] = y/l; tail[2] = z/l; strike(a, tail, e, '', big, chain, hurts(big)*k, g(big ? 'bigPush' : 'push')*k); } }
  const end = b => { if (b.on) { b.on = false; b.who = null; flying--; } };
  function step(b, dt) {
    if (b.who && b.t > 1.5) { if (b.who.dead) b.who = null; else { A.good(b.who, e, b.p); const d = b.d, x = e[0]-b.p[0], y = e[1]-b.p[1], z = e[2]-b.p[2], l = Math.sqrt(x*x+y*y+z*z) || 1, k = Math.min(1, dt*6); if (l > 1.2 && (x*d[0]+y*d[1]+z*d[2])/l > .8) { d[0] += (x/l-d[0])*k; d[1] += (y/l-d[1])*k; d[2] += (z/l-d[2])*k; const m = 1/(Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]) || 1); d[0] *= m; d[1] *= m; d[2] *= m; } } }
    const go = Math.min(b.v*dt, b.most-b.t), wall = solid.ray(b.p, b.d, go+.02, A.thin), most = wall ? wall.t : go, big = b.big, a = b.bare ? null : A.meet(b.p, b.d, most, g('r')*(big ? 2.4 : 1));
    if (a) { for (let i = 0; i < 3; i++) head[i] = A.spot[i]; end(b); strike(a, b.d, head, A.part, big, b.chain, hurts(big)*(b.chain ? 1.5 : 1), g(big ? 'bigPush' : 'push')); return; }
    for (let i = 0; i < 3; i++) b.p[i] += b.d[i]*most; b.t += most; if (wall) { ends(b, wall); end(b); } else if (b.t >= b.most-.01) end(b); }
  // a wall: a spark, and a lamp that was meant goes out
  function ends(b, h) {
    const F = W.fx; F?.spark?.(F.burn ? b.big ? 'bolt big' : 'bolt' : b.big ? 'burst' : 'light', h.p, h.n); X.flash(h.p, b.big ? 7 : 3.2, b.big ? 16 : 5, .14, color()); X.tell('blaster', 'wall', h.p, { big: b.big }); if (!g('silent')) W.emit('noise', { p: [h.p[0], h.p[1], h.p[2]], loud: .25, kind: 'bolt-wall' }); X.shot('ignite2', { p: h.p, gain: b.big ? .5 : .22, rate: b.big ? 1.1 : 1.8 });
    for (const l of W.city.lamps) { const x = l.p[0]-h.p[0]; if (x > .7 || x < -.7 || l.charge < .06) continue; const y = l.p[1]-h.p[1], z = l.p[2]-h.p[2]; if (x*x+y*y+z*z > .5) continue; l.charge = 0; W.fx?.spark?.('parry', l.p, [0, -1, 0], 'hero'); break; } }

  const api = { id: 'blaster', name: 'BLASTER', line: 'Quick bolts of light. Hold for one shot that breaks a guard.', icon: '-.95 .30 .35 .30 .62 .12 .62 -.12 .35 -.30 -.95 -.30|-.62 .30 -.62 -.30|-.22 .30 -.22 -.30|.80 0 1 0|.74 .28 .90 .42|.74 -.28 .90 -.42', get cost() { return X.kind('blaster')?.tune.price ?? COST; }, get cool() { return X.kind('blaster')?.tune.cool ?? COOL; }, quick: true, on: false, earned: () => true, tune: TUNE, kinds: KINDS,
    up: { name: 'Quick Coil', cost: 3, line: 'The charged shot is ready in a third of a second, and every bolt hits harder.', tune: { full: .34, damage: 8 } }, get flying() { return flying; }, get charge() { return charge; },
    ready() { shot = queued = full = false; charge = held = 0; look(); },
    // the first bolt leaves in the frame after the key: by then the fight has had its chance to take the key for a string
    hold(dt, secs, active) { if (!active) return; held = secs; A.at(g('range'), g('cone')); if (!shot && api.wait <= 0) { shot = true; if (X.pay(api)) fire(false, false); } charge = clamp((secs-.12)/g('full')); H.aiming = charge > 0; X.body.reach('R', A.p, charge > 0 ? 1 : .9, POINT); if (charge >= 1 && !full) { full = true; X.tell('blaster', 'full'); X.chime(4, .12); X.chime(6, .10, 0, .05); X.body.wrist('R', hand); X.flash(hand, 4, 9, .2, color()); } },
    release() { const go = charge >= 1; charge = 0; H.aiming = false; if (!shot) { queued = true; return; } if (!go || !X.pay(api, g('bigCost'))) return; A.at(far(true), g('cone')); fire(true, false); },
    away() { charge = 0; H.aiming = false; shot = queued = false; },
    // between two blows: src/combat/finish.js has taken the light for it and looked at the waiting
    weave(h, who) { look(); if (who) A.to(who); else A.at(g('range'), g('cone')); fire(false, true); api.wait = .45/api.cool; return true; },
    use(how = {}) { look(); if (how.actor) A.to(how.actor); else if (how.at) { A.shoulder(); A.who = null; for (let i = 0; i < 3; i++) A.p[i] = how.at[i]; } else A.at(g('range'), g('cone')); fire(!!how.big, !!how.chain); },
    stop() { for (const b of bolts) end(b); H.aiming = false; charge = seen = 0; shot = queued = false; out = 9; },
    update(dt) { if (queued && api.wait <= 0) { queued = false; if (H.hp > 0 && X.pay(api)) { A.at(g('range'), g('cone')); fire(false, false); } } if (out < .5) { out += dt; X.body.reach('R', goal, out < .3 ? 1 : (.5-out)/.2, POINT); } if (X.E.aiming === api) seen = damp(seen, held > .12 ? 1 : 0, 16, dt); else if (seen) { seen = damp(seen, 0, 18, dt); if (seen < .02) seen = 0; } if (flying) for (const b of bolts) if (b.on) step(b, dt); },
    glow() {
      if (!flying && !seen) return; const c = color(), w = g('thick') ?? 1;
      if (flying) for (const b of bolts) { if (!b.on) continue; const L = Math.min(b.t+.25, b.big ? 2.6 : 1.7), f = Math.exp(-b.t*.30), f1 = Math.min(1, Math.exp(-(b.t-L)*.30)), z = w*(b.big ? 2.1 : 1); D.ink(-.046*z, c); for (let i = 0; i < 3; i++) { Q[i] = b.p[i]-b.d[i]*L+b.o[i]*f1; Q[4+i] = head[i] = b.p[i]+b.o[i]*f; } Q[12] = 0; Q[13] = 1.5; D.put(); Q[3] = -.016*z; Q[8] = IVORY[0]; Q[9] = IVORY[1]; Q[10] = IVORY[2]; Q[12] = .1; Q[13] = 1.6; D.put(); if (b.big) { const s = W.time*14; D.face(head, .13, s, s+4.4, 9, 2.4, c, 0, 1); D.face(head, .22, -s, 3.2-s, 9, 1.4, c, 0, .7); } }
      if (!seen) return; X.body.wrist('R', hand); const k = seen, t = charge >= 1 ? 1+.25*Math.sin(W.time*22) : 1; if (charge > .02) { D.face(hand, .10+.03*(1-charge), 1.571, 1.571+TAU*charge, 4+Math.round(14*charge), 2.4, c, 0, k*t*1.2); D.face(hand, .035+.03*charge, 0, TAU, 8, 3, IVORY, 0, k*charge*t); }
      // what he means: four corners round it, which close as the shot gathers
      const p = A.p, m = D.scale(p), r = (A.who ? Math.max(.42, 15*m) : 9*m)*(1.35-.35*charge); D.strokes(A.who ? CORNERS : CROSS, p, r, charge >= 1 ? IVORY : c, k*(.55+.45*charge), charge >= 1 ? 2.4 : 1.7, 0); } };
  return api;
}
