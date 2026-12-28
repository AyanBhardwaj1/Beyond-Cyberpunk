// How sharp the picture may be on this machine, so that it runs at the screen's own rhythm.
//
// There is a ladder of picture sizes, each with a tier of effects (engine/post.js). All of it is made while the game loads, and changing places on it costs nothing.
//   start(draw, paint)   behind the loading screen: draws a small and a large picture, waits for the chip each time, and works out what this machine can carry. Takes about a second
//   frame(gap, script)   after every picture: seconds since the last one, not clamped, and milliseconds of script. Too slow: straight to the size that fits, by the measured ratio, within half a
//                        second. Fast: one step up after ten steady seconds of play. A step up that fails is not tried again for a minute, then two, four, up to ten
//   size()               before every picture: follows the window and the setting 'quality'
//   report()             what was measured and decided, in plain words and numbers, for the speed report
//   pin(pixels, tier)    for tests: this size and nothing else, pin() lets go again
// When a smaller picture does not make it faster, the chip's pixels are not what is slow: then the sharpness is given back and nothing is tried for a while. The same when the game's own script takes most of the time.
const LADDER = [[.35e6, 0], [.48e6, 0], [.66e6, 1], [.9e6, 1], [.9e6, 2], [1.2e6, 2]], START = .9e6, FAST = .5e6, SHARP = [1.5e6, 3, 2];
const DEAR = [.92, 1, 1.35, 1.9];                                                // what a pixel costs on each tier, against tier 1
const ROOM = 11, SPARE = 9.5;                                                    // milliseconds: a start is good up to ROOM, because streets are heavier than the title. Tier 2 and more want SPARE
export function createPace(W, canvas) {
  const S = W.stats, late = 1.17, fine = 1.06, log = [], read = new Uint8Array(4), clock = () => performance.now()/1000, born = clock();
  let rungs = [], top = 0, at = 0, mood = null, held = null, stale = true, due = 0, frames = 0, far = 0, why = '', trial = null, deafFor = 30, wait = 60, roof = 99, spared = false, found = null, wide = 0, ears = null;
  const Q = new Float64Array(9), SUM = 0, WORK = 1, WORST = 2, REST = 3, GOOD = 4, DEAF = 5, ROSE = 6, FIXED = 7; Q[FIXED] = .2; Q[ROSE] = -1e9;      // decimals live here, because a decimal in a variable of its own becomes a new object with every change
  const clear = () => { frames = 0; Q[SUM] = Q[WORK] = Q[WORST] = 0; }, cost = r => r.w*r.h*DEAR[r.tier];
  // the window is asked only when it says that it has changed: asking in the middle of a frame makes the page lay itself out on the spot
  const changed = () => { stale = true; }; addEventListener('resize', changed); const hear = () => { ears?.removeEventListener?.('change', hear); ears = globalThis.matchMedia?.(`(resolution: ${devicePixelRatio || 1}dppx)`); ears?.addEventListener?.('change', hear); stale = true; };
  function plan() {
    const d = Math.min(devicePixelRatio || 1, 2), full = Math.max(320, innerWidth)*Math.max(180, innerHeight)*d*d, old = rungs[at]; mood = W.settings.quality; wide = innerWidth*d;
    const want = held ? [held] : mood === 'sharp' ? [SHARP] : LADDER.filter(l => mood === 'fast' ? l[0] < FAST && !l[1] : spared || l[0] <= START && l[1] < 2);
    rungs = []; for (const [px, tier, samples = 1] of want) { const k = Math.sqrt(Math.min(1, px/full)), w = Math.max(320, k === 1 ? Math.round(innerWidth*d) : Math.round(innerWidth*d*k/8)*8), h = Math.max(180, k === 1 ? Math.round(innerHeight*d) : Math.round(innerHeight*d*k/8)*8); if (!rungs.some(r => r.w === w && r.h === h && r.tier === tier)) rungs.push({ w, h, tier, samples }); }
    top = rungs.length-1; const big = rungs[top]; W.post.prepare(rungs); if (canvas.width !== big.w || canvas.height !== big.h) { canvas.width = big.w; canvas.height = big.h; }
    let i = old ? rungs.findIndex(r => cost(r) >= cost(old)*.98) : -1; if (i < 0 || !old) { i = top; while (i > 0 && (rungs[i].tier > 1 || rungs[i].w*rungs[i].h > START*1.02) && !held && mood !== 'sharp') i--; } roof = 99; trial = null; go(i, old ? 'window or setting' : 'start'); }
  function go(i, reason, ms = 0) { at = i; const r = rungs[i]; W.post.use(r.w, r.h, r.tier, r.samples); S.scale = r.w/wide; clear(); Q[REST] = 250; Q[GOOD] = 0; log.push({ t: +(clock()-born).toFixed(1), size: `${r.w}x${r.h}`, tier: r.tier, ms: +ms.toFixed(1), why: reason }); if (log.length > 24) log.splice(1, 1); }
  // the share of the frame that does not depend on the size of the picture comes from the measurement behind the loading screen
  const fits = ms => { const now = cost(rungs[at]), beat = (S.beat || 1/60)*1000, k = Math.max(0, (beat*.87/ms-Q[FIXED])/(1-Q[FIXED])); let i = at-1; while (i > 0 && cost(rungs[i]) > now*k) i--; return i; };
  function judge(beat) {
    const ms = (Q[SUM]-Q[WORST])/(frames-1), took = Q[SUM]/1000, script = Q[WORK]/frames, t = clock(); clear();      // the slowest one does not count: a single hitch is not a slow machine
    const slow = ms > beat*late; why = !slow ? '' : script > ms*.7 ? 'script' : 'graphics';
    if (trial) { if (!slow || ms < trial.ms*.93) trial = null; else if (at > 0) return go(0, 'still slow', ms); else { const back = trial.from; trial = null; why = 'not the pixels'; Q[DEAF] = t+deafFor; deafFor = Math.min(480, deafFor*2); return go(back, 'smaller did not help', ms); } }
    if (slow) { Q[GOOD] = 0; if (t-Q[ROSE] < 15) { roof = at-1; wait = Math.min(600, wait*2); Q[ROSE] = -1e9; } if (why === 'graphics' && at > 0 && t > Q[DEAF]) { trial = { from: at, ms }; go(fits(ms), 'too slow', ms); } return; }
    if (ms > beat*fine || W.state !== 'play') { Q[GOOD] = Math.max(0, Q[GOOD]-took*2); return; }
    Q[GOOD] += took; if (at < top && Q[GOOD] > (at < roof ? 10 : wait)) { Q[ROSE] = t; go(at+1, 'steady', ms); } }
  const P = { get rungs() { return rungs; }, get at() { return at; }, get limit() { return why; }, plan,
    size() { if (stale) { stale = false; if (!rungs.length || window.__manual) plan(); else due = performance.now()+250; } if (due && performance.now() > due) { due = 0; plan(); } if (W.settings.quality !== mood) plan(); },
    frame(gap, script) {
      const ms = gap*1000; far = gap > .9 ? far+1 : 0; if (far === 1 || document.hidden) { clear(); return; }      // one long wait is a tab that was away, two in a row are a machine in trouble
      if (rungs.length < 2) return; if (Q[REST] > 0) { Q[REST] -= ms; return; }
      frames++; Q[SUM] += ms; Q[WORK] += S.step > 0 ? S.step*(S.steps || 1) : script; if (ms > Q[WORST]) Q[WORST] = ms; if (Q[SUM] > 400 && frames > 3 || Q[SUM] > 1500 && frames > 1) judge((S.beat || 1/60)*1000); },
    async start(draw, paint) {
      hear(); stale = false; plan(); if (window.__manual || mood === 'sharp') return; const gl = W.G.gl, home = at, t0 = performance.now(), one = () => { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, read); return performance.now()-t; };
      const time = (i, ms) => { go(i, 'measuring'); one(); const l = [], t = performance.now(); do l.push(one()); while (performance.now()-t < ms && l.length < 12); l.sort((a, b) => a-b); return l[l.length > 3 ? 1 : 0]; };
      for (let i = 0; i <= top; i++) { go(i, 'measuring'); one(); await paint(); if (performance.now()-t0 > 2500) break; }      // every size once: what belongs to it is made, and the driver translates its programs now and not in play
      const lo = time(0, 200); await paint(); let to = 0; found = { small: +lo.toFixed(1), large: null, fixed: null };
      if (lo < 60) { const hi = time(home, 300), a = cost(rungs[0]), b = cost(rungs[home]), k = b > a ? Math.max(0, (hi-lo)/(b-a)) : hi/b, still = Math.max(0, hi-k*b), would = r => still+k*cost(r); Q[FIXED] = Math.min(.8, hi > 0 ? still/hi : .2); found.large = +hi.toFixed(1); found.fixed = +still.toFixed(1); to = home; while (to > 0 && would(rungs[to]) > ROOM && k*cost(rungs[to]) > 2.5) to--; spared = would({ ...rungs[home], tier: 2 }) < SPARE; }
      log.length = 0; const r = rungs[to]; if (spared) plan(); go(Math.max(0, rungs.findIndex(q => q.w === r.w && q.h === r.h && q.tier === r.tier)), 'measured', found.large ?? lo); found.took = Math.round(performance.now()-t0); },
    pin(px, tier = 1) { held = px ? [px, tier, tier > 2 ? 2 : 1] : null; rungs = []; plan(); },
    report() { const r = rungs[at]; return { picture: r && `${r.w}x${r.h}`, canvas: `${canvas.width}x${canvas.height}`, tier: r?.tier, place: `${at+1} of ${rungs.length}`, quality: mood, limit: why, loading: found, changes: log.slice() }; } };
  return P;
}
