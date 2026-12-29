// Two pools written once per particle and moved entirely in the vertex shader.
// Sparks: streaks, chips, drops and embers. Shapes: flat figures such as rings, cracks and impact stars.
import { COMMON, CRACK } from './glsl.js';
function ring(G, vecs, cap, corners = 4) {          // fixed instance buffer; only what changed since the last frame is uploaded
  const { gl } = G, W = vecs*4, data = new Float32Array(cap*W), vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  for (let i = 0; i < vecs; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, W*4, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const R = { data, cap, W, head: 0, high: 0, fresh: 0, until: -1,
    take(end) { const o = R.head*W; R.head = (R.head+1)%cap; R.high = Math.max(R.high, R.head || cap); R.fresh = Math.min(cap, R.fresh+1); if (end > R.until) R.until = end; return o; },
    draw(now) { if (R.fresh) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); const a = R.head-R.fresh; if (a >= 0) gl.bufferSubData(gl.ARRAY_BUFFER, a*W*4, data, a*W, R.fresh*W); else { gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, R.head*W); gl.bufferSubData(gl.ARRAY_BUFFER, (cap+a)*W*4, data, (cap+a)*W, -a*W); } R.fresh = 0; }
      if (now > R.until) { R.head = R.high = 0; return; } gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, corners, R.high); },
    shift(by) { for (let i = 3; i < data.length; i += W) data[i] -= by; R.until -= by; R.fresh = cap; } };
  return R;
}
// A: start, birth time. B: velocity, life. C: colour, size. D: mode, drag, gravity, time it reaches the floor. E: streak seconds, seed, light taken from lamps, floor height
const SPARK_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;layout(location=3) in vec4 D;layout(location=4) in vec4 E;${COMMON}uniform vec3 pull;out vec2 q;out vec3 col;flat out float chip;
vec3 at(float t,out vec3 v){float k=max(D.y,.02),x=exp(-k*t),e=(1.-x)/k;v=B.xyz*x-vec3(0.,D.z*e,0.);return A.xyz+B.xyz*e-vec3(0.,D.z*(t-e)/k,0.);}
vec3 way(float t){vec3 v,p=at(t,v);if(D.x==1.){float u=clamp(t/B.w,0.,1.);u=u*u*u;vec3 to=pull+(h3(int(E.y*9999.),1,2)-.5)*.34;return mix(p,to,u);}
if(D.x==2.)return p+vec3(sin(t*3.1+E.y*40.),sin(t*2.3+E.y*70.)*.6,cos(t*2.7+E.y*50.))*.16*min(t,1.5);
if(t>D.w){p=at(D.w,v);float s=t-D.w;v*=vec3(.5,-.32,.5);p+=vec3(v.x,0.,v.z)*(1.-exp(-3.*s))/3.;float up=v.y*s-D.z*.5*s*s;p.y=E.w+max(up,0.)+.006;}return p;}
void main(){float t=T-A.w,u=t/B.w;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||u>1.)return;chip=D.x==4.?1.:0.;vec3 p=way(t);q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);float d=distance(p,eye),w=max(C.w,pix*d*.65),k=C.w/w,fade=D.x==1.?smoothstep(0.,.12,u)*(1.-smoothstep(.93,1.,u)):D.x==2.?sin(u*3.1416):1.-u*u;
vec3 m=p;if(chip>.5){float a=E.y*20.+t*(9.+E.y*14.);vec3 X=normalize(vec3(cos(a),sin(a*.7),sin(a))),Y=normalize(cross(X,vec3(.3,.8,.5)));m+=(X*q.x+Y*q.y*1.7)*w;fade*=.35+.65*abs(dot(cross(X,Y),normalize(p-eye)));}
else if(E.x>0.){vec3 b=way(max(t-E.x,0.)),s=cross(b-p,p-eye);float l=length(b-p);s/=max(length(s),1e-5);if(l<w*2.){m+=(camR*q.x+camU*q.y)*w;}else m=mix(p,b,q.y*.5+.5)+s*w*q.x;}else m+=(camR*q.x+camU*q.y)*w;
col=C.rgb*fade*k*clear(p)*smoothstep(.25,.9,d);if(E.z>0.)col*=mix(vec3(1.),lit(p,2.6),E.z);gl_Position=vp*vec4(m,1.);}`;
const SPARK_FS = `in vec2 q;in vec3 col;flat in float chip;out vec4 o;void main(){float a;if(chip>.5){float d=1.-abs(q.x)-abs(q.y);if(d<0.)discard;a=.45+1.6*smoothstep(.22,.0,d);}else{float x=max(0.,1.-q.x*q.x),y=max(0.,1.-q.y*q.y);a=x*y*(1.+1.6*x*x*smoothstep(.4,-1.,q.y));}o=vec4(col*a,0.);}`;
// Rings and shells are drawn as a hollow band of eight pieces, everything else as a square: a ring ten metres wide would else pay for the whole ground inside it.
// A: centre, birth. B: first axis, life. C: second axis, kind. D: colour, seed. E: size at birth, size at death, thickness, -
export const KIND = { star: 0, glass: 1, ring: 2, kite: 3, glow: 4, shell: 6 };
const SHAPE_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;layout(location=3) in vec4 D;layout(location=4) in vec4 E;${COMMON}out vec2 q;flat out vec4 c,e;
void main(){float t=T-A.w,u=t/B.w;gl_Position=vec4(2.,2.,2.,1.);if(t<0.||u>1.)return;float g=1.-pow(1.-u,3.);float s=mix(E.x,E.y,g);if(C.w==2.||C.w==6.){float h=float(gl_VertexID>>1)*.785398+.3927;q=vec2(cos(h),sin(h))*((gl_VertexID&1)==0?(C.w==2.?.60:.78):1.104);}else{int v=min(gl_VertexID,3);q=vec2((v&1)*2-1,(v>>1)*2-1);}vec3 X=B.xyz,Y=C.xyz;
if(C.w!=2.&&C.w!=3.){float a=D.w*6.2832,x=cos(a),y=sin(a);if(C.w==6.||C.w==1.&&E.z>=1.){x=1.;y=0.;}X=camR*x+camU*y;Y=camU*x-camR*y;}
vec3 p=A.xyz+(X*q.x+Y*q.y)*s;c=vec4(D.rgb*clear(A.xyz)*smoothstep(.4,1.6,distance(A.xyz,eye)),D.w);e=vec4(C.w,u,E.z,s);gl_Position=vp*vec4(p,1.);gl_Position.z-=.0012*gl_Position.w*step(1.5,C.w)*step(C.w,3.5);}`;
const SHAPE_FS = `${CRACK}in vec2 q;flat in vec4 c,e;out vec4 o;
float jag(float x,float s){float i=floor(x);return mix(ch(i,s),ch(i+1.,s),x-i)-.5;}
float h(float n){return fract(sin(n*91.345+c.w*47.13)*4751.123);}
void main(){float r=length(q),u=e.y,a=0.,hide=0.;int K=int(e.x+.5);if(r>1.42)discard;
if(K==0){if(r>1.)discard;float g=atan(q.y,q.x);for(int i=0;i<7;i++){float n=float(i),A=(n+h(n)*.8)*.8976-3.1416,d=abs(atan(sin(g-A),cos(g-A)))*r,L=.35+.65*h(n+9.);a+=smoothstep(.055*(1.-u*.7)*(1.-r/L),0.,d)*step(r,L)*(1.-r/L);}a=a*1.6+exp(-r*r*46.)*3.+exp(-r*7.)*.55;a*=pow(1.-u,1.4)*smoothstep(1.,.7,r);}
else if(K==1){if(r>1.)discard;float f=floor(e.z),m=smoothstep(1.,.82,r),x=0.,W=max(.011,fwidth(r)*1.3),s=c.w;vec2 p=q;if(fract(e.z)>.25)p.x=-p.x;
if(f==1.){float b=p.x+.30*p.y+.16*p.y*p.y+.08+.10*jag(p.y*5.+9.,s);m*=smoothstep(-.05,.02,b);x=smoothstep(W,0.,abs(b))*smoothstep(.95,.1,abs(p.y));p=vec2(p.x*.80,p.y*1.15);}
else if(f==2.){float b=p.y+.26*abs(p.x)-.02+.11*jag(p.x*5.+9.,s);m*=smoothstep(-.05,.02,b);x=smoothstep(W,0.,abs(b))*smoothstep(1.,.2,abs(p.x));p=vec2(p.x*.75,p.y*1.2);}
else if(f==3.){float g=r*2.4-.5*u;m*=1.7*smoothstep(.12,.34,r)*(.12+.88*smoothstep(-.45,.30,p.y+.35*p.x));p=mat2(cos(g),sin(g),-sin(g),cos(g))*p;}
else if(f==4.){x=smoothstep(W,0.,abs(q.x+.13*jag(q.y*6.+9.,s)))*smoothstep(1.,.15,abs(q.y))*1.3;s=fract(s+.37*step(0.,q.x));p=vec2(abs(q.x)-.44,q.y)*1.35;}
else if(f==5.){float R=1.-.62*(1.-pow(1.-u,2.5)),g=r*1.5+u*4.;m=smoothstep(R,R-.12,r);float w=(atan(q.y,q.x)+3.1416)*1.1141+u*3.+s*7.,i=mod(floor(w),7.),v=fract(w);x=smoothstep(W*1.3,0.,abs(r-R*(.46+.46*ch(i,s))-.05*v))*smoothstep(0.,.25,v)*smoothstep(1.,.6,v)*step(.25,ch(i+20.,s))*1.3;p=mat2(cos(g),sin(g),-sin(g),cos(g))*q*.9;m*=.55*smoothstep(.75,.2,r/R);}
r=length(p);vec4 k=crack(p,s);float px=fwidth(length(q))*1.05,ray=smoothstep(max(.0075,px),0.,k.x)*step(r,k.w)*(1.-r/k.w*.85),web=smoothstep(max(.006,px),0.,k.y)*step(r,.8),grow=smoothstep(u*5.+.15,u*5.-.05,r),sheen=pow(ch(k.z,s),5.)*step(u*1.3,ch(k.z+3.,s))*(.3+.7*fract(k.x*9.+r));
a=((ray*1.2+web*.7+sheen*.55)*max(0.,1.-r*.75)+exp(-r*r*150.)*1.6*(1.-u))*grow*m+x*1.1;a*=pow(1.-u,1.3);}
else if(K==2){float g=atan(q.y,q.x),n=.5+.5*sin(g*7.+c.w*30.)*sin(g*19.+c.w*11.),m=.5+.5*sin(g*83.+c.w*60.)*sin(g*131.-c.w*17.),w=max(e.z*(1.-u*.5),fwidth(r)*1.2),d=r-(.88-w);
a=smoothstep(w,0.,abs(d))*(.16+1.1*n*n)+smoothstep(.13,0.,d)*step(0.,d)*m*m*n*.40+smoothstep(-.27,0.,d)*step(d,0.)*(pow(m*n,3.)*.55+.012);a*=pow(1.-u,1.7);}
else if(K==3){float n=mix(1.,1.24,u),A=abs(q.x),B=abs(q.y),d=pow(pow(A,n)+pow(B,n),1./n)-(1.-e.z*1.5),w=max(e.z*(1.-u*.6),fwidth(d)*1.2),k=pow(max(A,B),4.);a=smoothstep(w,0.,abs(d))*(.05+1.1*k)+smoothstep(-.30,0.,d)*step(d,0.)*.07*k;a*=pow(1.-u,1.7);}
else if(K==4){if(r>1.)discard;a=(pow(1.-r,3.2)*.7+exp(-r*r*40.)*.5)*pow(1.-u,1.5);}
else{if(r>1.)discard;float g=atan(q.y,q.x),n=.5+.5*sin(g*5.+c.w*40.)*sin(g*13.+c.w*9.),w=max(e.z*(1.-u*.6),fwidth(r)*1.2),d=r-(1.-w*1.5);a=(smoothstep(w,0.,abs(d))*(.10+1.*n*n)+pow(r,14.)*.05*n)*smoothstep(1.,.985,r)*pow(1.-u,1.6);}
o=vec4(c.rgb*a,hide);}`;

