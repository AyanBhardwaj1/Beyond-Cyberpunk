// Lightning, short and drawn as broken lines that jump to a new shape twelve times a second. A pool of 14, no garbage while they show.
//   const L = await X.part('bolts');   L.arc(p, q, { secs: .18, w: .03, color, high: 1.1 })     from one place to another, feet to feet, drawn at the height of the chest
//   L.sky(p, { secs: .30, w: .10, from: 60 })   out of the clouds onto a point, with two side branches       L.spark(p, r, secs)   a few short arcs round a point, for something that is charged
import { hyp } from './len.js';
const MOST = 14, STEPS = 9;
const hash = n => { const s = Math.sin(n*127.1)*43758.5453; return s-Math.floor(s)-.5; };
export default (W, X) => {
  const pool = [], P = {}; let D = null; X.part('draw').then(d => { D = d; });
  for (let i = 0; i < MOST; i++) pool.push({ on: false, kind: 0, a: [0, 0, 0], b: [0, 0, 0], t: 0, secs: 1, w: .03, c: [1, 1, 1], seed: i*17 });
  const add = (kind, a, b, high, o) => { let q = pool[0]; for (let i = 0; i < MOST; i++) { if (!pool[i].on) { q = pool[i]; break; } if (pool[i].t/pool[i].secs > q.t/q.secs) q = pool[i]; } q.on = true; q.kind = kind; for (let i = 0; i < 3; i++) { q.a[i] = a[i]; q.b[i] = b[i]; } q.a[1] += high; q.b[1] += kind === 1 ? 0 : high; q.t = 0; q.secs = o.secs ?? .18; q.w = o.w ?? .03; const c = o.color ?? X.H.suit.light; q.c[0] = c[0]; q.c[1] = c[1]; q.c[2] = c[2]; q.seed = (q.seed+7.3)%911; return q; };
  const NONE = {}, top = [0, 0, 0]; P.arc = (p, q, o = NONE) => add(0, p, q, o.high ?? 1.1, o); P.sky = (p, o = NONE) => { top[0] = p[0]+hash(p[0]+W.time)*9; top[1] = p[1]+(o.from ?? 60); top[2] = p[2]+hash(p[2]-W.time)*9; const q = add(1, top, p, 0, o); q.secs = o.secs ?? .30; q.w = o.w ?? .10; return q; }; P.spark = (p, r, secs = .3) => { const q = add(2, p, p, 0, NONE); q.b[0] = r; q.secs = secs; return q; };
  P.update = dt => { for (let i = 0; i < MOST; i++) { const q = pool[i]; if (q.on && (q.t += dt) >= q.secs) q.on = false; } };
  // one broken line: every joint off its place by a share of the length, both ends where they belong
  const broken = (q, ax, ay, az, bx, by, bz, w, k, n, bend, seed) => { const c = q.c, l = hyp(bx-ax, by-ay, bz-az)*bend; let px = ax, py = ay, pz = az; for (let i = 1; i <= n; i++) { const u = i/n, f = i === n ? 0 : l*(1-Math.abs(u-.5)), x = ax+(bx-ax)*u+hash(seed+i)*f, y = ay+(by-ay)*u+hash(seed+i+31)*f*.8, z = az+(bz-az)*u+hash(seed+i+67)*f; D.seg(px, py, pz, x, y, z, -w, c[0]*k, c[1]*k, c[2]*k, .1); D.seg(px, py, pz, x, y, z, -w*.35, 3*k, 3.2*k, 3.6*k, .1); px = x; py = y; pz = z; } };
  P.glow = () => { if (!D) return; for (let i = 0; i < MOST; i++) { const q = pool[i]; if (!q.on) continue; const a = q.a, b = q.b, seed = q.seed+Math.floor(q.t*12)*13.7, k = 5*(1-q.t/q.secs)*(.7+.6*Math.abs(hash(seed)));
      if (q.kind === 2) { for (let j = 0; j < 4; j++) { const r = b[0], s = seed+j*9.1; broken(q, a[0]+hash(s)*r, a[1]+hash(s+1)*r, a[2]+hash(s+2)*r, a[0]+hash(s+3)*r*2, a[1]+hash(s+4)*r*2, a[2]+hash(s+5)*r*2, .014, k*.8, 4, .30, s); } continue; }
      broken(q, a[0], a[1], a[2], b[0], b[1], b[2], q.w, k, q.kind ? 16 : STEPS, q.kind ? .06 : .16, seed);
      if (q.kind) for (let j = 1; j < 3; j++) { const u = .35+.2*j, x = a[0]+(b[0]-a[0])*u, y = a[1]+(b[1]-a[1])*u, z = a[2]+(b[2]-a[2])*u; broken(q, x, y, z, x+hash(seed+j)*22, y-9-6*j, z+hash(seed+j*5)*22, q.w*.4, k*.6, 7, .14, seed+j*40); } } };
  P.clear = () => { for (const q of pool) q.on = false; };
  return P;
};
