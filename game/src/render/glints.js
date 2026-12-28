// The long broken streaks that lamps lay on water, towards whoever looks. One instanced draw: each light owns a strip of the surface, found from the
// slopes that could mirror it, so it works from any height, off the edge of the picture and at any distance, and bridges hide it as they should.
import { FOG, SEA } from './air.js';
const TILT = .14, LONG = 2.5;                    // the steepest wave that still gives a glint, radians; how much longer than wide the streaks are drawn
const VS = `layout(location=0) in vec4 P;layout(location=1) in vec4 C;layout(location=2) in vec4 D;uniform mat4 vp;uniform vec3 eye;uniform sampler2D power;out vec3 wp;flat out vec4 lp;flat out vec3 col;flat out vec2 face;
float hE,hL,R;float solve(float t){float a=-90.,b=R+90.;for(int i=0;i<13;i++){float x=(a+b)*.5;if(.5*(atan(hE,x)-atan(hL,R-x))>t)a=x;else b=x;}return (a+b)*.5;}
float side(float x){float e=length(vec2(hE,x)),l=length(vec2(hL,R-x));return ${TILT}*(hE*l+hL*e)/(e+l);}
void main(){int id=int(D.z);float k=texelFetch(power,ivec2(id&255,id>>8),0).r;hE=eye.y-(${SEA.toFixed(3)});hL=P.y-(${SEA.toFixed(3)});vec2 q=P.xz-eye.xz;R=length(q);vec2 u=R>.01?q/R:vec2(0.,1.);gl_Position=vec4(2.,2.,2.,1.);if(k<.02||hE<.1)return;
float a=solve(${(TILT*LONG).toFixed(3)}),b=solve(-${(TILT*LONG).toFixed(3)}),w=max(side((a+b)*.5),max(side(a),side(b))),x=(gl_VertexID&1)==0?a:b,y=(gl_VertexID>>1)==0?-w:w;vec2 p=eye.xz+u*x+vec2(-u.y,u.x)*y;wp=vec3(p.x,${(SEA+.012).toFixed(3)},p.y);lp=vec4(P.xyz,C.w);col=C.rgb*k*P.w;face=D.xy;gl_Position=vp*vec4(wp,1.);gl_Position.z-=.00002*gl_Position.w;}`;
const fs = SLOPE => `uniform vec3 eye,fogCol;uniform float fogDen,time,rainy;uniform sampler2D ripple;${FOG}${SLOPE}
in vec3 wp;flat in vec4 lp;flat in vec3 col;flat in vec2 face;out vec4 o;void main(){vec3 V=eye-wp,L=lp.xyz-wp;float d=length(V),r=length(L);V/=d;L/=r;vec3 h=V+L,N=waterN(wp.xz,max(d,30.));vec2 s=h.xz/h.y-N.xz/N.y*2.1,u=normalize(lp.xz-eye.xz+1e-4);s=vec2(dot(s,u)*${(1/LONG).toFixed(2)},dot(s,vec2(-u.y,u.x)));float g=.026+.022*smoothstep(15.,170.,d)+lp.w*.4/r,I=exp(-dot(s,s)/(g*g))*min(1.,.036/g)*mix(1.,.42,smoothstep(35.,170.,d)*smoothstep(.10,.45,V.y));if(I<.004)discard;
float f=dot(face,face)>.1?max(.12,dot(normalize(-L.xz+1e-4),face)):1.;o=vec4(col*I*f*(.34+.66*pow(1.-V.y,4.))*fogClear(wp)/(1.+r*.012),0.);}`;
export function createGlints(W, C, SLOPE) {
  const { G } = W, { gl } = G, pools = C.solid.boxes.filter(b => b.kind === 'water').map(b => [b.c[0]-b.ex, b.c[2]-b.ez, b.c[0]+b.ex, b.c[2]+b.ez]), data = [], skip = b => b.kind === 'sign' || b.kind === 'rail' || b.kind === 'post', cl = (x, a, b) => Math.min(b, Math.max(a, x));
  for (const l of C.lamps) { if (l.kind === 'window' || l.p[1] < SEA+.4) continue; let best = null, bd = 17;
    for (const [x0, z0, x1, z1] of pools) { const x = cl(l.p[0], x0+.5, x1-.5), z = cl(l.p[2], z0+.5, z1-.5), d = Math.hypot(x-l.p[0], z-l.p[2]); if (d < bd) { bd = d; best = [cl(l.p[0], x0+4, x1-4), SEA+.4, cl(l.p[2], z0+4, z1-4)]; } } if (!best) continue;
    const v = [best[0]-l.p[0], best[1]-l.p[1], best[2]-l.p[2]], q = Math.hypot(...v), k = Math.min(.6, q*.4)/q; if (!C.solid.clear([l.p[0]+v[0]*k, l.p[1]+v[1]*k, l.p[2]+v[2]*k], best, skip)) continue;   // the light has to reach the water
    const n = l.n, flat = Math.hypot(n[0], n[2]), sign = l.kind === 'sign' && flat > .5; data.push(...l.p, (sign ? .75 : 1.25)*cl(Math.sqrt(l.gain/22), .45, 1.25), ...l.color, sign ? .7 : .35, sign ? n[0]/flat : 0, sign ? n[2]/flat : 0, l.id, 0); }
  const count = data.length/12, vao = gl.createVertexArray(), prog = G.program('glints', VS, fs(SLOPE)), rows = C.lampPower.length/256, own = { power: G.tex(256, rows, { internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, filter: gl.NEAREST, data: C.lampPower }) };
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  return { count, draw(common) { if (!count) return; gl.bindTexture(gl.TEXTURE_2D, own.power.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, rows, gl.RED, gl.UNSIGNED_BYTE, C.lampPower);
    G.use(prog, common); G.set(prog, own); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.depthMask(true); gl.disable(gl.BLEND); } };
}
