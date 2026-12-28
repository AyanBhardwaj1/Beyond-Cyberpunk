// The wing. Lift acts across the direction of travel, so it can bend a path but never add energy; drag always takes some.
// `fly` works on plain numbers in F and touches nothing else, so it can be tested alone.
import { clamp, lerp } from '../engine/math.js';
import { T } from './tune.js';
const A = T.glide;
export const stallSpeed = () => Math.sqrt(A.g/(A.k*A.clMax));
export const flight = () => ({ heading: 0, path: 0, speed: 0, bank: 0, open: 0, load: 1, stall: 0, want: A.trim, cl: 0, drag: 0 });
// x: bank wanted -1..1 (right positive), want: path angle wanted, folded: fins closed (dive)
export function fly(F, dt, x, want, folded) {
  F.open = clamp(F.open+(folded ? -1 : 1)*dt/A.open); const V = Math.max(3, F.speed), q = A.k*V*V, wing = lerp(.13, 1, F.open), most = q*A.clMax*wing, vs = stallSpeed();
  // too slow and still pulling: the nose drops by itself until there is air over the wing again
  if (!folded && V < vs*1.03 && F.path > -.35) F.stall = 1; else if (F.stall && (V > vs*1.22 || F.path < -.75 || folded)) F.stall = 0;
  if (F.stall) want = Math.min(want, -.62);
  F.want = want; F.bank += (x*A.bank-F.bank)*(1-Math.exp(-A.bankRate*dt));
  const turn = clamp((want-F.path)*A.rate, -A.rateMax, A.rateMax), cb = Math.max(.3, Math.cos(F.bank)), cp = Math.cos(F.path);
  let lift = folded ? clamp((V*turn+A.g*cp)/cb, 0, most) : clamp((V*turn+A.g*cp)/cb, -most*.45, most); lift = clamp(lift, -40, 92); if (F.stall) lift = Math.min(lift, most*.7);
  F.load = lift/A.g; F.cl = lift/Math.max(q, 1e-3); F.drag = q*(lerp(A.cdFold, A.cd0, F.open)+A.ck*F.cl*F.cl*(folded ? .35 : 1));
  F.path = clamp(F.path+(lift*Math.cos(F.bank)-A.g*cp)/V*dt, -1.54, 1.45);
  F.heading -= (lift*Math.sin(F.bank)/(V*Math.max(.35, cp))+A.rudder*Math.sin(F.bank)*F.open*(V > vs ? 1 : V/vs))*dt;
  return F;
}
// speed after a frame in which she really moved `dy` upwards: exact bookkeeping, so no energy appears
export const settle = (F, V, dy, dt, thrust = 0) => { const e = V*V-2*A.g*dy-2*F.drag*V*dt; F.speed = Math.sqrt(Math.max(1, e))+thrust; return F.speed; };
