// The people close by on the plaza: the real figures of the office in other clothes. They walk round the water, sit on the benches and talk over a coffee.
// They stand for nobody: they are not agents and carry no names. How they move is in motion.js (outdoors); here is who is where, their light and their shadows.
import { v3 } from '../engine/math.js';
import { personMesh, peopleProgram, drawPeople, Person } from './people.js';
import { dressed } from './scene.js';
import { GROUND, LONG, SLOPE, view } from './street.js';

const Q = Math.PI/2, U0 = -.7, U1 = 7.1, W = .85, TW = 256, TH = 96;      // a shadow lies in this rectangle: along the light from U0 to U1, W to each side; so many points
// Does the sun reach this place? It does where the paving is bright on which this place throws its shadow.
const ROOM = `const vec3 SUN=vec3(.79428,.26807,-.54607);const vec3 SUNC=vec3(1.,.60,.30)*2.39;${GROUND}vec3 boxed(vec3 p,vec3 r,vec3 c){return r;}float sunAt(vec3 p){vec2 q=p.xz-SUN.xz/SUN.y*p.y;return mapped(q)?smoothstep(.60,.92,ground(q).r):1.;}`;
const FLAT_VS = `layout(location=0) in vec3 aP;layout(location=7) in uvec3 aB;layout(location=9) in vec3 aW;uniform mat4 bones[56];uniform vec3 lo,hi;uniform vec2 at;${LONG}void main(){mat4 m=bones[aB.x]*aW.x+bones[aB.y]*aW.y+bones[aB.z]*aW.z;vec3 p=(m*vec4(lo+aP*(hi-lo),1.)).xyz;vec2 d=p.xz-at;gl_Position=vec4((dot(d,AWAY)+p.y*${SLOPE}-(${U0}))/${U1-U0}*2.-1.,dot(d,ACROSS)/${W},0.,1.);}`;
const FLAT_FS = `out vec4 o;void main(){o=vec4(1.);}`;
const DROP_VS = `layout(location=0) in vec4 iA;uniform mat4 vp;out vec2 G;flat out vec4 A;${LONG}void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);G=vec2(mix(${U0},${U1},q.x),mix(-${W},${W},q.y));A=iA;vec2 p=A.xy+AWAY*G.x+ACROSS*G.y;gl_Position=vp*vec4(p.x,.013,p.y,1.);}`;
const DROP_FS = `uniform sampler2D img;uniform float rows;in vec2 G;flat in vec4 A;out vec4 o;${LONG}${GROUND}float cover(vec2 g){vec2 u=vec2((g.x-(${U0}))/${U1-U0},g.y/${2*W}+.5);if(u.x<0.||u.x>1.||u.y<.01||u.y>.99)return 0.;return textureLod(img,vec2(u.x,(A.z+u.y)/rows),0.).r;}
void main(){float r=.008+max(G.x,0.)*.0095,c=(cover(G)*1.6+cover(G+vec2(r,r*.4))+cover(G+vec2(-r*.4,r))+cover(G-vec2(r,r*.4))+cover(G+vec2(r*.4,-r)))/5.6;vec2 p=A.xy+AWAY*G.x+ACROSS*G.y;vec3 l=mapped(p)?ground(p):vec3(1.06,.82,.74),k=mix(vec3(1.),min(vec3(1.),SHADE/max(l,vec3(.01))),c*.96);k*=1.-.30*exp(-dot(G,G)*14.);o=vec4(mix(vec3(1.),k,A.w),1.);}`;

// In this order: the first four are there on a phone, the first eight on a computer, all of them when it draws finely. look: which figure. wears: which clothes and hair, see dressed() in scene.js.
// tall, wide: the build, and skin a little lighter or darker, so that nobody has a twin: there are only six heads.
// Whoever has a head for the second time comes along the pavement, behind you when you arrive. The chief's stays upstairs. Pairs talk to each other
const ROUND = [[1.9, -50], [1.9, -32], [-.2, -30], [-2.6, -30.6], [-3.8, -33], [-3.8, -49.6], [-2.4, -52.8], [.4, -53]], WATER = [[6.6, -49], [6.6, -31], [8.4, -28.6], [21.5, -28.4], [26.5, -30.6], [26.3, -50.5], [23, -53.6], [9.5, -53.6]],
  // up to the doors, along the glass and back to the street: once on each side
  LEFT = [[4.9, -50], [4.7, -25], [3, -22.4], [-1, -21.6], [-8, -21.7], [-10.6, -24], [-10.6, -28.4], [-8.6, -31.6], [-8.6, -49.4], [-7, -55.6], [2, -56]], RIGHT = [[5.4, -54], [5.4, -40], [5.7, -24.5], [8, -22.4], [19, -22.6], [21.2, -24.4], [20.6, -28.4], [9, -28.6], [7.4, -32], [7.4, -54.5]],
  // the same two, and along the pavement as well, between the bollards and the lamps
  LEFT2 = [...LEFT.slice(0, 9), [-12.5, -54.5], [-24.5, -55.2], [-26.5, -57.2], [-24.5, -58.4], [-13.4, -58.5], [-12, -57.6], [-10.6, -58.4], [1, -58.4]], RIGHT2 = [...RIGHT, [8, -58.4], [18.6, -58.4], [20, -57.6], [21.4, -58.4], [27, -57.5], [27, -55.2], [16, -55], [8.5, -55.2]];
