// 13 Soot. Matte grey that swallows the lamps, a hem in rags, a seam of embers under it. Something was here a moment ago.
// The embers are his one light: they go down with the light he has left, glow up when his power is ready, and sink while he stands in smoke.
// Moves: every dash leaves a cloud. A dash towards one of his own clouds is a step into it and out of it, however far (16 m). Hardly heard, and in smoke hardly seen.
// Fights: fear. Whoever stands near when one of them goes down loses the thread for a moment; the ending makes one disappear, and he is found somewhere else. Out of smoke his first blow counts double.
//         In smoke they cannot see him: whoever is blind can be put to sleep from behind, in the middle of the fight.
// Weak: light. Under a lamp he is easier to hit and his smoke does not last.
// Own ability: fills a block with smoke, eight seconds.
import { clamp } from '../engine/math.js';
import { hyp } from './parts/len.js';
const EMBER = [1.65, .62, .18], SEAM = 5, FIGURE = 'suit_soot', GREY = [.62, .64, .70], TAU = Math.PI*2, PUFFS = 6, BLOCK = 7;
// low, loose, the arms hanging and a little apart, the head forward: he listens more than he looks
const ST = { hip: [0, -.20, -.02], hr: [16, 34, 0], sp: [8, -4, 0], ch: [8, -8, 0], hd: [-22, -22, 0], fin: 0, R: { to: [.10, -.36, .44], w: [0, 0, 0] }, L: { to: [.02, -.22, .56], w: [0, 0, 0] }, r: { at: [.15, -.26], pitch: 18, yaw: 46 }, l: { at: [.13, .30], yaw: 8 } }, AIR = { l: [46, 10, 0, 90], r: [10, 10, 0, 80] };
const LOW = { r: { at: [.18, -.42], pitch: 34, yaw: 40 }, l: { at: [.13, .58], yaw: 4 } }, SWAP = { r: { at: [.12, .44], yaw: 6 }, l: { at: [.16, -.30], pitch: 26, yaw: 40 } };
const K = (wind, hit, hold = hit, o = {}) => { const z = o.air ? {} : ST; return { keys: [[0, z], [o.w ?? .5, { ...z, ...wind }, 'out'], [1, { ...z, ...hit }, o.e ?? 'in3'], [2, { ...z, ...hold }, 'out'], [3, o.end ?? (o.air ? AIR : ST)]] }; };
const CLIPS = {
  soo_stand: { keys: [[0, ST], [3, ST]] },
  // an open hand from below, across the ribs
  soo_rake: K({ hip: [0, -.26, -.04], hr: [20, 10, 0], L: { to: [.40, -.50, .20] } }, { hip: [0, -.18, .10], hr: [10, 60, 0], ch: [2, 16, 0], hd: [-14, -56, 0], L: { to: [-.34, .06, .84], w: [0, 0, 40] }, R: { to: [.24, -.30, .10] } }),
  soo_back: K({ hip: [0, -.22, .0], hr: [14, 62, 0], R: { to: [-.34, -.06, .46] } }, { hip: [0, -.18, .10], hr: [12, 6, 0], ch: [4, -20, 0], hd: [-16, 6, 0], R: { to: [.46, .12, .84], w: [0, 0, -30] }, L: { to: [.10, -.30, .20] }, ...SWAP }),
  // round on the back foot, almost on the floor, the hem out like a wheel
  soo_coil: K({ hip: [0, -.40, .0], hr: [26, 10, 0], hd: [-26, 0, 0], spin: [0, 120, 0], R: { to: [.10, -.30, .36] }, L: { to: [.10, -.30, .36] }, r: { at: [.10, -.10], pitch: 30 }, l: { at: [.12, .14] } }, { hip: [0, -.30, .08], hr: [20, 20, 0], hd: [-22, -10, 0], spin: [0, 335, 0], R: { to: [.76, .02, .56], w: [0, 0, -20] }, L: { to: [.70, .10, -.20] }, ...LOW }, { hip: [0, -.26, .02], hr: [16, 30, 0], hd: [-20, -18, 0], spin: [0, 360, 0], R: { to: [.88, .06, .10] }, L: { to: [.60, .0, -.30] }, ...LOW }, { e: 'io', end: { ...ST, spin: [0, 360, 0] } }),
  soo_ankle: K({ hip: [0, -.44, .0], hr: [36, 20, 0], hd: [-34, -10, 0], L: { to: [.10, -.60, .50] } }, { hip: [0, -.56, .14], hr: [48, 30, 0], sp: [12, 0, 0], hd: [-46, -20, 0], L: { to: [-.10, -.62, .86] }, R: { to: [.40, -.50, .10] }, ...LOW }, { hip: [0, -.42, -.10], hr: [24, 40, 0], hd: [-28, -30, 0], L: { to: [.20, -.40, .30] }, R: { to: [.30, -.40, .10] } }),
  soo_elbow: K({ hr: [16, 10, 0], R: { to: [.10, -.10, .60] } }, { hip: [0, -.20, -.14], hr: [4, -30, 0], ch: [0, -16, 0], hd: [-6, -40, 0], R: { to: [.40, .04, -.52] }, L: { to: [.10, -.20, .40] } }),
  soo_heel: K({ hip: [0, -.26, .04], hr: [34, 10, 0], l: [70, 8, 0, 120] }, { hip: [0, -.18, .14], hr: [66, 10, 0], sp: [6, 0, 0], hd: [-40, 30, 0], R: { to: [.30, -.50, .30] }, L: { to: [.20, -.60, .36] }, r: { at: [.06, .10], pitch: 10, yaw: 20 }, l: { at: [.06, -.88], y: .96, pitch: -40 } }),
  // from nowhere: along the floor and up
  soo_lunge: K({ hip: [0, -.46, -.10], hr: [44, 20, 0], hd: [-40, -10, 0], R: { to: [.24, -.40, -.30] }, L: { to: [.20, -.40, -.30] } }, { hip: [0, -.26, .30], hr: [22, 40, 0], sp: [4, 0, 0], hd: [-26, -28, 0], R: { to: [.10, .16, .92], w: [-20, 0, 0] }, L: { to: [.24, .0, .80], w: [-20, 0, 0] }, ...LOW }),
  soo_drop: K({ hip: [0, .10, 0], hr: [14, 10, 0], hd: [-10, 0, 0], R: { to: [.50, .60, .10] }, L: { to: [.50, .60, .10] }, r: [80, 14, 0, 110], l: [60, 14, 0, 110] }, { hip: [0, -.10, .10], hr: [34, 0, 0], sp: [8, 0, 0], hd: [-34, 0, 0], R: { to: [-.04, -.10, .84] }, L: { to: [-.04, -.10, .84] }, r: [70, 14, 0, 80], l: [50, 14, 0, 70] }, undefined, { w: .45 }),
  // ending one: both hands into the coat, and the two of them go down into the smoke. Only he comes back up
  soo_gone: K({ hip: [0, -.16, .02], hr: [6, 0, 0], hd: [-8, 0, 0], R: { to: [.40, .20, .56] }, L: { to: [.40, .20, .56] } }, { hip: [0, -.24, .16], hr: [18, 0, 0], ch: [6, 0, 0], hd: [-20, 0, 0], R: { to: [-.02, .06, .74] }, L: { to: [-.02, .06, .74] }, ...LOW }, { hip: [0, -.62, -.04], hr: [44, 16, 0], sp: [14, 0, 0], hd: [-40, -6, 0], R: { to: [.0, -.66, .40] }, L: { to: [.02, -.66, .44] }, ...LOW }),
  // ending two, on the beat: under the arm, behind him, and the head goes down where nobody can see it
  soo_under: K({ hip: [0, -.40, .02], hr: [34, -20, 0], hd: [-26, 10, 0], R: { to: [.30, -.20, .60] }, L: { to: [.10, -.30, .40] } }, { hip: [0, -.18, .20], hr: [6, 56, 0], ch: [-4, 16, 0], hd: [-10, -50, 0], R: { to: [-.20, .46, .74], w: [0, 0, 40] }, L: { to: [.10, .30, .64] }, ...SWAP }, { hip: [0, -.40, .06], hr: [34, 40, 0], sp: [8, 0, 0], hd: [-34, -34, 0], R: { to: [-.20, -.44, .60] }, L: { to: [.20, -.30, .30] }, ...SWAP }),
  soo_lift: K({ hip: [0, -.50, .04], hr: [40, 10, 0], hd: [-40, 0, 0], R: { to: [.10, -.70, .44] }, L: { to: [.10, -.70, .44] } }, { hip: [0, -.02, .10], hr: [-6, 10, 0], ch: [-10, 0, 0], hd: [-4, -6, 0], R: { to: [.06, .60, .60] }, L: { to: [.10, .50, .62] }, r: { at: [.12, -.18], pitch: 40 }, l: { at: [.12, .20], pitch: 20 } }),
  soo_air: K({ hr: [10, -10, 0], hd: [-8, 8, 0], R: { to: [.40, .30, .10] }, l: [60, 8, 0, 100], r: [20, 8, 0, 90] }, { hr: [16, 40, 0], hd: [-16, -30, 0], R: { to: [-.10, .0, .86], w: [0, 0, 30] }, L: { to: [.40, .10, -.10] }, l: [40, 10, 0, 80], r: [-10, 10, 0, 70] }, undefined, { air: true }),
  soo_airturn: K({ hr: [20, 0, 0], spin: [0, 110, 0], R: { to: [.20, .0, .40] }, L: { to: [.20, .0, .40] }, l: [70, 10, 0, 120], r: [70, 10, 0, 120] }, { hr: [16, 0, 0], hd: [-14, 0, 0], spin: [0, 330, 0], R: { to: [.80, .06, .40] }, L: { to: [.80, .06, .10] }, l: [10, 30, 0, 50], r: [40, 20, 0, 90] }, { hr: [14, 0, 0], spin: [0, 360, 0], R: { to: [.86, .06, .10] }, L: { to: [.80, .06, .0] }, l: [10, 30, 0, 50], r: [40, 20, 0, 90] }, { air: true, e: 'io' }),
  soo_fall: K({ hr: [-12, 0, 0], ch: [-8, 0, 0], hd: [16, 0, 0], R: { to: [.30, .80, .10] }, L: { to: [.30, .80, .10] }, l: [80, 12, 0, 130], r: [80, 12, 0, 130] }, { hr: [40, 0, 0], sp: [10, 0, 0], hd: [-44, 0, 0], R: { to: [.0, -.50, .70] }, L: { to: [.0, -.50, .70] }, l: [60, 12, 0, 110], r: [30, 12, 0, 100] }, undefined, { air: true }),
  // the answer: he is not where the blow lands, he is behind it
  soo_answer: K({ hip: [0, -.44, -.06], hr: [40, 10, 0], hd: [-36, 0, 0], R: { to: [.20, -.30, .40] }, L: { to: [.20, -.30, .40] } }, { hip: [0, -.16, .16], hr: [8, 40, 0], ch: [0, 10, 0], hd: [-12, -34, 0], R: { to: [-.10, .26, .86], w: [0, 0, 30] }, L: { to: [.20, .10, .60] }, ...SWAP }),
  // the quiet one: a hand over the mouthpiece, one round the chest, and backwards into the grey
  soo_hush: { keys: [[0, ST], [.6, { ...ST, hr: [6, 10, 0], hd: [-10, -6, 0], R: { to: [.20, .34, .50] }, L: { to: [.24, .10, .44] } }, 'out'], [1, { ...ST, hip: [0, -.10, .04], hr: [4, 0, 0], hd: [-4, -4, 0], R: { to: [-.14, .34, .44] }, L: { to: [-.12, .06, .44] } }, 'in3'], [1.95, { ...ST, hip: [0, -.18, -.12], hr: [-8, 0, 0], ch: [-4, 0, 0], hd: [6, 4, 0], R: { to: [-.14, .28, .38] }, L: { to: [-.12, .0, .40] } }, 'io'], [2.55, { ...ST, hip: [0, -.56, -.08], hr: [30, 10, 0], sp: [12, 0, 0], hd: [-26, -4, 0], R: { to: [.10, -.50, .56] }, L: { to: [.08, -.54, .56] }, ...LOW }, 'io'], [3, ST]] },
  soo_fill: K({ hip: [0, -.34, 0], hr: [30, 0, 0], sp: [10, 0, 0], hd: [-10, 0, 0], R: { to: [.0, .06, .36] }, L: { to: [.0, .06, .36] } }, { hip: [0, -.08, 0], hr: [-6, 0, 0], ch: [-10, 0, 0], hd: [-10, 0, 0], R: { to: [.74, -.10, .30], w: [0, 0, -20] }, L: { to: [.74, -.10, .30], w: [0, 0, 20] } }),
};
const by = ['halflight'], MOVES = {
  soo_rake:   { by, place: 'high', limb: 'handL', windup: .10, active: .06, recover: .23, free: .06, reach: 1.35, arc: 1.4, damage: 9,  push: 1.6, lift: 0,   stun: .55, kind: 'light', effect: 'stagger' },
  soo_back:   { by, place: 'high', limb: 'handR', windup: .10, active: .06, recover: .23, free: .06, reach: 1.40, arc: 1.4, damage: 9,  push: 1.8, lift: 0,   stun: .55, kind: 'light', effect: 'stagger' },
  soo_coil:   { by, place: 'high', limb: 'handR', windup: .12, active: .08, recover: .23, free: .08, reach: 1.60, arc: 6.3, damage: 9,  push: 4.0, lift: 0,   stun: .70, kind: 'light', effect: 'stagger', dust: true },
  soo_ankle:  { by, place: 'low', limb: 'handL', windup: .13, active: .06, recover: .25, free: .07, reach: 1.45, arc: 1.2, damage: 8,  push: -1.2, lift: 1.4, stun: 1.0, kind: 'light', effect: 'trip', low: true },
  soo_elbow:  { by, place: 'mid', limb: 'foreR', windup: .10, active: .05, recover: .23, free: .05, reach: 1.20, arc: 1.4, damage: 11, push: 3.0, lift: 0,   stun: .60, kind: 'light', effect: 'stagger', back: true },
  soo_heel:   { by, place: 'mid', limb: 'footL', windup: .11, active: .06, recover: .25, free: .06, reach: 1.50, arc: 1.0, damage: 11, push: 4.6, lift: 0,   stun: .65, kind: 'light', effect: 'stagger', back: true },
  soo_lunge:  { by, place: 'mid', limb: 'hands', windup: .14, active: .07, recover: .23, free: .07, reach: 1.70, arc: 1.0, damage: 13, push: 4.0, lift: .6,  stun: .80, kind: 'light', effect: 'stagger' },
  soo_drop:   { by, place: 'high', limb: 'hands', windup: .20, active: .08, recover: .27, free: .08, reach: 1.50, arc: 1.2, damage: 14, push: 2.6, lift: 0,   stun: .95, kind: 'light', effect: 'stagger', leap: 1 },
  soo_gone:   { by, place: 'mid', limb: 'hands', windup: .18, active: .10, recover: .33, free: .11, reach: 1.45, arc: 1.2, damage: 22, push: .8,  lift: 0,   stun: 1.8, kind: 'heavy', effect: 'down', safe: true, dust: true, gone: 1 },
  soo_under:  { by, limb: 'handR', windup: .20, active: .10, recover: .33, free: .13, reach: 1.55, arc: 1.3, damage: 24, push: 2,   lift: 2.4, stun: 1.7, kind: 'heavy', effect: 'down', safe: true, dust: true, behind: 1 },
  soo_lift:   { by, place: 'high', limb: 'hands', windup: .17, active: .07, recover: .29, free: .09, reach: 1.40, arc: 1.1, damage: 12, push: .8,  lift: 8.2, stun: 1.4, kind: 'heavy', effect: 'launch', rise: 6.8 },
  soo_air:    { by, place: 'high', limb: 'handR', windup: .10, active: .06, recover: .21, free: .06, reach: 1.50, arc: 1.4, damage: 9,  push: 1.0, lift: 3.0, stun: .80, kind: 'light', effect: 'launch', air: true },
  soo_airturn: { by, place: 'high', limb: 'hands', windup: .12, active: .07, recover: .23, free: .07, reach: 1.60, arc: 6.3, damage: 11, push: 1.4, lift: 3.4, stun: .80, kind: 'light', effect: 'launch', air: true },
  soo_fall:   { by, limb: 'hands', windup: .15, active: .08, recover: .29, free: .11, reach: 1.60, arc: 1.4, damage: 20, push: 1.6, lift: -13, stun: 1.5, kind: 'heavy', effect: 'fling', air: true, dust: true },
  soo_answer: { by, limb: 'handR', windup: .15, active: .08, recover: .29, free: .10, reach: 1.70, arc: 1.6, damage: 28, push: 1.2, lift: 0,   stun: 1.6, kind: 'heavy', effect: 'stagger', safe: true, dust: true, answers: 1 },
  soo_hush:   { by, limb: 'hands', windup: .42, active: .55, recover: .34, free: .50, reach: 1.0, arc: 3.2, damage: 999, kind: 'takedown', effect: 'out', hold: .58, safe: true, loud: 0, how: 'behind', dust: true },
};

