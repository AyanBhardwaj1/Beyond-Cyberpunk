// The band. Nothing is recorded and nothing is written out bar by bar: harmony, rhythm and answers are composed as you play, from the rules below.
// One clock and one chord are shared by every layer, so layers can come and go without ever disagreeing, and the rig's own sounds are tuned to the same chord.
//
//   the figure  "the fall and the catch", written for this game: from the high keynote down a fourth, down another fourth, and it hangs. The second time it is
//               thrown up past where it began. Steps of the scale: 7 4 1 3 | 7 4 1 8 9 8. It is his: it only sounds when he does something
//   street      cold pad, a few warm felt notes, long rests
//   moving      a slow heavy beat under it, with the bent bass
//   height      ice: glass plucks in threes over the four, colder and emptier the higher he is
//   speed       a break at double time, bass in eighths, the figure on a cutting lead, a brass answer
//   hidden      low felt, a bowed fifth, a clock that will not divide evenly
//   fight       slabs, iron, distorted bass, stabs. Locked to W.beat
//   the drop    S.leap() cuts the band and lets three notes of the figure fall with him; S.caught() brings everything in on that very moment.
//               S.finish() does the same for the last blow of a fight, one bar later
import { clamp, rng } from '../../engine/math.js';
const MODES = { dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10] };
// chord roots as scale steps. Halves are joined at random, so eight bars rarely come back the same
const PATHS = {
  calm: { dorian: [[0, 3], [0, 6], [2, 3], [0, 4]], aeolian: [[0, 5], [0, 3], [5, 6], [3, 4]], mixo: [[0, 6], [3, 0], [4, 3]] },
  flight: { aeolian: [[0, 5], [5, 6], [3, 6], [0, 2]], dorian: [[0, 3], [6, 3], [0, 2]], mixo: [[0, 6], [3, 6], [0, 4]] },
  fight: { aeolian: [[0, 0], [5, 6], [0, 5], [3, 5], [0, 6]], dorian: [[0, 0], [0, 2], [3, 6], [6, 3]], phrygian: [[0, 0], [0, 1], [6, 0]] },
  tense: { phrygian: [[0, 0], [0, 1], [0, 6], [1, 0]] } };
