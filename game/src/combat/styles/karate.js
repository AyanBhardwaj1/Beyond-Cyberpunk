// Karate: a long low stance, the back leg nearly straight, one fist in front and one at the hip. Few blows, each one whole: the hip turns first, the other hand is pulled back as the fist goes out,
// everything stops hard at contact for a moment, and every kick is chambered, snapped out and taken back the same way before the foot comes down.
const BALL = .135, on = (x, z, yaw = 0, pitch = 0, y = 0) => ({ at: [x-BALL*Math.sin(yaw*Math.PI/180), z-BALL*Math.cos(yaw*Math.PI/180)], yaw, pitch, y });      // a foot by the place of its ball, so that it turns on the ball
const stance = {
  hip: [0, -.20, .03], hr: [2, -34, 0], sp: [2, 6, 0], ch: [2, 8, 0], hd: [-3, 22, 0], fin: .05,
  L: { to: [-.06, -.06, .82], w: [0, 0, 0] }, R: { to: [.10, -.52, .12], w: [0, 0, 0] }, l: on(.12, .58, 6, 0), r: on(.16, -.44, 42, 0),
};
const hipL = { to: [.12, -.52, .06], w: [0, 0, 0] }, coverL = { to: [-.10, -.14, .60] }, coverR = { to: [-.08, -.20, .52] };
const EDGE = [-10, -100, 0];      // the open hand, palm up, its edge in front
const clips = {
  // the straight fist from the hip: the hip arrives before the fist, the front hand is pulled home
  ka_straight: { keys: [[0, {}],
    [.34, { hip: [-.01, -.22, .00], hr: [2, -48, 0], sp: [2, -4, 0], ch: [2, -6, 0], hd: [-3, 56, 0], L: { to: [-.06, .02, .92] }, R: { to: [.16, -.50, -.04] }, l: on(.12, .54, 6, -6, .05), r: on(.16, -.40, 38, 12, .02) }, 'out'],
    [1, { hip: [.01, -.24, .16], hr: [5, 16, 0], sp: [3, 8, 0], ch: [2, 12, 0], hd: [-9, -34, 0], fin: .14, L: hipL, R: { to: [-.32, -.02, 1.05], w: [0, 0, 0] }, l: on(.12, .60, 4, 0), r: on(.16, -.44, 26, 26) }, 'whip'],
    [2, { hip: [.01, -.24, .17], hr: [5, 18, 0], sp: [3, 8, 0], ch: [2, 13, 0], hd: [-9, -36, 0], fin: .08, L: hipL, R: { to: [-.33, -.02, 1.05], w: [0, 0, 0] }, l: on(.12, .60, 4, 0), r: on(.16, -.44, 26, 26) }, 'out'], [2.3, { hip: [.01, -.23, .14], hr: [4, 8, 0], hd: [-8, -22, 0], L: hipL, R: { to: [-.28, -.04, .98], w: [0, 0, 0] }, l: on(.12, .60, 4, 0), r: on(.16, -.44, 28, 22) }, 'io'], [3, {}]] },
  // the lunge: a step forward with the same side's fist, the whole body arrives at once
  ka_lunge: { keys: [[0, {}],
    [.40, { hip: [.03, -.17, .16], hr: [6, -8, 0], sp: [3, 0, 0], ch: [2, 0, 0], hd: [-9, 8, 0], L: { to: [-.06, .00, .90] }, R: { to: [.14, -.50, .00] }, l: on(.11, .40, 10, 6), r: on(.10, .06, 10, 18, .05) }, 'out'],
    [.72, { hip: [.02, -.19, .30], hr: [6, -4, 0], sp: [3, 0, 0], ch: [2, 0, 0], hd: [-9, 4, 0], fin: .10, L: { to: [-.02, -.10, .70] }, R: { to: [.10, -.42, .22] }, l: on(.12, .22, 18, 22), r: on(.12, .60, 6, -8, .05) }, 'lin'],
    [1, { hip: [0, -.23, .42], hr: [6, 26, 0], sp: [3, 8, 0], ch: [2, 10, 0], hd: [-10, -40, 0], fin: .20, L: hipL, R: { to: [-.30, -.02, 1.05] }, l: on(.16, -.02, 34, 24), r: on(.12, .92, 4, 0) }, 'whip'],
    [2, { hip: [0, -.24, .43], hr: [6, 28, 0], sp: [3, 8, 0], ch: [2, 11, 0], hd: [-10, -42, 0], fin: .10, L: hipL, R: { to: [-.31, -.02, 1.05] }, l: on(.16, -.02, 34, 22), r: on(.12, .92, 4, 0) }, 'out'], [3, {}]] },
  // the front kick: knee up, ball of the foot out, back to the chamber, down
  ka_front: { keys: [[0, {}],
    [.48, { hip: [.05, -.13, .16], hr: [-2, 2, 0], sp: [4, 0, 0], ch: [4, 0, 0], hd: [-6, -2, 0], L: coverL, R: coverR, l: on(.11, .50, 18, 0), r: [100, 2, 0, 128] }, 'io'],
    [1, { hip: [.05, -.11, .26], hr: [-20, 12, 0], sp: [8, -4, 0], ch: [10, -4, 0], hd: [2, -6, 0], fin: .14, L: coverL, R: { to: [.10, -.34, .30] }, l: on(.11, .50, 26, 6), r: [76, 5, 0, 6] }, 'whip'],
    [1.3, { hip: [.05, -.11, .26], hr: [-20, 13, 0], sp: [8, -4, 0], ch: [10, -4, 0], hd: [2, -7, 0], fin: .10, L: coverL, R: { to: [.10, -.34, .30] }, l: on(.11, .50, 26, 6), r: [75, 5, 0, 5] }, 'out'],
    [2, { hip: [.05, -.12, .22], hr: [-12, 8, 0], sp: [6, -2, 0], ch: [6, -2, 0], hd: [0, -4, 0], L: coverL, R: coverR, l: on(.11, .50, 24, 4), r: [94, 2, 0, 122] }, 'io'],
    [2.5, { hip: [.03, -.16, .12], hr: [2, -10, 0], l: on(.12, .54, 14, 0), r: [40, 4, 0, 74] }, 'io'], [2.8, { r: on(.16, -.38, 42, 18, .06) }, 'io'], [3, {}]] },
  // the round kick: the knee comes up at the side and points at him first, then the shin whips round, and back again
  ka_round: { keys: [[0, {}],
    [.46, { hip: [.10, -.12, .12], hr: [-2, 26, -20], sp: [4, 4, 6], ch: [4, 4, 6], hd: [-2, -28, 6], fin: .10, L: coverL, R: coverR, l: on(.12, .50, 64, 14), r: [34, 66, 0, 132] }, 'io'],
    [1, { hip: [.15, -.06, .16], hr: [-8, 79, -46], sp: [6, 6, 14], ch: [4, 4, 14], hd: [2, -66, 14], fin: .30, L: coverL, R: { to: [.16, -.40, .16] }, l: on(.12, .50, 112, 22), r: [24, 74, 0, 8] }, 'whip'],
    [1.35, { hip: [.15, -.06, .16], hr: [-8, 82, -46], sp: [6, 6, 14], ch: [4, 4, 14], hd: [2, -69, 14], fin: .24, L: coverL, R: { to: [.18, -.42, .12] }, l: on(.12, .50, 114, 22), r: [22, 74, 0, 6] }, 'out'],
    [2, { hip: [.13, -.08, .15], hr: [-6, 68, -40], sp: [6, 6, 12], ch: [4, 4, 12], hd: [2, -62, 12], fin: .14, L: coverL, R: coverR, l: on(.12, .50, 104, 18), r: [36, 66, 0, 122] }, 'io'],
    [2.5, { hip: [.06, -.14, .10], hr: [0, 10, -8], hd: [-3, -8, 0], l: on(.12, .54, 40, 6), r: [46, 22, 0, 92] }, 'io'], [2.8, { r: on(.16, -.38, 42, 18, .06) }, 'io'], [3, {}]] },
  // the sweep: low, the sole takes the front foot away from under him
  ka_sweep: { keys: [[0, {}],
    [.40, { hip: [.05, -.24, .06], hr: [10, -40, 0], sp: [4, -6, 0], ch: [4, -6, 0], hd: [-10, 46, 0], L: { to: [-.16, .02, .82] }, R: { to: [-.10, .00, .74] }, l: on(.13, .48, 30, 0), r: on(.26, -.42, 30, 40, .03) }, 'out'],
    [1, { hip: [.10, -.27, .06], hr: [-4, 40, -14], sp: [4, 10, 4], ch: [4, 8, 4], hd: [-4, -48, 6], fin: .16, L: { to: [.30, -.20, .50] }, R: { to: [.30, -.30, .10] }, l: on(.13, .48, 74, 10), r: { at: [.02, 1.02], y: .06, pitch: -10, yaw: -50 } }, 'whip'],
    [1.8, { hip: [.10, -.26, .04], hr: [-2, 62, -14], sp: [4, 12, 4], ch: [4, 10, 4], hd: [-4, -70, 6], L: { to: [.34, -.26, .40] }, R: { to: [.34, -.34, .04] }, l: on(.13, .48, 92, 10), r: { at: [-.44, .86], y: .10, pitch: -4, yaw: -70 } }, 'out'],
    [2.4, { hip: [.05, -.20, .06], hr: [2, 0, 0], hd: [-4, 0, 0], l: on(.12, .54, 36, 4), r: { at: [.10, .10], y: .10, pitch: 20, yaw: 10 } }, 'io'], [2.8, { r: on(.16, -.38, 42, 18, .06) }, 'io'], [3, {}]] },
  // the side kick, heavy: the knee is drawn to the chest, the hip turns over, and the edge of the foot goes out in one straight line from the standing heel
  ka_side: { keys: [[0, {}],
    [.30, { hip: [.06, -.15, .14], hr: [6, 10, -6], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-10, -8, 0], L: coverL, R: coverR, l: on(.12, .50, 50, 0), r: [84, 6, 0, 118] }, 'io'],
    [.62, { hip: [.12, -.12, .16], hr: [6, 66, -24], sp: [8, 6, 8], ch: [8, 4, 6], hd: [-4, -70, 10], fin: .08, L: coverL, R: { to: [-.12, -.10, .44] }, l: on(.12, .50, 118, 12), r: [82, 40, 0, 132] }, 'io'],
    [1, { hip: [.13, -.10, .30], hr: [-2, 86, -36], sp: [2, 2, 8], ch: [0, 0, 8], hd: [2, -84, 14], fin: .40, L: { to: [.10, -.16, .44] }, R: { to: [-.06, -.20, .42] }, l: on(.12, .50, 150, 8), r: [6, 62, 0, 6] }, 'whip'],
    [1.8, { hip: [.13, -.10, .31], hr: [-2, 88, -36], sp: [2, 2, 8], ch: [0, 0, 8], hd: [2, -86, 14], fin: .20, L: { to: [.08, -.18, .44] }, R: { to: [-.04, -.22, .42] }, l: on(.12, .50, 152, 8), r: [8, 62, 0, 4] }, 'out'],
    [2.35, { hip: [.09, -.13, .16], hr: [4, 50, -20], sp: [6, 4, 6], ch: [6, 2, 6], hd: [-4, -48, 8], L: coverL, R: coverR, l: on(.12, .52, 90, 6), r: [82, 30, 0, 122] }, 'io'], [2.8, { r: on(.16, -.38, 42, 18, .06) }, 'io'], [3, {}]] },
  // the launcher: the front kick straight up under the chin
  ka_up: { keys: [[0, {}],
    [.46, { hip: [.05, -.20, .12], hr: [8, -6, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-16, 6, 0], fin: .04, L: coverL, R: coverR, l: on(.11, .48, 18, 0), r: [86, 2, 0, 130] }, 'io'],
    [1, { hip: [.06, -.02, .16], hr: [-34, 16, 0], sp: [4, -4, 0], ch: [6, -4, 0], hd: [16, -8, 0], fin: .60, L: { to: [.06, -.24, .50] }, R: { to: [.24, -.44, .10] }, l: on(.11, .48, 32, 26), r: [98, 5, 0, 10] }, 'whip'],
    [1.6, { hip: [.06, -.01, .14], hr: [-34, 18, 0], sp: [4, -4, 0], ch: [6, -4, 0], hd: [16, -10, 0], fin: .50, L: { to: [.08, -.26, .48] }, R: { to: [.26, -.44, .08] }, l: on(.11, .48, 36, 36), r: [124, 2, 0, 14] }, 'out'],
    [2.4, { hip: [.04, -.14, .12], hr: [-6, 0, 0], hd: [-2, 0, 0], L: coverL, R: coverR, l: on(.12, .52, 18, 6), r: [80, 6, 0, 112] }, 'io'], [2.8, { r: on(.16, -.38, 42, 18, .06) }, 'io'], [3, {}]] },
  // the one blow: everything stands still, then the hip, then the fist, and it stays there
  ka_one: { keys: [[0, {}],
    [.28, { hip: [-.02, -.28, -.08], hr: [0, -56, 0], sp: [2, -8, 0], ch: [2, -10, 0], hd: [-3, 70, 0], fin: .02, L: { to: [-.08, -.02, .92] }, R: { to: [.20, -.46, -.14] }, l: on(.12, .56, 4, 0), r: on(.17, -.46, 46, 0) }, 'out'],
    [.72, { hip: [-.02, -.30, -.10], hr: [0, -60, 0], sp: [2, -8, 0], ch: [2, -11, 0], hd: [-3, 74, 0], fin: .02, L: { to: [-.08, -.02, .94] }, R: { to: [.21, -.45, -.17] }, l: on(.12, .56, 4, 0), r: on(.17, -.46, 46, 0) }, 'lin'],
    [1, { hip: [-.02, -.29, .30], hr: [9, 26, 0], sp: [4, 10, 0], ch: [3, 14, 0], hd: [-14, -46, 0], fin: .70, L: hipL, R: { to: [-.27, -.02, 1.07] }, l: on(.12, .76, 4, 0), r: on(.17, -.46, 22, 34) }, 'whip'],
    [2, { hip: [-.02, -.29, .31], hr: [9, 28, 0], sp: [4, 10, 0], ch: [3, 14, 0], hd: [-14, -48, 0], fin: .30, L: hipL, R: { to: [-.27, -.02, 1.07] }, l: on(.12, .76, 4, 0), r: on(.17, -.46, 22, 34) }, 'lin'], [2.45, { hip: [.02, -.27, .26], hr: [7, 18, 0], hd: [-11, -30, 0], L: hipL, R: { to: [-.28, -.06, .92] }, l: on(.12, .74, 4, 0), r: on(.17, -.46, 26, 26) }, 'io'], [3, {}]] },
  // the heel from above: the straight leg goes up, over, and is pulled down with the hips
  ka_axe: { keys: [[0, {}],
    [.34, { hip: [.05, -.16, .10], hr: [4, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], hd: [-8, 0, 0], L: coverL, R: coverR, l: on(.11, .48, 24, 6), r: [70, 10, 0, 70] }, 'io'],
    [.70, { hip: [.07, .02, .12], hr: [-26, 14, 0], sp: [4, -4, 0], ch: [8, -4, 0], hd: [12, -8, 0], fin: .50, L: { to: [.14, -.10, .46] }, R: { to: [.30, -.30, .10] }, l: on(.11, .48, 40, 46), r: [140, 8, 0, 6] }, 'out'],
    [1, { hip: [.06, -.05, .24], hr: [-12, 16, 0], sp: [8, -4, 0], ch: [8, -4, 0], hd: [0, -8, 0], fin: .36, L: { to: [.10, -.24, .50] }, R: { to: [.26, -.44, .06] }, l: on(.11, .48, 34, 26), r: [106, 6, 0, 8] }, 'in'],
    [1.4, { hip: [.05, -.14, .30], hr: [12, 14, 0], sp: [10, -2, 0], ch: [8, -2, 0], hd: [-16, -8, 0], fin: .20, L: { to: [.08, -.28, .54] }, R: { to: [.22, -.50, .04] }, l: on(.11, .48, 30, 14), r: [62, 6, 0, 8] }, 'lin'],
    [2, { hip: [.03, -.22, .30], hr: [14, 10, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-18, -8, 0], L: { to: [.04, -.24, .60] }, R: { to: [.18, -.50, .06] }, l: on(.12, .48, 26, 20), r: on(.13, .86, 6, 0) }, 'out'], [3, {}]] },
  // the answer to a parry: the front arm turns the blow aside and stays there, and the fist comes over it, close
  ka_answer: { keys: [[0, { L: { to: [-.18, .14, .62] } }],
    [.40, { hip: [-.03, -.24, .00], hr: [2, -52, 0], sp: [2, -8, 0], ch: [2, -8, 0], hd: [-3, 64, 0], L: { to: [.22, .16, .62] }, R: { to: [.18, -.48, -.10] }, r: on(.16, -.40, 42, 4) }, 'out'],
    [1, { hip: [-.02, -.25, .24], hr: [6, 24, 0], sp: [4, 10, 0], ch: [3, 14, 0], hd: [-10, -46, 0], fin: .24, L: { to: [.26, .16, .54] }, R: { to: [-.32, .10, 1.05] }, l: on(.12, .72, 4, 0), r: on(.16, -.40, 24, 30) }, 'whip'],
    [2, { hip: [-.02, -.25, .25], hr: [6, 26, 0], sp: [4, 10, 0], ch: [3, 14, 0], hd: [-10, -48, 0], fin: .12, L: { to: [.24, .06, .50] }, R: { to: [-.32, .10, 1.05] }, l: on(.12, .72, 4, 0), r: on(.16, -.40, 24, 30) }, 'out'], [2.35, { hip: [.02, -.24, .20], hr: [5, 18, 0], hd: [-9, -34, 0], L: { to: [.10, .02, .60] }, R: { to: [-.28, .06, .96] }, l: on(.12, .70, 4, 0), r: on(.16, -.40, 26, 26) }, 'io'], [3, {}]] },
  // the front fist: the hip slides in sideways behind it
  ka_jab: { keys: [[0, {}],
    [.40, { hip: [0, -.22, .02], hr: [2, -28, 0], sp: [2, 4, 0], ch: [2, 6, 0], hd: [-3, 18, 0], L: { to: [.06, -.20, .44], w: [0, 0, 0] }, l: on(.12, .56, 6, -6, .04) }, 'out'],
    [1, { hip: [-.02, -.23, .20], hr: [5, -56, 0], sp: [3, -6, 0], ch: [2, -11, 0], hd: [-9, 71, 0], fin: .10, L: { to: [.02, .02, 1.04], w: [0, 0, 0] }, R: { to: [.16, -.52, .02] }, l: on(.12, .72, 4, 0), r: on(.16, -.40, 50, 14) }, 'whip'],
    [2, { hip: [-.02, -.23, .21], hr: [5, -58, 0], sp: [3, -6, 0], ch: [2, -12, 0], hd: [-9, 74, 0], fin: .06, L: { to: [.03, .02, 1.04], w: [0, 0, 0] }, R: { to: [.16, -.52, .02] }, l: on(.12, .72, 4, 0), r: on(.16, -.40, 50, 14) }, 'out'], [3, {}]] },
  // the edge of the hand: from beside the ear round to the neck, the palm turns up as it lands
  ka_chop: { keys: [[0, {}],
    [.44, { hip: [-.01, -.20, .00], hr: [2, -46, 0], sp: [2, -6, 0], ch: [2, -10, 0], hd: [-3, 60, 0], L: { to: [-.10, .02, .92] }, R: { to: [.24, .34, .14], w: [0, -40, 0] }, l: on(.12, .56, 6, -6, .05), r: on(.16, -.42, 42, 8) }, 'out'],
    [.78, { hip: [.01, -.23, .12], hr: [4, 2, 0], sp: [3, 2, 0], ch: [2, 2, 0], hd: [-8, -6, 0], fin: .08, L: { to: [-.04, -.20, .56] }, R: { to: [.34, .26, .74], w: [0, -20, 0] }, l: on(.12, .62, 4, 0), r: on(.16, -.42, 30, 22) }, 'lin'],
    [1, { hip: [.02, -.24, .16], hr: [5, 22, 0], sp: [3, 8, 0], ch: [2, 14, 0], hd: [-9, -42, 0], fin: .14, L: hipL, R: { to: [-.26, .12, 1.0], w: EDGE }, l: on(.12, .62, 4, 0), r: on(.16, -.42, 24, 28) }, 'whip'],
    [2, { hip: [.02, -.24, .17], hr: [5, 25, 0], sp: [3, 8, 0], ch: [2, 16, 0], hd: [-9, -47, 0], fin: .08, L: hipL, R: { to: [-.32, .11, 1.0], w: EDGE }, l: on(.12, .62, 4, 0), r: on(.16, -.42, 24, 28) }, 'out'], [3, {}]] },
  // from far: he jumps, the front leg is pulled up under him, and the other one goes out sideways like a bolt
  ka_fly: { keys: [[0, {}],
    [.26, { hip: [0, -.30, .06], hr: [16, -18, 0], sp: [6, 0, 0], ch: [4, 0, 0], hd: [-22, 14, 0], L: { to: [.10, -.44, .50] }, R: { to: [.12, -.50, .20] }, l: on(.12, .34, 10, 12), r: on(.16, -.30, 30, 40) }, 'out'],
    [.62, { hip: [.08, .00, .06], hr: [8, 52, -16], sp: [8, 6, 6], ch: [8, 4, 4], hd: [-8, -58, 8], fin: .40, L: coverL, R: { to: [-.12, -.08, .44] }, l: [44, 12, 0, 96], r: [84, 34, 0, 132] }, 'io'],
    [1, { hip: [.10, .04, .24], hr: [-2, 87, -34], sp: [2, 2, 8], ch: [0, 0, 8], hd: [2, -84, 14], fin: .60, L: { to: [.10, -.12, .44] }, R: { to: [-.04, -.20, .42] }, l: [66, 34, 0, 126], r: [6, 62, 0, 6] }, 'whip'],
    [1.7, { hip: [.10, .02, .24], hr: [-2, 86, -32], sp: [2, 2, 8], ch: [0, 0, 8], hd: [2, -82, 14], fin: .36, L: { to: [.10, -.16, .44] }, R: { to: [-.04, -.22, .42] }, l: [60, 32, 0, 116], r: [8, 60, 0, 10] }, 'out'],
    [2.25, { hip: [.06, -.20, .10], hr: [6, 30, -8], sp: [4, 0, 2], ch: [4, 0, 2], hd: [-8, -28, 4], fin: .10, L: coverL, R: coverR, l: on(.14, .16, 40, 10), r: on(.16, .34, 10, 6, .05) }, 'io'], [3, {}]] },
  // behind him: he looks over the shoulder, and the heel goes straight back from the knee
  ka_heel: { keys: [[0, {}],
    [.42, { hip: [.05, -.13, .14], hr: [18, -10, 0], sp: [8, -4, 0], ch: [6, -8, 0], hd: [-18, -34, 0], L: coverL, R: coverR, l: on(.08, .36, 14, 4), r: [68, 4, 0, 120] }, 'out'],
    [1, { hip: [.06, -.11, .22], hr: [58, -12, -4], sp: [2, -8, 0], ch: [-6, -12, 0], hd: [-16, -56, 0], fin: .24, L: { to: [-.10, -.40, .60] }, R: { to: [.10, -.36, .20] }, l: on(.08, .36, 24, 10), r: [-34, 4, 0, 6] }, 'whip'],
    [1.5, { hip: [.06, -.11, .22], hr: [58, -14, -4], sp: [2, -8, 0], ch: [-6, -12, 0], hd: [-16, -56, 0], fin: .16, L: { to: [-.10, -.40, .60] }, R: { to: [.12, -.38, .18] }, l: on(.08, .36, 24, 10), r: [-33, 4, 0, 7] }, 'out'],
    [2.3, { hip: [.04, -.14, .12], hr: [16, -20, 0], sp: [6, 0, 0], ch: [4, 0, 0], hd: [-16, 4, 0], L: coverL, R: coverR, l: on(.10, .44, 12, 6), r: [30, 6, 0, 96] }, 'io'], [2.8, { r: on(.16, -.38, 42, 18, .06) }, 'io'], [3, {}]] },
  // close behind him: the fist that goes home to the hip drives the elbow back
  ka_elbow: { keys: [[0, {}],
    [.42, { hip: [0, -.18, .10], hr: [3, 2, 0], sp: [2, 2, 0], ch: [2, 4, 0], hd: [-6, -30, 0], L: coverL, R: { to: [-.26, .02, .92], w: [0, 0, 0] }, l: on(.12, .56, 6, 0), r: on(.15, -.36, 34, 10, .02) }, 'out'],
    [1, { hip: [0, -.24, -.16], hr: [-4, -26, 0], sp: [-2, -10, 0], ch: [-2, -14, 0], hd: [2, -26, 0], fin: .12, L: { to: [-.10, -.02, .88] }, R: { fk: [-66, 8, 0, 98], w: [0, 0, 0] }, l: on(.12, .50, 6, -4), r: on(.17, -.56, 50, 0) }, 'whip'],
    [2, { hip: [0, -.24, -.18], hr: [-5, -30, 0], sp: [-2, -11, 0], ch: [-2, -16, 0], hd: [2, -24, 0], L: { to: [-.10, -.02, .88] }, R: { fk: [-70, 9, 0, 94], w: [0, 0, 0] }, l: on(.12, .50, 6, -4), r: on(.17, -.56, 50, 0) }, 'out'], [3, {}]] },
  // guard: one forearm across, the other under it, and he sits into the stance
  ka_guard: { keys: [[1, { hip: [0, -.22, -.02], hr: [4, -30, 0], L: { to: [-.16, .16, .60] }, R: { to: [-.22, -.06, .46] } }], [2, { hip: [0, -.23, -.03], hr: [5, -30, 0], L: { to: [-.16, .16, .59] }, R: { to: [-.22, -.06, .45] } }], [3, {}]] },
  // the front forearm turns a blow aside with the hip, the fist waits
  ka_block: { keys: [[1, { hip: [0, -.21, -.02], hr: [3, -36, 0], hd: [-3, 24, 0], L: { to: [-.10, .16, .58], w: [0, 0, 0] }, R: { to: [.12, -.52, .06] } }], [1.7, { hip: [-.01, -.23, -.04], hr: [3, -50, 0], sp: [2, 2, 0], ch: [2, 0, 0], hd: [-3, 48, 0], L: { to: [.18, .14, .58], w: [0, 60, 0] }, R: { to: [.16, -.50, -.04] } }, 'out'], [2.2, { hip: [-.01, -.23, -.04], hr: [3, -50, 0], sp: [2, 2, 0], ch: [2, 0, 0], hd: [-3, 48, 0], L: { to: [.18, .14, .58], w: [0, 60, 0] }, R: { to: [.16, -.50, -.04] } }, 'io'], [3, {}]] },
  // from above: the forearm is driven up over the brow
  ka_roof: { keys: [[1, { hip: [0, -.26, .00], hr: [2, -32, 0], hd: [2, 20, 0], L: { fk: [84, 34, -48, 76], w: [0, 0, 0] }, R: { to: [.12, -.52, .04] } }], [1.7, { hip: [0, -.24, .03], hr: [0, -40, 0], hd: [2, 30, 0], L: { fk: [108, 34, -48, 72], w: [0, 0, 0] }, R: { to: [.14, -.52, .00] } }, 'out'], [2.2, { hip: [0, -.24, .03], hr: [0, -40, 0], hd: [2, 30, 0], L: { fk: [108, 34, -48, 72], w: [0, 0, 0] }, R: { to: [.14, -.52, .00] } }, 'io'], [3, {}]] },
};

