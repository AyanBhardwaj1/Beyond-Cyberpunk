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
// needs moonlit(), moonNear() from moon.js. Four soft samples, a quarter of a metre each
export const SUN = `${DAY}uniform highp sampler2D sunMap;uniform mat4 sunVP;
vec3 daySky(vec3 r){return mix(dayHor,dayZen,smoothstep(.0,.55,r.y));}
// what a pane or polished stone mirrors of a street by day: sky above, the houses opposite and the ground below
vec3 dayAround(vec3 r){vec3 street=(dayHor*.30+dayZen*.22+dayB*.9);return mix(street*(1.-.35*smoothstep(.1,-.5,r.y)),daySky(r),smoothstep(-.02,.30,r.y));}
float sunTap(vec2 u,float z){vec2 s=u-.5,f=fract(s);ivec2 i=ivec2(floor(s));vec4 t=step(vec4(z),vec4(texelFetch(sunMap,i,0).r,texelFetch(sunMap,i+ivec2(1,0),0).r,texelFetch(sunMap,i+ivec2(0,1),0).r,texelFetch(sunMap,i+ivec2(1,1),0).r));return mix(mix(t.x,t.y,f.x),mix(t.z,t.w,f.x),f.y);}
float sunFar(vec3 p,vec3 n){vec3 q=(sunVP*vec4(p+n*.32,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.497))))return 1.;vec2 u=q.xy*vec2(textureSize(sunMap,0));float z=q.z-.0004;return .25*(sunTap(u+vec2(-.6,-.3),z)+sunTap(u+vec2(.3,-.6),z)+sunTap(u+vec2(.6,.3),z)+sunTap(u+vec2(-.3,.6),z));}
float sunSeen(vec3 p,vec3 n){float s=sunFar(p,n);return moonAt.w>0.?s*mix(1.,moonlit(p,n),moonNear(p)):s;}`;
const HALF = 330, DEEP = 620, MID = [0, 60, -20];
export function createSun(W, N = 2048) {
  const { G } = W, { gl } = G, tex = G.tex(N, N, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST }), fbo = gl.createFramebuffer(), vp = m4.id(), P = new Float32Array(16), dir = [9, 9, 9];
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  P[0] = P[5] = 1/HALF; P[10] = -1/DEEP; P[15] = 1;
  const S = { map: tex, vp, draws: 0, ms: 0, refresh() { dir[0] = 9; },
    // call it before the picture is begun. True when the map was drawn
    update() {
      const d = W.light.moonDir; if (d[0] === dir[0] && d[1] === dir[1] && d[2] === dir[2]) return false; const t = performance.now(); dir[0] = d[0]; dir[1] = d[1]; dir[2] = d[2];
      m4.mul(P, m4.view(MID, v3.norm([-d[0], -d[1], -d[2]]), Math.abs(d[1]) > .95 ? [0, 0, 1] : [0, 1, 0]), vp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); W.city.drawDepth?.(vp, true); W.heights?.D?.drawDepth?.(vp); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); S.draws++; S.ms = performance.now()-t; return true; } };
  return S;
}
