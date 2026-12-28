// Muay Thai: upright, hands high, the front foot light. Shins, knees and elbows over short ways, and the hips go through every blow.
// The standing foot turns on its ball before the leg comes, the hips open, the arm of the same side swings down against the leg, the other hand stays at the face, and he comes back into his guard.
// on(): a foot given by the place of its ball (outwards, forward), so that it turns on the ball
const BALL = .135, on = (x, z, yaw = 0, pitch = 0, y = 0) => ({ at: [x-BALL*Math.sin(yaw*Math.PI/180), z-BALL*Math.cos(yaw*Math.PI/180)], yaw, pitch, y });
const stance = {
  hip: [0, -.055, -.03], hr: [3, -18, 0], sp: [5, 5, 0], ch: [7, 5, 0], hd: [-8, 9, 0], fin: .05,
  L: { to: [-.10, .20, .60], w: [10, 0, 0] }, R: { to: [-.06, .16, .44], w: [10, 0, 0] }, l: on(.13, .34, 10, 12), r: on(.17, -.10, 36, 14),
};
const faceL = { to: [-.14, .24, .42], w: [10, 0, 0] }, faceR = { to: [-.14, .22, .40], w: [10, 0, 0] }, neck = z => ({ to: [-.26, .10, z], w: [-40, 0, 0] });

