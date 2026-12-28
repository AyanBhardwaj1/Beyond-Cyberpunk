// The first time a program draws, the graphics driver turns it into code for the chip, and the picture stands still for as long as that takes. So every program draws once while the game loads: a triangle
// with three corners on one spot, or a few pixels, into a scrap of the kind the scene is drawn into, once laid over and once mixed in. Call createWarm(G) before the first program is made.
//   add(fn)      for a system that makes its programs only when it first draws: fn makes them, and is called while the game loads. Before that they came in the middle of play
//   run(pause, most)   draws what has not been tried yet and waits for the chip after each, for at most so many milliseconds; pause() lets the loading screen breathe. What is left over is translated when it first draws, as before
//   late   names of programs made after the game was ready: each of them is a hitch in play     left   how many the time did not reach
export function createWarm(G) {
  const { gl } = G, make = G.program, fresh = [], asked = [], W = { late: [], tried: 0, left: 0, done: false, ms: 0 }, one = new Float32Array(4); let scrap = null, bare = null;
  G.program = (name, vs, fs) => { const p = make(name, vs, fs); p.blank = /void main\(\)\s*\{\s*\}\s*$/.test(fs); if (W.done) W.late.push(name); else fresh.push(p); return p; };
  // a whole number in a corner's data wants a whole number as its stand-in
  const corners = p => { const n = gl.getProgramParameter(p.p, gl.ACTIVE_ATTRIBUTES), back = []; for (let i = 0; i < n; i++) { const a = gl.getActiveAttrib(p.p, i), l = gl.getAttribLocation(p.p, a.name); if (l < 0) continue; if ([gl.INT, gl.INT_VEC2, gl.INT_VEC3, gl.INT_VEC4].includes(a.type)) { gl.vertexAttribI4i(l, 0, 0, 0, 0); back.push(l); } else if ([gl.UNSIGNED_INT, gl.UNSIGNED_INT_VEC2, gl.UNSIGNED_INT_VEC3, gl.UNSIGNED_INT_VEC4].includes(a.type)) { gl.vertexAttribI4ui(l, 0, 0, 0, 0); back.push(l); } } return back; };
  // what lies on the scrap must not be bound as a picture to read from. Programs that write depth and nothing else get a scrap without colour
  const scraps = () => { const deep = () => G.tex(8, 8, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST }), d = deep(); scrap = G.target(G.tex(8, 8), deep()); bare = { fbo: gl.createFramebuffer(), tex: d, w: 8, h: 8 }; gl.bindFramebuffer(gl.FRAMEBUFFER, bare.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindTexture(gl.TEXTURE_2D, null); };
  const draw = p => { G.bind(p.blank ? bare : scrap); G.use(p); for (const k in p.u) if (p.u[k].unit !== undefined) gl.uniform1i(p.u[k].loc, p.u[k].unit); gl.bindVertexArray(G.empty); const back = corners(p); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!p.blank) { gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.depthMask(true); } for (const l of back) gl.vertexAttrib4f(l, 0, 0, 0, 1); W.tried++; };
  W.add = fn => { if (W.done) fn(); else asked.push(fn); };
  W.run = async (pause, most = 4000) => { const t0 = performance.now(); let t = t0; if (!scrap) scraps(); while (asked.length) try { asked.shift()(); } catch (e) { console.warn(`a program could not be made ahead: ${e.message}`); }
    while (fresh.length && performance.now()-t0 < most) { draw(fresh.shift()); G.bind(scrap); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, one); if (performance.now()-t > 60) { await pause?.(); t = performance.now(); } } G.free(scrap); G.free(bare); scrap = bare = null; W.left = fresh.length; W.ms = Math.round(performance.now()-t0); };
  return W;
}
