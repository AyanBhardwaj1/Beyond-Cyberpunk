// How a person walks and runs, from the speed alone. Same use as walk, run and strideOf in body.js: (R, t, ctx) with ctx.phase 0..1, the left foot touches down at 0, the right one at .5.
// A leg that carries stands on its place on the ground and rolls from heel or forefoot over the ball until it is nearly straight behind him. A leg in the air is led by hip and knee angles:
// it trails, folds under the seat, comes through with the knee and opens towards the ground. Pelvis and shoulders turn against each other, the arm goes with the opposite leg.
// ctx.acc: m/s2 forwards, ctx.side: m/s2 to his left, both smoothed by the caller. No garbage: numbers wait in R.n and in the arrays below.
// No garbage: a decimal handed to a function that is not compiled in becomes an object, so decimals travel in P, F, X, R.n and in locals.
import { carry } from '../body.js';
const { sin, cos, sqrt, min, max, abs, PI, atan } = Math, TAU = PI*2, RAD = PI/180, ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);
// eleven places from toe-off to touchdown, in degrees. First row, hip: thigh against the vertical, forwards positive. Second, knee: bend. Third, sole: how far the foot points away from a right angle to the shin
const A = (...rows) => Float64Array.from(rows.flat(), x => x*RAD), SWING = {
  walk:   A([-12, -4, 5, 14, 20, 24, 26, 26, 25, 23, 22], [40, 54, 62, 60, 50, 36, 22, 11, 4, 2, 5], [8, 6, 2, 0, -3, -4, -4, -3, -2, -1, -1]),
  jog:    A([-16, -17, -10, 4, 18, 29, 36, 38, 35, 30, 25], [18, 42, 70, 88, 90, 78, 56, 34, 18, 10, 12], [24, 30, 22, 12, 4, 0, -3, -4, -3, 0, 2]),
  sprint: A([-22, -23, -6, 24, 54, 75, 83, 79, 65, 50, 32], [18, 58, 104, 132, 138, 124, 96, 64, 40, 29, 30], [22, 30, 24, 15, 8, 3, 0, 0, 4, 10, 16]),
};
const AT = new Float64Array(3), POLE = new Float64Array(3), P = new Float64Array(19), F = new Float64Array(3), X = new Float64Array(3), SIDES = ['L', 'R'], HANDS = ['handL', 'handR'];
const STRIDE = 0, TRAVEL = 1, FRONT = 2, FAST = 3, STRIKE = 4, PUSH = 5, HIP = 6, SHIFT = 7, WHEN = 8, K = 9, STRAIGHT = 10, WIDE = 11, Z = 12, Y = 13, BOB = 14, SIDE = 15, AHEAD = 16, SETTLE = 17, BRAKE = 18, WALK = .62;

// where the standing foot is while speed changes: how far in front it lands and how long it stays, both gaits blended as the legs are (walk to run between 2.2 and 4.4 m/s) -> Q
const Q = new Float64Array(3), runFront = (f, tip) => .334-.06*f-max(0, tip)*.22, runTravel = (S, v, tip) => min(S*.46, .79+.010*min(v, 10.5))*(1-max(0, tip)*.55);      // the faster, the nearer under him the foot lands and the further behind it leaves
// braking hard, 0..1: the foot goes out in front, heel first and the knee nearly straight, he rides up over it, and it is lifted again as soon as he is above it
const brakeOf = acc => ease((-acc-10)/12), brakeFront = v => min(.42, .20+.06*v), UNDER = .10, VAULT = .035;
const runStride = v => { v = min(v, 13); return v < 2 ? .75*v : 1.5+.48*(v-2)-.0276*(v-2)*(v-7); }, walkStride = v => min(1.95, max(.62, .72+.53*v));
/** metres in one cycle of two steps. The feet stay on their place only if the phase goes on by distance/strideOf with the speed the clip gets */
export function strideOf(name, speed = 1.4, body) { const k = body ? body.dim.scale : 1, v = abs(speed)/k; return (name === 'run' ? max(1.3, runStride(v)) : name === 'crouchWalk' ? min(1.25, max(.6, .62+.24*v)) : walkStride(v))*k; }

