// Weight on top of any clip: the body gives way to what its speed is doing, on springs that overshoot a little and settle. Also breath after effort.
import { T, NOW, DT, SPEED, HL, HR, COS, SIN, IS, STRIKES, SUFFERS } from './tune.js';
import { turnBy } from './joints.js';
import { Stand, WANT, ON } from './stand.js';
const { sin, min, max, exp } = Math, lim = x => min(T.acc, max(-T.acc, x));
const N = 8, TX = 0, TZ = 1, HX = 2, HZ = 3, AX = 4, AZ = 5, AY = 6, FX = 7;
const BY = new Float64Array(3), SP = new Float64Array(4), TIRED = 0, BREATH = 1, REST = 2, SWAY = 3, GUARD = 4;
export class Weight {
  constructor(b, W) { this.b = b; this.S = new Stand(b, W); this.x = new Float64Array(N); this.v = new Float64Array(N); this.v1 = new Float64Array(3); this.a = new Float64Array(3); this.m = Float64Array.of(0, 0, 0, (Weight.n = (Weight.n ?? 0)+1)*2.399%6.283, 0); const I = b.index; this.I = [I.spine, I.chest, I.neck, I.head, I.armL, I.armR]; this.fins = b.fins.map(f => f.i); this.started = false; }
  reset(a) { this.S.reset(); this.x.fill(0); this.v.fill(0); this.a.fill(0); for (let c = 0; c < 3; c++) this.v1[c] = a.v[c]; }
  // SP: where to, how quick, how firmly it settles, seconds
  spring(i) { const w = SP[1], dt = SP[3]; this.v[i] += ((SP[0]-this.x[i])*w*w-2*SP[2]*w*this.v[i])*dt; this.x[i] += this.v[i]*dt; }
  // full: near the camera. hold: 0..1, how much of the arms must stay where the clip has them
  lay(a, out, full, hero, cut) {
    if (cut) { this.x.fill(0); this.v.fill(0); } const dt = NOW[DT], speed = NOW[SPEED], holdL = NOW[HL], holdR = NOW[HR], { x, v1, a: s, I, b, m } = this, q = out.q, g = 1-exp(-26*dt), c = NOW[COS], n = NOW[SIN], h = min(dt, 1/30); SP[3] = h; for (let i = 0; i < 3; i++) { const r = lim((a.v[i]-v1[i])/dt); v1[i] = a.v[i]; s[i] += (r-s[i])*g; }
    const along = s[0]*n+s[2]*c, side = s[0]*c-s[2]*n, up = s[1], k = hero ? T.hero : 1, t = T.torso, d = T.head, ar = T.arms;      // side: to the figure's left
    SP[0] = (along*t.lean-max(0, up)*.0014)*k+max(0, up)*.0022; SP[1] = t.w; SP[2] = t.z; this.spring(TX); SP[0] = -side*t.side*k; SP[1] = t.w; SP[2] = t.z; this.spring(TZ); SP[0] = along*d.lean+max(0, up)*.0035; SP[1] = d.w; SP[2] = d.z; this.spring(HX); SP[0] = -side*d.side; SP[1] = d.w; SP[2] = d.z; this.spring(HZ);
    SP[0] = along*ar.lean; SP[1] = ar.w; SP[2] = ar.z; this.spring(AX); SP[0] = -side*ar.side; SP[1] = ar.w; SP[2] = ar.z; this.spring(AZ); SP[0] = up*ar.drop; SP[1] = ar.w; SP[2] = ar.z; this.spring(AY);
    // a body that lies in the air has another idea of forwards: there only the arms and fins give way
    const hq = q, i1 = b.hipsI*4, stand = max(0, 1-2*(hq[i1]*hq[i1]+hq[i1+2]*hq[i1+2])), tx = x[TX]*stand, tz = x[TZ]*stand;
    let bx = 0, ba = 0; if (full) { const B = T.breath, work = IS[STRIKES] ? .8 : min(1, speed*speed/110); m[TIRED] += (work > .25 ? work*B.tire*4*(1-m[TIRED]) : -B.rest*m[TIRED])*dt; m[BREATH] += (B.slow+(B.fast-B.slow)*m[TIRED])*dt; const w = m[TIRED]*max(0, 1-speed/4)*stand; bx = -sin(m[BREATH])*B.chest*w; ba = max(0, sin(m[BREATH]-.4))*B.arms*w; }
    { BY[0] = tx*.45+bx*.4; BY[1] = 0; BY[2] = tz*.45; turnBy(q, I[0]*4, BY, 0, q, I[0]*4); } { BY[0] = tx*.55+bx; BY[1] = 0; BY[2] = tz*.55; turnBy(q, I[1]*4, BY, 0, q, I[1]*4); } if (!full) return;
    { BY[0] = x[HX]*stand*.4-bx*.5; BY[1] = 0; BY[2] = x[HZ]*stand*.4; turnBy(q, I[2]*4, BY, 0, q, I[2]*4); } { BY[0] = x[HX]*stand*.6-bx*.5; BY[1] = 0; BY[2] = x[HZ]*stand*.6; turnBy(q, I[3]*4, BY, 0, q, I[3]*4); }
    // nobody stands still: the weight goes from one leg to the other, quicker and smaller with the guard up. The feet stay where they are
    { const S = T.shift, still = a.grounded && speed < .25 && !IS[STRIKES] && !IS[SUFFERS] ? 1 : 0; m[REST] += (still-m[REST])*(1-exp(-S.ease*dt)); const g = a.fighting > .5 || a.alert > .6 ? 1 : 0; m[GUARD] += (g-m[GUARD])*(1-exp(-3*dt)); { const l = this.S.s; l[WANT] = g > 0 || a.crouch || hero && a.state !== 'ground' ? 0 : still; if (l[WANT] > 0 || l[ON] > .005) this.S.lay(a, out); } if (m[REST] > .01 && m[GUARD] > .01) { const w = m[REST]*.65*m[GUARD]; m[SWAY] += (S.slow+(S.fast-S.slow)*g)*dt; const u = sin(m[SWAY])*.7+sin(m[SWAY]*.43+1.3)*.3, e = sin(m[SWAY]*.71+.6), i = b.hipsI*4; out.hips[0] += u*S.side*w; out.hips[1] -= u*u*S.sink*w; out.hips[2] += e*S.fore*w; { BY[0] = 0; BY[1] = 0; BY[2] = -u*S.roll*w; turnBy(q, i, BY, 0, q, i); } { BY[0] = 0; BY[1] = 0; BY[2] = u*S.roll*1.3*w; turnBy(q, I[0]*4, BY, 0, q, I[0]*4); } } }
    const L = 1-holdL, R = 1-holdR; if (L > .01) { BY[0] = x[AX]*L; BY[1] = 0; BY[2] = (x[AZ]+max(-.25, -x[AY])*.6+ba)*L; turnBy(q, I[4]*4, BY, 0, q, I[4]*4); } if (R > .01) { BY[0] = x[AX]*R; BY[1] = 0; BY[2] = (x[AZ]-max(-.25, -x[AY])*.6-ba)*R; turnBy(q, I[5]*4, BY, 0, q, I[5]*4); }
    if (this.fins.length) { const f = T.fins; SP[0] = along*f.lean-up*f.lean*.6; SP[1] = f.w; SP[2] = f.z; this.spring(FX); const F = min(.22, max(-.22, x[FX])); for (let i = 0; i < this.fins.length; i++) { const j = this.fins[i]*4; { BY[0] = F*(1-.18*(i%3)); BY[1] = 0; BY[2] = 0; turnBy(q, j, BY, 0, q, j); } } }
  }
}
