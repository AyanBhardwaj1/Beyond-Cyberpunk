// One moon shadow map around the hero. The city's part is cached and redrawn only when the hero has moved on; people are drawn over a copy every frame.
// In a shader, MOON gives moonlit(p, n): 1 in moonlight, 0 in shadow, and moonNear(p): 1 well inside the map, 0 outside it (use the bake there).
// Uniforms: moonMap, moonVP, moonAt (centre, half width).
import { m4, v3 } from '../engine/math.js';
export const MOON = `uniform highp sampler2D moonMap;uniform mat4 moonVP;uniform vec4 moonAt;
float moonNear(vec3 p){vec3 e=abs((moonVP*vec4(p,1.)).xyz);return smoothstep(1.,.86,max(e.x,e.y))*step(e.z,1.);}
float moonlit(vec3 p,vec3 n){vec3 q=(moonVP*vec4(p+n*.09,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.499))))return 1.;
vec2 u=q.xy*vec2(textureSize(moonMap,0))-.5,f=fract(u);ivec2 i=ivec2(floor(u));float z=q.z-.0006;
vec4 t=step(vec4(z),vec4(texelFetch(moonMap,i,0).r,texelFetch(moonMap,i+ivec2(1,0),0).r,texelFetch(moonMap,i+ivec2(0,1),0).r,texelFetch(moonMap,i+ivec2(1,1),0).r));
return mix(mix(t.x,t.y,f.x),mix(t.z,t.w,f.x),f.y);}`;
const HALF = 40, STEP = 10, NEAR = 230, DEEP = 70;                             // metres: half width, how far the hero moves before a redraw, reach towards and away from the moon
export function createMoon(W, C, air) {
  const { G } = W, { gl } = G, N = air.soft ? 768 : 1024, make = () => { const tex = G.tex(N, N, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST }), fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { tex, fbo }; };
  const still = make(), live = make(), vp = m4.id(), at = new Float32Array([1e9, 0, 0, HALF]), dir = [9, 9, 9], P = new Float32Array(16), near = []; let stale = true, odd = 0;
  P[0] = P[5] = 1/HALF; P[10] = -2/(NEAR+DEEP); P[14] = -(DEEP-NEAR)/(NEAR+DEEP); P[15] = 1; for (const t of [still, live]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); }
  const bind = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, N, N); };
  return { uniforms: { moonMap: live.tex, moonVP: vp, moonAt: at }, map: live.tex, vp, at, redraws: 0, refresh() { stale = true; },
    update() {
      const p = W.hero?.p ?? W.cam.p, d = W.light.moonDir; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      if (stale || Math.abs(p[0]-at[0]) > STEP || Math.abs(p[1]-at[1]) > STEP || Math.abs(p[2]-at[2]) > STEP || d[0] !== dir[0] || d[1] !== dir[1] || d[2] !== dir[2]) {
        stale = false; for (let i = 0; i < 3; i++) { at[i] = Math.round(p[i]/STEP)*STEP; dir[i] = d[i]; } const f = v3.norm([-d[0], -d[1], -d[2]]); m4.mul(P, m4.view(at, f, Math.abs(f[1]) > .95 ? [0, 0, 1] : [0, 1, 0]), vp); this.redraws++;
        bind(still); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); C.drawDepth?.(vp); gl.disable(gl.POLYGON_OFFSET_FILL); }
      else if (odd++&1) return;                                                                      // people and trams cast their shadows anew every second frame
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, still.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, live.fbo); gl.blitFramebuffer(0, 0, N, N, 0, 0, N, N, gl.DEPTH_BUFFER_BIT, gl.NEAREST); bind(live);
      near.length = 0; for (const a of W.actors) if (Math.abs(a.p[0]-at[0]) < HALF && Math.abs(a.p[1]-at[1]) < HALF && Math.abs(a.p[2]-at[2]) < HALF) near.push(a); W.figures?.drawDepth?.(vp, near); W.life?.drawDepth?.(vp, at); W.folk?.drawDepth?.(vp, at);
    } };
}
