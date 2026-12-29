// One mind per Choir member, and what the gang does together when nobody is fighting: patrol, talk, count itself, search, huddle in the dark.
// modes: calm -> curious -> search -> fight. actor.alert follows: calm under .3, curious under .5, search .55, fight 1 (combat allows takedowns under .6).
import { clamp, wrap, damp } from '../engine/math.js';
import { hypot, TYPE, SEE, LOSE, SEARCH, COUNT, TORCH, HEAR, RELIGHT, DOZE } from './tune.js';
export function createBrain(X) {
  const { W, nav, walk, senses, nerve, rand, say, mem } = X, city = W.city, solid = city.solid, q = [0, 0, 0], near = (a, p) => hypot(a.p[0]-p[0], a.p[2]-p[2]);
  const B = { groups: [] }, scripted = a => a.scripted, still = a => a.dead || (a.m.mode !== 1 && a.m.sp < .1), outside = a => { const c = W.cam, x = a.p[0]-c.p[0], z = a.p[2]-c.p[2]; return x*c.dir[0]+z*c.dir[2] < .2*Math.sqrt(x*x+z*z); }, awake = a => !a.dead && (a.scripted || a.mode !== 'calm' || a.act || !a.grounded || a.m.hop > 0); let serial = 0;
  B.group = opt => { const g = { id: ++serial, list: [], kind: 'patrol', home: [0, 0, 0], loop: null, li: 0, step: 1, pause: 0, activity: 'walk', speaker: 0, speakT: 0, count: COUNT, counting: -1, mode: 'calm', search: null, t: 0, huddle: 0, dark: false, asleep: false, invest: null, wary: 0, near: 1e9, ...opt }; B.groups.push(g); return g; };
  B.join = (a, g) => { a.group = g; g.list.push(a); };
  B.setup = a => { a.n = { got: new Int32Array(10), sus: 0, sees: 0, lastSense: -99, lookYaw: 0, lookPitch: 0, look: [0, 0, 0], lookT: 0, dark: 0, gone: false, light: .5, lightT: rand(), wary: 0, up: 0, flinch: 0, startle: 0, daze: 0, lost: 0, t: 0, ray: false, src: [0, 0, 0], doing: 'idle', wait: 0, goal: null, goT: 0, arrive: 2, role: '', roleT: 0, move: null, swing: 0, slot: 0, sr: 3, at: 0, ok: false, dt: 0, dir: false, feint: 0, found: false, missed: false, torchT: 0, nerves: 0, spark: 0, relight: null, rt: 0, seed: rand()*100, talk: 0, heardAt: -9, hurtSeen: 0, by: null, wall: null, spot: null, there: false, kneel: 0,
    // every field from the start, in one order for everybody: fields added later make V8 see different kinds of people, and then each number read or written here becomes garbage. (think stays undefined: ai.js asks for it)
    speakT: 0, wet: 0, think: rand()*.2+.001, far: .5, acc: 0, coil: 0, post: 0, bump: 0, scared: 0, doT: 0, plan: '', planT: 0, thank: false, scared0: 0, sat: false, stay: 0, inDark: false, gloom: 0, talkK: 0, pair: null, set: false, roam: false, roamT: .6, doze: false, dodge: 0, dodgeX: .5, dodgeZ: .5, hide: 0, hideT: 0, tries: 0, lateT: -9 }; };
  const setMode = (a, m) => { if (a.mode === m) return; const was = a.mode, n = a.n; a.mode = m; n.t = 0; n.goal = null; n.wait = 0; n.kneel = 0; n.relight = null; a.channel = null; n.wall = n.spot = null; n.there = false; a.m.face = null; n.role = ''; n.doing = 'idle'; if (m === 'curious' || m === 'fight') walk.stop(a); if (was === 'fight') W.emit('lost', { actor: a }); if (m === 'fight') { n.startle = was === 'calm' ? 1 : .5; n.lost = .25+rand()*.3; n.swing = W.time-rand()*3; } };
  B.setMode = setMode;
  const remember = a => { const H = W.hero; for (let i = 0; i < 3; i++) { mem.p[i] = H.p[i]; mem.v[i] = H.v[i]; } mem.t = W.time; mem.high = H.p[1]-a.p[1] > 3; };
  B.spot = a => { if (a.scripted || !a.n) return;      // no n: not one of mine
    a.n.sus = 1; if (a.mode === 'fight') return; const first = X.fight.list.length === 0; setMode(a, 'fight'); remember(a); W.emit('spotted', { actor: a }); nerve.send('see', a.p, 1, a); if (first) say(a, 'seen', 2); };
  const look = B.look = (a, p, secs) => { const n = a.n; n.look[0] = p[0]; n.look[1] = p[1]; n.look[2] = p[2]; n.lookT = secs; };
  const stir = B.stir = (a, p, s) => { const n = a.n; if (!n) return; n.sus = Math.max(n.sus, Math.min(HEAR.cap, s)); n.src[0] = p[0]; n.src[1] = p[1]; n.src[2] = p[2]; n.lastSense = W.time; };

  // ---- a feeling arrives through the nerve
  B.feel = (a, w, k) => {
    const n = a.n, same = !!w.from && w.from.group === a.group, m = a.mode; if (a.scripted) { if (w.kind === 'hurt' || w.kind === 'down' || w.kind === 'parry') n.flinch = Math.max(n.flinch, .6*k); return; }
    if (w.kind === 'see') { if (m === 'fight') return; if (same || k > .55) { n.sus = 1; setMode(a, 'fight'); W.emit('spotted', { actor: a }); } else stir(a, w.p, .6); }
    else if (w.kind === 'heard') { if (same && m === 'calm') { n.sus = Math.max(n.sus, .2); look(a, w.p, 1.6); } }
    else if (w.kind === 'hurt') { n.flinch = Math.max(n.flinch, .45*k*w.k); if (m !== 'fight') stir(a, w.p, .62); }
    else if (w.kind === 'down') { n.flinch = Math.max(n.flinch, k); n.daze = .55*k; n.role = ''; if (m !== 'fight') stir(a, w.p, .8); }
    else if (w.kind === 'hush') { n.flinch = Math.max(n.flinch, .3*k); if (m === 'calm') n.wary = Math.max(n.wary, 8); }      // a silent takedown: only a shiver
    else if (w.kind === 'parry') { n.flinch = Math.max(n.flinch, .6*k); n.lost = Math.max(n.lost, w.k*(.9+rand()*.5)); n.role = ''; }
    else if (w.kind === 'dark') { n.startle = Math.max(n.startle, .8); n.wary = Math.max(n.wary, 20); n.lightT = 0; }
  };

  // ---- hearing
  B.hear = (p, loud, kind) => {
    if (loud <= .01) return; let first = null; for (const a of X.choir) { if (a.dead || a.asleep || a.act || a.mode === 'fight' || a.scripted) continue; const k = senses.hear(a, p, loud); if (k <= 0) continue; const n = a.n, g = ((kind === 'step' ? .05 : .22)+(kind === 'step' ? .20 : .5)*k)*(n.wary > 0 ? 1.25 : 1); stir(a, p, n.sus+g); n.heardAt = W.time; if (p[1]-a.p[1] > 2.5) n.up = 2.5; if (!first || n.sus > first.n.sus) first = a; }
    if (first && first.mode === 'calm' && first.n.sus > SEE.curious) { nerve.send('heard', p, 1, first, 24); say(first, 'heard', 1); }
  };

  // ---- eyes and head
  B.head = (a, dt) => {
    const n = a.n; let y, p; if (n.lookT > 0) { n.lookT -= dt; const x = n.look[0]-a.p[0], z = n.look[2]-a.p[2]; y = wrap(Math.atan2(x, z)-a.yaw); p = Math.atan2(n.look[1]-a.p[1]-a.h*.9, hypot(x, z)); }
    else { const s = n.seed, t = W.time, w = clamp(n.nerves+(n.wary > 0 ? .4 : 0)+(a.mode === 'search' ? .7 : 0)); y = Math.sin(t*(.35+w*.9)+s)*(.35+.55*w)+Math.sin(t*(.83+w*1.6)+s*2)*.22; p = a.mode === 'search' || n.up > 0 ? Math.max(0, Math.sin(t*.7+s))*(n.up > 0 ? .9 : .35) : -.03; }
    const k = 1-Math.exp(-(a.mode === 'fight' ? 12 : n.startle > .2 ? 14 : 5)*dt); n.lookYaw += (clamp(y, -1.25, 1.25)-n.lookYaw)*k; n.lookPitch += (clamp(p, -.65, 1.05)-n.lookPitch)*k; if (n.up > 0) n.up -= dt;
  };

  // ---- light: torches out when the street goes dark
  B.lights = (a, dt) => {
    const n = a.n, t = a.torch, cantor = a.figure === 'choir_lantern'; if ((n.lightT -= dt) < 0) { n.lightT = .45+rand()*.25; q[0] = a.p[0]; q[1] = a.p[1]+1.2; q[2] = a.p[2]; n.light = city.lightAt(q); const b = city.blockAt(a.p), pw = b ? b.power : 1, out = n.light < (n.dark > .5 ? TORCH.off : TORCH.on)*senses.bright || pw < (n.dark > .5 ? .4 : .2); n.gone = pw < (n.gone ? .4 : .2); if (out && n.dark < .5) { n.dark = 1; n.torchT = .35+rand()*.7; n.startle = Math.max(n.startle, pw < .2 ? .7 : .2); } else if (!out && n.dark > .5) { n.dark = 0; n.torchT = .8+rand(); } }
    if (n.torchT > 0) n.torchT -= dt; const want = cantor || !TYPE[a.figure].bare && (n.dark > .5 ? n.torchT <= 0 : n.torchT > 0 && t.on > .5) ? 1 : 0; t.on = a.dead ? 0 : damp(t.on, a.act || a.blind > 0 ? want*.5 : want, want > t.on ? 16 : 6, dt); n.nerves = damp(n.nerves, n.gone ? 1 : n.dark > .5 ? .22 : 0, n.gone ? 3 : .8, dt);
    if (t.on < .02 && !want) { t.on = 0; return; } const jit = n.nerves*.03, s = W.time*7+n.seed, yaw = a.yaw+n.lookYaw+Math.sin(s)*jit, pitch = n.lookPitch-(n.lookT > 0 ? 0 : .16)+Math.sin(s*1.7)*jit, c = Math.cos(pitch); t.d[0] = Math.sin(yaw)*c; t.d[1] = Math.sin(pitch); t.d[2] = Math.cos(yaw)*c;
  };

  // ---- senses to suspicion to mode, a few times a second per actor
  B.think = (a, dt) => {
    const n = a.n, H = W.hero, now = W.time; if (a.dead || a.act) { n.role = ''; return; }
    const s = n.sees = H.hp > 0 && W.state !== 'dead' ? senses.see(a, H) : 0; if (n.wary > 0) n.wary -= dt;
    if (s > 0) { n.lastSense = now; n.sus = Math.min(1, n.sus+(SEE.gain*s+SEE.floor)*(a.mode === 'search' ? 1.6 : n.wary > 0 ? SEE.wary : SEE.calm)*dt); if (a.mode !== 'fight' && n.sus > .2) { n.src[0] = H.p[0]; n.src[1] = H.p[1]; n.src[2] = H.p[2]; } if (a.mode === 'fight' || n.sus > .5) remember(a); if (n.sus >= 1) B.spot(a); }
    else if (a.mode !== 'fight' && now-n.lastSense > SEE.hold) n.sus = Math.max(0, n.sus-SEE.fade*(a.mode === 'search' ? .3 : 1)*dt);
    if (a.hurtAt > n.hurtSeen) { n.hurtSeen = a.hurtAt; const by = n.by; n.by = null; if (!by || by === H) B.spot(a); else if (a.mode !== 'fight') struck(a); }
    if (a.mode === 'fight') return; for (const b of X.choir) if (b.dead && !b.n.found && !b.act?.line && senses.finds(a, b)) { found(a, b); break; }
    if (a.mode === 'calm') { if (n.sus > SEE.curious && !(a.group?.kind === 'counting' && n.sus < .5)) { setMode(a, 'curious'); nerve.send('heard', n.src, 1, a, 24); if (now-n.heardAt > 1) say(a, 'curious', 1); if (n.sus > .5) n.startle = Math.max(n.startle, .5); } else if (a.group?.search) setMode(a, 'search'); else calm(a, dt); }
    else if (a.mode === 'curious') curious(a, dt); else if (a.mode === 'search') search(a, dt);
  };
  const face = (a, p, slack = .5) => { const y = Math.atan2(p[0]-a.p[0], p[2]-a.p[2]); if (Math.abs(wrap(y-a.yaw)) > slack) a.m.face = y; };
  const groundUnder = p => { const f = solid.ground(p[0], p[1]+1, p[2], 70); return f ? f.p[1] : p[1]; };
  const goto = (a, p, speed, arrive) => { a.m.face = null; walk.go(a, p[0], groundUnder(p), p[2], speed, arrive); };

  function curious(a, dt) {
    const n = a.n, g = a.group, t = TYPE[a.figure]; n.t += dt; look(a, n.src, .5); if (walk.done(a)) face(a, n.src);
    if (n.sus > SEE.go && n.t > .9 && !n.goal && (!g?.invest || g.invest === a || g.invest.dead || g.invest.mode !== 'curious')) { if (g) g.invest = a; n.goal = [n.src[0], n.src[1], n.src[2]]; n.goT = 0; goto(a, n.goal, t.wary*1.25, 1.2); }
    if (n.goal) { n.goT += dt; if (hypot(n.src[0]-n.goal[0], n.src[2]-n.goal[2]) > 2.5) { n.goal[0] = n.src[0]; n.goal[1] = n.src[1]; n.goal[2] = n.src[2]; goto(a, n.goal, t.wary*1.25, 1.2); } if (walk.done(a) || n.goT > 16) { n.wait += dt; n.doing = 'search'; n.lookT = 0; if (n.wait > 2.6) settle(a); } else { n.wait = 0; n.doing = 'walk'; } }
    else { n.doing = 'peer'; if ((n.t > 2.4 && n.sus < SEE.curious*.75) || n.t > 9) settle(a); }
  }
  const settle = a => { const g = a.group; if (g?.invest === a) g.invest = null; a.n.sus = Math.min(a.n.sus, .1); setMode(a, 'calm'); a.n.wary = Math.max(a.n.wary, 12); if (!g || !g.list.some(b => b !== a && !b.dead && b.mode !== 'calm')) say(a, 'nothing', 1); };

  // ---- finding a friend, missing a friend
  // hurt by something that was not him (a crane, steam, a friend who fell on them): they do not know about him, but something is wrong here
  const struck = a => { const g = a.group; a.n.startle = 1; a.n.wary = SEARCH.wary; say(a, 'heard', 1); if (!g) setMode(a, 'search'); else if (g.mode !== 'search') B.startSearch(g, a.p, false, 'found'); };
  const found = (a, b) => { b.n.found = true; const g = a.group, n = a.n, high = b.takenFrom === 'above' || b.takenFrom === 'perch'; say(a, 'found', 2); n.startle = 1; nerve.send('hurt', b.p, .8, a, 40); if (g) B.startSearch(g, b.p, high, 'found'); else setMode(a, 'search'); n.goal = [b.p[0], b.p[1], b.p[2]]; n.kneel = 2.4; n.wait = 0; a.m.face = null; walk.go(a, b.p[0], b.p[1], b.p[2], TYPE[a.figure].run*.8, .95); };
  // the calm gang counts itself, one after the other. A gap is noticed
  B.count = () => { for (const g of B.groups) { if (g.asleep || g.mode !== 'calm' || g.list.length < 2 || g.list.some(scripted)) continue; if (g.counting >= 0) { const a = g.list[g.counting++]; if (a && !a.dead) a.n.spark = 1; else if (a && !a.n.found && !a.n.missed) { a.n.missed = true; const v = g.list.find(b => !b.dead && b.mode !== 'fight'); g.counting = -1; if (v) { say(v, 'missing', 2); for (const b of g.list) if (!b.dead) b.n.startle = .7; B.startSearch(g, a.p, false, 'missing'); } } if (g.counting >= g.list.length) g.counting = -1; } else if (--g.count <= 0) { g.count = COUNT; g.counting = 0; } } };

  // ---- searching
  B.startSearch = (g, p, high, why) => { const c = [p[0], p[1], p[2]]; if (why === 'lost') { const k = Math.min(1.1, 12/(hypot(mem.v[0], mem.v[2]) || 1)); c[0] += mem.v[0]*k; c[2] += mem.v[2]*k; } c[1] = groundUnder(c); g.search = { p: c, high, why, until: W.time+SEARCH.time*(why === 'missing' ? .7 : 1), said: 0 }; g.mode = 'search'; g.pause = 0; g.huddle = 0; for (const a of g.list) if (!a.dead && a.mode !== 'fight' && !a.scripted) { setMode(a, 'search'); a.n.goal = null; a.n.wary = SEARCH.wary; } };
  B.endSearch = g => { g.mode = 'calm'; g.search = null; g.wary = SEARCH.wary; g.count = COUNT; for (const b of g.list) if (!b.dead && b.mode === 'search') { setMode(b, 'calm'); b.n.sus = 0; } };
  // he was lost up on a roof and there is no way up: look below that spot, and if that cannot be reached either, around where they are. Without this everybody stood still for the whole search
  const below = [0, 0, 0], under = (a, p) => { below[0] = p[0]; below[1] = a.p[1]; below[2] = p[2]; return below; };
  const spotNear = (a, p, at) => { let c = nav.around(p, 3, 24, rand, at); if (c < 0 && Math.abs(p[1]-a.p[1]) > 1.5) c = nav.around(under(a, p), 3, 24, rand, at); return c < 0 ? nav.around(a.p, 4, 16, rand, at) : c; };
  const straight = (a, p) => { const at = walk.node(a); let k = nav.node(p, 3, 2.5); if (at < 0 || k >= 0 && nav.same(k, at)) return [p[0], p[1], p[2]]; k = nav.node(under(a, p), 6, 3.2); return k >= 0 && nav.same(k, at) ? nav.pos(k) : null; };
  function search(a, dt) {
    const n = a.n, g = a.group, s = g?.search, t = TYPE[a.figure]; n.t += dt; if (!s) { setMode(a, 'calm'); return; } if (W.time > s.until) { B.endSearch(g); say(a, 'nothing', 1); return; }
    if (n.sus > .6 && W.time-n.lastSense < 1.5) { face(a, n.src); look(a, n.src, .8); n.kneel = 0; if (n.t > 1 && (!n.goal || hypot(n.goal[0]-n.src[0], n.goal[2]-n.src[2]) > 4)) { n.goal = [n.src[0], n.src[1], n.src[2]]; n.wait = 0; goto(a, n.goal, t.run*.6, 1); } n.doing = 'walk'; return; }
    if (a.figure === 'choir_lantern' && s.said && !n.goal && relight(a, dt)) return;
    if (!n.goal) { const far = near(a, s.p); if (!s.said) { s.said = 1; n.goal = straight(a, s.p); } if (!n.goal) { let best = -1, bs = -1e9; for (let i = 0; i < 5; i++) { const c = spotNear(a, s.p, walk.node(a)); if (c < 0) continue; q[0] = nav.x(c); q[1] = nav.y(c)+1; q[2] = nav.z(c); let v = (1-city.lightAt(q))*7-near(a, q)*.12+rand()*3; for (const b of g.list) if (b !== a && !b.dead && b.n.goal) v -= Math.max(0, 9-hypot(b.n.goal[0]-q[0], b.n.goal[2]-q[2])); if (v > bs) { bs = v; best = c; } } n.goal = best >= 0 ? nav.pos(best) : [a.p[0], a.p[1], a.p[2]]; }
      a.m.face = null; walk.go(a, n.goal[0], n.goal[1], n.goal[2], far > 14 ? t.run*.75 : t.wary*1.35, .7); n.wait = 0; n.arrive = 1.7+rand()*1.8; n.lookT = 0; }
    if (!walk.done(a)) { n.doing = 'walk'; return; }
    if (n.kneel > 0) { n.kneel -= dt; n.doing = 'kneel'; if (n.kneel <= 0) { n.goal = null; if (s.high) say(a, 'high', 2); } return; }
    n.wait += dt; n.doing = 'search'; if (n.wait > .2 && n.lookT <= 0 && rand() < .6) { const pp = rand() < (s.high ? .75 : .22) ? perchNear(a) : null; if (pp) { look(a, pp, 1.7); face(a, pp, .9); n.up = 2; if (s.high && s.said < 2) { s.said = 2; say(a, 'high', 1); } } else { const d = a.yaw+(rand()-.5)*4; q[0] = a.p[0]+Math.sin(d)*8; q[1] = a.p[1]+.8; q[2] = a.p[2]+Math.cos(d)*8; look(a, q, 1.1); face(a, q, .9); } }
    if (n.wait > n.arrive) { n.goal = null; if (rand() < .3) say(a, 'search', 0); }
  }
  const perchNear = a => { const L = city.points.perches; let best = null, bd = 1e9; for (let i = 0; i < 12; i++) { const p = L[Math.floor(rand()*L.length)]; if (!p) break; const d = hypot(p[0]-a.p[0], p[2]-a.p[2])+rand()*10; if (d > 5 && d < 48 && p[1] > a.p[1]+3 && d < bd) { bd = d; best = p; } } return best; };

  // ---- calm life. The group decides, each member plays a part
  const lead = g => { let l = null; for (const a of g.list) if (!a.dead && a.mode === 'calm' && !a.scripted) { if (a.figure !== 'choir_lantern') return a; l ??= a; } return l; };
  const next = g => { const n = g.loop.length; if (g.beat) { if (g.li+g.step < 0 || g.li+g.step >= n) g.step = -g.step; g.li = clamp(g.li+g.step, 0, n-1); } else g.li = (g.li+1)%n; };
  B.live = (g, dt) => {
    const list = g.list, H = W.hero; let d = 1e9, fighting = 0, alive = 0, dark = 0; for (const a of list) { if (a.dead) continue; alive++; d = Math.min(d, hypot(a.p[0]-H.p[0], a.p[1]-H.p[1], a.p[2]-H.p[2])); if (a.mode === 'fight') fighting++; if (a.n.gone) dark++; } g.near = d; g.alive = alive;
    const sleep = d > (g.asleep ? 118 : 132) && !fighting && !list.some(scripted); if (sleep !== g.asleep) { g.asleep = sleep; for (const a of list) { a.asleep = sleep; a.hidden = sleep; } } // far away and calm: they stand there and cost next to nothing. Nobody can see him from there (SEE.near+SEE.far), and nobody can tell from there that they do not walk
    // They fall asleep only where nobody sees them stop: all of them out of the picture, or all of them standing at a halt anyway
    const doze = d > (g.doze ? DOZE.wake : DOZE.sleep) && g.mode === 'calm' && !fighting && !g.huddle && !list.some(awake) && (g.doze || list.every(still) || list.every(outside)); if (doze !== g.doze) { g.doze = doze; for (const a of list) { a.n.doze = doze; if (doze) { if (!still(a)) a.n.doing = 'idle'; walk.stop(a); a.v[0] = a.v[2] = 0; a.m.face = null; } } }
    if (sleep || !alive || doze) return; g.t += dt; if (g.wary > 0) g.wary -= dt;
    const was = g.dark; g.dark = dark*2 > alive; if (g.dark && !was) { g.huddle = 6+rand()*4; g.pause = 0; const v = list.find(a => !a.dead && a.mode !== 'fight'); if (v) say(v, 'dark', 2); } if (!g.dark) g.huddle = 0; else if (g.huddle > 0) g.huddle -= dt; else if (rand() < dt*.09) { const v = lead(g); if (v) say(v, 'nervous', 0); }
    if (g.kind === 'counting' || g.huddle > 0) return; const L = lead(g); if (!L) return;
    if (g.pause > 0) { g.pause -= dt; if ((g.speakT -= dt) < 0) { g.speakT = 1.8+rand()*2.2; g.speaker++; } if (g.pause <= 0) { for (const a of list) if (!a.dead && a.mode === 'calm') { a.n.wall = a.n.spot = null; a.n.there = false; a.m.face = null; a.n.doing = 'idle'; } next(g); } return; }
    if (near(L, g.loop[g.li]) < 1.6 || L.m.fails > 2) { L.m.fails = 0; if (rand() < (g.dark ? .25 : .5)) rest(g, L); else next(g); }
  };
  function rest(g, L) {   // stop for a while: talk, lean, look at the rain
    const free = g.list.filter(a => !a.dead && a.mode === 'calm' && !a.scripted), r = rand(), kind = free.length > 1 && r < .5 ? 'talk' : r < .72 ? 'lean' : r < .88 ? 'rain' : 'look'; g.pause = kind === 'look' ? 3+rand()*3 : 7+rand()*8; g.activity = kind; g.speaker = 0; g.speakT = 2.2; const c = g.centre = [L.p[0]+Math.sin(L.yaw)*.8, L.p[1], L.p[2]+Math.cos(L.yaw)*.8], a0 = L.yaw+Math.PI;
    free.forEach((a, i) => { const n = a.n; n.doing = kind; n.spot = n.wall = null; n.there = false; if (kind === 'talk') { const an = a0+i*6.283/free.length, rr = .72+free.length*.13+(a.r-.34); n.spot = [c[0]+Math.sin(an)*rr, c[1], c[2]+Math.cos(an)*rr]; } else if (kind === 'lean') { const w = wallNear(a); if (w) { n.wall = w.yaw; n.spot = w.p; if (n.seed%3 < 1) n.doing = 'sit'; } else n.doing = i ? 'look' : 'rain'; } });
    if (kind === 'talk') say(L, 'talk', 0, free[1]); else if (kind !== 'look') say(L, kind, 0);
  }
  const wallNear = B.wallNear = a => { let best = null, bd = 6; for (let i = 0; i < 8; i++) { const an = i*Math.PI/4, d = [Math.sin(an), 0, Math.cos(an)]; q[0] = a.p[0]; q[1] = a.p[1]+1.1; q[2] = a.p[2]; const h = solid.ray(q, d, 6); if (!h || h.t > bd || h.n[1] > .3 || h.box.kind !== 'building' || h.box.h[0] < .8 || h.box.h[2] < .5 || h.box.c[1]+h.box.h[1] < a.p[1]+1.6) continue; const p = [h.p[0]+h.n[0]*(a.r+.05), a.p[1], h.p[2]+h.n[2]*(a.r+.05)]; let taken = false; for (const b of a.group?.list ?? X.civs.list) if (b !== a && b.n.spot && near(b, p) < 1) taken = true; if (taken || nav.node(p, 1, .6) < 0) continue; bd = h.t; best = { p, yaw: Math.atan2(h.n[0], h.n[2]) }; } return best; };
  function calm(a, dt) {
    const n = a.n, g = a.group, t = TYPE[a.figure]; if (!g) { n.doing = 'idle'; return; } const wary = g.wary > 0 || g.dark || n.wary > 0;
    if (a.figure === 'choir_lantern' && relight(a, dt)) return; if (g.kind === 'counting') { X.counting(a, g, dt); return; } const L = lead(g); if (!L) return;
    if (g.huddle > 0) { // back to back, torches out
      let k = 0, i = 0, ox = 0, oz = 0; for (const b of g.list) if (!b.dead && b.mode === 'calm') { if (b === a) i = k; else { ox += a.p[0]-b.p[0]; oz += a.p[2]-b.p[2]; } k++; } const an = i/k*6.283+g.id, c = L.p, r = k > 1 ? .55+.12*k : 0; n.doing = 'huddle'; if (a === L) { if (!walk.done(a)) walk.stop(a); } else if (near(a, c) > r+.75) { a.m.face = null; walk.go(a, c[0]+Math.sin(an)*r*1.3, c[1], c[2]+Math.cos(an)*r*1.3, t.run*.6, .3); } if (walk.done(a)) a.m.face = (ox || oz ? Math.atan2(ox, oz) : an)+Math.sin(W.time*.9+n.seed)*.5; return; }
    if (g.pause > 0) { // each to their spot, then the activity
      if (n.spot && !n.there) { if (near(a, n.spot) > .32 && n.goT < 6) { n.goT += dt; a.m.face = null; walk.go(a, n.spot[0], n.spot[1], n.spot[2], t.walk, .22); if (!walk.done(a)) return; } n.goT = 0; n.there = true; } else if (!n.there) { walk.stop(a); n.there = true; }
      if (n.wall !== null) a.m.face = n.wall; else if (g.activity === 'talk') { let k = 0, sp = L; for (const b of g.list) if (!b.dead && b.mode === 'calm') k++; let i = g.speaker%k; for (const b of g.list) if (!b.dead && b.mode === 'calm' && i-- === 0) sp = b; n.talk = sp === a ? 1 : 0; if (sp !== a) { q[0] = sp.p[0]; q[1] = sp.p[1]+sp.h*.9; q[2] = sp.p[2]; look(a, q, .5); } face(a, g.centre, .25); } return; }
    n.doing = 'walk'; const sp = wary ? t.wary : t.walk;
    if (a === L) { const to = g.loop[g.li]; a.m.face = null; let lag = 0; for (const b of g.list) if (!b.dead && b.mode === 'calm' && b !== a) lag = Math.max(lag, near(a, b)); walk.go(a, to[0], to[1], to[2], sp, 1); a.m.speed = sp*(lag > 6 ? .62 : 1); return; }
    let k = 0; for (const b of g.list) { if (b === a) break; if (!b.dead && b.mode === 'calm' && b !== L) k++; } const row = 1+(k >> 1), col = k & 1 ? -1 : 1, tight = g.dark ? .62 : 1, sn = Math.sin(L.yaw), cs = Math.cos(L.yaw), bx = -(row-.55)*1.55*tight, sx = col*1.0*tight, x = L.p[0]+sn*bx+cs*sx, z = L.p[2]+cs*bx-sn*sx, d = hypot(x-a.p[0], z-a.p[2]);
    if (d < .5 && L.m.sp < .2) { if (!walk.done(a)) walk.stop(a); return; } a.m.face = null; q[0] = x; q[1] = L.p[1]; q[2] = z; const c = nav.node(q, 1, 1.2), v = sp*clamp(.72+d*.3, .6, d > 7 ? 2.4 : 1.6); if (c < 0) walk.go(a, L.p[0], L.p[1], L.p[2], v, 1.2); else walk.go(a, nav.x(c), nav.y(c), nav.z(c), v, .4); a.m.speed = v;
  }
  // the lantern gives a drained block its light back
  function relight(a, dt) {
    const n = a.n, b = city.blockAt(a.p); n.gloom = b && b.power < .5 ? (n.gloom ?? 0)+dt : 0; if (!b || b.power > .62) { if (n.relight) { n.relight = null; a.channel = null; say(a, 'relight', 1); } return false; }
    if (n.gloom < RELIGHT.wait && !n.relight) return false; if (!n.relight) { let best = null, bd = 40; city.eachLamp(a.p, 34, l => { if (l.charge > .45 || l.block !== b.id || l.kind === 'window') return; const d = hypot(l.p[0]-a.p[0], l.p[2]-a.p[2])+Math.max(0, l.p[1]-a.p[1]-8)*2; if (d < bd) { bd = d; best = l; } }); if (!best) return false; n.relight = best; n.rt = 0; }
    const l = n.relight, d = hypot(l.p[0]-a.p[0], l.p[2]-a.p[2]); n.rt += dt; if (d > 5 && n.rt < 12 && !(walk.done(a) && n.rt > 2)) { n.doing = 'walk'; q[0] = l.p[0]+l.n[0]*2; q[1] = a.p[1]; q[2] = l.p[2]+l.n[2]*2; goto(a, q, TYPE[a.figure].walk*1.6, 3); return true; }
    if (!walk.done(a)) walk.stop(a); n.doing = 'raise'; look(a, l.p, .6); face(a, l.p, .2); a.channel = l; let left = 0; city.eachLamp(l.p, 16, m => { if (m.block === l.block && m.charge < .9) { m.charge = Math.min(1, m.charge+dt*RELIGHT.rate); left++; } }); if (l.charge > .85 || !left) { n.relight = null; a.channel = null; } return true;
  }
  // give up the chase when nobody has seen the hero for a while
  B.lose = () => { const f = X.fight.list; if (!f.length) return; let dark = 0; for (const a of f) dark += a.n.dark; if (W.time-mem.t < (dark*2 > f.length ? LOSE.dark : LOSE.light)*(1-.5*clamp(W.hero.veil || 0))) return; const gs = new Set(), v = f[0]; for (const a of f) { a.n.sus = .5; setMode(a, 'search'); if (a.group) gs.add(a.group); } say(v, 'lost', 2); for (const g of gs) B.startSearch(g, mem.p, mem.high, 'lost'); X.fight.refresh(); };
  B.settle = () => { for (const g of B.groups) { g.mode = 'calm'; g.search = null; g.wary = 30; g.pause = 0; for (const a of g.list) if (!a.dead && !a.scripted) { setMode(a, 'calm'); a.n.sus = 0; a.n.wary = 30; } } X.fight.refresh(); };
  return B;
}
