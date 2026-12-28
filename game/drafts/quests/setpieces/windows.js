// The Windows: the last eighty metres of Teo's way (mission 7). The street has been drained for the count, and he cannot walk into the dark.
// Nobody has to be beaten. Reid knocks, and whoever is at home hangs a light out: he walks as far as the light goes. Taught at a door, done again on a balcony,
// and the third time nobody answers. Then it turns round: they have all been listening, and the street lights itself in front of him, window by window.
//   const street = windows(M, lit)      puts the street, its people and their lamps in place. lit: all of it burns already
//     street.lit      how far along the way it is light, in metres      street.open(i)  neighbour i hangs a lamp out      street.self  true: it goes on by itself
//     street.a, .walks   Teo, and that he may walk: as far as it is light, and no further. He waits when Reid is not with him      street.where  how far he is
//   yield* knock(M, street, i)          Reid has to go there and knock three times: at the door, or on the wall right under the balcony (the balconies are two steps wide)
const WAY = [[84, 7, 34], [84, 7, 62], [84, 14, 84], [80, 14, 100], [71.5, 14, 102]], WARM = [3.2, 1.55, .45], REACH = 40, SIDES = [27, 28, 33, 34], hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);
const LENGTHS = WAY.slice(1).map((p, i) => hyp(p[0]-WAY[i][0], p[2]-WAY[i][2])), LONG = LENGTHS.reduce((a, b) => a+b, 0);
const at = m => { let i = 0; m = Math.max(0, Math.min(LONG, m)); while (i < LENGTHS.length-1 && m > LENGTHS[i]) m -= LENGTHS[i++]; const k = Math.min(1, m/LENGTHS[i]), a = WAY[i], b = WAY[i+1]; return a.map((v, j) => v+(b[j]-v)*k); };
const AT = { m: 0, d: 0 }, EYE = [0, 0, 0];      // the answer of metre is overwritten by the next one
const metre = p => { let best = 1e9, out = 0, sum = 0; for (let i = 0; i < LENGTHS.length; i++) { const a = WAY[i], b = WAY[i+1], x = b[0]-a[0], z = b[2]-a[2], k = Math.max(0, Math.min(1, ((p[0]-a[0])*x+(p[2]-a[2])*z)/(LENGTHS[i]**2))), d = hyp(p[0]-a[0]-x*k, p[2]-a[2]-z*k); if (d < best) { best = d; out = sum+LENGTHS[i]*k; } sum += LENGTHS[i]; } AT.m = out; AT.d = best; return AT; };
const look = (hair, top, bottom, accent) => ({ hair, top, bottom, shoes: [.07, .06, .055], accent });
// who lives here. p: where they are, lamp: where it hangs, yaw: the way it faces, m: how far along the way it stands, voice: the name they speak under
const HOMES = [
  { p: null, lamp: [75.95, 9.35, 41.9], yaw: 1.7, m: 10, voice: '', knock: [76.5, 7, 40.4] },      // a door, and a voice behind it
  { p: [77.9, 11.4, 52.2], lamp: [78.7, 12.3, 54.1], yaw: 1.7, m: 24, voice: 'Nineteen', knock: [78.1, 11.4, 53.4], doing: 'sit', look: look([.32, .31, .30], [.10, .13, .19], [.06, .06, .07], [.45, .32, .10]) },
  { p: null, lamp: [62.4, 19.4, 76.7], yaw: 3.14, m: 46, voice: '', knock: [62.4, 18.4, 77.3] },      // nobody is at home
  { p: [92.6, 14, 75.4], lamp: [93, 16.2, 76.7], yaw: -1.5, m: 40, voice: 'Neighbour', doing: 'lean', look: look([.09, .05, .03], [.30, .09, .05], [.08, .07, .07], [.10, .28, .27]) },
  { p: [75.9, 11.4, 40.9], lamp: [76.6, 12.3, 39.6], yaw: 1.7, m: 14, voice: '', doing: 'sit', look: look([.02, .02, .02], [.13, .19, .14], [.09, .08, .07], [.4, .1, .1]) },
  { p: [69.6, 14, 76.2], lamp: [68.7, 16.2, 77.2], yaw: 1.5, m: 50, voice: 'Dole', doing: 'lean' },
  { p: [100.2, 14, 91.6], lamp: [101.3, 16, 92.6], yaw: -1.5, m: 58, voice: 'Woman', doing: 'lean', look: look([.14, .13, .125], [.20, .17, .26], [.07, .07, .09], [.5, .4, .2]) },
  { p: [90.6, 14, 101.6], lamp: [91.6, 16, 102.2], yaw: 3.1, m: 64, voice: '', doing: 'folded', look: look([.03, .02, .015], [.34, .27, .12], [.05, .06, .08], [.1, .2, .3]) },
  { p: [64.5, 18.4, 109.1], lamp: [65.2, 19.4, 111.1], yaw: 1.6, m: 70, voice: '', doing: 'sit', look: look([.05, .035, .025], [.08, .16, .24], [.10, .09, .08], [.45, .2, .06]) },
  { p: [64.5, 21.8, 110.4], lamp: [65.2, 22.8, 108.6], yaw: 1.6, m: 72, voice: '', doing: 'lean', look: look([.25, .22, .18], [.27, .07, .07], [.06, .06, .08], [.3, .3, .28]) },
  { p: [56.6, 18.4, 104.1], lamp: [55, 19.4, 103.4], yaw: 3.1, m: 76, voice: '', doing: 'sit', look: look([.02, .015, .012], [.09, .21, .17], [.11, .09, .07], [.4, .32, .1]) },
], NOBODY = 2;
// an oil lamp on a hook
const LAMP = B => { B.mat('iron').box(0, .30, -.05, .012, .012, .12, { cut: 0 }); B.box(0, .22, .06, .008, .08, .008, { cut: 0 }); B.box(0, .13, .06, .085, .018, .085, { cut: .3 }); B.box(0, -.15, .06, .09, .022, .09, { cut: .3 }); for (const x of [-1, 1]) for (const z of [-1, 1]) B.box(x*.07, -.01, .06+z*.07, .008, .13, .008, { cut: 0 }); B.mat('warm').box(0, -.02, .06, .045, .10, .045, { cut: .3 }); };
let MESH = null; const shot = (W, name, o) => { try { if (W.sound?.on) W.sound.mix?.shot?.(name, o); } catch {} };

