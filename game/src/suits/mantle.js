// Mantle: slate plates, brass edges and a cape in five stiff panels that folds like a screen. His wings do not beat: in the glide he only sinks, or falls on purpose:
// the steepest dive, the heaviest blow, and a cape that turns shots aside. Up is by hand: long climbs straight up a wall.
// Bulwark (Z): the cape closes round him. While it is closed nothing reaches him, and all of it goes out again when it opens: by itself after 1.7 s, or earlier with a second press.
import { hyp } from './parts/len.js';
const x = k => v => v*k, by = ['halflight'], clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const firm = { l: { at: [.18, .30], yaw: 10 }, r: { at: [.22, -.32], pitch: 8, yaw: 42 } }, deep = { l: { at: [.17, .54], yaw: 6 }, r: { at: [.19, -.50], pitch: 44, yaw: 22 } }, wide = { l: { at: [.28, .20], yaw: 20 }, r: { at: [.30, -.22], pitch: 6, yaw: 34 } }, knee = { l: { at: [.18, .36], yaw: 10 }, r: { at: [.16, -.34], pitch: 62, yaw: 8 } };
const wrap = { hip: [0, -.40, -.02], hr: [22, -10, 0], sp: [16, 0, 0], ch: [14, 0, 0], hd: [2, 6, 0], L: { to: [-.52, .02, .40], w: [-20, 0, 0] }, R: { to: [-.50, -.12, .44], w: [-20, 0, 0] }, ...wide };

