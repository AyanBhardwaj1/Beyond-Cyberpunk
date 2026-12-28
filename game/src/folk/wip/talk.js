// Talking to people: E near somebody, a line or a short talk, now and then a favour. Also what is said without being asked: thanks, stallholders calling, half a sentence overheard.
//   K.update(dt)   K.now { who, r } | null   K.favour { id, kind, what, p, got } | null   K.loose [things that lie about for a favour]   K.save { talks: { id: n }, favour, helped, known }
import { PEOPLE, POOLS, REPLY, THANKS, SAVED, NAMES, OVERHEARD, HAWK } from './words.js';
import { rng } from '../../engine/math.js';
const KEY = 'beyond-halflight-folk', CALLED = { vendor: 'Stallholder', cook: 'Cook', server: 'Waiter', sweeper: 'Sweeper', fitter: 'Lamp fitter', courier: 'Courier', busker: 'Busker', child: 'Child', small: 'Child', docker: 'Porter', old: 'Neighbour' }, len = t => 1.3+t.length*.052, dist = (a, b) => Math.sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2), flat = (a, b) => Math.sqrt((a[0]-b[0])**2+(a[2]-b[2])**2);
export function createTalk(W, V, X) {
  const H = W.hero, rand = rng(7717), recent = [], spot = [0, 0, 0], loose = []; let conv = null, quiet = 6, idle = 30, said = -99, relit = -999, fought = -999, fightAt = null, remind = 0, hold = 0, owed = [];
  const fresh = () => ({ v: 1, talks: {}, favour: null, helped: 0, known: 0 }); let save = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1 && s.talks) save = { ...fresh(), ...s }; } catch {}
  const K = { now: null, favour: null, loose, save, count: 0 }, write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }; V.helped = save.helped;
  const pick = l => { const f = l.filter(x => !recent.includes(x)), t = (f.length ? f : l)[Math.floor(rand()*(f.length || l.length))]; recent.push(t); if (recent.length > 44) recent.shift(); return t; };
  const mine = d => d?.folk === true, say = (r, text) => { const reid = text.startsWith('R: '), t = reid ? text.slice(3) : text, secs = len(t); W.emit('say', { who: reid ? 'Reid' : r.name ? PEOPLE[r.name].name : r.known ?? CALLED[r.role] ?? 'Neighbour', text: t, secs, actor: reid ? H : r, p: reid ? H.p : r.p, folk: true }); return secs; };
  W.on('say', d => { if (!mine(d)) quiet = Math.max(quiet, (d?.secs ?? 3)+2.5); }); W.on('relight', () => { relit = W.time; }); W.on('story', e => { if (e?.kind === 'light') relit = W.time; }); W.on('encounter', e => { if (e?.state === 'won') { fought = W.time; fightAt = e.p; } }); W.on('rescued', () => { if (owed.length < 3) owed.push({ due: W.time+70+rand()*80, name: NAMES[save.known++%NAMES.length] }); });
  const mission = () => !!(W.story?.X?.run?.on || W.story?.now), alone = () => !mission() && !W.story?.X?.events?.on && !W.world?.busy;

  // ---- favours
  const home = id => { const f = X.home?.(id); return f ? [f[0], f[1]+1.2, f[2]] : null; }, goal = () => { const f = K.favour; if (!f) return; remind = 75; W.emit('objective', { text: f.got && f.kind === 'fetch' ? f.what+', back to '+PEOPLE[f.id].name+'.' : f.what[0].toUpperCase()+f.what.slice(1)+'.', id: 'folk', state: 'start', p: f.kind === 'fetch' && !f.got ? f.p : home(f.kind === 'carry' ? f.to : f.id) }); };
  // a flat place on a roof near a point, where a thing can lie
  const roof = near => { let best = null, bs = 1e9; for (const p of W.city.points.perches) { const h = p[1]-near[1]; if (h < 6 || h > 34) continue; const s = flat(p, near)+Math.abs(h-15)*.4; if (s < bs) { bs = s; best = p; } } if (!best) return null; for (let k = 0; k < 40; k++) { const r = Math.sqrt(k)*.6, a = k*2.4, g = W.city.solid.ground(best[0]+Math.cos(a)*r, best[1]+1, best[2]+Math.sin(a)*r, 3); if (g && !['water', 'sign', 'post', 'rail', 'canopy'].includes(g.box.kind)) return [g.p[0], g.p[1]+.03, g.p[2]]; } return [...best]; };
  const lay = () => { loose.length = 0; const f = K.favour; if (f?.kind === 'fetch' && !f.got && f.p) loose.push(X.thing(f.thing, f.p)); };
  const ask = (id, d) => { K.favour = { id, ...d, p: d.kind === 'fetch' ? roof(d.near) : null, got: d.kind === 'carry' }; save.favour = { id, got: K.favour.got }; hold = 120; write(); lay(); goal(); W.emit('favour', { id, state: 'asked', kind: d.kind }); };
  const settle = () => { const f = K.favour; if (!f) return; save.talks[f.id] = (save.talks[f.id] ?? 0)+1; K.favour = save.favour = null; loose.length = 0; save.helped = ++V.helped; H.lumen = Math.min(100, (H.lumen ?? 0)+25); W.story?.X?.pay?.(1, 'favour'); W.emit('objective', { text: '', state: 'done', id: 'folk' }); W.emit('favour', { id: f.id, state: 'done', kind: f.kind }); write(); };
  if (save.favour && PEOPLE[save.favour.id]) { const id = save.favour.id, t = PEOPLE[id].talks[save.talks[id] ?? 0]; if (t?.favour) { K.favour = { id, ...t.favour, p: null, got: save.favour.got }; } else save.favour = null; }

  // ---- what somebody has to say
  const small = r => {
    const l = [], add = (k, w) => { for (let i = 0; i < w; i++) l.push(k); }, b = W.city.blockAt(r.p); if (b && b.power < .4) add('dark', 6); else if (W.time-relit < 70) add('relit', 4); if (W.time-fought < 120 && fightAt && flat(fightAt, r.p) < 60) add('fight', 7); if (r.f.build === 'child' || r.f.build === 'small_child') return pick(POOLS.child); if (POOLS[r.role]) add(r.role, r.role === 'old' ? 2 : 4);
    const c = r.act?.c ?? ''; if (r.spot?.music || r.d.music) add(r.kind === 'stay' && rand() < .3 ? 'listener' : 'music', 4); if (c === 'sitCards' || c === 'sitEat' || c === 'sit' || c === 'sitTalk') add('sitting', 2); add(r.roof ? 'dry' : 'wet', 2); add('him', V.helped > 2 ? 3 : 2); add('prices', 2); add('tenfold', 1); add('any', 3); if (b) add('place', 1); return pick(POOLS[l[Math.floor(rand()*l.length)]]).replace('%', b?.name ?? 'the ward');
  };
  const words = r => {
    const P = PEOPLE[r.name], f = K.favour; if (!P) { const t = small(r); return { lines: rand() < .34 && !/\?$/.test(t) ? [t, pick(REPLY)] : [t] }; }
    if (f?.kind === 'carry' && f.to === r.name) return { lines: PEOPLE[f.id].talks[save.talks[f.id] ?? 0].then, end: settle }; if (f?.id === r.name) return f.got && f.kind === 'fetch' ? { lines: P.talks[save.talks[r.name] ?? 0].back, end: settle } : { lines: [pick(['No hurry. It is only important.', 'You went already? No. All right.', "I'll be here. I am always here."])], end: goal };
    const n = save.talks[r.name] ?? 0, t = P.talks[n]; if (!t || t.after && !W.story?.X?.save?.done?.includes(t.after) || W.time-(r.toldAt ?? -999) < 45 || t.favour && (K.favour || !alone())) return { lines: [small(r)] };
    return t.favour ? { lines: t.say, end: () => { r.toldAt = W.time; ask(r.name, t.favour); } } : { lines: t.say ?? t, end: () => { r.toldAt = W.time; save.talks[r.name] = n+1; write(); } };
  };
  const pose = (r, on) => { if (r.d.high || r.body || r.role === 'busker' || r.kind === 'pair') return; V.begin(r, r.seat ? { c: on ? 'sitTalk' : 'sit', s: [9, 9] } : { c: on ? 'talk' : 'listen', s: [9, 9] }); };
  const start = r => { const w = words(r); conv = { r, ...w, i: -1, t: 0 }; K.now = { who: r.name, r }; r.talking = true; r.lookAt = null; K.count++; step(); };
  const step = () => { const c = conv; if (++c.i >= c.lines.length) { stop(true); return; } const t = c.lines[c.i]; if (t === '...') { c.t = 1.5; pose(c.r, false); return; } c.t = say(c.r, t)+.15; pose(c.r, !t.startsWith('R: ')); };
  const stop = whole => { const { r, end } = conv; conv = null; K.now = null; quiet = Math.max(quiet, 1.5); said = W.time; r.talking = false; r.re = null; r.cool = 12; r.seenHero = 25; if (!r.dead && r.scare <= 0) { r.act = null; if (r.path) V.dress(r); else V.next(r); } if (whole) end?.(); };
  // may he be talked to now, and by whom
  const free = () => W.state === 'play' && H.grounded && H.hp !== 0 && !W.combat.prompt && !W.combat.crateNear && !(H.act && !H.act.free) && !X.fighters().length && Math.abs(H.v[0])+Math.abs(H.v[2]) < 9;
  const whom = () => { let best = null, bs = 2.6; const c = W.cam.dir, l = Math.sqrt(c[0]*c[0]+c[2]*c[2]) || 1; for (const r of V.list) { if (r.far > 3.2 || r.dead || r.scare > 0 || r.parent || r.f.fade < .6 || r.kind === 'pair' || r.act?.c === 'sitNap' || r.bowT > 0) continue; const dx = r.p[0]-H.p[0], dz = r.p[2]-H.p[2], d = Math.sqrt(dx*dx+dz*dz); if (d > 2.6) continue; const k = (dx*c[0]+dz*c[2])/(l*(d+.01)), s = d-.7*k-(r.name ? k > .75 ? 2.5 : .5 : 0);      // somebody with a name whom he looks at wins over a customer who stands between them
      if (s < bs) { bs = s; best = r; } } return best; };
  const over = (r, up) => { spot[0] = r.p[0]; spot[1] = r.p[1]+up; spot[2] = r.p[2]; return spot; };
  X.say = (r, kind) => { if (kind === 'thanks' && !conv && quiet < 2) { if (r.saved) r.known = r.saved; quiet = say(r, r.saved ? pick(SAVED).replace('%', r.saved) : pick(THANKS))+1; r.saved = null; } };
  // '' | 'talk' | 'favour': others hold back their events for it. Not for as long as a favour is open, that can be days, only while he is probably on his way
  K.busy = () => conv ? 'talk' : K.favour && hold > 0 ? 'favour' : '';
  K.update = dt => {
    quiet -= dt; hold -= dt; idle -= dt; const f = K.favour; if (f) { if (f.kind === 'fetch' && !f.p) { f.p = roof(f.near); lay(); } if ((remind -= dt) <= 0 && !conv) { if (alone() && !X.fighters().length) goal(); else remind = 12; } if (f.kind === 'fetch' && !f.got && f.p && dist(f.p, H.p) < 2.2 && free()) { spot[0] = f.p[0]; spot[1] = f.p[1]+.7; spot[2] = f.p[2]; W.ui?.prompt?.('use', 'Take it', spot); if (W.input.hit('use')) { f.got = save.favour.got = true; hold = 120; loose.length = 0; write(); W.emit('favour', { id: f.id, state: 'got', kind: f.kind }); goal(); } V.calls.length = 0; return; } }
    if (conv) { const r = conv.r; if (r.dead || r.scare > 0 || X.fighters().length || dist(r.p, H.p) > 5.5 || W.state !== 'play') { stop(false); return; } if (r.path) r.pause = .3; if ((conv.t -= dt) <= 0 || conv.t < 60 && W.input.hit('use')) step(); V.calls.length = 0; return; }
    if (free() && W.time-said > .6) { const r = whom(); if (r) { const g = f && (f.kind === 'carry' ? f.to === r.name : f.id === r.name && f.got); if (g || !near(r)) { W.ui?.prompt?.('use', g ? 'Hand it over' : r.name && (save.talks[r.name] ?? 0) > 0 ? 'Talk to '+PEOPLE[r.name].name : 'Talk', over(r, 1.95*r.f.size-(r.seat ? .45 : 0))); if (W.input.hit('use')) { start(r); V.calls.length = 0; return; } } } }
    if (owed.length && W.time > owed[0].due && H.grounded && alone() && !X.fighters().length) { const r = V.send(H.p, 34); if (r) { r.saved = owed.shift().name; } else owed[0].due = W.time+10; }
    // said to somebody else
    if (quiet < -5 && idle < 0 && H.p[1] < 30 && !X.fighters().length) { const v = V.calls.find(r => r.far < 13); if (v) { idle = 24+rand()*26; quiet = say(v, pick(HAWK))+1; } else for (const P of X.active) { const g = P.groups.find(g => g.speaker && g.speaker.far < 6 && !g.speaker.dead); if (!g) continue; idle = 30+rand()*30; quiet = say(g.speaker, pick(OVERHEARD))+1; break; } } V.calls.length = 0;
  };
  // the story's own people and things come first
  const near = r => { for (const m of W.story?.marks ?? []) if (m.p && m.kind !== 'call' && flat(m.p, r.p) < 3 && Math.abs(m.p[1]-r.p[1]) < 3) return true; return false; };
  return K;
}
