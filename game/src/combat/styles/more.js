// The second answer: for each way of fighting two or three more blows that come every second time in the place of a known one (`set`), so that no string ends the same way twice.
// Written like the styles themselves: every pose lists only what differs from the stance of its style. A foot that carries him keeps the place of its ball and turns on it, on() as in karate.js.
const BALL = .135, on = (x, z, yaw = 0, pitch = 0, y = 0) => ({ at: [x-BALL*Math.sin(yaw*Math.PI/180), z-BALL*Math.cos(yaw*Math.PI/180)], yaw, pitch, y });
const heavy = { kind: 'heavy', effect: 'down', active: .09, recover: .32, free: .11, stun: 1.4 }, PALM = [5, 80, -60];

// ================================================================ Street
const street = {
  clips: {
    // the wrist: he has their arm from the parry, lifts it over his head, goes under it with his hips and lays them down along it
    st_wrist: { keys: [[0, { L: { to: [-.10, .16, .70] }, R: { to: [-.28, .12, .72] } }],
      [.46, { hip: [-.03, -.12, .02], hr: [0, -34, 0], sp: [0, -6, 0], ch: [-4, -8, 0], hd: [-2, 40, 0], L: { to: [-.18, .44, .58] }, R: { to: [-.26, .46, .54] }, l: { at: [.13, .27], yaw: -4 }, r: { at: [.17, -.27], pitch: 20, yaw: 30 } }, 'out'],
      [1, { hip: [.03, -.26, .06], hr: [18, 22, 0], sp: [8, 10, 0], ch: [6, 12, 0], hd: [-20, -30, 0], fin: .16, L: { to: [.18, -.14, .70] }, R: { to: [-.44, -.10, .74] }, l: { at: [.13, .27], yaw: 16 }, r: { at: [.17, -.27], pitch: 40, yaw: 12 } }, 'whip'],
      [1.9, { hip: [.05, -.42, .06], hr: [34, 34, 0], sp: [12, 12, 0], ch: [8, 14, 0], hd: [-34, -40, 0], fin: .10, L: { to: [.24, -.58, .56] }, R: { to: [-.46, -.54, .62] }, l: { at: [.13, .27], yaw: 20 }, r: { at: [.17, -.27], pitch: 56, yaw: 6 } }, 'out'], [3, {}]] },
    // the low circle: down on the left foot, once round, and the long right leg takes every ankle with it
    st_circle: { keys: [[0, {}], [.20, { hip: [0, -.22, .04], hr: [16, 0, 0], l: { at: [.09, .08], y: .09, pitch: 10, yaw: 4 } }, 'io'],
      [.40, { hip: [0, -.34, .02], hr: [22, 24, 0], sp: [10, 10, 0], ch: [6, 12, 0], hd: [-26, -36, 0], spin: [0, -40, 0], L: { to: [.10, -.44, .50] }, R: { to: [-.30, -.30, .56] }, l: on(.01, -.05, 0, 30), r: { at: [.24, -.28], pitch: 34, yaw: 30 } }, 'out'],
      [.72, { hip: [-.02, -.50, .02], hr: [26, 4, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-30, -30, 0], fin: .2, spin: [0, -168, 0], L: { to: [.22, -.62, .44] }, R: { to: [.10, -.40, .40] }, l: on(.01, -.05, 0, 44), r: { at: [.66, -.16], y: .05, pitch: 0, yaw: 70 } }, 'lin'],
      [1, { hip: [-.03, -.52, .02], hr: [22, 0, 4], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-26, -34, 0], fin: .3, spin: [0, -276, 0], L: { to: [.26, -.62, .40] }, R: { to: [.30, -.34, .30] }, l: on(.01, -.05, 0, 44), r: { at: [.84, .02], y: .05, pitch: 0, yaw: 80 } }, 'lin'],
      [2, { hip: [-.01, -.36, .02], hr: [18, -12, 2], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-22, 10, 0], fin: .16, spin: [0, -372, 0], L: { to: [.10, -.36, .52] }, R: { to: [.22, -.34, .34] }, l: on(.01, -.05, 0, 30), r: { at: [.42, -.16], y: .03, pitch: 10, yaw: 60 } }, 'lin'], [2.5, { hip: [0, -.20, .02], hr: [12, -20, 0], spin: [0, -362, 0], l: { at: [.09, .12], y: .08, pitch: 8, yaw: 6 } }, 'io'], [3, { spin: [0, -360, 0] }]] },
  },
  table: {
    st_wrist: { ...heavy, limb: 'hold', kind: 'throw', effect: 'fling', windup: .17, recover: .30, free: .10, reach: 1.25, arc: 1.6, damage: 26, push: 8.5, lift: 3.6, stun: 1.5, safe: true, fist: .6 },
    st_circle: { ...heavy, limb: 'footR', place: 'low', low: true, windup: .23, active: .10, reach: 1.45, arc: 3.2, damage: 18, push: 4.5, lift: 3.4, dust: .4, fist: 0, ring: { r: 1.8, damage: 6, push: 3, lift: 2.2, stun: 1 } },
  },
  set: { counter: 'st_wrist', both_palms: 'st_circle' },
  moves: [['Over the wrist', 'after a parry, every second time: under their arm, and down along it', ['st_wrist']], ['Low circle', 'every second end of a string: one leg, once round, and whoever stands close goes too', ['st_circle']]],
};