export function createSparks(W, common) {
  const { G } = W, P = G.program('sparks', SPARK_VS, SPARK_FS), Q = G.program('shapes', SHAPE_VS, SHAPE_FS), A = ring(G, 5, 3072), B = ring(G, 5, 96, 18), own = { pull: new Float32Array(3) }, st = { r: 1, g: 1, b: 1, size: .01, mode: 0, drag: 1, grav: 9, streak: .02, lit: 0 };
  const S = { own, A, B, now: 0, seed: 0, dry: 0, share: 1, STREAK: 0, HOME: 1, EMBER: 2, DROP: 3, CHIP: 4,
    // set the look of the sparks that follow, then emit as many as needed
    style(mode, r, g, b, size, drag, grav, streak, lit = 0) { const e = mode === 3 ? S.dry : 0; if (e > 0) { r *= 1-.42*e; g *= 1-.56*e; b *= 1-.68*e; size *= 1-.30*e; drag *= 1+.8*e; streak *= 1-.7*e; } S.share = 1-.6*e; st.mode = mode; st.r = r; st.g = g; st.b = b; st.size = size; st.drag = drag; st.grav = grav; st.streak = streak; st.lit = lit; return S; },
    emit(px, py, pz, vx, vy, vz, life, floor = -1e4, delay = 0, bright = 1) { const V = S.V; V[0] = px; V[1] = py; V[2] = pz; V[3] = vx; V[4] = vy; V[5] = vz; V[6] = life; V[7] = floor; V[8] = delay; V[9] = bright; S.fire(); },
    // the same from V, for anything that throws many: ten decimals as arguments would cost ten objects a spark
    V: new Float64Array(10), fire() { const V = S.V, py = V[1], vy = V[4], life = V[6], floor = V[7], k = Math.max(st.drag, .02), g = st.grav;
      // when it reaches the floor: a guess without drag, then three steps of Newton on the same curve as in the shader (right to two thousandths of a second)
      let hit = 1e4; const h = py-floor; if (floor > -9e3 && g > 0) { const e = (1-Math.exp(-k*life))/k; if (h+vy*e-g*(life-e)/k < 0) { const u = vy*vy+2*g*h; hit = u > 0 ? Math.min(life, (vy+Math.sqrt(u))/g) : 0; for (let i = 0; i < 3 && hit > 0; i++) { const x = Math.exp(-k*hit), q = (1-x)/k, d = vy*x-g*q; if (d > -1e-3) break; hit -= (h+vy*q-g*(hit-q)/k)/d; } hit = hit < 0 ? 0 : hit > life ? life : hit; } }
      const d = A.data, t = S.now+V[8], o = A.take(t+life), l = V[9]; d[o] = V[0]; d[o+1] = py; d[o+2] = V[2]; d[o+3] = t; d[o+4] = V[3]; d[o+5] = vy; d[o+6] = V[5]; d[o+7] = life; d[o+8] = st.r*l; d[o+9] = st.g*l; d[o+10] = st.b*l; d[o+11] = st.size*(.7+Math.random()*.6); d[o+12] = st.mode; d[o+13] = st.drag; d[o+14] = g; d[o+15] = hit; d[o+16] = st.streak; d[o+17] = Math.random(); d[o+18] = st.lit; d[o+19] = floor; },
    // flat figure: kind, centre, two axes (ignored for figures that face the camera), sizes at birth and death, line thickness (share of size), life, colour
    shape(kind, x, y, z, ax, ay, az, bx, by, bz, s0, s1, thick, life, r, g, b, delay = 0) { const d = B.data, t = S.now+delay, o = B.take(t+life); d[o] = x; d[o+1] = y; d[o+2] = z; d[o+3] = t; d[o+4] = ax; d[o+5] = ay; d[o+6] = az; d[o+7] = life; d[o+8] = bx; d[o+9] = by; d[o+10] = bz; d[o+11] = kind; d[o+12] = r; d[o+13] = g; d[o+14] = b; d[o+15] = S.seed = Math.random(); d[o+16] = s0; d[o+17] = s1; d[o+18] = thick; },
    face(kind, x, y, z, s0, s1, life, r, g, b, delay = 0, thick = .04) { S.shape(kind, x, y, z, 1, 0, 0, 0, 1, 0, s0, s1, thick, life, r, g, b, delay); },
    // lies on the ground, turned by yaw; long is its length forward against its width
    ground(kind, x, y, z, s0, s1, thick, life, r, g, b, delay = 0, yaw = 0, long = 1) { const s = Math.sin(yaw), c = Math.cos(yaw); S.shape(kind, x, y+.05, z, c, 0, -s, s*long, 0, c*long, s0, s1, thick, life, r, g, b, delay); },
    shift(by) { A.shift(by); B.shift(by); },
    draw() { if (S.now <= A.until || A.fresh) { G.use(P, common); G.set(P, own); A.draw(S.now); } if (S.now <= B.until || B.fresh) { G.use(Q, common); B.draw(S.now); } } };
  return S;
}
