// The city's baked light at any point in the air, plus quick line-of-sight tests against the parts of the city that stop light.
// Reads W.city.arrays.probes (20 bytes a point, written by tools/city_scene.py) and header.probeGrid. Works without them: sample() then returns false.
// sample(x, y, z, S) fills S with 13 numbers: sky colour (0-2) and its lean (3-5), lamp colour (6-8) and its lean (9-11), moon (12).
// hit() and sampleAt(S, see) are the same without numbers passed in: they read the place from R (0-2) and, for hit(), the other end of the line from R (3-5). A decimal number handed to a function can cost a small object each time, and these run hundreds of times a frame.
// The lamp part follows the live power of the block that sent it, so a drained block goes dark on people as well as on walls.
export const SAMPLE = 13;
const curve = top => Float32Array.from({ length: 256 }, (_, i) => (i/255)**2.2*top), SKY = curve(2.4), LAMP = curve(8);   // the same tops as pack() in city_scene.py
const CELL = 8, OFF = 256, N = 64;
export const stopsLight = b => !b.moving && b.kind !== 'sign' && b.kind !== 'rail' && !(b.kind === 'post' && Math.min(b.h[0], b.h[2]) < .2);
export function createProbes(city) {
  const A = city.arrays?.probes, H = city.header?.probeGrid, blocks = city.blocks, w = new Float32Array(8), at = new Int32Array(8), R = new Float64Array(6), P = { ready: !!(A && H), R };
  // ---- boxes that stop light, as flat numbers in a grid of cells: no objects are made while the game runs
  const list = city.solid.boxes.filter(stopsLight), B = new Float32Array(list.length*8), seen = new Uint32Array(list.length), cells = Array.from({ length: N*N }, () => []); let stamp = 0;
  const cell = v => Math.max(0, Math.min(N-1, Math.floor((v+OFF)/CELL)));
  list.forEach((b, i) => { B.set([b.c[0], b.c[1], b.c[2], b.h[0], b.h[1], b.h[2], b.cos, b.sin], i*8); for (let x = cell(b.c[0]-b.ex); x <= cell(b.c[0]+b.ex); x++) for (let z = cell(b.c[2]-b.ez); z <= cell(b.c[2]+b.ez); z++) cells[x*N+z].push(i); });
  const first = new Uint32Array(N*N+1); for (let i = 0; i < N*N; i++) first[i+1] = first[i]+cells[i].length; const items = new Uint16Array(first[N*N]); cells.forEach((c, i) => items.set(c, first[i]));
  // is anything between a and b?
  P.blocked = (ax, ay, az, bx, by, bz) => { R[0] = ax; R[1] = ay; R[2] = az; R[3] = bx; R[4] = by; R[5] = bz; return P.hit(); };
  P.hit = () => {
    const ax = R[0], ay = R[1], az = R[2], bx = R[3], by = R[4], bz = R[5], dx = bx-ax, dy = by-ay, dz = bz-az, c0 = (ax+OFF)/CELL, c1 = (az+OFF)/CELL, c2 = (bx+OFF)/CELL, c3 = (bz+OFF)/CELL;
    let x = c0 < 0 ? 0 : c0 >= N-1 ? N-1 : c0|0, z = c1 < 0 ? 0 : c1 >= N-1 ? N-1 : c1|0; const ex = c2 < 0 ? 0 : c2 >= N-1 ? N-1 : c2|0, ez = c3 < 0 ? 0 : c3 >= N-1 ? N-1 : c3|0, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = dx || 1e-9, qz = dz || 1e-9, ux = Math.abs(CELL/qx), uz = Math.abs(CELL/qz);
    let tx = Math.abs(((x+(sx > 0 ? 1 : 0))*CELL-OFF-ax)/qx), tz = Math.abs(((z+(sz > 0 ? 1 : 0))*CELL-OFF-az)/qz); if (++stamp > 1e9) { stamp = 1; seen.fill(0); }
    for (let n = 0; n < 140; n++) {
      for (let k = first[x*N+z], e = first[x*N+z+1]; k < e; k++) { const i = items[k]; if (seen[i] === stamp) continue; seen[i] = stamp; const o = i*8, wx = ax-B[o], wz = az-B[o+2], c = B[o+6], s = B[o+7]; let t0 = 0, t1 = 1;
        let O = ay-B[o+1], D = dy, h = B[o+4]; if (D > -1e-7 && D < 1e-7) { if (O > h || O < -h) continue; } else { const p = (-h-O)/D, q = (h-O)/D; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) continue; }
        O = wx*c-wz*s; D = dx*c-dz*s; h = B[o+3]; if (D > -1e-7 && D < 1e-7) { if (O > h || O < -h) continue; } else { const p = (-h-O)/D, q = (h-O)/D; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) continue; }
        O = wx*s+wz*c; D = dx*s+dz*c; h = B[o+5]; if (D > -1e-7 && D < 1e-7) { if (O > h || O < -h) continue; } else { const p = (-h-O)/D, q = (h-O)/D; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) continue; }
        return true; }
      if (x === ex && z === ez) return false; if (tx < tz) { if (tx > 1) return false; tx += ux; x += sx; } else { if (tz > 1) return false; tz += uz; z += sz; } if (x < 0 || z < 0 || x >= N || z >= N) return false;
    }
    return false;
  };
  if (!P.ready) { P.sample = P.sampleAt = () => false; return P; }
  const { x0, z0, step, nx, nz, y: Y } = H, ny = Y.length;
  P.sample = (x, y, z, S, see = true) => { R[0] = x; R[1] = y; R[2] = z; return P.sampleAt(S, see); };
  P.sampleAt = (S, see) => {
    const x = R[0], y = R[1], z = R[2], gx = Math.max(0, Math.min(nx-1.001, (x-x0)/step)), gz = Math.max(0, Math.min(nz-1.001, (z-z0)/step)), ix = gx|0, iz = gz|0, fx = gx-ix, fz = gz-iz; let iy = 0; while (iy < ny-2 && y > Y[iy+1]) iy++; const fy = Math.max(0, Math.min(1, (y-Y[iy])/(Y[iy+1]-Y[iy]))); let sum = 0;
    // a corner behind a wall says nothing about this side of it
    for (let pass = see ? 0 : 1; pass < 2 && sum < .02; pass++) { sum = 0; for (let i = 0; i < 8; i++) { const a = i&1, b = i>>1&1, c = i>>2, k = (a ? fx : 1-fx)*(b ? fz : 1-fz)*(c ? fy : 1-fy); at[i] = ((iy+c)*nz+iz+b)*nx+ix+a; const v = k > .004 ? k : 0; if (v > 0 && pass === 0) { R[3] = x0+(ix+a)*step; R[4] = Y[iy+c]; R[5] = z0+(iz+b)*step; w[i] = P.hit() ? 0 : v; } else w[i] = v; sum += w[i]; } }
    for (let i = 0; i < SAMPLE; i++) S[i] = 0; let sl = 0, ll = 0, i0 = -1, i1 = -1, p0 = 1, p1 = 1;      // the last two blocks asked for and their power: eight corners mostly ask for the same ones, and each look into a block costs a small object
    for (let i = 0; i < 8; i++) { const k = w[i]/sum; if (!k) continue; const o = at[i]*20, r = SKY[A[o]], g = SKY[A[o+1]], b = SKY[A[o+2]], l = (r+g+b)*k; S[0] += r*k; S[1] += g*k; S[2] += b*k; S[3] += (A[o+4]/127.5-1)*l; S[4] += (A[o+5]/127.5-1)*l; S[5] += (A[o+6]/127.5-1)*l; sl += l; S[12] += A[o+3]/255*k;
      const ia = A[o+11], ib = A[o+15]; if (ia !== i0) { if (ia === i1) { i1 = i0; const t = p0; p0 = p1; p1 = t; } else { i1 = i0; p1 = p0; p0 = blocks[ia]?.power ?? 1; } i0 = ia; } const pa = p0*k; if (ib !== i0) { if (ib !== i1) { i1 = ib; p1 = blocks[ib]?.power ?? 1; } } const pb = (ib === i0 ? p0 : p1)*k, R = LAMP[A[o+8]]*pa+LAMP[A[o+12]]*pb, F = LAMP[A[o+9]]*pa+LAMP[A[o+13]]*pb, E = LAMP[A[o+10]]*pa+LAMP[A[o+14]]*pb, m = R+F+E; S[6] += R; S[7] += F; S[8] += E; S[9] += (A[o+16]/127.5-1)*m; S[10] += (A[o+17]/127.5-1)*m; S[11] += (A[o+18]/127.5-1)*m; ll += m; }
    sl = sl > 1e-7 ? 1/sl : 0; ll = ll > 1e-7 ? 1/ll : 0; S[3] *= sl; S[4] *= sl; S[5] *= sl; S[9] *= ll; S[10] *= ll; S[11] *= ll; return true;
  };
  return P;
}
