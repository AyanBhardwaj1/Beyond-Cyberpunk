// What there is to do, and where. A place is a list of things that stand there, residents who belong there and spots that passers-by can use.
//   place: { id, p, r, things: [{ thing, p, yaw, size }], folk: [resident], spots: [spot], groups: [group], queues: [queue] }
//   act:   { c: clip, s: [shortest, longest], L, R, B: arm layers, hold: { L, R, M } }
// Halyard Market is laid out by hand. Everywhere else is made from what the street has: benches, stalls, machines, awnings, lampposts, open corners.
import { rng } from '../engine/math.js';
const { sin, cos, PI, atan2 } = Math, act = (c, a, b, more) => ({ c, s: [a, b], ...more }), hold = (R, L = null, M = null) => ({ hold: { R, L, M } });
export const ACTS = {
  sell: [act('sort', 6, 13), act('akimbo', 4, 8), act('shout', 5, 9, { call: 'sell' }), act('folded', 4, 9), act('sort', 5, 9), act('stand', 3, 5)],
  buy: [act('pick', 7, 14), act('stand', 2, 4), act('pick', 6, 10), act('listen', 3, 5), act('stand', 3, 5, { R: 'phone', ...hold('phone') })],
  idle: [act('stand', 4, 9), act('pockets', 5, 10), act('folded', 5, 10), act('stand', 6, 12, { R: 'phone', ...hold('phone') }), act('wait', 5, 9)],
  shelter: [act('hug', 6, 12), act('pockets', 5, 10), act('folded', 5, 10), act('stand', 6, 14, { R: 'phone', ...hold('phone') })],
  phone: [act('stand', 12, 26, { R: 'phone', ...hold('phone') }), act('pockets', 4, 8)],
  cook: [act('stir', 8, 16, hold('ladle')), act('stand', 2, 3), act('stir', 8, 14, hold('ladle')), act('serve', 4, 5)], steam: [act('steam', 8, 14), act('sort', 5, 8), act('folded', 3, 6), act('serve', 4, 5)],
  eat: [act('eat', 9, 18, hold('sticks', 'bowl')), act('stand', 3, 5, { ...hold(null, 'bowl') })], sip: [act('stand', 7, 12, { R: 'cup', ...hold('cup') }), act('listen', 3, 6)],
  sitEat: [act('sitEat', 9, 20, hold('sticks', 'bowl')), act('sitTalk', 4, 7), act('sitEat', 8, 14, hold('sticks', 'bowl')), act('sit', 3, 6)], sit: [act('sit', 6, 14), act('sitTalk', 4, 8), act('sit', 8, 12, { R: 'cup', ...hold('cup') })], cards: [act('sitCards', 8, 24, hold(null, 'cards')), act('sitCards', 8, 16, hold(null, 'cards'))],
  nap: [act('sitNap', 40, 90)], read: [act('sitRead', 20, 45, hold(null, null, 'news')), act('sit', 4, 9)], bench: [act('sit', 8, 18), act('sit', 9, 16, { R: 'phone', ...hold('phone') }), act('sitTalk', 3, 6)], ground: [act('sitGround', 30, 80)],
  lean: [act('lean', 12, 26), act('lean', 8, 14, { R: 'phone', ...hold('phone') })], fix: [act('fix', 14, 30), act('wait', 3, 5)], listen: [act('listen', 5, 9), act('stand', 4, 8), act('pockets', 5, 9), act('stand', 4, 7, { B: 'clap' })], warm: [act('hug', 5, 10), act('serve', 5, 9), act('folded', 5, 10), act('pockets', 4, 8)],
  dance: [act('dance', 14, 30)], play: [act('play', 60, 120, hold(null, null, 'squeezebox'))]
};
const away = (p, yaw, x, z) => [p[0]+x*cos(yaw)+z*sin(yaw), p[1], p[2]-x*sin(yaw)+z*cos(yaw)], facing = (p, q) => atan2(q[0]-p[0], q[2]-p[2]);
const builder = (id, p, r) => { const P = { id, p, r, things: [], folk: [], spots: [], groups: [], queues: [], seen: false, on: false, known: false, arrive: false, seed: null, late: null, stand: null, moved: 0, dropped: 0 };      // every field a place will ever have
  P.put = (thing, q, yaw = 0, more) => { P.things.push({ thing, p: q, yaw, ...more }); return P; };
  P.man = (role, q, yaw, acts, more) => { const f = { role, p: q, yaw, acts, ...more }; P.folk.push(f); return f; };
  P.spot = (q, yaw, acts, stay, more) => { const s = { p: q, yaw, acts, stay, place: P, user: null, ...more }; P.spots.push(s); return s; };
  // people around a middle point. fixed: how many of them live here, the rest are open to whoever comes by
  P.ring = (q, n, rad, fixed, role = 'any', { seat = false, acts = null, turn = 0, stay = [14, 40], gap = 0, thing = null, roof = false } = {}) => { const g = { p: q, members: [], speaker: null, t: 0, seat }; P.groups.push(g); for (let i = 0; i < n; i++) { const a = turn+(gap ? (i-(n-1)/2)*gap : i/n*PI*2), s = away(q, a, 0, rad), yaw = a+PI; if (thing) P.put(thing, s, a); if (i < fixed) P.man(typeof role === 'string' ? role : role[i%role.length], s, yaw, acts?.[i%acts.length] ?? null, { group: g, seat, roof }); else P.spot(s, yaw, acts?.[i%acts.length] ?? null, stay, { group: g, seat, roof }); } return g; };
  P.stall = (q, yaw, goods, { name = null, buyers = 3, trade = 'vendor' } = {}) => { const v = P.man(trade, away(q, yaw, (goods%3-1)*.55, -.98), yaw, ACTS.sell, { name, stall: true, roof: true, front: [] }); for (const x of [[-1.05, 0, 1.05], [-.5, .6], [.1]][3-buyers]) v.front.push(P.spot(away(q, yaw, x, 1.22), yaw+PI, ACTS.buy, [9, 22], { vendor: v, roof: true })); return v; };
  return P; };

