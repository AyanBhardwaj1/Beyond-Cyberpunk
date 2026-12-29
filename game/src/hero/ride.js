// Riding things that move: trams, lifters, boats, and anything in W.city.holds. Whatever holds him (floor, wall, ledge, anchor) carries him exactly:
// its move and turn of this frame are applied before he moves himself. While he rides, H.v is measured against the thing he rides; he takes its speed along when he leaves.
import { wrap } from '../engine/math.js';
export function createRide(H, S, M) {
  const R = { box: null, v: [0, 0, 0] }, at = [0, 0, 0], last = [0, 0, 0]; let since = 9, yaw = 0, fresh = false, C = 1, N = 0; M.carried = [0, 0, 0, 0];
  const mid = b => b.c ?? b.p, turnOf = b => b.c ? b.yaw || 0 : 0, moves = b => b && !b.off && !b.gone && (b.moving || b.p) ? b : null;
  const mark = b => { const c = mid(b); at[0] = c[0]; at[1] = c[1]; at[2] = c[2]; yaw = turnOf(b); };
  const support = () => { switch (H.state) {
    case 'tether': return S.tether && (S.tether.live ?? S.tether.box); case 'wall': return S.wallBox; case 'ledge': case 'perch': return S.holdBox;
    case 'dash': return H.grounded ? H.floor : R.box; case 'glide': return null; default: return H.grounded ? H.floor : null; } };
  // turn a flat direction, or carry a point, with the thing
  const spin = (a, i, k) => { const x = a[i], z = a[k]; a[i] = x*C+z*N; a[k] = z*C-x*N; };
  const shift = (o, i, j, k) => { const c = mid(R.box), x = o[i]-at[0], z = o[k]-at[2]; o[i] = c[0]+x*C+z*N; o[j] += c[1]-at[1]; o[k] = c[2]+z*C-x*N; };
  // speed of the thing at the point where he is
  const speedOf = (b, dt, out) => { const v = b.vel, w = b.step ? b.step[3]/dt : 0, c = mid(b); out[0] = (v ? v[0] : 0)+w*(H.p[2]-c[2]); out[1] = v ? v[1] : 0; out[2] = (v ? v[2] : 0)-w*(H.p[0]-c[0]); return out; };
  R.off = () => { if (!R.box) return; for (let i = 0; i < 3; i++) H.v[i] += R.v[i]; S.drift[0] = R.v[0]; S.drift[1] = R.v[2]; last[0] = R.v[0]; last[1] = R.v[1]; last[2] = R.v[2]; since = 0; R.box = null; };
  // called whenever what he stands on may have changed: before a landing takes speed away, and at the end of the frame
  R.sync = dt => { const b = moves(support()); if (H.state !== 'air') S.drift[0] = S.drift[1] = 0; if (b === R.box) return; R.off(); if (!b) return; R.box = b; mark(b); speedOf(b, dt, R.v); fresh = !b.vel; const all = !H.grounded; H.v[0] -= R.v[0]; H.v[2] -= R.v[2]; if (all) H.v[1] -= R.v[1]; if (H.state === 'wall' && !S.wallUp) S.runV = Math.max(S.runV-R.v[0]*S.tan[0]-R.v[2]*S.tan[1], 3); };
  R.carry = (dt, solid) => { const b = R.box; if (!b) return; if (Math.hypot(H.p[0]-S.was[0], H.p[2]-S.was[2]) > 1.5) { R.v[0] = R.v[1] = R.v[2] = S.drift[0] = S.drift[1] = 0; R.box = null; return; }      // he was put somewhere else, a scene or a swap with his image: the thing keeps its speed
    if (!moves(b)) return R.off(); const p = H.p, c = mid(b), d = wrap(turnOf(b)-yaw), x = p[0], y = p[1], z = p[2];
    if (Math.hypot(c[0]-at[0], c[1]-at[1], c[2]-at[2]) > 70*dt+.3) { R.v[0] = R.v[1] = R.v[2] = 0; R.box = null; return; }      // it was put somewhere else, not moved there
    C = Math.cos(d); N = Math.sin(d); shift(p, 0, 1, 2); shift(S.was, 0, 1, 2); const k = S.kin, e = H.edge, t = S.tether;
    if (k) { shift(k, 'x0', 'y0', 'z0'); shift(k, 'x1', 'y1', 'z1'); } if (e) shift(e, 'x', 'y', 'z'); if (t && H.state === 'tether') { shift(t.p, 0, 1, 2); shift(t.o, 0, 1, 2); }
    if (d) { spin(H.v, 0, 2); spin(S.wallN, 0, 1); spin(S.tan, 0, 1); spin(S.perchN, 0, 1); spin(S.dashDir, 0, 1); if (k) spin(k, 'vx', 'vz'); if (e) spin(e, 'nx', 'nz'); H.yaw = wrap(H.yaw+d); S.turnTo = wrap((S.turnTo ?? 0)+d); }
    R.v[0] = (p[0]-x)/dt; R.v[1] = (p[1]-y)/dt; R.v[2] = (p[2]-z)/dt; if (fresh) { fresh = false; for (let i = 0; i < 3; i++) H.v[i] -= R.v[i]; }
    M.carried[0] += p[0]-x; M.carried[1] += p[1]-y; M.carried[2] += p[2]-z; M.carried[3] += d; if (H.state !== 'ground' && H.state !== 'perch' && !(H.state === 'ledge' && !S.kin && Math.hypot(R.v[0], R.v[2]) > H.tune.ledge.rush)) solid.push(p, H.r*.9, H.h); mark(b); };
  // something heavy ran into him: thrown clear, not carried along on its nose
  // how fast it comes at him counts from what he stands on: the hanger arm of his own tram stands still
  R.bump = dt => { since += dt; const c = H.wall, b = c?.box; if (!b?.moving || b === R.box || S.bumpT > 0 || !b.vel) return false; const n = c.n, q = R.box?.vel ?? (since < 1.5 ? last : null), into = (b.vel[0]-(q ? q[0] : 0))*n[0]+(b.vel[2]-(q ? q[2] : 0))*n[2]; if (into < 3.5) return false; S.bumpT = .6; const px = -n[2], pz = n[0], c2 = mid(b), s = (H.p[0]-c2[0])*px+(H.p[2]-c2[2])*pz > 0 ? 1 : -1; H.v[0] = b.vel[0]*.9+px*s*5; H.v[2] = b.vel[2]*.9+pz*s*5; H.v[1] = 4.5+into*.12; return into; };
  return R;
}
