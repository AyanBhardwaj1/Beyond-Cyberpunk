// The laser: one line of light out of the plates on his right forearm, swept over everybody who stands in front of him.
//   tap       a sweep from one side to the other, chest high. The next one goes back the other way
//   hold      after the sweep the line stays on and follows his eyes, for a second or so. It burns the gauge down while it does
//   in a string   the key between two blows sweeps past whoever he is fighting, and the string goes on
//   it goes through people, not through walls. It cuts what hangs on a line (W.shards.cuts), motes, doors, plates
//   beaten by distance, by walls, and by an empty gauge
// He turns with the line only while he stands. On the run and in the air his body belongs to src/hero, and only the arm and the line turn.
// A suit may load it with something else: H.suit.gear = { laser: 'round' | 'frost' }, see KINDS.
// A blow of his carries by: 'beam', p, d, part, charm and secs, how long the line was on that place. At most ten a second.
// Events: gear { id: 'laser', kind: 'on' | 'hit' { first: the first time this sweep } | 'stop' | 'wall' (five a second at most) | 'cut' | 'off', p, actor }. W.gear's tool has on, spot (where the line ends) and heat 0..1 (how much of its time is used up)
import { clamp, damp, wrap } from '../engine/math.js';
const TUNE = { range: 13, half: .52, secs: .42, most: 1.3, burn: 22, slice: .1, damage: 7, held: 3, r: .14, push: 1.4, stun: .45 }, ICE = [.42, .95, 1.6], EMBER = [1.9, .74, .20], TAU = 6.2832, OPT = { turn: .8, len: 1 };
const KINDS = {
  round: { name: 'Full circle', line: 'The line runs once all the way round you and hits everybody within nine metres.', tune: { round: true, range: 9, secs: .62, damage: 9, push: 4 } },
  frost: { name: 'Cold line', line: 'Whoever it touches stands stiff for a second and a half.', color: ICE, tune: { charm: 'frost', damage: 4, held: 2, push: 0, stiff: 1.5 } } };
