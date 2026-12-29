// How sharp the picture may be on this machine, so that it runs at the screen's own rhythm.
//
// There is a ladder of picture sizes, each with a tier of effects (engine/post.js). All of it is made while the game loads, and changing places on it costs nothing.
//   start(draw, paint)   behind the loading screen: draws a small and a large picture, waits for the chip each time, and works out what this machine can carry. Takes about a second
//   frame(gap, script)   after every picture: seconds since the last one, not clamped, and milliseconds of script. Too slow: straight to the size that fits, by the measured ratio, after four late
//                        pictures in a row, or about a second and a half when one in ten is late (one in twenty is let pass). Fast: one step up after twenty steady seconds of play, ten from the lowest. A step up that
//                        fails is not tried again for a minute, then two, four, up to ten
//   size()               before every picture: follows the window and the setting 'quality'
//   report()             what was measured and decided, in plain words and numbers, for the speed report
//   pin(pixels, tier, canvas)   for tests: this size and nothing else, pin() lets go again. canvas: its pixels, if the scene shall be smaller than it
// When a smaller picture does not make it faster, the chip's pixels are not what is slow: then the sharpness is given back and nothing is tried for a while. The same when the game's own script takes most of the time.
// On tier 1 the scene may be smaller than the canvas: what is missing is gathered over time (GROW in post.js). The canvas has the size of the highest place; for 'fast' it is CANVAS.
const LADDER = [[.35e6, 0], [.48e6, 1], [.6e6, 1], [.9e6, 1], [.9e6, 2], [1.2e6, 2]], START = .9e6, FAST = .5e6, CANVAS = .9e6, SHARP = [1.5e6, 3, 2];
const DEAR = [.92, 1, 1.35, 1.9], GATHER = .17;                                  // what a pixel costs on each tier, against tier 1, and what one costs that is only gathered
const ROOM = 11, SPARE = 9.5;                                                    // milliseconds: a start is good up to ROOM, because streets are heavier than the title. Tier 2 and more want SPARE
export function createPace(W, canvas) {
  const S = W.stats, late = 1.17, fine = 1.06, log = [], read = new Uint8Array(4), clock = () => performance.now()/1000, born = clock();
  let rungs = [], top = 0, at = 0, mood = null, held = null, stale = true, due = 0, frames = 0, seen = 0, far = 0, why = '', whose = '', trial = null, deafFor = 30, wait = 60, roof = 99, spared = false, downs = 0, ups = 0, backs = 0, found = null, wide = 0, ears = null;
  const Q = new Float64Array(18), SUM = 0, WORK = 1, WORST = 2, REST = 3, GOOD = 4, DEAF = 5, ROSE = 6, FIXED = 7, LATE = 8, SPAN = 9, BUSY = 10, PEAK = 11, CALLS = 12, CALLED = 13, ALL = 14, CHIP = 15, OWN = 16, DRAW = 17; Q[FIXED] = .2; Q[ROSE] = -1e9;      // decimals live here, because a decimal in a variable of its own becomes a new object with every change
  const clear = () => { frames = 0; Q[SUM] = Q[WORK] = Q[WORST] = Q[CALLS] = 0; }, calm = () => { seen = 0; Q[LATE] = Q[SPAN] = Q[BUSY] = Q[PEAK] = Q[CALLED] = 0; }, cost = r => r.w*r.h*DEAR[r.tier]+(r.tier === 1 ? Math.max(0, canvas.width*canvas.height-r.w*r.h)*GATHER : 0);
  // the window is asked only when it says that it has changed: asking in the middle of a frame makes the page lay itself out on the spot
  const changed = () => { stale = true; }; addEventListener('resize', changed); const hear = () => { ears?.removeEventListener?.('change', hear); ears = globalThis.matchMedia?.(`(resolution: ${devicePixelRatio || 1}dppx)`); ears?.addEventListener?.('change', hear); stale = true; };
  function plan() {
    const d = Math.min(devicePixelRatio || 1, 2), full = Math.max(320, innerWidth)*Math.max(180, innerHeight)*d*d, old = rungs[at]; mood = W.settings.quality; wide = innerWidth*d;
    const want = held ? [held] : mood === 'sharp' ? [SHARP] : LADDER.filter(l => mood === 'fast' ? l[0] < FAST : spared || l[0] <= START && l[1] < 2), fit = (px, tier, samples) => { const k = Math.sqrt(Math.min(1, px/full)); return { w: Math.max(320, k === 1 ? Math.round(innerWidth*d) : Math.round(innerWidth*d*k/8)*8), h: Math.max(180, k === 1 ? Math.round(innerHeight*d) : Math.round(innerHeight*d*k/8)*8), tier, samples }; };
    rungs = []; for (const [px, tier, samples = 1] of want) { const r = fit(px, tier, samples); if (!rungs.some(q => q.w === r.w && q.h === r.h && q.tier === tier)) rungs.push(r); }
    top = rungs.length-1; const big = held?.[3] ? fit(held[3]) : mood === 'fast' && !held ? fit(CANVAS) : rungs[top]; W.post.prepare(rungs, big.w, big.h); if (canvas.width !== big.w || canvas.height !== big.h) { canvas.width = big.w; canvas.height = big.h; }
    let i = old ? rungs.findIndex(r => cost(r) >= cost(old)*.98) : -1; if (i < 0 || !old) { i = top; while (i > 0 && (rungs[i].tier > 1 || rungs[i].w*rungs[i].h > START*1.02) && !held && mood !== 'sharp') i--; } roof = 99; trial = null; go(i, old ? 'window or setting' : 'start'); }
  function go(i, reason, ms = 0, own = 0, calls = 0) { const up = i > at; at = i; const r = rungs[i]; W.post.use(r.w, r.h, r.tier, r.samples); S.scale = r.w/wide; clear(); calm(); Q[REST] = up ? 100 : 250; Q[GOOD] = 0; log.push({ t: +(clock()-born).toFixed(1), size: `${r.w}x${r.h}`, tier: r.tier, ms: +ms.toFixed(1), why: reason, ...(own || calls ? { 'own work': +own.toFixed(1), 'drawing calls': +calls.toFixed(1) } : null) }); if (log.length > 24) log.splice(1, 1); }
  // the share of the frame that does not depend on the size of the picture comes from the measurement behind the loading screen
  const fits = ms => { const now = cost(rungs[at]), beat = (S.beat || 1/60)*1000, k = Math.max(0, (beat*.87/ms-Q[FIXED])/(1-Q[FIXED])); let i = at-1; while (i > 0 && cost(rungs[i]) > now*k) i--; return i; };
  function judge(beat, now) {      // now: so many late pictures that nobody waits for the end of the stretch
    const ms = now ? (Q[SPAN]-Q[PEAK])/(seen-1) : (Q[SUM]-Q[WORST])/(frames-1), took = Q[SUM]/1000, script = now ? Q[BUSY]/seen : Q[WORK]/frames, calls = now ? Q[CALLED]/seen : Q[CALLS]/frames, spent = now ? Q[SPAN]/1000 : took, t = clock(); clear();      // the slowest one does not count: a single hitch is not a slow machine
    const slow = now || ms > beat*late; Q[ALL] += took; whose = ''; if (slow) { calm(); const w = script > ms*.7 ? OWN : script+calls > ms*.6 ? DRAW : CHIP; Q[w] += Math.min(spent, took); whose = w === OWN ? "the game's own work" : w === DRAW ? 'its drawing calls' : 'the picture (graphics chip)'; }      // for the report: whose time it was
    why = !slow ? '' : script > ms*.7 ? 'script' : 'graphics';
    if (trial && !slow && (ms > beat*fine || Q[LATE] > .5)) return;      // better, but not steady yet
    if (trial) { if (!slow || ms < trial.ms*.93) trial = null; else if (at > 0) { downs++; return go(0, 'still slow', ms, script, calls); } else { const back = trial.from; trial = null; why = 'not the pixels'; Q[DEAF] = t+deafFor; deafFor = Math.min(480, deafFor*2); backs++; return go(back, 'smaller did not help', ms); } }
    if (slow) { Q[GOOD] = 0; if (t-Q[ROSE] < 15) { roof = at-1; wait = Math.min(600, wait*2); Q[ROSE] = -1e9; } if (why === 'graphics' && at > 0 && t > Q[DEAF]) { trial = { from: at, ms }; downs++; go(fits(ms), 'too slow', ms, script, calls); } return; }
    if (ms > beat*fine || W.state !== 'play') { Q[GOOD] = Math.max(0, Q[GOOD]-took*2); return; }
    Q[GOOD] += took; if (at < top && Q[GOOD] > (at < roof ? at ? 20 : 10 : wait)) { Q[ROSE] = t; ups++; go(at+1, 'steady', ms); } }
  const P = { get rungs() { return rungs; }, get at() { return at; }, get limit() { return why; }, plan,
    size() { if (stale) { stale = false; if (!rungs.length || window.__manual) plan(); else due = performance.now()+250; } if (due && performance.now() > due) { due = 0; plan(); } if (W.settings.quality !== mood) plan(); },
    frame(gap, script) {
      const ms = gap*1000; far = gap > .9 ? far+1 : 0; if (far === 1 || document.hidden) { clear(); return; }      // one long wait is a tab that was away, two in a row are a machine in trouble
      if (rungs.length < 2) return; if (Q[REST] > 0) { Q[REST] -= ms; return; }
      const beat = (S.beat || 1/60)*1000, work = S.step > 0 ? S.step*(S.steps || 1) : script, calls = Math.max(0, script-work); frames++; Q[SUM] += ms; Q[WORK] += work; Q[CALLS] += calls; if (ms > Q[WORST]) Q[WORST] = ms;
      if (ms > beat*1.4) Q[LATE] += 1; else if (Q[LATE] > 0 && (Q[LATE] -= .06) <= 0) calm(); if (Q[LATE] > 0) { seen++; Q[SPAN] += ms; Q[BUSY] += work; Q[CALLED] += calls; if (ms > Q[PEAK]) Q[PEAK] = ms; if (Q[LATE] > 3.5) return judge(beat, true); }
      if (Q[SUM] > 400 && frames > 3 || Q[SUM] > 1500 && frames > 1) judge(beat, false); },
    async start(draw, paint) {
      hear(); stale = false; plan(); if (window.__manual || mood === 'sharp') return; const gl = W.G.gl, home = at, t0 = performance.now(), one = () => { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, read); return performance.now()-t; };
      const time = (i, ms) => { go(i, 'measuring'); one(); const l = [], t = performance.now(); do l.push(one()); while (performance.now()-t < ms && l.length < 12); l.sort((a, b) => a-b); return l[l.length > 3 ? 1 : 0]; };
      for (let i = 0; i <= top; i++) { go(i, 'measuring'); one(); await paint(); if (performance.now()-t0 > 2500) break; }      // every size once: what belongs to it is made, and the driver translates its programs now and not in play
      const lo = time(0, 200); await paint(); let to = 0; found = { small: +lo.toFixed(1), large: null, fixed: null };
      if (lo < 60) { const hi = time(home, 300), a = cost(rungs[0]), b = cost(rungs[home]), k = b > a ? Math.max(0, (hi-lo)/(b-a)) : hi/b, still = Math.max(0, hi-k*b), would = r => still+k*cost(r); Q[FIXED] = Math.min(.8, hi > 0 ? still/hi : .2); found.large = +hi.toFixed(1); found.fixed = +still.toFixed(1); to = home; while (to > 0 && would(rungs[to]) > ROOM && k*cost(rungs[to]) > Math.max(2.5, still*.35)) to--;      // where nearly all of it is not pixels, a small picture would only be ugly
      spared = would({ ...rungs[home], tier: 2 }) < SPARE; }
      log.length = 0; const r = rungs[to]; if (spared) plan(); go(Math.max(0, rungs.findIndex(q => q.w === r.w && q.h === r.h && q.tier === r.tier)), 'measured', found.large ?? lo); found.took = Math.round(performance.now()-t0); },
    pin(px, tier = 1, out = 0) { held = px ? [px, tier, tier > 2 ? 2 : 1, out] : null; rungs = []; plan(); },
    report() { const r = rungs[at]; return { picture: r && `${r.w}x${r.h}`, canvas: `${canvas.width}x${canvas.height}`, tier: r?.tier, step: `${at+1} of ${rungs.length}, ${rungs.length} is the sharpest`, quality: mood, 'stepped down': `${downs} times, up ${ups}, given back because smaller did not help ${backs}`,
      'slow time': `${Q[CHIP].toFixed(1)} s the picture (graphics chip), ${Q[OWN].toFixed(1)} s the game's own work, ${Q[DRAW].toFixed(1)} s its drawing calls, of ${Q[ALL].toFixed(0)} s watched`, 'slow just now': whose || 'no', loading: found, loading: found, changes: log.slice() }; } };
  return P;
}
