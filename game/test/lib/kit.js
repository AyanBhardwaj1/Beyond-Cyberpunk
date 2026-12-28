// Shared helpers for scenarios. const { kit } = await import('/test/lib/kit.js'); const T = kit(game, W, shot);
// T.ok(name, condition, detail)   a check that was really run
// T.todo(name, why)               something that cannot be tested yet. Never counted as passing.
// T.note(text)                    a number or remark worth keeping
// return T.done()                 the last line of every scenario
export const EVENTS = ['ready', 'lock', 'click', 'step', 'jump', 'land', 'dash', 'glide', 'skim', 'drain', 'blackout', 'relight', 'hit', 'parry', 'takedown', 'down', 'hurt', 'spotted', 'lost', 'noise', 'beat', 'start', 'pause', 'resume', 'died', 'respawn', 'objective', 'say'];
export const ACTIONS = ['jump', 'dash', 'crouch', 'strike', 'burst', 'parry', 'use', 'tether', 'drain', 'sense', 'map', 'pause', 'lock'];
export const DT = 1/60;
export const seeded = s => () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15, 1|s); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
export const finite = a => Array.isArray(a) || ArrayBuffer.isView(a) ? Array.prototype.every.call(a, Number.isFinite) : Number.isFinite(a);
export const r1 = x => Math.round(x*10)/10, r2 = x => Math.round(x*100)/100, at = p => `[${p.map(r1).join(', ')}]`, flat = (a, b) => Math.hypot(a[0]-b[0], a[2]-b[2]), dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function kit(game, W, shot) {
  const lines = window.__lines = [], T = { pass: 0, fail: 0, todoCount: 0, results: [], count: {}, last: {}, trail: [], odd: new Set() }, H = W.hero;
  const say = (kind, name, detail) => { lines.push(`${kind.padEnd(5)} ${name}${detail !== undefined && detail !== '' ? '  ('+detail+')' : ''}`); T.results.push({ kind, name, detail: detail === undefined ? '' : String(detail) }); };
  T.ok = (name, cond, detail) => { cond ? T.pass++ : T.fail++; say(cond ? 'ok' : 'FAIL', name, detail); return !!cond; };
  T.todo = (name, why) => { T.todoCount++; say('todo', name, why); }; T.note = (name, detail) => say('note', name, detail);
  T.done = () => ({ failed: T.fail, passed: T.pass, todo: T.todoCount, results: T.results, text: lines.join('\n')+`\n${T.pass} passed, ${T.fail} failed, ${T.todoCount} not testable yet` });
  // every event, counted. Names that ENGINE.md does not list are kept in T.odd
  const emit = W.emit; W.emit = (n, d) => { T.count[n] = (T.count[n] ?? 0)+1; T.last[n] = d; if (n !== 'beat' && n !== 'step' && n !== 'noise') { T.trail.push(`${n}${d?.kind ? ' '+d.kind : ''} ${W.time.toFixed(1)}`); if (T.trail.length > 6) T.trail.shift(); } if (!EVENTS.includes(n)) T.odd.add(n); return emit(n, d); }; T.n = n => T.count[n] ?? 0;
  T.pictures = !!shot; T.shot = shot;

  // is a system real, or still the stand-in it started as?
  T.real = { hero: 'lumen' in H && typeof H.spend === 'function', combat: typeof W.combat?.hit === 'function', ai: typeof W.ai?.spawn === 'function', ui: typeof W.ui?.progress === 'function', cast: !!H.body, city: typeof W.city.after === 'function' || W.city.solid.boxes.length > 1200 };

  // ---- playing
  // a picture that is also measured: is there anything to see in it? 0 black to 255 white
  T.dark = []; T.look = async (name, o) => { game.render(); const gl = W.G.gl, w = W.G.canvas.width, h = W.G.canvas.height; if (window.__sim) return; const b = new Uint8Array(w*h*4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); T.seen = { b, w, h, frame: W.frame }; let sum = 0, black = 0, white = 0, n = 0; for (let i = 0; i < b.length; i += 52) { const l = b[i]*.21+b[i+1]*.72+b[i+2]*.07; sum += l; if (l < 5) black++; if (l > 250) white++; n++; } const m = sum/n; if (m < 6 || black/n > .9 || white/n > .5) T.dark.push(`${name}: average ${r1(m)}, ${Math.round(black/n*100)} % black, ${Math.round(white/n*100)} % white`); T.note('picture '+name, `average brightness ${r1(m)} of 255, ${Math.round(black/n*100)} % black, WebGL error ${gl.getError()}`); const png = window.__save && W.G.canvas.toDataURL('image/png').split(',')[1]; if (o?.ui || !png) try { await shot(name, { ui: true, frames: 0 }); return; } catch (e) { T.note('picture '+name, 'without the interface, the browser did not hand over the page'); } if (png) await window.__save(name, png); };
  // where a point lands in the picture (needs a render first), and how well an actor stands out from what is right beside them there
  T.screen = p => { const m = W.cam.vp, w = m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; if (w <= .1) return null; return [((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*W.G.canvas.width, ((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5)*W.G.canvas.height, w]; };
  T.stand = a => { if (window.__sim) return null; if (T.seen?.frame !== W.frame) { const g = W.G.gl, c = W.G.canvas, b = new Uint8Array(c.width*c.height*4); game.render(); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, c.width, c.height, g.RGBA, g.UNSIGNED_BYTE, b); T.seen = { b, w: c.width, h: c.height, frame: W.frame }; } /* the last picture, kept: the canvas itself is empty again after saving */ const gl = W.G.gl, mid = T.screen([a.p[0], a.p[1]+a.h*.62, a.p[2]]), top = T.screen([a.p[0], a.p[1]+a.h*.95, a.p[2]]); if (!mid || !top) return null; const u = (top[1]-mid[1])/(a.h*.33), grab = (dx0, dx1, dy0, dy1, suit) => { const x = Math.round(mid[0]+dx0*u), y = Math.round(mid[1]+dy0*u), w = Math.max(2, Math.round((dx1-dx0)*u)), h = Math.max(2, Math.round((dy1-dy0)*u)); if (x < 0 || y < 0 || x+w > W.G.canvas.width || y+h > W.G.canvas.height) return []; const l = [], q = T.seen; for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++) { const o = (j*q.w+i)*4; if (suit && q.b[o]-q.b[o+2] > 50) continue; /* the amber lines always show, the question is the body */ l.push(q.b[o]*.21+q.b[o+1]*.72+q.b[o+2]*.07); } return l; }, med = l => l.length ? [...l].sort((p, q) => p-q)[l.length>>1] : null, body = grab(-.14, .14, -.3, .3), side = [...grab(-1.05, -.65, -.3, .3), ...grab(.65, 1.05, -.3, .3)], b = med(body), g = med(side), suit = grab(-.14, .14, -.3, .3, true), least = Math.max(8, g*.2); /* part: how much of the body differs from the ground beside it. Measured on old pictures: .05 to .12 where nobody could be made out, .29 to .81 where he could */ return b === null || g === null ? null : { part: suit.length ? suit.filter(l => Math.abs(l-g) > least).length/suit.length : 1, body: b, side: g, apart: Math.abs(b-g), burnt: body.filter(l => l > 235).length/body.length }; };
  T.release = () => { W.input.virtual.clear(); game.move(null); aimer = null; };
  T.play = () => { T.release(); if (W.state !== 'play') { if (!T.button('Begin') && !T.button('Resume')) W.emit('start'); if (W.state !== 'play') W.state = 'play'; } for (let i = 0; i < 3; i++) game.step(DT); };
  // The hero turns the stick by the camera's yaw, so world directions are given through the camera: T.go(yaw) runs towards a compass direction.
  const camYaw = () => H.cam?.yaw ?? Math.atan2(W.cam.dir[0], W.cam.dir[2]);   // the yaw the stick is read against
  T.camYaw = camYaw; T.go = (yaw, power = 1) => { const a = wrap(yaw-camYaw()); game.move(-Math.sin(a)*power, Math.cos(a)*power); }; T.toward = (p, power) => T.go(Math.atan2(p[0]-H.p[0], p[2]-H.p[2]), power);
  // turning the camera as a mouse would: a wanted yaw and pitch, at most `rate` radians a second
  let aimer = null; T.aim = (yaw, pitch = null, rate = 5) => { aimer = yaw === null ? null : { yaw, pitch, rate }; };
  const upd = W.input.update; W.input.update = (dt, left) => { upd(dt, left); if (aimer && W.input.enabled) { const lim = aimer.rate*dt, cl = x => Math.max(-lim, Math.min(lim, x)); W.input.look = [cl(-wrap(aimer.yaw-camYaw())), aimer.pitch === null ? 0 : cl(-(aimer.pitch-Math.asin(Math.max(-1, Math.min(1, W.cam.dir[1])))))]; } };
  // real keys and real buttons, for anything the interface handles itself
  T.key = (code, key = code.replace(/^Key/, '').toLowerCase()) => { for (const t of ['keydown', 'keyup']) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(t, { code, key, bubbles: true, cancelable: true })); };
  T.button = text => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent !== null && (b.textContent ?? '').trim().toLowerCase().startsWith(text.toLowerCase())); b?.click(); return !!b; };
  // an enemy to be hit by, even before the enemy module exists
  T.foe = (figure, p, opt = {}) => { if (T.real.ai) { const a = W.ai.spawn(figure, p, opt); if (opt.fight !== false) W.ai.brain?.spot?.(a); return a; } const a = { id: 'test'+W.actors.length, team: 'choir', figure, p: [...p], v: [0, 0, 0], yaw: 0, r: .38, h: 1.8, hp: 60, maxHp: 60, grounded: true, alert: 1, stun: 0, seams: 1, flash: 0 }; if (W.figures.Body && W.figures.defs[figure]) a.body = new W.figures.Body(W.figures.defs[figure]); W.combat.setup?.(a); W.actors.push(a); return a; };
  T.step = (n = 1, fn, dt = DT) => { for (let i = 0; i < n; i++) { if (fn && fn(i) === false) return i; game.step(dt); T.watch?.(); } return n; };
  T.secs = (s, fn) => T.step(Math.round(s/DT), fn);
  // put the hero somewhere, at rest. If there is ground just below, feet go on it
  T.put = (p, v = [0, 0, 0], yaw) => { const g = W.city.solid.ground(p[0], p[1]+.5, p[2], 1.2); H.p[0] = p[0]; H.p[1] = g ? g.p[1]+.01 : p[1]; H.p[2] = p[2]; for (let i = 0; i < 3; i++) H.v[i] = v[i]; if (yaw !== undefined) H.yaw = yaw; H.grounded = !!g; if ('state' in H) H.state = g ? 'ground' : 'air'; if (H.gliding) H.gliding = false; if (H.tether) H.tether = null; if (H.act) H.act = null; T.moved = true; };
  T.full = () => { if (T.real.hero) H.lumen = 100; H.hp = H.maxHp; };
  T.speed = () => Math.hypot(H.v[0], H.v[2]);
  // an open place: ground with nothing standing within r metres, near a point
  T.open = (near = W.city.spawn.p, r = 10, far = 200, sky = 45) => { const S = W.city.solid; let best = null; const tries = []; for (let a = 0; a < 700; a++) { const d = Math.sqrt(a/700)*far, t = a*2.39996; const x = near[0]+Math.cos(t)*d, z = near[2]+Math.sin(t)*d, B = W.city.bounds, m = Math.min(15, r+4); if (x > B[0]+m && x < B[2]-m && z > B[1]+m && z < B[3]-m) tries.push([x, z]); } // inside the district, with room to run outwards
    for (const [x, z] of tries) { const g = S.ground(x, near[1]+3, z, 8); if (!g || g.box.kind === 'water') continue; const y = g.p[1]; if (S.ray([x, y+.5, z], [0, 1, 0], sky)) continue; { const c = [x, y+.02, z], q = [...c]; S.push(q, .4, 1.8); if (dist(c, q) > .02) continue; } /* not inside anything */ let free = r; for (let k = 0; k < 16 && free > 2; k++) { const d = [Math.sin(k*Math.PI/8), 0, Math.cos(k*Math.PI/8)]; for (const h of [.5, 1.6]) { const hit = S.ray([x, y+h, z], d, r); if (hit) free = Math.min(free, hit.t); } const e = S.ground(x+d[0]*Math.min(free, r)*.9, y+1, z+d[2]*Math.min(free, r)*.9, 1.6); if (!e || Math.abs(e.p[1]-y) > .3) free = Math.min(free, 1); } if (!best || free > best.free) best = { p: [x, y+.02, z], free }; if (free >= r) break; }
    return best; };
  // direction with the most free room from a point
  T.longest = (p, up = 1) => { let b = { t: -1, yaw: 0 }; for (let k = 0; k < 64; k++) { const y = k*Math.PI/32, h = W.city.solid.ray([p[0], p[1]+up, p[2]], [Math.sin(y), 0, Math.cos(y)], 300), B = W.city.bounds, sx = Math.sin(y), sz = Math.cos(y), wall = Math.min(sx > .01 ? (B[2]-p[0])/sx : sx < -.01 ? (B[0]-p[0])/sx : 300, sz > .01 ? (B[3]-p[2])/sz : sz < -.01 ? (B[1]-p[2])/sz : 300), t = Math.min(h ? h.t : 300, Math.max(0, wall-3)); if (t > b.t) b = { t, yaw: y }; } return b; };
  T.enemies = () => W.actors.filter(a => a.team === 'choir' && !a.dead);
  // wait out a death: the hero module takes a few seconds to bring her back
  T.revive = () => { const n = T.n('respawn'); for (let i = 0; i < 1200 && (T.n('respawn') === n || W.state !== 'play'); i++) game.step(DT); if (W.state !== 'play') W.state = 'play'; T.moved = true; };
  // nobody about, and nobody remembering anything: encounters are switched off until T.wild()
  T.calm = secs => { T.clear(); for (const e of W.ai.encounters ?? []) if (e.state === 'wait') { e.state = 'off'; e.tested = true; } const h = W.hero; for (let i = 0; i < (secs ?? 0)/DT; i++) game.step(DT); }; T.wild = () => { for (const e of W.ai.encounters ?? []) if (e.tested) { e.state = 'wait'; e.tested = false; } };
  T.clear = () => { if (W.ai.clearAll) W.ai.clearAll(); else for (let i = W.actors.length-1; i >= 0; i--) if (W.actors[i] !== H) W.actors.splice(i, 1); };

  // ---- watching for broken things while playing. Returns a function to call for the verdict
  // The hero module fetches you back when you are 26 m outside, so 30 m is really gone.
  T.guard = ({ label = '', every = 1, bounds = 30 } = {}) => {
    let born = T.n('respawn'), back = 0; const g = { bad: {}, steps: 0, minY: 1e9, maxSpeed: 0, maxStepMove: 0, stale: 0 }, [x0, z0, x1, z1] = W.city.bounds, low = -30; let prev = new WeakMap(); /* weak, or this test itself keeps every body that ever lived */
    const flag = (k, d) => { const b = g.bad[k] ??= { n: 0, first: `${d}, at ${r1(W.time)} s, mission ${W.story?.X?.run?.on?.id ?? 'none'}, last events: ${T.trail.join(', ')}` }; b.n++; };
    let one = null; T.watch = () => { // the hero on every frame: further than her speed before and after allows, plus the reach of a step up or a lunge, is a jump nobody can follow
      if (!T.moved && one && born === T.n('respawn')) { const m = dist(one.p, H.p), lim = Math.max(one.v, Math.hypot(...H.v))*DT*1.5+2.2; if (m > lim) flag('moved further in one step than its speed allows', `hero ${r2(m)} m in one frame, ${at(one.p)} to ${at(H.p)}, state ${one.s} to ${H.state}, doing ${H.act?.name ?? H.act?.kind ?? (H.act ? 'an act' : 'nothing')}`); } one = { p: [...H.p], v: Math.hypot(...H.v), s: H.state };
      if (H.move?.S?.kin && !['ledge', 'perch'].includes(H.state)) { if (++g.stale === 3) flag('an interrupted climb is still waiting to go on', `state ${H.state}, doing ${H.act?.name ?? 'nothing'}, ${H.move.S.kin.kind}: the next ledge would throw him to ${at([H.move.S.kin.x1, H.move.S.kin.y1, H.move.S.kin.z1])}`); } else g.stale = 0;
      if (g.steps++ % every) return; if (T.moved || born !== T.n('respawn')) { if (born !== T.n('respawn')) back = 3; else prev.delete(H); one = null; T.moved = false; born = T.n('respawn'); } if (back > 0) { back--; prev = new WeakMap(); } /* what he carries, and the machines, are set back with him, a frame or two later */
      for (const a of W.actors) { const who = a === H ? 'hero' : `${a.figure} ${a.id}`; if (!finite(a.p) || !finite(a.v) || !finite(a.yaw)) { flag('numbers that are not finite', `${who} p ${a.p} v ${a.v} yaw ${a.yaw} state ${a.state}`); continue; } if (a.hidden) continue;
        if (a.p[1] < low) flag('fell out of the world', `${who} ${at(a.p)} state ${a.state}`); const R = a === W.hero ? W.city.reach : null; if (a.p[0] < (R ? R[0] : x0)-bounds || a.p[0] > (R ? R[2] : x1)+bounds || a.p[2] < (R ? R[1] : z0)-bounds || a.p[2] > (R ? R[3] : z1)+bounds) flag('left the district', `${who} ${at(a.p)}`);
        if (!Number.isFinite(a.hp)) flag('health is not a number', `${who} ${a.hp}`); else if (a.hp > a.maxHp+1e-6) flag('health above the maximum', `${who} ${a.hp}`);
        const q = prev.get(a); if (q) { const m = dist(q.p, a.p), sp = Math.hypot(...a.v), lim = Math.max(3.5, Math.max(sp, q.v ?? 0)*DT*every*3+1.5); if (m > lim && a !== H && !g.jumpOk?.(a, q.p)) flag('moved further in one step than its speed allows', `${who} ${at(q.p)} to ${at(a.p)}, state ${q.s} to ${a.state}, doing ${a.act?.name ?? a.act?.kind ?? (a.act ? 'an act' : 'nothing')}`); q.v = sp; q.s = a.state; q.p[0] = a.p[0]; q.p[1] = a.p[1]; q.p[2] = a.p[2]; } else prev.set(a, { p: [...a.p], v: Math.hypot(...a.v) }); }
      if ('lumen' in H && (!Number.isFinite(H.lumen) || H.lumen < -1e-6 || H.lumen > 100.001)) flag('Lumen outside 0 to 100', H.lumen);
      if (!finite(W.cam.p) || !finite(W.cam.dir) || !Number.isFinite(W.cam.fov)) flag('camera is not finite', `${W.cam.p} ${W.cam.dir} ${W.cam.fov}`); else if (W.cam.fov < .3 || W.cam.fov > 2.4) flag('field of view is unusable', W.cam.fov);
      g.minY = Math.min(g.minY, H.p[1]); g.maxSpeed = Math.max(g.maxSpeed, Math.hypot(...H.v)); };
    g.report = (names = ['numbers that are not finite', 'fell out of the world', 'left the district', 'moved further in one step than its speed allows', 'health is not a number', 'camera is not finite', 'field of view is unusable']) => { T.watch = null; for (const n of new Set([...names, ...Object.keys(g.bad)])) { const b = g.bad[n]; T.ok(`${label}no: ${n}`, !b, b ? `${b.n} times, first ${b.first}` : ''); } };
    return g; };
  // is a point inside a solid box (with a margin)?
  T.inside = (p, m = .02) => { let r = null; W.city.solid.near(p[0], p[2], .5, b => { const x = p[0]-b.c[0], z = p[2]-b.c[2], lx = x*b.cos-z*b.sin, lz = x*b.sin+z*b.cos; if (Math.abs(lx) < b.h[0]-m && Math.abs(lz) < b.h[2]-m && Math.abs(p[1]-b.c[1]) < b.h[1]-m) r = b; }); return r; };
  // names WebGL programs, so draw calls can be shown by who made them
  T.probe = window.__probe; if (T.probe && !T.probe.names) { T.probe.names = new Map(); const use = W.G.use; W.G.use = (a, b) => { if (a?.p) T.probe.names.set(a.p, a.name); return use(a, b); }; }
  return T;
}
