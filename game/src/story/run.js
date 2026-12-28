// Plays a mission. A mission is a list of stages, and every stage is a checkpoint:
//   { id, name, line, place, p, r, call: [lines], cells, rides (the skiff may come), stages: [{ at: [x,y,z,yaw], fly: speed, lumen, set(M) {..}, *run(M) {..} }] }
// run is a generator: `yield` waits a frame, `yield*` waits for one of the conditions below. A stage can always be started cold: set(M) puts the
// people and things it needs in place when they are not there (after a retry, or when a saved night goes on).
//   yield* M.reach(p, r, {secs, late})  M.wait(secs)  M.until(fn, secs)  M.hear(lines)  M.catches(a)  (wider and slower after every miss)  M.setDown(a, p, r)  M.hold(p, text, secs, r)
//   yield* M.beaten(list)  M.chase(a, ..)  M.found(p, r)  M.drained(block)       M.fail(text) goes back to the checkpoint; M.guard(fn) runs every frame
import { clamp } from '../engine/math.js';
import { hyp } from './len.js';
const dist = (a, b) => hyp(a[0]-b[0], a[1]-b[1], a[2]-b[2]), flat = (a, b) => hyp(a[0]-b[0], a[2]-b[2]);
// catching somebody who falls: metres the line reaches farther in the air, at the first try, the second, the third and after that. With it time slows from farther away and for longer, and they fall slower and drift to him more
const HELP = [1.2, 2.8, 5.5, 8];
export function createRun(W, X) {
  const H = W.hero, { cast, radio } = X, R = { on: null, stage: 0, goal: null, busy: false, t: 0 }; let gen = null, scope = null, kept = [], lasts = [], data = {}, fresh = true, failed = '', fading = null, muteT = 0, far = 0, best = 1e9, missed = 0;

  // ---- moving him: a short blink of dark, borrowed from the hero's own way back from the water
  // A start in the air is for somebody who can glide. Whoever cannot begins on a roof below that line: flat, open sky, room to run the way he looks. As near and as high as it can be had, but no tower
  const below = [0, 0, 0], ahead = [0, 0, 0], UP = [0, 1, 0]; function roof(at) { const { solid, bounds: B } = W.city, yaw = at[3] ?? H.yaw, s = Math.sin(yaw), c = Math.cos(yaw); let best = null, bs = -1e9; ahead[0] = s; ahead[2] = c;
    for (let k = 0; k < 220; k++) { const r = Math.sqrt(k)*2.7, x = at[0]+Math.cos(k*2.4)*r, z = at[2]+Math.sin(k*2.4)*r; if (B && (x < B[0]+5 || x > B[2]-5 || z < B[1]+5 || z > B[3]-5)) continue; const g = solid.ground(x, at[1], z, at[1]+10); if (!g || g.box.moving || !(g.box.kind === 'building' || g.box.kind === 'street' || g.box.kind === 'bridge')) continue;
      const y = g.p[1]; let flat = 0; for (let q = 0; q < 6; q++) { const h = solid.ground(x+Math.cos(q*1.047)*1.1, y+.5, z+Math.sin(q*1.047)*1.1, 1.2); if (h && Math.abs(h.p[1]-y) < .25) flat++; } if (flat < 6) continue; below[0] = x; below[1] = y+1.4; below[2] = z; if (solid.ray(below, UP, 40)) continue;
      const way = solid.ray(below, ahead, 24)?.t ?? 24, v = way*.5-r*.35-Math.abs(y-32)*.45; if (v > bs) { bs = v; best = [x, y, z, yaw]; } } return best; }
  R.place = (at, fly = 0) => { if (fly && H.suit?.glide === false) { const q = roof(at); if (q) { at = q; fly = 0; } } const M = H.move, s = M.safe, g = fly ? null : W.city.solid.ground(at[0], at[1]+1.2, at[2], 4); if (!fly) { s.p[0] = at[0]; s.p[1] = g ? g.p[1] : at[1]; s.p[2] = at[2]; } s.yaw = at[3] ?? H.yaw; M.toSafe(); H.act = null; H.stun = 0;
    if (fly) { const F = M.F, y = s.yaw; H.p[0] = at[0]; H.p[1] = at[1]; H.p[2] = at[2]; H.yaw = y; H.v[0] = Math.sin(y)*fly; H.v[1] = -.1*fly; H.v[2] = Math.cos(y)*fly; H.grounded = false; const wings = H.suit?.glide !== false; H.state = wings ? 'glide' : 'air'; H.gliding = wings; H.above = 40; M.S.t = 0; M.S.padGlide = false; M.S.flapWait = .2; F.heading = y; F.path = -.1; F.speed = fly; F.bank = 0; F.open = 1; F.stall = 0; if (wings) W.emit('glide', { on: true, p: H.p }); }
    H.cam.behind(); };
  R.blink = fn => { if (fading) return; fading = fn; H.move.wet = false; H.move.lost = H.tune.recover.time; };
  W.on('respawn', e => { if (fading && e?.fall) { const f = fading; fading = null; H.lumen = Math.min(100, H.lumen+H.tune.recover.cost); f(); return; } if (e?.fall || !R.on) return; fading = null; restart(); });       // back from being beaten: the checkpoint, not the nearest roof
  W.on('died', () => { if (R.on) { radio.hush(); failed = ''; R.busy = true; } });

  // ---- the ward keeps its own trouble away while a mission runs
  R.mute = on => { for (const e of W.ai.encounters) { if (!on) { if (e.muted) { e.muted = false; if (e.state === 'off') e.state = 'wait'; } continue; } if (e.state === 'wait') { e.state = 'off'; e.muted = true; } else if (e.state === 'set' || e.state === 'done') { const d = flat(e.p, H.p); if (!e.group || e.told && d < 60 && e.group.list.some(a => !a.dead && a.mode === 'fight')) continue; if (d < 45 && !e.group.list.every(a => a.dead || W.ai.civs.hidden(a.p))) continue; for (const a of [...e.group.list]) W.ai.remove(a); if (e.captive) { W.ai.remove(e.captive); e.captive = null; W.ai.rescue = null; } const i = W.ai.groups.indexOf(e.group); if (i >= 0) W.ai.groups.splice(i, 1); e.group = null; e.state = 'off'; e.muted = true; } } };

  const newScope = () => ({ off: [], guards: [], actors: [], undo: [] });
  const close = s => { for (const f of s.off) f(); for (const f of s.undo.splice(0)) f(); s.off.length = s.guards.length = 0; };
  const M = {
    W, H, X, cast, d: null, get t() { return R.t; }, get stage() { return R.stage; }, get fresh() { return fresh; },       // fresh: false after a retry, when what was said has been heard
     dist, flat, clamp,
    on(n, f) { scope.off.push(W.on(n, f)); }, guard(f) { scope.guards.push(f); return f; }, undo(f) { scope.undo.push(f); }, last(f) { lasts.push({ f, k: R.stage }); },
    fail(text) { if (!failed && !R.busy) failed = text || 'Again.'; },
    say(l, o) { radio.say(l, o); }, hush() { radio.hush(); }, voice(name, a) { radio.who.set(name, a); if (a) a.voice = name; },
    goal(text, p, more) { R.goal = p ? { text, p } : text ? { text, p: null } : null; far = 0; best = 1e9; W.emit('objective', { text, state: 'start', p, ...more }); X.changed(); },
    done(text = '') { R.goal = null; W.emit('objective', { text, state: 'done' }); X.changed(); },
    // turned towards him while they talk
    attend(a) { cast.face(a, H.p); eye[0] = H.p[0]; eye[1] = H.p[1]+1.6; eye[2] = H.p[2]; cast.look(a, eye, .5); },
    // the lights of a block, held down until the stage ends
    dark(id) { const l = W.city.lamps.filter(q => q.block === id); let t = 0; scope.guards.push(dt => { if ((t -= dt) < 0) { t = .3; for (const q of l) q.charge = 0; } }); },
    // a machine, if the ward has them; people of the Choir if not. Always a list
    machine(kind, p, { yaw = 0, at = p, instead = ['choir_lantern', 'choir_blade', 'choir_blade'], ...o } = {}) { const a = W.foes?.spawn?.(kind, p, { yaw, ...o }); if (a) { X.meet(kind); return [track(a)]; } return instead.map((f, i) => M.foe(f, M.stand([at[0]+Math.sin(i*2.1)*1.8, at[1], at[2]+Math.cos(i*2.1)*1.8], 4), { yaw })); },
    // the fight is over although somebody still stands
    calm(l) { W.ai.brain.settle(); for (const a of l) if (!a.dead && !a.gone && !a.foe) { a.act = null; a.stun = 0; a.scripted = true; a.alert = 0; a.mode = 'calm'; a.peace = true; cast.stop(a); } },
    // somebody or something this mission needs, made once and found again by name
    who(key, make) { const a = data[key]; if (a && !a.gone) return a; const b = data[key] = make(); track(b); return b; }, get(key) { return data[key]; }, set(key, v) { data[key] = v; return v; }, forget(key) { const a = data[key]; if (a?.remove) a.remove(); else if (a?.figure) cast.remove(a); delete data[key]; },
    thing(kind, p, o) { return track(X.things.make(kind, p, o)); }, foe(fig, p, o) { return track(cast.foe(fig, p, o)); }, civ(p, o) { return track(cast.civ(p, o)); }, track,
    // the ground under a point, or near it, where a person can stand
    stand(p, r = 3) { const n = W.ai.nav; n.need(p); const i = n.node(p, Math.max(2, Math.round(r/1)), 3); return i >= 0 ? n.pos(i) : [...p]; },
    fight(list) { for (const a of list) if (!a.dead) { a.scripted = false; W.ai.brain.spot(a); } },
    near(p, r) { return dist(p, H.p) < r; },
    // ---- waiting
    *wait(secs) { const t = R.t+secs; while (R.t < t) yield; },
    *until(f, secs = 1e9) { const t = R.t+secs; while (!f()) { if (R.t > t) return false; yield; } return true; },
    *hear(lines, o) { if (lines) radio.say(lines, o); while (radio.busy) { if (o?.or?.()) { radio.hush(); return false; } yield; } return true; },
    *reach(p, r = 4, { secs = 1e9, late, y = 1e9, land = false } = {}) { const t = R.t+secs; for (;;) { if (flat(p, H.p) < r && Math.abs(p[1]-H.p[1]) < y && (!land || H.grounded)) return true; if (R.t > t) { if (late) M.fail(late); return false; } yield; } },
    *catches(a, late) { let caught = false, lost = false; const s = cast.live.get(a); if (s) { const n = Math.min(3, missed); s.wide = HELP[n]; s.near = 12+4*n; s.slow = .6+.6*n; s.pull = 1.5+1.5*n; s.least = Math.max(4.5, s.least-1.5*n); s.most = Math.max(s.least+4, s.most-3*n); } M.on('caught', e => { if (e.actor === a) caught = true; }); while (!caught) { if (cast.live.get(a)?.how !== 'fall' && !caught) { if (!lost) { lost = true; missed++; } M.fail(late ?? 'Too late.'); yield; } yield; } missed = 0; W.combat.slowmo(.28, .55); W.light.flash({ p: a.p, color: [1, .62, .25], r: 12, power: 34, life: .5 }); W.fx?.spark?.('parry', a.p, [0, 1, 0]); H.shake?.(.35, [0, -1, 0]); H.lumen = Math.min(100, H.lumen+25); H.v[1] *= .35; },
    // carry somebody to a place. Put down too early, they can be taken up again
    *setDown(a, p, r = 9, text = 'Take them up') { cast.place = { p, r }; scope.undo.push(() => { cast.place = null; }); for (;;) { if (cast.carried !== a) { if (flat(a.p, p) < r && Math.abs(a.p[1]-p[1]) < 1.6) { cast.place = null; return; } const d = dist(a.p, H.p); if (d < 2.4) { ask('use', text, a, 1.9); if (W.input.hit('use')) cast.carry(a); } } yield; } },
    // keep a key pressed beside something. Being hit or walking off starts it again
    *hold(p, text, secs = 1, r = 2.1, tick) { let k = 0; for (;;) { const at = p.p ?? p, ok = dist(at, H.p) < r && H.hp > 0 && H.state !== 'attack' && H.state !== 'down'; if (ok) ask('use', k > 0 ? text+' '+'·'.repeat(1+Math.floor(k/secs*5)) : text, p.p ? p : at, 1.7); k = ok && W.input.down('use') ? k+W.dt : Math.max(0, k-W.dt*2); if (tick) tick(clamp(k/secs)); if (k >= secs) return; yield; } },
    *beaten(list) { while (list.some(a => !a.dead && !a.gone)) yield; },
    ask,
  };
  const spot = [0, 0, 0], eye = [0, 0, 0]; function ask(action, text, a, up = 1.7) { const p = a.p ?? a; spot[0] = p[0]; spot[1] = p[1]+up; spot[2] = p[2]; W.ui?.prompt?.(action, text, spot); }
  function track(a) { scope.actors.push(a); return a; }

  function begin() { failed = ''; R.busy = false; R.t = 0; scope = newScope(); M.d = data; const s = R.on.stages[R.stage]; s.set?.(M, fresh); gen = s.run(M); R.saved = { ...data }; }
  function restart() { // the stage again, from its start
    const s = R.on?.stages[R.stage]; if (!s) return; radio.hush(); if (scope) { close(scope); for (const a of scope.actors) if (a.remove) a.remove(); else cast.remove(a); } for (let i = lasts.length-1; i >= 0; i--) if (lasts[i].k === R.stage) { lasts[i].f(); lasts.splice(i, 1); }
    data = { ...R.saved }; for (const k in data) if (data[k]?.gone) delete data[k]; W.combat.numb = 0; W.ai.brain.settle(); fresh = false; if (s.at) R.place(s.at, s.fly); H.hp = H.maxHp; H.lumen = Math.max(H.lumen, s.lumen ?? 60); begin(); }
  R.retry = () => { if (R.on && !fading) { R.busy = true; R.blink(restart); } };
  R.start = (def, stage = 0, cold = true) => { if (R.on) R.stop(); R.on = def; R.stage = clamp(stage, 0, def.stages.length-1); kept = []; lasts = []; data = {}; fresh = true; R.mute(true); if (W.skiff) W.skiff.lock = !def.rides; X.opened(def); const s = def.stages[R.stage]; if (cold && s.at) { R.place(s.at, s.fly); H.hp = H.maxHp; H.lumen = Math.max(H.lumen, s.lumen ?? 60); } begin(); X.changed(); };
  // everybody who was in it becomes part of the ward again, or leaves when nobody looks
  function clean(gone) { if (scope) { close(scope); kept.push(...scope.actors); } for (const l of lasts.reverse()) l.f(); lasts = []; for (const a of kept) { if (a.remove) { a.remove(); continue; } if (a.gone) continue; if (gone && cast.carried === a) cast.lay(a); if (a.foe) { if (gone || !a.dead) cast.remove(a); } else if (a.peace) cast.leave(a, a.leaves); else if (a.team === 'civ') { cast.live.delete(a); cast.free(a); } else { a.scripted = false; a.expire = a.dead ? 40 : 14; } } kept = []; data = {}; scope = gen = null; R.on = null; R.goal = null; R.busy = false; failed = ''; W.combat.numb = 0; radio.who.clear(); R.mute(false); if (W.skiff) W.skiff.lock = false; }
  R.stop = () => { radio.hush(); W.emit('objective', { text: '', state: 'done' }); clean(true); X.changed(); };
  function next() { close(scope); kept.push(...scope.actors); scope = null; R.goal = null; if (R.stage+1 >= R.on.stages.length) { const m = R.on; clean(false); X.finished(m); } else { R.stage++; fresh = true; X.kept(R.on, R.stage); begin(); } X.changed(); }
  R.update = dt => {
    if (!R.on) return; R.t += dt; if ((muteT -= dt) < 0) { muteT = .5; R.mute(true); } if (R.busy || fading) return;
    for (const g of scope.guards) { g(dt); if (failed) break; }
    if (!failed) { const r = gen.next(); if (r.done && !failed) { next(); return; } }
    if (failed) { const text = failed; failed = ''; R.busy = true; radio.hush(); W.emit('objective', { text, state: 'failed' }); W.emit('story', { kind: 'fail', text }); W.combat.slowmo(.45, .5); R.failT = .55; const wait = () => { if ((R.failT -= W.dt) > 0) return; R.after = null; R.blink(restart); }; R.after = wait; return; }
    // somebody who has gone the wrong way for a while is shown the mark again
    if (R.goal?.p) { const d = dist(R.goal.p, H.p); if (d < best-4) { best = d; far = 0; } else if ((far += dt) > 22 && d > 12) { far = 0; W.ui?.hud?.recall?.(9); } }
  };
  R.late = () => { if (R.after) R.after(); };
  R.M = M; return R;
}
