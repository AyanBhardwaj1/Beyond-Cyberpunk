// Edges to ride on: handrails, the tram beam, parapets, kerbs, the rims of roofs. Any box of the city with a long straight top edge is one, if there is nothing above it and it falls away on one side.
//   const R = await X.part('rails');   R.find(p, vx, vz, reach, out, from) -> true     the best edge near p for somebody who moves that way (vx, vz need not be a unit). `from`: the edge he comes from, not to be found again
//   out = R.line()   { x, y, z (one end), dx, dz (along it, the way he goes), len, box, side, thin }
//   R.at(out, s, p)  the point s metres along it
// Makes nothing new when asked, so it may be asked every frame.
import { hyp } from './len.js';
const NOT = { water: 1, crate: 1, sign: 1, post: 1, glass: 1 };
export default (W, X) => {
  const S = W.city.solid, P = {}, o = [0, 0, 0], d = [0, -1, 0]; let px = 0, py = 0, pz = 0, ux = 0, uz = 0, best = 0, reach = 1, res = null, last = null;
  P.line = () => ({ x: 0, y: 0, z: 0, dx: 0, dz: 1, len: 0, box: null, side: 0, thin: false });
  // the spot must be free, and beside a broad box it must go down at least a hand's breadth: otherwise it is the middle of a floor made of several boxes
  const open = (x, y, z, nx, nz, thin) => { o[0] = x; o[1] = y+1.5; o[2] = z; if (S.cast(o, d, 1.42)) return false; if (thin) return true; o[0] = x+nx*.42; o[1] = y+.3; o[2] = z+nz*.42; return !S.cast(o, d, .40); };
  const edge = (b, side, y, cx, cz, ax, az, half, nx, nz, thin) => {
    if (half < 1 || last && last.box === b && last.side === side) return; let dot = ax*ux+az*uz; const sg = dot < 0 ? -1 : 1; dot *= sg; if (dot < .42) return;
    const s = Math.max(-half, Math.min(half, (px-cx)*ax+(pz-cz)*az)), qx = cx+ax*s, qz = cz+az*s, off = hyp(px-qx, pz-qz); if (off > reach || half-s*sg < .6) return;
    const c = off+(1-dot)*1.6+Math.abs(y-py)*.6; if (c >= best || !open(qx, y, qz, nx, nz, thin)) return;
    best = c; res.x = cx-ax*sg*half; res.z = cz-az*sg*half; res.y = y; res.dx = ax*sg; res.dz = az*sg; res.len = 2*half; res.box = b; res.side = side; res.thin = thin; };
  const look = b => { if (b.moving || NOT[b.kind]) return; const y = b.c[1]+b.h[1]; if (y > py+.75 || y < py-1.1) return; const c = b.cos, s = b.sin, hx = b.h[0], hz = b.h[2];
    if (Math.min(hx, hz) < .36) { if (hx > hz) edge(b, 0, y, b.c[0], b.c[2], c, -s, hx, s, c, true); else edge(b, 0, y, b.c[0], b.c[2], s, c, hz, c, -s, true); return; }
    for (let k = -1; k < 2; k += 2) { edge(b, 1+k, y, b.c[0]+s*k*(hz-.12), b.c[2]+c*k*(hz-.12), c, -s, hx, s*k, c*k, false); edge(b, 2+k, y, b.c[0]+c*k*(hx-.12), b.c[2]-s*k*(hx-.12), s, c, hz, c*k, -s*k, false); } };
  P.find = (p, vx, vz, r, out, from = null) => { const l = hyp(vx, vz); if (l < .01) return false; px = p[0]; py = p[1]; pz = p[2]; ux = vx/l; uz = vz/l; reach = r; best = 9; res = out; out.box = null; last = from; S.near(px, pz, r, look); return !!out.box; };
  P.at = (l, s, p) => { p[0] = l.x+l.dx*s; p[1] = l.y; p[2] = l.z+l.dz*s; return p; };
  return P;
};
