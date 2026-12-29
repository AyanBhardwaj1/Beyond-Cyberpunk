// Warnings drawn with light: rings, lanes and fans on the ground, sight lines and soft points in the air. All of them in one draw call.
//   All decimals go through $ (rig.js) in this order without the colour, which is the only argument: ($[0] = x, ..., g.dot(color))
//   ring(x, y, z, r, color, k, wide, fill)      a circle on the ground. fill 0..1 closes in from the edge: when it is full, it happens
//   fan(x, y, z, yaw, len, arc, color, k, fill) a sector on the ground      lane(x, y, z, yaw, len, half, color, k, fill)  a strip
//   line(ax, ay, az, bx, by, bz, w, color, k, dash, run)   a line in the air      dot(x, y, z, r, color, k)
import { $ } from './rig.js';
const CAP = 96, F = 13;
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec2 U;layout(location=2) in vec4 C;layout(location=3) in vec4 Q;uniform mat4 vp;uniform vec3 eye;uniform float fogDen;out vec2 u;out vec4 c;out vec4 q;
void main(){u=U;c=C;q=Q;float d=distance(P,eye);c.rgb*=exp(-d*fogDen*1.4)*smoothstep(.3,1.6,d);gl_Position=vp*vec4(P,1.);gl_Position.z-=.0012*gl_Position.w;}`;
const FS = `in vec2 u;in vec4 c;in vec4 q;uniform float clock;out vec4 o;
void main(){float k=0.;int m=int(c.a+.5);
if(m==0){float r=length(u),e=fwidth(r)*1.5+.004;k=smoothstep(q.x+e,q.x,abs(r-1.+q.x+e));float go=step(.001,q.y);k+=smoothstep(1.-q.y-e,1.-q.y+e,r)*step(r,1.)*(.10+.10*r*r)*go+smoothstep(q.x+e,q.x,abs(r-1.+q.y*(1.-q.x)))*.7*go;}
else if(m==1){float r=length(u),a=abs(atan(u.x,u.y)),e=fwidth(r)*1.5+.004,in1=step(r,1.)*smoothstep(q.x,q.x-.05,a);k=in1*(.05+.16*smoothstep(q.y+e,q.y-e,r)+.32*smoothstep(.03+e,.0,abs(r-q.y)));float w=fract(r*5.-clock*(1.2+3.*q.y));k+=in1*.16*smoothstep(.0,.8,w)*smoothstep(1.,.8,w)*(.3+q.y);float g=r*abs(sin(a-q.x)),h=min(fwidth(g),.02);k+=step(r,1.)*step(a,q.x+.6)*smoothstep(.007+h*1.3,.007-h*.3,g)*.8;k*=smoothstep(.05,.2,r);}
else if(m==2){float a=abs(u.x),core=exp(-a*a*18.)*1.6+(1.-a)*(1.-a)*.35;float d=q.y>0.?smoothstep(.18,.34,abs(fract(u.y*q.y-clock*q.z)-.5)):1.;k=core*mix(.25,1.,d);k*=smoothstep(0.,q.x,u.y);}
else if(m==3){float r=length(u);k=pow(max(0.,1.-r),2.)*1.2+exp(-r*r*60.)*2.5;}
else{float a=abs(u.x),e=fwidth(u.x)*1.5+.004;float s=fract((u.y*q.z-abs(u.x)*q.w)*.5-clock*(.6+1.6*q.y));k=.05+.17*smoothstep(q.y+.01,q.y-.01,u.y)+smoothstep(.05+e,.03,1.-a)*.8+.30*smoothstep(.0,.12,s)*smoothstep(.34,.22,s)*smoothstep(1.,.8,a);k*=smoothstep(0.,.03,u.y)*smoothstep(1.,.96,u.y);}
o=vec4(c.rgb*k,0.);}`;
const basis = [[1, 0, 0], [0, 1, 0]];
export function createGlow(W) {
  const { G } = W, { gl } = G, P = G.program('foe glow', VS, FS), D = new Float32Array(CAP*4*F), I = new Uint16Array(CAP*6), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), own = { vp: null, eye: null, clock: 0, fogDen: .004 }; let n = 0, o = 0;
  for (let i = 0; i < CAP; i++) I.set([i*4, i*4+1, i*4+2, i*4, i*4+2, i*4+3], i*6);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); for (const [l, c, at] of [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 4, 36]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, F*4, at); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  // decimals come through $ (see rig.js), in the order of the list at the top, without the colour
  const ink = (c, m, k, a, b, d, e) => { o = n*4*F; const R = c[0]*k, V = c[1]*k, B = c[2]*k; for (let i = 0, p = o; i < 4; i++, p += F) { D[p+5] = R; D[p+6] = V; D[p+7] = B; D[p+8] = m; D[p+9] = a; D[p+10] = b; D[p+11] = d; D[p+12] = e; } n++; };
  // the strip's half width at an end of a line, seen from the camera: written to sd
  const sd = new Float64Array(3), side = p => { const e = W.cam.p, x = $[p], y = $[p+1], z = $[p+2], dx = $[3]-$[0], dy = $[4]-$[1], dz = $[5]-$[2], a = x-e[0], b = y-e[1], c = z-e[2], X = dy*c-dz*b, Y = dz*a-dx*c, Z = dx*b-dy*a, l = Math.sqrt(X*X+Y*Y+Z*Z) || 1, f = Math.max($[6], .0011*Math.sqrt(a*a+b*b+c*c))/l; sd[0] = X*f; sd[1] = Y*f; sd[2] = Z*f; };
  const uv = (p, u, w) => { D[p+3] = u; D[p+4] = w; };
  return { get count() { return n; }, begin() { n = 0; },
    ring(c) { const k = $[4]; if (n >= CAP || k < .01) return; const x = $[0], y = $[1]+.07, z = $[2], r = $[3]; ink(c, 0, k, $[5], $[6], 0, 0); for (let i = 0, p = o; i < 4; i++, p += F) { const u = i === 1 || i === 2 ? 1 : -1, w = i > 1 ? 1 : -1; D[p] = x+u*r; D[p+1] = y; D[p+2] = z+w*r; uv(p, u, w); } },
    fan(c) { const k = $[6]; if (n >= CAP || k < .01) return; const x = $[0], y = $[1]+.08, z = $[2], len = $[4], arc = $[5], s = Math.sin($[3])*len, t = Math.cos($[3])*len, w = Math.min(1, Math.sin(Math.min(arc, 1.57))+.05); ink(c, 1, k, arc, $[7], 0, 0); for (let i = 0, p = o; i < 4; i++, p += F) { const u = i === 1 || i === 2 ? 1 : -1, e = i > 1 ? 1 : 0; D[p] = x+t*w*u+s*e; D[p+1] = y; D[p+2] = z-s*w*u+t*e; D[p+3] = w*u; D[p+4] = e; } },
    lane(c) { const k = $[6]; if (n >= CAP || k < .01) return; const x = $[0], y = $[1]+.08, z = $[2], len = $[4], half = $[5], s = Math.sin($[3]), t = Math.cos($[3]); ink(c, 4, k, 0, $[7], len/half, 1); for (let i = 0, p = o; i < 4; i++, p += F) { const u = i === 1 || i === 2 ? 1 : -1, e = i > 1 ? 1 : 0; D[p] = x+t*half*u+s*len*e; D[p+1] = y; D[p+2] = z-s*half*u+t*len*e; uv(p, u, e); } },
    line(c) { const k = $[7]; if (n >= CAP || k < .01) return; const dx = $[3]-$[0], dy = $[4]-$[1], dz = $[5]-$[2], L = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1; ink(c, 2, k, Math.min(.3, .4/L), $[8]*L, $[9], 0); for (let e = 0; e < 2; e++) { side(e*3); for (let j = 0; j < 2; j++) { const u = j ? 1 : -1, p = o+(e ? 3-j : j)*F; D[p] = $[e*3]+u*sd[0]; D[p+1] = $[e*3+1]+u*sd[1]; D[p+2] = $[e*3+2]+u*sd[2]; uv(p, u, e); } } },
    dot(c) { const e = W.cam.p, x = $[0], y = $[1], z = $[2], a = x-e[0], b = y-e[1], q = z-e[2], near = Math.min(1, Math.max(.12, (Math.sqrt(a*a+b*b+q*q)-3)/12)), k = $[4]*near, r = $[3]*(.55+.45*near); if (n >= CAP || k < .01) return; const s = basis[0], t = basis[1]; ink(c, 3, k, 0, 0, 0, 0); for (let i = 0, p = o; i < 4; i++, p += F) { const u = i === 1 || i === 2 ? r : -r, w = i > 1 ? r : -r; D[p] = x+s[0]*u+t[0]*w; D[p+1] = y+s[1]*u+t[1]*w; D[p+2] = z+s[2]*u+t[2]*w; D[p+3] = i === 1 || i === 2 ? 1 : -1; D[p+4] = i > 1 ? 1 : -1; } },
    look(right, up) { basis[0] = right; basis[1] = up; },
    draw(vp) { if (!n) return; own.vp = vp; own.eye = W.cam.p; own.clock = W.time%64; own.fogDen = W.light.fogDen ?? .004; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n*4*F); G.use(P, own); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, n*6, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); } };
}
