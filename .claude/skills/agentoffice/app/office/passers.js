// The people close by on the plaza: the real figures of the office in other clothes. They walk round the water, sit on the benches and talk over a coffee.
// They stand for nobody: they are not agents and carry no names. How they move is in motion.js (outdoors); here is who is where, their light and their shadows.
import { v3 } from '../engine/math.js';
import { personMesh, peopleProgram, drawPeople, Person } from './people.js';
import { dressed } from './scene.js';
import { GROUND, LONG, SLOPE } from './street.js';

const Q = Math.PI/2, U0 = -.7, U1 = 7.1, W = .85, TW = 256, TH = 96;      // a shadow lies in this rectangle: along the light from U0 to U1, W to each side; so many points
// Does the sun reach this place? It does where the paving is bright on which this place throws its shadow.
const ROOM = `const vec3 SUN=vec3(.79428,.26807,-.54607);const vec3 SUNC=vec3(1.,.60,.30)*2.39;${GROUND}vec3 boxed(vec3 p,vec3 r,vec3 c){return r;}float sunAt(vec3 p){vec2 q=p.xz-SUN.xz/SUN.y*p.y;return mapped(q)?smoothstep(.60,.92,ground(q).r):1.;}`;
const FLAT_VS = `layout(location=0) in vec3 aP;layout(location=7) in uvec3 aB;layout(location=9) in vec3 aW;uniform mat4 bones[56];uniform vec3 lo,hi;uniform vec2 at;${LONG}void main(){mat4 m=bones[aB.x]*aW.x+bones[aB.y]*aW.y+bones[aB.z]*aW.z;vec3 p=(m*vec4(lo+aP*(hi-lo),1.)).xyz;vec2 d=p.xz-at;gl_Position=vec4((dot(d,AWAY)+p.y*${SLOPE}-(${U0}))/${U1-U0}*2.-1.,dot(d,ACROSS)/${W},0.,1.);}`;
const FLAT_FS = `out vec4 o;void main(){o=vec4(1.);}`;
const DROP_VS = `uniform mat4 vp;uniform vec2 at;out vec2 G;flat out vec2 A;${LONG}void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);G=vec2(mix(${U0},${U1},q.x),mix(-${W},${W},q.y));vec2 p=at+AWAY*G.x+ACROSS*G.y;gl_Position=vp*vec4(p.x,.013,p.y,1.);A=at;}`;
const DROP_FS = `uniform sampler2D img;uniform float row,rows;in vec2 G;flat in vec2 A;out vec4 o;${LONG}${GROUND}float cover(vec2 g){vec2 u=vec2((g.x-(${U0}))/${U1-U0},g.y/${2*W}+.5);if(u.x<0.||u.x>1.||u.y<.01||u.y>.99)return 0.;return textureLod(img,vec2(u.x,(row+u.y)/rows),0.).r;}
void main(){float r=.010+max(G.x,0.)*.0105,c=cover(G)*2.,w=2.;for(int i=0;i<12;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/12.);c+=cover(G+vec2(cos(a)*1.4,sin(a))*q*r);w+=1.;}c/=w;vec2 p=A+AWAY*G.x+ACROSS*G.y;vec3 l=mapped(p)?ground(p):vec3(1.06,.82,.74),k=mix(vec3(1.),min(vec3(1.),SHADE/max(l,vec3(.01))),c*.96);k*=1.-.30*exp(-dot(G,G)*14.);o=vec4(k,1.);}`;

// look: which figure. shade: which clothes. Pairs talk to each other. phone: also there on a phone
const ROUND = [[1.9, -50], [1.9, -32], [-.2, -30], [-2.6, -30.6], [-3.8, -33], [-3.8, -49.6], [-2.4, -52.8], [.4, -53]], WATER = [[6.6, -49], [6.6, -31], [8.4, -28.6], [21.5, -28.4], [26.5, -30.6], [26.3, -50.5], [23, -53.6], [9.5, -53.6]],
  // up to the doors, along the glass and back to the street: once on each side
  LEFT = [[4.9, -50], [4.7, -25], [3, -22.4], [-1, -21.6], [-8, -21.7], [-10.6, -24], [-10.6, -28.4], [-8.6, -31.6], [-8.6, -49.4], [-7, -55.6], [2, -56]], RIGHT = [[5.4, -54], [5.4, -40], [5.7, -24.5], [8, -22.4], [19, -22.6], [21.2, -24.4], [20.6, -28.4], [9, -28.6], [7.4, -32], [7.4, -54.5]];
const from = (line, i) => [...line.slice(i), ...line.slice(0, i)], HOUSE = { 1: [.016, .070, .066], 9: [.60, .56, .48], 14: [.016, .070, .066], 4: [.026, .027, .032], 5: [.020, .019, .020], 16: [.55, .30, .08] };      // the clothes of the building
export const PASSERS = [
  { look: 'iris', shade: 2, stand: [-1.75, -45.1], yaw: 1.15, cup: true, pair: 1, phone: 1 }, { look: 'sol', shade: 1, stand: [-.72, -44.62], yaw: 1.15+Math.PI, pair: 0, phone: 1 },
  { look: 'noor', shade: 1, sit: [8.69, -45.1], yaw: -Q, cup: true, phone: 1 }, { look: 'dex', shade: 3, walk: WATER, pace: 1.32, cup: true, phone: 1 },
  { look: 'juniper', shade: 3, walk: ROUND, pace: 1.22 }, { look: 'pax', shade: 2, sit: [-5.69, -34.7], yaw: Q },
  { look: 'dex', shade: 1, stand: [9.1, -31.6], yaw: -2.3, cup: true, pair: 7 }, { look: 'noor', shade: 3, stand: [8.35, -32.4], yaw: -2.3+Math.PI, pair: 6 },
  { look: 'iris', shade: 1, walk: LEFT, pace: 1.36 }, { look: 'pax', shade: 3, walk: from(LEFT, 7), pace: 1.28, cup: true }, { look: 'juniper', shade: 1, walk: from(RIGHT, 1), pace: 1.40 },
  { look: 'pax', shade: 1, stand: [1.95, -19.25], yaw: 2.75, house: true }];      // somebody of the building stands at the door and waves you in

