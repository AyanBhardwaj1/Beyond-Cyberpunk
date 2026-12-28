// Getting up: somebody who has nothing to do fetches a coffee, looks out of the window, looks along the books or walks over to a colleague, and comes back.
// A trip goes through these stages: cup (take it along), turn (the chair), rise, go, stand, back, dock (backwards to the chair), sit.
// The feet are planted: one that is on the floor does not move until it is lifted again. The way they do it follows youbody.js, the founder's own body.
import { clamp, lerp, damp, smooth, wrap } from '../engine/math.js';
import { follow, standAt } from './walk.js';

const { sin, cos, abs, min, max, PI, sqrt, atan2, exp } = Math, TAU = PI*2, frac = x => x-Math.floor(x), ease = x => x*x*x*(x*(6*x-15)+10);
const hypot = (x, y, z = 0) => sqrt(x*x+y*y+z*z);
const SPEED = [0, .6, 1.3, 2.1], CADENCE = [1.45, 1.72, 2.08, 2.4], DUTY = [.70, .67, .62, .55], table = (v, T) => { let i = 0; while (i < 2 && v > SPEED[i+1]) i++; return lerp(T[i], T[i+1], clamp((v-SPEED[i])/(SPEED[i+1]-SPEED[i]))); };
const AHEAD = .36, EXIT = .80, BALL = [-.070, .130];          // how far in front of the seat somebody stands after getting up; where the way begins; the ball of the foot from the ankle, up and forward
// Places worth a walk on each kind of floor: x, z, which way to look, and what for. A room can also name its own in office.json: spots: [{ kind, x, z, yaw, at: [x, y, z] }]
const coffee = x => ({ kind: 'coffee', x, z: -.97, yaw: 0, at: [x-.02, 1.12, -.45] }), read = (kind, x) => ({ kind, x, z: -.90, yaw: 0, at: [x, 1.45, -.2] }), south = (x, at) => ({ kind: 'window', x, z: -14.3, yaw: PI, at: [at, 1.1, -40] }), east = (z, at) => ({ kind: 'window', x: 23.3, z, yaw: PI/2, at: [50, 1.1, at] });
const ROOMS = { studio: [coffee(8.62), read('books', 14.3), read('books', 15.8), south(11.6, 10.6), south(16.4, 18), east(-7.2, -9)],
  lab: [coffee(15.02), read('board', 9.6), read('board', 12.1), south(3.6, 5), south(13, 11.5), east(-5.6, -7)], forum: [read('board', 10.4), read('board', 12.6), south(9.8, 8.5), south(17.2, 19), east(-9.8, -8), east(-3.5, -5)] };
let room = null;
export function setRoom(floor, meta, name) { room = { floor, spots: meta?.spots ?? ROOMS[name] ?? [] }; }
export const outside = team => team.filter(p => p.trip).length;

