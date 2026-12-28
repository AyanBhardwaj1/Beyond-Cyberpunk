// Where a hand or a foot is right now, in the world. Falls back to a sensible place while there is no body.
const REST = { handL: [.42, 1.0, .06], handR: [-.42, 1.0, .06], footL: [.12, .10, -.04], footR: [-.12, .10, -.04] };
export function bone(a, name, out, ox = 0, oy = 0, oz = 0) {
  const b = a.body, i = b?.index?.[name]; let x, y, z; if (i !== undefined && b.wp) { b.evaluate(); const Q = b.wq, j = i*4, q = Q[j], r = Q[j+1], s = Q[j+2], w = Q[j+3], tx = 2*(r*oz-s*oy), ty = 2*(s*ox-q*oz), tz = 2*(q*oy-r*ox); x = b.wp[i*3]+ox+w*tx+r*tz-s*ty; y = b.wp[i*3+1]+oy+w*ty+s*tx-q*tz; z = b.wp[i*3+2]+oz+w*tz+q*ty-r*tx; } else [x, y, z] = REST[name];
  const S = Math.sin(a.yaw), C = Math.cos(a.yaw), k = a.scale ?? 1; out[0] = a.p[0]+(x*C+z*S)*k; out[1] = a.p[1]+y*k; out[2] = a.p[2]+(-x*S+z*C)*k; return out; }
