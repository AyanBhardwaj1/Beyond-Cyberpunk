// Smoke that hides: soot from a canister or a suit. Every cloud is a real volume, a flattened ball the view ray is followed through, so it has no edge
// where it meets a wall, a person can stand in it, and the camera can too. Drawn at half size, then laid over with the depth of the full picture.
import { COMMON, DEPTH } from './glsl.js';
import { TINT } from '../render/air.js';
import { FULL } from '../engine/gl.js';
const CAP = 16, F = 12;
// A: foot of the cloud, radius. B: colour, thickness. C: seed, how far away the hero is
const VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;${COMMON}uniform mat4 inv;uniform vec3 fogCol;${TINT}out vec3 wp,col;flat out vec4 a,c;flat out float k;
void main(){a=vec4(A.xyz+vec3(0.,A.w*.60,0.),A.w);c=C;k=B.w;vec2 s=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);vec3 to=a.xyz-eye;float d=length(to),R=A.w*1.34;
if(d<R*1.2){vec4 w=inv*vec4(s,.5,1.);wp=w.xyz/w.w;gl_Position=vec4(s,0.,1.);}
else{to/=d;vec3 x=normalize(cross(to,vec3(0.,1.,.001))),y=cross(x,to);wp=a.xyz+(x*s.x+y*s.y)*R/sqrt(1.-R*R/(d*d));gl_Position=vp*vec4(wp,1.);}
// light falls on the near side of the ball, a little differently in each corner
vec3 n=normalize(wp-a.xyz-(a.xyz-eye)/max(d,.1)*A.w*.6),p=a.xyz+n*A.w*.8;vec3 L=lit(p,.6)+amb*.6;L=mix(L,vec3(dot(L,vec3(.3,.55,.15))),.30);col=B.rgb*L*.085*(.75+.35*s.y);float far=clear(a.xyz);col=mix(fogTint(normalize(a.xyz-eye)),col,far);}`;
const FS = `${DEPTH}uniform sampler2D cloud;uniform vec3 eye,camF;uniform float T;uniform vec2 res;in vec3 wp,col;flat in vec4 a,c;flat in float k;out vec4 o;
void main(){vec2 uv=(floor(gl_FragCoord.xy)*2.+.5)*res;vec3 rd=normalize(wp-eye),q=vec3(1.,1./.98,1.)/(a.w*1.18),O=(eye-a.xyz)*q,D=rd*q;float A=dot(D,D),B=dot(O,D),E=B*B-A*(dot(O,O)-1.);if(E<=0.)discard;E=sqrt(E);
float t0=max((-B-E)/A,.35),t1=min((-B+E)/A,metres(uv)/max(dot(rd,camF),.05));if(t1<=t0)discard;
float st=(t1-t0)/6.,T0=1.,sh=0.,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
for(int i=0;i<6;i++){float t=t0+st*(float(i)+j);vec3 p=(eye+rd*t-a.xyz)/a.w;float g=length(p*vec3(1.,1.02,1.)),v=T*.21*(c.x<.5?1.:-1.)+g*1.7,s=sin(v),h=cos(v);vec2 z=mat2(h,s,-s,h)*p.xz;
// rolls round its own middle while the wisps climb
vec2 u=z*.30+vec2(p.y*.17-T*.013,p.y*.24-T*.037)+c.x*vec2(3.7,7.1);vec4 m=texture(cloud,u);float n=m.x*.62+texture(cloud,u*2.7+m.zy*.22-vec2(0.,T*.02)).w*.38,e=smoothstep(.02,.40,1.04-g+(n-.52)*2.3);
// what stands between the eye and him stays thin
e*=smoothstep(.5,3.,t)*mix(.14,1.,smoothstep(c.y-.9,c.y+.7,t));
// what lies in front counts most, so the folds stay visible
float w=T0*(1.-exp(-e*st/a.w*4.2*k));T0-=w;sh+=w*(.34+.42*clamp(p.y,-.2,1.2)+2.1*(n-.40));}
float al=1.-T0;if(al<2e-3)discard;sh=clamp(sh/al,.16,1.7);al*=mix(.80,.93,k);o=vec4(col*sh*al,al);}`;
const LAY = `${DEPTH}uniform sampler2D sum;uniform vec2 res,hres;in vec2 uv;out vec4 o;
void main(){vec2 q=uv/hres-.5,f=fract(q);ivec2 b=ivec2(floor(q)),top=textureSize(sum,0)-1;float z=metres(uv),w=0.;vec4 s=vec4(0.);
for(int i=0;i<4;i++){ivec2 k=ivec2(i&1,i>>1),t=clamp(b+k,ivec2(0),top);vec2 m=mix(1.-f,f,vec2(k));float d=metres((vec2(t)*2.+.5)*res),g=(m.x*m.y+.02)/(.006+abs(d-z)/z);s+=texelFetch(sum,t,0)*g;w+=g;}s/=w;if(s.a<.002)discard;o=s;}`;
export function createSmoke(W, common, soft) {
  const { G } = W, { gl } = G, own = soft.own, P = G.program('smoke', VS, FS), L = G.program('smokelay', FULL, LAY), data = new Float32Array(CAP*F), out = new Float32Array(CAP*F), far = new Float32Array(CAP), order = new Int32Array(CAP), vao = gl.createVertexArray(), buf = gl.createBuffer(); let n = 0, stamp = -1;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F*4, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  return { CAP, get count() { return n; },
    // asked for again every step, like a jet
    add(p, r, k, c, seed) { if (stamp !== W.frame) { stamp = W.frame; n = 0; } if (n >= CAP || !(k > .01) || !(r > .05)) return; const o = n++*F; data[o] = p[0]; data[o+1] = p[1]; data[o+2] = p[2]; data[o+3] = r; data[o+4] = c[0]; data[o+5] = c[1]; data[o+6] = c[2]; data[o+7] = k > 1 ? 1 : k; data[o+8] = seed*.618034%1; },
    update() { if (stamp !== W.frame) n = 0; },
    // farthest first, since these cover each other
    draw(back, w, h) { if (!n) return; const c = W.cam.p, H = W.hero.p, hx = H[0]-c[0], hy = H[1]+1-c[1], hz = H[2]-c[2], see = Math.sqrt(hx*hx+hy*hy+hz*hz);
      for (let i = 0; i < n; i++) { const o = i*F, x = data[o]-c[0], y = data[o+1]-c[1], z = data[o+2]-c[2], q = x*x+y*y+z*z; let j = i; while (j > 0 && far[j-1] < q) { far[j] = far[j-1]; order[j] = order[j-1]; j--; } far[j] = q; order[j] = i; }
      for (let i = 0; i < n; i++) { const a = order[i]*F, b = i*F; for (let k = 0; k < 9; k++) out[b+k] = data[a+k]; out[b+9] = see < 7 ? see : 7; }
      soft.halve(w, h); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); common.fogCol = W.light.fogCol; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out, 0, n*F); G.use(P, common); G.set(P, own); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      back(); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); G.use(L, common); G.set(L, own); G.full(); } };
}
