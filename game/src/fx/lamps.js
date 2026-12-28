// The lamps that light rain, spray and mist. Each keeps its slot while it is near, and slots fade in and out, so nothing pops.
import { MAXF } from './glsl.js';
const at = [0, 0, 0];
export function createLamps(W) {
  const N = MAXF-4, P = new Float32Array(MAXF*4), C = new Float32Array(MAXF*3), slot = new Array(N).fill(null), gain = new Float32Array(N), want = new Array(N).fill(null), score = new Float32Array(N); let n = 0, tick = 0, fx = 0, fy = 0, fz = 0;
  const pick = l => { if (l.power < .01) return; const dx = l.p[0]-fx, dy = l.p[1]-fy, dz = l.p[2]-fz, s = l.power*l.gain/(dx*dx+dy*dy+dz*dz+40); if (n === N && s <= score[N-1]) return; let i = n < N ? n++ : N-1; while (i > 0 && score[i-1] < s) { score[i] = score[i-1]; want[i] = want[i-1]; i--; } score[i] = s; want[i] = l; };
  return { P, C, slot, gain,
    update(dt) {
      const c = W.cam; if (tick++%5 === 0) { const f = 11; fx = c.p[0]+c.dir[0]*f; fy = c.p[1]+c.dir[1]*f; fz = c.p[2]+c.dir[2]*f; n = 0; (at[0] = fx, at[1] = fy, at[2] = fz, W.city.eachLamp(at, 40, pick));
        for (let i = 0; i < n; i++) if (!slot.includes(want[i])) for (let k = 0; k < N; k++) if (!slot[k] || gain[k] < .02 && want.lastIndexOf(slot[k], n-1) < 0) { slot[k] = want[i]; gain[k] = 0; break; } }
      const e = 1-Math.exp(-dt*7); for (let i = 0; i < N; i++) { const l = slot[i]; if (!l) { P[i*4+3] = 0; continue; } const on = want.lastIndexOf(l, n-1) >= 0; gain[i] += ((on ? 1 : 0)-gain[i])*e; const k = gain[i]*l.power*l.gain; P[i*4] = l.p[0]; P[i*4+1] = l.p[1]; P[i*4+2] = l.p[2]; P[i*4+3] = k > .01 ? l.r : 0; C[i*3] = l.color[0]*k; C[i*3+1] = l.color[1]*k; C[i*3+2] = l.color[2]*k; }
      const F = W.light.flashes ?? []; for (let j = 0; j < 4; j++) { const f = F[F.length-1-j], i = N+j; if (!f) { P[i*4+3] = 0; continue; } const k = (1-f.age/f.life)*f.power; P[i*4] = f.p[0]; P[i*4+1] = f.p[1]; P[i*4+2] = f.p[2]; P[i*4+3] = f.r; C[i*3] = f.color[0]*k; C[i*3+1] = f.color[1]*k; C[i*3+2] = f.color[2]*k; }
    } };
}
