// From the lit scene to the finished picture:
//   multisampled HDR scene -> resolve -> soft occlusion -> (reflections, haze and effects, by their modules) -> temporal anti-aliasing
//   -> speed blur or close-camera focus, when wanted -> bloom -> exposure that follows the eye -> film grade, sharpening and grain on screen.
//
// scene.tex alpha: 1 - mirror for wet surfaces (see render/wet.js), 1 for everything dry, a little over 1 (MOVING) for people in fast motion: old pixels are not reused there.
// The camera is moved by less than a pixel each frame. begin() changes W.cam.vp and W.cam.inv in place, finish() puts vp back, so between the two use those and not copies.
//
// For other modules:
//   W.post.scene {tex, depth, w, h}     the resolved picture, between resolve() and finish()
//   W.post.lens = {focus, blur} or null metres to what is sharp, and how soft the rest is (0..1). The title sets itself; use it for close shots
//   W.post.on {taa, occlusion, lens, rush, adapt, sharpen}   switches, all true
//   finish(opt): time, exposure, bloom, vignette, saturation, fade, and for the hour of the day tint, meter and ao, see NIGHT. W.grade overrides them
//   W.post.save() gives up the next thing on the ladder and says true, or false when it is time to lower the resolution. W.post.treat() is the way back up
//
// WHAT IT COSTS. Texture reads for each pixel of the picture; at the starting budget of 1.5 million pixels, 47 are 70 million reads a frame. Counted, not measured.
//   pass            pixels   reads each    per picture pixel
//   resolve         1        4 samples     multisampled colour and depth to plain, no shader
//   shade           1/4      14            3.5     (4 looks: 2.5)
//   soften          1/4      17            4.3
//   ground          1        5             5
//   steady          1        20            20      (+4 on edges without a past)
//   down + up       1/3 each 13, 9         7.3     (small bloom: 1.8)
//   meter           1 pixel  49            0
//   grade           1        7             7       always together: 47
//   rush            1        3 to 15       only above 17 m/s
//   apart discs fill 1/4     5, 37, 10     13      only on the title and in close cameras
// THE LADDER, from what is missed least. The numbers are what is left in ordinary play
//   1 lens   2 speed blur   3 occlusion with 4 looks instead of 8 (46)   4 bloom from a quarter of the size (41)
//   then the resolution, down to 0.6 of where it started, then   5 no occlusion (29)   6 two samples instead of four   7 no temporal smoothing (9), then the rest of the resolution
// Quality 'fast' does without lens, speed blur and occlusion, and takes two samples. 'sharp' keeps everything.
import { FULL } from './gl.js';
import { m4 } from './math.js';
export const MOVING = 1.006, CROWD = 6, SPOTS = 8;                              // alpha of fast people; people that shade the ground, and points for each (the first is a ball around them all)
const LIN = 'uniform vec2 nearFar;float lin(float z){return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));}';
// Half-size occlusion: eight looks around each point, and the people nearby worked out exactly, so feet stand on the ground instead of floating over it
const SHADE = `uniform highp sampler2D depthMap;uniform sampler2D src;uniform vec2 full,proj;uniform float turn;uniform vec4 crowd[${CROWD*SPOTS}];uniform int people,looks;uniform vec2 bright;out vec4 o;${LIN}
vec3 at(ivec2 p){p=clamp(p,ivec2(0),ivec2(full)-1);float z=lin(texelFetch(depthMap,p,0).r);return vec3(((vec2(p)+.5)/full*2.-1.)*proj*z,z);}
void main(){ivec2 h=ivec2(gl_FragCoord.xy),p=h*2;vec3 P=at(p);o=vec4(1.,P.z,0.,1.);if(P.z>85.)return;
vec3 r=at(p+ivec2(1,0))-P,l=P-at(p-ivec2(1,0)),u=at(p+ivec2(0,1))-P,d=P-at(p-ivec2(0,1)),N=normalize(cross(abs(u.z)<abs(d.z)?u:d,abs(r.z)<abs(l.z)?r:l));
const float R=.75;float px=min(R/(P.z*proj.y)*full.y*.5,110.),s=0.;
if(px>2.5){int a=(h.x^h.y);float n=(float((a&1)<<3|(h.y&1)<<2|(a&2)|(h.y&2)>>1)+.5)/16.,t=(n+turn)*6.2832,b=.010+.0016*P.z;
for(int i=0;i<looks;i++){float g=(float(i)+n)/float(looks),w=t+float(i)*2.39996;vec3 v=at(p+ivec2(vec2(cos(w),sin(w))*(1.5+g*g*px)))-P;float q=dot(v,v),f=max(1.-q/(R*R),0.);s+=f*max(dot(v,N)-b,0.)*inversesqrt(q+1e-4);}}
float ao=max(1.-s*1.68/float(looks),.30);
for(int i=0;i<people;i++){vec3 c=crowd[i*${SPOTS}].xyz-P;if(dot(c,c)>6.)continue;float k=1.;for(int j=1;j<${SPOTS};j++){vec4 b=crowd[i*${SPOTS}+j];vec3 e=b.xyz-P;float q=dot(e,e),c=dot(e,N)*inversesqrt(q);k*=1.-min(max(c*.85+.15,0.)*b.w*b.w/(q+b.w*b.w*.35),.62);}ao*=k;}
vec3 c=texelFetch(src,p,0).rgb;ao=mix(ao,1.,smoothstep(bright.x,bright.y,max(c.r,max(c.g,c.b))));o.r=mix(ao,1.,smoothstep(55.,85.,P.z));}`;
const SOFTEN = `uniform highp sampler2D src;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(src,0)-1;vec2 c=texelFetch(src,p,0).rg;float s=0.,n=0.;
for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 t=texelFetch(src,clamp(p+ivec2(x,y),ivec2(0),m),0).rg;float w=max(1.-abs(t.g-c.g)/(.03*c.g+.06),.001);s+=t.r*w;n+=w;}o=vec4(s/n,c.g,0.,1.);}`;
const GROUND = `uniform highp sampler2D src,depthMap;uniform vec2 px;in vec2 uv;out vec4 o;${LIN}
void main(){float z=lin(texelFetch(depthMap,ivec2(gl_FragCoord.xy),0).r);vec2 u=uv/px-.25,f=fract(u);ivec2 i=ivec2(floor(u)),m=textureSize(src,0)-1;float s=0.,n=0.;
for(int k=0;k<4;k++){ivec2 a=ivec2(k&1,k>>1);vec2 t=texelFetch(src,clamp(i+a,ivec2(0),m),0).rg;float w=(a.x==1?f.x:1.-f.x)*(a.y==1?f.y:1.-f.y)/(.02+abs(t.g-z)/z)+1e-4;s+=t.r*w;n+=w;}o=vec4(vec3(s/n),1.);}`;
// Temporal anti-aliasing on top of the multisampled picture. Where the past cannot be trusted (people in motion, and what they just uncovered) the picture is what multisampling gives,
// smoothed a little across bright edges. What suddenly gets brighter is believed at once: rain, sparks and wings stay crisp and leave no trail.
const STEADY = `uniform highp sampler2D src,past,depthMap;uniform mat4 back;uniform vec2 jit,size;uniform float keep;in vec2 uv;out vec4 o;
vec3 sq(vec3 c){c=max(vec3(0.),min(c,vec3(80.)));return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}vec3 cy(vec3 c){float t=c.x-.5*c.z,b=t-.5*c.y;return vec3(b+c.y,c.x+.5*c.z,b);}
vec3 old(vec2 u){vec2 p=u*size,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(c-1.)/size,b=(c+w2/w)/size,d=(c+2.)/size;
float k0=w.x*w0.y,k1=w0.x*w.y,k2=w.x*w.y,k3=w3.x*w.y,k4=w.x*w3.y;return max((textureLod(past,vec2(b.x,a.y),0.).rgb*k0+textureLod(past,vec2(a.x,b.y),0.).rgb*k1+textureLod(past,b,0.).rgb*k2+textureLod(past,vec2(d.x,b.y),0.).rgb*k3+textureLod(past,vec2(b.x,d.y),0.).rgb*k4)/(k0+k1+k2+k3+k4),0.);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(size)-1;vec3 s1=vec3(0.),s2=vec3(0.),now=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float n=0.,fast=0.,L[9];
for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 t=texelFetch(src,clamp(p+ivec2(x,y),ivec2(0),m),0);vec3 c=yc(sq(t.rgb));vec2 d=vec2(x,y)-jit;float w=exp(-2.4*dot(d,d));now+=c*w;n+=w;s1+=c;s2+=c*c;L[y*3+x+4]=c.x;lo=min(lo,c);hi=max(hi,c);fast=max(fast,t.a);}
now/=n;s1/=9.;vec3 dev=sqrt(max(s2/9.-s1*s1,0.));fast=clamp((fast-1.0008)*320.,0.,1.);
float z=texelFetch(depthMap,p,0).r;ivec2 near=ivec2(0);for(int i=0;i<4;i++){ivec2 e=ivec2((i&1)*2-1,(i>>1)*2-1);float q=texelFetch(depthMap,clamp(p+e,ivec2(0),m),0).r;if(q<z){z=q;near=e;}}
vec2 at=uv+vec2(near)/size;vec4 q=back*vec4(vec3(at,z)*2.-1.,1.);vec2 v=at-jit/size-(q.xy/q.w*.5+.5),u=uv-v;float ok=keep*step(0.,min(min(u.x,u.y),min(1.-u.x,1.-u.y)))*(1.-fast)*(1.-textureLod(past,u,0.).a),used=0.;vec3 was=vec3(0.);
if(ok>0.){vec3 h=yc(sq(old(u))),e=max(dev*1.15,vec3(.0015)),a=max(s1-e,lo),b=min(s1+e,hi),mid=(a+b)*.5,r=(b-a)*.5+1e-5,t=abs(h-mid)/r;h=mid+(h-mid)/max(1.,max(t.x,max(t.y,t.z)));
float d=(now.x-h.x)/max(max(now.x,h.x),.05),k=1.-clamp((d>0.?d-.09:(-d-.35)*.4)*1.5,0.,1.);used=ok*k*k;was=h;}
// without a past, steps are smoothed along the way the edge runs, never across it: the seams of the suit, wings, wires, rain
float edge=hi.x-lo.x;if(used<.85&&edge>.05){vec3 J=vec3(0.);for(int i=0;i<4;i++){int a=(i&1)+(i>>1)*3;float g=L[a+1]+L[a+4]-L[a]-L[a+3],v=L[a+3]+L[a+4]-L[a]-L[a+1];J+=vec3(g*g,v*v,g*v);}
float D=J.x-J.y,E=length(vec2(D,2.*J.z)),c2=D/max(E,1e-6);vec2 t=vec2(-sqrt(max(.5-.5*c2,0.))*(J.z<0.?-1.:1.),sqrt(max(.5+.5*c2,0.)));t/=max(abs(t.x),abs(t.y));vec2 q1=t*.75/size,q2=t*1.9/size,w=uv;
vec3 a=yc(sq(textureLod(src,w+q1,0.).rgb))+yc(sq(textureLod(src,w-q1,0.).rgb)),b=yc(sq(textureLod(src,w+q2,0.).rgb))+yc(sq(textureLod(src,w-q2,0.).rgb));now=mix(now,(a*1.1+b*.8+now)/4.8,smoothstep(.35,.8,E/(J.x+J.y+1e-6))*smoothstep(.05,.16,edge)*(1.-used));}
now=mix(now,was,used);
o=vec4(un(clamp(cy(now),0.,1.)),fast);}`;
// The street streaks a little at diving speed, the hero stays sharp
const RUSH = `uniform highp sampler2D src,depthMap;uniform sampler2D mask;uniform mat4 back;uniform vec2 jit,size;uniform float amount;in vec2 uv;out vec4 o;
void main(){float z=textureLod(depthMap,uv,0.).r,a=smoothstep(1.001,1.005,textureLod(mask,uv,0.).a);vec4 q=back*vec4(vec3(uv,z)*2.-1.,1.);vec2 v=(uv-jit/size-(q.xy/q.w*.5+.5))*amount*(1.-a);float l=length(v*vec2(size.x/size.y,1.));v*=min(1.,.030/max(l,1e-5));
vec4 c=textureLod(src,uv,0.);if(l*size.y>1.5){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,n=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 u=uv+v*(float(i)+j)/6.;float w=1.-smoothstep(1.001,1.005,textureLod(mask,u,0.).a);c.rgb+=min(textureLod(src,u,0.).rgb,vec3(12.))*w;n+=w;}c.rgb/=n;}o=c;}`;
// A long lens for the title and close shots. Half size: first how soft each point is, then discs of light gathered from a spiral
const APART = `uniform highp sampler2D src,depthMap;uniform float focus,blur;uniform vec2 px;in vec2 uv;out vec4 o;${LIN}
void main(){vec3 s=vec3(0.);float n=0.;for(int i=0;i<4;i++){vec3 c=min(textureLod(src,uv+(vec2(i&1,i>>1)-.5)*px,0.).rgb,vec3(24.));float w=1./(1.+max(c.r,max(c.g,c.b))*.25);s+=c*w;n+=w;}float z=lin(textureLod(depthMap,uv,0.).r);o=vec4(s/n,clamp((1.-focus/z)*blur,-blur*1.7,1.));}`;
const DISCS = `uniform highp sampler2D src;uniform vec2 px;uniform float reach;in vec2 uv;out vec4 o;void main(){vec4 c=textureLod(src,uv,0.);vec3 s=c.rgb;float n=1.,own=abs(c.a),soft=own,R=own;
for(int i=0;i<8;i++){float a=float(i)*.7854;R=max(R,-textureLod(src,uv+vec2(cos(a),sin(a))*((i&1)==1?.85:.4)*reach*px,0.).a);}
if(R*reach<.5){o=vec4(s,own);return;}
for(int i=1;i<=28;i++){float r=sqrt(float(i)/28.)*R,a=float(i)*2.39996;vec4 t=textureLod(src,uv+vec2(cos(a),sin(a))*r*reach*px,0.);float size=t.a>c.a?min(abs(t.a),own*1.6):abs(t.a),w=smoothstep(r-.12,r+.02,size);s+=t.rgb*w;n+=w;if(t.a<0.)soft=max(soft,-t.a*smoothstep(r-.2,r,-t.a));}o=vec4(s/n,soft);}`;
// closes the gaps between the points of the spiral
const FILL = `uniform highp sampler2D src;uniform vec2 px;uniform float reach;in vec2 uv;out vec4 o;void main(){vec4 c=textureLod(src,uv,0.);vec3 s=c.rgb;float n=1.,k=c.a*reach*.20;if(k>.35)for(int i=0;i<9;i++){float a=float(i)*2.39996+.6;vec4 t=textureLod(src,uv+vec2(cos(a),sin(a))*sqrt((float(i)+.6)/9.)*k*1.5*px,0.);float w=smoothstep(.35,.8,t.a/c.a);s+=t.rgb*w;n+=w;}o=vec4(s/n,c.a);}`;
const DOWN = `uniform highp sampler2D src;uniform vec2 px;uniform float first;in vec2 uv;out vec4 o;
vec3 s(float x,float y){vec3 c=max(vec3(0.),min(texture(src,uv+vec2(x,y)*px).rgb,vec3(60.)));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.10):c;}
void main(){vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),k=s(1.,1.),l=s(-1.,-1.),m=s(1.,-1.);
o=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);}`;
const UP = `uniform highp sampler2D src;uniform vec2 px;in vec2 uv;out vec4 o;void main(){vec3 c=texture(src,uv).rgb*4.;
for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture(src,uv+d*px).rgb;}
c+=2.*(texture(src,uv+vec2(px.x,0.)).rgb+texture(src,uv-vec2(px.x,0.)).rgb+texture(src,uv+vec2(0.,px.y)).rgb+texture(src,uv-vec2(0.,px.y)).rgb);o=vec4(c/16.,1.);}`;
// One number for how bright the picture is, weighed towards the middle, that follows slowly
const METER = `uniform highp sampler2D src,past;uniform float rate;out vec4 o;void main(){float s=0.,n=0.;for(int y=0;y<6;y++)for(int x=0;x<8;x++){vec2 u=(vec2(x,y)+.5)/vec2(8.,6.),e=u-vec2(.5,.45);float w=exp(-dot(e,e)*5.);s+=log(dot(textureLod(src,u,0.).rgb,vec3(.25,.6,.15))+.004)*w;n+=w;}float l=s/n;o=vec4(rate>=1.?l:mix(texelFetch(past,ivec2(0),0).r,l,rate),0.,0.,1.);}`;
const GRADE = `uniform highp sampler2D src,bloom,meter,discs;uniform float time,exposure,bloomAmt,vig,fade,sat,sharp,adapt,lens;uniform vec3 dark,light,lift,aim;uniform vec2 px;in vec2 uv;out vec4 o;
float dust(uvec2 p,uint t){uint v=p.x*1664525u+p.y*1013904223u+t*374761393u;v=((v>>((v>>28u)+4u))^v)*277803737u;v^=v>>22u;return float(v&65535u)/65535.-.5;}
vec3 sq(vec3 c){c=max(vec3(0.),c);return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
float T(float x){return x*(2.60*x+.03)/(x*(2.45*x+.60)+.17);}
// film: the curve is laid on the brightest channel, so an amber lamp stays amber, then a part is given back to the usual channel by channel curve, and only true glare goes pale
vec3 film(vec3 x){x=max(vec3(0.),x);float p=max(x.r,max(x.g,x.b))+1e-6,t=min(T(p),1.);vec3 a=x/p*t,b=min(vec3(T(x.r),T(x.g),T(x.b)),1.);vec3 c=mix(a,b,.30);return mix(c,vec3(t),smoothstep(2.2,26.,p)*.52);}
void main(){vec2 q=uv-.5;float r=dot(q,q);vec3 c=textureLod(src,uv,0.).rgb;
if(sharp>0.){vec3 e=sq(c),a=sq(textureLod(src,uv+vec2(px.x,0.),0.).rgb),b=sq(textureLod(src,uv-vec2(px.x,0.),0.).rgb),d=sq(textureLod(src,uv+vec2(0.,px.y),0.).rgb),f=sq(textureLod(src,uv-vec2(0.,px.y),0.).rgb),lo=min(e,min(min(a,b),min(d,f))),hi=max(e,max(max(a,b),max(d,f)));
float w=sharp*.22*sqrt(clamp(min(lo.g,1.-hi.g)/max(hi.g,1e-4),0.,1.));c=un(clamp((e-(a+b+d+f)*w)/(1.-4.*w),lo,hi));}
if(lens>0.){vec4 d=textureLod(discs,uv,0.);c=mix(c,d.rgb,smoothstep(.06,.30,d.a));}
c=mix(c,textureLod(bloom,uv,0.).rgb,bloomAmt);
float ev=exposure;if(adapt>0.)ev*=clamp(exp((aim.x-texelFetch(meter,ivec2(0),0).r)*.30*adapt),aim.y,aim.z);
c*=ev*(1.-vig*smoothstep(.10,.75,r*1.35));c=film(c);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
c=c*mix(dark,light,smoothstep(.0,.5,l))+lift*(1.-l);   // at night teal in the shadows, amber in the lights, and black that is never quite black, see NIGHT
c=pow(max(c,0.),vec3(1./2.2));uint t=uint(fract(time*.13)*9973.);uvec2 g=uvec2(gl_FragCoord.xy);c+=(dust(g,t)+dust(g,t+7u))*(.013*(1.-l)+.004);o=vec4(c*fade,1.);}`;

