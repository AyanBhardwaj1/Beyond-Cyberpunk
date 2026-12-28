// Draws the ward. Near cells are stamped in full detail a little each frame; everything farther is one merged light mesh.
import { LIGHT } from '../render/light.js';
import { createStamper } from './stamp.js';
import { vertex, surface, glass } from './shade.js';
import { rng } from '../engine/math.js';
const CELL = 35, ORG = -245, N = 14, NEAR = 78, FAR = 112;
const NOWET = 'float wetGround(vec3 p,inout vec3 n,inout vec3 a,inout float r){float m=clamp(1.-r,0.,1.);a*=.62;r=mix(r,.24,.7);return .25+.3*m;}', NOMOON = 'uniform vec4 moonAt;float moonlit(vec3 p,vec3 n){return 1.;}';
export async function createDraw(W, load, C) {
  const { G } = W, { gl } = G, H = C.header, A = C.arrays, dir = './assets/city/', img = async (n, o) => createImageBitmap(new Blob([await load.bytes(dir+n, H.files[n])]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...o });
  const stats = { draws: 0, tris: 0, near: 0 }; let Sky = null; try { Sky = await import('../render/sky.js'); if (!Sky.createSky) Sky = null; } catch (e) { console.warn('no sky yet:', e.message); }
  // ---- textures
  const array = (w, h, n, mips, wrap) => { const t = { tex: gl.createTexture(), target: gl.TEXTURE_2D_ARRAY, w, h }; gl.bindTexture(t.target, t.tex); gl.texStorage3D(t.target, mips ? Math.floor(Math.log2(Math.max(w, h)))+1 : 1, gl.RGBA8, w, h, n); gl.texParameteri(t.target, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(t.target, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(t.target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(t.target, gl.TEXTURE_WRAP_T, wrap); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (mips && an) gl.texParameterf(t.target, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const put = (t, z, src) => { gl.bindTexture(t.target, t.tex); gl.texSubImage3D(t.target, 0, 0, 0, z, src.width, src.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, src); src.close?.(); };
  const S = H.surfaces, surfA = array(512, 512, S.length, true, gl.REPEAT), surfN = array(512, 512, S.length, true, gl.REPEAT), lightTex = array(H.atlas[0], H.atlas[1], 5, false, gl.CLAMP_TO_EDGE);
  const strip = async (n, t) => { const b = new Blob([await load.bytes(dir+n, H.files[n])]), all = await Promise.all(S.map((_, i) => createImageBitmap(b, 0, i*512, 512, 512, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))); all.forEach((q, i) => put(t, i, q)); gl.bindTexture(t.target, t.tex); gl.generateMipmap(t.target); };
  let signTex; await Promise.all([strip('surf_a.webp', surfA), strip('surf_n.webp', surfN), ...['sky', 'a', 'b', 'c', 'dir'].map(async (n, i) => put(lightTex, i, await img(`light_${n}.webp`))), img('signs.webp').then(b => { signTex = G.imageTex(b, { mips: true }); })]);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); const near1 = { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST }, padTo = (a, w) => { const h = Math.ceil(a.length/4/w), o = new Uint8Array(w*h*4); o.set(a); return [w, h, { ...near1, data: o }]; };
  const slotTex = G.tex(...padTo(A.chartBlock, 256)), rowTex = G.tex(...padTo(A.rows, 1280)), lampRows = C.lampPower.length/256, lampTex = G.tex(256, lampRows, { internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST, data: C.lampPower });
  const noiseTex = (() => { const n = 256, o = new Uint8Array(n*n*4), r = rng(3); for (let c = 0; c < 4; c++) { const f = new Float32Array(n*n); let amp = 1, tot = 0; for (let g = c === 3 ? 64 : 4; g <= 128; g *= 2) { const q = Float32Array.from({ length: g*g }, r), k = g/n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x*k, v = y*k, i = u|0, j = v|0; let a = u-i, b = v-j; a = a*a*(3-2*a); b = b*b*(3-2*b); const i1 = (i+1)%g, j1 = (j+1)%g; f[y*n+x] += amp*((q[j*g+i]*(1-a)+q[j*g+i1]*a)*(1-b)+(q[j1*g+i]*(1-a)+q[j1*g+i1]*a)*b); } tot += amp; amp *= .55; } for (let i = 0; i < n*n; i++) o[i*4+c] = Math.min(255, Math.max(0, ((f[i]/tot-.5)*1.7+.5)*255)); } return G.tex(n, n, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, data: o, wrap: gl.REPEAT, mips: true }); })();
  // ---- programs
  const MOON = LIGHT.includes('float moonlit(') ? '' : Sky?.MOON ?? NOMOON, WET = Sky?.WET ?? NOWET, VS = vertex(), prog = [G.program('ward', VS, surface(LIGHT, WET, MOON, S)), G.program('ward glass', VS, glass(LIGHT, WET, MOON, S))], depthProg = G.program('ward depth', 'layout(location=0) in vec3 P;uniform mat4 vp;void main(){gl_Position=vp*vec4(P,1.);}', 'void main(){}');
  const layout = [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 2, gl.SHORT, false, 16], [3, 2, gl.UNSIGNED_SHORT, true, 20], [4, 4, gl.UNSIGNED_BYTE, true, 24], [5, 2, gl.UNSIGNED_SHORT, false, 28, true]];
  // two index lists in one buffer: solid surfaces first, then windows, signs and lamps
  const upload = s => { const ix = new Uint32Array(s.k[0]+s.k[1]); ix.set(s.ix[0].subarray(0, s.k[0])); ix.set(s.ix[1].subarray(0, s.k[1]), s.k[0]); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, s.f.subarray(0, s.n*8), gl.STATIC_DRAW); for (const [l, n, t, norm, off, int] of layout) { gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, n, t, 32, off) : gl.vertexAttribPointer(l, n, t, norm, 32, off); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, count: [s.k[0], s.k[1]], start: [0, s.k[0]*4], verts: s.n, free() { gl.deleteBuffer(b); gl.deleteBuffer(ib); gl.deleteVertexArray(vao); } }; };
  // ---- cells, in an order that keeps neighbours together so far cells draw in long runs
  const cells = [], byAt = new Map(), cellOf = (x, z) => { const i = Math.min(N-1, Math.max(0, Math.floor((x-ORG)/CELL))), j = Math.min(N-1, Math.max(0, Math.floor((z-ORG)/CELL))); return byAt.get(j*N+i); }, morton = (x, y) => { let m = 0; for (let b = 0; b < 4; b++) m |= (x >> b&1) << (2*b) | (y >> b&1) << (2*b+1); return m; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = { i, j, key: morton(i, j), items: [], lo: null, hi: null, mesh: null, far: [0, 0, 0, 0], dist: 0, seen: false }; cells.push(c); byAt.set(j*N+i, c); } cells.sort((a, b) => a.key-b.key);
  for (let i = 0; i < A.quad.length; i++) { const p = A.quad[i]*14, D = A.chart; cellOf(D[p]+D[p+3]*D[p+12]/2+D[p+6]*D[p+13]/2, D[p+2]+D[p+5]*D[p+12]/2+D[p+8]*D[p+13]/2).items.push(0, i); }
  for (let i = 0; i < A.facade.length/6; i++) cellOf(A.facade[i*6], A.facade[i*6+2]).items.push(1, i); for (let i = 0; i < A.bar.length/4; i++) { const b = C.solid.boxes[A.bar[i*4]]; cellOf(b.c[0], b.c[2]).items.push(2, i); } for (let i = 0; i < A.prop.length/7; i++) cellOf(A.prop[i*7], A.prop[i*7+2]).items.push(3, i);
  const far = createStamper(C), fs = far.S;
  for (const c of cells) { const s0 = fs.k[0], x0 = fs.k[1]; fs.lo.fill(1e9); fs.hi.fill(-1e9); for (let k = 0; k < c.items.length; k += 2) { const t = c.items[k], i = c.items[k+1]; t === 0 ? far.quads(i) : t === 1 ? far.facade(i, false) : t === 2 ? far.bar(i, false) : far.prop(i, false); } c.far = [s0, fs.k[0]-s0, x0, fs.k[1]-x0]; c.lo = [...fs.lo]; c.hi = [...fs.hi]; }
  const farMesh = upload(fs), near = createStamper(C), ns = near.S, built = [], STEP = 40; let job = null;
  // stamp near cells within a time budget (milliseconds); a cell appears only when it is complete
  function work(budget) { const t0 = performance.now(); for (;;) { if (!job) { let best = null; for (const c of cells) if (!c.mesh && c.items.length && c.dist < NEAR && (!best || c.dist < best.dist)) best = c; if (!best) return; ns.reset(); job = { c: best, k: 0, sub: 0 }; }
      const { c } = job; while (job.k < c.items.length) { const t = c.items[job.k], i = c.items[job.k+1]; if (t === 1) { const r = near.facade(i, true, job.sub, job.sub+STEP); if (r >= 0) job.sub = r; else { job.sub = 0; job.k += 2; } } else { t === 0 ? near.quads(i) : t === 2 ? near.bar(i, true) : near.prop(i, true); job.k += 2; } if (((job.k&15) === 0 || t === 1) && performance.now()-t0 > budget) return; }
      c.mesh = upload(ns); built.push(c); job = null; if (performance.now()-t0 > budget) return; } }
  const range = p => { for (const c of cells) { const x = Math.max(c.lo[0]-p[0], 0, p[0]-c.hi[0]), y = Math.max(c.lo[1]-p[1], 0, p[1]-c.hi[1]), z = Math.max(c.lo[2]-p[2], 0, p[2]-c.hi[2]); c.dist = Math.hypot(x, y*.8, z); } for (let i = built.length-1; i >= 0; i--) if (built[i].dist > FAR) { built[i].mesh.free(); built[i].mesh = null; built.splice(i, 1); } };
  const inView = (vp, a, b) => { for (let p = 0; p < 6; p++) { const i = p >> 1, s = p&1 ? -1 : 1, x = vp[3]+s*vp[i], y = vp[7]+s*vp[4+i], z = vp[11]+s*vp[8+i], w = vp[15]+s*vp[12+i]; if (x*(x > 0 ? b[0] : a[0])+y*(y > 0 ? b[1] : a[1])+z*(z > 0 ? b[2] : a[2])+w < 0) return false; } return true; };
  // ---- lights that differ from the bake
  const blockP = new Float32Array(64).fill(1), dynP = new Float32Array(48), dynC = new Float32Array(36); let dynN = 0; const add = (p, r, c, k) => { if (dynN >= 12) return; dynP[dynN*4] = p[0]; dynP[dynN*4+1] = p[1]; dynP[dynN*4+2] = p[2]; dynP[dynN*4+3] = r; dynC[dynN*3] = c[0]*k; dynC[dynN*3+1] = c[1]*k; dynC[dynN*3+2] = c[2]*k; dynN++; }, differs = l => { const d = l.power-(C.blocks[l.block]?.power ?? 1); if (Math.abs(d) > .05) add(l.p, l.r, l.color, d*l.gain); };
  const U = { vp: null, surfA, surfN, lightTex, noiseTex, signTex, slotTex, rowTex, lampTex, blockP, dynP, dynC, dynN: 0, clock: 0, shadowOn: 0 }, order = [], byDist = (a, b) => a.dist-b.dist;
  range(C.spawn.p); work(1e9); C.sky = Sky ? Sky.createSky(W, C) : null; if (C.sky?.haze) C.sky.haze.amount = .25;
  const D = { stats, cells, farMesh, work, range,
    prepare(cam) { range(cam.p); work(2.5); C.sky?.prepare?.(cam); },
    draw(vp, cam) {
      if (C.dirty) { gl.bindTexture(gl.TEXTURE_2D, lampTex.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, lampRows, gl.RED, gl.UNSIGNED_BYTE, C.lampPower); for (const b of C.blocks) blockP[b.id] = b.power; C.dirty = false; }
      dynN = 0; for (const f of W.light.flashes) add(f.p, f.r, f.color, (1-f.age/f.life)*f.power); C.eachLamp(W.hero?.p ?? cam.p, 45, differs); U.dynN = dynN; U.vp = vp; U.clock = W.time; const mu = C.sky?.moon?.uniforms; U.shadowOn = mu ? 1 : 0;
      order.length = 0; for (const c of cells) if (c.seen = c.items.length > 0 && inView(vp, c.lo, c.hi)) if (c.mesh) order.push(c); order.sort(byDist); stats.draws = stats.tris = 0; stats.near = order.length;
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
      for (let q = 0; q < 2; q++) { const p = prog[q]; G.use(p, W.light.uniforms(cam.p, true)); if (mu) G.set(p, mu); if (C.sky?.uniforms) G.set(p, C.sky.uniforms); G.set(p, U);
        for (const c of order) if (c.mesh.count[q]) { gl.bindVertexArray(c.mesh.vao); gl.drawElements(gl.TRIANGLES, c.mesh.count[q], gl.UNSIGNED_INT, c.mesh.start[q]); stats.draws++; stats.tris += c.mesh.count[q]/3; }
        gl.bindVertexArray(farMesh.vao); let a = 0, n = 0; const flush = () => { if (n > 0) { gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, farMesh.start[q]+a*4); stats.draws++; stats.tris += n/3; } n = 0; }; for (const c of cells) { const s = c.far[q*2], k = c.far[q*2+1]; if (!k) continue; if (!c.seen || c.mesh) { flush(); continue; } if (!n) a = s; n += k; } flush(); }
      gl.disable(gl.CULL_FACE); C.sky?.draw?.(vp, cam);
    },
    after(cam) { C.sky?.after?.(cam); },
    // casters for the moon shadow: the light mesh is enough
    drawDepth(vp) { G.use(depthProg, { vp }); gl.bindVertexArray(farMesh.vao); for (const c of cells) if (c.far[1] && inView(vp, c.lo, c.hi)) gl.drawElements(gl.TRIANGLES, c.far[1], gl.UNSIGNED_INT, c.far[0]*4); } };
  console.log(`ward: far mesh ${fs.n} vertices, ${(fs.k[0]+fs.k[1])/3|0} triangles, ${built.length} near cells`);
  return D;
}
