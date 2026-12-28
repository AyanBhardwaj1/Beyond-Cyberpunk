// How fast it really runs: the counter in the corner (F2, or in the settings) and the report the player can copy. Nothing leaves the page by itself.
//   beat(t)   once at the start of every picture the browser asks for. The time between two of them is the whole truth: main.js counts a frame as 50 ms at most, here 400 ms are 400 ms
//   done()    the end of ui.update, the last thing of a step. What is left of W.stats.ms after that was drawing. If main.js says W.stats.step (one step), .steps (how many in this frame) or .draw itself, those are used
//   arm()     counts the draws and triangles of the next picture, then takes itself out again
//   text()    the report      copy() -> true when it is on the clipboard
const PLAY = 7200, REST = 900, MINUTE = 60000;
const ring = n => ({ size: n, n: 0, at: 0, ms: new Float32Array(n), step: new Float32Array(n), draw: new Float32Array(n) }), put = (r, ms, step, draw) => { const i = r.at; r.ms[i] = ms; r.step[i] = step; r.draw[i] = draw; r.at = (i+1)%r.size; if (r.n < r.size) r.n++; };
// how many corners a draw call has, and how often it is repeated: mode, count, times
const CALLS = { drawArrays: a => [a[0], a[2], 1], drawElements: a => [a[0], a[1], 1], drawArraysInstanced: a => [a[0], a[2], a[3]], drawElementsInstanced: a => [a[0], a[1], a[4]], drawRangeElements: a => [a[0], a[3], 1] }, corners = ([mode, n, times]) => (mode === 4 ? n/3 : mode > 4 ? Math.max(0, n-2) : 0)*times;
const one = (v, n = 1) => (Number.isFinite(v) ? v : 0).toFixed(n);

