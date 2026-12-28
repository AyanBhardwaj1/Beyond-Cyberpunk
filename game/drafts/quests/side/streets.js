// The Streets We Owe. What Line 1 took is brought back by Line 1. The driver drives, he stands on the roof: light out of the car, light into the street, three streets a night.
import { WORDS } from './words.js';
import { line1 } from '../setpieces/line1.js';
const T = WORDS.streets, NAMES = ['The Long Cut', 'Bellwether', 'Upper Orrery', 'Orrery Street', 'Sister Court', 'Nine Doors', 'Copper Ditch', 'Quillon Yard', 'Netmenders'];
// metres along the line: where the tram waits, and from where to where each street goes
const WAIT = [196, 430, 604], END = [428, 603, 829], SPAN = [[204, 304], [308, 364], [364, 424], [434, 494], [494, 552], [552, 602], [608, 662], [662, 768], [770, 832]], REACH = 36, ENOUGH = .7, LANTERN = [3.0, 1.35, .34];
let near = null, line = null, hang = null, wait = 0; const P = {};
// He may also come down on the beam the tram hangs from, 2.5 m over its roof. To begin with that counts as the roof, up to 1.5 m beside it and past its ends.
// The beam does not move: the tram waits, and he is told to step down
const PAST = 1.5, HALF = 3.95, over = (M, L) => { const p = M.H.p; if (!M.H.grounded) return false; for (let k = 0; k < L.n; k++) { const c = L.car(k); if (c.off) continue; const x = p[0]-c.x, z = p[2]-c.z, s = Math.sin(c.yaw), o = Math.cos(c.yaw), up = p[1]-c.y; if (up > .2 && up < 1.1 && Math.abs(x*o-z*s) < PAST && Math.abs(x*s+z*o) < HALF+PAST) return true; } return false; };
// the lamps along each street, once
function prepare(W) { line = W.life?.trams?.line; if (!line) return false; const q = line.make(), pts = []; for (let s = 0; s < line.len; s += 4) { line.at(s, q); pts.push([q.x, q.z, s]); } near = SPAN.map(() => []); for (const l of W.city.lamps) { let b = 900, at = -1; for (const p of pts) { const x = p[0]-l.p[0], z = p[1]-l.p[2], d = x*x+z*z; if (d < b) { b = d; at = p[2]; } } const i = SPAN.findIndex(r => at >= r[0] && at <= r[1]); if (i >= 0) near[i].push(l); }
  hang = SPAN.map(r => { const l = []; for (let s = r[0]+4; s < r[1]; s += 9) { line.at(s, q); const e = Math.round(s/9)%2 ? 1 : -1; l.push([q.x+Math.cos(q.yaw)*.75*e, q.y-.55, q.z-Math.sin(q.yaw)*.75*e]); } return l; }); return true; }