// the foot that the angle curves give at swing place P[WHEN]: P[Z], P[Y] under the hips, X[2] its tilt
function swing(L, b, lo, hi) {
  const x = P[WHEN]*10, i = x >= 9 ? 9 : x|0, u = x-i, f = P[FAST], u2 = u*u, u3 = u2*u, w0 = .5*(2*u2-u-u3), w1 = .5*(2-5*u2+3*u3), w2 = .5*(u+4*u2-3*u3), w3 = .5*(u3-u2), i0 = i ? i-1 : 0, i3 = i < 9 ? i+2 : 10;
  for (let r = 0; r < 3; r++) { const o = r*11; X[r] = (1-f)*(w0*lo[o+i0]+w1*lo[o+i]+w2*lo[o+i+1]+w3*lo[o+i3])+f*(w0*hi[o+i0]+w1*hi[o+i]+w2*hi[o+i+1]+w3*hi[o+i3]); }
  const k = P[K], h = b.ankle/k, la = L.la/k, lb = L.lb/k, a = X[0], s = a-X[1], t = X[2]-s, r = (t > 0 ? b.ball : -b.heel)/k, st = sin(t), ct = cos(t);
  P[Z] = P[SHIFT]+la*sin(a)+lb*sin(s)-r-h*st+r*ct; P[Y] = P[HIP]-la*cos(a)-lb*cos(s)-h*ct-r*st; X[2] = t;
}
// where the foot of one leg is at cycle place P[WHEN], seen from under the hips: F = z, y, tilt. Everything at scale 1
function leg(L, b, lo, hi) {
  const S = P[STRIDE], T = P[TRAVEL], a = P[FRONT], duty = T/S, p = P[WHEN]-Math.floor(P[WHEN]), strike = P[STRIKE], push = P[PUSH];
  if (p < duty) { const s = p/duty, d = s/(strike < 0 ? .20 : .14), down = d < 1 ? 1-d*d*(3-2*d) : 0, g = (s-.42)/.60, off = g > 0 ? g*g*(3-2*g) : 0; F[0] = a-S*p; F[1] = 0; F[2] = strike*down+push*off*sqrt(off); return; }
  // the curve itself; at both ends what it lacks to meet the ground where the other half begins; and close to the ground the foot takes up the speed of the ground, it is pulled back to meet it
  const s = (p-duty)/(1-duty), q0 = s/.42, q1 = (s-.50)/.50, e0 = q0 < 1 ? 1-q0*q0*(3-2*q0) : 0, e1 = q1 > 0 ? q1*q1*(3-2*q1) : 0, ground = -S*(1-duty); let z = 0, y = 0, t = 0;
  if (e0 > 0) { P[WHEN] = 0; swing(L, b, lo, hi); const z0 = P[Z]; z += e0*(a-T-z0); y -= e0*P[Y]; t += e0*(push-X[2]); if (s < .24) { P[WHEN] = .02; swing(L, b, lo, hi); const r = 1-s/.24; z += .5*(ground-(P[Z]-z0)*50)*s*r*r; } }
  if (e1 > 0) { P[WHEN] = 1; swing(L, b, lo, hi); const z1 = P[Z]; z += e1*(a-z1); y -= e1*P[Y]; t += e1*(strike-X[2]); if (s > .72) { P[WHEN] = .98; swing(L, b, lo, hi); const m = 1-s, r = 1-m/.28; z -= .75*(ground-(z1-P[Z])*50)*m*r*r; } }
  P[WHEN] = s; swing(L, b, lo, hi); z += P[Z]; y += P[Y]; const e = min(1, s*8, (1-s)*8), low = (.012+.05*sin(PI*s))*e; F[0] = z; F[1] = y < low ? low : y; F[2] = t+X[2];
}
// how high the hip may be so that the leg is straight to P[STRAIGHT] at touchdown and at toe-off -> P[HIP]
function height(L, b) {
  const k = P[K], h = b.ankle/k, len = (L.la+L.lb)/k*P[STRAIGHT]; let best = 9;
  for (let i = 0; i < 2; i++) { const t = i ? P[PUSH] : P[STRIKE], z = i ? P[FRONT]-P[TRAVEL] : P[FRONT], r = (t > 0 ? b.ball : -b.heel)/k, x = z+r+h*sin(t)-r*cos(t)-P[SHIFT], y = h*cos(t)+r*sin(t)+sqrt(max(.01, len*len-x*x)); if (y < best) best = y; } P[HIP] = best;
}
function heading(c) { const d = c.move; P[SETTLE] = c.settle ?? 0; P[SIDE] = 0; P[AHEAD] = 1; if (d) { const l = sqrt(d[0]*d[0]+d[1]*d[1]); if (l > 1e-3) { P[SIDE] = d[0]/l; P[AHEAD] = d[1]/l; } } }      // which way the steps go: ctx.move, sideways and backwards too
function plant(R, i) { const m = i ? -1 : 1, k = P[K], fx = P[SIDE], fz = P[AHEAD]; AT[0] = m*P[WIDE]+fx*F[0]*k; AT[1] = F[1]*k; AT[2] = fz*F[0]*k; R.n[0] = F[2]*(abs(fz) < .35 ? .35 : fz > 0 ? 1 : .5); R.n[1] = m*.09; if (P[SETTLE] > 0) settle(R, i); R.step(SIDES[i], AT); }
// Coming to a stand while the caller blends to idle by w: the foot that is in the air is set down beside the other first, then the other one follows with a small step. Neither is dragged over the ground.
// What is written here is what gives the wanted place after that blend, so it knows where idle puts the feet
// The arms come down with the last step: quicker than the whole body goes over to idle. R.n holds the four angles of one arm
const HANG = Float64Array.of(.05, .17, .10, .26, .02, .20, .14, .34); function sink(n, i) { const w = P[SETTLE]; if (!(w > 0)) return; const u = min(1, w/.45), e = u*u*(3-2*u); for (let j = 0; j < 4; j++) n[j] += (HANG[i*4+j]-n[j])*e; }
const REST = Float64Array.of(1.02, -.015, -1.16, .055);      // sideways in parts of footX, and ahead in metres: left, right
function settle(R, i) {
  const w = min(.97, P[SETTLE]), k = P[K], x1 = REST[i*2]*R.dim.footX, z1 = REST[i*2+1]*k, t = F[1] > .02 ? w/.34 : (w-.36)/.55, u = t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t), g = 1/(1-w), dx = AT[0]-x1, dz = AT[2]-z1, far = min(1, sqrt(dx*dx+dz*dz)/(.22*k));
  AT[0] = (AT[0]*(1-u)+x1*(u-w))*g; AT[2] = (AT[2]*(1-u)+z1*(u-w))*g; AT[1] = min(.5*k, (AT[1]*(1-u)+.055*k*far*sin(PI*u))*g); R.n[0] = max(-.4, min(1.1, (R.n[0]*(1-u)+.22*far*sin(PI*u)*(1-u))*g));
}
function guard(R, g) { const k = R.dim.arm/.518, y = R.dim.shoulderY; for (let i = 0; i < 2; i++) { const m = i ? -1 : 1; AT[0] = m*.14*k; AT[1] = y-(m > 0 ? .06 : .10)*k+P[BOB]; AT[2] = (m > 0 ? .36 : .27)*k; POLE[0] = m*.6; POLE[1] = -1; POLE[2] = -.1; R.hand(SIDES[i], AT, POLE); R.ik(HANDS[i], g); } }
// lean into speed gained or lost and into curves: the whole body tips over its feet, as it must to push that way
const tipOf = acc => max(-.26, min(.40, atan(acc/9.8)*.36)), bankOf = side => max(-.38, min(.38, atan(side/9.8)*.42));

