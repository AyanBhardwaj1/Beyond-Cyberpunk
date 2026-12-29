// Wrestling: low, wide, hands open in front. He does not trade blows, he gets hold of somebody, and then they go where he wants.
// Two short ones to get inside, and then the holds: into the legs, round the waist, over the hip, over his head.
// While he has somebody in his hands he can be hit, and that is the price of it. Only the two finishers and the answer to a parry are safe.
//
// A hold is written once, with both of them in it (`hold` below): how he stands, how they hang in his arms, and where their hips are, all on the same clock.
//   [s, ease, his pose, [x, y, z, yaw, low], their pose]     s 0..1 from the moment he has them to the moment he lets go. x to his left, y the height of their hips, z in front of him, yaw how they are turned (180 looks at him),
//                                                              low how much lower than standing their own pose holds the hips: 0 upright, -.24 in flight, -.74 on the ground. Then nothing jumps when the next clip takes over
// His hands are laid on them afterwards by numbers (GRIP, worked out from the two bodies). Nothing is made while playing.
import { clamp, wrap } from '../../engine/math.js';
const F = [0, 0, 0], D = Math.PI/180, TAU = Math.PI*2;
const footL = { at: [.20, .24], yaw: 12 }, footR = { at: [.23, -.22], pitch: 22, yaw: 28 };
const stance = { hip: [0, -.25, -.02], hr: [26, -14, 0], sp: [10, 4, 0], ch: [6, 4, 0], hd: [-34, 6, 0], fin: .03, L: { to: [-.02, -.26, .64], w: [-30, 0, 0] }, R: { to: [.02, -.34, .54], w: [-30, 0, 0] }, l: footL, r: footR };
const closeL = { to: [-.10, -.22, .42], w: F }, closeR = { to: [-.10, -.26, .40], w: F }, wideL = { to: [.42, -.24, .62], w: F }, wideR = { to: [.42, -.24, .62], w: F };

