// Where on a body an effect starts: the real bone when the actor has a body, else a sensible point round the hero's middle.
// Reads the pose the actor holds right now and its present place, so lines stay attached at any speed. Allocates nothing.
// Offsets are metres in the actor's own space: left, up, forward.
const REST = { handL: [.42, 1.0, .06], handR: [-.42, 1.0, .06], footL: [.12, .10, -.04], footR: [-.12, .10, -.04], head: [0, 1.58, .02], neck: [0, 1.42, -.04], chest: [0, 1.22, 0], hips: [0, .93, 0], shoulderL: [.20, 1.38, -.02], shoulderR: [-.20, 1.38, -.02] };
const TIP = { handL: [0, -.09, 0], handR: [0, -.09, 0], footL: [0, -.04, -.05], footR: [0, -.04, -.05], head: [0, .10, 0], neck: [0, .02, -.05], chest: [0, .08, 0] }, NONE = [0, 0, 0], q = [0, 0, 0];
// Decimals never travel as arguments here: outside an inlined call each would become an object of its own, many thousand times a second.
const turn = (Q, i, v, out) => { const a = Q[i], b = Q[i+1], c = Q[i+2], w = Q[i+3], x = v[0], y = v[1], z = v[2], tx = 2*(b*z-c*y), ty = 2*(c*x-a*z), tz = 2*(a*y-b*x); out[0] = x+w*tx+b*tz-c*ty; out[1] = y+w*ty+c*tx-a*tz; out[2] = z+w*tz+a*ty-b*tx; };
export function anchor(a, name, out) {
  const s = Math.sin(a.yaw), c = Math.cos(a.yaw), k = a.scale ?? 1, P = a.p, b = a.body, i = b?.index?.[name]; let x, y, z;
  if (i !== undefined && b.wp) { b.evaluate(); turn(b.wq, i*4, TIP[name] ?? NONE, q); const w = b.wp, j = i*3; x = q[0]+w[j]; y = q[1]+w[j+1]; z = q[2]+w[j+2]; }
  else { const r = REST[name] ?? REST.chest, h = (a.h ?? 1.72)/1.72; x = r[0]*h; y = r[1]*h; z = r[2]*h; }
  out[0] = P[0]+(x*c+z*s)*k; out[1] = P[1]+y*k; out[2] = P[2]+(-x*s+z*c)*k; return out;
}
// a direction v fixed to a bone, turned into the world. false when there is no such bone
export function facing(a, name, v, out) { const b = a.body, i = b?.index?.[name]; if (i === undefined || !b.wq) return false; b.evaluate(); turn(b.wq, i*4, v, q); const s = Math.sin(a.yaw), c = Math.cos(a.yaw), x = q[0], z = q[2]; out[0] = x*c+z*s; out[1] = q[1]; out[2] = -x*s+z*c; return true; }
export const restDir = (a, name) => { const b = a.body, i = b?.index?.[name]; return i === undefined ? null : b.stretch?.[i] ?? null; };
