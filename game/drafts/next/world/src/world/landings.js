// Ways out of the covered walks beside the Long Cut. The galleries (y 0 and 7) and the sunken arcades (y -3.9) have a deck close overhead, so a leap on the spot ends at the ceiling.
// Every 25 m or so one of their arches now leads out onto a small landing over the water, under open sky. Where one is shows a sign that is the same everywhere: three strokes, each higher than the last, rising towards the way out.
//   L.list [{ side, level, z, p }]     p: the middle of the landing, on its floor
// The places come from a search over the whole ward (test/scenarios/openworld.js, part 'ways out'). A full leap rises 22 m, so each has that much free sky over it (two at z 134.62 have 17). Boats swing out to x 10 north of z 137, so nothing floats there.
// Costs one draw call for each stretch in view, and up to eight spots of light nearby. Nothing else runs.
const FLOOR = [-3.9, 0, 7], EDGE = 13, OUT = 2.95, WIDE = 1.7;
// side (-1 west, 1 east), level, z
export const LANDINGS = [[-1, 0, -191], [-1, 0, -179], [-1, 0, -149], [-1, 0, -125], [-1, 0, -84.83], [-1, 0, -53.17], [-1, 0, -29], [-1, 0, 1], [-1, 0, 25], [-1, 0, 55], [-1, 0, 67], [-1, 0, 97.69], [-1, 0, 116.15], [-1, 0, 134.62],
  [1, 0, -191], [1, 0, -167], [1, 0, -125], [1, 0, -53.17], [1, 0, -29], [1, 0, -17], [1, 0, 1], [1, 0, 31], [1, 0, 73.08], [1, 0, 122.31], [1, 0, 134.62],
  [-1, 1, -41], [-1, 1, -5], [-1, 1, 19], [-1, 1, 31], [-1, 1, 43], [-1, 1, 61], [-1, 1, 110], [-1, 1, 140.77], [1, 1, -11], [1, 1, 19], [1, 1, 49], [1, 1, 79.23], [1, 1, 140.77],
  [-1, 2, 146.92], [1, 2, 91.54], [1, 2, 146.92]];
