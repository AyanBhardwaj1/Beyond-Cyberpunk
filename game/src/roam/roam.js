// Free roam: the whole ward and the city above it, no story, any hour, any weather, and things that happen. createRoam(W) -> W.roam
//   start()  stop()     begin it (from the title, before the state becomes 'play') and leave it. Its saves are pages of their own; the story's page is never written while it runs
//   on, saved           is it running; is there a city to go back to
//   set({ time, flow, pace, weather, traffic, crowd, crime, kinds, foes })   or set(key, value). time: hours 0..29 or 'dawn' 'day' 'golden' 'dusk' 'night'. set('on', true) is start()
//   options             rows for the panel, values kept up to date: { id, name, line, kind: 'slide' | 'pick' | 'many' | 'call', min, max, step, values: [[value, label]], value }
//   hour 0..24, clock '18:40', sky 'golden hour, clear', day (the sun is up)
//   spots               what is worth a dot on the radar, nearest first, the same objects every frame: { id, p, kind, name, level 1..5, state, r, icon, dist, seen, hp }
//                       state: rumour (somewhere inside r) open hot won lost fading     focus: { spot, title, line, step, steps, t, limit, stakes } or null     notes: [{ text, pay, at }]
//   call(kind)          make one happen now      calm()   end whatever is going on
//   register(kind)      new enemies, see foes.js in this folder. Or before this exists: (W.roamKinds ??= []).push(kind)
//   fill, lanes, amount for the crowd and the air traffic, read by src/life and src/folk      event 'roam' { kind: 'start' | 'stop' | 'spot' | 'won' | 'lost' | 'pay', spot }
// hours.js the light of the day, crimes.js what happens, director.js when and where, foes.js who.
import { clamp } from '../engine/math.js';
import { createSun } from '../render/light.js';
import { createHours, WEATHER, NAMED } from './hours.js';
import { createDirector } from './director.js';
const PAGE = 'beyond-roam-city', OWN = 'beyond-roam', DAY = 24*60, OFFER = [5, 28.75], LATE = OFFER[0] >= 21, WHOLE = OFFER[1]-OFFER[0] >= 23.75;                                   // the world's page (posts, cells, rig), this mode's own; a whole day takes DAY seconds at pace 1. OFFER: the hours a player may choose, past midnight counted on: [5, 28.75] all of them (28.75 and not 29, or the slider would jump from its end to its beginning), [21, 28.75] night only, [17.5, 31] evening to early morning. Time may pass unless it is night only
// how busy the streets are at an hour, before the player's own setting
const BUSY = [[0, .34], [3, .10], [5, .12], [7, .62], [8, 1], [9.5, .72], [12, 1], [14, .74], [16.5, .82], [18, 1], [20.5, .95], [22, .70], [24, .34]];
export async function createRoam(W) {
  const H = W.hero, hours = createHours(W), base = { hour: LATE ? 22.5 : NAMED.golden, flow: false, pace: 1, weather: 'clear', traffic: .7, crowd: .7, crime: .6, off: [], foesOff: [], p: null, yaw: 0, stats: { won: 0, lost: 0, bosses: [] } };
  let anyHour = false, own = { ...base, stats: { ...base.stats } }, sun = null, shown = own.hour, dirty = 0, sunk = 0, showed = '', night = null;
  const load = () => { try { const s = JSON.parse(localStorage.getItem(OWN)); if (s?.v === 1) return s; } catch {} return null; }, keep = () => { own.v = 1; try { localStorage.setItem(OWN, JSON.stringify(own)); } catch {} };
  const R = { ready: true, on: false, saved: !!load(), hours, own, hour: own.hour, clock: '18:21', sky: '', day: false, weather: own.weather, traffic: own.traffic, crowd: own.crowd, crime: own.crime, flow: false, pace: 1, fill: 1, lanes: 8, range: 90, spots: [], focus: null, notes: [], options: [], foes: [], kinds: [], stats: own.stats };
  Object.defineProperty(R, 'time', { get: () => R.hour });
  const D = R.director = createDirector(W, R);
  // ---- the panel
  const row = (id, name, line, kind, more) => { const o = { id, name, line, kind, value: null, ...more }; R.options.push(o); return o; };
  const rows = { time: row('time', 'Time of day', LATE ? 'From late evening to the small hours' : WHOLE ? 'From dawn to deep night' : 'From the golden evening to sunrise', 'slide', { min: OFFER[0], max: OFFER[1], step: .25 }), ...(LATE ? {} : { flow: row('flow', 'Time', WHOLE ? 'A whole day takes twenty-four minutes' : 'A night takes fourteen minutes, then it is evening again', 'pick', { values: [[false, 'Stands still'], [true, 'Passes']] }) }),
    weather: row('weather', 'Weather', '', 'pick', { values: Object.keys(WEATHER).map(k => [k, WEATHER[k].name[0].toUpperCase()+WEATHER[k].name.slice(1)]) }), traffic: row('traffic', 'Traffic', 'In the air, on the high roads and on wheels', 'slide', { min: 0, max: 1, step: .05 }),
    crowd: row('crowd', 'People', 'How many are out. The hour has its say too', 'slide', { min: 0, max: 1, step: .05 }), crime: row('crime', 'Trouble', 'How often something happens near you', 'slide', { min: 0, max: 1, step: .05 }), kinds: row('kinds', 'What happens', '', 'many', { values: D.list.map(k => [k.id, k.name]), value: [] }), foes: row('foes', 'Who is out there', 'With everything off, the Choir\'s blades still come', 'many', { values: [], value: [] }), call: row('call', 'Right now, near here', 'Something starts close by', 'call', { values: D.list.map(k => [k.id, k.name]) }) };
  const show = () => { R.clock = hours.clock(R.hour); R.sky = `${hours.name(R.hour)}, ${WEATHER[R.weather].name}`; rows.time.value = R.hour < OFFER[0] ? R.hour+24 : R.hour; if (rows.flow) rows.flow.value = R.flow; rows.weather.value = R.weather; rows.traffic.value = R.traffic; rows.crowd.value = R.crowd; rows.crime.value = R.crime; const v = rows.kinds.value; v.length = 0; for (const k of D.list) if (k.on) v.push(k.id); who(); };
  // kinds of enemies come in while the page loads, so their row is made again whenever there is one more
  let known = 0; const who = () => { const l = D.foes.list, a = rows.foes.values, v = rows.foes.value; known = l.length; a.length = v.length = 0; for (const k of l) { k.off = own.foesOff.includes(k.id); a.push([k.id, k.name]); if (!k.off) v.push(k.id); } };
  // the nearest hour that is on offer
  const offered = h => { const q = WHOLE || h <= OFFER[1]-24 || h >= OFFER[0] ? h : h-(OFFER[1]-24) < OFFER[0]-h ? OFFER[1]-24 : OFFER[0]; return anyHour ? h : q; };
  const put = { time: v => { const h = typeof v === 'string' && v in NAMED ? NAMED[v] : +v; if (v === 'pass') { put.flow(true); return; } if (Number.isFinite(h)) R.hour = own.hour = offered((h%24+24)%24); }, flow: v => { R.flow = own.flow = !!v && !!rows.flow; }, pace: v => { R.pace = own.pace = clamp(+v || 0, 0, 20); }, weather: v => { if (v in WEATHER) R.weather = own.weather = v; },
    traffic: v => { R.traffic = own.traffic = clamp(+v || 0); }, crowd: v => { R.crowd = own.crowd = clamp(+v || 0); }, crime: v => { R.crime = own.crime = clamp(+v || 0); D.pace(); },
    kinds: v => { for (const k of D.list) k.on = v.includes(k.id); own.off = D.list.filter(k => !k.on).map(k => k.id); }, foes: v => { if (Array.isArray(v)) own.foesOff = D.foes.list.filter(k => !v.includes(k.id)).map(k => k.id); else if (v?.id) own.foesOff = own.foesOff.filter(id => id !== v.id).concat(v.on ? [] : [v.id]); }, on: v => { v ? R.start() : R.stop(); } };
  R.set = (a, b) => { if (typeof a === 'string') put[a]?.(b); else for (const k in a) put[k]?.(a[k]); show(); dirty = 2; };
  // for tests and pictures: any hour, at once
  R.setHour = h => { anyHour = true; R.set('time', h); shown = R.hour; look(-1); }; R.setWeather = w => { R.set('weather', w); look(-1); };
  R.call = (id, o) => D.start(id, { called: true, ...o }); R.calm = () => D.clear(); R.register = k => D.foes.add(k);
  // ---- the light of the hour
  // ten times a second is enough for a light that changes slowly, twice when the hour stands still; every frame only while he turns it. real < 0: at once
  let skip = 0, last = -1, still = 0; const look = real => {
    if (real >= 0) { skip += real; still = shown === last ? still+real : 0; if (skip < (still > 20 ? .5 : .1) && Math.abs(shown-last) < .01) return; real = Math.max(real, skip); } last = shown; skip = 0; const d = hours.apply(shown, R.weather, real); R.day = d.sun > 0; if (d.k > 0) { if (!sun) { try { sun = W.light.sun = createSun(W); } catch (e) { console.warn('no shadows of the sun:', e.message); sun = { update() {}, refresh() {} }; } } if (real < 0) sun.refresh(); } if (real < 0 && W.city.sky) W.city.sky.hurry = true;
    const h = shown, w = hours.wx; let i = 0; while (i < BUSY.length-2 && BUSY[i+1][0] <= h) i++; const t = clamp((h-BUSY[i][0])/(BUSY[i+1][0]-BUSY[i][0])), b = BUSY[i][1]+(BUSY[i+1][1]-BUSY[i][1])*t; R.fill = Math.max(.01, Math.min(1, R.crowd*1.4*b*(1-.45*w.rain)));
    R.lanes = Math.round(R.traffic*8*(.45+.55*b)); const r = W.life?.roads; if (r) r.run = R.halt || R.traffic < .04 ? 0 : .55+.6*R.traffic; if (W.life?.trams) W.life.trams.run = R.traffic < .04 ? 0 : 1; };
  // stealth: by day no street is dark, only roofed places and lee sides are a little easier
  const lamp = W.city.lightAt; W.city.lightAt = p => { const l = lamp.call(W.city, p), k = R.on ? W.light.day.k : 0; return k > 0 ? Math.min(1, l*W.light.day.glow+k*(R.day ? .62 : .34)) : l; };
  // ---- in and out
  R.start = () => {
    if (R.on) return true; const S = W.story, s = load(); if (!left) left = { p: [H.p[0], H.p[1], H.p[2]], yaw: H.yaw, hp: H.hp, lumen: H.lumen, told: !!S?.on }; own = R.own = s ? { ...base, ...s, stats: { ...base.stats, ...s.stats } } : { ...base, off: [], foesOff: [], stats: { won: 0, lost: 0, bosses: [] } }; R.stats = own.stats; R.on = true; S?.use?.(PAGE); if (S?.X?.side) S.X.side.roam = true;
    for (const k in put) if (k !== 'on' && k !== 'foes' && k !== 'kinds' && own[k] !== undefined) put[k](own[k]); put.time(own.hour); for (const k of D.list) k.on = !own.off.includes(k.id); show(); shown = R.hour; look(-1);
    W.ai?.clearAll?.(); W.foes?.clear?.(); D.begin(); const at = own.p ?? W.city.spawn.p, yaw = own.p ? own.yaw : W.city.spawn.yaw; place(at, yaw); H.hp = H.maxHp; H.lumen = 100; if (W.skiff) W.skiff.lock = false; R.saved = true; keep(); W.emit('roam', { kind: 'start' }); return true; };
  const place = (p, yaw) => { const g = W.city.solid.ground(p[0], p[1]+1.2, p[2], 60); if (W.story?.X?.run?.place) W.story.X.run.place([p[0], g ? g.p[1] : p[1], p[2], yaw]); else { H.p[0] = p[0]; H.p[1] = g ? g.p[1] : p[1]; H.p[2] = p[2]; H.yaw = yaw; } };
  R.stop = () => { if (!R.on) return; stay(); keep(); D.end(); if (W.story?.X?.side) W.story.X.side.roam = false; R.on = false; R.day = false; R.spots.length = 0; R.focus = null; hours.restore(); if (W.life?.roads) W.life.roads.run = 1; if (W.life?.trams) W.life.trams.run = 1; W.story?.use?.(); W.ai?.clearAll?.(); W.foes?.clear?.(); if (left) { place(left.p, left.yaw); H.hp = left.hp > 0 ? left.hp : H.maxHp; H.lumen = left.lumen; } W.emit('roam', { kind: 'stop' }); };
  // the night he left for this goes on when the title sends him back to it: he stands where he stood, and a mission starts again at its last checkpoint
  let left = null; W.on('start', () => { if (!R.on) left = null; }); W.on('resume', () => { if (R.on || !left) return; const told = left.told; left = null; if (told && !W.story.on) W.story.begin(); });
  const stay = () => { if (H.grounded && H.hp > 0 && H.floor?.kind !== 'water') { own.p = [H.p[0], H.p[1], H.p[2]]; own.yaw = H.yaw; } own.hour = R.hour; };
  W.on('died', () => { if (R.on) D.fell(); });
  // ---- every frame. real: seconds of real time, because the panel lets the game nearly stand still while he turns the hour
  R.update = (dt, real = dt) => {
    if (!R.on) return; if (W.state === 'pause') return; if (R.flow && dt) { R.hour += dt*R.pace*24/DAY; if (R.hour >= 24) R.hour -= 24; if (!WHOLE && !anyHour && R.hour > OFFER[1]-24 && R.hour < OFFER[0]) shown = R.hour = OFFER[0]; }
    let d = R.hour-shown; if (d > 12) d -= 24; else if (d < -12) d += 24; if (Math.abs(d) < .02 || R.flow && Math.abs(d) < .1) shown = R.hour; else { shown += d*Math.min(1, real*5)+Math.sign(d)*Math.min(Math.abs(d), real*.4); if (shown >= 24) shown -= 24; else if (shown < 0) shown += 24; } look(real); if (sun && W.light.day.k > 0) sun.update();
    const m = Math.floor(R.hour*60); if (m !== sunk || showed !== R.weather) { sunk = m; showed = R.weather; R.clock = hours.clock(R.hour); R.sky = `${hours.name(R.hour)}, ${WEATHER[R.weather].name}`; if (R.flow) rows.time.value = R.hour < OFFER[0] ? R.hour+24 : R.hour; }
    if (known !== D.foes.list.length) who(); if (dirty > 0 && (dirty -= real) <= 0) keep(); if (!dt) return;
    // the sun fills the suit slowly: enough to fly by day, when the lamps give little to see by
    if (R.day && H.lumen < 70 && H.hp > 0 && !H.act) { if ((night ??= [0, 0, 0]) && W.frame%20 === 0) { const s = W.light.moonDir; night[0] = H.p[0]+s[0]*160; night[1] = H.p[1]+1.6+s[1]*160; night[2] = H.p[2]+s[2]*160; R.warm = W.light.clear?.([H.p[0], H.p[1]+1.6, H.p[2]], night) ?? true; } if (R.warm) H.lumen = Math.min(70, H.lumen+dt*2.2*hours.wx.sun); }
    if (W.frame%3600 === 0) { stay(); keep(); } D.update(dt); };
  R.draw = (vp, r, t) => { if (R.on) D.draw?.(vp, r, t); }; R.glow = (vp, r, t) => { if (R.on) D.glow?.(vp, r, t); };
  if (globalThis.location && /[?&]roam\b/.test(location.search)) W.on('start', () => R.start());
  show(); return R;
}
