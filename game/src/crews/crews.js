// The crews: everybody in the city who is not the Choir and still wants something from you. What they are, look like and ask of the player is in briefs/enemies.md; the numbers are in kinds.js, how each one thinks in minds/.
//   W.crews.spawn(kind, p, { yaw, level 1..5, calm, group, loop }) -> actor or null (no room, or no such kind)       W.crews.remove(actor)   W.crews.clear()
//   W.crews.group(name, p, level, { calm, loop, yaw }) -> { id, name, title, list, left, state: 'calm'|'fight'|'done', remove() }     name: one of W.crews.mixes, or { kind: how many }
//   W.crews.boss(name, p, { level }) -> { id, actor, phase, done, stop() }
//   W.crews.kinds, .mixes, .bosses   tables for choosing: title, group, level (the first at which they fit), note        W.crews.pick(level, seed) -> a mix that suits and fits, for group()
//   W.crews.only  the kinds that may come today (null: all), .most  how many may stand at once (8), .fits(name) whether a mix is possible under both. What is not allowed gives null, like a full street
//   W.crews.ready([kinds]) -> promise when their bodies are loaded (spawn works before that, in a plain coat)           W.crews.room(n)
// Events: jam { on } he stands in the circle of a Jammer, crew { id, name, state, p }, gaveup { actor, how }, boss { id, phase, state: 'start'|'phase'|'done' and a few of their own }, seized { what, on } Quill took or gave back an ability, clang { p, force, actor } a door or plate took a blow, shatter { p, what }. Whoever is beaten or gives up also sends combat's `down`.
// People are actors of W.ai with a.deaf (the Choir's nerve is not theirs) and a.crew, an object of minds/ that combat and the ring ask before they use their own rules.
// WHO IS IN THE GAME TODAY. One word in or out of this list is all it takes: spawn, groups, mixes, bosses and what free roam is told all follow it. The others stay built and tested
const TODAY = ['scuffler', 'gate'];      // next, each as soon as its fight test is green: 'hive', 'veil', 'answer'
import { rng } from '../engine/math.js';
import { KINDS, MIXES } from './kinds.js';
import { BOSSES } from './bosses.js';
import { MOVES } from './moves.js';
import { CLIPS } from './clips.js';
import { createGlow } from './glow.js';
import { createProps } from './props.js';
import { createShots } from './shots.js';
import { createLooks, MORE } from './looks.js';
import { announce } from './roam.js';
import { len, cueOf, blow } from './minds/base.js';
import { MINDS } from './minds/chiefs.js';
const HP = [.7, .85, 1, 1.15, 1.3], HURT = [.6, .8, 1, 1.12, 1.25], MOST = [1, 1, 2, 2, 2], GAP = [1.9, 1.4, 1.0, .75, .55], EMPTY = [], TOOLS = new Set(['bolt', 'charge', 'beam', 'dart']), SIGHT = 90;      // SIGHT: beyond this nobody sees what they carry
export async function createCrews(W, load) {
  const C = W.combat, AI = W.ai, solid = W.city.solid, list = [], groups = [], rand = rng(9173), lists = {}, subs = {}, scaled = new Map(), off = [], put = []; let jamAt = -9, jammed = false, boosted = null, serial = 0, lastTurn = -9, said = -9, busyAt = -1, busyN = 0;
  // ---- into the tables of combat, before anybody is made
  for (const n in MOVES) { const m = MOVES[n]; m.name = n; m.clip ??= n; C.moves[n] = m; } for (const n in CLIPS) C.clips[n] = CLIPS[n];
  const ALL = { ...KINDS, ...BOSSES }; for (const k in ALL) for (const n of ALL[k].moves ?? EMPTY) if (!MOVES[n].by.includes('crew_'+k)) MOVES[n].by.push('crew_'+k);
  for (const n in MOVES) for (const f of [...MOVES[n].by]) if (f.startsWith('crew_')) for (const end of MORE) MOVES[n].by.push(f+end);      // every body of the kind, see looks.js
  for (const k in ALL) { const K = ALL[k], id = 'crew_'+k; K.id = id; if (C.figures) C.figures[id] = { hp: K.hp, poise: K.poise ?? 0, weight: K.weight ?? 1, thick: K.thick ?? .03 }; const l = []; for (const n in MOVES) { const m = MOVES[n]; if (m.by.includes(id) && !m.own && !(K.keep ?? EMPTY).includes(n)) l.push({ name: n, min: m.range[0], max: m.range[1], windup: m.windup }); } lists[k] = { all: l, less: Object.fromEntries(l.map(o => [o.name, l.length > 1 ? l.filter(q => q !== o) : l])) }; }
  const S = {
    W, C, H: W.hero, kindOf: k => ALL[k], taken: new Set(), solid, rand, list, groups, moves: MOVES, glow: createGlow(W), props: createProps(W), shots: null, looks: null,
    listOf: (kind, last) => lists[kind].less[last] ?? lists[kind].all, pickOf: (kind, name) => lists[kind].all.find(o => o.name === name), most: lv => MOST[lv-1], sub: (kind, key, f) => (subs[kind] ??= {})[key] ??= lists[kind].all.filter(f),
    // the same blow for every level, only softer or harder. Made once
    scaled(m, lv) { if (lv === 3) return m; const key = m.name+lv; let q = scaled.get(key); if (!q) scaled.set(key, q = { ...m, damage: Math.round(m.damage*HURT[lv-1]*10)/10 }); return q; },
    // how many are in the middle of a blow at him right now, everybody counted
    busy() { if (busyAt === W.frame) return busyN; busyAt = W.frame; let n = S.shots.flying; const A = W.actors; for (let i = 0; i < A.length; i++) { const r = A[i].act; if (r && r.move && !r.react && !r.feint && r.target === S.H && r.left > -r.move.active) n++; } return busyN = n; },
    // may this one, who does not wait in the ring, begin something now? Asking is also taking the turn
    turn(c) { if (S.H.hp <= 0 || W.beat.broken > 0 || S.busy() >= MOST[c.level-1] || W.time-lastTurn < GAP[c.level-1]) return false; lastTurn = W.time; busyAt = -1; return true; },
    // an attack from somewhere combat would not allow: out of the air, or through a wall at a line on the floor. The same clock, the same announcement
    begin(a, name) { const m = MOVES[name], H = S.H; if (a.act?.move || a.act?.react || a.dead || H.hp <= 0) return false; let n = 1; while (C.beatIn(n)+(m.off ?? 0)*60/C.beat().bpm < m.windup && n < 12) n++; const left = C.beatIn(n)+(m.off ?? 0)*60/C.beat().bpm, x = H.p[0]-a.p[0], z = H.p[2]-a.p[2], d = len(x, z) || 1; a.lastMove = name; a.act = { move: m, name, clip: m.clip, mirror: false, t: 0, wind: left, left, on: C.beat().count+n, target: H, dx: x/d, dz: z/d, free: false, feint: false, met: false, hit: false, blow: 0, swung: false, gravity: undefined, missed: false }; a.state = 'attack'; C.pose.start(a, a.act, .16); W.emit('tell', { from: a, to: H, t: left, parry: m.parry, move: name, feint: false }); return true; },
    // what was thrown at him goes home
    back(a, H, form, perfect) { const s = S.shots.fire(a, 'crew_mote', { form, p: [H.p[0], H.p[1]+1.2, H.p[2]], secs: 1, back: 'owner' }); if (s) s.parried(perfect); },
    // for this moment light does not answer him: nothing that costs Lumen works, and none comes in
    jam() { if (W.time-jamAt > .3) W.emit('jam', { on: true }); jamAt = W.time; },
    took() { lastTurn = W.time; busyAt = -1; },
    // the last breath before a blow: light on the attacker in the colour of the answer
    cue(a, act) { const m = act.move, c = cueOf(m); W.light.flash({ p: [a.p[0]+act.dx*.4, a.p[1]+1.4, a.p[2]+act.dz*.4], color: c, r: m.kind === 'light' ? 4.5 : 7, power: m.kind === 'light' ? 9 : 18, life: m.swing+.1 }); W.emit('swing', { from: a, to: act.target, t: act.left, parry: m.parry, move: m.name, color: c }); },
    say(a, words, prio = 1) { const t = Array.isArray(words) ? words[Math.floor(rand()*words.length)] : words; if (!t || W.time < said+(prio > 1 ? .3 : 2.5) || len(a.p[0]-S.H.p[0], a.p[2]-S.H.p[2]) > 34) return false; const secs = 1.3+t.length*.052; said = W.time+secs; if (a.n) a.n.speakT = secs; W.emit('say', { who: a.voice, text: t, secs, actor: a, p: a.p }); return true; },
    ground(p, o) { const g = solid.ground(p[0], p[1]+.6, p[2], 14); o[0] = p[0]; o[1] = g ? g.p[1] : p[1]; o[2] = p[2]; return !!g; },
    unseen(a) { const k = W.cam, x = a.p[0]-k.p[0], z = a.p[2]-k.p[2], d = len(x, z); return d > 26 && (x*k.dir[0]+z*k.dir[2])/(d || 1) < .3; },
    away(a) { const H = S.H, n = AI.nav.around(a.p, 14, 34, rand, AI.walk.node(a)); if (n < 0) return; let p = AI.nav.pos(n); for (let i = 0; i < 3; i++) { const m = AI.nav.around(a.p, 14, 34, rand, AI.walk.node(a)); if (m < 0) continue; const q = AI.nav.pos(m); if (len(q[0]-H.p[0], q[2]-H.p[2]) > len(p[0]-H.p[0], p[2]-H.p[2])) p = q; } a.m.face = null; AI.walk.go(a, p[0], p[1], p[2], 5.6, 1); },
    // how light it is where somebody stands, 0 dark .. 1 bright, asked now and then
    light(p) { return Math.min(1, W.city.lightAt([p[0], p[1]+1.1, p[2]])/.30); },
    // give ground: the first way out of him that has a floor
    // The way is looked for five times a second: every look asks the map of paths up to seven times
    flee(a, speed) { const q = a.crew.T; if (W.time >= q.look) { q.look = W.time+.2; q.way = wayOut(a); } const t = q.way; if (t > 50) return false; AI.walk.drive(a, Math.sin(t)*speed, Math.cos(t)*speed); a.m.face = speed > 2.6 ? t : Math.atan2(S.H.p[0]-a.p[0], S.H.p[2]-a.p[2]); return true; },
    // the number of beats until a blow that wants this many seconds of warning, and how long that is
    beats(secs) { let n = 1; while (C.beatIn(n) < secs && n < 14) n++; return C.beatIn(n); },
    clear(a, b) { P0[0] = a[0]; P0[1] = a[1]+1.4; P0[2] = a[2]; P1[0] = b[0]; P1[1] = b[1]+1.1; P1[2] = b[2]; return solid.clear(P0, P1, thin); },
    // somebody new, from out of sight
    call(kind, level, group) { if (!AI.room(1)) return null; const H = S.H, m = AI.nav.node(H.p, 4, 4); for (let i = 0; i < 14; i++) { const n = AI.nav.around(H.p, 17, 34, rand, m); if (n < 0) continue; const p = AI.nav.pos(n), k = W.cam, x = p[0]-k.p[0], z = p[2]-k.p[2], d = len(x, z); if ((x*k.dir[0]+z*k.dir[2])/(d || 1) > .45 && S.clear(k.p, p) && i < 11) continue; const a = X.spawn(kind, p, { yaw: Math.atan2(H.p[0]-p[0], H.p[2]-p[2]), level, calm: false, group }); if (a && group) { a.crew.group = group; group.list.push(a); group.size++; } return a; } return null; },
    // back on their feet
    revive(b, share) { if (!b?.dead || b.gone) return false; b.dead = false; b.hp = Math.round(b.maxHp*share); b.stun = 0; b.poise = 0; b.act = null; const c = b.crew; c.told = false; c.gone = ''; c.mended = true; c.open = 0; b.n.found = false; b.n.sus = 1; C.react(b, 'rise'); return true; },
    // light that stays on the ground and hurts: heat. One look a frame, half a second between two burns
    patch(p, r, secs, owner) { let q = null; for (const x of patches) if (!x.on) { q = x; break; } if (!q) return; q.on = true; q.r = r; q.t = 0; q.secs = secs; q.owner = owner; q.crew = owner.crew; S.ground(p, q.p); },
    drop(c) { X.remove(c.a); },
    // a blow that finds them wide open counts for more. o may be shared, so it is given back afterwards
    boost(o, k) { if (o.scale === undefined || o.scale === 1) { o.scale = k; boosted = o; } },
  };
  const wayOut = a => { const H = S.H, y = Math.atan2(a.p[0]-H.p[0], a.p[2]-H.p[2]), side = (a.n.seed|0)&1 ? 1 : -1; for (let i = 0; i < 7; i++) { const t = y+(i & 1 ? 1 : -1)*Math.ceil(i/2)*.55*side; P0[0] = a.p[0]+Math.sin(t)*2.2; P0[1] = a.p[1]; P0[2] = a.p[2]+Math.cos(t)*2.2; if (AI.nav.node(P0, 0, 1.2) >= 0) return t; } return 99; };
  const patches = Array.from({ length: 10 }, () => ({ on: false, patch: true, p: [0, 0, 0], r: 1, t: 0, secs: 1, wait: 0, owner: null, crew: null, team: 'choir', dead: false, foe: { parried() { return true; } }, act: Object.assign(blow(), { name: 'crew_patch', move: MOVES.crew_patch, dz: 1 }) })), HOT = [1, .26, .05];
  const P0 = [0, 0, 0], P1 = [0, 0, 0], thin = q => q.kind === 'rail' || q.kind === 'sign' || q.kind === 'post'; S.shots = createShots(S); S.looks = createLooks(W, load, S);

  const X = {
    kinds: KINDS, mixes: MIXES, bosses: BOSSES, list, groups, S,
    room: n => AI.room(n), ready: kinds => S.looks.ready(kinds),
    // the way into the game goes in steps: only: the kinds that may come today (null: all), most: how many of them may stand at once
    only: TODAY, most: 8, up() { let n = 0; for (let i = 0; i < list.length; i++) if (!list[i].a.dead && !list[i].a.gone) n++; return n; },
    fits(name) { const m = typeof name === 'string' ? MIXES[name]?.who : name; if (!m) return false; let n = 0; for (const k in m) { if (X.only && !X.only.includes(k)) return false; n += m[k]; } return n <= X.most; },
    spawn(kind, p, o = {}) {
      const K = ALL[kind], M = K && MINDS[K.mind ?? kind]; if (!M || X.only && !X.only.includes(kind) || X.up() >= X.most || !AI.room(1)) return null; const lv = Math.max(1, Math.min(5, Math.round(o.level ?? K.level ?? 2))); const fig = S.looks.figure(kind, K);
      const g = o.group ?? null, a = AI.spawn(fig, p, { yaw: o.yaw ?? 0, group: g?.sol ?? g, deaf: true, type: K.type }); if (!a) return null; const c = new M(a, kind, K, lv, S); c.group = g ? g.sol ? g : crowd(g, a) : null;
      a.crew = c; c.no = serial; fresh = true; S.looks.wear(a); a.voice = K.names[serial++%K.names.length]; a.maxHp = a.hp = Math.round(K.hp*HP[lv-1]); a.weight = K.weight ?? 1; a.poise = 0; a.scale = K.scale ?? 1; a.faded = 0; a.boss = K.role === 'boss'; a.firm = 0; list.push(c); c.born?.(); const own = c.struck; c.struck = (from, o, dx, dz) => { if (TOOLS.has(o.by)) return c.T.slipT > 0 ? false : c.tooled(from, o, dx, dz); if (c.slips(from, o, dx, dz)) return false; const r = own.call(c, from, o, dx, dz); if (r === undefined) c.brace(o); else if (r === false && from === S.H && o.damage && !o.beat) c.rang(); return r; };
      if (!g && o.calm !== false) { const q = AI.group({ home: [...p], loop: o.loop ?? undefined }); AI.brain.join(a, q); } if (o.calm === false) X.wake(a); return a;
    },
    // one of the eight. They walk about by themselves until they see him, or until wake
    boss(name, p, o = {}) { if (!BOSSES[name]) return null; const a = X.spawn(name, p, { ...o, calm: o.calm ?? false }); if (!a) return null; return { id: name, actor: a, title: BOSSES[name].title, get phase() { return a.crew.phase; }, get done() { return a.crew.ended || a.gone === true; }, stop() { X.remove(a); } }; },
    // they have seen him, now
    wake(a) { if (a.dead || a.mode === 'fight') return; AI.brain.spot(a); },
    remove(a) { const c = a?.crew; if (!c) return; const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); c.leave?.(); AI.remove(a); },
    clear() { for (const c of [...list]) X.remove(c.a); S.taken.clear(); for (const g of groups) g.state = 'done'; groups.length = 0; S.shots.clear(); things.length = 0; for (const q of patches) q.on = false; },
    group(name, p, level = 2, o = {}) {
      const mix = typeof name === 'string' ? MIXES[name] : { title: '', who: name }; if (!mix) return null; const who = []; for (const k in mix.who) for (let i = 0; i < mix.who[k]; i++) who.push(k); if (!X.fits(mix.who) || X.up()+who.length > X.most || !AI.room(who.length)) return null;
      const g = { id: 'crew'+(++serial), name: typeof name === 'string' ? name : 'crew', title: mix.title, level, list: [], left: 0, state: 'calm', p: [...p], sol: AI.group({ home: [...p], loop: o.loop, pause: o.calm === false ? 0 : 6, activity: 'talk', centre: [...p] }), size: who.length, remove() { for (const a of [...g.list]) X.remove(a); g.list.length = 0; g.state = 'done'; const i = groups.indexOf(g); if (i >= 0) groups.splice(i, 1); } }, at = AI.nav.node(p, 4, 3);
      who.forEach((k, i) => { let q = p; if (!i && at >= 0 && !solid.ground(p[0], p[1]+.6, p[2], 1.4)) q = AI.nav.pos(at);      // nothing to stand on just there
        if (i) { const an = i*2.4, r = 1.1+.55*Math.sqrt(i), n = AI.nav.node([p[0]+Math.sin(an)*r, p[1], p[2]+Math.cos(an)*r], 2, 1.5), m = n >= 0 ? n : at >= 0 ? AI.nav.around(p, 1, 4, rand, at) : -1; if (m >= 0) q = AI.nav.pos(m); else q = [p[0]+Math.sin(an)*r, p[1], p[2]+Math.cos(an)*r]; } const a = X.spawn(k, q, { yaw: o.yaw ?? rand()*6.28, level, group: g }); if (a) { g.list.push(a); a.crew.group = g; } });
      g.left = g.list.length; for (const a of g.list) a.crew.met?.(); groups.push(g); W.emit('crew', { id: g.id, name: g.name, state: g.state, p: g.p, group: g }); if (o.calm === false) for (const a of g.list) X.wake(a); return g;
    },
    pick(level, seed = Math.floor(rand()*1e6)) { const l = []; for (const n in MIXES) if (MIXES[n].level <= level && X.fits(n)) l.push(n); const near = l.filter(n => MIXES[n].level >= level-2), q = near.length ? near : l; return q.length ? q[Math.abs(seed)%q.length] : { scuffler: 3 }; },
    // something that falls and stays for a while: a door, a ram, a bar
    litter(form, m, v) { if (things.length > 14) things.shift(); things.push({ form, p: [m[12], m[13], m[14]], v: [v[0], v[1], v[2]], yaw: Math.atan2(m[8], m[10]), pitch: 0, flat: K_FLAT[form] ?? 0, t: 0, down: false, lies: null }); },
    update(dt) {
      if (boosted) { boosted.scale = 1; boosted = null; } if (!dt) return; NUM[0] = dt; tick++; for (let i = list.length-1; i >= 0; i--) if (list[i].a.gone) list.splice(i, 1); else person(list[i]);
      for (let i = 0; i < patches.length; i++) if (patches[i].on) burn(patches[i]); S.shots.update(dt); for (let i = 0; i < things.length; i++) if (!things[i].down) fall(things[i], dt); else if (things[i].t > 37.5) things[i].t += dt;
      if (jammed !== W.time-jamAt < .3) { jammed = !jammed; if (!jammed) W.emit('jam', { on: false }); } if ((NUM[1] -= dt) < 0) { NUM[1] = .25; for (let i = 0; i < things.length; i++) if (things[i].down && things[i].t <= 37.5) things[i].t += .25; while (things.length && things[0].t > 40) things.shift(); for (let i = groups.length-1; i >= 0; i--) headcount(groups[i], i); }
    },
    draw(vp) { const P = S.props; if (fresh) heat(P); P.begin(); for (let i = 0; i < list.length; i++) { const c = list[i]; if ((c.inView || c.wide) && !c.a.hidden && !c.a.gone) c.carry?.(P); } S.shots.draw(P); for (let i = 0; i < things.length; i++) { const q = things[i]; if (q.lies && q.t <= 38) P.put(q.form, q.lies, 0, null, 0); else { P.at(q.form, q.p[0], q.p[1], q.p[2], q.yaw, q.pitch, 0, q.t > 38 ? Math.max(.01, (40-q.t)/2) : 1, null, 0); if (q.down && !q.lies) q.lies = P.last(); } } P.draw(vp); },
    glow(vp, right, up) { const L = S.glow; L.begin(); L.look(right, up); for (let i = 0; i < list.length; i++) { const c = list[i]; if (!c.a.dead && !c.a.hidden && !c.a.asleep) c.signs?.(L); } S.shots.glow(L); for (let i = 0; i < patches.length; i++) { const q = patches[i]; if (!q.on) continue; const k = Math.min(1, q.t*3, (q.secs-q.t)*1.5); L.ring(q.p, q.r, HOT, k*(.8+.2*Math.sin(W.time*9+q.p[0])), .99); L.dot(q.p[0], q.p[1]+.12, q.p[2], q.r*1.2, HOT, k*.6); } L.draw(vp); },
    stop() { for (const f of off) f?.(); X.clear(); for (const [o, n, was] of put) o[n] = was; },      // and everything is as it was before the crews came
  };
  // ---- one picture of one person, in small pieces. They are small and take no fractional numbers so that the browser compiles them early: a long function that runs once a picture never gets there,
  // and until then every number in it is a new object. What they share lies in NUM. 0: the length of this picture, 1: until groups are counted again
  const NUM = new Float64Array(2); let tick = 0;
  // Whoever is seen for the first time carries their thing through a few hundred rounds on paper, spread over eight pictures: then the browser compiles that code now and not half a minute into the fight, and stops making an object of every number. carry() only calculates, it changes nobody
  const warm = {}; let fresh = false;
  function heat(P) { fresh = false; for (let i = 0; i < list.length; i++) { const c = list[i], n = warm[c.kind] ?? 0; if (n >= 8 || !c.carry) continue; fresh = true; if (!c.a.body || c.a.dead || c.a.hidden || !(c.inView || c.wide)) continue; warm[c.kind] = n+1; for (let k = 0; k < 200; k++) { P.begin(); c.carry(P); } return; } }
  // in the picture or close to it: only then are the arms laid over the legs and the things in the hands drawn
  function seen(c) { const p = c.a.p, q = W.cam.p, d = W.cam.dir, x = p[0]-q[0], z = p[2]-q[2], s = x*x+z*z, e = x*d[0]+z*d[2]; c.inView = s < 144 || s < SIGHT*SIGHT && e > 0 && e*e > s*.0625*(d[0]*d[0]+d[2]*d[2]); }
  function near(c) { const p = c.a.p, h = S.H.p, x = p[0]-h[0], z = p[2]-h[2]; c.byHim = x*x+z*z < 625; }
  function clock(q) { q.t += NUM[0]; if (q.shown > 0) q.shown -= NUM[0]; }      // one clock each. How long they have been in a state and when they last thought are differences on it
  function think(c) { const q = c.T, s = q.t-q.last; q.last = q.t; if (q.open > 0) q.open -= s; if (q.wait > 0) q.wait -= s; if (c.slipping(s)) return; if (c.a.scripted) { c.due = false; return; }      /* somebody else directs them: they do nothing of their own */ if (c.due && c.free) { c.due = false; c.comeback(); } c.live(s); }
  function beaten(c) { const q = c.T; if (!c.told) { c.told = true; c.a.scripted = false; c.lost(); }      /* whoever placed them may take them away now */ c.after(NUM[0]); if (q.fade > 0) { q.fade = Math.max(0, q.fade-NUM[0]*2); c.a.faded = q.fade; } }
  function person(c) {
    const a = c.a, q = c.T; if (a.asleep || a.n?.doze) return; clock(q); if (((tick+c.no)&7) === 0) { seen(c); near(c); }      /* eight times a second is enough: the view is taken wide, and a whole number costs nothing */ if (a.dead) return beaten(c);
    // whoever is more than 25 m away and has nothing in hand thinks ten times a second, not sixty. The time is not lost, it comes in one piece
    if (a.act || q.slipT > 0 || c.due || c.byHim || q.t-q.last >= .1) think(c); if (!c.inView || a.act) q.holdW = 0; else if (c.hold || q.holdW > 0) arms(c);
  }
  function burn(q) { q.t += NUM[0]; if (q.t > q.secs) { q.on = false; return; } const H = S.H, dx = H.p[0]-q.p[0], dz = H.p[2]-q.p[2], d = len(dx, dz); if (q.wait > 0) q.wait -= NUM[0]; else if (q.t > .25 && d < q.r && H.grounded && Math.abs(H.p[1]-q.p[1]) < .5) { q.wait = .55; q.act.target = H; q.act.dx = d > .1 ? dx/d : 0; q.act.dz = d > .1 ? dz/d : 1; C.contact(q, H, q.act, q.act.move); } }
  function headcount(g, i) { let up = 0, fight = 0; for (const a of g.list) if (!a.dead) { up++; if (a.mode === 'fight') fight++; } g.left = up; const st = !up ? 'done' : fight ? 'fight' : 'calm'; if (st === g.state) return; g.state = st; if (!g.quiet) W.emit('crew', { id: g.id, name: g.name, state: st, p: g.list[0]?.p ?? g.p, group: g }); if (st === 'done') groups.splice(i, 1); }
  // people who were put into a group of W.ai by somebody else belong together too: they count each other, lose heart together
  const crowds = new WeakMap(); function crowd(g, a) { let q = crowds.get(g); if (!q) crowds.set(g, q = { id: 'crowd'+(++serial), name: '', title: '', level: 2, list: [], left: 0, state: 'calm', p: a.p, sol: g, size: 0, quiet: true, remove() {} }); q.list.push(a); q.size = q.list.length; q.left++; if (!groups.includes(q)) { q.state = 'calm'; groups.push(q); } return q; }
  const things = X.things = [], K_FLAT = { door: 1.5, ram: 0, prybar: 1.45, shard: 1.5, staff: 0, rifle: 0 };
  function fall(q, dt) { q.t += dt; if (q.down) return; q.v[1] -= 18*dt; for (let i = 0; i < 3; i++) q.p[i] += q.v[i]*dt; q.pitch += (q.flat-q.pitch)*Math.min(1, dt*5); const g = solid.ground(q.p[0], q.p[1]+.5, q.p[2], 1.2), y = g ? g.p[1]+.05 : -1e9; if (q.p[1] < y) { q.p[1] = y; if (q.v[1] < -2) { q.v[1] *= -.25; q.v[0] *= .5; q.v[2] *= .5; W.emit('clang', { p: [q.p[0], q.p[1], q.p[2]], force: .4, actor: null }); } else { q.down = true; q.pitch = q.flat; } } if (q.p[1] < -80) q.down = true; }
  // what the arms do between blows: a held pose laid over whatever the legs are doing. Made once per kind
  const held = new Map(), ARMS = ['armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'];
  function holding(c) { const a = c.a; return !!c.hold && (a.mode === 'fight' || c.k.always === true) && !(a.n.lost > 0) && !(a.m.hop > 0); }
  function preview(c) { const a = c.a, b = a.body, key = c.kind+c.hold; let h = held.get(key); if (!h) { const cur = b.keep(b.cur); h = b.keep(C.pose.preview(b, c.hold, 0, false, a.figure)); held.set(key, h); b.use(cur); } c.held = h; c.heldAs = c.hold; }
  function arms(c) { const q = c.T, b = c.a.body; if (!b) return; q.holdW += ((holding(c) ? 1 : 0)-q.holdW)*Math.min(1, NUM[0]*9); if (q.holdW < .02) { if (!c.hold) q.holdW = 0; return; } if (c.hold && c.heldAs !== c.hold) preview(c); if (c.held) b.mask(b.cur, c.held, q.holdW, c.armsOf ??= ARMS.filter(n => b.index[n] !== undefined)); }
  // ---- what Quill has taken does not answer
  { const I = W.input, hit = I.hit, down = I.down; put.push([I, 'hit', hit], [I, 'down', down]); I.hit = n => S.taken.size && S.taken.has(n) ? false : hit(n); I.down = n => S.taken.size && S.taken.has(n) ? false : down(n); }
  // ---- the quiet of a Jammer
  { const H = W.hero, spend = H.spend, gain = H.gain; put.push([H, 'spend', spend], [H, 'gain', gain]); H.spend = n => W.time-jamAt < .12 && n > 0 ? false : spend(n); H.gain = n => { if (!(W.time-jamAt < .12 && n > 0)) gain(n); }; }
  // ---- the ring asks them first
  const ring = AI.ring, walkOn = ring.move; put.push([ring, 'move', walkOn]); ring.move = (a, dt) => { const c = a.crew; if (c && !a.act && !(a.n.daze > 0) && !(a.n.lost > 0) && !(a.blind > 0) && !(a.n.dodge > 0) && !a.n.hide && c.move(dt) === true) { AI.brain.look(a, eyes(S.H), .3); a.n.doing = 'fight'; return; } walkOn(a, dt); };
  const E = [0, 0, 0], eyes = H => { E[0] = H.p[0]; E[1] = H.p[1]+1.1; E[2] = H.p[2]; return E; };
  off.push(W.on('tell', e => { const c = e.from?.crew, r = e.from?.act; if (!c || !r?.move) return; r.move = S.scaled(r.move, c.level); c.swings++; if (c.k.role !== 'street' || c.level >= 3) e.from.poise = 0;      /* whoever strikes stands firm again: see brace() */ if (c.level === 1 && !r.feint && r.wind < 1.3) { const b = 60/C.beat().bpm; r.left += b; r.wind += b; r.on += 1; } c.began?.(r); }));      // beginners announce themselves a beat longer
  off.push(W.on('hit', e => { if (boosted) { boosted.scale = 1; boosted = null; } const c = e.to?.crew; if (c) { c.hits++; c.shown = 1.4; c.struckBy?.(e); } }), W.on('burst', e => { for (const c of [...list]) if (!c.a.dead) c.burst?.(e); }), W.on('roped', e => e.actor?.crew?.roped?.(e)), W.on('evade', e => e.from?.crew?.missed?.(e)), W.on('hurt', e => { const f = e.from?.owner ?? e.from; f?.crew?.landed?.(e); }), W.on('respawn', () => { S.shots.clear(); S.taken.clear(); }));
  for (const n of ['hit', 'parry', 'burst', 'dash', 'gear']) off.push(W.on(n, e => { for (let i = 0; i < list.length; i++) list[i].hear?.(n, e); }));
  announce(W, X); return X;
}
