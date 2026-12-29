// Inertialised joints: when a new clip begins, nothing is mixed. The difference to the pose on screen, and the speed every joint had, are kept
// and die away on a critically damped spring while the new clip is already playing. See briefs/motion_notes.md for where the idea comes from.
import { T, NOW, DT, REAL, CUT, BY } from './tune.js';
const { sin, cos, exp, sqrt, abs, atan2, acos, min, max } = Math, END = 4.74;      // rate*seconds after which 95 percent of a critically damped difference is gone

/** o = rotation vector of a * inverse(b): the turn, about the parent's axes, that takes b to a */
export function turnOf(o, i, a, j, b, k) {
  const ax = a[j], ay = a[j+1], az = a[j+2], aw = a[j+3], bx = -b[k], by = -b[k+1], bz = -b[k+2], bw = b[k+3];
  let x = aw*bx+ax*bw+ay*bz-az*by, y = aw*by-ax*bz+ay*bw+az*bx, z = aw*bz+ax*by-ay*bx+az*bw, w = aw*bw-ax*bx-ay*by-az*bz; if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const s = sqrt(x*x+y*y+z*z), f = s > 1e-6 ? 2*atan2(s, w)/s : 2; o[i] = x*f; o[i+1] = y*f; o[i+2] = z*f;
}
/** o = turn * q. The turn is a rotation vector: three numbers in v from r on */
export function turnBy(o, i, v, r, q, k) {
  let x = v[r], y = v[r+1], z = v[r+2]; const a = sqrt(x*x+y*y+z*z), s = a > 1e-6 ? sin(a/2)/a : .5, w = cos(a/2); x *= s; y *= s; z *= s; const bx = q[k], by = q[k+1], bz = q[k+2], bw = q[k+3];
  o[i] = w*bx+x*bw+y*bz-z*by; o[i+1] = w*by-x*bz+y*bw+z*bx; o[i+2] = w*bz+x*by-y*bx+z*bw; o[i+3] = w*bw-x*bx-y*by-z*bz;
}
export const rateFor = secs => END/secs;
const W3 = new Float64Array(3);

export class Joints {
  constructor(b) {
    const n = this.n = b.count; this.b = b; this.q1 = new Float32Array(n*4); this.q2 = new Float32Array(n*4); this.s1 = new Float32Array(n*4); this.was = new Float32Array(n);      // last two results, last source, how far each source joint went
    this.x = new Float32Array(n*3); this.v = new Float32Array(n*3); this.rate = new Float32Array(n); this.on = new Uint8Array(n); this.late = new Uint8Array(n); this.force = new Float32Array(n);
    this.hx = new Float64Array(3); this.hv = new Float64Array(3); this.h1 = new Float64Array(3); this.h2 = new Float64Array(3); this.hs = new Float64Array(3); this.hp = new Float64Array(3); this.hr = .5; this.hr = 60; this.hon = false; this.hlate = false; this.hwas = .5; this.hwas = 0; this.k1 = new Float32Array(n); this.kx = new Float32Array(n); this.seen = 0; this.dt1 = 1/60; this.longest = .5; this.root = b.hipsI === 1 ? 0 : -1; this.sum = new Float64Array(1); this.cut = false;
  }
  reset() { this.x.fill(0); this.v.fill(0); this.on.fill(0); this.late.fill(0); this.force.fill(0); this.kx.fill(0); this.hx.fill(0); this.hv.fill(0); this.hon = this.hlate = false; this.seen = 0; }
  /** adds what is still being carried for a joint, in radians, to sum[0] */
  left(i) { const x = this.x, k = i*3; if (this.on[i]) this.sum[0] += sqrt(x[k]*x[k]+x[k+1]*x[k+1]+x[k+2]*x[k+2]); }