// What the hour of the day may change: finish({ tint: { dark, light, lift }, meter: { mid, lo, hi } }), which main.js fills from W.grade, and W.grade.ao = [lo, hi]. What is left out is as at night.
//   tint    what the shadows and the lights are multiplied by, and what black is lifted to          meter   the log of brightness the exposure works towards, and how far it may go
//   ao      scene brightness at which corners begin to lose their shade, and at which they have none: what shines has no dark corners
const NIGHT = { dark: [.82, 1.02, 1.07], light: [1.05, 1, .93], lift: [.0004, .0015, .0021], mid: -2.82, lo: .80, hi: 1.40, ao: [.35, 1.4] };
const TITLE = { focus: 62, blur: .24 };
export function createPost(G) {
  const { gl } = G, prog = {}; for (const [n, s] of Object.entries({ shade: SHADE, soften: SOFTEN, ground: GROUND, steady: STEADY, rush: RUSH, apart: APART, discs: DISCS, fill: FILL, down: DOWN, up: UP, meter: METER, grade: GRADE })) prog[n] = G.program('post '+n, FULL, s);
  const black = G.tex(1, 1, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, data: new Uint8Array([0, 0, 0, 255]) }), one = () => G.target(G.tex(1, 1, { filter: gl.NEAREST })), f2 = () => new Float32Array(2), half = { internal: gl.RG16F, format: gl.RG, filter: gl.NEAREST };
  let world = null, W = 0, H = 0, ms, scene, plain0 = null, aoA, aoB, hist, extra = null, lensA = null, lensB = null, chain = [], meters = [one(), one()], fresh = true, first = 0, level = 0, mood = '', treated = -1e9, lost = -1e9, patience = 20, lastFrame = -9, count = 0; const eyeAt = new Float32Array(3), last = new Float64Array(2);      // last: the time of the last picture, and of the last look at how fast the camera goes
  // Uniforms, filled in place. Decimal numbers have an array of their own each, because taking one out of an object by name makes a new object every time, and some twenty passes a picture did that
  const now = m4.id(), prev = m4.id(), back = m4.id(), jit = f2(), size = f2(), px = f2(), hpx = f2(), nearFar = f2(), proj = f2(), crowd = new Float32Array(CROWD*SPOTS*4), axes = new Float32Array(9), f1 = (x = 0) => new Float32Array([x]), f3 = () => new Float32Array(3);
  const U = { src: null, past: null, depthMap: null, mask: null, back, jit, size, full: size, px, nearFar, proj, crowd, people: 0, looks: 8, turn: f1(), keep: f1(), amount: f1(), focus: f1(30), blur: f1(), reach: f1(), first: f1(), rate: f1(1), bloom: null, meter: null, discs: null, time: f1(), exposure: f1(1), bloomAmt: f1(), vig: f1(), fade: f1(1), sat: f1(1), sharp: f1(), adapt: f1(), lens: f1(), bright: f2(), dark: f3(), light: f3(), lift: f3(), aim: f3() }, put = (o, v) => { for (let i = 0; i < o.length; i++) o[i] = v[i]; };
  // what each program asks for, so that a pass sends that and nothing else
  const asks = {}; for (const p in prog) asks[p] = Object.entries(prog[p].u).filter(([k]) => k in U).map(([k, u]) => ({ k, loc: u.loc, unit: u.unit, how: u.unit !== undefined ? 0 : u.type === gl.INT ? 1 : u.type === gl.FLOAT_MAT4 ? 2 : u.type === gl.FLOAT ? 3 : u.type === gl.FLOAT_VEC2 ? 4 : u.type === gl.FLOAT_VEC3 ? 5 : 6 }));
  const send = p => { G.use(prog[p]); const l = asks[p]; for (let i = 0; i < l.length; i++) { const q = l[i], v = U[q.k]; switch (q.how) { case 0: gl.activeTexture(gl.TEXTURE0+q.unit); gl.bindTexture(v.target, v.tex); gl.uniform1i(q.loc, q.unit); break; case 1: gl.uniform1i(q.loc, v); break; case 2: gl.uniformMatrix4fv(q.loc, false, v); break; case 3: gl.uniform1fv(q.loc, v); break; case 4: gl.uniform2fv(q.loc, v); break; case 5: gl.uniform3fv(q.loc, v); break; default: gl.uniform4fv(q.loc, v); } } };
  const pass = (p, to, src) => { U.src = src; G.bind(to); send(p); G.full(); }, into = (p, src) => { U.src = src; gl.bindFramebuffer(gl.FRAMEBUFFER, plain0); gl.viewport(0, 0, W, H); send(p); G.full(); }, tall = () => G.target(G.tex(W, H));
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f*(i%b); i = Math.floor(i/b); } return r-.5; }, HX = Array.from({ length: 8 }, (_, i) => halton(i+1, 2)), HY = Array.from({ length: 8 }, (_, i) => halton(i+1, 3));
  // the camera borrowed for a finishing move is close and narrow: the street behind goes soft
  const near = { focus: 3, blur: 0 }, close = () => { const h = world?.hero, c = world?.cam; if (!h?.p || world.state !== 'play') return null; const p = h.p, e = c.p, x = p[0]-e[0], y = p[1]+1.1-e[1], z = p[2]-e[2], d = Math.sqrt(x*x+y*y+z*z); near.blur = .52*Math.min(1, Math.max(0, (.98-c.fov/(world.settings.fov ?? 1))/.14))*Math.min(1, Math.max(0, (4.2-d)/1.2)); near.focus = d; return near; };
  const LAST = 7, may = n => level < n || mood === 'sharp', rich = () => mood !== 'fast', rebuild = () => { const w = W, h = H; if (!w) return; W = 0; P.resize(w, h, asked); }; let asked = 4;
  const P = { black, on: { taa: true, occlusion: true, lens: true, rush: true, adapt: true, sharpen: true }, lens: null, rush: 0, prog, get frames() { return count; }, get history() { return hist?.[0]; }, get meter() { return meters[0]; },
    crowd: null,                                                                 // set by render/figures.js: { n, data } world points and sizes of the people near the camera
    link(w) { world = w; },
    get level() { return level; },
    // the resolution goes before the last three steps, as long as it stays above 0.6 of the start and above the floor
    save(floor = .45) { const k = world?.stats?.scale ?? 1; first ||= k; if (level >= LAST || k > first*1.02 || level >= 4 && k*.9 >= Math.max(first*.6, floor)) return false; const t = performance.now()/1000; if (t-treated < 30) patience = Math.min(600, patience*2); lost = t; level++; rebuild(); return true; },
    // true while it has something to give back, even if it still waits: only then may the resolution rise
    treat() { if (!level) return false; const k = world?.stats?.scale ?? 1; if (level <= 4 && k < first*.98) return false; const t = performance.now()/1000; if (t-Math.max(treated, lost) < patience) return true; treated = t; level--; rebuild(); return true; },
    resize(w, h, samples = 4) {
      if (w === W && h === H) return; W = w; H = h; asked = samples; first ||= world?.stats?.scale ?? 0; ms?.free(); [scene, aoA, aoB, ...(hist ?? []), extra, lensA, lensB, ...chain].forEach(G.free); extra = lensA = lensB = null; chain = []; if (plain0) gl.deleteFramebuffer(plain0);
      mood = world?.settings?.quality ?? ''; ms = G.msaa(w, h, may(6) && mood !== 'fast' ? samples : Math.min(2, samples)); const b0 = may(4) ? 1 : 2; scene = G.target(G.tex(w, h), G.tex(w, h, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST })); plain0 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, plain0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.tex.tex, 0);
      aoA = G.target(G.tex(w>>1, h>>1, half)); aoB = G.target(G.tex(w>>1, h>>1, half)); hist = [G.target(G.tex(w, h)), G.target(G.tex(w, h))]; for (let i = b0-1, a = w>>b0, b = h>>b0; i < 7 && a > 6 && b > 6; i++, a >>= 1, b >>= 1) chain.push(G.target(G.tex(a, b)));
      size[0] = w; size[1] = h; fresh = true; P.scene = scene; P.ms = ms; },
    begin() {
      if (world && mood !== (world.settings?.quality ?? '')) rebuild();
      const c = world?.cam; if (c) {
        now.set(c.vp); nearFar[0] = c.near; nearFar[1] = c.far; const m = now, lx = Math.sqrt(m[0]*m[0]+m[4]*m[4]+m[8]*m[8]), ly = Math.sqrt(m[1]*m[1]+m[5]*m[5]+m[9]*m[9]); proj[0] = 1/lx; proj[1] = 1/ly; for (let i = 0; i < 3; i++) { axes[i] = m[i*4]/lx; axes[3+i] = m[i*4+1]/ly; axes[6+i] = m[i*4+3]; }
        const f = world.frame ?? 0; if (f-lastFrame > 3 || f < lastFrame) fresh = true; const i = count%8; const taa = P.on.taa && may(7); jit[0] = taa ? HX[i]*.9 : 0; jit[1] = taa ? HY[i]*.9 : 0; const jx = 2*jit[0]/W, jy = 2*jit[1]/H, v = c.vp, n = c.inv; for (let k = 0; k < 4; k++) { v[k*4] += jx*v[k*4+3]; v[k*4+1] += jy*v[k*4+3]; n[12+k] -= jx*n[k]+jy*n[4+k]; }
        m4.mul(prev, n, back);
        const p = c.p, dt = world.time-last[1]; if (dt > 0) { const x = p[0]-eyeAt[0], y = p[1]-eyeAt[1], z = p[2]-eyeAt[2], v = Math.sqrt(x*x+y*y+z*z)/dt, k = fresh || v > 150 ? 0 : Math.min(1, Math.max(0, (v-17)/22))*.42*(world.settings?.cameraMotion ?? 1); P.rush += (k-P.rush)*(fresh ? 1 : Math.min(1, dt*7)); last[1] = world.time; eyeAt[0] = p[0]; eyeAt[1] = p[1]; eyeAt[2] = p[2]; } else if (dt < 0) last[1] = world.time; lastFrame = f; }
      G.bind(ms); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); },
    resolve() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fbo); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      if (!world || !P.on.occlusion || !may(5) || !rich()) return; U.looks = may(3) ? 8 : 4; put(U.bright, world.grade?.ao ?? NIGHT.ao); const e = world.cam.p, Q = P.crowd; U.people = Q?.n ?? 0;
      for (let i = 0, k = U.people*SPOTS*4; i < k; i += 4) { const d = Q.data, x = d[i]-e[0], y = d[i+1]-e[1], z = d[i+2]-e[2], a = axes; crowd[i] = a[0]*x+a[1]*y+a[2]*z; crowd[i+1] = a[3]*x+a[4]*y+a[5]*z; crowd[i+2] = a[6]*x+a[7]*y+a[8]*z; crowd[i+3] = d[i+3]; }
      U.depthMap = scene.depth; U.turn[0] = P.on.taa && may(7) ? (count%8)*.618 : 0; pass('shade', aoA, scene.tex); pass('soften', aoB, aoA.tex); hpx[0] = 2/W; hpx[1] = 2/H; U.px = hpx;
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); into('ground', aoB.tex); gl.disable(gl.BLEND); U.px = px; },
    finish(opt) {
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); let src = scene.tex; U.depthMap = scene.depth; U.px = px;
      if (world) { world.cam.vp.set(now); if (P.on.taa && may(7)) { U.past = hist[1].tex; U.keep[0] = fresh ? 0 : .93; pass('steady', hist[0], src); src = hist[0].tex; hist.reverse(); } }
      const still = world?.settings?.reduceMotion;
      if (world && P.on.rush && may(2) && rich() && P.rush > .02 && !still && !fresh) { extra ??= tall(); U.mask = scene.tex; U.amount[0] = P.rush; pass('rush', extra, src); src = extra.tex; }
      const L = P.on.lens && may(1) && rich() ? P.lens ?? (world?.state === 'title' ? TITLE : close()) : null; U.lens[0] = 0; if (L && L.blur > .01) { lensA ??= G.target(G.tex(W>>1, H>>1)); lensB ??= G.target(G.tex(W>>1, H>>1)); U.focus[0] = L.focus; U.blur[0] = L.blur; px[0] = 1/W; px[1] = 1/H; pass('apart', lensA, src); hpx[0] = 2/W; hpx[1] = 2/H; U.px = hpx; U.reach[0] = H*.012; pass('discs', lensB, lensA.tex); pass('fill', lensA, lensB.tex); U.px = px; U.discs = lensA.tex; U.lens[0] = 1; } else U.discs = black;
      let from = src; for (let i = 0; i < chain.length; i++) { px[0] = 1/from.w; px[1] = 1/from.h; U.first[0] = i ? 0 : 1; pass('down', chain[i], from); from = chain[i].tex; }
      const dt = opt.time-last[0]; last[0] = opt.time; U.past = meters[0].tex; U.rate[0] = fresh || dt < 0 || dt > .5 ? 1 : 1-Math.exp(-dt*1.4); pass('meter', meters[1], chain[Math.min(may(4) ? 4 : 3, chain.length-1)].tex); meters.reverse();
      // every step up mixes with the one below it instead of adding, so bloom spreads light and never makes any
      gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); for (let i = chain.length-1; i > 0; i--) { const t = chain[i].tex; gl.blendColor(0, 0, 0, i > (may(4) ? 4 : 3) ? .62 : .56); px[0] = 1/t.w; px[1] = 1/t.h; pass('up', chain[i-1], t); } gl.disable(gl.BLEND);
      px[0] = 1/W; px[1] = 1/H; U.bloom = chain[0].tex; U.meter = meters[0].tex; U.time[0] = opt.time; U.exposure[0] = opt.exposure ?? 1; U.bloomAmt[0] = (opt.bloom ?? .12)*1.25; U.vig[0] = opt.vignette ?? .35; U.fade[0] = opt.fade ?? 1; U.sat[0] = (opt.saturation ?? 1.06)*1.06; U.sharp[0] = P.on.sharpen ? 1 : 0; U.adapt[0] = P.on.adapt ? 1 : 0; const c = opt.tint ?? NIGHT, m = opt.meter ?? NIGHT; put(U.dark, c.dark ?? NIGHT.dark); put(U.light, c.light ?? NIGHT.light); put(U.lift, c.lift ?? NIGHT.lift); U.aim[0] = m.mid ?? NIGHT.mid; U.aim[1] = m.lo ?? NIGHT.lo; U.aim[2] = m.hi ?? NIGHT.hi;
      pass('grade', null, src); gl.depthMask(true); prev.set(now); fresh = false; count++; } };
  return P;
}
