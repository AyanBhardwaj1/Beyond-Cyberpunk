// Weight on top of any clip: the body gives way to what its speed is doing, on springs that overshoot a little and settle. Also breath after effort.
import { T } from './tune.js';
import { turnBy } from './joints.js';
const { sin, cos, min, max, exp } = Math, lim = x => min(T.acc, max(-T.acc, x));
const N = 8, TX = 0, TZ = 1, HX = 2, HZ = 3, AX = 4, AZ = 5, AY = 6, FX = 7;
export class Weight {
  constructor(b) { this.b = b; this.x = new Float64Array(N); this.v = new Float64Array(N); this.v1 = new Float64Array(3); this.a = new Float64Array(3); this.tired = 0; this.phase = 0; this.rest = 0; this.sway = (Weight.n = (Weight.n ?? 0)+1)*2.399%6.283; const I = b.index; this.I = [I.spine, I.chest, I.neck, I.head, I.armL, I.armR]; this.fins = b.fins.map(f => f.i); this.started = false; }
  reset(a) { this.x.fill(0); this.v.fill(0); this.a.fill(0); for (let c = 0; c < 3; c++) this.v1[c] = a.v[c]; }
  spring(i, to, w, z, dt) { this.v[i] += ((to-this.x[i])*w*w-2*z*w*this.v[i])*dt; this.x[i] += this.v[i]*dt; }
  // full: near the camera. hold: 0..1, how much of the arms must stay where the clip has them
  lay(a, out, dt, full, holdL, holdR, hero, speed) {
    const { x, v1, a: s, I, b } = this, q = out.q, g = 1-exp(-26*dt), c = cos(a.yaw), n = sin(a.yaw), h = min(dt, 1/30); for (let i = 0; i < 3; i++) { const r = lim((a.v[i]-v1[i])/dt); v1[i] = a.v[i]; s[i] += (r-s[i])*g; }
    const along = s[0]*n+s[2]*c, side = s[0]*c-s[2]*n, up = s[1], k = hero ? T.hero : 1, t = T.torso, d = T.head, m = T.arms;      // side: to the figure's left
    this.spring(TX, (along*t.lean-max(0, up)*.0014)*k+max(0, up)*.0022, t.w, t.z, h); this.spring(TZ, -side*t.side*k, t.w, t.z, h); this.spring(HX, along*d.lean+max(0, up)*.0035, d.w, d.z, h); this.spring(HZ, -side*d.side, d.w, d.z, h);
    this.spring(AX, along*m.lean, m.w, m.z, h); this.spring(AZ, -side*m.side, m.w, m.z, h); this.spring(AY, up*m.drop, m.w, m.z, h);
    // a body that lies in the air has another idea of forwards: there only the arms and fins give way
    const hq = q, i1 = b.hipsI*4, stand = max(0, 1-2*(hq[i1]*hq[i1]+hq[i1+2]*hq[i1+2])), tx = x[TX]*stand, tz = x[TZ]*stand;
    let bx = 0, ba = 0; if (full) { const B = T.breath, work = a.act && a.act.move ? .8 : min(1, speed*speed/110); this.tired += (work > .25 ? work*B.tire*4*(1-this.tired) : -B.rest*this.tired)*dt; this.phase += (B.slow+(B.fast-B.slow)*this.tired)*dt; const w = this.tired*max(0, 1-speed/4)*stand; bx = -sin(this.phase)*B.chest*w; ba = max(0, sin(this.phase-.4))*B.arms*w; }
    turnBy(q, I[0]*4, tx*.45+bx*.4, 0, tz*.45, q, I[0]*4); turnBy(q, I[1]*4, tx*.55+bx, 0, tz*.55, q, I[1]*4); if (!full) return;
    turnBy(q, I[2]*4, x[HX]*stand*.4-bx*.5, 0, x[HZ]*stand*.4, q, I[2]*4); turnBy(q, I[3]*4, x[HX]*stand*.6-bx*.5, 0, x[HZ]*stand*.6, q, I[3]*4);
    // nobody stands still: the weight goes from one leg to the other, quicker and smaller with the guard up. The feet stay where they are
    { const S = T.shift, still = a.grounded && speed < .25 && !(a.act && (a.act.move || a.act.react)) ? 1 : 0; this.rest += (still-this.rest)*(1-exp(-S.ease*dt)); if (this.rest > .01) { const g = (a.fighting > .5 || a.alert > .6) ? 1 : 0, w = this.rest*(1-.35*g); this.sway += (S.slow+(S.fast-S.slow)*g)*dt; const u = sin(this.sway)*.7+sin(this.sway*.43+1.3)*.3, e = sin(this.sway*.71+.6), i = b.hipsI*4; out.hips[0] += u*S.side*w; out.hips[1] -= u*u*S.sink*w; out.hips[2] += e*S.fore*w; turnBy(q, i, 0, 0, -u*S.roll*w, q, i); turnBy(q, I[0]*4, 0, 0, u*S.roll*1.3*w, q, I[0]*4); } }
    const L = 1-holdL, R = 1-holdR; if (L > .01) turnBy(q, I[4]*4, x[AX]*L, 0, (x[AZ]+max(-.25, -x[AY])*.6+ba)*L, q, I[4]*4); if (R > .01) turnBy(q, I[5]*4, x[AX]*R, 0, (x[AZ]-max(-.25, -x[AY])*.6-ba)*R, q, I[5]*4);
    if (this.fins.length) { const f = T.fins; this.spring(FX, along*f.lean-up*f.lean*.6, f.w, f.z, h); const F = min(.22, max(-.22, x[FX])); for (let i = 0; i < this.fins.length; i++) { const j = this.fins[i]*4; turnBy(q, j, F*(1-.18*(i%3)), 0, 0, q, j); } }
  }
}
