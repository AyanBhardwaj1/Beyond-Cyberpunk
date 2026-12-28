// Draws every actor. Uses assets/cast when it exists, else a capsule stand-in, so the game always runs.
import { LIGHT } from './light.js';
import { m4, quat } from '../engine/math.js';
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=5) in float A;layout(location=2) in uvec4 M;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;uniform mat4 bones[40];out vec3 wp,n;out float ao;flat out int mat;
void main(){mat4 m=bones[B.x]*K.x+bones[B.y]*K.y+bones[B.z]*K.z+bones[B.w]*K.w;vec4 w=m*vec4(P,1.);wp=w.xyz;n=mat3(m)*N;ao=A;mat=int(M.x);gl_Position=vp*w;}`;
const FS = `${LIGHT}
in vec3 wp,n;in float ao;flat in int mat;uniform vec4 pal[16];uniform vec4 glow[16];uniform float flash,seams;out vec4 o;
void main(){vec3 N=normalize(n),V=normalize(eye-wp);vec4 a=pal[mat],g=glow[mat];float metal=g.a;vec3 c=shade(wp,N,V,a.rgb,a.a,metal,ao);float rim=pow(1.-max(dot(N,V),0.),3.);c+=ambient(N)*rim*1.6*ao;c+=g.rgb*seams;c=mix(c,vec3(3.),flash);o=vec4(fogged(c,wp),1.);}`;
const SHADOW_VS = `layout(location=0) in vec3 P;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;uniform mat4 bones[40];void main(){mat4 m=bones[B.x]*K.x+bones[B.y]*K.y+bones[B.z]*K.z+bones[B.w]*K.w;gl_Position=vp*m*vec4(P,1.);}`;
export async function createFigures(W, load) {
  const { G } = W, { gl } = G, prog = G.program('figure', VS, FS), depth = G.program('figureDepth', SHADOW_VS, 'void main(){}'), M = new Float32Array(40*16), F = { defs: {}, meshes: {}, Body: null, prog, depth };
  const attrs = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]];
  const mesh = b => G.mesh(b.verts, b.index, b.stride, attrs);
  try { const cast = await load.json('./assets/cast/cast.json'), mod = await import('../body.js'); F.Body = mod.Body; const all = cast.people ?? cast.cast; for (const id in all) { F.defs[id] = { ...cast, ...all[id], id }; F.meshes[id] = mesh(await load.bin(`./assets/cast/${all[id].file ?? id+'.bin'}`, all[id].bytes ?? 1e6)); } } catch (e) { console.warn('cast assets not ready, using stand-ins:', e.message); }
  const capsule = (() => { const v = [], ix = [], R = 12, S = 16; for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const a = i/R*Math.PI, b = j/S*Math.PI*2, y = Math.cos(a), r = Math.sin(a); v.push([r*Math.cos(b)*.3, (y > 0 ? 1.42 : .3)+y*.3, r*Math.sin(b)*.3, r*Math.cos(b), y, r*Math.sin(b), Math.abs(b-Math.PI/2) < .5 && i > 1 && i < 5 ? 1 : 0]); if (i < R && j < S) { const k = i*(S+1)+j; ix.push(k, k+1, k+S+1, k+1, k+S+2, k+S+1); } }
    const buf = new ArrayBuffer(v.length*28), d = new DataView(buf); v.forEach((q, i) => { const o = i*28; for (let k = 0; k < 3; k++) { d.setFloat32(o+k*4, q[k], true); d.setInt8(o+12+k, q[3+k]*127); } d.setUint8(o+15, 255); d.setUint8(o+16, q[6]); d.setUint8(o+24, 255); }); return G.mesh(new Uint8Array(buf), new Uint32Array(ix), 28, attrs); })();
  const standIn = { hero: [[.80, .77, .70, .5], [1.6, .55, .12]], choir: [[.62, .20, .16, .8], [.1, .9, 1.1]], civ: [[.16, .20, .26, .9], [0, 0, 0]] };
  F.matrices = a => { const w = m4.trs(a.p, quat.axis(0, 1, 0, a.yaw), a.scale ?? 1); if (a.body) a.body.write(w, M); else M.set(w, 0); return M; };
  F.palette = a => { if (a.pal) return a; const def = a.body && F.defs[a.figure]; a.pal = new Float32Array(64); a.glow = new Float32Array(64); const set = (i, c, r, m, e) => { a.pal.set([...c, r], i*4); a.glow.set([...e, m], i*4); };
    if (def) def.palette.forEach((p, i) => set(i, p.color, p.rough, p.metal ?? 0, p.emit ?? [0, 0, 0])); else { const s = standIn[a.team] ?? standIn.civ; set(0, s[0].slice(0, 3), s[0][3], 0, [0, 0, 0]); set(1, [.05, .05, .05], .5, 0, s[1]); } return a; };
  F.meshOf = a => a.body ? F.meshes[a.figure] : capsule;
  F.draw = (vp, actors) => { gl.enable(gl.DEPTH_TEST); for (const a of actors) { if (a.hidden) continue; F.palette(a); G.use(prog, { vp, bones: F.matrices(a), pal: a.pal, glow: a.glow, flash: a.flash ?? 0, seams: a.seams ?? 1, ...W.light.uniforms([a.p[0], a.p[1]+1, a.p[2]]) }); F.meshOf(a).draw(); } };
  F.drawDepth = (vp, actors) => { for (const a of actors) { if (a.hidden) continue; G.use(depth, { vp, bones: F.matrices(a) }); F.meshOf(a).draw(); } };
  return F;
}
