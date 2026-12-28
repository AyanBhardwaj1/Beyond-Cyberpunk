// The people themselves: who is here, what they do next, how they get there, and what they make of the hero.
// Residents belong to a place and are the same person every time. Walkers go from spot to spot and off again. Only people within LIVE metres of the hero exist.
import { clamp, wrap, rng } from '../engine/math.js';
import { ACTS } from './places.js';
import { TICK, O } from './figure.js';      // TICK[0] is the length of this frame, TICK[1] the time since somebody last thought. Why not arguments: see figure.js
const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot is many times slower
const { sin, cos, atan2, abs, max, min, floor, round, exp, PI } = Math, TAU = PI*2, LIVE = 90, GONE = 97, flat = (a, b) => hypot(a[0]-b[0], a[2]-b[2]);
export const WALKERS = 76; const FULL = 152;      // passers-by that are wanted, and the most people at once when a street starts out full
export function createLives(W, X) {      // X: { stage, looks, streets, active, near(p, r, open, close), crowd(kind, p), hidden(p), fighters(), say? }
  const { stage, looks, streets } = X, H = W.hero, list = [], rand = rng(20411), pick = l => l[floor(rand()*l.length)], between = ([a, b]) => a+rand()*(b-a), V = { list, fear: O, around: 0, helped: 0, calls: [], stats: { made: 0, routes: 0, lost: 0 } };
  const eye = [.1, .1, .1]; let serial = 0, fresh = 2; const last = [1e9+.5, .1, .1];

  // ---- making and losing people
  const NOTHING = () => ({ umbrella: false, cane: false, bag: false, parcel: false, tray: false, broom: false });
  const make = (d, seed) => {
    const L = looks.make(d.role ?? 'any', seed, d.look ?? X.look?.(d.name) ?? {}), f = stage.make(L); f.hands = L.hands; f.seed = sin(seed*91.7)*.4999+.5; f.p[0] = d.p[0]; f.p[1] = d.p[1]; f.p[2] = d.p[2]; f.yaw = d.yaw ?? 0; f.fade = fresh ? 1 : 0; if (d.seat) f.play('sit');
    // every field a person will ever have, in one place and with its final kind (O: a decimal). V8 then needs only one shape for all of them
    const r = { id: ++serial, seed, name: d.name ?? null, role: d.role ?? 'any', wears: L.id, age: L.age, kid: null, parent: null, f, p: f.p, d, kind: d.kind ?? 'stay', place: d.place ?? null, home: d.p, face: f.yaw+O, acts: d.acts ?? null, act: null, actT: O, k: floor(rand()*7), group: d.group ?? null, seat: !!d.seat, still: !!(d.still || d.seat), spot: null, queue: null, path: null, pi: 0, v: O, gone: O, gait: 'walk', arrive: null, end: NaN, lane: (rand()-.5)*.7, off: [.1, .1], push: [.1, .1], slow: 1+O, roof: !!d.roof, carry: NOTHING(), body: null, tick: fresh ? O : rand()*.17, light: rand()*.6, re: null, scare: O, cool: rand()*6, lookAt: null, dead: false, bold: rand(), film: rand(), dread: rand(), seenHero: O, stay: O, thanks: O, bowT: O, back: O, pause: O, torch: false, torchIn: O, torchOff: O, talking: false, far: O, cam: O,
      met: false, eager: O, leaveT: O, out: false, standT: 2+rand()*9, keeps: null, lastSpot: null, floor: d.p[1]+O, floorT: 0, cx: floor(d.p[0]*.4)|0, cz: floor(d.p[2]*.4)|0, best: -1e9+O, track: null, stuck: 0, leg: -1, wallX: O, wallZ: O, wallT: O, flinch: O, creep: O, stop: false, ang: (d.lead ?? 0)+O, mate: null, going: false, held: false, moving: false, toldAt: -999+O, saved: null, known: null };
    r.off[0] = r.off[1] = r.push[0] = r.push[1] = 0;
    r.seat = !!d.seat; f.low = r.seat; if (r.group) r.group.members.push(r); list.push(r); V.stats.made++; return r;
  };
  const cut = (l, r) => { const i = l.indexOf(r); if (i >= 0) l.splice(i, 1); };
  const release = r => { if (r.spot) { r.spot.user = null; if (r.spot.group) cut(r.spot.group.members, r); r.spot = null; r.group = r.d.group ?? null; } if (r.queue) { cut(r.queue.users, r); r.queue = null; r.moving = false; } };
  const drop = r => { giveUp(r); release(r); if (r.group) cut(r.group.members, r); if (r.kid) r.kid.parent = null; if (r.parent) r.parent.kid = null; r.dead = true; };
  const stranger = (p, yaw, plain) => { const r = make({ p, yaw, kind: 'walker', role: rand() < .16 ? 'old' : rand() < .1 ? 'courier' : 'any' }, 9000+floor(rand()*9e5)); outfit(r, plain); return r; };
  const open = P => {
    P.on = true; P.seed ||= floor(abs(P.p[0]*73.1+P.p[2]*179.3))+7; for (const g of P.groups) g.members.length = 0; if (!P.known) { P.known = true; for (const g of P.groups) streets.occupy(g.p, 1.6); for (const t of P.things) streets.occupy(t.p, 1.1, 1); for (const q of P.queues) for (const p of q.line) streets.occupy(p, .7, 1); }
    if (P.arrive && !fresh) { P.arrive = false; P.late = P.folk.map((d, i) => ({ d, i, t: .6+i*.55+rand()*1.5 })); return; }
    const own = P.folk.map((d, i) => { d.place = P; return d.is = make(d, P.seed+i*17); }); for (const r of own) if (r.kind === 'pair' || r.kind === 'kids') r.mate = own.find(o => o !== r && o.kind === r.kind);
    for (const q of P.queues) { q.users.length = 0; if (fresh) for (let i = 0; i < q.start; i++) { const r = stranger(q.line[i], q.yaw, true); join(r, q); } } if (fresh) for (const s of P.spots) if (!s.user && !s.kept && rand() < .72 && list.length < FULL) settle(stranger(s.p, s.yaw, true), s);
  };
  // neighbours who come out one after the other: from somewhere out of sight nearby, on foot to where they are going to stand
  const walkOf = (a, b) => { const w = streets.route(streets.near(a), streets.near(b)); if (!w) return 1e9; let l = 0, p = a; for (const q of w) { l += hypot(q[0]-p[0], q[1]-p[1], q[2]-p[2]); p = q; } return l+hypot(b[0]-p[0], b[1]-p[1], b[2]-p[2]); };
  const come = P => { for (const l of P.late) { if (l.t > 0) continue; const home = l.d.p, out = j => { eye[0] = streets.X[j]; eye[1] = streets.Y[j]; eye[2] = streets.Z[j]; return X.hidden(eye); }; let i = streets.random(home, 6, 15, rand, 24, out); if (i < 0) i = streets.random(home, 12, 30, rand, 24, out); l.tries = (l.tries ?? 0)+1; const far = i >= 0 ? walkOf(streets.pos(i), home) : 0; if (far > 1e8) l.tries += 4; if (far > (l.tries < 8 ? 26 : 45)) { if (l.tries < 14) { l.t = .12; continue; } i = -1; } if (i < 0 && !X.hidden(home) && l.tries < (flat(home, H.p) < 25 ? 90 : 22)) { l.t = .5+rand()*.5; continue; } l.d.place = P; const r = l.d.is = make(l.d, P.seed+l.i*17); l.done = true; if (r.kind === 'pair' || r.kind === 'kids') { r.mate = list.find(o => o !== r && !o.dead && o.place === P && o.kind === r.kind); if (r.mate) r.mate.mate = r; } if (i >= 0) { const q = streets.pos(i); r.p[0] = q[0]; r.p[1] = q[1]; r.p[2] = q[2]; r.seat = r.still = r.f.low = false; V.stats.came = (V.stats.came ?? 0)+1; calm(r); r.eager = W.time+25; if (rand() < .4) react(r, 'cheer', 2+rand()*2, .5+rand()*2); } } P.late = P.late.filter(l => !l.done); if (!P.late.length) P.late = null; };
  const close = P => { P.on = false; P.late = null; for (const r of list) if (r.place === P && !r.dead) drop(r); for (const s of P.spots) if (s.user) { const u = s.user; release(u); onward(u); } for (const q of P.queues) while (q.users.length) { const u = q.users[0]; release(u); onward(u); } };

  // ---- what the story does to the streets. '' an ordinary night, 'empty' everybody goes in, 'lamps' they come out again with a lamp and stand
  V.mood = ''; V.setMood = m => {
    if (m === V.mood) return; const was = V.mood; V.mood = X.mood = m; for (const r of list) r.leaveT = m === 'empty' && !r.parent ? .5+rand()*9 : 0;
    if (was === 'empty') { for (const P of [...X.active]) { close(P); P.arrive = true; } X.active.length = 0; }
  };
  const leave = r => {
    if (r.parent) return; if (r.far > 55 || X.hidden(r.p)) { drop(r); return; } if (r.d.high || r.kind === 'child') { r.out = true; return; }
    giveUp(r); release(r); if (r.group) { cut(r.group.members, r); r.group = null; } r.kind = 'leave'; r.seat = false; r.re = null; r.thanks = r.bowT = 0; if (!r.body) r.still = r.f.low = false; r.gait = r.f.build === 'elder' ? 'shuffle' : 'hurry';
    const i = streets.random(r.p, 8, 40, rand, 16, j => { eye[0] = streets.X[j]; eye[1] = streets.Y[j]; eye[2] = streets.Z[j]; return X.hidden(eye); }); if (i < 0 || !go(r, streets.pos(i), null, () => drop(r))) r.out = true;
  };

  // ---- what they carry and how they walk
  function outfit(r, plain) {
    const u = rand(), k = rand(), c = r.carry, old = r.f.build === 'elder'; r.gait = u < .30 ? 'amble' : u < .86 ? 'walk' : 'hurry'; if (old) { r.gait = 'shuffle'; c.cane = rand() < .55; } if (!c.cane && rand() < .55) c.umbrella = true; if (rand() < .26) c.bag = true; else if (rand() < .12 && !c.umbrella && !c.cane) c.parcel = true; if (plain) { c.parcel = false; return; }
    if (!old && k < .10) { c.umbrella = c.parcel = false; const s = make({ p: [r.p[0]-.45, r.p[1], r.p[2]], yaw: r.f.yaw, kind: 'child', role: rand() < .5 ? 'small' : 'child' }, 5000+floor(rand()*9e5)); s.parent = r; r.kid = s; r.gait = 'amble'; } else if (!old && k > .955) { r.body = r.f.hold.B = 'cart'; r.carry = NOTHING(); } else if (k > .92) { r.body = r.f.hold.B = 'wheelchair'; r.carry = NOTHING(); r.f.low = r.still = true; }
  }
  // arms and hands, from the least to the most urgent
  const dress = r => {
    const f = r.f, a = r.path || r.scare > 0 ? null : r.act, c = r.carry, re = r.re, run = r.scare > 0; let L = null, R = null, hl = null, hr = null, hm = null;
    if (!run) {
      if (c.umbrella && !r.roof && !r.seat) R = hr = 'umbrella'; if (c.cane && !r.seat) R = hr = 'cane'; if (c.bag && !r.seat) { L = 'bag'; hl = 'sack'; } if (c.parcel) { L = R = 'carry'; hm = 'parcel'; } if (c.tray) { L = R = 'tray'; hm = 'tray'; } if (r.kid && (r.path || !r.act)) { R = 'hold'; hr = null; } if (r.parent && r.path !== undefined && r.held) { L = 'reach'; hl = null; }
      if (a) { const h = a.hold ?? {}; if (a.B) { L = R = a.B; hl = hr = null; hm = h.M ?? null; } else if (h.M) { L = R = null; hl = hr = null; hm = h.M; } else { if (a.R || h.R) { if (hr === 'umbrella' && h.R === 'phone') { L = null; hl = null; } else if (hm) { L = R = hm = null; } if (!(hr === 'umbrella' && h.R === 'phone')) { R = a.R ?? null; hr = h.R ?? null; } } if (a.L || h.L) { L = a.L ?? null; hl = h.L ?? null; } } }
      if (r.torch) { L = hl = 'torch'; if (hm) { hm = null; R = null; } }
      if (re && re.wait <= 0 && re.kind !== 'look') { if (re.kind === 'cheer' || re.kind === 'clap') { L = R = re.kind; hl = hr = hm = null; } else { R = re.kind; hr = re.kind === 'film' ? 'phone' : null; if (hm) hm = L = null; } }
    }
    if (r.body && !re) { L = R = null; hl = hr = hm = null; } f.arms('L', L); f.arms('R', R); f.hold.L = hl; f.hold.R = hr; f.hold.M = hm; f.screen = hr === 'phone' ? 1 : hl === 'torch' ? 3 : 0;
  };
  const begin = (r, a) => { r.act = a; r.actT = between(a.s); r.f.play(a.c); dress(r); if (a.call) V.calls.push(r); };
  const next = r => { const l = r.acts ?? (r.seat ? ACTS.sit : ACTS.idle); begin(r, l[r.k++%l.length]); if (r.group) r.group.t = min(r.group.t, .3); };

  // ---- going somewhere
  const PACE = { amble: .88, walk: 1.28, hurry: 1.8, shuffle: .52, skip: 1.9 }, speedOf = r => (r.scare > 0 ? 3.7+.6*r.bold : r.body ? 1.02 : r.kind === 'stay' ? (r.eager > W.time ? 2.5 : 1.9) : PACE[r.gait])*(r.f.size < .8 ? .82 : 1);
  const go = (r, p, end, then) => { const a = streets.near(r.p), b = streets.near(p), way = a >= 0 && b >= 0 ? streets.route(a, b, r.id%17) : null; V.stats.routes++; if (!way) { V.stats.lost++; return false; } way.push([...p]); if (way.length > 1 && flat(way[0], r.p) < 1.6) way.shift(); r.path = way; r.pi = 0; r.end = end ?? NaN; r.arrive = then; r.act = null; r.still = r.body === 'wheelchair'; dress(r); return true; };
  const settle = (r, s) => { release(r); s.user = r; r.spot = s; r.group = s.group ?? null; r.group?.members.push(r); r.seat = !!s.seat; r.still = r.seat; r.f.low = r.seat || r.body === 'wheelchair'; r.face = s.yaw; r.acts = s.acts; r.stay = between(s.stay ?? [10, 25]); if (s.roof) r.roof = true; r.home = s.p; r.k = floor(rand()*5); if (r.seat || flat(r.p, s.p) < .1) { r.p[0] = s.p[0]; r.p[1] = s.p[1]; r.p[2] = s.p[2]; r.f.yaw = s.yaw; } next(r); };
  const join = (r, q) => { release(r); r.queue = q; q.users.push(r); r.roof = q.roof; r.acts = ACTS.idle; r.face = q.yaw; next(r); };
  const giveUp = r => { if (r.keeps) { if (r.keeps.kept === r) r.keeps.kept = null; r.keeps = null; } r.path = null; r.arrive = null; };
  // a walker decides where to go next
  function onward(r) {
    r.kind = r.kind === 'child' && !r.parent ? 'walker' : r.kind; r.seat = false; r.still = r.body === 'wheelchair'; r.f.low = r.still; r.acts = null; r.act = null; r.face = r.f.yaw; giveUp(r);
    if (!r.body && rand() < .66) {
      let best = null, bd = 130; for (const P of X.active) { for (const q of P.queues) if (!r.kid && q.users.length < q.line.length && rand() < .35 && flat(q.line[0], r.p) < 60) { const s = q.line[min(q.line.length-1, q.users.length+1)]; if (go(r, s, null, () => { if (q.users.length < q.line.length && q.place.on) join(r, q); else onward(r); })) return; } for (const s of P.spots) { if (s.user || s.kept || s === r.lastSpot || abs(s.p[1]-r.p[1]) > 9 || s.seat && r.kid) continue; const d = flat(s.p, r.p)*(1+rand()*2.2); if (d < bd) { bd = d; best = s; } } }
      if (best) { best.kept = r; r.lastSpot = best; if (go(r, best.p, best.yaw, () => { best.kept = null; if (!best.user && best.place.on) settle(r, best); else onward(r); })) { r.keeps = best; return; } best.kept = null; }
    }
    const i = streets.random(r.p, 18, 70, rand); if (i >= 0 && go(r, streets.pos(i), null, () => { if (rand() < .3) { r.acts = ACTS.idle; r.stay = 4+rand()*9; next(r); } else onward(r); })) return; r.acts = ACTS.idle; r.stay = 3+rand()*4; next(r);
  }
  function walk(r) {
    const dt = TICK[0], f = r.f, p = r.p, push = r.push, off = r.off; let vx = 0, vz = 0, gone = 0;
    if (r.path) {
      const end = r.pi === r.path.length-1, t = r.path[r.pi]; let dx = t[0]-p[0], dz = t[2]-p[2]; const d = Math.sqrt(dx*dx+dz*dz);
      if (d < (end ? .16 : 1)) { if (!end) r.pi++; else { const a = r.arrive; if (r.end === r.end) r.face = r.end; r.path = null; r.arrive = null; r.keeps = null; off[0] = off[1] = 0; if (a) a(); else { f.play('stand'); dress(r); } } }
      else {
        let want = r.scare > 0 ? 3.7+.6*r.bold : r.body ? 1.02 : r.kind === 'stay' ? (r.eager > W.time ? 2.5 : 1.9) : PACE[r.gait]; if (f.size < .8) want *= .82; if (end && want > .35+d*1.4) want = .35+d*1.4;
        if (!end && d > 1.6) { const l = r.lane/d, x = dx; dx -= dz*l; dz += x*l; } const l0 = Math.sqrt(dx*dx+dz*dz) || 1; dx = dx/l0+off[0]; dz = dz/l0+off[1]; const l = Math.sqrt(dx*dx+dz*dz) || 1, a = atan2(dx, dz)-f.yaw, turn = a-TAU*round(a/TAU), most = 4.2*dt;
        const dv = want*r.slow*(turn > 1.2 || turn < -1.2 ? .35 : 1)-r.v; r.v += dv > 3*dt ? 3*dt : dv < -4*dt ? -4*dt : dv; f.yaw += turn > most ? most : turn < -most ? -most : turn;
        gone = r.v*dt; vx = sin(f.yaw)*gone*.55+dx/l*gone*.45; vz = cos(f.yaw)*gone*.55+dz/l*gone*.45; if (r.wallT > 0) { r.wallT -= dt; const e = vx*r.wallX+vz*r.wallZ; if (e < 0) { vx -= r.wallX*e; vz -= r.wallZ*e; } } f.play(r.scare > 0 ? 'flee' : r.body === 'wheelchair' ? 'wheel' : r.body === 'cart' ? 'push' : r.carry.broom ? 'amble' : r.kind === 'stay' ? 'hurry' : r.gait === 'amble' && (r.carry.bag || r.carry.umbrella || r.carry.parcel || r.carry.tray || r.kid) ? 'walk' : r.gait);
      }
    } else { r.v = 0; const a = r.face-f.yaw, t = a-TAU*round(a/TAU); if (t > .02 || t < -.02) f.yaw += (t > .85 ? 3.4 : t < -.85 ? -3.4 : t*4)*dt; }
    // stepping out of the way, and back again afterwards
    if (push[0] !== 0 || push[1] !== 0) { const e = min(1, dt*6); vx += push[0]*e; vz += push[1]*e; push[0] *= 1-e; push[1] *= 1-e; if (abs(push[0])+abs(push[1]) < .01) push[0] = push[1] = 0; }
    else if (!r.path && !r.still && r.scare <= 0 && (r.kind === 'stay' || r.spot || r.queue)) { const h = r.home, dx = h[0]-p[0], dz = h[2]-p[2], d = Math.sqrt(dx*dx+dz*dz), hx = H.p[0]-h[0], hz = H.p[2]-h[2]; if (d > .05 && d < 2.5 && hx*hx+hz*hz > 2.25) { const g = min(d, .6*dt)/d; vx += dx*g; vz += dz*g; } }
    if (vx !== 0 || vz !== 0) { p[0] += vx; p[2] += vz; if (!r.d.high) { if (--r.floorT <= 0) { r.floorT = 5; r.floor = streets.level(p); } const d = r.floor-p[1], m = 3*dt; p[1] += d > m ? m : d < -m ? -m : d; } }
    if (r.body) f.roll += gone/(r.body === 'cart' ? .205 : .306); r.gone = gone;
  }
  // Counters, posts, benches and edges. The way itself keeps clear of what is high, but people lean out of each other's way, and the walking map does not know anything lower than half a metre.
  // SIDE: which way out, and how far. Only for whoever is walking, a few times a second; in between walk() does not let them go further in
  const SIDE = new Float64Array(3), body = [.1, .1, .1], solid = W.city.solid, nav = W.ai.nav;
  const wall = r => {
    const p = r.p; body[0] = p[0]; body[1] = p[1]+.16; body[2] = p[2]; const hits = solid.push(body, r.body ? .32 : .2, 1.45); let x = 0, z = 0; for (let i = 0; i < hits.length; i++) { const h = hits[i], b = h.box, n = h.n; if (b.moving || b.c[1]+b.h[1] < p[1]+.4 || n[1] > .7 || n[1] < -.7) continue; x += n[0]*h.depth; z += n[2]*h.depth; }
    if (x === 0 && z === 0 && nav.has(p)) {
      let k = nav.node(p, 0, 1.4); if (k < 0) { k = nav.node(p, 2, 1.4); if (k >= 0) { x = nav.x(k)-p[0]; z = nav.z(k)-p[2]; const l = Math.sqrt(x*x+z*z), m = l > .12 ? .12/l : 1; x *= m; z *= m; } }
      else { const dx = p[0]-nav.x(k), dz = p[2]-nav.z(k); body[1] = p[1]; if (dx > .12 || dx < -.12) { body[0] = p[0]+(dx > 0 ? .4 : -.4); body[2] = p[2]; if (nav.node(body, 0, 1.4) < 0) x = dx > 0 ? .12-dx : -.12-dx; } if (dz > .12 || dz < -.12) { body[0] = p[0]; body[2] = p[2]+(dz > 0 ? .4 : -.4); if (nav.node(body, 0, 1.4) < 0) z = dz > 0 ? .12-dz : -.12-dz; } }      // a cell of the map is .75 m wide: next to an edge only its middle is safe
    }
    const l = Math.sqrt(x*x+z*z); if (l < .004) return false; SIDE[0] = x/l; SIDE[1] = z/l; SIDE[2] = l; return true;
  };
  // room between people: walkers lean away from whoever is ahead, everybody makes way for the hero
  function space(r) {
    const p = r.p, hx = p[0]-H.p[0], hz = p[2]-H.p[2], hy = H.p[1]-p[1], hd = Math.sqrt(hx*hx+hz*hz); if (hd < 1.05 && hy < 1.6 && hy > -1.6 && !r.still && !r.d.high && r.bowT <= 0) { const k = (1.15-hd)/(hd+.01), side = r.id%2 ? .5 : -.5; r.push[0] = (hx+hz*side)*k; r.push[1] = (hz-hx*side)*k; }
    if (r.parent) { r.lane += ((wall(r) ? .12 : .47)-r.lane)*.4; return; } if (!r.path) return; let ox = 0, oz = 0, slow = 1; const s = sin(r.f.yaw), c = cos(r.f.yaw), end = r.path[r.path.length-1], px = p[0], py = p[1], pz = p[2], ex = end[0]-px, ez = end[2]-pz, last = ex*ex+ez*ez < 1.44;
    // cx, cz: squares of 2.5 m, as whole numbers, so that nearly everybody is passed over without a decimal
    const cx = r.cx, cz = r.cz; for (let i = 0; i < list.length; i++) { const o = list[i], ax = o.cx-cx, az = o.cz-cz; if (ax > 1 || ax < -1 || az > 1 || az < -1 || o === r || o === r.kid || o === r.parent || o.dead) continue; const op = o.p, dx = op[0]-px, dz = op[2]-pz, q = dx*dx+dz*dz; if (q > 3.2) continue; const dy = op[1]-py; if (dy > 1 || dy < -1 || last && !o.path) continue; const d = Math.sqrt(q)+.01, a = (dx*s+dz*c)/d; if (a < .1) continue; const k = (dx*c-dz*s > 0 ? -1.5 : 1.5)*(1.8-d)/1.8; ox += c*k; oz -= s*k; if (d < .75 && o.path) slow = .55; }
    if (!last && wall(r)) { const nx = SIDE[0], nz = SIDE[1], d = SIDE[2], into = -(s*nx+c*nz), out = ox*nx+oz*nz; r.push[0] += nx*d; r.push[1] += nz*d; if (out < 0) { ox -= nx*out; oz -= nz*out; } if (into > 0) { const along = c*nx-s*nz, k = (along > .1 || along > -.1 && r.id%2 ? 1.3 : -1.3)*into; ox -= nz*k; oz += nx*k; } r.wallX = nx; r.wallZ = nz; r.wallT = .3; }
    r.off[0] += (ox-r.off[0])*.5; r.off[1] += (oz-r.off[1])*.5; r.slow = slow;
    // somebody who does not get anywhere for a while picks another way
    const at = r.path[r.pi], gx = at[0]-p[0], gz = at[2]-p[2], g = r.pi*1000-Math.sqrt(gx*gx+gz*gz); if (g > r.best+.3 || r.track !== r.path) { r.best = g; r.track = r.path; r.stuck = 0; } else if (++r.stuck > 26 && r.pause <= 0) { r.stuck = 0; r.best = -1e9; if (r.kind === 'walker') onward(r); else { const e = r.path[r.path.length-1], y = r.end, a = r.arrive; if (r.d.p && !go(r, e, y, a)) { r.path = null; a?.(); } } }
  }

  // ---- habits: what each kind of person does when nothing special happens
  const HABIT = {
    leave(r) { if (r.far > 8 && X.hidden(r.p)) drop(r); else if (!r.path) r.out = true; },
    stay(r) { if (r.path) return; if (r.actT <= 0) next(r); if (r.d.stall) { const b = r.d.front.find(s => s.user && !s.user.path)?.user ?? null; r.lookAt = r.act.c !== 'sort' ? b : null; if (b && r.act.c !== 'serve' && rand() < .04) begin(r, { c: 'serve', s: [4, 6] }); } },
    walker(r) {
      if (r.path) return;
      if (r.queue) { const q = r.queue, i = q.users.indexOf(r); r.home = q.line[i]; if (flat(r.p, r.home) > .35) { r.path = [r.home]; r.pi = 0; r.end = q.yaw; r.act = null; r.arrive = () => next(r); } else if (r.actT <= 0) next(r); r.lookAt = i === 0 ? q.cook?.is ?? null : null; return; }
      r.stay -= TICK[1]; if (r.stay <= 0) { release(r); onward(r); return; } if (r.actT <= 0) next(r); const v = r.spot?.vendor?.is; if (v) r.lookAt = r.act.c !== 'pick' ? v : null; else if (!r.group) r.lookAt = null;
    },
    child(r) { if (!r.parent) { r.kind = 'walker'; r.gait = 'skip'; onward(r); } },
    rounds(r) { if (r.path || r.act && r.actT > 0) return; const w = r.d.way; r.leg = (r.leg+1)%w.length; const g = w[r.leg]; if (!go(r, g.p, g.yaw, () => { r.carry.tray = !r.carry.tray; r.home = g.p; begin(r, { c: r.leg%4 ? 'serve' : 'stand', s: [3, 5] }); })) begin(r, { c: 'stand', s: [2, 4] }); },
    sweep(r) { r.carry.broom = true; if (r.path) return; if (r.actT <= 0 || !r.act) { if (r.leg < 0) r.leg = floor(rand()*r.d.way.length); r.leg = (r.leg+1)%r.d.way.length; begin(r, rand() < .25 ? { c: 'akimbo', s: [4, 7] } : { c: 'sweep', s: [10, 18], hold: { R: 'broom' } }); } const t = r.d.way[r.leg], on = r.act.c === 'sweep' && flat(t, r.p) > .5; if (on) r.face = atan2(t[0]-r.p[0], t[2]-r.p[2]); r.creep = on ? .16 : 0; },
    pair(r) { if (!r.path && !r.act) begin(r, { c: 'pair', s: [99, 199] }); },
    kids(r) { if (r.path || r.actT > 0 && r.act) return; r.stop = !r.stop && rand() < .3; begin(r, { c: r.stop ? 'stand' : 'skip', s: r.stop ? [2, 4] : [4, 11], B: r.stop && rand() < .6 ? 'cheer' : undefined }); }
  };
  const every = {
    pair(r) { if (r.path) return; const t = W.time, p = r.p, m = t*.55+(r.d.mate ? 0 : PI), c = r.d.p; r.p[0] = c[0]+sin(m)*.36+sin(t*.21)*.5; r.p[2] = c[2]+cos(m)*.36+cos(t*.17)*.5; r.f.yaw = r.face = m+PI; },
    kids(r) { if (r.path || r.talking) return; const v = r.stop ? 0 : 1.75, m = r.d.mid; r.ang += v*TICK[0]/r.d.rad*(1+.12*sin(W.time*.7+r.d.lead*2)); r.p[0] = m[0]+sin(r.ang)*r.d.rad; r.p[2] = m[2]+cos(r.ang)*r.d.rad; r.f.yaw = r.face = r.ang+PI/2+(r.stop ? 1.5 : 0); r.gone = v*TICK[0]; },
    sweep(r) { if (r.creep > 0 && !r.path && !r.talking) { const v = r.creep*TICK[0]; r.p[0] += sin(r.f.yaw)*v; r.p[2] += cos(r.f.yaw)*v; } }
  };
  // a child at its parent's left hand
  const beside = r => {
    const m = r.parent, p = r.p, f = r.f, c = cos(m.f.yaw), s = sin(m.f.yaw), dx = m.p[0]-c*r.lane-s*.05-p[0], dz = m.p[2]+s*r.lane-c*.05-p[2], e = 1-exp(-TICK[0]*9), gx = dx*e, gz = dz*e, a = m.f.yaw-f.yaw, held = m.path !== null, go = m.v > .15; p[0] += gx; p[2] += gz; p[1] += (m.p[1]-p[1])*e; r.gone = Math.sqrt(gx*gx+gz*gz); r.v = m.v; f.yaw += (a-TAU*round(a/TAU))*e; r.face = f.yaw; r.roof = m.roof;
    if (go) f.play(m.scare > 0 ? 'flee' : 'walk'); if (go !== r.going || held !== r.held || !r.met) { r.met = true; r.going = go; r.held = held; if (!go) begin(r, { c: 'stand', s: [9, 20] }); else dress(r); }
  };
  // groups: one speaks, the others turn to them
  const chat = g => {
    const m = g.members; if (m.length < 2) { if (m[0]) m[0].lookAt = null; g.speaker = null; return; } g.t -= TICK[0]; if (g.t > 0 && (!g.speaker || m.includes(g.speaker))) return; g.t = 3+rand()*5; const awake = r => !r.path && r.scare <= 0 && r.act && r.act.c !== 'sitNap', o = m.filter(r => r !== g.speaker && awake(r) && r.act.c !== 'sitRead'), s = o.length ? pick(o) : null; if (!s) return; g.speaker = s;
    for (const r of m) if (awake(r)) { if (r === s) { r.lookAt = pick(m.filter(x => x !== r)); if (r.act.c !== 'sitEat' && r.act.c !== 'sitCards') begin(r, { c: r.seat ? 'sitTalk' : pick(['talk', 'talk', 'tell', 'tell', 'laugh', 'argue']), s: [g.t, g.t+1] }); } else { r.lookAt = r.act.c === 'sitRead' ? null : s; if (!r.acts && !r.seat && rand() < .5) begin(r, { c: pick(['listen', 'listen', 'folded', 'pockets', 'laugh', 'hug']), s: [4, 9] }); } }
  };

  // ---- the hero, and trouble
  const react = (r, kind, secs, wait = O) => { r.re = { kind, t: secs+O, wait: wait+O }; if (wait <= 0) dress(r); }, ending = r => { r.re = null; dress(r); };
  const scareTo = (r, from, secs) => {
    const first = r.scare <= 0; r.scare = max(r.scare, secs); if (!first) return; r.re = null; r.torch = false; r.talking = false; r.thanks = r.bowT = 0; r.lookAt = null; X.crowd('scatter', r.p); if (r.d.high || r.kind === 'child') { if (r.d.high) r.f.play('cower'); dress(r); return; } giveUp(r); r.act = null; r.back = r.pause = 0; r.seat = false; if (!r.body) { r.still = false; r.f.low = false; }
    const duck = () => { r.act = { c: 'cower' }; r.actT = 99; r.face = atan2(from[0]-r.p[0], from[2]-r.p[2]); if (!r.body) r.f.play(r.bold < .6 ? 'cower' : 'hug'); }; let best = -1, bs = -1e9; for (let i = 0; i < 9; i++) { const k = streets.random(r.p, 16, 38, rand, 4); if (k < 0) continue; const q = streets.pos(k), v = flat(q, from)-flat(q, r.p)*.25+rand()*4; if (v > bs) { bs = v; best = k; } }
    if (best < 0 || r.dread < .12 && flat(r.p, from) > 7 || !go(r, streets.pos(best), null, duck)) duck(); dress(r);
  };
  const calm = r => {
    r.scare = 0; r.act = null; giveUp(r); if (r.kind === 'child') { r.going = null; return; } if (r.kind === 'leave') { r.leaveT = .1; return; } if (r.kind === 'walker') { release(r); onward(r); return; }
    const home = r.d.p, back = () => { r.p[0] = home[0]; r.p[1] = home[1]; r.p[2] = home[2]; r.seat = !!r.d.seat; r.still = !!(r.d.still || r.d.seat); r.f.low = r.seat; r.face = r.d.yaw ?? 0; r.home = home; r.roof = !!r.d.roof; r.path = null; r.act = null; r.actT = 0; if (r.kind === 'stay') next(r); }; if (r.d.high || flat(home, r.p) < .8 || !go(r, home, r.d.yaw ?? 0, back)) back();
  };
  let flies = false, fast = false;
  // whoever sits cannot step aside. When the hero shoots past, faster than 4 m/s and closer than 1.2 m, they lean away from where he will be in a moment, and look after him
  const pass = r => {
    const p = r.p, f = r.f, vx = H.v[0], vz = H.v[2], rx = p[0]-H.p[0], rz = p[2]-H.p[2], up = H.p[1]-p[1]; if (up > 1.9 || up < -.8) return;
    const vv = vx*vx+vz*vz, a = (rx*vx+rz*vz)/vv, t = a > .2 ? .2 : a < 0 ? 0 : a, x = rx-vx*t, z = rz-vz*t, d = Math.sqrt(x*x+z*z); if (d > 1.2) return;
    const v = Math.sqrt(vv), over = d < .2, side = r.id%2 ? 1 : -1, nx = over ? vz/v*side : x/d, nz = over ? -vx/v*side : z/d, k = (.66-.26*d)*min(1, .55+v*.05), c = cos(f.yaw), s = sin(f.yaw), ahead = (nx*s+nz*c)*k;
    f.toX = (nx*c-nz*s)*k; f.toZ = ahead < -.20 ? -.20 : ahead > .32 ? .32 : ahead; if (r.flinch <= 0) { f.over = true; if (!r.talking && (!r.re || r.re.wait > 0)) react(r, 'look', 1.5+rand()*1.2); if (rand() < .35) X.crowd('gasp', p); } r.flinch = .35;
  };
  function notice(r) {
    const t = TICK[1], p = r.p, dx = H.p[0]-p[0], dy = H.p[1]-p[1], dz = H.p[2]-p[2], h = Math.sqrt(dx*dx+dz*dz), d = Math.sqrt(h*h+dy*dy); r.cool -= t; if (r.scare > 0) return;
    const F = X.fighters(); for (let i = 0; i < F.length; i++) { const a = F[i]; if (a.dead) continue; const x = a.p[0]-p[0], y = a.p[1]-p[1], z = a.p[2]-p[2]; if (x*x+z*z < 289 && y < 7 && y > -7) { scareTo(r, a.p, 8+rand()*7); return; } }
    if (r.re) { const re = r.re; if (re.wait > 0) { re.wait -= t; if (re.wait <= 0) dress(r); } else { re.t -= t; if (re.t <= 0 || d > 75) ending(r); } return; } if (r.cool > 0 || r.act !== null && r.act.c === 'sitNap') return;
    if (h < 34 && dy > 4 && flies) {
      r.cool = 11+rand()*14; if (rand() > .80) return; const fame = min(.3, V.helped*.04), busy = r.body || r.d.high || r.carry.parcel || r.carry.tray || r.path || r.kid || r.kind === 'pair' || r.kind === 'kids' || r.act?.hold, kind = busy ? 'look' : r.film > .80 ? 'film' : r.bold > .86-fame ? 'cheer' : r.f.size < .85 || r.bold > .70 ? 'wave' : r.bold > .45 ? 'point' : 'look';
      react(r, kind, 2.4+rand()*2.6, .1+rand()*.7); X.crowd(kind === 'cheer' ? 'cheer' : 'gasp', p); if (r.path && r.kind === 'walker' && rand() < .4) r.pause = 1.5+rand()*1.5;
    } else if (d < 5 && H.grounded && r.seenHero <= 0) { r.seenHero = 14+rand()*10; react(r, 'look', 2+rand()*3); }
  }
  W.on('land', e => {
    if (e?.machine) return; const hard = (e?.speed ?? 0) > 13 || e?.slam || e?.dive, p = e?.p ?? H.p; for (const r of list) {
      const d = flat(r.p, p); if (r.dead || d > 9 || abs(r.p[1]-p[1]) > 2.5 || r.scare > 0 || r.d.high || r.kind === 'child' || r.bowT > 0) continue; if (r.still || r.body || d > (hard ? 7.5 : 3.2) || r.kind === 'pair' || r.kind === 'kids') { react(r, 'look', 3, rand()*.4); continue; }
      const k = (hard ? .9 : .45)*(1-d/9), x = (r.p[0]-p[0])/(d+.01), z = (r.p[2]-p[2])/(d+.01); r.push[0] += x*k; r.push[1] += z*k; if (!r.path && r.act) { r.face = atan2(-x, -z); r.f.play('recoil', { mix: .10 }); r.back = 1.1; } react(r, rand() < .4 ? 'gasp' : r.film > .7 ? 'film' : 'look', 2.5+rand()*2, .15+rand()*.3); X.crowd('gasp', r.p);
    }
  });
  const block = e => { const b = e?.block; return typeof b === 'number' ? b : b?.id ?? -1; }, here = (r, b) => b < 0 || W.city.blockAt(r.p)?.id === b;
  const lamps = r => r.dread < (V.mood === 'lamps' ? .85 : .45) && !r.body && !r.d.high && r.act?.c !== 'sitNap' && r.scare <= 0;
  W.on('blackout', e => { const b = block(e); for (const r of list) if (!r.dead && here(r, b)) { r.light = rand()*.5; if (lamps(r)) r.torchIn = .5+rand()*3.5; if (rand() < .3 && !r.re && r.scare <= 0) react(r, 'gasp', 1.6, rand()*.6); } });
  W.on('relight', e => { const b = block(e); for (const r of list) if (!r.dead && here(r, b)) { r.light = rand()*.4; r.torchIn = 0; if (r.torch) r.torchOff = .4+rand()*2; if (rand() < .22 && flat(r.p, H.p) < 45 && !r.path && !r.body && r.scare <= 0) react(r, 'cheer', 1.6+rand(), rand()*.8); } });
  // after a won fight those who are near calm down, and one of them comes to say it
  V.send = (p, reach) => { let best = null, bd = reach; for (const r of list) { const d = flat(r.p, p); if (!r.dead && d < bd && r.kind === 'walker' && !r.body && !r.kid && !r.talking && abs(r.p[1]-p[1]) < 6 && r.thanks <= 0) { bd = d; best = r; } } if (!best) return null; best.scare = 0; release(best); giveUp(best); best.seat = best.still = best.torch = false; best.f.low = false; best.re = best.act = null; best.thanks = 24; return best; };
  const won = p => { V.helped++; for (const r of list) if (r.scare > 0 && flat(r.p, p) < 60) r.scare = min(r.scare, 3+rand()*4); V.send(p, 60); };
  W.on('encounter', e => { if (e?.state === 'won' && e.p) won(e.p); }); W.on('rescued', () => { V.helped++; });
  const thank = (r, t) => {
    const d = flat(r.p, H.p), face = () => { r.face = atan2(H.p[0]-r.p[0], H.p[2]-r.p[2]); }, done = () => { r.thanks = r.bowT = 0; r.lookAt = null; onward(r); }; r.lookAt = H; if (r.bowT > 0) { face(); if ((r.bowT -= t) <= 0) done(); return; } if ((r.thanks -= t) <= 0) { done(); return; }
    if (!H.grounded || abs(H.p[1]-r.p[1]) > 2) { if (r.path && d < 7) { giveUp(r); r.f.play('stand'); } if (!r.path) face(); return; } if (d < 2.7) { giveUp(r); face(); r.f.arms('L', null).arms('R', null); r.f.hold.L = r.f.hold.R = r.f.hold.M = null; r.f.play('bow'); r.bowT = 3.4; X.crowd('thank', r.p); X.say?.(r, 'thanks'); return; }
    if (!r.path || flat(r.path[r.path.length-1], H.p) > 2.6) { r.gait = 'hurry'; const a = atan2(r.p[0]-H.p[0], r.p[2]-H.p[2]); if (!go(r, [H.p[0]+sin(a)*1.9, H.p[1], H.p[2]+cos(a)*1.9], null, null)) done(); }
  };

  // ---- a frame
  const unseen = j => { const x = streets.X[j], y = streets.Y[j], z = streets.Z[j], dx = x-H.p[0], dy = y-H.p[1], dz = z-H.p[2], d = Math.sqrt(dx*dx+dy*dy+dz*dz); if (d > 88 || X.held && X.held(x, z) && rand() < .93) return false; if (fresh || d > 76) return true; eye[0] = x; eye[1] = y; eye[2] = z; return X.hidden(eye); };
  let near = 0;
  // walkers come and go where nobody looks, or far off. Right after a jump there is no such place yet, so the street simply starts out full
  let surplus = 0; const fill = () => {
    let n = 0; for (let i = 0; i < list.length; i++) if (list[i].kind === 'walker') n++; const want = floor(WALKERS*min(1, streets.count/500)*(W.roam?.on ? W.roam.fill ?? 1 : 1)*(V.mood === 'empty' ? .06 : V.mood === 'lamps' ? .8 : 1)*(X.held?.(H.p[0], H.p[2]) ? .35 : 1));
    // free roam (src/roam): when its crowd slider goes down, the surplus walks off, five a second. Never outside free roam
    if (n > want && W.roam?.on && --surplus <= 0) { surplus = 12; for (let k = 0; k < 8; k++) { const r = list[floor(rand()*list.length)]; if (r.kind !== 'walker' || r.dead || r.parent || r.leaveT > 0 || r.talking || r.scare > 0) continue; if (r.far > 12 && X.hidden(r.p)) drop(r); else r.leaveT = .1; break; } }
    for (let k = fresh ? 6 : 1; k-- > 0 && n < want && list.length < FULL;) { const i = streets.random(H.p, fresh ? 8 : 24, 84, rand, 8, unseen); if (i < 0) continue; const r = stranger(streets.pos(i), rand()*6.28); n++; onward(r); if (r.path) { const t = r.path[0]; r.f.yaw = atan2(t[0]-r.p[0], t[2]-r.p[2]); r.v = speedOf(r); } }
  };
  const run = P => {
    if (P.late) { for (const l of P.late) l.t -= TICK[0]; come(P); } for (let i = 0; i < P.groups.length; i++) chat(P.groups[i]);
    for (let i = 0; i < P.queues.length; i++) { const q = P.queues[i]; q.t -= TICK[0]; if (q.t <= 0 && q.users[0] && !q.users[0].path && q.cook?.is?.scare <= 0) { const u = q.users[0]; q.t = between(q.serve); if (!u.carry.cane && !u.carry.umbrella) u.carry.bag = true; release(u); onward(u); if (q.cook.is.act) begin(q.cook.is, { c: 'serve', s: [2.5, 3.5] }); } }
  };
  // what runs out
  const timers = r => {
    const dt = TICK[0]; r.seenHero -= dt; r.actT -= dt;
    if (r.back > 0) { r.back -= dt; if (r.back <= 0 && r.act && !r.path && r.scare <= 0) { r.f.play(r.act.c); r.face = r.spot?.yaw ?? r.queue?.yaw ?? r.d.yaw ?? r.face; } }
    if (r.torchIn > 0) { r.torchIn -= dt; if (r.torchIn <= 0) { r.torch = true; dress(r); } } if (r.torchOff > 0) { r.torchOff -= dt; if (r.torchOff <= 0) { r.torch = false; dress(r); } }
    if (r.scare > 0) { r.scare -= dt; const f = 1.4-r.far/28; if (f > TICK[2]) TICK[2] = f > 1 ? 1 : f; if (r.scare <= 0) calm(r); }
    if (V.mood === 'lamps' && r.kind === 'walker' && r.path && r.pause <= 0 && !r.body) { r.standT -= dt; if (r.standT <= 0) { r.pause = 18+rand()*40; r.standT = 5+rand()*12; } }
  };
  // a few times a second: what they notice, what they do next, room for others
  const think = r => {
    const t = .16+r.id%5*.012, e = t-r.tick, next = r.tick+t; r.tick = next > .02 ? next : .02; if (!r.met) { r.met = !r.parent; r.tick *= .2+rand(); } TICK[1] = e;
    if (r.thanks > 0 || r.bowT > 0) { if (r.scare <= 0) thank(r, e); } else if (!r.talking) { notice(r); if (r.scare <= 0) HABIT[r.kind](r); } r.cx = floor(r.p[0]*.4)|0; r.cz = floor(r.p[2]*.4)|0; space(r);
  };
  const turnTo = (r, least) => { const dt = TICK[0], a = atan2(H.p[0]-r.p[0], H.p[2]-r.p[2])-r.f.yaw, t = a-TAU*round(a/TAU), m = 2.6*dt; if (t > least || t < -least) r.f.yaw += t > m ? m : t < -m ? -m : t; };
  // eyes: the hero when he is worth it, else whoever they talk to. And which way they face while they stand
  const eyes = r => {
    if (r.still) { if (fast && r.far < 6 && r.scare <= 0 && !r.d.high) pass(r); if (r.flinch > 0) { r.flinch -= TICK[0]; if (r.flinch <= 0) r.f.toX = r.f.toZ = 0; } } else if (r.flinch > 0) { r.flinch = 0; r.f.toX = r.f.toZ = 0; }      // got up in the middle of it
    const f = r.f, looks = r.re !== null && r.re.wait <= 0, g = f.gaze; if (looks || r.talking) { f.gazing = true; g[0] = H.p[0]; g[1] = H.p[1]+1.5; g[2] = H.p[2]; } else if (f.over && r.flinch <= 0) { f.over = false; f.gazing = false; } else if (r.lookAt) { const o = r.lookAt; f.gazing = true; g[0] = o.p[0]; g[1] = o.p[1]+(o === H ? 1.5 : (o.seat ? 1.15 : 1.55)*o.f.size); g[2] = o.p[2]; } else f.gazing = false;
    if (r.path || r.still || r.back > 0 || r.scare > 0 || r.kind === 'pair' || r.kind === 'kids' && !r.talking || r.kind === 'child' || r.bowT > 0 || r.thanks > 0) return;
    if (r.talking) { turnTo(r, .3); r.face = f.yaw; } else if (looks && r.far < 60) { turnTo(r, 1.1); r.face = f.yaw; } else if (r.kind === 'stay') { if (r.d.yaw !== undefined) r.face = r.d.yaw; } else if (r.spot) r.face = r.spot.yaw; else if (r.queue) r.face = r.queue.yaw;
  };
  // now and then: is there a roof, which lamps shine on them, is it so dark that they want a torch
  const relight = r => {
    r.light = r.path ? .45 : 2.6+rand(); if ((r.path || r.kind === 'walker') && !r.spot?.roof && !r.queue && !r.parent) { const k = W.ai.nav.node(r.p, 1, 1.4), o = k >= 0 && !!W.ai.nav.sheltered(k); if (o !== r.roof) { r.roof = o; dress(r); } } stage.relight(r.f);
    const w = W.city.blockAt(r.p)?.power ?? 1; if (r.torch && w > .5 && V.mood !== 'lamps' && r.torchOff <= 0) r.torchOff = .3+rand(); else if (!r.torch && r.torchIn <= 0 && (w < .3 && r.path || V.mood === 'lamps') && lamps(r)) r.torchIn = rand();
  };
  // one person, one frame
  const live = r => {
    const dt = TICK[0], f = r.f, x = H.p[0]-r.p[0], y = H.p[1]-r.p[1], z = H.p[2]-r.p[2], d = Math.sqrt(x*x+y*y+z*z); r.far = d; if (d > GONE && !r.place) { drop(r); return; }
    if (r.leaveT > 0) { r.leaveT -= dt; if (r.leaveT <= 0) { leave(r); if (r.dead) return; } }
    if (r.out) { f.fade -= dt*1.2; if (f.fade <= 0) { drop(r); return; } } else { const e = (GONE-2-d)/7; let v = f.fade+dt*1.4; if (v > e) v = e; f.fade = v < 0 ? 0 : v > 1 ? 1 : v; }
    if (d < 30) near++; r.gone = 0; timers(r); r.tick -= dt; if (r.tick <= 0) think(r); if (r.dead) return;
    if (r.parent) beside(r); else if (r.pause > 0) { r.pause -= dt; r.v = 0; if (r.path && !r.talking) f.play('stand'); if (r.talking && !r.still) turnTo(r, .25); } else walk(r); if (r.scare <= 0) { const e = every[r.kind]; if (e) e(r); }
    eyes(r); f.went = r.gone; stage.advance(f); f.wet += ((r.roof || f.hold.R === 'umbrella' ? .12 : 1)-f.wet)*min(1, dt*.35); r.light -= dt; if (r.light <= 0) relight(r);
  };
  V.update = dt => {
    TICK[0] = dt; const x = H.p[0]-last[0], y = H.p[1]-last[1], z = H.p[2]-last[2]; last[0] = H.p[0]; last[1] = H.p[1]; last[2] = H.p[2]; if (x*x+y*y+z*z > 1600) fresh = 70; const vv = H.v[0]*H.v[0]+H.v[2]*H.v[2]; flies = !H.grounded && vv > 36; fast = vv > 16;
    X.near(H.p, LIVE, open, close); fill(); for (let i = 0; i < X.active.length; i++) run(X.active[i]); near = 0; TICK[2] = 0; for (let i = 0, m = list.length; i < m; i++) if (!list[i].dead) live(list[i]);
    for (let i = list.length-1; i >= 0; i--) if (list[i].dead) { list[i] = list[list.length-1]; list.pop(); } V.fear += (TICK[2]-V.fear)*min(1, dt*2); V.around = near; if (fresh) fresh--;
  };
  Object.assign(V, { begin, next, react, dress, onward, scare: scareTo, won, giveUp, release }); return V;
}