export function createSpeed(W, root, store) {
  const el = Object.assign(document.createElement('p'), { className: 'speed' }), play = ring(PLAY), rest = ring(REST), proto = globalThis.WebGL2RenderingContext?.prototype, own = {}; el.setAttribute('aria-hidden', 'true'); root.append(el);
  let last = 0, began = 0, mark = 0, was = '', away = false, shown = false, sum = 0, worst = 0, n = 0, steps = 0, draws = 0, counting = 0, calls = 0, tris = 0, counted = null;
  const S = {
    beat(t) { const ms = t-last, now = performance.now(); last = t; if (counting) count();
      if (away) away = document.hidden; else if (ms > 0 && ms < 5000 && W.ready) { const s = W.stats, step = s.step !== undefined ? s.step*(s.steps ?? 1) : Math.max(0, mark-began), draw = s.draw ?? Math.max(0, (s.ms ?? 0)-step); put(was === 'play' || was === 'dead' ? play : rest, ms, step, draw); if (W.settings.showFps) live(ms, step, draw); }
      began = now; was = W.state; if (shown !== !!W.settings.showFps) { shown = !shown; sum = worst = n = steps = draws = 0; el.textContent = shown ? '...' : ''; el.classList.toggle('on', shown); } },
    done() { mark = performance.now(); },
    arm() { if (!proto || counting) return; counting = 4; calls = tris = 0; for (const k in CALLS) { const f = own[k] = proto[k], of = CALLS[k]; proto[k] = function (...a) { calls++; tris += corners(of(a)); return f.apply(this, a); }; } },
    text, copy, get counted() { return counted; }, play, rest };
  function count() { if (!calls && --counting) return; counting = 0; for (const k in own) proto[k] = own[k]; if (calls) counted = { draws: calls, tris: Math.round(tris) }; }
  // twice a second: the average since the last time, and the longest of them
  function live(ms, step, draw) { sum += ms; n++; steps += step; draws += draw; if (ms > worst) worst = ms; if (sum < 500) return; el.textContent = `${Math.round(1000*n/sum)} fps, ${one(sum/n)} ms, worst ${Math.round(worst)}, script ${one(steps/n)} + ${one(draws/n)}, ${Math.round((W.stats.scale ?? 1)*100)}% size`; sum = worst = n = steps = draws = 0; }
  addEventListener('keydown', e => { if (e.code !== 'F2') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { store.set('showFps', !W.settings.showFps); S.changed?.(); } }, true);
  document.addEventListener('visibilitychange', () => { away = true; });

  // the last minute of one ring
  function minute(r) { const ms = [], a = { step: 0, draw: 0, stepMost: 0, drawMost: 0, secs: 0 }; let all = 0; for (let i = 0; i < r.n && all < MINUTE; i++) { const j = (r.at-1-i+r.size)%r.size; all += r.ms[j]; ms.push(r.ms[j]); a.step += r.step[j]; a.draw += r.draw[j]; a.stepMost = Math.max(a.stepMost, r.step[j]); a.drawMost = Math.max(a.drawMost, r.draw[j]); }
    const k = ms.length; if (!k) return null; ms.sort((x, y) => x-y); const over = t => Math.round(ms.filter(v => v > t).length/k*100); return { ...a, n: k, secs: all/1000, avg: all/k, mid: ms[k >> 1], most95: ms[Math.min(k-1, Math.floor(k*.95))], worst: ms[k-1], over20: over(20), over50: over(50), step: a.step/k, draw: a.draw/k }; }
  function lines(name, m) { return m ? [`${name}, last ${Math.round(m.secs)} s: ${m.n} frames, ${one(m.n/m.secs)} fps`, `  frame: average ${one(m.avg)} ms, middle ${one(m.mid)}, 95 of 100 under ${one(m.most95)}, worst ${one(m.worst)}`, `  over 20 ms: ${m.over20}% of frames. over 50 ms: ${m.over50}%`, `  script: step ${one(m.step, 2)} ms, drawing ${one(m.draw, 2)} ms. worst: ${one(m.stepMost)} and ${one(m.drawMost)}`, `  rest of the frame, graphics chip or waiting for the screen: ${one(Math.max(0, m.avg-m.step-m.draw))} ms`] : [`${name}: nothing measured yet`]; }
  const chip = () => { try { const gl = W.G.gl, x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'not given by the browser'); } catch { return 'not given by the browser'; } };
  // what the part that sets the picture size says about itself (W.pace.report()): one line for each name, one for each entry of a list
  const flat = v => v === null || v === undefined ? '' : typeof v === 'number' ? String(+v.toFixed(2)) : Array.isArray(v) ? v.map(flat).join(' ') : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k} ${flat(x)}`).join(', ') : String(v);
  function pace() { let o = null; try { o = W.pace?.report?.(); } catch {} if (!o) return []; if (typeof o !== 'object') return [`pace: ${o}`]; return ['pace:', ...Object.entries(o).flatMap(([k, v]) => Array.isArray(v) && typeof v[0] === 'object' ? [`  ${k}:`, ...v.slice(-12).map(q => '    '+flat(q))] : [`  ${k}: ${flat(v)}`])]; }
  // programs made after the start are translated in the middle of play, and each of those is a jolt
  function warm() { const m = W.warm; return m ? [`programs: ${m.tried ?? 0} tried in ${Math.round(m.ms ?? 0)} ms, ${m.left ?? 0} not reached, made later: ${m.late?.length ? m.late.join(', ') : 'none'}`] : []; }
  function text() { const c = W.post?.scene?.w ? { width: W.post.scene.w, height: W.post.scene.h } : W.G?.canvas, d = devicePixelRatio || 1, w = c?.width ?? 0, h = c?.height ?? 0, H = W.hero, R = W.roam, at = H?.p ? H.p.map(v => Math.round(v)).join(' ') : '', dir = W.cam?.dir, look = dir ? Math.round(Math.atan2(dir[0], dir[2])*57.296) : 0, D = counted, m = document.querySelector('meta[name=build]')?.content ?? W.build;
    return ['Beyond: speed report', `build: ${m ?? 'not marked'}`, `browser: ${navigator.userAgent}`, `graphics chip: ${chip()}`, `window: ${innerWidth} x ${innerHeight}, pixel ratio ${+d.toFixed(2)}${document.fullscreenElement ? ', full screen' : ''}`,
      `picture: ${w} x ${h}, ${one(w*h/1e6, 2)} million pixels, ${Math.round((W.stats?.scale ?? 1)*100)}% size`, `quality: ${W.settings.quality}, ${W.post?.tier !== undefined ? `tier ${W.post.tier} (3 is everything)` : `level ${W.post?.level ?? 'unknown'} (0 is everything)`}`, ...pace(), ...warm(), ...lines('playing', minute(play)), ...lines('menus', minute(rest)),
      `draws: ${D ? `${D.draws}, triangles: ${D.tris} (one picture, when the menu opened)` : 'not counted'}`, `place: ${R?.on ? 'free roam' : 'story'}, at ${at}, looking ${look}${R?.on ? `, hour ${one(R.hour)}, ${R.options?.find?.(o => o.id === 'weather')?.value ?? ''}` : ''}, suit ${H?.suit?.id ?? 'none'}`].join('\n'); }
  // The text sits outside #ui, where nothing can be marked. The old way first: it works inside a frame that may not use the clipboard, but only in the very moment of the click
  function copy() { const t = text(), from = document.activeElement, a = Object.assign(document.createElement('textarea'), { value: t, readOnly: true }); a.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;-webkit-user-select:text;user-select:text'; document.body.append(a); a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); from?.focus?.({ preventScroll: true }); if (ok) return Promise.resolve(true); try { return navigator.clipboard.writeText(t).then(() => true, () => false); } catch { return Promise.resolve(false); } }
  if (!window.__manual) { const tick = t => { requestAnimationFrame(tick); S.beat(t); }; requestAnimationFrame(tick); }      // asked for before main.js asks, so it always comes first in a frame
  return S;
}
