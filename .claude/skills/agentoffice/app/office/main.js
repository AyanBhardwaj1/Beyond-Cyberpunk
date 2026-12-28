// First-person office: movement, conversation, frame loop.
import { createGL, loader } from '../engine/gl.js';
import { createPost } from '../engine/post.js';
import { m4, v3, clamp, damp, lerp, smooth, wrap } from '../engine/math.js';
import { loadScene } from './scene.js';
import { Person } from './people.js';
import { createScreens } from './screens.js';
import { createAudio } from './audio.js';
import { createBots } from './bots.js';
import { connectStatus, ago, stateText, deskOf, helpers, busy, pct, list, headline } from './status.js';
import { CAST } from './cast.js';
import { buildOrg, rundown, stuckBelow, bossName } from './org.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const saved = window.claude?.hot?.data ?? {};

export async function boot() {
  const canvas = $('view'), G = createGL(canvas), { gl } = G, post = createPost(G), audio = createAudio(); let scale = 1, tmp;
  const L = loader((got, total) => { const p = clamp(got/Math.max(total, 1)); $('bar').style.width = `${p*100}%`; $('loadtext').textContent = `Opening the office, ${(got/1e6).toFixed(1)} MB`; });
  const S = await loadScene(G, L, 'assets/'); const faces = Promise.all(['800 40px "Big Shoulders Display"', '600 40px "Big Shoulders Display"', '400 20px Figtree', '500 20px Figtree', '600 20px Figtree', '700 20px Figtree'].map(f => document.fonts.load(f).catch(() => {}))); await Promise.race([faces, new Promise(r => setTimeout(r, 1500))]);   // the screens are canvases, so their fonts must be loaded first
  const ids = S.ids, people = ids.map((id, i) => new Person(S.cast[id], S.people, i)), byId = Object.fromEntries(people.map(p => [p.c.id, p])), screens = createScreens(G, S.meta, ids), bots = createBots(G, S.meta, ids);
  let status = { agents: {} }, org = buildOrg(status, ids); await connectStatus('assets/status.json', s => { status = s; org = buildOrg(s, ids); screens.dirty(); people.forEach(p => { const a = deskOf(s, p.c.id); p.idle = !busy(a) || a.state === 'waiting'; p.mood = a?.state === 'blocked' ? -.12 : a?.state === 'done' ? .5 : .25; }); roster(); $('sum').textContent = headline(s); $('live').textContent = s.live ? headline(s) : `${headline(s)} This is the last saved report.`; });
  screens.redraw(status);

  // ---------------- player
  const me = { p: saved.p ?? [2.6, 1.64, -1.5], v: [0, 0], yaw: saved.yaw ?? 2.10, pitch: saved.pitch ?? 0, bob: 0, amp: 0, stepSide: 0 }; let started = !!saved.started, locked = false, talk = null, near = null, t = 0;
  const keys = {}, solid = S.meta.collide.concat(ids.map(id => { const s = S.meta.desks[id].seat; return [s[0]-.3, s[2]-.3, s[0]+.3, s[2]+.3]; }));
  const soft = [[9.3, -9.4, 14.7, -5.4], [2.3, -3.9, 5.7, -1.7], [.5, -14.4, 4.9, -9.8], [6.4, -13.4, 9.4, -11], [14.7, -13.4, 17.7, -11], [19.4, -7.7, 21.8, -4.7]];
  const forward = () => [Math.sin(me.yaw)*Math.cos(me.pitch), Math.sin(me.pitch), Math.cos(me.yaw)*Math.cos(me.pitch)];
  const push = () => { const R = .27; for (let k = 0; k < 2; k++) for (const [x0, z0, x1, z1] of solid) { const cx = clamp(me.p[0], x0, x1), cz = clamp(me.p[2], z0, z1), dx = me.p[0]-cx, dz = me.p[2]-cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-5) { me.p[0] = cx+dx/d*R; me.p[2] = cz+dz/d*R; } else { const e = [me.p[0]-x0, x1-me.p[0], me.p[2]-z0, z1-me.p[2]], m = e.indexOf(Math.min(...e)); if (m === 0) me.p[0] = x0-R; else if (m === 1) me.p[0] = x1+R; else if (m === 2) me.p[2] = z0-R; else me.p[2] = z1+R; } } me.p[0] = clamp(me.p[0], .35, 23.6); me.p[2] = clamp(me.p[2], -14.6, -.35); };
  function move(dt) {
    let f = 0, s = 0; if (!talk && started && !$('roster').classList.contains('on')) { f = (keys.KeyW ? 1 : 0)-(keys.KeyS ? 1 : 0)+stick.y; s = (keys.KeyD ? 1 : 0)-(keys.KeyA ? 1 : 0)+stick.x; const tr = ((keys.ArrowLeft ? 1 : 0)-(keys.ArrowRight ? 1 : 0))*1.9*dt; me.yaw += tr; f += (keys.ArrowUp ? 1 : 0)-(keys.ArrowDown ? 1 : 0); }
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } const sp = keys.ShiftLeft || keys.ShiftRight ? 3.7 : 2.15, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), tx = (sy*f-cy*s)*sp, tz = (cy*f+sy*s)*sp, k = l > .01 ? 9 : 11;
    me.v[0] = damp(me.v[0], tx, k, dt); me.v[1] = damp(me.v[1], tz, k, dt); const ox = me.p[0], oz = me.p[2]; me.p[0] += me.v[0]*dt; me.p[2] += me.v[1]*dt; push(); const real = Math.hypot(me.p[0]-ox, me.p[2]-oz)/Math.max(dt, 1e-4); me.amp = damp(me.amp, clamp(real/2.1), 8, dt); const pb = me.bob; me.bob += real*dt*4.3; if (real > .4 && Math.floor(pb/Math.PI) !== Math.floor(me.bob/Math.PI)) audio.step(soft.some(r => me.p[0] > r[0] && me.p[2] > r[1] && me.p[0] < r[2] && me.p[2] < r[3])); }

  // ---------------- input
  const lock = () => { if (touch || talk) return; try { const r = canvas.requestPointerLock?.(); r?.catch?.(() => {}); } catch {} };
  document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; $('hint').classList.toggle('on', started && !locked && !talk && !touch); });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (e.target.closest?.('button') && (e.code === 'Enter' || e.code === 'Space')) return; keys[e.code] = true; if (e.code === 'Escape' && $('roster').classList.contains('on')) { toggleRoster(false); return; } if (!started) return; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (talk) { if (e.code === 'Escape' || e.code === 'KeyQ') endTalk(); else if (/^Digit[1-9]$/.test(e.code)) $('choices').children[+e.code[5]-1]?.click(); else if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') skip(); } else if (e.code === 'KeyE' && near) startTalk(near); else if (e.code === 'Tab' || e.code === 'KeyO') { e.preventDefault(); toggleRoster(); } else if (e.code === 'KeyM') toggleMute(); });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  let drag = null; const stick = { x: 0, y: 0, id: null }; const turnBy = (dx, dy, k) => { me.yaw = wrap(me.yaw-dx*k); me.pitch = clamp(me.pitch-dy*k, -1.25, 1.2); };
  document.addEventListener('mousemove', e => { if (locked && !talk) turnBy(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180), .0021); });
  canvas.addEventListener('pointerdown', e => { if (!started) return; audio.start(); if (e.pointerType === 'touch' && e.clientX < innerWidth*.42 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture?.(e.pointerId); if (e.pointerType !== 'touch') lock(); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId === stick.id) { stick.x = clamp((e.clientX-stick.ox)/56, -1, 1); stick.y = clamp((stick.oy-e.clientY)/56, -1, 1); } else if (drag?.id === e.pointerId && !locked && !talk) { turnBy(e.clientX-drag.x, e.clientY-drag.y, .0045); drag.x = e.clientX; drag.y = e.clientY; } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } if (drag?.id === e.pointerId) drag = null; });
  const toggleMute = () => { audio.mute(!audio.muted); $('mute').textContent = audio.muted ? 'Sound off' : 'Sound on'; }; $('mute').onclick = toggleMute;

  // ---------------- conversation
  let typing = null; const lines = v => (Array.isArray(v) ? v : [v]).filter(x => typeof x === 'string' && x.trim()); const pick = (p, k) => { const own = lines(live(p)?.say?.[k] ?? []), a = own.length ? own : CAST[p.c.id][k]; p['i_'+k] = ((p['i_'+k] ?? -1)+1)%a.length; return a[p['i_'+k]]; };
  function say(lines, then) { let i = 0; const box = $('line'); $('choices').replaceChildren(); $('talk').classList.remove('menu'); const nextLine = () => { if (i >= lines.length) { typing = null; talk.p.talking = false; then?.(); return; } const s = lines[i++]; box.textContent = ''; typing = { s, n: 0, acc: 0, hold: 0, next: nextLine, last: i >= lines.length }; talk.p.talking = true; $('more').hidden = false; }; nextLine(); }
  function skip() { if (!typing) return; if (typing.n < typing.s.length) { typing.n = typing.s.length; $('line').textContent = typing.s; } else typing.next(); }
  function speak(dt) { const p = talk?.p; if (!typing) { if (p) p.speechTarget = 0; return; } const q = typing; if (q.n < q.s.length) { q.acc += dt*(q.wait > 0 ? 0 : 38); q.wait = Math.max(0, (q.wait ?? 0)-dt); while (q.acc >= 1 && q.n < q.s.length) { q.acc--; const ch = q.s[q.n++]; if (/[.!?…]/.test(ch)) q.wait = .26; else if (/[,:;]/.test(ch)) q.wait = .12; const vow = /[aeiouy]/i.test(ch); p.speechTarget = /\s|[.,!?…:;]/.test(ch) ? .02 : /[mbp]/i.test(ch) ? .0 : vow ? .55+.45*Math.random() : .3; if (/[a-z]/i.test(ch) && q.n%3 === 0) audio.voice(CAST[p.c.id].pitch, ch); if (q.wait) break; } $('line').textContent = q.s.slice(0, q.n); } else { p.speechTarget = 0; p.talking = false; q.hold += dt; $('more').hidden = q.last; if (q.last) { typing = null; q.next(); } } }
  const live = p => deskOf(status, p.c.id);
  const DOING = { done: 'is finished', blocked: 'is stuck on', waiting: 'is waiting on', reviewing: 'is checking' }, full = s => /[.!?…]$/.test(s = String(s || '').trim()) ? s : s+'.', names = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1');
  function menu(sub) { const p = talk.p, C = CAST[p.c.id], a = live(p), o = org.N[p.c.id], subs = o.subs, log = list(a?.log).slice(-4).reverse(), back = () => menu(), own = list(a?.say?.chats).filter(c => Array.isArray(c) && typeof c[0] === 'string' && lines(c[1]).length).map(c => [c[0], lines(c[1])]);
    const stuck = stuckBelow(o).map(r => `${r.first} is stuck, and that makes it mine to sort out. ${full(r.a.blocker || r.a.task)}`), teams = [...new Set(o.reports.map(r => r.team))];
    const opts = sub === 'chat' ? [...(own.length ? own.slice(0, 4) : C.chats).map(([q, ans]) => [q, () => say(ans, () => menu('chat'))]), ['Back to work.', back]] : [
      a ? ['What are you working on?', () => say([a.state === 'done' ? `Just finished this. ${full(a.task)}` : `${C.now} ${full(a.task || 'I am still getting set up')}`, a.detail, `${a.project ? `It is for ${full(a.project)} ` : ''}I last checked in ${ago(a.updatedAt)}, at ${pct(a)} percent.`].filter(Boolean), back)] : null,
      o.reports.length ? ['Give me the rundown.', () => say(rundown(o), back)] : null,
      a ? ['Show me what you have done.', () => say(log.length ? ['Newest first.', ...log.map(l => full(l.text))] : ['Nothing to show yet. Give me a little while.'], back)] : null,
      a || stuck.length ? ['Anything in your way?', () => say([a?.blocker ? `${C.stuck} ${full(a.blocker)}` : stuck.length ? null : C.clear, ...stuck, a?.next ? `${C.next} ${full(a.next)}` : null].filter(Boolean), back)] : null,
      subs.length ? ['Who is helping you?', () => say([subs.length === 1 ? 'Just the one.' : `There are ${subs.length} of them.`, ...subs.map(s => s.state === 'done' ? `${s.name || 'This one'} is finished, and asleep.${s.task ? ` The job was: ${full(s.task)}` : ''}` : `${s.name || 'This one'} ${DOING[s.state] || 'is working on'} this: ${full(s.task || 'still getting set up')}`)], back)] : null,
      ['Who do you report to?', () => say([o.boss === 'you' ? `You. I am ${o.title}, so when it goes wrong, I am the one who comes and finds you.` : `${bossName(org, o)}, ${org.N[o.boss].title}. I am ${o.title}${o.title.includes(o.team) ? '' : `, on the ${o.team} team`}.`], back)],
      o.reports.length ? ['Who reports to you?', () => say([`${names(o.reports.map(r => r.name))}.`, ...o.reports.map(r => `${r.first} is ${r.title}${r.reports.length ? `, and runs ${names(r.reports.map(x => x.first))}` : ''}.`)], back)] : null,
      ['Tell me something else.', () => menu('chat')]].filter(Boolean);
    if (sub !== 'chat') opts.push(['See you around.', () => { say([pick(p, 'bye')], () => setTimeout(() => talk?.p === p && endTalk(), 900)); }]);
    $('talk').classList.add('menu'); $('more').hidden = true; $('choices').replaceChildren(...opts.map(([q, fn], i) => { const b = el('button', null); b.append(el('span', 'n', i+1), document.createTextNode(q)); b.onclick = () => { audio.ui(); p.brow = .5; fn(); }; return b; })); if (matchMedia('(hover:hover)').matches) $('choices').firstChild?.focus({ preventScroll: true }); }
  function startTalk(p) { talk = { p, t: 0, from: { yaw: me.yaw, pitch: me.pitch } }; p.focus = true; document.exitPointerLock?.(); const C = CAST[p.c.id]; $('who').textContent = C.name; const o = org.N[p.c.id]; $('role').textContent = [o.title, o.title.includes(o.team) ? null : o.team, live(p) ? null : 'free desk'].filter(Boolean).join(', '); $('talk').style.setProperty('--c', C.color); $('talk').classList.add('on'); $('prompt').classList.remove('on'); $('hint').classList.remove('on'); say(live(p) ? [pick(p, 'hello')] : [pick(p, 'free')], () => menu()); }
  function endTalk() { if (!talk) return; talk.p.focus = false; talk.p.talking = false; talk.p.speechTarget = 0; talk = null; typing = null; $('talk').classList.remove('on'); if (!touch) { $('hint').classList.add('on'); lock(); } }
  $('close').onclick = endTalk; $('talkbox').onclick = e => { if (!e.target.closest('button')) skip(); }; $('prompt').onclick = () => near && startTalk(near);

  // ---------------- roster
  // org chart: You at the top, then the chief, one column per lead, engineers and helpers hanging below
  function go(id) { return () => { toggleRoster(false); if (!started) enter(); walkTo(byId[id]); }; }
  function card(n, big) { const a = n.a, b = el('button', big ? 'card big' : 'card'), top = el('span', 'rt'); b.style.setProperty('--c', n.teamColor); const st = el('i', a?.state === 'blocked' ? 'bad' : null, a ? `${stateText(a).split(',')[0]} ${a.state === 'done' ? '' : `${pct(a)}%`}`.trim() : 'Free desk'); top.append(el('b', null, n.name), st); b.append(top, el('span', 'tt', n.title), el('span', 'rk', a ? a.task || 'Getting set up.' : 'Ready for something to do.')); if (a?.state === 'blocked' && a.blocker) b.append(el('span', 'rk bad', a.blocker)); if (a) { const br = el('span', 'rb'), f = el('span'); f.style.width = `${pct(a)}%`; br.append(f); b.append(br, el('span', 'when', `Reported ${ago(a.updatedAt)}`)); } b.onclick = go(n.id); return b; }
  function helperList(n) { return n.subs.map(s => { const li = el('li', 'help'), b = el('button', `hb${s.state === 'done' ? ' off' : ''}`), t = el('span'); b.style.setProperty('--c', n.teamColor); t.append(el('b', null, s.name || 'Helper'), document.createTextNode(` ${s.state === 'done' ? 'Finished' : s.task || ''}`)); b.append(el('span', 'ball'), t); b.onclick = go(n.id); li.append(b); return li; }); }
  function branch(n, kids = true) { const ul = el('ul', 'kids'); ul.append(...helperList(n)); if (kids) for (const r of n.reports) { const li = el('li'); li.append(card(r)); const u = branch(r); if (u) li.append(u); ul.append(li); } return ul.childElementCount ? ul : null; }
  function roster() { const solo = org.roots.length === 1, box = $('people'), at = [...box.querySelectorAll('button')].indexOf(document.activeElement), you = el('button', 'card you'); you.append(el('b', null, 'You'), el('span', 'tt', 'Founder')); you.onclick = () => toggleRoster(false); const parts = [you]; let cols = org.roots; if (solo) { const r = org.roots[0], w = el('div', 'boss'); w.append(card(r, true)); const h = branch(r, false); if (h) w.append(h); parts.push(w); cols = r.reports; } const g = el('div', 'cols'); g.style.setProperty('--n', Math.max(1, cols.length)); for (const c of cols) { const d = el('div', 'col'); d.append(card(c, true)); const u = branch(c); if (u) d.append(u); g.append(d); } if (cols.length) parts.push(g); box.replaceChildren(...parts); if (at >= 0) box.querySelectorAll('button')[at]?.focus(); }
  function toggleRoster(on) { const r = $('roster'), v = on ?? !r.classList.contains('on'); if (v) { roster(); document.exitPointerLock?.(); } r.classList.toggle('on', v); }
  function walkTo(p) { endTalk(); const s = p.c.desk.seat, a = p.home; for (const [da, r] of [[2.5, 1.25], [-2.5, 1.25], [Math.PI, 1.35], [2, 1.3], [-2, 1.3], [2.6, 1.0], [-2.6, 1.0], [Math.PI, .95], [1.6, 1.05], [-1.6, 1.05]]) { const x = s[0]+Math.sin(a+da)*r, z = s[2]+Math.cos(a+da)*r; if (x > .6 && x < 23.4 && z < -.6 && z > -14.4 && !solid.some(q => x > q[0]-.28 && x < q[2]+.28 && z > q[1]-.28 && z < q[3]+.28)) { me.p[0] = x; me.p[2] = z; me.yaw = Math.atan2(s[0]-x, s[2]-z); me.pitch = -.12; fadeIn = 0; break; } } }
  $('teambtn').onclick = () => toggleRoster(); $('rclose').onclick = () => toggleRoster(false);

  // ---------------- frame
  let fadeIn = 0, last = performance.now(), ema = 16, acc = 0, lastScale = 0, frames = 0, fps = 0, fpsT = 0; const cam = { p: [...me.p], yaw: me.yaw, pitch: me.pitch, fov: 1.15 };
  function size() { const dpr = Math.min(devicePixelRatio || 1, 1.6), w = Math.max(2, Math.round(innerWidth*dpr*scale)), h = Math.max(2, Math.round(innerHeight*dpr*scale)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } if (post.scene?.w !== w || post.scene?.h !== h) { post.resize(w, h, 4); G.free(tmp); tmp = G.target(G.tex(w>>1, h>>1)); } }
  function render(dt) {
    size(); t += dt; fadeIn = Math.min(1, fadeIn+dt*1.1); speak(dt);
    if (started) move(dt);
    near = null; if (started && !talk) { let best = 9; const f = forward(); for (const p of people) { const h = p.head, d = v3.sub(h, me.p), l = v3.len(d), c = v3.dot(d, f)/l; if (l < 2.5 && c > .72 && l-c < best) { best = l-c; near = p; } } }
    if (near !== render.near) { render.near = near; $('prompt').classList.toggle('on', !!near); if (near) { $('pname').textContent = CAST[near.c.id].name; $('ptitle').textContent = org.N[near.c.id].title; $('pdo').textContent = touch ? 'Tap to talk to' : 'Talk to'; } }
    for (const p of people) { const s = p.c.desk.seat, d = Math.hypot(s[0]-me.p[0], s[2]-me.p[2]); p.brow = damp(p.brow, p.focus ? .25 : 0, 2, dt); p.update(dt, t, started ? cam.p : [12, 1.6, -8], started && (p === near || d < 1.7)); }
    // camera: walking bob, a gentle lean in when you talk, a slow drift on the title
    let P, yaw = me.yaw, pitch = me.pitch, fov = 1.13;
    if (!started) { const a = calm ? 0 : t*.045; P = [3.0+Math.sin(a)*1.0, 1.72+.08*Math.sin(a*1.7), -2.1-Math.sin(a*.8)*.7]; yaw = 2.13+.10*Math.sin(a*1.3); pitch = -.045; }
    else { const b = calm ? 0 : me.amp; P = [me.p[0]+Math.cos(me.yaw)*Math.sin(me.bob)*.014*b, me.p[1]+Math.abs(Math.sin(me.bob))*.026*b-.013*b+.004*Math.sin(t*1.1), me.p[2]-Math.sin(me.yaw)*Math.sin(me.bob)*.014*b]; }
    if (talk) { talk.t += dt; const k = smooth(0, .9, talk.t), h = talk.p.head, dx = h[0]-me.p[0], dz = h[2]-me.p[2], d = Math.hypot(dx, dz), want = Math.max(d-1.12, 0)*k; P = [me.p[0]+dx/d*want, lerp(me.p[1], 1.36, k), me.p[2]+dz/d*want]; const off = .10*smooth(.7, 1.5, canvas.width/canvas.height), ty = Math.atan2(h[0]-P[0], h[2]-P[2])+off, tp = Math.atan2(1.13-P[1], Math.max(d-want, .4)); yaw = talk.from.yaw+wrap(ty-talk.from.yaw)*k; pitch = lerp(talk.from.pitch, tp, k); fov = lerp(1.13, .82, k); me.yaw = damp(me.yaw, me.yaw+wrap(ty-off-me.yaw), 4, dt); me.pitch = damp(me.pitch, 0, 4, dt); }
    const kk = talk || !started ? 9 : 60; cam.p = cam.p.map((x, i) => damp(x, P[i], kk, dt)); if (v3.len(v3.sub(cam.p, P)) > 3) cam.p = [...P]; cam.yaw += wrap(yaw-cam.yaw)*(1-Math.exp(-(talk || !started ? 9 : 90)*dt)); cam.pitch = damp(cam.pitch, pitch, talk || !started ? 9 : 90, dt); cam.fov = damp(cam.fov, fov, 6, dt);
    const asp = canvas.width/canvas.height, fv = asp < 1 ? Math.min(1.5, cam.fov*1.18) : cam.fov, fwd = [Math.sin(cam.yaw)*Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw)*Math.cos(cam.pitch)], vp = m4.mul(m4.perspective(fv, asp, .05, 80), m4.view(cam.p, fwd));
    for (const p of people) { const h = [p.c.desk.seat[0], .9, p.c.desk.seat[2]], d = v3.sub(h, cam.p), l = v3.len(d); p.visible = l < 1.6 || v3.dot(d, fwd)/l > Math.cos(Math.min(1.5, Math.atan(Math.tan(fv/2)*Math.hypot(asp, 1))+1/l)); }
    bots.update(dt, t, cam.p, status, talk?.p.c.id); screens.update(t, cam.p, status); audio.update(cam.p, fwd, people);
    post.begin(); S.draw({ vp, eye: cam.p, time: t, persons: people, screens: screens.list, bots: bots.slots, ph: canvas.height }); post.resolve();
    const sh = S.shafts({ vp, eye: cam.p, time: t, post, tmp }); post.finish({ time: t, exposure: 1.55, bloom: .13, shafts: sh, shaftAmt: 1, vignette: .42, fade: smooth(0, 1, fadeIn), saturation: 1.05 }); }
  function frame(now) { requestAnimationFrame(frame); const raw = now-last; last = now; if (document.hidden) return; const dt = Math.min(raw/1000, .05); render(dt);
    ema += (Math.min(raw, 100)-ema)*.05; frames++; if (now-fpsT > 500) { fps = Math.round(frames*1000/(now-fpsT)); frames = 0; fpsT = now; $('fps').textContent = `${fps} fps`; }
    if (now-lastScale > 1500 && now > 4000) { if (ema > 19.5 && scale > .5) { scale = Math.max(.5, scale-.1); lastScale = now; } else if (ema < 17.2 && scale < 1 && now-lastScale > 9000) { scale = Math.min(1, scale+.1); lastScale = now; } } }
  const enter = () => { audio.start(); started = true; fadeIn = 0; cam.p = [...me.p]; cam.yaw = me.yaw; document.body.classList.add('in'); lock(); if (!touch) $('hint').classList.toggle('on', !document.pointerLockElement); };
  $('enter').onclick = enter; $('enter').disabled = false; document.body.classList.add('ready'); if (started) document.body.classList.add('in');
  document.addEventListener('visibilitychange', () => { document.hidden ? audio.pause() : audio.resume(); last = performance.now(); });
  window.claude?.hot?.snapshot?.(() => ({ p: me.p, yaw: me.yaw, pitch: me.pitch, started }));
  window.office = { setStatus(s) { status = { agents: {}, office: null, live: false, ...s }; org = buildOrg(status, ids); people.forEach(p => { const a = deskOf(status, p.c.id); p.idle = !busy(a) || a.state === 'waiting'; }); roster(); $('sum').textContent = headline(status); screens.redraw(status); }, bots, me, people, byId, render, enter, startTalk, endTalk, setScale: s => { scale = s; }, get talk() { return talk; }, get status() { return status; }, skip, walkTo, cam };
  if (!window.__manual) requestAnimationFrame(frame);
}
