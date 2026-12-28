// Potatoes. Tamsin's brother stands at the bottom of his own stairs. She is on the roof. The roofs of the third mission once more, and this time nobody is being caught who does not want to be.
import { WORDS } from './words.js';
const T = WORDS.ned, at = (x, y, z) => [x, y, z], leap = (x, y, z) => Object.assign([x, y, z], { leap: true });
const DOOR = [-44.4, 7, 49], TOP = [-34, 31.8, 50], SHE = [-31, 31.8, 45], HOME = [-33.4, 21.4, -41], LAND = [-34, 21.6, .4], WINDOW = [-39, 38, 50];
const WAY = [at(-33, 31.8, 42.6), leap(-33.9, 25, 30.6), at(-33.5, 25, 16.4), leap(...LAND), at(-39.3, 21.6, -6.1), at(-38.4, 21.6, -13.6), leap(-37, 21, -22.6), at(-32, 21, -30), at(-33.4, 21.3, -39.6)], SHORT = [at(-33, 31.8, 42.6), leap(-33.9, 25, 30.6), at(-33.5, 25, 16.4), leap(-33.8, 22.6, 7.4)];
const LOOK = { hair: [.10, .035, .012], top: [.06, .10, .17], bottom: [.06, .055, .05], shoes: [.42, .40, .36], accent: [.5, .16, .10] };
const people = (M, a, b, yaw = 0) => { M.ned = M.civ(a, { yaw, doing: 'folded', look: LOOK }); M.tam = M.foe('choir_blade', b, { hands: true, yaw }); M.tam.team = 'civ'; M.tam.peace = true; M.tam.alert = 0; };
const busy = (M, a) => { const s = M.cast.live.get(a); return s?.how === 'course' && !(s.done && !(a.m.hop > 0)); };
export const ned = {
  id: 'ned', name: 'Potatoes', wip: true, need: ['nine'], r: 95, wide: 70, state: ['ned', 'tam', 'told'], p: M => M.n ? HOME : DOOR, offer: { lines: T.see, text: 'Somebody is about to knock.' },
  set(M) { if (M.over) { people(M, [HOME[0]+.6, HOME[1], HOME[2]+1], [HOME[0]-.6, HOME[1], HOME[2]+1], 0); for (const a of [M.ned, M.tam]) M.cast.doing(a, 'sit'); return; } people(M, DOOR, SHE, Math.PI/2); M.told = false; },
  sign(M, dt, free) { M.cast.look(M.ned, WINDOW, .5); const d = M.dist(DOOR, M.H.p); if (free && !M.told && M.t > 3 && d < 80) { M.told = true; M.say(T.see); } return free && d < 5 && M.H.grounded; },
  *run(M) {
    const { H, cast } = M, a = M.ned, b = M.tam; M.voice('Ned', a); M.voice('Tamsin', b); let talk = true; M.guard(() => { a.hp = a.maxHp; b.hp = b.maxHp; b.alert = 0; if (talk) { M.attend(a); if (M.dist(b.p, H.p) < 16) { cast.face(b, a.p); cast.look(b, a.p, .5); } } });
    yield* M.hear(T.ned, { after: .3 }); cast.doing(a, 'talk'); yield* M.hear(T.ask, { after: .3 });
    // he takes the stairs of the house. When he comes out at the top, Reid is there before him
    talk = false; M.goal('The roof.', [SHE[0], SHE[1]+1.5, SHE[2]]); cast.walk(a, [-42.6, 7, 49], 1.6, .5); yield* M.until(() => M.dist(a.p, H.p) > 15 || H.p[1] > 22); a.hidden = true; yield* M.until(() => H.p[1] > 30 && M.flat(SHE, H.p) < 15); a.hidden = false; cast.put(a, TOP, { yaw: 2.5 }); M.done(''); talk = true;
    yield* M.until(() => H.grounded && M.dist(b.p, H.p) < 13, 20); yield* M.hear(T.tamsin, { after: .3 }); talk = false;
    // she runs, he follows, and he comes up short on the wide one
    M.goal('Keep up with them.', a.p); const gap = () => M.dist(a.p, b.p), far = () => M.dist(a.p, H.p); cast.course(b, WAY, () => gap() > 24 ? 0 : gap() > 12 ? 5.5 : 8.2); yield* M.wait(.9); cast.course(a, SHORT, () => far() > 40 ? 0 : far() > 22 ? 5 : 7.6); M.say(T.run.slice(0, 4), { after: .5 });
    yield* M.until(() => !busy(M, a) || a.p[2] < 8.6, 40); cast.drop(a, { ground: 7, push: [-1.5, 0, 1], least: 4.5, most: 12, late: () => { M.hush(); M.say(T.missed); M.fail(); } }); M.goal('Catch him.', a.p); if (!(yield* M.catches(a))) { yield* M.wait(6); return; }
    M.goal('Set him down on her roof.', LAND); M.say(T.fell, { after: .2 }); yield* M.setDown(a, LAND, 9); M.done(''); cast.doing(a, 'huddle'); yield* M.hear(T.caught, { after: .5 }); cast.doing(a, 'idle');
    M.goal('Keep up with them.', a.p); const rest = WAY.slice(4); if (!busy(M, b) && M.dist(b.p, HOME) > 8) cast.course(b, rest, () => gap() > 24 ? 0 : 7.4); cast.course(a, rest, () => far() > 40 ? 0 : far() > 22 ? 5 : 7.2); M.say(T.run.slice(4), { after: .3 }); yield* M.until(() => !busy(M, a) && !busy(M, b), 60);
    for (const [q, p] of [[a, [HOME[0]+.7, HOME[1], HOME[2]+1.6]], [b, [HOME[0]-.7, HOME[1], HOME[2]+.6]]]) { cast.live.delete(q); if (M.dist(q.p, p) > 14) cast.put(q, p); else cast.walk(q, p, 1.6, .4); }
    M.goal('Home.', [HOME[0], HOME[1]+1.5, HOME[2]]); yield* M.until(() => M.dist(HOME, H.p) < 11 && H.grounded, 40); M.done(''); M.guard(() => { cast.face(a, b.p); cast.face(b, a.p); }); yield* M.hear(T.home, { after: .4 }); cast.doing(a, 'sit'); cast.doing(b, 'sit'); },
  rest(M) { if (M.sv.told || M.t < 3 || M.X.radio.busy || M.dist(HOME, M.H.p) < 26) return; M.sv.told = 1; M.say(T.after); M.write(); },
};
