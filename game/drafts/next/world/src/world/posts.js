// The Choir's stills. A still stands in a yard or on a roof and drinks the light of its block through cords strung from the houses round it. While it stands the block is dim.
// Open it, over their heads or behind their backs, and the light goes home: the cords turn into strings of lanterns, people come out, somebody plays. It stays like that.
//   P.list [{ site, open '' | 'loud' | 'quiet', p, item, guards, awake, hot, bell, turn }]     one mesh for the still, one for each place's own things, one buffer for all the cords
import { clamp, damp, smooth, rng } from '../engine/math.js';
import { SITES } from './sites.js';
import { TRICKS } from './tricks.js';
import { DEVICES } from './devices.js';
import { AMBER, CORAL } from './kit.js';
import { feastCords } from './night.js';
const HELD = .302, WAKE = 88, WIDE = 200, SLEEP = 124, OWN = 12, NOTICE = 42, SHOUT = 8, BACK = 260, FINS = 5, TALL = 3.35, flat = (a, b) => Math.hypot(a[0]-b[0], a[2]-b[2]), dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
// a round foot on three toes, a glass column, five bent plates that close round it, and a crown the cords come down to
export function still(S) {
  S.of(0).mat('iron').lathe(0, 0, 0, [[0, .34], [.52, .34], [.66, .28], [.92, .20], [.98, .14], [.98, .0]], { n: 26 }); S.mat('steel').lathe(0, 0, 0, [[.60, .30], [.60, .44], [.52, .50], [.40, .52]], { n: 22 });
  for (let i = 0; i < 3; i++) { const a = i*2.0944+.5, s = Math.sin(a), c = Math.cos(a); S.mat('dark').box(s*1.12, .16, c*1.12, .13, .12, .34, { yaw: a, pitch: -.16, cut: .2 }); S.mat('coral').box(s*1.42, .05, c*1.42, .19, .05, .15, { yaw: a, cut: .3 }); }
  S.mat('pulse').lathe(0, .5, 0, [[.150, 0], [.165, 1.0], [.150, 2.25]], { n: 14 }); S.mat('dark').lathe(0, 0, 0, [[.34, .50], [.30, .66], [.19, .74]], { n: 16 }); for (const y of [1.15, 1.75, 2.35]) S.mat('steel').lathe(0, y, 0, [[.20, 0], [.235, .03], [.20, .06]], { n: 14 });
  S.mat('dark').lathe(0, 2.72, 0, [[.17, 0], [.33, .12], [.40, .26], [.36, .34], [.20, .40], [0, .44]], { n: 20 }); S.mat('pulse').lathe(0, 2.90, 0, [[.415, 0], [.415, .05]], { n: 20 }); for (let i = 0; i < 8; i++) { const a = i*.7854; S.mat('steel').box(Math.sin(a)*.47, 3.03, Math.cos(a)*.47, .035, .05, .11, { yaw: a, pitch: -.5, cut: .2 }); } S.mat('coral').lathe(0, 3.12, 0, [[.10, 0], [.055, .17], [0, .23]], { n: 10 });
  // the plates: part 1..5, wide at the shoulder, narrow at the foot, with a cut along the middle that lets the light out
  for (let i = 0; i < FINS; i++) { const a = i/FINS*6.28319, s = Math.sin(a), c = Math.cos(a), at = (r, y, t) => [s*r+c*t, y, c*r-s*t]; S.of(i+1); for (const side of [-1, 1]) { const f = (u, w) => { const y = .46+u*2.36, belly = .56+.34*Math.sin(Math.min(1, u*1.04)*2.75)-.22*u*u, half = (.10+.40*Math.sin(.35+u*2.25))*(1-.45*u*u*u), t = side*(.055+(half-.055)*w); return at(belly-t*t*.42, y, t); }; S.mat('cream').plate(f, 12, 3, (u, w) => .55+.45*u); S.mat('pulse'); for (let k = 0; k < 6; k++) { const p = f(.12+k*.13, 0), q = f(.22+k*.13, 0); S.bar(p, q, .018); } }
    S.mat('coral').bar(at(.93, 1.62, -.30), at(.93, 1.62, .30), .06); S.mat('dark').bar(at(.55, .44, -.12), at(.55, .44, .12), .11); }
}
export function createPosts(X) {
  const { W, H, K } = X, city = W.city, solid = city.solid, list = [], mesh = K.mesh(still), P = { list, near: null, engaged: null }, tmp = [0, 0, 0], LINE = K.L, DOT = K.D, C = { slow: 0 }; let song = 0, step = 0;

  // ---- building the places, once
  const cords = []; SITES.forEach((site, n) => {
    const p = site.at, g = solid.ground(p[0], p[1]+1.2, p[2], 6), base = [p[0], site.deck ?? site.landing?.y ?? g?.p[1] ?? p[1], p[2]], rand = rng(700+n*31), o = { n, site, d: 1e9, df: 1e9, dy: 0, fins: null, glare: 0, lit: -999, warden: null, heard: false, clear: false, anchors: null, id: site.id, name: site.name, p: base, top: [base[0], base[1]+3.0, base[2]], open: '', item: K.item(mesh, base, rand()*6, { reach: 210 }), things: null, trick: null, guards: [], down: [], groups: [], awake: false, next: 0, last: 0, rest: 0, was: 0, wide: WAKE, hot: 0, rung: false, seen: false, told: false, turn: 99, k: 0, splay: 0, away: 0, folk: [], folkT: 0, held: 0, busy: false, lamps: null, warm: 0, solids: [], mark: X.mark({ id: 'post-'+site.id, kind: 'post', p: [base[0], base[1]+2.5, base[2]], name: site.name, state: 'held' }) };
    o.fins = Array.from({ length: FINS }, (_, i) => { const a = i/FINS*6.28319; return K.joint(o.item, i+1, Math.cos(a), 0, -Math.sin(a), Math.sin(a)*.55, .44, Math.cos(a)*.55); }); list.push(o); solid.add({ c: [base[0], base[1]+1.55, base[2]], h: [.62, 1.55, .62], yaw: o.item.yaw, kind: 'crate', block: site.blocks[0] }); o.trick = (TRICKS[site.trick] ?? DEVICES[site.trick])?.(X, o) ?? null; const extra = site.cords ?? site.masts ?? [];
    // cords: up to eight edges and house walls round the place, well spread, with a clear way to the crown
    const A = [], add = q => { const a = Math.atan2(q[0]-base[0], q[2]-base[2]), d = flat(q, base); if (d < 7 || A.some(b => Math.abs(Math.atan2(Math.sin(b.a-a), Math.cos(b.a-a))) < .44)) return; const w = [q[0], q[1], q[2]], u = [(o.top[0]-q[0])/d*.4, 0, (o.top[2]-q[2])/d*.4]; w[0] += u[0]; w[2] += u[2]; if (!solid.clear([o.top[0], o.top[1]+.2, o.top[2]], w)) return; A.push({ a, p: w }); };
    for (const q of extra) add(q); const good = city.points.perches.filter(q => { const d = flat(q, base), h = q[1]-base[1]; return d > 9 && d < 58 && h > 3 && h < 27; }).map(q => ({ q, s: Math.abs(q[1]-base[1]-12)*.7+Math.abs(flat(q, base)-20)*.5+rand()*4 })).sort((a, b) => a.s-b.s); for (const { q } of good) { if (A.length >= 8) break; add(q); }
    for (let i = 0; i < 16 && A.length < 6; i++) { const a = i*2.39996+n, d = [Math.sin(a), 0, Math.cos(a)], y = base[1]+7+rand()*7, h = solid.ray([base[0], y, base[2]], d, 40); if (h) add([h.p[0], y, h.p[2]]); }
    o.trick?.late?.(); o.anchors = A; for (const c of A) { const l = dist(o.top, c.p); cords.push({ post: n, a: o.top, b: c.p, sag: .5+l*.055, seed: rand()*30 }); }
  }); const hung = K.cords([...cords, ...feastCords(W)]);

  // ---- the block's light
  const dimOf = (o, l) => o.site.dark && dist(l.p, o.p) < o.site.dark.r ? o.site.dark.k : HELD;
  const gather = o => { o.lamps = city.lamps.filter(l => o.site.blocks.includes(l.block)).map(l => ({ l, k: dimOf(o, l), d: dist(l.p, o.p) })); };
  function hold(o) { const over = o.trick?.lit ? 1 : 0; for (const e of o.lamps) if (!(over && e.d < o.trick.r) && e.l.charge > e.k) e.l.charge = e.k; }

  // ---- guards
  const want = () => 3+Math.floor(P.list.filter(o => o.open).length/2)+(X.S?.save.done.length > 4 ? 1 : 0), choir = () => { let n = 0; for (const a of W.actors) if (a.team === 'choir') n++; return n; };
  // They stand there before he can make them out: on foot from WAKE metres on, up to WIDE when he comes down on the place at 60 m/s. How far it is falls back slowly, so that a brake in the air does not send them away
  function sense(o) { const v = o.was ? (o.was-o.d)*4 : 0; o.was = o.d; o.wide = Math.max(WAKE+(WIDE-WAKE)*Math.max(0, Math.min(1, (v-7)/53)), o.wide-3, WAKE); }
  // the nearest place that wants its guards. All the places together keep at most OWN people, the rest of the Choir's number is for the streets. When there is no room, the farthest place he has left alone gives up its own
  function rouse() {
    let o = null, q = null; const R = W.ai.rescue; for (const a of list) if (!a.open && !a.awake && a.d < a.wide && (!o || a.d < o.d) && !(R && (!R.p || dist(R.p, a.p) < 110)) && (a.d > 34 || W.ai.civs.hidden(a.p))) o = a; if (!o) return;
    const n = Math.min(o.site.guards.length, want()); let own = 0; for (const a of list) own += a.guards.length+a.last-a.next; if (own+n <= OWN && choir()+n <= 18 && W.ai.room(n)) { W.ai.nav.need(o.p); o.next = 0; o.last = n; o.rest = 2; o.awake = true; o.rung = o.heard = o.clear = false; o.hot = 0; return; }
    for (const a of list) if (a.awake && a !== P.engaged && a.d > Math.max(WAKE, o.d+30) && !angry(a) && (!q || a.d > q.d)) q = a; if (q) rest(q);
  }
  // one of them every third frame, so that no frame pays for all of them
  function place(o) {
    if (--o.rest > 0) return; o.rest = 3; const i = o.next++; if (o.down[i] > W.time) { o.rest = 0; return; } if (choir() >= 18 || !W.ai.room(1)) { o.next = o.last; return; }
    const [figure, walk] = o.site.guards[i], q = walk[0], k = W.ai.nav.node(q, 3, 1.6), at = k >= 0 ? W.ai.nav.pos(k) : q, to = walk[1]; let g = o.groups[o.groups.length-1]; if (!g || g.size >= 2 || i >= 2) { g = W.ai.group({ kind: 'patrol', home: [...at], loop: walk.map(p => [...p]) }); g.size = 0; o.groups.push(g); } g.size++; const a = W.ai.spawn(figure, at, { yaw: Math.atan2(to[0]-q[0], to[2]-q[2]), group: g }); a.still = o.id; a.slot = i; o.guards.push(a);
  }
  function rest(o) { for (const a of o.guards) if (!a.gone) W.ai.remove(a); for (const g of o.groups) { const i = W.ai.groups.indexOf(g); if (i >= 0) W.ai.groups.splice(i, 1); } if (o.warden) { W.foes?.remove?.(o.warden); o.warden = null; } o.guards.length = o.groups.length = o.next = o.last = 0; o.awake = false; o.hot = 0; if (P.engaged === o) let_(o); }
  const alive = o => { let n = o.last-o.next; for (const a of o.guards) if (!a.dead && !a.gone) n++; return n; }, angry = o => o.guards.some(a => !a.dead && !a.gone && a.mode === 'fight');
  function let_(o) { P.engaged = null; if (o.told) { X.goal('', { state: 'done' }); o.told = false; } }
  W.on('spotted', e => { const a = e?.actor, o = a?.still && P.list.find(q => q.id === a.still); if (o && !o.hot && !o.open) { o.hot = W.time; o.heard = true; } });
  W.on('down', e => { const a = e?.actor, o = a?.still && P.list.find(q => q.id === a.still); if (o && a.slot >= 0) o.down[a.slot] = W.time+BACK; });

  // ---- left to shout: more of them, or the still itself turns on him
  function ring(o) {
    o.rung = true; const p = o.top; X.wave(p, 46, 30, [2.4, .5, .25]); X.sound('bell', { p, gain: 1.1, rate: .62, ref: 16, wet: .6 }); X.sound('bell', { p, gain: .8, rate: .93, ref: 16, wet: .6, at: .22 }); W.emit('world', { kind: 'alarm', id: o.id, name: o.name, p: o.p });
    if (o.site.alarm === 'glare') { o.glare = 13; return; } if (o.site.alarm === 'warden' && W.foes?.has?.('warden')) { const a = W.foes.spawn('warden', [o.p[0]+16, o.p[1]+15, o.p[2]+12], {}); if (a) { o.warden = a; return; } }
    const n = W.ai.nav.node(o.p, 5, 3); let got = 0; for (let i = 0; i < 8 && got < 2; i++) { if (choir() >= 17 || !W.ai.room(1)) break; const m = W.ai.nav.around(o.p, 20, 40, X.rand, n); if (m < 0) continue; const q = W.ai.nav.pos(m); if (i < 6 && !W.ai.civs.hidden(q)) continue; const a = W.ai.spawn('choir_blade', q, { yaw: Math.atan2(H.p[0]-q[0], H.p[2]-q[2]), group: W.ai.group({ kind: 'patrol', home: q, loop: [q, [...o.p]] }) }); a.still = o.id; a.slot = -1; o.guards.push(a); o.groups.push(a.group); W.ai.brain.spot(a); got++; }
  }
  // a beam from the crown that keeps him in sight for a while. It is one of the torches the enemies see by, so it gives him away and lights the rain like theirs do
  const eye = { p: [0, 0, 0], d: [0, -1, 0], on: 0, range: 34, angle: .17, kind: 'lamp', actor: null, sure: true, of: null };
  function glare(o) { const dt = X.dt; if (eye.of && eye.of !== o && eye.of.glare > 0) return; eye.of = o; const on = o.glare > 0 && !o.open; if (on) o.glare -= dt; eye.on = damp(eye.on, on ? 1 : 0, 6, dt); if (on && !W.ai.torches.includes(eye)) W.ai.torches.push(eye); if (!on && eye.on < .02) { eye.on = 0; const i = W.ai.torches.indexOf(eye); if (i >= 0) W.ai.torches.splice(i, 1); o.glare = 0; } eye.p[0] = o.top[0]; eye.p[1] = o.top[1]+.35; eye.p[2] = o.top[2]; const x = H.p[0]-eye.p[0], y = H.p[1]+1-eye.p[1], z = H.p[2]-eye.p[2], l = Math.sqrt(x*x+y*y+z*z) || 1, k = 1-Math.exp(-2.1*dt), D = eye.d; D[0] += (x/l-D[0])*k; D[1] += (y/l-D[1])*k; D[2] += (z/l-D[2])*k; const m = Math.sqrt(D[0]*D[0]+D[1]*D[1]+D[2]*D[2]) || 1; D[0] /= m; D[1] /= m; D[2] /= m; }

  // ---- opening it
  function open(o, how) {
    o.open = how; o.turn = 0; o.mark.state = 'open'; o.mark.how = how; o.mark.known = true; X.sv.posts[o.id] = how === 'quiet' ? 2 : 1; P.engaged = null; const p = o.p;
    W.combat.slowmo(.35, .5); H.shake?.(.35); W.light.flash({ p: [p[0], p[1]+2.4, p[2]], color: [1, .60, .24], r: 30, power: 95, life: 1.5 }); X.wave([p[0], p[1]+1, p[2]], 70, 24, [2.8, 1.3, .35]); H.gain?.(45); X.sound('swell', { p, gain: .7, ref: 14 }); X.sound('glass', { p, gain: .7, rate: .7, ref: 10 });
    for (const b of o.site.blocks) W.emit('relight', { block: city.blocks[b] }); for (const a of o.guards) if (!a.dead && !a.gone) { a.alert = 0; X.S?.cast.leave(a); a.still = ''; } o.guards.length = o.next = o.last = 0; o.awake = false; for (const g of o.groups) g.kind = 'patrol'; o.lit = W.time;
    X.goal(how === 'quiet' ? o.name+' is lit. They never saw you.' : o.name+' is lit again.', { state: 'done' }); o.told = false; X.pay(1, 'post'); X.say(o.site.words[how], 2.4); X.write(); W.emit('world', { kind: 'post', id: o.id, name: o.name, state: 'open', how, p, blocks: o.site.blocks }); o.folkT = 6;
  }
  P.open = open;
  // after a save was read or thrown away
  P.restore = () => { if (P.engaged) let_(P.engaged); for (const o of list) { o.mark.known = !!X.sv.posts[o.id]; o.down.length = 0; const v = X.sv.posts[o.id], how = v ? v === 2 ? 'quiet' : 'loud' : ''; if (how === o.open) continue; if (o.awake) rest(o); o.trick?.reset?.(); o.open = how; o.turn = 99; o.warm = how ? 1 : 0; o.mark.state = how ? 'open' : 'held'; o.mark.how = how; o.seen = !!how; if (!o.lamps) gather(o); for (const e of o.lamps) if (how) e.l.charge = 1; else e.l.charge = Math.min(e.l.charge, e.k); o.down.length = 0; } if (!P.begun) { P.begun = true; for (const o of list) { if (!o.lamps) gather(o); if (!o.open) for (const e of o.lamps) { e.l.charge = e.k; e.l.power = e.k+.01; } } city.dirty = true; } };

  // ---- afterwards: people under the lanterns, and a tune. The tune is made of the piano notes the sound desk already has
  const TUNE = [0, -1, 7, -1, 12, 11, 7, -1, 3, -1, 7, 10, -1, 7, 3, -1, -2, -1, 5, -1, 10, 9, 5, -1, -4, -1, 3, 8, 7, 3, 2, -1], BASS = [-12, -12, -14, -16];
  function play(o) { if (o.d > 62 || W.combat.engaged || W.story?.now) return; const spb = .235; if (W.time < song) return; if (W.time-song > 1) song = W.time; song += spb*(step%2 ? .88 : 1.12); const i = step%32, bar = step >> 3, n = TUNE[i], up = (bar >> 2)%2 ? 0 : 12; if (n > -9 && n !== -1) X.sound(up ? 'feltHigh' : 'feltMid', { p: o.top, gain: .55, rate: Math.pow(2, (n+(up ? 0 : 0))/12), ref: 13, wet: .35 }); if (step%8 === 0) X.sound('feltLow', { p: o.top, gain: .55, rate: Math.pow(2, (BASS[bar%4]+12)/12), ref: 13, wet: .3 }); else if (step%4 === 2 && bar%4 !== 3) X.sound('tick', { p: o.top, gain: .10, rate: .8, ref: 9 }); step++; }
  function folk(o, d, dt) {
    if (o.folk.length && (d > 95 || W.story?.now)) { for (const a of o.folk) X.S?.cast.remove(a); o.folk.length = 0; o.folkT = 4; return; } if (o.folk.length || d > 80 || W.story?.now || !X.S || W.folk?.host || (o.folkT -= dt) > 0) return; o.folkT = 5; if (!W.ai.room(6)) return; const n = W.ai.nav.node(o.p, 5, 3), all = []; for (let i = 0; i < 26 && all.length < 5; i++) { const m = W.ai.nav.around(o.p, 2.6, 8.5, X.rand, n); if (m < 0) continue; const q = W.ai.nav.pos(m); if (all.some(b => flat(b, q) < 1.3) || d < 55 && !W.ai.civs.hidden(q)) continue; all.push(q); }
    if (all.length < 3) return; all.forEach((q, i) => { const mate = all[i^1] ?? o.p, a = X.S.cast.civ(q, { yaw: Math.atan2((i < 4 ? mate[0] : o.p[0])-q[0], (i < 4 ? mate[2] : o.p[2])-q[2]), doing: i === 4 ? 'watch' : 'talk' }); a.n.talk = i%2; a.warm = true; o.folk.push(a); });
  }

  // ---- every frame, in small steps that are given a place and nothing else: decimals stay in fields (see K.joint)
  function measure(o) { const a = o.p, b = H.p, x = a[0]-b[0], y = a[1]-b[1], z = a[2]-b[2], f = x*x+z*z; o.df = Math.sqrt(f); o.d = Math.sqrt(f+y*y); o.dy = Math.abs(y); }
  function shine(o) { const dt = X.dt; if (!o.open) hold(o); else if (o.turn < 6) { for (const e of o.lamps) if (e.d < o.turn*23 && e.l.charge < 1) e.l.charge = Math.min(1, e.l.charge+dt*3); } o.turn += dt; const to = o.open && o.turn > .25 ? 1 : 0; o.warm += (to-o.warm)*(1-Math.exp(-(o.turn < 3 ? 3 : 8)*dt)); }
  // what stands there. Far away it only has its clocks to keep, four times a second; what was set off goes on in every frame
  function run(o, tick) { const T = o.trick; if (T) { if (o.d < 175 || T.t < 14) T.update(); else if (tick) { const dt = X.dt; X.dt = .25; T.update(); X.dt = dt; } } if (o.glare > 0 || eye.on > 0 && eye.of === o) glare(o); }
  function after(o, tick) { const w = o.warden; if (w && (w.dead || w.gone || o.d > 75 && W.ai.civs.hidden(w.p))) { if (!w.dead) W.foes?.remove?.(w); o.warden = null; } if (tick) folk(o, o.d, .25); if (o.d < 62) play(o); }
  // four times a second
  function think(o, mission) {
    const d = o.d, df = o.df; for (const a of o.guards) if (a.n) a.n.gloom = 0;      // they keep their hands off the lamps: the dark is what they are here for
    sense(o); const far = Math.max(SLEEP, o.wide+36);
    if (o.awake && (mission || d > far)) { o.away += .25; if (d > far && o.away > 4 || mission && o.guards.every(a => a.gone || a.dead || flat(a.p, H.p) > 40 && W.ai.civs.hidden(a.p)) || o.away > 12) { rest(o); o.away = 0; } } else o.away = 0;
    const on = o.awake && !mission && (df < NOTICE && o.dy < 16 || angry(o)); if (on && P.engaged !== o && !P.engaged && X.idle('post')) { P.engaged = o; o.told = true; o.mark.known = true; X.goal('The Choir drinks the light of '+o.name+'.', { p: o.mark.p }); if (!o.seen) { o.seen = true; X.say(o.site.words.see, .6); } } else if (P.engaged === o && (mission || df > NOTICE+26 && !angry(o))) let_(o);
    // a fight that goes on with somebody at the back is a fight with somebody at the bell
    if (o.hot && !o.rung) { if (!angry(o)) o.hot = 0; else if (W.time-o.hot > SHOUT && o.guards.some(a => !a.dead && !a.gone && a.mode === 'fight' && dist(a.p, H.p) > 3.4)) ring(o); }
  }
  // his hand on the lock: a moment when they are down, longer when they have not noticed him
  function lock(o, mission) {
    if (!mission && o.df < 2.3 && o.dy < 1.6 && H.hp > 0 && !angry(o) && H.grounded) { const left = alive(o); tmp[0] = o.p[0]; tmp[1] = o.p[1]+1.7; tmp[2] = o.p[2]; if (X.hold(o, tmp, 'Open the still', left ? 1.9 : .8, X.dt)) open(o, o.heard ? 'loud' : 'quiet'); } else o.held = 0;
    if (!o.awake) return; if (alive(o)) o.clear = false; else if (!o.clear) { o.clear = true; if (P.engaged === o) X.goal('Nobody left to stop you. Open the still.', { p: o.mark.p }); }
  }
  // the plates and the cords
  function plates(o) {
    const s = o.open ? smooth(0, .9, o.turn)*(1+.12*Math.exp(-o.turn*2.2)*Math.sin(o.turn*9)) : .07*smooth(0, 1, o.held)+(.012+.02*(o.hot ? 1 : 0))*Math.sin((W.beat?.phase ?? 0)*6.283); if (Math.abs(s-o.splay) > 1e-4) { o.splay = s; for (let i = 0; i < FINS; i++) { o.fins[i].v[0] = s*1.18; K.turn(o.fins[i]); } }
    o.item.mood = o.warm; o.item.power = o.open ? 1.1 : o.hot ? 1.5 : 1; const c = hung.state, i = o.n*4; c[i] = o.open ? 0 : o.hot ? 1.9 : 1; if (o.open && o.turn < 4) c[i] = 1; c[i+1] = o.open ? 1 : 0; c[i+2] = o.open ? o.turn*23 : 0; c[i+3] = 1;
  }
  P.update = () => {
    const mission = X.mission(); C.slow -= X.dt; const tick = C.slow < 0; if (tick) C.slow = .25; let near = list[0];
    for (let i = 0; i < list.length; i++) { const o = list[i]; measure(o); if (o.d < near.d) near = o; shine(o); run(o, tick); if (o.open) after(o, tick); else { if (tick) think(o, mission); if (o.next < o.last) place(o); lock(o, mission); } plates(o); }
    if (tick && !mission) rouse();
    P.near = near; P.nd = near.d;
  };
  P.draw = vp => { for (const o of list) { if (o.d > 330) continue; K.solid(vp, o.item); if (o.things) K.solid(vp, o.things); o.trick?.draw?.(vp); } };
  function lamp(o) { const e = W.cam.p, p = o.top, x = p[0]-e[0], y = p[1]-e[1], z = p[2]-e[2], d = Math.sqrt(x*x+y*y+z*z); if (d > 360) return; const c = o.warm > .5 ? AMBER : CORAL, a = o.open ? .5 : (.35+.75*Math.exp(-3.2*(W.beat?.phase ?? 0)))*(o.hot ? 1.6 : 1); { const i_ = K.dot(), a_ = a*.55; DOT[i_] = p[0]; DOT[i_+1] = p[1]-.9; DOT[i_+2] = p[2]; DOT[i_+3] = 2.6+d*.008; DOT[i_+4] = c[0]*a_; DOT[i_+5] = c[1]*a_; DOT[i_+6] = c[2]*a_; DOT[i_+7] = 0; } if (o.held > 0) X.dial(tmp, o.held); o.trick?.glow?.(); }
  P.glow = () => { P.bulbs = false; for (let i = 0; i < list.length; i++) { if (list[i].open) P.bulbs = true; lamp(list[i]); } };
  P.cleared = () => list.filter(o => o.open).length;
  return P;
}
