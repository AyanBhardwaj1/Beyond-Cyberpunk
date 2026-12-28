// What somebody who is finished leaves on their screen: their newest picture if there is one, otherwise their last result in plain words with its time, and when it ended.
// Pure logic, no page access, so Node can test it. Only what was reported or seen; nothing is made up, and a time that is not known is left out.
import { outcome, clock } from './live.js';
const ms = v => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : 0; }, SMALL = /^(wait|think|talk|done)$/;
// a: the record of the desk. e: the live entry (liveOf) or null.
// null while they work. Otherwise {at, pic, last: {text, at, label, good, bad, own} or null}. own: their own words from the log of the desk.
export function endOf(a, e) {
  if (!a || e && (e.on || e.still) || !(a.state === 'done' || e?.over && a.state !== 'blocked')) return null;
  const done = a.state === 'done' ? ms(a.updatedAt) : 0, at = Math.max(done, e?.over ? e.at : 0), l = a.log?.at(-1), c = a.work?.checks?.[0], r = e ? outcome(e) : null;
  const own = l?.text && !/^Finished: /.test(l.text) ? { text: l.text, at: ms(l.at), label: 'Last result', own: true } : null;       // "Finished: the task" is what the script writes when nobody said anything
  const test = c ? { text: `${c.passed} passed${c.failed ? `, ${c.failed} failed` : ''}`, at: ms(c.at), label: c.name, bad: c.failed > 0, good: !c.failed } : null, run = r ? { ...r, at: e.resultAt || e.recent.find(s => s.result)?.at || 0, label: 'Last test run' } : null;
  let last = own && done && Math.abs(own.at-done) < 12e4 ? own : [own, test, run].filter(Boolean).sort((x, y) => y.at-x.at)[0] ?? null;       // said when closing the desk: that is the result. Otherwise whatever is newest
  if (!last) { const s = e?.recent.find(q => !SMALL.test(q.kind)); if (s) last = { text: s.text, at: s.at, label: 'Last step' }; }
  return { at, pic: a.work?.pictures?.[0] ?? null, last };
}
// "Finished at 5:58 PM", with the day when it was not today
export function endWords(end, now = Date.now()) { if (!end.at) return 'Finished'; const d = new Date(end.at), days = Math.round((new Date(now).setHours(0, 0, 0, 0)-new Date(end.at).setHours(0, 0, 0, 0))/864e5); return `Finished ${days < 1 ? '' : days === 1 ? 'yesterday ' : `on ${d.toLocaleDateString([], { weekday: 'long' })} `}at ${clock(end.at)}`; }
