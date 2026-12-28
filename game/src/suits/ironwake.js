// Ironwake: a rescue frame, rust orange on gunmetal, an open cage with hydraulic arms, built to lift trams off people. It does not fly. It leaps: hold jump, let go, and the street feels him land.
// In a fight he takes hold: what he has in his hands is thrown at the next one. He is slow to start and hard to stop.
// Ram (Z): he tears cover loose, a crate if one stands there and a slab of the paving if not, and runs with it before him. It takes shots, whoever is in the way goes down, and with strike or Z he throws it. It breaks on a wall, or after four hits.
import { clamp } from '../engine/math.js';
import { hyp } from './parts/len.js';
const x = k => v => v*k, by = ['halflight'];
const set_ = { l: { at: [.24, .28], yaw: 16 }, r: { at: [.26, -.28], pitch: 4, yaw: 36 } }, drive = { l: { at: [.20, .54], yaw: 8 }, r: { at: [.22, -.52], pitch: 40, yaw: 24 } }, squat = { l: { at: [.32, .14], yaw: 28 }, r: { at: [.34, -.16], pitch: 4, yaw: 38 } }, knee = { l: { at: [.20, .36], yaw: 10 }, r: { at: [.18, -.34], pitch: 62, yaw: 8 } };
const load = { ...drive, hip: [0, -.30, .10], hr: [22, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], hd: [-26, 0, 0], L: { to: [.06, .02, .80], w: [70, 0, 0] }, R: { to: [.06, .02, .80], w: [70, 0, 0] } };

