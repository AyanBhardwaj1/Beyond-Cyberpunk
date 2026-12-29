// Draws every person. Uses assets/cast when it exists, else a capsule stand-in, so the game always runs.
//
// MATERIALS. Each palette entry in cast.json is one of the kinds below. `"kind": "cloth"` in the entry decides; without it the entry's name does (see KINDS).
//   plain   0  nothing special
//   skin    1  soft light that bleeds a little red past the edge of shadow, an oily sheen
//   cloth   2  soft falloff and a dusty edge in its own colour. Also: wrap, stitching, top, bottom, accent
//   suit    3  flight suit, rubber, soles: a fine weave of hexagons, 7 mm wide, up close, a thin clear skin that catches lamps
//   gloss   4  leather, porcelain: a coloured base under a clear coat
//   metal   5
//   glass   6  black visor: mirrors the lamps and a hint of lit windows
//   hair    7  two bands of shine across the strands, which run back and down from the crown
//   eye     8  wet: always one clean spark of light
//   light   9  anything with `emit`
//   facet  10  cut dark glass: `emit` is no light here but the second colour, seen at a flat angle. For flat-shaded meshes, whose faces then change one by one
//   frost  11  pale and soft, with sparse sparkles up close. `emit` is no light here but the colour of what lies under the frost
// The second byte of the material attribute, 0 in every older mesh, is how far the kind has faded at that vertex: light burns less, frost shows what is under it. Others ignore it, except skin: there it is beard and hair, and the third byte is redness (tools/hero_hair.py, paint).
// SIZE IN THE PICTURE decides what a figure costs. tall = its height in pixels:
//   over 330   level 0, up to 24,000 triangles, the full formula (weave, pores, 10 lamps)          a hero in a close shot, somebody within 3.5 m
//   over 92    level 1, 9,000 for the hero and 5,600 for others, the same surfaces without what is thinner than a pixel, 4 lamps, and the moon's shadow map is read for the hero only: others know how much of the moon they see
//   over 32    level 2, 3,000 and 2,400, two bones a point, soft light and 3 lamps                 from about 12 m
//   below      level 3, 800 and 600                                                               from about 35 m. Shadow maps get level 2 or 3, never more
// The levels are index lists over the same points, from assets/cast/lod.bin (tools/lod.mjs). A figure without them draws "far" from level 2 on ({ "mesh" or "file", "size" or "bytes" } beside "file" in cast.json,
// a simpler mesh with the same bones and palette, or F.far[id]), and its one mesh if it has no far one either.
// BONES of everybody who is seen or throws a shadow go to the graphics card in one piece, once a picture: a row of `bones` each, see slot() and flush().
// An actor's `faded`, 0 to 1, thins the body out until nothing of it is drawn. Its shadow and F.matrices stay.
// An entry in cast.json without "file" is a body without a mesh: F.defs has its bones, joints and palette, nothing is fetched, F.meshOf gives undefined and nobody is drawn.
// A figure that is loaded later: F.meshes[id] = F.mesh(bin), F.far[id] = F.mesh(farBin), F.defs[id] = { palette, ... }.
// A mesh with `count: 0` is never drawn here, only asked for its shadow, with F.depth as the program in use and its bones in `rows`.
// Draw state others may use: F.matrices(a) (this frame's skin matrices, 16 numbers for each of F.most bones, worked out once per picture), F.meshOf(a), F.defs, F.Body, F.drawDepth(vp, actors).
// F.part(vp, mesh, skin, a, seams): a loose thing in the colours of actor a, moved by matrices of its own. How bones reach a shader: engine/bones.js.
import { LIGHT } from './light.js';
import { m4 } from '../engine/math.js';
import { BONES, MOST, rows } from '../engine/bones.js';
const KINDS = [['light', null], ['skin', /skin|lip|face/], ['hair', /hair|brow|lash|stubble/], ['eye', /eye|iris|pupil|sclera/], ['glass', /glass|visor/], ['metal', /metal|steel|chrome/], ['suit', /suit|panel|sole|shoe|rubber|boot/], ['gloss', /leather|porcelain|gloss|lacquer/], ['cloth', /cloth|wrap|stitch|top|bottom|accent|coat|scarf|knit/]];
const ID = { plain: 0, skin: 1, cloth: 2, suit: 3, gloss: 4, metal: 5, glass: 6, hair: 7, eye: 8, light: 9, facet: 10, frost: 11 }, FAST = 1.006, CROWD = 6, SPOTS = 8, TALL = [330, 92, 32], SLOTS = 64, ROW = MOST*3;      // FAST, CROWD and SPOTS are shared with engine/post.js. SLOTS: rows of bones in one picture
const kindOf = p => ID[p.kind] ?? ((p.emit ?? [0]).some(x => x > 0) ? 9 : ID[KINDS.find(([, re]) => re?.test(p.name ?? ''))?.[0]] ?? 0);
// bones out of the texture. TWO: only the two that count most, for small figures. What is left out has to be shared among the others: places are counted from the middle of the ward, and a hundredth less of a bone is a metre and a half beside him at the canal
const POSE = `uniform highp sampler2D bones;uniform int row;vec4 bone(uint b,int r){return texelFetch(bones,ivec2(int(b)*3+r,row),0);}
mat4 pose(uvec4 b,vec4 k){vec4 x,y,z;
#ifdef TWO
k.xy=k.y<.02*k.x?vec2(1.,0.):k.xy/(k.x+k.y);x=bone(b.x,0)*k.x;y=bone(b.x,1)*k.x;z=bone(b.x,2)*k.x;if(k.y>0.){x+=bone(b.y,0)*k.y;y+=bone(b.y,1)*k.y;z+=bone(b.y,2)*k.y;}
#else
x=bone(b.x,0)*k.x;y=bone(b.x,1)*k.x;z=bone(b.x,2)*k.x;if(k.y>0.){x+=bone(b.y,0)*k.y;y+=bone(b.y,1)*k.y;z+=bone(b.y,2)*k.y;}if(k.z>0.){x+=bone(b.z,0)*k.z;y+=bone(b.z,1)*k.z;z+=bone(b.z,2)*k.z;}if(k.w>0.){x+=bone(b.w,0)*k.w;y+=bone(b.w,1)*k.w;z+=bone(b.w,2)*k.w;}
#endif
return transpose(mat4(x,y,z,vec4(0.,0.,0.,1.)));}`;
const IN = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=5) in float A;layout(location=2) in uvec4 M;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;uniform float kinds[16];`;
// the light on an edge. At night it lifts dark cloth off a dark street. By day the whole sky is behind him, and it may not be brighter than the cloth itself, or black turns to silver. It never burns out.
// Hard surfaces (grz): a broad, even sheen from half turned away on, not a line that is brightest where it is thinnest, for a bevel in the middle of a plate is turned away too
const RIM = `vec3 rim(vec3 e,vec3 night,vec3 alb){e*=mix(night,alb*1.2+.015,clamp(dayK.x*1.5,0.,1.));return e/(1.+1.2*max(e.r,max(e.g,e.b)));}`;
const vsOf = pose => `${IN}${pose}
out vec3 wp,rp,rn,strand;centroid out vec3 n;out float shut,part;flat out int mat,kind;
void main(){mat4 m=pose(B,K);vec4 w=m*vec4(P,1.);wp=w.xyz;n=mat3(m)*N;rp=P;rn=N;shut=A;part=float(M.y)/255.;mat=int(M.x)&15;kind=int(kinds[mat]+.5);strand=kind==7?mat3(m)*(vec3(P.x*1.5,-.55,-1.)-N*dot(vec3(P.x*1.5,-.55,-1.),N)):vec3(float(M.z)/255.,0.,0.);gl_Position=vp*w;}`;
// ---- the full formula. FINE: with everything that is smaller than a finger. LAMPS: how many of them, strongest first. THIN: for somebody who fades out, by a fixed pattern of pixels
const FS = `${LIGHT}
in vec3 wp,rp,rn,strand;centroid in vec3 n;in float shut,part;flat in int mat,kind;uniform vec4 pal[16];uniform vec4 glow[16];uniform vec4 state;out vec4 o;
#define flash state.x
#define seams state.y
#define moving state.z
#define edge state.w
#ifdef THIN
uniform float faded;float grain(vec2 p){ivec2 i=ivec2(p)&3;int k=i.x^i.y;return (float((k&1)*8+(i.y&1)*4+(k>>1)*2+(i.y>>1))+.5)/16.;}
#endif
float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
${RIM}
float sheen2(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(max(1.-d*d,0.),e*.5)*smoothstep(-1.,0.,d);}
void main(){
#ifdef THIN
if(grain(gl_FragCoord.xy)<faded)discard;
#endif
vec3 N=normalize(n),V=normalize(eye-wp);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);vec4 a=pal[mat],g=glow[mat];vec3 alb=a.rgb;float rough=a.a,metal=g.a,nv=max(dot(N,V),0.),dist=distance(eye,wp);
// detail in the surface itself, only while the eye can resolve it
float fine=0.,dull=0.,fw=length(fwidth(rp));
#ifdef FINE
if(kind==3||kind==2){float f=smoothstep(.0045,.0012,fw);if(f>0.){vec3 b=abs(normalize(rn));vec2 q=b.x>b.y&&b.x>b.z?rp.zy:b.y>b.z?rp.xz:rp.xy;if(kind==3){const vec2 R=vec2(1.,1.7320508);q*=150.;vec2 x=mod(q,R)-R*.5,y=mod(q-R*.5,R)-R*.5;x=abs(dot(x,x)<dot(y,y)?x:y);fine=f*(smoothstep(.36-min(fw*60.,.24),.5,max(x.x,dot(x,vec2(.5,.8660254))))-.25);rough=clamp(rough+fine*.22,.05,1.);alb*=1.-.6*fine;}
else{fine=f*(wave(q*vec2(420.,420.))+.6*sin(q.x*1500.)*sin(q.y*1500.)-.5);alb*=1.+.22*fine;}}}
#endif
if(kind==10)alb=mix(alb,g.rgb,smoothstep(.12,.80,1.-nv));if(kind==11)alb=mix(alb,g.rgb,clamp(part,0.,1.));
// skin: uneven in colour, with pores from near. part: up to .5 a day of beard, above it hair (brows, the edge of the hair); strand.x: how red. Single hairs only while the eye can tell them apart, a soft tone from further away
#ifdef FINE
vec2 sq=vec2(0.);if(kind==1){vec3 b=abs(rn);sq=b.x>b.y&&b.x>b.z?rp.zy:b.y>b.z?rp.xz:rp.xy;float big=wave(sq*95.+7.),mid=wave(sq*420.),clo=smoothstep(.0011,.0004,fw),po=0.;if(clo>0.){po=wave(sq*1350.);po*=po;}alb*=(1.+(big-.5)*vec3(-.10,-.24,-.22)+(mid-.5)*vec3(.05,.10,.10))*(1.-.20*clo*po);rough=clamp(rough+.14*(mid-.5)+clo*.22*(po-.3),.2,1.);}
#endif
if(kind==1&&part+strand.x>0.){float be=smoothstep(.02,.50,part),bw=smoothstep(.50,.97,part),k=0.,one=0.;
#ifdef FINE
k=smoothstep(.00075,.0003,fw);if(k>0.&&part>.02){float h=wave(vec2((abs(sq.x)*.92+sq.y*.38)*300.,(sq.y*.92-abs(sq.x)*.38)*3300.));bw=mix(bw,smoothstep(h-.27,h+.27,bw*1.16)*smoothstep(.02,.16,bw),.72*k);vec2 c=(sq+vec2(.77,.31))*vec2(1050.,430.);c.y+=7.*hash(vec2(floor(c.x),3.));vec2 i=floor(c),e=c-i-.5;float u=hash(i),v=hash(i+17.);one=smoothstep(.17,.05,abs(e.x+(u-.5)*.62+e.y*(v-.5)*.75))*smoothstep(.45,.25,abs(e.y))*step(v*.95+.03,be);}
#endif
alb*=(1.+strand.x*vec3(.05,-.15,-.17))*(1.-be*vec3(.39,.38,.32)*(1.-.45*k))*(1.-.62*k*one)*mix(vec3(1.),vec3(.069,.066,.053),bw);rough=mix(min(rough+.2*strand.x,1.),1.,bw);}
#ifdef FINE
if(kind==11)alb*=.92+.16*wave(rp.xy*90.+rp.z*70.);if(kind==2||kind==1)alb*=.90+.20*wave(rp.xy*31.+rp.z*17.);
// the weave is really there: its grooves tilt the light. A groove is a millimetre wide, so from arm's length on it is thinner than a pixel, and then it makes the cloth duller instead: single pixels would catch the light like sequins
float seen=smoothstep(.0012,.0004,fw),groove=fine*seen*(kind==3?-.00026:.00010);dull=kind==3?.085*(1.-seen):0.;vec3 wx=dFdx(wp),wy=dFdy(wp),ra=cross(wy,N),rb=cross(N,wx);float det=dot(wx,ra),gx=dFdx(groove),gy=dFdy(groove);if(fine!=0.)N=normalize(abs(det)*N-sign(det)*(gx*ra+gy*rb));
#else
dull=kind==3?.085:0.;
#endif
// a highlight never gets smaller than the bend of the surface inside one pixel, so nothing glitters
vec3 nx=dFdx(N),ny=dFdy(N);float turn=.5*(dot(nx,nx)+dot(ny,ny)),thin=smoothstep(.02,.16,turn),bend=min(turn+dull,mix(.20,.45,thin));
// where the surface turns round inside one pixel, that pixel is the mean of all of it: it looks at us more than it seems, and has hardly any edge of its own. Else every bevel is a row of white dots
N=normalize(N+V*(thin*.9));nv=max(dot(N,V),0.);rough=sqrt(sqrt(min(rough*rough*rough*rough+bend,1.)));
// a line of light thinner than a pixel or two burns less, or every step of its edge would be full white
if(kind==9){vec3 c=g.rgb*seams*(1.-clamp(part,0.,1.))*(.55+.45*nv)*mix(1.,.30,smoothstep(.0010,.0085,fw));c+=ambient(N)*.04;c*=1.+flash*2.;o=vec4(fogged(c,wp),1.+moving);return;}
float ao=clamp(shut,0.,1.),occ=mix(1.,ao,.55),grz=kind==1||kind==2||kind==7||kind==11?pow(1.-max(nv,.08),2.6):2.4*pow(1.-max(nv,.5),2.6);vec3 S=kind==7?normalize(strand+vec3(1e-4)):vec3(0.),back=vec3(0.),c;float str=0.;
#ifdef FINE
if(kind==7){str=wave(vec2(atan(rp.x,rp.z+.02)*46.,rp.y*9.))-.5;alb*=1.+.44*str;}
#endif
// soft light
vec3 E=ambient(N);if(kind==1)E=mix(E,ambient(normalize(N+V*.6)),vec3(.45,.2,.12));c=alb*(1.-metal)*E*ao;
c+=glossy(N,V,alb,kind==7?.55:rough,metal)*(kind==2||kind==11?.35:kind==7?.5:1.)*ao;
vec3 out1=ambient(-V);back+=(out1*.55+E*.75)*grz*ao;
// the moon, then every lamp that can see this person
#ifdef FINE
vec3 moon=moonCol*moonHere(wp,N);
#else
vec3 moon=moonCol*(edge>1.?moonHere(wp,N):moonSeen);
#endif
for(int i=-1;i<min(lampN,LAMPS);i++){vec3 L,I;float wide=0.;if(i<0){L=moonDir;I=moon;}else{vec3 d=lampP[i].xyz-wp;float r=lampP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;float s=inversesqrt(q);L=d*s;I=lampC[i]*w*w/(q+.6)*occ;wide=min(.12*s,.4);}
float nl=dot(N,L);
if(kind==7){vec3 H=normalize(L+V),T1=normalize(S+N*(str*.5-.08)),T2=normalize(S+N*(str*.5+.14));float w=clamp(nl*.6+.4,0.,1.);c+=I*(alb*w*.35+(vec3(.030)*sheen2(T1,H,95.)+(alb*.55+.006)*sheen2(T2,H,18.))*w*(.6+.8*(str+.5)));}
else if(kind==1){vec3 w=clamp((nl+vec3(.42,.16,.08))/(1.+vec3(.42,.16,.08)),0.,1.);c+=I*alb*w*w*.3183*vec3(1.06,.98,.95);if(nl>0.){vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),F=.028+.97*pow(1.-max(dot(V,H),0.),5.);c+=I*nl*F*(.65*D_(nh,rough*rough+wide*.5)+.35*D_(nh,rough*rough*.38+wide*.5))*V_(nl,nv,rough*rough);}}
else if(kind==2||kind==11){float w=clamp((nl+.25)/1.25,0.,1.);c+=I*alb*w*w*.36;}
else{c+=brdfW(N,V,L,alb,rough,metal,wide)*I;if((kind==3||kind==4)&&nl>0.&&i<COATS){vec3 H=normalize(L+V);float F=.04+.96*pow(1.-max(dot(V,H),0.),5.),r=kind==4?.10:.17;c+=I*nl*F*D_(max(dot(N,H),0.),r*r+bend+wide*.35)*V_(nl,nv,r)*(kind==4?.8:.25);}}
back+=I*grz*max(nl*.55+.45,0.)*(.30+.70*max(-dot(V,L),0.));}
if(kind==6||kind==10){vec3 R=reflect(-V,N);float F=.05+.95*pow(1.-nv,5.);vec2 k=vec2(atan(R.x,R.z)*9.,R.y*13.),f=fract(k);float win=step(.62,hash(floor(k)))*step(.18,f.x)*step(.25,f.y)*smoothstep(.75,.1,abs(R.y-.12));c+=(ambient(R)*1.4+vec3(1.,.55,.22)*win*(.05+.5*dot(ambient(vec3(R.x,0.,R.z)),vec3(.33))))*F;}
if(kind==8)c+=vec3(.9,.95,1.)*smoothstep(.985,.997,dot(reflect(-V,N),normalize(V+vec3(.25,.75,0.))))*(dot(E,vec3(.4))+.04);
if(kind<10)c+=g.rgb*seams*(.55+.45*nv);      // figures that bring a palette of their own may glow in any kind
// frost: one cell in nine holds a crystal that lights up at its own angle
#ifdef FINE
if(kind==11){float f=smoothstep(.0036,.0010,fw)*(1.-clamp(part,0.,1.));if(f>0.){vec3 b=abs(normalize(rn));vec2 q=(b.x>b.y&&b.x>b.z?rp.zy:b.y>b.z?rp.xz:rp.xy)*260.,i=floor(q),e=fract(q)-.5;float h=hash(i),t=.5+.5*sin(h*91.+dot(V,vec3(hash(i+7.),hash(i+13.),hash(i+29.))-.5)*60.);c*=1.+14.*f*step(.89,h)*t*t*t*t*t*t*smoothstep(.45,.15,length(e));}}
#endif
c+=rim(back*(ao*ao*(1.-.85*thin)*edge),kind==2||kind==11?alb*1.6+.10:kind==1?alb*.8+.10:kind==7?alb+.03:kind==6||kind==10?vec3(.10):vec3(.22),alb);
// struck: a warm rim, and the body half again as bright, so the pose stays readable
float hit=clamp(flash*5.,0.,1.);c=c*(1.+.5*hit)+vec3(3.2,2.,1.)*pow(1.-nv,2.2)*hit;
o=vec4(max(vec3(0.),fogged(c,wp)),1.+moving);}`;
// ---- small figures: soft light, the moon, three lamps, a cold edge. No shine but on what is hard, and then a broad one
const FAR_VS = `${IN}${POSE}
out vec3 wp,n;out float shut,part;flat out int mat,kind;void main(){mat4 m=pose(B,K);vec4 w=m*vec4(P,1.);wp=w.xyz;n=mat3(m)*N;shut=A;part=float(M.y)/255.;mat=int(M.x)&15;kind=int(kinds[mat]+.5);gl_Position=vp*w;}`;
const FAR_FS = `${LIGHT}
in vec3 wp,n;in float shut,part;flat in int mat,kind;uniform vec4 pal[16];uniform vec4 glow[16];uniform vec4 state;out vec4 o;
${RIM}
void main(){vec3 N=normalize(n),V=normalize(eye-wp);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);vec4 a=pal[mat],g=glow[mat];float nv=max(dot(N,V),0.),ao=shut,e=1.-max(nv,.08),grz;vec3 E=ambient(N);
if(kind==9){o=vec4(fogged(g.rgb*state.y*(1.-part)*(.55+.45*nv)*.6*(1.+state.x*2.)+E*.04,wp),1.+state.z);return;}
vec3 alb=kind==10?mix(a.rgb,g.rgb,smoothstep(.12,.80,1.-nv)):kind==11?mix(a.rgb,g.rgb,part):a.rgb,I=moonCol*moonSeen,c,back=E*1.2*ao;float hard=kind==2||kind==1||kind==7||kind==11?0.:1.,k=mix(1.,.45,g.a);grz=hard>0.?min(e,.5):e;grz*=grz*grz*(1.+2.2*hard);
c=alb*k*E*ao+hard*glossy(N,V,alb,max(a.a,.35),g.a)*ao;
for(int i=-1;i<min(lampN,3);i++){vec3 L=moonDir;if(i>=0){vec3 d=lampP[i].xyz-wp;float r=lampP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;L=d*inversesqrt(q);I=lampC[i]*w*w/(q+.6)*mix(1.,ao,.55);}
float nl=dot(N,L),w=clamp((nl+.2)/1.2,0.,1.);c+=I*alb*k*w*w*.34;if(hard>0.&&nl>0.)c+=brdfW(N,V,L,alb,max(a.a,.4),g.a,.3)*I*.6;back+=I*max(nl*.55+.45,0.)*(.30+.70*max(-dot(V,L),0.));}
if(kind<10)c+=g.rgb*state.y*(.55+.45*nv);c+=rim(back*(grz*state.w),hard>0.?vec3(.22):alb*1.4+.08,alb);float hit=clamp(state.x*5.,0.,1.);c=c*(1.+.5*hit)+vec3(3.2,2.,1.)*pow(1.-nv,2.2)*hit;
o=vec4(max(vec3(0.),fogged(c,wp)),1.+state.z);}`;
const depthOf = pose => `layout(location=0) in vec3 P;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${pose}void main(){mat4 m=pose(B,K);gl_Position=vp*m*vec4(P,1.);}`;
// what passers-by wear and look like, for palette entries that carry a `tint` name. Linear colours
const PEOPLE = { skin: [[.56, .335, .235], [.44, .245, .155], [.33, .172, .100], [.205, .105, .062], [.115, .058, .036], [.62, .40, .29]], hair: [[.018, .012, .010], [.045, .024, .014], [.11, .058, .028], [.20, .19, .18], [.010, .009, .010]],
  top: [[.125, .165, .205], [.32, .23, .07], [.055, .10, .095], [.24, .085, .062], [.30, .28, .24], [.045, .05, .075], [.13, .15, .08]], bottom: [[.060, .058, .066], [.035, .045, .075], [.12, .10, .075], [.028, .028, .032]], shoes: [[.075, .055, .045], [.03, .03, .034], [.24, .22, .20]], accent: [[.42, .30, .12], [.10, .32, .33], [.45, .15, .11], [.36, .34, .30]] };
export async function createFigures(W, load) {
  const { G } = W, { gl } = G, FINE = '#define FINE\n#define LAMPS 10\n#define COATS 10\n', PLAIN = '#define LAMPS 4\n#define COATS 1\n', TWO = '#define TWO\n';
  // a program and where its few own numbers go. All are made while loading, none at first use
  const make = (name, vs, fs) => { const p = G.program(name, vs, fs); return { p, faded: p.u.faded?.loc ?? null }; }, big = make('figure', vsOf(POSE), FINE+FS), plain = make('figure, plain', vsOf(POSE), PLAIN+FS), thin = make('figure, fading', vsOf(POSE), PLAIN+'#define THIN\n'+FS), small = make('figure, small', TWO+FAR_VS, FAR_FS), by = [big, plain, small, small];
  const depth = G.program('figureDepth', depthOf(BONES), 'void main(){}'), shadow = G.program('figure shadow', TWO+depthOf(POSE), 'void main(){}'), loose = make('figure, loose part', vsOf(BONES), PLAIN+FS).p;      // depth: for others, with their bones in `rows`. loose: for F.part, in the same way
  const F = { most: MOST, defs: {}, meshes: {}, far: {}, Body: null, depth, stats: { draws: 0, tris: 0, skins: 0, bytes: 0, sent: 0, levels: new Int32Array(4) } };
  const attrs = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]];
  // strongest bone first, so that small figures can do with two; top: bones the mesh asks for
  const tidy = (v, stride) => { let top = 0; for (let o = 20; o < v.length; o += stride) for (let i = 0; i < 4; i++) { let k = i; for (let j = i+1; j < 4; j++) if (v[o+4+j] > v[o+4+k]) k = j; const w = v[o+4+k], b = v[o+k]; if (k !== i) { v[o+4+k] = v[o+4+i]; v[o+k] = v[o+i]; v[o+4+i] = w; v[o+i] = b; } if (w && b >= top) top = b+1; } return top; };
  const points = vb => { gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [l, n, t, norm, off, int] of attrs) { gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, n, t, 28, off) : gl.vertexAttribPointer(l, n, t, norm, 28, off); } };
  // lod: [first index, count] of each level, over the same points. draw(level)
  const mesh = F.mesh = (b, lod = null) => { if (b.stride !== 28) return G.mesh(b.verts, b.index, b.stride, attrs); const top = tidy(b.verts, 28), vb = gl.createBuffer(), side = (index, vao = gl.createVertexArray()) => { gl.bindVertexArray(vao); points(vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null); return vao; };
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, b.verts, gl.STATIC_DRAW); const type = i => i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, count = b.index.length, full = lod?.at.every(q => q[1]) ? null : side(b.index), t0 = type(b.index), rough = lod && side(lod.index), t1 = lod && type(lod.index), one = lod?.index.BYTES_PER_ELEMENT;
    const m = { count, top, lod: !!lod, tris: [0, 1, 2, 3].map(l => (lod?.at[l][1] || count)/3), draw(l = 0) { const q = lod && lod.at[l]; if (q && q[1]) { gl.bindVertexArray(rough); gl.drawElements(gl.TRIANGLES, q[1], t1, q[0]*one); } else { gl.bindVertexArray(full); gl.drawElements(gl.TRIANGLES, count, t0, 0); } } }; return m; };
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h^s.charCodeAt(i), 16777619); return h >>> 0; };
  const lods = new Map(); try { const b = await load.bytes('./assets/cast/lod.bin', 507466), u = new Uint32Array(b, 0, 2), wide = u[1] > 65535, n = u[1]&65535, h = new Uint32Array(b, 8, n*10), all = wide ? new Uint32Array(b, 8+n*40) : new Uint16Array(b, 8+n*40); if (u[0] !== 0x444f4c31) throw new Error('not a list of levels');
    for (let i = 0; i < n; i++) { const q = h.subarray(i*10, i*10+10), first = q[2], last = q[8]+q[9]; lods.set(q[0], { points: q[1], index: all.slice(first, last), at: [0, 1, 2, 3].map(k => [q[2+k*2]-first, q[3+k*2]]) }); } } catch (e) { console.warn('figures have one level only:', e.message); }
  const levelsOf = (id, b) => { const l = lods.get(hash(id)); return l && l.points === b.verts.length/28 ? l : null; };      // a mesh that has been changed since does without, until tools/lod.mjs has run again
  try { const cast = await load.json('./assets/cast/cast.json'), mod = await import('../body.js'); F.Body = mod.Body; const all = cast.people ?? cast.cast; for (const id in all) { F.defs[id] = { ...cast, ...all[id], id }; if (!all[id].file) continue; try { const b = await load.bin(`./assets/cast/${all[id].file}`, all[id].bytes ?? 1e6); F.meshes[id] = mesh(b, levelsOf(id, b)); } catch (e) { console.warn(`${id} has no mesh and will not be seen:`, e.message); } const far = all[id].far, name = far?.mesh ?? far?.file; if (name) try { F.far[id] = mesh(await load.bin(`./assets/cast/${name}`, far.size ?? far.bytes ?? 1e5)); } catch (e) { console.warn(`${id} has no far mesh:`, e.message); } } } catch (e) { console.warn('cast assets not ready, using stand-ins:', e.message); }
  const capsule = (() => { const v = [], ix = [], R = 12, S = 16; for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const a = i/R*Math.PI, b = j/S*Math.PI*2, y = Math.cos(a), r = Math.sin(a); v.push([r*Math.cos(b)*.3, (y > 0 ? 1.42 : .3)+y*.3, r*Math.sin(b)*.3, r*Math.cos(b), y, r*Math.sin(b), Math.abs(b-Math.PI/2) < .5 && i > 1 && i < 5 ? 1 : 0]); if (i < R && j < S) { const k = i*(S+1)+j; ix.push(k, k+1, k+S+1, k+1, k+S+2, k+S+1); } }
    const buf = new ArrayBuffer(v.length*28), d = new DataView(buf); v.forEach((q, i) => { const o = i*28; for (let k = 0; k < 3; k++) { d.setFloat32(o+k*4, q[k], true); d.setInt8(o+12+k, q[3+k]*127); } d.setUint8(o+15, 255); d.setUint8(o+16, q[6]); d.setUint8(o+24, 255); }); return mesh({ verts: new Uint8Array(buf), index: new Uint32Array(ix), stride: 28 }); })();
  const standIn = { hero: [[.80, .77, .70, .5], [1.6, .55, .12]], choir: [[.62, .20, .16, .8], [.1, .9, 1.1]], civ: [[.16, .20, .26, .9], [0, 0, 0]] };
  // ---- skin matrices: once per actor and picture, kept on the actor with last picture's, so we know who moves fast
  const place = m4.id(), spot = (S, J, i, o, at) => { const m = i*16, x = J[i*3], y = J[i*3+1], z = J[i*3+2]; for (let k = 0; k < 3; k++) o[at+k] = S[m+k]*x+S[m+4+k]*y+S[m+8+k]*z+S[m+12+k]; }, q0 = new Float32Array(3), q1 = new Float32Array(3), KEY = ['head', 'chest', 'hips', 'handL', 'handR', 'footL', 'footR'], GROUNDED = ['footL', 'footR', 'toeL', 'toeR', 'shinL', 'shinR', 'hips'], SIZE = [.12, .12, .085, .085, .10, .10, .23];
  // a machine has joints but none of ours by name, and a thing on a table has none at all: never count on hips and feet without asking
  const human = b => !!b?.J && b.index?.hips !== undefined, some = (b, most) => { const n = Math.min(MOST, b.J.length/3 | 0), k = Math.min(n, most); return Array.from({ length: k }, (_, i) => Math.floor(i*n/k)); };
  const keyBones = b => human(b) ? KEY.map(n => b.index[n]).filter(i => i !== undefined) : some(b, 10), groundBones = b => human(b) ? GROUNDED.map(q => b.index[q] ?? b.index.hips) : some(b, 7);
  // Everything from here on runs for every figure in every picture and makes nothing that has to be collected again. A decimal number given to a function or returned by one can become an
  // object, so points, sizes and speeds stay in locals and in fixed arrays: a.swift is a fixed array, and Math.sqrt is used because Math.hypot always makes some.
  // A small function written inside another one that uses its variables costs an object too, every time the outer one runs, so the rare work (keyBones, groundBones, dress) stands on its own
  // a.swift: how fast, level in the picture (-1 unknown), row of its bones, the picture that row belongs to
  const ready = a => { a.skin = new Float32Array(MOST*16); a.skin0 = new Float32Array(MOST*16); a.swift = new Float64Array([0, -1, 0, -1]); a.skinAt = -1; a.skinFrame = -9; return a.swift; };
  F.matrices = a => {
    const now = W.post?.frames ?? 0, frame = W.frame; if (!a.skin) ready(a); let S = a.skin; if (a.skinAt === now && a.skinFrame === frame) return S;
    S = a.skin0; a.skin0 = a.skin; a.skin = S; const near = frame-a.skinFrame < 3; a.skinAt = now; a.skinFrame = frame; const p = a.p, yaw = a.yaw, s = Math.sin(yaw), c = Math.cos(yaw), k = a.scale ?? 1; place[0] = place[10] = c*k; place[2] = -s*k; place[8] = s*k; place[5] = k; place[12] = p[0]; place[13] = p[1]; place[14] = p[2];
    const b = a.body, T = a.skin0; if (b) b.write(place, S); else S.set(place, 0); F.stats.skins++;
    // the furthest any joint has gone since the last picture, in metres
    let far = near ? 0 : 1; if (near && b?.J) { const ids = b.keyBones ??= keyBones(b); for (let j = 0; j < ids.length; j++) { spot(S, b.J, ids[j], q0, 0); spot(T, b.J, ids[j], q1, 0); const x = q0[0]-q1[0], y = q0[1]-q1[1], z = q0[2]-q1[2], q = x*x+y*y+z*z; if (q > far) far = q; } far = Math.sqrt(far); } else if (near) { const x = S[12]-T[12], y = S[13]-T[13], z = S[14]-T[14]; far = Math.sqrt(x*x+y*y+z*z); } a.swift[0] = far; return S; };
  F.palette = a => { if (!a.pal) return dress(a); a.kinds ??= new Float32Array(16); return a; };
  const dress = a => { const def = a.body && F.defs[a.figure]; a.pal = new Float32Array(64); a.glow = new Float32Array(64); a.kinds = new Float32Array(16); const set = (i, c, r, m, e, k = 0) => { a.pal.set([...c, r], i*4); a.glow.set([...e, m], i*4); a.kinds[i] = k; };
    if (def) { let h = hash(a.id ?? 0); def.palette.forEach((p, i) => { let c = p.color; const T = PEOPLE[p.tint]; if (T) { c = T[h%T.length]; h = Math.imul(h^h >>> 13, 0x5bd1e995) >>> 0; } set(i, c, p.rough, p.metal ?? 0, p.emit ?? [0, 0, 0], kindOf(p)); }); } else { const s = standIn[a.team] ?? standIn.civ; set(0, s[0].slice(0, 3), s[0][3], 0, [0, 0, 0]); set(1, [.05, .05, .05], .5, 0, s[1], s[1][0]+s[1][1] > 0 ? 9 : 0); } return a; };
  F.meshOf = a => a.body ? F.meshes[a.figure] : capsule;
  // the six sides of what the camera sees, worked out once a picture. seen(a): can any of it be in there? mid[0] is how high its middle is
  const sides = new Float64Array(30), mid = new Float64Array(1);
  const look = m => { for (let i = 0; i < 6; i++) { const k = i >> 1, s = i&1 ? -1 : 1, o = i*5, a = m[3]+s*m[k], b = m[7]+s*m[4+k], c = m[11]+s*m[8+k]; sides[o] = a; sides[o+1] = b; sides[o+2] = c; sides[o+3] = m[15]+s*m[12+k]; sides[o+4] = Math.sqrt(a*a+b*b+c*c); } };
  const seen = a => { const p = a.p, x = p[0], y = mid[0], z = p[2], r = Math.max(2.2, (a.r ?? 0)*4, (a.h ?? 0)*.9); for (let o = 0; o < 30; o += 5) if (sides[o]*x+sides[o+1]*y+sides[o+2]*z+sides[o+3] < -r*sides[o+4]) return false; return true; };
  // ---- the people nearest the camera press a soft shadow into the ground, see SHADE in engine/post.js
  const crowd = { n: 0, data: new Float32Array(CROWD*SPOTS*4) }, who = new Array(CROWD).fill(null), how = new Float32Array(CROWD); W.post.crowd = crowd; W.post.link?.(W);
  const gather = () => { let n = 0; for (let i = 0; i < shown; i++) { const a = list[i], d = dist[i]; if (d > 55 || n === CROWD && d >= how[CROWD-1]) continue; let j = n < CROWD ? n++ : CROWD-1; while (j > 0 && how[j-1] > d) { how[j] = how[j-1]; who[j] = who[j-1]; j--; } how[j] = d; who[j] = a; }
    const D = crowd.data; crowd.n = n; for (let i = 0; i < n; i++) { const a = who[i], o = i*SPOTS*4, S = F.matrices(a), b = a.body?.J ? a.body : null, man = human(b), ids = b ? b.groundBones ??= groundBones(b) : null, big = Math.min(.3, (a.r ?? .3)*.4); D[o] = a.p[0]; D[o+1] = a.p[1]+.35; D[o+2] = a.p[2]; D[o+3] = 1; for (let j = 0; j < 7; j++) { const t = o+4+j*4; if (b && ids.length) spot(S, b.J, ids[j%ids.length], D, t); else { D[t] = a.p[0]; D[t+1] = a.p[1]+(a.body ? .06 : .15+j*.1); D[t+2] = a.p[2]; } D[t+3] = b && !man ? big : (b || !a.body ? SIZE[j] : big*.6)*(a.scale ?? 1); } } };
  // ---- bones on their way: one row for everybody who is seen or throws a shadow in this picture. Two textures in turn, so that nobody waits for the last picture
  const data = new Float32Array(ROW*4*SLOTS), tables = [0, 1].map(() => G.tex(ROW, SLOTS, { internal: gl.RGBA32F, format: gl.RGBA, type: gl.FLOAT, filter: gl.NEAREST })); let turn = 0, pic = 0, picAt = -1, picFrame = -1, used = 0, sent = 0, wide = 0;
  const picture = () => { const now = W.post?.frames ?? 0; if (now === picAt && W.frame === picFrame) return; picAt = now; picFrame = W.frame; pic++; turn ^= 1; used = sent = wide = 0; fresh = false; F.stats.bytes = F.stats.sent = 0; };
  const slot = a => { const w = a.swift ?? ready(a); if (w[3] === pic || used === SLOTS) return; const S = F.matrices(a), n = F.meshOf(a)?.top ?? MOST, k = used++; w[2] = k; w[3] = pic; if (n*3 > wide) wide = n*3; for (let i = 0, o = k*ROW*4, s = 0; i < n; i++, o += 12, s += 16) for (let r = 0; r < 3; r++) { const q = o+r*4; data[q] = S[s+r]; data[q+1] = S[s+4+r]; data[q+2] = S[s+8+r]; data[q+3] = S[s+12+r]; } };
  const flush = () => { if (used === sent) return; const n = used-sent; gl.bindTexture(gl.TEXTURE_2D, tables[turn].tex); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, ROW); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, sent, wide, n, gl.RGBA, gl.FLOAT, data, sent*ROW*4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); F.stats.bytes += wide*n*16; F.stats.sent++; sent = used; };
  // how tall somebody is in the picture, in pixels, and the level for it. It changes only when the size is a tenth beyond the mark, so nobody flickers between two
  // meter: height in pixels of one metre at one metre, how tall. Numbers go through it instead of being handed over, see F.matrices
  const meter = new Float64Array(2), size = () => { meter[0] = .5*(W.post?.scene?.h ?? G.canvas.height)/Math.tan((W.cam.fov ?? 1)/2); }, step = () => { const t = meter[1]; return t > TALL[0] ? 0 : t > TALL[1] ? 1 : t > TALL[2] ? 2 : 3; };
  const pick = (a, l) => { const m = F.meshOf(a); return l > 1 && a.body && !m?.lod && F.far[a.figure] || m; };
  // everybody the camera sees, gone through once a picture: who, how far, which level (9: not drawn here, but they press a shadow into the ground)
  const list = new Array(SLOTS).fill(null), dist = new Float64Array(SLOTS), level = new Uint8Array(SLOTS); let shown = 0, fresh = false;
  const collect = (vp, actors) => { size(); look(vp); shown = 0; const e = W.cam.p; for (let i = 0; i < actors.length && shown < SLOTS; i++) { const a = actors[i]; if (a.hidden) continue; const p = a.p, h = a.h ?? 1.8; mid[0] = p[1]+h*.5; if (!seen(a)) continue;
    const w = a.swift ?? ready(a), x = p[0]-e[0], y = p[1]+1-e[1], z = p[2]-e[2], d = Math.max(.5, Math.sqrt(x*x+y*y+z*z)), t = (h < 1.7 ? 1.7 : h)*meter[0]/d, was = w[1]; meter[1] = t; let l = step(); if (was >= 0 && l !== was) { meter[1] = l < was ? t/1.1 : t*1.1; const q = step(); l = l < was ? Math.min(q, was) : Math.max(q, was); } w[1] = l;
    const m = pick(a, l); if (m && m.count && !(a.faded > .98)) { slot(a); if (w[3] !== pic) l = 9; } else l = 9; list[shown] = a; dist[shown] = d; level[shown++] = l; } };
  const own = { vp: null, bones: null, row: 0, pal: null, glow: null, kinds: null, state: new Float32Array(4) }, focus = [0, 0, 0], cast = { vp: null, bones: null, row: 0 }, silent = { vp: null, rows: null }, fade = new Float32Array(1);
  F.draw = (vp, actors) => {
    picture(); if (!fresh || vp !== W.cam.vp) collect(vp, actors); fresh = false; gather(); flush(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); own.vp = vp; own.bones = tables[turn]; const t = F.stats; t.draws = t.tris = 0; t.levels.fill(0);
    for (let i = 0; i < shown; i++) { const l = level[i]; if (l > 3) continue; const a = list[i], m = pick(a, l), p = a.p, s = own.state, k = a.swift[0]*meter[0]/dist[i], fd = a.faded ?? 0, thinning = fd > .02, P = thinning ? thin : by[l]; F.palette(a); own.row = a.swift[2] | 0; own.pal = a.pal; own.glow = a.glow; own.kinds = a.kinds;
      s[0] = a.flash ?? 0; s[1] = a.seams ?? 1; s[2] = k < .35 ? 0 : (FAST-1)*Math.min(1, (k-.35)/.9); s[3] = a === W.hero ? 1.7 : .8; focus[0] = p[0]; focus[1] = p[1]+1; focus[2] = p[2];
      G.use(P.p, W.light.uniforms(focus)); G.set(P.p, own); if (thinning) { fade[0] = fd; gl.uniform1fv(P.faded, fade); } m.draw(l); t.draws++; t.tris += m.tris ? m.tris[l] : m.count/3; t.levels[l]++; } };
  F.part = (vp, mesh, skin, a, glow = 1) => { F.palette(a); own.vp = vp; own.pal = a.pal; own.glow = a.glow; own.kinds = a.kinds; const s = own.state; s[0] = s[2] = 0; s[1] = glow; s[3] = .8; focus[0] = skin[12]; focus[1] = skin[13]; focus[2] = skin[14];
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); G.use(loose, W.light.uniforms(focus)); silent.vp = vp; silent.rows = rows(skin); G.set(loose, silent); G.set(loose, own); mesh.draw(); };
  // shadow maps: level 2, or 3 for who is that small in the picture. Called before F.draw, so it also makes room for everybody the camera sees: that is why one trip is enough
  F.drawDepth = (vp, actors) => {
    picture(); for (let i = 0; i < actors.length; i++) { const a = actors[i]; if (a.hidden) continue; const m = pick(a, 3); if (m && m.count) slot(a); }
    collect(W.cam.vp, W.actors); fresh = true; flush();
    cast.vp = silent.vp = vp; cast.bones = tables[turn]; for (let i = 0; i < actors.length; i++) { const a = actors[i]; if (a.hidden) continue; const m = pick(a, 3); if (!m) continue; if (!m.count) { silent.rows = rows(F.matrices(a)); G.use(depth, silent); m.draw(); } else if (a.swift[3] === pic) { cast.row = a.swift[2] | 0; G.use(shadow, cast); m.draw(a.swift[1] === 3 ? 3 : 2); } } };
  return F;
}
