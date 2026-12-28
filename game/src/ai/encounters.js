// Who stands where. Groups wake as the hero comes near, get harder as the player wins, and one of them has somebody trapped in the count.
import { hypot, TYPE } from './tune.js';
const B = 'choir_blade', R = 'choir_brute', L = 'choir_lantern';
// by number of encounters already won
const MIX = [[B, B], [B, B, L], [B, B, R], [B, B, L, B], [B, R, L, B], [B, B, R, B, L], [B, B, B, R, L, B], [R, B, B, L, R, B]];
const APART = 62, WAKE = 78, NOTICE = 46, AGAIN = 210, RESCUE = 2, SECONDS = 80;
const NAMES = { court: 'the courtyard', market: 'the market', yard: 'the yard', bridge: 'the bridge', steps: 'the steps', gallery: 'the gallery', arcade: 'the arcade', street: 'the street', roof: 'the rooftop' }, ON = { bridge: 'on', steps: 'on', street: 'on', roof: 'on' };
export function createEncounters(X) {
  const { W, nav, walk, rand, brain, civs, say, nerve } = X, P = W.city.points, s = W.city.spawn.p, flat = (a, b) => hypot(a[0]-b[0], a[2]-b[2]), kindOf = i => P.encounterKind?.[i] ?? 'street';
  const E = { list: [], won: 0, active: null, t: 0, rescueDone: false };
  // a spread of places out of all the marked ones, nearest first, none on top of the spawn or each other
  P.encounters.map((p, i) => ({ p, i, d: flat(p, s) })).sort((a, b) => a.d-b.d).forEach(({ p, i, d }) => { if (d < 24 || E.list.some(e => flat(e.p, p) < APART && Math.abs(e.p[1]-p[1]) < 20)) return; E.list.push({ id: E.list.length, p: [...p], point: i, place: kindOf(i), name: NAMES[kindOf(i)] ?? 'the street', block: P.encounterBlock?.[i] ?? -1, state: 'wait', group: null, captive: null, t: 0, left: 0, level: 0, rest: 0 }); });
  E.first = E.list.slice(0, 5).map(e => e.id);
  const ROOM = { court: 1, market: 1, yard: 1, street: 1 };
  const objective = (text, more) => W.emit('objective', { text, ...more }); W.on('objective', d => { E.line = d?.id; });      // whose task line is on the screen: never wipe one of the story's
  function loopFor(e, node) { // the nearest walked beat, else a few points close by
    let best = null, bd = 26; P.patrols.forEach((l, i) => { for (const p of l) { const d = flat(p, e.p)+Math.abs(p[1]-e.p[1])*3; if (d < bd) { bd = d; best = l; } } }); if (best && best.length > 1) return { loop: best.map(p => [...p]), beat: best.length < 3 }; const loop = [[...e.p]]; for (let i = 0; i < 4; i++) { const n = nav.around(e.p, 6, 17, rand, node); if (n >= 0) loop.push(nav.pos(n)); } if (loop.length < 2) loop.push([...e.p]); return { loop, beat: loop.length < 3 };
  }
  function wake(e) {
    nav.need(e.p); const node = nav.node(e.p, 6, 2.5); if (node < 0) { e.state = 'off'; return; } e.level = Math.min(MIX.length-1, E.won); const rescue = !E.rescueDone && E.won >= RESCUE && ROOM[e.place] && !E.list.some(o => o.captive); const all = rescue ? [B, B, L, B] : MIX[e.level], mix = rescue ? all : all.slice(0, Math.max(1, all.length-(e.down ?? 0))), g = e.group = brain.group({ kind: rescue ? 'counting' : 'patrol', home: [...e.p], wait: 0, enc: e, ...loopFor(e, node) }); let near = 0, bd = 1e9; g.loop.forEach((p, i) => { const d = flat(p, e.p); if (d < bd) { bd = d; near = i; } }); g.li = near;
    if (rescue) { const a = X.spawn('civilian', nav.pos(node), { plan: 'captive' }); a.n.plan = 'captive'; a.n.doing = 'captive'; a.mode = 'captive'; a.n.grip = .15; e.captive = a; e.left = SECONDS; }
    mix.forEach((f, i) => { const an = i/mix.length*6.283, r = rescue ? 2.3 : i ? 1.7 : 0, q = [e.p[0]+Math.sin(an)*r, e.p[1], e.p[2]+Math.cos(an)*r], n = nav.node(q, 3, 1.5), a = X.spawn(f, n >= 0 ? nav.pos(n) : nav.pos(node), { yaw: rescue ? an+Math.PI : rand()*6.283 }); a.n.post = an; brain.join(a, g); }); e.state = 'set'; e.t = 0; e.told = false;
  }
  // everybody goes. A copy of the list: remove() takes them out of the real one. Met but left alone: the task line ends without a word, and those who were beaten stay away next time
  function sleep(e) { if (e.told && e.state === 'set') { e.down = Math.max(0, MIX[e.level].length-e.group.list.filter(a => !a.dead).length); if (E.active === e) E.active = null; if (E.line === e.id) objective('', { state: 'done', id: e.id }); } for (const a of e.group.list.slice()) X.remove(a); if (e.captive) X.remove(e.captive); e.captive = null; X.drop(e.group); e.group = null; e.state = 'wait'; }
  function win(e) { E.won++; e.down = 0; e.state = 'done'; e.rest = AGAIN; E.active = null; const g = e.group; if (e.told) objective('Quiet again '+(ON[e.place] ?? 'in')+' '+e.name+'.', { state: 'done', id: e.id }); W.emit('encounter', { id: e.id, state: 'won', p: e.p }); if (e.captive) release(e); else if (W.hero.hp > 0) civs.thank(W.hero.p); for (const a of g.list) a.expire = 45; }
  function release(e) { const a = e.captive; e.captive = null; E.rescueDone = true; a.n.grip = 0; civs.free(a); objective('They are free. Let them catch their breath.', { state: 'done', id: e.id }); W.emit('rescued', { actor: a }); if (e.group) { e.group.kind = 'patrol'; for (const b of e.group.list) if (!b.dead && b.mode === 'calm') brain.stir(b, a.p, .8); } }
  function taken(e) { // the count ran out: they walk off in step, and will have to be found again
    const a = e.captive; e.captive = null; a.n.doing = 'idle'; a.mode = 'calm'; a.n.plan = 'taken'; const v = e.group.list.find(b => !b.dead); if (v) say(v, 'taken', 2); objective('The count ended. The Choir is one voice bigger. It can still be undone.', { state: 'failed', id: e.id }); W.emit('taken', { actor: a }); e.group.kind = 'patrol'; for (const b of e.group.list) b.expire = undefined; X.remove(a, true); const n = X.spawn(B, a.p, { yaw: a.yaw }); brain.join(n, e.group);
  }
  // the ones who stand round and count
  X.counting = (a, g, dt) => {
    const e = g.enc, c = e.captive, n = a.n; if (!c) { g.kind = 'patrol'; return; } const i = g.list.indexOf(a), out = i === 3; if (out) { const an = W.time*.09+n.seed, q = [c.p[0]+Math.sin(an)*7, c.p[1], c.p[2]+Math.cos(an)*7], m = nav.node(q, 1, 1.2); n.doing = 'walk'; a.m.face = null; if (m >= 0) walk.go(a, nav.x(m), nav.y(m), nav.z(m), TYPE[a.figure].walk*.9, .5); return; }
    const x = c.p[0]+Math.sin(n.post)*1.95, z = c.p[2]+Math.cos(n.post)*1.95, d = hypot(x-a.p[0], z-a.p[2]); if (d > .5 && !(walk.done(a) && d < 1.1)) { n.doing = 'walk'; a.m.face = null; walk.go(a, x, c.p[1], z, TYPE[a.figure].walk, .3); return; } n.doing = 'count'; a.m.face = Math.atan2(c.p[0]-a.p[0], c.p[2]-a.p[2]); brain.look(a, c.p, .5); if (rand() < dt*.05) say(a, 'counting', 0);
  };
  E.update = dt => { // four times a second
    const H = W.hero; E.t += dt; let awake = 0, next = null, nd = WAKE; for (const e of E.list) { if (e.state === 'set') awake++; if (e.state === 'wait') { const d = hypot(e.p[0]-H.p[0], (e.p[1]-H.p[1])*.8, e.p[2]-H.p[2]); if (d < nd && (d > 34 || civs.hidden(e.p))) { nd = d; next = e; } } }      // the nearest sleeping place wakes first
    if (next && awake >= 2) { let far = null, fd = Math.max(52, nd+18); for (const e of E.list) if (e.state === 'set' && !e.captive && (!e.told || e.group.t > 0 && e.cool > 6) && e.group.list.every(a => a.dead || a.mode === 'calm')) { const d = hypot(e.p[0]-H.p[0], (e.p[1]-H.p[1])*.8, e.p[2]-H.p[2]); if (d > fd && e.group.list.every(a => d > 80 || walk.unseen(a))) { fd = d; far = e; } } if (far) { sleep(far); awake--; } }      // and a far one nobody has met makes room for it
    for (const e of E.list) {
      const d = hypot(e.p[0]-H.p[0], (e.p[1]-H.p[1])*.8, e.p[2]-H.p[2]); if (e.state === 'done') { const alive = e.group?.list.length; if (alive && d > 70) { sleep(e); e.state = 'done'; } if ((e.rest -= dt) <= 0 && d > WAKE+30 && !e.group) e.state = 'wait'; continue; }
      if (e.state === 'wait') { if (e === next && awake < 2 && X.places(8)) { wake(e); awake++; } continue; } if (e.state === 'off') continue;
      const g = e.group; e.t += dt; if (g.asleep && d > 135) { sleep(e); awake--; continue; } let alive = 0, hot = false; for (const a of g.list) if (!a.dead) { alive++; if (a.mode === 'fight') hot = true; if (a.mode !== 'calm') e.cool = 0; } e.cool = (e.cool ?? 0)+dt; if (d < 40) e.cool = 0;      // cool: seconds since they last had a reason to care
     
      if (!e.told && (hot || (e.captive && d < NOTICE) || (d < 26 && Math.abs(e.p[1]-H.p[1]) < 12))) { e.told = true; E.active = e; objective(e.captive ? (ON[e.place] ? 'On ' : 'In ')+e.name+', the Choir is counting somebody in. Reach them before the count ends.' : 'The Choir holds '+e.name+'.', { state: 'start', id: e.id, p: e.p, secs: e.captive ? e.left : undefined }); if (e.captive) say(e.captive, 'civ_help', 2); }
      if (e.captive) { const c = e.captive, r = hypot(c.p[0]-H.p[0], c.p[1]-H.p[1], c.p[2]-H.p[2]); let near = 0; for (const a of g.list) if (!a.dead && a.mode !== 'fight' && hypot(a.p[0]-c.p[0], a.p[2]-c.p[2]) < 9) near++; if (e.told && near) e.left -= dt*(near > 1 ? 1 : .5); c.n.grip = Math.min(1, .15+.85*(1-e.left/SECONDS)); e.reach = r < 1.7 && H.hp > 0 ? (e.reach ?? 0)+dt : 0; W.ai.rescue = { left: e.left, total: SECONDS, p: c.p, reach: Math.min(1, e.reach/.9) }; if (e.reach > .9) { release(e); W.ai.rescue = null; } else if (e.left <= 0) { taken(e); W.ai.rescue = null; } }
      if (!alive) win(e);
    }
  };
  return E;
}
