// The stump of Tenfold gets its light back, for good, at the end of mission 9: a warm line round every floor and a lamp under each.
//   const R = createRelight(W, X)      R.run(M)  a mission step (yield*): nine floors from the top, one a beat, then nothing until the next beat, which is the street's
//   R.k  how much of it is lit, 0..1      lit by itself while mission 9 is done and not being played again
// The lines go into the open world's own batch of light (W.world.guests): no draw call of its own. The lamps are ordinary lamps of the ward: they shine, he can drink them, they come back.
const FLOORS = 9, TOP = 69.2, STEP = 6.2, YAW = .14, MID = 178, BEAT = 60/96, WARM = [2.3, 1.12, .34], NOTE = [12, 10, 7, 5, 3, 0, -2, -5, -9];
export function createRelight(W, X) {
  const s = Math.sin(YAW), c = Math.cos(YAW), at = (x, y, z) => [x*c+z*s, y, MID-x*s+z*c], rows = [], R = { k: 0, down: 0 }; let going = false, hooked = false;
  for (let i = 0; i < FLOORS; i++) {
    // the slab as it stands: broken off somewhere on the south side, whole on the north
    const y = TOP-i*STEP, b = W.city.solid.boxes.find(q => q.kind === 'ledge' && Math.abs(q.c[1]+q.h[1]-y) < .12 && q.h[0] > 6 && q.h[2] > 1.2 && Math.hypot(q.c[0], q.c[2]-MID) < 17); if (!b) { rows.push(null); continue; }
    const dx = b.c[0], dz = b.c[2]-MID, u = dx*c-dz*s, v = dx*s+dz*c, x0 = u-b.h[0]-.05, x1 = u+b.h[0]+.05, z0 = v-b.h[2]-.05, z1 = v+b.h[2]+.05, e = [at(x0, y-.22, z0), at(x1, y-.22, z0), at(x1, y-.22, z1), at(x0, y-.22, z1)];
    const lamp = W.city.addLamp?.({ p: at(i%2 ? 7 : -7, y-1.1, z1-1.4), n: [0, -1, 0], color: [1, .60, .26], r: 15, gain: 8 }) ?? null; if (lamp) lamp.charge = lamp.power = 0; rows.push({ y, e, lamp, k: 0 });
  }
  // two more at the foot, for the people on the square
  const foot = [-10, 10].map(x => { const l = W.city.addLamp?.({ p: at(x, 21, 17.4), n: [0, -1, 0], color: [1, .62, .28], r: 24, gain: 26 }) ?? null; if (l) l.charge = l.power = 0; return l; });
  const hold = (l, k) => { if (l && k < 1 && Math.abs(l.charge-k) > .002) l.charge = k; };      // once it is fully lit it belongs to the ward
  const line = (K, a, b, w, k) => K.seg(a[0], a[1], a[2], b[0], b[1], b[2], w, WARM, k);
  const guest = { glow(K) {
    if (R.k <= 0) return; const e = W.cam.p, d = Math.hypot(e[0], e[2]-MID); if (d > 420) return; const w = Math.max(.055, d*.0011), far = 1-Math.max(0, d-260)/160;
    for (const r of rows) { if (!r || r.k <= 0) continue; const k = r.k*(.35+.65*(r.lamp?.power ?? 1))*far; for (let i = 0; i < 4; i++) line(K, r.e[i], r.e[(i+1)%4], w, k); }
  } };
  R.floors = rows; R.update = dt => {
    if (!hooked && W.world?.guests) { hooked = true; W.world.guests.push(guest); }
    const on = going || X.save.done.includes('nine') && X.run.on?.id !== 'nine'; let sum = 0;
    rows.forEach((r, i) => { if (!r) return; const to = on && (!going || i < R.down) ? 1 : 0; r.k = to > r.k ? Math.min(1, r.k+dt*3.2) : Math.max(0, r.k-dt*1.5); hold(r.lamp, r.k); sum += r.k; }); R.k = sum/FLOORS; for (const l of foot) hold(l, on && (!going || R.down >= FLOORS) ? Math.min(1, (l?.charge ?? 0)+dt*1.4) : 0);
  };
  R.run = function* (M) {
    going = true; R.down = 0; M.undo(() => { going = false; }); const mix = W.sound?.on && W.sound.mix;
    for (let i = 0; i < FLOORS; i++) { R.down = i+1; const r = rows[i], y = r?.y ?? TOP-i*STEP, p = at(0, y, 16); W.light.flash({ p: at(0, y-1, 18.5), color: [1, .64, .28], r: 20, power: 22, life: .7 }); try { mix?.shot?.('feltMid', { p, gain: .55, rate: 2**(NOTE[i]/12), ref: 30, wet: .5 }); } catch {} yield* M.wait(BEAT); }
    yield* M.wait(BEAT*.6);
  };
  return R;
}
