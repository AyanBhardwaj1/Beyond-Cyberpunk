// The Count of Nine (mission 2). They count in the dark, and on nine the lamp on the well looks at the whole court. For eight beats he can walk past their noses; on nine he has to be behind something.
// Taught from the roof, where the light does not reach. Turned against him: every voice he takes out of the count makes it one shorter.
//   const nine = countOfNine(M, { gang, bpm })     the lamp, the sheets on their lines, and the rule. Call it in every stage that needs it: it goes on where it was
//     nine.n      how long the count is now (9, one less for each of the gang that lies down, never less than 5)      nine.k   how far it has got      nine.wait   beats until the light
//     nine.lit(p)     would the lamp see somebody there      nine.stop()   the count is broken: the lamp goes out      nine.caught   it has seen him
//   events: 'nine' { seen, late }    every time the lamp has looked      'count' { p, k, n, light }   every beat of the count, for the sound
const LAMP = [-111, 7.8, 36], EYE = [-111, 10.45, 36], TOP = 13, FAR = 36, HALF = 1.35, LOW = .35, HIGH = 2.55, COLD = [.5, 1.5, 1.75], WARM = [3, 1.5, .5], HALO = [3.4, 3.1, 2.3], CORE = [5, 4.6, 3.6], STANDING = [.4, 1, 1.6], DUCKED = [.25, .6, .95], Q3 = [0, 0, 0];
// the tenants' washing: across the light, near enough to each other for eight beats
const SHEETS = [[100, 5], [60, 8.5], [135, 9], [97, 10.2], [126, 13.5], [160, 8.3], [-95, 5.2], [-60, 9], [-120, 10], [10, 4.6], [180, 5.6], [38, 10.5]].map(([deg, d]) => { const a = deg*Math.PI/180; return { a, x: EYE[0]+Math.sin(a)*d, z: EYE[2]+Math.cos(a)*d, nx: Math.sin(a), nz: Math.cos(a), y: 7, w: 0, v: 0, it: null }; });
const thin = b => b.kind === 'post' || b.kind === 'rail', hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
// a tripod on the well, a drum with a slit all round, and nine marks that fill up
const STAND = B => { B.mat('iron'); for (let i = 0; i < 3; i++) { const a = i*2.094+.5; B.bar([Math.sin(a)*.95, 0, Math.cos(a)*.95], [Math.sin(a)*.12, 2.2, Math.cos(a)*.12], .035); } B.box(0, 2.24, 0, .22, .04, .22, { cut: .3 }); B.mat('dark').box(0, 2.42, 0, .30, .10, .30, { cut: .35 }); B.box(0, 2.92, 0, .40, .05, .40, { cut: .35 }); B.mat('steel').bar([0, 2.95, 0], [0, 3.12, 0], .05); B.mat('pulse').box(0, 2.67, 0, .23, .15, .23, { cut: .35 }); };
// a line between two poles, and the bed sheet on it with a sag, four pegs and a darned corner
const LINE = B => { B.mat('iron').bar([-HALF-.55, HIGH+.06, 0], [HALF+.55, HIGH+.06, 0], .012); for (const x of [-1, 1]) B.bar([x*(HALF+.55), 0, 0], [x*(HALF+.55), HIGH+.12, 0], .03); };
const SHEET = tone => B => { B.mat(tone); const m = (HIGH-LOW)/2; for (let i = 0; i < 9; i++) { const x = -HALF+.15+i*.3, z = .03*Math.sin(i*1.7); B.box(x, -m-.05+.02*Math.sin(i*.8), z, .155, m, .010, { cut: 0 }); } B.mat('wood'); for (const x of [-1.05, -.35, .4, 1.1]) B.box(x, 0, 0, .02, .06, .02, { cut: 0 }); B.mat('coral').box(HALF-.32, -m*2+.3, .035, .12, .10, .006, { cut: 0 }); };
const ring = (W, name, p, gain = 1, rate = 1, ref = 14) => { const m = W.sound?.on && W.sound.mix; try { m?.shot?.(name, { p: [...p], gain, rate, ref, wet: .4 }); } catch {} };
let ML = null, MS = null, MC = null;

