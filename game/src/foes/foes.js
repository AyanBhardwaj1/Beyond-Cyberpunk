// Meridian Lift's machines. Every one of them was built to help somebody.
//   W.foes.spawn('warden', p, { yaw, calm, route }) -> actor or null      p is where it hovers or stands. calm: patrols until it finds him, else it has already seen him
//   W.foes.remove(actor)   W.foes.clear()   W.foes.list   W.foes.has(kind)   W.foes.stats { draws, tris }
//   await W.foes.ready()   all models are there (they come by themselves 1.5 s after the start; a mission or a picture that needs one at once waits for this)
//   W.foes.conductor(p, { phase }) and W.foes.cradle(p, { phase }) start a boss at p, from phase 1, 2 or 3 -> { phase, done, lost, stop(), actor }, or null. See the top of conductor.js and cradle.js
//   an actor has dead (beaten, its ending may still be playing) and gone (no longer there). Combat's 'down' event is sent when it is beaten
//   box.foe: true on a box that is the body of a machine (the Mule's back). Whoever shoots skips it and asks actor.foe.line instead
//   blows from gadgets and out of the air: actor.foe.line, W.foes.mark, W.foes.ram, see the top of hits.js
//   event 'machine' { kind, what, k, p, actor } for sound: fan, gust, reach, crash, land, step ...
import { rng } from '../engine/math.js';
import { createSkin } from './skin.js';
import { createGlow } from './glow.js';
import { createWarden } from './warden.js';
import { createMule } from './mule.js';
import { createNeedle } from './needle.js';
import { createConductor } from './conductor.js';
import { createCradle } from './cradle.js';
import { createRoam } from './roam.js';
import { MOVES } from './tune.js';
import { mark, samehit, createRam } from './hits.js';
const MAKE = { warden: createWarden, mule: createMule, needle: createNeedle };
export async function createFoes(W, load) {
  const skin = await createSkin(W, load), glow = createGlow(W), list = [], bosses = [], X = { W, skin, glow, list, rand: rng(9071), quiet: 0, turn: { who: null, until: 0 }, usedAt: -9, used: () => W.time-X.usedAt < .28 && !!(X.usedAt = -9) }; if (skin.info.warden) await skin.get('warden'); let coming = null; const ready = () => coming ??= (async () => { let all = true; for (const k of ['mule', 'needle', 'stage', 'cradle']) if (skin.info[k]) await skin.get(k).catch(() => { all = false; }); if (!all) coming = null; return all; })();      // the others arrive while he is already playing
  // boxes that move with a machine and can be stood on. The world never forgets a box, so they are lent out and taken back
  const boxes = []; X.box = (x, y, z, kind) => { let b = boxes.find(q => q.gone); if (!b) { b = W.city.solid.add({ c: [0, -500, 0], h: [x, y, z], yaw: 0, kind, moving: true, vel: [0, 0, 0], foe: false }); boxes.push(b); } b.gone = b.off = b.foe = false; b.h[0] = x; b.h[1] = y; b.h[2] = z; b.kind = kind; b.vel[0] = b.vel[1] = b.vel[2] = 0; W.city.solid.move(b, 0, -500, 0, b.yaw+1e-6); return b; }; X.free = b => { b.gone = b.off = true; };
  for (const k in MOVES) { const m = MOVES[k]; m.name = k; m.clip ??= k; W.combat.moves[k] ??= m; }
  const F = { list, mark, ram: createRam(W), stats: skin.stats, X, ready, has: k => !!MAKE[k] && !!skin.info[k], here: k => skin.has(k),      // has: it exists. here: its model has arrived, so it can be seen
   
    spawn(kind, p, o = {}) { if (!F.has(kind)) return null; if (!skin.has(kind)) ready(); const m = MAKE[kind](X, p, o), own = m.a.foe.struck; 
      // the wave of his landing does not hit again what he has just flown into. After a blow from a gadget or out of the air, the machine's own answer to it
      m.a.foe.struck = (f, k, dx, dz) => { if (samehit(m.a, k, W.time)) return false; const met = own(f, k, dx, dz); if (met && k.by && !m.a.dead) { m.shot(k, dx, dz); if (k.charm === 'flash') m.a.foe.react('dazzled', 1.2, dx, dz); } return met; }; list.push(m); W.actors.push(m.a); W.ai.torches.push(m.a.torch); return m.a; },
    remove(a) { const i = list.findIndex(m => m.a === a); if (i < 0) return; const m = list[i]; m.leave?.(); m.glowing(false); list.splice(i, 1); let k = W.actors.indexOf(a); if (k >= 0) W.actors.splice(k, 1); k = W.ai.torches.indexOf(a.torch); if (k >= 0) W.ai.torches.splice(k, 1); a.gone = true; a.dead = true; a.act = null; if (X.turn.who === m) X.turn.who = null; },
    conductor(p, o) { if (!W.figures.defs.choir_conductor) return null; const b = createConductor(X, p, o); bosses.push(b); return b; }, cradle(p, o) { const b = createCradle(X, p, o); if (b) bosses.push(b); return b; }, bosses,
    drop(b) { const i = bosses.indexOf(b); if (i >= 0) bosses.splice(i, 1); },
    clear() { while (bosses.length) bosses[bosses.length-1].stop(); while (list.length) F.remove(list[list.length-1].a); },
    update(dt) { if (W.input.hit('use')) X.usedAt = W.time; for (let i = list.length-1; i >= 0; i--) { const m = list[i], e = W.cam.p, q = m.a.p; if (m.a.asleep) { if (!m.naps) nap(m); continue; } m.naps = false; const  d = Math.sqrt((q[0]-e[0])**2+(q[1]-e[1])**2+(q[2]-e[2])**2); m.every = d < 30 ? 0 : d < 60 ? 1/30 : .1; m.update(dt); m.shine(dt); if (m.over) F.remove(m.a); } for (let i = bosses.length-1; i >= 0; i--) bosses[i].update(dt); if (!bosses.length) roam.update(dt); },
    draw(vp) { if (!list.length && !bosses.length) return; skin.begin(); for (const b of bosses) b.draw?.(vp); for (const m of list) if (!m.a.hidden) skin.draw(vp, m.draw); },
    glow(vp, right, up) { if (!list.length && !bosses.length) return; glow.begin(); glow.look(right, up); for (const m of list) if (!m.a.hidden) m.signs?.(glow); for (const b of bosses) b.signs?.(glow); glow.draw(vp); } };
  // free roaming puts far crimes to sleep (asleep, hidden): the machine stands still where it is, with no blow in the air, no light and nobody waiting for its turn
  const nap = m => { m.naps = true; if (m.a.act) m.settle?.(); if (X.turn.who === m) X.turn.who = null; m.a.v[0] = m.a.v[1] = m.a.v[2] = 0; m.a.torch.on = 0; m.glowing(false); };
  X.F = F; const roam = createRoam(X, F); F.roam = roam;
  W.on('hurt', e => { const m = e.from?.foe?.machine; if (m) m.landed?.(); }); W.on('respawn', () => { for (const m of list) m.settle?.(); X.turn.who = null; });
  setTimeout(ready, 1500); return F;
}
