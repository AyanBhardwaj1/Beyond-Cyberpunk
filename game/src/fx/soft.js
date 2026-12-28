// Things without hard edges, drawn after the picture is resolved so they can read its depth: steam, canal mist, torch beams.
import { COMMON, DEPTH, CLEAR } from './glsl.js';
import { FULL } from '../engine/gl.js';
import { rng } from '../engine/math.js';
export const SOFT = 40, BEAMS = 12;
function noise(G) {        // four different tileable cloud patterns in one small texture
  const { gl } = G, n = 128, d = new Uint8Array(n*n*4), r = rng(91); for (let c = 0; c < 4; c++) { const f = new Float32Array(n*n); let amp = 1, sum = 0; for (let k = 4; k <= 32; k *= 2) { const g = Float32Array.from({ length: k*k }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x/n*k, v = y/n*k, i = u|0, j = v|0; let a = u-i, b = v-j; a = a*a*(3-2*a); b = b*b*(3-2*b); const p = g[j*k+i], q = g[j*k+(i+1)%k], s = g[(j+1)%k*k+i], t = g[(j+1)%k*k+(i+1)%k]; f[y*n+x] += amp*(p+(q-p)*a+(s-p)*b+(p-q-s+t)*a*b); } sum += amp; amp *= .55; } for (let i = 0; i < n*n; i++) d[i*4+c] = 255*f[i]/sum; }
  return G.tex(n, n, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, data: d, wrap: gl.REPEAT, mips: true });
}
// A: foot of the plume or middle of the bank, kind (0 steam, 1 mist). B: half width, height, seed, strength. Four slices tall, so light can change with height.
const SOFT_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;${COMMON}uniform vec3 wind;out vec2 q;out vec3 col;out float vz;flat out vec4 k;
void main(){q=vec2((gl_VertexID&1)*2-1,float(gl_VertexID>>1)/4.);vec3 to=A.xyz-eye;to.y=0.;float d=length(to);to/=max(d,1e-3);vec3 side=vec3(-to.z,0.,to.x),p=A.xyz;bool mist=A.w>.5;
if(mist)p+=side*q.x*B.x+vec3(0.,(q.y-.18)*B.y,0.);else p+=side*q.x*B.x*mix(1.1,2.9,q.y)+vec3(0.,q.y*B.y,0.)+vec3(wind.x,0.,wind.z)*q.y*q.y*1.1;
k=vec4(A.w,B.z,B.w,d);vec3 L=lit(p,2.2);L=mix(L,vec3(dot(L,vec3(.3,.55,.15))),mist?.15:.38);col=L*clear(p)*B.w*smoothstep(2.,mist?9.:4.5,d)*(mist?smoothstep(.62,.22,abs(eye.y-p.y)/length(p-eye)):1.);vz=dot(p-eye,camF);gl_Position=vp*vec4(p,1.);}`;
const SOFT_FS = `${DEPTH}uniform sampler2D cloud;uniform float T;uniform vec2 res;in vec2 q;in vec3 col;in float vz;flat in vec4 k;out vec4 o;
void main(){float behind=metres(gl_FragCoord.xy*res)-vz;if(behind<0.)discard;float x=abs(q.x),y=q.y,a;
if(k.x<.5){vec2 u=vec2(q.x*.17+k.y,y*.34-T*.085+k.y*3.);vec4 w=texture(cloud,u*.8);u+=(w.xy-.5)*vec2(.22,.12);float n=texture(cloud,u*vec2(1.5,.8)).z*.68+texture(cloud,u*vec2(3.1,1.9)+vec2(0.,-T*.05)).w*.32;
a=smoothstep(.16+y*.14,.98,n+.08*(1.-x))*exp(-x*x*(3.4-1.6*y))*smoothstep(1.,.45,x)*smoothstep(0.,.22,y)*pow(1.-y,1.25)*.92;}
else{vec2 u=vec2(q.x*.36+k.y+T*.012,y*.16+k.y);vec4 w=texture(cloud,u*1.3-vec2(T*.006,0.));float n=texture(cloud,u+(w.zw-.5)*.14).x*.7+w.y*.3;a=smoothstep(.34,.86,n+.14)*smoothstep(1.,.35,x)*smoothstep(.17,.46,y)*pow(max(0.,1.-y),1.5)*1.9;}
a*=smoothstep(0.,k.x<.5?.5:1.1,behind);o=vec4(col*a,a*.30*k.z);}`;
// torch beam: the far wall of a cone, with the light inside added up along the view ray, plus the pool it throws on surfaces.
// All beams are added up in a picture of half size first (rgb: light in the air, a: light on surfaces), so their sum has a ceiling
// however many cross, and so a beam that fills the screen stays cheap. A beam fades when the eye is inside it or looks down its throat.
const BEAM_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;${COMMON}flat out vec4 a,b,c;flat out float air;out vec3 wp;
void main(){a=A;b=B;c=C;{vec3 q=eye-A.xyz;float z=dot(q,B.xyz),g=length(q-B.xyz*z)/max(z*tan(B.w),.25);air=(1.-.85*smoothstep(1.9,.7,g)*step(0.,z)*smoothstep(A.w*1.5,A.w*.8,z))*(1.-.6*smoothstep(.55,.95,dot(normalize(q),B.xyz)));}int s=gl_VertexID/6,v=gl_VertexID%6;float h=tan(B.w)*A.w*1.12;vec3 d=B.xyz,x=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),y=cross(d,x);
float g0=float(s)*.5236,g1=float(s+1)*.5236;vec3 e=A.xyz+d*A.w,p0=e+(x*cos(g0)+y*sin(g0))*h,p1=e+(x*cos(g1)+y*sin(g1))*h,p=v==0?A.xyz-d*.05:v==1?p1:v==2?p0:v==3?e:v==4?p0:p1;wp=p;gl_Position=vp*vec4(p,1.);}`;
const BEAM_FS = `${DEPTH}uniform sampler2D cloud;uniform vec3 eye,camF,him;uniform float T,fogDen;uniform vec2 res;flat in vec4 a,b,c;flat in float air;in vec3 wp;out vec4 o;
${CLEAR}// which way the surface at a pixel faces. On each axis the neighbour nearer in depth counts, so an edge keeps the direction of its own side
vec3 facingAt(vec2 u){vec2 e=res*2.;vec3 P=worldAt(u),a=worldAt(u+vec2(e.x,0.))-P,b=P-worldAt(u-vec2(e.x,0.)),c=worldAt(u+vec2(0.,e.y))-P,d=P-worldAt(u-vec2(0.,e.y));if(dot(b,b)<dot(a,a))a=b;if(dot(d,d)<dot(c,c))c=d;return normalize(cross(a,c));}
void main(){vec2 uv=(floor(gl_FragCoord.xy)*2.+.5)*res;vec3 rd=normalize(wp-eye);float far=metres(uv)/max(dot(rd,camF),.05),ct=cos(b.w),tn=tan(b.w);vec3 co=eye-a.xyz;
// stretch of the view ray that lies inside the cone
float dv=dot(rd,b.xyz),cv=dot(co,b.xyz),A=dv*dv-ct*ct,B=2.*(dv*cv-dot(rd,co)*ct*ct),D=cv*cv-dot(co,co)*ct*ct,q=B*B-4.*A*D;if(q<0.||abs(A)<1e-6)discard;q=sqrt(q);float r0=(-B-q)/(2.*A),r1=(-B+q)/(2.*A),lo=min(r0,r1),hi=max(r0,r1),t0,t1;
if(A>0.){if(dv>0.){t0=hi;t1=1e4;}else{t0=-1e4;t1=lo;}}else{t0=lo;t1=hi;if(cv+dv*(lo+hi)*.5<0.)discard;}
t0=max(t0,0.);if(abs(dv)>1e-3){float e=(a.w-cv)/dv;if(dv>0.)t1=min(t1,e);else t0=max(t0,e);}float t2=min(t1,far),sum=0.;
if(t2>t0){float st=(t2-t0)/7.,wide=min(1.,256./(a.w*a.w));for(int i=0;i<7;i++){vec3 p=eye+rd*(t0+st*(float(i)+.5));vec3 r=p-a.xyz;float z=dot(r,b.xyz),g=length(r-b.xyz*z)/max(z*tn,1e-3);float n=texture(cloud,p.xz*.11+vec2(p.y*.09+T*.02,-T*.015)).x;sum+=pow(max(0.,1.-g),2.4)*(.15+1.7*n)/(1.+z*z*.055*wide)*smoothstep(a.w,a.w*.55,z);}sum*=min(st,.8);}
vec3 col=c.rgb*sum*.024*air;float pool=0.;
if(far>t0-.2&&far<t1+.3){vec3 p=eye+rd*far,r=p-a.xyz;float z=dot(r,b.xyz),g=length(r-b.xyz*z)/max(z*tn,1e-3);if(z>0.&&z<a.w&&g<1.){vec3 n=facingAt(uv);if(dot(n,rd)>0.)n=-n;pool=c.g*smoothstep(1.,.62,g)*(.6+.4*smoothstep(.6,.2,g))*(.12+max(0.,-dot(n,normalize(r))))*2.6/(1.+z*z*.10*min(1.,256./(a.w*a.w)))*smoothstep(a.w,a.w*.6,z);pool/=1.+pool*.5;}}
// on the hero himself both count for less, so he stays a dark figure in a bright pool
{vec3 m=eye+rd*far-him;float h=smoothstep(.72,.5,length(m.xz))*smoothstep(.04,.16,m.y)*step(m.y,2.3);pool*=1.-.6*h;col*=1.-.75*h;}
// a floodlight (seed below 0) also has to show on black, wet ground, where multiplying alone does nothing
if(c.a<0.){pool*=4.;col=col*2.5+c.rgb*pool*.007;}o=vec4(col*fogClear(wp),pool);}`;
// lays the sum over the picture. Each pixel takes the half-size texels that lie at its own depth, so nothing glows past an outline.
// Light in the air can never add more than AIR; light on a surface multiplies what is there, at most 1+LIT times, so cloth keeps its colour.
const LAY_FS = `${DEPTH}uniform sampler2D sum;uniform vec2 res,hres;in vec2 uv;out vec4 o;const float AIR=.058,LIT=1.15;
void main(){vec2 q=uv/hres-.5,f=fract(q);ivec2 b=ivec2(floor(q)),top=textureSize(sum,0)-1;float z=metres(uv),w=0.;vec4 s=vec4(0.);
for(int i=0;i<4;i++){ivec2 k=ivec2(i&1,i>>1),t=clamp(b+k,ivec2(0),top);vec2 m=mix(1.-f,f,vec2(k));float d=metres((vec2(t)*2.+.5)*res),g=(m.x*m.y+.02)/(.006+abs(d-z)/z);s+=texelFetch(sum,t,0)*g;w+=g;}
s/=w;float l=dot(s.rgb,vec3(.3,.5,.2)),p=LIT*(1.-exp(-s.a*.9/LIT));if(l+p<2e-4)discard;o=vec4(s.rgb/(1.+l/AIR)+vec3(.003,.005,.006)*p,1.+p);}`;
export function createSoft(W, sky, common) {
  const { G } = W, { gl } = G, P = G.program('soft', SOFT_VS, SOFT_FS), Q = G.program('beam', BEAM_VS, BEAM_FS), L = G.program('beamsum', FULL, LAY_FS), cloud = noise(G), data = new Float32Array(SOFT*8), beams = new Float32Array(BEAMS*12), solid = W.city.solid; let n = 0, m = 0, tick = 0;
  const vao = (stride, vecs, bytes) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); for (let i = 0; i < vecs; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return { v, b }; }, SV = vao(32, 2, data.byteLength), BV = vao(48, 3, beams.byteLength);
  // where steam rises: the city's vents, or a few spots of our own by street lamps until it has them
  const src = [], r = rng(5), vents = W.city.points?.vents; if (vents?.length) for (const v of vents) { const p = v.p ?? v; src.push([p[0], p[1], p[2], 0, .55+r()*.5, 3+r()*2.6, r(), 1.1]); } else W.city.lamps.forEach((l, i) => { if (l.kind !== 'lamp' || i%3) return; const x = l.p[0]+1.6, z = l.p[2]+.8, g = solid.ground(x, l.p[1], z, 20); if (g) src.push([x, g.p[1], z, 0, .5+r()*.45, 2.8+r()*2.2, r(), 1]); });
  for (const b of solid.boxes) if (b.kind === 'water' && !b.off) { const L = Math.max(...[b.h[0], b.h[2]]), u = b.h[0] > b.h[2] ? 0 : 1, k = Math.max(1, Math.min(14, Math.round(L/6))); for (let i = 0; i < k; i++) { const s = ((i+.3+r()*.4)/k*2-1)*L, e = (r()-.5)*.8*(u ? b.h[0] : b.h[2]), lx = u ? e : s, lz = u ? s : e; src.push([b.c[0]+lx*b.cos+lz*b.sin, b.c[1]+b.h[1]+.1, b.c[2]-lx*b.sin+lz*b.cos, 1, 5+r()*4, 1.5+r()*1.3, r(), .8]); } }
  const order = new Int32Array(SOFT), dist = new Float32Array(SOFT), own = { wind: null, cloud, res: null, depthMap: null, nearFar: null, inv: null, hres: new Float32Array(2), sum: null, him: new Float32Array(3) }; let half = null;
  const A = { own, sources: src.length, get count() { return n; }, get beams() { return m; }, list: beams,
    update() { if (tick++%12) return; const c = W.cam.p; n = 0; for (let i = 0; i < src.length; i++) { const s = src[i], q = (s[0]-c[0])**2+(s[1]-c[1])**2+(s[2]-c[2])**2; if (q > 5200) continue; let j = n < SOFT ? n++ : q < dist[SOFT-1] ? SOFT-1 : -1; if (j < 0) continue; while (j > 0 && dist[j-1] > q) { dist[j] = dist[j-1]; order[j] = order[j-1]; j--; } dist[j] = q; order[j] = i; }
      for (let i = 0; i < n; i++) { const s = src[order[i]], fade = i > SOFT-6 ? (SOFT-i)/6 : 1; for (let k = 0; k < 8; k++) data[i*8+k] = s[k]; data[i*8+7] = s[7]*fade*Math.min(1, (5200-dist[i])/1600); } gl.bindBuffer(gl.ARRAY_BUFFER, SV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); },
    clearBeams() { m = 0; },
    // where the next beam goes in `list`: place, reach, direction, half angle, colour, seed. -1 when there are enough
    beam() { return m < BEAMS ? m++*12 : -1; },
    // makes the half-size picture and points drawing at it, empty
    halve(w, h) { const hw = Math.max(1, (w+1)>>1), hh = Math.max(1, (h+1)>>1); if (!half || half.w !== hw || half.h !== hh) { G.free(half); half = G.target(G.tex(hw, hh, { filter: gl.NEAREST })); own.sum = half.tex; }
      // half-size texel i stands for full-size pixel 2i, so its width in screen units is twice that of a pixel, whether or not the size is even
      own.hres[0] = 2/w; own.hres[1] = 2/h; G.bind(half); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.viewport(0, 0, w/2, h/2); },
    // `back` points drawing at the picture again
    plumes() { if (n) { G.use(P, common); G.set(P, own); gl.bindVertexArray(SV.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, n); } },
    draw(back, w, h) { if (!m) return; const H = W.hero?.p; if (H) for (let i = 0; i < 3; i++) own.him[i] = H[i]; A.halve(w, h);
      gl.bindBuffer(gl.ARRAY_BUFFER, BV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, beams, 0, m*12); G.use(Q, common); G.set(Q, own); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.bindVertexArray(BV.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 72, m); gl.disable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      back(); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); G.use(L, common); G.set(L, own); G.full(); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); } };
  return A;
}
