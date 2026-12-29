// Eavesdrop: nearly black, nearly green, a split cape to the hip. He is the one who was listening.
// Gets around: on a cape (`fly`). Fights in whatever style was chosen in the loadout; the suit only adds that nobody hears him.
// Listen (Z): for eight seconds everybody within 40 m shows through the walls, cold white. And the next one who does not see him, unaware or dazzled, goes down in one blow, whatever blow that is, from any side: he knows where to put it.
//             That one blow stays ready for twenty seconds. A tick for each of them he hears, higher the nearer they are.
import { hyp } from './parts/len.js';
const R = 40, SECS = 8, READY = 20, COLD = [.85, 1.15, 1.35], SHOW = { r: R, secs: SECS, color: COLD, strength: .9 }, WAVE = { width: .8, dark: 0 }, TINT = [.35, .52, .62], TOUGH = 300;
const LOOK = { tip: [.52, .50], back: .08, fan: .30, corner: [[.285, .467, -.107], [-.279, .533, -.117]] };      // measured on parts/cape_split: both tails cut off straight at the same slant, so his right corner hangs higher
const x = k => v => v*k;
const CLIPS = { eav_listen: { keys: [[0, {}],
  // still, one hand at the side of the head, the other out flat: quiet
  [.6, { hip: [0, -.22, -.02], hr: [8, -20, 0], sp: [4, -6, 0], ch: [2, -8, 0], hd: [4, 26, 10], R: { to: [.10, .26, .16], w: [0, 0, 0] }, L: { to: [.16, -.34, .72], w: [60, 0, 0] } }, 'out'], [1, { hip: [0, -.25, -.02], hr: [10, -22, 0], sp: [6, -6, 0], ch: [4, -8, 0], hd: [10, 30, 14], R: { to: [.08, .28, .14], w: [0, 0, 0] }, L: { to: [.18, -.40, .70], w: [64, 0, 0] } }, 'io'], [2, { hip: [0, -.25, -.02], hr: [10, -20, 0], sp: [6, -6, 0], ch: [4, -6, 0], hd: [8, 10, 10], R: { to: [.08, .28, .14], w: [0, 0, 0] }, L: { to: [.18, -.42, .68], w: [64, 0, 0] } }, 'out'], [3, {}]] } };
export default async X => {
  const { W, H, C } = X, M = await X.part('marks'), capes = await X.part('cape'), st = new Float64Array(3), ev = { used: 0, heard: 0, felled: 0 }; let act = null, prey = null, on = false;      // st: 0 how long the one blow is still ready, 1 how long the one he struck at stays the one
  // his cape has as many boards as the model brings (cape1A, cape1B, cape2A ..). One set of springs for each number, made the first time a model of that kind is put on
  const kinds = [], none = { trail: () => false, update() {}, on() {}, flick() {} }; let cape = none;
  const boards = () => { let n = 0; while (n < 5 && X.extra(`cape${n+1}A`).slot !== undefined) n++; if (!n) return none; return kinds[n] ??= capes.make(Array.from({ length: n }, (_, i) => [`cape${i+1}A`, `cape${i+1}B`]), LOOK); };
  const unaware = a => a.team === 'choir' && !a.dead && !a.foe && ((a.alert ?? 1) < .6 || a.blind > 0) && !((a.maxHp ?? 0) > TOUGH);
  const ability = { name: 'Listen', cost: 26, wait: 20, on: false, loose: true, again() { if (M.left > 0 && M.left < SECS-1) M.stop(); }, use() {
    if (H.act && !H.act.free || H.hp <= 0) return false; const n = M.show(SHOW); st[0] = READY; ability.on = true; ev.used++; ev.heard += n;
    if (H.grounded && H.state === 'ground') act = H.act = { name: 'eav_listen', clip: 'eav_listen', phase: 0, free: false }; for (let i = 0; i < n; i++) { const a = M.who[i]; X.sound('tick', { p: a.p, gain: .5, rate: 1.7-hyp(a.p[0]-H.p[0], a.p[2]-H.p[2])/R*.8, after: .1+i*.06 }); }
    X.sound('breath2', { p: H.p, gain: .4, rate: .8 }); W.fx?.wave?.(H.p, R, 46, TINT, WAVE); W.emit('listen', { p: H.p, r: R, n }); return true; } };
  // the blow has landed on somebody who never saw him: that was it
  W.on('hit', e => { if (!on || e.from !== H || e.to !== prey || st[1] <= 0) return; const a = prey; prey = null; st[0] = st[1] = 0; if (a.dead) return; const x = e.dir?.[0] ?? 0, z = e.dir?.[2] ?? 1; a.hp = 0; C.finish(a, H, a.p); C.lay(a, true, x, z, undefined, 'asleep'); ev.felled++; X.sound('clamp', { p: a.p, gain: .5, rate: .6 }); W.emit('takedown', { to: a, p: [a.p[0], a.p[1]+1, a.p[2]], kind: 'heard' }); H.gain?.(8); });
  return {
    lamp: [11], // a cape gives no height, only the line does: quicker on it than the others, tight turns, and the air holds him up less well
    tune: { glide: { flapCost: 1e9, up: .62, trim: x(1.35), cd0: x(1.15), rate: x(1.12), bankRate: x(1.25), rudder: x(1.35) }, tether: { reel: x(1.25), top: x(1.10), fling: x(1.5) }, zip: { v: x(1.15), from: x(1.25), accel: x(1.25), jump: x(1.30) } },
    wear: { fly: 'cape', wings: false, noise: .45, seen: .85, above: 1.15, frail: 1.06, light: COLD, trail(i, out) { return cape.trail(i, out); } }, clips: CLIPS, ability, stats: ev,
    // asked before every blow. He never takes the press himself: he only notes whether this one sees him (unaware, or dazzled)
    strike(h) { if (st[0] <= 0) return false; const a = C.pick(h); if (a && unaware(a)) { prey = a; st[1] = 1.6; } return false; },
    dress() { cape = boards(); cape.on(); }, on() { on = true; }, off() { on = false; prey = null; st[0] = st[1] = 0; ability.on = false; if (act && H.act === act) H.act = null; act = null; },
    update(dt) {
      cape.update(dt, 0);
      if (act) { if (H.act !== act) act = null; else { act.phase += dt*3.4; if (act.phase > 1.2) act.free = true; if (act.phase >= 3) { H.act = null; act = null; } } }
      if (st[0] > 0) st[0] -= dt; if (st[1] > 0 && (st[1] -= dt) <= 0) prey = null; if (ability.on && !(M.left > 0)) ability.on = false; },
  };
};
