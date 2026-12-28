// Loadout: a page of its own, on the title, in the pause menu and on L. What he wears now; fighting styles and gadgets get their tabs here as soon as the game has them.
import { createSuitPage, list, esc } from './suits.js';
export { esc };
export const LOADOUT = `<div class="top"><h2>Loadout</h2><button class="act" data-do="back">Back</button></div><div class="tab on" data-t="suit"><div class="rack"></div><article class="sheet" aria-live="polite"></article></div>`;
// is there anything to choose? With one suit alone the entry stays away
export const dressed = W => !!(list(W).length > 1 || W.world?.finishes?.length);
export const worn = W => list(W).find(q => q.id === (W.suits.chosen ?? W.suits.now?.id))?.name ?? '';
export function createLoadout(W, el, { refocus }) {
  const closet = createSuitPage(W, el.querySelector('.tab[data-t=suit]'));
  return { open() { closet.forget(); closet.show(); }, show: () => closet.show(),
    // a choice on the page. -> true if it was one of ours
    input(name, value) { if (name === 'hl-suit') closet.look(value); else if (name === 'hl-finish') refocus(closet.cloth(value)); else if (name === 'hl-allSuits') refocus(closet.all(value === 'true')); else return false; return true; },
    act: { suit() { refocus(closet.put()); }, favour() { refocus(closet.favour()); }, wear(e) { const id = e.target.closest('[data-id]').dataset.id, q = (W.world?.finishes ?? []).find(f => String(f.id) === id); if (q && W.world.wear?.(q.id)) { closet.show(); refocus('[data-do=wear]'); } } } };
}