// ================================================================ Boxing
const cover = { to: [-.24, .08, .30], w: [0, 0, 0] }, chin = { to: [-.22, .10, .32], w: [0, 0, 0] };
const boxing = {
  clips: {
    // the wide one from below: his right hand goes back, down and round like a bucket on a rope, and comes up under the ribs
    bx_bolo: { keys: [[0, {}],
      [.40, { hip: [.05, -.14, -.05], hr: [4, -58, 4], sp: [2, -12, 2], ch: [0, -14, 2], hd: [-4, 72, 0], L: { to: [-.12, .12, .66], w: [0, 0, 0] }, R: { to: [.52, .10, -.30] }, l: on(.139, .355, 0, 4), r: on(.237, -.123, 38, 12) }, 'out'],
      [.72, { hip: [.04, -.26, .02], hr: [16, -30, 6], sp: [8, -4, 4], ch: [6, -4, 2], hd: [-18, 34, 0], L: { to: [-.18, .10, .46] }, R: { to: [.26, -.78, -.12] }, l: on(.139, .355, 4, 0), r: on(.237, -.123, 24, 30) }, 'lin'],
      [1, { hip: [-.02, -.18, .25], hr: [4, 30, -4], sp: [0, 14, -2], ch: [-4, 18, -2], hd: [-6, -52, 0], fin: .16, L: chin, R: { to: [-.10, -.40, .58], w: [-30, 0, 0] }, l: on(.139, .355, 10, 0), r: on(.237, -.123, -6, 58) }, 'lin'],
      [1.9, { hip: [-.03, -.09, .24], hr: [-6, 42, -6], sp: [-4, 16, -2], ch: [-8, 20, -2], hd: [-6, -60, 0], fin: .10, L: chin, R: { to: [-.22, .06, .50], w: [-20, 0, 0] }, l: on(.139, .355, 14, 0), r: on(.237, -.123, -12, 62) }, 'out'], [3, {}]] },
    // off the line: the front foot turns on its ball, the back foot swings round behind him, and the left hook meets whoever runs past
    bx_check: { keys: [[0, {}],
      [.42, { hip: [-.04, -.19, -.03], hr: [12, 2, -4], sp: [8, 8, 0], ch: [6, 10, 0], hd: [-10, -18, 0], L: { to: [.30, -.02, .36] }, R: cover, l: on(.13, .355, 4, 6), r: on(.17, -.12, 26, 34) }, 'out'],
      [.74, { hip: [.00, -.16, .02], hr: [8, -30, 2], sp: [6, -4, 0], ch: [4, -6, 0], hd: [-6, 34, 0], L: { to: [.34, .10, .54] }, R: cover, l: on(.13, .355, -26, 26), r: { at: [.02, -.36], y: .07, pitch: 24, yaw: 40 } }, 'lin'],
      [1, { hip: [.05, -.14, .02], hr: [6, -68, 6], sp: [2, -16, 2], ch: [0, -20, 0], hd: [-2, 88, 0], fin: .18, L: { to: [-.04, .16, .76], w: [0, 0, 0] }, R: cover, l: on(.13, .355, -58, 36), r: { at: [-.16, -.36], y: .01, pitch: 14, yaw: 58 } }, 'lin'],
      [1.9, { hip: [.05, -.15, .00], hr: [6, -84, 6], sp: [2, -18, 2], ch: [0, -22, 0], hd: [-2, 98, 0], fin: .10, L: { to: [-.60, .10, .42] }, R: cover, l: on(.13, .355, -70, 38), r: { at: [-.16, -.36], pitch: 6, yaw: 66 } }, 'out'],
      [2.5, { hip: [.01, -.14, .00], hr: [8, -44, 0], hd: [-6, 36, 0], l: on(.13, .355, -14, 14), r: { at: [.04, -.32], y: .06, pitch: 24, yaw: 40 } }, 'io'], [3, {}]] },
    // rolled off the shoulder: chin behind the left shoulder, left arm low across his ribs, their fist slides off it, and the right hand goes back over the same line
    bx_shoulder: { keys: [[0, { hip: [.05, -.18, -.08], hr: [2, -48, 4], sp: [2, -10, 4], ch: [0, -12, 4], hd: [-2, 58, -8], L: { to: [-.34, -.40, .36] }, R: { to: [-.26, .10, .28] } }],
      [.46, { hip: [.07, -.20, -.12], hr: [-2, -64, 6], sp: [0, -14, 5], ch: [-2, -16, 5], hd: [4, 80, -10], L: { to: [-.38, -.38, .32] }, R: { to: [-.18, .08, .24] }, l: on(.139, .355, 2, -4), r: on(.237, -.123, 42, 4) }, 'out'],
      [1, { hip: [-.03, -.18, .18], hr: [16, 24, -4], sp: [8, 14, -2], ch: [6, 20, -2], hd: [-18, -50, 0], fin: .2, L: chin, R: { to: [-.10, .16, .98], w: [0, 0, 0] }, l: on(.139, .355, 6, 0), r: on(.237, -.123, -4, 60) }, 'whip'],
      [1.9, { hip: [-.04, -.19, .19], hr: [20, 32, -4], sp: [9, 16, -2], ch: [7, 22, -2], hd: [-22, -58, 0], fin: .12, L: chin, R: { to: [-.26, .08, .90], w: [0, 0, 0] }, l: on(.139, .355, 8, 0), r: on(.237, -.123, -8, 62) }, 'out'], [3, {}]] },
  },
  table: {
    bx_bolo: { ...heavy, limb: 'handR', place: 'mid', windup: .24, reach: 1.15, damage: 24, push: 5.5, lift: 3.6, dust: .2 },
    bx_check: { ...heavy, limb: 'handL', place: 'high', windup: .20, reach: 1.15, arc: 1.7, damage: 24, push: 6.5, lift: 2.2, dust: .25 },
    bx_shoulder: { ...heavy, limb: 'handR', place: 'high', windup: .17, recover: .30, free: .10, reach: 1.45, damage: 26, push: 8.5, lift: 2.6, stun: 1.5, safe: true },
  },
  set: { both_palms: 'bx_bolo', over: 'bx_check', counter: 'bx_shoulder' },
  moves: [['The long way round', 'every second end of a string: back, down, and up under the ribs', ['bx_bolo']], ['Off the line', 'on the beat, every second time: he turns out of the way and hooks', ['bx_check']], ['Off the shoulder', 'after a parry, every second time', ['bx_shoulder']]],
};