function stance(v, acc) {      // Q[0]: the share of braking
  const w = ease((v-2.2)/2.2), tip = tipOf(acc), B = Q[0], fb = brakeFront(v), Sw = walkStride(v), S = max(1.3, runStride(v)); let Tw = Sw*WALK, Fw = Tw*.42, T = runTravel(S, v, tip), F = runFront(ease((v-3.6)/7.8), tip); Fw += (fb-Fw)*B; F += (fb-F)*B; Tw += (Fw+UNDER-Tw)*B; T += (F+UNDER-T)*B; Q[0] = Fw*(1-w)+F*w; Q[1] = Sw*(1-w)+S*w; Q[2] = Tw/Sw*(1-w)+T/S*w;
}
/** The clock of walk and run. Call it once a step on the ground, before posing: C.phase goes on so that the foot that carries keeps its place on the ground, also while he starts, stops and turns round.
    C keeps  phase | gv: the speed to give the clips | wi: how much of the idle clip, 0..1, to give the clips as ctx.settle as well | gb: share of braking, to give the clips as ctx.brake.   v: speed, along: speed in the direction he faces (negative while he still slides backwards out of a sharp turn), acc: as in ctx */
export function stepOn(C, v, along, acc, dt, b) {
  const k = b.dim.scale, still = 1-ease((v-.05)/.85); if (C.wi === undefined) { C.wi = still; C.gv = v; C.gf = C.gs = 0; }
  const begins = C.wi > .5 && still < .5 && v > C.gv; const half0 = Math.floor(C.phase*2)/2, brakes = acc < -8; C.gv = v >= C.gv ? v : still > .5 ? C.gv : max(v, C.gv-(brakes && C.gd > 0 && C.phase-half0 >= C.gd ? 50 : 17)*dt); C.wi = still > C.wi ? min(still, C.wi+dt/.32) : max(still, C.wi-dt/.06); if (still < .5 || C.gb === undefined) C.gb = brakeOf(acc); Q[0] = C.gb; stance(C.gv/k, acc);      // standing, the share stays as it was: the feet would move under him otherwise
  const front = Q[0], S = Q[1], duty = C.gd = Q[2], half = half0; let q = C.phase-half;
  if (begins) { C.phase = half+min(.42, max(.02, front/S)); C.gf = front; C.gs = S; return; }      // out of standing: the foot under him is the one that pushes, the other one is already on its way
  const go = along/k*dt/S; let d = go;
  if (q < duty && C.gs > 0) { d = (front-(C.gf-C.gs*q-along/k*dt))/S-q; const most = 3*abs(go)+.012; d = d > most ? most : d < -most ? -most : d; if (q+d < .001) d = .001-q; }
  else d = max(go, brakes ? (.5-duty)*dt/.075 : v > .5 ? .004 : 0);      // in the air while he brakes: the next foot comes down soon, and nearer
  if (still > .5) d = 0; C.phase += d; if (C.phase > 64) C.phase -= 64; C.gf = front; C.gs = S;
}