export function market() {      // block 9: two rows of stalls with an aisle between them, a roofed hall on the north side
  const y = 0, at = (x, z) => [x, y, z], P = builder('market', at(46, -135), 42), S = [[31, -136, .1], [36.5, -135, -.1], [42, -136.2, .05], [47.5, -135.2, PI], [53, -136.2, PI+.1], [31.5, -127, PI], [37, -126, PI-.1], [43.5, -127.2, .1], [49, -126.2, 0], [54.6, -127, PI/2], [60.5, -134, PI/2], [30, -120.8, PI], [40, -120.8, PI], [50, -120.8, PI]];
  const NAMES = { 1: 'odile', 6: 'marek', 9: 'sunniva' }, TRADE = ['vendor', 'vendor', 'old', 'docker', 'vendor', 'vendor', 'vendor', 'docker', 'vendor', 'vendor', 'old', 'vendor', 'vendor', 'docker']; S.forEach(([x, z, a], i) => P.stall(at(x, z), a, i, { name: NAMES[i] ?? null, trade: TRADE[i], buyers: 3-(i%5 === 2 ? 1 : 0) }));
  // the kitchen in the hall: a wok, a steamer, a queue that moves, tables
  P.put('brazier', at(36.5, -146.95), 0, { smoke: 'wok' }).put('wok', [36.5, .60, -146.95], .3).put('brazier', at(37.7, -146.95), 1, { smoke: 'steam' }).put('steamer', [37.7, .60, -146.95], 0).put('table', at(35.2, -147.3), .4).put('bowls', [35.12, .66, -147.35], .6);
  const cook = P.man('cook', at(36.5, -147.50), 0, ACTS.cook, { name: 'bao', roof: true }); P.man('cook', at(37.75, -147.50), 0, ACTS.steam, { roof: true });
  P.queues.push({ line: [0, 1, 2, 3, 4, 5].map(i => at(36.7+(i > 2 ? (i-2)*.25 : 0), -145.95+i*.80)), yaw: PI, users: [], start: 5, serve: [5, 9], t: 6, cook, roof: true, place: P });
  const table = (x, z, n, fixed, acts, o = {}) => { P.put('table', at(x, z), x); return P.ring(at(x, z), n, .78, fixed, o.role ?? 'any', { seat: true, acts, thing: 'stool', turn: o.turn ?? .5, stay: [30, 80], roof: true }); };
  table(42.0, -146.9, 4, 3, [ACTS.sitEat]); table(39.6, -143.9, 4, 2, [ACTS.sitEat, ACTS.sit], { turn: 1.1 }); table(45.2, -144.0, 4, 4, [ACTS.cards], { role: ['old', 'any', 'old', 'docker'] }); table(45.6, -148.4, 3, 2, [ACTS.sit, ACTS.read, ACTS.nap], { role: 'old' });
  P.spot(at(46.6, -142.95), facing([46.6, 0, -142.95], [45.2, 0, -144]), ACTS.listen, [15, 40], { roof: true }); P.spot(at(44.0, -142.7), facing([44, 0, -142.7], [45.2, 0, -144]), ACTS.listen, [15, 40], { roof: true });
  P.folk.push({ role: 'server', p: at(39, -146), yaw: 0, kind: 'rounds', roof: true, way: [[37.2, -146.0, PI], [41.1, -145.7, 2.2], [40.6, -144.9, -2.4], [44.1, -147.1, 2.3], [37.2, -146.0, PI], [44.2, -145.1, .9]].map(([x, z, a]) => ({ p: at(x, z), yaw: a })), tray: true });
  // music under the lanterns
  P.busker = P.man('busker', at(53.0, -148.3), facing([53, 0, -148.3], [50.4, 0, -144.8]), ACTS.play, { roof: true, busker: true, name: 'lio' }); P.put('coins', at(52.3, -147.3), .7);
  P.folk.push({ role: 'dancer', p: at(50.5, -145.3), yaw: 0, kind: 'pair', roof: true, mate: 1 }, { role: 'dancer', p: at(50.5, -145.3), yaw: PI, kind: 'pair', roof: true, mate: 0 }); P.man('child', at(48.9, -146.2), 1.4, ACTS.dance, { roof: true }); P.man('any', at(51.9, -144.0), -2.6, ACTS.dance, { roof: true });
  for (const [x, z, f] of [[49.2, -143.2, 1], [50.4, -142.7, 0], [52.9, -143.1, 1], [53.7, -145.2, 0], [48.3, -147.6, 1], [48.0, -144.6, 0]]) f ? P.man('any', at(x, z), facing([x, 0, z], [51.8, 0, -146.8]), ACTS.listen, { roof: true, music: true }) : P.spot(at(x, z), facing([x, 0, z], [51.8, 0, -146.8]), ACTS.listen, [12, 40], { roof: true, music: true });
  // out in the rain
  P.ring(at(40.2, -131.5), 3, .72, 2, 'any', { turn: .4 }); P.ring(at(52.0, -130.4), 4, .80, 3, 'any', { turn: 1 }); P.ring(at(63.2, -138.4), 3, .72, 2, 'docker', { turn: 2 }); P.ring(at(34.6, -123.6), 2, .62, 2, ['old', 'old'], { turn: .9 }); P.ring(at(46.0, -123.7), 3, .74, 2, 'any', { turn: 2.2 }); P.ring(at(68.0, -132.0), 3, .72, 1, 'any', { turn: .2 });
  P.put('brazier', at(57.8, -130.6), .6, { smoke: 'fire' }); P.ring(at(57.8, -130.6), 5, .92, 3, ['docker', 'any', 'old'], { turn: .3, acts: [ACTS.warm] });
  P.put('ladder', at(47.6, -131.7), 2.2); P.man('fitter', away(at(47.6, -131.7), 2.2, 0, -.02).map((v, i) => i === 1 ? .90 : v), 2.2+PI, ACTS.fix, { name: 'ferro', high: true, still: true });
  P.folk.push({ role: 'sweeper', p: at(44.5, -133.2), yaw: 0, kind: 'sweep', name: 'yusra', way: [[33, -131.6], [38, -133.0], [44.5, -133.2], [50, -132.4], [56, -132.6], [51, -128.9], [44.5, -129.6], [36.5, -129.6]].map(([x, z]) => at(x, z)) });
  // two children around the tree, somebody who should be watching them
  for (let i = 0; i < 2; i++) P.folk.push({ role: i ? 'small' : 'child', p: at(60+3*sin(i), -124+3*cos(i)), yaw: 0, kind: 'kids', mid: at(60, -124), rad: 2.85, lead: i, name: i ? null : 'pim' }); P.man('any', at(56.6, -122.6), facing([56.6, 0, -122.6], [60, 0, -124]), ACTS.idle);
  return P;
}
// Places are laid out by pattern (a ring, a bench, an awning), so somebody can end up inside a lamp base, a crate or a counter, or beyond an edge. Before a place opens for the first time everyone in it is checked against the solid world:
// who stands badly moves to the nearest free spot within 1.2 m, and a seat or a spot without one is given up. People with a name always stay
export const stands = (solid, p, seat) => { const g = solid.ground(p[0], p[1]+1.4, p[2], 2.6), up = g ? g.p[1]-p[1] : -9; if (up < -.2 || up > (seat ? .52 : .2)) return false; if (seat) return true; const q = [p[0], p[1]+.16, p[2]]; solid.push(q, .2, 1.45); return (q[0]-p[0])**2+(q[2]-p[2])**2 < .0036; };
export function fit(P, solid) {
  const drop = new Set(), all = [...P.folk, ...P.spots].filter(d => !d.high && d.kind !== 'pair' && d.kind !== 'kids'); P.moved = 0;
  const settle = (p, seat, d) => { if (stands(solid, p, seat)) return true; if (!seat) for (let k = 1; k <= 6; k++) for (let a = 0; a < 12; a++) { const q = [p[0]+sin(a*.5236)*k*.2, p[1], p[2]+cos(a*.5236)*k*.2]; if (!stands(solid, q, false) || d && all.some(o => o !== d && !drop.has(o) && (o.p[0]-q[0])**2+(o.p[2]-q[2])**2 < .3)) continue; p[0] = q[0]; p[2] = q[2]; P.moved++; if (d?.group) d.yaw = facing(q, d.group.p); return true; } return false; };
  for (const d of all) { if (d.way) for (const w of d.way) settle(w.p ?? w, false, null); if (!settle(d.p, !!d.seat, d) && !d.name) drop.add(d); }
  if (drop.size) { P.folk = P.folk.filter(d => !drop.has(d)); P.spots = P.spots.filter(d => !drop.has(d)); for (const d of P.folk) if (d.front) d.front = d.front.filter(s => !drop.has(s)); } P.dropped = drop.size; return P;
}
// where a post of the Choir stood and its light is back (W.world.posts): the neighbours come out and stay out
export function square(o, nav, solid) {
  const P = builder('post '+o.id, [...o.p], 11), r = rng(911+o.id.length*37+Math.round(o.p[0])), mid = nav.node([o.p[0], o.p[1]+.3, o.p[2]], 3, 2), taken = [], land = o.site?.landing, onto = q => land?.x && q[0] > land.x[0]+.7 && q[0] < land.x[1]-.7 && q[2] > land.z[0]+.7 && q[2] < land.z[1]-.7,
    // first where there is plenty of room, then also on a narrow landing or a quay
    find = (r0, r1, room) => { for (let k = 0; k < 110; k++) { const tight = k >= 50, a = r()*6.283, d = r0+r()*((tight && land ? 12 : r1)-r0), q = [o.p[0]+sin(a)*d, o.p[1]+.3, o.p[2]+cos(a)*d], n = nav.node(q, 1, 1.6); if (n < 0 || nav.open(n) < (tight ? 5 : 7) || !(tight && onto(nav.pos(n))) && mid >= 0 && !nav.line(mid, n)) continue; if (tight) room = Math.min(room, .9); const p = nav.pos(n); if (taken.some(t => (t[0]-p[0])**2+(t[2]-p[2])**2 < (t[3]+room)**2)) continue; taken.push([...p, room]); return p; } return null; };
  taken.push([...o.p, 1.4]); let c = find(3.5, 8.5, 1.5); if (c) P.ring(c, 4, .80, 3, ['any', 'old', 'any'], { turn: r()*6 }); c = find(3.5, 9.5, 1.4); if (c) P.ring(c, 3, .72, 2, 'any', { turn: r()*6 });
  const narrow = land?.x && Math.min(land.x[1]-land.x[0], land.z[1]-land.z[0]) < 6; c = narrow ? null : find(4, 9.5, 1.5); if (c) { P.put('table', c, r()*6); P.ring(c, 3, .78, 2, ['old', 'any'], { seat: true, thing: 'stool', turn: r()*6, acts: [ACTS.sit, ACTS.cards] }); } c = narrow ? null : find(3.2, 7, 1.3); if (c) P.folk.push({ role: 'dancer', p: c, yaw: 0, kind: 'pair', mate: 1 }, { role: 'dancer', p: c, yaw: PI, kind: 'pair', mate: 0 });
  for (const role of ['child', 'any']) { c = find(3.2, 8, .8); if (c) P.man(role, c, facing(c, o.p), role === 'child' ? ACTS.dance : ACTS.listen, { music: true }); } // a ring laid out on a narrow landing can reach over its edge: whoever has no ground, or none a step behind them, comes in towards the middle
  if (solid) { const cx = land?.x ? (land.x[0]+land.x[1])/2 : o.p[0], firm = (x, y, z) => { const g = solid.ground(x, y+.5, z, 1); return !!g && Math.abs(g.p[1]-y) < .3; }, ok = p => firm(p[0], p[1], p[2]) && firm(p[0]+.25, p[1], p[2]) && firm(p[0]-.25, p[1], p[2]) && firm(p[0], p[1], p[2]+.25) && firm(p[0], p[1], p[2]-.25);
    for (const d of P.folk) { if (ok(d.p)) continue; const q = [...d.p], tx = cx-q[0], tz = land?.x ? 0 : o.p[2]-q[2], l = Math.sqrt(tx*tx+tz*tz) || 1; for (let k = 0; k < 12 && !ok(q); k++) { q[0] += tx/l*.2; q[2] += tz/l*.2; } d.p = q; } }
  return P;
}
// a food cart of src/life (W.life.carts.stalls): its cook is drawn there, the customers on the three stools are ours
export function cart(s) {
  const p = [s.x, s.y+.03, s.z], P = builder('cart '+s.id, [s.x, s.y, s.z], 4), k = s.id%3, X = [-.55, 0, .55]; P.man(['any', 'courier', 'docker', 'old', 'any'][s.id%5], away(p, s.yaw, X[k], .93), s.yaw+PI, ACTS.sitEat, { seat: true, roof: true });
  for (let i = 0; i < 3; i++) if (i !== k) P.spot(away(p, s.yaw, X[i], .93), s.yaw+PI, ACTS.sitEat, [25, 70], { seat: true, roof: true }); return P;
}
// ---- everywhere else
export function around(W, streets, done) {      // done: ids of props that already belong to a place
  const H = W.city.header, A = W.city.arrays, prop = A.prop, look = A.propAt, names = H.kitNames, all = [], M = W.city.header.blocks, of = {}; for (let i = 0; i < look.length/4; i++) { const n = names[look[i*4]]; (of[n] ??= []).push(i); }
  const P7 = i => ({ p: [prop[i*7], prop[i*7+1], prop[i*7+2]], yaw: prop[i*7+3] }), inMarket = p => p[0] > 25 && p[0] < 78 && p[2] > -153 && p[2] < -118 && p[1] < 3, street = p => { const s = [p[0], p[1]+.1, p[2]], k = W.ai.nav.node(s, 3, 1.2); return k >= 0 && W.ai.nav.kind(k) === 0 ? k : -1; };
  // residents with a name who live outside the market: the bench or stall that stands nearest to their spot is theirs
  const theirs = new Map(), nearest = (n, x, z) => { let b = -1, d = 1e9; for (const i of of[n] ?? []) { const e = (prop[i*7]-x)**2+(prop[i*7+2]-z)**2; if (e < d) { d = e; b = i; } } return b; };
  const make = (i, n) => {
    const { p, yaw } = P7(i), r = rng(i*7919+13), q = r(), f = away(p, yaw, 0, 1.1); if (inMarket(p) || street(f) < 0) return null; const P = builder(n+i, p, 5);
    const who = theirs.get(i); if (n === 'stall') P.stall(p, yaw, i, { buyers: 2, name: who ?? null });
    else if (n === 'bench') { const z = .05; if (who) { P.man('any', away(p, yaw, -.35, z), yaw, ACTS.sit, { seat: true, still: true, name: who }); P.spot(away(p, yaw, .42, z), yaw, ACTS.bench, [25, 70], { seat: true }); } else if (q < .30) { P.man('old', away(p, yaw, -.35, z), yaw, q < .14 ? ACTS.nap : ACTS.read, { seat: true, still: true }); P.spot(away(p, yaw, .42, z), yaw, ACTS.bench, [25, 70], { seat: true }); } else for (const x of [-.42, .42]) P.spot(away(p, yaw, x, z), yaw, ACTS.bench, [20, 70], { seat: true }); }
    else if (n === 'vending') P.spot(away(p, yaw, .1, 1.0), yaw+PI, [act('pick', 5, 9), act('stand', 3, 6, { R: 'phone', ...hold('phone') }), act('stand', 4, 7, { R: 'cup', ...hold('cup') })], [8, 18]);
    else if (n === 'awning') { if (q > .42) return null; const s = away(p, yaw, (r()-.5)*1.2, .55); if (street(s) < 0) return null; if (q < .10) P.man('any', s, yaw, r() < .5 ? ACTS.lean : ACTS.shelter, { roof: true }); else if (q < .30) P.spot(s, yaw, ACTS.shelter, [15, 45], { roof: true }); else { const g = away(p, yaw, 0, 1.0); if (street(g) < 0) return null; P.ring(g, 3, .70, 1, 'any', { turn: r()*6 }); } }
    else if (n === 'lamppost') { if (q > .10) return null; const s = away(p, yaw, 0, .95); if (street(s) < 0) return null; P.put('ladder', s, yaw); P.man('fitter', away(s, yaw, 0, -.02).map((v, k) => k === 1 ? v+.90 : v), yaw+PI, ACTS.fix, { high: true, still: true }); }
    else if (n === 'treebed') { const s = away(p, r()*6.28, 0, 3.0); if (street(s) < 0) return null; P.ring(s, 3, .74, q < .5 ? 2 : 0, q < .2 ? 'old' : 'any', { turn: r()*6 }); }
    return P.folk.length+P.spots.length ? P : null;
  };
  for (const n of ['stall', 'bench', 'vending', 'awning', 'lamppost', 'treebed']) for (const i of of[n] ?? []) all.push({ i, n, p: P7(i).p, place: undefined });
  return { all, named: (id, [n, x, z]) => { const i = nearest(n, x, z); if (i < 0) return null; theirs.set(i, id); return P7(i).p; }, make: e => { try { e.place = make(e.i, e.n); } catch (x) { e.place = null; } return e.place; } };
}
