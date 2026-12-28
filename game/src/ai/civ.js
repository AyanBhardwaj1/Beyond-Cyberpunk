// The people of the ward: they walk, shelter, watch the sky, run from fights and come back to say thank you.
import { wrap } from '../engine/math.js';
import { hypot, TYPE } from './tune.js';
const MOST = 9, NEAR = 22, FAR = 66, GONE = 92;
const CLOTHES = {
  skin: [[.60, .40, .30], [.50, .31, .21], [.40, .215, .135], [.29, .15, .09], [.17, .085, .052], [.54, .35, .23]],
  hair: [[.012, .010, .010], [.03, .018, .012], [.06, .032, .018], [.13, .052, .022], [.30, .29, .28], [.02, .02, .03]],
  top: [[.050, .075, .140], [.085, .115, .070], [.120, .030, .045], [.030, .120, .125], [.150, .150, .155], [.300, .270, .210], [.028, .028, .032], [.190, .140, .055], [.085, .060, .130]],
  bottom: [[.060, .058, .066], [.035, .045, .080], [.090, .075, .058], [.022, .022, .026], [.110, .110, .110]],
  shoes: [[.075, .055, .045], [.020, .020, .020], [.260, .250, .230], [.100, .035, .030]],
  accent: [[.420, .300, .120], [.060, .230, .260], [.330, .300, .260], [.120, .180, .070], [.240, .060, .100], [.050, .050, .060]]
};
export function createCivs(X) {
  const { W, nav, walk, rand, say, brain } = X, T = TYPE.civilian, list = [], city = W.city, q = [0, 0, 0], flat = (a, b) => hypot(a[0]-b[0], a[2]-b[2]), pick = l => l[Math.floor(rand()*l.length)];
  const C = { list, most: MOST, spawnT: 0, thankT: 0, danger: null, dangerR: 0 }, stops = city.points.patrols.flat();
  C.setup = a => { const n = a.n; n.scared = 0; n.doing = 'idle'; n.doT = 0; n.plan = ''; n.planT = 0; n.thank = false; n.scared0 = 0; C.dress(a); };
  // everybody owns different clothes. look: { skin, hair, top, bottom, shoes, accent } in linear light, for whoever wants to choose. No coral: that belongs to the Choir
  C.dress = (a, look = null) => { const F = W.figures, names = F?.defs?.[a.figure]?.palette; if (!names || !F.palette || !a.body) return; F.palette(a); a.look = look ?? Object.fromEntries(Object.entries(CLOTHES).map(([k, l]) => [k, pick(l)])); names.forEach((m, i) => { const c = a.look[m.tint]; if (c) for (let k = 0; k < 3; k++) a.pal[i*4+k] = c[k]; }); };
  const spot = (r0, r1, from, y) => { for (let k = 0; k < 10; k++) { const p = pick(stops), d = flat(p, from); if (d > r0 && d < r1 && Math.abs(p[1]-y) < 16) return p; } return null; };
  function plan(a) { // what next
    const n = a.n, r = rand(); n.planT = 0; n.doing = 'idle'; n.sat = false; n.wall = n.spot = null; a.m.face = null; if (r < .60) { const p = spot(12, 58, a.p, a.p[1]); if (p) { n.plan = 'walk'; const o = nav.around(p, 0, 2.4, rand, walk.node(a)); const g = o >= 0 ? nav.pos(o) : p; walk.go(a, g[0], g[1], g[2], T.walk*(.85+(n.seed%10)*.035), .8); return; } }
    if (r < .84) { for (let i = 0; i < 9; i++) { const c = nav.around(a.p, 2, 20, rand, walk.node(a)); if (c >= 0 && nav.sheltered(c)) { n.plan = 'shelter'; const g = nav.pos(c); walk.go(a, g[0], g[1], g[2], T.walk*1.25, .5); n.stay = 9+rand()*14; return; } } }
    n.plan = 'stand'; n.stay = 3+rand()*6; walk.stop(a); n.doing = rand() < .4 ? 'rain' : 'look';
  }
  const scare = (a, p, secs) => { const n = a.n; if (n.plan === 'captive' || a.scripted) return; if (n.scared <= 0) { n.startle = 1; if (rand() < .5) say(a, 'civ_flee', 1); n.plan = 'flee'; n.goT = 0; run(a, p); crowd('scatter', a.p); } n.scared = Math.max(n.scared, secs); n.from = p; };
  const run = (a, p) => { let best = null, bs = -1e9; for (let i = 0; i < 8; i++) { const c = nav.around(a.p, 14, 34, rand, walk.node(a)); if (c < 0) continue; q[0] = nav.x(c); q[1] = nav.y(c); q[2] = nav.z(c); const v = flat(q, p)-flat(q, a.p)*.3+(nav.sheltered(c) ? 6 : 0); if (v > bs) { bs = v; best = nav.pos(c); } } if (best && bs > flat(a.p, p)*.6) { a.m.face = null; walk.go(a, best[0], best[1], best[2], T.run*(.9+(a.n.seed%10)*.02), .8); } else { walk.stop(a); a.n.plan = 'cower'; } };
  C.noise = (p, loud) => { if (loud < .55) return; for (const a of list) if (!a.dead && flat(a.p, p) < 9*loud+2) { a.n.startle = Math.max(a.n.startle, .8); brain.look(a, p, 1.5); } };
  C.thank = p => { let best = null, bd = 34; for (const a of list) { if (a.dead || a.scripted || a.n.plan === 'captive' || a.n.thank) continue; const d = flat(a.p, p); if (d < bd) { bd = d; best = a; } } if (best) { best.n.thank = true; best.n.plan = 'thank'; best.n.scared = 0; best.n.goT = 0; best.n.key = 'civ_thanks'; } };
  C.free = a => { a.n.plan = 'thank'; a.n.thank = true; a.n.key = 'civ_free'; a.n.goT = 0; a.n.doing = 'idle'; a.mode = 'calm'; if (!list.includes(a)) list.push(a); };
  // for the sound of the street: one event for everybody who does the same thing in the same quarter of a second
  const mood = { scatter: null, thank: null }, crowd = (kind, p) => { const m = mood[kind] ??= { kind, p: [...p], n: 0 }; m.n++; };
  // other modules lend and borrow people. adopt: from now on this one lives by my rules (from: running away from that point). release: hands off, yours again
  C.adopt = (a, from = null) => { a.scripted = false; a.mode = 'calm'; if (!list.includes(a)) list.push(a); a.n.plan = ''; a.n.scared = 0; if (from) scare(a, [...from], 7); else plan(a); };
  C.release = a => { const i = list.indexOf(a); if (i >= 0) list.splice(i, 1); walk.stop(a); a.scripted = true; a.n.scared = 0; a.n.plan = ''; a.n.doing = 'idle'; a.m.face = null; return a; };
  // decisions, a few times a second
  C.think = (a, dt) => {
    const n = a.n, H = W.hero, dh = hypot(H.p[0]-a.p[0], H.p[1]-a.p[1], H.p[2]-a.p[2]); if (n.plan === 'captive' || a.act) return; n.planT += dt; const F = X.fight.list;
    for (const f of F) if (flat(f.p, a.p) < 15) { scare(a, f.p, 7); break; }
    if (n.scared > 0) { n.scared -= dt; if (n.plan === 'flee') { n.goT += dt; if (walk.done(a)) { if (n.from && flat(a.p, n.from) < 13 && n.goT < 14) run(a, n.from); else n.plan = 'cower'; } } if (n.plan === 'cower') { n.doing = 'cower'; if (n.from) a.m.face = Math.atan2(a.p[0]-n.from[0], a.p[2]-n.from[2]); } if (n.scared <= 0) { n.doing = 'idle'; plan(a); } return; }
    if (n.plan === 'thank') { n.goT += dt; const d = flat(a.p, H.p); if (n.doing !== 'thanks') { if (!H.grounded || Math.abs(H.p[1]-a.p[1]) > 2.5 || n.goT > 16) { if (n.goT > 16) plan(a); else if (walk.done(a) === false && d < 6) walk.stop(a); brain.look(a, H.p, .5); return; } if (d > 2.6) { a.m.face = null; walk.go(a, H.p[0], H.p[1], H.p[2], T.run*.62, 2.1); return; } walk.stop(a); n.doing = 'thanks'; n.doT = 0; say(a, n.key, 2); crowd('thank', a.p); } a.m.face = Math.atan2(H.p[0]-a.p[0], H.p[2]-a.p[2]); q[0] = H.p[0]; q[1] = H.p[1]+1.5; q[2] = H.p[2]; brain.look(a, q, .4); if (n.doT > 3.4) plan(a); return; }
    // the hero flies over: stop and look up
    if (n.plan !== 'watch' && dh < 46 && !H.grounded && H.p[1]-a.p[1] > 5 && hypot(H.v[0], H.v[2]) > 6 && n.watched !== 1 && rand() < .5) { n.watched = 1; n.plan = 'watch'; n.stay = 3.2+rand()*2.5; n.planT = 0; walk.stop(a); if (rand() < .5) say(a, 'civ_watch', 0); }
    if (n.plan === 'watch') { n.doing = rand() < .5 && n.planT < .3 ? 'look' : n.seed > 45 ? 'watch' : 'look'; q[0] = H.p[0]; q[1] = H.p[1]+1; q[2] = H.p[2]; brain.look(a, q, .5); const y = Math.atan2(H.p[0]-a.p[0], H.p[2]-a.p[2]); if (Math.abs(wrap(y-a.yaw)) > .5) a.m.face = y; if (n.planT > n.stay || dh > 70) { n.doing = 'idle'; plan(a); } return; }
    if (dh > 60) n.watched = 0; else if (dh < 4 && H.grounded) { q[0] = H.p[0]; q[1] = H.p[1]+1.5; q[2] = H.p[2]; brain.look(a, q, .5); if (!n.greeted && !(H.crouch)) { n.greeted = true; n.watched = 1; if (rand() < .6) say(a, 'civ_watch', 0); } }
    const b = city.blockAt(a.p); if (b && b.power < .25) { if (!n.inDark) { n.inDark = true; n.startle = .7; n.wary = 12; say(a, 'civ_dark', 0); a.m.speed *= .7; } } else n.inDark = false;
    for (const g of brain.groups) if (!g.asleep && g.near < 90) for (const o of g.list) if (!o.dead && flat(o.p, a.p) < 4.5) { brain.look(a, o.p, .4); n.wary = 2; if (walk.done(a)) plan(a); else a.m.speed = T.wary*1.2; }      // give the Choir room
    if (n.plan === 'walk') { if (walk.done(a)) plan(a); else if (rand() < dt*.012) say(a, 'civ_walk', 0); } else if (n.plan === 'shelter') { if (walk.done(a)) { if (!n.sat) { n.sat = true; const w = brain.wallNear(a); if (w && flat(w.p, a.p) < 4) { n.wall = w.yaw; n.spot = w.p; walk.go(a, w.p[0], w.p[1], w.p[2], T.walk, .2); return; } } if (n.wall !== null) a.m.face = n.wall; if (n.doing !== 'shelter' && n.doing !== 'sit') { n.doing = n.wall !== null && n.seed%5 < 2 ? 'sit' : 'shelter'; n.planT = 0; } if (n.planT > n.stay) plan(a); } } else if (n.planT > (n.stay ?? 0)) plan(a);
  };
  // keep a few people around the hero, always arriving and leaving out of sight. Only when src/folk is not there to fill the street
  C.update = dt => {
    for (const a of list) a.n.doT += dt; for (const k in mood) if (mood[k]) { W.emit('crowd', mood[k]); mood[k] = null; } if ((C.spawnT -= dt) > 0) return; C.spawnT = .4; const H = W.hero;
    for (let i = list.length-1; i >= 0; i--) { const a = list[i], d = flat(a.p, H.p); if (a.n.plan !== 'captive' && !a.scripted && (d > GONE || (d > FAR && walk.unseen(a)) || a.m.fails > 5)) { if (d < FAR && !walk.unseen(a)) continue; list.splice(i, 1); X.remove(a); } }
    if (W.folk?.people?.length || list.length >= C.most || X.fight.list.length || !X.room(3)) return; const p = spot(NEAR, FAR-6, H.p, H.p[1]); if (!p || (flat(p, H.p) < 45 && !hidden(p))) return; for (const b of W.actors) if (b !== H && flat(b.p, p) < 5) return; const a = X.spawn('civilian', p, { yaw: rand()*6.283 }); plan(a);
  };
  const hidden = p => { const c = W.cam, x = p[0]-c.p[0], z = p[2]-c.p[2]; if ((x*c.dir[0]+z*c.dir[2])/(hypot(x, z) || 1) < .3) return true; q[0] = p[0]; q[1] = p[1]+1.2; q[2] = p[2]; return !city.solid.clear(c.p, q); };
  C.hidden = hidden; return C;
}
