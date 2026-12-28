// The ward's surfaces for a steady picture, which is the default. shade.js holds the full version, used when the setting says "Sharp".
// What it saves in every pixel of a wall: five texture reads at most instead of fifteen to twenty-four, no loop over people or lamps, no search through rooms.
//   sheets   the five baked light maps are laid together into two on the card, once while loading, and again for a block whose lamps change:
//            A: lamp light (square root of a quarter), moon.   B: skylight, how open it is (fourth root), direction of the lamp light.
//   rooms    sixty-four furnished rooms are painted once into one picture; a window is one read of it, moved a little with the view.
//   Everything that is the same all over a pane, a prop or a trim is worked out at its corners.
import { ROOM } from './shade.js';
import { HALF } from '../render/cover.js';
const SKY = 'vec3(.458,1.059,1.657)', COVERS = (.5/HALF).toFixed(7);       // SKY: the one colour of baked skylight
// fog: air.y is how thick the layer is between the eye and this corner, see fogClear in render/air.js
const HAZE = `vec3 haze(vec3 c,vec3 V,float d){float a=exp(-abs(.01-V.y)*6.5),g=.72-.28*dot(V.xz,vec2(.83,.56));vec3 t=fogCol*mix(vec3(.50,.56,.64),vec3(1.10,1.02,.94),a)+vec3(.0125,.0070,.0030)*(a*a*g);return mix(t,c,exp(-d*fogDen*(.24+.50*air.y)));}`;
export const vertex = (pane, S) => `
layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=2) in vec2 UV;layout(location=3) in vec2 LM;layout(location=4) in vec4 C;layout(location=5) in uvec2 I;
uniform mat4 vp;uniform vec4 dayK;uniform vec3 eye,moonDir;uniform float poolKnee;uniform sampler2D lampTex,rowTex${pane ? ',sheetA,sheetB' : ''};uniform highp sampler2D coverMap;uniform float blockP[64],clock;
out vec3 wp,n;out vec4 tint,lit;out vec2 uv,air;flat out int mat;${pane ? 'flat out int light;flat out float glow;flat out vec4 cell,on,off;' : 'out vec2 lm;flat out float tile;flat out int row;'}
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
vec3 pools(vec3 e){float y=dot(e,vec3(.25,.6,.15));return e*(y*(1.+poolKnee)/(y+poolKnee+1e-5));}
float lay(float y){return y<0.?y:30.*(1.-exp(-y/30.));}
${pane ? ROOM.head : `const float SCALE[${S.length}]=float[${S.length}](${S.map(s => (1/s[1]).toFixed(5)).join(',')});`}
void main(){int m=int(C.a*255.+.5),li=int(I.y);bool r=m>=128;mat=m&127;wp=P;n=N.xyz;uv=UV*(mat==21||mat==22||mat==23||mat==25||mat==26?1./32767.:mat>=20?1./8191.:1./256.);tint=vec4(C.rgb*(255./160.),max(0.,N.w));lit=vec4(0.,0.,0.,1.);air=vec2(0.);
float y=P.y-eye.y;air.y=abs(y)>.5?(lay(P.y)-lay(eye.y))/y:exp(-max(eye.y,0.)/30.);
if(r){ivec2 t=ivec2((li&255)*5,li>>8);vec4 a=texelFetch(rowTex,t,0),b=texelFetch(rowTex,t+ivec2(1,0),0),c=texelFetch(rowTex,t+ivec2(2,0),0),d=texelFetch(rowTex,t+ivec2(3,0),0),e=texelFetch(rowTex,t+ivec2(4,0),0);
 vec3 N3=normalize(N.xyz),s=b.xyz*2.-1.,q=e.xyz*2.-1.;float k=length(s),w=.5+.5*dot(N3,s)/max(k,1e-3),j=length(q),z=max(dot(N3,q)/max(j,1e-3)*.86+.14,0.);
 vec2 cv=vec2(mix(textureLod(coverMap,P.xz*${COVERS}+.5,0.).r,1.,smoothstep(20.,110.,P.y)),textureLod(coverMap,(P.xz-moonDir.xz/moonDir.y*P.y)*${COVERS}+.5,0.).g);if(dayK.x>0.)cv.y=1.;
 air.x=dot(dec(a.rgb),vec3(.25,.6,.15))*2.4*((1.-k)*.25+k*w*w*.9)*cv.x;lit=vec4(pools(8.*(dec(c.rgb)*blockP[int(c.a*255.+.5)&63]+dec(d.rgb)*blockP[int(d.a*255.+.5)&63])*((1.-j)*.25+j*z)),a.a*cv.y);}
${pane ? `else{vec4 s=textureLod(sheetA,LM,0.),e=textureLod(sheetB,LM,0.);lit=vec4(s.rgb*s.rgb*4.,s.a);air.x=e.r*e.r*.06;}
light=li;glow=1.;cell=on=off=vec4(0.);
if(mat>=21&&mat!=24){int i=int(I.x)-1;glow=i<0?1.:texelFetch(lampTex,ivec2(i&255,i>>8),0).r;float h=fract(float(i)*.6180339);if(h<.07&&mat<23)glow*=.55+.45*step(.28,fract(sin(floor(clock*(7.+h*90.))*12.9898+float(i))*43758.5453));glow*=dayK.y;}
else if(mat>=20){glow=blockP[int(I.x)&63]; // a window: which room it shows, and in what light
 float ra=floor(C.r*255.+.5);int st=int(C.b*255.+.5);bool shop=mat==24||(st&8)>0;float kind=float(st>>4),id=ra+float(li&1023)*3.17+float(li>>3)*.37,flo=floor((P.y-uv.y*3.4)/1.7+.5),fh=h1(flo*1.31+float(li)*.713),wh=h1(float(li)*2.17+.5),fid=floor(ra*.25)*1.37+float(li&1023)*3.17+flo*.919,busy=(kind>2.5?.13:kind>1.5?.16:.24)*(.30+1.15*fh)*(.55+.75*wh);if(kind>1.5&&fh>.95)busy=.8;
 float k=step(h1(fid+2.3),shop?.82:busy)*smoothstep(.10,.75,glow*dayK.z+.25*(h1(id+3.)-.5)),lum=shop?1.:.28+1.05*pow(h1(fid+77.7),1.6)*(.8+.4*h1(id+3.3)),pick=h1(id+51.7);vec3 warm=shop?mix(vec3(1.,.50,.19),vec3(1.,.74,.44),h1(fid+7.1)):tone(fid,kind);
 on=vec4(warm*lum*((shop?1.25:.95)*k+(1.-k)*vec3(.030,.044,.058)),1.);off=vec4(WALLS[int(h1(id+13.7)*5.99)]*.05,kind);float slot=shop?floor(pick*15.99):16.+floor(pick*31.99)+(kind>1.5?16.:0.);cell=vec4(mod(slot,8.),floor(slot*.125),shop?1.:0.,C.g*255.>252.?1.:0.);}` : `lm=LM;tile=mat<${S.length}?SCALE[mat]:1.;row=r?1:0;`}
gl_Position=vp*vec4(P,1.);}`;

