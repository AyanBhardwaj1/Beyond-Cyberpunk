// Edges to ride on: handrails, the tram beam, parapets, kerbs, the rims of roofs. Any box of the city with a long straight top edge is one, if there is nothing above it and it falls away on one side.
//   const R = await X.part('rails');   R.find(p, vx, vz, reach, out, from) -> true     the best edge near p for somebody who moves that way (vx, vz need not be a unit). `from`: the edge he comes from, not to be found again
//   out = R.line()   { x, y, z (one end), dx, dz (along it, the way he goes), len, box, side, thin }
//   R.at(out, s, p)  the point s metres along it
// Makes nothing new when asked, so it may be asked every frame.
import { hyp } from './len.js';
const NOT = { water: 1, crate: 1, sign: 1, post: 1, glass: 1 };
export default (W, X) => {
  const S = W.city.solid, P = {}, o = [0, 0, 0], d = [0, -1, 0]; const A = new Float64Array(7); let res = null, last = null;      // A: px, py, pz, ux, uz, the best so far, how far to look. Kept in an array: a number with a fraction in a `let` that functions share is a new object each time it is written, and so is one that is handed to a large function
  const E = new Float64Array(8);      // the edge that is being looked at: 0 height, 1 2 middle (x, z), 3 4 along it, 5 half its length, 6 7 outwards
  P.line = () => ({ x: 0, y: 0, z: 0, dx: 0, dz: 1, len: 0, box: null, side: 0, thin: false });
  // the spot must be free, and beside a broad box it must go down at least a hand's breadth: otherwise it is the middle of a floor made of several boxes
  const open = thin => { const x = o[0], z = o[2]; o[1] = E[0]+1.5; if (S.cast(o, d, 1.42)) return false; if (thin) return true; o[0] = x+E[6]*.42; o[1] = E[0]+.3; o[2] = z+E[7]*.42; return !S.cast(o, d, .40); };      // o holds the spot
  const edge = (b, side, thin) => { const y = E[0], cx = E[1], cz = E[2], ax = E[3], az = E[4], half = E[5];
    if (half < 1 || last && last.box === b && last.side === side) return; let dot = ax*A[3]+az*A[4]; const sg = dot < 0 ? -1 : 1; dot *= sg; if (dot < .42) return;
    const s = Math.max(-half, Math.min(half, (A[0]-cx)*ax+(A[2]-cz)*az)), qx = cx+ax*s, qz = cz+az*s, off = hyp(A[0]-qx, A[2]-qz); if (off > A[6] || half-s*sg < .6) return;
    const c = off+(1-dot)*1.6+Math.abs(y-A[1])*.6; if (c >= A[5]) return; o[0] = qx; o[2] = qz; if (!open(thin)) return;
    A[5] = c; res.x = cx-ax*sg*half; res.z = cz-az*sg*half; res.y = y; res.dx = ax*sg; res.dz = az*sg; res.len = 2*half; res.box = b; res.side = side; res.thin = thin; };
  const look = b => { if (b.moving || NOT[b.kind]) return; const y = b.c[1]+b.h[1]; if (y > A[1]+.75 || y < A[1]-1.1) return; const c = b.cos, s = b.sin, hx = b.h[0], hz = b.h[2];
    if (Math.min(hx, hz) < .36) { E[0] = y; E[1] = b.c[0]; E[2] = b.c[2]; if (hx > hz) { E[3] = c; E[4] = -s; E[5] = hx; E[6] = s; E[7] = c; } else { E[3] = s; E[4] = c; E[5] = hz; E[6] = c; E[7] = -s; } edge(b, 0, true); return; }
    for (let k = -1; k < 2; k += 2) { const l = k*(hz-.12), m = k*(hx-.12); E[0] = y; E[1] = b.c[0]+s*l; E[2] = b.c[2]+c*l; E[3] = c; E[4] = -s; E[5] = hx; E[6] = s*k; E[7] = c*k; edge(b, 1+k, false); E[1] = b.c[0]+c*m; E[2] = b.c[2]-s*m; E[3] = s; E[4] = c; E[5] = hz; E[6] = c*k; E[7] = -s*k; edge(b, 2+k, false); } };
  P.find = (p, vx, vz, r, out, from = null) => { const l = hyp(vx, vz); if (l < .01) return false; A[0] = p[0]; A[1] = p[1]; A[2] = p[2]; A[3] = vx/l; A[4] = vz/l; A[6] = r; A[5] = 9; res = out; out.box = null; last = from; S.near(A[0], A[2], r, look); return !!out.box; };
  P.at = (l, s, p) => { p[0] = l.x+l.dx*s; p[1] = l.y; p[2] = l.z+l.dz*s; return p; };
  return P;
};
