// Loadout: a page of its own, on the title, in the pause menu and on L. Three tabs: suit, fighting style, gadgets. Reid stands large on the left (room.js) and wears or does what is being looked at.
// Reads W.suits (list, try, set, finish), W.style (list, set) and W.gear (list, slots, put). A tab without anything to choose stays away; without the room the suit's plate stands in his place.
import { esc, list, shut, barred, quick, plate, swatch, flyOf, flySign, FLY } from './suits.js';
import { cap } from './keys.js';
import { strokes, nice } from './night.js';
const TABS = [['suit', 'Suit'], ['style', 'Fighting style'], ['gear', 'Gadgets']], KINDS = ['cape', 'wings', 'thrust'], WARM = [1, .5, .14];
export const LOADOUT = `<div class="top"><h2>Loadout</h2><span class="pick tabs" role="radiogroup" aria-label="Show">${TABS.map(([v, t]) => `<label><input type="radio" name="hl-load" value="${v}"><span>${t}</span></label>`).join('')}</span><button class="act" data-do="back">Back</button></div>
<div class="lo"><div class="view" aria-hidden="true"><div class="big"></div><p class="tag"></p></div><article class="sheet" aria-live="polite"></article><div class="strip"></div></div>`;
// a sign for each fighting style, only strokes: how it goes at somebody
const HOW = { street: 'M4 17C7 9 11 7 14 11C16 14 18 12 20 7M4 21H20', boxing: 'M7 4H15A4 4 0 0 1 19 8V12A4 4 0 0 1 15 16H7ZM7 9H13M7 20H16', muaythai: 'M4 20L11 12L6 5M11 12H20M16 8L20 12L16 16', karate: 'M3 12H19M14 7L19 12L14 17M3 6V18', wingchun: 'M12 2V22M12 8L5 12M12 8L19 12M12 14L7 17M12 14L17 17', wrestling: 'M3 9A5 5 0 0 1 13 9V15A5 5 0 0 0 21 15M21 9A5 5 0 0 0 11 9V15A5 5 0 0 1 3 15' };
const how = id => `<svg class="flysign how" viewBox="0 0 24 24" aria-hidden="true"><path d="${HOW[String(id).toLowerCase().replace(/[^a-z]/g, '')] ?? 'M5 12H19M12 5V19'}"/></svg>`;
const TICK = '<i class="tick"><svg viewBox="0 0 24 24" role="img" aria-label="in use"><path d="M5 12.5L10 17.5L19.5 7"/></svg></i>';
const rows = l => `<dl>${l.filter(r => r[1]).map(([k, v, c]) => `<dt${c ? ` class="${c}"` : ''}>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

const styles = W => W.style?.list ?? [], gadgets = W => W.gear?.put ? (W.gear.list ?? []).filter(q => q.built !== false) : [];      // a place whose tool is not made yet is not on the page
const has = { suit: W => list(W).length > 1, style: W => styles(W).length > 1, gear: W => gadgets(W).length > 0 && W.gear.slots?.length > 0 };
export const dressed = W => TABS.some(([t]) => has[t](W));
export const worn = W => list(W).find(q => q.id === (W.suits.chosen ?? W.suits.now?.id));
// what stands under the entry in the menu, and what the first pause says
export const about = W => [has.suit(W) && worn(W)?.name, has.style(W) && styles(W).find(q => q.id === W.style.id)?.name, has.gear(W) && 'gadgets'].filter(Boolean).map((t, i) => i || t === 'gadgets' ? t : `Suit: ${t}`).map((t, i, l) => i === 1 && t !== 'gadgets' ? `style: ${t}` : t).join(', ');
export const news = W => { const l = [has.suit(W) && 'suits', has.style(W) && 'fighting styles', has.gear(W) && 'gadgets'].filter(Boolean); return `Your ${l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]} are under Loadout.`; };

