// Parts that towers are put together from: light strips, ledges, landing decks, legs, crowns. All in a tower's own frame (see mesh.js).
import { STONE, GLASS, METAL, DECK, STRIP, LINE, SOFFIT, LOBBY, GARDEN, SOLID, FINE, COOL, WARM, LEFT, RIGHT, FOOT, HEAD } from './mesh.js';
export const metal = { mat: METAL }, soffit = (tint = COOL, n = 5, seed = 3) => ({ mat: SOFFIT, tint, par: n << 4, seed }), glass = (seed, lit = 4, tint = COOL, edges = 0) => ({ mat: GLASS, seed, tint, par: lit << 4 | edges }), stone = (seed, tint = COOL, edges = 0, slits = 0) => ({ mat: STONE, seed, tint, par: slits << 4 | edges }), line = (tint, k = 6) => ({ mat: LINE, tint, par: k << 4 }), floor = (ring = 0, tint = COOL, edges = 15) => ({ mat: DECK, tint, par: ring << 4 | edges });
export function kit(F, X) {
  const K = { F }, across = side => side[0] === 'x';
  // a slab on the wall `side` at plane p, from u0 to u1 along it, y0 to y1, sticking out by `out`
  const on = K.on = (side, p, u0, u1, y0, y1, out, o, list) => { const g = side[1] === '+' ? 1 : -1, a = Math.min(p, p+g*out), b = Math.max(p, p+g*out), no = (o.no ?? '')+{ 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' }[side]; across(side) ? F.box(a, y0, u0, b, y1, u1, { ...o, no }, list) : F.box(u0, y0, a, u1, y1, b, { ...o, no }, list); };
  // an upright strip of light: a lift shaft with dark cheeks. It also glows into the haze
  K.strip = (side, p, u, y0, y1, w = 1, tint = COOL, seed = 1, out = .35) => { on(side, p, u-w/2, u+w/2, y0, y1, out, { skin: { [side]: { mat: STRIP, tint, seed }, side: metal } }); for (const e of [-1, 1]) on(side, p, u+e*(w/2+.14)-.14, u+e*(w/2+.14)+.14, y0, y1, out+.35, metal); const g = (side[1] === '+' ? 1 : -1)*(out+.2); X.glow.push({ kind: 0, a: across(side) ? F.at(p+g, y0, u) : F.at(u, y0, p+g), b: across(side) ? F.at(p+g, y1, u) : F.at(u, y1, p+g), w: 3.2+w*2.2, tint, k: 1 }); };
  // a thin line of light on a wall
  K.line = (side, p, u0, u1, y, tint, k = 6, h = .22, out = .12) => on(side, p, u0, u1, y, y+h, out, { skin: { side: line(tint, k), top: metal, under: line(tint, k) } });
  // a ledge all the way round a block, to stand on and to hold on to, with a line of light under its lip
  K.belt = (x0, z0, x1, z1, y, { out = .9, h = .5, tint = COOL, lit = 0 } = {}) => { F.box(x0-out, y, z0-out, x1+out, y+h, z1+out, { skin: { side: { mat: METAL }, top: floor(0, tint, 0), under: metal }, solid: 'ledge' }); if (lit) F.box(x0-out-.02, y+.10, z0-out-.02, x1+out+.02, y+.26, z1+out+.02, { skin: line(tint, lit), no: 'topunder' }); };
  // posts and rails along a line of the deck
  const rail = K.rail = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(l/2)), t = .05, X0 = Math.min(x0, x1), X1 = Math.max(x0, x1), Z0 = Math.min(z0, z1), Z1 = Math.max(z0, z1); for (let i = 0; i <= n; i++) { const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n; F.box(x-t, y, z-t, x+t, y+1.02, z+t, { skin: metal, no: 'topunder' }, FINE); } for (const h of [.5, 1.02]) F.box(X0-t, y+h, Z0-t, X1+t, y+h+.07, Z1+t, { skin: metal }, FINE); F.solidBox(X0-t, y, Z0-t, X1+t, y+1.08, Z1+t, 'rail'); };
  // a landing deck on a wall. gap: how much of the front stays open for landing (0..1). lobby: a lit hall behind it
  K.deck = (side, p, u0, u1, y, out, { ring = 9, tint = COOL, gap = .5, lobby = 0, lamps = true, name } = {}) => {
    const g = side[1] === '+' ? 1 : -1, T = .7, ax = across(side), at = (d, u, h) => ax ? F.at(p+g*d, h, u) : F.at(u, h, p+g*d), low = y-T, m = Math.min(5, out*.55);
    on(side, p, u0, u1, low, y, out, { skin: { side: metal, top: floor(ring, tint), under: soffit(tint, 6, u0|0) }, solid: 'ledge' }); on(side, p+g*.02, u0-.03, u1+.03, y-.42, y-.20, out, { skin: line(tint, 9), no: 'topunder' });
    // a wedge below carries it
    const wedge = (a, b, o) => { const A = at(0, a, low-m), B = at(0, b, low-m), C = at(out*.86, b, low), D = at(out*.86, a, low); g > 0 === ax ? F.M.quad(B, A, D, C, o) : F.M.quad(A, B, C, D, o); }; for (const c of [u0+(u1-u0)*.16, u1-(u1-u0)*.16]) { wedge(c-.5, c+.5, metal); for (const e of [-.5, .5]) { const a = at(0, c+e, low-m), b = at(out*.86, c+e, low), t = at(0, c+e, low), f = (e > 0) === (ax ? g > 0 : g < 0); f ? F.M.quad(b, a, a, t, metal) : F.M.quad(a, b, t, t, metal); } }
    const L = (d0, a, d1, b) => ax ? rail(p+g*d0, a, p+g*d1, b, y) : rail(a, p+g*d0, b, p+g*d1, y), e = out-.35, mid = (u0+u1)/2, hw = (u1-u0)/2*gap; L(.2, u0+.3, e, u0+.3); L(.2, u1-.3, e, u1-.3); if (gap < .95) { L(e, u0+.3, e, mid-hw); L(e, mid+hw, e, u1-.3); }
    if (lobby) on(side, p, mid-lobby/2, mid+lobby/2, y, y+6.5, .08, { skin: { [side]: { mat: LOBBY, tint, seed: 1 }, side: metal } });
    if (lamps) for (const u of [u0+.7, u1-.7]) { const q = at(out-.8, u, y); F.box(...(ax ? [p+g*(out-.8)-.09, y, u-.09, p+g*(out-.8)+.09, y+3.1, u+.09] : [u-.09, y, p+g*(out-.8)-.09, u+.09, y+3.1, p+g*(out-.8)+.09]), { skin: { side: line(tint, 13), top: metal, under: metal } }); X.lamps.push({ p: [q[0], y+2.6, q[2]], n: [0, -1, 0], tint, r: 17, gain: 9 }); X.glow.push({ kind: 1, a: [q[0], y+2, q[2]], w: 1.7, tint, k: .7 }); }
    const c = at(out*.5, mid, y); X.decks.push({ name, p: c, side, out, w: u1-u0, y }); return { c, at }; };
  // a leg down through whatever stands there
  K.leg = (x, z, y0, y1, hx = 1.1, hz = 1.5, tint = null) => { F.box(x-hx, y0, z-hz, x+hx, y1, z+hz, { skin: { mat: METAL, ao: [.5, 1] }, no: 'topunder', solid: 'building' }); if (tint !== null) for (const s of ['z-', 'z+']) on(s, s === 'z+' ? z+hz : z-hz, x-.12, x+.12, y0, y1, .08, { skin: line(tint, 5), no: 'topunder' }); };
  K.collar = (x, z, y, r = 2.6) => F.box(x-r, y, z-r-.4, x+r, y+.7, z+r+.4, { skin: { side: metal, top: floor(0, COOL, 0) }, no: 'under', solid: 'ledge' });
  // dark boxes on a roof: plant rooms, tanks, ducts
  K.plant = (x0, z0, x1, z1, y, h, solid = 'building') => F.box(x0, y, z0, x1, y+h, z1, { skin: { side: { mat: METAL }, top: { mat: METAL } }, no: 'under', solid });
  K.mast = (x, z, y, h, tint = 3) => { const t = .22; F.box(x-t*2, y, z-t*2, x+t*2, y+h*.4, z+t*2, { skin: metal, no: 'under', solid: 'post' }); F.box(x-t, y+h*.4, z-t, x+t, y+h, z+t, { skin: metal, no: 'under' }); const p = F.at(x, y+h+.4, z); F.box(x-.45, y+h, z-.45, x+.45, y+h+.9, z+.45, { skin: line(tint, 12) }); X.glow.push({ kind: 2, a: p, w: 5, tint, k: 1.6, phase: h*.37 }); };
  return K;
}
