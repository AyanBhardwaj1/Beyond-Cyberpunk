// Two-bone reaching that starts from the pose that is there: the elbow or knee opens or closes about its own hinge until the length is right, then the whole limb
// swings the short way round until its end is on the target. No correction needed means no change at all, so it can fade in and out without a twist.
const { sin, cos, sqrt, acos, min, max, exp } = Math;
const Q = new Float64Array(4), R = new Float64Array(4), U = new Float64Array(4), HX = new Float64Array(3);
/** where a limb should go, in body space: set it, then call bend or point. Decimals given to a function become objects, numbers in this array do not */
export const TO = new Float64Array(3); const LO = new Float64Array(3);
const cl = x => x > 1 ? 1 : x < -1 ? -1 : x;
const mul = (o, a, b, k) => { const x = a[0], y = a[1], z = a[2], w = a[3], bx = b[k], by = b[k+1], bz = b[k+2], bw = b[k+3]; o[0] = w*bx+x*bw+y*bz-z*by; o[1] = w*by-x*bz+y*bw+z*bx; o[2] = w*bz+x*by-y*bx+z*bw; o[3] = w*bw-x*bx-y*by-z*bz; };
const turn = (o, q, k, v) => { const x = v[0], y = v[1], z = v[2], a = q[k], b = q[k+1], c = q[k+2], w = q[k+3], tx = 2*(b*z-c*y), ty = 2*(c*x-a*z), tz = 2*(a*y-b*x); o[0] = x+w*tx+b*tz-c*ty; o[1] = y+w*ty+c*tx-a*tz; o[2] = z+w*tz+a*ty-b*tx; };

/** moves the end of limb L (wrist or ankle) of pose p to TO. The parents' world transforms must be right (b.fk) */
export function bend(b, p, L) {
  const x = TO[0], y = TO[1], z = TO[2];
  const wq = b.wq, wp = b.wp, q = p.q, A = L.A, C = L.C, E = L.end, a = A*3, c = C*3, e = E*3, par = b.parent[A];
  for (let it = L.arm ? 2 : 1; it--;) {
    if (L.arm) b.collar(q, L); b.fk(p, A); b.fk(p, C); b.fk(p, E); const ax = wp[a], ay = wp[a+1], az = wp[a+2], ux = wp[c]-ax, uy = wp[c+1]-ay, uz = wp[c+2]-az, lx = wp[e]-wp[c], ly = wp[e+1]-wp[c+1], lz = wp[e+2]-wp[c+2], la = sqrt(ux*ux+uy*uy+uz*uz), lb = sqrt(lx*lx+ly*ly+lz*lz), most = la+lb;
    const tx = x-ax, ty = y-ay, tz = z-az, far = sqrt(tx*tx+ty*ty+tz*tz) || 1e-5; let d = far; const soft = most*.985; if (d > soft) d = soft+most*.0145*(1-exp(-(d-soft)/(most*.0145))); d = max(d, Math.abs(la-lb)+most*.10);
    const now = acos(cl(-(ux*lx+uy*ly+uz*lz)/(la*lb))), want = acos(cl((la*la+lb*lb-d*d)/(2*la*lb))), h = (now-want)/2; turn(HX, wq, C*4, L.hf); const s = sin(h); Q[0] = HX[0]*s; Q[1] = HX[1]*s; Q[2] = HX[2]*s; Q[3] = cos(h);
    LO[0] = lx; LO[1] = ly; LO[2] = lz; turn(U, Q, 0, LO); const ex = ux+U[0], ey = uy+U[1], ez = uz+U[2], n = 1/(sqrt(ex*ex+ey*ey+ez*ez)*far || 1e-9);      // where the end is now, seen from the shoulder; then the short way to the target
    let rw = 1+(ex*tx+ey*ty+ez*tz)*n, rx = (ey*tz-ez*ty)*n, ry = (ez*tx-ex*tz)*n, rz = (ex*ty-ey*tx)*n; const m = sqrt(rx*rx+ry*ry+rz*rz+rw*rw); if (m < 1e-4) return; R[0] = rx/m; R[1] = ry/m; R[2] = rz/m; R[3] = rw/m;
    mul(Q, Q, wq, C*4); mul(Q, R, Q, 0); mul(U, R, wq, A*4); b.local(q, A, par, U); wq.set(U, A*4); b.local(q, C, A, Q);
  }
  if (L.arm) b.collar(q, L); b.fk(p, A); b.fk(p, C); b.fk(p, E);
}
/** swings the upper part of limb L so that its elbow or knee comes nearer to TO, by share K[0] and at most `most` radians. The lower part goes along */
export function point(b, p, L, K, most) {
  const k = K[0], x = TO[0], y = TO[1], z = TO[2], wq = b.wq, wp = b.wp, a = L.A*3, c = L.C*3; if (L.arm) b.collar(p.q, L); b.fk(p, L.A); b.fk(p, L.C); const ex = wp[c]-wp[a], ey = wp[c+1]-wp[a+1], ez = wp[c+2]-wp[a+2], tx = x-wp[a], ty = y-wp[a+1], tz = z-wp[a+2], n = 1/(sqrt(ex*ex+ey*ey+ez*ez)*sqrt(tx*tx+ty*ty+tz*tz) || 1e-9);
  const rx = (ey*tz-ez*ty)*n, ry = (ez*tx-ex*tz)*n, rz = (ex*ty-ey*tx)*n, l = sqrt(rx*rx+ry*ry+rz*rz); if (l < 1e-4) return; const h = min(most, acos(cl((ex*tx+ey*ty+ez*tz)*n))*k)/2, s = sin(h)/l;
  Q[0] = rx*s; Q[1] = ry*s; Q[2] = rz*s; Q[3] = cos(h); mul(U, Q, wq, L.A*4); b.local(p.q, L.A, b.parent[L.A], U); if (L.arm) b.collar(p.q, L); b.fk(p, L.A); b.fk(p, L.C); b.fk(p, L.end);
}
/** turns bone i to the world turn w, by share K[0] */
export function aim(b, p, i, w, K) {
  const k = K[0], wq = b.wq, o = i*4, d = wq[o]*w[0]+wq[o+1]*w[1]+wq[o+2]*w[2]+wq[o+3]*w[3], s = d < 0 ? -k : k, j = 1-k; const x = wq[o]*j+w[0]*s, y = wq[o+1]*j+w[1]*s, z = wq[o+2]*j+w[2]*s, v = wq[o+3]*j+w[3]*s, l = 1/(sqrt(x*x+y*y+z*z+v*v) || 1); U[0] = x*l; U[1] = y*l; U[2] = z*l; U[3] = v*l; b.local(p.q, i, b.parent[i], U); b.fk(p, i);
}