export default async X => {
  const { W, H, S: S_ } = X, C = () => W.combat, S = W.city.solid, D = await X.part('draw'), at_ = (await X.part('limbs')).at, rags = (await X.part('cloth')).make([1, 2, 3, 4, 5].map(i => ({ names: [`rag${i}A`, `rag${i}B`], tip: i === 3 ? .435 : .35, back: 0, free: i === 1 || i === 5 })), { g: 11, air: 3.2, lift: .5, bend: 1, top: -.1, floor: true }), one = [0, 0, 0], two = [0, 0, 0], probe = [0, 0, 0], smoke = { color: GREY, seed: 0 }, block = { t: 99, secs: 8, p: [0, 0, 0] }, ev = { steps: 0, shadows: 0, scared: 0, gone: 0, blinded: 0 };
  const puffs = Array.from({ length: PUFFS }, () => ({ t: 99, life: 1, r: 1.5, p: [0, 0, 0], seed: 0 })), lost = [], thin = q => q.kind === 'rail' || q.kind === 'sign' || q.kind === 'post' || q.kind === 'canopy'; const step = { on: false, t: 0, secs: 1, from: [0, 0, 0], to: [0, 0, 0], hid: false }, seams = new Map(); let on = false, bright = 0, warm = 0, tick = 0, count = 0, fresh = 0, inside = false;
  const snd = (n, p, gain, rate, wet = .2) => X.sound?.(n, { p, gain, rate, wet });
  const puff = (p, r = 1.6, life = 4) => { let q = puffs[0]; for (let i = 0; i < PUFFS; i++) { const e = puffs[i]; if (e.t >= e.life) { q = e; break; } if (e.life-e.t < q.life-q.t) q = e; } q.t = 0; q.life = life*(1-.45*bright); q.r = r; q.seed = ++count%97; for (let i = 0; i < 3; i++) q.p[i] = p[i]; return q; };
  const covers = p => { if (block.t < block.secs && Math.abs(p[1]-block.p[1]) < 5 && hyp(p[0]-block.p[0], p[2]-block.p[2]) < 10.5) return true; for (let i = 0; i < PUFFS; i++) { const e = puffs[i]; if (e.t < e.life-.5 && Math.abs(p[1]-e.p[1]) < 2 && hyp(p[0]-e.p[0], p[2]-e.p[2]) < e.r) return true; } return false; };
  // one goes down, the others count again
  const scare = (p, r, secs) => { const all = W.actors; for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.team !== 'choir' || a.dead || !a.n || Math.abs(a.p[1]-p[1]) > 3 || hyp(a.p[0]-p[0], a.p[2]-p[2]) > r) continue; const big = a.figure === 'choir_brute' || a.figure === 'choir_conductor'; a.n.nerves = 1; a.n.flinch = 1; a.n.lost = Math.max(a.n.lost ?? 0, big ? secs*.4 : secs); ev.scared++; } };
  const place = (p, x, z, out) => { two[0] = p[0]; two[1] = p[1]+1; two[2] = p[2]; probe[0] = x; probe[1] = p[1]+1; probe[2] = z; if (!S.clear(two, probe, thin)) return false; const g = S.ground(x, p[1]+.6, z, 1.2); if (!g || g.box.kind === 'water') return false; out[0] = x; out[1] = g.p[1]+.01; out[2] = z; return true; };
  const slip = (to, secs) => { for (let i = 0; i < 3; i++) { step.from[i] = H.p[i]; step.to[i] = to[i]; } step.on = true; step.t = 0; step.secs = secs; step.hid = false; H.safe = Math.max(H.safe ?? 0, secs+.1); };

  // out of the smoke the first blow counts double
  const struck = (h, t, a, m) => { if (m.kind === 'takedown') return; snd('fan', t.p, .3, 1.5); const surprise = fresh > 0 || t.blind > 0; fresh = 0;
    if (surprise && !t.dead) { ev.shadows++; if (C().strike(H, t, { move: 'soo_shadow', kind: 'burst', effect: 'stagger', damage: 10, push: 1, lift: 0, stun: .9, quiet: true }, a.dx, a.dz)) C().count(H); }
    const own = m.name.charCodeAt(0) === 115 && m.name.startsWith('soo_');      // in another fighting style he holds them or is in the middle of his own turn: the smoke comes, he stays where he is
    if (m.gone) { puff(t.p, 1.9, 3.2); snd('gasp', t.p, .5, .9); if (t.dead) { ev.gone++; lost.push({ a: t, t: 0 }); t.hidden = true; scare(t.p, 11, 2.6); W.emit('vanish', { actor: t, p: t.p }); } else t.blind = Math.max(t.blind ?? 0, 1.8); }
    else if (m.behind) { puff(t.p, 1.5, 2.2); if (own && place(t.p, t.p[0]+a.dx*1.2, t.p[2]+a.dz*1.2, one)) { slip(one, .08); a.dx = -a.dx; a.dz = -a.dz; } if (!t.dead) t.blind = Math.max(t.blind ?? 0, 1.2); }
    else if (m.answers) { W.freeze = Math.max(W.freeze ?? 0, .07); C().slowmo?.(.4, .16); puff(H.p, 1.6, 3); if (own && place(H.p, t.p[0]+a.dx*1.3, t.p[2]+a.dz*1.3, one)) { slip(one, .09); a.dx = -a.dx; a.dz = -a.dz; } if (!t.dead) t.blind = Math.max(t.blind ?? 0, 1.8); H.gain?.(6); } };
  const fan = (h, a, m) => { if (m.dust && (m.name === 'soo_coil' || m.name === 'soo_fall' || m.name === 'soo_hush')) puff(H.p, m.name === 'soo_coil' ? 1.3 : 1.7, m.name === 'soo_coil' ? 1.4 : 3); };
  for (const n in MOVES) { MOVES[n].hit = struck; MOVES[n].at = fan; }
  W.on('down', e => { if (on && e.from === H && e.actor) scare(e.p ?? e.actor.p, 8, 1.3); });

  // the seam of embers: the share of light he has left; brighter while his power is ready, low in the smoke; it breathes a little, like something that has burnt down
  const embers = dt => { const g = H.glow, p = S_.power; if (!g || H.figure !== FIGURE) return; let b = seams.get(g); if (!b) seams.set(g, b = [g[SEAM*4], g[SEAM*4+1], g[SEAM*4+2]]); const u = clamp(H.lumen/H.tune.lumen.max), ready = p && p.ready >= 1 && H.lumen >= p.cost ? 1 : 0; warm += (ready-warm)*(1-Math.exp(-4*dt)); const k = (.10+.60*u*u)*(1+.75*warm)*(inside ? .45 : 1)*(1+.10*Math.sin(W.time*1.7)+.06*Math.sin(W.time*4.3)); for (let i = 0; i < 3; i++) g[SEAM*4+i] = b[i]*k; };

  // a dash leaves a cloud. Towards one of his own it is a step into it and out of it
  W.on('dash', e => { if (!on || H.hp <= 0 || step.on) return; const dx = e.dir[0], dz = e.dir[2]; let best = null, r = 16; for (let i = 0; i < PUFFS; i++) { const q = puffs[i]; if (q.t >= q.life-.2) continue; const x = q.p[0]-H.p[0], z = q.p[2]-H.p[2], l = hyp(x, z); if (l < 2.6 || l > r || (x*dx+z*dz)/l < .84 || Math.abs(q.p[1]-H.p[1]) > 6) continue; one[0] = H.p[0]; one[1] = H.p[1]+1; one[2] = H.p[2]; two[0] = q.p[0]; two[1] = q.p[1]+1; two[2] = q.p[2]; if (S.clear(one, two, thin)) { r = l; best = q; } }
    puff(H.p, 1.5, 4.5); if (best) { ev.steps++; fresh = 1.4; best.t = Math.min(best.t, best.life*.4); slip(best.p, .11); snd('fan', H.p, .5, .8); snd('swell', H.p, .15, 1.6); W.emit('smokestep', { p: H.p, to: best.p }); } else snd('fan', H.p, .25, 1.3); });

  const gait = {
    // he sinks, a little, and turns his head without the shoulders
    idle(r, t, c, also) { const k = Math.sin(t*.9), g = c.guard ?? 0; also('hips', .06+.10*g, .10+.16*g, 0); also('chest', .08+.02*k, -.04, 0); also('head', -.12-.08*g, -.10-.14*g+.16*Math.sin(t*.37), 0); r.arm('R', -.10-.46*g, .16, .1, .45+.5*g); r.arm('L', -.16-.60*g, .14, .1, .50+.5*g); r.fins(0); },
    walk(r, t, c, also) { const s = Math.sin(c.phase*TAU); also('hips', .07, 0, 0); also('chest', .09, .03*s, 0); also('head', -.14, 0, 0); r.arm('R', -.12-.14*s, .16, .1, .55); r.arm('L', -.12+.14*s, .16, .1, .55); r.fins(0); },
    // bent forward, arms behind him, hardly any up and down
    run(r, t, c, also) { const s = Math.sin(c.phase*TAU); also('hips', .16, 0, 0); also('chest', .12, .05*s, 0); also('head', -.26, 0, 0); r.arm('R', .62-.12*s, .22, .1, .30); r.arm('L', .62+.12*s, .22, .1, .30); r.fins(0); },
    crouch(r) { r.arm('R', -.50, .18, .1, .9); r.arm('L', -.60, .18, .1, .9); r.fins(0); }, sneak(r) { r.arm('R', -.44, .20, .1, .8); r.arm('L', -.54, .20, .1, .8); r.fins(0); } };

  // the great finisher of the fight, in his own way: three puffs over the heap, and nobody in it sees him any more
  W.on('burst', e => { if (!on || e.kind !== 'undertow') return; one[1] = H.p[1]; for (let i = 0; i < 3; i++) { one[0] = H.p[0]+Math.sin(i*2.094)*2; one[2] = H.p[2]+Math.cos(i*2.094)*2; puff(one, 1.9, 3.6); } const all = W.actors; for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.team === 'choir' && !a.dead && !a.hidden && hyp(a.p[0]-H.p[0], a.p[2]-H.p[2]) < 5 && Math.abs(a.p[1]-H.p[1]) < 2.4) a.blind = Math.max(a.blind ?? 0, 2.4); } });
  return {
    dress() { rags.on(); },
    wear: { glide: false, wings: false, noise: .35, seen: .75, parry: 1, frail: 1.1, gait, light: EMBER }, moves: MOVES, clips: CLIPS,
    tune: { ground: { run: v => v*1.02, accel: v => v*1.1 }, dash: { cost: v => v*.5, wait: v => v*.7, dryWait: v => v*.8 }, launch: { vMax: v => v*.75, vMin: v => v*.85 } },
    set: { palm: 'soo_rake', palm_off: 'soo_back', turn: 'soo_coil', reap: 'soo_ankle', elbow_back: 'soo_elbow', heel_back: 'soo_heel', step_palm: 'soo_lunge', leap_knee: 'soo_drop', both_palms: 'soo_gone', wall_throw: 'soo_gone', over: 'soo_under', ledge_throw: 'soo_under', lift_palm: 'soo_lift', air_palm: 'soo_air', air_turn: 'soo_airturn', air_drive: 'soo_fall', counter: 'soo_answer', hush_back: 'soo_hush' },
    ability: { name: 'NOBODY HOME', cost: 42, wait: 22, use() { if (H.act && !H.act.free || !H.grounded) return false; block.t = 0; for (let i = 0; i < 3; i++) block.p[i] = H.p[i]; H.act = { name: 'soo_fill', clip: 'soo_fill', phase: 0, free: false, fill: true }; snd('fan', H.p, .8, .6, .4); snd('swell', H.p, .4, .7, .5); W.emit('smokefill', { p: H.p }); return true; } },
    stand: { cloth: [.030, .030, .034], edge: [.10, .10, .115], light: EMBER },
    on() { on = true; rags.on(); }, off() { on = false; if (step.on) H.hidden = false; step.on = false; block.t = 99; fresh = 0; for (let i = 0; i < PUFFS; i++) puffs[i].t = 99; for (let i = 0; i < lost.length; i++) lost[i].a.hidden = false; lost.length = 0; if (H.act?.fill) H.act = null; }, stats: ev, covers,
    update(dt) {
      const a = H.act; fresh -= dt; if (a?.name === 'soo_fall' && a.struck && !a.fell) { a.fell = true; H.v[1] = -7; }
      if (a?.fill) { a.phase = Math.min(3, a.phase+dt*5.5); if (a.phase > 1.4) a.free = true; if (a.phase >= 3) H.act = null; }
      // into one cloud and out of the other
      if (step.on) { const q = step; q.t += dt; if (H.hp <= 0) { q.on = false; H.hidden = false; } else { if (!q.hid) { q.hid = true; H.hidden = true; } const k = clamp(q.t/q.secs), e = k*k*(3-2*k); for (let i = 0; i < 3; i++) { H.p[i] = q.from[i]+(q.to[i]-q.from[i])*e; H.v[i] = 0; } if (k >= 1) { q.on = false; H.hidden = false; } } }
      // whoever vanished is found somewhere else
      for (let i = lost.length-1; i >= 0; i--) { const q = lost[i]; if ((q.t += dt) < .5) continue; const t = q.a; if (!t.gone) { for (let k = 0; k < 6; k++) { const g = q.a.p[0]*3.1+k*1.047, r = 5.5-k*.5; if (place(t.p, t.p[0]+Math.sin(g)*r, t.p[2]+Math.cos(g)*r, one)) { for (let c = 0; c < 3; c++) t.p[c] = one[c]; break; } } } t.hidden = false; lost[i] = lost[lost.length-1]; lost.pop(); }
      if ((tick -= dt) <= 0) { tick = .12; probe[0] = H.p[0]; probe[1] = H.p[1]+1; probe[2] = H.p[2]; bright += (clamp((W.city.lightAt(probe)-.30)/.40)-bright)*.35; inside = covers(H.p); const w = H.suit; w.seen = inside ? .12 : .75+.35*bright; w.frail = (inside ? .9 : 1.05)+.32*bright;
        if (block.t < block.secs) { const all = W.actors; for (let i = 0; i < all.length; i++) { const t = all[i]; if (t.team !== 'choir' || t.dead || !covers(t.p)) continue; const big = t.figure === 'choir_brute' || t.figure === 'choir_conductor'; if (big && (W.time+(t.n?.seed ?? 0))%3 > 1.7) continue; if (!(t.blind > 0)) ev.blinded++; t.blind = Math.max(t.blind ?? 0, .4); if (t.n) t.n.nerves = 1; } } }
      embers(dt);
      // the clouds are asked for again every step
      const F = W.fx; if (block.t < block.secs) { block.t += dt*(1+.5*bright); const k = clamp(block.t*2.2)*clamp((block.secs-block.t)*.9), r = 4.5*(.55+.45*clamp(block.t*1.4)); for (let i = 0; i < BLOCK; i++) { const g = i*1.0472, d = i ? 6.6*clamp(block.t*1.9) : 0; one[0] = block.p[0]+Math.sin(g)*d; one[1] = block.p[1]-.3; one[2] = block.p[2]+Math.cos(g)*d; smoke.seed = 40+i; F?.smoke?.(one, r, k*.95, smoke); } }
      const most = block.t < block.secs ? 3 : PUFFS; let n = 0; for (let i = 0; i < PUFFS; i++) { const q = puffs[i]; if (q.t >= q.life) continue; q.t += dt; if (n++ >= most) continue; smoke.seed = q.seed; F?.smoke?.(q.p, q.r*(.6+.4*clamp(q.t*4)+.06*q.t), clamp(q.t*12+.3)*clamp((q.life-q.t)*1.1), smoke); } },
  };
};
