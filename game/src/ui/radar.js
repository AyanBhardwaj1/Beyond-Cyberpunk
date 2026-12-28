// The radar at the top right: the ward around him, turning with the view. Its shape is his helmet and the line of light in it is the way he looks.
// In the story it is small and only tells what he would notice: where he is sent, what is close, and who has seen him. In free roam it is larger, and under it stand
// the nearest things that are happening, each with its sign, its distance, and how far above or below him it is.
//   reads W.roam.spots and W.roam.range (metres from him to the top edge), W.story.marks, W.world.marks, W.actors (alert, and `boss` or `ally` where somebody sets them)
// Everything is drawn in a box 100 wide and 110 high, whatever its size on screen.
import { clamp, damp } from '../engine/math.js';
import { fader } from './hud.js';
import { plan, extent, CLEAR } from './plan.js';
import { SIGN, signOf, sign, grave, tint } from './signs.js';
const LEFT = 'M46.5 107C28 102 2 82 2 50C2 20 24 4 46.5 3', RIGHT = 'M53.5 107C72 102 98 82 98 50C98 20 76 4 53.5 3', WHOLE = 'M50 107C28 104 2 82 2 50C2 20 24 3 50 3C76 3 98 20 98 50C98 82 72 104 50 107Z';
const AX = 50, AY = 70, UP = AY-3, STEPS = 90, FAR = { story: [45, 90, 180], roam: [70, 130, 240] };      // where he stands in the shape; metres to its top edge
const TALE = 200;      // metres: a place Teo has told him of stays at the rim, fainter, until he is this far away. Nobody else leads him there
const AMBER = '#ffb45c', CORAL = '#ff8169', IVORY = '#f3ede2', CYAN = '#6fe3e6', INK = 'rgba(2,10,13,.9)';
const PLACE = { post: 'M-6 6V-6H6V6', run: 'M-5 -6L0 0L-5 6M1 -6L6 0L1 6', look: 'M-7 6L0 -7L7 6Z', find: 'M-5 0H5M0 -5V5', log: 'M-3.5 -5H3.5V5H-3.5Z', call: 'M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0' };
const SHOWN = { post: m => m.state !== 'open', run: () => true, look: m => m.state !== 'lit', find: m => m.state !== 'done' };
export function createRadar(W, box) {
  const el = Object.assign(document.createElement('div'), { className: 'radar', innerHTML: `<canvas></canvas><ol>${'<li><svg class="sg" viewBox="-9 -9 18 18"><path/></svg><span></span><b></b></li>'.repeat(3)}</ol>` }); box.append(el);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), F = fader(el, 5, 6), path = {}, P = d => path[d] ??= new Path2D(d), lines = [...el.querySelectorAll('li')].map(e => ({ el: e, sign: e.querySelector('path'), name: e.querySelector('span'), far: e.querySelector('b'), k: '', d: -1, y: 0, c: '', shown: true }));
  let map = null, at = 1, zoom = 1, tell = 0, wait = 0, listT = 0, size = 0, wide = -1, seenYaw = 9, seenX = 1e9, seenZ = 1e9, clock = 0, hot = 0, idle = 9, alive = false; const born = new Map(), near = [null, null, null];
  // how far the edge is from him in each direction, measured on the shape itself
  const edge = new Float32Array(STEPS); { const B = [[50, 107, 28, 104, 2, 82, 2, 50], [2, 50, 2, 20, 24, 3, 50, 3], [50, 3, 76, 3, 98, 20, 98, 50], [98, 50, 98, 82, 72, 104, 50, 107]]; for (const b of B) for (let i = 0; i <= 400; i++) { const t = i/400, u = 1-t, x = u*u*u*b[0]+3*u*u*t*b[2]+3*u*t*t*b[4]+t*t*t*b[6]-AX, y = u*u*u*b[1]+3*u*u*t*b[3]+3*u*t*t*b[5]+t*t*t*b[7]-AY; edge[Math.round((Math.atan2(y, x)/Math.PI/2+1)*STEPS)%STEPS] = Math.hypot(x, y); } }
  const rim = (x, y) => edge[Math.round((Math.atan2(y, x)/Math.PI/2+1)*STEPS)%STEPS];
  // `wide` below 0: measure again. Asking the window for its width in every frame would make the browser lay the page out
  const fit = () => { wide = -1; }; addEventListener('resize', fit);
  function measure() { const w = cv.clientWidth, d = Math.min(devicePixelRatio || 1, 2), n = Math.round(w*d); if (!n || n === size) return; size = n; cv.width = n; cv.height = Math.round(n*1.1); }
  // a place in the world to a place in the shape, seen from him; ex, ey hold the answer. keep() pulls it back inside, `m` from the edge
  let k = 1, dx = 0, dz = 1, X = 0, Z = 0, ex = 0, ey = 0; const to = p => { const a = (p[0]-X)*k, b = (p[2]-Z)*k; ex = -a*dz+b*dx; ey = -a*dx-b*dz; return Math.hypot(ex, ey); }, keep = m => { const d = Math.hypot(ex, ey), r = rim(ex, ey)-m; if (d <= r) return true; ex *= r/d; ey *= r/d; return false; };
  const word = (t, x, y, c) => { g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  const arrow = (up, colour, y = 10) => { if (Math.abs(up) <= 5) return; const s = up > 0 ? -1 : 1; g.beginPath(); g.moveTo(-4, s*y); g.lineTo(0, s*(y+4.5)); g.lineTo(4, s*y); g.closePath(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = colour; g.fill(); };
  // one sign: dark under it, so that it reads over a bright street; `up` is metres above him
  function put(d, x, y, s, colour, up, solid, alpha = 1) { g.save(); g.translate(x, y); g.scale(s, s); const p = P(d); g.lineJoin = g.lineCap = 'round'; g.globalAlpha = alpha; g.strokeStyle = INK; g.lineWidth = 6.4; g.stroke(p); if (solid) { g.fillStyle = colour; g.fill(p); } g.strokeStyle = colour; g.lineWidth = 2.3; g.stroke(p); arrow(up, colour); g.restore(); }
  function draw(H, roam) {
    const c = W.cam, l = Math.hypot(c.dir[0], c.dir[2]) || 1, range = roam ? W.roam.range || FAR.roam[at] : FAR.story[at], q = size/100, B = extent(W), x0 = B[0], z0 = B[1], x1 = B[2]; dx = c.dir[0]/l; dz = c.dir[2]/l; k = UP/(range*zoom); X = H.p[0]; Z = H.p[2];
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, 100, 110); g.save(); g.clip(P(WHOLE)); g.fillStyle = CLEAR.water; g.globalAlpha = .86; g.fillRect(0, 0, 100, 110); g.save(); g.translate(AX, AY); g.transform(-dz, -dx, dx, -dz, 0, 0); g.scale(k, k); g.translate(-X, -Z); g.drawImage(map, x0, z0, x1-x0, x1-x0);
    if (roam || W.world?.warmth !== undefined) { g.fillStyle = 'rgba(1,7,10,.55)'; for (const b of W.city.blocks) if (b.rect && b.power < .4) g.fillRect(b.rect[0], b.rect[1], b.rect[2]-b.rect[0], b.rect[3]-b.rect[1]); } g.restore(); g.globalAlpha = 1;
    // the way he looks, and half the distance to the edge
    g.fillStyle = 'rgba(243,230,205,.13)'; g.beginPath(); g.moveTo(AX, AY); g.lineTo(AX-46, -10); g.lineTo(AX+46, -10); g.fill(); g.strokeStyle = 'rgba(243,237,226,.16)'; g.lineWidth = .7; g.beginPath(); g.arc(AX, AY, UP/2, 0, 7); g.stroke(); g.fillStyle = 'rgba(243,237,226,.5)'; g.fillRect(AX-.4, 3, .8, UP-9); g.translate(AX, AY);
    const s = roam ? .78 : .92, sense = W.input.down('sense'), pulse = W.settings.reduceMotion ? .5 : .5+.5*Math.sin(clock*5);
    if (!roam) { for (const m of W.world?.marks ?? []) { if (!m?.p || !m.known) continue; if (m.kind === 'trouble') { if (to(m.p) < 200) { keep(8); put(SIGN.crime, ex, ey, s*.8, CORAL, m.p[1]-H.p[1]); } } else if (SHOWN[m.kind]?.(m) && to(m.p) < 100 && keep(7)) put(PLACE[m.kind], ex, ey, s*.6, IVORY, 0, 0, .8); }
      for (const m of W.story?.marks ?? []) { if (!m?.p) continue; to(m.p); if (m.kind === 'goal') { keep(9); g.save(); g.translate(ex, ey); g.fillStyle = INK; g.fillRect(-3.2, -13, 6.4, 16); g.fillStyle = 'rgba(255,180,92,.28)'; g.fillRect(-4.6, -13.4, 9.2, 16.8); g.fillStyle = AMBER; g.fillRect(-1.7, -11.6, 3.4, 13.2); g.translate(0, -5); arrow(m.p[1]-H.p[1], AMBER, 9); g.restore(); } else if (m.kind === 'event') { keep(8); put(SIGN.crime, ex, ey, s*.8, CORAL, m.p[1]-H.p[1]); } else if (m.kind === 'tale') { const near = Math.hypot(ex, ey)/k < TALE, inside = keep(8); if (inside || near) { g.globalAlpha = inside ? .75 : .45; g.beginPath(); g.arc(ex, ey, 2.9, 0, 7); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.arc(ex, ey, 2.4, 0, 7); g.fillStyle = IVORY; g.fill(); g.globalAlpha = 1; } } else if (PLACE[m.kind]) { const inside = keep(8); if (inside || (m.kind === 'call' && !W.story.now)) put(PLACE[m.kind], ex, ey, s*.7, m.kind === 'log' ? CYAN : IVORY, m.p[1]-H.p[1]); } } }
    else for (let i = Math.min(W.roam.spots?.length ?? 0, 24)-1; i >= 0; i--) { const o = W.roam.spots[i]; if (!o?.p) continue; const d = to(o.p), up = o.p[1]-H.p[1]; if (o.kind === 'foe') { if (d < rim(ex, ey)-3) { g.fillStyle = 'rgba(190,205,200,.75)'; g.beginPath(); g.arc(ex, ey, 1.6, 0, 7); g.fill(); } continue; }
      let from = born.get(o); if (from === undefined) born.set(o, from = clock); const tone = tint(o), age = clock-from, r = (o.r || 0)*k, inside = d < rim(ex, ey)-11;
      if (o.state === 'rumour' && r > 7) { g.fillStyle = 'rgba(255,180,92,.13)'; g.strokeStyle = 'rgba(255,196,120,.7)'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.arc(ex, ey, r, 0, 7); g.fill(); g.stroke(); g.setLineDash([]); }
      if (!inside) keep(o.kind === 'boss' ? 14 : Math.abs(up) > 5 ? 12.5 : 10); if (o.state === 'hot') { g.fillStyle = `rgba(255,110,80,${(.18+pulse*.2).toFixed(2)})`; g.beginPath(); g.arc(ex, ey, 11, 0, 7); g.fill(); } if (age < 1.6 && !W.settings.reduceMotion) { g.strokeStyle = tone; g.globalAlpha = 1-age/1.6; g.lineWidth = 1.2; g.beginPath(); g.arc(ex, ey, 7+age*12, 0, 7); g.stroke(); g.globalAlpha = 1; }
      put(SIGN[signOf(o)], ex, ey, (o.kind === 'boss' ? 1.15 : inside ? 1 : .8)*s, tone, up, false, o.state === 'fading' || o.state === 'lost' ? .45 : inside ? 1 : .85); }
    // people: who has noticed him, who is on his side. The others only while he looks with the sense
    let most = 0; for (const a of W.actors) { if (a === H || a.dead || a.hidden || a.state === 'down') continue; const foe = a.team === 'choir', n = foe ? clamp(a.alert ?? 0) : 0; if (!(a.ally || a.boss || (foe && (n > .06 || sense)))) continue; const d = to(a.p), up = a.p[1]-H.p[1]; if (d > 1.7*UP && !a.boss) continue;
      if (a.boss) { keep(14); put(SIGN.boss, ex, ey, 1.05*s, CORAL, up, n > .5); most = Math.max(most, n); continue; } const inside = keep(4); if (a.ally) { put('M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', ex, ey, .95, IVORY, up, true); continue; }
      if (n > most) most = n; if (n <= .06) { g.fillStyle = 'rgba(190,205,200,.8)'; g.beginPath(); g.arc(ex, ey, 1.7, 0, 7); g.fill(); continue; } if (!inside && n < .95) continue; const sure = n >= .95; put('M0 -4.4L4 3.6H-4Z', ex, ey, sure ? 1 : .8, sure ? CORAL : AMBER, up, sure); }
    hot = most >= .95 ? 1 : 0; alive = most > 0 || (roam && (W.roam.spots?.length ?? 0) > 0) || sense;
    // himself: he points where he goes, the shape turns with where he looks
    const a = Math.sin(H.yaw ?? 0), b = Math.cos(H.yaw ?? 0), fx = -a*dz+b*dx, fy = -a*dx-b*dz; g.save(); g.transform(-fy, fx, -fx, -fy, 0, 0); const me = P('M0 -7.4L5.2 5.4L0 2.6L-5.2 5.4Z'); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(me); g.fillStyle = '#fff4de'; g.fill(me); g.restore(); g.restore();
    g.lineCap = 'round'; for (const h of [LEFT, RIGHT]) { g.strokeStyle = 'rgba(2,10,13,.8)'; g.lineWidth = 4; g.stroke(P(h)); g.strokeStyle = hot ? CORAL : 'rgba(243,237,226,.62)'; g.lineWidth = hot ? 2.2 : 1.5; g.stroke(P(h)); }
    const nx = -dx, ny = dz, m = rim(nx, ny)-1; g.font = `700 ${roam ? 6.4 : 8.6}px 'Atkinson Hyperlegible Next',system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; word('N', AX+nx*m, AY+ny*m, '#b9c4bd');
    if (tell > 0) { g.font = `700 ${roam ? 8.5 : 11}px 'Atkinson Hyperlegible Next',system-ui,sans-serif`; g.globalAlpha = Math.min(1, tell*2); word(`${Math.round(range)} m`, AX, AY+20, IVORY); g.globalAlpha = 1; }
  }
  // the three nearest, in words
  function list(H, roam, fight) { let n = 0; near[0] = near[1] = near[2] = null; if (roam) { const f = W.roam.focus?.spot; for (const o of W.roam.spots ?? []) { if (n > 2) break; if (!o?.p || o.kind === 'foe' || o === f || o.state === 'won' || o.state === 'lost') continue; if (fight && o.kind !== 'boss') continue; near[n++] = o; } }
    for (let i = 0; i < 3; i++) { const L = lines[i], o = near[i]; if (!!o !== L.shown) L.el.style.display = (L.shown = !!o) ? '' : 'none'; if (!o) continue; const key = signOf(o)+'/'+o.name+'/'+o.level; if (key !== L.k) { L.k = key; L.sign.setAttribute('d', SIGN[signOf(o)]); L.name.innerHTML = `<em></em>${grave(o.level)}`; L.name.firstChild.textContent = o.name ?? o.kind; } const c = tint(o); if (c !== L.c) L.el.style.color = L.c = c;
      const d = Math.round(Math.hypot(o.p[0]-H.p[0], o.p[2]-H.p[2])/5)*5, up = o.p[1]-H.p[1], y = Math.abs(up) > 5 ? Math.sign(up) : 0; if (d !== L.d || y !== L.y) { L.d = d; L.y = y; L.far.textContent = `${o.state === 'rumour' ? 'about ' : ''}${d} m${y ? y > 0 ? ' \u25b2' : ' \u25bc' : ''}`; } } }
  return { get on() { return F.v > 0; }, clear() { F.cut(0); born.clear(); },
    // the next distance, as the key for it does
    range() { idle = 9; at = (at+1)%3; if (W.roam?.on) W.roam.range = FAR.roam[at]; tell = 2.4; wait = 0; },
    update(dt, show, fight) { const H = W.hero, roam = !!W.roam?.on; if (!F.to(show && W.settings.radar !== false && W.city?.bounds ? 1 : 0, dt)) return; if (roam !== el.big) { el.big = roam; el.classList.toggle('big', roam); if (roam) W.roam.range = FAR.roam[at]; wide = -1; born.clear(); } if (wide < 0) { wide = 1; measure(); wait = 0; idle = 9; } if (!size) return; map ??= plan(W, 1024, CLEAR);
      clock += dt; tell -= dt; const v = H.v ? Math.hypot(H.v[0], H.v[2]) : 0; zoom = damp(zoom, 1+clamp((v-14)/30)*.8, 1.4, dt); if ((listT -= dt) < 0) { listT = .25; list(H, roam, fight); if (born.size > 60) born.clear(); }
      // ten pictures a second while he moves or turns, four while something near him does, else one
      const yaw = Math.atan2(W.cam.dir[0], W.cam.dir[2]); idle += dt; if ((wait -= dt) > 0) return; const same = Math.abs(yaw-seenYaw) < .004 && Math.abs(H.p[0]-seenX)+Math.abs(H.p[2]-seenZ) < .12; if (same && idle < (alive || tell > -.2 ? .25 : 1)) return; wait = .1; idle = 0; seenYaw = yaw; seenX = H.p[0]; seenZ = H.p[2]; draw(H, roam); } };
}
