// Kiln: charcoal and white porcelain with black cracks, a head like an oven dome. The heat shows where it leaks: in the cracks and at the four nozzles. He flies under full armour.
// Gets around: thrusters (`fly`, src/hero/thrust.js) at the shoulder blades and the hips, four nozzles that swivel. Heavy: slow to start, wide in the turn, comes down hard from less height than others. Fights in the style chosen in the loadout, a little slower and harder than others.
// WIDE is how far the ray hurts, THIN how it is drawn: W.gear.ray puts a sleeve of light round it that is two and a half times as wide.
// Open door (Z): he stands both forearms upright before him like two door leaves and opens them, and for two and a half seconds a ray comes out of the plate on the outside of each, the two meet and go on as one. It goes where he looks. Z again shuts it.
import { clamp } from '../engine/math.js';
const x = k => v => v*k, SECS = 2.6, OPEN = .34, LONG = 38, WIDE = .42, THIN = .11, EVERY = .1, none = () => {}, Z3 = [0, 0, 0];
// forearms upright, side by side, then apart like two doors
const shut = { hip: [0, -.20, -.04], hr: [6, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], hd: [-10, 0, 0], l: { at: [.20, .30], yaw: 12 }, r: { at: [.24, -.32], pitch: 10, yaw: 36 } }, wide = { hip: [0, -.26, -.10], hr: [2, 0, 0], sp: [-2, 0, 0], ch: [-6, 0, 0], hd: [2, 0, 0], l: { at: [.24, .34], yaw: 14 }, r: { at: [.28, -.42], pitch: 14, yaw: 38 } };
const CLIPS = { kln_open: { shake: .006, keys: [[0, {}], [.7, { ...shut, L: { to: [-.20, .27, .42], w: Z3 }, R: { to: [-.20, .25, .43], w: Z3 } }, 'out'], [1, { ...wide, L: { to: [.04, .24, .44], w: Z3 }, R: { to: [.04, .24, .44], w: Z3 } }, 'in3'], [2, { ...wide, L: { to: [.06, .22, .43], w: Z3 }, R: { to: [.06, .22, .43], w: Z3 } }, 'lin'], [3, {}]] } };
export default async X => {
  const { W, H, C } = X, st = new Float64Array(5), from = [0, 0, 0], to = [0, 0, 0], d = [0, 0, 1], a3 = [0, 0, 0], b3 = [0, 0, 0], knot = [0, 0, 0], ev = { used: 0, hits: 0 }, blow = { move: 'kln_ray', damage: 6.5, push: 2.4, lift: 0, stun: .5, kind: 'light', effect: 'stagger', by: 'beam', secs: EVERY, quiet: true, d }; let act = null;      // st: 0 seconds in, 1 to the next bite, 2 length of the ray, 3 how open, 4 to the next sparks
  const fire = await X.part('flames'), F = fire.make(fire.four({ len: .85, r: .040, wide: 1.4 })); let doors = false;
  // everybody the ray meets, ten times a second: pushed along it and hurt a little
  const meet = (e, t) => { if (t > st[2]+.5) return; const l = Math.sqrt(d[0]*d[0]+d[2]*d[2]) || 1; if (C.strike(H, e, blow, d[0]/l, d[2]/l)) ev.hits++; };
  const aim = () => { doors = X.socket('doorL', a3) && X.socket('doorR', b3); if (!doors) { X.socket('foreL', a3); X.socket('foreR', b3); } const c = W.cam.dir, p = W.cam.p; for (let i = 0; i < 3; i++) from[i] = (a3[i]+b3[i])/2; let l = 0; for (let i = 0; i < 3; i++) { d[i] = p[i]+c[i]*(LONG+4)-from[i]; l += d[i]*d[i]; } l = Math.sqrt(l) || 1; for (let i = 0; i < 3; i++) d[i] /= l; };
  const stop = () => { if (!ability.on) return; ability.on = false; X.sound('clamp', { p: H.p, gain: .8, rate: .7 }); if (act && H.act === act) { act.phase = Math.max(act.phase, 2); act.free = true; } };
  const ability = { name: 'Open door', cost: 45, wait: 15, on: false, loose: false,
    use() { if (H.act && !H.act.free || H.hp <= 0 || !W.gear?.beam || W.skiff?.on) return false; act = H.act = { name: 'kln_open', clip: 'kln_open', phase: 0, free: false }; if (H.move.J?.on) act.gravity = 0; ability.on = true; st.fill(0); st[2] = LONG; ev.used++; X.sound('servo', { p: H.p, gain: .8, rate: .6 }); X.sound('charge', { p: H.p, gain: .6, rate: .7 }); return true; },
    again() { if (st[0] > OPEN+.2) stop(); } };
  // the arms stay off his sides, fists shut: the push sits on his back and hips
  const heavy = (r, t) => { const J = H.move.J; J.clip(r, t); if (J.sliding > 0) return; const h = J.hover, b = J.boost, k = J.brake, c = Math.max(0, 1-h-b-k), w = Math.sin(t*1.3)*.03*h;
    r.arm('L', .22*h-.20*c-.16*b+1.05*k+w, .46*h+.40*c+.20*b+.42*k, .2, .78*h+.38*c+.14*b+.85*k); r.arm('R', .16*h-.20*c-.16*b+1.05*k-w, .46*h+.40*c+.20*b+.42*k, .2, .84*h+.38*c+.14*b+.85*k); r.rot('handL', 0, 0, 0); r.rot('handR', 0, 0, 0); r.fist?.('L', 1); r.fist?.('R', 1); };
  return {
    lamp: [11], wear: { glide: false, wings: false, thrust: false, flames: true, noise: 1.4, seen: 1.2, frail: .84, parry: .92, breaks: 1.35, light: [1, .50, .12], clips: { thrust: heavy } },
    tune: { thrust: { ramp: x(1.4), push: x(.80), slam: x(.70), turn: x(.70), turnFast: x(.70), cruise: x(.96), grip: x(.80), up: x(1.45), lift: x(1.2), brake: x(.65), stop: x(2.4) }, ground: { run: x(.93), sprint: x(.94), accel: x(.88) } },
    scale: { all: { windup: 1.12, recover: 1.08, damage: 1.10, push: 1.2, stun: 1.1 } },
    clips: CLIPS, ability, stats: ev,
    on() { F.on(); }, off() { stop(); act = null; st.fill(0); }, dress() { F.on(); },
    update(dt) {
      if (act) { if (H.act !== act || H.hp <= 0) { act = null; ability.on = false; } else if (ability.on) { const was = st[0]; st[0] += dt; act.phase = st[0] < OPEN ? st[0]/OPEN : 1+Math.min(1, (st[0]-OPEN)/SECS); act.free = false;
        const f = Math.exp(-5*dt), e = Math.atan2(W.cam.dir[0], W.cam.dir[2])-H.yaw, q = Math.atan2(Math.sin(e), Math.cos(e)), m = 7*dt; H.v[0] *= f; H.v[2] *= f; H.yaw += clamp(q*(1-Math.exp(-14*dt)), -m, m);
        if (st[0] >= OPEN) { aim(); const wall = Math.min(LONG, 4+(st[0]-OPEN)*120), bite = (st[1] -= dt) <= 0; if (bite) st[1] += EVERY; st[2] = W.gear.beam(from, d, wall, WIDE*.5, bite ? meet : none); for (let i = 0; i < 3; i++) to[i] = from[i]+d[i]*st[2]; if ((st[4] -= dt) <= 0) { st[4] = .06; if (st[2] < wall-.05) W.fx?.burst?.(to, 2); H.shake?.(.05, d); }
          if (was < OPEN) { X.sound('boom', { p: from, gain: .55, rate: 1.4 }); X.sound('glass', { p: from, gain: .3, rate: .5 }); W.light.flash({ p: from, color: H.suit.light, r: 14, power: 60, life: .35 }); } }
        if (st[0] > OPEN+SECS) stop(); } else { act.phase += dt*4; if (act.phase >= 3) { H.act = null; act = null; } } }
      st[3] += ((ability.on && st[0] > OPEN ? 1 : 0)-st[3])*(1-Math.exp(-18*dt)); F.update(dt, st[3]*.3); },
    // two thin rays from the plates to the knot a good metre before him, one thick one from there. Not in glow(): the gadgets' lines are begun anew after it, so gear.js asks for `rays` in between
    rays() { if (st[3] < .03 || H.hidden) return; const w = THIN*(.35+.65*st[3])*(.94+.06*Math.sin(W.time*63)), l = Math.min(1.3, st[2]), G = W.gear; if (!G?.ray) return; for (let i = 0; i < 3; i++) knot[i] = from[i]+d[i]*l; G.ray(a3, knot, w*.42, H.suit.light, st[3]*1.2); G.ray(b3, knot, w*.42, H.suit.light, st[3]*1.2); G.ray(knot, to, w, H.suit.light, st[3]*1.4); },
    stand: { colours: { 'midnight suit': [.018, .018, .019, .88, 0], panel: [.50, .485, .44, .34, 0], gunmetal: [.026, .026, .027, .5, .2], 'black glass': [.006, .006, .006, .3, .6], sole: [.012, .012, .012, .85, 0] }, lights: { 'solar seam': [5, 2.2, .45], 'helmet line': [9, 4.4, .9] }, build: { chest: [1.12, 1, 1.14], armL: [1, 1.12], armR: [1, 1.12], foreL: [1, 1.20], foreR: [1, 1.20], shinL: [1, 1.14], shinR: [1, 1.14] } },
  };
};
