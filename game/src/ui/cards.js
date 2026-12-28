// What the story puts on screen for a moment: the name of a mission as it begins and ends, a page of the log that was just found, and new cells.
// Events: W.emit('story', { kind: 'open'|'done'|'fail'|'cells'|'log', ... }), sent by src/story.
import { fader } from './hud.js';
export function createCards(W, box) {
  const add = (cls, html) => { const e = Object.assign(document.createElement('div'), { className: cls, innerHTML: html }); box.append(e); return e; };
  const card = add('card', '<i></i><h2></h2><p></p>'), page = add('page', '<h2></h2><p class="when"></p><p></p>'), cells = add('gain', ''), F = { card: fader(card, 7, 3), page: fader(page, 6, 4), cells: fader(cells, 8, 3) }; let cardT = 0, pageT = 0, cellT = 0, grow = 1; const next = [];
  function title(d, secs) { card.dataset.k = d.kind; card.children[1].textContent = d.kind === 'fail' ? d.text ?? '' : d.name ?? ''; card.children[2].textContent = d.kind === 'fail' ? '' : d.line ?? ''; cardT = secs; grow = 0; }
  function leaf(q) { page.children[0].textContent = q.title ?? ''; page.children[1].textContent = q.when ?? ''; page.children[2].textContent = q.text ?? ''; pageT = 4+(q.text ?? '').length*.055; }
  W.on('story', d => { if (!d) return; if (d.kind === 'open') title(d, 3.4); else if (d.kind === 'done') title(d, 4.4); else if (d.kind === 'fail') title(d, 3); else if (d.kind === 'log' && d.entry) { if (pageT > 0) next.push(d.entry); else leaf(d.entry); } else if (d.kind === 'cells') { cells.innerHTML = `<b>+${+d.n || 0}</b> ${+d.n === 1 ? 'cell' : 'cells'}, ${+d.total || 0} in all`; cellT = 4; } });
  return { get titled() { return cardT > 0; }, get reading() { return pageT > 0; }, clear() { cardT = pageT = cellT = 0; next.length = 0; for (const k in F) F[k].cut(0); },
    // a page waits while there is a fight, and does not run out
    update(dt, fight) { cardT -= dt; cellT -= dt; if (pageT > 0 && !fight) pageT -= dt; if (pageT <= 0 && next.length && F.page.v === 0) leaf(next.shift()); F.card.to(cardT > 0 ? 1 : 0, dt); F.page.to(pageT > 0 && !fight ? 1 : 0, dt); F.cells.to(cellT > 0 ? 1 : 0, dt); if (grow < 1) { grow = W.settings.reduceMotion ? 1 : Math.min(1, grow+dt*2.4); card.children[0].style.transform = `scaleY(${(1-(1-grow)**3).toFixed(3)})`; } } };
}