const clips = {
  // a fist from above, with the whole back behind it
  mn_hew: { keys: [[0, {}],
    [.25, { ...firm, hip: [-.03, -.13, -.08], hr: [2, -40, 4], sp: [-2, -8, 2], ch: [-4, -8, 1], hd: [-4, 46, -2], L: { to: [-.05, -.02, .72], w: [26, 0, 0] }, R: { to: [.44, .40, .24] } }, 'lin'],
    [.46, { ...firm, hip: [-.05, -.17, -.13], hr: [-2, -48, 6], sp: [-6, -14, 4], ch: [-10, -16, 2], hd: [0, 62, -4], L: { to: [-.08, .06, .78], w: [30, 0, 0] }, R: { to: [.30, .82, -.18] } }, 'out'],
    [.66, { ...firm, hip: [-.02, -.21, .02], hr: [12, -18, 3], sp: [2, -2, 2], ch: [-2, -2, 1], hd: [-14, 14, -2], L: { to: [.30, -.02, .56], w: [16, 0, 0] }, R: { to: [.20, .80, .34] }, l: { at: [.175, .42], yaw: 8 }, r: { at: [.205, -.41], pitch: 26, yaw: 32 } }, 'in'],
    [.84, { ...deep, hip: [.01, -.25, .13], hr: [22, 5, 1], sp: [8, 7, 1], ch: [5, 9, 0], hd: [-24, -17, -1], L: { to: [.40, -.18, .36] }, R: { to: [.02, .48, .84] }, l: { at: [.17, .49], yaw: 7 }, r: { at: [.195, -.46], pitch: 36, yaw: 26 } }, 'lin'],
    [1, { ...deep, hip: [.03, -.29, .22], hr: [30, 24, 0], sp: [12, 14, 0], ch: [10, 18, 0], hd: [-32, -44, 0], L: { to: [.44, -.30, .16] }, R: { to: [-.20, -.06, 1.0] } }, 'lin'],
    [1.9, { ...deep, hip: [.04, -.36, .24], hr: [42, 34, 0], sp: [15, 16, 0], ch: [12, 20, 0], hd: [-40, -56, 0], L: { to: [.46, -.30, -.04] }, R: { to: [-.40, -.66, .62] } }, 'out'], [3, {}]] },
  // the back of the fist, out of a half turn
  mn_back: { keys: [[0, {}],
    [.48, { ...firm, hip: [.02, -.24, .02], hr: [14, 34, 0], sp: [8, 14, 0], ch: [6, 18, 0], hd: [-10, -52, 0], spin: [0, 40, 0], L: { to: [.20, -.24, .30] }, R: { to: [-.78, .10, .34] } }, 'out'],
    [.76, { ...wide, hip: [.01, -.23, .06], hr: [10, 2, 3], sp: [5, 1, 1], ch: [3, 0, 0], hd: [-7, -8, 0], spin: [0, 14, 0], L: { to: [.18, -.32, .34] }, R: { to: [-.34, .14, .80] } }, 'in'],
    [1, { ...wide, hip: [0, -.22, .08], hr: [6, -34, 6], sp: [2, -12, 2], ch: [0, -20, 0], hd: [-4, 40, 0], spin: [0, -14, 0], L: { to: [.12, -.36, .34] }, R: { to: [.44, .12, .92] } }, 'lin'],
    [2, { ...wide, hip: [-.02, -.24, .04], hr: [4, -58, 8], sp: [0, -14, 3], ch: [-2, -22, 0], hd: [-2, 58, 0], spin: [0, -26, 0], L: { to: [.02, -.40, .40] }, R: { to: [.98, .02, .26] } }, 'out'], [3, {}]] },
  // his heel on their foot and shin
  mn_stamp: { keys: [[0, {}],
    [.58, { hip: [.07, -.10, -.02], hr: [-6, -10, -6], sp: [6, 0, 0], ch: [8, 0, 0], hd: [6, 10, 4], L: { to: [.40, .02, .50] }, R: { to: [.42, .06, .44] }, l: { at: [.12, .02], yaw: 16 }, r: [86, 8, 0, 96] }, 'out'],
    [1, { hip: [.05, -.24, .14], hr: [18, 8, -4], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-14, -6, 0], L: { to: [.46, -.34, .36] }, R: { to: [.50, -.36, .30] }, l: { at: [.12, -.10], pitch: 24, yaw: 18 }, r: { at: [.10, .66], yaw: 10 } }, 'in3'],
    [2, { hip: [.05, -.30, .16], hr: [24, 10, -4], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-18, -8, 0], L: { to: [.48, -.38, .28] }, R: { to: [.50, -.40, .24] }, l: { at: [.12, -.10], pitch: 30, yaw: 18 }, r: { at: [.10, .66], yaw: 10 } }, 'out'], [3, {}]] },
  // somebody behind him: the whole back, plates first
  mn_lean: { keys: [[0, {}],
    [.44, { ...firm, hip: [0, -.18, .12], hr: [22, 6, 0], sp: [12, 0, 0], ch: [10, 0, 0], hd: [-16, -8, 0], L: { to: [-.36, -.02, .58] }, R: { to: [-.34, -.06, .56] } }, 'out'],
    [.72, { hip: [0, -.23, -.08], hr: [2, 0, 0], sp: [2, -2, 0], ch: [0, -2, 0], hd: [4, -22, 0], L: { to: [.12, -.42, .54] }, R: { to: [.14, -.44, .52] }, l: { at: [.18, .30], pitch: -6, yaw: 10 }, r: { at: [.23, -.46], pitch: 4, yaw: 43 } }, 'lin'],
    [1, { hip: [0, -.26, -.30], hr: [-20, -8, 0], sp: [-10, -4, 0], ch: [-12, -4, 0], hd: [26, -40, 0], L: { to: [.40, -.50, .26] }, R: { to: [.42, -.50, .24] }, l: { at: [.18, .30], pitch: -14, yaw: 10 }, r: { at: [.24, -.60], yaw: 44 } }, 'lin'],
    [2, { hip: [0, -.27, -.33], hr: [-24, -10, 0], sp: [-12, -4, 0], ch: [-14, -4, 0], hd: [28, -48, 0], L: { to: [.48, -.50, .24] }, R: { to: [.50, -.50, .22] }, l: { at: [.18, .30], pitch: -18, yaw: 10 }, r: { at: [.24, -.60], yaw: 44 } }, 'out'], [3, {}]] },
  // across the gap with the shoulder down
  mn_ram: { keys: [[0, {}],
    [.45, { hip: [0, -.30, -.06], hr: [30, 28, 0], sp: [12, 8, 0], ch: [8, 8, 0], hd: [-34, -34, 0], L: { to: [.20, -.30, -.10] }, R: { to: [-.52, -.10, .46] }, l: { at: [.14, .36], yaw: 6 }, r: { at: [.18, -.44], pitch: 52, yaw: 20 } }, 'out'],
    [1, { hip: [.05, -.32, .30], hr: [38, 54, -8], sp: [12, 12, -4], ch: [6, 12, -4], hd: [-40, -72, 6], L: { to: [.34, -.30, -.36] }, R: { to: [-.62, -.16, .36] }, l: { at: [.15, .16], pitch: 20, yaw: 24 }, r: { at: [.14, .60], yaw: 0 } }, 'in'],
    [2, { hip: [.05, -.30, .32], hr: [32, 58, -8], sp: [10, 14, -4], ch: [4, 14, -4], hd: [-34, -78, 6], L: { to: [.40, -.26, -.40] }, R: { to: [-.56, -.22, .38] }, l: { at: [.15, .16], pitch: 26, yaw: 24 }, r: { at: [.14, .60], yaw: 0 } }, 'out'], [3, {}]] },
  // from far: up, and both fists down
  mn_toll: { keys: [[0, {}],
    [.28, { hip: [0, -.34, .04], hr: [36, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-40, 0, 0], L: { to: [.20, -.40, .60] }, R: { to: [.20, -.40, .60] }, l: { at: [.16, .22], pitch: 20 }, r: { at: [.18, -.32], pitch: 48, yaw: 12 } }, 'io'],
    [.48, { hip: [0, -.14, .02], hr: [10, 0, 0], sp: [0, 0, 0], ch: [-4, 0, 0], hd: [-10, 0, 0], L: { to: [.06, .38, .86] }, R: { to: [.04, .38, .86] }, l: [18, 10, 0, 64], r: [-8, 10, 0, 52] }, 'lin'],
    [.68, { hip: [0, .04, -.02], hr: [-18, 0, 0], sp: [-12, 0, 0], ch: [-16, 0, 0], hd: [22, 0, 0], L: { to: [-.18, .96, -.10] }, R: { to: [-.20, .96, -.10] }, l: [24, 10, 0, 96], r: [2, 10, 0, 78] }, 'out'],
    [.80, { hip: [0, -.04, .04], hr: [6, 0, 0], sp: [-2, 0, 0], ch: [-4, 0, 0], hd: [0, 0, 0], L: { to: [-.18, .90, .30] }, R: { to: [-.20, .90, .30] }, l: [30, 14, 0, 66], r: [6, 16, 0, 60] }, 'in'],
    [.90, { ...wide, hip: [0, -.24, .10], hr: [30, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-22, 0, 0], L: { to: [-.18, .44, .84] }, R: { to: [-.20, .43, .84] }, l: { at: [.28, .20], y: .10, yaw: 20 }, r: { at: [.30, -.22], y: .06, pitch: 20, yaw: 34 } }, 'lin'],
    [1, { ...wide, hip: [0, -.44, .16], hr: [52, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], hd: [-44, 0, 0], L: { to: [-.18, -.34, .90] }, R: { to: [-.20, -.36, .90] } }, 'lin'],
    [2, { ...wide, hip: [0, -.50, .16], hr: [58, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], hd: [-46, 0, 0], L: { to: [-.14, -.76, .60] }, R: { to: [-.16, -.78, .60] } }, 'out'], [3, {}]] },
  // ending, off the beat: both forearms open like a gate
  mn_gate: { shake: .010, keys: [[0, {}],
    [.66, { ...firm, hip: [0, -.34, -.16], hr: [18, -6, 0], sp: [16, 0, 0], ch: [16, 0, 0], hd: [-12, 6, 0], L: { to: [-.86, -.02, .34] }, R: { to: [-.84, -.16, .38] } }, 'out'],
    [1, { ...deep, hip: [0, -.26, .28], hr: [10, 0, 0], sp: [-4, 0, 0], ch: [-14, 0, 0], hd: [-4, 0, 0], L: { to: [.52, .10, .84] }, R: { to: [.52, .06, .84] } }, 'in3'],
    [2, { ...deep, hip: [0, -.24, .28], hr: [4, 0, 0], sp: [-8, 0, 0], ch: [-18, 0, 0], hd: [4, 0, 0], L: { to: [.98, .06, .20] }, R: { to: [.98, .02, .20] } }, 'out'], [3, {}]] },
  // ending, on the beat: he takes hold, turns once and puts them down like a door
  mn_door: { keys: [[0, {}],
    [.40, { ...firm, hip: [0, -.20, .12], hr: [14, 10, 0], sp: [6, 4, 0], ch: [4, 6, 0], hd: [-14, -10, 0], L: { to: [-.10, .12, .92] }, R: { to: [-.18, .06, .92] } }, 'out'],
    [1, { ...wide, hip: [0, -.12, -.10], hr: [-12, 0, 0], sp: [-8, 0, 0], ch: [-10, 0, 0], hd: [12, 0, 0], spin: [0, 172, 0], L: { to: [-.16, .86, .22] }, R: { to: [-.22, .88, .18] } }, 'io'],
    [1.40, { ...wide, hip: [0, -.22, .02], hr: [12, 0, 0], sp: [2, 0, 0], ch: [-2, 0, 0], hd: [0, 0, 0], spin: [0, 258, 0], L: { to: [-.15, .60, .72] }, R: { to: [-.20, .62, .70] } }, 'io'],
    [1.75, { ...firm, hip: [0, -.38, .06], hr: [34, 0, 0], sp: [11, 0, 0], ch: [6, 0, 0], hd: [-14, 0, 0], spin: [0, 312, 0], L: { to: [-.14, .02, .96] }, R: { to: [-.18, .02, .94] }, l: { at: [.18, .30], yaw: 10 }, r: { at: [.18, -.32], pitch: 38, yaw: 20 } }, 'lin'],
    [2.10, { ...knee, hip: [0, -.50, .08], hr: [50, 0, 0], sp: [18, 0, 0], ch: [12, 0, 0], hd: [-24, 0, 0], spin: [0, 348, 0], L: { to: [-.14, -.64, .68] }, R: { to: [-.18, -.66, .64] } }, 'out'],
    [2.35, { ...knee, hip: [0, -.48, .08], hr: [46, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], hd: [-30, 0, 0], spin: [0, 360, 0], L: { to: [-.14, -.64, .66] }, R: { to: [-.18, -.66, .62] } }, 'out'], [3, { spin: [0, 360, 0] }]] },
  // held back: from the knees, shoulder and forearm upwards
  mn_heave: { keys: [[0, {}],
    [.52, { hip: [-.02, -.48, .02], hr: [38, -30, 0], sp: [14, -10, 0], ch: [10, -12, 0], hd: [-40, 42, 0], L: { to: [-.2, -.10, .6] }, R: { to: [.10, -.86, .16] }, l: { at: [.18, .32], yaw: 10 }, r: { at: [.22, -.30], pitch: 34, yaw: 30 } }, 'out'],
    [.78, { hip: [.01, -.26, .09], hr: [14, 0, 0], sp: [4, 2, 0], ch: [-1, 3, -2], hd: [-24, 0, 0], L: { to: [.18, -.42, .44] }, R: { to: [.0, -.50, .76] }, l: { at: [.16, .31], pitch: 14, yaw: 9 }, r: { at: [.20, -.27], pitch: 44, yaw: 23 } }, 'in'],
    [1, { hip: [.03, .0, .16], hr: [-14, 30, 0], sp: [-8, 14, 0], ch: [-14, 18, -4], hd: [20, -40, 0], L: { to: [.34, -.56, .10] }, R: { to: [-.34, .56, .70] }, l: { at: [.14, .30], pitch: 30, yaw: 8 }, r: { at: [.18, -.24], pitch: 54, yaw: 16 } }, 'lin'],
    [2, { hip: [.03, .03, .16], hr: [-20, 36, 0], sp: [-10, 16, 0], ch: [-16, 20, -6], hd: [26, -44, 0], L: { to: [.38, -.58, .02] }, R: { to: [-.30, .92, .22] }, l: { at: [.14, .30], pitch: 34, yaw: 8 }, r: { at: [.18, -.24], pitch: 58, yaw: 16 } }, 'out'], [3, {}]] },
  // after a parry: the cape goes round them, he turns, they are on the floor behind him
  mn_furl: { keys: [[0, { L: { to: [-.10, .30, .70] }, R: { to: [-.30, .16, .72] } }],
    [.45, { ...wide, hip: [0, -.26, .06], hr: [16, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-14, 0, 0], spin: [0, -50, 0], L: { to: [.34, .20, .86] }, R: { to: [.34, .16, .86] } }, 'out'],
    [1, { ...wide, hip: [0, -.42, -.04], hr: [28, 0, 0], sp: [16, 0, 0], ch: [14, 0, 0], hd: [-6, 0, 0], spin: [0, -230, 0], L: { to: [-.50, -.10, .56] }, R: { to: [-.50, -.16, .56] } }, 'io'],
    [1.55, { ...wide, hip: [0, -.33, -.04], hr: [15, 0, 0], sp: [8, -5, 0], ch: [4, -6, 0], hd: [-2, 10, 0], spin: [0, -310, 0], L: { to: [.14, -.20, .74] }, R: { to: [.18, -.22, .74] } }, 'lin'],
    [2.15, { ...wide, hip: [0, -.26, -.04], hr: [4, 0, 0], sp: [0, -10, 0], ch: [-6, -12, 0], hd: [2, 20, 0], spin: [0, -360, 0], L: { to: [.72, -.24, .30] }, R: { to: [.80, -.20, .24] } }, 'out'], [3, { spin: [0, -360, 0] }]] },
  // somebody on the floor: one knee, one hand, all his weight
  mn_weigh: { keys: [[0, {}],
    [.44, { hip: [0, .02, .02], hr: [8, 0, 0], sp: [2, 0, 0], ch: [-4, 0, 0], hd: [16, 0, 0], L: { to: [.30, -.20, .30] }, R: { to: [.10, .62, .20] }, l: [30, 8, 0, 60], r: [70, 8, 0, 110] }, 'out'],
    [.74, { hip: [0, -.24, .04], hr: [28, 4, 0], sp: [9, 2, 0], ch: [3, 3, 0], hd: [0, -5, 0], L: { to: [.36, -.38, .24] }, R: { to: [-.02, .16, .84], w: [35, 0, 0] }, l: { at: [.18, .37], y: .06, yaw: 10 }, r: [34, 8, 0, 112] }, 'in'],
    [1, { ...knee, hip: [0, -.52, .06], hr: [48, 8, 0], sp: [16, 4, 0], ch: [10, 6, 0], hd: [-16, -10, 0], L: { to: [.38, -.52, .10] }, R: { to: [-.20, -.72, .62], w: [70, 0, 0] } }, 'lin'],
    [2.2, { ...knee, hip: [0, -.53, .06], hr: [50, 8, 0], sp: [16, 4, 0], ch: [10, 6, 0], hd: [-10, -10, 0], L: { to: [.40, -.50, .08] }, R: { to: [-.20, -.74, .62], w: [70, 0, 0] } }, 'out'], [3, {}]] },
  // in the air: one fist down; and the last one drives both down with him
  mn_drop: { keys: [[0, {}],
    [.24, { hip: [0, 0, -.02], hr: [-2, -30, 0], sp: [-2, -6, 0], ch: [-4, -6, 0], hd: [0, 36, 0], L: { to: [-.06, -.04, .72] }, R: { to: [.44, .40, .24] }, l: [42, 6, 0, 66], r: [-2, 8, 0, 50] }, 'lin'],
    [.44, { hip: [0, 0, -.04], hr: [-8, -40, 0], sp: [-6, -12, 0], ch: [-12, -14, 0], hd: [6, 52, 0], L: { to: [-.1, 0, .8] }, R: { to: [.26, .88, -.18] }, l: [54, 6, 0, 88], r: [-6, 8, 0, 70] }, 'out'],
    [.66, { hip: [0, 0, .02], hr: [10, -16, 0], sp: [2, -2, 0], ch: [-2, -2, 0], hd: [-12, 18, 0], L: { to: [.24, .04, .62] }, R: { to: [.16, .82, .40] }, l: [49, 7, 0, 89], r: [-13, 8, 0, 60] }, 'in'],
    [.84, { hip: [0, 0, .06], hr: [26, 4, 0], sp: [7, 5, 0], ch: [4, 8, 0], hd: [-26, -12, 0], L: { to: [.48, .08, .34] }, R: { to: [-.02, .36, .90] }, l: [44, 8, 0, 90], r: [-20, 8, 0, 51] }, 'lin'],
    [1, { hip: [0, 0, .10], hr: [40, 22, 0], sp: [12, 12, 0], ch: [10, 18, 0], hd: [-40, -40, 0], L: { to: [.62, .10, .10] }, R: { to: [-.24, -.30, .94] }, l: [40, 8, 0, 90], r: [-26, 8, 0, 44] }, 'lin'],
    [2, { hip: [0, 0, .10], hr: [48, 28, 0], sp: [12, 14, 0], ch: [10, 20, 0], hd: [-44, -46, 0], L: { to: [.66, .10, 0] }, R: { to: [-.36, -.72, .56] }, l: [36, 8, 0, 80], r: [-20, 8, 0, 48] }, 'out'], [3, { l: [30, 6, 0, 60], r: [4, 6, 0, 50] }]] },
  // straight down behind the cape, knees and both fists
  mn_fall: { shake: .012, keys: [[0, {}],
    [.66, { hip: [0, .06, 0], hr: [12, 0, 0], sp: [4, 0, 0], ch: [-14, 0, 0], hd: [18, 0, 0], L: { to: [.30, .92, -.10] }, R: { to: [.30, .92, -.10] }, l: [92, 12, 0, 124], r: [86, 12, 0, 126] }, 'out'],
    [.9, { hip: [0, 0, 0], hr: [30, 0, 0], sp: [10, 0, 0], ch: [4, 0, 0], hd: [10, 0, 0], L: { to: [.06, .56, .66] }, R: { to: [.06, .56, .66] }, l: [60, 12, 0, 100], r: [30, 10, 0, 86] }, 'in'],
    [.95, { hip: [0, -.26, .02], hr: [46, 0, 0], sp: [15, 0, 0], ch: [8, 0, 0], hd: [-14, 0, 0], L: { to: [.08, -.14, .92] }, R: { to: [.08, -.14, .92] }, l: [66, 12, 0, 92], r: [14, 9, 0, 100] }, 'lin'],
    [1, { ...knee, hip: [0, -.60, .04], hr: [62, 0, 0], sp: [20, 0, 0], ch: [12, 0, 0], hd: [-40, 0, 0], L: { to: [.10, -.78, .56] }, R: { to: [.10, -.78, .56] } }, 'lin'],
    [2.2, { ...knee, hip: [0, -.58, .04], hr: [56, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], hd: [-54, 0, 0], L: { to: [.12, -.80, .54] }, R: { to: [.12, -.80, .54] } }, 'out'], [3, {}]] },
  // unseen: the cape closes over somebody and opens again, and they are asleep
  mn_shroud: { keys: [[0, {}], [.55, { hip: [0, -.26, .04], hr: [16, 0, 0], sp: [6, 0, 0], ch: [0, 0, 0], hd: [-16, 0, 0], L: { to: [.76, .34, .44] }, R: { to: [.76, .34, .44] } }, 'out'],
    [1, { ...wide, hip: [0, -.16, .06], hr: [16, 0, 0], sp: [12, 0, 0], ch: [12, 0, 0], hd: [2, 0, 0], L: { to: [-.52, .12, .60] }, R: { to: [-.50, .02, .62] } }, 'in'],
    [1.95, { ...wide, hip: [0, -.26, .02], hr: [22, 0, 0], sp: [14, 0, 0], ch: [14, 0, 0], hd: [10, 0, 0], L: { to: [-.52, .02, .56] }, R: { to: [-.50, -.08, .58] } }, 'io'],
    [2.55, { ...knee, hip: [0, -.50, .04], hr: [44, 0, 0], sp: [16, 0, 0], ch: [8, 0, 0], hd: [-6, 0, 0], L: { to: [-.10, -.64, .70] }, R: { to: [-.14, -.62, .66] } }, 'io'], [3, {}]] },
  mn_bulwark: { shake: .004, keys: [[0, {}], [1, wrap, 'over'], [2, { ...wrap, hip: [0, -.43, -.02] }, 'lin'], [2.2, { ...wide, hip: [0, -.18, .04], hr: [-8, 0, 0], sp: [-8, 0, 0], ch: [-18, 0, 0], hd: [8, 0, 0], L: { to: [.98, .22, .10] }, R: { to: [.98, .22, .10] } }, 'in3'], [2.6, { ...wide, hip: [0, -.20, .04], hr: [-4, 0, 0], sp: [-6, 0, 0], ch: [-12, 0, 0], hd: [4, 0, 0], L: { to: [.92, .06, .10] }, R: { to: [.92, .06, .10] } }, 'out'], [3, {}]] },
};
const m = (o, q) => ({ by, active: .07, arc: 1.2, lift: 0, ...o, ...q }), light = { kind: 'light', effect: 'stagger', windup: .15, recover: .32, free: .095, reach: 1.30, damage: 11.5, push: 4, stun: .85 }, heavy = { kind: 'heavy', effect: 'down', windup: .24, recover: .44, free: .145, reach: 1.45, damage: 23, push: 9, lift: 3, stun: 1.6, arc: 1.4 };
const moves = {
  mn_hew: m(light, { limb: 'handR' }), mn_hew_off: m(light, { limb: 'handR', clip: 'mn_hew', mirror: true }), mn_back: m(light, { limb: 'handR', windup: .175, damage: 13, push: 5.5, arc: 1.7 }), mn_stamp: m(light, { limb: 'footR', effect: 'trip', windup: .17, damage: 11.5, push: 1.5, lift: 1.5, stun: 1.2, reach: 1.15, place: 'low' }),
  mn_lean: m(light, { limb: 'hands', back: true, windup: .12, damage: 10, push: 6.5, reach: 1.15, arc: 1.4 }), mn_ram: m(light, { limb: 'elbowR', windup: .2, damage: 13, push: 7.5, stun: 1.0, reach: 1.2 }), mn_toll: m(light, { limb: 'hands', leap: 1, windup: .38, recover: .38, free: .11, damage: 16.5, push: 5, stun: 1.2, reach: 1.35 }),
  mn_gate: m(heavy, { limb: 'hands', damage: 21.5, push: 13, reach: 1.5, arc: 1.7 }), mn_door: m(heavy, { limb: 'hold', kind: 'throw', effect: 'fling', safe: true, windup: .255, active: .12, damage: 26, push: 8, lift: 5.5, stun: 1.9, reach: 1.2 }), mn_heave: m(heavy, { limb: 'elbowR', effect: 'launch', windup: .225, free: .11, damage: 15, push: 1, lift: 7.6, rise: 4.5, stun: 1.5, reach: 1.25 }),
  mn_furl: m(heavy, { limb: 'hold', kind: 'throw', effect: 'fling', safe: true, windup: .19, active: .10, damage: 24.5, push: 9, lift: 2.4, stun: 1.8, reach: 1.3, arc: 1.6 }), mn_weigh: m(heavy, { limb: 'handR', effect: 'pin', safe: true, low: true, windup: .24, active: .10, damage: 26, push: 0, lift: 0, reach: 1.15, arc: 3.2 }),
  mn_drop: m(light, { limb: 'handR', air: true, effect: 'launch', windup: .13, damage: 12, push: 2, lift: 2.6, reach: 1.5, arc: 1.5, stun: 1 }), mn_drive: m(heavy, { limb: 'handR', clip: 'mn_drop', mirror: true, air: true, effect: 'fling', windup: .175, damage: 24.5, push: 4, lift: -16, reach: 1.5, arc: 1.6 }),
  mn_fall: m(heavy, { drop: true, safe: true, windup: .16, active: .12, recover: .52, free: .185, reach: 6.2, arc: 3.2, damage: 27.5, push: 8.5, lift: 4.4, stun: 1.7 }),
  mn_shroud: { by, windup: .56, active: .62, recover: .36, free: .56, reach: 1, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .64, safe: true, loud: 0, how: 'behind' },
};

