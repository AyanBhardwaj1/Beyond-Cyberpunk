// What the gear does to his body: arms that point and hold, ribs that open, laid over whatever the hero module just posed.
//   reach(side, p, w, { pole, turn })   this frame the hand goes towards a point in the world (w 0..1). Not asked again, the arm goes back by itself
//   ribs(open, spread)                  the six ribs, at least this far open
//   own(fn, act)                        the whole body for as long as the gear holds the act: fn(R, t)
import { damp, clamp, wrap } from '../engine/math.js';
export function createBody(W, H) {
  const side = () => ({ k: 0, want: 0, p: [0, 0, 0], at: [0, 0, 0], pole: null, turn: .5, len: 1 }), arm = { L: side(), R: side() }, rib = { k: 0, want: 0, spread: 1 }, loc = [0, 0, 0], ctx = {}; let base = null, whole = null, wholeT = 0, from = null, fade = 0, twist = 0;
  const local = (p, o) => { const x = p[0]-H.p[0], z = p[2]-H.p[2], c = Math.cos(H.yaw), s = Math.sin(H.yaw); o[0] = x*c-z*s; o[1] = p[1]-H.p[1]; o[2] = x*s+z*c; return o; };
  const also = (B, q, bone, x, y) => { const i = B.index[bone]*4, sx = Math.sin(x/2), cx = Math.cos(x/2), sy = Math.sin(y/2), cy = Math.cos(y/2), X = cy*sx, Y = sy*cx, Z = -sy*sx, U = cy*cx, bx = q[i], by = q[i+1], bz = q[i+2], bw = q[i+3]; q[i] = U*bx+X*bw+Y*bz-Z*by; q[i+1] = U*by-X*bz+Y*bw+Z*bx; q[i+2] = U*bz+X*by-Y*bx+Z*bw; q[i+3] = U*bw-X*bx-Y*by-Z*bz; };
  const lay = R => {                                                               // the pose so far, with the arms sent somewhere else
    const B = R.body, p = B.cur, b = base; p.q.set(b.q); p.k.set(b.k); p.ik.set(b.ik); p.grip.set(b.grip); p.open.set(b.open); for (let c = 0; c < 3; c++) p.hips[c] = b.hips[c];
    if (Math.abs(twist) > .01) { also(B, p.q, 'chest', 0, twist*.6); also(B, p.q, 'neck', 0, twist*.25); also(B, p.q, 'head', 0, twist*.3); }
    for (const n of ['L', 'R']) { const a = arm[n]; if (a.k < .01) continue; const m = n === 'L' ? 1 : -1; local(a.p, loc); const ox = m*.19, oy = R.dim.shoulderY+b.hips[1]*.9, oz = .03, dx = loc[0]-ox, dy = loc[1]-oy, dz = loc[2]-oz, d = Math.hypot(dx, dy, dz) || 1, l = Math.min(d, R.dim.arm*.93*a.len); a.at[0] = ox+dx/d*l; a.at[1] = oy+dy/d*l; a.at[2] = oz+dz/d*l; if (a.pole) R.hand(n, a.at, a.pole); else R.hand(n, a.at); const w0 = b.ik[n === 'L' ? 0 : 12]; R.ik('hand'+n, Math.max(a.k, w0*(1-a.k))); }
    if (rib.k > .01) R.fins(Math.max(b.open[0], rib.k), b.open[0] > .3 ? b.open[1] : rib.spread);
  };
  const K = { arm, rib,
    reach(n, p, w = 1, o) { const a = arm[n]; a.want = Math.max(a.want, w); a.p[0] = p[0]; a.p[1] = p[1]; a.p[2] = p[2]; a.pole = o?.pole ?? null; a.turn = o?.turn ?? .5; a.len = o?.len ?? 1; },
    ribs(open, spread = 1) { rib.want = Math.max(rib.want, open); rib.spread = spread; },
    own(fn) { const B = H.body; whole = fn; wholeT = 0; fade = 0; if (B) from = from ? from.copy(B.cur) : B.keep(); }, free() { whole = null; },
    // where a hand is right now, in the world
    hand(n, out, off = 0) { const h = H.hands?.[n === 'L' ? 0 : 1]; if (h && Number.isFinite(h[0]) && !off) { out[0] = h[0]; out[1] = h[1]; out[2] = h[2]; return out; } const m = n === 'L' ? 1 : -1, s = Math.sin(H.yaw), c = Math.cos(H.yaw), x = m*.3, z = .35+off; out[0] = H.p[0]+c*x+s*z; out[1] = H.p[1]+1.25; out[2] = H.p[2]-s*x+c*z; return out; },
    clear() { arm.L.k = arm.R.k = arm.L.want = arm.R.want = rib.k = rib.want = twist = 0; whole = null; },
    update(dt) {
      let t = 0, tw = 0; for (const n of ['L', 'R']) { const a = arm[n]; a.k = damp(a.k, a.want, a.want > a.k ? 17 : 10, dt); if (a.want > .01) { t += wrap(Math.atan2(a.p[0]-H.p[0], a.p[2]-H.p[2])-H.yaw)*a.turn*a.want; tw += a.want; } a.want = 0; } twist = damp(twist, tw ? clamp(t/Math.max(1, tw), -.95, .95) : 0, 11, dt); rib.k = damp(rib.k, rib.want, rib.want > rib.k ? 15 : 7, dt); rib.want = 0;
      const B = H.body; if (!B) return;
      if (whole && H.act?.gear) { wholeT += dt; const p = B.pose(whole, wholeT, ctx); if (fade < 1) { fade = Math.min(1, fade+dt/.2); B.blend(from, p, fade*fade*(3-2*fade)); } }
      else if (H.act && !H.act.free) return;
      if (arm.L.k < .01 && arm.R.k < .01 && rib.k < .01 && Math.abs(twist) < .01) return; if (H.act && !H.act.gear) return; base = B.cur; B.pose(lay, W.time, ctx); } };
  return K;
}
