// The Lark: Reid's old ambulance skiff, stripped down and dark. He lies on it, it goes where he looks.
//   tune.js numbers   flight.js the craft   pose.js the rider   view.js the camera   model.js what it looks like, lines.js its thin lines   canopy.js speed, height and the way to the goal   uses.js floodlight, scan, tow line, litter
// For others, on W.skiff (all safe to read every frame):
//   p v yaw pitch roll   the craft      on  he is riding      seen  it is in the world      boost brake scrape thrust 0..1      above  metres to the ground
//   ready  it may be called now      call()  brings it      lock = true  keeps it away (and sends it home)      guest load(actor) unload()  somebody on the litter
//   upgrades  [{ id, tool, name, cost, line, have }]      actor.rescue = true  offers him to be lifted onto the litter (E), then load/unload events come
// Event 'skiff' { kind, p }: call  catch (it has him, on the ground too)  leap (he jumps off)  step (he gets off)  boost  near (passed something close)  bump { speed }  home  load  unload  tow  light { on }  scan
// While he rides: H.act = { name: 'skiff', skiff: true }, H.state 'air', H.p a little under the craft, H.v its speed. Whoever replaces H.act throws him off.
import { clamp, damp, smooth, wrap } from '../engine/math.js';
import { T } from './tune.js';
import { createFlight } from './flight.js';
import { createRider } from './pose.js';
import { createView } from './view.js';
const { sin, cos, hypot, min, max, atan2, asin, abs } = Math;
export async function createSkiff(W, load) {
  const H = W.hero, solid = W.city.solid, F = createFlight(W), rider = createRider(W, H, F), view = createView(W, H, F), p = F.p, v = F.v, X = { W, H, F, T, view };
  const S = { p, v, F, on: false, seen: false, lock: false, mode: 'away', boost: 0, brake: 0, scrape: 0, thrust: 0, guest: null, tune: T, t: 0, X, get yaw() { return F.yaw; }, get pitch() { return F.pitch; }, get roll() { return F.roll; }, get above() { return F.above; }, get ready() { return may() && !S.on; } }; X.S = S;
  const parts = []; for (const f of ['model', 'uses', 'canopy']) { try { const m = await import(`./${f}.js`); const q = await m.default(X, load); if (q) { parts.push(q); X[f] = q; } } catch (e) { console.warn(`the Lark flies without ${f}: ${e.message}`); } }
  // three tools for his ring, made for src/gear (see W.gear.add there)
  for (const [f, n] of [['fade', 5], ['shards', 6], ['heel', 7]]) { try { const m = await import(`./${f}.js`); W.gear?.add?.(m.default, n); } catch (e) { console.warn(`no ${f}: ${e.message}`); } }
  // small improvements for cells, sold by the story: they count while W.story.upgrades has one with the same id and `have`
  const ups = S.upgrades = [{ id: 'skiff_cells', tool: 'skiff', name: 'Long Cells', cost: 4, line: 'Boost on the Lark costs half the light.', on: h => { T.boost.cost = h ? 5.5 : 11; } }, { id: 'skiff_lamp', tool: 'skiff', name: 'Wide Lamp', cost: 3, line: 'The floodlight is wider, and they squint for longer.', on: h => { T.flood.half = h ? .30 : .20; T.flood.secs = h ? 2.8 : 1.6; } }]; let upT = 0;
  const improve = dt => { if ((upT -= dt) > 0) return; upT = .5; const l = W.story?.upgrades; for (const u of ups) { const h = !!l?.find?.(q => q.id === u.id)?.have; if (h !== u.have) u.on(u.have = h); } };
  const tell = X.tell = (kind, more) => W.emit('skiff', { kind, p: [p[0], p[1], p[2]], ...more });
  let act = null, tau = 0, tau0 = 1, ground = false, cool = 0, age = 0, unused = 0, spot = [0, 0, 0], side = 1, offs = [0, 0, 0], offT = 9, hop = 9, late = 9, pull = 0, noise = 0, said = false, eaten = -1, veer = 0, asked = 0; const put = [0, 0, 0], lastV = [0, 0, 0], acc = [0, 0, 0], a = [0, 0, 0], o = [0, 0, 0], c = { x: 0, z: 0, boost: false, sink: false, look: 0, tip: 0 }, go = [0, 0, 0], hits = new Map();
  const may = () => !S.lock && (W.story?.has?.('skiff') ?? true) && W.state === 'play' && H.hp > 0 && !(H.move.lost > 0), dist = () => hypot(p[0]-H.p[0], p[1]-H.p[1], p[2]-H.p[2]);

  // ---------------------------------------------------------------- calling it
  // a place beside him where it can hover: ground under it and sky over it. On a ledge or a narrow roof, beside him in the air
  function berth() {
    const y0 = view.yawNow(), P = H.p; let best = null, bs = -1e9; for (const air of [false, true]) { for (const r of [2.1, 3.6, 5.6]) for (let i = 0; i < 8; i++) { const t = y0+(i%2 ? -1 : 1)*Math.ceil(i/2)*Math.PI/4+.9, x = P[0]+sin(t)*r, z = P[2]+cos(t)*r, g = air ? null : solid.ground(x, P[1]+1.6, z, 5); if (!g && !air) continue; const y = g ? g.p[1]+1.12 : P[1]+1.0;
        if (!solid.clear([P[0], P[1]+1.3, P[2]], [x, y+.3, z])) continue; o[0] = x; o[1] = y; o[2] = z; solid.push(o, .95, .5); if (abs(o[0]-x)+abs(o[2]-z) > .3) continue; const up = solid.ray([x, y+.1, z], [0, 1, 0], 24), sky = up ? up.t : 24; if (sky < 3.2) continue; const s = min(sky, 16)-r*2-abs(y-1.12-P[1])*3; if (s > bs) { bs = s; best = [x-P[0], y-P[1], z-P[2]]; } } if (best) break; } return best; }
  S.call = () => {
    if (!may() || S.on || S.mode === 'come' || cool > 0 || H.act && !H.act.free) return false; const C = T.call, falling = !H.grounded && H.state !== 'ledge' && H.state !== 'perch', time = H.v[1] < 2 ? H.above/max(4, -H.v[1]+7) : 9; ground = !falling || H.above < 4 || time < .5;
    if (S.mode === 'wait' && dist() < 5.5 && !falling) { board(); return true; }
    if (ground) { const b = berth(); if (!b) { tell('nospace'); return false; } spot[0] = b[0]; spot[1] = b[1]; spot[2] = b[2]; tau0 = C.ground; } else tau0 = clamp(min(C.air, time*.82), C.near, C.air);
    const y = view.yawNow(); if (S.mode === 'away') { // out of the haze: high, ahead and to one side, where he can see it come. Else from wherever it is
      let best = -1; for (let i = 0; i < 9; i++) { const b = [.62, -.62, .95, -.95, .3, -.3, 1.7, -1.7, 3][i], up = .52, x = sin(y+b)*cos(up), z = cos(y+b)*cos(up), h = solid.ray([H.p[0], H.p[1]+2.5, H.p[2]], [x, sin(up), z], C.far), d = (h ? h.t : C.far)-i*3; if (d > best) { best = d; o[0] = x; o[1] = sin(up); o[2] = z; } } const far = ground ? C.far : C.far*.8; F.set(H.p[0]+o[0]*far+H.v[0]*tau0*.6, H.p[1]+o[1]*far+H.v[1]*tau0*.4, H.p[2]+o[2]*far+H.v[2]*tau0*.6, 0);
      const back = [H.p[0]-sin(y)*16-p[0], H.p[1]+(ground ? 4 : -6)-p[1], H.p[2]-cos(y)*16-p[2]], l = hypot(...back) || 1, s = far/tau0*1.15; for (let i = 0; i < 3; i++) v[i] = back[i]/l*s+(ground ? 0 : H.v[i]*.5); F.yaw = atan2(v[0], v[2]); }
    else tau0 = clamp(dist()/55, .5, tau0); side = 1; S.mode = 'come'; S.seen = true; tau = tau0; said = false; age = unused = 0; for (let i = 0; i < 3; i++) { lastV[i] = H.v[i]; acc[i] = 0; } tell('call'); return true; };
  function come(dt) {
    const air = !H.grounded && H.state !== 'ledge' && H.state !== 'perch'; if (!ground && !air) { const b = berth(); ground = true; if (b) { spot[0] = b[0]; spot[1] = b[1]; spot[2] = b[2]; } else { spot[0] = spot[2] = 0; spot[1] = 3; } tau = max(tau, .7); } if (ground && air && H.above > 6) { ground = false; tau = max(tau, .45); }
    if (dt > 0) for (let i = 0; i < 3; i++) { acc[i] = damp(acc[i], clamp((H.v[i]-lastV[i])/dt, -30, 30), 10, dt); lastV[i] = H.v[i]; } tau -= dt; if (!ground && H.v[1] < -4) tau = min(tau, max(.12, (H.above-2.5)/-H.v[1]*.85)); const y = view.yawNow(), f = ground ? 0 : 7, k = max(tau, .02), k2 = k*k;
    if (!said && tau < .6) { said = true; const l = F.speed || 1; o[0] = v[0]/l; o[1] = v[1]/l; o[2] = v[2]/l; W.fx?.arrive?.([p[0], p[1], p[2]], [o[0], o[1], o[2]], 6); }
    if (tau <= .02) { if (ground) return land(); return board(); }
    if (ground) for (let i = 0; i < 3; i++) go[i] = H.p[i]+spot[i]; for (let i = 0; i < 3; i++) { const at = ground ? 0 : acc[i], vt = ground ? 0 : H.v[i]+(i === 0 ? sin(y) : i === 2 ? cos(y) : 0)*f, pt = ground ? go[i] : H.p[i]+(i === 1 ? T.seat.drop : 0), zem = pt+vt*tau+at*k2*.5-p[i]-v[i]*tau, zev = vt+at*tau-v[i]; a[i] = 6*zem/k2-2*zev/k; }
    { const l = hypot(a[0], a[1], a[2]), m = 900; if (l > m) for (let i = 0; i < 3; i++) a[i] *= m/l; } F.glideTo(dt, a[0], a[1], a[2]); if (tau < .4) F.yaw = wrap(F.yaw+wrap(y-F.yaw)*(1-Math.exp(-9*dt))); F.thrust = damp(F.thrust, clamp(tau*2), 9, dt); }
  function land() { S.mode = 'wait'; unused = 0; for (let i = 0; i < 3; i++) { v[i] *= .2; go[i] = H.p[i]+spot[i]; } if (dist() < 6.5 && !H.act && !(H.stun > 0)) board(); }

  // ---------------------------------------------------------------- on and off
  // caught in front of a wall: the nearest heading with room ahead, as an angle to turn by
  function way(s) { const need = clamp(s*.9, 14, 30), y = view.yawNow(); o[0] = p[0]; o[1] = p[1]+.3; o[2] = p[2]; let best = 0, bs = -1; for (let i = 0; i < 13; i++) { const b = (i%2 ? 1 : -1)*Math.ceil(i/2)*.36, h = solid.ray(o, [sin(y+b), 0, cos(y+b)], need), d = h ? h.t : need, k = d-abs(b)*3.2; if (k > bs) { bs = k; best = b; } if (d >= need) return b; } return best; }
  function board() {
    if (H.act && !H.act.free || H.hp <= 0) { S.mode = 'home'; age = 0; return; } const air = !H.grounded; S.on = S.seen = true; S.mode = 'ride'; S.t = 0; late = 9; if (H.gliding) { H.gliding = false; W.emit('glide', { on: false, p: H.p }); } H.tether = null; if (air) for (let i = 0; i < 3; i++) { const q = H.p[i]+(i === 1 ? T.seat.drop : 0); F.slip[i] += p[i]-q; p[i] = q; } F.fit();
    act = H.act = { name: 'skiff', skiff: true, still: true, posed: true, free: false, gravity: 0, recover: 0, left: 0 }; for (let i = 0; i < 3; i++) offs[i] = H.p[i]-p[i]+(i === 1 ? T.seat.drop : 0); for (let i = 0; i < 3; i++) put[i] = H.p[i]; rider.take(); view.begin();
    if (air) { offT = 0; hop = 9; pull = 1.4; const s = clamp(hypot(H.v[0], H.v[1], H.v[2]), 15, T.speed.top); F.speed = s; for (let i = 0; i < 3; i++) v[i] = H.v[i]; F.pitch = asin(clamp(H.v[1]/s, -1, 1)); veer = way(s); H.shake?.(clamp(.2+s*.006), [0, -1, 0]); H.flare = 1; } else { hop = 0; offT = 9; pull = 0; v[0] = v[1] = v[2] = 0; F.speed = 0; } F.stuck = 0; tell('catch', { air }); }
  function off(kind, moved) { S.on = false; act = null; if (H.act?.skiff) H.act = null; hits.clear(); S.boost = S.brake = S.scrape = 0; F.boosting = false; if (!moved) view.end(); cool = T.call.cool; const slow = F.speed < 16 && F.above < 5 || !!S.guest; S.mode = slow && !S.lock ? 'wait' : 'home'; if (slow) { go[0] = p[0]; go[1] = p[1]; go[2] = p[2]; } age = unused = 0; side = F.roll > 0 ? 1 : -1; for (const q of parts) q.off?.(kind); tell(kind); if (S.mode === 'home') tell('home'); }
  const release = () => { const s = H.move.S; H.act = null; H.state = 'air'; H.grounded = false; s.t = 0; s.jumpT = 0; s.dashT = 0; s.coyote = 0; s.up = true; s.cut = false; s.held = false; s.air = 0; s.heavy = 0; if (s.drift) s.drift[0] = s.drift[1] = 0; };
  function leap() { const s = F.speed, k = T.leap, sy = sin(F.yaw), cy = cos(F.yaw); for (let i = 0; i < 3; i++) H.v[i] = v[i]; H.v[0] += sy*k.on; H.v[2] += cy*k.on; H.v[1] = max(H.v[1]*.6, 0)+k.up; off('leap'); release(); H.move.S.held = false; late = s > k.from ? 0 : 9; H.flare = 1; H.shake?.(.18, [0, 1, 0]); }
  function step() { const r = F.room[1] >= F.room[0] ? -1 : 1, lx = cos(F.yaw)*r, lz = -sin(F.yaw)*r; H.v[0] = v[0]*.7+lx*3.2; H.v[2] = v[2]*.7+lz*3.2; H.v[1] = max(v[1]*.5, 0)+4.2; off('step'); release(); }
  const thrown = () => { for (let i = 0; i < 3; i++) H.v[i] = v[i]*.55; H.v[1] += 3; off('step'); S.mode = 'home'; };
  // the wings open a beat after the leap, so the leap is seen first
  function wings(dt) { if (late > 1) return; late += dt; if (H.act || H.grounded || H.state !== 'air' || W.input.down('crouch')) { late = 9; return; } if (late < T.leap.open || H.above < 2.4) return; if (H.move.wing()) late = 9; }

  // ---------------------------------------------------------------- riding
  function before(dt) {
    // a mission or a test has put him somewhere else: he keeps that place and its picture, the craft goes home
    if (hypot(H.p[0]-put[0], H.p[1]-put[1], H.p[2]-put[2]) > 2) { if (H.act === act) release(); off('step', true); S.mode = 'home'; age = 0; return; }
    if (H.act !== act || H.hp <= 0 || H.stun > 0 || H.move.lost > 0) return thrown(); if (S.lock && S.t > .5) return void step(); const I = W.input, play = W.state === 'play'; S.t += dt; c.x = play ? I.move[0] : 0; c.z = play ? I.move[1] : 0; c.sink = play && I.down('crouch'); const was = F.boosting; c.boost = play && I.down('dash') && H.lumen > (was ? .5 : T.boost.least) && H.spend(T.boost.cost*dt); if (c.boost && !was) { tell('boost'); H.shake?.(.22, [0, 0, 0]); H.flare = max(H.flare, .7); }
    if (hop < .34) c.x = c.z = 0;
    // he fell onto it: the fall is bent into speed before the ground comes
    if (pull > 0) { pull -= dt; if (v[1] < -3) { const s = max(14, hypot(v[0], v[1], v[2])), need = v[1]*v[1]/(2*max(.4, F.above-1.5)), y = v[1]+clamp(need*1.2, 30, 190)*dt; F.speed = s; F.pitch = asin(clamp(min(-1, y)/s, -1, 1)); const f = cos(F.pitch)*s; v[0] = sin(F.yaw)*f; v[1] = sin(F.pitch)*s; v[2] = cos(F.yaw)*f; } else pull = min(pull, .2); }
    if (veer) { const q = clamp(veer, -4.5*dt, 4.5*dt); veer = abs(veer) < .02 ? 0 : veer-q; view.yaw = wrap(view.yaw+q); F.yaw = wrap(F.yaw+q); }
    c.look = wrap(view.yaw-F.yaw); c.tip = view.tip; const y0 = F.yaw; F.fly(dt, c); const all = wrap(F.yaw-y0), own = F.turn*dt, whip = X.uses?.rope(dt) ?? 0; view.carry(whip+own*clamp(abs(c.x)*1.6+F.help*1.4)+clamp(all-own, -.2, .2)*.85);
    if (F.near) { H.gain(T.near.lumen*F.near.k); tell('near', { side: F.near.side }); wind(F.near); } if (F.bump > 7) { H.shake?.(clamp(F.bump*.022, 0, .6), [F.hit(0).n[0], 0, F.hit(0).n[2]]); tell('bump', { speed: F.bump }); }
    if (F.scrape > .05) for (let i = 0; i < min(2, F.n); i++) { const h = F.hit(i); W.fx?.scrape?.(h.p, h.n, v, F.scrape, 'lark'+i); }
    ram(); if ((noise -= dt) < 0) { noise = .45; W.emit('noise', { p: [p[0], p[1], p[2]], loud: .16+.34*F.boost+.3*F.scrape, kind: 'skiff' }); }
    // the hero's own step runs next with the same speed: put him where that step brings him to the seat
    for (let i = 0; i < 3; i++) { H.v[i] = v[i]; H.p[i] = p[i]-v[i]*dt-(i === 1 ? T.seat.drop : 0); } H.grounded = false; }
  function after(dt) {
    if (H.act !== act) return thrown(); for (let i = 0; i < 3; i++) { H.v[i] = v[i]; H.p[i] = p[i]-(i === 1 ? T.seat.drop : 0); }
    if (offT < T.seat.blend) { offT += dt; const k = 1-smooth(0, T.seat.blend, offT); for (let i = 0; i < 3; i++) H.p[i] += offs[i]*k; } if (hop < .34) { hop += dt; const k = clamp(hop/.34), e = 1-k*k*(3-2*k); for (let i = 0; i < 3; i++) H.p[i] += offs[i]*e; H.p[1] += .75*sin(k*Math.PI); }
    for (let i = 0; i < 3; i++) put[i] = H.p[i];
    H.yaw = F.yaw; H.speed = hypot(v[0], v[1], v[2]); H.bank = F.roll; H.pitch = F.pitch; H.grounded = false; H.state = 'air'; H.above = max(0, F.above-T.seat.drop); H.wing = 0; const s = H.move.S; s.was[0] = H.p[0]; s.was[2] = H.p[2]; rider.update(dt, wrap(view.yaw-F.yaw), view.tip); S.boost = F.boost; S.brake = F.brake; S.scrape = F.scrape; S.thrust = F.thrust;
    if (W.state === 'play' && S.t > .22) { if (W.input.hit('jump')) return leap(); if (W.input.hit('skiff')) { eaten = W.frame; return step(); } } }
  // whoever stands in the way is thrown aside, not run down
  function ram() { const s = F.speed; if (s < 13 || !W.combat?.hit) return; for (const q of W.actors) { if (q.team !== 'choir' || q.dead || q.hidden) continue; const x = q.p[0]-p[0], y = q.p[1]+.9-p[1], z = q.p[2]-p[2]; if (x*x+z*z > 5 || abs(y) > 1.5) continue; if ((hits.get(q) ?? 0) > W.time) continue; hits.set(q, W.time+1.2); const sd = Math.sign(x*cos(F.yaw)-z*sin(F.yaw)) || 1, dx = v[0]/s*.7+cos(F.yaw)*sd*.6, dz = v[2]/s*.7-sin(F.yaw)*sd*.6; W.combat.hit(H, q, { move: 'skiff', damage: 10+s*.25, push: 5+s*.12, lift: 3, stun: 1.4, kind: 'heavy', effect: 'launch', quiet: true, dir: [dx, 0, dz] }); H.shake?.(.25, [dx, 0, dz]); } }
  // air torn off a wall he only just missed
  const wind = n => { const f = W.fx?.S; if (!f?.style) return; const lx = cos(F.yaw)*n.side, lz = -sin(F.yaw)*n.side; f.style(f.STREAK, .8, .95, 1.05, .006, .6, 0, .05); for (let i = 0; i < 12; i++) { const d = .7+Math.random()*n.d*.7, k = Math.random()*2.2; f.emit(p[0]+lx*d+v[0]*.03*k, p[1]-.6+Math.random()*1.8, p[2]+lz*d+v[2]*.03*k, v[0]*.35, (Math.random()-.5)*3, v[2]*.35, .16+Math.random()*.16); } };

  // ---------------------------------------------------------------- by itself
  function wait(dt) { const d = dist(), face = atan2(H.p[0]-p[0], H.p[2]-p[2])+Math.PI/2; F.rest(dt, go[0], go[1]+sin(W.time*1.6)*.05, go[2], d < 14 ? face : F.yaw); unused += dt; if (!S.guest && (d > T.call.leave || unused > T.call.keep) || S.lock) { S.mode = 'home'; age = 0; tell('home'); } else if (d < 5.5 && !H.act && H.grounded) { unused = 0; W.ui?.prompt?.('skiff', 'Ride the Lark', p); } }
  function home(dt) { age += dt; if (age-dt <= 0) { // up and away over the side it has more room on
      let best = -1; for (let i = 0; i < 7; i++) { const b = [.5*side, -.5*side, 1.1*side, -1.1*side, 0, 2*side, 9][i], up = i === 6 ? 1.4 : .5, x = sin(F.yaw-b)*cos(up), z = cos(F.yaw-b)*cos(up), h = solid.ray([p[0], p[1]+.4, p[2]], [x, sin(up), z], 70), d = (h ? h.t : 70)-i*4; if (d > best) { best = d; go[0] = x; go[1] = sin(up); go[2] = z; } } }
    const s = 34+age*16, k = 3.2; F.glideTo(dt, (go[0]*s-v[0])*k, (go[1]*s-v[1])*k, (go[2]*s-v[2])*k); F.thrust = damp(F.thrust, 1, 6, dt); if (age > 2.6) { S.mode = 'away'; S.seen = false; } }

  // ---------------------------------------------------------------- into the hero's step and camera
  view.yawNow = () => H.cam.yaw; const step0 = H.update, cam0 = H.camera;
  H.update = dt => { if (S.on) before(dt); step0(dt); if (S.on) after(dt); else wings(dt); };
  H.camera = real => { film(real); for (let i = 0; i < 3; i++) view.seen[i] = H.p[i]; }; const film = real => { const pic = S.on && !H.cam.shot && (W.state === 'play' || W.state === 'pause') && !W.ui?.camera?.(0); if (pic) return view.update(real); cam0(real); if (!S.on) view.after(real); };
  W.on('respawn', () => { if (S.on) off('step'); S.mode = 'away'; S.seen = false; }); W.on('died', () => { if (S.on) thrown(); });
  S.stop = () => { if (S.on) { off('step'); release(); } cool = asked = 0; S.guest = null; S.mode = 'away'; S.seen = false; };
  // for tests: he has been moved together with the craft
  S.at = (x, y, z) => { put[0] = H.p[0] = x; put[1] = H.p[1] = y; put[2] = H.p[2] = z; };
  // hold: where it is, for tests and missions that want it standing somewhere
  S.park = (x, y, z, yaw = 0) => { if (S.on) return false; F.set(x, y, z, yaw); go[0] = x; go[1] = y; go[2] = z; S.mode = 'wait'; S.seen = true; unused = 0; F.look(0); return true; };
  S.update = dt => { if (!dt) return; improve(dt); { const k = Math.exp(-11*dt); for (let i = 0; i < 3; i++) F.slip[i] *= k; } if (cool > 0) cool -= dt; if (!S.on && W.state === 'play' && W.input.hit('skiff') && eaten !== W.frame && !H.act?.gear) asked = .45; if (asked > 0) { asked -= dt; if (S.on || S.mode === 'come' || S.call()) asked = 0; } if (S.mode === 'come') come(dt); else if (S.mode === 'wait') wait(dt); else if (S.mode === 'home') home(dt); if (!S.on) { S.thrust = F.thrust; S.boost = S.brake = S.scrape = 0; } for (const q of parts) q.update?.(dt); };
  S.draw = (vp, r, u) => { for (const q of parts) q.draw?.(vp, r, u); }; S.glow = (vp, r, u) => { for (const q of parts) q.glow?.(vp, r, u); };
  return S;
}
