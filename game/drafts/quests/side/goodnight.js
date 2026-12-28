// Good Night. A window blinks three times at him, and waits. Three visits: he answers; it says no; the whole street says it.
import { WORDS } from './words.js';
import { WINDOWS } from './spots.js';
const T = WORDS.goodnight, W9 = WINDOWS.list, N = WINDOWS.n, WARM = [3.4, 1.7, .55], ON = .24, OFF = .26;
const mid = W9.reduce((s, p) => s.map((v, i) => v+p[i]/W9.length), [0, 0, 0]), first = WINDOWS.first;
// what each window is doing: a list of { i, n: how often, t }. A long light is n = 0
const blink = (M, i, n, wait = 0) => { M.q.push({ i, n, t: -wait }); }, lit = q => { const t = q.t; return t < 0 ? 0 : q.n ? (t < q.n*(ON+OFF) && t%(ON+OFF) < ON ? 1 : 0) : t < 1.6 ? 1-Math.max(0, t-1.1)*2 : 0; };
const run = (M, dt) => { M.lv.fill(0); for (let k = M.q.length-1; k >= 0; k--) { const q = M.q[k]; q.t += dt; if (q.t > (q.n ? q.n*(ON+OFF) : 1.6)) { M.q.splice(k, 1); continue; } M.lv[q.i] = Math.max(M.lv[q.i], lit(q)); } };
// one press, one flash of the whole suit
const flash = M => { const p = M.H.p, c = [p[0], p[1]+1.2, p[2]]; M.taps++; M.gap = 0; M.light(c, 13, 46, [1, .66, .3], .22); M.W.fx?.wave?.(c, 7, 26, [1.6, .8, .25], { width: .5 }); M.sound('lamp', { p: c, gain: .4 }); };
const talk = (M, i, text = 'Answer with your light') => { const p = W9[i]; if (M.dist(p, M.H.p) > 95 || M.H.hp <= 0) return; if (M.gap > .5 || !M.taps) M.ask('use', text, p, 1.1); if (M.W.input.hit('use')) flash(M); };
function* answer(M, i, n, wrong, text) { let miss = 0; for (;;) { M.taps = 0; M.gap = 9; let t = 0; while (!M.taps || M.gap < .85) { M.gap += M.W.dt; t += M.W.dt; talk(M, i, text); if (t > 5 && !M.taps) { t = 0; if (n === 3) blink(M, i, 3); } yield; } if (M.taps === n) { M.taps = 0; return; } if (++miss === 1 && wrong) M.say(wrong); yield* M.wait(.5); if (n === 3) blink(M, i, 3); yield* M.wait(1.2); } }
// the roof over the windows, a step in from its edge
const roof = M => { const p = W9.reduce((a, b) => b[1] > a[1] ? b : a), x = p[0]-N[0]*1.2, z = p[2]-N[2]*1.2, g = M.W.city.solid.ground(x, p[1]+45, z, 60); return [x, g ? g.p[1] : p[1]+4, z]; };
const order = f => W9.map((_, i) => i).sort((a, b) => Math.hypot(...W9[a].map((v, i) => v-W9[f][i]))-Math.hypot(...W9[b].map((v, i) => v-W9[f][i])));
let house = null; const dark = M => { house ??= M.W.city.blockAt(mid).lamps; for (const l of house) l.charge = 0; };
// a small bay window: sill, frame, six panes that are lit from inside, a lead roof
const BAY = B => { B.mat('stone').box(0, -1.02, .20, 1.02, .09, .34, { cut: .2 }); B.mat('iron').box(0, 1.03, .20, 1.0, .06, .32, { cut: .3 }); B.box(0, 1.14, .13, .82, .06, .22, { cut: .3 }); B.mat('wood'); for (const x of [-.90, -.30, .30, .90]) B.box(x, 0, .42, .05, .96, .05, { cut: .15 }); for (const y of [-.90, .22, .90]) B.box(0, y, .42, .92, .045, .045, { cut: .1 }); for (const x of [-1, 1]) B.box(x*.90, 0, .06, .05, .96, .05, { cut: 0 }); B.mat('warm'); for (const x of [-.60, 0, .60]) { B.box(x, -.34, .40, .26, .52, .010, { cut: 0 }); B.box(x, .56, .40, .26, .31, .010, { cut: 0 }); } for (const x of [-1, 1]) B.box(x*.90, 0, .24, .010, .86, .14, { cut: 0 }); };
export const goodnight = {
  id: 'goodnight', name: 'Good night', wip: true, roam: true, p: mid, r: 150, wide: 15, far: 260, need: [null, 'beat', 'home'], state: ['bays', 'q', 'lv', 'who', 'seen', 'found'],
  spot: () => W9[first],
  set(M) { M.bays = W9.map((p, i) => M.item('bay', BAY, p, Math.atan2(N[0], N[2]), { power: 0, reach: 260, focus: [p[0]+N[0]*2, p[1], p[2]+N[2]*2] })); M.q = []; M.lv = new Float64Array(W9.length); M.t0 = 1.5; M.taps = 0; M.gap = 9; M.seen = 0; M.told = false; if (M.open && M.n === 1) M.who = M.civ(roof(M), { yaw: Math.atan2(N[0], N[2]), doing: 'sit', look: { hair: [.10, .035, .012], top: [.30, .10, .055], bottom: [.05, .055, .08], shoes: [.3, .3, .28], accent: [.45, .2, .06] } }); },
  sign(M, dt, free) { run(M, dt); if ((M.t0 -= dt) < 0) { M.t0 = 4.2; blink(M, first, 3); } if (M.n === 2) dark(M); const p = W9[first]; if (M.sees(p, 92, .93)) M.seen += dt; if (free && M.n && M.hint(M.dist(p, M.H.p), 95, T[M.n+1].hint)) return false; if (free && !M.told && M.n === 0 && M.t > 14 && M.dist(p, M.H.p) < 95) { M.told = true; M.say(T.hint); return false; } return free && (M.seen > 1.1 || M.dist(p, M.H.p) < 11); },
  *run(M) {
    const { H } = M, w = W9[first]; let hold = true; M.guard(dt => { run(M, dt); if (M.n === 2 && hold) dark(M); });
    if (M.n === 0) {
      blink(M, first, 3); M.goal('Somebody is signalling.', w); M.say(T[1].see); yield* answer(M, first, 3, T[1].wrong); M.done(''); yield* M.wait(.5); blink(M, first, 0); blink(M, first, 3, 2); yield* M.hear(T[1].yes, { after: .4 });
      blink(M, first+1, 0, .2); blink(M, first, 1, .9); yield* M.wait(1.5); yield* M.hear(T[1].off, { after: .4 });
    } else if (M.n === 1) {
      const a = M.who, up = [a.p[0], a.p[1], a.p[2]]; M.goal('Your window is up again.', w); M.say(T[2].see); yield* answer(M, first, 3); blink(M, first, 0, .3); yield* M.hear(T[2].ask, { after: .3 }); M.goal('Two flashes: are you all right?', w); yield* answer(M, first, 2, null, 'Ask: two flashes'); M.done(''); yield* M.wait(.9); blink(M, first, 1); M.say(T[2].no, { after: .9 }); yield* M.wait(3.6);
      const path = W9.map((p, i) => i).filter(i => W9[i][1] >= w[1]-.5).sort((x, y) => W9[x][1]-W9[y][1]); let t = 0; M.found = false; M.guard(dt => { if (M.found) return; if ((t -= dt) < 0) { t = path.length*.22+1.1; path.forEach((i, k) => blink(M, i, 1, k*.22)); } }); M.say(T[2].up, { after: .4 }); M.goal('Where the windows point.', [up[0], up[1]+1, up[2]]);
      yield* M.until(() => M.dist(up, H.p) < 4.2); M.found = true; M.done(''); M.voice('Resident', a); M.guard(() => M.watch(a, H.p, 1.5)); yield* M.hear(T[2].talk, { after: .4 }); yield* M.hear(T[2].end, { after: .5 });
      M.cast.doing(a, 'idle'); yield* M.wait(.8); for (let k = 0; k < 3; k++) { M.light([a.p[0], a.p[1]+1.2, a.p[2]], 9, 26, [1, .7, .35], .24); yield* M.wait(.5); } blink(M, first, 3, .4); blink(M, first+1, 3, .55); M.say(T[2].done, { after: 1.2 }); yield* M.wait(3);
    } else {
      M.goal('One window is on.', w); M.say(T[3].see); yield* answer(M, first, 3); M.done(''); const l = order(first); l.forEach((i, k) => blink(M, i, 3, .8+k*.42)); yield* M.wait(1.2+l.length*.42); hold = false; for (const q of M.W.city.blockAt(mid).lamps) q.charge = 1; M.W.fx?.wave?.(mid, 60, 26, [2.2, 1.1, .3], { width: 1.6 }); H.gain?.(30); l.forEach((i, k) => { blink(M, i, 0, .3+k*.2); blink(M, i, 3, 5+k*.3); }); yield* M.hear(T[3].yes, { after: .3 });
    } },
  // from then on the street says good night whenever he comes by
  rest(M, dt) { run(M, dt); M.gap += dt; if ((M.t0 -= dt) > 0) return; if (M.n < 3) { M.t0 = 24; if (M.n) blink(M, first, 1); return; } M.t0 = 17; if (M.dist(mid, M.H.p) < 95) order(first).forEach((i, k) => blink(M, i, 3, k*.33)); },
  glow(M, K) { for (let i = 0; i < W9.length; i++) { const k = M.lv?.[i] ?? 0; if (M.bays?.[i]) M.bays[i].power = .035+k*1.5; if (k < .02) continue; const p = W9[i]; K.spot(p[0]+N[0]*.35, p[1], p[2]+N[2]*.35, 2.6, WARM, k*.55); K.spot(p[0]+N[0]*.4, p[1], p[2]+N[2]*.4, 1.0, WARM, k*1.4); } },
};