const place = s => { const q = line.make(); line.at(s, q); return [q.x, q.y-1.9, q.z]; };
export const streets = {
  id: 'streets', name: 'The streets we owe', wip: true, need: ['nine', 'nine', 'nine'], r: 130, wide: 60, far: 1e9, state: ['L', 'given', 'lit', 'told', 'rider', 'k'],
  p: M => M.L ? M.L.mark : line ? P[M.n] ??= place(WAIT[Math.min(M.n, 2)]) : [146, 23, 73],
  offer: { lines: T.call, text: 'Line 1 is waiting.' },
  // until they are given back these streets stay dark, wherever he is
  always(M, dt) { if ((wait -= dt) > 0) return; wait = .4; if (!M.X.save.done.includes('nine') || M.n >= 3 || M.X.run.on) return; if (!near && !prepare(M.W)) return; for (let i = M.n*3; i < 9; i++) for (const l of near[i]) if (!(M.given?.has(l))) l.charge = Math.max(0, l.charge-.35); },
  set(M) { M.given = new Set(); M.lit = 0; M.told = false; M.L = null; },
  // the tram is there when no ordinary one is in sight
  sign(M, dt, free) {
    if (!near) return false; const T1 = M.W.life.trams; if (!M.L) { if (!T1.shut) { T1.shut = true; M.last(() => { T1.shut = false; }); } if (T1.list.some(t => !t.own && Math.abs(t.s%line.len-WAIT[M.n]) < 200 && !M.W.ai.civs.hidden(place(t.s))) && M.t < 12) return false; M.L = line1(M, { s: WAIT[M.n], v: 0, cars: 2, back: true }); M.L.t.say('LINE 1  WAITING'); }
    M.step(dt); if (!M.told && free && M.dist(M.L.mark, M.H.p) < 60) { M.told = true; M.say(T.call); return false; } return free && M.H.grounded && (M.L.on() >= 0 || over(M, M.L)); },
  *run(M) {
    const { H, W } = M, L = M.L, n = M.n; L.want = 0; L.t.say('LINE 1');
    // on the beam: one line that says so, and the name of the street again when he is down
    let name = '', high = 0, says = false; const street = t => { name = t; if (!says) t ? M.goal(t, null) : M.done(''); }; M.guard(dt => { high = L.on() < 0 && over(M, L) ? high+dt : 0; if (!says && high > .8) { says = true; M.goal('Step down onto the roof.', L.mark); } else if (says && L.on() >= 0) { says = false; name ? M.goal(name, null) : M.done(''); } });
    yield* M.hear(T.start[n], { after: .3 }); let k = n*3, tip = 0; const share = i => { let c = 0; for (const l of near[i]) if (M.given.has(l)) c++; return near[i].length ? c/near[i].length : 1; };
    M.on('burst', e => { if (L.on() < 0 && M.dist(L.mark, H.p) > 30) return; let c = 0; for (const i of [k, k+1]) if (i < n*3+3) for (const l of near[i]) if (!M.given.has(l) && M.dist(l.p, e.p) < REACH) { M.given.add(l); l.charge = 1; if (c++ < 7) W.fx?.line?.([H.p[0], H.p[1]+1.2, H.p[2]], l.p, [2.6, 1.15, .28], .05); } if (c) { L.jolt = 1; W.fx?.wave?.(e.p, REACH, 30, [2.2, 1.05, .3], { width: 1.3 }); M.light([e.p[0], e.p[1]+2.5, e.p[2]], 26, 34, [1, .62, .25], .6); } });
    M.guard(() => { for (const l of M.given) if (l.charge < 1) l.charge = 1; if (L.on() >= 0 && tip < 6) M.ask(H.lumen < 30 ? 'drain' : 'burst', H.lumen < 30 ? 'Take light from the tram' : 'Give it to the street', H, 2.2); });
    for (; k < n*3+3; k++) {
      const [a, b] = SPAN[k], here = () => L.s%L.len; L.want = 6.6; street(NAMES[k]); const all = near[k].filter(l => !M.given.has(l)).length;
      // it goes slower inside the street, and it does not leave it before it is lit
      while (share(k) < ENOUGH) { const s = here(); L.want = s > b-10 ? 0 : s > a-14 ? 5 : 7.5; yield; }
      tip++; for (const l of near[k]) M.given.add(l); M.lit = k+1; name = ''; M.done(NAMES[k]); H.gain?.(20); M.say(T.street[k].replace('{street}', NAMES[k]), { after: .5 }); if (k < n*3+2) L.want = 6.5; yield* M.wait(1.4);
    }
    M.done(''); L.want = 6; yield* M.until(() => L.s%L.len > END[n]-L.v*L.v/4.4 || L.off > 12, 40); L.want = 0; yield* M.until(() => L.v < .05, 8);
    if (n < 2) { yield* M.hear(T.part[n], { after: .4 }); L.t.say('LINE 1  WAITING'); return; }
    // the last one: it stops, for the first time in fourteen months, and somebody is waiting
    L.t.say('NETMENDERS'); const q = L.car(0), sn = Math.sin(q.yaw), cs = Math.cos(q.yaw), g = M.stand([q.x+cs*3.4, 0, q.z-sn*3.4], 4); M.rider = M.civ(g, { yaw: Math.atan2(-cs, sn), doing: 'look' }); M.voice('Passenger', M.rider); M.goal('Netmenders', [g[0], g[1]+1.5, g[2]]); yield* M.hear(T.end, { after: .6 }); M.done(''); L.t.say('WHERE TO'); M.sound('chime', { p: [q.x, q.y-4, q.z], gain: .5 }); yield* M.wait(1); },
  // what stays: a paper lantern every nine metres under the beam, in every street that has been given back
  glow(M, K) { if (!hang) return; const n = Math.max(M.n*3, M.lit ?? 0), c = M.W.cam.p, t = M.W.time; for (let i = 0; i < n; i++) for (let j = 0; j < hang[i].length; j++) { const p = hang[i][j], x = p[0]-c[0], z = p[2]-c[2], d = x*x+z*z; if (d > 36100) continue; const w = Math.sin(t*.8+j*1.7+i)*.05, f = d > 14400 ? (36100-d)/21700 : 1; K.spot(p[0]+w, p[1], p[2]+w, .34+.0008*Math.sqrt(d), LANTERN, .9*f, 1); } },
};