const clips = {
  // the elbow, flat across: hips and shoulders bring it, the hand stays at his own chest
  mt_elbow: { keys: [[0, {}],
    [.38, { hip: [-.03, -.09, -.05], hr: [5, -40, 0], sp: [4, -10, 0], ch: [4, -12, 0], hd: [-6, 52, 0], L: { to: [-.12, .18, .66] }, R: [38, 62, 0, 132], l: on(.13, .36, 6, 4), r: on(.17, -.12, 40, 16) }, 'out'],
    [1, { hip: [.03, -.09, .12], hr: [8, 26, 0], sp: [6, 14, 0], ch: [6, 22, -4], hd: [-14, -48, 0], fin: .10, L: faceL, R: [84, 58, 0, 138], l: on(.13, .42, 4, 0), r: on(.17, -.10, 4, 46) }, 'whip'],
    [1.9, { hip: [.03, -.09, .13], hr: [9, 38, 0], sp: [7, 18, 0], ch: [6, 26, -4], hd: [-14, -62, 0], L: faceL, R: [84, 14, 0, 140], l: on(.13, .42, 4, 0), r: on(.17, -.10, -4, 50) }, 'out'], [3, {}]] },
  // the other elbow, from below up through the guard
  mt_elbow_up: { keys: [[0, {}],
    [.40, { hip: [.03, -.16, .02], hr: [10, 20, 0], sp: [8, 8, 0], ch: [6, 10, 4], hd: [-18, -34, 0], L: [-4, 18, 0, 126], R: faceR, l: on(.14, .38, 10, 0), r: on(.17, -.10, 20, 24) }, 'out'],
    [1, { hip: [-.02, -.03, .12], hr: [-2, -34, 0], sp: [0, -14, 0], ch: [-6, -18, 4], hd: [-2, 56, 0], fin: .12, L: [98, 26, 0, 146], R: faceR, l: on(.14, .38, -16, 44), r: on(.17, -.08, 40, 20) }, 'whip'],
    [1.9, { hip: [-.02, -.02, .12], hr: [-4, -42, 0], sp: [-2, -16, 0], ch: [-8, -20, 4], hd: [0, 64, 0], L: [134, 14, 0, 146], R: faceR, l: on(.14, .38, -20, 48), r: on(.17, -.08, 42, 20) }, 'out'], [3, {}]] },
  // the low kick: shin into the thigh
  mt_low: { keys: [[0, {}],
    [.34, { hip: [.05, -.09, .02], hr: [6, -26, 0], sp: [4, -6, 0], ch: [4, -8, 0], hd: [-8, 34, 0], L: { to: [-.10, .20, .62] }, R: { to: [-.05, .18, .56] }, l: on(.20, .36, 40, 10), r: on(.18, -.10, 30, 46) }, 'out'],
    [.68, { hip: [.10, -.08, .08], hr: [2, 16, -8], sp: [4, 4, 4], ch: [4, 6, 4], hd: [-8, -20, 0], fin: .10, L: faceL, R: [18, 26, 0, 60], l: on(.20, .36, 72, 24), r: [-2, 34, 0, 58] }, 'lin'],
    [1, { hip: [.12, -.10, .12], hr: [4, 62, -14], sp: [6, 8, 6], ch: [6, 6, 6], hd: [-8, -58, 4], fin: .16, L: faceL, R: [-38, 34, 0, 24], l: on(.20, .36, 100, 26), r: [22, 46, 0, 22] }, 'lin'],
    [1.9, { hip: [.12, -.10, .12], hr: [6, 88, -14], sp: [6, 10, 6], ch: [6, 6, 6], hd: [-8, -78, 4], L: faceL, R: [-44, 36, 0, 24], l: on(.20, .36, 108, 26), r: [30, 44, 0, 30] }, 'out'],
    [2.45, { hip: [.08, -.06, .06], hr: [4, 20, -6], L: faceL, R: faceR, l: on(.19, .36, 50, 18), r: [44, 16, 0, 92] }, 'io'], [3, {}]] },
  // the straight knee: both hands pull, the hips go forward under him
  mt_knee: { keys: [[0, {}],
    [.42, { hip: [.02, -.10, .02], hr: [12, -22, 0], sp: [6, -4, 0], ch: [6, -4, 0], hd: [-16, 24, 0], L: { to: [-.18, .12, .94], w: [-20, 0, 0] }, R: { to: [-.20, .12, .92], w: [-20, 0, 0] }, l: on(.12, .38, 20, 6), r: on(.17, -.14, 24, 60, .035) }, 'out'],
    [1, { hip: [.04, -.01, .30], hr: [-26, 24, 0], sp: [8, 2, 0], ch: [14, 2, 0], hd: [6, -24, 0], fin: .16, L: { to: [-.16, -.14, .58], w: [-30, 0, 0] }, R: { to: [-.18, -.12, .54], w: [-30, 0, 0] }, l: on(.12, .38, 34, 40), r: [92, 2, 0, 122] }, 'whip'],
    [1.8, { hip: [.04, 0, .31], hr: [-24, 28, 0], sp: [8, 2, 0], ch: [14, 2, 0], hd: [4, -28, 0], L: { to: [-.14, -.22, .50] }, R: { to: [-.16, -.20, .46] }, l: on(.12, .38, 36, 42), r: [96, 2, 0, 116] }, 'out'],
    [2.4, { hip: [.02, -.03, .10], hr: [-4, 6, 0], L: faceL, R: faceR, l: on(.12, .36, 20, 16), r: [58, 6, 0, 96] }, 'io'], [3, {}]] },
  // the push kick: knee first, then the sole, and he leans away behind it
  mt_teep: { keys: [[0, {}],
    [.45, { hip: [.05, -.05, .06], hr: [-4, 0, 0], sp: [4, 0, 0], ch: [6, 0, 0], hd: [-4, 0, 0], L: faceL, R: { to: [-.06, .10, .50] }, l: on(.10, .30, 20, 10), r: [106, 4, 0, 124] }, 'out'],
    [1, { hip: [.05, -.03, .26], hr: [-34, 14, 0], sp: [10, -4, 0], ch: [14, -4, 0], hd: [14, -8, 0], fin: .16, L: faceL, R: [-28, 24, 0, 40], l: on(.10, .30, 34, 34), r: [62, 5, 0, 6] }, 'whip'],
    [1.8, { hip: [.05, -.03, .28], hr: [-36, 16, 0], sp: [10, -4, 0], ch: [14, -4, 0], hd: [16, -10, 0], L: faceL, R: [-30, 24, 0, 40], l: on(.10, .30, 36, 36), r: [60, 0, 0, 3] }, 'out'],
    [2.4, { hip: [.03, -.04, .10], hr: [-8, 0, 0], L: faceL, R: faceR, l: on(.12, .32, 20, 14), r: [84, 4, 0, 108] }, 'io'], [3, {}]] },
  // the round kick to the ribs: heavy, the whole side comes round
  mt_round: { keys: [[0, {}],
    [.36, { hip: [.05, -.11, .02], hr: [8, -34, 0], sp: [4, -8, 0], ch: [4, -12, 0], hd: [-8, 46, 0], L: { to: [-.06, .20, .74] }, R: { to: [-.02, .20, .56] }, l: on(.22, .38, 48, 8), r: on(.18, -.12, 26, 50) }, 'out'],
    [.70, { hip: [.10, -.05, .10], hr: [-4, 14, -16], sp: [4, 4, 4], ch: [4, 4, 4], hd: [-4, -16, 4], fin: .16, L: faceL, R: [10, 34, 0, 50], l: on(.22, .38, 86, 32), r: [10, 46, 0, 82] }, 'lin'],
    [1, { hip: [.13, -.03, .16], hr: [-10, 72, -34], sp: [6, 8, 10], ch: [6, 6, 10], hd: [-2, -66, 10], fin: .30, L: faceL, R: [-52, 36, 0, 18], l: on(.22, .38, 118, 40), r: [18, 62, 0, 16] }, 'lin'],
    [1.9, { hip: [.13, -.04, .15], hr: [-8, 104, -30], sp: [6, 10, 8], ch: [6, 8, 8], hd: [-2, -92, 8], fin: .16, L: faceL, R: [-58, 38, 0, 18], l: on(.22, .38, 128, 38), r: [28, 56, 0, 26] }, 'out'],
    [2.45, { hip: [.08, -.04, .08], hr: [2, 34, -10], hd: [-6, -24, 0], L: faceL, R: faceR, l: on(.20, .38, 58, 20), r: [52, 24, 0, 100] }, 'io'], [3, {}]] },
  // the launcher: down on both legs, then the knee goes up under the chin and takes him off the ground
  mt_rise: { keys: [[0, {}],
    [.44, { hip: [0, -.30, .02], hr: [24, -14, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-30, 14, 0], fin: .03, L: { to: [-.16, .06, .90], w: [-20, 0, 0] }, R: { to: [-.18, .06, .88], w: [-20, 0, 0] }, l: on(.13, .36, 16, 14), r: on(.17, -.12, 24, 50) }, 'out'],
    [1, { hip: [.03, .08, .24], hr: [-22, 20, 0], sp: [4, 4, 0], ch: [8, 4, 0], hd: [2, -20, 0], fin: .55, L: { to: [-.10, -.30, .52] }, R: { to: [-.08, -.34, .44] }, l: [-10, 4, 0, 16], r: [124, 0, 0, 132] }, 'whip'],
    [1.9, { hip: [.03, .10, .24], hr: [-18, 26, 0], sp: [4, 4, 0], ch: [8, 4, 0], hd: [0, -24, 0], fin: .40, L: { to: [0, -.36, .46] }, R: { to: [.04, -.40, .38] }, l: [-6, 5, 0, 34], r: [112, 2, 0, 112] }, 'out'],
    [2.5, { hip: [.01, -.10, .06], hr: [8, 0, 0], L: faceL, R: faceR, l: on(.14, .32, 14, 18), r: on(.17, -.06, 30, 40) }, 'io'], [3, {}]] },
  // the round kick to the head: the same way as to the ribs, higher and further round
  mt_high: { keys: [[0, {}],
    [.34, { hip: [.06, -.13, .02], hr: [8, -38, 0], sp: [4, -8, 0], ch: [4, -14, 0], hd: [-8, 52, 0], L: { to: [-.04, .20, .78] }, R: { to: [-.02, .22, .56] }, l: on(.23, .38, 56, 6), r: on(.18, -.14, 26, 52) }, 'out'],
    [.68, { hip: [.13, -.02, .10], hr: [-10, 20, -26], sp: [4, 4, 4], ch: [4, 4, 4], hd: [0, -20, 8], fin: .24, L: faceL, R: [6, 36, 0, 46], l: on(.23, .38, 98, 38), r: [24, 58, 0, 104] }, 'lin'],
    [1, { hip: [.17, .01, .14], hr: [-14, 78, -56], sp: [4, 8, 12], ch: [4, 6, 12], hd: [4, -70, 20], fin: .45, L: faceL, R: [-56, 40, 0, 14], l: on(.23, .38, 132, 48), r: [22, 72, 0, 14] }, 'lin'],
    [1.9, { hip: [.16, -.01, .14], hr: [-10, 118, -46], sp: [6, 10, 10], ch: [6, 8, 10], hd: [2, -104, 16], fin: .24, L: faceL, R: [-60, 40, 0, 14], l: on(.23, .38, 144, 44), r: [32, 62, 0, 24] }, 'out'],
    [2.45, { hip: [.09, -.05, .08], hr: [2, 38, -12], hd: [-6, -28, 0], L: faceL, R: faceR, l: on(.21, .38, 62, 20), r: [54, 26, 0, 104] }, 'io'], [3, {}]] },
  // the answer to a parry: he steps across, once round, and the back of the elbow arrives with the whole turn
  mt_spin: { keys: [[0, {}],
    [.36, { hip: [-.02, -.13, .08], hr: [8, 0, 0], sp: [4, -8, 0], ch: [4, -8, 0], hd: [-6, -36, 0], spin: [0, -70, 0], L: { to: [-.16, .14, .46] }, R: { to: [-.20, .12, .42] }, l: on(.06, .30, -10, 20), r: on(.17, -.10, 10, 40) }, 'out'],
    [.70, { hip: [0, -.12, .12], hr: [6, 0, 0], sp: [2, -12, 0], ch: [2, -14, 0], hd: [-4, -56, 0], fin: .10, spin: [0, -196, 0], L: { to: [-.18, .12, .42] }, R: [66, 58, 0, 130], l: on(.15, .16, 0, 30), r: on(.16, -.12, 0, 26) }, 'lin'],
    [1, { hip: [0, -.10, .16], hr: [4, 0, 4], sp: [0, 2, 0], ch: [-2, 2, 2], hd: [-4, -62, 0], fin: .22, spin: [0, -278, 0], L: faceL, R: [70, 88, 0, 134], l: on(.17, .20, 10, 34), r: on(.18, -.10, 24, 12) }, 'lin'],
    [1.8, { hip: [0, -.10, .12], hr: [4, 0, 4], sp: [2, -8, 0], ch: [0, -12, 2], hd: [-4, 0, 0], fin: .12, spin: [0, -340, 0], L: faceL, R: [66, 80, 0, 128], l: on(.15, .28, 14, 20), r: on(.18, -.08, 30, 16) }, 'out'], [3, { spin: [0, -360, 0] }]] },
  // from far off: two steps, and the knee flies in ahead of him
  mt_fly: { keys: [[0, {}],
    [.40, { hip: [.02, -.22, .06], hr: [22, -12, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-26, 10, 0], fin: .12, L: { to: [-.12, .10, .80] }, R: { to: [-.12, .08, .72] }, l: on(.13, .36, 10, 30), r: on(.16, -.20, 14, 58) }, 'out'],
    [.70, { hip: [.02, .02, .10], hr: [4, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], hd: [-10, 0, 0], fin: .5, L: { to: [-.14, .10, .78] }, R: { to: [-.14, .08, .72] }, l: [-22, 4, 0, 26], r: [70, 2, 0, 118] }, 'lin'],
    [1, { hip: [.03, .06, .22], hr: [-20, 20, 0], sp: [8, 2, 0], ch: [12, 2, 0], hd: [2, -20, 0], fin: .4, L: { to: [-.12, -.14, .56] }, R: { to: [-.12, -.16, .50] }, l: [-28, 4, 0, 46], r: [102, 0, 0, 126] }, 'whip'],
    [2, { hip: [.02, 0, .16], hr: [-8, 20, 0], sp: [8, 2, 0], ch: [10, 2, 0], hd: [-4, -20, 0], fin: .2, L: { to: [-.10, -.06, .50] }, R: { to: [-.10, -.08, .44] }, l: [-10, 5, 0, 40], r: [76, 2, 0, 96] }, 'out'], [3, {}]] },
  // somebody behind him: half a turn on the front foot, and the elbow goes back level with his shoulder
  mt_back: { keys: [[0, {}],
    [.42, { hip: [0, -.12, .05], hr: [8, 14, 0], sp: [6, 10, 0], ch: [5, 10, 0], hd: [-6, -30, 0], L: faceL, R: [70, 20, 0, 134], l: on(.13, .32, 14, 6), r: on(.17, -.12, 20, 34) }, 'out'],
    [1, { hip: [-.02, -.12, -.16], hr: [-2, -46, 4], sp: [-2, -14, 3], ch: [-4, -18, 2], hd: [0, -56, 0], fin: .12, L: faceL, R: [14, 74, 0, 128], l: on(.13, .32, -14, 26), r: on(.18, -.34, 56, 4) }, 'whip'],
    [2, { hip: [-.02, -.12, -.18], hr: [-3, -54, 5], sp: [-3, -16, 3], ch: [-5, -20, 2], hd: [0, -60, 0], L: faceL, R: [4, 74, 0, 126], l: on(.13, .32, -18, 28), r: on(.18, -.34, 58, 4) }, 'out'], [3, {}]] },
  // the clinch. Contact is both hands behind the neck; while he holds: knee, foot back to the ground, the second knee with everything, and he turns them away
  mt_clinch: { keys: [[0, {}],
    [.45, { hip: [0, -.09, .02], hr: [8, -10, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-14, 10, 0], L: { to: [.10, .18, .66], w: [-10, 0, 0] }, R: { to: [.10, .18, .62], w: [-10, 0, 0] }, l: on(.14, .36, 14, 6), r: on(.17, -.14, 28, 34) }, 'out'],
    [1, { hip: [0, -.10, .10], hr: [12, -6, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-18, 6, 0], L: neck(.84), R: neck(.84), l: on(.14, .36, 14, 6), r: on(.17, -.16, 26, 48) }, 'whip'],
    [1.12, { hip: [0, -.12, .02], hr: [16, -14, 0], sp: [7, -2, 0], ch: [7, -2, 0], hd: [-22, 16, 0], L: neck(.74), R: neck(.74), l: on(.14, .36, 14, 6), r: on(.17, -.18, 24, 54) }, 'io'],
    [1.30, { hip: [.04, -.02, .22], hr: [-18, 18, 0], sp: [10, 0, 0], ch: [14, 0, 0], hd: [2, -18, 0], fin: .10, L: neck(.58), R: neck(.58), l: on(.12, .36, 30, 34), r: [92, 2, 0, 122] }, 'whip'],
    [1.45, { hip: [.01, -.08, .10], hr: [4, -4, 0], sp: [9, -1, 0], ch: [10, -1, 0], hd: [-12, 6, 0], L: neck(.70), R: neck(.70), l: on(.13, .36, 20, 16), r: on(.17, -.24, 24, 60, .08) }, 'io'],
    [1.54, { hip: [0, -.14, .03], hr: [16, -20, 0], sp: [8, -2, 0], ch: [8, -2, 0], hd: [-22, 22, 0], L: neck(.76), R: neck(.76), l: on(.13, .36, 14, 6), r: on(.17, -.24, 24, 54) }, 'io'],
    [1.62, { hip: [.01, -.12, .08], hr: [10, -10, 0], sp: [8, -1, 0], ch: [9, -1, 0], hd: [-18, 12, 0], L: neck(.70), R: neck(.70), l: on(.13, .36, 20, 14), r: on(.17, -.18, 22, 66, .06) }, 'in'],
    [1.76, { hip: [.05, .02, .30], hr: [-28, 26, 0], sp: [10, 2, 0], ch: [16, 2, 0], hd: [6, -26, 0], fin: .24, L: neck(.50), R: neck(.50), l: on(.12, .36, 36, 42), r: [100, 2, 0, 126] }, 'whip'],
    [2, { hip: [.02, -.08, .14], hr: [4, 34, 0], sp: [6, 12, 0], ch: [6, 14, 0], hd: [-10, -24, 0], fin: .14, L: { to: [.24, .02, .70], w: [-10, 0, 0] }, R: { to: [-.56, .02, .80], w: [-10, 0, 0] }, l: on(.14, .34, 40, 20), r: [52, 10, 0, 88] }, 'io'],
    [2.4, { hip: [.01, -.10, .06], hr: [6, 26, 0], hd: [-12, -20, 0], L: { to: [.20, -.10, .62] }, R: { to: [-.42, -.06, .68] }, l: on(.14, .34, 30, 12), r: on(.18, -.04, 26, 26) }, 'io'], [3, {}]] },
  // the one he holds by the neck, on the clock of the hold: 0 caught, .30 and .76 the knees
  mt_caught: { shake: .004, keys: [[0, { hip: [0, -.06, -.06], hr: [18, 0, 0], sp: [8, 0, 0], ch: [8, 0, 0], hd: [14, 0, 0], L: { to: [.06, .02, .66], w: [0, 0, 0] }, R: { to: [.06, .02, .66], w: [0, 0, 0] }, l: on(.16, .20, 10, 0), r: on(.18, -.20, 24, 20) }],
    [.16, { hip: [0, -.12, -.14], hr: [36, 0, 0], sp: [12, 0, 0], ch: [10, 0, 0], hd: [22, 0, 0], L: { to: [-.02, .10, .60] }, R: { to: [-.02, .10, .60] }, l: on(.17, .16, 12, 0), r: on(.19, -.30, 24, 30) }, 'io'],
    [.28, { hip: [0, -.12, -.12], hr: [36, 0, 0], sp: [12, 0, 0], ch: [10, 0, 0], hd: [20, 0, 0], L: { to: [-.02, .06, .60] }, R: { to: [-.02, .06, .60] }, l: on(.17, .16, 12, 0), r: on(.19, -.30, 24, 30) }, 'lin'],
    [.36, { hip: [0, .02, -.24], hr: [50, 0, 4], sp: [20, 0, 0], ch: [16, 0, 0], hd: [26, 0, 0], L: { to: [.02, -.16, .56] }, R: { to: [.02, -.16, .56] }, l: on(.17, .10, 12, 30), r: on(.19, -.24, 24, 40) }, 'out'],
    [.56, { hip: [0, -.14, -.14], hr: [40, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], hd: [20, 0, 0], L: { to: [0, 0, .58] }, R: { to: [0, 0, .58] }, l: on(.18, .12, 12, 10), r: on(.20, -.28, 24, 34) }, 'io'],
    [.74, { hip: [0, -.13, -.12], hr: [38, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], hd: [18, 0, 0], L: { to: [0, 0, .58] }, R: { to: [0, 0, .58] }, l: on(.18, .12, 12, 10), r: on(.20, -.28, 24, 34) }, 'lin'],
    [.83, { hip: [0, .08, -.30], hr: [56, 0, -5], sp: [24, 0, 0], ch: [18, 0, 0], hd: [24, 0, 0], L: { to: [.06, -.24, .54] }, R: { to: [.06, -.24, .54] }, l: on(.17, .04, 12, 56), r: on(.19, -.20, 24, 60) }, 'out'],
    [1, { hip: [0, -.04, -.20], hr: [30, 10, -8], sp: [12, 6, 0], ch: [8, 8, 0], hd: [8, 0, 0], L: { to: [.20, .10, .50] }, R: { to: [.24, .14, .46] }, l: on(.18, .10, 12, 30), r: on(.20, -.30, 24, 40) }, 'io']] },
  // guard: both forearms upright in front of his face, elbows in
  mt_guard: { keys: [[1, { hip: [0, -.09, -.05], hr: [8, -10, 0], sp: [8, 2, 0], ch: [8, 2, 0], hd: [0, 6, 0], L: { to: [-.20, .22, .36], w: [6, 0, 0] }, R: { to: [-.20, .22, .36], w: [6, 0, 0] } }], [2, { hip: [0, -.10, -.06], hr: [9, -10, 0], sp: [8, 2, 0], ch: [8, 2, 0], hd: [0, 6, 0], L: { to: [-.20, .22, .36], w: [6, 0, 0] }, R: { to: [-.20, .22, .36], w: [6, 0, 0] } }], [3, {}]] },
  // against a blow from the side: the shin comes up against it, elbow to knee, all of him behind it
  mt_check: { keys: [[1, { hip: [-.05, -.04, -.03], hr: [2, -14, -4], sp: [8, 4, 0], ch: [8, 4, 0], hd: [-6, 8, 2], L: { to: [.02, .12, .44] }, R: faceR, l: [84, 22, 0, 96], r: on(.12, -.10, 34, 12) }], [1.9, { hip: [-.06, -.05, -.05], hr: [0, -18, -6], sp: [8, 4, 0], ch: [8, 4, 0], hd: [-4, 12, 3], L: { to: [.06, .08, .46] }, R: faceR, l: [88, 28, 0, 92], r: on(.12, -.10, 36, 16) }, 'out'], [3, {}]] },
  // against a blow from above: he sways back out of it and stays on the back leg
  mt_sway: { keys: [[1, { hip: [.03, -.12, -.16], hr: [-14, -24, 0], sp: [-4, 2, 0], ch: [-4, 2, 0], hd: [6, 18, 0], L: { to: [-.02, .10, .74] }, R: faceR, l: on(.13, .34, 8, 0), r: on(.18, -.14, 40, 0) }], [1.7, { hip: [.05, -.16, -.24], hr: [-22, -28, 2], sp: [-6, 2, 0], ch: [-6, 2, 0], hd: [12, 22, 0], L: { to: [0, .08, .80] }, R: faceR, l: on(.13, .34, 6, -8), r: on(.18, -.14, 42, 0) }, 'out'], [3, {}]] },
};

