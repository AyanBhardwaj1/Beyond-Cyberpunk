// Lamp runs: lines through the air that the old lamplighters flew. A pair of light brackets hangs at the start: fly between them and the line lights up ahead, two brackets at a time.
// Three times to beat, shown as wicks over the start. The best try flies along as a pale kite of light.
//   R.list [{ id, name, gates, times, best, wicks }]      R.now null | { run, t, gate, of, split (seconds against the best try), wicks still to be had }   for the interface
import { clamp, smooth } from '../engine/math.js';
import { LINES } from './lines.js';
import { AMBER, CYAN, PALE } from './kit.js';
const RATE = .2, dist = (a, b) => { const x = a[0]-b[0], y = a[1]-b[1], z = a[2]-b[2]; return Math.sqrt(x*x+y*y+z*z); }, NOTE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24], WORDS = ['', 'One wick.', 'Two wicks.', 'Three wicks.'], ROSE = [2.6, .62, .40];
// one bracket of a gate: two bent lines, as x, y and light for each point; and the kite of the best try: points (forward, aside, up) and lines (from, to, width, light at both ends)
const BEND = 9, BRACKET = new Float32Array(2*(BEND+1)*3); [[1, 1.05, 1], [1.10, .72, .55]].forEach(([q, from, m], j) => { for (let i = 0; i <= BEND; i++) { const a = -from+2*from*i/BEND, o = (j*(BEND+1)+i)*3; BRACKET[o] = Math.cos(a)*q; BRACKET[o+1] = Math.sin(a)*q; BRACKET[o+2] = m*Math.min(1, .25+(1-Math.abs(i/BEND*2-1))*1.4); } });
const KITE = [[.95, 0, 0], [-1.15, 0, -.05], [-.55, -2.15, .16], [.38, -1.05, .20], [-.75, -.75, .02], [-.55, 2.15, .16], [.38, 1.05, .20], [-.75, .75, .02]], RIBS = [[0, 1, .07, 1, .4]]; for (const k of [2, 5]) RIBS.push([0, k+1, .035, 1, 1], [k+1, k, .035, 1, .7], [k, k+2, .025, .6, .35], [k+2, 1, .02, .35, .2], [k+1, k+2, .015, .6, .3]);
export function createRuns(X) {
  const { W, H, K } = X, R = { list: [], now: null, near: null }, old = [0, 0, 0], g0 = [0, 0, 0], g1 = [0, 0, 0], g2 = [0, 0, 0], C = { rest: 0, slack: 0, off: 0 }, at = new Float64Array(3), bones = new Float64Array(KITE.length*3), LINE = K.L, DOT = K.D; let track = [], splits = [], next = 0, S = null;      // C: clocks. at: [a moment of the track, light] for the functions below, handed over here and not as an argument (see K.joint)
  for (const l of LINES) {
    const n = l.gates.length, G = l.gates.map((g, i) => { const a = l.gates[Math.max(0, i-1)], b = l.gates[Math.min(n-1, i+1)], q = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], h = Math.hypot(q[0], q[2]) || 1, m = Math.hypot(h, q[1]*.6), yaw = g[5] ?? Math.atan2(q[0], q[2]); return { p: [g[0], g[1], g[2]], r: g[3] ?? 4.5, kind: g[4] === 'l' || g[4] === 'r' ? 'skim' : g[4] ?? '', side: g[4] === 'l' ? -1 : 1, d: g[5] === undefined ? [q[0]/m, q[1]*.6/m, q[2]/m] : [Math.sin(yaw), 0, Math.cos(yaw)], u: [Math.cos(yaw), 0, -Math.sin(yaw)], lit: 0, a: 0, gone: 9 }; });
    const r = { id: l.id, name: l.name, hard: l.hard, gates: G, times: l.times, best: 0, wicks: 0, ghost: null, splits: null, tried: 0, d: 1e9, words: l.words, mark: null, len: G.reduce((s, g, i) => s+(i ? dist(g.p, G[i-1].p) : 0), 0) }; r.mark = X.mark({ id: 'run-'+l.id, kind: 'run', p: G[0].p, name: l.name }); R.list.push(r);
  }
  R.restore = () => { for (const r of R.list) { const s = X.sv.runs[r.id]; r.best = s?.t ?? 0; r.wicks = r.mark.wicks = s?.w ?? 0; r.mark.best = r.best; r.ghost = s?.g ?? null; r.splits = s?.s ?? null; r.mark.known = !!s; r.tried = 0; } if (R.now) stop(''); };
  const wicksFor = (r, t) => t <= r.times[0] ? 3 : t <= r.times[1] ? 2 : 1;

  // did he go through between the last frame and this one?
  function through(g) { const d = g.d, a = (old[0]-g.p[0])*d[0]+(old[1]-g.p[1])*d[1]+(old[2]-g.p[2])*d[2], b = (H.p[0]-g.p[0])*d[0]+(H.p[1]+.9-g.p[1])*d[1]+(H.p[2]-g.p[2])*d[2]; if (a > 0 || b <= 0 || b-a > 6) return false; const k = -a/(b-a), x = old[0]+(H.p[0]-old[0])*k-g.p[0], y = old[1]+(H.p[1]+.9-old[1])*k-g.p[1], z = old[2]+(H.p[2]-old[2])*k-g.p[2], up = g.kind === 'under' ? 1.35 : 1; const v = y*up; return Math.sqrt(x*x+v*v+z*z) <= g.r+.7; }
  function start(r) { if (!X.idle('run')) return; r.tried++; r.mark.known = true; R.now = S = { run: r, t: 0, gate: 1, of: r.gates.length, split: 0, wicks: 3 }; next = 1; track = [Math.round(H.p[0]*10), Math.round(H.p[1]*10), Math.round(H.p[2]*10)]; splits = [0]; C.slack = C.off = 0; for (const g of r.gates) g.gone = 9; hit(r, 0); X.goal(r.name+'.', { secs: r.times[0], state: 'start' }); W.emit('world', { kind: 'run', id: r.id, name: r.name, state: 'start', p: r.gates[0].p }); if (r.tried === 1 && !r.best && r.words?.first) X.say(r.words.first, .5); }
  function hit(r, i) { const g = r.gates[i]; g.gone = 0; const n = NOTE[Math.min(NOTE.length-1, Math.floor(i*NOTE.length/r.gates.length))]; X.sound('bell', { p: g.p, gain: .5, rate: 1.5*Math.pow(2, n/12), ref: 18, wet: .5 }); W.light.flash({ p: g.p, color: g.kind === 'skim' ? [.4, .85, 1] : [1, .62, .26], r: 13, power: 16, life: .35 }); H.gain?.(i ? 6 : 0); }
  function stop(text) { const r = S?.run; R.now = S = null; if (!r) return; X.goal(text, { state: text ? 'failed' : 'done' }); C.rest = 1.2; W.emit('world', { kind: 'run', id: r.id, name: r.name, state: 'lost' }); }
  function finish() {
    const r = S.run, t = Math.round(S.t*100)/100, w = wicksFor(r, t), first = !r.best, better = first || t < r.best, gold = w === 3 && r.wicks < 3; R.now = S = null; C.rest = 2.5; const s = X.sv.runs[r.id] ??= {}; if (better) { track.push(Math.round(H.p[0]*10), Math.round(H.p[1]*10), Math.round(H.p[2]*10)); s.t = r.best = t; s.g = r.ghost = track; s.s = r.splits = splits.map(x => Math.round(x*100)/100); } r.wicks = s.w = Math.max(r.wicks, w); r.mark.wicks = r.wicks; r.mark.best = r.best;
    X.goal(`${r.name}, ${t.toFixed(1)} s. ${WORDS[w]}${better && !first ? ' Your best.' : ''}`, { state: 'done' }); const p = r.gates[r.gates.length-1].p; X.wave(p, 26, 34, [2.2, 1.1, .3]); for (let i = 0; i < w; i++) X.sound('bell', { p, gain: .55, rate: 1.5*Math.pow(2, [0, 4, 7][i]/12), at: .16*i, ref: 20, wet: .6 }); W.combat.slowmo(.5, .35); if (gold) { X.pay(1, 'run'); if (r.words?.gold) X.say(r.words.gold, 1); } X.write(); W.emit('world', { kind: 'run', id: r.id, name: r.name, state: 'done', time: t, best: r.best, wicks: w, first, better });
  }
  R.stop = stop;
  const mark_ = () => { track.push(Math.round(H.p[0]*10), Math.round(H.p[1]*10), Math.round(H.p[2]*10)); };
  function fly(mission) {
    const r = S.run, dt = X.dt; S.t += dt; if (mission || H.hp <= 0) return stop(''); while (track.length/3 < Math.floor(S.t/RATE)+1) mark_();
    const w = S.t <= r.times[0] ? 3 : S.t <= r.times[1] ? 2 : 1; if (w < S.wicks) { S.wicks = w; X.goal(r.name+'.', w === 2 ? { secs: r.times[1]-S.t } : {}); }
    C.slack += dt; C.off = H.grounded ? C.off+dt : 0; const g = r.gates[next]; if (through(g)) { splits.push(S.t); if (r.splits?.[next]) S.split = S.t-r.splits[next]; hit(r, next); next++; S.gate = next; C.slack = 0; if (next >= r.gates.length) finish(); } else if (C.slack > 11 || C.off > 2.2 || dist(H.p, g.p) > 150) stop('The line has gone out.');
  }
  const far = r => { r.d = dist(r.gates[0].p, H.p); };
  function age(r) { const G = r.gates, dt = X.dt; for (let i = 0; i < G.length; i++) if (G[i].gone < 9) G[i].gone += dt; }
  R.update = () => {
    const mission = X.mission(), L = R.list; for (let i = 0; i < L.length; i++) age(L[i]); if (C.rest > 0) C.rest -= X.dt;
    if (S) fly(mission);
    else { let near = L[0]; for (let i = 0; i < L.length; i++) { far(L[i]); if (L[i].d < near.d) near = L[i]; } R.near = near; R.nd = near.d; if (C.rest <= 0 && X.idle('run')) { if (near.d < 14 && !H.grounded && through(near.gates[0])) start(near); if (near.d < 60) near.mark.known = true; } }
    keep();
  };
  const keep = () => { old[0] = H.p[0]; old[1] = H.p[1]+.9; old[2] = H.p[2]; };

  // ---- drawing. A gate is two bent brackets with a gap over and under, so it is an opening and not a hoop. They swing aside as he goes through
  function gate(g, big, c = g.kind === 'skim' ? CYAN : AMBER) {      // g.a: its light
    const gone = g.gone, o = gone < 1 ? smooth(0, .7, gone) : 0, k = g.a*(1-o)+(gone < .5 ? (1-gone*2)*2.2 : 0); if (k < .01) return; const r = g.r*(1+big*.12), tall = g.kind === 'under' ? r*.62 : r, U = g.u, ux = U[0], uz = U[2], x = g.p[0], y = g.p[1], z = g.p[2], B = BRACKET, c0 = c[0], c1 = c[1], c2 = c[2];
    for (let s = -1; s < 2; s += 2) {
      if (g.kind === 'skim' && s === -(g.side || 1)) continue; const sh = o*r*1.1*s;
      for (let j = 0; j < 2; j++) for (let n = 0; n < BEND; n++) { const q = (j*(BEND+1)+n)*3, a = s*B[q]*r+sh, b = s*B[q+3]*r+sh, i = K.room(); LINE[i] = x+ux*a; LINE[i+1] = y+B[q+1]*tall; LINE[i+2] = z+uz*a; LINE[i+3] = j ? .028 : .085; LINE[i+4] = x+ux*b; LINE[i+5] = y+B[q+4]*tall; LINE[i+6] = z+uz*b; LINE[i+7] = k*B[q+5]; LINE[i+8] = c0; LINE[i+9] = c1; LINE[i+10] = c2; LINE[i+11] = k*B[q+2]; }
      const a = s*r*.80+sh, b = s*r*.97+sh; { const i_ = K.room(); LINE[i_] = x+ux*a; LINE[i_+1] = y; LINE[i_+2] = z+uz*a; LINE[i_+3] = .05; LINE[i_+4] = x+ux*b; LINE[i_+5] = y; LINE[i_+6] = z+uz*b; LINE[i_+7] = k; LINE[i_+8] = c[0]; LINE[i_+9] = c[1]; LINE[i_+10] = c[2]; LINE[i_+11] = k*.2; }
    }
  }
  // where the track G was at the moment at[0]
  function where(G, o) { const n = G.length/3; if (n < 2) { o[0] = G[0]/10; o[1] = G[1]/10; o[2] = G[2]/10; return; } const f = Math.min(n-1, Math.max(0, at[0]/RATE)), i = Math.min(n-2, Math.floor(f)), t = f-i, t2 = t*t, t3 = t2*t, p = Math.max(0, i-1)*3, q = i*3, d = Math.min(n-1, i+2)*3; for (let j = 0; j < 3; j++) { const a = G[p+j], b = G[q+j], c = G[q+3+j], e = G[d+j]; o[j] = .05*((2*b)+(-a+c)*t+(2*a-5*b+4*c-e)*t2+(-a+3*b-3*c+e)*t3); } }
  R.where = (G, t, o) => { at[0] = t; where(G, o); };
  function ghost(r) {
    const G = r.ghost, t = S.t; if (!G || t > r.best) return; at[0] = t; where(G, g0); at[0] = Math.max(0, t-.12); where(G, g1); at[0] = Math.min(r.best, t+.25); where(G, g2); const x = g2[0]-g1[0], y = g2[1]-g1[1], z = g2[2]-g1[2], l = Math.sqrt(x*x+z*z) || 1, m = Math.sqrt(l*l+y*y), fx = x/m, fy = y/m, fz = z/m, near = smooth(2.5, 9, dist(g0, W.cam.p)), a = .30+.70*near; at[0] = Math.max(0, t-.5); where(G, g2); const hx = g0[0]-g2[0], hz = g0[2]-g2[2], turn = (hx*z-hz*x)/(l*(Math.sqrt(hx*hx+hz*hz) || 1)), b = clamp(-turn*3, -1, 1), ux = z/l*Math.cos(b), uy = -Math.sin(b), uz = -x/l*Math.cos(b), cx = g0[0], cy = g0[1]+.9, cz = g0[2];
    for (let i = 0; i < KITE.length; i++) { const q = KITE[i], o = i*3; bones[o] = cx+fx*q[0]+ux*q[1]; bones[o+1] = cy+fy*q[0]+uy*q[1]+q[2]; bones[o+2] = cz+fz*q[0]+uz*q[1]; } for (let i = 0; i < RIBS.length; i++) { const q = RIBS[i], u = q[0]*3, v = q[1]*3; { const i_ = K.room(); LINE[i_] = bones[u]; LINE[i_+1] = bones[u+1]; LINE[i_+2] = bones[u+2]; LINE[i_+3] = q[2]; LINE[i_+4] = bones[v]; LINE[i_+5] = bones[v+1]; LINE[i_+6] = bones[v+2]; LINE[i_+7] = a*q[4]; LINE[i_+8] = PALE[0]; LINE[i_+9] = PALE[1]; LINE[i_+10] = PALE[2]; LINE[i_+11] = a*q[3]; } }
    at[0] = t; where(G, g1); for (let i = 1; i <= 9; i++) { at[0] = Math.max(0, t-i*.12); where(G, g2); { const i_ = K.room(); LINE[i_] = g1[0]; LINE[i_+1] = g1[1]+.9; LINE[i_+2] = g1[2]; LINE[i_+3] = .045; LINE[i_+4] = g2[0]; LINE[i_+5] = g2[1]+.9; LINE[i_+6] = g2[2]; LINE[i_+7] = a*.34*(1-i/9); LINE[i_+8] = CYAN[0]; LINE[i_+9] = CYAN[1]; LINE[i_+10] = CYAN[2]; LINE[i_+11] = a*.34*(1-(i-1)/9); } g1[0] = g2[0]; g1[1] = g2[1]; g1[2] = g2[2]; } { const i_ = K.dot(), a_ = a*.16; DOT[i_] = cx; DOT[i_+1] = cy; DOT[i_+2] = cz; DOT[i_+3] = 1.5; DOT[i_+4] = PALE[0]*a_; DOT[i_+5] = PALE[1]*a_; DOT[i_+6] = PALE[2]*a_; DOT[i_+7] = 0; }
  }
  function line() { const r = S.run, G = r.gates, e = Math.min(G.length, next+3); for (let i = Math.max(0, next-1); i < e; i++) { const g = G[i], k = i < next ? 0 : i === next ? 1.05+.25*Math.sin(W.time*7) : i === next+1 ? .42 : .16; g.lit += (k-g.lit)*(1-Math.exp(-9*W.dt)); g.a = g.lit; gate(g, 0); } const g = G[next]; if (g) { { const i_ = K.dot(), c_ = g.kind === 'skim' ? CYAN : AMBER; DOT[i_] = g.p[0]; DOT[i_+1] = g.p[1]; DOT[i_+2] = g.p[2]; DOT[i_+3] = .55; DOT[i_+4] = c_[0]*.5; DOT[i_+5] = c_[1]*.5; DOT[i_+6] = c_[2]*.5; DOT[i_+7] = 0; } const q = G[next+1]; if (q) { at[1] = .20; thread(g.p, q.p); } } ghost(r); }
  function start_(r) { const G = r.gates, last = G[G.length-1]; if (last.gone < 1) { last.a = 0; gate(last, 0); } if (r.d > 260) return; const g = G[0], k = smooth(260, 170, r.d); g.a = k*(.62+.20*Math.sin(W.time*1.7+r.len)); gate(g, 1, r.hard > 2 ? ROSE : undefined); at[1] = k; wicks(r, g); if (r.d < 70) { const n = smooth(70, 30, r.d); G[1].a = .16*n; gate(G[1], 0); at[1] = .22*n; thread(g.p, G[1].p); } }
  R.glow = () => {
    if (S) return line(); const L = R.list; if (X.mission()) { for (const r of L) if (r.d < 200) for (const g of r.gates) if (g.gone < 1) { g.a = 0; gate(g, 0); } return; }
    for (let i = 0; i < L.length; i++) start_(L[i]);
  };
  // a dotted thread from one gate to the next, moving the way to go. at[1]: its light, here and below
  function thread(a, b) { const k = at[1], x = a[0], y = a[1], z = a[2], u = b[0]-x, v = b[1]-y, w = b[2]-z, l = Math.sqrt(u*u+v*v+w*w), n = Math.min(22, Math.floor(l/2.6)), s = (W.time*1.6)%1; for (let i = 0; i < n; i++) { const t = (i+s)/n, e = Math.min(1, (t+.9/l)), f = Math.sin(t*3.14159); { const i_ = K.room(); LINE[i_] = x+u*t; LINE[i_+1] = y+v*t; LINE[i_+2] = z+w*t; LINE[i_+3] = .03; LINE[i_+4] = x+u*e; LINE[i_+5] = y+v*e; LINE[i_+6] = z+w*e; LINE[i_+7] = k*f; LINE[i_+8] = AMBER[0]; LINE[i_+9] = AMBER[1]; LINE[i_+10] = AMBER[2]; LINE[i_+11] = k*f; } } }
  // three wicks over the start: the ones he has are lit
  function wicks(r, g) { const k = at[1]; for (let i = 0; i < 3; i++) { const x = (i-1)*.95, y = g.r*1.32-Math.abs(i-1)*.16, on = i < r.wicks, px = g.p[0]+g.u[0]*x, py = g.p[1]+y, pz = g.p[2]+g.u[2]*x, a = k*(on ? 1 : .22); { const i_ = K.room(), c_ = on ? AMBER : PALE; LINE[i_] = px; LINE[i_+1] = py-.34; LINE[i_+2] = pz; LINE[i_+3] = .05; LINE[i_+4] = px; LINE[i_+5] = py-.08; LINE[i_+6] = pz; LINE[i_+7] = a; LINE[i_+8] = c_[0]; LINE[i_+9] = c_[1]; LINE[i_+10] = c_[2]; LINE[i_+11] = a; } if (on) { const i_ = K.dot(), a_ = k*.9; DOT[i_] = px; DOT[i_+1] = py+.10; DOT[i_+2] = pz; DOT[i_+3] = .62+.05*Math.sin(W.time*9+i*2); DOT[i_+4] = AMBER[0]*a_; DOT[i_+5] = AMBER[1]*a_; DOT[i_+6] = AMBER[2]*a_; DOT[i_+7] = 0; } } }
  return R;
}
