// Lights Out. Everybody asks him for light. One night nurse asks him to take it away. Four doors, a little light for each, and the street stays dark for good.
import { WORDS } from './words.js';
const T = WORDS.nurse, P = [-81.6, 0, -70], DOORS = [[-83.4, 0, -76], [-83.4, 0, -69.5], [-83.4, 0, -63], [-83.4, 0, -57]], R = 30;
// the street has two sides, and each side is a block of its own: he takes the light out of the block he stands in
const ACROSS = [-72.5, 0, -66]; let sides = null, wait = 0; const both = M => sides ??= [P, ACROSS].map(q => M.W.city.blockAt(q).lamps.filter(l => l.kind !== 'window' && Math.hypot(l.p[0]-P[0], l.p[2]-P[2]) < R && l.p[1] < 13)), list = M => list.all ??= both(M).flat(), share = (M, l = list(M)) => { let s = 0; for (const q of l) s += q.charge; return s/Math.max(1, l.length); };
const LOOK = { hair: [.32, .30, .28], top: [.40, .42, .42], bottom: [.36, .38, .38], shoes: [.45, .44, .42], accent: [.05, .16, .18] };
export const nurse = {
  id: 'nurse', name: 'Lights out', wip: true, p: P, r: 85, wide: 25, need: ['court'], state: ['who', 'told', 'dim'],
  // what stays: this one street sleeps. Nothing over a glow, whenever he comes by
  always(M, dt) { if (M.n < 1 || (wait -= dt) > 0) return; wait = .5; for (const l of list(M)) if (l.charge > .12) l.charge = Math.max(.12, l.charge-.2); },
  set(M) { M.told = false; M.who = M.civ(M.over ? DOORS[3] : P, { yaw: Math.PI/2, doing: M.over ? 'lean' : 'folded', look: LOOK }); },
  sign(M, dt, free) { const d = M.dist(P, M.H.p); if (free && !M.told && M.t > 4 && d < 70) { M.told = true; M.say(T.hint); } return free && d < 5 && M.H.grounded; },
  *run(M) {
    const { H, cast } = M, a = M.who; M.voice('Nurse', a); let talk = true; M.guard(() => { if (talk && M.dist(a.p, H.p) < 12) M.attend(a); }); cast.doing(a, 'talk'); yield* M.hear(T.talk, { after: .3 }); cast.doing(a, 'folded'); M.say(T.go, { after: .3 }); M.goal('Put the street out.', null);
    { let held = false; M.guard(() => { if (!held && share(M) > .12) M.ask('drain', 'Take the light', H, 2.2); }); const S = both(M), dark = i => share(M, S[i]) < .12; let shown = -1; while (!dark(0) || !dark(1)) { const i = dark(0) ? 1 : dark(1) ? 0 : -1, far = M.dist(P, H.p) > R; if (i !== shown && i >= 0) { shown = i; M.goal(i ? 'The other side as well.' : 'And this side.', i ? ACROSS : P); } else if (i < 0 && far && shown !== 2) { shown = 2; M.goal('Put the street out.', P); } if (i >= 0) for (const l of S[1-i]) l.charge = Math.min(l.charge, .05); yield; } held = true; }
    // it does not come back while they go round
    M.guard(() => { for (const l of list(M)) if (l.charge > .05) l.charge = .05; }); M.done('Quiet.'); yield* M.until(() => M.dist(a.p, H.p) < 9, 30); yield* M.hear(T.dark, { after: 1.2 }); talk = false;
    for (let i = 0; i < DOORS.length; i++) {
      cast.walk(a, DOORS[i], 1.5, .4); cast.doing(a, 'idle'); M.goal(i ? 'The next door.' : 'Go round with the nurse. A little light.', a.p); yield* M.until(() => cast.there(a) && M.dist(a.p, H.p) < 3.4); cast.face(a, [DOORS[i][0]-3, 0, DOORS[i][2]]); cast.doing(a, 'search');
      yield* M.press(a, 'A little light', 3.4, 1.9); H.spend?.(5); let on = 1; M.guard(dt => { if (on > 0 && Math.floor(on*8) !== Math.floor((on -= dt*.22)*8)) M.light([H.p[0], H.p[1]+1.1, H.p[2]], 5, 7*Math.max(0, on), [1, .6, .26], .5); }); yield* M.hear(T.door[i], { after: .5 }); on = 0; }
    M.done(''); talk = true; cast.doing(a, 'talk'); yield* M.hear(T.end, { after: .4 }); cast.doing(a, 'lean'); },
  rest(M) { if (M.sv.told || M.again || M.t < 3 || M.X.radio.busy || M.dist(P, M.H.p) > 45) return; M.sv.told = 1; M.say(T.after); M.write(); },
};
