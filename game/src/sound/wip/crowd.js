// The people of the ward: a murmur that is nobody's words, louder with every head, and what they do when he comes past.
// Read: W.folk.around, .fear, .busker { p, on }; W.life.crowd.n; civilians among W.actors when there is nothing better. Event: crowd { kind, p, n }.
import { clamp, damp, smooth } from '../../engine/math.js';
export function createCrowd(W, M, mus) {
  const { ctx, bus } = M, K = mus.K, X = { n: 0, fear: 0, on: {} }, f = M.filt('lowpass', 2600, .5), fk = M.knob(f.frequency), hp = M.filt('highpass', 270, .6), g = M.gain(0), gk = M.knob(g.gain, 0), s = M.loop('murmur'), rk = M.knob(s.playbackRate, 1), w = M.gain(.35), vary = (a = .05) => 1+(Math.random()-.5)*2*a; M.chain(s, f, hp, g, bus.world); g.connect(w); w.connect(bus.wet);
  // a second room of the same voices, slower and further off, so that nobody recognises the loop
  const s2 = M.loop('murmur'), g2 = M.gain(0), gk2 = M.knob(g2.gain, 0); s2.playbackRate.value = .83; M.chain(s2, M.filt('lowpass', 1200, .5), g2, bus.world); let scan = 0, n = 0, step = -1, tune = null, seen = -1;
  const count = () => { const F = W.folk?.around; if (typeof F === 'number') return Math.max(F, 0); let c = W.life?.crowd?.n ?? 0, k = 0; const H = W.hero.p; for (const a of W.actors) if (a.team === 'civ' && !a.dead && !a.gone && a.n?.plan !== 'captive' && Math.hypot(a.p[0]-H[0], a.p[1]-H[1], a.p[2]-H[2]) < 30) k++; return Math.max(c, k); };
  const loud = e => clamp(.45+.05*(e.n ?? 4), .4, 1.1), KINDS = { gasp: ['gasp', .55, 16], cheer: ['cheer', .70, 22], thank: ['cheer', .30, 12], scatter: ['gasp', .75, 16] };
  X.on.crowd = (e = {}) => { const k = KINDS[e.kind]; if (!k || !M.gate('crowd-'+e.kind, e.kind === 'cheer' ? 4 : 1.2)) return; M.shot(k[0], { p: e.p, ref: k[2], gain: k[1]*loud(e), rate: vary(.05)*(e.kind === 'scatter' ? 1.09 : 1), bus: 'world', wet: .5, dur: e.kind === 'thank' ? .9 : 0 }); if (e.kind === 'scatter') for (let i = 0; i < 5; i++) M.shot('step'+i, { p: e.p, ref: 10, gain: .5, rate: 1.1*vary(.1), at: ctx.currentTime+.12+i*.09+Math.random()*.05, bus: 'world' }); };
  // somebody with an instrument under an awning, in the key of the score and on its beat. The tune is made up at the corner and changes every few bars
  const compose = () => { let k = Math.random()*3 | 0; tune = Array.from({ length: 16 }, (_, i) => { if (i % 8 === 7 || Math.random() < (i % 2 ? .55 : .15)) return null; k = clamp(k+[-1, 1, 1, 2, -2, -1][Math.random()*6 | 0], -1, 6); return i % 8 === 0 ? [0, 2, 3][Math.random()*3 | 0] : k; }); };
  X.update = (dt, G) => {
    if ((scan -= dt) <= 0) { scan = .25; n = count(); X.fearTo = clamp(W.folk?.fear ?? 0); } X.n = damp(X.n, n, 1.6, dt); X.fear = damp(X.fear, X.fearTo ?? 0, 3, dt); const on = G.playing ? G.world : 0, full = 1-Math.exp(-X.n/16), calm = 1-.55*clamp(G.fight);
    gk.to(on*full*.72*calm*(1-.35*X.fear), .3); gk2.to(on*(1-Math.exp(-X.n/40))*.38*calm, .4); rk.to(1+.13*X.fear, .4); fk.to(1900+1500*full+900*X.fear, .3);
    const B = W.folk?.busker, p = B?.on && B.p; if (!p || !G.playing || G.fight > .3) { step = -1; return; } const st = Math.floor(mus.pos*2+.02); if (st === step) return; step = st; if (!tune || (st % 32 === 0 && st !== seen)) { seen = st; compose(); } const q = M.spot(p, 7); if (q[3] > 45) return; const at = ctx.currentTime+Math.max(0, ((st+1)/2-mus.pos)/Math.max(.5, mus.rate ?? 1.2)-.0), k = tune[((st+1) % 16+16) % 16]; if (k === null) return; const m = K.near(K.ladder(k, 67), k % 2 === 0); M.shot('feltMid', { p, ref: 7, gain: .75, rate: K.hz(m)/220, at, bus: 'world', wet: .35, dur: .9 }); if (st % 4 === 3) M.shot('feltLow', { p, ref: 7, gain: .6, rate: K.hz(K.near(48))/98, at, bus: 'world', wet: .3, dur: 1.1 });
  };
  return X;
}
