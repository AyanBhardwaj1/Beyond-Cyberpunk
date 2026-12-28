// The Wall. Chalk strokes in two rows along a street. The lower row lights up as he runs past it; the upper one does not, until the night is over.
import { WORDS } from './words.js';
import { WALL as Q } from './spots.js';
import { clamp, damp } from '../../engine/math.js';
const T = WORDS.wall, LOW = 31, TOP = 40, o = 2-Q.ax, LEN = Q.len-3, AMBER = [3.0, 1.35, .36], CHALK = [.62, .60, .54], UP = 7.2;
const put = (u, y, off = .07) => { const p = [0, y, 0]; p[Q.ax] = Q.from+1.5+u*LEN; p[o] = Q.c+Q.s*off; return p; }, along = p => (p[Q.ax]-Q.from-1.5)/LEN, away = p => (p[o]-Q.c)*Q.s, mid = put(.5, Q.y, 2), WHO = put(.42, Q.y, 1.0);
// every stroke by hand: a little too long, a little crooked, always the same way
const hash = n => { const x = Math.sin(n*127.1+3.7)*43758.5453; return x-Math.floor(x); }, row = (n, y, h, seed) => Array.from({ length: n }, (_, i) => { const u = (i+.5+(hash(seed+i)-.5)*.35)/n, lean = (hash(seed+i*3+9)-.5)*.16, k = h*(.85+hash(seed+i*7)*.3), a = put(u, y+(hash(seed+i*5)-.5)*.12), b = put(u+lean/LEN, y+k); return { u, a, b }; });
const low = row(LOW, Q.y+1.0, .85, 1), top = row(TOP, Q.y+UP, 1.0, 200);
const PEOPLE = [{ hair: [.02, .017, .015], top: [.11, .14, .055], bottom: [.05, .05, .06], shoes: [.1, .08, .06], accent: [.4, .33, .2] }, { hair: [.33, .31, .29], top: [.19, .055, .065], bottom: [.09, .08, .075], shoes: [.05, .05, .05], accent: [.3, .3, .3] }, { hair: [.15, .07, .02], top: [.06, .10, .17], bottom: [.13, .12, .10], shoes: [.2, .19, .17], accent: [.5, .3, .1] }];
export const wall = {
  id: 'wall', name: 'The wall', wip: true, p: mid, span: Q, r: 85, wide: 45, far: 260, need: ['court', 'water', 'nine'], state: ['a', 'b', 'lamp', 'who', 'told'],
  spot: () => WHO,
  set(M) { M.a = new Float32Array(LOW); M.b = new Float32Array(TOP); M.wide = 0; const n = M.n, face = Math.atan2(o === 0 ? -Q.s : 0, o === 2 ? -Q.s : 0), out = face+Math.PI; if (n > 2) M.a.fill(1), M.b.fill(1); if (n === 2) M.b.fill(0);
    M.who = []; if (M.open || M.over) { M.who.push(M.civ(put(.42, Q.y, 1.0), { yaw: M.n ? out : face, doing: M.n ? 'folded' : 'kneel', look: PEOPLE[0] })); if (n) M.who.push(M.civ(put(.36, Q.y, 1.5), { yaw: face+.4, doing: 'talk', look: PEOPLE[1] })); if (n > 1) M.who.push(M.civ(put(.62, Q.y, 1.3), { yaw: face, doing: 'look', look: PEOPLE[2] })); M.lamp = M.thing('core', put(.44, Q.y, .7), { scale: .7 }); } },
  sign(M, dt, free) { const d = M.dist(M.who[0].p, M.H.p); if (free && d >= 6.5 && M.hint(d, 78, T[M.n+1].hint)) return false; return free && d < 6.5 && M.H.state !== 'glide'; },
  *run(M) {
    const { H } = M, a = M.who[0]; let speak = true; M.voice('Resident', a); M.cast.doing(a, 'idle'); M.guard(() => { if (speak || M.dist(a.p, H.p) < 7) M.attend(a); });
    const speed = () => Math.sqrt(H.v[0]*H.v[0]+H.v[2]*H.v[2]), beside = (r, y0, y1) => { const w = away(H.p); return w > -.5 && w < r && H.p[1] > y0 && H.p[1] < y1; }, tick = p => { M.light(p, 7, 14, [1, .62, .25], .25); M.sound('lamp', { p, gain: .25, rate: 1.1+Math.random()*.2 }); };
    yield* M.hear(T[M.n+1].talk, { after: .3 }); speak = false;
    if (M.n === 0) {
      M.goal('Go along the wall. Fast.', put(.02, Q.y, 2)); M.say(T[1].go); let won = false, slow = 0, said = false, t = 0;
      M.guard(dt => { if (won) return; let n = 0; const u = along(H.p), near = beside(5, Q.y-1.5, Q.y+7), v = speed(); for (let i = 0; i < LOW; i++) { if (near && v > 6.2 && Math.abs(low[i].u-u)*LEN < 1.3+v*dt && M.a[i] < .9) { M.a[i] = 1; tick(low[i].b); } else M.a[i] = Math.max(0, M.a[i]-dt/11); if (M.a[i] > .04) n++; } if (near && v > 1.5 && v < 5.8 && u > .1 && u < .9) slow += dt; if (slow > 2.5 && !said) { said = true; M.say(T[1].slow); } M.goal2 = n; if ((t += dt) > .4 && near) t = 0; if (n >= LOW-2) won = true; });
      yield* M.until(() => won); M.done('Thirty-one.'); M.guard(dt => { for (let i = 0; i < LOW; i++) M.a[i] = damp(M.a[i], 1, 3, dt); }); M.light(put(.5, Q.y+2, 3), 24, 40, [1, .62, .25], 1); M.H.gain?.(25);
      yield* M.until(() => M.dist(a.p, H.p) < 9, 9); yield* M.hear(T[1].lit, { after: .7 }); M.fade = true;
    } else if (M.n === 1) {
      M.goal('The top row. Go along it.', put(.03, Q.y+UP, 2)); let n = 0, half = false; M.b.fill(-1);
      M.guard(dt => { const u = along(H.p); if (beside(4.4, Q.y+UP-4.2, Q.y+UP+4.5)) for (let i = 0; i < TOP; i++) if (M.b[i] < 0 && Math.abs(top[i].u-u)*LEN < .8+speed()*dt) { M.b[i] = .35; n++; M.W.fx?.spark?.('scrape', top[i].a, [0, -.4, 0]); M.sound('scrape', { p: top[i].a, gain: .2, rate: 1.3 }); } for (let i = 0; i < TOP; i++) if (M.b[i] > 0) M.b[i] = Math.max(0, M.b[i]-dt*.12); if (n >= 20 && !half) { half = true; M.say(T[2].half); } });
      yield* M.until(() => n >= TOP); M.done(''); yield* M.until(() => M.dist(a.p, H.p) < 7 && H.grounded, 25); yield* M.hear(T[2].done, { after: .6 });
    } else {
      M.goal('Go along the wall.', put(.02, Q.y, 2)); let n = 0, won = 0; M.a.fill(.35); M.guard(dt => { const u = along(H.p); if (!won) { if (beside(11, Q.y-1.5, Q.y+16) && speed() > 5) for (let i = 0; i < TOP; i++) if (M.b[i] < .5 && Math.abs(top[i].u-u)*LEN < 1.4+speed()*dt) { M.b[i] = 1; n++; tick(top[i].a); } if (n > TOP*.6) won = M.t; } else { for (let i = 0; i < TOP; i++) M.b[i] = damp(M.b[i], 1, 2.4, dt); for (let i = 0; i < LOW; i++) M.a[i] = damp(M.a[i], 1, 2.4, dt); } });
      yield* M.until(() => won); M.done(''); M.light(put(.5, Q.y+5, 4), 34, 70, [1, .62, .25], 1.6); M.W.fx?.wave?.(put(.5, Q.y+3, 0), 46, 22, [2.2, 1.1, .3], { width: 1.4 }); H.gain?.(60); yield* M.hear(T[3].lit, { after: 1.2 });
    } },
  rest(M, dt) { const n = M.n; for (let i = 0; i < LOW; i++) M.a[i] = damp(M.a[i], n > 2 ? 1 : 0, .25, dt); if (n > 2) for (let i = 0; i < TOP; i++) M.b[i] = damp(M.b[i], 1, 1, dt); },
  glow(M, K) { const far = M.dist(mid, M.W.cam.p), t = M.W.time, w = clamp(far*.0011, .05, .16), full = M.n > 2 ? 1 : 0; strokes(K, low, M.a, full, 0, far, t, w); strokes(K, top, M.b, full, 4, far, t, w); },
};
// one row, every frame. No lists are made in here: it is called from far away as well
function strokes(K, l, on, full, from, far, t, w) {
  for (let i = 0; i < l.length; i++) { const k = on ? on[i] : full; if (k < 0) continue; const v = k > 1 ? 1 : k, a = l[i].a, b = l[i].b; if (far < 90 && v < .95) K.seg(a[0], a[1], a[2], b[0], b[1], b[2], .05, CHALK, .16*(1-v)); if (v > .02) K.seg(a[0], a[1], a[2], b[0], b[1], b[2], w, AMBER, (.25+.9*v)*v*(.82+.18*Math.sin(t*1.3-(i+from)*.35))); }
}
