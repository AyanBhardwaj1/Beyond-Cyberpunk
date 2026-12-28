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
