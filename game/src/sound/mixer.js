// The desk: buses, rooms, limiter, and the only two ways a sound is made: shot() for a computed buffer, voice() for live oscillators.
// Every node made for a passing sound is counted and let go when it ends, so the graph cannot grow.
//
//   music > tape (slow wow, soft saturation) > hollow > duck > volume ─┐
//   world (rain, wind, city) > duck ─┐                                 ├─ sink (blackout) ─┐
//   fx (rig, fights) ────────────────┴─ volume ────────────────────────┘                   ├─ glue ─ limiter ─ ceiling ─ out
//   voice (radio), over (what must be heard in a blackout, menu) > volume ──────────────────────────────────────────────────────────┘
import { clamp } from '../engine/math.js';
export function createMixer(ctx, bank) {
  const M = { ctx, bank, live: 0, made: 0, top: 0, fixed: 0, shots: 0, ear: null }, B = {}, seats = new Map();
  const keep = n => { M.fixed++; return n; }, gain = v => { const g = keep(ctx.createGain()); g.gain.value = v; return g; }, filt = (type, f, q = .7) => { const b = keep(ctx.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const chain = (...n) => { for (let i = 0; i < n.length-1; i++) n[i].connect(n[i+1]); return n[0]; };
  // a parameter we steer from the frame loop: only speaks to the audio thread when the target really moved
  class Knob { constructor(p, v = p.value) { this.p = p; this.v = v; p.value = v; } to(v, tau = .08) { const d = Math.abs(v-this.v); if (d < 1e-5 || (d < Math.abs(this.v)*.012 && v !== 0)) return; this.v = v; this.p.setTargetAtTime(v, ctx.currentTime, tau); } }
  M.knob = (p, v) => new Knob(p, v); M.gain = gain; M.filt = filt; M.keep = keep; M.chain = chain;

  // ---- master
  const out = gain(0), ceiling = keep(ctx.createWaveShaper()), trim = gain(1), limit = keep(ctx.createDynamicsCompressor()), glue = keep(ctx.createDynamicsCompressor()), sum = gain(1), sinkF = filt('lowpass', 20000, .5), sinkG = gain(1), hp = filt('highpass', 24, .7);
  const N = 2049, curve = new Float32Array(N); for (let i = 0; i < N; i++) { const x = (i/(N-1)*2-1)*1.5, a = Math.abs(x); curve[i] = Math.sign(x)*(a < .72 ? a : .72+.20*Math.tanh((a-.72)/.20)); }      // straight up to .72, never past .92
  ceiling.curve = curve; trim.gain.value = 1/1.5; Object.entries({ threshold: -22, knee: 14, ratio: 1.9, attack: .018, release: .24 }).forEach(([k, v]) => glue[k].value = v); Object.entries({ threshold: -7, knee: 3, ratio: 20, attack: .0015, release: .11 }).forEach(([k, v]) => limit[k].value = v);
  const pre = gain(.235); chain(sum, sinkF, sinkG, pre, hp, glue, limit, trim, ceiling, out, ctx.destination); M.out = out; M.pre = pre;
  // ---- buses
  const vol = { music: gain(1), effects: gain(1), voice: gain(1), over: gain(1) }; vol.music.connect(sum); vol.effects.connect(sum); vol.voice.connect(pre); vol.over.connect(pre);
  const duckM = gain(1), duckW = gain(1), hollow = filt('lowpass', 18000, .6), wow = keep(ctx.createDelay(.06)), warm = keep(ctx.createWaveShaper()), wc = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i/512-1; wc[i] = Math.tanh(x*1.5+.06)/Math.tanh(1.56)-Math.tanh(.06)/Math.tanh(1.56); } warm.curve = wc; wow.delayTime.value = .016;
  const lfo = (f, depth, to) => { const o = keep(ctx.createOscillator()), g = gain(depth); o.frequency.value = f; o.connect(g); g.connect(to); o.start(); return o; }; lfo(.37, .0011, wow.delayTime); lfo(.143, .0014, wow.delayTime); lfo(5.3, .00006, wow.delayTime);                                       // the tape is not quite steady
  B.music = gain(.35); B.world = gain(1); B.fx = gain(1); B.voice = gain(1); B.over = gain(1); chain(B.music, wow, warm, hollow, duckM, vol.music); chain(B.world, duckW, vol.effects); B.fx.connect(vol.effects); B.voice.connect(vol.voice); B.over.connect(vol.over); M.bus = B;
  // a room must have the context's own sample rate; stretch it if a browser would not give us 48 kHz
  const fit = b => { if (b.sampleRate === ctx.sampleRate) return b; const k = b.sampleRate/ctx.sampleRate, n = Math.floor(b.length/k), o = ctx.createBuffer(b.numberOfChannels, n, ctx.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c); for (let i = 0; i < n; i++) { const p = i*k, j = p | 0; y[i] = x[j]+((x[j+1] ?? 0)-x[j])*(p-j); } } return o; };
  // ---- rooms: sounds send to all, the listener's surroundings decide which one answers
  const room = (name, v, to) => { const c = keep(ctx.createConvolver()), i = gain(0), o = gain(v); c.buffer = fit(bank.irs[name]); B.wet.connect(i); chain(i, c, o, to); return new Knob(i.gain, 0); };
  B.wet = gain(1); M.rooms = { street: room('irStreet', .9, vol.effects), roof: room('irRoof', 1.1, vol.effects), tunnel: room('irTunnel', .75, vol.effects) };
  B.hall = gain(1); { const c = keep(ctx.createConvolver()), o = gain(.55); c.buffer = fit(bank.irs.irHall); chain(B.hall, c, o, hollow); }
  // a tired echo for the band: three sixteenths, dull, one side then the other
  B.echo = gain(1); { const d = keep(ctx.createDelay(1.5)), e = keep(ctx.createDelay(1.5)), f = filt('lowpass', 1900), fb = gain(.34), pl = keep(ctx.createStereoPanner()), pr = keep(ctx.createStereoPanner()); pl.pan.value = -.6; pr.pan.value = .6; d.delayTime.value = e.delayTime.value = .4; chain(B.echo, f, d, pl, B.music); d.connect(e); chain(e, pr, B.music); chain(e, fb, d); const kd = new Knob(d.delayTime), ke = new Knob(e.delayTime); M.echoTime = s => { kd.to(clamp(s, .12, 1.4), .25); ke.to(clamp(s, .12, 1.4), .25); }; }

  // ---- loudness controls
  const kv = { music: new Knob(vol.music.gain), effects: new Knob(vol.effects.gain), voice: new Knob(vol.voice.gain), over: new Knob(vol.over.gain) }, ko = new Knob(out.gain, 0), kf = new Knob(sinkF.frequency), kg = new Knob(sinkG.gain), kh = new Knob(hollow.frequency);
  // settings are 0..1. held = the game is paused: the city goes away, the band moves to the next room
  M.volumes = (s, held) => { const v = (x, d) => { x = x ?? d; if (x > 1) x /= 100; return x*x*1.5; }, e = v(s.effects, .8), t = held ? .09 : .16; kv.music.to(v(s.music, .8)*(held ? .5 : 1), t); kv.effects.to(held ? 0 : e, t); kv.over.to(e, .05); kv.voice.to(v(s.voice, .8), .05); };
  M.fade = (v, tau) => ko.to(v, tau); M.sink = (hz, g, tau) => { kf.to(hz, tau); kg.to(g, tau); }; M.hollow = (hz, tau) => kh.to(hz, tau);
  // step back for a moment. The deeper, longer one wins, so a small blow cannot end what a finisher asked for. now = true ends it at once
  const deep = { music: { to: 1, end: 0 }, world: { to: 1, end: 0 } };
  M.duck = (which, to, hold, back = .18, now = false) => { const p = (which === 'music' ? duckM : duckW).gain, t = ctx.currentTime, d = deep[which]; if (!now && to > d.to && t+hold < d.end) return; d.to = to; d.end = t+hold; p.cancelScheduledValues(t); p.setTargetAtTime(to, t, .012); p.setTargetAtTime(1, t+hold, back); };

  // ---- passing sounds
  const born = n => { M.live += n; M.made += n; M.shots++; if (M.live > M.top) M.top = M.live; };
  // where a point is from the ear: [pan, gain, low-pass]. ref = distance at which it is half as loud
  const spot = [0, 1, 20000]; M.spot = (p, ref = 7) => { const E = M.ear, x = p[0]-E.p[0], y = p[1]-E.p[1], z = p[2]-E.p[2], d = Math.hypot(x, y, z) || .01, side = (x*E.right[0]+z*E.right[2])/d, front = (x*E.fwd[0]+z*E.fwd[2])/d, near = Math.min(1, d/2.5); spot[0] = clamp(side*.88*near, -1, 1); spot[1] = ref/(ref+d)*(1-.12*Math.max(0, -front)*near); spot[2] = 19000/(1+d/38)*(1-.45*Math.max(0, -front)*near); spot[3] = d; return spot; };
  // shot('step0', { p | pan, gain, rate, at, bus, wet, ref, lp, hp, from, dur, fade }) plays a buffer once
  M.shot = (name, o = {}) => {
    const b = bank.get(name); if (!b) return null; let g = o.gain ?? 1, pan = o.pan ?? 0, lp = o.lp ?? 0; if (o.p) { const s = M.spot(o.p, o.ref); pan = s[0]; g *= s[1]; lp = Math.min(lp || 2e4, s[2]); if (o.blocked) { lp = Math.min(lp, 900); g *= .6; } }
    if (g < .0025 || (M.shots > 56 && g < .5) || M.shots > 90) return null; const t = Math.max(ctx.currentTime, o.at ?? 0), s = ctx.createBufferSource(), a = ctx.createGain(), n = [s, a]; s.buffer = b; s.playbackRate.value = o.rate ?? 1; a.gain.value = g; if (o.fade) { a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t+o.fade); } let end = s; const to = x => { end.connect(x); n.push(x); end = x; };
    if (lp && lp < 15000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .5; to(f); } if (o.hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; to(f); }
    end.connect(a); if (Math.abs(pan) > .01 || b.numberOfChannels === 1) { const q = ctx.createStereoPanner(); q.pan.value = pan; a.connect(q); n.push(q); q.connect(B[o.bus ?? 'fx']); } else a.connect(B[o.bus ?? 'fx']);
    const wet = o.wet ?? .25; if (wet > 0) { const w = ctx.createGain(); w.gain.value = wet; a.connect(w); w.connect(o.bus === 'music' ? B.hall : B.wet); n.push(w); } if (o.echo) { const w = ctx.createGain(); w.gain.value = o.echo; a.connect(w); w.connect(B.echo); n.push(w); }
    s.onended = () => { for (const x of n) x.disconnect(); M.live -= n.length; M.shots--; }; if (o.dur) { a.gain.setValueAtTime(g, t+o.dur); a.gain.setTargetAtTime(0, t+o.dur, .03); s.start(t, o.from ?? 0, (o.dur+.25)*(o.rate ?? 1)); } else s.start(t, o.from ?? 0); born(n.length); return s;
  };
  // the band's own player: a note at an exact time into one layer
  M.play = (name, t, g, rate, pan, to, echo, wet, lp) => { const b = bank.get(name); if (!b || g < .004) return; const s = ctx.createBufferSource(), a = ctx.createGain(), n = [s, a]; s.buffer = b; s.playbackRate.value = rate; a.gain.value = g; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .4; s.connect(f); f.connect(a); n.push(f); } else s.connect(a); if (b.numberOfChannels === 1) { const q = ctx.createStereoPanner(); q.pan.value = pan; a.connect(q); q.connect(to); n.push(q); } else a.connect(to);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; a.connect(w); w.connect(B.hall); n.push(w); } if (echo) { const w = ctx.createGain(); w.gain.value = echo; a.connect(w); w.connect(B.echo); n.push(w); } s.onended = () => { for (const x of n) x.disconnect(); M.live -= n.length; M.shots--; }; s.start(t); born(n.length); };
  // voice(): a handful of nodes that live and die together. end(t) stops them all.
  M.voice = () => { const n = [], src = [], mods = [], V = {
    mod(from, param) { from.connect(param); mods.push([from, param]); },
    osc(wave, f, cents = 0) { const o = ctx.createOscillator(); typeof wave === 'string' ? o.type = wave : o.setPeriodicWave(wave); o.frequency.value = f; o.detune.value = cents; n.push(o); src.push(o); return o; },
    air(name = 'air', rate = 1) { const s = ctx.createBufferSource(); s.buffer = bank.get(name); s.loop = true; s.playbackRate.value = rate; n.push(s); src.push(s); return s; },
    gain(v = 0) { const g = ctx.createGain(); g.gain.value = v; n.push(g); return g; }, filt(type, f, q = .7) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n.push(b); return b; }, pan(v) { const p = ctx.createStereoPanner(); p.pan.value = v; n.push(p); return p; },
    // full head-shaped panning, for the few sounds that must point somewhere (warnings). x right, y up, z behind
    head(p) { const E = M.ear, q = ctx.createPanner(); q.panningModel = 'HRTF'; q.distanceModel = 'inverse'; q.refDistance = 4; q.rolloffFactor = .55; const x = p[0]-E.p[0], z = p[2]-E.p[2]; q.positionX.value = x*E.right[0]+z*E.right[2]; q.positionY.value = p[1]-E.p[1]; q.positionZ.value = -(x*E.fwd[0]+z*E.fwd[2]); n.push(q); return q; },
    start(t) { for (const s of src) s.start(t); born(n.length); return V; }, end(t) { const last = src[src.length-1]; for (const s of src) s.stop(t); if (V.ending) return V; V.ending = true; last.onended = () => { for (const [a, p] of mods) try { a.disconnect(p); } catch {} for (const x of n) x.disconnect(); M.live -= n.length; M.shots--; V.over = true; }; return V; }, nodes: n };
    return V; };
  M.point = (q, p, up) => { const E = M.ear, t = ctx.currentTime, x = p[0]-E.p[0], z = p[2]-E.p[2]; q.positionX.setTargetAtTime(x*E.right[0]+z*E.right[2], t, .03); q.positionY.setTargetAtTime(p[1]+up-E.p[1], t, .03); q.positionZ.setTargetAtTime(-(x*E.fwd[0]+z*E.fwd[2]), t, .03); };
  // attack to peak, settle to sus, let go at off
  M.env = (p, t, a, peak, d, sus, off, rel) => { p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t+a); if (d) p.setTargetAtTime(peak*sus, t+a, d); p.setTargetAtTime(0, Math.max(t+a, off), rel); return Math.max(t+a, off)+rel*7.5; };
  // a loop that runs for the whole game, silent until its knob is turned
  M.loop = (name, to, rate = 1) => { const s = keep(ctx.createBufferSource()); s.buffer = bank.get(name); s.loop = true; s.playbackRate.value = rate; if (to) s.connect(to); s.start(ctx.currentTime, 0); return s; };
  // only one of a kind every so often: crowds of identical sounds become one
  M.gate = (key, secs) => { const t = ctx.currentTime, l = seats.get(key) ?? -9; if (t-l < secs) return false; seats.set(key, t); return true; };
  return M;
}
