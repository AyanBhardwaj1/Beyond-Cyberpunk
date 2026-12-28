// The band. Nothing is recorded and nothing is written out: harmony, rhythm and melody are composed bar by bar from the rules below.
// One clock and one chord are shared by every layer, so layers can come and go without ever disagreeing, and the rig's own sounds are tuned to the same chord.
//
//   roam    felt piano and a slow brass pad that breathes in and out, with long rests
//   fly     a wide horn line that climbs when he climbs, over quick high felt
//   hidden  low felt, a bowed fifth, a clock that will not divide evenly
//   fight   drums, a low brass engine, horn stabs. Locked to W.beat
import { clamp, rng } from '../../engine/math.js';
const MODES = { dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10] };
// chord roots as scale steps. Two halves are joined at random, so eight bars rarely come back the same
const PATHS = {
  calm: { dorian: [[0, 3], [0, 2], [6, 3], [4, 3], [2, 3]], lydian: [[0, 1], [0, 4], [5, 1], [2, 1], [4, 1]], mixo: [[0, 6], [3, 0], [4, 3], [6, 3], [0, 4]] },
  fight: { dorian: [[0, 0], [0, 2], [3, 6], [6, 3], [4, 3]], mixo: [[0, 6], [0, 3], [6, 3], [4, 6], [0, 0]], aeolian: [[0, 0], [5, 6], [2, 6], [3, 5], [0, 6]] },
  tense: { phrygian: [[0, 0], [0, 1], [0, 6], [1, 0]] } };
