// Reid's suits: one man, twenty ways of moving and fighting. A suit is a style, never an upgrade. Rules and table: briefs/suits.md. Page data: list.js. Looks: look.js. Shared pieces: parts/.
//
// FOR EVERYBODY
//   W.suits.list        the finished suits in fixed order. A row: { id, no, name, line, about (= line), ways [moves, fights, weak at], ability, how, finishes [{ name, colours }], finish 0..2,
//                       colours [cloth, edge, light] css of that finish, open, favourite, state 'on'|'coming'|'ready' }
//   W.suits.now         the row he wears      W.suits.chosen   the id asked for last; differs from now.id while a change runs or waits for the end of a pause
//   W.suits.set(id)     -> true if the change starts: .75 s, he can go on moving, no loading stop      W.suits.can(id) -> bool; when false W.suits.why is a sentence for the player
//   W.suits.finish(id, n)   W.suits.favourites (ids for H, at most eight)   W.suits.favour(id, on)   W.suits.all, W.suits.openAll(on)   W.suits.unlock(id)
//   W.suits.try(id, n)  only his looks, for the loadout: model, colours and moving parts of that suit in finish n (none: the chosen one), as soon as it is loaded; the newest call wins. Numbers, power, now and chosen stay. try(null) puts his own back at once. Not in play: there it ends by itself
//   W.suits.tried       the id he has been put into by try and really has on now, else null. When it fails: W.suits.failed is that id until the next try, and W.suits.why says it in words
//   W.suits.power       the ability of the suit he wears { name, cost, wait, ready 0..1, on } or null. Key 'power', on the pad drain held and burst
//   W.suits.change      0, or 0..1 while the light runs over him
//   W.suits.peek(true)  for testing: unfinished suits (wip in list.js) are listed and can be worn too, until the page is loaded again
//   events              suit { id, from, suit } when looks and moves change    suitopen { id, suit } one was earned    power { id, name, p } an ability begins
// H.suit is what he wears, for other systems to read as H.suit?.x ?? default. In Halflight every number changes nothing:
//   id, name, light [r, g, b]    glide can he glide at all    wings does fx draw the wings of light    thrust launch and beats of light    noise loudness of his steps and landings
//   seen how visible he is    breaks how fast guards and balance go    above how far takedowns from above reach    parry length of the guard window    frail damage he takes    set his own blow in the place of a normal one
//   clips his own clips for hero/pose.js by key    gait { idle, walk, run, crouch, sneak } his stance and step on top of the normal ones
//
// A SUIT'S FILE, src/suits/<id>.js, imported when he first chooses it: export default async X => ({
//   wear       { glide, wings, ... } the fields of H.suit above; what is missing has the value of Halflight
//   tune       { jump: { v: 9 }, ground: { run: v => v*1.1 } }   written over H.tune while he wears it; a function gets the hero's own value. Prefer functions: his numbers change
//   scale      { all: { windup: .8 }, slam: { reach: 1.4 } }     factors on the hero's normal blows (all = light, heavy and throw)
//   moves, clips   put into W.combat.moves and .clips once, with the suit's prefix; a move may have hit(H, to, act, move) and at(H, act, move)
//   set        { palm: 'mn_shove', ... }                         his own blow for a normal one
//   ability    { name, cost (Lumen), wait (s), use(H) -> true if it began, on: bool while it lasts, again(H) the key pressed while it lasts, loose: true if he may change suits meanwhile }
//   strike(H, C), wave(H, C) -> true if it took the press        turns(attacker, H, r, move) -> true if the attack does not reach him
//   on(from), off(), update(dt), draw(vp, right, top), glow(vp, right, top)     off() leaves the world as it was
//   stand      colours, lights and proportions of the stand-in until there is a model, see look.js })
// X: { W, H, T: H.tune, S: W.suits, C: W.combat, M: H.move, extra(name), socket(name, out), part(name) -> promise, sound(name, { p, gain, rate, after: seconds }), every(fn(dt, out)) once a picture before his moving parts are placed }
// parts/<name>.js: export default (W, X) => ({ ..., update(dt), draw, glow, clear() }). One of each for all suits; clear() is called when a suit comes off.
// The hero's numbers are read when a suit goes on and exactly those are put back when it comes off, so his tuning can change without anything here changing.
import { ROWS, FIRST, KINDS } from './list.js';
import { createLook } from './look.js';
// Tests of the wings and the launch in the simulator: FIRST_SUIT=halflight node test/sim.mjs flight. He then wears the oldest suit, without a model. A browser has no such thing, players always get FIRST
const KEY = 'beyond-halflight-suit', SECS = .75, PEAK = .46, HOLD = 6, PATIENCE = 60;      // how long the light runs, the share of it after which he is covered and the suit is changed, how long it waits there for a file that is slow to come
const PLAIN = { fly: 'wings', gear: null, glide: true, wings: true, thrust: true, noise: 1, seen: 1, breaks: 1, above: 1, parry: 1, frail: 1, light: [1, .42, .08], set: null, clips: null, gait: null };