// ---------------- choosing where to go. team: the others in the room
// A way there and back always has all of its fields, for the same reason as a person does (motion.js)
const trip = o => Object.assign({ goal: null, stage: '', t: 0, s: 0, v: 0, dir: 0, out: 0, side: 0, stand: null, exit: null, turn: null, ph: 0, gone: 0, drop: 0, sway: 0, way: null, feet: null, was: null, vx: 0, vz: 0, stay: 0, open: false, pace: 1.3, line: null, loop: false, seg: 0, u: 0, rest: 0, amp: 0, held: 0, steps: 0, say: 0, mine: false, hush: false, said: 0, twist: 0, still: 0, going: false, hurry: false }, o);
export function maybe(p, team, player, only) {
  if (!room || p.trip || p.bench || p.cup.on || (!only && outside(team) >= 2)) return false; const s = p.c.desk.seat, r = p.r; if (player && hypot(player[0]-s[0], player[2]-s[2]) < 2.4) return false;
  const taken = team.filter(o => o.trip).map(o => o.trip.goal), goals = room.spots.filter(g => !taken.some(o => hypot(o.x-g.x, o.z-g.z) < 1.2)).map(g => ({ ...g, w: { coffee: 4, window: 1.4, books: .8, board: .9 }[g.kind] ?? 1 }));
  for (const o of team) if (o !== p && !o.trip && !o.focus && /free|done|waiting/.test(o.status) && !taken.some(g => g.who === o)) { const at = standAt(o.c.desk, room.floor); if (at) goals.push({ kind: 'mate', x: at.x, z: at.z, yaw: at.yaw, who: o, w: 1.1 }); }
  if (only) for (let i = goals.length-1; i >= 0; i--) if (goals[i].kind !== only) goals.splice(i, 1); let n = goals.reduce((a, g) => a+g.w, 0)*r(); const goal = goals.find(g => (n -= g.w) <= 0); return !!goal && start(p, goal);
}
export function start(p, goal) {
  const s = p.c.desk.seat, F = room.floor, to = atan2(goal.x-s[0], goal.z-s[2]), dear = a => abs(a)*.3+abs(wrap(to-p.home-a))*.4; let best = null;                    // the side of the chair that lies toward the goal; looking for a way takes a few milliseconds, so the first one that works is taken
  for (const a of [1.35, -1.35, 1.8, -1.8, 2.3, -2.3].sort((a, b) => dear(a)-dear(b))) { const y = p.home+a, ex = s[0]+sin(y)*EXIT, ez = s[2]+cos(y)*EXIT; if (F.space(ex, ez) < 0) continue; const way = F.route([ex, ez], [goal.x, goal.z]); if (way) { best = { a, way, ex, ez }; break; } }
  if (!best) return false; const y = p.home+best.a;
  p.trip = trip({ goal, stage: goal.kind === 'coffee' || (goal.kind === 'window' && p.r() < .5) ? 'cup' : 'turn', t: 0, s: 0, v: 0, dir: y, out: y, side: best.a, stand: [s[0]+sin(y)*AHEAD, s[2]+cos(y)*AHEAD], exit: [best.ex, best.ez], turn: null, ph: 0, gone: 0, drop: 0, sway: 0, way: best.way, feet: null, was: [s[0], s[2]], vx: 0, vz: 0,
    stay: { coffee: 10.5, window: 14+p.r()*16, books: 9+p.r()*9, board: 10+p.r()*10, mate: 13+p.r()*12 }[goal.kind] ?? 10 });
  return true;
}
// Comes back at once, or stays seated if they have not got up yet
export function recall(p) { const T = p.trip; if (!T || T.open) return; T.hurry = true; if (T.stage === 'cup' || T.stage === 'turn') finish(p); else if (T.stage === 'go' || T.stage === 'stand') { T.stage = 'back'; T.t = 0; T.f = T.way = null; if (T.goal.who) T.goal.who.chat = 0; p.chat = 0; } }
function finish(p) { const s = p.c.desk.seat; p.trip = null; p.rise = 0; p.org[0] = s[0]; p.org[2] = s[2]; p.chat = 0; p.legs = 45+p.r()*80; if (p.cup.on) p.keep = true; p.begin('read'); }

