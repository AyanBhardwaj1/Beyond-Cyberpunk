// STAND-IN hero: runs, jumps, orbits a camera. Dex replaces this; keep the fields other systems read (see ENGINE.md).
import { moveActor } from '../engine/solid.js';
import { clamp, damp, wrap } from '../engine/math.js';
export function createHero(W) {
  const s = W.city.spawn, H = { id: 'hero', team: 'hero', figure: 'halflight', p: [...s.p], v: [0, 0, 0], yaw: s.yaw, r: .34, h: 1.72, hp: 100, maxHp: 100, lumen: 60, state: 'ground', grounded: true, stealth: 0, seams: 1 };
  if (W.figures.Body && W.figures.defs.halflight) H.body = new W.figures.Body(W.figures.defs.halflight); W.actors.push(H); let yaw = s.yaw, pitch = -.12, dist = 4.6;
  H.update = dt => { const I = W.input, [x, z] = I.move, f = [Math.sin(yaw), Math.cos(yaw)], sp = I.down('dash') ? 9 : 5.2, w = [f[0]*z-f[1]*x, f[1]*z+f[0]*x]; H.v[0] = damp(H.v[0], w[0]*sp, 10, dt); H.v[2] = damp(H.v[2], w[1]*sp, 10, dt); if (I.hit('jump') && H.grounded) { H.v[1] = 8.5; H.grounded = false; } moveActor(W.city.solid, H, dt, { gravity: 22 }); if (Math.hypot(...w) > .1) H.yaw += wrap(Math.atan2(w[0], w[1])-H.yaw)*Math.min(1, dt*10); };
  H.camera = dt => { const [lx, ly] = W.input.look; yaw -= lx; pitch = clamp(pitch-ly, -1.2, 1.1); const d = [Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)], t = [H.p[0], H.p[1]+1.5, H.p[2]], h = W.city.solid.ray(t, d.map(q => -q), dist+.3), k = h ? Math.max(.6, h.t-.3) : dist; W.cam.p = t.map((q, i) => q-d[i]*k); W.cam.dir = d; W.cam.fov = 1.05; };
  return H;
}
