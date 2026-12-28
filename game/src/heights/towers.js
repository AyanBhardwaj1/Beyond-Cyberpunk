// The Meridian slabs. Each has its own silhouette and one colour, taken from the street it looks at. x and z are the map, heights are above the sea.
import { frame, STONE, GLASS, METAL, DECK, STRIP, LINE, SOFFIT, LOBBY, GARDEN, SOLID, FINE, COOL, TEAL, AMBER, CORAL, GREEN, WARM, LEFT, RIGHT, FOOT, HEAD } from './mesh.js';
import { kit, metal, soffit, glass, stone, line, floor } from './kit.js';
export const TOWERS = [
  // Four: three slabs side by side, the gaps between them are light. The one ahead of you when you arrive
  { id: 'four', n: '04', x: 61, z: -21, h: 300, build(K, F, X) {
    const C = CORAL, roof = floor(0, C, 0);
    F.box(-14, 47, -18, -5.4, 228, 18, { skin: { 'x-': glass(11, 5, C), 'x+': glass(12, 2, C), 'z-': stone(4, C, LEFT, 3), 'z+': stone(5, C, RIGHT, 3), top: roof, under: soffit(C, 6, 2) }, solid: true });
    F.box(-3.9, 41, -14.5, 4.7, 300, 15, { skin: { 'x-': glass(21, 3, C), 'x+': glass(22, 3, C), 'z-': stone(6, C, LEFT|RIGHT, 0), 'z+': stone(7, C, LEFT|RIGHT, 0), top: roof, under: soffit(C, 6, 4) }, solid: true });
    F.box(6.2, 59, -18, 14, 164, 9, { skin: { 'x-': glass(31, 2, C), 'x+': glass(32, 5, C), 'z-': stone(8, C, RIGHT, 3), 'z+': stone(9, C, LEFT, 3), top: roof, under: soffit(C, 6, 6) }, solid: true });
    for (const s of ['z-', 'z+']) { const p = s === 'z-' ? -12.4 : 12.4; K.strip(s, p, -4.65, 41, 229, 1.35, C, 3, .3); K.strip(s, s === 'z-' ? -12.4 : 8, 5.45, 59, 165, 1.35, C, 5, .3); }
    K.belt(-14, -18, -5.4, 18, 118, { tint: C, lit: 5 }); K.belt(6.2, -18, 14, 9, 101, { tint: C, lit: 5 }); K.belt(-3.9, -14.5, 4.7, 15, 262, { tint: C, lit: 7 });
    K.deck('x-', -14, -13, 3, 88, 8, { tint: C, name: 'Four, west deck', lobby: 9 }); K.deck('z-', -18, -13.6, -5.8, 66, 9, { tint: C, name: 'Four, south deck', ring: 0, gap: .6 }); K.deck('x+', 14, -14, 2, 124, 9, { tint: C, name: 'Four, east deck', lobby: 8 });
    for (const [x, z] of [[-9.7, -12], [-9.7, 12], [.4, -9], [.4, 9.5], [10, -12], [10, 4]]) { const t = x < -5 ? 47 : x < 5 ? 41 : 59; K.leg(x, z, 6, t, 1.1, 1.7, x > -5 && x < 5 ? null : C); }
    K.plant(7.5, -15, 12.5, -8, 164, 3.2); K.plant(8, 0, 11, 5, 164, 2.2); K.plant(-12.5, 6, -7, 14, 228, 3.4); K.mast(.4, 0, 300, 26, CORAL); K.mast(-9.7, -14, 228, 12, CORAL); } },
  // Nine: a slab with a window as big as a house front cut through it, and a garden standing in the window
  { id: 'nine', n: '09', x: -57, z: -135, h: 204, build(K, F, X) {
    const C = TEAL, roof = floor(0, C, 0);
    F.box(-11, 37, -16, 11, 92, 16, { skin: { 'x+': glass(41, 5, C), 'x-': glass(42, 4, C), 'z-': stone(14, C, 0, 4), 'z+': stone(15, C, 0, 4), top: { mat: GARDEN }, under: soffit(C, 6, 9) }, solid: true });
    for (const [a, b, sd] of [[-16, -9, 43], [9, 16, 47]]) F.box(-11, 92, a, 11, 126, b, { skin: { 'x+': glass(sd, 3, C, a < 0 ? LEFT : RIGHT), 'x-': glass(sd+1, 3, C, a < 0 ? RIGHT : LEFT), 'z-': stone(sd, WARM, a < 0 ? 0 : FOOT, 3), 'z+': stone(sd+2, WARM, a < 0 ? FOOT : 0, 3) }, no: 'topunder', solid: true });
    F.box(-11, 126, -16, 11, 190, 16, { skin: { 'x+': glass(51, 5, C), 'x-': glass(52, 4, C), 'z-': stone(24, C, 0, 4), 'z+': stone(25, C, 0, 4), top: roof, under: soffit(WARM, 9, 5) }, solid: true });
    F.box(-8, 190, -16, 8, 204, -2, { skin: { side: glass(54, 3, C), top: roof }, no: 'under', solid: true });
    for (const u of [-8.3, 8.3]) { K.strip('x+', 11, u, 37, 192, .95, C, u > 0 ? 7 : 9); K.strip('x-', -11, u, 37, 192, .95, C, u > 0 ? 8 : 6); }
    // the garden: beds, low walls, a path, small trees of folded leaves
    F.box(-10.6, 92, -9, -3.2, 92.7, 9, { skin: { side: metal, top: { mat: GARDEN } }, no: 'under', solid: 'ledge' }); F.box(3.2, 92, -9, 10.6, 92.7, 9, { skin: { side: metal, top: { mat: GARDEN } }, no: 'under', solid: 'ledge' }); F.top(-3.2, -9, 3.2, 9, 92.04, floor(0, WARM, LEFT|RIGHT));
    for (let i = 0; i < 9; i++) { const x = (i%2 ? 1 : -1)*(5+((i*37)%30)/10), z = -7.4+i*1.85, h = 3.4+((i*53)%28)/10, r = 1.5+((i*29)%10)/10; F.box(x-.14, 92.7, z-.14, x+.14, 92.7+h, z+.14, { skin: metal, no: 'topunder' }); for (let j = 0; j < 3; j++) { const y = 92.7+h*(.62+.24*j), q = r*(1.15-.32*j); F.box(x-q, y, z-q*.8, x+q, y+.75, z+q*.8, { skin: { mat: GARDEN, seed: i } }); } X.glow.push({ kind: 1, a: F.at(x, 93.2, z), w: 1.6, tint: WARM, k: .35 }); }
    X.lamps.push({ p: F.at(0, 95.5, -5), n: [0, -1, 0], tint: WARM, r: 16, gain: 7 }, { p: F.at(0, 95.5, 5), n: [0, -1, 0], tint: WARM, r: 16, gain: 7 }); X.places.garden = F.at(0, 92.1, 0);
    K.belt(-11, -16, 11, 16, 66, { tint: C, lit: 5 }); K.belt(-11, -16, 11, 16, 156, { tint: C, lit: 5 });
    K.deck('z+', 16, -7, 8, 44, 14.2, { tint: C, name: 'Nine, road porch', ring: 0, gap: 1, lobby: 9 }); K.deck('x+', 11, -5.5, 5.5, 74, 8, { tint: C, name: 'Nine, east deck', lobby: 7 }); K.deck('x+', 11, -5.5, 5.5, 140, 8, { tint: C, name: 'Nine, high deck' });
    for (const [x, z] of [[-8, -12], [8, -12], [-8, 12], [8, 12]]) K.leg(x, z, -1, 37, 1.3, 1.7, C); K.plant(-9, 2, -3, 12, 190, 3); K.mast(0, -9, 204, 20, CORAL); } },
];
export function buildTowers(M, solid, X, only) { for (const t of TOWERS) { if (only && !only.includes(t.id)) continue; M.chunk(t.id); const F = frame(M, solid, t.x, t.z, t.yaw ?? 0); t.build(kit(F, X), F, X); X.towers.push({ id: t.id, n: t.n, x: t.x, z: t.z, h: t.h, boxes: F.boxes }); } }
