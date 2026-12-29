// The wrist launcher: three darts that leave in a fan, to his right and upwards, and find their own way to whoever he looks at.
//   tap       all three at once. Hold the key and look at somebody else while they fly: they change their minds with him
//   in a string   the key between two blows sends them to whoever he is fighting, and the string goes on
//   beaten by walls, and by whoever is gone before they arrive
// A suit may load it with something else: H.suit.gear = { launcher: 'net' | 'flash' | 'frost' }, see KINDS.
// A blow of his carries by: 'dart', p, d, part, charm.
// Events: gear { id: 'launcher', kind: 'shot' { n, load: 'dart' | 'net' | 'flash' | 'frost' } | 'hit' | 'stop' | 'wall' | 'burst', p, actor }
import { clamp, damp } from '../engine/math.js';
const TUNE = { many: 3, range: 34, cone: .2, speed: 13, top: 36, r: .16, damage: 8, push: 2.4, stun: .8, life: 2.2 }, ICE = [.42, .95, 1.6], IVORY = [2.0, 1.75, 1.35], AMBER = [1.9, .95, .30], WHITE = [1.7, 1.6, 1.4], OPT = { turn: .5, len: 1 };
const KINDS = {
  net: { name: 'Threads', line: 'The darts pull threads behind them and tie people up for two and a half seconds.', tune: { charm: 'net', damage: 4, push: 0, tie: 2.5 } },
  flash: { name: 'Bright heads', line: 'They burst into light. Whoever stands close by sees nothing for two seconds.', color: WHITE, tune: { charm: 'flash', damage: 4, blind: 2, round: 3.2 } },
  frost: { name: 'Cold heads', line: 'Whoever is hit stands stiff for a second and a half.', color: ICE, tune: { charm: 'frost', damage: 5, push: 0, stiff: 1.5 } } };
