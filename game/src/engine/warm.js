// The first time a program draws, the graphics driver turns it into code for the chip, and the picture stands still for as long as that takes. So every program draws once while the game loads: a triangle
// with three corners on one spot, or a few pixels, into a scrap of the kind the scene is drawn into, once laid over and once mixed in. Call createWarm(G) before the first program is made.
//   run(pause)   draws what has not been tried yet; pause() lets the page breathe now and then     late   names of programs made after the game was ready: each of them is a hitch in play, and belongs into loading
export function createWarm(G) {
  const { gl } = G, make = G.program, fresh = [], W = { late: [], tried: 0, done: false, ms: 0 }; let scrap = null;
  G.program = (name, vs, fs) => { const p = make(name, vs, fs); (W.done ? W.late : fresh).push(W.done ? name : p); return p; };
  // a whole number in a corner's data wants a whole number as its stand-in
  const corners = p => { const n = gl.getProgramParameter(p.p, gl.ACTIVE_ATTRIBUTES), back = []; for (let i = 0; i < n; i++) { const a = gl.getActiveAttrib(p.p, i), l = gl.getAttribLocation(p.p, a.name); if (l < 0) continue; if ([gl.INT, gl.INT_VEC2, gl.INT_VEC3, gl.INT_VEC4].includes(a.type)) { gl.vertexAttribI4i(l, 0, 0, 0, 0); back.push(l); } else if ([gl.UNSIGNED_INT, gl.UNSIGNED_INT_VEC2, gl.UNSIGNED_INT_VEC3, gl.UNSIGNED_INT_VEC4].includes(a.type)) { gl.vertexAttribI4ui(l, 0, 0, 0, 0); back.push(l); } } return back; };
  W.run = async pause => { const t0 = performance.now(); let t = t0; scrap ??= G.target(G.tex(8, 8), G.tex(8, 8, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST }));
    while (fresh.length) { const p = fresh.shift(); G.bind(scrap); G.use(p); for (const k in p.u) if (p.u[k].unit !== undefined) gl.uniform1i(p.u[k].loc, p.u[k].unit); gl.bindVertexArray(G.empty); const back = corners(p); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.depthMask(true); for (const l of back) gl.vertexAttrib4f(l, 0, 0, 0, 1); W.tried++; if (performance.now()-t > 60) { await pause?.(); t = performance.now(); } }
    W.ms = Math.round(performance.now()-t0); };
  return W;
}