const COLD = [.30, 1.9, 2.3], STRETCH = 58;
export function createLandings(X) {
  const { W, K } = X, solid = W.city.solid, D = K.D, items = [], signs = new Float64Array(LANDINGS.length*3);
  const list = LANDINGS.map(([side, level, z]) => { const y = FLOOR[level], top = level ? y+.9 : y; return { side, level, z, y, top, p: [side*(EDGE-OUT/2), top, z] }; }), L = { list, items };
  // the floor, and two steps up to the parapet where there is one
  for (const o of list) { const s = o.side, add = (x, y, h, hy, w) => solid.add({ c: [s*x, y, o.z], h: [h, hy, w], yaw: 0, kind: 'bridge', block: -1 }); add(EDGE-OUT/2, o.top-.14, OUT/2, .14, WIDE); if (o.level) { add(13.6, o.y+.45, .3, .45, 1.5); add(14.27, o.y+.225, .37, .225, 1.5); } }
  // u: metres from the edge of the walk out over the water (inwards below 0), v: along the walk
  const build = (S, o, cz) => {
    const s = -o.side, z0 = o.z-cz, t = o.top, y = o.y, at = (u, h, v) => [o.side*EDGE+s*u, h, z0+v], box = (u, h, v, a, b, c, cut = 0) => { const p = at(u, h, v); S.box(p[0], p[1], p[2], a, b, c, { cut }); }, bar = (a, b, k) => S.bar(at(...a), at(...b), k);
    S.mat('iron'); box(OUT/2, t-.13, 0, OUT/2, .115, WIDE-.03); S.mat('steel'); for (let i = 0; i < 6; i++) box(.30+i*.47, t-.008, 0, .19, .012, WIDE-.12); S.mat('dark'); box(OUT-.05, t-.10, 0, .06, .13, WIDE); for (const v of [-1, 1]) box(OUT/2, t-.10, v*(WIDE-.05), OUT/2, .13, .05);
    if (o.level) { for (const v of [-1, 1]) { bar([OUT-.25, t-.2, v*1.35], [-.1, t-1.75, v*1.35], .11); bar([.05, t-.2, v*1.35], [.05, t-1.8, v*1.35], .11); } S.mat('iron'); box(-.60, y+.445, 0, .295, .44, 1.48); box(-1.27, y+.215, 0, .365, .22, 1.48); if (o.level === 1 && o.z < 104) { S.mat('steel'); box(-.15, y+.96, 0, .20, .06, 1.48); } }      // brackets below, the two steps inside
    else { S.mat('teal'); for (const v of [-.95, .95]) S.tube(at(.25, t-.44, v), at(OUT-.2, t-.44, v), .27, { n: 8 }); }                                                                                  // it floats
    // light on the noses of the steps and round the outer edge
    S.mat('cold'); if (o.level) { box(-.905, y+.86, 0, .008, .022, 1.40); box(-1.645, y+.41, 0, .008, .022, 1.40); } else box(-.02, t+.006, 0, .03, .006, 1.55); box(OUT-.12, t+.006, 0, .009, .006, 1.45);      // the outer line is thin on purpose: the canal is an amber picture
    // the mast at the corner carries the sign outwards, over the water; the same sign stands out from the pillar, across the walk, to be read from both ends
    const v0 = -(WIDE-.14); S.mat('dark'); bar([OUT-.12, t, v0], [OUT-.12, t+2.75, v0], .085); const mark = (u, h, v, k) => { S.mat('dark'); box(u, h, v, .46*k, .33*k, .028, .3); S.mat('cold'); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) box(u+(i-1)*.25*k, h+(-.16+i*.085)*k, v+e*.032, .062*k, (.075+i*.085)*k, .006); };
    mark(OUT-.62, t+2.42, v0, 1); const wall = o.wall; S.mat('dark'); box(-1.32, y+2.42, wall, .14, .05, .05); mark(-1.90, y+2.42, wall, 1.05);
  };
  // the pillar next to it: half a bay away
  for (const o of list) { const [a, b] = o.z < -110 ? [-236, -110] : o.z < -50 ? [-88, -50] : o.z < 70 ? [-50, 70] : [70, 150], d = (b-a)/Math.max(1, Math.round((b-a)/6)); o.wall = d/2; }
  // Two roofs in block 22 touch, and the eave of the higher one hung a man's height above the lower one: whoever got in under it could not climb out over it. The gap is boarded up, flush with the eave
  { const c = [98.05, 19.70, -9.85], h = [6.15, 1.78, .35]; solid.add({ c, h, yaw: 0, kind: 'building', block: -1 }); items.push(K.item(K.mesh(S => { S.mat('wood'); S.box(0, 0, 0, h[0]-.02, h[1], h[2]-.05, { cut: 0 }); S.mat('dark'); for (let i = 0; i < 11; i++) S.box((i/5-1)*(h[0]-.07), 0, -.03, .06, h[1], h[2]-.05, { cut: 0 }); S.mat('steel'); S.box(0, h[1]-.09, -.04, h[0], .05, h[2]-.05, { cut: 0 }); }), c, 0, { reach: 90, mood: 1, focus: [c[0], c[1], c[2]-1.5] })); }
  for (let z = -210; z < 152; z += STRETCH) { const mine = list.filter(o => o.z >= z && o.z < z+STRETCH); if (!mine.length) continue; const cz = z+STRETCH/2; items.push(K.item(K.mesh(S => { for (const o of mine) build(S, o, cz); }), [0, 0, cz], 0, { reach: 150, mood: 1, focus: [0, 2, cz] })); }
  // up to the roof over the Eelgate, where the first box of the pulse stands: on two sides of the house a leap, with a lit ledge half way for whoever falls short, in the alley a stair of small jumps
  const gate = { id: 'eelgate', p: [174, 0, -69], yaw: 0 }, steps = L.steps = createHolds(X, [gate]); items.push(K.item(K.mesh(S => steps.build(S, gate)), gate.p, 0, { reach: 150, mood: 1, focus: [174, 9, -69] }));
  list.forEach((o, i) => { signs[i*3] = o.side*(EDGE+1.90); signs[i*3+1] = o.y+2.42; signs[i*3+2] = o.z+o.wall; });
  L.draw = vp => { for (let i = 0; i < items.length; i++) K.solid(vp, items[i]); };
  L.glow = () => { steps.glow(); const e = W.cam.p; let left = 8; for (let i = 0; i < signs.length && left; i += 3) { const x = signs[i]-e[0], y = signs[i+1]-e[1], z = signs[i+2]-e[2], q = x*x+y*y+z*z; if (q > 3600) continue; const a = .20*(1-q/3600), o = K.dot(); left--; D[o] = signs[i]; D[o+1] = signs[i+1]; D[o+2] = signs[i+2]; D[o+3] = 1.5; D[o+4] = COLD[0]*a; D[o+5] = COLD[1]*a; D[o+6] = COLD[2]*a; D[o+7] = 0; } };
  return L;
}

