// Draws everybody in the street, whatever they wear and carry, in one instanced call.
// Every mesh (a coat, a hat, a stool) is cut into pieces of 24 triangles that live in one texture. An instance is a piece and the row of the person it belongs to;
// the row holds that person's bones in body space, colours and light; R.roots says where the body is. So any mix of people and things costs two draws: the few who are close, and everybody else.
// Rows 0 to LIVE-1 are written and sent again every frame. The rows above belong to somebody for as long as they are far off: a sixth of them is written each frame, so far people move their limbs ten times a second, but go forward every frame.
//   R.mesh(verts, index, [v0, vn, i0, in], { mat, bone }) -> piece list      before R.build(). Vertices as in assets/cast (28 bytes)
//   R.begin(); R.add(row, pieces, close); R.shade(..); R.glow(..); R.send(live, from, count); R.draw(vp); R.drawGlow(vp, right, up)
//   R.rows   Float32Array, STRIDE numbers per row: 24 bones as 3 rows of a matrix, 16 colours, then light. See the constants below. R.roots: 8 per row: x, y, z, how much of them shows (0 to 1), cos and sin of yaw times size, size
import { LIGHT } from '../render/light.js';
export const LIVE = 160, TURNS = 6, BLOCK = 36, ROWS = LIVE+TURNS*BLOCK, COLS = 96, STRIDE = COLS*4, COLOUR = 72*4, SKY = 88*4, LAMP = 89*4, LEAN = 90*4, MISC = 91*4, SPOT = 92*4;      // offsets in a row, in numbers
export const GLOW = { HALO: 0, BEAM: 1, POOL: 2, STEAM: 3, FLAME: 4 }, FIXED = { dark: 16, wood: 17, steel: 18, paper: 19, brass: 20, rubber: 21, screen: 22, ember: 23, green: 24, clay: 25 };
const T = 24, V = T*3, GW = 2048, MOST = 2048, MOSTF = 6144, MOSTC = 512, MOSTS = 192, MOSTG = 160;
const SKIN_VS = `layout(location=0) in uint it;uniform highp usampler2D geo;uniform highp sampler2D rows,roots;uniform mat4 vp;
float s8(uint u){return float(int(u<<24)>>24);}
void bone(uint b,float w,int r,inout vec4 a,inout vec4 c,inout vec4 d){int x=int(b)*3;a+=w*texelFetch(rows,ivec2(x,r),0);c+=w*texelFetch(rows,ivec2(x+1,r),0);d+=w*texelFetch(rows,ivec2(x+2,r),0);}
void skin(out uvec4 g,out int r,out vec3 p,out vec4 a,out vec4 c,out vec4 d,out vec4 r0,out vec4 r1){r=int(it&511u);r0=texelFetch(roots,ivec2(0,r),0);r1=texelFetch(roots,ivec2(1,r),0);int i=int(it>>9)*${V}+gl_VertexID;g=texelFetch(geo,ivec2(i&${GW-1},i>>11),0);
p=vec3(float(g.x&65535u),float(g.x>>16),float(g.y&65535u))/16000.-vec3(2.048,1.5,2.048);float w1=float(g.z>>24)/255.,w2=float((g.w>>16)&255u)/255.;a=c=d=vec4(0.);
bone(g.w&31u,1.-w1-w2,r,a,c,d);if(w1>0.)bone((g.w>>5)&31u,w1,r,a,c,d);if(w2>0.)bone((g.w>>10)&31u,w2,r,a,c,d);}
vec3 spot(vec3 p,vec4 a,vec4 c,vec4 d,vec4 r0,vec4 r1){vec4 q=vec4(p,1.);vec3 b=vec3(dot(a,q),dot(c,q),dot(d,q));return r0.xyz+vec3(r1.x*b.x+r1.y*b.z,r1.z*b.y,r1.x*b.z-r1.y*b.x);}`;
const COLOURS = `const vec3 FIX[10]=vec3[10](vec3(.013,.013,.016),vec3(.150,.082,.042),vec3(.46,.47,.48),vec3(.50,.45,.35),vec3(.52,.35,.14),vec3(.020,.020,.022),vec3(.62,.82,1.),vec3(1.,.46,.13),vec3(.070,.165,.045),vec3(.150,.225,.235));
vec4 tint(int mat,int row){return mat<16?texelFetch(rows,ivec2(72+mat,row),0):vec4(FIX[clamp(mat-16,0,9)],0.);}
vec3 lean(uvec4 g,vec4 a,vec4 c,vec4 d,vec4 r1){vec3 m=vec3(s8(g.y>>16),s8(g.y>>24),s8(g.z)),b=vec3(dot(a.xyz,m),dot(c.xyz,m),dot(d.xyz,m));return vec3(r1.x*b.x+r1.y*b.z,r1.z*b.y,r1.x*b.z-r1.y*b.x);}
// far people arrive and leave a few triangles at a time
bool gone(float show){return show<1.&&fract(sin(float(gl_VertexID/3)*12.99+float(it>>9)*7.3)*4375.5)>show;}`;
const VS = `${SKIN_VS}
out vec3 wp,n,rp;out float ao;flat out int mat,row;flat out vec4 col;
${COLOURS}
void main(){uvec4 g;vec3 p;vec4 a,c,d,r0,r1;skin(g,row,p,a,c,d,r0,r1);mat=int((g.z>>16)&255u);ao=float((g.z>>8)&255u)/255.;rp=p;wp=spot(p,a,c,d,r0,r1);n=lean(g,a,c,d,r1);col=tint(mat,row);if(gone(r0.w))wp=vec3(0.,-999.,0.);gl_Position=vp*vec4(wp,1.);}`;
// how somebody takes the light, for both shaders below, so that nothing changes when a person goes from one to the other
const LIT = `
vec3 lit(vec3 wp,vec3 N,vec3 V,vec3 rp,vec3 alb,float glowing,int mat,int row,float ao){
vec4 sk=texelFetch(rows,ivec2(88,row),0),lm=texelFetch(rows,ivec2(89,row),0),ms=texelFetch(rows,ivec2(91,row),0);lm.rgb*=dayK.y;vec3 ld=texelFetch(rows,ivec2(90,row),0).xyz;
float rough=.82,metal=0.,sss=0.,thin=0.;bool cloth=mat==2||mat==3||mat==4||mat==6||mat==14||mat==15;
if(mat==22)return alb*ms.z*(.5+.5*max(dot(N,V),.02));if(mat==23)return alb*(2.2+.9*sin(time*9.+rp.x*31.+ms.x*40.)*sin(time*5.3+rp.z*27.));
if(cloth);else if(mat==0||mat==9){rough=mat==9?.38:.50;sss=1.;alb=mix(vec3(dot(alb,vec3(.34,.56,.10))),alb,.80);}
else if(mat==1)rough=.46;else if(mat==5||mat==13)rough=.42;else if(mat==7||mat==8)rough=.10;else if(mat==10||mat==18){rough=.34;metal=.8;}else if(mat==20){rough=.36;metal=.85;}else if(mat==11){rough=.34;thin=.5;}else if(mat==12)rough=.3;
else if(mat==16||mat==21)rough=.40;else if(mat==17)rough=.66;else if(mat==19){rough=.8;thin=.25;}else if(mat==25)rough=.24;
float up=max(N.y,0.),soak=ms.y*(cloth?1.:.7);alb*=1.-.34*soak*(cloth?.45+.55*up:up);rough=mix(rough,.20,soak*smoothstep(.1,.9,up)*(cloth?.72:.9));
float k=lm.w,j=length(ld),nv=max(dot(N,V),.02);vec3 R=reflect(-V,N),f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*pow(1.-nv,5.)*(1.-rough*.7),c;
#define SOFT(m) (SKYGAIN*sk.rgb*((1.-k)*.25+k*(.5+.5*(m).y)*(.5+.5*(m).y)*.9)+lm.rgb*((1.-j)*.25+j*max(dot(m,ld)/max(j,1e-3)*.86+.14,0.)))
vec3 s=SOFT(N);if(sss>0.)s=mix(s,SOFT(normalize(N+vec3(0.,.35,0.)))*vec3(1.12,.98,.92),.5);if(dayK.x>0.)s+=dayB*clamp(dot(sk.rgb,vec3(3.3)),0.,1.)*(.62-.38*N.y);c=(alb*(1.-metal*.8)*s+SOFT(R)*F*(1.-.5*rough)*1.3)*ao;
float ml=max(dot(N,moonDir),0.);if(ml>0.){float seen=dayK.x>0.?sunSeen(wp,N):moonAt.w>0.?mix(sk.a,moonlit(wp,N),moonNear(wp)):sk.a;c+=brdf(N,V,moonDir,alb,rough,metal)*moonCol*seen*(.4+.6*ao);}
for(int i=0;i<2;i++){vec4 P=texelFetch(rows,ivec2(92+i*2,row),0);if(P.w<=0.)continue;vec3 C=texelFetch(rows,ivec2(93+i*2,row),0).rgb,d=P.xyz-wp;float q=dot(d,d),r=P.w,f=clamp(1.-q*q/(r*r*r*r),0.,1.);if(f<=0.)continue;float e=inversesqrt(q);vec3 l=d*e;f=f*f/(q+.6);
 vec3 b=brdfW(N,V,l,alb,rough,metal,min(.12*e,.4));if(sss>0.)b+=alb/3.1416*vec3(.48,.21,.14)*max(0.,.35-abs(dot(N,l)-.05))*1.1;b+=alb/3.1416*thin*max(-dot(N,l),0.);if(mat==12)b+=vec3(.9)*pow(max(dot(V,l),0.),6.);c+=b*C*dayK.y*f*(.45+.55*ao);}
return c;}
`;
// stripes and checks on a top or a skirt: what the colour is multiplied with
const PATTERN = `float pattern(int pat,vec3 q){float w=fwidth(q.y)*60.;if(pat==1)return mix(1.-.62*step(.5,fract(q.y*13.)),.69,smoothstep(.4,1.4,w));if(pat==2){float a=step(.5,fract(q.y*15.)),b=step(.5,fract((abs(q.z)>abs(q.x)*.9?q.x:q.z)*15.));return mix(1.-.34*a-.34*b,.66,smoothstep(.4,1.4,w));}return pat==3?(q.y>1.235?1.9:.8):1.;}
float pin(int pat,vec3 q){return pat==4?.10*step(.90,fract(q.x*34.))*(1.-smoothstep(.3,.9,fwidth(q.y)*60.)):0.;}`;
// the few who are close: light at every pixel, and the weave of the cloth
const FS = `${LIGHT}
in vec3 wp,n,rp;in float ao;flat in int mat,row;flat in vec4 col;uniform highp sampler2D rows;out vec4 o;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float nz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
${LIT}${PATTERN}
void main(){vec3 N=normalize(n),V=eye-wp;float dist=length(V),nearby=1.-smoothstep(5.,10.,dist);V/=dist;if(!gl_FrontFacing)N=-N;vec3 alb=col.rgb;
if(mat==2||mat==4){int pat=int(col.a+.5);if(pat>0)alb=alb*pattern(pat,rp)+pin(pat,rp);}
if(nearby>0.){if(mat==2||mat==3||mat==4||mat==6||mat==14||mat==15){float a=nz(rp*24.),b=nz(rp*260.);alb*=mix(1.,.84+.18*a+.16*b,nearby);N=normalize(N+(vec3(b,a,a+b-.5)-.5)*.09*nearby);}else if(mat==1)alb*=mix(1.,.75+.5*nz(vec3(rp.x*170.,rp.y*26.,rp.z*170.)),nearby);else if(mat==17)alb*=mix(.93,.62+.62*nz(rp*vec3(60.,9.,60.)),nearby);}else if(mat==17)alb*=.93;
o=vec4(fogged(lit(wp,N,V,rp,alb,0.,mat,row,ao),wp),1.);}`;
// everybody else, most of the street: light at the corners, so that a pixel costs next to nothing
const FAR_VS = `${LIGHT}${SKIN_VS}
out vec3 c,q;flat out int pat;
${COLOURS}${LIT}
void main(){uvec4 g;int row;vec3 p;vec4 a,b,d,r0,r1;skin(g,row,p,a,b,d,r0,r1);if(gone(r0.w)){gl_Position=vec4(0.,0.,-9.,1.);c=q=vec3(0.);pat=0;return;}
vec3 w=spot(p,a,b,d,r0,r1);int mat=int((g.z>>16)&255u);vec4 col=tint(mat,row);if(mat==17)col.rgb*=.93;pat=mat==2||mat==4?int(col.a+.5):0;q=p;
c=fogged(lit(w,normalize(lean(g,a,b,d,r1)),normalize(eye-w),p,col.rgb,0.,mat,row,float((g.z>>8)&255u)/255.),w);gl_Position=vp*vec4(w,1.);}`;
const FAR_FS = `in vec3 c,q;flat in int pat;out vec4 o;${PATTERN}
void main(){o=vec4(pat>0?c*pattern(pat,q)*(1.+pin(pat,q)*4.):c,1.);}`;
const DEPTH = `${SKIN_VS}
void main(){uvec4 g;int r;vec3 p;vec4 a,c,d,r0,r1;skin(g,r,p,a,c,d,r0,r1);gl_Position=vp*vec4(spot(p,a,c,d,r0,r1),1.);}`;
// the soft dark patch where somebody stands: a.xyz, strength; b: half axis along the ground (x, z), half width
const SVS = `layout(location=0) in vec4 a;layout(location=1) in vec3 b;uniform mat4 vp;out vec2 q;out vec3 wp;flat out float k;void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;k=a.w;float l=length(b.xy)+1e-4;vec2 s=vec2(-b.y,b.x)/l*b.z;wp=a.xyz+vec3(b.x*q.x+s.x*q.y,0.,b.y*q.x+s.y*q.y);gl_Position=vp*vec4(wp,1.);}`;
const SFS = `in vec2 q;in vec3 wp;flat in float k;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;float d=1.-k*(.62*(1.-r)*(1.-r)+.38*(1.-smoothstep(0.,.42,r)));o=vec4(d,d,d,1.);}`;
// light in the air. a: from, size. b: to, kind. c: colour, a number
const GVS = `layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 c;uniform mat4 vp;uniform vec3 eye,right,top;out vec2 q;out vec3 wp;flat out vec4 k;flat out int kind;
void main(){vec2 s=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));q=s*2.-1.;k=c;kind=int(b.w+.5);vec3 p;
if(kind==0||kind==3){p=a.xyz+(right*q.x+top*q.y)*a.w;vec3 e=eye-a.xyz;p+=normalize(e)*min(a.w*.4,.2);}
else if(kind==1){vec3 e=mix(a.xyz,b.xyz,s.x),d=normalize(b.xyz-a.xyz);p=e+normalize(cross(d,eye-e)+1e-5)*q.y*mix(.03,a.w,s.x);}
else if(kind==2)p=a.xyz+vec3(q.x,0.,q.y)*a.w;else p=a.xyz+right*q.x*a.w+vec3(0.,1.,0.)*(s.y*a.w*2.6);
wp=p;gl_Position=vp*vec4(p,1.);}`;
const GFS = `${LIGHT}
in vec2 q;in vec3 wp;flat in vec4 k;flat in int kind;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
void main(){float r=length(q),v=0.,a=0.;vec3 c=k.rgb*(kind==3?1.+dayK.x*4.:mix(.05,1.,dayK.y));
if(kind==0){if(r>1.)discard;v=pow(1.-r,3.)*.5+exp(-r*r*50.)*1.6;}else if(kind==1){float x=q.x*.5+.5;v=pow(1.-abs(q.y),1.6)*pow(1.-x,1.5);}else if(kind==2){if(r>1.)discard;v=pow(1.-r*r,2.);}
else if(kind==3){if(r>1.)discard;float f=nz(q*1.7+vec2(k.a*9.,-k.a*3.))*.65+nz(q*4.1+k.a*17.)*.35;v=(1.-smoothstep(.15,1.,r))*smoothstep(.25,.75,f)*sin(clamp(k.a,0.,1.)*3.1416);a=v*.35;}
else{float y=q.y*.5+.5,f=nz(vec2(q.x*2.2,y*2.4-time*3.4)+k.a*13.)*.7+nz(vec2(q.x*5.,y*5.-time*5.)+k.a*7.)*.3,e=1.-smoothstep(.0,.55-.42*y,abs(q.x)+(f-.5)*.5*y);v=e*(1.-smoothstep(.35,1.,y+(1.-f)*.45));c=mix(c*vec3(1.,.45,.2),c,smoothstep(.3,.95,v))*2.;}
float g=fogClear(wp);o=vec4(c*v*g,a*g);}`;

