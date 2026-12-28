// What of a room is drawn. The baked triangles are sorted into cells (build/lean.mjs), each cell in three versions that share their points: near, middle and far.
// A cell: its box (6 numbers), start and length in the index for each version (6), 1 for walls and whatever else runs through the whole room.
// Only the cells in view are drawn, the nearest first, so that what is hidden behind them costs nothing. Without cells everything is drawn, as before.
const NEAR = [4.5, 3.5, 2.5], MIDDLE = [10, 8, 6], P = new Float32Array(20), order = new Uint8Array(40), dist = new Float32Array(40), level = new Uint8Array(40);
// The five sides of what the camera sees; far away there is always a wall.
export function look(vp) { for (let s = 0; s < 5; s++) for (let k = 0; k < 4; k++) { const w = vp[k*4+3], a = s < 2 ? vp[k*4] : s < 4 ? vp[k*4+1] : vp[k*4+2]; P[s*4+k] = s%2 && s < 4 ? w-a : w+a; } }
export function seen(c) { for (let s = 0; s < 20; s += 4) { const a = P[s], b = P[s+1], d = P[s+2]; if (a*(a > 0 ? c[3] : c[0])+b*(b > 0 ? c[4] : c[1])+d*(d > 0 ? c[5] : c[2])+P[s+3] < 0) return false; } return true; }
const away = (c, e) => { const x = Math.max(c[0]-e[0], 0, e[0]-c[3]), y = Math.max(c[1]-e[1], 0, e[1]-c[4]), z = Math.max(c[2]-e[2], 0, e[2]-c[5]); return x*x+y*y+z*z; };

export function roomMesh(G, b, vlit, cells) {
  const { gl } = G, more = new Uint32Array(b.verts.buffer, 0, 4)[3], n = b.index.length, cut = cells && more && b.verts.byteOffset === 16, ix = cut ? new Uint32Array(b.verts.buffer, 16+b.verts.byteLength, n+more) : b.index;
  const m = G.mesh(b.verts, ix, 20, [[0, 3, gl.UNSIGNED_SHORT, true, 0], [1, 1, gl.UNSIGNED_SHORT, false, 6, true], [2, 4, gl.BYTE, true, 8], [3, 2, gl.SHORT, false, 12], vlit ? [4, 4, gl.UNSIGNED_BYTE, true, 16] : [4, 2, gl.UNSIGNED_SHORT, true, 16]]), run = (a, z) => gl.drawElements(gl.TRIANGLES, z-a, gl.UNSIGNED_INT, a*4);
  if (!cut) return { ...m, all: m.draw, view: m.draw }; const N = cells.length, from = cells[0][8], to = cells[N-1][8]+cells[N-1][9];
  return { ...m,
    draw() { gl.bindVertexArray(m.vao); run(0, n); },
    // everything in the middle version, for pictures taken from other places
    all() { gl.bindVertexArray(m.vao); run(from, to); },
    // call look(vp) first. tier: 0 to 2, higher leaves more out
    view(eye, tier = 0) { let k = 0; const a = NEAR[tier]**2, z = MIDDLE[tier]**2;
      for (let i = 0; i < N; i++) { const c = cells[i]; if (!seen(c)) continue; const d = away(c, eye), l = d < a ? 0 : d < z ? 1 : 2, f = c[12] ? 1e6 : d; let j = k++; for (; j > 0 && (level[j-1] > l || !l && dist[j-1] > f); j--) { order[j] = order[j-1]; dist[j] = dist[j-1]; level[j] = level[j-1]; } order[j] = i; dist[j] = f; level[j] = l; }       // walls and ceiling last
      if (!k) return; gl.bindVertexArray(m.vao); let lo = -1, hi = -1, was = 0;       // neighbours of the same version go in one call
      for (let j = 0; j < k; j++) { const l = level[j], c = cells[order[j]], s = c[6+l*2], e = s+c[7+l*2]; if (l && l === was && s >= hi && s-hi < 4000) { hi = e; continue; } if (hi > lo) run(lo, hi); lo = s; hi = e; was = l; } if (hi > lo) run(lo, hi); } };
}
