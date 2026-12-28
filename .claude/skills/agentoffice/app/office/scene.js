// The office room: baked light, box-projected reflections, skyline, glass, sun shafts, screens and people.
import { FULL } from '../engine/gl.js';
import { m4, v3 } from '../engine/math.js';
import { BOT_VS, BOT_FS } from './bots.js';
import { CAST, ORDER } from './cast.js';

const ROOM = `const vec3 RMIN=vec3(0.,0.,-15.),RMAX=vec3(24.,3.7,0.);const vec3 SUN=normalize(vec3(.80,.27,-.55));const vec3 SUNC=vec3(1.,.60,.30)*2.39;
vec3 boxed(vec3 p,vec3 r,vec3 c){vec3 q=clamp(p,RMIN+.02,RMAX-.02);vec3 a=(RMAX-q)/r,b=(RMIN-q)/r,m=max(a,b);float d=min(m.x,min(m.y,m.z));return q+r*d-c;}
// How much direct sun reaches p, worked out from the window frame itself.
float sunAt(vec3 p){float tx=(24.-p.x)/SUN.x,tz=(p.z+15.)/-SUN.z;float t=min(tx,tz);if(t<0.)return 0.;vec3 h=p+SUN*t;float s=.012+t*.010;
float v=smoothstep(.10-s,.10+s,h.y)*(1.-smoothstep(3.56-s,3.56+s,h.y));v*=1.-smoothstep(.05+s,.03-s,abs(h.y-2.75))*.9;
float a=tx<tz?mod(-h.z+1.25,2.5)-1.25:mod(h.x+1.2,2.4)-1.2;v*=smoothstep(.055-s,.055+s,abs(a));float c=max(abs(h.x-24.),abs(h.z+15.));return v*smoothstep(.28-s,.28+s,c);}`;
const SKYF = `uniform sampler2D sky;vec3 skyAt(vec3 d){float az=atan(-d.z,d.x),el=asin(clamp(d.y,-1.,1.));vec2 t=vec2(az/6.2831853+.5,1.-clamp((el*57.29578+40.)/80.,.002,.998));vec3 c=textureLod(sky,t,0.).rgb;return c*c*6.;}`;

const STATIC_VS = `layout(location=0) in vec3 aP;layout(location=1) in uint aM;layout(location=2) in vec4 aN;layout(location=3) in vec2 aU;layout(location=4) in vec4 aL;
uniform mat4 vp;uniform vec3 lo,hi;out vec3 P,N;out vec2 U;out vec4 L;flat out int M;void main(){P=mix(lo,hi,aP);N=aN.xyz;U=aU/512.;L=aL;M=int(aM);gl_Position=vp*vec4(P,1.);}`;
const STATIC_FS = `${ROOM}
uniform sampler2D lm;uniform sampler2DArray surf;uniform samplerCube env;uniform vec4 mA[40],mB[40];uniform vec3 eye,envC;uniform int vlit;uniform float lmax,refl;
in vec3 P,N;in vec2 U;in vec4 L;flat in int M;out vec4 o;
void main(){vec4 A=mA[M],B=mB[M];vec3 n=normalize(N),v=normalize(eye-P);vec3 g=normalize(cross(dFdx(P),dFdy(P)));if(dot(g,v)<0.)g=-g;if(dot(n,g)<0.)n=-n;
// thin metal shells are smoothed across their rims; trust the real surface where the two disagree, or reflections fold
if(B.x>.5)n=normalize(mix(g,n,smoothstep(.45,.92,dot(n,g))));
vec3 l=vlit==1?L.rgb:texture(lm,vec2(L.x,1.-L.y)).rgb;l=l*l*lmax;
if(B.y>0.){o=vec4(A.rgb*B.y,1.);return;}
vec2 W=M==2?U.yx:U;vec2 uv=W/B.w;vec4 s=texture(surf,vec3(uv,B.z));vec3 alb=A.rgb;float rough=A.w;
if(B.z>.5){alb*=s.r/.7;rough=clamp(rough+(s.a-.5)*(M==0?.35:.9),.06,1.);
vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 d1=dFdx(W),d2=dFdy(W);vec3 a=cross(dp2,n),b=cross(n,dp1);vec3 T=a*d1.x+b*d2.x,Bt=a*d1.y+b*d2.y;float k=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-12));
vec2 q=s.gb*2.-1.;float far=1./(1.+dot(eye-P,eye-P)*.035);n=normalize(n+(T*q.x+Bt*q.y)*k*(M==0?.30:.55)*far);rough=mix(clamp(rough+.10,0.,1.),rough,far);}
// grain finer than a pixel would sparkle, so widen the highlights and reflections by how fast the surface turns
vec3 dx=dFdx(n),dy=dFdy(n);float a2=min(pow(max(rough,.12),4.)+min(dot(dx,dx)+dot(dy,dy),.30),1.);
if(B.z>.5)rough=max(rough,pow(a2,.25));float nv=max(dot(n,v),.02);vec3 F0=mix(vec3(.04),alb,B.x);vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
vec3 dif=alb*(1.-B.x)*l;float lum=dot(l,vec3(.3,.6,.1));float occ=clamp(lum*3.2+.04,0.,1.);occ=mix(occ,max(occ,.75),B.x);
vec3 r=reflect(-v,n);vec3 e=textureLod(env,boxed(P,r,envC),rough*6.5+(M==0?.9:0.)).rgb;if(M==0)e*=2.2/max(2.2,max(e.r,e.g));
// direct sun highlight, only where the bake says sun lands
vec3 h=normalize(SUN+v);float nh=max(dot(n,h),0.),nl=max(dot(n,SUN),0.);float D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));
vec3 sun=SUNC*3.14159*F*D*nl/(4.*max(nv*nl,.05)+.05)*sunAt(P+n*.01);
o=vec4(dif+refl*(e*F*occ+min(sun,vec3(14.))*step(.12,lum)),1.);}`;