const MOVING = `uniform vec4 dynP[12];uniform vec3 dynC[12];uniform int dynN;vec3 moving(vec3 p,vec3 N){vec3 c=vec3(0.);for(int i=0;i<dynN;i++){vec3 d=dynP[i].xyz-p;float r=dynP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);c+=dynC[i]*(w*w/(q+.6)*max(dot(N,d)*inversesqrt(q+1e-4),0.)*.3183);}return c;}`;
const SUNNY = `float sunOne(vec3 p,vec3 N){vec3 q=(sunVP*vec4(p+N*.32,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.497))))return 1.;float s=sunTap(q.xy*vec2(textureSize(sunMap,0)),q.z-.0004);return moonAt.w>0.&&s>0.?s*mix(1.,moonlit(p,N),moonNear(p)):s;}`;

// far: for cells beyond some forty metres, chosen for a whole draw. Three reads: colour and the two sheets; no relief, no gleam, no stains
export const surface = (LIGHT, far) => `${LIGHT}
in vec3 wp,n;in vec4 tint,lit;in vec2 uv,air,lm;flat in int mat,row;flat in float tile;out vec4 o;
uniform sampler2DArray surfA,surfN;uniform sampler2D noiseTex,sheetA,sheetB;uniform float shadowOn;
${HAZE}${MOVING}${SUNNY}
void main(){vec3 G=normalize(n),V=eye-wp,lamp,L;float d=length(V),sky,moon,open,mir=0.;V/=d;
if(row>0){lamp=max(vec3(0.),lit.rgb);sky=max(0.,air.x);moon=clamp(lit.a,0.,1.);open=min(1.,sky*10.47);L=vec3(0.,0.,1.);}
else{vec4 s=textureLod(sheetA,lm,0.),e=textureLod(sheetB,lm,0.);lamp=s.rgb*s.rgb*4.;moon=s.a;sky=e.r*e.r*.06;open=e.g*e.g;open*=open;L=vec3(e.ba*2.-1.,0.);L.z=sqrt(max(.02,1.-dot(L.xy,L.xy)));}
${far ? `vec2 q=abs(G.y)>.6?vec2(wp.x,-sign(G.y)*wp.z):vec2(dot(wp.xz,vec2(G.z,-G.x)),wp.y);if(mat==5)q=uv;vec3 a=texture(surfA,vec3(q*tile,float(mat))).rgb;a*=a;
vec3 alb=a*max(vec3(0.),tint.rgb),K=SKYGAIN*${SKY}*sky,E=lamp*dayK.y;float nv=max(dot(G,V),0.),x=1.-nv;x*=x;if(G.y>.7){float up=wet*smoothstep(.10,.42,open);alb*=1.-.45*up;mir=.30*up;}else if(wp.y<-3.6&&mat!=5)alb*=vec3(.40,.50,.42);alb=dayTint(alb);
vec3 c=alb*(K+E)+(K*1.4+E*.35)*(.03+.30*x*x);float ml=dot(G,moonDir);if(ml>0.)c+=alb*moonCol*(ml*.3183*(dayK.x>0.?sunOne(wp,G):moon));if(dayK.x>0.)c+=alb*dayFill(G,open);` : `vec3 T,B;vec2 q,z0;
if(abs(G.y)>.6){float s=-sign(G.y);T=vec3(1.,0.,0.);B=vec3(0.,0.,s);q=vec2(wp.x,s*wp.z);z0=wp.xz*.043;}else{T=vec3(G.z,0.,-G.x)*inversesqrt(G.x*G.x+G.z*G.z);B=vec3(0.,1.,0.);q=vec2(dot(wp.xz,T.xz),wp.y);z0=vec2(q.x*.23,wp.y*.017);}
if(mat==5)q=uv;vec3 st=vec3(q*tile,float(mat)),a=texture(surfA,st).rgb,m=texture(surfN,st).rgb;vec4 z=texture(noiseTex,z0);a*=a;
vec3 b=vec3((m.xy*2.-1.)*1.25,0.);b.z=1.-.4*dot(b.xy,b.xy);b*=inversesqrt(dot(b,b));vec3 N=T*b.x+B*b.y+G*b.z,alb=a*max(vec3(0.),tint.rgb)*(.72+.56*z.r);float rough=m.z,metal=mat==7?.55:0.,see=1.;
if(G.y>.7){ // wet stone, puddles, and the dark under the people who stand here
 float up=smoothstep(.72,.95,N.y)*wet*smoothstep(.10,.42,open),p=smoothstep(.50,.64,z.b),f=smoothstep(.76,.50,rough)*mix(.30,1.,smoothstep(.950,.997,N.y));alb*=mix(1.,mix(.62-.14*z.a,.30,p),up);rough=mix(rough,mix(rough*.55+.12*z.a,.07,p),up);mir=up*mix(.14+.50*f*(.45+1.1*z.a),.82,p);
 for(int i=0;i<folkN;i++){vec3 w=wp-folk[i].xyz;float k=dot(w,w);if(k<4.)see*=1.-.62*(1.-k*.25)*.16/(k+.16);}
 if(moon>.02&&shadowOn>.5&&dayK.x<=0.){vec2 w=abs(wp.xz-moonAt.xz);float f0=smoothstep(.75,.97,max(w.x,w.y)/moonAt.w);if(f0<1.)moon*=mix(moonlit(wp,G),1.,f0);}}
