// What of the ward can be seen from where. Writes assets/city/seen.bin: for every cell of 17.5 m in which the eye stands and every layer of every cell
// (src/city/parts.js) the lowest eye height from which any of it shows above the houses. Run it again after every change of the layout:
//   node tools/city_seen.mjs [game folder] [out file]       needs a C compiler (cc), about a minute and a half of processor time, on three cores
// How: houses and terraces are solid from the ground up, so along one line of sight only the steepest edge so far counts. Everything is rounded to the
// side of "seen": houses are up to a metre smaller than they are, things a little bigger. Bridges, decks and trees hide nothing.
import fs from 'fs'; import zlib from 'zlib'; import { pathToFileURL } from 'url'; import path from 'path'; import { execFileSync } from 'child_process'; import os from 'os';
const GAME = path.resolve(process.argv[2] ?? '.'), OUT = process.argv[3] ?? GAME+'/assets/city/seen.bin', at = f => import(pathToFileURL(GAME+'/src/'+f)), t0 = Date.now();
const { Solid } = await at('engine/solid.js'), { createStamper } = await at('city/stamp.js'), { CELL, ORG, N, LAYERS, EYES, cutUp } = await at('city/parts.js');
const H = JSON.parse(fs.readFileSync(GAME+'/assets/city/ward.json')), raw = fs.readFileSync(GAME+'/assets/city/ward.bin'), bin = raw.buffer.slice(raw.byteOffset, raw.byteOffset+raw.length), T = { f4: Float32Array, u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array }, A = {};
for (const k in H.arrays) { const [o, n, t, w] = H.arrays[k]; A[k] = new T[t](bin, o, n); A[k].width = w; }
const solid = new Solid(), B = A.solid, K = A.solidKind; for (let i = 0; i < B.length/7; i++) { const o = i*7; solid.add({ c: [B[o], B[o+1], B[o+2]], h: [B[o+3], B[o+4], B[o+5]], yaw: B[o+6], kind: H.kinds[K[i*2]], block: -1 }); }
const C = { solid, header: H, arrays: A }, st = createStamper(C), s = st.S, cells = cutUp(C), W = N*CELL, M = Math.round(W);
// ---- how high the solid ground or house stands, at points half a metre apart, then the lowest of the nine points of each square metre
const Q = M*2+1, high = new Float32Array(Q*Q).fill(-7); const walls = solid.boxes.filter(b => b.kind === 'building' || b.kind === 'street').sort((a, b) => (a.c[1]-a.h[1])-(b.c[1]-b.h[1]));
for (const b of walls) { const lo = b.c[1]-b.h[1], hi = b.c[1]+b.h[1], c = Math.cos(b.yaw), n = Math.sin(b.yaw), rx = Math.abs(c)*b.h[0]+Math.abs(n)*b.h[2], rz = Math.abs(n)*b.h[0]+Math.abs(c)*b.h[2], x0 = Math.max(0, Math.ceil((b.c[0]-rx-ORG)*2)), x1 = Math.min(Q-1, Math.floor((b.c[0]+rx-ORG)*2)), z0 = Math.max(0, Math.ceil((b.c[2]-rz-ORG)*2)), z1 = Math.min(Q-1, Math.floor((b.c[2]+rz-ORG)*2));
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const dx = x/2+ORG-b.c[0], dz = z/2+ORG-b.c[2]; if (Math.abs(dx*c-dz*n) > b.h[0]+.01 || Math.abs(dx*n+dz*c) > b.h[2]+.01) continue; const k = z*Q+x; if (lo <= high[k]+.1 && hi > high[k]) high[k] = hi; } }
const wall = new Float32Array(M*M); for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) { let h = 1e9; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) h = Math.min(h, high[(z*2+j)*Q+x*2+i]); wall[z*M+x] = h-.05; }
// ---- which things stand over each square metre, and how high they reach
const lists = Array.from({ length: M*M }, () => null); let top = 0;
for (const c of cells) for (let l = 0; l < LAYERS-1; l++) { const id = c.at*LAYERS+l, it = c.far[l]; for (let k = 0; k < it.length; k += 2) { s.reset(); const t = it[k], i = it[k+1]; t === 0 ? st.quads(i) : t === 1 ? st.facade(i, false) : t === 2 ? st.bar(i, false) : st.prop(i, true); if (!s.n) continue; const y = s.hi[1]+.1; top = Math.max(top, y);
  for (let z = Math.max(0, Math.floor(s.lo[2]-ORG)); z <= Math.min(M-1, Math.floor(s.hi[2]-ORG)); z++) for (let x = Math.max(0, Math.floor(s.lo[0]-ORG)); x <= Math.min(M-1, Math.floor(s.hi[0]-ORG)); x++) { const m = lists[z*M+x] ??= new Map(); if (!(m.get(id) >= y)) m.set(id, y); } } }
