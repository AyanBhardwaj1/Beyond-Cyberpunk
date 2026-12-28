// Meridian Lift's machines. Every one of them was built to help somebody.
//   W.foes.spawn('warden', p, { yaw, calm, route }) -> actor or null      p is where it hovers or stands. calm: patrols until it finds him, else it has already seen him
//   W.foes.remove(actor)   W.foes.clear()   W.foes.list   W.foes.has(kind)   W.foes.stats { draws, tris }
//   an actor has dead (beaten, its ending may still be playing) and gone (no longer there). Combat's 'down' event is sent when it is beaten
//   event 'machine' { kind, what, k, p, actor } for sound: fan, gust, reach, crash, land, step ...
import { rng } from '../engine/math.js';
import { createSkin } from './skin.js';
import { createGlow } from './glow.js';
import { createWarden } from './warden.js';
import { createMule } from './mule.js';
import { createNeedle } from './needle.js';
import { createRoam } from './roam.js';
import { MOVES } from './tune.js';
const MAKE = { warden: createWarden, mule: createMule, needle: createNeedle };
export async function createFoes(W, load) {
  const skin = await createSkin(W, load), glow = createGlow(W), list = [], X = { W, skin, glow, list, rand: rng(9071), quiet: 0, turn: { who: null, until: 0 }, usedAt: -9, used: () => W.time-X.usedAt < .28 && !!(X.usedAt = -9) }; for (const k in MAKE) if (skin.info[k]) await skin.get(k);
  // boxes that move with a machine and can be stood on. The world never forgets a box, so they are lent out and taken back
  const boxes = []; X.box = (x, y, z, kind) => { let b = boxes.find(q => q.gone); if (!b) { b = W.city.solid.add({ c: [0, -500, 0], h: [x, y, z], yaw: 0, kind, moving: true, vel: [0, 0, 0] }); boxes.push(b); } b.gone = b.off = false; b.h[0] = x; b.h[1] = y; b.h[2] = z; b.kind = kind; b.vel[0] = b.vel[1] = b.vel[2] = 0; W.city.solid.move(b, 0, -500, 0, b.yaw+1e-6); return b; }; X.free = b => { b.gone = b.off = true; };
  for (const k in MOVES) { const m = MOVES[k]; m.name = k; m.clip ??= k; W.combat.moves[k] ??= m; }
  const F = { list, stats: skin.stats, X, has: k => !!MAKE[k] && !!skin.info[k],
    spawn(kind, p, o = {}) { if (!F.has(kind)) return null; const m = MAKE[kind](X, p, o); list.push(m); W.actors.push(m.a); W.ai.torches.push(m.a.torch); return m.a; },
    remove(a) { const i = list.findIndex(m => m.a === a); if (i < 0) return; const m = list[i]; m.leave?.(); m.glowing(false); list.splice(i, 1); let k = W.actors.indexOf(a); if (k >= 0) W.actors.splice(k, 1); k = W.ai.torches.indexOf(a.torch); if (k >= 0) W.ai.torches.splice(k, 1); a.gone = true; a.dead = true; a.act = null; if (X.turn.who === m) X.turn.who = null; },
    clear() { while (list.length) F.remove(list[list.length-1].a); },
    update(dt) { if (W.input.hit('use')) X.usedAt = W.time; for (let i = list.length-1; i >= 0; i--) { const m = list[i]; m.update(dt); m.shine(dt); if (m.over) F.remove(m.a); } roam.update(dt); },
    draw(vp) { if (!list.length) return; skin.begin(); for (const m of list) if (!m.a.hidden) skin.draw(vp, m.draw); },
    glow(vp, right, up) { if (!list.length) return; glow.begin(); glow.look(right, up); for (const m of list) m.signs?.(glow); glow.draw(vp); } };
  const roam = createRoam(X, F); F.roam = roam;
  W.on('hurt', e => { const m = e.from?.foe?.machine; if (m) m.landed?.(); }); W.on('respawn', () => { for (const m of list) m.settle?.(); X.turn.who = null; });
  return F;
}
