// Line 1. A tram of four cars that runs on the light of the street under it, and cannot be stopped from inside.
// He rides on its roof. Where it is dark the train goes slack and the pin of the last car can be drawn; where it is lit the pin holds.
//   const L = line1(M, { cars, s, v, lead })   the train, made once and found again by the next stage. cars: how many are still coupled
//   L.on() -> 0..3 or -1      the car he is on (or just above)          L.pin() -> [x, y, z]   the last coupling
//   L.slack                   0 tight .. 1 the pin is loose            yield* L.pull()         waits until the last pin is out
//   L.count(bpm)              the count sets the speed                  L.mark                  a point that travels with the train, for a goal
//   L.take()                  the box takes the light of the whole line, through him     yield* L.empty(late)   until he has thrown all of it away
//   yield* L.roll()           the last car rolls out and stops a hand's width from the car he let go
// Everything is measured in metres along the line (W.life.trams.line), s is the middle of the front car.
import { clamp, damp, smooth } from '../../engine/math.js';
const CAR = 7.9, ROOF = -1.97, NEAR = 34, AMBER = [2.6, 1.15, .28], COLD = [.25, 1.5, 1.9], GOOD = 235, PACE = { 96: 12.5, 108: 14.5, 132: 17 };
const mod = (a, n) => ((a%n)+n)%n;

