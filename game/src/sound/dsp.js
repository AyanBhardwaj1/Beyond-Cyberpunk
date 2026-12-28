// Small signal toolkit used by bank.js. Works on plain Float32Arrays, needs no audio context, so it runs in a worker.
export const TAU = Math.PI*2;
export function rng(seed) { let s = seed >>> 0; return () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15, 1|s); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export const buf = n => new Float32Array(Math.max(1, Math.round(n)));
export function noise(n, r) { const x = buf(n); for (let i = 0; i < x.length; i++) x[i] = r()*2-1; return x; }
// state-variable filter, in place. type: lp bp hp. fc: Hz, or a function of position 0..1.
// loop: the last half second is run first, so the end of the buffer flows into its beginning.
export function svf(x, sr, type, fc, q = .7, loop = false) {
  const n = x.length, k = 1/q, fn = typeof fc === 'function', lim = sr*.45; let a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0;
  const tune = f => { const g = Math.tan(Math.PI*Math.min(lim, Math.max(8, f))/sr); a1 = 1/(1+g*(g+k)); a2 = g*a1; a3 = g*a2; };
  if (!fn) tune(fc);
  const from = loop ? -Math.min(n, sr*.5 | 0) : 0;
  for (let i = from; i < n; i++) { const j = i < 0 ? i+n : i; if (fn && !(i & 15)) tune(fc(j/n)); const v0 = x[j], v3 = v0-s2, v1 = a1*s1+a2*v3, v2 = s2+a2*s1+a3*v3; s1 = 2*v1-s1; s2 = 2*v2-s2; if (i >= 0) x[i] = type === 'lp' ? v2 : type === 'bp' ? k*v1 : v0-k*v1-v2; }
  return x;
}
// pink-ish noise (three leaky integrators), optionally circular
export function pink(n, r, loop = false) { const w = noise(n, r); let a = 0, b = 0, c = 0; const m = w.length; for (let i = loop ? -Math.min(m, 24000) : 0; i < m; i++) { const x = w[i < 0 ? i+m : i]; a = .99765*a+x*.0990460; b = .963*b+x*.2965164; c = .57*c+x*1.0526913; if (i >= 0) w[i] = (a+b+c+x*.1848)*.22; } return w; }
// add src into dst at a sample position; wraps round when loop is set
export function add(dst, src, at = 0, g = 1, loop = false) { const n = dst.length; at = Math.round(at); for (let i = 0; i < src.length; i++) { let j = at+i; if (j >= n) { if (!loop) break; j %= n; } if (j >= 0) dst[j] += src[i]*g; } return dst; }
// struck object: sum of decaying sines. parts: [frequency, amplitude, seconds to fall by 1/e, start phase]
export function modes(x, sr, parts, at = 0, loop = false) {
  const n = x.length; at = Math.round(at);
  for (const [f, a, d, ph = 0] of parts) { if (f > sr*.47) continue; const w = TAU*f/sr, R = Math.exp(-1/(d*sr)), c = 2*Math.cos(w)*R, R2 = R*R, len = loop ? Math.round(d*sr*7) : Math.min(n-at, Math.round(d*sr*8)); let y1 = a*Math.sin(ph-w)/R, y2 = a*Math.sin(ph-2*w)/R2;
    for (let i = 0; i < len; i++) { const y = c*y1-R2*y2; y2 = y1; y1 = y; const j = at+i; x[loop ? j%n : j] += y; } }
  return x;
}
// sine that slides from f0 to f1 (time constant slide) and decays (time constant d)
export function drop(x, sr, f0, f1, slide, d, a = 1, at = 0) { let ph = 0; at = Math.round(at); for (let i = at; i < x.length; i++) { const t = (i-at)/sr; if (t > d*8) break; ph += TAU*(f1+(f0-f1)*Math.exp(-t/slide))/sr; x[i] += Math.sin(ph)*a*Math.exp(-t/d)*Math.min(1, t/.0012); } return x; }
// multiply by attack (linear) and decay (exponential)
export function hit(x, sr, a, d, at = 0) { at = Math.round(at*sr); for (let i = 0; i < x.length; i++) { const t = (i-at)/sr; x[i] *= t < 0 ? 0 : t < a ? t/a : Math.exp(-(t-a)/d); } return x; }
export function shape(x, fn) { const n = x.length; for (let i = 0; i < n; i++) x[i] *= fn(i/n); return x; }
export function sat(x, k) { const m = 1/Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]*k)*m; return x; }
// short fades so that nothing starts or stops with a step
export function edges(x, sr, a = .0006, b = .006) { const n = x.length, p = Math.max(1, a*sr | 0), q = Math.max(1, b*sr | 0); for (let i = 0; i < p && i < n; i++) x[i] *= i/p; for (let i = 0; i < q && i < n; i++) x[n-1-i] *= i/q; return x; }
export function peak(chs, to = .9) { let m = 0; for (const x of chs) for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); const g = m ? to/m : 0; for (const x of chs) for (let i = 0; i < x.length; i++) x[i] *= g; return chs; }
export function rms(chs, to = .1) { let s = 0, n = 0; for (const x of chs) { let mean = 0; for (let i = 0; i < x.length; i++) mean += x[i]; mean /= x.length; for (let i = 0; i < x.length; i++) { x[i] -= mean; s += x[i]*x[i]; } n += x.length; } const g = s ? to/Math.sqrt(s/n) : 0; for (const x of chs) for (let i = 0; i < x.length; i++) x[i] = Math.max(-1, Math.min(1, x[i]*g)); return chs; }