// ================================================================ Muay Thai
const face = { to: [-.14, .23, .41], w: [10, 0, 0] }, neck = z => ({ to: [-.26, .10, z], w: [-40, 0, 0] });
const wrap = a => a-Math.round(a/(Math.PI*2))*Math.PI*2, ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x), G = { yaw: 0, y: 0, d: 1, turn: 0, x: 0, z: 0 }, FX = .13, FZ = .34;
// both hands on the neck: down, and round his front foot. The ball of that foot stays where it is on the ground, all of him turns about it, and at the end he lets go
function lead(H, a, m, s, dt) {
  const t = a.grip, k = a.mirror ? -1 : 1; if (s === 0) { G.yaw = H.yaw; G.y = t.p[1]; G.d = Math.min(1.1, Math.hypot(t.p[0]-H.p[0], t.p[2]-H.p[2])); const w = wrap(Math.atan2(a.ux, a.uz)-G.yaw); G.turn = Math.abs(w) > .5 ? Math.sign(w)*1.75 : k*1.75; a.ux = Math.sin(G.yaw+G.turn); a.uz = Math.cos(G.yaw+G.turn); const q = G.yaw, x = k*FX; G.x = H.p[0]+Math.cos(q)*x+Math.sin(q)*FZ; G.z = H.p[2]-Math.sin(q)*x+Math.cos(q)*FZ; }
  const y = H.yaw = G.yaw+G.turn*ease((s-.16)/.84), x = k*FX, gx = G.x-Math.cos(y)*x-Math.sin(y)*FZ, gz = G.z+Math.sin(y)*x-Math.cos(y)*FZ, h = Math.max(dt, 1/240); H.v[0] = Math.max(-5, Math.min(5, (gx-H.p[0])/h)); H.v[2] = Math.max(-5, Math.min(5, (gz-H.p[2])/h));
  const d = G.d+(.74-G.d)*ease(s/.2), lag = y-G.turn*.16*Math.sin(Math.PI*Math.min(1, s)); a.dx = Math.sin(y); a.dz = Math.cos(y); t.p[0] = H.p[0]+Math.sin(lag)*d; t.p[1] = G.y; t.p[2] = H.p[2]+Math.cos(lag)*d; t.yaw = wrap(lag+Math.PI); t.act.clip = 'mt_led'; t.act.phase = Math.min(.999, s);
}
const muaythai = {
  clips: {
    // under the standing leg: he keeps their arm, pulls it down to his hip, and his shin goes through below, the other way
    mt_under: { keys: [[0, { L: { to: [-.10, .16, .74] }, R: { to: [-.22, .10, .70] } }],
      [.44, { hip: [.04, -.12, .00], hr: [2, -34, 2], sp: [2, -8, 0], ch: [2, -10, 0], hd: [-6, 46, 0], L: { to: [-.16, .14, .82] }, R: { to: [-.24, .10, .78] }, l: on(.13, .34, 24, 8), r: on(.20, -.10, 30, 48, .04) }, 'out'],
      [1, { hip: [.10, -.17, .06], hr: [-6, 44, -13], sp: [4, 2, 4], ch: [6, -6, 4], hd: [-6, -34, 5], fin: .16, L: { to: [.18, -.34, .52] }, R: { to: [.08, -.44, .44] }, l: on(.13, .34, 82, 18), r: { at: [-.02, .84], y: .08, pitch: -8, yaw: -44 } }, 'whip'],
      [1.9, { hip: [.10, -.17, .04], hr: [-4, 68, -13], sp: [6, 0, 4], ch: [8, -12, 4], hd: [-8, -48, 5], fin: .10, L: { to: [.30, -.48, .30] }, R: { to: [.20, -.54, .26] }, l: on(.13, .34, 100, 18), r: { at: [-.44, .66], y: .16, pitch: -2, yaw: -64 } }, 'out'],
      [2.45, { hip: [.07, -.08, .02], hr: [3, 16, -5], L: face, R: face, l: on(.13, .34, 44, 14), r: [42, 16, 0, 88] }, 'io'], [3, {}]] },
    // the change of feet: a small hop, the legs trade places in the air, and the leg that stood in front a moment ago kicks to the ribs
    mt_switch: { keys: [[0, {}],
      [.26, { hip: [.00, -.03, .02], hr: [4, -22, 0], sp: [4, -4, 0], ch: [4, -6, 0], hd: [-8, 28, 0], L: face, R: face, l: { at: [.15, .06], y: .08, pitch: 26, yaw: 14 }, r: { at: [.16, -.04], y: .09, pitch: 34, yaw: 22 } }, 'out'],
      [.46, { hip: [.03, -.16, .00], hr: [8, -34, 2], sp: [4, -8, 0], ch: [4, -10, 0], hd: [-8, 46, 0], L: { to: [-.08, .20, .66] }, R: { to: [-.04, .20, .52] }, l: on(.17, .36, 40, 6), r: on(.18, -.20, 26, 46) }, 'io'],
      [.74, { hip: [.09, -.07, .10], hr: [-4, 14, -16], sp: [4, 4, 4], ch: [4, 4, 4], hd: [-4, -16, 4], fin: .16, L: face, R: { to: [.14, -.06, .30] }, l: on(.17, .36, 82, 28), r: [16, 44, 0, 92] }, 'lin'],
      [1, { hip: [.12, -.05, .16], hr: [-14, 70, -30], sp: [4, 8, 8], ch: [4, 6, 8], hd: [2, -64, 8], fin: .28, L: face, R: { to: [.30, -.52, .02] }, l: on(.17, .36, 116, 36), r: [18, 50, 0, 14] }, 'lin'],
      [1.9, { hip: [.12, -.06, .15], hr: [-12, 96, -26], sp: [4, 10, 6], ch: [4, 8, 6], hd: [0, -86, 6], fin: .14, L: face, R: { to: [.34, -.54, -.04] }, l: on(.17, .36, 124, 34), r: [24, 46, 0, 26] }, 'out'],
      [2.45, { hip: [.07, -.05, .06], hr: [2, 30, -8], hd: [-6, -20, 0], L: face, R: face, l: on(.15, .35, 54, 16), r: [48, 20, 0, 98] }, 'io'], [3, {}]] },
    // led round: both hands behind the neck, their head goes down, and he walks them in a half circle past his own foot
    mt_round_foot: { keys: [[0, {}],
      [.45, { hip: [0, -.09, .02], hr: [8, -10, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-14, 10, 0], L: { to: [.10, .18, .66], w: [-10, 0, 0] }, R: { to: [.10, .18, .62], w: [-10, 0, 0] }, l: on(.13, .34, 14, 6), r: on(.17, -.10, 30, 34) }, 'out'],
      [1, { hip: [0, -.10, .10], hr: [12, -6, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-18, 6, 0], L: neck(.84), R: neck(.84), l: on(.13, .34, 14, 6), r: on(.17, -.10, 26, 48) }, 'whip'],
      [1.18, { hip: [.02, -.15, .02], hr: [18, -14, 0], sp: [8, -2, 0], ch: [8, -2, 0], hd: [-24, 14, 0], L: neck(.62), R: neck(.62), l: on(.13, .34, 12, 10), r: on(.17, -.12, 26, 54) }, 'io'],
      [1.52, { hip: [.05, -.17, .04], hr: [16, 14, 6], sp: [8, 6, 2], ch: [8, 8, 2], hd: [-22, -16, 0], fin: .12, L: { to: [-.02, -.08, .62], w: [-30, 0, 0] }, R: { to: [-.36, -.02, .64], w: [-30, 0, 0] }, l: on(.13, .34, 10, 18), r: { at: [.30, -.04], y: .09, pitch: 20, yaw: 10 } }, 'io'],
      [1.86, { hip: [.05, -.20, .02], hr: [22, 30, 6], sp: [10, 12, 2], ch: [8, 14, 2], hd: [-26, -32, 0], fin: .2, L: { to: [.20, -.34, .60], w: [-10, 0, 0] }, R: { to: [-.52, -.26, .70], w: [-10, 0, 0] }, l: on(.13, .34, 14, 16), r: { at: [.34, -.18], y: .02, pitch: 24, yaw: 22 } }, 'out'],
      [2.3, { hip: [.02, -.12, .00], hr: [10, 14, 0], hd: [-14, -10, 0], L: { to: [.06, -.10, .58] }, R: { to: [-.30, -.06, .58] }, l: on(.13, .34, 12, 12), r: { at: [.26, -.20], y: .02, pitch: 22, yaw: 30 } }, 'io'], [3, {}]] },
    // the one who is led, on the clock of the hold: bent over, three quick steps to keep up, and the last one is missing
    mt_led: { keys: [[0, { hip: [0, -.06, -.06], hr: [18, 0, 0], sp: [8, 0, 0], ch: [8, 0, 0], hd: [14, 0, 0], L: { to: [.06, .02, .66] }, R: { to: [.06, .02, .66] }, l: on(.16, .20, 10, 0), r: on(.18, -.20, 24, 20) }],
      [.18, { hip: [0, -.16, -.16], hr: [44, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], hd: [22, 0, 0], L: { to: [.02, .02, .60] }, R: { to: [.02, .02, .60] }, l: on(.17, .14, 12, 0), r: on(.19, -.26, 24, 26) }, 'io'],
      [.38, { hip: [.03, -.18, -.16], hr: [48, 6, 4], sp: [14, 2, 0], ch: [12, 2, 0], hd: [20, 0, 0], L: { to: [.10, -.10, .58] }, R: { to: [.04, 0, .60] }, l: { at: [.26, .24], y: .10, pitch: 10, yaw: 10 }, r: on(.14, -.20, 24, 34) }, 'io'],
      [.58, { hip: [-.03, -.18, -.16], hr: [50, -4, -4], sp: [14, 0, 0], ch: [12, 0, 0], hd: [18, 0, 0], L: { to: [.04, 0, .60] }, R: { to: [.14, -.12, .56] }, l: on(.12, .10, 12, 20), r: { at: [.28, .02], y: .10, pitch: 14, yaw: 14 } }, 'io'],
      [.80, { hip: [.04, -.20, -.18], hr: [54, 10, 10], sp: [16, 4, 2], ch: [12, 4, 2], hd: [14, 6, 0], L: { to: [.30, -.10, .50] }, R: { to: [.20, -.10, .54] }, l: { at: [.30, .10], y: .12, pitch: 20, yaw: 10 }, r: on(.12, -.06, 20, 40) }, 'io'],
      [1, { hip: [.10, -.18, -.18], hr: [46, 18, 24], sp: [14, 6, 6], ch: [10, 6, 6], hd: [4, 10, 4], L: { to: [.50, .10, .40] }, R: { to: [.34, .06, .50] }, l: { at: [.30, -.02], y: .22, pitch: 40, yaw: 10 }, r: on(.10, -.04, 20, 56) }, 'io']] },
  },
  table: {
    mt_under: { ...heavy, limb: 'footR', place: 'low', low: true, windup: .20, reach: 1.15, arc: 1.6, damage: 27, push: 4.5, lift: 3.4, stun: 1.7, safe: true, dust: .3 },
    mt_switch: { ...heavy, limb: 'footR', place: 'mid', mirror: true, windup: .23, reach: 1.40, arc: 1.4, damage: 25, push: 7.5, lift: 2.8, dust: .25 },
    mt_round_foot: { ...heavy, effect: 'fling', limb: 'hold', place: 'high', windup: .17, active: .56, recover: .32, free: .62, reach: 1.00, arc: 1.4, damage: 26, push: 8.5, lift: 2.6, stun: 1.6, safe: true, big: 'mt_round', carry: lead, fist: .2, dust: .2 },
  },
  set: { both_palms: 'mt_switch', counter: 'mt_under', over: 'mt_round_foot' },
  moves: [['Change of feet', 'every second end of a string: a hop, and the other leg to the ribs', ['mt_switch']], ['Under the standing leg', 'after a parry, every second time: the arm to his hip, the shin the other way', ['mt_under']], ['Led round', 'on the beat, every second time: by the neck, once past his own foot, and gone', ['mt_round_foot']]],
};

