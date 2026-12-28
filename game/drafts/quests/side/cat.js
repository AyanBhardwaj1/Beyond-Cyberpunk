// Overtime. Teo went up the sleeping crane after a cat. The cat has come down by itself. For fourteen months he has been a voice in the ear; tonight he sees what he has been describing.
import { WORDS } from './words.js';
import { damp } from '../../engine/math.js';
const T = WORDS.cat, MAST = [56, 37.7, 114], HOME = [103.4, 0, -86], CATS = [104.9, 0, -84.4];
// over his own window, over the market, and slowly over Kite Row, where his mother used to stop at her last lamp
// up: he has to stand or hang at least that high, on the high road or on a roof. From the street there is nothing to see
const ROUND = [{ p: [84, 45.5, -64], r: 34, up: 36, text: 'Nine Doors, from above.' }, { p: [48, 45.5, -88], r: 38, up: 36, text: 'The market, from above.' }, { p: [-123, 60.7, 90], r: 46, up: 41, text: 'Kite Row, from above. Slowly.' }];
const CAT = B => { B.mat('dark'); B.box(0, .10, -.06, .095, .10, .13, { cut: .5 }); B.box(0, .20, .04, .07, .12, .08, { cut: .5 }); for (const x of [-1, 1]) B.box(x*.045, .07, .13, .022, .07, .022, { cut: .3 }); B.of(1); B.box(0, .37, .09, .068, .058, .062, { cut: .5 }); for (const x of [-1, 1]) B.box(x*.042, .44, .08, .018, .028, .010, { cut: .2 }); B.mat('warm'); for (const x of [-1, 1]) B.box(x*.026, .385, .152, .010, .008, .003, { cut: 0 }); B.of(2).mat('dark'); for (let i = 0; i < 5; i++) B.box(.03+i*.045, .035, -.17-.02*Math.sin(i*1.4), .026, .024, .024, { cut: .5 }); B.of(0); };
let hill = null; const lampsOf = M => hill ??= M.W.city.lamps.filter(l => M.flat(l.p, ROUND[2].p) < 58).sort((a, b) => (a.p[1]*2+Math.hypot(a.p[0]+20, a.p[2]-92))-(b.p[1]*2+Math.hypot(b.p[0]+20, b.p[2]-92)));
export const cat = {
  id: 'cat', name: 'Overtime', wip: true, need: ['nine'], r: 175, wide: 420, state: ['crane', 'teo', 'told', 'puss', 'near', 'lit'], p: M => M.n ? HOME : MAST, offer: { lines: T.call, text: 'Not an emergency.' },
  spot: M => !M.n && M.teo && !M.teo.gone ? M.teo.p : M.p,
  set(M) {
    M.told = M.near = false; if (M.n) { M.teo = M.civ([HOME[0]+1.6, 0, HOME[2]+.6], { yaw: -Math.PI/2, doing: 'lean', voice: 'Teo' }); M.puss = M.item('cat', CAT, CATS, -1.4, { reach: 60 }); return; }
    if (M.H.figure === 'halflight') M.H.bare?.load?.(); if (M.W.actors.some(a => a.figure === 'cradle') || !M.W.foes?.cradle) return; const c = M.crane = M.W.foes.cradle(MAST, { asleep: true, yaw: .6 }); if (!c) return; M.last(() => { c.stop(); }); M.teo = M.X.cast.civ([MAST[0]-1.25, c.top+.02, MAST[2]-1.25], { yaw: 2.4, doing: 'huddle', voice: 'Teo' }); M.keep(M.teo); M.teo.p[1] = c.top+.02; },
  sign(M, dt, free) {
    const a = M.teo; if (!a) return false; if (a.gone) { M.again = true; return false; } hold(M); if (free && !M.told && M.t > 2) { M.told = true; M.say(T.call); return false; } const d = M.dist(a.p, M.H.p); if (M.told && !M.near && d < 24 && !M.X.radio.busy) { M.near = true; M.say(T.near); } return free && M.told && d < 4.6 && M.H.grounded; },
  *run(M) {
    const { H, W, cast } = M, a = M.teo; M.voice('Teo', a); let up = false; M.guard(() => { if (!up) { hold(M); M.attend(a); } }); M.hush(); H.bare?.(true, 1.2); H.bare?.look?.(a); M.end(() => H.bare?.(false, .8)); yield* M.hear(T.arrive, { after: .3 }); cast.doing(a, 'idle'); yield* M.press(a, 'Take him up', 2.6, 1.9); H.bare?.(false, .5); cast.carry(a); up = true; yield* M.hear(T.up, { after: .3 });
    // set down on some other roof: he says so, and waits to be taken up again. Let go of: he says that as well
    let off = 0, wrong = false; M.guard(dt => { if (cast.carried === a || a.gone) { off = 0; return; } const how = cast.live.get(a)?.how; if (how === 'fall') { if (!off) M.say(T.slip); off = 1; return; } if (cast.place && M.flat(a.p, HOME) < 7) return; off += dt; if (off > .8 && !wrong && !M.X.radio.busy) { wrong = true; M.say(T.wrong); } if (M.dist(a.p, H.p) < 2.6) { M.ask('use', 'Take him up', a, 1.9); if (W.input.hit('use')) { cast.carry(a); off = 0; } } M.attend(a); });
    M.lit = -1; const l = lampsOf(M); M.guard(dt => { if (M.lit < 0) { if (M.flat(ROUND[2].p, H.p) < 210) for (const q of l) q.charge = Math.max(.06, q.charge-dt*.8); return; } M.lit += dt*l.length/9; for (let i = 0; i < l.length; i++) l[i].charge = i < M.lit ? 1 : Math.min(l[i].charge, .06); });
    for (let i = 0; i < 3; i++) {
      const q = ROUND[i]; M.goal(q.text, q.p); yield* M.until(() => cast.carried === a && M.flat(q.p, H.p) < q.r && H.p[1] > q.up); M.done('');
      if (i === 2) { M.lit = 0; let k = 0; M.guard(dt => { const n = Math.floor(M.lit); if (n > k && k < l.length && n%3 === 0) { M.sound('lamp', { p: l[Math.min(n, l.length-1)].p, gain: .35, rate: .8+.5*n/l.length }); } k = n; }); H.gain?.(40); }
      yield* M.hear(T.round[i], { after: i === 2 ? 1.1 : .2 }); }
    M.goal('Take him home.', [HOME[0], HOME[1]+1.6, HOME[2]]); M.puss = M.item('cat', CAT, CATS, -1.4, { reach: 60 }); yield* M.setDown(a, HOME, 7); M.done(''); cast.doing(a, 'idle'); yield* M.wait(.8); cast.look(a, [CATS[0], .3, CATS[2]], 3); cast.face(a, CATS); yield* M.wait(1.2); up = false; hold(M, true); yield* M.hear(T.down, { after: .3 }); },
  rest(M, dt) { if (M.puss && M.K) { const t = M.t; M.K.move(M.puss, 1, 0, 1, 0, 0, .3, .06, .5*Math.sin(t*.31)*Math.max(0, Math.sin(t*.11))); M.K.move(M.puss, 2, 0, 1, 0, 0, 0, -.16, .35*Math.sin(t*.9)); } if (!M.sv.told && !M.again && M.t > 2 && !M.X.radio.busy) { M.sv.told = 1; M.say(T.after); M.write(); } },
};
// the crane is asleep, but its floors move a little: he stays where he stands
function hold(M, down) { const a = M.teo; if (down || !a || a.gone || !M.crane || M.cast.live.has(a)) return; a.p[0] = MAST[0]-1.25; a.p[1] = M.crane.top+.02; a.p[2] = MAST[2]-1.25; a.v[0] = a.v[1] = a.v[2] = 0; a.grounded = true; }
