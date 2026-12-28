// How fast the office runs, from pictures in which something moves. For the speed report in the settings.
const N = 4096;
export function createMeter(gl) {
  const at = new Float64Array(N), ms = new Float32Array(N), js = new Float32Array(N); let i = 0, asked = 0, resized = -1, changed = 0, counts = null, chip = null;
  // The next picture is counted: every call that draws passes through here once, then the graphics are left alone again
  const count = draw => { const c = { draws: 0, tris: 0 }, own = {}, tris = (mode, n) => mode === gl.TRIANGLES ? n/3 : mode === gl.TRIANGLE_STRIP ? Math.max(0, n-2) : 0; for (const [k, f] of [['drawArrays', a => tris(a[0], a[2])], ['drawElements', a => tris(a[0], a[1])], ['drawArraysInstanced', a => tris(a[0], a[2])*a[3]], ['drawElementsInstanced', a => tris(a[0], a[1])*a[4]]]) { own[k] = gl[k]; gl[k] = (...a) => { c.draws++; c.tris += f(a); return own[k].apply(gl, a); }; }
    try { draw(); } finally { for (const k in own) delete gl[k]; } c.tris = Math.round(c.tris); counts = c; };
  return { add(now, raw, script) { if (raw > 1000) return; const k = i++%N; at[k] = now; ms[k] = raw; js[k] = script; }, resized() { resized++; }, changed() { changed++; }, count, get wanted() { return asked > 0 && performance.now()-asked < 1500; }, done() { asked = 0; },
    // Everything over the last minute. null: not known
    report(more = {}) { asked = performance.now(); if (chip === null) { chip = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); chip = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''); } catch {} } const a = [], from = performance.now()-60000; let sum = 0, over = 0, script = 0; for (let k = 0; k < Math.min(i, N); k++) if (at[k] > from) { a.push(ms[k]); sum += ms[k]; script += js[k]; if (ms[k] > 20) over++; }
      a.sort((x, y) => x-y); let one = 0, took = 0; for (let k = i-1; k >= 0 && k > i-N && took < 1000 && at[k%N] > performance.now()-1500; k--) { one++; took += ms[k%N]; } const n = a.length, r = x => Math.round(x*10)/10, base = { now: one > 5 ? Math.round(1000*one/took) : null, resized: Math.max(0, resized), changed, draws: counts?.draws ?? null, tris: counts?.tris ?? null, gpu: chip || null, ...more }; if (n < 10) return { secs: 0, fps: null, mid: null, avg: null, p95: null, worst: null, over20: null, script: null, ...base };
      return { secs: r(sum/1000), fps: r(1000*n/sum), mid: r(a[n>>1]), avg: r(sum/n), p95: r(a[Math.min(n-1, Math.floor(n*.95))]), worst: r(a[n-1]), over20: Math.round(over/n*1000)/1000, script: r(script/n), ...base }; } };
}