export function createLoadout(W, el, room, { focus, stops }) {
  const $ = s => el.querySelector(s), view = $('.view'), big = $('.big'), tag = $('.tag'), sheet = $('.sheet'), strip = $('.strip'), eye = { suit: null, style: null, gear: null }, cloth = {}; let tab = 'suit', word = '', blow = -1, isOpen = false, flat = null, shown = '', bare = 0, turned = 0;
  const S = () => W.suits, suit = () => list(W).find(q => String(q.id) === String(eye.suit)), style = () => styles(W).find(q => String(q.id) === String(eye.style)), gadget = () => gadgets(W).find(q => String(q.id) === String(eye.gear)), refocus = s => focus((s && $(s)) || stops()[0]);
  const mine = q => q.id === (S().chosen ?? S().now?.id), button = (does, text, no) => `<button class="act main" data-do="${does}"${no ? ' disabled' : ''}>${text}</button>`, head = (q, act, line) => `<header><h3>${esc(q)}</h3>${act}</header><div class="text"><p class="line">${esc(line ?? '')}</p>`, says = t => t ? `<p class="lock" role="status">${esc(t)}</p>` : '';
  // the gadget that a suit changes: { name, line } of the change, or null
  const change = (q, id) => { try { return W.gear?.kindOf?.(id, q) ?? null; } catch { return null; } };

  const page = {
    suit: { strip() { const L = list(W), by = KINDS.map(k => [k, L.filter(q => flyOf(q) === FLY[k])]), rest = L.filter(q => !flyOf(q)); if (rest.length) by.push(['', rest]);
        return `<div class="pegs" role="radiogroup" aria-label="Suits">${by.filter(g => g[1].length).map(([k, l]) => `<div class="kind" style="--n:${l.length};--c:${FLY[k]?.color ?? '#b4bfba'}"><p>${flySign(FLY[k])}${FLY[k]?.name ?? 'Others'}</p><div>${l.map(q => `<label class="${shut(q) ? 'far' : ''}"><input type="radio" name="hl-suit" value="${esc(q.id)}"${String(q.id) === String(eye.suit) ? ' checked' : ''}><span>${plate(q)}<b>${esc(q.name)}</b>${mine(q) ? TICK : ''}</span></label>`).join('')}</div></div>`).join('')}</div>`; },
      sheet() { const q = suit(); if (!q) return ''; const f = flyOf(q), no = shut(q) ? '' : barred(W), F = q.finishes ?? [], kept = quick(W).includes(q), swap = Object.keys(q.gear ?? {}).filter(id => gadgets(W).some(t => t.id === id)).map(id => [id, change(q, id)]).filter(r => r[1]), tool = id => nice(gadgets(W).find(t => t.id === id)?.name ?? id);
        return `${head(q.name, shut(q) ? '' : mine(q) ? `<b class="on">${q.id === S().now?.id ? 'You are wearing it' : 'It goes on when you go on'}</b>` : button('suit', 'Wear it', no), q.line ?? q.about)}${shut(q) ? says(`Not yours yet. ${q.how ?? ''}`) : says(word || (!mine(q) ? no : ''))}
${f ? `<p class="fly" style="--c:${f.color}">${flySign(f)}<span><b>${f.name}</b>${f.line}</span></p>` : ''}
${rows([['Good at', esc(q.ways?.[0] ?? '')], ['In a fight', esc(q.ways?.[1] ?? '')], ['Weak at', esc(q.ways?.[2] ?? '')], ['Its power', esc(q.ability ?? '')], ...swap.map(([id, c]) => [`Its ${esc(tool(id).toLowerCase())}`, `${esc(nice(c.name))}. ${esc(c.line)}`])])}${list(W).indexOf(q) === 0 ? won() : ''}</div>
<div class="foot">${F.length > 1 ? `<div class="cloths" role="radiogroup" aria-label="Finish">${F.map((c, i) => `<label><input type="radio" name="hl-finish" value="${i}"${i === (cloth[q.id] ?? q.finish ?? 0) ? ' checked' : ''}><span>${swatch(c.colours)}${esc(c.name)}</span></label>`).join('')}</div>` : ''}${S().favour && !shut(q) && list(W).length > 2 ? `<button class="act" data-do="favour" aria-pressed="${kept}">${kept ? 'On the quick pick' : 'Not on the quick pick'} ${cap('H')}</button>` : ''}</div>`; } },
    style: { strip: () => `<div class="pegs" role="radiogroup" aria-label="Fighting styles"><div class="kind" style="--n:${styles(W).length}"><div>${styles(W).map(q => `<label><input type="radio" name="hl-style" value="${esc(q.id)}"${q.id === eye.style ? ' checked' : ''}><span>${how(q.id)}<b>${esc(q.name)}</b>${q.id === W.style.id ? TICK : ''}</span></label>`).join('')}</div></div></div>`,
      sheet() { const q = style(); if (!q) return ''; return `${head(q.name, q.id === W.style.id ? '<b class="on">This is how you fight</b>' : button('style', 'Fight like this'), q.line)}${says(word)}${rows([['On the move', esc(q.ways?.[0] ?? '')], ['Good at', esc(q.good)], ['Weak at', esc(q.bad)]])}
<div class="blows">${(q.moves ?? []).map((m, i) => { const [n, t] = Array.isArray(m) ? m : [m, '']; return `<button data-do="blow" data-n="${i}"${q.demo?.[i]?.length ? '' : ' disabled'}><b>${esc(n)}</b><span>${esc(t && t[0].toUpperCase()+t.slice(1))}</span></button>`; }).join('')}</div></div>`; } },
    gear: { strip: () => `<div class="pegs" role="radiogroup" aria-label="Gadgets"><div class="kind" style="--n:${gadgets(W).length}"><div>${gadgets(W).map(q => { const n = W.gear.slots.findIndex(s => s?.id === q.id); return `<label class="${q.have === false ? 'far' : ''}"><input type="radio" name="hl-gear" value="${esc(q.id)}"${q.id === eye.gear ? ' checked' : ''}><span>${mark(q)}<b>${esc(nice(q.name ?? q.id))}</b>${n >= 0 && n < 4 ? `<i>${cap(String(n+1))}</i>` : ''}</span></label>`; }).join('')}</div></div></div>`,
      sheet() { const q = gadget(); if (!q) return ''; const c = change(undefined, q.id); return `${head(nice(q.name ?? q.id), q.have === false ? '<b class="on">Not earned yet</b>' : '', q.line)}${says(word)}${rows([['Costs', `${Math.round(q.cost ?? 0)} light${q.cool > 0 ? `, ready again after ${+(+q.cool).toFixed(1)} s` : ''}`], [`In ${esc(worn(W)?.name ?? 'this suit')}`, c ? `<b>${esc(nice(c.name))}.</b> ${esc(c.line)}` : '']])}</div>
<h4>Put it on a key</h4><div class="places">${W.gear.slots.slice(0, 4).map((s, i) => `<button data-do="place" data-n="${i}" aria-pressed="${s?.id === q.id}"${q.have === false ? ' disabled' : ''}>${cap(String(i+1))}${s ? mark(s) : ''}<b>${esc(nice(s?.name ?? s?.id ?? 'Empty'))}</b></button>`).join('')}</div><p class="line small">Two gadgets swap places, so nothing is lost. Hold a number to aim, let go to use it. Hold ${cap('G')} for all of them.</p>`; } } };
  const mark = q => `<svg class="gsign" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><path d="${strokes(W.gear.signs?.[q.id])}"/></svg>`;
  // colours that the ward gave him (W.world.finishes), once he has won one
  const won = () => { const F = W.world?.finishes; return F?.filter(q => q.have).length > 1 ? `<div class="won"><h4>Won in the ward</h4>${F.filter(q => q.have).map(q => `<button class="act" data-do="wear" data-id="${esc(q.id)}" aria-pressed="${!!q.on}">${esc(q.name)}</button>`).join('')}</div>` : ''; };

  // what Reid shows meanwhile
  const pose = () => { const q = suit() ?? worn(W), f = flyOf(tab === 'suit' ? q : worn(W)), y = tab === 'style' ? style() : null; if (S()?.try) S().try(tab !== 'suit' || !q || mine(q) && cloth[q.id] === undefined ? null : q.id, cloth[q?.id]); room.show({ tone: tab === 'suit' ? f?.tone ?? WARM : WARM, near: tab === 'gear' ? 1 : 0, style: y?.id ?? null, demo: y?.demo?.[blow] ?? null, key: blow }); big.innerHTML = tab === 'suit' && q ? plate(q) : tab === 'style' && y ? how(y.id) : tab === 'gear' && gadget() ? mark(gadget()) : ''; };
  const draw = () => { el.dataset.tab = tab; sheet.innerHTML = page[tab].sheet(); pose(); }, full = () => { strip.innerHTML = page[tab].strip(); draw(); }, mark_ = () => { for (const i of strip.querySelectorAll('input')) i.checked = i.value === String(eye[tab]); };
  const chosen = () => strip.querySelector('input:checked') ?? stops()[0];
  function to(t) { tab = has[t](W) ? t : TABS.find(([k]) => has[k](W))?.[0] ?? 'suit'; word = ''; blow = -1; for (const i of el.querySelectorAll('[name=hl-load]')) i.checked = i.value === tab; full(); room.aim(); }
  const turnTab = d => { const l = TABS.map(t => t[0]).filter(t => has[t](W)), i = l.indexOf(tab); if (l.length < 2) return; to(l[(i+d+l.length)%l.length]); focus(chosen()); };
  // turned by hand: a pointer drawn across him
  let held = null; view.addEventListener('pointerdown', e => { held = e.clientX; view.setPointerCapture?.(e.pointerId); }); view.addEventListener('pointermove', e => { if (held === null) return; room.turn((e.clientX-held)*.011); held = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => { held = null; });
  strip.addEventListener('dblclick', () => main()); el.addEventListener('pointerover', e => { const b = e.target.closest?.('[data-do=blow]'); if (b && !b.disabled) blowOf(+b.dataset.n); }); el.addEventListener('focusin', e => { const b = e.target.closest?.('[data-do=blow]'); if (b) blowOf(+b.dataset.n); });
  const blowOf = n => { if (n === blow) return; blow = n; for (const b of sheet.querySelectorAll('.blows button')) b.classList.toggle('at', +b.dataset.n === blow); pose(); };
  const done = (ok, no) => { word = ok ? '' : no || 'Not right now.'; const s = document.activeElement?.closest?.('.strip'); full(); if (s) focus(chosen()); return ok; };
  const act = {
    suit() { const q = suit(); if (!q || mine(q) || shut(q)) return; const c = cloth[q.id]; if (c !== undefined) { S().finish?.(q.id, c); delete cloth[q.id]; } done(S().set?.(q.id), S().why); if (!strip.contains(document.activeElement)) focus(chosen()); },
    style() { const q = style(); if (!q || q.id === W.style.id) return; done(W.style.set(q.id) !== false, W.style.why); if (!strip.contains(document.activeElement)) focus(chosen()); },
    place(e, n = +e.target.closest('[data-n]').dataset.n) { const q = gadget(); if (!q || q.have === false) return; done(W.gear.slots[n]?.id === q.id || W.gear.put(n, q.id), 'Put the tool in your hand away first.'); if (e) refocus(`[data-do=place][data-n="${n}"]`); },
    blow(e) { blowOf(+e.target.closest('[data-n]').dataset.n); },
    favour() { const q = suit(); if (q && S().favour?.(q.id, !quick(W).includes(q)) === false) word = S().why || 'The quick pick is full. Take one off first.'; else word = ''; draw(); refocus('[data-do=favour]'); },
    wear(e) { const id = e.target.closest('[data-id]').dataset.id, q = (W.world?.finishes ?? []).find(f => String(f.id) === id); if (q) W.world.wear?.(q.id); draw(); refocus(`[data-do=wear][data-id="${id}"]`); } };
  const main = () => { if (tab === 'suit') act.suit(); else if (tab === 'style') act.style(); };

  return { act, get tab() { return tab; },
    open(t) { isOpen = true; flat = null; bare = 0; eye.suit = worn(W)?.id ?? list(W)[0]?.id ?? null; eye.style = W.style?.id ?? null; eye.gear = W.gear?.slots?.[0]?.id ?? gadgets(W)[0]?.id ?? null; for (const k in cloth) delete cloth[k]; const l = TABS.filter(([k]) => has[k](W)); $('.tabs').style.display = l.length > 1 ? '' : 'none'; for (const i of el.querySelectorAll('[name=hl-load]')) i.parentNode.style.display = has[i.value](W) ? '' : 'none'; room.open(view); to(t ?? tab); return chosen(); },
    shut() { if (!isOpen) return; isOpen = false; W.suits?.try?.(null); room.shut(); flat = null; el.parentNode.classList.remove('roomy'); },
    aim: () => room.aim(),
    // once a picture while it is open: is he really there, or does the plate stand in for him? Is the suit that is looked at the one he shows?
    update() { if (!isOpen) return; bare++; const f = !(room.on && room.live) && bare > 2; if (f !== flat || bare === 1) { flat = f; el.classList.toggle('flat', f); el.parentNode.classList.toggle('roomy', !f); }
      const q = tab === 'suit' ? suit() : null, t = f || !q ? '' : mine(q) || S().tried === q.id ? '' : S().try ? S().failed === q.id ? 'He cannot show it right now.' : `Fetching ${q.name}` : 'Wear it to see it on him'; if (t !== shown) { shown = t; tag.textContent = t; } },
    // a choice on the page. -> true if it was one of ours
    input(name, value) { if (name === 'hl-load') { to(value); return true; } const k = { 'hl-suit': 'suit', 'hl-style': 'style', 'hl-gear': 'gear' }[name]; if (k) { eye[k] = value; word = ''; blow = -1; draw(); return true; }
      if (name === 'hl-finish') { const q = suit(), n = +value; if (S().try && !mine(q)) cloth[q.id] = n; else { delete cloth[q.id]; S().finish?.(q.id, n); } full(); refocus('[name=hl-finish]:checked'); return true; } return false; },
    // keys of this page: Q and E go from tab to tab, Enter on a suit or a style takes it, 1 to 4 put a gadget there
    key(c) { const a = document.activeElement; if (c === 'KeyQ' || c === 'KeyE') { turnTab(c === 'KeyQ' ? -1 : 1); return true; } if ((c === 'Enter' || c === 'NumpadEnter') && a?.name && /^hl-(suit|style)$/.test(a.name)) { main(); return true; } const n = tab === 'gear' && /^Digit([1-4])$/.exec(c); if (n) { act.place(null, n[1]-1); return true; } return false; } };
}
