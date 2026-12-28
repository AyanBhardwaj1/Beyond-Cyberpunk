// Warnings drawn with light: rings, lanes and fans on the ground, sight lines and soft points in the air. All of them in one draw call.
//   ring(x, y, z, r, color, k, wide, fill)      a circle on the ground. fill 0..1 closes in from the edge: when it is full, it happens
//   fan(x, y, z, yaw, len, arc, color, k, fill) a sector on the ground      lane(x, y, z, yaw, len, half, color, k, fill)  a strip
//   line(ax, ay, az, bx, by, bz, w, color, k, dash, run)   a line in the air      dot(x, y, z, r, color, k)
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
const basis = [[1, 0, 0], [0, 1, 0]]; let sx = 0, sy = 0, sz = 0;
export function createGlow(W) {
  const { G } = W, { gl } = G, P = G.program('foe glow', VS, FS), D = new Float32Array(CAP*4*F), I = new Uint16Array(CAP*6), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), own = { vp: null, eye: null, clock: 0, fogDen: .004 }; let n = 0, o = 0;
  for (let i = 0; i < CAP; i++) I.set([i*4, i*4+1, i*4+2, i*4, i*4+2, i*4+3], i*6);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); for (const [l, c, at] of [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 4, 36]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, F*4, at); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  let R = 0, B = 0, V = 0, M = 0, q0 = 0, q1 = 0, q2 = 0, q3 = 0; const ink = (c, k, m, a, b, d = 0, e = 0) => { R = c[0]*k; V = c[1]*k; B = c[2]*k; M = m; q0 = a; q1 = b; q2 = d; q3 = e; o = n*4*F; n++; };
  const v = (x, y, z, u, w) => { D[o] = x; D[o+1] = y; D[o+2] = z; D[o+3] = u; D[o+4] = w; D[o+5] = R; D[o+6] = V; D[o+7] = B; D[o+8] = M; D[o+9] = q0; D[o+10] = q1; D[o+11] = q2; D[o+12] = q3; o += F; };
  const side = (x, y, z, dx, dy, dz, w) => { const e = W.cam.p, p = x-e[0], q = y-e[1], r = z-e[2], X = dy*r-dz*q, Y = dz*p-dx*r, Z = dx*q-dy*p, l = Math.hypot(X, Y, Z) || 1, f = Math.max(w, .0011*Math.hypot(p, q, r))/l; sx = X*f; sy = Y*f; sz = Z*f; };
  return { get count() { return n; }, begin() { n = 0; },
    ring(x, y, z, r, c, k = 1, wide = .04, fill = 0) { if (n >= CAP || k < .01) return; ink(c, k, 0, wide, fill); y += .07; v(x-r, y, z-r, -1, -1); v(x+r, y, z-r, 1, -1); v(x+r, y, z+r, 1, 1); v(x-r, y, z+r, -1, 1); },
    fan(x, y, z, yaw, len, arc, c, k = 1, fill = 0) { if (n >= CAP || k < .01) return; ink(c, k, 1, arc, fill); y += .08; const s = Math.sin(yaw)*len, t = Math.cos(yaw)*len, w = Math.min(1, Math.sin(Math.min(arc, 1.57))+.05); v(x-t*w, y, z+s*w, -w, 0); v(x+t*w, y, z-s*w, w, 0); v(x+t*w+s, y, z-s*w+t, w, 1); v(x-t*w+s, y, z+s*w+t, -w, 1); },
    lane(x, y, z, yaw, len, half, c, k = 1, fill = 0) { if (n >= CAP || k < .01) return; ink(c, k, 4, 0, fill, len/half, 1); y += .08; const s = Math.sin(yaw), t = Math.cos(yaw), a = t*half, b = -s*half; v(x-a, y, z-b, -1, 0); v(x+a, y, z+b, 1, 0); v(x+a+s*len, y, z+b+t*len, 1, 1); v(x-a+s*len, y, z-b+t*len, -1, 1); },
    line(ax, ay, az, bx, by, bz, w, c, k = 1, dash = 0, run = 0) { if (n >= CAP || k < .01) return; const dx = bx-ax, dy = by-ay, dz = bz-az, L = Math.hypot(dx, dy, dz) || 1; ink(c, k, 2, Math.min(.3, .4/L), dash*L, run); side(ax, ay, az, dx, dy, dz, w); v(ax-sx, ay-sy, az-sz, -1, 0); v(ax+sx, ay+sy, az+sz, 1, 0); side(bx, by, bz, dx, dy, dz, w); v(bx+sx, by+sy, bz+sz, 1, 1); v(bx-sx, by-sy, bz-sz, -1, 1); },
    dot(x, y, z, r, c, k = 1) { const e = W.cam.p, near = Math.min(1, Math.max(.12, (Math.hypot(x-e[0], y-e[1], z-e[2])-3)/12)); k *= near; r *= .55+.45*near; if (n >= CAP || k < .01) return; const a = basis[0], b = basis[1]; ink(c, k, 3, 0, 0); v(x-(a[0]+b[0])*r, y-(a[1]+b[1])*r, z-(a[2]+b[2])*r, -1, -1); v(x+(a[0]-b[0])*r, y+(a[1]-b[1])*r, z+(a[2]-b[2])*r, 1, -1); v(x+(a[0]+b[0])*r, y+(a[1]+b[1])*r, z+(a[2]+b[2])*r, 1, 1); v(x-(a[0]-b[0])*r, y-(a[1]-b[1])*r, z-(a[2]-b[2])*r, -1, 1); },
    look(right, up) { basis[0] = right; basis[1] = up; },
    draw(vp) { if (!n) return; own.vp = vp; own.eye = W.cam.p; own.clock = W.time%64; own.fogDen = W.light.fogDen ?? .004; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n*4*F); G.use(P, own); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, n*6, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); } };
}
