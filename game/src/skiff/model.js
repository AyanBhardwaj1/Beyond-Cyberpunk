// What the Lark looks like: the hull (one draw call), the hard light between its ribs (one), and every thin line of it (one): rib edges and the canopy display.
// The model and its bones come from tools/skiff_build.py. Trails, flame, spray and sparks are W.fx's.
import { LIGHT } from '../render/light.js';
import { clamp, damp, lerp, smooth, wrap } from '../engine/math.js';
import { rows } from '../engine/bones.js';
import { createLines } from './lines.js';
const { sin, cos, hypot, abs, max, min, PI } = Math;
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=5) in float A;layout(location=2) in uvec4 M;layout(location=3) in uvec4 B;uniform mat4 vp;uniform mat4 bones[16];out vec3 wp,n,rp,k;out float ao;flat out int mat;
void main(){mat4 m=bones[B.x];vec4 w=m*vec4(P,1.);wp=w.xyz;n=mat3(m)*N;rp=P;ao=A;mat=int(M.x);k=vec3(M.yzw)/255.;gl_Position=vp*w;}`;
// coat plate pad steel dark glass cloth ghost | line cell flood beacon edge louvre
const FS = `${LIGHT}
in vec3 wp,n,rp,k;in float ao;flat in int mat;uniform vec4 pal[8];uniform vec3 lampc[6];uniform sampler2D marks;out vec4 o;
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 N=normalize(n),V=normalize(eye-wp);float nv=dot(N,V);if(nv<0.){N=normalize(N-V*nv*1.02);nv=0.;}
if(mat>7){vec3 L=lampc[mat-8]*(.55+.45*nv)+ambient(N)*.04;if(mat==11)L+=shade(wp,N,V,vec3(.30,.035,.02),.15,0.,ao);o=vec4(fogged(L,wp),1.);return;}
vec3 alb=pal[mat].rgb;float rough=pal[mat].a,metal=mat==3?1.:mat==4?.6:0.,fw=length(fwidth(rp)),fine=smoothstep(.03,.004,fw);
if(mat<2||mat==7){float big=vn(rp*8.),small=vn(rp*43.);
if(mat==7){float s=(rp.z*1.0+abs(rp.y)*.9)*6.2,f=abs(fract(s)-.5)*2.,e=fwidth(s)*2.+.03;alb=mix(vec3(.30,.255,.175),vec3(.34,.075,.040),smoothstep(.5-e,.5+e,f));alb*=mix(1.,.10,smoothstep(.36,.62,big*.75+small*.25+k.x*.1));}
float ink=k.y+k.z>0.?texture(marks,k.yz).r:0.;alb=mix(alb,vec3(.30,.26,.19),ink*smoothstep(.85,.40,big*.7+small*.3)*.62);
// where the black has come off at the edges, the old ambulance shows
float w=k.x*.80+(big-.5)*1.05+(small-.5)*.55*fine-.60,chip=smoothstep(0.,.05+fw*2.,w),bare=smoothstep(.16,.24,w);if(mat<2){alb=mix(alb,vec3(.30,.255,.175),chip*.85);alb=mix(alb,vec3(.20,.20,.20),bare);metal=.8*bare;rough=mix(rough,.5,chip);}
alb*=.90+.22*big;rough=clamp(rough+(small-.5)*.10*fine,.05,1.);}
else if(mat==2||mat==6){vec3 b=abs(fract(rp*(mat==2?210.:300.))-.5);alb*=.8+.4*fine*max(b.x,max(b.y,b.z));}
// rain runs off it: the top is wet, with beads
float top=smoothstep(.15,.85,N.y)*wet;rough=mix(rough,rough*(mat==2||mat==6?.75:.45),top);if(fine>0.&&N.y>.2&&mat!=6){vec3 q=rp*vec3(150.,1.,120.);float d=length(fract(q.xz)-.5-.25*(vec2(h1(vec3(floor(q.xz),1.)),h1(vec3(floor(q.xz),2.)))-.5));rough=mix(rough,.06,smoothstep(.24,.16,d)*fine*wet*step(.55,h1(vec3(floor(q.xz),3.))));}
vec3 nx=dFdx(N),ny=dFdy(N);float bend=min(.5*(dot(nx,nx)+dot(ny,ny)),.2);rough=sqrt(sqrt(min(rough*rough*rough*rough+bend,1.)));
vec3 c=shade(wp,N,V,alb,rough,metal,ao);float rim=pow(1.-nv,3.);c+=ambient(N)*rim*1.5*ao;if(mat==5)c+=ambient(reflect(-V,N))*(.10+.90*pow(1.-nv,5.))*1.8;
// its own light on its own skin
c+=alb*lampc[0]*.10*smoothstep(.16,.0,abs(rp.y-.06))*smoothstep(.25,.5,abs(rp.x));o=vec4(fogged(c,wp),1.);}`;
// The panes: six panels between ribs, cut like glass, all edges straight. Same family as his wings.
const PV = `uniform mat4 vp;uniform vec3 hub[6],r0[6],r1[6];uniform float grow[6],T,sag;out vec2 g;out vec3 wp,bc;flat out vec3 k;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 at(int s,int i,int j){float a=float(i)/3.,r=j==0?.10:j==1?.42:j==2?.74:1.;float id=float(s*16+i*4+j);bool rib=i==0||i==3;if(!rib&&j<3)r+=(h(id)-.5)*.14;if(!rib)a+=(h(id+.5)-.5)*.16;vec3 d=mix(r0[s],r1[s],a)*r,up=normalize(cross(r0[s],r1[s])+1e-5);if(up.y<0.)up=-up;float l=length(mix(r0[s],r1[s],a));return hub[s]+d+up*((rib?0.:(h(id+.7)*.5+.6)*.055*sag*r*l)+sin(T*23.+d.x*5.+id)*.004*r);}
void main(){int id=gl_VertexID,v=id%6,c=id/6,i=c%3,j=c/3%3,s=c/9;bool t=((i+j)&1)==1;ivec2 o=t?(v==0?ivec2(0,0):v==1||v==3?ivec2(1,0):v==2||v==5?ivec2(0,1):ivec2(1,1)):(v==0||v==3?ivec2(0,0):v==1?ivec2(1,0):v==5?ivec2(0,1):ivec2(1,1));
vec3 p=at(s,i+o.x,j+o.y);int w=v%3;bc=vec3(w==0,w==1,w==2);int J=j+o.y;g=vec2(float(i+o.x)/3.,J==0?.10:J==1?.42:J==2?.74:1.);k=vec3(float(id/3),grow[s],float(s));wp=p;gl_Position=vp*vec4(p,1.);if(grow[s]<.02)gl_Position=vec4(2.,2.,2.,1.);}`;
const PF = `in vec2 g;in vec3 wp,bc;flat in vec3 k;uniform vec3 eye;uniform float T,power,flare,fogDen;out vec4 o;
float h(float n){return fract(sin(n*12.9898+k.x*3.7)*43758.5453);}
void main(){vec3 V=eye-wp;float d=length(V);V/=d;vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+1e-7);float f=1.-abs(dot(N,V)),rad=g.y;vec3 bw=bc/max(fwidth(bc),1e-5);float seam=smoothstep(1.3,.2,min(bw.x,min(bw.y,bw.z)))*.10,ew=fwidth(rad)*1.3+.006,lead=smoothstep(1.-ew*1.5,1.,rad),halo=exp(-(1.-rad)*13.)*.16;
float beat=pow(.5+.5*sin(T*(1.3+h(2.))+h(3.)*6.28-rad*6.),4.),film=(.030+.10*h(1.)*h(1.))*(1.+1.1*beat)+pow(f,3.)*(.25+.7*h(4.))*.30;float wipe=smoothstep(k.y+.03,k.y-.08,rad*.95);
vec3 amber=vec3(1.,.40,.075),gold=vec3(1.,.60,.22),c=amber*(film+halo)+gold*(seam*(.35+f)+lead*1.6);c*=power*(1.+flare*2.2)*wipe;float near=smoothstep(.6,2.2,d);o=vec4(c*near*exp(-d*fogDen),(.08+.12*h(1.))*wipe*near*power);}`;
const PAL = new Float32Array([.0135, .0155, .0205, .38, .024, .028, .037, .33, .017, .017, .019, .80, .42, .43, .44, .30, .040, .044, .050, .46, .006, .009, .012, .05, .050, .045, .040, .92, .3, .25, .18, .55]);
export default async function (X, load) {
  const { W, F, S, T } = X, { G } = W, { gl } = G, D = {}, info = await load.json('./assets/skiff/lark.json'), bin = async q => { const b = await load.bin('./assets/skiff/'+q.file, q.bytes); return G.mesh(b.verts, b.index, b.stride, [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]]); };
  const [near, far] = await Promise.all([bin(info), bin(info.far)]), marks = G.imageTex(await load.image('./assets/skiff/marks.webp', info.marks), { mips: true }), hull = G.program('lark', VS, FS), panes = G.program('larkPanes', PV, PF), L = createLines(W);
  const n = info.bones.length, id = Object.fromEntries(info.bones.map((b, i) => [b, i])), M = new Float32Array(n*16), base = new Float32Array(16), tmp = new Float32Array(16), R = new Float32Array(9), lampc = new Float32Array(18), own = { vp: null, bones: M, pal: PAL, lampc, marks }, focus = [0, 0, 0];
  const pn = { vp: null, hub: new Float32Array(18), r0: new Float32Array(18), r1: new Float32Array(18), grow: new Float32Array(6), T: 0, sag: 1, eye: null, power: 1, flare: 0, fogDen: .004 };
  // ---- attitude: heading, nose, lean; then every loose part about its own pivot
  const world = (m, p, yaw, pitch, roll) => { const sy = sin(yaw), cy = cos(yaw), sp = sin(-pitch), cp = cos(-pitch), sr = sin(roll), cr = cos(roll); m[0] = cy*cr+sy*sp*sr; m[1] = cp*sr; m[2] = -sy*cr+cy*sp*sr; m[3] = 0; m[4] = -cy*sr+sy*sp*cr; m[5] = cp*cr; m[6] = sy*sr+cy*sp*cr; m[7] = 0; m[8] = sy*cp; m[9] = -sp; m[10] = cy*cp; m[11] = 0; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; m[15] = 1; };
  const bone = (i, r, dx = 0, dy = 0, dz = 0) => { const q = info.pivot[i], x = q[0], y = q[1], z = q[2], o = i*16, tx = x+dx-(r[0]*x+r[3]*y+r[6]*z), ty = y+dy-(r[1]*x+r[4]*y+r[7]*z), tz = z+dz-(r[2]*x+r[5]*y+r[8]*z); for (let k = 0; k < 3; k++) { M[o+k] = base[k]*r[0]+base[4+k]*r[1]+base[8+k]*r[2]; M[o+4+k] = base[k]*r[3]+base[4+k]*r[4]+base[8+k]*r[5]; M[o+8+k] = base[k]*r[6]+base[4+k]*r[7]+base[8+k]*r[8]; M[o+12+k] = base[k]*tx+base[4+k]*ty+base[8+k]*tz+base[12+k]; } M[o+3] = M[o+7] = M[o+11] = 0; M[o+15] = 1; };
  const EYE = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), rx = (r, a) => { const s = sin(a), c = cos(a); r.set(EYE); r[4] = c; r[5] = s; r[7] = -s; r[8] = c; return r; };
  // a rib: swung out by `a` from pointing aft, lifted by `b`. s: side
  const rib = (r, s, a, b) => { const ca = cos(a), sa = sin(a)*s, cb = cos(b), sb = sin(b)*s; r[0] = cb*ca; r[1] = sb*ca; r[2] = sa; r[3] = -sb; r[4] = cb; r[5] = 0; r[6] = -cb*sa; r[7] = -sb*sa; r[8] = ca; return r; };
  const V = D.V = { open: [1, 1], vel: [0, 0], sweep: 0, lift: [0, 0], flare: 0, power: 0, litter: 0, lamp: 0, drum: 0, lit: 0, tips: [[0, 0, 0], [0, 0, 0]], keel: [0, 0, 0], ends: [[0, 0, 0], [0, 0, 0]], hook: [0, 0, 0], light: [0, 0, 0], ahead: [0, 0, 1] };
  const REAR = [[1.02, 1.62, 2.18], [.78, 1.26, 1.72], [.46, .80, 1.12]], FORE = [[1.10, 1.72], [.86, 1.40], [.52, .92]], pt = D.point = (x, y, z, o) => { for (let k = 0; k < 3; k++) o[k] = base[k]*x+base[4+k]*y+base[8+k]*z+base[12+k]; return o; };
  let glowL = null, wasBoost = false; const edges = [];
  for (const v of info.vanes) for (const [s, c] of [[1, 'L'], [-1, 'R']]) v.ribs.forEach((l, i) => edges.push({ i: id[v.name+c+i], x: s*v.at[0], y: v.at[1]+(i-(v.ribs.length-1)/2)*.020, z: v.at[2], l, s, front: v.name === 'F', k: i, a: [0, 0, 0], b: [0, 0, 0] }));
  D.update = dt => {
    if (!S.seen) { if (glowL) { glowL.life = 0; glowL = null; } return; } const fast = smooth(6, 44, F.speed), rest = S.mode === 'wait', b = F.brake, w = W.time; V.sweep = damp(V.sweep, S.mode === 'ride' ? fast : S.mode === 'wait' ? .15 : .75, 4, dt); if (F.boosting && !wasBoost) V.flare = 1; wasBoost = F.boosting; V.flare = max(0, V.flare-dt*2.6); V.power = damp(V.power, rest ? .55 : 1, 3, dt);
    // a wall close by folds that side; the lean lifts one side and drops the other; braking spreads and raises everything
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, want = S.mode === 'ride' ? smooth(1.15, 2.7, F.room[i]) : 1; V.vel[i] += ((want-V.open[i])*190-V.vel[i]*18)*dt; V.open[i] = clamp(V.open[i]+V.vel[i]*dt, 0, 1.15); V.lift[i] = damp(V.lift[i], .13+.10*b*3+s*F.roll*.16+sin(w*1.7+i)*.02*(1-fast)-.06*fast, 7, dt); }
    V.litter = damp(V.litter, S.guest ? 1 : 0, 5, dt); V.lit = damp(V.lit, S.light ? 1 : 0, S.light ? 16 : 9, dt); V.drum += (X.uses?.reel ?? 0)*dt; V.lamp = damp(V.lamp, X.uses?.tilt ?? 0, 8, dt);
    pose(); trails(dt); };
  function pose() {
    world(base, F.p, F.yaw, F.pitch, F.roll); for (let i = 0; i < 3; i++) base[12+i] += F.slip[i]; if (S.mode === 'wait' || F.speed < 5) { const w = W.time; base[13] += sin(w*1.6)*.02; } M.set(base, 0); bone(id.lamp, rx(R, V.lamp)); bone(id.drum, rx(R, V.drum)); bone(id.rail, EYE, 0, .02*V.litter, -T.rail.out*V.litter);
    const s = V.sweep*2, q = min(1, s|0), f = s-q, br = F.brake; for (const e of edges) { const A = e.front ? FORE : REAR, o = V.open[e.s > 0 ? 0 : 1], a = (lerp(A[q][e.k], A[q+1][e.k], f)+br*.24)*o+(1-o)*.03*e.k; e.ang = a; bone(e.i, rib(R, e.s, a, (V.lift[e.s > 0 ? 0 : 1]+(e.front ? .04 : 0))*min(1, o*1.5))); const m = e.i*16; for (let k = 0; k < 3; k++) { e.a[k] = M[m+k]*e.x+M[m+4+k]*e.y+M[m+8+k]*e.z+M[m+12+k]; e.b[k] = M[m+k]*e.x+M[m+4+k]*e.y+M[m+8+k]*(e.z-e.l)+M[m+12+k]; } }
    // panes: rear L R (two each), front L R
    let j = 0; for (const e of edges) { const nx = edges[edges.indexOf(e)+1]; if (!nx || nx.k !== e.k+1) continue; for (let k = 0; k < 3; k++) { pn.hub[j*3+k] = (e.a[k]+nx.a[k])/2; pn.r0[j*3+k] = e.b[k]-e.a[k]; pn.r1[j*3+k] = nx.b[k]-nx.a[k]; } pn.grow[j] = smooth(.12, .7, V.open[e.s > 0 ? 0 : 1])*1.05; j++; }
    for (const e of edges) if (!e.front && e.k === 1) { const t = V.tips[e.s > 0 ? 0 : 1]; t[0] = e.b[0]; t[1] = e.b[1]; t[2] = e.b[2]; } pt(0, .015, -1.66, V.keel); pt(.44, .035, -1.61, V.ends[0]); pt(-.44, .035, -1.61, V.ends[1]); pt(0, -.27, -1.16, V.hook); pt(0, -.13, 1.28, V.light); for (let k = 0; k < 3; k++) V.ahead[k] = base[8+k]; }
  // ---- light it leaves behind
  const aft = [0, 0, 0], tr = [{ w: .020, k: 1, life: .75, reach: 26 }, { w: .022, k: 1, life: .40, reach: 13 }], jet = [{ len: 1.6, r: .045, wide: 1.7 }, { len: .7, r: .020, wide: 1 }], one = [1, 1, 1];
  function trails(dt) { const x = W.fx, sp = hypot(F.v[0], F.v[1], F.v[2]), k = smooth(14, 34, sp), th = S.thrust; if (x) { if (k > .02) { tr[0].k = k*(.55+.45*F.boost)*min(1, V.open[0]+.25); x.trail?.('lark-l', V.tips[0], tr[0]); tr[0].k = k*(.55+.45*F.boost)*min(1, V.open[1]+.25); x.trail?.('lark-r', V.tips[1], tr[0]); tr[1].k = k*(.45+.35*F.boost); x.trail?.('lark-k', V.keel, tr[1]); }
      for (let i = 0; i < 3; i++) aft[i] = -V.ahead[i]; const j = clamp(.10+th*.35+F.boost*.75); jet[0].len = .35+1.5*F.boost+.25*th; jet[1].len = .16+.6*F.boost; x.jet?.(V.keel, aft, j, jet[0]); if (F.boost > .05) { x.jet?.(V.ends[0], aft, F.boost, jet[1]); x.jet?.(V.ends[1], aft, F.boost, jet[1]); } if (F.above < 6 && S.mode !== 'come') x.downwash?.(F.p, clamp(.35+th*.5)*smooth(6, 1.5, F.above)); }
    if (!glowL || glowL.gone) { glowL = { p: [0, 0, 0], color: [1, .50, .16], r: 7.5, power: 3, life: 1e9, age: 0 }; W.light.flashes.push(glowL); } else if (!W.light.flashes.includes(glowL)) W.light.flashes.push(glowL); glowL.p[0] = F.p[0]-V.ahead[0]*.8; glowL.p[1] = F.p[1]-.35; glowL.p[2] = F.p[2]-V.ahead[2]*.8; glowL.power = 1.6+2.2*th+4*F.boost+6*V.flare; }
  // ---- drawing
  const sees = (m, x, y, z, r) => { for (let i = 0; i < 5; i++) { const k = i >> 1, s = i&1 ? -1 : 1, a = m[3]+s*m[k], b = m[7]+s*m[4+k], c = m[11]+s*m[8+k], d = m[15]+s*m[12+k]; if (a*x+b*y+c*z+d < -r*Math.sqrt(a*a+b*b+c*c)) return false; } return true; }; let away = 0, vis = false; const st = D.stats = { draws: 0, tris: 0 };
  const lamp = (i, r, g, b, k) => { lampc[i*3] = r*k; lampc[i*3+1] = g*k; lampc[i*3+2] = b*k; };
  D.draw = vp => { st.draws = st.tris = 0; const p = F.p, e = W.cam.p; away = hypot(p[0]-e[0], p[1]-e[1], p[2]-e[2]); vis = S.seen && away < 260 && sees(vp, p[0], p[1], p[2], 3); if (!vis) return; const w = W.time, q = V.power, fl = V.flare, low = W.hero.lumen < 12 && S.on ? .6+.4*sin(w*23)*sin(w*7.3) : 1;
    lamp(0, 2.5, .92, .15, (1.0+fl*2)*q*low); lamp(1, 2.6, 1.15, .28, (.35+.65*S.thrust+.12*sin(w*3))*q*low); lamp(2, 1.0, .93, .80, .12+9*V.lit); lamp(3, 2.4, .30, .10, S.guest ? .15+1.2*max(0, sin(w*5)) : 0); lamp(4, 2.6, 1.05, .22, (.8+fl*2)*q); lamp(5, 3.4, 1.45, .36, .25+1.6*S.thrust+3*F.boost);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); own.vp = vp; focus[0] = p[0]; focus[1] = p[1]+.35; focus[2] = p[2]; G.use(hull, W.light.uniforms(focus)); G.set(hull, own); const m = away > 24 ? far : near; m.draw(); st.draws++; st.tris += m.count/3; };
  D.glow = (vp, right, up) => { if (!vis) return; gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    pn.vp = vp; pn.eye = W.cam.p; pn.T = W.time; pn.sag = 1+V.sweep; pn.power = .85*V.power; pn.flare = V.flare+F.brake*.35; pn.fogDen = W.light.fogDen ?? .004; G.use(panes, pn); gl.bindVertexArray(G.empty); gl.drawArrays(gl.TRIANGLES, 0, 324); st.draws++; st.tris += 108;
    L.begin(vp, right, up); for (const e of edges) { const o = V.open[e.s > 0 ? 0 : 1]; L.seg(e.a, e.b, .0045, 1, .46, .10, (.9+1.6*V.flare)*V.power*(.4+.6*o), .35); } X.canopy?.show(L, base, away); X.uses?.lines?.(L); st.draws += L.end() ? 1 : 0; gl.disable(gl.BLEND); gl.depthMask(true); };
  // its shadow in the moonlight, with everybody else's
  { const fig = W.figures, was = fig?.drawDepth, sh = { vp: null, rows: null }; if (was) fig.drawDepth = (vp, l) => { was(vp, l); if (!S.seen || !fig.depth || hypot(F.p[0]-W.hero.p[0], F.p[1]-W.hero.p[1], F.p[2]-W.hero.p[2]) > 30) return; sh.vp = vp; sh.rows = rows(M); G.use(fig.depth, sh); far.draw(); }; }
  D.info = info; return D;
}
