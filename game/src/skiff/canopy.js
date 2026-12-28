// The canopy display: what he needs to read at forty metres a second, drawn in light in front of the bow and leaning with the craft. Speed left, height right, one line to where he is going.
import { clamp, damp, wrap } from '../engine/math.js';
const { sin, cos, hypot, abs, tan, max, min, PI } = Math;
export default function (X) {
  const { W, F, S } = X, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], R = [0, 0, 0], U = [0, 0, 0], g = [0, 0, 0], C = { on: 0, goal: null, d: 0 }; let sp = '0', hi = '0M', far = '', spN = 0, hiN = 0, farN = -1, t = 0, mark = null;
  const pick = () => { const M = W.story?.marks; mark = null; if (M) for (const m of M) if (m.p && (m.kind === 'goal' || m.kind === 'event') && (!mark || m.kind === 'goal')) mark = m; if (!mark && W.world?.run?.gate?.p) mark = W.world.run.gate; };
  C.update = dt => { C.on = damp(C.on, S.mode === 'ride' ? 1 : 0, S.mode === 'ride' ? 5 : 12, dt); if (C.on < .02) return; if ((t -= dt) > 0) return; t = .08; const s = Math.round(hypot(F.v[0], F.v[1], F.v[2])), h = Math.round(min(999, F.above)); if (s !== spN) sp = String(spN = s); if (h !== hiN) hi = (hiN = h)+'M'; pick(); if (mark) { const d = Math.round(hypot(mark.p[0]-F.p[0], mark.p[1]-F.p[1], mark.p[2]-F.p[2])); if (d !== farN) far = (farN = d)+'M'; } };
  // a point on the display: x to the right, y up, measured from a place over the bow
  const at = (B, x, y, z, o) => { for (let k = 0; k < 3; k++) o[k] = B[12+k]-B[k]*x+B[4+k]*y+B[8+k]*z; return o; };
  C.show = (L, B, away) => {
    if (C.on < .02 || W.settings.hud === false) return; const cd = W.cam.dir, on = C.on*clamp((cd[0]*B[8]+cd[1]*B[9]+cd[2]*B[10]-.15)*3); if (on < .02) return; const px = 2*tan(W.cam.fov/2)*away/900, h = clamp(px*19, .10, .34), w = .92+.25*clamp((away-4)/4), y0 = .78, z = 1.5, fast = clamp(spN/45), hot = F.boost, low = W.hero.lumen < 12;
    for (let k = 0; k < 3; k++) { R[k] = -B[k]; U[k] = B[4+k]; } L.frame(R, U);
    // speed: an arc that fills, open towards the middle
    const N = 14, r = w, arc = i => { const q = (-.42+.84*i/N); return q; }; for (let i = 0; i < N; i++) { const q0 = arc(i), q1 = arc(i+.72), lit = i/N < fast; at(B, -cos(q0)*r, y0+sin(q0)*r, z, a); at(B, -cos(q1)*r, y0+sin(q1)*r, z, b); L.seg(a, b, lit ? .009 : .004, 1, lit ? .46+.3*hot : .42, lit ? .10+.4*hot : .10, (lit ? 1.5+hot : .30)*on); }
    // height: the same arc on the other side, with a mark that rides on it up to a hundred metres
    { at(B, cos(.42)*r, y0-sin(.42)*r, z, a); for (let i = 1; i <= 6; i++) { const q = -.42+.84*i/6; at(B, cos(q)*r, y0+sin(q)*r, z, b); L.seg(a, b, .004, 1, .42, .10, .30*on); for (let k = 0; k < 3; k++) a[k] = b[k]; } const q = -.42+.84*Math.sqrt(clamp(hiN/110)); at(B, cos(q)*(r-.09), y0+sin(q)*(r-.09), z, a); at(B, cos(q)*(r+.05), y0+sin(q)*(r+.05), z, b); L.seg(a, b, .010, 1, .55, .16, 1.6*on); }
    L.text(sp, at(B, -r-.10, y0, z, c), h, 1, .62, .24, 1.25*on, 1); L.text(hi, at(B, r+.10, y0, z, c), h*.82, 1, .62, .24, .95*on, 0);
    // the way: a thin line from the bow towards the goal, with its distance. Straight ahead it shrinks to a mark
    if (mark) { const p = F.p; let x = mark.p[0]-p[0], y = mark.p[1]-p[1], q = mark.p[2]-p[2]; const d = hypot(x, y, q) || 1; if (d > 12) { x /= d; y /= d; q /= d; const s = 2.6; at(B, 0, .20, 1.75, a); b[0] = a[0]+x*s; b[1] = a[1]+y*s; b[2] = a[2]+q*s; L.seg(b, a, .009, 1, .62, .22, 1.7*on, .8); for (const e of [-1, 1]) { const rx = q*e*.16, rz = -x*e*.16; c[0] = b[0]-x*.24+rx; c[1] = b[1]-y*.24; c[2] = b[2]-q*.24+rz; L.seg(c, b, .008, 1, .62, .22, 1.7*on); } c[0] = b[0]+x*.1; c[1] = b[1]+y*.1+h*1.3; c[2] = b[2]+q*.1; L.text(far, c, h*.88, 1, .70, .34, 1.35*on, .5); } }
  };
  C.draw = null; return C;
}
