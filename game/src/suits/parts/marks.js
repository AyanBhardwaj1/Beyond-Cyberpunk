// People he sees through the walls: the nearest eight of the Choir within reach, for some seconds, in one colour.
//   const M = await X.part('marks');   M.show(o)   o is one fixed object of the suit, only read: { r 40, secs 8, color [r, g, b], strength 1 }      M.count, M.left, M.who[0..count-1]   M.stop()
// With W.fx.show (the outlines of the sense view, see src/fx/screen.js) their whole outline shines; as long as the effects do not have it, four small corners stand round each of them.
import { clamp } from '../../engine/math.js';
import { hyp } from './len.js';
import { Q, stroke } from './pen.js';
const MOST = 8;
export default (W, X) => {
  const { H } = X, st = new Float64Array(6), far = new Float64Array(MOST), tint = new Float64Array(3), who = new Array(MOST).fill(null), M = { left: 0, count: 0, who }; let D = null; X.part('draw').then(d => { D = d; });      // st: 0 seconds in, 1 till the next look, 2 reach, 3 length, 4 strength, 5 shown now
  M.show = o => { st[0] = st[1] = 0; st[2] = o.r ?? 40; st[3] = M.left = o.secs ?? 8; st[4] = o.strength ?? 1; for (let i = 0; i < 3; i++) tint[i] = o.color[i]; find(); return M.count; };
  M.stop = () => { M.left = M.count = 0; st[5] = 0; for (let i = 0; i < MOST; i++) who[i] = null; const s = W.fx?.show; if (s) s.k = 0; }; M.clear = M.stop;
  function find() { const all = W.actors; let n = 0; for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.team !== 'choir' || a.dead || a.hidden) continue; const x = a.p[0]-H.p[0], y = a.p[1]-H.p[1], z = a.p[2]-H.p[2], q = x*x+y*y+z*z; if (q > st[2]*st[2] || n === MOST && q >= far[n-1]) continue; let k = n < MOST ? n++ : n-1; while (k > 0 && far[k-1] > q) { far[k] = far[k-1]; who[k] = who[k-1]; k--; } far[k] = q; who[k] = a; } M.count = n; for (; n < MOST; n++) who[n] = null; }
  M.update = dt => { if (!(M.left > 0)) return; st[0] += dt; M.left = st[3]-st[0]; if (M.left <= 0 || H.hp <= 0) { M.stop(); return; } if ((st[1] -= dt) <= 0) { st[1] = .15; find(); } st[5] = clamp(st[0]*4)*clamp(M.left*1.5)*st[4];
    const s = W.fx?.show; if (s) { s.k = st[5]*.36; s.r = st[2]; for (let i = 0; i < 3; i++) s.tint[i] = tint[i]; } };
  function corners(a) { const e = W.cam.p, dx = a.p[0]-e[0], dz = a.p[2]-e[2], l = hyp(dx, dz) || 1, r = .46, ux = dz/l*r, uz = -dx/l*r, x = a.p[0], y = a.p[1]+(a.act?.name === 'lying' ? .3 : (a.h ?? 1.72)*.56), z = a.p[2], h = .86, m = .32; for (let i = 0; i < 4; i++) { const sx = i&1 ? 1 : -1, sy = i&2 ? 1 : -1, px = x+sx*ux, py = y+sy*h, pz = z+sx*uz; Q[0] = px; Q[1] = Q[4] = py; Q[2] = pz; Q[3] = px-sx*ux*m*1.6; Q[5] = pz-sx*uz*m*1.6; stroke(D); Q[3] = px; Q[4] = py-sy*h*m; Q[5] = pz; stroke(D); } }
  M.glow = () => { if (!D || !(st[5] > .01) || W.fx?.show) return; const g = 2.4*st[5]; Q[6] = 1.6; Q[7] = tint[0]*g; Q[8] = tint[1]*g; Q[9] = tint[2]*g; Q[10] = .9; for (let i = 0; i < M.count; i++) { const a = who[i]; if (a && !a.dead && !a.hidden) corners(a); } };
  return M;
};
