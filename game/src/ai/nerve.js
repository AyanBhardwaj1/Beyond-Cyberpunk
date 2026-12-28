// The shared nerve. One pulse (W.beat) for the whole Choir, and feelings that spread from body to body, a little late.
import { clamp } from '../engine/math.js';
import { hypot, BEAT, NERVE } from './tune.js';
// The nerve belongs to the Choir. Somebody with a.deaf feels only the own group through it, and the Choir feel nothing of theirs. What everybody can see for themselves still arrives: he was spotted, the lights went out
const OPEN = { see: 1, dark: 1 }, apart = (a, w) => (a.deaf || w.from?.deaf) && !OPEN[w.kind] && !(a.group && w.from?.group === a.group);
export function createNerve(W) {
  const beat = W.beat = { bpm: BEAT.calm, phase: 0, count: 0, broken: 0, heat: 0, mood: 0, hold: 0,      // hold: a tempo that something else wants (a duel), 0 = the Choir decides
    in: n => (n-beat.phase)*60/beat.bpm,                 // seconds until the nth beat from now (1 = the next one)
    pulse: .5 };   // 1 on the beat, falling away after it. Worked out once a frame: a getter would make a new number for every reader
  const waves = Array.from({ length: 10 }, () => ({ on: false, id: 0, t: 0, p: [0, 0, 0], kind: '', k: 0, from: null, reach: 0, data: null })); let serial = 0;
  const N = { beat, waves,
    // start a feeling at a point. kinds: see, heard, hurt, down, parry, calm, count
    send(kind, p, k = 1, from = null, reach = NERVE.reach, data = null) { let w = waves[0]; for (const q of waves) { if (!q.on) { w = q; break; } if (q.t > w.t) w = q; } w.on = true; w.id = ++serial; w.t = 0; w.p[0] = p[0]; w.p[1] = p[1]; w.p[2] = p[2]; w.kind = kind; w.k = k; w.from = from; w.reach = reach; w.data = data; return w; },
    update(dt, choir, feel) {
      if (beat.broken > 0) beat.broken = Math.max(0, beat.broken-dt);
      beat.phase += dt*beat.bpm/60; while (beat.phase >= 1) { beat.phase -= 1; beat.count++; const want = beat.hold > 0 ? beat.hold : beat.mood > 1 ? BEAT.fight+(BEAT.peak-BEAT.fight)*clamp(beat.heat) : beat.mood > .5 ? BEAT.wary : BEAT.calm; beat.bpm += beat.hold > 0 ? clamp(want-beat.bpm, -12, 12) : clamp(want-beat.bpm, -BEAT.down, BEAT.up); beat.pulse = Math.exp(-beat.phase*5); W.emit('beat', beat); } beat.pulse = Math.exp(-beat.phase*5);
      for (let i = 0; i < waves.length; i++) { const w = waves[i]; if (!w.on) continue; w.t += dt; const r = (w.t-NERVE.lag)*NERVE.speed; if (r < 0) continue;
        for (const a of choir) { if (a.dead || a.asleep || a === w.from || a.n.got[i] === w.id) continue; const d = hypot(a.p[0]-w.p[0], a.p[1]-w.p[1], a.p[2]-w.p[2]); if (d > w.reach || apart(a, w)) { a.n.got[i] = w.id; continue; } if (d <= r) { a.n.got[i] = w.id; feel(a, w, 1-d/w.reach*.6); } }
        if (r > w.reach) { w.on = false; w.from = w.data = null; } }
    } };
  return N;
}
