// Shaders of the ward: baked surfaces, windows with rooms behind them, signs and lamps.
// Shared with smooth.js. head: chance, wall colours and the light of a flat. body: a furnished room behind a pane. lantern: the printed paper of the big lanterns, leaves its colour in `paper`
export const ROOM = { head: `float h1(float x){return fract(sin(x*12.9898)*43758.5453);}
const vec3 WALLS[6]=vec3[6](vec3(.62,.50,.36),vec3(.42,.50,.42),vec3(.62,.36,.26),vec3(.40,.46,.54),vec3(.64,.52,.28),vec3(.52,.44,.46));
// the light of one flat: mostly amber, some white, a few red lamps, screens and office tubes
vec3 tone(float fid,float kind){float b=h1(fid+7.1),d=h1(fid+21.3);if(h1(fid+31.9)<.07)return vec3(.34,.72,.80);if(kind>1.5&&h1(fid+13.7)<.22)return vec3(.74,.86,.80);return d<.14?vec3(1.,.40,.16)*.62:d>.82?vec3(1.,.83,.62):mix(vec3(1.,.50,.19),vec3(1.,.74,.44),b);}
`, body: `// a furnished box behind the pane, found by one ray against six planes
vec3 room(vec2 p,vec3 r,float id,float fid,float kind,bool shop,float busy,out float on){float a=h1(id),b=h1(fid+7.1),c=h1(id+13.7),d=h1(id+21.3),e=h1(id+31.9),dz=shop?1.7:1.05+.7*b;on=step(h1(fid+2.3),shop?.82:busy);
vec3 warm=shop?mix(vec3(1.,.50,.19),vec3(1.,.74,.44),b):tone(fid,kind);if(!shop&&h1(fid+31.9)<.07)warm*=.75+.25*h1(floor(clock*5.)+id);
vec3 s=vec3(r.x>0.?1.:0.,r.y>0.?.92:.02,dz),t=(s-vec3(p,0.))/(r+vec3(1e-5));float m=min(t.x,min(t.y,t.z));vec3 q=vec3(p,0.)+r*m,w=WALLS[int(c*5.99)];vec3 alb;
if(m==t.z){alb=w;vec2 u=q.xy;if(shop){float row=floor(u.y*5.5),fy=fract(u.y*5.5),n=13.+floor(11.*h1(row*3.7+id)),gx=floor(u.x*n),fx=fract(u.x*n)-.5,x=h1(gx*3.1+row*17.+id),y=h1(gx*7.7+row*5.+id);alb=w*.16;
 if(fy<.12)alb=vec3(.52,.32,.17)*(fy>.085?1.5:.8);else if(x>.12&&abs(fx)<.26+.18*y&&fy<.12+.30+.50*x)alb=mix(WALLS[int(y*5.99)],vec3(.75,.70,.60),step(.8,h1(x*91.)))*(.55+1.15*x)*(1.-1.5*fx*fx)*(abs(fy-.12-.16-.2*x)<.07?1.35:.85);else if(fy>.93)alb=w*.08;
 if(abs(fract(u.x*3.+.02)-.5)>.475)alb=vec3(.40,.24,.13);if(u.y<.16)alb=w*.22;}
 else{vec2 f=abs(u-vec2(.28+.4*d,.58));if(max(f.x*1.3,f.y)<.10)alb=max(f.x*1.3,f.y)>.085?vec3(.12):WALLS[int(e*5.99)]*1.2;float sx=abs(u.x-(d>.5?.16:.84));if(sx<.12)alb=vec3(.10,.08,.07)+.5*WALLS[int(h1(floor(u.x*40.)+floor(u.y*8.)*9.+id)*5.99)]*step(.2,fract(u.y*8.));}}
else if(m==t.y)alb=r.y>0.?vec3(.70,.66,.58):vec3(.24,.16,.10)*(.8+.2*step(.08,fract(q.z*9.)));else alb=w*.9;
vec3 L=vec3(.5+.2*(d-.5),.74,dz*.5),v=q-L;float f=.16+1.0/(1.+7.*dot(v,v));vec3 o=alb*warm*f;vec3 pl=L-vec3(p,0.);float cd=length(cross(normalize(r),pl));o+=warm*smoothstep(.085,.05,cd)*2.2+warm*.10/(1.+90.*cd*cd);
float z=dz*.42,tt=z/r.z;if(tt<m){vec2 u=p+r.xy*tt;float dark=0.;if(shop){float gx=floor(u.x*10.),fx=fract(u.x*10.)-.5,x=h1(gx*5.3+id*1.7),lit=.30+.9/(1.+6.*dot(u-vec2(L.x,.55),u-vec2(L.x,.55)));
 if(u.y<.25)o=vec3(.34,.19,.10)*(.70+.30*step(.06,fract(u.x*7.)))*warm*lit*(u.y>.225?1.7:.30+.45*u.y/.25);else if(x>.42&&u.y<.25+.13*x&&abs(fx)<.24+.12*x)o=WALLS[int(h1(gx+id)*5.99)]*warm*lit*(1.25-2.6*fx*fx);}else{dark=step(u.y,.17+.05*step(.5,fract(u.x*2.3+a)))*step(abs(u.x-.5+.2*(a-.5)),.33)*.85;
 if(b<.24){vec2 k=u-vec2(.32+.36*c+.012*sin(clock*.6+id),.0);float body=max(step(length((k-vec2(0.,.52))*vec2(1.,.95)),.042),step(abs(k.x),.075-.05*smoothstep(.36,.47,k.y))*step(k.y,.47));dark=max(dark,body);}
 else if(b>.72){vec2 k=u-vec2(.22+.55*c,.30);float an=atan(k.x,k.y);dark=max(dark,step(length(k),.13+.05*sin(an*7.+id))*.9);}}o*=1.-.86*dark;}
float drape=h1(id+43.);if(!shop){vec2 u=p+r.xy*(.05/r.z);float cx=abs(u.x-.5);if(drape<.45&&cx>.27){float fo=.55+.45*sin(u.x*95.+sin(u.y*5.));o=w*warm*(.20+.28*fo);}else if(drape>.86){float fo=.75+.25*sin(u.x*70.);o=w*warm*.75*fo;}else if(kind>1.5&&drape>.6){float bl=step(.45,fract(u.y*24.));o=mix(o,w*warm*.55,bl*step(.52,u.y+.35*(d-.3)));}}
return o;}
`, lantern: `vec2 p=vec2((-uv.x-.05)/.9,uv.y),e=vec2(min(p.x,1.-p.x)*.84,min(p.y,1.-p.y)*2.08),q=vec2((p.x-.5)*.84,(p.y-.5)*2.08);float s=h1(float(light)*.71+floor(dot(N,vec3(1.3,0.,2.9))*2.)),fw=max(fwidth(q.x),fwidth(q.y)),ink=0.;
 vec2 w=vec2(q.x/.14,(abs(q.y)-.62)/.07);float row=floor(w.y),a=length(vec2(fract(w.x+.5*mod(row,2.))-.5,fract(w.y)*.5));if(w.y>0.&&w.y<4.)ink=smoothstep(.10,.06,abs(fract(a*4.)-.5)*.5)*step(a,.52)*.8;
 float r=length(q-vec2(0.,.12));ink=max(ink,smoothstep(fw,-fw,abs(r-.25)-.022));ink=max(ink,smoothstep(fw,-fw,abs(r-.17)-.008));ink=max(ink,smoothstep(fw,-fw,max(abs(q.x+(s-.5)*.12)-.03,abs(q.y-.12)-.13)));ink=max(ink,smoothstep(fw,-fw,max(abs(q.y-.05-.1*s)-.018,abs(q.x)-.12)));
 for(int i=0;i<3;i++){float y=-.24-.10*float(i),l=.10+.13*h1(s*9.+float(i));ink=max(ink,smoothstep(fw,-fw,max(abs(q.y-y)-.016,abs(q.x)-l)));}
 ink=max(ink,smoothstep(fw,-fw,abs(min(e.x,e.y)-.035)-.006));float seam=smoothstep(.006+fw,.004,abs(fract(p.y*5.+.5)-.5)*.416),tube=exp(-pow((q.x-.17)/.20,2.))+(.35+.4*s)*exp(-pow((q.x+.19)/.17,2.)),fall=.35+.65*smoothstep(0.,.45,e.y),grime=texture(noiseTex,q*.9+s).g;
 vec3 c=mix(K,vec3(1.,.80,.52),.25)*(.35+1.25*tube)*fall*(.72+.5*grime)*(1.-.45*seam);c*=mix(vec3(1.),vec3(.10,.045,.03),ink);vec3 paper=c*glow*1.15+K*.02+mix(mix(K,vec3(.86,.74,.56),.45)*(1.-.25*seam)*(.7+.4*grime),vec3(.07,.035,.025),ink)*.62*dayOn(wp,N,openSky());` };
