// A cape of stiff boards, and what it does by itself: hang, stand open in the glide, lie flat on him in a dive, trail as one tail while the line pulls him up, snap open at the top. The springs are parts/cloth.js.
//   const K = (await X.part('cape')).make([['cape1A', 'cape1B'], ..] from his left to his right, { tip: .50, back: .08, fan: .35, arch: .26, corner: [.39, .50, -.22], ...for cloth.js })
//     tip: metres from the last joint to the hem, one number or one for each board     fan: how far the outermost board swings out in the glide (radians)     arch: how much the outer boards hang below the middle there, so that it is a bow and not a line from behind
//     corner: the lower outer corner of the outermost board on his left, at rest (or [left, right], if the hem is not even): his light trails begin there
//   K.on() from dress     K.update(dt, own)  every step; own: 0, or 3 shut round him, 4 thrown open, asked for by the suit     K.flick()  it turns something aside     K.trail(i, out) for wear.trail     K.mode, K.real
const OPEN = 1, DIVE = 2, SHUT = 3, WIDE = 4, TAIL = 5;
export default async (W, X) => { const cloth = await X.part('cloth'), P = {};
  P.make = (names, o = {}) => { const n = names.length, tip = o.tip ?? .5, fan = o.fan ?? .35, arch = o.arch ?? .26, C = o.corner && (Array.isArray(o.corner[0]) ? o.corner : [o.corner, [-o.corner[0], o.corner[1], o.corner[2]]]), c = cloth.make(names.map((l, i) => ({ names: l, tip: Array.isArray(tip) ? tip[i] : tip, back: o.back ?? .08 })), { g: 11, air: 3.4, lift: .32, bend: .5, top: -.42, pair: .09, floor: true, ...o }), K = { mode: 0, cloth: c, get real() { return c.real; } }, T = new Float64Array(2);      // T: 0 how long in this mode, 1 how long it still turns aside
    K.on = () => c.on(); K.flick = (t = .4) => { T[1] = t; };
    K.update = (dt, own = 0) => { const H = X.H, st = H.state, now = own ? own : H.crest > .15 ? WIDE : H.gliding ? OPEN : H.reel > .1 ? TAIL : st === 'dive' || H.v[1] < -30 ? DIVE : H.charge > .1 || H.launching > 0 || H.v[1] > 12 ? TAIL : 0; T[1] = Math.max(0, T[1]-dt);
      if (now !== K.mode) { if (now === OPEN && K.mode !== WIDE || now === WIDE && !own) X.sound('fold', { p: H.p, gain: .8, rate: .85 }); if (now === DIVE) { X.sound('clamp', { p: H.p, gain: .8, rate: 1.4, after: .09 }); X.sound('slab', { p: H.p, gain: .30, rate: 1.7, after: .09 }); } K.mode = now; T[0] = 0; } T[0] += dt; if (!c.real) return;
      // every step from board to board the same; the outer ones move a moment after the middle, and there is a small bounce when they slam
      for (let i = 0; i < n; i++) { const u = n > 1 ? 1-2*i/(n-1) : 0, late = T[0]-Math.abs(u)*.054, k = late < 0 ? 0 : 1;
        if (now === OPEN) { const a = u*fan; c.want(i, Math.sin(a), -Math.cos(a), -.18+arch*u*u, k*.93); c.fold(i, .14); } else if (now === DIVE || now === TAIL) { const a = u*(late > .09 && late < .15 ? .048 : -.04), up = now === TAIL && H.v[1] > 4 && !(H.reel > .1); c.want(i, Math.sin(a), -Math.cos(a), up ? -.42 : -.05, k*(late < .2 ? 1 : .85));      // up: on the way up his chest leans far back, and boards that followed it would run through his legs
         c.fold(i, 0); }
        else if (now === SHUT) { const a = u*2.3; c.want(i, Math.sin(a)*1.1, -.75, -Math.cos(a)*.9, .95); c.fold(i, 0); } else if (now === WIDE) { c.want(i, u*1.2, -.35, -.75, .95); c.fold(i, 0); } else if (T[1] > 0) { c.want(i, u*.6, -.8, -.5, .7); c.fold(i, .1); } else { c.want(i, u*.116, -1, -.06, .12); c.fold(i, 0); } } };
    // it asks for his bones of this picture itself, otherwise the point would be where the cape was a picture ago
    K.trail = (i, out) => { const l = c.list[i ? n-1 : 0]; if (!C || !c.real || l.new || K.mode !== OPEN && K.mode !== TAIL && K.mode !== WIDE) return false; if (X.H.body) W.figures.matrices(X.H); const m = l.e[l.e.length-1].m, q = C[i ? 1 : 0]; for (let k = 0; k < 3; k++) out[k] = m[k]*q[0]+m[4+k]*q[1]+m[8+k]*q[2]+m[12+k]; return true; };
    return K; };
  return P; };
