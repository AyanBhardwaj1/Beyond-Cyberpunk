// How a suit looks: its own model once it has been fetched, until then Halflight's figure in the colours and proportions of the suit; the moving parts of a model; and the light that runs over him while he changes.
//
// MODELS: assets/cast/cast.json, top-level "suits": { suit_<id>: { mesh: file, size: bytes, vertices, triangles, height, bones, parents, joints, helpers, palette, finishes: [{ name, palette }] x3 (first = palette), near, far: [first vertex, vertices, first index, indices], mid: [first index, indices],
//   sockets { name: [bone, [x, y, z] from the joint of that bone, direction] }, moves { bone: { axis: [x, y, z], open, slide } }, links [{ cyl, rod, from: [bone, p], to: [bone, p] }] (p from the joint too), parts { name: { mesh, size } } } }
//   Always `mesh` and `size`: the loader downloads whatever has `file` and `bytes` before the game starts. Fetched when a suit is first chosen or tried on. In play one is in memory besides Halflight, in the loadout two; the buffers are given back when another goes on.
// MOVING PARTS are bones of the model that the hero does not have, as many as the skin shader has room for beyond the hero's own (W.figures.most minus his bones); the six of his fins are free as well in a suit without wings. So they are in the same draw as he is, with the same light and shadow.
//   X.extra(name)       { turn (radians about its axis), slide (metres along it), show 0|1, m (null, or 16 numbers: rest pose to world, instead of turn and slide) }. Without help it follows its parent. A name the model lacks gives a dummy
//   X.every(fn(dt, out))   runs once a picture before they are placed; out: his skin matrices, rest pose to world, 16 numbers a bone. For springs. X.bone(name) gives the offset of a bone in it, or -1
//   X.socket(name, o)   world place of a socket, or of the joint of a bone with that name, or false      X.mesh(name, copies)   a small mesh from `parts`: { n, at (16 numbers per copy), draw(vp) }, all copies in one call, n <= W.figures.most. A mesh with bones of its own (`bones` in its entry) is drawn once, `at` holds its bones and `docks` their rest places
import { hyp } from './parts/len.js';
import { BONES, rows } from '../engine/bones.js';
const URL = './assets/cast/';
const VS = `layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=3) in uvec4 B;layout(location=4) in vec4 K;uniform mat4 vp;${BONES}out vec3 wp,n,rp;void main(){mat4 b=pose(B,K);n=mat3(b)*N;rp=P;vec4 w=b*vec4(P,1.);w.xyz+=normalize(n+vec3(0.,1e-5,0.))*.005;wp=w.xyz;gl_Position=vp*w;}`;
// u: height on him. Below the first front he is covered in running seams, below the second he is bare again, in the new suit
const FS = `uniform vec3 eye,from,to;uniform float t,peak,T,fogDen;in vec3 wp,n,rp;out vec4 o;float h(float x){return fract(sin(x*78.233)*43758.5453);}
void main(){vec3 V=eye-wp;float d=length(V);V/=d;float f=1.-abs(dot(normalize(n),V)),u=clamp(rp.y/1.9+abs(rp.x)*.16,0.,1.12),a=t/peak*1.32-.10,b=(t-peak)/(1.-peak)*1.34-.12;
float x=(rp.x*.92+rp.z*.38)*23.,c=floor(x),q=abs(fract(x)-.5),g=h(c+floor(rp.z*3.)*7.)-.5,r1=a+g*.22,r2=b+g*.16,w=fwidth(x),seam=1.-smoothstep(.030+w*.6,.075+w*1.4,q);
float on=smoothstep(r1+.012,r1-.012,u)*(t<peak?1.:1.-smoothstep(r2+.012,r2-.012,u)),head=exp(-pow((u-r1)*17.,2.))+(t<peak?0.:exp(-pow((u-r2)*17.,2.))),ring=exp(-pow((fract(u*5.-T*1.7)-.5)*9.,2.)),near=1.-smoothstep(0.,.30,abs(t-peak)/peak);
vec3 col=mix(from,to,smoothstep(peak*.7,peak*1.25,t));float k=on*(seam*(1.6+1.6*ring)+pow(f,2.4)*1.3+near*near*.85)+head*(seam*5.+.55+f);o=vec4((col*k*1.5+vec3(.9,.95,1.)*head*seam*1.1)*exp(-d*fogDen*.6),clamp(on*near*1.15,0.,.96));}`;
const lin = css => [1, 3, 5].map(i => { const v = parseInt(css.slice(i, i+2), 16)/255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; });

