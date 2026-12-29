// The interface. createUI(W) -> { progress(0..1), loading(), fail(error), update(dt), camera(dt), prompt(action, text, p), focus }
// It owns the change between title, play, pause and dead, asks for the pointer, and speaks for Teo. Settings it writes for others: see settings.js.
//   camera(dt)      a slow look over the ward on the title. The hero's camera may call it first and stop if it returns true.
//   boss({ name, hp, phases, phase, marks, open })  the line at the top for a boss, every frame of the fight. See hud.js.
//   prompt(a, t, p) "press this to do that" at a place in the world. Call it on every frame it applies; it leaves on its own.
// Free roam (W.roam) is the second way to play: its own entry on the title, the radar at its large size, what he is dealing with (deal.js), and the city panel (dials.js).
// Death: somebody emits `died`. The light closes while the hero falls, Teo speaks in the dark, and it opens on `respawn`. If nobody answers with one, we do.
import { CSS, FONT } from './style.js';
import { createSettings } from './settings.js';
import { createKeys } from './keys.js';
import { createHud } from './hud.js';
import { createFront } from './front.js';
import { createHints } from './hints.js';
import { createRadio } from './lines.js';
import { createWords } from './words.js';
import { createCards } from './cards.js';
import { createPick } from './pick.js';
import { createRadar } from './radar.js';
import { createDeal } from './deal.js';
import { createDials } from './dials.js';
import { createSpeed } from './speed.js';
import { clamp, smooth } from '../engine/math.js';
const CLOSE = 1.05, LAST = 4.2, OPEN = .8;      // seconds: closing, the longest it may stay dark, opening

