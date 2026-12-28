// The city's baked light at any point in the air, plus quick line-of-sight tests against the parts of the city that stop light.
// Reads W.city.arrays.probes (20 bytes a point, written by tools/city_scene.py) and header.probeGrid. Works without them: sample() then returns false.
// sample(x, y, z, S) fills S with 13 numbers: sky colour (0-2) and its lean (3-5), lamp colour (6-8) and its lean (9-11), moon (12).
// The lamp part follows the live power of the block that sent it, so a drained block goes dark on people as well as on walls.
export const SAMPLE = 13;
const curve = top => Float32Array.from({ length: 256 }, (_, i) => (i/255)**2.2*top), SKY = curve(2.4), LAMP = curve(8);   // the same tops as pack() in city_scene.py
const CELL = 8, OFF = 256, N = 64;
export const stopsLight = b => !b.moving && b.kind !== 'sign' && b.kind !== 'rail' && !(b.kind === 'post' && Math.min(b.h[0], b.h[2]) < .2);
export function createProbes(city) {
  const A = city.arrays?.probes, H = city.header?.probeGrid, blocks = city.blocks, w = new Float32Array(8), at = new Int32Array(8), P = { ready: !!(A && H) };
  // ---- boxes that stop light, as flat numbers in a grid of cells: no objects are made while the game runs
  const list = city.solid.boxes.filter(stopsLight), B = new Float32Array(list.length*8), seen = new Uint32Array(list.length), cells = Array.from({ length: N*N }, () => []); let stamp = 0;
  const cell = v => Math.max(0, Math.min(N-1, Math.floor((v+OFF)/CELL)));
  list.forEach((b, i) => { B.set([b.c[0], b.c[1], b.c[2], b.h[0], b.h[1], b.h[2], b.cos, b.sin], i*8); for (let x = cell(b.c[0]-b.ex); x <= cell(b.c[0]+b.ex); x++) for (let z = cell(b.c[2]-b.ez); z <= cell(b.c[2]+b.ez); z++) cells[x*N+z].push(i); });
  const first = new Uint32Array(N*N+1); for (let i = 0; i < N*N; i++) first[i+1] = first[i]+cells[i].length; const items = new Uint16Array(first[N*N]); cells.forEach((c, i) => items.set(c, first[i]));
  // is anything between a and b?
  P.blocked = (ax, ay, az, bx, by, bz) => {
    const dx = bx-ax, dy = by-ay, dz = bz-az; let x = cell(ax), z = cell(az); const ex = cell(bx), ez = cell(bz), sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = dx || 1e-9, qz = dz || 1e-9, ux = Math.abs(CELL/qx), uz = Math.abs(CELL/qz);
    let tx = Math.abs(((x+(sx > 0 ? 1 : 0))*CELL-OFF-ax)/qx), tz = Math.abs(((z+(sz > 0 ? 1 : 0))*CELL-OFF-az)/qz); if (++stamp > 4e9) { stamp = 1; seen.fill(0); }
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
  if (!P.ready) { P.sample = () => false; return P; }
  const { x0, z0, step, nx, nz, y: Y } = H, ny = Y.length;
  P.sample = (x, y, z, S, see = true) => {
    const gx = Math.max(0, Math.min(nx-1.001, (x-x0)/step)), gz = Math.max(0, Math.min(nz-1.001, (z-z0)/step)), ix = gx|0, iz = gz|0, fx = gx-ix, fz = gz-iz; let iy = 0; while (iy < ny-2 && y > Y[iy+1]) iy++; const fy = Math.max(0, Math.min(1, (y-Y[iy])/(Y[iy+1]-Y[iy]))); let sum = 0;
    // a corner behind a wall says nothing about this side of it
    for (let pass = see ? 0 : 1; pass < 2 && sum < .02; pass++) { sum = 0; for (let i = 0; i < 8; i++) { const a = i&1, b = i>>1&1, c = i>>2, k = (a ? fx : 1-fx)*(b ? fz : 1-fz)*(c ? fy : 1-fy); at[i] = ((iy+c)*nz+iz+b)*nx+ix+a; const v = k > .004 ? k : 0; w[i] = v && !pass && P.blocked(x, y, z, x0+(ix+a)*step, Y[iy+c], z0+(iz+b)*step) ? 0 : v; sum += w[i]; } }
    for (let i = 0; i < SAMPLE; i++) S[i] = 0; let sl = 0, ll = 0;
    for (let i = 0; i < 8; i++) { const k = w[i]/sum; if (!k) continue; const o = at[i]*20, r = SKY[A[o]], g = SKY[A[o+1]], b = SKY[A[o+2]], l = (r+g+b)*k; S[0] += r*k; S[1] += g*k; S[2] += b*k; S[3] += (A[o+4]/127.5-1)*l; S[4] += (A[o+5]/127.5-1)*l; S[5] += (A[o+6]/127.5-1)*l; sl += l; S[12] += A[o+3]/255*k;
      const pa = (blocks[A[o+11]]?.power ?? 1)*k, pb = (blocks[A[o+15]]?.power ?? 1)*k, R = LAMP[A[o+8]]*pa+LAMP[A[o+12]]*pb, F = LAMP[A[o+9]]*pa+LAMP[A[o+13]]*pb, E = LAMP[A[o+10]]*pa+LAMP[A[o+14]]*pb, m = R+F+E; S[6] += R; S[7] += F; S[8] += E; S[9] += (A[o+16]/127.5-1)*m; S[10] += (A[o+17]/127.5-1)*m; S[11] += (A[o+18]/127.5-1)*m; ll += m; }
    sl = sl > 1e-7 ? 1/sl : 0; ll = ll > 1e-7 ? 1/ll : 0; S[3] *= sl; S[4] *= sl; S[5] *= sl; S[9] *= ll; S[10] *= ll; S[11] *= ll; return true;
  };
  return P;
}
