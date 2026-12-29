// What the gear does to his body: arms that point and hold, ribs that open, laid over whatever the hero module just posed.
//   reach(side, p, w, { pole, turn })   this frame the hand goes towards a point in the world (w 0..1). Not asked again, the arm goes back by itself
//   cock(side, w)                       the arm drawn back and out, ready to throw: seen from behind it stands out beside him      hold(side, x, y, z, w)   a hand at a place in his own space (x out to its side)
//   ribs(open, spread)                  the six ribs lift off his back and splay, 0..1: bare blades, never far enough for the film of the wings to grow between them. In a glide they stay as they are, and in a suit without wings there are none
//   glow(D)                             the lines of light that run from his back down the arm to the hand, as strong as the arm is raised      draw(D, vp)   the plates that slide down the forearm with it
//   point(bone, x, y, z, out)           a place fixed to one of his bones, in the world
//   own(fn, act)                        the whole body for as long as the gear holds the act: fn(R, t)
import { damp, clamp, wrap } from '../engine/math.js';
import { createParts, LOOK, seat } from './parts.js';
const BONES = { L: ['chest', 'armL', 'foreL', 'handL'], R: ['chest', 'armR', 'foreR', 'handR'] }, FAN = [.25, .14, .04], LIFT = [.66, .50, .34], LONG = [.42, .28, .14], HOT = [2.0, 1.1, .38];
const SIDES = ['L', 'R'];
export function createBody(W, H) {
  const OPT = { turn: .3, len: 1, pole: null };
  const side = () => ({ k: 0, want: 0, p: [0, 0, 0], at: [0, 0, 0], pole: null, turn: .5, len: 1 }), arm = { L: side(), R: side() }, rib = { k: 0, want: 0, spread: 1 }, loc = [0, 0, 0], ctx = {}; let base = null, whole = null, wholeT = 0, from = null, fade = 0, twist = 0;
  const local = (p, o) => { const x = p[0]-H.p[0], z = p[2]-H.p[2], c = Math.cos(H.yaw), s = Math.sin(H.yaw); o[0] = x*c-z*s; o[1] = p[1]-H.p[1]; o[2] = x*s+z*c; return o; };
  const also = (B, q, bone, x, y) => { const i = B.index[bone]*4, sx = Math.sin(x/2), cx = Math.cos(x/2), sy = Math.sin(y/2), cy = Math.cos(y/2), X = cy*sx, Y = sy*cx, Z = -sy*sx, U = cy*cx, bx = q[i], by = q[i+1], bz = q[i+2], bw = q[i+3]; q[i] = U*bx+X*bw+Y*bz-Z*by; q[i+1] = U*by-X*bz+Y*bw+Z*bx; q[i+2] = U*bz+X*by-Y*bx+Z*bw; q[i+3] = U*bw-X*bx-Y*by-Z*bz; };
  const lay = R => {                                                               // the pose so far, with the arms sent somewhere else
    const B = R.body, p = B.cur, b = base; p.q.set(b.q); p.k.set(b.k); p.ik.set(b.ik); p.grip.set(b.grip); p.open.set(b.open); for (let c = 0; c < 3; c++) p.hips[c] = b.hips[c];
    if (Math.abs(twist) > .01) { also(B, p.q, 'chest', 0, twist*.6); also(B, p.q, 'neck', 0, twist*.25); also(B, p.q, 'head', 0, twist*.3); }
    for (let g = 0; g < 2; g++) { const n = SIDES[g], a = arm[n]; if (a.k < .01) continue; const m = n === 'L' ? 1 : -1; local(a.p, loc); const ox = m*.19, oy = R.dim.shoulderY+b.hips[1]*.9, oz = .03, dx = loc[0]-ox, dy = loc[1]-oy, dz = loc[2]-oz, d = Math.hypot(dx, dy, dz) || 1, l = Math.min(d, R.dim.arm*.93*a.len); a.at[0] = ox+dx/d*l; a.at[1] = oy+dy/d*l; a.at[2] = oz+dz/d*l; if (a.pole) R.hand(n, a.at, a.pole); else R.hand(n, a.at); const w0 = b.ik[n === 'L' ? 0 : 12]; R.ik('hand'+n, Math.max(a.k, w0*(1-a.k))); }
    if (rib.k > .01 && b.open[0] < .3) { const e = rib.k, F = B.fins; for (let i = 0; i < F.length; i++) { const f = F[i], j = i%3; R.rot(f.bone ?? B.bones[f.i], LIFT[j]*e, 0, f.side*FAN[j]*rib.spread*e); p.k[f.i] = 1+LONG[j]*e; } }
  };
  // three plates one behind the other, each a long six-sided shell with a line of light down its middle and a dark lip at the back. One mesh, laid out for a forearm of LONG_ARM metres: folded together at the elbow it is pressed short, so an arm is one call
  const LONG_ARM = .27, mat = new Float32Array(16), MID = [0, 0, 0]; let plates = null; const shell = () => { const S = createParts(); for (let j = 0; j < 3; j++) S.at(0, .054-.004*j, (.20+j*.38)*LONG_ARM, 0, 0, 0, 1.06-.08*j).plate([[-.034, -.048], [.034, -.048], [.046, -.012], [.036, .062], [-.036, .062], [-.046, -.012]], 0, .014, .006, 0).plate([[-.022, -.030], [.022, -.030], [.026, .0], [.014, .048], [-.014, .048], [-.026, .0]], .012, .021, .004, 1).bar([0, .022, -.026], [0, .022, .044], .0042, .0022, 2, .5); return S; };
  const P = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], A = [0, 0, 0], ax = [0, 0, 0], s1 = [0, 0, 0], far = [0, 0, 0], w0 = [0, 0, 0], w1 = [0, 0, 0];
  const joint = (name, o) => { const B = H.body, i = B.index[name]*3, w = B.wp, M = B.world; if (!M) return false; const x = w[i], y = w[i+1], z = w[i+2]; o[0] = M[0]*x+M[4]*y+M[8]*z+M[12]; o[1] = M[1]*x+M[5]*y+M[9]*z+M[13]; o[2] = M[2]*x+M[6]*y+M[10]*z+M[14]; return true; };
  // a place fixed to a bone, in the world, without making anything new
  const point = (name, x, y, z, o) => { const B = H.body, i = B?.index[name], M = B?.world; if (i === undefined || !M) return false; B.evaluate(); const w = B.wq, k = i*4, a = w[k], b = w[k+1], c = w[k+2], d = w[k+3], tx = 2*(b*z-c*y), ty = 2*(c*x-a*z), tz = 2*(a*y-b*x), X = x+d*tx+b*tz-c*ty+B.wp[i*3], Y = y+d*ty+c*tx-a*tz+B.wp[i*3+1], Z = z+d*tz+a*ty-b*tx+B.wp[i*3+2]; o[0] = M[0]*X+M[4]*Y+M[8]*Z+M[12]; o[1] = M[1]*X+M[5]*Y+M[9]*Z+M[13]; o[2] = M[2]*X+M[6]*Y+M[10]*Z+M[14]; return true; };
  const K = { arm, rib, point,
    hold(n, x, y, z, w = 1, turn = .3) { const m = n === 'L' ? 1 : -1, s = Math.sin(H.yaw), c = Math.cos(H.yaw), h = H.crouch ? -.42 : 0; far[0] = H.p[0]+c*x*m+s*z; far[1] = H.p[1]+y+h; far[2] = H.p[2]-s*x*m+c*z; K.reach(n, far, w, OPT); OPT.turn = turn; },
    cock(n, w = 1) { OPT.turn = .42; K.hold(n, .66, 1.66, -.16, w, .42); },
    // three plates that lie folded at the elbow and slide down the forearm when the arm is raised, the last one over the back of the hand
    draw(D, vp) {
      const B = H.body; if (!B || H.hidden || arm.L.k < .04 && arm.R.k < .04) return; for (let g = 0; g < 2; g++) { const n = SIDES[g], k = arm[n].k; if (k < .04) continue; const b = BONES[n]; if (!joint(b[2], P[2]) || !joint(b[3], P[3])) return; const a = P[2], e = P[3], l = Math.hypot(e[0]-a[0], e[1]-a[1], e[2]-a[2]) || 1; for (let c = 0; c < 3; c++) ax[c] = (e[c]-a[c])/l;
        const m = n === 'L' ? 1 : -1, ox = Math.cos(H.yaw)*m*.55-Math.sin(H.yaw)*.35, oy = .8, oz = -Math.sin(H.yaw)*m*.55-Math.cos(H.yaw)*.35, d = ox*ax[0]+oy*ax[1]+oz*ax[2], r = Math.hypot(ox-ax[0]*d, oy-ax[1]*d, oz-ax[2]*d) || 1; s1[0] = (ox-ax[0]*d)/r; s1[1] = (oy-ax[1]*d)/r; s1[2] = (oz-ax[2]*d)/r;
        const f = clamp(k*1.25-.05), z = (.30+.70*f)*l/LONG_ARM; plates ??= D.mesh(shell()); for (let c = 0; c < 3; c++) { A[c] = a[c]+s1[c]*.012*Math.sin(f*Math.PI); MID[c] = a[c]+ax[c]*l*.5; } seat(mat, A, ax, s1, 1); mat[8] *= z; mat[9] *= z; mat[10] *= z; D.solid(vp, plates, mat, LOOK, .4+1.6*k, MID); } },
    warm(D) { plates ??= D.mesh(shell()); },
    glow(D) {
      const B = H.body; if (!B || H.hidden || arm.L.k < .05 && arm.R.k < .05) return; for (let g = 0; g < 2; g++) { const n = SIDES[g], k = arm[n].k; if (k < .05) continue; const b = BONES[n]; for (let i = 0; i < 4; i++) if (!joint(b[i], P[i])) return; const bk = Math.sin(H.yaw), bz = Math.cos(H.yaw); P[0][0] -= bk*.13; P[0][2] -= bz*.13; P[0][1] += .10;
        for (let i = 0; i < 3; i++) { const a = P[i], e = P[i+1], up = i ? .052 : .07; for (let o = 0; o < 2; o++) { const y = o ? up : up*.35, t = o ? .03 : -.03; (D.ink(-.007, HOT, 0, .16, 2.2, .7), D.Q[12] = D.Q[13] = k, D.Q[0] = a[0]-bk*t, D.Q[4] = e[0]-bk*t, D.Q[1] = a[1]+y, D.Q[5] = e[1]+(i === 2 ? y*.6 : y), D.Q[2] = a[2]-bz*t, D.Q[6] = e[2]-bz*t, D.put()); } } } },
    reach(n, p, w = 1, o) { const a = arm[n]; a.want = Math.max(a.want, w); a.p[0] = p[0]; a.p[1] = p[1]; a.p[2] = p[2]; a.pole = o?.pole ?? null; a.turn = o?.turn ?? .5; a.len = o?.len ?? 1; },
    ribs(open, spread = 1) { if (H.suit?.wings === false) return; rib.want = Math.max(rib.want, open); rib.spread = spread; },
    own(fn) { const B = H.body; whole = fn; wholeT = 0; fade = 0; if (B) from = from ? from.copy(B.cur) : B.keep(); }, free() { whole = null; },
    // where a palm is right now, in the world. With the arm raised by the gear it is taken from the bones: H.hands is from before that
    hand(n, out, off = 0) { if (arm[n].k > .05 && !off && point(n === 'L' ? 'handL' : 'handR', 0, -.10, .02, out)) return out; const h = H.hands?.[n === 'L' ? 0 : 1]; if (h && Number.isFinite(h[0]) && !off) { out[0] = h[0]; out[1] = h[1]; out[2] = h[2]; return out; } const m = n === 'L' ? 1 : -1, s = Math.sin(H.yaw), c = Math.cos(H.yaw), x = m*.3, z = .35+off; out[0] = H.p[0]+c*x+s*z; out[1] = H.p[1]+1.25; out[2] = H.p[2]-s*x+c*z; return out; },
    // the front end of the plates, on the back of the forearm just before the wrist: here bolts, darts and the laser come out, never out of the palm
    wrist(n, o) {
      const B = H.body, b = BONES[n]; if (!B?.world || !B.wp) return K.hand(n, o); B.evaluate?.(); if (!joint(b[2], w0) || !joint(b[3], w1)) return K.hand(n, o); const x = w1[0]-w0[0], y = w1[1]-w0[1], z = w1[2]-w0[2], l = Math.sqrt(x*x+y*y+z*z) || 1, m = n === 'L' ? 1 : -1, ox = Math.cos(H.yaw)*m*.55-Math.sin(H.yaw)*.35, oz = -Math.sin(H.yaw)*m*.55-Math.cos(H.yaw)*.35, d = (ox*x+.8*y+oz*z)/l, ux = ox-x/l*d, uy = .8-y/l*d, uz = oz-z/l*d, r = .068/(Math.sqrt(ux*ux+uy*uy+uz*uz) || 1); o[0] = w0[0]+x*.90+ux*r; o[1] = w0[1]+y*.90+uy*r; o[2] = w0[2]+z*.90+uz*r; return o; },
    clear() { arm.L.k = arm.R.k = arm.L.want = arm.R.want = rib.k = rib.want = twist = 0; whole = null; },
    update(dt) {
      const l = arm.L, r = arm.R; if (!whole && !twist && !(l.k || r.k || rib.k || l.want || r.want || rib.want)) return;      // nothing raised: nearly always
      let t = 0, tw = 0; for (let g = 0; g < 2; g++) { const a = g ? r : l; a.k = damp(a.k, a.want, a.want > a.k ? 17 : 10, dt); if (a.k < .001 && !a.want) a.k = 0; if (a.want > .01) { t += wrap(Math.atan2(a.p[0]-H.p[0], a.p[2]-H.p[2])-H.yaw)*a.turn*a.want; tw += a.want; } a.want = 0; } twist = damp(twist, tw ? clamp(t/Math.max(1, tw), -.95, .95) : 0, 11, dt); if (!tw && Math.abs(twist) < .001) twist = 0; rib.k = damp(rib.k, rib.want, rib.want > rib.k ? 15 : 7, dt); if (rib.k < .001 && !rib.want) rib.k = 0; rib.want = 0;
      const B = H.body; if (!B) return;
      if (whole && H.act?.gear) { wholeT += dt; const p = B.pose(whole, wholeT, ctx); if (fade < 1) { fade = Math.min(1, fade+dt/.2); B.blend(from, p, fade*fade*(3-2*fade)); } }
      else if (H.act && !H.act.free) return;
      if (arm.L.k < .01 && arm.R.k < .01 && rib.k < .01 && Math.abs(twist) < .01) return; if (H.act && !H.act.gear) return; base = B.cur; B.pose(lay, W.time, ctx); } };
  return K;
}
