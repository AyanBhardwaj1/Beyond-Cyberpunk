// The gear of the Catch rig: the sense layer drawn into the world, tools that all run on Lumen, and the ring he picks them from.
//   draw.js lines, letters, panes, solids   parts.js small machines from code   body.js arms and ribs   layer.js the sense layer   ring.js the ring   lure.js snare.js kite.js ... the tools
// Keys: hold 1..8 to aim that tool, let go to use it. X does the same with the tool in hand. Hold G for the ring, tap G for the next tool. G while aiming puts it away. G held and X: overdrive (over.js). E next to a lamp or a calm machine: the breaker (breaker.js). These two are in `tools` with slot -1.
// For other modules, all on W.gear and safe to read every frame:
//   tools [{ id, name, line (what it does), key, cost, have, built, wait 0..1 until ready again, on (out in the world), slot }]     current   aiming (tool or null)   ring { on 0..1, pick }
//   charge 0..1 of the overdrive   over 0..1 how much of it is left while it runs, else 0
//   lure null | { p, hp, v, yaw }   kite null | { p, v, battery }     prism 0..1 how far the shield is up     ear null | { p, look 0..1 } the listener: with look at 1 he sees and hears from there
//   upgrades [{ id: 'gear_lure', tool, name, cost (cells), line, have }]     one for each tool. The story sells them: they count while W.story.upgrades has one with the same id and have
//   signs { id: Float32Array of strokes x0 y0 x1 y1 ..., -1..1, y up }
//   tag(actor, secs)      shows somebody through walls even without the sense view
//   use(id, how)          use a tool from a script (story, tests). how is what the tool's own `use` takes
//   bounce(from, p, d)    for beams: where the held shield sends light that comes along d and meets it: { p, d } (shared) or null
// Machines may offer weak spots: actor.weak = [{ p: [x, y, z], r, open: 0..1 }], drawn by the sense layer.
// Events: gear { id, kind, p, ... }: pick, ready (aiming), none (not enough light), wait (not ready again), locked (not earned), plus each tool's own (see its file); id 'ring': open, close
//
// ---- a tool from another module: W.gear.add(X => tool), called once when that module is made. The ring, the keys, the price, the waiting and the sign are done here.
//   tool = { id, name: 'FADE' (capitals), line: 'What it does, 60 letters.', icon: '0 1 1 0 0 -1|-1 0 1 0' (strokes: x y x y ..., | lifts the pen, -1..1, y up), cost (Lumen), cool (seconds until ready again), slot: 0..7,
//     ready()                   the key went down                    hold(dt, secs, active)   every frame while it is held; active is false on the last one: tidy up
//     release(secs)             let go: do it. Call X.pay(tool) first, it takes the Lumen and says no by itself         away()   put away unused
//     press() -> true           (optional) the key was pressed: true if that was all, for instance to call something back
//     update(dt, real)          every frame, also when nothing is out: return early      stop()   everything away at once (he died)
//     draw(vp, right, up)       solid things      glow(vp)   light: only through X.D here      use(how)   for scripts      on   true while something of it is out in the world
//     tune, up: { name, cost (cells), line, tune: { better numbers } }   (optional) a small upgrade: while he owns it the numbers in up.tune are written over those in tune }
//   X = { W, H (the hero), D (draw.js: seg line arc flat face text tri quad mesh solid ghost), body (body.js: reach(side, point, weight), cock(side, weight) the arm drawn back to throw, hold(side, x, y, z, weight), ribs(open), own(fn) / free(), hand(side, out)),
//     pay(tool, n), tell(id, kind, p, more), shot(name, opt) hum(a, b, secs, vol) chime(i, vol) for sound, flash(p, reach, power, secs, color), foes(fn), once(key, secs), sign(id, p, size, color), layer.tag }
//   have is W.story.has(id); give the tool its own `earned: () => true` if the story does not know it.
import { createDraw } from './draw.js';
import { createBody } from './body.js';
import { createRing, SIGN, strokes } from './ring.js';
import { createLayer } from './layer.js';
import { createLure } from './lure.js';
import { createSnare } from './snare.js';
import { createKite } from './kite.js';
import { createPrism } from './prism.js';
import { createListener } from './listener.js';
import { createOver } from './over.js';
import { createBreaker } from './breaker.js';
// the eight places on the ring. A place without a maker is not built yet: it shows as locked and nothing else happens
const LIST = [['lure', 'LURE', '', createLure], ['snare', 'SNARE', '', createSnare], ['kite', 'KITE', '', createKite], ['prism', 'PRISM', '', createPrism], ['listener', 'LISTENER', '', createListener], ['fade', 'FADE', 'Light bends round you for 8 seconds. Rain and haste betray you.'], ['shards', 'SHARDS', 'Discs of hard light that bounce. Hold to mark up to three.'], ['heel', 'HEEL JETS', 'Thrust from the boots: jump again, sprint on walls, slam.']];
export function createGear(W, load) {
  const H = W.hero, D = createDraw(W), X = { W, H, D, load, real: 0 }, tools = [], KEY = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], slots = [];
  const ups = []; let upT = 0;
  const E = { upgrades: ups, tools, slots, current: null, aiming: null, charge: 0, over: 0, lure: null, kite: null, ear: null, prism: 0, ring: null, signs: SIGN, X }; X.E = E;
  // ---- shared by the tools
  X.tell = (id, kind, p = H.p, more) => W.emit('gear', { id, kind, p, ...more });
  X.pay = (tool, n = tool.cost) => { if (H.spend(n)) return true; X.tell(tool.id, 'none'); W.emit('empty', { p: H.p }); return false; };
  const seat = new Map(); let who = 'ring'; const mute = () => !W.sound?.on || !!W.sound.hears?.[who]; X.shot = (name, o) => { if (mute()) return; const m = W.sound.mix; if (!m?.shot) return; try { m.shot(name, o); } catch {} };      // our own sounds. A tool that is in W.sound.hears has its sounds made by the sound module, from the events
  X.hum = (a, b, len, v, o) => { if (mute()) return; const r = W.sound.rig; if (!r?.hum) return; try { const K = W.sound.music?.K; r.hum(K?.near ? K.near(a) : a, K?.near ? K.near(b) : b, len, v, o); } catch {} }; X.chime = (i, v, pan = 0, at = 0) => { if (mute()) return; const r = W.sound.rig; try { r?.chime?.(i, v, pan, at); } catch {} };
  X.once = (key, secs) => { const l = seat.get(key) ?? -99; if (W.time-l < secs && W.time >= l) return false; seat.set(key, W.time); return true; };
  X.flash = (p, r, power, life, color = [1, .62, .26]) => W.light.flash({ p: [p[0], p[1], p[2]], color, r, power, life });
  X.foes = fn => { for (const a of W.actors) if (a.team === 'choir' && !a.dead && !a.hidden) fn(a); };
  X.body = createBody(W, H); X.ring = createRing(X); X.layer = createLayer(X); E.ring = X.ring; E.tag = X.layer.tag;
  const add = E.add = (make, slot) => { const t = typeof make === 'function' ? make(X) : make, n = t.slot ?? slot, old = tools.findIndex(o => o.id === t.id || o === slots[n]); t.slot = n ?? -1; t.key = KEY[n] ?? ''; t.wait = 0; t.cool ??= 1; t.cost ??= 0; t.line ??= ''; t.on ??= false; t.built ??= true; if (t.icon) SIGN[t.id] = strokes(t.icon); SIGN[t.id] ??= strokes('0 .5 .5 0 0 -.5 -.5 0 0 .5'); Object.defineProperty(t, 'have', { get: () => t.built && (t.earned ? t.earned() : W.story?.has?.(t.id) ?? true) }); if (old >= 0) { if (E.current === tools[old]) E.current = t; tools[old] = t; } else tools.push(t); if (n >= 0) slots[n] = t; X[t.id] = t; if (t.up) { const id = 'gear_'+t.id, u = { id, tool: t.id, name: t.up.name, cost: t.up.cost, line: t.up.line, have: false }, i = ups.findIndex(q => q.id === id); u.base = {}; for (const k in t.up.tune) u.base[k] = t.tune[k]; if (i >= 0) ups[i] = u; else ups.push(u); } return t; };
  // small upgrades, bought with cells: better numbers for a tool, for as long as the story says that he has them
  const improve = () => { const S = W.story?.upgrades; for (const u of ups) { const have = !!S?.find?.(q => q.id === u.id)?.have; if (have === u.have) continue; u.have = have; const t = X[u.tool]; Object.assign(t.tune, have ? t.up.tune : u.base); } };
  LIST.forEach(([id, name, line, make], n) => add(make ?? { id, name, line, built: false, update() {} }, n));
  for (const make of [createOver, createBreaker]) add(make); E.current = tools[0]; E.bounce = (from, p, d) => X.prism.bounce?.(from, p, d) ?? null; E.use = (id, how) => { who = id; return X[id]?.use?.(how); };

  // ---- which tool, and what the hand does with it
  const I = W.input; let via = '', held = 0, gT = -1;
  E.pick = t => { who = 'ring'; if (E.current !== t) { E.current = t; X.tell(t.id, 'pick'); X.shot('tick', { gain: .22, rate: 1.25+t.slot*.07, wet: .1 }); } };
  const busy = () => H.hp <= 0 || W.state !== 'play' || (H.act && !H.act.free && !H.act.gear);
  const start = (t, key) => { who = 'ring'; if (!t.have) { X.tell(t.id, 'locked'); X.shot('tick', { gain: .2, rate: .6 }); return; } E.pick(t); who = t.id; if (t.press?.() === true) return; who = 'ring'; if (t.wait > 0) { X.tell(t.id, 'wait'); X.shot('tick', { gain: .16, rate: .7 }); return; } if (busy()) return; E.aiming = t; via = key; held = 0; who = t.id; t.ready?.(); X.tell(t.id, 'ready'); };
  const drop = use => { const t = E.aiming; if (!t) return; E.aiming = null; who = t.id; t.hold?.(0, held, false); if (use) t.release(held); else t.away?.(); };
  X.drop = () => drop(false);
  function hands(real, dt) {
    const t = E.aiming; if (t) { held += real; if (busy() && !t.keeps) return drop(false); if (I.hit('gear')) { gT = -1; return drop(false); } who = t.id; t.hold?.(dt, held, true); if (!I.down(via)) drop(true); return; }
    if (X.kite.flying) { who = 'kite'; X.kite.keys(KEY, I); return; }
    for (let i = 0; i < slots.length; i++) if (I.hit(KEY[i])) return start(slots[i], KEY[i]); if (I.hit('aim')) { if (I.down('gear') && X.overdrive) { if (X.ring.open) X.ring.stop(); gT = -1; who = 'overdrive'; X.overdrive.fire(); return; } return start(E.current, 'aim'); }
    if (I.hit('gear')) gT = 0; if (gT >= 0) { who = 'ring'; if (I.down('gear')) { gT += real; if (gT > .17 && !X.ring.open) X.ring.start(E.current.slot); } else { if (X.ring.open) { const n = X.ring.stop(); if (n >= 0 && slots[n].have) E.pick(slots[n]); } else for (let i = 1; i < slots.length; i++) { const n = slots[(E.current.slot+i)%slots.length]; if (n.have) { E.pick(n); break; } } gT = -1; } }
  }
  const reset = () => { drop(false); if (X.ring.open) X.ring.stop(); gT = -1; for (const t of tools) t.stop?.(); X.body.clear(); };
  W.on('died', reset); W.on('respawn', reset); X.reset = reset;

  // one broken tool must never stop the game: the first error is reported and the gear is put away
  let off = false; const safe = fn => (...a) => { if (off) return; try { fn(...a); } catch (e) { off = true; console.error('gear is off:', e); try { reset(); } catch {} } };
  E.update = safe(dt => {
    const real = X.real = Math.min(.05, dt/(W.slow*(W.freeze > 0 ? .02 : 1))); if ((upT -= real) <= 0) { upT = .5; improve(); } hands(real, dt); who = 'ring'; X.ring.update(real, dt); for (const t of tools) { who = t.id; if (t.wait > 0) t.wait = Math.max(0, t.wait-dt/t.cool); t.update(dt, real); } X.layer.update(dt, real); X.body.update(dt, real); });
  E.draw = safe((vp, right, top) => { X.body.draw(D, vp); for (const t of tools) t.draw?.(vp, right, top); });
  E.glow = safe((vp, right, top) => { D.begin(vp, right, top); for (const t of tools) t.glow?.(vp); X.layer.glow(vp); X.body.glow(D); X.ring.glow(vp); D.end(vp); });
  { const cam = H.camera; H.camera = real => { if (!off && (X.kite.flying && X.kite.camera(real) || X.listener.looking && X.listener.camera(real))) return; cam(real); if (!off) { X.kite.after?.(); X.listener.after?.(); } }; }      // while he flies the kite or looks through the listener
  return E;
}
