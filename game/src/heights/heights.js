// Heights: the city above the roofs. Towers, roads in the air, great signs. All of it is built here in script when the game loads: no models are downloaded.
//   W.heights.lanes    paths for traffic: [{ name, kind: 'road' | 'rail', pts: [[x, y, z], ...], v, closed: false }]. y is the top of the deck or beam
//   W.heights.lifts    [{ id, x, z, y0, y1, y (now), v }]: an open plate from the street to a deck, goes when he steps on it
//   W.heights.decks    landing decks: [{ name, p, y, w, out, side }], places: { garden: p, ... }, towers: [{ id, n, x, z, h, boxes }]
import { Mesh } from './mesh.js';
import { buildTowers } from './towers.js';
import { buildRoads, buildBeam } from './roads.js';
import { createDraw } from './draw.js';
import { createGlow } from './glow.js';
import { TINTS } from './shade.js';
import { signBook, loadArt } from './signs.js';
import { createGuards } from './guard.js';
import { buildLifts, buildPlates, createLifts } from './lift.js';
export async function createHeights(W, load) {
  const { solid } = W.city, M = new Mesh(), n0 = solid.boxes.length, X = { glow: [], lamps: [], decks: [], towers: [], roads: [], lanes: [], boards: [], drafts: [], perches: [], places: {} }, art = await loadArt(W, load), book = X.book = signBook(art.J);
  buildTowers(M, solid, X); buildRoads(M, solid, X); buildBeam(M, solid, X); buildLifts(M, solid, X); buildPlates(M, solid, X); book.holo(0, 1.5, 44, 27, 40, 1, 1.1); const mine = solid.boxes.slice(n0);
  for (const l of X.lamps) W.city.addLamp?.({ p: l.p, n: l.n, color: TINTS[l.tint], r: l.r, gain: l.gain, kind: 'lamp', block: l.block ?? -1 });
  W.light.cover?.(mine.filter(b => b.h[0]*b.h[2] > 20).sort((a, b) => b.h[0]*b.h[1]*b.h[2]-a.h[0]*a.h[1]*a.h[2]).slice(0, 64).map(b => ({ c: b.c, h: b.h, yaw: b.yaw })));
  for (const d of X.drafts) { W.city.points.vents?.push(d); for (let i = 0; i < 14; i++) X.glow.push({ kind: 3, a: d.p, b: [d.r, d.h, 0], w: .035, tint: 0, k: 1, phase: (i*.618+d.p[0]*.013)%1 }); } for (const p of X.perches) W.city.points.perches?.push(p);
  const D = createDraw(W, M), glow = createGlow(W, X.glow), great = book.finish(W, art); delete X.book;
  console.log(`heights: ${D.stats.total|0} triangles, ${M.n} vertices, ${(D.stats.bytes/1e6).toFixed(1)} MB, ${mine.length} boxes, ${X.glow.length} glows, ${X.lamps.length} lamps, ${book.places.length} great signs`);
  W.fx?.sky?.refresh?.(); const guards = createGuards(W, X.decks), lifts = createLifts(W, X.lifts);
  // the light of the great signs on wet paving: the sky engineer's list
  const shine = { sella: .5, moth: .4, globe: .2, clock: .25, eel: .2 }; for (const s of book.places) W.city.sky?.wet?.great?.push({ l: { power: 1, color: TINTS[s.tint] }, c: s.c, rx: s.n[2], rz: -s.n[0], hw: s.w/2, hh: s.h/2, glow: shine[s.kind] ?? .3 });
  const { glow: lights, ...rest } = X; return { ...rest, lights, stats: D.stats, chunks: D.chunks, boxes: mine, D, update(dt) { guards.update(dt); lifts.update(dt); }, signs: book.places, great, draw(vp) { D.draw(vp); great.draw(vp); }, glow(vp, right, up) { great.glow(vp); glow.draw(vp, right, up); } };
}
