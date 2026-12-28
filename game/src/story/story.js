// The night's story. createStory(W) after combat; update(dt) after combat, only while playing.
//   run.js plays a mission, cast.js directs people, radio.js keeps lines in order, missions/*.js are the missions,
//   events.js what happens by itself while he roams, logs.js the old rescue log, rig.js the six changes to the rig.
// For the interface, all on W.story and safe to read every frame:
//   list [{id,n,name,line,place,p,state}]  now {id,name,stage,stages,goal}|null  marks [{id,kind,p,name}]  cells  upgrades [{id,name,line,cost,have,can}]
//   logs [{id,n,title,when,text,have,near}]  has(tool) true once earned  met(machine)  buy(id) retry() leave() start(id) reset() saved
// Event 'story' {kind}: open {name,line}  done {name,line,cells}  fail {text}  cells {n,total}  log {entry}  upgrade {entry}  gear {id}  call {name,p}
// With window.__manual (tests) nothing starts by itself: call W.story.begin() for the night from its start, or W.story.start(id, stage).
import { createCast } from './cast.js';
import { createRadio } from './radio.js';
import { createRun } from './run.js';
import { createRigWork } from './rig.js';
import { createLogs } from './logs.js';
import { createEvents } from './events.js';
import { createThings } from './things.js';
import { MISSIONS as NIGHT, TOOLS } from './missions.js';
const KEY = 'beyond-halflight-story', flat = (a, b) => Math.hypot(a[0]-b[0], a[2]-b[2]);
export function createStory(W) {
  // a mission that needs a machine the ward does not have is left out; one that is still being built only shows itself to its own test
  const MISSIONS = NIGHT.filter(m => (!m.needs || m.needs(W)) && (!m.wip || window.__wip || globalThis.process?.env?.WIP));
  const H = W.hero, X = { W }, empty = () => ({ v: 1, done: [], at: null, stage: 0, cells: 0, rig: [], logs: [], met: [], seen: 0 }); let save = empty(), on = false, call = null, rest = 0, wrote = '';
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1 && Array.isArray(s.done)) save = { ...empty(), ...s }; } catch {}
  X.save = save; X.missions = MISSIONS; const write = () => { const t = JSON.stringify(save); if (t === wrote) return; wrote = t; try { localStorage.setItem(KEY, t); } catch {} };
  const S = { list: MISSIONS.map((m, i) => ({ id: m.id, n: i+1, name: m.name, line: m.line, place: m.place, p: m.p, state: 'locked' })), now: null, marks: [], logs: [], upgrades: [], cells: 0, saved: save.done.length > 0 || !!save.at, X };
  X.S = S; X.tell = (kind, d) => W.emit('story', { kind, ...d }); X.write = write;
  X.radio = createRadio(W); X.cast = createCast(W, X); X.things = createThings(W, X); const run = X.run = createRun(W, X), rig = X.rig = createRigWork(W, X), logs = X.logs = createLogs(W, X), events = X.events = createEvents(W, X);

  const doneOf = id => save.done.includes(id), nextUp = () => MISSIONS.find(m => !doneOf(m.id)) ?? null;
  const goalMark = { id: 'goal', kind: 'goal', p: null, name: '' }, callMark = { id: 'call', kind: 'call', p: null, name: '' };
  X.changed = () => { const r = run.on; S.now = r ? { id: r.id, name: r.name, stage: run.stage, stages: r.stages.length, goal: run.goal?.text ?? '' } : null; S.cells = save.cells; const up = nextUp(); S.list.forEach((l, i) => { l.state = r?.id === l.id ? 'on' : doneOf(l.id) ? 'done' : up?.id === l.id ? 'open' : 'locked'; }); S.marks.length = 0; if (run.goal?.p) { goalMark.p = run.goal.p; goalMark.name = run.goal.text; S.marks.push(goalMark); } if (call && !r) { callMark.p = call.p; callMark.name = call.name; S.marks.push(callMark); } events.marks(S.marks); logs.marks(S.marks); };
  X.pay = (n, why) => { save.cells += n; S.cells = save.cells; X.tell('cells', { n, total: save.cells, why }); rig.look(); write(); };
  X.opened = m => { save.at = m.id; save.stage = run.stage; call = null; events.stop(); write(); if (run.stage === 0) X.tell('open', { name: m.name, line: m.line }); };
  X.kept = (m, stage) => { save.at = m.id; save.stage = stage; write(); };
  X.finished = m => { const first = !doneOf(m.id); if (first) save.done.push(m.id); save.at = null; save.stage = 0; S.saved = true; write(); X.tell('done', { name: m.name, line: m.end ?? '', cells: first ? m.cells ?? 2 : 1 }); X.pay(first ? m.cells ?? 2 : 1, m.name); if (first) for (const id in TOOLS) if (TOOLS[id] === m.id) X.tell('gear', { id }); if (m.after) X.radio.say(m.after, { after: 1.2 }); rest = first ? m.rest ?? 9 : 6; X.changed(); };

  // ---- between missions: Teo calls, the place is marked, he goes when he likes
  function ring() { const m = nextUp(); if (!m) { rest = 1e9; return; } call = m; if (m.call && save.seen < MISSIONS.indexOf(m)+1) { X.radio.say(m.call); save.seen = MISSIONS.indexOf(m)+1; write(); } W.emit('objective', { text: m.go ?? m.place, state: 'start', p: m.p, id: 'call' }); X.tell('call', { name: m.name, p: m.p }); X.changed(); }
  let away = 0;
  function roam(dt) {
    if (call) { const d = Math.hypot(call.p[0]-H.p[0], (call.p[1]-H.p[1])*.7, call.p[2]-H.p[2]); if (d < (call.r ?? 14) && H.hp > 0 && !events.on && !W.world?.busy && W.folk?.busy !== 'talk' && W.ai.eyes.k < .99) { run.start(call, 0, false); return; } away += dt; if (away > 75 && d > 60 && !events.on) { away = 0; W.ui?.hud?.recall?.(8); } }
    else if (!X.radio.busy && !events.on && (rest -= dt) < 0) { away = 0; ring(); }
    events.update(dt, call);
  }
  // a saved night goes on in the middle of a mission. Its machine may still be on the way, and nobody should fight something that cannot be seen: he waits for it, six seconds at most
  function resume(m) { const go = () => { if (on && !run.on && save.at === m.id) run.start(m, save.stage); }; if (!m.model || !W.foes?.here || W.foes.here(m.model)) return go(); rest = 99; Promise.race([W.foes.ready(), new Promise(r => setTimeout(r, 6000))]).then(go, go); }
  S.begin = ({ fresh = false } = {}) => { on = true; if (fresh) S.reset(); const m = save.at && MISSIONS.find(q => q.id === save.at); if (m) resume(m); else if (!save.done.length) run.start(MISSIONS[0], 0); else { rest = 3; X.changed(); } };
  S.start = (id, stage = 0) => { const m = MISSIONS.find(q => q.id === id) ?? NIGHT.find(q => q.id === id); if (!m) return false; on = true; call = null; X.radio.hush(); run.start(m, stage); return true; };
  S.retry = () => run.retry(); S.leave = () => { if (!run.on) return; save.at = null; save.stage = 0; run.stop(); write(); rest = 14; X.changed(); };
  S.reset = () => { if (run.on) run.stop(); events.stop(); rig.clear(); for (const k in save) delete save[k]; Object.assign(save, empty()); S.saved = false; call = null; rest = 0; logs.look(); rig.look(); write(); X.changed(); };
  // tools of the rig: earned during a night, all there when no night is being played (tests, a sandbox)
  S.has = id => !on || !TOOLS[id] || doneOf(TOOLS[id]) || !MISSIONS.some(m => m.id === TOOLS[id]);
  // which machines he has met tonight: the ward may send them by itself only after the story has
  S.met = kind => !on || save.met.includes(kind); X.meet = kind => { if (!save.met.includes(kind)) { save.met.push(kind); write(); } };
  S.buy = id => rig.buy(id); S.stop = () => { if (run.on) run.stop(); events.stop(); on = false; call = null; X.radio.hush(); X.changed(); };
  W.on('start', () => { if (!window.__manual) S.begin(); });
  Object.defineProperty(S, 'on', { get: () => on });
  S.update = dt => { X.radio.update(dt); X.things.update(dt); rig.update(dt); if (on) { run.late(); if (run.on) run.update(dt); else roam(dt); logs.update(dt); } X.cast.update(dt); };
  rig.look(); logs.look(); X.changed(); return S;
}
