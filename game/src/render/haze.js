// Light hanging in the wet air around every lamp near the camera: how much of it each line of sight gathers, in closed form (no marching). Tight halos, with a faint wide glow.
// Quarter size, then laid over the picture with depth-aware enlargement. It follows the live power of each lamp, so a drained block loses its haze too.
import { FULL } from '../engine/gl.js';
import { N3 } from './air.js';
export const NH = 48;
const GLOW = `uniform highp sampler2D depthMap;uniform mat4 inv;uniform vec2 nearFar;uniform vec3 eye;uniform float fogDen,time;uniform vec4 hp[${NH}];uniform vec3 hc[${NH}],hn[${NH}];uniform int hN;in vec2 uv;out vec4 o;${N3}
void main(){float z=textureLod(depthMap,uv,0.).r;vec4 w=inv*vec4(vec3(uv,z)*2.-1.,1.);vec3 d=w.xyz/w.w-eye;float D=length(d),far=D;d/=D;D=min(D,150.);vec3 c=vec3(0.);
for(int i=0;i<hN;i++){vec3 q=hp[i].xyz-eye;float R=hp[i].w,b=dot(q,d),h2=dot(q,q)-b*b;if(h2>R*R||b<-R)continue;float H=max(h2,0.)+.55,e=D-b,I=(e/sqrt(H+e*e)+b/sqrt(H+b*b))*(1./H+.022/sqrt(H+2.)),k=1.-h2/(R*R);vec3 x=eye+d*clamp(b,0.,D),l=x-hp[i].xyz;
c+=hc[i]*I*k*k*(.60+.40*dot(l,hn[i])/(length(l)+.4))*mix(1.5,.75,smoothstep(-5.,30.,x.y))*exp(-max(b,0.)*fogDen*1.2);}
vec3 m=eye+d*min(D,16.);float n=n3(m*.16+vec3(time*.10,-time*.03,time*.05))*.6+n3(m*.42-vec3(time*.13,0.,0.))*.4;
o=vec4(c*(.55+.9*n),far);}`;
const LAY = `uniform highp sampler2D src,depthMap;uniform mat4 inv;uniform vec3 eye;uniform vec2 px;in vec2 uv;out vec4 o;
void main(){vec4 w=inv*vec4(vec3(uv,textureLod(depthMap,uv,0.).r)*2.-1.,1.);float d=distance(w.xyz/w.w,eye);vec2 u=uv/px-.5,f=fract(u);ivec2 i=ivec2(floor(u)),m=textureSize(src,0)-1;vec3 c=vec3(0.);float n=0.;
for(int k=0;k<4;k++){ivec2 a=ivec2(k&1,k>>1);vec4 s=texelFetch(src,clamp(i+a,ivec2(0),m),0);float g=(a.x==1?f.x:1.-f.x)*(a.y==1?f.y:1.-f.y)/(.02+abs(s.a-d)/d)+1e-5;c+=s.rgb*g;n+=g;}o=vec4(c/n,0.);}`;
export function createHaze(W, C, air) {
  const { G } = W, { gl } = G, glow = G.program('haze', FULL, GLOW), lay = G.program('hazeLay', FULL, LAY), hp = new Float32Array(NH*4), hc = new Float32Array(NH*3), hn = new Float32Array(NH*3), pick = new Array(NH).fill(null), score = new Float32Array(NH), own = { depthMap: null, grain: air.grain, hp, hc, hn, hN: 0, src: null, px: new Float32Array(2) }; let t = null, n = 0, cam = null, W0 = 0, H0 = 0;
  const mid = [0, 0, 0], consider = l => { if (l.power < .02 || l.kind === 'window') return; const p = cam.p, x = l.p[0]-p[0], y = l.p[1]-p[1], z = l.p[2]-p[2], b = x*cam.dir[0]+y*cam.dir[1]+z*cam.dir[2], q = x*x+y*y+z*z; if (b < -l.r) return; const s = l.power*l.gain*l.r/(q+160)*(b < 0 ? .5 : 1); if (n === NH && s <= score[NH-1]) return; let j = n < NH ? n++ : NH-1; while (j > 0 && score[j-1] < s) { score[j] = score[j-1]; pick[j] = pick[j-1]; j--; } score[j] = s; pick[j] = l; };
  return { amount: 1, get count() { return own.hN; },
    update(c) {
      cam = c; n = 0; for (let i = 0; i < 3; i++) mid[i] = c.p[i]+c.dir[i]*38; C.eachLamp(mid, 58, consider);
      const cut = n === NH ? score[NH-1] : 0, F = W.light.flashes; for (let i = 0; i < n; i++) { const l = pick[i], k = .0010*this.amount*l.power*l.gain*Math.min(1, (score[i]-cut)/(score[i]*.35)); for (let a = 0; a < 3; a++) { hp[i*4+a] = l.p[a]; hc[i*3+a] = l.color[a]*k; hn[i*3+a] = l.n[a]; } hp[i*4+3] = l.r*.92; }
      if (F) for (let j = 0; j < 2 && j < F.length && n > 4; j++) { const f = F[F.length-1-j], i = n < NH ? n++ : NH-1-j, k = .0010*this.amount*Math.min(30, f.power)*(1-f.age/f.life); for (let a = 0; a < 3; a++) { hp[i*4+a] = f.p[a]; hc[i*3+a] = f.color[a]*k; hn[i*3+a] = 0; } hp[i*4+3] = Math.min(f.r, 7); } own.hN = n; },
    after(common, scene, into) {
      const w = scene.w>>2, h = scene.h>>2; if (!t || w !== W0 || h !== H0) { G.free(t); t = G.target(G.tex(w, h, { filter: gl.NEAREST })); W0 = w; H0 = h; } own.depthMap = scene.depth; own.px[0] = 1/w; own.px[1] = 1/h;
      G.bind(t); G.use(glow, common); G.set(glow, own); G.full(); own.src = t.tex; gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, scene.w, scene.h); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); G.use(lay, common); G.set(lay, own); G.full(); gl.disable(gl.BLEND); } };
}
