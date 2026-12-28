// One person as numbers: which clip they are in, what their arms do on top of it, where they look, what light falls on them; written into a row of draw.js.
//   const f = stage.make({ build, parts, colours, height });  f.play('talk'); f.arms('R', 'umbrella'); f.gaze = [x, y, z] | null; f.hold.R = 'umbrella';
//   stage.pose(f, dt)   advances it. stage.put(f, row, far)   writes the row and asks for the pieces
import { clamp } from '../engine/math.js';
import { grips } from './looks.js';
import { STRIDE, COLOUR, SKY, LAMP, LEAN, MISC, SPOT } from './draw.js';
const hypot = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot is many times slower
const FULL = 240, CHEST = 36, T = new Float32Array(FULL), T2 = new Float32Array(FULL), M = new Float32Array(12), { sin, cos, min, max, abs, floor, exp, atan2 } = Math;
const MIDS = new Set(['parcel', 'tray', 'news', 'squeezebox']), LEFTS = new Set(['bowl', 'sack', 'cards', 'torch']);
export const slotOf = thing => MIDS.has(thing) ? 'M' : LEFTS.has(thing) ? 'L' : 'R';

export function createStage(W, R, bake, kit) {
  const J = kit.joints.flat(), rod = kit.rod ?? { L: [.522, .935, .056], R: [-.522, .935, .056] }, parts = kit.pieces, things = kit.things, S = { parts, things };
  // ---- light. The probes at the chest, the two best lamps that can be seen from there, and everything else as one colour with a direction
  const SM = new Float32Array(13), P = [0, 0, 0], end = [0, 0, 0], best = Array.from({ length: 5 }, () => ({ l: null, e: 0 })); let nb = 0, ax = 0, ay = 0, az = 0;
  const lamp = l => { if (l.power < .02) return; const x = l.p[0]-ax, y = l.p[1]-ay, z = l.p[2]-az, q = x*x+y*y+z*z, r2 = l.r*l.r; if (q >= r2) return; const w = 1-q*q/(r2*r2), e = l.power*l.gain*w*w/(q+.6)*(l.color[0]+l.color[1]+l.color[2]); let i = nb < 5 ? nb++ : 4; if (nb === 5 && i === 4 && best[4].l && best[4].e >= e) return; while (i > 0 && best[i-1].e < e) { best[i].l = best[i-1].l; best[i].e = best[i-1].e; i--; } best[i].l = l; best[i].e = e; };
  const seen = l => { const x = l.p[0]-ax, y = l.p[1]-ay, z = l.p[2]-az, k = max(0, 1-.55/max(hypot(x, y, z), .01)); end[0] = ax+x*k; end[1] = ay+y*k; end[2] = az+z*k; return W.light.clear(P, end); };
  S.relight = f => {
    const L = f.light; ax = P[0] = f.p[0]; ay = P[1] = f.p[1]+(f.low ? .8 : 1.25); az = P[2] = f.p[2]; nb = 0; for (const b of best) { b.l = null; b.e = 0; } W.city.eachLamp(P, 18, lamp); const to = L.to; let a = null, b = null, r = 0, g = 0, bl = 0, dx = 0, dy = 0, dz = 0;
    for (let i = 0; i < nb; i++) { const l = best[i].l, ok = i < 4 ? seen(l) : .5; if (!ok) continue; if (!a) { a = l; continue; } if (!b) { b = l; continue; } const x = l.p[0]-ax, y = l.p[1]-ay, z = l.p[2]-az, q = 1/(hypot(x, y, z)+.01), e = best[i].e*.3183*ok, s = l.color[0]+l.color[1]+l.color[2]; r += l.color[0]/s*e; g += l.color[1]/s*e; bl += l.color[2]/s*e; dx += x*q*e; dy += y*q*e; dz += z*q*e; }
    if (W.light.sample(P, SM)) { const m = SM[6]+SM[7]+SM[8]; to[0] = SM[0]; to[1] = SM[1]; to[2] = SM[2]; to[3] = SM[12]; to[7] = min(1, hypot(SM[3], SM[4], SM[5])); r += SM[6]; g += SM[7]; bl += SM[8]; dx += SM[9]*m; dy += SM[10]*m; dz += SM[11]*m; } else { for (let i = 0; i < 3; i++) to[i] = W.light.skyCol[i]*2.4; to[3] = 1; to[7] = .4; }
    const t = r+g+bl, i = t > 1e-6 ? 1/t : 0; to[4] = r; to[5] = g; to[6] = bl; to[8] = dx*i; to[9] = dy*i; to[10] = dz*i; L.want[0] = a; L.want[1] = b;
    // the main light throws the shadow
    let sx = to[8]*t, sz = to[10]*t; for (const l of L.want) if (l) { const x = ax-l.p[0], y = max(.6, l.p[1]-ay), z = az-l.p[2], h = hypot(x, z)+.01, e = l.power*l.gain/(h*h+y*y+1), k = min(1.2, 1.1/y*h)*e; sx -= x/h*k; sz -= z/h*k; } const q = hypot(sx, sz), n = q > 1e-4 ? min(.42, q*1.2)/q : 0; L.sx = -sx*n; L.sz = -sz*n; if (!L.on) { L.on = true; L.now.set(to); for (let s = 0; s < 2; s++) { L.lamp[s] = L.want[s]; L.k[s] = L.want[s] ? 1 : 0; } }
  };
  const fadeLight = (L, dt) => { const e = 1-exp(-dt*5), a = L.now, b = L.to; for (let i = 0; i < 11; i++) a[i] += (b[i]-a[i])*e; for (let s = 0; s < 2; s++) { const l = L.lamp[s], keep = l && (L.want[0] === l || L.want[1] === l); if (keep) L.k[s] += (1-L.k[s])*e; else if (l && L.k[s] > .03) L.k[s] -= L.k[s]*e*1.6; else { const o = L.lamp[1-s]; L.lamp[s] = L.want[0] && L.want[0] !== o ? L.want[0] : L.want[1] && L.want[1] !== o ? L.want[1] : null; L.k[s] = 0; } } };

  // ---- a person
  S.make = ({ build = 'average', pieces, colours, size = 1, props = {} }) => {
    const f = { p: [0, 0, 0], yaw: 0, build, size, pieces, colours, hold: { L: null, R: null, M: null, B: null, ...props }, gaze: null, gx: 0, gy: 0, gw: 0, wet: 0, screen: 0, fade: 1, low: false, drawn: false, seed: Math.random(), stoop: 0, roll: 0, palmL: [0, 0, 0], palmR: [0, 0, 0], head: [0, 1.6, 0],
      clip: null, u: 0, old: null, ou: 0, mix: 1, mixT: .3, rate: 1, layer: { L: null, R: null }, light: { now: new Float32Array(12), to: new Float32Array(12), lamp: [null, null], want: [null, null], k: [0, 0], on: false, sx: 0, sz: 0 } };
    f.play = (name, { mix = .32, at = null, rate = 1 } = {}) => { f.rate = rate; if (f.clip?.name === name) return f; const c = bake.get(f.build, name); if (f.clip && f.drawn) { f.old = f.clip; f.ou = f.u; f.mix = 0; f.mixT = mix; } const phase = f.clip?.v && c.v ? f.u : at ?? (c.once ? 0 : f.seed*7.31%1); f.clip = c; f.u = phase; return f; };
    f.arms = (side, name, speed = 5) => { const l = f.layer[side]; if (!name) { if (l) l.to = 0; return f; } const c = bake.get(f.build, name); if (l && l.c === c) { l.to = 1; return f; } f.layer[side] = { c, u: f.seed*3.7%1, w: l ? l.w*.4 : 0, to: 1, speed, under: l && l.w > .3 ? l : null }; return f; };
    return f.play('stand');      // nobody is ever without a pose, not even in the frame in which they are made; the first real one replaces it without a blend
  };
  // which way the two-handed layers go on both arms
  const table = (c, u, o) => { const n = c.n, x = c.once ? clamp(u)*(n-1) : u*n, i = min(n-1, floor(x)), k = x-i, j = c.once ? min(n-1, i+1) : (i+1)%n, a = i*FULL, b = j*FULL, F = c.F; for (let q = 0; q < FULL; q++) { const v = F[a+q]; o[q] = v+(F[b+q]-v)*k; } };
  const arm = (l, side) => { const c = l.c, n = c.n, x = l.u*n, i = min(n-1, floor(x)), k = x-i, j = (i+1)%n, s = side ? 36 : 0, a = i*72+s, b = j*72+s, F = c.rel, to = side ? 108 : 72, w = l.w; for (let e = 0; e < 36; e += 12) for (let r = 0; r < 12; r += 4) { const c0 = T[CHEST+r], c1 = T[CHEST+r+1], c2 = T[CHEST+r+2]; for (let q = 0; q < 4; q++) { const f0 = F[a+e+q]+(F[b+e+q]-F[a+e+q])*k, f1 = F[a+e+4+q]+(F[b+e+4+q]-F[a+e+4+q])*k, f2 = F[a+e+8+q]+(F[b+e+8+q]-F[a+e+8+q])*k, v = c0*f0+c1*f1+c2*f2+(q === 3 ? T[CHEST+r+3] : 0), d = to+e+r+q; T[d] += (v-T[d])*w; } } };
  // turn bones a..b (and what hangs on them) about a joint: x forward, y to the left, in body space
  const turn = (list, joint, x, y) => { const o = joint*12, j = joint*3, px = T[o]*J[j]+T[o+1]*J[j+1]+T[o+2]*J[j+2]+T[o+3], py = T[o+4]*J[j]+T[o+5]*J[j+1]+T[o+6]*J[j+2]+T[o+7], pz = T[o+8]*J[j]+T[o+9]*J[j+1]+T[o+10]*J[j+2]+T[o+11], cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y); for (const b of list) { const d = b*12; for (let q = 0; q < 4; q++) { const t = q === 3, X = T[d+q]-(t ? px : 0), Y = T[d+4+q]-(t ? py : 0), Z = T[d+8+q]-(t ? pz : 0), y1 = Y*cx-Z*sx, z1 = Y*sx+Z*cx; T[d+q] = X*cy+z1*sy+(t ? px : 0); T[d+4+q] = y1+(t ? py : 0); T[d+8+q] = -X*sy+z1*cy+(t ? pz : 0); } } };
  const HEAD = [5], NECK = [4, 5], UP = [3, 4, 5, 6, 7, 8, 9, 10, 11], point = (b, v, o) => { const d = b*12; for (let r = 0; r < 3; r++) o[r] = T[d+r*4]*v[0]+T[d+r*4+1]*v[1]+T[d+r*4+2]*v[2]+T[d+r*4+3]; return o; };
  // time goes on for clips and layers. far people skip this work until they are drawn again
  S.advance = (f, dt, gone = 0) => {
    const c = f.clip; if (!c) return; if (c.v) f.u = (f.u+gone/(c.stride*f.size))%1; else if (c.once) f.u = min(1, f.u+dt*f.rate/c.secs); else f.u = (f.u+dt*f.rate/c.secs)%1;
    if (f.old) { const o = f.old; if (o.v) f.ou = (f.ou+gone/(o.stride*f.size))%1; else if (!o.once) f.ou = (f.ou+dt/o.secs)%1; f.mix += dt/f.mixT; if (f.mix >= 1) { f.mix = 1; f.old = null; } }
    for (const s in f.layer) { const l = f.layer[s]; if (!l) continue; l.u = (l.u+dt/l.c.secs)%1; l.w += clamp(l.to-l.w, -dt*l.speed, dt*l.speed); if (l.under && l.w > .98) l.under = null; if (l.w <= 0 && !l.to) f.layer[s] = null; }
    // where the head wants to go
    let x = 0, y = 0, w = 0; if (f.gaze) { const dx = f.gaze[0]-f.p[0], dz = f.gaze[2]-f.p[2], dy = f.gaze[1]-f.p[1]-1.55*f.size, a = atan2(dx, dz)-f.yaw, r = atan2(sin(a), cos(a)); if (abs(r) < 1.95) { y = clamp(r, -1.35, 1.35); x = clamp(-atan2(dy, hypot(dx, dz)), -1.05, .6); w = 1; } } const e = 1-exp(-dt*(w ? 6 : 3)); f.gx += (x-f.gx)*e; f.gy += (y-f.gy)*e; f.gw += (w-f.gw)*e; fadeLight(f.light, dt);
  };
  const tilts = [0, 0, 0], frameOf = (t, o) => { const [x, y, z] = t ?? tilts, cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z); o[0] = cy*cz+sy*sx*sz; o[1] = -cy*sz+sy*sx*cz; o[2] = sy*cx; o[4] = cx*sz; o[5] = cx*cz; o[6] = -sx; o[8] = -sy*cz+cy*sx*sz; o[9] = sy*sz+cy*sx*cz; o[10] = cy*cx; };
  const mid = [0, 0, 0], tiltFor = (f, s) => { const a = s === 'M' ? f.layer.L : f.layer[s]; return (a && a.w > .4 ? a.c.tilt?.[s] : null) ?? f.clip?.tilt?.[s] ?? null; };
  // ---- everything about one person into the row. dist picks the level of detail
  S.put = (f, row, lod, cast) => {
    if (!f.clip) f.play('stand'); f.drawn = true;
    const O = R.rows, o = row*STRIDE, c = f.clip, s = f.size, cy = cos(f.yaw)*s, sy = sin(f.yaw)*s, [px, py, pz] = f.p; table(c, f.u, T);
    if (f.old) { table(f.old, f.ou, T2); const k = f.mix*f.mix*(3-2*f.mix); for (let q = 0; q < FULL; q++) T[q] = T2[q]+(T[q]-T2[q])*k; }
    const l = f.layer.L, r = f.layer.R; if (l) { if (l.under) arm(l.under, 0); arm(l, 0); } if (r) { if (r.under) arm(r.under, 1); arm(r, 1); }
    if (f.gw > .02) { const x = f.gx*f.gw, y = f.gy*f.gw; if (abs(y) > .5 || x < -.3) turn(UP, 3, x < -.3 ? (x+.3)*.35 : 0, clamp(y*.28, -.4, .4)); const k = abs(y) > .5 ? .72 : 1; turn(NECK, 4, x*.4, y*k*.4); turn(HEAD, 5, x*.5, y*k*.6); }
    const world = (d, X, Y, Z, W4, to) => { for (let q = 0; q < 4; q++) { const a = d[X+q], b = d[Z+q], t = q === 3; to[W4+q] = cy*a+sy*b+(t ? px : 0); to[W4+4+q] = s*d[Y+q]+(t ? py : 0); to[W4+8+q] = -sy*a+cy*b+(t ? pz : 0); } };
    for (let b = 0; b < 20; b++) world(T, b*12, b*12+4, b*12+8, o+b*12, O);
    point(8, rod.L, f.palmL); point(11, rod.R, f.palmR); point(5, [0, 1.62, .02], f.head);
    // things in the hands stay upright and lean as the clip says. A broom lies along both hands
    const H = f.hold; for (let i = 0; i < 3; i++) { const k = 'LRM'[i]; if (!H[k]) continue; const p = i === 0 ? f.palmL : i === 1 ? f.palmR : mid; if (i === 2) for (let q = 0; q < 3; q++) mid[q] = (f.palmL[q]+f.palmR[q])/2; frameOf(tiltFor(f, k), M);
      if (H[k] === 'broom') { const x = f.palmL[0]-f.palmR[0], y = f.palmL[1]-f.palmR[1], z = f.palmL[2]-f.palmR[2], n = 1/(hypot(x, y, z)+1e-4), uy = y*n, ux = x*n, uz = z*n, g = 1/(hypot(uy, ux)+1e-4), rx = uy*g, ry = -ux*g; M[0] = rx; M[4] = ry; M[8] = 0; M[1] = ux; M[5] = uy; M[9] = uz; M[2] = ry*uz; M[6] = -rx*uz; M[10] = rx*uy-ry*ux; }
      M[3] = p[0]; M[7] = p[1]; M[11] = p[2]; world(M, 0, 4, 8, o+(20+i)*12, O); }
    if (H.B === 'wheelchair' || H.B === 'cart') { const a = f.roll, y = H.B === 'cart' ? .205 : .306, z = H.B === 'cart' ? .72 : -.02; M.fill(0); M[0] = 1; M[5] = cos(a); M[6] = -sin(a); M[9] = sin(a); M[10] = cos(a); M[7] = y; M[11] = z; world(M, 0, 4, 8, o+23*12, O); }
    O.set(f.colours, o+COLOUR); const L = f.light, n = L.now; O[o+SKY] = n[0]; O[o+SKY+1] = n[1]; O[o+SKY+2] = n[2]; O[o+SKY+3] = n[3]; O[o+LAMP] = n[4]; O[o+LAMP+1] = n[5]; O[o+LAMP+2] = n[6]; O[o+LAMP+3] = n[7]; O[o+LEAN] = n[8]; O[o+LEAN+1] = n[9]; O[o+LEAN+2] = n[10]; O[o+MISC] = f.seed; O[o+MISC+1] = f.wet; O[o+MISC+2] = f.screen; O[o+MISC+3] = f.fade;
    for (let i = 0; i < 2; i++) { const q = o+SPOT+i*8, w = L.lamp[i], k = w ? w.power*w.gain*L.k[i] : 0; O[q+3] = k > .001 ? w.r : 0; if (k > .001) { O[q] = w.p[0]; O[q+1] = w.p[1]; O[q+2] = w.p[2]; O[q+4] = w.color[0]*k; O[q+5] = w.color[1]*k; O[q+6] = w.color[2]*k; } }
    for (const x of f.pieces) R.add(row, x[min(lod, x.length-1)]); if (f.hands) for (const k of ['L', 'R']) { const x = f.hands[k][grips(H[k]) || k === 'R' && H.B === 'cart' ? 1 : 0]; if (x) R.add(row, x[min(lod, x.length-1)]); } for (const k in H) if (H[k]) { const t = things[H[k]]; if (t) { if (lod > 0 && t.length === 2 && lod > 1) continue; R.add(row, t[min(lod, t.length-1)]); } }
    if (cast) { for (const x of f.pieces) R.cast(row, x[x.length-1]); if (H.R === 'umbrella') R.cast(row, things.umbrella[things.umbrella.length-1]); }
    const w = f.low ? .42 : .30; R.shade(px+L.sx*.55, py+.012, pz+L.sz*.55, (f.low ? .74 : .88)*min(1, f.fade), abs(L.sx)+abs(L.sz) > .01 ? L.sx*.55+Math.sign(L.sx || 1)*w*abs(L.sx)/(hypot(L.sx, L.sz)) : w, abs(L.sx)+abs(L.sz) > .01 ? L.sz*.55+Math.sign(L.sz || 1)*w*abs(L.sz)/(hypot(L.sx, L.sz)) : 0, w);
  };
  // a thing that stands by itself: a stool, a table, a ladder. Only its first bone is used
  S.stand = (f, row, lod) => { const O = R.rows, o = row*STRIDE, c = cos(f.yaw)*f.size, s = sin(f.yaw)*f.size; O.fill(0, o, o+12); O[o] = c; O[o+2] = s; O[o+3] = f.p[0]; O[o+5] = f.size; O[o+7] = f.p[1]; O[o+8] = -s; O[o+10] = c; O[o+11] = f.p[2]; O.set(f.colours, o+COLOUR); const L = f.light, n = L.now; O[o+SKY] = n[0]; O[o+SKY+1] = n[1]; O[o+SKY+2] = n[2]; O[o+SKY+3] = n[3]; O[o+LAMP] = n[4]; O[o+LAMP+1] = n[5]; O[o+LAMP+2] = n[6]; O[o+LAMP+3] = n[7]; O[o+LEAN] = n[8]; O[o+LEAN+1] = n[9]; O[o+LEAN+2] = n[10]; O[o+MISC] = f.seed; O[o+MISC+1] = f.wet; O[o+MISC+2] = 1; O[o+MISC+3] = f.fade;
    for (let i = 0; i < 2; i++) { const q = o+SPOT+i*8, w = L.lamp[i], k = w ? w.power*w.gain*L.k[i] : 0; O[q+3] = k > .001 ? w.r : 0; if (k > .001) { O[q] = w.p[0]; O[q+1] = w.p[1]; O[q+2] = w.p[2]; O[q+4] = w.color[0]*k; O[q+5] = w.color[1]*k; O[q+6] = w.color[2]*k; } } const t = things[f.thing]; if (t) R.add(row, t[min(lod, t.length-1)]); if (f.shade) R.shade(f.p[0], f.p[1]+.012, f.p[2], .5*f.fade, f.shade, 0, f.shade); };
  S.fadeLight = fadeLight; return S;
}
