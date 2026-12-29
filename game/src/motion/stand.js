// How somebody stands who has nothing to do: the weight rests on one leg for a while, then goes over to the other. The free hip drops and its knee gives way, the shoulders tilt
// against it, the head stays level. He breathes, and he looks around: the head goes quickly to something, rests there, and the chest follows a little. Each suit in its own way (STAND in tune.js).
import { T, NOW, DT, HL, HR, YAW, STAND, HOLD, PACE, SIDE, SINK, ROLL, TWIST, VIEW, STAY, QUICK, BREATH, DEEP } from './tune.js';
import { turnBy } from './joints.js';
const { sin, exp, min, max, abs, atan2, round, PI } = Math, TAU = PI*2, BY = new Float64Array(3), wrap = a => a-TAU*round(a/TAU);
const U = 0, UV = 1, LEG = 2, NEXT = 3, HY = 4, HYV = 5, HX = 6, HXV = 7, CY = 8, CYV = 9, GY = 10, GX = 11, LOOK = 12, AIR = 13, SEED = 14, CAM = 15, CALM = 16, NEAR = 18, NA = 19, SP = new Float64Array(3);
/** how much he stands with nothing to do, 0..1: written by weight.js before every lay */
export const WANT = 20, ON = 17;      // ON: how much of it he does now
export class Stand {
  constructor(b, W) { const I = b.index; this.b = b; this.W = W; this.s = new Float64Array(21); Stand.n = (Stand.n ?? 0)+1; this.s[SEED] = Stand.n*7919%2147483647; this.s[LEG] = Stand.n%2 ? 1 : -1; this.I = [I.spine, I.chest, I.neck, I.head, I.armL, I.armR].map(i => i*4); this.see = this.see.bind(this); }
  reset() { const s = this.s; s[ON] = s[U] = s[UV] = s[HY] = s[HYV] = s[HX] = s[HXV] = s[CY] = s[CYV] = 0; }
  // 0..1, always the same row for the same body
  dice() { const s = this.s; s[SEED] = s[SEED]*16807%2147483647; return s[SEED]/2147483647; }      // only when something new begins, not in every picture
  // SP: where to, how quick, seconds. Goes there without overshooting
  go(i) { const s = this.s, w = SP[1], e = exp(-w*SP[2]), x = s[i]-SP[0], j = s[i+1]+x*w; s[i] = SP[0]+e*(x+j*SP[2]); s[i+1] = e*(s[i+1]-j*w*SP[2]); }
  // whoever is nearest in front of him, up to 11 m away, is worth a look: opponents, helpers, the people of the ward
  see(o) { const s = this.s, a = this.a; if (o === a || o.dead || o.hidden || !o.p || o.team === 'prop') return; const x = o.p[0]-a.p[0], z = o.p[2]-a.p[2], d = x*x+z*z; if (d > s[NEAR] || d < .4) return; const y = wrap(atan2(x, z)-NOW[YAW]); if (abs(y) > 1.2) return; s[NEAR] = d; s[NA] = y; }
  lay(a, out) {
    const s = this.s, dt = NOW[DT], P = STAND[a === this.W.hero ? a.suit?.id : 'choir'] ?? STAND.rest, q = out.q, I = this.I; s[ON] += (s[WANT]-s[ON])*(1-exp((s[WANT] < s[ON] ? -T.away : -2.2)*dt)); const on = s[ON]; if (on < .02) s[NEXT] = min(s[NEXT], 1.2); if (on < .005) return;
    if ((s[NEXT] -= dt) < 0) { s[LEG] = -s[LEG]; s[NEXT] = P[HOLD]*(.6+.9*this.dice()); } SP[0] = s[LEG]; SP[1] = P[PACE]; SP[2] = dt; this.go(U); s[AIR] += P[BREATH]*dt;
    // while the player turns the view the head belongs to the view
    { const c = this.W.cam.dir, y = c[0]*.7+c[2]; if (abs(y-s[CAM]) > .001) s[CALM] = 0; else s[CALM] += dt; s[CAM] = y; }
    if (s[CALM] < 1.6 || !P[VIEW]) { s[GY] = s[GX] = 0; s[LOOK] = .4; } else if ((s[LOOK] -= dt) < 0) { s[LOOK] = P[STAY]*(.45+1.3*this.dice()); const k = this.dice(); if (k < .30) s[GY] = s[GX] = 0; else { s[GY] = (this.dice()*2-1)*P[VIEW]; s[GX] = .10-.28*this.dice(); if (k > .55) { s[NEAR] = 120; this.a = a; const L = this.W.actors, F = this.W.folk?.people; for (let i = 0; i < L.length; i++) this.see(L[i]); if (F) for (let i = 0; i < F.length; i++) this.see(F[i]); if (s[NEAR] < 120) { s[GY] = max(-P[VIEW]*1.2, min(P[VIEW]*1.2, s[NA])); s[GX] = 0; } } } }
    SP[0] = s[GY]; SP[1] = P[QUICK]; SP[2] = dt; this.go(HY); SP[0] = s[GX]; this.go(HX); SP[0] = s[GY]; SP[1] = P[QUICK]*.38; this.go(CY);
    const u = s[U]*on, r = u*P[ROLL], h = s[HY]*on, v = s[HX]*on, c = s[CY]*on, b = sin(s[AIR])*on*P[DEEP], i = this.b.hipsI*4; out.hips[0] += u*P[SIDE]; out.hips[1] -= abs(u)*P[SINK]; out.hips[2] += abs(u)*.006;
    BY[0] = 0; BY[1] = -u*P[TWIST]; BY[2] = r; turnBy(q, i, BY, 0, q, i);
    BY[0] = -b*.35; BY[1] = u*P[TWIST]*.6+c*.10; BY[2] = -r*1.05; turnBy(q, I[0], BY, 0, q, I[0]); BY[0] = -b*.65; BY[1] = u*P[TWIST]*.6+c*.14; BY[2] = -r*.45; turnBy(q, I[1], BY, 0, q, I[1]);
    BY[0] = b*.5+v*.35; BY[1] = (h-c*.24)*.40-u*P[TWIST]*.1; BY[2] = r*.25; turnBy(q, I[2], BY, 0, q, I[2]); BY[0] = b*.5+v*.65; BY[1] = (h-c*.24)*.60-u*P[TWIST]*.1; BY[2] = r*.25-h*.06; turnBy(q, I[3], BY, 0, q, I[3]);
    const lift = max(0, sin(s[AIR]-.35))*on*P[DEEP]*.9, L = 1-NOW[HL], R = 1-NOW[HR]; BY[0] = 0; BY[1] = 0; if (L > .01) { BY[2] = (lift+r*.4)*L; turnBy(q, I[4], BY, 0, q, I[4]); } if (R > .01) { BY[2] = (r*.4-lift)*R; turnBy(q, I[5], BY, 0, q, I[5]); }
  }
}
