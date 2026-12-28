// Many lines or panes in one picture without garbage. A number with a fraction that is handed to a large function gets a box of its own, fifteen of them for one line: about 190 bytes.
// Written into a list of plain numbers it needs none. So: fill Q, then stroke(D) or pane(D). What is not written again keeps its value, so a colour is set once for a whole bunch.
// line: 0-2 from, 3-5 to, 6 width, 7-9 colour, 10 light through walls.   pane: 0-8 three corners, 9-11 colour, 12 body, 13 edges, 14 seed, 15 shimmer (see src/gear/draw.js)
// The batch shows its two lists as D.L and D.P; as long as it does not, the ordinary calls are used.
export const Q = new Float32Array(16);
const SF = 16, TF = 11;
export const stroke = D => { const L = D.L; if (!L) { D.seg(Q[0], Q[1], Q[2], Q[3], Q[4], Q[5], Q[6], Q[7], Q[8], Q[9], Q[10]); return; } const o = D.segs*SF, k = D.gain; if (o+SF > L.length) { D.dropped++; return; } D.segs++;
  L[o] = Q[0]; L[o+1] = Q[1]; L[o+2] = Q[2]; L[o+3] = Q[6]; L[o+4] = Q[3]; L[o+5] = Q[4]; L[o+6] = Q[5]; L[o+7] = 0; L[o+8] = Q[7]*k; L[o+9] = Q[8]*k; L[o+10] = Q[9]*k; L[o+11] = Q[10]; L[o+12] = L[o+13] = 1; L[o+14] = 0; L[o+15] = .5; };
export const pane = D => { const P = D.P; if (!P) { D.tri(Q[0], Q[1], Q[2], Q[3], Q[4], Q[5], Q[6], Q[7], Q[8], Q[9], Q[10], Q[11], Q[12], Q[13], Q[14], Q[15]); return; } const k = D.gain; let o = D.tris*3*TF; if (o+3*TF > P.length) { D.dropped++; return; } D.tris++;
  for (let i = 0; i < 9; i += 3, o += TF) { P[o] = Q[i]; P[o+1] = Q[i+1]; P[o+2] = Q[i+2]; P[o+3] = Q[13]; P[o+4] = Q[9]*k; P[o+5] = Q[10]*k; P[o+6] = Q[11]*k; P[o+7] = Q[12]; P[o+8] = P[o+10] = Q[14]; P[o+9] = Q[15]; } };
// strength at the two ends of the line drawn last, 1 and 1 without it
export const ends = (D, u, v) => { const L = D.L; if (L && D.segs) { const o = (D.segs-1)*SF; L[o+12] = u; L[o+13] = v; } };
// The path of an edge through the air as a ribbon that dies away behind it (a blade, a cane): const R = ribbon(10); R.add(from, to, W.time) while it cuts, R.draw(D, W.time, seconds, colour, strength) in every picture, R.clear()
export const ribbon = most => { const c = new Float32Array(most*7); let n = 0; return {
  add(a, b, t) { c.copyWithin(7, 0, (most-1)*7); c[0] = a[0]; c[1] = a[1]; c[2] = a[2]; c[3] = b[0]; c[4] = b[1]; c[5] = b[2]; c[6] = t; if (n < most) n++; }, clear() { n = 0; },
  draw(D, t, secs, col, g) { if (n < 2) return; Q[12] = .06; Q[14] = 3; Q[15] = 0; let live = 1; for (let i = 0; i < n-1; i++) { const p = i*7, q = p+7, k = 1-(t-c[q+6])/secs; if (k <= 0) break; live = i+2; const e = k*k*g; Q[0] = c[p]; Q[1] = c[p+1]; Q[2] = c[p+2]; Q[9] = col[0]*e; Q[10] = col[1]*e; Q[11] = col[2]*e;
    Q[3] = c[p+3]; Q[4] = c[p+4]; Q[5] = c[p+5]; Q[6] = c[q+3]; Q[7] = c[q+4]; Q[8] = c[q+5]; Q[13] = 1; pane(D); Q[3] = c[q+3]; Q[4] = c[q+4]; Q[5] = c[q+5]; Q[6] = c[q]; Q[7] = c[q+1]; Q[8] = c[q+2]; Q[13] = 0; pane(D); } if (live < n) n = live; } }; };