// ---------------- one step of time: where the body is, which way it faces, and where the feet are
export function step(p, dt, team, meet, player, busy) {
  const T = p.trip, o = p.org, s = p.c.desk.seat; T.t += dt; if (T.open) { open(p, T, dt, team, meet, player); return; } if (busy && !T.hurry) { recall(p); if (!p.trip) return; } if (meet && (T.stage === 'cup' || T.stage === 'turn')) { finish(p); return; } T.turn = null; const next = stage => { T.stage = stage; T.t = 0; T.f = null; };
  switch (T.stage) {
    case 'cup': if (p.hand.L.far < .02 && T.t > .5) { p.cup.on = true; next('turn'); } else if (T.t > 5) next('turn'); T.turn = p.home; break;
    case 'turn': T.turn = T.out; for (const f of p.foot) f.set = 'up'; if (T.t > .7 && abs(wrap(p.yaw-T.out)) < .05 && abs(p.chair.v) < .12 && p.foot.every(f => f.k >= 1 && f.now === 'up')) next('rise'); break;
    case 'rise': case 'sit': { const up = T.stage === 'rise'; T.turn = T.out; T.s = clamp(T.s+(up ? 1 : -1)*dt/(up ? 1.25 : 1.45)*(T.hurry ? 1.15 : 1)); const f = smooth(0, .88, T.s)*AHEAD; o[0] = s[0]+sin(T.out)*f; o[2] = s[2]+cos(T.out)*f; p.rise = stature(p)*smooth(.22, 1, T.s);
      if (up && T.s >= 1) { plant(p, T); next('go'); } else if (!up && T.s <= 0) { finish(p); return; } break; }
    case 'go': case 'back': if (meet) { halt(p, T, dt); T.f = null; break; } if (walk(p, T, dt, team, player, T.stage === 'go' ? [T.goal.x, T.goal.z] : T.exit)) next(T.stage === 'go' ? 'stand' : 'dock'); break;
    case 'stand': halt(p, T, dt); if (meet) { T.t -= dt; break; } T.turn = T.goal.yaw; if (T.goal.who) chat(p, T, dt, team); if (T.t > T.stay) { if (T.goal.who) T.goal.who.chat = 0; p.chat = 0; next('back'); T.way = null; } break;
    case 'dock': { if (meet) { halt(p, T, dt); break; } T.turn = T.out; const dx = T.stand[0]-o[0], dz = T.stand[1]-o[2], d = hypot(dx, dz), ok = abs(wrap(p.yaw-T.out)) < .5, v = ok ? min(.34, sqrt(2*.4*d)) : 0; T.v = damp(T.v, v, 6, dt); const m = min(1, T.v*dt/max(d, 1e-5)); o[0] += dx*m; o[2] += dz*m;
      if (d < .012 && abs(wrap(p.yaw-T.out)) < .05 && T.feet.every(f => f.on) && T.still > .15) { p.foot.forEach((f, i) => { const g = T.feet[i]; f.at = [g.f[0], 0, g.f[1]]; f.head = g.yaw; f.k = 1; f.heel = 0; f.set = f.now = 'up'; }); T.feet = null; next('sit'); } break; }
  }
  if (T.feet) feet(p, T, dt);
}
const stature = p => p.tall ??= (() => { const J = p.rest, B = p.B, d = (a, b) => hypot(J[a][0]-J[b][0], J[a][1]-J[b][1], J[a][2]-J[b][2]); return J[B.footL][1]+d(B.thighL, B.shinL)+d(B.shinL, B.footL)-J[B.thighL][1]-.012; })();
const halt = (p, T, dt) => { T.v = max(0, T.v-2.2*dt); if (T.v > .02) { const x = p.org[0]+sin(T.dir)*T.v*dt, z = p.org[2]+cos(T.dir)*T.v*dt; if (T.open || room.floor.space(x, z) > -.02) { p.org[0] = x; p.org[2] = z; } } };
function walk(p, T, dt, team, player, to) {
  const o = p.org; if (!T.f) { const way = T.way ?? room.floor.route([o[0], o[2]], to); T.way = null; if (!way) { o[0] = to[0]; o[2] = to[1]; return true; } if (T.stage === 'go' && T.gone === 0) way.unshift([...T.stand]); T.f = follow(way); T.gone = 1; if (T.v < .15) T.dir = p.yaw; }
  const S = T.f.step(o[0], o[2], dt); if (S.done) return true; if (S.stuck) { T.f = null; return false; } steer(p, T, dt, team, player, atan2(S.vx, S.vz), S.left, (T.hurry ? 1.45 : 1.10)*(.93+.14*((p.i*37%10)/10)), room.floor); return S.left < .06;
}
// One step in the direction `want`. left: metres still to go
function steer(p, T, dt, team, player, want, left, quick, F) {
  const o = p.org; let slow = 1;
  // somebody in the way: go round them on the right. When two walk toward each other, one of them lets the other pass; if that takes too long, both just go on
  T.held = max(0, (T.held ?? 0)-dt*.5); if (T.held < 3.5) for (let i = team.length; i >= 0; i--) { const q = team[i], at = i === team.length ? player : q !== p && q.trip?.feet ? q.org : null; if (!at) continue; const dx = at[0]-o[0], dz = at[2]-o[2], d = hypot(dx, dz), a = wrap(atan2(dx, dz)-want); if (d > 1.9 || abs(a) > 1.45) continue;
    const walks = q?.trip.v > .15, wait = walks && String(p.c.id) > String(q.c.id); slow = min(slow, wait ? smooth(.75, 1.35, d) : .45+.55*smooth(.5, 1.2, d)); if (slow < .5) T.held += dt*1.5; const by = clamp((1.9-d)/1.1)*(1.25-abs(a)*.6); for (let k = 1, done = false; k > .2 && !done; k -= .3) for (let n = 0; n < 2 && !done; n++) { const w = (n ? by : -by)*k; if (n ? a > .35 : a < -.35) continue; if (F.space(o[0]+sin(want+w)*.35, o[2]+cos(want+w)*.35) > .01) { want += w; done = true; } } }          // as far as there is room for it
  T.dir += wrap(want-T.dir)*(1-exp(-6*dt)); const off = max(abs(wrap(want-T.dir)), abs(wrap(T.dir-p.yaw))), v = min(quick, sqrt(2*.75*left)+.05)*smooth(1.15, .35, off)*slow; T.v += clamp(v-T.v, -1.8*dt, 1.0*dt);          // turn first, then walk
  o[0] += sin(T.dir)*T.v*dt; o[2] += cos(T.dir)*T.v*dt; T.turn = T.dir;
}
// Two people talk: one speaks, the other listens and nods, then the other way round
function chat(p, T, dt, team) { const q = T.goal.who; if (!team.includes(q) || q.focus || q.trip) { T.t = max(T.t, T.stay); return; } if (T.t < 1) { if (!T.said) { T.said = 1; q.asked = { by: p, in: .15 }; } return; } if (q.act.name !== 'mate' || q.act.who !== p) { q.begin('mate', T.stay); q.act.asked = true; q.act.who = p; } q.act.d = q.act.t+1.2;
  T.say = (T.say ?? 0)-dt; if (T.say < 0) { T.say = 1.4+p.r()*2.8; T.mine = !T.mine; if (p.r() < .5) (T.mine ? q : p).listen = 0; } const end = T.stay-T.t < 1; p.chat = T.mine && !end ? T.say : 0; q.chat = !T.mine && !end ? T.say : 0; }

