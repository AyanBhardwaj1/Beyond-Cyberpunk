// One person as numbers: which clip they are in, what their arms do on top of it, where they look, what light falls on them; written into a row of draw.js.
//   const f = stage.make({ build, parts, colours, height });  f.play('talk'); f.arms('R', 'umbrella'); f.gazing = true, f.gaze: where to; f.hold.R = 'umbrella';
//   TICK[0] = dt; stage.advance(f)   time goes on (f.went: metres walked). stage.pose(f, row)   bones, colours and light into a row of draw.js
//   stage.place(f, row)   where the body is. stage.dress(f, row, lod, cast, dark)   asks for the pieces and the shadow. The last two are for every frame, pose() only as often as the limbs should move
// Written so that a frame leaves no garbage: a decimal that is passed to a function, returned from one or written to an outer `let` becomes an object, so decimals live in typed arrays and in fields that were made as decimals (O).
import { clamp } from '../engine/math.js';
import { grips } from './looks.js';
import { STRIDE, COLOUR, SKY, LAMP, LEAN, MISC, SPOT } from './draw.js';
const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot is many times slower
const FULL = 240, CHEST = 36, T = new Float32Array(FULL), T2 = new Float32Array(FULL), M = new Float32Array(12), { sin, cos, min, max, abs, floor, round, exp, atan2 } = Math, TAU = Math.PI*2;
export const TICK = new Float64Array(8), O = -0;      // 0 seconds since the last frame, 1 since this person last thought, 2 loudest fear, 3 .. free. O: a zero that V8 keeps as a decimal
const MIDS = new Set(['parcel', 'tray', 'news', 'squeezebox']), LEFTS = new Set(['bowl', 'sack', 'cards', 'torch']);
export const slotOf = thing => MIDS.has(thing) ? 'M' : LEFTS.has(thing) ? 'L' : 'R';