export function createDraw(W) {
  const { G } = W, { gl } = G, stats = { draws: 0, tris: 0, pieces: 0, glows: 0, bytes: 0, over: 0, sent: 0 }, R = { stats, rows: new Float32Array(ROWS*STRIDE), roots: new Float32Array(ROWS*8) }, U = 14, Q = 15, Z = 13;
  const prog = G.program('folk', VS, FS), many = G.program('folk far', FAR_VS, FAR_FS), depth = G.program('folk depth', DEPTH, 'void main(){}'), blob = G.program('folk shade', SVS, SFS), air = G.program('folk glow', GVS, GFS);
  // these two samplers sit on units of their own, because an integer texture may not share a unit with an ordinary one
  const wire = P => { G.use(P); gl.uniform1i(gl.getUniformLocation(P.p, 'geo'), U); gl.uniform1i(gl.getUniformLocation(P.p, 'rows'), Q); gl.uniform1i(gl.getUniformLocation(P.p, 'roots'), Z); }; for (const P of [prog, many, depth]) for (const k of ['geo', 'rows', 'roots']) delete P.u[k];
  // ---- the pieces
  let texels = [], n = 0, geo = null;
  R.mesh = (verts, index, [v0, , i0, ni], { mat = null, bone = null } = {}) => {
    const count = Math.ceil(ni/V), out = new Uint32Array(count*V*4), d = new DataView(verts.buffer, verts.byteOffset, verts.byteLength), q = x => Math.max(0, Math.min(65535, Math.round(x*16000))), w = [0, 0, 0, 0], b = [0, 0, 0, 0];
    for (let i = 0; i < count*V; i++) {
      const o = (v0+index[i0+Math.min(i, ni-1)])*28, t = i*4, m = d.getUint8(o+16); for (let c = 0; c < 4; c++) { b[c] = d.getUint8(o+20+c); w[c] = d.getUint8(o+24+c); }
      let x = 0; for (let c = 1; c < 4; c++) if (w[c] > w[x]) x = c; let y = -1; for (let c = 0; c < 4; c++) if (c !== x && (y < 0 || w[c] > w[y])) y = c; let z = -1; for (let c = 0; c < 4; c++) if (c !== x && c !== y && (z < 0 || w[c] > w[z])) z = c;
      const sum = w[x]+w[y]+w[z] || 1, w1 = Math.round(w[y]/sum*255), w2 = Math.round(w[z]/sum*255), B = c => bone ? bone[b[c]] : b[c];
      out[t] = q(d.getFloat32(o, true)+2.048) | q(d.getFloat32(o+4, true)+1.5) << 16; out[t+1] = q(d.getFloat32(o+8, true)+2.048) | d.getUint8(o+12) << 16 | d.getUint8(o+13) << 24; out[t+2] = d.getUint8(o+14) | d.getUint8(o+15) << 8 | (mat ? mat[m] : m) << 16 | w1 << 24; out[t+3] = B(x) | (w1 ? B(y) : 0) << 5 | (w2 ? B(z) : 0) << 10 | w2 << 16;
    }
    const first = n; n += count; texels.push(out); return { first, count, tris: ni/3 };
  };
  const ib = gl.createBuffer(), vao = gl.createVertexArray(), list = new Uint32Array(MOST), fb = gl.createBuffer(), fvao = gl.createVertexArray(), fars = new Uint32Array(MOSTF), cb = gl.createBuffer(), cvao = gl.createVertexArray(), casts = new Uint32Array(MOSTC), sb = gl.createBuffer(), svao = gl.createVertexArray(), shade = new Float32Array(MOSTS*7), gb = gl.createBuffer(), gvao = gl.createVertexArray(), glow = new Float32Array(MOSTG*12);
  let k = 0, kf = 0, kc = 0, kd = 0, ns = 0, ng = 0, rowTex = null, rootTex = null;
  R.build = () => {
    const h = Math.ceil(n*V/GW), all = new Uint32Array(GW*h*4); let o = 0; for (const t of texels) { all.set(t, o); o += t.length; } texels = null; stats.bytes = all.byteLength; if (globalThis.__sim) R.proof = { geo: all, list, fars, count: () => k, countFar: () => kf };
    geo = G.tex(GW, h, { internal: gl.RGBA32UI, format: gl.RGBA_INTEGER, type: gl.UNSIGNED_INT, filter: gl.NEAREST, data: all }); rowTex = G.tex(COLS, ROWS, { internal: gl.RGBA32F, format: gl.RGBA, type: gl.FLOAT, filter: gl.NEAREST, data: R.rows }); rootTex = G.tex(2, ROWS, { internal: gl.RGBA32F, format: gl.RGBA, type: gl.FLOAT, filter: gl.NEAREST, data: R.roots });
    for (const [v, b, l] of [[vao, ib, list], [fvao, fb, fars], [cvao, cb, casts]]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, l.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 4, 0); gl.vertexAttribDivisor(0, 1); }
    gl.bindVertexArray(svao); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, shade.byteLength, gl.DYNAMIC_DRAW); for (const [l, c, at] of [[0, 4, 0], [1, 3, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 28, at); gl.vertexAttribDivisor(l, 1); }
    gl.bindVertexArray(gvao); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, glow.byteLength, gl.DYNAMIC_DRAW); for (let l = 0; l < 3; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, l*16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); wire(prog); wire(many); wire(depth);
  };
  R.begin = () => { k = kf = kc = ns = ng = stats.tris = stats.over = stats.sent = 0; };
  R.add = (row, p, close) => { if (!p) return; const n = p.count, at = p.first; if (close) { if (k+n > MOST) { stats.over++; return; } for (let i = 0; i < n; i++) list[k++] = (row | (at+i) << 9) >>> 0; } else { if (kf+n > MOSTF) { stats.over++; return; } for (let i = 0; i < n; i++) fars[kf++] = (row | (at+i) << 9) >>> 0; } stats.tris += p.tris; };
  // the few who also throw a moon shadow, with their cheap bodies
  R.cast = (row, p) => { if (p && kc+p.count <= MOSTC) for (let i = 0; i < p.count; i++) casts[kc++] = (row | (p.first+i) << 9) >>> 0; };
  R.shade = (x, y, z, s, ux, uz, w) => { if (ns >= MOSTS) return; const o = ns++*7; shade[o] = x; shade[o+1] = y; shade[o+2] = z; shade[o+3] = s; shade[o+4] = ux; shade[o+5] = uz; shade[o+6] = w; };
  R.glow = (kind, ax, ay, az, size, bx, by, bz, r, g, b, a = 0) => { if (ng >= MOSTG) return; const o = ng++*12; glow[o] = ax; glow[o+1] = ay; glow[o+2] = az; glow[o+3] = size; glow[o+4] = bx; glow[o+5] = by; glow[o+6] = bz; glow[o+7] = kind; glow[o+8] = r; glow[o+9] = g; glow[o+10] = b; glow[o+11] = a; };
  const load = (buf, arr, len) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr, 0, len); stats.sent += len*4; };      // the buffers are made once and never again
  const bind = () => { gl.activeTexture(gl.TEXTURE0+U); gl.bindTexture(gl.TEXTURE_2D, geo.tex); gl.activeTexture(gl.TEXTURE0+Z); gl.bindTexture(gl.TEXTURE_2D, rootTex.tex); gl.activeTexture(gl.TEXTURE0+Q); gl.bindTexture(gl.TEXTURE_2D, rowTex.tex); };
  const X = { vp: null, right: null, top: null }, people = (v, n) => { bind(); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, V, n); gl.bindVertexArray(null); };
  // rows 0 to live-1, `count` rows from `from` on, where everybody is, and the lists. Best before any picture is bound: folk.js does it in prepare()
  const rows = (from, count) => { if (!count) return; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, COLS, count, gl.RGBA, gl.FLOAT, R.rows, from*STRIDE); stats.sent += count*STRIDE*4; };
  R.send = (live, from, count) => { kd = kc; stats.pieces = k+kf; if (!k && !kf) return; bind(); rows(0, live); rows(from, count); gl.activeTexture(gl.TEXTURE0+Z); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, ROWS, gl.RGBA, gl.FLOAT, R.roots, 0); stats.sent += ROWS*32; if (k) load(ib, list, k); if (kf) load(fb, fars, kf); if (kc) load(cb, casts, kc); if (ns) load(sb, shade, ns*7); if (ng) load(gb, glow, ng*12); gl.activeTexture(gl.TEXTURE0); };
  R.draw = vp => {
    stats.draws = 0; if (!k && !kf) return; X.vp = vp; const L = W.light.uniforms(W.cam.p, true); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); if (k) { G.use(prog, L); G.set(prog, X); people(vao, k); stats.draws++; } if (kf) { G.use(many, L); G.set(many, X); people(fvao, kf); stats.draws++; }
    if (ns) { G.use(blob, X); gl.bindVertexArray(svao); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ns); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.depthMask(true); stats.draws++; } gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
  };
  // the same people once more for the moon's shadow map, with what R.send() put there last
  R.depth = vp => { if (!kd) return; X.vp = vp; G.use(depth, X); people(cvao, kd); gl.activeTexture(gl.TEXTURE0); }; Object.defineProperty(R, 'casting', { get: () => kd*T });
  R.drawGlow = (vp, right, top) => { stats.glows = ng; if (!ng) return; X.vp = vp; X.right = right; X.top = top; G.use(air, W.light.uniforms(W.cam.p, true)); G.set(air, X); gl.bindVertexArray(gvao); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ng); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); stats.draws++; };
  const F = new Float32Array(24); R.look = vp => { for (let p = 0; p < 6; p++) { const i = p >> 1, s = p&1 ? -1 : 1, x = vp[3]+s*vp[i], y = vp[7]+s*vp[4+i], z = vp[11]+s*vp[8+i], l = Math.hypot(x, y, z) || 1; F[p*4] = x/l; F[p*4+1] = y/l; F[p*4+2] = z/l; F[p*4+3] = (vp[15]+s*vp[12+i])/l; } };
  // the same without passing decimals, which would each become a small object: R.patch() and R.spark() give a place in R.patches (7 numbers) and R.sparks (12, order as in R.glow) or -1; R.shows(p, up, r) looks at an array
  R.patches = shade; R.sparks = glow; R.patch = () => ns >= MOSTS ? -1 : ns++*7; R.spark = () => ng >= MOSTG ? -1 : ng++*12;
  R.shows = (p, up, r) => { const x = p[0], y = p[1]+up, z = p[2]; for (let i = 0; i < 24; i += 4) if (F[i]*x+F[i+1]*y+F[i+2]*z+F[i+3] < -r) return false; return true; };
  R.sees = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (F[i]*x+F[i+1]*y+F[i+2]*z+F[i+3] < -r) return false; return true; };
  return R;
}