// ctx: phase, speed, acc, side, turn, move, guard, carry, settle (0..1, see stepOn)
export function run(R, t, c = {}) {
  const b = R.body, k = R.dim.scale, v = abs(c.speed ?? 6.5)/k, p = c.phase || 0, w = c.turn || 0, side = c.side ?? w*v, f = P[FAST] = ease((v-3.6)/7.8), tip = tipOf(c.acc || 0), bank = bankOf(side), S = P[STRIDE] = max(1.3, runStride(v)), B = P[BRAKE] = c.brake ?? brakeOf(c.acc || 0), F0 = runFront(f, tip), F1 = P[FRONT] = F0+(brakeFront(v)-F0)*B, T0 = runTravel(S, v, tip), T = P[TRAVEL] = T0+(F1+UNDER-T0)*B, duty = T/S, st = -13+17*ease((v-3)/4.5), pu = 54+9*f;
  P[STRIKE] = (st+(-20-st)*B)*RAD; P[PUSH] = (pu+(24-pu)*B)*RAD; P[SHIFT] = .02+tip*.20; heading(c); P[K] = k; P[WIDE] = R.dim.footX*(.42-.12*f); P[STRAIGHT] = .986; height(b.limb[2], b); const amp = (.042-.014*f)*(1-B), top = P[HIP], n = R.n;
  for (let i = 0; i < 2; i++) { P[WHEN] = p+i*.5; leg(b.limb[2+i], b, SWING.jog, SWING.sprint); plant(R, i); }
  const a = p*TAU, mid = PI*duty, up = -cos(2*(a-mid)), off = a-TAU*(duty+.01), go = cos(off), late = a-TAU*(.25+.42*duty), arms = cos(late), load = cos(a-mid), h = b.cur.hips, o = b.cur.open, lean = .085+.060*f, rest = b.J[b.limb[2].A*3+1]/k;
  h[0] = (.012*load+sin(bank)*.30)*k; h[1] = min(-.012, top-rest+amp*(up+cos(TAU*duty))+B*VAULT*(1-up))*k; h[2] = P[SHIFT]*k;
  const yaw = (.09+.07*f)*go*P[AHEAD], sh = (.13+.10*f)*arms, list = .050*load;      // at the left toe-off the right hip is in front. Shoulders and arms come a little later: the arms pass each other when the hip is over the standing foot
  n[0] = lean*.55+tip*.62; n[1] = yaw+.05*w; n[2] = list-bank*.70; R.turn('hips'); n[0] = lean*.25+tip*.20; n[1] = -(yaw+sh)*.38; n[2] = -list*.7-bank*.12; R.turn('spine'); n[0] = lean*.20+tip*.18-.018*up; n[1] = -(yaw+sh)*.62; n[2] = -list*.5-bank*.10; R.turn('chest');
  n[0] = -(lean+tip)*.42; n[1] = sh*.45+.05*w; n[2] = bank*.30+list*.1; R.turn('neck'); n[0] = -(lean+tip)*.48+.014*up; n[1] = sh*.55+.09*w; n[2] = bank*.42+list*.1; R.turn('head');
  for (let i = 0; i < 2; i++) {      // from the shoulder: the elbow drives back, the hand comes up towards the chin and a little inwards, and the elbow opens as the arm falls
    const m = i ? -1 : 1, q = m*arms, front = max(0, q); n[0] = -.20-lean*.5-tip*.3+(.44+.66*f)*q; n[1] = .17-.04*q; n[2] = .10+.26*front; n[3] = 1.52+.08*f+(.16+.24*f)*q-.24*f*max(0, m*sin(late)); sink(n, i); R.limb(SIDES[i], true); n[0] = 0; n[1] = 0; n[2] = -m*.05; R.turn(HANDS[i]); }
  o[0] = .03+.02*up*f; o[1] = 1; if (c.carry !== false && b.def.carry) carry(R, (.08+.02*up)*k, .45+.05*go); if (c.guard > 0) { P[BOB] = .012*up*k; guard(R, c.guard); }
}

