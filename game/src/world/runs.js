// Lamp runs: lines through the air that the old lamplighters flew. A pair of light brackets hangs at the start: fly between them and the line lights up ahead, two brackets at a time.
// Three times to beat, shown as wicks over the start. The best try flies along as a pale kite of light.
//   R.list [{ id, name, gates, times, best, wicks }]      R.now null | { run, t, gate, of, split (seconds against the best try), wicks still to be had }   for the interface
import { clamp, damp, smooth } from '../engine/math.js';
import { LINES } from './lines.js';
import { AMBER, CYAN, PALE } from './kit.js';
const RATE = .2, dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]), NOTE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24], WORDS = ['', 'One wick.', 'Two wicks.', 'Three wicks.'], ROSE = [2.6, .62, .40];
export function createRuns(X) {
  const { W, H, K } = X, R = { list: [], now: null, near: null }, old = [0, 0, 0], g0 = [0, 0, 0], g1 = [0, 0, 0], g2 = [0, 0, 0]; let last = null, rest = 0, track = [], splits = [], next = 0, slack = 0, off = 0, flash = [], S = null, idleT = 0;
  for (const l of LINES) {
    const n = l.gates.length, G = l.gates.map((g, i) => { const a = l.gates[Math.max(0, i-1)], b = l.gates[Math.min(n-1, i+1)], q = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], h = Math.hypot(q[0], q[2]) || 1, m = Math.hypot(h, q[1]*.6), yaw = g[5] ?? Math.atan2(q[0], q[2]); return { p: [g[0], g[1], g[2]], r: g[3] ?? 4.5, kind: g[4] === 'l' || g[4] === 'r' ? 'skim' : g[4] ?? '', side: g[4] === 'l' ? -1 : 1, d: g[5] === undefined ? [q[0]/m, q[1]*.6/m, q[2]/m] : [Math.sin(yaw), 0, Math.cos(yaw)], u: [Math.cos(yaw), 0, -Math.sin(yaw)], lit: 0, gone: 9 }; });
    const r = { id: l.id, name: l.name, hard: l.hard, gates: G, times: l.times, best: 0, wicks: 0, ghost: null, splits: null, tried: 0, d: 1e9, words: l.words, len: G.reduce((s, g, i) => s+(i ? dist(g.p, G[i-1].p) : 0), 0) }; r.mark = { id: 'run-'+l.id, kind: 'run', p: G[0].p, name: l.name, state: 'open', wicks: 0, best: 0, known: false }; X.marks.push(r.mark); R.list.push(r);
  }
  R.restore = () => { for (const r of R.list) { const s = X.sv.runs[r.id]; r.best = s?.t ?? 0; r.wicks = r.mark.wicks = s?.w ?? 0; r.mark.best = r.best; r.ghost = s?.g ?? null; r.splits = s?.s ?? null; r.mark.known ||= !!s; } if (R.now) stop(''); };
  const wicksFor = (r, t) => t <= r.times[0] ? 3 : t <= r.times[1] ? 2 : 1;

  // did he go through between the last frame and this one?
  function through(g) { const d = g.d, a = (old[0]-g.p[0])*d[0]+(old[1]-g.p[1])*d[1]+(old[2]-g.p[2])*d[2], b = (H.p[0]-g.p[0])*d[0]+(H.p[1]+.9-g.p[1])*d[1]+(H.p[2]-g.p[2])*d[2]; if (a > 0 || b <= 0 || b-a > 6) return false; const k = -a/(b-a), x = old[0]+(H.p[0]-old[0])*k-g.p[0], y = old[1]+(H.p[1]+.9-old[1])*k-g.p[1], z = old[2]+(H.p[2]-old[2])*k-g.p[2], up = g.kind === 'under' ? 1.35 : 1; return Math.hypot(x, y*up, z) <= g.r+.7; }
  function start(r) { if (!X.idle('run')) return; r.tried++; r.mark.known = true; R.now = S = { run: r, t: 0, gate: 1, of: r.gates.length, split: 0, wicks: 3 }; next = 1; track = [Math.round(H.p[0]*10), Math.round(H.p[1]*10), Math.round(H.p[2]*10)]; splits = [0]; slack = off = 0; for (const g of r.gates) g.gone = 9; hit(r, 0); X.goal(r.name+'.', { secs: r.times[0], state: 'start' }); W.emit('world', { kind: 'run', id: r.id, name: r.name, state: 'start', p: r.gates[0].p }); if (r.tried === 1 && !r.best && r.words?.first) X.say(r.words.first, .5); }
  function hit(r, i) { const g = r.gates[i]; g.gone = 0; const n = NOTE[Math.min(NOTE.length-1, Math.floor(i*NOTE.length/r.gates.length))]; X.sound('bell', { p: g.p, gain: .5, rate: 1.5*Math.pow(2, n/12), ref: 18, wet: .5 }); W.light.flash({ p: g.p, color: g.kind === 'skim' ? [.4, .85, 1] : [1, .62, .26], r: 13, power: 16, life: .35 }); H.gain?.(i ? 6 : 0); }
  function stop(text) { const r = S?.run; R.now = S = null; if (!r) return; X.goal(text, { state: text ? 'failed' : 'done' }); rest = 1.2; W.emit('world', { kind: 'run', id: r.id, name: r.name, state: 'lost' }); }
  function finish() {
    const r = S.run, t = Math.round(S.t*100)/100, w = wicksFor(r, t), first = !r.best, better = first || t < r.best, gold = w === 3 && r.wicks < 3; R.now = S = null; rest = 2.5; const s = X.sv.runs[r.id] ??= {}; if (better) { track.push(Math.round(H.p[0]*10), Math.round(H.p[1]*10), Math.round(H.p[2]*10)); s.t = r.best = t; s.g = r.ghost = track; s.s = r.splits = splits.map(x => Math.round(x*100)/100); } r.wicks = s.w = Math.max(r.wicks, w); r.mark.wicks = r.wicks; r.mark.best = r.best;
    X.goal(`${r.name}, ${t.toFixed(1)} s. ${WORDS[w]}${better && !first ? ' Your best.' : ''}`, { state: 'done' }); const p = r.gates[r.gates.length-1].p; X.wave(p, 26, 34, [2.2, 1.1, .3]); for (let i = 0; i < w; i++) X.sound('bell', { p, gain: .55, rate: 1.5*Math.pow(2, [0, 4, 7][i]/12), at: .16*i, ref: 20, wet: .6 }); W.combat.slowmo(.5, .35); if (gold) { X.pay(1, 'run'); if (r.words?.gold) X.say(r.words.gold, 1); } X.write(); W.emit('world', { kind: 'run', id: r.id, name: r.name, state: 'done', time: t, best: r.best, wicks: w, first, better });
  }
  R.stop = stop;
  R.update = dt => {
    const mission = X.mission(); for (const r of R.list) for (const g of r.gates) if (g.gone < 9) g.gone += dt; if (rest > 0) rest -= dt;
    if (S) {
      const r = S.run; S.t += dt; if (mission || H.hp <= 0) { stop(''); keep(); return; } while (track.length/3 < Math.floor(S.t/RATE)+1) track.push(Math.round(H.p[0]*10), Math.round(H.p[1]*10), Math.round(H.p[2]*10));
      const w = wicksFor(r, S.t); if (w < S.wicks) { S.wicks = w; X.goal(r.name+'.', w === 2 ? { secs: r.times[1]-S.t } : {}); }
      slack += dt; off = H.grounded ? off+dt : 0; const g = r.gates[next]; if (through(g)) { splits.push(S.t); if (r.splits?.[next]) S.split = S.t-r.splits[next]; hit(r, next); next++; S.gate = next; slack = 0; if (next >= r.gates.length) { finish(); keep(); return; } } else if (slack > 11 || off > 2.2 || dist(H.p, g.p) > 150) { stop('The line has gone out.'); }
    } else if (!mission && rest <= 0 && !X.busy) {
      let near = null, nd = 1e9; for (const r of R.list) { r.d = dist(r.gates[0].p, H.p); if (r.d < nd) { nd = r.d; near = r; } } R.near = near; R.nd = nd; if (near && nd < 14 && !H.grounded && through(near.gates[0])) start(near); if (nd < 60) near.mark.known = true;
    } else for (const r of R.list) r.d = dist(r.gates[0].p, H.p);
    keep(); idleT += dt;
  };
  const keep = () => { old[0] = H.p[0]; old[1] = H.p[1]+.9; old[2] = H.p[2]; };

  // ---- drawing. A gate is two bent brackets with a gap over and under, so it is an opening and not a hoop. They swing aside as he goes through
  function gate(g, a, big = 0, c = g.kind === 'skim' ? CYAN : AMBER) {
    const o = g.gone < 1 ? smooth(0, .7, g.gone) : 0, k = a*(1-o)+(g.gone < .5 ? (1-g.gone*2)*2.2 : 0); if (k < .01) return; const N = 9, r = g.r*(1+big*.12), flatten = g.kind === 'under' ? .62 : 1, U = g.u;
    for (const s of [-1, 1]) { if (g.kind === 'skim' && s === -(g.side ?? 1)) continue; const sh = o*r*1.1*s; for (const [q, w, from, m] of [[1, .085, 1.05, 1], [1.10, .028, .72, .55]]) { let px = 0, py = 0; for (let i = 0; i <= N; i++) { const an = -from+2*from*i/N, x = s*Math.cos(an)*r*q+sh, y = Math.sin(an)*r*q*flatten; if (i) { const e0 = Math.min(1, .25+(1-Math.abs((i-1)/N*2-1))*1.4), e1 = Math.min(1, .25+(1-Math.abs(i/N*2-1))*1.4); K.seg(g.p[0]+U[0]*px, g.p[1]+py, g.p[2]+U[2]*px, g.p[0]+U[0]*x, g.p[1]+y, g.p[2]+U[2]*x, w, c, k*m*e0, k*m*e1); } px = x; py = y; } }
      const x0 = s*r*.80+sh, x1 = s*r*.97+sh; K.seg(g.p[0]+U[0]*x0, g.p[1], g.p[2]+U[2]*x0, g.p[0]+U[0]*x1, g.p[1], g.p[2]+U[2]*x1, .05, c, k*.2, k); }
  }
  const bend = (a, b, c, d, t) => { const t2 = t*t, t3 = t2*t; return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3); };
  function where(G, t, o) { const n = G.length/3, f = clamp(t/RATE, 0, n-1), i = Math.min(n-2, Math.floor(f)), k = f-i, a = Math.max(0, i-1), d = Math.min(n-1, i+2); if (n < 2) { o[0] = G[0]/10; o[1] = G[1]/10; o[2] = G[2]/10; return; } for (let j = 0; j < 3; j++) o[j] = bend(G[a*3+j], G[i*3+j], G[i*3+3+j], G[d*3+j], k)/10; }
  R.where = where;
  function ghost(r, t) {
    const G = r.ghost; if (!G || t > r.best) return; where(G, t, g0); where(G, Math.max(0, t-.12), g1); where(G, Math.min(r.best, t+.25), g2); const x = g2[0]-g1[0], y = g2[1]-g1[1], z = g2[2]-g1[2], l = Math.hypot(x, z) || 1, m = Math.hypot(l, y), fx = x/m, fy = y/m, fz = z/m, near = smooth(2.5, 9, dist(g0, W.cam.p)), a = .30+.70*near; where(G, Math.max(0, t-.5), g2); const hx = g0[0]-g2[0], hz = g0[2]-g2[2], turn = (hx*z-hz*x)/(l*(Math.hypot(hx, hz) || 1)), b = clamp(-turn*3, -1, 1), ux = z/l*Math.cos(b), uy = -Math.sin(b), uz = -x/l*Math.cos(b), cx = g0[0], cy = g0[1]+.9, cz = g0[2];
    const P = (f, s, h) => [cx+fx*f+ux*s, cy+fy*f+uy*s+h, cz+fz*f+uz*s]; const nose = P(.95, 0, 0), tail = P(-1.15, 0, -.05); K.seg(...nose, ...tail, .07, PALE, a, a*.4); for (const s of [-1, 1]) { const tip = P(-.55, s*2.15, .16), elbow = P(.38, s*1.05, .20), back = P(-.75, s*.75, .02); K.seg(...nose, ...elbow, .035, PALE, a, a); K.seg(...elbow, ...tip, .035, PALE, a, a*.7); K.seg(...tip, ...back, .025, PALE, a*.6, a*.35); K.seg(...back, ...tail, .02, PALE, a*.35, a*.2); K.seg(...elbow, ...back, .015, PALE, a*.6, a*.3); }
    where(G, t, g1); for (let i = 1; i <= 9; i++) { where(G, Math.max(0, t-i*.12), g2); K.seg(g1[0], g1[1]+.9, g1[2], g2[0], g2[1]+.9, g2[2], .045, CYAN, a*.34*(1-(i-1)/9), a*.34*(1-i/9)); g1[0] = g2[0]; g1[1] = g2[1]; g1[2] = g2[2]; } K.spot(cx, cy, cz, 1.5, PALE, a*.16);
  }
  R.glow = () => {
    if (S) { const r = S.run; for (let i = Math.max(0, next-1); i < Math.min(r.gates.length, next+3); i++) { const g = r.gates[i], k = i < next ? 0 : i === next ? 1.05+.25*Math.sin(W.time*7) : i === next+1 ? .42 : .16; g.lit = damp(g.lit, k, 9, W.dt); gate(g, g.lit); } const g = r.gates[next], p = r.gates[next-1]?.p; if (g) { K.spot(g.p[0], g.p[1], g.p[2], .55, g.kind === 'skim' ? CYAN : AMBER, .5); const q = r.gates[next+1]; if (q) thread(g.p, q.p, .20); } ghost(r, S.t); return; }
    if (X.mission()) { for (const r of R.list) if (r.d < 200) for (const g of r.gates) if (g.gone < 1) gate(g, 0); return; }
    for (const r of R.list) { const last = r.gates[r.gates.length-1]; if (last.gone < 1) gate(last, 0); if (r.d > 260) continue; const g = r.gates[0], far = smooth(260, 170, r.d), b = .62+.20*Math.sin(W.time*1.7+r.len); gate(g, far*b, 1, r.hard > 2 ? ROSE : undefined); wicks(r, g, far); if (r.d < 70) { const k = smooth(70, 30, r.d); gate(r.gates[1], .16*k); thread(g.p, r.gates[1].p, .22*k); } }
  };
  // a dotted thread from one gate to the next, moving the way to go
  function thread(a, b, k) { const l = dist(a, b), n = Math.min(22, Math.floor(l/2.6)), s = (W.time*1.6)%1; for (let i = 0; i < n; i++) { const t = (i+s)/n, e = Math.min(1, (t+.9/l)), f = Math.sin(t*3.14159); K.seg(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t, a[0]+(b[0]-a[0])*e, a[1]+(b[1]-a[1])*e, a[2]+(b[2]-a[2])*e, .03, AMBER, k*f, k*f); } }
  // three wicks over the start: the ones he has are lit
  function wicks(r, g, k) { for (let i = 0; i < 3; i++) { const x = (i-1)*.95, y = g.r*1.32-Math.abs(i-1)*.16, on = i < r.wicks, px = g.p[0]+g.u[0]*x, py = g.p[1]+y, pz = g.p[2]+g.u[2]*x; K.seg(px, py-.34, pz, px, py-.08, pz, .05, on ? AMBER : PALE, k*(on ? 1 : .22), k*(on ? 1 : .22)); if (on) K.spot(px, py+.10, pz, .62+.05*Math.sin(W.time*9+i*2), AMBER, k*.9); } }
  return R;
}
