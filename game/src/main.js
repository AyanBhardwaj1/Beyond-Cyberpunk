// Beyond: Cyberpunk. Boot and frame loop. Systems talk through W and never import each other.
import { createGL, loader } from './engine/gl.js';
import { createPost } from './engine/post.js';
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
for (const n of ['heights', 'life', 'folk', 'foes', 'suits', 'gear', 'skiff', 'motion', 'world', 'story', 'roam']) W[n] = { update() {} }; events(W);
const paint = () => W.ui?.loading?.();      // gives the browser one frame, so that the loading screen can say what comes next
async function boot() {
  const G = W.G = createGL(canvas), load = loader((a, b) => W.ui?.progress?.(a/b)); W.load = load; for (const l of ['city/ward', 'cast/cast']) load.ahead(`./assets/${l}.json`); W.post = createPost(G);
  W.stats.scale = budget();      // start near the pixel budget, then adapt
  W.input = createInput(canvas, { onClick: () => W.emit('click'), playing: () => W.state === 'play', onLock: l => W.emit('lock', l) }); W.ui = createUI(W); W.light = createLight(W);
  await paint(); W.figures = await createFigures(W, load); await paint(); W.city = await createCity(W, load); await paint(); W.fx = await createFx(W, load); await paint(); W.sound = await createSound(W, load); W.combat = createCombat(W); W.hero = createHero(W); W.ai = createAI(W); await extras(load); W.unused = load.drop(); W.ready = true; W.emit('ready');
  if (!window.__manual) requestAnimationFrame(tick);
}
// systems the game can run without: one that fails to load or start is left out, and says so
async function extras(load) {
  const parts = { heights: import('./heights/heights.js'), life: import('./life/life.js'), folk: import('./folk/folk.js'), foes: import('./foes/foes.js'), suits: import('./suits/suits.js'), gear: import('./gear/gear.js'), skiff: import('./skiff/skiff.js'), motion: import('./motion/motion.js'), world: import('./world/world.js'), story: import('./story/story.js'), roam: import('./roam/roam.js') }; for (const n in parts) parts[n].catch(() => {}); 
  for (const n in parts) { await paint(); try { W[n] = await (await parts[n])['create'+n[0].toUpperCase()+n.slice(1)](W, load); } catch (e) { console.warn(`${n} is not running: ${e.message}`); } }
}
// the share of the screen's own pixels that makes about 0.9 million: start light, climb when there is time to spare
const PIXELS = .9e6, LEAST = .35e6, budget = () => { const d = Math.min(devicePixelRatio || 1, 2); return Math.min(1, Math.sqrt(PIXELS/(innerWidth*innerHeight*d*d))); };
export function size() { const q = W.stats.scale, d = Math.min(devicePixelRatio || 1, 2), w = Math.max(320, Math.round(innerWidth*d*q)), h = Math.max(180, Math.round(innerHeight*d*q)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; W.post.resize(w, h, 4); } }
// one simulation step. hit-stop sets W.freeze (seconds), slow motion sets W.slow (1 = normal)
export function step(real) {
  W.input.update(real); if (W.freeze > 0) W.freeze -= real; const dt = W.dt = W.state === 'play' ? real*W.slow*(W.freeze > 0 ? .02 : 1) : 0; W.time += W.state === 'pause' ? 0 : dt || real*.5; W.frame++;
  W.city.update(dt); if (dt) { W.heights.update(dt); W.life.update(dt); W.folk.update(dt); W.ai.update(dt); W.foes.update(dt); W.hero.update(dt); W.suits.update(dt); W.gear.update(dt); W.skiff.update(dt); W.combat.update(dt); W.motion.update(dt); W.world.update(dt); W.story.update(dt); } W.roam.update(dt, real); W.fx.update(W.state === 'pause' ? 0 : dt || real*.5); W.light.update(dt); W.hero.camera(real); W.sound.update(real); W.ui.update(real);
}
const SOLID = ['heights', 'life', 'folk'], LIT = ['foes', 'suits', 'gear', 'skiff', 'world', 'story', 'roam'], GLOW = [...SOLID, ...LIT];
export function render() {
  size(); const c = W.cam, f = v3.norm(c.dir); let up = [0, 1, 0]; if (c.roll) { const r = v3.norm(v3.cross(f, up)), u = v3.cross(r, f); up = v3.add(v3.mul(u, Math.cos(c.roll)), v3.mul(r, Math.sin(c.roll))); }
  const view = m4.view(c.p, f, up); m4.mul(m4.perspective(c.fov, canvas.width/canvas.height, c.near, c.far), view, c.vp); m4.inv(c.vp, c.inv = m4.inv(c.vp)); const right = [view[0], view[4], view[8]], top = [view[1], view[5], view[9]];
  W.city.prepare?.(c); W.post.begin(); W.city.draw(c.vp, c); for (const n of SOLID) W[n].draw?.(c.vp, right, top); W.figures.draw(c.vp, W.actors); for (const n of LIT) W[n].draw?.(c.vp, right, top); for (const n of GLOW) W[n].glow?.(c.vp, right, top); W.fx.draw(c.vp, right, top); W.post.resolve(); W.city.after?.(c); W.fx.after?.(c); W.post.finish({ time: W.time, exposure: W.cam.exposure ?? 1.5, bloom: .13, vignette: .42, saturation: 1.08, ...W.grade });
}
let last = 0, acc = 16, cost = 2; const seen = new Set(); function tick(t) { requestAnimationFrame(tick); try { frame(t); } catch (e) { if (!seen.has(e.message)) { seen.add(e.message); console.error(e); } } }
function frame(t) { const gap = t-last; last = t; const t0 = performance.now();
  // a late picture is made up for in several small steps, so that the game never runs in slow motion; fewer when the steps themselves are what takes long
  const all = clamp(gap/1000, .001, .134), k = Math.max(1, Math.min(4, Math.ceil(all/.0336), Math.floor(24/Math.max(cost, 1)))), real = Math.min(all/k, .05); for (let i = 0; i < k; i++) step(real); cost += ((performance.now()-t0)/k-cost)*.1; render(); acc += (Math.min(gap, 250)-acc)*.05; W.stats.fps = 1000/acc; W.stats.ms = performance.now()-t0; autoScale(gap, W.stats.ms); }
