// The fight. Everyone holds a place in a ring round the hero, one or two step in on a beat, the rest circle, feint and close the way out.
import { clamp, wrap, damp } from '../engine/math.js';
import { hypot, TYPE, PACE, AIR } from './tune.js';
import { createAnswer } from './answer.js';
export function createRing(X) {
  const { W, nav, walk, rand, nerve, say, mem } = X, beat = nerve.beat, out = [0, 0, 0], c = [0, 0, 0], q = [0, 0, 0], OPT = { feint: true };
  const F = X.fight = { list: [], t: 0, last: -9, spin: 1, falls: 0, centre: c, hero: -1, tick: 0, flying: false };
  F.told = F.struck = F.shot = F.feinted = -9; F.two = -99; F.front = 0;      // when they last attacked, he last hit somebody close, somebody last threw; the beat of the last double attack; blows in a row that did not come from behind
  const behind = (a, H) => Math.abs(wrap(Math.atan2(a.p[0]-H.p[0], a.p[2]-H.p[2])-H.yaw)) > 1.9, thrown = (a, o) => o.min > 3 && a.figure !== 'choir_lantern';
  W.on('tell', e => { const H = W.hero; if (e.to !== H || e.feint || e.from?.team !== 'choir') return; F.told = W.time; F.front = behind(e.from, H) ? 0 : F.front+1; });
  W.on('hit', e => { const H = W.hero; if (e.from === H && e.to?.team === 'choir' && hypot(e.to.p[0]-H.p[0], e.to.p[2]-H.p[2]) < 3) F.struck = W.time; });
  F.refresh = () => { let n = 0; for (const a of X.choir) if (a.mode === 'fight' && !a.dead && !a.asleep && !a.scripted) F.list[n++] = a; F.list.length = n; };
  // does anybody have him in sight? Somebody who fades from view is lost at once, somebody behind a crate is still followed for a moment
  const kept = () => W.time-mem.t < (W.hero.veil > .4 ? .35 : 1.5);
  const U = F.answer = createAnswer(X, F, c);
  const reach = a => F.list.length < 2 && a.figure === 'choir_lantern' ? 3.1 : TYPE[a.figure].ring+(U.style.ring && a !== U.next ? U.style.ring : 0)+(F.list.length > 5 ? .5 : 0),      // a lantern left alone has nobody to call: it stands and fights
    dist = (a, H) => hypot(a.p[0]-H.p[0], a.p[1]-H.p[1], a.p[2]-H.p[2]), out1 = a => a.act || a.n.lost > 0;
  const PROBES = 24; F.turn = 0;
  F.place = turn => {   // deal out the places: keep everybody in the order they already stand in, so nobody crosses
    const H = W.hero, L = F.list, h = F.hero = nav.node(c, 4, 60), off = H.grounded !== false && nav.node(H.p, 0, .9) < 0; const n = L.length; for (const a of L) a.n.at = Math.atan2(a.p[0]-c[0], a.p[2]-c[2]);
    // whoever is attacking keeps a place too, so the ring does not close up behind them
    L.sort((a, b) => a.n.at-b.n.at); const wide = n < 3 ? 2.0 : 6.283/n; let bs = -1, base = 0, i = 0; for (let k = 0; k < n; k++) { let sx = 0, sz = 0; for (let j = 0; j < n; j++) { const a = L[(j+k)%n], w = out1(a) ? .25 : 1, o = a.n.at-j*wide; sx += Math.sin(o)*w; sz += Math.cos(o)*w; } const f = sx*sx+sz*sz; if (f > bs+.01) { bs = f; base = Math.atan2(sx, sz); i = k; } if (n > 2) break; } if (i) L.push(L.shift()); base += turn; i = 0;
    if (n > 1 && hypot(H.v[0], H.v[2]) > 3.2) { const run = Math.atan2(H.v[0], H.v[2]); let k = 0, bd = 9; for (let j = 0; j < n; j++) { const d = Math.abs(wrap(base+j*wide-run)); if (d < bd) { bd = d; k = j; } } base += wrap(run-(base+k*wide))*.75; }   // somebody is always in the way out
    if (U.front && n < 7) { let o = 9; for (let j = 0; j < n; j++) { const e = wrap(base+j*wide-H.yaw); if (Math.abs(e) < Math.abs(o)) o = e; } if (Math.abs(o) < U.front) base += (o < 0 ? -1 : 1)*(U.front-Math.abs(o)); }      // nobody waits on the line of his long blow, or of his shot
    // where the map does not go every place costs rays: at most PROBES of them a round, the next round goes on with the next person, the others keep the place they had
    let probes = off ? PROBES : 1e9; const first = off ? F.turn%n : 0; if (off) F.turn = first;
    for (let e = 0; e < n; e++) { i = (first+e)%n; const a = L[i], s = a.n, an = base+i*wide, r = (reach(a)+(i%2 ? U.style.step : 0))*(F.flying ? 1.7 : 1); if (a.act) continue; if (probes <= 0) { if (s.ok) continue; } else { s.ok = false; if (off) F.turn = i+1; } for (let k = 0; k < 14 && !s.ok && probes > 0; k++) { probes--; const t = an+(k%7 ? (k%7 & 1 ? 1 : -1)*Math.ceil(k%7/2)*.3 : 0), rr = r*(k > 6 ? .62 : 1); q[0] = c[0]+Math.sin(t)*rr; q[1] = h >= 0 ? nav.y(h) : c[1]; q[2] = c[2]+Math.cos(t)*rr; const m = nav.node(q, 0, 1.4); if (m >= 0 && !off ? h < 0 || nav.line(h, m) : off && walk.floor(H.p, q[0], q[2], c[1])) { s.ok = true; s.slot = t; s.sr = rr; } } if (!s.ok) { s.slot = s.at; s.sr = clamp(hypot(a.p[0]-c[0], a.p[2]-c[2]), 1.8, r); } }      // no room there: hold on where they are
  };
  const shown = a => { const k = W.cam, x = a.p[0]-k.p[0], z = a.p[2]-k.p[2]; return (x*k.dir[0]+z*k.dir[2])/(hypot(x, z) || 1) > .55; };
  const options = a => W.combat?.options?.(a) ?? null;
  function choose(a, d) { const l = options(a); if (!l) return null; let best = null, s = -1e9; for (const o of l) { if (d > o.max+4.2 || (U.up && !U.reaches(o)) || thrown(a, o) && (W.time-F.shot < (U.up ? AIR.darts : PACE.darts) || (F.flying && !U.up) || d < o.min || rand() > (U.up ? AIR.throws : .12))) continue; const v = (d >= o.min && d <= o.max ? 1.4 : 0)+rand()*1.5-(d < o.min ? 1.2 : 0); if (v > s) { s = v; best = o; } } return best; }
  const send = (a, o) => { const n = a.n; n.role = 'go'; n.roleT = 0; n.move = o; n.pair = null; n.set = false; }, fit = a => !a.act && a.n.role !== 'go' && !(a.n.lost > 0) && !(a.n.daze > 0) && !(a.blind > 0) && !(a.stun > 0);
  // two on the same beat from different sides. Only blades: both blows can be parried, so there is always an answer. Not the same blow twice, if another one fits as well
  function second(a, opt, H, L) { const at = Math.atan2(a.p[0]-H.p[0], a.p[2]-H.p[2]); let best = null, bs = -1e9, move = null; for (const b of L) { if (b === a || b.figure !== 'choir_blade' || !fit(b) || Math.abs(b.p[1]-H.p[1]) > 1.6 || Math.abs(wrap(Math.atan2(b.p[0]-H.p[0], b.p[2]-H.p[2])-at)) < U.style.apart) continue; const l = options(b), d = dist(b, H); if (l) for (const o of l) { if (thrown(b, o) || d > o.max+1.5) continue; const s = -Math.abs(o.windup-opt.windup)*9-Math.max(0, d-o.max, o.min-d)+(shown(b) ? 1 : 0)-(o.name === opt.name ? 1 : 0)+rand()*.3; if (s > bs) { bs = s; best = b; move = o; } } } if (!best) return; send(best, move); best.n.pair = a; a.n.pair = best; F.two = beat.count; F.last = beat.count+1; }
  // nobody has done anything for a while: somebody throws from where they stand
  function dart(H, L) { const k = Math.floor(rand()*L.length); for (let i = 0; i < L.length; i++) { const a = L[(k+i)%L.length]; if (!fit(a) || !(a.n.sees > 0) || !shown(a)) continue; const l = options(a), d = dist(a, H); if (l) for (const o of l) if (thrown(a, o) && d >= o.min && d <= o.max && W.combat.attack(a, o.name)) { F.shot = W.time; F.last = beat.count; a.n.swing = W.time; return true; } } return false; }
  // on every beat: who goes next, who pretends to
  F.beat = () => {
    const H = W.hero, L = F.list; if (!L.length || H.hp <= 0 || !kept()) return; if (beat.count%6 === 0 && rand() < .5) F.spin = -F.spin; if (beat.broken > 0) return;
    const still = W.time-Math.max(F.told, W.time-F.t), slow = still > PACE.quiet; let busy = 0, feints = 0; for (const a of L) { if (a.act?.feint) feints++; if (a.act ? a.act.move && !a.act.react && !a.act.feint : a.n.role === 'go' && !(slow && a.n.roleT > 1.1)) busy++; }
    if (still > PACE.dart && !busy && !F.flying && W.time-F.shot > PACE.darts && dart(H, L)) return;
    const most = L.length > 3 && beat.heat > .3 ? 2 : 1, gap = L.length < 2 ? 3 : L.length < 4 ? 2 : beat.heat > .5 ? 0 : 1; if (busy) F.last = Math.max(F.last, beat.count-(most > 1 ? gap : 0)); if (busy < most && (beat.count-F.last > gap-1 || slow) && F.t > 1.1) {
      let best = null, bs = -1e9, opt = null; for (const a of L) { const n = a.n; if (a.act || n.role === 'go' || n.lost > 0 || n.daze > 0 || a.blind > 0 || a.stun > 0) continue; const d = dist(a, H), o = choose(a, d); if (!o || o.max < 8 && Math.abs(a.p[1]-H.p[1]) > 1.6) continue; const s = (W.time-n.swing)*.55*TYPE[a.figure].pick*(U.heavy(a) ? U.style.heavy : 1)+(shown(a) ? 2.6 : 0)-Math.max(0, d-o.max)*(slow ? 1.6 : .8)+rand()*1.6-(n.sees > 0 ? 0 : 1.5)+(behind(a, H) && shown(a) ? Math.min(3, F.front)*.6+(W.time-F.struck < 1.5 ? .8 : 0) : 0); if (s > bs) { bs = s; best = a; opt = o; } }
      if (best) { send(best, opt); F.last = beat.count; if (!busy && L.length >= PACE.two && best.figure === 'choir_blade' && beat.count-F.two > 6 && rand() < PACE.twoOdds*U.style.two) second(best, opt, H, L); if (best.figure === 'choir_brute' && rand() < .3) say(best, 'brute', 0); } }
    // pretending: one at a time, and more of it behind his back while he is busy with somebody
    const hot = W.time-F.struck < 1.3; if (L.length < 2 || feints || W.time-F.feinted < .9 || rand() > (hot ? PACE.busy : PACE.feint+.12*beat.heat)) return;
    let who = null, bs = -1e9, free = 0; for (const a of L) { if (!fit(a)) continue; free++; if (a.figure === 'choir_lantern' || Math.abs(a.p[1]-H.p[1]) > 1.6) continue; const d = dist(a, H); if (d > 5) continue; const v = rand()*2-Math.max(0, d-3.6)+(hot && behind(a, H) ? 1.5 : 0); if (v > bs) { bs = v; who = a; } }
    if (!who || slow || free < 2) return; F.feinted = W.time;      // a feint keeps somebody busy for a second: never the only one who could attack
    const d = dist(who, H), l = options(who); if (l) for (const o of l) if (!thrown(who, o) && d >= o.min && d <= o.max+.5 && W.combat.attack(who, o.name, OPT)) return; who.n.feint = .34;
  };

  F.update = dt => {
    const H = W.hero, L = F.list; if (!L.length) { U.rest(); F.t = 0; F.falls = 0; beat.heat = Math.max(0, beat.heat-dt*.08); return; } F.t += dt; beat.heat = damp(beat.heat, clamp(.12+F.t/55+F.falls*.13), .7, dt);
    const seen = W.time-mem.t < .8, lead = seen ? clamp(hypot(H.v[0], H.v[2])*.05, 0, .55) : 0, from = seen ? H.p : mem.p; c[0] = from[0]+H.v[0]*lead; c[1] = from[1]; c[2] = from[2]+H.v[2]*lead; F.flying = (H.above ?? 0) > 2.6; U.update(dt);
    if ((F.tick -= dt) < 0) { F.tick = .14; F.place(F.spin*.05*U.style.turn); } let far = 0; for (const a of L) far = Math.max(far, hypot(a.p[0]-c[0], a.p[2]-c[2])); nav.flow(c, 360, Math.min(80, far*1.6+24));
  };
  const direct = a => { const n = a.n; if (--n.dt < 0) { n.dt = 9; const m = walk.node(a); n.dir = Math.abs(a.p[1]-c[1]) < 1.5 && (F.hero < 0 || nav.line(m, F.hero) || nav.line(F.hero, m)); } return n.dir; };
  // one fighter, every frame
  // he is in sight and there is no way to him: nobody stands and stares. They look for a better place nearby, best one they could throw from, and keep their eyes on him
  function restless(a, t, dt) {
    const n = a.n; if ((n.roamT -= dt) > 0) { walk.drive(a, 0, 0); return; } n.roamT = 1+rand()*2; const at = walk.node(a); if (at < 0) return; let best = -1, bs = -1e9;
    for (let i = 0; i < 3; i++) { const k = nav.around(a.p, 2.5, 9, rand, at); if (k < 0) continue; const p = nav.pos(k), v = rand()*1.5-Math.abs(hypot(p[0]-c[0], p[1]-c[1], p[2]-c[2])-9)*.3; if (v > bs) { bs = v; best = k; } }
    if (best >= 0) { const p = nav.pos(best); walk.go(a, p[0], p[1], p[2], t.walk*1.5, .4); n.roam = true; } }
  F.move = (a, dt) => {
    const n = a.n, t = TYPE[a.figure], H = W.hero, dx = c[0]-a.p[0], dz = c[2]-a.p[2], d = Math.sqrt(dx*dx+dz*dz) || .01, ux = dx/d, uz = dz/d; n.roleT += dt; if (n.lost > 0) n.lost -= dt; if (n.daze > 0) n.daze -= dt; if (a.act) { if (n.role === 'go' && !a.act.move) n.role = ''; return; }
    const eyes = kept(), from = eyes ? H.p : mem.p; q[0] = from[0]; q[1] = from[1]+1.1; q[2] = from[2]; X.brain.look(a, q, .3); a.m.aim = Math.atan2(q[0]-a.p[0], q[2]-a.p[2]); a.m.face = true;      // true: towards aim
    n.doing = 'fight';
    if (a.blind > 0) { a.m.face = a.yaw+Math.sin(W.time*3+n.seed)*.8; (walk.hold(a, false), a.m.wx = Math.sin(W.time*1.7+n.seed)*.5, a.m.wz = Math.cos(W.time*1.3+n.seed)*.5); return; }
    if (n.daze > 0) { (walk.hold(a, false), a.m.wx = -ux*.35, a.m.wz = -uz*.35); return; }
    if (n.lost > 0) { const w = n.seed+W.time*.8, k = d < 7 ? 1 : 0; (walk.hold(a, false), a.m.wx = (Math.sin(w)*.6-ux*.7)*k, a.m.wz = (Math.cos(w)*.6-uz*.7)*k); return; }
    if (U.move(a, dt)) return;
    if (n.role === 'go' && !eyes) n.role = '';      // nobody strikes at a man they cannot see
    if (n.role === 'go') { const o = n.move, r = dist(a, H); if (r >= o.min && r <= o.max && Math.abs(wrap(a.m.aim-a.yaw)) < .5) { const b = n.pair; if (b && b.n.pair === a && !b.dead && !b.act && b.n.role === 'go' && !b.n.set && n.roleT < 1.1) { n.set = true; (walk.hold(a, false), a.m.wx = 0, a.m.wz = 0); return; }      // ready, waits for the other
      const ok = W.combat.attack(a, o.name); n.swing = W.time; if (ok && thrown(a, o)) F.shot = W.time; if (ok || n.roleT > 1.2) { n.role = 'back'; n.roleT = 0; if (ok) return; } } else if (n.roleT > 2.2) { n.role = ''; n.swing = W.time-3; } if (n.role === 'go' && d < 9 && direct(a)) { const s = r < o.min ? -t.walk*1.6 : t.run*clamp((r-o.max*.8)/1.4, .3, .9); (walk.hold(a, false), a.m.wx = ux*s, a.m.wz = uz*s); return; } }
    if (n.role === 'back' && n.roleT > .9) n.role = ''; if (n.feint > 0) { n.feint -= dt; const s = n.feint > .16 ? 3.4 : -2.6; (walk.hold(a, false), a.m.wx = ux*s, a.m.wz = uz*s); return; }
    if (d > reach(a)+5.5 || !direct(a)) { const k = nav.descend(walk.node(a), out); if (k === 2 && a.grounded && hypot(out[0]-a.p[0], out[2]-a.p[2]) < 4.2) { walk.leap(a, out); return; } if (k) { n.roam = false; if (n.roamT < .6) n.roamT = .6; a.m.face = null; const x = out[0]-a.p[0], z = out[2]-a.p[2], l = hypot(x, z) || 1; (walk.hold(a, true), a.m.wx = x/l*t.run, a.m.wz = z/l*t.run); } else if (n.roam && a.m.mode === 1) return; else { n.roam = false; if (d > 30 || !walk.chase(a, H.p, ux, uz, d, t.run*.8)) restless(a, t, dt); } return; }
    // to the place in the ring, round the circle and never through the middle. The steps come on the beat
    const arc = clamp(wrap(n.slot-Math.atan2(-dx, -dz)), -1.1, 1.1)*d, rad = n.sr*(n.role === 'back' ? U.style.back : 1)-d, gap = hypot(arc, rad), hs = hypot(H.v[0], H.v[2]), with_ = eyes && hs > .8 && !F.flying && H.grounded !== false ? 1 : 0; if (n.wait > 0) { n.wait -= dt; (walk.hold(a, false), a.m.wx = 0, a.m.wz = 0); return; } if (!with_ && Math.abs(arc) < .3 && Math.abs(rad) < .35) { (walk.hold(a, false), a.m.wx = 0, a.m.wz = 0); n.bump = 0; return; }
    if (a.m.sp < .3 && gap > .7) { if ((n.bump = (n.bump ?? 0)+dt) > .45) { n.bump = 0; n.wait = .7+rand()*.6; } } else n.bump = 0;      // something is in the way: stop pushing at it
    const vt = clamp(arc*1.8, -1, 1), vr = clamp(rad*1.6, -1, 1), l = Math.max(1, hypot(vt, vr)), s = (gap > 2.6 ? t.run*.8 : (gap > .9 ? t.walk*1.7 : t.walk*1.05)*(1+(with_ ? .3 : .75)*(beat.pulse-.35))+with_*1.2)/l; let x = (-uz*vt-ux*vr)*s, z = (ux*vt-uz*vr)*s;
    const push = -(H.v[0]*ux+H.v[2]*uz), give = with_ && push > 0 ? push*.72 : 0; if (with_) { x += H.v[0]+ux*give; z += H.v[2]+uz*give; const v = hypot(x, z), top = t.run*1.12; if (v > top) { x *= top/v; z *= top/v; } } const out_ = -(x*ux+z*uz), cap = t.walk*1.25; if (out_ > cap && d > 1.6) { x += ux*(out_-cap); z += uz*(out_-cap); } (walk.hold(a, false), a.m.wx = x, a.m.wz = z);      // the whole ring travels with the hero, but gives ground slowly to whoever he walks up to
  };
  return F;
}