// ---- at 16, a form: five of them, one after another, each blow whole and held before the next. A kick goes back to its chamber before the next blow is made ready
const FORM = [[0, 'ka_front'], [.46, 'ka_straight'], [.90, 'ka_round'], [1.38, 'ka_chop'], [1.86, 'ka_side']], FL = 2.04, fa = s => 1+s/FL, keyAt = (n, p) => clips[n].keys.find(k => k[0] === p)[1], ready = { ka_front: 1, ka_straight: 1, ka_round: 1, ka_chop: 1, ka_side: 2 };
const form = [[0, {}], [.5, clips.ka_front.keys[1][1], 'out']]; FORM.forEach(([t, n], i) => { const kick = n !== 'ka_straight' && n !== 'ka_chop'; if (i) form.push([fa(t-.13), clips[n].keys[ready[n]][1], 'io']); form.push([fa(t), keyAt(n, 1), 'whip']); if (i < FORM.length-1) { form.push([fa(t+(kick ? .07 : .16)), keyAt(n, kick ? 1.3+(n === 'ka_round' ? .05 : 0) : 2), 'out']); if (kick) form.push([fa(t+.18), keyAt(n, 2), 'io']); } });
form.push([2, keyAt('ka_side', 1.8), 'out'], [2.4, clips.ka_side.keys[5][1], 'io'], [3, {}]); clips.ka_form = { keys: form };

