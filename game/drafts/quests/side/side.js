// Side stories while he roams. Belongs to the quest director; the story system (story.js) calls it, next to the street events (events.js).
//   createSide(W, X) -> { update(dt, call), marks(list), stop(), reset(), offer(), on, list, start(id, n) }
//     update   every frame between missions, unless a street event is running. call is the mission that is ringing, or null
//     marks    adds its marks { id, kind, p, name } to the list of the interface. While a story runs: where it sends him (kind 'event'). Otherwise the places somebody has told him of,
//              each until its story begins, never more than the two nearest (kind 'tale': one quiet dot on the radar)
//     stop     a mission begins, or the game ends: everything is put away at once      reset   the night starts over
//     on       '' or the name of the side story that holds him now: no mission, no call and no street event starts then
//     offer    after the last mission: { name, p, lines, text, over } of a story that is open, or null
// There is no list of icons. A story is found because something can be seen or heard from the street: a window that blinks, somebody at a wall, a sheet of paper on the wind.
// Every visit has one line that tells of it when he comes near (M.hint in sign). From then on its place is a dot, so that he can find it without a guide.
// One story: { id, name, p, r, need: [mission or null, one per visit], set(M), sign(M, dt), *run(M), rest(M, dt), draw(M, vp, K), glow(M, K, x), offer: {..} }
//   M.n is the visit that comes next (0, 1, ..; as large as need.length when all are over), M.sv what is remembered about it ({ n, how, .. }, written to the save)
//   set    he comes near: put the people and things there. Also when there is nothing more to do: then only what stays for good
//   sign   every frame while a visit is open and has not begun; returns true when it begins. What it shows is the only advertisement
//   run    the scene, a generator like a mission stage. Its end is the end of the visit. M.leave() ends it without counting it
//   rest   every frame when there is nothing to do here: the street as he changed it
//   always   every frame wherever he is, for what has to be so from far away. Has to cost nothing
//   spot   where the dot is, if that is not p: the person or the thing he has to go to
//   draw / glow   with the shapes and lights of the open city (world/kit.js), also during missions, up to M.far metres away
import { goodnight } from './goodnight.js';
import { wall } from './wall.js';
import { callbox } from './callbox.js';
import { letter } from './letter.js';
import { cell } from './cell.js';
import { both } from './both.js';
import { nurse } from './nurse.js';
import { actors } from './actors.js';
import { streets } from './streets.js';
import { ned } from './ned.js';
import { cat } from './cat.js';
import { sea } from './sea.js';
const STORIES = [goodnight, wall, callbox, letter, nurse, cell, both, actors, cat, sea, streets, ned];
// a root of its own: Math.hypot makes a number object at every call, and these run on every frame
const LEAST = 40, hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, dist = (a, b) => hyp(a[0]-b[0], a[1]-b[1], a[2]-b[2]), flat = (a, b) => hyp(a[0]-b[0], a[2]-b[2]);

