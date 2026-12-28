// Fighting: blows with body and air, a glass note for a parry, and warnings that come from where the attacker stands
// and resolve into the chord at the moment the blow lands, so the ear learns when to move.
import { clamp } from '../../engine/math.js';
export function createFight(W, M, mus, rig) {
  const { ctx, bus } = M, K = mus.K, F = { last: -99, downs: 0, glass: 0, glassT: -9, warned: 0 }, pickN = n => Math.random()*n | 0, vary = (a = .06) => 1+(Math.random()-.5)*2*a, now = () => ctx.currentTime;
  const spotOf = (e, a) => e?.p ?? (a?.p ? [a.p[0], a.p[1]+(a.h ?? 1.7)*.6, a.p[2]] : null), hidden = p => !!(p && W.city?.solid && Math.hypot(p[0]-M.ear.p[0], p[2]-M.ear.p[2]) > 6 && !W.city.solid.clear(M.ear.p, p));
  const threats = new Map();
  // a warning: breath and a reed a semitone away from home, growing as the blow comes. It is steered every frame by the time that is
  // really left, so slow motion and hit-stop stretch it too. It falls home just before contact. One that cannot be parried never comes home.
  function warn(a, x) {
    const big = a.figure === 'choir_brute', thin = a.figure === 'choir_lantern', no = x.parry === 'no', home = K.near(big || no ? 46 : thin ? 70 : 60), from = no ? home+6 : home+1, t = now(), V = M.voice(), h = V.head([a.p[0], a.p[1]+1.5, a.p[2]]), g = V.gain(), lp = V.filt('lowpass', 420, 1.8), n = V.filt('bandpass', big ? 620 : 1150, 5), n2 = V.filt('bandpass', big ? 1500 : 2700, 7), ng = V.gain(1.5), w = V.gain(.3), o = [];
    for (const [wv, c, k] of [[mus.BRASS, -8, 1], [mus.REED, 8, big || no ? .5 : 2]]) { const q = V.osc(wv, K.hz(from)*k, c); q.k = k; q.connect(lp); o.push(q); } if (no) { const q = V.osc(mus.BRASS, K.hz(home), 4); q.connect(lp); }
    const air = V.air('air', 1.2); air.connect(n); air.connect(n2); n.connect(ng); n2.connect(ng); ng.connect(g); lp.connect(g); g.connect(h); h.connect(bus.fx); h.connect(w); w.connect(bus.wet); V.start(t); F.warned++; return { V, g, lp, o, h, home, no, top: big || no ? .62 : .5, a, x: 1, done: false };
  }
  const steer = (w, left) => { const t = now(), u = Math.exp(-left*4.4); w.g.gain.setTargetAtTime(w.top*(.10+.90*u), t, .014); w.lp.frequency.setTargetAtTime(420+(w.top > .55 ? 1500 : 2800)*u, t, .02); if (left < .075 && !w.home0 && !w.no) { w.home0 = true; for (const q of w.o) q.frequency.setTargetAtTime(K.hz(w.home)*q.k, t, .012); } M.point(w.h, w.a.p, 1.5); };
  const hush = (w, tau = .03) => { if (w.done) return; w.done = true; const t = now(); w.g.gain.setTargetAtTime(0, t, tau); w.V.end(t+tau*8); };
  const E = {
    // an attacker commits: the air moves. Reid's are heard in hit and swish
    swing(e = {}) { const a = e.from; if (!a?.p) return; M.shot('swing2', { p: a.p, ref: 9, gain: .8, rate: (a.figure === 'choir_brute' ? .72 : 1.05)*vary(.05), at: now()+Math.max(0, (e.t ?? .2)-.17), wet: .2 }); },
    swish(e = {}) { const heavy = e.kind && e.kind !== 'light', mine = e.p === W.hero?.p; M.shot(heavy ? 'swing2' : 'swing'+pickN(2), { p: mine ? null : e.p, ref: 8, gain: heavy ? .62 : .5, rate: vary(.1), wet: .12 }); },
    // a feint: the breath starts and is swallowed
    tell(e = {}) { if (e.feint && e.from?.machine) M.shot('servo', { p: e.from.p, ref: 10, gain: .4, rate: 1.5, wet: .3 }); else if (e.feint && e.from) M.shot('breath2', { p: e.from.p, ref: 10, gain: .42, rate: 1.15, wet: .3 }); },
    hit(e = {}) {
      F.last = now(); if (e.to === W.hero || e.to?.id === 'hero') return; const kind = e.kind ?? 'light', p = spotOf(e, e.to), mine = !e.from || e.from === W.hero, on = typeof e.beat === 'boolean' ? e.beat || (e.beat === false && !mine && mus.onBeat()) : mus.onBeat(), d = clamp((e.damage ?? 10)/30, .15, 1.3); if (kind === 'takedown') return; const many = !M.gate('hit', .03); if (many && !M.gate('hit2', .012)) return; const g = many ? .45 : 1;
      if (kind === 'light') { M.shot('light'+pickN(4), { p, ref: 9, gain: (1.35+.4*d)*g, rate: vary(.08), wet: .2 }); if (!many) M.shot('swing'+pickN(2), { p, ref: 8, gain: .36, rate: vary(.1), wet: .1 }); }
      else if (kind === 'burst') M.shot('light'+pickN(4), { p, ref: 9, gain: 1.0*g, rate: .8*vary(), wet: .3 });
      else { M.shot('heavy'+pickN(3), { p, ref: 10, gain: (1.10+.3*d)*g, rate: vary(.06), wet: .32 }); if (!many) { M.shot('swing2', { p, ref: 8, gain: .26, wet: .15 }); M.duck('music', .72, .05, .16); M.duck('world', .55, .06, .2); } if (mine && !many && Math.random() < .55) rig.effort(.6); if (kind === 'throw') M.shot('dash1', { p, ref: 8, gain: .34, rate: .84, wet: .2 }); }
      if (e.to?.machine && !many) M.shot(kind === 'light' ? 'clamp' : 'iron'+pickN(2), { p, ref: 10, gain: kind === 'light' ? .5 : .6, rate: vary(.1), wet: .35 });
      if (mine) mus.accent(kind, on); },
    // light thrown outwards. fires once however many it reaches
    burst(e = {}) { if (!M.gate('burst', .12)) return; if (e.kind === 'flare') { M.shot('launch', { gain: .4, rate: 1.5, hp: 500, wet: .8 }); [5, 6, 7, 8].forEach((i, k) => rig.chime(i, .16-.02*k, (k-1.5)*.5, .025*k, 1)); M.duck('world', .25, .5, .8); M.duck('music', .4, .3, .6); return; }
      M.shot('wave', { gain: .72, wet: .6 }); rig.hum(K.near(50), K.near(62), .6, .11, { up: .06, open: 7, wet: .7 }); [0, 2, 4].forEach((i, k) => rig.chime(i, .12, (k-1)*.5, .03*k)); M.duck('world', .4, .14, .4); M.duck('music', .6, .1, .3); },
    quake(e = {}) { if (!M.gate('quake', .2)) return; M.shot('slam'+pickN(2), { p: e.p, ref: 14, gain: .85, wet: .6, rate: .9 }); M.shot('debris', { p: e.p, ref: 12, gain: .36, wet: .4 }); M.shot('boom', { p: e.p, ref: 20, gain: .4, wet: .2 }); M.duck('music', .7, .08, .3); },
    slammed(e = {}) { const p = spotOf(e, e.actor), k = clamp(e.force ?? .6, .3, 1), kind = e.box?.kind; M.shot('heavy'+pickN(3), { p, ref: 10, gain: .45+.35*k, rate: .8, wet: .4 }); if (kind === 'sign' || kind === 'post' || kind === 'rail' || kind === 'canopy') M.shot('rail'+pickN(3), { p, ref: 10, gain: .5*k, rate: .6*vary(), wet: .5 }); else M.shot('debris', { p, ref: 10, gain: .45*k, wet: .4 }); },
    floored(e = {}) { const a = e.actor, p = spotOf({ p: e.p }, a), k = clamp(Math.abs(e.speed ?? 6)/14, .25, 1); M.shot('land'+pickN(2), { p: a === W.hero ? null : p, ref: 9, gain: .62+.6*k, rate: (a?.figure === 'choir_brute' ? .7 : .88)*vary(.05), wet: .35 }); },
    // his line of light takes the weight of someone who went over the edge
    caught(e = {}) { const p = spotOf(e, e.actor), s = p ? M.spot(p, 20) : [0, 1]; M.shot('dash1', { p, ref: 14, gain: .4, rate: 1.3, wet: .4 }); rig.hum(K.near(45), K.near(57), .8, .10, { up: .05, open: 6, pan: s[0]*.6, wet: .8 }); rig.chime(2, .16, s[0]*.6, .08); },
    pinned(e = {}) { const p = spotOf(e, e.actor); M.shot('finsClose', { p, ref: 10, gain: .4, rate: 1.25, wet: .3 }); M.shot('spark', { p, ref: 12, gain: .24, rate: K.hz(K.near(69))/784, wet: .5 }); },
    shield(e = {}) { if (e.on) { M.shot('finsOpen', { gain: .32, rate: 1.3, wet: .3 }); rig.hum(K.near(57), K.near(64), .3, .06, { a: .03, up: .04, open: 5 }); } else if (e.broken) { M.shot('ignite'+pickN(3), { gain: .5, rate: .8, wet: .5 }); rig.hum(K.near(64)+1, K.near(52), .3, .08, { up: .07, open: 4 }); } else rig.hum(K.near(62), K.near(55), .16, .035, { up: .05, open: 3 }); },
    blocked(e = {}) { const s = e.from?.p ? M.spot(e.from.p, 14) : [0, 1]; M.shot('shell'+pickN(3), { gain: .66, rate: e.broken ? .82 : 1.15, pan: s[0]*.5, wet: .4 }); if (!e.broken) M.shot('glass', { gain: .20, rate: K.hz(K.near(67))/1046.5, pan: s[0]*.4, wet: .4, dur: .35 }); },
    evade() { M.shot('dash0', { gain: .30, rate: 1.35, wet: .5 }); rig.chime(3, .16, .2, .02, .8); mus.accent('light', mus.onBeat()); },
    // a clean note, always in the chord. parries close together climb it. everything else steps back to let it ring
    parry(e = {}) { const t = now(); F.last = t; F.glass = t-F.glassT < 4 ? F.glass+1 : 0; F.glassT = t; const good = !!e.perfect, m = K.chordTone(F.glass % 6, 79), p = e.p ?? spotOf(null, e.from), s = p ? M.spot(p, 14) : [0, 1], pan = s[0]*.45, f = K.hz(m)/1046.5; M.shot('glass', { gain: .92, rate: f, pan, wet: .7 }); M.shot('shell'+pickN(3), { gain: .40, rate: 1.5, pan, hp: 700, wet: .3 }); if (good) { M.shot('glass', { gain: .40, rate: K.hz(K.near(m+7))/1046.5, pan: -pan-.2, at: t+.055, wet: .9 }); M.shot('glass', { gain: .16, rate: f*2, pan: pan+.3, at: t+.11, wet: 1 }); M.shot('boom', { gain: .3, wet: .2 }); F.hollow = t+.55; } M.duck('music', good ? .28 : .5, good ? .34 : .12, .3); M.duck('world', .3, good ? .4 : .15, .35); mus.accent('parry', mus.onBeat()); },
    // done in the dark: cloth, one breath, a note going down. close and dry
    takedown(e = {}) { F.hushed = e.to; const p = spotOf(e, e.to); M.shot('light'+pickN(4), { p, ref: 10, gain: .45, rate: .75, lp: 900, wet: .15 }); M.shot('breath1', { p, ref: 10, gain: .5, lp: 2200, wet: .2 }); rig.effort(.3, .25); M.shot('swing2', { p, ref: 10, gain: .22, rate: .7, lp: 1200 }); rig.hum(K.near(50), K.near(43), .7, .07, { a: .04, up: .16, open: 2.4, wet: .6 }); M.duck('world', .45, .35, .6); },
    down(e = {}) { const a = e.actor ?? e.to; if (!a || a === W.hero) return; if (a !== F.hushed) F.last = now(); F.downs++; const p = [a.p[0], a.p[1]+.3, a.p[2]]; if (a.machine) { M.shot('powerdown', { p, ref: 14, gain: .6, rate: 1.25, wet: .5 }); M.shot('servo', { p, ref: 12, gain: .4, rate: .55, at: now()+.3, wet: .4 }); return; } M.shot('land'+pickN(2), { p, ref: 9, gain: .30, rate: .75, at: now()+.10, wet: .35, blocked: hidden(p) }); M.shot('breath2', { p, ref: 8, gain: .3, rate: vary(.1), wet: .3 }); if (M.gate('sag', .3)) F.sag = 1; },
    spotted(e = {}) { const a = e.actor, p = spotOf(null, a); if (!M.gate('spotted', .5)) return; if (a?.machine) M.shot('servo', { p, ref: 14, gain: .7, rate: 1.45, wet: .5 }); else M.shot('breath0', { p, ref: 14, gain: .7, rate: 1.1, wet: .5 }); const m = K.near(65), q = p ? M.spot(p, 14)[0]*.8 : 0; rig.hum(m-1, m, .5, .07, { a: .05, up: .05, open: 5, pan: q, wet: .7 }); },
    lost(e = {}) { const p = spotOf(null, e.actor); if (!M.gate('lost', .8)) return; M.shot(e.actor?.machine ? 'servo' : 'breath1', { p, ref: 10, gain: .34, rate: .85, wet: .5 }); } };
  F.on = E;
  // ---- the Choir's shared hum: three open-mouthed notes standing where the nearest three stand, swelling on the beat
  const mouths = [0, 1, 2].map(i => { const o = M.keep(ctx.createOscillator()), o2 = M.keep(ctx.createOscillator()), sum = M.gain(1), g = M.gain(0), p = M.keep(ctx.createStereoPanner()), w = M.gain(.4); o.setPeriodicWave(mus.BRASS); o2.setPeriodicWave(mus.BRASS); o2.detune.value = 11-i*4; for (const [f, q, a] of [[430, 6, 1], [980, 8, .5], [2350, 9, .16]]) { const b = M.filt('bandpass', f*(1+.06*i), q), a1 = M.gain(a); o.connect(b); o2.connect(b); b.connect(a1); a1.connect(sum); } M.chain(sum, g, p, bus.fx); p.connect(w); w.connect(bus.wet); o.start(); o2.start(); return { f: M.knob(o.frequency, 110), f2: M.knob(o2.frequency, 110), g: M.knob(g.gain, 0), pan: M.knob(p.pan, 0) }; });
  let tick = 0; F.near = [];
  F.update = (dt, G) => {
    const H = W.hero, t = now(); for (const w of threats.values()) w.live = false;
    if (H && (G.foes > 0 || G.fight > .02)) { const l = W.combat?.threats?.(H); if (l) for (let i = 0; i < l.length; i++) { const x = l[i], a = x.from; if (!a?.p || x.t > .95) continue; let w = threats.get(a); if (!w && x.t > .05 && threats.size < 4 && G.playing) threats.set(a, w = warn(a, x)); if (!w) continue; if (x.t > 0) { w.live = true; if (!w.done) steer(w, x.t); } } }
    for (const [a, w] of threats) if (!w.live) { hush(w); threats.delete(a); }
    F.sag = Math.max(0, (F.sag ?? 0)-dt*1.4); if ((tick -= dt) > 0) return; tick = .033; const ph = W.beat ? W.beat.phase : (t*1.5) % 1, swell = Math.exp(-ph*3.2)*Math.min(1, ph*14+.2)+.22, tones = [K.near(45), K.near(52), K.near(57)];
    mouths.forEach((m, i) => { const a = G.near[i]; if (!a || !G.playing) { m.g.to(0, .1); return; } const s = M.spot(a.p, 9), al = clamp(a.alert ?? 1), bend = 2**((-(F.sag ?? 0)*1.6)/12); m.f.to(K.hz(tones[i])*bend, .05); m.f2.to(K.hz(tones[i])*bend, .07); m.pan.to(s[0], .06); m.g.to(s[1]*(G.fight > .3 ? .34*swell : .07*al)*(1-smoothFar(s[3])), .04); });
  };
  const smoothFar = d => clamp((d-24)/26); F.clear = () => { for (const [, w] of threats) hush(w); threats.clear(); }; F.threats = threats;
  return F;
}
