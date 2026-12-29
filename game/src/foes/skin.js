// How machines look: worn company paint over steel, stencils, rain on their backs, lamps that say what they are about to do. One draw call a machine.
// Machines stay out of render/figures.js: it finds an empty mesh for them, which only answers when shadows are drawn.
import { LIGHT } from '../render/light.js';
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=5) in float A;layout(location=2) in uvec4 M;layout(location=3) in uvec4 B;uniform mat4 vp;uniform mat4 bones[40];out vec3 wp,n,rp,k;out float ao;flat out int mat;
void main(){mat4 m=bones[B.x];vec4 w=m*vec4(P,1.);wp=w.xyz;n=mat3(m)*N;rp=P;ao=A;mat=int(M.x);k=vec3(M.yzw)/255.;gl_Position=vp*w;}`;
const FS = `${LIGHT}
in vec3 wp,n,rp,k;in float ao;flat in int mat;uniform vec4 pal[8];uniform vec3 lampc[8];uniform float flash,hurt,seed,lite;uniform sampler2D marks;out vec4 o;
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 N=normalize(n),V=normalize(eye-wp);float nv=dot(N,V);if(nv<0.){N=normalize(N-V*nv*1.02);nv=0.;}float hit=clamp(flash*5.,0.,1.);
if(mat>7){vec3 L=lampc[mat-8]*(.5+.5*nv)+ambient(N)*.05;o=vec4(fogged(L*(1.+hit),wp),1.);return;}
vec3 alb=pal[mat].rgb;float rough=pal[mat].a,metal=mat==3?1.:mat==4?.55:0.,fw=length(fwidth(rp)),fine=smoothstep(.03,.004,fw),a=ao;vec3 q=rp+seed;
if(mat<2||mat==7){
if(mat==7){float s=(rp.x+rp.y*1.2+rp.z)*8.,f=abs(fract(s)-.5)*2.,e=fwidth(s)*2.+.02;alb=mix(pal[0].rgb,pal[1].rgb,smoothstep(.5-e,.5+e,f));}
float big=.5,small=.5,run=.5;if(lite<.5){big=vn(q*9.);run=vn(vec3(q.x*31.,q.y*2.3,q.z*31.));vec3 t=sin(q*vec3(97.,83.,91.)+big*vec3(6.,9.,7.));small=.5+.5*t.x*t.y*t.z;}float ink=k.y+k.z>0.?texture(marks,k.yz).r:0.;alb=mix(alb,mat==1?vec3(.050,.058,.062):pal[1].rgb,ink*smoothstep(.95,.55,big+small*.2)*.92);
float w=k.x*.85+(big-.5)*1.15+(small-.5)*.5*fine+hurt*.42-.62,chip=smoothstep(0.,.05+fw*2.,w),edge=smoothstep(-.07-fw*2.,-.01,w);
alb=mix(alb,alb*.35+.012,edge*.85);alb=mix(alb,vec3(.23,.215,.20),chip);metal=.75*chip;rough=mix(rough,.40,chip);
float dirt=smoothstep(.50,.95,run)*.55*(1.-abs(N.y))+(1.-ao)*.75+hurt*.25*big;alb*=mix(vec3(1.),vec3(.40,.37,.33),min(dirt,1.)*.8);rough=min(1.,rough+.2*dirt);alb*=.93+.14*big;}
else if(mat==6){vec3 b=abs(fract(rp*260.)-.5);alb*=.8+.4*fine*max(b.x,max(b.y,b.z));}
float top=smoothstep(.25,.9,N.y)*wet;rough=mix(rough,rough*.55,top);alb*=1.-.22*top;
vec3 nx=dFdx(N),ny=dFdy(N);float bend=min(.5*(dot(nx,nx)+dot(ny,ny)),.2);rough=sqrt(sqrt(min(rough*rough*rough*rough+bend,1.)));
vec3 c=shade(wp,N,V,alb,rough,metal,a);float rim=pow(1.-nv,3.);c+=ambient(N)*rim*1.3*a;if(mat==5)c+=ambient(reflect(-V,N))*(.12+.88*pow(1.-nv,5.))*1.6;
c=c*(1.+.5*hit)+vec3(3.2,2.,1.)*pow(1.-nv,2.2)*hit;o=vec4(fogged(c,wp),1.);}`;
// coral, cream, rubber, steel, dark steel, glass, strap, hazard. Linear colour and roughness
const PAL = new Float32Array([.56, .125, .068, .46, .60, .50, .36, .50, .026, .028, .032, .80, .42, .42, .41, .36, .055, .061, .068, .50, .006, .010, .014, .07, .36, .29, .17, .92, .5, .1, .06, .5]);
export async function createSkin(W, load) {
  const { G } = W, { gl } = G, F = W.figures, prog = G.program('machine', VS, FS), info = await load.json('./assets/foes/foes.json'), meshes = {}, stats = { draws: 0, tris: 0 };
  const attrs = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]];
  const marks = G.imageTex(await load.image('./assets/foes/marks.webp', info.marks ?? 3e4), { mips: true }), bin = async q => { const b = await load.bin('./assets/foes/'+q.file, q.bytes); return G.mesh(b.verts, b.index, b.stride, attrs); };
  // near and far model; the person renderer gets a silent mesh that draws the far one into the shadow map
  const asked = {}, get = kind => asked[kind] ??= fetchKind(kind).catch(e => { delete asked[kind]; throw e; });
  async function fetchKind(kind) { const d = info[kind]; if (!d) return null; const [near, far] = await Promise.all([bin(d), bin(d.far ?? d)]); const m = meshes[kind] = { near, far, tris: [d.tris, d.far?.tris ?? d.tris], def: d }; F.meshes[kind] = { count: 0, draw() { if (F.depth && gl.getParameter(gl.CURRENT_PROGRAM) === F.depth.p) far.draw(); } }; F.defs[kind] ??= { id: kind, palette: [], bones: d.bones, sockets: {} }; return m; }
  const own = { vp: null, bones: null, pal: PAL, lampc: null, flash: 0, hurt: 0, seed: 0, lite: 0, marks }, focus = [0, 0, 0];
  const seen = (m, x, y, z, r) => { for (let i = 0; i < 5; i++) { const k = i >> 1, s = i&1 ? -1 : 1, a = m[3]+s*m[k], b = m[7]+s*m[4+k], c = m[11]+s*m[8+k], d = m[15]+s*m[12+k]; if (a*x+b*y+c*z+d < -r*Math.sqrt(a*a+b*b+c*c)) return false; } return true; };
  return { get, info, stats, seen, has: k => !!meshes[k],
    begin() { stats.draws = stats.tris = 0; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); },
    // o: { kind, rig, lamps: Float32Array(24), flash, hurt, seed, c: middle, r: radius }
    draw(vp, o, near = 13) { const m = meshes[o.kind], c = o.c; if (!m || !seen(vp, c[0], c[1], c[2], o.r)) return false; const e = W.cam.p, d = Math.sqrt((c[0]-e[0])**2+(c[1]-e[1])**2+(c[2]-e[2])**2); if (d > 260) return false; const i = d > near+o.r ? 1 : 0; own.vp = vp; own.bones = o.rig.m; own.lampc = o.lamps; own.flash = o.flash; own.hurt = o.hurt; own.seed = o.seed; own.lite = i; focus[0] = c[0]; focus[1] = c[1]; focus[2] = c[2]; G.use(prog, W.light.uniforms(focus)); G.set(prog, own); (i ? m.far : m.near).draw(); stats.draws++; stats.tris += m.tris[i]; return true; } };
}
