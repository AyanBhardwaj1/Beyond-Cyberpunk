// The page "Live" on a monitor: this moment, the last steps running in, the files, the pace. It is built once and then only touched where something changed, so nothing jumps while you look.
import { liveOf, headline, pulse, forWords, outcome, clock, paceOf } from './live.js';
import { paceName, paceWords } from './actions.js';
import { typing, tokens } from './work.js';
import { calm } from './prefs.js';
import { el, btn } from './ui.js';
const put = (e, text) => { if (e.textContent !== text) e.textContent = text; }, hide = (e, v) => { if (e.hidden !== v) e.hidden = v; }, sign = s => `${s.at}|${s.text}`;

// The short line "Now: Editing search.js, 12 s ago", for the desk page and the conversation. update() returns whether there is one.
export function liveLine() { const dot = el('i', 'lpulse'), what = el('span', 'lwhat'), age = el('span', 'lage'), node = el('p', 'liveline', dot, what, age); return { node, update(st, id) { const e = liveOf(st, id); hide(node, !e); if (!e) return false; dot.classList.toggle('on', e.on); node.classList.toggle('old', !e.on && !e.over); put(what, e.over ? 'Finished' : e.now); put(age, e.over ? pulse(e).slice(9) : pulse(e)); return true; } }; }

// chat: suggest(id), act(name, id), may be missing. desk(): the record, name(): who it is, helper(): a helper has no steps of their own here.
export function createLivePage({ get, chat }) {
  const { id, name } = get(), dot = el('i', 'lpulse'), word = el('b'), age = el('span', 'lage'), more = el('span', 'lfor'), head = el('h3'), show = el('div', 'lshow'), files = el('p', 'lfiles'), hour = el('span', 'lhour'), ol = el('ol', 'lsteps'), pace = el('p', 'lpace'), paceText = el('span'), normal = btn('Back to normal', () => chat()?.act('normal', id), 'lnormal'), none = el('div', 'mnone', el('b'), el('p'));
  const act = el('div', 'lacts', btn('Talk', () => chat()?.talk(id), 'ltalk'), btn('Give a suggestion', () => chat()?.suggest(id), 'lsuggest'), pace); pace.append(paceText, normal); ol.setAttribute('aria-label', 'Last steps, newest first');
  const left = el('div', 'lleft', el('div', 'lstate', dot, word, more, age), head, show, files, act), right = el('div', 'lright', el('h4', '', 'Last steps', hour), ol), full = el('div', 'plive', left, right), node = el('div', 'plivewrap', full, none);
  let shown = '', code = null, first = true, t0 = 0, last = -1, rows = [];
  // a few of the lines just written, typed out as on the monitor in the room
  function code_(d) { const box = el('div', 'lcode'), cut = Math.min(...d.lines.filter(l => l.trim()).map(l => l.length-l.trimStart().length)); rows = d.lines.map(() => { const r = el('div', 'll'); box.append(r); return r; }); code = { d, cut, box, last: '' }; return [el('p', 'lfile', el('b', '', d.file), ` ${d.lines.length === 1 ? 'one line' : `${d.lines.length} lines`} written at ${clock(d.at)}`), box]; }
  function type(t) { const q = typing(code.d, t-t0, calm()), k = `${q.rows.length}|${q.cursor?.col}`; if (k === code.last) return; code.last = k; rows.forEach((r, i) => { const s = q.rows.find(x => x.i === i)?.text.slice(code.cut) ?? ''; if (r.text === s && r.cur === (q.cursor && q.rows[q.cursor.row]?.i === i)) return; r.text = s; r.cur = q.cursor && q.rows[q.cursor.row]?.i === i; r.replaceChildren(...tokens(s, code.d.file).map(([c, x]) => c ? el('span', `t-${c}`, x) : document.createTextNode(x)), r.cur ? el('i', `caret${q.done ? ' blink' : ''}`) : ''); }); }
  function steps(list) {
    const have = new Map([...ol.children].map(li => [li.key, li])), top = ol.scrollTop, before = ol.scrollHeight, fresh = []; let at = ol.firstElementChild;
    for (const s of list) { const k = sign(s); let li = have.get(k); if (li) { have.delete(k); if (li === at) { at = at.nextElementSibling; continue; } } else { li = el('li', first ? '' : 'in', el('div', '', el('time', '', clock(s.at)), el('span', '', s.text, s.result ? el('em', '', s.result) : ''))); li.key = k; fresh.push(li); } ol.insertBefore(li, at); }
    for (const li of have.values()) { li.remove(); } if (fresh.length && !first && top > 6) { fresh.forEach(li => li.classList.remove('in')); ol.scrollTop = top+ol.scrollHeight-before; } }      // whoever scrolled down to read stays where they are
  function update(t) {
    const { st, helper, name, a } = get(), e = helper ? null : liveOf(st, id); hide(none, !!e); hide(full, !e);
    if (!e) { put(none.firstChild, helper ? 'No steps of their own' : 'Nothing live yet'); put(none.lastChild, helper ? `${name} helps ${helper}. What helpers do is reported by the person they work for.` : `The steps of ${name} run in here by themselves as soon as there are any. The last report is on the page Task.`); return; }
    dot.classList.toggle('on', e.on); full.classList.toggle('old', !e.on); const q = headline(e); put(word, e.over ? 'Finished' : e.still ? 'Still at it' : e.quiet ? 'Quiet' : 'Working now'); put(age, e.over ? pulse(e).slice(9) : e.still ? pulse(e).toLowerCase() : e.quiet ? `for ${pulse(e).slice(10)}` : pulse(e) === 'Now' ? 'this second' : `last step ${pulse(e)}`); put(more, forWords(e)); hide(more, !more.textContent); put(head, e.over ? a?.task || 'Finished' : e.now);
    const res = e.kind === 'run' || e.kind === 'wait' ? outcome(e, a?.work) : null, d = e.code && Date.now()-e.code.at < 18e5 && !e.over ? e.code : null, k = res ? `r${res.text}` : d ? `c${d.at}${d.file}${d.lines.length}` : ''; if (k !== shown) { shown = k; code = null; t0 = t; show.replaceChildren(...(res ? [el('strong', res.bad ? 'bad' : res.good ? 'good' : '', res.text), res.name ? el('span', 'dim', res.name) : ''] : d ? code_(d) : [])); }
    hide(files, !e.files.length); const f = e.files.join('\n'); if (files.key !== f) { files.key = f; files.replaceChildren(el('b', '', 'Files touched'), ...e.files.map(x => el('span', '', x))); } put(hour, e.hour ? `${e.hour} in the last hour` : ''); steps(e.recent);
    const p = paceOf(st, id), waiting = p.asked && p.asked.state === 'new'; put(paceText, `Pace: ${paceName(p.pace).toLowerCase()}. ${waiting ? 'Asked just now, on its way.' : p.asked ? `Passed on${p.asked.passedAt ? ` at ${clock(Date.parse(p.asked.passedAt))}` : ''}.` : `${paceWords[p.pace]}.`}`); hide(normal, p.pace === 'normal' || !chat()); hide(act.children[0], !chat()); hide(act.children[1], !chat()); first = false; }
  return { node, update, tick(t) { if (code) type(t); const s = Math.floor(t); if (s !== last) { last = s; update(t); } } };
}
