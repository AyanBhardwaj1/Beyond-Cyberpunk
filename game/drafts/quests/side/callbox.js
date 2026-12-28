// The Call Box. Somebody says the door is stuck. It is not. He can pull it open, or he can stand in the rain for a while.
import { WORDS } from './words.js';
import { CALLBOX as Q } from './spots.js';
import { damp } from '../../engine/math.js';
const T = WORDS.callbox, S = Math.sin(Q.yaw), C = Math.cos(Q.yaw), at = (x, z, y = 0) => [Q.p[0]+x*C+z*S, Q.p[1]+y, Q.p[2]-x*S+z*C];
// a box of iron and glass with a lit roof, a shelf, a hand set on a hook; part 1 is the door, hung on its left side
const SHAPE = B => {
  B.mat('stone').box(0, .06, 0, .74, .06, .74, { cut: .1 }); B.mat('teal'); for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(x*.62, 1.24, z*.62, .055, 1.14, .055, { cut: .2 }); B.box(0, 2.44, 0, .72, .11, .72, { cut: .2 }); B.mat('dark').box(0, 2.60, 0, .60, .05, .60, { cut: .3 }); B.mat('warm').box(0, 2.44, .725, .44, .055, .008, { cut: 0 }); B.box(0, 2.44, -.725, .44, .055, .008, { cut: 0 }); for (const x of [-1, 1]) B.box(x*.725, 2.44, 0, .008, .055, .44, { cut: 0 }); B.mat('white').box(0, 2.325, 0, .30, .012, .30, { cut: 0 });
  // glass in small panes: only the bars are built, so that whoever is inside is seen
  B.mat('teal'); const bars = (f, n = 4) => { for (let i = 0; i <= n; i++) { const y = .30+i*(1.98/n); f(y); } }; for (const s of [-1, 1]) { bars(y => B.box(s*.62, y, 0, .022, .022, .58, { cut: 0 })); for (const z of [-.2, .2]) B.box(s*.62, 1.28, z, .014, 1.0, .014, { cut: 0 }); B.box(s*.62, .20, 0, .03, .11, .58, { cut: 0 }); } bars(y => B.box(0, y, -.62, .58, .022, .022, { cut: 0 })); B.box(0, .20, -.62, .58, .11, .03, { cut: 0 });
  B.mat('dark').box(-.28, 1.35, -.52, .16, .24, .07, { cut: .15 }); B.mat('steel').box(-.28, 1.44, -.445, .10, .08, .01, { cut: 0 }); B.mat('coral').bar([-.05, 1.52, -.48], [-.05, 1.26, -.48], .05); B.mat('wood').box(.22, 1.02, -.46, .30, .02, .13, { cut: .1 });
  B.of(1).mat('teal').box(0, .22, .62, .55, .13, .03, { cut: 0 }); for (const x of [-1, 1]) B.box(x*.53, 1.24, .62, .035, 1.08, .032, { cut: .1 }); bars(y => B.box(0, y+.03, .62, .52, .020, .02, { cut: 0 })); B.box(0, 1.28, .62, .014, 1.0, .014, { cut: 0 }); B.mat('steel').bar([.44, 1.05, .69], [.44, 1.35, .69], .035); B.of(0);
};
let walls = null, door = null;
export const callbox = {
  id: 'callbox', name: 'The call box', wip: true, roam: true, p: Q.p, r: 90, wide: 20, need: ['first'], state: ['who', 'box', 'said'],
  set(M) {
    const solid = M.W.city.solid; if (!walls) { const w = (x, z, hx, hz) => solid.add({ c: at(x, z, 1.25), h: [hx, 1.25, hz], yaw: Q.yaw, kind: 'building' }); walls = [w(-.66, 0, .05, .7), w(.66, 0, .05, .7), w(0, -.66, .7, .05)]; door = solid.add({ c: at(0, .66, 1.25), h: [.6, 1.2, .05], yaw: Q.yaw, kind: 'building', moving: true, vel: [0, 0, 0] }); }
    M.box = M.item('callbox', SHAPE, Q.p, Q.yaw, { mood: 1, focus: at(0, 1.6, 1.4) }); M.open1 = M.n && M.sv.how === 'loud' ? 1.9 : 0; M.k = M.open1; shut(M, M.k); M.t1 = 0; M.told = false; const look = { hair: [.05, .025, .015], top: [.42, .30, .055], bottom: [.06, .065, .09], shoes: [.35, .33, .3], accent: [.1, .15, .2] };
    if (M.open) M.who = M.civ(at(0, 0, .15), { yaw: Q.yaw+Math.PI, doing: 'huddle', look }); else if (M.over && M.sv.how !== 'loud') M.who = M.civ(at(2.1, 1.4), { yaw: Q.yaw+.5, doing: 'lean', look }); },
  sign(M, dt, free) { swing(M, dt); const d = M.dist(Q.p, M.H.p); if (free && !M.told && M.t > 4 && d < 75) { M.told = true; M.say(T.hint); } return free && d < 5.2 && M.H.grounded; },
  *run(M) {
    const { H } = M, a = M.who; M.voice('Resident', a); M.guard(dt => swing(M, dt)); M.cast.doing(a, 'folded'); const face = () => { M.attend(a); }; M.guard(face); let pulled = false, still = 0, gone = 0, wait = false;
    M.on('burst', e => { if (M.dist(e.p, Q.p) < 6) pulled = true; }); M.guard(dt => { const d = M.dist(Q.p, H.p); gone = d > 13 ? gone+dt : 0; if (pulled || !wait) return; if (d < 2.3 && H.state !== 'attack') { M.ask('use', 'Pull the door open', at(.4, .7), 1.2); if (M.W.input.hit('use')) pulled = true; } });
    M.goal('Somebody is stuck in a call box.', at(0, 0, 1)); yield* M.hear(T.talk, { after: .3, or: () => pulled || gone > 3 }); wait = true; if (!pulled) yield* M.hear(T.choose, { after: .3, or: () => pulled || gone > 3 }); M.goal('Pull the door open, or keep them company.', at(0, 0, 1));
    M.say(T.wait, { after: 1.6, gap: 1.5 }); while (!pulled && gone < 3 && M.X.radio.busy) yield; if (!pulled && gone < 3) yield* M.until(() => pulled || gone > 3, 3.2);
    if (gone >= 3 && !pulled) { M.hush(); M.say(T.left); M.done(''); yield* M.wait(3); M.leave(); return; }
    M.done(''); if (pulled) {
      M.hush(); M.sv.how = 'loud'; M.open1 = 1.9; M.W.fx?.spark?.('heavy', at(-.5, .7, 1.2), [S, 0, C]); M.sound('heavy0', { p: Q.p, gain: .7 }); M.H.shake?.(.2, [0, -1, 0]); yield* M.wait(.35); M.cast.doing(a, 'startled'); M.say(T.loud, { after: .1 }); yield* M.wait(.8); M.guards0 = true; M.who = null; M.cast.doing(a, 'idle'); a.p[0] = at(0, .9)[0]; a.p[2] = at(0, .9)[2]; M.cast.leave(a, at(9, 16)); yield* M.wait(6);
    } else {
      M.sv.how = 'quiet'; M.open1 = 1.5; yield* M.wait(.9); M.cast.doing(a, 'idle'); const to = at(.35, 1.75); let k = 0; const from = [...a.p]; while (k < 1) { k = Math.min(1, k+M.W.dt/1.5); a.p[0] = from[0]+(to[0]-from[0])*k; a.p[2] = from[2]+(to[2]-from[2])*k; a.p[1] = Q.p[1]+.13*(1-k); yield; } yield* M.hear(T.out, { after: .3 }); M.open1 = 0; M.cast.doing(a, 'thanks'); yield* M.wait(2.4); M.cast.doing(a, 'folded');
    } },
  rest(M, dt) { swing(M, dt); const d = M.dist(Q.p, M.H.p); if (M.said || M.again || !M.over || M.t < 2 || M.X.radio.busy) return; if (M.sv.how === 'loud' ? d < 30 : d < 5) { M.said = true; if (M.sv.told) return; M.sv.told = 1; if (M.who) M.voice('Resident', M.who); M.say(M.sv.how === 'loud' ? T.broken : T.after); M.write(); } if (M.who && d < 12) M.attend(M.who); },
};
function shut(M, k) { if (M.box && M.K) M.K.move(M.box, 1, 0, 1, 0, -.56, 0, .62, k); if (door) M.W.city.solid.move(door, ...(k > .4 ? [Q.p[0], -500, Q.p[2]] : at(0, .66, 1.25)), Q.yaw); }
function swing(M, dt) { M.t1 += dt; if (M.box) M.box.power = M.sv.how === 'loud' && Math.sin(M.t1*23)*Math.sin(M.t1*5.1) > .55 ? .15 : 1; if (Math.abs(M.k-M.open1) < .002) return; M.k = damp(M.k, M.open1, M.open1 > 1.7 ? 9 : 2.6, dt); shut(M, M.k); }
