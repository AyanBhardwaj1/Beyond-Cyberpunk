// Walking for heavy things on four feet (the floor under a foot is asked for every fourth picture, and whenever it is about to step): each foot stays where it was put until the body has moved on, then takes one step with weight in it.
//   const L = createLegs(W, { hips: [[x, z] x4], lift, reach, onStep(i, p, speed) }) with feet in the order front left, front right, back left, back right
//   L.place(p, yaw)   puts every foot down at once      L.update(dt, p, v, yaw, spin)   L.feet[i] { p, up 0..1, u, down (true in the frame it lands) }   L.hold[i] = [x, y, z, speed] takes a foot away from walking
import { clamp, lerp } from '../engine/math.js';
const hyp = (x, z) => Math.sqrt(x*x+z*z);
export function createLegs(W, { hips, lift = .30, reach = .62, quick = 1, onStep }) {
  const S = W.city.solid, feet = hips.map(() => ({ p: [0, 0, 0], a: [0, 0, 0], b: [0, 0, 0], u: 1, secs: .3, up: 0, low: 0, down: false })), hold = hips.map(() => null), home = [0, 0, 0]; let turn = 0, wait = 0, tick = 0;
  const Q = new Float64Array(3), spot = (i, p, out, floor = true) => { const s = Math.sin(Q[0]), c = Math.cos(Q[0]), h = hips[i], x = h[0]*c+h[1]*s+Q[1], z = -h[0]*s+h[1]*c+Q[2]; out[0] = p[0]+x; out[2] = p[2]+z; if (!floor) { out[1] = feet[i].low; return out; } const g = S.ground(out[0], p[1]+1.1, out[2], 2.8); out[1] = feet[i].low = g ? g.p[1] : p[1]; return out; };
  const still = f => { for (let j = 0; j < 3; j++) f.a[j] = f.b[j] = f.p[j]; };
  const L = { feet, hold, moving: 0,
    place(p, yaw) { for (let i = 0; i < 4; i++) { const f = feet[i]; Q[0] = yaw; Q[1] = Q[2] = 0; spot(i, p, f.p); still(f); f.u = 1; f.up = 0; } },
    update(dt, p, v, yaw, spin = 0) {
      const sp = hyp(v[0], v[2]), go = sp+Math.abs(spin)*.9, run = clamp((sp-3)/7), secs = lerp(.44, .17, clamp(go/12))/quick, ahead = secs*.62+.05, need = lerp(.16, reach, clamp(go/7)); wait -= dt; tick++; let air = 0; L.moving = 0; Q[0] = yaw;
      for (const f of feet) if (f.u < 1) air++;
      for (let k = 0; k < 4; k++) { const i = (turn+k)%4, f = feet[i]; f.down = false; if (hold[i]) { const h = hold[i], e = 1-Math.exp(-dt*(h[3] ?? 14)); for (let j = 0; j < 3; j++) f.p[j] += (h[j]-f.p[j])*e; f.u = 1; f.up = 1; still(f); continue; }
        if (f.u < 1) { L.moving++; const rest = ahead*(1-f.u)*.9+.05; Q[1] = v[0]*rest; Q[2] = v[2]*rest; if (f.u < .7) { spot(i, p, home, (tick+i)%2 === 0); for (let j = 0; j < 3; j++) f.b[j] += (home[j]-f.b[j])*Math.min(1, dt*14); } f.u = Math.min(1, f.u+dt/f.secs); const u = f.u, e = u*u*(3-2*u); f.up = Math.sin(Math.PI*Math.pow(u, .8)); for (let j = 0; j < 3; j++) f.p[j] = lerp(f.a[j], f.b[j], e); f.p[1] += f.up*lift*(1+run*.7); if (f.u >= 1) { f.p[1] = f.b[1]; f.up = 0; f.down = true; onStep?.(i, f.p, sp); } continue; }
        f.up = 0; const pair = i === 0 || i === 3 ? 0 : 1, busy = feet[pair ? 0 : 1].u < 1 || feet[pair ? 3 : 2].u < 1, mate = feet[3-i]; if (busy || (run < .2 && air && !(sp > 1.5 && mate.u < 1 && mate.u > .35))) continue; Q[1] = v[0]*ahead; Q[2] = v[2]*ahead; const fresh = (tick+i)%4 === 0; spot(i, p, home, fresh); const d = hyp(home[0]-f.p[0], home[2]-f.p[2]); if (d < need && !(d > .07 && go < .1 && wait < 0) && Math.abs(home[1]-f.p[1]) < .35) continue; if (!fresh) spot(i, p, home); if (d > 5) for (let j = 0; j < 3; j++) f.p[j] = home[j];
        for (let j = 0; j < 3; j++) { f.a[j] = f.p[j]; f.b[j] = home[j]; } f.u = 0; f.secs = secs; air++; turn = (i+1)%4; wait = .35; } } };
  return L;
}