// ---- the finishers are strung together from the blows above: the pose in which a leg or an arm is made ready, then its contact, then the next
const hitOf = n => clips[n].keys.find(k => k[0] === 1)[1];
const string = (list, len) => { const at = s => 1+s/len, first = list[0][1], keys = [[0, {}], [.5, clips[first].keys[1][1], 'out'], [1, hitOf(first), 'whip']]; for (const [t, n, ready, i] of list.slice(1)) keys.push([at(t-ready), clips[n].keys[i][1], 'io'], [at(t), hitOf(n), 'whip']); const last = list[list.length-1][1]; keys.push([2, clips[last].keys.find(k => k[0] > 1)[1], 'out'], [2.45, { L: faceL, R: faceR, l: on(.19, .36, 40, 16), r: [46, 18, 0, 92] }, 'io'], [3, {}]); return { keys }; };
// at 8, on one: elbow, elbow, knee, shin to the thigh, and the shin to the head. [seconds after the first, blow, how long before it he makes ready, its key]
const EIGHT = [[0, 'mt_elbow'], [.20, 'mt_elbow_up', .12, 1], [.46, 'mt_knee', .13, 1], [.80, 'mt_low', .13, 2], [1.22, 'mt_high', .15, 2]], EL = 1.36; clips.mt_eight = string(EIGHT, EL);
// at 16, through all of them
const ROUND = [[0, 'mt_teep'], [.38, 'mt_elbow', .13, 1], [.76, 'mt_round', .14, 2], [1.10, 'mt_elbow_up', .13, 1], [1.46, 'mt_knee', .14, 1], [1.86, 'mt_high', .15, 2]], RL = 2.02; clips.mt_through = string(ROUND, RL);

