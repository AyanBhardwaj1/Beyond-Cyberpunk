// Walking for heavy things on four feet: each foot stays where it was put until the body has moved on, then takes one step with weight in it.
//   const L = createLegs(W, { hips: [[x, z] x4], lift, reach, onStep(i, p, speed) }) with feet in the order front left, front right, back left, back right
//   L.place(p, yaw)   puts every foot down at once      L.update(dt, p, v, yaw, spin)   L.feet[i] { p, up 0..1, u, down (true in the frame it lands) }   L.hold[i] = [x, y, z, speed] takes a foot away from walking
import { clamp, lerp } from '../engine/math.js';
export function createLegs(W, { hips, lift = .30, reach = .62, quick = 1, onStep }) {
  const S = W.city.solid, feet = hips.map(() => ({ p: [0, 0, 0], a: [0, 0, 0], b: [0, 0, 0], u: 1, secs: .3, up: 0, down: false })), hold = hips.map(() => null), home = [0, 0, 0]; let turn = 0, wait = 0;
  const spot = (i, p, yaw, vx, vz, out) => { const s = Math.sin(yaw), c = Math.cos(yaw), h = hips[i], x = h[0]*c+h[1]*s+vx, z = -h[0]*s+h[1]*c+vz; out[0] = p[0]+x; out[2] = p[2]+z; const g = S.ground(out[0], p[1]+1.1, out[2], 2.8); out[1] = g ? g.p[1] : p[1]; return out; };
  const still = f => { for (let j = 0; j < 3; j++) f.a[j] = f.b[j] = f.p[j]; };
  const L = { feet, hold, moving: 0,
    place(p, yaw) { for (let i = 0; i < 4; i++) { const f = feet[i]; spot(i, p, yaw, 0, 0, f.p); still(f); f.u = 1; f.up = 0; } },
    update(dt, p, v, yaw, spin = 0) {
      const sp = Math.hypot(v[0], v[2]), go = sp+Math.abs(spin)*.9, run = clamp((sp-3)/7), secs = lerp(.44, .17, clamp(go/12))/quick, ahead = secs*.62+.05, need = lerp(.16, reach, clamp(go/7)); wait -= dt; let air = 0; L.moving = 0;
      for (const f of feet) if (f.u < 1) air++;
      for (let k = 0; k < 4; k++) { const i = (turn+k)%4, f = feet[i]; f.down = false; if (hold[i]) { const h = hold[i], e = 1-Math.exp(-dt*(h[3] ?? 14)); for (let j = 0; j < 3; j++) f.p[j] += (h[j]-f.p[j])*e; f.u = 1; f.up = 1; still(f); continue; }
        if (f.u < 1) { L.moving++; const rest = ahead*(1-f.u)*.9+.05; spot(i, p, yaw, v[0]*rest, v[2]*rest, home); if (f.u < .7) for (let j = 0; j < 3; j++) f.b[j] += (home[j]-f.b[j])*Math.min(1, dt*14); f.u = Math.min(1, f.u+dt/f.secs); const u = f.u, e = u*u*(3-2*u); f.up = Math.sin(Math.PI*Math.pow(u, .8)); for (let j = 0; j < 3; j++) f.p[j] = lerp(f.a[j], f.b[j], e); f.p[1] += f.up*lift*(1+run*.7); if (f.u >= 1) { f.p[1] = f.b[1]; f.up = 0; f.down = true; onStep?.(i, f.p, sp); } continue; }
        f.up = 0; const pair = i === 0 || i === 3 ? 0 : 1, busy = feet[pair ? 0 : 1].u < 1 || feet[pair ? 3 : 2].u < 1, mate = feet[3-i]; if (busy || (run < .2 && air && !(sp > 1.5 && mate.u < 1 && mate.u > .35))) continue; spot(i, p, yaw, v[0]*ahead, v[2]*ahead, home); const d = Math.hypot(home[0]-f.p[0], home[2]-f.p[2]); if (d < need && !(d > .07 && go < .1 && wait < 0) && Math.abs(home[1]-f.p[1]) < .35) continue; if (d > 5) for (let j = 0; j < 3; j++) f.p[j] = home[j];
        for (let j = 0; j < 3; j++) { f.a[j] = f.p[j]; f.b[j] = home[j]; } f.u = 0; f.secs = secs; air++; turn = (i+1)%4; wait = .35; } } };
  return L;
}
