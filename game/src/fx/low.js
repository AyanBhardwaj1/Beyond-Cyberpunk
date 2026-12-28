// Everything soft (steam, mist, smoke, the light of torches) is drawn into one small picture, a ninth of the pixels, and laid over the big one once.
// On a chip that keeps its picture in tiles, each layer over a layer costs the full price and each change of target costs a trip to memory and back,
// so the small picture is finished before the big one is touched at all, and both are limited to the rectangle where something soft can be.
// The haze of the city (render/haze.js) asks for it with fx.soften() and lays it over together with its own light, so it costs no pass at full size.
// Where nobody asks, lay() does it here.
// Small picture: rgb is light added, a is what the big picture is multiplied by: below 1 under smoke, above 1 in the light of a torch.
import { FULL } from '../engine/gl.js';
export const STEP = 3;
const NX = 32, NY = 18, RUNS = 72;             // lay() covers only those of 32 x 18 fields in which something soft lies, joined into rows
// For the shaders that draw into the small picture: how far the nearest solid thing is along this line of sight, and where on the big picture this texel sits
export const LOW = `uniform highp sampler2D lowDepth;uniform vec2 res;
float farHere(){return texelFetch(lowDepth,ivec2(gl_FragCoord.xy),0).a;}
vec2 uvHere(){return (floor(gl_FragCoord.xy)*${STEP}.+${STEP/2})*res;}
`;
const AWAY = `uniform highp sampler2D depthMap;uniform mat4 inv;uniform vec3 eye;float away(ivec2 a){vec4 w=inv*vec4(vec3((vec2(a)+.5)/vec2(textureSize(depthMap,0)),texelFetch(depthMap,a,0).r)*2.-1.,1.);return min(distance(w.xyz/w.w,eye),1400.);}
`;
const DEEP_FS = `${AWAY}out vec4 o;void main(){o=vec4(0.,0.,0.,away(min(ivec2(gl_FragCoord.xy)*${STEP}+${STEP>>1},textureSize(depthMap,0)-1)));}`;
// Where the four small texels round a pixel lie at its own depth, one smooth read is right. Only at an outline are they weighed one by one, so nothing glows past it.
// Light on a surface multiplies what is there, at most 1+LIT times, so cloth keeps its colour.
const LAY_FS = `${AWAY}uniform highp sampler2D lowDepth;uniform sampler2D sum;uniform vec2 lres;out vec4 o;const float LIT=1.15;
void main(){float z=away(ivec2(gl_FragCoord.xy));vec2 L=gl_FragCoord.xy*${(1/STEP).toFixed(8)},g=L*lres;vec4 s=texture(sum,g);
if(abs(texture(lowDepth,g).a-z)>.02*z){vec2 q=L-.5,f=fract(q);ivec2 b=ivec2(floor(q)),top=textureSize(sum,0)-1;float w=0.;s=vec4(0.);for(int i=0;i<4;i++){ivec2 k=ivec2(i&1,i>>1),t=clamp(b+k,ivec2(0),top);vec2 m=mix(1.-f,f,vec2(k));float e=(m.x*m.y+.02)/(.006+abs(texelFetch(lowDepth,t,0).a-z)/z);s+=texelFetch(sum,t,0)*e;w+=e;}s/=w;}
float p=max(s.a-1.,0.);p=LIT*(1.-exp(-p*.9/LIT));if(abs(s.a-1.)<.003&&s.r+s.g+s.b<4e-4)discard;o=vec4(s.rgb+vec3(.003,.005,.006)*p,p>0.?1.+p:s.a);}`;
const LAY_VS = `uniform vec3 runs[${RUNS}];void main(){vec3 r=runs[gl_InstanceID];gl_Position=vec4(vec2((gl_VertexID&1)==0?r.x:r.z,r.y+float(gl_VertexID>>1))/vec2(${NX}.,${NY}.)*2.-1.,0.,1.);}`;
// A picture to draw into: from the stock of post.js where there is one, so that nothing is built while playing when the resolution changes
export const room = (W, hold, name, w, h) => { if (W.post.keep) return W.post.keep(name, w, h); const t = hold[name]; if (t && t.w === w && t.h === h) return t; W.G.free(t); return hold[name] = W.G.target(W.G.tex(w, h)); };
export function createLow(W, common, u) {
  const { G } = W, { gl } = G, deep = G.program('lowdepth', FULL, DEEP_FS), lay = G.program('lay', LAY_VS, LAY_FS), mask = new Uint8Array(NX*NY), runs = new Float32Array(RUNS*3), own = { runs, depthMap: u.depthMap, inv: null, eye: common.eye, lowDepth: null, sum: null, lres: new Float32Array(2) }, box = new Float64Array(4), at = new Float64Array(4), px = new Int32Array(4); const hold = {}; let w = 0, h = 0, any = false;
  const cut = k => { gl.scissor(px[0]*k, px[1]*k, (px[2]-px[0])*k, (px[3]-px[1])*k); };
  const L = { own, at, get any() { return any; },
    // forget what was marked. Then write middle and radius of each soft thing into `at` and call mark()
    clear() { any = false; mask.fill(0); box[0] = box[1] = 1; box[2] = box[3] = -1; },
    mark() { const c = W.cam, e = common.eye, R = common.camR, U = common.camU, F = common.camF, x = at[0]-e[0], y = at[1]-e[1], z = at[2]-e[2], r = at[3], d = x*F[0]+y*F[1]+z*F[2]; if (d < -r) return false; const ty = Math.tan(c.fov/2), tx = ty*u.aspect; let x0 = -1, x1 = 1, y0 = -1, y1 = 1;
      if (d > r*1.05) { const a = (x*R[0]+y*R[1]+z*R[2])/tx, b = (x*U[0]+y*U[1]+z*U[2])/ty, n = d-r, f = d+r, l = a-r/tx, m = a+r/tx, q = b-r/ty, s = b+r/ty; x0 = l/(l < 0 ? n : f); x1 = m/(m > 0 ? n : f); y0 = q/(q < 0 ? n : f); y1 = s/(s > 0 ? n : f); if (x0 > 1 || x1 < -1 || y0 > 1 || y1 < -1) return false; }
      if (x0 < box[0]) box[0] = x0; if (y0 < box[1]) box[1] = y0; if (x1 > box[2]) box[2] = x1; if (y1 > box[3]) box[3] = y1; any = true;
      const a = Math.max(0, Math.floor((x0*.5+.5)*NX-.25)), b = Math.min(NX, Math.ceil((x1*.5+.5)*NX+.25)), p = Math.max(0, Math.floor((y0*.5+.5)*NY-.25)), q = Math.min(NY, Math.ceil((y1*.5+.5)*NY+.25)); for (let j = p; j < q; j++) mask.fill(1, j*NX+a, j*NX+b); return true; },
    // makes the small picture and points drawing at it, empty
    // away: a picture of the same size with the distance in its alpha, if somebody has one
    begin(fw, fh, away) { w = Math.max(1, Math.floor(fw/STEP)); h = Math.max(1, Math.floor(fh/STEP)); const T = room(W, hold, 'fx soft', w, h), D = away ? null : room(W, hold, 'fx away', w, h); own.sum = T.tex; own.lowDepth = away ?? D.tex; own.inv = u.inv;
      own.lres[0] = 1/w; own.lres[1] = 1/h; for (let i = 0; i < 2; i++) { const n = i ? h : w; px[i] = Math.max(0, Math.floor((box[i]*.5+.5)*n)-2); px[i+2] = Math.min(n, Math.ceil((box[i+2]*.5+.5)*n)+2); }
      gl.enable(gl.SCISSOR_TEST); cut(1); if (!away) { gl.disable(gl.BLEND); G.bind(D); gl.invalidateFramebuffer(gl.FRAMEBUFFER, COLOR0); G.use(deep, own); G.full(); } G.bind(T); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); L.over(); },
    // things that cover: steam and smoke. Things that shine: torches
    over() { gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); }, shine() { gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.DST_ALPHA, gl.ONE); },
    end() { gl.disable(gl.SCISSOR_TEST); },
    lay() { if (!any) return; let n = 0; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (!mask[j*NX+i]) continue; const a = i; while (i < NX && mask[j*NX+i]) i++; if (n < RUNS) { runs[n*3] = a; runs[n*3+1] = j; runs[n++*3+2] = i; } }
      gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); G.use(lay, own); gl.bindVertexArray(G.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); } };
  const COLOR0 = [gl.COLOR_ATTACHMENT0];
  return L;
}