const wrap = a => a-Math.round(a/(Math.PI*2))*Math.PI*2, ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x), G = { yaw: 0, y: 0, d: 1, bend: 0 };
// both hands on the neck: they are drawn close, stay in front of him through both knees, and at the end he turns with them and lets go to that side. Only he can hold somebody, so one G is enough
function clinch(H, a, m, s) {
  const t = a.grip; if (s === 0) { G.yaw = H.yaw; G.y = t.p[1]; G.d = Math.min(1.1, Math.hypot(t.p[0]-H.p[0], t.p[2]-H.p[2])); G.bend = Math.max(-1.25, Math.min(1.25, wrap(Math.atan2(a.ux, a.uz)-G.yaw))); a.ux = Math.sin(G.yaw+G.bend); a.uz = Math.cos(G.yaw+G.bend); }
  const d = G.d+(.70-G.d)*ease(s/.14), y = H.yaw = G.yaw+G.bend*ease((s-.80)/.20); a.dx = Math.sin(y); a.dz = Math.cos(y); H.v[0] *= .8; H.v[2] *= .8; t.p[0] = H.p[0]+a.dx*d; t.p[1] = G.y; t.p[2] = H.p[2]+a.dz*d; t.yaw = wrap(y+Math.PI); t.act.clip = 'mt_caught'; t.act.phase = Math.min(.999, s);
}

