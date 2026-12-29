// When and where things happen in free roam. createDirector(W, R) -> { list, foes, start(id, opt), clear(), begin(), end(), fell(), pace(), update(dt), draw, glow }
// Up to eight cases are known at once. A far one is a dozen numbers: where, what, how long it will last without him. It becomes people and machines when he comes near, and one step of a small
// generator (crimes.js) a frame from then on. At most two are alive together. Every so often one starts close by, ahead of the way he moves, and quiet stretches are part of the rhythm.
import { createCast } from './foes.js';
import { CRIMES } from './crimes.js';
const CASES = 8, DOTS = 24, HERE = 100, REST = 125, GONE = 165,      // nearer than HERE it becomes people, beyond REST they sleep, beyond GONE it is over
  flat = (a, b) => { const x = a[0]-b[0], z = a[2]-b[2]; return Math.sqrt(x*x+z*z); }, dist = (a, b) => { const x = a[0]-b[0], y = a[1]-b[1], z = a[2]-b[2]; return Math.sqrt(x*x+y*y+z*z); };
const ALONE = 165;      // seconds after which a thing nobody comes near is over by itself
// who a crew is, said by Teo the first time it turns up. After that he only names it
const NEWS = {
  'Loose Change': 'Teo: That\'s not the Choir. Loose Change, they call themselves. Cold, bored, and never fewer than three.', 'The Tollmen': 'Teo: No masks, no singing. Tollmen. They put a door across a street and charge you for the other side.', 'Ostler Contract': 'Teo: New people. Ostler Contract. Somebody pays them by the hour, so they don\'t chat.',
  'The Unlit': 'Teo: I count two, and I don\'t like it, because there were four. The Unlit. Stay close to a lamp.', 'Freelancers': 'Teo: Freelancers. They build their own trouble, and then they sign it.', 'The Nine Stairs': 'Teo: One of them is from the Nine Stairs. They don\'t steal. They want to know how good you are.' };