const push = [0, 0, 0], light = { kind: 'light', effect: 'stagger', active: .07, recover: .25, free: .06 };
const table = {
  ka_straight: { ...light, limb: 'handR', place: 'high', windup: .12, reach: 1.38, damage: 10, push: 3.0, stun: .60 }, ka_jab: { ...light, limb: 'handL', place: 'high', windup: .10, active: .06, recover: .22, reach: 1.48, damage: 8, push: 2.4, stun: .50 },
  ka_chop: { ...light, limb: 'handR', place: 'high', windup: .14, reach: 1.40, damage: 10.5, push: 2.4, stun: .70, fistR: -1 }, ka_front: { ...light, limb: 'footR', place: 'mid', windup: .16, recover: .28, free: .07, reach: 1.64, damage: 10, push: 3.8, stun: .65 },
  ka_round: { ...light, limb: 'footR', place: 'high', windup: .18, recover: .30, free: .07, reach: 1.34, arc: 1.4, damage: 12, push: 3.2, lift: .8, stun: .75, dust: .2 }, ka_sweep: { ...light, effect: 'trip', limb: 'footR', place: 'low', low: true, windup: .16, recover: .30, free: .07, reach: 1.35, arc: 1.3, damage: 8.5, push: 1.2, lift: 1.6, stun: 1.0, dust: .35 },
  ka_lunge: { ...light, limb: 'handR', place: 'mid', windup: .18, recover: .28, free: .07, reach: 1.74, damage: 13, push: 3.8, stun: .60 }, ka_fly: { ...light, limb: 'footR', place: 'mid', windup: .24, active: .09, recover: .30, free: .09, reach: 1.70, damage: 15, push: 6.5, lift: 1.2, stun: .85, leap: 1 },
  ka_heel: { ...light, limb: 'footR', place: 'mid', windup: .15, recover: .28, free: .07, reach: 1.08, damage: 12.5, push: 5, stun: .70, back: true }, ka_elbow: { ...light, limb: 'elbowR', place: 'mid', windup: .11, active: .06, recover: .24, reach: 1.0, damage: 11, push: 2.6, stun: .65, back: true },
  ka_side: { kind: 'heavy', effect: 'down', limb: 'footR', place: 'mid', windup: .26, active: .10, recover: .36, free: .12, reach: 1.78, damage: 23, push: 11, lift: 2.6, stun: 1.35, dust: .25 },
  ka_axe: { kind: 'heavy', effect: 'down', limb: 'footR', place: 'high', windup: .27, active: .12, recover: .34, free: .13, reach: 1.50, damage: 25, push: 1.5, stun: 1.7, over: true, dust: .4 },
  ka_up: { kind: 'heavy', effect: 'launch', limb: 'footR', place: 'high', windup: .20, active: .08, recover: .32, free: .09, reach: 1.30, arc: 1.1, damage: 15, push: .8, lift: 8.2, stun: 1.3, rise: 6.8 },
  ka_answer: { kind: 'heavy', effect: 'down', limb: 'handR', place: 'high', windup: .15, active: .09, recover: .30, free: .10, reach: 1.50, arc: 1.4, damage: 22, push: 8.5, lift: 2.2, stun: 1.6, safe: true },
  ka_guard: { kind: 'guard', windup: 0, active: .24, recover: .18, free: .24 }, ka_block: { kind: 'guard', windup: 0, active: .12, recover: .26, free: .05, safe: true }, ka_roof: { kind: 'guard', windup: 0, active: .12, recover: .26, free: .055, safe: true },
  ka_one: { say: 'One blow', kind: 'heavy', effect: 'fling', limb: 'handR', place: 'mid', windup: .52, active: .46, recover: .36, free: .44, reach: 1.62, damage: 51, push: 17, lift: 3.2, stun: 2, safe: true, group: 1, at(H, a) { push[0] = a.dx; push[2] = a.dz; H.shake?.(.5, push); }, steps: [{ t: 0, who: 'same', kind: 'heavy', effect: 'fling', place: 'mid' }] },
  ka_form: { say: 'The form', kind: 'heavy', effect: 'down', limb: 'footR', place: 'mid', windup: .22, active: FL, recover: .36, free: FL-.02, reach: 1.64, damage: 28, push: 8, lift: 2.4, stun: 1.8, safe: true, group: 2, fistR: 1,
    steps: FORM.map(([t], i) => ({ t, who: i ? 'next' : 'same', kind: 'heavy', effect: i === 4 ? 'fling' : 'down', place: ['mid', 'high', 'high', 'high', 'mid'][i], reach: [1.64, 1.38, 1.34, 1.40, 1.78][i], damage: i === 4 ? 36 : 28, push: i === 4 ? 13 : 8, far: 8 })) },
};