export async function createLook(W, load, X) {
  const { G } = W, { gl } = G, F = W.figures, MOST = F?.most ?? 40, H = X.H, own = H.body, base = F?.defs?.halflight, L = { fetched: 0, held: null }, stands = {}; const loads = {}, came = {}; let defs = {}, prog = null;      // models on their way, and those that have come and are not on him yet
  try { defs = (await load.json(URL+'cast.json')).suits ?? {}; } catch {}
  const ATTR = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]];
  // mid: a second index list over the same points, 9,000 triangles instead of 20,000 to 29,000. render/figures.js asks for it with draw(1), while he is smaller than about 330 pixels; draw() is all of him
  const upload = (v, ix, stride, mid = null) => { const vb = gl.createBuffer(), n = ix.length, m = mid?.length ?? 0; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    const side = index => { const vao = gl.createVertexArray(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [l, c, t, norm, off, int] of ATTR) { gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, c, t, stride, off) : gl.vertexAttribPointer(l, c, t, norm, stride, off); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, ib }; }, all = side(ix), less = m ? side(mid) : null;
    return { count: n, tris: [n, m || n, m || n, m || n].map(q => q/3), draw(l = 0) { if (l && less) { gl.bindVertexArray(less.vao); gl.drawElements(gl.TRIANGLES, m, gl.UNSIGNED_SHORT, 0); } else { gl.bindVertexArray(all.vao); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); } },
      free() { gl.deleteBuffer(vb); for (const q of [all, less]) if (q) { gl.deleteVertexArray(q.vao); gl.deleteBuffer(q.ib); } } }; };
  const open = b => { const [nv, ni, stride] = new Uint32Array(b, 0, 4); return { nv, stride, v: new Uint8Array(b, 16, nv*stride), ix: new Uint32Array(b.slice(16+nv*stride, 16+nv*stride+ni*4)) }; };

  const remap = (m, to) => { for (let i = 0; i < m.nv; i++) for (let c = 20; c < 24; c++) m.v[i*m.stride+c] = to[m.v[i*m.stride+c]] ?? 0; };
  // near and far lie in one file, each [first vertex, vertices, first index, indices]; indices count from the part's own first vertex. The far one is for shadows and long distances, if the figures module takes one (F.far)
  // `mid`, [first index, indices], counted like those of near, from tools/lod.mjs: node game/tools/lod.mjs suits <id>, after every new model. Without it he is drawn with all his triangles at every size
  const middle = (m, d) => d.mid && d.near ? Uint16Array.from(m.ix.subarray(d.mid[0], d.mid[0]+d.mid[1])) : null;
  const cut = (m, r) => r ? { nv: r[1], stride: m.stride, v: m.v.slice(r[0]*m.stride, (r[0]+r[1])*m.stride), ix: m.ix.slice(r[2], r[2]+r[3]) } : m;

  // ---- colours: a palette, or the figure of Halflight recoloured. The second and third finish of a stand-in come from the colours on the suit page
  const colours = (figure, palette) => { const d = F.defs[figure], was = d.palette; d.palette = palette ?? was; const q = F.palette({ id: 'hero', figure, body: own }); d.palette = was; return { pal: q.pal, glow: q.glow, kinds: q.kinds }; };
  const recolour = (s, r) => { const q = colours('halflight'), css = r.finish > 0 && r.colours.map(lin); base.palette.forEach((p, i) => { let c = s?.colours?.[p.name], l = s?.lights?.[p.name];
      if (css) { const k = p.name === 'midnight suit' ? [css[0], .8, .62, 0] : p.name === 'panel' ? [css[0], 1.25, .45, 0] : p.name === 'gunmetal' ? [css[1], .8, .36, .7] : null; if (k) c = [...k[0].map(v => Math.min(.8, v*k[1])), k[2], k[3]]; if (l || /seam|line/.test(p.name)) l = css[2].map(v => v*(p.name === 'helmet line' ? 7 : 2.4)); }
      if (c) { q.pal.set(c.slice(0, 4), i*4); q.glow[i*4+3] = c[4] ?? 0; if (q.kinds[i] === 6) q.kinds[i] = 5; } if (l) q.glow.set(l, i*4); }); return q; };

  const fin = n => /^fin[LR]\d/.test(n);      // finL1 .. finR3, and not the fingers
  // ---- the stand-in: its body once per suit
  const stand = k => { const s = k.stand, r = k.row, e = stands[r.id] ??= { finish: -1, body: own, pal: null, glow: null, kinds: null }; if (s && e.body === own) { const build = { ...s.build }; for (const b of base.bones) if (fin(b)) build[b] = [.02, .02, .02]; e.body = new F.Body({ ...base, build }); }      // no fins on his back
    if (e.finish !== r.finish) { e.finish = r.finish; if (s || r.finish > 0) Object.assign(e, recolour(s, r)); else e.pal = e.glow = e.kinds = null; } return e; };

  // ---- the model. Its body is the main one's: every bone stays where Halflight has it, so poses, ghosts and grips fit any suit; bones he does not have become moving parts.
  // A suit whose body has more joints than the main one (its `helpers` give rules to bones that Halflight lacks: twist, fingers, thumbs) brings its own list, and body.js drives that. Both kinds side by side
  const has = r => L.held?.id === r.id, none = new Proxy({ turn: 0, slide: 0, show: 1, m: null }, { set: () => true }); let extras = {}, order = [], links = [], jobs = [], then = 0, mine = null, spare = null;
  // a suit still on the older body, which lacks bones of the main one: its elbows, knees and hips bend by the same rules, but are not pushed outwards, or they would look swollen
  const eased = names => base.bones.every(n => fin(n) || names.includes(n)) ? base.helpers : Object.fromEntries(Object.entries(base.helpers ?? {}).map(([k, { push, ...h }]) => [k, h]));
  const frameOf = d => { const B = base.bones, names = d.bones ?? B, H = d.helpers ?? {}; if (!names.some(n => H[n] && !B.includes(n))) return { bones: B, parents: base.parents, joints: base.joints, helpers: eased(names) };
    const own_ = names.filter(n => H[n] || B.includes(n)), bones = [...own_, ...B.filter(n => fin(n) && !own_.includes(n))], up = n => { const i = names.indexOf(n), p = i >= 0 ? d.parents[i] : base.parents[B.indexOf(n)]; return p < 0 ? -1 : bones.indexOf(i >= 0 ? names[p] : B[p]); }, parents = bones.map(up);      // the fins go with every body: the glide is steered by them
    for (let i = 0; i < bones.length; i++) if (parents[i] >= i || parents[i] < 0 && i) throw new Error(`bone ${bones[i]} comes before the one it hangs on`); return { bones, parents, joints: bones.map(n => B.includes(n) ? base.joints[B.indexOf(n)] : d.joints[names.indexOf(n)]), helpers: H }; };
  // the pose he is in, from one body to the other, bone by bone: they need not have the same number
  const carry = (from, to) => { const p = to.next(), q = from.cur; for (let i = 0; i < to.count; i++) { const j = from.index[to.bones[i]] ?? -1; for (let c = 0; c < 4; c++) p.q[i*4+c] = j < 0 ? c === 3 ? 1 : 0 : q.q[j*4+c]; p.k[i] = j < 0 ? 1 : q.k[j]; } for (const k of ['hips', 'ik', 'open', 'grip', 'fist']) p[k]?.set(q[k]); return to.use(p); };
  let frame = base; const at = n => extras[n]?.slot ?? frame.bones.indexOf(n), unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x/l); };
  const rest = (d, [bone, p]) => { const J = d.joints[d.bones.indexOf(bone)]; return [J[0]+p[0], J[1]+p[1], J[2]+p[2]]; };
  // What belongs to one model on him goes together. mine: what he wears, laid aside while he only tries another on; spare: the one tried last, kept until the next comes or play begins. So there are two at most, and in play one
  const lay = () => { const q = { held: L.held, frame, extras, order, links }; L.held = null; frame = base; extras = {}; order = []; links = []; return q; }, take = q => { L.held = q.held; frame = q.frame; extras = q.extras; order = q.order; links = q.links; };
  const scrap = q => { if (!q?.held) return; const now = lay(); take(q); free(); take(now); }, home = () => { if (!mine) return false; const q = lay(); scrap(spare); spare = q.held ? q : null; take(mine); mine = null; return true; };
  const free = () => { const h = L.held; if (!h) return; L.held = null; h.mesh.free(); if (h.low) { h.low.free(); delete F.far[h.figure]; } for (const n in h.small) for (const m of h.small[n].made) m.free(); delete F.meshes[h.figure]; delete F.defs[h.figure]; frame = base; extras = {}; order = []; links = []; };
  const build = ({ r, d, all, small }) => {
    const near = cut(all, d.near), { stride, v, ix } = near, names = d.bones ?? base.bones, fr = frameOf(d), slots = []; if (!names.some(fin)) fr.bones.forEach((n, i) => { if (fin(n)) slots.push(i); }); for (let i = fr.bones.length; i < MOST; i++) slots.push(i);
    const ex = {}, list = [], to = names.map((n, i) => { const own_ = fr.bones.indexOf(n); if (own_ >= 0) return own_; if (!slots.length) throw new Error(`more than ${MOST} bones: ${n}`); const p = names[d.parents[i]]; const e = ex[n] = { name: n, slot: slots.shift(), from: ex[p]?.slot ?? Math.max(0, fr.bones.indexOf(p)), J: d.joints[i], axis: unit(d.moves?.[n]?.axis ?? [1, 0, 0]), turn: 0, slide: 0, show: 1, m: null, open: d.moves?.[n]?.open ?? 0, out: d.moves?.[n]?.slide ?? 0 }; list.push(e); return e.slot; });
    remap(near, to);
    free(); const mesh = upload(v, ix, stride, middle(all, d)), id = 'suit_'+r.id, def = F.defs[id] = { ...base, ...d, ...fr, id, fins: base.fins, props: [] }, body = new F.Body(def); frame = fr; F.meshes[id] = mesh; const far = F.far && d.far ? cut(all, d.far) : null, low = far && upload((remap(far, to), far.v), far.ix, stride); if (low) F.far[id] = low; extras = ex; order = list;
    links = (d.links ?? []).filter(l => ex[l.cyl] && ex[l.rod]).map(l => ({ c: ex[l.cyl], r: ex[l.rod], a: at(l.from[0]), p: rest(d, l.from), b: at(l.to[0]), q: rest(d, l.to) })); for (const l of links) l.d = unit([0, 1, 2].map(i => l.q[i]-l.p[i])); const write = body.write; body.write = function (M, out) { const q = write.call(this, M, out); place(out); return q; };
    L.held = { id: r.id, figure: id, def, mesh, low, body, small: Object.fromEntries(Object.entries(small).map(([n, q]) => [n, { data: open(q), bones: d.parts[n].bones ?? 1, docks: d.parts[n].docks ?? d.docks ?? null, made: [] }])), finish: -1, pal: null, glow: null, kinds: null, tris: ix.length/3 }; };
  // fetched for a suit he chose, for one he wants to try on (X.wanted), or for the two beside that one (X.ahead): what nobody asks for any more is let go when the next one comes, or by drop() when play begins
  const asked = id => X.S.chosen === id || X.wanted === id || X.ahead.includes(id), here = r => { if (spare?.held.id === r.id || mine?.held?.id === r.id || has(r)) return true; return !!came[r.id]; };
  L.fetch = r => { const id = 'suit_'+r.id, d = defs[id]; if (!d) { L.failed = r.id; return; } if (here(r)) return; if (loads[r.id]) return loads[r.id]; L.failed = null; L.fetched++; const get = (q, n) => !W.ready ? load.bytes(URL+q, n ?? 1e5) : fetch(URL+q).then(a => { if (!a.ok) throw new Error(`${q}: status ${a.status}`); return a.arrayBuffer(); }), bits = Object.entries(d.parts ?? {});
    return loads[r.id] = Promise.all([get(d.mesh ?? id+'.bin', d.size), ...bits.map(([, p]) => get(p.mesh, p.size ?? p.bytes))]).then(([b, ...rest]) => { delete loads[r.id]; for (const n in came) if (!asked(n)) delete came[n]; if (!asked(r.id)) return; came[r.id] = { r, d, all: open(b), small: Object.fromEntries(rest.map((q, i) => [bits[i][0], q])) }; X.arrived(r); })
      .catch(e => { delete loads[r.id]; L.failed = r.id; console.warn(`suits: no model for ${r.name}, he keeps the stand-in (${e.message})`); }); };

  // put it on: figure, body and colours, without losing the pose he is in. f: which finish; the model is the one that is there, else the stand-in
  const model = r => { jobs.length = 0; const n = came[r.id]; if (spare?.held.id === r.id) { const q = spare; spare = null; free(); take(q); } if (n) { delete came[r.id]; if (!has(r)) try { build(n); } catch (e) { console.warn(`suits: the model of ${r.name} cannot be used: ${e.message}`); } } if (L.held && L.held.id !== r.id) free(); };
  const put = (k, f) => { const r = k.row, h = has(r) ? L.held : null; if (h && h.finish !== f) { h.finish = f; Object.assign(h, colours(h.figure, h.def.finishes?.[f]?.palette)); } const s = h ?? stand(k), b = s.body, old = H.body;
    if (b !== old) { carry(old, b); b.world.set(old.world); if (b.count !== old.count) H.poseFrom = null; H.body = b; } H.figure = h ? h.figure : 'halflight'; H.pal = s.pal; H.glow = s.glow; H.kinds = s.kinds; return h; };
  L.wear = k => { if (!own) return; const r = k.row; home(); model(r); const h = put(k, r.finish); k.light0 ??= k.suit.light; if (r.finish > 0) { const c = lin(r.colours[2]), m = Math.max(...c); k.suit.light = c.map(v => v/m); } else k.suit.light = k.light0; k.dress?.(!!h); };
  // only looked at, in the loadout: nothing but his looks changes. on: the suit he wears; k: the one he tries. k null puts his own back
  L.try = (on, k, f) => { if (!own) return; if (!k || k === on) { const away = home(); if (!away && L.held?.finish === (f ?? on.row.finish)) return; if (away) jobs.length = 0; const h = put(on, f ?? on.row.finish); if (away) on.dress?.(!!h); return; }
    if (!mine) mine = lay(); model(k.row); const h = put(k, f ?? k.row.finish); k.dress?.(!!h); };
  L.tidy = id => { if (spare && spare.held.id !== id) { scrap(spare); spare = null; } };      // play has begun: the one he only tried is given back, unless it is the one he is about to put on
  L.drop = () => { for (const n in came) if (!asked(n)) delete came[n]; };
  L.real = has; L.ready = here; L.extra = n => extras[n] ?? none; L.every = fn => { if (!jobs.includes(fn)) jobs.push(fn); };      // once each: a kit asks from on() and again from dress(), and cloth that runs twice a picture is thrown forward over his head
  L.bone = n => { const i = at(n); return i < 0 ? -1 : i*16; }; L.joint = n => extras[n]?.J ?? frame.joints[frame.bones.indexOf(n)];

  // ---- moving parts, once a picture, after his own bones
  const place = out => { const dt = Math.min(.05, Math.max(0, W.time-then)); then = W.time; for (let i = 0; i < jobs.length; i++) jobs[i](dt, out); for (let i = 0; i < links.length; i++) solve(links[i], out);
    for (let i = 0; i < order.length; i++) { const e = order[i], o = e.slot*16, p = e.from*16; if (!e.show) { for (let c = 0; c < 16; c++) out[o+c] = 0; continue; } if (e.m) { for (let c = 0; c < 16; c++) out[o+c] = e.m[c]; continue; }
      const x = e.axis[0], y = e.axis[1], z = e.axis[2], s = Math.sin(e.turn), k = Math.cos(e.turn), t = 1-k, J = e.J, a0 = t*x*x+k, a1 = t*x*y+s*z, a2 = t*x*z-s*y, b0 = t*x*y-s*z, b1 = t*y*y+k, b2 = t*y*z+s*x, c0 = t*x*z+s*y, c1 = t*y*z-s*x, c2 = t*z*z+k, u = e.slide;
      const tx = J[0]+x*u-(a0*J[0]+b0*J[1]+c0*J[2]), ty = J[1]+y*u-(a1*J[0]+b1*J[1]+c1*J[2]), tz = J[2]+z*u-(a2*J[0]+b2*J[1]+c2*J[2]);
      for (let c = 0; c < 3; c++) { const p0 = out[p+c], p1 = out[p+4+c], p2 = out[p+8+c]; out[o+c] = p0*a0+p1*a1+p2*a2; out[o+4+c] = p0*b0+p1*b1+p2*b2; out[o+8+c] = p0*c0+p1*c1+p2*c2; out[o+12+c] = p0*tx+p1*ty+p2*tz+out[p+12+c]; } out[o+3] = out[o+7] = out[o+11] = 0; out[o+15] = 1; } };
  // a cylinder and its rod look at each other's end
  const A = [0, 0, 0], B = [0, 0, 0], via = (o, m, p, r) => { m *= 16; for (let c = 0; c < 3; c++) r[c] = o[m+c]*p[0]+o[m+4+c]*p[1]+o[m+8+c]*p[2]+o[m+12+c]; return r; };
  const solve = (l, out) => { via(out, l.a, l.p, A); via(out, l.b, l.q, B); const dx = B[0]-A[0], dy = B[1]-A[1], dz = B[2]-A[2], n = hyp(dx, dy, dz) || 1; aim(l.c, l.d, dx/n, dy/n, dz/n, A, l.p, out); aim(l.r, l.d, dx/n, dy/n, dz/n, B, l.q, out); };
  const aim = (e, d, x, y, z, to, p, out) => { const o = e.from*16, m = e.m ??= new Float32Array(16), ux = out[o]*d[0]+out[o+4]*d[1]+out[o+8]*d[2], uy = out[o+1]*d[0]+out[o+5]*d[1]+out[o+9]*d[2], uz = out[o+2]*d[0]+out[o+6]*d[1]+out[o+10]*d[2], cx = uy*z-uz*y, cy = uz*x-ux*z, cz = ux*y-uy*x, k = 1/(1+Math.max(-.99, ux*x+uy*y+uz*z));
    for (let c = 0; c < 12; c += 4) { const a = out[o+c], b = out[o+c+1], q = out[o+c+2], ex = cy*q-cz*b, ey = cz*a-cx*q, ez = cx*b-cy*a; m[c] = a+ex+(cy*ez-cz*ey)*k; m[c+1] = b+ey+(cz*ex-cx*ez)*k; m[c+2] = q+ez+(cx*ey-cy*ex)*k; m[c+3] = 0; } for (let c = 0; c < 3; c++) m[12+c] = to[c]-(m[c]*p[0]+m[4+c]*p[1]+m[8+c]*p[2]); m[15] = 1; };
  L.rest = name => L.held?.def.sockets?.[name];      // the entry itself: bone, place from its joint, direction, rest pose
  const place3 = [0, 0, 0]; L.socket = (name, o) => { const s = L.held?.def.sockets?.[name] ?? base.sockets?.[name], bone = s ? s[0] : name, i = at(bone), J = L.joint(bone), d = s?.[1]; if (!J || !(i >= 0) || !H.body) return false; if (extras[bone]?.show === 0) return false; for (let c = 0; c < 3; c++) place3[c] = J[c]+(d ? d[c] : 0); via(F.matrices(H), i, place3, o); return true; };
  L.mesh = (name, copies = 1) => { const s = L.held?.small[name]; if (!s) return null; const { nv, stride, v, ix } = s.data, own_ = s.bones > 1, n = own_ ? 1 : Math.min(MOST, copies), V = new Uint8Array(nv*stride*n), I = new Uint32Array(ix.length*n); for (let c = 0; c < n; c++) { V.set(v, c*nv*stride); for (let i = 0; i < nv; i++) { const o = (c*nv+i)*stride; if (!own_) V[o+20] = V[o+21] = V[o+22] = V[o+23] = c; } for (let i = 0; i < ix.length; i++) I[c*ix.length+i] = ix[i]+c*nv; }
    const m = upload(V, I, stride), at_ = new Float32Array(MOST*16); s.made.push(m); return { n: own_ ? s.bones : n, docks: s.docks, at: at_, draw(vp, glow = 1) { if (!H.pal || L.held?.small[name] !== s) return; F.part(vp, m, at_, H, glow); gl.bindVertexArray(null); } }; };

  // ---- the light that runs over him
  const Q = { vp: null, rows: null, eye: null, from: null, to: null, t: 0, peak: 0, T: 0, fogDen: 0 };
  W.warm?.add?.(() => { prog ??= G.program('suit light', VS, FS); });      // made while the game loads, not in the picture in which he first changes
  L.sweep = (vp, t, peak, from, to) => { const m = H.body && F.meshOf(H); if (!m) return; prog ??= G.program('suit light', VS, FS); Q.vp = vp; Q.rows = rows(F.matrices(H)); Q.eye = W.cam.p; Q.from = from; Q.to = to; Q.t = t; Q.peak = peak; Q.T = W.time; Q.fogDen = W.light?.fogDen ?? .004;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); G.use(prog, Q); m.draw(); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); };
  return L;
}
