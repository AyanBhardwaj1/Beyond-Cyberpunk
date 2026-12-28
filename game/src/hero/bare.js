// Reid without his helmet, for the title and for story scenes. Never in play: it closes by itself as soon as he fights, flies, falls or changes his suit.
//
//   H.bare(true, 1.2)     the fins draw in, then the helmet opens along its line of light and runs back into the collar. Seconds, .9 if left out, 0 is at once
//   H.bare(false, .8)     and shut again                -> true if it will happen; false if not, then H.bare.why says why
//   H.bare.load()         fetch the head before the scene needs it (0.3 MB). Without it the first H.bare(true) begins when the file is there
//   H.bare.k              0 helmet, 1 bare, in between while it moves        H.bare.on  what was asked for last        H.bare.ready  the file is there
//   H.bare.look(p)        where he looks: [x, y, z], an actor, or a function that gives a point; null lets his eyes wander. Eyes first, then head and neck. Forgotten when the helmet is shut again
//   H.bare.lids(x)        0 open (he blinks by himself), 1 shut and kept shut        H.bare.blink()
//   event                 helmet { on, secs, p } when it begins to open or shut
//
// Made of assets/cast/reid_head.bin (tools/hero_bare.py) and halflight.bin, joined here into one mesh: same draw call, same light, same shadow as the suit. It uses what the suit leaves free:
// skin matrices 34 to 38 (two eyes, lids, two helmet fins) and colours 8 to 15. With the helmet on nothing here runs. Only while he wears Halflight's own model.
import { clamp, damp, smooth } from '../engine/math.js';
const URL = './assets/cast/', SLOT = { eyeL: 34, eyeR: 35, lids: 36, finL: 37, finR: 38 }, INK = 8, LINE = 7, BAND = .10, AHEAD = .05;      // LINE: the suit's colour for the lines on the helmet. BAND: how wide the lit edge is
const ATTRS = gl => [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [5, 1, gl.UNSIGNED_BYTE, true, 15], [2, 4, gl.UNSIGNED_BYTE, false, 16, true], [3, 4, gl.UNSIGNED_BYTE, false, 20, true], [4, 4, gl.UNSIGNED_BYTE, true, 24]];
const read = b => { const [nv, ni, stride] = new Uint32Array(b, 0, 4); return { nv, v: new Uint8Array(b.slice(16, 16+nv*stride)), ix: new Uint32Array(b.slice(16+nv*stride, 16+nv*stride+ni*4)), at: new Float32Array(b.slice(16, 16+nv*stride)) }; };      // at: x, y, z of vertex i are at[i*7 .. i*7+2]

// when a place on the head comes free: from the line in the middle of the face to both sides, over the crown, and last where the helmet meets the collar
const when = (x, y, z) => clamp(.72*Math.atan2(Math.abs(x), z+.012)/Math.PI+.28*clamp((1.88-y)/.27), 0, 1);

// The suit goes on up inside the helmet. What stands over the collar's inner edge is cut off there: triangles that cross the edge are split along it
const over = (x, y, z) => y-(1.606-.22*(z+.02));
function trim(S, bone) {
  const { v, at, ix, nv } = S, D = i => over(at[i*7], at[i*7+1], at[i*7+2]), more = [], tris = [], mixed = new Map(); let n = nv;
  const mid = (a, b) => { const k = a < b ? a*1e6+b : b*1e6+a; if (mixed.has(k)) return mixed.get(k); const p = D(a), t = p/(p-D(b)), r = v.slice((t < .5 ? a : b)*28, (t < .5 ? a : b)*28+28), f = new Float32Array(r.buffer, 0, 3); for (let c = 0; c < 3; c++) f[c] = at[a*7+c]+(at[b*7+c]-at[a*7+c])*t; more.push(r); mixed.set(k, n); return n++; };
  for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t+1], ix[t+2]], a = q[0]; if (v[a*28+16] !== 0 || Math.abs(at[a*7]) > .13) continue; const s = q.map(i => D(i) > 0), k = s[0]+s[1]+s[2]; if (k === 0 || k === 3) continue; const l = s.indexOf(k === 1), A = q[l], B = q[(l+1)%3], C = q[(l+2)%3], p = mid(A, B), r = mid(A, C); ix[t] = A; ix[t+1] = p; ix[t+2] = r; tris.push(p, B, C, p, C, r); }
  const V = new Uint8Array(n*28); V.set(v); more.forEach((r, i) => V.set(r, (nv+i)*28)); const I = new Uint32Array(ix.length+tris.length); I.set(ix); I.set(tris, ix.length); S.v = V; S.at = new Float32Array(V.buffer); S.ix = I; S.nv = n;
}

