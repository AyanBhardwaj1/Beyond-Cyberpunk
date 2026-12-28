// Ashen: a layered ash-grey coat with copper seams, a square collar and a slotted copper plate before the face. Best in the dark: his steps hardly carry, eyes take longer to find him,
// and he comes down on people from twice as high. The tails of the coat hold him for a short, falling glide.
// He hits few times and in the right place: whoever does not see him, or is dazzled, takes nearly double.
// Ember pins (Z): a small copper pin that sticks to anything. It rings, which draws whoever hears it, and then it bursts and dazzles them. Three at a time.
import { hyp } from './parts/len.js';
const x = k => v => v*k, by = ['halflight'];
const soft = { l: { at: [.14, .28], pitch: 6, yaw: 8 }, r: { at: [.17, -.28], pitch: 26, yaw: 30 } }, sunk = { l: { at: [.20, .40], yaw: 12 }, r: { at: [.20, -.38], pitch: 40, yaw: 26 } }, knee = { l: { at: [.17, .34], yaw: 8 }, r: { at: [.14, -.34], pitch: 62, yaw: 6 } };

const clips = {
  // the edge of the hand, from the ear outwards
  as_edge: { keys: [[0, {}],
    [.55, { ...soft, hip: [-.02, -.17, -.05], hr: [10, 20, 0], sp: [6, 10, 0], ch: [6, 14, 0], hd: [-12, -34, 0], L: { to: [.02, -.10, .56] }, R: { to: [-.56, .30, .24] } }, 'out'],
    [1, { ...soft, hip: [.02, -.19, .12], hr: [12, -20, 0], sp: [6, -10, 0], ch: [4, -14, 0], hd: [-16, 34, 0], L: { to: [-.16, -.04, .46] }, R: { to: [.06, .18, 1.02], w: [0, 0, 60] } }, 'in'],
    [2, { ...soft, hip: [.02, -.18, .10], hr: [10, -28, 0], sp: [4, -12, 0], ch: [2, -16, 0], hd: [-14, 42, 0], L: { to: [-.14, -.06, .46] }, R: { to: [.44, .10, .80], w: [0, 0, 60] } }, 'out'], [3, {}]] },
  // two knuckles under the ribs, no more than needed
  as_tap: { keys: [[0, {}],
    [.5, { ...soft, hip: [0, -.22, 0], hr: [14, -20, 0], sp: [8, -8, 0], ch: [6, -8, 0], hd: [-16, 28, 0], L: { to: [-.10, .02, .70] }, R: { to: [.08, -.34, .20] } }, 'out'],
    [1, { ...sunk, hip: [.02, -.28, .16], hr: [22, 20, 0], sp: [8, 10, 0], ch: [6, 12, 0], hd: [-28, -34, 0], L: { to: [.06, .10, .44] }, R: { to: [-.26, -.18, 1.0] } }, 'in'],
    [2, { ...sunk, hip: [.02, -.26, .12], hr: [20, 14, 0], sp: [8, 8, 0], ch: [6, 8, 0], hd: [-26, -26, 0], L: { to: [.04, .06, .50] }, R: { to: [-.18, -.24, .72] } }, 'out'], [3, {}]] },
  // a low turn; the skirt of the coat goes across their eyes
  as_coat: { keys: [[0, {}],
    [.5, { ...sunk, hip: [0, -.38, 0], hr: [20, 0, 0], sp: [10, -10, 0], ch: [8, -12, 0], hd: [-16, -30, 0], spin: [0, -160, 0], L: { to: [-.30, -.30, .40] }, R: { to: [-.40, -.24, .40] } }, 'io'],
    [1, { ...soft, hip: [0, -.18, .02], hr: [6, 0, 4], sp: [2, -12, 2], ch: [0, -16, 0], hd: [-4, -26, 0], spin: [0, -322, 0], L: { to: [.50, -.10, .20] }, R: { to: [.62, .16, .62] } }, 'lin'],
    [2, { ...soft, hip: [0, -.16, .02], hr: [6, 0, 6], sp: [2, -8, 2], ch: [0, -12, 0], hd: [-4, 6, 0], spin: [0, -376, 0], L: { to: [.40, -.20, .20] }, R: { to: [.86, .04, .30] } }, 'out'], [3, { spin: [0, -360, 0] }]] },
  // the hollow of the knee, from outside
  as_hock: { keys: [[0, {}],
    [.5, { hip: [-.05, -.18, .02], hr: [8, 14, 6], sp: [4, 6, 2], ch: [2, 8, 2], hd: [-8, -24, 0], L: { to: [-.08, .08, .60] }, R: { to: [.10, .06, .50] }, l: { at: [.10, .08], yaw: 20 }, r: [22, 30, 0, 70] }, 'out'],
    [1, { hip: [-.06, -.24, .06], hr: [0, -22, 10], sp: [6, -8, 4], ch: [4, -10, 4], hd: [-6, 34, -4], L: { to: [-.20, .10, .70] }, R: { to: [.34, -.16, .30] }, l: { at: [.10, .08], yaw: 24 }, r: { at: [-.16, .74], y: .26, pitch: -10, yaw: -60 } }, 'in'],
    [2, { hip: [-.05, -.22, .04], hr: [4, -18, 8], sp: [6, -6, 2], ch: [4, -8, 2], hd: [-8, 28, -2], L: { to: [-.16, .06, .66] }, R: { to: [.28, -.18, .34] }, l: { at: [.10, .08], yaw: 24 }, r: { at: [.06, .50], y: .10, pitch: 0, yaw: -30 } }, 'out'], [3, {}]] },
  // behind him: a step back into them, the crook of the arm round the neck of nobody, the point of the elbow low
  as_spur: { keys: [[0, {}],
    [.45, { ...soft, hip: [0, -.14, .06], hr: [14, 12, 0], sp: [6, 8, 0], ch: [4, 10, 0], hd: [-10, -22, 0], L: { to: [-.20, .06, .60] }, R: { to: [-.20, -.02, .70] } }, 'out'],
    [1, { ...sunk, hip: [0, -.26, -.18], hr: [8, -30, 0], sp: [2, -12, 0], ch: [0, -14, 0], hd: [-4, -54, 0], L: { to: [-.30, -.02, .50] }, R: { to: [.22, -.40, -.16] } }, 'in'],
    [2, { ...sunk, hip: [0, -.27, -.20], hr: [6, -36, 0], sp: [0, -12, 0], ch: [-2, -14, 0], hd: [-2, -58, 0], L: { to: [-.28, -.06, .48] }, R: { to: [.32, -.36, -.24] } }, 'out'], [3, {}]] },
  // three metres: he is low, then he is there
  as_glide: { keys: [[0, {}],
    [.5, { hip: [0, -.44, .06], hr: [46, -10, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-54, 10, 0], L: [-40, 26, 0, 14], R: [-44, 26, 0, 14], l: { at: [.14, .44], yaw: 6 }, r: { at: [.16, -.56], pitch: 60, yaw: 12 } }, 'out'],
    [1, { ...sunk, hip: [.02, -.24, .20], hr: [16, 26, 0], sp: [6, 14, 0], ch: [4, 16, 0], hd: [-22, -46, 0], L: { to: [.24, -.20, .10] }, R: { to: [-.30, .26, 1.0], w: [60, 0, 0] } }, 'in'],
    [2, { ...sunk, hip: [.02, -.24, .20], hr: [18, 30, 0], sp: [6, 14, 0], ch: [4, 18, 0], hd: [-22, -50, 0], L: { to: [.28, -.22, .04] }, R: { to: [-.40, .12, .92], w: [60, 0, 0] } }, 'out'], [3, {}]] },
  // from far: up into the dark and down on their shoulders
  as_pounce: { keys: [[0, {}],
    [.22, { hip: [0, -.36, .04], hr: [40, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-42, 0, 0], L: [-40, 20, 0, 30], R: [-40, 20, 0, 30], l: { at: [.14, .22], pitch: 24 }, r: { at: [.16, -.30], pitch: 50, yaw: 10 } }, 'out'],
    [.66, { hip: [0, .04, 0], hr: [22, 0, 0], sp: [8, 0, 0], ch: [-4, 0, 0], hd: [4, 0, 0], L: [20, 88, 0, 16], R: [20, 88, 0, 16], l: [72, 10, 0, 104], r: [64, 10, 0, 108] }, 'io'],
    [1, { ...knee, hip: [0, -.20, .10], hr: [34, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [-20, 0, 0], L: { to: [-.06, -.30, .84], w: [60, 0, 0] }, R: { to: [-.08, -.32, .82], w: [60, 0, 0] } }, 'in'],
    [2, { ...knee, hip: [0, -.48, .06], hr: [44, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [-26, 0, 0], L: { to: [-.08, -.62, .66], w: [60, 0, 0] }, R: { to: [-.10, -.64, .62], w: [60, 0, 0] } }, 'out'], [3, {}]] },
  // ending, off the beat: takes the wrist, steps under it, lays them down
  as_fold: { keys: [[0, {}],
    [.45, { ...soft, hip: [.03, -.18, .06], hr: [10, 20, 0], sp: [4, 8, 0], ch: [2, 10, 0], hd: [-12, -28, 0], L: { to: [-.12, .16, .84] }, R: { to: [-.24, .08, .84] } }, 'out'],
    [1, { ...sunk, hip: [.04, -.30, -.02], hr: [20, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-10, 0, 0], spin: [0, -150, 0], L: { to: [-.20, .60, .34] }, R: { to: [-.26, .40, .50] } }, 'io'],
    [1.7, { ...knee, hip: [0, -.48, .02], hr: [40, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-16, 0, 0], spin: [0, -330, 0], L: { to: [-.12, -.56, .70] }, R: { to: [-.18, -.60, .66] } }, 'io'],
    [2.2, { ...knee, hip: [0, -.46, .02], hr: [36, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], hd: [-20, 0, 0], spin: [0, -360, 0], L: { to: [-.12, -.50, .66] }, R: { to: [-.18, -.54, .62] } }, 'out'], [3, { spin: [0, -360, 0] }]] },
  // ending, on the beat: an open hand over their plate, and their light goes out
  as_snuff: { keys: [[0, {}],
    [.6, { ...soft, hip: [-.03, -.22, -.06], hr: [4, -34, 0], sp: [2, -10, 0], ch: [-2, -12, 0], hd: [-6, 50, 0], L: { to: [-.20, -.10, .62] }, R: { to: [.30, .44, .06], w: [-30, 0, 0] } }, 'out'],
    [1, { ...sunk, hip: [.03, -.22, .22], hr: [18, 24, 0], sp: [8, 12, 0], ch: [4, 16, 0], hd: [-20, -42, 0], L: { to: [-.10, -.30, .74] }, R: { to: [-.24, .34, .98], w: [76, 0, 0] } }, 'in'],
    [2, { ...sunk, hip: [.03, -.36, .22], hr: [34, 20, 0], sp: [12, 10, 0], ch: [8, 14, 0], hd: [-26, -36, 0], L: { to: [-.10, -.44, .66] }, R: { to: [-.20, -.30, .90], w: [76, 0, 0] } }, 'io'], [2.4, { ...sunk, hip: [.02, -.32, .16], hr: [28, 14, 0], sp: [10, 8, 0], ch: [6, 10, 0], hd: [-22, -26, 0], L: { to: [-.06, -.36, .60] }, R: { to: [-.10, -.32, .74] } }, 'out'], [3, {}]] },
  // held back: under both arms, and they lose the ground
  as_lift: { keys: [[0, {}],
    [.62, { ...sunk, hip: [0, -.46, .04], hr: [34, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-38, 0, 0], L: { to: [.02, -.56, .50] }, R: { to: [.02, -.60, .46] } }, 'out'],
    [1, { hip: [0, .02, .08], hr: [-6, 0, 0], sp: [-6, 0, 0], ch: [-12, 0, 0], hd: [-8, 0, 0], L: { to: [.04, .60, .74], w: [-30, 0, 0] }, R: { to: [.04, .58, .74], w: [-30, 0, 0] }, l: { at: [.13, .22], pitch: 40 }, r: { at: [.15, -.20], pitch: 56, yaw: 10 } }, 'in'],
    [2, { hip: [0, .0, .04], hr: [-10, 0, 0], sp: [-8, 0, 0], ch: [-14, 0, 0], hd: [-10, 0, 0], L: { to: [.30, .70, .40] }, R: { to: [.30, .68, .40] }, l: { at: [.13, .22], pitch: 34 }, r: { at: [.15, -.20], pitch: 50, yaw: 10 } }, 'out'], [3, {}]] },
  // after a parry: he is not where they reach; he stands behind them already
  as_past: { keys: [[0, { L: { to: [.02, .20, .66] }, R: { to: [-.25, .12, .72] } }],
    [.45, { ...sunk, hip: [.12, -.34, .10], hr: [28, 24, -12], sp: [10, 10, -4], ch: [6, 12, -4], hd: [-24, -30, 6], spin: [0, 60, 0], L: { to: [.20, -.10, .40] }, R: { to: [-.30, .10, .70] } }, 'out'],
    [1, { ...soft, hip: [0, -.22, .10], hr: [16, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-14, 0, 0], spin: [0, 200, 0], L: { to: [-.04, .16, .96], w: [70, 0, 0] }, R: { to: [-.08, .12, .96], w: [70, 0, 0] } }, 'io'],
    [2, { ...soft, hip: [0, -.24, .10], hr: [20, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-18, 0, 0], spin: [0, 220, 0], L: { to: [0, -.10, .90], w: [60, 0, 0] }, R: { to: [-.04, -.14, .90], w: [60, 0, 0] } }, 'out'], [3, { spin: [0, 360, 0] }]] },
  // somebody on the floor: one hand on the neck until they sleep
  as_rest: { keys: [[0, {}],
    [.5, { hip: [0, -.24, .02], hr: [28, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-4, 0, 0], L: { to: [.20, -.30, .40] }, R: { to: [.02, .0, .50] }, ...sunk }, 'out'],
    [1, { ...knee, hip: [0, -.50, .04], hr: [40, -6, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-12, 8, 0], L: { to: [.24, -.60, .30] }, R: { to: [-.14, -.66, .68], w: [50, 0, 0] } }, 'in'], [2.2, { ...knee, hip: [0, -.51, .04], hr: [42, -6, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-4, 16, 0], L: { to: [.24, -.60, .30] }, R: { to: [-.14, -.68, .68], w: [50, 0, 0] } }, 'out'], [3, {}]] },
  // in the air: the coat first, then the heel
  as_wing: { keys: [[0, {}],
    [.5, { hip: [0, 0, 0], hr: [20, -20, 0], sp: [8, -6, 0], ch: [4, -6, 0], hd: [-14, 26, 0], L: [10, 70, 0, 20], R: [10, 70, 0, 20], l: [60, 6, 0, 90], r: [80, 6, 0, 120] }, 'out'],
    [1, { hip: [0, 0, .06], hr: [-22, 20, 0], sp: [10, 8, 0], ch: [10, 8, 0], hd: [4, -26, 0], L: [-10, 78, 0, 10], R: [-14, 70, 0, 10], l: [30, 6, 0, 80], r: [88, 2, 0, 6] }, 'in'], [2, { hip: [0, 0, .04], hr: [-14, 20, 0], sp: [8, 8, 0], ch: [8, 8, 0], hd: [0, -24, 0], L: [0, 72, 0, 20], R: [0, 66, 0, 20], l: [30, 6, 0, 70], r: [64, 4, 0, 60] }, 'out'], [3, { l: [30, 6, 0, 60], r: [4, 6, 0, 50] }]] },
  // unseen, from behind: an arm across the chest, a hand over the plate, down without a sound
  as_quiet: { keys: [[0, {}], [.5, { ...sunk, hip: [0, -.40, .06], hr: [34, -6, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-36, 6, 0], L: { to: [.12, -.08, .54] }, R: { to: [.16, .06, .50] } }, 'out'],
    [1, { ...soft, hip: [0, -.10, .06], hr: [8, 0, 0], sp: [4, 0, 0], ch: [6, 0, 0], hd: [-2, 10, 4], L: { to: [-.60, -.02, .54] }, R: { to: [-.30, .34, .54], w: [40, 0, 0] } }, 'in'],
    [1.95, { ...soft, hip: [0, -.30, -.10], hr: [6, 0, 0], sp: [8, 0, 0], ch: [10, 0, 0], hd: [6, 10, 6], L: { to: [-.58, -.14, .50] }, R: { to: [-.30, .16, .50], w: [40, 0, 0] } }, 'io'],
    [2.55, { ...knee, hip: [0, -.50, .02], hr: [40, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-10, 0, 0], L: { to: [-.12, -.64, .66] }, R: { to: [-.14, -.56, .66] } }, 'io'], [3, {}]] },
  // unseen, from above: the coat open like a lid
  as_lid: { keys: [[0, {}], [.4, { hip: [0, .02, 0], hr: [18, 0, 0], sp: [4, 0, 0], ch: [-8, 0, 0], hd: [16, 0, 0], L: [10, 98, 0, 8], R: [10, 98, 0, 8], l: [66, 10, 0, 100], r: [58, 10, 0, 104] }, 'out'],
    [.85, { hip: [0, 0, 0], hr: [24, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [16, 0, 0], L: { to: [.20, -.10, .76] }, R: { to: [.20, -.10, .76] }, l: [52, 9, 0, 80], r: [48, 9, 0, 84] }, 'io'],
    [1, { ...knee, hip: [0, -.44, 0], hr: [44, 0, 0], sp: [16, 0, 0], ch: [12, 0, 0], hd: [-8, 0, 0], L: { to: [-.10, -.58, .66], w: [60, 0, 0] }, R: { to: [-.04, -.62, .62], w: [60, 0, 0] } }, 'in'], [2.3, { ...knee, hip: [0, -.52, .02], hr: [46, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [-30, -24, 0], L: { to: [-.10, -.66, .64], w: [60, 0, 0] }, R: { to: [-.04, -.66, .60], w: [60, 0, 0] } }, 'out'], [3, {}]] },
  // the pin leaves his fingers
  as_cast: { keys: [[0, {}], [.7, { ...soft, hip: [-.02, -.16, -.06], hr: [4, -36, 0], sp: [0, -10, 0], ch: [-4, -12, 0], hd: [-4, 52, 0], L: { to: [-.10, .0, .66] }, R: { to: [.10, .40, .04] } }, 'out'], [1, { ...soft, hip: [.02, -.18, .14], hr: [16, 18, 0], sp: [6, 10, 0], ch: [4, 14, 0], hd: [-18, -34, 0], L: { to: [.16, -.24, .30] }, R: { to: [-.12, .18, 1.02], w: [20, 0, 0] } }, 'in'], [2, { ...soft, hip: [.02, -.18, .12], hr: [16, 22, 0], sp: [6, 10, 0], ch: [4, 14, 0], hd: [-18, -38, 0], L: { to: [.18, -.26, .28] }, R: { to: [-.26, -.10, .90] } }, 'out'], [3, {}]] },
};
const m = (o, q) => ({ by, active: .05, arc: 1.1, lift: 0, ...o, ...q }), light = { kind: 'light', effect: 'stagger', windup: .095, recover: .23, free: .06, reach: 1.25, damage: 9, push: 1.4, stun: .55 }, heavy = { kind: 'heavy', effect: 'down', windup: .175, active: .09, recover: .32, free: .1, reach: 1.3, damage: 20, push: 5, lift: 2, stun: 1.4, arc: 1.4 };

export default async X => {
  const { W, H, C } = X, T = await X.part('throws'), areas = await X.part('areas'), S = W.city.solid, tails = (await X.part('cloth')).make([1, 2, 3, 4].map(i => ({ names: [`tail${i}A`, `tail${i}B`], tip: .26, back: .02, free: i === 2 || i === 3 })), { g: 9, air: 2.6 }); let on = false, act = null, dark = false, last = null;
  // the blow nobody saw coming
  const unseen = (h, e) => { if (!dark || e.dead) return; const dx = e.p[0]-h.p[0], dz = e.p[2]-h.p[2], l = hyp(dx, dz) || 1; C.strike(h, e, { move: 'as_dark', damage: 9, push: 1.5, stun: .8, kind: 'light', effect: 'stagger', quiet: true }, dx/l, dz/l); W.light.flash({ p: [e.p[0], e.p[1]+1.3, e.p[2]], color: H.suit.light, r: 4, power: 9, life: .16 }); };
  const moves = {
    as_edge: m(light, { limb: 'handR', hit: unseen }), as_tap: m(light, { limb: 'handR', windup: .09, damage: 9, push: 1, stun: .6, hit: unseen, place: 'mid' }), as_coat: m(light, { limb: 'handR', windup: .13, active: .07, reach: 1.7, arc: 1.9, damage: 9, push: 2, stun: .8, hit: (h, e) => { unseen(h, e); if (!e.foe && e.figure !== 'choir_brute') e.blind = Math.max(e.blind ?? 0, .9); } }),
    as_hock: m(light, { limb: 'footR', effect: 'trip', windup: .11, damage: 9, push: 1, lift: 1.4, stun: 1.0, reach: 1.2, place: 'low', hit: unseen }), as_spur: m(light, { limb: 'elbowR', back: true, windup: .09, damage: 9, push: 2.6, reach: 1.15, hit: unseen }), as_glide: m(light, { limb: 'handR', windup: .15, damage: 11, push: 2.4, stun: .7, reach: 1.3, hit: unseen }),
    as_pounce: m(light, { limb: 'hands', effect: 'trip', leap: 1, windup: .265, recover: .30, free: .08, damage: 13, push: 1, stun: 1.2, reach: 1.15, hit: unseen }),
    as_fold: m(heavy, { limb: 'hold', kind: 'throw', effect: 'trip', safe: true, windup: .175, damage: 20, push: 1, stun: 1.8, reach: 1.2, hit: unseen }),
    as_snuff: m(heavy, { limb: 'handR', effect: 'down', windup: .19, damage: 24, push: 2.5, lift: 1.6, stun: 1.8, hit: (h, e) => { unseen(h, e); areas.ring(h.p, { r: 5.5, secs: .5, back: true, high: 1.3, width: .04 }); areas.hit(h.p, 5.5, a => { if (a === e || a.act?.react && a.act.name !== 'parried' || a.foe) return; a.blind = Math.max(a.blind ?? 0, 1.3); a.stun = 1.3; C.react(a, 'dazzled', 1.3); }, { see: true }); } }),
    as_lift: m(heavy, { limb: 'hands', effect: 'launch', windup: .15, free: .07, damage: 12, push: .8, lift: 7.4, rise: 5.6, stun: 1.2, hit: unseen }), as_past: m(heavy, { limb: 'hands', effect: 'down', safe: true, windup: .175, damage: 28, push: 7, lift: 2, stun: 1.6, arc: 1.7 }), as_rest: m(heavy, { limb: 'handR', effect: 'pin', low: true, safe: true, windup: .175, damage: 26, push: 0, lift: 0, stun: 1.7, reach: 1.15, arc: 3.2 }),
    as_wing: m(light, { limb: 'footR', air: true, effect: 'launch', windup: .105, damage: 11, push: 2, lift: 2.8, stun: .8, reach: 1.45, arc: 1.5, hit: unseen }), as_settle: m(heavy, { clip: 'slam', drop: true, safe: true, windup: .11, recover: .36, free: .11, reach: 3.2, arc: 3.2, damage: 18, push: 4, lift: 2.6, stun: 1.3 }),
    as_quiet: { by, windup: .36, active: .52, recover: .26, free: .44, reach: 1, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .56, safe: true, loud: 0, how: 'behind' }, as_lid: { by, windup: .48, active: .18, recover: .36, free: .175, reach: 1.4, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .25, safe: true, loud: 0, how: 'above' },
  };
  // the pin: rings three times, then it is as bright as a lamp for a moment
  const burst = q => { const p = [q.p[0], q.p[1]+.1, q.p[2]], floor = [p[0], Math.max(p[1]-1.4, (S.ground(p[0], p[1]+.2, p[2], 6)?.p[1] ?? p[1])), p[2]]; W.light.flash({ p, color: H.suit.light, r: 13, power: 110, life: .5 }); areas.ring(floor, { r: 4.8, secs: .4, high: .7 }); W.emit('burst', { p, r: 4.8, kind: 'flare' }); W.emit('noise', { p, loud: 10, kind: 'pin' });
    areas.hit(floor, 4.8, (a, d, ux, uz) => { if (a.foe) { a.foe.struck?.(H, { move: 'as_cast', damage: 4, push: 0, stun: 1, kind: 'burst' }, ux, uz); return; } if (a.act?.react && a.act.name !== 'parried') return; const s = 2.5*(a.figure === 'choir_brute' ? .7 : 1)*(1.15-d/12); a.blind = s; a.stun = s; C.react(a, 'dazzled', s, ux, uz); }, { high: 4 }); };
  const ability = { name: 'Ember pin', cost: 9, wait: 1.5, on: false,
    use: h => { if (T.list.filter(q => q.on && q.kind === 'pin').length >= 3) return false; const a = T.at(26, .26), p = a.p, dx = p[0]-h.p[0], dz = p[2]-h.p[2], to = [...p], who = a.who; if (h.grounded && h.state === 'ground') { h.yaw = Math.atan2(dx, dz); act = h.act = { name: 'as_cast', clip: 'as_cast', phase: .2, still: true, free: true }; }
      const sy = Math.sin(h.yaw), cy = Math.cos(h.yaw), from = [h.p[0]+sy*.5-cy*.18, h.p[1]+1.5, h.p[2]+cy*.5+sy*.18]; T.throw({ from, to, who, v: 30, g: 7, kind: 'pin', life: 2.35, size: 1.1, hit: (q, e) => { q.life = 1.1; e.alert = Math.max(e.alert ?? 0, .5); const l = hyp(q.v[0], q.v[2]) || 1; C.strike(h, e, { move: 'as_cast', damage: 3, push: .6, stun: .3, kind: 'light', effect: 'stagger', quiet: true }, q.v[0]/l, q.v[2]/l); }, tick: q => { const n = Math.floor(q.stuck/.6); if (q.on > 1 && q.data !== n && q.stuck < q.life-.1) { q.data = n; W.emit('noise', { p: q.p, loud: 13, kind: 'pin' }); X.sound('tick', { p: q.p, gain: .8, rate: 1.5 }); W.light.flash({ p: q.p, color: H.suit.light, r: 4, power: 7, life: .25 }); } }, end: q => burst(q) }); W.emit('swish', { p: h.p, kind: 'pin' }); return true; } };
  return {
    // folded into his coat: head low, elbows in, no swing in the arms
    wear: { gait: { idle: (r, t, c, also) => { also('hips', .04, 0, 0); also('chest', .13, .06, 0); also('neck', .10, 0, 0); also('head', -.06, 0, 0); also('armL', .06, 0, -.05); also('armR', .06, 0, .05); }, walk: (r, t, c, also) => { also('hips', .05, 0, 0); also('chest', .10, 0, 0); also('neck', .08, 0, 0); also('head', -.12, 0, 0); }, run: (r, t, c, also) => { also('hips', .17, 0, 0); also('chest', .10, 0, 0); also('neck', .02, 0, 0); also('head', -.24, 0, 0); }, sneak: (r, t, c, also) => { also('hips', .08, 0, 0); also('head', -.10, 0, 0); } }, wings: false, thrust: false, frail: 1.3, noise: .35, seen: .58, breaks: .9, above: 1.8, light: [1, .34, .10] },
    tune: {
      ground: { run: x(.97), sprint: x(.96), crouch: x(1.6) },
      launch: { from: 1e9, arm: 1e9, full: 2e9 },
      glide: { k: x(.78), clMax: x(.88), cd0: x(2.2), ck: x(1.2), trim: -.40, up: .42, minOpen: x(.9), open: x(.8), flapCost: 1e9 },
      land: { soft: x(1.4), hard: x(1.27), stop: x(.7), ring: x(.6) },
      tether: { range: x(.95), thrust: 3, cost: x(.75), winch: x(.75) },
      wall: { upV: 8.2, upG: 3.2, upTime: 1.65, cling: 2.6, slip: 1.6, maxSame: 4, kickUp: x(.95) },
      ledge: { shimmy: x(1.45), climb: x(.83) }, perch: { snap: x(1.4) }, dash: { v: x(.92), cost: x(.67) },
    },
    scale: { all: { damage: .92, push: .9 }, hush_hoist: { windup: .8, reach: 1.5 } },
    moves, clips, ability,
    set: { palm: 'as_edge', palm_off: 'as_tap', turn: 'as_coat', reap: 'as_hock', elbow_back: 'as_spur', step_palm: 'as_glide', leap_knee: 'as_pounce', both_palms: 'as_fold', over: 'as_snuff', lift_palm: 'as_lift', counter: 'as_past', pin: 'as_rest', air_turn: 'as_wing', slam: 'as_settle', hush_back: 'as_quiet', hush_drop: 'as_lid' },
    on() { on = true; tails.on(); last = null; }, dress() { tails.on(); }, off() { if (H.act === act && act) H.act = null; act = null; on = false; },
    update(dt) {
      if (act) { if (H.act !== act) act = null; else { act.phase += dt*(act.phase < 1 ? 12 : 5); if (act.phase >= 3) { H.act = null; act = null; } } }
      const a = H.act; if (a !== last) { last = a; const t = a?.target; dark = !!t && a.move?.own === 'ashen' && !t.foe && ((t.alert ?? 1) < .6 || t.blind > 0); }
      if (tails.real) { const g = H.gliding, sp = H.speed ?? 0; for (let i = 0; i < 4; i++) { const side = i < 2 ? 1 : -1, back = i === 0 || i === 3; if (g) tails.want(i, side*(back ? .35 : .85), -.75, back ? -.25 : -.05, .85); else if (H.state === 'wall' || H.state === 'cling' || H.state === 'perch') tails.want(i, side*.12, -1, back ? -.15 : .05, .15); else tails.want(i, side*(back ? .06 : .16), -1, back ? -.08 : .02, sp > 6 ? .05 : .16); } }
    },
    stand: { colours: { 'midnight suit': [.150, .145, .140, .86, 0], panel: [.085, .082, .080, .74, 0], gunmetal: [.42, .19, .085, .36, .9], 'black glass': [.34, .15, .065, .30, .9], sole: [.030, .028, .027, .9, 0] }, lights: { 'solar seam': [1.5, .50, .14], 'helmet line': [7, 2.7, .75] }, build: { chest: [1.03, 1, 1.05], hips: [1.05, 1, 1.05] } },
  };
};