// ---- the way up to the high lookouts
// Small iron ledges on three towers, so that every lookout can be reached with a leap and the line, without wings. Each carries the sign of the landings above: three strokes,
// each higher than the last. A ledge belongs to the mesh of the lamp it leads to (finds.js): no draw call of its own. Only its edges and its strokes are light, four to nine lines in the one call for all lines.
//   HOLDS { lookout: [{ p: [x, floor, z], h: [half along x, half along z], n: [x, z] away from the wall, signs: the sides that carry the sign, [n] if left out, over: a line of light [from, to] }] }
//   createHolds(X, looks) -> { build(S, look), glow() }      looks: the lamps of finds.js, { id, p, yaw }
export const HOLDS = {
  seven: [{ p: [-131.15, 90, -37.55], h: [1.1, 1.1], n: [-1, 0] }, { p: [-131, 106, -31.6], h: [1, .85], n: [-1, 0] }],
  nine: [{ p: [-47.2, 111, -126.55], h: [1, .6], n: [0, -1] }, { p: [-45.4, 123, -123.6], h: [.65, 1], n: [1, 0] }],      // the first inside the garden, the second round the corner
  five: [{ p: [112, 112.6, -154.5], h: [2.6, .9], n: [0, -1], signs: [[-1, 0], [1, 0]] }],                                  // round the tip, from one side of the ring to the other: he sees its ends, so they carry the sign
  // over: a line of light on the edge of the roof above, so that he sees where the second leap goes
  eelgate: [{ p: [173.5, 9.2, -57], h: [1.7, 1], n: [0, 1], over: [[171.8, 18.74, -57.64], [175.2, 18.74, -57.64]] }, { p: [173.5, 9.2, -81], h: [1.7, 1], n: [0, -1], over: [[171.8, 18.74, -80.36], [175.2, 18.74, -80.36]] },
    // the third way, in the alley on the other side: an iron stair of small jumps for somebody who has no light left. The plates look along the alley from its fourth step
    ...[1, 2, 3, 4, 5, 6, 7].map(i => ({ p: [167.7, i*2.35, i%2 ? -76.6 : -73.4], h: [.8, 1.2], n: [-1, 0], signs: i === 4 ? [[0, 1], [0, -1]] : [], over: i === 7 ? [[168.14, 18.74, -77.8], [168.14, 18.74, -72.2]] : null }))],
};
const SIGN = 1.5, SEEN = 130, EACH = 8;
export function createHolds(X, looks) {
  const { W, K } = X, D = K.D, own = [], lines = [], dots = [];      // lines, dots: for each ledge its numbers, in the world
  const sides = q => q.signs ?? [q.n], frame = (q, [nx, nz]) => ({ out: nx ? q.h[0] : q.h[1], half: nx ? q.h[1] : q.h[0], at: (u, y, v) => [q.p[0]+nx*u-nz*v, q.p[1]+y, q.p[2]+nz*u+nx*v] });
  for (const o of looks) for (const q of HOLDS[o.id] ?? []) { own.push(q); W.city.solid.add({ c: [q.p[0], q.p[1]-.12, q.p[2]], h: [q.h[0], .12, q.h[1]], yaw: 0, kind: 'ledge', block: -1 });
    // the outer edge on every side but the wall's, and on each plate the three strokes
    const seg = [], dot = [], add = (a, b, w, k) => seg.push(...a, ...b, w, k); for (const n of q.signs ? [q.n, ...q.signs] : [q.n]) { const { out, half, at } = frame(q, n); add(at(out+.01, -.05, -half), at(out+.01, -.05, half), .035, .6); }
    for (const n of sides(q)) { const { out, at } = frame(q, n); for (let i = 0; i < 3; i++) { const v = (i-1)*.25*SIGN, y = -.62+(-.16+i*.085)*SIGN, l = (.075+i*.085)*SIGN; add(at(out+.05, y-l, v), at(out+.05, y+l, v), .12*SIGN, 1); } dot.push(...at(out+.25, -.62, 0)); } if (q.over) add(q.over[0], q.over[1], .05, .8);
    lines.push(Float64Array.from(seg)); dots.push(Float64Array.from(dot)); }
  return {
    list: own,
    // in the space of the lamp: turned back by its yaw
    build(S, o) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), L = (x, y, z) => { const a = x-o.p[0], b = z-o.p[2]; return [a*c-b*s, y-o.p[1], a*s+b*c]; }, box = (x, y, z, a, b, e, cut = 0) => { const p = L(x, y, z); S.box(p[0], p[1], p[2], a, b, e, { yaw: -o.yaw, cut }); };
      for (const q of HOLDS[o.id] ?? []) { const [nx, nz] = q.n, [x, y, z] = q.p, out = nx ? q.h[0] : q.h[1], half = nx ? q.h[1] : q.h[0], at = (u, h, v) => [x+nx*u-nz*v, y+h, z+nz*u+nx*v], put = (u, h, v, a, b, e, cut) => { const p = at(u, h, v); box(p[0], p[1], p[2], nx ? a : e, b, nx ? e : a, cut); }, bar = (a, b, k) => S.bar(L(...at(...a)), L(...at(...b)), k);
        S.mat('iron'); put(0, -.13, 0, out, .10, half); S.mat('steel'); const n = Math.max(3, Math.round(out*2/.45)); for (let i = 0; i < n; i++) put(-out+(i+.5)*2*out/n, -.012, 0, out/n-.05, .014, half-.08); S.mat('dark'); put(out-.03, -.10, 0, .05, .12, half); for (const v of [-1, 1]) bar([out-.15, -.2, v*(half-.15)], [-out, -.2-out*1.5, v*(half-.15)], .10);
        for (const m of sides(q)) { const f = frame(q, m), p = f.at(f.out, -.62, 0); box(p[0], p[1], p[2], m[0] ? .03 : .48*SIGN, .36*SIGN, m[0] ? .48*SIGN : .03, .3); } } },
    glow() { const e = W.cam.p, LN = K.L; for (let i = 0; i < own.length; i++) { const p = own[i].p, x = p[0]-e[0], y = p[1]-e[1], z = p[2]-e[2], q = x*x+y*y+z*z; if (q > SEEN*SEEN) continue; const a = .22*(1-q/(SEEN*SEEN)), r = 1.6+Math.sqrt(q)*.012, d = dots[i], s = lines[i];
      for (let j = 0; j < d.length; j += 3) { const o = K.dot(); D[o] = d[j]; D[o+1] = d[j+1]; D[o+2] = d[j+2]; D[o+3] = r; D[o+4] = COLD[0]*a; D[o+5] = COLD[1]*a; D[o+6] = COLD[2]*a; D[o+7] = 0; }
      for (let j = 0; j < s.length; j += EACH) { const l = K.room(); for (let m = 0; m < 3; m++) { LN[l+m] = s[j+m]; LN[l+4+m] = s[j+3+m]; LN[l+8+m] = COLD[m]; } LN[l+3] = s[j+6]; LN[l+7] = LN[l+11] = s[j+7]; } } } };
}
