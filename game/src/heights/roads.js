// Roads in the air and the beam for the train: a deck drawn along a line on the map, on slim leaning legs.
import { frame, track, METAL, ROAD, LINE, SOFFIT, WALL, FINE, VEIL, SOLID, COOL, TEAL, AMBER, CORAL, GREEN, FOOT, LEFT, RIGHT } from './mesh.js';
import { metal, line, soffit, floor } from './kit.js';
export const ROADS = [
  { id: 'way', name: 'Meridian Way', y: 44, w: 10.4, tint: AMBER, pts: [[-330, -99], [30, -99, 110], [110, -50, 110], [330, -50]], legs: [[-214, 1], [-178, 1], [-111, 1], [-47, 1], [38, 1], [70, 0], [118, 0], [170, 0], [205, 0]], walls: [[-200, -90, 1], [66, 150, -1]], arches: [-190, -60, 90, 190] },
];
const clampIn = p => Math.abs(p.x) < 236 && Math.abs(p.z) < 236;
export function buildRoads(M, solid, X, only) {
  for (const R of ROADS) {
    if (only && !only.includes(R.id)) continue; const T = track(R.pts), hw = R.w/2, y = R.y, t = R.tint, near = T.filter(clampIn).length;
    // the cut through the road, anticlockwise seen from ahead: x across, y above the deck. Looks differ per face
    const deck = { mat: ROAD, tint: t, par: 3 }, lit = line(t, 8), under = soffit(COOL, 4, 7), cut = [[[-hw, 0], [hw, 0], deck], [[hw, 0], [hw, .92], { mat: METAL, tint: t, par: FOOT }], [[hw, .92], [hw+.32, .92], metal], [[hw+.32, .92], [hw+.5, .10], metal], [[hw+.5, .10], [hw+.52, -.14], lit], [[hw+.52, -.14], [hw+.35, -.7], metal], [[hw+.35, -.7], [1.9, -2.1], under], [[1.9, -2.1], [-1.9, -2.1], { ...metal, tint: t }]];
    const faces = []; for (const [a, b, o] of cut) { if (o === deck) faces.push([b, a, o]); else faces.push([b, a, o]); if (o !== deck && !(a[0] === 1.9 && b[0] === -1.9)) faces.push([[-a[0], a[1]], [-b[0], b[1]], o]); }
    M.chunk(R.id+' 0'); let part = 0, last = 0;
    for (let i = 1; i < T.length; i++) {
      const p = T[i-1], q = T[i]; if (q.s-last > 130) { M.chunk(`${R.id} ${++part}`); last = p.s; } const P = (o, x, h) => [o.x+x*Math.cos(o.yaw), y+h, o.z-x*Math.sin(o.yaw)];
      for (const [a, b, o] of faces) { const w = Math.hypot(b[0]-a[0], b[1]-a[1]), l = o.mat === ROAD || o.mat === SOFFIT || o.par === FOOT; if (o.mat === ROAD) M.quad(P(p, hw, 0), P(p, -hw, 0), P(q, -hw, 0), P(q, hw, 0), o, SOLID, 0, p.s, R.w, q.s, R.w, 1000); else M.quad(P(p, a[0], a[1]), P(p, b[0], b[1]), P(q, b[0], b[1]), P(q, a[0], a[1]), o.par === FOOT ? { ...o, par: a[1] < b[1] ? LEFT : RIGHT } : o, SOLID, 0, p.s, w, q.s, w, 1000); }
      if (clampIn(p) || clampIn(q)) { const l = Math.hypot(q.x-p.x, q.z-p.z), yaw = Math.atan2(q.x-p.x, q.z-p.z), F = frame(M, solid, (p.x+q.x)/2, (p.z+q.z)/2, yaw), e = l/2+.12; F.solidBox(-hw-.4, y-.8, -e, hw+.4, y, e, 'bridge'); F.solidBox(-2.4, y-2.1, -e, 2.4, y-.8, e, 'bridge'); for (const s of [-1, 1]) F.solidBox(s*(hw+.18)-.18, y, -e, s*(hw+.18)+.18, y+.92, e, 'ledge');
        // ribs below, only seen from near
        const n = Math.max(1, Math.round(l/5)); for (let k = 0; k < n; k++) { const z = -l/2+l*(k+.5)/n; for (const s of [-1, 1]) { const a = F.at(s*1.9, y-2.16, z-.16), b = F.at(s*1.9, y-2.16, z+.16), c = F.at(s*(hw+.4), y-.95, z-.16), d = F.at(s*(hw+.4), y-.95, z+.16); s > 0 ? M.quad(a, c, d, b, metal, FINE) : M.quad(c, a, b, d, metal, FINE); const f = F.at(s*1.9, y-1.9, z-.16), g = F.at(s*1.9, y-1.9, z+.16), h = F.at(s*(hw+.4), y-.7, z-.16), j = F.at(s*(hw+.4), y-.7, z+.16); s > 0 ? (M.quad(c, a, f, h, metal, FINE), M.quad(b, d, j, g, metal, FINE)) : (M.quad(a, c, h, f, metal, FINE), M.quad(d, b, g, j, metal, FINE)); } }
      }
      for (const [x0, x1, s] of R.walls ?? []) if (p.x >= x0-1 && q.x <= x1+1) { const h = 3.4, a = P(p, s*(hw+.16), .92), b = P(q, s*(hw+.16), .92), c = P(q, s*(hw+.5), h), d = P(p, s*(hw+.5), h), o = { mat: WALL, tint: t }; s > 0 ? M.quad(b, a, d, c, o, VEIL, p.s, 0, q.s, h-.9, 1000, h-.9) : M.quad(a, b, c, d, o, VEIL, p.s, 0, q.s, h-.9, 1000, h-.9); s > 0 ? M.quad(a, b, c, d, o, VEIL, p.s, 0, q.s, h-.9, 1000, h-.9) : M.quad(b, a, d, c, o, VEIL, p.s, 0, q.s, h-.9, 1000, h-.9); }
    }
    const at = x => { let i = T.findIndex(p => p.x >= x); i = Math.max(1, i); const a = T[i-1], b = T[i], f = (x-a.x)/(b.x-a.x || 1); return { x, z: a.z+(b.z-a.z)*f, yaw: Math.atan2(b.x-a.x, b.z-a.z), s: a.s+(b.s-a.s)*f }; };
    // legs. 1: two blades leaning out over the canal, 0: one blade down through a roof, 2: two upright blades at the edges of a street
    for (const [x, kind] of R.legs ?? []) { const c = at(x), F = frame(M, solid, c.x, c.z, c.yaw), foot = kind === 1 ? -4.6 : -.5, top = y-1.9;
      if (kind === 0) { blade(F, 0, 0, foot, top, 1.3, .75); continue; }
      for (const s of [-1, 1]) blade(F, s*(kind === 1 ? 9 : 5.2), s*(kind === 1 ? 1.5 : 3.6), foot, top, .85, .6); }
    function blade(F, x0, x1, ya, yb, hx, hz) { const c = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], lo = c.map(([x, z]) => F.at(x0+x*1.25, ya, z*1.5)), hi = c.map(([x, z]) => F.at(x1+x*.8, yb, z)), o = { ...metal, ao: [.55, .8] }; for (let k = 0; k < 4; k++) { const n = (k+1)%4; M.quad(lo[n], lo[k], hi[k], hi[n], o); } const N = 9; for (let k = 0; k < N; k++) { const a = ya+(yb-ya)*k/N, b = ya+(yb-ya)*(k+1)/N, x = x0+(x1-x0)*(k+.5)/N; F.solidBox(x-hx, a, -hz, x+hx, b, hz, 'building'); }
      const f = (h, e) => { const k = (h-ya)/(yb-ya); return F.at(x0+(x1-x0)*k+Math.sign(x0 || 1)*(hx*(1.25-.45*k)+.03), h, e); }; M.quad(f(ya+4, .1), f(ya+4, -.1), f(yb-1, -.1), f(yb-1, .1), line(t, 5)); M.quad(f(ya+4, -.1), f(ya+4, .1), f(yb-1, .1), f(yb-1, -.1), line(t, 5)); }
    // arches over the road with a dark board, for signs and for lamps
    for (const x of R.arches ?? []) { const c = at(x), F = frame(M, solid, c.x, c.z, c.yaw), a = hw+.62, h = 5.6; for (const s of [-1, 1]) F.box(s*a-.22, y-.4, -.3, s*a+.22, y+h, .3, { skin: metal, solid: 'post' }); F.box(-a-.22, y+h, -.3, a+.22, y+h+.5, .3, { skin: metal, solid: 'ledge' }); F.box(-a+.3, y+h-.12, -.16, a-.3, y+h, .16, { skin: line(COOL, 10) }); X.lamps.push({ p: F.at(0, y+h-.5, 0), n: [0, -1, 0], tint: COOL, r: 15, gain: 7 }); X.glow.push({ kind: 1, a: F.at(0, y+h-.1, 0), w: 2.6, tint: COOL, k: .5 }); X.boards.push({ F, y: y+h, w: a }); }
    // light in the haze along both edges, in long pieces
    for (const s of [-1, 1]) for (let i = 0; i < T.length-1;) { let j = i+1; while (j < T.length-1 && T[j].s-T[i].s < 60 && Math.abs(T[j].yaw-T[i].yaw) < .12) j++; const p = T[i], q = T[j], e = s*(hw+.6); X.glow.push({ kind: 0, a: [p.x+e*Math.cos(p.yaw), y, p.z-e*Math.sin(p.yaw)], b: [q.x+e*Math.cos(q.yaw), y, q.z-e*Math.sin(q.yaw)], w: 2.4, tint: t, k: .55 }); i = j; }
    for (const s of [-1, 1]) { const e = s*2.6, l = T.map(p => [p.x+e*Math.cos(p.yaw), y, p.z-e*Math.sin(p.yaw)]); if (s < 0) l.reverse(); X.lanes.push({ name: R.name+(s > 0 ? ' out' : ' back'), kind: 'road', v: 21, closed: false, pts: l }); }
    X.roads.push({ id: R.id, name: R.name, track: T, y, w: R.w });
  }
}