/** Suit and head in one buffer. Triangles lie in the order: suit, head, helmet, helmet in light; the last three each sorted by when(). */
export function join(suit, head, def, info) {
  const S = read(suit), D = read(head), bone = def.bones.indexOf('head'); trim(S, bone); const n = S.nv, own = new Uint8Array(n), at = S.at, V = S.v;
  for (let i = 0; i < n; i++) { let w = 0; for (let c = 0; c < 4; c++) if (V[i*28+20+c] === bone) w += V[i*28+24+c]; own[i] = w >= 250 ? 1 : 0; }      // what hangs on the head alone is the helmet
  const rest = [], off = [], mid = (T, t, A) => { let x = 0, y = 0, z = 0; for (let c = 0; c < 3; c++) { const i = T[t+c]*7; x += A[i]/3; y += A[i+1]/3; z += A[i+2]/3; } return [x, y, z]; };
  for (let t = 0; t < S.ix.length; t += 3) { const [a, b, c] = S.ix.subarray(t, t+3), q = mid(S.ix, t, at); if (own[a] && own[b] && own[c] || V[a*28+16] === 0 && Math.abs(q[0]) < .12 && over(...q) > 0) off.push([when(...q), a, b, c]); else rest.push(a, b, c); }      // the suit's own neck goes with the helmet
  // the fins: pieces of the helmet that reach over the crown
  const up = Int32Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, weld = new Map(); for (const [, a, b, c] of off) { up[top(a)] = top(b); up[top(b)] = top(c); for (const i of [a, b, c]) { const k = `${Math.round(at[i*7]*2e4)},${Math.round(at[i*7+1]*2e4)},${Math.round(at[i*7+2]*2e4)}`; weld.has(k) ? up[top(i)] = top(weld.get(k)) : weld.set(k, i); } }
  const high = new Map(), roots = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] }, seen = new Set(); for (const [, ...q] of off) for (const i of q) if (own[i]) { const r = top(i), h = high.get(r) ?? [9, -9]; h[0] = Math.min(h[0], at[i*7+1]); h[1] = Math.max(h[1], at[i*7+1]); high.set(r, h); }
  for (const [, ...q] of off) for (const i of q) { if (seen.has(i) || !own[i]) continue; seen.add(i); const h = high.get(top(i)); if (h[1] < 1.915) continue; const s = at[i*7] > 0 ? 'L' : 'R', o = i*28; V[o+20] = SLOT['fin'+s]; V[o+21] = V[o+22] = V[o+23] = 0; V[o+24] = 255; V[o+25] = V[o+26] = V[o+27] = 0; if (at[i*7+1] < h[0]+.3*(h[1]-h[0])) { const r = roots[s]; r[0] += at[i*7]; r[1] += at[i*7+1]; r[2] += at[i*7+2]; r[3]++; } }
  const foot = s => { const r = roots[s], k = r[3] || 1; return [r[0]/k*.8, r[1]/k, r[2]/k]; };
  // the head: its bones and colours moved to where the suit has room for them
  const to = info.bones.map(b => SLOT[b] ?? Math.max(0, def.bones.indexOf(b))); for (let i = 0; i < D.nv; i++) { D.v[i*28+16] += INK; for (let c = 20; c < 24; c++) D.v[i*28+c] = to[D.v[i*28+c]] ?? bone; }
  const face = []; for (let t = 0; t < D.ix.length; t += 3) face.push([when(...mid(D.ix, t, D.at)), D.ix[t]+n, D.ix[t+1]+n, D.ix[t+2]+n]);
  const by = (a, b) => a[0]-b[0]; face.sort(by); off.sort(by); const lit = new Map(), copy = []; for (const [, ...q] of off) for (const i of q) if (!lit.has(i)) { lit.set(i, n+D.nv+copy.length); copy.push(i); }
  const verts = new Uint8Array((n+D.nv+copy.length)*28); verts.set(V); verts.set(D.v, n*28); copy.forEach((i, j) => { const o = (n+D.nv+j)*28; verts.set(V.subarray(i*28, i*28+28), o); verts[o+16] = LINE; });
  const index = new Uint32Array(rest.length+face.length*3+off.length*6); index.set(rest); let o = rest.length; for (const f of face) for (let c = 1; c < 4; c++) index[o++] = f[c]; for (const f of off) for (let c = 1; c < 4; c++) index[o++] = f[c]; for (const f of off) for (let c = 1; c < 4; c++) index[o++] = lit.get(f[c]);
  return { verts, index, rest: rest.length/3, face: Float32Array.from(face, f => f[0]), off: Float32Array.from(off, f => f[0]), roots: { finL: foot('L'), finR: foot('R') } };
}
const below = (a, x) => { let l = 0, r = a.length; while (l < r) { const m = l+r >> 1; if (a[m] < x) l = m+1; else r = m; } return l; };      // how many of a sorted list are smaller than x

