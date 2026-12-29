// Pilot Light: midnight blue and gas blue, no cape, one low crest, four slim nozzles at shoulder blades and hips that swivel with the push. He flies.
// Gets around: thrusters (`fly`, src/hero/thrust.js). Light and quick: turns tighter than anybody, but brakes late and burns more. He lies on the push of his back, arms free. Fights in the style chosen in the loadout.
// Overburn (Z): three seconds at more than two hundred and fifty kilometres an hour, wherever he looks, through whoever stands in the way. Nothing touches him meanwhile. Z again ends it early.
import { clamp, lerp } from '../engine/math.js';
const x = k => v => v*k, SECS = 3, V = 72, TURN = 1.9;
export default async X => {
  const { W, H } = X, st = new Float64Array(2), dir = new Float64Array(3), ev = { used: 0, metres: 0 }; let hit = null, kept = 0;      // st: 0 seconds left, 1 strength of the fire
  const fire = await X.part('flames'), F = fire.make(fire.four({ len: 1, r: .036, wide: 1.1 }));
  const stop = () => { if (!ability.on) return; ability.on = false; st[0] = 0; if (hit) { hit.damage = kept; hit = null; } X.sound('fold', { p: H.p, gain: .6, rate: 1.3 }); };
  const ability = { name: 'Overburn', cost: 45, wait: 16, on: false, loose: false,
    use() { const J = H.move.J; if (!J?.start || H.act && !H.act.free || H.hp <= 0 || W.skiff?.on) return false; H.act = null; if (!J.on && !J.start(H.grounded)) return false; const c = W.cam.dir; for (let i = 0; i < 3; i++) dir[i] = c[i]; if (dir[1] < .05 && H.above < 3) dir[1] = .05; st[0] = SECS; st[1] = 1; ability.on = true; ev.used++; hit = J.tune?.hit ?? null; if (hit) { kept = hit.damage; hit.damage = kept*2.4; }
      const p = [H.p[0], H.p[1]+1, H.p[2]]; W.fx?.bend?.(p, 3.4, .45, .05); W.light.flash({ p, color: H.suit.light, r: 14, power: 70, life: .3 }); X.sound('ignite0', { p, gain: 1, rate: .8 }); X.sound('launch', { p, gain: .9, rate: 1.15 }); H.shake?.(.35, c); W.emit('thrust', { boost: true, p: H.p }); return true; },
    again() { if (st[0] < SECS-.3) stop(); } };
  // arms loose: the push sits on his back. In the hover one knee is up, fast he lets them lie back
  const loose = (r, t) => { const J = H.move.J; J.clip(r, t); if (J.sliding > 0) return; const h = J.hover, b = J.boost, k = J.brake, c = Math.max(0, 1-h-b-k), w = Math.sin(t*1.7), v = Math.sin(t*1.7+1.3), f = Math.sin(t*21)*.012*b;
    r.arm('L', .04*h-.62*c-.42*b+.92*k+.04*w*h+f, .20*h+.34*c+.11*b+.62*k, .1*h+.2*c+.35*b, .42*h+.20*c+.03*b+.55*k+.04*v*h); r.arm('R', -.06*h-.62*c-.42*b+.80*k+.04*v*h-f, .22*h+.34*c+.11*b+.70*k, .1*h+.2*c+.35*b, .50*h+.20*c+.03*b+.65*k+.04*w*h);
    r.rot('handL', .10*h-.35*k, 0, -.10); r.rot('handR', .10*h-.35*k, 0, .10); r.fist?.('L', lerp(.25, .9, b)); r.fist?.('R', lerp(.25, .9, b)); };
  return {
    lamp: [11], wear: { glide: false, wings: false, thrust: false, flames: true, noise: 1.15, seen: 1.1, frail: 1.08, breaks: .95, light: [.20, .52, 1], clips: { thrust: loose } },
    tune: { thrust: { turn: x(1.45), turnFast: x(1.35), boost: x(.80), kick: x(1.15), brake: x(1.8), stop: x(1.8), grip: x(1.35), up: x(.85), useCruise: x(1.12), useBoost: x(1.12) }, ground: { run: x(1.04) } },
    ability, stats: ev,
    on() { F.on(); }, off() { stop(); }, dress() { F.on(); },
    update(dt) {
      if (st[0] > 0) { const J = H.move.J; st[0] -= dt; if (st[0] <= 0 || H.hp <= 0 || !J?.on || H.stun > 0 || H.act && !H.act.free) stop(); else {
        // he steers by looking: the direction comes round at a fixed rate, the speed stays. Walls and floors keep their say, thrust.js asks them after this
        const c = W.cam.dir, d = clamp(dir[0]*c[0]+dir[1]*c[1]+dir[2]*c[2], -1, 1), a = Math.acos(d), k = a > 1e-3 ? Math.min(1, TURN*dt/a) : 1; let l = 0; for (let i = 0; i < 3; i++) { dir[i] += (c[i]-dir[i])*k; l += dir[i]*dir[i]; } l = Math.sqrt(l) || 1; const s = Math.sqrt(H.v[0]*H.v[0]+H.v[1]*H.v[1]+H.v[2]*H.v[2]), v = Math.min(V, s+160*dt), g = 1-Math.exp(-7*dt);
        for (let i = 0; i < 3; i++) { dir[i] /= l; H.v[i] += (dir[i]*v-H.v[i])*g; } ev.metres += s*dt; H.safe = Math.max(H.safe, .12); H.flare = Math.max(H.flare, .5); } }
      st[1] += ((ability.on ? .8 : 0)-st[1])*(1-Math.exp(-(ability.on ? 12 : 4)*dt)); F.update(dt, st[1]); },
    stand: { colours: { 'midnight suit': [.013, .017, .029, .86, 0], panel: [.019, .025, .043, .5, .1], gunmetal: [.045, .085, .16, .42, .4], 'black glass': [.004, .005, .008, .3, .6], sole: [.012, .012, .014, .85, 0] }, lights: { 'solar seam': [.9, 2.4, 5], 'helmet line': [1.6, 4.4, 9] } },
  };
};
