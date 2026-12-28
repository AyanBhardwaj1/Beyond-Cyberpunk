// Page Two. A letter in three sheets is on the wind, and they come down in the wrong order. It was never posted: the wind did it. He has to say who gets it.
import { WORDS } from './words.js';
const T = WORDS.letter, HER = [-30, 28.6, 92], HIS = [-62, 14, 159.2], CREAM = [2.2, 1.75, 1.1];
// each sheet has places it goes round at. When somebody comes close it moves on, and at the last one it waits
const WAYS = [[[-36.6, 41, 110, 8]], [[-65, 41, 114, 7], [-90, 37, 127, 6], [-108, 31, 153, 5]], [[-96, 34, 150, 8], [-80, 28, 156.5, 3], [-62, 20.5, 155, 1.6]]];
const PAGE = B => { B.mat('white').box(0, 0, 0, .17, .24, .006, { cut: 0 }); B.mat('dark'); for (let i = 0; i < 6; i++) B.box(-.01-(i === 5 ? .04 : 0), .16-i*.06, .008, .125-(i === 5 ? .05 : 0), .006, .002, { cut: 0 }); };
const LADDER = B => { B.mat('wood'); for (const x of [-1, 1]) B.box(x*.24, 1.9, 0, .035, 1.9, .03, { cut: .1 }); for (let i = 0; i < 9; i++) B.box(0, .3+i*.4, 0, .22, .02, .022, { cut: .1 }); };
const EDDA = { hair: [.24, .055, .02], top: [.10, .15, .16], bottom: [.05, .055, .07], shoes: [.12, .09, .06], accent: [.5, .4, .2] }, CORIN = { hair: [.42, .41, .39], top: [.20, .12, .055], bottom: [.08, .075, .07], shoes: [.05, .045, .04], accent: [.42, .36, .25] };
const sheet = (M, i) => { const c = WAYS[i][0]; M.pg = { i, at: 0, c: [c[0], c[1], c[2]], a: 0, p: [c[0]+c[3], c[1], c[2]], it: M.item('page', PAGE, [0, -90, 0], 0, { power: .5, reach: 300, focus: c }) }; };
// a sheet of paper: round and round, up and down, quicker when it falls. It is drawn into the wake of whoever comes past
function fly(M, dt) {
  const g = M.pg, H = M.H; if (!g) return false; const w = WAYS[g.i], to = w[g.at], d = M.dist(g.p, H.p), off = M.dist(to, g.c); if (off > .1) { const k = Math.min(1, dt*10.5/off); for (let i = 0; i < 3; i++) g.c[i] += (to[i]-g.c[i])*k; } else if (g.at < w.length-1 && d < 22) g.at++;
  g.a += dt*Math.min(2.4, 6.5/to[3]); const pull = d < 9 ? (9-d)/9 : 0, slow = Math.min(1, dt*3)*(1-pull), fast = Math.min(1, dt*5)*pull, p = g.p; p[0] += (g.c[0]+Math.cos(g.a)*to[3]-p[0])*slow+(H.p[0]-p[0])*fast; p[1] += (g.c[1]+Math.sin(g.a*1.7)*Math.min(1.6, to[3]*.4)-p[1])*slow+(H.p[1]+1.1-p[1])*fast; p[2] += (g.c[2]+Math.sin(g.a)*to[3]-p[2])*slow+(H.p[2]-p[2])*fast;
  if (g.it) { g.it.p[0] = g.p[0]; g.it.p[1] = g.p[1]; g.it.p[2] = g.p[2]; g.it.yaw = g.a*1.3; M.K.place(g.it); g.it.focus = g.p; M.K.move(g.it, 0, .8, 0, .6, 0, 0, 0, Math.sin(g.a*2.3)*1.1+g.a*.7); } return M.flat(g.p, H.p) < 2.4 && Math.abs(g.p[1]-H.p[1]-1) < 2.6; }