export default {
  id: 'karate', name: 'Karate', line: 'Few blows, and every one of them is whole: hip first, then the fist, and then he stands still.', good: 'Long reach and hard single blows. One of them can end it.', bad: 'Slower than the others: whoever misses stands there.',
  moves: [['Fist, kick, edge, round kick', 'on the beat the last one sweeps the leg away', ['ka_straight', 'ka_front', 'ka_chop', 'ka_round', 'ka_sweep']], ['Side kick', 'the end of a string: the edge of the foot, in one line from the heel he stands on', ['ka_side']], ['Heel from above', 'on the beat: over the guard and down', ['ka_axe']], ['Rising kick', 'wait a moment: under the chin', ['ka_up']],
    ['Turned aside', 'after a parry: the front arm stays on theirs, the fist goes over it', ['ka_block', 'ka_answer']], ['One blow', 'finisher: he stands quite still, and then there is only one', ['ka_one']], ['The form', 'finisher: five blows for five of them', ['ka_form']]],
  stance, bob: [.008, 1.5], fist: 1, rhythm: { soon: .10, keep: 1.1, stride: 15 },
  chain: ['ka_straight', 'ka_front', 'ka_chop', ['ka_round', 'ka_sweep']], chain2: ['ka_jab', 'ka_straight', 'ka_front', ['ka_round', 'ka_sweep']],
  set: { elbow_back: 'ka_elbow', heel_back: 'ka_heel', step_palm: 'ka_lunge', leap_knee: 'ka_fly', both_palms: 'ka_side', over: 'ka_axe', lift_palm: 'ka_up', counter: 'ka_answer', guard: 'ka_guard', parry_side: 'ka_block', parry_over: 'ka_roof', carousel: 'ka_one', undertow: 'ka_form' },
  table, clips,
};
