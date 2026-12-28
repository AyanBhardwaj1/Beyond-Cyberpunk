// Where people on foot can go: a coarse net of points three metres apart, grown over the enemies' walking map (W.ai.nav) from the kerbs outwards, a little per frame and only around the hero.
// Finding a way on it takes microseconds and needs no turn in the queue that the fighters use.
//   S.grow(p, budget)  S.near(p)  S.route(a, b, taste) -> [[x, y, z], ..] | null  S.random(p, r0, r1, rand)  S.occupy(p, r)
const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot is many times slower
const STEP = 3, CAP = 26000, DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1], OFF = 256;
export function createStreets(W) {
  const nav = W.ai.nav, X = new Float32Array(CAP), Y = new Float32Array(CAP), Z = new Float32Array(CAP), N = new Int32Array(CAP), LX = new Int16Array(CAP), LZ = new Int16Array(CAP), nb = new Int32Array(CAP*8).fill(-1), busy = new Uint8Array(CAP), roof = new Uint8Array(CAP), at = new Map(), edge = [], seeds = W.city.points.patrols.flat().map(p => ({ p, used: false }));
  const S = { get count() { return n; }, X, Y, Z, roof, busy, open: 0, tests: 0 }; let n = 0; const taken = new Map();      // what stands in the way, by cell, also for points that do not exist yet
  const key = (x, z) => (x+OFF)*2048+z+OFF, find = (lx, lz, y, tol = 1.7) => { const l = at.get(key(lx, lz)); if (!l) return -1; let b = -1, d = tol; for (const i of l) { const e = Math.abs(Y[i]-y); if (e < d) { d = e; b = i; } } return b; };
  const add = (lx, lz, m) => { if (n >= CAP) return -1; const i = n++; X[i] = nav.x(m); Y[i] = nav.y(m); Z[i] = nav.z(m); N[i] = m; LX[i] = lx; LZ[i] = lz; roof[i] = nav.sheltered(m) ? 1 : 0; const k = key(lx, lz), l = at.get(k); l ? l.push(i) : at.set(k, [i]); const o = taken.get(k); if (o) for (const [y, v] of o) if (Math.abs(y-Y[i]) < 2.2) busy[i] = Math.max(busy[i], v); edge.push(i); return i; };
  const q = [0, 0, 0], good = m => m >= 0 && nav.kind(m) === 0 && nav.open(m) >= 6;
  const expand = i => { let whole = true; for (let d = 0; d < 8; d++) { if (nb[i*8+d] !== -1) continue; const lx = LX[i]+DX[d], lz = LZ[i]+DZ[d]; q[0] = lx*STEP; q[1] = Y[i]; q[2] = lz*STEP; if (!nav.has(q)) { whole = false; continue; } let j = find(lx, lz, Y[i]); if (j < 0) { const m = nav.node(q, 1, 1.5); if (!good(m) || !nav.line(N[i], m)) { nb[i*8+d] = -2; S.tests++; continue; } j = add(lx, lz, m); if (j < 0) return true; } else if (!nav.line(N[i], N[j])) { nb[i*8+d] = -2; S.tests++; continue; } S.tests++; nb[i*8+d] = j; nb[j*8+(d+4)%8] = i; } return whole; };
  // the net spreads while there is something to spread to within reach of p
  let cursor = 0, sown = 0; S.grow = (p, budget = 24, reach = 112) => {
    if ((sown -= 1) <= 0) { sown = 30; for (const s of seeds) if (!s.used && hypot(s.p[0]-p[0], s.p[2]-p[2]) < reach && nav.has(s.p)) { s.used = true; const lx = Math.round(s.p[0]/STEP), lz = Math.round(s.p[2]/STEP); if (find(lx, lz, s.p[1]) >= 0) continue; const m = nav.node([lx*STEP, s.p[1], lz*STEP], 2, 1.5); if (good(m)) add(lx, lz, m); } }
    let done = 0; for (let k = edge.length; k-- > 0 && done < budget;) { if (cursor >= edge.length) cursor = 0; if (!edge.length) break; const i = edge[cursor]; if (hypot(X[i]-p[0], Z[i]-p[2]) > reach) { cursor++; continue; } done++; if (expand(i)) { edge[cursor] = edge[edge.length-1]; edge.pop(); } else cursor++; } S.open = edge.length; return done;
  };
  S.near = (p, rings = 2) => { const lx = Math.round(p[0]/STEP), lz = Math.round(p[2]/STEP); let b = find(lx, lz, p[1], 2.2), bd = 1e9; if (b >= 0) return b; for (let r = 1; r <= rings; r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = find(lx+i, lz+j, p[1], 2.2); if (k < 0) continue; const d = (X[k]-p[0])**2+(Z[k]-p[2])**2; if (d < bd) { bd = d; b = k; } } if (b >= 0) return b; } return -1; };
  S.pos = i => [X[i], Y[i], Z[i]];
  S.random = (p, r0, r1, rand, tries = 24, test = null) => { for (let k = 0; k < tries; k++) { const a = rand()*6.283, r = r0+(r1-r0)*Math.sqrt(rand()), i = find(Math.round((p[0]+Math.sin(a)*r)/STEP), Math.round((p[2]+Math.cos(a)*r)/STEP), p[1], 9); if (i >= 0 && busy[i] < 2 && (!test || test(i))) return i; } return -1; };
  S.occupy = (p, r, v = 2) => { const e = Math.ceil(r/STEP)+1, lx = Math.round(p[0]/STEP), lz = Math.round(p[2]/STEP); for (let i = -e; i <= e; i++) for (let j = -e; j <= e; j++) { if (hypot((lx+i)*STEP-p[0], (lz+j)*STEP-p[2]) >= r+.3) continue; const c = key(lx+i, lz+j), l = taken.get(c); l ? l.push([p[1], v]) : taken.set(c, [[p[1], v]]); const k = find(lx+i, lz+j, p[1], 2.2); if (k >= 0) busy[k] = Math.max(busy[k], v); } };
  // ---- the way from one net point to another
  const g = new Float32Array(CAP), came = new Int32Array(CAP), mark = new Int32Array(CAP), shut = new Int32Array(CAP), hk = new Float32Array(4096), hv = new Int32Array(4096); let stamp = 0, hn = 0;
  const push = (k, v) => { if (hn >= 4095) return; let i = hn++; while (i) { const p = i-1>>1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; }, pop = () => { const o = hv[0], k = hk[--hn], v = hv[hn]; let i = 0; for (;;) { let c = i*2+1; if (c >= hn) break; if (c+1 < hn && hk[c+1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; return o; };
  const wild = (i, s) => { const v = Math.sin(i*12.9898+s*78.233)*43758.5453; return v-Math.floor(v); };
  S.route = (a, b, taste = 0) => {
    if (a < 0 || b < 0) return null; if (a === b) return [S.pos(a)]; stamp++; hn = 0; g[a] = 0; came[a] = -1; mark[a] = stamp; push(0, a); let left = 1400, ok = false;
    while (hn && left-- > 0) { const u = pop(); if (shut[u] === stamp) continue; shut[u] = stamp; if (u === b) { ok = true; break; } for (let d = 0; d < 8; d++) { const v = nb[u*8+d]; if (v < 0 || shut[v] === stamp) continue; const c = g[u]+hypot(X[v]-X[u], Z[v]-Z[u])*(1+(d&1 ? 0 : -.02)+.55*wild(v, taste))+Math.abs(Y[v]-Y[u])*.5+busy[v]*3; if (mark[v] === stamp && g[v] <= c) continue; mark[v] = stamp; g[v] = c; came[v] = u; push(c+hypot(X[b]-X[v], Z[b]-Z[v]), v); } }
    if (!ok) return null; const ids = []; for (let i = b; i >= 0; i = came[i]) ids.push(i); ids.reverse();
    const out = []; let i = 0; while (i < ids.length-1) { let j = Math.min(ids.length-1, i+4); while (j > i+1 && !nav.line(N[ids[i]], N[ids[j]])) j--; for (let k = i+1; k < j; k++) if (busy[ids[k]]) { j = k; break; } out.push(S.pos(ids[j])); i = j; } return out;
  };
  const f3 = [0, 0, 0]; S.floor = (x, y, z) => { f3[0] = x; f3[1] = y; f3[2] = z; const m = nav.node(f3, 1, 1.4); return m < 0 ? y : nav.y(m); };
  S.level = p => { const m = nav.node(p, 1, 1.4); return m < 0 ? p[1] : nav.y(m); };
  return S;
}
