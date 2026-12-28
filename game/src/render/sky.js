// Everything around and over the ward: night sky and clouds lit from below, the moon, the far city, the flood, wet reflections, haze and the moon shadow map.
// The city calls prepare(cam) before the picture, draw(vp, cam) last among solid things, and after(cam) once the picture is resolved.
import { FULL } from '../engine/gl.js';
import { LIGHT } from './light.js';
import { createAir, TINT, FOG, PANO, N3 } from './air.js';
import { createMoon, MOON } from './moon.js';
import { createSkyline } from './skyline.js';
import { createWet, WET, SLOPE } from './wet.js';
import { createGlints } from './glints.js';
import { createHaze } from './haze.js';
export { MOON, WET, FOG };
// Clouds are painted into a panorama a thin slice at a time, about one panorama every two seconds, and two finished ones are mixed. So a frame pays almost nothing for them.
const CLOUD = `uniform vec3 fogCol,moonDir,moonCol;uniform float time,ward,open;in vec2 uv;out vec4 o;${N3}${TINT}
const float B=430.,H=380.;
float shape(vec3 p,int n,float clear){vec3 q=vec3(p.x+time*3.1,p.y*1.6,p.z+time*1.7)/540.;float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*n3(q);q=q*2.13+vec3(7.3,3.1,5.7);a*=.5;}float h=(p.y-B)/H;return clamp((s/(1.-exp2(-float(n)))-.665-.22*open+.23*n3(vec3(p.xz/1500.,time*.004+3.))-clear)*6.,0.,1.)*smoothstep(0.,.14,h)*smoothstep(1.,.30,h);}
vec3 below(vec2 p){float r=length(p);return vec3(1.,.50,.18)*(.10+.50*ward*exp(-r*r/4e5))+vec3(1.,.36,.22)*.14*exp(-dot(p-vec2(900.,520.),p-vec2(900.,520.))/5e5)+vec3(.14,.72,.86)*.24*exp(-dot(p-vec2(-1000.,300.),p-vec2(-1000.,300.))/6e5)+vec3(.12,.60,.72)*.10*exp(-dot(p-vec2(200.,-900.),p-vec2(200.,-900.))/9e5);}
void main(){float a=uv.x*6.2831853,y=sin(pow(uv.y,1.6129)*1.5707963),r=sqrt(max(0.,1.-y*y));vec3 d=vec3(sin(a)*r,y,cos(a)*r);float dy=y+.045*exp(-y*9.),t0=B/dy,t1=(B+H)/dy,T=1.;vec3 c=vec3(0.),M=normalize(moonDir);const int K=14;float ds=min((t1-t0)/float(K),110.);
float md=max(dot(d,M),0.),ph=.35+1.9*pow(md,9.)+7.*pow(md,90.),clr=.10*smoothstep(.93,.998,md);
for(int i=0;i<K&&T>.02;i++){float t=t0+(float(i)+.5)*(t1-t0)/float(K);vec3 p=vec3(d.x*t,B+(float(i)+.5)/float(K)*H,d.z*t);float s=shape(p,5,clr);if(s<=.003)continue;float h=(p.y-B)/H,k=1.-exp(-s*ds*.0075),up=shape(p+M*85.,3,clr);
float far=1.-exp(-t*.00030);vec3 l=below(p.xz)*exp(-h*3.4)*.55*(1.-far*.5)+far*(vec3(.034,.024,.016)*(1.15-h)+fogCol*.35)+moonCol*ph*exp(-up*2.6-(1.-h)*1.1)*.30+fogCol*.13;c+=T*k*l;T*=1.-k;}o=vec4(c,T);}`;
const SKY = `uniform sampler2D domeA,domeB,ripple;uniform mat4 inv;uniform vec3 eye,fogCol,moonDir,moonCol;uniform float phase,time,pix,ward;in vec2 uv;out vec4 o;${TINT}${PANO}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void main(){vec4 w=inv*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(w.xyz/w.w-eye);float y=max(d.y,0.);vec2 u=pano(d);vec2 e=textureLod(ripple,u*vec2(9.,3.),0.).ba-.5;u+=e*vec2(.004,.012)*smoothstep(.02,.2,y);u.y=clamp(u.y,.004,.996);
vec4 cl=mix(textureLod(domeA,u,0.),textureLod(domeB,u,0.),phase);vec3 c=fogCol*mix(vec3(.60,.66,.74),vec3(.17,.23,.32),smoothstep(0.,.75,y));
if(y>.08){vec3 q=d*170.,i=floor(q),h=h3(i),s=i+.25+.5*h;float r=length(cross(d,normalize(s)))*170.,z=max(.045,pix*170.*.8);c+=mix(vec3(.75,.88,1.),vec3(1.,.86,.66),h.y)*step(.986,h.z)*exp(-r*r/(z*z))*(.0020/(z*z))*(.7+.3*sin(time*(2.+5.*h.x)+h.y*60.))*smoothstep(.08,.35,y)*(.25+h.x*h.x);}
vec3 M=normalize(moonDir);float m=dot(d,M),R=.0265,g=length(d-M);vec3 mx=normalize(cross(M,vec3(0.,1.,0.))),my=cross(mx,M);vec2 k=vec2(dot(d,mx),dot(d,my))/R;float disc=m>0.?smoothstep(1.+pix/R*1.2,1.-pix/R*1.2,length(k)):0.;
if(disc>0.){float s=textureLod(ripple,k*.11+.37,1.).b,q=textureLod(ripple,k*.31+.1,1.).a,l=sqrt(max(0.,1.-dot(k,k)));vec3 f=vec3(.92,1.,1.06)*(.62+.38*l)*mix(1.,.52,smoothstep(.40,.66,s))*(.86+.28*q)*2.1;c=mix(c,f,disc);}
if(m>0.)c+=moonCol*(.30*exp(-g*g*90.)+.10*exp(-g*7.));
c=c*cl.a+cl.rgb;c+=vec3(.040,.0235,.0115)*exp(-y*5.5)*(.55+.45*dot(normalize(d.xz+1e-5),vec2(.45,.89)))*(.7+.3*ward);c=mix(c,fogTint(d),exp(-y*17.));o=vec4(c,1.);}`;
export function createSky(W, C) {
  const { G } = W, { gl } = G, air = createAir(W), DW = air.soft ? 768 : 2048, DH = air.soft ? 224 : 512, SLICES = 128;
  const cloud = G.program('cloud', FULL, CLOUD), sky = G.program('sky', FULL, SKY), moon = createMoon(W, C, air), line = createSkyline(W, C), wet = createWet(W, C, air, LIGHT), haze = createHaze(W, C, air), glints = createGlints(W, C, SLOPE);
  const dome = [0, 1, 2].map(() => G.target(G.tex(DW, DH, { wrap: gl.REPEAT }))); let slice = 0, seen = null, into = null;
  const common = { vp: null, inv: null, eye: null, fogCol: null, fogDen: 0, moonDir: null, moonCol: null, time: 0, nearFar: new Float32Array(2), domeA: dome[0].tex, domeB: dome[1].tex, phase: 0, ripple: air.ripple, grain: air.grain, ward: 1, open: 0, rainy: .6, pix: .001, wet: 1 };
  // slices a..b of the panorama, as it will look at time t
  const paint = (into, a, b, t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, into.fbo); gl.viewport(0, 0, DW, DH); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); const x0 = Math.round(a/SLICES*DW), x1 = Math.round(b/SLICES*DW); gl.scissor(x0, 0, x1-x0, DH); const now = common.time; common.time = t; G.use(cloud, common); G.full(); common.time = now; gl.disable(gl.SCISSOR_TEST); };
  const refresh = cam => { const L = W.light, d = L.moonDir; common.fogCol = L.fogCol; common.fogDen = L.fogDen; common.moonDir = d; common.moonCol = L.moonCol; common.wet = L.wet ?? 1; common.time = W.time; common.eye = cam.p; common.nearFar[0] = cam.near; common.nearFar[1] = cam.far; common.pix = 2*Math.tan(cam.fov/2)/G.canvas.height; const r = W.fx?.rain; common.rainy = wet.uniforms.rainy = typeof r === 'number' ? r : .6; };
  const TURN = 2.2; let start = 0, era = 0; refresh(W.cam); paint(dome[0], 0, SLICES, 0); paint(dome[1], 0, SLICES, TURN);
  const S = { open: 0, air, glints, moon, haze, wet, line, common, stats: { draws: 0 }, uniforms: { ...moon.uniforms, ripple: air.ripple, rainy: .6 },
    prepare(cam) {
      refresh(cam); S.uniforms.rainy = common.rainy; let s = 0, n = 0; for (const b of C.blocks) { s += b.power; n++; } common.ward = n ? s/n : 1; common.open = S.open;
      const want = Math.max(0, Math.min(1, (W.time-start)/TURN)); common.phase = want; const to = Math.min(SLICES, Math.ceil(want*SLICES)); if (to > slice && !(air.soft && to-slice < 16 && to < SLICES)) { const end = Math.min(to, slice+(air.soft ? SLICES : 12)); paint(dome[2], slice, end, (era+2)*TURN); slice = end; }
      if (want >= 1 && slice >= SLICES) { dome.push(dome.shift()); common.domeA = dome[0].tex; common.domeB = dome[1].tex; common.phase = 0; start = W.time; slice = 0; era++; }
      moon.update(); haze.update(cam); wet.update(cam); },
    draw(vp, cam) {
      common.vp = vp; common.inv = cam.inv; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      line.draw(common); wet.draw(common, W.light.uniforms(cam.p, true)); if (cam.p[1] > -4.3) glints.draw(common); gl.depthMask(false); G.use(sky, common); G.full(); gl.depthMask(true); },
    after(cam) {
      const scene = W.post.scene; if (seen !== scene) { seen = scene; into ??= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.tex.tex, 0); }
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); if (!wet.off) wet.after(common, scene, into); if (!haze.off) haze.after(common, scene, into); gl.depthMask(true); } };
  return S;
}
