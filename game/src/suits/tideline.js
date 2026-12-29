// Tideline: teal and white, a climber's kit with a coil of light line on one shoulder. No wings at all: he lives between the walls, on the longest swings,
// kicks off one wall and jumps again in the air, keeps his speed over everything he vaults, and his hands are the fastest there are.
// In a fight he has two hooks on one line: they pull somebody out of a group, take feet away, and the line itself is the weapon that reaches three metres.
// Undertow (Z): the line sweeps a whole circle and pulls everybody in it off their feet, towards him.
import { clamp } from '../engine/math.js';
import { hyp } from './parts/len.js';
const x = k => v => v*k, by = ['halflight'];
const quick = { l: { at: [.12, .30], pitch: 10, yaw: 6 }, r: { at: [.15, -.28], pitch: 34, yaw: 20 } }, long = { l: { at: [.13, .50], yaw: 4 }, r: { at: [.15, -.50], pitch: 56, yaw: 16 } }, low = { l: { at: [.24, .22], pitch: 16, yaw: 20 }, r: { at: [.26, -.26], pitch: 30, yaw: 30 } };

const clips = {
  // a short hook with the front hand, the steel in the fist
  td_flick: { keys: [[0, {}],
    [.5, { ...quick, hip: [-.02, -.12, -.02], hr: [8, -16, 0], sp: [4, -8, 0], ch: [2, -10, 0], hd: [-10, 30, 0], L: { to: [.10, .02, .40] }, R: { to: [-.06, .14, .44] } }, 'out'],
    [1, { ...quick, hip: [-.03, -.13, .12], hr: [12, -38, 0], sp: [6, -14, 0], ch: [4, -16, 0], hd: [-14, 62, 0], L: { to: [-.26, .10, 1.02] }, R: { to: [-.04, .12, .38] } }, 'in'],
    [2, { ...quick, hip: [-.02, -.12, .08], hr: [10, -26, 0], sp: [4, -10, 0], ch: [2, -12, 0], hd: [-12, 44, 0], L: { to: [-.14, .02, .66] }, R: { to: [-.04, .10, .42] } }, 'out'], [3, {}]] },
  // the other hand, straight from the hip
  td_cross: { keys: [[0, {}],
    [.45, { ...quick, hip: [.02, -.14, 0], hr: [8, -38, 0], sp: [4, -12, 0], ch: [2, -14, 0], hd: [-10, 54, 0], L: { to: [-.06, .14, .52] }, R: { to: [.20, -.10, .08] } }, 'out'],
    [1, { ...long, hip: [.03, -.17, .18], hr: [18, 30, 0], sp: [8, 16, 0], ch: [6, 20, 0], hd: [-24, -58, 0], L: { to: [.04, .10, .30] }, R: { to: [-.34, .08, 1.06] } }, 'in'],
    [2, { ...long, hip: [.03, -.15, .14], hr: [14, 22, 0], sp: [6, 12, 0], ch: [4, 14, 0], hd: [-18, -40, 0], L: { to: [.02, .06, .40] }, R: { to: [-.18, -.02, .70] } }, 'out'], [3, {}]] },
  // once round himself, the line flies out flat and bites at the end of it
  td_lash: { keys: [[0, {}],
    [.5, { ...low, hip: [0, -.26, 0], hr: [14, 0, 0], sp: [8, 12, 0], ch: [6, 14, 0], hd: [-10, 30, 0], spin: [0, 150, 0], L: { to: [-.30, -.20, .40] }, R: { to: [.62, .10, .10] } }, 'io'],
    [1, { ...low, hip: [0, -.20, .04], hr: [6, 0, -4], sp: [2, 16, 0], ch: [0, 22, 0], hd: [-4, 10, 0], spin: [0, 322, 0], L: { to: [.40, -.30, -.10] }, R: { to: [.30, .06, 1.0] } }, 'lin'],
    [2, { ...low, hip: [0, -.18, .02], hr: [6, 0, -6], sp: [2, 14, 0], ch: [0, 20, 0], hd: [-4, -20, 0], spin: [0, 372, 0], L: { to: [.36, -.36, -.06] }, R: { to: [-.70, .02, .56] } }, 'out'], [3, { spin: [0, 360, 0] }]] },
  // the line round an ankle, and up
  td_snag: { keys: [[0, {}],
    [.5, { ...low, hip: [.02, -.42, .02], hr: [30, -24, 0], sp: [12, -8, 0], ch: [8, -8, 0], hd: [-26, 34, 0], L: { to: [-.10, .04, .60] }, R: { to: [.36, -.46, .20] } }, 'out'],
    [1, { ...low, hip: [.02, -.46, .08], hr: [36, 24, 0], sp: [14, 12, 0], ch: [10, 14, 0], hd: [-40, -40, 0], L: { to: [.20, -.10, .30] }, R: { to: [-.36, -.58, .82] } }, 'in'],
    [1.5, { ...low, hip: [0, -.12, -.10], hr: [-10, 10, 0], sp: [-4, 0, 0], ch: [-8, 0, 0], hd: [2, -10, 0], L: { to: [.06, .02, .50] }, R: { to: [.10, .52, .30] } }, 'snap'], [2, { ...low, hip: [0, -.12, -.08], hr: [-6, 6, 0], ch: [-6, 0, 0], L: { to: [.06, .0, .50] }, R: { to: [.12, .44, .30] } }, 'out'], [3, {}]] },
  // behind him: under the arm, without looking
  td_under: { keys: [[0, {}],
    [.4, { ...quick, hip: [0, -.14, .06], hr: [16, 10, 0], sp: [8, 6, 0], ch: [4, 8, 0], hd: [-14, -24, 0], L: { to: [-.1, .10, .6] }, R: { to: [-.10, .04, .62] } }, 'out'],
    [1, { ...quick, hip: [0, -.18, -.04], hr: [34, -20, 0], sp: [10, -10, 0], ch: [4, -12, 0], hd: [-22, -52, 0], L: { to: [-.2, .10, .7] }, R: [-52, 18, 0, 6] }, 'in'], [2, { ...quick, hip: [0, -.18, -.04], hr: [30, -24, 0], sp: [8, -10, 0], ch: [4, -12, 0], hd: [-20, -56, 0], L: { to: [-.2, .06, .66] }, R: [-44, 20, 0, 16] }, 'out'], [3, {}]] },
  // three metres away: a skip and both feet low, sliding in
  td_skip: { keys: [[0, {}],
    [.5, { hip: [0, -.10, .06], hr: [22, -20, 0], sp: [6, -8, 0], ch: [2, -8, 0], hd: [-20, 28, 0], L: { to: [.20, -.10, .40] }, R: { to: [.24, -.20, -.10] }, l: [48, 4, 0, 72], r: { at: [.14, -.38], pitch: 60, yaw: 10 } }, 'out'],
    [1, { hip: [.02, -.14, .12], hr: [-16, 26, -10], sp: [8, 10, -4], ch: [8, 10, -4], hd: [2, -36, 6], L: { to: [.42, -.10, .30] }, R: { to: [.20, .16, .44] }, l: { at: [.12, -.04], yaw: 24, pitch: 10 }, r: [92, 6, 0, 8] }, 'in'],
    [2, { hip: [.02, -.16, .12], hr: [-8, 30, -8], sp: [6, 10, -4], ch: [6, 10, -4], hd: [-2, -38, 6], L: { to: [.40, -.16, .30] }, R: { to: [.24, .04, .44] }, l: { at: [.12, -.04], yaw: 24, pitch: 10 }, r: [62, 6, 0, 56] }, 'out'], [3, {}]] },
  // far away: the hook flies, bites, and he hauls hand over hand
  td_haul: { keys: [[0, {}],
    [.48, { ...long, hip: [-.02, -.18, -.08], hr: [0, -46, 0], sp: [-2, -14, 0], ch: [-6, -16, 0], hd: [-2, 66, 0], L: { to: [-.12, .10, .86] }, R: { to: [.46, .36, -.40] } }, 'out'],
    [.72, { ...long, hip: [.02, -.18, .16], hr: [18, 26, 0], sp: [8, 14, 0], ch: [6, 18, 0], hd: [-22, -48, 0], L: { to: [.20, -.14, .30] }, R: { to: [-.20, .16, 1.04] } }, 'in'],
    [1, { ...low, hip: [0, -.30, -.16], hr: [-16, -24, 0], sp: [-4, -10, 0], ch: [-8, -14, 0], hd: [4, 40, 0], L: { to: [-.24, .02, .86] }, R: { to: [.26, -.14, -.14] } }, 'in'],
    [2, { ...low, hip: [0, -.28, -.18], hr: [-18, -34, 0], sp: [-6, -12, 0], ch: [-10, -16, 0], hd: [6, 52, 0], L: { to: [-.10, -.10, .56] }, R: { to: [.34, -.20, -.30] } }, 'out'], [3, {}]] },
  // ending, off the beat: both hooks round in a wheel, everybody near him pays
  td_wheel: { keys: [[0, {}],
    [.5, { ...low, hip: [0, -.30, 0], hr: [18, 0, 0], sp: [10, -10, 0], ch: [8, -12, 0], hd: [-12, -20, 0], spin: [0, -120, 0], L: { to: [-.50, -.10, .40] }, R: { to: [-.46, -.20, .40] } }, 'io'],
    [1, { ...low, hip: [0, -.18, .04], hr: [6, 0, 0], sp: [0, 0, 0], ch: [-4, 0, 0], hd: [0, 0, 0], spin: [0, -372, 0], L: { to: [.94, .10, .30] }, R: { to: [.94, .02, .30] } }, 'lin'],
    [2, { ...low, hip: [0, -.18, .04], hr: [4, 0, 0], sp: [0, 0, 0], ch: [-4, 0, 0], hd: [0, 20, 0], spin: [0, -640, 0], L: { to: [.90, .04, .20] }, R: { to: [.90, -.06, .20] } }, 'out'], [3, { spin: [0, -720, 0] }]] },
  // ending, on the beat: over their head on the line and down behind them, and they go where he came from
  td_overboard: { keys: [[0, {}],
    [.42, { hip: [0, -.30, .06], hr: [30, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-34, 0, 0], L: { to: [.02, .22, .90] }, R: { to: [.02, .18, .90] }, l: { at: [.14, .20], pitch: 26 }, r: { at: [.16, -.30], pitch: 54, yaw: 10 } }, 'out'],
    [.80, { hip: [0, .34, .20], hr: [128, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [-34, 0, 0], L: { to: [.0, -.30, .92] }, R: { to: [.0, -.34, .92] }, l: [50, 10, 0, 96], r: [62, 10, 0, 104] }, 'io'],
    [1, { ...low, hip: [0, -.30, .10], hr: [40, 0, 0], sp: [16, 0, 0], ch: [12, 0, 0], hd: [-30, 0, 0], spin: [0, 180, 0], L: { to: [-.06, -.30, .86] }, R: { to: [-.10, -.34, .86] } }, 'in'],
    [1.9, { ...low, hip: [0, -.34, -.12], hr: [-12, 0, 0], sp: [-4, 0, 0], ch: [-8, 0, 0], hd: [4, 0, 0], spin: [0, 200, 0], L: { to: [.14, -.10, .20] }, R: { to: [.10, -.16, .16] } }, 'out'], [3, { spin: [0, 360, 0] }]] },
  // held back: hook under the arm and up, he goes with them
  td_hoick: { keys: [[0, {}],
    [.6, { ...low, hip: [0, -.44, .02], hr: [32, -20, 0], sp: [12, -6, 0], ch: [8, -8, 0], hd: [-34, 28, 0], L: { to: [-.10, -.40, .62] }, R: { to: [.10, -.62, .40] } }, 'out'],
    [1, { hip: [0, .04, .06], hr: [-10, 6, 0], sp: [-8, 4, 0], ch: [-14, 6, 0], hd: [-10, -8, 0], L: { to: [-.10, .86, .40] }, R: { to: [-.16, .94, .34] }, l: { at: [.12, .14], pitch: 56 }, r: { at: [.14, -.10], pitch: 62 } }, 'in'],
    [2, { hip: [0, .02, .04], hr: [-6, 6, 0], sp: [-6, 4, 0], ch: [-10, 6, 0], hd: [-12, -8, 0], L: { to: [.10, .60, .40] }, R: { to: [.06, .70, .34] }, l: { at: [.12, .14], pitch: 46 }, r: { at: [.14, -.10], pitch: 54 } }, 'out'], [3, {}]] },
  // after a parry: round them once, the line with him, and pull
  td_reef: { keys: [[0, { L: { to: [.02, .20, .66] }, R: { to: [-.25, .12, .72] } }],
    [.5, { ...low, hip: [.05, -.26, .04], hr: [16, 0, -8], sp: [8, 0, -4], ch: [6, 0, -4], hd: [-12, 0, 4], spin: [0, 170, 0], L: { to: [-.20, .24, .70] }, R: { to: [.36, .26, .60] } }, 'io'],
    [1, { ...low, hip: [0, -.32, -.14], hr: [-14, 0, 0], sp: [-4, 0, 0], ch: [-6, 0, 0], hd: [6, 0, 0], spin: [0, 352, 0], L: { to: [.12, -.08, .34] }, R: { to: [.10, -.14, .30] } }, 'in'],
    [2, { ...low, hip: [0, -.30, -.16], hr: [-18, 0, 0], sp: [-6, 0, 0], ch: [-8, 0, 0], hd: [8, 0, 0], spin: [0, 360, 0], L: { to: [.26, -.16, .10] }, R: { to: [.24, -.20, .06] } }, 'out'], [3, { spin: [0, 360, 0] }]] },
  // somebody on the floor: two turns of line round the wrists, done
  td_hitch: { keys: [[0, {}],
    [.5, { hip: [0, -.30, .04], hr: [40, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-10, 0, 0], L: { to: [.20, -.40, .60] }, R: { to: [.20, -.40, .60] }, ...low }, 'out'],
    [1, { hip: [0, -.52, .02], hr: [48, 10, 0], sp: [16, 0, 0], ch: [10, 0, 0], hd: [-12, -6, 0], L: { to: [-.24, -.66, .64] }, R: { to: [.10, -.70, .56] }, l: { at: [.17, .34], yaw: 8 }, r: { at: [.14, -.34], pitch: 62, yaw: 6 } }, 'in'],
    [1.6, { hip: [0, -.50, .02], hr: [46, -10, 0], sp: [16, 0, 0], ch: [10, 0, 0], hd: [-12, 6, 0], L: { to: [.12, -.64, .58] }, R: { to: [-.24, -.62, .64] }, l: { at: [.17, .34], yaw: 8 }, r: { at: [.14, -.34], pitch: 62, yaw: 6 } }, 'io'], [2.2, { hip: [0, -.46, .02], hr: [38, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], hd: [-14, 0, 0], L: { to: [.20, -.30, .50] }, R: { to: [.20, -.30, .50] }, l: { at: [.17, .34], yaw: 8 }, r: { at: [.14, -.34], pitch: 62, yaw: 6 } }, 'snap'], [3, {}]] },
  // in the air: a kick backwards over his own head
  td_flip: { keys: [[0, {}],
    [.5, { hip: [0, 0, 0], hr: [30, 0, 0], sp: [16, 0, 0], ch: [12, 0, 0], hd: [-10, 0, 0], L: { to: [.10, -.30, .60] }, R: { to: [.10, -.30, .60] }, l: [88, 4, 0, 120], r: [84, 4, 0, 116] }, 'out'],
    [1, { hip: [0, .04, 0], hr: [-46, 0, 0], sp: [-14, 0, 0], ch: [-14, 0, 0], hd: [24, 0, 0], L: { to: [.60, .10, -.10] }, R: { to: [.60, .06, -.10] }, l: [30, 6, 0, 60], r: [96, 4, 0, 4] }, 'in'],
    [2, { hip: [0, .02, 0], hr: [-150, 0, 0], sp: [-8, 0, 0], ch: [-10, 0, 0], hd: [16, 0, 0], L: { to: [.50, .10, .10] }, R: { to: [.50, .06, .10] }, l: [40, 6, 0, 70], r: [60, 4, 0, 60] }, 'out'], [3, { spin: [-360, 0, 0], l: [30, 6, 0, 60], r: [4, 6, 0, 50] }]] },
  // from above: he hangs on the line for a breath, takes them up a little and lets them down asleep
  td_hush: { keys: [[0, {}], [.5, { ...low, hip: [0, -.36, .04], hr: [26, -8, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-26, 8, 0], L: { to: [.12, .02, .60] }, R: { to: [.14, -.04, .56] } }, 'out'],
    [1, { hip: [0, -.12, .06], hr: [10, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [2, 0, 0], L: { to: [-.42, .10, .60] }, R: { to: [-.38, .0, .62] }, l: { at: [.18, .14], yaw: 10 }, r: { at: [.20, -.24], pitch: 20, yaw: 26 } }, 'in'],
    [1.95, { hip: [0, -.24, -.10], hr: [4, 0, 0], sp: [6, 0, 0], ch: [8, 0, 0], hd: [8, 0, 0], L: { to: [-.42, -.02, .54] }, R: { to: [-.38, -.12, .56] }, l: { at: [.18, .20], yaw: 10 }, r: { at: [.20, -.30], pitch: 20, yaw: 26 } }, 'io'],
    [2.55, { hip: [0, -.48, .04], hr: [40, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-2, 4, 0], L: { to: [-.10, -.62, .70] }, R: { to: [-.14, -.60, .66] }, l: { at: [.17, .34], yaw: 8 }, r: { at: [.14, -.34], pitch: 62, yaw: 6 } }, 'io'], [3, {}]] },
  // the whole circle: wound up low, two turns, both arms with the line
  td_undertow: { keys: [[0, {}],
    [.6, { ...low, hip: [0, -.40, -.04], hr: [20, -20, 0], sp: [10, -14, 0], ch: [8, -16, 0], hd: [-16, 40, 0], spin: [0, -70, 0], L: { to: [-.50, -.20, .30] }, R: { to: [.30, -.40, -.30] } }, 'out'],
    [1, { ...low, hip: [0, -.36, .02], hr: [12, 0, 0], sp: [4, 10, 0], ch: [0, 14, 0], hd: [-8, -10, 0], spin: [0, 180, 0], L: { to: [.50, -.20, .30] }, R: { to: [.60, -.24, .80] } }, 'in'],
    [2, { ...low, hip: [0, -.40, .02], hr: [14, 0, 0], sp: [4, 10, 0], ch: [0, 14, 0], hd: [-8, -10, 0], spin: [0, 640, 0], L: { to: [.50, -.26, .30] }, R: { to: [.62, -.36, .80] } }, 'lin'],
    [2.4, { ...low, hip: [0, -.20, -.16], hr: [-14, 0, 0], sp: [-6, 0, 0], ch: [-10, 0, 0], hd: [4, 0, 0], spin: [0, 720, 0], L: { to: [.20, -.10, .20] }, R: { to: [.24, -.14, .10] } }, 'in3'], [3, { spin: [0, 720, 0] }]] },
};
const m = (o, q) => ({ by, active: .05, arc: 1.2, lift: 0, ...o, ...q }), light = { kind: 'light', effect: 'stagger', windup: .085, recover: .19, free: .075, reach: 1.25, damage: 7.5, push: 1.6, stun: .46 }, heavy = { kind: 'heavy', effect: 'down', windup: .15, active: .08, recover: .28, free: .075, reach: 1.5, damage: 16, push: 6, lift: 3, stun: 1.2, arc: 1.4 };

export default async X => {
  const { W, H, M, C } = X, S = M.S, D = await X.part('draw'), areas = await X.part('areas'), K = { extra: 0, chain: 0 }; let on = false, chainT = 0, kin = null, swung = false, act = null;
  // the lines of a blow: from a hand to somebody or to a point, for a moment
  const cords = Array.from({ length: 6 }, () => ({ t: 0, secs: 1, who: null, p: [0, 0, 0], hand: 'R', slack: 0, far: 3.5 })), a3 = [0, 0, 0], b3 = [0, 0, 0], HAND = { L: 'handL', R: 'handR' };
  // a line holds one person or a place for a moment. It lets go of a person who is further than `far` metres or no longer in the world
  // with a blow of the chosen style the cord comes only from the hand that strikes: none on a foot, a knee or an elbow, both only in a hold or a throw. The second cord of a throw then falls onto the first
  const cord = (who, p, secs = .3, hand = 'R', slack = .1, far = 3.5) => { const act = H.act, m = who && act?.move; if (m?.style && m.limb !== 'hold' && m.kind !== 'throw') { const l = m.limb; if (l !== 'handL' && l !== 'handR' && l !== 'hands') return; if (l !== 'hands') hand = (l === 'handL') !== (act.mirror === true) ? 'L' : 'R'; else hand = 'R'; }
    let c = null; for (const q of cords) if (q.t > 0 && q.who === who && who && q.hand === hand) { c = q; break; } if (!c) { c = cords[0]; for (const q of cords) if (q.t <= 0) { c = q; break; } } c.t = c.secs = secs; c.who = who; c.hand = hand; c.slack = slack; c.far = far; if (p) { c.p[0] = p[0]; c.p[1] = p[1]; c.p[2] = p[2]; } };
  const HOOK = { L: 'hookEndL', R: 'hookEndR' }, palm = (n, o) => X.socket(HOOK[n], o) || X.socket(HAND[n], o);      // the end of the hook he holds; without a model his hand
  const pull = (e, ux, uz, s, lift = 1.5) => { const w = e.figure === 'choir_brute' ? .45 : 1; e.v[0] = -ux*s*w; e.v[2] = -uz*s*w; if (w === 1) e.v[1] = Math.max(e.v[1], lift); };
  const moves = {
    td_flick: m(light, { limb: 'handL' }), td_cross: m(light, { limb: 'handR', windup: .09, damage: 8.5 }), td_lash: m(light, { limb: 'handR', windup: .105, active: .07, reach: 2.7, arc: 2.2, damage: 9, push: 2, at: (h, a) => { cord(a.target, null, .22, 'R', .3); areas.sweep(h.p, { r: 2.6, yaw: h.yaw-1.2, turn: 2.4, secs: .2, high: 1.05 }); } }),
    td_snag: m(light, { limb: 'handR', effect: 'trip', windup: .095, active: .06, reach: 2.3, damage: 8, push: .6, lift: 1.5, stun: .95, place: 'low', at: (h, a) => cord(a.target, null, .3, 'R', 0) }), td_under: m(light, { limb: 'handR', back: true, windup: .085, damage: 8, push: 3 }),
    td_skip: m(light, { limb: 'footR', windup: .12, damage: 9, push: 3.2, reach: 1.35 }), td_haul: m(light, { limb: 'handR', effect: 'stagger', windup: .21, active: .07, recover: .22, reach: 7.4, damage: 8, push: 0, stun: 1.05, place: 'high', hit: (h, e, a) => { cord(e, null, .42, 'R', 0, 7.8); const dx = e.p[0]-h.p[0], dz = e.p[2]-h.p[2], d = hyp(dx, dz) || 1; pull(e, dx/d, dz/d, Math.min(15, Math.max(0, d-1.3)*4.6)); } }),
    td_wheel: m(heavy, { limb: 'hands', reach: 2.6, arc: 3.2, windup: .175, active: .16, at: (h, a) => { areas.sweep(h.p, { r: 2.9, yaw: h.yaw, turn: -6.3, secs: .28, high: 1.1, width: .06 }); areas.hit(h.p, 3, (e, d, ux, uz) => { if (e !== a.target && C.strike(h, e, { move: 'td_wheel', damage: 13, push: 5, lift: 2.6, stun: 1.1, kind: 'heavy', effect: 'down', beat: a.beat, quiet: true }, ux, uz)) C.count(H); }); } }),
    td_overboard: m(heavy, { limb: 'hold', kind: 'throw', effect: 'fling', safe: true, windup: .24, active: .10, recover: .30, damage: 21, push: 10, lift: 4.4, stun: 1.5, reach: 1.2, at: (h, a) => cord(a.target, null, .4, 'R', 0) }), td_hoick: m(heavy, { limb: 'hands', effect: 'launch', windup: .145, damage: 12, push: .6, lift: 8.6, rise: 7.6, stun: 1.35, reach: 1.35, at: (h, a) => cord(a.target, null, .5, 'R', .1) }),
    td_reef: m(heavy, { limb: 'hold', kind: 'throw', effect: 'trip', safe: true, windup: .175, damage: 22, push: 2, lift: 2, stun: 1.7, reach: 1.3, arc: 1.7, hit: (h, e) => { cord(e, null, .55, 'L', 0); cord(e, null, .55, 'R', 0); } }), td_hitch: m(heavy, { limb: 'hands', effect: 'pin', low: true, safe: true, windup: .16, recover: .24, damage: 20, push: 0, lift: 0, stun: 1.6, reach: 1.15, arc: 3.2, hit: (h, e) => cord(e, null, .5, 'L', .2) }),
    td_flip: m(light, { limb: 'footR', air: true, effect: 'launch', windup: .09, damage: 9, push: 1, lift: 3.6, stun: .8, reach: 1.45, arc: 1.6 }), td_air_cross: m(light, { limb: 'handR', clip: 'td_cross', air: true, effect: 'launch', windup: .09, damage: 8, push: 1, lift: 3.1, stun: .8, reach: 1.45, arc: 1.4 }),
    td_hush: { by, windup: .44, active: .58, recover: .32, free: .5, reach: 1, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .6, safe: true, loud: 0, how: 'behind', at: (h, a) => cord(a.target, null, .7, 'R', .1) },
  };
  // Undertow: .26 s to wind up, then the circle comes round once in .5 s; who is touched falls and is drawn in
  const ability = { name: 'Undertow', cost: 16, wait: 7, on: false, t: 0, seen: [],
    use: h => { if (!h.grounded || h.state === 'slide') return false; act = h.act = { name: 'td_undertow', clip: 'td_undertow', phase: 0, still: true }; ability.on = true; ability.t = 0; ability.seen.length = 0; X.sound('pull', { p: h.p, gain: .6, rate: 1.4 }); return true; } }, R = 6.2;
  let swept = 0; const SEE = { see: true }, touch = (e, d, ux, uz) => { const a = ability; if (a.seen.includes(e)) return; let g = Math.atan2(ux, uz)-H.yaw; while (g < 0) g += Math.PI*2; if (g > swept) return; a.seen.push(e); if (C.strike(H, e, { move: 'td_undertow', damage: 9, push: 1, lift: 1.5, stun: 1.5, kind: 'heavy', effect: 'trip', quiet: true }, ux, uz)) { C.count(H); pull(e, ux, uz, Math.max(0, d-1.6)*2.6, 2.2); cord(e, null, .5, 'R', .1, 6); } };
  const undertow = dt => { const a = ability, was = a.t; if (H.act !== act || H.hp <= 0) return stop(); a.t += dt; act.phase = a.t < .26 ? a.t/.26 : a.t < .76 ? 1+(a.t-.26)/.5 : 2+(a.t-.76)/.4; act.free = a.t > .9; const f = Math.exp(-9*dt); H.v[0] *= f; H.v[2] *= f; if (was < .26 && a.t >= .26) { areas.sweep(H.p, { r: R, yaw: H.yaw, turn: 6.5, secs: .56, high: .35, width: .035 }); W.emit('swish', { p: H.p, kind: 'throw' }); }
    if (a.t >= .26 && a.t < .8) { swept = (a.t-.26)/.5*6.5; areas.hit(H.p, R, touch, SEE); }
    if (a.t > 1.16) stop(); }, stop = () => { ability.on = false; if (H.act === act && act) H.act = null; act = null; };
  W.on('jump', e => { if (on && e.wall) K.extra = 1; });
  return Object.assign(K, {
    lamp: [5], // never quite still: on the balls of his feet, hands loose, one shoulder ahead of the other
    wear: { gait: { idle: (r, t, c, also) => { const b = Math.sin(t*3.1); also('hips', .05+.012*b, .20, 0); also('chest', .06+.015*b, -.10, .03); also('head', -.08, -.08, 0); also('foreL', -.22, 0, 0); also('foreR', -.30, 0, 0); }, walk: (r, t, c, also) => { const s = Math.sin(c.phase*12.566); also('hips', .05, 0, 0); also('chest', .03+.02*s, 0, 0); also('head', -.05, 0, 0); }, run: (r, t, c, also) => { const s = Math.sin(c.phase*6.2832); also('hips', .13, 0, s*.05); also('chest', .04, -s*.07, 0); also('head', -.15, 0, 0); } }, glide: false, wings: false, thrust: false, frail: 1.2, noise: .85, breaks: .9, light: [.34, 1, .84] },
    tune: {
      ground: { run: x(1.07), sprint: x(1.09), accel: x(1.15), rampUp: x(.8), turnFast: x(1.2) },
      jump: { v: x(1.07), airSpeed: x(1.2), air: x(1.23) },
      glide: { minOpen: 1e9, flapCost: 1e9 },
      tether: { range: x(1.5), minUp: 3, ahead: x(1.36), over: x(1.38), reel: x(1.4), winch: x(.5), steer: x(1.6), thrust: x(1.9), burn: x(.45), loss: x(.45), cost: x(.5), top: x(1.24), glideAt: 1e9 },
      wall: { v: x(1.2), accel: x(1.4), lift: x(1.18), g: x(.82), time: x(1.45), upV: x(1.25), upTime: x(1.6), maxSame: 4, kickOut: x(1.1), kickUp: x(1.11), again: x(.7), cling: .5, slip: 4 },
      ledge: { climb: x(.65), quick: x(.67), shimmy: x(1.5) }, vault: { time: x(.75) },
      slide: { v: x(1.1), brake: x(.75), time: x(1.28) }, dash: { v: x(1.04), cost: x(.78), wait: x(.82), exit: x(1.11) }, land: { hard: x(1.17), keep: .98, roll: x(.86) },
    },
    scale: { all: { windup: .78, active: .90, recover: .78, free: .74, damage: .80, push: .85 } },
    moves, clips, ability,
    set: { palm: 'td_flick', palm_off: 'td_cross', turn: 'td_lash', reap: 'td_snag', elbow_back: 'td_under', step_palm: 'td_skip', leap_knee: 'td_haul', both_palms: 'td_wheel', over: 'td_overboard', lift_palm: 'td_hoick', counter: 'td_reef', pin: 'td_hitch', air_palm: 'td_air_cross', air_turn: 'td_flip', hush_back: 'td_hush' },
    stand: { colours: { 'midnight suit': [.022, .165, .175, .62, 0], panel: [.72, .75, .72, .46, 0], gunmetal: [.55, .60, .58, .36, .5], 'black glass': [.035, .050, .055, .16, 0], sole: [.10, .11, .11, .88, 0] }, lights: { 'solar seam': [.55, 2.6, 2.1], 'helmet line': [1.4, 6.0, 4.9] }, build: { chest: [.95, 1, .94], spine: [.94, 1, .92], armL: [1, .93], armR: [1, .93], legL: [1, .95], legR: [1, .95] } },
    on() { on = true; K.extra = K.chain = 0; kin = null; swung = false; for (const c of cords) c.t = 0; }, off() { if (ability.on) stop(); on = false; for (const c of cords) { c.t = 0; c.who = null; } },
    update(dt) {
      for (let i = 0; i < 6; i++) { const c = cords[i], q = c.who; if (c.t > 0 && (c.t -= dt) <= 0) c.who = null; else if (c.t > 0 && q && (hyp(q.p[0]-H.p[0], q.p[1]-H.p[1], q.p[2]-H.p[2]) > c.far || !W.actors.includes(q))) { c.t = 0; c.who = null; } } if (ability.on) undertow(dt);
      { const h = H.act?.move?.own === 'tideline' || H.state === 'tether' || ability.on ? 1 : 0; X.extra('hookL').show = X.extra('hookR').show = h; const s = X.extra('spool'); s.turn = (s.turn+dt*(H.state === 'tether' ? 14 : ability.on ? 30 : 0))%6.2832; }
      if (H.grounded || H.state === 'ledge') K.extra = 0; if (H.state === 'wall') K.extra = 1;
      // the second jump: once after every wall, in the direction of the stick
      if (K.extra > 0 && H.state === 'air' && S.jumpT > 0 && S.sinceWall > .10 && !H.act) { K.extra--; const w = M.wish, l = M.len, v = H.v; if (M.jump(.92)) { S.sinceWall = 1; if (l > .2) { const s = Math.max(hyp(v[0], v[2]), 8.5); v[0] = v[0]*.35+w[0]/l*s*.72; v[2] = v[2]*.35+w[1]/l*s*.72; } H.flare = 1; W.emit('swish', { p: H.p, kind: 'second' }); } }
      // letting go of the line with a jump: a flick that throws him on, so that one swing leads to the next
      if (H.state === 'tether') swung = true; else if (swung) { swung = false; const v = H.v; if (H.state === 'air' && hyp(v[0], v[2]) > 6) { const k = W.input.down('jump'); v[1] += k ? 5.5 : 2.5; if (k) { v[0] *= 1.04; v[2] *= 1.04; } S.up = true; } }
      // vaults in a row keep adding a little speed
      if ((chainT -= dt) <= 0) K.chain = 0; if (S.kin && S.kin !== kin && (S.kin.kind === 'vault' || S.kin.kind === 'mantle')) { K.chain = Math.min(5, K.chain+1); chainT = 2.6; const k = S.kin, s = hyp(k.vx, k.vz), to = clamp(s*(1+.07*K.chain), s, Math.max(s, 15)); if (s > .1) { k.vx *= to/s; k.vz *= to/s; } } kin = S.kin;
    },
    // the line of a blow: a curve of light from his fist, tight when it pulls
    glow() { const c0 = H.suit.light; for (let w = 0; w < 6; w++) { const c = cords[w]; if (c.t <= 0 || !palm(c.hand, a3)) continue; if (c.who) { b3[0] = c.who.p[0]; b3[1] = c.who.p[1]+(c.who.act?.react && c.who.act.name !== 'parried' ? .5 : 1.15); b3[2] = c.who.p[2]; } else { b3[0] = c.p[0]; b3[1] = c.p[1]; b3[2] = c.p[2]; } const k = Math.min(1, c.t/c.secs*2.5), n = 9, l = hyp(b3[0]-a3[0], b3[1]-a3[1], b3[2]-a3[2]); let px = a3[0], py = a3[1], pz = a3[2];
      for (let i = 1; i <= n; i++) { const u = i/n, s = Math.sin(u*Math.PI), f = Math.sin(u*9+W.time*40)*.05*s*(1-k*.6), qx = a3[0]+(b3[0]-a3[0])*u+f, qy = a3[1]+(b3[1]-a3[1])*u-s*c.slack*l*.25+f, qz = a3[2]+(b3[2]-a3[2])*u-f; D.seg(px, py, pz, qx, qy, qz, -.022, c0[0]*5*k, c0[1]*5*k, c0[2]*5*k, .15); px = qx; py = qy; pz = qz; } const r = .07; D.seg(b3[0]-r, b3[1], b3[2], b3[0]+r, b3[1], b3[2], -.03, c0[0]*6*k, c0[1]*6*k, c0[2]*6*k, .2); D.seg(b3[0], b3[1]-r, b3[2], b3[0], b3[1]+r, b3[2], -.03, c0[0]*6*k, c0[1]*6*k, c0[2]*6*k, .2); } },
  });
};
