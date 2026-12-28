// On a phone held sideways: the screens of everybody, large, two or three side by side. Swipe along, tap one to open the whole page of that person.
// The screens are drawn by the same code as the ones on the desks, so both always show the same.
import { CAST } from './cast.js';
import { deskOf, busy, pct, known, STATES } from './status.js';
import { liveOf } from './live.js';
import { reel, viewAt } from './work.js';
import { work, signature } from './paint.js';
import { drawLive, drawTask, liveSign, quietBand } from './livepaint.js';
import { endOf, endWords } from './ending.js';
import { calm } from './prefs.js';
import { $, el, btn, say } from './ui.js';
const W = 640, H = 360;       // what the drawings are made for
// What is on somebody's screen now: what they do this moment, when they are finished what they left, and otherwise the work they reported.
export function viewOf(a, e, t, still) {
  if (e && (e.on || e.still)) return { kind: 'live', data: e }; const end = endOf(a, e); if (end) return end.pic ? { kind: 'pictures', data: end.pic, at: end.pic.at, who: '', t, i: 0, end } : e ? { kind: 'live', data: e } : { kind: 'task' };
  return viewAt(reel(a), t, still) ?? (e ? { kind: 'live', data: e } : { kind: 'task' });
}
// app: status, room, page, act. pics: the store of pictures. order(): the ids of everybody with a desk. open(id), talk(id)
export function createLarge(app, { pics, order, open, talk }) {
  const row = el('ul', 'lrow'), count = el('p', 'sum'), h = el('h2', '', 'Screens'), root = el('section', 'page', el('header', '', h, count, el('div', 'tools', btn('Close', () => app.showPage(null), 'close'))), row), cards = new Map(); root.id = 'large'; root.hidden = true; h.tabIndex = -1; root.setAttribute('aria-label', 'Everybody\'s screens, large'); $('list').after(root);
  const seen = new Set(), eye = new IntersectionObserver(all => { for (const q of all) { const c = cards.get(q.target.dataset.id); if (!c) continue; if (q.isIntersecting) seen.add(c); else { seen.delete(c); c.sign = null; c.cv.width = c.cv.height = 1; } } where(); }, { root: row, rootMargin: '0px 60px' });       // only what can be seen is drawn and kept in memory
  function make(id) { const c = CAST[id], cv = el('canvas'), name = el('b', '', c.name), state = el('span', 'st'), b = btn(null, () => open(id), 'lopen'), li = el('li', 'lcard', b, el('div', 'lfoot', el('div', 'lwho', name, state), btn(el('span', '', 'Talk', say(` to ${c.name}`)), () => talk(id), 'go'))); cv.setAttribute('aria-hidden', 'true'); b.append(cv); b.setAttribute('aria-label', `Open the screen of ${c.name}`); li.dataset.id = id; li.style.setProperty('--c', c.color); return { id, li, cv, state, sign: null }; }
  function draw() {
    if (root.hidden) return; const ids = order(); for (const [id, c] of cards) if (!ids.includes(id)) { eye.unobserve(c.li); seen.delete(c); c.li.remove(); cards.delete(id); }
    let at = row.firstElementChild; for (const id of ids) { let c = cards.get(id); if (!c) { c = make(id); cards.set(id, c); eye.observe(c.li); } if (c.li === at) at = at.nextElementSibling; else row.insertBefore(c.li, at);
      const a = deskOf(app.status, id), end = endOf(a, liveOf(app.status, id)), text = end ? endWords(end) : `${STATES[a.state] || 'Working'}${known(a) ? ` ${pct(a)}%` : ''}`; if (c.state.textContent !== text) c.state.textContent = text; c.state.classList.toggle('bad', a.state === 'blocked'); }
    if (!ids.length) count.textContent = 'Nobody is at a desk right now.'; else where(); }
  // "3 to 4 of 35", as you swipe
  function where() { if (root.hidden || !cards.size) return; const b = row.getBoundingClientRect(), all = [...row.children], on = all.map((li, i) => [li.getBoundingClientRect(), i]).filter(([r]) => (Math.min(r.right, b.right)-Math.max(r.left, b.left))*(Math.min(r.bottom, b.bottom)-Math.max(r.top, b.top)) > r.width*r.height*.6).map(q => q[1]+1), text = !on.length ? `${all.length} people` : on.length === 1 ? `${on[0]} of ${all.length}` : `${on[0]} to ${on.at(-1)} of ${all.length}`; if (count.textContent !== text) count.textContent = text; }
  let due = 0; row.addEventListener('scroll', () => { due ||= requestAnimationFrame(() => { due = 0; where(); }); }, { passive: true });
  function paint(c, t) {
    const st = app.status, id = c.id, a = deskOf(st, id), box = c.cv.parentNode.getBoundingClientRect(), w = Math.round(box.width*Math.min(2, devicePixelRatio || 1)); if (!a || w < 40) return false; const e = liveOf(st, id), still = calm() || !busy(a), v = viewOf(a, e, t, still), key = `large ${id}`;
    const k = `${w}|${v.kind === 'live' ? liveSign(v.data, key, t, calm())+a.updatedAt+a.state : v.kind === 'task' ? `${a.updatedAt}${a.task}${a.state}${a.log.length}${Math.floor(Date.now()/3e4)}` : signature(v, t, pics, still)+(e?.quiet ? Math.floor(e.age/60) : '')}`; if (k === c.sign) return false; c.sign = k;
    const hpx = Math.round(w*H/W); if (c.cv.width !== w || c.cv.height !== hpx) { c.cv.width = w; c.cv.height = hpx; } const x = c.cv.getContext('2d'); x.setTransform(w/W, 0, 0, w/W, 0, 0); x.globalAlpha = 1; x.textAlign = 'left'; x.fillStyle = '#0c1417'; x.fillRect(0, 0, W, H);
    if (v.kind === 'live') drawLive(x, W, H, v.data, key, t, CAST[id].color, calm(), a); else if (v.kind === 'task') drawTask(x, W, H, a, CAST[id].color); else { work(x, W, H, v, t, CAST[id].color, pics, still); if (v.end || e && !e.on && !e.still) quietBand(x, W, H, e, v.end); } return true; }
  let last = 0; const loop = now => { if (root.hidden) return; requestAnimationFrame(loop); if (now-last < 90 || document.hidden || app.monitor?.full) return; last = now; let n = 3; for (const c of seen) if (n && paint(c, now/1000)) n--; };
  return { draw, show() { root.hidden || requestAnimationFrame(loop); draw(); row.scrollLeft = row.scrollTop = 0; }, get open() { return !root.hidden; }, again() { for (const c of seen) c.sign = null; } };
}
