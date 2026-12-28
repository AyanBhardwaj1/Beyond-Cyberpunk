// The night's story. createStory(W) after combat; update(dt) after combat, only while playing.
//   run.js plays a mission, cast.js directs people, radio.js keeps lines in order, missions/*.js are the missions,
//   events.js what happens by itself while he roams, side/side.js the side stories, setpieces/setpieces.js pieces that can be tried by themselves,
//   logs.js the old rescue log, rig.js the six changes to the rig.
// For the interface, all on W.story and safe to read every frame:
//   list [{id,n,name,line,place,p,state}]  now {id,name,stage,stages,goal}|null  marks [{id,kind,p,name}]  cells  upgrades [{id,name,line,cost,have,can}]
//   use(key) another page of saves, use() the night's own again (free roam)
//   logs [{id,n,title,when,text,have,near}]  has(tool) true once earned  met(machine)  buy(id) retry() leave() start(id) reset() saved
// Event 'story' {kind}: open {name,line}  done {name,line,cells}  fail {text}  cells {n,total}  log {entry}  upgrade {entry}  gear {id}  call {name,p}
// With window.__manual (tests) nothing starts by itself: call W.story.begin() for the night from its start, or W.story.start(id, stage).
import { createCast } from './cast.js';
import { createRadio } from './radio.js';
import { createRun } from './run.js';
import { createRigWork } from './rig.js';
import { createLogs } from './logs.js';
import { createRelight } from './relight.js';
import { createEvents } from './events.js';
import { createThings } from './things.js';
import { MISSIONS as NIGHT, TOOLS } from './missions.js';
import { PIECES } from './setpieces/setpieces.js';
import { createSide } from './side/side.js';
import { createFlood } from './flood.js';
import { hyp } from './len.js';
const KEY = 'beyond-halflight-story', flat = (a, b) => hyp(a[0]-b[0], a[2]-b[2]);
export function createStory(W) {
  // a mission that needs a machine the ward does not have is left out; one that is still being built only shows itself to its own test
  const MISSIONS = NIGHT.filter(m => (!m.needs || m.needs(W)) && (!m.wip || window.__wip || globalThis.process?.env?.WIP));
  const H = W.hero, X = { W }, empty = () => ({ v: 1, done: [], at: null, stage: 0, cells: 0, rig: [], logs: [], met: [], seen: 0, side: {}, free: 0, last: '' }); let save = empty(), on = false, call = null, rest = 0, wrote = '';
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1 && Array.isArray(s.done)) save = { ...empty(), ...s }; } catch {}
  X.save = save; X.missions = MISSIONS; let page = KEY; const write = () => { const t = JSON.stringify(save); if (t === wrote) return; wrote = t; try { localStorage.setItem(page, t); } catch {} };
  const S = { list: MISSIONS.map((m, i) => ({ id: m.id, n: i+1, name: m.name, line: m.line, place: m.place, p: m.p, state: 'locked' })), now: null, marks: [], logs: [], upgrades: [], cells: 0, saved: save.done.length > 0 || !!save.at, X };
  X.S = S; X.tell = (kind, d) => W.emit('story', { kind, ...d }); X.write = write;
  X.radio = createRadio(W); X.cast = createCast(W, X); X.things = createThings(W, X); const run = X.run = createRun(W, X), rig = X.rig = createRigWork(W, X), logs = X.logs = createLogs(W, X), events = X.events = createEvents(W, X), side = X.side = createSide(W, X), flood = X.flood = createFlood(W), relight = X.relight = createRelight(W, X);

  const doneOf = id => save.done.includes(id), nextUp = () => MISSIONS.find(m => !doneOf(m.id)) ?? null;
  const goalMark = { id: 'goal', kind: 'goal', p: null, name: '' }, callMark = { id: 'call', kind: 'call', p: null, name: '' };
  X.changed = () => { const r = run.on; S.now = r ? { id: r.id, name: r.name, stage: run.stage, stages: r.stages.length, goal: run.goal?.text ?? '' } : null; S.cells = save.cells; const up = nextUp(); S.list.forEach((l, i) => { l.state = r?.id === l.id ? 'on' : doneOf(l.id) ? 'done' : up?.id === l.id ? 'open' : 'locked'; }); S.marks.length = 0; if (run.goal?.p) { goalMark.p = run.goal.p; goalMark.name = run.goal.text; S.marks.push(goalMark); } if ((call || hint) && !r) { const c = call ?? hint; callMark.p = c.p; callMark.name = c.name; S.marks.push(callMark); } events.marks(S.marks); side.marks(S.marks); logs.marks(S.marks); };
  X.pay = (n, why) => { save.cells += n; S.cells = save.cells; X.tell('cells', { n, total: save.cells, why }); rig.look(); write(); };
  X.opened = m => { save.at = m.id; save.stage = run.stage; call = hint = null; events.stop(); side.stop(); write(); if (run.stage === 0) X.tell('open', { name: m.name, line: m.line }); };
  X.kept = (m, stage) => { save.at = m.id; save.stage = stage; write(); };
  X.finished = m => { const first = !doneOf(m.id); if (first) save.done.push(m.id); save.at = null; save.stage = 0; S.saved = true; write(); X.tell('done', { id: m.id, name: m.name, line: m.end ?? '', cells: first ? m.cells ?? 2 : 1 }); X.pay(first ? m.cells ?? 2 : 1, m.name); if (first) for (const id in TOOLS) if (TOOLS[id] === m.id) X.tell('gear', { id }); if (m.after) X.radio.say(m.after, { after: 1.2 }); rest = first ? m.rest ?? 9 : 6; X.changed(); };

  // ---- between missions: Teo calls, the place is marked, he goes when he likes
  function ring() { const m = nextUp(); if (!m) return free(); call = m; if (m.call && save.seen < MISSIONS.indexOf(m)+1) { X.radio.say(m.call); save.seen = MISSIONS.indexOf(m)+1; write(); } W.emit('objective', { text: m.go ?? m.place, state: 'start', p: m.p, id: 'call' }); X.tell('call', { name: m.name, p: m.p }); X.changed(); }
  let away = 0, hint = null, look = 0;
  // the night is over and the city stays open. Teo knows of something: a side story when one is ready, side.offer() -> { name, p, lines, text } or null,
  // otherwise the nearest place that is still held, still dark or still to be flown. It is only a mark: nothing starts by itself, and he may ignore it
  const LEFT = { post: { left: m => m.state === 'held', lines: ['Somebody forgot to tell them.', 'They were told. They said it could be a trick.', "They're still counting in there. Nobody's listening any more."] }, run: { left: m => !(m.wicks > 0), lines: ["You've done it with people after you. Try it without.", 'The lamplighter had a time for that one. I am not saying what it was.'] }, look: { left: m => m.state !== 'lit', lines: ['Bel says it still works. Bel says that about everything.', "Dark since before I took this job. I'd have a window onto it, if it was lit."] } };
  const open = m => m.p && LEFT[m.kind]?.left(m);
  function free() {
    const o = side.offer?.(); if (o) hint = { p: o.p, name: o.name, lines: o.lines, text: o.text, over: o.over };
    else { let best = null, d = 1e9; for (const m of W.world?.marks ?? []) { if (!open(m)) continue; const q = flat(m.p, H.p)*(m.kind === 'post' ? 1 : 1.6)+(m.id === save.last ? 1e4 : 0); if (q < d && flat(m.p, H.p) > 30) { d = q; best = m; } } if (!best) { rest = 60; return; } save.last = best.id; const l = LEFT[best.kind].lines; hint = { p: best.p, name: best.name, lines: [`Teo: ${best.name}. ${l[save.free%l.length]}`], over: () => !open(best) }; }
    save.free++; write(); if (hint.lines) X.radio.say(hint.lines); W.emit('objective', { text: hint.text ?? hint.name, state: 'start', p: hint.p, id: 'call' }); X.tell('call', { name: hint.name, p: hint.p }); X.changed();
  }
  const unhint = secs => { if (!hint) return; hint = null; rest = secs; W.emit('objective', { state: 'done', id: 'call' }); X.changed(); };
  function roam(dt) {
    if (hint && (look -= dt) < 0) { look = .5; const d = hyp(hint.p[0]-H.p[0], (hint.p[1]-H.p[1])*.7, hint.p[2]-H.p[2]); away += .5; if (d < 16 || side.on || hint.over?.()) unhint(75); else if (away > 150) unhint(120); }
    if (call) { const d = hyp(call.p[0]-H.p[0], (call.p[1]-H.p[1])*.7, call.p[2]-H.p[2]); if (d < (call.r ?? 14) && H.hp > 0 && !events.on && !side.on && !W.world?.busy && W.folk?.busy !== 'talk' && W.ai.eyes.k < .99) { run.start(call, 0, false); return; } away += dt; if (away > 75 && d > 60 && !events.on && !side.on) { away = 0; W.ui?.hud?.recall?.(8); } }
    else if (!hint) { if (!X.radio.busy) rest -= dt; if (rest < 0 && !X.radio.busy && !events.on && !side.on && !W.world?.busy) { away = 0; ring(); } }
    if (!side.on) events.update(dt, call); if (!events.on && !run.on) side.update(dt, call);
  }
  // a saved night goes on in the middle of a mission. Its machine may still be on the way, and nobody should fight something that cannot be seen: he waits for it, six seconds at most
  function resume(m) { const go = () => { if (on && !run.on && save.at === m.id) run.start(m, save.stage); }; if (!m.model || !W.foes?.here || W.foes.here(m.model)) return go(); rest = 99; Promise.race([W.foes.ready(), new Promise(r => setTimeout(r, 6000))]).then(go, go); }
  S.begin = ({ fresh = false } = {}) => { on = true; if (fresh) S.reset(); const m = save.at && MISSIONS.find(q => q.id === save.at); if (m) resume(m); else if (!save.done.length) run.start(MISSIONS[0], 0); else { rest = 3; X.changed(); } };
  S.start = (id, stage = 0) => { const m = MISSIONS.find(q => q.id === id) ?? NIGHT.find(q => q.id === id) ?? PIECES.find(q => q.id === id); if (!m) return false; on = true; call = null; X.radio.hush(); run.start(m, stage); return true; };
  S.retry = () => run.retry(); S.leave = () => { if (!run.on) return; save.at = null; save.stage = 0; run.stop(); write(); rest = 14; X.changed(); };
  S.reset = () => { if (run.on) run.stop(); events.stop(); side.stop(); rig.clear(); for (const k in save) delete save[k]; Object.assign(save, empty()); S.saved = false; call = hint = null; rest = 0; side.reset(); logs.look(); rig.look(); write(); X.changed(); };
  // another page of saves in the same object, so that everything that reads X.save follows without knowing: free roam keeps its own. S.use() goes back to the night's.
  // Everything is put away first and nothing is written on the way, so the page that is left stays as it was; what was found out there is only reset once the new page is in
  S.use = (key = KEY) => {
    if (key === page) return save; S.stop(); events.stop(); side.stop(); page = key; wrote = ''; for (const k in save) delete save[k]; Object.assign(save, empty());
    try { const s = JSON.parse(localStorage.getItem(key)); if (s?.v === 1 && Array.isArray(s.done)) Object.assign(save, s); } catch {}
    wrote = JSON.stringify(save); S.cells = save.cells; S.saved = page === KEY && (!!save.at || save.done.length > 0); rest = 0; rig.clear(); side.reset(); logs.look(); rig.look(); X.changed(); return save;
  };
  // tools of the rig: earned during a night, all there when no night is being played (tests, a sandbox)
  S.has = id => !on || !TOOLS[id] || doneOf(TOOLS[id]) || !MISSIONS.some(m => m.id === TOOLS[id]);
  // which machines he has met tonight: the ward may send them by itself only after the story has
  S.met = kind => !on || save.met.includes(kind); X.meet = kind => { if (!save.met.includes(kind)) { save.met.push(kind); write(); } };
  S.buy = id => rig.buy(id); S.stop = () => { if (run.on) run.stop(); events.stop(); side.stop(); on = false; call = hint = null; X.radio.hush(); X.changed(); };
  W.on('start', () => { if (!window.__manual && !W.roam?.on) S.begin(); });
  Object.defineProperty(S, 'on', { get: () => on });
  S.update = dt => { X.radio.update(dt); X.things.update(dt); rig.update(dt); if (on) { run.late(); if (run.on) run.update(dt); else roam(dt); logs.update(dt); } X.cast.update(dt); flood.update(dt); relight.update(dt); };
  // drawn with the lit things, when main.js asks for it
  S.draw = vp => flood.draw(vp);
  rig.look(); logs.look(); X.changed(); return S;
}
