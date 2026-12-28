// Turns the packed district (instances) into vertices. One vertex is 32 bytes:
// position 3f | normal xyz + openness, 4 x i8 | uv, 2 x i16 | light map uv, 2 x u16 | colour rgb + material, 4 x u8 | owner, light: 2 x u16
// owner: lamp id + 1 for glowing parts, block id for windows. light: chart id, or row id when the material has its top bit set.
export const PANE = 20, BLADE = 21, BOARD = 22, GLOW = 23, SHOP = 24, GLOWP = 25, TICK = 26, WALL = 15, TILES = 5, BED = 12, WOOD = 8+128, ROWLIT = 128;
// What the light version of a front keeps besides one pane: dark parts [x0, y0, x1, y1, material, r, g, b] lying on the wall, and panes that must not melt into one
const FRONT = { shop_b: { dark: [-1.3, 0, -.25, 2.6, 8, 53, 38, 30], panes: [[-1.12, 1.15, -.43, 2.35], [.15, .8, 1.3, 2.6]] }, shop_shut: { dark: [-1.36, 0, 1.36, 3, 7, 63, 71, 71] }, louvre: { dark: [-1.65, .25, 1.65, 3.15, 7, 42, 46, 48] } };
export class Stamp {
  constructor(verts = 60000, idx = 120000) { this.f = new Float32Array(verts*8); this.bind(); this.ix = [new Uint32Array(idx), new Uint32Array(idx >> 1)]; this.reset(); }
  bind() { const b = this.f.buffer; this.i8 = new Int8Array(b); this.u8 = new Uint8Array(b); this.i16 = new Int16Array(b); this.u16 = new Uint16Array(b); }
  reset() { this.n = 0; this.k = [0, 0]; this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; }
  room(v, t) { if ((this.n+v)*8 > this.f.length) { const g = new Float32Array(Math.max(this.f.length*2, (this.n+v)*8)); g.set(this.f); this.f = g; this.bind(); } for (let s = 0; s < 2; s++) if (this.k[s]+t*3 > this.ix[s].length) { const g = new Uint32Array(Math.max(this.ix[s].length*2, this.k[s]+t*3)); g.set(this.ix[s]); this.ix[s] = g; } }
  vert(x, y, z, nx, ny, nz, ao, u, v, us, lu, lv, r, g, b, mat, owner, light) {
    const n = this.n++, f = n*8, o = n*32, h = n*16; this.f[f] = x; this.f[f+1] = y; this.f[f+2] = z; this.i8[o+12] = nx*127; this.i8[o+13] = ny*127; this.i8[o+14] = nz*127; this.i8[o+15] = ao*127; this.i16[h+8] = u*us; this.i16[h+9] = v*us; this.u16[h+10] = lu; this.u16[h+11] = lv; this.u8[o+24] = r; this.u8[o+25] = g; this.u8[o+26] = b; this.u8[o+27] = mat; this.u16[h+14] = owner; this.u16[h+15] = light;
    const l = this.lo, q = this.hi; if (x < l[0]) l[0] = x; if (y < l[1]) l[1] = y; if (z < l[2]) l[2] = z; if (x > q[0]) q[0] = x; if (y > q[1]) q[1] = y; if (z > q[2]) q[2] = z;
  }
  // vert() without handing over decimal numbers: position, normal, openness, uv and light map uv wait in V, everything else is a whole number
  point(us, r, g, b, mat, owner, light) {
    const n = this.n++, f = n*8, o = n*32, h = n*16, F = this.f, I = this.i8, U = this.u8, W = this.u16, x = V[0], y = V[1], z = V[2]; F[f] = x; F[f+1] = y; F[f+2] = z; I[o+12] = V[3]*127; I[o+13] = V[4]*127; I[o+14] = V[5]*127; I[o+15] = V[6]*127; this.i16[h+8] = V[7]*us; this.i16[h+9] = V[8]*us; W[h+10] = V[9]; W[h+11] = V[10]; U[o+24] = r; U[o+25] = g; U[o+26] = b; U[o+27] = mat; W[h+14] = owner; W[h+15] = light;
    const l = this.lo, q = this.hi; if (x < l[0]) l[0] = x; if (y < l[1]) l[1] = y; if (z < l[2]) l[2] = z; if (x > q[0]) q[0] = x; if (y > q[1]) q[1] = y; if (z > q[2]) q[2] = z;
  }
  quad(a) { const s = this.ix[0], k = this.k[0]; s[k] = a; s[k+1] = a+1; s[k+2] = a+2; s[k+3] = a; s[k+4] = a+2; s[k+5] = a+3; this.k[0] = k+6; }
  glass(a) { const s = this.ix[1], k = this.k[1]; s[k] = a; s[k+1] = a+1; s[k+2] = a+2; s[k+3] = a; s[k+4] = a+2; s[k+5] = a+3; this.k[1] = k+6; }
}
const LO = new Float64Array(3), HI = new Float64Array(3), AT = new Float64Array(3), V = new Float64Array(12);
const cl = x => x < 0 ? 0 : x > 255 ? 255 : x;
export function createStamper(C, verts, idx) {
  const H = C.header, A = C.arrays, [AW, AH] = H.atlas, S = new Stamp(verts, idx), kitF = new Float32Array(A.kitV.buffer, A.kitV.byteOffset, A.kitV.length/4), kitI = new Int8Array(A.kitV.buffer, A.kitV.byteOffset, A.kitV.length), kitB = A.kitV, kitT = A.kitT, kit = H.kit, front = H.kitNames.map(n => FRONT[n] ?? null), LU = 65535/AW, LV = 65535/AH, MAX = A.panel.length/2;
  // stamp one model. f: origin, cos, sin and scale. light: chart (with its wall frame) or a run of rows along x
  function model(id, x, y, z, c, s, sx, sy, sz, tr, tg, tb, wallMat, owner, seed, chart, fu, fv, row, rows, art) {
    // whole numbers, said out loud: where a value of unknown kind meets a computed one, V8 makes an object of every result
    tr |= 0; tg |= 0; tb |= 0; wallMat |= 0; seed |= 0; chart |= 0; row |= 0; rows |= 0; art |= 0; const K = kit[id], v0 = K[0]|0, nv = K[1]|0, t0 = K[2]|0, nt = K[3]|0, base = S.n|0; S.room(nv, nt); const F32 = S.f, I8 = S.i8, U8 = S.u8, I16 = S.i16, U16 = S.u16, block = owner.block|0, lamp = (owner.lamp|0)+1, lo = S.lo, hi = S.hi; let at = base, x0 = lo[0], y0 = lo[1], z0 = lo[2], x1 = hi[0], y1 = hi[1], z1 = hi[2]; let ku = 0, kv = 0, ox = 0, oy = 0, mw = 0, mh = 0; if (chart >= 0) { const q = chart*4, p = chart*14; ku = A.chartAt[q+2]/A.chart[p+12]; kv = A.chartAt[q+3]/A.chart[p+13]; ox = A.chartAt[q]; oy = A.chartAt[q+1]; mw = A.chartAt[q+2]; mh = A.chartAt[q+3]; }
    const ix = 1/sx, iy = 1/sy, iz = 1/sz;
    for (let i = v0; i < v0+nv; i++) {
      const f = i*8, o = i*32, px = kitF[f]*sx, py = kitF[f+1]*sy, pz = kitF[f+2]*sz; let nx = kitI[o+12]*ix, ny = kitI[o+13]*iy, nz = kitI[o+14]*iz; const l = 1/(Math.sqrt(nx*nx+ny*ny+nz*nz) || 1); nx *= l; ny *= l; nz *= l;
      let mat = kitB[o+24], u = kitF[f+4], v = kitF[f+5], r, g, b, own = 0, us = 32767; const t = kitB[o+28];
      if (mat === PANE || mat === SHOP) { r = seed; g = kitB[o+15]*.97; b = art; own = block; us = 8191; }
      else if (mat >= BLADE) { r = tr; g = tg; b = tb; own = lamp; if (mat === BLADE) { u = ((art%12)*170+4+u*162)/2048; v = ((art/12|0)*680+4+(1-v)*672)/2048; } else if (mat === BOARD || mat === TICK) { u = ((art%4)*512+3+u*506)/2048; v = (1360+(art/4|0)*114+3+(1-v)*108)/2048; } else if (mat === GLOW) { r = cl(kitB[o+25]*tr/127); g = cl(kitB[o+26]*tg/127); b = cl(kitB[o+27]*tb/127); } }
      else { if (mat === WALL) mat = wallMat; const q = t ? (chart >= 0 ? 1 : .63)/127 : 2; r = cl(kitB[o+25]*(t ? tr*q : q)); g = cl(kitB[o+26]*(t ? tg*q : q)); b = cl(kitB[o+27]*(t ? tb*q : q)); if (!t) { r = cl(r*.63); g = cl(g*.63); b = cl(b*.63); } }
      let lu = 0, lv = 0, light = chart; if (chart >= 0) { const a = Math.min(mw, Math.max(0, (fu+px)*ku)), d = Math.min(mh, Math.max(0, (fv+py)*kv)); lu = (ox+a)*LU; lv = (oy+d)*LV; } else { mat += ROWLIT; light = row+(rows > 1 ? Math.min(rows-1, Math.max(0, Math.round((kitF[f]*.999+.5)*(rows-1)))) : 0); }
      // the same as S.vert, written out: handing over 18 numbers made 288 bytes of garbage for every vertex
      const X = x+px*c+pz*s, Y = y+py, Z = z-px*s+pz*c, e = at*8, w = at*32, h = at*16; at++;
      F32[e] = X; F32[e+1] = Y; F32[e+2] = Z; I8[w+12] = (nx*c+nz*s)*127; I8[w+13] = ny*127; I8[w+14] = (-nx*s+nz*c)*127; I8[w+15] = kitB[o+15]/255*127; I16[h+8] = u*us; I16[h+9] = v*us; U16[h+10] = lu; U16[h+11] = lv; U8[w+24] = r; U8[w+25] = g; U8[w+26] = b; U8[w+27] = mat; U16[h+14] = own; U16[h+15] = light;
      if (X < x0) x0 = X; if (Y < y0) y0 = Y; if (Z < z0) z0 = Z; if (X > x1) x1 = X; if (Y > y1) y1 = Y; if (Z > z1) z1 = Z;
    }
    S.n = at; lo[0] = x0; lo[1] = y0; lo[2] = z0; hi[0] = x1; hi[1] = y1; hi[2] = z1;
    const solid = S.ix[0], glass = S.ix[1]; let k0 = S.k[0], k1 = S.k[1]; for (let i = t0; i < t0+nt*3; i += 3) { if (kitB[(v0+kitT[i])*32+24] >= PANE) { glass[k1] = base+kitT[i]; glass[k1+1] = base+kitT[i+1]; glass[k1+2] = base+kitT[i+2]; k1 += 3; } else { solid[k0] = base+kitT[i]; solid[k0+1] = base+kitT[i+1]; solid[k0+2] = base+kitT[i+2]; k0 += 3; } } S.k[0] = k0; S.k[1] = k1;
  }
  const own = { block: 0, lamp: -1 };
  const quads = i => { const k = A.quad[i], p = k*14, D = A.chart, q = k*4, L = i*4; if (A.quadLook[L] === BED && D[p+10] > .5) return; S.room(4, 2); const b = S.n, x0 = A.chartAt[q]*LU, y0 = A.chartAt[q+1]*LV, x1 = (A.chartAt[q]+A.chartAt[q+2])*LU, y1 = (A.chartAt[q+1]+A.chartAt[q+3])*LV, U = D[p+12], V = D[p+13];
    for (let e = 0; e < 4; e++) { const u = e === 1 || e === 2 ? U : 0, v = e > 1 ? V : 0; S.vert(D[p]+D[p+3]*u+D[p+6]*v, D[p+1]+D[p+4]*u+D[p+7]*v, D[p+2]+D[p+5]*u+D[p+8]*v, D[p+9], D[p+10], D[p+11], 1, u, v, 256, u ? x1 : x0, v ? y1 : y0, A.quadLook[L+1], A.quadLook[L+2], A.quadLook[L+3], A.quadLook[L], 0, k); } S.quad(b); };
  // a facade: every bay and floor in full, or one flat wall with panes for the distance
  function facade(i, near, from = 0, to = 1e9) {
    const o = i*6, a = i*4, L = i*8, F = A.facade, x = F[o], y = F[o+1], z = F[o+2], c = Math.cos(F[o+3]), s = Math.sin(F[o+3]), w = F[o+4], h = F[o+5], off = A.facadeAt[a], chart = A.facadeAt[a+1], bays = A.facadeAt[a+2], fl = A.facadeAt[a+3], ground = A.facadeLook[L+2], tr = A.facadeLook[L+4], tg = A.facadeLook[L+5], tb = A.facadeLook[L+6], wall = A.facadeLook[L], bw = w/bays, sty = A.facadeLook[L+3]; own.block = A.facadeLook[L+1]; own.lamp = -1;
    if (!near) { S.room(4+4*bays*fl, 2+2*bays*fl); const b = S.n, q = chart*4, x0 = A.chartAt[q]*LU, y0 = A.chartAt[q+1]*LV, x1 = (A.chartAt[q]+A.chartAt[q+2])*LU, y1 = (A.chartAt[q+1]+A.chartAt[q+3])*LV; for (let e = 0; e < 4; e++) { const u = e === 1 || e === 2 ? w/2 : -w/2, v = e > 1 ? h : 0; S.vert(x+u*c, y+v, z-u*s, s, 0, c, 1, u, v, 256, u > 0 ? x1 : x0, v ? y1 : y0, tr, tg, tb, wall, 0, chart); } S.quad(b); }
    for (let f = 0; f < fl; f++) { const y0 = f === 0 ? 0 : ground ? 4.4+(f-1)*3.4 : f*3.4, fh = f === 0 && ground ? 4.4 : 3.4;
      for (let k = 0; k < bays; k++) { const n = f*bays+k; if (n < from) continue; if (n >= to) return n; const p = (off+n)*2, id = A.panel[p]; if (id === 255) continue; const cx = -w/2+(k+.5)*bw, seed = A.panel[p+1];
        if (near) model(id, x+cx*c, y+y0, z-cx*s, c, s, bw/3.3, 1, 1, tr, tg, tb, wall, own, seed, chart, w/2+cx, y0, 0, 0, sty*16+(f === 0 && ground ? 8 : 0));
        else { const o = front[id], d = o?.dark; if (d) { S.room(4, 2); const b = S.n, q = chart*4, p = chart*14; for (let e = 0; e < 4; e++) { const lx = e === 1 || e === 2 ? d[2] : d[0], ly = e > 1 ? d[3] : d[1], X = cx+lx*bw/3.3; S.vert(x+X*c+.04*s, y+y0+ly, z-X*s+.04*c, s, 0, c, .8, lx, ly, 256, (A.chartAt[q]+Math.min(1, Math.max(0, (X+w/2)/A.chart[p+12]))*A.chartAt[q+2])*LU, (A.chartAt[q+1]+Math.min(1, (y0+ly)/A.chart[p+13])*A.chartAt[q+3])*LV, d[5]*1.26, d[6]*1.26, d[7]*1.26, d[4], 0, chart); } S.quad(b); }
          const out = d ? .08 : .04, many = o?.panes, one = kit[id][4]; if (!many && !one) continue; for (let j = 0; j < (many ? many.length : 1); j++) { const g = many ? many[j] : one; S.room(4, 2); const b = S.n, m = kit[id][5]; for (let e = 0; e < 4; e++) { const lx = e === 1 || e === 2 ? g[2] : g[0], ly = e > 1 ? g[3] : g[1], X = cx+lx*bw/3.3; S.vert(x+X*c+out*s, y+y0+ly, z-X*s+out*c, s, 0, c, 1, lx/3.3+.5, ly/fh, 8191, 0, 0, seed, 255, sty*16+(f === 0 && ground ? 8 : 0), m, own.block, chart); } S.glass(b); } } } }
    return -1;
  }
  // a bar: a box lit by rows along its longest side. Roof courses get a slope, big stone trims get a cap
  function bar(i, near) {
    const q = i*4, B = C.solid.boxes[A.bar[q]], base = A.bar[q+1], n = A.bar[q+2], ax = A.bar[q+3], L = i*8, mat = A.barLook[L]+ROWLIT, side = A.barLook[L+1], course = A.barLook[L+2], r = A.barLook[L+4], g = A.barLook[L+5], b = A.barLook[L+6], [hx, hy, hz] = B.h, two = side !== 255, c = B.cos, s = B.sin;
    const P = (x, y, z, nx, ny, nz, u, v, ao, M = mat, R = r, GG = g, BB = b) => { const e = ax === 0 ? x/hx : ax === 1 ? y/hy : z/hz, k = Math.min(n, Math.max(0, Math.round((e*.5+.5)*n))), w = side === 0 ? x > 0 : z > 0, row = base+(two ? k*2+(w ? 1 : 0) : k); S.vert(B.c[0]+x*c+z*s, B.c[1]+y, B.c[2]-x*s+z*c, nx*c+nz*s, ny, -nx*s+nz*c, ao, u, v, 256, 0, 0, R, GG, BB, M, 0, row); };
    // P for a corner of a sub-box: the place is in AT, the normal is one of the axes
    const Bx = B.c[0], By = B.c[1], Bz = B.c[2], corner = (nx, ny, nz, low) => { const x = AT[0], y = AT[1], z = AT[2], e = ax === 0 ? x/hx : ax === 1 ? y/hy : z/hz, k = Math.min(n, Math.max(0, Math.round((e*.5+.5)*n))), w = side === 0 ? x > 0 : z > 0; V[0] = Bx+x*c+z*s; V[1] = By+y; V[2] = Bz-x*s+z*c; V[3] = nx*c+nz*s; V[4] = ny; V[5] = -nx*s+nz*c; V[6] = low ? .55 : 1; V[7] = x; V[8] = z; V[9] = V[10] = 0; S.point(256, r, g, b, mat, 0, base+(two ? k*2+(w ? 1 : 0) : k)); };
    // one face of a sub-box, cut along the long axis
    const box = (x0, y0, z0, x1, y1, z1, skipBottom) => { LO[0] = x0; LO[1] = y0; LO[2] = z0; HI[0] = x1; HI[1] = y1; HI[2] = z1; const seg = near ? n : Math.max(1, n >> 3);
      for (let f = 0; f < 6; f++) { const a = f >> 1, sg = f&1 ? -1 : 1; if (f === 3 && skipBottom) continue; const nx = a === 0 ? sg : 0, ny = a === 1 ? sg : 0, nz = a === 2 ? sg : 0; let u = (a+1)%3, v = (a+2)%3; const m = ax === u || ax === v ? seg : 1; if (ax === v) { const t = u; u = v; v = t; }
        const flip = ((u+1)%3 === v) === (sg > 0), u0 = LO[u], du = HI[u]-u0; S.room(4*m, 2*m); AT[a] = sg > 0 ? HI[a] : LO[a];
        for (let k = 0; k < m; k++) { const st = S.n, a0 = u0+du*k/m, a1 = k === m-1 ? HI[u] : u0+du*(k+1)/m;
          for (let e = 0; e < 4; e++) { AT[u] = (flip ? e === 1 || e === 2 : e > 1) ? a1 : a0; AT[v] = (flip ? e > 1 : e === 1 || e === 2) ? HI[v] : LO[v]; corner(nx, ny, nz, f === 3); } S.quad(st); } } };
    if (course) { const d = Math.min(1.35, hz), yo = hy-.17, yi = hy+.06, m = near ? n : Math.max(1, n >> 3), sl = .985, sn = .17;
      for (const e of [1, -1]) for (let k = 0; k < m; k++) { S.room(8, 4); const a = -hx+2*hx*k/m, t = -hx+2*hx*(k+1)/m, x0 = e > 0 ? a : t, x1 = e > 0 ? t : a; let st = S.n; P(x0, yo, e*hz, 0, sl, e*sn, x0, 0, .85); P(x1, yo, e*hz, 0, sl, e*sn, x1, 0, .85); P(x1, yi, e*(hz-d), 0, sl, e*sn, x1, d, .62); P(x0, yi, e*(hz-d), 0, sl, e*sn, x0, d, .62); S.quad(st); st = S.n; P(x0, -hy, e*hz, 0, 0, e, x0, -.3, .5); P(x1, -hy, e*hz, 0, 0, e, x1, -.3, .5); P(x1, yo, e*hz, 0, 0, e, x1, 0, 1); P(x0, yo, e*hz, 0, 0, e, x0, 0, 1); S.quad(st); }
      { const w = Math.min(hx, hz) > .4 ? 1 : 0; for (let k = 0; w && k < m; k++) { S.room(4, 2); const a = -hx+2*hx*k/m, t = -hx+2*hx*(k+1)/m, st = S.n; P(a, -hy, -hz, 0, -1, 0, a, -hz, .5, WOOD, 118, 92, 70); P(t, -hy, -hz, 0, -1, 0, t, -hz, .5, WOOD, 118, 92, 70); P(t, -hy, hz, 0, -1, 0, t, hz, .5, WOOD, 118, 92, 70); P(a, -hy, hz, 0, -1, 0, a, hz, .5, WOOD, 118, 92, 70); S.quad(st); } }
      for (const e of [1, -1]) { S.room(4, 2); const st = S.n; P(e*hx, -hy, e*hz, e, 0, 0, hz, 0, .8); P(e*hx, -hy, -e*hz, e, 0, 0, -hz, 0, .8); P(e*hx, yo, -e*hz, e, 0, 0, -hz, .3, 1); P(e*hx, yo, e*hz, e, 0, 0, hz, .3, 1); S.quad(st); } return; }
    if (near && B.kind === 'ledge' && hy > .33 && (mat&127) === 11 && Math.min(hx, hz) > .13) { const i = Math.min(.07, Math.min(hx, hz)*.3), ix = hx > hz ? 0 : i, iz = hx > hz ? i : 0, cap = Math.min(.17, hy*.4); box(-hx+ix, -hy, -hz+iz, hx-ix, hy-cap, hz-iz, 0); box(-hx, hy-cap, -hz, hx, hy, hz, 0); if (hy > .5) box(-hx+ix*.4, -hy+.28, -hz+iz*.4, hx-ix*.4, -hy+.42, hz-iz*.4, 0); return; }
    box(-hx, -hy, -hz, hx, hy, hz, B.kind === 'street' || !near && By-hy < (Bz < -50 ? 1 : Bz < 70 ? 8 : 15));       // the light version has no underside where nobody can stand below
  }
  const prop = (i, near) => { const o = i*7, q = i*4, L = i*8, D = A.prop, id = near ? A.propAt[q] : A.propLook[L+3]; if (id === 255) return; own.block = A.propLook[L]; own.lamp = A.propAt[q+3] === 65535 ? -1 : A.propAt[q+3]; model(id, D[o], D[o+1], D[o+2], Math.cos(D[o+3]), Math.sin(D[o+3]), D[o+4], D[o+5], D[o+6], A.propLook[L+4], A.propLook[L+5], A.propLook[L+6], 0, own, A.propLook[L+1], -1, 0, 0, A.propAt[q+1], A.propAt[q+2], A.propLook[L+2]); };
  return { S, quads, facade, bar, prop, MAX };
}
