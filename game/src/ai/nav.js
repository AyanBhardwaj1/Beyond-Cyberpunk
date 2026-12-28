// Walking map for enemies and civilians, made from the collision boxes in W.city.solid.
// Layered grid of .75 m cells (a cell can hold a canal bed, a street, a bridge and a roof). Built in tiles, a slice per frame, nearest first.
// Three jobs share it: path() for one walker (A*, queued, sliced), flow (one field towards the hero, read by every fighter), line() for straight walks.
const S = .75, T = 16, R = .42, STEP = .46, TALL = 2.1, DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1], LEN = [1, 1.4142, 1, 1.4142, 1, 1.4142, 1, 1.4142].map(x => x*S);
const NOFLOOR = { water: 1, sign: 1, post: 1, rail: 1, canopy: 1, crate: 1 }, KIND = { street: 0, bridge: 0, building: 1, ledge: 2 };

class Heap { // smallest key first, typed arrays, no allocation
  constructor(n) { this.k = new Float32Array(n); this.v = new Int32Array(n); this.n = 0; }
  push(key, val) { let i = this.n++; if (i >= this.k.length) { const k = new Float32Array(i*2), v = new Int32Array(i*2); k.set(this.k); v.set(this.v); this.k = k; this.v = v; } const K = this.k, V = this.v; while (i) { const p = i-1>>1; if (K[p] <= key) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = key; V[i] = val; }
  pop() { const K = this.k, V = this.v, out = V[0], key = K[--this.n], val = V[this.n]; let i = 0; for (;;) { let c = i*2+1; if (c >= this.n) break; if (c+1 < this.n && K[c+1] < K[c]) c++; if (K[c] >= key) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = key; V[i] = val; return out; }
}

export function createNav(solid, bounds) {
  const x0 = bounds[0]-6, z0 = bounds[1]-6, W = Math.ceil((bounds[2]+6-x0)/S), H = Math.ceil((bounds[3]+6-z0)/S), TW = Math.ceil(W/T), TH = Math.ceil(H/T), first = new Int32Array(W*H).fill(-1), layers = new Uint8Array(W*H), stage = new Uint8Array(TW*TH);
  let cap = 0, count = 0, Y, cell, link, kind, roof, uf;
  const jumps = new Map(), jumpsIn = new Map(), order = [], N = { S, built: 0, hops: 0, tiles: TW*TH, get count() { return count; }, ready: false };
  const grow = n => { const f = (C, k = 1) => new C(n*k), old = [Y, cell, link, kind, roof, uf]; Y = f(Float32Array); cell = f(Int32Array); link = f(Int32Array, 8).fill(-1); kind = f(Uint8Array); roof = f(Uint8Array); uf = f(Int32Array); if (old[0]) [Y, cell, link, kind, roof, uf].forEach((a, i) => a.set(old[i])); cap = n; };
  grow(Math.ceil(W*H*1.15));
  const find = i => { while (uf[i] !== i) { uf[i] = uf[uf[i]]; i = uf[i]; } return i; }, union = (a, b) => { a = find(a); b = find(b); if (a !== b) uf[a < b ? b : a] = a < b ? a : b; };
  N.x = n => x0+(cell[n]%W+.5)*S; N.z = n => z0+((cell[n]/W|0)+.5)*S; N.y = n => Y[n]; N.kind = n => kind[n]; N.sheltered = n => roof[n] === 1; N.same = (a, b) => a >= 0 && b >= 0 && find(a) === find(b);
  N.pos = n => [N.x(n), Y[n], N.z(n)];

  // ---- boxes near one tile, sorted into 3 m squares so each point test sees only a few
  const sub = Array.from({ length: 36 }, () => []); let gx = 0, gz = 0;
  function gather(t) {
    gx = x0+(t%TW)*T*S-3; gz = z0+(t/TW|0)*T*S-3; for (const l of sub) l.length = 0;
    solid.near(gx+9, gz+9, 9, b => { const e = R+.02, a0 = Math.max(0, Math.floor((b.c[0]-b.ex-e-gx)/3)), a1 = Math.min(5, Math.floor((b.c[0]+b.ex+e-gx)/3)), c0 = Math.max(0, Math.floor((b.c[2]-b.ez-e-gz)/3)), c1 = Math.min(5, Math.floor((b.c[2]+b.ez+e-gz)/3)); for (let j = c0; j <= c1; j++) for (let i = a0; i <= a1; i++) sub[j*6+i].push(b); });
  }
  const at = (x, z) => sub[Math.min(5, Math.max(0, Math.floor((z-gz)/3)))*6+Math.min(5, Math.max(0, Math.floor((x-gx)/3)))];
  const over = (b, x, z, r) => { const wx = x-b.c[0], wz = z-b.c[2]; return Math.abs(wx*b.cos-wz*b.sin) <= b.h[0]+r && Math.abs(wx*b.sin+wz*b.cos) <= b.h[2]+r; };
  function blocked(x, z, y) { const l = at(x, z); for (let i = 0; i < l.length; i++) { const b = l[i], c = b.c[1], h = b.h[1]; if (c+h > y+STEP && c-h < y+TALL && over(b, x, z, R)) return true; } return false; }
  function floorAt(x, z, y) { const l = at(x, z); let best = -1e9; for (let i = 0; i < l.length; i++) { const b = l[i], top = b.c[1]+b.h[1]; if (top > best && top <= y+STEP+.01 && top >= y-STEP-.01 && !NOFLOOR[b.kind] && over(b, x, z, 0)) best = top; } return best; }
  const tops = new Float32Array(32), topK = new Uint8Array(32);
  function raster(t) {
    gather(t); const cx = (t%TW)*T, cz = (t/TW|0)*T;
    for (let j = cz; j < Math.min(H, cz+T); j++) for (let i = cx; i < Math.min(W, cx+T); i++) {
      const x = x0+(i+.5)*S, z = z0+(j+.5)*S, l = at(x, z); let n = 0;
      for (let q = 0; q < l.length && n < 32; q++) { const b = l[q]; if (NOFLOOR[b.kind] || !over(b, x, z, 0)) continue; const top = b.c[1]+b.h[1]; let k = 0; while (k < n && Math.abs(tops[k]-top) > .02) k++; if (k === n) { tops[n] = top; topK[n++] = KIND[b.kind] ?? 3; } }
      if (!n) continue; const c = j*W+i; let made = 0;
      for (let k = 0; k < n; k++) { const y = tops[k]; if (blocked(x, z, y)) continue; if (count >= cap) grow(Math.ceil(cap*1.4)); const id = count++; if (!made++) first[c] = id; Y[id] = y; cell[id] = c; kind[id] = topK[k]; uf[id] = id; let r = 0; for (let q = 0; q < l.length; q++) { const b = l[q], lo = b.c[1]-b.h[1]; if (lo > y+1.6 && lo < y+7 && over(b, x, z, 0)) { r = 1; break; } } roof[id] = r; }
      layers[c] = made;
    }
  }
  function walkable(x, z, ya, X, Z, yb) {
    if (Math.abs(yb-ya) < .05) { const mx = (x+X)/2, mz = (z+Z)/2, f = floorAt(mx, mz, ya); return f > -1e8 && Math.abs(f-ya) < .12 && !blocked(mx, mz, ya); }
    let y = ya; for (let k = 1; k < 4; k++) { const px = x+(X-x)*k/4, pz = z+(Z-z)*k/4, f = floorAt(px, pz, y); if (f < -1e8 || blocked(px, pz, f)) return false; y = f; } return Math.abs(yb-y) <= STEP;
  }
  function joinTile(t) {   // straight links to +x and +z
    gather(t); const cx = (t%TW)*T, cz = (t/TW|0)*T;
    for (let j = cz; j < Math.min(H, cz+T); j++) for (let i = cx; i < Math.min(W, cx+T); i++) { const c = j*W+i, x = x0+(i+.5)*S, z = z0+(j+.5)*S;
      for (let a = first[c], e = a+layers[c]; a >= 0 && a < e; a++) for (let d = 0; d < 4; d += 2) { const I = i+DX[d], J = j+DZ[d]; if (I >= W || J >= H) continue; const o = J*W+I; let best = -1, gap = .82;
        for (let b = first[o], f = b+layers[o]; b >= 0 && b < f; b++) { const dy = Math.abs(Y[b]-Y[a]); if (dy < gap && link[b*8+d+4] < 0) { gap = dy; best = b; } }
        if (best >= 0 && walkable(x, z, Y[a], x+DX[d]*S, z+DZ[d]*S, Y[best])) { link[a*8+d] = best; link[best*8+d+4] = a; union(a, best); } } }
  }
  const put = (m, k, v) => { const l = m.get(k); l ? l.push(v) : m.set(k, [v]); };
  function finish(t) {   // diagonals where all four sides of a square connect, then hops over gaps, rails and crates
    const cx = (t%TW)*T, cz = (t/TW|0)*T;
    for (let j = cz; j < Math.min(H, cz+T); j++) for (let i = cx; i < Math.min(W, cx+T); i++) { const c = j*W+i;
      for (let a = first[c], e = a+layers[c]; a >= 0 && a < e; a++) {
        const r = link[a*8], u = link[a*8+2]; if (r >= 0 && u >= 0) { const b = link[r*8+2]; if (b >= 0 && link[u*8] === b) { link[a*8+1] = b; link[b*8+5] = a; link[r*8+3] = u; link[u*8+7] = r; } }
        for (let d = 0; d < 8; d += 2) if (link[a*8+d] < 0) hop(a, i, j, d); } }
  }
  const A = [0, 0, 0], D = [0, 0, 0], E = [0, 0, 0], UP = [0, 1, 0];
  function hop(a, i, j, d) {
    const ya = Y[a], x = x0+(i+.5)*S, z = z0+(j+.5)*S; D[0] = DX[d]; D[1] = 0; D[2] = DZ[d]; A[0] = x; A[2] = z;
    for (let k = 2; k <= 4; k++) { const I = i+DX[d]*k, J = j+DZ[d]*k; if (I < 0 || J < 0 || I >= W || J >= H) return; const o = J*W+I;
      for (let b = first[o], e = b+layers[o]; b >= 0 && b < e; b++) { const dy = Y[b]-ya; if (dy > 1.1 || dy < -3.3) continue; if (k === 2 && kind[a] === 1 && dy > -1.05) return; const top = Math.max(ya, Y[b]), len = k*S; let rise = 0;
        A[1] = top+.3; if (!solid.ray(A, D, len)) rise = .35; else { A[1] = top+1.2; if (!solid.ray(A, D, len)) rise = 1.25; } if (!rise) continue; A[1] = top+rise+1.65; if (solid.ray(A, D, len)) continue; for (let u = .5; u < k && rise; u += .5) { E[0] = x+D[0]*u*S; E[1] = top+rise; E[2] = z+D[2]*u*S; if (solid.ray(E, UP, 1.75)) rise = 0; } if (!rise) continue;
        put(jumps, a, b); put(jumpsIn, b, a); N.hops++; if (Math.abs(dy) < 1.05) union(a, b); return; } }
  }
  function advance(t, to) { // a tile can take its next step only when its neighbours have taken the one before
    if (stage[t] >= to) return; if (to > 1) { const x = t%TW, z = t/TW|0; for (let j = Math.max(0, z-1); j <= Math.min(TH-1, z+1); j++) for (let i = Math.max(0, x-1); i <= Math.min(TW-1, x+1); i++) advance(j*TW+i, to-1); }
    to === 1 ? raster(t) : to === 2 ? joinTile(t) : finish(t); stage[t] = to; if (to === 3) N.built++;
  }
  // the same work in single pieces: does the first piece tile t still waits for, true when the tile is finished
  function piece(t, to) {
    if (stage[t] >= to) return true; if (to > 1) { const x = t%TW, z = t/TW|0; for (let j = Math.max(0, z-1); j <= Math.min(TH-1, z+1); j++) for (let i = Math.max(0, x-1); i <= Math.min(TW-1, x+1); i++) if (stage[j*TW+i] < to-1) { piece(j*TW+i, to-1); return false; } }
    to === 1 ? raster(t) : to === 2 ? joinTile(t) : finish(t); stage[t] = to; if (to === 3) N.built++; return to === 3;
  }
  const tileAt = (x, z) => { const i = Math.floor((x-x0)/S/T), j = Math.floor((z-z0)/S/T); return i < 0 || j < 0 || i >= TW || j >= TH ? -1 : j*TW+i; };
  N.has = p => { const t = tileAt(p[0], p[2]); return t < 0 || stage[t] === 3; };
  N.need = p => { const t = tileAt(p[0], p[2]); if (t >= 0) advance(t, 3); };
  for (let i = 0; i < TW*TH; i++) order.push(i); let cursor = 0, sorted = null;
  // spend about ms milliseconds on the map, starting with the tiles nearest to a point
  N.build = (ms, near) => {
    if (cursor >= order.length) { N.ready = true; return; }
    if (near && (!sorted || Math.hypot(near[0]-sorted[0], near[2]-sorted[1]) > 50)) { sorted = [near[0], near[2]]; const d = t => (x0+((t%TW)+.5)*T*S-near[0])**2+(z0+((t/TW|0)+.5)*T*S-near[2])**2; const rest = order.splice(cursor).map(t => [d(t), t]).sort((a, b) => a[0]-b[0]); for (const r of rest) order.push(r[1]); }
    const t0 = performance.now(); do { if (piece(order[cursor], 3)) cursor++; } while (cursor < order.length && performance.now()-t0 < ms);
  };

  // ---- lookups
  const inCell = (i, j, y, tol) => { if (i < 0 || j < 0 || i >= W || j >= H) return -1; const c = j*W+i; let best = -1, g = tol; for (let a = first[c], e = a+layers[c]; a >= 0 && a < e; a++) { const d = Math.abs(Y[a]-y); if (d < g) { g = d; best = a; } } return best; };
  // nearest node to a point (feet), searching outwards up to `rings` cells; -1 if there is none
  N.node = (p, rings = 3, tol = 1.1) => { const i = Math.floor((p[0]-x0)/S), j = Math.floor((p[2]-z0)/S); let b = inCell(i, j, p[1], tol); if (b >= 0) return b; for (let r = 1; r <= rings; r++) { let bd = 1e9; for (let q = -r; q <= r; q++) for (let s = 0; s < 4; s++) { const I = s < 2 ? i+q : s === 2 ? i-r : i+r, J = s === 0 ? j-r : s === 1 ? j+r : j+q, n = inCell(I, J, p[1], tol); if (n >= 0) { const d = (N.x(n)-p[0])**2+(N.z(n)-p[2])**2; if (d < bd) { bd = d; b = n; } } } if (b >= 0) return b; } return -1; };
  // walk straight from node a to node b along links; false if anything is in the way
  N.line = (a, b) => { if (a < 0 || b < 0) return false; const ca = cell[a], cb = cell[b]; let i = ca%W, j = ca/W|0; const I = cb%W, J = cb/W|0, n = Math.max(Math.abs(I-i), Math.abs(J-j)), sx = (I-i)/(n || 1), sz = (J-j)/(n || 1); let fx = i, fz = j;
    for (let k = 0; k < n; k++) { fx += sx; fz += sz; const ni = Math.round(fx), nj = Math.round(fz), dx = ni-i, dz = nj-j, d = dx > 0 ? (dz > 0 ? 1 : dz < 0 ? 7 : 0) : dx < 0 ? (dz > 0 ? 3 : dz < 0 ? 5 : 4) : dz > 0 ? 2 : 6; a = link[a*8+d]; if (a < 0) return false; i = ni; j = nj; } return a === b; };
  N.open = n => { let c = 0; for (let d = 0; d < 8; d++) if (link[n*8+d] >= 0) c++; return c; };
  // a random node at about distance r from a point, on the same connected ground when `from` is given
  N.around = (p, r0, r1, rand, from = -1, streetOnly = false) => { const q = [0, p[1], 0]; for (let k = 0; k < 14; k++) { const a = rand()*6.283, r = r0+(r1-r0)*Math.sqrt(rand()); q[0] = p[0]+Math.sin(a)*r; q[2] = p[2]+Math.cos(a)*r; const n = N.node(q, 2, 3.2); if (n < 0 || (streetOnly && kind[n] !== 0) || (from >= 0 && !N.same(n, from)) || N.open(n) < 6) continue; return n; } return -1; };
  const linked = (a, b) => { for (let d = 0; d < 8; d++) if (link[a*8+d] === b) return true; return false; };
  N.hopsFrom = n => jumps.get(n) ?? []; N.root = n => n < 0 ? -1 : find(n);
  N.isHop = (a, b) => !linked(a, b) && (jumps.get(a)?.includes(b) ?? false);

  // ---- one path at a time, a slice per frame
  const F = [0, 1].map(() => ({ d: new Float32Array(cap), s: new Int32Array(cap), id: 0, node: -1 }));
  let g = new Float32Array(cap), came = new Int32Array(cap), mark = new Int32Array(cap), shut = new Int32Array(cap), stamp = 0, job = null; const heap = new Heap(4096), queue = [];
  const wider = (C, old) => { const n = new C(cap); n.set(old); return n; };
  const arrays = () => { if (g.length < cap) { g = wider(Float32Array, g); came = wider(Int32Array, came); mark = wider(Int32Array, mark); shut = wider(Int32Array, shut); for (const f of F) { f.d = wider(Float32Array, f.d); f.s = wider(Int32Array, f.s); } } };
  const guess = (a, b) => { const dx = Math.abs(cell[a]%W-cell[b]%W), dz = Math.abs((cell[a]/W|0)-(cell[b]/W|0)); return (Math.max(dx, dz)+.414*Math.min(dx, dz))*S+Math.abs(Y[a]-Y[b])*.3; };
  // ask for a walk; done(points|null) is called later. Each point is [x, y, z] with .hop = true when it is reached by a jump
  N.path = (from, to, done, opt) => { const j = { from: [from[0], from[1], from[2]], to: [to[0], to[1], to[2]], done, opt, dead: false }; queue.push(j); return j; };
  N.pending = () => queue.length+(job ? 1 : 0);
  function begin() {
    while (queue.length) { const j = queue.shift(); if (j.dead) continue; N.need(j.from); N.need(j.to); const a = N.node(j.from, 4, 1.6), b = N.node(j.to, 5, 3.4); if (a < 0 || b < 0 || (N.ready && !N.same(a, b))) { j.done(null); return; } if (a === b || N.line(a, b)) { j.done([N.pos(b)]); return; } arrays(); stamp++; heap.n = 0; g[a] = 0; came[a] = -1; mark[a] = stamp; heap.push(guess(a, b), a); job = j; j.a = a; j.b = b; j.near = a; j.nd = 1e9; j.steps = 0; return; }
  }
  const relax = (u, v, c, b) => { if (mark[v] === stamp && g[v] <= c) return; mark[v] = stamp; g[v] = c; came[v] = u; heap.push(c+guess(v, b)*1.05, v); };
  // call once a frame: works on one path and finishes at most one, the others wait their turn
  N.think = budget => { if (!job) begin(); if (job) { const j = job; let end = -1;
    while (budget-- > 0) { if (!heap.n || j.steps++ > 9000) { end = j.near; break; } const u = heap.pop(); if (shut[u] === stamp) continue; shut[u] = stamp; if (u === j.b) { end = u; break; } const h = guess(u, j.b); if (h < j.nd) { j.nd = h; j.near = u; }
      let miss = 0; for (let d = 0; d < 8; d++) if (link[u*8+d] < 0) miss++; const w = 1+miss*.09, gu = g[u];
      for (let d = 0; d < 8; d++) { const v = link[u*8+d]; if (v >= 0) relax(u, v, gu+LEN[d]*w+Math.abs(Y[v]-Y[u])*.4, j.b); }
      const l = jumps.get(u); if (l && !j.opt?.noHop) for (const v of l) relax(u, v, gu+guess(u, v)*1.2+1.8, j.b); }
    if (end < 0) return; job = null; if (!j.dead) { const pts = thread(end); j.done(pts.length ? pts : null, end === j.b); } } };
  function thread(end) { // pull the string tight, keeping hops
    const l = []; for (let n = end; n >= 0; n = came[n]) l.push(n); l.reverse(); const out = []; let a = l[0];
    for (let i = 1; i < l.length; i++) { if (N.isHop(l[i-1], l[i])) { if (l[i-1] !== a) out.push(N.pos(l[i-1])); const p = N.pos(l[i]); p.hop = true; out.push(p); a = l[i]; } else if (!N.line(a, l[i])) { out.push(N.pos(l[i-1])); a = l[i-1]; } }
    if (a !== end) out.push(N.pos(end)); return out;
  }

  // ---- the shared field: walking distance to the hero from everywhere within `reach` metres
  const fh = new Heap(4096); let live = F[0], next = null, fid = 0;
  N.flowNode = () => live.node;
  N.flow = (p, budget, reach = 95) => { // keep the field pointing at p; call every frame while somebody needs it
    if (!next) { const n = N.node(p, 5, 60); if (n < 0) return; if (live.node >= 0 && (n === live.node || (guess(n, live.node) < 1.4 && linked(n, live.node)))) return; arrays(); next = live === F[0] ? F[1] : F[0]; next.id = ++fid; next.node = n; next.d[n] = 0; next.s[n] = fid; fh.n = 0; fh.push(0, n); }
    const f = next, d = f.d, s = f.s, id = f.id; while (budget-- > 0) { if (!fh.n) { live = f; next = null; return; } const key = fh.k[0], u = fh.pop(); if (key > d[u]+1e-4) continue; if (key > reach) { live = f; next = null; return; }
      let miss = 0; for (let q = 0; q < 8; q++) if (link[u*8+q] < 0) miss++; const w = 1+miss*.09;
      for (let q = 0; q < 8; q++) { const v = link[u*8+q]; if (v < 0) continue; const c = key+LEN[q]*w+Math.abs(Y[v]-Y[u])*.4; if (s[v] !== id || d[v] > c) { s[v] = id; d[v] = c; fh.push(c, v); } }
      const l = jumpsIn.get(u); if (l) for (const v of l) { const c = key+guess(u, v)*1.2+1.8; if (s[v] !== id || d[v] > c) { s[v] = id; d[v] = c; fh.push(c, v); } } } };
  N.dist = n => n >= 0 && live.node >= 0 && live.s[n] === live.id ? live.d[n] : Infinity;
  // where to walk from node n to get closer to the hero: writes a point into out, returns 0 none, 1 walk, 2 hop
  N.descend = (n, out) => { let cur = n, d = N.dist(n); if (d === Infinity || n === live.node) return 0; let good = -1, hop = 0;
    for (let k = 0; k < 9; k++) { let best = -1, bd = d; for (let q = 0; q < 8; q++) { const v = link[cur*8+q]; if (v >= 0 && live.s[v] === live.id && live.d[v] < bd) { bd = live.d[v]; best = v; } } let h = 0; const l = jumps.get(cur); if (l) for (const v of l) if (live.s[v] === live.id && live.d[v]+1.8 < bd) { bd = live.d[v]; best = v; h = 1; }
      if (best < 0) break; if (h) { if (cur === n) { good = best; hop = 1; } else if (N.line(n, cur)) good = cur; break; } if (k > 0 && !N.line(n, best)) break; good = best; cur = best; d = bd; }
    if (good < 0) return 0; out[0] = N.x(good); out[1] = Y[good]; out[2] = N.z(good); return hop ? 2 : 1; };
  return N;
}
