// The end of the city. The paving goes on to 236 m on every side; there a low sea wall runs round the whole ward, with open water behind it. High up, where the two roads and the train's beam
// leave for the rest of Halcyon Reach, a frame with bars of light stands across: cars and trains pass, he does not.
//   W.city.reach  [x0, z0, x1, z1]     how far he may go, on foot and in the air. W.city.bounds stays what it was: the district of the map, the rain and the enemies' paths
//   L.gates [{ p, yaw }]
//   L.people()    places for people, worked out at the first call and kept: { spots, walks }
//                 spots [[x, y, z, yaw, 1 under a lamp]]   about every 8 m, half a metre in front of the bench at the wall's foot, looking out over the water. Only where somebody can stand
//                 walks [[x0, y, z0, x1, z1]]              level runs 4 m in from the edge, 15 to 60 m long, free over 1.6 m
// Costs at most four draw calls for the wall and one for a gate, nothing of it from more than 80 m away. Only the lamps are seen from farther, as points in the one call for all round lights.
const E = 236;
// pieces of the wall, each one mesh. side: 0 west, 1 east, 2 south, 3 north; then stretches [from, to along the side, height of the paving]. Between them the two canals leave the ward
const RUNS = [0, 1].flatMap(s => [[s, [-236, -110, 0], [-88, -50, 0]], [s, [-50, 70, 7]], [s, [70, 153, 14]], [s, [153, 236, 14]]]).concat([[2, [-236, -124, 0]], [2, [-124, -13, 0]], [2, [13, 124, 0]], [2, [124, 236, 0]], [3, [-236, -118, 14]], [3, [-118, 0, 14]], [3, [0, 118, 14]], [3, [118, 236, 14]]]);
const SHARED = new Set(['0 -236', '1 -236', '0 153', '1 153', '2 -236', '2 -124', '2 124', '3 -118', '3 0', '3 118']), FAR = 80, SEEN = 170, BAY = 12, WALL = 1.06, AMBER = [2.6, 1.15, .28], PALE = [1.5, 1.2, .75];
// where the high ways leave: place, along x or z, floor, half width of the opening. In the west Lantern Way runs into the foot of a house, so the frame is the mouth of a tunnel there
const GATES = [[-233, -99, 0, 44, 5.55], [233, -50, 0, 44, 5.55], [-228.05, 68, 0, 42, 5.55], [233, 68, 0, 42, 5.55], [-77, -233, 1, 62, 2.6], [-233, 8, 0, 62, 2.6]];
export function createRim(X) {
  const { W, K } = X, solid = W.city.solid, D = K.D, LN = K.L, items = [], spots = [], L = { items, walls: [], gates: [], lamps: 0, drawn: 0 };
  W.city.reach = [-E, -E, E, E];
  // along the side t, inwards from the edge u: to the world
  const at = (s, t, u, y) => s === 0 ? [-E+u, y, t] : s === 1 ? [E-u, y, t] : s === 2 ? [t, y, -E+u] : [t, y, E-u], box = (s, t, u, y, ht, hu, hy, kind) => solid.add({ c: at(s, t, u, y), h: s < 2 ? [hu, hy, ht] : [ht, hy, hu], yaw: 0, kind, block: -1 });
  for (const [s, ...parts] of RUNS) for (const [a, b, y] of parts) { const mid = (a+b)/2, half = (b-a)/2; box(s, mid, .5, y+WALL/2, half, .32, WALL/2, 'ledge'); box(s, mid, 1.12, y+.21, half, .30, .21, 'ledge'); }
  for (const s of [0, 1, 2, 3]) box(s, 0, -40, -6.3, 320, 40, 1.7, 'water');
  for (const [s, ...parts] of RUNS) {
    const a0 = parts[0][0], b0 = parts[parts.length-1][1], y0 = parts[0][2], o = at(s, (a0+b0)/2, 0, y0);
    const mesh = K.mesh(S => { for (const [a, b, y] of parts) {
      const mid = (a+b)/2, n = Math.max(1, Math.round((b-a)/BAY)), d = (b-a)/n, low = -6-y, P = (t, u, h) => { const q = at(s, t, u, y+h); return [q[0]-o[0], q[1]-o[1], q[2]-o[2]]; }, put = (t, u, h, ht, hu, hh, cut = 0) => { const q = P(t, u, h); S.box(q[0], q[1], q[2], s < 2 ? hu : ht, hh, s < 2 ? ht : hu, { cut }); };
      S.mat('stone'); S.face([P(a, 0, low), P(b, 0, low), P(b, 0, 0), P(a, 0, 0)], [.35, .35, .8, .8]); put(mid, .5, WALL/2-.02, (b-a)/2, .30, WALL/2-.04); put(mid, 1.12, .19, (b-a)/2, .28, .19);      // the quay below, the wall, the bench at its foot
      S.mat('steel'); put(mid, .5, WALL-.02, (b-a)/2, .36, .03); S.mat('wood'); put(mid, 1.12, .40, (b-a)/2, .30, .025); put(mid, -.10, low+2.6, (b-a)/2, .10, .16);
      for (let i = 0; i <= n; i++) { const t = a+i*d, end = i === 0 || i === n; if (i === 0 && SHARED.has(s+' '+a)) continue;                                                                       // the neighbour has it
        const h = end ? 1.15 : .74, w = end ? .52 : .40, q = Math.max(a+w, Math.min(b-w, t)); S.mat('stone'); put(q, .52, h, w, .42, h, end ? .06 : 0); S.mat('dark'); put(q, .52, h*2+.04, w+.05, .47, .045);
        if (end || i%2) { S.mat('warm'); put(q, .52+.43, h*2-.20, w*.62, .012, .045); spots.push(...at(s, q, 1.05, y+h*2-.2)); } } } });
    const it = K.item(mesh, o, 0, { reach: 1e3, mood: 1, focus: at(s, (a0+b0)/2, 6, y0+1.5) }); items.push(it); L.walls.push({ it, s, a: a0, b: b0, y: y0 });
  }
  for (const [x, z, along, y, hw] of GATES) {
    const w = hw+.35, tall = hw > 4 ? 5.4 : 4.6, yaw = along ? 0 : Math.PI/2, low = hw > 4 ? 0 : -.9; solid.add({ c: [x, y+tall/2, z], h: along ? [w, tall/2, .14] : [.14, tall/2, w], yaw: 0, kind: 'rail', block: -1 });      // a rail: nothing to run up
    const mesh = K.mesh(S => { S.mat('dark'); for (const e of [-1, 1]) { S.box(e*w, (tall+low)/2, 0, .20, (tall-low)/2, .30, { cut: .1 }); S.mat('steel'); S.box(e*(w-.21), tall/2, 0, .02, tall/2-.3, .12, { cut: 0 }); S.mat('dark'); } S.box(0, tall, 0, w+.20, .16, .34, { cut: .1 }); if (hw < 4) S.box(0, low, 0, w+.2, .10, .30, { cut: .1 }); S.mat('signal'); for (const f of [-1, 1]) for (let i = 0; i < 3; i++) S.box((i-1)*hw*.32, tall, f*.345, hw*.11, .07, .012, { cut: 0 }); });
    const it = K.item(mesh, [x, y, z], yaw, { reach: FAR, mood: 1, focus: [x, y+2.5, z] }); items.push(it); L.gates.push({ it, p: [x, y, z], along, hw, tall });
  }
  L.lamps = spots.length/3; const lamp = Float64Array.from(spots);
  // a piece is drawn when the nearest place on it is within 80 m, however long it is. That is never more than four pieces and one gate
  L.draw = vp => { const e = W.cam.p; L.drawn = 0; if (Math.max(Math.abs(e[0]), Math.abs(e[2])) < E-FAR) return;
    for (let i = 0; i < L.walls.length; i++) { const w = L.walls[i], s = w.s, t = s < 2 ? e[2] : e[0], u = s === 0 ? e[0]+E : s === 1 ? E-e[0] : s === 2 ? e[2]+E : E-e[2], dt = t < w.a ? w.a-t : t > w.b ? t-w.b : 0, dy = e[1]-w.y; if (dt*dt+u*u+dy*dy < FAR*FAR && K.solid(vp, w.it)) L.drawn++; }
    for (let i = 0; i < L.gates.length; i++) if (K.solid(vp, L.gates[i].it)) L.drawn++; };
  // the lamps are points of light and can be seen from far: a string of them shows where the city ends. A point far away keeps a few pixels
  L.glow = () => { const e = W.cam.p; if (Math.max(Math.abs(e[0]), Math.abs(e[2])) < E-SEEN) return;
    const day = W.light?.day?.glow ?? 1, on = day/(.4+.6*day); if (on > .03) for (let i = 0; i < lamp.length; i += 3) { const x = lamp[i]-e[0], y = lamp[i+1]-e[1], z = lamp[i+2]-e[2], q = x*x+y*y+z*z; if (q > SEEN*SEEN) continue; const far = Math.sqrt(q), a = .42*on*(1-far/SEEN), o = K.dot(); D[o] = lamp[i]; D[o+1] = lamp[i+1]; D[o+2] = lamp[i+2]; D[o+3] = .75+far*.010; D[o+4] = AMBER[0]*a; D[o+5] = AMBER[1]*a; D[o+6] = AMBER[2]*a; D[o+7] = 0; }
    for (let g = 0; g < L.gates.length; g++) { const G = L.gates[g], p = G.p, x = p[0]-e[0], y = p[1]-e[1], z = p[2]-e[2]; if (x*x+y*y+z*z > FAR*FAR) continue; const n = 7; for (let i = 0; i < n; i++) { const o = K.room(), h = p[1]+.45+i*(G.tall-.9)/(n-1), k = .75+.25*Math.sin(W.time*1.6-i*.8), hx = G.along ? G.hw : 0, hz = G.along ? 0 : G.hw; LN[o] = p[0]-hx; LN[o+1] = h; LN[o+2] = p[2]-hz; LN[o+3] = .035; LN[o+4] = p[0]+hx; LN[o+5] = h; LN[o+6] = p[2]+hz; LN[o+7] = k; LN[o+8] = PALE[0]; LN[o+9] = PALE[1]; LN[o+10] = PALE[2]; LN[o+11] = k; } } };
  // free: is there paving at this height, and nothing solid between ankle and crown within r along the wall and across it
  let people = null; const LOOK = [-Math.PI/2, Math.PI/2, Math.PI, 0], free = (s, t, u, y, r) => { const [x, , z] = at(s, t, u, y), g = solid.ground(x, y+.6, z, 1.2); if (!g || Math.abs(g.p[1]-y) > .08 || g.box.kind === 'water') return false; let ok = true; solid.near(x, z, r+.5, b => { if (!ok || b.off || b.kind === 'water' || b.c[1]+b.h[1] < y+.12 || b.c[1]-b.h[1] > y+1.9) return; const dx = x-b.c[0], dz = z-b.c[2], lx = Math.abs(dx*b.cos-dz*b.sin)-b.h[0], lz = Math.abs(dx*b.sin+dz*b.cos)-b.h[2]; if (lx < r && lz < r) ok = false; }); return ok; };
  L.people = () => { if (people) return people; const spots = [], walks = [], cut = v => Math.round(v*100)/100;
    for (const [s, ...parts] of RUNS) for (const [a, b, y] of parts) { const n = Math.max(1, Math.round((b-a)/BAY)), d = (b-a)/n;
      for (let t = a+4; t < b-1.5; t += 8) if (free(s, t, 1.92, y, .32)) { const i = Math.round((t-a)/d), [x, , z] = at(s, t, 1.92, y); spots.push([cut(x), y, cut(z), LOOK[s], (i === 0 || i === n || i%2) && Math.abs(a+i*d-t) < 1.6 ? 1 : 0]); }
      let from = null; for (let t = a+2; t <= b-1; t++) { const ok = t < b-1.5 && free(s, t, 4, y, .8); if (ok && from === null) from = t; if (from !== null && (!ok || t-from >= 60 || t+1 > b-1)) { const to = ok ? t : t-1; if (to-from >= 15) { const p = at(s, from, 4, y), q = at(s, to, 4, y); walks.push([cut(p[0]), y, cut(p[2]), cut(q[0]), cut(q[2])]); } from = ok && t-from >= 60 ? t+2 : null; } } }
    return people = { spots, walks }; };
  return L;
}
