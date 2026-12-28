// Everything around and over the ward: night sky and clouds lit from below, the moon, the far city, the flood, wet reflections, haze and the moon shadow map.
// The city calls prepare(cam) before the picture, draw(vp, cam) last among solid things, and after(cam) once the picture is resolved.
import { FULL } from '../engine/gl.js';
import { LIGHT } from './light.js';
import { createAir, DAY, TINT, FOG, PANO, N3 } from './air.js';
import { createMoon, MOON } from './moon.js';
import { createSkyline } from './skyline.js';
import { createWet, WET, SLOPE } from './wet.js';
import { createGlints } from './glints.js';
import { createHaze } from './haze.js';
export { MOON, WET, FOG, DAY };
// Clouds are painted into a panorama a thin slice at a time, about one panorama every two seconds, and two finished ones are mixed. So a frame pays almost nothing for them.
const CLOUD = `uniform vec3 fogCol,moonDir,moonCol;uniform float time,ward,open;in vec2 uv;out vec4 o;${N3}${TINT}
const float B=430.,H=380.;
float shape(vec3 p,int n,float clear){vec3 q=vec3(p.x+time*3.1,p.y*1.6,p.z+time*1.7)/540.;float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*n3(q);q=q*2.13+vec3(7.3,3.1,5.7);a*=.5;}float h=(p.y-B)/H;return clamp((s/(1.-exp2(-float(n)))-.665-.22*open*(1.-.92*dayK.x)+.23*n3(vec3(p.xz/1500.,time*.004+3.))-clear)*6.,0.,1.)*smoothstep(0.,.14,h)*smoothstep(1.,.30,h);}
vec3 below(vec2 p){float r=length(p);return dayK.y*(vec3(1.,.50,.18)*(.10+.50*ward*exp(-r*r/4e5))+vec3(1.,.36,.22)*.14*exp(-dot(p-vec2(900.,520.),p-vec2(900.,520.))/5e5)+vec3(.14,.72,.86)*.24*exp(-dot(p-vec2(-1000.,300.),p-vec2(-1000.,300.))/6e5)+vec3(.12,.60,.72)*.10*exp(-dot(p-vec2(200.,-900.),p-vec2(200.,-900.))/9e5));}
void main(){float a=uv.x*6.2831853,y=sin(pow(uv.y,1.6129)*1.5707963),r=sqrt(max(0.,1.-y*y));vec3 d=vec3(sin(a)*r,y,cos(a)*r);float dy=y+.045*exp(-y*9.),t0=B/dy,t1=(B+H)/dy,T=1.;vec3 c=vec3(0.),M=normalize(moonDir);const int K=10;float ds=min((t1-t0)/float(K),110.);
float md=max(dot(d,M),0.),ph=.35+1.9*pow(md,9.)+7.*pow(md,90.),clr=.10*smoothstep(.93,.998,md);
for(int i=0;i<K&&T>.02;i++){float t=t0+(float(i)+.5)*(t1-t0)/float(K);vec3 p=vec3(d.x*t,B+(float(i)+.5)/float(K)*H,d.z*t);float s=shape(p,4,clr);if(s<=.003)continue;float h=(p.y-B)/H,k=1.-exp(-s*ds*.0075),up=shape(p+M*85.,2,clr);
float far=1.-exp(-t*.00030);vec3 l=below(p.xz)*exp(-h*3.4)*.55*(1.-far*.5)+far*(vec3(.034,.024,.016)*(1.15-h)+fogCol*.35)+moonCol*ph*exp(-up*2.6-(1.-h)*1.1)*.30+fogCol*.13;
if(dayK.x>0.){float cs=max(dot(d,daySun.xyz),0.),w=daySun.y,lw=1.-smoothstep(.03,.45,w),hz=1.-exp(-t*.00020);                                   // by day the sun does the painting: bright rims towards it, soft shade below, haze with distance
float lit=exp(-up*5.-(1.-h)*1.1),pd=.62+.55*cs*cs*cs+6.*pow(cs,9.)*exp(-s*2.5),under=smoothstep(.30,.02,w)*exp(-h*3.)*(.35+.65*cs);                // a low sun also reaches the undersides
vec3 a2=mix(dayHor,dayZen,.45+.35*lw+.30*h)*(mix(.30,.14,lw)+.30*h),q=dayGlow*(lit*pd*.74+under*.30)+a2+dayHor*lw*cs*cs*cs*exp(-h*3.)*.30;l=mix(l,mix(q,dayAir(vec3(d.x,max(d.y,.03),d.z)),hz),dayK.x);k=mix(k,1.-exp(-s*ds*.011),dayK.x);}
c+=T*k*l;T*=1.-k;}o=vec4(c,T);}`;
const SKY = `uniform sampler2D domeA,domeB,ripple;uniform mat4 inv;uniform vec3 eye,fogCol,moonDir,moonCol;uniform float phase,time,pix,ward;in vec2 uv;out vec4 o;${TINT}${PANO}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void main(){vec4 w=inv*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(w.xyz/w.w-eye);float y=max(d.y,0.);vec2 u=pano(d);vec2 e=textureLod(ripple,u*vec2(9.,3.),0.).ba-.5;u+=e*vec2(.004,.012)*smoothstep(.02,.2,y);u.y=clamp(u.y,.004,.996);
vec4 cl=mix(textureLod(domeA,u,0.),textureLod(domeB,u,0.),phase);vec3 c=fogCol*mix(vec3(.60,.66,.74),vec3(.17,.23,.32),smoothstep(0.,.75,y));if(dayK.x>0.)c=mix(c,dayAir(d),dayK.x);
if(y>.08&&cl.a>.04&&dayK.w>0.){vec3 q=d*170.,i=floor(q),h=h3(i),s=i+.25+.5*h;float r=length(cross(d,normalize(s)))*170.,z=max(.045,pix*170.*.8);c+=mix(vec3(.75,.88,1.),vec3(1.,.86,.66),h.y)*step(.986,h.z)*exp(-r*r/(z*z))*(.0020/(z*z))*(.7+.3*sin(time*(2.+5.*h.x)+h.y*60.))*smoothstep(.08,.35,y)*(.25+h.x*h.x)*dayK.w;}
vec3 M=normalize(moonDir);float m=dot(d,M),R=.0265,g=length(d-M);
if(m>0.&&g<R*1.2&&dayK.x<1.){vec3 mx=normalize(cross(M,vec3(0.,1.,0.))),my=cross(mx,M);vec2 k=vec2(dot(d,mx),dot(d,my))/R;float disc=smoothstep(1.+pix/R*1.2,1.-pix/R*1.2,length(k)),s=textureLod(ripple,k*.11+.37,1.).b,q=textureLod(ripple,k*.31+.1,1.).a,l=sqrt(max(0.,1.-dot(k,k)));vec3 f=vec3(.92,1.,1.06)*(.62+.38*l)*mix(1.,.52,smoothstep(.40,.66,s))*(.86+.28*q)*2.1;c=mix(c,f,disc*(1.-dayK.x));}
if(m>0.&&dayK.x<1.)c+=moonCol*(.30*exp(-g*g*90.)+.10*exp(-g*7.))*(1.-dayK.x);
if(dayGlow.r>0.&&m>0.){float R2=max(daySun.w,.004),q=length(d-M),s=smoothstep(R2+pix*1.2,R2-pix*1.2,q);c+=dayGlow*(s*9.+.55*exp(-q*q/(R2*R2*9.))+.16*exp(-q*q*70.));}
c=c*cl.a+cl.rgb;c+=dayK.y*vec3(.040,.0235,.0115)*exp(-y*5.5)*(.55+.45*dot(normalize(d.xz+1e-5),vec2(.45,.89)))*(.7+.3*ward);c=mix(c,fogTint(d),exp(-y*mix(17.,22.,dayK.x)));o=vec4(c,1.);}`;
export function createSky(W, C) {
  const { G } = W, { gl } = G, air = createAir(W), DW = air.soft ? 768 : 1024, DH = air.soft ? 224 : 320, SLICES = 128;
  const cloud = G.program('cloud', FULL, CLOUD), sky = G.program('sky', FULL, SKY), moon = createMoon(W, C, air), line = createSkyline(W, C), wet = createWet(W, C, air, LIGHT), haze = createHaze(W, C, air), glints = createGlints(W, C, SLOPE);
  const dome = [0, 1, 2].map(() => G.target(G.tex(DW, DH, { wrap: gl.REPEAT }))); let slice = 0, seen = null, into = null;
  const common = { vp: null, inv: null, eye: null, fogCol: null, fogDen: 0, moonDir: null, moonCol: null, time: 0, nearFar: new Float32Array(2), domeA: dome[0].tex, domeB: dome[1].tex, phase: 0, ripple: air.ripple, grain: air.grain, ward: 1, open: 0, rainy: .6, pix: .001, wet: 1, dayK: new Float32Array([0, 1, 1, 1]), daySun: new Float32Array(4), dayZen: new Float32Array(3), dayHor: new Float32Array(3), dayGlow: new Float32Array(3) };
  // slices a..b of the panorama, as it will look at time t
  const paint = (into, a, b, t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, into.fbo); gl.viewport(0, 0, DW, DH); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); const x0 = Math.round(a/SLICES*DW), x1 = Math.round(b/SLICES*DW); gl.scissor(x0, 0, x1-x0, DH); const now = common.time; common.time = t; G.use(cloud, common); G.full(); common.time = now; gl.disable(gl.SCISSOR_TEST); };
  // the hour of the day, from W.light.day { k, glow, win, stars, zen, hor, sunSize }. By day moonDir and moonCol are the sun. Without it: the story night
  const day = L => { const h = L.day, K = common.dayK, S4 = common.daySun, k = h?.k ?? 0, low = k > 0 && h.sun === 0, d = low ? W.roam?.hours?.sunAt?.(h.hour ?? 0) ?? L.moonDir : L.moonDir, c = L.moonCol;   // in twilight and storm the hard light is the moon or nothing, but the sky still knows where the sun is
    K[0] = k; K[1] = k > 0 ? h.glow ?? 1 : 1; K[2] = k > 0 ? h.win ?? 1 : 1; K[3] = k > 0 ? h.stars ?? 1 : 1; const l = Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]) || 1; S4[0] = d[0]/l; S4[1] = d[1]/l; S4[2] = d[2]/l; S4[3] = .012*(h?.size ?? 1)*(S4[1] < .3 ? 1.8-S4[1]*2.67 : 1); const soft = 1.6/(1+.22*Math.max(c[0], c[1], c[2])); for (let i = 0; i < 3; i++) { common.dayZen[i] = h?.zen?.[i] ?? 0; common.dayHor[i] = h?.hor?.[i] ?? 0; common.dayGlow[i] = low ? 0 : c[i]*k*soft; } };
  const refresh = cam => { const L = W.light, d = L.moonDir; common.fogCol = L.fogCol; common.fogDen = L.fogDen; common.moonDir = d; common.moonCol = L.moonCol; common.wet = L.wet ?? 1; common.time = W.time; common.eye = cam.p; common.nearFar[0] = cam.near; common.nearFar[1] = cam.far; common.pix = 2*Math.tan(cam.fov/2)/(W.post?.scene?.h ?? G.canvas.height); const r = W.fx?.rain; common.rainy = wet.uniforms.rainy = typeof r === 'number' ? r : .6; day(L); };
  const TURN = 6, was = new Float64Array(5); let start = 0, era = 0, rush = -1, again = false; refresh(W.cam); paint(dome[0], 0, SLICES, 0); paint(dome[1], 0, SLICES, TURN);
  // another hour or another weather: both finished panoramas are painted anew at once, see prepare. A slowly moving sun is followed by the ordinary painting, a strip a frame
  const keep = () => { for (let i = 0; i < 3; i++) was[i] = common.daySun[i]; was[3] = common.dayK[0]; was[4] = common.dayGlow[0]; };
  const S = { open: 0, hurry: false, air, glints, moon, haze, wet, line, common, stats: { draws: 0 }, day: { dayK: common.dayK, daySun: common.daySun, dayZen: common.dayZen, dayHor: common.dayHor, dayGlow: common.dayGlow }, uniforms: { ...moon.uniforms, ripple: air.ripple, rainy: .6 },
    prepare(cam) {
      refresh(cam); S.uniforms.rainy = common.rainy; let s = 0, n = 0; for (const b of C.blocks) { s += b.power; n++; } common.ward = n ? s/n : 1; common.open = S.open;
      // if the sun has moved on meanwhile (somebody drags the slider), its strips do not fit together: then again, until it rests
      // twelve slices a picture, the first panorama and then the second, and each takes its place when it is whole. At once, where S.hurry says so: free roam begins, or a picture is taken
      if (rush >= 0 && !S.hurry) { const i = rush < SLICES ? 0 : 1, a = rush-i*SLICES, b = Math.min(SLICES, a+12); paint(dome[2], a, b, (era+i)*TURN); rush += b-a; if (b === SLICES) { const t = dome[i]; dome[i] = dome[2]; dome[2] = t; common.domeA = dome[0].tex; common.domeB = dome[1].tex; if (i) { rush = -1; again = true; } } moon.update(); haze.update(cam); wet.update(cam); return; }
      const want = Math.max(0, Math.min(1, (W.time-start)/TURN)); common.phase = want; const to = Math.min(SLICES, Math.ceil(want*SLICES)); if (to > slice && !(air.soft && to-slice < 16 && to < SLICES)) { const end = Math.min(to, slice+(air.soft ? SLICES : 12)); paint(dome[2], slice, end, (era+2)*TURN); slice = end; }
      if (want >= 1 && slice >= SLICES) { dome.push(dome.shift()); common.domeA = dome[0].tex; common.domeB = dome[1].tex; common.phase = 0; start = W.time; slice = 0; era++; keep(); }
      { const d = common.daySun, K = common.dayK, far = Math.abs(d[0]-was[0])+Math.abs(d[1]-was[1])+Math.abs(d[2]-was[2])+Math.abs(common.dayGlow[0]-was[4])*.2, k = again ? .13 : 1; if (S.hurry || K[0]+was[3] > 0 && (far > .3*k || Math.abs(K[0]-was[3]) > .12*k)) { if (S.hurry) { paint(dome[0], 0, SLICES, era*TURN); paint(dome[1], 0, SLICES, (era+1)*TURN); rush = -1; S.hurry = false; } else rush = 0; slice = 0; keep(); } again = false; }
      moon.update(); haze.update(cam); wet.update(cam); },
    draw(vp, cam) {
      common.vp = vp; common.inv = cam.inv; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      const U = W.light.uniforms(cam.p, true); if (U.daySun !== common.daySun) { U.daySun = common.daySun; U.dayGlow = common.dayGlow; }      // everybody who draws with LIGHT fades to the same day sky
      line.draw(common); wet.draw(common, U); if (cam.p[1] > -4.3) glints.draw(common); gl.depthMask(false); G.use(sky, common); G.full(); gl.depthMask(true); },
    after(cam) {
      const scene = W.post.scene; if (seen !== scene) { seen = scene; into ??= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.tex.tex, 0); }
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); haze.after(common, scene, into, wet.off ? W.post.black : wet.after(common, scene)); gl.depthMask(true); } };
  return S;
}
