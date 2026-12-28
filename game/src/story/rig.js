// Six changes to the rig, fitted by Bel, paid in cells. Each one changes what a thing he already does can be used for.
// Behind them come the improvements the tools bring along: W.gear.upgrades and W.skiff.upgrades [{ id, tool, name, cost, line }], each for sale once its tool is his.
import { hyp } from './len.js';
const LIST = [
  { id: 'quiet', name: 'Quiet Hands', cost: 3, line: 'A silent takedown puts out the lamps around it for a while.' },
  { id: 'line', name: 'Long Line', cost: 3, line: 'The catch line reaches three times as far for somebody who is falling.' },
  { id: 'breath', name: 'Second Breath', cost: 4, line: 'A perfect parry also dazzles the next one who meant to strike.' },
  { id: 'tail', name: 'Tailwind', cost: 4, line: 'Every fifth lamp skimmed in a row throws him forward.' },
  { id: 'image', name: 'After-image', cost: 5, line: 'A dash leaves his light behind. They strike at that.' },
  { id: 'beat', name: 'Downbeat', cost: 5, line: 'Every fourth blow on the beat goes through everybody near.' },
];
export function createRigWork(W, X) {
  const H = W.hero, R = {}, has = id => X.save.rig.includes(id), AMBER = [2.2, 1.05, .3], images = [], dark = []; let beats = 0, reach = 0, busy = false; const flat = (a, b) => hyp(a[0]-b[0], a[2]-b[2]);
  for (const u of LIST) X.S.upgrades.push({ ...u, have: false, can: false });
  const adopt = () => { for (let i = X.S.upgrades.length-1; i >= 0; i--) { const u = X.S.upgrades[i]; if (u.tool && !has(u.id) && !X.S.has(u.tool)) X.S.upgrades.splice(i, 1); } for (const u of [...(W.gear?.upgrades ?? []), ...(W.skiff?.upgrades ?? [])]) if (u?.id && !X.S.upgrades.some(q => q.id === u.id) && (has(u.id) || !u.tool || X.S.has(u.tool))) X.S.upgrades.push({ id: u.id, name: u.name, cost: u.cost, line: u.line, tool: u.tool, have: false, can: false }); };
  R.has = has; R.look = () => { adopt(); for (const u of X.S.upgrades) { u.have = has(u.id); u.can = !u.have && X.save.cells >= u.cost; } reach ||= X.cast.reach; X.cast.reach = has('line') ? reach*3 : reach; };
  R.buy = id => { const u = X.S.upgrades.find(q => q.id === id); if (!u || u.have || X.save.cells < u.cost) return false; X.save.cells -= u.cost; X.save.rig.push(id); X.S.cells = X.save.cells; R.look(); X.write(); X.tell('upgrade', { entry: u }); X.changed(); return true; };
  R.clear = () => { for (const i of images) i.t = 0; for (const d of dark.splice(0)) for (const [l, c] of d.l) l.charge = c; };
  const next = (from, r, but) => { let best = null, bd = r; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a === but || a.stun > 0 || Math.abs(a.p[1]-from[1]) > 2.5) continue; const d = flat(a.p, from)-(a.act?.move ? 4 : 0); if (d < bd) { bd = d; best = a; } } return best; };
  W.on('parry', e => { if (!e.perfect || !has('breath')) return; const b = next(H.p, 7.5, e.from); if (!b) return; const x = b.p[0]-H.p[0], z = b.p[2]-H.p[2], d = hyp(x, z) || 1; b.blind = 1.8; W.combat.stagger(b, 1.5, x/d, z/d); W.fx?.spark?.('parry', [b.p[0], b.p[1]+1.4, b.p[2]], [-x/d, 0, -z/d]); W.light.flash({ p: [b.p[0], b.p[1]+1.5, b.p[2]], color: [1, .72, .34], r: 7, power: 26, life: .3 }); });
  W.on('takedown', e => { if (!has('quiet') || !e.p) return; const l = []; for (const q of W.city.lamps) if (q.charge > .05 && q.kind !== 'window' && flat(q.p, e.p) < 14 && Math.abs(q.p[1]-e.p[1]) < 14) { l.push([q, q.charge]); q.charge = 0; } if (l.length) { dark.push({ t: 16, l }); W.fx?.wave?.(e.p, 15, 18, [.10, .5, .62], { width: 1.1 }); } });
  W.on('dash', e => { if (!has('image') || !e.paid) return; images.push({ t: 1.5, p: [e.p[0], e.p[1], e.p[2]], q: 0 }); W.emit('noise', { p: [...e.p], loud: .35, kind: 'image' }); for (const a of W.actors) if (a.team === 'choir' && !a.dead && !a.foe && flat(a.p, e.p) < 7.5 && Math.abs(a.p[1]-e.p[1]) < 2.5 && a.mode === 'fight') { a.blind = Math.max(a.blind ?? 0, 1.25); W.ai.brain.look(a, [e.p[0], e.p[1]+1.3, e.p[2]], 1.3); } });
  W.on('skim', e => { if (!has('tail') || !e.chain || e.chain%5) return; const F = H.move.F; if (H.state === 'glide') F.speed = Math.min(44, F.speed+11); else { const s = hyp(H.v[0], H.v[2]) || 1; H.v[0] *= 1+8/s; H.v[2] *= 1+8/s; H.v[1] = Math.max(H.v[1], 7); } H.shake?.(.2, [0, 0, 1]); W.fx?.wave?.(H.p, 12, 40, AMBER, { width: .8 }); });
  W.on('hit', e => { if (busy || !has('beat') || e.from !== H || !e.beat || ++beats%4) return; busy = true; const p = e.to?.p ?? H.p; W.fx?.wave?.(p, 8, 24, AMBER, { width: 1.2 }); for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a === e.to) continue; const x = a.p[0]-p[0], z = a.p[2]-p[2], d = hyp(x, z) || 1; if (d < 6.5 && Math.abs(a.p[1]-p[1]) < 2) W.combat.hit(H, a, { move: 'downbeat', damage: 12, push: 4, lift: 1.5, stun: .9, kind: 'heavy', quiet: true, dir: [x, 0, z] }); } busy = false; });
  // the light he left behind: a standing line that thins out
  const a3 = [0, 0, 0], b3 = [0, 0, 0]; R.update = dt => { for (let i = images.length-1; i >= 0; i--) { const m = images[i]; m.t -= dt; if (m.t <= 0) { images.splice(i, 1); continue; } a3[0] = b3[0] = m.p[0]; a3[2] = b3[2] = m.p[2]; a3[1] = m.p[1]+.1; b3[1] = m.p[1]+1.8; W.fx?.line?.(a3, b3, AMBER, .10*m.t); if ((m.q -= dt) < 0) { m.q = .16; W.light.flash({ p: [m.p[0], m.p[1]+1.1, m.p[2]], color: [1, .6, .22], r: 5, power: 9*m.t, life: .2 }); } }
    for (let i = dark.length-1; i >= 0; i--) { const d = dark[i]; d.t -= dt; if (d.t > 0) { for (const q of d.l) q[0].charge = Math.min(q[0].charge, .03); } else { for (const [l, c] of d.l) l.charge = Math.max(l.charge, c); dark.splice(i, 1); } } };
  return R;
}
