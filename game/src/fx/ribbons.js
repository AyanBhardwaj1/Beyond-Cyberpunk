// Smooth lines of light: motion trails, threads and cords. One buffer of points and one draw call for all of them.
import { COMMON } from './glsl.js';
const CAP = 2400, SUB = 5;
const VS = `layout(location=0) in vec4 p0;layout(location=1) in vec4 c0;layout(location=2) in vec4 p1;layout(location=3) in vec4 c1;layout(location=4) in vec4 p2;layout(location=5) in vec4 c2;layout(location=6) in vec4 p3;${COMMON}out float x;out vec4 c;
void main(){gl_Position=vec4(2.,2.,2.,1.);if(p1.w<0.||p2.w<0.)return;vec3 a=p0.w<0.?p1.xyz*2.-p2.xyz:p0.xyz,d=p3.w<0.?p2.xyz*2.-p1.xyz:p3.xyz;float s=float(gl_VertexID>>1)/${SUB}.;x=float((gl_VertexID&1)*2-1);
vec3 A=2.*p1.xyz,B=p2.xyz-a,C=2.*a-5.*p1.xyz+4.*p2.xyz-d,D=-a+3.*p1.xyz-3.*p2.xyz+d,p=.5*(A+s*(B+s*(C+s*D))),t=B+s*(2.*C+s*3.*D),v=p-eye;float dist=length(v);vec3 n=cross(t,v);float l=length(n),turn=l/max(length(t)*dist,1e-5);n/=max(l,1e-6);
float w0=mix(p1.w,p2.w,s),w=max(w0,pix*dist*(c1.a>1.5?.95:.8));c=mix(c1,c2,s);c.rgb*=(c.a>1.5?min(1.,.45+w0/w):min(1.,w0/w))*clear(p)*smoothstep(.02,.16,turn)*smoothstep(.8,2.6,dist);gl_Position=vp*vec4(p+n*w*x,1.);if(c.a>1.5)gl_Position.z-=.0006*gl_Position.w;}`;
// c.a: 0 is a bare hot line, 1 a flat strip of film with bright edges, 2 a solid line that covers what is under it
const FS = `in float x;in vec4 c;out vec4 o;void main(){float a=min(abs(x),1.),line=exp(-a*a*14.)*1.5+(1.-a)*(1.-a)*.22,film=(.20+.8*smoothstep(.62,.86,a))*smoothstep(1.,.86,a);if(c.a>1.5){float s=smoothstep(1.,.45,a);o=vec4(c.rgb*s,s);return;}float k=mix(line,film,c.a);o=vec4(c.rgb*k,0.);}`;
export function createRibbons(W, common) {
  const { G } = W, { gl } = G, P = G.program('ribbon', VS, FS), data = new Float32Array((CAP+1)*8), vao = gl.createVertexArray(), buf = gl.createBuffer(); let n = 0;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i*16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const R = { data, get points() { return n; }, begin() { n = 0; R.cut(); },
    // Where the next point goes: x, y, z, half width, red, green, blue, kind. Write it yourself: eight decimals as arguments would cost eight objects. When full, a spare place
    slot() { return n >= CAP-4 ? CAP*8 : n++*8; },
    point(x, y, z, w, r, g, b, film = 0) { if (n >= CAP-4) return; const o = n++*8; data[o] = x; data[o+1] = y; data[o+2] = z; data[o+3] = w; data[o+4] = r; data[o+5] = g; data[o+6] = b; data[o+7] = film; },
    cut() { if (n < CAP) data[n++*8+3] = -1; },
    draw() { if (n < 4) return; for (let i = 0; i < 3 && n+i < CAP; i++) data[(n+i)*8+3] = -1; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, Math.min(CAP, n+3)*8); G.use(P, common); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, SUB*2+2, n-1); } };
  return R;
}
// What the next trail is drawn with. 0 now, 1 life, 2 half width, 3 4 5 colour, 6 kind, 7 strength at the newest end, 8 length limit
export const BRUSH = new Float64Array(9);
// The recent path of one point, kept in a fixed ring. Reads its numbers from BRUSH.
export function createTrail(max = 26) {
  const d = new Float32Array(max*5), l = new Float64Array(3), B = BRUSH; let head = 0, n = 0, off = true;
  const T = { get live() { return n > 0; }, clear() { n = 0; off = true; }, shift(by) { for (let i = 3; i < d.length; i += 5) d[i] -= by; },
    // strength 0 lifts the pen: the old line fades but nothing new is drawn
    push(p) { const x = p[0], y = p[1], z = p[2], dx = x-l[0], dy = y-l[1], dz = z-l[2], g = dx*dx+dy*dy+dz*dz; if (n && g < .002025) return; if (n && g > 81) n = 0; let k = B[7]; if (k <= .003) { if (off) return; off = true; k = 0; } else off = false; l[0] = x; l[1] = y; l[2] = z; const o = head*5; d[o] = x; d[o+1] = y; d[o+2] = z; d[o+3] = B[0]; d[o+4] = k; head = (head+1)%max; if (n < max) n++; },
    // newest end first, from p if it is given; it fades with age and with the length already drawn, so great speed never turns it into a wire
    draw(R, p) { const now = B[0], life = B[1], width = B[2], r = B[3], g = B[4], b = B[5], film = B[6], reach = B[8], D = R.data; while (n && now-d[((head-n+max)%max)*5+3] > life) n--; if (!n) return; R.cut(); let px = l[0], py = l[1], pz = l[2], run = 0;
      if (p && !off) { const o = R.slot(), k = B[7]; px = p[0]; py = p[1]; pz = p[2]; D[o] = px; D[o+1] = py; D[o+2] = pz; D[o+3] = width; D[o+4] = r*k; D[o+5] = g*k; D[o+6] = b*k; D[o+7] = film; }
      for (let i = n-1; i >= 0; i--) { const o = ((head-n+i+max)%max)*5; let X = d[o], Y = d[o+1], Z = d[o+2]; const dx = X-px, dy = Y-py, dz = Z-pz, step = Math.sqrt(dx*dx+dy*dy+dz*dz), over = run+step-reach; if (over > 0) { const s = 1-over/step; X = px+dx*s; Y = py+dy*s; Z = pz+dz*s; } run += step; const age = 1-(now-d[o+3])/life, far = 1-run/reach, u = age > 0 && far > 0 ? age*far : 0, k = u*Math.sqrt(u)*d[o+4], q = R.slot(); D[q] = X; D[q+1] = Y; D[q+2] = Z; D[q+3] = width*(.15+.85*u); D[q+4] = r*k; D[q+5] = g*k; D[q+6] = b*k; D[q+7] = film; if (over > 0) break; px = X; py = Y; pz = Z; }
      R.cut(); } };
  return T;
}