// Keep 60 pictures a second by trading sharpness. Too slow: straight to the size that fits, from the measured time, within half a second. Fast: climb only after ten steady seconds,
// and not again above a size that has just failed. Fewer, larger steps, because every step makes the buffers anew and that is felt
let n = 0, sum = 0, good = 0, rest = 0, roof = 9, wait = 60;
function autoScale(gap, script) {
  const s = W.stats, P = W.post, start = budget(); if (W.settings.scale) { s.scale = Math.max(.25, Math.min(1, start*W.settings.scale)); return; }
  if (gap > 1000 || document.hidden) { n = sum = 0; return; } if (rest > 0) { rest -= gap; return; }
  n++; sum += gap; if (sum < (n < 6 ? 900 : 420)) return; const ms = sum/n, took = sum; n = sum = 0; const least = Math.min(start, start*Math.sqrt(LEAST/PIXELS));
  if (ms > 19.5) { good = 0; if (s.scale > start) roof = s.scale*.96; const k = script > ms*.8 ? 1 : Math.sqrt(clamp(14.5/ms, .35, .93)), to = Math.max(least, s.scale*k); if (ms > 27 || to >= s.scale*.99) P?.save?.(.2); if (to < s.scale*.99) s.scale = to; rest = 260; wait = Math.min(600, wait*1.5); }
  else if (ms < 17.6 && script < 9) { good += took/1000; if (good > (s.scale < start*.99 ? 10 : wait)) { good = 0; const top = Math.min(1, roof, start*1.25), to = Math.min(top, s.scale*1.12); if (to > s.scale*1.02) { s.scale = to; rest = 260; } else P?.treat?.(); } }
  else good = Math.max(0, good-took/500);
}
window.game = { W, step, render, run(n, dt = 1/60) { for (let i = 0; i < n; i++) step(dt); render(); }, press: a => W.input.virtual.add(a), release: a => W.input.virtual.delete(a), tap(a) { W.input.virtual.add(a); step(1/60); W.input.virtual.delete(a); step(1/60); }, move(x, z) { W.input.virtualMove = x === null ? null : [x, z]; } };
boot().catch(e => { console.error(e); W.ui?.fail ? W.ui.fail(e) : document.body.append(Object.assign(document.createElement('p'), { textContent: e.message, style: 'position:fixed;inset:auto 24px 24px;color:#fff' })); });
