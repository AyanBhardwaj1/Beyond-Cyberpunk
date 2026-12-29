// On the line. A heavy man in armour hangs from one hand: where the line pulls hardest, at the lowest point, he draws his knees and his belly together; on the way out he lets himself get long again,
// and when he lets go he is stretched for a moment before he gathers himself in the air. Small turns on springs on top of the clip, so nothing ever jumps. Reads a.tether.pull (0 slack, .33 hanging, 1 at three times his weight).
import { NOW, DT, HL, SWING } from './tune.js';
import { turnBy } from './joints.js';
const { exp, min, max, acos, abs } = Math, BY = new Float64Array(3), G = 0, L = 2, OFF = 4, ON = 5;      // G: how far he is drawn together, L: how long he makes himself, each with its speed behind it. OFF: seconds since he let go
export class Swing {
  constructor(b) { const I = b.index; this.s = new Float64Array(6); this.s[OFF] = 9; this.I = [I.spine, I.chest, I.head, I.armL, I.legL, I.legR, I.shinL, I.shinR].map(i => i*4); }
  reset() { this.s.fill(0); this.s[OFF] = 9; }
  // goes to BY[0] without overshooting
  go(i, w) { const s = this.s, dt = NOW[DT], e = exp(-w*dt), to = BY[0], x = s[i]-to, j = s[i+1]+x*w; s[i] = to+e*(x+j*dt); s[i+1] = e*(s[i+1]-j*w*dt); }
  // cut: another clip begins, and what was shown, this layer's turns too, is carried over by the joints: start from nothing, or it would count twice
  lay(a, out, cut) {
    const s = this.s, vy = a.v[1]; if (cut) s[G] = s[G+1] = s[L] = s[L+1] = 0; const k = a.state === 'tether' && a.tether && !a.tether.mode ? a.tether : null; if (k) { s[ON] = 1; s[OFF] = 0; } else { if (s[ON] > 0 && (a.grounded || a.act)) s[OFF] = 9; s[ON] = 0; s[OFF] += NOW[DT]; if (s[OFF] > 2) { s[G] = s[G+1] = s[L] = s[L+1] = 0; return; } }
    const S = SWING, p = k ? min(1, max(0, ((k.pull ?? .3)-S.from)/(S.full-S.from))) : 0, w = min(1, max(0, (vy-S.open)/S.wide)), u = w*w*(3-2*w); BY[0] = p*p*(3-2*p)*(1-u); this.go(G, k ? S.in : S.out); BY[0] = k ? u*S.rising : s[OFF] < S.long ? 1 : 0; this.go(L, k ? 7 : S.reach);
    const g = s[G], l = s[L], q = out.q, I = this.I; if (abs(g)+abs(l) < 1e-3) return;
    BY[1] = BY[2] = 0; BY[0] = g*S.spine-l*S.arch*.4; turnBy(q, I[0], BY, 0, q, I[0]); BY[0] = g*S.chest-l*S.arch*.6; turnBy(q, I[1], BY, 0, q, I[1]); BY[0] = -g*(S.spine+S.chest)*.7+l*S.arch*.5; turnBy(q, I[2], BY, 0, q, I[2]);
    BY[0] = 0; BY[2] = (l-g)*S.arm*(1-NOW[HL]); turnBy(q, I[3], BY, 0, q, I[3]); BY[2] = 0;
    for (let i = 0; i < 2; i++) { const m = i ? 1.2 : 1, h = I[4+i], n = I[6+i], bent = 2*acos(min(1, abs(q[n+3]))); BY[0] = -g*S.thigh*m+l*S.back; turnBy(q, h, BY, 0, q, h); BY[0] = g*S.knee*m-min(l*S.straight, bent*.7); turnBy(q, n, BY, 0, q, n); }
  }
}
