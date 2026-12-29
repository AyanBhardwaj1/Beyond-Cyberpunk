// Things without hard edges: steam, canal mist, torch beams. All of them go into the small picture of low.js.
import { COMMON, CLEAR } from './glsl.js';
import { LOW } from './low.js';
import { rng } from '../engine/math.js';
export const SOFT = 24, BEAMS = 12, PUFFS = 12;
function noise(G) {        // four different tileable cloud patterns in one small texture
  const { gl } = G, n = 128, d = new Uint8Array(n*n*4), r = rng(91); for (let c = 0; c < 4; c++) { const f = new Float32Array(n*n); let amp = 1, sum = 0; for (let k = 4; k <= 32; k *= 2) { const g = Float32Array.from({ length: k*k }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x/n*k, v = y/n*k, i = u|0, j = v|0; let a = u-i, b = v-j; a = a*a*(3-2*a); b = b*b*(3-2*b); const p = g[j*k+i], q = g[j*k+(i+1)%k], s = g[(j+1)%k*k+i], t = g[(j+1)%k*k+(i+1)%k]; f[y*n+x] += amp*(p+(q-p)*a+(s-p)*b+(p-q-s+t)*a*b); } sum += amp; amp *= .55; } for (let i = 0; i < n*n; i++) d[i*4+c] = 255*f[i]/sum; }
  return G.tex(n, n, { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, data: d, wrap: gl.REPEAT, mips: true });
}
// A: foot of the plume or middle of the bank, kind (0 steam, 1 mist, 2 a puff low over the ground). B: half width, height, seed, strength. Four slices tall, so light can change with height.
const SOFT_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;${COMMON}uniform vec3 wind;uniform float dry;out vec2 q;out vec3 col;out vec3 vz;flat out vec4 k;
void main(){q=vec2((gl_VertexID&1)*2-1,float(gl_VertexID>>1)/4.);vec3 to=A.xyz-eye;to.y=0.;float d=length(to);to/=max(d,1e-3);vec3 side=vec3(-to.z,0.,to.x),p=A.xyz;bool puff=A.w>1.5,mist=A.w>.5&&!puff;
if(puff)p+=side*q.x*B.x+vec3(0.,(q.y-.08)*B.y,0.);else if(mist)p+=side*q.x*B.x+vec3(0.,(q.y-.18)*B.y,0.);else p+=side*q.x*B.x*mix(1.1,2.9,q.y)+vec3(0.,q.y*B.y,0.)+vec3(wind.x,0.,wind.z)*q.y*q.y*1.1;
k=vec4(A.w,B.z,B.w,d);vec3 L=lit(p,2.2);L=mix(L,vec3(dot(L,vec3(.3,.55,.15))),mist?.15:puff?.38+.40*dry:.38);if(puff)L*=mix(vec3(1.),vec3(.47,.39,.29),dry);col=L*clear(p)*B.w*smoothstep(puff?.7:2.,mist?9.:puff?2.4:4.5,d)*(mist?smoothstep(.62,.22,abs(eye.y-p.y)/length(p-eye)):1.);vz=p-eye;gl_Position=vp*vec4(p,1.);}`;
const SOFT_FS = `${LOW}uniform sampler2D cloud;uniform float T;in vec2 q;in vec3 col;in vec3 vz;flat in vec4 k;out vec4 o;
void main(){float behind=farHere()-length(vz);if(behind<0.)discard;float x=abs(q.x),y=q.y,a;
if(k.x<.5){vec2 u=vec2(q.x*.17+k.y,y*.34-T*.085+k.y*3.);vec4 w=texture(cloud,u*.8);u+=(w.xy-.5)*vec2(.22,.12);float n=texture(cloud,u*vec2(1.5,.8)).z*.68+texture(cloud,u*vec2(3.1,1.9)+vec2(0.,-T*.05)).w*.32;
a=smoothstep(.16+y*.14,.98,n+.08*(1.-x))*exp(-x*x*(3.4-1.6*y))*smoothstep(1.,.45,x)*smoothstep(0.,.22,y)*pow(1.-y,1.25)*.92;}
else if(k.x>1.5){vec2 u=vec2(q.x*.21+k.y,y*.16+k.y*2.3-T*.02);vec4 w=texture(cloud,u);float n=texture(cloud,u*2.1+(w.zw-.5)*.2).x*.6+w.y*.4,e=x*x+y*y*.85;a=smoothstep(.30,.80,n+.34*(1.-e))*smoothstep(1.,.18,e)*smoothstep(0.,.16,y)*1.15;}
else{vec2 u=vec2(q.x*.36+k.y+T*.012,y*.16+k.y);vec4 w=texture(cloud,u*1.3-vec2(T*.006,0.));float n=texture(cloud,u+(w.zw-.5)*.14).x*.7+w.y*.3;a=smoothstep(.34,.86,n+.14)*smoothstep(1.,.35,x)*smoothstep(.17,.46,y)*pow(max(0.,1.-y),1.5)*1.9;}
a*=smoothstep(0.,k.x<.5?.5:k.x>1.5?.35:1.1,behind);o=vec4(col*a,min(a*(k.x>1.5?1.25:.30)*k.z,.9));}`;
// torch beam: the far wall of a cone, with the light inside added up along the view ray, plus the pool it throws on surfaces.
// rgb: light in the air, never more than AIR for one beam. a: light on surfaces. A beam fades when the eye is inside it or looks down its throat.
const BEAM_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;${COMMON}flat out vec4 a,b,c;flat out float air;flat out int steps;out vec3 wp;
void main(){a=A;b=B;c=C;steps=distance(eye,A.xyz+B.xyz*A.w*.4)>32.?3:6;{vec3 q=eye-A.xyz;float z=dot(q,B.xyz),g=length(q-B.xyz*z)/max(z*tan(B.w),.25);air=(1.-.85*smoothstep(1.9,.7,g)*step(0.,z)*smoothstep(A.w*1.5,A.w*.8,z))*(1.-.6*smoothstep(.55,.95,dot(normalize(q),B.xyz)));}int s=gl_VertexID/6,v=gl_VertexID%6;float h=tan(B.w)*A.w*1.12;vec3 d=B.xyz,x=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),y=cross(d,x);
float g0=float(s)*.5236,g1=float(s+1)*.5236;vec3 e=A.xyz+d*A.w,p0=e+(x*cos(g0)+y*sin(g0))*h,p1=e+(x*cos(g1)+y*sin(g1))*h,p=v==0?A.xyz-d*.05:v==1?p1:v==2?p0:v==3?e:v==4?p0:p1;wp=p;gl_Position=vp*vec4(p,1.);}`;
const BEAM_FS = `${LOW}uniform sampler2D cloud;uniform vec3 eye,him;uniform float T,fogDen;const float AIR=.045;flat in vec4 a,b,c;flat in float air;flat in int steps;in vec3 wp;out vec4 o;
${CLEAR}// which way the surface at a pixel faces. On each axis the neighbour nearer in depth counts, so an edge keeps the direction of its own side
// The small picture of distances is enough for that: a line of sight one texel on is this one plus its slope
vec3 facingAt(vec3 rd,vec3 X,vec3 Y,float s){ivec2 i=ivec2(gl_FragCoord.xy),m=textureSize(lowDepth,0)-1;vec3 P=rd*s,a=(rd+X)*texelFetch(lowDepth,min(i+ivec2(1,0),m),0).a-P,b=P-(rd-X)*texelFetch(lowDepth,max(i-ivec2(1,0),ivec2(0)),0).a,c=(rd+Y)*texelFetch(lowDepth,min(i+ivec2(0,1),m),0).a-P,d=P-(rd-Y)*texelFetch(lowDepth,max(i-ivec2(0,1),ivec2(0)),0).a;if(dot(b,b)<dot(a,a))a=b;if(dot(d,d)<dot(c,c))c=d;return normalize(cross(a,c));}
void main(){vec3 rd=normalize(wp-eye),X=dFdx(rd),Y=dFdy(rd);float far=farHere(),ct=cos(b.w),tn=tan(b.w);vec3 co=eye-a.xyz;
// stretch of the view ray that lies inside the cone
float dv=dot(rd,b.xyz),cv=dot(co,b.xyz),A=dv*dv-ct*ct,B=2.*(dv*cv-dot(rd,co)*ct*ct),D=cv*cv-dot(co,co)*ct*ct,q=B*B-4.*A*D;if(q<0.||abs(A)<1e-6)discard;q=sqrt(q);float r0=(-B-q)/(2.*A),r1=(-B+q)/(2.*A),lo=min(r0,r1),hi=max(r0,r1),t0,t1;
if(A>0.){if(dv>0.){t0=hi;t1=1e4;}else{t0=-1e4;t1=lo;}}else{t0=lo;t1=hi;if(cv+dv*(lo+hi)*.5<0.)discard;}
t0=max(t0,0.);if(abs(dv)>1e-3){float e=(a.w-cv)/dv;if(dv>0.)t1=min(t1,e);else t0=max(t0,e);}float t2=min(t1,far),sum=0.;
if(t2>t0){float st=(t2-t0)/float(steps),n=0.,wide=min(1.,256./(a.w*a.w));for(int i=0;i<steps;i++){vec3 p=eye+rd*(t0+st*(float(i)+.5));vec3 r=p-a.xyz;float z=dot(r,b.xyz),g=length(r-b.xyz*z)/max(z*tn,1e-3);if((i&1)==0)n=textureLod(cloud,p.xz*.11+vec2(p.y*.09+T*.02,-T*.015),0.).x;float x=max(0.,1.-g);sum+=x*x*(.55+.45*x)*(.15+1.7*n)/(1.+z*z*.055*wide)*smoothstep(a.w,a.w*.55,z);}sum*=min(st,.8);}
vec3 col=c.rgb*sum*.024*air;float pool=0.;
if(far>t0-.2&&far<t1+.3){vec3 p=eye+rd*far,r=p-a.xyz;float z=dot(r,b.xyz),g=length(r-b.xyz*z)/max(z*tn,1e-3);if(z>0.&&z<a.w&&g<1.){vec3 n=facingAt(rd,X,Y,far);if(dot(n,rd)>0.)n=-n;pool=c.g*smoothstep(1.,.62,g)*(.6+.4*smoothstep(.6,.2,g))*(.12+max(0.,-dot(n,normalize(r))))*2.6/(1.+z*z*.10*min(1.,256./(a.w*a.w)))*smoothstep(a.w,a.w*.6,z);pool/=1.+pool*.5;}}
// on the hero himself both count for less, so he stays a dark figure in a bright pool
{vec3 m=eye+rd*far-him;float h=smoothstep(.72,.5,length(m.xz))*smoothstep(.04,.16,m.y)*step(m.y,2.3);pool*=1.-.6*h;col*=1.-.75*h;}
// a floodlight (seed below 0) also has to show on black, wet ground, where multiplying alone does nothing
if(c.a<0.){pool*=4.;col=col*2.5+c.rgb*pool*.007;}col*=fogClear(wp);o=vec4(col/(1.+dot(col,vec3(.3,.5,.2))/AIR),pool);}`;
export function createSoft(W, sky, common) {
  const { G } = W, { gl } = G, P = G.program('soft', SOFT_VS, SOFT_FS), Q = G.program('beam', BEAM_VS, BEAM_FS), cloud = noise(G), data = new Float32Array((SOFT+PUFFS)*8), puffs = new Float32Array(PUFFS*12), beams = new Float32Array(BEAMS*12), solid = W.city.solid; let n = 0, m = 0, tick = 0, alive = 0, next = 0;
  const vao = (stride, vecs, bytes) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); for (let i = 0; i < vecs; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return { v, b }; }, SV = vao(32, 2, data.byteLength), BV = vao(48, 3, beams.byteLength);
  // where steam rises: the city's vents, or a few spots of our own by street lamps until it has them
  const src = [], r = rng(5), vents = W.city.points?.vents; if (vents?.length) for (const v of vents) { const p = v.p ?? v; src.push([p[0], p[1], p[2], 0, .55+r()*.5, 3+r()*2.6, r(), 1.1]); } else W.city.lamps.forEach((l, i) => { if (l.kind !== 'lamp' || i%3) return; const x = l.p[0]+1.6, z = l.p[2]+.8, g = solid.ground(x, l.p[1], z, 20); if (g) src.push([x, g.p[1], z, 0, .5+r()*.45, 2.8+r()*2.2, r(), 1]); });
  for (const b of solid.boxes) if (b.kind === 'water' && !b.off) { const L = Math.max(...[b.h[0], b.h[2]]), u = b.h[0] > b.h[2] ? 0 : 1, k = Math.max(1, Math.min(14, Math.round(L/6))); for (let i = 0; i < k; i++) { const s = ((i+.3+r()*.4)/k*2-1)*L, e = (r()-.5)*.8*(u ? b.h[0] : b.h[2]), lx = u ? e : s, lz = u ? s : e; src.push([b.c[0]+lx*b.cos+lz*b.sin, b.c[1]+b.h[1]+.1, b.c[2]-lx*b.sin+lz*b.cos, 1, 5+r()*4, 1.5+r()*1.3, r(), .8]); } }
  const order = new Int32Array(SOFT), dist = new Float32Array(SOFT), own = { dry: 0, wind: null, cloud, res: null, depthMap: null, nearFar: null, inv: null, lowDepth: null, him: new Float32Array(3) };
  const A = { own, sources: src.length, get count() { return n+alive; }, get beams() { return m; }, list: beams,
    // the mist over the canals is a thing of the night: the sun burns it off
    update() { if (tick++%12) return; const c = W.cam.p, veil = Math.max(0, 1-1.04*(W.light.day?.k ?? 0)); n = 0; for (let i = 0; i < src.length; i++) { const s = src[i], q = (s[0]-c[0])**2+(s[1]-c[1])**2+(s[2]-c[2])**2; if (q > 5200 || veil < .02 && s[3] > .5) continue; let j = n < SOFT ? n++ : q < dist[SOFT-1] ? SOFT-1 : -1; if (j < 0) continue; while (j > 0 && dist[j-1] > q) { dist[j] = dist[j-1]; order[j] = order[j-1]; j--; } dist[j] = q; order[j] = i; }
      for (let i = 0; i < n; i++) { const s = src[order[i]], fade = i > SOFT-6 ? (SOFT-i)/6 : 1; for (let k = 0; k < 8; k++) data[i*8+k] = s[k]; data[i*8+7] = s[7]*fade*Math.min(1, (5200-dist[i])/1600)*(s[3] > .5 ? veil : 1); } gl.bindBuffer(gl.ARRAY_BUFFER, SV.b); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n*8); },
    // a low cloud of dust or spray that spreads, thins and is gone: place on the ground, drift, half width, strength, life in seconds. The oldest makes room
    // puffs: place 3, age, drift 3, life, half width, height, seed, strength
    puff(x, y, z, vx, vy, vz, size, k, life) { const o = next++%PUFFS*12, P = puffs; P[o] = x; P[o+1] = y; P[o+2] = z; P[o+3] = 0; P[o+4] = vx; P[o+5] = vy; P[o+6] = vz; P[o+7] = life; P[o+8] = size; P[o+9] = size*.62; P[o+10] = Math.random(); P[o+11] = k; },
    drift(dt) { const P = puffs; alive = 0; for (let i = 0; i < PUFFS; i++) { const o = i*12, L = P[o+7]; if (!(L > 0)) continue; const a = P[o+3] += dt; if (a >= L) { P[o+7] = 0; continue; } const u = a/L, slow = Math.exp(-dt*3.2), g = 1-(1-u)*(1-u), q = (n+alive++)*8; for (let k = 0; k < 3; k++) { P[o+k] += P[o+4+k]*dt; P[o+4+k] *= slow; data[q+k] = P[o+k]; }
        data[q+3] = 2; data[q+4] = P[o+8]*(.45+1.15*g); data[q+5] = P[o+9]*(.6+.9*g); data[q+6] = P[o+10]; data[q+7] = P[o+11]*Math.min(1, u*10)*(1-u)*(1.25-.45*u); }
      if (alive) { gl.bindBuffer(gl.ARRAY_BUFFER, SV.b); gl.bufferSubData(gl.ARRAY_BUFFER, n*32, data, n*8, alive*8); } },
    clearBeams() { m = 0; },
    // where the next beam goes in `list`: place, reach, direction, half angle, colour, seed. -1 when there are enough
    beam() { return m < BEAMS ? m++*12 : -1; },
    // says where on the screen they are
    mark(low) { const at = low.at; for (let i = 0; i < n+alive; i++) { const o = i*8, mist = data[o+3] > .5; at[0] = data[o]; at[1] = data[o+1]+data[o+5]*.5; at[2] = data[o+2]; at[3] = mist ? data[o+4]+.4 : data[o+5]*.5+data[o+4]*2.2; low.mark(); }
      for (let i = 0; i < m; i++) { const o = i*12, len = beams[o+3], wide = Math.tan(beams[o+7])*1.2; for (let j = 0; j < 5; j++) { const l = len*(j+.5)/5, w = len*(j+1)/5*wide; for (let k = 0; k < 3; k++) at[k] = beams[o+k]+beams[o+4+k]*l; at[3] = Math.sqrt(len*len*.01+w*w)+.1; low.mark(); } } },
    plumes() { if (n+alive) { G.use(P, common); G.set(P, own); gl.bindVertexArray(SV.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, n+alive); } },
    draw() { if (!m) return; const H = W.hero?.p; if (H) for (let i = 0; i < 3; i++) own.him[i] = H[i];
      gl.bindBuffer(gl.ARRAY_BUFFER, BV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, beams, 0, m*12); G.use(Q, common); G.set(Q, own); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.bindVertexArray(BV.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 72, m); gl.disable(gl.CULL_FACE); gl.cullFace(gl.BACK); } };
  return A;
}
