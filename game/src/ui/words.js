// Subtitles. One speaker at a time and never more than two lines: a long text is cut into pages at the end of a sentence.
// People with a name in the story go first. What the Choir and passers-by say may be talked over, and is dropped rather than shown late.
import { clamp } from '../engine/math.js';
const NAMED = /^(teo|reid|halflight|blackline|line|bel|dole|tamsin|brandt|maren|ilo)\b/i, CHOIR = /voice|note|cantor|lamp|choir|maren/i, SIZE = { small: 17.5, medium: 21, large: 29 }, LATE = 1.6;
export const readTime = text => 1.1+text.length*.05;
export function createWords(W, root) {
  const el = Object.assign(document.createElement('div'), { className: 'subs', innerHTML: '<p></p>' }), p = el.firstChild, queue = []; el.setAttribute('role', 'log'); el.setAttribute('aria-live', 'polite'); root.append(el);
  let now = null, left = 0, age = 0, gap = 0;
  // the lines stay clear of the tip in the lower right corner (--tip in style.js), however small the window is
  let u = 1, wide = 690; const fit = () => { const w = innerWidth; u = clamp(Math.min(w/1440, innerHeight/900), .42, 2.2); wide = Math.min(690*u, w-2*(Math.max(176, 336*u)+38*u+4)); el.style.setProperty('--wide', wide.toFixed(1)+'px'); }; fit(); addEventListener('resize', fit);
  // how many letters fit on two lines at this size, a little under the truth
  const room = () => Math.max(24, Math.floor(wide/Math.max(12, SIZE[W.settings.subtitles]*u)/.5*2*.82));
  function pages(text, who) { const out = [], max = room(); let rest = text.trim(), first = max-who.length-2; while (rest.length > (out.length ? max : first)) { const n = out.length ? max : first, bit = rest.slice(0, n+1); let cut = Math.max(bit.lastIndexOf('. '), bit.lastIndexOf('? '), bit.lastIndexOf('! ')); if (cut < n*.3) cut = Math.max(bit.lastIndexOf(', '), bit.lastIndexOf(': ')); if (cut < n*.3) cut = bit.lastIndexOf(' ')-1; if (cut < 1) cut = n-1; out.push(rest.slice(0, cut+1)); rest = rest.slice(cut+1).trim(); } if (rest) out.push(rest); return out; }
  function put() { const t = now.pages[now.i], s = document.createElement('span'); if (now.who) s.append(Object.assign(document.createElement('b'), { textContent: now.who })); s.append(t); p.className = now.look; p.replaceChildren(s); age = 0; left = clamp(now.secs*t.length/now.size, .9+t.length*.036, 1.4+t.length*.06); }
  function start(n) { now = n; now.i = 0; put(); }
  function clear() { if (now) p.textContent = ''; now = null; left = 0; gap = .12; }
  return { el, get busy() { return !!now; }, get lines() { return p.firstChild ? p.firstChild.getClientRects().length : 0; },
    say(who = '', text = '', secs) { text = text.trim(); if (!text || (now && now.text === text) || queue.some(q => q.text === text)) return; const near = NAMED.test(who), n = { who, text, secs: secs ?? readTime(text), pages: pages(text, who), size: text.length, i: 0, wait: 0, near, look: CHOIR.test(who) ? 'choir' : /^(reid|halflight)/i.test(who) ? 'reid' : near ? 'near' : 'far' };
      if (!now) return start(n); if (near && !now.near) { queue.length = 0; return start(n); } if (near) { for (let i = queue.length-1; i >= 0; i--) if (!queue[i].near) queue.splice(i, 1); if (queue.length < 6) queue.push(n); } else if (!queue.length) queue.push(n); },
    // when somebody waits, the one on screen gets only the time it takes to read
    update(dt) { gap -= dt; for (let i = queue.length-1; i >= 0; i--) { queue[i].wait += dt; if (!queue[i].near && queue[i].wait > LATE) queue.splice(i, 1); } if (now) { age += dt; left -= dt; const t = now.pages[now.i]; if (queue.length && now.i === now.pages.length-1) left = Math.min(left, .9+t.length*.042-age); if (left > 0) return; if (++now.i < now.pages.length) return put(); clear(); } if (queue.length && gap <= 0) start(queue.shift()); },
    hush() { queue.length = 0; clear(); } };
}
