// Beyond: Cyberpunk. Boot and frame loop. Systems talk through W and never import each other.
import { createGL, loader } from './engine/gl.js';
import { createPost } from './engine/post.js';
import { createPace } from './engine/pace.js';
import { createWarm } from './engine/warm.js';
import { createInput } from './engine/input.js';
import { events } from './engine/events.js';
import { m4, v3, clamp } from './engine/math.js';
import { createLight } from './render/light.js';
import { createFigures } from './render/figures.js';
import { createCity } from './city/city.js';
import { createHero } from './hero/hero.js';
import { createCombat } from './combat/combat.js';
import { createAI } from './ai/ai.js';
import { createFx } from './fx/fx.js';
import { createSound } from './sound/sound.js';
import { createUI } from './ui/ui.js';
const canvas = document.getElementById('view'), W = { time: 0, dt: 0, frame: 0, slow: 1, freeze: 0, actors: [], state: 'title', settings: { scale: 0, quality: 'auto' }, cam: { p: [0, 3, 0], dir: [0, 0, 1], fov: 1.05, near: .12, far: 900, roll: 0, vp: m4.id(), inv: m4.id() }, stats: { fps: 60, ms: 16, scale: 1 } };
for (const n of ['heights', 'life', 'folk', 'foes', 'crews', 'suits', 'gear', 'skiff', 'motion', 'world', 'story', 'roam']) W[n] = { update() {} }; events(W);
// A part that breaks must not take the picture with it: it is told once, everything else goes on. In tests it throws as ever, so that nothing hides there
const told = W.faults = new Set(), fault = W.fault = (who, e) => { if (window.__manual) throw e; const k = who+e?.message; if (told.has(k) || told.size > 40) return; told.add(k); console.error(`${who} broke, the rest goes on:`, e); };
const move = (n, dt, real) => { try { W[n].update(dt, real); } catch (e) { fault(n, e); } }, show = (n, what, a, b, c) => { try { W[n][what]?.(a, b, c); } catch (e) { fault(n, e); } };
const paint = () => W.ui?.loading?.();      // gives the browser one frame, so that the loading screen can say what comes next
// The browser can take the graphics chip away (after sleep, or when its graphics process fails). Without a word that is a still picture for ever: so the game stops, says it and offers to start again
function gone(e) { e.preventDefault(); if (W.lost) return; W.lost = true; if (W.state === 'play') { W.state = 'pause'; W.emit('pause'); try { document.exitPointerLock(); } catch {} } W.ui?.fail?.(Object.assign(new Error('the browser took the graphics chip away from the game.'), { title: 'The picture was lost', hint: 'This can happen after the computer slept. What you have finished is saved.' })); }
async function boot() {
  const G = W.G = createGL(canvas); canvas.addEventListener('webglcontextlost', gone); const load = loader((a, b) => W.ui?.progress?.(a/b)); W.load = load; for (const l of ['city/ward', 'cast/cast']) load.ahead(`./assets/${l}.json`); W.warm = createWarm(G); W.post = createPost(G); W.pace = createPace(W, canvas);
  W.input = createInput(canvas, { onClick: () => W.emit('click'), playing: () => W.state === 'play', onLock: l => W.emit('lock', l) }); W.ui = createUI(W); W.light = createLight(W);
  await paint(); W.figures = await createFigures(W, load); await paint(); W.city = await createCity(W, load); await paint(); W.fx = await createFx(W, load); await paint(); W.sound = await createSound(W, load); W.combat = createCombat(W); W.hero = createHero(W); W.ai = createAI(W); await extras(load); W.unused = load.drop(); 
  if (!window.__manual) { await W.warm.run(paint); await W.pace.start(() => { if (!W.frame) step(1/60); render(); }, paint); } W.warm.done = true;      // every program is tried, and the first picture already has the size this machine can carry
  W.ready = true; W.emit('ready');
  if (!window.__manual) requestAnimationFrame(tick);
}
// systems the game can run without: one that fails to load or start is left out, and says so
async function extras(load) {
  const parts = { heights: import('./heights/heights.js'), life: import('./life/life.js'), folk: import('./folk/folk.js'), foes: import('./foes/foes.js'), crews: import('./crews/crews.js'), suits: import('./suits/suits.js'), gear: import('./gear/gear.js'), skiff: import('./skiff/skiff.js'), motion: import('./motion/motion.js'), world: import('./world/world.js'), story: import('./story/story.js'), roam: import('./roam/roam.js') }; for (const n in parts) parts[n].catch(() => {}); 
  for (const n in parts) { await paint(); try { W[n] = await (await parts[n])['create'+n[0].toUpperCase()+n.slice(1)](W, load); } catch (e) { console.warn(`${n} is not running: ${e.message}`); } }
}
// one simulation step. hit-stop sets W.freeze (seconds), slow motion sets W.slow (1 = normal). left: how many steps of this picture are still to come; W.last says that this one is drawn
export function step(real, left = 0) {
  W.last = !left; W.input.update(real, left); if (W.freeze > 0) W.freeze -= real; const dt = W.dt = W.state === 'play' ? real*W.slow*(W.freeze > 0 ? .02 : 1) : 0; W.time += W.state === 'pause' ? 0 : dt || real*.5; W.frame++;
  move('city', dt); if (dt) for (let i = 0; i < ORDER.length; i++) move(ORDER[i], dt); move('roam', dt, real); move('fx', W.state === 'pause' ? 0 : dt || real*.5); move('light', dt); show('hero', 'camera', real); move('sound', real); shown += real; if (left) return;
  W.input.whole = true; try { W.ui.update(shown); } catch (e) { fault('ui', e); } finally { W.input.whole = false; shown = 0; }      // the interface runs once a picture, just before it is drawn. It hears a press from any of the steps
}
let shown = 0;
const ORDER = ['heights', 'life', 'folk', 'ai', 'foes', 'crews', 'hero', 'suits', 'gear', 'skiff', 'combat', 'motion', 'world', 'story'], SOLID = ['heights', 'life', 'folk'], LIT = ['foes', 'crews', 'suits', 'gear', 'skiff', 'world', 'story', 'roam'], GLOW = [...SOLID, ...LIT];
export function render() {
  W.pace.size(); if (W.ui?.room?.on) { try { W.ui.room.draw(); } catch (e) { W.ui.room.on = false; fault('room', e); } return; }      // the menu's own small room in place of the city, see ui. If it breaks, the city is back
  const c = W.cam, f = v3.norm(c.dir); let up = [0, 1, 0]; if (c.roll) { const r = v3.norm(v3.cross(f, up)), u = v3.cross(r, f); up = v3.add(v3.mul(u, Math.cos(c.roll)), v3.mul(r, Math.sin(c.roll))); }
  const view = m4.view(c.p, f, up); m4.mul(m4.perspective(c.fov, canvas.width/canvas.height, c.near, c.far), view, c.vp); c.inv = m4.inv(c.vp); const right = [view[0], view[4], view[8]], top = [view[1], view[5], view[9]];
  // whoever has something to send to the graphics chip does it in prepare(cam), before the picture is begun: in the middle of it the chip has to put the picture down and pick it up again
  for (const n of GLOW) show(n, 'prepare', c); show('figures', 'prepare', c); show('city', 'prepare', c); W.post.begin(); show('city', 'draw', c.vp, c); for (const n of SOLID) show(n, 'draw', c.vp, right, top); show('figures', 'draw', c.vp, W.actors); for (const n of LIT) show(n, 'draw', c.vp, right, top); for (const n of GLOW) show(n, 'glow', c.vp, right, top); show('fx', 'draw', c.vp, right, top); W.post.resolve(); show('city', 'after', c); show('fx', 'after', c); W.post.finish({ time: W.time, exposure: W.cam.exposure ?? 1.5, bloom: .13, vignette: .42, saturation: 1.08, ...W.grade });
}
let acc = 16; const seen = new Set(); function tick(t) { requestAnimationFrame(tick); if (W.lost) return move('sound', 1/60); try { frame(t); } catch (e) { if (!seen.has(e.message)) { seen.add(e.message); console.error(e); } } }
// The game always moves in steps of 1/60 s, up to four of them for one picture; below 15 pictures a second it slows down rather than taking longer steps.
// Screens keep a steady beat, so the time since the last picture is taken as whole steps: 16 or 17 ms are one, 33 ms are two, and the newest state is what is drawn. Screens with 120 pictures a second and more get every second or fourth.
// Only a screen whose beat does not fit 1/60 (75, 90, 144) gets steps of its own length, a little shorter: one for each picture, always the same, so nothing has to be guessed between two of them.
const STEP = 1/60, MOST = 4, clock = { t: 0, beat: STEP, steps: 1, dt: STEP };
export function beat(t) {
  const gap = (t-clock.t)/1000; if (gap < STEP*.58) return 0;      // too early: this picture shows nothing new
  clock.t = t; if (gap < STEP*1.5) clock.beat += (gap-clock.beat)*(Math.abs(gap-clock.beat) < .0025 ? .06 : .3); let n = 1, dt = clock.beat;
  if (gap >= STEP*1.5) { n = Math.min(MOST, Math.round(gap/STEP)); dt = STEP; } else if (dt > STEP*.93) dt = STEP; clock.steps = n; clock.dt = dt; W.stats.beat = clock.beat > STEP*.93 ? STEP : clock.beat; return gap;
}
function frame(t) {
  const real = beat(t); if (!real) return; const t0 = performance.now(), n = clock.steps; for (let i = n; i--;) step(clock.dt, i); const t1 = performance.now(); render();
  acc += (Math.min(1, real)*1000-acc)*(real > .05 ? .2 : .05); const s = W.stats; s.fps = 1000/acc; s.steps = n; s.step = (t1-t0)/n; s.ms = performance.now()-t0; W.pace.frame(real, W.stats.ms);
}
window.game = { W, step, render, frame, beat, clock, run(n, dt = 1/60) { for (let i = 0; i < n; i++) step(dt); render(); }, press: a => W.input.virtual.add(a), release: a => W.input.virtual.delete(a), tap(a) { W.input.virtual.add(a); step(1/60); W.input.virtual.delete(a); step(1/60); }, move(x, z) { W.input.virtualMove = x === null ? null : [x, z]; } };
boot().catch(e => { console.error(e); W.ui?.fail ? W.ui.fail(e) : document.body.append(Object.assign(document.createElement('p'), { textContent: e.message, style: 'position:fixed;inset:auto 24px 24px;color:#fff' })); });