const clips = {
  // ---- getting inside
  // the lead hand goes behind their neck and snaps it down: they come to him, not away
  wr_collar: { keys: [[0, {}], [.45, { hip: [.02, -.24, .00], hr: [22, -24, 0], ch: [6, 0, 0], hd: [-28, 20, 0], L: { to: [.10, .16, .62] }, R: closeR }, 'out'],
    [1, { hip: [-.01, -.20, .13], hr: [16, -30, 0], sp: [6, -6, 0], ch: [4, -10, 0], hd: [-18, 40, 0], L: { to: [-.26, .16, .86], w: [40, 0, 0] }, R: closeR, l: { at: [.18, .38], yaw: 8 }, r: { at: [.20, -.24], pitch: 40, yaw: 22 } }, 'whip'],
    [2, { hip: [.02, -.34, .02], hr: [34, -6, 0], sp: [12, 6, 0], ch: [8, 6, 0], hd: [-40, 0, 0], L: { to: [-.16, -.46, .52], w: [50, 0, 0] }, R: closeR, l: { at: [.18, .36], yaw: 8 }, r: { at: [.22, -.26], pitch: 34, yaw: 26 } }, 'out'], [3, {}]] },
  // the rear forearm across the collarbone, the whole back behind it
  wr_club: { keys: [[0, {}], [.45, { hip: [.05, -.28, -.04], hr: [20, -40, 6], sp: [8, -8, 2], ch: [4, -10, 0], hd: [-24, 54, 0], L: { to: [-.10, -.04, .66] }, R: [62, 70, 0, 100] }, 'out'],
    [1, { hip: [-.03, -.21, .14], hr: [16, 22, -3], sp: [6, 14, 0], ch: [4, 18, 0], hd: [-18, -46, 0], fin: .10, L: closeL, R: [104, 40, 0, 104], l: { at: [.18, .38], yaw: 10 }, r: { at: [.17, -.28], pitch: 54, yaw: 0 } }, 'whip'],
    [2, { hip: [-.05, -.25, .15], hr: [24, 36, -4], sp: [8, 18, 0], ch: [6, 22, 0], hd: [-26, -62, 0], L: closeL, R: [92, 8, 0, 98], l: { at: [.18, .38], yaw: 10 }, r: { at: [.17, -.28], pitch: 56, yaw: -4 } }, 'out'], [3, {}]] },
  // the shoulder into the ribs
  wr_ram: { keys: [[0, {}], [.45, { hip: [.03, -.36, -.03], hr: [34, -26, 4], sp: [10, -4, 0], ch: [6, -6, 0], hd: [-40, 30, 0], L: closeL, R: [54, 24, 0, 124], l: { at: [.18, .34], y: .05, yaw: 8 }, r: { at: [.22, -.34], pitch: 46, yaw: 22 } }, 'out'],
    [1, { hip: [-.02, -.25, .20], hr: [30, 30, -4], sp: [8, 14, 0], ch: [4, 18, 0], hd: [-32, -46, 0], fin: .12, L: { to: [.16, -.40, .40], w: F }, R: [88, 8, 0, 132], l: { at: [.18, .46], yaw: 8 }, r: { at: [.19, -.38], pitch: 58, yaw: 6 } }, 'whip'],
    [2, { hip: [-.02, -.24, .24], hr: [28, 38, -4], sp: [6, 16, 0], ch: [2, 20, 0], hd: [-30, -54, 0], L: { to: [.22, -.40, .30], w: F }, R: [90, 14, 0, 128], l: { at: [.18, .46], yaw: 8 }, r: { at: [.19, -.34], pitch: 58, yaw: 4 } }, 'out'], [3, {}]] },
  // both hands on them, one leg behind theirs, and it comes away
  wr_hook: { keys: [[0, {}], [.45, { hip: [.08, -.20, .06], hr: [16, -16, 6], sp: [8, 0, 0], hd: [-22, 12, 0], L: { to: [.06, .02, .72] }, R: { to: [.06, .00, .68] }, l: { at: [.17, .24], yaw: 16 }, r: { at: [.16, .12], y: .16, pitch: 10, yaw: 4 } }, 'out'],
    [1, { hip: [.09, -.24, .20], hr: [18, 0, 8], sp: [8, 2, 0], ch: [6, 4, 0], hd: [-26, -4, 0], L: { to: [-.08, .02, .74] }, R: { to: [-.12, -.02, .74] }, l: { at: [.16, .24], yaw: 18 }, r: { at: [-.02, .78], y: .10, pitch: -10, yaw: -24 } }, 'whip'],
    [2, { hip: [.10, -.27, .16], hr: [32, 12, 8], sp: [12, 8, 0], ch: [8, 8, 0], hd: [-38, -18, 0], L: { to: [-.06, -.14, .80] }, R: { to: [-.12, -.18, .80] }, l: { at: [.16, .24], yaw: 20 }, r: { at: [.10, .22], y: .22, pitch: 40, yaw: -10 } }, 'out'], [3, {}]] },
  // somebody behind him: the elbow goes back low, under their guard, and he sinks onto it
  wr_back: { keys: [[0, {}], [.4, { hip: [0, -.26, .02], hr: [24, 14, 0], sp: [8, 10, 0], ch: [6, 10, 0], hd: [-20, 50, 0], L: { to: [-.20, -.10, .62] }, R: closeR }, 'out'],
    [1, { hip: [.08, -.28, -.28], hr: [-4, 34, 6], sp: [-2, 18, 2], ch: [-4, 22, 0], hd: [2, 50, 0], fin: .06, L: [-58, 8, 0, 104], R: closeR, l: { at: [.22, .04], pitch: 26, yaw: 34 }, r: { at: [.22, -.46], pitch: 6, yaw: 44 } }, 'whip'],
    [2, { hip: [.02, -.32, -.30], hr: [-6, 42, 7], sp: [-4, 20, 2], ch: [-6, 24, 0], hd: [2, 52, 0], L: [-62, 14, 0, 96], R: closeR, l: { at: [.22, .04], pitch: 28, yaw: 40 }, r: { at: [.22, -.46], pitch: 4, yaw: 48 } }, 'out'], [3, {}]] },
  // held back: both hands under the ribs, out of the legs, and up they go
  wr_hoist: { keys: [[0, {}], [.55, { hip: [0, -.52, .02], hr: [44, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-46, 0, 0], L: { to: [-.02, -.52, .56], w: [-40, 0, 0] }, R: { to: [-.02, -.52, .56], w: [-40, 0, 0] }, l: { at: [.25, .22], yaw: 18 }, r: { at: [.25, -.10], pitch: 24, yaw: 24 } }, 'out'],
    [1, { hip: [0, -.22, .14], hr: [16, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], hd: [-10, 0, 0], fin: .16, L: { to: [-.08, -.16, .72], w: [-60, 0, 0] }, R: { to: [-.08, -.16, .72], w: [-60, 0, 0] }, l: { at: [.23, .26], yaw: 14 }, r: { at: [.23, -.08], pitch: 26, yaw: 18 } }, 'whip'],
    [2, { hip: [0, .02, .10], hr: [-12, 0, 0], sp: [-8, 0, 0], ch: [-12, 0, 0], hd: [-8, 0, 0], fin: .2, L: { to: [.02, .80, .40], w: [-50, 0, 0] }, R: { to: [.02, .80, .40], w: [-50, 0, 0] }, l: { at: [.20, .24], pitch: 16, yaw: 12 }, r: { at: [.20, -.06], pitch: 34, yaw: 14 } }, 'out'], [3, {}]] },
  // somebody on the ground: he goes down on them with a knee beside them and the forearm across
  wr_press: { keys: [[0, {}], [.5, { hip: [0, -.10, .04], hr: [16, -20, 0], sp: [4, -6, 0], ch: [0, -8, 0], hd: [-30, 22, 0], L: { to: [.20, -.20, .56] }, R: [70, 60, 0, 104], l: { at: [.18, .30], y: .10, yaw: 8 }, r: { at: [.20, -.20], pitch: 50, yaw: 16 } }, 'out'],
    [1, { hip: [0, -.50, .28], hr: [64, 12, 0], sp: [14, 8, 0], ch: [8, 10, 0], hd: [-60, -14, 0], fin: .14, L: { to: [.20, -.66, .40], w: [40, 0, 0] }, R: [84, 4, 0, 96], l: { at: [.24, .46], yaw: 14 }, r: { at: [.20, -.18], pitch: 76, yaw: 10 } }, 'in'],
    [2, { hip: [0, -.51, .28], hr: [67, 14, 0], sp: [15, 8, 0], ch: [8, 10, 0], hd: [-62, -16, 0], L: { to: [.20, -.66, .38], w: [40, 0, 0] }, R: [82, 4, 0, 94], l: { at: [.24, .46], yaw: 14 }, r: { at: [.20, -.18], pitch: 78, yaw: 10 } }, 'out'], [3, {}]] },
  // the big ones are not lifted: he goes for the knee with the shoulder, and the tree falls
  wr_chop: { keys: [[0, {}], [.45, { hip: [.04, -.44, -.02], hr: [44, -24, 4], sp: [12, -4, 0], ch: [6, -6, 0], hd: [-50, 26, 0], L: { to: [.20, -.40, .54] }, R: [50, 24, 0, 116], l: { at: [.20, .36], y: .04, yaw: 8 }, r: { at: [.24, -.40], pitch: 56, yaw: 20 } }, 'out'],
    [1, { hip: [-.02, -.46, .30], hr: [56, 26, -4], sp: [12, 10, 0], ch: [6, 12, 0], hd: [-54, -36, 0], fin: .14, L: { to: [.02, -.50, .66], w: F }, R: [78, 14, 0, 116], l: { at: [.22, .54], yaw: 8 }, r: { at: [.20, -.40], pitch: 70, yaw: 6 } }, 'whip'],
    [2, { hip: [-.02, -.42, .34], hr: [50, 32, -4], sp: [10, 12, 0], ch: [4, 14, 0], hd: [-48, -42, 0], L: { to: [-.06, -.40, .62], w: F }, R: [84, 16, 0, 104], l: { at: [.22, .54], yaw: 8 }, r: { at: [.20, -.36], pitch: 66, yaw: 4 } }, 'out'], [3, {}]] },
  // ---- the hands of somebody who waits for his moment
  wr_guard: { keys: [[1, { hip: [0, -.30, -.06], hr: [26, -10, 0], sp: [12, 2, 0], ch: [10, 2, 0], hd: [-12, 6, 0], L: { to: [-.18, .06, .36], w: F }, R: { to: [-.18, .02, .36], w: F } }], [2, { hip: [0, -.32, -.08], hr: [28, -10, 0], sp: [12, 2, 0], ch: [10, 2, 0], hd: [-12, 6, 0], L: { to: [-.18, .06, .34] }, R: { to: [-.18, .02, .34] } }], [3, {}]] },
  // he takes the arm that comes and leads it past him
  wr_drag: { keys: [[1, { hip: [.08, -.28, .02], hr: [22, -22, 8], sp: [8, -4, 4], ch: [4, -6, 2], hd: [-26, 28, -6], L: { to: [-.10, .10, .66], w: F }, R: { to: [-.34, .04, .66], w: F } }], [1.9, { hip: [.16, -.36, .02], hr: [24, 16, 14], sp: [10, 14, 6], ch: [6, 18, 2], hd: [-28, -30, -10], L: { to: [.40, -.26, .40], w: F }, R: { to: [.02, -.36, .56], w: F }, l: { at: [.24, .20], yaw: 24 }, r: { at: [.22, -.26], pitch: 30, yaw: 20 } }, 'out'], [3, {}]] },
  // under it, and he is already where he wants to be
  wr_duck: { keys: [[1, { hip: [.10, -.42, .04], hr: [40, -16, 8], sp: [12, 0, 4], ch: [6, 0, 0], hd: [-42, 14, -6], L: { to: [.06, -.20, .56] }, R: { to: [.06, -.24, .52] }, l: { at: [.24, .26], yaw: 16 }, r: { at: [.24, -.28], pitch: 40, yaw: 24 } }], [1.6, { hip: [-.04, -.54, .10], hr: [50, -6, -4], sp: [12, 2, 0], ch: [6, 2, 0], hd: [-50, 6, 2], L: { to: [.06, -.24, .56] }, R: { to: [.06, -.28, .52] }, l: { at: [.25, .28], yaw: 18 }, r: { at: [.25, -.28], pitch: 48, yaw: 22 } }, 'io'],
    [2, { hip: [-.12, -.34, .08], hr: [30, 0, -10], sp: [8, 4, -4], ch: [6, 4, 0], hd: [-34, -4, 6], L: { to: [.02, -.18, .58] }, R: { to: [.02, -.24, .54] }, l: { at: [.22, .28], yaw: 14 }, r: { at: [.22, -.26], pitch: 36, yaw: 24 } }, 'io'], [3, {}]] },
  // ---- them, when he has let go: flat in the air head first, and flat on the ground
  wr_flung: { keys: [[0, { hip: [0, -.24, 0], hr: [86, 0, 0], sp: [-6, 0, 0], ch: [-10, 0, 0], hd: [-26, 0, 0], L: [120, 40, 0, 40], R: [112, 44, 0, 40], l: [-14, 12, 0, 30], r: [2, 10, 0, 50] }], [1, { hip: [0, -.24, 0], hr: [80, 0, 10], sp: [-6, 0, 0], ch: [-10, 0, 0], hd: [-30, 0, 0], L: [126, 44, 0, 34], R: [118, 40, 0, 46], l: [-6, 12, 0, 40], r: [-8, 10, 0, 34] }]] },
  wr_laid: { keys: [[0, { hip: [0, -.76, 0], hr: [-86, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], hd: [14, 6, 0], fin: .02, L: [20, 70, 40, 30], R: [14, 62, 40, 36], l: [30, 10, 6, 34], r: [36, 12, 6, 56] }], [1, { hip: [0, -.78, 0], hr: [-88, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], hd: [8, 10, 0], fin: .02, L: [-4, 66, 60, 28], R: [0, 48, 50, 36], l: [10, 10, 12, 12], r: [26, 12, 12, 48] }]] },
};

