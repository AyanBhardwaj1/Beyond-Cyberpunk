// People and things the story directs by hand: somebody falling, somebody carried, somebody walking a line that was written for them.
//   civ(p, opt) foe(figure, p, opt)   spawned hands off; free(a) gives them back to the ward
//   walk(a, to, speed)  go(a, points, speed)  stop(a)   doing(a, clip)   look(a, p)
//   course(a, points, speed())       a runner over the roofs, with leaps of any length at points marked .leap. A point counts when he has landed on it, so what is left (live.get(a): pts from i on) begins with the leap under way
//   hang(a, p, yaw)     holding on with both hands        drop(a, {floor, near})  falls, and falls so that he can be there in time
//   carry(a)  lay(a, p) taken up by the catch line, and set on their feet. Setting down happens by itself when he stands still
// Nobody lands hard: a fall that is missed ends the stage before the ground does.
import { clamp, damp, wrap } from '../engine/math.js';
import { hyp } from './len.js';
const AMBER = [2.4, 1.15, .3];
// people with a name wear one strong colour, so that they are found in torch light and in the rain. Coral stays the Choir's
const LOOKS = {
  Bel: { skin: [.29, .15, .09], hair: [.012, .010, .010], top: [.010, .105, .125], bottom: [.030, .045, .085], shoes: [.42, .30, .08], accent: [.62, .46, .06] },
  Dole: { skin: [.60, .40, .30], hair: [.30, .29, .28], top: [.560, .330, .040], bottom: [.075, .060, .045], shoes: [.075, .055, .045], accent: [.33, .30, .26] },
  Brandt: { skin: [.54, .35, .23], hair: [.42, .41, .39], top: [.050, .085, .260], bottom: [.060, .058, .066], shoes: [.02, .02, .02], accent: [.50, .46, .38] },
  Teo: { skin: [.40, .215, .135], hair: [.03, .018, .012], top: [.500, .440, .330], bottom: [.120, .040, .075], shoes: [.26, .25, .23], accent: [.42, .16, .02] },
};
export function createCast(W, X) {
  const live = new Map(), a3 = [0, 0, 0], b3 = [0, 0, 0], at = [0, 0, 0], to = [0, 0, 0], C = { live, falling: null, carried: null, place: null, reach: 3.3, line: 0 }, solid = W.city.solid;
  const act = (a, clip, ph, blend = .22) => { let r = a.act; if (r?.name !== 'held' || r.mine !== clip) { a.stun = 0; r = W.combat.react(a, 'held', 1); r.clip = clip; r.mine = clip; W.combat.pose.start(a, r, blend); } r.t = ph; return r; };      // the pose stands still unless we move it: phase is written, not played
  const let1 = a => { if (a.act?.name === 'held') a.act = null; a.state = ''; a.stun = 0; a.v[0] = a.v[1] = a.v[2] = 0; const m = a.m; if (m) { m.node = -1; m.hop = 0; m.px = a.p[0]; m.pz = a.p[2]; m.sp = 0; } };
  const floor = (p, up = 1.2, down = 200) => solid.ground(p[0], p[1]+up, p[2], down);
  C.floor = floor;

  C.civ = (p, { yaw = 0, doing = 'idle', voice, look = LOOKS[voice] } = {}) => { const a = W.ai.spawn('civilian', p, { yaw, plan: 'captive', look }); a.scripted = true; a.story = true; a.n.plan = 'captive'; a.n.doing = doing; a.n.grip = 0; if (voice) a.voice = voice; return a; };
  C.foe = (figure, p, { yaw = 0, voice, hands = false, group } = {}) => { const a = W.ai.spawn(figure, p, { yaw, group }); a.story = true; if (hands) a.scripted = true; if (voice) a.voice = voice; return a; };
  C.doing = (a, clip, talk) => { a.n.doing = clip; if (talk !== undefined) a.n.talk = talk; };
  C.look = (a, p, secs = 2) => W.ai.brain.look(a, p, secs);
  C.face = (a, p) => { a.m.face = Math.atan2(p[0]-a.p[0], p[2]-a.p[2]); };
  C.stop = a => { const m = a.m; if (m.job) { m.job.dead = true; m.job = null; } m.mode = 0; m.path = null; };
  const follow = (a, pts, speed, near) => { const m = a.m; m.mode = 1; m.path = pts; m.i = 0; m.speed = speed; m.near = near; m.face = null; const l = pts[pts.length-1]; m.goal[0] = l[0]; m.goal[1] = l[1]; m.goal[2] = l[2]; m.stuck = 0; };
  C.go = (a, pts, speed = 1.4, near = .5) => { C.stop(a); follow(a, pts, speed, near); };
  // find the way first; the promise of a straight line if the map has none
  C.walk = (a, to, speed = 1.4, near = .5, opt) => { C.stop(a); const m = a.m, job = m.job = W.ai.nav.path(a.p, to, pts => { if (m.job !== job || a.gone) return; m.job = null; follow(a, pts?.length ? pts : [[...to]], speed, near); }, opt); m.goal[0] = to[0]; m.goal[1] = to[1]; m.goal[2] = to[2]; m.speed = speed; m.near = near; m.mode = 1; m.path = null; };
  // a runner's line: points on roofs; the ones marked leap are jumped to, over any gap. speed() is asked every frame
  // up: a leap to the point is under way, and nobody has looked yet where it ended. miss: how often it did not get there
  C.course = (a, pts, speed) => { C.stop(a); const m = a.m, q = pts[0]; live.set(a, { how: 'course', pts, i: 0, speed, t: 0, done: !pts.length, up: !!q && m.hx === q[0] && m.hz === q[2], miss: 0, way: null, wayT: 0 }); a.scripted = true; };
  // after a leap that failed: is there something over him or against him, a sign, a sill? Then the nearest spot beside him where there is not, with an arm's length of room if possible. null when there is none, or none is needed
  const HIGH = [.9, 1.7, 2.6, 3.6], under = (a, x, y, z, room = 0) => { for (const up of HIGH) { at[0] = x; at[1] = y+up+room; at[2] = z; if (solid.push(at, a.r+room, a.h).length) return true; } return false; };
  const aside = a => { const p = a.p, wet = a.floor?.kind === 'water'; if (!under(a, p[0], p[1], p[2])) return null; for (const room of [.9, 0]) for (let r = 1; r < 10; r++) for (let k = 0; k < 16; k++) { const x = p[0]+Math.sin(k*Math.PI/8)*r, z = p[2]+Math.cos(k*Math.PI/8)*r, g = solid.ground(x, p[1]+.9, z, 1.3); if (!g || Math.abs(g.p[1]-p[1]) > .5 || g.box.kind === 'water' && !wet || under(a, x, g.p[1], z, room)) continue; a3[0] = p[0]; a3[1] = p[1]+.5; a3[2] = p[2]; b3[0] = x; b3[1] = g.p[1]+.5; b3[2] = z; if (solid.clear(a3, b3)) return [x, g.p[1], z]; } return null; };
  C.there = a => a.m.mode !== 1 && !a.m.job;
  C.free = a => { live.delete(a); if (a.gone) return; let1(a); a.scripted = false; if (a.team === 'civ') { a.n.plan = 'stand'; a.n.stay = 6; a.n.planT = 0; a.n.scared = 0; a.n.doing = 'look'; if (!W.ai.civs.list.includes(a)) W.ai.civs.list.push(a); } };
  C.remove = a => { live.delete(a); if (C.carried === a) C.carried = null; if (C.falling === a) C.falling = null; if (!a.gone) a.foe ? W.foes?.remove?.(a) : W.ai.remove(a); };
  // somebody whose part is over walks off and is taken away once nobody sees them. They never turn into just another enemy
  const going = []; C.leave = (a, to) => { live.delete(a); if (a.gone || a.dead) return; a.scripted = true; a.voice = ''; C.doing(a, 'idle', 0); if (to) C.walk(a, to, 1.7, 1.5); else { const n = W.ai.nav.around(a.p, 26, 44, Math.random, W.ai.nav.node(a.p, 3, 2)); if (n >= 0) C.walk(a, W.ai.nav.pos(n), 1.7, 1.5); } going.push({ a, t: 5 }); };

  // something that is over but too large to vanish in sight: f is called once he is farther than r from it
  const lingering = []; C.linger = (p, r, f) => { lingering.push({ p: [...p], r, f, t: 2 }); };

  // back to standing somewhere, whatever happened to them before
  C.put = (a, p, { yaw = 0, doing = 'idle' } = {}) => { if (C.carried === a) C.carried = null; if (C.falling === a) C.falling = null; live.delete(a); a.hidden = false; a.scripted = true; C.stop(a); let1(a); const g = floor(p, 1.5, 6); a.p[0] = p[0]; a.p[1] = g ? g.p[1]+.02 : p[1]; a.p[2] = p[2]; a.yaw = yaw; a.m.face = null; a.grounded = true; a.n.doing = doing; return a; };
  C.hang = (a, p, yaw = 0) => { a.hidden = false; a.scripted = true; live.set(a, { how: 'hang', p: [...p], yaw, t: Math.random()*4 }); };
  C.drop = (a, { ground, push = [0, 0, 0], least = 8, most = 27, late } = {}) => { live.set(a, { how: 'fall', v: 1.5, x: push[0], z: push[2], t: 0, ground: ground ?? floor(a.p, 0)?.p[1] ?? 0, least, most, late, spin: (Math.random()-.5)*1.6 }); C.falling = a; a.grounded = false; W.emit('noise', { p: a.p, loud: .3, kind: 'cry' }); };
  C.carry = a => { a.hidden = false; const s = live.get(a); live.set(a, { how: 'carry', t: 0, sx: 0, sz: 0, sy: s?.how === 'fall' ? -s.v*.045 : 0, still: 0, y0: a.p[1] }); if (C.falling === a) C.falling = null; C.carried = a; a.grounded = false; };
  C.lay = (a, p, yaw) => { if (C.carried === a) C.carried = null; live.delete(a); let1(a); if (p) { a.p[0] = p[0]; a.p[1] = p[1]; a.p[2] = p[2]; } if (yaw !== undefined) a.yaw = yaw; solid.push(a.p, a.r, a.h); a.grounded = true; };

  C.update = dt => {
    const H = W.hero; for (let i = lingering.length-1; i >= 0; i--) { const q = lingering[i]; if ((q.t -= dt) < 0) { q.t = 1; if (hyp(q.p[0]-H.p[0], q.p[2]-H.p[2]) > q.r) { lingering.splice(i, 1); q.f(); } } } for (let i = going.length-1; i >= 0; i--) { const g = going[i]; if (g.a.gone) { going.splice(i, 1); continue; } if ((g.t -= dt) < 0) { g.t = .5; const d = hyp(g.a.p[0]-H.p[0], g.a.p[2]-H.p[2]); if (d > 60 || d > 14 && W.ai.civs.hidden(g.a.p)) { going.splice(i, 1); C.remove(g.a); } } }
    for (const [a, s] of live) {
      if (a.gone) { live.delete(a); continue; } s.t += dt;
      if (s.how === 'hang') { act(a, 'hoisted', .5+.5*Math.sin(s.t*2.1)); a.p[0] = s.p[0]; a.p[1] = s.p[1]-(a.h ?? 1.7)*1.17; a.p[2] = s.p[2]; a.yaw = s.yaw+Math.sin(s.t*1.3)*.07; a.v[0] = a.v[1] = a.v[2] = 0; }
      else if (s.how === 'course') { const m = a.m; if (a.act || m.hop > 0 || s.done) continue; const q = s.pts[s.i], dx = q[0]-a.p[0], dz = q[2]-a.p[2], d = hyp(dx, dz), dy = q[1]-a.p[1], level = Math.abs(dy) < 2.5, sp = s.speed(); let next = false;
        // a leap is over: is he there? A blow can end it in the air and a sign over his head at the start. Then once more, higher, from a spot with nothing above it. After four he goes on without it
        if (s.up) { if (!a.grounded) continue; s.up = false; next = level && (d < 2.2 || hyp(a.p[0]-m.hx, a.p[2]-m.hz) < 2.2) || ++s.miss > 3; if (!next) { s.way = aside(a); s.wayT = 1.8; } }
        if (s.way) { const x = s.way[0]-a.p[0], z = s.way[2]-a.p[2], l = hyp(x, z); if (l < .4 || (s.wayT -= dt) < 0) s.way = null; else { m.face = null; m.mode = 2; m.trust = true; m.wx = x/l*4; m.wz = z/l*4; continue; } }
        // held up by something for a second: over it, as over a gap. Upwards long enough to come down on it, and after a failed try steeply, so that it does not end under the edge
        if (s.i !== s.wi || d < s.wd-.35 || sp < .1) { s.wi = s.i; s.wd = d; s.wt = 0; } else s.wt += dt;
        if (next) { s.miss = 0; if (++s.i >= s.pts.length) { s.done = true; m.mode = 0; m.wx = m.wz = 0; } }
        else if ((q.leap || s.wt > 1 || s.miss > 0) && a.grounded) { s.wt = 0; s.up = true; const T0 = clamp(Math.max(d/8.7, dy > 0 ? Math.sqrt(dy/11)*1.25 : 0)*(1+.25*s.miss), .45, 2.1), T = s.miss && dy > 1.5 ? Math.max(T0, Math.min(2.1, 1.2+.3*s.miss)) : T0; a.v[1] = (dy+.1+11*T*T)/T; a.v[0] = dx/T; a.v[2] = dz/T; a.grounded = false; m.mode = 0; m.path = null; m.hop = T; m.hopT = 0; m.hx = q[0]; m.hz = q[2]; m.face = Math.atan2(dx, dz); }
        else if (d < 1.1 && level) { if (++s.i >= s.pts.length) { s.done = true; m.mode = 0; m.wx = m.wz = 0; } }
        else if (sp < .1) { m.mode = 0; m.wx = m.wz = 0; } else { const l = d || 1; m.face = null; m.mode = 2; m.trust = true; m.wx = dx/l*sp; m.wz = dz/l*sp; } }
      else if (s.how === 'fall') {
        // the fall keeps an eye on him: slower while he is far, faster when he is under it, so that they meet. It never stops and never hovers
        const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = hyp(dx, dz) || .01, toward = Math.max(.5, -((H.v[0]*dx+H.v[2]*dz)/d)), eta = clamp(d/toward, .3, 6), want = clamp((a.p[1]-(H.p[1]+H.v[1]*eta*.5+.6))/eta, s.least, s.most); s.v = Math.min(s.v+11*dt, damp(s.v, want, 1.6, dt));
        const drift = d < 45 ? clamp(4.5-d*.1, 0, 3)+(s.wide && d < s.near ? s.pull : 0) : 0; s.x = damp(s.x, dx/d*drift, 1.5, dt); s.z = damp(s.z, dz/d*drift, 1.5, dt); at[0] = a.p[0]; at[1] = a.p[1]+.8; at[2] = a.p[2]; to[0] = Math.sign(s.x); to[2] = 0; if (solid.ray(at, to, 1.6)) s.x = 0; to[0] = 0; to[2] = Math.sign(s.z); if (solid.ray(at, to, 1.6)) s.z = 0;
        a.p[0] += s.x*dt; a.p[2] += s.z*dt; a.p[1] -= s.v*dt; a.v[0] = s.x; a.v[1] = -s.v; a.v[2] = s.z; a.yaw = wrap(a.yaw+s.spin*dt); act(a, 'thrown', .3+.5*(.5+.5*Math.sin(s.t*3.3)));
        // within a mission (s.wide, set by M.catches) the line reaches farther in the air, and time slows once as he comes near, so that he can still steer. Standing beside somebody as they fall is not a catch
        const reach = C.reach+hyp(H.v[0], H.v[1], H.v[2])*.035+(H.grounded ? 0 : s.wide ?? 0), dy = a.p[1]+.9-(H.p[1]+.9); if (s.wide && !s.slowed && !H.grounded && s.t > .4 && hyp(d, dy) < s.near) { s.slowed = true; W.combat.slowmo?.(.5, s.slow); }
        if (!(s.wide && H.grounded && s.t < .9) && d < reach && Math.abs(dy) < reach+.6 && H.hp > 0) { C.carry(a); C.caught?.(a, d); W.emit('caught', { actor: a, p: a.p, rescue: true }); continue; }
        if (a.p[1] < s.ground+2.2) { live.delete(a); if (C.falling === a) C.falling = null; a.hidden = true; s.late?.(a); C.late?.(a); }
      } else if (s.how === 'carry') {
        // a light line from his chest to a harness under their arms: it swings behind his speed and shortens near the ground
        const k = Math.min(1, dt*7); s.sx += (-H.v[0]*.030-s.sx)*k; s.sz += (-H.v[2]*.030-s.sz)*k; s.sy = damp(s.sy, 0, 3.5, dt); const len = H.grounded ? 0 : clamp((H.above ?? 9)-.2, .2, 1.75), sn = Math.sin(H.yaw), cs = Math.cos(H.yaw), side = H.grounded || len < 1 ? 1-clamp(len) : 0;
        const tx = H.p[0]+s.sx+(sn*.55+cs*.34)*side, ty = H.p[1]-len+s.sy, tz = H.p[2]+s.sz+(cs*.55-sn*.34)*side, q = s.t < .3 ? clamp(s.t/.3)*.35+.12 : 1; a.p[0] += (tx-a.p[0])*q; a.p[1] += (ty-a.p[1])*q; a.p[2] += (tz-a.p[2])*q; a.v[0] = H.v[0]; a.v[1] = H.v[1]; a.v[2] = H.v[2]; a.yaw = wrap(a.yaw+wrap(H.yaw+(side > .5 ? Math.PI : 0)-a.yaw)*Math.min(1, dt*6)); a.grounded = false;
        const g = floor(a.p, 1.6, 1.6); if (g && a.p[1] < g.p[1]) a.p[1] = g.p[1]; act(a, side > .6 ? 'held' : 'hoisted', side > .6 ? .75 : .5+.5*Math.sin(s.t*1.7));
        if (len > .5 && W.fx?.line) { a3[0] = H.p[0]; a3[1] = H.p[1]+1.05; a3[2] = H.p[2]; for (const m of [-1, 1]) { b3[0] = a.p[0]+Math.cos(a.yaw)*.17*m; b3[1] = a.p[1]+(a.h ?? 1.7)*.80; b3[2] = a.p[2]-Math.sin(a.yaw)*.17*m; W.fx.line(a3, b3, AMBER, .018); } }
        const slow = H.grounded && hyp(H.v[0], H.v[2]) < 4.5 && !H.act && H.floor?.kind !== 'water'; s.still = slow ? s.still+dt : 0; const w = C.place, home = !w || hyp(a.p[0]-w.p[0], a.p[2]-w.p[2]) < w.r && Math.abs(H.p[1]-w.p[1]) < 1.6; if (s.still > (home ? .22 : 2.4) && s.t > .5) {      // where the mission wants them: at once. On a roof on the way there: only when he really stays
          const f = [H.p[0]+sn*.8, H.p[1]+.02, H.p[2]+cs*.8], u = floor(f, .6, 1.4), ok = u && u.box.kind !== 'water' && Math.abs(u.p[1]-H.p[1]) < .7 && solid.clear([H.p[0], H.p[1]+1, H.p[2]], [f[0], f[1]+1, f[2]]); C.lay(a, ok ? [f[0], u.p[1]+.02, f[2]] : [H.p[0]+.02, H.p[1]+.02, H.p[2]], H.yaw+Math.PI); C.doing(a, 'huddle'); W.emit('setdown', { actor: a, p: a.p }); }
      }
    }
  };
  return C;
}