// ---------------- out of doors, on the square in front of the tower: no desk, no chair, and nobody looks for a way round things
const FREE = { space: () => 1 };
// o: { walk: [[x, z], ...], pace, loop } | { stand: [x, z], yaw, with: another person } | { sit: [x, z], yaw } and with each: cup, shade: false for no shadow at the feet
export function outdoors(p, o) {
  const path = o.walk, at = path?.[0] ?? o.stand ?? o.sit, yaw = path ? atan2(path[1][0]-at[0], path[1][1]-at[1]) : o.yaw ?? 0; p.place({ seat: [at[0], 0, at[1]], yaw: yaw-PI }); p.state = 'free'; p.bare = o.cup ? 1 : 2; p.plain = o.shade === false; p.cup.on = !!o.cup; p.cup.held = o.cup ? 1 : 0; for (const s of 'LR') { const h = p.hand[s]; h.via = 0; h.under = 1; }
  if (o.sit) { p.bench = true; p.begin('room'); return p; }
  p.trip = trip({ open: true, goal: { kind: path ? 'line' : 'post', who: o.with ?? null }, stage: path ? 'go' : 'stand', t: p.r()*9, s: 1, v: path ? .5 : 0, dir: yaw, out: yaw, turn: yaw, ph: p.r(), drop: 0, sway: 0, vx: 0, vz: 0, stay: 1e9, pace: o.pace ?? 1.3, line: path, loop: !!o.loop, seg: 0, u: 0, way: 1, rest: 0, was: [at[0], at[1]], say: .5 });
  const T = p.trip; if (path) { T.vx = sin(yaw)*T.v; T.vz = cos(yaw)*T.v; } T.going = false; T.still = 0; p.rise = stature(p); T.feet = p.foot.map(f => { const h = home(p, f, yaw); return { sg: f.sg, on: true, f: h, yaw: yaw+f.sg*.10, from: [-0, -0], y0: 0, u: 1, th: 0, th0: 0, lift: 0, size: 0, a: [-0, -0, -0] }; }); const q = o.with?.trip; if (q?.open) q.goal.who ??= p; p.begin('out', 1e9); if (path) for (let i = 0; i < 45; i++) open(p, T, 1/30, [], false, null); return p;       // the first steps happen before anybody looks
}
function open(p, T, dt, team, meet, player) {
  T.turn = null; const o = p.org; if (meet || !T.line || T.rest > 0) { halt(p, T, dt); T.rest -= dt; if (!meet && !T.line) { T.turn = T.out; if (T.goal.who) pair(p, T, dt); } if (T.feet) feet(p, T, dt); return; }
  // a point a little ahead on the line, and the person goes after it; that rounds the corners off
  const L = T.line, n = L.length; let x, z, left = 9; for (let k = 0; k < 60; k++) { const a = L[T.seg], b = L[(T.seg+T.way+n)%n], l = hypot(b[0]-a[0], b[1]-a[1]) || 1e-3; x = a[0]+(b[0]-a[0])*T.u; z = a[1]+(b[1]-a[1])*T.u; const last = !T.loop && (T.seg+2*T.way < 0 || T.seg+2*T.way >= n); if (last) left = hypot(b[0]-o[0], b[1]-o[2]); if (hypot(x-o[0], z-o[2]) >= .7) break; if (T.u >= 1) { if (last) break; T.seg = (T.seg+T.way+n)%n; T.u = 0; } else T.u = min(1, T.u+.03/l); }
  steer(p, T, dt, team, player, atan2(x-o[0], z-o[2]), left, T.pace, FREE); if (left < .08) { T.seg = T.way > 0 ? n-1 : 0; T.way = -T.way; T.u = 0; T.rest = 1.2+p.r()*2.5; }
  feet(p, T, dt);
}
// Two who stand together speak by turns. One of the two keeps the time for both
function pair(p, T, dt) {
  const q = T.goal.who, Q = q.trip; if (!Q?.open || Q.goal.who !== p) { p.chat = 0; return; } if (String(p.c.id) > String(q.c.id)) return;
  T.say = (T.say ?? .5)-dt; if (T.say < 0) { const quiet = !T.hush && p.r() < .25; T.hush = quiet; T.say = quiet ? 1+p.r()*2 : 1.6+p.r()*3.4; if (!quiet) { T.mine = !T.mine; if (p.r() < .6) (T.mine ? q : p).listen = 0; } } Q.mine = !T.mine; Q.say = T.say; Q.hush = T.hush; p.chat = T.mine && !T.hush ? T.say : 0; q.chat = !T.mine && !T.hush ? T.say : 0;
}
// On a bench: hands in the lap, now and then forearms on the thighs, a sip if there is a cup
const LAP = { keys: 'lap', rest: 'lap', mouse: 'lap', foldA: 'claspA', foldB: 'claspB', arm: 'lap' };
export function benched(p, D, busy) {
  if (busy) { D.L = LAP[D.L] ?? D.L; D.R = LAP[D.R] ?? D.R; D.swivel = D.tilt = 0; D.lean *= .5; if (p.cup.on && !/^cup/.test(D.L)) D.L = 'cupChest'; return; }
  const A = p.act, k = A.t, left = A.d-k, sip = p.cup.on && A.r < .55 && k > 2 && k < 4.4, bend = A.name === 'bend'; D.swivel = D.twist = 0; D.tilt = bend ? 0 : .045; D.lean = bend ? .40 : .03; D.L = 'claspA'; D.R = 'claspB'; D.eyes = 'room'; if (bend) { D.chin = -.10; if (k%8 < 3) D.eyes = 'low'; } else if (A.name === 'sky') { D.eyes = 'up'; D.deep = 1.5; D.smile = .10; }
  if (p.cup.on) { D.L = sip ? 'cupMouth' : bend ? 'cupKnee' : 'cupChest'; D.R = 'lap'; if (sip) { D.eyes = 'low'; D.tip = smooth(2.5, 2.9, k)*smooth(4.3, 4, k); D.chin = .14*D.tip; D.lean = .03; } }
}

