// The Choir and the people of Lantern Ward. Sol owns this folder. Interface in ENGINE.md, tuning in tune.js.
//   W.ai.spawn(figure, p, {yaw, group}) -> actor     W.ai.clearAll()     W.ai.noise(p, loudness 0..1, kind)
//   actor.alert 0..1 (over .6 is fighting), actor.mode calm|curious|search|fight, actor.group, actor.channel (lamp being relit)
//   W.ai.torches[]  { p, d, on 0..1, range, angle, kind: 'torch'|'lamp', actor }, the same objects every frame, for effects and light
//   W.ai.waves[]    feelings running through the Choir { on, p, t, kind, reach }, speed in W.ai.waveSpeed, for effects and sound
//   actor.scripted = true   hands off: no thinking, no senses, no place in the ring, never sleeps. Walking (actor.m), clips (actor.n.doing), head, lights and flinches still run. Set it to false to give the actor back
//   W.ai.spawn(figure, p, { yaw, group, type, deaf }): deaf = not one of the Choir, their nerve does not reach them (nerve.js).  W.ai.walk = go, drive, done and the rest of walk.js for people from other modules.
//   W.ai.spawn(figure, p, { yaw, group, type }): a figure not in tune.js gets a blade's numbers, changed by type { r, h, hp, walk, wary, run, ring .. }.   W.beat.hold = bpm sets the tempo from outside, 0 gives it back
//   W.ai.room(n)    is there room for n more people (the ward holds 24 of mine, sleeping ones included; the Choir has 18 places of its own, so a full street never keeps an encounter asleep)
//   W.ai.civs.most = 0 stops my own passers-by, .adopt(actor, from) gives me a civilian to run (from: scared of that point), .release(actor) gives one back
//   W.ai.eyes       { k 0..1 how close anybody is to seeing the hero, actor, exposure }     W.ai.rescue { left, total, p, reach } or null
//   W.ai.encounters [{ id, p, name, state: wait|set|done }]     events added to ENGINE.md: encounter {id, state, p}, rescued {actor}, taken {actor}
//   W.beat          { bpm, phase, count, broken (seconds the Choir is out of step), heat 0..1, pulse, in(n) }
import { rng, clamp, damp } from '../engine/math.js';
import { hypot, TYPE, TORCH, NERVE, DOZE, FIRE } from './tune.js';
import { createNav } from './nav.js';
import { createWalk } from './walk.js';
import { createNerve } from './nerve.js';
import { createSenses } from './senses.js';
import { createBrain } from './brain.js';
import { createRing } from './ring.js';
import { createCivs } from './civ.js';
import { createEncounters } from './encounters.js';
import { createAnimate } from './animate.js';
import { LINES, NAMES } from './lines.js';
const FULL = 24;
export function createAI(W) {
  const rand = rng(20417), nav = createNav(W.city.solid, W.city.bounds), choir = [], everyone = [], X = { W, nav, rand, choir, everyone, mem: { p: [0, 0, 0], v: [0, 0, 0], t: -99, high: false } }; let serial = 0;

  // ---- voices: one at a time, and only when the hero is close enough to hear them
  const said = new Map(), voice = { t: -9, next: -9, prio: 0, reply: null, replyT: 0 };
  const speak = (a, text) => { const secs = 1.3+text.length*.052; voice.t = W.time; voice.next = W.time+secs; a.n.speakT = secs; W.emit('say', { who: a.voice, text, secs, actor: a, p: a.p }); };
  X.say = (a, key, prio = 0, partner) => {   // prio 0 idle chatter, 1 useful, 2 important
    const L = a.crew ? a.crew.lines?.[key] : LINES[key], H = W.hero; if (!L?.length || a.dead || hypot(a.p[0]-H.p[0], a.p[1]-H.p[1], a.p[2]-H.p[2]) > (prio > 1 ? 42 : 24)) return false; if (W.time < voice.next+(prio > 1 ? -1 : prio ? .4 : 5) && !(prio > voice.prio)) return false;
    const last = said.get(key) ?? -1; let i = Math.floor(rand()*L.length); if (i === last) i = (i+1)%L.length; said.set(key, i); voice.prio = prio; voice.reply = null; const l = L[i]; if (Array.isArray(l)) { speak(a, l[0]); if (partner) { voice.reply = partner; voice.replyT = voice.next+.35; voice.text = l[1]; } } else speak(a, l); return true;
  };

  X.walk = createWalk(W, nav, rand); X.nerve = createNerve(W); X.senses = createSenses(W); const { walk, nerve, senses } = X; const brain = X.brain = createBrain(X), ring = createRing(X), anim = X.anim = createAnimate(X); X.spawn = spawn; X.remove = remove; X.room = n => everyone.length+n <= FULL; X.places = n => choir.length+n <= 18; X.drop = g => { const i = brain.groups.indexOf(g); if (i >= 0) brain.groups.splice(i, 1); }; const civs = X.civs = X.civs = createCivs(X), enc = X.enc = createEncounters(X);

  function spawn(figure, p, opt = {}) {
    const t = TYPE[figure] ??= { ...TYPE.choir_blade, bare: true, ...opt.type }, civ = figure === 'civilian', names = NAMES[figure] ?? NAMES.civilian, tall = opt.type?.h ?? W.figures?.defs?.[figure]?.height ?? t.h; nav.need(p);      // as tall as the figure really is
     const a = { id: figure+(++serial), team: civ ? 'civ' : 'choir', figure, p: [p[0], p[1]+.03, p[2]], v: [0, 0, 0], yaw: opt.yaw ?? 0, r: t.r, h: tall, hp: t.hp, maxHp: t.hp, grounded: true, wall: null, hidden: false, asleep: false, flash: 0, seams: 1, seams0: 1, state: '', stun: 0, dead: false, alert: 0, mode: 'calm', group: null, channel: null, blind: 0, act: null, hurtAt: 0, voice: names[serial%names.length],
      // what the figures, the poses and the ground add later, here from the start: one kind of object for everybody (see B.setup in brain.js)
      ceiling: false, floor: null, pal: null, glow: null, kinds: null, skin: null, skin0: null, swift: null, skinAt: -1, skinFrame: -1, poseFrom: null, lastMove: '', deaf: !!opt.deaf, crew: null };
    W.city.solid.push(a.p, a.r, a.h); a.torch = { p: [p[0], p[1]+1.3, p[2]], d: [0, 0, 1], on: 0, range: figure === 'choir_lantern' ? TORCH.lamp : TORCH.range, angle: figure === 'choir_lantern' ? TORCH.lampAngle : TORCH.angle, kind: figure === 'choir_lantern' ? 'lamp' : 'torch', actor: a };
    brain.setup(a); walk.setup(a); anim.setup(a); if (civ) { civs.setup(a); if (opt.look) civs.dress(a, opt.look); if (!opt.plan) civs.list.push(a); } else { choir.push(a); senses.torches.push(a.torch); W.combat?.setup?.(a); if (opt.group) brain.join(a, opt.group); } everyone.push(a); W.actors.push(a); return a;
  }
  const cut = (l, x) => { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); };
  // also for somebody another module put into W.actors: they may have no walk, torch or group of mine
  function remove(a) { if (!a) return; walk.stop(a); cut(W.actors, a); cut(everyone, a); cut(choir, a); cut(senses.torches, a.torch); cut(civs.list, a); cut(ring.list, a); if (a.group?.list) cut(a.group.list, a); a.gone = true; }

  // ---- what they hear and feel
  const hush = () => W.hero.suit?.noise ?? 1;      // how loud the suit he wears is; 1 without one
  W.on('step', e => { if (e?.p) brain.hear(e.p, (e.loud ?? .4)*hush(), 'step'); });
  W.on('land', e => { const l = clamp(((e.speed ?? 0)-4)/15)*(e.machine ? 1 : hush()); if (l > .05) { brain.hear(e.p ?? W.hero.p, l, 'land'); civs.noise(e.p ?? W.hero.p, l); } });
  W.on('jump', e => { const l = clamp(e?.launch ?? 0); if (l > .1) { const p = e.p ?? W.hero.p; brain.hear(p, (.35+.55*l)*hush(), 'launch'); civs.noise(p, l*hush()); } });
  W.on('noise', e => { if (e?.p && !FIRE.own[e.kind]) { const l = e.loud > 1 ? clamp(e.loud/24) : e.loud ?? .5; brain.hear(e.p, l, e.kind ?? 'noise'); civs.noise(e.p, l); } });
  W.on('hit', e => { if (e.to?.team !== 'choir') return; const m = e.to.n; if (m && m.by !== W.hero) m.by = e.from ?? null; if (e.kind !== 'takedown') { nerve.send('hurt', e.to.p, e.kind === 'light' ? .6 : 1, e.to, 30); if (e.from === W.hero) brain.hear(e.p ?? e.to.p, .5, 'hit'); } });
  W.on('parry', e => { if (e.to && e.to !== W.hero && e.from !== W.hero) return; const k = e.perfect ? 1.35 : .8; W.beat.broken = Math.max(W.beat.broken, e.perfect ? 2.2 : 1.1); const o = e.from === W.hero ? e.to : e.from; nerve.send('parry', o?.p ?? W.hero.p, k, null, e.perfect ? 30 : 14); if (e.perfect) { const v = ring.list[Math.floor(rand()*ring.list.length)]; if (v) X.say(v, 'parry', 1); } });
  W.on('takedown', e => { if (e.to) e.to.takenFrom = e.kind; });
  const fallen = []; W.on('down', e => { if (e.actor?.team === 'choir') fallen.push(e.actor, W.time); });
  W.on('blackout', e => { const id = e.block?.id ?? e.block; for (const g of brain.groups) for (const a of g.list) if (!a.dead && !a.asleep && W.city.blockAt(a.p)?.id === id) { nerve.send('dark', a.p, 1, null, 30); return; } });
  W.on('respawn', () => brain.settle()); W.on('died', () => { W.beat.mood = 0; });
  W.on('beat', () => { ring.beat(); brain.count(); });

  // ---- build the map near the start now, the rest in the background while the title is up, then in slices
  { const t = performance.now(); while (!nav.ready && performance.now()-t < 160) nav.build(20, W.hero?.p ?? W.city.spawn.p); }
  if (typeof requestIdleCallback === 'function') { const idle = d => { if (nav.ready) return; nav.build(Math.min(7, Math.max(2, d.timeRemaining()-2)), W.hero?.p); requestIdleCallback(idle, { timeout: 90 }); }; requestIdleCallback(idle, { timeout: 90 }); }

  // Whoever stands in the canal has had enough: the Choir is out after a second, a civilian climbs back to the street. Asked by what is under the feet, not by height: the arcades at -3.9 are dry
  function open(a) { let far = -1, x = 0, z = 1; const o = [a.p[0], a.p[1]+.7, a.p[2]]; for (let i = 0; i < 8; i++) { const y = a.yaw+i*.7854, d = [Math.sin(y), 0, Math.cos(y)], h = W.city.solid.ray(o, d, 6), t = h ? h.t : 6; if (t > far+.01) { far = t; x = d[0]; z = d[2]; } } return [x, 0, z]; }
  function soak(dt) {
    for (const a of everyone) {
      if (a.dead || a.asleep || a.scripted || a.foe) continue; if (!a.grounded || a.floor?.kind !== 'water') { a.n.wet = 0; continue; } if ((a.n.wet = (a.n.wet ?? 0)+dt) < 1) continue;
      if (a.team === 'choir') { a.n.wet = 0; W.fx?.splash?.([a.p[0], a.p[1]+.05, a.p[2]], 1.4); W.combat?.hit?.(a, a, { kind: 'heavy', effect: 'down', damage: 999, push: 0, lift: 0, stun: 1, quiet: true, dir: open(a) }); }      // from himself: it is not the hero's blow, and must not end his Fade. Towards open water, because combat books a body that meets a wall to the hero
      else if (walk.unseen(a) || a.n.wet > 4) { const g = nav.node(a.p, 14, 8); if (g < 0) continue; const p = nav.pos(g); walk.stop(a); a.p[0] = p[0]; a.p[1] = p[1]; a.p[2] = p[2]; a.v[0] = a.v[1] = a.v[2] = 0; a.n.wet = 0; }
    }
  }

  let round = 0; const due = new Float64Array(2);      // seconds until the slow round [0] and until the hero is measured again [1]
  function update(dt) {
    const H = W.hero, now = W.time; if (!nav.ready) nav.build(1.2, H.p); nav.think(420); ring.refresh();
    let top = 0, who = null; for (const a of choir) if (!a.dead && !a.asleep && a.n.sus > top) { top = a.n.sus; who = a; } W.beat.mood = ring.list.length ? 2 : top > .4 || brain.groups.some(searching) ? 1 : 0; nerve.update(dt, choir, brain.feel); ring.refresh(); ring.update(dt); if (ring.list.length) brain.lose();
    if ((due[1] -= dt) < 0) { due[1] = .1; senses.measure(H, .1); }
    for (let i = 0; i < fallen.length; i += 2) { const a = fallen[i], loud = a.mode === 'fight' || !a.takenFrom; ring.falls += a.mode === 'fight' ? 1 : 0; nerve.send(loud ? 'down' : 'hush', a.p, 1, a, loud ? NERVE.reach : 13); if (loud && ring.list.length > 1) { const v = ring.list.find(b => b !== a && !b.dead); if (v) X.say(v, 'down', 1); } else if (loud && ring.list.length <= 1 && !choir.some(b => !b.dead && b.mode === 'fight')) { voice.prio = 0; } if (a.torch) a.torch.on = 0; a.seams = 0; } fallen.length = 0;
    if ((due[0] -= dt) < 0) { due[0] += .25; if (due[0] < -.2) due[0] = 0; round = 1; for (const g of brain.groups) brain.live(g, .25); } else if (round === 1) { round = 2; enc.update(.25); } else if (round === 2) { round = 3; civs.update(.25); } else if (round === 3) { round = 0; soak(.25); for (let i = everyone.length-1; i >= 0; i--) { const a = everyone[i]; if (a.expire > 0 && (a.expire -= .25) <= 0) { if (walk.unseen(a) || hypot(a.p[0]-H.p[0], a.p[2]-H.p[2]) > 55) remove(a); else a.expire = 3; } } }
    if (voice.reply && now > voice.replyT) { if (!voice.reply.dead && voice.reply.mode === 'calm') speak(voice.reply, voice.text); voice.reply = null; }
    walk.apart(everyone, H, dt);
    let minds = DOZE.minds; for (let i = 0; i < everyone.length; i++) {
      const a = everyone[i], n = a.n; if (a.asleep) continue; if (n.doze && !a.dead) { if (a.act || a.stun > 0 || a.mode !== 'calm' || a.scripted || a.hurtAt > n.hurtSeen) n.doze = false; else { a.m.sp = a.m.fwd = a.m.side = a.m.turn = 0; n.far = hypot(a.p[0]-W.cam.p[0], a.p[1]-W.cam.p[1], a.p[2]-W.cam.p[2]); if (a.team === 'choir') glow(a, dt); anim.update(a, dt); continue; } } const far = hypot(a.p[0]-W.cam.p[0], a.p[1]-W.cam.p[1], a.p[2]-W.cam.p[2]), civ = a.team === 'civ'; if (a.dead) { if (n.grip) n.grip = 0; a.torch.on = 0; a.seams = damp(a.seams, .06, 3, dt); a.alert = 0; anim.update(a, dt, far); continue; }
      if (n.flinch > 0) n.flinch = Math.max(0, n.flinch-dt*2.6*(n.flinch+.35)); if (n.startle > 0) n.startle = Math.max(0, n.startle-dt*1.7); if (n.spark > 0) n.spark = Math.max(0, n.spark-dt*2.2); if (n.speakT > 0) n.speakT -= dt;
      if (a.scripted && n.think > 1) n.think = 0; if ((n.think -= dt) < 0 && minds > 0) { minds--; const every = a.mode === 'fight' ? .12 : far < 45 ? .16 : .42, step = every-n.think; n.think = every; if (a.scripted) { n.sees = n.sus = 0; n.role = ''; } else civ ? civs.think(a, step) : brain.think(a, step); }
      const lod = far > 95 ? 5 : far > 55 ? 2 : 1; n.acc = (n.acc ?? 0)+dt; if (lod > 1 && (W.frame+i)%lod) continue; const step = Math.min(n.acc, .1); n.acc = 0;
      // scripted: whoever wrote the script steers; only being thrown off wears away here
      if (!civ && a.mode === 'fight') { if (!a.scripted) ring.move(a, step); else { if (n.lost > 0) n.lost -= step; if (n.daze > 0) n.daze -= step; } } brain.head(a, step); if (!civ) brain.lights(a, step);
      if (!a.act) { if (!civ && a.mode === 'calm' && a.m.mode === 1 && !(n.nerves > .3)) { const s = a.m.speed; a.m.speed = s*anim.inStep(a); walk.update(a, step); a.m.speed = s; } else walk.update(a, step); anim.phase(a, step); } else { const m = a.m; m.px = a.p[0]; m.pz = a.p[2]; m.sp = hypot(a.v[0], a.v[2])*.5; m.node = -1; m.hop = 0; m.rest = 0; if (m.mode === 1) walk.stop(a); }
      if (a.p[1] < W.city.bounds[1]*0-60) { const g = nav.node(a.group?.home ?? W.city.spawn.p, 6, 6); a.p = g >= 0 ? nav.pos(g) : [...W.city.spawn.p]; a.v[0] = a.v[1] = a.v[2] = 0; }
      if (!civ) { glow(a, step); const want = a.mode === 'fight' ? 1 : a.mode === 'search' ? .55 : a.mode === 'curious' ? .3+.2*n.sus : n.sus*.3; a.alert = a.mode === 'fight' || a.act?.react ? Math.max(a.alert, want) : damp(a.alert, want, 6, step); if (a.torch.on > .02) hand(a, far); }
      n.far = far; anim.update(a, step);
    }
    const hot = ring.list.length > 0, open = hot ? 1 : Math.max(top, senses.exposure*.5); H.stealth = damp(H.stealth ?? 0, hot && now-X.mem.t < 1 ? 0 : 1-clamp(open), 7, dt); A.eyes.k = hot ? 1 : top; A.eyes.actor = who; A.eyes.exposure = senses.exposure;
  }
  const searching = g => g.mode === 'search' && !g.asleep;
  // the cords on their bodies: one pulse through all of them, bright when it matters, stuttering when the rhythm breaks
  function glow(a, dt) {
    if (a.act) return; const n = a.n, b = W.beat, sync = n.lost > 0 || b.broken > 0; let s; if (sync) s = .25+1.1*(Math.sin(W.time*31+n.seed*7)*Math.sin(W.time*13+n.seed) > .35 ? 1 : 0); else if (n.nerves > .4 && a.mode !== 'fight') s = .55+.35*Math.sin(W.time*9+n.seed); else { const d = a.group ? (a.group.list.indexOf(a)%6)*.055 : 0, p = Math.exp(-(((b.phase-d)%1+1)%1)*4.6); s = a.mode === 'fight' ? .75+1.35*p : a.mode === 'calm' ? .45+.65*p : .65+.9*p; }
    if (n.role === 'go') s += .9; s += n.spark*3.2; s *= 1-.75*clamp(n.flinch); a.seams = damp(a.seams, s, sync ? 40 : 18, dt);
  }
  const PALM = [0, -.10, 0], NONE = undefined, HOLD = [.5, .5, .5];      // HOLD: body.socket writes into it, read at once
  function hand(a, far) { const t = a.torch, y = a.yaw+a.n.lookYaw*.9; if (a.body && far < 40 && !a.hidden) { const s = a.body.def.sockets, p = s?.lamp ? a.body.socket('lamp', NONE, HOLD) : s?.batonLTip ? a.body.socket('batonLTip', NONE, HOLD) : a.body.socket('handL', PALM, HOLD); if (Math.abs(p[0]-a.p[0])+Math.abs(p[2]-a.p[2]) < 3) { t.p[0] = p[0]; t.p[1] = p[1]; t.p[2] = p[2]; return; } } const s = Math.sin(y), c = Math.cos(y); t.p[0] = a.p[0]+s*.42+c*.2; t.p[1] = a.p[1]+a.h*.74; t.p[2] = a.p[2]+c*.42-s*.2; }

  const A = { update, draw() {}, spawn, remove, nav, walk, room: n => X.room(n), waves: nerve.waves, waveSpeed: NERVE.speed, torches: senses.torches, eyes: { k: 0, actor: null, exposure: 0 }, rescue: null, encounters: enc.list, enc, brain, ring, civs, groups: brain.groups,
    group: opt => { const p = opt.home ?? W.hero.p, g = brain.group({ ...opt, home: [...p] }); if (!g.loop) { const n = nav.node(p, 4, 2); g.loop = [[...p]]; for (let i = 0; i < 3; i++) { const m = nav.around(p, 5, 14, rand, n); if (m >= 0) g.loop.push(nav.pos(m)); } if (g.loop.length < 2) g.loop.push([...p]); } return g; },
    noise(p, loud = .5, kind = 'noise') { W.emit('noise', { p, loud, kind }); },
    clearAll() { for (const a of [...everyone]) remove(a); brain.groups.length = 0; for (const e of enc.list) { e.group = e.captive = null; if (e.state === 'set') e.state = 'wait'; } A.rescue = null; } };
  return A;
}