// ---- the holds
const EASE = { lin: 0, in: 1, out: 2, io: 3 }, HOLD = {}, GRIP = {};
/*GRIP*/
Object.assign(GRIP, {
  wr_shoot: [[[-0.014, 0.035, 0.537], [-0.159, 0.016, 0.492]], [[0.28, -0.091, 0.778], [-0.452, -0.157, 0.728]], [[0.16, 0.116, -0.044], [-0.302, 0.181, -0.054]], [[0.086, -0.207, -0.05], [-0.1, -0.222, -0.109]]],
  wr_lock: [[[-0.049, 0.188, 0.545], [-0.049, 0.188, 0.545]], [[-0.248, 0.154, 0.506], [-0.248, 0.057, 0.527]], [[-0.262, 0.145, 1.05], [-0.26, 0.044, 1.05]], [[-0.248, -0.353, 0.737], [-0.248, -0.414, 0.659]], [[-0.049, -0.603, 0.648], [-0.049, -0.603, 0.648]]],
  wr_cradle: [[[-0.049, 0.424, 0.476], [-0.102, -0.406, 0.635]], [[-0.195, 0.796, 0.246], [-0.027, -0.376, 0.199]], [[0.249, -0.233, 0.85], [0.3, -0.097, 0.97]], [[0.256, -0.199, 0.935], [0.287, 0.056, 1.05]], [[0.245, -1.05, 0.58], [0.528, -1.05, 0.927]]],
  wr_suplex: [[[-0.049, 0.188, 0.545], [-0.049, 0.188, 0.545]], [[-0.248, 0.419, 0.342], [-0.248, 0.326, 0.376]], [[-0.215, 0.617, 0.643], [-0.281, 0.551, 0.716]], [[-0.185, 1.05, 0.036], [-0.334, 1.05, 0.141]], [[0.1, 0.92, -0.3], [0.1, 0.92, -0.3]]],
  wr_hip: [[[-0.06, 0.451, 0.025], [-0.6, 0.459, 0.311]], [[-0.563, 0.45, -0.439], [-0.516, 0.45, -0.398]], [[-0.417, 0.707, 0.24], [-0.147, 0.754, -0.195]], [[-0.472, 0.072, 0.514], [-0.126, 0.416, 0.223]], [[0.1, -0.3, 0.8], [0.1, -0.3, 0.8]]],
  wr_wheel: [[[-0.049, 0.618, 0.425], [-0.102, -0.212, 0.584]], [[0.419, 0.174, -0.427], [-0.363, 0.213, 0.725]], [[-0.42, -0.491, 0.176], [0.483, 0.106, -0.034]], [[-0.42, -0.455, 0.176], [0.473, 0.137, -0.007]], [[-0.42, -0.491, 0.176], [0.453, 0.082, 0.019]], [[-0.42, -0.455, 0.176], [0.431, 0.1, 0.044]], [[-0.42, -0.491, 0.176], [0.407, 0.049, 0.069]], [[-0.42, -0.455, 0.176], [0.382, 0.073, 0.093]], [[-0.25, 0.492, 0.353], [0.241, 0.55, -0.288]], [[0.1, 0.3, 0.9], [0.1, 0.26, 0.9]]],
  wr_quake: [[[-0.049, 0.424, 0.542], [-0.102, -0.406, 0.701]], [[-0.163, 0.768, 0.504], [-0.035, -0.379, 0.315]], [[0.248, -0.067, 0.788], [0.318, 0.163, 0.907]], [[0.101, 0.761, 0.211], [-0.04, 0.812, 0.277]], [[0.118, 0.849, -0.231], [-0.04, 0.882, -0.164]], [[0.064, 0.814, 0.243], [-0.032, 0.918, 0.31]], [[0.216, 0.299, 0.226], [-0.081, 0.212, 0.293]], [[0.31, -1.05, 1.016], [-0.137, -1.05, 1.05]]],
});
/*END*/
/*BIG*/
Object.assign(GRIP, {
  wr_topple: [[[0.203, 0.29, 0.817], [-0.138, 0.086, 0.515]], [[0.02, -0.1, 0.62], [0.2, -0.2, 0.4]], [[0.06, -0.02, 0.6], [0.06, -0.16, 0.56]], [[0.1, 0.02, 0.56], [0.1, -0.34, 0.64]], [[0.017, -0.02, 0.172], [0.017, -0.083, 0.154]], [[-0.171, -0.181, 0.893], [0.179, -0.199, 0.302]], [[-0.152, -0.432, 0.768], [-0.144, -0.409, 0.055]], [[0.172, -0.346, 0.515], [-0.297, -0.37, 0.35]]],
});
/*BIGEND*/
const hold = (name, before, keys, after, o) => {
  const g = GRIP[name], n = keys.length, row = new Float64Array(n*7), foe = 'wr_foe_'+name.slice(3), mine = [], theirs = [];
  keys.forEach(([s, e, his, at, pose], i) => { row.set([s, EASE[e], at[0], at[1]-1-at[4], at[2], at[3]*D, 0], i*7); const k = g?.[i]; mine.push([1+s, k ? { ...his, L: { to: k[0], w: his.L?.w ?? F }, R: { to: k[1], w: his.R?.w ?? F } } : his, i ? e : 'whip']); theirs.push([s, { fin: .02, ...pose, hip: [0, at[4], 0] }, e]); });
  clips[name] = { keys: [...before, ...mine, ...(after ?? [[3, {}]])] }; clips[foe] = { keys: theirs }; HOLD[name] = { row, n, foe, turn: 0, from: .04, to: .5, spins: 0, plant: false, high: 0, jump: 1, round: false, drive: 0, ...o };
};
const reachIn = [[0, {}], [.5, { hip: [0, -.36, -.02], hr: [32, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-38, 0, 0], L: wideL, R: wideR }, 'out']], up = [180, 0];
const around = { hip: [0, -.34, .14], hr: [30, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-22, 34, 0], L: { to: [.10, -.22, .74], w: F }, R: { to: [.10, -.26, .74], w: F }, l: { at: [.22, .34], yaw: 12 }, r: { at: [.23, -.20], pitch: 30, yaw: 20 } };
const stiff = { hr: [6, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], hd: [-8, 0, 0], L: [40, 46, 0, 40], R: [36, 50, 0, 40], l: [12, 8, 0, 14], r: [-6, 8, 0, 20] };

// into the legs from far off: under their hands, the shoulder in the belly, up, and he runs on until they lie on their back
hold('wr_shoot', [[0, {}], [.45, { hip: [0, -.50, 0], hr: [48, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-52, 0, 0], L: { to: [.16, -.36, .66], w: F }, R: { to: [.16, -.36, .66], w: F }, l: [66, 8, 0, 92], r: [-6, 8, 0, 40] }, 'out']], [
  [0, 'lin', { hip: [-.04, -.54, .20], hr: [54, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-52, -10, 0], L: { to: [.10, -.30, .66], w: F }, R: { to: [.10, -.30, .66], w: F }, l: { at: [.20, .44], yaw: 6 }, r: { at: [.20, -.40], pitch: 62, yaw: 10 } }, [.10, 1.0, .80, 180, 0], { ...stiff, hr: [20, 0, 0], L: [70, 24, 0, 30], R: [70, 24, 0, 30], l: [20, 10, 0, 14], r: [14, 10, 0, 18] }],
  [.34, 'out', { hip: [-.02, -.32, .16], hr: [38, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], hd: [-36, -14, 0], l: { at: [.19, .20], y: .02, yaw: 6 }, r: { at: [.20, .02], y: .06, pitch: 40, yaw: 10 } }, [.20, 1.16, .70, 180, -.04], { hr: [56, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], hd: [6, 0, 0], L: [74, 20, 0, 20], R: [74, 20, 0, 20], l: [28, 10, 0, 30], r: [18, 10, 0, 44] }],
  [.68, 'lin', { hip: [0, -.34, .20], hr: [46, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-46, -8, 0], l: { at: [.20, -.16], pitch: 40, yaw: 8 }, r: { at: [.20, .40], y: .03, yaw: 8 } }, [.14, 1.12, .90, 180, -.20], { hr: [-34, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], hd: [18, 0, 0], L: [78, 40, 0, 26], R: [70, 46, 0, 26], l: [72, 12, 0, 56], r: [64, 12, 0, 66] }],
  [1, 'in', { hip: [0, -.50, .26], hr: [70, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], hd: [-66, 0, 0], l: { at: [.24, .52], yaw: 14 }, r: { at: [.20, -.24], pitch: 78, yaw: 8 } }, [.06, .25, 1.12, 180, -.75], { hr: [-85, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], hd: [18, 0, 0], L: [30, 74, 20, 30], R: [24, 66, 20, 34], l: [46, 14, 0, 50], r: [50, 14, 0, 66] }],
], [[2.5, { hip: [0, -.46, .20], hr: [46, 0, 0], hd: [-46, 0, 0], l: { at: [.23, .42], yaw: 14 }, r: { at: [.21, -.24], pitch: 60, yaw: 12 } }, 'io'], [3, {}]], { plant: true, drive: 5.2 });