export const vertex = () => `
layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=2) in vec2 UV;layout(location=3) in vec2 LM;layout(location=4) in vec4 C;layout(location=5) in uvec2 I;
uniform mat4 vp;uniform vec4 dayK;uniform sampler2D lampTex,slotTex,rowTex;uniform float blockP[64],clock;
out vec3 wp,n;centroid out vec3 col,slots,vSky,vLmp,vDir;out vec2 uv;centroid out vec2 lm;centroid out float ao,glow,vMoon;flat out int mat,light;
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
void main(){int m=int(C.a*255.+.5);bool row=m>=128;mat=m&127;light=int(I.y);wp=P;n=N.xyz;ao=N.w;col=C.rgb*(255./160.);lm=LM;uv=UV*(mat==21||mat==22||mat==23||mat==25||mat==26?1./32767.:mat>=20?1./8191.:1./256.);glow=1.;slots=vec3(-1.);vSky=vLmp=vec3(0.);vDir=vec3(0.,1.,0.);vMoon=1.;
if(row){ivec2 t=ivec2((light&255)*5,light>>8);vec4 a=texelFetch(rowTex,t,0),b=texelFetch(rowTex,t+ivec2(1,0),0),c=texelFetch(rowTex,t+ivec2(2,0),0),d=texelFetch(rowTex,t+ivec2(3,0),0),e=texelFetch(rowTex,t+ivec2(4,0),0);
 vec3 N3=normalize(N.xyz),s=b.xyz*2.-1.,q=e.xyz*2.-1.;float k=length(s),w=.5+.5*dot(N3,s)/max(k,1e-3),j=length(q),z=max(dot(N3,q)/max(j,1e-3)*.86+.14,0.);
 vSky=dec(a.rgb)*2.4*((1.-k)*.25+k*w*w*.9);vMoon=a.a;vLmp=8.*(dec(c.rgb)*blockP[int(c.a*255.+.5)&63]+dec(d.rgb)*blockP[int(d.a*255.+.5)&63])*((1.-j)*.25+j*z);vDir=q;}
else{vec3 b=texelFetch(slotTex,ivec2(light&255,light>>8),0).rgb;slots=vec3(blockP[int(b.r*255.+.5)&63],blockP[int(b.g*255.+.5)&63],blockP[int(b.b*255.+.5)&63]);}
if(mat>=21&&mat!=24){int i=int(I.x)-1;glow=i<0?1.:texelFetch(lampTex,ivec2(i&255,i>>8),0).r;float h=fract(float(i)*.6180339);if(h<.07&&mat<23)glow*=.55+.45*step(.28,fract(sin(floor(clock*(7.+h*90.))*12.9898+float(i))*43758.5453));}
else if(mat>=20)glow=blockP[int(I.x)&63];glow*=mat==20||mat==24?dayK.z:dayK.y;
gl_Position=vp*vec4(P,1.);}`;

