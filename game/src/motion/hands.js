// Hands and feet that arrive. A strike lands on the body it is meant for, a hold keeps both hands on it, and a hand that a clip places (a ledge, a lamp, a pole)
// is put back on its place after the body under it has been carried or leaned.
import { T } from './tune.js';
import { bend, point, TO } from './limb.js';
const { sin, cos, sqrt, min, max } = Math, IKN = 12, ease = x => { x = min(1, max(0, x)); return x*x*(3-2*x); };
export class Hands {
  constructor(b) { this.b = b; this.at = new Float64Array(3); this.fixed = false; this.act = null; this.since = 0; this.chain = [['armL', 'foreL', 'handL'], ['armR', 'foreR', 'handR'], ['legL', 'shinL', 'footL'], ['legR', 'shinR', 'footR']].map(l => l.map(n => b.index[n])); }
  reset() { this.act = null; }
  // the part of a placed hand that nothing above may move
  hold(src, J, i) { const w = src.ik[i*IKN]; return w > 0 ? w*max(0, 1-(J.left(this.chain[i][0])+J.left(this.chain[i][1]))*1.6) : 0; }
  again(src, out, J, ry) {      // ry: how far the body is still turned back; hands placed relative to the body turn with it
    const b = this.b, p = b.wp, I = src.ik, K = out.ik, c = cos(ry), s = sin(ry); for (let i = 0; i < 2; i++) { const w = this.hold(src, J, i), o = i*IKN, L = b.limb[i]; for (let n = 0; n < IKN; n++) K[o+n] = I[o+n]; if (w < .01) continue; const tx = I[o+1]*c+I[o+3]*s, tz = I[o+3]*c-I[o+1]*s; K[o+1] = tx; K[o+3] = tz; b.collar(out.q, L); b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const e = L.end*3; TO[0] = p[e]+(tx-p[e])*w; TO[1] = p[e+1]+(I[o+2]-p[e+1])*w; TO[2] = p[e+2]+(tz-p[e+2])*w; bend(b, out, L); }
  }
  strike(a, out) {
    const act = a.act, m = act?.move, limb = m?.limb, t = act?.target; if (!limb || !t || !(act.left < T.hit)) { this.act = null; return; }
    if (this.act !== act) { this.act = act; this.fixed = false; } const after = -act.left-(limb === 'hold' ? m.active : .02), k = act.missed ? 0 : after > 0 ? 1-ease(after/T.hitOut) : ease(1-act.left/T.hit); if (k < .01) return;
    // a place on the near side of the opponent; once touched it stays there while the hand draws back
    if (!this.fixed) { const q = this.at, dx = a.p[0]-t.p[0], dz = a.p[2]-t.p[2], d = sqrt(dx*dx+dz*dz) || 1, r = (t.r ?? .34)*.55, h = t.h ?? 1.72, low = m.place === 'low' || m.low || m.effect === 'trip' || limb[0] === 'f' && m.kind === 'light' && !m.air && !m.back; q[0] = t.p[0]+dx/d*r; q[1] = t.p[1]+h*(m.effect === 'pin' ? .16 : low ? .22 : m.place === 'high' ? .82 : m.place === 'mid' ? .64 : limb === 'feet' ? .60 : .70); q[2] = t.p[2]+dz/d*r; if (act.struck && limb !== 'hold') this.fixed = true; }
    const R = act.mirror ? 0 : 1; if (limb === 'handR') this.send(a, out, R, 0, k); else if (limb === 'footR') this.send(a, out, 2+R, 0, k); else if (limb === 'hands' || limb === 'hold') { const w = limb === 'hold' ? .19 : .11; this.send(a, out, 0, w, k); this.send(a, out, 1, -w, k); } else if (limb === 'feet') { this.send(a, out, 2, .10, k); this.send(a, out, 3, -.10, k); } else if (limb === 'elbowR') this.joint(a, out, R, k); else if (limb === 'kneeR') this.joint(a, out, 2+R, k);
  }
  // the elbow or the knee itself is what lands
  joint(a, out, i, k) { const { b, at } = this, sc = a.scale ?? 1, c = cos(a.yaw), s = sin(a.yaw), x = at[0]-a.p[0], z = at[2]-a.p[2]; TO[0] = (x*c-z*s)/sc; TO[1] = (at[1]-a.p[1])/sc; TO[2] = (x*s+z*c)/sc; point(b, out, b.limb[i], k, T.jointMost); }
  // limb i towards the point, moved sideways in his own space. It keeps its own path and is moved over by what is missing, never by more than hitMax: so nothing switches on or off on the way
  send(a, out, i, side, k) {
    const { b, at } = this, sc = a.scale ?? 1, c = cos(a.yaw), s = sin(a.yaw), x = at[0]-a.p[0], z = at[2]-a.p[2], L = b.limb[i], arm = i < 2, p = b.wp, j = L.A*3, e = L.end*3; let lx = (x*c-z*s)/sc+side, ly = (at[1]-a.p[1])/sc, lz = (x*s+z*c)/sc;
    if (arm) b.collar(out.q, L); b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const dx = lx-p[j], dy = ly-p[j+1], dz = lz-p[j+2], d = sqrt(dx*dx+dy*dy+dz*dz) || 1, off = (arm ? .10 : .06)/d; lx -= dx*off; ly -= dy*off; lz -= dz*off;
    const mx = lx-p[e], my = ly-p[e+1], mz = lz-p[e+2], miss = sqrt(mx*mx+my*my+mz*mz) || 1, part = k*min(1, T.hitMax/miss); TO[0] = p[e]+mx*part; TO[1] = p[e+1]+my*part; TO[2] = p[e+2]+mz*part; bend(b, out, L);
  }
}
