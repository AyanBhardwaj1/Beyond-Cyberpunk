// The look of the upper city: pale panels, black glass with a few lit floors, light strips with lifts gliding in them, wet decks and roads. One program for all of it.
export const VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=2) in vec4 Q;layout(location=3) in uvec4 K;
uniform mat4 vp;uniform vec3 shift;out vec3 wp;out vec2 q;out float ao;flat out vec3 n;flat out vec2 sz;flat out uvec4 k;
void main(){wp=P+shift;n=normalize(N.xyz);ao=N.w;q=Q.xy/32.;sz=Q.zw/32.;k=K;gl_Position=vp*vec4(wp,1.);}`;
// cool, teal, amber, coral, green, warm white, dim blue
export const TINTS = [[.74, .90, 1], [.10, .80, .90], [1, .50, .14], [1, .27, .20], [.16, .90, .48], [1, .80, .56], [.29, .36, .42]];
export const TINT = `const vec3 TINTS[8]=vec3[8](${[...TINTS, TINTS[0]].map(c => `vec3(${c.map(v => v.toFixed(3))})`).join(',')});
float h1(float x){return fract(sin(x*12.9898)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(.1031,.1130)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.);}`;
// VEILED: the pass for tower tops in cloud and for glass walls, which blends. Its colour is multiplied by its own cover
export const FS = (LIGHT, VEILED) => `${LIGHT}${TINT}
in vec3 wp;in vec2 q;in float ao;flat in vec3 n;flat in vec2 sz;flat in uvec4 k;out vec4 o;
uniform sampler2D ripple;uniform float clock,rainy,cloudy;
// what black glass mirrors: the glow of the streets below, haze on the horizon, the dark above, and somebody else's windows
// soft: the same without the windows, for stone and metal
vec3 softN(vec3 r){float y=r.y;return mix(fogTint(r)*1.15,fogCol*vec3(.20,.26,.36),smoothstep(0.,.65,y))+vec3(.085,.046,.018)*exp(-abs(y+.10)*5.)+vec3(.030,.015,.006)*smoothstep(0.,-.8,y)+vec3(.10,.055,.022)*smoothstep(.30,.0,abs(y+.02));}
vec3 aroundN(vec3 r){float y=r.y;vec3 c=mix(fogTint(r)*1.15,fogCol*vec3(.20,.26,.36),smoothstep(0.,.65,y));c+=vec3(.085,.046,.018)*exp(-abs(y+.10)*5.)+vec3(.030,.015,.006)*smoothstep(0.,-.8,y);
vec2 a=vec2(atan(r.x,r.z)*58.,y*70.),i=floor(a),f=abs(fract(a)-.5);float on=h2(i+7.)*step(.35,h1(floor(a.x/7.)+3.));c+=mix(vec3(1.,.56,.22),vec3(.35,.85,1.),step(.965,on))*smoothstep(.80,.90,on)*smoothstep(.30,.02,abs(y-.02))*smoothstep(.36,.22,f.x)*smoothstep(.34,.20,f.y)*.34;c+=vec3(.10,.055,.022)*smoothstep(.30,.0,abs(y+.02));return c;}
// by day (dayK, see render/sun.js) they mirror the sky and the streets
vec3 soft(vec3 r){return dayK.x>0.?mix(softN(r),dayAround(r),dayK.x):softN(r);}
vec3 around(vec3 r){return dayK.x>0.?mix(aroundN(r),dayAround(r),dayK.x):aroundN(r);}
// a lit office floor behind the pane: floor, ceiling with lamp rows, a back wall with doors and shelves, columns, now and then somebody standing. One ray, three planes
vec3 office(vec2 p,vec3 r,float id,vec3 tone){vec3 t=vec3((r.y>0.?3.15-p.y:.25-p.y)/(r.y+(r.y>0.?1e-4:-1e-4)),8./r.z,1.4/r.z);float m=min(t.x,t.y);vec3 h=vec3(p,0.)+r*m,c;float depth=.42+.58*exp(-h.z*.10);
if(m==t.x&&r.y>0.){float l=abs(fract(h.z/2.4)-.5)*2.4,x=abs(fract(h.x/3.)-.5);c=vec3(.20)+3.4*smoothstep(.17,.11,l)*step(x,.42);}
else if(m==t.x){c=vec3(.10,.11,.12)+.30*exp(-pow(abs(fract(h.z/2.4)-.5)*5.,2.));}
else{float bay=floor(h.x/3.),b=h1(bay+id*3.1),x=fract(h.x/3.);c=vec3(.30,.32,.33)*(.6+.5*b);if(b>.62)c*=.35+.65*step(.12,fract(h.y*2.4))*(.5+.6*h2(floor(vec2(h.x*3.,h.y*2.4))+id));else if(b<.2)c=mix(c,vec3(.05),step(abs(x-.5),.2)*step(h.y,2.3));}
c*=tone*depth;float col=step(abs(fract((p.x+r.x*t.z)/9.)-.5),.032);if(t.z<m)c*=1.-.85*col;
float dz=2.3/r.z;if(dz<m){vec2 u=vec2(p.x+r.x*dz,p.y+r.y*dz-.25);float d=floor(u.x/1.8),q=h1(d*1.3+id*2.9),x=abs(fract(u.x/1.8)-.5)*1.8;if(q>.45){if(x<.36&&u.y>.86&&u.y<1.28)c=mix(vec3(.25,.8,1.),vec3(.9,.95,1.),step(.8,q))*(.75+.35*h1(floor(u.y*14.)+floor(clock*.7+q*9.)+d))*1.15;else if(u.y<.76&&u.y>.70)c*=.25;}}
float who=h1(id*1.7+floor(p.x/9.));if(who>.55){float z=3.2/r.z;if(z<m){float walk=step(.80,who),go=(abs(fract(clock*.045+who*7.)*2.-1.)-.5)*5.*walk+sin(clock*.6+who*20.)*.10*(1.-walk);vec2 u=vec2(p.x+r.x*z-(floor(p.x/9.)+.2+.6*h1(id+who*9.))*9.-go,p.y+r.y*z-.25-.03*walk*abs(sin(clock*3.6)));float body=max(step(length(u-vec2(0.,1.62)),.13),step(abs(u.x),.23-.08*smoothstep(1.1,1.5,u.y))*step(u.y,1.48));c*=1.-.9*body;}}
return c;}
void main(){vec3 N=n,V=eye-wp;float d=length(V);V/=d;int mat=int(k.x),par=int(k.w);float seed=float(k.y);vec3 tint=TINTS[k.z&7u],T=abs(N.y)>.9?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N)),B=cross(N,T);
vec2 fw=fwidth(q);float px=max(fw.x,fw.y),alpha=1.,mir=0.;vec4 big=texture(ripple,wp.xz*.0061+wp.y*.0043),wear=texture(ripple,vec2(dot(wp,T),dot(wp,B))*.053);
// light that lies along an edge washes over the face beside it
float e=0.,far=.34;if((par&1)>0)e+=exp(-q.x*far)+.8*exp(-q.x*1.1);if((par&2)>0)e+=exp(-(sz.x-q.x)*far)+.8*exp(-(sz.x-q.x)*1.1);if((par&4)>0)e+=exp(-q.y*far)+.8*exp(-q.y*1.1);if((par&8)>0)e+=exp(-(sz.y-q.y)*far)+.8*exp(-(sz.y-q.y)*1.1);
float more=float(par>>4);vec3 amb=ambient(N)*1.25+vec3(.085,.046,.019)*exp(-max(wp.y,0.)/42.)*(.62-.38*N.y)*dayK.y,wash=tint*e*.17*dayK.y,c;float sunny=dayK.x>0.?sunFar(wp,N):1.;vec3 day=dayK.x>0.?moonCol*max(dot(N,moonDir),0.)*.3183*sunny:vec3(0.);float A=.35+.65*ao;
if(mat==${1}){ // black glass. more: how many floors are lit, of 15
 const float F=3.9,W=1.5;vec2 g=vec2(q.x/W,q.y/F),i=floor(g),f=fract(g),w=fw/vec2(W,F);float hf=h1(i.y*1.37+seed*7.7),bays=floor(sz.x/W),fine=clamp(1.3-w.x*2.2,0.,1.);
 float pane=h2(i+seed*3.);vec2 rv=(texture(ripple,vec2(q.x*.23+seed*.3,wp.y*.045+clock*.05)).rg-.5)*clamp(1.4-px*9.,0.,1.);vec3 M=normalize(N+(T*(pane-.5)+B*(h2(i+19.+seed)-.5))*.022*fine+(T*rv.x+B*rv.y*.5)*.010);float nv=max(dot(M,V),0.),fr=.055+.945*pow(1.-nv,5.);vec3 R=reflect(-V,M);
 c=around(R)*(fr*1.35+.022)+vec3(.0050,.0072,.0090)*A;c+=(moonCol*D_(max(dot(M,normalize(V+moonDir)),0.),.05)*.03)*step(0.,dot(N,moonDir))*sunny;
 // lit floors: one unbroken run of bays each, so that light lies in clear rows
 float busy=step(1.-more/15.*.62,hf),x0=floor(h1(i.y*3.31+seed*1.9)*bays*.55),x1=x0+3.+floor(h1(i.y*5.17+seed)*bays*.8);busy*=step(x0,i.x)*step(i.x,x1);float lone=(1.-busy)*step(.988,h2(i*1.31+seed));
 if(busy+lone>0.){vec3 r=vec3(-dot(V,T),-dot(V,B),max(dot(V,N),.04)),tone=h1(i.y*2.3+seed)<.24?vec3(1.,.66,.34):mix(vec3(.62,.88,1.),vec3(.86,.96,1.),hf*7.-floor(hf*7.)),avg=tone*.55;
  float nearby=smoothstep(.40,.14,w.y);vec3 rm=nearby>0.?mix(avg,office(vec2(q.x,f.y*F),r,i.y*7.+seed,tone),nearby):avg;float open=smoothstep(.05-w.y,.05+w.y,f.y)*(1.-smoothstep(.84-w.y,.84+w.y,f.y));c+=rm*open*dayK.z*(lone>0.?.45:.80)*(1.-fr)*(.75+.5*h1(i.y+seed));}
 else if(w.y<.22){vec3 r=vec3(-dot(V,T),-dot(V,B),max(dot(V,N),.04));c+=office(vec2(q.x,f.y*F),r,i.y*7.+seed,vec3(.55,.75,1.))*smoothstep(.22,.08,w.y)*step(.05,f.y)*step(f.y,.84)*(1.-fr)*.020;}
 // frames: thin posts, a floor edge, and every fifth floor a pale band
 float post=smoothstep(.5-.030-w.x,.5-.030,abs(f.x-.5))*fine,slab=1.-smoothstep(.03,.03+w.y,min(f.y,1.-f.y)),band=step(4.5,mod(i.y,5.))*smoothstep(.80-w.y,.80,f.y)*clamp(1.4-w.y,0.,1.);
 amb+=day;vec3 frame=vec3(.045,.050,.056)*(amb*1.6+wash);c=mix(c,frame,max(post*.75,slab*.8));c=mix(c,vec3(.20,.215,.23)*(amb+wash*.8),band*.8);c+=wash*(.018+.10*fr);}
