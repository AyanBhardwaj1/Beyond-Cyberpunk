// Thin WebGL2 layer: programs with cached uniforms, textures, render targets, asset loading.
export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This browser has no WebGL2, which the office needs. A current Chrome, Safari, Edge or Firefox will work.');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('This graphics driver cannot render in HDR, which the office needs.');
  gl.getExtension('OES_texture_float_linear');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const G = { gl, canvas, empty: gl.createVertexArray() }, COLOR = [gl.COLOR_ATTACHMENT0];

  G.program = (name, vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp samplerCube;\n'+src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let unit = 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), key = a.name.replace('[0]', ''); u[key] = { loc: gl.getUniformLocation(p, a.name), type: a.type, size: a.size }; if ([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_ARRAY].includes(a.type)) u[key].unit = unit++; }
    return { p, u, name };
  };
  let cur = null;
  // use(program, {uniform: value}). Textures are passed as {tex, target}.
  G.use = (P, vals) => { if (cur !== P) { gl.useProgram(P.p); cur = P; } if (vals) G.set(P, vals); return P; };
  G.set = (P, vals) => {
    for (const k in vals) {
      const u = P.u[k], v = vals[k]; if (!u) continue;
      switch (u.type) {
        case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.loc, v) : gl.uniform1f(u.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.loc, false, v); break; case gl.INT: case gl.BOOL: gl.uniform1i(u.loc, v); break;
        default: gl.activeTexture(gl.TEXTURE0+u.unit); gl.bindTexture(v.target, v.tex); gl.uniform1i(u.loc, u.unit);
      }
    }
  };
  G.tex = (w, h, { internal = gl.RGBA16F, format = gl.RGBA, type = gl.HALF_FLOAT, filter = gl.LINEAR, min, wrap = gl.CLAMP_TO_EDGE, data = null, mips = false } = {}) => {
    const t = { tex: gl.createTexture(), target: gl.TEXTURE_2D, w, h }; gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (data && data.tagName !== undefined || typeof ImageBitmap !== 'undefined' && data instanceof ImageBitmap) gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min ?? (mips ? gl.LINEAR_MIPMAP_LINEAR : filter)], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (mips && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  G.imageTex = (img, opt = {}) => G.tex(img.width, img.height, { internal: opt.internal ?? gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data: img, ...opt });
  G.target = (tex, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.tex, 0); if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.tex, 0); return { fbo: f, tex, depth, w: tex.w, h: tex.h }; };
  // The picture before it is graded: three small floats in four bytes, half of what the usual format takes. Where the driver cannot draw into that, the usual one.
  const buffer = fmt => { const f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 2, fmt, 8, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(r); return ok; };
  G.slim = !!gl.getExtension('EXT_color_buffer_float') && buffer(gl.R11F_G11F_B10F); while (gl.getError()) {}
  G.hdr = G.slim ? { internal: gl.R11F_G11F_B10F, format: gl.RGB } : { internal: gl.RGBA16F, format: gl.RGBA };
  G.msaa = (w, h, samples) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const s = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES)); const rb = [];
    for (const [fmt, att] of [[G.hdr.internal, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); rb.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, att, gl.RENDERBUFFER, r); }
    return { fbo: f, w, h, free() { rb.forEach(r => gl.deleteRenderbuffer(r)); gl.deleteFramebuffer(f); } }; };
  G.free = t => { if (!t) return; if (t.fbo) { gl.deleteFramebuffer(t.fbo); G.free(t.tex); G.free(t.depth); } else if (t.tex) gl.deleteTexture(t.tex); };
  // A picture may fill only a part of its buffer: G.part(t, w, h). Then the buffers never have to be made anew while somebody walks. at: what a shader multiplies its place with to read that part, and where the part ends
  G.part = (t, w, h) => { t.vw = Math.max(1, Math.min(t.w, w)); t.vh = Math.max(1, Math.min(t.h, h)); t.at = new Float32Array([t.vw/t.w, t.vh/t.h, (t.vw-.5)/t.w, (t.vh-.5)/t.h]); if (t.tex) t.tex.at = t.at; return t; };
  G.bind = (t, fresh) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null); if (fresh) gl.invalidateFramebuffer(gl.FRAMEBUFFER, COLOR); gl.viewport(0, 0, t ? t.vw ?? t.w : canvas.width, t ? t.vh ?? t.h : canvas.height); };          // fresh: all of it is drawn over, so what was there need not be fetched
  G.full = () => { gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };          // fullscreen triangle, see FULL
  // attrs: [location, size, type, normalised, offset, integer]
  G.mesh = (verts, index, stride, attrs) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    for (const [l, n, t, norm, off, int] of attrs) { gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, n, t, stride, off) : gl.vertexAttribPointer(l, n, t, norm, stride, off); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const type = index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    return { vao, count: index.length, draw() { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, index.length, type, 0); }, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(b); gl.deleteBuffer(ib); } };
  };
  return G;
}
export const FULL = `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;

// ---- loading, with one shared progress count
export function loader(onProgress = () => {}) {
  let got = 0, total = 0; const tick = n => { got += n; onProgress(got, total); };
  const bytes = async (url, size) => { total += size; const r = await fetch(url); if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`); if (!r.body) { const b = await r.arrayBuffer(); tick(size); return b; }
    const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; tick(value.length); } const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer; };
  return { bytes, json: async u => { const r = await fetch(u); if (!r.ok) throw new Error(`Could not load ${u} (${r.status})`); return r.json(); },
    image: async (u, size, opt) => createImageBitmap(new Blob([await bytes(u, size)]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...opt }),
    bin: async (u, size) => { const b = await bytes(u, size), [nv, ni, stride] = new Uint32Array(b, 0, 4); return { nv, stride, verts: new Uint8Array(b, 16, nv*stride), index: new Uint32Array(b.slice(16+nv*stride, 16+nv*stride+ni*4)) }; } };
}