const take = M => { const p = [...M.pg.p]; M.pg.it && (M.pg.it.hidden = true, M.pg.it.power = 0, M.pg.it.p[1] = -90, M.K.place(M.pg.it)); M.pg = null; M.light(p, 8, 20, [1, .8, .5], .3); M.sound('cloth', { p, gain: .7 }); M.W.fx?.spark?.('scrape', p, [0, -.4, 0]); };
export const letter = {
  id: 'letter', name: 'Page two', wip: true, p: [-58, 20, 126], r: 105, wide: 70, need: ['court', 'runner'], state: ['pg', 'her', 'his', 'told', 'ladder'],
  spot: M => M.n ? M.sv.how === 'dad' ? HER : HIS : M.pg ? M.pg.p : WAYS[0][0],
  set(M) {
    M.told = false; M.pg = null; const n = M.n, dad = M.sv.how === 'dad'; if (n === 0) { M.her = M.civ(HER, { yaw: .4, doing: 'look', look: EDDA }); M.his = M.civ(HIS, { yaw: Math.PI, doing: 'folded', look: CORIN }); if (M.open) sheet(M, 0); return; }
    // the second time they are at one place: he has come up a ladder, or she has gone to his door
    if (dad) { M.her = M.civ([HER[0]+.9, HER[1], HER[2]], { yaw: Math.PI/2, doing: M.over ? 'sit' : 'folded', look: EDDA }); M.his = M.civ([HER[0]+2.4, HER[1], HER[2]], { yaw: -Math.PI/2, doing: M.over ? 'sit' : 'idle', look: CORIN }); M.ladder = M.item('ladder', LADDER, [-24.75, HER[1]-2.2, HER[2]], Math.PI/2, { reach: 120 }); } else { M.her = M.civ([HIS[0]+.9, HIS[1], HIS[2]], { yaw: Math.PI, doing: 'sit', look: EDDA }); M.his = M.civ([HIS[0]-.3, HIS[1], HIS[2]], { yaw: Math.PI, doing: 'sit', look: CORIN }); } },
  sign(M, dt, free) { if (M.n) { const d = M.dist(M.her.p, M.H.p); if (free && d >= 7 && M.hint(d, 80, M.sv.how === 'dad' ? T.climbed : T.sat)) return false; return free && d < 7 && M.H.grounded; } if (!M.pg) return false; const got = fly(M, dt); if (free && !M.told && M.t > 4 && M.dist(M.pg.p, M.H.p) < 85) { M.told = true; M.say(T.hint); return false; } return free && got; },
  *run(M) {
    const { H, cast } = M, a = M.her, b = M.his; M.voice('Edda', a); M.voice('Corin', b);
    if (M.n) { const dad = M.sv.how === 'dad'; if (!dad) M.guard(() => { M.watch(b, a.p); }); yield* M.hear(dad ? T.ladder : T.step, { after: .5 }); if (dad) { cast.doing(a, 'sit'); cast.doing(b, 'sit'); } return; }
    take(M); M.say(T.two); for (const i of [1, 2]) { yield* M.wait(.5); sheet(M, i); M.goal(i === 1 ? 'Two more pages.' : 'The last page.', M.pg.p); if (i === 2) { let own = false; M.guard(() => { if (!own && M.pg?.i === 2 && M.pg.at === 2) { own = true; M.say(T.itself); } }); } yield* M.until(() => fly(M, M.W.dt)); take(M); M.done(''); M.say(i === 1 ? T.three : T.one, { after: .1 }); }
    // two people, one letter
    yield* M.hear(T.choose, { after: .5 }); let how = ''; cast.doing(a, 'raise'); M.goal('Her roof, or his door.', [HER[0], HER[1]+1.6, HER[2]]); M.second('His door', [HIS[0], HIS[1]+1.6, HIS[2]]); const give = (k, q, text) => { const d = M.dist(q.p, H.p); if (how || d > 9) return; M.attend(q); if (d < 2.6) { M.ask('use', text, q, 1.9); if (M.W.input.hit('use')) how = k; } }; M.guard(() => { give('her', a, 'Give it back'); give('dad', b, 'Give it to him'); });
    yield* M.until(() => how); M.sv.how = how; M.second(); M.done(''); const q = how === 'dad' ? b : a; M.guard(() => { if (M.dist(q.p, H.p) < 9) M.attend(q); }); cast.doing(q, 'talk'); if (how === 'dad') cast.doing(a, 'look'); yield* M.hear(how === 'dad' ? T.dad : T.her, { after: .4 }); cast.doing(q, how === 'dad' ? 'peer' : 'folded'); yield* M.wait(1); },
  rest(M) { if (M.pg) { take(M); } },
  glow(M, K) { const g = M.pg; if (!g) return; const d = M.dist(g.p, M.W.cam.p); K.spot(g.p[0], g.p[1], g.p[2], .55+d*.004, CREAM, .5, 1); if (d < 140) { const s = Math.sin(g.a), c = Math.cos(g.a), v = Math.min(1.6, .5+d*.01); for (const k of [-1, 1]) K.seg(g.p[0]+s*.5-c*.3*k, g.p[1]+k*.18, g.p[2]-c*.5-s*.3*k, g.p[0]+s*(1.2+v)-c*.3*k, g.p[1]+k*.22, g.p[2]-c*(1.2+v)-s*.3*k, .035, CREAM, .22, 0); } },
};