// both arms round the waist, off the ground, and down in front of him with his weight on top
hold('wr_lock', reachIn, [
  [0, 'lin', around, [0, 1.0, .80, ...up], stiff],
  [.24, 'out', { hip: [0, -.34, .08], hr: [18, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], hd: [-8, 38, 0], l: { at: [.23, .30], yaw: 14 }, r: { at: [.24, -.18], pitch: 26, yaw: 22 } }, [0, 1.0, .46, ...up], { hr: [8, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], hd: [-6, 30, 0], L: [54, 40, 0, 70], R: [50, 44, 0, 66], l: [8, 10, 0, 16], r: [4, 10, 0, 24] }],
  [.56, 'lin', { hip: [0, -.06, .12], hr: [-14, 0, 0], sp: [-8, 0, 0], ch: [-6, 0, 0], hd: [6, 36, 0], fin: .12, l: { at: [.22, .26], yaw: 14 }, r: { at: [.22, -.14], pitch: 24, yaw: 20 } }, [0, 1.36, .37, 180, 0], { hr: [-12, 0, 0], sp: [-4, 0, 0], ch: [-6, 0, 0], hd: [10, 20, 0], L: [64, 62, 0, 50], R: [58, 66, 0, 46], l: [34, 14, 0, 54], r: [22, 14, 0, 66] }],
  [.78, 'lin', { hip: [0, -.20, .14], hr: [24, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-20, 20, 0], l: { at: [.23, .34], yaw: 14 }, r: { at: [.22, -.20], pitch: 34, yaw: 18 } }, [0, 1.04, .62, 180, -.24], { hr: [-58, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [18, 0, 0], L: [80, 60, 0, 30], R: [72, 64, 0, 30], l: [66, 14, 0, 50], r: [56, 14, 0, 64] }],
  [1, 'in', { hip: [0, -.48, .20], hr: [64, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-58, 0, 0], l: { at: [.26, .38], yaw: 16 }, r: { at: [.20, -.28], pitch: 76, yaw: 10 } }, [0, .25, .92, 180, -.75], { hr: [-85, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], hd: [16, 0, 0], L: [40, 74, 20, 30], R: [34, 66, 20, 34], l: [52, 16, 0, 50], r: [56, 16, 0, 62] }],
], [[2.45, { hip: [0, -.50, .14], hr: [48, 0, 0], hd: [-48, 0, 0], l: { at: [.25, .36], yaw: 16 }, r: { at: [.21, -.26], pitch: 62, yaw: 14 } }, 'io'], [3, {}]], { plant: true });

// one arm under the back, one under the knees: he holds them across his chest for a moment, and then he goes down on both knees and lays them flat on the ground in front of him. The ground stops them, never his knee
hold('wr_cradle', reachIn, [
  [0, 'lin', { ...around, hip: [0, -.44, .14], hr: [36, 0, 0] }, [0, 1.0, .80, ...up], stiff],
  [.20, 'out', { hip: [0, -.46, .10], hr: [34, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-34, 0, 0], l: { at: [.24, .30], yaw: 16 }, r: { at: [.24, -.16], pitch: 26, yaw: 22 } }, [-.04, 1.0, .52, 196, 0], { hr: [2, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], hd: [-4, 0, 0], L: [40, 50, 0, 60], R: [40, 50, 0, 60], l: [24, 10, 0, 34], r: [10, 10, 0, 24] }],
  [.48, 'lin', { hip: [0, -.14, .06], hr: [-6, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], hd: [2, 0, 0], l: { at: [.23, .22], yaw: 16 }, r: { at: [.23, -.12], pitch: 14, yaw: 22 } }, [-.06, 1.16, .36, 270, -.20], { hr: [-76, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], hd: [10, 0, 0], L: [50, 40, 0, 50], R: [30, 60, 0, 40], l: [58, 6, 0, 66], r: [48, 6, 0, 72] }],
  [.68, 'out', { hip: [0, -.06, .04], hr: [-14, 0, 0], sp: [-6, 0, 0], ch: [-6, 0, 0], hd: [6, 0, 0], fin: .10, l: { at: [.23, .22], pitch: 10, yaw: 16 }, r: { at: [.23, -.12], pitch: 26, yaw: 22 } }, [-.06, 1.28, .30, 270, -.24], { hr: [-80, 0, 0], sp: [12, 0, 0], ch: [12, 0, 0], hd: [6, 0, 0], L: [60, 50, 0, 40], R: [30, 64, 0, 34], l: [60, 6, 0, 62], r: [50, 6, 0, 70] }],
  [1, 'in', { hip: [0, -.47, .06], hr: [56, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], hd: [-50, 0, 0], l: { at: [.19, -.40], pitch: 80, yaw: 8 }, r: { at: [.19, -.44], pitch: 80, yaw: 8 } }, [-.06, .17, .74, 270, -.74], { hr: [-88, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], hd: [10, 0, 0], L: [24, 70, 10, 20], R: [14, 70, 10, 24], l: [10, 10, 0, 16], r: [4, 12, 0, 14] }],
], [[2.45, { hip: [0, -.50, .02], hr: [40, 0, 0], hd: [-42, 0, 0], l: { at: [.21, .14], yaw: 14 }, r: { at: [.20, -.40], pitch: 74, yaw: 10 } }, 'io'], [3, {}]], { plant: true });

// on the beat: chest to chest, he arches back, and they leave over his head, flat, towards somebody
hold('wr_suplex', reachIn, [
  [0, 'lin', around, [0, 1.0, .80, ...up], stiff],
  [.26, 'out', { hip: [0, -.46, .10], hr: [22, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], hd: [-10, 40, 0], l: { at: [.24, .28], yaw: 16 }, r: { at: [.25, -.08], pitch: 24, yaw: 24 } }, [0, 1.0, .44, ...up], { hr: [14, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], hd: [-6, 30, 0], L: [54, 40, 0, 70], R: [50, 44, 0, 66], l: [8, 10, 0, 16], r: [4, 10, 0, 24] }],
  [.56, 'in', { hip: [0, -.10, .22], hr: [-22, 0, 0], sp: [-10, 0, 0], ch: [-8, 0, 0], hd: [-4, 34, 0], fin: .14, l: { at: [.22, .26], pitch: 14, yaw: 16 }, r: { at: [.22, .04], pitch: 34, yaw: 20 } }, [.02, 1.46, .34, 180, -.10], { hr: [40, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-10, 10, 0], L: [80, 40, 0, 50], R: [76, 44, 0, 46], l: [-4, 12, 0, 30], r: [6, 12, 0, 48] }],
  [.80, 'lin', { hip: [0, -.12, .34], hr: [-44, 0, 0], sp: [-16, 0, 0], ch: [-14, 0, 0], hd: [-14, 16, 0], fin: .2, l: { at: [.22, .30], pitch: 26, yaw: 16 }, r: { at: [.22, .14], pitch: 40, yaw: 18 } }, [.04, 1.72, .06, 180, -.20], { hr: [78, 0, 0], sp: [0, 0, 0], ch: [-4, 0, 0], hd: [-18, 0, 0], L: [100, 44, 0, 40], R: [96, 48, 0, 40], l: [-10, 12, 0, 30], r: [4, 12, 0, 50] }],
  [1, 'lin', { hip: [0, -.18, .40], hr: [-58, 0, 0], sp: [-20, 0, 0], ch: [-16, 0, 0], hd: [-22, 0, 0], fin: .2, L: { to: [.10, .92, -.30], w: F }, R: { to: [.10, .92, -.30], w: F }, l: { at: [.22, .32], pitch: 32, yaw: 16 }, r: { at: [.22, .18], pitch: 42, yaw: 18 } }, [.02, 1.78, -.50, 180, -.24], { hr: [96, 0, 0], sp: [-6, 0, 0], ch: [-10, 0, 0], hd: [-26, 0, 0], L: [118, 42, 0, 40], R: [110, 44, 0, 40], l: [-14, 12, 0, 30], r: [2, 10, 0, 50] }],
], [[2.35, { hip: [0, -.26, .22], hr: [-26, 0, 0], sp: [-8, 0, 0], ch: [-6, 0, 0], hd: [-14, 0, 0], L: { to: [.40, .50, .10], w: F }, R: { to: [.40, .50, .10], w: F }, l: { at: [.22, .30], pitch: 14, yaw: 16 }, r: { at: [.23, .02], pitch: 28, yaw: 22 } }, 'out'], [3, {}]], { turn: 180, from: .05, to: .55 });

// the hip throw: his back to them, their arm over his shoulder, he bends, and they go over
const under = [[0, {}], [.5, { hip: [0, -.30, 0], hr: [24, -20, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-28, 14, 0], L: { to: [-.04, .06, .70], w: F }, R: { to: [.20, -.10, .64], w: F } }, 'out']];
hold('wr_hip', under, [
  [0, 'lin', { hip: [0, -.30, .10], hr: [20, 6, 0], sp: [6, 4, 0], ch: [4, 6, 0], hd: [-24, -8, 0], L: { to: [-.10, .02, .78], w: F }, R: { to: [-.06, -.04, .78], w: F }, l: { at: [.20, .30], yaw: 14 }, r: { at: [.22, -.20], pitch: 30, yaw: 20 } }, [0, 1.0, .82, 180, 0], { ...stiff, R: [84, 6, 0, 14] }],
  [.20, 'lin', { hip: [0, -.38, .04], hr: [18, 0, 0], sp: [6, -6, 0], ch: [4, -8, 0], hd: [-16, 36, 0], l: { at: [.18, .20], pitch: 20, yaw: 0 }, r: { at: [.22, -.14], pitch: 34, yaw: 10 } }, [.50, 1.0, .10, 270, 0], { hr: [16, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], hd: [-10, 0, 0], L: [50, 40, 0, 40], R: [92, -6, 0, 10], l: [16, 8, 0, 14], r: [-10, 8, 0, 24] }],
  [.42, 'lin', { hip: [0, -.46, .06], hr: [32, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-30, 0, 0], l: { at: [.21, .20], yaw: 12 }, r: { at: [.21, .06], yaw: 12 } }, [.04, 1.04, -.24, 360, 0], { hr: [30, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-4, 0, 0], L: [60, 40, 0, 40], R: [112, -4, 0, 10], l: [-8, 8, 0, 14], r: [-16, 8, 0, 24] }],
  [.70, 'lin', { hip: [0, -.20, .00], hr: [58, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], hd: [-40, 0, 0], l: { at: [.21, .22], yaw: 12 }, r: { at: [.21, .06], yaw: 12 } }, [.04, 1.42, .02, 360, -.10], { hr: [82, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [0, 0, 0], L: [80, 50, 0, 40], R: [120, 0, 0, 10], l: [-20, 10, 0, 24], r: [-8, 10, 0, 44] }],
  [1, 'lin', { hip: [0, -.26, .04], hr: [72, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], hd: [-50, 0, 0], fin: .12, L: { to: [.10, -.30, .80], w: F }, R: { to: [.10, -.30, .80], w: F }, l: { at: [.21, .30], yaw: 12 }, r: { at: [.21, .00], pitch: 14, yaw: 12 } }, [.02, 1.22, .64, 360, -.24], { hr: [104, 0, 0], sp: [-2, 0, 0], ch: [-6, 0, 0], hd: [-16, 0, 0], L: [110, 44, 0, 40], R: [128, 20, 0, 20], l: [-16, 12, 0, 30], r: [2, 10, 0, 50] }],
], [[2.4, { hip: [0, -.32, .10], hr: [52, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-46, 0, 0], L: { to: [.10, -.52, .56], w: F }, R: { to: [.10, -.52, .56], w: F }, l: { at: [.21, .32], yaw: 12 }, r: { at: [.22, -.08], pitch: 24, yaw: 18 } }, 'out'], [3, {}]], { from: .02, to: .44, round: true });

// ---- the two finishers
// the first: across his shoulders, twice round so that their legs clear the ground about him, and off into whoever is left
const load = { hip: [0, -.14, .02], hr: [12, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], hd: [-2, 0, 0], fin: .16 }, sack = { hr: [90, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], hd: [10, 0, 0], L: [70, 24, 0, 24], R: [66, 20, 0, 20], l: [26, 8, 0, 16], r: [22, 8, 0, 26] }, steps = i => i%2 ? { l: { at: [.22, .16], y: .05, pitch: 14, yaw: 24 }, r: { at: [.22, -.04], yaw: 20 } } : { l: { at: [.22, .12], yaw: 24 }, r: { at: [.22, -.10], y: .05, pitch: 20, yaw: 20 } };
hold('wr_wheel', reachIn, [
  [0, 'lin', { ...around, hip: [0, -.50, .16], hr: [44, 0, 0] }, [0, 1.0, .80, ...up], stiff],
  [.12, 'out', { hip: [0, -.56, .14], hr: [44, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-36, 0, 0], l: { at: [.24, .36], yaw: 16 }, r: { at: [.24, -.14], pitch: 34, yaw: 20 } }, [-.02, 1.04, .56, 150, 0], { hr: [44, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [0, 0, 0], L: [70, 24, 0, 24], R: [66, 24, 0, 24], l: [10, 8, 0, 14], r: [2, 8, 0, 20] }],
  [.26, 'lin', { ...load, ...steps(0) }, [-.16, 1.56, -.02, 90, -.24], sack],
  ...[1, 2, 3, 4, 5].map(i => [.26+i*.11, 'lin', { ...load, hip: [0, -.14-(i%2)*.02, .02], ...steps(i) }, [-.16, 1.56, -.02, 90, -.24], { ...sack, l: [26+i*3, 8+i*3, 0, 14], r: [20+i*3, 8+i*3, 0, 20] }]),
  [.92, 'lin', { hip: [0, -.26, .04], hr: [16, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], hd: [-14, 0, 0], l: { at: [.22, .30], yaw: 14 }, r: { at: [.23, -.18], pitch: 26, yaw: 20 } }, [-.06, 1.66, .12, 40, -.24], { ...sack, hr: [92, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], hd: [-8, 0, 0] }],
  [1, 'lin', { hip: [0, -.18, .20], hr: [30, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-34, 0, 0], fin: .2, L: { to: [.10, .30, .90], w: F }, R: { to: [.10, .26, .90], w: F }, l: { at: [.21, .42], yaw: 12 }, r: { at: [.20, -.26], pitch: 50, yaw: 10 } }, [0, 1.54, .50, 0, -.24], { hr: [92, 0, 0], sp: [-4, 0, 0], ch: [-8, 0, 0], hd: [-24, 0, 0], L: [116, 42, 0, 40], R: [110, 44, 0, 40], l: [-10, 12, 0, 30], r: [2, 10, 0, 50] }],
], [[2.3, { hip: [0, -.30, .24], hr: [44, 0, 0], sp: [12, 0, 0], hd: [-46, 0, 0], L: { to: [.10, -.10, .92], w: F }, R: { to: [.10, -.14, .90], w: F }, l: { at: [.21, .44], yaw: 12 }, r: { at: [.20, -.30], pitch: 56, yaw: 10 } }, 'out'], [3, {}]], { from: .08, to: 1, spins: 2 });
// the second: over his head, up with them, and down. The ground does the rest
hold('wr_quake', reachIn, [
  [0, 'lin', { ...around, hip: [0, -.44, .14], hr: [36, 0, 0] }, [0, 1.0, .80, ...up], stiff],
  [.12, 'out', { hip: [0, -.46, .10], hr: [34, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-34, 0, 0], l: { at: [.24, .30], yaw: 16 }, r: { at: [.24, -.16], pitch: 26, yaw: 22 } }, [-.04, 1.0, .52, 200, 0], { hr: [-4, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], hd: [-4, 0, 0], L: [40, 50, 0, 60], R: [40, 50, 0, 60], l: [24, 10, 0, 34], r: [10, 10, 0, 24] }],
  [.26, 'lin', { hip: [0, -.14, .06], hr: [-4, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], hd: [2, 0, 0], l: { at: [.23, .22], yaw: 16 }, r: { at: [.23, -.12], pitch: 14, yaw: 22 } }, [-.06, 1.34, .34, 270, -.24], { hr: [-80, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [6, 0, 0], L: [50, 50, 0, 40], R: [30, 60, 0, 34], l: [50, 6, 0, 50], r: [40, 6, 0, 58] }],
  [.40, 'out', { hip: [0, -.06, .04], hr: [-4, 0, 0], sp: [-4, 0, 0], ch: [-6, 0, 0], hd: [-14, 0, 0], fin: .16, l: { at: [.23, .20], pitch: 8, yaw: 16 }, r: { at: [.23, -.10], pitch: 18, yaw: 22 } }, [-.10, 2.08, .10, 270, -.24], { hr: [-88, 0, 0], sp: [-4, 0, 0], ch: [-6, 0, 0], hd: [-12, 0, 0], L: [80, 70, 0, 20], R: [70, 74, 0, 20], l: [14, 10, 0, 24], r: [4, 10, 0, 34] }],
  [.50, 'io', { hip: [0, -.40, .06], hr: [16, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], hd: [-34, 0, 0], l: { at: [.25, .22], yaw: 18 }, r: { at: [.25, -.10], pitch: 24, yaw: 24 } }, [-.10, 1.74, .10, 270, -.24], { hr: [-88, 0, 0], sp: [-2, 0, 0], ch: [-4, 0, 0], hd: [-10, 0, 0], L: [80, 70, 0, 20], R: [70, 74, 0, 20], l: [18, 10, 0, 28], r: [8, 10, 0, 38] }],
  [.74, 'out', { hip: [0, -.04, .02], hr: [-8, 0, 0], sp: [-8, 0, 0], ch: [-10, 0, 0], hd: [-14, 0, 0], fin: .5, l: [34, 14, 0, 74], r: [-10, 12, 0, 66] }, [-.10, 2.14, .02, 270, -.24], { hr: [-90, 0, 0], sp: [-8, 0, 0], ch: [-8, 0, 0], hd: [-14, 0, 0], L: [70, 80, 0, 16], R: [60, 80, 0, 16], l: [2, 14, 0, 20], r: [-6, 14, 0, 30] }],
  [.90, 'lin', { hip: [0, -.10, .06], hr: [24, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-34, 0, 0], fin: .4, l: [40, 14, 0, 60], r: [4, 12, 0, 60] }, [-.08, 1.60, .52, 270, -.40], { hr: [-86, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [6, 0, 0], L: [84, 60, 0, 20], R: [80, 60, 0, 20], l: [50, 10, 0, 30], r: [42, 10, 0, 40] }],
  [1, 'lin', { hip: [0, -.48, -.10], hr: [66, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], hd: [-60, 0, 0], l: { at: [.38, .10], yaw: 34 }, r: { at: [.38, .02], yaw: 36 } }, [-.06, .17, .86, 270, -.74], { hr: [-88, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], hd: [10, 0, 0], L: [24, 74, 10, 20], R: [14, 74, 10, 24], l: [10, 12, 0, 16], r: [4, 12, 0, 14] }],
], [[2.5, { hip: [0, -.44, -.08], hr: [54, 0, 0], sp: [12, 0, 0], hd: [-52, 0, 0], L: { to: [.10, -.70, .44], w: F }, R: { to: [.10, -.70, .44], w: F }, l: { at: [.38, .10], yaw: 34 }, r: { at: [.38, .02], yaw: 36 } }, 'out'], [3, {}]], { plant: true, high: 2.1, jump: .46 });

// the same for somebody too big to lift, and nobody lifts them: low into the front knee, round behind them, the other knee, both arms round the body, and laid on the ground in one long movement. No lift, no fall from high up, and his knee is never under them
const kneel = { hr: [10, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [6, 0, 0], L: [30, 30, 0, 40], R: [26, 34, 0, 46], l: [84, 10, 0, 92], r: [4, 8, 0, 96] }, both = { hr: [6, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [10, 0, 0], L: [36, 34, 0, 60], R: [36, 34, 0, 60], l: [22, 12, 0, 112], r: [22, 12, 0, 112] };
hold('wr_topple', [[0, {}], [.5, { hip: [0, -.48, -.02], hr: [44, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-48, 0, 0], L: wideL, R: { to: [.30, -.30, .20], w: F }, l: { at: [.23, .30], yaw: 12 }, r: { at: [.22, -.34], pitch: 44, yaw: 14 } }, 'out']], [
  [0, 'lin', { hip: [0, -.54, .16], hr: [52, -14, 0], sp: [10, -6, 0], ch: [6, -6, 0], hd: [-50, 16, 0], L: { to: [.06, -.40, .66], w: F }, R: { to: [-.06, -.46, .70], w: F }, l: { at: [.22, .44], yaw: 8 }, r: { at: [.21, -.36], pitch: 60, yaw: 12 } }, [.08, 1.0, .86, 180, 0], { ...stiff, r: [-18, 8, 0, 34], hr: [16, 0, 0] }],
  [.14, 'out', { hip: [.02, -.46, .08], hr: [36, 10, 0], sp: [8, 4, 0], ch: [4, 4, 0], hd: [-34, -10, 0], L: { to: [.02, -.10, .62], w: F }, R: { to: [.20, -.20, .40], w: F }, l: { at: [.24, .28], yaw: 20 }, r: { at: [.24, -.22], pitch: 34, yaw: 24 } }, [.16, .66, .86, 196, -.34], kneel],
  [.28, 'lin', { hip: [0, -.36, .04], hr: [28, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-26, 20, 0], L: { to: [.06, -.02, .60], w: F }, R: { to: [.06, -.16, .56], w: F }, l: { at: [.20, -.10], pitch: 30, yaw: 16 }, r: { at: [.24, .26], yaw: 20 } }, [.10, .66, .80, 276, -.34], kneel],
  [.40, 'lin', { hip: [0, -.44, .06], hr: [38, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-36, 0, 0], L: { to: [.10, .02, .56], w: F }, R: { to: [.10, -.34, .64], w: F }, l: { at: [.23, .28], yaw: 14 }, r: { at: [.23, -.24], pitch: 36, yaw: 18 } }, [.02, .65, .74, 356, -.35], { ...kneel, hr: [16, 0, 0], r: [16, 10, 0, 108], l: [40, 10, 0, 104] }],
  [.54, 'out', { hip: [0, -.50, .12], hr: [30, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-26, 30, 0], L: { to: [-.16, -.16, .56], w: F }, R: { to: [-.16, -.20, .56], w: F }, l: { at: [.25, .32], yaw: 16 }, r: { at: [.23, -.26], pitch: 52, yaw: 16 } }, [0, .62, .46, 360, -.38], both],
  [.74, 'lin', { hip: [0, -.46, .02], hr: [12, 8, 0], sp: [4, 8, 0], ch: [0, 8, 0], hd: [-10, 20, 0], L: { to: [-.16, -.12, .54], w: F }, R: { to: [-.16, -.16, .54], w: F }, l: { at: [.25, -.16], pitch: 62, yaw: 14 }, r: { at: [.23, -.38], pitch: 74, yaw: 12 } }, [-.10, .66, .52, 330, -.34], { ...both, hr: [-24, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], hd: [14, 0, 0], l: [58, 12, 0, 106], r: [50, 12, 0, 110] }],
  [.88, 'lin', { hip: [0, -.48, .06], hr: [36, 4, 0], sp: [12, 4, 0], ch: [6, 4, 0], hd: [-34, 10, 0], L: { to: [.0, -.36, .60], w: F }, R: { to: [.0, -.36, .56], w: F }, l: { at: [.21, -.36], pitch: 78, yaw: 10 }, r: { at: [.20, -.42], pitch: 80, yaw: 10 } }, [-.10, .43, .74, 296, -.57], { hr: [-58, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], hd: [16, 0, 0], L: [30, 56, 10, 40], R: [26, 56, 10, 40], l: [58, 12, 0, 78], r: [50, 12, 0, 84] }],
  [1, 'in', { hip: [0, -.47, .06], hr: [56, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], hd: [-50, 0, 0], L: { to: [.04, -.58, .62], w: F }, R: { to: [.04, -.58, .62], w: F }, l: { at: [.19, -.40], pitch: 80, yaw: 8 }, r: { at: [.19, -.44], pitch: 80, yaw: 8 } }, [-.06, .30, .80, 270, -.70], { hr: [-88, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], hd: [10, 0, 0], L: [24, 70, 10, 20], R: [14, 70, 10, 24], l: [10, 10, 0, 16], r: [4, 12, 0, 14] }],
], [[2.45, { hip: [0, -.50, .02], hr: [40, 0, 0], hd: [-42, 0, 0], L: { to: [.06, -.56, .56], w: F }, R: { to: [.14, -.50, .50], w: F }, l: { at: [.21, .14], yaw: 14 }, r: { at: [.20, -.40], pitch: 74, yaw: 10 } }, 'io'], [3, {}]], { plant: true, lay: [.56, .98, 48] });

// ---- how they move while he has them. One function for all holds: numbers in, numbers out, nothing made
const G = new Float64Array(12), P = new Float64Array(4);      // G: 0..2 where they stood from him (x, height over him, z), 3 how they were turned, 4 his direction then, 5 how far he turns, 6 the ground under him, 7 how much taller they are than the man the holds were written for, 8 9 the place they are thrown at: whoever stands there, else 2.6 m on
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);
function path(h, s) { const r = h.row; let i = 0; while (i < h.n-2 && s >= r[(i+1)*7]) i++; const a = i*7, b = a+7; let k = clamp((s-r[a])/(r[b]-r[a])); const e = r[b+1]; if (e === 1) k *= k; else if (e === 2) k = 1-(1-k)*(1-k); else if (e === 3) k = k*k*(3-2*k); for (let j = 0; j < 4; j++) P[j] = r[a+2+j]+(r[b+2+j]-r[a+2+j])*k; }
const rise = (h, s) => { const u = clamp((s-h.jump)/(1-h.jump)); return h.high*(u < .56 ? 1-(1-u/.56)**2 : 1-((u-.56)/.44)**2); };
// the place they fly to, so that the way from his hands leads there: whoever the frame has chosen (act.towards), where they stand now, else 2.6 m on
const aim = (t, a) => { const e = a.towards; if (e && e !== t && !e.dead) { G[8] = e.p[0]; G[9] = e.p[2]; } };
// somebody too heavy to be carried: they stay where they are, he goes round them, and at the end he lays them down. `lay`: from, to, how far they turn on the ground (degrees)
const circled = name => (H, a, m, s, dt) => {
  const h = HOLD[name], t = a.grip, w = a.mirror ? -1 : 1;
  if (t.act.clip !== h.foe) { const x = t.p[0]-H.p[0], z = t.p[2]-H.p[2], c = Math.cos(H.yaw), n = Math.sin(H.yaw); G[0] = x*c-z*n; G[2] = x*n+z*c; G[3] = wrap(t.yaw-H.yaw); G[4] = t.yaw; G[6] = H.p[1]; G[8] = t.p[0]; G[9] = t.p[2]; G[10] = t.p[1]; t.act.clip = h.foe; t.act.mirror = a.mirror; t.act.phase = 0; }
  path(h, s); const k = smooth(s/.14), l = h.lay; t.yaw = wrap(G[4]+l[2]*D*w*smooth((s-l[0])/(l[1]-l[0]))); H.yaw = wrap(t.yaw-G[3]-wrap(P[3]*w-G[3])*(s < .14 ? k : 1));
  const x = G[0]+(P[0]*w-G[0])*k, z = G[2]+(P[2]-G[2])*k, c = Math.cos(H.yaw), n = Math.sin(H.yaw); let vx = (G[8]-x*c-z*n-H.p[0])/Math.max(dt, .004), vz = (G[9]-z*c+x*n-H.p[2])/Math.max(dt, .004); const q = Math.sqrt(vx*vx+vz*vz); if (q > 7.5) { vx *= 7.5/q; vz *= 7.5/q; } H.v[0] = vx; H.v[2] = vz;
  t.p[0] = G[8]; t.p[2] = G[9]; t.p[1] = Math.max(G[6], G[10]+P[1]); t.act.phase = s; t.grounded = false; if (s > .9) { a.ux = -Math.sin(t.yaw); a.uz = -Math.cos(t.yaw); }
};
const carry = name => (H, a, m, s, dt) => {
  const h = HOLD[name], t = a.grip, w = a.mirror ? -1 : 1;
  if (t.act.clip !== h.foe) {      // the first moment
    const x = t.p[0]-H.p[0], z = t.p[2]-H.p[2], c = Math.cos(H.yaw), n = Math.sin(H.yaw), to = Math.atan2(a.ux, a.uz), J = t.body?.J, i = t.body?.index.hips; G[0] = x*c-z*n; G[1] = t.p[1]-H.p[1]; G[2] = x*n+z*c; G[3] = wrap(t.yaw-H.yaw); G[4] = H.yaw; G[6] = H.p[1]; G[7] = J && i !== undefined ? J[i*3+1]*(t.scale ?? 1)-1 : 0;
    if (h.plant) G[5] = 0; else { let d = wrap(to-h.turn*D-H.yaw)*w; if (h.round) d = wrap(d+Math.PI/2)-Math.PI/2; if (h.spins) d = (d < 0 ? d+TAU : d)+TAU*(h.spins-1); G[5] = d*w; }
    G[8] = t.p[0]+a.ux*2.6; G[9] = t.p[2]+a.uz*2.6; t.act.clip = h.foe; t.act.mirror = a.mirror; t.act.phase = 0; }
  // he turns to where they are going to fly
  const u = clamp((s-h.from)/(h.to-h.from)); H.yaw = wrap(G[4]+G[5]*(h.spins ? u*(.55+.45*u) : smooth(u)));
  if (h.high) { const y = G[6]+rise(h, s); a.gravity = s < 1 ? 0 : undefined; H.v[1] = s > h.jump ? clamp((y-H.p[1])/Math.max(dt, .004), -26, 14) : 0; if (s > h.jump && s < 1) H.grounded = false; }
  const f = Math.exp(-14*dt); H.v[0] *= f; H.v[2] *= f; if (h.drive && s < .8) { H.v[0] = Math.sin(G[4])*h.drive*(1-s*.7); H.v[2] = Math.cos(G[4])*h.drive*(1-s*.7); }
  // and takes them along. In the first fifth they come out of where they stood into his arms
  path(h, s); const k = smooth(s/.2), x = G[0]+(P[0]*w-G[0])*k, z = G[2]+(P[2]-G[2])*k, y = G[1]+(P[1]-Math.min(G[7], Math.max(0, P[1]))-G[1])*k, c = Math.cos(H.yaw), n = Math.sin(H.yaw);
  t.p[0] = H.p[0]+x*c+z*n; t.p[2] = H.p[2]+z*c-x*n; t.p[1] = H.p[1]+y; t.yaw = wrap(H.yaw+G[3]+wrap(P[3]*w-G[3])*k); t.act.phase = s; t.grounded = false;
  if (!h.plant && s > .85) { aim(t, a); const x = G[8]-t.p[0], z = G[9]-t.p[2], l = Math.sqrt(x*x+z*z); if (l > .6) { a.ux = x/l; a.uz = z/l; } }
  if (h.plant && s > .9) { a.ux = -Math.sin(t.yaw); a.uz = -Math.cos(t.yaw); if (t.p[1] < G[6]) t.p[1] = G[6]; }
};
// what they look like the moment he lets go: as they were in his hands
const flung = (H, t) => { if (t.act?.name === 'thrown') t.act.clip = 'wr_flung'; }, laid = (H, t) => { if (t.act?.name === 'thrown') t.act.clip = 'wr_laid'; };

const light = { kind: 'light', effect: 'stagger', fist: 0, active: .06, recover: .24, free: .06 };
const throws = { kind: 'heavy', effect: 'fling', limb: 'hold', place: 'mid', fist: .5, recover: .30, big: 'wr_chop', hit: flung }, drops = { ...throws, effect: 'down', push: .4, lift: -2.5, hit: laid };
const hip = { ...throws, clip: 'wr_hip', windup: .15, active: .46, free: .54, reach: 1.05, damage: 23, push: 11, lift: 2.6, stun: 1.5, carry: carry('wr_hip') };
export default {
  id: 'wrestling', name: 'Wrestling', line: 'Low, wide, hands open. He gets hold of somebody, and then they go where he wants.', good: 'The hardest single blows of all, and one of them thrown takes the next one along.', bad: 'Slow hands and a short reach, and while he holds somebody the others can hit him.',
  moves: [['Collar and forearm', 'two short ones to get inside. On the beat the second is a trip', ['wr_collar', 'wr_club', 'wr_hook']], ['Shoot', 'from far: into the legs, and onto their back', ['wr_shoot']], ['Body lock', 'the end of a string: up, and down in front of him', ['wr_lock']], ['Cradle', 'every second time: held across the chest, then flat on the ground', ['wr_cradle']], ['Suplex', 'on the beat: over his head into whoever stands near', ['wr_suplex']],
    ['Hip throw', 'after a parry, at a wall, over an edge', ['wr_answer']], ['Shoulder wheel', 'finisher: one of them across his shoulders, round through the others', ['wr_wheel']], ['Down with me', 'finisher: up with one of them, and the ground lays the rest flat', ['wr_quake']]],
  stance, bob: [.018, 1.1], fist: 0, rhythm: { soon: .10, keep: 1.15, stride: 14, leap: 18 },
  chain: ['wr_collar', ['wr_club', 'wr_hook']], chain2: ['wr_club2', ['wr_ram2', 'wr_hook']],      // two are enough: he wants to get hold of them
  set: { elbow_back: 'wr_back', heel_back: 'wr_back', step_palm: 'wr_ram', leap_knee: 'wr_shoot', both_palms: ['wr_lock', 'wr_cradle'], over: 'wr_suplex', lift_palm: 'wr_hoist', counter: 'wr_answer', pin: 'wr_press', guard: 'wr_guard', parry_side: 'wr_drag', parry_over: 'wr_duck',
    wall_throw: 'wr_wall', wall_turn: 'wr_wall', ledge_throw: 'wr_ledge', prop_throw: 'wr_crate', carousel: 'wr_wheel', undertow: 'wr_quake' },
  table: {
    wr_collar: { ...light, limb: 'handL', place: 'high', windup: .115, reach: 1.15, damage: 7, push: -1.6, stun: .55 }, wr_collar2: { ...light, clip: 'wr_collar', mirror: true, limb: 'handL', place: 'high', windup: .125, reach: 1.15, damage: 7, push: -1.6, stun: .55 },
    wr_club: { ...light, limb: 'elbowR', place: 'high', windup: .14, reach: 1.10, damage: 10, push: 2.6, stun: .60 }, wr_club2: { ...light, clip: 'wr_club', mirror: true, limb: 'elbowR', place: 'high', windup: .14, reach: 1.10, damage: 9, push: 1.4, stun: .60 },
    wr_ram: { ...light, limb: 'elbowR', place: 'mid', windup: .155, reach: 1.15, damage: 10, push: 4.4, stun: .70 }, wr_ram2: { ...light, clip: 'wr_ram', mirror: true, limb: 'elbowR', place: 'mid', windup: .155, reach: 1.15, damage: 10, push: 3.6, stun: .70 },
    wr_hook: { ...light, limb: 'footR', place: 'low', low: true, effect: 'trip', windup: .15, reach: 1.15, damage: 9, push: 1.6, stun: .9 }, wr_back: { ...light, limb: 'elbowL', place: 'mid', windup: .12, reach: 1.10, damage: 9.5, push: 3.2, stun: .60, back: true },
    wr_shoot: { ...drops, windup: .22, active: .50, free: .58, reach: 1.05, damage: 20, stun: 1.3, leap: 1, carry: carry('wr_shoot') },
    wr_lock: { ...drops, windup: .17, active: .56, free: .64, reach: 1.0, damage: 25, stun: 1.6, carry: carry('wr_lock') }, wr_cradle: { ...drops, windup: .17, active: .68, free: .76, reach: 1.0, damage: 26, stun: 1.8, carry: carry('wr_cradle') },
    wr_suplex: { ...throws, windup: .17, active: .54, free: .62, reach: 1.0, damage: 24, push: 12, lift: .8, stun: 1.6, carry: carry('wr_suplex') },
    wr_answer: { ...hip, windup: .13, damage: 26, safe: true }, wr_wall: { ...hip, how: 'wall', push: 13, lift: 1.6 }, wr_ledge: { ...hip, push: 9, lift: 3 }, wr_crate: { ...hip, how: 'crate', push: 11, lift: 1.4 },
    wr_hoist: { kind: 'heavy', effect: 'launch', limb: 'hands', fist: -.6, place: 'mid', windup: .20, active: .10, recover: .30, free: .09, reach: 1.05, damage: 13, push: .8, lift: 8.2, stun: 1.3, rise: 6.8 },
    wr_press: { kind: 'heavy', effect: 'pin', limb: 'elbowR', fist: .6, place: 'low', low: true, windup: .23, active: .10, recover: .32, free: .14, reach: 1.15, damage: 18, push: 0, stun: 1.2 },
    wr_chop: { like: 'both_palms', kind: 'heavy', effect: 'down', limb: 'elbowR', fist: .6, place: 'low', windup: .20, active: .08, recover: .34, free: .12, reach: 1.25, damage: 22, push: 4, lift: 2.2, stun: 2.0 },
    wr_guard: { kind: 'guard', windup: 0, active: .24, recover: .18, free: .24 }, wr_drag: { kind: 'guard', windup: 0, active: .11, recover: .26, free: .06, safe: true }, wr_duck: { kind: 'guard', windup: 0, active: .14, recover: .26, free: .07, safe: true },
    wr_wheel: { ...throws, say: 'Shoulder wheel', big: 'wr_fell', windup: .18, active: 1.30, recover: .34, free: 1.38, reach: 1.05, damage: 56, push: 13, lift: 2.4, stun: 1.8, safe: true, group: 1, sweep: { r: 2.1, from: .26, to: .94, damage: 22, push: 7, lift: 2.8, stun: 1.4 }, carry: carry('wr_wheel') },
    wr_quake: { ...drops, say: 'Down with me', big: 'wr_topple', windup: .18, active: 1.34, recover: .40, free: 1.46, reach: 1.05, damage: 44, stun: 2.0, safe: true, group: 2, ring: { r: 5.4, damage: 34, push: 4.5, lift: 3.4, stun: 1.7 }, carry: carry('wr_quake') },
    // somebody too big to lift, and the crowd near them: he brings them to their knees and lays them down. A foe with a will of its own (`foe`) is never held, there the three steps count
    wr_topple: { ...drops, big: undefined, like: 'undertow', say: 'To the ground', windup: .20, active: 1.50, recover: .36, free: 1.60, reach: 1.15, damage: 122, stun: 3, safe: true, group: 2, ring: { r: 4.2, damage: 22, push: 4, lift: 2.6, stun: 1.4 }, jolts: [{ s: .01, damage: 24, place: 'low' }, { s: .40, damage: 26, place: 'low' }, { s: .54, damage: 8, place: 'mid' }], carry: circled('wr_topple'),
      steps: [{ t: 0, who: 'same', damage: 34 }, { t: .60, who: 'same', damage: 40 }, { t: 1.42, who: 'same', damage: 106, push: 5, lift: 2.4, stun: 3, kind: 'heavy', effect: 'down' }] },
    // somebody too big to lift: three times at the same knee, and the third time they go down
    wr_fell: { like: 'carousel', say: 'Three to the knee', kind: 'heavy', effect: 'stagger', limb: 'elbowR', fist: .6, place: 'low', windup: .20, active: .86, recover: .34, free: .96, reach: 1.25, damage: 20, push: 1.0, stun: 1.4, safe: true, group: 1, steps: [{ t: 0, who: 'same' }, { t: .36, who: 'same' }, { t: .72, who: 'same', damage: 38, push: 6, lift: 2.6, stun: 3, kind: 'heavy', effect: 'down' }] },
  }, clips, HOLD,
};
{ const c = clips.wr_chop.keys, back = { hip: [.02, -.46, .10], hr: [48, -10, 0], sp: [12, 0, 0], ch: [6, 0, 0], hd: [-50, 14, 0], L: { to: [.10, -.36, .60] }, R: [30, 26, 0, 116], l: { at: [.22, .46], yaw: 8 }, r: { at: [.22, -.40], pitch: 62, yaw: 12 } }, q = s => 1+s/.86; clips.wr_fell = { keys: [c[0], c[1], c[2], [q(.20), back, 'io'], [q(.36), c[2][1], 'in'], [q(.54), { ...back, hip: [.02, -.40, .06] }, 'io'], [q(.72), c[2][1], 'in'], [2, c[3][1], 'out'], [3, {}]] }; }