else if(abs(G.y)<.5){float k=smoothstep(.52,.85,z.b);alb*=1.-.42*k;rough*=.86-.2*k;}
if(wp.y<-3.2&&(mat==1||mat==14||mat==11)){float up=wp.y+4.48+.22*(z.g-.5)+.12*(z.a-.5),w=1.-smoothstep(.0,.9,up),g=smoothstep(.55,.0,up)*step(-.6,up);alb=mix(alb,alb*vec3(.34,.42,.38),w);alb=mix(alb,vec3(.030,.052,.028)*(.6+.9*z.r),g*.8);rough=mix(rough,.24,w);alb+=vec3(.07,.068,.058)*smoothstep(.07,.0,abs(up-1.0))*(.3+z.g);}
alb=dayTint(alb);vec3 E=lamp*dayK.y,K=SKYGAIN*${SKY}*(sky*see),D=alb*(1.-metal*.7);if(dynN>0)E+=moving(wp,N);E*=.45+.55*see;
float ng=max(L.z,.18),nl=max(dot(b,L),0.),nv=max(dot(N,V),.03),x=1.-nv,fr=x*x;fr*=fr*x;vec3 f0=mix(vec3(.04),alb,metal),c=D*(K*(.82+.18*b.z)+E*clamp(nl/ng,.25,1.9));
if(row==0){float al=max(rough*rough,.03),nh=max(dot(b,normalize(vec3(dot(V,T),dot(V,B),dot(V,G))+L)),0.);c+=(f0+fr*.4)*E*(D_(nh,al)*V_(nl,nv,al)*nl/ng*2.513);}
c+=(K*1.4+E*.35)*((f0+fr*(1.-rough)*.7)*(1.-.6*rough));
float ml=dot(N,moonDir);if(ml>0.&&dot(G,moonDir)>0.)c+=D*moonCol*(ml*.3183*(dayK.x>0.?sunOne(wp,G):moon));
if(dayK.x>0.)c+=D*dayFill(N,open);`}
o=vec4(max(vec3(0.),haze(c*(tint.a*(.75+.5*a.g)),V,d)),clamp(1.-mir,0.,1.));}`;