// ---------------- feet
function plant(p, T) { T.feet = p.foot.map(f => ({ sg: f.sg, on: true, f: [f.at[0], f.at[2]], yaw: f.head, from: [-0, -0], y0: 0, u: 1, th: 0, th0: 0, lift: 0, size: 0, a: [-0, -0, -0] })); T.was = [p.org[0], p.org[2]]; T.still = 0; T.going = false; T.ph = 0; }
const home = (p, f, y) => { const c = cos(y), s = sin(y), x = f.sg*.108, z = -.030+f.sg*.012; return [p.org[0]+x*c+z*s, p.org[2]-x*s+z*c]; };
function feet(p, T, dt) {
  const o = p.org, yaw = p.yaw, k = 1-exp(-15*dt); T.vx += ((o[0]-T.was[0])/dt-T.vx)*k; T.vz += ((o[2]-T.was[1])/dt-T.vz)*k; T.was[0] = o[0]; T.was[1] = o[2]; const v = hypot(T.vx, T.vz), go = T.stage !== 'dock' && (T.going ? v > .16 : v > .28), dir = v > .05 ? atan2(T.vx, T.vz) : T.dir, sx = sin(dir), sz = cos(dir), cy = cos(yaw), sy = sin(yaw); T.still = v < .12 ? T.still+dt : 0;
  const duty = table(v, DUTY), freq = table(v, CADENCE)/2; if (go && !T.going) { const a = T.feet.map(f => (f.f[0]-o[0])*sx+(f.f[1]-o[2])*sz), i = a[0] < a[1] ? 0 : 1; T.ph = frac(duty-i*.5+1); } T.going = go; const dp = go ? freq*dt : 0; T.ph = frac(T.ph+dp); T.amp = damp(T.amp ?? 0, go ? clamp(v/1.1) : 0, 7, dt); const wide = lerp(.108, .080, clamp(v/.8));
  for (const [i, f] of T.feet.entries()) {
    const g = T.feet[1-i], ph = frac(T.ph+i*.5), hx = o[0]+f.sg*wide*cy-.030*sy, hz = o[2]-f.sg*wide*sy-.030*cy;
    if (f.on) { const h = home(p, f, yaw), err = hypot(f.f[0]-h[0], f.f[1]-h[1])+abs(wrap(f.yaw-f.sg*.10-yaw))*.20, far = hypot(f.f[0]-hx, f.f[1]-hz); if (go ? (ph >= duty && ph < .90) || (far > lerp(.46, .70, clamp(v/1.2)) && g.on) : g.on && err > (T.still > .12 ? .045 : .12)) { f.on = false; f.u = 0; f.from[0] = f.f[0]; f.from[1] = f.f[1]; f.y0 = f.yaw; f.th0 = f.th; f.size = err; } }
    if (!f.on) {
      const near = 1-f.u, rem = go ? (ph >= duty*.8 ? 1-ph : .3) : 0; f.u = go ? min(1, f.u+min(dt/.20, rem <= dp || (ph < duty*.5 && f.u > .5) ? 1 : near*dp/max(rem+dp, 1e-3))) : min(1, f.u+dt/(.30+.12*clamp(f.size/.3)));
      const tau = go ? (ph >= duty*.8 ? max(1-ph, 0)/freq : 0) : (1-f.u)*.3, ahead = go ? min(v*duty/freq*.40, .30) : 0, h = go ? null : home(p, f, yaw+clamp(p.chair.v*.12, -.3, .3)), gx = go ? hx+T.vx*tau+sx*ahead : h[0]+T.vx*tau, gz = go ? hz+T.vz*tau+sz*ahead : h[1]+T.vz*tau, m = go ? (ease(f.u)+smooth(0, 1, f.u))*.5 : ease(f.u), fw = T.vx*sy+T.vz*cy >= 0;
      let mx = lerp(f.from[0], gx, m)-f.f[0], mz = lerp(f.from[1], gz, m)-f.f[1]; const far = hypot(f.f[0]+mx-hx, f.f[1]+mz-hz); if (far > .44) { const n = .44/far; mx = hx+(f.f[0]+mx-hx)*n-f.f[0]; mz = hz+(f.f[1]+mz-hz)*n-f.f[1]; } const l = hypot(mx, mz), most = 4.2*dt; if (l > most) { mx *= most/l; mz *= most/l; } f.f[0] += mx; f.f[1] += mz; f.yaw = f.y0+wrap(yaw+p.chair.v*tau*.5+f.sg*(go ? .06 : .10)-f.y0)*m; const high = go ? .032 : .028+.04*clamp(f.size/.4), u = f.u; f.lift = high*sin(PI*u**.9)**1.15;
      const land = go && fw ? -.26*clamp(v/1.2) : 0, peak = go && fw ? .95*clamp(v/1.6, .3, 1) : .15; f.th = u < .22 ? lerp(f.th0, peak, smooth(0, .22, u)) : u < .80 ? lerp(peak, land-.04, smooth(.22, .80, u)) : lerp(land-.04, land, smooth(.8, 1, u));
      if (f.u >= 1) { f.on = true; f.lift = 0; T.steps = (T.steps ?? 0)+1; } }
    else { const q = ph/duty, fw = T.vx*sy+T.vz*cy >= 0, land = fw ? -.26*clamp(v/1.2) : 0, push = fw ? .92*clamp(v/1.5, .25, 1) : .15, th = go && ph < duty+.02 ? (q < .20 ? land*(1-smooth(0, .20, q)) : q > .44 ? push*clamp((q-.44)/.56)**1.35 : 0) : go ? f.th : 0; f.th = damp(f.th, th, go ? 45 : 12, dt); }
    // where the ankle is: heel up over the ball of the foot, or toes up over the heel
    const H = p.rest[p.B.footL][1], [by, bz] = BALL, ct = cos(f.th), st = sin(f.th); let up, fw; if (f.th >= 0) { up = H+by-by*ct+bz*st; fw = bz-by*st-bz*ct; } else { up = H*ct-.045*st; fw = -.045+H*st+.045*ct; } f.a[0] = f.f[0]+fw*sin(f.yaw); f.a[1] = up+f.lift; f.a[2] = f.f[1]+fw*cos(f.yaw);
  }
  // the hips: a little lower when walking, up and down twice a round, and never higher than the legs reach
  const A = 2*TAU*(T.ph-duty/2), J = p.rest, B = p.B; let top = 9; const high = stature(p)-.014*T.amp+T.amp*.012*cos(A); for (const [i, f] of T.feet.entries()) { if (!f.on && f.u < .6) continue; const t = B[i ? 'thighR' : 'thighL'], q = J[t], hx = o[0]+q[0]*cy+q[2]*sy, hz = o[2]-q[0]*sy+q[2]*cy, R = stature(p)+q[1]-J[B.footL][1], h = min(hypot(hx-f.a[0], hz-f.a[2]), R*.99); top = min(top, f.a[1]+sqrt(R*R-h*h)-q[1]+(f.on ? 0 : .10*(1-smooth(.6, .95, f.u)))); }
  const lack = clamp(top-high, -.12, 0); T.drop = damp(T.drop, lack, lack < T.drop ? 16 : 9, dt); p.rise = high+T.drop; T.sway = T.amp*.020*cos(TAU*(T.ph-duty/2)); T.twist = T.amp*.11*cos(TAU*T.ph);
}
// How far a hand swings, forward and up. sg 1: left
export const swing = (T, sg, o) => { const c = -sg*cos(TAU*(T.ph+.03)), a = T.amp ?? 0; o[0] = 0; o[1] = .030*a*max(c, 0)+.012*a; o[2] = .165*a*c+.03*a; };

