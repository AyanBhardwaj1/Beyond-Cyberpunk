// Light made by machines and tools: boost flares, discs of hard light, and the haze torn open by something coming through it.
// Flares and discs are asked for again every step by whoever owns them and vanish when nobody asks. One buffer, one draw call.
import { COMMON } from './glsl.js';
const CAP = 40, SLOW = 8, JET = 0, DISC = 1, RING = 2, SHAFT = 3, GLOW = 4;
// A: place, kind. B: axis (flares and shafts point along it, discs and rings face it), length or radius. C: colour, half width or spin.
// D: seed, age 0..1, strength, how many times wider than high. E: colour of the middle of a flare, 1 if it has one
const VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;layout(location=3) in vec4 D;layout(location=4) in vec4 E;${COMMON}out vec2 q;flat out vec4 c,e,m;
void main(){m=E;int K=int(A.w+.5);vec3 v=eye-A.xyz,p;float dist=length(v),x=float((gl_VertexID&1)*2-1),y=float(gl_VertexID>>1);v/=max(dist,1e-3);float k=D.z*clear(A.xyz);q=vec2(x,y*2.-1.);
if(K==0||K==3){vec3 s=cross(B.xyz,v);float l=length(s);s/=max(l,1e-4);k*=smoothstep(.04,.35,l);q.y=y;p=A.xyz+B.xyz*B.w*y+s*x*max(C.w*mix(1.,D.w,length(s.xz)),pix*dist*.8);}
else if(K==4)p=A.xyz+(camR*q.x+camU*q.y)*B.w;
else{vec3 n=B.xyz;float f=dot(n,v),m=K==1?.24:.10;if(abs(f)<m)n=normalize(n+v*((f<0.?-m:m)-f));vec3 X=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),Y=cross(n,X);float a=K==1?C.w:D.x*6.283;p=A.xyz+(X*(q.x*cos(a)-q.y*sin(a))+Y*(q.x*sin(a)+q.y*cos(a)))*B.w;}
c=vec4(C.rgb*k*smoothstep(.3,1.4,dist),D.x);e=vec4(A.w,D.y,D.z,0.);gl_Position=vp*vec4(p,1.);}`;
const FS = `uniform sampler2D cloud;uniform float T;in vec2 q;flat in vec4 c,e,m;out vec4 o;float h(float n){return fract(sin(n*91.345+c.w*47.13)*4751.123);}
void main(){int K=int(e.x+.5);float a=0.,hide=0.;vec3 col=c.rgb;float x=min(abs(q.x),1.),r=length(q);
if(K==0){// a flare of hard light: straight edges, a chain of bright lozenges running down it
float y=clamp(q.y,0.,1.),run=y*4.-T*9.+c.w*7.,saw=abs(fract(run)-.5)*2.,w=(1.-y)*(.62+.38*saw)*(.90+.10*sin(T*71.+c.w*40.)),px=fwidth(q.x)*1.2,in1=smoothstep(px,-px,x-w);
float core=smoothstep(w*.55+1e-3,0.,x)*(1.-y),line=smoothstep(.10+px,0.,abs(x-w))*(1.-y);a=in1*(.16+.30*saw*(1.-y))+core*(1.1+1.3*smoothstep(.45,1.,saw))+line*.8+pow(1.-x,3.)*(1.-y)*.12;a*=smoothstep(0.,.05,y);col=m.w>.5?mix(col,m.rgb*dot(col,vec3(.6,.5,.4)),smoothstep(w*.95,w*.35,x)*(1.-.55*y)):mix(col,vec3(dot(col,vec3(.5))),.55*core);}
else if(K==1){// nine straight sides, a bright rim and a few cut faces
float g=atan(q.y,q.x),s=.69813,i=floor(g/s+.5),d=cos(i*s-g)*r/.94,px=fwidth(r)*1.2;if(d>1.+px)discard;float rim=smoothstep(.10+px,.02,1.-d),edge=smoothstep(px*1.5+.012,0.,abs(sin(i*s+s*.5-g))*r)*step(.30,d),in2=smoothstep(.27+px,.27-px,d),lip=smoothstep(.035+px,0.,abs(d-.30));
a=(rim*2.2+edge*.30+.13+.20*h(i)*step(.3,d)+lip*.9)*(1.-in2*.85)*smoothstep(1.+px,1.-px,d);hide=.22*(1.-in2)*e.z;}
else if(K==2){// the haze, pushed aside in a torn ring
if(r>1.)discard;float u=e.y,R=mix(.30,.80,1.-pow(max(0.,1.-u),2.5)),w=.13+.20*u,n=texture(cloud,q*.30+c.w*3.1+T*.02).x,m=texture(cloud,q*.95-c.w*2.3-T*.05).x,d=(r-R+(n-.5)*.62)/w;d*=d<0.?.55:1.25;a=exp(-d*d*2.)*smoothstep(.40,.86,n*.55+m*.65)*(1.-u)*(1.-u)*smoothstep(0.,.08,u)*smoothstep(1.,.70,r);}
else if(K==3){float y=clamp(q.y,0.,1.),n=texture(cloud,vec2(q.x*.16+c.w,y*.7+T*.08)).x;a=exp(-x*x*5.)*(1.-x*x)*smoothstep(0.,.22,y)*pow(1.-y,2.)*(.35+.95*n)*pow(max(0.,1.-e.y),1.4)*smoothstep(-.02,.10,e.y);}
else{if(r>1.)discard;a=pow(1.-r,3.)*.5+exp(-r*r*34.)*1.2;}
o=vec4(col*a,hide);}`;
export function createCraft(W, common, cloud) {
  const { G } = W, { gl } = G, P = G.program('craft', VS, FS), F = 20, data = new Float32Array(CAP*F), vao = gl.createVertexArray(), buf = gl.createBuffer(), own = { cloud }, slow = Array.from({ length: SLOW }, () => ({ on: false, t: 0, life: 1, d: new Float32Array(F) })); let n = 0, base = 0, stamp = -1;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F*4, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const fill = (d, o, kind, p, a, s0, s1, c, k, seed, wide) => { d[o+19] = 0; d[o] = p[0]; d[o+1] = p[1]; d[o+2] = p[2]; d[o+3] = kind; d[o+4] = a[0]; d[o+5] = a[1]; d[o+6] = a[2]; d[o+7] = s0; d[o+8] = c[0]; d[o+9] = c[1]; d[o+10] = c[2]; d[o+11] = s1; d[o+12] = seed; d[o+13] = 0; d[o+14] = k; d[o+15] = wide; };
  const now = (kind, p, a, s0, s1, c, k, seed, wide = 1) => { if (stamp !== W.frame) { stamp = W.frame; base = 0; } if (base >= CAP-SLOW || !(k > .004)) return; fill(data, base++*F, kind, p, a, s0, s1, c, k, seed, wide); };
  const later = (kind, p, a, s0, s1, c, k, life, delay) => { let s = slow[0]; for (const q of slow) if (!q.on) { s = q; break; } s.on = true; s.t = -delay; s.life = life; fill(s.d, 0, kind, p, a, s0, s1, c, k, Math.random(), 1); };
  return { get count() { return n; },
    jet(p, d, k, len, r, c, wide, core) { const was = base; now(JET, p, d, len*(.35+.65*k), r, c, k, .37, wide); if (core && base > was) { const o = was*F+16; for (let i = 0; i < 3; i++) data[o+i] = core[i]*core[i]*.85;      // squared, so that it stays blue when it is bright
      data[o+3] = 1; } now(GLOW, p, d, r*(2.2+1.6*k)*Math.sqrt(wide), 0, c, k*.7, 0); },
    disc(p, a, r, spin, k, c) { now(DISC, p, a, r, spin%6.2832, c, k, .61); },
    ring(p, a, r, c, k, life, delay = 0) { later(RING, p, a, r, 0, c, k, life, delay); },
    shaft(p, a, len, r, c, k, life, delay = 0) { later(SHAFT, p, a, len, r, c, k, life, delay); },
    update(dt) { if (stamp !== W.frame) base = 0; n = base; for (const s of slow) { if (!s.on) continue; s.t += dt; if (s.t > s.life) { s.on = false; continue; } if (s.t < 0) continue; s.d[13] = s.t/s.life; data.set(s.d, n++*F); } },
    draw() { if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n*F); G.use(P, common); G.set(P, own); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } };
}
