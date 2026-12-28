// Planted feet. The clip says where a foot would stand; here it gets a place in the world, stays there while it carries weight,
// and stands on the kerb, the stair or the deck that is really under it. Works on the ground points in pose.ik (see R.foot in body.js).
import { T, NOW, DT, REAL, CUT, SPEED, DROP, YAW, COS, SIN, SCALE } from './tune.js';
import { rateFor } from './joints.js';
import { bend, aim, TO } from './limb.js';
const { sin, cos, exp, sqrt, abs, atan2, min, max, round, PI } = Math, TAU = PI*2, wrap = a => a-TAU*round(a/TAU), IKN = 12;
// moves in which nothing is planted: he steps on the spot while his body whirls, runs in, or comes off a wall
const LOOSE = { wall_spring: 1, air_wheel: 1, close_in: 1 }, loose = c => !!c && (LOOSE[c.name] === 1 || c.name === 'slam' && !c.struck || c.name === 'carousel' && c.left <= 0 && c.left > -(c.move?.active ?? 0));
const SKIP = { water: 1, rail: 1, post: 1, sign: 1 };

// highest walkable top under a point, no garbage: one function for all, with its arguments in these variables
const GR = new Float64Array(2); const look = b => { const top = b.c[1]+b.h[1]; if (top <= GR[0] || top > GR[1] || SKIP[b.kind]) return; const x = AT[0]-b.c[0], z = AT[2]-b.c[2]; if (abs(x*b.cos-z*b.sin) > b.h[0]+.03 || abs(x*b.sin+z*b.cos) > b.h[2]+.03) return; GR[0] = top; };      // GR: the highest so far, the highest that counts
export const AT = new Float64Array(3);      // x, y, z: the point asked for. The answer goes into AT[1]
// whole numbers for near(): two decimals handed over would become two objects, and look() measures exactly anyway
export function groundAt(solid) { const lo = GR[0] = AT[1]-T.reachUp; GR[1] = AT[1]+T.reachUp; solid.near(AT[0]|0, AT[2]|0, 1, look); if (GR[0] > lo) { AT[1] = GR[0]; return true; } return false; }

// one foot. x y z yaw tilt: where it is shown, in the world.  o..: how far that is from where the clip wants it, v..: how fast that changes.  l..: the place it is planted on
const foot = () => ({ use: false, on: false, lock: false, x: .5, y: .5, z: .5, yaw: .5, tilt: .5, wx: .5, wy: .5, wz: .5, ox: .5, oy: .5, oz: .5, oa: .5, ot: .5, vx: .5, vy: .5, vz: .5, rate: .5, ra: .5, lx: .5, lz: .5, la: .5, sx: .5, sz: .5, mx: .5, mz: .5, rel: .5, g: .5, u: .5, fx: .5, fz: .5, fa: .5, far: .5, held: false, off: false, up: .5, tip: .5, in: .5, skid: .5, re: .5, gx: .5, gz: .5, hx: .5, hz: .5, lg: .5, shown: false });      // .5 says that decimals will live here: a field that begins as a whole number changes the kind of the object later
// WA: where the clip wants a foot, x y z yaw tilt, and seconds.  CL: a place to look at, x z yaw, and the answer of clear().  K1: a share
const FQ = new Float64Array(4), LOW = new Float64Array(2), WA = new Float64Array(6), CL = new Float64Array(4), K1 = new Float64Array(1);
export class Feet {
  constructor(b) { this.b = b; this.f = [foot(), foot()]; for (const F of this.f) for (const n in F) if (F[n] === .5) F[n] = 0; this.drop = this.dropV = this.yaw = this.px = this.pz = this.spin = this.go = this.calm = this.floor = this.y0 = this.sc = this.rough = this.high = this.bx = this.by = this.bz = this.ba = .5; this.drop = this.dropV = this.yaw = this.px = this.pz = this.spin = this.go = this.calm = this.y0 = this.rough = this.high = this.bx = this.by = this.bz = this.ba = 0; this.floor = -1; this.sc = 1; this.seen = false; this.box = null; this.I = [['legL', 'shinL', 'footL'], ['legR', 'shinR', 'footR']].map(l => l.map(n => b.index[n])); }
  reset() { for (const F of this.f) { F.on = F.lock = F.use = F.shown = false; F.u = F.up = F.tip = F.gx = F.gz = 0; } this.seen = false; this.rough = 0; this.drop = this.dropV = 0; this.box = null; }