const SKY_FS = `${SKYF}uniform mat4 ivp;uniform vec3 eye;in vec2 uv;out vec4 o;void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);o=vec4(skyAt(normalize(a.xyz/a.w-eye))*.92,1.);}`;

const GLASS_VS = `uniform mat4 vp;uniform vec3 c,ux,uy;out vec3 P;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;P=c+ux*q.x+uy*q.y;gl_Position=vp*vec4(P,1.);}`;
const GLASS_FS = `${ROOM}uniform samplerCube env;uniform vec3 eye,envC,nrm;in vec3 P;in vec2 q;out vec4 o;
void main(){vec3 v=normalize(eye-P);vec3 n=dot(nrm,v)<0.?-nrm:nrm;float f=.045+.8*pow(1.-max(dot(n,v),0.),5.);vec3 e=textureLod(env,boxed(P,reflect(-v,n),envC),.6).rgb;o=vec4(e*f+vec3(.004,.006,.006),f*.55+.03);}`;

const SCREEN_FS = `uniform sampler2D img;uniform float gain,mask,op;uniform vec3 tint;in vec3 P;in vec2 q;out vec4 o;void main(){vec2 t=q*.5+.5;vec4 c=texture(img,vec2(t.x,1.-t.y));vec3 l=pow(c.rgb,vec3(2.2))*gain*tint;if(mask>1.5){o=vec4(l,c.a)*op;return;}if(mask>.5){o=vec4(l*c.a,0.);return;}
o=vec4(l+vec3(.004,.005,.007),1.);}`;