const from = (line, i) => [...line.slice(i), ...line.slice(0, i)], HOUSE = { 1: [.016, .070, .066], 9: [.60, .56, .48], 14: [.016, .070, .066], 4: [.026, .027, .032], 5: [.020, .019, .020], 16: [.55, .30, .08] };      // the clothes of the building
export const PASSERS = [
  { look: 'iris', wears: 6, tall: .93, wide: .95, stand: [-1.75, -45.1], yaw: 1.15, cup: true, pair: 1 }, { look: 'sol', wears: 4, wide: 1.09, stand: [-.72, -44.62], yaw: 1.15+Math.PI, pair: 0 },
  { look: 'noor', wears: 5, wide: .96, sit: [8.69, -45.1], yaw: -Q, cup: true }, { look: 'dex', wears: 18, tall: 1.01, walk: WATER, pace: 1.36, cup: true },
  { look: 'pax', wears: 3, tall: .97, wide: 1.05, stand: [1.95, -19.25], yaw: 2.75, house: true },      // somebody of the building stands at the door and waves you in
  { look: 'juniper', wears: 32, tall: .9, walk: ROUND, pace: 1.2 }, { look: 'pax', wears: 23, tall: .94, wide: 1.07, skin: .45, walk: from(RIGHT2, 10), pace: 1.46 },
  { look: 'noor', wears: 9, tall: .98, wide: .93, skin: .55, walk: from(LEFT2, 9), pace: 1.1 },
  { look: 'sol', wears: 11, wide: .95, skin: .6, sit: [-5.69, -34.7], yaw: Q }, { look: 'dex', wears: 5, tall: .95, wide: 1.09, skin: 1.7, stand: [9.1, -31.6], yaw: -2.3, cup: true, pair: 10 },
  { look: 'iris', wears: 7, tall: .98, wide: 1.05, skin: .7, stand: [8.35, -32.4], yaw: -2.3+Math.PI, pair: 9 }, { look: 'juniper', wears: 12, tall: .96, wide: 1.06, skin: .8, walk: from(LEFT, 7), pace: 1.28, cup: true }];