export async function createSuits(W, load) {
  const H = W.hero, T = H.tune, C = W.combat, by = {}, kits = {}, undo = [], parts = {}, live = [], S = { list: [], favourites: [], now: null, chosen: 'halflight', why: '', change: 0, all: true, power: null, rows: ROWS, kinds: KINDS }; let shown = false, ink = null;
  const X = { W, H, T, S, C, M: H.move }, first = ROWS.find(r => r.id === (globalThis.process?.env?.FIRST_SUIT ?? FIRST) && !r.wip) ?? ROWS[0], alone = first !== ROWS[0], look = X.look = await createLook(W, load, X), run = { t: -1, to: null, from: PLAIN.light, done: true, held: 0, hold: 0 }, save = { v: 2, id: first.id, open: {}, count: {}, seen: {}, finish: {}, fav: null, all: true };
  const keep = () => { if (!alone || S.chosen !== ROWS[0].id) save.id = S.chosen; save.all = S.all; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }, hidden = r => !r || r.wip && !shown || alone && r === ROWS[0];      // alone: he begins in another suit (FIRST in list.js), and the oldest one is neither offered nor seen, only his numbers stay the base of all
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k in save) if (k !== 'v' && o[k] !== undefined && o[k] !== null) save[k] = o[k]; } catch {} S.all = save.all !== false;
  // up to build 16 the first suit was called halflight; whoever had it on gets Blackline back, with the finish and the place in the quick pick
  if (alone && ROWS.some(r => r.id === 'blackline' && !r.wip)) { const now = id => id === ROWS[0].id ? 'blackline' : id; save.id = now(save.id); if (Array.isArray(save.fav)) save.fav = [...new Set(save.fav.map(now))]; if (save.finish[ROWS[0].id] && save.finish.blackline === undefined) save.finish.blackline = save.finish[ROWS[0].id]; }
  for (const r of ROWS) { by[r.id] = r; r.about = r.line; r.finish = Math.min(r.finishes.length-1, save.finish[r.id] | 0); const get = (k, g) => Object.defineProperty(r, k, { get: g, configurable: true, enumerable: true });
    get('open', () => S.all || !!r.free || !!save.open[r.id]); get('colours', () => r.finishes[r.finish].colours); get('favourite', () => S.favourites.includes(r.id)); get('state', () => S.chosen !== r.id ? 'ready' : S.now === r ? 'on' : 'coming'); }
  const listed = () => { S.list.length = 0; for (const r of ROWS) if (!hidden(r)) S.list.push(r); S.favourites.length = 0; const take = ids => { for (const id of ids) if (S.favourites.length < 8 && by[id] && !hidden(by[id])) S.favourites.push(id); }; if (Array.isArray(save.fav)) take(save.fav); if (!S.favourites.length && !(Array.isArray(save.fav) && !save.fav.length)) take(S.list.filter(r => r.open).map(r => r.id)); };      // a pick of suits that are gone counts as none; one he has emptied himself stays empty
  listed(); S.peek = yes => { shown = !!yes; listed(); return S.list.length; };

  // ---- what a suit may use
  X.part = name => parts[name] ??= import(`./parts/${name}.js`).then(m => { const p = m.default(W, X); if (name === 'draw') ink = p; else live.push(p); return p; }); X.extra = look.extra; X.socket = look.socket; X.every = look.every; X.bone = look.bone; X.joints = look.joint; X.rest = look.rest; X.mesh = look.mesh;
  X.sound = (name, o) => { const m = W.sound?.mix; if (!W.sound?.on || !m?.shot) return; try { if (o?.after) o.at = m.ctx.currentTime+o.after; m.shot(name, o); } catch {} };
  // at() once per blow, hit() once per blow and person, whoever calls them: combat, or the bridge below as long as combat does not
  const once = m => { const at = m.at, hit = m.hit; if (at) m.at = (h, a, q) => { if (a.said) return; a.said = true; at(h, a, q); }; if (hit) m.hit = (h, to, a, q) => { if (a) { const t = a.told ??= []; if (t.includes(to)) return; t.push(to); } hit(h, to, a, q); }; };
  W.on('hit', e => { if (e.from === H) { const m = C.moves[e.move]; if (m?.own && m.hit) m.hit(H, e.to, H.act, m); } });
  // the file of a suit: once, when it is first asked for
  const kit = r => kits[r.id] ??= import(`./${r.id}.js`).then(m => m.default(X)).then(k => { for (const n in k.moves) { const m = k.moves[n]; m.by ??= ['halflight']; m.name = n; m.clip ??= n; m.own = r.id; once(m); C.moves[n] = m; } if (C.clips && k.clips) Object.assign(C.clips, k.clips);
    k.row = r; k.suit = { ...PLAIN, set: k.set ?? null, ...k.wear, fly: r.fly ?? 'wings', gear: r.gear ?? null, id: r.id, name: r.name }; if (k.ability) k.power = { id: r.id, name: k.ability.name, cost: k.ability.cost ?? 0, wait: k.ability.wait ?? 0, ready: 1, loose: !!k.ability.loose, get on() { return !!k.ability.on; } }; k.ready = true; kits[r.id] = k; return k; })
    .catch(e => { kits[r.id] = { failed: true }; console.warn(`suits: ${r.name} cannot be worn: ${String(e.message).split('\n')[0].slice(0, 160)}`); return null; });

  // ---- the numbers of a suit, written over those of the game and taken back again
  const swap = (o, k, v) => { undo.push(o, k, o[k]); o[k] = v; }, back = () => { for (let i = undo.length-3; i >= 0; i -= 3) undo[i][undo[i+1]] = undo[i+2]; undo.length = 0; }, scale = (m, f) => { for (const k in f) if (typeof m[k] === 'number') swap(m, k, m[k]*f[k]); };
  const numbers = k => { back(); for (const g in k.tune) for (const n in k.tune[g]) { const v = k.tune[g][n]; if (typeof T[g]?.[n] === 'number') swap(T[g], n, typeof v === 'function' ? v(T[g][n]) : v); else console.warn(`suits: ${k.row.id} changes ${g}.${n}, which the hero does not have`); }
    if (k.scale) for (const n in C.moves) { const m = C.moves[n]; if (m.own || !m.by?.includes('halflight')) continue; if (k.scale.all && (m.kind === 'light' || m.kind === 'heavy' || m.kind === 'throw')) scale(m, k.scale.all); if (k.scale[n]) scale(m, k.scale[n]); }
    for (const n in k.set) { const m = C.moves[k.set[n]]; if (!C.moves[n] || !m) { console.warn(`suits: ${k.row.id} puts ${k.set[n]} for ${n}, one of them is missing`); continue; } m.like = n; swap(C.moves, n, m); } };      // his own blows take the places of the normal ones: combat finds them there
  let on = null; const wear = (k, quiet) => { const from = S.now; if (on) { on.off?.(); for (const p of live) p.clear?.(); } numbers(k); S.now = k.row; H.suit = k.suit; on = k; S.power = k.power ?? null; look.wear(k); S.tried = X.wanted = null; k.on?.(from?.id); if (!quiet) W.emit('suit', { id: k.row.id, from: from?.id ?? 'halflight', suit: k.suit }); };

  // ---- may he change, and the change itself
  const no = s => { S.why = s; return false; };
  // in the middle of something that is soon over. While the game is paused that moment would never come: there he may choose, and the change waits for it when play goes on
  const busy = () => S.power?.on && !S.power.loose || H.stun > 0 || H.act && !H.act.free || H.move.lost > 0;
  S.can = id => { S.why = ''; const r = by[id], c = W.story?.X?.cast, g = W.gear; if (id !== undefined && hidden(r)) return no('There is no such suit yet.'); if (r && !r.open) return no(r.how ?? 'Not earned yet.'); if (H.hp <= 0 || H.dead) return no('Not now.');
    if (C.engaged > 0) return no('Not in a fight.'); if (W.skiff?.on) return no('Step off the skiff first.'); if (c?.carried) return no('Set them down first.'); if (c?.falling) return no('Somebody is falling.');
    if (g?.over > 0) return no('Wait until the overdrive has run out.'); if (g?.aiming || g?.kite || H.act?.gear) return no('Put the tool away first.'); if (busy() && W.state !== 'pause') return no('In a moment.'); return true; };
  S.set = id => { if (id === undefined || !S.can(id) || id === S.chosen) return false; if (kits[id]?.failed) delete kits[id]; const r = by[id], k = kit(r); S.chosen = id; keep(); look.fetch(r);
    if (W.state !== 'play' && W.state !== 'pause') { run.t = -1; run.done = true; S.change = 0; if (alone) Promise.all([k, look.fetch(r)]).then(([q]) => { if (S.chosen !== id) return; if (q?.ready && look.ready(r)) wear(q); else { S.chosen = S.now.id; S.why = 'It could not be loaded.'; keep(); } }); else if (k.ready) wear(k); else k.then(q => { if (S.chosen === id) q ? wear(q) : S.chosen = S.now.id; }); return true; }
    if (run.done) { run.t = 0; run.from = H.suit.light; run.held = 0; run.hold = alone || W.state === 'pause' ? 6 : 0; } run.to = r; run.done = false; if (run.t === 0) run.held = 0; return true; };
  // a model that arrives after he put the suit on, or another finish: the light runs once more, from the moment he is nearly covered
  X.arrived = r => { if (S.now !== r || !run.done) return; if (W.state === 'play' && !H.hidden) { run.t = SECS*PEAK*.55; run.from = H.suit.light; run.to = r; run.done = false; run.held = 0; } else { look.wear(on); S.tried = X.wanted = null; } };
  S.finish = (id, n) => { const r = by[id]; if (!r?.finishes[n]) return no('There is no such finish.'); if (r.finish === n) return true; r.finish = n; save.finish[id] = n; keep(); X.arrived(r); return true; };
  // ---- trying on, in the title and in the pause
  let tries = 0, turns = 0; X.wanted = S.tried = null; X.ahead = [];
  // the two beside him on the page are fetched ahead, one after the other, so that the next click finds its suit ready: in the order of the cards, and only while the page is open (W.ui.room). What has come stays until play begins
  const WAYS = ['cape', 'wings', 'line', 'thrust'], beside = async id => { const me = ++turns, stop = () => me !== turns || W.state === 'play' || !W.ui?.room?.on; await new Promise(r => setTimeout(r, 150)); if (stop()) return; const l = WAYS.flatMap(f => ROWS.filter(r => r.fly === f && !hidden(r))), i = l.findIndex(r => r.id === id); if (i < 0) return;
    const two = [l[i+1], l[i-1]].filter(Boolean); X.ahead = two.map(r => r.id); for (const r of two) { if (kits[r.id]?.failed) continue; await Promise.all([kit(r), look.fetch(r)]); if (stop()) return; } };
  S.try = (id, n) => { tries++; S.why = ''; S.failed = null; if (id === null || id === undefined) { X.wanted = S.tried = null; look.try(on, null); beside(S.now.id); return true; } const r = by[id], me = tries; if (hidden(r)) return no('There is no such suit yet.'); if (W.state === 'play') return no('Not now.'); const f = r.finishes[n] ? n : undefined; X.wanted = id;
    if (r === S.now) { look.try(on, on, f); S.tried = id; beside(id); return true; } if (kits[id]?.failed) delete kits[id]; const k = kit(r); if (k.ready && look.ready(r)) { look.try(on, k, f); S.tried = id; beside(id); return true; }
    Promise.all([k, look.fetch(r)]).then(([q]) => { if (me !== tries || W.state === 'play') return; if (!q?.ready || !look.ready(r)) { S.why = 'It could not be loaded.'; S.failed = id; return; } look.try(on, q, f); S.tried = id; beside(id); }); return true; };
  S.favour = (id, yes = true) => { const i = S.favourites.indexOf(id); if (yes && i < 0) { if (hidden(by[id])) return no('There is no such suit yet.'); if (S.favourites.length >= 8) return no('Eight at most. Take one out first.'); S.favourites.push(id); } else if (!yes && i >= 0) S.favourites.splice(i, 1); save.fav = [...S.favourites]; keep(); return true; };
  S.openAll = yes => { S.all = !!yes; keep(); }; S.unlock = id => { const r = by[id]; if (!r || r.free || save.open[id]) return false; save.open[id] = 1; keep(); if (!r.wip && !S.all) W.emit('suitopen', { id, suit: r }); return true; };

  // ---- earning them: what is done in the ward is counted from the first day, also while everything is open
  const count = what => { const v = save.count[what] = (save.count[what] ?? 0)+1; for (const r of ROWS) if (r.earn?.count === what && v >= r.earn.to && !save.open[r.id]) S.unlock(r.id); }; let foes = 0, hurt = false, was = ''; const log = new Float64Array(3); S.count = count;      // log: 0 how high he was when he began to fall, 1 seconds in a warm wind, 2 seconds since the last save. In a `let` each would cost garbage in every step
  S.mission = id => { for (const r of ROWS) if (r.earn?.mission === id) S.unlock(r.id); };
  // things of the ward count once each: a lamp run flown to its end, a post opened. Missions are read from the story's own list, so one that was played before the suits existed counts too
  const once_ = (what, id) => { const l = save.seen, k = what+':'+id; if (l[k]) return; l[k] = 1; count(what); }, told = () => { const s = W.story?.X; if (!s?.save?.done) return; for (const id of s.save.done) S.mission(id); const end = s.missions?.at?.(-1); if (end && s.save.done.includes(end.id)) S.mission('last'); };
  W.on('story', e => { if (e.kind === 'done') told(); }); W.on('world', e => { if (e.kind === 'run' && e.state === 'done') once_('run', e.id); else if (e.kind === 'post' && e.state === 'open') once_('post', e.id); }); let asked = false;
  W.on('parry', e => { if (e.perfect && e.to === H) count('perfect'); }); W.on('hit', e => { if (e.from === H && e.beat) count('beat'); }); W.on('takedown', () => count('hush')); W.on('rescued', () => count('rescued')); W.on('hurt', () => { hurt = true; }); W.on('step', e => { if (e.line) count('line'); });
  W.on('respawn', e => { if (e?.wet) count('wet'); hurt = true; }); W.on('land', e => { if (e.dive && log[0]-H.p[1] > 80 && H.hp > 0) count('plunge'); });
  const watch = dt => { if (!asked && W.story?.X) { asked = true; told(); } const n = C.engaged; if (n > foes) { if (!foes) hurt = false; foes = n; } else if (!n && foes) { if (foes >= 4 && !hurt && H.hp > 0) count('clean'); foes = 0; } if (H.v[1] > -2) log[0] = H.p[1]; if (H.state !== was) { if (H.state === 'perch' && H.p[1] > 40) count('perch'); was = H.state; } const v = H.gliding && H.vent > 3 ? log[1]+dt : 0; if (v > 1.5 && log[1] <= 1.5) count('vent'); log[1] = v; if ((log[2] += dt) > 20) { log[2] = 0; keep(); } };

  // the light does not start yet: since he chose, something has begun in which he may not change, or (alone) the new suit is still on its way and he keeps the one he has on. -> true while he waits
  const waits = dt => { if (alone) { const k = kit(run.to); if (k.failed || look.failed === run.to.id || (run.held += dt) > PATIENCE) { run.done = true; run.t = -1; S.chosen = S.now.id; S.why = 'It could not be loaded.'; keep(); return true; } if (!look.ready(run.to)) look.fetch(run.to); if (!k.ready || !look.ready(run.to)) return true; } if (run.hold > 0 && S.can(run.to.id) !== true) { if (S.why === 'In a moment.') run.hold -= dt; return true; } run.held = 0; return false; };

  // ---- the one light of a suit says how much light he has left. `lamp` in the kit: the entries of the palette that dim with it (only on the real model, a stand-in has another palette)
  const full = new Map(), lamp = e => { const g = H.glow, L = look.held; if (!e || !g || !L || H.figure !== L.figure) return; let b = full.get(g); if (!b) full.set(g, b = g.slice()); const u = Math.max(0, Math.min(1, H.lumen/T.lumen.max)), k = .03+.97*u*u; for (let i = 0; i < e.length; i++) for (let n = e[i]*4, m = n+3; n < m; n++) g[n] = b[n]*k; };

  // ---- every step
  S.update = dt => {
    if (W.state === 'play') { if (X.wanted || S.tried) S.try(null); if (X.ahead.length) { turns++; X.ahead = []; look.drop(); } look.tidy(S.chosen); }
    if (run.t === 0 && !run.done && waits(dt)) S.change = 0; else if (run.t >= 0) { const real = dt/Math.max(.15, W.slow || 1)/(W.freeze > 0 ? .02 : 1), at = SECS*PEAK; run.t += real;      // slow motion and hit-stop do not hold the light up
      if (!run.done && run.t >= at) { const k = kit(run.to); if (k.ready && (!alone || look.ready(run.to))) { run.done = true; if (S.now === run.to) look.wear(k); else wear(k); } else if (k.failed || (run.held += real) > HOLD) { run.done = true; run.to = S.now; S.chosen = S.now.id; S.why = 'It could not be loaded.'; keep(); } else run.t = at; }
      if (run.t >= SECS && run.done) run.t = -1; S.change = run.t < 0 ? 0 : run.t/SECS; }
    if (H.state === 'tether' && !H.move.S?.tether) { H.state = 'air'; H.tether = null; }      // something took hold of him on the line and the line is gone: move.js would look for it as soon as he is free
    if (H.suit.glide === false && H.state === 'glide') { H.state = 'air'; if (H.gliding) { H.gliding = false; W.emit('glide', { on: false, p: H.p }); } }      // whoever put him on wings he does not have
    { const a = H.act; if (a && a.struck && !a.said && a.move?.own && a.move.at) a.move.at(H, a, a.move); } on.update?.(dt); lamp(on.lamp); const w = on.power, a = on.ability; if (w) { if (w.ready < 1 && !a.on) w.ready = Math.min(1, w.ready+dt/Math.max(.1, w.wait)); const I = W.input;
      if (I.hit('power') || I.pad && I.down('drain') && I.hit('burst')) { const bound = H.hp <= 0 || H.stun > 0 || H.act && !H.act.free; if (a.on) { if (a.again) a.again(H); } else if (bound || w.ready < 1 || w.cost > H.lumen) W.emit('empty', { p: H.p }); else if (a.use(H) === true) { H.spend?.(w.cost); w.ready = w.wait ? 0 : 1; W.emit('power', { id: on.row.id, name: w.name, p: H.p }); } } }
    for (let i = 0; i < live.length; i++) live[i].update?.(dt); watch(dt); };

  // ---- questions of the combat module
  S.strike = (h, c) => on.strike?.(h, c) === true; S.wave = (h, c) => on.wave?.(h, c) === true; S.turns = (a, h, r, m) => on.turns?.(a, h, r, m) === true;

  S.draw = (vp, right, up) => { (S.tried ? kits[S.tried] : on).draw?.(vp, right, up); for (let i = 0; i < live.length; i++) live[i].draw?.(vp, right, up); };
  S.glow = (vp, right, up) => { ink?.begin(vp, right, up); (S.tried ? kits[S.tried] : on).glow?.(vp, right, up); for (let i = 0; i < live.length; i++) live[i].glow?.(vp, right, up); ink?.end(vp); if (run.t >= 0 && !H.hidden) look.sweep(vp, run.t/SECS, PEAK, run.from, kits[run.to.id]?.suit?.light ?? run.from); };
  S.rays = vp => { on.rays?.(vp); };      // called by gear.js between begin and end of its lines: W.gear.ray draws only there
  S.look = look; S.numbers = () => undo.length/3; S.kit = id => kits[id]; S.save = save;      // for tests

  { const base = ROWS[0], may = r => r && r !== base && !hidden(r) && r.open; wear(await kit(base), true);
    if (!alone) { const r = by[save.id]; S.chosen = base.id; if (may(r)) { S.chosen = r.id; look.fetch(r); const q = await kit(r); if (q) wear(q, true); else S.chosen = base.id; } }
    // here the game waits for his model, because there is no other: the saved one, else the first, each tried twice, else whichever can be had
    else { let got = false; const l = [by[save.id], first, ...ROWS].filter((r, i, a) => may(r) && a.indexOf(r) === i);
      for (const r of l) { for (let n = 0; n < 2 && !got; n++) { S.chosen = r.id; if (kits[r.id]?.failed) delete kits[r.id]; const [q] = await Promise.all([kit(r), look.fetch(r)]); if (!q?.ready || !look.ready(r)) continue; wear(q, true); got = look.real(r); } if (got) break; }
      // nothing to put on him: the page that says so, with its button to try again, and the game does not go on from here (the promise is never kept, so W.ready stays off)
      if (!got) { S.chosen = base.id; const e = new Error('his suit did not arrive, and he does not go out without one.'); if (!W.ui?.fail) throw e; W.ui.fail(e); await new Promise(() => {}); } } }
  return S;
}