export function windows(M, lit = false) {
  const { W, H, cast } = M; let Q = M.get('windows');
  if (!Q) { Q = M.set('windows', build()); const l = W.world?.guests; if (l) { l.push(Q.guest); M.last(() => { Q.gone = true; const i = l.indexOf(Q.guest); if (i >= 0) l.splice(i, 1); }); } }
  Q.a = null; Q.walks = Q.going = false; if (lit) { Q.lit = 1e9; Q.self = false; Q.homes.forEach((h, i) => { h.on = i !== NOBODY; }); } else { Q.lit = 7; Q.self = false; Q.where = 0; for (const h of Q.homes) { h.on = false; h.k = h.up = 0; } }
  // they sit in the dark on their balconies from the start: whoever looks closely can see them
  Q.homes.forEach((h, i) => { if (!h.p) return; h.a = M.who('home'+i, () => { const a = M.civ(h.p, { yaw: h.yaw, doing: h.doing, look: h.look, voice: h.voice || undefined }); cast.put(a, h.p, { yaw: h.yaw, doing: h.doing }); return a; }); if (h.voice) M.voice(h.voice, h.a); });
  M.guard(step); return Q;

  function build() {
    const lamps = []; for (const l of W.city.lamps) { const q = metre(l.p); if (SIDES.includes(l.block) || l.p[1] < 34 && q.d < REACH) lamps.push({ l, m: q.m, d: q.d }); }
    const homes = HOMES.map(h => ({ ...h, on: false, k: 0, up: 0, it: null, a: null })), K = W.world?.K; if (K?.mesh && W.G) { MESH ??= K.mesh(LAMP); for (const h of homes) h.it = K.item(MESH, h.lamp, h.yaw, { reach: 120, power: 0 }); }
    const guest = { draw(vp, K) { for (let i = 0; i < homes.length; i++) { const h = homes[i]; if (h.it) { h.it.power = h.k*1.3; K.solid(vp, h.it); } } }, glow(K) { const t = W.time; for (let i = 0; i < homes.length; i++) { const h = homes[i]; if (h.k <= .02) continue; const k = h.k*(1+.05*Math.sin(t*7+h.m)), x = h.lamp[0]+Math.sin(h.yaw)*.06, z = h.lamp[2]+Math.cos(h.yaw)*.06; K.spot(x, h.lamp[1], z, 1.2, WARM, k*.3); K.spot(x, h.lamp[1], z, .28, WARM, k*1.2); } } };
    const S = { lamps, homes, guest, lit: 7, self: false, where: 0, at, long: LONG, a: null, walks: false, going: false };
    S.open = i => { const h = homes[i]; if (h.on) return; h.on = true; S.lit = Math.max(S.lit, h.m+10); W.light.flash({ p: [...h.lamp], color: [1, .62, .25], r: 13, power: 16, life: .7 }); W.fx?.wave?.(h.lamp, 9, 16, [1.4, .7, .22], { width: .5 }); shot(W, 'lamp', { p: h.lamp, gain: .5 }); if (h.a) { cast.doing(h.a, 'raise'); h.up = 1.6; } };
    return S;
  }
  function step(dt) {
    // the street stays dark where nobody has hung a light out. Behind the light the lamps of the ward come back by themselves
    for (let i = 0, l = Q.lamps; i < l.length; i++) { const q = l[i], c = q.l.charge; if (q.m < Q.lit-q.d*.12) { if (c < 1) q.l.charge = Math.min(1, Math.max(c, 0)+dt*2.2); } else if (c > 0) q.l.charge = Math.max(0, c-dt*3); }
    if (Q.self) { Q.lit = Math.max(Q.lit, Math.min(LONG+60, Q.where+17)); for (let i = 0; i < Q.homes.length; i++) if (!Q.homes[i].on && i !== NOBODY && Q.homes[i].m < Q.where+15) Q.open(i); }
    for (let i = 0; i < Q.homes.length; i++) { const h = Q.homes[i]; h.k += ((h.on ? 1 : 0)-h.k)*Math.min(1, dt*5); const a = h.a; if (!a || !h.on || a.gone) continue; if (h.up > 0 && (h.up -= dt) <= 0) cast.doing(a, h.m%3 ? 'look' : 'lean'); if (Q.a && M.dist(a.p, Q.a.p) < 40) { EYE[0] = Q.a.p[0]; EYE[1] = Q.a.p[1]+1.5; EYE[2] = Q.a.p[2]; cast.look(a, EYE, .5); if (h.p[1] < 16) cast.face(a, Q.a.p); } }
    if (Q.a && Q.walks) walking();
  }
  // he walks as far as it is light
  function walking() {
    const a = Q.a, far = M.dist(a.p, H.p) > 60; Q.where = metre(a.p).m; const to = Math.min(LONG, Q.lit-5); if (cast.there(a)) Q.going = false;
    if (Q.going && (far || Q.where > to+.6)) { cast.stop(a); Q.going = false; cast.doing(a, 'look'); } if (!Q.going && !far && Q.where < to-1.2) { Q.going = true; cast.doing(a, 'idle'); cast.walk(a, at(Math.min(to, Q.where+16)), Q.self ? 2.05 : 1.75, .8); }
  }
}
// at the third knock the one inside has understood
export function* knock(M, street, i, goal, text = 'Knock') {
  const { W, H } = M, p = street.homes[i].knock, door = [p[0], p[1]+1.3, p[2]], hand = [0, 0, 0]; M.goal(goal, door); let n = 0, t = 9;
  for (;;) {
    const up = p[1]-H.p[1], below = up > 1.6 && up < 5.4 && hyp(p[0]-H.p[0], p[2]-H.p[2]) < 2.4; hand[0] = below ? (H.p[0]+p[0])/2 : p[0]; hand[1] = below ? H.p[1]+1.5 : door[1]; hand[2] = below ? (H.p[2]+p[2])/2 : p[2];
    t += W.dt; if ((below || M.dist(p, H.p) < 2.5) && H.hp > 0 && H.state !== 'attack') { const say = below ? text+' on the wall' : text; if (t > .28) M.ask('use', n ? say+' '+'·'.repeat(n) : say, hand, .3); if (W.input.hit('use') && t > .2) { n++; t = 0; W.emit('noise', { p: hand, loud: 7, kind: 'knock' }); W.light.flash({ p: hand, color: [1, .7, .4], r: 3.5, power: 3, life: .16 }); W.fx?.wave?.(hand, 3, 14, [.9, .5, .2], { width: .3 }); shot(W, 'tom1', { p: hand, gain: .55, rate: 2.1, ref: 9 }); } } else if (t > 4) n = 0;
    if (n >= 3 && t > .35) break; yield;
  }
  M.done(''); yield* M.wait(.5);
}