// Other clothes also bring bright shoes; out here they are leather or white
const shoes = (c, i, skin = 1) => { c[5] = [...[[.05, .028, .018], [.40, .38, .34], [.024, .023, .024], [.13, .068, .032]][i%4], c[5][3]]; for (const k of [0, 10]) c[k] = c[k].map((x, n) => n < 3 ? Math.min(x*skin, .6) : x); return c; };
// The build: everybody comes out of the same mould, and here one is taller and another broader. A head changes half as much as the body, and the legs keep their width, so that no foot slides
function build(p, kind) {
  const { tall: h = 1, wide: b = 1 } = p.w; if (h === 1 && b === 1) return; const M = p.bones, q = p.B.head*16, o = p.rest[p.B.head], g = (1+h)/2, x = p.org[0], z = p.org[2];
  const X = M[q]*o[0]+M[q+4]*o[1]+M[q+8]*o[2]+M[q+12], Y = M[q+1]*o[0]+M[q+5]*o[1]+M[q+9]*o[2]+M[q+13], Z = M[q+2]*o[0]+M[q+6]*o[1]+M[q+10]*o[2]+M[q+14];
  for (let i = 0, n = 0; i < M.length; i += 16, n++) {
    if (!M[i+15]) continue; const k = kind[n], s = k === 2 ? g : k ? b : 1, u = k === 2 ? g : h; for (let c = i; c < i+12; c += 4) { M[c] *= s; M[c+1] *= u; M[c+2] *= s; }
    if (k === 2) { M[i+12] = x+(X-x)*b+(M[i+12]-X)*g; M[i+13] = Y*h+(M[i+13]-Y)*g; M[i+14] = z+(Z-z)*b+(M[i+14]-Z)*g; } else { M[i+12] = x+(M[i+12]-x)*s; M[i+13] *= h; M[i+14] = z+(M[i+14]-z)*s; }
  }
}
// o: gm, gr the light on the paving; env, envC what is mirrored; light(p) the light around a place as nine numbers a colour; many: how many people; blocks: where nobody can walk through is added here
export function createPassers(G, L, base, { gm, gr, env, light, many = 12, blocks }) {
  const { gl } = G, list = [], meshes = new Map(), room = new Map(); let pr = null, flat = null, drop = null, atlas = null, gone = false, busy = null, seen = [], kind = null, frame = 0, drops = null;
  const rows = PASSERS.slice(0, many), able = !!Person.prototype.outdoors; if (able) for (const w of rows) if (!w.walk) { const [x, z] = w.sit ?? w.stand, b = [x-.24, z-.24, x+.24, z+.24]; blocks.push(b); room.set(w, [b, [...b]]); }
  // The light is looked at in few places, because looking makes the graphics chip wait: whoever is within 15 m of one shares it. Under the roof at the door it is another
  const lights = [], around = (x, z, house) => { let l = lights.find(q => !q.house === !house && Math.hypot(q.x-x, q.z-z) < 15); if (!l) lights.push(l = { x, z, house, sh: light([x, 1.25, z]) }); return l.sh; };
  async function load() {
    if (!able) return; const P = await L.json(base+'people/people.json'); kind = P.bones.map(n => /^(head|brow)/.test(n) ? 2 : /^(thigh|shin|foot)/.test(n) ? 0 : 1);                       // without this way of moving they would type in the air
    for (const [i, w] of rows.entries()) { if (!P.people[w.look]) continue; if (!meshes.has(w.look)) { const b = await L.bin(`${base}people/${w.look}.bin`, 0); if (gone) return; const m = personMesh(G, b, P.people[w.look]); m.least = m.lod?.[1] ?? m; meshes.set(w.look, m); await m.ready; if (gone) return; }
      if (!pr) { pr = peopleProgram(G, ROOM); flat = G.program('passflat', FLAT_VS, FLAT_FS); drop = G.program('passdrop', DROP_VS, DROP_FS); atlas = G.target(G.tex(TW, TH*rows.length, { internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE })); drops = { data: new Float32Array(rows.length*4), vao: gl.createVertexArray(), b: gl.createBuffer(), n: 0 }; gl.bindVertexArray(drops.vao); gl.bindBuffer(gl.ARRAY_BUFFER, drops.b); gl.bufferData(gl.ARRAY_BUFFER, drops.data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null); }
      const p = P.people[w.look], [x, z] = w.sit ?? w.stand ?? w.walk[0], one = new Person({ id: `passer${i}`, ...p, look: w.look, palette: w.house ? p.palette.map((c, k) => HOUSE[k] ? [...HOUSE[k], c[3]] : c) : shoes(dressed(p.palette, 1, w.wears-3), i, w.skin), desk: { seat: [x, 0, z], yaw: w.yaw ?? 0 }, mesh: meshes.get(w.look), sh: around(x, z, w.house) }, P, i+11);
      one.idle = false; one.w = w; one.row = i; one.wait = i*.011; one.hid = one.shown = false; one.rank = i; w.with = null; list.push(one); await new Promise(r => setTimeout(r, 0)); }
    for (const p of list) { const w = p.w, o = { cup: !!w.cup, shade: false }; if (w.walk) Object.assign(o, { walk: w.walk, pace: w.pace, loop: true }); else if (w.sit) Object.assign(o, { sit: w.sit, yaw: w.yaw }); else Object.assign(o, { stand: w.stand, yaw: w.yaw, with: list.find(q => PASSERS.indexOf(q.w) === w.pair) }); p.outdoors(o); }
    seen = list;
  }
  const base_ = { vp: null, eye: null, env, envC: [0, 0, 0], gm, gr, lod: [5, 14], feet: false }, spot = [0, 0], one = { bones: null, lo: null, hi: null, at: spot }, ink = { vp: null, gm, gr, img: null, rows: rows.length }, NEAR = 14;
  const S = { list, able, most: 12, start: () => busy ??= load().catch(e => { busy = null; console.warn('Nobody on the plaza:', e); }), get here() { return seen.length; },
    // eye: where you are. Who is near moves in every frame, further off 30 or 20 times a second, and out of the picture eight times a second and without working out the body.
    // Somebody comes or goes only while nobody looks
    update(dt, t, eye) { if (!seen.length) return; frame++; const out = eye[2] < 0;
      for (const p of seen) { const h = p.head, d = p.far = Math.hypot(h[0]-eye[0], h[2]-eye[2]), on = out && d < 60 && view.ball(h[0], .95, h[2], 1.6), fresh = on && !p.shown; p.wait += dt; if (!on) { const hid = !p.w.house && p.rank >= S.most || p.hid && d < 1.5, r = room.get(p.w); if (r && hid !== p.hid) for (let k = 0; k < 4; k++) r[0][k] = hid ? 1e6 : r[1][k]; p.hid = hid; } p.shown = on;
        if (p.w.house) { p.focus = d < (p.focus ? 8.5 : 7.5) && eye[2] < -18.4; if (d > 25) p.hailed = false; else if (p.focus && !p.hailed && !p.re) { p.hailed = true; p.react('wave'); } }
        if (p.hid) { p.wait = 0; continue; } if (!fresh && p.wait < (!on ? .12 : d < 9 ? 0 : d < 20 ? .033 : .05)-.004) continue; p.visible = on; p.update(Math.min(p.wait, .14), t, eye, false, on); if (on) build(p, kind); p.wait = 0; p.redo = true; } },
    // Ahead of every picture: the shape that the light sees of those close by, half of them each time (a shadow that is one picture old looks the same), and where their shadows lie. mid: the picture has begun already
    before(mid) { if (!seen.length) return; let on = false, was = null, box = null;
      for (const p of seen) { if (p.hid || !p.redo || p.far > NEAR || (p.fell && (p.row^frame)&1) || !view.box(p.head[0]-6, 0, p.head[2]-1, p.head[0]+1, 2, p.head[2]+4.5)) continue;
        if (!on) { on = true; if (mid) { was = gl.getParameter(gl.FRAMEBUFFER_BINDING); box = gl.getParameter(gl.VIEWPORT); } gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.fbo); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); G.use(flat); }
        p.redo = false; const h = p.head, m = p.c.mesh, l = m.least; gl.viewport(0, p.row*TH, TW, TH); gl.scissor(0, p.row*TH, TW, TH); gl.clear(gl.COLOR_BUFFER_BIT); p.fell ??= [0, 0]; spot[0] = p.fell[0] = h[0]; spot[1] = p.fell[1] = h[2]; one.bones = p.bones; one.lo = p.c.lo; one.hi = p.c.hi; G.set(flat, one); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, l.count, m.type, l.first ?? 0); }
      if (on) { gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, was); if (box) gl.viewport(box[0], box[1], box[2], box[3]); }
      let n = 0; const d = drops.data; for (const p of seen) if (!p.hid && p.fell && p.far < NEAR) { d[n++] = p.fell[0]; d[n++] = p.fell[1]; d[n++] = p.row; d[n++] = Math.min(1, Math.max(0, (NEAR-p.far)/2)); } drops.n = n/4; if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, drops.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n); } },
    // on the ground, before everything that stands on it: multiplies the light that is there. Beyond 14 m the simple shadows of street.js take over (shades)
    drawShadows(vp) { if (!seen.length || !drops.n) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); ink.vp = vp; ink.img = atlas.tex; G.use(drop, ink); gl.bindVertexArray(drops.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drops.n); gl.depthMask(true); gl.disable(gl.BLEND); },
    shades(d) { let n = 0; for (const p of seen) { if (p.hid || p.far < 12 || p.far > 45) continue; const o = n++*10, h = p.head; d[o] = h[0]; d[o+1] = 0; d[o+2] = h[2]; d[o+3] = p.trip ? p.trip.dir : p.w.yaw; d[o+4] = 0; d[o+5] = p.w.walk ? 1.3 : 0; d[o+6] = 1; d[o+7] = .5; d[o+8] = p.w.sit ? 2 : p.w.walk ? 0 : 1; d[o+9] = 0; } return n; },
    draw(vp, eye) { if (!seen.length) return; base_.vp = vp; base_.eye = eye; let any = false; for (const p of seen) { p.visible = !p.hid && p.far < 60 && view.ball(p.head[0], .95, p.head[2], 1.15); any ||= p.visible; } if (any) drawPeople(G, pr, seen, base_); },
    free() { gone = true; for (const p of list) p.free?.(); for (const m of meshes.values()) m.free?.(); if (atlas) { G.free(atlas.tex); gl.deleteFramebuffer(atlas.fbo); gl.deleteVertexArray(drops.vao); gl.deleteBuffer(drops.b); } for (const p of [pr, pr?.far, flat, drop]) if (p) gl.deleteProgram(p.p); } };  return S;
}
