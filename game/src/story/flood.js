// Water that rises where he stands: the arcades under the quays when the gates open (mission 6).
//   const F = createFlood(W)      F.open(areas, y)   areas: [[x0, z0, x1, z1], ..] in metres, y the usual level. Towards both ends in z it sinks back to that level
//   F.to(y)                       where it is going; it follows at most .4 m a second      F.y  the level now      F.on
//   F.keep(areas, y)              the same water goes on (from one checkpoint to the next), or opens when there is none
//   F.shut()                      it runs off, and costs nothing once it is gone
//   W.tide                        metres above the usual level, 0 without a flood: for whatever floats
//   F.deep(p)                     how deep somebody with their feet at p stands in it, 0 outside
// Drawn as one flat sheet after everything solid: walls, pillars and steps cut it by themselves. One draw call, and none when it is out of sight.
import { LIGHT } from '../render/light.js';
import { hyp } from './len.js';
const VS = 'layout(location=0) in vec3 P;uniform mat4 vp;uniform float level,usual;out vec3 wp;void main(){wp=vec3(P.x,mix(usual-.02,level,P.z),P.y);gl_Position=vp*vec4(wp,1.);}';
const FS = `${LIGHT}
uniform vec4 rings[6];uniform float clock,high;in vec3 wp;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
// it comes in from the south, so it runs north in long slow folds with small ones across them
float hill(vec2 p){float t=clock;return ns(p*vec2(.9,.45)-vec2(.1*t,.55*t))*.6+ns(p*vec2(2.3,1.7)-vec2(-.25*t,.95*t))*.28+ns(p*6.1+vec2(.4*t,-1.1*t))*.12;}
void main(){vec3 V=normalize(eye-wp);vec2 p=wp.xz;float d=distance(eye,wp),e=.05,near=1.-smoothstep(18.,60.,d);
float a=hill(p);vec2 g=vec2(hill(p+vec2(e,0.))-a,hill(p+vec2(0.,e))-a)/e*mix(.035,.10,near);
for(int i=0;i<6;i++){vec4 r=rings[i];if(r.w<=0.)continue;vec2 q=p-r.xy;float l=length(q)+1e-4,s=l-r.z;g+=q/l*sin(s*13.)*exp(-s*s*7.)*r.w*.42;}
vec3 N=normalize(vec3(-g.x,1.,-g.y));float f=pow(1.-max(dot(N,V),0.),4.);
// the colour of the canal, browner. What it mirrors comes from render/wet.js, which reads the alpha that draw() sets
float scum=smoothstep(.58,.86,ns(p*vec2(3.1,.42)-vec2(.2*ns(p*.7),.55*clock))*.62+ns(p*vec2(9.,2.2)-vec2(0.,.8*clock))*.38)*near*.55;vec3 alb=mix(vec3(.016,.036,.034),vec3(.060,.058,.042),scum);
vec3 c=alb*(ambient(N)*1.5+vec3(.03,.045,.05))+lamps(wp,N,V,alb*1.6,.34,0.);
o=vec4(max(fogged(c,wp),vec3(0.)),clamp(.56+.34*f+.36*high+.10*scum,0.,.97));}`;
export function createFlood(W) {
  const F = { on: false, y: -99 }, rings = new Float32Array(24), U = { vp: null, level: 0, usual: 0, clock: 0, high: 0, rings }, STEP = 3, RUN = 26; W.tide = 0; let prog = null, vao = null, buf = null, idx = 0, areas = [], want = -99, floor = -99, base = -99, draining = false, next = 0, last = [1e9, 0, 0], mid = [0, 0, 0], reach = 0;
  W.warm?.add(() => { prog ??= W.G.program('story flood', VS, FS); });
  function build() {
    const { gl } = W.G, v = [], ix = []; for (const [x0, z0, x1, z1] of areas) { const nx = Math.max(1, Math.ceil((x1-x0)/STEP)), nz = Math.max(1, Math.ceil((z1-z0)/STEP)), k = v.length/3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const z = z0+(z1-z0)*j/nz, e = Math.max(0, Math.min(1, (Math.min(z-z0, z1-z)-1)/RUN)); v.push(x0+(x1-x0)*i/nx, z, e*e*(3-2*e)); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = k+j*(nx+1)+i; ix.push(a, a+nx+1, a+1, a+1, a+nx+1, a+nx+2); } }
    prog ??= W.G.program('story flood', VS, FS); vao ??= gl.createVertexArray(); buf ??= [gl.createBuffer(), gl.createBuffer()]; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); idx = ix.length;
  }
  let stale = false;
  F.open = (list, y) => { areas = list; stale = true; F.on = true; draining = false; F.y = want = floor = base = y; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const a of list) { x0 = Math.min(x0, a[0]); z0 = Math.min(z0, a[1]); x1 = Math.max(x1, a[2]); z1 = Math.max(z1, a[3]); } mid = [(x0+x1)/2, y, (z0+z1)/2]; reach = hyp(x1-x0, z1-z0)/2; rings.fill(0); };
  F.keep = (list, y) => { if (!F.on) return F.open(list, y); draining = false; };
  F.to = y => { if (!draining) want = y; }; F.shut = () => { if (F.on) { draining = true; want = floor-.5; } };
  const inside = p => areas.some(a => p[0] > a[0] && p[0] < a[2] && p[2] > a[1] && p[2] < a[3]);
  F.deep = p => F.on && F.y > p[1] && F.y-p[1] < 2.4 && inside(p) ? F.y-p[1] : 0;
  F.ring = (x, z, k = 1) => { const i = next*4; next = (next+1)%6; rings[i] = x; rings[i+1] = z; rings[i+2] = .15; rings[i+3] = k; };
  F.update = dt => {
    if (!F.on) return; const s = (draining ? .16 : .4)*dt; F.y += Math.max(-s, Math.min(s, want-F.y)); if (draining && F.y <= floor-.45) { F.on = false; W.tide = 0; return; } W.tide = Math.max(0, F.y-base);
    for (let i = 0; i < 24; i += 4) if (rings[i+3] > 0) { rings[i+2] += dt*1.5; rings[i+3] = Math.max(0, rings[i+3]-dt*.75); }
    // whoever wades leaves rings behind; the deeper, the slower
    const H = W.hero, d = F.deep(H.p); if (d > .03 && H.grounded) { const v = hyp(H.v[0], H.v[2]), m = hyp(H.p[0]-last[0], H.p[2]-last[2]); if (m > (v > 4 ? 1.1 : .7)) { last[0] = H.p[0]; last[2] = H.p[2]; F.ring(H.p[0], H.p[2], Math.min(1, .35+v*.09)); if (v > 3) W.fx?.splash?.([H.p[0], F.y, H.p[2]], Math.min(.9, .2+v*.05+d*.3)); } if (d > .28 && !H.act) { const k = Math.exp(-Math.min(1, d)*2.6*dt); H.v[0] *= k; H.v[2] *= k; } }
  };
  F.draw = vp => {
    if (!F.on || !W.G) return; const e = W.cam.p; if (hyp(mid[0]-e[0], mid[1]-e[1], mid[2]-e[2]) > reach+90) return; if (stale) { stale = false; build(); } const { gl } = W.G;
    U.vp = vp; U.level = F.y; U.usual = base; U.clock = W.time; U.high = Math.max(0, Math.min(1, (F.y-base)*.6)); W.G.use(prog, W.light.uniforms(W.cam.p, true)); W.G.set(prog, U);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, .14); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.CONSTANT_ALPHA); gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, idx, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  };
  return F;
}
