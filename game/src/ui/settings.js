// What the player chose. Kept in this browser when it allows it, and written to W.settings, where every system may read it:
//   sensitivity  look speed, 1 is normal          invertY  true flips up and down
//   fov          multiplier on every field of view, .85 to 1.3 (1 is about 60 degrees tall)
//   cameraMotion 0 still, .5 gentle, 1 full: how much the camera may shake, lean and widen
//   reduceMotion true: no flashes, no closing shutters, no sliding text
//   music, effects, voice  0 to 1
//   quality      'auto' | 'sharp' | 'fast', and scale: 0 lets the engine decide, else a fixed share of the size Auto starts at on this screen
//   subtitles    'small' | 'medium' | 'large'     pointer  'auto' | 'trackpad' | 'mouse' (only which picture prompts show)
//   showFps, hints, radar  true or false
const KEY = 'beyond-halflight', SCALE = { auto: 0, sharp: 1.25, fast: .75 };
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const DEFAULTS = { sensitivity: 1, invertY: false, fov: 1, cameraMotion: 1, reduceMotion: false, music: .7, effects: .8, voice: .9, quality: 'auto', subtitles: 'medium', pointer: 'auto', showFps: false, hints: true, radar: true };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };

export function createSettings(W, changed) {
  const base = W.input?.sensitivity ?? .0024, kept = read(), start = { ...DEFAULTS, reduceMotion: calm(), cameraMotion: calm() ? .5 : 1 }, S = W.settings;
  const good = (k, v) => typeof v === typeof DEFAULTS[k] && (typeof v !== 'number' || (Number.isFinite(v) && v >= 0 && v <= 4)) && (k !== 'quality' || v in SCALE) && (k !== 'subtitles' || /^(small|medium|large)$/.test(v)) && (k !== 'pointer' || /^(auto|trackpad|mouse)$/.test(v));
  for (const k in DEFAULTS) S[k] = good(k, kept.settings?.[k]) ? kept.settings[k] : start[k];
  const seen = new Set(Array.isArray(kept.hints) ? kept.hints : []), apply = k => { S.scale = SCALE[S.quality]; if (W.input) { W.input.sensitivity = base*S.sensitivity; W.input.invertY = S.invertY; } changed?.(k); };
  let timer = 0; const save = () => { clearTimeout(timer); timer = setTimeout(() => { const settings = {}; for (const k in DEFAULTS) settings[k] = S[k]; write({ settings, hints: [...seen] }); }, 150); };
  apply();
  return { seen, set(k, v) { if (!good(k, v) || S[k] === v) return; S[k] = v; apply(k); save(); }, reset() { for (const k in DEFAULTS) S[k] = start[k]; apply(); save(); }, learned(id) { if (!seen.has(id)) { seen.add(id); save(); } }, relearn() { seen.clear(); save(); } };
}