else if(mat==${5}){ // a lift shaft behind frosted glass. Bright cars glide in it, one up, one down
 float x=abs(q.x/sz.x*2.-1.),H=max(sz.y,1.),core=1.-smoothstep(.55,1.,x),tick=1.-.45*smoothstep(.06+fw.y/3.9,.06,abs(fract(q.y/3.9)-.5)*2.)*clamp(1.2-fw.y*.8,0.,1.);
 float a=fract(clock*13./(H+40.)+h1(seed))*(H+40.)-20.,b=(1.-fract(clock*9./(H+60.)+h1(seed+3.)))*(H+60.)-30.,car=smoothstep(3.6,2.6,abs(q.y-a))+smoothstep(3.6,2.6,abs(q.y-b)),tail=exp(-max(a-q.y,0.)*.10)*step(q.y,a)+exp(-max(q.y-b,0.)*.10)*step(b,q.y);
 c=vec3(.16,.18,.19)*day+tint*dayK.y*(1.05+.55*core)*tick*(.75+.25*smoothstep(0.,30.,q.y))+tint*tail*1.5*core+mix(tint,vec3(1.),.7)*car*4.6*(.45+.55*core);}
else if(mat==${6}){float l=max(q.x,q.y),b=floor(l/(5.+5.*h1(seed))),on=seed<.5?1.:step(.36,h1(b*1.7+seed));c=tint*dayK.y*(.6+more*.34)*mix(.05,1.,on);if(dayK.x>0.)c+=mix(tint,vec3(1.),.6)*.30*(amb*dayK.x+day);}
else if(mat==${8}){ // a lobby two floors high, seen through clear glass
 vec3 r=vec3(-dot(V,T),-dot(V,B),max(dot(V,N),.04));float nv=max(dot(N,V),0.),fr=.05+.95*pow(1.-nv,5.);vec2 p=q;vec3 t=vec3((r.y>0.?sz.y-.3-p.y:.05-p.y)/(r.y+(r.y>0.?1e-4:-1e-4)),9./r.z,0.);float m=min(t.x,t.y);vec3 h=vec3(p,0.)+r*m;
 if(m==t.y){float l=smoothstep(.10,.02,abs(fract(h.x/2.)-.5));c=vec3(.26,.27,.27)*(.5+.8*exp(-h.y*.4))+l*tint*.9*step(h.y,sz.y-.9);float dk=step(abs(h.x-sz.x*.5),2.6)*step(h.y,1.15);c*=1.-.8*dk;}else if(r.y>0.)c=vec3(.3)+3.*smoothstep(.16,.10,abs(length(fract(h.xz/3.)-.5)-.28));else c=vec3(.12,.125,.13)*(1.+2.*exp(-pow(fract(h.z/3.)*3.-1.5,2.)*3.));
 c*=mix(vec3(1.,.90,.76),tint,.25)*.7;float post=smoothstep(.5-.02-fw.x/3.,.5-.02,abs(fract(q.x/3.)-.5));c=mix(c*(1.-fr)+around(reflect(-V,N))*fr,vec3(.02)*amb,post*.8);}