const PEOPLE_VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aO;layout(location=3) in uvec4 aM;layout(location=4) in uvec4 aB;layout(location=5) in vec4 aW;
uniform mat4 vp,bones[18];out vec3 P,N,B;out float O;flat out int M;void main(){mat4 m=bones[aB.x]*aW.x+bones[aB.y]*aW.y+bones[aB.z]*aW.z+bones[aB.w]*aW.w;vec4 w=m*vec4(aP,1.);P=w.xyz;N=mat3(m)*aN;B=aP;O=aO;M=int(aM.x);gl_Position=vp*w;}`;
const PEOPLE_FS = `${ROOM}uniform vec3 sh[9],pal[10],eye,envC,eyeL,eyeR_,gaze,mouthC;uniform float eyeR,blink,mOpen,mSmile,hs,warm,fill;uniform samplerCube env;in vec3 P,N,B;in float O;flat in int M;out vec4 o;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 irr(vec3 n){return max(sh[0]+sh[1]*n.y+sh[2]*n.z+sh[3]*n.x+sh[4]*n.x*n.y+sh[5]*n.y*n.z+sh[6]*(3.*n.z*n.z-1.)+sh[7]*n.x*n.z+sh[8]*(n.x*n.x-n.y*n.y),vec3(.003));}
void main(){vec3 n=normalize(N),v=normalize(eye-P);vec3 alb=pal[M];float rough=.85,spec=.04,sheen=0.,sss=0.;bool shiny=false;float ao=O;
if(M==0){sss=1.;rough=.48;float t=vn(B*70.);alb*=.95+.10*t;float ck=smoothstep(.034,.006,length((B-vec3(sign(B.x)*.043*hs,mouthC.y+.034*hs,.060*hs))*vec3(1.,1.15,.8)));alb=mix(alb,alb*vec3(1.18,.80,.74),ck*.55);
 vec2 m=vec2(B.x/(.0245*hs),(B.y-mouthC.y)/(.0245*hs));if(B.z>mouthC.z-.035&&abs(m.x)<1.7&&abs(m.y)<1.4){float cy=mSmile*(m.x*m.x*.42-.10);float w=1.+mSmile*.18;float e=max(1.-m.x*m.x/(w*w),0.);float d=m.y-cy;
  float lip=smoothstep(.34+mOpen*.35,.12,abs(d)*(.7+.3/max(e,.15)))*smoothstep(0.,.25,e);alb=mix(alb,alb*vec3(.86,.52,.50),lip*.62);
  float op=mOpen*.52*sqrt(e);float in_=smoothstep(.05,-.03,abs(d+op*.25)-op)*step(.02,mOpen);float ln=smoothstep(.085,.025,abs(d))*smoothstep(0.,.12,e);
  alb=mix(alb,alb*.28,ln*(1.-in_)*.85);vec3 ins=vec3(.055,.012,.012);if(d+op*.25>op*.38)ins=vec3(.72,.68,.62)*step(abs(m.x),w*.72);else if(d+op*.25<-op*.35)ins=vec3(.42,.10,.09);alb=mix(alb,ins,in_);if(in_>.5){sss=0.;ao*=.7;}}}
else if(M==1||M==9){float k=vn(B*vec3(420.,420.,420.));float rib=sin(B.x*900.)*sin(B.y*900.+B.z*500.);n=normalize(n+(vec3(vn(B*310.),vn(B*310.+7.),vn(B*310.+13.))-.5)*.28);alb*=.80+.28*k+.05*rib;sheen=.55;}
else if(M==2){float s=vn(vec3(B.x*260.,B.y*46.,B.z*260.));n=normalize(n+(vec3(s,0.,vn(vec3(B.x*260.+9.,B.y*46.,B.z*260.)))-.5)*.42);alb*=.72+.5*s;rough=.62;spec=.035;sheen=.12;}
else if(M==3){vec3 ec=B.x>0.?eyeL:eyeR_;vec3 d=normalize(B-ec);float a=acos(clamp(dot(d,normalize(gaze+vec3(B.x>0.?-.035:.035,0.,0.))),-1.,1.));vec3 iris=pal[3];float ir=smoothstep(.56,.52,a);vec3 g=d-gaze*dot(d,gaze);float ray=.75+.5*vn(vec3(atan(g.y,g.x)*7.,a*6.,1.));
 alb=mix(vec3(.74,.70,.66),iris*3.0*ray*(1.-.62*smoothstep(.36,.54,a)),ir);alb=mix(alb,vec3(.004),smoothstep(.25,.21,a));float sh_=smoothstep(.0135,.0045,(ec.y+.0125)-B.y);ao*=.62+.38*sh_;rough=.05;shiny=true;
 float lid=mix(.0145,-.0135,blink)*hs/1.13;float y=B.y-ec.y;if(y>lid){alb=pal[0]*.92;rough=.5;shiny=false;sss=1.;alb*=1.-.55*smoothstep(.0022,0.,y-lid);}}
else if(M==4){alb*=.80+.30*vn(B*vec3(380.,380.,380.));sheen=.25;}else if(M==5){rough=.55;}else if(M==6){rough=.46;spec=.07;}else if(M==7){alb*=.80+.32*vn(B*340.);sheen=.3;}else if(M==8){rough=.4;shiny=true;}
float nv=max(dot(n,v),.02),ndl=dot(n,SUN);float sv=sunAt(P+n*.015)*warm;
vec3 amb=irr(n)*ao;if(sss>0.)amb=mix(amb,irr(normalize(n+v*.6))*ao*vec3(1.10,.96,.90),.4);
float wr=sss*.32;vec3 dl=SUNC*sv*mix(vec3(max(ndl,0.)),pow(vec3(clamp((ndl+wr)/(1.+wr),0.,1.)),vec3(1.,1.55,1.9)),sss)*mix(1.,ao,.5);
vec3 kd=normalize(v+vec3(0.,.55,0.)+cross(v,vec3(0.,1.,0.))*.75);float kl=clamp((dot(n,kd)+.35)/1.35,0.,1.);vec3 c=alb*(amb+dl+vec3(1.02,.90,.78)*kl*kl*ao*fill);c+=sheen*mix(alb,vec3(dot(alb,vec3(.33))),.35)*pow(1.-nv,3.)*(irr(n)*ao+SUNC*sv*.35*max(dot(-v,SUN)*.5+.5,0.))*1.6;
vec3 h=normalize(SUN+v);float a2=pow(max(rough,.09),4.),nh=max(dot(n,h),0.);float D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));float F=spec+(1.-spec)*pow(1.-max(dot(v,h),0.),5.);c+=SUNC*3.14*sv*max(ndl,0.)*D*F*.25/max(nv*max(ndl,.1),.12)*ao;
vec3 e=textureLod(env,boxed(P,reflect(-v,n),envC),rough*6.5).rgb;float fr=spec+(max(1.-rough,spec)-spec)*pow(1.-nv,5.);c+=e*fr*ao*(shiny?1.:.75);
if(M==3&&shiny){float g=pow(max(dot(reflect(-v,normalize(B.x>0.?n:n)),normalize(vec3(.35,.55,.6)*vec3(sign(v.x)*.6,1.,sign(v.z))+v*.6)),0.),240.);c+=vec3(1.9,1.75,1.5)*g*ao;}
o=vec4(c,1.);}`;

const SHAFT_FS = `${ROOM}uniform sampler2D depth;uniform mat4 ivp;uniform vec3 eye;uniform float time;in vec2 uv;out vec4 o;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float z=texture(depth,uv).r;vec4 a=ivp*vec4(uv*2.-1.,z*2.-1.,1.);vec3 p=a.xyz/a.w,d=p-eye;float L=min(length(d),17.);d=normalize(d);
float j=ign(gl_FragCoord.xy),s=0.;const int N=22;float st=L/float(N);for(int i=0;i<N;i++){vec3 q=eye+d*st*(float(i)+j);if(q.x>23.9||q.z<-14.9||q.x<0.||q.z>0.)break;s+=sunAt(q)*(.75+.25*sin(q.x*1.3+q.y*2.1+time*.12)*sin(q.z*1.1-time*.09));}
float m=dot(d,SUN);float ph=.32+1.9*pow(max(m*.5+.5,0.),7.);o=vec4(SUNC*s*st*.0040*ph,1.);}`;
const BLUR_FS = `uniform sampler2D src;uniform vec2 px;in vec2 uv;out vec4 o;void main(){vec3 c=vec3(0.);for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)c+=texture(src,uv+(vec2(x,y)-.5)*px).rgb;o=vec4(c/16.,1.);}`;
const MOTE_VS = `${ROOM}uniform mat4 vp;uniform vec3 eye;uniform float time,ph;out float A;float h(float n){return fract(sin(n)*43758.5453);}
void main(){float i=float(gl_VertexID);vec3 s=vec3(h(i),h(i+31.7),h(i+77.1));vec3 bx=vec3(9.,3.6,9.);vec3 p=s*bx+vec3(sin(time*.11+i)*.3,-time*.018+sin(time*.17+i*2.)*.12,cos(time*.09+i*1.7)*.3);vec3 b=eye-bx*.5;b.y=0.;p=b+mod(p-b,bx);
gl_Position=vp*vec4(p,1.);float d=distance(p,eye);A=sunAt(p)*smoothstep(.35,1.1,d)*smoothstep(4.6,2.2,d)*(.35+.65*h(i+5.));gl_PointSize=clamp(ph*.0035/d,1.,5.);}`;
const MOTE_FS = `in float A;out vec4 o;void main(){float r=length(gl_PointCoord-.5);float a=A*smoothstep(.5,.1,r);o=vec4(vec3(1.,.68,.40)*a*1.1,0.);}`;

export async function loadScene(G, L, base) {
  const { gl } = G, A = base;
  const [meta, people] = await Promise.all([L.json(A+'office.json'), L.json(A+'people/people.json')]);
  const ids = Object.keys(people.people).filter(i => CAST[i] && meta.desks[i]);     // a desk needs both a person and a place
  const [floorB, roomB, propsB, floorI, roomI, skyI, surfI, ...bins] = await Promise.all([L.bin(A+'floor.bin', 640), L.bin(A+'room.bin', 1.05e6), L.bin(A+'props.bin', 4.9e6), L.image(A+'floor.webp', 2e5), L.image(A+'room.webp', 4e5), L.image(A+'skyline.webp', 1.5e6), L.image(A+'surfaces.webp', 1.4e6), ...ids.map(i => L.bin(`${A}people/${i}.bin`, 1.25e6))]);
  const pr = { stat: G.program('static', STATIC_VS, STATIC_FS), sky: G.program('sky', FULL, SKY_FS), glass: G.program('glass', GLASS_VS, GLASS_FS), screen: G.program('screen', GLASS_VS, SCREEN_FS), people: G.program('people', PEOPLE_VS, PEOPLE_FS), shaft: G.program('shaft', FULL, SHAFT_FS), blur: G.program('blur', FULL, BLUR_FS), mote: G.program('mote', MOTE_VS, MOTE_FS), bot: G.program('bot', BOT_VS, BOT_FS(ROOM)) };
  const stat = (b, vlit) => G.mesh(b.verts, b.index, 20, [[0, 3, gl.UNSIGNED_SHORT, true, 0], [1, 1, gl.UNSIGNED_SHORT, false, 6, true], [2, 4, gl.BYTE, true, 8], [3, 2, gl.SHORT, false, 12], vlit ? [4, 4, gl.UNSIGNED_BYTE, true, 16] : [4, 2, gl.UNSIGNED_SHORT, true, 16]]);
  const M = { floor: stat(floorB), room: stat(roomB), props: stat(propsB, true) };
  const lmT = { floor: G.imageTex(floorI, { mips: true }), room: G.imageTex(roomI, { mips: false }) }, sky = G.imageTex(skyI, { wrap: gl.REPEAT });
  const surf = surfaceArray(G, surfI);
  const TILE = [1, 2, 1, 2, 3, .5, .3, .5, 2.2], mA = new Float32Array(160), mB = new Float32Array(160);
  meta.materials.forEach((m, i) => { mA.set([...m.color, m.rough], i*4); mB.set([m.metal, m.emit, m.tex, TILE[m.tex]], i*4); });
  const envC = [13.6, 1.75, -9.9];
  const drawStatic = (vp, eye, env, refl) => {
    G.use(pr.stat, { vp, eye, lo: meta.bounds.lo, hi: meta.bounds.hi, surf, env, mA, mB, envC, lmax: meta.lmax, refl });
    G.set(pr.stat, { lm: lmT.floor, vlit: 0 }); M.floor.draw(); G.set(pr.stat, { lm: lmT.room }); M.room.draw(); G.set(pr.stat, { vlit: 1 }); M.props.draw();
  };
  const drawSky = (vp, eye) => { gl.depthFunc(gl.LEQUAL); gl.depthMask(false); G.use(pr.sky, { sky, ivp: m4.inv(vp), eye }); G.full(); gl.depthMask(true); gl.depthFunc(gl.LESS); };
  // ---- capture cube maps: one for reflections, a tiny one per desk for the light on each person
  const FACES = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
  const cube = (N, mips) => { const t = { tex: gl.createTexture(), target: gl.TEXTURE_CUBE_MAP }; gl.bindTexture(t.target, t.tex); for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.texParameteri(t.target, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(t.target, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  const none = cube(1), fbo = gl.createFramebuffer();
  const capture = (pos, N, read) => {
    const t = cube(N, !read), rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); const out = [];
    FACES.forEach(([f, u], i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X+i, t.tex, 0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); const vp = m4.mul(m4.perspective(Math.PI/2, 1, .05, 100), m4.view(pos, f, u)); drawStatic(vp, pos, none, 0); drawSky(vp, pos); if (read) { const px = new Float32Array(N*N*4); gl.readPixels(0, 0, N, N, gl.RGBA, gl.FLOAT, px); out.push(px); } });
    gl.deleteRenderbuffer(rb); if (read) { gl.deleteTexture(t.tex); return out; } gl.bindTexture(t.target, t.tex); gl.generateMipmap(t.target); return t; };
  const env = capture(envC, 256);
  const probe = pos => { const N = 16, c = Array.from({ length: 9 }, () => [0, 0, 0]); let W = 0;
    capture(pos, N, true).forEach((px, fi) => { const [f, u] = FACES[fi], z = v3.mul(f, -1), x = v3.norm(v3.cross(u, z)), y = v3.cross(z, x);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (i+.5)/N*2-1, b = (j+.5)/N*2-1, w = Math.pow(1+a*a+b*b, -1.5), d = v3.norm([f[0]+x[0]*a+y[0]*b, f[1]+x[1]*a+y[1]*b, f[2]+x[2]*a+y[2]*b]), k = (j*N+i)*4; W += w; const Y = [1, d[1], d[2], d[0], d[0]*d[1], d[1]*d[2], 3*d[2]*d[2]-1, d[0]*d[2], d[0]*d[0]-d[1]*d[1]]; for (let q = 0; q < 9; q++) for (let e = 0; e < 3; e++) c[q][e] += Math.min(px[k+e], 12)*w*Y[q]; } });
    // cosine-convolved, divided by pi to match the bake's units
    const K = [1, 2, 2, 2, 15/4, 15/4, 5/16, 15/4, 15/16]; return new Float32Array(c.flatMap((v, q) => v.map(e => e/W*K[q]))); };
  const cast = {}; ids.forEach((id, i) => { const b = bins[i], p = people.people[id], d = meta.desks[id];
    cast[id] = { id, ...p, desk: d, mesh: G.mesh(b.verts, b.index, 28, [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 1, gl.UNSIGNED_BYTE, true, 15], [3, 4, gl.UNSIGNED_BYTE, false, 16, true], [4, 4, gl.UNSIGNED_BYTE, false, 20, true], [5, 4, gl.UNSIGNED_BYTE, true, 24]]), sh: probe([d.seat[0], 1.25, d.seat[2]]), pal: new Float32Array(p.palette.flat()) }; });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const glass = [[[12, 1.85, -15.04], [12, 0, 0], [0, 1.85, 0], [0, 0, 1]], [[24.04, 1.85, -7.5], [0, 0, 7.5], [0, 1.85, 0], [1, 0, 0]], [[2, 1.4, -9.2], [2, 0, 0], [0, 1.38, 0], [0, 0, 1]], [[5.4, 1.4, -13.1], [0, 0, 1.9], [0, 1.38, 0], [1, 0, 0]]];

  return { meta, people, cast, ids: ORDER.filter(i => cast[i]), M, env, sky,
    draw({ vp, eye, time, persons, screens, bots, ph }) {
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); drawStatic(vp, eye, env, 1);
      for (const s of screens) if (!s.mask) { G.use(pr.screen, { vp, c: s.c, ux: s.ux, uy: s.uy, img: s.tex, gain: s.gain, mask: 0, tint: [1, 1, 1] }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.enable(gl.CULL_FACE); for (const p of persons) { if (!p.visible) continue; const c = p.c; G.use(pr.people, { vp, bones: p.bones, eye, env, envC, sh: c.sh, pal: c.pal, eyeL: c.eyes[0], eyeR_: c.eyes[1], eyeR: c.eyeR, gaze: p.gaze, blink: p.blink, mOpen: p.mouth, mSmile: p.smile, mouthC: c.mouth, hs: c.hs, warm: 1, fill: p.fill }); c.mesh.draw(); } gl.disable(gl.CULL_FACE);
      drawSky(vp, eye);
      gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const s of screens) if (s.mask) { G.use(pr.screen, { vp, c: s.c, ux: s.ux, uy: s.uy, img: s.tex, gain: s.gain, mask: 1, tint: s.tint }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      G.use(pr.glass, { vp, eye, env, envC }); gl.bindVertexArray(G.empty); for (const [c, ux, uy, nrm] of glass) { G.set(pr.glass, { c, ux, uy, nrm }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      // helpers, farthest first, then their name labels
      const bs = bots.filter(b => b.size > .01).map(b => [v3.len(v3.sub(b.p, eye)), b]).sort((a, b) => b[0]-a[0]);
      for (const [, b] of bs) { G.use(pr.bot, { vp, eye, c: b.p, rad: .088*b.size, F: b.F, col: b.col, sh: cast[b.id].sh, env, envC, blink: b.blink, sleep: b.sleep, time }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      for (const [d, b] of bs) if (b.near > .02 && b.tex) { const z = v3.norm(v3.sub(eye, b.p)), x = v3.norm(v3.cross([0, 1, 0], z)), y = v3.cross(z, x), w = .17+.035*Math.min(d, 3); G.use(pr.screen, { vp, c: v3.mad(v3.add(b.p, [0, -.135-w*.2, 0]), z, .05), ux: v3.mul(x, w), uy: v3.mul(y, w/5), img: b.tex, gain: .85, mask: 2, op: b.near*b.size, tint: [1, 1, 1] }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      G.use(pr.mote, { vp, eye, time, ph }); gl.bindVertexArray(G.empty); gl.drawArrays(gl.POINTS, 0, 700); gl.depthMask(true); gl.disable(gl.BLEND);
    },
    shafts({ vp, eye, time, post, tmp }) { G.bind(post.half); G.use(pr.shaft, { depth: post.scene.depth, ivp: m4.inv(vp), eye, time }); G.full(); G.bind(tmp); G.use(pr.blur, { src: post.half.tex, px: [1/post.half.w, 1/post.half.h] }); G.full(); return tmp.tex; },
  };
}
function surfaceArray(G, img) {
  const { gl } = G, N = 1024, n = 9, t = { tex: gl.createTexture(), target: gl.TEXTURE_2D_ARRAY }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(t.target, t.tex); gl.texStorage3D(t.target, 11, gl.RGBA8, N, N, n);
  const cv = new OffscreenCanvas(N*3, N), cx = cv.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(N*N*4), STR = [0, 2.2, 1.6, 1, 1.6, 3, 2.6, 2, 0];
  for (let k = 0; k < n; k++) { cx.drawImage(img, 0, -k*N); const d = cx.getImageData(0, 0, N*3, N).data, h = (x, y) => d[((y&1023)*N*3+N+(x&1023))*4]; const s = STR[k];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y*N+x)*4; out[o] = d[(y*N*3+x)*4]; out[o+1] = Math.max(0, Math.min(255, 127.5+(h(x-1, y)-h(x+1, y))*s)); out[o+2] = Math.max(0, Math.min(255, 127.5+(h(x, y-1)-h(x, y+1))*s)); out[o+3] = d[(y*N*3+2*N+x)*4]; }
    gl.texSubImage3D(t.target, 0, 0, 0, k, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); }
  gl.generateMipmap(t.target); gl.texParameteri(t.target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(t.target, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
}