// ================================================================ Karate
const karate = {
  clips: {
    // the hook kick: the leg goes out past them on the wrong side, and the heel comes back
    ka_hook: { keys: [[0, {}],
      [.40, { hip: [.09, -.13, .10], hr: [-2, 20, -14], sp: [4, 4, 4], ch: [4, 4, 4], hd: [-3, -22, 4], fin: .08, L: { to: [-.12, .06, .60] }, R: { to: [-.16, -.06, .44] }, l: on(.12, .58, 40, 12), r: [70, 20, 0, 124] }, 'io'],
      [.74, { hip: [.14, -.08, .14], hr: [-8, 108, -40], sp: [6, 6, 12], ch: [4, 4, 12], hd: [2, -90, 12], fin: .20, L: { to: [-.10, .04, .56] }, R: { to: [.10, -.36, .24] }, l: on(.12, .58, 104, 18), r: [46, 66, 0, 18] }, 'lin'],
      [1, { hip: [.15, -.06, .15], hr: [-8, 80, -46], sp: [6, 4, 14], ch: [4, 2, 14], hd: [2, -64, 14], fin: .30, L: { to: [.02, .00, .56] }, R: { to: [.22, -.42, .10] }, l: on(.12, .58, 90, 22), r: [14, 78, 0, 14] }, 'whip'],
      [1.6, { hip: [.13, -.08, .13], hr: [-6, 46, -36], sp: [6, 0, 10], ch: [4, -2, 10], hd: [2, -28, 10], fin: .18, L: { to: [.10, -.04, .56] }, R: { to: [.20, -.42, .06] }, l: on(.12, .58, 70, 16), r: [10, 70, 0, 78] }, 'out'],
      [2.3, { hip: [.07, -.13, .09], hr: [0, 0, -10], hd: [-3, 2, 2], l: on(.12, .58, 34, 6), r: [40, 24, 0, 96] }, 'io'], [2.75, { r: on(.16, -.40, 42, 16, .06) }, 'io'], [3, {}]] },
    // the folding screen: one step past them, his leg stands behind both of theirs, and the forearm across the chest closes it
    ka_screen: { keys: [[0, {}],
      [.46, { hip: [.00, -.13, .24], hr: [6, -16, 0], sp: [2, 0, 0], ch: [2, -4, 0], hd: [-4, 18, 0], L: { to: [-.08, .06, .84] }, R: { to: [-.10, -.10, .44] }, l: on(.12, .58, 16, 8), r: { at: [.22, .24], y: .10, pitch: 10, yaw: 10 } }, 'out'],
      [1, { hip: [.12, -.13, .42], hr: [0, 14, -4], sp: [2, 8, 0], ch: [2, 10, 0], hd: [-2, -26, 0], fin: .16, L: { to: [.04, -.04, .60] }, R: { to: [-.18, .12, .82] }, l: on(.12, .58, 30, 40), r: { at: [.15, .80], pitch: 0, yaw: 2 } }, 'whip'],
      [1.9, { hip: [.10, -.27, .44], hr: [30, 34, -6], sp: [12, 12, 0], ch: [10, 14, 0], hd: [-26, -40, 0], fin: .10, L: { to: [.22, -.40, .30] }, R: { to: [-.50, -.50, .68] }, l: on(.12, .58, 40, 46), r: { at: [.15, .80], pitch: 0, yaw: -4 } }, 'out'],
      [2.5, { hip: [.05, -.20, .18], hr: [6, -4, 0], hd: [-8, 6, 0], l: on(.12, .58, 20, 10), r: { at: [.24, .24], y: .10, pitch: 16, yaw: 24 } }, 'io'], [3, {}]] },
    // under it: down on one knee below their arm, the left forearm like a roof, the fist straight up the middle
    ka_under: { keys: [[0, { L: { to: [-.14, .24, .50] }, R: { to: [.10, -.52, .12] } }],
      [.46, { hip: [.00, -.40, .10], hr: [10, -48, 0], sp: [6, -4, 0], ch: [4, -6, 0], hd: [-14, 50, 0], L: { to: [-.26, .56, .42] }, R: { to: [.12, -.54, .06] }, l: on(.12, .58, 4, 0), r: on(.16, -.44, 22, 44) }, 'out'],
      [1, { hip: [.00, -.50, .20], hr: [8, 14, 0], sp: [4, 10, 0], ch: [2, 14, 0], hd: [-12, -34, 0], fin: .2, L: { to: [-.24, .62, .34] }, R: { to: [-.16, .16, .98], w: [0, 0, 0] }, l: on(.12, .58, 8, 0), r: on(.16, -.44, 10, 62) }, 'whip'],
      [1.9, { hip: [.00, -.50, .21], hr: [10, 18, 0], sp: [5, 12, 0], ch: [3, 16, 0], hd: [-14, -38, 0], fin: .12, L: { to: [-.24, .60, .34] }, R: { to: [-.18, .16, 1.00], w: [0, 0, 0] }, l: on(.12, .58, 8, 0), r: on(.16, -.44, 8, 62) }, 'out'], [3, {}]] },
  },
  table: {
    ka_hook: { ...heavy, limb: 'footR', place: 'high', windup: .25, active: .10, recover: .36, free: .12, reach: 1.36, arc: 1.6, damage: 23, push: 9, lift: 2.6, stun: 1.35, dust: .25 },
    ka_screen: { ...heavy, limb: 'hold', place: 'high', windup: .22, active: .12, recover: .34, free: .13, reach: 1.25, damage: 25, push: 3, lift: 2.4, stun: 1.7, dust: .2 },
    ka_under: { ...heavy, limb: 'handR', place: 'mid', windup: .16, recover: .30, free: .10, reach: 1.40, arc: 1.4, damage: 22, push: 8.5, lift: 2.2, stun: 1.6, safe: true },
  },
  set: { both_palms: 'ka_hook', over: 'ka_screen', counter: 'ka_under' },
  moves: [['Hook kick', 'every second end of a string: past them, and the heel comes back', ['ka_hook']], ['Folding screen', 'on the beat, every second time: a leg behind them, an arm across', ['ka_screen']], ['Under the arm', 'after a parry, every second time: on one knee, straight up the middle', ['ka_under']]],
};

