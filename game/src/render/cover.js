// Shade from big things that are not in the bake: towers and sky roads built over the ward (src/heights). One small map of the whole ward, worked out once when they are known.
// Red: how much of the sky is left. Green: whether the moon is, stored where its ray meets y = 0, so it is right at every height below the thing that blocks it.
// Call W.light.cover(boxes) with boxes { c: [x, y, z] centre, h: [half sizes], yaw }. In a shader, cover(p) in LIGHT gives vec2(sky, moon).
export const HALF = 320;
const N = 128, S = 24;
export const COVER = `uniform highp sampler2D coverMap;
vec2 cover(vec3 p){vec2 m=p.xz-moonDir.xz/moonDir.y*p.y;return vec2(mix(textureLod(coverMap,p.xz/${2*HALF}.+.5,0.).r,1.,smoothstep(20.,110.,p.y)),textureLod(coverMap,m/${2*HALF}.+.5,0.).g);}`;
export function createCover(G) {
  const gl = G?.gl, px = new Uint8Array(N*N*2).fill(255), tex = gl ? G.tex(N, N, { internal: gl.RG8, format: gl.RG, type: gl.UNSIGNED_BYTE, data: px }) : {}; let D = null;
  const hit = (B, list, n, ox, oy, oz, dx, dy, dz) => { for (let i = 0; i < n; i++) { const o = list[i]*8, x = ox-B[o], z = oz-B[o+2], c = B[o+6], s = B[o+7]; let a = 0, b = 1e9;
    let q = (dy > 0 ? 1 : -1)/Math.max(1e-6, Math.abs(dy)), O = oy-B[o+1], h = B[o+4]; let u = (-h-O)*q, v = (h-O)*q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) continue;
    let d = dx*c-dz*s; O = x*c-z*s; h = B[o+3]; q = (d > 0 ? 1 : -1)/Math.max(1e-6, Math.abs(d)); u = (-h-O)*q; v = (h-O)*q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) continue;
    d = dx*s+dz*c; O = x*s+z*c; h = B[o+5]; q = (d > 0 ? 1 : -1)/Math.max(1e-6, Math.abs(d)); u = (-h-O)*q; v = (h-O)*q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a <= b) return true; } return false; };
  const read = (u, v, k) => { const x = Math.max(0, Math.min(N-1.001, (u/(2*HALF)+.5)*N-.5)), y = Math.max(0, Math.min(N-1.001, (v/(2*HALF)+.5)*N-.5)), i = x|0, j = y|0, f = x-i, g = y-j, o = (j*N+i)*2+k; return ((px[o]*(1-f)+px[o+2]*f)*(1-g)+(px[o+N*2]*(1-f)+px[o+N*2+2]*f)*g)/255; };
  return { tex, on: false,
    set(boxes, moonDir) {
      const n = boxes.length, B = new Float32Array(n*8); boxes.forEach((b, i) => { const y = b.yaw ?? 0; B.set([...b.c, ...b.h, Math.cos(y), Math.sin(y)], i*8); }); this.on = n > 0; D = moonDir;
      const step = 2*HALF/N, sky = new Float32Array((N/2)*(N/2)), dirs = Array.from({ length: S }, (_, i) => { const r = Math.sqrt((i+.5)/S), a = i*2.399963; return [Math.cos(a)*r, Math.sqrt(1-r*r), Math.sin(a)*r]; });
      const list = new Uint16Array(n), R = i => Math.hypot(B[i*8+3], B[i*8+5]), size = Float32Array.from({ length: n }, (_, i) => R(i));
      // only boxes that reach some way up into the sky from here
      for (let j = 0; j < N/2; j++) for (let i = 0; i < N/2; i++) { const x = (i+.5)*step*2-HALF, z = (j+.5)*step*2-HALF; let k = 0, m = 0; for (let b = 0; b < n; b++) { const o = b*8, d = Math.hypot(B[o]-x, B[o+2]-z)-size[b]; if (B[o+1]+B[o+4]-12 > d*.2) list[m++] = b; } for (const d of dirs) if (!hit(B, list, m, x, 12, z, d[0], d[1], d[2])) k++; sky[j*N/2+i] = k/S; }
      // each box marks the cells its moon shadow can reach
      const dark = new Uint8Array(N*N), ux = D[0]/D[1], uz = D[2]/D[1], lim = v => Math.max(0, Math.min(N-1, Math.floor((v+HALF)/step)));
      for (let b = 0; b < n; b++) { const o = b*8, y0 = Math.max(0, B[o+1]-B[o+4]), y1 = B[o+1]+B[o+4], x0 = B[o]-Math.max(ux*y0, ux*y1), x1 = B[o]-Math.min(ux*y0, ux*y1), z0 = B[o+2]-Math.max(uz*y0, uz*y1), z1 = B[o+2]-Math.min(uz*y0, uz*y1), r = size[b]+step; list[0] = b;
        for (let j = lim(z0-r); j <= lim(z1+r); j++) for (let i = lim(x0-r); i <= lim(x1+r); i++) for (let e = 0; e < 4; e++) if (!(dark[j*N+i]>>e&1) && hit(B, list, 1, (i+.5)*step-HALF+((e&1)-.5)*step*.5, 0, (j+.5)*step-HALF+((e>>1)-.5)*step*.5, D[0], D[1], D[2])) dark[j*N+i] |= 1<<e; }
      const at = (i, j) => sky[Math.max(0, Math.min(N/2-1, j))*N/2+Math.max(0, Math.min(N/2-1, i))];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i-.5)/2, v = (j-.5)/2, a = Math.floor(u), b = Math.floor(v), f = u-a, g = v-b, o = (j*N+i)*2; px[o] = 255*((at(a, b)*(1-f)+at(a+1, b)*f)*(1-g)+(at(a, b+1)*(1-f)+at(a+1, b+1)*f)*g);
        let k = 0; for (let e = 0; e < 4; e++) k += dark[j*N+i]>>e&1; px[o+1] = 255-k*63.75; }
      if (gl) { gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RG, gl.UNSIGNED_BYTE, px); } },
    // how much sky is left at p, written to out[0]
    skyAt(p, out) { const h = (p[1]-20)/90, t = h < 0 ? 0 : h > 1 ? 1 : h, k = t*t*(3-2*t), a = (p[0]/(2*HALF)+.5)*N-.5, b = (p[2]/(2*HALF)+.5)*N-.5, x = a < 0 ? 0 : a > N-1.001 ? N-1.001 : a, y = b < 0 ? 0 : b > N-1.001 ? N-1.001 : b, i = x|0, j = y|0, f = x-i, g = y-j, o = (j*N+i)*2; out[0] = ((px[o]*(1-f)+px[o+2]*f)*(1-g)+(px[o+N*2]*(1-f)+px[o+N*2+2]*f)*g)/255*(1-k)+k; },
    sky(x, y, z) { if (!this.on) return 1; const t = Math.max(0, Math.min(1, (y-20)/90)), k = t*t*(3-2*t); return read(x, z, 0)*(1-k)+k; },
    moon(x, y, z) { return this.on ? read(x-D[0]/D[1]*y, z-D[2]/D[1]*y, 1) : 1; } };
}
