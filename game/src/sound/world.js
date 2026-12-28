// The city around the listener: rain, wind, traffic, canals, signs that buzz as you pass, and something far off now and then.
// Loops run all the time at zero and are steered a few times a second; nothing here is created per frame.
import { clamp, damp, smooth, rng } from '../engine/math.js';
const BIRDS = ['bird0', 'bird1', 'bird2', 'gull'];
export function createWorld(W, M, K) {
  const { ctx, bus } = M, r = rng(911), Z = { cover: 0, open: 1, near: 20, height: 0, speed: 0, dark: 0, water: 0, rain: .6, gust: .5, tunnel: 0, street: 1, roof: 0, day: 0 };
  Z.outs = {}; const layer = (name, ...fx) => { const g = M.gain(0); Z.outs[name+(Z.outs[name] ? Object.keys(Z.outs).length : '')] = g; let n = M.loop(name); for (const f of fx) { n.connect(f); n = f; } n.connect(g); g.connect(bus.world); return M.knob(g.gain, 0); };
  // ---- rain, in four places: over there, right here, on the roof above, on the shell of the helmet
  const farF = M.filt('lowpass', 7000, .5), farK = M.knob(farF.frequency), rain = { far: layer('rainFar', farF), near: layer('rainNear'), roof: layer('rainRoof'), shell: layer('rainShell') };
  // ---- wind: one body of moving air, a thin whistle on top of it, and the fins singing in the key of the music
  const wf = M.filt('bandpass', 300, .55), wk = M.knob(wf.frequency), wind = layer('air', wf), hf = M.filt('bandpass', 1400, 9), hk = M.knob(hf.frequency), whistle = layer('air', hf), low = layer('air', M.filt('lowpass', 150, .7)), howl = layer('air', M.filt('bandpass', 196, 26)), howl2 = layer('air', M.filt('bandpass', 311, 30));
  const finBus = M.gain(0), finK = M.knob(finBus.gain, 0), trem = M.gain(1), tremO = M.keep(ctx.createOscillator()), tremD = M.gain(.4), tremK = M.knob(tremO.frequency, 9), finPan = M.keep(ctx.createStereoPanner()), finPK = M.knob(finPan.pan, 0); tremO.type = 'triangle'; tremO.connect(tremD); tremD.connect(trem.gain); tremO.start(); M.chain(trem, finBus, finPan, bus.world);
  const finAir = M.loop('air', null, 1.07), fins = [0, 1, 2].map(i => { const a = M.filt('bandpass', 300, 38), g = M.gain(0); finAir.connect(a); a.connect(g); g.connect(trem); return { f: M.knob(a.frequency), g: M.knob(g.gain, 0) }; }), finWet = M.gain(.3); finPan.connect(finWet); finWet.connect(bus.wet);
  // ---- the city itself
  const trafF = M.filt('lowpass', 900, .5), trafK = M.knob(trafF.frequency), traffic = layer('traffic', trafF), waterPan = M.keep(ctx.createStereoPanner()), waterPK = M.knob(waterPan.pan, 0), water = layer('water', waterPan), waterAt = [0, 0, 0]; let waterD = 99, wd = 99;
  // ---- signs: five small speakers that move to whichever tubes are nearest
  const seats = ['neon', 'neon', 'neon', 'lamp', 'lamp'].map(kind => { const s = M.loop(kind), f = M.filt('lowpass', 6000, .5), g = M.gain(0), p = M.keep(ctx.createStereoPanner()), w = M.gain(.22); M.chain(s, f, g, p, bus.world); p.connect(w); w.connect(bus.wet); return { kind, lamp: null, hold: 0, rate: M.knob(s.playbackRate, 1), f: M.knob(f.frequency), g: M.knob(g.gain, 0), pan: M.knob(p.pan, 0), d: 0, hush: 0 }; });
  const best = [], far2 = []; let earP = null; const consider = l => { if (!(l.power > .03) || l.kind === 'window') return; const x = l.p[0]-earP[0], y = l.p[1]-earP[1], z = l.p[2]-earP[2], d2 = x*x+y*y+z*z; if (d2 > 420) return; far2[l.id] = d2; let i = best.length; while (i > 0 && far2[best[i-1].id] > d2) i--; best.splice(i, 0, l); if (best.length > 6) best.length = 6; };
  const signs = dt => {
    const E = M.ear; earP = E.p; best.length = 0; const tubes = 1-.9*(1-(W.light?.day?.glow ?? 1));      // by day the tubes are off
    W.city.eachLamp?.(earP, 20, consider);
    for (const s of seats) { s.hold = Math.max(0, s.hold-dt); if (s.lamp && !best.includes(s.lamp)) { s.g.to(0, .06); s.lamp = null; s.hold = .3; } }
    for (const l of best) { if (seats.some(s => s.lamp === l)) continue; const kind = l.kind === 'sign' ? 'neon' : 'lamp', s = seats.find(s => !s.lamp && s.hold <= 0 && s.kind === kind); if (s) { s.lamp = l; s.d = Math.sqrt(far2[l.id]); s.fresh = true; } }
    for (const s of seats) { const l = s.lamp; if (!l) continue; const q = M.spot(l.p, 1.5), pw = clamp(l.power), d = q[3], v = clamp((s.d-d)/dt, -60, 60); s.d = d; const own = .94+((l.id*37) % 13)*.011, bend = (1+v/340*1.6)*(.55+.45*pw); s.rate.to(own*bend, s.fresh ? .001 : .05); s.pan.to(q[0], s.fresh ? .001 : .05); s.f.to(q[2]*.45, .05); s.g.to(tubes*pw*pw*q[1]**1.35*(s.kind === 'neon' ? 1.9 : 1.2)*(1-smooth(12, 20, d)), .05); s.fresh = false; }
  };
  // ---- what is around us. One short ray per call, taken in turn
  const dirs = [[0, 1, 0]]; for (let i = 0; i < 6; i++) dirs.push([Math.sin(i*Math.PI/3), 0, Math.cos(i*Math.PI/3)]); const seen = [60, 30, 30, 30, 30, 30, 30], o = [0, 0, 0]; let turn = 0;
  const onBox = b => { if (b.kind !== 'water') return; const dx = earP[0]-b.c[0], dz = earP[2]-b.c[2], lx = clamp(dx*b.cos-dz*b.sin, -b.h[0], b.h[0]), lz = clamp(dx*b.sin+dz*b.cos, -b.h[2], b.h[2]), x = b.c[0]+lx*b.cos+lz*b.sin, z = b.c[2]-lx*b.sin+lz*b.cos, y = b.c[1]+b.h[1], d = Math.hypot(x-earP[0], y-earP[1], z-earP[2]); if (d < wd) { wd = d; waterAt[0] = x; waterAt[1] = y; waterAt[2] = z; } };
  const look = () => { const S = W.city.solid, E = M.ear; if (!S) return; if (turn === 7) { earP = E.p; wd = 60; S.near(E.p[0], E.p[2], 26, onBox); waterD = wd; } else { o[0] = E.p[0]; o[1] = E.p[1]+.2; o[2] = E.p[2]; const max = turn ? 45 : 60, h = S.ray(o, dirs[turn], max); seen[turn] = h ? h.t : max; } turn = (turn+1) % 8; };
  let tLook = 0, tSign = 0, tMix = 0, nextFar = 9, nextBird = 2, birds = 0, bird = 0, tune = 1, gustT = 0, gustTo = .5, was = -1;
  Z.update = (dt, G) => {
    const E = M.ear, H = W.hero; if ((tLook -= dt) <= 0) { tLook = .04; look(); } if ((tSign -= dt) <= 0) { signs(.08-tSign); tSign = .08; }
    if ((tMix -= dt) > 0) return; const step = .06; tMix = step; let side = 0, close = 0; for (let i = 1; i < 7; i++) { side += seen[i]; if (seen[i] < 9) close++; } side /= 6;
    Z.cover = damp(Z.cover, seen[0] < 34 ? 1 : 0, 6, step); Z.near = damp(Z.near, side, 4, step); Z.height = E.p[1]; Z.speed = damp(Z.speed, G.speed, 14, step); const tun = clamp(Z.cover*smooth(12, 5, seen[0])*(close/4)); Z.tunnel = damp(Z.tunnel, tun, 4, step); const high = smooth(24, 38, side)*(1-Z.cover); Z.roof = damp(Z.roof, high, 3, step); Z.street = clamp(1-Z.tunnel-Z.roof);
    M.rooms.tunnel.to(Z.tunnel*.9, .15); M.rooms.roof.to(Z.roof*.8, .15); M.rooms.street.to(Z.street*.8, .15);
    Z.dark = damp(Z.dark, G.dark, 2.5, step); if ((gustT -= step) < 0) { gustT = 1.5+r()*4; gustTo = r()*r()*1.2+.25; } Z.gust = damp(Z.gust, gustTo, .7, step);
    const f = W.fx?.rain, wet = clamp(typeof f === 'number' ? f : typeof f?.amount === 'number' ? f.amount : W.fx?.wet ?? .6); Z.rain = damp(Z.rain, wet*(.82+.18*Z.gust), 1.2, step); const R = Z.rain, sp = Z.speed, cov = Z.cover, on = G.world, hi = clamp(E.p[1]/110); const day = Z.day = damp(Z.day, clamp(W.light?.day?.k ?? 0), .8, step);
    rain.far.to(on*R*(.62-.26*cov+.12*hi)*(1+.2*Z.dark), .18); farK.to(cov > .5 ? 2300 : 7600-1800*Z.tunnel, .2); rain.near.to(on*R*.34*(1-cov*.93)*(1-smooth(12, 36, sp)*.6), .15); rain.roof.to(on*R*.52*cov*(1-.5*Z.tunnel), .15); rain.shell.to(on*R*smooth(5, 34, sp)*.6*(1-cov), .1);
    const w = clamp(hi*.30*Z.gust*(1-cov*.7)+Math.pow(sp/42, 1.55), 0, 1.3); const br = clamp(W.hero?.brush ?? 0); wind.to(on*(w*2.0+br*(.25+.55*clamp(sp/42))), br > .05 ? .05 : .09); wk.to(230+hi*160+sp*24+Z.gust*90+br*(500+sp*14), .1);      // brush: a wall close by at speed throws his own wind back at him, brighter
    low.to(on*(.10*(1-.5*day)+hi*.35*Z.gust+Math.pow(sp/48, 2)*.8), .12); whistle.to(on*smooth(26, 62, sp)*.42*(.6+.4*Z.gust), .1); hk.to(850+sp*24+Z.gust*140, .14);
    // six fins, one chord: root, fifth and ninth of the moment, the upper ones waking as he dives
    const gl = H?.gliding || H?.state === 'glide' ? 1 : 0, dive = clamp(-(H?.v?.[1] ?? 0)/26), k = gl*smooth(9, 30, sp); finK.to(on*k*(.78+.14*dive)*13, gl ? .16 : .05); tremK.to(6+sp*.42, .1); finPK.to(clamp((W.cam.roll ?? 0)*1.2, -.6, .6), .15); if (gl || was) [K.near(50), K.near(57), K.near(65)].forEach((m, i) => { fins[i].f.to(K.hz(m), .25); fins[i].g.to([.9-.35*dive, .5+.25*dive, .12+.55*dive][i], .2); }); was = gl;
    { const top = smooth(55, 150, E.p[1]); const calm = 1-.65*day; howl.to(on*top*(1.6+2.6*Z.gust)*(1-cov)*calm, .5); howl2.to(on*top*(.5+2.4*Z.gust*Z.gust)*(1-cov)*calm, .7); traffic.to(on*(.30+.34*Z.roof+.1*hi)*(1+.8*day)*(1-.45*cov)*(1-.35*Z.dark)*(1-.72*top), .3); } trafK.to(700+700*Z.roof-350*cov+900*day*(1-.6*cov), .3); { const q = waterD < 40 ? M.spot(waterAt, 4) : null; water.to(q ? on*.95*q[1]*(1-smooth(22, 38, waterD)) : 0, .25); if (q) waterPK.to(q[0]*.7, .2); }
    // by day: birds. One sits somewhere above and calls a few times from there, then another one elsewhere; most at dawn, none in heavy rain, in a tunnel or in a fight
    if (day > .12 && on > .5 && G.fight < .3 && W.state === 'play' && Z.tunnel < .5 && R < .5 && (nextBird -= step) < 0) sing(day, R);
    if (day > .3 && on > .5 && sp > 17 && R < .4 && Z.near < 30 && Z.tunnel < .4 && E.p[1] > 9 && r() < .02 && M.gate('flock', 24)) { const f = E.fwd; perch[0] = E.p[0]+f[0]*9; perch[1] = E.p[1]+1; perch[2] = E.p[2]+f[2]*9; birds = 0; nextBird = 3; Z.last = 'flock'; M.shot('flock', { p: perch, ref: 13, gain: .55, rate: .94+.12*r(), bus: 'world', wet: .35 }); }      // he sweeps past a ledge and they all go up
    // now and then: a tram two streets over, a cracked bell, a barge
    if (on > .5 && G.fight < .1 && W.state === 'play' && (nextFar -= step) < 0) { nextFar = 24+r()*38; far(r()); }
  };
  const perch = [0, 0, 0], sing = (day, R) => {
    const E = M.ear, h = W.light.day.hour ?? 13, early = smooth(4.8, 6, h)*(1-smooth(8, 10, h)); if (birds <= 0) { const a = r()*6.28, d = 9+r()*17; perch[0] = E.p[0]+Math.sin(a)*d; perch[1] = E.p[1]+3+r()*9; perch[2] = E.p[2]+Math.cos(a)*d; bird = waterD < 45 && r() < .34 || E.p[1] > 60 ? 3 : r() < .52 ? 0 : r() < .6 ? 1 : 2; birds = bird === 3 ? 1 : 1+(r()*4 | 0); tune = .92+r()*.18; }
    const g = (.5+.5*day)*(1-1.5*R)*(bird === 3 ? .30 : .26+.10*early); if (Math.hypot(perch[0]-E.p[0], perch[2]-E.p[2]) < 45) M.shot(BIRDS[bird], { p: perch, ref: bird === 3 ? 26 : 13, gain: g*(.75+.4*r()), rate: tune*(.985+.03*r()), bus: 'world', wet: .55 }); Z.last = BIRDS[bird]; birds--; nextBird = birds > 0 ? 1.3+r()*1.6 : (1.6+r()*6)*(1-.55*early);
  };
  const far = u => { const a = r()*6.28, E = M.ear, at = [E.p[0]+Math.sin(a)*90, 20, E.p[2]+Math.cos(a)*90]; Z.last = u < .42 ? 'tram' : u < .78 ? 'bell' : 'horn'; if (Z.last === 'tram') M.shot('tram', { gain: .16, pan: Math.sin(a)*.5, bus: 'world', wet: .5, rate: .92+r()*.16 }); else if (Z.last === 'bell') { const f = K.hz(K.near(62))/294, n = 1+(r()*3 | 0); for (let i = 0; i < n; i++) M.shot('bell', { p: at, ref: 40, gain: .17*(1-.15*i), at: ctx.currentTime+i*2.35+r()*.05, bus: 'world', wet: 1.1, lp: 2600, rate: f }); } else M.shot('horn', { p: at, ref: 40, gain: .13, bus: 'world', wet: 1, lp: 700, rate: K.hz(K.rootMidi(2))/98 > 1.45 ? K.hz(K.rootMidi(1))/98 : K.hz(K.rootMidi(2))/98 }); };
  Z.far = far; return Z;
}
