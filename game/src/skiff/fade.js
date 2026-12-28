// FADE: light bends round the suit for eight seconds. An outline of raindrops gives him away. Moving fast shakes it loose, striking ends it.
// H.faded 0..1 is what is drawn (fx and figures read it), H.veil 0..1 how well it hides him right now (the Choir's eyes read it).
// Events: gear { id: 'fade', kind: 'on' | 'off', why: 'time' | 'fast' | 'strike' | 'hit' | 'light' | 'tap' }
import { clamp, damp, smooth } from '../engine/math.js';
const F = { secs: 8, in: .30, out: .22, cost: 28, cool: 6, calm: 5.6, fast: 9.5, slip: .55, near: .22 };
export default X => {
  const { W, H, D } = X; let t = 0, k = 0, strain = 0, why = '', hum = 0, warned = false, p0 = [0, 0, 0]; H.faded = 0; H.veil = 0; const GO = { strike: 1, burst: 1, parry: 1 };
  const end = w => { if (t <= 0) return; t = 0; api.on = false; why = w; X.tell('fade', 'off', H.p, { why: w }); X.hum(62, 38, .35, .07); X.flash([H.p[0], H.p[1]+1.1, H.p[2]], 4, w === 'time' || w === 'tap' ? 5 : 12, .3); if (w !== 'time' && w !== 'tap') W.fx?.spark?.('light', [H.p[0], H.p[1]+1.2, H.p[2]], [0, 1, 0]); };
  const start = () => { t = F.secs; strain = 0; warned = false; api.on = true; X.tell('fade', 'on'); X.hum(40, 64, .5, .08); X.shot('swing2', { gain: .22, rate: .6, wet: .5 }); W.fx?.bend?.([H.p[0], H.p[1]+1, H.p[2]], 1.6, .5, .02); };
  // his own blows end it through H.act.move below. Here only what he does with his body or a tool and without a move; what merely happens in his name
  // (a guard thrown against a wall, a crate, the crane, a snare, a decoy, Shards) does not give him away
  const LOUD = { dive: 1, heel: 1 }; W.on('hit', e => { if (t <= 0) return; if (e.to === H) end('hit'); else if (e.from === H && LOUD[e.move]) end('strike'); });
  W.on('gear', e => { if (t > 0 && (e.id === 'overdrive' && e.kind === 'sweep' || e.id === 'breaker' && e.kind === 'break' && e.what === 'machine')) end('strike'); });
  W.on('dash', () => { if (t > 0) strain = 1; }); W.on('died', () => end('hit')); W.on('takedown', () => end('strike'));
  const api = {
    id: 'fade', name: 'FADE', slot: 5, cost: F.cost, cool: F.cool, on: false, tune: F, up: { name: 'Second Skin', cost: 4, line: 'Fade holds for twelve seconds.', tune: { secs: 12 } }, line: 'Light bends round you for 8 seconds. Rain and haste betray you.',
    // a figure of which only the drops on its outline are left
    icon: '-.12 .95 .12 .95 .24 .72 .12 .5|-.12 .5 -.24 .72|-.5 .32 -.62 -.1|.5 .32 .62 -.1|-.3 .42 .1 .42|.3 -.2 .34 -.55|-.3 -.2 -.38 -.95|.38 -.75 .4 -.95|-.05 -.35 0 -.6',
    ready() {}, hold() {}, away() {}, press() { if (t > 0) { end('tap'); return true; } return false; }, release() { if (!X.pay(api)) return; start(); }, use(on = true) { on ? start() : end('tap'); }, stop() { t = 0; k = 0; api.on = false; H.faded = H.veil = 0; }, get left() { return Math.max(0, t/F.secs); },
    update(dt) {
      if (t <= 0 && k <= 0) return; const v = Math.hypot(H.v[0], H.v[2]), s = v+Math.max(0, Math.abs(H.v[1])-13); k = clamp(k+(t > 0 ? dt/F.in : -dt/F.out));
      if (t > 0) { t -= dt; if (W.skiff?.on) return end('fast'); strain = clamp(strain+(s > F.calm ? (s-F.calm)/(F.fast-F.calm)/F.slip*dt : -dt*1.6)); if (H.act?.move && !H.act.react && !H.act.hush) end('strike'); else if (strain >= 1) end('fast'); else if (H.lumen <= 0) end('light'); else if (t <= 0) { t = .001; end('time'); } if (t > 0 && t < 1.2 && !warned) { warned = true; X.chime(2, .05); } }
      // it wavers when he strains it, and in the last second
      const w = W.time, q = Math.max(strain*.55, t > 0 ? smooth(1.2, 0, t)*.5 : 0), flick = q*(.5+.5*Math.sin(w*31)*Math.sin(w*17.3)); H.faded = k*k*(3-2*k)*(1-flick*.5); const rain = W.fx?.rain ?? .5; H.veil = H.faded*(.92-.17*rain-(.10+.18*rain)*clamp(v/4)); if (k <= 0) H.faded = H.veil = 0; },
    // how much is left: a thin ring round his feet that runs out, seen by him alone
    glow(vp) { if (t <= 0 || !D?.arc) return; ring(); }, draw() {} };
  const a = [0, 0, 0], b = [0, 0, 0]; const ring = () => { const n = 36, f = t/F.secs, r = .52, y = H.p[1]+.035, c = [1, .50, .13]; for (let i = 0; i < n; i++) { if (i/n > f) break; const u = i/n*Math.PI*2, w = (i+.6)/n*Math.PI*2; a[0] = H.p[0]+Math.sin(u)*r; a[1] = y; a[2] = H.p[2]+Math.cos(u)*r; b[0] = H.p[0]+Math.sin(w)*r; b[1] = y; b[2] = H.p[2]+Math.cos(w)*r; D.line(a, b, 1.5, c, 0, .5*k); } };
  return api; };
