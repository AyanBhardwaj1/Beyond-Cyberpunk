// Shade from big things that are not in the bake: towers and sky roads built over the ward (src/heights). One small map of the whole ward, worked out once when they are known.
// Red: how much of the sky is left. Green: whether the moon is, stored where its ray meets y = 0, so it is right at every height below the thing that blocks it.
// Call W.light.cover(boxes) with boxes { c: [x, y, z] centre, h: [half sizes], yaw }. In a shader, cover(p) in LIGHT gives vec2(sky, moon).
const N = 128, HALF = 320, S = 32;
export const COVER = `uniform highp sampler2D coverMap;
vec2 cover(vec3 p){vec2 m=p.xz-moonDir.xz/moonDir.y*p.y;return vec2(mix(textureLod(coverMap,p.xz/${2*HALF}.+.5,0.).r,1.,smoothstep(20.,110.,p.y)),textureLod(coverMap,m/${2*HALF}.+.5,0.).g);}`;
export function createCover(G) {
  const gl = G?.gl, px = new Uint8Array(N*N*2).fill(255), tex = gl ? G.tex(N, N, { internal: gl.RG8, format: gl.RG, type: gl.UNSIGNED_BYTE, data: px }) : {}; let D = null;
  const hit = (B, n, ox, oy, oz, dx, dy, dz) => { for (let i = 0; i < n; i++) { const o = i*8, x = ox-B[o], z = oz-B[o+2], c = B[o+6], s = B[o+7]; let a = 0, b = 1e9;
    let q = (dy > 0 ? 1 : -1)/Math.max(1e-6, Math.abs(dy)), O = oy-B[o+1], h = B[o+4]; let u = (-h-O)*q, v = (h-O)*q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) continue;
    let d = dx*c-dz*s; O = x*c-z*s; h = B[o+3]; q = (d > 0 ? 1 : -1)/Math.max(1e-6, Math.abs(d)); u = (-h-O)*q; v = (h-O)*q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) continue;
    d = dx*s+dz*c; O = x*s+z*c; h = B[o+5]; q = (d > 0 ? 1 : -1)/Math.max(1e-6, Math.abs(d)); u = (-h-O)*q; v = (h-O)*q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a <= b) return true; } return false; };
  const read = (u, v, k) => { const x = Math.max(0, Math.min(N-1.001, (u/(2*HALF)+.5)*N-.5)), y = Math.max(0, Math.min(N-1.001, (v/(2*HALF)+.5)*N-.5)), i = x|0, j = y|0, f = x-i, g = y-j, o = (j*N+i)*2+k; return ((px[o]*(1-f)+px[o+2]*f)*(1-g)+(px[o+N*2]*(1-f)+px[o+N*2+2]*f)*g)/255; };
  return { tex, on: false,
    set(boxes, moonDir) {
      const n = boxes.length, B = new Float32Array(n*8); boxes.forEach((b, i) => { const y = b.yaw ?? 0; B.set([...b.c, ...b.h, Math.cos(y), Math.sin(y)], i*8); }); this.on = n > 0; D = moonDir;
      const step = 2*HALF/N, sky = new Float32Array((N/2)*(N/2)), dirs = Array.from({ length: S }, (_, i) => { const r = Math.sqrt((i+.5)/S), a = i*2.399963; return [Math.cos(a)*r, Math.sqrt(1-r*r), Math.sin(a)*r]; });
      for (let j = 0; j < N/2; j++) for (let i = 0; i < N/2; i++) { const x = (i+.5)*step*2-HALF, z = (j+.5)*step*2-HALF; let k = 0; for (const d of dirs) if (!hit(B, n, x, 12, z, d[0], d[1], d[2])) k++; sky[j*N/2+i] = k/S; }
      const at = (i, j) => sky[Math.max(0, Math.min(N/2-1, j))*N/2+Math.max(0, Math.min(N/2-1, i))];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i-.5)/2, v = (j-.5)/2, a = Math.floor(u), b = Math.floor(v), f = u-a, g = v-b, o = (j*N+i)*2; px[o] = 255*((at(a, b)*(1-f)+at(a+1, b)*f)*(1-g)+(at(a, b+1)*(1-f)+at(a+1, b+1)*f)*g);
        const x = (i+.5)*step-HALF, z = (j+.5)*step-HALF; let k = 0; for (let e = 0; e < 4; e++) if (!hit(B, n, x+((e&1)-.5)*step*.5, 0, z+((e>>1)-.5)*step*.5, D[0], D[1], D[2])) k++; px[o+1] = k*63.75; }
      if (gl) { gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RG, gl.UNSIGNED_BYTE, px); } },
    sky(x, y, z) { if (!this.on) return 1; const t = Math.max(0, Math.min(1, (y-20)/90)), k = t*t*(3-2*t); return read(x, z, 0)*(1-k)+k; },
    moon(x, y, z) { return this.on ? read(x-D[0]/D[1]*y, z-D[2]/D[1]*y, 1) : 1; } };
}