//   { back: true }            the same train after the night, with its driver: it has light to give, no box and no count. L.want is the speed asked for; it waits when he is not on it
const ring = (W, name, p, gain = 1, rate = 1, ref = 14) => { const m = W.sound?.on && W.sound.mix; try { m?.shot?.(name, { p: [...p], gain, rate, ref, wet: .4 }); } catch {} };
export function line1(M, { cars = 4, s = null, v = 12, bpm = 96, ahead = null, back = false } = {}) {
  const { W, H, X } = M, T = W.life.trams, line = T.line, len = line.len, P = line.make();
  let L = M.get('line'); const old = !!L?.t.live; if (!old) { L = M.set('line', build()); M.last(() => { L.hold.gone = true; const i = W.city.holds.indexOf(L.hold); if (i >= 0) W.city.holds.splice(i, 1); T.dismiss(L.t); T.shut = false; if (!L.back) W.beat.hold = 0; L.box?.remove(); }); }
  // the ordinary trams leave the line when nobody looks. If the train is wanted at once they are gone at once
  L.kept = old && M.fresh; if (s === null && !L.kept) { T.shut = true; let best = -1; for (let q = 0; q < len; q += 20) { let far = 200; for (const t of T.list) if (!t.own) far = Math.min(far, Math.abs(mod(t.s-q+len/2, len)-len/2)); const p = L.at(q), v = Math.min(far, 90)+(W.ai.civs.hidden(p) ? 60 : 0)+Math.min(90, M.dist(p, H.p))*.5; if (v > best) { best = v; s = q; } } } else if (T.list.some(t => !t.own)) T.shutNow();
  if (!L.kept) { Object.assign(L, { s, v, n: cars, bpm, E: 1, held: 0, jolt: 0, spin: 0, swing: 0, taken: 0, flow: 0, rolling: null, ended: false, over: false, home: true, quiet: false, fed: false, slow: 1, slack: 0, off: 0, been: false }); L.free.fill(null); for (let k = cars; k < 4; k++) L.t.cars[k].off = true; for (let k = 0; k < 4; k++) if (k < cars) L.t.cars[k].off = false; }
  if (!L.kept && ahead !== null) { L.free[1] = { s: s+ahead, v: 0, a: 1, lit: .3 }; L.t.cars[1].off = false; }
  if (back) { L.back = true; L.want = v; L.box ??= { p: [0, 0, 0], yaw: 0, seams: 0, gone: false, remove() {} }; } else if (!L.box || L.box.gone) L.box = X.things.make('relay', [0, -50, 0], { scale: .8 });
  write(0); M.guard(dt => step(dt)); M.on('beat', () => { L.pulse = 1; }); M.on('burst', e => { const k = L.n-1; if (k > 0 && L.on() >= 0 && M.dist(e.p, L.pin()) < 5) { L.held = 2.6; L.E = Math.min(L.E, .08); L.jolt = 1; W.fx?.spark?.('burst', L.pin(), [0, 1, 0]); } }); if (!back) M.undo(() => { W.beat.hold = 0; });
  return L;

  function build() {
    // the lamps along the line, with the metre at which the train passes them, in order
    const near = [], pts = []; for (let q = 0; q < len; q += 3) { line.at(q, P); pts.push([P.x, P.z, q]); }
    for (const l of W.city.lamps) { let b = NEAR*NEAR, at = -1; for (const q of pts) { const x = q[0]-l.p[0], z = q[1]-l.p[2], d = x*x+z*z; if (d < b) { b = d; at = q[2]; } } if (at >= 0) near.push({ l, s: at }); } near.sort((a, b) => a.s-b.s);
    // how fast it may go: never faster than the bend allows, and it has to have slowed down before it
    const m = Math.ceil(len), top = new Float32Array(m); for (let i = 0; i < m; i++) { line.at(i, P); top[i] = Math.min(24, Math.sqrt(6.5/Math.max(1e-4, Math.abs(P.bend)))); } for (let r = 0; r < 2; r++) for (let i = m-1; i >= 0; i--) top[i] = Math.min(top[i], Math.sqrt(top[(i+1)%m]**2+2*3.5));
    const t = T.hire({ cars: 4, say: back ? 'LINE 1  WAITING' : 'NOT STOPPING' }), Q = { t, near, pts, top, len, free: [null, null, null, null], mark: [0, 0, 0], pulse: 0, lit: 1, litT: 0, drains: 0, a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0], d: [0, 0, 0], e: [0, 0, 0], wind: [0, 0] };
    Q.car = k => t.cars[k]; Q.hold = { p: [0, -99, 0], r: .6, gone: false }; (W.city.holds ??= []).push(Q.hold);      // his line holds on the last car: thrown from below or beside, the tram tows him
    // a point on the roof of a car: across, along
    Q.roof = (k, x = 0, z = 0, up = 0, o = [0, 0, 0]) => { const c = t.cars[k], sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); o[0] = c.x+x*cs+z*sn; o[1] = (c.at ?? c.y)+ROOF+up; o[2] = c.z-x*sn+z*cs; return o; };
    Q.at = (q, up = 0, o = [0, 0, 0]) => { line.at(q, P); o[0] = P.x; o[1] = P.y+ROOF+up; o[2] = P.z; return o; };      // o: a list to write into, for what is asked on every frame
    Q.on = () => { for (let k = 0; k < 4; k++) { const c = t.cars[k]; if (c.off) continue; const x = H.p[0]-c.x, z = H.p[2]-c.z, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), y = H.p[1]-(c.y+ROOF); if (Math.abs(x*cs-z*sn) < 1.7 && Math.abs(x*sn+z*cs) < CAR/2+.05 && y > -.5 && y < 2.2) return k; } const c = H.grounded ? H.move?.ride?.box : null; if (c) for (let k = 0; k < 4; k++) if (!t.cars[k].off && t.cars[k].box === c) return k; return -1; };
    // the metre of the line that is nearest to a point
    Q.metre = p => { let b = 1e9, at = 0; for (const q of pts) { const x = q[0]-p[0], z = q[1]-p[2], d = x*x+z*z; if (d < b) { b = d; at = q[2]; } } return at; };
    // nobody sees the train jump: far from him, and hidden or a long way off
    Q.unseen = p => M.dist(p, H.p) > 80 && (W.ai.civs.hidden(p) || M.dist(p, H.p) > 190);
    // it is a loop: if he has lost it and does not see it, it is already on its way back to him
    Q.near2 = (lead = 150) => { const s0 = Q.metre(H.p)-lead, d = mod(s0-Q.s, len); if (d < 60 || d > len-lead-20) return false; for (let k = 0; k < Q.n; k++) if (!Q.unseen(Q.at(Q.s-CAR*k)) || !Q.unseen(Q.at(s0-CAR*k))) return false; Q.s += d; Q.v = Math.min(Q.v, 10); Q.box?.remove(); Q.box = X.things.make('relay', Q.at(Q.s), { scale: .8 }); return true; };
    Q.pin = o => Q.at(Q.s-CAR*(Q.n-1.5), 0, o); Q.count = b => { Q.bpm = b; };
    return Q;
  }

  // ---- every frame
  // a jump on the roof stays on the roof: while he is over a car in the air, the bend and the speed the train has gained since he left the floor carry him along
  function hold(dt, k) {
    const f = L.free[k], q = f && k >= L.n ? f.s : L.s-CAR*k, v = f && k >= L.n ? f.v : L.v; if (k < 0) { L.air = null; return; } line.at(q+.5, P); let x = P.x, z = P.z; line.at(q-.5, P); x = (x-P.x)*v; z = (z-P.z)*v;
    if (H.state !== 'air' || H.grounded) { L.wind[0] = x; L.wind[1] = z; L.air = L.wind; return; } if (!L.air) return; H.p[0] += (x-L.air[0])*dt; H.p[2] += (z-L.air[1])*dt;
  }
  function write(dt) {
    const c = L.t.cars, beat = .82+.18*L.pulse; for (let k = 0; k < 4; k++) { if (c[k].off) continue; const f = k < L.n ? null : L.free[k]; if (k >= L.n && !f) continue; c[k].s = f ? f.s : L.s-CAR*k; c[k].power = f ? f.lit : clamp(.06+.94*L.E)*beat; { const q = mod(c[k].s, len), lim = q > 14 && q < 292 ? .034 : .09; c[k].sway = clamp(L.swing*(1-k*.2), -lim, lim); } }      // on the Long Cut lanterns hang close beside the windows
    line.at(L.s, P); L.box.yaw = P.yaw; L.box.p[0] = P.x+Math.cos(P.yaw)*.62; L.box.p[1] = P.y+ROOF; L.box.p[2] = P.z-Math.sin(P.yaw)*.62; L.box.seams = L.ended ? .2 : .5+1.6*L.pulse; const m = L.at(L.s-CAR*(L.n-1), .1, L.mark); { L.at(L.s-CAR*(L.n-1)-2.6, 2.3, L.hold.p); L.hold.gone = L.ended || L.over || L.back; }
    // whoever falls into the water is put back on the last car
    if (L.home) { const o = H.move.safe; o.p[0] = m[0]; o.p[1] = m[1]; o.p[2] = m[2]; line.at(L.s-CAR*(L.n-1), P); o.yaw = P.yaw; }
  }
  // an ordinary tram that is still on the line ahead: keep behind it
  function tail() { let k = 1; for (let i = 0; i < T.list.length; i++) { const t = T.list[i]; if (t.own) continue; const d = mod(t.s-CAR*2-L.s, len); if (d < 60) k = Math.min(k, clamp((d-14)/46, 0, 1)); } return k; }
  // the lamps from metre to metre, the nearest first. near is in order: look for the first one, then go on until the last (it is a loop)
  function first(s) { const l = L.near; let a = 0, b = l.length; while (a < b) { const m = (a+b)>>1; if (l[m].s < s) a = m+1; else b = m; } return a; }
  function drain(from, to, dt) { const l = L.near, n = l.length, f = mod(from, len); let got = 0; for (let i = 0, k = first(f); i < n; i++, k++) { const q = l[k%n]; if (mod(q.s-f, len) >= to-from) break; const c = q.l.charge; if (c > .03) { const d = Math.min(c, dt*1.5); q.l.charge = c-d; got += d; } } return got; }
  function light(from, to) { const l = L.near, n = l.length, f = mod(from, len); let sum = 0, c = 0; for (let i = 0, k = first(f); i < n; i++, k++) { const q = l[k%n]; if (mod(q.s-f, len) >= to-from) break; sum += q.l.charge; c++; } return c ? sum/c : 0; }
  function step(dt) {
    L.pulse = Math.max(0, L.pulse-dt*3.2); if (L.back) return giving(dt); if (!L.quiet) W.beat.hold = L.bpm; const riding = L.on() >= 0;
    // he puts the street out as they pass: as long as he pulls, the dark travels with the train
    if (riding && W.input.down('drain') && !H.act && !L.taken) { H.gain?.(drain(L.s-CAR*L.n-14, L.s+40, dt)*.22); L.drains += dt; }
    // without him it runs slower, so that he can catch it again. After most of a minute the checkpoint puts him back
    if (riding) L.off = 0; else { L.off += dt; if (!L.taken && L.off > 12 && (L.turn = (L.turn ?? 0)-dt) < 0) L.turn = L.near2() ? 25 : 1; } L.slow = damp(L.slow, L.off > 8 && !L.taken ? .62 : 1, .8, dt); if (!riding && L.away && H.state !== 'tether' && H.hp > 0) { const u = L.hold.p[1]-H.p[1]; if (u > 4 && M.dist(L.hold.p, H.p) < 34) M.ask('tether', 'Your line holds on the tram', L.hold.p, .5); } if (riding) L.been = true; if (L.away && (L.off > L.away || L.been && L.off > 24 && (L.off > 38 || M.dist(L.mark, H.p) > 60))) { L.off = 0; M.fail('It went round without you.'); }
    if ((L.litT -= dt) < 0) { L.litT = .12; L.lit = light(L.s-CAR*L.n-4, L.s+16); }
    // what it has drunk: a dark street empties it in about a second, a lit one fills it in three. While the last pin is loose there is time to draw it
    if (L.taken) L.E = damp(L.E, clamp(H.lumen/70), 5, dt); else { if (L.held > 0) L.held -= dt; const want = L.held > 0 ? 0 : Math.max(smooth(.22, .62, L.lit), L.fed ? .75 : 0); L.E += clamp(want-L.E, -dt/(L.n > 3 ? 1.3 : 2.2), dt/3); }
    L.slack = 1-smooth(.22, .42, L.E);
    // speed: the count, the bends, and what it has to run on
    const cap = L.top[Math.floor(mod(L.s, len))]; if (L.rolling) L.rolling(dt); else { const want = L.taken ? 10.5+(PACE[132]-10.5)*clamp(H.lumen/80) : (PACE[L.bpm] ?? 12.5)*(.6+.4*L.E)*(L.slow ?? 1)*tail(); L.v += clamp(Math.min(want, cap)-L.v, -4.5*dt, 2.2*dt); }
    L.s += L.v*dt; hold(dt, L.on());
    // the cars he has let go roll out and stand. Nobody meets them again: they are taken off the line when nobody looks
    for (let k = 1; k < 4; k++) { const f = L.free[k]; if (!f) continue; f.v = Math.max(0, f.v-f.a*dt); f.s += f.v*dt; f.lit = damp(f.lit, .3, .8, dt); if ((k > 1 || !L.taken) && f.v === 0 && !L.t.cars[k].off) {      // the first one is only put away until it is needed: it must never stand in front of the train while he is somewhere else
      const c = L.t.cars[k], w = L.c; w[0] = c.x; w[1] = c.y-3; w[2] = c.z; const d = M.dist(w, H.p), gap = mod(f.s-L.s, len); if (d > 110 && (W.ai.civs.hidden(w) || d > 170) || gap < 60 && d > 50) { L.t.cars[k].off = true; if (k > 1) L.free[k] = null; } } }
    // a jolt when a car lets go or a blow lands: the train swings, and comes to rest
    L.spin += (-L.swing*46-L.spin*3.2)*dt+L.jolt*.55; L.jolt = 0; L.swing = clamp(L.swing+L.spin*dt, -.09, .09);
    write(dt); show(dt, riding);
  }
  // after the night: he takes light out of the car, and it fills again. It goes no faster than it is asked to, and it waits for him
  function giving(dt) {
    const riding = L.on() >= 0; L.off = riding ? 0 : L.off+dt; if (riding && W.input.down('drain') && !H.act && L.E > .06 && H.lumen < 99.5) { const d = Math.min(L.E-.05, dt*.55); L.E -= d; H.gain?.(d*85); } else L.E = Math.min(1, L.E+dt*.17);
    const cap = L.top[Math.floor(mod(L.s, len))]; L.v = Math.max(0, L.v+clamp(Math.min(L.off > 4 ? 0 : L.want, cap)-L.v, -2.4*dt, 1.5*dt)); L.s += L.v*dt; L.spin += (-L.swing*46-L.spin*3.2)*dt+L.jolt*.3; L.jolt = 0; L.swing = clamp(L.swing+L.spin*dt, -.05, .05); write(dt);
  }
  // ---- what can be seen of it: light drawn up out of the street, the coupling, and the thread that comes out of him
  function show(dt, riding) {
    if (!W.fx?.line) return; const { a, b, c, d } = L, t = 1-L.pulse;
    if (!L.taken && t < .8 && L.E > .25) { const N = L.near, f = mod(L.s-6, len), k = clamp(t*1.35), e = clamp(k-.22); for (let i = 0, j = first(f), n = 0; i < N.length && n < 4; i++, j++) { const q = N[j%N.length], l = q.l; if (mod(q.s-f, len) >= 28) break; if (l.charge < .4 || l.kind === 'window' || (l.id+W.beat.count)%3) continue; n++; L.at(L.s-CAR*(l.id%L.n), .05, c); for (let m = 0; m < 3; m++) { a[m] = l.p[m]+(c[m]-l.p[m])*k; b[m] = l.p[m]+(c[m]-l.p[m])*e; } W.fx.line(a, b, AMBER, .03); } }
    if (L.n > 1 && !L.taken) { if (M.dist(L.pin(c), H.p) < 45) W.fx.line(L.at(L.s-CAR*(L.n-1.5)+.45, .07, c), L.at(L.s-CAR*(L.n-1.5)-.45, .07, d), L.slack > .6 ? COLD : AMBER, L.slack > .6 ? .03 : .05+.03*L.pulse); }
    if (L.taken && !L.ended) { const k = clamp(H.lumen/60); b[0] = L.box.p[0]; b[1] = L.box.p[1]+.8; b[2] = L.box.p[2]; a[0] = H.p[0]; a[1] = H.p[1]+1.25; a[2] = H.p[2]; W.fx.line(a, b, AMBER, .02+.06*k*(.5+.5*L.pulse)); }
  }

}

