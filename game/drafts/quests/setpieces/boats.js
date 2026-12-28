// Follow My Feet (mission 3). The chase turned round: the one he hunted over the roofs goes first, over boats that have been cut loose, and he does what she does when she does it.
//   const Q = boats(M, first)       eight boats on the Copper Ditch, west of the quay. first: the boat she stands on at a checkpoint, -1 none, -2 go on as it is
//     Q.list[i]     { p: [x, deck, z], yaw, loose, load, sunk }        Q.on()   the boat he stands on, or -1        Q.here   the boat she stands on, or -1
//     Q.leap(i, to)   she jumps to boat i, or to a point               Q.loose(i)   the rope is cut: it begins to drift
//   A boat carries one. With him on it she ships water after a few steps of the count, and goes under. In the water he is put back on the last boat, and it has been baled out
const DECK = -3.62, WATER = -4.58, HALF = [1.25, .4, 2.75], WARM = [2.8, 1.35, .42];
// where they lie, which way they point, how they drift once they are loose, how long they carry him. swing: on a rope from the pier of the bridge. raft: a lighter, carries everybody
const PLACES = [
  { p: [-28.6, -96.4], yaw: .5, d: [-.30, -.05], hold: 5 }, { p: [-35.2, -101.2], yaw: 1.0, d: [-.38, .10], hold: 3.8 }, { p: [-41.9, -96.6], yaw: .3, d: [-.42, -.1], hold: 3.6 }, { p: [-48.6, -101], yaw: 1.2, d: [-.05, 0], hold: 13 },
  { p: [-56.6, -98], yaw: 1.5, swing: { x: -56.8, z: -98.6, r: 6.4, w: 1.0 }, d: [0, 0], hold: 5 }, { p: [-65, -99.4], yaw: 1.57, raft: true, d: [-1.75, 0], hold: 99 }, { p: [-94.5, -102.6], yaw: .9, d: [-.12, .06], hold: 6 }, { p: [-101.6, -103.6], yaw: .9, d: [0, 0], hold: 9 }];
const hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const HULL = B => { B.mat('wood').box(0, -.06, 0, 1.12, .05, 2.45, { cut: .1 }); for (const s of [-1, 1]) { B.box(s*1.18, .06, -.1, .06, .30, 2.45, { cut: .2 }); B.box(s*1.24, .34, -.1, .09, .035, 2.5, { cut: .3 }); B.box(s*.62, .06, 2.62, .62, .28, .06, { cut: .2, yaw: 0 }); } B.box(0, .10, -2.58, 1.18, .34, .06, { cut: .2 }); for (const z of [-1.5, 1.35]) B.box(0, .20, z, 1.12, .03, .17, { cut: .2 }); B.mat('dark').box(0, -.30, 0, 1.05, .20, 2.4, { cut: .3 }); B.mat('cloth').box(.55, .06, -.4, .34, .12, .42, { cut: .4 }); B.mat('iron').bar([-.9, .1, -2.3], [-.9, 1.35, -2.3], .03); B.box(-.9, 1.42, -2.3, .09, .02, .09, { cut: .3 }); B.mat('warm').box(-.9, 1.24, -2.3, .055, .11, .055, { cut: .3 }); };
const RAFT = B => { B.mat('wood'); for (let i = 0; i < 9; i++) B.box(-2+i*.5, -.05, 0, .235, .05, 3.2, { cut: .1 }); B.mat('dark').box(0, -.35, 0, 2.15, .24, 3.1, { cut: .3 }); B.mat('cloth').box(-1.35, .32, 1.9, .55, .36, .7, { cut: .3 }); B.box(-1.2, .28, .3, .6, .32, .6, { cut: .3 }); B.mat('wood').box(1.45, .30, -2.1, .42, .34, .42, { cut: .1 }); B.mat('iron').bar([2.0, 0, 2.9], [2.0, .5, 2.9], .06); };
const ring = (W, name, p, gain = 1, rate = 1, ref = 14) => { const m = W.sound?.on && W.sound.mix; try { m?.shot?.(name, { p: [...p], gain, rate, ref, wet: .4 }); } catch {} };
let MESH = null; const pool = [];
// the boats of the ward that go up and down here wait further west, out of the way. Called from the start of the mission: only one that nobody sees is moved
export function clearWay(M) {
  const { W, H } = M, B = W.life?.boats; if (!B?.list) return; const mine = B.list.filter(b => b.lane === 2); let t = 0; M.last(() => { B.run = 1; });
  M.guard(dt => { if ((t -= dt) > 0) return; t = .5; let busy = 0; for (const b of mine) { if (b.x < -122) continue; busy++; const p = [b.x, b.y+1, b.z]; if (!(M.dist(p, H.p) > 45 && (W.ai.civs.hidden(p) || M.dist(p, H.p) > 140))) continue; const old = b.shift, Q = b.line.make(); for (let k = 1; k < 60; k++) { Q.t = B.clock+old+k*b.line.round/60; b.line.clockAt(Q); b.line.go(Q); if (Q.x < -135 && Q.x > -210 && !mine.some(c => c !== b && Math.hypot(c.x-Q.x, c.z-Q.z) < 16)) { b.shift = old+k*b.line.round/60; break; } } } if (!busy) B.run = 0; });
}

