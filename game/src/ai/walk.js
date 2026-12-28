// Moving one body through the city: paths, hops, keeping apart, never sliding, never stuck.
import { moveActor } from '../engine/solid.js';
import { clamp, wrap } from '../engine/math.js';
import { hypot, TYPE } from './tune.js';
const G = 22, LOOSE = { crate: 1, canopy: 1, rail: 1, post: 1, sign: 1 };
export function createWalk(W, nav, rand) {
  const solid = W.city.solid, tmp = [0, 0, 0], A = [0, 0, 0], B = [0, 0, 0], opt = { gravity: .5 }; opt.gravity = G;
  const WAY = new Float64Array(2), firm = a => { const x = WAY[0], z = WAY[1]; const n = M.node(a); if (n < 0) return M.floor(a.p, a.p[0]+x*.95, a.p[2]+z*.95); tmp[0] = a.p[0]+x*.95; tmp[1] = a.p[1]; tmp[2] = a.p[2]+z*.95; const b = nav.node(tmp, 0, .9); return b >= 0 ? b === n || nav.line(n, b) : M.floor(a.p, a.p[0]+x*.95, a.p[2]+z*.95); };
  const M = {
    setup(a) { a.m = { mode: 0, goal: [0, 0, 0], speed: 0, path: null, i: 0, job: null, wx: 0, wz: 0, face: null, hop: 0, hopT: 0, node: -1, ask: 0, nx: 1e9, nz: 1e9, px: a.p[0], pz: a.p[2], sp: 0, fwd: 0, side: 0, turn: 0, stuck: 0, tries: 0, near: .35, aim: .5, acc: 0, sx: 0, sz: 0, fails: 0, checkT: 0, cx: a.p[0], cz: a.p[2], ox: a.p[0], oz: a.p[2], edge: false, off: 0, rest: 0, gait: 0, dirX: 0, dirZ: 0, trust: false, jamT: 0, hx: 0, hz: 0, open: false, land: 0, look: 0, press: 0, leapt: -9 }; },
    // node -1: not asked yet; -2: asked, the map has nothing here (a crate, an awning): asked again after a step or a quarter of a second, not every frame
    node(a) { const m = a.m; if (m.node === -1 || (m.node < 0 && ++m.ask > 15) || Math.abs(a.p[0]-m.nx) > .3 || Math.abs(a.p[2]-m.nz) > .3) { m.node = nav.node(a.p, 2, 1.3); m.ask = 0; if (m.node < 0) m.node = -2; m.nx = a.p[0]; m.nz = a.p[2]; m.edge = M.near(a.p); } return m.node; },
    // is there a drop within one step? Asked once for every bit of way, so standing in the open costs nothing
    near(p) { for (let i = 0; i < 8; i++) { const x = p[0]+Math.sin(i*.7854)*.75, z = p[2]+Math.cos(i*.7854)*.75; tmp[0] = x; tmp[1] = p[1]; tmp[2] = z; if (nav.node(tmp, 0, .9) < 0 && M.drop(x, p[1], z)) return true; } return false; },
    // walk to a point. Calling it again with nearly the same point keeps the current path
    go(a, x, y, z, speed, near = .35) {
      const m = a.m; m.speed = speed; m.near = near; if (m.mode === 1 && (m.goal[0]-x)**2+(m.goal[2]-z)**2 < .5) return; m.mode = 1; m.goal[0] = x; m.goal[1] = y; m.goal[2] = z; m.tries = 0; M.ask(a);
    },
    ask(a) { const m = a.m; if (m.job) m.job.dead = true; m.stuck = 0; const job = m.job = nav.path(a.p, m.goal, pts => { if (m.job !== job) return; m.job = null; m.path = pts; m.i = 0; if (!pts) { m.mode = 0; m.fails++; } }); },
    stop(a) { const m = a.m; if (!m) return; if (m.job) { m.job.dead = true; m.job = null; } m.mode = 0; m.path = null; m.wx = m.wz = 0; },
    // steer directly with a wished velocity (used in fights), kept off ledges and out of water. trust: the way comes from the map, so it needs no check
    // hold(a) and then m.wx, m.wz = .. does the same without making garbage
    hold(a, trust) { const m = a.m; if (m.mode === 1) M.stop(a); m.mode = 2; m.trust = trust; },
    drive(a, x, z, trust = false) { const m = a.m; if (m.mode === 1) M.stop(a); m.mode = 2; m.trust = trust; m.wx = x; m.wz = z; },
    done: a => a.m.mode !== 1, face(a, yaw) { a.m.face = yaw; },
    lookAt(a, x, z) { a.m.face = Math.atan2(x-a.p[0], z-a.p[2]); },
    leap(a, q) { // throw the body along an arc that ends on q
      const m = a.m, dy = q[1]-a.p[1], dx = q[0]-a.p[0], dz = q[2]-a.p[2], d = hypot(dx, dz); A[0] = a.p[0]; A[1] = a.p[1]+.35; A[2] = a.p[2]; B[0] = q[0]; B[1] = Math.max(a.p[1], q[1])+.35; B[2] = q[2]; A[1] = B[1];
      const apex = Math.max(0, dy)+(solid.clear(A, B) ? .38 : 1.5), vy = Math.sqrt(2*G*apex), T = (vy+Math.sqrt(Math.max(0, vy*vy-2*G*dy)))/G; a.v[0] = dx/T; a.v[2] = dz/T; a.v[1] = vy; a.grounded = false; m.hop = T; m.hopT = 0; m.hx = q[0]; m.hz = q[2]; m.face = Math.atan2(dx, dz); return d;
    },
    update(a, dt) {
      const m = a.m, t = TYPE[a.figure] ?? TYPE.civilian; let wx = 0, wz = 0;
      if (m.hop > 0) { m.hopT += dt; { const left = Math.max(m.hop-m.hopT, .12), hx = (m.hx-a.p[0])/left, hz = (m.hz-a.p[2])/left, h = hypot(hx, hz), k = h > 9 ? 9/h : 1; a.v[0] = hx*k; a.v[2] = hz*k; } moveActor(solid, a, dt, opt); if ((a.grounded && m.hopT > .12) || m.hopT > 2.2) { m.hop = 0; m.node = -1; a.v[0] *= .5; a.v[2] *= .5; m.land = .25; } M.measure(a, dt, t); return; }
      if (m.land > 0) m.land -= dt;
      if (a.grounded && M.node(a) < 0 && (a.mode !== 'fight' || LOOSE[a.floor?.kind])) { if ((m.off = (m.off ?? 0)+dt) > .5) { m.off = 0; for (const r of [4, 9]) { const n = nav.node(a.p, r, 3.2); if (n >= 0) { M.leap(a, nav.pos(n)); return; } } } } else m.off = 0;      // standing on a crate or an awning: jump down
      if (m.mode === 1 && m.path) {
        const P = m.path; let q = P[m.i], dx = q[0]-a.p[0], dz = q[2]-a.p[2], d = hypot(dx, dz); const last = m.i === P.length-1;
        if (q.hop) { if (a.grounded && !(m.land > 0)) { M.leap(a, q); m.i++; if (m.i >= P.length) { m.mode = 0; m.path = null; } } }
        else if (d < (last ? m.near : .3)) { if (last) { m.mode = 0; m.path = null; } else { m.i++; } }
        else { const s = m.speed*(last ? clamp(.25+d/1.1, .3, 1) : 1); wx = dx/d*s; wz = dz/d*s; }
      } else if (m.mode === 2) {
        wx = m.wx; wz = m.wz; const s = hypot(wx, wz); if (s > .05 && !m.trust) { WAY[0] = wx/s; WAY[1] = wz/s; let ok = firm(a); if (!ok) { for (const k of TURN) { const c = Math.cos(k), n = Math.sin(k), x = wx*c+wz*n, z = wz*c-wx*n; WAY[0] = x/s; WAY[1] = z/s; if (firm(a)) { wx = x*.8; wz = z*.8; ok = true; break; } } if (!ok) wx = wz = 0; } }
      }
      const moving = wx*wx+wz*wz > .01; wx += m.sx; wz += m.sz; m.sx = m.sz = 0;
      if (a.stun > 0) wx = wz = 0; const ex = wx-a.v[0], ez = wz-a.v[2], e = hypot(ex, ez), k = Math.min(1, t.acc*(moving ? 1 : 1.4)*dt/(e || 1)); a.v[0] += ex*k; a.v[2] += ez*k;
      if (!moving && a.grounded && a.v[0]*a.v[0]+a.v[2]*a.v[2] < .0025 && a.v[1] <= 0) { a.v[0] = a.v[2] = 0; if (m.rest > .3) { M.measure(a, dt, t); return; } m.rest = (m.rest ?? 0)+dt; } else m.rest = 0;   // standing still costs nothing
      if (a.grounded) { M.node(a); if (m.edge) M.brink(a, dt); }
      // a low kerb counts as floor and would eat the stride of somebody who speeds up gently: without a wall, keep the speed
      const vx = a.v[0], vz = a.v[2]; moveActor(solid, a, dt, opt); if (a.grounded && !a.wall) { a.v[0] = vx; a.v[2] = vz; } M.measure(a, dt, t); if (moving) { m.checkT += dt; if (m.checkT >= .8) M.unstick(a); } else m.stuck = 0; if (m.mode === 2) M.jam(a, dt);
    },
    // is there real floor to step on? Asked where the map has no answer: beyond its edge, on crates, in corners too tight for it
    floor(p, x, z, y = p[1]) { tmp[0] = x; tmp[1] = y+.7; tmp[2] = z; const g = solid.ground(x, y+.7, z, 1.3); if (!g || g.box.kind === 'water' || Math.abs(g.p[1]-y) > .47) return false; A[0] = p[0]; A[1] = p[1]+.75; A[2] = p[2]; B[0] = x; B[1] = y+.75; B[2] = z; return solid.clear(A, B); },
    // the hero stands where the map does not go. Walk while the way is open, hop over what is in between, else stay and wait: 1 walking, 2 in the air, 0 no way
    chase(a, p, ux, uz, d, speed) {
      const m = a.m; if (Math.abs(p[1]-a.p[1]) > 2.4) { M.drive(a, 0, 0); return 0; } if (m.node < 0 || (m.look = (m.look ?? 0)+1)%8 === 0) { A[0] = a.p[0]; A[1] = a.p[1]+.35; A[2] = a.p[2]; const k = Math.min(1, 1.5/d); B[0] = a.p[0]+(p[0]-a.p[0])*k; B[1] = a.p[1]+.35; B[2] = a.p[2]+(p[2]-a.p[2])*k; m.open = Math.abs(p[1]-a.p[1]) < .6 && solid.clear(A, B); }
      if (m.open && !(a.m.sp < .3 && (m.press = (m.press ?? 0)+1) > 20)) { if (a.m.sp > .3) m.press = 0; M.drive(a, ux*speed, uz*speed); return 1; } if (m.press > 60) m.press = 0;
      if (a.grounded && d < 6.5 && !(m.land > 0) && W.time-(m.leapt ?? -9) > 1.6) { m.leapt = W.time; for (const r of [1.5, 1.1, 2.1]) { const x = p[0]-ux*r, z = p[2]-uz*r, g = solid.ground(x, p[1]+.6, z, 1.4); if (!g || g.box.kind === 'water') continue; A[0] = a.p[0]; A[1] = B[1] = Math.max(a.p[1], g.p[1])+1.5; A[2] = a.p[2]; B[0] = x; B[2] = z; if (!solid.clear(A, B)) continue; M.leap(a, [x, g.p[1], z]); m.press = 0; return 2; } }
      M.drive(a, 0, 0); return 0;
    },
    safe(a, x, z) { WAY[0] = x; WAY[1] = z; return firm(a); },
    // pushing against something knee high in a fight: hop onto it
    jam(a, dt) {
      const m = a.m, w = hypot(m.wx, m.wz); if (w < 1 || m.sp > .2 || !a.grounded || a.stun > 0) { m.jamT = 0; return; } if ((m.jamT = (m.jamT ?? 0)+dt) < .7) return; m.jamT = 0;
      for (const k of [1.3, 1.9, 2.6]) { tmp[0] = a.p[0]+m.wx/w*k; tmp[1] = a.p[1]; tmp[2] = a.p[2]+m.wz/w*k; const n = nav.node(tmp, 1, 1.5); if (n < 0) continue; const q = nav.pos(n), d = hypot(q[0]-a.p[0], q[2]-a.p[2]); if (d < .7) continue; A[0] = a.p[0]; A[1] = B[1] = Math.max(a.p[1], q[1])+1.5; A[2] = a.p[2]; B[0] = q[0]; B[2] = q[2]; if (solid.clear(A, B)) { M.leap(a, q); return; } }
    },
    // nobody runs over an edge by accident: the map says cheaply where a drop may be, one ray makes sure. Along the edge is fine, across it is not
    brink(a, dt) {
      const m = a.m, v = a.v; if (M.drop(a.p[0], a.p[1], a.p[2])) { let x = 0, z = 0; for (let i = 0; i < 8; i++) { const sx = Math.sin(i*.7854), sz = Math.cos(i*.7854); if (!M.drop(a.p[0]+sx*.4, a.p[1], a.p[2]+sz*.4)) { x += sx; z += sz; } } const d = hypot(x, z); if (d > .01) { x /= d; z /= d; v[0] = x*1.8; v[2] = z*1.8; a.p[0] += x*2.4*dt; a.p[2] += z*2.4*dt; m.rest = 0; } return; }      // half over it after a lunge or a push: back to firm ground
      const l = hypot(v[0], v[2]); if (l < .1) return; const k = .055+.02/l, px = a.p[0]+v[0]*k, pz = a.p[2]+v[2]*k; if (!M.drop(px, a.p[1], pz)) return;
      const sx = !M.drop(px, a.p[1], a.p[2]), sz = !M.drop(a.p[0], a.p[1], pz); if (sx && (!sz || Math.abs(v[0]) > Math.abs(v[2]))) v[2] = 0; else if (sz) v[0] = 0; else v[0] = v[2] = 0;
    },
    drop: (x, y, z) => !solid.ground(x, y+.3, z, 1.9),      // stepping down from a crate is no drop
    // real speed over the ground, split along the facing, so the feet can match it exactly
    measure(a, dt, t) {
      const m = a.m, vx = (a.p[0]-m.px)/dt, vz = (a.p[2]-m.pz)/dt; m.px = a.p[0]; m.pz = a.p[2]; const s = Math.sin(a.yaw), c = Math.cos(a.yaw), k = Math.min(1, dt*14); m.sp += (Math.sqrt(vx*vx+vz*vz)-m.sp)*k; m.fwd += (vx*s+vz*c-m.fwd)*k; m.side += (vx*c-vz*s-m.side)*k;
      const f = m.face === true ? m.aim : m.face ?? (m.sp > .35 ? Math.atan2(a.v[0], a.v[2]) : null); if (f === null) { m.turn *= .8; return; } const d = wrap(f-a.yaw), r = t.turn*dt, q = clamp(d*Math.min(1, dt*9), -r, r); a.yaw = wrap(a.yaw+q); m.turn += (q/dt-m.turn)*Math.min(1, dt*10);
    },
    unstick(a) { // asked every .8 s of walking. No real progress: new path, then a side step, then give the goal up
      const m = a.m, moved = hypot(a.p[0]-m.cx, a.p[2]-m.cz); m.checkT = 0; m.cx = a.p[0]; m.cz = a.p[2]; if (moved > .28) { m.stuck = 0; return; } m.stuck++; if (m.mode !== 1) return;
      if (m.stuck === 1 || m.stuck === 3) { const s = m.stuck; M.ask(a); m.stuck = s; } else if (m.stuck === 2) { const n = nav.around(a.p, .8, 2.4, rand, M.node(a)); if (n >= 0) { const q = nav.pos(n); if (m.path) m.path.splice(m.i, 0, q); } } else { m.fails++; M.stop(a); const n = nav.node(a.p, 6, 2.5); if (n >= 0 && M.unseen(a)) { a.p = nav.pos(n); a.v[0] = a.v[1] = a.v[2] = 0; m.px = a.p[0]; m.pz = a.p[2]; } }
    },
    unseen(a) { const c = W.cam, x = a.p[0]-c.p[0], z = a.p[2]-c.p[2], d = hypot(x, z); return d > 70 || (x*c.dir[0]+z*c.dir[2])/(d || 1) < .2; },
    // keep everybody apart: a soft push before moving, a firm one after. The hero is never pushed
    apart(list, hero, dt) {
      for (const a of list) { a.m.ox = a.p[0]; a.m.oz = a.p[2]; }
      for (let i = 0; i < list.length; i++) { const a = list[i]; if (a.dead || a.asleep) continue; for (let j = i+1; j < list.length; j++) { const b = list[j]; if (b.dead || b.asleep) continue; const dx = b.p[0]-a.p[0], dz = b.p[2]-a.p[2], d2 = dx*dx+dz*dz; if (d2 > 1.7 || Math.abs(b.p[1]-a.p[1]) > 1.6) continue; const d = Math.sqrt(d2) || .01, min = a.r+b.r+.06, same = d2 < 1e-4, nx = same ? Math.cos(i*2.4) : dx/d, nz = same ? Math.sin(i*2.4) : dz/d;      // two on one spot: part them anyway
        const soft = clamp((min+.5-d)/.5)*1.1, wa = a.act ? 0 : b.act ? 1 : (TYPE[b.figure]?.weight ?? 1)/((TYPE[b.figure]?.weight ?? 1)+(TYPE[a.figure]?.weight ?? 1)), wb = b.act ? 0 : 1-wa; const still = a.m.mode === 0 && b.m.mode === 0 && d > min; if (!still) { a.m.sx -= nx*soft*wa*1.6; a.m.sz -= nz*soft*wa*1.6; b.m.sx += nx*soft*wb*1.6; b.m.sz += nz*soft*wb*1.6; a.m.rest = b.m.rest = 0; }
        if (d < min) { const o = (min-d)*Math.min(1, dt*16); a.p[0] -= nx*o*wa; a.p[2] -= nz*o*wa; b.p[0] += nx*o*wb; b.p[2] += nz*o*wb; } }
        if (hero && !a.act && !a.dead) { const dx = a.p[0]-hero.p[0], dz = a.p[2]-hero.p[2], d = hypot(dx, dz) || .01, min = a.r+hero.r+.08; if (d < min && Math.abs(a.p[1]-hero.p[1]) < 1.6) { const o = (min-d)*Math.min(1, dt*18); a.p[0] += dx/d*o; a.p[2] += dz/d*o; a.m.rest = 0; } } }
      for (const a of list) { const m = a.m; if (a.p[0] === m.ox && a.p[2] === m.oz || a.act || m.hop > 0 || !a.grounded || a.dead || a.asleep) continue; if (m.edge && M.drop(a.p[0], a.p[1], a.p[2]) && !M.drop(m.ox, a.p[1], m.oz)) { a.p[0] = m.ox; a.p[2] = m.oz; } }      // nor is anybody pushed over an edge
    },
  };
  const TURN = [.6, -.6, 1.2, -1.2, 1.9, -1.9];
  return M;
}
