// What is on screen while playing. Nothing stays longer than it is needed.
// The gauge, the target mark and the stealth arc share one shape: his helmet, two curved halves around a line of light.
import { clamp, damp, smooth } from '../engine/math.js';
const SIDE = 'M-16 103C-36 96 -48 73 -48 46C-48 21 -35 3 -16 -2', OTHER = 'M16 103C36 96 48 73 48 46C48 21 35 3 16 -2';
export function createHud(W, root) {
  const box = document.createElement('div'); box.className = 'hud'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<div class="edge"></div><div class="gauge"><svg viewBox="-42 -3 84 106"><g transform="scale(.8 1)"><path class="shell" d="${SIDE}"/><path class="shell" d="${OTHER}"/><path class="life" pathLength="100" stroke-dasharray="100 300" d="${SIDE}"/><path class="life" pathLength="100" stroke-dasharray="100 300" d="${OTHER}"/></g><path class="tube" d="M0 95V6"/><path class="glow" pathLength="100" stroke-dasharray="0 300" d="M0 95V6"/><path class="lum" pathLength="100" stroke-dasharray="100 300" d="M0 95V6"/></svg></div>
<canvas class="arc"></canvas><canvas class="aim"></canvas>${'<div class="blow"><b></b></div>'.repeat(4)}<div class="place"><b></b><i></i></div><p class="goal"><i></i><span></span><b></b></p><p class="ask"></p><p class="hint"><i></i><span></span><u></u></p><p class="fps"></p>`;
  root.append(box); const $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)];
  // opacity that eases, and really leaves when it reaches nothing
  const fader = (el, up = 9, down = 5) => { let v = 0, shown = 0; const F = { el, get v() { return v; }, to(t, dt) { v = dt ? damp(v, t, t > v ? up : down, dt) : v; if (Math.abs(v-t) < .012) v = t; const q = Math.round(v*50)/50; if (q !== shown) { if (!shown !== !q) el.style.visibility = q ? 'visible' : 'hidden'; el.style.opacity = shown = q; } return shown; }, cut(t) { v = t; F.to(t, 0); } }; return F; };
  const gauge = fader($('.gauge')), arc = fader($('.arc'), 6, 3), aim = fader($('.aim'), 16, 12), goal = fader($('.goal'), 5, 2.5), place = fader($('.place'), 6, 4), ask = fader($('.ask'), 14, 12), hint = fader($('.hint'), 6, 6), edge = fader($('.edge'), 8, 3), fps = fader($('.fps'), 20, 20), blows = all('.blow').map(e => ({ f: fader(e, 30, 20), bar: e.firstChild, now: false, kind: '' }));
  let w = innerWidth, h = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2), pen = (el, cw, ch) => { el.width = cw*dpr; el.height = ch*dpr; const c = el.getContext('2d'); c.scale(dpr, dpr); c.lineCap = 'round'; return c; };
  const ac = pen(arc.el, 200, 74), mc = pen(aim.el, 220, 220); addEventListener('resize', () => { w = innerWidth; h = innerHeight; });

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
    const want = near && !fight && (H.crouch || most > .04 || (H.stealth ?? 0) > .35); arcWait = want ? 1.4 : arcWait-dt; if (!arc.to(arcWait > 0 && !fight ? 1 : 0, dt)) return;
    open = damp(open, 1-clamp(H.stealth ?? 0), 7, dt); sure = damp(sure, most, 9, dt); ac.clearRect(0, 0, 200, 74); const half = 74, rise = 4+open*21, y = 48, path = (k, up = 0) => { ac.beginPath(); for (let i = -10; i <= 10; i++) { const t = i/10*k; ac[i === -10 ? 'moveTo' : 'lineTo'](100+t*half, y-rise*(1-t*t)-up); } };
    ac.lineWidth = 7; ac.strokeStyle = 'rgba(5,20,25,.6)'; path(1); ac.stroke(); ac.lineWidth = 2+open*1.6; ac.strokeStyle = `rgba(243,237,226,${.45+open*.5})`; path(1); ac.stroke();
    if (sure > .02) { ac.lineWidth = 5; ac.strokeStyle = sure > .92 ? '#ff8169' : '#ffb45c'; path(Math.min(1, sure)); ac.stroke(); }
    for (let i = 0; i < ticks.length; i += 2) { const t = ticks[i], x = 100+t*half, y0 = y-rise*(1-t*t)-8; ac.beginPath(); ac.moveTo(x, y0); ac.lineTo(x, y0-5-ticks[i+1]*7); ac.lineWidth = 7; ac.strokeStyle = 'rgba(5,20,25,.6)'; ac.stroke(); ac.lineWidth = 3.4; ac.strokeStyle = ticks[i+1] > .92 ? '#ff8169' : '#ffb45c'; ac.stroke(); }
  }

  // ---- target: the two halves close as the beat comes and meet on it
  let held = null, ax = 0, ay = 0, ah = 0;
  const pick = H => { let best = null, s0 = 1e9; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || a.state === 'down' || (a.alert ?? 0) < .5) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], d = Math.hypot(dx, dz); if (d > 7.5 || Math.abs(a.p[1]-H.p[1]) > 4) continue; const s = d-(dx*B.f[0]+dz*B.f[2])/(d+.01)*3-(a === held ? 1.2 : 0); if (s < s0) { s0 = s; best = a; } } return best; };
  function drawAim(H, dt) {
    const t = !(fight || W.combat?.engaged) ? null : W.combat?.target !== undefined ? W.combat.target : pick(H), ok = t && !t.dead && !t.hidden && spot(t.p[0], t.p[1]+(t.h ?? 1.7)*.56, t.p[2]) && S.x > -40 && S.x < w+40;
    if (ok) { const size = clamp((t.h ?? 1.7)*S.s*.56, 24, 84), jump = t !== held; held = t; ax = jump && aim.v < .1 ? S.x : damp(ax, S.x, 40, dt); ay = jump && aim.v < .1 ? S.y : damp(ay, S.y, 40, dt); ah = jump && aim.v < .1 ? size : damp(ah, size, 20, dt); } else held = null;
    if (!aim.to(ok ? 1 : 0, dt)) return; aim.el.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0)`; const b = W.beat, ph = b ? b.phase%1 : 0, on = b ? Math.max(smooth(.84, .97, ph), 1-smooth(.06, .2, ph)) : 0, gap = 5+(b ? (1-smooth(0, 1, ph))*(1-(1-smooth(.02, .22, ph)))*22 : 6), x = ah*.62;
    mc.clearRect(0, 0, 220, 220); for (const [lw, c] of [[7, 'rgba(5,20,25,.55)'], [2.6+on*1.8, on > .5 ? '#ffb45c' : 'rgba(243,237,226,.88)']]) { mc.lineWidth = lw; mc.strokeStyle = c; for (const s of [-1, 1]) { mc.beginPath(); mc.moveTo(110+s*(gap+x*.62), 110-ah*.8); mc.bezierCurveTo(110+s*(gap+x*.9), 110-ah*.6, 110+s*(gap+x), 110-ah*.35, 110+s*(gap+x), 110-ah*.06); mc.bezierCurveTo(110+s*(gap+x), 110+ah*.3, 110+s*(gap+x*.88), 110+ah*.6, 110+s*(gap+x*.62), 110+ah*.8); mc.stroke(); } }
  }

  // ---- blows about to land: a falling line over whoever throws it, white when it is time to parry. Cyan can be parried, pale gold only at the
  // last moment, and a hollow coral one not at all. Off screen it moves to the edge and points out.
  function drawBlows(H, dt) {
    const T = W.combat?.threats?.(H), n = T ? Math.min(T.length, 4) : 0; for (let i = 0; i < 4; i++) { const o = blows[i], q = i < n ? T[i] : null; if (!q || !q.from || q.t > 1.4) { o.f.to(0, dt); continue; }
      const a = q.from, front = spot(a.p[0], a.p[1]+(a.h ?? 1.7)+.28, a.p[2]), kind = q.parry ?? 'yes', now = kind !== 'no' && q.t < (kind === 'perfect' ? .15 : .24), m = 34, out = !front || S.x < m || S.x > w-m || S.y < 40 || S.y > h-m; let x = S.x, y = S.y, turn = 0; if (out) { let dx = S.x-w/2, dy = S.y-h/2; if (!front) { dx = -dx; dy = Math.abs(dy)+h*.2; } const k = Math.min((w/2-m)/Math.max(1, Math.abs(dx)), (h/2-m)/Math.max(1, Math.abs(dy))); x = w/2+dx*k; y = h/2+dy*k; turn = Math.atan2(dy, dx)-Math.PI/2; }
      o.f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${turn.toFixed(2)}rad)`; o.bar.style.transform = now ? 'scale(1.7,.5)' : `scaleY(${clamp(q.t/.8, .16, 1).toFixed(2)})`; if (kind !== o.kind) o.f.el.dataset.k = o.kind = kind; if (now !== o.now) { o.now = now; o.f.el.classList.toggle('now', now); } o.f.to(1, dt); }
  }

  // ---- one line of objective with its place and its clock if it has them, one hint, one prompt in the world
  const goalText = $('.goal span'), goalBar = $('.goal i'), goalTime = $('.goal b'), placeText = $('.place b'), hintText = $('.hint span'), hintBar = $('.hint u'), P = { text: '', left: 0, over: true, where: null, show: 0, clock: 0, secs: -1, far: -1, hint: '', askKey: '', askLeft: 0, at: null }; let fight = false, grow = 1, done = 0, tick = 0, wantHint = false;
  function drawPlace(H, dt) { const q = P.where; P.show -= dt; if (!q || (P.show <= 0 && place.v === 0)) return void place.to(0, dt); const d = Math.hypot(q[0]-H.p[0], q[1]-H.p[1], q[2]-H.p[2]), on = P.show > 0 && d > 9 && (!fight || P.clock > 0), front = spot(q[0], q[1]+3, q[2]); let x = S.x, y = S.y; if (!front) { x = w-x; y = h*.6; }
    const m = 46; if (!front && x > m && x < w-m) x = x < w/2 ? m : w-m; if (!place.to(on ? 1 : 0, dt)) return; place.el.style.transform = `translate3d(${clamp(x, m, w-m).toFixed(1)}px,${clamp(y, 96, h-150).toFixed(1)}px,0)`; const r = Math.round(d); if (r !== P.far) { P.far = r; placeText.textContent = r+' m'; } }
  const U = {
    box, spot, S, basis, get goal() { return P.over ? '' : P.text; }, get fighting() { return fight; },
    // d: { text, state: 'start'|'done'|'failed', p: place, secs: time left }. Only the text is needed. With a clock it stays until it is over
    objective(d) { const t = d?.text ?? ''; P.text = t; P.over = d?.state === 'done' || d?.state === 'failed'; P.where = P.over ? null : d?.p ?? null; P.clock = P.over ? 0 : d?.secs ?? 0; P.show = P.where ? 12 : 0; P.secs = -1; goal.el.dataset.k = P.over ? d.state : ''; goalTime.textContent = ''; P.left = t ? P.over ? 5 : 8 : 0; if (t) { goalText.textContent = t; grow = 0; } },
    recall(secs = 6) { if (P.text && !P.over) { P.left = Math.max(P.left, secs); P.show = Math.max(P.show, secs+2); } },
    hint(html, up = false) { if (html === P.hint) return; if (html) { hint.el.classList.toggle('up', up); P.hint = html; hintText.innerHTML = html; done = 0; hintBar.style.transform = 'scaleY(0)'; } wantHint = !!html; if (!html) P.hint = ''; },
    learned() { done = .001; },                                                                                 // the line beside the hint fills, then it goes
    ask(html, p) { if (html !== P.askKey) { P.askKey = html; ask.el.innerHTML = html; } P.at = p; P.askLeft = .2; },
    clear() { for (const f of [gauge, arc, aim, goal, place, ask, hint, edge]) f.cut(0); for (const o of blows) o.f.cut(0); wake = 0; },
    update(dt, playing) {
      const H = W.hero; if (!H) return; box.style.display = playing ? '' : 'none'; if (!playing) return; basis(); let hot = false; for (const a of W.actors) if (a.team === 'choir' && !a.dead && (a.alert ?? 0) >= .95 && Math.abs(a.p[0]-H.p[0])+Math.abs(a.p[2]-H.p[2]) < 40) { hot = true; break; } fight = hot;
      drawGauge(H, dt, hot); drawArc(H, dt, hot); drawAim(H, dt); drawBlows(H, dt);
      const hp = clamp((H.hp ?? 100)/(H.maxHp || 100)); edge.to(W.fx?.lowHealth ? 0 : Math.round(smooth(.62, .08, hp)*40)/40, dt);
      if (P.clock > 0) { P.clock = Math.max(0, P.clock-W.dt); P.left = P.show = .5; const s = Math.ceil(P.clock); if (s !== P.secs) { P.secs = s; goalTime.textContent = `${Math.floor(s/60)}:${s%60 < 10 ? '0' : ''}${s%60}`; if (s < 16) goal.el.dataset.k = 'late'; } }
      drawPlace(H, dt); P.left -= dt; if (goal.to(P.left > 0 && P.text ? 1 : 0, dt) && grow < 1) { grow = Math.min(1, grow+dt*3.2); goalBar.style.transform = `scaleY(${(1-(1-grow)**3).toFixed(3)})`; }
      if (done) { done = Math.min(1, done+dt*4); hintBar.style.transform = `scaleY(${done.toFixed(2)})`; } hint.to(wantHint ? 1 : 0, dt);
      P.askLeft -= dt; if (P.askLeft > 0 && P.at && spot(P.at[0], P.at[1], P.at[2])) { ask.el.style.transform = `translate3d(${clamp(S.x, 60, w-60).toFixed(1)}px,${clamp(S.y, 50, h-60).toFixed(1)}px,0) translate(-50%,-100%)`; ask.to(1, dt); } else ask.to(0, dt);
      if (W.settings.showFps) { fps.to(1, 1); if ((tick -= dt) < 0) { tick = .25; const s = W.stats; fps.el.textContent = `${Math.round(s.fps)} fps, ${s.ms.toFixed(1)} ms, ${Math.round(s.scale*100)}% size`; } } else fps.to(0, 1);
    } };
  return U;
}