export const glass = LIGHT => `${LIGHT}
in vec3 wp,n;in vec4 tint,lit;in vec2 uv,air;flat in int mat,light;flat in float glow;flat in vec4 cell,on,off;out vec4 o;
uniform sampler2D noiseTex,signTex,roomTex;uniform float clock;
${HAZE}${SUNNY}float h1(float x){return fract(sin(x*12.9898)*43758.5453);}
vec3 dayOn(vec3 p,vec3 N,vec3 sky){return dayK.x>0.?dayK.x*(sky+dayB*.8+moonCol*max(dot(N,moonDir),0.)*.3183*sunOne(p,N)):vec3(0.);}
vec3 openSky(){return SKYGAIN*vec3(.034,.060,.092)*.55;}
void main(){vec3 N=normalize(n),V=eye-wp;float d=length(V);V/=d;vec3 sky=SKYGAIN*${SKY}*max(air.x,0.),lamp=max(vec3(0.),lit.rgb)*dayK.y,c;float nv=max(dot(N,V),0.);
if(mat==20||mat==24){vec3 T,B;if(abs(N.y)>.9){T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);}else{T=normalize(vec3(N.z,0.,-N.x));B=cross(N,T);}
 vec2 g=max(abs(dFdx(uv)),abs(dFdy(uv)));float lod=clamp(log2(max(g.x,g.y)*115.),abs(N.y)>.9?4.5 /* a pane in a roof: only a glow, no shelves lying on their backs */:0.,7.),e=min(.5,exp2(lod)*${(.5/128).toFixed(6)});vec2 t=.5+(uv-.5)*.90-clamp(vec2(dot(V,T),dot(V,B))/max(nv,.2),-1.2,1.2)*.05;c=textureLod(roomTex,(cell.xy+clamp(t,e,1.-e))*.125,lod).rgb;c*=c*2.5*on.rgb;
 if(cell.w>0.){float bars=off.w<.5?2.:off.w<1.5?3.:off.w<2.5?4.:2.,x=abs(fract(uv.x*bars)-.5),w=bars*g.x*1.3;c*=1.-.8*smoothstep(.44-w,.47+w*.2,x)*(1.-smoothstep(.5,1.2,w));c*=1.-.65*smoothstep(.70,.80,uv.y)*step(off.w,1.5);}
 vec4 z=texture(noiseTex,vec2(dot(wp.xz,T.xz),wp.y)*.4);float x=1.-nv,F=x*x;F=.045+.955*F*F*x;vec3 R=reflect(-V,N),M=mix(vec3(.014,.026,.034)+vec3(.05,.028,.012)*exp(-abs(R.y)*6.),vec3(.012,.030,.048),smoothstep(-.1,.8,R.y));float wide=F*1.5+.16,drop=.06;if(dayK.x>0.){float own=fract(cell.x*.371+cell.y*.713+off.r*97.3+off.g*31.7);R.y+=(own-.5)*.35;M=mix(M,dayPane(R)*((.86+.28*z.r)*(.55+.9*own*own)),dayK.x);wide=mix(wide,F+.03,dayK.x);drop*=1.-.9*dayK.x;}
 c+=off.rgb*(sky*1.1+lamp*.22);c=c*((1.-F)*(.80+.25*z.g))+M*wide+lamp*(F*.5+.022);c+=smoothstep(.70,.80,z.a)*(lamp+sky)*drop;if(dayK.x>0.&&dot(N,moonDir)>0.)c+=moonCol*(D_(max(dot(N,normalize(V+moonDir)),0.),.05)*.02*sunOne(wp,N));o=vec4(max(vec3(0.),haze(c,V,d)),1.);return;}
vec3 K=max(vec3(.0001),tint.rgb)*(160./255.);
if(mat==21||mat==22){vec3 t=texture(signTex,uv).rgb;vec2 at=mat==22?vec2(uv.x*4.,(uv.y*2048.-1360.)/114.):uv*vec2(2048./170.,2048./680.),q=fract(at);
 if(mat==22&&at.x>3.&&at.y<1.&&q.x>.584&&q.x<.678){float h=fract(sin(floor(clock*.9)*78.233)*43758.5);t.r*=h<.55?1.:.16+.84*step(.45,fract(sin(floor(clock*13.)*12.9898)*43758.5));}
 vec2 e=min(q,1.-q);float back=(mat==22?.91-.17*cos(q.y*12.566):.91-.17*cos(q.x*12.566))*(.55+.45*smoothstep(0.,mat==22?.05:.12,e.x))*(.55+.45*smoothstep(0.,mat==22?.16:.03,e.y))*.95,lum=max(K.r,max(K.g,K.b));vec3 M=K/lum,Z=mix(vec3(1.,.62,.30),vec3(.30,.86,.95),step(.6,M.r));if(M.r>.9&&M.g>.6)Z=vec3(1.,.36,.26);float full=smoothstep(.72,.86,t.g),tube=t.r*(1.-full);
 c=(M*full*back*1.55*(1.-.93*smoothstep(.35,.75,t.r))+M*(1.-full)*t.g*.55+mix(M,vec3(1.),.38*smoothstep(.75,1.,tube))*tube*tube*5.2+mix(Z,vec3(1.),.30*smoothstep(.8,1.,t.b))*t.b*t.b*4.2)*glow;float x=1.-nv;x*=x;
 c+=(vec3(.05,.055,.06)+M*(tube+t.b+t.g*.3)*.10)*(sky+lamp)*1.2+vec3(.02,.035,.045)*x*x;if(dayK.x>0.)c+=mix(vec3(.085,.09,.095),mix(vec3(.5),M,.45)*.42,clamp(t.g*.8+tube+t.b*.4,0.,1.))*dayOn(wp,N,sky);}
else if(mat==26){vec2 at=vec2(uv.x*4.,(uv.y*2048.-1360.)/114.),k=floor(at),q=fract(at),g=vec2(104.,13.),fw=fwidth(uv)*vec2(416.,233.5);float h=h1(k.x+k.y*4.+float(light)*.13),id=floor(q.x*g.x)+floor(clock*(7.+4.*h)+h*400.),u=fract(id/100.),v=(floor(q.y*g.y)+.5)/g.y;
 float t=u<.81?textureLod(signTex,vec2((k.x+.03+.94*u/.81)*.25,(1360.+114.*(k.y+.14+.72*v))/2048.),1.).r:0.,ink=smoothstep(.30,.60,t);vec2 f=abs(fract(q*g)-.5);float one=mix(1.-smoothstep(.28,.46,length(f)),.45,smoothstep(.25,.75,max(fw.x,fw.y)));
 c=(mix(K,vec3(1.),.12)*ink*4.6+K*.05)*(one*glow)+vec3(.012,.014,.016)*(sky+lamp)+vec3(.045,.048,.052)*dayOn(wp,N,sky);}
else if(mat==25){if(uv.x<0.){vec3 big;{${ROOM.lantern}big=paper;}c=big;}else{float rib=.80+.20*smoothstep(.06,.16,abs(fract(uv.y*3.)-.5)),core=pow(nv,1.4);c=mix(K*K,mix(K,vec3(1.,.86,.62),.35),core)*((1.1+3.6*core)*rib*glow)+K*.03+mix(K,vec3(.8),.25)*(.55+.45*rib)*.5*dayOn(wp,N,openSky());}}
else c=mix(K,vec3(max(K.r,max(K.g,K.b))),.25)*(4.2*glow)+K*.02+mix(K,vec3(.75),.45)*.42*dayOn(wp,N,openSky());
o=vec4(max(vec3(0.),haze(c,V,d)),1.);}`;