export function walk(R, t, c = {}) {
  const b = R.body, k = R.dim.scale, v = abs(c.speed ?? 1.4)/k, p = c.phase || 0, w = c.turn || 0, side = c.side ?? w*v, e = ease(v/1.3), q0 = ease((v-1)/1.6), tip = tipOf(c.acc || 0)*.7, bank = bankOf(side)*.8, S = P[STRIDE] = walkStride(v), B = P[BRAKE] = c.brake ?? brakeOf(c.acc || 0), T0 = S*WALK, F1 = P[FRONT] = T0*.42+(brakeFront(v)-T0*.42)*B; P[TRAVEL] = T0+(F1+UNDER-T0)*B;
  P[FAST] = 0; P[STRIKE] = -19*RAD*e; P[PUSH] = (18+40*e+(20-18-40*e)*B)*RAD; P[SHIFT] = tip*.35; heading(c); P[K] = k; P[WIDE] = R.dim.footX*.58; P[STRAIGHT] = .997; height(b.limb[2], b); const rest = b.J[b.limb[2].A*3+1]/k, top = P[HIP] = min(P[HIP], rest-.006), n = R.n;
  for (let i = 0; i < 2; i++) { P[WHEN] = p+i*.5; leg(b.limb[2+i], b, SWING.walk, SWING.walk); plant(R, i); }
  // over the standing leg he is highest, between two steps lowest
  const a = p*TAU, up = -cos(2*(a-.25)), load = cos(a-1.95), go = cos(a), h = b.cur.hips, o = b.cur.open, lean = .03+.025*q0;
  h[0] = (.029*load*e+sin(bank)*.2)*k; h[1] = (top-rest+(.016+.010*q0)*(up+.8)*e)*k; h[2] = P[SHIFT]*k; const yaw = -.10*go*e*P[AHEAD], sh = -.13*go*e, list = .078*load*e;
  n[0] = lean*.5+tip*.6; n[1] = yaw+.10*w; n[2] = list-bank*.65; R.turn('hips'); n[0] = lean*.3+tip*.2; n[1] = -(yaw+sh)*.4; n[2] = -list*.75-bank*.12; R.turn('spine'); n[0] = lean*.2+tip*.2-.010*up; n[1] = -(yaw+sh)*.6; n[2] = -list*.62-bank*.10; R.turn('chest'); n[0] = -(lean+tip)*.4; n[1] = sh*.4+.05*w; n[2] = bank*.3; R.turn('neck'); n[0] = -(lean+tip)*.5+.008*up; n[1] = sh*.6+.12*w; n[2] = bank*.4; R.turn('head');
  for (let i = 0; i < 2; i++) { const m = i ? 1 : -1, q = m*cos(a-.12)*e; n[0] = .02+(.30+.16*q0)*q; n[1] = .13; n[2] = .12; n[3] = .28+.10*q0+(.20+.12*q0)*max(q, 0)+.05*e; sink(n, i); R.limb(SIDES[i], true); n[0] = 0; n[1] = 0; n[2] = m*.05; R.turn(HANDS[i]); }
  o[0] = .015+.012*up; o[1] = 1; if (c.carry !== false && b.def.carry) carry(R, (.04+.010*up)*k, .06+.03*go*e); if (c.guard > 0) { P[BOB] = .008*up*k; guard(R, c.guard); }
}
