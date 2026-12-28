// GREY-BOX STAND-IN for Lantern Ward. Same interface as the finished district (see ENGINE.md), so other systems can be built on it.
import { Solid } from '../engine/solid.js';
import { LIGHT } from '../render/light.js';
import { rng } from '../engine/math.js';
export async function createCity(W) {
  const { G } = W, { gl } = G, r = rng(7), solid = new Solid(), lamps = [], blocks = [], v = [], ix = [];
  const box = (c, h, yaw, kind, block, col) => { const b = solid.add({ c, h, yaw, kind, block }); const base = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const n of base) { const u = n[1] ? [1, 0, 0] : [0, 1, 0], w = [n[1]*u[2]-n[2]*u[1], n[2]*u[0]-n[0]*u[2], n[0]*u[1]-n[1]*u[0]], k = v.length/10; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = [0, 1, 2].map(i => (n[i]+u[i]*s+w[i]*t)*h[i]); v.push(c[0]+l[0]*b.cos+l[2]*b.sin, c[1]+l[1], c[2]-l[0]*b.sin+l[2]*b.cos, n[0]*b.cos+n[2]*b.sin, n[1], -n[0]*b.sin+n[2]*b.cos, ...col, kind === 'sign' ? lamps.length+1 : 0); } ix.push(k, k+1, k+2, k, k+2, k+3); } return b; };
  const lamp = (p, color, rad, gain, kind, block, n = [0, -1, 0]) => { const l = { id: lamps.length, p, n, color, r: rad, gain, power: 1, charge: 1, kind, block }; lamps.push(l); return l; };
  box([0, -1, 0], [210, 1, 210], 0, 'street', -1, [.10, .11, .13]);
  const cols = [[1, .55, .20], [1, .36, .28], [.25, .85, .95], [1, .72, .38]], perches = [], patrols = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const id = blocks.length, x = i*52, z = j*52; blocks.push({ id, name: `Block ${id+1}`, c: [x, 0, z], r: 30, power: 1 });
    if (i || j) for (const [a, b] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { const h = 8+Math.floor(r()*r()*13)*3.2; box([x+a, h/2, z+b], [8.2, h/2, 8.2], 0, 'building', id, [.13+.05*r(), .13+.04*r(), .15]); perches.push([x+a, h, z+b]); box([x+a, h+.5, z+b+7.9], [8.2, .5, .3], 0, 'ledge', id, [.2, .19, .18]);
      const s = Math.floor(r()*4), y = Math.min(h-2, 5+r()*14), side = a < 0 ? -1 : 1; lamp([x+a+side*9.2, y, z+b], cols[s], 17, 26, 'sign', id, [side, 0, 0]); lamps.pop(); box([x+a+side*8.7, y, z+b], [.14, 1.9, 1.1], 0, 'sign', id, cols[s]); lamp([x+a+side*9.4, y, z+b], cols[s], 17, 26, 'sign', id, [side, 0, 0]); }
    for (const [a, b] of [[-23, -23], [23, 23]]) { lamp([x+a, 5.2, z+b], [1, .60, .26], 15, 30, 'lamp', id); box([x+a, 2.6, z+b], [.07, 2.6, .07], 0, 'post', id, [.1, .1, .1]); }
    patrols.push([[x-23, .02, z-23], [x+23, .02, z-23], [x+23, .02, z+23], [x-23, .02, z+23]]); }
  const mesh = G.mesh(new Float32Array(v), new Uint32Array(ix), 40, [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.FLOAT, false, 12], [2, 3, gl.FLOAT, false, 24], [3, 1, gl.FLOAT, false, 36]]), pw = new Float32Array(256).fill(1);
  const prog = G.program('greybox', `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=2) in vec3 C;layout(location=3) in float S;uniform mat4 vp;uniform float pw[256];out vec3 wp,n,c;out float e;void main(){wp=P;n=N;c=C;e=S>0.?pw[int(S)-1]:-1.;gl_Position=vp*vec4(P,1.);}`,
    `${LIGHT}in vec3 wp,n,c;in float e;out vec4 o;void main(){vec3 N=normalize(n),V=normalize(eye-wp);if(e>=0.){o=vec4(fogged(c*(.05+e*4.),wp),1.);return;}vec3 a=c;vec3 q=fract(wp/vec3(4.,3.2,4.));if(abs(N.y)<.5)a*=.82+.18*step(.12,q.y);o=vec4(fogged(shade(wp,N,V,a,.55,0.,1.),wp),1.);}`);
  const cell = 24, lg = new Map(); for (const l of lamps) { const k = Math.floor(l.p[0]/cell)+','+Math.floor(l.p[2]/cell); if (!lg.has(k)) lg.set(k, []); lg.get(k).push(l); }
  const C = { solid, lamps, blocks, spawn: { p: [23, .02, 0], yaw: Math.PI }, points: { perches, patrols, encounters: patrols.map(p => p[0]) }, bounds: [-205, -205, 205, 205],
    eachLamp(p, R, fn) { for (let x = Math.floor((p[0]-R)/cell); x <= Math.floor((p[0]+R)/cell); x++) for (let z = Math.floor((p[2]-R)/cell); z <= Math.floor((p[2]+R)/cell); z++) for (const l of lg.get(x+','+z) ?? []) fn(l); },
    blockAt(p) { let b = null, d = 1e9; for (const k of blocks) { const q = (k.c[0]-p[0])**2+(k.c[2]-p[2])**2; if (q < d) { d = q; b = k; } } return b; },
    // how lit a point is, 0 dark to 1 bright, for stealth
    lightAt(p) { let s = .06; C.eachLamp(p, 20, l => { const d = Math.hypot(l.p[0]-p[0], l.p[1]-p[1], l.p[2]-p[2]); if (d < l.r && l.power > .02) { const w = 1-(d/l.r)**2; s += l.power*l.gain*w*w/(d*d+6)*.35; } }); return Math.min(1, s); },
    update(dt) { for (const l of lamps) { l.charge = Math.min(1, l.charge+dt*.02); l.power += (l.charge-l.power)*Math.min(1, dt*6); pw[l.id] = l.power; } for (const b of blocks) { let s = 0, n = 0; for (const l of lamps) if (l.block === b.id) { s += l.power; n++; } b.power = n ? s/n : 1; } },
    draw(vp) { gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); G.use(prog, { vp, pw, ...W.light.uniforms(W.hero?.p ?? W.cam.p) }); mesh.draw(); }, drawDepth() {} };
  return C;
}