const COOL = 1.4, COST = 12, MARKS = 14;
export function createLaser(X) {
  const { W, H, D, aim: A } = X, Q = D.Q, solid = W.city.solid, met = [], again = Array.from({ length: 12 }, () => ({ a: null, t: 0 })), hand = [0, 0, 0], tip = [0, 0, 0], d = [0, 0, 1], e = [0, 0, 0], u = [0, 0, 0], goal = [0, 0, 0], mark = new Float32Array(MARKS*4), nor = [0, 1, 0];
  let kind = null, mode = 0, t = 0, side = 1, yaw = 0, rise = 0, from = 0, slice = 0, lit = 0, k = 0, marks = 0, at = 0, hold = false, shot = false, queued = false, base = 0, burning = 0, told = 0;      // mode: 0 off, 1 sweep, 2 held
  const g = n => kind?.tune[n] ?? TUNE[n], color = () => kind?.color ?? EMBER, look = () => { kind = X.kind('laser'); };
  const stands = () => H.grounded && (H.state === 'ground' || H.state === 'perch') && Math.abs(H.v[0])+Math.abs(H.v[2]) < 1.2;
  const blow = { move: 'laser', by: 'beam', p: null, part: '', d: null, damage: 0, push: 0, lift: 0, stun: 0, kind: 'light', effect: 'stagger', place: 'high', charm: '', secs: 0, quiet: true };
  function strike(a, dir, p, part, damage, secs) {
    const l = Math.sqrt(dir[0]*dir[0]+dir[2]*dir[2]) || 1, dx = dir[0]/l, dz = dir[2]/l, b = blow, first = !met.includes(a), where = [p[0], p[1], p[2]]; b.p = where; b.d = [dir[0], dir[1], dir[2]]; b.part = part; b.damage = damage; b.push = g('push'); b.stun = g('stun'); b.charm = g('charm') ?? ''; b.secs = secs; const ok = W.combat.strike(H, a, b, dx, dz);
    X.tell('laser', ok ? 'hit' : 'stop', where, { actor: a, first }); if (first) met.push(a); if (!ok) return false; if (first && met.length === 1) W.combat.count?.(H); if (first && g('charm') === 'frost' && !a.dead) A.chill(a, g('stiff')); return true; }
  // the way of the line, at an angle to the side of where he aimed
  const turn = w => { const c = Math.cos(rise); d[0] = Math.sin(yaw+w)*c; d[1] = Math.sin(rise); d[2] = Math.cos(yaw+w)*c; };
  function start(chain) {
    look(); A.line(0); yaw = Math.atan2(A.d[0], A.d[2]); rise = clamp(Math.asin(clamp(A.d[1], -1, 1)), -.9, .9); side = -side; mode = 1; t = slice = lit = burning = 0; met.length = 0; for (const q of again) q.a = null; marks = 0; base = H.yaw; from = g('round') ? 0 : -side*g('half'); turn(from); api.on = true; api.wait = 1; H.seams = Math.max(H.seams ?? 0, 2);
    if (!chain) X.look(g('secs')+.5); X.tell('laser', 'on', H.p); told = 0; W.emit('noise', { p: H.p, loud: .4, kind: 'laser' }); X.shot('wave', { gain: .30, rate: 1.9, wet: .3 }); X.shot('ignite2', { gain: .34, rate: 1.3 }); X.hum(57, 62, g('secs')+.1, .08, { a: .02, up: .06, open: 7 }); }
  function off() { if (!mode) return; mode = 0; hold = false; api.on = false; X.tell('laser', 'off', H.p); X.shot('ignite1', { gain: .2, rate: 1.6 }); }
  // everybody the line went over since the last frame: between two angles, in reach, and with nothing in between
  function over(a0, a1) {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1), f = A.from, reach = g('range'), round = g('round');
    for (let n = W.actors.length-1; n >= 0; n--) {
      const a = W.actors[n]; if (!a || !A.foe(a) || met.includes(a)) continue; const x = a.p[0]-f[0], z = a.p[2]-f[2], l = Math.sqrt(x*x+z*z); if (l > reach+1) continue; let w = wrap(Math.atan2(x, z)-yaw); const m = Math.min(.5, .3/(l+.1)); if (round && w*side < -m) w += side*TAU; if (w < lo-m || w > hi+m) continue;
      A.good(a, e, f); const y = e[1]-f[1], s = Math.sqrt(l*l+y*y) || 1; if (Math.abs(Math.tan(rise)*l-y) > (a.h ?? 1.72)*.5+.9+l*.06 || !solid.clear(f, e, A.thin)) continue; u[0] = x/s; u[1] = y/s; u[2] = z/s; if (A.touch(a, f, u, reach+1, .15) < 0) continue;
      if (strike(a, u, A.spot, A.part, g('damage'), .15) && !g('charm')) for (const r of again) if (!r.a) { r.a = a; r.t = g('slice'); break; } } }
  const burn = (a, m, p, part) => { if (g('charm') === 'frost' && a.act?.posed) return;      // whoever is stiff stays so: the next blow would shake him out of it
    u[0] = d[0]; u[1] = d[1]; u[2] = d[2]; strike(a, u, p, part, g('held'), g('slice')); };
  function run(dt) {
    A.shoulder(); t += dt; const f = A.from, round = g('round');
    if (mode === 1) {
      const s = clamp(t/g('secs')), r = s*s*(3-2*s), w = round ? side*TAU*r : -side*g('half')*(1-2*r); turn(w); over(from, w); from = w; if (round && stands()) H.yaw = wrap(base+w);
      if (s >= 1) { if (!hold || round || X.E.aiming !== api) return off(); mode = 2; slice = 0; } }
    else {
      A.at(g('range'), .05); A.line(0); const s = Math.min(1, dt*13); for (let i = 0; i < 3; i++) d[i] += (A.d[i]-d[i])*s; const m = 1/(Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]) || 1); for (let i = 0; i < 3; i++) d[i] *= m; burning += dt; if (!hold || burning > g('most') || !H.spend(g('burn')*dt)) return off();
      if (!H.act && stands()) H.yaw = wrap(H.yaw+wrap(Math.atan2(d[0], d[2])-H.yaw)*Math.min(1, dt*9)); if ((slice += dt) >= g('slice')) { slice -= g('slice'); A.beam(f, d, g('range'), g('r'), burn); } if (X.once('laser hum', .3)) X.hum(62, 62, .36, .06, { a: .03, up: .06, open: 7 }); }
    if ((told -= dt) <= 0) { told = .1; A.fired('beam', g('range'), false, d); }
    // a second, weaker one a moment later for whoever it went over
    for (const q of again) if (q.a && (q.t -= dt) <= 0) { const a = q.a; q.a = null; if (!A.foe(a)) continue; A.good(a, e, f); const x = e[0]-f[0], y = e[1]-f[1], z = e[2]-f[2], l = Math.sqrt(x*x+y*y+z*z) || 1; u[0] = x/l; u[1] = y/l; u[2] = z/l; if (A.touch(a, f, u, g('range')+2, .15) >= 0) strike(a, u, A.spot, A.part, g('damage')*.5, .1); }
    // where it ends, and the glowing cut it leaves there
    const h = solid.ray(f, d, g('range'), A.thin), l = h ? h.t : g('range'), o = at*4; for (let i = 0; i < 3; i++) { tip[i] = f[i]+d[i]*l; if (h) nor[i] = h.n[i]; goal[i] = f[i]+d[i]*4; mark[o+i] = tip[i]+nor[i]*.02; } mark[o+3] = h ? 1 : 0;
    if ((lit -= dt) <= 0) { lit = .035; at = (at+1)%MARKS; mark[at*4+3] = 0; marks = Math.min(MARKS, marks+1); if (h && X.once('laser wall', .2)) X.tell('laser', 'wall', tip); if (h && X.once('laser spark', .07)) { if (!W.fx?.burn) W.fx?.spark?.('scrape', tip, nor); X.flash(tip, 5, 8, .12, color()); } }
    if (h) W.fx?.burn?.(tip, nor, k, color());      // the hot point, its sparks and the steam: src/fx
    const cuts = W.shards?.cuts; if (cuts && (mode === 1 || lit === .035)) for (const c of cuts) { let p = null; try { p = c(f, tip); } catch {} if (p) { W.fx?.spark?.('parry', p, d, 'hero'); X.tell('laser', 'cut', p); } }
    X.body.reach('R', goal, 1, OPT); }

  const api = { id: 'laser', name: 'LASER', line: 'A line of light, swept over all of them. Hold to keep it burning.', icon: '-.95 .22 -.50 .22 -.38 0 -.50 -.22 -.95 -.22|-.38 0 .95 .55|-.30 -.10 .95 -.05|-.38 -.18 .95 -.65|.95 .8 .95 -.9', cost: COST, cool: COOL, quick: true, on: false, earned: () => true, tune: TUNE, kinds: KINDS,
    up: { name: 'Long Lens', cost: 3, line: 'The laser reaches eighteen metres and burns for two seconds.', tune: { range: 18, most: 2 } }, get mode() { return mode; }, get dir() { return d; }, spot: tip, get heat() { return mode === 2 ? clamp(burning/g('most')) : 0; },
    ready() { shot = queued = false; hold = true; },
    hold(dt, secs, active) { if (!active) return; A.at(g('range'), .16); X.body.reach('R', A.p, .9, OPT); if (!shot && api.wait <= 0) { shot = true; if (X.pay(api)) start(); } },
    release() { hold = false; if (!shot) queued = true; }, away() { hold = shot = queued = false; },
    weave(h, who) { if (who) A.to(who); else A.at(g('range'), .16); hold = false; start(true); return true; },
    use(how = {}) { if (how.actor) A.to(how.actor); else A.at(g('range'), .16); hold = false; start(); },
    stop() { mode = k = marks = 0; hold = shot = queued = false; api.on = false; for (const q of again) q.a = null; },
    update(dt) { if (queued && api.wait <= 0) { queued = false; if (H.hp > 0 && X.pay(api)) { A.at(g('range'), .16); start(); } } if (mode) { if (H.hp <= 0) return off(); run(dt); k = damp(k, 1, 30, dt); } else if (k) { k = damp(k, 0, 9, dt); if (k < .015) k = marks = 0; } },
    glow() {
      if (!k) return; const c = color(); if (mode) { X.body.wrist('R', hand); A.ray(hand, tip, .022, c, k*(1+.12*Math.sin(W.time*70))); D.face(hand, .06, 0, TAU, 8, 2.4, c, 0, k); }
      D.ink(2.2, c); for (let i = 1; i < marks; i++) { const o = ((at-i+MARKS*2)%MARKS)*4, p = ((at-i+1+MARKS*2)%MARKS)*4; if (!mark[o+3] || !mark[p+3]) continue; const x = mark[p]-mark[o], y = mark[p+1]-mark[o+1], z = mark[p+2]-mark[o+2]; if (x*x+y*y+z*z > 6) continue; for (let j = 0; j < 3; j++) { Q[j] = mark[o+j]; Q[4+j] = mark[p+j]; } Q[12] = .9*k*(1-i/marks); Q[13] = .9*k*(1-(i-1)/marks); D.put(); } } };
  return api;
}
