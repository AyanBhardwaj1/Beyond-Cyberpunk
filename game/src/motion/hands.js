// Hands and feet that arrive. A strike lands on the body it is meant for, a hold keeps both hands on it, and a hand that a clip places (a ledge, a lamp, a pole)
// is put back on its place after the body under it has been carried or leaned.
import { T, NOW, RY, COS, SIN, SCALE } from './tune.js';
import { bend, point, TO } from './limb.js';
const { sin, cos, sqrt, min, max } = Math, IKN = 12, ease = x => { x = min(1, max(0, x)); return x*x*(3-2*x); };
// K: the share of a movement.  SIDE: metres a hand is moved over in his own space
const K = new Float64Array(1), SIDE = new Float64Array(1), HOLD = new Float64Array(1);
export class Hands {
  constructor(b) { this.b = b; this.at = new Float64Array(3); this.w = new Float64Array(2); this.gap = new Float64Array(3); this.fixed = false; this.act = null; this.since = 0; this.chain = [['armL', 'foreL', 'handL'], ['armR', 'foreR', 'handR'], ['legL', 'shinL', 'footL'], ['legR', 'shinR', 'footR']].map(l => l.map(n => b.index[n])); }
  reset() { this.act = null; }
  // the part of a placed hand that nothing above may move: into this.w
  hold(src, J) { for (let i = 0; i < 2; i++) { const w = src.ik[i*IKN]; if (!(w > 0)) { this.w[i] = 0; continue; } const l = this.chain[i]; J.sum[0] = 0; J.left(l[0]); J.left(l[1]); this.w[i] = w*max(0, 1-J.sum[0]*1.6); } }
  again(src, out, J) {      // NOW[RY]: how far the body is still turned back; hands placed relative to the body turn with it
    this.hold(src, J); const ry = NOW[RY], b = this.b, p = b.wp, I = src.ik, K = out.ik, c = cos(ry), s = sin(ry); for (let i = 0; i < 2; i++) { const w = this.w[i], o = i*IKN, L = b.limb[i]; for (let n = 0; n < IKN; n++) K[o+n] = I[o+n]; if (w < .01) continue; const tx = I[o+1]*c+I[o+3]*s, tz = I[o+3]*c-I[o+1]*s; K[o+1] = tx; K[o+3] = tz; b.collar(out.q, L); b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const e = L.end*3; TO[0] = p[e]+(tx-p[e])*w; TO[1] = p[e+1]+(I[o+2]-p[e+1])*w; TO[2] = p[e+2]+(tz-p[e+2])*w; bend(b, out, L); }
  }
  strike(a, out, hero) {
    const o = this.partner(a, hero); HOLD[0] = o ? ease((a === hero ? o : a).act.t/T.clasp) : 0; this.blow(a, out); if (HOLD[0] > .01) this.clasp(a, out, o);
  }
  // the one he holds by the wrists, or the one who holds him
  partner(a, hero) { const r = a.act; if (!r || !hero?.act) return null; if (r.name === 'swung') return hero.act.target === a && hero.body ? hero : null; const t = a === hero ? r.target : null; return t?.act?.name === 'swung' && t.body ? t : null; }
  // Both reach for the same place between the two shoulders, each as far as his arms are long: left meets right, because they face each other. The other's shoulder is taken
  // in his own space (it changes slowly) and carried by where he stands now, so nothing trails behind however fast they turn
  clasp(a, out, o) {
    const k = HOLD[0], { b } = this, B = o.body, sa = NOW[SCALE], sb = o.scale ?? 1, c = NOW[COS], s = NOW[SIN], e = cos(o.yaw), f = sin(o.yaw), p = b.wp;
    // the one who is swung hangs from the hands: if four arms are too short, his body follows them
    if (a.act.name === 'swung') {
      const g = this.gap; g[0] = g[1] = g[2] = 0; for (let i = 0; i < 2; i++) { const L = b.limb[i], R = B.limb[1-i], j = R.A*3, m = L.A*3, x = B.wp[j]*sb, z = B.wp[j+2]*sb, wx = o.p[0]+x*e+z*f-a.p[0], wz = o.p[2]+z*e-x*f-a.p[2]; b.collar(out.q, L); b.fk(out, L.A);
        const dx = (wx*c-wz*s)/sa-p[m], dy = (o.p[1]+B.wp[j+1]*sb-a.p[1])/sa-p[m+1], dz = (wx*s+wz*c)/sa-p[m+2], d = sqrt(dx*dx+dy*dy+dz*dz) || 1, more = max(0, d-(L.la+L.lb+(R.la+R.lb)*sb/sa)*.97)/d*.5; g[0] += dx*more; g[1] += dy*more; g[2] += dz*more; }
      const l = sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2]), q = k*(l > T.claspMax ? T.claspMax/l : 1); if (l > 1e-3) { out.hips[0] += g[0]*q; out.hips[1] += g[1]*q; out.hips[2] += g[2]*q; for (let i = 0; i < 6; i++) b.fk(out, i); }
    }
    for (let i = 0; i < 2; i++) {
      const L = b.limb[i], R = B.limb[1-i], j = R.A*3, x = B.wp[j]*sb, z = B.wp[j+2]*sb, wx = o.p[0]+x*e+z*f-a.p[0], wz = o.p[2]+z*e-x*f-a.p[2]; b.collar(out.q, L); b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const m = L.A*3, h = L.end*3;
      const dx = (wx*c-wz*s)/sa-p[m], dy = (o.p[1]+B.wp[j+1]*sb-a.p[1])/sa-p[m+1], dz = (wx*s+wz*c)/sa-p[m+2], mine = (L.la+L.lb)*sa, part = mine/(mine+(R.la+R.lb)*sb);
      TO[0] = p[h]+(p[m]+dx*part-p[h])*k; TO[1] = p[h+1]+(p[m+1]+dy*part-p[h+1])*k; TO[2] = p[h+2]+(p[m+2]+dz*part-p[h+2])*k; bend(b, out, L); if (out.fist) out.fist[i] += (1-out.fist[i])*k;
    }
  }
  blow(a, out) {
    const act = a.act, m = act?.move, limb = m?.limb, t = act?.target; if (!limb || !t || !(act.left < T.hit)) { this.act = null; return; }
    if (this.act !== act) { this.act = act; this.fixed = false; } const after = -act.left-(limb === 'hold' ? m.active : .02), k = (1-HOLD[0])*(act.missed ? 0 : after > 0 ? 1-ease(after/T.hitOut) : ease(1-act.left/T.hit)); if (k < .01) return;
    // a place on the near side of the opponent; once touched it stays there while the hand draws back
    if (!this.fixed) { const q = this.at, dx = a.p[0]-t.p[0], dz = a.p[2]-t.p[2], d = sqrt(dx*dx+dz*dz) || 1, r = (t.r ?? .34)*.55, h = t.h ?? 1.72, low = m.place === 'low' || m.low || m.effect === 'trip' || limb[0] === 'f' && m.kind === 'light' && !m.air && !m.back; q[0] = t.p[0]+dx/d*r; q[1] = t.p[1]+h*(m.effect === 'pin' ? .16 : low ? .22 : m.place === 'high' ? .82 : m.place === 'mid' ? .64 : limb === 'feet' ? .60 : .70); q[2] = t.p[2]+dz/d*r; if (act.struck && limb !== 'hold') this.fixed = true; }
    const R = act.mirror ? 0 : 1; K[0] = k; SIDE[0] = 0; if (limb === 'handR') this.send(a, out, R); else if (limb === 'footR') this.send(a, out, 2+R); else if (limb === 'hands' || limb === 'hold') { SIDE[0] = limb === 'hold' ? .19 : .11; this.send(a, out, 0); SIDE[0] = -SIDE[0]; this.send(a, out, 1); } else if (limb === 'feet') { SIDE[0] = .10; this.send(a, out, 2); SIDE[0] = -.10; this.send(a, out, 3); } else if (limb === 'elbowR') this.joint(a, out, R); else if (limb === 'kneeR') this.joint(a, out, 2+R);
  }
  // the elbow or the knee itself is what lands
  joint(a, out, i) { const { b, at } = this, sc = NOW[SCALE], c = NOW[COS], s = NOW[SIN], x = at[0]-a.p[0], z = at[2]-a.p[2]; TO[0] = (x*c-z*s)/sc; TO[1] = (at[1]-a.p[1])/sc; TO[2] = (x*s+z*c)/sc; point(b, out, b.limb[i], K, T.jointMost); }
  // limb i towards the point, moved sideways in his own space. It keeps its own path and is moved over by what is missing, never by more than hitMax: so nothing switches on or off on the way
  send(a, out, i) {
    const k = K[0], side = SIDE[0], { b, at } = this, sc = NOW[SCALE], c = NOW[COS], s = NOW[SIN], x = at[0]-a.p[0], z = at[2]-a.p[2], L = b.limb[i], arm = i < 2, p = b.wp, j = L.A*3, e = L.end*3; let lx = (x*c-z*s)/sc+side, ly = (at[1]-a.p[1])/sc, lz = (x*s+z*c)/sc;
    if (arm) b.collar(out.q, L); b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const dx = lx-p[j], dy = ly-p[j+1], dz = lz-p[j+2], d = sqrt(dx*dx+dy*dy+dz*dz) || 1, off = (arm ? .10 : .06)/d; lx -= dx*off; ly -= dy*off; lz -= dz*off;
    const mx = lx-p[e], my = ly-p[e+1], mz = lz-p[e+2], miss = sqrt(mx*mx+my*my+mz*mz) || 1, part = k*min(1, T.hitMax/miss); TO[0] = p[e]+mx*part; TO[1] = p[e+1]+my*part; TO[2] = p[e+2]+mz*part; bend(b, out, L);
  }
}