// Other clothes also bring bright shoes; out here they are leather or white
const shoes = (c, i) => { c[5] = [...[[.05, .028, .018], [.40, .38, .34], [.024, .023, .024], [.13, .068, .032]][i%4], c[5][3]]; return c; };
// o: gm, gr the light on the paving; env, envC what is mirrored; light(p) the light around a place as nine numbers a colour; small: a phone; blocks: where nobody can walk through is added here
export function createPassers(G, L, base, { gm, gr, env, light, small = false, blocks }) {
  const { gl } = G, list = [], meshes = new Map(); let pr = null, flat = null, drop = null, atlas = null, gone = false, busy = null, seen = [];
  const rows = PASSERS.filter(p => p.phone || !small), able = !!Person.prototype.outdoors; if (able) for (const w of rows) if (!w.walk) { const [x, z] = w.sit ?? w.stand; blocks.push([x-.24, z-.24, x+.24, z+.24]); }
  async function load() {
    if (!able) return; const P = await L.json(base+'people/people.json');                       // without this way of moving they would type in the air
    for (const [i, w] of rows.entries()) { if (!P.people[w.look]) continue; if (!meshes.has(w.look)) { const b = await L.bin(`${base}people/${w.look}.bin`, 0); if (gone) return; const m = personMesh(G, b, P.people[w.look]); meshes.set(w.look, m); await m.ready; if (gone) return; }
      if (!pr) { pr = peopleProgram(G, ROOM); flat = G.program('passflat', FLAT_VS, FLAT_FS); drop = G.program('passdrop', DROP_VS, DROP_FS); atlas = G.target(G.tex(TW, TH*rows.length, { internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE })); }
      const p = P.people[w.look], [x, z] = w.sit ?? w.stand ?? w.walk[0], one = new Person({ id: `passer${i}`, ...p, look: w.look, palette: w.house ? p.palette.map((c, k) => HOUSE[k] ? [...HOUSE[k], c[3]] : c) : shoes(dressed(p.palette, w.shade, i), i), desk: { seat: [x, 0, z], yaw: w.yaw ?? 0 }, mesh: meshes.get(w.look), sh: light([x, 1.25, z]) }, P, i+11);
      one.idle = false; one.w = w; one.row = i; w.with = null; list.push(one); await new Promise(r => setTimeout(r, 0)); }
    for (const p of list) { const w = p.w, o = { cup: !!w.cup, shade: false }; if (w.walk) Object.assign(o, { walk: w.walk, pace: w.pace, loop: true }); else if (w.sit) Object.assign(o, { sit: w.sit, yaw: w.yaw }); else Object.assign(o, { stand: w.stand, yaw: w.yaw, with: list.find(q => PASSERS.indexOf(q.w) === w.pair) }); p.outdoors(o); }
    seen = list;
  }
  const at = p => p.head, base_ = { vp: null, eye: null, env, envC: [0, 0, 0], gm, gr }, spot = [0, 0], one = { bones: null, lo: null, hi: null, at: spot };
  return { list, able, start: () => busy ??= load().catch(e => { busy = null; console.warn('Nobody on the plaza:', e); }), get here() { return seen.length; },
    // eye: where you are. Far away or behind the walls nobody moves
    update(dt, t, eye) { if (!seen.length) return; for (const p of seen) { const h = at(p), d = Math.hypot(h[0]-eye[0], h[2]-eye[2]); p.visible = d < 60 && eye[2] < 0; if (p.w.house) { p.focus = d < (p.focus ? 8.5 : 7.5) && eye[2] < -18.4; if (d > 25) p.hailed = false; else if (p.focus && !p.hailed && !p.re) { p.hailed = true; p.react('wave'); } } p.update(p.visible ? dt : Math.min(dt, .05), t, eye, false); }
      const was = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.fbo); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, atlas.w, atlas.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); G.use(flat);
      for (const p of seen) { if (!p.visible) continue; const h = at(p); gl.viewport(0, p.row*TH, TW, TH); spot[0] = h[0]; spot[1] = h[2]; one.bones = p.bones; one.lo = p.c.lo; one.hi = p.c.hi; G.set(flat, one); const m = p.c.mesh; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, m.type, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.enable(gl.DEPTH_TEST); },
    // on the ground, before everything that stands on it: multiplies the light that is there
    drawShadows(vp) { if (!seen.length) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); G.use(drop, { vp, gm, gr, img: atlas.tex, rows: rows.length }); gl.bindVertexArray(G.empty); for (const p of seen) if (p.visible) { const h = at(p); spot[0] = h[0]; spot[1] = h[2]; G.set(drop, { at: spot, row: p.row }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.depthMask(true); gl.disable(gl.BLEND); },
    draw(vp, eye) { if (!seen.length) return; base_.vp = vp; base_.eye = eye; drawPeople(G, pr, seen, base_); },
    free() { gone = true; for (const p of list) p.free?.(); for (const m of meshes.values()) m.free?.(); if (atlas) { G.free(atlas.tex); gl.deleteFramebuffer(atlas.fbo); } for (const p of [pr, flat, drop]) if (p) gl.deleteProgram(p.p); } };
}
