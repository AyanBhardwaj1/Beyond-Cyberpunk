// A lane through the city: corners given by hand, rounded, evened out and measured, so anything can be placed on it by metres or by seconds.
//   const L = lane([[x, y, z, radius], ...], { closed })   L.len   L.at(s, out)  fills out { x, y, z, yaw, slope, bend }
//   L.go(P)  the same from P.s, without making numbers: P is a thing from L.make()
//   L.timed({ v, side, acc })   how fast it may go: v on the straight, `side` m/s2 in bends.   L.round  seconds for the whole lane   L.when(t) -> s   L.clockAt(P)  P.t -> P.s
const STEP = .5;
export const hash = x => { const s = Math.sin(x*12.9898)*43758.5453; return s-Math.floor(s); };                    // the same number for the same x, 0 to 1
export function lane(pts, { closed = true, even = 7 } = {}) {
  const raw = [], n = pts.length, add = (x, y, z) => raw.push([x, y, z]), dir = (a, b) => { const x = b[0]-a[0], z = b[2]-a[2], l = Math.hypot(x, z) || 1; return [x/l, z/l, l]; };
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i+n-1)%n], b = pts[(i+1)%n]; if (!closed && (i === 0 || i === n-1)) { add(p[0], p[1], p[2]); continue; }
    const d0 = dir(a, p), d1 = dir(p, b), turn = Math.atan2(d0[0]*d1[1]-d0[1]*d1[0], d0[0]*d1[0]+d0[1]*d1[1]), half = Math.abs(turn)/2; if (half < .01) { add(p[0], p[1], p[2]); continue; }
    const R = Math.min(p[3] ?? 10, .49*Math.min(d0[2], d1[2])/Math.tan(half)), back = R*Math.tan(half), sg = Math.sign(turn), sx = p[0]-d0[0]*back, sz = p[2]-d0[1]*back, cx = sx-d0[1]*R*sg, cz = sz+d0[0]*R*sg, k = Math.max(3, Math.ceil(R*Math.abs(turn)/1.5));
    for (let j = 0; j <= k; j++) { const t = turn*j/k, x = sx-cx, z = sz-cz, c = Math.cos(t), s = Math.sin(t); add(cx+x*c-z*s, p[1], cz+x*s+z*c); }
  }
  if (closed) raw.push([...raw[0]]);
  const measure = q => { const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i-1]+Math.hypot(q[i][0]-q[i-1][0], q[i][1]-q[i-1][1], q[i][2]-q[i-1][2])); return s; };
  const resample = q => { const s = measure(q), len = s[s.length-1], m = Math.round(len/STEP), o = []; let j = 0; for (let i = 0; i <= m; i++) { const d = len*i/m; while (j < s.length-2 && s[j+1] < d) j++; const f = (d-s[j])/((s[j+1]-s[j]) || 1), a = q[j], b = q[j+1]; o.push([a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f]); } return [o, len]; };
  // a running mean, twice: bends begin and end softly, slopes have no kinks
  const soften = q => { const m = q.length-1, w = Math.max(1, Math.round(even/STEP/2)), o = []; for (let i = 0; i <= m; i++) { const r = closed ? w : Math.min(w, i, m-i), a = [0, 0, 0]; for (let j = -r; j <= r; j++) { const b = q[closed ? ((i+j)%m+m)%m : i+j]; a[0] += b[0]; a[1] += b[1]; a[2] += b[2]; } o.push(a.map(v => v/(2*r+1))); } return o; };
  let [q, len] = resample(raw); q = soften(soften(q)); [q, len] = resample(q); const m = q.length-1, A = new Float32Array((m+1)*6), ds = len/m;
  for (let i = 0; i <= m; i++) { const a = q[closed ? (i+m-1)%m : Math.max(0, i-1)], b = q[closed ? (i+1)%m : Math.min(m, i+1)], x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2], l = Math.hypot(x, z) || 1; A[i*6] = q[i][0]; A[i*6+1] = q[i][1]; A[i*6+2] = q[i][2]; A[i*6+3] = Math.atan2(x, z); A[i*6+4] = Math.atan2(y, l); }
  const wrap = a => a-Math.PI*2*Math.round(a/(Math.PI*2)); for (let i = 0; i <= m; i++) { const a = closed ? (i+m-3)%m : Math.max(0, i-3), b = closed ? (i+3)%m : Math.min(m, i+3); A[i*6+5] = wrap(A[b*6+3]-A[a*6+3])/(ds*(closed ? 6 : b-a || 1)); }
  const L = { len, closed, points: m, data: A, step: ds, make: () => ({ x: 0, y: 0, z: 0, yaw: 0, slope: 0, bend: 0, s: 0, t: 0 }),
    at(s, o) { s = closed ? s-Math.floor(s/len)*len : Math.max(0, Math.min(len, s)); const g = s/ds, i = Math.min(m-1, g|0), f = g-i, k = i*6, l = k+6; o.x = A[k]+(A[l]-A[k])*f; o.y = A[k+1]+(A[l+1]-A[k+1])*f; o.z = A[k+2]+(A[l+2]-A[k+2])*f; o.yaw = A[k+3]+wrap(A[l+3]-A[k+3])*f; o.slope = A[k+4]+(A[l+4]-A[k+4])*f; o.bend = A[k+5]+(A[l+5]-A[k+5])*f; return o; },
    go(o) { const v = o.s, s = closed ? v-Math.floor(v/len)*len : Math.max(0, Math.min(len, v)), g = s/ds, i = Math.min(m-1, g|0), f = g-i, k = i*6, l = k+6, a = A[l+3]-A[k+3]; o.x = A[k]+(A[l]-A[k])*f; o.y = A[k+1]+(A[l+1]-A[k+1])*f; o.z = A[k+2]+(A[l+2]-A[k+2])*f; o.yaw = A[k+3]+(a-Math.PI*2*Math.round(a/(Math.PI*2)))*f; o.slope = A[k+4]+(A[l+4]-A[k+4])*f; o.bend = A[k+5]+(A[l+5]-A[k+5])*f; return o; },
    timed({ v = 11, side = 2, acc = 1.2 } = {}) { const w = new Float32Array(m+1); for (let i = 0; i <= m; i++) w[i] = Math.min(v, Math.sqrt(side/Math.max(1e-4, Math.abs(A[i*6+5])))); for (let r = 0; r < (closed ? 2 : 1); r++) { for (let i = 1; i <= m; i++) w[i] = Math.min(w[i], Math.sqrt(w[i-1]*w[i-1]+2*acc*ds)); if (closed) w[0] = Math.min(w[0], w[m]); for (let i = m-1; i >= 0; i--) w[i] = Math.min(w[i], Math.sqrt(w[i+1]*w[i+1]+2*acc*ds)); if (closed) w[m] = Math.min(w[m], w[0]); }
      const t = new Float32Array(m+1); for (let i = 1; i <= m; i++) t[i] = t[i-1]+ds*2/(w[i]+w[i-1]); L.clock = t; L.pace = w; L.round = t[m]; return L; },
    when(time) { const t = L.clock; time -= Math.floor(time/L.round)*L.round; let a = 0, b = m; while (b-a > 1) { const c = a+b >> 1; t[c] <= time ? a = c : b = c; } const f = (time-t[a])/(t[b]-t[a] || 1), v0 = L.pace[a], v1 = L.pace[b]; return (a+f*(2*v0+(v1-v0)*f)/(v0+v1 || 1))*ds; },
    clockAt(o) { const t = L.clock, T = o.t-Math.floor(o.t/L.round)*L.round; let a = 0, b = m; while (b-a > 1) { const c = a+b >> 1; if (t[c] <= T) a = c; else b = c; } const f = (T-t[a])/(t[b]-t[a] || 1), v0 = L.pace[a], v1 = L.pace[b]; o.s = (a+f*(2*v0+(v1-v0)*f)/(v0+v1 || 1))*ds; return o; } };
  return L;
}
// moves a solid box and tells whoever stands on it how: vel in m/s, step in metres (and radians) this frame. A jump of more than 6 m is no movement
// All of them are made with the same fields: the engine reads thousands of boxes a frame and is quick only while they are of few kinds
export const mover = (solid, kind, h, more) => { const b = solid.add({ c: [0, -500, 0], h, yaw: 0, kind, block: -1, moving: true, vel: [0, 0, 0], step: [0, 0, 0, 0], to: new Float64Array([0, -500, 0, 0]), first: true, tram: undefined, train: undefined, craft: undefined, boat: undefined, cart: undefined, car: undefined }); for (const k in more) b[k] = more[k]; return b; };
export function place(solid, b, x, y, z, yaw, dt) { const t = b.to; t[0] = x; t[1] = y; t[2] = z; t[3] = yaw; carry(solid, b, dt); }
// the same from b.to = [x, y, z, yaw], without making numbers
export function carry(solid, b, dt) { const t = b.to, o = b.c, v = b.vel, s = b.step, dx = t[0]-o[0], dy = t[1]-o[1], dz = t[2]-o[2]; let a = t[3]-(b.yaw || 0); a -= Math.PI*2*Math.round(a/(Math.PI*2)); const far = b.first || Math.abs(dx)+Math.abs(dy)+Math.abs(dz) > 6, i = far || !dt ? 0 : 1/dt, k = far ? 0 : 1; b.first = false; v[0] = dx*i; v[1] = dy*i; v[2] = dz*i; s[0] = dx*k; s[1] = dy*k; s[2] = dz*k; s[3] = a*k; solid.moveTo(b); }
export const hide = (solid, b) => { const t = b.to; b.first = true; t[0] = 0; t[1] = -500; t[2] = 0; t[3] = 0; carry(solid, b, 0); b.first = true; };
// a turn as a quaternion, written into o: heading, then nose down, then lean round its own long axis
export function turnTo(yaw, pitch, roll, o) { TURN[0] = yaw; TURN[1] = pitch; TURN[2] = roll; return turned(TURN, o); }
export const TURN = new Float64Array(3), upright = (yaw, o) => { TURN[0] = yaw; TURN[1] = TURN[2] = 0; return turned(TURN, o); };
export function turned(t, o) { const yaw = t[0], pitch = t[1], roll = t[2], a = Math.sin(yaw/2), b = Math.cos(yaw/2), p = Math.sin(pitch/2), q = Math.cos(pitch/2), c = Math.sin(roll/2), d = Math.cos(roll/2), x = b*p, y = a*q, z = -a*p, w = b*q; o[0] = x*d+y*c; o[1] = y*d-x*c; o[2] = z*d+w*c; o[3] = w*d-z*c; return o; }
