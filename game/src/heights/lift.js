// Lifts from the street to a landing deck: an open plate between two rails. Step on and it goes; it waits at the end that is nearer to him.
// Events: heights { kind: 'lift', state: 'go' | 'stop', p }
import { frame, FINE, SOLID } from './mesh.js';
import { metal, line, soffit, floor } from './kit.js';
const R = 1.75, TOP = 12, ACC = 7;
// where: x, z the middle of the plate, y0 the street, y1 the deck, ax: the rails stand to the 'x' or the 'z' side of the plate
export const LIFTS = [{ id: 'four', x: 45.45, z: -46.6, y0: 7, y1: 66, ax: 'z', tint: 3 }, { id: 'nine', x: -65.95, z: -113.3, y0: 0, y1: 44, ax: 'z', tint: 1 }, { id: 'six', x: 87.7, z: 36, y0: 7, y1: 98, ax: 'z', tint: 2 }, { id: 'three', x: -111, z: 143.05, y0: 14, y1: 118, ax: 'x', tint: 0 }];
export function buildLifts(M, solid, X) {
  X.lifts = LIFTS.map(l => {
    M.chunk('rails '+l.id); const F = frame(M, solid, l.x, l.z), side = l.ax === 'z', at = (u, v) => side ? [v, u] : [u, v];
    for (const s of [-1, 1]) { const [x, z] = at(s*(R+.28), 0), b = (hx, hz, y0, y1, o, list) => F.box(x-hx, y0, z-hz, x+hx, y1, z+hz, o, list); b(.16, .16, l.y0-.4, l.y1+3.2, { skin: metal, no: 'under', solid: 'post' }); const [a, c] = at(-s*.17, 0), e = side ? .05 : .012, f = side ? .012 : .05; F.box(x+a-e, l.y0+1, z+c-f, x+a+e, l.y1+3, z+c+f, { skin: line(l.tint, 3), no: 'topunder' }); X.glow.push({ kind: 0, a: F.at(x, l.y0+1, z), b: F.at(x, l.y1+3, z), w: 1.3, tint: l.tint, k: .4 }); }
    const [a, c] = at(R+.5, .2); F.box(-a, l.y1+3.2, -c, a, l.y1+3.5, c, { skin: metal, solid: 'ledge' });
    return { ...l, p: [l.x, l.y0, l.z] }; });
}
// the plates themselves come last in the buffer: they are drawn on their own, moved by c.shift
export function buildPlates(M, solid, X) { for (const l of X.lifts) { const c = M.chunk('plate '+l.id), F = frame(M, solid, l.x, l.z); c.shift = [0, l.y0, 0]; l.shift = c.shift; F.box(-R, .02, -R, R, .26, R, { skin: { side: line(l.tint, 8), top: floor(5, l.tint), under: soffit(l.tint, 8, 3) } }, SOLID); for (const x of [-R+.08, R-.08]) for (const z of [-R+.08, R-.08]) F.box(x-.05, .26, z-.05, x+.05, .95, z+.05, { skin: { side: line(l.tint, 6), top: metal }, no: 'under' }, SOLID); } }
export function createLifts(W, list) {
  const { solid } = W.city; for (const l of list) { const b = l.box = solid.add({ c: [l.x, l.y0+.13, l.z], h: [R, .13, R], yaw: 0, kind: 'ledge', block: -1 }); b.moving = true; b.vel = [0, 0, 0]; b.step = [0, 0, 0, 0]; l.y = l.goal = l.y0; l.v = 0; l.t = 0; l.done = false; }
  const shot = (name, o) => { const m = W.sound?.on && W.sound.mix; try { m?.shot?.(name, o); } catch {} };
  const say = (l, state) => { const p = [l.x, l.y+.3, l.z]; W.emit?.('heights', { kind: 'lift', state, p }); state === 'go' ? shot('servo', { p, gain: .8, rate: .55 }) : shot('clamp', { p, gain: .7, rate: .7 }); };
  return { list, update(dt) { const H = W.hero, p = H?.p; if (!p || !dt) return; for (const l of list) {
    const dx = p[0]-l.x, dz = p[2]-l.z, qq = dx*dx+dz*dz, b = l.box; if (qq > 3600 && l.v === 0 && l.y === l.goal && !b.vel[1]) continue; const q = Math.sqrt(qq); const flat = Math.max(Math.abs(dx), Math.abs(dz)), on = flat < R+.2 && Math.abs(p[1]-l.y-.26) < .6 && H.grounded !== false;
    if (on) { l.t += dt; if (!l.done && l.t > .55 && l.y === l.goal) { l.goal = l.y > (l.y0+l.y1)/2 ? l.y0 : l.y1; l.done = true; say(l, 'go'); } }
    else { l.t = 0; if (l.y === l.goal) l.done = false; if (q < 26 && l.y === l.goal) { const g = Math.abs(p[1]-l.y0) < Math.abs(p[1]-l.y1) ? l.y0 : l.y1; if (g !== l.goal && (q > R+1.5 || g > l.y)) { l.goal = g; say(l, 'go'); } } }
    const rest = l.goal-l.y, s = Math.sign(rest); let v = 0; if (rest) { v = Math.min(TOP, Math.abs(l.v)+ACC*dt, Math.sqrt(2*ACC*Math.abs(rest))+.25); if (s < 0 && !on && flat < R+.6 && p[1] < l.y && p[1] > l.y-4) v = 0; }        // never comes down on his head
    let y = l.y+s*v*dt; if (Math.abs(rest) <= v*dt) { y = l.goal; if (rest) say(l, 'stop'); v = 0; } const dy = y-l.y; l.v = s*v; l.y = y; l.shift[1] = y; if (dy || b.vel[1]) { b.vel[1] = dy/dt; b.step[1] = dy; solid.move(b, l.x, y+.13, l.z, 0); } } } };
}
