// From the lit scene to the finished picture:
//   multisampled HDR scene -> resolve -> soft occlusion -> (reflections, haze and effects, by their modules) -> temporal anti-aliasing
//   -> speed blur or close-camera focus, when wanted -> bloom -> exposure that follows the eye -> film grade, sharpening and grain on screen.
//
// scene.tex alpha: 1 - mirror for wet surfaces (see render/wet.js), 1 for everything dry, a little over 1 (MOVING) for people in fast motion: old pixels are not reused there.
// The camera is moved by less than a pixel each frame. begin() changes W.cam.vp and W.cam.inv in place, finish() puts vp back, so between the two use those and not copies.
//
// For other modules:
//   W.post.scene {tex, depth, w, h}     the picture, between resolve() and finish(). Another object after a change of size: compare it, and use its w and h, not those of the canvas
//   W.post.keep(name, w, h, opt)        a target of your own that belongs to the picture's size, made once for each size. Ask for it every frame; after a change of size nothing is built anew
//   W.post.tier                         0 to 3, how much this machine may spend, see below
//   W.post.lens = {focus, blur} or null metres to what is sharp, and how soft the rest is (0..1). The title sets itself; use it for close shots. Only drawn from tier 2 on
//   W.post.on {taa, occlusion, lens, rush, adapt, sharpen}   switches, all true
//   finish(opt): time, exposure, bloom, vignette, saturation, fade, and for the hour of the day tint, meter and ao, see NIGHT. W.grade overrides them
//   use(w, h, tier) picks the size and the tier, prepare(list) makes the buffers for all of them while the game loads. engine/pace.js decides which
//
// THE CANVAS KEEPS ITS SIZE. The scene is drawn smaller into a set of buffers of its own and the last pass spreads it over the canvas. Every size has its set, made behind the loading screen,
// so a change of size costs nothing while playing, and what the smoothing over time has gathered is carried over.
//
// WHAT IT COSTS. Texture reads for each pixel of the picture. Counted, not measured.
//   tier 0, 1   calm 11 (+4 on edges without a past)   bloom 1.9 (four steps from a quarter of the size)   grade 7                                        together 20
//   tier 2      steady 20                               bloom 1.9   grade 7   occlusion at a quarter 7 (4 looks)   lens and speed blur when wanted         together 36
//   tier 3      steady 20                               bloom 7.3   grade 7   occlusion at half size 13 (8 looks)  the same; 2 edge samples if 'sharp'     together 47
// On chips that draw in tiles every change of target loads and stores the whole of it. So each pass that covers everything says first that the old content is not needed (`clean`).
import { FULL } from './gl.js';
import { m4 } from './math.js';
export const MOVING = 1.006, CROWD = 6, SPOTS = 8;                              // alpha of fast people; people that shade the ground, and points for each (the first is a ball around them all)
const LIN = 'uniform vec2 nearFar;float lin(float z){return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));}';
// Half-size occlusion: eight looks around each point, and the people nearby worked out exactly, so feet stand on the ground instead of floating over it
const SHADE = `uniform highp sampler2D depthMap;uniform sampler2D src;uniform vec2 full,proj;uniform float turn;uniform vec4 crowd[${CROWD*SPOTS}];uniform int people,looks,by;uniform vec2 bright;out vec4 o;${LIN}
vec3 at(ivec2 p){p=clamp(p,ivec2(0),ivec2(full)-1);float z=lin(texelFetch(depthMap,p,0).r);return vec3(((vec2(p)+.5)/full*2.-1.)*proj*z,z);}
void main(){ivec2 h=ivec2(gl_FragCoord.xy),p=h*by;vec3 P=at(p);o=vec4(1.,P.z,0.,1.);if(P.z>85.)return;
vec3 r=at(p+ivec2(1,0))-P,l=P-at(p-ivec2(1,0)),u=at(p+ivec2(0,1))-P,d=P-at(p-ivec2(0,1)),N=normalize(cross(abs(u.z)<abs(d.z)?u:d,abs(r.z)<abs(l.z)?r:l));
const float R=.75;float px=min(R/(P.z*proj.y)*full.y*.5,110.),s=0.;
if(px>2.5){int a=(h.x^h.y);float n=(float((a&1)<<3|(h.y&1)<<2|(a&2)|(h.y&2)>>1)+.5)/16.,t=(n+turn)*6.2832,b=.010+.0016*P.z;
for(int i=0;i<looks;i++){float g=(float(i)+n)/float(looks),w=t+float(i)*2.39996;vec3 v=at(p+ivec2(vec2(cos(w),sin(w))*(1.5+g*g*px)))-P;float q=dot(v,v),f=max(1.-q/(R*R),0.);s+=f*max(dot(v,N)-b,0.)*inversesqrt(q+1e-4);}}
float ao=max(1.-s*1.68/float(looks),.30);
for(int i=0;i<people;i++){vec3 c=crowd[i*${SPOTS}].xyz-P;if(dot(c,c)>6.)continue;float k=1.;for(int j=1;j<${SPOTS};j++){vec4 b=crowd[i*${SPOTS}+j];vec3 e=b.xyz-P;float q=dot(e,e),c=dot(e,N)*inversesqrt(q);k*=1.-min(max(c*.85+.15,0.)*b.w*b.w/(q+b.w*b.w*.35),.62);}ao*=k;}
vec3 c=texelFetch(src,p,0).rgb;ao=mix(ao,1.,smoothstep(bright.x,bright.y,max(c.r,max(c.g,c.b))));o.r=mix(ao,1.,smoothstep(55.,85.,P.z));}`;
const SOFTEN = `uniform highp sampler2D src;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(src,0)-1;vec2 c=texelFetch(src,p,0).rg;float s=0.,n=0.;
for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 t=texelFetch(src,clamp(p+ivec2(x,y),ivec2(0),m),0).rg;float w=max(1.-abs(t.g-c.g)/(.03*c.g+.06),.001);s+=t.r*w;n+=w;}o=vec4(s/n,c.g,0.,1.);}`;
const GROUND = `uniform highp sampler2D src,depthMap;uniform vec2 px;uniform int by;in vec2 uv;out vec4 o;${LIN}
void main(){float z=lin(texelFetch(depthMap,ivec2(gl_FragCoord.xy),0).r);vec2 u=uv/px-.5/float(by),f=fract(u);ivec2 i=ivec2(floor(u)),m=textureSize(src,0)-1;float s=0.,n=0.;
for(int k=0;k<4;k++){ivec2 a=ivec2(k&1,k>>1);vec2 t=texelFetch(src,clamp(i+a,ivec2(0),m),0).rg;float w=(a.x==1?f.x:1.-f.x)*(a.y==1?f.y:1.-f.y)/(.02+abs(t.g-z)/z)+1e-4;s+=t.r*w;n+=w;}o=vec4(vec3(s/n),1.);}`;
// Temporal anti-aliasing on top of the multisampled picture. Where the past cannot be trusted (people in motion, and what they just uncovered) the picture is what multisampling gives,
// smoothed a little across bright edges. What suddenly gets brighter is believed at once: rain, sparks and wings stay crisp and leave no trail.
const STEADY = `uniform highp sampler2D src,past,depthMap;uniform mat4 back;uniform vec2 jit,size;uniform float keep;in vec2 uv;out vec4 o;
vec3 sq(vec3 c){c=max(vec3(0.),min(c,vec3(80.)));return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}vec3 cy(vec3 c){float t=c.x-.5*c.z,b=t-.5*c.y;return vec3(b+c.y,c.x+.5*c.z,b);}
vec3 old(vec2 u){vec2 S=vec2(textureSize(past,0)),p=u*S,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(c-1.)/S,b=(c+w2/w)/S,d=(c+2.)/S;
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
// The same idea for less: the pixel and its four neighbours, one look at the past. It is the only thing that smooths edges on tiers 0 and 1, where the scene is drawn with one sample.
// A strip of light thinner than a pixel is hit by that one sample in some pictures and missed in others. Taken for something new each time, it would blink. So every pixel remembers how restless it is
// (minus alpha, 0 to 1): what jumps again and again in the same place is a thin thing standing still, and there the past counts in full. A raindrop comes once and is believed at once, as before.
// Only while the picture stands, or nearly: neon lines have no depth of their own, so on the move their past is fetched from the wrong place, and trusted it would trail behind them.
const CALM = `uniform highp sampler2D src,past,depthMap;uniform mat4 back;uniform vec2 jit,size;uniform float keep;in vec2 uv;out vec4 o;
vec3 sq(vec3 c){c=max(vec3(0.),min(c,vec3(80.)));return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}vec3 cy(vec3 c){float t=c.x-.5*c.z,b=t-.5*c.y;return vec3(b+c.y,c.x+.5*c.z,b);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(size)-1,l=ivec2(max(p.x-1,0),p.y),r=ivec2(min(p.x+1,m.x),p.y),d=ivec2(p.x,max(p.y-1,0)),u=ivec2(p.x,min(p.y+1,m.y));
vec4 C=texelFetch(src,p,0),A=texelFetch(src,l,0),B=texelFetch(src,r,0),D=texelFetch(src,d,0),E=texelFetch(src,u,0);vec3 c=yc(sq(C.rgb)),a=yc(sq(A.rgb)),b=yc(sq(B.rgb)),e=yc(sq(E.rgb)),f=yc(sq(D.rgb));
vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f))),s=(c+a+b+e+f)*.2,dev=sqrt(max((c*c+a*a+b*b+e*e+f*f)*.2-s*s,0.));float fast=clamp((max(max(C.a,max(A.a,B.a)),max(D.a,E.a))-1.0008)*320.,0.,1.);
vec4 w=exp(-2.4*vec4(1.+2.*jit.x,1.-2.*jit.x,1.-2.*jit.y,1.+2.*jit.y));vec3 now=(c+a*w.x+b*w.y+e*w.z+f*w.w)/(1.+w.x+w.y+w.z+w.w);      // each neighbour by its distance from where this picture's sample really lies
float z=texelFetch(depthMap,p,0).r,q;vec2 at=uv;q=texelFetch(depthMap,l,0).r;if(q<z){z=q;at=uv-vec2(1.,0.)/size;}q=texelFetch(depthMap,r,0).r;if(q<z){z=q;at=uv+vec2(1.,0.)/size;}q=texelFetch(depthMap,d,0).r;if(q<z){z=q;at=uv-vec2(0.,1.)/size;}q=texelFetch(depthMap,u,0).r;if(q<z){z=q;at=uv+vec2(0.,1.)/size;}
vec4 g=back*vec4(vec3(at,z)*2.-1.,1.);vec2 k=uv-(at-jit/size-(g.xy/g.w*.5+.5));vec4 H=textureLod(past,k,0.);float ok=keep*step(0.,min(min(k.x,k.y),min(1.-k.x,1.-k.y)))*(1.-fast)*(1.-clamp(H.a,0.,1.)),used=0.,uneasy=0.;vec3 was=vec3(0.);
if(ok>0.){vec3 raw=yc(sq(H.rgb)),h=raw,v=max(dev*1.25,vec3(.0015)),x=max(s-v,lo),y=min(s+v,hi),mid=(x+y)*.5,rr=(y-x)*.5+1e-5,t=abs(h-mid)/rr;h=mid+(h-mid)/max(1.,max(t.x,max(t.y,t.z)));float s0=clamp(-H.a,0.,1.),trust=smoothstep(.08,.26,s0)*(1.-smoothstep(.3,1.5,length((k-uv)*size)));uneasy=mix(s0,clamp(abs(now.x-raw.x)/max(max(now.x,raw.x),.05)*1.5-.25,0.,1.),.10);h=mix(h,raw,trust);float n=(now.x-h.x)/max(max(now.x,h.x),.05),j=1.-clamp((n>0.?n-.09:(-n-.35)*.4)*1.5,0.,1.);used=ok*mix(j*j,1.,trust);was=h;}
// without a past, steps are smoothed along the way the edge runs
float edge=hi.x-lo.x;if(used<.85&&edge>.05){vec2 t=vec2(f.x-e.x,b.x-a.x);float n=max(abs(t.x),abs(t.y));if(n>.03){t/=n;vec2 q1=t*.75/size,q2=t*1.9/size;vec3 x=yc(sq(textureLod(src,uv+q1,0.).rgb))+yc(sq(textureLod(src,uv-q1,0.).rgb)),y=yc(sq(textureLod(src,uv+q2,0.).rgb))+yc(sq(textureLod(src,uv-q2,0.).rgb));now=mix(now,(x*1.1+y*.8+now)/4.8,smoothstep(.05,.16,edge)*(1.-used));}}
now=mix(now,was,used);o=vec4(un(clamp(cy(now),0.,1.)),fast>0.?fast:-uneasy);}`;
// CALM for a scene that was drawn smaller than the canvas. The picture is shifted by a part of a sample every time, sixteen ways, so within a quarter of a second every pixel of the canvas has had a sample
// of its own. Here they are gathered at the size of the canvas: what stands still is as sharp as if it had been drawn at that size, what moves or has just come into view is as sharp as the small one.
const GROW = `uniform highp sampler2D src,past,depthMap;uniform mat4 back;uniform vec2 jit,size;uniform float keep,tight;in vec2 uv;out vec4 o;
vec3 sq(vec3 c){c=max(vec3(0.),min(c,vec3(80.)));return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}vec3 cy(vec3 c){float t=c.x-.5*c.z,b=t-.5*c.y;return vec3(b+c.y,c.x+.5*c.z,b);}
void main(){vec2 S=uv*size+jit;ivec2 m=ivec2(size)-1,p=clamp(ivec2(floor(S)),ivec2(0),m);vec2 O=vec2(p)+.5-S,at0=(vec2(p)+.5)/size;ivec2 l=ivec2(max(p.x-1,0),p.y),r=ivec2(min(p.x+1,m.x),p.y),d=ivec2(p.x,max(p.y-1,0)),u=ivec2(p.x,min(p.y+1,m.y));
vec4 C=texelFetch(src,p,0),A=texelFetch(src,l,0),B=texelFetch(src,r,0),D=texelFetch(src,d,0),E=texelFetch(src,u,0);vec3 c=yc(sq(C.rgb)),a=yc(sq(A.rgb)),b=yc(sq(B.rgb)),e=yc(sq(E.rgb)),f=yc(sq(D.rgb));
vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f))),s=(c+a+b+e+f)*.2,dev=sqrt(max((c*c+a*a+b*b+e*e+f*f)*.2-s*s,0.));float fast=clamp((max(max(C.a,max(A.a,B.a)),max(D.a,E.a))-1.0008)*320.,0.,1.);
// O: from the pixel of the canvas to the nearest sample of this picture, in samples. Each sample counts by its distance; sure: how much this picture has to say about this very pixel
float o2=dot(O,O);vec4 q4=vec4(o2+1.)+2.*vec4(-O.x,O.x,O.y,-O.y);float w0=exp(-tight*o2);vec4 w=exp(-tight*q4);float sum=w0+w.x+w.y+w.z+w.w;vec3 now=(c*w0+a*w.x+b*w.y+e*w.z+f*w.w)/sum;float sure=min(sum,1.);
float z=texelFetch(depthMap,p,0).r,q;vec2 at=at0;q=texelFetch(depthMap,l,0).r;if(q<z){z=q;at=at0-vec2(1.,0.)/size;}q=texelFetch(depthMap,r,0).r;if(q<z){z=q;at=at0+vec2(1.,0.)/size;}q=texelFetch(depthMap,d,0).r;if(q<z){z=q;at=at0-vec2(0.,1.)/size;}q=texelFetch(depthMap,u,0).r;if(q<z){z=q;at=at0+vec2(0.,1.)/size;}
vec4 g=back*vec4(vec3(at,z)*2.-1.,1.);vec2 k=uv-(at-jit/size-(g.xy/g.w*.5+.5));float hold=1.-(1.-keep)*mix(.30,1.9,sure);vec2 V=vec2(textureSize(past,0)),kp=k*V-.5,ki=floor(kp),kf=kp-ki,ka=kf*(-.5+kf*(1.-.5*kf)),kd=kf*kf*(-.5+.5*kf),kb=1.+kf*kf*(-2.5+1.5*kf),kc=kf*(.5+kf*(2.-1.5*kf)),kn=kb+kc,k1=(ki+.5+kc/kn)/V,k0=(ki-.5)/V,k3=(ki+2.5)/V;vec4 H=textureLod(past,k,0.);
{vec3 h5=sq(textureLod(past,k1,0.).rgb)*kn.x*kn.y+sq(textureLod(past,vec2(k0.x,k1.y),0.).rgb)*ka.x*kn.y+sq(textureLod(past,vec2(k3.x,k1.y),0.).rgb)*kd.x*kn.y+sq(textureLod(past,vec2(k1.x,k0.y),0.).rgb)*kn.x*ka.y+sq(textureLod(past,vec2(k1.x,k3.y),0.).rgb)*kn.x*kd.y;float hn=kn.x*kn.y+(ka.x+kd.x)*kn.y+kn.x*(ka.y+kd.y);H.rgb=un(clamp(h5/hn,0.,.985));}float ok=step(.5,keep)*hold*step(0.,min(min(k.x,k.y),min(1.-k.x,1.-k.y)))*(1.-fast)*(1.-clamp(H.a,0.,1.)),used=0.,uneasy=0.;vec3 was=vec3(0.);
if(ok>0.){vec3 raw=yc(sq(H.rgb)),h=raw,v=max(dev*1.25,vec3(.0015)),x=max(s-v,lo),y=min(s+v,hi),mid=(x+y)*.5,rr=(y-x)*.5+1e-5,t=abs(h-mid)/rr;h=mid+(h-mid)/max(1.,max(t.x,max(t.y,t.z)));float s0=clamp(-H.a,0.,1.),trust=smoothstep(.08,.26,s0)*(1.-smoothstep(.3,1.5,length((k-uv)*vec2(textureSize(past,0)))));uneasy=mix(s0,clamp(abs(now.x-raw.x)/max(max(now.x,raw.x),.05)*1.5-.25,0.,1.),.10*sure);h=mix(h,raw,trust);float n=(now.x-h.x)/max(max(now.x,h.x),.05),j=1.-clamp((n>0.?n-.09:(-n-.35)*.4)*1.5,0.,1.);used=ok*mix(j*j,(1.-(1.-hold)*.50)/hold,trust);was=h;}
// without a past, steps are smoothed along the way the edge runs
float edge=hi.x-lo.x;if(used<.85&&edge>.05){vec2 t=vec2(f.x-e.x,b.x-a.x);float n=max(abs(t.x),abs(t.y));if(n>.03){t/=n;vec2 q1=t*.75/size,q2=t*1.9/size;vec2 u0=S/size;vec3 x=yc(sq(textureLod(src,u0+q1,0.).rgb))+yc(sq(textureLod(src,u0-q1,0.).rgb)),y=yc(sq(textureLod(src,u0+q2,0.).rgb))+yc(sq(textureLod(src,u0-q2,0.).rgb));now=mix(now,(x*1.1+y*.8+now)/4.8,smoothstep(.05,.16,edge)*(1.-used));}}
now=mix(now,was,used);o=vec4(un(clamp(cy(now),0.,1.)),fast>0.?fast:-uneasy);}`;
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
const EYE = `uniform highp sampler2D meter;uniform float exposure,adapt;uniform vec3 aim;out vec2 uv;flat out float ev;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;ev=exposure;if(adapt>0.)ev*=clamp(exp((aim.x-texelFetch(meter,ivec2(0),0).r)*.30*adapt),aim.y,aim.z);gl_Position=vec4(p,1.,1.);}`;
const GRADE = `uniform highp sampler2D src,bloom,discs;uniform float time,bloomAmt,vig,fade,sat,sharp,lens;uniform vec3 dark,light,lift;uniform vec2 px;in vec2 uv;flat in float ev;out vec4 o;
float dust(uvec2 p,uint t){uint v=p.x*1664525u+p.y*1013904223u+t*374761393u;v=((v>>((v>>28u)+4u))^v)*277803737u;v^=v>>22u;return float(v&65535u)/65535.-.5;}
vec3 sq(vec3 c){c=max(vec3(0.),c);return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
float T(float x){return x*(2.60*x+.03)/(x*(2.45*x+.60)+.17);}
// film: the curve is laid on the brightest channel, so an amber lamp stays amber, then a part is given back to the usual channel by channel curve, and only true glare goes pale
vec3 film(vec3 x){x=max(vec3(0.),x);float p=max(x.r,max(x.g,x.b))+1e-6,t=min(T(p),1.);vec3 a=x/p*t,b=min(vec3(T(x.r),T(x.g),T(x.b)),1.);vec3 c=mix(a,b,.30);return mix(c,vec3(t),smoothstep(2.2,26.,p)*.52);}
void main(){vec2 q=uv-.5;float r=dot(q,q);vec4 C=textureLod(src,uv,0.);vec3 c=C.rgb;
if(sharp>0.){vec3 e=sq(c),a=sq(textureLod(src,uv+vec2(px.x,0.),0.).rgb),b=sq(textureLod(src,uv-vec2(px.x,0.),0.).rgb),d=sq(textureLod(src,uv+vec2(0.,px.y),0.).rgb),f=sq(textureLod(src,uv-vec2(0.,px.y),0.).rgb),lo=min(e,min(min(a,b),min(d,f))),hi=max(e,max(max(a,b),max(d,f)));
float w=sharp*.22*(1.-.8*clamp(-C.a*2.5,0.,1.))*sqrt(clamp(min(lo.g,1.-hi.g)/max(hi.g,1e-4),0.,1.));c=un(clamp((e-(a+b+d+f)*w)/(1.-4.*w),lo,hi));}
if(lens>0.){vec4 d=textureLod(discs,uv,0.);c=mix(c,d.rgb,smoothstep(.06,.30,d.a));}
c=mix(c,textureLod(bloom,uv,0.).rgb,bloomAmt);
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
  const { gl } = G, prog = {}; for (const [n, s] of Object.entries({ shade: SHADE, soften: SOFTEN, ground: GROUND, steady: STEADY, calm: CALM, grow: GROW, rush: RUSH, apart: APART, discs: DISCS, fill: FILL, down: DOWN, up: UP, meter: METER, grade: GRADE })) prog[n] = G.program('post '+n, n === 'grade' ? EYE : FULL, s);
  const black = G.tex(1, 1, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, data: new Uint8Array([0, 0, 0, 255]) }), one = () => G.target(G.tex(1, 1, { filter: gl.NEAREST })), f2 = () => new Float32Array(2), half = { internal: gl.RG16F, format: gl.RG, filter: gl.NEAREST };
  const thrifty = gl.getExtension('EXT_color_buffer_float') ? { internal: gl.R11F_G11F_B10F, format: gl.RGB } : {};      // four bytes instead of eight wherever nobody needs alpha
  let world = null, W = 0, H = 0, set = null, ms = null, tier = 1, before = null, view = null, all = null, canvasW = 0, canvasH = 0, scene, meters = [one(), one()], fresh = true, lastFrame = -9, count = 0; const sets = new Map(), eyeAt = new Float32Array(3), last = new Float64Array(2);      // last: the time of the last picture, and of the last look at how fast the camera goes
  // Uniforms, filled in place. Decimal numbers have an array of their own each, because taking one out of an object by name makes a new object every time, and some twenty passes a picture did that
  const now = m4.id(), prev = m4.id(), back = m4.id(), jit = f2(), size = f2(), px = f2(), hpx = f2(), nearFar = f2(), proj = f2(), crowd = new Float32Array(CROWD*SPOTS*4), axes = new Float32Array(9), f1 = (x = 0) => new Float32Array([x]), f3 = () => new Float32Array(3);
  const U = { src: null, past: null, depthMap: null, mask: null, back, jit, size, full: size, px, nearFar, proj, crowd, people: 0, looks: 8, by: 2, turn: f1(), keep: f1(), tight: f1(2.4), amount: f1(), focus: f1(30), blur: f1(), reach: f1(), first: f1(), rate: f1(1), bloom: null, meter: null, discs: null, time: f1(), exposure: f1(1), bloomAmt: f1(), vig: f1(), fade: f1(1), sat: f1(1), sharp: f1(), adapt: f1(), lens: f1(), bright: f2(), dark: f3(), light: f3(), lift: f3(), aim: f3() }, put = (o, v) => { for (let i = 0; i < o.length; i++) o[i] = v[i]; };
  // what each program asks for, so that a pass sends that and nothing else
  const asks = {}; for (const p in prog) asks[p] = Object.entries(prog[p].u).filter(([k]) => k in U).map(([k, u]) => ({ k, loc: u.loc, unit: u.unit, how: u.unit !== undefined ? 0 : u.type === gl.INT ? 1 : u.type === gl.FLOAT_MAT4 ? 2 : u.type === gl.FLOAT ? 3 : u.type === gl.FLOAT_VEC2 ? 4 : u.type === gl.FLOAT_VEC3 ? 5 : 6 }));
  const send = p => { G.use(prog[p]); const l = asks[p]; for (let i = 0; i < l.length; i++) { const q = l[i], v = U[q.k]; switch (q.how) { case 0: gl.activeTexture(gl.TEXTURE0+q.unit); gl.bindTexture(v.target, v.tex); gl.uniform1i(q.loc, q.unit); break; case 1: gl.uniform1i(q.loc, v); break; case 2: gl.uniformMatrix4fv(q.loc, false, v); break; case 3: gl.uniform1fv(q.loc, v); break; case 4: gl.uniform2fv(q.loc, v); break; case 5: gl.uniform3fv(q.loc, v); break; default: gl.uniform4fv(q.loc, v); } } };
  // pass: covers everything, so what lies in the target is not needed any more and a chip that draws in tiles need not load it. over: blends into what is there. into: the same for the picture itself
  const COLOR = [gl.COLOR_ATTACHMENT0], BOTH = [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT], pass = (p, to, src) => { U.src = src; G.bind(to); if (to) gl.invalidateFramebuffer(gl.FRAMEBUFFER, COLOR); send(p); G.full(); }, over = (p, to, src) => { U.src = src; G.bind(to); send(p); G.full(); }, into = (p, src) => { U.src = src; gl.bindFramebuffer(gl.FRAMEBUFFER, set.plain); gl.viewport(0, 0, W, H); send(p); G.full(); };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f*(i%b); i = Math.floor(i/b); } return r-.5; }, HX = Array.from({ length: 16 }, (_, i) => halton(i+1, 2)), HY = Array.from({ length: 16 }, (_, i) => halton(i+1, 3));
  // ---- one set of buffers for each size. What a tier needs on top is made when that tier is first asked for, which is behind the loading screen too
  const chain = (w, h, from, n) => { const l = []; for (let a = w>>from, b = h>>from; l.length < n && a > 6 && b > 6; a >>= 1, b >>= 1) l.push(G.target(G.tex(a, b, thrifty))); return l; }, pair = (w, h, by) => [G.target(G.tex(w>>by, h>>by, half)), G.target(G.tex(w>>by, h>>by, half))];
  const look = (w, h) => ({ w, h, hist: [G.target(G.tex(w, h)), G.target(G.tex(w, h))], small: chain(w, h, 2, 4) }), unlook = v => { if (v) for (const t of [...v.hist, ...v.small]) G.free(t); };
  const make = (w, h) => { const s = { w, h, scene: G.target(G.tex(w, h), G.tex(w, h, { internal: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, filter: gl.NEAREST })), plain: gl.createFramebuffer(), own: null, wide: null, corners: null, fine: null, tall: null, lens: null, ms: null, kept: new Map() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.plain); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.scene.tex.tex, 0); return s; };
  const drop = s => { gl.deleteFramebuffer(s.plain); s.ms?.free(); unlook(s.own); for (const t of [s.scene, s.tall, ...(s.wide ?? []), ...(s.corners ?? []), ...(s.fine ?? []), ...(s.lens ?? []), ...s.kept.values()]) G.free(t); };
  const fit = (w, h, t, samples) => { const key = w*8192+h; let s = sets.get(key); if (!s) sets.set(key, s = make(w, h));
    if (t === 1 && canvasW) all ??= look(canvasW, canvasH); else s.own ??= look(w, h);
    if (t > 1) { s.tall ??= G.target(G.tex(w, h)); s.lens ??= [G.target(G.tex(w>>1, h>>1)), G.target(G.tex(w>>1, h>>1))]; } if (t === 2) s.corners ??= pair(w, h, 2); if (t > 2) { s.fine ??= pair(w, h, 1); s.wide ??= chain(w, h, 1, 7); } if (samples > 1) s.ms ??= G.msaa(w, h, samples); return s; };
  // the camera borrowed for a finishing move is close and narrow: the street behind goes soft
  const near = { focus: 3, blur: 0 }, close = () => { const h = world?.hero, c = world?.cam; if (!h?.p || world.state !== 'play') return null; const p = h.p, e = c.p, x = p[0]-e[0], y = p[1]+1.1-e[1], z = p[2]-e[2], d = Math.sqrt(x*x+y*y+z*z); near.blur = .52*Math.min(1, Math.max(0, (.98-c.fov/(world.settings.fov ?? 1))/.14))*Math.min(1, Math.max(0, (4.2-d)/1.2)); near.focus = d; return near; };
  // ---- what only some tiers and moments ask for, kept out of the way of the rest
  const ground = () => { const by = U.by = tier > 2 ? 2 : 4, l = tier > 2 ? set.fine : set.corners; U.looks = tier > 2 ? 8 : 4; put(U.bright, world.grade?.ao ?? NIGHT.ao); const e = world.cam.p, Q = P.crowd; U.people = Q?.n ?? 0;
    for (let i = 0, k = U.people*SPOTS*4; i < k; i += 4) { const d = Q.data, x = d[i]-e[0], y = d[i+1]-e[1], z = d[i+2]-e[2], a = axes; crowd[i] = a[0]*x+a[1]*y+a[2]*z; crowd[i+1] = a[3]*x+a[4]*y+a[5]*z; crowd[i+2] = a[6]*x+a[7]*y+a[8]*z; crowd[i+3] = d[i+3]; }
    U.depthMap = scene.depth; U.turn[0] = P.on.taa ? (count%8)*.618 : 0; pass('shade', l[0], scene.tex); pass('soften', l[1], l[0].tex); hpx[0] = by/W; hpx[1] = by/H; U.px = hpx;
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); into('ground', l[1].tex); gl.disable(gl.BLEND); U.px = px; };
  const soft = (L, src) => { const a = set.lens[0], b = set.lens[1]; U.focus[0] = L.focus; U.blur[0] = L.blur; px[0] = 1/W; px[1] = 1/H; pass('apart', a, src); hpx[0] = 2/W; hpx[1] = 2/H; U.px = hpx; U.reach[0] = H*.012; pass('discs', b, a.tex); pass('fill', a, b.tex); U.px = px; U.discs = a.tex; U.lens[0] = 1; };
  const tone = opt => { U.time[0] = opt.time; U.exposure[0] = opt.exposure ?? 1; U.bloomAmt[0] = (opt.bloom ?? .12)*1.25; U.vig[0] = opt.vignette ?? .35; U.fade[0] = opt.fade ?? 1; U.sat[0] = (opt.saturation ?? 1.06)*1.06; U.sharp[0] = P.on.sharpen && tier > 0 ? tier > 1 ? 1 : .7 : 0; U.adapt[0] = P.on.adapt ? 1 : 0; const c = opt.tint ?? NIGHT, m = opt.meter ?? NIGHT; put(U.dark, c.dark ?? NIGHT.dark); put(U.light, c.light ?? NIGHT.light); put(U.lift, c.lift ?? NIGHT.lift); U.aim[0] = m.mid ?? NIGHT.mid; U.aim[1] = m.lo ?? NIGHT.lo; U.aim[2] = m.hi ?? NIGHT.hi; };
  const P = { black, on: { taa: true, occlusion: true, lens: true, rush: true, adapt: true, sharpen: true }, lens: null, rush: 0, prog, get frames() { return count; }, get history() { return view?.hist[1]; }, get meter() { return meters[0]; },
    crowd: null,                                                                 // set by render/figures.js: { n, data } world points and sizes of the people near the camera
    link(w) { world = w; },
    cut() { fresh = true; before = null; },                                     // another place: the next picture is not mixed with the last one, and the eye is used to it at once
    get tier() { return tier; }, get sizes() { return sets.size; },
    use(w, h, t = tier, samples = 1) { const s = fit(w, h, t, samples); tier = t; ms = samples > 1 ? s.ms : null; P.ms = ms ?? s.scene; const v = t === 1 && canvasW ? all : s.own; if (v !== view) { if (view && !fresh) before ??= view.hist[1].tex; view = v; } if (s === set) return; set = s; W = w; H = h; size[0] = w; size[1] = h; scene = P.scene = s.scene; },
    resize(w, h) { if (w !== W || h !== H) { P.prepare([{ w, h, tier }], w, h); P.use(w, h); } },      // this size and no other
    // makes what the list [{ w, h, tier, samples }] needs and gives back everything else. w, h: the canvas, if tier 1 shall gather its picture at that size
    prepare(list, w = 0, h = 0) { canvasW = w; canvasH = h; if (all && (all.w !== w || all.h !== h)) { if (view === all) { view = null; before = null; fresh = true; } unlook(all); all = null; } const want = new Set(); for (const l of list) { fit(l.w, l.h, l.tier, l.samples ?? 1); want.add(l.w*8192+l.h); } for (const [k, s] of sets) if (!want.has(k)) { before = null; if (s === set) { set = null; fresh = true; } if (s.own && s.own === view) { view = null; fresh = true; } drop(s); sets.delete(k); } },
    keep(name, w, h, opt) { let t = set.kept.get(name); if (t && t.w === w && t.h === h) return t; G.free(t); set.kept.set(name, t = G.target(G.tex(w, h, opt))); return t; },
    begin() {
      const c = world?.cam; if (c) {
        now.set(c.vp); nearFar[0] = c.near; nearFar[1] = c.far; const m = now, lx = Math.sqrt(m[0]*m[0]+m[4]*m[4]+m[8]*m[8]), ly = Math.sqrt(m[1]*m[1]+m[5]*m[5]+m[9]*m[9]); proj[0] = 1/lx; proj[1] = 1/ly; for (let i = 0; i < 3; i++) { axes[i] = m[i*4]/lx; axes[3+i] = m[i*4+1]/ly; axes[6+i] = m[i*4+3]; }
        // up to four steps lie between two pictures when they come slowly
        const f = world.frame ?? 0; if (f-lastFrame > 9 || f < lastFrame) fresh = true; const i = count%(view.w > W ? 16 : 8), taa = P.on.taa; jit[0] = taa ? HX[i]*.9 : 0; jit[1] = taa ? HY[i]*.9 : 0; const jx = 2*jit[0]/W, jy = 2*jit[1]/H, v = c.vp, n = c.inv; for (let k = 0; k < 4; k++) { v[k*4] += jx*v[k*4+3]; v[k*4+1] += jy*v[k*4+3]; n[12+k] -= jx*n[k]+jy*n[4+k]; }
        m4.mul(prev, n, back);
        const p = c.p, dt = world.time-last[1]; if (dt > 0) { const x = p[0]-eyeAt[0], y = p[1]-eyeAt[1], z = p[2]-eyeAt[2], v = Math.sqrt(x*x+y*y+z*z)/dt, k = fresh || v > 150 ? 0 : Math.min(1, Math.max(0, (v-17)/22))*.42*(world.settings?.cameraMotion ?? 1); P.rush += (k-P.rush)*(fresh ? 1 : Math.min(1, dt*7)); last[1] = world.time; eyeAt[0] = p[0]; eyeAt[1] = p[1]; eyeAt[2] = p[2]; } else if (dt < 0) last[1] = world.time; lastFrame = f; }
      G.bind(ms ?? scene); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); },
    // with one sample the scene is already where it belongs
    resolve() {
      if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.fbo); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, BOTH); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); if (world && P.on.occlusion && tier > 1) ground(); },
    finish(opt) {
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); let src = scene.tex; U.depthMap = scene.depth; U.px = px; const hist = view.hist, dear = tier > 1, vw = view.w, vh = view.h, more = vw*vh/(W*H); U.tight[0] = 2.4*Math.min(more, 2.2);
      if (world) { world.cam.vp.set(now); if (P.on.taa) { U.past = before ?? hist[1].tex; U.keep[0] = fresh ? 0 : .93; pass(dear ? 'steady' : more > 1.02 ? 'grow' : 'calm', hist[0], src); src = hist[0].tex; const t = hist[0]; hist[0] = hist[1]; hist[1] = t; } }      // the newest is hist[1] from here on
      before = null;
      if (dear && world && P.on.rush && P.rush > .02 && !world.settings?.reduceMotion && !fresh) { U.mask = scene.tex; U.amount[0] = P.rush; pass('rush', set.tall, src); src = set.tall.tex; }
      const L = dear && P.on.lens ? P.lens ?? (world?.state === 'title' ? TITLE : close()) : null; U.lens[0] = 0; U.discs = black; if (L && L.blur > .01) soft(L, src);
      const wide = tier > 2, l = wide ? set.wide : view.small, n = l.length; let from = src; for (let i = 0; i < n; i++) { const k = i || wide ? 1 : 2; px[0] = k/from.w; px[1] = k/from.h; U.first[0] = i ? 0 : 1; pass('down', l[i], from); from = l[i].tex; }      // from full size straight to a quarter the 13 looks lie twice as far apart
      const dt = opt.time-last[0]; last[0] = opt.time; U.past = meters[0].tex; U.rate[0] = fresh || dt < 0 || dt > .5 ? 1 : 1-Math.exp(-dt*1.4); pass('meter', meters[1], l[Math.min(wide ? 4 : 3, n-1)].tex); { const t = meters[0]; meters[0] = meters[1]; meters[1] = t; }
      // every step up mixes with the one below it instead of adding, so bloom spreads light and never makes any
      gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); for (let i = n-1; i > 0; i--) { const t = l[i].tex; gl.blendColor(0, 0, 0, i > 4 || !wide ? .62 : .56); px[0] = 1/t.w; px[1] = 1/t.h; over('up', l[i-1], t); } gl.disable(gl.BLEND);
      px[0] = 1/vw; px[1] = 1/vh; U.bloom = l[0].tex; U.meter = meters[0].tex; tone(opt); pass('grade', null, src); gl.depthMask(true); prev.set(now); fresh = false; count++; } };
  return P;
}