export function countOfNine(M, { gang = [], bpm = 84 } = {}) {
  const { W, H } = M, solid = W.city.solid; let C = M.get('nine');
  if (!C) { C = M.set('nine', { n: 9, k: 0, flare: 0, stay: 0, broken: false }); build(); M.last(() => { C.gone = true; const l = W.world?.guests, i = l?.indexOf(C.guest) ?? -1; if (i >= 0) l.splice(i, 1); }); }
  C.caught = C.late = C.hold = false; C.check = -1; C.lit = seen; C.wait = C.n-C.k;
  C.stop = () => { if (C.broken) return; C.broken = true; C.wait = 99; W.beat.hold = 0; W.fx?.spark?.('burst', EYE, [0, 1, 0]); W.light.flash({ p: [...EYE], color: [1, .62, .25], r: 18, power: 26, life: .9 }); };
  M.undo(() => { W.beat.hold = 0; }); M.on('beat', beat); M.guard(step); return C;

  function build() {
    const K = W.world?.K, lines = []; for (const s of SHEETS) { const g = solid.ground(s.x, 9.2, s.z, 4); s.y = g ? g.p[1] : 7; s.w = s.v = 0; s.it = null; }
    if (K?.mesh && W.G) { ML ??= K.mesh(LINE); MS ??= K.mesh(STAND); MC ??= [K.mesh(SHEET('cream')), K.mesh(SHEET('stone')), K.mesh(SHEET('cloth'))]; C.stand = K.item(MS, LAMP, .3, { reach: 160, power: .2 }); SHEETS.forEach((s, i) => { lines.push(K.item(ML, [s.x, s.y, s.z], s.a, { reach: 90 })); s.it = K.item(MC[i%3], [s.x, s.y+HIGH+.05, s.z], s.a, { reach: 140 }); }); }
    C.guest = {
      draw(vp, K) { if (C.stand) { C.stand.mood = C.broken ? 1 : 0; C.stand.power = C.broken ? .1 : C.flare > .02 ? 1+C.flare*3 : .12+.5*(C.k/C.n)**2+.35*Math.exp(-5*W.beat.phase); K.solid(vp, C.stand); } for (let i = 0; i < lines.length; i++) K.solid(vp, lines[i]); for (let i = 0; i < SHEETS.length; i++) { const s = SHEETS[i]; if (s.it) { tilt(K, s); K.solid(vp, s.it); } } },
      // the marks: one more at every beat, in a ring round the drum
      glow(K) { if (C.broken) return; for (let i = 0; i < C.n; i++) { const a = i/C.n*6.283, on = i < C.k || C.flare > .1; K.spot(EYE[0]+Math.sin(a)*.46, EYE[1]-.03, EYE[2]+Math.cos(a)*.46, on ? .34 : .13, i >= C.n-2 ? WARM : COLD, on ? 1 : .4); } if (C.flare > .02) { K.spot(EYE[0], EYE[1], EYE[2], 7, HALO, C.flare*.8); K.spot(EYE[0], EYE[1], EYE[2], 1.6, CORE, C.flare); } },
    }; W.world?.guests?.push(C.guest);
  }
  // between the lamp and a point: a sheet
  function behind(p) { for (const s of SHEETS) { const a = (EYE[0]-s.x)*s.nx+(EYE[2]-s.z)*s.nz, b = (p[0]-s.x)*s.nx+(p[2]-s.z)*s.nz; if (a*b > 0) continue; const k = a/(a-b), x = EYE[0]+(p[0]-EYE[0])*k-s.x, y = EYE[1]+(p[1]-EYE[1])*k-s.y, z = EYE[2]+(p[2]-EYE[2])*k-s.z; if (Math.abs(x*s.nz-z*s.nx) < HALF+.08 && y > LOW-.1 && y < HIGH) return true; } return false; }
  // would it see somebody who stands there: two of three points on him in the light
  function seen(p, low = false) { if (p[1] > TOP || hyp(p[0]-EYE[0], p[2]-EYE[2]) > FAR) return false; let n = 0; const q = Q3; q[0] = p[0]; q[2] = p[2]; for (const h of low ? DUCKED : STANDING) { q[1] = p[1]+h; if (solid.clear(EYE, q, thin) && !behind(q)) n++; } return n >= 2; }
  function beat() {
    if (C.broken) return; C.n = Math.max(5, 9-gang.filter(a => a.dead || a.gone).length);
    if (C.hold) { C.hold = false; C.check = .02; C.late = true; return; }      // it held the light for one beat more, because something was there
    C.k++; C.wait = C.n-C.k; const p = EYE; if (C.k < C.n) { if (C.wait < 3) W.fx?.wave?.(p, 5+4*(3-C.wait), 20, [.25, .8, .95], { width: .4 }); ring(W, C.wait < 3 ? 'iron1' : 'tick', p, C.wait < 3 ? .34 : .5, C.wait < 3 ? 1.9-.2*C.wait : .62, 20); W.emit('count', { p, k: C.k, n: C.n }); return; }
    C.k = 0; C.wait = C.n; C.flare = 1; C.stay = 60/(W.beat.bpm || bpm)*.62; C.check = .14; C.late = false; W.light.flash({ p: [p[0], p[1]+.2, p[2]], color: [1, .93, .75], r: 34, power: 75, life: .62 }); W.fx?.wave?.(p, 34, 60, [1.6, 1.5, 1.1], { width: 1.2 }); try { if (W.sound?.on) W.sound.mix?.shot?.('lamp', { p, gain: .9 }); } catch {} W.emit('count', { p, k: C.n, n: C.n, light: true });
  }
  function step(dt) {
    if (!C.broken) W.beat.hold = bpm; if (C.stay > 0) C.stay -= dt; else if (!C.hold) C.flare = Math.max(0, C.flare-dt*4);
    if (C.check > 0 && (C.check -= dt) <= 0) {
      const s = !C.caught && !C.broken && H.hp > 0 && seen(H.p, H.crouch); if (s && !C.late) { C.hold = true; C.flare = 1; for (const a of gang) if (!a.dead && !a.gone && a.mode !== 'fight') W.ai.brain.look(a, [H.p[0], H.p[1]+1.2, H.p[2]], 1); }
      W.emit('nine', { seen: s, late: C.late }); if (s && C.late) { C.caught = true; const l = gang.filter(a => !a.dead && !a.gone); if (l.length) M.fight(l); }
    }
    // for the other eight beats they hear him and feel him, but they do not see
    if (!C.caught && !C.broken) for (let i = 0; i < gang.length; i++) { const a = gang[i]; if (a.dead || a.gone || a.mode === 'fight' || !a.n) continue; const d = M.dist(a.p, H.p); if (d > 1.7) a.n.sus = Math.min(a.n.sus, d > 5 ? .12 : .24); }
    // whoever goes through a sheet leaves it swinging
    for (let i = 0; i < SHEETS.length; i++) { const s = SHEETS[i], x = H.p[0]-s.x, z = H.p[2]-s.z, n = x*s.nx+z*s.nz, u = x*s.nz-z*s.nx; if (Math.abs(n) < .5 && Math.abs(u) < HALF+.3 && Math.abs(H.p[1]-s.y) < 2.4) s.v += (H.v[0]*s.nx+H.v[2]*s.nz)*dt*3; s.v += (-s.w*14-s.v*1.5)*dt+Math.sin(W.time*1.3+s.x)*.05*dt; s.w = clamp(s.w+s.v*dt, -.7, .7); }
  }
}
// the sheet hangs from its line and swings round it
function tilt(K, s) { K.move(s.it, 0, 1, 0, 0, 0, 0, 0, -s.w); }