// the last pin: stand by it while the train is slack, and draw it. Says what is missing while it is not
export function* pull(M, L, { text = 'Draw the pin', tight = 'Too tight. Put the street out', secs = 1.1 } = {}) {
  const { W, H } = M, k = L.n-1, p = [0, 0, 0]; let t = 0;
  for (;;) {
    L.pin(p); const near = L.on() >= 0 && M.dist(p, H.p) < 2.3, loose = L.slack > .5;
    if (near) { if (loose) M.ask('use', t > 0 ? text+' '+'·'.repeat(1+Math.floor(t/secs*5)) : text, p, .9); else M.ask('drain', tight, p, .9); }
    t = near && loose && W.input.down('use') ? t+W.dt : Math.max(0, t-W.dt*2); if (t >= secs) break; yield;
  }
  L.n = k; const c = L.free[k] = { s: L.s-CAR*k, v: L.v, a: 1.7, lit: L.t.cars[k].power }; L.jolt = 1; L.E = Math.max(L.E, .3); L.at(c.s+CAR/2, .1, p);
  W.fx?.spark?.('heavy', p, [0, 1, 0]); W.light.flash({ p: [p[0], p[1]+2.4, p[2]], color: [1, .62, .25], r: 14, power: 22, life: .5 }); W.fx?.wave?.(p, 22, 24, [2.2, 1.05, .3], { width: 1.2 }); H.shake?.(.35, [0, -1, 0]); W.emit('noise', { p, loud: 18, kind: 'clang' }); ring(W, 'clamp', p, 1.1, .62, 22); ring(W, 'iron0', p, .9, .6, 22); W.emit('coupling', { p, k }); return k;
}