// ---- the two sheets of light and the picture of rooms
const JOIN_VS = `layout(location=0) in vec4 at;layout(location=1) in vec4 blocks;layout(location=2) in vec3 O;layout(location=3) in vec3 X;layout(location=4) in vec3 Y;layout(location=5) in vec2 size;uniform float blockP[64];flat out vec3 slots;out vec3 wp;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)),m=(at.xy-1.+q*(at.zw+2.))/2048.,k=(q*(at.zw+2.)-1.)/at.zw*size;ivec3 b=ivec3(blocks.xyz+.5)&63;slots=vec3(blockP[b.x],blockP[b.y],blockP[b.z]);wp=O+X*k.x+Y*k.y;gl_Position=vec4(m*2.-1.,0.,1.);}`;
const JOIN_FS = first => `uniform highp sampler2DArray lightTex;uniform highp sampler2D coverMap;uniform vec3 moonDir;uniform float poolKnee;flat in vec3 slots;in vec3 wp;out vec4 o;vec3 dec(vec3 c){return pow(c,vec3(2.2));}vec4 at(int i){return texelFetch(lightTex,ivec3(ivec2(gl_FragCoord.xy),i),0);}
void main(){vec3 d=at(4).rgb;${first ? `vec3 e=4.*(dec(at(1).rgb)*slots.x+dec(at(2).rgb)*slots.y+dec(at(3).rgb)*slots.z);float y=dot(e,vec3(.25,.6,.15));e*=y*(1.+poolKnee)/(y+poolKnee+1e-5);
o=vec4(sqrt(min(e*.25,1.)),smoothstep(.04,.96,d.z)*textureLod(coverMap,(wp.xz-moonDir.xz/moonDir.y*wp.y)*${COVERS}+.5,0.).g);` : `float s=dot(dec(at(0).rgb),vec3(.25,.6,.15))*mix(textureLod(coverMap,wp.xz*${COVERS}+.5,0.).r,1.,smoothstep(20.,110.,wp.y));o=vec4(sqrt(min(s*10.,1.)),sqrt(sqrt(clamp(s*6.28,0.,1.))),d.xy);`}}`;
const ROOM_FS = `uniform float clock;in vec2 uv;out vec4 o;${ROOM.head.replace(/vec3 tone\([\s\S]*$/, 'vec3 tone(float fid,float kind){return vec3(1.);}')}${ROOM.body.replace('mix(vec3(1.,.50,.19),vec3(1.,.74,.44),b)', 'vec3(1.)')}
void main(){vec2 t=uv*8.,k=floor(t),p=fract(t);float n=k.x+k.y*8.,on;vec3 c=room(p,normalize(vec3((p-.5)*vec2(.55,.45),1.)),n*7.31+3.7,n*3.17+1.3,n>47.?2.:0.,n<16.,1.,on);o=vec4(sqrt(clamp(c*.4,0.,1.)),1.);}`;
export function createSheets(W, C, lightTex, FULL) {
  const { G } = W, { gl } = G, A = C.arrays, at = A.chartAt, bl = A.chartBlock, ch = A.chart, count = at.length/4, I = 20, sheet = () => G.target(G.tex(2048, 2048, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE })), T = [sheet(), sheet()], join = [G.program('light sheet A', JOIN_VS, JOIN_FS(true)), G.program('light sheet B', JOIN_VS, JOIN_FS(false))];
  // one run of charts for every block, then a run of all of them
  const runs = Array.from({ length: 65 }, () => []), now = new Float32Array(64).fill(1), done = new Float32Array(64).fill(1); for (let i = 0; i < count; i++) { runs[64].push(i); for (const b of new Set([bl[i*4]&63, bl[i*4+1]&63, bl[i*4+2]&63])) runs[b].push(i); }
  const data = new Float32Array(runs.reduce((s, r) => s+r.length, 0)*I), first = []; { let o = 0; for (const r of runs) { first.push(o/I); for (const i of r) { data.set(at.subarray(i*4, i*4+4), o); data.set(bl.subarray(i*4, i*4+3), o+4); data.set(ch.subarray(i*14, i*14+9), o+8); data.set(ch.subarray(i*14+12, i*14+14), o+17); o += I; } } }
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), parts = [[0, 4, 0], [1, 4, 4], [2, 3, 8], [3, 3, 11], [4, 3, 14], [5, 2, 17]]; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (const [l] of parts) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
  const U = { lightTex, coverMap: null, moonDir: W.light.moonBaked, poolKnee: 0, blockP: now }, plain = () => { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  const lay = (k, r) => { const n = runs[r].length; if (!n) return; G.bind(T[k]); plain(); U.coverMap = W.light.coverMap; U.poolKnee = W.light.pools; G.use(join[k], U); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (let i = 0; i < 6; i++) { const p = parts[i]; gl.vertexAttribPointer(p[0], p[1], gl.FLOAT, false, I*4, (first[r]*I+p[2])*4); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); S.joins++; };
  const rooms = G.target(G.tex(1024, 1024, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, min: gl.LINEAR_MIPMAP_LINEAR })); G.bind(rooms); plain(); G.use(G.program('rooms', FULL, ROOM_FS), { clock: 0 }); G.full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, rooms.tex.tex); gl.generateMipmap(gl.TEXTURE_2D);
  let covered = -1;
  const S = { sheetA: T[0].tex, sheetB: T[1].tex, roomTex: rooms.tex, joins: 0,
    // before the picture is begun: the light of a block is laid together again when its lamps have changed enough to be seen, one block a frame
    update() {
      const all = C.blocks; for (let i = 0; i < all.length; i++) now[all[i].id&63] = all[i].power;
      if (covered !== W.light.covered) { covered = W.light.covered; lay(1, 64); lay(0, 64); done.set(now); return; }
      let k = -1, most = .012; for (let i = 0; i < 64; i++) { const d = Math.abs(now[i]-done[i]); if (d > most) { most = d; k = i; } } if (k >= 0) { lay(0, k); done[k] = now[k]; } } };
  return S;
}