const COMMON = S => `
in vec3 wp,n;centroid in vec3 col,slots,vSky,vLmp,vDir;in vec2 uv;centroid in vec2 lm;centroid in float ao,glow,vMoon;flat in int mat,light;out vec4 o;
uniform sampler2DArray surfA,surfN,lightTex;uniform sampler2D noiseTex;uniform vec4 dynP[12];uniform vec3 dynC[12];uniform int dynN;uniform float shadowOn;
const float SCALE[${S.length}]=float[${S.length}](${S.map(s => (1/s[1]).toFixed(5)).join(',')});
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
struct Lit{vec3 sky,lamp,dir;float moon;};
// everything the bake knows about this point; the frame is the wall's own
Lit baked(vec3 N,vec3 T,vec3 B,bool row){Lit l;if(row){l.sky=max(vec3(0.),vSky)*SKYGAIN;l.lamp=max(vec3(0.),vLmp)*dayK.y;l.moon=clamp(vMoon,0.,1.);float k=length(vDir);l.dir=k>.05?vDir/k:N;return l;}
l.sky=dec(textureLod(lightTex,vec3(lm,0.),0.).rgb)*.6*SKYGAIN;l.lamp=4.*(dec(textureLod(lightTex,vec3(lm,1.),0.).rgb)*slots.x+dec(textureLod(lightTex,vec3(lm,2.),0.).rgb)*slots.y+dec(textureLod(lightTex,vec3(lm,3.),0.).rgb)*slots.z)*dayK.y;
vec3 d=textureLod(lightTex,vec3(lm,4.),0.).rgb;l.moon=smoothstep(.04,.96,d.z);vec2 q=d.xy*2.-1.;l.dir=normalize(T*q.x+B*q.y+N*sqrt(max(.02,1.-dot(q,q))));return l;}
// daylight on something that glows by night: how a sign or a lantern looks when the sun does the work. sky: light of the sky there
vec3 dayOn(vec3 p,vec3 N,vec3 sky){return dayK.x>0.?dayK.x*(sky+dayB*.8+moonCol*max(dot(N,moonDir),0.)*.3183*sunSeen(p,N)):vec3(0.);}
vec3 openSky(){return SKYGAIN*vec3(.034,.060,.092)*.55;}
// lamps that are not at their block's level (one drained sign), and short flashes
vec3 moving(vec3 p,vec3 N){vec3 c=vec3(0.);for(int i=0;i<dynN;i++){vec3 d=dynP[i].xyz-p;float r=dynP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);c+=dynC[i]*w*w/(q+.6)*max(dot(N,d)*inversesqrt(q+1e-4),0.)*.3183;}return c;}
`;
const SHADOW = at => `float moonAtPoint(vec3 p,vec3 N,float far){if(shadowOn<.5)return far;vec3 e=abs(p-${at}.xyz);float f=smoothstep(.75,.97,max(e.x,e.z)/${at}.w);return f>=1.?far:mix(moonlit(p,N),far,f);}`;

