// Things he throws: pins, rods, hooks, shields, boxes. They fly, stick to a wall or to somebody, ring, burst. No allocation while they fly: a pool of 24.
//   const T = await X.part('throws');   T.at(range, cone) -> { p, who }   what he means: somebody ahead of him, else where the camera looks (one object, read it at once)
//   T.throw({ from, to: point, who: actor or null, v: 34 (m/s), g: 9 (fall), kind, r: .12, life: 6 (s after sticking), hit(o, actor), stick(o), tick(o, dt), end(o), color: [r, g, b], size }) -> o, or null
//   o: { p, v, n (away from what it sticks to), on: 0 free, 1 flying, 2 stuck in the world, 3 stuck to o.who, t (s since thrown), stuck (s since it stuck), data }
//   T.drop(o)  take it away   T.list   T.clear()          drawn as a spark with a tail while it flies and a small star while it sticks; a suit that draws its own passes color null
import { hyp } from './len.js';
const MOST = 24;
export default (W, X) => {
  const H = X.H, S = W.city.solid, pool = [], P = { list: pool }, aim = { p: [0, 0, 0], who: null }, from = [0, 0, 0], dir = [0, 0, 0]; let D = null; X.part('draw').then(d => { D = d; });
  for (let i = 0; i < MOST; i++) pool.push({ p: [0, 0, 0], v: [0, 0, 0], n: [0, 1, 0], off: [0, 0, 0], on: 0, t: 0, stuck: 0, who: null, target: null, g: 9, r: .12, life: 6, kind: '', color: null, size: 1, data: null, hit: null, stick: null, tick: null, end: null });
  const foe = a => a.team === 'choir' && !a.dead && a.hp > 0, chest = (a, o) => { o[0] = a.p[0]; o[1] = a.p[1]+(a.h ?? 1.72)*.68; o[2] = a.p[2]; return o; };
  P.at = (range = 26, cone = .30) => { const c = W.cam, d = c.dir; from[0] = H.p[0]; from[1] = H.p[1]+1.45; from[2] = H.p[2]; let best = 1e9; aim.who = null; for (const a of W.actors) { if (!foe(a)) continue; const x = a.p[0]-from[0], y = a.p[1]+1.1-from[1], z = a.p[2]-from[2], l = hyp(x, y, z); if (l > range || l < .3) continue; const k = Math.acos(Math.max(-1, Math.min(1, (x*d[0]+y*d[1]+z*d[2])/l))); if (k > cone && l > 3.2) continue; const s = k*14+l*.35; if (s < best) { chest(a, dir); if (S.clear(from, dir)) { best = s; aim.who = a; } } }
    if (aim.who) chest(aim.who, aim.p); else { const h = S.ray(c.p, d, range+8), t = h ? h.t : range+4; for (let i = 0; i < 3; i++) aim.p[i] = c.p[i]+d[i]*t; } return aim; };
  P.throw = o => { let q = pool.find(e => !e.on); if (!q) { q = pool[0]; for (const e of pool) if (e.t > q.t) q = e; P.drop(q); } const f = o.from ?? from; const x = o.to[0]-f[0], y = o.to[1]-f[1], z = o.to[2]-f[2], l = hyp(x, y, z) || 1, v = o.v ?? 34, t = l/v; q.g = o.g ?? 9; for (let i = 0; i < 3; i++) q.p[i] = f[i]; q.v[0] = x/t; q.v[1] = y/t+q.g*t*.5; q.v[2] = z/t;
    q.on = 1; q.t = q.stuck = 0; q.who = null; q.target = o.who ?? null; q.r = o.r ?? .12; q.life = o.life ?? 6; q.kind = o.kind ?? ''; q.color = o.color === undefined ? H.suit.light : o.color; q.size = o.size ?? 1; q.data = o.data ?? null; q.hit = o.hit ?? null; q.stick = o.stick ?? null; q.tick = o.tick ?? null; q.end = o.end ?? null; return q; };
  P.drop = q => { if (!q.on) return; q.on = 0; const e = q.end; q.end = null; e?.(q); q.who = q.target = null; };
  P.update = dt => { for (let w = 0; w < MOST; w++) { const q = pool[w]; if (!q.on) continue; q.t += dt;
      if (q.on === 1) { if (q.target && !q.target.dead) { chest(q.target, dir); const x = dir[0]-q.p[0], z = dir[2]-q.p[2], l = hyp(x, z) || 1, s = hyp(q.v[0], q.v[2]), k = Math.min(1, dt*7); q.v[0] += (x/l*s-q.v[0])*k; q.v[2] += (z/l*s-q.v[2])*k; } q.v[1] -= q.g*dt; const s = hyp(q.v[0], q.v[1], q.v[2]), step = s*dt; for (let i = 0; i < 3; i++) dir[i] = q.v[i]/(s || 1);
        let near = null, best = step+q.r; for (let n = 0; n < W.actors.length; n++) { const a = W.actors[n]; if (!foe(a)) continue; const h = a.h ?? 1.72, x = a.p[0]-q.p[0], z = a.p[2]-q.p[2], along = Math.max(0, Math.min(step, x*dir[0]+z*dir[2]+(a.p[1]+h*.6-q.p[1])*dir[1])), px = q.p[0]+dir[0]*along-a.p[0], pz = q.p[2]+dir[2]*along-a.p[2], py = q.p[1]+dir[1]*along-a.p[1]; if (px*px+pz*pz < (.42+q.r)**2 && py > -.1 && py < h+.15 && along < best) { best = along; near = a; } }
        const hit = S.ray(q.p, dir, near ? best : step+q.r); if (hit && (!near || hit.t < best)) { for (let i = 0; i < 3; i++) { q.p[i] += dir[i]*Math.max(0, hit.t-.03); q.n[i] = hit.n[i]; } q.on = 2; q.v[0] = q.v[1] = q.v[2] = 0; q.stick?.(q); }
        else if (near) { for (let i = 0; i < 3; i++) { q.p[i] += dir[i]*best; q.n[i] = -dir[i]; q.off[i] = q.p[i]-near.p[i]; } q.on = 3; q.who = near; const n = q.hit?.(q, near); if (n === false) P.drop(q); }
        else { for (let i = 0; i < 3; i++) q.p[i] += dir[i]*step; if (q.t > 5 || q.p[1] < -30) P.drop(q); } }
      else { q.stuck += dt; if (q.on === 3) { if (!q.who || q.who.dead) q.on = 2; else for (let i = 0; i < 3; i++) q.p[i] = q.who.p[i]+q.off[i]; } if (q.stuck > q.life) { P.drop(q); continue; } }
      if (q.on) q.tick?.(q, dt); } };
  P.glow = () => { if (!D) return; for (let w = 0; w < MOST; w++) { const q = pool[w]; if (!q.on || !q.color) continue; const c = q.color, k = q.size, p = q.p; if (q.on === 1) { const l = .030*k; D.seg(p[0]-q.v[0]*l, p[1]-q.v[1]*l, p[2]-q.v[2]*l, p[0], p[1], p[2], -.035*k, c[0]*4, c[1]*4, c[2]*4, .1, 0, 1); }
      else { const s = (.05+.025*Math.sin(q.stuck*21))*k; for (let i = 0; i < 3; i++) D.seg(p[0]-(i === 0)*s, p[1]-(i === 1)*s, p[2]-(i === 2)*s, p[0]+(i === 0)*s, p[1]+(i === 1)*s, p[2]+(i === 2)*s, -.022*k, c[0]*5, c[1]*5, c[2]*5, .25); } } };
  P.clear = () => { for (const q of pool) if (q.on) { q.end = null; P.drop(q); } };
  return P;
};