// ================================================================ Wing Chun
const man = { to: [-.29, .0, .72], w: [15, 5, 15] }, wu = { to: [-.34, -.06, .40], w: [-5, 45, -20] };
const wingchun = {
  clips: {
    // the wing: his elbow rises and their arm runs down along it; the other hand takes the wrist, and the edge of the first hand goes back to the neck
    wc_wing: { keys: [[0, { hr: [0, 18, 0], sp: [2, 4, 0], ch: [3, 6, 0], hd: [-2, -26, 0], L: wu, R: { to: [-.42, .20, .50], w: [50, 0, 0] } }],
      [.46, { hip: [.02, -.13, -.03], hr: [2, 34, 0], sp: [2, 8, 0], ch: [3, 12, 0], hd: [-4, -50, 0], L: { to: [-.30, .02, .64], w: [10, 20, 0] }, R: { to: [-.70, .16, .34], w: [20, 0, 0] }, l: on(.11, .335, 6, 4), r: on(.12, .005, -10, 14) }, 'out'],
      [1, { hip: [-.01, -.14, .07], hr: [4, -26, 0], sp: [2, -8, 0], ch: [2, -12, 0], hd: [-4, 42, 0], fin: .16, L: { to: [-.12, -.42, .34], w: [0, 0, 0] }, R: { to: [-.04, .17, .96], w: [-10, -90, 0] }, l: on(.11, .335, -20, 6), r: on(.12, .005, 28, 10) }, 'whip'],
      [1.9, { hip: [-.01, -.14, .07], hr: [4, -36, 0], sp: [2, -10, 0], ch: [2, -14, 0], hd: [-4, 54, 0], fin: .08, L: { to: [-.08, -.46, .26], w: [0, 0, 0] }, R: { to: [.14, .15, .94], w: [-10, -90, 0] }, l: on(.11, .335, -26, 6), r: on(.12, .005, 34, 8) }, 'out'], [3, {}]] },
    // the circling step: the foot draws a small half circle on the ground until it hooks behind the heel, and then both palms push
    wc_circle: { keys: [[0, {}],
      [.34, { hip: [-.05, -.15, .00], hr: [2, 6, 0], sp: [2, 0, 0], ch: [2, 0, 0], hd: [-4, -6, 0], L: man, R: { to: [-.30, -.02, .60], w: PALM }, l: { at: [.11, .20], yaw: 0 }, r: { at: [.32, .14], y: .07, pitch: 6, yaw: 16 } }, 'out'],
      [.70, { hip: [-.05, -.17, .06], hr: [4, 4, 0], sp: [2, 0, 0], ch: [2, 0, 0], hd: [-6, -4, 0], L: { to: [-.28, -.04, .52], w: PALM }, R: { to: [-.28, -.04, .50], w: PALM }, l: { at: [.11, .20], pitch: 4, yaw: 2 }, r: { at: [.26, .60], y: .07, pitch: 4, yaw: -14 } }, 'lin'],
      [1, { hip: [-.02, -.11, .30], hr: [13, 0, 0], sp: [6, 0, 0], ch: [5, 0, 0], hd: [-20, 0, 0], fin: .22, L: { to: [-.26, .06, .98], w: PALM }, R: { to: [-.26, .02, .98], w: PALM }, l: on(.11, .335, 4, 30), r: { at: [.02, .60], pitch: 2, yaw: -34 } }, 'whip'],
      [1.8, { hip: [-.03, -.12, .30], hr: [17, 0, 0], sp: [7, 0, 0], ch: [6, 0, 0], hd: [-24, 0, 0], fin: .12, L: { to: [-.26, .02, 1.02], w: PALM }, R: { to: [-.26, -.02, 1.02], w: PALM }, l: on(.11, .335, 4, 32), r: { at: [.02, .60], pitch: 2, yaw: -34 } }, 'out'],
      [2.4, { hip: [-.03, -.12, .08], hr: [2, 0, 0], L: man, R: wu, l: on(.11, .335, 0, 6), r: { at: [.18, .22], y: .08, pitch: 12, yaw: 0 } }, 'io'], [3, {}]] },
  },
  table: {
    wc_wing: { ...heavy, limb: 'handR', place: 'high', windup: .15, active: .08, recover: .28, free: .10, reach: 1.24, arc: 1.4, damage: 23, push: 7.5, lift: 2.2, stun: 1.5, safe: true, fist: -.9 },
    wc_circle: { ...heavy, limb: 'hands', place: 'mid', windup: .20, recover: .30, reach: 1.20, damage: 21, push: 8, lift: 2.6, stun: 1.4, dust: .2, fist: -1 },
  },
  set: { counter: 'wc_wing', both_palms: 'wc_circle' },
  moves: [['The wing', 'after a parry, every second time: their arm runs down his elbow, the edge of the hand goes back', ['wc_wing']], ['Circling step', 'every second end of a string: a foot behind the heel, both palms', ['wc_circle']]],
};