const FIGURE = { a: [[0, 3, 7], [3, 3, 4], [6, 2, 1], [8, 8, 3]], b: [[0, 3, 7], [3, 3, 4], [6, 2, 1], [8, 4, 8], [12, 2, 9], [14, 2, 8]], home: [[0, 6, 7], [6, 2, 6], [8, 8, 7]], lift: [[0, 6, 8], [6, 2, 9], [8, 6, 11], [14, 2, 9]], fall: [[0, 4, 7], [4, 4, 4], [8, 7, 1]] };      // [sixteenth, length, scale step]
const FLY = ['lift', 'home', '', 'horn', 'a', 'b', 'home', 'horn'];                                                                          // eight bars in the air. After a catch it starts with the throw
const CELLS = [[3, 1, 4], [2, 2, 4], [6, 2], [3, 3, 2], [4, 1, 3], [2, 4, 2], [1, 3, 4], [5, 3]];                                      // answers in brass: rhythms in eighths, each fills a bar
const RISE = [[0, 3, 2], [0, 2, 4], [0, 4, 3], [1, 3, 4], [2, 0, 3], [0, 3, 5]], TOP = [[4, 5, 3], [3, 5, 4], [5, 4, 2], [3, 4, 6]];
const FIGS = [[0, 6, 10], [0, 3, 8, 14], [0, 6, 8, 14], [0, 4, 10, 12], [0, 8, 11], [0, 3, 6, 12]], TURNS = [[0, 2, 1, 3], [0, 1, 3, 2], [2, 0, 1, 3], [0, 3, 1, 2]];
const FORMS = [[0, 0, 1, 0, 0, 0, 1, 1], [1, 0, 0, 0, 1, 0, 0, 1], [0, 1, 0, 0, 0, 1, 1, 0], [0, 0, 0, 1, 0, 0, 1, 0]];                  // which bars the stabs play in. The gaps are for the player
const LOW = ['x..o..x...o.x...', 'x...x..o..x...o.', 'x.o...x..o..x...', 'x..x...o.x....o.'];
// drums, one letter a sixteenth: X hard, x softer, g barely. Bass: a number is semitones over the root, - is silence, a is the octave
const SLOW = ['X..x......X.....', 'X......x..X..x..', 'X.........Xx....', 'X.....x..X......', 'X..x..x.........'], SLOWB = ['0--0------0---7-', '0------0--a--7--', '0-----0---00----', '0--0--7----a----'];
const BREAK = ['X.....x...X.....', 'X..x......X..x..', 'X.....x..xX.....', 'X.x.......X...x.'], GHOST = ['.......g.g.....g', '..g....g.....g..', '.......g......gg', '...g.....g.g....'], RUN = ['00a00a0070070a07', '0a000a0075007a00', '000a00a000a70070', '0070a00700a00700'];
const HEAVY = ['X.....x...X..x..', 'X..x..X...X.....', 'X.....X..xX.....', 'X..x...x..X...x.', 'X.x...X...x..x..'], RIFF = ['0--0--0-7--5----', '00-0--a-00-7--5-', '0--0--a--0--7-5-', '0-00-0--5-55-7--', '0--a--0--0-7--5-'];
const hz = m => 440*2**((m-69)/12), pick = (r, l) => l[Math.min(l.length-1, r()*l.length | 0)], loud = { X: 1, x: .72, g: .24, '.': 0 }, semi = c => c === '-' ? -1 : c === 'a' ? 12 : +c;
export function createMusic(W, M) {
  const { ctx } = M, r = rng((Math.random()*1e9) | 0), S = { bpm: 92, pos: 0, bar: 0, off: 0, lock: 0, err: 0, tonic: 2, mode: 'dorian', mood: 'calm', chord: [2, 5, 9, 0], root: 2, scale: [], keys: 0, level: { pad: 0, pulse: 0, high: 0, beat: 0, fly: 0, brk: 0, low: 0, drums: 0, stabs: 0, tail: 0, bass: 0, lead: 1 }, heat: 0, flow: 0, drive: 0, log: null, rest: false, redo: true, cut: null, drops: 0, sing: [] };
  if (W.soundSeed) for (let i = 0; i < 7+W.soundSeed; i++) r();
  // ---- instruments
  const wave = (h, ph = 0) => { const re = new Float32Array(h.length+1), im = new Float32Array(h.length+1); h.forEach((a, i) => { im[i+1] = a; re[i+1] = a*ph; }); return ctx.createPeriodicWave(re, im); };
  const BRASS = wave([1, .82, .66, .56, .42, .33, .25, .20, .15, .12, .09, .07, .055, .043, .034, .027]), REED = wave([1, .28, .42, .12, .18, .05, .07, .02, .03], .2), HOLLOW = wave([1, .04, .44, .03, .27, .02, .18, .02, .12, .01, .08, 0, .05]), BUS = {}, knobs = {};
  // the desk of the band. band = everything the cut can silence. pump = what steps back for the kick. crush = the kit once more, flattened, underneath itself
  const band = M.gain(1), bandK = M.knob(band.gain, 1), pump = M.gain(1), kit = M.gain(1), crush = M.keep(ctx.createWaveShaper()), crushG = M.gain(.30); { const floor = M.filt('highpass', 40, .8), knock = M.filt('peaking', 105, .9), air = M.filt('highshelf', 5200); knock.gain.value = 2.5; air.gain.value = 3.5; M.chain(band, floor, M.bus.music); M.chain(kit, knock, air, band); } pump.connect(band); 
  const curve = (n, f) => { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = f(i/(n-1)*2-1); return c; }; crush.curve = curve(1025, x => Math.tanh(x*5)*.8); kit.connect(crush); crush.connect(crushG); crushG.connect(band);
  for (const k in S.level) { BUS[k] = M.gain(k === 'lead' ? 1 : 0); BUS[k].connect({ beat: kit, brk: kit, drums: kit, tail: kit, bass: pump, fly: pump, pulse: pump, stabs: band, low: band, lead: M.bus.music, pad: M.bus.music, high: M.bus.music }[k]); if (k !== 'lead') knobs[k] = M.knob(BUS[k].gain, 0); }
  const send = (k, v) => { const g = M.gain(v); BUS[k].connect(g); g.connect(M.bus.hall); };
  const padF = M.filt('lowpass', 900, .8), padK = M.knob(padF.frequency), padC = M.filt('highpass', 150, .6), frost = M.filt('bandpass', 2600, 2.2), frostK = M.knob(frost.frequency), frostG = M.gain(.0), frostV = M.knob(frostG.gain, 0), padP = M.gain(1); padF.connect(padP); frost.connect(frostG); frostG.connect(padP); padP.connect(padC); padC.connect(BUS.pad); send('pad', .6); send('high', .75); send('fly', .45); send('stabs', .22); send('lead', .32); send('beat', .10); send('tail', .22);
  const wob = M.keep(ctx.createOscillator()), wobD = M.gain(7); wob.frequency.value = 5.1; wob.connect(wobD); wob.start(); const slowO = M.keep(ctx.createOscillator()), slowD = M.gain(9); slowO.frequency.value = .23; slowO.connect(slowD); slowO.start();
  // the bent bass: every note goes through the same overloaded box; its lowest octave goes round it, clean, so the weight stays
  const dirt = M.gain(1), dirtK = M.knob(dirt.gain, 1), box = M.keep(ctx.createWaveShaper()), boxOut = M.gain(.56); box.curve = curve(2049, x => { const y = Math.tanh(x*4.2+.35)-Math.tanh(.35); return y*.8+.2*Math.sin(y*4.4); }); box.oversample = '2x'; { const mid = M.filt('peaking', 1250, .8); mid.gain.value = 9; M.chain(dirt, box, M.filt('highpass', 104, .7), mid, M.filt('lowpass', 4600, .8), boxOut, BUS.bass); }
  // the lead: two saws leaning on each other, a little overdriven, a long way from polite
  const edge = M.gain(1), edgeS = M.keep(ctx.createWaveShaper()); edgeS.curve = curve(1025, x => Math.tanh(x*2.4)*.9); M.chain(edge, edgeS, M.filt('highpass', 180, .7), M.filt('lowpass', 5200, .7), M.gain(.34), BUS.lead); { const e = M.gain(.30); BUS.lead.connect(e); e.connect(M.bus.echo); }
  const note = (layer, what, t, midi, v) => { if (S.log) S.log.push([layer, what, +t.toFixed(3), midi, +v.toFixed(2), S.bar]); };
  const ring = []; const track = (V, g, off) => { if (ring.length > 12) ring.shift(); ring.push([V, g, off]); };                                    // long notes that a cut has to take with it
  // each key of the old felt piano is out by its own few cents, always the same few
  const bent = m => ((Math.imul(m*2654435761, 1) >>> 8) % 23-11)*.9;
  const felt = (layer, t, m, v, pan = 0, echo = .2, wet = .2) => { const [n, f] = m < 53 ? ['feltLow', 98] : m < 71 ? ['feltMid', 220] : ['feltHigh', 493.9]; note(layer, 'felt', t, m, v); M.play(n, t, v*.8, hz(m)/f*2**(bent(m)/1200), pan, BUS[layer], echo, wet, 900+v*5200); };
  const ice = (layer, t, m, v, pan = 0, echo = .4) => { note(layer, 'ice', t, m, v); M.play('ice', t, v, hz(m)/880, pan, BUS[layer], echo, 0, 0); };
  const hit = (layer, n, t, v, rate = 1, pan = 0, wet = 0) => { note(layer, n, t, 0, v); M.play(n, t, v, rate, pan, BUS[layer], 0, wet, 0); };
  // a kick pushes the harmony down for a moment, which is what makes it feel big
  const kick = (layer, t, v, rate = 1, deep = .5) => { hit(layer, 'slab', t, v*.92, rate); if (v < .5) return; pump.gain.setTargetAtTime(1-deep*v, t, .006); pump.gain.setTargetAtTime(1, t+.07, .075); };
  // one horn note. open = how far the bell opens, crack = the note arrives late and low, like cold brass
  const horn = (layer, t, m, len, v, { open = 1, pan = 0, crack = 0, vib = 1, a = .045 } = {}) => {
    note(layer, 'horn', t, m, v); const V = M.voice(), f = hz(m), o1 = V.osc(BRASS, f, -5), o2 = V.osc(BRASS, f, 6), lp = V.filt('lowpass', 300, 1.1), g = V.gain(), p = V.pan(pan), off = t+len;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(p); p.connect(BUS[layer]); const top = Math.min(9000, f*(2.2+5.5*open*v)+260); lp.frequency.setValueAtTime(f*1.1+90, t); lp.frequency.linearRampToValueAtTime(top, t+a*1.7); lp.frequency.setTargetAtTime(top*.62, t+a*1.7, .22); lp.frequency.setTargetAtTime(f*1.2, off, .07);
    const sc = crack ? -170 : -28; for (const o of [o1, o2]) { const d = o.detune.value; o.detune.setValueAtTime(d+sc, t); o.detune.setTargetAtTime(d, t, crack ? .035 : .018); if (crack) o.detune.setTargetAtTime(d-38, off, .12); }
    if (vib && len > .5) { V.mod(wobD, o1.detune); V.mod(wobD, o2.detune); } V.start(t).end(M.env(g.gain, t, a, v*.30, .16, .8, off, .075)); if (len > .4) track(V, g, off); };
  let bladeAt = 0;                                              // the lead slides in from the note it just left
  const blade = (t, m, len, v, open = 1, from = 0) => { note('lead', 'blade', t, m, v); const V = M.voice(), f = hz(m), f0 = hz(from || m), o = [V.osc('sawtooth', f, -9), V.osc('sawtooth', f, 9), V.osc(HOLLOW, f/2, 3)], lp = V.filt('lowpass', 600, 2.6), g = V.gain(), top = Math.min(8200, f*(2+6*open*v)+500); for (const q of o) { q.connect(lp); const b = q === o[2] ? .5 : 1; q.frequency.setValueAtTime(f0*b, t); q.frequency.setTargetAtTime(f*b, t, .022); V.mod(wobD, q.detune); } lp.connect(g); g.connect(edge); lp.frequency.setValueAtTime(f*1.4, t); lp.frequency.linearRampToValueAtTime(top, t+.035); lp.frequency.setTargetAtTime(f*2.2+300, t+.05, .20+len*.3); V.start(t).end(M.env(g.gain, t, .010, v*.24, .20, .72, t+len, .05)); if (len > .4) track(V, g, t+len); };
  const stab = (t, notes, len, v, open) => { const V = M.voice(), lp = V.filt('lowpass', 500, 1.6), g = V.gain(), top = 700+5400*open*v; lp.connect(g); g.connect(BUS.stabs); notes.forEach((m, i) => { note('stabs', 'stab', t, m, v); V.osc(BRASS, hz(m), -7+(i-1)*3).connect(lp); V.osc('sawtooth', hz(m), 7+(i-1)*3).connect(lp); }); lp.frequency.setValueAtTime(320, t); lp.frequency.linearRampToValueAtTime(top, t+.018); lp.frequency.setTargetAtTime(480, t+.03, len*.5); V.start(t).end(M.env(g.gain, t, .008, v*.13, .09, .6, t+len, .045)); };
  const bass = (t, m, len, v, open) => { note('bass', 'bass', t, m, v); const V = M.voice(), f = hz(m), lp = V.filt('lowpass', 200, 4.5), g = V.gain(), sub = V.gain(), top = 190+f*3+2300*open*v; V.osc('sawtooth', f, -8).connect(lp); V.osc('sawtooth', f, 8).connect(lp); V.osc('square', f/2).connect(lp); lp.connect(g); g.connect(dirt); lp.frequency.setValueAtTime(top, t); lp.frequency.setTargetAtTime(230+f*2.2+500*open*open, t+.012, .05+.09*open); V.osc('sine', f > 88 ? f/2 : f).connect(sub); sub.connect(BUS.bass); M.env(sub.gain, t, .008, v*.23, .12, .7, t+len, .035); V.start(t).end(M.env(g.gain, t, .005, v*.34, .12, .6, t+len, .028)); if (len > .4) track(V, g, t+len); };
  const bow = (t, m, len, v) => { note('low', 'bow', t, m, v); const V = M.voice(), f = hz(m), lp = V.filt('lowpass', 210+f, 1.6), g = V.gain(), n = V.filt('bandpass', f*6, 3), ng = V.gain(.05); V.osc('sawtooth', f, -6).connect(lp); V.osc(REED, f, 5).connect(lp); V.osc('sawtooth', f*1.4983, 3).connect(lp); V.air().connect(n); n.connect(ng); ng.connect(lp); lp.connect(g); g.connect(BUS.low); V.start(t).end(M.env(g.gain, t, len*.4, v*.16, 0, 1, t+len*.62, len*.12)); };
  // the cold pad: hollow tubes, wide apart, with frost on top that moves by itself
  const pad = (t, notes, len, v) => { const V = M.voice(), g = V.gain(); g.connect(padF); g.connect(frost); notes.forEach((m, i) => { note('pad', 'pad', t, m, v); const p = V.pan([-.7, .65, -.3, .4][i] ?? 0), a = V.gain([.9, .8, .75, .6][i] ?? .5), o = V.osc(HOLLOW, hz(m), -8+i*2), q = V.osc('sawtooth', hz(m), 8-i*2), qg = V.gain(.34); a.connect(p); p.connect(g); o.connect(a); q.connect(qg); qg.connect(a); V.mod(slowD, o.detune); }); V.start(t).end(M.env(g.gain, t, Math.min(1.7, len*.34), v*.13, 0, 1, t+len*.92, Math.min(1, len*.22))); };
  const under = (t, m, len, v) => { note('pad', 'root', t, m, v); const V = M.voice(), g = V.gain(); V.osc('sine', hz(m)).connect(g); g.connect(BUS.pad); V.start(t).end(M.env(g.gain, t, .5, v*.085, 0, 1, t+len*.86, .4)); };

  // ---- harmony
  const pc = (step, mode = S.mode) => (S.tonic+MODES[mode][((step % 7)+7) % 7]) % 12;
  let voices = [50, 57, 62, 65], path = [0, 3, 6, 3], chordAt = 0, chordBars = 2, motif, groove;
  const moodNow = () => S.level.tail > .3 ? 'flight' : S.level.drums > .2 ? 'fight' : S.level.low > .35 ? 'tense' : S.level.fly > .4 ? 'flight' : 'calm';
  // a new section. When only the mood changes the keynote stays, so that what he does is always in the key it happened in
  function newSection(move, mood = moodNow()) {
    if (move && r() < (mood === 'tense' ? .35 : .75)) { S.tonic = (S.tonic+pick(r, mood === 'fight' ? [2, 5, 3, 10] : [5, 7, 3, 10, 2, 8])) % 12; S.keys++; }
    S.mood = mood; const set = PATHS[mood], names = Object.keys(set); S.mode = names[r()*names.length | 0]; const l = set[S.mode], a = l[0], b = pick(r, l), c = pick(r, l), d = pick(r, l); path = [...a, ...b, ...(r() < .5 ? a : c), ...d]; chordAt = -1; motif = makeMotif(); groove = makeGroove();
  }
  function newChord() {
    chordAt++; if (chordAt >= path.length) newSection(true); if (chordAt < 0) chordAt = 0; const d = path[chordAt % path.length], hot = S.mood === 'fight' || S.mood === 'flight'; chordBars = hot ? 1 : 2;
    const colour = S.mood === 'tense' ? [0, 1, 4, 6] : S.mood === 'fight' ? [0, 2, 4, r() < .4 ? 8 : 7] : pick(r, [[0, 4, 8, 2], [0, 4, 8, 6], [0, 3, 4, 8], [0, 2, 4, 8]]); S.root = pc(d); S.degree = d; S.chord = colour.map(c => pc(d+c)); S.scale = MODES[S.mode].map(x => (S.tonic+x) % 12);
    // move each voice to the nearest free chord tone, keep the group in the middle of the keyboard
    const free = [...S.chord], next = []; for (const v of voices) { let best = null; for (const q of free) for (let o = 3; o < 7; o++) { const m = q+12*o, c = Math.abs(m-v)+Math.max(0, 50-m)*2+Math.max(0, m-74)*2+(next.includes(m) ? 50 : 0); if (!best || c < best[1]) best = [m, c, q]; } next.push(best[0]); free.splice(free.indexOf(best[2]), 1); } voices = next.sort((a, b) => a-b); S.voices = voices;
  }
  const near = (m, set) => { for (let d = 0; d < 7; d++) for (const s of [d, -d]) if (set.includes((((m+s) % 12)+12) % 12)) return m+s; return m; };
  // K: the tuning every other sound borrows
  const K = { near: (m, chord = true) => near(m, chord ? S.chord : S.scale), hz, rootMidi: o => S.root+12*(o+1), chordTone: (i, base) => { const l = []; for (let m = base; l.length <= i && m < 128; m++) if (S.chord.includes(m % 12)) l.push(m); return l[i] ?? base; },
    // a five-note ladder from the current scale, so that any run of steps sounds sung
    ladder: (i, base = 62) => { const m = MODES[S.mode], five = S.mode === 'phrygian' ? [0, 2, 3, 4, 6] : m[2] === 4 ? [0, 1, 2, 4, 5] : [0, 2, 3, 4, 6], f = five[((i % 5)+5) % 5], b = S.tonic+Math.round((base-S.tonic)/12)*12; return b+m[f]+12*Math.floor(i/5); },
    // a step of the scale counted from the keynote nearest to base
    step: (k, base = 60) => S.tonic+Math.round((base-S.tonic)/12)*12+MODES[S.mode][((k % 7)+7) % 7]+12*Math.floor(k/7) };
  S.tonic = r()*12 | 0; const makeMotif = () => ({ a: pick(r, CELLS), b: pick(r, CELLS), s: pick(r, RISE), q: pick(r, TOP), fig: pick(r, FIGS), turn: pick(r, TURNS), roll: r()*8 | 0, low: pick(r, LOW), poly: pick(r, [3, 5, 7]), ice: pick(r, [3, 5, 6]), drift: r()*4 | 0 });
  const makeGroove = () => ({ slow: pick(r, SLOW), slowB: pick(r, SLOWB), brk: pick(r, BREAK), ghost: pick(r, GHOST), run: pick(r, RUN), heavy: pick(r, HEAVY), riff: pick(r, RIFF), half: r() < .3, iron: pick(r, [[6], [14], [6, 14], [11], [3, 11]]), form: pick(r, FORMS), stab: pick(r, [[0, 3, 6, 8], [0, 6], [3, 10], [0, 3, 6], [6, 12]]) });

  // ---- melody. A bar is planned at its first sixteenth and played one note at a time, so that a cut can stop it between two notes
  const line = Array.from({ length: 16 }, () => []); let phrase = 0, lastMidi = 69, flyBar = 4, fightLine = -1;
  const clear = () => { for (const l of line) l.length = 0; };
  function say(name, how, { base = 62, v = .8, open = 1, low = false } = {}) { for (const [at, len, k] of FIGURE[name]) line[at].push([how, K.step(k, base), len, v*(at === 0 ? 1.05 : 1), open, low]); }
  function play(e, t, d) { const [how, m, len, v, open, low] = e, n = len*d*.94; if (how === 'blade') { blade(t, m, n, v, open, bladeAt); if (low) horn('fly', t+.008, m-12, n, v*.8, { open: .8, pan: -.3, vib: len > 3 }); bladeAt = m; } else if (how === 'horn') horn('fly', t, m, n, v, { open, pan: e[6] ?? -.12, crack: r() < .06, vib: len > 3 }); else if (how === 'ice') ice('high', t, m, v, .1, .6); else felt('pulse', t, m, v, .15, .4, .4); }
  function answer() {                                      // brass that answers the figure: a shape from the section, higher when he climbs
    const q = phrase++ % 2, cell = q ? (r() < .5 ? [2, 6] : motif.b) : motif.a, sh = q ? motif.q : motif.s, climb = clamp((W.hero?.v?.[1] ?? 0)/14, -1, 1), base = 60+Math.round(climb*4); let at = 0, dir = 1;
    cell.forEach((e, i) => { const last = i === cell.length-1, k = sh[i % sh.length], strong = at % 4 === 0 || last; if (i) dir = k >= sh[(i-1) % sh.length] ? 1 : -1; let m = K.near(K.ladder(k, base), strong); if (m === lastMidi && (i || r() < .7)) { const set = strong ? S.chord : S.scale; do m += dir; while (!set.includes(m % 12)); } if (m > 81) m -= 12; const v = .64+.12*(i === 0)+.08*r(); line[at*2].push(['horn', m, e*2, v, .8+.4*S.heat, false, -.15]); if (e > 1) { let h = K.near(m-5); if (m-h < 3) h = K.near(m-9); line[at*2].push(['horn', h, e*2, v*.5, .5, false, .35]); } lastMidi = m; at += e; });
  }

  // ---- one sixteenth
  let bars = 0, last = -1, singing = 60, tailBar = 0;
  function tick(n, t, d) {
    const s = ((n % 16)+16) % 16, L = S.level, g0 = () => (r()-.5)*.007, straight = t, cut = !!S.cut; t += s % 2 ? d*.05 : 0;
    if (s === 0) {
      S.bar++; const mood = moodNow(); clear(); if (mood !== S.mood) { newSection(false); newChord(); bars = 0; S.redo = true; } else if (++bars >= chordBars) { newChord(); bars = 0; S.redo = true; }
      if (L.tail > .3) { const b = tailBar++; if (b < 3) say(['a', 'b', 'home'][b], 'blade', { v: .84-.05*b, open: 1-.15*b, low: true, base: 60 }); if (b === 3) S.tailT = Math.min(S.tailT, 1.2); }
      else if (L.fly > .3) { const w = FLY[flyBar++ % 8]; if (w === 'horn') answer(); else if (w) say(w, 'blade', { v: .60+.22*S.drive, open: .55+.6*S.drive, low: S.drive > .55 || w === 'lift', base: 60 }); }
      else if (S.sing.length && L.drums < .4) say(S.sing.shift(), L.high > .45 ? 'ice' : 'felt', { v: .62, base: L.high > .45 ? 72 : 62 });
      else { flyBar = 4; if (L.drums > .4 && S.bar % 8 === 0) fightLine = S.flow > .42 || S.heat > .72 ? 0 : -1; if (L.drums > .4 && fightLine >= 0 && fightLine < 3) say(['a', 'b', 'home'][fightLine++], 'blade', { v: .62+.12*S.heat, open: .8, base: 60 });
        else if (L.drums < .1 && L.low < .2 && !S.rest && S.bar % 8 === 5 && r() < .75) say('fall', L.high > .45 ? 'ice' : 'felt', { v: .40, base: L.high > .45 ? 72 : 62 }); }                    // now and then somebody remembers him: the fall, never the catch
      if (S.bar % 4 === 0) { if (r() < .4) groove.riff = pick(r, RIFF); if (r() < .35) groove.heavy = pick(r, HEAVY); if (r() < .35) motif.fig = pick(r, FIGS); if (r() < .4) groove.form = pick(r, FORMS); if (r() < .3) groove.stab = pick(r, [[0, 3, 6, 8], [0, 6], [6, 12], [0, 11]]); if (r() < .4) groove.brk = pick(r, BREAK); if (r() < .4) groove.run = pick(r, RUN); if (r() < .4) groove.slowB = pick(r, SLOWB); motif.drift = r()*4 | 0; }
      if (L.low > .12 && S.bar % 2 === 0) bow(t, 24+S.root+(S.root < 4 ? 12 : 0), 30*d, .8*(.7+.3*r()));
    }
    for (const e of line[s]) if (!cut) play(e, t+(s ? g0() : 0), d);
    if (s % 4 === 0 && S.redo && L.pad > .05) { S.redo = false; const len = ((chordBars-bars)*16-s)*d; if (len > 6*d) { pad(t, voices, len, .85); if (L.bass < .3 && L.low < .3) under(t, 36+S.root-(S.root > 7 ? 12 : 0), len, .8); } }
    const low = 36+S.root-(S.root > 6 ? 12 : 0);                // where the bass lives: F sharp to F
    // warm, close to the ground: one small figure that keeps its shape while the chords move under it
    if (L.pulse > .03 && !S.rest && !cut) { const i = motif.fig.indexOf(s); if (i >= 0 && !(S.bar % 2 && i === motif.fig.length-1)) { const k = motif.turn[i % motif.turn.length]; felt('pulse', t+g0(), K.chordTone(k, 57), (i ? .30 : .48)+.14*r(), (k-1.5)*.2, .3, .3); } }
    // ice: groups of three or five over the four, so the pattern never quite sits down
    if (L.high > .04 && !cut) { const every = L.fly > .4 || S.drive > .35 ? 1 : 2; if (s % every === 0) { const i = Math.floor(n/every)+motif.drift, k = ((i % motif.ice)+motif.ice) % motif.ice, on = k === 0; if (on || r() < .35+.45*S.drive+.25*(k === 2)) ice('high', t+g0(), K.chordTone([0, 2, 4, 1, 3, 5][k], S.bar % 4 === 3 ? 79 : 74), (on ? .34 : .18)+.08*r(), (k % 2 ? .55 : -.55)*(k ? 1 : .2), .42); } }
    if (L.low > .06) { const c = motif.low[s]; if (c === 'x') felt('low', t+g0(), 36+S.root % 12, .62+.12*r(), -.1, .12, .2); if (c === 'o' && r() < .8) felt('low', t+g0(), 36+K.chordTone(1, 36) % 12+(r() < .3 ? 12 : 0), .4, .15, .3, .3); if (n % motif.poly === 0) hit('low', 'tick', t, .16+.08*r(), .8+.1*(n % 2), .45, .5); if (s === 0 || s === 3) hit('low', 'slab', t, s ? .20 : .32, .72, 0, .2); }
    if (cut) return;
    // ---- moving: slow and heavy. The snare drags its feet
    if (L.beat > .06 && L.drums < .3 && L.brk < .45 && L.tail < .3) { const v = loud[groove.slow[s]]; if (v) kick('beat', t, .86*v, .96, .42); if (s === 4 || s === 12) { hit('beat', s === 4 ? 'crack0' : 'crack1', t+.012, .62, .90); if (s === 12 && r() < .3) hit('beat', 'iron0', t+.012, .16, .8, .3, .3); } if (s % 2 === 0) hit('beat', 'hat'+(s/2 & 1), t+(s % 4 ? d*.16 : 0), (s % 4 ? .20 : .12)+.05*r(), .9+.06*r(), .3); else if (r() < .22) hit('beat', 'hat1', t+d*.1, .07, 1.05, .35); if (s === 14 && S.bar % 4 === 3) hit('beat', 'crack1', t+.012, .22, 1.04, -.2);
      const b = semi(groove.slowB[s]); if (b >= 0) bass(t, K.near(low+b, b > 0), d*(b ? 1.7 : 2.8), .74+.1*r(), .16+.5*S.drive); }
    // ---- speed: the same bar twice as fast, so every sixteenth here is an eighth there
    if (L.brk > .06 && L.drums < .3 && L.tail < .3) { const D = S.drive; for (let h = 0; h < 2; h++) { const p = (s % 8)*2+h, u = straight+h*d*.5, v = loud[groove.brk[p]]; if (v && D > .22 && !(p && S.bar % 8 === 7 && s >= 12)) kick('brk', u, .88*v, 1.04, .46); if (p === 4 || p === 12) { if (D > .12) hit('brk', p === 4 ? 'crack0' : 'crack1', u, .66+.12*D, 1.06); } else if (groove.ghost[p] === 'g' && D > .4) hit('brk', 'crack1', u+g0(), .13+.09*D, 1.12, .15); if (!h || (D > .5 && r() < .75)) hit('brk', p % 8 === 2 && D > .6 ? 'hatO' : 'hat'+(p >> 1 & 1), u+(h ? g0() : 0), (p % 4 === 2 ? .22 : h ? .08 : .13)*(.7+.5*D), 1+.05*r(), .32); if (S.bar % 8 === 7 && s >= 12 && D > .3) hit('brk', 'crack0', u, .16+.05*(p % 8), 1+.03*(p % 8), h ? .2 : -.2);
        const b = semi(groove.run[p]); if (D > .18 && b >= 0 && (h === 0 || (D > .62 && b > 0))) bass(u, K.near(low+b, b > 0), d*(h ? .34 : .44), (.66+.12*(p % 4 === 0))*(b ? .9 : 1), .20+.75*D); } }
    // ---- the fight
    if (L.drums > .04 && L.tail < .3) {
      const h = S.heat, G = groove, stop = S.bar % 8 === 7 && s >= 12 && h > .35, v = loud[G.heavy[s]]; if (!stop) { if (v) kick('drums', t, .98*v); else if (s % 4 === 0 && h > .62) kick('drums', t, .60, 1, .4); }
      if (G.half && h < .7 ? s === 8 : s === 4 || s === 12) { if (!stop) hit('drums', s === 4 ? 'crack0' : 'crack1', t, .80+.16*h, .95+.03*r()); } else if (!stop && h > .55 && s % 2 && r() < .15) hit('drums', 'crack1', t, .15, 1.1, .2); if (stop) hit('drums', s % 2 ? 'crack1' : 'crack0', t, .26+.13*(s-12), .94+.05*(s-12), (s-13.5)*.2);
      if (G.iron.includes(s) && h > .28 && !stop) hit('drums', 'iron'+(S.bar & 1), t, .30+.22*h, .9+.2*(S.root % 5)/5, s < 8 ? -.45 : .45, .25); hit('drums', s % 8 === 6 ? 'hatO' : 'hat'+(s & 1), t+g0(), (s % 4 === 2 ? .24 : s % 2 ? .08 : .14)*(.6+.7*h), .96+.08*r(), .34); if (h > .7 && (s === 7 || s === 15) && r() < .7) hit('drums', 'hat1', t+d*.5, .12, 1.1, .4); if (S.bar % 4 === 3 && s >= 10 && s < 12) hit('drums', 'tom'+(s & 1), t, .5, .8, s & 1 ? .4 : -.4, .1);
      const b = semi(G.riff[s]); if (b >= 0 && !stop) bass(t, K.near(low+b, b > 0 && b !== 5), d*(G.riff[(s+1) % 16] === '-' ? 1.7 : .8), .80+.12*(s === 0)+.06*r(), .25+.75*h); if (s === 0 && S.bar % 8 === 0 && h > .35) hit('drums', 'impact', t, .34, 1.05);
      if (G.form[S.bar % 8] && G.stab.includes(s) && h > .3 && !stop) stab(t, voices.slice(1).map(m => m < 57 ? m+12 : m), d*(s === 8 ? 3 : 1.4), .5+.35*h, .4+.5*h); if (s === 8 && S.bar % 8 === 7 && h > .4) M.play('swell', t, .24, 1.9/Math.max(.9, 8*d*1.9), 0, BUS.stabs, 0, .2, 0);
    }
    // ---- after the last blow: half time, everything wide open, and the figure said to the end
    if (L.tail > .05) { const v = s === 0 ? 1 : s === 10 && tailBar < 5 ? .8 : s === 7 && tailBar % 2 === 0 ? .6 : 0; if (v) kick('tail', t, v, .95, .5); if (s === 8) { hit('tail', 'crack0', t, .95, .86, 0, .3); hit('tail', 'iron0', t, .40, .75, 0, .4); } if (s % 4 === 2) hit('tail', 'hatO', t, .13, .9, .3); if (s === 0) bass(t, low, d*6.5, .92, .55); if (s === 8) bass(t, K.near(low+7), d*4, .74, .4); if (s === 14) bass(t, K.near(low+10, false), d*1.6, .7, .4); }
  }

  // ---- what the game is doing decides who plays
  const k1 = (a, b, up, down, dt) => a+(b-a)*(1-Math.exp(-dt/(b > a ? up : down)));
  function mix(dt, G) {
    const L = S.level, now = ctx.currentTime; if (S.tailT > 0) { S.tailT -= dt; if (G.foes > 0 && G.fight > .5 && S.tailT < 9) S.tailT = 0; } const tail = S.tailT > 0 ? 1 : 0, fight = tail || S.cut?.kind === 'finish' ? 0 : G.fight, held = now < (S.hold ?? 0) && !G.quiet, hid = held ? 0 : G.hidden*(1-fight), fly = held ? 1 : G.fly*(1-hid)*(1-.55*fight), hi = (G.high ?? 0)*(1-hid), mv = (G.move ?? 0)*(1-hid)*(1-fight), q = G.quiet ? 0 : 1, k = (a, b, u, w) => k1(a, b, u, w, dt);
    S.heat = k(S.heat, G.heat, .8, 2.5); S.flow = Math.max(0, S.flow-dt*.22); S.drive = k(S.drive, held ? Math.max(.85, G.drive ?? 0) : Math.max(G.drive ?? fly, .12*mv), .5, 1.6);
    if ((singing -= dt) < 0 && fight+hid+fly < .1) { S.rest = !S.rest; singing = S.rest ? 16+r()*14 : 55+r()*35; }                                      // music that never stops is wallpaper
    if (S.rest && fight+hid+fly+tail > .25) { S.rest = false; singing = 50; } const roam = (1-fight)*(1-tail)*(S.rest ? 0 : 1);
    L.pad = k(L.pad, q*Math.max(roam*(1-.45*hid)*(.85+.25*fly), .22*fight, .8*tail, S.cut ? .9 : 0), 1.6, 1.4); L.pulse = k(L.pulse, q*roam*(1-hid)*(1-fly)*(1-.85*hi), 2, 1); L.high = k(L.high, q*(1-fight)*Math.max(hi*(S.rest ? .5 : 1), .45*fly)*(1-tail), 1.4, 1.6); L.beat = k(L.beat, q*roam*mv*(1-fly), 1.1, 1.8);
    L.fly = k(L.fly, q*fly*(1-tail), .5, 1.4); L.brk = k(L.brk, q*fly*(1-fight)*(1-tail), .35, .9); L.low = k(L.low, q*hid, 1.2, 1.2); L.drums = k(L.drums, q*fight, .10, tail || S.cut ? .03 : .8); L.stabs = k(L.stabs, q*Math.max(fight, tail), .10, 1.2); L.tail = k(L.tail, q*tail, .02, 1.1); const low = Math.max(L.beat*.8, L.brk, L.drums, L.tail); L.bass = low;
    knobs.pad.to(L.pad*.70, .1); knobs.pulse.to(L.pulse*.66, .1); knobs.high.to(L.high*.70, .1); knobs.beat.to(L.beat*.66, .08); knobs.fly.to(Math.max(L.fly, L.tail)*.40, .05); knobs.brk.to(L.brk*.78, .04); knobs.low.to(L.low*.74, .1); knobs.drums.to(L.drums*.80, .04); knobs.stabs.to(L.stabs*.95, .05); knobs.tail.to(L.tail*.98, .02); knobs.bass.to(low*.46, .04);
    dirtK.to(.75+.5*Math.max(S.heat*L.drums, S.drive*L.brk, .8*L.tail), .2); padK.to(S.cut ? 260 : 620+1500*hi+900*fly+1200*fight+260*Math.sin(now*.21), S.cut ? .12 : .4); frostK.to(2300+900*Math.sin(now*.13)+1300*hi, .5); frostV.to(S.cut ? 0 : .10+.42*hi, .5); }
  // follow W.beat without ever jumping: run a little fast or slow until the two agree. After a drop the band keeps its own feet for a while
  function clock(dt, G) {
    const b = W.beat, now = ctx.currentTime, free = !b || !(b.bpm > 20), bpm = free ? 80 : clamp(b.bpm, 50, 200), slow = clamp(W.state === 'play' ? W.slow ?? 1 : 1, .25, 1); S.bpm += (bpm-S.bpm)*Math.min(1, dt*(S.tailT > 0 ? .6 : 6)); const base = S.bpm/60*(S.cut || S.tailT > 0 ? 1 : slow); let rate = base;
    if (!free && W.state === 'play' && !S.cut) { let e = b.phase-(S.pos-Math.floor(S.pos)); e -= Math.round(e); S.err = e; const hard = G.fight > .3 && !(S.tailT > 0); if (hard && Math.abs(e) > .42 && S.lock < .3) S.pos += e; else rate = base*(1+(hard ? clamp(e*2.6, -.30, .30) : clamp(e, -.03, .03))); S.lock += ((Math.abs(e) < .12 ? 1 : 0)-S.lock)*Math.min(1, dt*3); } else S.err = 0;
    S.rate = rate; return now;
  }
  let was = 0, inFight = false;
  S.update = (dt, G) => {
    mix(dt, G); const now0 = ctx.currentTime; if (!was) { was = now0; last = Math.floor(S.pos*4); } S.pos += Math.min(.25, now0-was)*(S.rate ?? 0); was = now0; const now = clock(dt, G), C = S.cut;
    if (C) { if (C.kind === 'finish' && now >= C.at) drop('tail'); else if (C.kind === 'leap' && (now-C.t > 3.4 || G.quiet)) release(); else if (C.kind === 'leap' && now-C.t > 1.3 && G.speed > 33) drop('fly'); }
    if (G.quiet && S.level.pad+S.level.drums+S.level.fly+S.level.low < .02) { last = Math.max(last, Math.floor(S.pos*4)); return; }
    if (G.fight > .3 && !inFight && !S.cut && !(S.tailT > 0)) { inFight = true; const b = Math.round(S.pos), c = W.beat?.count ?? b; S.off = (((b-c) % 4)+4) % 4; S.redo = true; M.play('impact', now, .42, 1, 0, BUS.stabs, 0, .3, 0); } else if (G.fight < .05 && inFight) inFight = false;                                     // bars start where the Choir count one
    const lead = Math.min(.04, ctx.outputLatency || ctx.baseLatency || 0), d = .25/S.rate; let guard = 0;
    for (let n = last+1; guard++ < 12; n++) { const t = now+(n/4-S.pos)/S.rate-lead; if (t > now+.11) break; last = n; if (t > now-.09) tick(n-S.off*4, Math.max(now+.002, t), d); }
    M.echoTime(d*3);
  };

  // ---- the drop
  const riser = [], hush = tau => { const t = ctx.currentTime; bandK.to(0, tau); for (const [V, g, off] of ring) if (!V.over && off > t) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); V.end(t+.3); } ring.length = 0; clear(); };
  // what is left when the band is gone: air that tightens and a tone that sinks with him, for as long as it lasts
  const rise = (secs, sink) => { const t = ctx.currentTime, V = M.voice(), g = V.gain(), a = V.air('air', 1.3), bp = V.filt('bandpass', 500, 1.6), o = V.osc('sine', hz(48+S.tonic % 12)), og = V.gain(sink ? .5 : .2); a.connect(bp); bp.connect(g); o.connect(og); og.connect(g); g.connect(BUS.lead); bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(6200, t+secs); o.frequency.exponentialRampToValueAtTime(hz(sink ? 26 : 60), t+secs); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t+.08); g.gain.linearRampToValueAtTime(sink ? .30 : .40, t+secs); g.gain.setTargetAtTime(0, t+secs, .05); V.start(t); V.end(t+secs+.5); riser.push([V, g]); };
  const still = () => { const t = ctx.currentTime; for (const [V, g] of riser) if (!V.over) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .012); V.end(t+.12); } riser.length = 0; };
  // he has left the roof
  S.leap = () => { const t = ctx.currentTime; if (S.cut || S.level.drums > .3 || S.tailT > 0 || t < (S.nextLeap ?? 0)) return false; S.nextLeap = t+14; S.cut = { kind: 'leap', t }; hush(.025); rise(2.6, true); FIGURE.fall.forEach(([, , k], i) => { const at = t+.05+i*.26; ice('high', at, K.step(k, 74), .50-.05*i, 0, .5); ice('high', at+.004, K.step(k, 62), .24, 0, .3); }); return true; };
  // wings open, a line catches, the skiff is there: now
  S.caught = () => { if (S.cut?.kind !== 'leap' || ctx.currentTime-S.cut.t < .12) return false; drop('fly'); return true; };      // not on the very frame he jumps
  // the ground came first
  S.grounded = hard => { if (S.cut?.kind !== 'leap') return; release(hard); };
  const release = hard => { S.cut = null; still(); bandK.to(1, hard ? .01 : .25); S.redo = true; if (hard) { const t = ctx.currentTime; M.play('impact', t, .7, .95, 0, BUS.lead, 0, .3, 0); align(); } };
  // the last one is down
  S.finish = () => { const t = ctx.currentTime; if (S.cut || S.tailT > 0) return false; hush(.012); const beat = 1/Math.max(.8, S.bpm/60); let at = t+(Math.ceil(S.pos+.55/beat)-S.pos)*beat; if (at-t > 1.5) at -= beat; S.cut = { kind: 'finish', t, at }; M.play('boom', t, .30, .9, 0, BUS.lead, 0, .5, 0); rise(at-t, false); M.play('swell', t, .22, 2.1/(at-t), 0, BUS.lead, 0, .2, 0); return true; };
  const align = () => { S.pos = Math.round(S.pos+.499); last = S.pos*4-1; S.off = ((S.pos % 4)+4) % 4; bars = 99; };                              // this moment is the first beat of a bar
  function drop(kind) {
    const t = ctx.currentTime; S.cut = null; still(); S.drops++; align(); clear(); newSection(false, 'flight'); chordAt = -1; const L = S.level; if (kind === 'tail') { S.tailT = 12; tailBar = 0; L.tail = 1; L.drums = 0; L.stabs = 1; } else { S.hold = t+9; L.fly = L.brk = 1; L.beat = 0; flyBar = 0; S.drive = Math.max(S.drive, .9); } L.bass = 1; S.rest = false; singing = 60; S.nextLeap = t+14;
    bandK.to(1, .003); knobs[kind === 'tail' ? 'tail' : 'brk'].to(kind === 'tail' ? .98 : .80, .003); knobs.bass.to(.46, .003); knobs.fly.to(.40, .003); M.play('impact', t+.002, .95, 1, 0, BUS.lead, 0, .35, 0); M.play('iron0', t+.002, .5, .7, 0, BUS.lead, 0, .5, 0); note('lead', 'drop-'+kind, t, 0, 1); S.dropped = t;
  }

  // ---- played by the player
  // a blow struck near the beat is answered by the band, in key, on the nearest sixteenth
  S.accent = (kind, on) => {
    if (S.level.drums < .1 || S.cut) return; const now = ctx.currentTime, g = Math.ceil(S.pos*4-.15)/4, t = Math.max(now, Math.min(now+.07, now+(g-S.pos)/S.rate)), heavy = kind !== 'light'; if (on) S.flow = Math.min(1.2, S.flow+(heavy ? .26 : .17)); else S.flow = Math.max(0, S.flow-.05); if (!M.gate('accent', .07)) return;
    const i = S.flow*6 | 0; if (heavy) { stab(t, [voices[0]+12, voices[1]+12, voices[2]+12], .30, on ? .95 : .55, on ? 1 : .4); if (on) hit('stabs', 'iron'+(S.root % 2), t, .26, 1.1, .3, .4); } else if (on) { horn('stabs', t, K.chordTone(Math.min(i, 5), 57), .13, .62, { open: 1.1, vib: 0, a: .010 }); } else felt('stabs', t, K.chordTone(i, 46), .5, 0, 0, .1); };
  // it ended some other way: one open chord, then the room
  S.cadence = () => { if (S.tailT > 0 || S.cut || ctx.currentTime-(S.dropped ?? -99) < 14) return; const t = ctx.currentTime+.05; S.level.drums *= .3; S.level.stabs = 1; stab(t, [voices[0], voices[1]+12, voices[2]+12, voices[3]+12].slice(0, 4), 1.5, .62, .6); M.play('boom', t, .6, .9, 0, BUS.stabs, 0, .4, 0); S.redo = true; S.rest = false; singing = 45; };
  // somebody is safe: the figure once through, quietly, with its catch
  S.safe = (full = true) => { S.sing = full ? ['a', 'home'] : ['home']; S.rest = false; singing = Math.max(singing, 30); };
  newSection(false, 'calm'); newChord();
  S.bus = BUS; S.K = K; S.onBeat = () => { const b = W.beat; if (!b) return Math.abs(S.pos-Math.round(S.pos)) < .16; return Math.min(b.phase, 1-b.phase) < .16; }; S.horn = horn; S.felt = felt; S.ice = ice; S.BRASS = BRASS; S.REED = REED; S.HOLLOW = HOLLOW; S.FIGURE = FIGURE;
  return S;
}