export const surface = (LIGHT, WET, MOON, S) => `${LIGHT}${MOON}${WET}${COMMON(S)}${SHADOW('moonAt')}
void main(){vec3 G=normalize(n),V=normalize(eye-wp),T,B;bool row=slots.x<-.5;vec2 q;
if(abs(G.y)>.6){T=vec3(1.,0.,0.);B=vec3(0.,0.,-sign(G.y));q=vec2(wp.x,B.z*wp.z);}else{T=normalize(cross(vec3(0.,1.,0.),G));B=vec3(0.,1.,0.);q=vec2(dot(wp,T),wp.y);}
if(mat==5)q=uv;float k=SCALE[mat];vec2 st=q*k;vec4 big=texture(noiseTex,wp.xz*.013+wp.y*.021),mid=texture(noiseTex,q*.071);
vec3 a=texture(surfA,vec3(st,float(mat))).rgb;a*=a;vec3 m=texture(surfN,vec3(st,float(mat))).rgb;vec2 b=(m.xy*2.-1.);vec3 N=normalize(T*b.x*1.25+B*b.y*1.25+G*sqrt(max(.05,1.-dot(b,b))));
vec3 alb=a*max(vec3(0.),col)*(.78+.44*big.r)*(.86+.28*mid.g);float rough=m.z,metal=mat==7?.55:0.;
if(abs(G.y)<.5){float run=texture(noiseTex,vec2(q.x*.23,wp.y*.017)).b;alb*=1.-.42*smoothstep(.52,.85,run);rough*=.86-.2*smoothstep(.5,.8,run);}
if(mat==1||mat==14||mat==11){float up=wp.y+4.48+.22*(big.g-.5)+.12*(mid.b-.5),w=1.-smoothstep(.0,.9,up),g=smoothstep(.55,.0,up)*step(-.6,up);alb=mix(alb,alb*vec3(.34,.42,.38),w);alb=mix(alb,vec3(.030,.052,.028)*(.6+.9*mid.r),g*.8);rough=mix(rough,.24,w);alb+=vec3(.07,.068,.058)*smoothstep(.07,.0,abs(up-1.0))*(.3+mid.g);}
Lit l=baked(G,T,B,row);vec2 cv=vec2(1.);${LIGHT.includes('vec3 coldRim(') ? 'l.lamp=pools(l.lamp);cv=cover(wp);l.sky*=cv.x;if(row)l.sky+=coldRim(G,V,clamp(dot(l.sky,vec3(4.)),0.,1.))*.2;' : ''}${LIGHT.includes('vec2 bodyShade(') ? '{vec2 bs=bodyShade(wp,G,l.dir);l.lamp*=bs.x;l.sky*=bs.y;}' : ''}float open=clamp(dot(l.sky,dayK.x>0.?3.3/SKYGAIN:vec3(3.)),0.,1.),mir=0.;
if(G.y>.7){float r0=rough;vec3 a0=alb,n0=N;mir=wetGround(wp,N,alb,rough);float dry=1.-smoothstep(.10,.42,open);mir*=1.-dry;alb=mix(alb,a0,dry);rough=mix(rough,r0,dry);N=normalize(mix(N,n0,dry));}
alb=dayTint(alb);float ng=max(dot(G,l.dir),.18),nl=max(dot(N,l.dir),0.);vec3 lampE=max(l.lamp+moving(wp,N),vec3(0.));float shape=clamp(nl/ng,.25,1.9);
float A=max(0.,ao)*(.75+.5*a.g);vec3 c=alb*(1.-metal*.7)*(l.sky*(.82+.18*dot(N,G))+lampE*shape);
float ml=max(dot(N,moonDir),0.);if(ml>0.&&dot(G,moonDir)>0.)c+=brdf(N,V,moonDir,alb,rough,metal)*moonCol*(dayK.x>0.?sunSeen(wp,G):moonAtPoint(wp,G,l.moon)*cv.y);c+=alb*(1.-metal*.7)*dayFill(N,open);
vec3 H=normalize(V+l.dir);float nh=max(dot(N,H),0.),nv=max(dot(N,V),.03),al=max(rough*rough,.03);vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.);c+=F*D_(nh,al)*V_(nl,nv,al)*lampE*(nl/ng)*3.1416*.8;
float fr=pow(1.-nv,5.);c+=(l.sky*1.4+lampE*.35)*(f0+fr*(1.-rough)*.7)*(1.-.6*rough);
o=vec4(max(vec3(0.),fogged(c*A,wp)),clamp(1.-mir,0.,1.));}`;

