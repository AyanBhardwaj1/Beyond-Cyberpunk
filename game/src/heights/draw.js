// Puts the finished shapes on the graphics card and draws them: visible chunks that follow each other in the buffer go out in one call.
import { LIGHT } from '../render/light.js';
import { VS, FS } from './shade.js';
import { rng } from '../engine/math.js';
const ZERO = [0, 0, 0], NEAR = [1e9, 150, 1e9];                                        // how far each index list is drawn: SOLID, FINE, VEIL
export function createDraw(W, mesh) {
  const { G } = W, { gl } = G, prog = [G.program('heights', VS, FS(LIGHT, false)), null], stats = { draws: 0, tris: 0, total: 0, verts: mesh.n, bytes: 0 }; prog[1] = G.program('heights veil', VS, FS(LIGHT, true));
  const sizes = [0, 1, 2].map(l => mesh.chunks.reduce((s, c) => s+c.ix[l].length, 0)), all = new Uint32Array(sizes[0]+sizes[1]+sizes[2]), first = [0, sizes[0], sizes[0]+sizes[1]]; let at = 0;
  for (let l = 0; l < 3; l++) for (const c of mesh.chunks) { (c.run ??= [])[l] = [at, c.ix[l].length]; all.set(c.ix[l], at); at += c.ix[l].length; }
  for (const c of mesh.chunks) c.ix = null; stats.total = all.length/3; stats.bytes = mesh.n*28+all.length*4;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.f.subarray(0, mesh.n*7), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.SHORT, false, 28, 16); gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 28, 24); gl.bindVertexArray(null); mesh.f = null;
  // the city's own noise map if there is one, else a small one made here
  const noise = () => { const n = 64, r = rng(5), d = new Uint8Array(n*n*4); for (let i = 0; i < d.length; i++) d[i] = 90+r()*80; return G.tex(n, n, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, wrap: gl.REPEAT, mips: true, data: d }); }, ripple = W.city.sky?.common?.ripple ?? noise();
  const U = { vp: null, ripple, clock: 0, rainy: .6, cloudy: W.city.sky?.wet?.great ? 0 : 1, shift: ZERO }, One = { shift: ZERO }; // chunks with a shift are moved as a whole: plates of lifts
  // what changes in a frame lives in plain number arrays, so that no frame leaves rubbish behind. box: low and high corner of each chunk, run: where its three lists lie
  const C = mesh.chunks, N = C.length, box = new Float32Array(N*6), run = new Int32Array(N*6), lift = new Uint8Array(N), seen = new Uint8Array(N), dist = new Float32Array(N), P = new Float32Array(24);
  C.forEach((c, i) => { box.set(c.lo, i*6); box.set(c.hi, i*6+3); for (let l = 0; l < 3; l++) { run[i*6+l*2] = c.run[l][0]; run[i*6+l*2+1] = c.run[l][1]; } lift[i] = c.shift ? 1 : 0; });
  const look = (vp, e) => {
    for (let p = 0; p < 6; p++) { const i = p >> 1, s = p&1 ? -1 : 1; P[p*4] = vp[3]+s*vp[i]; P[p*4+1] = vp[7]+s*vp[4+i]; P[p*4+2] = vp[11]+s*vp[8+i]; P[p*4+3] = vp[15]+s*vp[12+i]; }
    const ex = e[0], ey = e[1], ez = e[2]; for (let i = 0; i < N; i++) { const o = i*6, up = lift[i] ? C[i].shift[1] : 0, x0 = box[o], y0 = box[o+1]+up, z0 = box[o+2], x1 = box[o+3], y1 = box[o+4]+up, z1 = box[o+5]; let on = 1; for (let p = 0; p < 24; p += 4) { const x = P[p], y = P[p+1], z = P[p+2]; if (x*(x > 0 ? x1 : x0)+y*(y > 0 ? y1 : y0)+z*(z > 0 ? z1 : z0)+P[p+3] < 0) { on = 0; break; } }
      const x = ex < x0 ? x0-ex : ex > x1 ? ex-x1 : 0, y = ey < y0 ? y0-ey : ey > y1 ? ey-y1 : 0, z = ez < z0 ? z0-ez : ez > z1 ? ez-z1 : 0; seen[i] = on; dist[i] = Math.sqrt(x*x+y*y+z*z); } };
  const go = (a, n) => { gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a*4); stats.draws++; stats.tris += (n/3)|0; };
  // a small gap between two visible chunks is drawn too: cheaper than one more call
  const GAP = 6000, list = l => { let a = 0, n = 0, gap = 0; for (let i = 0; i < N; i++) { const s = run[i*6+l*2], k = run[i*6+l*2+1]; if (!k || lift[i]) continue; if (!seen[i] || dist[i] > NEAR[l]) { gap += k; if (gap > GAP) { if (n) go(a, n); n = gap = 0; } continue; } if (!n) { a = s; gap = 0; } n += k+gap; gap = 0; } if (n) go(a, n); };
  // shade for the map of the sun (render/sun.js), by day only
  let depth = null; const lifted = lift.indexOf(1), still = lifted < 0 ? sizes[0] : run[lifted*6], makeDepth = () => { depth ??= G.program('heights depth', 'layout(location=0) in vec3 P;uniform mat4 vp;void main(){gl_Position=vp*vec4(P,1.);}', 'void main(){}'); }, drawDepth = vp => { makeDepth(); G.use(depth, { vp }); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, still, gl.UNSIGNED_INT, 0); gl.drawElements(gl.TRIANGLES, sizes[2], gl.UNSIGNED_INT, first[2]*4); gl.bindVertexArray(null); }; W.warm?.add(makeDepth);
  return { stats, U, chunks: C, drawDepth,
    draw(vp) {
      const e = W.cam.p; look(vp, e);
      stats.draws = stats.tris = 0; U.vp = vp; U.clock = W.time; const light = W.light.uniforms(e, true); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND); gl.bindVertexArray(vao); G.use(prog[0], light); G.set(prog[0], U); gl.bindVertexArray(vao); list(0); list(1);
      for (let i = 0; i < N; i++) if (lift[i] && seen[i] && dist[i] < 160) { One.shift = C[i].shift; G.set(prog[0], One); go(run[i*6], run[i*6+1]); }
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); G.use(prog[1], light); G.set(prog[1], U); list(2); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); } };
}
