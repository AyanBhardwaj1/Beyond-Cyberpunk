// Runs in the page before any game code (play.cjs --probe). Counts what the game asks of the GPU and the browser.
// It counts work, it does not time it: rendering here is done in software, so GPU times would say nothing about an M1.
// window.__probe: { frame(fn) -> counts for that call, total, mem(), listeners, audio, dry, programs }
(() => {
  const P = window.__probe = { dry: false, cur: null, tex: new Map(), buf: new Map(), rb: new Map(), listeners: 0, listenerBy: {}, audio: 0, audioStarted: 0, audioEnded: 0, timers: 0, raf: 0, contexts: 0, created: { tex: 0, buf: 0, fbo: 0, vao: 0, prog: 0, rb: 0 }, freed: { tex: 0, buf: 0, fbo: 0, vao: 0, prog: 0, rb: 0 } };
  const blank = () => ({ draws: 0, instanced: 0, tris: 0, points: 0, fullscreen: 0, fullPixels: 0, programs: 0, binds: 0, texBinds: 0, uniforms: 0, state: 0, uploads: 0, uploadBytes: 0, texUploads: 0, texUploadBytes: 0, clears: 0, blits: 0, reads: 0, finishes: 0, allocs: 0, by: {} });
  P.blank = blank; P.total = blank();
  const hit = (k, n = 1) => { P.total[k] += n; if (P.cur) P.cur[k] += n; };
  P.frame = fn => { const c = P.cur = blank(); try { fn(); } finally { P.cur = null; } return c; };

  // ---- WebGL
  const GL = window.WebGL2RenderingContext?.prototype; if (!GL) return;
  const wrap = (n, f) => { const o = GL[n]; if (o) GL[n] = function (...a) { return f.call(this, o, a); }; };
  const before = (names, f) => names.forEach(n => wrap(n, function (o, a) { f.call(this, a, n); return o.apply(this, a); }));
  const bytesPer = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8C3A: 4, 0x8C3D: 4, 0x822D: 2, 0x822E: 4, 0x822F: 4, 0x8230: 8, 0x8229: 1, 0x822B: 2, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x8CAD: 8, 0x8051: 4, 0x8059: 4, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x1908: 4, 0x1907: 4, 0x1903: 1, 0x8C41: 4, 0x8D7C: 4, 0x8D70: 16, 0x8D76: 8 };
  const compressed = { 0x83F0: .5, 0x83F1: .5, 0x83F2: 1, 0x83F3: 1, 0x8E8C: 1, 0x8E8D: 1, 0x9274: .5, 0x9275: .5, 0x9278: 1, 0x9279: 1, 0x93B0: 1 };
  const bpp = f => bytesPer[f] ?? 4, px = (img) => [img?.width ?? img?.videoWidth ?? 1, img?.height ?? img?.videoHeight ?? 1];
  const bound = new WeakMap(), state = gl => { let s = bound.get(gl); if (!s) bound.set(gl, s = { unit: 0, tex: {}, buf: {}, rb: null, fbo: null, vp: [0, 0, 1, 1], prog: null, size: new WeakMap() }); return s; };
  const target = t => t >= 0x8515 && t <= 0x851A ? 0x8513 : t, curTex = (gl, t) => { const s = state(gl); return s.tex[s.unit+':'+target(t)]; };
  const note = (gl, t, level, bytes, w, h, d) => { const x = curTex(gl, t); if (!x) return; let e = P.tex.get(x); if (!e) P.tex.set(x, e = { levels: {}, w, h, d }); if (!level) { e.w = w; e.h = h; e.d = d; } e.levels[target(t) === 0x8513 ? t+':'+level : level] = bytes; };
  const draw = (kind) => function (o, a) {
    const s = state(this); let mode = a[0], n, inst = 1;
    if (kind === 'arrays') n = a[2]; else if (kind === 'elements') n = a[1]; else if (kind === 'arraysI') { n = a[2]; inst = a[3]; } else if (kind === 'elementsI') { n = a[1]; inst = a[4]; } else n = a[2];
    const tris = mode === 4 ? n/3*inst : mode === 5 || mode === 6 ? Math.max(0, n-2)*inst : 0; hit('draws'); hit('tris', tris); if (inst > 1) hit('instanced'); if (mode === 0) hit('points', n*inst);
    const full = kind === 'arrays' && n === 3 && mode === 4; if (full) { hit('fullscreen'); hit('fullPixels', s.vp[2]*s.vp[3]); }
    if (P.cur) { const k = P.names?.get(s.prog) ?? 'other', b = P.cur.by[k] ??= { draws: 0, tris: 0, px: 0 }; b.draws++; b.tris += tris; if (full) b.px += s.vp[2]*s.vp[3]; }
    if (inst === 0 || n === 0) { if (P.cur) P.cur.empty = (P.cur.empty ?? 0)+1; }
    return P.dry ? undefined : o.apply(this, a); };
  wrap('drawArrays', draw('arrays')); wrap('drawElements', draw('elements')); wrap('drawArraysInstanced', draw('arraysI')); wrap('drawElementsInstanced', draw('elementsI'));
  // many pieces in one call (WEBGL_multi_draw): one draw, all its triangles
  wrap('getExtension', function (o, a) { const e = o.apply(this, a), gl = this; if (a[0] !== 'WEBGL_multi_draw' || !e || e.__counted) return e; e.__counted = true;
    for (const [n, at, off] of [['multiDrawElementsWEBGL', 1, 2], ['multiDrawArraysWEBGL', 3, 4]]) { const f = e[n]; e[n] = function (...q) { const m = q[off === 2 ? 6 : 5]; let c = 0; for (let i = 0; i < m; i++) c += q[at][q[off]+i]; const tris = q[0] === 4 ? c/3 : 0; hit('draws'); hit('tris', tris); if (P.cur) { const k = P.names?.get(state(gl).prog) ?? 'other', b = P.cur.by[k] ??= { draws: 0, tris: 0, px: 0 }; b.draws++; b.tris += tris; } return P.dry ? undefined : f.apply(e, q); }; } return e; });
  wrap('drawRangeElements', function (o, a) { hit('draws'); hit('tris', a[3]/3); return P.dry ? undefined : o.apply(this, a); });
  before(['clear'], () => hit('clears')); before(['readPixels', 'getBufferSubData'], () => hit('reads')); before(['finish', 'flush', 'getError'], () => hit('finishes')); before(['getParameter', 'getUniformLocation', 'checkFramebufferStatus'], () => hit('reads'));
  wrap('blitFramebuffer', function (o, a) { hit('blits'); return P.dry ? undefined : o.apply(this, a); });
  before(['useProgram'], function (a) { hit('programs'); state(this).prog = a[0]; });
  before(['enable', 'disable', 'blendFunc', 'blendFuncSeparate', 'blendEquation', 'depthMask', 'depthFunc', 'cullFace', 'colorMask', 'polygonOffset', 'stencilFunc', 'stencilOp', 'scissor'], () => hit('state'));
  before(['viewport'], function (a) { state(this).vp = a; hit('state'); });
  before(['bindFramebuffer', 'bindVertexArray'], () => hit('binds'));
  before(['activeTexture'], function (a) { state(this).unit = a[0]-0x84C0; });
  before(['bindTexture'], function (a) { const s = state(this); s.tex[s.unit+':'+a[0]] = a[1]; hit('texBinds'); });
  before(['bindBuffer', 'bindBufferBase'], function (a, n) { const s = state(this); s.buf[a[0]] = n === 'bindBuffer' ? a[1] : a[2]; hit('binds'); });
  before(['bindRenderbuffer'], function (a) { state(this).rb = a[1]; });
  before(Object.getOwnPropertyNames(GL).filter(n => /^uniform(\d|Matrix)/.test(n)), () => hit('uniforms'));
  const size = d => d == null ? 0 : typeof d === 'number' ? d : d.byteLength ?? 0;
  before(['bufferData'], function (a) { const s = state(this), b = s.buf[a[0]], n = a.length > 4 && a[4] ? a[4]*(a[1].BYTES_PER_ELEMENT ?? 1) : size(a[1]); if (b) P.buf.set(b, n); hit('uploads'); hit('uploadBytes', typeof a[1] === 'number' ? 0 : n); hit('allocs'); });
  before(['bufferSubData'], function (a) { hit('uploads'); hit('uploadBytes', a.length > 4 && a[4] ? a[4]*(a[2].BYTES_PER_ELEMENT ?? 1) : size(a[2])-(a[3] ? a[3]*(a[2].BYTES_PER_ELEMENT ?? 1) : 0)); });
  before(['texImage2D'], function (a) { const img = a.length < 9; const [w, h] = img ? px(a[5]) : [a[3], a[4]], n = w*h*bpp(a[2]); note(this, a[0], a[1], n, w, h, 1); hit('allocs'); if (img || a[8]) { hit('texUploads'); hit('texUploadBytes', n); } });
  before(['texImage3D'], function (a) { const n = a[3]*a[4]*a[5]*bpp(a[2]); note(this, a[0], a[1], n, a[3], a[4], a[5]); hit('allocs'); if (a[9]) { hit('texUploads'); hit('texUploadBytes', n); } });
  before(['texStorage2D', 'texStorage3D'], function (a, name) { const d = name === 'texStorage3D' ? a[5] : 1, faces = a[0] === 0x8513 ? 6 : 1; let n = 0; for (let l = 0; l < a[1]; l++) n += Math.max(1, a[3]>>l)*Math.max(1, a[4]>>l)*d*(compressed[a[2]] ?? bpp(a[2]))*faces; note(this, a[0], 0, n, a[3], a[4], d); hit('allocs'); });
  // bytes of one texel as they are sent: a table of decimals has 16, not 4 (found by the folk desk)
  const texel = (f, t) => ({ 6408: 4, 36249: 4, 6407: 3, 36248: 3, 33319: 2, 33320: 2 }[f] ?? 1)*({ 5126: 4, 5125: 4, 5124: 4, 5131: 2, 5123: 2, 5122: 2 }[t] ?? 1);
  before(['texSubImage2D', 'texSubImage3D'], function (a, name) { hit('texUploads'); const last = a[a.length-1], n = name === 'texSubImage2D' ? (a.length >= 9 ? a[4]*a[5]*texel(a[6], a[7]) : px(a[6])[0]*px(a[6])[1]*4) : a[5]*a[6]*a[7]*texel(a[8], a[9]); hit('texUploadBytes', last?.byteLength && a.length >= 9 ? Math.min(n, last.byteLength) : n); });
  before(['compressedTexImage2D'], function (a) { note(this, a[0], a[1], size(a[6]), a[3], a[4], 1); hit('texUploads'); hit('texUploadBytes', size(a[6])); });
  before(['generateMipmap'], function (a) { const e = P.tex.get(curTex(this, a[0])); if (e) e.mips = true; hit('allocs'); });
  before(['renderbufferStorage'], function (a) { const s = state(this); if (s.rb) P.rb.set(s.rb, a[2]*a[3]*bpp(a[1])); hit('allocs'); });
  before(['renderbufferStorageMultisample'], function (a) { const s = state(this); if (s.rb) P.rb.set(s.rb, a[1]*a[3]*a[4]*bpp(a[2])); hit('allocs'); });
  for (const [k, n, m] of [['tex', 'Texture', 'tex'], ['buf', 'Buffer', 'buf'], ['rb', 'Renderbuffer', 'rb'], ['fbo', 'Framebuffer'], ['vao', 'VertexArray'], ['prog', 'Program']]) { wrap('create'+n, function (o, a) { P.created[k]++; return o.apply(this, a); }); wrap('delete'+n, function (o, a) { if (a[0]) { P.freed[k]++; if (m) P[m].delete(a[0]); } return o.apply(this, a); }); }
  // how many texture reads each fragment shader has written in its source (loops are not unrolled, so this is a floor)
  P.shaders = []; const srcs = new WeakMap(); before(['shaderSource'], a => srcs.set(a[0], a[1])); before(['attachShader'], function (a) { const s = srcs.get(a[1]) ?? '', frag = !/gl_Position/.test(s); if (frag) P.shaders.push({ prog: a[0], reads: (s.match(/\btexture(Lod|Grad|Offset)?\s*\(|\btexelFetch\s*\(/g) ?? []).length, loops: (s.match(/\bfor\s*\(/g) ?? []).length, chars: s.length }); });
  const sum = m => { let n = 0; for (const v of m.values()) n += typeof v === 'number' ? v : Object.values(v.levels).reduce((a, b) => a+b, 0)*(v.mips ? 4/3 : 1); return n; };
  P.mem = () => ({ textures: P.tex.size, textureMB: +(sum(P.tex)/1048576).toFixed(2), buffers: P.buf.size, bufferMB: +(sum(P.buf)/1048576).toFixed(2), renderbufferMB: +(sum(P.rb)/1048576).toFixed(2), live: Object.fromEntries(Object.keys(P.created).map(k => [k, P.created[k]-P.freed[k]])) });
  P.biggest = (n = 8) => [...P.tex.values()].map(v => ({ w: v.w, h: v.h, d: v.d, MB: +(Object.values(v.levels).reduce((a, b) => a+b, 0)*(v.mips ? 4/3 : 1)/1048576).toFixed(2) })).sort((a, b) => b.MB-a.MB).slice(0, n);

  // ---- listeners, timers, audio nodes: things that leak quietly
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener, seen = new WeakMap();
  const id = (t, a) => { let m = seen.get(t); if (!m) seen.set(t, m = new Map()); const c = typeof a[2] === 'object' ? !!a[2]?.capture : !!a[2]; let k = m.get(a[1]); if (!k) m.set(a[1], k = new Set()); return [k, a[0]+':'+c]; };
  EventTarget.prototype.addEventListener = function (...a) { if (a[1]) { const [k, n] = id(this ?? window, a); if (!k.has(n) && !a[2]?.once) { k.add(n); P.listeners++; P.listenerBy[a[0]] = (P.listenerBy[a[0]] ?? 0)+1; } } return add.apply(this, a); };
  EventTarget.prototype.removeEventListener = function (...a) { if (a[1]) { const [k, n] = id(this ?? window, a); if (k.delete(n)) { P.listeners--; P.listenerBy[a[0]]--; } } return rem.apply(this, a); };
  const si = window.setInterval, ci = window.clearInterval, live = new Set(); window.setInterval = (...a) => { const i = si(...a); live.add(i); P.timers = live.size; return i; }; window.clearInterval = i => { live.delete(i); P.timers = live.size; ci(i); };
  const AN = window.AudioNode?.prototype; if (AN) { const c = AN.connect; AN.connect = function (...a) { if (!this.__counted) { this.__counted = true; P.audio++; } return c.apply(this, a); }; }
  for (const AS of [window.AudioScheduledSourceNode?.prototype, window.AudioBufferSourceNode?.prototype]) if (AS && Object.hasOwn(AS, 'start')) { const s = AS.start; AS.start = function (...a) { P.audioStarted++; add.call(this, 'ended', () => P.audioEnded++, { once: true }); return s.apply(this, a); }; }
})();
