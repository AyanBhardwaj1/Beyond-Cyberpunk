// The lamps that light rain, spray and mist. Each keeps its slot while it is near, and slots fade in and out, so nothing pops.
// By day they count as little as the city lets them show (W.light.day.glow).
// Place, reach, strength and colour of every lamp of the city stand in one table by its number: reading them from the lamps themselves makes a new object for each decimal.
import { MAXF } from './glsl.js';
const at = [0, 0, 0], ROW = 8;
export function createLamps(W) {
  const N = MAXF-4, P = new Float32Array(MAXF*4), C = new Float32Array(MAXF*3), slot = new Array(N).fill(null), gain = new Float32Array(N), want = new Array(N).fill(null), score = new Float64Array(N), eye = new Float64Array(3), power = W.city.lampPower, D = new Float32Array(power.length*ROW); let n = 0, tick = 0, known = 0;
  const learn = () => { const L = W.city.lamps; for (; known < L.length; known++) { const l = L[known], o = known*ROW; for (let k = 0; k < 3; k++) { D[o+k] = l.p[k]; D[o+4+k] = l.color[k]; } D[o+3] = l.r; D[o+7] = l.gain; } };
  const pick = l => { const j = l.id, o = j*ROW, k = power[j]; if (k < 3) return; const dx = D[o]-eye[0], dy = D[o+1]-eye[1], dz = D[o+2]-eye[2], s = k*D[o+7]/(dx*dx+dy*dy+dz*dz+40); if (n === N && s <= score[N-1]) return; let i = n < N ? n++ : N-1; while (i > 0 && score[i-1] < s) { score[i] = score[i-1]; want[i] = want[i-1]; i--; } score[i] = s; want[i] = l; };
  return { P, C, slot, gain,
    update(dt) {
      const c = W.cam; if (tick++%5 === 0) { learn(); for (let i = 0; i < 3; i++) at[i] = eye[i] = c.p[i]+c.dir[i]*11; n = 0; W.city.eachLamp(at, 40, pick);
        for (let i = 0; i < n; i++) if (!slot.includes(want[i])) for (let k = 0; k < N; k++) if (!slot[k] || gain[k] < .02 && want.lastIndexOf(slot[k], n-1) < 0) { slot[k] = want[i]; gain[k] = 0; break; } }
      const e = 1-Math.exp(-dt*7), lit = (W.light.day?.glow ?? 1)/255; for (let i = 0; i < N; i++) { const l = slot[i]; if (!l) { P[i*4+3] = 0; continue; } const o = l.id*ROW, on = want.lastIndexOf(l, n-1) >= 0; gain[i] += ((on ? 1 : 0)-gain[i])*e; const k = gain[i]*power[l.id]*D[o+7]*lit; P[i*4] = D[o]; P[i*4+1] = D[o+1]; P[i*4+2] = D[o+2]; P[i*4+3] = k > .01 ? D[o+3] : 0; C[i*3] = D[o+4]*k; C[i*3+1] = D[o+5]*k; C[i*3+2] = D[o+6]*k; }
      const F = W.light.flashes ?? []; for (let j = 0; j < 4; j++) { const f = F[F.length-1-j], i = N+j; if (!f) { P[i*4+3] = 0; continue; } const k = (1-f.age/f.life)*f.power; P[i*4] = f.p[0]; P[i*4+1] = f.p[1]; P[i*4+2] = f.p[2]; P[i*4+3] = f.r; C[i*3] = f.color[0]*k; C[i*3+1] = f.color[1]*k; C[i*3+2] = f.color[2]*k; }
    } };
}