const start = new Uint32Array(M*M+1); let n = 0; for (let i = 0; i < M*M; i++) { start[i] = n; n += lists[i]?.size ?? 0; } start[M*M] = n; const who = new Uint16Array(n), tall = new Float32Array(n), peak = new Float32Array(M*M).fill(-99); n = 0; for (let i = 0; i < M*M; i++) if (lists[i]) for (const [id, y] of [...lists[i]].sort((a, b) => b[1]-a[1])) { who[n] = id; tall[n++] = y; if (y > peak[i]) peak[i] = y; } lists.length = 0;
console.log(`${M} x ${M} m, ${walls.length} houses and terraces, ${n} entries, highest ${top.toFixed(1)} m, ${((Date.now()-t0)/1000).toFixed(1)} s`);
// ---- lines of sight, for all eye heights at once
const PER = 4, AZ = 600, TH = N*N*LAYERS, C_ = String.raw`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define E ${EYES.length}
static const float Y[E] = {${EYES.map(e => e.toFixed(2)+'f').join(',')}};
int main(int c, char **v) { enum { M = ${M}, N = ${N}, L = ${LAYERS}, TH = N*N*L, PER = ${PER}, S = N*PER+1, AZ = ${AZ}, Q = 2*M+1 }; const float CELL = ${CELL}f, top = ${top.toFixed(3)}f; FILE *f = fopen(v[1], "rb"); unsigned n; if (!f || fread(&n, 4, 1, f) != 1) return 1;
 float *high = malloc(4*Q*Q), *wall = malloc(4*M*M), *tall = malloc(4*n); unsigned *start = malloc(4*(M*M+1)); unsigned short *who = malloc(2*n); size_t g = fread(high, 4, Q*Q, f)+fread(wall, 4, M*M, f)+fread(start, 4, M*M+1, f)+fread(tall, 4, n, f)+fread(who, 2, n, f); if (g != (size_t)Q*Q+M*M*2+1+2*(size_t)n) return 2; fclose(f);
 unsigned char *out = malloc(N*N+N*N*TH), *first = out, *seen = out+N*N; memset(out, E, N*N+N*N*TH);
 _Pragma("omp parallel for schedule(dynamic)") for (int j = 0; j < S; j++) { if (j%16 == 0) { fprintf(stderr, "row %d of %d\n", j, S); } unsigned char low[TH]; for (int i = 0; i < S; i++) { float px = fminf(M-.01f, i*CELL/PER+.013f), pz = fminf(M-.01f, j*CELL/PER+.017f), h = high[(int)lroundf(pz*2)*Q+(int)lroundf(px*2)]; int good = 0; for (int b = 0; b < E; b++) if (Y[b] >= h) good |= 1<<b; if (!good) continue; memset(low, E, TH);
  for (int a = 0; a < AZ; a++) { float w = (a+((i*7+j*13)%10)/10.f)/AZ*6.2831853f, dx = sinf(w)+1e-6f, dz = cosf(w)+1e-6f, ix = fabsf(1/dx), iz = fabsf(1/dz), d = 0; int x = px, z = pz, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, on = good; float tx = (dx > 0 ? x+1-px : px-x)*ix, tz = (dz > 0 ? z+1-pz : pz-z)*iz, best[E]; for (int b = 0; b < E; b++) best[b] = -1e9f;
   while (on && x >= 0 && z >= 0 && x < M && z < M) { int k = z*M+x; float e = tx < tz ? tx : tz, in = 1/(d < .3f ? .3f : d), fa = 1/(e < .3f ? .3f : e);
    for (unsigned q = start[k]; q < start[k+1]; q++) { float t = tall[q]; int m = 0; for (int b = 0; b < E; b++) { float p = t-Y[b], s = p*(p > 0 ? in : fa); m |= (s > best[b])<<b; } m &= on; if (!m) break; int b = __builtin_ctz(m); if (b < low[who[q]]) low[who[q]] = b; }
    float W = wall[k]; for (int b = 0; b < E; b++) { float p = W-Y[b], s = p*(p > 0 ? fa : in); if (s > best[b]) best[b] = s; } for (int b = 0; b < E; b++) if (best[b]*d > top-Y[b]) on &= ~(1<<b);
    d = e; if (tx < tz) { tx += ix; x += sx; } else { tz += iz; z += sz; } } }
  int f0 = __builtin_ctz(good); _Pragma("omp critical") for (int u = (i-1)/PER; u <= i/PER; u++) for (int t = (j-1)/PER; t <= j/PER; t++) if (u >= 0 && t >= 0 && u < N && t < N) { int o = t*N+u; if (f0 < first[o]) first[o] = f0; unsigned char *r = seen+(size_t)o*TH; for (int q = 0; q < TH; q++) if (low[q] < r[q]) r[q] = low[q]; } } }
 f = fopen(v[2], "wb"); fwrite(out, 1, N*N+N*N*TH, f); fclose(f); return 0; }`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'city_seen_')); fs.writeFileSync(tmp+'/a.c', C_); fs.writeFileSync(tmp+'/in', Buffer.concat([new Uint32Array([n]), high, wall, start, tall, who].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))));
execFileSync('cc', ['-O3', '-fopenmp', '-march=native', '-ffast-math', '-o', tmp+'/a', tmp+'/a.c', '-lm'], { stdio: 'inherit' }); execFileSync(tmp+'/a', [tmp+'/in', tmp+'/out'], { stdio: 'inherit', env: { ...process.env, OMP_NUM_THREADS: '3' } }); const all = fs.readFileSync(tmp+'/out'); fs.rmSync(tmp, { recursive: true });
// half a byte each: first the lowest useful step of every eye cell, then the table
const out = new Uint8Array(all.length/2); for (let i = 0; i < out.length; i++) out[i] = all[i*2] | all[i*2+1] << 4;
const z = zlib.deflateRawSync(out, { level: 9 }); fs.writeFileSync(OUT, z); const share = EYES.map((_, b) => { let a = 0, m = 0; for (let o = 0; o < N*N; o++) if (all[o] <= b) for (let q = 0; q < TH; q++) { if (q%LAYERS === 3 || !cells[q/LAYERS|0].far[q%LAYERS].length) continue; m++; if (all[N*N+o*TH+q] <= b) a++; } return (a/m*100).toFixed(1); }); console.log(`${OUT}: ${(z.length/1024).toFixed(0)} kB, share seen from each height in %: ${share.join(' ')}, ${((Date.now()-t0)/1000).toFixed(0)} s`);
