// Lantern Ward: loads the built district, owns collision, lamps, block power and places. Drawing lives in draw.js.
import { Solid } from '../engine/solid.js';
import { createDraw } from './draw.js';
const T = { f4: Float32Array, u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array };
export async function createCity(W, load, dir = './assets/city/') {
  const H = await load.json(dir+'ward.json'), bin = await load.bytes(dir+'ward.bin', H.bytes), A = {};
  for (const k in H.arrays) { const [o, n, t, w] = H.arrays[k]; A[k] = new T[t](bin, o, n); A[k].width = w; }
  const solid = new Solid(), S = A.solid, K = A.solidKind, block = b => b === 255 ? -1 : b;
  for (let i = 0, n = S.length/7; i < n; i++) { const o = i*7; solid.add({ c: [S[o], S[o+1], S[o+2]], h: [S[o+3], S[o+4], S[o+5]], yaw: S[o+6], kind: H.kinds[K[i*2]], block: block(K[i*2+1]) }); }
  const lamps = [], L = A.lamp; for (let i = 0, n = L.length/11; i < n; i++) { const o = i*11; lamps.push({ id: i, p: [L[o], L[o+1], L[o+2]], n: [L[o+3], L[o+4], L[o+5]], color: [L[o+6], L[o+7], L[o+8]], r: L[o+9], gain: L[o+10], power: 1, charge: 1, kind: H.lampKinds[A.lampKind[i*2]], block: block(A.lampKind[i*2+1]) }); }
  const blocks = H.blocks.map((b, id) => ({ id, ...b, power: 1, lamps: lamps.filter(l => l.block === id) })); for (const b of blocks) b.total = b.lamps.reduce((s, l) => s+l.gain, 0) || 1;
  // lamps in a coarse hash, so a query touches only a few lists
  const CELL = 16, OFF = 32, grid = Array.from({ length: 4096 }, () => null), at = (x, z) => (Math.min(63, Math.max(0, x+OFF))*64)+Math.min(63, Math.max(0, z+OFF)); for (const l of lamps) { const k = at(Math.floor(l.p[0]/CELL), Math.floor(l.p[2]/CELL)); (grid[k] ??= []).push(l); }
  // one lamp's share at a point; a lamp behind a wall does not count. The ray stops short of the lamp, which sits in its housing
  let at0 = null, sum = 0; const end = [0, 0, 0], lit = l => { if (l.power < .02) return; const p = at0, x = l.p[0]-p[0], y = l.p[1]-p[1], z = l.p[2]-p[2], q = x*x+y*y+z*z, r2 = l.r*l.r; if (q >= r2) return; const w = 1-q*q/(r2*r2), v = l.power*l.gain*w*w/(q+6)*.30; if (v < .004) return; const d = Math.sqrt(q), k = Math.max(0, 1-.55/(d+1e-6)); end[0] = p[0]+x*k; end[1] = p[1]+y*k; end[2] = p[2]+z*k; if (d > .8 && W.light.clear && !W.light.clear(p, end)) return; sum += v; };
  const C = { solid, lamps, blocks, spawn: { p: [...H.spawn.p], yaw: H.spawn.yaw }, bounds: H.bounds, header: H, arrays: A, lampPower: new Uint8Array(Math.ceil((lamps.length+160)/256)*256).fill(255), dirty: true,
    points: { perches: H.perches, patrols: H.patrols, encounters: H.encounters, vents: H.vents, patrolBlock: H.patrolBlock, encounterKind: H.encounterKind, encounterBlock: H.encounterBlock },
    eachLamp(p, R, fn) { const x0 = Math.floor((p[0]-R)/CELL), x1 = Math.floor((p[0]+R)/CELL), z0 = Math.floor((p[2]-R)/CELL), z1 = Math.floor((p[2]+R)/CELL); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const l = grid[at(x, z)]; if (l) for (let i = 0; i < l.length; i++) fn(l[i]); } },
    // a lamp that is not part of the bake (decks and signs of the upper city): it can be seen by, drained and restored like any other. Returns it, or null when the table is full
    addLamp({ p, n = [0, -1, 0], color, r, gain, kind = 'lamp', block = -1 }) { if (lamps.length >= C.lampPower.length) return null; const l = { id: lamps.length, p: [...p], n: [...n], color: [...color], r, gain, power: 1, charge: 1, kind, block, extra: true }; lamps.push(l); (grid[at(Math.floor(p[0]/CELL), Math.floor(p[2]/CELL))] ??= []).push(l); const b = blocks[block]; if (b) { b.total = (b.lamps.length ? b.total : 0)+gain; b.lamps.push(l); } C.dirty = true; return l; },
    blockAt(p) { let b = null, d = 1e9; for (const k of blocks) { const r = k.rect, x = Math.max(r[0]-p[0], 0, p[0]-r[2]), z = Math.max(r[1]-p[2], 0, p[2]-r[3]), q = x*x+z*z; if (q < d) { d = q; b = k; } } return b; },
    // how lit a point is, 0 dark to 1 bright, for stealth
    lightAt(p) { at0 = p; sum = .05; C.eachLamp(p, 20, lit); return Math.min(1, sum); },
    update(dt) {
      C.crate?.update(dt);
      let ch = false;
      for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; if (l.charge < 1) l.charge = Math.min(1, l.charge+dt*.016); if (l.power !== l.charge) { l.power = Math.abs(l.charge-l.power) < .004 ? l.charge : l.power+(l.charge-l.power)*Math.min(1, dt*7); const v = Math.round(l.power*255); if (v !== C.lampPower[i]) { C.lampPower[i] = v; ch = true; } } }
      if (ch || C.dirty) { C.dirty = true; for (const b of blocks) { let s = 0; for (const l of b.lamps) s += l.power*l.gain; b.power = b.lamps.length ? s/b.total : 1; } }
    } };
  const D = await createDraw(W, load, C, dir); C.draw = D.draw; C.prepare = D.prepare; C.after = D.after; C.drawDepth = D.drawDepth; C.stats = D.stats; C.crate = D.crates;
  return C;
}
