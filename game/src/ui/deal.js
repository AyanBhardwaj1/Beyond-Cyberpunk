// Free roam, top left: what he is dealing with right now (W.roam.focus) and, after it, how it ended (W.roam.notes), one line at a time.
//   focus { spot, title, line, step, steps, t, limit, stakes 0..1 } or null      notes [{ text, pay, at }], new ones at the end
import { clamp } from '../engine/math.js';
import { fader } from './hud.js';
export function createDeal(W, box) {
  const add = (cls, html) => { const e = Object.assign(document.createElement('div'), { className: cls, innerHTML: html }); box.append(e); return e; }, el = add('deal', '<i></i><h4></h4><p></p><b></b><s></s><u></u>'), note = add('note', '<span></span><b></b>'), F = fader(el, 6, 3), N = fader(note, 8, 3), [bar, title, line, time, steps, risk] = ['i', 'h4', 'p', 'b', 's', 'u'].map(q => el.querySelector(q)), shown = { title: '', line: '', time: '', steps: '', risk: '', grow: 1 }, put = (k, e, v) => { if (shown[k] !== v) e.textContent = shown[k] = v; };
  const read = new WeakSet(), queue = []; let left = 0, came = false;
  return { clear() { F.cut(0); N.cut(0); queue.length = 0; left = 0; came = false; },
    update(dt, quiet) { const R = W.roam, f = R?.on ? R.focus : null; if (!R?.on) { F.to(0, dt); N.to(0, dt); came = false; return; }
      if (f) { if (f.title !== shown.title) shown.grow = 0; put('title', title, f.title ?? f.spot?.name ?? ''); put('line', line, f.line ?? ''); const s = f.limit > 0 ? Math.max(0, Math.ceil(f.limit-(f.t ?? 0))) : -1; if (s !== shown.secs) { shown.secs = s; put('time', time, s < 0 ? '' : `${Math.floor(s/60)}:${s%60 < 10 ? '0' : ''}${s%60}`); } const late = s >= 0 && s < 11; if (late !== shown.late) time.classList.toggle('late', shown.late = late);
        const n = f.steps > 1 ? (f.step ?? 0)+f.steps*100 : 0; if (n !== shown.steps) { shown.steps = n; steps.innerHTML = n ? Array.from({ length: Math.min(8, f.steps) }, (_, i) => `<i${i < (f.step ?? 0) ? ' class="on"' : ''}></i>`).join('') : ''; } const r = Math.round(clamp(f.stakes ?? 0)*50)/50; if (r !== shown.risk) risk.style.transform = `scaleX(${shown.risk = r})`; }
      if (shown.grow < 1) { shown.grow = W.settings.reduceMotion ? 1 : Math.min(1, shown.grow+dt*3.2); bar.style.transform = `scaleY(${(1-(1-shown.grow)**3).toFixed(3)})`; }
      F.to(f && !quiet ? 1 : 0, dt);
      // what was already there when he came back to the city is old news
      const L = R.notes; if (L?.length !== undefined) for (let i = L.length-1; i >= 0 && !read.has(L[i]); i--) { read.add(L[i]); if (came) queue.push(L[i]); } came = true;
      left -= dt; if (left <= 0 && queue.length && N.v === 0) { const q = queue.shift(); note.children[0].textContent = q.text ?? ''; note.children[1].textContent = q.pay ? typeof q.pay === 'number' ? `+${q.pay}` : q.pay : ''; left = 2.6+(q.text ?? '').length*.045; } note.classList.toggle('under', F.v > 0); N.to(left > 0 && !quiet ? 1 : 0, dt); } };
}