// ---------------- what the rest of the body does on the way. D: the plan of motion.js for this moment
export function manner(p, D, meet) {
  const T = p.trip, g = T.goal, t = T.t, cup = p.cup.on, left = T.stay-t; if (T.stage === 'cup') { D.L = 'cupDesk'; D.R = 'lap'; D.eyes = 'cup'; return; } const seated = T.stage === 'turn', rest = seated || T.s < .35 ? 'lap' : 'side';
  if (!meet) { D.L = D.R = rest; D.eyes = 'way'; if (T.stage === 'stand') { D.eyes = 'goal'; D.lean = .02;
    if (g.kind === 'coffee') { D.L = !cup ? 'side' : t > 1.0 && t < 6.6 ? 'cupFill' : t < 8.4 && t > 7.4 ? 'cupMouth' : 'cupChest'; if ((t > 1.5 && t < 2.7) || (t > 5.8 && t < 6.5)) D.R = 'press'; D.tip = .55*smooth(7.9, 8.2, t)*smooth(8.6, 8.3, t); if (t > 7.4) D.eyes = t < 8.8 ? 'low' : 'room'; if (t > 3 && t < 5.6) D.eyes = t%2.6 < 1.7 ? 'goal' : 'room'; D.smile = .16*smooth(8.6, 9.2, t); }
    else if (g.kind === 'window') { const sip = cup && t%9 > 5 && t%9 < 7.2; if (cup) { D.L = sip ? 'cupMouth' : 'cupChest'; D.tip = smooth(5.7, 6.1, t%9)*smooth(7, 6.7, t%9); } else if (g.x*7%2 < 1) { D.L = 'frontA'; D.R = 'frontB'; } D.lean = -.02; D.deep = 1.3; D.smile = .10; D.hroll = .05*sin(p.clock*.3); if (t%9 < 1.2 && t > 9) D.eyes = 'room'; }
    else if (g.kind === 'books' || g.kind === 'board') { if (t > 2 && t%(g.kind === 'board' ? 9 : 5) < 2.2 && left > 1) D.R = 'press'; D.hroll = .16*sin(p.clock*.7); D.chin = .04; }
    else if (g.kind === 'post' && !g.who) { const u = t%17; D.eyes = 'room'; if (u > 9) { D.L = 'frontA'; D.R = 'frontB'; } }
    else if (g.who) { const k = t%13, sip = cup && T.open && !T.mine && k > 5 && k < 7.4; D.eyes = 'mate'; D.smile = .20+.10*sin(p.clock*.9); D.L = sip ? 'cupMouth' : cup ? 'cupChest' : T.mine ? 'side' : 'frontA'; if (sip) { D.tip = smooth(5.6, 6, k)*smooth(7.3, 7, k); D.eyes = 'low'; } else if (T.open && T.hush) D.eyes = 'room'; D.R = p.chat > .4 && (T.say*1.7+p.seed)%2 < 1.2 ? 'offer' : T.mine || cup ? 'side' : 'frontB'; if (T.mine) D.up += .10; } } }
  else { const M = { lap: rest, claspA: 'frontA', claspB: 'frontB', foldA: 'frontA', foldB: 'frontB', keys: rest, rest, mouse: rest, arm: rest }; D.L = M[D.L] ?? D.L; D.R = M[D.R] ?? D.R; D.lean *= .4; }
  if (cup && !/^cup/.test(D.L)) D.L = 'cupChest'; D.tilt = 0; D.swivel = 0; D.twist = T.twist ?? 0; if (T.stage === 'rise' || T.stage === 'sit') { const b = sin(PI*clamp(T.s*1.05))**1.3; D.lean = .06+.52*b; D.chin = -.10*b; } else if (T.stage !== 'stand' && !meet && !seated) { D.lean = .035+.02*(T.amp ?? 0); }
}