export function createDirector(W, R) {
  const H = W.hero, solid = W.city.solid, foes = createCast(W), rand = () => W.ai.rand?.() ?? Math.random(), pick = l => l[Math.floor(rand()*l.length)], X = () => W.story?.X, nav = W.ai.nav, used = {};
  const list = CRIMES.map(k => ({ on: true, ...k })), byId = new Map(list.map(k => [k.id, k])), D = { list, foes, W, cases: [], hot: null, why: '', tried: '', wait: 12, count: 0, last: '', X: null }; let serial = 0, slow = 0, quietFor = 0, muteT = 0, since = 0, sinceBig = 0, again = 0; const past = ['', '', ''], BIG = new Set(['gangs', 'duel', 'boss', 'hostage', 'ambush', 'vehicle']);
  // ---- places. Roofs with room to stand are looked for a few a frame and then known for good
  const stops = W.city.points.patrols.flat().filter(p => p[1] < 16), perches = W.city.points.perches ?? [], roofs = []; let probe = 0;
  const room = (p, r) => { const g = solid.ground(p[0], p[1]+1, p[2], 3); if (!g || g.box?.kind === 'water') return false; for (let i = 0; i < 8; i++) { const a = i*.7854, q = solid.ground(p[0]+Math.sin(a)*r, g.p[1]+1.2, p[2]+Math.cos(a)*r, 2.4); if (!q || Math.abs(q.p[1]-g.p[1]) > .5 || q.box?.kind === 'water') return false; } return !solid.ray([p[0], g.p[1]+1.6, p[2]], [0, 1, 0], 6); };
  // one look a frame: a new place, or the next wider ring of eight rays round the one that is being tried. Sixty roofs are plenty
  const RINGS = [2.6, 4, 6, 9]; let at = null, ring = 0, fits = 0; const spot = () => { const o = probe%(perches.length*3), p = perches[Math.floor(o/3)], k = o%3, a = rand()*6.283, d = 2+k*3.5, q = [p[0]+Math.sin(a)*d, p[1]+.3, p[2]+Math.cos(a)*d], g = solid.ground(q[0], q[1]+1, q[2], 5); probe += 11; if (!g || g.p[1] < 9 || g.p[1] > 78) return; q[1] = g.p[1]; for (let i = 0; i < roofs.length; i++) { const r = roofs[i].p, x = r[0]-q[0], z = r[2]-q[2]; if (x*x+z*z < 81 && Math.abs(r[1]-q[1]) < 5) return; } at = q; ring = fits = 0; };
  const scout = n => { for (; n-- > 0 && probe < perches.length*3*11 && roofs.length < 60;) { if (!at) { spot(); continue; } if (room(at, RINGS[ring])) { fits = RINGS[ring++]; if (ring < 4) continue; } if (fits) roofs.push({ p: at, r: fits }); at = null; } };
  const ahead = p => { const sp = Math.sqrt(H.v[0]*H.v[0]+H.v[2]*H.v[2]), fx = sp > 3 ? H.v[0]/sp : W.cam.dir[0], fz = sp > 3 ? H.v[2]/sp : W.cam.dir[2], d = flat(p, H.p) || 1; return ((p[0]-H.p[0])*fx+(p[2]-H.p[2])*fz)/d; };
  const free = (p, r = 34) => { for (const c of D.cases) if (c.busy && flat(c.p, p) < r && Math.abs(c.p[1]-p[1]) < 22) return false; for (const m of W.world?.marks ?? []) if (m.kind === 'post' && m.state === 'held' && m.p && flat(m.p, p) < 38) return false; return true; };
  const best = (l, at, r0, r1, tries, ok) => { let b = null, bs = -9; for (let k = 0; k < tries && l.length; k++) { const o = pick(l), p = at(o), d = flat(p, H.p); if (d < r0 || d > r1 || !free(p) || ok && !ok(o, p)) continue; const s = ahead(p)*(r1 < 120 ? 1.2 : .3)+rand(); if (s > bs) { bs = s; b = o; } } return b; };
  // a standing place on the ground near p, or null when the map of floors is not there yet
  const floor = (p, rings = 4) => { nav.need(p); const n = nav.node(p, rings, 2.5); return n >= 0 ? nav.pos(n) : null; };
  const place = (where, r0, r1, size = 2.6) => {
    if (where === 'roof') { const o = best(roofs, q => q.p, r0, r1, 30, q => q.r >= size); return o && [...o.p]; }
    if (where === 'high') { const l = W.heights?.decks ?? [], o = best(l, q => q.p, r0, r1*1.6, 20); return o && [o.p[0], o.y ?? o.p[1], o.p[2]]; }
    if (where === 'air') { const p = best(stops, q => q, r0, r1, 30); if (!p) return null; const q = [p[0], p[1]+16+rand()*12, p[2]]; return solid.clear([p[0], p[1]+1.5, p[2]], q) ? q : null; }
    if (where === 'route') return byId.get('vehicle')?.find?.(D, r0, r1) ?? null;
    const p = best(stops, q => q, r0, r1, 36, (o, q) => r0 > 70 || flat(q, H.p) > 42 || W.ai.civs.hidden(q)); if (!p) return null; if (flat(p, H.p) > 95) return [...p]; return floor(p) ?? null; };
  D.place = place; D.floor = floor; D.room = room; D.roofs = roofs;

  // the story's director of people, for those who can be directed: machines have a will of their own
  const C = () => W.story?.X?.cast, able = a => !!a?.n && !!a.m && !a.gone, cast = { doing(a, clip, talk) { if (able(a)) C()?.doing(a, clip, talk); }, face(a, p) { if (able(a) && p) C()?.face(a, p); }, walk(a, to, speed, near) { if (able(a) && !a.dead) C()?.walk(a, to, speed, near); }, stop(a) { if (able(a)) { C()?.live.delete(a); C()?.stop(a); } }, course(a, l, f) { if (able(a)) C()?.course(a, l, f); }, get live() { return C()?.live ?? new Map(); } };
  // ---- a case, and what its generator may call. Everything it takes is given back in close()
  const make = i => {
    const c = { id: i, p: [0, 0, 0], kind: '', name: '', level: 1, state: 'free', r: 0, icon: '', dist: 1e9, seen: false, hp: 1, busy: false, live: false, def: null, t: 0, life: 0, left: 0, gen: null, people: [], given: [], off: [], undo: [], called: false, gap: 0, lone: 0, nap: false, aware: false, side: null, over: -1, result: '' };
    const f = c.focus = { spot: c, title: '', line: '', step: 0, steps: 0, t: 0, limit: 0, stakes: 0 };
    c.W = W; c.H = H; c.D = D; c.R = R; c.cast = cast; c.X = X; c.rand = rand; c.pick = pick; c.flat = flat; c.gone = false;
    c.line = (key, all) => { const u = used[key] ??= []; if (u.length >= all.length) u.length = 0; const l = all.map((_, i) => i).filter(i => !u.includes(i)), i = pick(l); u.push(i); return all[i]; };
    c.say = (lines, after = 0) => { if (c.crew && (Array.isArray(lines) ? lines : [lines]).some(s => s?.startsWith?.('Choir:'))) return; const r = X()?.radio; if (r && lines && (!r.busy || r.left < 5)) r.say(lines, { after }); }; c.voice = (name, a) => { if (!a || c.crew && name === 'Choir') return; a.voice = name; X()?.radio.who.set(name, a); };
    c.on = (n, fn) => c.off.push(W.on(n, fn)); c.keep = fn => { c.undo.push(fn); return fn; };
    c.near = (p, r0, r1) => { const n = nav.around(p, r0, r1, rand, nav.node(p, 3, 2), false); return n >= 0 ? nav.pos(n) : null; };
    c.spread = (p, r0, r1) => { for (let k = 0; k < 6; k++) { const q = c.near(p, r0, r1); if (q && Math.abs(q[1]-p[1]) < 2.5) return q; } const a = rand()*6.283, q = [p[0]+Math.sin(a)*r0, p[1], p[2]+Math.cos(a)*r0], g = solid.ground(q[0], p[1]+1.2, q[2], 2.6); return g ? [q[0], g.p[1], q[2]] : [...p]; };
    c.foe = (kind, p, o = {}) => { const a = foes.bring(kind, p, { calm: true, hands: true, level: c.level, ...o }); if (a) { c.people.push(a); if (o.yaw === undefined && a.p) a.yaw = rand()*6.283; } return a; };
    // something that goes on beside the main course, a step a frame
    c.also = f => { c.side = f(); };
    // n people of the kinds that suit this place and level, one a frame so that no frame carries them all. Choir hands wait for wake()
    // the radar, the line at the top and Teo say whose work it is
    const met = D.met ??= new Set(); c.meet = (k, name) => { c.crew = k.team; c.name = name ?? `${c.def.name} by ${k.team.replace(/^The /, 'the ')}`; c.say(met.has(k.team) ? k.lines ? pick(k.lines) : `Teo: ${k.team} again.` : NEWS[k.team] ?? `Teo: ${k.team}. They are new here.`, 1.5); met.add(k.team); };
    // one of the crews instead of the Choir: a mix of at most two kinds that suits the level and the hour (by day only the harmless ones). They keep their own names and words, so what the Choir would say here is left out
    c.crewOf = n => { const Q = W.crews; if (!Q?.mixes || !Q.fits || rand() > .5) return null; const top = (W.light.day?.k ?? 0) > .5 ? Math.min(2, c.level) : c.level, l = []; for (const m in Q.mixes) { const x = Q.mixes[m], ks = Object.keys(x.who); let all = 0; for (const k of ks) all += x.who[k]; if (x.level <= top && x.level >= top-2 && ks.length <= 2 && all <= n+2 && foes.room(all) && Q.fits(m) && ks.every(k => { const q = foes.byId.get('crew_'+k); return q && !q.off && foes.ok(q); })) l.push(x); }
      // no mix fits, as long as only a few kinds are let in: then several of one kind
      if (!l.length) for (const q of foes.list) if (q.id.startsWith('crew_') && !q.boss && !q.off && q.where === 'street' && q.level <= top && q.group[1] > 1 && foes.ok(q)) { const m = Math.max(q.group[0], Math.min(q.group[1], n)); if (foes.room(m)) l.push({ who: { [q.id.slice(5)]: m } }); } return l.length ? pick(l) : null; };
    c.gang = function* (n, p, { r0 = 1.4, r1 = 4, where = 'street', hands = true, max = c.level+1, calm = true, group = null, look = null, crew = where === 'street' } = {}) { const l = []; let machine = 0;
      const mix = crew && hands ? c.crewOf(n) : null; if (mix) { const g = group ?? W.ai.group({ home: [...p] }), who = Object.keys(mix.who).flatMap(k => Array(mix.who[k]).fill('crew_'+k)); c.meet(foes.byId.get(who[0])); for (let i = 0; i < who.length; i++) { if (i) yield; const k = foes.byId.get(who[i]), at = i ? c.spread(p, r0+k.size*.3, r1+k.size*.5) : p, a = c.foe(k, at, { hands, calm, group: g, yaw: look ? Math.atan2(look[0]-at[0], look[2]-at[2]) : undefined }); if (a) l.push(a); } for (const a of l) a.crew?.met?.(); if (l.length) return l; c.crew = ''; c.name = c.def.name; }
      for (let i = 0; i < n; i++) { if (!foes.room(1)) break; if (i) yield; const k = foes.pick({ where: i && machine ? 'street' : where, level: 1+rand()*c.level*.75, max, test: q => q.mine || !q.against && !machine && q.size < 4 && rand() < .5 }) ?? foes.byId.get('choir_blade'); if (!k.mine) machine++; const at = i ? c.spread(p, r0+k.size*.3, r1+k.size*.5) : p, a = c.foe(k, at, { hands, calm, group, yaw: look ? Math.atan2(look[0]-at[0], look[2]-at[2]) : undefined }); if (a) { l.push(a); if (k.lines && rand() < .6) c.say(pick(k.lines), 1.5); } } return l; };
    c.civ = (p, o) => { const q = X()?.cast; if (!q) return null; const a = q.civ(p, { voice: 'Resident', ...o }); c.given.push(a); X().radio.who.set('Resident', a); return a; };
    c.thing = (kind, p, o) => { const t = X()?.things.make(kind, p, o); if (t) c.undo.push(() => { if (!t.taken) t.remove(); }); return t; };
    c.wake = l => { for (const a of l) if (!a.dead && !a.gone) { a.scripted = false; W.ai.brain.spot(a); if (a.foe) a.alert = Math.max(a.alert ?? 0, .8); } };
    c.beaten = l => { for (let i = 0; i < l.length; i++) if (!l[i].dead && !l[i].gone) return false; return true; }; c.alive = l => { let n = 0; for (let i = 0; i < l.length; i++) if (!l[i].dead && !l[i].gone) n++; return n; };
    c.known = l => { for (let i = 0; i < l.length; i++) if (!l[i].dead && (l[i].alert ?? 0) >= .6) return true; return false; };
    c.d = p => dist(p ?? c.p, H.p); c.step = (title, line, step = 0, steps = 0) => { f.title = c.crew && title === c.def.name ? c.name : title; f.line = line; f.step = step; f.steps = steps; }; c.limit = s => { f.limit = s; f.t = 0; }; c.follow = p => { c.track = p; };
    c.wait = function* (s) { const t = c.t+s; while (c.t < t) yield; }; c.until = function* (fn, s = 1e9) { const t = c.t+s; while (!fn()) { if (c.t > t) return false; yield; } return true; };
    c.hold = function* (p, text, secs) { let k = 0; while (k < secs) { const q = typeof p === 'function' ? p() : p; if (!q) return false; if (dist(q, H.p) < 2.7 && H.hp > 0) { W.ui?.prompt?.('use', text, q); if (W.input.down('use')) { k += W.dt; f.stakes = k/secs; } else k = Math.max(0, k-W.dt*2); } else k = 0; yield; } return true; };
    c.press = (p, text, r = 2.4) => { if (dist(p, H.p) > r || H.hp <= 0) return false; W.ui?.prompt?.('use', text, p); return W.input.hit('use'); };
    c.win = (text, pay = 1, say) => { if (c.result) return; c.result = 'won'; c.state = 'won'; X()?.pay(pay, 'roam'); H.gain?.(15+pay*5); if (H.hp > 0) H.hp = Math.min(H.maxHp, H.hp+10+pay*5); R.stats.won++; note(text, `+${pay} ${pay === 1 ? 'cell' : 'cells'}`); if (say) c.say(say, .5); W.emit('roam', { kind: 'won', spot: c, pay }); };
    c.lose = (text, say) => { if (c.result) return; c.result = 'lost'; c.state = 'lost'; R.stats.lost++; if (text) note(text, ''); if (say) c.say(say, .4); W.emit('roam', { kind: 'lost', spot: c }); }; c.end = () => { c.result ||= 'over'; };
    return c; };
  for (let i = 0; i < CASES; i++) D.cases.push(make(i)); const dots = Array.from({ length: DOTS-CASES }, (_, i) => ({ id: 100+i, p: [0, 0, 0], kind: 'foe', name: '', level: 1, state: 'open', r: 0, icon: '', dist: 0, seen: true, hp: 1, actor: null }));
  const note = (text, pay) => { R.notes.push({ text, pay, at: W.time }); if (R.notes.length > 6) R.notes.shift(); };

  // ---- opening and closing
  const open = (def, p, { near = false, called = false, level, who } = {}) => {
    const c = D.cases.find(q => !q.busy); if (!c) return null; c.id = ++serial+1000; c.busy = true; c.live = false; c.crew = ''; c.def = def; c.kind = def.radar ?? def.id; c.name = def.name; c.icon = def.icon ?? ''; c.p[0] = p[0]; c.p[1] = p[1]; c.p[2] = p[2]; c.track = null; c.boss = c.fight = null; c.want = who ?? null; const k = R.stats.won, top = k < 3 ? 2 : k < 8 ? 3 : 4; c.level = Math.max(def.level[0], Math.min(def.level[1], level ?? 1+Math.floor(rand()*top)));
    c.t = c.gap = c.lone = 0; c.nap = c.aware = false; c.side = null; c.over = -1; c.life = 70+rand()*110; c.state = near || called ? 'open' : 'rumour'; c.r = near || called ? 0 : 26; c.seen = near || called; c.called = called; c.result = ''; c.left = 0; c.hp = 1; c.gen = null; const f = c.focus; f.title = def.name; f.line = ''; f.step = f.steps = f.t = f.limit = f.stakes = 0; D.count++; W.emit('roam', { kind: 'spot', spot: c }); return c; };
  const enter = c => { c.live = true; c.t = c.lone = 0; since = 0; if (BIG.has(c.def.id)) sinceBig = 0; c.state = 'open'; c.r = 0; c.seen = true; c.gen = c.def.run(c); nav.need(c.p); };
  const sleep = (c, on) => { c.nap = on; for (const a of c.people) if (!a.dead && !a.gone) a.asleep = a.hidden = on; for (const a of c.given) if (!a.dead && !a.gone) a.asleep = a.hidden = on; };
  const close = c => {
    for (const f of c.off.splice(0)) f?.(); for (const f of c.undo.splice(0).reverse()) try { f(); } catch (e) { console.warn('roam:', e.message); } const X_ = X();
    for (const a of c.people.splice(0)) { if (a.gone) continue; const far = c.gone || dist(a.p, H.p) > 90 || W.ai.civs.hidden(a.p) && dist(a.p, H.p) > 30; if (a.foe && !a.dead) { left.push(a); continue; } if (far && !a.dead) foes.take(a); else { a.scripted = false; a.expire = a.dead ? 30 : 12; if (a.foe) left.push(a); } }
    for (const a of c.given.splice(0)) { if (a.gone) continue; if (c.gone || dist(a.p, H.p) > 90) { X_?.cast.live.delete(a); W.ai.remove(a); } else { X_?.cast.live.delete(a); a.scripted = false; X_?.cast.free?.(a); a.expire = 25; } }
    X_?.radio.who.clear(); c.gen = null; c.live = false; c.left = c.result === 'won' ? 5 : 3; if (!c.result || c.result === 'over') c.state = 'fading'; if (c.result === 'won' || dist(c.p, H.p) < 70) quietFor = 0; D.pace(); };
  const drop = c => { c.busy = false; c.state = 'free'; c.def = null; c.track = null; }, left = [];
  D.clear = () => { for (const c of D.cases) if (c.busy) { c.gone = true; if (c.live) close(c); drop(c); c.gone = false; } for (const a of left.splice(0)) foes.take(a); W.world?.trouble?.stop?.(); X()?.events.stop?.(); };
  const can = (def, near) => def.on && (!def.when || def.when(D, near)) && !D.cases.some(q => q.busy && q.def === def && def.id !== 'patrol');
  const choose = (near, big = false, free = false) => { let sum = 0, got = null; const day = W.light.day?.k ?? 0; for (const d of list) { if (!can(d, near) || d.near === false && near || d.far === false && !near || near && !free && past.includes(d.id) || big && !BIG.has(d.id)) continue; const w = d.weight*(1-day+(d.day ?? .7)*day); sum += w; if (rand()*sum < w) got = d; } return got; };
  // called by the player, or by the rhythm: near him
  D.start = (id, o = {}) => { const def = byId.get(id); if (!def) return false; if (o.called) for (const c of D.cases) if (c.live && c.def === def) return false;
    // the story's own small events look for their place themselves, and only one of them can be out at a time
    let own = null; if (def.story) { const E = X()?.events; if (!E?.start || E.on) return false; let ok = false; for (let i = 0; i < 4 && !ok; i++) ok = E.start(def.story); if (!ok) return false; const m = []; E.marks?.(m); own = m[0]?.p ?? null; }
    const p = o.p ?? own ?? (def.at ? def.at(D) : place(def.where, def.r0 ?? 45, def.r1 ?? 95, def.size) ?? place(def.where, 30, 120, def.size)); const live = D.cases.filter(c => c.live && !c.nap), c = !p || o.called && live.length > 1 ? null : open(def, p, { near: true, ...o }); if (!c) { if (def.story) X()?.events.stop(); return false; } D.last = def.id; past.shift(); past.push(def.id); since = quietFor = 0; if (BIG.has(def.id)) sinceBig = 0; if (dist(p, H.p) < REST || def.wake === Infinity) enter(c); return c; };
  // at the usual setting (.6): 15 to 35 s of quiet after one is over, something new after 70 s at the latest unless he is in the middle of it, and a big one at least every five minutes
  const rate = () => { const k = R.crime; return (1.9-1.5*k)/(.35+.65*k)/1.3514; };
  D.pace = () => { D.wait = R.crime < .02 ? 1e9 : (15+rand()*20)*rate(); };
  // ---- the story's encounters and troubles sleep, or are asked for by name
  D.begin = () => { R.notes.length = 0; quietFor = since = 0; sinceBig = 170; past.fill(''); D.wait = 9; D.last = ''; scout(40); X()?.run?.mute?.(true); }; D.end = () => { D.clear(); if (W.world?.trouble) W.world.trouble.wait = 20; const E = X()?.events; if (E) E.wait = 30; if (X()?.run?.on !== undefined && !X().run.on) X().run.mute?.(false); };
  D.fell = () => { for (const c of D.cases) if (c.live) { c.lose(c.name+': they got away'); c.gone = false; } };

  const put = (S, o, n) => { let i = n; S[i] = o; while (i > 0 && S[i-1].dist > o.dist) { S[i] = S[i-1]; i--; } S[i] = o; return n+1; };
  const know = () => {      // what the radar shows, nearest first
    const S = R.spots, reach = Math.max(60, R.range*1.25); let n = 0;
    for (let i = 0; i < CASES; i++) { const c = D.cases[i]; if (!c.busy) continue; const q = c.track; if (q) { c.p[0] = q[0]; c.p[1] = q[1]; c.p[2] = q[2]; } c.dist = dist(c.p, H.p); n = put(S, c, n); }
    let k = 0; const all = W.actors; for (let i = 0; i < all.length && k < dots.length; i++) { const a = all[i]; if (a === H || a.dead || a.gone || a.hidden || a.asleep || a.team !== 'choir' && !a.foe) continue; const x = a.p[0]-H.p[0], y = a.p[1]-H.p[1], z = a.p[2]-H.p[2], dd = x*x+y*y+z*z; if (dd > reach*reach) continue; const o = dots[k++]; o.actor = a; o.p = a.p; o.dist = Math.sqrt(dd); const w = foes.of(a); o.name = w?.name ?? 'Choir'; o.level = w?.level ?? (a.figure === 'choir_blade' ? 1 : 2); o.kind = a.boss ? 'boss' : 'foe'; o.icon = w?.icon ?? ''; o.state = (a.alert ?? 0) >= .6 ? 'hot' : 'open'; o.hp = a.maxHp ? Math.max(0, a.hp/a.maxHp) : 1; n = put(S, o, n); }
    S.length = n; };
  // foes that a finished case left standing go when nobody looks
  D.leave = a => { left.push(a); };
  const sweep = () => { for (let i = left.length-1; i >= 0; i--) { const a = left[i], d = a.gone ? 0 : dist(a.p, H.p); if (a.gone || a.dead && W.time-(a.downAt ??= W.time) > 25 || d > 110 || !a.dead && d > 55 && W.ai.civs.hidden(a.p)) { if (!a.gone) foes.take(a); left.splice(i, 1); } } };

  D.update = dt => {
    if (W.frame & 1) scout(1); foes.look(); const w = W.world; if (w?.trouble && w.trouble.wait < 1e5) w.trouble.wait = 1e6; const E = X()?.events; if (E) E.wait = 1e9;
    if ((muteT -= dt) < 0) { muteT = 2; X()?.run?.mute?.(true); }
    const side = X()?.side, busy = !!(w?.busy === 'post' || w?.busy === 'run' || side?.on); let live = 0, held = 0, awake = 0, naps = 0, old = null, hot = null; for (let i = 0; i < CASES; i++) { const c = D.cases[i]; if (c.busy && c.live && !c.nap && !c.result && !c.left) awake++; }
    for (let i = 0; i < CASES; i++) { const c = D.cases[i]; if (!c.busy) continue; c.t += dt;
      if (c.left > 0) { c.left -= dt; if (c.left < 1.2) c.state = 'fading'; if (c.left <= 0) drop(c); continue; }
      if (!c.live) { if (c.t > c.life) { c.left = 3; c.state = 'fading'; continue; } if (dist(c.p, H.p) < HERE && !busy) { let n = 0; for (const q of D.cases) if (q.live && !q.nap) n++; if (n < 1 || n < 2 && c.def.small) enter(c); } continue; }
      const away = c.dist = dist(c.track ?? c.p, H.p); if ((W.frame+c.id)%6 === 0 || c.t < .1) c.aware = c.known(c.people);
      // left behind and not after him: everybody there sleeps, unseen and unthought, until he comes back or it is over without him
      if (c.nap ? away > HERE || awake > 1 : away > REST && !c.result && !c.def.awake && !c.boss && !c.aware) { if (!c.nap) sleep(c, true); naps++; if (!old || c.lone > old.lone) old = c; c.lone += dt; c.gap = away > GONE ? c.gap+dt : 0; if (c.gap > 7 || c.lone > ALONE) { sleep(c, false); c.lose(`${c.name}: over without you`); c.gone = c.gap > 7; close(c); c.gone = false; } continue; } if (c.nap) { sleep(c, false); awake++; }
      if (!c.result) live++; const f = c.focus; f.t += dt; let end = false; try { if (c.side && c.side.next().done) c.side = null; end = c.gen.next().done; } catch (e) { console.warn(`roam: ${c.def.id} stopped: ${e.message}`); if (globalThis.__sim || globalThis.__manual) console.warn(e.stack); c.lose(''); end = true; }
      if (!end) { c.gap = away > GONE ? c.gap+dt : 0; c.lone = away > 45 && !c.aware ? c.lone+dt : 0; if (c.gap > 7) { c.lose(`${c.name}: over without you`); c.gone = end = true; } else if (c.lone > ALONE && !c.result) { c.lose(`${c.name}: over without you`); end = true; } if (c.result) { if (c.over < 0) c.over = c.t+(c.def.tail ?? 9); if (c.t > c.over) end = true; } }
      if (end) { close(c); c.gone = false; continue; } if (c.result) continue; c.state = c.aware ? 'hot' : 'open'; if (c.aware || !(c.def.id === 'patrol' || c.gap > 0 || c.t > 25 && away > 90)) held++; if (!hot || away < hot.dist) hot = c; }
    if (naps > 1) { sleep(old, false); old.end(); old.gone = true; close(old); old.gone = false; }      // one place at most waits for him to come back
    D.hot = hot; R.focus = hot && !hot.def.silent && hot.focus.title ? hot.focus : null; if (hot?.focus.limit) hot.focus.stakes = Math.min(1, hot.focus.t/hot.focus.limit);
    if (!live && side?.roam) side.update?.(dt, null);
    if ((slow -= dt) < 0) { slow = .25; know(); sweep(); if (R.crime > .02) { let far = 0; for (const c of D.cases) if (c.busy && !c.live && !c.left) far++; if (far < 1+Math.round(R.crime*4) && rand() < .12) { const d = choose(false); if (d) { const p = d.at ? d.at(D, true) : place(d.where, 100, 260, d.size); if (p) open(d, p); } }
      // the rhythm: after a stretch of quiet something starts close to him. Never while he is fighting, falling or in somebody else's story. A patrol that has not seen him, or something he has left far behind, does not count as company
      const r = rate(), late = since > 70*r; since += .25; sinceBig += .25; D.why = busy ? 'busy' : W.combat?.engaged > 0 ? 'fight' : live > 1 ? 'two' : held && !late ? 'held' : quietFor <= D.wait && !late ? 'pause' : 'looking'; if ((!held || late) && live < 2 && !busy && !(W.combat?.engaged > 0) && H.hp > 0) { quietFor += .25; if ((quietFor > D.wait || late) && (again -= .25) < 0) { again = 1.5; const big = sinceBig > 200*r, d = (big ? choose(true, true, true) : null) ?? choose(true) ?? choose(true, false, true); D.tried = d?.id ?? 'none'; if (d) D.start(d.id, big && BIG.has(d.id) ? { level: 3+(rand() < .35 ? 1 : 0) } : {}); } } } } };
  D.draw = (vp, r, t) => { for (const c of D.cases) if (c.live && c.draw) c.draw(vp, r, t); }; D.glow = D.draw && ((vp, r, t) => { for (const c of D.cases) if (c.live && c.glow) c.glow(vp, r, t); });
  foes.changed = k => { if (k.event && !byId.has(k.id)) { const d = { id: k.id, name: k.name, level: [k.level, k.level], where: k.where, size: k.size, weight: k.weight, on: true, run: k.event }; list.push(d); byId.set(d.id, d); } };
  return D;
}
