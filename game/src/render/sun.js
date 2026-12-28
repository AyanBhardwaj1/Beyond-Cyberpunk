// Daylight. The night is baked; the day is laid over it by what stands here, and only free roam (src/roam) ever turns it on. With W.light.day.k = 0 every surface is exactly the night.
//   W.light.day { k, glow, win, stars, zen, hor, bounce, size }   k: 0 night .. 1 day. glow: share of the electric light that is seen (signs, strips, lamps). win: lit rooms behind windows
//               zen, hor: colour of the sky overhead and at the horizon. bounce: light that the ground throws back up. size: of the sun's disc
//   By day W.light.moonDir and moonCol are the sun; skyTint colours the baked skylight.
//   One still shadow map of the whole ward and its towers, drawn again only when the sun has moved a step. The hero's own sharp map (moon.js) lies on top of it.
// In a shader (all inside LIGHT): dayK (k, glow, win, stars), dayZen, dayHor, dayB; daySky(r) the plain sky in direction r; sunSeen(p, n) 1 in the sun, 0 in shadow
import { m4, v3 } from '../engine/math.js';
export const DAY = `
#ifndef DAY_IN
#define DAY_IN
uniform vec4 dayK;uniform vec3 dayZen,dayHor,dayB;
#endif
`;
// needs moonlit(), moonNear() from moon.js. One soft look at the map, four reads: it was sixteen, and this runs for every lit pixel by day
export const SUN = `${DAY}uniform highp sampler2D sunMap;uniform mat4 sunVP;
vec3 daySky(vec3 r){return mix(dayHor,dayZen,smoothstep(.0,.55,r.y));}
// what a pane or polished stone mirrors of a street by day: sky above, the houses opposite and the ground below
vec3 dayAround(vec3 r){vec3 street=(dayHor*.30+dayZen*.22+dayB*.9);return mix(street*(1.-.35*smoothstep(.1,-.5,r.y)),daySky(r),smoothstep(-.02,.30,r.y));}
float sunTap(vec2 u,float z){vec2 s=u-.5,f=fract(s);ivec2 i=ivec2(floor(s));vec4 t=step(vec4(z),vec4(texelFetch(sunMap,i,0).r,texelFetch(sunMap,i+ivec2(1,0),0).r,texelFetch(sunMap,i+ivec2(0,1),0).r,texelFetch(sunMap,i+ivec2(1,1),0).r));return mix(mix(t.x,t.y,f.x),mix(t.z,t.w,f.x),f.y);}
float sunFar(vec3 p,vec3 n){vec3 q=(sunVP*vec4(p+n*.32,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.497))))return 1.;vec2 u=q.xy*vec2(textureSize(sunMap,0));float z=q.z-.0004;return sunTap(u,z);}
float sunSeen(vec3 p,vec3 n){float s=sunFar(p,n);return moonAt.w>0.?s*mix(1.,moonlit(p,n),moonNear(p)):s;}`;
const HALF = 330, DEEP = 620, MID = [0, 60, -20], PART = 24000;                  // PART: triangles a picture while the map is made anew
export function createSun(W, N = 2048) {
  const { G } = W, { gl } = G, P = new Float32Array(16), f = [0, 0, 0]; P[0] = P[5] = 1/HALF; P[10] = -1/DEEP; P[15] = 1;
  const make = () => { const tex = G.tex(N, N, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST }), fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, fbo, vp: m4.id(), d: new Float64Array([9, 9, 9]) }; };
  let A = make(), B = null, on = -2;                                               // A is in use, B is being made. on: where to go on, -1 the high city is still to come, -2 nothing to do
  const aim = (T, d) => { T.d[0] = d[0]; T.d[1] = d[1]; T.d[2] = d[2]; f[0] = -d[0]; f[1] = -d[1]; f[2] = -d[2]; m4.mul(P, m4.view(MID, v3.norm(f), Math.abs(d[1]) > .95 ? [0, 0, 1] : [0, 1, 0]), T.vp); };
  const begin = (T, clean) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); if (clean) { gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); } gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); };
  const end = () => { gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const S = { map: A.tex, vp: A.vp, draws: 0, parts: 0,
    // everything at once: where free roam begins, and for pictures of an hour
    refresh() { on = -2; aim(A, W.light.moonDir); begin(A, true); W.city.drawDepth?.(A.vp, true); W.heights?.D?.drawDepth?.(A.vp); end(); S.draws++; },
    // for every frame, before the picture is begun. While the sun stands still it does nothing. When it has moved a second map is made, one part in each picture, and then takes the place of the first
    update() {
      const d = W.light.moonDir; if (on === -2) { if (d[0] === A.d[0] && d[1] === A.d[1] && d[2] === A.d[2]) return; if (A.d[0] > 8) { S.refresh(); return; } aim(B ??= make(), d); on = 0; begin(B, true); } else begin(B, false);
      if (on >= 0) on = W.city.drawDepth?.(B.vp, true, on, PART) ?? -1; else { W.heights?.D?.drawDepth?.(B.vp); on = -2; } end(); S.parts++;
      if (on === -2) { const t = A; A = B; B = t; S.map = A.tex; S.vp = A.vp; S.draws++; } } };
  return S;
}
