// The hours of the day in free roam. createHours(W) -> { apply(hour, weather, dt), restore(), name(hour), clock(hour), sun(hour), KEYS, WEATHER }
// One table: what the sky, the sun and the lamps do at a few hours; everything between is blended. Light and sky people are welcome to change the numbers.
//   sun     colour times strength of the sun on a surface that faces it (0 when it is down; then the slot belongs to the moon, as the bake made it)
//   sky     light of the whole open sky on a flat roof. The baked skylight keeps its shapes and takes this colour
//   zen     colour overhead, hor at the horizon, fog what far things fade to, den how thick the air is
//   glow    share of the electric light outside that is seen, win of the rooms behind windows, stars, k how far this is from the baked night (0: the night itself)
//   exp     exposure, sat saturation, bloom, mid what the eye settles on (post.js, W.grade.meter)
import { clamp } from '../engine/math.js';
const KEYS = [
  { h: 0,    k: 0,   sun: [0, 0, 0],          sky: null,             zen: [.006, .012, .024], hor: [.030, .040, .056], fog: null,             den: .0042, glow: 1,   win: 1,   stars: 1,   exp: 1.50, sat: 1.08, bloom: .13, warm: 0 },
  { h: 4.8,  k: 0,   sun: [0, 0, 0],          sky: null,             zen: [.006, .012, .024], hor: [.030, .040, .056], fog: null,             den: .0042, glow: 1,   win: 1,   stars: 1,   exp: 1.50, sat: 1.08, bloom: .13, warm: 0 },
  { h: 5.7,  k: .45, sun: [0, 0, 0],          sky: [.055, .072, .115], zen: [.030, .052, .120], hor: [.200, .150, .170], fog: [.085, .080, .105], den: .0048, glow: .85, win: .75, stars: .45, exp: 1.50, sat: 1.08, bloom: .13, warm: .2 },
  { h: 6.3,  k: .85, sun: [2.00, .88, .40],   sky: [.190, .225, .360], zen: [.085, .135, .260], hor: [.620, .390, .320], fog: [.260, .215, .215], den: .0040, glow: .35, win: .55, stars: .08, exp: 1.42, sat: 1.07, bloom: .14, warm: .8 },
  { h: 7.4,  k: 1,   sun: [7.00, 4.30, 2.30], sky: [.336, .400, .552], zen: [.105, .205, .425], hor: [.660, .585, .530], fog: [.290, .305, .345], den: .0026, glow: .06, win: .18, stars: 0,   exp: 1.30, sat: 1.12, bloom: .09, warm: .55 },
  { h: 9.5,  k: 1,   sun: [7.30, 5.90, 4.25], sky: [.330, .390, .485], zen: [.100, .220, .485], hor: [.500, .600, .710], fog: [.280, .335, .405], den: .0020, glow: .04, win: .10, stars: 0,   exp: 1.00,  sat: 1.15, bloom: .08, warm: .15 },
  { h: 13,   k: 1,   sun: [7.30, 6.30, 4.90], sky: [.320, .375, .465], zen: [.090, .220, .515], hor: [.460, .600, .750], fog: [.270, .345, .430], den: .0017, glow: .025, win: .07, stars: 0,  exp: .95,  sat: 1.17, bloom: .07, warm: 0 },
  { h: 16.2, k: 1,   sun: [7.80, 5.70, 3.45], sky: [.352, .396, .500], zen: [.098, .208, .460], hor: [.620, .600, .580], fog: [.315, .320, .335], den: .0020, glow: .05, win: .12, stars: 0,   exp: .95,  sat: 1.15, bloom: .09, warm: .40 },
  { h: 17,   k: 1,   sun: [8.50, 4.90, 2.10], sky: [.280, .300, .400], zen: [.098, .185, .405], hor: [.860, .620, .390], fog: [.335, .290, .260], den: .0021, glow: .09, win: .17, stars: 0,   exp: 1.05, sat: 1.15, bloom: .10, warm: .85 },
  { h: 18,   k: 1,   sun: [6.00, 3.05, 1.22], sky: [.240, .268, .424], zen: [.100, .155, .320], hor: [.950, .540, .280], fog: [.330, .255, .230], den: .0027, glow: .45, win: .42, stars: 0,   exp: 1.22, sat: 1.10, bloom: .10, warm: 1 },
  { h: 19.2, k: .95, sun: [2.50, .80, .26],   sky: [.190, .205, .370], zen: [.068, .096, .235], hor: [.760, .320, .180], fog: [.235, .150, .160], den: .0036, glow: .60, win: .72, stars: .05, exp: 1.42, sat: 1.10, bloom: .12, warm: .8 },
  { h: 19.9, k: .62, sun: [0, 0, 0],          sky: [.120, .150, .290], zen: [.038, .058, .160], hor: [.320, .160, .175], fog: [.105, .080, .115], den: .0044, glow: .75, win: .92, stars: .30, exp: 1.50, sat: 1.09, bloom: .15, warm: .3 },
  { h: 21,   k: 0,   sun: [0, 0, 0],          sky: null,             zen: [.006, .012, .024], hor: [.030, .040, .056], fog: null,             den: .0042, glow: 1,   win: 1,   stars: 1,   exp: 1.50, sat: 1.08, bloom: .13, warm: 0 },
  { h: 24,   k: 0,   sun: [0, 0, 0],          sky: null,             zen: [.006, .012, .024], hor: [.030, .040, .056], fog: null,             den: .0042, glow: 1,   win: 1,   stars: 1,   exp: 1.50, sat: 1.08, bloom: .13, warm: 0 }];
