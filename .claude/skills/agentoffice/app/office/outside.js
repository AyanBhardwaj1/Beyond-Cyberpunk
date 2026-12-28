// What stands around the plaza and is made here, without a file: the sky, our tower, the houses across the street, wind in the trees. What moves is in street.js.
import { FULL } from '../engine/gl.js';
import { m4, rng } from '../engine/math.js';
import { createStreet, POLES, POLE, view } from './street.js';

export const AIR = `const vec3 SUN=vec3(.79428,.26807,-.54607);const vec3 SUNC=vec3(1.,.60,.30)*2.39;
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float hs(vec3 p){return hs(p.xy+p.z*17.31+.7);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec3 air(vec3 d){float s=max(dot(d,SUN),0.),e=max(d.y,0.),z=dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5;vec3 hz=mix(vec3(.62,.45,.42),vec3(1.95,1.02,.50),pow(z,3.)),zn=mix(vec3(.15,.225,.42),vec3(.23,.27,.41),z);return mix(zn,hz,exp(-e*mix(5.,3.6,z)))+vec3(1.,.52,.22)*(pow(s,8.)*.35+pow(s,64.)*.9);}
vec3 amb(vec3 n){return mix(vec3(.30,.25,.21),vec3(.40,.42,.52),n.y*.5+.5)*(1.+.25*dot(n,SUN));}`;
const SKYDRAW = `${AIR}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.97;}
vec3 sky(vec3 d){vec3 c=air(d);float z=dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5;if(d.y<=.003)return c;vec2 p=d.xz/(d.y+.12)*1.15;p=vec2(p.x*.55-p.y*.83,(p.x*.83+p.y*.55)*2.);float n=fbm(p+fbm(p*.7+3.)*.9),k=smoothstep(.46,.76,n)*smoothstep(0.,.16,d.y);vec3 lit=mix(vec3(.42,.34,.40),vec3(2.5,1.15,.60),pow(z,2.6)*(1.-.55*smoothstep(.5,.85,n)));c=mix(c,lit,k*.62);c+=vec3(.9,.46,.26)*smoothstep(.55,.9,vn(p*vec2(3.1,.8)+11.)*.6+n*.5)*.12*z*smoothstep(.05,.3,d.y);return c;}`;
const BAKE_FS = `${SKYDRAW}uniform vec3 fx,fy,fz;in vec2 uv;out vec4 o;void main(){vec2 q=uv*2.-1.;o=vec4(sky(normalize(fz+fx*q.x+fy*q.y)),1.);}`;
const SKY_FS = `${AIR}uniform samplerCube sky;uniform mat4 ivp;uniform vec3 eye;in vec2 uv;out vec4 o;void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);vec3 c=textureLod(sky,d,0.).rgb;c+=smoothstep(.99955,.99985,dot(d,SUN))*vec3(30.,17.,8.);o=vec4(c,1.);}`;