const clips = {
  // the pistons shut: an open palm that does not stop
  iw_press: { keys: [[0, {}],
    [.6, { ...set_, hip: [-.03, -.24, -.12], hr: [4, -44, 0], sp: [2, -10, 0], ch: [-2, -12, 0], hd: [-6, 54, 0], L: { to: [.10, -.06, .62] }, R: { to: [.34, -.02, -.24], w: [60, 0, 0] } }, 'out'],
    [1, { ...drive, hip: [.02, -.28, .24], hr: [20, 22, 0], sp: [8, 12, 0], ch: [4, 16, 0], hd: [-26, -40, 0], L: { to: [.36, -.30, .10] }, R: { to: [-.16, .02, 1.06], w: [78, 0, 0] } }, 'in3'],
    [2, { ...drive, hip: [.02, -.27, .27], hr: [22, 26, 0], sp: [8, 14, 0], ch: [4, 18, 0], hd: [-28, -46, 0], L: { to: [.40, -.30, .04] }, R: { to: [-.20, .02, 1.08], w: [78, 0, 0] } }, 'out'], [3, {}]] },
  // a beam swung from the hip
  iw_swing: { keys: [[0, {}],
    [.6, { ...squat, hip: [.04, -.30, -.04], hr: [12, -58, 6], sp: [6, -14, 2], ch: [4, -18, 0], hd: [-10, 70, -4], L: { to: [-.20, -.10, .60] }, R: { to: [.92, -.10, -.36] } }, 'out'],
    [1, { ...squat, hip: [-.02, -.28, .10], hr: [12, 22, -4], sp: [6, 14, -2], ch: [4, 20, 0], hd: [-12, -34, 2], L: { to: [.50, -.24, -.06] }, R: { to: [.10, .02, 1.02] } }, 'in3'],
    [2, { ...squat, hip: [-.06, -.28, .08], hr: [12, 60, -8], sp: [6, 20, -4], ch: [4, 24, 0], hd: [-10, -70, 6], L: { to: [.62, -.16, -.30] }, R: { to: [-.80, .04, .50] } }, 'out'], [3, {}]] },
  // the claw round a leg, and it is not theirs any more
  iw_uproot: { keys: [[0, {}],
    [.55, { ...squat, hip: [0, -.50, .06], hr: [44, -10, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-44, 10, 0], L: { to: [.10, -.20, .60] }, R: { to: [.10, -.70, .60] } }, 'out'],
    [1, { ...squat, hip: [0, -.40, .02], hr: [36, 6, 0], sp: [12, 4, 0], ch: [6, 6, 0], hd: [-38, -8, 0], L: { to: [.20, -.10, .56] }, R: { to: [-.10, -.66, .84] } }, 'in'],
    [1.7, { ...squat, hip: [0, -.12, -.12], hr: [-12, 10, 0], sp: [-8, 6, 0], ch: [-10, 8, 0], hd: [6, -14, 0], L: { to: [.30, .0, .40] }, R: { to: [.16, .50, .60] } }, 'out'], [3, {}]] },
  // somebody behind: the whole frame turns
  iw_heave_back: { keys: [[0, {}],
    [.5, { ...set_, hip: [0, -.20, .08], hr: [16, 24, 0], sp: [8, 10, 0], ch: [6, 12, 0], hd: [-14, -34, 0], L: { to: [.0, -.10, .60] }, R: { to: [-.50, .0, .50] } }, 'out'],
    [1, { ...set_, hip: [0, -.28, -.22], hr: [0, -40, 6], sp: [-6, -14, 2], ch: [-8, -18, 0], hd: [6, -60, 0], L: { to: [-.30, -.10, .50] }, R: { to: [.74, -.16, -.62] } }, 'in3'],
    [2, { ...set_, hip: [0, -.28, -.24], hr: [-2, -48, 8], sp: [-8, -16, 2], ch: [-10, -20, 0], hd: [8, -62, 0], L: { to: [-.26, -.12, .48] }, R: { to: [.96, -.10, -.36] } }, 'out'], [3, {}]] },
  // three metres: one long stride, the piston does the rest
  iw_piston: { keys: [[0, {}],
    [.55, { hip: [0, -.26, .04], hr: [26, -40, 0], sp: [8, -10, 0], ch: [4, -12, 0], hd: [-28, 52, 0], L: { to: [.0, .04, .84] }, R: { to: [.30, -.20, -.40] }, l: { at: [.16, .50], y: .10, pitch: -16 }, r: { at: [.20, -.50], pitch: 56, yaw: 18 } }, 'out'],
    [1, { ...drive, hip: [.03, -.36, .30], hr: [26, 28, 0], sp: [10, 14, 0], ch: [6, 18, 0], hd: [-34, -50, 0], L: { to: [.40, -.26, -.24] }, R: { to: [-.22, .02, 1.10] } }, 'in3'],
    [2, { ...drive, hip: [.03, -.35, .32], hr: [28, 32, 0], sp: [10, 14, 0], ch: [6, 20, 0], hd: [-36, -54, 0], L: { to: [.44, -.24, -.30] }, R: { to: [-.26, .0, 1.08] } }, 'out'], [3, {}]] },
  // from far: a leap, both feet and the frame behind them
  iw_bound: { keys: [[0, {}],
    [.24, { ...squat, hip: [0, -.52, .02], hr: [44, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-46, 0, 0], L: [-50, 26, 0, 30], R: [-50, 26, 0, 30] }, 'out'],
    [.72, { hip: [0, .02, 0], hr: [4, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-8, 0, 0], L: { to: [.60, .40, .20] }, R: { to: [.60, .40, .20] }, l: [92, 10, 0, 116], r: [90, 10, 0, 118] }, 'io'],
    [1, { hip: [0, -.10, .10], hr: [-30, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], hd: [6, 0, 0], L: { to: [.70, .10, .10] }, R: { to: [.70, .10, .10] }, l: [74, 8, 0, 14], r: [72, 8, 0, 16] }, 'in3'],
    [2, { ...squat, hip: [0, -.46, .06], hr: [34, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-34, 0, 0], L: { to: [.50, -.50, .30] }, R: { to: [.50, -.50, .30] } }, 'out'], [3, {}]] },
  // ending, off the beat: both arms shut like a door of a lock
  iw_clap: { shake: .012, keys: [[0, {}],
    [.64, { ...squat, hip: [0, -.26, -.12], hr: [-4, 0, 0], sp: [-8, 0, 0], ch: [-18, 0, 0], hd: [10, 0, 0], L: { to: [1.0, .10, .10] }, R: { to: [1.0, .10, .10] } }, 'out'],
    [1, { ...drive, hip: [0, -.32, .24], hr: [20, 0, 0], sp: [10, 0, 0], ch: [10, 0, 0], hd: [-24, 0, 0], L: { to: [-.26, .04, .96] }, R: { to: [-.26, .0, .96] } }, 'in3'],
    [2, { ...drive, hip: [0, -.34, .24], hr: [24, 0, 0], sp: [12, 0, 0], ch: [12, 0, 0], hd: [-28, 0, 0], L: { to: [-.20, -.08, .94] }, R: { to: [-.20, -.12, .94] } }, 'out'], [3, {}]] },
  // ending, on the beat: up over his head with both arms, and at the next one
  iw_hurl: { keys: [[0, {}],
    [.40, { ...squat, hip: [0, -.40, .12], hr: [34, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], hd: [-34, 0, 0], L: { to: [-.02, -.24, .90] }, R: { to: [-.02, -.28, .90] } }, 'out'],
    [.80, { ...squat, hip: [0, -.14, -.12], hr: [-16, 0, 0], sp: [-10, 0, 0], ch: [-16, 0, 0], hd: [18, 0, 0], L: { to: [.10, .96, -.04] }, R: { to: [.10, .96, -.04] } }, 'io'],
    [1, { ...drive, hip: [0, -.22, .20], hr: [22, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hd: [-22, 0, 0], L: { to: [.06, .44, .92] }, R: { to: [.06, .44, .92] } }, 'in'],
    [2, { ...drive, hip: [0, -.28, .24], hr: [40, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], hd: [-36, 0, 0], L: { to: [.08, -.20, .92] }, R: { to: [.08, -.20, .92] } }, 'out'], [3, {}]] },
  // held back: knees, pistons, sky
  iw_jack: { keys: [[0, {}],
    [.64, { ...squat, hip: [0, -.58, .04], hr: [40, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-46, 0, 0], L: { to: [.06, -.62, .66] }, R: { to: [.06, -.66, .64] } }, 'out'],
    [1, { ...squat, hip: [0, .0, .02], hr: [-10, 0, 0], sp: [-10, 0, 0], ch: [-16, 0, 0], hd: [-6, 0, 0], L: { to: [.04, .90, .46], w: [-40, 0, 0] }, R: { to: [.04, .90, .46], w: [-40, 0, 0] } }, 'in3'], [2, { ...squat, hip: [0, .01, -.02], hr: [-14, 0, 0], sp: [-12, 0, 0], ch: [-18, 0, 0], hd: [-4, 0, 0], L: { to: [.10, .99, .16] }, R: { to: [.10, .99, .16] } }, 'out'], [3, {}]] },
  // after a parry: he has their arm, and uses them to clear the room
  iw_sling: { keys: [[0, { L: { to: [.0, .16, .74] }, R: { to: [-.16, .10, .78] } }],
    [.4, { ...squat, hip: [0, -.30, -.04], hr: [6, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], hd: [-8, 0, 0], spin: [0, 40, 0], L: { to: [-.08, .0, .92] }, R: { to: [-.12, -.04, .92] } }, 'out'],
    [1, { ...squat, hip: [0, -.30, -.16], hr: [-16, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], hd: [8, 0, 0], spin: [0, 400, 0], L: { to: [-.04, .04, 1.02] }, R: { to: [-.08, .0, 1.02] } }, 'io'], [2, { ...squat, hip: [0, -.26, .06], hr: [8, 0, 0], sp: [4, 10, 0], ch: [2, 12, 0], hd: [-8, -20, 0], spin: [0, 660, 0], L: { to: [.30, .06, .90] }, R: { to: [-.20, .02, .96] } }, 'out'], [3, { spin: [0, 720, 0] }]] },
  // somebody on the floor: one claw round the middle, the weight of the frame, gently
  iw_hold: { keys: [[0, {}], [.5, { ...squat, hip: [0, -.20, .04], hr: [28, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], hd: [-6, 0, 0], L: { to: [.40, -.20, .40] }, R: { to: [.10, .10, .60] } }, 'out'],
    [1, { ...knee, hip: [0, -.50, .06], hr: [46, 6, 0], sp: [14, 2, 0], ch: [10, 4, 0], hd: [-16, -8, 0], L: { to: [.40, -.62, .20] }, R: { to: [-.16, -.70, .70], w: [76, 0, 0] } }, 'in3'], [2.2, { ...knee, hip: [0, -.51, .06], hr: [48, 6, 0], sp: [14, 2, 0], ch: [10, 4, 0], hd: [-10, -8, 0], L: { to: [.40, -.62, .20] }, R: { to: [-.16, -.72, .70], w: [76, 0, 0] } }, 'out'], [3, {}]] },
  // out of the air: the frame first
  iw_drop: { shake: .014, keys: [[0, {}], [.66, { hip: [0, .06, 0], hr: [6, 0, 0], sp: [2, 0, 0], ch: [-14, 0, 0], hd: [16, 0, 0], L: { to: [.50, .84, .0] }, R: { to: [.50, .84, .0] }, l: [60, 22, 0, 100], r: [58, 22, 0, 102] }, 'out'], [.92, { hip: [0, 0, 0], hr: [24, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], hd: [12, 0, 0], L: { to: [.20, .60, .50] }, R: { to: [.20, .60, .50] }, l: [30, 16, 0, 60], r: [26, 16, 0, 60] }, 'in'],
    [1, { ...squat, hip: [0, -.62, .02], hr: [60, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], hd: [-44, 0, 0], L: { to: [.16, -.82, .54] }, R: { to: [.16, -.82, .54] } }, 'in3'], [2.2, { ...squat, hip: [0, -.60, .02], hr: [56, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], hd: [-54, 0, 0], L: { to: [.18, -.82, .52] }, R: { to: [.18, -.82, .52] } }, 'out'], [3, {}]] },
  // unseen: picked up like a child, put down asleep
  iw_cradle: { keys: [[0, {}], [.5, { ...set_, hip: [0, -.34, .06], hr: [26, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], hd: [-28, 0, 0], L: { to: [.20, -.10, .70] }, R: { to: [.22, -.20, .70] } }, 'out'],
    [1, { ...squat, hip: [0, -.08, -.06], hr: [-6, 0, 0], sp: [-2, 0, 0], ch: [0, 0, 0], hd: [14, 6, 0], L: { to: [-.46, .06, .62] }, R: { to: [-.44, -.04, .64] } }, 'in'], [1.95, { ...squat, hip: [0, -.22, -.10], hr: [2, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [12, 6, 0], L: { to: [-.46, -.04, .60] }, R: { to: [-.44, -.14, .62] } }, 'io'],
    [2.55, { ...knee, hip: [0, -.50, .04], hr: [44, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], hd: [-4, 0, 0], L: { to: [-.08, -.64, .74] }, R: { to: [-.12, -.62, .70] } }, 'io'], [3, {}]] },
  // the ram: down, torn loose, carried, thrown
  iw_ram: { shake: .006, keys: [[0, {}], [.45, { ...squat, hip: [0, -.62, .06], hr: [58, 0, 0], sp: [16, 0, 0], ch: [8, 0, 0], hd: [-46, 0, 0], L: { to: [.12, -.84, .52] }, R: { to: [.12, -.84, .52] } }, 'out'], [1, load, 'in'], [2, { ...load, hip: [0, -.33, .12] }, 'io'], [2.25, { ...drive, hip: [0, -.26, -.12], hr: [-8, 0, 0], sp: [-6, 0, 0], ch: [-10, 0, 0], hd: [6, 0, 0], L: { to: [.10, .20, .50], w: [70, 0, 0] }, R: { to: [.10, .20, .50], w: [70, 0, 0] } }, 'out'], [2.5, { ...drive, hip: [0, -.30, .28], hr: [28, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], hd: [-30, 0, 0], L: { to: [.04, .10, 1.06], w: [78, 0, 0] }, R: { to: [.04, .10, 1.06], w: [78, 0, 0] } }, 'in3'], [3, {}]] },
};
const m = (o, q) => ({ by, active: .08, arc: 1.3, lift: 0, ...o, ...q }), light = { kind: 'light', effect: 'stagger', windup: .17, recover: .34, free: .11, reach: 1.40, damage: 16, push: 6, stun: .8 }, heavy = { kind: 'heavy', effect: 'down', windup: .26, recover: .44, free: .175, reach: 1.45, damage: 28, push: 9, lift: 3, stun: 1.6, arc: 1.5 };

export default async X => {
  const { W, H, C, M } = X, D = await X.part('draw'), areas = await X.part('areas'), solid = W.city.solid; let on = false, act = null, last = null, fall = 0;
  const aside = (h, a, r, front, blow) => areas.hit(h.p, r, (e, d, ux, uz) => { if (e !== a.target && ux*Math.sin(h.yaw)+uz*Math.cos(h.yaw) > front && C.strike(h, e, { move: 'iw_sideways', quiet: true, ...blow }, ux, uz)) C.count(H); });
  const moves = {
    iw_press: m(light, { limb: 'handR', push: 7.5 }), iw_press_off: m(light, { limb: 'handR', clip: 'iw_press', mirror: true, push: 7.5 }), iw_swing: m(light, { limb: 'handR', windup: .215, active: .10, damage: 17, reach: 1.6, arc: 2, push: 7, at: (h, a) => aside(h, a, 1.9, .1, { damage: 11, push: 6, lift: 0, stun: .7, kind: 'light', effect: 'stagger' }) }),
    iw_uproot: m(light, { limb: 'handR', effect: 'launch', windup: .205, damage: 14, push: 1, lift: 4.4, stun: 1.2, reach: 1.25, place: 'low' }), iw_heave_back: m(light, { limb: 'handR', back: true, windup: .145, damage: 15, push: 7, reach: 1.4, arc: 1.5 }), iw_piston: m(light, { limb: 'handR', windup: .23, damage: 19, push: 9, stun: 1, reach: 1.4 }),
    iw_bound: m(light, { limb: 'feet', leap: 1, effect: 'down', windup: .40, recover: .36, free: .125, damage: 20, push: 8, lift: 2.4, stun: 1.3, reach: 1.35, at: h => { areas.ring(h.p, { r: 3, secs: .35, high: .5 }); h.shake?.(.35, [0, -1, 0]); } }),
    iw_clap: m(heavy, { limb: 'hands', damage: 30, push: 11, reach: 1.5, arc: 1.8, at: h => { const dx = Math.sin(h.yaw), dz = Math.cos(h.yaw); areas.ring([h.p[0]+dx, h.p[1], h.p[2]+dz], { r: 3.4, secs: .35, high: .8 }); } }), iw_hurl: m(heavy, { limb: 'hold', kind: 'throw', effect: 'fling', safe: true, windup: .36, active: .12, damage: 30, push: 17, lift: 3.6, stun: 1.8, reach: 1.25 }), iw_jack: m(heavy, { limb: 'hands', effect: 'launch', windup: .24, free: .11, damage: 20, push: .8, lift: 9, rise: 5, stun: 1.5, reach: 1.3 }),
    iw_sling: m(heavy, { limb: 'hold', kind: 'throw', effect: 'fling', safe: true, windup: .26, active: .14, damage: 28, push: 15, lift: 2.8, stun: 1.8, reach: 1.35, arc: 1.7, at: (h, a) => aside(h, a, 2.5, -2, { damage: 14, push: 7, lift: 2, stun: 1.1, kind: 'heavy', effect: 'down' }) }),
    iw_hold: m(heavy, { limb: 'handR', effect: 'pin', safe: true, low: true, windup: .24, damage: 30, push: 0, lift: 0, reach: 1.25, arc: 3.2 }), iw_drop: m(heavy, { drop: true, safe: true, windup: .19, active: .14, recover: .54, free: .36, reach: 6.8, arc: 3.2, damage: 32, push: 9, lift: 5, stun: 1.8 }),
    iw_cradle: { by, windup: .58, active: .66, recover: .38, free: .6, reach: 1, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .66, safe: true, loud: 0, how: 'behind' },
  };
  // landing: the street feels it. Height decides how far
  W.on('land', e => { if (!on || e.slam || !((e.speed ?? 0) > 11)) return; const k = clamp((fall-H.p[1])/22); if (k < .12) return; const r = 2.8+3*k; areas.ring(H.p, { r, secs: .5, high: .5+.6*k, width: .07 }); H.shake?.(.25+.45*k, [0, -1, 0]); W.emit('quake', { p: [H.p[0], H.p[1], H.p[2]], r }); areas.push(H.p, r, { move: 'iw_drop', damage: 8+16*k, push: 5+3*k, lift: 2+2*k, stun: 1.1, kind: 'heavy', effect: 'down' }, { quiet: true }); });

  // ---- the ram. mode 1 torn loose, 2 carried, 4 swung back, 3 in the air. One slab with a broken edge, made once; a crate of the city is used instead when he stands before one
  const R = { t: 0, mode: 0, hp: 0, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, up: 0, spin: 0, seen: [], hot: 0, crate: null }, model = new Float32Array(16), LOOK = { pal: new Float32Array(32), glow: new Float32Array(32) }; let slab = null;
  { const pal = [[.105, .102, .098, .95], [.050, .047, .045, .97], [.22, .105, .04, .6]]; pal.forEach((c, i) => LOOK.pal.set(c, i*4)); LOOK.glow[11] = .7; }
  const build = () => { const g = { p: [], n: [], m: [], i: [] }, edge = [[-1.15, -.62], [-.9, .58], [-.42, .70], [.10, .60], [.62, .74], [1.12, .46], [1.18, -.50], [.60, -.70], [-.35, -.64]], face = (pts, mat) => { const [a, b, c] = pts, u = b.map((v, i) => v-a[i]), v = c.map((q, i) => q-a[i]), n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], l = Math.hypot(...n) || 1, o = g.p.length/3; for (const p of pts) { g.p.push(...p); g.n.push(n[0]/l, n[1]/l, n[2]/l); g.m.push(mat); } for (let i = 1; i < pts.length-1; i++) g.i.push(o, o+i, o+i+1); };
    const f = edge.map(p => [p[0], p[1], .11]), b = edge.map(p => [p[0]*1.04, p[1]*1.04, -.09]); face([...f].reverse(), 0); face(b, 1); for (let i = 0; i < f.length; i++) { const j = (i+1)%f.length; face([b[i], f[i], f[j], b[j]], 1); } for (const s of [-.5, .5]) { const w = .035, z = .13; face([[s-w, .52, z], [s+w, .52, z], [s+w, -.52, z], [s-w, -.52, z]], 2); } return D.mesh(g); };
  const front = a => { const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], l = hyp(dx, dz) || 1; return (dx*Math.sin(H.yaw)+dz*Math.cos(H.yaw))/l; }, at = [0, 0, 0], dir = [0, 0, 0], NEAR = { high: 1.6 };
  const crash = () => { if (!R.mode) return; const p = [R.p[0], R.p[1], R.p[2]], v = [R.v[0], R.v[1], R.v[2]]; if (R.crate) { W.city.crate.drop?.(R.crate, p, v); R.crate = null; } W.emit('crate', { p, v }); W.emit('noise', { p, loud: 18, kind: 'crate' }); areas.ring([p[0], H.p[1], p[2]], { r: 2.6, secs: .35, high: .7 }); H.shake?.(.3, [0, -1, 0]); R.mode = 0; if (H.act === act && act) { act.free = true; act.phase = Math.max(act.phase, 2.5); } };
  const bowl = (e, d, ux, uz) => { if (R.seen.includes(e)) return; const dx = e.p[0]-R.p[0], dz = e.p[2]-R.p[2], s = Math.sin(R.yaw), c = Math.cos(R.yaw); if (Math.abs(dx*c-dz*s) > 1.45 || Math.abs(dx*s+dz*c) > 1.0) return; R.seen.push(e); const thrown = R.mode === 3; if (C.strike(H, e, { move: 'iw_ram', damage: thrown ? 30 : 17, push: thrown ? 13 : 10, lift: 3.4, stun: 1.5, kind: 'heavy', effect: 'down' }, s*.8+ux*.2, c*.8+uz*.2)) { C.count(H); H.shake?.(.22, [-s, 0, -c]); } if (--R.hp <= 0) R.hot = 1; };
  const hurl = () => { if (R.mode !== 2) return; R.mode = 4; R.t = 0; act.phase = 2; X.sound('servo', { p: H.p, gain: .7, rate: 1.2 }); };
  const ability = { name: 'Ram', cost: 14, wait: 8, on: false, use: h => { if (!h.grounded || h.state === 'slide' || C.crate) return false; act = h.act = { name: 'iw_ram', clip: 'iw_ram', phase: 0, still: true }; ability.on = true; R.mode = 1; R.t = 0; R.hp = 4; R.hot = 0; R.seen.length = 0; R.up = 0; R.yaw = h.yaw; R.v.fill(0); R.crate = W.city.crate?.take?.(h.p, h.yaw, 1.9) ?? null; X.sound('servo', { p: h.p, gain: .8, rate: .7 }); X.sound(R.crate ? 'scrape' : 'crack0', { p: h.p, gain: .8, rate: .8, after: .2 }); W.emit('noise', { p: h.p, loud: 14 }); return true; }, again: hurl };
  const stop = () => { ability.on = false; if (H.act === act && act) H.act = null; act = null; if (R.mode && R.mode !== 3) crash(); };
  const ram = dt => {
    R.t += dt; const mine = act && H.act === act && H.hp > 0;
    if (!mine) { if (R.mode && R.mode !== 3) crash(); if (ability.on) stop(); }
    else if (R.mode === 1) { act.phase = Math.min(1, R.t/.46); R.up = clamp((R.t-.2)/.26); const f = Math.exp(-10*dt); H.v[0] *= f; H.v[2] *= f; if (R.t > .2 && R.t-dt <= .2) { W.emit('quake', { p: [H.p[0], H.p[1], H.p[2]], r: 2.2 }); H.shake?.(.25, [0, 1, 0]); } if (R.t >= .46) { R.mode = 2; R.t = 0; } }
    else if (R.mode === 2) { act.phase = 1+Math.min(1, R.t/2.4)*.98; if (M.len > .3) { let d = Math.atan2(M.wish[0], M.wish[1])-H.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); H.yaw += clamp(d, -1.9*dt, 1.9*dt); } const s = Math.min(12.5, 5+R.t*14), k = 1-Math.exp(-9*dt); H.v[0] += (Math.sin(H.yaw)*s-H.v[0])*k; H.v[2] += (Math.cos(H.yaw)*s-H.v[2])*k;
      if (R.t > .12 && W.input.hit('strike')) hurl(); else { dir[0] = Math.sin(H.yaw); dir[1] = 0; dir[2] = Math.cos(H.yaw); at[0] = H.p[0]; at[1] = H.p[1]+1; at[2] = H.p[2]; if (solid.ray(at, dir, 1.55) || R.hot || R.t > 2.4 || !H.grounded && R.t > .3 && H.v[1] < -9) { H.v[0] *= .3; H.v[2] *= .3; crash(); } } }
    else if (R.mode === 4) { act.phase = 2+Math.min(.5, R.t/.26*.5); const f = Math.exp(-8*dt); H.v[0] *= f; H.v[2] *= f; if (R.t > .26) { R.mode = 3; R.t = 0; R.seen.length = 0; R.v[0] = Math.sin(H.yaw)*24; R.v[1] = 1.6; R.v[2] = Math.cos(H.yaw)*24; W.emit('swish', { p: H.p, kind: 'throw' }); H.shake?.(.2, [Math.sin(H.yaw), 0, Math.cos(H.yaw)]); } }
    else { act.phase += dt*1.5; if (act.phase > 2.62) act.free = true; if (act.phase >= 3) { ability.on = false; H.act = null; act = null; } }
    if (R.mode === 1 || R.mode === 2 || R.mode === 4) { const s = Math.sin(H.yaw), c = Math.cos(H.yaw), d = R.mode === 4 ? .95-.4*Math.sin(Math.min(1, R.t/.26)*3.14) : .98; R.yaw = H.yaw; R.p[0] = H.p[0]+s*d; R.p[1] = H.p[1]+.10+.95*R.up; R.p[2] = H.p[2]+c*d; if (R.mode === 2) areas.hit(R.p, 1.7, bowl, NEAR); }
    else if (R.mode === 3) { const l = hyp(R.v[0], R.v[1], R.v[2]) || 1; dir[0] = R.v[0]/l; dir[1] = R.v[1]/l; dir[2] = R.v[2]/l; const q = solid.ray(R.p, dir, l*dt+.4); R.v[1] -= 9*dt; R.spin += dt*2.5; for (let i = 0; i < 3; i++) R.p[i] += R.v[i]*dt; areas.hit(R.p, 1.9, bowl, NEAR); if (q || R.t > 1.6 || R.hot && R.t > .12) crash(); }
    if (R.mode !== 3) R.spin = 0; if (R.mode && R.crate) W.city.crate.move?.(R.crate, R.p, R.yaw, R.spin);
  };
  return {
    // stands with his feet apart; the frame sways a moment after him
    wear: { gait: { idle: (r, t, c, also) => { const b = Math.sin(t*1.3); also('hips', -.02, 0, 0); also('chest', .05+.01*b, 0, 0); also('armL', .08, 0, .20); also('armR', .08, 0, -.20); also('foreL', -.34, 0, 0); also('foreR', -.34, 0, 0); }, walk: (r, t, c, also) => { const s = Math.sin(c.phase*6.2832); also('hips', .03, 0, s*.06); also('chest', .04, s*.10, -s*.04); also('armL', .05, 0, .18); also('armR', .05, 0, -.18); }, run: (r, t, c, also) => { const s = Math.sin(c.phase*6.2832); also('hips', .11, 0, s*.05); also('chest', .05, s*.10, 0); also('head', -.12, 0, 0); also('armL', 0, 0, .18); also('armR', 0, 0, -.18); } }, glide: false, wings: false, thrust: false, parry: .8, frail: .85, noise: 1.5, seen: 1.1, breaks: 1.7, light: [1, .52, .14] },
    tune: {
      ground: { run: x(.88), sprint: x(.90), accel: x(.7), brake: x(.8), turnFast: x(.75) }, jump: { v: x(.96) },
      launch: { from: x(.5), arm: x(.55), full: x(.72), vMin: x(.76), vMax: x(.72), tilt: x(1.7), costMin: x(.35), costMax: x(.4), hang: x(1.6) },
      glide: { minOpen: 1e9, flapCost: 1e9 }, land: { hard: x(1.9), stop: x(.8), ring: x(1.2), keep: .9 }, tether: { range: x(.7), top: x(.75), reel: x(.7), winch: x(1.15), glideAt: 1e9 },
      wall: { v: x(.75), upV: x(.95), time: x(.7), cling: .2, slip: 6 }, dash: { v: x(.82), exit: x(.95), cost: x(1.1) }, ledge: { climb: x(1.1) },
    },
    scale: { all: { windup: 1.2, recover: 1.15, free: 1.12, damage: 1.25, push: 1.4, stun: 1.15 }, crate_hurl: { damage: 1.6, push: 1.5 }, crate_lift: { windup: .8 } },
    moves, clips, ability,
    set: { palm: 'iw_press', palm_off: 'iw_press_off', turn: 'iw_swing', reap: 'iw_uproot', elbow_back: 'iw_heave_back', step_palm: 'iw_piston', leap_knee: 'iw_bound', both_palms: 'iw_clap', over: 'iw_hurl', lift_palm: 'iw_jack', counter: 'iw_sling', pin: 'iw_hold', slam: 'iw_drop', hush_back: 'iw_cradle' },
    // the slab takes what comes from the front
    turns(a, h, r, mv) { if ((R.mode !== 2 && R.mode !== 4) || front(a) < .3) return false; R.hp -= mv?.kind === 'heavy' ? 2 : 1; if (R.hp <= 0) R.hot = 1; W.emit('blocked', { from: a, to: h, p: [R.p[0], R.p[1]+.2, R.p[2]] }); h.shake?.(.14, [-Math.sin(h.yaw), 0, -Math.cos(h.yaw)]); return true; },
    on() { on = true; slab ??= build(); fall = H.p[1]; }, off() { if (ability.on) stop(); if (R.mode) crash(); on = false; },
    update(dt) {
      if (H.v[1] > -2 || H.grounded) fall = H.p[1]; if (ability.on || R.mode) ram(dt);
      const a = H.act; if (a !== last) { last = a; if (moves[a?.move?.name]) X.sound('servo', { p: H.p, gain: .28, rate: a.move.kind === 'light' ? 1.5 : .95 }); } const o = moves[a?.move?.name] ? ((a.left ?? 0) > 0 ? 1 : .15) : ability.on ? .2 : .35; for (let i = 0; i < 4; i++) { const e = X.extra(JAW[i]); e.turn += ((e.open ?? 0)*o-e.turn)*Math.min(1, dt*14); }
    },
    draw(vp) { if (!R.mode || R.crate || !slab) return; const s = Math.sin(R.yaw), c = Math.cos(R.yaw), t = R.mode === 1 ? (1-R.up)*1.35 : R.spin, st = Math.sin(t), ct = Math.cos(t); model[0] = c; model[1] = 0; model[2] = -s; model[3] = 0; model[4] = s*st; model[5] = ct; model[6] = c*st; model[7] = 0; model[8] = s*ct; model[9] = -st; model[10] = c*ct; model[11] = 0; model[12] = R.p[0]; model[13] = R.p[1]; model[14] = R.p[2]; model[15] = 1; D.solid(vp, slab, model, LOOK, 1, R.p); },
    stand: { colours: { 'midnight suit': [.085, .088, .095, .7, 0], panel: [.46, .145, .045, .5, .2], gunmetal: [.20, .21, .225, .38, .9], 'black glass': [.05, .05, .052, .3, .5], sole: [.05, .05, .05, .85, 0] }, lights: { 'solar seam': [2.4, 1.25, .30], 'helmet line': [8, 4.2, 1.1] }, build: { chest: [1.18, 1.02, 1.20], armL: [1.02, 1.30], armR: [1.02, 1.30], foreL: [1.06, 1.42], foreR: [1.06, 1.42], shinL: [1, 1.26], shinR: [1, 1.26], legL: [1, 1.12], legR: [1, 1.12] } },
  };
};
const JAW = ['jawL1', 'jawL2', 'jawR1', 'jawR2'];
