// What the gear is drawn with. Three batches, each filled again every frame and sent with one call (lines: two, in front and behind walls):
//   seg()   a thin line of constant width on screen, or of true width in the world      text()  small stroke letters made of the same lines
//   tri()   a pane of hard light: faint inside, bright on the edges it is told to light
//   solid() a small machine with the shared lighting. ghost() a person made of light
// Nothing is drawn, uploaded or allocated while nothing is asked for. Colours are linear and added to the picture.
import { LIGHT } from '../render/light.js';
import { FONT } from './font.js';
import { BONES, rows } from '../engine/bones.js';
const SEGS = 3600, TRIS = 2600, SF = 16, TF = 11;
// A: from, width (over 0 screen pixels at 900 lines, under 0 metres). B: to, dash (over 0 a period in metres, under 0 the length of one running pulse).
// C: colour, share of it that shows through walls. D: strength at both ends, dash speed or place of the pulse 0..1, lit part of a dash
const LINE_VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;layout(location=3) in vec4 D;uniform mat4 vp;uniform vec2 half_;uniform float px,hid,lens,fogDen;uniform vec3 eye;out vec3 c;out vec3 q;flat out vec4 k;
void main(){gl_Position=vec4(2.,2.,2.,1.);if(hid>.5&&C.w<=0.)return;vec4 a=vp*vec4(A.xyz,1.),b=vp*vec4(B.xyz,1.);float n=.14;if(a.w<n&&b.w<n)return;float t0=a.w<n?(n-a.w)/(b.w-a.w):0.,t1=b.w<n?(n-a.w)/(b.w-a.w):1.;vec4 p0=mix(a,b,t0),p1=mix(a,b,t1);
vec2 s0=p0.xy/p0.w*half_,s1=p1.xy/p1.w*half_,d=s1-s0;float l=length(d);d=l>1e-3?d/l:vec2(1.,0.);bool e=(gl_VertexID&1)==1;float side=float((gl_VertexID>>1)*2-1);vec4 p=e?p1:p0;float t=e?t1:t0,w=A.w>0.?A.w*px:-A.w*lens*half_.y/p.w,f=min(w/1.15,1.);w=max(w,1.15);
float r=w*.5+1.+(A.w<0.?w*1.6:0.);p.xy+=(vec2(-d.y,d.x)*side*r+d*(e?1.:-1.)*min(r,1.5))/half_*p.w;gl_Position=p;float far=distance(eye,A.xyz+(B.xyz-A.xyz)*t);
c=C.rgb*mix(D.x,D.y,t)*f*exp(-far*fogDen*.45)*(hid>.5?C.w:1.);q=vec3(t*distance(A.xyz,B.xyz),side*r,t);k=vec4(w*.5,B.w,D.z,A.w<0.?-D.w:D.w);}`;
const LINE_FS = `uniform float T;in vec3 c;in vec3 q;flat in vec4 k;out vec4 o;void main(){float y=abs(q.y),a=clamp(k.x+.5-y,0.,1.);if(k.w<0.)a=a*(.7+.6*smoothstep(k.x,0.,y))+.16*exp(-y/max(k.x,.6)*1.3);
if(k.y>0.){float f=fract((q.x-T*k.z)/k.y),w=max(fwidth(q.x/k.y),1e-4);a*=clamp((abs(k.w)-f)/w+.5,0.,1.)*clamp(f/w+.5,0.,1.);}else if(k.y<0.){float g=(q.z-k.z)*q.x/max(q.z,1e-3)/k.y;a*=.16+exp(-g*g)*1.6;}o=vec4(c*a,0.);}`;
// P: place, edge code (which of the three edges glow). C: colour, body (how much it hides). E: corner number, shimmer, pattern
const PANE_VS = `layout(location=0) in vec4 P;layout(location=1) in vec4 C;layout(location=2) in vec3 E;uniform mat4 vp;out vec3 wp,bc;out vec4 c;flat out vec3 k;void main(){int i=gl_VertexID%3,m=int(P.w);bc=vec3(i==0||(m&1)==0,i==1||(m&2)==0,i==2||(m&4)==0);wp=P.xyz;c=C;k=E;gl_Position=vp*vec4(P.xyz,1.);}`;
const PANE_FS = `uniform vec3 eye;uniform float T,fogDen;in vec3 wp,bc;in vec4 c;flat in vec3 k;out vec4 o;float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){vec3 V=eye-wp;float d=length(V);if(k.x<-.5){o=vec4(c.rgb*bc.x*bc.x*exp(-d*fogDen*.6),0.);return;}V/=d;vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+1e-7);float f=1.-abs(dot(N,V));vec3 w=bc/max(fwidth(bc),1e-5);float e=min(w.x,min(w.y,w.z)),line=smoothstep(1.7,.5,e),halo=exp(-e*.16)*.30;
float s=k.x+floor(k.z),b=pow(.5+.5*sin(T*(1.3+h(s))+h(s+3.)*6.28),3.),film=.05+.17*h(s+7.)*h(s+7.)+.42*pow(f,3.)+k.y*.12*b;if(fract(k.z)>.25)film*=.55+.45*step(.5,fract((wp.y+wp.x*.31)*9.-T*.6));
o=vec4(c.rgb*(film+line*1.5+halo)*exp(-d*fogDen*.6),c.a*(.35+.65*line));}`;
const SOLID_VS = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=2) in float M;uniform mat4 vp,model;out vec3 wp,n;flat out int m;void main(){vec4 w=model*vec4(P,1.);wp=w.xyz;n=mat3(model)*N;m=int(M+.5);gl_Position=vp*w;}`;
const SOLID_FS = `${LIGHT}uniform vec4 pal[8];uniform vec4 glow[8];uniform float power;in vec3 wp,n;flat in int m;out vec4 o;void main(){vec3 V=normalize(eye-wp),N=normalize(n);vec4 a=pal[m],e=glow[m];vec3 c=shade(wp,N,V,a.rgb,a.a,e.a,1.)+e.rgb*power*(.35+.65*max(dot(N,V),0.));o=vec4(fogged(c,wp),1.);}`;
const GHOST_VS = `layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=2) in uvec4 M;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${BONES}uniform float T,torn;uniform vec3 at;out vec3 wp,n;flat out uint m;float h(float x){return fract(sin(x*78.233)*43758.5453);}
void main(){mat4 b=pose(B,K);n=mat3(b)*N.xyz;vec4 w=b*vec4(P,1.);float s=floor((w.y-at.y)*22.),j=step(1.-torn*.75-.030,h(s+floor(T*19.)));w.xyz+=vec3(h(s+1.)-.5,0.,h(s+2.)-.5)*j*(.10+.5*torn);wp=w.xyz;m=M.x;gl_Position=vp*w;}`;
const GHOST_FS = `uniform vec3 eye,tint,at;uniform float T,power,torn,rise,fogDen;in vec3 wp,n;flat in uint m;out vec4 o;float h(float x){return fract(sin(x*78.233)*43758.5453);}
void main(){vec3 v=eye-wp;float d=length(v);v/=d;float f=1.-abs(dot(normalize(n),v)),y=wp.y-at.y;if(y>rise*2.1)discard;float seam=m==3u||m==7u?1.:0.,scan=.30+pow(.5+.5*sin((y*13.-T*1.3)*6.2832),4.)*1.05,band=exp(-pow((fract(y*.42-T*.62)-.5)*8.,2.)),fl=1.-.5*step(.93,h(floor(T*17.)))-.22*step(.8,h(floor(T*31.)+9.)),lip=exp(-pow((y-rise*2.1)*14.,2.))*step(rise,.985),out_=step(h(floor(y*60.)+floor(T*24.)),torn*.8);
vec3 a=mix(tint,vec3(1.,.90,.72),.35*f);float g=((pow(f,1.8)*1.5+.34)*scan+.75*band*(.4+f)+pow(f,3.)*1.1+seam*2.6+lip*3.)*fl;o=vec4(a*g*power*(1.-out_)*exp(-d*fogDen*.6),(.42+.35*f)*min(power,1.)*(1.-out_));}`;
export function createDraw(W) {
  const { G } = W, { gl } = G, L = new Float32Array((SEGS+1)*SF), P = new Float32Array(TRIS*3*TF), half_ = new Float32Array(2), D = { L: L.subarray(0, SEGS*SF), P, segs: 0, tris: 0, px: 1, small: 1, right: [1, 0, 0], top: [0, 1, 0], gain: 1, clock: 0, dropped: 0 }; let progs = null, lineVao, lineBuf, paneVao, paneBuf, ghostProg = null, solidProg = null;
  function setup() {
    progs = { line: G.program('gear lines', LINE_VS, LINE_FS), pane: G.program('gear panes', PANE_VS, PANE_FS) };
    lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao); lineBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, L.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SF*4, i*16); gl.vertexAttribDivisor(i, 1); }
    paneVao = gl.createVertexArray(); gl.bindVertexArray(paneVao); paneBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, paneBuf); gl.bufferData(gl.ARRAY_BUFFER, P.byteLength, gl.DYNAMIC_DRAW); for (const [i, n, o] of [[0, 4, 0], [1, 4, 16], [2, 3, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, TF*4, o); } gl.bindVertexArray(null);
  }
  // ---- lines. w: width in pixels, or below 0 in metres. xray: share of the light that shows through walls
  // Without garbage: a number with a fraction gets a small box of its own when it is handed to a function the engine does not fold into its caller, up to 176 bytes for a line and 160 for a pane.
  // So who draws many in every frame writes them straight into the lists D.L and D.P: src/suits/parts/pen.js does that and knows this layout (SF, TF, the order in D.seg and D.tri, the gain). Change them together.
  // Or by hand, one line at a time: const o = D.slot(), then all sixteen numbers from D.data[o], colour times D.gain. When it is full, slot() gives a spare place that is never drawn
  D.data = L; D.slot = () => D.segs >= SEGS ? (D.dropped++, SEGS*SF) : D.segs++*SF;
  D.seg = (ax, ay, az, bx, by, bz, w, r, g, b, xray = 0, a0 = 1, a1 = a0, dash = 0, speed = 0, lit = .5) => { if (D.segs >= SEGS) { D.dropped++; return; } const o = D.segs++*SF, k = D.gain; L[o] = ax; L[o+1] = ay; L[o+2] = az; L[o+3] = w; L[o+4] = bx; L[o+5] = by; L[o+6] = bz; L[o+7] = dash; L[o+8] = r*k; L[o+9] = g*k; L[o+10] = b*k; L[o+11] = xray; L[o+12] = a0; L[o+13] = a1; L[o+14] = speed; L[o+15] = lit; };
  D.line = (a, b, w, c, xray, a0, a1, dash, speed, lit) => D.seg(a[0], a[1], a[2], b[0], b[1], b[2], w, c[0], c[1], c[2], xray, a0, a1, dash, speed, lit);
  // part of a circle: middle, two unit arms, radius, from and to in radians
  D.arc = (c, ux, uy, uz, vx, vy, vz, r, from, to, n, w, k, xray = 0, a = 1, dash = 0, speed = 0, lit = .5) => { let px = 0, py = 0, pz = 0; for (let i = 0; i <= n; i++) { const t = from+(to-from)*i/n, C = Math.cos(t)*r, S = Math.sin(t)*r, x = c[0]+ux*C+vx*S, y = c[1]+uy*C+vy*S, z = c[2]+uz*C+vz*S; if (i) D.seg(px, py, pz, x, y, z, w, k[0], k[1], k[2], xray, a, a, dash, speed, lit); px = x; py = y; pz = z; } };
  D.flat = (c, r, n, w, k, xray, a, dash, speed, lit) => D.arc(c, 1, 0, 0, 0, 0, 1, r, 0, 6.2832, n, w, k, xray, a, dash, speed, lit);
  D.face = (c, r, from, to, n, w, k, xray, a) => { const u = D.right, v = D.top; D.arc(c, u[0], u[1], u[2], v[0], v[1], v[2], r, from, to, n, w, k, xray, a); };
  // metres that one pixel (of 900) covers at a point
  D.scale = p => { const e = W.cam.p, d = W.cam.dir; return Math.max(.2, (p[0]-e[0])*d[0]+(p[1]-e[1])*d[1]+(p[2]-e[2])*d[2])*2*Math.tan(W.cam.fov/2)/900; };
  // letters: size is the height of a capital in pixels of a 900 line picture; align 0 left, .5 middle, 1 right; ox, oy push it aside in pixels
  D.text = (s, p, size, c, { align = 0, ox = 0, oy = 0, a = 1, xray = 0, w = 1.15, world = 0 } = NONE) => { const k = world || D.scale(p), h = size*k/6, u = D.right, v = D.top; let x = ox*k-align*D.wide(s, size)*k; const y = oy*k;
    for (let i = 0; i < s.length; i++) { const g = FONT[s[i]]; if (g) for (let j = 0; j < g.length; j += 4) { const x0 = x+g[j]*h, y0 = y+g[j+1]*h, x1 = x+g[j+2]*h, y1 = y+g[j+3]*h; D.seg(p[0]+u[0]*x0+v[0]*y0, p[1]+u[1]*x0+v[1]*y0, p[2]+u[2]*x0+v[2]*y0, p[0]+u[0]*x1+v[0]*y1, p[1]+u[1]*x1+v[1]*y1, p[2]+u[2]*x1+v[2]*y1, w, c[0], c[1], c[2], xray, a); } x += (s[i] === ' ' ? 3 : s[i] === '.' || s[i] === ':' ? 2.4 : 6.2)*h; } };
  // D.small: how much larger letters that must be read have to be when the picture has few lines, 1..1.7
  D.wide = (s, size) => { let n = 0; for (let i = 0; i < s.length; i++) n += s[i] === ' ' ? 3 : s[i] === '.' || s[i] === ':' ? 2.4 : 6.2; return Math.max(0, n-2.2)*size/6; };
  // ---- panes. edges: 1 the side opposite the first corner, 2 the second, 4 the third. Seed -1 with edges 1: no pane but light that fades from the first corner outwards
  D.pool = (x, y, z, r, n, c, a) => { for (let i = 0; i < n; i++) { const g = i/n*6.2832, h = (i+1)/n*6.2832; D.tri(x, y, z, x+Math.cos(g)*r, y, z+Math.sin(g)*r, x+Math.cos(h)*r, y, z+Math.sin(h)*r, c[0]*a, c[1]*a, c[2]*a, 0, 1, -1, 0); } };
  D.tri = (ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, body = .1, edges = 7, seed = 0, shimmer = 1, film = 0) => { if (D.tris >= TRIS) { D.dropped++; return; } let o = D.tris++*3*TF; const k = D.gain, e = film ? seed+.5 : seed; for (let i = 0; i < 3; i++) { P[o] = i ? i === 1 ? bx : cx : ax; P[o+1] = i ? i === 1 ? by : cy : ay; P[o+2] = i ? i === 1 ? bz : cz : az; P[o+3] = edges; P[o+4] = r*k; P[o+5] = g*k; P[o+6] = b*k; P[o+7] = body; P[o+8] = seed; P[o+9] = shimmer; P[o+10] = e; o += TF; } };
  D.quad = (a, b, c, d, k, body, seed, edges = 15, shimmer) => { D.tri(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], k[0], k[1], k[2], body, (edges & 1 ? 4 : 0)|(edges & 8 ? 2 : 0), seed, shimmer); D.tri(c[0], c[1], c[2], d[0], d[1], d[2], b[0], b[1], b[2], k[0], k[1], k[2], body, (edges & 4 ? 4 : 0)|(edges & 2 ? 2 : 0), seed, shimmer); };
  const U = { vp: null, half_, px: 1, hid: 0, lens: 1, fogDen: 0, eye: null, T: 0 };
  D.begin = (vp, right, top) => { D.right = right; D.top = top; D.segs = D.tris = 0; const s = W.fx?.sense ?? 0; D.gain = 1/(1-.62*s*.97); };      // the sense view darkens what lies under it: write that much brighter, so gear light keeps its strength
  D.end = vp => {
    if (!D.segs && !D.tris) return; if (!progs) setup(); const c = W.cam; U.vp = vp; half_[0] = G.canvas.width/2; half_[1] = G.canvas.height/2; U.px = G.canvas.height/900; D.small = Math.max(1, Math.min(1.7, 620/G.canvas.height)); U.lens = 1/Math.tan(c.fov/2); U.eye = c.p; U.T = W.time; U.fogDen = W.light?.fogDen ?? .004;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    if (D.tris) { gl.bindBuffer(gl.ARRAY_BUFFER, paneBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P, 0, D.tris*3*TF); G.use(progs.pane, U); gl.bindVertexArray(paneVao); gl.drawArrays(gl.TRIANGLES, 0, D.tris*3); }
    if (D.segs) { gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, L, 0, D.segs*SF); U.hid = 1; G.use(progs.line, U); gl.bindVertexArray(lineVao); gl.depthFunc(gl.GREATER); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, D.segs); U.hid = 0; G.set(progs.line, U); gl.depthFunc(gl.LEQUAL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, D.segs); }
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); };
  // ---- small machines
  D.mesh = m => { const n = m.p.length/3, v = new Float32Array(n*7); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { v[i*7+c] = m.p[i*3+c]; v[i*7+3+c] = m.n[i*3+c]; } v[i*7+6] = m.m[i]; } return G.mesh(v, new Uint16Array(m.i), 28, [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.FLOAT, false, 12], [2, 1, gl.FLOAT, false, 24]]); };
  const S = { vp: null, model: null, pal: null, glow: null, power: 1 };
  D.solid = (vp, mesh, model, look, power = 1, at = null) => { solidProg ??= G.program('gear solid', SOLID_VS, SOLID_FS); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); S.vp = vp; S.model = model; S.pal = look.pal; S.glow = look.glow; S.power = power; G.use(solidProg, S); if (at) G.set(solidProg, W.light.uniforms(at)); mesh.draw(); };
  // ---- a person of light
  const Q = { vp: null, rows: null, eye: null, tint: null, at: null, T: 0, power: 1, torn: 0, rise: 1, fogDen: 0 };
  D.ghost = (vp, a, tint, power, torn, rise) => { const F = W.figures, mesh = a.body && F.meshOf(a); if (!mesh) return; ghostProg ??= G.program('gear ghost', GHOST_VS, GHOST_FS); Q.vp = vp; Q.eye = W.cam.p; Q.tint = tint; Q.at = a.p; Q.T = W.time; Q.power = power*D.gain; Q.torn = torn; Q.rise = rise; Q.fogDen = W.light?.fogDen ?? .004;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.CULL_FACE); Q.rows = rows(a.bones ?? F.matrices(a)); G.use(ghostProg, Q);
    gl.colorMask(false, false, false, false); gl.depthMask(true); mesh.draw(); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); mesh.draw(); gl.disable(gl.BLEND); gl.depthMask(true); };      // depth first, so only the front of the figure glows
  return D;
}
const NONE = {};
