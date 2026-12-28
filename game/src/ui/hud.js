// What is on screen while playing. Nothing stays longer than it is needed.
// The gauge, the target mark and the stealth arc share one shape: his helmet, two curved halves around a line of light.
import { clamp, damp, smooth } from '../engine/math.js';
const DONE = { post: 'open', look: 'lit', find: 'done' };      // marks of the open city that need no pointing at any more
import { strokes } from './night.js';
const SIDE = 'M-16 103C-36 96 -48 73 -48 46C-48 21 -35 3 -16 -2', OTHER = 'M16 103C36 96 48 73 48 46C48 21 35 3 16 -2';
// opacity that eases, and really leaves when it reaches nothing
export const fader = (el, up = 9, down = 5) => { let v = 0, shown = 0; const F = { el, get v() { return v; }, to(t, dt) { v = dt ? damp(v, t, t > v ? up : down, dt) : v; if (Math.abs(v-t) < .012) v = t; const q = Math.round(v*50)/50; if (q !== shown) { if (!shown !== !q) el.style.visibility = q ? 'visible' : 'hidden'; el.style.opacity = shown = q; } return shown; }, cut(t) { v = t; F.to(t, 0); } }; return F; };
export function createHud(W, root, keys) {
  const box = document.createElement('div'); box.className = 'hud'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<div class="edge"></div><div class="gauge"><svg viewBox="-42 -3 84 106"><g transform="scale(.8 1)"><path class="shell" d="${SIDE}"/><path class="shell" d="${OTHER}"/><path class="life" pathLength="100" stroke-dasharray="100 300" d="${SIDE}"/><path class="life" pathLength="100" stroke-dasharray="100 300" d="${OTHER}"/></g><path class="over" pathLength="100" stroke-dasharray="0 300" d="M-22 112C-50 106 -58 78 -58 46C-58 18 -46 -4 -22 -10"/><path class="over" pathLength="100" stroke-dasharray="0 300" d="M22 112C50 106 58 78 58 46C58 18 46 -4 22 -10"/><path class="tube" d="M0 95V6"/><path class="glow" pathLength="100" stroke-dasharray="0 300" d="M0 95V6"/><path class="lum" pathLength="100" stroke-dasharray="100 300" d="M0 95V6"/></svg></div>
<canvas class="arc"></canvas><canvas class="aim"></canvas>${'<div class="blow"><b></b></div>'.repeat(3)}${'<div class="place"><b></b><i></i></div>'.repeat(3)}<div class="boss"><b></b><div><i class="hurt"></i><i class="hp"></i><s></s><s></s><s></s></div><u></u></div><div class="race"><b></b><span></span><i></i><i></i><i></i></div><div class="power"><i></i><b></b><span></span></div><div class="held"><i></i><b></b><svg viewBox="-1.1 -1.1 2.2 2.2"><path/></svg><span></span></div><p class="goal"><i></i><span></span><b></b></p><p class="ask"></p><p class="hint"><i></i><span></span><u></u></p><p class="fps"></p>`;
  root.append(box); const $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)];
  const gauge = fader($('.gauge')), arc = fader($('.arc'), 6, 3), aim = fader($('.aim'), 16, 12), goal = fader($('.goal'), 5, 2.5), ask = fader($('.ask'), 14, 12), hint = fader($('.hint'), 6, 6), edge = fader($('.edge'), 8, 3), fps = fader($('.fps'), 20, 20), blows = all('.blow').map(e => ({ f: fader(e, 30, 20), bar: e.firstChild, now: false, kind: '' })), places = all('.place').map(e => ({ el: e, f: fader(e, 6, 4), text: e.firstChild, far: -1, kind: '', bare: false }));
  let w = 0, h = 0, u = 1; const dpr = Math.min(devicePixelRatio || 1, 2), pen = (el, cw, ch) => { el.width = Math.ceil(cw*dpr*u); el.height = Math.ceil(ch*dpr*u); const c = el.getContext('2d'); c.setTransform(dpr*u, 0, 0, dpr*u, 0, 0); c.lineCap = 'round'; return c; };
  let ac, mc, arcWas = -1; const fit = () => { w = innerWidth; h = innerHeight; u = clamp(Math.min(w/1440, h/900), .42, 2.2); ac = pen(arc.el, 200, 74); mc = pen(aim.el, 220, 220); arcWas = -1; }; fit(); addEventListener('resize', fit);      // u is the same unit as --u in style.js

  // where a point in the world lands on screen this very frame, without waiting for the next matrix
  const B = { r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], k: 1 }, S = { x: 0, y: 0, z: 0, s: 0 };
  function basis() { const c = W.cam, d = c.dir, l = Math.hypot(d[0], d[1], d[2]) || 1, f = B.f, r = B.r, u = B.u; f[0] = d[0]/l; f[1] = d[1]/l; f[2] = d[2]/l; const m = Math.hypot(f[0], f[2]) || 1; let rx = -f[2]/m, rz = f[0]/m, ux = -rz*f[1], uy = rz*f[0]-rx*f[2], uz = rx*f[1]; const a = Math.cos(c.roll || 0), b = Math.sin(c.roll || 0); u[0] = ux*a+rx*b; u[1] = uy*a; u[2] = uz*a+rz*b; r[0] = rx*a-ux*b; r[1] = -uy*b; r[2] = rz*a-uz*b; B.k = h/2/Math.tan(c.fov/2); }
  function spot(x, y, z) { const p = W.cam.p, dx = x-p[0], dy = y-p[1], dz = z-p[2], q = dx*B.f[0]+dy*B.f[1]+dz*B.f[2], k = B.k/Math.max(.2, Math.abs(q)); S.z = q; S.s = k; S.x = w/2+(dx*B.r[0]+dy*B.r[1]+dz*B.r[2])*k; S.y = h/2-(dx*B.u[0]+dy*B.u[1]+dz*B.u[2])*k; return q > .2; }

  // ---- gauge
  const life = all('.life'), lum = $('.lum'), glow = $('.glow'); let seenL = -1, seenH = -1, sL = 0, sH = 100, wake = 0, lastL = 0;
  function drawGauge(H, dt, busy) {
    const l = clamp((H.lumen ?? 0)/100)*100, p = clamp((H.hp ?? 100)/(H.maxHp || 100))*100; sL = damp(sL, l, 14, dt); sH = damp(sH, p, 10, dt); if (Math.abs(l-lastL) > 1.5) { lastL = l; wake = 4; } if (p < 99) wake = Math.max(wake, 1); if (busy) wake = Math.max(wake, 2); if (l < 25) wake = Math.max(wake, .5); wake -= dt;
    if (!gauge.to(wake > 0 ? 1 : 0, dt)) return; const a = Math.round(sL*2)/2, b = Math.round(sH*2)/2;
    if (a !== seenL) { seenL = a; lum.style.strokeDasharray = a+' 300'; glow.style.strokeDasharray = a+' 300'; gauge.el.classList.toggle('dry', a < 12); }
    if (b !== seenH) { seenH = b; for (const e of life) e.style.strokeDasharray = b+' 300'; gauge.el.classList.toggle('low', b < 34); }
  }

  // ---- stealth: a lid that is nearly flat when he is hidden and lifts into an arc when he can be seen.
  // Amber grows from the middle as somebody grows sure; a tick above shows where they are.
  const ticks = []; let open = 1, sure = 0, arcWait = 0;
  function drawArc(H, dt, fight) {
    let near = false, most = 0; ticks.length = 0; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || a.state === 'down') continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = Math.hypot(dx, dz); if (d > 34) continue; near = true; const s = clamp(a.alert ?? 0); if (s > most) most = s; if (s > .06 && ticks.length < 12) ticks.push(clamp(Math.atan2(dx*B.r[0]+dz*B.r[2], dx*B.f[0]+dz*B.f[2])/2.4, -1, 1), s); }
    const want = near && !fight && (H.crouch || most > .04 || (H.stealth ?? 0) > .35); arcWait = want ? 1.4 : arcWait-dt; if (!arc.to(arcWait > 0 && !fight && !U.titled && boss.left <= 0 && !W.world?.run && race.hold <= 0 ? 1 : 0, dt)) return;
    open = damp(open, 1-clamp(H.stealth ?? 0), 7, dt); sure = damp(sure, most, 9, dt); let sum = Math.round(open*60)+Math.round(sure*60)*100; for (let i = 0; i < ticks.length; i++) sum += Math.round((ticks[i]+2)*30)*(i*7919+10007); if (sum === arcWas) return; arcWas = sum; ac.clearRect(0, 0, 200, 74); const half = 74, rise = 4+open*21, y = 48, path = (k, up = 0) => { ac.beginPath(); for (let i = -10; i <= 10; i++) { const t = i/10*k; ac[i === -10 ? 'moveTo' : 'lineTo'](100+t*half, y-rise*(1-t*t)-up); } };
    ac.lineWidth = 9; ac.strokeStyle = 'rgba(5,20,25,.8)'; path(1); ac.stroke(); ac.lineWidth = 3.2+open*1.2; ac.strokeStyle = `rgba(243,237,226,${(.74+open*.26).toFixed(2)})`; path(1); ac.stroke();
    if (sure > .02) { ac.lineWidth = 5; ac.strokeStyle = sure > .92 ? '#ff8169' : '#ffb45c'; path(Math.min(1, sure)); ac.stroke(); }
    for (let i = 0; i < ticks.length; i += 2) { const t = ticks[i], x = 100+t*half, y0 = y-rise*(1-t*t)-8; ac.beginPath(); ac.moveTo(x, y0); ac.lineTo(x, y0-5-ticks[i+1]*7); ac.lineWidth = 7; ac.strokeStyle = 'rgba(5,20,25,.6)'; ac.stroke(); ac.lineWidth = 3.4; ac.strokeStyle = ticks[i+1] > .92 ? '#ff8169' : '#ffb45c'; ac.stroke(); }
  }

  // ---- a boss: one line of light that closes from both ends. What was just taken off it stays in coral for a moment
  const bossEl = $('.boss'), bossF = fader(bossEl, 5, 2.5), bossName = $('.boss b'), bossHp = $('.boss .hp'), bossHurt = $('.boss .hurt'), bossOpen = $('.boss u'), bossCuts = all('.boss s'), boss = { d: null, left: 0, hp: 1, slow: 1, wait: 0, name: '', cuts: '', phase: 0, flash: 0 };
  const sx = (e, v) => { const t = v.toFixed(3); if (e.was !== t) e.style.transform = `scaleX(${e.was = t})`; };
  function drawBoss(dt) { boss.left -= dt; const d = boss.d; if (!bossF.to(boss.left > 0 && d && !U.titled ? 1 : 0, dt)) { boss.slow = boss.hp = 1; boss.phase = 0; return; } const hp = clamp(d.hp ?? 1); if (hp < boss.hp-.001) boss.wait = .5; boss.hp = hp; if ((boss.wait -= dt) < 0) boss.slow = Math.max(hp, damp(boss.slow, hp, 5, dt)); if (hp > boss.slow) boss.slow = hp; if ((d.phase ?? 0) !== boss.phase) { boss.phase = d.phase ?? 0; boss.flash = 1; }
    if (d.name !== boss.name) bossName.textContent = boss.name = d.name; const n = d.phases ?? 1, key = d.marks ? d.marks.join() : String(n); if (key !== boss.cuts) { boss.cuts = key; const m = d.marks ?? Array.from({ length: n-1 }, (_, i) => (i+1)/n); bossCuts.forEach((e, i) => { e.style.display = m[i] ? '' : 'none'; e.style.width = (m[i] ?? 0)*100+'%'; }); }
    sx(bossHp, hp); sx(bossHurt, boss.slow); const open = clamp(d.open ?? 0); sx(bossOpen, open); boss.flash = Math.max(0, boss.flash-dt*1.4); const lit = open >= 1 || (boss.flash > 0 && !W.settings.reduceMotion); if (lit !== boss.lit) bossEl.classList.toggle('lit', boss.lit = lit); }

  // ---- a lamp run (W.world.run): the clock, the next lamp, and the three wicks that burn down as the time does
  const raceF = fader($('.race'), 8, 2), raceTime = $('.race b'), raceGate = $('.race span'), wicks = all('.race i'), race = { t: -1, gate: -1, wicks: -1, hold: 0 };
  const wick = n => { race.wicks = n; for (let i = 0; i < 3; i++) wicks[i].classList.toggle('out', i >= n); };
  function drawRace(dt) { const r = W.world?.run; race.hold -= dt; if (r) race.hold = 0; if (!raceF.to(r || race.hold > 0 ? 1 : 0, dt) || !r) return; const t = Math.floor((r.t ?? 0)*10); if (t !== race.t) { race.t = t; const s = Math.floor(t/10); raceTime.textContent = `${Math.floor(s/60)}:${s%60 < 10 ? '0' : ''}${s%60}.${t%10}`; } if (r.gate !== race.gate) { race.gate = r.gate; const s = r.run?.best > 0 && r.gate > 1 ? r.split ?? 0 : 0; raceGate.textContent = `Lamp ${Math.min(r.gate, r.of)} of ${r.of}${Math.abs(s) < .05 ? '' : `, ${Math.abs(s).toFixed(1)} s ${s < 0 ? 'ahead' : 'behind'}`}`; } if (r.wicks !== race.wicks) wick(r.wicks); }

  // the end of a run stays on the clock for a moment. Its words and those of a lit post are already in large letters, so the same news does not stand in the corner as well
  W.on('world', d => { const run = d?.kind === 'run' && d.state === 'done'; if (!run && !(d?.kind === 'post' && d.state === 'open')) return; U.objective({ text: '', state: 'done' }); if (!run) return; const s = Math.round((d.time ?? 0)*10)/10; race.t = race.gate = -1; race.hold = 3.6; raceTime.textContent = `${Math.floor(s/60)}:${(s%60).toFixed(1).padStart(4, '0')}`; raceGate.textContent = d.first ? 'First time through' : d.better ? 'Your best yet' : `Your best is ${(d.best ?? 0).toFixed(1)} s`; wick(d.wicks ?? 0); });

  // ---- the power of the suit he wears (W.suits.power): there for a while after a change, while it fills again, a moment once it is full, and with the sense view
  const powerF = fader($('.power'), 8, 3), powerBar = $('.power i'), powerKey = $('.power b'), powerName = $('.power span'), pow = { name: '', left: 0, k: -1 };
  function drawPower(H, dt) { const q = W.suits?.power; pow.left -= dt; if (q && q.name !== pow.name) { pow.name = q.name; powerName.textContent = q.name; pow.left = 7; } const pad = !!W.input.pad; if (q && pad !== pow.pad) { pow.pad = pad; powerKey.innerHTML = keys.glyph('power', pad ? 'pad' : 'keys'); } if (!q) pow.name = ''; const k = q ? Math.round(clamp(q.ready ?? 1)*60)/60 : pow.k; if (q && (k < 1 || q.on)) pow.left = Math.max(pow.left, 2.4); if (!powerF.to(q && !U.titled && (pow.left > 0 || W.input.down('sense')) ? 1 : 0, dt)) return; if (k !== pow.k) { pow.k = k; powerBar.style.transform = `scaleX(${k.toFixed(3)})`; powerF.el.classList.toggle('full', k >= 1); } const short = (H.lumen ?? 100) < (q?.cost ?? 0); if (short !== pow.short) powerF.el.classList.toggle('short', pow.short = short); }

  // ---- the tool in hand, beside the gauge: only while it matters. The ring he picks from is drawn in the world by src/gear
  const toolEl = $('.held'), toolF = fader(toolEl, 9, 4), toolFill = $('.held i'), toolKey = $('.held b'), toolName = $('.held span'), toolSign = $('.held path'), over = all('.over'), tool = { left: 0, id: '', short: false, wait: '', over: -1, on: false };
  W.on('gear', e => { if (e && e.id !== 'ring') tool.left = 3.2; });
  function drawTool(H, dt) { const G = W.gear, T = G?.tools; if (!T) return; const id = G.aiming?.id ?? G.aiming ?? G.current?.id ?? G.current; let i = 0; while (i < T.length && T[i].id !== id) i++; const t = T[i]; tool.left -= dt; if (G.aiming) tool.left = Math.max(tool.left, .4);
    if (toolF.to(t && t.have !== false && tool.left > 0 && !((G.ring?.on ?? 0) > .1) ? 1 : 0, dt) && t) { if (t.id !== tool.id) { tool.id = t.id; toolKey.textContent = i+1; const n = t.name ?? t.id; toolName.textContent = n[0].toUpperCase()+n.slice(1).toLowerCase(); toolSign.setAttribute('d', strokes(G.signs?.[t.id])); } const w = (1-clamp(t.wait ?? 0)).toFixed(2); if (w !== tool.wait) toolFill.style.transform = `scaleX(${tool.wait = w})`; const s = (H.lumen ?? 0) < (t.cost ?? 0); if (s !== tool.short) toolEl.classList.toggle('short', tool.short = s); }
    const run = G.over ?? 0, k = Math.round((run > 0 ? run : G.charge ?? 0)*50)*2; if (k !== tool.over) { tool.over = k; for (const e of over) e.style.strokeDasharray = k+' 300'; } const on = run > 0 || k >= 100; if (on !== tool.on) gauge.el.classList.toggle('full', tool.on = on); if (on) wake = Math.max(wake, .5); }

  // ---- target: the two halves close as the beat comes and meet on it
  let held = null, ax = 0, ay = 0, ah = 0;
  const pick = H => { let best = null, s0 = 1e9; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || a.state === 'down' || (a.alert ?? 0) < .5) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = Math.hypot(dx, dz); if (d > 7.5 || Math.abs(a.p[1]-H.p[1]) > 4) continue; const s = d-(dx*B.f[0]+dz*B.f[2])/(d+.01)*3-(a === held ? 1.2 : 0); if (s < s0) { s0 = s; best = a; } } return best; };
  function half(lw, c, gap, x) { mc.lineWidth = lw; mc.strokeStyle = c; for (let s = -1; s < 2; s += 2) { const a = 110+s*(gap+x*.62), b = 110+s*(gap+x); mc.beginPath(); mc.moveTo(a, 110-ah*.8); mc.bezierCurveTo(110+s*(gap+x*.9), 110-ah*.6, b, 110-ah*.35, b, 110-ah*.06); mc.bezierCurveTo(b, 110+ah*.3, 110+s*(gap+x*.88), 110+ah*.6, a, 110+ah*.8); mc.stroke(); } }
  function drawAim(H, dt) {
    const t = !(fight || W.combat?.engaged) ? null : W.combat?.target !== undefined ? W.combat.target : pick(H), ok = t && !t.dead && !t.hidden && spot(t.p[0], t.p[1]+(t.h ?? 1.7)*.56, t.p[2]) && S.x > -40 && S.x < w+40;
    if (ok) { const size = clamp((t.h ?? 1.7)*S.s*.56/u, 24, 84), jump = t !== held; held = t; ax = jump && aim.v < .1 ? S.x : damp(ax, S.x, 40, dt); ay = jump && aim.v < .1 ? S.y : damp(ay, S.y, 40, dt); ah = jump && aim.v < .1 ? size : damp(ah, size, 20, dt); } else held = null;
    if (!aim.to(ok ? 1 : 0, dt)) return; aim.el.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0)`; const b = W.beat, ph = b ? b.phase%1 : 0, on = b ? Math.max(smooth(.84, .97, ph), 1-smooth(.06, .2, ph)) : 0, gap = 5+(b ? (1-smooth(0, 1, ph))*(1-(1-smooth(.02, .22, ph)))*22 : 6), x = ah*.62;
    mc.clearRect(0, 0, 220, 220); half(7, 'rgba(5,20,25,.55)', gap, x); half(2.6+on*1.8, on > .5 ? '#ffb45c' : 'rgba(243,237,226,.88)', gap, x);
  }

  // ---- blows about to land: a falling line over whoever throws it, white when it is time to parry. Cyan can be parried, pale gold only at the
  // last moment, and a hollow coral one not at all. Off screen it moves to the edge and points out.
  function drawBlows(H, dt) {
    const T = W.combat?.threats?.(H), n = T ? Math.min(T.length, 3) : 0; for (let i = 0; i < 3; i++) { const o = blows[i], q = i < n ? T[i] : null; if (!q || !q.from || q.t > 1) { o.f.to(0, dt); continue; }
      const a = q.from, front = spot(a.p[0], a.p[1]+(a.h ?? 1.7)+.28, a.p[2]), kind = q.parry ?? 'yes', now = kind !== 'no' && q.t < (kind === 'perfect' ? .15 : .24), m = 34*u, out = !front || S.x < m || S.x > w-m || S.y < 40*u || S.y > h-m; let x = S.x, y = S.y, turn = 0; if (out) { let dx = S.x-w/2, dy = S.y-h/2; if (!front) { dx = -dx; dy = Math.abs(dy)+h*.2; } const k = Math.min((w/2-m)/Math.max(1, Math.abs(dx)), (h/2-m)/Math.max(1, Math.abs(dy))); x = w/2+dx*k; y = h/2+dy*k; turn = Math.atan2(dy, dx)-Math.PI/2; }
      o.f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${turn.toFixed(2)}rad)`; o.bar.style.transform = now ? 'scale(1.7,.5)' : `scaleY(${clamp(q.t/.8, .16, 1).toFixed(2)})`; if (kind !== o.kind) o.f.el.dataset.k = o.kind = kind; if (now !== o.now) { o.now = now; o.f.el.classList.toggle('now', now); } o.f.to(1, dt); }
  }

  // ---- one line of objective with its place and its clock if it has them, one hint, one prompt in the world
  const goalText = $('.goal span'), goalBar = $('.goal i'), goalTime = $('.goal b'), hintText = $('.hint span'), hintBar = $('.hint u'), P = { text: '', loose: false, left: 0, over: true, where: null, show: 0, around: 0, clock: 0, secs: -1, hint: '', askKey: '', askLeft: 0, askRank: -1, askFrom: null, askFor: 0, askHalf: 0, at: null }; let fight = false, grow = 1, done = 0, tick = 0, wantHint = false;
  // Places: the one he is sent to stays for as long as the errand lasts. The others show while he looks around with the sense, and for a moment when they are new.
  // In the middle of the picture a mark is only a thread of light, without its number, and in a fight there is none at all.
  function mark(o, q, on, kind, tell, H, dt, edge) {
    if (U.titled) on = false; if (!on && o.f.v === 0) return; let x = 0, y = 0, d = 0; if (q) { d = Math.hypot(q[0]-H.p[0], q[1]-H.p[1], q[2]-H.p[2]); const front = spot(q[0], q[1]+(kind === 'log' ? .6 : 3), q[2]), m = 46*u; x = S.x; y = S.y; if (d < 9 && kind !== 'log') on = false; if (!front) { x = w-x; y = h*.6; if (x > m && x < w-m) x = x < w/2 ? m : w-m; } if (!edge && (!front || x < m || x > w-m || y < 0 || y > h)) on = false; x = clamp(x, m, w-m); y = clamp(y, 96*u, h-150*u); }
    if (!o.f.to(on && q ? 1 : 0, dt) || !q) return; o.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; if (kind !== o.kind) o.el.dataset.k = o.kind = kind; const bare = !tell && Math.abs(x-w/2) < w/6 && Math.abs(y-h/2) < h/6; if (bare !== o.bare) o.el.classList.toggle('bare', o.bare = bare); const r = Math.round(d); if (r !== o.far) { o.far = r; o.text.textContent = r+' m'; } }
  const known = new Set(), near = [null, null]; function drawPlaces(H, dt) { const st = W.story, M = st?.marks, on = !!st?.now; P.show -= dt; P.around -= dt; let goalAt = P.where, kind = 'goal'; const R = W.roam?.on ? W.roam : null; if (R) { goalAt = R.focus?.spot?.p ?? null; kind = 'event'; } near[0] = near[1] = null; let d0 = 1e9, d1 = 1e9; const look = W.input.down('sense') || P.around > 0;
    if (R) { if (look) for (const m of R.spots ?? []) { if (!m?.p || m === R.focus?.spot || m.kind === 'foe' || m.state === 'won' || m.state === 'lost' || m.state === 'rumour') continue; const d = Math.hypot(m.p[0]-H.p[0], m.p[2]-H.p[2]); if (d < d0) { near[1] = near[0]; d1 = d0; near[0] = m; d0 = d; } else if (d < d1) { near[1] = m; d1 = d; } } }
    else if (M) for (const m of M) { if (!m?.p) continue; if (m.kind === 'goal') { if (on) goalAt = m.p; continue; } if (m.kind === 'call' && !on) { goalAt = m.p; kind = 'call'; continue; } if (m.kind === 'event' && !known.has(m.id)) { known.add(m.id); P.around = Math.max(P.around, 7); } const d = Math.hypot(m.p[0]-H.p[0], m.p[2]-H.p[2]); if (m.kind === 'log' ? d > 70 : on && m.kind === 'call') continue; if (d < d0) { near[1] = near[0]; d1 = d0; near[0] = m; d0 = d; } else if (d < d1) { near[1] = m; d1 = d; } }
    if (look && !on && !R && W.world?.marks) for (const m of W.world.marks) { if (!m?.p || !m.known || m.kind === 'trouble' || DONE[m.kind] === m.state) continue; const d = Math.hypot(m.p[0]-H.p[0], m.p[2]-H.p[2]); if (d > 220) continue; if (d < d0) { near[1] = near[0]; d1 = d0; near[0] = m; d0 = d; } else if (d < d1) { near[1] = m; d1 = d; } }
    mark(places[0], goalAt, !!goalAt && (on || R || kind === 'call' || P.show > 0) && (!fight || P.clock > 0), kind, P.show > 0, H, dt, true); for (let i = 0; i < 2; i++) { const m = near[i]; mark(places[i+1], m?.p, !!m && look && !fight, R ? 'event' : m?.kind ?? '', true, H, dt, false); } }
  const U = {
    box, spot, S, basis, titled: false, get goal() { return P.over ? '' : P.text; }, get fighting() { return fight; },
    // d: { text, state: 'start'|'done'|'failed', p: place, secs: time left }. Only the text is needed. With a clock it stays until it is over
    // While a mission runs its goal stays: what the ward's own street fights announce (their ids are numbers) does not replace it
    objective(d) { if (W.story?.now && typeof d?.id === 'number') return; const t = d?.text ?? ''; P.text = t; P.over = d?.state === 'done' || d?.state === 'failed'; P.loose = typeof d?.id === 'number'; P.where = P.over ? null : d?.p ?? null; P.clock = P.over ? 0 : d?.secs ?? 0; P.show = P.where ? 9 : 0; P.secs = -1; goal.el.dataset.k = P.over ? d.state : ''; goalTime.textContent = ''; P.left = t ? P.over ? 5 : 8 : 0; if (t) { goalText.textContent = t; grow = 0; } },
    recall(secs = 6) { if (P.text && !P.over) { P.left = Math.max(P.left, secs); P.show = Math.max(P.show, secs+2); } P.around = Math.max(P.around, secs+2); },
    hint(html) { if (html === P.hint) return; if (html) { P.hint = html; hintText.innerHTML = html; done = 0; hintBar.style.transform = 'scaleY(0)'; } wantHint = !!html; if (!html) P.hint = ''; },
    // the same object on every frame of the fight: { name, hp 0..1, phases, phase, marks, open 0..1 }
    boss(d) { boss.d = d; boss.left = .5; }, get bossOn() { return boss.left > 0; },
    learned() { done = .001; },                                                                                 // the line beside the hint fills, then it goes
    // one prompt at a time. What combat offers goes before anything else, and stands above the mark on the same person
    ask(html, p, rank = 0, actor = null) { if (rank < P.askRank) return; P.askRank = rank; P.askNext = html; P.at = p; P.askFrom = actor; P.askLeft = .2; },
    clear() { for (const f of [gauge, arc, aim, goal, ask, hint, edge]) f.cut(0); for (const o of blows) o.f.cut(0); for (const o of places) o.f.cut(0); wake = 0; bossF.cut(0); raceF.cut(0); race.hold = 0; powerF.cut(0); pow.name = ''; toolF.cut(0); boss.left = tool.left = 0; },
    update(dt, playing) {
      const H = W.hero; if (!H) return; box.style.display = playing ? '' : 'none'; if (!playing) return; basis(); let hot = false; for (const a of W.actors) if (a.team === 'choir' && !a.dead && (a.alert ?? 0) >= .95 && Math.abs(a.p[0]-H.p[0])+Math.abs(a.p[2]-H.p[2]) < 40) { hot = true; break; } fight = hot;
      drawGauge(H, dt, hot); drawArc(H, dt, hot); drawAim(H, dt); drawBlows(H, dt); drawBoss(dt); drawRace(dt); drawPower(H, dt); drawTool(H, dt);
      const hp = clamp((H.hp ?? 100)/(H.maxHp || 100)); edge.to(W.fx?.lowHealth ? 0 : Math.round(smooth(.62, .08, hp)*40)/40, dt);
      if (P.clock > 0) { P.clock = Math.max(0, P.clock-W.dt); P.left = P.show = .5; const s = Math.ceil(P.clock); if (s !== P.secs) { P.secs = s; goalTime.textContent = `${Math.floor(s/60)}:${s%60 < 10 ? '0' : ''}${s%60}`; if (s < 16) goal.el.dataset.k = 'late'; } }
      drawPlaces(H, dt); P.left -= dt; if (P.loose && P.where && P.left <= 0 && Math.hypot(P.where[0]-H.p[0], P.where[2]-H.p[2]) > 110) { P.over = true; P.where = null; }      // a fight he has walked away from is no longer the goal
      if (goal.to(!P.text ? 0 : P.left > 0 || (!P.over && W.input.down('sense')) ? 1 : P.over ? 0 : .7, dt) && grow < 1) { grow = Math.min(1, grow+dt*3.2); goalBar.style.transform = `scaleY(${(1-(1-grow)**3).toFixed(3)})`; }
      if (done) { done = Math.min(1, done+dt*4); hintBar.style.transform = `scaleY(${done.toFixed(2)})`; } hint.to(wantHint ? 1 : 0, dt);
      P.askLeft -= dt; P.askRank = -1; if (P.askLeft > 0 && P.at && spot(P.at[0], P.at[1], P.at[2])) { if (P.askNext !== P.askKey || P.askFor !== w) { ask.el.innerHTML = P.askKey = P.askNext; P.askFor = w; P.askHalf = ask.el.offsetWidth/2+10*u; } let x = S.x, y = S.y; if (P.askFrom && P.askFrom === held && aim.v > .1) { x = ax; y = Math.min(y, ay-(ah*.8+9)*u); } ask.el.style.transform = `translate3d(${clamp(x, P.askHalf, w-P.askHalf).toFixed(1)}px,${clamp(y, 60*u, h-150*u).toFixed(1)}px,0) translate(-50%,-100%)`; ask.to(1, dt); } else ask.to(0, dt);
      if (W.settings.showFps) { fps.to(1, 1); if ((tick -= dt) < 0) { tick = .25; const s = W.stats; fps.el.textContent = `${Math.round(s.fps)} fps, ${s.ms.toFixed(1)} ms, ${Math.round(s.scale*100)}% size`; } } else fps.to(0, 1);
    } };
  return U;
}
