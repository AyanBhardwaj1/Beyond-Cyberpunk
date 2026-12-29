// A place where they lose him: smoke, whiteout, or plain dark. One at a time, eight seconds or so; nothing is made while it lasts.
//   const V = await X.part('smoke');   V.fill(p, o)   o is one fixed object of the suit, only read:
//     r 10, high 5   how far out, and up and down      secs 8      cloud 0: none, only the not-seeing. 1: one great cloud that comes down from above, a single layer however he stands in it. 2..7: small ones, every layer costs again, and from inside up to five lie over each other: only for small places      color [r, g, b] of the clouds
//     seen .12       how visible he is in it           out 0..1    how much of their torches is left in it
//   V.lit  1 as a rule; more: the whole cloud is that much brighter in this step, like weather with light in it. Set it again whenever it changes
//   V.thin(secs)  it goes sooner, in so many seconds      V.covers(p) -> bool   V.left   seconds still to go   V.count   how many it holds now   V.stop()
// Who stands in it is blind and has no nerve. Two exceptions, so that a fight stays one: the big ones feel their way every other moment, and whoever he has just hit knows for a second where that came from.
import { clamp } from '../../engine/math.js';
import { hyp } from './len.js';
const MOST = 12, AROUND = 1.0472, KNOWS = 1.1, NEAR = 3.2;
export default (W, X) => {
  const { H } = X, st = new Float64Array(12), mid = [0, 0, 0], at = [0, 0, 0], held = new Array(MOST).fill(null), look = { color: [1, 1, 1], seed: 0 }, tone = [1, 1, 1], V = { left: 0, count: 0, lit: 1, stats: { blinded: 0, filled: 0 } };      // st: 0 seconds in, 1 till the next look round, 2 reach, 3 height, 4 length, 5 clouds, 6 seen in it, 7 seen before, 8 torches
  let suit = null;
  const visible = in_ => { if (suit) suit.seen = in_ ? st[6] : st[7]; };
  V.covers = p => V.left > 0 && Math.abs(p[1]-mid[1]) < st[3] && hyp(p[0]-mid[0], p[2]-mid[2]) < st[2];
  V.fill = (p, o) => { V.stop(); mid[0] = p[0]; mid[1] = p[1]; mid[2] = p[2]; st[0] = st[1] = 0; st[2] = o.r ?? 10; st[3] = o.high ?? 5; st[4] = o.secs ?? 8; st[5] = Math.min(7, o.cloud ?? 0); st[6] = o.seen ?? .12; st[8] = o.out ?? 1; V.left = st[4]; V.lit = 1; if (o.color) for (let i = 0; i < 3; i++) tone[i] = o.color[i]; suit = H.suit; st[7] = suit?.seen ?? 1; V.stats.filled++; };
  V.stop = () => { if (suit) { visible(false); suit = null; } V.left = 0; V.count = 0; for (let i = 0; i < MOST; i++) held[i] = null; };
  V.clear = V.stop; V.thin = secs => { if (V.left > secs) { st[4] = st[0]+secs; V.left = secs; } };
  const big = a => a.figure === 'choir_brute' || a.figure === 'choir_conductor';
  // eight times a second: who stands in it
  function around() { const all = W.actors; let n = 0; visible(V.covers(H.p));
    for (let i = 0; i < all.length && n < MOST; i++) { const a = all[i]; if (a.team !== 'choir' || a.dead || a.hidden || a.foe || !V.covers(a.p)) continue; held[n++] = a; if (big(a) && (W.time+(a.n?.seed ?? 0))%3 > 1.7) continue; if (W.time-(a.hurtAt ?? -9) < KNOWS && hyp(a.p[0]-H.p[0], a.p[2]-H.p[2]) < NEAR) continue; if (!(a.blind > 0)) V.stats.blinded++; a.blind = Math.max(a.blind ?? 0, .4); if (a.n) a.n.nerves = 1; }
    V.count = n; for (; n < MOST; n++) held[n] = null; }
  // the clouds are asked for again in every step: one in the middle, the others round it
  function clouds() { const F = W.fx; if (!F?.smoke) return; const n = st[5], k = clamp(st[0]*2.2)*clamp(V.left*.9)*.95; for (let i = 0; i < 3; i++) look.color[i] = tone[i]*V.lit;
    if (n === 1) { const d = 1-clamp(st[0]*1.25), r = st[2]*.80*(.62+.38*(1-d*d)); at[0] = mid[0]; at[1] = mid[1]+1.7-r*.6+d*d*7;      // it comes down over him from above
      at[2] = mid[2]; look.seed = 40; F.smoke(at, r, k, look); return; }
    const grow = clamp(st[0]*1.9), r = st[2]*.43*(.55+.45*clamp(st[0]*1.4)); for (let i = 0; i < n; i++) { const g = i*AROUND, d = i ? st[2]*.63*grow : 0; at[0] = mid[0]+Math.sin(g)*d; at[1] = mid[1]-.3; at[2] = mid[2]+Math.cos(g)*d; look.seed = 40+i; F.smoke(at, r, k, look); } }
  V.update = dt => { if (!(V.left > 0)) return; st[0] += dt; V.left = st[4]-st[0]; if (V.left <= 0 || H.hp <= 0) { V.stop(); return; } if ((st[1] -= dt) <= 0) { st[1] = .12; around(); } if (st[8] < 1) for (let i = 0; i < V.count; i++) { const t = held[i]?.torch; if (t && t.on > st[8]) t.on = st[8]; } if (st[5]) clouds(); };
  return V;
};