export function createStage(W, R, bake, kit) {
  const J = kit.joints.flat(), rod = kit.rod ?? { L: [.522, .935, .056], R: [-.522, .935, .056] }, parts = kit.pieces, things = kit.things, S = { parts, things };
  // ---- light. The probes at the chest, the two best lamps that can be seen from there, and everything else as one colour with a direction
  const SM = new Float32Array(13), P = [.1, .1, .1], end = [.1, .1, .1], best = Array.from({ length: 5 }, () => ({ l: null, e: .1 })); let nb = 0;
  const lamp = l => { if (l.power < .02) return; const x = l.p[0]-P[0], y = l.p[1]-P[1], z = l.p[2]-P[2], q = x*x+y*y+z*z, r2 = l.r*l.r; if (q >= r2) return; const w = 1-q*q/(r2*r2), e = l.power*l.gain*w*w/(q+.6)*(l.color[0]+l.color[1]+l.color[2]); let i = nb < 5 ? nb++ : 4; if (nb === 5 && i === 4 && best[4].l && best[4].e >= e) return; while (i > 0 && best[i-1].e < e) { best[i].l = best[i-1].l; best[i].e = best[i-1].e; i--; } best[i].l = l; best[i].e = e; };
  const seen = l => { const x = l.p[0]-P[0], y = l.p[1]-P[1], z = l.p[2]-P[2], k = max(0, 1-.55/max(Math.sqrt(x*x+y*y+z*z), .01)); end[0] = P[0]+x*k; end[1] = P[1]+y*k; end[2] = P[2]+z*k; return W.light.clear(P, end); };
  S.relight = f => {
    const L = f.light, ax = f.p[0], ay = f.p[1]+(f.low ? .8 : 1.25), az = f.p[2]; P[0] = ax; P[1] = ay; P[2] = az; nb = 0; for (let i = 0; i < 5; i++) { best[i].l = null; best[i].e = 0; } W.city.eachLamp(P, 18, lamp); const to = L.to; let a = null, b = null, r = 0, g = 0, bl = 0, dx = 0, dy = 0, dz = 0;
    for (let i = 0; i < nb; i++) { const l = best[i].l, ok = i < 4 ? seen(l) : .5; if (!ok) continue; if (!a) { a = l; continue; } if (!b) { b = l; continue; } const x = l.p[0]-ax, y = l.p[1]-ay, z = l.p[2]-az, q = 1/(hypot(x, y, z)+.01), e = best[i].e*.3183*ok, s = l.color[0]+l.color[1]+l.color[2]; r += l.color[0]/s*e; g += l.color[1]/s*e; bl += l.color[2]/s*e; dx += x*q*e; dy += y*q*e; dz += z*q*e; }
    if (W.light.sample(P, SM)) { const m = SM[6]+SM[7]+SM[8]; to[0] = SM[0]; to[1] = SM[1]; to[2] = SM[2]; to[3] = SM[12]; to[7] = min(1, hypot(SM[3], SM[4], SM[5])); r += SM[6]; g += SM[7]; bl += SM[8]; dx += SM[9]*m; dy += SM[10]*m; dz += SM[11]*m; } else { for (let i = 0; i < 3; i++) to[i] = W.light.skyCol[i]*2.4; to[3] = 1; to[7] = .4; }
    const t = r+g+bl, i = t > 1e-6 ? 1/t : 0; to[4] = r; to[5] = g; to[6] = bl; to[8] = dx*i; to[9] = dy*i; to[10] = dz*i; L.want[0] = a; L.want[1] = b;
    // the main light throws the shadow
    let sx = to[8]*t, sz = to[10]*t; for (const l of L.want) if (l) { const x = ax-l.p[0], y = max(.6, l.p[1]-ay), z = az-l.p[2], h = hypot(x, z)+.01, e = l.power*l.gain/(h*h+y*y+1), k = min(1.2, 1.1/y*h)*e; sx -= x/h*k; sz -= z/h*k; } const q = hypot(sx, sz), n = q > 1e-4 ? min(.42, q*1.2)/q : 0; L.sx = -sx*n; L.sz = -sz*n; if (!L.on) { L.on = true; L.now.set(to); for (let s = 0; s < 2; s++) { L.lamp[s] = L.want[s]; L.k[s] = L.want[s] ? 1 : 0; } }
  };
  const fadeLight = L => { const e = 1-exp(-TICK[0]*5), a = L.now, b = L.to, k = L.k; for (let i = 0; i < 11; i++) a[i] += (b[i]-a[i])*e; for (let s = 0; s < 2; s++) { const l = L.lamp[s], keep = l && (L.want[0] === l || L.want[1] === l); if (keep) k[s] += (1-k[s])*e; else if (l && k[s] > .03) k[s] -= k[s]*e*1.6; else { const o = L.lamp[1-s]; L.lamp[s] = L.want[0] && L.want[0] !== o ? L.want[0] : L.want[1] && L.want[1] !== o ? L.want[1] : null; k[s] = 0; } } };

  // ---- a person
  S.make = ({ build = 'average', pieces, colours, size = 1, props = {} }) => {
    const f = { p: [.1, .1, .1], yaw: O, build, size: size+O, pieces, colours, hold: { L: null, R: null, M: null, B: null, ...props }, hands: null, gazing: false, gaze: [.1, .1, .1], gx: O, gy: O, gw: O, over: false, leanX: O, leanZ: O, toX: O, toZ: O, wet: O, screen: 0, fade: 1+O, low: false, drawn: false, veil: false, slot: -1, ready: false, mark: 0, lod: 2, seed: Math.random(), roll: O, went: O, palmL: [.1, .1, .1], palmR: [.1, .1, .1], head: [.1, 1.6, .1],
      clip: null, u: O, old: null, ou: O, mix: 1+O, mixT: .3, rate: 1+O, layer: { L: null, R: null }, light: { now: new Float32Array(12), to: new Float32Array(12), lamp: [null, null], want: [null, null], k: new Float64Array(2), on: false, sx: O, sz: O }, play: null, arms: null };
    f.play = (name, how) => { f.rate = how?.rate ?? 1; if (f.clip !== null && f.clip.name === name) return f; const c = bake.get(f.build, name); if (f.clip && f.drawn) { f.old = f.clip; f.ou = f.u; f.mix = 0; f.mixT = how?.mix ?? .32; } const phase = f.clip?.v && c.v ? f.u : how?.at ?? (c.once ? 0 : f.seed*7.31%1); f.clip = c; f.u = phase; return f; };
    f.arms = (side, name, speed = 5) => { const l = f.layer[side]; if (!name) { if (l) l.to = 0; return f; } const c = bake.get(f.build, name); if (l && l.c === c) { l.to = 1; return f; } f.layer[side] = { c, u: f.seed*3.7%1, w: l ? l.w*.4 : O, to: 1, speed, under: l && l.w > .3 ? l : null }; return f; };
    return f.play('stand');      // nobody is ever without a pose, not even in the frame in which they are made; the first real one replaces it without a blend
  };
  // one moment of a clip into T (what is) or T2 (what was)
  const table = (f, was) => { const c = was ? f.old : f.clip, u = was ? f.ou : f.u, o = was ? T2 : T, n = c.n, x = c.once ? (u < 0 ? 0 : u > 1 ? 1 : u)*(n-1) : u*n, i = min(n-1, floor(x)), k = x-i, j = c.once ? min(n-1, i+1) : (i+1)%n, a = i*FULL, b = j*FULL, F = c.F; for (let q = 0; q < FULL; q++) { const v = F[a+q]; o[q] = v+(F[b+q]-v)*k; } };
  const arm = (l, side) => { const c = l.c, n = c.n, x = l.u*n, i = min(n-1, floor(x)), k = x-i, j = (i+1)%n, s = side ? 36 : 0, a = i*72+s, b = j*72+s, F = c.rel, to = side ? 108 : 72, w = l.w; for (let e = 0; e < 36; e += 12) for (let r = 0; r < 12; r += 4) { const c0 = T[CHEST+r], c1 = T[CHEST+r+1], c2 = T[CHEST+r+2]; for (let q = 0; q < 4; q++) { const f0 = F[a+e+q]+(F[b+e+q]-F[a+e+q])*k, f1 = F[a+e+4+q]+(F[b+e+4+q]-F[a+e+4+q])*k, f2 = F[a+e+8+q]+(F[b+e+8+q]-F[a+e+8+q])*k, v = c0*f0+c1*f1+c2*f2+(q === 3 ? T[CHEST+r+3] : 0), d = to+e+r+q; T[d] += (v-T[d])*w; } } };
  // turn the first bone of a list, and the others that hang on it, about its joint: V2[0] forward, V2[1] to the left, in body space
  const turn = list => { const joint = list[0], x = V2[0], y = V2[1], o = joint*12, j = joint*3, px = T[o]*J[j]+T[o+1]*J[j+1]+T[o+2]*J[j+2]+T[o+3], py = T[o+4]*J[j]+T[o+5]*J[j+1]+T[o+6]*J[j+2]+T[o+7], pz = T[o+8]*J[j]+T[o+9]*J[j+1]+T[o+10]*J[j+2]+T[o+11], cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y); for (const b of list) { const d = b*12; for (let q = 0; q < 4; q++) { const t = q === 3, X = T[d+q]-(t ? px : 0), Y = T[d+4+q]-(t ? py : 0), Z = T[d+8+q]-(t ? pz : 0), y1 = Y*cx-Z*sx, z1 = Y*sx+Z*cx; T[d+q] = X*cy+z1*sy+(t ? px : 0); T[d+4+q] = y1+(t ? py : 0); T[d+8+q] = -X*sy+z1*cy+(t ? pz : 0); } } };
  // the same list, tipped over about its first joint: V2[0] forward, V2[1] to the left
  const tip = list => { const o = list[0]*12, j = list[0]*3, px = T[o]*J[j]+T[o+1]*J[j+1]+T[o+2]*J[j+2]+T[o+3], py = T[o+4]*J[j]+T[o+5]*J[j+1]+T[o+6]*J[j+2]+T[o+7], pz = T[o+8]*J[j]+T[o+9]*J[j+1]+T[o+10]*J[j+2]+T[o+11], cx = cos(V2[0]), sx = sin(V2[0]), cz = cos(V2[1]), sz = sin(V2[1]); for (let i = 0; i < list.length; i++) { const d = list[i]*12; for (let q = 0; q < 4; q++) { const t = q === 3, X = T[d+q]-(t ? px : 0), Y = T[d+4+q]-(t ? py : 0), Z = T[d+8+q]-(t ? pz : 0), y1 = Y*cx-Z*sx; T[d+q] = X*cz+y1*sz+(t ? px : 0); T[d+4+q] = y1*cz-X*sz+(t ? py : 0); T[d+8+q] = Y*sx+Z*cx+(t ? pz : 0); } } };
  const BODY = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], V2 = new Float64Array(2), HEAD = [5], NECK = [4, 5], UP = [3, 4, 5, 6, 7, 8, 9, 10, 11], point = (b, v, o) => { const d = b*12; for (let r = 0; r < 3; r++) o[r] = T[d+r*4]*v[0]+T[d+r*4+1]*v[1]+T[d+r*4+2]*v[2]+T[d+r*4+3]; return o; };
  // time goes on for clips and layers, and the head turns
  const grow = l => { const m = TICK[0]*l.speed, d = l.to-l.w, u = l.u+TICK[0]/l.c.secs; l.u = u-floor(u); l.w += d > m ? m : d < -m ? -m : d; if (l.under && l.w > .98) l.under = null; return l.w <= 0 && !l.to; };
  S.advance = f => {
    const c = f.clip; if (!c) return; const dt = TICK[0], went = f.went/f.size; let u = f.u+(c.v ? went/c.stride : dt*f.rate/c.secs); f.u = c.once ? (u > 1 ? 1 : u) : u-floor(u);
    if (f.old) { const o = f.old; if (o.v || !o.once) { u = f.ou+(o.v ? went/o.stride : dt/o.secs); f.ou = u-floor(u); } u = f.mix+dt/f.mixT; f.mix = u > 1 ? 1 : u; if (u >= 1) f.old = null; }
    const l = f.layer; if (l.L && grow(l.L)) l.L = null; if (l.R && grow(l.R)) l.R = null;
    // where the head wants to go
    let x = 0, y = 0, w = 0; if (f.gazing) { const g = f.gaze, p = f.p, dx = g[0]-p[0], dz = g[2]-p[2], dy = g[1]-p[1]-(f.low ? 1.15 : 1.55)*f.size, most = f.over ? 3.2 : 1.95, a = atan2(dx, dz)-f.yaw, r = a-TAU*round(a/TAU); if (r < most && r > -most) { y = r > 1.35 ? 1.35 : r < -1.35 ? -1.35 : r; x = -atan2(dy, Math.sqrt(dx*dx+dz*dz)); x = x < -1.05 ? -1.05 : x > .6 ? .6 : x; w = 1; } } const e = 1-exp(-dt*(w ? 6 : 3)); f.gx += (x-f.gx)*e; f.gy += (y-f.gy)*e; f.gw += (w-f.gw)*e; fadeLight(f.light);
    // leaning out of the way: there at once, back slowly
    if (f.toX !== 0 || f.toZ !== 0 || f.leanX !== 0 || f.leanZ !== 0) { const away = f.toX !== 0 || f.toZ !== 0, q = 1-exp(-dt*(away ? 13 : 4.5)); f.leanX += (f.toX-f.leanX)*q; f.leanZ += (f.toZ-f.leanZ)*q; if (!away && abs(f.leanX)+abs(f.leanZ) < .003) f.leanX = f.leanZ = 0; }
  };
  const tilts = [0, 0, 0], frameOf = (t, o) => { const v = t ?? tilts, x = v[0], y = v[1], z = v[2], cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z); o[0] = cy*cz+sy*sx*sz; o[1] = -cy*sz+sy*sx*cz; o[2] = sy*cx; o[4] = cx*sz; o[5] = cx*cz; o[6] = -sx; o[8] = -sy*cz+cy*sx*sz; o[9] = sy*sz+cy*sx*cz; o[10] = cy*cx; };
  const mid = [.1, .1, .1], tiltFor = (f, s) => { const a = s === 'M' ? f.layer.L : f.layer[s]; return (a && a.w > .4 ? a.c.tilt?.[s] : null) ?? f.clip?.tilt?.[s] ?? null; };
  const rod3 = [0, 1.62, .02];
  const held = (f, k, i, o) => {
    const thing = f.hold[k]; if (!thing) return; const p = i === 0 ? f.palmL : i === 1 ? f.palmR : mid; if (i === 2) for (let q = 0; q < 3; q++) mid[q] = (f.palmL[q]+f.palmR[q])/2; frameOf(tiltFor(f, k), M);
    if (thing === 'broom') { const x = f.palmL[0]-f.palmR[0], y = f.palmL[1]-f.palmR[1], z = f.palmL[2]-f.palmR[2], n = 1/(Math.sqrt(x*x+y*y+z*z)+1e-4), uy = y*n, ux = x*n, uz = z*n, g = 1/(Math.sqrt(uy*uy+ux*ux)+1e-4), rx = uy*g, ry = -ux*g; M[0] = rx; M[4] = ry; M[8] = 0; M[1] = ux; M[5] = uy; M[9] = uz; M[2] = ry*uz; M[6] = -rx*uz; M[10] = rx*uy-ry*ux; }
    M[3] = p[0]; M[7] = p[1]; M[11] = p[2]; R.rows.set(M, o+(20+i)*12);
  };
  // colours, light and the rest, the same for people and for things that stand
  const paint = (f, o, screen) => {
    const O = R.rows, L = f.light, n = L.now; O.set(f.colours, o+COLOUR); O[o+SKY] = n[0]; O[o+SKY+1] = n[1]; O[o+SKY+2] = n[2]; O[o+SKY+3] = n[3]; O[o+LAMP] = n[4]; O[o+LAMP+1] = n[5]; O[o+LAMP+2] = n[6]; O[o+LAMP+3] = n[7]; O[o+LEAN] = n[8]; O[o+LEAN+1] = n[9]; O[o+LEAN+2] = n[10]; O[o+MISC] = f.seed; O[o+MISC+1] = f.wet; O[o+MISC+2] = screen;
    for (let i = 0; i < 2; i++) { const q = o+SPOT+i*8, w = L.lamp[i], k = w ? w.power*w.gain*L.k[i] : 0; if (k > .001) { O[q] = w.p[0]; O[q+1] = w.p[1]; O[q+2] = w.p[2]; O[q+3] = w.r; O[q+4] = w.color[0]*k; O[q+5] = w.color[1]*k; O[q+6] = w.color[2]*k; } else O[q+3] = 0; }
  };
  const lodOf = (l, lod) => l[lod < l.length ? lod : l.length-1], hand = (f, k, row, lod) => { const t = f.hold[k], x = f.hands[k][grips(t) || k === 'R' && f.hold.B === 'cart' ? 1 : 0]; if (x) R.add(row, lodOf(x, lod), lod === 0); }, carry = (name, row, lod) => { if (!name) return; const t = things[name]; if (t && !(lod > 1 && t.small)) R.add(row, lodOf(t, lod), lod === 0); };
  // where the body is, this very frame
  S.place = (f, row) => { const O = R.roots, o = row*8, p = f.p, s = f.size, a = f.yaw; O[o] = p[0]; O[o+1] = p[1]; O[o+2] = p[2]; O[o+3] = f.fade; O[o+4] = cos(a)*s; O[o+5] = sin(a)*s; O[o+6] = s; };
  // the limbs, what the hands hold, colours and light
  S.pose = (f, row) => {
    if (f.thing) { const O = R.rows, o = row*STRIDE; O.fill(0, o, o+12); O[o] = O[o+5] = O[o+10] = 1; paint(f, o, 1); return; }
    if (!f.clip) f.play('stand'); f.drawn = true; const o = row*STRIDE, H = f.hold; table(f, false);
    if (f.old) { table(f, true); const k = f.mix*f.mix*(3-2*f.mix); for (let q = 0; q < FULL; q++) T[q] = T2[q]+(T[q]-T2[q])*k; }
    const l = f.layer.L, r = f.layer.R; if (l) { if (l.under) arm(l.under, 0); arm(l, 0); } if (r) { if (r.under) arm(r.under, 1); arm(r, 1); }
    if (f.leanX !== 0 || f.leanZ !== 0) { V2[0] = f.leanZ*.55; V2[1] = f.leanX*.55; tip(BODY); V2[0] = f.leanZ*.45; V2[1] = f.leanX*.45; tip(UP); }
    if (f.gw > .02) { const x = f.gx*f.gw, y = f.gy*f.gw, far = y > .5 || y < -.5; if (far || x < -.3) { V2[0] = x < -.3 ? (x+.3)*.35 : 0; V2[1] = y > 1.42 ? .4 : y < -1.42 ? -.4 : y*.28; turn(UP); } const k = far ? .72 : 1; V2[0] = x*.4; V2[1] = y*k*.4; turn(NECK); V2[0] = x*.5; V2[1] = y*k*.6; turn(HEAD); }
    R.rows.set(T, o);
    point(8, rod.L, f.palmL); point(11, rod.R, f.palmR); point(5, rod3, f.head);
    // things in the hands stay upright and lean as the clip says. A broom lies along both hands
    held(f, 'L', 0, o); held(f, 'R', 1, o); held(f, 'M', 2, o);
    if (H.B === 'wheelchair' || H.B === 'cart') { const a = f.roll; M.fill(0); M[0] = 1; M[5] = cos(a); M[6] = -sin(a); M[9] = sin(a); M[10] = cos(a); M[7] = H.B === 'cart' ? .205 : .306; M[11] = H.B === 'cart' ? .72 : -.02; R.rows.set(M, o+23*12); }
    paint(f, o, f.screen);
  };
  // lod: 0 close, 1 to 30 m, 2 beyond. cast: throws a moon shadow. dark: has the soft patch under the feet
  S.dress = (f, row, lod, cast, dark) => {
    const H = f.hold, p = f.p, P = f.pieces, close = lod === 0; for (let i = 0; i < P.length; i++) R.add(row, lodOf(P[i], lod), close); if (f.hands) { if (lod > 1 && kit.farHands) R.add(row, kit.farHands, false); else { hand(f, 'L', row, lod); hand(f, 'R', row, lod); } } carry(H.L, row, lod); carry(H.R, row, lod); carry(H.M, row, lod); carry(H.B, row, lod);
    if (cast) { for (let i = 0; i < P.length; i++) R.cast(row, P[i][P[i].length-1]); if (H.R === 'umbrella') R.cast(row, things.umbrella[things.umbrella.length-1]); }
    if (!dark) return; const d = R.patch(); if (d < 0) return; const w = f.low ? .42 : .30, sx = f.light.sx, sz = f.light.sz, S = R.patches, h = Math.sqrt(sx*sx+sz*sz), long = abs(sx)+abs(sz) > .01; S[d] = p[0]+sx*.55; S[d+1] = p[1]+.012; S[d+2] = p[2]+sz*.55; S[d+3] = (f.low ? .74 : .88)*min(1, f.fade); S[d+4] = long ? sx*.55+w*sx/h : w; S[d+5] = long ? sz*.55+w*sz/h : 0; S[d+6] = w;
  };
  S.put = (f, row, lod, cast) => { S.pose(f, row); S.place(f, row); S.dress(f, row, lod, cast, true); };
  // a thing that stands by itself: a stool, a table, a ladder. It has one bone
  S.stand = (f, row, lod) => { const t = things[f.thing], p = f.p; if (t) R.add(row, lodOf(t, lod), lod === 0); if (f.shade) { const d = R.patch(), S = R.patches; if (d >= 0) { S[d] = p[0]; S[d+1] = p[1]+.012; S[d+2] = p[2]; S[d+3] = .5*f.fade; S[d+4] = f.shade; S[d+5] = 0; S[d+6] = f.shade; } } };
  S.fadeLight = fadeLight; return S;
}
