// The night goes on while he works: the rain thickens and stops, fog comes off the canal, a power cut rolls from block to block, for a while the big streets hang out lanterns, and when the work is done the sky opens.
//   N.now { rain, mist, open: 0..1, cut: number of dark blocks, feast: 0..1, t: seconds of this night }     others may read it, nobody has to
//   N.cut() N.feast(seconds)   begin one now
// Free roam (W.roam.on) has its own weather: then nothing is written here. While W.roam.day is true no power cut and no lantern hour begins, and one that is running ends.
// Sets W.fx.rain, and W.city.sky.open and W.city.sky.haze.mist where the sky has them. Costs a few numbers a frame, and the lanterns' two draw calls while they hang.
import { clamp, damp, smooth, rng } from '../engine/math.js';
const LOOP = 800, RAIN = [[0, .46], [110, .62], [210, .97], [330, 1], [430, .42], [500, .04], [650, 0], [710, .22], [800, .46]], MIST = [[0, .25], [330, .15], [450, .55], [560, 1], [660, .85], [740, .35], [800, .25]], CUT_FIRST = 170, CUT = [430, 760], FEAST_FIRST = 330, FEAST = [620, 900], FEAST_SECS = 260, DARK = 38, STEP = 1.5, SLOT = 10;
const along = (l, t) => { for (let i = 1; i < l.length; i++) if (t <= l[i][0]) { const a = l[i-1], b = l[i]; return a[1]+(b[1]-a[1])*smooth(a[0], b[0], t); } return l[l.length-1][1]; };
// strings across the big streets, wall to wall. Asked for once, before the cords are put into their buffer
export function feastCords(W) {
  const S = W.city.solid, rand = rng(911), out = [], line = (x, z, across) => { const h = 7.2+rand()*2.6, g = S.ground(x, 30, z, 60); if (!g) return; const y = Math.max(0, g.p[1])+h, o = [x, y, z], a = S.ray(o, [-across[0], 0, -across[1]], 23), b = S.ray(o, [across[0], 0, across[1]], 23); if (!a || !b || a.t+b.t < 7 || a.box.moving || b.box.moving) return; const lean = (rand()-.5)*3.4, p = [a.p[0]+across[0]*.1, a.p[1]+lean*.4, a.p[2]+across[1]*.1], q = [b.p[0]-across[0]*.1, b.p[1]-lean*.4, b.p[2]-across[1]*.1]; if (!S.clear([p[0]+across[0]*.4, p[1]-.4, p[2]+across[1]*.4], [q[0]-across[0]*.4, q[1]-.4, q[2]-across[1]*.4])) return; out.push({ post: SLOT, a: p, b: q, sag: .8+rand()*.8, seed: rand()*40 }); };
  for (const z of [-159.5, -52, 8, 131]) for (let x = -190; x <= 190; x += 12) if (Math.abs(x) > 15) line(x+rand()*5, z+(rand()-.5)*2, [0, 1]); for (const x of [-144, -77, 85, 147]) for (let z = -190; z <= 190; z += 12) line(x+(rand()-.5)*2, z+rand()*5, [1, 0]); return out;
}
export function createNight(X) {
  const { W, H, K } = X, city = W.city, now = { rain: .46, mist: .25, open: 0, cut: 0, feast: 0, t: 0 }, N = { now, bulbs: false }, S = city.sky, rnd = (a, b) => a+(b-a)*X.rand(), up = Array.from({ length: 56 }, () => ({ on: false, p: [0, 0, 0], v: 0, s: 0, k: 0 })); const C = { cut: CUT_FIRST, feast: FEAST_FIRST, left: 0, front: 0, launch: 0, tick: 0 }, LINE = K.L, DOT = K.D; let cut = null, said = 0, let_go = 0;      // C: clocks
  const flat = (a, b) => Math.hypot(a[0]-b[0], a[2]-b[2]), held = b => X.posts.list.some(o => (!o.open || W.time-(o.lit ?? -999) < 240) && o.site.blocks.includes(b.id));      // not where it was just won
  const chapter = () => { const s = X.S?.save, l = W.story?.list; return s && l?.length ? s.done.length/l.length : 0; };
  N.restore = () => { now.t = X.sv.night ?? 0; if (cut) back(true); C.left = 0; now.feast = 0; };

  // ---- the cut. It goes from one block to its neighbour, stays, and comes back the way it went
  N.cut = () => { if (cut) return false; const fx = W.cam.dir[0], fz = W.cam.dir[2], from = [H.p[0]+fx*70, 0, H.p[2]+fz*70], list = city.blocks.filter(b => b.lamps?.length > 6 && !held(b)), L = []; let at = from; for (let i = 0; i < 7; i++) { let best = null, bd = 95; for (const b of list) { if (L.includes(b)) continue; const d = flat(b.c, at); if (d < bd) { bd = d; best = b; } } if (!best) break; L.push(best); at = best.c; } if (L.length < 4) return false; cut = { L, t: 0, n: 0, back: 0, said: false }; return true; };
  function back(now_) { if (!cut) return; for (let i = now_ ? 0 : cut.back; i < cut.L.length; i++) { for (const l of cut.L[i].lamps) l.charge = 1; if (!now_) break; } if (now_) { cut = null; now.cut = 0; } }
  function cutting(dt) {
    if (!cut) return; const c = cut; c.t += dt; if (X.mission()) return back(true); while (c.n < c.L.length && c.t > c.n*STEP) { const b = c.L[c.n++]; X.sound('powerdown', { p: [b.c[0], 9, b.c[2]], gain: 1, rate: .75+.05*c.n, ref: 40, wet: .5 }); W.emit('world', { kind: 'cut', state: 'dark', block: b, n: c.n }); }
    for (let i = c.back; i < c.n; i++) for (const l of c.L[i].lamps) if (l.charge > 0) l.charge = Math.max(0, l.charge-dt*2.4);
    if (!c.said && c.n > 2) { c.said = true; X.say([["Teo: There goes the substation. Give them a minute.", "Teo: Power cut, and it's walking. That one, that one, that one.", "Teo: Lights out in seven blocks. Nothing to do with you. For once."][said++%3]], .4); }
    while (c.back < c.n && c.t > c.L.length*STEP+DARK+c.back*STEP) { const b = c.L[c.back]; for (const l of b.lamps) l.charge = 1; c.back++; X.sound('ignite'+(c.back%3), { p: [b.c[0], 9, b.c[2]], gain: .9, ref: 36, wet: .4 }); W.emit('relight', { block: b }); W.emit('world', { kind: 'cut', state: 'lit', block: b, n: c.back }); }
    now.cut = c.n-c.back; if (c.back >= c.L.length) { cut = null; now.cut = 0; C.cut = rnd(...CUT); }
  }

  // ---- the lantern hour
  N.feast = (secs = FEAST_SECS) => { C.left = secs; C.front = 0; W.emit('world', { kind: 'feast', state: 'start' }); X.say(["Teo: Somebody's hanging lanterns out. Must be past two. It used to be every night, this.", 'Reid: What is it for?', "Teo: Being awake."], .8); };
  function feast(dt) {
    if (C.left > 0) { C.left -= dt; if (C.left <= 0) W.emit('world', { kind: 'feast', state: 'done' }); } const on = C.left > 0 && !(X.mission() && W.story?.now?.id === 'home') ? 1 : 0; now.feast = damp(now.feast, on, on ? .9 : .5, dt); if (now.feast < .004 && !on) now.feast = 0; if (on) C.front += dt*6; const s = K.hung?.state; if (s) { const i = SLOT*4; s[i] = 0; s[i+1] = now.feast; s[i+2] = Math.min(C.front, 60); s[i+3] = now.feast > 0 ? 1 : 0; } N.bulbs = now.feast > .01;
    // paper lights: every other one is let go where he is looking, in the open and not behind a wall, the rest over the water
    if (on && (C.launch -= dt) < 0) { C.launch = .22+X.rand()*.5; const u = up.find(q => !q.on); if (u) { const here = ++let_go%2 || Math.abs(H.p[0]) > 110, a = Math.atan2(W.cam.dir[0], W.cam.dir[2])+(X.rand()-.5)*1.3, free = here ? city.solid.ray([H.p[0], H.p[1]+1.4, H.p[2]], [Math.sin(a), 0, Math.cos(a)], 84)?.t ?? 84 : 0, r = free > 13 ? 9+X.rand()*(free-11) : free+3+X.rand()*30, z = clamp(here ? H.p[2]+Math.cos(a)*r : H.p[2]+(X.rand()-.5)*150, -195, here ? 195 : 145), x = here ? clamp(H.p[0]+Math.sin(a)*r, -198, 198) : (X.rand()-.5)*20, g = city.solid.ground(x, H.p[1]+40, z, 120); u.on = true; u.p[0] = x; u.p[1] = (g?.p[1] ?? 0)+1; u.p[2] = z; u.v = 1.1+X.rand()*.9; u.s = X.rand()*9; u.k = 0; } }
    for (const u of up) if (u.on) { u.k = Math.min(1, u.k+dt*.5); u.p[1] += u.v*dt; u.p[0] += Math.sin(W.time*.4+u.s)*.35*dt; u.p[2] += (.5+Math.cos(W.time*.3+u.s)*.3)*dt; if (u.p[1] > 150 || !on && (u.k -= dt*.6) <= 0) u.on = false; }
  }

  N.update = () => {
    const dt = X.dt, mission = X.mission(), c = chapter(), over = c >= 1; now.t += dt; if ((C.tick -= dt) < 0) { C.tick = 5; X.sv.night = Math.round(now.t); }
    const t = now.t%LOOP, rain = over ? 0 : mission ? Math.max(.42, along(RAIN, t)) : along(RAIN, t), mist = over ? .35 : along(MIST, t); now.rain = damp(now.rain, rain, .25, dt); const flown = W.world?.run; now.mist = damp(now.mist, flown ? Math.min(.1, mist) : mist, flown ? 1.4 : .25, dt);      // a line has to be seen, also down on the water
    now.open = damp(now.open, over ? 1 : clamp((.12-now.rain)*3)*.45*smooth(.3, .8, c+.3), .12, dt);
    const R = W.roam?.on ? W.roam : null; if (!R) { if (W.fx) W.fx.rain = now.rain < .01 ? 0 : now.rain; if (S && 'open' in S) S.open = now.open; if (S?.haze && 'mist' in S.haze) S.haze.mist = now.mist; }
    if (R?.day) { if (cut) back(true); C.left = 0; } cutting(dt); feast(dt); if (mission || !X.S || R?.day) return;
    if (!cut && (C.cut -= dt) < 0) { C.cut = 20; if (X.idle('night') && !W.combat.engaged && C.left <= 0 && !over) N.cut(); }
    if (C.left <= 0 && (C.feast -= dt) < 0) { C.feast = 15; if (X.idle('night') && !cut && X.posts.cleared() > 0) { N.feast(); C.feast = rnd(...FEAST); } }
  };
  N.glow = () => { if (!now.feast) return; for (const u of up) if (u.on) { const e = W.cam.p, x = u.p[0]-e[0], y = u.p[1]-e[1], z = u.p[2]-e[2], d = Math.sqrt(x*x+y*y+z*z); if (d < 260) { const i_ = K.dot(), c_ = [3.0, 1.35, .34], a_ = u.k*now.feast*(.85+.15*Math.sin(W.time*5+u.s)); DOT[i_] = u.p[0]; DOT[i_+1] = u.p[1]; DOT[i_+2] = u.p[2]; DOT[i_+3] = Math.max(.7, d*.007); DOT[i_+4] = c_[0]*a_; DOT[i_+5] = c_[1]*a_; DOT[i_+6] = c_[2]*a_; DOT[i_+7] = 1; } } };
  return N;
}