// one of each for everybody: what is handed on every frame is copied by whoever gets it
const EYE = [0, 0, 0], SPOT = [0, 0, 0], NEAR = [0, 0, 0];
export function createSide(W, X) {
  const H = W.hero, { cast, radio } = X, shown = !!(window.__wip || globalThis.process?.env?.WIP), list = STORIES.filter(d => (!d.wip || shown)).map(place), mark = { id: 'side', kind: 'event', p: null, name: '' }, also = { id: 'side2', kind: 'event', p: null, name: '' };
  const S = { on: '', list, now: null, roam: false }; let gen = null, pause = 12, look = 0, guest = false, now = null;
  const has = id => !id || S.roam || X.save.done.includes(id), here = M => !S.roam || !!M.d.roam;

  // ---- one story and everything it may do
  function place(d) {
    const sv = () => (X.save.side ??= {})[d.id] ??= { n: 0 }; let mine = [], things = [], off = [], guards = [], ends = [], lasts = [], data = {};
    const M = { d, id: d.id, W, H, X, cast, t: 0, heard: -1, awake: false, again: false, far: d.far ?? 240, dist, flat, clamp, fresh: true, get p() { return typeof d.p === 'function' ? d.p(M) : d.p; },
      get sv() { return sv(); }, get n() { return sv().n; }, get K() { return W.world?.K ?? null; }, get open() { const n = sv().n; return n < d.need.length && has(d.need[n]) && !M.again; }, get over() { return sv().n >= d.need.length; },
      // people and things: gone when he is far away
      civ(p, o = {}) { const a = cast.civ(M.stand(p), o); a.yaw = o.yaw ?? a.yaw; mine.push(a); return a; }, foe(f, p, o) { const a = cast.foe(f, M.stand(p), o); mine.push(a); return a; }, thing(k, p, o) { const a = X.things.make(k, p, o); mine.push(a); return a; }, keep(a) { mine.push(a); return a; },
      // a shape of the open city's kit; box: what he can stand on or run into
      item(key, fn, p, yaw = 0, o) { const K = M.K; if (!K?.mesh || !W.G) return null; const it = K.item(MESH[key] ??= K.mesh(fn), [...p], yaw, { reach: 220, ...o }); things.push(it); return it; }, items: () => things,
      stand(p, r = 3) { const g = W.city.solid.ground(p[0], p[1]+1.2, p[2], 4); return [p[0], g ? g.p[1]+.02 : p[1], p[2]]; },
      // the one line that tells of a visit, when he is within r metres. Only ask when nothing else is going on (free)
      hint(d, r, lines, after = 4) { if (M.told || M.t < after || d > r) return false; M.told = true; M.say(lines); return true; },
      say(l, o) { radio.say(l, o); }, hush() { radio.hush(); }, voice(name, a) { radio.who.set(name, a); if (a) a.voice = name; },
      goal(text, p = null) { mark.name = text; mark.p = p; line.text = text; line.p = p; line.t = 0; W.emit('objective', { text, state: 'start', p, id: 'side' }); X.changed(); }, second(text = '', p = null) { also.name = text; also.p = p; X.changed(); }, done(text = '') { mark.p = null; line.text = ''; W.emit('objective', { text, state: 'done', id: 'side' }); X.changed(); },
      ask(action, text, a, up = 1.7) { const p = a.p ?? a; SPOT[0] = p[0]; SPOT[1] = p[1]+up; SPOT[2] = p[2]; W.ui?.prompt?.(action, text, SPOT); },
      on(n, f) { off.push(W.on(n, f)); }, guard(f) { guards.push(f); }, end(f) { ends.push(f); }, undo(f) { ends.push(f); }, last(f) { lasts.push(f); }, fail() { M.quit = true; }, track: a => a,      // last: when the place is put away, and not before
      get: k => data[k], set(k, v) { data[k] = v; return v; }, forget(k) { delete data[k]; }, who(k, make) { const a = data[k]; return a && !a.gone ? a : data[k] = make(); }, near: (p, r) => dist(p.p ?? p, H.p) < r,
      sound(name, o) { const m = W.sound?.on && W.sound.mix; try { m?.shot?.(name, o); } catch {} }, light(p, r = 9, power = 12, color = [1, .62, .25], life = .4) { W.light.flash({ p, r, power, color, life }); },
      attend(a) { cast.face(a, H.p); EYE[0] = H.p[0]; EYE[1] = H.p[1]+1.6; EYE[2] = H.p[2]; cast.look(a, EYE, .5); },
      watch(a, p, up = 1.2, secs = .4) { EYE[0] = p[0]; EYE[1] = p[1]+up; EYE[2] = p[2]; cast.look(a, EYE, secs); },
      // is he turned towards it, with nothing in between
      sees(p, r = 80, k = .9) { const c = W.cam, x = p[0]-c.p[0], y = p[1]-c.p[1], z = p[2]-c.p[2], l = hyp(x, y, z) || 1; if (l > r || (x*c.dir[0]+y*c.dir[1]+z*c.dir[2])/l < k) return false; NEAR[0] = p[0]-x/l; NEAR[1] = p[1]-y/l; NEAR[2] = p[2]-z/l; return W.city.solid.clear(c.p, NEAR); },
      *wait(s) { const t = M.t+s; while (M.t < t) yield; }, *until(f, s = 1e9) { const t = M.t+s; while (!f()) { if (M.t > t) return false; yield; } return true; },
      *hear(l, o) { if (l) radio.say(l, o); while (radio.busy) { if (o?.or?.()) { radio.hush(); return false; } yield; } return true; },
      *hold(p, text, secs = 1, r = 2.2, up = 1.7) { let k = 0; for (;;) { const ok = dist(p.p ?? p, H.p) < r && H.hp > 0 && H.state !== 'attack'; if (ok) M.ask('use', k > 0 ? text+' '+'·'.repeat(1+Math.floor(k/secs*5)) : text, p, up); k = ok && W.input.down('use') ? k+W.dt : Math.max(0, k-W.dt*2); if (k >= secs) return; yield; } },
      *press(p, text, r = 2.4, up = 1.7) { for (;;) { if (dist(p.p ?? p, H.p) < r && H.hp > 0 && H.state !== 'attack') { M.ask('use', text, p, up); if (W.input.hit('use')) return; } yield; } },
      *catches(a) { let got = false; M.on('caught', e => { if (e.actor === a) got = true; }); while (!got) { if (cast.live.get(a)?.how !== 'fall' && !got) return false; yield; } W.combat.slowmo(.3, .5); H.shake?.(.3, [0, -1, 0]); H.lumen = Math.min(100, H.lumen+20); return true; },
      // carry somebody to a place: cast lays them down by itself when he stands there
      *setDown(a, p, r = 6) { cast.place = { p, r }; ends.push(() => { cast.place = null; }); for (;;) { if (cast.carried !== a && cast.live.get(a)?.how !== 'fall') { if (flat(a.p, p) < r && Math.abs(a.p[1]-p[1]) < 1.6) { cast.place = null; return; } if (dist(a.p, H.p) < 2.4) { M.ask('use', 'Take them up', a, 1.9); if (W.input.hit('use')) cast.carry(a); } } yield; } },
      fight(l) { for (const a of l) if (!a.dead) { a.scripted = false; W.ai.brain.spot(a); } }, beaten: l => l.every(a => a.dead || a.gone),
      leave() { M.quit = true; }, write() { X.write(); } };
    M.wake = () => { M.awake = true; M.t = 0; M.quit = false; d.set?.(M); if (M.heard === M.n) M.told = true; };      // Teo has already spoken of it: it is on the radar, and he does not say it twice
    M.close = () => { for (const f of off) f(); off = []; guards = []; for (const f of ends.splice(0)) f(); };
    M.sleep = () => { M.close(); for (const a of mine) { if (a.remove) { a.remove(); continue; } if (a.gone) continue; if (cast.carried === a) cast.lay(a); if (a.team !== 'civ' && !a.scripted && !a.dead) { cast.live.delete(a); a.expire = 12; continue; } cast.remove(a); } mine = []; things = []; for (const f of lasts.splice(0)) f(); data = {}; M.awake = false; M.again = false; for (const k of d.state ?? []) delete M[k]; };
    M.step = dt => { M.t += dt; for (let i = 0; i < guards.length; i++) guards[i](dt); };
    return M;
  }

  // ---- one task line for everybody, two deep. The story's line lies below. A post, a trouble or a fight in the street may speak over it; when that is over, or after a while, the story's line comes back
  const line = { text: '', p: null, t: 0 }, OVER = 7;
  W.on('objective', d => { if (now && line.text && d?.id !== 'side') line.t = d?.state === 'done' || d?.state === 'failed' ? d.text ? 3.5 : .05 : OVER; });
  W.on('world', d => { if (now && line.text && (d?.kind === 'post' && d.state === 'open' || d?.kind === 'run' && d.state === 'done')) line.t = d.kind === 'run' ? 3.5 : .05; });      // the interface wipes the line at these two by itself
  const under = dt => { if (line.t > 0 && (line.t -= dt) <= 0) { line.t = 0; if (line.text) W.emit('objective', { text: line.text, state: 'start', p: line.p, id: 'side', back: true }); } };

  // ---- what he has been told of, and what has not begun: one quiet dot each, the two nearest. One that is shown already stays until another is clearly nearer
  const DOTS = [0, 1].map(i => ({ id: 'tale'+i, kind: 'tale', p: [0, 0, 0], name: '', of: null })), where = M => M.d.spot?.(M) ?? M.p;
  const called = p => { const l = W.story?.marks; if (l) for (let i = 0; i < l.length; i++) if (l[i].kind === 'call' && l[i].p && flat(l[i].p, p) < 25) return true; return false; };      // Teo is calling him there at this moment: that has its own mark
  function dots() {
    let a = null, b = null, da = 1e9, db = 1e9; if (!now && !X.run?.on) for (let i = 0; i < list.length; i++) { const M = list[i]; if (M.heard !== M.n || !M.open || !here(M)) continue; const p = where(M); if (!p || called(p)) continue; const d = flat(p, H.p)-(DOTS[0].of === M || DOTS[1].of === M ? 12 : 0); if (d < da) { b = a; db = da; a = M; da = d; } else if (d < db) { b = M; db = d; } }
    if (a && a === DOTS[1].of || b && b === DOTS[0].of) { const c = a; a = b; b = c; } const fresh = DOTS[0].of !== a || DOTS[1].of !== b; DOTS[0].of = a; DOTS[1].of = b;
    for (let i = 0; i < 2; i++) { const o = DOTS[i], M = o.of; if (!M) continue; const p = where(M); o.p[0] = p[0]; o.p[1] = p[1]; o.p[2] = p[2]; o.name = M.d.name; } if (fresh) X.changed();
  }

  // ---- when
  // a trouble of the open city holds a story up only when he is at it: it has its own end, and Teo tells it
  // a post that is still held counts only near its circle. It takes notice of him at 42 m and lets go at 68: the wall is 52 m from one and could never begin for somebody who came from that side. A fight with its guards holds a story up by itself
  const elsewhere = () => { const w = W.world, b = w?.busy; if (!b) return true; if (b === 'post') { const o = w.posts?.engaged; return !!o && flat(o.p, H.p) > (o.site?.r ?? 24)+12; } if (b !== 'trouble') return false; const p = w.trouble?.p; return !!p && flat(p, H.p) > 45; };
  const calm = call => pause <= 0 && !radio.busy && H.hp > 0 && !(W.combat.engaged > 0) && !W.ai.rescue && elsewhere() && !X.events?.on && !W.folk?.busy && !cast.carried && !(call && flat(call.p, H.p) < (call.r ?? 14)+30);
  function begin(M) { line.text = ''; line.t = 0; M.quit = false; S.on = M.id; now = S.now = M; gen = M.d.run(M); gen.next(); dots(); }
  function over(M, counted) { gen = null; now = S.now = null; S.on = ''; mark.p = also.p = null; line.text = ''; M.close(); pause = counted ? LEAST : 12; if (counted) { M.sv.n++; M.again = true; X.pay(M.d.pay ?? 1, 'side'); X.write(); } for (const k of ['Resident', 'Choir', 'Nurse', 'Tamsin', 'Ned', 'Passenger', 'Edda', 'Corin', 'Maren', 'Woman', 'Wyn', 'Ama', 'Neighbour', 'Halla', 'Sorley']) radio.who.delete(k); X.changed(); }
  function drop(M) { radio.hush(); W.emit('objective', { text: '', state: 'done', id: 'side' }); over(M, false); M.sleep(); }
  const G = { draw(vp, K) { for (let i = 0; i < list.length; i++) { const M = list[i]; if (M.d.draw && here(M) && flat(W.cam.p, M.p) < M.far) M.d.draw(M, vp, K); if (M.awake) { const l = M.items(); for (let k = 0; k < l.length; k++) K.solid(vp, l[k]); } } }, glow(K, x) { for (let i = 0; i < list.length; i++) { const M = list[i]; if (M.d.glow && here(M) && flat(W.cam.p, M.p) < M.far) M.d.glow(M, K, x); } } };

  // a story that goes wrong is put away and stays away until the next start: the night goes on without it
  let at = null; S.update = (dt, call) => { try { step(dt, call); } catch (e) { const M = now ?? at; console.error('side story '+(M?.id ?? '?')+' is off:', e); if (now) { gen = null; now = S.now = null; S.on = ''; mark.p = also.p = null; } if (M) { try { M.sleep(); } catch {} list.splice(list.indexOf(M), 1); } } };
  function step(dt, call) {
    if (!guest && W.world?.guests) { guest = true; W.world.guests.push(G); }
    if ((look -= dt) < 0) { look = .4; for (const M of list) { const d = flat(M.p, H.p), r = M.d.r ?? 100; at = M; if (!M.awake && d < r && here(M) && W.actors.length < 70) M.wake(); else if (M.awake && M !== now && d > r+25) M.sleep(); } dots(); }
    if (pause > 0) pause -= dt; for (let i = 0; i < list.length; i++) { const M = list[i]; if (M.d.always && here(M)) { at = M; M.d.always(M, dt); } }
    if (gen) { const M = now; under(dt); M.step(dt); if (H.hp <= 0) return drop(M); if (M.quit) { over(M, false); M.sleep(); return; } if (flat(M.p, H.p) > (M.d.r ?? 100)+(M.d.wide ?? 40)) return drop(M); if (gen.next().done) over(M, !M.quit); return; }
    let free = null; for (let i = 0; i < list.length; i++) { const M = list[i]; if (!M.awake) continue; at = M; M.t += dt; if (!M.open) { M.d.rest?.(M, dt); continue; } free ??= calm(call); const go = M.d.sign(M, dt, free) && free; if (M.told && M.heard !== M.n) { M.heard = M.n; look = 0; } if (go) { begin(M); return; } }
  };
  S.marks = l => { if (now) { if (mark.p) l.push(mark); if (also.p) l.push(also); } else if (!X.run?.on) for (const o of DOTS) if (o.of) l.push(o); };
  S.stop = () => { if (now) { gen = null; radio.hush(); W.emit('objective', { text: '', state: 'done', id: 'side' }); over(now, false); } for (const M of list) if (M.awake) M.sleep(); };
  S.reset = () => { S.stop(); pause = 12; for (const M of list) M.heard = -1; DOTS[0].of = DOTS[1].of = null; };
  S.offer = () => { for (const M of list) { const o = M.d.offer; if (!o || !here(M) || !M.open || M.awake || M.heard === M.n) continue; const n = M.heard = M.n, say = typeof o.lines === 'function' ? o.lines(M) : o.lines; return { name: o.name ?? M.d.name, p: M.p, lines: say, text: o.text, over: () => M.n !== n || !M.open }; } return null; };
  // for tests: as if n visits were behind him, and nothing had to be waited for
  S.start = (id, n = 0) => { const M = list.find(q => q.id === id); if (!M) return null; if (now) drop(now); if (M.awake) M.sleep(); M.sv.n = n; M.heard = -1; for (const q of M.d.need) if (q && !X.save.done.includes(q)) X.save.done.push(q); pause = 0; return M; };
  return S;
}
const MESH = {};
