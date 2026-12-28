// 16 Lattice. A builder's suit: panes and struts of hard light. He lays his own floor while he runs, and in a fight he decides where the walls are.
// Moves: no glide. Running over an edge he lays steps ahead of his feet (look up to climb, down to go down, crouch to fall); in the air every press of jump is a step to jump off.
// Fights: long straight arms, low bars, and architecture: he pushes people into walls that were not there a moment ago, lifts them on pillars, throws them off ramps,
//         and folds whoever he parries into a cage. A cage is a coin: he may leave it and turn to the others, or crush it for the hardest blow he has.
// Own ability: a bridge of light forty metres long. It holds whoever walks on it.
import { clamp, wrap } from '../engine/math.js';
import { hyp } from './parts/len.js';
const CLEAR = [.62, .92, 1.35], HOT = [1.0, 1.35, 1.7], STEPS = 16, TAU = Math.PI*2;
const kneel = { l: { at: [.20, .22], yaw: 14 }, r: { at: [.20, -.30], pitch: 58, yaw: 16 } };
// how he stands: square and tall, one flat hand on a level nobody else sees, the other fist ready at the hip
const ST = { hip: [0, -.12, 0], hr: [5, -32, 0], sp: [4, 8, 0], ch: [4, 10, 0], hd: [-8, 16, 0], fin: 0, L: { to: [-.02, -.24, .74], w: [-14, 0, 0] }, R: { to: [.16, -.56, .16], w: [0, 0, 0] }, l: { at: [.16, .24], yaw: 10 }, r: { at: [.19, -.24], pitch: 12, yaw: 40 } };
const CLIPS = {
  lat_stand: { keys: [[0, ST], [3, ST]] },
  // straight from the hip, the whole arm one beam
  lat_beam: { keys: [[0, ST], [.55, { ...ST, hip: [0, -.17, -.06], hr: [4, -58, 0], ch: [2, -14, 0], hd: [-4, 54, 0], L: { to: [-.06, .04, .84] }, R: { to: [.22, -.32, -.02] }, r: { at: [.2, -.28], pitch: 6, yaw: 44 } }, 'out'],
    [1, { hip: [0, -.22, .17], hr: [10, 26, 0], sp: [4, 14, 0], ch: [2, 18, 0], hd: [-8, -44, 0], L: { to: [.20, -.34, .12] }, R: { to: [-.18, .05, 1.0], w: [0, 0, 0] }, l: { at: [.15, .44], yaw: 6 }, r: { at: [.18, -.34], pitch: 38, yaw: 24 } }, 'in3'],
    [2, { hip: [0, -.21, .15], hr: [10, 22, 0], sp: [4, 12, 0], ch: [2, 16, 0], hd: [-8, -40, 0], L: { to: [.20, -.34, .12] }, R: { to: [-.17, .04, .98] }, l: { at: [.15, .44], yaw: 6 }, r: { at: [.18, -.34], pitch: 36, yaw: 24 } }], [3, ST]] },
  // the left forearm carries a hexagon and comes across flat
  lat_plate: { keys: [[0, ST], [.55, { ...ST, hr: [6, 30, 0], ch: [4, 26, 0], hd: [-6, -44, 0], L: { to: [.62, .10, .18] }, R: { to: [-.02, -.30, .56] } }, 'out'],
    [1, { hip: [.03, -.20, .10], hr: [10, -34, 0], sp: [6, -12, 0], ch: [4, -20, 0], hd: [-10, 56, 0], L: { to: [-.42, .06, .76], w: [0, 0, 30] }, R: { to: [.26, -.44, .02] }, l: { at: [.17, .34], yaw: -6 }, r: { at: [.18, -.26], pitch: 26, yaw: 34 } }, 'in'],
    [2, { hip: [.03, -.19, .08], hr: [10, -44, 0], sp: [6, -14, 0], ch: [4, -26, 0], hd: [-10, 66, 0], L: { to: [-.56, .02, .56] }, R: { to: [.26, -.44, .02] }, l: { at: [.17, .34], yaw: -6 }, r: { at: [.18, -.26], pitch: 26, yaw: 34 } }, 'out'], [3, ST]] },
  // a full turn with the arm out like the boom of a crane
  lat_boom: { keys: [[0, ST], [.5, { hip: [0, -.24, 0], hr: [8, 40, 0], sp: [6, 14, 0], ch: [6, 16, 0], hd: [-8, -20, 0], spin: [0, 110, 0], L: { to: [-.10, -.10, .60] }, R: { to: [-.30, -.02, .60] }, l: { at: [.18, .16], yaw: 20 }, r: { at: [.18, -.16], pitch: 30, yaw: 20 } }, 'in'],
    [1, { hip: [0, -.22, .06], hr: [6, 0, -4], sp: [2, 14, 0], ch: [0, 20, 0], hd: [-6, 20, 0], spin: [0, 306, 0], L: { to: [.40, -.20, .20] }, R: { to: [.66, .10, .72], w: [0, 0, 0] }, l: { at: [.20, .24], yaw: 10 }, r: { at: [.22, -.22], pitch: 30, yaw: 30 } }, 'io'],
    [2, { hip: [0, -.18, .02], hr: [6, 0, 0], sp: [2, 6, 0], ch: [0, 6, 0], hd: [-6, 0, 0], spin: [0, 360, 0], L: { to: [.30, -.30, .30] }, R: { to: [.72, -.06, .40] }, l: { at: [.20, .24], yaw: 10 }, r: { at: [.20, -.24], pitch: 20, yaw: 30 } }, 'out'], [3, { ...ST, spin: [0, 360, 0] }]] },
  // down on one knee, a bar drawn across at the shins
  lat_bar: { keys: [[0, ST], [.5, { hip: [.04, -.34, -.04], hr: [24, 44, 0], sp: [10, 14, 0], ch: [8, 14, 0], hd: [-30, -50, 0], L: { to: [-.34, -.40, .50] }, R: { to: [.40, -.46, .24] }, l: { at: [.22, .26], yaw: 16 }, r: { at: [.20, -.32], pitch: 40, yaw: 22 } }, 'out'],
    [1, { hip: [0, -.50, .10], hr: [40, -14, 0], sp: [12, -8, 0], ch: [8, -10, 0], hd: [-42, 26, 0], L: { to: [.02, -.60, .70] }, R: { to: [-.02, -.62, .80], w: [20, 0, 0] }, l: { at: [.22, .42], yaw: 10 }, r: { at: [.20, -.34], pitch: 62, yaw: 16 } }, 'in'],
    [2, { hip: [-.02, -.46, .08], hr: [36, -50, 0], sp: [12, -16, 0], ch: [8, -18, 0], hd: [-36, 70, 0], L: { to: [.44, -.50, .30] }, R: { to: [-.46, -.52, .58] }, l: { at: [.22, .42], yaw: 10 }, r: { at: [.20, -.34], pitch: 60, yaw: 16 } }, 'out'], [3, ST]] },
  // somebody behind him: the flat hand goes back under the arm, he only turns his head
  lat_behind: { keys: [[0, ST], [.5, { ...ST, hip: [0, -.18, .08], hr: [10, 14, 0], hd: [-6, -40, 0], L: { to: [-.10, .06, .60] }, R: { to: [-.12, -.06, .56] } }, 'out'],
    [1, { hip: [0, -.22, -.10], hr: [20, -28, 0], sp: [8, -16, 0], ch: [6, -20, 0], hd: [-4, -58, 0], L: { to: [-.06, .04, .66] }, R: { to: [.20, -.24, -.86], w: [-60, 0, 0] }, l: { at: [.18, .30], yaw: 10 }, r: { at: [.18, -.42], pitch: 20, yaw: 40 } }, 'in3'],
    [2, { hip: [0, -.20, -.08], hr: [18, -24, 0], sp: [8, -14, 0], ch: [6, -18, 0], hd: [-4, -54, 0], L: { to: [-.06, .04, .66] }, R: { to: [.20, -.26, -.82], w: [-60, 0, 0] }, l: { at: [.18, .30], yaw: 10 }, r: { at: [.18, -.42], pitch: 20, yaw: 40 } }], [3, ST]] },
  // hands on a rail that is there only for him, both boots go back
  lat_mule: { keys: [[0, ST], [.55, { hip: [0, -.26, .10], hr: [38, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-30, -30, 0], L: { to: [.02, -.36, .74] }, R: { to: [.02, -.36, .74] }, l: { at: [.12, .10], yaw: 6 }, r: [70, 6, 0, 110] }, 'out'],
    [1, { hip: [0, .02, .16], hr: [72, 0, 0], sp: [6, 0, 0], ch: [0, 0, 0], hd: [-40, -34, 0], L: { to: [-.02, -.56, .66] }, R: { to: [-.02, -.56, .66] }, l: { at: [.10, .12], pitch: 24, yaw: 6 }, r: { at: [.06, -.92], y: .96, pitch: -40 } }, 'in3'],
    [2, { hip: [0, -.04, .14], hr: [62, 0, 0], sp: [6, 0, 0], ch: [0, 0, 0], hd: [-36, -30, 0], L: { to: [.02, -.50, .64] }, R: { to: [.02, -.50, .64] }, l: { at: [.10, .12], pitch: 18, yaw: 6 }, r: { at: [.08, -.78], y: .78, pitch: -30 } }, 'out'], [3, ST]] },
  // one step up on a plate, and down with the edge of the fist
  lat_step: { keys: [[0, ST], [.6, { hip: [0, .10, .02], hr: [-8, -26, 0], sp: [-4, -10, 0], ch: [-10, -14, 0], hd: [10, 34, 0], L: { to: [-.06, .20, .74] }, R: { to: [.10, .86, .02], w: [-30, 0, 0] }, l: { at: [.12, .20], y: .36, yaw: 6 }, r: { at: [.12, -.20], y: .10, pitch: 40 } }, 'out'],
    [1, { hip: [0, -.14, .18], hr: [28, 18, 0], sp: [10, 8, 0], ch: [10, 10, 0], hd: [-24, -28, 0], L: { to: [.20, -.30, .20] }, R: { to: [-.16, -.10, .96], w: [20, 0, 0] }, l: { at: [.15, .40], yaw: 6 }, r: { at: [.18, -.30], pitch: 48, yaw: 20 } }, 'in3'],
    [2, { hip: [0, -.22, .16], hr: [34, 22, 0], sp: [12, 10, 0], ch: [10, 12, 0], hd: [-28, -32, 0], L: { to: [.20, -.30, .20] }, R: { to: [-.20, -.44, .82], w: [20, 0, 0] }, l: { at: [.15, .40], yaw: 6 }, r: { at: [.18, -.30], pitch: 48, yaw: 20 } }, 'out'], [3, ST]] },
  // off a plate, forearms crossed behind a pane, all of him arrives at once
  lat_vault: { keys: [[0, ST], [.35, { hip: [0, -.30, 0], hr: [30, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-26, 0, 0], L: { to: [.20, -.50, -.20] }, R: { to: [.20, -.50, -.20] }, l: { at: [.14, .20] }, r: { at: [.16, -.22], pitch: 40 } }, 'out'],
    [.75, { hip: [0, .06, .04], hr: [6, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], L: { to: [-.20, .20, .60] }, R: { to: [-.22, .10, .64] }, l: [78, 6, 0, 104], r: [-18, 8, 0, 40] }, 'io'],
    [1, { hip: [0, 0, .14], hr: [16, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-14, 0, 0], L: { to: [-.34, .06, .78] }, R: { to: [-.36, -.06, .80] }, l: [62, 6, 0, 96], r: [-30, 8, 0, 30] }, 'in'],
    [2, { hip: [0, -.20, .06], hr: [18, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-14, 0, 0], L: { to: [-.26, .02, .70] }, R: { to: [-.28, -.08, .72] }, l: { at: [.16, .36] }, r: { at: [.18, -.26], pitch: 36 } }, 'out'], [3, ST]] },
  // ending one: both flat hands, slow in, and the wall is already there
  lat_press: { keys: [[0, ST], [.6, { hip: [0, -.30, -.12], hr: [10, 0, 0], sp: [4, 0, 0], ch: [-6, 0, 0], hd: [-8, 0, 0], L: { to: [.10, -.14, .22], w: [-60, 0, 0] }, R: { to: [.10, -.14, .22], w: [-60, 0, 0] }, l: { at: [.18, .22], yaw: 6 }, r: { at: [.20, -.34], pitch: 20, yaw: 22 } }, 'out'],
    [1, { hip: [0, -.32, .22], hr: [24, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-26, 0, 0], L: { to: [-.04, .04, .98], w: [-70, 0, 0] }, R: { to: [-.04, .04, .98], w: [-70, 0, 0] }, l: { at: [.18, .52], yaw: 6 }, r: { at: [.20, -.40], pitch: 50, yaw: 18 } }, 'in3'],
    [2.1, { hip: [0, -.32, .24], hr: [26, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-28, 0, 0], L: { to: [-.02, .04, 1.0], w: [-70, 0, 0] }, R: { to: [-.02, .04, 1.0], w: [-70, 0, 0] }, l: { at: [.18, .52], yaw: 6 }, r: { at: [.20, -.40], pitch: 52, yaw: 18 } }, 'out'], [3, ST]] },
  // ending two: he scoops the ground up under them, and it becomes a ramp
  lat_ramp: { keys: [[0, ST], [.6, { ...kneel, hip: [0, -.48, 0], hr: [44, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-40, 0, 0], L: { to: [.10, -.76, .40], w: [40, 0, 0] }, R: { to: [.10, -.76, .40], w: [40, 0, 0] } }, 'out'],
    [1, { hip: [0, -.10, .14], hr: [-4, 0, 0], sp: [-4, 0, 0], ch: [-10, 0, 0], hd: [-4, 0, 0], L: { to: [.06, .34, .86], w: [50, 0, 0] }, R: { to: [.06, .34, .86], w: [50, 0, 0] }, l: { at: [.18, .30], pitch: 14 }, r: { at: [.18, -.26], pitch: 44 } }, 'in'],
    [2, { hip: [0, -.04, .10], hr: [-12, 0, 0], sp: [-6, 0, 0], ch: [-14, 0, 0], hd: [2, 0, 0], L: { to: [.22, .84, .34] }, R: { to: [.22, .84, .34] }, l: { at: [.18, .28], pitch: 20 }, r: { at: [.18, -.24], pitch: 46 } }, 'out'], [3, ST]] },
  // one open hand turned up: the pillar under them does the lifting
  lat_pillar: { keys: [[0, ST], [.55, { hip: [0, -.36, 0], hr: [20, -20, 0], sp: [8, -8, 0], ch: [6, -8, 0], hd: [-22, 28, 0], L: { to: [.30, -.50, .10] }, R: { to: [-.04, -.70, .50], w: [70, 0, 0] }, l: { at: [.18, .24] }, r: { at: [.20, -.26], pitch: 30, yaw: 24 } }, 'out'],
    [1, { hip: [0, -.04, .08], hr: [-6, 8, 0], sp: [-4, 4, 0], ch: [-10, 6, 0], hd: [-16, -10, 0], L: { to: [.34, -.54, 0] }, R: { to: [-.10, .56, .72], w: [80, 0, 0] }, l: { at: [.16, .26], pitch: 8 }, r: { at: [.18, -.22], pitch: 36, yaw: 20 } }, 'in'],
    [2, { hip: [0, -.02, .06], hr: [-8, 8, 0], sp: [-6, 4, 0], ch: [-12, 6, 0], hd: [-22, -10, 0], L: { to: [.34, -.56, 0] }, R: { to: [-.04, .80, .44], w: [80, 0, 0] }, l: { at: [.16, .26], pitch: 10 }, r: { at: [.18, -.22], pitch: 38, yaw: 20 } }, 'out'], [3, ST]] },
  lat_air: { keys: [[0, {}], [.5, { hip: [0, .02, 0], hr: [0, -40, 0], sp: [0, -8, 0], ch: [-4, -10, 0], hd: [0, 44, 0], L: { to: [-.06, .10, .70] }, R: { to: [.24, -.10, -.10] }, l: [40, 8, 0, 70], r: [8, 8, 0, 60] }, 'out'],
    [1, { hip: [0, 0, .08], hr: [16, 24, 0], sp: [6, 12, 0], ch: [4, 16, 0], hd: [-14, -40, 0], L: { to: [.24, -.30, .10] }, R: { to: [-.16, .04, 1.0] }, l: [56, 8, 0, 84], r: [-24, 8, 0, 40] }, 'in3'], [2, { hip: [0, 0, .06], hr: [14, 18, 0], sp: [6, 10, 0], ch: [4, 14, 0], hd: [-14, -34, 0], L: { to: [.24, -.30, .10] }, R: { to: [-.14, .02, .96] }, l: [50, 8, 0, 80], r: [-20, 8, 0, 44] }], [3, { l: [30, 6, 0, 60], r: [4, 6, 0, 50] }]] },
  lat_airkick: { keys: [[0, {}], [.5, { hip: [0, .02, -.04], hr: [-10, 40, 0], sp: [6, 8, 0], ch: [4, 8, 0], hd: [0, -40, 0], L: { to: [.30, .10, .40] }, R: { to: [.10, -.20, .50] }, l: [20, 8, 0, 70], r: [96, 10, 0, 120] }, 'out'],
    [1, { hip: [0, 0, .06], hr: [-26, 10, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [6, -8, 0], L: { to: [.40, .04, .20] }, R: { to: [.36, -.20, .10] }, l: [10, 8, 0, 60], r: [96, 2, 0, 6] }, 'in3'], [2, { hip: [0, 0, .04], hr: [-24, 8, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [6, -6, 0], L: { to: [.40, .04, .20] }, R: { to: [.36, -.20, .10] }, l: [12, 8, 0, 60], r: [90, 2, 0, 16] }], [3, { l: [30, 6, 0, 60], r: [4, 6, 0, 50] }]] },
  // in the air he pulls a slab down on them with both hands
  lat_anvil: { keys: [[0, {}], [.6, { hip: [0, .04, -.06], hr: [-20, 0, 0], sp: [-10, 0, 0], ch: [-16, 0, 0], hd: [30, 0, 0], L: { to: [.02, .94, -.04], w: [-60, 0, 0] }, R: { to: [.02, .94, -.04], w: [-60, 0, 0] }, l: [-10, 8, 0, 80], r: [-20, 8, 0, 94] }, 'out'],
    [1, { hip: [0, 0, .06], hr: [50, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], hd: [-40, 0, 0], L: { to: [.04, -.36, .90], w: [-40, 0, 0] }, R: { to: [.04, -.36, .90], w: [-40, 0, 0] }, l: [60, 8, 0, 84], r: [40, 8, 0, 70] }, 'in3'], [2, { hip: [0, 0, .04], hr: [58, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], hd: [-42, 0, 0], L: { to: [.06, -.70, .58] }, R: { to: [.06, -.70, .58] }, l: [62, 8, 0, 88], r: [44, 8, 0, 76] }, 'out'], [3, { l: [30, 6, 0, 60], r: [4, 6, 0, 50] }]] },
  // the parry's answer: he steps back, both hands draw a box in the air and close it
  lat_fold: { keys: [[0, { L: { to: [.10, .20, .70] }, R: { to: [.10, .20, .70] } }], [.5, { hip: [0, -.16, -.16], hr: [-6, 0, 0], sp: [0, 0, 0], ch: [-8, 0, 0], hd: [-4, 0, 0], L: { to: [.56, .34, .54] }, R: { to: [.56, .34, .54] }, l: { at: [.18, .14] }, r: { at: [.20, -.34], pitch: 20, yaw: 20 } }, 'out'],
    [1, { hip: [0, -.22, -.12], hr: [8, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-12, 0, 0], L: { to: [-.10, .06, .80], w: [0, 0, -40] }, R: { to: [-.10, .06, .80], w: [0, 0, 40] }, l: { at: [.18, .18] }, r: { at: [.20, -.36], pitch: 26, yaw: 20 } }, 'in3'],
    [2, { hip: [0, -.20, -.12], hr: [8, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-12, 0, 0], L: { to: [-.18, .02, .62] }, R: { to: [-.18, .02, .62] }, l: { at: [.18, .18] }, r: { at: [.20, -.36], pitch: 26, yaw: 20 } }, 'io'], [3, ST]] },
  // on somebody in a cage: the cage closes to nothing
  lat_crush: { keys: [[0, ST], [.6, { hip: [0, -.18, -.08], hr: [2, 0, 0], sp: [0, 0, 0], ch: [-12, 0, 0], hd: [-6, 0, 0], L: { to: [.86, .16, .30], w: [0, 0, 0] }, R: { to: [.86, .16, .30], w: [0, 0, 0] }, l: { at: [.20, .20] }, r: { at: [.22, -.26], pitch: 20, yaw: 24 } }, 'out'],
    [1, { hip: [0, -.34, .08], hr: [20, 0, 0], sp: [10, 0, 0], ch: [12, 0, 0], hd: [-26, 0, 0], L: { to: [-.20, .02, .78], w: [0, 0, -60] }, R: { to: [-.20, .02, .78], w: [0, 0, 60] }, l: { at: [.20, .34] }, r: { at: [.22, -.32], pitch: 40, yaw: 24 } }, 'in3'],
    [2.1, { hip: [0, -.34, .06], hr: [22, 0, 0], sp: [10, 0, 0], ch: [12, 0, 0], hd: [-26, 0, 0], L: { to: [-.20, -.06, .70] }, R: { to: [-.20, -.06, .70] }, l: { at: [.20, .34] }, r: { at: [.22, -.32], pitch: 40, yaw: 24 } }], [3, ST]] },
  // the quiet one: four panes come up round them and the light goes thick. He never touches them
  lat_hush: { keys: [[0, ST], [.6, { hip: [0, -.22, -.04], hr: [12, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], hd: [-16, 0, 0], L: { to: [.46, .10, .56] }, R: { to: [.46, .10, .56] }, l: { at: [.18, .22] }, r: { at: [.20, -.26], pitch: 24, yaw: 20 } }, 'out'],
    [1, { hip: [0, -.24, .02], hr: [14, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-18, 0, 0], L: { to: [-.02, .14, .84] }, R: { to: [-.02, .14, .84] }, l: { at: [.18, .24] }, r: { at: [.20, -.26], pitch: 26, yaw: 20 } }, 'io'],
    [2.2, { hip: [0, -.32, .02], hr: [22, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-22, 0, 0], L: { to: [.02, -.40, .78], w: [-40, 0, 0] }, R: { to: [.02, -.40, .78], w: [-40, 0, 0] }, l: { at: [.18, .24] }, r: { at: [.20, -.28], pitch: 34, yaw: 20 } }, 'io'], [3, ST]] },
  // what the one inside does: hands on the panes, turning
  lat_caged: { loop: 1.7, keys: [[0, { hip: [0, -.10, 0], hr: [2, 24, 0], hd: [6, 30, 0], L: { to: [.12, .20, .52], w: [-60, 0, 0] }, R: { to: [.16, .10, .50], w: [-60, 0, 0] }, l: { at: [.13, .10] }, r: { at: [.15, -.10], yaw: 20 } }], [.5, { hip: [0, -.14, .02], hr: [6, -26, 0], hd: [2, -34, 0], L: { to: [.20, .34, .46], w: [-60, 0, 0] }, R: { to: [.08, .24, .54], w: [-60, 0, 0] }, l: { at: [.13, .10] }, r: { at: [.15, -.10], yaw: 20 } }], [1, { hip: [0, -.10, 0], hr: [2, 24, 0], hd: [6, 30, 0], L: { to: [.12, .20, .52], w: [-60, 0, 0] }, R: { to: [.16, .10, .50], w: [-60, 0, 0] }, l: { at: [.13, .10] }, r: { at: [.15, -.10], yaw: 20 } }]] },
};
const by = ['halflight'], MOVES = {
  lat_beam:   { by, place: 'high', limb: 'handR', windup: .11, active: .06, recover: .26, free: .06, reach: 1.75, arc: .8,  damage: 10, push: 3.0, lift: 0,   stun: .50, kind: 'light', effect: 'stagger' },
  lat_plate:  { by, place: 'high', limb: 'handL', windup: .11, active: .06, recover: .26, free: .06, reach: 1.45, arc: 1.2, damage: 10, push: 2.6, lift: 0,   stun: .55, kind: 'light', effect: 'stagger' },
  lat_boom:   { by, place: 'high', limb: 'handR', windup: .15, active: .07, recover: .26, free: .07, reach: 1.75, arc: 2.4, damage: 11, push: 4.0, lift: 0,   stun: .65, kind: 'light', effect: 'stagger' },
  lat_bar:    { by, place: 'low', limb: 'handR', windup: .16, active: .08, recover: .28, free: .08, reach: 1.55, arc: 1.7, damage: 9,  push: 1.4, lift: 1.5, stun: .95, kind: 'light', effect: 'trip', low: true },
  lat_behind: { by, place: 'mid', limb: 'handR', windup: .11, active: .05, recover: .26, free: .06, reach: 1.45, arc: 1.2, damage: 10, push: 4.0, lift: 0,   stun: .60, kind: 'light', effect: 'stagger', back: true },
  lat_mule:   { by, place: 'mid', limb: 'footR', windup: .14, active: .07, recover: .28, free: .07, reach: 1.60, arc: 1.0, damage: 13, push: 7.5, lift: 0,   stun: .75, kind: 'light', effect: 'stagger', back: true },
  lat_step:   { by, place: 'mid', limb: 'handR', windup: .17, active: .06, recover: .26, free: .07, reach: 1.50, arc: 1.0, damage: 12, push: 3.0, lift: 0,   stun: .65, kind: 'light', effect: 'stagger' },
  lat_vault:  { by, place: 'high', limb: 'hands', windup: .24, active: .08, recover: .31, free: .08, reach: 1.40, arc: 1.2, damage: 14, push: 6.5, lift: 1.0, stun: .80, kind: 'light', effect: 'stagger', leap: 1 },
  lat_press:  { by, place: 'mid', limb: 'hands', windup: .22, active: .09, recover: .37, free: .12, reach: 1.55, arc: 1.3, damage: 16, push: 11,  lift: 2.6, stun: 1.3, kind: 'heavy', effect: 'down' },
  lat_ramp:   { by, limb: 'hands', windup: .24, active: .09, recover: .37, free: .15, reach: 1.60, arc: 1.4, damage: 20, push: 10,  lift: 6.0, stun: 1.5, kind: 'throw', effect: 'fling', safe: true },
  lat_pillar: { by, place: 'high', limb: 'handR', windup: .21, active: .08, recover: .33, free: .10, reach: 1.70, arc: 1.2, damage: 13, push: .6,  lift: 8.4, stun: 1.3, kind: 'heavy', effect: 'launch', rise: 6.8 },
  lat_air:    { by, place: 'high', limb: 'handR', windup: .13, active: .06, recover: .24, free: .07, reach: 1.75, arc: 1.4, damage: 10, push: 1.0, lift: 3.0, stun: .80, kind: 'light', effect: 'launch', air: true },
  lat_airkick: { by, place: 'high', limb: 'footR', windup: .15, active: .07, recover: .26, free: .08, reach: 1.60, arc: 1.4, damage: 12, push: 1.8, lift: 3.4, stun: .80, kind: 'light', effect: 'launch', air: true },
  lat_anvil:  { by, limb: 'hands', windup: .18, active: .08, recover: .33, free: .12, reach: 1.50, arc: 1.6, damage: 22, push: 2,   lift: -14, stun: 1.5, kind: 'heavy', effect: 'fling', air: true },
  lat_fold:   { by, limb: 'hands', windup: .18, active: .09, recover: .33, free: .11, reach: 1.90, arc: 1.6, damage: 8,  push: 0,   lift: 0,   stun: 3.4, kind: 'light', effect: 'stagger', safe: true },
  lat_crush:  { by, limb: 'hands', windup: .26, active: .10, recover: .34, free: .20, reach: 2.30, arc: 1.6, damage: 36, push: 5,   lift: 4.0, stun: 1.6, kind: 'heavy', effect: 'down', safe: true },
  lat_hush:   { by, limb: 'hold', windup: .55, active: .60, recover: .36, free: .55, reach: 1.0, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .62, safe: true, loud: 0, how: 'behind' },
};

export default async X => {
  const { W, H } = X, C = () => W.combat, S = W.city.solid, P = await X.part('platforms'), D = await X.part('draw'), at_ = (await X.part('limbs')).at, marks = [], one = [0, 0, 0], two = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0], K = [0, 0, 0];
  let steps = STEPS, clock = 0, note = 0, noteT = 0, sweepAt = null, prints = 0, leapt = false; W.on('jump', () => { leapt = true; });
  const thin = q => q.kind === 'rail' || q.kind === 'sign' || q.kind === 'post' || q.kind === 'canopy', SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19];
  // every plate he lays is one note higher than the last, as long as he keeps laying them
  const ring = (gain, p, up = 0) => { if (clock-noteT > .9) note = 0; noteT = clock; X.sound?.('glass', { p, gain, rate: .8*2**((SCALE[Math.min(8, note)]+up)/12), wet: .3 }); note++; };
  // a hexagon of light, only to look at: where, which way it faces, size
  const mark = (x, y, z, yaw, r, secs = .22, flat = false) => { let m = marks.find(q => q.t >= q.secs); if (!m) { if (marks.length > 15) return; marks.push(m = { p: [0, 0, 0] }); } m.p[0] = x; m.p[1] = y; m.p[2] = z; m.yaw = yaw; m.r = r; m.secs = secs; m.t = 0; m.flat = flat; };
  const front = (h, a, d, y) => mark(h.p[0]+a.dx*d, h.p[1]+y, h.p[2]+a.dz*d, Math.atan2(a.dx, a.dz), .34);
  const wallBehind = (t, dx, dz, far, wide, secs) => { u[0] = dx; u[1] = 0; u[2] = dz; one[0] = t.p[0]; one[1] = t.p[1]+1; one[2] = t.p[2]; const h = S.ray(one, u, far+.5, thin); if (h && h.t < far+.4) return null; const g = S.ground(t.p[0]+dx*far, t.p[1]+.6, t.p[2]+dz*far, 2); if (!g) return null; one[0] = g.p[0]; one[1] = g.p[1]-.05; one[2] = g.p[2]; const s = P.wall(one, Math.atan2(dx, dz), wide, 2.4, secs, { owner: 'lattice', grow: .07, hp: 2 }); if (s) { X.sound?.('shell1', { p: one, gain: .45, rate: 1.25 }); W.emit('platform', { kind: 'wall', p: [one[0], one[1]+1.2, one[2]] }); } return s; };
  // somebody in a cage: he can do nothing, nobody can reach him, and it does not last
  const cage = (t, secs) => { if (t.dead || t.foe || P.caged(t)) return false; const k = t.figure === 'choir_brute' ? .6 : 1; secs *= k; P.cage(t.p, .82, 2.4, secs, { who: t, owner: 'lattice', yaw: t.yaw }); t.v[0] = t.v[2] = 0; C().react(t, 'parried', secs, H.p[0]-t.p[0], H.p[2]-t.p[2]).clip = 'lat_caged'; t.stun = secs; X.sound?.('clamp', { p: t.p, gain: .5, rate: 1.4 }); X.sound?.('shell1', { p: t.p, gain: .4, rate: 1.5 }); W.light.flash({ p: [t.p[0], t.p[1]+1.2, t.p[2]], color: CLEAR, r: 7, power: 18, life: .3 }); W.emit('platform', { kind: 'cage', p: [t.p[0], t.p[1]+1, t.p[2]], actor: t }); return true; };
  const caught = r => { let best = null; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || !P.caged(a)) continue; const d = hyp(a.p[0]-H.p[0], a.p[2]-H.p[2]); if (d < r && Math.abs(a.p[1]-H.p[1]) < 1.6) { r = d; best = a; } } return best; };
  // how many others are on their feet and near? Then the cage may wait
  const others = (t, r) => { let n = 0; for (const a of W.actors) if (a !== t && a.team === 'choir' && !a.dead && (a.alert ?? 1) >= .6 && !(a.stun > .2) && hyp(a.p[0]-H.p[0], a.p[2]-H.p[2]) < r) n++; return n; };

  // ---- the blows
  const hit = {
    lat_beam: (h, t, a) => front(h, a, 1.0, 1.32), lat_plate: (h, t, a) => front(h, a, .8, 1.28), lat_boom: (h, t, a) => front(h, a, 1.0, 1.30), lat_behind: (h, t, a) => mark(h.p[0]+a.dx*.8, h.p[1]+1.2, h.p[2]+a.dz*.8, Math.atan2(a.dx, a.dz), .30), lat_step: (h, t, a) => front(h, a, .9, 1.4), lat_vault: (h, t, a) => front(h, a, .8, 1.3), lat_air: (h, t, a) => front(h, a, 1.0, 1.2), lat_airkick: (h, t, a) => front(h, a, .9, .9),
    lat_mule(h, t, a) { mark(h.p[0]+a.dx*.9, h.p[1]+1.0, h.p[2]+a.dz*.9, Math.atan2(a.dx, a.dz), .40); if (!t.dead) wallBehind(t, a.dx, a.dz, 1.7, 1.8, 1.3); },
    lat_press(h, t, a) { front(h, a, 1.0, 1.3); wallBehind(t, a.dx, a.dz, 1.5, 2.6, 2.4); },
    lat_ramp(h, t, a) { P.stair([t.p[0]-a.dx*.5, t.p[1], t.p[2]-a.dz*.5], Math.atan2(t.v[0], t.v[2]), 4, { rise: .42, run: .6, wide: 1.5, secs: 1.5, wait: .025, owner: 'lattice' }); X.sound?.('shell1', { p: t.p, gain: .5, rate: .95 }); },
    lat_pillar(h, t, a) { for (let i = 0; i < 3; i++) mark(t.p[0], t.p[1]+.35+i*.5, t.p[2], a.t, .55, .34+i*.06, true); one[0] = t.p[0]; one[1] = t.p[1]+1.05; one[2] = t.p[2]; P.put({ p: one, h: [.55, .06, .55], yaw: Math.atan2(a.dx, a.dz), secs: .8, owner: 'lattice', grow: .05 }); },
    lat_anvil(h, t) { mark(t.p[0], t.p[1]+1.9, t.p[2], 0, .85, .4, true); },
    lat_fold(h, t) { cage(t, 3.4); },
    lat_crush(h, t, a) { P.free(t); for (let i = 0; i < 3; i++) mark(t.p[0], t.p[1]+.5+i*.55, t.p[2], i, 1.0-.2*i, .4, true); X.sound?.('glass', { p: t.p, gain: .8, rate: .7 }); X.sound?.('boom', { p: t.p, gain: .4, rate: 1.4 }); W.fx?.wave?.([t.p[0], t.p[1]+1, t.p[2]], 3.2, 14, CLEAR); W.light.flash({ p: [t.p[0], t.p[1]+1.2, t.p[2]], color: HOT, r: 11, power: 44, life: .35 });
      for (const b of W.actors) { if (b === t || b.team !== 'choir' || b.dead || P.caged(b)) continue; const x = b.p[0]-t.p[0], z = b.p[2]-t.p[2], d = hyp(x, z) || 1; if (d < 3 && Math.abs(b.p[1]-t.p[1]) < 1.6 && C().strike(H, b, { move: 'lat_shards', kind: 'burst', effect: 'down', damage: 9, push: 5, lift: 2.4, stun: 1, quiet: true }, x/d, z/d)) C().count(H); } },
    lat_hush(h, t) { P.cage(t.p, .7, 2.2, 1.0, { owner: 'lattice', yaw: t.yaw }); },
  };

  // ---- the floor he makes. A step costs nothing but there are only so many before he needs real ground again
  const lay = (x, y, z, yaw, half, secs = 2.6) => { one[0] = x; one[1] = y; one[2] = z; const s = P.put({ p: one, h: [.85, .06, half], yaw, secs, owner: 'lattice', grow: .07, tag: 'step' }); if (s) { steps--; prints++; ring(.16, one); W.emit('platform', { kind: 'step', p: [x, y, z] }); } return s; };
  const path = () => {
    const I = W.input, own = H.grounded ? P.on(H.floor) : null, push = hyp(I.move[0], I.move[1]); if (H.grounded || H.state === 'wall' || H.state === 'ledge') leapt = false; if (H.grounded && H.floor && !own) steps = Math.min(STEPS, steps+W.dt*30);
    if (H.act && !H.act.free || H.hp <= 0 || I.down('crouch') || H.gliding || H.tether) return; const sp = hyp(H.v[0], H.v[2]);
    if (H.grounded && H.state === 'ground' && sp > 4 && push > .5 && steps >= 1) {      // over the edge at a run
      const ux = H.v[0]/sp, uz = H.v[2]/sp, lead = .40+sp*.085, x = H.p[0]+ux*lead, z = H.p[2]+uz*lead, up = W.cam.dir[1], y = H.p[1]; if (S.ground(x, y+.55, z, own ? 1.0 : 2.9)) return;
      u[0] = ux; u[1] = 0; u[2] = uz; one[0] = H.p[0]; one[1] = y+1.1; one[2] = H.p[2]; if (S.ray(one, u, lead+.9, thin)) return; const rise = up > .34 ? .43 : up > .08 ? .30 : up < -.42 ? -.36 : 0, half = up > .34 ? .72 : 1.12; lay(x+ux*(half-.3), y+rise, z+uz*(half-.3), Math.atan2(ux, uz), half); return; }
    if (H.state !== 'air' || H.grounded || steps < 1) return;
    if (I.hit('jump') && steps >= 2 && H.v[1] < 4 && !H.wall && (H.above ?? 9) > .9) { lay(H.p[0], H.p[1]-.03, H.p[2], H.yaw, .75, 1.4); steps--; H.v[1] = 0; X.M?.jump?.(.94); X.sound?.('shell1', { p: H.p, gain: .22, rate: 1.9 }); return; }
    if (!leapt && push > .5 && sp > 3 && H.v[1] < -1.2 && !H.wall && (H.above ?? 9) > 1.2) { lay(H.p[0]+H.v[0]/sp*.6, H.p[1]-.26, H.p[2]+H.v[2]/sp*.6, Math.atan2(H.v[0], H.v[2]), 1.12); return; }      // ran or climbed over an edge without jumping: the road goes on
    if (I.down('jump') && push > .3 && H.v[1] < -5 && (H.above ?? 9) > 1.4) { const k = Math.max(sp, .1); lay(H.p[0]+H.v[0]/k*.5, H.p[1]-.32, H.p[2]+H.v[2]/k*.5, Math.atan2(H.v[0], H.v[2]), 1.12); } };      // held in a fall: the floor comes to him

  const strut = (a, b, w, k) => D.seg(a[0], a[1], a[2], b[0], b[1], b[2], w, CLEAR[0]*k, CLEAR[1]*k, CLEAR[2]*k, 0);
  const gait = {      // his own way to stand and move: level hands. Small turns on top, the feet stay with the hero module
    idle(r, t, c, also) { const b = Math.sin(t*1.1)*.02; also('hips', 0, -.10, 0); also('chest', -.03, .06, 0); r.arm('L', -.62+b, .10, .05, .92); r.rot('handL', -.35, 0, .10); r.arm('R', .16, .24, .10, .70); r.fins(0); },
    walk(r, t, c, also) { const s = Math.sin(c.phase*TAU); also('chest', -.04, 0, 0); r.arm('L', -.30+.16*s, .20, .05, .80); r.rot('handL', -.45, 0, .1); r.arm('R', -.10-.20*s, .20, .05, .70); r.fins(0); },
    // both palms down beside him, as if there were a rail on either side: he lays the road with them
    run(r, t, c, also) { const s = Math.sin(c.phase*TAU), k = H.grounded && P.on(H.floor) ? 1 : 0; also('hips', -.04, 0, 0); also('chest', -.05, 0, 0); r.arm('L', -.18+.42*s-.25*k, .34+.16*k, .1, .78-.30*k); r.arm('R', -.18-.42*s-.25*k, .34+.16*k, .1, .78-.30*k); r.rot('handL', -.55, 0, .15); r.rot('handR', -.55, 0, -.15); r.fins(0); },
    crouch(r, t, c, also) { r.arm('L', -.70, .20, .1, .60); r.rot('handL', -.5, 0, 0); r.fins(0); }, sneak(r, t, c, also) { r.arm('L', -.60, .24, .1, .60); r.rot('handL', -.5, 0, 0); r.fins(0); } };

  // the great finisher of the fight, in his own way: eight frames stand up round the heap, and his steps are all there again
  W.on('burst', e => { if (!(H.suit?.id === 'lattice') || e.kind !== 'undertow') return; steps = STEPS; for (let i = 0; i < 8; i++) { const g = i*.7854; mark(H.p[0]+Math.sin(g)*2.6, H.p[1]+.9, H.p[2]+Math.cos(g)*2.6, g, .55, .7); } });
  const suit = {
    wear: { glide: false, wings: false, noise: 1, seen: 1.05, gait, light: CLEAR },
    tune: { ground: { sprint: v => v*.98 }, jump: { v: v => v*.98 }, launch: { vMax: v => v*.72, vMin: v => v*.85 } },
    moves: MOVES, clips: CLIPS,
    set: { palm: 'lat_beam', palm_off: 'lat_plate', turn: 'lat_boom', reap: 'lat_bar', elbow_back: 'lat_behind', heel_back: 'lat_mule', step_palm: 'lat_step', leap_knee: 'lat_vault', both_palms: 'lat_press', wall_throw: 'lat_press', over: 'lat_ramp', ledge_throw: 'lat_ramp', lift_palm: 'lat_pillar', air_palm: 'lat_air', air_turn: 'lat_airkick', air_drive: 'lat_anvil', counter: 'lat_fold', hush_back: 'lat_hush' },
    hit: (h, t, a, m) => hit[m.name]?.(h, t, a, m),
    at(h, a, m) { if (m.name === 'lat_bar') sweepAt = { t: 0, a }; else if (!a.target && hit[m.name]) front(h, a, 1.0, 1.3); if (m.name === 'lat_vault' || m.name === 'lat_step') mark(h.p[0]-a.dx*.4, h.p[1]+.05, h.p[2]-a.dz*.4, 0, .5, .3, true); },
    // the one thing he does that combat does not know: a cage near him, and nobody else to worry about, or he looks straight at it
    strike(h, c) { if (!h.grounded || h.state === 'slide') return false; const t = caught(3.0); if (!t || c.counter.until > c.clock && c.counter.from !== t) return false; const a = Math.abs(wrap(Math.atan2(t.p[0]-h.p[0], t.p[2]-h.p[2])-h.yaw)), I = W.input, push = hyp(I.move[0], I.move[1]); if (others(t, 5) && (a > .9 || push > .3 && c.pick(h) !== t)) return false; c.chain.n = 0; return c.start('lat_crush', t); },
    // a wall that stands between them takes the blow
    turns(a, h, r, m) { const s = P.between(a.p, h.p); if (!s || m.ray) return false; P.crack(s, a.figure === 'choir_brute' ? 2 : 1); a.stun = .5; X.sound?.('shell1', { p: a.p, gain: .6, rate: 1.1 }); W.emit('blocked', { from: a, to: h, p: [s.box.c[0], s.box.c[1], s.box.c[2]], broken: false }); C().react(a, 'hurt_front', .5, -r.dx, -r.dz); return true; },
    ability: { name: 'BRIDGE', cost: 30, wait: 11, use() {
      if (H.act && !H.act.free || H.tether) return false; const d = W.cam.dir, l = hyp(d[0], d[2]) || 1, ux = d[0]/l, uz = d[2]/l, tilt = clamp((d[1]/l+.14)*1.3, -.21, .21), y0 = H.grounded ? H.p[1] : H.p[1]-.04, g = tilt*2; one[0] = H.p[0]; one[1] = y0+1.2; one[2] = H.p[2]; const n0 = hyp(1, tilt); u[0] = ux/n0; u[1] = tilt/n0; u[2] = uz/n0; const h = S.ray(one, u, 41, thin), n = Math.min(20, Math.floor(((h ? h.t : 41)-.4)/2)); if (n < 3) return false;
      P.stair([H.p[0]-ux*.6, y0-(H.grounded ? .0 : 0), H.p[2]-uz*.6], Math.atan2(ux, uz), n, { rise: g || .0001, run: 2, wide: 2.3, secs: 14, wait: .032, owner: 'bridge' }); if (!H.grounded) { steps = Math.max(steps, 4); one[0] = H.p[0]; one[1] = y0; one[2] = H.p[2]; P.put({ p: one, h: [1.15, .06, 1.1], yaw: Math.atan2(ux, uz), secs: 14, owner: 'bridge' }); if (H.v[1] < 0) H.v[1] = 0; }
      for (const a of W.actors) { if (a.team !== 'choir' || a.dead) continue; const x = a.p[0]-H.p[0], z = a.p[2]-H.p[2], f = x*ux+z*uz, s = x*uz-z*ux; if (f < .4 || f > n*2 || Math.abs(s) > 1.4 || Math.abs(a.p[1]-y0-tilt*f) > 1.7) continue; const k = s < 0 ? -1 : 1; if (C().strike(H, a, { move: 'lat_bridge', kind: 'heavy', effect: 'down', damage: 14, push: 7, lift: 4, stun: 1.2, quiet: true }, ux*.4+uz*.9*k, uz*.4-ux*.9*k)) C().count(H); }      // whoever stands where the road comes through is set aside
      for (let i = 0; i < 5; i++) X.sound?.('glass', { p: [H.p[0]+ux*i*3, y0, H.p[2]+uz*i*3], gain: .34, rate: .6*2**(SCALE[i]/12), wet: .5, at: i*.07 }); X.sound?.('wave', { p: H.p, gain: .4, rate: 1.3 }); W.light.flash({ p: [H.p[0]+ux*2, y0+.6, H.p[2]+uz*2], color: HOT, r: 14, power: 40, life: .6 }); H.shake?.(.14, [0, -1, 0]); W.emit('platform', { kind: 'bridge', p: [H.p[0], y0, H.p[2]], n }); return true; } },
    stand: { cloth: [.075, .085, .045], edge: [.55, .68, .80], light: CLEAR },
    on() { steps = STEPS; }, off() { marks.length = 0; sweepAt = null; },
    get steps() { return Math.floor(steps); }, get laid() { return prints; }, cage, parts: { platforms: P },
    update(dt) {
      clock += dt; path(); { const a = H.act; if (a?.name === 'lat_anvil' && a.struck && !a.fell) { a.fell = true; H.v[1] = -7; } } const w = H.wall?.box && P.on(H.wall.box); if (w && w.style === 'wall' && !w.cage && w.t > .25) P.take(w, true);      // his own walls let him through
      for (const m of marks) m.t += dt; if (sweepAt && (sweepAt.t += dt) > .24) sweepAt = null;
      for (const c of P.list) if (c.cage?.who && !c.fade) { const t = c.cage.who; if (t.dead || !t.act?.react) { P.free(t); break; } const k = Math.min(1, dt*10); t.p[0] += (c.cage.p[0]-t.p[0])*k; t.p[2] += (c.cage.p[2]-t.p[2])*k; t.v[0] = t.v[2] = 0; } },
    glow() {
      if (!D || W.state === 'title' || H.hidden) return; const lit = H.seams ?? 1, b = H.body;
      for (const m of marks) { if (m.t >= m.secs) continue; const k = 1-m.t/m.secs, r = m.r*(.7+.5*(1-k)), s = Math.sin(m.yaw), c = Math.cos(m.yaw); K[0] = CLEAR[0]*k*2.4; K[1] = CLEAR[1]*k*2.4; K[2] = CLEAR[2]*k*2.4; if (m.flat) D.arc(m.p, 1, 0, 0, 0, 0, 1, r, m.yaw, m.yaw+TAU, 6, 2, K); else { D.arc(m.p, c, 0, -s, 0, 1, 0, r, .5236, .5236+TAU, 6, 2, K); D.arc(m.p, c, 0, -s, 0, 1, 0, r*.62, .5236, .5236+TAU, 6, 1.2, K); } }
      if (sweepAt) { const a = sweepAt.a, q = sweepAt.t/.24, g = Math.atan2(a.dx, a.dz)+.9-1.8*q; one[0] = H.p[0]+Math.sin(g)*.35; one[1] = H.p[1]+.22; one[2] = H.p[2]+Math.cos(g)*.35; two[0] = H.p[0]+Math.sin(g)*1.9; two[1] = H.p[1]+.18; two[2] = H.p[2]+Math.cos(g)*1.9; strut(one, two, -.035, 2.6*(1-q)); }
      if (!b) return;      // the struts he wears: along both forearms, and in a blow the beam that makes the arm longer
      const a = H.act, m = a?.move, beam = m && (m.name === 'lat_beam' || m.name === 'lat_air' || m.name === 'lat_boom') ? clamp(1-Math.abs(a.left)/.12) : 0; at_('handR', one); at_('foreR', two); strut(two, one, 1.6, .7*lit);
      if (beam > 0) { const x = one[0]-two[0], y = one[1]-two[1], z = one[2]-two[2], l = hyp(x, y, z) || 1, e = .62*beam/l; v[0] = one[0]+x*e; v[1] = one[1]+y*e; v[2] = one[2]+z*e; strut(one, v, -.045, 2.4*beam); }
      at_('handL', one); at_('foreL', two); strut(two, one, 1.6, .7*lit); },
  };
  for (const n in MOVES) { MOVES[n].hit = suit.hit; if (suit.at) MOVES[n].at = suit.at; }      // the framework asks the move, not the suit
  return suit;
};