export function createUI(W) {
  const root = document.getElementById('ui') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ui' })), test = !!window.__manual;
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }), Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONT }));
  if (test) root.classList.add('cut');                                                                         // pictures taken by tests never catch a half-finished fade
  let subs = null;
  const store = createSettings(W, () => { root.classList.toggle('still', W.settings.reduceMotion); if (subs) subs.dataset.size = W.settings.subtitles; }), keys = createKeys(W), speed = createSpeed(W, root, store);
  const hud = createHud(W, root, keys), shut = Object.assign(document.createElement('div'), { className: 'shut', innerHTML: '<div class="l"></div><div class="r"></div><i></i>' }); root.append(shut); const words = createWords(W, root); subs = words.el; subs.dataset.size = W.settings.subtitles;
  const cards = createCards(W, hud.box), pick = createPick(W, hud.box), radar = createRadar(W, hud.box), deal = createDeal(W, hud.box); const hints = createHints(W, hud, keys, store), radio = createRadio(W); let was = 'title', begun = false, ready = false, over = 0, tries = 0, tryT = 0, note = 0, leaveSoon = false, sawDown = 0;

  W.on('say', d => { if (d?.text) words.say(d.who, d.text, d.secs); }); W.on('objective', d => hud.objective(d));

  // ---- the pointer. A browser may refuse it for a second after Escape, so ask a few times, then say how to get it
  const take = () => { if (W.input.locked || W.input.pad) return; tries = 6; tryT = 0; };
  const reach = dt => { if (!tries) return; if (W.input.locked) { tries = 0; return; } if ((tryT -= dt) > 0) return; tryT = .35; W.input.lock(); if (--tries === 0 && !W.input.refused) note = 5; };
  // the city panel wants the pointer free and the game going on. Closing it takes the pointer back
  const dials = createDials(W, root, { opened() { tries = 0; words.hush?.(); hud.box.classList.add('away'); hints.stop(); give(); }, closed(quiet) { hud.box.classList.remove('away'); if (!quiet && W.state === 'play') take(); } });
  // L opens the loadout from play. It is also the parry of somebody who plays on keys alone (J, K), so for them, and in a fight, it stays that
  let onKeys = false, asked = false, since = 9; addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyJ' || e.code === 'KeyK') onKeys = onKeys || W.state === 'play'; else if (e.code === 'KeyL' && W.state === 'play' && !onKeys && !over && !dials.on && since > 4) { asked = true; e.preventDefault(); e.stopImmediatePropagation(); } }, true);      // decided when the key arrives, before the game hears it: otherwise a parry would begin under the page, and nobody may change his style in the middle of one
  const unnote = () => { if (note) hud.hint(''); note = 0; }; W.on('click', () => { if (W.state === 'play') { if (dials.on) return dials.shut(); unnote(); W.input.lock(); } });
  // A browser may grant the pointer late, when a page or the city panel is open already: then it goes back at once, or no click would reach the page.
  // gave: we let go of it ourselves. The news of that comes a moment later and must not be taken for an Escape
  let had = false, gave = false; const give = () => { if (!document.pointerLockElement) return; gave = true; try { document.exitPointerLock(); } catch {} };
  W.on('lock', on => {
    if (on) { had = true; tries = 0; unnote(); if (dials.on || (W.state !== 'play' && W.state !== 'dead')) give(); return; }
    const ours = gave; gave = false; if (!had) return; had = false; if (dials.on) return;
    if (W.state === 'play') ours ? take() : pause(); else if (W.state === 'dead') leaveSoon = true; });
  const away = () => { if (!test && W.state === 'play') pause(); }; addEventListener('blur', away); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });

  // ---- title, play, pause
  // The story hears `start` the first time it is chosen, and free roam never sends it
  function go(how) { const again = W.state === 'pause', roam = again ? !!W.roam?.on : how === 'roam' && !!W.roam?.start, first = !again && !roam && !begun; if (!again) { wake = .001; shutters(1, 1); if (roam) { W.roam.start(); W.sound?.wake?.(); } } if (!roam) begun = true; W.state = 'play'; W.input.enabled = true; if (how !== 'city') { take(); reach(1); } W.emit(first ? 'start' : 'resume'); if (first) radio.moment('start'); if (again) hud.recall(4); follow(); }
  function pause() { if (W.state !== 'play') return; dials.shut(true); if (over) { leaveSoon = true; return; } W.state = 'pause'; tries = 0; speed.arm(); W.emit('pause'); cards.paused(); give(); follow(); }
  function leave() { W.state = 'title'; dials.shut(true); if (W.roam?.on) W.roam.stop?.(); radar.clear(); deal.clear(); words.hush(); hints.stop(); hud.clear(); cards.clear(); pick.clear(); follow(); }
  let sample = 0; const front = createFront(W, root, keys, store, { speed, go, leave, city() { go('city'); dials.open(); }, recall: () => hud.recall(9), closed: () => { sample = 0; }, changed: k => { if (k === 'subtitles') sample = 4; } });
  speed.changed = () => { if (front.panel === 'settings') front.show(); }; W.on('ready', () => { ready = true; if (W.state === 'title') front.set('title', { begun }); });
  // somebody else may change W.state (a test, a scene): the screen follows whatever it says
  function follow() { const s = W.state; if (s === was && (front.mode !== 'load' || !ready)) return; if (s === 'title') { over = wake = 0; shutters(0); } was = s; if (s === 'play') { front.set('off'); W.input.enabled = true; } else if (s === 'pause') { if (wake) { wake = 0; shutters(0); } W.input.enabled = false; front.set('pause', { note: hud.goal, begun }); } else if (s === 'title') { W.input.enabled = true; dials.shut(true); front.set('title', { begun }); } else if (s === 'dead') { front.set('off'); if (!over) fall(); } }

  // ---- when he falls: the light closes to a line, Teo says one thing, and he is back
  const [L, R, slit] = shut.children; let back = 0, wake = 0, shown = '';
  function shutters(k, beam = 0) { const key = k+'/'+beam; if (key === shown) return; shown = key; shut.style.visibility = k > 0 ? 'visible' : 'hidden'; if (W.settings.reduceMotion) { L.style.transform = R.style.transform = 'none'; shut.style.opacity = k; slit.style.opacity = 0; return; } shut.style.opacity = 1; L.style.transform = `translateX(${((k-1)*101).toFixed(2)}%)`; R.style.transform = `translateX(${((1-k)*101).toFixed(2)}%)`; slit.style.opacity = beam.toFixed(2); slit.style.transform = `scaleY(${clamp(beam).toFixed(3)})`; }
  function fall() { if (over) return; over = .001; back = 0; words.hush(); hints.stop(); cards.clear(); radio.forget(); }
  W.on('died', () => { dials.shut(true); fall(); }); W.on('respawn', () => { if (over && !back) back = over; });
  // the title gives way to the dark, and the light opens on him
  function waking(dt) { if (!wake || over) return; wake += dt; const k = 1-smooth(.4, 1.35, wake); shutters(k, 1-smooth(.35, .8, wake)); if (k <= 0) wake = 0; }
  function dying(dt) { if (!over) return; wake = 0; const t0 = over; over += dt;
    if (!back && over < CLOSE) return shutters(smooth(0, CLOSE, over)**1.4, smooth(.55, 1, over/CLOSE));
    if (t0 < CLOSE && over >= CLOSE) { if (W.state === 'play' && !back) { W.state = 'dead'; follow(); } hud.clear(); const text = radio.returned(); W.emit('say', { who: 'Teo', text, secs: 1.6+text.length*.05 }); }
    if (!back && over < LAST) return shutters(1, 1-smooth(CLOSE+.25, CLOSE+1.1, over));
    if (!back) { const H = W.hero; if (H.respawn) H.respawn(); else W.emit('respawn', { p: H.p }); if ((H.hp ?? 1) <= 0) H.hp = H.maxHp || 100; back = over; }
    if (W.state === 'dead') { W.state = 'play'; follow(); } const k = 1-smooth(back, back+OPEN, over); shutters(k); if (k <= 0) { over = 0; shutters(0); if (leaveSoon) { leaveSoon = false; pause(); } } }

  // ---- what the next press would do, shown on the one it would be done to. The words stop once they are known
  const DO = { hush_back: 'Put to sleep', hush_drop: 'Drop on them', hush_hoist: 'Lift them away', pin: 'Pin them down', counter: 'Turn it on them' }, told = {}, spot = [0, 0, 0]; let kind = '';
  const said = { a: '', t: '', d: '', html: '' }, words2 = (a, t) => { const d = keys.device(); if (a !== said.a || t !== said.t || d !== said.d) { said.a = a; said.t = t; said.d = d; said.html = t ? `${keys.glyph(a, d)} ${t}` : keys.glyph(a, d); } return said.html; };
  function ask() { const q = W.combat?.prompt, a = q?.actor; if (!a || !DO[q.kind]) { kind = ''; return; } if (q.kind !== kind) { kind = q.kind; told[kind] = (told[kind] ?? 0)+1; } spot[0] = a.p[0]; spot[1] = a.p[1]+(a.h ?? 1.7)*(kind === 'pin' ? .45 : 1)+.42; spot[2] = a.p[2]; hud.ask(words2('strike', told[kind] > 5 ? '' : DO[kind]), spot, 1, a); }

  // ---- while a menu is up the words wait under it. Changing their size shows a line at that size
  const demo = Object.assign(document.createElement('div'), { className: 'subs demo', innerHTML: '<p><span><b>Teo</b>About this big. Can you read me from there?</span></p>' }); demo.setAttribute('aria-hidden', 'true'); root.append(demo); let muted = false, demoing = true, picking = false;
  function showSample(dt) { sample = Math.max(0, sample-dt); const m = front.mode !== 'off', d = sample > 0 && m; if (m !== muted) { muted = m; subs.classList.toggle('mute', muted || pick.on); } if (d) demo.dataset.size = W.settings.subtitles; if (d !== demoing) demo.style.display = (demoing = d) ? '' : 'none'; }

  // ---- the title camera: a slow turn between rooftops, looking across the ward
  let turn = 0, eye = null; const camera = (cam, secs) => { const dt = typeof cam === 'number' ? cam : secs ?? 1/60; if (W.state !== 'title' || !ready) { eye = null; return false; } const C = W.city, c = W.cam; if (!eye) eye = overlook(C); turn += dt*(W.settings.reduceMotion ? 0 : .012); const a = eye.yaw+Math.sin(turn)*.42, p = -.10+Math.sin(turn*.7)*.03; c.p = [eye.p[0]+Math.sin(turn*.6)*2.2, eye.p[1]+Math.sin(turn*.9)*.5, eye.p[2]+Math.cos(turn*.6)*2.2]; c.dir = [Math.sin(a)*Math.cos(p), Math.sin(p), Math.cos(a)*Math.cos(p)]; c.fov = .92; c.roll = 0; return true; };
  // the city may name the best view, W.city.points.overlook {p, yaw}. If not: the high place with the most open air and the most lamps in sight
  function overlook(C) { if (C.points?.overlook) return C.points.overlook; let best = null, top = -1; const spots = C.points?.perches ?? [], every = Math.max(1, Math.ceil(spots.length/36)), fan = [-.55, -.3, -.1, .1, .3, .55], shown = C.lamps.filter((l, i) => l.kind !== 'window' && i%3 === 0);
    for (let i = 0; i < spots.length; i += every) { const q = spots[i].p ?? spots[i], p = [q[0], q[1]+3.4, q[2]]; if (q[1] < 8 || q[1] > 48 || C.solid.ray(p, [0, 1, 0], 12)) continue; for (let k = 0; k < 10; k++) { const yaw = k/10*Math.PI*2; let s = 0; for (const f of fan) { const hit = C.solid.ray(p, [Math.sin(yaw+f)*.995, -.0998, Math.cos(yaw+f)*.995], 130), far = hit ? hit.t : 130; s += far < 14 ? -90 : far; } if (s < 160) continue;
      for (const l of shown) { const dx = l.p[0]-p[0], dy = l.p[1]-p[1], dz = l.p[2]-p[2], d = Math.hypot(dx, dy, dz); if (d < 12 || d > 120) continue; if ((dx*Math.sin(yaw)+dz*Math.cos(yaw))/d > .8 && C.solid.clear(p, [l.p[0]-dx/d*.8, l.p[1]-dy/d*.8, l.p[2]-dz/d*.8])) s += 900/(d+20); } if (s > top) { top = s; best = { p, yaw: yaw+.12 }; } } }
    return best ?? { p: [C.spawn.p[0], C.spawn.p[1]+16, C.spawn.p[2]], yaw: C.spawn.yaw }; }

  return { camera, front, room: front.room, hud, speed, radar, dials, hints, keys, store, words, progress: p => front.progress(p), loading: () => front.loading(), fail: e => front.fail(e),
    boss: d => hud.boss(d),
    prompt(action, text, p) { if (action === 'use' && W.hero) W.hero.useNear = .2;      // beside something he can use he does not go off to perch on an edge: hero/move.js counts it down
      hud.ask(words2(action, text), p); },
    update(dt) { run(dt); speed.done(); } };
  function run(dt) {
      follow(); front.pad(dt); front.loadout_.update(); reach(dt); if (dials.on) { if (W.input.any('pause') || W.input.any('city')) dials.shut(); } else if (W.input.any('pause')) { if (W.state === 'play') pause(); else if (W.state === 'pause') front.panel ? front.close() : go(); }
      else if (W.input.any('map') && (W.state === 'play' || W.state === 'pause') && !over) { pause(); front.night(); }
      if (hud.fighting) since = 0; else since += dt; if (asked) { asked = false; if (W.state === 'play') { pause(); front.loadout(true); } }
      waking(dt); dying(dt); const playing = W.state === 'play' && !(over && !back); if (front.mode === 'off') words.update(dt); showSample(dt);
      pick.update(dt, playing && !over); if (picking !== pick.on) { picking = pick.on; subs.classList.toggle('mute', muted || picking); hud.box.classList.toggle('picking', picking); } if (playing && !over && !dials.on) { if (W.roam?.on && W.input.hit('city')) { if (dials.open()) W.emit('dials'); } else if (W.input.hit('range')) { radar.range(); W.emit('range'); } } hud.update(dt, playing || (over && over < CLOSE)); if (!playing) return; if (dials.on) dials.update(dt, hud.fighting || !W.hero.grounded || !!W.skiff?.on); radar.update(dt, !over && !dials.on && !cards.reading && !hud.titled, hud.fighting); deal.update(dt, !!over || hud.titled); ask();
      cards.update(dt, hud.fighting); hud.titled = cards.titled; radio.update(dt, hud.fighting); if (cards.titled || cards.reading) { if (hints.now) hints.stop(); unnote(); } else if (note > 0) { note -= dt; hud.hint(note > 0 && !W.input.locked && !hud.fighting ? 'Click to steer with the pointer' : ''); } else if (!dials.on) hints.update(dt, pick.on || words.busy || !!W.story?.X?.radio?.busy);
      const H = W.hero; sawDown = (H.hp ?? 1) <= 0 && !over ? sawDown+dt : 0; if (sawDown > 1.2) W.emit('died');                // nobody called it, so we do
    }
}
