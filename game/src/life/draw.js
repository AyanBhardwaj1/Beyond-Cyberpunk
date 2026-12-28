// One instanced renderer for everything that moves in the ward. Each thing carries its own light, read from the city's baked probes and
// the lamps around it, so a tram far away darkens with its block at no cost per pixel.
//   R.add(name, [mesh, simpler mesh, ...], { anim, shadow }) -> model        before R.build()
//   R.lit(L, x, y, z)   fills L (from R.light()) with the light at a point; call it now and then, not for everything every frame
//   R.put(model, lod, x, y, z, q, size, colourA, colourB, power, seed, p0, p1, p2, L, near)        during a frame
//   R.glow(kind, ax, ay, az, size, bx, by, bz, r, g, b, k)   blended light: HALO at a, STREAK a to b, POOL flat on the ground, BEAM cone a to b, SCREEN panel
import { LIGHT } from '../render/light.js';
import { pack } from './mesh.js';
import { DRESS } from './people.js';
export const ANIM = { NONE: 0, BODY: 1, CLOTH: 2, WINGS: 3, CAT: 4 }, GLOW = { HALO: 0, STREAK: 1, POOL: 2, BEAM: 3, SCREEN: 4, WAKE: 5, LANE: 6 };
const I = 30, G_ = 12, MOST = 1500, MOSTG = 900;                              // numbers per instance and per glow, and how many of each a frame may hold
const VS = `
layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=2) in vec4 C;layout(location=3) in vec2 UV;
layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;layout(location=6) in vec4 i2;layout(location=7) in vec4 ca;layout(location=8) in vec4 cb;layout(location=9) in vec4 i4;layout(location=10) in vec4 i5;layout(location=11) in vec4 i6;layout(location=12) in vec4 i7;
uniform mat4 vp;uniform vec4 dayK;uniform int anim;uniform float clock;
out vec3 wp,n,col,op;out vec2 uv;out float ao;flat out int mat;flat out vec4 ta,tb,par,sk,lm;flat out vec3 ld;flat out float seed,power;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void turn(inout vec3 p,inout vec3 m,vec3 at,float a){float c=cos(a),s=sin(a);p-=at;p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+at;m=vec3(m.x,m.y*c-m.z*s,m.y*s+m.z*c);}
void main(){vec3 p=P,m=N.xyz;op=P*i2.xyz;mat=int(C.a*255.+.5);uv=UV/256.;col=C.rgb*C.rgb;
if(anim==1){                                                                 // a person. uv: limb, height of its joint. par: step angle, how wide the steps are, what they do
 int k=int(uv.x+.5);float s=sin(i4.x),c=cos(i4.x),w=i4.y,d=i4.z,h=uv.y;bool sit=d>.5&&d<1.5,low=d>1.5&&d<2.5,up=d>2.5&&d<3.5;
 if(k==1||k==2){float e=k==1?1.:-1.,knee=.46;if(sit){if(p.y<knee+.02)p.z+=.40;else{float t=(h-p.y)/(h-knee);p.z+=.40*t;}p.y=p.y<knee?p.y:mix(p.y,h-.05,.75);}else{float a=e*s*w,b=max(0.,-e*c)*w*1.5+(low?1.5:0.);if(p.y<knee)turn(p,m,vec3(0.,knee,0.),b);turn(p,m,vec3(0.,h,0.),-a-(low?1.0:0.));}}
 else if(k==3||k==4){float e=k==3?1.:-1.;turn(p,m,vec3(0.,h,0.),e*s*w*.8-(k==4&&ca.a>.5?1.15:0.)-(up&&k==3?1.75:0.)-(low?2.2:0.)-(sit?.55:0.));}
 else if(k==5){if(ca.a<.5)p=vec3(0.,h,0.);}
 else if(k==7){if(up)turn(p,m,vec3(0.,h,0.),s*w*.8-1.75);else p=vec3(0.,h,0.);}
 if(low&&k!=1&&k!=2)turn(p,m,vec3(0.,.9,0.),.55);
 if(sit)p.y-=.42;else{p.y+=abs(c)*w*.045-.02*w;if(low)p.y-=.36;}p.x+=sin(clock*.7+i0.w*2.4)*.012*max(0.,p.y-.4)*(k==5?1.4:1.);}
else if(anim==2){float t=clock*1.7+i0.w*30.,g=uv.y;p.z+=(sin(t+p.x*2.1+g*1.3)*.16+sin(t*2.3+p.x*4.7)*.06)*g;m.x+=cos(t+p.x*2.1)*.35*g;m=normalize(m);}
else if(anim==3){int k=int(uv.x+.5);if(k>0){float a=sin(i4.x)*i4.y+i4.z,e=k==1?1.:-1.,x=abs(p.x),c=cos(a),s=sin(a);p=vec3(e*x*c,p.y+x*s,p.z-.12*x);m=vec3(-e*s,c,0.);}}
else if(anim==4){int k=int(uv.x+.5);if(k>0&&k<5){float e=(k==1||k==4)?1.:-1.;turn(p,m,vec3(0.,uv.y,k<3?.13:-.13),sin(i4.x+(k<3?0.:.7))*e*i4.y);}else if(k==5){float t=max(0.,-p.z-.16);p.x+=sin(clock*2.1+i0.w*3.+t*7.)*t*.45;p.y+=sin(clock*1.3+i0.w)*t*.25;}p.y+=abs(cos(i4.x))*i4.y*.04;}
if(mat==12){float b=i4.y,r=floor(p.y*7.),t=floor(clock*13.);float g=fract(sin(r*12.9+t*78.2+i0.w)*43758.5);p.x+=step(.72,g)*(g-.86)*4.*b;p.y*=1.-b*.25*step(.8,fract(t*.37));}
vec3 q=p*i2.xyz;m=normalize(m/max(i2.xyz,vec3(1e-3)));wp=i0.xyz+rot(i1,q);n=rot(i1,m);ao=N.w;ta=ca*ca;tb=cb*cb;ta.a=ca.a;tb.a=cb.a;par=i4;sk=i5;lm=vec4(i6.rgb*dayK.y,i6.a);ld=i7.xyz;seed=i0.w;power=i2.w*(mat==6||mat==7?dayK.z:mix(.08,1.,dayK.y));gl_Position=vp*vec4(wp,1.);}`;
const FS = `${LIGHT}
${DRESS}
in vec3 wp,n,col,op;in vec2 uv;in float ao;flat in int mat;flat in vec4 ta,tb,par,sk,lm;flat in vec3 ld;flat in float seed,power;uniform sampler2D letters;uniform float clock;out vec4 o;
float h1(float x){return fract(sin(x*12.9898)*43758.5453);}
// soft light on a face that looks along n, from this thing's own reading of the probes. The curves of ambient() in render/light.js
vec3 soft(vec3 n){float w=.5+.5*n.y,k=lm.w,j=length(ld);return SKYGAIN*sk.rgb*((1.-k)*.25+k*w*w*.9)+dayFill(n,clamp(dot(sk.rgb,vec3(3.3)),0.,1.))+lm.rgb*((1.-j)*.25+j*max(dot(n,ld)/max(j,1e-3)*.86+.14,0.));}
vec3 cityLight(vec3 r){vec2 g=vec2(atan(r.x,r.z)*22.,r.y*30.),c=floor(g),f=fract(g);vec2 e=smoothstep(vec2(.05),vec2(.45),f)*smoothstep(vec2(1.),vec2(.6),f);float on=step(.80,h1(c.x*1.7+c.y*37.))*smoothstep(.55,.0,abs(r.y-.14))*e.x*e.y*1.3;return vec3(.60,.33,.13)*on*.6*dayK.z;}
vec3 solidly(vec3 N,vec3 V,vec3 alb,float rough,float metal,float wetness){float up=max(N.y,0.),nv=max(dot(N,V),.02);rough=mix(rough,.16,wetness*up);alb*=1.-.35*wetness*up;
 vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*pow(1.-nv,5.)*(1.-rough*.7),R=reflect(-V,N);vec3 c=alb*(1.-metal*.8)*soft(N)+soft(R)*F*(1.-.5*rough)*1.3;if(rough<.4)c+=cityLight(R)*F*(1.-rough)*1.6*(sk.a*.4+.6);
 float j=length(ld);if(j>.05&&par.w<.99){vec3 L=ld/j,H=normalize(V+L);float nl=max(dot(N,L),0.),a=max(rough*rough,.05);c+=lm.rgb*(F*D_(max(dot(N,H),0.),a)*V_(nl,nv,a)*nl*2.4)*j*(1.-par.w);}
 float ml=max(dot(N,moonDir),0.);if(ml>0.){float seen=dayK.x>0.?sunSeen(wp,N):moonAt.w>0.?mix(sk.a,moonlit(wp,N),moonNear(wp)):sk.a;c+=brdf(N,V,moonDir,alb,rough,metal)*moonCol*seen;}
 if(par.w>.01)c+=lamps(wp,N,V,alb,rough,metal)*par.w;return c*ao;}
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}
// age, fixed to the thing itself: chipped paint, dirt the rain has drawn down the sides, water standing on top and shaking under the drops
void aged(inout vec3 N,inout vec3 a,inout float rough,inout float metal){vec3 g=abs(cross(dFdx(op),dFdy(op)));bool top=g.y>g.x&&g.y>g.z;vec2 u=top?op.xz:g.x>g.z?op.zy:op.xy;float w=length(fwidth(u)),near=smoothstep(.05,.012,w);if(near<=0.)return;
 float m=vn(u*4.1+seed*7.3),k=vn(u*26.),chip=smoothstep(.70,.74,m*.72+k*.36)*near;a=mix(a,mix(vec3(.11,.075,.05),vec3(.20,.21,.21),step(.5,k)),chip*.75);rough=mix(rough,.5,chip);metal=mix(metal,.5,chip);
 if(top){float s=smoothstep(.40,.60,vn(u*vec2(1.7,1.1)+seed*3.))*wet*near;rough=mix(rough,.07,s);a*=1.-.35*s;float t=clock*9.;vec2 r=vec2(vn(u*19.+vec2(t,0.)),vn(u*19.+vec2(3.7,t)))-.5;N=normalize(N+vec3(r.x,0.,r.y)*.22*s);}
 else a*=mix(1.,.62+.62*vn(vec2(u.x*11.+seed*5.,u.y*.9)),near*.8);}
void main(){vec3 N=normalize(n),V=normalize(eye-wp);if(!gl_FrontFacing)N=-N;vec3 c;
if(mat==0||mat==1){vec3 a=mat==0?ta.rgb*col:col;float r=.34,m=0.;a*=.86+.14*sin(op.y*3.+seed*9.);if(mat==0)aged(N,a,r,m);c=solidly(N,V,a,r,m,wet*.6);}
else if(mat==2)c=solidly(N,V,col,.38,.75,wet*.6);
else if(mat==3){vec3 a=col;float r=.55,m=.1;aged(N,a,r,m);c=solidly(N,V,a,r,m,wet*.5);}
else if(mat==4){vec3 k=uv.x>.5&&par.x<-.5?vec3(1.,.05,.02):col;c=(k*power*3.4+k*.03)*(.35+.65*max(dot(N,V),0.));}
else if(mat==5)c=tb.rgb*col*power*3.2+tb.rgb*.02;
else if(mat==6){float a=ao*ao;c=col*vec3(1.,.72,.42)*(power*(.16+.52*max(N.y,0.)+.20*abs(N.x)+.10*max(-N.y,0.))*(.35+.95*a)+.012);vec3 r=reflect(-V,N);c+=vec3(1.,.74,.44)*pow(max(r.y,0.),14.)*.10*power*a;}
else if(mat==7){                                                             // windows from far away: lamplight with people in it. uv: metres along, 0..1 up
 float w=fwidth(uv.x),x=uv.x+seed*31.,i=floor(x/.62),f=fract(x/.62)-.5,a=h1(i+floor(seed*50.)),b=h1(i*1.7+3.),fig=0.;if(a<.62){float t=b<.45?.80:.46;vec2 q=vec2(f*.62,(uv.y-t)*1.);fig=max(step(length(q*vec2(1.,.95)),.115),step(abs(f*.62),.20-.10*smoothstep(-.32,-.08,q.y))*step(q.y,-.10));}
 float band=.55+.55*smoothstep(.15,1.,uv.y);vec3 g=mix(vec3(1.,.60,.26),vec3(1.,.80,.52),h1(seed*7.3))*band*1.55;c=g*col*mix(1.-.85*fig,.62,smoothstep(.08,.5,w))*power;float F=.05+.9*pow(1.-max(dot(N,V),0.),5.);c+=soft(reflect(-V,N))*F+cityLight(reflect(-V,N))*F;}
else if(mat==8){c=solidly(N,V,ta.rgb*col,.8,0.,wet*.5);c+=ta.rgb*col*lm.rgb*.12*max(dot(-N,ld),0.);}
else if(mat==9){int k=int(uv.x+.5),w=int(col.g*5.+.5),n=int(seed+.5);vec3 a=w==0?ta.rgb:w==1?LEGS[(n/36)%5]:w==2?SKIN[n%6]:w==3?HAIR[(n/6)%6]:w==4?SHOE[(n/180)%4]:tb.rgb;a*=col.r;
 if(power>1.001)c=a*vec3(1.,.72,.42)*(power-1.)*(.13+.62*max(N.y,0.)+.17*abs(N.x)+.08*max(N.z,0.))*ao+a*.01;                    // in a tram: under its ceiling lamps
 else{c=solidly(N,V,a,k==5?.32:.72,0.,k==5?wet:wet*.4);if(k==5)c+=a*lm.rgb*.22*max(dot(-N,ld),0.);}
 if(k==7&&w==2)c=vec3(.75,.90,1.)*2.2;}
else if(mat==10){                                                            // lamps in rows: writing that runs past. uv: columns, rows. par.z: line of the text map
 vec2 g=uv*8.;float run=floor(clock*par.y);ivec2 s=textureSize(letters,0);int X=int(mod(floor(g.x)+floor(par.x)+run,float(s.x))),Y=int(par.z+.5)*8+7-int(clamp(floor(g.y),0.,7.));float on=texelFetch(letters,ivec2(X,Y),0).r;vec2 f=fract(g)-.5;float w=fwidth(g.x),dot_=mix(smoothstep(.46,.30,length(f)),.55,smoothstep(.35,.9,w));c=tb.rgb*(on*dot_*4.2+.02*dot_)*power+vec3(.004);}
else if(mat==12){                                                            // a picture made of light: lines with gaps between, bright at its edges
 float q=wp.y*15.-clock*.7,w=fwidth(q),k=w<.7?step(.42,fract(q)):step(.5,fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))));float fl=1.-par.y*.8*step(.55,h1(floor(clock*17.)+seed));if(k*power<.03)discard;float r=1.-abs(dot(N,V));c=(tb.rgb*(.16+.25*max(N.y,0.)+1.9*r*r)+vec3(.5)*pow(r,6.))*col*power*fl*1.5;}
else if(mat==13)c=solidly(N,V,ta.rgb*col,.62,0.,wet*.35);
else c=solidly(N,V,vec3(.012,.016,.018),.08,0.,0.)+col*power*.25;
o=vec4(fogged(c,wp),1.);}`;
const DEPTH = `layout(location=0) in vec3 P;layout(location=4) in vec4 i0;layout(location=5) in vec4 i1;layout(location=6) in vec4 i2;uniform mat4 vp;void main(){vec3 v=P*i2.xyz;gl_Position=vp*vec4(i0.xyz+v+2.*cross(i1.xyz,cross(i1.xyz,v)+i1.w*v),1.);}`;
// light in the air. a: from, size. b: to, kind. c: colour, a number
const GVS = `layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;uniform mat4 vp;uniform vec3 eye,right,top;uniform float pix;out vec2 q;out vec3 wp;flat out vec4 k;flat out int kind;flat out float len,tall;flat out vec3 way;
void main(){vec2 s=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));q=s*2.-1.;k=c;kind=int(b.w+.5);way=b.xyz-a.xyz;len=length(way);way/=max(len,.001);tall=a.w;vec3 p;
if(kind==0){float d=distance(a.xyz,eye),r=max(a.w,d*pix*1.6);k.rgb*=min(1.,a.w*a.w/(r*r)*1.5)*clamp(d/34.,.16,1.);p=a.xyz+(right*q.x+top*q.y)*r;p+=(eye-p)/max(d,.01)*min(a.w*.5,.3);}
else if(kind==1){vec3 e=mix(a.xyz,b.xyz,s.x),d=normalize(b.xyz-a.xyz+1e-5);float D=distance(e,eye),r=max(a.w,D*pix*1.2);k.rgb*=min(1.,a.w/r*1.2);p=e+normalize(cross(d,eye-e)+1e-5)*q.y*r+d*q.x*r;}
else if(kind==2){p=a.xyz+vec3(q.x,0.,q.y)*a.w;}
else if(kind==3){vec3 e=mix(a.xyz,b.xyz,s.x),d=normalize(b.xyz-a.xyz);p=e+normalize(cross(d,eye-e)+1e-5)*q.y*mix(.25,a.w,s.x);}
else if(kind==5){vec3 d=b.xyz-a.xyz,r=normalize(vec3(d.z,0.,-d.x));p=mix(a.xyz,b.xyz,s.x)+r*q.y*mix(a.w*.45,a.w*2.2,s.x);}
else if(kind==6){vec3 e=mix(a.xyz,b.xyz,s.x);float D=distance(e,eye),r=max(a.w,D*pix*1.3);p=e+normalize(cross(way,eye-e)+1e-5)*q.y*r;}
else{vec3 r=b.xyz-a.xyz;p=a.xyz+r*q.x+vec3(0.,1.,0.)*q.y*a.w;}
wp=p;gl_Position=vp*vec4(p,1.);}`;
const GFS = `${LIGHT}
in vec2 q;in vec3 wp;flat in vec4 k;flat in int kind;flat in float len,tall;flat in vec3 way;uniform sampler2D letters;uniform float clock;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
void main(){float a=0.,v=0.;vec3 c=k.rgb*mix(kind==4?.40:.05,1.,dayK.y);
if(kind==0){float r=length(q);if(r>1.)discard;v=pow(1.-r,3.)*.42+exp(-r*r*60.)*2.2;}
else if(kind==1){float r=abs(q.y);v=pow(1.-r,2.)*smoothstep(-1.,1.,-q.x*k.a+(1.-abs(k.a)))*smoothstep(1.,.92,abs(q.x));}
else if(kind==2){float r=dot(q,q);if(r>1.)discard;v=pow(1.-r,2.);}
else if(kind==3){float x=q.x*.5+.5,r=abs(q.y);v=(pow(1.-r,1.6)+exp(-r*r*50.)*.5)*pow(1.-x,k.a>0.?k.a:1.3)*(.7+.5*nz(wp.xz*.35+vec2(clock*.4,wp.y*.5)));}
else if(kind==5){float x=q.x*.5+.5,arm=abs(abs(q.y)-mix(.55,.86,x)),f=nz(wp.xz*2.6+clock*.5)*nz(wp.xz*6.1-clock*.7)*2.2;v=(smoothstep(.20,.0,arm)*.9+smoothstep(.5,.0,abs(q.y))*.8*(1.-x))*f*pow(1.-x,1.4)*smoothstep(0.,.05,x);a=v*.25;}
else if(kind==6){                                                            // a whole lane of traffic in one piece. It runs from a to b; k.a: metres along the lane where the piece starts. White coming, red going
 float x=(k.a+(q.x*.5+.5)*len-clock*27.)/17.,i=floor(x),f=fract(x),w=fwidth(x),h=h2(vec2(i,floor(tall*91.))),g=f-.55-h*.35,car=step(.16,h)*(exp(g*5.5)*step(g,0.)*.8+exp(-g*g*900.)*1.6);
 v=mix(car,.24,smoothstep(.25,.9,w))*pow(1.-abs(q.y),1.6);float t=smoothstep(-.12,.12,dot(way,normalize(eye-wp)));c*=mix(vec3(1.,.055,.03),vec3(.92,.88,.78),t);}
else{                                                                        // a picture made of light. k.a: line of the text map, + .5 when it is failing
 float bad=step(.25,fract(k.a)),t=floor(clock*14.);vec2 u=q*.5+.5;float row=floor(u.y*26.);u.x+=bad*(h2(vec2(row,t))-.5)*.5*step(.72,h2(vec2(row*1.3,t+3.)));
 float cols=max(8.,floor(len*12./max(tall,.01)));vec2 g=vec2(u.x*cols,u.y*12.-2.);int Y=int(floor(k.a))*8+7-int(clamp(floor(g.y),0.,7.));float in_=step(0.,g.y)*step(g.y,8.);float on=texelFetch(letters,ivec2(int(mod(g.x+floor(clock*5.),float(textureSize(letters,0).x))),Y),0).r*in_;
 float scan=.72+.28*sin(wp.y*70.-clock*9.),edge=smoothstep(1.,.9,abs(q.x))*smoothstep(1.,.86,abs(q.y)),rim=smoothstep(.90,.97,max(abs(q.x),abs(q.y)))*edge*3.;v=(on*1.5+.10+rim*.5+.06*u.y)*scan*edge*(1.-bad*.55*step(.5,h2(vec2(t,7.))));c=mix(c,c.gbr,bad*.35);}
c*=v*fogClear(wp);o=vec4(c,a*fogClear(wp));}`;
export function createDraw(W, letters) {
  const { G } = W, { gl } = G, prog = G.program('life', VS, FS), depth = G.program('life depth', DEPTH, 'void main(){}'), blend = G.program('life glow', GVS, GFS), models = [], stats = { draws: 0, tris: 0, things: 0, glows: 0, over: 0, verts: 0, model: 0 }, dv = new Float32Array(MOST*I), glow = new Float32Array(MOSTG*G_);
  let vb, ib, vao, ng = 0, over = 0, turn = 0, gturn = 0;
  // Room on the card, made once and never during play. Each picture writes into the next buffer of the row (things: twice a picture, shadow and picture), so none is written that the card may still be reading
  const inst = Array(6).fill(null), gbuf = Array(3).fill(null), gvao = Array(3).fill(null);
  const du = new Uint32Array(dv.buffer), R = { stats, models, f: dv, u: du, g: glow };
  R.add = (name, meshes, { anim = 0, shadow = false } = {}) => { const m = { name, meshes, anim, shadow, lods: meshes.map(() => ({ start: 0, count: 0, n: 0, buf: new Float32Array(I*16), u: null, at: 0 })) }; for (const l of m.lods) l.u = new Uint32Array(l.buf.buffer); models.push(m); return m; };
  R.build = () => {
    const all = models.flatMap(m => m.meshes), p = pack(all); let k = 0; for (const m of models) { m.lods.forEach(l => { l.start = p.at[k].start; l.count = p.at[k++].count; }); m.meshes = null; } stats.verts = p.nv; stats.model = p.ni/3;
    vb = gl.createBuffer(); ib = gl.createBuffer(); for (let i = 0; i < inst.length; i++) { inst[i] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst[i]); gl.bufferData(gl.ARRAY_BUFFER, dv.byteLength, gl.DYNAMIC_DRAW); } vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, p.verts, gl.STATIC_DRAW);
    for (const [l, n, t, no, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 2, gl.SHORT, false, 20]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, no, 24, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.index, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, inst[0]); for (let l = 4; l < 13; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); } point(0, 9); gl.bindVertexArray(null);
    for (let i = 0; i < gbuf.length; i++) { gbuf[i] = gl.createBuffer(); gvao[i] = gl.createVertexArray(); gl.bindVertexArray(gvao[i]); gl.bindBuffer(gl.ARRAY_BUFFER, gbuf[i]); gl.bufferData(gl.ARRAY_BUFFER, glow.byteLength, gl.DYNAMIC_DRAW); for (let l = 0; l < 3; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, G_*4, l*16); gl.vertexAttribDivisor(l, 1); } } gl.bindVertexArray(null); };
  // ---- light for one thing: the probes, plus the lamps close by, kept as one colour and the way it comes from
  // Q: place 0-2, colour 3-5, way 6-8, share 9. Decimals live in arrays here because a decimal handed to a function, or kept in a variable outside it, is a new object each time
  const S = new Float32Array(13), P = [.5, .5, .5], Q = new Float64Array(10);
  const lamp = l => { if (l.power < .02) return; const c = l.color, x = l.p[0]-Q[0], y = l.p[1]-Q[1], z = l.p[2]-Q[2], q = x*x+y*y+z*z, r2 = l.r*l.r; if (q >= r2) return; const w = 1-q*q/(r2*r2), e = l.power*l.gain*w*w/(q+2.5)*.3183*Q[9], s = e*(c[0]+c[1]+c[2])/Math.sqrt(q+.01); Q[3] += c[0]*e; Q[4] += c[1]*e; Q[5] += c[2]*e; Q[6] += x*s; Q[7] += y*s; Q[8] += z*s; };
  const gather = L => { P[0] = Q[0]; P[1] = Q[1]; P[2] = Q[2]; if (!W.light.sample?.(P, S)) { S.fill(0); const c = W.light.skyCol; S[0] = c[0]*2.4; S[1] = c[1]*2.4; S[2] = c[2]*2.4; S[4] = .4; S[12] = 1; }
    const m = S[6]+S[7]+S[8]; Q[3] = S[6]; Q[4] = S[7]; Q[5] = S[8]; Q[6] = S[9]*m; Q[7] = S[10]*m; Q[8] = S[11]*m; if (Q[9] > 0) W.city.eachLamp(P, 20, lamp); const t = Q[3]+Q[4]+Q[5], i = t > 1e-6 ? 1/t : 0;
    L[0] = S[0]; L[1] = S[1]; L[2] = S[2]; L[3] = S[12]; L[4] = Q[3]; L[5] = Q[4]; L[6] = Q[5]; L[7] = Math.min(1, Math.sqrt(S[3]*S[3]+S[4]*S[4]+S[5]*S[5])); L[8] = Q[6]*i; L[9] = Q[7]*i; L[10] = Q[8]*i; return L; };
  R.light = () => new Float32Array(12);
  R.lit = (L, x, y, z, direct = 1) => { Q[0] = x; Q[1] = y; Q[2] = z; Q[9] = direct; return gather(L); };
  R.litAt = (o, up, direct = 1) => { Q[0] = o.x; Q[1] = o.y+up; Q[2] = o.z; Q[9] = direct; gather(o.L); };                                // for anything with x, y, z and its own L
  // ---- one frame: begin, put and glow in any order, then draw (and drawGlow later in the same frame)
  R.begin = () => { for (const m of models) for (const l of m.lods) l.n = 0; ng = 0; };
  // The way without waste: k = R.pen(model, lod), then write into R.f and R.u from k on (both change with every pen). -1: full.
  //   0-2 place, 3 seed, 4-7 quaternion, 8-10 scale, 11 power, u 12 13 colours, 14-16 p0 p1 p2, 17 share of the lamps near by, 18-29 light: R.skin(k, L)
  // g = R.spark(kind), then R.g[g ...]: 0-2 from, 3 size, 4-6 to, 8-10 colour, 11 the number k. Everything but the kind has to be set
  const more = l => { if (l.n >= MOST) return false; const b = new Float32Array(l.buf.length*2); b.set(l.buf); l.buf = b; l.u = new Uint32Array(b.buffer); return true; };
  R.pen = (m, lod) => { const a = m.lods, l = a[lod < a.length ? lod : a.length-1]; if ((l.n+1)*I > l.buf.length && !more(l)) return -1; R.f = l.buf; R.u = l.u; return l.n++*I; };
  R.skin = (k, L) => { const f = R.f; for (let i = 0; i < 12; i++) f[k+18+i] = L[i]; };
  R.spark = kind => { if (ng >= MOSTG) return -1; const o = ng++*G_; glow[o+7] = kind; return o; };
  // shorter: thing() fills in the usual (place from o.x o.y o.z, turn, scale 1, light, the rest 0), near() the share of the lamps from o.d, dot() a glow without an end
  R.thing = (m, lod, o, q, L) => { const k = R.pen(m, lod); if (k < 0) return -1; const f = R.f, u = R.u; f[k] = o.x; f[k+1] = o.y; f[k+2] = o.z; f[k+3] = 0; f[k+4] = q[0]; f[k+5] = q[1]; f[k+6] = q[2]; f[k+7] = q[3]; f[k+8] = f[k+9] = f[k+10] = 1; f[k+11] = 0; u[k+12] = u[k+13] = 0; f[k+14] = f[k+15] = f[k+16] = f[k+17] = 0; for (let i = 0; i < 12; i++) f[k+18+i] = L[i]; return k; };
  // R.V is the one thing to hand to these: seesAt, distAt, litAt, thing and near are quick as long as they meet one or two kinds of object. More kinds, and every decimal they read is a new object
  R.scratch = () => ({ x: .5, y: .5, z: .5, d: .5, r: .5, L: null }); R.V = R.scratch();
  R.near = (k, o, a, b) => { const t = Math.min(1, Math.max(0, (o.d-a)/(b-a))); R.f[k+17] = t*t*(3-2*t); };
  R.dot = kind => { const o = R.spark(kind); if (o >= 0) glow[o+4] = glow[o+5] = glow[o+6] = glow[o+11] = 0; return o; };
  // the same in one line, for things that are few
  R.put = (m, lod, x, y, z, q, sx, sy, sz, ca, cb, power, seed, p0, p1, p2, L, k = 0) => { const o = R.pen(m, lod); if (o < 0) return; const f = R.f, u = R.u;
    f[o] = x; f[o+1] = y; f[o+2] = z; f[o+3] = seed; f[o+4] = q[0]; f[o+5] = q[1]; f[o+6] = q[2]; f[o+7] = q[3]; f[o+8] = sx; f[o+9] = sy; f[o+10] = sz; f[o+11] = power; u[o+12] = ca; u[o+13] = cb; f[o+14] = p0; f[o+15] = p1; f[o+16] = p2; f[o+17] = k; for (let i = 0; i < 12; i++) f[o+18+i] = L[i]; };
  R.glow = (kind, ax, ay, az, size, bx, by, bz, r, g, b, k = 0) => { const o = R.spark(kind); if (o < 0) return; glow[o] = ax; glow[o+1] = ay; glow[o+2] = az; glow[o+3] = size; glow[o+4] = bx; glow[o+5] = by; glow[o+6] = bz; glow[o+8] = r; glow[o+9] = g; glow[o+10] = b; glow[o+11] = k; };
  const upload = () => { let n = 0; over = 0; for (let a = 0; a < models.length; a++) { const lods = models[a].lods; for (let j = 0; j < lods.length; j++) { const l = lods[j], c = Math.min(l.n, MOST-n), u = l.u, e = c*I, o = n*I; over += l.n-c; l.at = n; l.n = c; for (let i = 0; i < e; i++) du[o+i] = u[i]; n += c; } } if (n) { turn = (turn+1)%inst.length; gl.bindBuffer(gl.ARRAY_BUFFER, inst[turn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dv, 0, n*I); } stats.things = n; stats.over = over; return n; };
  const LAY = [[4, 4, 0], [5, 4, 16], [6, 4, 32], [7, 0, 48], [8, 0, 52], [9, 4, 56], [10, 4, 72], [11, 4, 88], [12, 4, 104]], point = (at, n) => { for (let i = 0; i < n; i++) { const a = LAY[i]; if (a[1]) gl.vertexAttribPointer(a[0], 4, gl.FLOAT, false, I*4, at*I*4+a[2]); else gl.vertexAttribPointer(a[0], 4, gl.UNSIGNED_BYTE, true, I*4, at*I*4+a[2]); } };
  const U = { vp: null, clock: 0, letters, anim: 0 }, D = { vp: null }, B = { vp: null, right: null, top: null, pix: 0, clock: 0, letters };
  R.draw = vp => { stats.draws = stats.tris = 0; if (!upload()) return; G.use(prog, W.light.uniforms(W.cam.p, true)); U.vp = vp; U.clock = W.time; G.set(prog, U); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst[turn]); let anim = 0;
    for (const m of models) { if (m.anim) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); for (const l of m.lods) { if (!l.n) continue; if (m.anim !== anim) { anim = U.anim = m.anim; G.set(prog, U); } point(l.at, 9); gl.drawElementsInstanced(gl.TRIANGLES, l.count, gl.UNSIGNED_INT, l.start, l.n); stats.draws++; stats.tris += l.count/3*l.n; } } if (anim) U.anim = 0; gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); };
  // casters for the moon's shadow map. fill(put) is called to say what is near; it uses the same lists, so the frame starts over afterwards
  R.depth = (vp, fill) => { R.begin(); fill(); let n = 0; for (const m of models) for (const l of m.lods) n += l.n; if (!n) return; upload(); D.vp = vp; G.use(depth, D); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst[turn]); for (const m of models) if (m.shadow) for (const l of m.lods) if (l.n) { point(l.at, 3); gl.drawElementsInstanced(gl.TRIANGLES, l.count, gl.UNSIGNED_INT, l.start, l.n); } gl.bindVertexArray(null); };
  R.drawGlow = (vp, right, top) => { stats.glows = ng; if (!ng) return; gturn = (gturn+1)%gbuf.length; gl.bindVertexArray(gvao[gturn]); gl.bindBuffer(gl.ARRAY_BUFFER, gbuf[gturn]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, glow, 0, ng*G_); G.use(blend, W.light.uniforms(W.cam.p, true)); B.vp = vp; B.right = right; B.top = top; B.clock = W.time; B.pix = Math.tan(W.cam.fov/2)*2/(W.post?.scene?.h ?? G.canvas.height); G.set(blend, B);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ng); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); stats.draws++; };
  // ---- is a ball in the picture?
  const F = new Float32Array(24); R.look = vp => { for (let p = 0; p < 6; p++) { const i = p >> 1, s = p&1 ? -1 : 1, x = vp[3]+s*vp[i], y = vp[7]+s*vp[4+i], z = vp[11]+s*vp[8+i], l = Math.sqrt(x*x+y*y+z*z) || 1; F[p*4] = x/l; F[p*4+1] = y/l; F[p*4+2] = z/l; F[p*4+3] = (vp[15]+s*vp[12+i])/l; } };
  R.sees = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (F[i]*x+F[i+1]*y+F[i+2]*z+F[i+3] < -r) return false; return true; };
  R.dist = (x, y, z) => { const p = W.cam.p, a = x-p[0], b = y-p[1], c = z-p[2]; return Math.sqrt(a*a+b*b+c*c); };
  R.seesAt = (o, up, r) => { const x = o.x, y = o.y+up, z = o.z; for (let i = 0; i < 24; i += 4) if (F[i]*x+F[i+1]*y+F[i+2]*z+F[i+3] < -r) return false; return true; };
  R.seesBall = o => { const x = o.x, y = o.y, z = o.z, r = -o.r; for (let i = 0; i < 24; i += 4) if (F[i]*x+F[i+1]*y+F[i+2]*z+F[i+3] < r) return false; return true; };
  R.distAt = (o, up) => { const p = W.cam.p, a = o.x-p[0], b = o.y+up-p[1], c = o.z-p[2]; o.d = Math.sqrt(a*a+b*b+c*c); };                 // into o.d
  return R;
}