else if(mat==${11}){ // a wall of clear glass panels beside the road
 float fr=.05+.95*pow(1.-max(dot(N,V),0.),5.),post=smoothstep(.5-.035-fw.x/4.,.5-.035,abs(fract(q.x/4.)-.5)),rail=smoothstep(.08+fw.y,.08,min(q.y,sz.y-q.y)),line=smoothstep(.05+fw.y,.05,abs(q.y-1.5))*.35;alpha=max(max(post,rail),.16+fr*.7);c=mix(around(reflect(-V,N))*(fr+.2)+tint*line*.12,vec3(.06)*(amb+wash),max(post,rail));}
else{ // everything that is lit from outside
 vec3 alb,skin=vec3(0.);float rough=.55,metal=0.,glow=0.,cover_=0.;
 if(mat==${0}){ // pale panels, one to a floor: bevelled edges, dark joints, here and there a louvre or a hatch with its lamp, a floor of windows now and then, and rain that runs down all of it
  const float F=3.9,W=3.;vec2 g=vec2(q.x/W,q.y/F),i=floor(g),p=(g-i)*vec2(W,F),w=max(fw,.012),c2=vec2(W,F)-p,m=min(p,c2);float near=clamp(1.5-px*3.,0.,1.),mid=clamp(1.5-px*.9,0.,1.),v=h2(i+seed),j=max(max(1.-smoothstep(.03,.03+w.x,m.x),1.-smoothstep(.035,.035+w.y,m.y))*mid,(1.-smoothstep(.012,.012+w.y,abs(p.y-1.3)))*near*.7);
  vec2 bev=smoothstep(.16,.03,m)*(step(p,c2)*2.-1.)*near;N=normalize(N-(T*bev.x+B*bev.y)*.38);
  float run=texture(ripple,vec2(q.x*.031+seed*.17,wp.y*.0021)).a,run2=texture(ripple,vec2(q.x*.11,wp.y*.0047)).b,wet2=smoothstep(.46,.66,texture(ripple,vec2(q.x*.19+seed*.1,wp.y*.021+clock*.028)).a)*clamp(1.4-px*5.,0.,1.);
  alb=vec3(.185,.200,.212)*(.70+.50*v)*(1.+near*(.55*smoothstep(.10,.045,c2.y)-.35*smoothstep(.26,.04,p.y)+.22*smoothstep(.08,.04,p.x)))*(.82+.36*big.b)*(1.-.38*smoothstep(.52,.80,run)-.20*smoothstep(.5,.75,run2))*(1.-.30*smoothstep(1.2,.1,p.y)*run2)*(1.-.70*j)*(1.-.35*wet2);rough=mix(.46+.2*wear.a,.13,wet2*.8);
  alb*=1.-.45*(max(tint.r,max(tint.g,tint.b))-min(tint.r,min(tint.g,tint.b)));                 // stone beside strongly coloured light is darker, or it looks painted
  float kind=h2(i*1.31+seed*2.+3.);vec2 b2=abs(p-vec2(1.5,2.5));
  if(kind>.90)alb*=1.-step(b2.x,1.05)*step(b2.y,.75)*near*(.45+.5*smoothstep(.1,.35,abs(fract(p.y*7.)-.5)));
  else if(kind<.07){alb*=1.-.7*smoothstep(.02+w.x,.02,abs(max(b2.x-.55,b2.y-.95)))*near;glow=smoothstep(.11+px,.09,length(p-vec2(2.35,3.1)))*.9*near;}
  // a floor of windows: a ribbon of black glass, a few of the rooms lit
  float hr=h1(i.y*2.71+seed*4.1);if(sz.x>7.&&hr<.30&&(sz.x<14.||i.x>.5&&i.x<floor(sz.x/W)-1.5)){float in_=smoothstep(1.-w.y,1.,p.y)*(1.-smoothstep(3.,3.+w.y,p.y))*mid,mul=(1.-smoothstep(.05,.05+w.x,min(fract(q.x),1.-fract(q.x))))*near;
   if(in_>0.){float f0=.055+.945*pow(1.-max(dot(n,V),0.),5.),lit=step(.66,h1(floor(q.x/6.)+i.y*3.7+seed));vec3 r=vec3(-dot(V,T),-dot(V,B),max(dot(V,n),.04)),tone=h1(i.y+seed)<.4?vec3(1.,.68,.38):vec3(.72,.92,1.),rm=w.y<.8?office(p+vec2(i.x*W,0.),r,i.y*5.+seed,tone):tone*.5;skin=mix(around(reflect(-V,n))*(f0*1.5+.03)+rm*mix(.03,.62*dayK.z,lit)*(1.-f0),vec3(.012),mul*.8);cover_=in_;}}
  if(more>0.){float rows=max(floor(sz.y/F),1.),y0=floor(h1(i.x*1.9+seed*3.1)*rows*.7),y1=y0+3.+floor(h1(i.x*4.3+seed)*rows*.4),r=step(1.-more/15.*1.3,h1(i.x*2.7+seed*5.3))*step(y0,i.y)*step(i.y,y1);glow+=r*smoothstep(.09+w.x,.09,abs(p.x-1.5))*step(.5,p.y)*step(p.y,3.4)*clamp(1.6-px*2.,.25,1.)*.7*(1.-cover_);} }
 else if(mat==${2}){alb=vec3(.060,.066,.074)*(.75+.5*wear.b);rough=.36+.25*wear.a;metal=.6;}
 else if(mat==${7}){vec2 g=q/vec2(6.,3.),f=abs(fract(g)-.5),w=fw/vec2(6.,3.);float j=max(smoothstep(.485-w.x,.485,f.x),smoothstep(.48-w.y,.48,f.y))*clamp(1.4-px,0.,1.);alb=vec3(.085,.092,.10)*(.8+.4*h2(floor(g)+seed))*(1.-.6*j);vec2 p=(fract(g)-.5)*vec2(6.,3.);float l=more>0.?step(.5,h2(floor(g)*vec2(1.,1.)+seed*.7)*step(mod(floor(g.x)+floor(g.y),2.),.5)):0.;float amp=h2(floor(g)*1.3+seed+2.);l*=step(.34,amp)*(.35+.9*amp);glow=l*smoothstep(.34+px,.26,max(abs(p.x)*.35,abs(p.y)))*more*.16;wash+=tint*l*.35*exp(-dot(p,p)*.35);}
 else if(mat==${9}){float a=texture(ripple,wp.xz*.21+wp.y*.17).a,b=texture(ripple,wp.xz*.9+wp.y*.6).b;alb=mix(vec3(.020,.050,.024),vec3(.10,.17,.06),a*b*1.6);rough=.8;}
 else if(mat==${3}||mat==${4}){ // wet ground high up. Decks carry a landing ring, roads their lanes
  float pud=smoothstep(.50,.64,texture(ripple,wp.xz*.031).b*.62+texture(ripple,wp.xz*.117+.31).a*.38);vec2 g=q/vec2(3.,3.),f=abs(fract(g)-.5)*3.,w=max(fw,.01);float j=max(smoothstep(1.5-.02-w.x,1.5-.02,f.x),smoothstep(1.5-.02-w.y,1.5-.02,f.y))*clamp(1.3-px*3.,0.,1.),paint=0.;
  if(mat==${3}){alb=vec3(.105,.112,.120)*(.8+.4*wear.a)*(1.-.5*j);if(more>0.){vec2 p=q-sz*.5;float R=min(sz.x,sz.y)*.36,r=length(p),a=atan(p.x,p.y);paint=smoothstep(.22+px,.22,abs(r-R))+smoothstep(.12+px,.12,abs(r-R*.72))*step(.35,fract(a*1.9098594));paint=max(paint,smoothstep(.20+px,.20,abs(p.x))*step(R*1.12,abs(p.y))*step(abs(p.y),R*1.34));glow=smoothstep(.10+px,.10,abs(r-R-.55))*step(.5,fract(a*6.366))*more*.10;}
   float bd=min(min(q.x,sz.x-q.x),min(q.y,sz.y-q.y));paint=max(paint,smoothstep(.10+px,.10,abs(bd-.8))*.7);}
  else{alb=vec3(.052,.055,.060)*(.8+.45*wear.a);float x=q.x-sz.x*.5;paint=smoothstep(.07+fw.x,.07,abs(abs(x)-.22))*.9+smoothstep(.07+fw.x,.07,abs(abs(x)-sz.x*.5+.55))*.8;glow=smoothstep(.12+px,.10,abs(abs(x)-sz.x*.5+.25))*smoothstep(.35+fw.y,.3,abs(fract(q.y/6.)-.5)*6.)*1.4;}
  alb=mix(alb,vec3(.42,.44,.45),clamp(paint,0.,1.)*(.55+.45*wear.b)*clamp(1.6-px*3.,.3,1.));rough=mix(.42,.10,pud);alb*=mix(.62,.34,pud);mir=mix(.20+.25*wear.a,.80,pud)*wet;}
 else{float a=texture(ripple,wp.xz*.043+wp.y*.05).a,b=texture(ripple,wp.xz*.31+wp.y*.27).b;alb=mix(vec3(.15,.145,.135),vec3(.055,.056,.055),smoothstep(.35,.75,a))*(.65+.6*b);rough=.75;} // old torn concrete
 c=alb*(1.-metal*.5)*(amb+wash)*A+brdf(N,V,moonDir,alb,rough,metal)*moonCol*1.1*sunny;float nv=max(dot(N,V),0.),fr=.04+.96*pow(1.-nv,5.);if(mir<=0.)c+=soft(reflect(-V,N))*(fr*(1.-rough)+metal*.25)*.6*A+wash*fr*.2;if(mat==0){c+=soft(reflect(-V,N))*(1.-rough)*(.05+fr)*.55*A;c=mix(c,skin,cover_);}c+=mix(tint,vec3(1.),.15)*glow*2.2*dayK.y;if(mat==3||mat==4||mat==9||mat==12)c+=lamps(wp,N,V,alb,rough,metal);}
vec3 res=fogged(c,wp);
${VEILED ? `if(mat!=${11}){float up=smoothstep(188.,296.,wp.y+(texture(ripple,wp.xz*.0032+vec2(time*.0009,wp.y*.0021)).b-.5)*110.);alpha=1.-up*cloudy;}o=vec4(res*alpha,alpha);` : 'o=vec4(res,1.-mir);'}}`;
