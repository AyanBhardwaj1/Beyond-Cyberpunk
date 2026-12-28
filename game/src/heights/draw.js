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
  const inView = (vp, a, b) => { for (let p = 0; p < 6; p++) { const i = p >> 1, s = p&1 ? -1 : 1, x = vp[3]+s*vp[i], y = vp[7]+s*vp[4+i], z = vp[11]+s*vp[8+i], w = vp[15]+s*vp[12+i]; if (x*(x > 0 ? b[0] : a[0])+y*(y > 0 ? b[1] : a[1])+z*(z > 0 ? b[2] : a[2])+w < 0) return false; } return true; };
  // a small gap between two visible chunks is drawn too: cheaper than one more call
  const GAP = 6000, list = l => { let a = 0, n = 0, gap = 0; const flush = () => { if (n) { gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a*4); stats.draws++; stats.tris += n/3; } n = gap = 0; }; for (const c of mesh.chunks) { const [s, k] = c.run[l]; if (!k || c.shift) continue; if (!c.seen || c.dist > NEAR[l]) { gap += k; if (gap > GAP) flush(); continue; } if (!n) { a = s; gap = 0; } n += k+gap; gap = 0; } flush(); };
  return { stats, U, inView, chunks: mesh.chunks,
    draw(vp) {
      const e = W.cam.p; for (const c of mesh.chunks) { c.seen = inView(vp, c.lo, c.hi); const x = Math.max(c.lo[0]-e[0], 0, e[0]-c.hi[0]), y = Math.max(c.lo[1]-e[1], 0, e[1]-c.hi[1]), z = Math.max(c.lo[2]-e[2], 0, e[2]-c.hi[2]); c.dist = Math.hypot(x, y, z); }
      stats.draws = stats.tris = 0; U.vp = vp; U.clock = W.time; const light = W.light.uniforms(e, true); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND); gl.bindVertexArray(vao); G.use(prog[0], light); G.set(prog[0], U); gl.bindVertexArray(vao); list(0); list(1); for (const c of mesh.chunks) if (c.shift && Math.hypot(c.lo[0]-e[0], c.lo[1]+c.shift[1]-e[1], c.lo[2]-e[2]) < 160 && inView(vp, [c.lo[0], c.lo[1]+c.shift[1], c.lo[2]], [c.hi[0], c.hi[1]+c.shift[1], c.hi[2]])) { One.shift = c.shift; G.set(prog[0], One); gl.drawElements(gl.TRIANGLES, c.run[0][1], gl.UNSIGNED_INT, c.run[0][0]*4); stats.draws++; stats.tris += c.run[0][1]/3; }
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); G.use(prog[1], light); G.set(prog[1], U); list(2); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); } };
}