export function boats(M, first = -1) {
  const { W, H, cast } = M, solid = W.city.solid; let Q = M.get('boats');
  if (!Q) { Q = M.set('boats', build()); M.last(() => { Q.gone = true; for (const b of Q.list) { b.box.off = true; solid.move(b.box, 0, -500-b.i*3, 0, 0); b.box.vel.fill(0); } const l = W.world?.guests, i = l?.indexOf(Q.guest) ?? -1; if (i >= 0) l.splice(i, 1); }); }
  // first -2: the next stage goes on with everything as it is. Otherwise a checkpoint: everything ahead of her lies where it lay
  if (first === -2) { M.guard(step); return Q; } Q.home = true;
  Q.here = first; Q.fly = null; Q.last = Math.max(0, first); for (const b of Q.list) { b.x = b.at.p[0]; b.z = b.at.p[1]; b.yaw = b.at.yaw; b.load = 0; b.dip = 0; b.sunk = false; b.loose = b.i < first; b.t = 0; b.wet = 0; b.y = DECK; put(b, 0); }
  Q.a = null; M.guard(step); return Q;

  function build() {
    const K = W.world?.K; if (K?.mesh && W.G) MESH ??= [K.mesh(HULL), K.mesh(RAFT)];
    const list = PLACES.map((at, i) => { const raft = !!at.raft, box = pool[i] ??= solid.add({ c: [0, -500-i*3, 0], h: raft ? [2.2, .4, 3.2] : [...HALF], yaw: 0, kind: 'ledge', block: -1, moving: true, vel: [0, 0, 0], step: [0, 0, 0, 0] }); box.off = false; return { i, at, box, raft, p: [at.p[0], DECK, at.p[1]], x: at.p[0], z: at.p[1], y: DECK, yaw: at.yaw, to: new Float64Array(4), it: MESH ? K.item(MESH[raft ? 1 : 0], [at.p[0], DECK, at.p[1]], at.yaw, { reach: 190, power: raft ? 0 : .8 }) : null }; });
    const Q = { list, here: -1, last: 0, fly: null, a: null, on: () => { const b = H.grounded ? H.floor : null; if (b) for (let i = 0; i < list.length; i++) if (list[i].box === b) return i; return -1; }, loose: i => { const b = list[i]; if (b.loose) return; b.loose = true; b.t = 0; ring(W, 'tick', [b.x, b.y+.6, b.z], .6, .5, 8); ring(W, 'scrape', [b.x, b.y, b.z], .35, .7, 8); W.fx?.spark?.('light', [b.x, b.y+.5, b.z], [0, 1, 0]); },
      // she leaps, and lands where the boat will be
      leap: (i, to) => { const a = Q.a, b = to ? null : list[i]; Q.fly = { i: to ? -1 : i, to }; const t = to ?? [b.x, b.y, b.z], pt = Object.assign([t[0], t[1], t[2]], { leap: true }); Q.here = -1; cast.course(a, [pt], () => 6); },
      guest: { draw(vp, K) { for (let i = 0; i < list.length; i++) { const b = list[i], it = b.it; if (!it) continue; it.p[0] = b.x; it.p[1] = b.y; it.p[2] = b.z; it.yaw = b.yaw; K.place(it); K.move(it, 0, 1, 0, 0, 0, 0, 0, b.pitch ?? 0); K.solid(vp, it); } }, glow(K) { const t = W.time; for (let i = 0; i < list.length; i++) { const b = list[i]; if (b.raft || b.wet > .8) continue; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = b.x-.9*c-2.3*s, z = b.z+.9*s-2.3*c, k = (1-b.wet)*(1+.06*Math.sin(t*6+b.i*2)); K.spot(x, b.y+1.24, z, 1.0, WARM, .22*k); K.spot(x, b.y+1.24, z, .26, WARM, 1.1*k); } } } };
    W.world?.guests?.push(Q.guest); return Q;
  }
  function put(b, dt) {
    const c = b.box.c, h = b.box.h[1], x = b.x, y = b.y-h, z = b.z, far = !dt || hyp(x-c[0], y-c[1], z-c[2]) > 4, v = b.box.vel, s = b.box.step, i = far ? 0 : 1/dt; v[0] = (x-c[0])*i; v[1] = (y-c[1])*i; v[2] = (z-c[2])*i; s[0] = far ? 0 : x-c[0]; s[1] = far ? 0 : y-c[1]; s[2] = far ? 0 : z-c[2]; s[3] = far ? 0 : b.yaw-(b.box.yaw || 0);
    b.dx = s[0]; b.dy = s[1]; b.dz = s[2]; b.to[0] = x; b.to[1] = y; b.to[2] = z; b.to[3] = b.yaw; solid.moveTo(b.box, b.to); b.p[0] = x; b.p[1] = b.y; b.p[2] = z;
  }
  function step(dt) {
    const k = Q.on(), t = W.time; if (k >= 0) { if (k !== Q.was) ring(W, 'tom0', H.p, .7, .8, 9); Q.last = k; } Q.was = k;
    for (let i = 0; i < Q.list.length; i++) {
      const b = Q.list[i], g = b.at, him = b.i === k; b.t += dt; if (him && !b.loose) Q.loose(b.i);
      if (g.swing) { const s = g.swing, q = Math.sin((Q.sw = (Q.sw ?? 0)+dt)*s.w); b.x = s.x+Math.sin(q*.55)*1.5; b.z = s.z+Math.sin(q*1.1)*s.r*.62; b.yaw = 1.5+q*.45; b.near = q; } else if (b.loose) { const v = clamp(b.t/1.6), stop = b.raft && b.x < -90.5; if (!stop) { b.x += g.d[0]*v*dt; b.z += g.d[1]*v*dt; } if (!b.raft) b.yaw += .05*v*dt*(b.i%2 ? 1 : -1); }
      // it carries him for a few steps of the count, then the water comes over the side
      if (him && !b.raft) b.load += dt; else b.load = Math.max(0, b.load-dt*1.2); const over = Math.max(0, b.load-g.hold); b.wet = clamp(over/1.5); b.dip += (((him ? .10 : 0)+(b.i === Q.here ? .04 : 0)+over*over*.42)-b.dip)*Math.min(1, dt*4); if (b.held) b.dip = Math.max(b.dip, b.held);
      b.y = DECK-Math.min(1.7, b.dip)+Math.sin(t*1.2+b.i*1.9)*.03; b.pitch = Math.sin(t*.9+b.i)*.02+Math.min(.22, b.dip*.2)+(b.held ? b.held*.14 : 0); put(b, dt);
    }
    // she stands on hers, and it carries her
    const a = Q.a; if (a && !a.gone) {
      a.hp = a.maxHp; a.alert = 0; const m = a.m; if (Q.fly) { const f = Q.fly, b = f.i >= 0 ? Q.list[f.i] : null; if (b && m.hop > 0) { m.hx = b.x; m.hz = b.z; } const s = cast.live.get(a); if (s?.done && !(m.hop > 0) && a.grounded) { Q.fly = null; Q.here = f.i; cast.stop(a); cast.live.delete(a); a.scripted = true; if (b) ring(W, 'tom1', a.p, .45, 1.1, 9); } }
      else if (Q.here >= 0) { const b = Q.list[Q.here]; a.p[0] += b.dx; a.p[2] += b.dz; const x = b.x-a.p[0], z = b.z-a.p[2], d = hyp(x, z); if (d > 1) { a.p[0] += x/d*(d-1); a.p[2] += z/d*(d-1); } a.p[1] = b.y+.01; a.v[0] = a.v[1] = a.v[2] = 0; a.grounded = true; }
    }
    // whoever falls into the water is put back on the last boat he stood on, and it floats again
    const b = Q.list[Q.last], o = H.move.safe; if (b && Q.home !== false) { o.p[0] = b.x; o.p[1] = b.y+.05; o.p[2] = b.z; o.yaw = -1.57; if (k < 0 && H.move.wet) b.load = 0; }
  }
}