const COOL = 2.4, COST = 14, TAIL = 8;
export function createLauncher(X) {
  const { W, H, D, aim: A } = X, Q = D.Q, solid = W.city.solid, darts = Array.from({ length: 6 }, () => ({ on: false, wait: 0, p: [0, 0, 0], d: [0, 0, 1], t: 0, who: null, to: [0, 0, 0], chain: false, tail: new Float32Array(TAIL*3), i: 0, s: 0 })), hand = [0, 0, 0], goal = [0, 0, 0], back = [0, 0, 0];
  let kind = null, flying = 0, shot = false, queued = false, out = 9, bright = 0, seen = 0, met = null;
  const g = n => kind?.tune[n] ?? TUNE[n], color = () => kind?.color ?? AMBER, look = () => { kind = X.kind('launcher'); };
  const blow = { move: 'launcher', by: 'dart', p: null, part: '', d: null, damage: 0, push: 0, lift: 0, stun: 0, kind: 'light', effect: 'stagger', place: 'high', charm: '', secs: 0, quiet: true };
  const end = q => { if (q.on) { q.on = false; q.who = null; flying--; } };
  function start(chain) {
    look(); A.line(0); const f = A.from, d = A.d, n = Math.min(darts.length, g('many')); X.body.wrist('R', hand); if (Math.abs(H.p[0]-hand[0])+Math.abs(H.p[2]-hand[2]) > 3) for (let i = 0; i < 3; i++) hand[i] = f[i]; const l = Math.sqrt(d[0]*d[0]+d[2]*d[2]) || 1, rx = d[2]/l, rz = -d[0]/l; for (let i = 0; i < 3; i++) goal[i] = A.p[i]; met = null;
    for (let m = 0; m < n; m++) {
      const q = darts[m], s = n > 1 ? m/(n-1) : .3, side = .08-.80*s, x = d[0]+rx*side, y = d[1]+.56-.42*s, z = d[2]+rz*side, k = 1/Math.sqrt(x*x+y*y+z*z); if (!q.on) flying++; q.on = true; q.wait = m*.055; q.t = 0; q.i = 0; q.s = 0; q.chain = chain; q.who = A.who; for (let i = 0; i < 3; i++) { q.p[i] = f[i]; q.to[i] = A.p[i]; } q.d[0] = x*k; q.d[1] = y*k; q.d[2] = z*k; for (let i = 0; i < TAIL*3; i++) q.tail[i] = hand[i%3]; }
    out = 0; api.wait = 1; api.on = true; H.seams = Math.max(H.seams ?? 0, 2); if (!chain) X.look(1.1); X.tell('launcher', 'shot', H.p, { n, load: g('charm') ?? 'dart' }); A.fired('dart', g('range')); X.flash(hand, 5, 9, .12, color()); W.emit('noise', { p: H.p, loud: .3, kind: 'launcher' }); for (let i = 0; i < 3; i++) X.shot('swing1', { gain: .26, rate: 1.7+i*.12, at: i*.055, wet: .15 }); X.hum(69, 76, .16, .05, { up: .04, open: 5 }); }
  // light in their faces, once for all three
  function flash(p) {
    if (bright > 0) return; bright = .3; X.flash(p, 11, 48, .35, [1, .92, .76]); W.emit('burst', { p: [p[0], p[1], p[2]], r: g('round'), kind: 'launcher' });
    for (let n = W.actors.length-1; n >= 0; n--) { const a = W.actors[n]; if (!a || !A.foe(a) || a.act?.name === 'lying') continue; const x = a.p[0]-p[0], z = a.p[2]-p[2], l = Math.sqrt(x*x+z*z) || 1; if (l > g('round') || Math.abs(a.p[1]+1-p[1]) > 2.5) continue; const s = g('blind')*(a.figure === 'choir_brute' ? .6 : 1); a.blind = Math.max(a.blind ?? 0, s); if (!a.foe) a.stun = Math.max(a.stun ?? 0, s); W.combat.react(a, 'dazzled', s, x/l, z/l); } X.tell('launcher', 'burst', p); }
  function hit(q, a) {
    const p = [A.spot[0], A.spot[1], A.spot[2]], b = blow, l = Math.sqrt(q.d[0]*q.d[0]+q.d[2]*q.d[2]), dx = l > .05 ? q.d[0]/l : Math.sin(H.yaw), dz = l > .05 ? q.d[2]/l : Math.cos(H.yaw), charm = g('charm') ?? ''; b.p = p; b.d = [q.d[0], q.d[1], q.d[2]]; b.part = A.part; b.damage = g('damage'); b.push = g('push'); b.stun = g('stun'); b.charm = charm; end(q);
    const ok = W.combat.strike(H, a, b, dx, dz); X.tell('launcher', ok ? 'hit' : 'stop', p, { actor: a }); if (!ok) return; if (W.fx?.burn) { for (let i = 0; i < 3; i++) back[i] = -q.d[i]; W.fx.spark?.('dart', p, back); } if (met !== a) { met = a; W.combat.count?.(H); } if (charm === 'flash') flash(p); if (a.dead) return; if (charm === 'frost') A.chill(a, g('stiff')); else if (charm === 'net') A.chill(a, g('tie'), true); else X.shot('ignite2', { p, gain: .34, rate: 1.7 }); }
  function step(q, dt) {
    if (q.wait > 0) { q.wait -= dt; return; } q.t += dt; if (q.t > g('life')) return end(q); if (q.who) { if (q.who.dead || q.who.hidden) q.who = null; else A.good(q.who, q.to, q.p); }
    const d = q.d, p = q.p, x = q.to[0]-p[0], y = q.to[1]-p[1], z = q.to[2]-p[2], l = Math.sqrt(x*x+y*y+z*z) || 1, v = Math.min(g('top'), g('speed')+q.t*62), turn = clamp(dt*(2.5+q.t*26+6/Math.max(.6, l))); if (!q.who && l < .5) return end(q);      // gently at first, then without mercy
    d[0] += (x/l-d[0])*turn; d[1] += (y/l-d[1])*turn; d[2] += (z/l-d[2])*turn; const m = 1/(Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]) || 1); d[0] *= m; d[1] *= m; d[2] *= m; const go = v*dt, wall = solid.ray(p, d, go+.02, A.thin), most = wall ? wall.t : go, a = A.meet(p, d, most, g('r')); if (a) return hit(q, a);
    if ((q.s -= dt) <= 0) { q.s = .022; q.i = (q.i+1)%TAIL; } for (let i = 0; i < 3; i++) { p[i] += d[i]*most; q.tail[q.i*3+i] = p[i]; } if (wall) { W.fx?.spark?.(W.fx.burn ? 'dart' : 'light', wall.p, wall.n); X.tell('launcher', 'wall', wall.p); X.flash(wall.p, 3, 5, .12, color()); if (g('charm') === 'flash') flash(p); end(q); } }

  const api = { id: 'launcher', name: 'LAUNCHER', line: 'Three darts from the wrist. They find whoever you look at.', icon: '-.95 0 -.45 0|-.45 0 .10 .62 .72 .62|-.45 0 .80 0|-.45 0 .10 -.62 .72 -.62|.52 .80 .78 .62 .52 .44|.62 .18 .90 0 .62 -.18|.52 -.44 .78 -.62 .52 -.80', cost: COST, cool: COOL, quick: true, on: false, earned: () => true, tune: TUNE, kinds: KINDS,
    up: { name: 'Second Rack', cost: 3, line: 'Five darts instead of three.', tune: { many: 5 } }, get flying() { return flying; },
    ready() { shot = queued = false; look(); }, hold(dt, secs, active) { if (!active) return; A.at(g('range'), g('cone')); X.body.reach('R', A.p, .95, OPT); if (!shot && api.wait <= 0) { shot = true; if (X.pay(api)) start(false); } else if (shot && A.who) for (const q of darts) if (q.on) q.who = A.who; },
    release() { if (!shot) queued = true; }, away() { shot = queued = false; },
    weave(h, who) { if (who) A.to(who); else A.at(g('range'), g('cone')); start(true); return true; },
    use(how = {}) { if (how.actor) A.to(how.actor); else A.at(g('range'), g('cone')); start(false); },
    stop() { for (const q of darts) end(q); shot = queued = false; out = 9; bright = seen = 0; api.on = false; },
    update(dt) { if (queued && api.wait <= 0) { queued = false; if (H.hp > 0 && X.pay(api)) { A.at(g('range'), g('cone')); start(false); } } if (bright > 0) bright -= dt; if (out < .42) { out += dt; X.body.reach('R', goal, out < .26 ? 1 : (.42-out)/.16, OPT); } if (X.E.aiming === api) seen = damp(seen, 1, 16, dt); else if (seen) { seen = damp(seen, 0, 16, dt); if (seen < .02) seen = 0; } if (!flying) { api.on = false; return; } for (const q of darts) if (q.on) step(q, dt); },
    glow() {
      if (!flying && !seen) return; const c = color();
      if (flying) for (const q of darts) { if (!q.on || q.wait > 0) continue; D.ink(-.040, c); let j = q.i; for (let i = 0; i < TAIL-1; i++) { const n = (j+TAIL-1)%TAIL; for (let o = 0; o < 3; o++) { Q[o] = q.tail[n*3+o]; Q[4+o] = q.tail[j*3+o]; } Q[12] = 1.1*(1-(i+1)/(TAIL-1)); Q[13] = 1.1*(1-i/(TAIL-1)); D.put(); j = n; } D.ink(-.030, IVORY); for (let o = 0; o < 3; o++) { Q[o] = q.p[o]-q.d[o]*.30; Q[4+o] = q.p[o]; } Q[12] = .5; Q[13] = 1.6; D.put(); }
      if (seen && A.who && X.E.aiming === api) { const p = A.p, r = Math.max(.42, 15*D.scale(p)), w = W.time*2; for (let i = 0; i < 3; i++) D.face(p, r, w+i*2.0944, w+i*2.0944+1.1, 6, 2, c, 0, seen); } } };
  return api;
}