  // decides who is on the ground, before the joints are carried: a leg that is let go must be carried from where it was
  plan(st, a, src) {
    const lying = a.act?.react && !(a.act.name === 'falter' || a.act.name === 'parried' || a.act.name === 'dazzled' || a.act.name === 'rise' || a.act.name.charCodeAt(0) === 104 /* hurt_ */), ok = a.grounded && !lying && a.state !== 'ledge' && a.state !== 'wall' && !(a.act && a.act.ride); const v = a.v; this.y0 = a.p[1]; this.sc = NOW[SCALE]; this.floor = a.grounded && !(a.act && a.act.ride) && a.state !== 'wall' && a.state !== 'ledge' ? (v[0]*v[0]+v[2]*v[2] > T.skate*T.skate ? T.clear : 0) : -1;
    for (let i = 0; i < 2; i++) { const F = this.f[i], o = (2+i)*IKN; F.use = ok && src.ik[o] > .5 && src.ik[o+2] < .45*this.b.dim.scale; if (F.on && !F.use) { F.on = F.lock = false; F.u = 0; for (const j of this.I[i]) st.J.force[j] = .11; } }
  }
  // Setting off: one foot has to push. With both on the ground it is the one further back, and the last one stays until the stride lifts it or its leg runs out
  last(F, O, v) { return !O.lock || O.u > 0 || (F.lx-O.lx)*v[0]+(F.lz-O.lz)*v[2] < 0; }
  // the thing he stands on took the feet with it
  ride(a) {
    const b = a.floor?.moving && a.grounded ? a.floor : null; if (b && b === this.box) { const d = wrap((b.yaw || 0)-this.ba), c = cos(d), s = sin(d); for (const F of this.f) if (F.on) { let x = F.lx-this.bx, z = F.lz-this.bz; F.lx = b.c[0]+x*c+z*s; F.lz = b.c[2]+z*c-x*s; F.la += d; x = F.x-this.bx; z = F.z-this.bz; F.x = b.c[0]+x*c+z*s; F.z = b.c[2]+z*c-x*s; F.yaw += d; x = F.sx-this.bx; z = F.sz-this.bz; F.sx = b.c[0]+x*c+z*s; F.sz = b.c[2]+z*c-x*s; x = F.fx-this.bx; z = F.fz-this.bz; F.fx = b.c[0]+x*c+z*s; F.fz = b.c[2]+z*c-x*s; F.g += b.c[1]-this.by; } }
    this.box = b; if (b) { this.bx = b.c[0]; this.by = b.c[1]; this.bz = b.c[2]; this.ba = b.yaw || 0; }
  }
  // a foot that comes down from somewhere: it lands below the place where it is shown, as far as that is near its own, and the leg gets there through its joints
  fresh(F) {
    const wx = WA[0], wz = WA[2], wa = WA[3];
    F.lock = false; F.u = 0; F.oy = F.ot = F.vx = F.vy = F.vz = F.re = 0; F.in = 0; if (!F.shown) { F.ox = F.oz = F.oa = 0; return; }
    F.ox = F.x-wx; F.oz = F.z-wz; const d = sqrt(F.ox*F.ox+F.oz*F.oz), q = d > .45 ? .45/d : 1; F.ox *= q; F.oz *= q; F.oa = max(-.8, min(.8, wrap(F.yaw-wa))); F.rate = rateFor(max(T.swing, min(d, .45)*T.swingFar)); F.ra = rateFor(.16); if (d < .45) F.in = this.calm;      // landing on the spot: the ground has the foot sooner
  }
  // the difference between what is shown and what the clip wants, with the speed it changes at. The further, the longer it takes
  part(F, v) {
    const wx = WA[0], wy = WA[1], wz = WA[2], wa = WA[3], tilt = WA[4], secs = WA[5], dt = NOW[DT];
    const go = F.re > 0 ? dt*.5 : dt; F.re = 1; F.ox = F.x+F.wx*go-wx; F.oy = min(F.y+F.wy*go-wy, max(0, F.y-wy)+T.rise); F.oz = F.z+F.wz*go-wz;      // several pictures in a row (he brakes): his own swing fades, it is not added again each time
    F.oa = wrap(F.yaw-wa); F.ot = F.tilt-tilt; const d = sqrt(F.ox*F.ox+F.oy*F.oy+F.oz*F.oz); F.rate = rateFor(min(T.swingMost, max(secs, d*T.swingFar, abs(F.oa)*.13)));
    F.ra = rateFor(max(.12, min(.26, abs(F.oa)*.11)));
    // it may come back quickly, but drift further out by a few centimetres only
    let x = F.wx-v[0], y = F.wy-v[1], z = F.wz-v[2]; const l = sqrt(x*x+y*y+z*z), m = F.rate*d*.8+.3; if (l > m) { x *= m/l; y *= m/l; z *= m/l; } if (d > 1e-3) { const out = (x*F.ox+y*F.oy+z*F.oz)/d, most = F.rate*.08; if (out > most) { const q = (out-most)/d; x -= F.ox*q; y -= F.oy*q; z -= F.oz*q; } } F.vx = x; F.vy = min(y, .8); F.vz = z;
  }
  // a foot in the air turns with the body, only one that carries stays behind
  whirl(a, turned) {
    const dt = NOW[DT], yaw = NOW[YAW], all = this.seen ? wrap(yaw-this.yaw) : 0, d = turned ? 0 : all; this.spin = abs(all) > T.whirl*dt ? .10 : max(0, this.spin-dt); if (abs(d) > 1e-4) { const c = cos(d), s = sin(d), X = this.px, Z = this.pz; for (let i = 0; i < 2; i++) { const F = this.f[i]; if (!F.on || F.lock) continue; let x = F.x-X, z = F.z-Z; F.x = X+x*c+z*s; F.z = Z+z*c-x*s; F.yaw += d; x = F.sx-X; z = F.sz-Z; F.sx = X+x*c+z*s; F.sz = Z+z*c-x*s; x = F.ox; z = F.oz; F.ox = x*c+z*s; F.oz = z*c-x*s; x = F.vx; z = F.vz; F.vx = x*c+z*s; F.vz = z*c-x*s; } }
    this.yaw = yaw; this.px = a.p[0]; this.pz = a.p[2]; this.seen = true;
  }
  // writes the targets into out.ik, and how far the hips go down into NOW[DROP]
  place(a, src, out, solid, full, turned) {
    const dt = NOW[DT], real = NOW[REAL], cut = NOW[CUT], speed = NOW[SPEED], { b, f } = this, k = b.dim.scale, sc = NOW[SCALE], yaw = NOW[YAW], c = NOW[COS], s = NOW[SIN], acts = !!a.act, stand = acts || speed < .25, leap = acts && speed > T.skate, free = loose(a.act), v = a.v; let low = 0; this.calm = speed < 2 ? .5 : 0; this.go = speed < .25 && !acts ? T.launch : max(0, this.go-dt); const sets = this.go > 0 && !stand;      // he is setting off
    this.whirl(a, turned); { const h = abs(a.p[1]-this.high); this.high = a.p[1]; this.rough = h > .02 && h < .6 ? 1 : max(0, this.rough-dt); } const rough = full && this.rough > 0; const spins = this.spin > 0 && a.grounded;      // while he whips round, a foot that stands is the one he turns on

    for (let i = 0; i < 2; i++) {
      const F = f[i], O = f[1-i], o = (2+i)*IKN, I = src.ik, K = out.ik; if (!F.use) continue;
      const lx = I[o+1]*sc, lz = I[o+3]*sc, ty = I[o+2]*sc, wx = a.p[0]+lx*c+lz*s, wz = a.p[2]+lz*c-lx*s, wa = yaw+I[o+9], tilt = I[o+8], first = !F.on; if (first) { AT[0] = wx; AT[1] = a.p[1]; AT[2] = wz; if (full) groundAt(solid); F.g = AT[1]; F.sx = wx; F.sz = wz; F.mx = v[0]; F.mz = v[2]; }
      const mx = (wx-F.sx)/dt, mz = (wz-F.sz)/dt, odd = !first && sqrt((mx-F.mx)**2+(mz-F.mz)**2)*dt > (sets ? .05 : .10)+speed*dt*.6, own = first || odd ? 0 : sqrt(mx*mx+mz*mz); F.sx = wx; F.sz = wz; F.mx = odd || first ? v[0] : mx; F.mz = odd || first ? v[2] : mz; let wy = F.g+ty; WA[0] = wx; WA[1] = wy; WA[2] = wz; WA[3] = wa; WA[4] = tilt; WA[5] = max(.12, cut);
      if (first) { F.on = true; F.up = F.tip = F.skid = 0; F.rel = 0; this.fresh(F); }
      else if ((cut || turned) && (abs(F.y-wy) > T.lift || (F.x-wx)**2+(F.z-wz)**2 > 1.2)) this.fresh(F);
      else if (cut || odd || turned) { this.part(F, v); if (F.lock && !turned && !F.u && !(spins && ty < .028*k) && !(sets && this.last(F, O, v))) F.lock = false; } else F.re = 0;      // the clip changed under it: go on from where the foot is
      { const y = F.rate, e = exp(-y*real); let j = F.vx+F.ox*y; F.ox = e*(F.ox+j*real); F.vx = e*(F.vx-j*y*real); j = F.vy+F.oy*y; F.oy = e*(F.oy+j*real); F.vy = e*(F.vy-j*y*real); j = F.vz+F.oz*y; F.oz = e*(F.oz+j*real); F.vz = e*(F.vz-j*y*real); const h = exp(-F.ra*real); F.oa *= h; F.ot *= h; }
      let push = sets && F.lock && !F.u && !leap && !free && ty < T.push*k && this.last(F, O, v); if (push) { const hx = out.hips[0]*sc, hz = out.hips[2]*sc, X = F.lx-(a.p[0]+hx*c+hz*s), Z = F.lz-(a.p[2]+hz*c-hx*s), h = (b.J[b.hipsI*3+1]+out.hips[1])*sc*.92-T.pivotSink*sc, L = b.limb[2+i], m = (L.la+L.lb)*sc*1.04; push = X*X+Z*Z < m*m-h*h; if (push) { F.oy = -ty; F.vy = 0; } }
      const down = push || ty < .028*k && F.oy < .03*k && !leap && !free; F.skid = down && !stand && own > T.still && speed < T.skate ? min(.2, F.skid+dt) : max(0, F.skid-dt*.5);
      const steps = stand || F.skid > .05 && !(F.lock && F.held), planted = down && (steps || own < T.still || F.lock && F.held || spins || push);      // a clip that slides over the ground gets steps of our own
      if (planted) {
        if (!F.lock) { F.lock = true; F.held = !steps && F.ox*F.ox+F.oz*F.oz > .006*k*k; F.u = 0; F.lx = wx+F.ox; F.lz = wz+F.oz; F.la = wa+F.oa; F.hx = F.hz = 0; F.lg = -1e9; if (rough) this.heel(F, solid); }
        if (spins || push && !steps && (own >= T.still || ty > .02)) F.held = true;      // he turned on it, or it came down elsewhere than the clip meant: it stays where it is until the clip lifts it
        // as far as the leg goes with the hips a little lower. Beyond that he has pushed off: the foot leaves the ground and swings to where the clip wants it
        let over = false; if (F.held && !steps && !F.u) { const hx = out.hips[0]*sc, hz = out.hips[2]*sc, X = F.lx-(a.p[0]+hx*c+hz*s), Z = F.lz-(a.p[2]+hz*c-hx*s), h = (b.J[b.hipsI*3+1]+out.hips[1])*sc*.92-ty-T.pivotSink*sc, L = b.limb[2+i], m = (L.la+L.lb)*sc*1.04; over = X*X+Z*Z > m*m-h*h && X*v[0]+Z*v[2] < 0; }
        let dx = wx+F.hx-F.lx, dz = wz+F.hz-F.lz, d = sqrt(dx*dx+dz*dz); const off = abs(wrap(wa-F.la)); if (!F.u) { const q = exp(-30*dt); F.up *= q; F.tip *= q; }
        if (steps || over || F.held && F.u) {
          if (!F.u && (over || (!O.u || acts && O.u > T.follow) && (d > T.shuffle*k || off > T.pivot || rough && stand && F.up < .004 && this.stuck(F, solid)))) { F.u = 1e-3; F.fx = F.lx; F.fz = F.lz; F.fa = F.la; F.far = min(1, d); F.up = max(F.up, (over ? .05 : .018)*k); F.off = over; if (F.oy < -ty) { F.oy = -ty; F.vy = 0; } }      // a foot that steps is off the ground at once, it does not brush over it
          if (F.u) { const len = T.stepFor+.10*F.far; F.u = min(1, F.u+dt/len); const u = F.u, e = u*u*(3-2*u), rest = (1-u)*len*.6; if (rough) { CL[0] = wx+v[0]*rest; CL[1] = wz+v[2]*rest; CL[2] = wa; this.clear(solid); const q = CL[3], y = 1-exp(-30*dt); F.hx += (sin(wa)*q-F.hx)*y; F.hz += (cos(wa)*q-F.hz)*y; } F.lx = F.fx+(wx+F.hx+v[0]*rest-F.fx)*e; F.lz = F.fz+(wz+F.hz+v[2]*rest-F.fz)*e; F.la = F.fa+wrap(wa-F.fa)*e; F.up += (max((.035+.09*F.far)*sin(PI*u), F.off && u < .5 ? .06 : 0)*k-F.up)*(1-exp(-40*dt)); F.tip += (.45*sin(PI*u)*(1-u)-F.tip)*(1-exp(-40*dt)); if (u >= 1) F.u = 0; }
          else if (d > T.stretch*k) { const q = (1-T.stretch*k/d)*(1-exp(-30*dt)); F.lx += dx*q; F.lz += dz*q; }
        } else { F.u = 0; if (!F.held && d > T.drift*k+.06) F.held = true; if (!F.held && d > T.drift*k) { const q = (1-T.drift*k/d)*(1-exp(-30*dt)); F.lx += dx*q; F.lz += dz*q; } if (off > .5) { const was = F.la, r = b.ball*sc; F.la += wrap(wa-F.la)*(1-exp(-14*dt)); F.lx += r*(sin(was)-sin(F.la)); F.lz += r*(cos(was)-cos(F.la)); } }      // he turns on the ball, not on the ankle. A foot that is left much further behind than that comes out of steps of our own: it stays until the clip lifts it, and is not dragged
        F.ox = F.lx-wx; F.oz = F.lz-wz; F.oa = wrap(F.la-wa); F.vx = F.vz = 0;
      } else {
        if (F.lock) { F.lock = false; F.u = 0; const d = sqrt(F.ox*F.ox+F.oz*F.oz); F.rate = rateFor(min(T.swingMost, max(T.swing, d*T.swingFar))); F.vx = -v[0]*.35; F.vz = -v[2]*.35; const m = F.rate*d*.8, l = sqrt(F.vx*F.vx+F.vz*F.vz); if (l > m) { F.vx *= m/l; F.vz *= m/l; } }
        const want = leap && ty < .06 ? .07*k : sets ? max(0, min(.06, sqrt(F.ox*F.ox+F.oz*F.oz)*.3)*k-ty-F.oy) : 0; F.up += (want-F.up)*(1-exp(-(leap || sets ? 60 : 24)*dt)); F.tip += ((leap && lz < 0 ? .7 : 0)-F.tip)*(1-exp(-20*dt));
      }
      // no further than the leg goes
      { const hx = out.hips[0]*sc, hz = out.hips[2]*sc, X = a.p[0]+hx*c+hz*s, Z = a.p[2]+hz*c-hx*s, h = (b.J[b.hipsI*3+1]+out.hips[1])*sc*.92-ty, L = b.limb[2+i], m = (L.la+L.lb)*sc*1.04, pivot = planted && F.held && !steps, h1 = pivot ? h-T.pivotSink*sc : h, most = sqrt(max(.04, m*m-h1*h1)), x = wx+F.ox-X, z = wz+F.oz-Z, d = sqrt(x*x+z*z), own = sqrt((wx-X)**2+(wz-Z)**2), far = max(most, own); if (pivot) { const e = min(d, most); low = min(low, sqrt(max(.04, m*m-e*e))-h); }      // turning on it: the hips sink until the leg reaches
        if (d > far) { const q = far/d; F.ox = X+x*q-wx; F.oz = Z+z*q-wz; F.vx *= .5; F.vz *= .5; if (F.lock) { F.lx = wx+F.ox; F.lz = wz+F.oz; if ((acts || steps && !stand && !O.u) && !F.u && !spins && d > far+T.trail) { F.u = 1e-3; F.fx = F.lx; F.fz = F.lz; F.fa = F.la; F.far = .2; F.off = false; F.up = max(F.up, .018*k); } else if (!acts && !F.u && !spins && (speed > 2 || steps && !stand) && d > far+T.trail) F.up = max(F.up, .02*k); } } }      // in a blow his weight goes forward and the back leg runs out: that foot pushes off and comes after him, it is not dragged over the ground
      if (F.gx || F.gz) { const q = exp(-34*dt); F.gx *= q; F.gz *= q; if (abs(F.gx)+abs(F.gz) < 1e-3) F.gx = F.gz = 0; } const x = wx+F.ox-F.gx, z = wz+F.oz-F.gz, y0 = a.p[1]; AT[0] = x; AT[1] = y0; AT[2] = z; let g = y0; if (full) { groundAt(solid); g = AT[1]; if (g > y0-.5) { const w = wa+F.oa, q = b.ball*sc, t = planted && !F.u ? 0 : T.ahead; AT[0] = x+sin(w)*q+F.mx*t; AT[1] = y0; AT[2] = z+cos(w)*q+F.mz*t; groundAt(solid); if (AT[1] > g+.03) g = AT[1]; if (rough && !planted) { const w = wa+F.oa, q = b.heel*sc; AT[0] = x-sin(w)*q; AT[1] = y0; AT[2] = z-cos(w)*q; groundAt(solid); if (AT[1] > g+.03 && AT[1] < g+.40) g = AT[1]; } } }      // the ball reaches over the edge of the next stair before the ankle does: then the foot stands on that one, with its heel free
      if (rough && planted && !F.u) { if (F.lg > g+.03 && F.lg < g+.40) this.heel(F, solid); F.lg = g; }      // it was drawn over the edge and stands on the next stair now
      F.g += (g-F.g)*(1-exp(-(g > F.g ? 40 : 24)*dt)); if (planted && F.g < a.p[1]) {      // a foot that stands lower: the leg stretches first, with the heel up the ankle is higher, and the hips go down by what is still missing
        const hx = out.hips[0]*sc, hz = out.hips[2]*sc, up = max(0, tilt+F.ot+F.tip), cu = cos(up), su = sin(up), fw = (b.ball*(1-cu)+b.ankle*su)*sc, w = wa+F.oa, X = x+sin(w)*fw-(a.p[0]+hx*c+hz*s), Z = z+cos(w)*fw-(a.p[2]+hz*c-hx*s), L = b.limb[2+i], m = (L.la+L.lb)*sc*.985, h = b.J[L.A*3+1]*sc+out.hips[1]*sc-(b.ankle*cu+b.ball*su)*sc-ty, dg = a.p[1]-F.g; low = min(low, -min(dg, max(0, h+dg-sqrt(max(.04, m*m-X*X-Z*Z))))); } wy = max(F.g+(planted ? 0 : min(.05, max(0, own-2)*.012)*k), F.g+ty+F.oy+F.up);      // a foot that swings clears the edge of the next stair
      const px = x-a.p[0], pz = z-a.p[2]; K[o] = I[o]; K[o+1] = (px*c-pz*s)/sc; K[o+2] = (wy-a.p[1])/sc; K[o+3] = (px*s+pz*c)/sc; K[o+8] = tilt+F.ot+F.tip; K[o+9] = wrap(wa+F.oa-yaw);
    }
    const y = rateFor(spins ? .11 : .17), e = exp(-y*dt), want = max(-T.sink, low), x = this.drop-want, j = this.dropV+x*y; this.drop = want+e*(x+j*dt); this.dropV = e*(this.dropV-j*y*dt); NOW[DROP] = this.drop/sc;
  }
  // Going down, a foot may come down so close to the stair behind it that its heel would be inside: then it stands a little further out, and gets there in the first pictures, just above the ground
  heel(F, solid) { CL[0] = F.lx; CL[1] = F.lz; CL[2] = F.la; this.clear(solid); const d = CL[3], k = this.b.dim.scale; if (d > 0) { F.hx = sin(F.la)*d; F.hz = cos(F.la)*d; F.lx += F.hx; F.lz += F.hz; F.gx = F.hx; F.gz = F.hz; F.up = max(F.up, .02*k); F.held = true; } }
  // how far a foot at CL must stand further forward until its heel is out of the stair behind it: into CL[3]. 0: it is free, or nothing helps
  clear(solid) {
    const x = CL[0], z = CL[1], c = cos(CL[2]), s = sin(CL[2]), y0 = this.y0, h = this.b.heel*this.sc; CL[3] = 0; AT[0] = x; AT[1] = y0; AT[2] = z; const g = groundAt(solid) ? AT[1] : y0-T.reachUp-.05; for (let n = 0; n < 8; n++) { const d = n*.02; AT[0] = x+s*(d-h); AT[1] = y0; AT[2] = z+c*(d-h); if (!groundAt(solid) || !(AT[1] > g+.03 && AT[1] < g+.40)) { CL[3] = d; return; } }
  }
  stuck(F, solid) { CL[0] = F.lx; CL[1] = F.lz; CL[2] = F.la; this.clear(solid); return CL[3] > .03; }
  // where the feet are shown now, in the world: a foot that is taken into care begins there
  note(a) {
    const dt = NOW[DT], v = a.v, { b, f } = this, wq = b.wq, wp = b.wp, sc = NOW[SCALE], turned = NOW[YAW], c = NOW[COS], s = NOW[SIN]; b.fk(b.cur, b.hipsI);
    for (let i = 0; i < 2; i++) {
      const F = f[i], I = this.I[i], K = b.cur.ik, o = (2+i)*IKN; let x, y, z, yaw, tilt; if (F.use && F.in >= 1) { x = K[o+1]; y = K[o+2]; z = K[o+3]; yaw = K[o+9]; tilt = K[o+8]; } else {
        b.fk(b.cur, I[0]); b.fk(b.cur, I[1]); b.fk(b.cur, I[2]); const q = I[2]*4, p = I[2]*3, qx = wq[q], qy = wq[q+1], qz = wq[q+2], qw = wq[q+3], h = b.ankle, fx = 2*(qx*qz+qw*qy), fy = 2*(qy*qz-qw*qx), fz = 1-2*(qx*qx+qy*qy); yaw = atan2(fx, fz); tilt = Math.asin(max(-1, min(1, -fy)));
        const t = max(-.9, min(1.2, tilt)), C = cos(t), S = sin(t), r = t > 0 ? b.ball : -b.heel, m = r+h*S-r*C; x = wp[p]-sin(yaw)*m; y = wp[p+1]-h*C-r*S; z = wp[p+2]-cos(yaw)*m; }
      x *= sc; y *= sc; z *= sc; const X = a.p[0]+x*c+z*s, Y = a.p[1]+y, Z = a.p[2]+z*c-x*s; if (F.shown && dt > 1e-3) { F.wx = (X-F.x)/dt; F.wy = (Y-F.y)/dt; F.wz = (Z-F.z)/dt; const m = 9+sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]), l = sqrt(F.wx*F.wx+F.wy*F.wy+F.wz*F.wz); if (l > m) { F.wx *= m/l; F.wy *= m/l; F.wz *= m/l; } } else if (!F.shown) { F.wx = a.v[0]; F.wy = a.v[1]; F.wz = a.v[2]; } F.x = X; F.y = Y; F.z = Z; F.yaw = turned+yaw; F.tilt = tilt; F.shown = true;
    }
  }
  // a foot the clip has no place for: it does not go into the ground, the knee gives way. In a rush it stays a little above it
  guard(out, L) {
    const b = this.b, wq = b.wq, p = b.wp, e = L.end*3, q = L.end*4; b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const x = wq[q], y = wq[q+1], z = wq[q+2], w = wq[q+3], up = 1-2*(x*x+z*z), fy = 2*(y*z-w*x), h = b.ankle*up, low = p[e+1]-h+min(b.ball*fy, -b.heel*fy), need = LOW[0]-low;
    if (need > 1e-4) { FQ[0] = x; FQ[1] = y; FQ[2] = z; FQ[3] = w; TO[0] = p[e]; TO[1] = p[e+1]+need; TO[2] = p[e+2]; bend(b, out, L); K1[0] = 1; aim(b, out, L.end, FQ, K1); }
  }
  // The leg the clip has, with its foot moved to its place. A foot never turns further from the hips than an ankle and a hip allow
  solve(out) {
    const dt = NOW[DT], b = this.b, wq = b.wq, h4 = b.hipsI*4; b.fk(out, b.hipsI); const hx = wq[h4], hy = wq[h4+1], hz = wq[h4+2], hw = wq[h4+3], head = atan2(-(2*(hx*hz-hw*hy)), 1-2*(hy*hy+hz*hz));
    for (let i = 0; i < 2; i++) {
      const F = this.f[i], o = (2+i)*IKN, K = out.ik, L = b.limb[2+i]; if (!F.use) { F.in = 0; if (this.floor >= 0) { LOW[0] = this.floor*b.dim.scale; this.guard(out, L); } continue; }
      const go = max(-T.ankle, min(T.ankle, wrap(K[o+9]-head))), most = F.in > .05 ? .28*dt*60 : 9, rel = F.rel += max(-most, min(most, go-F.rel)); const own = K[o+9], yaw = K[o+9] = head+rel, tilt = K[o+8]; if (F.lock && !F.u) { K[o+1] += b.ball*(sin(own)-sin(yaw)); K[o+3] += b.ball*(cos(own)-cos(yaw)); }
      const c = cos(tilt), s = sin(tilt), h = b.ankle, r = tilt > 0 ? b.ball : -b.heel, m = r+h*s-r*c; let x = K[o+1]+sin(yaw)*m, y = K[o+2]+h*c+r*s, z = K[o+3]+cos(yaw)*m; F.in = min(1, F.in+dt/T.takeOver); const w = F.in*F.in*(3-2*F.in);
      if (w < 1) { b.fk(out, L.A); b.fk(out, L.C); b.fk(out, L.end); const p = b.wp, e = L.end*3, dx = x-p[e], dz = z-p[e+2]; LOW[1] = min(T.arc, sqrt(dx*dx+dz*dz)*.3)*sin(PI*F.in); x = p[e]+(x-p[e])*w; y = p[e+1]+(y-p[e+1])*w; z = p[e+2]+(z-p[e+2])*w; } TO[0] = x; TO[1] = y; TO[2] = z; bend(b, out, L);
      // the sole: yaw, then tilt
      const a1 = yaw/2, a2 = tilt/2, sy = sin(a1), cy = cos(a1), sx = sin(a2), cx = cos(a2); FQ[0] = cy*sx; FQ[1] = sy*cx; FQ[2] = -sy*sx; FQ[3] = cy*cx; K1[0] = w; aim(b, out, L.end, FQ, K1); if (w < 1 && this.floor >= 0) { LOW[0] = min(0, (F.g-this.y0)/this.sc)+LOW[1]; this.guard(out, L); }      // on its way to its place it does not dip into the ground, and it steps there instead of brushing over it
    }
  }
}