export const glass = (LIGHT, WET, MOON, S) => `${LIGHT}${COMMON(S)}
uniform sampler2D signTex;uniform float clock;
${ROOM.head}${ROOM.body}void main(){vec3 N=normalize(n),V=normalize(eye-wp);bool row=slots.x<-.5;
if(mat==20||mat==24){vec3 T,B;if(abs(N.y)>.9){T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);}else{T=normalize(cross(vec3(0.,1.,0.),N));B=cross(N,T);}int st=int(col.b*160.+.5);bool shop=mat==24||(st&8)>0;float kind=float(st>>4),id=floor(col.r*160.+.5)+float(light&1023)*3.17+float(light>>3)*.37;
 vec3 r=vec3(-dot(V,T),-dot(V,B)*.97,max(dot(V,N),.03));bool farPane=col.g*160.>252.;float flo=floor((wp.y-uv.y*3.4)/1.7+.5),fh=h1(flo*1.31+float(light)*.713),wh=h1(float(light)*2.17+.5);
 // floors differ: some are dark, some busy; so do whole fronts
 float fid=floor(floor(col.r*160.+.5)*.25)*1.37+float(light&1023)*3.17+flo*.919;float busy=(kind>2.5?.13:kind>1.5?.16:.24)*(.30+1.15*fh)*(.55+.75*wh);if(kind>1.5&&fh>.95)busy=.8;
 float on;vec3 c=room(uv,r,id,fid,kind,shop,busy,on);float lum=shop?1.:.28+1.05*pow(h1(fid+77.7),1.6)*(.8+.4*h1(id+3.3));float fw=fwidth(uv.x)+fwidth(uv.y);vec3 avg=shop?vec3(1.,.62,.32):tone(fid,kind);avg*=.30;c=mix(c,avg*(1.12-.5*uv.y+.25*step(h1(id+5.),.5)*step(uv.y,.5)),smoothstep(.06,.26,fw));c*=lum;
 if(farPane){float bars=kind<.5?2.:kind<1.5?3.:kind<2.5?4.:2.,x=abs(fract(uv.x*bars)-.5),w=bars*fwidth(uv.x);c*=1.-.8*smoothstep(.44-w,.47+w*.2,x)*(1.-smoothstep(.5,1.2,w));c*=1.-.65*smoothstep(.70,.80,uv.y)*step(kind,1.5);}
 float power=smoothstep(.10,.75,glow+.25*(h1(id+3.)-.5));c=c*on*power*(shop?1.25:.95)+c*(1.-on*power)*vec3(.030,.044,.058);Lit l=baked(N,T,B,row);vec3 E=l.sky*1.1+l.lamp*.22;c+=WALLS[int(h1(id+13.7)*5.99)]*E*.05;
 float nv=max(dot(N,V),0.),F=.045+.955*pow(1.-nv,5.);vec3 R=reflect(-V,N);float up=R.y*.5+.5;vec3 sky=mix(vec3(.014,.026,.034)+vec3(.05,.028,.012)*exp(-abs(R.y)*6.),vec3(.012,.030,.048),smoothstep(.45,.9,up));vec2 cell=floor(vec2(atan(R.x,R.z)*26.,R.y*34.));float win=step(.86,h1(cell.x*1.7+cell.y*37.))*smoothstep(.45,.0,abs(R.y-.12));sky+=vec3(.55,.30,.12)*win*.40*smoothstep(.02,.09,fw)*step(.15,fract(atan(R.x,R.z)*26.))*step(.25,fract(R.y*34.));float wide=F*1.5+.16,drop=.10;if(dayK.x>0.){float own=h1(id+9.1);R.y+=(own-.5)*.35;sky=mix(sky,dayPane(R)*((.86+.28*texture(noiseTex,R.xy*.7+R.z).r)*(.55+.9*own*own)),dayK.x);wide=mix(wide,F+.03,dayK.x);drop*=1.-.9*dayK.x;}
 float dirt=texture(noiseTex,wp.xz*.4+wp.y*.31).g;c=c*(1.-F)*(.80+.25*dirt)+sky*wide+l.lamp*(F*.5+.022);float drops=smoothstep(.74,.80,texture(noiseTex,vec2(dot(wp,T),wp.y)*1.3).a);c+=drops*(l.lamp+l.sky)*drop;
 if(dot(N,moonDir)>0.)c+=moonCol*D_(max(dot(N,normalize(V+moonDir)),0.),.05)*.02*(dayK.x>0.?sunSeen(wp,N):l.moon);o=vec4(max(vec3(0.),fogged(c,wp)),1.);return;}
vec3 K=max(vec3(.0001),col)*(160./255.);
if(mat==21||mat==22){vec3 t=texture(signTex,uv).rgb;vec2 at=mat==22?vec2(uv.x*4.,(uv.y*2048.-1360.)/114.):uv*vec2(2048./170.,2048./680.),q=fract(at);
 if(mat==22&&at.x>3.&&at.y<1.&&q.x>.584&&q.x<.678){float h=fract(sin(floor(clock*.9)*78.233)*43758.5);t.r*=h<.55?1.:.16+.84*step(.45,fract(sin(floor(clock*13.)*12.9898)*43758.5));}
 // a lit panel has tubes behind it: brighter bands, darker edges and joints
 vec2 e=min(q,1.-q);float back=(.74+.34*(mat==22?.5-.5*cos(q.y*12.566):.5-.5*cos(q.x*12.566)))*(.55+.45*smoothstep(0.,mat==22?.05:.12,e.x))*(.55+.45*smoothstep(0.,mat==22?.16:.03,e.y))*(.90+.10*texture(noiseTex,q*vec2(1.7,.6)+float(light)*.13).g);float lum=max(K.r,max(K.g,K.b));vec3 M=K/lum,Z=mix(vec3(1.,.62,.30),vec3(.30,.86,.95),step(.6,M.r));if(M.r>.9&&M.g>.6)Z=vec3(1.,.36,.26);float full=smoothstep(.72,.86,t.g),tube=t.r*(1.-full);
 vec3 lit=M*full*back*1.55*(1.-.93*smoothstep(.35,.75,t.r))+M*(1.-full)*t.g*.55+mix(M,vec3(1.),.38*smoothstep(.75,1.,tube))*tube*tube*5.2+mix(Z,vec3(1.),.30*smoothstep(.8,1.,t.b))*t.b*t.b*4.2;
 vec3 T=normalize(cross(vec3(0.,1.,0.),N));Lit l=baked(N,T,vec3(0.,1.,0.),row);vec3 off=(vec3(.05,.055,.06)+M*(tube+t.b+t.g*.3)*.10)*(l.sky+l.lamp)*1.2;float nv=max(dot(N,V),0.);off+=vec3(.02,.035,.045)*pow(1.-nv,4.);if(dayK.x>0.)off+=mix(vec3(.085,.09,.095),mix(vec3(.5),M,.45)*.42,clamp(t.g*.8+tube+t.b*.4,0.,1.))*dayOn(wp,N,l.sky);o=vec4(max(vec3(0.),fogged(lit*glow+off,wp)),1.);return;}
// running text: the shop's own lettering on a grid of little lamps, thirteen high, moving one lamp at a time
if(mat==26){vec2 at=vec2(uv.x*4.,(uv.y*2048.-1360.)/114.),cell=floor(at),q=fract(at),g=vec2(104.,13.),fw=fwidth(q*g);float h=h1(cell.x+cell.y*4.+float(light)*.13),id=floor(q.x*g.x)+floor(clock*(7.+4.*h)+h*400.),u=fract(id/100.),v=(floor(q.y*g.y)+.5)/g.y;
 float t=u<.81?textureLod(signTex,vec2((cell.x+.03+.94*u/.81)*.25,(1360.+114.*(cell.y+.14+.72*v))/2048.),1.).r:0.,ink=smoothstep(.30,.60,t);vec2 f=abs(fract(q*g)-.5);float dot_=mix(1.-smoothstep(.28,.46,length(f)),.45,smoothstep(.25,.75,max(fw.x,fw.y)));
 float gone=step(.985,h1(id*.37+floor(q.y*g.y)*7.1));Lit l=baked(N,normalize(cross(vec3(0.,1.,0.),N)),vec3(0.,1.,0.),row);o=vec4(max(vec3(0.),fogged((mix(K,vec3(1.),.12)*ink*(1.-gone)*4.6+K*.05)*dot_*glow+vec3(.012,.014,.016)*(l.sky+l.lamp)+vec3(.045,.048,.052)*dayOn(wp,N,l.sky),wp)),1.);return;}
// the big lanterns by the tram: paper printed with ink, lit by two tubes of which one is tired
if(mat==25&&uv.x<0.){${ROOM.lantern}o=vec4(max(vec3(0.),fogged(paper,wp)),1.);return;}
if(mat==25){float nv=max(dot(N,V),0.),rib=.80+.20*smoothstep(.06,.16,abs(fract(uv.y*3.)-.5)),core=pow(nv,1.4);vec3 c=mix(K*K,mix(K,vec3(1.,.86,.62),.35),core)*(1.1+3.6*core)*rib;o=vec4(max(vec3(0.),fogged(c*glow+K*.03+mix(K,vec3(.8),.25)*(.55+.45*rib)*.5*dayOn(wp,N,openSky()),wp)),1.);return;}
o=vec4(max(vec3(0.),fogged(mix(K,vec3(max(K.r,max(K.g,K.b))),.25)*4.2*glow+K*.02+mix(K,vec3(.75),.45)*.42*dayOn(wp,N,openSky()),wp)),1.);}`;