const light = { kind: 'light', effect: 'stagger', active: .06, recover: .26, free: .055 };
const table = {
  // short and hard, and they stay stunned
  mt_elbow:    { ...light, limb: 'elbowR', place: 'high', windup: .10,  active: .05, recover: .24, reach: 1.00, damage: 9.5,  push: 1.8, stun: .62 },
  mt_elbow_up: { ...light, limb: 'elbowL', place: 'high', windup: .12,  reach: .90,  damage: 10,   push: 1.8, lift: .5, stun: .66 },
  mt_low:      { ...light, limb: 'footR',  place: 'low',  windup: .15,  recover: .30, reach: 1.15, damage: 11.5, push: 1.0, stun: .85 },
  mt_knee:     { ...light, limb: 'kneeR',  place: 'mid',  windup: .14,  recover: .28, reach: 1.00, damage: 12,   push: 2.4, stun: .80, mirror: true },
  mt_cut:      { ...light, clip: 'mt_low', limb: 'footR', place: 'low', effect: 'trip', windup: .16, active: .07, recover: .30, free: .07, reach: 1.15, damage: 12.5, push: 1.4, lift: 1.4, stun: 1.0, mirror: true },
  mt_teep:     { ...light, limb: 'footR',  place: 'mid',  windup: .17,  active: .07, recover: .30, free: .07, reach: 1.60, arc: 1.0, damage: 10, push: 5.0, stun: .60 },
  mt_fly:      { ...light, limb: 'kneeR',  place: 'high', windup: .21,  active: .08, recover: .28, free: .07, reach: 1.10, arc: 1.0, damage: 13, push: 5.2, lift: 1.0, stun: .82 },
  mt_back:     { ...light, limb: 'elbowR', place: 'high', windup: .115, reach: 1.10, damage: 10.5, push: 2.6, stun: .66, back: true },
  // heavy
  mt_round:    { kind: 'heavy', effect: 'down', limb: 'footR', place: 'mid', windup: .22, active: .08, recover: .36, free: .12, reach: 1.25, arc: 1.4, damage: 25, push: 7.5, lift: 2.8, stun: 1.4 },
  mt_clinch:   { kind: 'heavy', effect: 'fling', limb: 'hold', place: 'mid', windup: .17, active: .84, recover: .34, free: .90, reach: 1.00, arc: 1.4, damage: 15, push: 7.5, lift: 3.0, stun: 1.6, safe: true, big: 'mt_round', carry: clinch, jolts: [{ s: .30, damage: 6, place: 'mid' }, { s: .76, damage: 9, place: 'mid' }], fist: .2 },
  mt_rise:     { kind: 'heavy', effect: 'launch', limb: 'kneeR', place: 'high', windup: .19, active: .08, recover: .32, free: .09, reach: 1.00, damage: 14, push: .8, lift: 8.2, stun: 1.35, rise: 6.8 },
  mt_spin:     { kind: 'heavy', effect: 'down', limb: 'elbowR', place: 'high', windup: .23, active: .07, recover: .30, free: .10, reach: 1.05, arc: 1.6, damage: 28, push: 7.5, lift: 2.6, stun: 1.6, safe: true },
  // guard
  mt_guard: { kind: 'guard', windup: 0, active: .24, recover: .18, free: .24 }, mt_check: { kind: 'guard', windup: 0, active: .11, recover: .27, free: .05, safe: true }, mt_sway: { kind: 'guard', windup: 0, active: .12, recover: .27, free: .06, safe: true },
  // finishers
  mt_eight:    { say: 'Eight limbs', kind: 'heavy', effect: 'stagger', limb: 'elbowR', place: 'high', windup: .17, active: EL, recover: .38, free: 1.32, reach: 1.05, damage: 11, push: .5, stun: .9, safe: true, group: 1,
    steps: EIGHT.map(([t], i) => i < 4 ? { t, who: 'same', place: ['high', 'high', 'mid', 'low'][i], damage: [10, 11, 12, 12][i] } : { t, who: 'same', place: 'high', damage: 33, push: 12, lift: 3.4, stun: 1.8, kind: 'heavy', effect: 'fling' }) },
  mt_through:  { say: 'Through all of them', kind: 'heavy', effect: 'down', limb: 'footR', place: 'mid', windup: .22, active: RL, recover: .38, free: 1.98, reach: 1.60, damage: 34, push: 7, lift: 2.8, stun: 1.8, safe: true, group: 2,
    steps: ROUND.map(([t], i) => ({ t, who: i ? 'next' : 'same', kind: 'heavy', effect: 'down', place: ['mid', 'high', 'mid', 'high', 'mid', 'high'][i], reach: [1.60, 1.0, 1.25, .90, 1.0, 1.15][i], far: 8 })) },
};