// ================================================================ Wrestling
const wrestling = {
  clips: {
    // the ankle: one hand on the neck so that all their weight stands on that foot, the other hand takes the foot away
    wr_pick: { keys: [[0, {}],
      [.46, { hip: [-.03, -.32, .04], hr: [36, -16, 0], sp: [12, 0, 0], ch: [8, -2, 0], hd: [-46, 16, 0], L: { to: [-.10, .16, .80], w: [-40, 0, 0] }, R: { to: [.04, -.46, .50], w: [-30, 0, 0] }, l: { at: [.20, .24], yaw: 10 }, r: { at: [.23, -.22], pitch: 34, yaw: 22 } }, 'out'],
      [1, { hip: [.12, -.50, .06], hr: [50, 12, 0], sp: [16, 6, 0], ch: [12, 8, 0], hd: [-52, -20, 0], fin: .06, L: { to: [-.06, .10, .78], w: [-50, 0, 0] }, R: { to: [-.12, -.80, .72], w: [-20, 0, 0] }, l: { at: [.20, .24], yaw: 14 }, r: { at: [.20, -.22], pitch: 64, yaw: 10 } }, 'whip'],
      [1.9, { hip: [.00, -.28, .10], hr: [22, 4, 0], sp: [8, 2, 0], ch: [6, 2, 0], hd: [-30, -4, 0], L: { to: [-.02, -.10, .96], w: [-40, 0, 0] }, R: { to: [-.04, -.06, .60], w: [-20, 0, 0] }, l: { at: [.20, .24], yaw: 12 }, r: { at: [.21, -.22], pitch: 40, yaw: 18 } }, 'out'], [3, {}]] },
    // past him: he takes the arm that struck, pulls it by, and his front leg is already where they want to step
    wr_past: { keys: [[0, { L: { to: [-.14, .10, .74] }, R: { to: [-.20, .02, .70] } }],
      [.46, { hip: [.03, -.24, .00], hr: [18, 6, 0], sp: [8, 4, 0], ch: [6, 4, 0], hd: [-24, -12, 0], L: { to: [-.16, .06, .84], w: [-20, 0, 0] }, R: { to: [-.22, .00, .80], w: [-20, 0, 0] }, l: { at: [.16, .36], y: .10, pitch: 6, yaw: 0 }, r: { at: [.23, -.22], pitch: 18, yaw: 30 } }, 'out'],
      [1, { hip: [.06, -.32, .02], hr: [20, -44, 4], sp: [10, -10, 0], ch: [6, -12, 0], hd: [-24, 40, 0], fin: .12, L: { to: [-.52, -.14, .62], w: [-20, 0, 0] }, R: { to: [.22, -.30, .36], w: [-20, 0, 0] }, l: { at: [-.04, .60], pitch: -4, yaw: -30 }, r: { at: [.23, -.22], pitch: 6, yaw: 44 } }, 'whip'],
      [1.9, { hip: [.07, -.36, -.02], hr: [28, -66, 4], sp: [12, -14, 0], ch: [8, -16, 0], hd: [-28, 58, 0], L: { to: [-.66, -.40, .40], w: [-20, 0, 0] }, R: { to: [.36, -.50, .06], w: [-20, 0, 0] }, l: { at: [-.04, .60], pitch: 0, yaw: -36 }, r: { at: [.23, -.22], pitch: 2, yaw: 54 } }, 'out'],
      [2.5, { hip: [.02, -.27, .00], hr: [24, -24, 0], hd: [-32, 14, 0], l: { at: [.12, .38], y: .10, pitch: 4, yaw: -4 }, r: { at: [.23, -.22], pitch: 16, yaw: 36 } }, 'io'], [3, {}]] },
  },
  table: {
    wr_pick: { ...heavy, limb: 'hold', place: 'low', low: true, windup: .20, active: .12, recover: .30, reach: 1.15, damage: 14, push: 2.5, lift: 2.2, stun: 1.4, fist: .3 },
    wr_past: { ...heavy, limb: 'hold', place: 'mid', windup: .16, active: .12, recover: .30, free: .12, reach: 1.15, arc: 1.6, damage: 25, push: 7, lift: 2.8, stun: 1.6, safe: true, fist: .4, dust: .3 },
  },
  set: { step_palm: 'wr_pick', counter: 'wr_past' },
  moves: [['Ankle', 'from a step away, every second time: the neck down, the foot up', ['wr_pick']], ['Past him', 'after a parry, every second time: the arm goes by, the leg stays', ['wr_past']]],
};

export default { street, boxing, muaythai, karate, wingchun, wrestling };
