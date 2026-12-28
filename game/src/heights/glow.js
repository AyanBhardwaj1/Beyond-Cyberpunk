// Light in the wet air round the strips, lamps and beacons of the upper city. One instanced call, added to the picture.
import { TINTS } from './shade.js';
const VS = `layout(location=0) in vec4 A;layout(location=1) in vec4 B;layout(location=2) in vec4 C;uniform mat4 vp;uniform vec3 eye,right,up;uniform float time,dim;out vec2 q;flat out vec4 c;flat out float len;
void main(){vec2 s=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);q=s;c=vec4(C.rgb*(B.w>2.5?1.:dim),C.w);float w=A.w,kind=B.w;vec3 p;len=1.;
if(kind<.5){vec3 d=B.xyz-A.xyz;float L=length(d);d/=L;vec3 m=mix(A.xyz,B.xyz,s.y*.5+.5),v=eye-m;vec3 x=normalize(cross(d,v));float far=length(v);p=m+x*s.x*w*(1.+far*.004)+d*s.y*w*.6+v/far*min(w*.5,far*.4);len=L/w*.5;c.rgb*=smoothstep(3.,22.,far)*(.6+.4*abs(dot(normalize(cross(d,x)),v/far)));}
else if(kind>2.5){float h=B.y,f=fract(time*(.16+.09*fract(C.w*3.7))+C.w),a=C.w*39.+f*1.6,r=B.x*(.35+.6*fract(C.w*7.3));vec3 c0=A.xyz+vec3(cos(a)*r,f*h,sin(a)*r);vec3 v=eye-c0;float far=length(v);p=c0+right*s.x*w*(1.+far*.02)+vec3(0.,1.,0.)*s.y*(1.2+2.2*f);len=1.;c.rgb*=smoothstep(0.,.12,f)*smoothstep(1.,.6,f)*smoothstep(2.,8.,far)*smoothstep(130.,60.,far);}
else{vec3 v=eye-A.xyz;float far=length(v);w*=1.+far*.005;p=A.xyz+(right*s.x+up*s.y)*w+v/far*min(w*.6,far*.4);c.rgb*=smoothstep(1.,6.,far);if(kind>1.5)c.rgb*=.10+.90*smoothstep(.55,.98,sin(time*2.1+C.w));}
gl_Position=vp*vec4(p,1.);}`;
const FS = `in vec2 q;flat in vec4 c;flat in float len;out vec4 o;void main(){float r=len>1.?length(vec2(q.x,max(0.,(abs(q.y)-1.)*len+1.))):length(q),g=max(1.-r,0.);g=g*g*(.35+1.6*g*g*g);o=vec4(c.rgb*g,0.);}`;
export function createGlow(W, list) {
  const { G } = W, { gl } = G, prog = G.program('heights glow', VS, FS), D = new Float32Array(list.length*12);
  list.forEach((g, i) => { const t = TINTS[g.tint], k = (g.kind === 0 ? .085 : g.kind === 1 ? .28 : g.kind === 3 ? .10 : 1)*g.k, b = g.b ?? g.a; D.set([...g.a, g.w, ...b, g.kind, t[0]*k, t[1]*k, t[2]*k, g.phase ?? 0], i*12); });
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const U = { vp: null, eye: null, right: null, up: null, time: 0, dim: 1 };
  return { count: list.length, draw(vp, right, up) { U.vp = vp; U.eye = W.cam.p; U.right = right; U.up = up; U.time = W.time; U.dim = W.light.day.glow; gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); G.use(prog, U); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, list.length); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); } };
}
