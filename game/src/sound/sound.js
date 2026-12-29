// Sound and music for Beyond: Cyberpunk. Web Audio only; every sound is computed here, there are no audio files.
// createSound(W) -> { update(dt), wake(), ui(kind), on }. Nothing is made until the player clicks (start, or the pointer locks).
// mixer.js the signal path   bank.js the raw sounds   music.js the band   drama.js when it drops (a leap, the last blow)   proof.js how it is tested without ears
// world.js the ward   rig.js the hero, his thrusters and his cape   fight.js fights   movers.js trams, traffic, boats, the Lark   machines.js, tools.js, crowd.js what the events 'machine', 'gear' and 'crowd' sound like
// W.sound.hears[id] is true for every gadget covered here; src/gear keeps its stand-in sounds quiet for those.
import { clamp, damp, smooth } from '../engine/math.js';
import { createMixer } from './mixer.js';
import { createMusic } from './music.js';
import { createWorld } from './world.js';
import { createRig, createFlight } from './rig.js';
import { createFight } from './fight.js';
import { createDrama } from './drama.js';
import { createMovers } from './movers.js';
import { createMachines } from './machines.js';
import { createTools, HEARS } from './tools.js';
import { createCrowd } from './crowd.js';
import { NAMES, make } from './bank.js';
const RATE = 48000, LIVE = ['step', 'jump', 'launch', 'land', 'dash', 'glide', 'skim', 'drain', 'blackout', 'relight', 'hurt', 'died', 'respawn', 'empty', 'objective', 'rescued', 'taken', 'story', 'crate', 'hit', 'swing', 'swish', 'tell', 'parry', 'blocked', 'evade', 'burst', 'shield', 'quake', 'slammed', 'floored', 'caught', 'pinned', 'takedown', 'down', 'spotted', 'lost', 'leap', 'skiff', 'tram', 'machine', 'gear', 'crowd', 'boss', 'bell', 'finisher', 'roped', 'haul', 'flow', 'weave', 'thrust', 'stamp'];

// the bank is computed once, in a worker if the page allows one, otherwise in small helpings here
function fill(S) {
  const raw = new Map(); S.madeBy = 'worker'; const slow = async () => { S.madeBy = 'page'; for (const n of NAMES) if (!raw.has(n)) { raw.set(n, make(n, RATE)); await new Promise(r => setTimeout(r, 0)); } };
  const ready = new Promise(res => { try { const w = new Worker(new URL('./bank.worker.js', import.meta.url), { type: 'module' }), give = () => { w.terminate(); slow().then(res); }; let t = setTimeout(give, 9000); w.onerror = e => { e.preventDefault?.(); clearTimeout(t); give(); }; w.onmessage = e => { clearTimeout(t); if (e.data.done) { w.terminate(); res(); } else { raw.set(e.data.name, e.data); t = setTimeout(give, 9000); } }; w.postMessage({ sr: RATE }); } catch { slow().then(res); } });
  return ready.then(() => raw);
}
export function buffers(raw) { const map = new Map(), irs = {}; for (const [n, b] of raw) { const a = new AudioBuffer({ length: b.ch[0].length, numberOfChannels: b.ch.length, sampleRate: b.sr }); b.ch.forEach((c, i) => a.copyToChannel(c, i)); if (/^ir[A-Z]/.test(n)) irs[n] = a; else map.set(n, a); } raw.clear(); return { irs, get: n => map.get(n) }; }

