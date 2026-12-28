// How Reid lies on the Lark: chest on the pad, hands on the bar, legs along the keel. Everything follows the attitude of the craft.
import { clamp, smooth } from '../engine/math.js';
import { T } from './tune.js';
const { sin, cos } = Math;
export function createRider(W, H, F) {
  const q = [0, 0, 0, 1], a = [0, 0, 0, 1], pt = [0, 0, 0], pl = [0, 0, 0], S = { k: 0, look: 0, nod: 0, tuck: 0 }; let snap = null;
  // attitude of the craft without its heading, as a quaternion: nose up first, then the lean
  const attitude = () => { const p = -F.pitch/2, r = F.roll/2, sx = sin(p), cx = cos(p), sz = sin(r), cz = cos(r); a[0] = sx*cz; a[1] = -sx*sz; a[2] = cx*sz; a[3] = cx*cz; };
  const mul = (x, y, z, w) => { q[0] = a[3]*x+a[0]*w+a[1]*z-a[2]*y; q[1] = a[3]*y-a[0]*z+a[1]*w+a[2]*x; q[2] = a[3]*z+a[0]*y-a[1]*x+a[2]*w; q[3] = a[3]*w-a[0]*x-a[1]*y-a[2]*z; return q; };
  const at = (x, y, z) => { const tx = 2*(a[1]*z-a[2]*y), ty = 2*(a[2]*x-a[0]*z), tz = 2*(a[0]*y-a[1]*x); pt[0] = x+a[3]*tx+a[1]*tz-a[2]*ty; pt[1] = y+a[3]*ty+a[2]*tx-a[0]*tz+T.seat.drop; pt[2] = z+a[3]*tz+a[0]*ty-a[1]*tx; return pt; };
  const pole = (x, y, z) => { pl[0] = x; pl[1] = y; pl[2] = z; return pl; };
  const prone = R => { attitude(); const w = W.time, s = clamp(F.speed/45), j = (sin(w*27)*.5+sin(w*41+1)*.5)*.006*(s+F.scrape*2), lean = clamp(F.roll, -1.1, 1.1), g = S.tuck, h = T.seat.hips;
    const tilt = 1.44-.10*g+j, st = sin(tilt/2), ct = cos(tilt/2), y = lean*.10; mul(st*cos(y/2), ct*sin(y/2), -st*sin(y/2), ct*cos(y/2)); R.quat('hips', q);
    const p = at(-lean*.035, h[1]+j-.012*g, h[2]-.03*F.brake); R.hips(p[0], p[1]-R.dim.hipY, p[2]);
    R.rot('spine', -.05+.03*g, 0, lean*.05); R.rot('chest', -.10+.05*g, S.look*.10, lean*.06); R.rot('neck', -.42+.08*g, S.look*.25, -lean*.10); R.rot('head', -.62+.16*g-S.nod*.4, S.look*.40, -lean*.16);
    // elbows down and out; the inner leg bends in a turn
    R.hand('L', at(.268, .292, .872), pole(.75, -.55, -.2)); R.hand('R', at(-.268, .292, .872), pole(-.75, -.55, -.2));
    const b = .16+.30*F.brake+j*3; R.leg('L', -.06-.10*lean, .115, .05, b+.22*Math.max(0, -lean)); R.leg('R', -.06+.10*lean, .115, .05, b+.22*Math.max(0, lean)); R.fins(.05+.05*s*(1+sin(w*19)*.4)+.2*F.brake, .5); };
  return { S,
    take() { const B = H.body; if (B) snap = snap ? snap.copy(B.cur) : B.keep(); S.k = 0; },
    update(dt, look, tip) { const B = H.body; S.look += (clamp(look, -1, 1)-S.look)*Math.min(1, dt*7); S.nod += (clamp(tip-F.pitch, -.5, .5)-S.nod)*Math.min(1, dt*6); S.tuck += ((F.boosting ? 1 : clamp(F.speed/60))-S.tuck)*Math.min(1, dt*6); if (!B) return; S.k = Math.min(1, S.k+dt/.24); const p = B.pose(prone, W.time); if (S.k < 1 && snap) B.blend(snap, p, smooth(0, 1, S.k)); } };
}
