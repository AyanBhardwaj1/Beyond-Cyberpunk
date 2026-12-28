// How the ward is cut up for drawing. Shared by draw.js and by tools/city_seen.mjs, which works out in advance what can be seen from where.
// The ward lies in cells of 17.5 m. In each cell the light version has four layers: 0 tall things (fronts, roofs, signs up there), 1 things near the ground, 2 clutter (crates, beds, tanks, cloth), which is gone beyond CLUTTER metres, 3 what reaches above TOWER metres: it shows over the roofs from nearly everywhere and is never looked up in the table.
export const CELL = 17.5, ORG = -245, N = 28, LAYERS = 4, CLUTTER = 95, TOWER = 40;
// heights of the eye for which the table holds an answer; what is seen from one of them is seen from everywhere above it as well
export const EYES = [-1, 2.8, 5.5, 9.6, 13, 17, 21, 26];
const SMALL = new Set(['crate', 'barrel', 'treebed', 'dronepad', 'glasshouse', 'awning', 'tank', 'chiller', 'skylight', 'vending', 'kite', 'bulkhead', 'duct', 'bundle', 'bench', 'stall', 'planter', 'pots', 'charger', 'pump', 'grate', 'vent', 'riser', 'drone', 'laundry', 'cable', 'door', 'louvre', 'barge', 'cabin', 'lamppost', 'mastpole', 'antenna', 'datamast']);
const terrace = z => z < -50 ? 0 : z < 70 ? 7 : 14;
const morton = (x, y) => { let m = 0; for (let b = 0; b < 5; b++) m |= (x >> b&1) << (2*b) | (y >> b&1) << (2*b+1); return m; };
export const cellAt = (x, z) => { const i = Math.min(N-1, Math.max(0, Math.floor((x-ORG)/CELL))), j = Math.min(N-1, Math.max(0, Math.floor((z-ORG)/CELL))); return j*N+i; };
// eye height to its step in EYES (EYES.length: above all of them, nothing is hidden)
export const eyeStep = y => { let k = 0; while (k < EYES.length && y > EYES[k]) k++; return k; };
// items: pairs of (type, number). type 0 flat surface, 1 facade, 2 bar, 3 model
export function cutUp(C) {
  const A = C.arrays, names = C.header.kitNames, cells = Array.from({ length: N*N }, (_, at) => ({ at, i: at%N, j: at/N|0, key: morton(at%N, at/N|0), items: [], far: [[], [], [], []] })), put = (x, z, t, i, layer) => { const c = cells[cellAt(x, z)]; c.items.push(t, i); c.far[layer].push(t, i); };
  for (let i = 0; i < A.quad.length; i++) { const p = A.quad[i]*14, D = A.chart, U = D[p+12], V = D[p+13], x = D[p]+D[p+3]*U/2+D[p+6]*V/2, z = D[p+2]+D[p+5]*U/2+D[p+8]*V/2, top = D[p+1]+Math.max(0, D[p+4]*U)+Math.max(0, D[p+7]*V); put(x, z, 0, i, top > TOWER ? 3 : top > terrace(z)+4.6 ? 0 : 1); }
  for (let i = 0; i < A.facade.length/6; i++) put(A.facade[i*6], A.facade[i*6+2], 1, i, A.facade[i*6+1]+A.facade[i*6+5] > TOWER ? 3 : 0);
  for (let i = 0; i < A.bar.length/4; i++) { const b = C.solid.boxes[A.bar[i*4]], long = 2*Math.max(b.h[0], b.h[2]), top = b.c[1]+b.h[1]; put(b.c[0], b.c[2], 2, i, top > TOWER ? 3 : long < 3 && b.h[1] < .6 ? 2 : top > terrace(b.c[2])+4.6 ? 0 : 1); }
  for (let i = 0; i < A.prop.length/7; i++) { const o = i*7, n = names[A.propAt[i*4]]; put(A.prop[o], A.prop[o+2], 3, i, A.prop[o+1]+A.prop[o+5] > TOWER ? 3 : SMALL.has(n) ? 2 : A.prop[o+1] > terrace(A.prop[o+2])+4.6 ? 0 : 1); }
  return cells;
}
