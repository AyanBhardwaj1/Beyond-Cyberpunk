// Overcast: greys and bone white under a deep hood, long narrow wings.
// Gets around: on wings (`fly`). Fights in whatever style was chosen in the loadout; the suit only adds that he is hard to see against the sky.
// Whiteout (Z): a white cloud stands where he stood, ten metres round, for eight seconds. Whoever is in it sees nothing. He does not see much either, but he sees them: a faint line round each.
const SECS = 8, PALE = [.70, .95, 1.25], GLOW = [.62, .74, .92], CLOUD = { r: 9.5, high: 5, secs: SECS, cloud: 1, seen: .12, out: .25, color: [1.50, 1.58, 1.70] }, SHOW = { r: 14, secs: SECS, color: PALE, strength: .55 };
const x = k => v => v*k;
const CLIPS = { ovc_out: { keys: [[0, {}],
  // quiet: one open hand sinks from the chest to the hip and he goes a little into the knees with his head down, as if the ceiling came lower. Arms never up, never spread
  [.55, { hip: [0, -.02, 0], hr: [-2, 0, 0], sp: [-2, 0, 0], ch: [-3, 0, 0], hd: [-6, 0, 0], L: { to: [.10, -.60, .10] }, R: { to: [-.04, -.14, .40], w: [35, 0, 0] } }, 'out'], [1, { hip: [0, -.13, 0], hr: [8, 0, 0], sp: [7, 0, 0], ch: [7, 0, 0], hd: [16, 0, 0], L: { to: [.12, -.58, .14] }, R: { to: [.08, -.46, .34], w: [45, 0, 0] } }, 'in3'], [2, { hip: [0, -.17, 0], hr: [10, 0, 0], sp: [8, 0, 0], ch: [8, 0, 0], hd: [18, 0, 0], L: { to: [.12, -.57, .15] }, R: { to: [.10, -.50, .30], w: [45, 0, 0] } }, 'out'], [3, {}]] } };
export default async X => {
  const { W, H } = X, V = await X.part('smoke'), M = await X.part('marks'), wings = (await X.part('wings')).make({ names: ['wingL', 'wingR'] }), ev = { used: 0 }, mid = [0, 0, 0], spot = [0, 0, 0], glow = { t: .1, n: 0, age: .1, top: .1, f: null }; let act = null;
  // a dull light in the belly of the cloud, four times, each weaker, like lightning far off behind weather: the whole cloud brightens slowly and slowly goes grey again, no bolt, no flicker.
  // What stands below gets a little of it, in the same rhythm: one light of W.light that is kept young while it shines. If nobody keeps it, it is gone after .4 s by itself
  const flicker = dt => { glow.t -= dt; glow.age += dt; const u = glow.n ? glow.top*(glow.age < .5 ? Math.sin(glow.age*Math.PI) : Math.exp((.5-glow.age)*1.7)) : 0, L = W.light, f = glow.f; V.lit = 1+u; if (f && u > .04) { f.age = 0; f.power = u*10; } if (glow.t > 0 || glow.n > 3) return;
    const g = glow.n++, a = g*2.4; glow.t = 1.7+(g%2)*.4; glow.age = 0; glow.top = 1.25-g*.2; spot[0] = mid[0]+Math.sin(a)*2.6; spot[1] = mid[1]+3.1; spot[2] = mid[2]+Math.cos(a)*2.6; if (!L?.flash) return; if (!f || !L.flashes?.includes(f)) { L.flash({ p: spot, color: GLOW, r: 10, power: 0, life: .4 }); glow.f = L.flashes?.[L.flashes.length-1] ?? null; } };
  const ability = { name: 'Whiteout', cost: 38, wait: 22, on: false, loose: true, again() { if (V.left > 0 && V.left < SECS-1) V.thin(.6); }, use() {
    if (H.act && !H.act.free || H.hp <= 0) return false; V.fill(H.p, CLOUD); M.show(SHOW); for (let i = 0; i < 3; i++) mid[i] = H.p[i]; glow.t = .5; glow.n = 0; ability.on = true; ev.used++;
    if (H.grounded && H.state === 'ground') act = H.act = { name: 'ovc_out', clip: 'ovc_out', phase: 0, free: false }; X.sound('fan', { p: H.p, gain: .8, rate: .6 }); X.sound('swell', { p: H.p, gain: .4, rate: .8, after: .1 }); W.emit('whiteout', { p: H.p, r: CLOUD.r, secs: SECS }); return true; } };
  return {
    lamp: [11], // long narrow wings: little drag and little lift, so he comes further than anybody from the same height, and faster, and turns wide
    tune: { glide: { k: x(.74), cd0: x(.45), ck: x(.90), cdFold: x(.72), trim: x(.85), bankRate: x(.76), rudder: x(.74), rate: x(.92) }, dive: { pull: x(1.15) }, brush: { top: x(1.12) }, skim: { topSpeed: x(1.12) } },
    wear: { fly: 'wings', wings: false, noise: .8, seen: .85, light: PALE, trail(i, out) { return wings.trail(i, out); } }, clips: CLIPS, ability, stats: ev,
    dress() { wings.on(); }, off() { ability.on = false; if (act && H.act === act) H.act = null; act = null; },
    update(dt) { if (act) { if (H.act !== act) act = null; else { act.phase += dt*4.6; if (act.phase > 1.25) act.free = true; if (act.phase >= 3) { H.act = null; act = null; } } } if (ability.on) { if (V.left > 0) flicker(dt); else ability.on = false; } },
  };
};