// the box takes the light of the whole line. It goes out street by street, both ways round, and all of it runs through him
export function* take(M, L) {
  const { W, H } = M, len = L.len, near = L.near, s0 = mod(L.s, len); L.count(132); L.taken = 1; L.flow = 1; let r = 0; H.gain?.(100);
  // the car he let go stands on the same line. When nobody looks it is moved to where the last of it will be played
  const f = L.free[1]; if (f) { let gap = mod(f.s-L.s, len); const c = L.t.cars[1], unseen = c.off || M.dist([c.x, c.y, c.z], H.p) > 90; if (unseen || gap < 430) { gap = clamp(mod(235-L.s, len), 430, 760); f.s = L.s+gap; f.v = 0; f.lit = .3; c.off = false; } else f.s = L.s+gap; } else { L.free[1] = { s: L.s+clamp(mod(235-L.s, len), 430, 760), v: 0, a: 1, lit: .3 }; L.t.cars[1].off = false; }
  M.guard(dt => { r = Math.min(len, r+dt*56); for (const q of near) { const d = Math.abs(mod(q.s-s0+len/2, len)-len/2); if (d < r) q.l.charge = Math.max(0, q.l.charge-dt*3.4); } if (r < len/2) H.gain?.(dt*14); else L.flow = 0; });
  L.jolt = 1; W.light.flash({ p: [L.box.p[0], L.box.p[1]+1, L.box.p[2]], color: [.3, .9, 1], r: 22, power: 26, life: .9 }); W.fx?.wave?.(L.box.p, 60, 40, [.16, 1.0, 1.15], { width: 1.1 }); H.shake?.(.6, [0, -1, 0]); W.emit('noise', { p: L.box.p, loud: 30, kind: 'hum' }); ring(W, 'powerdown', L.box.p, 1.1, .7, 30); ring(W, 'boom', L.box.p, .8, 1, 30);
}
export const gap = L => L.free[1] ? L.free[1].s-CAR-L.s : 1e9;
// until he has thrown all of it away. What is left after the last burst runs out by itself: on a roof two metres wide nobody should have to dash
export function* empty(M, L, late) {
  const { W, H } = M; let lit = 0; for (;;) { if (gap(L) < 4) { M.fail(late); yield; } if (!L.flow && H.lumen < 34) H.lumen = Math.max(0, H.lumen-W.dt*17); if (H.lumen < 10 && !L.flow) break; if (H.lumen < 10) lit += W.dt; yield; }
  L.ended = true; L.away = 0; M.guard(() => { H.lumen = Math.min(H.lumen, L.over ? 100 : 1); }); return lit;
}
// the last car rolls out and stops a hand's width short
export function* roll(M, L) {
  // the car ahead stands where the Cut lies open towards Tenfold. If he was quick it is moved there, as long as nobody can see it
  const { W } = M, f = L.free[1], c = L.t.cars[1]; if (gap(L) > 150 && L.unseen([c.x, c.at ?? c.y, c.z])) { const q = mod(L.s, L.len), stop = q+140 < 390 ? Math.max(q+140, GOOD) : L.len+Math.max(90, Math.min(GOOD, q+140-L.len)), to = L.s+stop-q+CAR+.35; if (L.unseen(L.at(to))) f.s = to; }
  const end = L.s+gap(L)-.35; let a = 0; L.quiet = true; W.beat.hold = 0;
  L.rolling = dt => { const d = Math.max(0, end-L.s); if (!a && (d < 48 || L.v*L.v/2/d > 1.4)) a = Math.max(.3, L.v*L.v/2/Math.max(d, .5)); L.v = a ? Math.max(.12, Math.sqrt(2*a*d)) : Math.min(damp(L.v, 13, .4, dt), L.top[Math.floor(mod(L.s, L.len))]); };
  while (end-L.s > .03) yield; L.v = 0; L.s = end; L.rolling = () => { L.v = 0; }; const p = L.at(L.s+CAR/2+.1); W.fx?.spark?.('light', p, [0, 1, 0]); ring(W, 'iron1', p, .35, 1.25, 12);
}
