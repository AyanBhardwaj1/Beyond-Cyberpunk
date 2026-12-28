// Who is doing what. Reads the page's shared database when there is one, otherwise the snapshot saved beside the page.
// Desk doc: {id, agent, title, team, level: chief|lead|engineer, reportsTo: <desk>|'you', role, project, state, task, detail, progress, blocker, next, log:[{at,text}], subs:[{name,task,state}], screen, say, work, updatedAt}
// `work` is what is on their computer, see work.js. A sub may carry detail, progress, blocker, next, log, work and updatedAt too.
// Office doc: {id:'office', project, note, updatedAt}
import { ORDER } from './cast.js';
import { MAX, cleanWork, hush } from './work.js';
const STALE = 12*3600e3;
const list = v => Array.isArray(v) ? v : [], str = (v, n = 1200) => typeof v === 'string' ? hush(v.slice(0, n)).trim() : typeof v === 'number' ? String(v) : '', obj = v => v && typeof v === 'object';
const TEXT = ['agent', 'title', 'team', 'level', 'reportsTo', 'role', 'project', 'state', 'task', 'detail', 'blocker', 'next', 'note', 'screen', 'updatedAt'];
// Records are written by other sessions, so tidy them once here and let the rest of the office trust them.
const logOf = v => list(v).filter(obj).slice(-24).map(l => ({ at: str(l.at, 40), text: str(l.text, 400) })).filter(l => l.text);
const SUB = ['name', 'task', 'state', 'detail', 'next', 'blocker', 'updatedAt'];
function cleanSub(s) { const o = { log: logOf(s.log), progress: s.progress ?? null, work: cleanWork(s.work) }; for (const k of SUB) o[k] = str(s[k]); return o; }
const told = (v, n = 0) => typeof v === 'string' ? str(v) : n > 4 || !obj(v) ? '' : Array.isArray(v) ? v.slice(0, 40).map(x => told(x, n+1)) : Object.fromEntries(Object.entries(v).slice(0, 40).map(([k, x]) => [k, told(x, n+1)]));       // their own words, cleaned like every other text
function clean(d) { const o = { ...d }; for (const k of TEXT) o[k] = str(d[k]); o.log = logOf(d.log); o.subs = list(d.subs).filter(obj).slice(0, MAX.subs).map(cleanSub); o.say = obj(d.say) ? told(d.say) : {}; o.work = cleanWork(d.work); return o; }
export async function connectStatus(url, onChange) {
  const st = { agents: {}, office: null, live: false, db: null };
  const put = d => { if (!d?.id) return; if (d.id === 'office') st.office = clean(d); else if (ORDER.includes(d.id)) st.agents[d.id] = clean(d); };
  try { const r = await fetch(url); if (r.ok) { const s = await r.json(); Object.entries(s.agents || {}).forEach(([id, d]) => put({ ...d, id })); if (s.office) put({ ...s.office, id: 'office' }); } } catch {}
  onChange(st); setInterval(() => onChange(st), 60000);     // ages move on, and quiet desks become free
  (async () => { try { const db = await window.claude?.use?.('db'); if (!db) return; st.db = db;
    db.collection('agents').onSnapshot(snap => { st.agents = {}; st.office = null; snap.docs.forEach(d => put({ ...d.data() })); st.live = true; onChange(st); }, () => { st.live = false; onChange(st); }); } catch {} })();
  return st;
}
// The desk's current record, or null when nobody has reported from it in half a day.
export const deskOf = (st, id) => { const a = st.agents[id]; return a && Date.now()-Date.parse(a.updatedAt) < STALE ? a : null; };
export { list, clean };
export const helpers = a => list(a?.subs).slice(0, 5);
export const everyone = a => list(a?.subs);      // all helpers, not only the ones that fit around the desk
export const busy = a => !!a && a.state !== 'done';
export const pct = a => Math.min(100, Math.max(0, Math.round(+a?.progress || 0)));
export function summary(st) {
  const on = ORDER.map(i => deskOf(st, i)).filter(busy), seated = new Set(on.map(a => a.agent)), h = on.reduce((n, a) => n+everyone(a).filter(s => s.state !== 'done' && !seated.has(s.name)).length, 0), projects = [...new Set(on.map(a => a.project).filter(Boolean))];
  return { agents: on.length, helpers: h, projects: projects.length ? projects : st.office?.project ? [st.office.project] : [] };
}
const join = a => a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
export function headline(st) { const s = summary(st); if (!s.agents) return 'Nobody is checked in right now. The desks fill up when a session starts work.'; return `${s.agents} ${s.agents === 1 ? 'person' : 'people'}${s.helpers ? ` and ${s.helpers} ${s.helpers === 1 ? 'helper' : 'helpers'}` : ''} working${s.projects.length ? ` on ${join(s.projects)}` : ''}.`; }
export function ago(iso) { const s = (Date.now()-Date.parse(iso))/1000; if (!isFinite(s)) return 'no report yet'; if (s < 50) return 'just now'; if (s < 3000) return `${Math.max(1, Math.round(s/60))} min ago`; if (s < 80000) return `${Math.round(s/3600)} h ago`; return `${Math.round(s/86400)} d ago`; }
export const STATES = { working: 'Working', done: 'Done', blocked: 'Stuck', waiting: 'Waiting', reviewing: 'Checking' };
export const stateText = a => a ? `${STATES[a.state] || 'Working'}, ${ago(a.updatedAt)}` : 'Free desk';