// rain: W.fx.rain. open: how torn the cloud is (1 clear). wet: how wet the ground gets. sun, sky: what is left of them. grey: how much colour the sky loses. den: air, times. mist: street mist. glow: lamps come on in bad weather
export const WEATHER = {
  clear:    { rain: 0,   open: 1,   wet: .10, sun: 1,   sky: 1,   grey: 0,   den: 1,   mist: 0,   glow: 0,   name: 'clear' },
  overcast: { rain: 0,   open: 0,   wet: .32, sun: .10, sky: .92, grey: .72, den: 1.5, mist: .30, glow: .08, name: 'overcast' },
  fog:      { rain: 0,   open: .1,  wet: .55, sun: .14, sky: .85, grey: .60, den: 6.5, mist: 1,   glow: .22, name: 'fog' },
  rain:     { rain: .6,  open: 0,   wet: 1,   sun: .05, sky: .70, grey: .82, den: 2.2, mist: .40, glow: .20, name: 'rain' },
  storm:    { rain: 1,   open: 0,   wet: 1,   sun: 0,   sky: .46, grey: .88, den: 3.0, mist: .55, glow: .34, name: 'storm' } };
export const NAMED = { dawn: 6.4, day: 13, golden: 17.95, dusk: 19.75, night: 22.5 };
const MOON = [-.4607, .6801, .5704], RISE = 6.05, SET = 19.55, HIGH = 1.02, TURN = -.35;             // the sun's way: when it rises and sets, how high at noon, how far the whole path is turned
const ONE = ['k', 'den', 'glow', 'win', 'stars', 'exp', 'sat', 'bloom', 'warm'], TRI = ['sun', 'sky', 'zen', 'hor', 'fog'], WX = ['rain', 'open', 'wet', 'sun', 'sky', 'grey', 'den', 'mist', 'glow'];
export function createHours(W) {
  const L = W.light, was = { skyGain: L.skyGain, moonGain: L.moonGain, moonDir: [...L.moonDir], moonCol: [...L.moonCol], fogCol: [...L.fogCol], fogDen: L.fogDen, wet: L.wet, skyTint: [1, 1, 1] };
  const D = L.day ??= { k: 0, glow: 1, win: 1, stars: 1, zen: [0, 0, 0], hor: [0, 0, 0], bounce: [0, 0, 0], size: 1 };
  // the baked open sky on a flat roof, as the probes have it: measured once, so that `sky` above means what it says
  let open = null; const measure = () => { if (open) return open; const o = [0, 0, 0], S = new Float32Array(13); let n = 0; for (const p of W.city.points.perches ?? []) { if (p[1] < 14 || p[1] > 60) continue; if (!L.sample?.([p[0], p[1]+1.6, p[2]], S)) break; if (S[1] < .02) continue; for (let i = 0; i < 3; i++) o[i] += S[i]; if (++n > 40) break; } open = n ? o.map(v => v/n) : [.034, .060, .092]; return open; };
  const N = { sun: [0, 0, 0], sky: [0, 0, 0], zen: [0, 0, 0], hor: [0, 0, 0], fog: [0, 0, 0] }, now = {}, wx = {}; for (const k of ONE) now[k] = .5; for (const k of WX) wx[k] = WEATHER.clear[k]+.0001;
  const grade = { exposure: 1.5, saturation: 1.08, bloom: .13, meter: { mid: -2.82, lo: .80, hi: 1.40 }, tint: { dark: [.82, 1.02, 1.07], light: [1.05, 1, .93], lift: [.0004, .0015, .0021] }, ao: [.35, 1.4] }, NIGHT = { mid: -2.82, lo: .80, hi: 1.40, dark: [.82, 1.02, 1.07], light: [1.05, 1, .93], lift: [.0004, .0015, .0021], ao: [.35, 1.4] };
  const DAYT = { mid: -1.25, lo: .70, hi: 1.50, dark: [.95, 1.0, 1.06], light: [1.03, 1, .955], lift: [.0008, .0012, .0018], ao: [1.2, 4] }, mix = (a, b, t) => a+(b-a)*t, lum = c => c[0]*.25+c[1]*.6+c[2]*.15;
  let hour = -1, step = -1, rest = 0, first = true, soaked = 1;
  const way = [0, 0, 0], sunAt = h => { const a = clamp((h-RISE)/(SET-RISE))*Math.PI, x = Math.cos(a), y = Math.sin(a)*Math.sin(HIGH), z = Math.sin(a)*Math.cos(HIGH), c = Math.cos(TURN), s = Math.sin(TURN); way[0] = x*c+z*s; way[1] = Math.max(.045, y); way[2] = -x*s+z*c; const l = Math.hypot(way[0], way[1], way[2]); way[0] /= l; way[1] /= l; way[2] /= l; return way; };
  const H = { KEYS, WEATHER, NAMED, grade, sunAt, now, wx, get wet() { return soaked; }, clock: h => { const m = Math.floor(((h%24+24)%24)*60+.5)%1440; return `${String(Math.floor(m/60)).padStart(2, '0')}:${String(m%60).padStart(2, '0')}`; },
    name: h => { h = (h%24+24)%24; return h >= 20.6 && h < 22 ? 'nightfall' : h >= 23.5 || h < .75 ? 'midnight' : h >= 22 ? 'night' : h < 3.5 ? 'the small hours' : h < 5.2 ? 'before dawn' : h < 7.2 ? 'dawn' : h < 11 ? 'morning' : h < 15 ? 'midday' : h < 17.3 ? 'afternoon' : h < 19.35 ? 'golden hour' : 'dusk'; },
    // seconds of real time since the last call, so that weather eases in. dt < 0: at once
    apply(h, weather = 'clear', dt = 0) {
      h = (h%24+24)%24; hour = h; const w = WEATHER[weather] ?? WEATHER.clear, e = first || dt < 0 ? 1 : 1-Math.exp(-dt/5); first = false; for (const k of WX) wx[k] += (w[k]-wx[k])*e;
      let i = 0; while (i < KEYS.length-2 && KEYS[i+1].h <= h) i++; const a = KEYS[i], b = KEYS[i+1], u = clamp((h-a.h)/(b.h-a.h)), t = u*u*(3-2*u), o = measure(); for (const k of ONE) now[k] = mix(a[k], b[k], t);
      for (const k of TRI) for (let c = 0; c < 3; c++) { const n = k === 'sky' ? o[c]*was.skyGain : k === 'fog' ? was.fogCol[c] : 0, x = a[k] ? a[k][c] : n, y = b[k] ? b[k][c] : n; N[k][c] = mix(x, y, t); }
      // weather takes the sun away and the colour out of the sky
      const k = now.k, cloud = wx.grey*k, sk = lum(N.sky), sun = lum(N.sun), soft = .16*sun*(1-wx.sun)*wx.sky; for (let c = 0; c < 3; c++) { N.sky[c] = mix(N.sky[c]*(k > 0 ? mix(1, wx.sky, k) : 1), (sk*wx.sky+soft*.42)*(c === 0 ? .96 : c === 1 ? 1 : 1.07), cloud); N.sun[c] *= wx.sun; }
      const lz = lum(N.zen), lh = lum(N.hor), gz = (lz*.35+lh*.45)*wx.sky; for (let c = 0; c < 3; c++) { const q = c === 0 ? .94 : c === 1 ? 1 : 1.08; N.zen[c] = mix(N.zen[c], gz*q, cloud); N.hor[c] = mix(N.hor[c], gz*1.12*q, cloud); N.fog[c] = mix(N.fog[c], gz*.86*q, cloud); }
      D.k = k; D.stars = now.stars*(1-wx.grey); D.glow = k > 0 ? Math.min(1, now.glow+wx.glow*k*(1-now.glow)) : 1; D.win = k > 0 ? Math.min(1, now.win+wx.glow*k*(1-now.win)) : 1; D.size = 1; D.sun = sun > .02 ? 1 : 0; D.hour = h;
      for (let c = 0; c < 3; c++) { D.zen[c] = N.zen[c]; D.hor[c] = N.hor[c]; L.fogCol[c] = N.fog[c]; L.skyTint[c] = k > 0 ? N.sky[c]/(o[c]*was.skyGain) : 1; }
      // the one hard light from far away: the sun while it is up, else the moon where the bake has it. In steps of half a degree, because each step draws the shadow maps again
      const up = sun > .02, s = up ? Math.round(((h-RISE)/(SET-RISE))*360) : -1; rest -= dt; if (s !== step && (rest <= 0 || dt < 0 || step < 0 || s < 0)) { step = s; rest = .1; if (up) { const d = sunAt(RISE+(SET-RISE)*s/360); for (let c = 0; c < 3; c++) L.moonDir[c] = d[c]; } else for (let c = 0; c < 3; c++) L.moonDir[c] = was.moonDir[c]; }
      const moon = up ? 0 : k > 0 ? clamp(1-k/.62)*(1-wx.grey*.6) : 1; L.moonGain = up ? 1 : was.moonGain; for (let c = 0; c < 3; c++) { L.moonCol[c] = up ? N.sun[c]*clamp((sun-.02)/.25) : was.moonCol[c]*moon; D.bounce[c] = k*(mix(N.sun[c], sun, .55*now.warm)*(.20+.80*L.moonDir[1])*.072*(up ? 1 : 0)+N.sky[c]*.30)*(c === 0 ? 1.06 : c === 1 ? 1 : .88); }
      L.fogDen = now.den*(k > 0 ? mix(1, wx.den, 1) : wx.den); const wet = k > 0 ? mix(Math.max(wx.wet, .85), wx.wet, k) : Math.max(.85, wx.wet); soaked = dt < 0 || !dt ? wet : soaked+(wet-soaked)*(1-Math.exp(-dt/(wet > soaked ? 6 : 24))); L.wet = soaked;
      if (W.city.sky) { W.city.sky.open = wx.open; if (W.city.sky.haze) W.city.sky.haze.mist = W.world?.run ? Math.min(.1, wx.mist) : wx.mist*(1-.5*k*(1-Math.min(1, wx.mist))); } if (W.fx) W.fx.rain = wx.rain;
      const g = grade; g.exposure = now.exp; g.saturation = now.sat*(1-.10*cloud); g.bloom = now.bloom; const M = g.meter, T = g.tint; M.mid = mix(NIGHT.mid, DAYT.mid-.35*now.warm, k); M.lo = mix(NIGHT.lo, DAYT.lo, k); M.hi = mix(NIGHT.hi, DAYT.hi, k); g.ao[0] = mix(NIGHT.ao[0], DAYT.ao[0], k); g.ao[1] = mix(NIGHT.ao[1], DAYT.ao[1], k);
      for (let c = 0; c < 3; c++) { const v = now.warm*(1-cloud); T.dark[c] = mix(NIGHT.dark[c], DAYT.dark[c], k); T.light[c] = mix(NIGHT.light[c], DAYT.light[c]*(c === 0 ? 1+.03*v : c === 2 ? 1-.06*v : 1), k); T.lift[c] = mix(NIGHT.lift[c], DAYT.lift[c], k); } W.grade = g;
      return D; },
    // the story's night, exactly
    restore() { D.k = 0; D.glow = D.win = D.stars = 1; D.sun = 0; for (let c = 0; c < 3; c++) { D.zen[c] = D.hor[c] = D.bounce[c] = 0; L.moonDir[c] = was.moonDir[c]; L.moonCol[c] = was.moonCol[c]; L.fogCol[c] = was.fogCol[c]; L.skyTint[c] = 1; } L.moonGain = was.moonGain; L.fogDen = was.fogDen; L.wet = was.wet; if (W.grade === grade) delete W.grade; if (W.fx) W.fx.rain = null; if (W.city.sky) { W.city.sky.open = 0; if (W.city.sky.haze) W.city.sky.haze.mist = 0; } step = -1; first = true; } };
  return H;
}
