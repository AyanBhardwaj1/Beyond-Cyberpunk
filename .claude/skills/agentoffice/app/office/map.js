// The floor plan: every desk as a dot, where you stand and which way you look. A tap walks there.
import { CAST } from './cast.js';
import { deskOf, pct, STATES } from './status.js';
import { $, el, btn, say } from './ui.js';
const W = 24, D = 15, X = x => `${x/W*100}%`, Z = z => `${(z+D)/D*100}%`, STATE = a => !a ? 'free' : ['blocked', 'waiting', 'reviewing', 'done'].includes(a.state) ? a.state : 'working';
const WORDS = [['working', 'Working'], ['blocked', 'Stuck'], ['waiting', 'Waiting'], ['done', 'Done'], ['free', 'Free']];
// app: status, ids, room, panels, go(id), point(x, z), wall()
export function createMap(app) {
  const root = $('map'), plan = $('plan'); let meta = null, me = null, dots = {};
  async function load() { if (meta) return; const m = app.room?.meta ?? await fetch('assets/office.json').then(r => r.ok ? r.json() : null).catch(() => null); if (!m) { $('mapnote').textContent = 'The floor plan did not load.'; return; } meta = m; build(); }
  function build() { const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), add = (t, o) => { const e = document.createElementNS(ns, t); for (const k in o) e.setAttribute(k, o[k]); s.append(e); return e; }; s.setAttribute('viewBox', `0 0 ${W} ${D}`); s.setAttribute('aria-hidden', 'true');
    add('rect', { x: 0, y: 0, width: W, height: D, class: 'fl' }); add('path', { d: `M0 .06H${W-.06}V${D}`, class: 'win' }); add('path', { d: `M.06 0V${D-.06}H${W}`, class: 'wal' });
    for (const [x0, z0, x1, z1] of meta.collide) { const w = x1-x0, h = z1-z0; if (Math.min(w, h) < .02 || x0 > W-.4) continue; add('rect', { x: x0, y: z0+D, width: w, height: h, rx: Math.abs(w-h) < .06 && w < 1 ? w/2 : .08, class: Math.min(w, h) < .2 && Math.max(w, h) > 3 ? 'gl' : 'fu' }); }
    add('rect', { x: .05, y: D-3.63, width: .22, height: 3.36, class: 'scr' });
    me = el('div', 'me', el('i')); const wall = btn('Screens', () => app.wall(), 'wallspot'); wall.style.top = Z(-1.95); wall.setAttribute('aria-label', 'The wall of screens');
    dots = {}; const all = app.ids.filter(id => meta.desks[id]).map(id => { const [x, , z] = meta.desks[id].seat, b = btn(null, () => app.go(id), 'dot'); b.style.left = X(x); b.style.top = Z(z); if (z < -13.4) b.classList.add('low'); if (x > 18.5) b.classList.add('side'); dots[id] = b; return b; });
    plan.replaceChildren(s, wall, ...all, me); $('mapkey').replaceChildren(...WORDS.map(([k, w]) => el('span', `k-${k}`, el('i'), w))); draw(); }
  function draw() { if (root.hidden || !meta) return; for (const id in dots) { const a = deskOf(app.status, id), b = dots[id], k = STATE(a), f = app.fresh(id), sig = `${k}|${pct(a)}|${f}`; if (b.sig === sig) continue; b.sig = sig; const name = CAST[id].name; b.className = b.className.replace(/ ?k-\w+/g, ''); b.classList.add(`k-${k}`); b.replaceChildren(el('i', f ? 'fresh' : ''), el('span', '', name.split(' ')[0]), say(` ${name.split(' ').slice(1).join(' ')}, ${a ? `${(STATES[a.state] || 'Working').toLowerCase()}${a.state === 'done' ? '' : `, ${pct(a)} percent`}` : 'free desk'}${f ? ', something new' : ''}`)); }
    const r = app.room; me.hidden = !r || !app.inside; root.classList.toggle('noroom', !r); $('mapnote').textContent = r ? 'Tap a desk or the floor to walk there.' : 'Tap a desk to see their page.'; }
  plan.addEventListener('click', e => { if (e.target.closest('button') || !app.room || !meta) return; const b = plan.getBoundingClientRect(); app.point((e.clientX-b.left)/b.width*W, (e.clientY-b.top)/b.height*D-D); });
  const close = () => { if (root.hidden) return; root.hidden = true; app.panels.shut(root); app.dock(); };
  $('mapclose').onclick = close;
  return { draw, close, get open() { return !root.hidden; }, toggle() { root.hidden ? this.show() : close(); }, show() { root.hidden = false; load().then(draw); draw(); app.panels.open(root, { modal: false, close, focus: root }); app.dock(); },
    here(p) { if (root.hidden || !me || !meta) return; me.style.left = X(p.p[0]); me.style.top = Z(p.p[2]); me.style.transform = `rotate(${Math.atan2(Math.sin(p.yaw), -Math.cos(p.yaw))}rad)`; } };
}