const CELLS = [[3, 1, 4], [2, 2, 4], [6, 2], [3, 3, 2], [4, 1, 3], [2, 4, 2], [1, 3, 4], [5, 3]];                                      // horn rhythms, in eighths, each fills a bar
const RISE = [[0, 3, 2], [0, 2, 4], [0, 4, 3], [1, 3, 4], [2, 0, 3], [0, 3, 5]], TOP = [[4, 5, 3], [3, 5, 4], [5, 4, 2], [3, 4, 6]];    // horn contours, in steps of a five-note scale
const FIGS = [[0, 3, 6, 10, 12], [0, 4, 6, 10, 14], [0, 2, 6, 8, 11, 14], [0, 6, 8, 14], [0, 3, 8, 11], [0, 4, 7, 10, 12, 14]], TURNS = [[0, 2, 1, 3, 2], [0, 1, 2, 4, 3, 1], [2, 0, 1, 3], [0, 3, 2, 1, 2, 4], [1, 2, 0, 3, 1]];   // the felt piano's broken chords
const SONGS = [[[4, 2], [6, 1], [10, 0]], [[2, 1], [6, 3], [8, 2]], [[0, 3], [6, 2], [8, 0], [12, 1]], [[4, 0], [8, 3]], [[3, 4], [6, 3], [12, 1]]];                                                 // and the few notes it sings: [sixteenth, step]
const FORMS = [[0, 0, 1, 0, 0, 0, 1, 1], [1, 0, 0, 0, 1, 0, 0, 1], [0, 1, 0, 0, 0, 1, 1, 0], [0, 0, 0, 1, 0, 0, 1, 0]];                  // which bars the horns stab in. The gaps are for the player
const LOW = ['x..o..x...o.x...', 'x...x..o..x...o.', 'x.o...x..o..x...', 'x..x...o.x....o.'];
const hz = m => 440*2**((m-69)/12), pick = (r, l) => l[Math.min(l.length-1, r()*l.length | 0)];
export function createMusic(W, M) {
  const { ctx } = M, r = rng((Math.random()*1e9) | 0), S = { bpm: 92, pos: 0, step: 0, bar: 0, off: 0, lock: 0, err: 0, tonic: 2, mode: 'dorian', mood: 'calm', chord: [2, 5, 9, 0], root: 2, scale: [], keys: 0, level: { pad: 0, pulse: 0, fly: 0, low: 0, drums: 0, stabs: 0 }, heat: 0, flow: 0, log: null, rest: false, redo: true };
  if (W.soundSeed) for (let i = 0; i < 7+W.soundSeed; i++) r();
  // ---- instruments
  const wave = (h, ph = 0) => { const re = new Float32Array(h.length+1), im = new Float32Array(h.length+1); h.forEach((a, i) => { im[i+1] = a; re[i+1] = a*ph; }); return ctx.createPeriodicWave(re, im); };
  const BRASS = wave([1, .82, .66, .56, .42, .33, .25, .20, .15, .12, .09, .07, .055, .043, .034, .027]), REED = wave([1, .28, .42, .12, .18, .05, .07, .02, .03], .2), BUS = {}, knobs = {};
  for (const k in S.level) { BUS[k] = M.gain(0); BUS[k].connect(M.bus.music); knobs[k] = M.knob(BUS[k].gain, 0); }
  const padF = M.filt('lowpass', 700, .6), padK = M.knob(padF.frequency), padH = M.gain(.55); padF.connect(BUS.pad); BUS.pad.connect(padH); padH.connect(M.bus.hall); const flyH = M.gain(.5); BUS.fly.connect(flyH); flyH.connect(M.bus.hall); const stabH = M.gain(.22); BUS.stabs.connect(stabH); stabH.connect(M.bus.hall); const wob = M.keep(ctx.createOscillator()), wobD = M.gain(7); wob.frequency.value = 5.1; wob.connect(wobD); wob.start();
  const note = (layer, what, t, midi, v) => { if (S.log) S.log.push([layer, what, +t.toFixed(3), midi, +v.toFixed(2), S.bar]); };
  // each key of the old felt piano is out by its own few cents, always the same few
  const bent = m => ((Math.imul(m*2654435761, 1) >>> 8) % 23-11)*.9;
  const felt = (layer, t, m, v, pan = 0, echo = .2, wet = .2) => { const [n, f] = m < 53 ? ['feltLow', 98] : m < 71 ? ['feltMid', 220] : ['feltHigh', 493.9]; note(layer, 'felt', t, m, v); M.play(n, t, v*.8, hz(m)/f*2**(bent(m)/1200), pan, BUS[layer], echo, wet, 900+v*5200); };
  // one horn note. open = how far the bell opens, crack = the note arrives late and low, like cold brass
  const horn = (layer, t, m, len, v, { open = 1, pan = 0, crack = 0, vib = 1, a = .045 } = {}) => {
    note(layer, 'horn', t, m, v); const V = M.voice(), f = hz(m), o1 = V.osc(BRASS, f, -5), o2 = V.osc(BRASS, f, 6), lp = V.filt('lowpass', 300, 1.1), g = V.gain(), p = V.pan(pan), off = t+len;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(p); p.connect(BUS[layer]); const top = Math.min(9000, f*(2.2+5.5*open*v)+260); lp.frequency.setValueAtTime(f*1.1+90, t); lp.frequency.linearRampToValueAtTime(top, t+a*1.7); lp.frequency.setTargetAtTime(top*.62, t+a*1.7, .22); lp.frequency.setTargetAtTime(f*1.2, off, .07);
    const sc = crack ? -170 : -28; for (const o of [o1, o2]) { const d = o.detune.value; o.detune.setValueAtTime(d+sc, t); o.detune.setTargetAtTime(d, t, crack ? .035 : .018); if (crack) o.detune.setTargetAtTime(d-38, off, .12); }
    if (vib && len > .5) { V.mod(wobD, o1.detune); V.mod(wobD, o2.detune); } V.start(t).end(M.env(g.gain, t, a, v*.30, .16, .8, off, .075)); };
  const stab = (t, notes, len, v, open) => { const V = M.voice(), lp = V.filt('lowpass', 500, 1.3), g = V.gain(), top = 700+4800*open*v; lp.connect(g); g.connect(BUS.stabs); notes.forEach((m, i) => { note('stabs', 'stab', t, m, v); for (const c of [-7, 6]) V.osc(BRASS, hz(m), c+(i-1)*3).connect(lp); }); lp.frequency.setValueAtTime(320, t); lp.frequency.linearRampToValueAtTime(top, t+.028); lp.frequency.setTargetAtTime(520, t+.04, len*.55); V.start(t).end(M.env(g.gain, t, .012, v*.17, .09, .7, t+len, .05)); };
  const bass = (t, m, len, v, open) => { note('drums', 'bass', t, m, v); const V = M.voice(), f = hz(m), lp = V.filt('lowpass', 200, 2.4), g = V.gain(), sub = V.gain(.55), top = 170+f*2+1500*open*v; V.osc(BRASS, f, -4).connect(lp); V.osc('sawtooth', f, 5).connect(lp); V.osc('sine', f).connect(sub); sub.connect(g); lp.connect(g); g.connect(BUS.drums); lp.frequency.setValueAtTime(top, t); lp.frequency.setTargetAtTime(140+f, t+.012, .055+.05*open); V.start(t).end(M.env(g.gain, t, .006, v*.27, .10, .55, t+len, .03)); };
  const bow = (t, m, len, v) => { note('low', 'bow', t, m, v); const V = M.voice(), f = hz(m), lp = V.filt('lowpass', 210+f, 1.6), g = V.gain(), n = V.filt('bandpass', f*6, 3), ng = V.gain(.05); V.osc('sawtooth', f, -6).connect(lp); V.osc(REED, f, 5).connect(lp); V.osc('sawtooth', f*1.4983, 3).connect(lp); V.air().connect(n); n.connect(ng); ng.connect(lp); lp.connect(g); g.connect(BUS.low); V.start(t).end(M.env(g.gain, t, len*.4, v*.16, 0, 1, t+len*.62, len*.12)); };
  const pad = (t, notes, len, v) => { const V = M.voice(), g = V.gain(); g.connect(padF); notes.forEach((m, i) => { note('pad', 'pad', t, m, v); const p = V.pan([-.55, .5, -.2, .3][i] ?? 0), a = V.gain([.9, .8, .75, .55][i] ?? .5); a.connect(p); p.connect(g); const o = V.osc(BRASS, hz(m), -6+i); o.connect(a); V.osc(REED, hz(m), 7-i*2).connect(a); V.mod(wobD, o.detune); }); V.start(t).end(M.env(g.gain, t, Math.min(1.5, len*.34), v*.13, 0, 1, t+len*.92, Math.min(.9, len*.22))); };
  const hit = (layer, n, t, v, rate = 1, pan = 0, wet = .1) => { note(layer, n, t, 0, v); M.play(n, t, v, rate, pan, BUS[layer], 0, wet, 0); };

  // ---- harmony
  const pc = (step, mode = S.mode) => (S.tonic+MODES[mode][((step % 7)+7) % 7]) % 12;
  let voices = [50, 57, 62, 65], path = [0, 3, 6, 3], chordAt = 0, chordBars = 2;
  function newSection(first) {
    const mood = S.level.drums > .2 ? 'fight' : S.level.low > .35 ? 'tense' : 'calm'; if (!first && r() < (mood === 'tense' ? .35 : .8)) { S.tonic = (S.tonic+pick(r, mood === 'fight' ? [2, 5, 3, 10] : [5, 7, 9, 3, 2, 8])) % 12; S.keys++; }
    S.mood = mood; const set = PATHS[mood], names = Object.keys(set); S.mode = names[r()*names.length | 0]; const l = set[S.mode], a = l[0], b = pick(r, l), c = pick(r, l), d = pick(r, l); path = [...a, ...b, ...(r() < .5 ? a : c), ...d]; chordAt = -1; motif = makeMotif(); groove = makeGroove();
  }
  function newChord() {
    chordAt++; if (chordAt >= path.length) newSection(); if (chordAt < 0) chordAt = 0; const d = path[chordAt % path.length], hot = S.level.drums > .2 || S.level.fly > .45; chordBars = hot ? 1 : 2;
    const colour = S.mood === 'tense' ? [0, 1, 4, 6] : S.mood === 'fight' ? [0, 2, 4, r() < .4 ? 8 : 7] : pick(r, [[0, 2, 4, 6], [0, 2, 4, 8], [0, 4, 6, 8], [0, 3, 4, 8]]); S.root = pc(d); S.degree = d; S.chord = colour.map(c => pc(d+c)); S.scale = MODES[S.mode].map(x => (S.tonic+x) % 12);
    // move each voice to the nearest free chord tone, keep the group in the middle of the keyboard
    const free = [...S.chord], next = []; for (const v of voices) { let best = null; for (const q of free) for (let o = 3; o < 7; o++) { const m = q+12*o, c = Math.abs(m-v)+Math.max(0, 48-m)*2+Math.max(0, m-72)*2+(next.includes(m) ? 50 : 0); if (!best || c < best[1]) best = [m, c, q]; } next.push(best[0]); free.splice(free.indexOf(best[2]), 1); } voices = next.sort((a, b) => a-b); S.voices = voices;
  }
  const near = (m, set) => { for (let d = 0; d < 7; d++) for (const s of [d, -d]) if (set.includes((((m+s) % 12)+12) % 12)) return m+s; return m; };
  // K: the tuning every other sound borrows
  const K = { near: (m, chord = true) => near(m, chord ? S.chord : S.scale), hz, rootMidi: o => S.root+12*(o+1), chordTone: (i, base) => { const l = []; for (let m = base; l.length <= i && m < 128; m++) if (S.chord.includes(m % 12)) l.push(m); return l[i] ?? base; },
    // a five-note ladder from the current scale, so that any run of steps sounds sung
    ladder: (i, base = 62) => { const m = MODES[S.mode], five = S.mode === 'phrygian' ? [0, 2, 3, 4, 6] : m[2] === 4 ? [0, 1, 2, 4, 5] : [0, 2, 3, 4, 6], f = five[((i % 5)+5) % 5], b = S.tonic+Math.round((base-S.tonic)/12)*12; return b+m[f]+12*Math.floor(i/5); } };

  // ---- melody and drums, invented per section
  let motif, groove; S.tonic = r()*12 | 0; const makeMotif = () => ({ a: pick(r, CELLS), b: pick(r, CELLS), s: pick(r, RISE), q: pick(r, TOP), fig: pick(r, FIGS), turn: pick(r, TURNS), song: pick(r, SONGS), arp: [2, 3, 5][r()*3 | 0], roll: r()*8 | 0, low: pick(r, LOW), poly: pick(r, [3, 5, 7]) });
  const makeGroove = () => { const k = Array(16).fill(0), t = Array(16).fill(0), b = Array(16).fill(-1), m = Array(16).fill(0); k[0] = 1; pick(r, [[6, 10], [3, 10], [7, 8], [6, 11], [8, 14], [3, 6, 12]]).forEach(i => { k[i] = .8; }); pick(r, [[3, 11, 14], [6, 7, 15], [2, 5, 13, 14], [10, 13, 15], [3, 7, 11]]).forEach((i, j) => { t[i] = .5+.12*j; }); const g = pick(r, [[3, 3, 2, 3, 3, 2], [3, 3, 3, 3, 2, 2], [2, 3, 3, 2, 3, 3], [4, 3, 3, 3, 3]]), n = pick(r, [[0, 0, 7, 0, 12, 10], [0, 7, 0, 5, 0, 12], [0, 12, 0, 0, 7, 5], [0, 0, 5, 7, 0, 10]]); let at = 0; g.forEach((x, i) => { b[at] = n[i % n.length]; at += x; }); m[pick(r, [2, 6, 10])] = .5; m[pick(r, [7, 11, 14])] = .35; return { k, t, b, m, half: r() < .3, form: pick(r, FORMS), stab: pick(r, [[0, 6], [3, 10], [0, 3, 6], [6, 12], [0, 11]]) }; };
  let phrase = 0, verse = 0, sung = 0, lastMidi = 69; newSection(true); newChord();
  function hornBar(t, d) {                                      // four bars that answer each other: a, a higher, the top, a long note that comes home
    const q = phrase++ % 4, cell = q === 3 ? (r() < .5 ? [8] : [2, 6]) : q === 2 ? motif.b : motif.a, sh = q === 2 ? motif.q : q === 3 ? [2, 0] : motif.s, climb = clamp((W.hero?.v?.[1] ?? 0)/14, -1, 1), base = 60+Math.round(climb*4)+(S.level.drums > .3 ? 2 : 0), lift = q === 1 ? 1 : 0; let at = 0, dir = 1;
    cell.forEach((e, i) => { const last = i === cell.length-1, k = sh[i % sh.length], strong = at % 4 === 0 || last; if (i) dir = k >= sh[(i-1) % sh.length] ? 1 : -1; let m = K.near(K.ladder(k+lift, base), strong); if (m === lastMidi && (i || r() < .7)) { const set = strong ? S.chord : S.scale; do m += dir; while (!set.includes(m % 12)); } if (m > 81) m -= 12;
      const t0 = t+at*2*d+(i ? (r()-.5)*.012 : 0), len = e*2*d*(last ? .84 : .97), v = .66+.12*(i === 0)+.10*(q === 2)+.08*r(); horn('fly', t0, m, len, v, { open: .75+.45*S.heat+.15*(q === 2), pan: -.12, crack: r() < .06, vib: last }); if (q >= 2 && e > 1) { let h = K.near(m-(q === 3 ? 7 : 5)); if (m-h < 3) h = K.near(m-9); horn('fly', t0+.014, h, len, v*.5, { open: .5, pan: .35, vib: last }); } lastMidi = m; at += e; });
  }

  // ---- one sixteenth
  function tick(n, t, d) {
    const s = ((n % 16)+16) % 16, L = S.level, hum = () => (r()-.5)*.008, sw = s % 2 ? d*.07 : 0; t += sw;
    if (s === 0) { S.bar++; const mood = L.drums > .2 ? 'fight' : L.low > .35 ? 'tense' : 'calm'; if (mood !== S.mood) { newSection(); newChord(); bars = 0; S.redo = true; } else if (++bars >= chordBars) { newChord(); bars = 0; S.redo = true; } if (L.fly > .12) hornBar(t, d); if (S.bar % 4 === 0) { groove.k[pick(r, [5, 7, 9, 13])] = r() < .5 ? .6 : 0; if (r() < .5) motif.roll = r()*8 | 0; if (r() < .35) motif.fig = pick(r, FIGS); if (r() < .3) groove.stab = pick(r, [[0, 6], [3, 10], [6, 12], [0, 11], [4, 7]]); if (r() < .4) groove.form = pick(r, FORMS); } if (L.low > .12 && S.bar % 2 === 0) bow(t, 24+S.root+(S.root < 4 ? 12 : 0), 30*d, .8*(.7+.3*r())); }
    if (s % 4 === 0 && S.redo && L.pad > .05) { S.redo = false; const len = ((chordBars-bars)*16-s)*d; if (len > 6*d) { pad(t, voices, len, .85); if (L.drums < .3 && L.low < .3) bassPad(t, 36+S.root-(S.root > 7 ? 12 : 0), len, .8); } }
    // the soft pulse: one small figure that keeps its shape while the chords move under it, and now and then a few sung notes above
    if (L.pulse > .03 && !S.rest) { const i = motif.fig.indexOf(s), odd = S.bar % 2; if (i >= 0 && !(odd && i === motif.fig.length-1 && S.bar % 4 === 3)) { const k = motif.turn[i % motif.turn.length]+(odd && i > 2 ? 1 : 0); felt('pulse', t+hum(), K.chordTone(k, 57), (i ? .30 : .50)+.16*r(), (k-2)*.17, .3, .3); }
      if (s === 0) sung = S.bar % 4 === (motif.roll & 1 ? 1 : 2) && r() < .72 ? 1+(verse++ % 3) : 0; if (sung && L.fly < .2) for (let j = 0; j < motif.song.length; j++) if (motif.song[j][0] === s) { const last = j === motif.song.length-1; if (sung === 3 && last && motif.song.length > 2) continue; const m = K.near(K.ladder(motif.song[j][1]+(sung === 2 ? (last ? -1 : 1) : 0), 70), last); felt('pulse', t+hum(), m, .40+.1*r(), .25, .45, .5); if (r() < .3) felt('pulse', t+.02, m-12, .2, -.2, 0, .3); } }
    if (L.fly > .12) { const i = (n+motif.roll) % 6; if (L.drums < .3 && (s % 2 === 0 || r() < .5)) felt('fly', t+hum(), K.chordTone(i > 3 ? 6-i : i, 72), .15+.13*(s % 4 === 0)+.06*r(), (i-2.5)*.22, .25, .3); if (L.drums < .3 && (s % 8 === 0 || (s === 6 && r() < .6))) hit('fly', 'tom0', t, .26+.1*(s === 0), .72, -.1, .25); if (s === 0 && L.drums < .3) felt('fly', t, 36+S.root % 12, .8, 0, 0, .1); }
    if (L.low > .06) { const c = motif.low[s]; if (c === 'x') felt('low', t+hum(), 36+S.root % 12, .62+.12*r(), -.1, .12, .2); if (c === 'o' && r() < .8) felt('low', t+hum(), 36+K.chordTone(1, 36) % 12+(r() < .3 ? 12 : 0), .4, .15, .3, .3); if (n % motif.poly === 0) hit('low', 'tick', t, .16+.08*r(), .8+.1*(n % 2), .45, .5); if (s === 0 || s === 3) hit('low', 'kick', t, s ? .22 : .34, .74, 0, .2); }
    if (L.drums > .04) {
      const h = S.heat, g = groove; if (g.k[s]) hit('drums', 'kick', t, .95*g.k[s], 1, 0, .04); else if (s % 4 === 0 && h > .45) hit('drums', 'kick', t, .62, 1, 0, .04); if (g.t[s] && h > .2) hit('drums', r() < .5 ? 'tom0' : 'tom1', t+hum(), .75*g.t[s], [1, 1.19, .84, 1.33][(s+S.bar) % 4], (s % 3-1)*.45, .16);
      if (g.half ? s === 8 : s === 4 || s === 12) hit('drums', r() < .5 ? 'snare0' : 'snare1', t, .72+.2*h, .94+.05*r(), .06, .14); else if (h > .6 && s % 2 && r() < .16) hit('drums', 'snare0', t, .16, 1.1, .2, .08); hit('drums', 'shake'+(r()*3 | 0), t+hum(), (s % 4 === 2 ? .20 : s % 2 ? .06 : .11)*(.7+.6*h), .95+.1*r(), .34, .02); if (g.m[s] && h > .3) hit('drums', 'rail'+(S.root % 3), t, .3*g.m[s]*(.6+h), 2**(((S.root+2) % 12-5)/12), -.5, .3);
      if (g.b[s] >= 0) { let m = 36+S.root; if (m > 43) m -= 12; bass(t, K.near(m+g.b[s]), d*(g.b[s] ? 1.6 : 2.2), .78+.14*r(), .35+.6*h); } if (S.bar % 8 === 7 && s >= 12) hit('drums', 'tom1', t, .4+.12*(s-12), 1.5-.14*(s-12), .3-.2*(s-12), .15);
      if (g.form[S.bar % 8] && g.stab.includes(s) && h > .3) stab(t, voices.slice(1).map(m => m < 55 ? m+12 : m), d*(s === 0 ? 3 : 1.5), .5+.35*h, .4+.5*h); if (s === 8 && S.bar % 8 === 7 && h > .4) M.play('swell', t, .22, 1.9/Math.max(.9, 8*d*1.9), 0, BUS.stabs, 0, .2, 0); }
  }
  const bassPad = (t, m, len, v) => { note('pad', 'root', t, m, v); const V = M.voice(), g = V.gain(); const up = V.gain(.5); V.osc(REED, hz(m+12), 3).connect(up); up.connect(g); V.osc('sine', hz(m)).connect(g); g.connect(padF); V.start(t).end(M.env(g.gain, t, .5, v*.085, 0, 1, t+len*.86, .4)); };
  let bars = 0, last = -1, calmFor = 0, singing = 60, flying = 0, unseen = 0;

  // ---- what the game is doing decides who plays
  function mix(dt, G) {
    const L = S.level, fight = G.fight, hid = G.hidden*(1-fight), fly = G.fly*(1-hid)*(1-.55*fight), k = (a, b, up, down) => a+(b-a)*(1-Math.exp(-dt/(b > a ? up : down)));
    S.heat = k(S.heat, G.heat, .8, 2.5); S.flow = Math.max(0, S.flow-dt*.22); if ((singing -= dt) < 0 && fight+hid+fly < .1) { S.rest = !S.rest; singing = S.rest ? 16+r()*14 : 55+r()*35; }                                      // music that never stops is wallpaper
    if (S.rest && fight+hid+fly > .25) { S.rest = false; singing = 50; } const roam = (1-fight)*(S.rest ? 0 : 1); L.pad = k(L.pad, G.quiet ? 0 : roam*(1-.55*hid)*(.8+.35*fly), 1.8, 1.4); L.pulse = k(L.pulse, G.quiet ? 0 : roam*(1-hid)*(1-.6*fly), 2, 1); L.fly = k(L.fly, G.quiet ? 0 : clamp(fly+(fight > .5 ? clamp(S.flow-.45)*1.1 : 0)), .7, 1.6); L.low = k(L.low, G.quiet ? 0 : hid, 1.2, 1.2); L.drums = k(L.drums, G.quiet ? 0 : fight, .12, .9); L.stabs = k(L.stabs, G.quiet ? 0 : fight, .12, 1.4);
    knobs.pad.to(L.pad*.70, .1); knobs.pulse.to(L.pulse*.72, .1); knobs.fly.to(L.fly*1.05, .1); knobs.low.to(L.low*.74, .1); knobs.drums.to(L.drums*.96, .06); knobs.stabs.to(L.stabs*1.22, .06); padK.to(520+900*fly+1100*fight+260*Math.sin(ctx.currentTime*.21)+240, .4);
  }
  // follow W.beat without ever jumping: run a little fast or slow until the two agree
  function clock(dt, G) {
    const b = W.beat, now = ctx.currentTime, free = !b || !(b.bpm > 20), bpm = free ? 92 : clamp(b.bpm, 50, 200), slow = clamp(W.state === 'play' ? W.slow ?? 1 : 1, .25, 1); S.bpm += (bpm-S.bpm)*Math.min(1, dt*6); const base = S.bpm/60*slow; let rate = base;
    if (!free && W.state === 'play') { let e = b.phase-(S.pos-Math.floor(S.pos)); e -= Math.round(e); S.err = e; if (G.fight > .3 && Math.abs(e) > .42 && S.lock < .3) S.pos += e; else rate = base*(1+clamp(e*(G.fight > .3 ? 2.6 : 1), -.30, .30)); S.lock += ((Math.abs(e) < .12 ? 1 : 0)-S.lock)*Math.min(1, dt*3); } else S.err = 0;
    S.rate = rate; return now;
  }
  let was = 0, inFight = false;
  S.update = (dt, G) => {
    mix(dt, G); const now0 = ctx.currentTime; if (!was) { was = now0; last = Math.floor(S.pos*4); } S.pos += Math.min(.25, now0-was)*(S.rate ?? 0); was = now0; const now = clock(dt, G); if (G.quiet && S.level.pad+S.level.drums+S.level.fly+S.level.low < .02) { last = Math.max(last, Math.floor(S.pos*4)); return; }
    if (G.fight > .3 && !inFight) { inFight = true; const b = Math.round(S.pos), c = W.beat?.count ?? b; S.off = (((b-c) % 4)+4) % 4; enter(now); } else if (G.fight < .05 && inFight) inFight = false;                                     // bars start where the Choir count one
    const lead = Math.min(.04, ctx.outputLatency || ctx.baseLatency || 0), d = .25/S.rate; let guard = 0;
    for (let n = last+1; guard++ < 12; n++) { const t = now+(n/4-S.pos)/S.rate-lead; if (t > now+.11) break; last = n; if (t > now-.09) tick(n-S.off*4, Math.max(now+.002, t), d); }
    M.echoTime(d*3);
  };
  const enter = now => { S.redo = true; M.play('boom', now, .5, 1, 0, BUS.stabs, 0, .3, 0); };
  // ---- played by the player
  // a blow struck near the beat is answered by the band, in key, on the nearest sixteenth
  S.accent = (kind, on) => {
    if (S.level.drums < .1) return; const now = ctx.currentTime, g = Math.ceil(S.pos*4-.15)/4, t = Math.max(now, Math.min(now+.07, now+(g-S.pos)/S.rate)), heavy = kind !== 'light'; if (on) S.flow = Math.min(1.2, S.flow+(heavy ? .26 : .17)); else S.flow = Math.max(0, S.flow-.05); if (!M.gate('accent', .07)) return;
    const i = S.flow*6 | 0; if (heavy) { stab(t, [voices[0]+12, voices[1]+12, voices[2]+12], .30, on ? .95 : .55, on ? 1 : .4); if (on) hit('stabs', 'rail'+(S.root % 3), t, .22, 1.2, .3, .4); } else if (on) { horn('stabs', t, K.chordTone(Math.min(i, 5), 57), .13, .62, { open: 1.1, vib: 0, a: .010 }); } else felt('stabs', t, K.chordTone(i, 46), .5, 0, 0, .1); };
  // the fight is over: one open chord, then the room
  S.cadence = () => { const t = ctx.currentTime+.05; S.level.drums *= .3; S.level.stabs = 1; stab(t, [voices[0], voices[1]+12, voices[2]+12, voices[3]+12].slice(0, 4), 1.5, .62, .6); M.play('boom', t, .6, .9, 0, BUS.stabs, 0, .4, 0); S.redo = true; S.rest = false; singing = 45; };
  S.bus = BUS; S.K = K; S.onBeat = () => { const b = W.beat; if (!b) return Math.abs(S.pos-Math.round(S.pos)) < .16; return Math.min(b.phase, 1-b.phase) < .16; }; S.horn = horn; S.felt = felt; S.BRASS = BRASS; S.REED = REED;
  return S;
}