export function createSound(W) {
  let raw = null, ctx = null, want = false, M = null, mus, world, rig, flight, fight, drama, movers, machines, tools, crowd; const S = { on: false, hears: HEARS }, G = { playing: false, fight: 0, hidden: 0, fly: 0, high: 0, move: 0, drive: 0, heat: 0, dark: 0, speed: 0, world: 1, quiet: false, foes: 0, near: [] };
  const load = () => raw ??= fill(S).then(buffers); if (typeof window !== 'undefined' && !window.__manual) load();
  // ---- starting. The context is made inside the click; the graph follows as soon as the bank is ready
  S.wake = () => { want = true; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ctx = new A({ sampleRate: RATE, latencyHint: .012 }); } catch { ctx = new A(); } load().then(bank => S.begin(ctx, bank)).catch(e => console.warn('sound is off:', e.message)); } if (ctx.state !== 'running' && !document.hidden) ctx.resume?.().catch?.(() => {}); };
  S.load = load; S.begin = (c, bank) => {
    ctx = c; M = createMixer(ctx, bank); M.ear = { p: [0, 2, 0], fwd: [0, 0, 1], right: [-1, 0, 0] }; mus = createMusic(W, M); world = createWorld(W, M, mus.K); rig = createRig(W, M, mus); flight = rig.flight = createFlight(W, M, mus, rig); fight = createFight(W, M, mus, rig); drama = createDrama(W, M, mus); movers = createMovers(W, M, mus, rig, drama); machines = createMachines(W, M, mus, rig); tools = createTools(W, M, mus, rig); crowd = createCrowd(W, M, mus); M.volumes(W.settings ?? {}, false); listen(0); M.fade(1, .9); S.on = true; Object.assign(S, { mix: M, music: mus, world, rig, flight, fight, drama, movers, machines, tools, crowd, state: G }); };
  const nudge = () => { if (want && ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); };
  if (typeof addEventListener === 'function') { for (const n of ['pointerdown', 'keydown']) addEventListener(n, nudge, { passive: true }); document.addEventListener('visibilitychange', () => { if (!want || !ctx?.suspend) return; document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); }); }
  W.on('start', S.wake); W.on('lock', l => { if (l) S.wake(); }); W.on('click', () => { if (want) S.wake(); });
  // ---- events. A sound that fails must never stop the game
  const say = e => { if (!e || !M.gate('say', .25)) return; const who = String(e.who ?? '').toLowerCase(), a = e.actor ?? e.from, p = a?.p ?? e.p; if (a?.machine) machines.speak(a); else if (e.folk && !/reid/.test(who)) crowd.mumble(e); else if (/teo|dispatch|radio/.test(who)) { M.shot('radioOn', { gain: .52, rate: .97+Math.random()*.06, bus: 'voice', wet: 0 }); if (e.secs > .8) M.shot('radioOff', { gain: .20, at: ctx.currentTime+e.secs, bus: 'voice', wet: 0 }); } else if (/reid|blackline/.test(who)) M.shot('exhale', { gain: .22, bus: 'voice', wet: .1 }); else M.shot('breath'+(Math.random()*3 | 0), { p, ref: 10, gain: p ? .55 : .3, rate: .92+Math.random()*.2, bus: 'voice', wet: .3 }); };
  const safe = (n, f) => W.on(n, e => { if (!S.on || (W.state !== 'play' && !OPEN.has(n))) return; try { f(e ?? {}); } catch (x) { if (!S.failed) { S.failed = n; console.warn('sound:', n, x.message); } } }), OPEN = new Set(['died', 'respawn', 'say', 'ui', 'relight', 'story']);
  for (const n of LIVE) safe(n, e => { if (n === 'land' && e.machine) { machines.on.machine({ kind: 'warden', what: 'land', k: clamp((e.speed ?? 3)/6, .4, 1.2), p: e.p }); return; } (rig.on[n] ?? flight.on[n] ?? fight.on[n] ?? movers.on[n] ?? machines.on[n] ?? tools.on[n] ?? crowd.on[n])?.(e); drama.on[n]?.(e); if (n === 'blackout' && rig.sunk > ctx.currentTime-.1) G.sunk = ctx.currentTime+1.25; if (n === 'died') { G.dead = true; fight.clear(); } if (n === 'respawn') G.dead = false; });
  safe('say', say); safe('ui', e => S.ui(e.kind ?? e));
  // buttons in the menus: a small felt click, heard only once the sound has been started
  globalThis.document?.addEventListener?.('click', e => { const b = S.on && W.state !== 'play' && e.target?.closest?.('button, [data-do]'); if (b) S.ui(/back|quit|leave|close/.test(b.dataset?.do ?? '') ? 'back' : 'ok'); }, true);
  S.ui = kind => { if (!S.on || !M.gate('ui', .06)) return; const K = mus.K; if (kind === 'ok' || kind === 'accept') { M.shot('feltMid', { gain: .32, rate: K.hz(K.near(69))/220, bus: 'over', wet: 0, dur: .5 }); M.shot('feltMid', { gain: .24, rate: K.hz(K.near(76))/220, at: ctx.currentTime+.06, bus: 'over', wet: 0, dur: .6 }); } else if (kind === 'back') M.shot('feltMid', { gain: .3, rate: K.hz(K.near(57))/220, bus: 'over', wet: 0, dur: .4 }); else M.shot('tick', { gain: .22, bus: 'over', wet: 0 }); };
  // ---- where the listener is, and what kind of moment this is
  function listen(dt) { const c = W.cam, H = W.hero, E = M.ear, l = Math.hypot(c.dir[0], c.dir[2]) || 1, inPlay = H?.p && W.state !== 'title', k = inPlay ? .7 : 0; for (let i = 0; i < 3; i++) E.p[i] = c.p[i]+((inPlay ? H.p[i]+(i === 1 ? 1.5 : 0) : c.p[i])-c.p[i])*k; E.fwd[0] = c.dir[0]/l; E.fwd[2] = c.dir[2]/l; E.right[0] = -E.fwd[2]; E.right[2] = E.fwd[0]; }
  let scan = 0, foughtAt = -99, wasFight = false, downs0 = 0, spotAt = 0; const near = [];
  function judge(dt) {
    const H = W.hero, t = ctx.currentTime; G.playing = W.state === 'play'; const v = H?.v ?? [0, 0, 0]; G.speed = G.playing ? Math.hypot(v[0], v[1], v[2]) : 0;
    if ((scan -= dt) <= 0 && H?.p) { scan = .1; G.near.length = 0; let foes = 0, close = 0; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || (a.hp !== undefined && a.hp <= 0)) continue; const d = Math.hypot(a.p[0]-H.p[0], a.p[1]-H.p[1], a.p[2]-H.p[2]); if (d > 60) continue; if (d < 45) close++; if ((a.alert ?? 0) > .75) foes++; if (d < 50 && !a.machine) { let i = G.near.length; while (i > 0 && near[i-1] > d) { near[i] = near[i-1]; G.near[i] = G.near[i-1]; i--; } near[i] = d; G.near[i] = a; } } if (G.near.length > 3) G.near.length = 3; G.foes = foes; G.close = close; if (foes) foughtAt = t;
      const b = W.city.blockAt?.(H.p), out = b && b.power < .22 && Math.hypot(b.c[0]-H.p[0], b.c[2]-H.p[2]) < (b.r ?? 30)*1.3; G.dark = out ? 1-b.power*3 : 0; }
    const recent = t-fight.last < 2.6, live = !G.dead && (G.foes > 0 || t-foughtAt < 1.6 || (recent && G.close > 0)); G.fight = G.playing ? damp(G.fight, live ? 1 : 0, live ? 9 : 2.2, dt) : G.fight; if (live && !wasFight) { wasFight = true; downs0 = fight.downs; spotAt = t; } else if (!live && wasFight) { wasFight = false; if (!G.dead && fight.downs > downs0 && G.foes === 0) mus.cadence(); }
    const bpm = W.beat?.bpm ?? 100; G.heat = clamp(.18+G.foes*.11+(bpm-90)/130+(H?.hp < (H?.maxHp ?? 100)*.35 ? .15 : 0)+Math.min(.2, (t-spotAt)*.01)); const st = H?.stealth ?? 0, hide = G.playing && st > .55 && !live && G.speed < 9.5 && (G.dark > .5 || (H.crouch && G.close > 0) || (G.near.length > 0 && near[0] < 24)); G.hidden = damp(G.hidden, hide ? 1 : 0, hide ? 1.4 : 1, dt);
    const ride = !!W.skiff?.on, air = H && (ride || (!H.grounded && H.state !== 'perch' && H.state !== 'ledge')), flat = Math.hypot(v[0], v[2]); G.high = damp(G.high, G.playing ? smooth(20, 78, H?.p?.[1] ?? 0) : G.high, .7, dt); const mv = G.playing ? Math.max(smooth(3.2, 7, flat), air ? .7 : 0) : 0; G.move = damp(G.move, mv, mv > G.move ? 1.1 : .22, dt); const dr = G.playing && air ? smooth(10, 38, G.speed) : 0; G.drive = damp(G.drive, dr, dr > G.drive ? 1.4 : .4, dt); const fast = G.playing && air ? smooth(11, 24, G.speed) : 0; G.fly = damp(G.fly, fast, fast > G.fly ? .9 : .28, dt); G.world = damp(G.world, G.dead ? .25 : 1, 3, dt); if (G.dead && G.playing && H?.hp > 0 && (G.back = (G.back ?? 0)+dt) > .6) G.dead = false; else if (!G.dead) G.back = 0; G.quiet = !!G.dead;
  }
  function tone(held) {                                        // the last word: blackout, death, slow motion and wounds all close the top of the mix
    const t = ctx.currentTime, H = W.hero; if (held) { M.sink(20000, 1, .1); M.hollow(650, .12); return; } const slow = (W.slow ?? 1) < .75 && G.playing, hurt = H?.maxHp && H.hp < H.maxHp*.3 && !G.dead;
    if (t < (G.sunk ?? 0)) M.sink(230, .42, .10); else if (G.dead) M.sink(320, .5, .3); else M.sink(slow ? 3000 : rig.dazed > 0 ? 1600 : hurt ? 5200 : G.dark > .5 ? 7000 : 20000, G.dark > .5 ? .86 : 1, slow ? .05 : .45); M.hollow(slow || t < (fight.hollow ?? 0) ? 620 : 18000, slow ? .05 : .16);
  }
  let vm, ve, vv; const preview = held => { const s = W.settings ?? {}; if (vm !== undefined && W.state !== 'play') { if (s.effects !== ve && M.gate('pe', .14)) M.shot('step1', { gain: .5, bus: 'over', wet: 0 }); if (s.voice !== vv && M.gate('pv', .22)) M.shot('radioOn', { gain: .42, bus: 'voice', wet: 0 }); } vm = s.music ?? null; ve = s.effects; vv = s.voice; M.volumes(s, held); };
  S.update = dt => { if (!S.on || !(dt > 0)) return; try { const held = W.state === 'pause'; listen(dt); judge(dt); preview(held); world.update(dt, G); rig.update(dt, G); flight.update(dt, G); fight.update(dt, G); movers.update(dt, G); tools.update(dt, G); crowd.update(dt, G); drama.update(dt, G); mus.update(dt, G); tone(held); } catch (e) { if (!S.broken) { S.broken = true; console.warn('sound update:', e.message, e.stack?.split('\n')[1]); } } };
  return S;
}
