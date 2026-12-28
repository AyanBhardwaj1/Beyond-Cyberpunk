// Things of hard light that hold weight: floors, steps, walls, cages, ice. Shared by all suits: const P = await X.part('platforms').
//   P.put({ p: middle of the top (floors) or of the foot (walls), h: [half x, half y, half z], yaw, secs, style, owner, color, hp, grow }) -> slab, or null when none is left
//       style  'floor' (he stands on it, it counts as a bridge)   'wall' (bodies stop at it, eyes and aim go through)   'ice' (a floor, flat on the ground)
//   P.wall(p, yaw, wide, high, secs, o)     P.cage(p, r, high, secs, o) -> { list, who }, o.sides 6, o.who     P.stair(p, yaw, n, { rise, run, wide, secs, wait })   a flight of steps, one after the other
//   P.take(slab)  let it fade now   P.free(actor)  opens the cage round somebody   P.caged(actor) -> the cage or null   P.between(a, b) -> the wall that stands between two points, or null
//   P.crack(slab, n)  takes n from its hp, breaks it at 0: event `platform` { kind: 'break', p }   P.on(box) -> slab or null   P.near(p, r, style) -> slab   P.count   P.clear()
// The solids of the city never forget a box, so the boxes are lent out and taken back. They are marked as moving, with speed 0:
// the hero module then never takes one for a safe place to bring him back to.
import { hyp } from './len.js';
const MOST = 80, AWAY = -500, ICE = [.45, .85, 1.25], LIGHT = [.62, .92, 1.35], MIX = [0, 0, 0];
export default (W, X) => {
  const S = W.city.solid, spare = [], live = [], cages = [], waiting = [], byBox = new Map(), a4 = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; let made = 0, D = null, serial = 0;
  X.part?.('draw')?.then?.(d => { D = d; }, () => {});
  const lend = () => { let b = spare.pop(); if (!b) { if (made >= MOST) return null; made++; b = S.add({ c: [0, AWAY, 0], h: [.1, .1, .1], yaw: 0, kind: 'bridge', moving: true, vel: [0, 0, 0], ours: true }); } b.off = b.gone = false; return b; };
  const shape = (b, x, y, z, hx, hy, hz, yaw) => { b.h[0] = hx; b.h[1] = hy; b.h[2] = hz; b.yaw = yaw+9; S.move(b, x, y, z, yaw); };      // another yaw first, so that move() works its size out again
  const back = b => { b.off = b.gone = true; byBox.delete(b); S.move(b, 0, AWAY, 0, 0); if (W.hero.floor === b) W.hero.floor = null; spare.push(b); };
  const drop = i => { const s = live[i]; live[i] = live[live.length-1]; live.pop(); if (s.box) { back(s.box); s.box = null; } };

  let box = null; const at = (o, x, y, z) => { const c = box.c, C = box.cos, N = box.sin; o[0] = c[0]+x*C+z*N; o[1] = c[1]+y; o[2] = c[2]-x*N+z*C; }, over = s => !s.box || s.fade;

  const P = { list: live, get count() { return live.length; }, get made() { return made; },
    put({ p, h, yaw = 0, secs = 6, style = 'floor', owner = '', color, hp = 1, grow = .14, tag = null }) {
      if (live.length >= MOST) { let o = -1; for (let i = 0; i < live.length; i++) if (live[i].style !== 'wall' && W.hero.floor !== live[i].box && (o < 0 || live[i].t > live[o].t)) o = i; if (o < 0) return null; drop(o); }      // the oldest one he is not standing on gives way
      const b = lend(); if (!b) return null; b.kind = style === 'wall' ? 'rail' : 'bridge'; const y = style === 'wall' ? p[1]+h[1] : p[1]-h[1]; shape(b, p[0], y, p[2], h[0], h[1], h[2], yaw);
      const s = { box: b, style, owner, t: 0, secs, k: 0, grow, fade: 0, hp, hot: 1, color: color ?? (style === 'ice' ? ICE : LIGHT), seed: ++serial%97, tag, cage: null }; byBox.set(b, s); live.push(s); return s; },
    wall: (p, yaw, wide, high, secs = 5, o) => P.put({ p, h: [wide/2, high/2, .06], yaw, secs, style: 'wall', hp: 2, ...o }),
    cage(p, r, high, secs = 4, o = {}) { const n = o.sides ?? 6, w = r*Math.tan(Math.PI/n), l = []; for (let i = 0; i < n; i++) { const a = (o.yaw ?? 0)+i/n*Math.PI*2, s = P.wall([p[0]+Math.sin(a)*r, p[1], p[2]+Math.cos(a)*r], a, w*2+.04, high, secs, { hp: 3, owner: o.owner, color: o.color }); if (s) l.push(s); } const c = { list: l, who: o.who ?? null, p: [...p], r }; for (const s of l) s.cage = c; cages.push(c); return c; },
    stair(p, yaw, n, { rise = .4, run = .9, wide = 1.6, secs = 6, wait = .05, owner, color } = {}) { const x = Math.sin(yaw), z = Math.cos(yaw); for (let i = 0; i < n; i++) waiting.push({ at: i*wait, o: { p: [p[0]+x*run*(i+.5), p[1]+rise*(i+1), p[2]+z*run*(i+.5)], h: [wide/2, .06, run/2+.05], yaw, secs, owner, color } }); },
    take(s, quick = false) { if (s && !s.fade) s.fade = quick ? .6 : .001; },
    caged: a => { for (const c of cages) if (c.who === a) return c; return null; },
    free(a) { const c = P.caged(a); if (!c) return false; for (const s of c.list) { P.take(s, true); if (s.box) s.box.off = true; } cages.splice(cages.indexOf(c), 1); return true; },
    on: b => b ? byBox.get(b) ?? null : null,
    near(p, r, style) { let best = null; for (const s of live) { if (s.fade || style && s.style !== style || !s.box) continue; const c = s.box.c, d = hyp(c[0]-p[0], c[2]-p[2]); if (d < r && Math.abs(c[1]-p[1]) < 3) { r = d; best = s; } } return best; },
    // a wall crossed by the flat line from a to b, at the height of a's chest
    between(a, b) { for (const s of live) { if (s.style !== 'wall' || s.fade || !s.box) continue; const q = s.box, y = a[1]+1; if (Math.abs(y-q.c[1]) > q.h[1]+.3) continue; const ax = a[0]-q.c[0], az = a[2]-q.c[2], bx = b[0]-q.c[0], bz = b[2]-q.c[2], u = ax*q.cos-az*q.sin, w = ax*q.sin+az*q.cos, U = bx*q.cos-bz*q.sin, V = bx*q.sin+bz*q.cos; if (w*V > 0) continue; const x = u+(U-u)*(w/(w-V || 1)); if (Math.abs(x) < q.h[0]+.05) return s; } return null; },
    crack(s, n = 1) { if (!s || s.fade) return false; s.hot = 1; s.hp -= n; if (s.hp > 0) return false; const c = s.box.c, p = [c[0], c[1], c[2]]; P.take(s, true); s.box.off = true; W.emit('platform', { kind: 'break', p, style: s.style }); W.fx?.spark?.('parry', p, [0, 1, 0]); return true; },
    update(dt) {
      for (let i = waiting.length-1; i >= 0; i--) if ((waiting[i].at -= dt) <= 0) { const o = waiting[i].o; waiting.splice(i, 1); P.put(o); }
      for (let i = live.length-1; i >= 0; i--) { const s = live[i]; s.t += dt; s.hot = Math.max(0, s.hot-dt*2.4); if (!s.fade && s.t > s.secs) s.fade = .001; if (s.fade) { s.fade += dt/(s.style === 'ice' ? .8 : .28); if (s.fade > .5 && s.box && !s.box.off) s.box.off = true; if (s.fade >= 1) { drop(i); continue; } } s.k = Math.min(1, s.k+dt/s.grow); }
      for (let i = cages.length-1; i >= 0; i--) if (cages[i].list.every(over)) cages.splice(i, 1); },
    glow() {
      if (!D || !live.length) return; const e = W.cam.p; for (let i = 0; i < live.length; i++) { const s = live[i], b = s.box; if (!b) continue; const c = b.c, far = hyp(c[0]-e[0], c[1]-e[1], c[2]-e[2]); if (far > 95) continue; const last = s.secs-s.t, blink = !s.fade && last < .8 ? .55+.45*Math.sin(s.t*34) : 1, a = s.k*(1-s.fade)*blink, q = s.color, m = MIX, g = a*(.55+1.9*s.hot); box = b; m[0] = q[0]*g; m[1] = q[1]*g; m[2] = q[2]*g;
        const g0 = .4+.6*s.k, X0 = b.h[0]*g0, Z0 = b.h[2]*g0;
        if (s.style === 'wall') { const y1 = b.h[1]*(2*s.k-1); at(a4[0], -X0, -b.h[1], 0); at(a4[1], X0, -b.h[1], 0); at(a4[2], X0, y1, 0); at(a4[3], -X0, y1, 0); }
        else { at(a4[0], -X0, b.h[1], -Z0); at(a4[1], X0, b.h[1], -Z0); at(a4[2], X0, b.h[1], Z0); at(a4[3], -X0, b.h[1], Z0); }
        D.quad(a4[0], a4[1], a4[2], a4[3], m, s.style === 'ice' ? .30 : .16, s.seed, 15, 1);
        if (far < 45 && s.style !== 'ice') { const w = far < 18 ? 1.6 : 1.1; D.line(a4[0], a4[2], w, m, 0, .45, .45); D.line(a4[1], a4[3], w, m, 0, .45, .45); } } },      // the struts: a cross of thin light in every pane
    clear() { waiting.length = 0; cages.length = 0; for (let i = live.length-1; i >= 0; i--) drop(i); } };
  return P;
};
