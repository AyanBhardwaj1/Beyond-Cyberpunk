// Water and wet stone. Three parts: WET, a shader piece that makes an upward surface wet and says how much it mirrors; the flood itself (canals and
// the far harbour, one sheet); and the reflections, traced through the finished picture at a third of its size with a fallback for what the picture does not show.
// A surface asks for reflections by writing alpha = 1 - mirror. Alpha 1, which people and effects write, means none.
import { FULL } from '../engine/gl.js';
import { FOG, PANO, SEA } from './air.js';
import { small, fresh } from './haze.js';
// Uniforms: ripple, rainy (0..1), and LIGHT's time and wet. wetGround changes albedo and roughness and returns the mirror strength.
const RINGS = `vec2 rings(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.9+float(k)*.9)+float(k)*17.3,c=floor(q),f=q-c-.5;vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453);float a=fract(t/(.8+h.z*.7)+h.x*7.),r;f-=(h.xy-.5)*.5;r=length(f);float w=(r-a*.42)*30.;s+=f/(r+1e-3)*cos(w)*exp(-w*w*.3)*(1.-a)*(1.-a);}return s;}`;
export const WET = `uniform sampler2D ripple;uniform float rainy;
float puddles(vec2 p){float a=texture(ripple,p*.031).b*.62+texture(ripple,p*.117+.31).a*.38;return smoothstep(.50,.64,a);}
float wetGround(vec3 p,vec3 n,inout vec3 alb,inout float rough){float up=smoothstep(.72,.95,n.y)*wet;if(up<=0.)return 0.;float q=puddles(p.xz),w=texture(ripple,p.xz*.43).a,f=smoothstep(.76,.50,rough)*mix(.30,1.,smoothstep(.950,.997,n.y));
alb*=mix(1.,mix(.62-.14*w,.30,q),up);rough=mix(rough,mix(rough*.55+.12*w,.07,q),up);return up*mix(.14+.50*f*(.45+1.1*w),.82,q);}`;
// slope of the water, and of the film on wet stone. d: distance from the eye
export const SLOPE = `${RINGS}
vec2 rip(vec2 u){return texture(ripple,u).rg*2.-1.;}
vec3 waterN(vec2 p,float d){vec2 s=rip(p*.043+time*vec2(.006,.011))*.55+rip(p*.121-time*vec2(.017,.009))*.5+rip(p.yx*.37+time*vec2(.03,-.041))*.35;s*=.050+.03*smoothstep(40.,400.,d);if(d<30.)s+=rings(p,time)*.10*rainy*(1.-d/30.);return normalize(vec3(-s.x,1.,-s.y));}
vec3 filmN(vec2 p,float m,float d){float q=smoothstep(.40,.75,m);vec2 s=(rip(p*.61)+rip(p.yx*1.7))*.030*(1.-q)+rip(p*.23+time*.02)*.004*q;if(d<22.)s+=rings(p*1.3,time)*.11*rainy*q*(1.-d/22.);return normalize(vec3(-s.x,1.,-s.y));}`;
const SEA_VS = `uniform mat4 vp;uniform vec3 eye;out vec3 wp;void main(){vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);wp=vec3(eye.x+q.x*880.,${SEA.toFixed(3)},eye.z+q.y*880.);gl_Position=vp*vec4(wp,1.);}`;
const seaFS = LIGHT => `${/fogTint/.test(LIGHT) ? LIGHT : LIGHT.replace(/vec3 fogged\([\s\S]*$/, '')+FOG}${SLOPE.replace('vec2 rip', 'uniform sampler2D ripple;uniform float rainy;vec2 rip')}
in vec3 wp;out vec4 o;void main(){float d=distance(wp,eye);vec3 N=waterN(wp.xz,d),V=(eye-wp)/d;float foam=0.;if(d<110.){float scum=texture(ripple,wp.xz*.019+time*.0011).b*.6+texture(ripple,wp.xz*.083-time*.0017).a*.4;foam=smoothstep(.56,.74,scum)*smoothstep(110.,30.,d);}
vec3 alb=mix(vec3(.008,.040,.045),vec3(.044,.054,.040),foam),c=alb*(ambient(N)*1.5+moonCol*max(dot(N,moonDir),0.)*.5+vec3(.05,.075,.085));
if(dayK.x>0.)c=mix(c,mix(vec3(.0032,.0090,.0058),vec3(.0085,.0125,.0098),foam)*(dayGlow*max(daySun.y,0.)*.75+mix(dayHor,dayZen,.6)*.8),dayK.x);
o=vec4(fogged(c,wp),.04+.26*foam);}`;
export const NS = 14, NA = NS+2;                // places for signs near by, and two more for great signs
const TRACE = `uniform highp sampler2D scene,depthMap;uniform sampler2D ripple,domeA,domeB;uniform mat4 vp,inv;uniform vec2 nearFar,full;uniform vec3 eye,fogCol;uniform float fogDen,time,rainy,phase,open;
uniform vec4 sgC[${NA}],sgR[${NA}];uniform vec3 sgE[${NA}];uniform int sgN,steps;out vec4 o;
${FOG}${SLOPE}${/* a look at the painted sky */''}
${PANO}
vec3 skyIn(vec3 d){float y=max(d.y,0.);vec2 u=pano(d);vec4 c=mix(textureLod(domeA,u,0.),textureLod(domeB,u,0.),phase);vec3 h=fogTint(d),n=mix(fogCol*vec3(.5,.56,.64)*c.a+c.rgb,h,exp(-y*9.));return dayK.x>0.?mix(n,mix(dayAir(d)*c.a+c.rgb,h,exp(-y*14.)),dayK.x):n;}
float lin(float z){return 2.*nearFar.x*nearFar.y/(nearFar.y+nearFar.x-(z*2.-1.)*(nearFar.y-nearFar.x));}
// the picture where a ray lands: two reads, the brighter counting less, so a thin spark or raindrop cannot turn into speckle
vec3 seen(vec2 u){vec3 a=clamp(textureLod(scene,u-1.2/full,0.).rgb,0.,4.5),b=clamp(textureLod(scene,u+1.2/full,0.).rgb,0.,4.5);float x=1./(1.+max(a.r,max(a.g,a.b))*1.5),y=1./(1.+max(b.r,max(b.g,b.b))*1.5);return(a*x+b*y)/(x+y);}
float at(vec2 u){return lin(textureLod(depthMap,u,0.).r);}
void main(){ivec2 px=min(ivec2(gl_FragCoord.xy)*3+1,ivec2(full)-1);float al=texelFetch(scene,px,0).a;o=vec4(0.);if(al>.993)return;
vec2 uv=(vec2(px)+.5)/full;float z=texelFetch(depthMap,px,0).r;vec4 h=inv*vec4(vec3(uv,z)*2.-1.,1.);vec3 P=h.xyz/h.w,V=eye-P;float d=length(V),m=1.-al;V/=d;bool sea=P.y<${(SEA+.06).toFixed(2)};
vec3 N=sea?waterN(P.xz,d):filmN(P.xz,m,d);float nv=max(dot(N,V),0.),F=sea?mix(mix(.22,.05,dayK.x),1.,pow(1.-nv,mix(3.6,4.4,dayK.x))):mix(.10,1.,pow(1.-nv,3.2));vec3 R=reflect(-V,N);R.y=max(R.y,.012);R=normalize(R);
// walk the ray in the picture: straight in screen space, 1/w linear along it. It starts one pixel above the surface: a depth belongs to the middle of a pixel, and nearer than that a flat ray meets the water it has just left (a regular pattern of dots)
vec4 A=vp*vec4(P+N*(.02+d*1.2/full.y),1.),D=vp*vec4(R,0.);float L=sea?320.:110.;if(A.w+D.w*L<.3)L=(.3-A.w)/D.w;vec4 B=A+D*L;vec2 a=A.xy/A.w*.5+.5,b=B.xy/B.w*.5+.5,e=b-a;
vec2 lim=mix(a,1.-a,step(0.,e))/max(abs(e),1e-5);float S=min(1.,min(lim.x,lim.y)),wa=1./A.w,wb=1./B.w,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s0=0.,hit=-1.;
S=min(S,1.);const int K=10;if(steps>0)for(int i=0;i<K;i++){float g=(float(i)+.35+j*.65)/float(K),s=S*g*g*(1.6-.6*g),w=1./mix(wa,wb,s),q=at(a+e*s),t=w-q;if(t>0.){float w0=1./mix(wa,wb,s0);if(t<abs(w-w0)*1.2+.35+q*.012){hit=s;break;}}s0=s;}
vec3 c=vec3(0.);float T=16.,on=0.;
if(hit>0.){float lo=s0,hi=hit;for(int i=0;i<3;i++){float s=(lo+hi)*.5;if(1./mix(wa,wb,s)>at(a+e*s))hi=s;else lo=s;}vec2 u=a+e*hi;float w=1./mix(wa,wb,hi);T=(w-A.w)/D.w;if(!(T>0.))T=distance(A.w,w);c=seen(u);if(sea){float M=max(c.r,max(c.g,c.b));c*=min(1.,1.5/max(M,1e-3));}vec2 r=min(u,1.-u);on=smoothstep(0.,.05,min(r.x*1.4,r.y));}
if(on<1.){                                                                     // the picture does not show it: the sky, the glow of walls, and the nearest signs worked out exactly
vec3 k=mix(fogTint(vec3(R.x,.08,R.z))*.9,skyIn(R),open*smoothstep(.15,.75,R.y)+step(9.,-P.y));if(sea)k=mix(k,skyIn(R),smoothstep(60.,240.,d));if(sea&&dayK.x>0.){float g=max(dot(R,daySun.xyz),0.);k+=dayGlow*(2.2*pow(g,900.)+.35*pow(g,90.));}float bl=sea?.05:mix(.20,.05,smoothstep(.3,.8,m));
for(int i=0;i<sgN&&!sea;i++){vec3 q=sgC[i].xyz-P;vec4 r=sgR[i];float dn=R.z*r.x-R.x*r.y;if(abs(dn)<.03)continue;float t=(q.z*r.x-q.x*r.y)/dn;if(t<.2)continue;vec3 y=R*t-q;float s=.04+t*bl,hw=sgC[i].w,hh=r.z,u=abs(dot(y.xz,r.xy)),v=abs(y.y);k+=sgE[i]*smoothstep(hw+s,hw-s,u)*smoothstep(hh+s*2.5,hh-s*1.2,v)*min(1.,hw/s)*min(1.,hh/(s*1.8))*exp(-t*r.w);}
c=mix(k,c,on);}
float rough=sea?.10+.12*smoothstep(20.,200.,d):mix(.62,.10,smoothstep(.28,.72,m)),blur=rough*T/(T+d)*full.y*.06;
o=vec4(c*F*fogClear(P)*m,1.+clamp(blur,0.,42.));}`;
// wet stone smears a reflection downwards, not sideways: one upright blur, fed only by other wet pixels
const SMEAR = `uniform highp sampler2D src;uniform vec2 px;in vec2 uv;out vec4 o;void main(){vec4 m=textureLod(src,uv,0.);o=vec4(0.);if(m.a<.5)return;float r=m.a-1.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 c=m.rgb;float n=1.;
if(r>.6)for(int i=1;i<=4;i++){float t=(float(i)+j*.6)/4.,w=exp(-t*t*2.);vec2 d=vec2((mod(float(i),2.)-.5)*.10*r,r*t)*px;vec4 a=textureLod(src,uv+d,0.),b=textureLod(src,uv-d,0.);float u=w*step(.5,a.a),v=w*step(.5,b.a);c+=a.rgb*u+b.rgb*v;n+=u+v;}
o=vec4(c/n,1.);}`;
export function createWet(W, C, air, LIGHT) {
  const { G } = W, { gl } = G, sea = G.program('sea', SEA_VS, seaFS(LIGHT)), trace = G.program('wetTrace', 'void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,1.,1.);}', TRACE), smear = G.program('wetSmear', FULL, SMEAR), hold = {};
  // the signs, as upright rectangles, for reflections of what is off the picture
  const signs = []; { const boards = C.solid.boxes.filter(b => b.kind === 'sign'), used = new Set(); for (const l of C.lamps) { if (l.kind !== 'sign') continue; let best = null, q = 4; for (const b of boards) { const d = (b.c[0]-l.p[0])**2+(b.c[1]-l.p[1])**2+(b.c[2]-l.p[2])**2; if (d < q) { q = d; best = b; } } if (!best || used.has(best)) continue; used.add(best); const wide = best.h[0] >= best.h[2]; signs.push({ l, c: best.c, rx: wide ? best.cos : best.sin, rz: wide ? -best.sin : best.cos, hw: Math.max(best.h[0], best.h[2]), hh: best.h[1], see: 1, to: 1 }); } }
  for (const l of C.lamps) if (l.kind === 'lantern' || l.kind === 'lamp') signs.push({ l, c: l.p, rx: 1, rz: 0, hw: .20, hh: .32, see: 1, to: 1, ball: true });
  const sgC = new Float32Array(NA*4), sgR = new Float32Array(NA*4), sgE = new Float32Array(NA*3), pick = new Array(NS).fill(null), score = new Float32Array(NS), from = [0, 0, 0], to = [0, 0, 0]; let turn = 0;
  const own = { scene: null, depthMap: null, ripple: air.ripple, full: new Float32Array(2), sgC, sgR, sgE, sgN: 0, open: .5, steps: 1, src: null, px: new Float32Array(2) };
  // great signs, hung high on the towers: the two that look largest have places of their own, up to 170 m away.
  // One entry: { l: { power 0..1, color: [r, g, b] }, c: [x, y, z] of its middle, rx, rz: unit direction along its width, hw, hh: half width and half height, glow: brightness of the whole face, usual .8 }
  // Others push the short entry above. The numbers that change stand in arrays of our own, so an entry never grows new fields
  const great = [], MOST = 32, SEE = new Float64Array(MOST).fill(1), CLEAR = new Float64Array(MOST).fill(1); let tick = 0;
  return { uniforms: { ripple: air.ripple, rainy: .6 }, signs, great, off: false,
    // choose the signs that matter most near the camera; two sight lines a frame keep out those behind walls
    update(cam) {
      const p = cam.p, f = 9, x = p[0]+cam.dir[0]*f, y = p[1]+cam.dir[1]*f*.5, z = p[2]+cam.dir[2]*f; let n = 0; if (p[1] > 90) { own.sgN = 0; return; }
      for (let i = 0; i < signs.length; i++) { const s = signs[i], dx = s.c[0]-x, dy = s.c[1]-y, dz = s.c[2]-z, q = dx*dx+dy*dy+dz*dz; if (q > 3600 || s.l.power < .02) continue; if (s.ball) { const u = s.c[0]-p[0], v = s.c[2]-p[2], g = Math.sqrt(u*u+v*v) || 1; s.rx = -v/g; s.rz = u/g; } s.see += (s.to-s.see)*.12; const k = s.l.power*Math.min(1.6, Math.sqrt(s.hw*s.hh))/(q+Math.max(0, dy)*dy*2+30); if (n === NS && k <= score[NS-1]) continue; let j = n < NS ? n++ : NS-1; while (j > 0 && score[j-1] < k) { score[j] = score[j-1]; pick[j] = pick[j-1]; j--; } score[j] = k; pick[j] = s; }
      for (let k = 0; k < 2 && n; k++) { const s = pick[turn++%n]; for (let i = 0; i < 3; i++) from[i] = s.c[i]; const nx = -s.rz, nz = s.rx, g = (p[0]-s.c[0])*nx+(p[2]-s.c[2])*nz > 0 ? .5 : -.5; from[0] += nx*g; from[2] += nz*g; to[0] = p[0]; to[1] = p[1]; to[2] = p[2]; s.to = C.solid.clear(from, to, glass) ? 1 : 0; }
      const cut = n === NS ? score[NS-1] : 0; for (let i = 0; i < n; i++) { const s = pick[i], k = (C.sky?.day?.dayK[1] ?? 1)*s.l.power*s.see*Math.min(1, (score[i]-cut)/(score[i]*.3))*2.6, c = s.l.color; sgC[i*4] = s.c[0]; sgC[i*4+1] = s.c[1]; sgC[i*4+2] = s.c[2]; sgC[i*4+3] = s.hw; sgR[i*4] = s.rx; sgR[i*4+1] = s.rz; sgR[i*4+2] = s.hh; sgE[i*3] = c[0]*k; sgE[i*3+1] = c[1]*k; sgE[i*3+2] = c[2]*k; sgR[i*4+3] = .02; }
      let i0 = -1, i1 = -1, k0 = 0, k1 = 0, k2 = 0; const G = Math.min(MOST, great.length), px = p[0], py = p[1], pz = p[2];
      for (let i = 0; i < G; i++) { const s = great[i], dx = s.c[0]-px, dy = s.c[1]-py, dz = s.c[2]-pz, q = dx*dx+dy*dy+dz*dz; SEE[i] += (CLEAR[i]-SEE[i])*.08; if (q > 28900 || s.l.power < .02) continue; const k = s.hw*s.hh/(q+400); if (k > k0) { k2 = k1; k1 = k0; i1 = i0; k0 = k; i0 = i; } else if (k > k1) { k2 = k1; k1 = k; i1 = i; } else if (k > k2) k2 = k; }
      tick++; for (let j = 0; j < 2; j++) { const i = j ? i1 : i0; if (i < 0) break; const s = great[i], c = s.c, dx = px-c[0], dy = py-c[1], dz = pz-c[2], rank = j ? k1 : k0;
        if ((tick&3) === j) { const g = dz*s.rx-dx*s.rz > 0 ? 1.5 : -1.5; from[0] = c[0]-s.rz*g; from[1] = c[1]; from[2] = c[2]+s.rx*g; to[0] = px; to[1] = py; to[2] = pz; CLEAR[i] = C.solid.clear(from, to, glass) ? 1 : 0; }
        const far = (170-Math.sqrt(dx*dx+dy*dy+dz*dz))/40, lead = (rank-k2)/(rank*.3), k = (C.sky?.day?.dayK[1] ?? 1)*s.l.power*SEE[i]*(s.glow ?? .8)*(far < 1 ? far : 1)*(lead < 1 ? lead : 1), col = s.l.color, n4 = n*4, n3 = n*3;
        sgC[n4] = c[0]; sgC[n4+1] = c[1]; sgC[n4+2] = c[2]; sgC[n4+3] = s.hw; sgR[n4] = s.rx; sgR[n4+1] = s.rz; sgR[n4+2] = s.hh; sgR[n4+3] = .004; sgE[n3] = col[0]*k; sgE[n3+1] = col[1]*k; sgE[n3+2] = col[2]*k; n++; }
      own.sgN = n; },
    draw(common, light) { G.use(sea, light); G.set(sea, common); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLES, 0, 6); },
    // reflections, a third of the size and already multiplied by how much each place mirrors. haze.js lays them over the picture in its one pass
    after(common, scene) {
      const w = Math.max(1, Math.floor(scene.w/3)), h = Math.max(1, Math.floor(scene.h/3)), a = small(W, hold, 'wetA', w, h), b = small(W, hold, 'wetB', w, h); own.steps = W.post.tier === 0 ? 0 : 1;
      gl.disable(gl.BLEND); own.scene = scene.tex; own.depthMap = scene.depth; own.full[0] = scene.w; own.full[1] = scene.h; G.bind(a); fresh(gl); G.use(trace, common); G.set(trace, own); G.full();
      own.src = a.tex; own.px[0] = 1/w; own.px[1] = 1/h; G.bind(b); fresh(gl); G.use(smear, own); G.full(); return b.tex; } };
}
const glass = b => b.kind === 'sign' || b.kind === 'rail' || b.kind === 'post';
