// The open city: what there is to do in Lantern Ward between the missions, and how the ward changes because he did it.
//   posts.js  the Choir's stills (sites.js places, tricks.js cranes and fuses)     runs.js lamp runs (lines.js)     trouble.js rescues     kit.js shapes and drawing
// For the others, all on W.world and safe to read every frame:
//   busy     '' | 'post' | 'run' | 'trouble'     something of mine is going on: no street event, no call to a mission while it is not ''
//   marks    [{ id, kind: 'post'|'run', p, name, state, known, ... }]    the same objects every frame, for the map. post: state 'held'|'open', how 'loud'|'quiet'. run: wicks 0..3, best seconds
//   run      null | { run: { name, times, best }, t, gate, of, split, wicks }      the lamp run that is being flown
//   warmth   0..1 share of the held blocks that are lit again
// Events: world { kind: 'post'|'run'|'alarm'|'trick', id, name, state, ... }. Objectives of mine have id 'world'.
// Everything found and done is in W.story.X.save.world and is written by the story. Nothing of mine begins while a mission or a street event runs.
import { rng } from '../engine/math.js';
import { createKit } from './kit.js';
import { createPosts } from './posts.js';
import { createRuns } from './runs.js';
import { createTrouble } from './trouble.js';
const EMPTY = () => ({ posts: {}, runs: {}, looks: {}, finds: {} });
export function createWorld(W, load) {
  const H = W.hero, K = createKit(W), own = EMPTY(), X = { W, H, K, load, rand: rng(4401), marks: [], sv: own, get S() { return W.story?.X ?? null; } }; let was = '', dialOn = 0;
  // ---- what all of my parts share
  X.mission = () => !!W.story?.now || !!X.S?.run?.on; X.idle = kind => !X.mission() && !X.S?.events?.on && (!X.busy || X.busy === kind || kind === 'run' && X.busy === 'post' && !W.combat.engaged);
  X.sound = (name, o) => { const m = W.sound?.on && W.sound.mix; if (!m?.shot) return; try { if (o.at) o = { ...o, at: m.ctx.currentTime+o.at }; m.shot(name, o); } catch {} };
  X.wave = (p, reach, speed, c, o) => W.fx?.wave?.(p, reach, speed, c, o); X.goal = (text, more) => W.emit('objective', { text, id: 'world', ...more }); X.say = (lines, after = 0) => X.S?.radio?.say(lines, { after }); X.pay = (n, why) => X.S?.pay?.(n, why); X.write = () => { try { X.S?.write?.(); } catch {} };
  X.press = (p, text) => { if (W.combat.prompt || H.act) return false; W.ui?.prompt?.('use', text, p); return W.input.hit('use'); };
  X.hold = (o, p, text, secs, dt) => { if (W.combat.prompt || H.act && !H.act.free) { o.held = 0; return false; } if (o.held <= 0) W.ui?.prompt?.('use', text, p); if (W.input.down('use')) { if (!o.held) X.sound('charge', { p, gain: .35, rate: .7, ref: 6 }); o.held = Math.min(1, o.held+dt/secs); H.lookAt?.(p, .3); if (o.held >= 1) { o.held = 0; return true; } } else o.held = Math.max(0, o.held-dt*3); return false; };
  // an arc that fills while he holds the key, in the plane of the picture
  X.dial = (p, k) => { const r = .42, N = 28, u = X.right, v = X.top; if (!u) return; for (let i = 0; i < N; i++) { const a = -Math.PI/2-i/N*6.28319, b = -Math.PI/2-(i+.82)/N*6.28319, on = i/N < k, ca = Math.cos(a)*r, sa = Math.sin(a)*r, cb = Math.cos(b)*r, sb = Math.sin(b)*r; K.seg(p[0]+u[0]*ca-v[0]*sa, p[1]+u[1]*ca-v[1]*sa, p[2]+u[2]*ca-v[2]*sa, p[0]+u[0]*cb-v[0]*sb, p[1]+u[1]*cb-v[1]*sb, p[2]+u[2]*cb-v[2]*sb, .028, WARM, on ? 1.2 : .16); } };
  const posts = createPosts(X), runs = createRuns(X), trouble = createTrouble(X), parts = [posts, runs, trouble];
  Object.defineProperty(X, 'busy', { get: () => runs.now ? 'run' : trouble.on ? 'trouble' : posts.engaged ? 'post' : '' });
  // the ward's own street gangs keep away from the places the Choir holds with its own guards, and do not come back once a place is lit
  for (const e of W.ai.encounters ?? []) if (posts.list.some(o => Math.hypot(o.p[0]-e.p[0], o.p[2]-e.p[2]) < 46 && Math.abs(o.p[1]-e.p[1]) < 26)) { e.state = 'off'; e.world = true; }
  // the save belongs to the story and may be thrown away: then everything starts again
  function sync() { const s = X.S?.save, v = s ? s.world ??= EMPTY() : own; if (v === was) return; was = X.sv = v; for (const k in EMPTY()) v[k] ??= {}; for (const p of parts) p.restore?.(); }
  W.on('story', e => { if (e?.kind === 'open' && runs.now) runs.stop(''); });
  let off = false; const safe = fn => (...a) => { if (off) return; try { fn(...a); } catch (e) { off = true; console.error('world is off:', e); } };
  const A = { X, K, posts, runs, trouble, marks: X.marks, get busy() { return off ? '' : X.busy; }, get run() { return runs.now; }, get warmth() { return posts.cleared()/posts.list.length; }, stats: K, ms: 0,
    update: safe(dt => { const t = performance.now(); sync(); posts.update(dt); runs.update(dt); trouble.update(dt); A.ms += (performance.now()-t-A.ms)*.05; }),
    draw: safe(vp => { K.draws = K.tris = 0; posts.draw(vp); trouble.draw(vp); }),
    glow: safe((vp, right, top) => { X.right = right; X.top = top; K.begin(); posts.glow(); runs.glow(); trouble.glow(); K.end(vp, right, top, true, posts.bulbs); }) };
  sync(); return A;
}
const WARM = [2.8, 1.3, .35];
