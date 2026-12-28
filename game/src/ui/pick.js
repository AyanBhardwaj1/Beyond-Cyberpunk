// The quick pick of suits, while H is held. It slows the night down and takes the keys for itself, so that 1 to 8 choose a suit and not a tool.
// Letting go takes the suit; pausing or falling leaves things as they were.
import { fader } from './hud.js';
import { cap } from './keys.js';
import { esc, list, quick, barred, plate } from './suits.js';
const DIGIT = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export function createPick(W, box) {
  const el = Object.assign(document.createElement('div'), { className: 'pickup', innerHTML: '<div></div><p></p>' }); box.append(el); const row = el.children[0], say = el.children[1], F = fader(el, 16, 9), I = W.input; let on = false, at = 0, slide = 0, tell = 0, lean = 0, shown = -1, L = [];
  const mark = () => { if (at === shown) return; shown = at; for (let i = 0; i < row.children.length; i++) row.children[i].classList.toggle('at', i === at); say.textContent = L[at]?.line ?? L[at]?.about ?? ''; };
  const draw = () => { L = quick(W); el.style.setProperty('--n', L.length); row.innerHTML = L.map((q, i) => `<div class="peg">${cap(String(i+1))}${plate(q)}<b>${esc(q.name)}</b></div>`).join(''); shown = -1; };
  const step = n => { const k = L.length; if (k) at = (at+n+k)%k; slide = 0; };
  addEventListener('mousemove', e => { if (on && (I.locked || I.refused)) slide += e.movementX || 0; }, { passive: true });
  addEventListener('keydown', e => { if (!on || e.repeat) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') step(-1); else if (e.code === 'ArrowRight' || e.code === 'KeyD') step(1); });
  const shut = () => { if (!on) return; on = false; if (W.state === 'play') I.enabled = true; };
  return { get on() { return on; }, clear() { shut(); tell = 0; F.cut(0); },
    update(dt, playing) {
      if (!playing) { shut(); tell = 0; } else if (!on && I.hit('suit') && list(W).length > 1) { const no = barred(W); draw(); if (no) { row.innerHTML = ''; say.textContent = no; tell = 1.6; } else if (!W.gear?.aiming && !I.down('jump')) { on = true; at = Math.max(0, L.findIndex(q => q.id === (W.suits.chosen ?? W.suits.now?.id))); slide = 0; I.enabled = false; } }
      if (on) { W.combat?.slowmo?.(.22, .2); for (let i = 0; i < L.length; i++) if (I.any(DIGIT[i])) at = i; if (Math.abs(slide) > 70) step(Math.sign(slide));
        const g = navigator.getGamepads?.().find?.(p => p && p.mapping === 'standard'), x = g ? Math.abs(g.axes[0]) > Math.abs(g.axes[2]) ? g.axes[0] : g.axes[2] : 0; if (Math.abs(x) > .55 && !lean) { lean = 1; step(Math.sign(x)); } else if (Math.abs(x) < .3) lean = 0; mark();
        if (I.up('suit')) { const q = L[at]; shut(); if (q && q.id !== (W.suits.chosen ?? W.suits.now?.id) && !W.suits.set(q.id)) { row.innerHTML = ''; say.textContent = W.suits.why || 'Not right now.'; tell = 1.6; } } }
      tell -= dt; F.to(on || tell > 0 ? 1 : 0, dt); } };
}