export default {
  id: 'muaythai', name: 'Muay Thai', line: 'Elbows, knees and shins, from close up. Every one of them is felt.', good: 'The hardest light blows. Whoever is hit stays stunned.', bad: 'Short reach: he has to stand right in front of them.',
  moves: [['Elbow, elbow, shin, knee', 'on the beat the last one takes the legs away', ['mt_elbow', 'mt_elbow_up', 'mt_low', 'mt_knee']], ['Round kick', 'the end of a string, through the ribs', ['mt_round']], ['Clinch', 'on the beat: hands behind the neck, two knees, and turned away', ['mt_clinch']], ['Rising knee', 'wait a moment, then up into the air', ['mt_rise']], ['Spinning elbow', 'after a parry', ['mt_spin']], ['Eight limbs', 'finisher: five on one, the last to the head. At sixteen: through all of them', ['mt_eight']]],
  stance, fist: .8, rhythm: { soon: .085, keep: 1.0, stride: 15 }, swap: true,
  // the front foot is light: it comes off the ground a little, again and again
  idle: { loop: 1.24, keys: [[0, {}], [.22, { hip: [.012, -.050, -.045], l: on(.13, .34, 10, 20, .035) }, 'io'], [.42, { hip: [0, -.070, -.03], l: on(.13, .34, 10, 8) }, 'io'], [.72, { hip: [-.008, -.050, -.025] }, 'io'], [1, {}, 'io']] },
  chain: ['mt_elbow', 'mt_elbow_up', 'mt_low', ['mt_knee', 'mt_cut']],
  set: { elbow_back: 'mt_back', heel_back: 'mt_back', step_palm: 'mt_teep', leap_knee: 'mt_fly', both_palms: 'mt_round', over: 'mt_clinch', lift_palm: 'mt_rise', counter: 'mt_spin', guard: 'mt_guard', parry_side: 'mt_check', parry_over: 'mt_sway', carousel: 'mt_eight', undertow: 'mt_through' },
  table, clips,
};