// Houses and tower. S: kind, own number, how many rooms are lit, colour. kind 0 our tower, 1 bronze, 2 glass house, 3 stone house, 4 ground, 5 roof, 6 crown
const FACE_VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aS;uniform mat4 vp;out vec3 P,N;out vec2 U;flat out vec4 S;void main(){P=aP;N=aN;U=aU;S=aS;gl_Position=vp*vec4(aP,1.);}`;
export const ROOMS = `
vec3 firm(vec3 r){return vec3(abs(r.x)<1e-3?1e-3:r.x,abs(r.y)<1e-3?1e-3:r.y,max(r.z,1e-3));}
vec3 shop(vec2 u,vec3 P,vec3 N,vec3 d,vec3 rf,float seed){float W=6.;vec2 id=vec2(floor(u.x/W),seed);vec2 p=vec2(fract(u.x/W)*W,u.y);float a=hs(id),b=hs(id+3.7),dw=max(fwidth(u.x),.01);vec3 T=normalize(cross(vec3(0.,1.,0.),N)),r=firm(vec3(dot(d,T),d.y,max(-dot(d,N),.02)));vec3 warm=mix(vec3(1.,.66,.36),vec3(1.,.86,.68),b);
if(p.y>3.35){vec3 k=a<.25?vec3(.035,.09,.08):a<.5?vec3(.16,.03,.025):a<.75?vec3(.03,.045,.09):vec3(.045,.035,.03);float t=smoothstep(.0,.06,p.x-1.1)*smoothstep(.0,.06,4.9-p.x-a*1.4)*step(3.62,p.y)*step(p.y,3.98)*step(.34,fract(p.x*(2.6+b)+.2));return k*1.4+warm*2.6*mix(t,.35*step(3.62,p.y)*step(p.y,3.98),clamp(dw*2.,0.,1.));}
vec3 box=vec3(W,3.35,5.),t0=(step(vec3(0.),r)*box-vec3(p,0.))/r;float m=min(t0.x,min(t0.y,t0.z));vec3 q=vec3(p,0.)+r*m;vec3 c;
if(m==t0.y)c=r.y>0.?vec3(.5)+3.5*step(abs(fract(q.z/1.6)-.5),.07)*step(abs(fract(q.x/1.5)-.5),.12):vec3(.20,.15,.11);
else{vec2 g=m==t0.z?q.xy:vec2(q.z,q.y);float sh=step(.12,fract(g.y/.52));vec2 k=floor(vec2(g.x/.24,g.y/.52));float h=hs(k+id*7.);vec3 good=mix(vec3(.55,.42,.30),h<.3?vec3(.45,.10,.06):h<.55?vec3(.10,.22,.24):h<.8?vec3(.60,.48,.25):vec3(.62,.58,.52),.8);if(a<.36)c=mix(vec3(.16,.10,.06),mix(vec3(.42,.33,.25),good,.45)*(.6+.4*h),sh*step(g.y,2.6)*step(.1,fract(g.x/.24))*step(.25,hs(k+id*3.)));
else if(a<.68){vec2 e=vec2(floor(g.x/.13),floor(g.x/1.9));float ln=.55+.5*hs(vec2(e.x,id.x)),on=step(g.y,1.75)*step(1.75-ln,g.y)*step(.2,fract(g.x/1.9))*step(.18,hs(e+id));vec3 cl=mix(vec3(.30,.27,.24),hs(e+id*5.)<.5?vec3(.07,.075,.09):vec3(.34,.12,.08),hs(e.yx+id));c=mix(vec3(.50,.43,.36),cl,on);}
else c=g.y<1.1?vec3(.17,.095,.05):g.y<1.16?vec3(.6,.5,.4):mix(vec3(.10,.16,.14),vec3(.42,.36,.28),step(1.9,g.y));if(g.y>2.6)c=vec3(.42,.34,.27);}
c*=1.25-.10*q.z;vec3 f=vec3(p,0.)+r*(1.1/r.z);if(a>=.68){vec3 l=vec3(p,0.)+r*(1.7/r.z);vec2 e=vec2(fract(l.x/1.5)-.5,(l.y-2.35)/1.5);c+=warm*5.*smoothstep(.085,.06,length(e))*step(.4,l.x)*step(l.x,W-.4);}float w=step(f.y,1.55)*(step(abs(f.x-W*(.24+.12*b)),.20)+step(abs(f.x-W*(.68+.1*a)),.26)*step(f.y,1.0));c*=1.-.72*clamp(w,0.,1.);float fr=max(step(abs(fract(p.x/2.+.0)-.5),.485)<.5?1.:0.,step(p.y,.32));vec3 o=mix(c*warm*1.35,vec3(.03,.026,.022),fr);return o+rf*.05;}
// a room behind the window: walls, ceiling with lines of light, a few dark shapes
vec3 inside(vec2 p,vec2 b,vec3 r,vec3 k,float lit){vec3 box=vec3(b,6.5),q0=vec3(p,0.),t=(step(vec3(0.),r)*box-q0)/r;float m=min(t.x,min(t.y,t.z));vec3 q=q0+r*m;float h=hs(k),on=max(step(hs(k+3.),lit),step(hs(vec2(k.y,k.z)+5.),.10))*(.55+.45*hs(k+11.)),v;
if(m==t.y)v=r.y>0.?.55+5.5*step(abs(fract(q.z/2.6+.2)-.5),.045)*step(.4,q.x)*step(q.x,b.x-.4):.16;else if(m==t.z){v=.50+.25*h;v*=1.-.6*step(abs(q.x/b.x-.3-.4*h),.10)*step(q.y,2.2);}else v=.42;v*=1.-.07*q.z;vec3 g=q0+r*(2.2/max(r.z,.05));v*=1.-.65*step(g.y,.8)*step(abs(g.x/b.x-.5),.38);vec3 w=mix(vec3(1.,.60,.30),vec3(1.,.80,.58),hs(k+7.));return w*v*mix(.13,.62,on);}
// smooth stripes: how much of the pixel lies on a line that covers a..b of every unit
float line(float x,float a,float b,float w){w=max(w,1e-3);vec2 e=vec2(x-w*.5,x+w*.5),f=floor(e)*(b-a)+clamp(fract(e)-a,0.,b-a);return clamp((f.y-f.x)/w,0.,1.);}
vec3 glass(vec3 P,vec3 N,vec2 U,vec3 d,vec3 refl,float mod_,float fl,float rooms,float seed,float lit,vec3 tint,vec2 w){vec3 T=normalize(cross(vec3(0.,1.,0.),N));vec3 r=firm(vec3(dot(d,T),d.y,max(-dot(d,N),.02)));float R=mod_*rooms;vec2 c=vec2(floor(U.x/R),floor(U.y/fl)),p=vec2(fract(U.x/R)*R,fract(U.y/fl)*fl);
float far=smoothstep(.35,1.6,max(w.y/fl,w.x/R));vec3 in_=vec3(1.,.68,.40)*(.07+.34*lit);if(far<1.)in_=mix(inside(p,vec2(R,fl),r,vec3(c,seed),lit),in_,far);
float F=.34+.66*pow(1.-clamp(-dot(d,N),0.,1.),3.);F*=.94+.12*hs(vec3(floor(U.x/mod_),c.y,seed+2.));vec3 c1=in_*tint*(1.-F)+refl*F;return c1;}`;
const FACE_FS = `${AIR}${ROOMS}uniform vec3 eye;uniform samplerCube env;in vec3 P,N;in vec2 U;flat in vec4 S;out vec4 o;
vec3 haze(vec3 c,vec3 d,float D){float f=1.-exp(-D*.00105*exp(-max(P.y,0.)/190.));return mix(c,air(normalize(vec3(d.x,max(d.y,0.)*.4+.03,d.z)))*.80,f);}
void main(){vec3 d=P-eye;float D=length(d);d/=D;vec3 n=normalize(N);int k=int(S.x+.5);float sun=max(dot(n,SUN),0.);vec3 c,r=reflect(d,n);r.y=abs(r.y);vec2 w=max(fwidth(U),vec2(1e-4));
if(k==0||k==2){vec3 rf=textureLod(env,r,k==0?.6:1.4).rgb;rf+=vec3(9.,4.8,2.2)*smoothstep(.985,.9995,dot(r,SUN));float fl=k==0?3.6:3.8,md=k==0?1.417:1.5;c=glass(P,n,U,d,rf,md,fl,k==0?4.:3.,S.y,S.z,k==0?vec3(.70,.80,.82):vec3(.62,.70,.72),w);
 float sl=line(U.y/fl,k==0?.0:.0,k==0?.085:.20,w.y/fl);vec3 sc=k==0?vec3(.20,.135,.08):mix(vec3(.10,.10,.11),vec3(.20,.17,.15),S.w);c=mix(c,sc*(amb(n)+SUNC*sun)+rf*.05,sl);if(k==2){float m=line(U.x/md,0.,.07,w.x/md);c=mix(c,vec3(.05)*(amb(n)+SUNC*sun),m);if(U.y<4.3)c=mix(vec3(.05),shop(U,P,n,d,rf,S.y),line(U.x/6.,.02,.98,w.x/6.));}}
else if(k==1){float nv=max(-dot(d,n),0.);vec3 alb=vec3(.52,.32,.17);c=alb*(amb(n)*.55+SUNC*sun*.62)+alb*textureLod(env,r,3.2).rgb*.55+SUNC*pow(max(dot(r,SUN),0.),24.)*alb*2.;}
else if(k==3){float wx=mix(2.1,3.2,hs(vec2(S.y,3.))),fl=3.5;vec3 al=S.w<.33?vec3(.34,.27,.20):S.w<.66?vec3(.27,.145,.095):vec3(.36,.33,.30);al*=.85+.3*hs(vec2(S.y,9.));float ww=line(U.x/wx,.24,.76,w.x/wx)*line(U.y/fl,.26,.82,w.y/fl)*step(U.y,1e4);vec3 rf=textureLod(env,r,2.).rgb;vec3 g=glass(P,n,U,d,rf,wx,fl,1.,S.y,S.z,vec3(.62,.66,.66),w);
 float gr=.93+.07*vn(U*vec2(1.3,5.));float led=line(U.y/fl,.0,.05,w.y/fl)*.35;c=al*gr*(1.+led)*(amb(n)+SUNC*sun);c=mix(c,g,ww);if(U.y<4.3)c=mix(c*.6,shop(U,P,n,d,rf,S.y),line(U.x/6.,.035,.965,w.x/6.)*step(U.y,4.15));}
else if(k==4){vec2 q=P.xz;float road=max(step(abs(q.y+67.),7.),max(step(abs(q.x+59.),7.),step(abs(q.x-141.),7.)*step(q.y,300.)));vec3 al=mix(vec3(.33,.30,.27),vec3(.060,.058,.060),road);float far=smoothstep(60.,20.,D);al*=1.-.12*far*max(line(q.x/1.2,.0,.02,w.x),line(q.y/.6,0.,.03,w.y))*(1.-road);if(q.x>58.&&q.y<-78.&&q.x<134.)al=mix(vec3(.085,.115,.04),vec3(.13,.15,.05),vn(q*.4));al*=.9+.2*vn(q*.35);float shade=smoothstep(.35,.65,vn(q*vec2(.03,.05)+4.));c=al*(amb(vec3(0.,1.,0.))+SUNC*.268*mix(.25,1.,shade));}
else if(k==6){c=vec3(1.,.66,.36)*2.6;}
else{c=vec3(.12,.115,.11)*(amb(n)+SUNC*sun);}
o=vec4(haze(c,d,D),1.);}`;

// Trees: one mesh for bark and leaves, many times. L: how far out in the crown, own number, stem to tip
const TREE_VS = `layout(location=0) in vec3 aP;layout(location=1) in uint aM;layout(location=2) in vec4 aN;layout(location=3) in vec2 aU;layout(location=4) in vec4 aL;layout(location=5) in vec4 iA;layout(location=6) in vec2 iB;uniform mat4 vp;uniform vec3 lo,hi,mid;uniform float time;out vec3 P,N,L;out vec2 T;flat out float K,near;
void main(){vec3 p=mix(lo,hi,aP);float leaf=step(aL.z,.95),k=max(p.y-2.5,0.)*.012,t=time+iA.w*3.;K=floor(aL.w*255.+.5);near=iB.y;T=step(.01,aU);
// a card is folded along its middle, and its tip hangs
if(leaf>.5){float e=abs(T.x-T.y),up=sign(aN.y+.001);p+=aN.xyz*up*(e*.034-T.x*T.y*.050)*K;}p.xz+=vec2(sin(t*.9+p.y*.4),cos(t*.7+p.x*.5))*k*.8;p+=leaf*aL.z*.035*vec3(sin(t*5.+aL.y*40.),cos(t*6.1+aL.y*63.),sin(t*4.3+aL.y*91.));
float c=cos(iB.x),s=sin(iB.x);p*=iA.z;P=vec3(iA.x+c*p.x+s*p.z,p.y,iA.y-s*p.x+c*p.z);vec3 n=aN.xyz;if(leaf>.5)n=normalize(mix(n*sign(n.y+.001),normalize(p/iA.z-mid),.72));N=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);L=aL.xyz;gl_Position=vp*vec4(P,1.);}`;
const TREE_FS = `${AIR}uniform vec3 eye;in vec3 P,N,L;in vec2 T;flat in float K,near;out vec4 o;
// three leaves on a twig: x how far outside the outline, y how near to the middle rib, z which one
vec3 one(vec2 p,vec2 a,vec2 b,float w,float k){vec2 d=b-a;float l=length(d);d/=l;float t=dot(p-a,d)/l,s=abs(dot(p-a,vec2(-d.y,d.x)));return vec3(s-w*sqrt(max(4.*t*(1.-t),0.))*(1.15-.55*t)+max(max(-t,t-1.),0.),s,k);}
vec3 twig(vec2 q){vec2 p=vec2(q.x+q.y,q.x-q.y)*.5;vec3 a=one(p,vec2(.30,0.),vec2(1.,0.),.150,0.),b=one(p,vec2(.16,.02),vec2(.52,.47),.125,1.),c=one(p,vec2(.16,-.02),vec2(.52,-.47),.125,2.);if(b.x<a.x)a=b;if(c.x<a.x)a=c;float s=abs(p.y)-.012+max(p.x-.5,0.)*4.;if(s<a.x)a=vec3(s,.0,3.);return a;}
void main(){if(abs(near)<1.){float g=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));if(near>0.?g>near:g<=-near)discard;}vec3 n=normalize(N),v=normalize(eye-P);vec3 c;if(L.z>.95){vec3 al=vec3(.105,.075,.052)*(.8+.4*vn(vec2(P.y*3.,atan(n.x,n.z)*6.)));c=al*(amb(n)+SUNC*max(dot(n,SUN),0.)*.75);}
else{vec2 t=T*K;float E=length(fwidth(t));vec3 w=twig(fract(t));if(w.x>max(0.,E*1.6-.03))discard;n=normalize(n+vec3(sin(L.y*50.+w.z*2.),0.,cos(L.y*70.+w.z*2.))*.30);vec3 al=mix(vec3(.105,.150,.030),vec3(.30,.215,.045),smoothstep(.35,1.,L.y));al*=(.75+.5*fract(L.y*7.3))*(.86+.12*w.z)*(1.+.35*smoothstep(.016,.004,w.y)*smoothstep(.10,.02,E));float ao=mix(.30,1.,smoothstep(.25,1.,L.x)),nl=dot(n,SUN),tr=pow(max(dot(-v,SUN),0.),3.);c=al*(amb(n)*ao*.95+SUNC*ao*(max(nl*.7+.3,0.)*.80+(.35+1.6*tr)*smoothstep(.3,-.6,nl)*.55));c+=al*vec3(1.,.8,.3)*SUNC*tr*.8*ao;}o=vec4(c,1.);}`;

// ---------------------------------------------------------------- shapes
function facades(T) {
  const V = [], I = [], r = rng(41), n0 = () => V.length/12, put = (p, n, u, s) => V.push(...p, ...n, ...u, ...s);
  const quad = (a, b, c, d, n, ua, ub, uc, ud, s) => { const k = n0(); put(a, n, ua, s); put(b, n, ub, s); put(c, n, uc, s); put(d, n, ud, s); I.push(k, k+1, k+2, k, k+2, k+3); };
  // ---- our tower: a square with soft corners that turns a little and grows slimmer on its way up, with bronze fins that follow the turn
  const FL = 3.6, floors = 84, M = 96, step = 6, half = T.half, top = floors*FL, tau = Math.PI*2;
  const ring = (y, m) => { const k = y/top, w = half*(1-.30*k**1.25), rad = .5+w*.62*Math.min(1, k*1.5), a = .62*k**1.35, per = 8*(w-rad)+tau*rad; let s = (m/M)*per, L = 2*(w-rad), q = tau*rad/4, side = 0; const add = L+q; s = (s+L/2)%per; side = Math.floor(s/add); s -= side*add; let x, z, nx, nz;
    if (s < L) { x = -L/2+s; z = -w; nx = 0; nz = -1; } else { const b = (s-L)/rad; x = L/2+Math.sin(b)*rad; z = -w+rad-Math.cos(b)*rad; nx = Math.sin(b); nz = -Math.cos(b); } const e = side*Math.PI/2+a, c = Math.cos(e), t = Math.sin(e); return { p: [T.x+c*x-t*z, T.base+y, T.z+t*x+c*z], n: [c*nx-t*nz, .30*half/top*.8, t*nx+c*nz], u: per*(m/M) }; };
  const per0 = 1.417*M, rows = floors/step; const glass = [0, 7, .30, 0], bronze = [1, 0, 0, 0];
  for (let j = 0; j < rows; j++) for (let m = 0; m < M; m++) { const a = ring(j*step*FL, m), b = ring(j*step*FL, m+1), c = ring((j+1)*step*FL, m+1), d = ring((j+1)*step*FL, m), k = n0(), u0 = m*1.417, u1 = u0+1.417, v0 = j*step*FL, v1 = v0+step*FL; for (const [q, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [d, u0, v1]]) put(q.p, q.n, [u, v], glass); I.push(k, k+1, k+2, k, k+2, k+3); }
  const crown = top+13;
  for (let m = 0; m < M; m++) { let was = null; for (let j = 0; j <= rows+2; j++) { const y = j <= rows ? j*step*FL : top+(j-rows)*6.5, q = ring(y, m), deep = .55, half_ = .07, t = [-q.n[2], 0, q.n[0]], out = i => [q.p[0]+q.n[0]*i, q.p[1], q.p[2]+q.n[2]*i], sh = (p, i) => [p[0]+t[0]*i, p[1], p[2]+t[2]*i], now = { a: sh(out(j > rows ? -.1 : 0), -half_), b: sh(out(deep), -half_), c: sh(out(deep), half_), d: sh(out(j > rows ? -.1 : 0), half_), n: q.n, t };
      if (was) { const z = [0, 0], nt = t.map(x => -x); quad(was.a, was.b, now.b, now.a, nt, z, z, z, z, bronze); quad(was.b, was.c, now.c, now.b, q.n, z, z, z, z, bronze); quad(was.c, was.d, now.d, now.c, t, z, z, z, z, bronze); } was = now; } }
  const roof = n0(), R = Array.from({ length: M }, (_, m) => ring(top, m).p); put([T.x, T.base+top, T.z], [0, 1, 0], [0, 0], [6, 0, 0, 0]); R.forEach(p => put(p, [0, 1, 0], [0, 0], [6, 0, 0, 0])); for (let m = 0; m < M; m++) I.push(roof, roof+1+m, roof+1+(m+1)%M);
  // ---- houses
  const house = (x, z, w, d, h, kind, turn = 0) => { const s = [kind, Math.floor(r()*900), .20+r()*.28, r()], blocks = h > 60 && r() < .75 ? [[w, d, 0, h*.62], [w*.78, d*.78, h*.62, h*.9], [w*.5, d*.5, h*.9, h]] : [[w, d, 0, h]]; if (h > 25) blocks.push([w*.3, d*.3, h, h+4+r()*5]);
    blocks.forEach(([a, b, y0, y1], bi) => { const X = [x-a/2, x+a/2], Z = [z-b/2, z+b/2], k = bi === blocks.length-1 && h > 25 ? [5, 0, 0, 0] : s; quad([X[0], y0, Z[1]], [X[1], y0, Z[1]], [X[1], y1, Z[1]], [X[0], y1, Z[1]], [0, 0, 1], [0, y0], [a, y0], [a, y1], [0, y1], k); quad([X[1], y0, Z[0]], [X[0], y0, Z[0]], [X[0], y1, Z[0]], [X[1], y1, Z[0]], [0, 0, -1], [0, y0], [a, y0], [a, y1], [0, y1], k); quad([X[1], y0, Z[1]], [X[1], y0, Z[0]], [X[1], y1, Z[0]], [X[1], y1, Z[1]], [1, 0, 0], [0, y0], [b, y0], [b, y1], [0, y1], k); quad([X[0], y0, Z[0]], [X[0], y0, Z[1]], [X[0], y1, Z[1]], [X[0], y1, Z[0]], [-1, 0, 0], [0, y0], [b, y0], [b, y1], [0, y1], k); quad([X[0], y1, Z[0]], [X[1], y1, Z[0]], [X[1], y1, Z[1]], [X[0], y1, Z[1]], [0, 1, 0], [0, 0], [0, 0], [0, 0], [0, 0], [5, 0, 0, 0]); }); };
  // across the street, from the corner on the left to the park; low towards the sun
  let x = -52+2; for (const [w, h, k] of [[24, 46, 3], [21, 74, 2], [18, 38, 3], [15, 30, 3]]) { house(x+w/2, -79-15, w-.5, 30, h, k); x += w; }
  x = -50; for (const [w, h, k] of [[30, 120, 2], [28, 88, 3], [22, 64, 3]]) { house(x+w/2, -150, w-2, 34, h, k); x += w; }
  for (const [z, w, h, k] of [[-40, 30, 62, 3], [-8, 28, 96, 2], [24, 32, 54, 3], [60, 34, 130, 2], [-98, 34, 84, 3]]) house(-66-15, z, 30, w-2, h, k);
  for (const [z, w, h, k] of [[4, 30, 58, 3], [38, 32, 112, 2], [76, 36, 76, 3]]) house(70+15, z, 30, w-2, h, k);
  for (const [a, w, h, k] of [[-34, 26, 70, 3], [-4, 28, 140, 2], [28, 30, 92, 3], [58, 26, 60, 3]]) house(a, 62, w-2, 40, h, k);
  for (let i = 0; i < 95; i++) { const a = r()*tau, D = 190+r()**1.4*520, px = 4+Math.cos(a)*D, pz = -30+Math.sin(a)*D, w = 24+r()*22, off = Math.abs(Math.atan2(Math.sin(a-Math.atan2(-.546, .794)), Math.cos(a-Math.atan2(-.546, .794)))); if (Math.abs(px+59) < 24 || Math.abs(px-141) < 24 || (Math.abs(pz+67) < 24)) continue; let h = 45+r()**2*190+D*.05; if (off < .62) h = Math.min(h, D*(.06+.10*(off/.62))); house(px, pz, w, w*(.8+.4*r()), h, r() < .45 ? 2 : 3); }
  // ---- poles for the flags, and the covers in the street that steam
  for (const [x, z] of POLES) for (let i = 0; i < 10; i++) for (const [ra, rb, y0, y1] of [[.13, .13, 0, .10], [.062, .036, .10, POLE], [.07, .02, POLE, POLE+.10]]) { const at = (k, q) => [Math.cos(k/10*tau)*q, Math.sin(k/10*tau)*q], a = at(i, ra), b = at(i+1, ra), c = at(i+1, rb), d = at(i, rb), m = at(i+.5, 1), z0 = [0, 0]; quad([x+a[0], y0, z+a[1]], [x+b[0], y0, z+b[1]], [x+c[0], y1, z+c[1]], [x+d[0], y1, z+d[1]], [m[0], 0, m[1]], z0, z0, z0, z0, bronze); }
  for (const [x, z] of [[-6.5, -67], [22.5, -63.8]]) quad([x-.36, -.119, z+.36], [x+.36, -.119, z+.36], [x+.36, -.119, z-.36], [x-.36, -.119, z-.36], [0, 1, 0], [0, 0], [0, 0], [0, 0], [0, 0], [5, 0, 0, 0]);
  // ---- ground beyond the plaza, with the plaza left out
  const [gx0, gx1, gz0, gz1] = T.ground, E = 900, g = (a, b, c, d) => quad([a, -.02, d], [b, -.02, d], [b, -.02, c], [a, -.02, c], [0, 1, 0], [a, d], [b, d], [b, c], [a, c], [4, 0, 0, 0]); g(-E, gx0, -E, E); g(gx1, E, -E, E); g(gx0, gx1, -E, gz0); g(gx0, T.x-T.half, gz1, E); g(T.x+T.half-3, gx1, gz1, E); g(T.x-T.half, T.x+T.half-3, 13, E);
  return { verts: new Float32Array(V), index: new Uint32Array(I) };
}
// ----------------------------------------------------------------
export function createOutside(G, meta, trees, small = false) {
  const { gl } = G, F = gl.FLOAT, pr = { bake: G.program('skybake', FULL, BAKE_FS), sky: G.program('sky2', FULL, SKY_FS), face: G.program('face', FACE_VS, FACE_FS), tree: G.program('tree', TREE_VS, TREE_FS) }, bufs = [];
  const f = facades({ ...meta.tower, ground: meta.ground }), face = G.mesh(f.verts, f.index, 48, [[0, 3, F, false, 0], [1, 3, F, false, 12], [2, 2, F, false, 24], [3, 4, F, false, 32]]);
  const street = createStreet(G, AIR, { ground: meta.ground, small });
  // the sky once into a cube; reflections of rough things take its blurred steps
  const FACES = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]], N = 512, sky = { tex: gl.createTexture(), target: gl.TEXTURE_CUBE_MAP }, fbo = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(sky.target, sky.tex); gl.texStorage2D(sky.target, 10, gl.RGBA16F, N, N); gl.texParameteri(sky.target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(sky.target, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, N, N);
  FACES.forEach(([fx, fy, fz], i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X+i, sky.tex, 0); G.use(pr.bake, { fx, fy, fz }); G.full(); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fbo); gl.bindTexture(sky.target, sky.tex); gl.generateMipmap(sky.target);
  const side = (vao, data, attrs, stride) => { const b = gl.createBuffer(); bufs.push(b); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); for (const [l, n, o] of attrs) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, F, false, stride, o); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return b; };
  // Every tree is drawn near, in between or from far, whoever is out of the picture not at all. Over a metre or two both kinds are there, each with a part of the points. The far kind is the same tree for all
  const wood = [...meta.trees, ...extraTrees()].map(([x, z, s, k, rot], i) => ({ x, z, s, k: k ?? 0, w: i*1.7, rot, k3: i < meta.trees.length ? k : i%3 })), STEP = [[16, 19], [34, 39]], LEVEL = ['near', 'mid', 'far'];
  const woods = trees.map((m, k) => { const own = wood.filter(t => t.k3 === k).length, room = [own, own, k ? 0 : wood.length], data = new Float32Array((room[0]+room[1]+room[2])*6); return { m, data, at: [0, room[0], room[0]+room[1]], n: [0, 0, 0], b: side(m.vao, data, [[5, 4, 0], [6, 2, 16]], 24), part: meta.parts[`tree${k}`], u: { vp: null, eye: null, time: 0, lo: meta.bounds[`tree${k}`].lo, hi: meta.bounds[`tree${k}`].hi, mid: meta.bounds[`tree${k}`].mid } }; });
  const grow = (w, l, t, fade) => { const o = (w.at[l]+w.n[l]++)*6, d = w.data; d[o] = t.x; d[o+1] = t.z; d[o+2] = t.s; d[o+3] = t.w; d[o+4] = t.rot; d[o+5] = fade; };
  function plant(eye) {
    for (const w of woods) w.n[0] = w.n[1] = w.n[2] = 0;
    for (const t of wood) { if (!view.ball(t.x, 5*t.s, t.z, 5.4*t.s)) continue; const d = Math.hypot(t.x-eye[0], t.z-eye[2]); let l = d < STEP[0][1] ? 0 : d < STEP[1][1] ? 1 : 2; const [a, b] = STEP[l] ?? [1e9, 1e9], w = woods[t.k3]; if (d > a) { const f = (b-d)/(b-a); grow(l === 2 ? woods[0] : w, l, t, Math.max(f, .001)); grow(l === 1 ? woods[0] : w, l+1, t, Math.min(-f, -.001)); } else grow(l === 2 ? woods[0] : w, l, t, 1); }
    for (const w of woods) if (w.n[0]+w.n[1]+w.n[2]) { gl.bindBuffer(gl.ARRAY_BUFFER, w.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.data); } }
  function drawTrees(vp, eye, time) {
    for (const w of woods) { if (!(w.n[0]+w.n[1]+w.n[2])) continue; const u = w.u; u.vp = vp; u.eye = eye; u.time = time; G.use(pr.tree, u); gl.bindVertexArray(w.m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, w.b);
      for (let l = 0; l < 3; l++) if (w.n[l]) { const o = w.at[l]*24, [first, count] = w.part[LEVEL[l]]; gl.vertexAttribPointer(5, 4, F, false, 24, o); gl.vertexAttribPointer(6, 2, F, false, 24, o+16); gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first*4, w.n[l]); } } }
  const wide = { vp: null, eye: null, env: null, sky, ivp: null };
  const S = { sky, env: sky, street, light: null, cloth: null, folk: true, shades: null,      // folk: are there walkers. shades: shadows of the people close by. light: the baked light on the paving. cloth: what is on the flags
    drawSky(vp, eye) { gl.depthFunc(gl.LEQUAL); gl.depthMask(false); wide.vp = vp; wide.eye = eye; wide.ivp = m4.inv(vp); G.use(pr.sky, wide); G.full(); gl.depthMask(true); gl.depthFunc(gl.LESS); },
    drawFar(vp, eye, env = S.env) { wide.vp = vp; wide.eye = eye; wide.env = env; G.use(pr.face, wide); face.draw(); },
    // before every picture, once view.set(vp) is done: what stands where
    before(eye, time, moving = true) { plant(eye); if (moving) street.before(eye, time, S.folk, S.shades); },
    drawNear(vp, eye, time, moving = true) {
      drawTrees(vp, eye, time); if (moving) street.draw(vp, eye, time, S.env, S.light, S.cloth); },
    // last of all, with blending on
    drawSoft: street.soft,
    free() { street.free(); for (const m of [face, ...trees]) m.free?.(); bufs.forEach(b => gl.deleteBuffer(b)); G.free({ tex: sky.tex }); for (const p of Object.values(pr)) gl.deleteProgram(p.p); } };
  return S;
}
// the park at the corner towards the sun, and a few along the streets
function extraTrees() { const r = rng(77), out = []; for (let i = 0; i < 34; i++) out.push([62+r()*64, -84-r()*70, .8+r()*.5, 0, r()*6.28]); for (let i = 0; i < 6; i++) out.push([60+i*12, -56.5, .9+r()*.2, 0, r()*6.28]); for (let i = 0; i < 5; i++) out.push([-50, -20+i*11-30, .9+r()*.2, 0, r()*6.28]); return out; }