export function createBare(W, H) {
  const F = W.figures, body = H.body, def = F?.defs?.halflight; let made = null, coming = null, want = false, hold = false, from = 0, to = 0, begun = 0, secs = 0, clock = 0, seen = W.time, plain = null, base = null;
  // where he looks and how his eyes stand, all smoothed
  const E = { gaze: null, w: 0, y: 0, x: 0, ey: [0, 0], ex: [0, 0], wy: 0, wx: 0, wander: 0, blink: 2, at: -1, shut: 0, lid: 0, then: 0 }, keep = new Float32Array(8), p3 = [0, 0, 0], v3 = [0, 0, 0], q4 = new Float32Array(4), r9 = new Float32Array(9);
  const can = () => H.hp <= 0 || H.dead ? 'Not now.' : !body || !def ? 'There is no model of him.' : H.figure !== 'halflight' ? 'Only in Halflight.' : W.combat?.engaged > 0 || H.act ? 'Not in a fight.' : H.gliding || H.state === 'glide' ? 'Not in flight.' : '';
  const tick = () => { const d = W.time-seen; seen = W.time; if (d > 0) clock += W.state === 'title' ? d*2 : d; };      // on the title the game's clock runs at half speed
  const share = () => { tick(); return secs > 0 ? from+(to-from)*clamp((clock-begun)/secs) : to; };

  const load = () => coming ??= (async () => {
    const get = async u => { const r = await fetch(URL+u); if (!r.ok) throw new Error(`${u}: status ${r.status}`); return r; }, info = await (await get('reid_head.json')).json(), [s, h] = await Promise.all([get(def.file ?? 'halflight.bin').then(r => r.arrayBuffer()), get(info.mesh).then(r => r.arrayBuffer())]);
    const J = join(s, h, def, info), { gl } = W.G, m = W.G.mesh(J.verts, J.index, 28, ATTRS(gl)), all = J.rest+J.face.length, bits = (a, b) => { if (b > a) gl.drawElements(gl.TRIANGLES, (b-a)*3, gl.UNSIGNED_INT, a*12); }; J.verts = J.index = null;
    F.defs.reid_head = { palette: info.palette }; const ink = F.palette({ id: 'hero', figure: 'reid_head', body: true }); delete F.defs.reid_head;      // the figures module decides what kind of surface each colour is
    made = { info, J, ink, k: 0, get count() { return all*3; }, draw() { gl.bindVertexArray(m.vao); const k = made.k; if (k >= 1) return bits(0, all); const u = clamp((k-.22)/.78)*(1+BAND)-BAND, a = below(J.off, u), b = k > .22 ? below(J.off, u+BAND) : a, n = J.off.length; bits(0, J.rest+(k > .22 ? below(J.face, u+AHEAD) : 0)); bits(all+b, all+n); bits(all+n+a, all+n+b); } };
    return true;
  })().catch(e => { coming = null; want = false; console.warn(`hero: the bare head could not be loaded (${e.message})`); return false; });

  // ---- putting the head on and taking it off again. Between the two, H.body.write is ours; it leaves the pose as it found it
  const on = () => { if (plain) return; plain = F.meshes.halflight; F.meshes.halflight = made; base = Object.hasOwn(body, 'write') ? body.write : null; const w = base ?? body.write; body.write = function (M, out) { return write.call(this, w, M, out); }; E.w = E.lid = 0; E.blink = clock+1.2+secs; E.at = -1; E.then = clock; };
  const off = () => { if (!plain) return; F.meshes.halflight = plain; plain = null; if (base) body.write = base; else delete body.write; base = null; from = to = 0; secs = 0; E.gaze = null; E.shut = 0; };
  const go = (yes, s) => { from = share(); to = yes ? 1 : 0; begun = clock; secs = W.settings?.reduceMotion ? 0 : s*Math.abs(to-from); if (yes) on(); if (from !== to) { W.emit('helmet', { on: !yes, secs, p: H.p }); if (secs > .1) W.light?.flash?.({ p: [H.p[0]+Math.sin(H.yaw)*.45, H.p[1]+1.75, H.p[2]+Math.cos(H.yaw)*.45], color: [1, .60, .22], r: 2.6, power: 2.2, life: secs }); } };
  const B = H.bare = (yes = true, s = .9, opt = {}) => {
    B.why = ''; if (!yes) { want = false; if (plain) go(false, s); return true; }
    if (B.why = can()) return false; want = true; hold = !!opt.stay; if (made) go(true, s); else load().then(ok => { if (ok && want && !can()) go(true, s); }); return true; };
  B.why = ''; B.load = load; B.look = p => { E.gaze = p ?? null; }; B.lids = x => { E.shut = clamp(x); }; B.blink = () => { E.at = clock; };
  Object.defineProperties(B, { k: { get: () => plain ? share() : 0 }, on: { get: () => want }, ready: { get: () => !!made } });
  const drop = () => { want = false; E.gaze = null; E.shut = 0; off(); }; for (const e of ['suit', 'respawn', 'died']) W.on(e, drop); W.on('hurt', () => { if (want) { want = false; E.gaze = null; if (plain) go(false, .25); } });

  // ---- small turns
  const turn = (o, x, y) => { const a = Math.sin(x/2), b = Math.cos(x/2), c = Math.sin(y/2), d = Math.cos(y/2); o[0] = d*a; o[1] = c*b; o[2] = -c*a; o[3] = d*b; };      // y * x
  const toward = (q, i, k) => { let d = 0; for (let c = 0; c < 4; c++) d += q[i+c]*q4[c]; const s = d < 0 ? -k : k; let l = 0; for (let c = 0; c < 4; c++) { q[i+c] = q[i+c]*(1-k)+q4[c]*s; l += q[i+c]**2; } l = 1/Math.sqrt(l); for (let c = 0; c < 4; c++) q[i+c] *= l; };
  const back = (q, i, v) => { const x = -q[i], y = -q[i+1], z = -q[i+2], w = q[i+3], a = 2*(y*v[2]-z*v[1]), b = 2*(z*v[0]-x*v[2]), c = 2*(x*v[1]-y*v[0]), X = v[0]+w*a+y*c-z*b, Y = v[1]+w*b+z*a-x*c, Z = v[2]+w*c+x*b-y*a; v[0] = X; v[1] = Y; v[2] = Z; };      // v turned by the inverse of q
  // slot = the head's matrix * (stay at j, turn by x then y, grow by s)
  const place = (out, slot, head, j, x, y, s) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), R = r9, h = head*16, o = slot*16; R[0] = c*s; R[1] = 0; R[2] = -d*s; R[3] = d*b*s; R[4] = a*s; R[5] = c*b*s; R[6] = d*a*s; R[7] = -b*s; R[8] = c*a*s;      // columns
    const t = [0, 1, 2].map(i => j[i]-(R[i]*j[0]+R[3+i]*j[1]+R[6+i]*j[2])); for (let r = 0; r < 4; r++) { const A = out[h+r], B_ = out[h+4+r], C = out[h+8+r]; for (let k = 0; k < 3; k++) out[o+k*4+r] = A*R[k*3]+B_*R[k*3+1]+C*R[k*3+2]; out[o+12+r] = A*t[0]+B_*t[1]+C*t[2]+out[h+12+r]; } };
  const point = () => { let g = E.gaze; if (typeof g === 'function') g = g(); if (!g) return null; if (g.p) { p3[0] = g.p[0]; p3[1] = g.p[1]+(g.h ?? 1.7)*.93; p3[2] = g.p[2]; } else { p3[0] = g[0]; p3[1] = g[1]; p3[2] = g[2]; } return p3; };

  function write(w, M, out) {
    const k = share(), dt = clamp(clock-E.then, 0, .1), q = this.cur.q, I = this.index, n = I.neck*4, h = I.head*4, J = this.bind, { info, J: join, ink } = made; E.then = clock; made.k = k;
    if (want && !hold && to === 1 && (W.combat?.engaged > 0 || H.act || H.gliding || H.speed > 9.5 || H.state === 'dash')) { want = false; E.gaze = null; go(false, .3); }
    // the head turns with the look, the neck carries a good third of it
    for (let c = 0; c < 4; c++) { keep[c] = q[n+c]; keep[4+c] = q[h+c]; } this.evaluate(); const p = point(), A = M ?? this.world, s2 = A[0]**2+A[1]**2+A[2]**2; let far = 0;
    if (p) { const x = p[0]-A[12], y = p[1]-A[13], z = p[2]-A[14]; p[0] = (x*A[0]+y*A[1]+z*A[2])/s2; p[1] = (x*A[4]+y*A[5]+z*A[6])/s2; p[2] = (x*A[8]+y*A[9]+z*A[10])/s2; const b = I.head*3; v3[0] = p[0]-this.wp[b]; v3[1] = p[1]-this.wp[b+1]-.06; v3[2] = p[2]-this.wp[b+2]; back(this.wq, I.chest*4, v3); const y1 = Math.atan2(v3[0], v3[2]), x1 = -Math.atan2(v3[1], Math.hypot(v3[0], v3[2])); far = Math.abs(y1) > 2.3 ? 0 : 1; if (far) { E.y = damp(E.y, clamp(y1, -1.15, 1.15), 5.5, dt); E.x = damp(E.x, clamp(x1, -.5, .55), 5.5, dt); } }
    E.w = damp(E.w, far, far ? 5 : 3, dt); if (E.w > .002) { turn(q4, E.x*.32, E.y*.36); toward(q, n, E.w); turn(q4, E.x*.50, E.y*.50); toward(q, h, E.w); this.stale = true; }
    const r = w.call(this, M, out);
    // eyes: quick, and each one aims for itself, so that he looks at what is near him and not through it
    if (clock > E.wander) { E.wander = clock+.7+Math.random()*2.2; const a = Math.random() < .35 ? 0 : 1; E.wy = (Math.random()-.5)*.30*a; E.wx = (Math.random()-.6)*.14*a; }
    for (let i = 0; i < 2; i++) { const j = info.joints[i ? 'eyeR' : 'eyeL']; let y = E.wy, x = E.wx; if (p && far) { const b = I.head*3; v3[0] = p[0]-this.wp[b]; v3[1] = p[1]-this.wp[b+1]; v3[2] = p[2]-this.wp[b+2]; back(this.wq, h, v3); for (let c = 0; c < 3; c++) v3[c] -= j[c]-J[b+c]; y = Math.atan2(v3[0], v3[2])+E.wy*.12; x = -Math.atan2(v3[1], Math.hypot(v3[0], v3[2]))+E.wx*.12; }
      E.ey[i] = damp(E.ey[i], clamp(y, -.46, .46), 26, dt); E.ex[i] = damp(E.ex[i], clamp(x, -.26, .34), 26, dt); place(out, i ? SLOT.eyeR : SLOT.eyeL, I.head, j, E.ex[i], E.ey[i], 1); }
    if (E.at < 0 && clock > E.blink) E.at = clock; let b = 0; if (E.at >= 0) { const t = clock-E.at; b = t < .07 ? t/.07 : t < .10 ? 1 : 1-smooth(.10, .25, t); if (t > .26) { E.at = -1; E.blink = clock+(Math.random() < .16 ? .18 : 1.8+Math.random()*3.8); } } E.lid = damp(E.lid, E.shut, 9, dt);
    place(out, SLOT.lids, I.head, info.joints.lids, info.shut*Math.max(b, E.lid, clamp((E.ex[0]+E.ex[1])*.40, 0, .32)), 0, 1);
    const fin = 1-smooth(0, .30, k); for (const f of ['finL', 'finR']) place(out, SLOT[f], I.head, join.roots[f], 0, 0, Math.max(.001, fin));
    if (E.w > .002) this.stale = true; for (let c = 0; c < 4; c++) { q[n+c] = keep[c]; q[h+c] = keep[4+c]; }      // his pose as it was
    // colours: skin and hair are wet in the rain, so they mirror more and the hair is darker
    const a = F.palette(H), wet = clamp(W.fx?.rain ?? 1); a.pal.set(ink.pal.subarray(0, 32), INK*4); a.glow.set(ink.glow.subarray(0, 32), INK*4); a.kinds.set(ink.kinds.subarray(0, 8), INK); a.pal[INK*4+3] *= 1-.24*wet; for (const i of [3, 4]) { const o = (INK+i)*4; a.pal[o+3] *= 1-.22*wet; for (let c = 0; c < 3; c++) a.pal[o+c] *= 1-.25*wet; }
    if (k <= 0 && to === 0) off(); return r;
  }
  return B;
}