  /** raw: the first moment of a blow that lands, which must hit hard: only a pose far away from the last one gets the time it needs
      src to out. In NOW: CUT, seconds when a new clip begins with this frame, else 0. BY, seconds until contact, by which it must be gone, else 0. DT is game time, REAL the time on screen: in a hit-stop the game stands nearly still but the difference still dies away */
  carry(src, out, raw) {
    let cut = NOW[CUT]; const dt = NOW[DT], real = NOW[REAL], by = NOW[BY], { b, q1, q2, s1, was, x, v, rate, on, late, force, seen, n } = this, S = src.q, O = out.q, help = b.isHelper, k60 = dt*60, longest = by > 0 ? max(.05, min(T.most, by)) : T.most; if (seen && !cut && this.rebased(S)) cut = T.least;
    for (let i = 0; i < n; i++) {
      const q = i*4, r = i*3; if (help[i] || i === this.root) { O[q] = S[q]; O[q+1] = S[q+1]; O[q+2] = S[q+2]; O[q+3] = S[q+3]; continue; }
      if (seen) {
        const d = min(1, abs(S[q]*s1[q]+S[q+1]*s1[q+1]+S[q+2]*s1[q+2]+S[q+3]*s1[q+3])), step = d < .99999 ? 2*acos(d) : 0; let secs = cut || force[i]; if (!secs && !raw && step > .12 && step > T.pop*k60 && step/dt > was[i]*1.7+6) secs = T.popFor; was[i] = step/dt;
        if (secs) {
          turnOf(x, r, q1, q, S, q); const a = sqrt(x[r]*x[r]+x[r+1]*x[r+1]+x[r+2]*x[r+2]); if (seen > 1) { turnOf(W3, 0, q1, q, q2, q); const g = 1/this.dt1; v[r] = W3[0]*g; v[r+1] = W3[1]*g; v[r+2] = W3[2]*g; } else v[r] = v[r+1] = v[r+2] = 0;
          const y = rate[i] = END/min(longest, max(secs, min(T.least, secs), a/(raw ? T.hitSpin : T.spin))), l = sqrt(v[r]*v[r]+v[r+1]*v[r+1]+v[r+2]*v[r+2]), m = y*(a+.18); if (l > m) { const f = m/l; v[r] *= f; v[r+1] *= f; v[r+2] *= f; } on[i] = late[i] = 1;
        } else if (late[i]) {      // one frame later the new clip's own speed is known, and only the difference goes on
          late[i] = 0; turnOf(W3, 0, S, q, s1, q); const g = exp(-rate[i]*real)/real; v[r] -= W3[0]*g; v[r+1] -= W3[1]*g; v[r+2] -= W3[2]*g; const y = rate[i], a = sqrt(x[r]*x[r]+x[r+1]*x[r+1]+x[r+2]*x[r+2]), l = sqrt(v[r]*v[r]+v[r+1]*v[r+1]+v[r+2]*v[r+2]), m = y*(a+.18); if (l > m) { const f = m/l; v[r] *= f; v[r+1] *= f; v[r+2] *= f; }
        }
        force[i] = 0;
      }
      if (on[i]) {
        const y = rate[i], e = exp(-y*real); let far = 0, fast = 0; for (let c = r; c < r+3; c++) { const j = v[c]+x[c]*y; x[c] = e*(x[c]+j*real); v[c] = e*(v[c]-j*y*real); far += x[c]*x[c]; fast += v[c]*v[c]; }
        if (far < 1e-6 && fast < 4e-3) { on[i] = 0; x[r] = x[r+1] = x[r+2] = v[r] = v[r+1] = v[r+2] = 0; O[q] = S[q]; O[q+1] = S[q+1]; O[q+2] = S[q+2]; O[q+3] = S[q+3]; } else turnBy(O, q, x, r, S, q);
      } else { O[q] = S[q]; O[q+1] = S[q+1]; O[q+2] = S[q+2]; O[q+3] = S[q+3]; }
    }
    NOW[CUT] = cut; this.cut = cut > 0 && seen > 0; this.longest = longest; this.hips(src, out);
    const K = src.k, k1 = this.k1, kx = this.kx, y = END/max(cut || .1, .1), e = exp(-y*real); for (let i = 0; i < n; i++) { if (seen && cut) kx[i] = k1[i]-K[i]; if (kx[i]) { kx[i] *= e; if (abs(kx[i]) < 1e-3) kx[i] = 0; } out.k[i] = K[i]+kx[i]; }
  }
  // a pose maker that fades out of body.cur starts from what was shown, with the carried difference already in it: then nothing may be carried twice
  rebased(S) {
    const { on, q1, s1, n } = this; let a = 0, c = 0; for (let i = 1; i < n; i++) if (on[i]) { const q = i*4; a += 1-min(1, abs(S[q]*q1[q]+S[q+1]*q1[q+1]+S[q+2]*q1[q+2]+S[q+3]*q1[q+3])); c += 1-min(1, abs(S[q]*s1[q]+S[q+1]*s1[q+1]+S[q+2]*s1[q+2]+S[q+3]*s1[q+3])); }
    return c > .002 && a < c*.35;
  }
  hips(src, out) {
    const dt = NOW[DT], real = NOW[REAL], cut = NOW[CUT], longest = this.longest, { hx, hv, h1, h2, hs, seen } = this, h = src.hips; if (seen) {
      const step = sqrt((h[0]-hs[0])*(h[0]-hs[0])+(h[1]-hs[1])*(h[1]-hs[1])+(h[2]-hs[2])*(h[2]-hs[2])), k = dt*60, pop = step > .06 && step > .08*k && step/dt > this.hwas*1.7+1.8; this.hwas = step/dt;
      if (cut || pop) { let a = 0; for (let c = 0; c < 3; c++) { hx[c] = h1[c]-h[c]; a += hx[c]*hx[c]; hv[c] = seen > 1 ? min(4, max(-4, (h1[c]-h2[c])/this.dt1)) : 0; } this.hr = END/min(longest, max(cut || T.popFor, T.least, sqrt(a)/3.2)); this.hon = this.hlate = true; }
      else if (this.hlate) { this.hlate = false; const g = exp(-this.hr*real)/real; for (let c = 0; c < 3; c++) hv[c] -= min(4, max(-4, (h[c]-hs[c])*g)); }
    }
    if (this.hon) { const y = this.hr, e = exp(-y*real); let s = 0; for (let c = 0; c < 3; c++) { const j = hv[c]+hx[c]*y; hx[c] = e*(hx[c]+j*real); hv[c] = e*(hv[c]-j*y*real); s += abs(hx[c])+abs(hv[c])*.05; } if (s < 2e-3) { this.hon = false; hx[0] = hx[1] = hx[2] = hv[0] = hv[1] = hv[2] = 0; } }
    for (let c = 0; c < 3; c++) this.hp[c] = out.hips[c] = h[c]+hx[c];      // hp: before the weight, the stairs and the feet add theirs. Those go on by themselves over a change, so they must not be carried as well
  }
  /** after everything else has been laid on top: this is what was shown */
  remember(src, out) { const real = NOW[REAL], t = this.q2; this.q2 = this.q1; this.q1 = t; t.set(out.q); this.s1.set(src.q); this.k1.set(out.k); for (let c = 0; c < 3; c++) { this.h2[c] = this.h1[c]; this.h1[c] = this.hp[c]; this.hs[c] = src.hips[c]; } this.dt1 = real; if (this.seen < 2) this.seen++; }
}