export default async X => {
  const { W, H, S, C } = X, areas = await X.part('areas'), cape = (await X.part('cloth')).make([1, 2, 3, 4, 5].map(i => ({ names: [`cape${i}A`, `cape${i}B`], tip: .50, back: .08 })), { g: 11, air: 3.4, lift: .32, bend: .5, top: -.42, pair: .05, floor: true });
  const B = { mode: 0, m: 0, t: 0, open: 0, kept: 0, flick: 0, fell: 0 }; let on = false, act = null;
  // what the dive does when it lands: more than anybody else's. The first ring is the combat module's, this one goes further
  W.on('land', e => { if (!on || !e.dive || e.slam || !(e.ring > 0)) return; const k = clamp((B.fell-H.p[1])/60); areas.ring(H.p, { r: 5+5*k, secs: .55, high: .8+.6*k, width: .07 }); if (k > .15) { areas.push(H.p, 4.5+3.5*k, { move: 'mn_fall', damage: 14+26*k, push: 7+4*k, lift: 3+2*k, stun: 1.5, kind: 'heavy', effect: 'down' }, { quiet: true }); H.shake?.(.35+.4*k, [0, -1, 0]); W.freeze = Math.max(W.freeze, .05+.04*k); } });
  const open = () => { B.t = 0; B.open = .5; act && (act.phase = 2); const k = Math.min(1, B.kept/4), r = 3.6+2.6*k; areas.ring(H.p, { r, secs: .42, high: .9+.8*k, width: .08 }); areas.push(H.p, r, { move: 'mn_gate', damage: 12+30*k, push: 8+6*k, lift: 3+1.5*k, stun: 1.3+.6*k, kind: 'heavy', effect: 'down' }, { quiet: true });
    const p = [H.p[0], H.p[1]+1.1, H.p[2]]; X.sound('boom', { p, gain: .35+.5*k, rate: 1.25-.35*k }); X.sound('fold', { p, gain: .8, rate: 1.1 }); W.light.flash({ p, color: H.suit.light, r: 10+8*k, power: 26+60*k, life: .3 }); W.emit('burst', { p, r, kind: 'wave' }); H.shake?.(.25+.4*k, [0, -1, 0]); W.freeze = Math.max(W.freeze, .05+.05*k); };
  const ability = { name: 'Bulwark', cost: 18, wait: 7, on: false,
    use: h => { if (h.state === 'glide' || h.state === 'tether') return false; act = h.act = { name: 'mn_bulwark', clip: 'mn_bulwark', phase: 0, still: true }; ability.on = true; B.t = 1e-3; B.kept = 0; areas.dome(h.p, { r: 1.15, secs: 1.7, follow: h }); X.sound('fold', { p: h.p, gain: .9, rate: .7 }); X.sound('clamp', { p: h.p, gain: .5, rate: .8, after: .10 }); W.emit('shield', { on: true, p: h.p }); return true; },
    again: () => { if (B.t > .25) open(); } };
  const close = () => { if (ability.on) W.emit('shield', { on: false, p: H.p }); ability.on = false; B.t = B.open = 0; if (H.act === act && act) H.act = null; act = null; };
  return {
    // he stands square and tall, and his shoulders roll with every step
    wear: { gait: { idle: (r, t, c, also) => { also('hips', -.03, 0, 0); also('chest', -.09, 0, 0); also('neck', .05, 0, 0); also('armL', 0, 0, .13); also('armR', 0, 0, -.13); }, walk: (r, t, c, also) => { const s = Math.sin(c.phase*6.2832); also('chest', -.07, s*.07, s*.045); also('hips', 0, 0, -s*.03); also('armL', 0, 0, .12); also('armR', 0, 0, -.12); }, run: (r, t, c, also) => { const s = Math.sin(c.phase*6.2832); also('hips', .07, 0, -s*.04); also('chest', .02, s*.09, s*.05); also('head', -.07, 0, 0); also('armL', 0, 0, .14); also('armR', 0, 0, -.14); } }, wings: false, thrust: false, parry: .85, frail: .95, noise: 1.25, breaks: 1.9, light: [1, .60, .22] },
    tune: {
      ground: { run: x(.92), sprint: x(.92), accel: x(.85), turnFast: x(.87) },
      glide: { k: x(.85), clMax: x(.95), cd0: x(1.28), cdFold: x(.58), trim: -.22, up: .62, down: x(1.15), rate: x(.88), bankRate: x(.74), rudder: x(.72), open: x(1.4), minOpen: x(1.2), flapCost: 1e9 },
      dive: { pull: x(2.1), max: x(1.23) },
      land: { hard: x(1.27), dive: x(.85), ring: x(1.55), stop: x(.78) },
      tether: { range: x(.84), thrust: 2, top: x(.88), reel: x(.85), winch: x(.85) },
      wall: { upV: 8.6, upG: 3.4, upTime: 1.75, cling: 1.0, slip: 3, maxSame: 4, kickOut: x(.88), v: x(.88) },
      dash: { v: x(.88), time: .17, exit: x(.9) },
    },
    scale: { all: { windup: 1.20, recover: 1.12, free: 1.10, damage: 1.12, push: 1.3, stun: 1.15 }, sweep: { slide: .9 } },
    moves, clips, ability,
    set: { palm: 'mn_hew', palm_off: 'mn_hew_off', turn: 'mn_back', reap: 'mn_stamp', elbow_back: 'mn_lean', step_palm: 'mn_ram', leap_knee: 'mn_toll', both_palms: 'mn_gate', over: 'mn_door', lift_palm: 'mn_heave', counter: 'mn_furl', pin: 'mn_weigh', air_palm: 'mn_drop', air_drive: 'mn_drive', slam: 'mn_fall', hush_back: 'mn_shroud' },
    // shots from behind and from the side break on the cape; closed, it takes everything
    turns(a, h, r, mv) { const dx = a.p[0]-h.p[0], dz = a.p[2]-h.p[2], l = hyp(dx, dz) || 1, front = (dx*Math.sin(h.yaw)+dz*Math.cos(h.yaw))/l; if (B.t > 0) { B.kept += mv?.kind === 'heavy' || mv?.kind === 'throw' ? 2 : 1; } else if (!(mv?.ray || mv?.kind === 'burst') || front > .35) return false;
      B.flick = .4; const p = [h.p[0]+dx/l*.55, h.p[1]+1.2, h.p[2]+dz/l*.55]; W.emit('blocked', { from: a, to: h, p }); W.light.flash({ p, color: H.suit.light, r: 5, power: 16, life: .16 }); h.shake?.(.10, [-dx/l, 0, -dz/l]); return true; },
    on() { on = true; cape.on(); B.t = B.open = B.flick = 0; }, dress() { cape.on(); }, off() { close(); on = false; },
    update(dt) {
      if (H.v[1] > -3 || H.grounded) B.fell = H.p[1]; B.flick = Math.max(0, B.flick-dt);
      if (ability.on) { if (H.act !== act || H.hp <= 0) close(); else if (B.t > 0) { B.t += dt; act.phase = B.t < .16 ? B.t/.16 : 1+Math.min(1, (B.t-.16)/1.5); act.free = false; const f = Math.exp(-7*dt); H.v[0] *= f; H.v[2] *= f; if (B.t > 1.7) open(); } else { B.open -= dt; act.phase = Math.min(3, 2+(.5-B.open)*2); if (B.open < .28) act.free = true; if (B.open <= 0) close(); } }
      // the cape: a fan in the glide, tight in the dive and flat on his back while he gathers light and is thrown up, shut round him behind the bulwark, open for a moment when it turns something aside
{ const st = H.state, shut = B.t > 0, now = shut ? 3 : B.open > .2 ? 4 : H.gliding ? 1 : st === 'dive' || H.v[1] < -30 ? 2 : H.charge > .1 || H.launching > 0 || H.v[1] > 12 ? 5 : 0; if (now !== B.mode) { if (now === 1) X.sound('fold', { p: H.p, gain: .8, rate: .85 }); if (now === 2) { X.sound('clamp', { p: H.p, gain: .8, rate: 1.4, after: .09 }); X.sound('slab', { p: H.p, gain: .30, rate: 1.7, after: .09 }); } B.mode = now; B.m = 0; } B.m += dt;
        // angles from the shape of the boards: each step from board to board the same, never more than ten degrees apart in flight, the outer ones a moment after the middle, and a small bounce when they slam
        if (cape.real) for (let i = 0; i < 5; i++) { const s = 2-i, late = B.m-Math.abs(s)*.027, c = late < 0 ? 0 : 1; if (now === 1) { const a = s*.175; cape.want(i, Math.sin(a), -Math.cos(a), -.06, c*.93); cape.fold(i, .14); } else if (now === 2 || now === 5) { const a = s*(late > .09 && late < .15 ? .024 : -.02); cape.want(i, Math.sin(a), -Math.cos(a), -.05, c*(late < .2 ? 1 : .85)); cape.fold(i, 0); }
          else if (now === 3) { const a = s*1.15; cape.want(i, Math.sin(a)*1.1, -.75, -Math.cos(a)*.9, .95); cape.fold(i, 0); } else if (now === 4) { cape.want(i, s*.6, -.35, -.75, .95); cape.fold(i, 0); } else if (B.flick > 0) { cape.want(i, s*.30, -.8, -.5, .7); cape.fold(i, .1); } else { cape.want(i, s*.058, -1, -.06, .12); cape.fold(i, 0); } } }
    },
    // his figure until the model is there: the same man in the colours of the suit, broader in chest and arms. By name of the palette entry in cast.json: [r, g, b, rough, metal] and light
    stand: { colours: { 'midnight suit': [.060, .072, .088, .66, 0], panel: [.105, .125, .150, .42, .15], gunmetal: [.46, .30, .105, .34, .9], 'black glass': [.05, .055, .062, .30, .6], sole: [.030, .032, .036, .85, 0] }, lights: { 'solar seam': [2.2, 1.15, .32], 'helmet line': [9, 5.0, 1.6] }, build: { chest: [1.10, 1, 1.14], armL: [1, 1.12], armR: [1, 1.12], foreL: [1, 1.18], foreR: [1, 1.18], shinL: [1, 1.10], shinR: [1, 1.10] } },
  };
};
