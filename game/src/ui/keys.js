// Which picture to show for an action: a key, a click, or a pad button. The letters come from the engine's own table, so they cannot drift.
import { KEYS } from '../engine/input.js';
const PAD = { jump: 0, dash: 1, strike: 2, burst: 3, parry: 4, tether: 5, drain: 6, glide: 7, map: 8, pause: 9, crouch: 10, lock: 11, sense: 12, use: 13, skiff: 14, suit: 15 };
const SHOULDER = { 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'View', 9: 'Menu', 10: 'L3', 11: 'R3', 12: 'Up', 13: 'Down', 14: 'Left', 15: 'Right' };
const NAME = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', Tab: 'Tab', Escape: 'Esc', ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192' };
export const label = code => NAME[code] ?? code.replace(/^Key|^Digit/, '');
export const keyOf = action => { const a = KEYS[action === 'glide' ? 'jump' : action] ?? []; return label((action === 'map' ? a.find(c => c === 'Tab') : null) ?? a.find(c => !c.startsWith('Mouse')) ?? ''); };
const mac = /Mac/.test(navigator.platform ?? ''); let wheel = '';
// a wheel turns in big even steps, two fingers on a trackpad do not
addEventListener('wheel', e => { wheel = e.deltaMode || (!e.deltaX && Math.abs(e.deltaY) >= 100 && Number.isInteger(e.deltaY)) ? 'mouse' : 'trackpad'; }, { passive: true });

export function createKeys(W) {
  let moved = -99; addEventListener('mousemove', e => { if ((W.input.locked || W.input.refused) && (e.movementX || e.movementY)) moved = performance.now()/1000; }, { passive: true });
  const D = {
    pointer: () => W.settings.pointer !== 'auto' ? W.settings.pointer : wheel || (mac ? 'trackpad' : 'mouse'),
    // 'pad', 'keys' (keyboard alone), 'trackpad' or 'mouse'
    device: () => W.input.pad ? 'pad' : W.input.locked || performance.now()/1000-moved < 20 ? D.pointer() : 'keys',
    glyph(action, dev = D.device()) {
      if (action === 'move') return dev === 'pad' ? stick('L') : group(['W', 'A', 'S', 'D']);
      if (action === 'look') return dev === 'pad' ? stick('R') : dev === 'keys' ? group(['\u2190', '\u2191', '\u2193', '\u2192']) : '';
      if (action === 'ahead' || action === 'back') return dev === 'pad' ? stick('L') : cap(action === 'ahead' ? 'W' : 'S');
      if (action === 'power' && dev === 'pad') return `<span class="set">${cap(SHOULDER[PAD.drain])}${face(PAD.burst)}</span>`;      // drain held, then burst: see src/suits/suits.js
      if (dev === 'pad' && PAD[action] === undefined) return cap(keyOf(action));      // no button for it yet: its key still works
      if (dev === 'pad') { const b = PAD[action]; return b < 4 ? face(b) : cap(SHOULDER[b] ?? ''); }
      if (dev !== 'keys' && action === 'strike') return click(0, dev); if (dev !== 'keys' && action === 'burst') return click(1, dev);
      if (action === 'parry') return cap(dev === 'keys' ? 'L' : 'F');
      return cap(keyOf(action));
    } };
  return D;
}
export const cap = t => `<kbd${t.length > 1 ? ' class="wide"' : ''}>${t}</kbd>`;
const group = l => `<span class="set">${l.map(cap).join('')}</span>`;
const stick = s => `<kbd class="stick" aria-label="${s === 'L' ? 'left' : 'right'} stick">${s}</kbd>`;
// the four face buttons, named by where they sit, since every maker prints something else on them
export const face = b => { const at = [[13, 21], [21, 13], [5, 13], [13, 5]], say = ['bottom', 'right', 'left', 'top'][b]; return `<svg class="face" viewBox="0 0 26 26" role="img" aria-label="${say} button">${at.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === b ? 4.4 : 3}" class="${i === b ? 'on' : ''}"/>`).join('')}</svg>`; };
export const click = (second, dev) => dev === 'mouse'
  ? `<svg class="point" viewBox="0 0 22 28" role="img" aria-label="${second ? 'right' : 'left'} mouse button"><rect x="2" y="2" width="18" height="24" rx="9"/><path class="on" d="${second ? 'M12.4 3.2C16 3.6 18.8 6.6 18.8 11V12.5H12.4Z' : 'M9.6 3.2C6 3.6 3.2 6.6 3.2 11V12.5H9.6Z'}"/></svg>`
  : `<svg class="point pad2" viewBox="0 0 34 26" role="img" aria-label="${second ? 'click with two fingers' : 'click the trackpad'}"><rect x="2" y="2" width="30" height="22" rx="3.5"/>${second ? '<circle class="on" cx="13" cy="13" r="3.4"/><circle class="on" cx="22" cy="13" r="3.4"/>' : '<circle class="on" cx="17" cy="13" r="3.8"/>'}</svg>`;
// the number that holds a tool, or nothing: tools say it as a word
const PLACE = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const place = (t, i) => t?.key === undefined ? i+1 : PLACE.indexOf(t.key)+1 || '';
