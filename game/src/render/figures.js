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
// The second byte of the material attribute, 0 in every older mesh, is how far the kind has faded at that vertex: light burns less, frost shows what is under it. Others ignore it.
// "far": { "mesh" or "file", "size" or "bytes" } beside "file" in cast.json is a simpler mesh with the same bones and palette. It is drawn beyond FAR metres and in shadow maps.
// An actor's `faded`, 0 to 1, thins the body out until nothing of it is drawn. Its shadow and F.matrices stay.
// An entry in cast.json without "file" is a body without a mesh: F.defs has its bones, joints and palette, nothing is fetched, F.meshOf gives undefined and nobody is drawn.
// A figure that is loaded later: F.meshes[id] = F.mesh(bin), F.far[id] = F.mesh(farBin), F.defs[id] = { palette, ... }.
// Draw state others may use: F.matrices(a) (this frame's skin matrices, 16 numbers for each of F.most bones, worked out once per picture), F.meshOf(a), F.defs, F.Body, F.drawDepth(vp, actors).
// F.part(vp, mesh, skin, a, seams): a loose thing in the colours of actor a, moved by matrices of its own. How bones reach a shader: engine/bones.js.
import { LIGHT } from './light.js';
import { m4 } from '../engine/math.js';
import { BONES, MOST, rows } from '../engine/bones.js';
const KINDS = [['light', null], ['skin', /skin|lip|face/], ['hair', /hair|brow|lash|stubble/], ['eye', /eye|iris|pupil|sclera/], ['glass', /glass|visor/], ['metal', /metal|steel|chrome/], ['suit', /suit|panel|sole|shoe|rubber|boot/], ['gloss', /leather|porcelain|gloss|lacquer/], ['cloth', /cloth|wrap|stitch|top|bottom|accent|coat|scarf|knit/]];
const ID = { plain: 0, skin: 1, cloth: 2, suit: 3, gloss: 4, metal: 5, glass: 6, hair: 7, eye: 8, light: 9, facet: 10, frost: 11 }, FAR = 24, FAST = 1.006, CROWD = 6, SPOTS = 8;      // the last three are shared with engine/post.js
const kindOf = p => ID[p.kind] ?? ((p.emit ?? [0]).some(x => x > 0) ? 9 : ID[KINDS.find(([, re]) => re?.test(p.name ?? ''))?.[0]] ?? 0);
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=5) in float A;layout(location=2) in uvec4 M;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${BONES}uniform float kinds[16];
out vec3 wp,rp,rn,strand;centroid out vec3 n;out float shut,part;flat out int mat,kind;
void main(){mat4 m=pose(B,K);vec4 w=m*vec4(P,1.);wp=w.xyz;n=mat3(m)*N;rp=P;rn=N;shut=A;part=float(M.y)/255.;mat=int(M.x)&15;kind=int(kinds[mat]+.5);strand=kind==7?mat3(m)*(vec3(P.x*1.5,-.55,-1.)-N*dot(vec3(P.x*1.5,-.55,-1.),N)):vec3(0.);gl_Position=vp*w;}`;
const FS = `${LIGHT}
in vec3 wp,rp,rn,strand;centroid in vec3 n;in float shut,part;flat in int mat,kind;uniform vec4 pal[16];uniform vec4 glow[16];uniform float flash,seams,moving,edge;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float wave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float sheen2(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(max(1.-d*d,0.),e*.5)*smoothstep(-1.,0.,d);}
void main(){vec3 N=normalize(n),V=normalize(eye-wp);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);vec4 a=pal[mat],g=glow[mat];vec3 alb=a.rgb;float rough=a.a,metal=g.a,nv=max(dot(N,V),0.),dist=distance(eye,wp);
// detail in the surface itself, only while the eye can resolve it
float fine=0.,dull=0.,fw=length(fwidth(rp));if(kind==3||kind==2){float f=smoothstep(.0045,.0012,fw);if(f>0.){vec3 b=abs(normalize(rn));vec2 q=b.x>b.y&&b.x>b.z?rp.zy:b.y>b.z?rp.xz:rp.xy;if(kind==3){const vec2 R=vec2(1.,1.7320508);q*=150.;vec2 x=mod(q,R)-R*.5,y=mod(q-R*.5,R)-R*.5;x=abs(dot(x,x)<dot(y,y)?x:y);fine=f*(smoothstep(.36-min(fw*60.,.24),.5,max(x.x,dot(x,vec2(.5,.8660254))))-.25);rough=clamp(rough+fine*.22,.05,1.);alb*=1.-.6*fine;}
else{fine=f*(wave(q*vec2(420.,420.))+.6*sin(q.x*1500.)*sin(q.y*1500.)-.5);alb*=1.+.22*fine;}}}
if(kind==10)alb=mix(alb,g.rgb,smoothstep(.12,.80,1.-nv));if(kind==11)alb=mix(alb*(.92+.16*wave(rp.xy*90.+rp.z*70.)),g.rgb,clamp(part,0.,1.));
if(kind==2||kind==1)alb*=.90+.20*wave(rp.xy*31.+rp.z*17.);
// the weave is really there: its grooves tilt the light. A groove is a millimetre wide, so from arm's length on it is thinner than a pixel, and then it makes the cloth duller instead: single pixels would catch the light like sequins
float seen=smoothstep(.0012,.0004,fw),groove=fine*seen*(kind==3?-.00026:.00010);dull=kind==3?.085*(1.-seen):0.;vec3 wx=dFdx(wp),wy=dFdy(wp),ra=cross(wy,N),rb=cross(N,wx);float det=dot(wx,ra),gx=dFdx(groove),gy=dFdy(groove);if(fine!=0.)N=normalize(abs(det)*N-sign(det)*(gx*ra+gy*rb));
// a highlight never gets smaller than the bend of the surface inside one pixel, so nothing glitters
vec3 nx=dFdx(N),ny=dFdy(N);float bend=min(.5*(dot(nx,nx)+dot(ny,ny))+dull,.20);rough=sqrt(sqrt(min(rough*rough*rough*rough+bend,1.)));
// a line of light thinner than a pixel or two burns less, or every step of its edge would be full white
if(kind==9){vec3 c=g.rgb*seams*(1.-clamp(part,0.,1.))*(.55+.45*nv)*mix(1.,.30,smoothstep(.0010,.0085,fw));c+=ambient(N)*.04;c*=1.+flash*2.;o=vec4(fogged(c,wp),1.+moving);return;}
float ao=clamp(shut,0.,1.),occ=mix(1.,ao,.55),grz=pow(1.-max(nv,.08),2.6);vec3 S=kind==7?normalize(strand+vec3(1e-4)):vec3(0.),back=vec3(0.),c;float str=kind==7?wave(vec2(atan(rp.x,rp.z+.02)*46.,rp.y*9.))-.5:0.;
// soft light
vec3 E=ambient(N);if(kind==1)E=mix(E,ambient(normalize(N+V*.6)),vec3(.45,.2,.12));c=alb*(1.-metal)*E*ao;
c+=glossy(N,V,alb,kind==7?.55:rough,metal)*(kind==2||kind==11?.35:kind==7?.5:1.)*ao;
vec3 out1=ambient(-V);back+=(out1*.55+E*.75)*grz*ao;
// the moon, then every lamp that can see this person
vec3 moon=moonCol*moonHere(wp,N);
for(int i=-1;i<lampN;i++){vec3 L,I;float wide=0.;if(i<0){L=moonDir;I=moon;}else{vec3 d=lampP[i].xyz-wp;float r=lampP[i].w,q=dot(d,d),w=clamp(1.-q*q/(r*r*r*r),0.,1.);if(w<=0.)continue;float s=inversesqrt(q);L=d*s;I=lampC[i]*w*w/(q+.6)*occ;wide=min(.12*s,.4);}
float nl=dot(N,L);
if(kind==7){vec3 H=normalize(L+V),T1=normalize(S+N*(str*.5-.08)),T2=normalize(S+N*(str*.5+.14));float w=clamp(nl*.6+.4,0.,1.);c+=I*(alb*w*.35+(vec3(.030)*sheen2(T1,H,95.)+(alb*.55+.006)*sheen2(T2,H,18.))*w*(.6+.8*(str+.5)));}
else if(kind==1){vec3 w=clamp((nl+vec3(.42,.16,.08))/(1.+vec3(.42,.16,.08)),0.,1.);c+=I*alb*w*w*.3183*vec3(1.06,.98,.95);if(nl>0.){vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),F=.028+.97*pow(1.-max(dot(V,H),0.),5.);c+=I*nl*F*(.65*D_(nh,rough*rough+wide*.5)+.35*D_(nh,rough*rough*.38+wide*.5))*V_(nl,nv,rough*rough);}}
else if(kind==2||kind==11){float w=clamp((nl+.25)/1.25,0.,1.);c+=I*alb*w*w*.36;}
else{c+=brdfW(N,V,L,alb,rough,metal,wide)*I;if((kind==3||kind==4)&&nl>0.){vec3 H=normalize(L+V);float F=.04+.96*pow(1.-max(dot(V,H),0.),5.),r=kind==4?.10:.17;c+=I*nl*F*D_(max(dot(N,H),0.),r*r+bend+wide*.35)*V_(nl,nv,r)*(kind==4?.8:.25);}}
back+=I*grz*max(nl*.55+.45,0.)*(.30+.70*max(-dot(V,L),0.));}
if(kind==6||kind==10){vec3 R=reflect(-V,N);float F=.05+.95*pow(1.-nv,5.);vec2 k=vec2(atan(R.x,R.z)*9.,R.y*13.),f=fract(k);float win=step(.62,hash(floor(k)))*step(.18,f.x)*step(.25,f.y)*smoothstep(.75,.1,abs(R.y-.12));c+=(ambient(R)*1.4+vec3(1.,.55,.22)*win*(.05+.5*dot(ambient(vec3(R.x,0.,R.z)),vec3(.33))))*F;}
if(kind==8)c+=vec3(.9,.95,1.)*smoothstep(.985,.997,dot(reflect(-V,N),normalize(V+vec3(.25,.75,0.))))*(dot(E,vec3(.4))+.04);
if(kind<10)c+=g.rgb*seams*(.55+.45*nv);      // figures that bring a palette of their own may glow in any kind
// frost: one cell in nine holds a crystal that lights up at its own angle
if(kind==11){float f=smoothstep(.0036,.0010,fw)*(1.-clamp(part,0.,1.));if(f>0.){vec3 b=abs(normalize(rn));vec2 q=(b.x>b.y&&b.x>b.z?rp.zy:b.y>b.z?rp.xz:rp.xy)*260.,i=floor(q),e=fract(q)-.5;float h=hash(i),t=.5+.5*sin(h*91.+dot(V,vec3(hash(i+7.),hash(i+13.),hash(i+29.))-.5)*60.);c*=1.+14.*f*step(.89,h)*t*t*t*t*t*t*smoothstep(.45,.15,length(e));}}
c+=back*edge*(kind==2||kind==11?alb*1.6+.10:kind==1?alb*.8+.10:kind==7?alb+.03:kind==6||kind==10?vec3(.10):vec3(.22));
// struck: a warm rim, and the body half again as bright, so the pose stays readable
float hit=clamp(flash*5.,0.,1.);c=c*(1.+.5*hit)+vec3(3.2,2.,1.)*pow(1.-nv,2.2)*hit;
o=vec4(max(vec3(0.),fogged(c,wp)),1.+moving);}`;
const SHADOW_VS = `layout(location=0) in vec3 P;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${BONES}void main(){mat4 m=pose(B,K);gl_Position=vp*m*vec4(P,1.);}`;
// what passers-by wear and look like, for palette entries that carry a `tint` name. Linear colours
const PEOPLE = { skin: [[.56, .335, .235], [.44, .245, .155], [.33, .172, .100], [.205, .105, .062], [.115, .058, .036], [.62, .40, .29]], hair: [[.018, .012, .010], [.045, .024, .014], [.11, .058, .028], [.20, .19, .18], [.010, .009, .010]],
  top: [[.125, .165, .205], [.32, .23, .07], [.055, .10, .095], [.24, .085, .062], [.30, .28, .24], [.045, .05, .075], [.13, .15, .08]], bottom: [[.060, .058, .066], [.035, .045, .075], [.12, .10, .075], [.028, .028, .032]], shoes: [[.075, .055, .045], [.03, .03, .034], [.24, .22, .20]], accent: [[.42, .30, .12], [.10, .32, .33], [.45, .15, .11], [.36, .34, .30]] };
export async function createFigures(W, load) {
  let old = null;      // the shader as it was before engine/bones.js, made when somebody asks for F.prog. New code uses F.part instead
  const { G } = W, { gl } = G, prog = G.program('figure', VS, FS), depth = G.program('figureDepth', SHADOW_VS, 'void main(){}'), F = { most: MOST, defs: {}, meshes: {}, far: {}, Body: null, depth, get prog() { return old ??= G.program('figure with 40 bones', VS.replace(BONES, 'uniform mat4 bones[40];mat4 pose(uvec4 b,vec4 k){return bones[b.x]*k.x+bones[b.y]*k.y+bones[b.z]*k.z+bones[b.w]*k.w;}'), FS); }, stats: { draws: 0, tris: 0, skins: 0 } };
  const attrs = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]];
  const mesh = F.mesh = b => G.mesh(b.verts, b.index, b.stride, attrs);
  try { const cast = await load.json('./assets/cast/cast.json'), mod = await import('../body.js'); F.Body = mod.Body; const all = cast.people ?? cast.cast; for (const id in all) { F.defs[id] = { ...cast, ...all[id], id }; if (!all[id].file) continue; try { F.meshes[id] = mesh(await load.bin(`./assets/cast/${all[id].file}`, all[id].bytes ?? 1e6)); } catch (e) { console.warn(`${id} has no mesh and will not be seen:`, e.message); } const far = all[id].far, name = far?.mesh ?? far?.file; if (name) try { F.far[id] = mesh(await load.bin(`./assets/cast/${name}`, far.size ?? far.bytes ?? 1e5)); } catch (e) { console.warn(`${id} has no far mesh:`, e.message); } } } catch (e) { console.warn('cast assets not ready, using stand-ins:', e.message); }
  const capsule = (() => { const v = [], ix = [], R = 12, S = 16; for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const a = i/R*Math.PI, b = j/S*Math.PI*2, y = Math.cos(a), r = Math.sin(a); v.push([r*Math.cos(b)*.3, (y > 0 ? 1.42 : .3)+y*.3, r*Math.sin(b)*.3, r*Math.cos(b), y, r*Math.sin(b), Math.abs(b-Math.PI/2) < .5 && i > 1 && i < 5 ? 1 : 0]); if (i < R && j < S) { const k = i*(S+1)+j; ix.push(k, k+1, k+S+1, k+1, k+S+2, k+S+1); } }
    const buf = new ArrayBuffer(v.length*28), d = new DataView(buf); v.forEach((q, i) => { const o = i*28; for (let k = 0; k < 3; k++) { d.setFloat32(o+k*4, q[k], true); d.setInt8(o+12+k, q[3+k]*127); } d.setUint8(o+15, 255); d.setUint8(o+16, q[6]); d.setUint8(o+24, 255); }); return G.mesh(new Uint8Array(buf), new Uint32Array(ix), 28, attrs); })();
  const standIn = { hero: [[.80, .77, .70, .5], [1.6, .55, .12]], choir: [[.62, .20, .16, .8], [.1, .9, 1.1]], civ: [[.16, .20, .26, .9], [0, 0, 0]] };
  // ---- skin matrices: once per actor and picture, kept on the actor with last picture's, so we know who moves fast
  const place = m4.id(), spot = (S, J, i, o, at) => { const m = i*16, x = J[i*3], y = J[i*3+1], z = J[i*3+2]; for (let k = 0; k < 3; k++) o[at+k] = S[m+k]*x+S[m+4+k]*y+S[m+8+k]*z+S[m+12+k]; }, q0 = new Float32Array(3), q1 = new Float32Array(3), KEY = ['head', 'chest', 'hips', 'handL', 'handR', 'footL', 'footR'], GROUNDED = ['footL', 'footR', 'toeL', 'toeR', 'shinL', 'shinR', 'hips'], SIZE = [.12, .12, .085, .085, .10, .10, .23];
  // a machine has joints but none of ours by name, and a thing on a table has none at all: never count on hips and feet without asking
  const human = b => !!b?.J && b.index?.hips !== undefined, some = (b, most) => { const n = Math.min(MOST, b.J.length/3 | 0), k = Math.min(n, most); return Array.from({ length: k }, (_, i) => Math.floor(i*n/k)); };
  const keyBones = b => human(b) ? KEY.map(n => b.index[n]).filter(i => i !== undefined) : some(b, 10), groundBones = b => human(b) ? GROUNDED.map(q => b.index[q] ?? b.index.hips) : some(b, 7);
  // Everything from here on runs for every figure in every picture and makes nothing that has to be collected again. A decimal number given to a function or returned by one can become an
  // object, so points, sizes and speeds stay in locals and in fixed arrays: a.swift is an array of one, and Math.sqrt is used because Math.hypot always makes some.
  // A small function written inside another one that uses its variables costs an object too, every time the outer one runs, so the rare work (keyBones, groundBones, dress) stands on its own
  F.matrices = a => {
    const now = W.post?.frames ?? 0, frame = W.frame; let S = a.skin; if (!S) { S = a.skin = new Float32Array(MOST*16); a.skin0 = new Float32Array(MOST*16); a.swift = new Float64Array(1); a.skinAt = -1; a.skinFrame = -9; } if (a.skinAt === now && a.skinFrame === frame) return S;
    S = a.skin0; a.skin0 = a.skin; a.skin = S; const near = frame-a.skinFrame < 3; a.skinAt = now; a.skinFrame = frame; const p = a.p, yaw = a.yaw, s = Math.sin(yaw), c = Math.cos(yaw), k = a.scale ?? 1; place[0] = place[10] = c*k; place[2] = -s*k; place[8] = s*k; place[5] = k; place[12] = p[0]; place[13] = p[1]; place[14] = p[2];
    const b = a.body, T = a.skin0; if (b) b.write(place, S); else S.set(place, 0); F.stats.skins++;
    // the furthest any joint has gone since the last picture, in metres
    let far = near ? 0 : 1; if (near && b?.J) { const ids = b.keyBones ??= keyBones(b); for (let j = 0; j < ids.length; j++) { spot(S, b.J, ids[j], q0, 0); spot(T, b.J, ids[j], q1, 0); const x = q0[0]-q1[0], y = q0[1]-q1[1], z = q0[2]-q1[2], q = x*x+y*y+z*z; if (q > far) far = q; } far = Math.sqrt(far); } else if (near) { const x = S[12]-T[12], y = S[13]-T[13], z = S[14]-T[14]; far = Math.sqrt(x*x+y*y+z*z); } a.swift[0] = far; return S; };
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h^s.charCodeAt(i), 16777619); return h >>> 0; };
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
  const gather = actors => { let n = 0; const e = W.cam.p; for (let i = 0; i < actors.length; i++) { const a = actors[i], p = a.p; if (a.hidden) continue; mid[0] = p[1]+.5; if (!seen(a)) continue; const x = p[0]-e[0], y = p[1]-e[1], z = p[2]-e[2], d = Math.sqrt(x*x+y*y+z*z); if (d > 55 || n === CROWD && d >= how[CROWD-1]) continue; let j = n < CROWD ? n++ : CROWD-1; while (j > 0 && how[j-1] > d) { how[j] = how[j-1]; who[j] = who[j-1]; j--; } how[j] = d; who[j] = a; }
    const D = crowd.data; crowd.n = n; for (let i = 0; i < n; i++) { const a = who[i], o = i*SPOTS*4, S = F.matrices(a), b = a.body?.J ? a.body : null, man = human(b), ids = b ? b.groundBones ??= groundBones(b) : null, big = Math.min(.3, (a.r ?? .3)*.4); D[o] = a.p[0]; D[o+1] = a.p[1]+.35; D[o+2] = a.p[2]; D[o+3] = 1; for (let j = 0; j < 7; j++) { const t = o+4+j*4; if (b && ids.length) spot(S, b.J, ids[j%ids.length], D, t); else { D[t] = a.p[0]; D[t+1] = a.p[1]+(a.body ? .06 : .15+j*.1); D[t+2] = a.p[2]; } D[t+3] = b && !man ? big : (b || !a.body ? SIZE[j] : big*.6)*(a.scale ?? 1); } } };
  const own = { vp: null, rows: null, pal: null, glow: null, kinds: null }, focus = [0, 0, 0], cast = { vp: null, rows: null };
  const single = n => ({ at: prog.u[n]?.loc ?? null, v: new Float32Array(1) }), flash = single('flash'), seams = single('seams'), moving = single('moving'), edge = single('edge'), send = q => gl.uniform1fv(q.at, q.v);
  F.draw = (vp, actors) => {
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); own.vp = vp; const t = F.stats; t.draws = t.tris = 0; const px = .5*W.G.canvas.height/Math.tan((W.cam.fov ?? 1)/2), e = W.cam.p; look(vp); gather(actors);
    for (let i = 0; i < actors.length; i++) { const a = actors[i], p = a.p; if (a.hidden || a.faded > .98) continue; mid[0] = p[1]+(a.h ?? 1.8)*.5; if (!seen(a)) continue; const x = p[0]-e[0], y = p[1]+1-e[1], z = p[2]-e[2], d = Math.max(.5, Math.sqrt(x*x+y*y+z*z)), m = d > FAR && a.body && F.far[a.figure] || F.meshOf(a); if (!m || m.count === 0) continue; F.palette(a); own.rows = rows(F.matrices(a)); own.pal = a.pal; own.glow = a.glow; own.kinds = a.kinds;
      const k = a.swift[0]*px/d; flash.v[0] = a.flash ?? 0; seams.v[0] = a.seams ?? 1; moving.v[0] = k < .35 ? 0 : (FAST-1)*Math.min(1, (k-.35)/.9); edge.v[0] = a === W.hero ? 1.7 : .8;
      focus[0] = p[0]; focus[1] = p[1]+1; focus[2] = p[2]; G.use(prog, W.light.uniforms(focus)); G.set(prog, own); send(flash); send(seams); send(moving); send(edge); const thin = a.faded > .02; if (thin) { gl.enable(gl.SAMPLE_COVERAGE); gl.sampleCoverage(1-a.faded, false); } m.draw(); if (thin) gl.disable(gl.SAMPLE_COVERAGE); t.draws++; t.tris += m.count/3; } };
  F.part = (vp, mesh, skin, a, glow = 1) => { F.palette(a); own.vp = vp; own.rows = rows(skin); own.pal = a.pal; own.glow = a.glow; own.kinds = a.kinds; flash.v[0] = moving.v[0] = 0; seams.v[0] = glow; edge.v[0] = .8; focus[0] = skin[12]; focus[1] = skin[13]; focus[2] = skin[14];
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); G.use(prog, W.light.uniforms(focus)); G.set(prog, own); send(flash); send(seams); send(moving); send(edge); mesh.draw(); };
  F.drawDepth = (vp, actors) => { cast.vp = vp; for (let i = 0; i < actors.length; i++) { const a = actors[i]; if (a.hidden) continue; cast.rows = rows(F.matrices(a)); const m = a.body && F.far[a.figure] || F.meshOf(a); if (!m) continue; G.use(depth, cast); m.draw(); } };
  return F;
}
