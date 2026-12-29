// Movement clips for the Choir and the people of the ward, on the Body API. All are (R, t, c), see src/body.js.
// c: phase, speed, move, turn, plus: k 0..1 (how strongly), beat 0..1 phase, pulse 1 on the beat, big (a brute), seed, side (1 or -1)
import { idle, walk, run, crouchIdle, crouchWalk, carry } from '../body.js';
import { clamp, lerp, smooth } from '../engine/math.js';
const { sin, cos, PI } = Math, bump = (x, a, b) => x <= a || x >= b ? 0 : sin((x-a)/(b-a)*PI);
const both = (R, f) => { f('L', 1); f('R', -1); };
// Clips that whole gangs run in every frame (patrol, wary, stance, circle, hunt) hand their numbers over in R.n and in P and Q: decimal numbers given to a function become garbage, see R.turn in body.js
const P = new Float64Array(3), Q = new Float64Array(3), SIDES = ['L', 'R'], FREE = [.7, -1, -.1], BIG = [.9, -.4, -.3];
export { idle, walk, run, crouchIdle, crouchWalk };

// ---- the Choir at ease: loose walk, arms low, shoulders rolling in time
export function patrol(R, t, c) {
  walk(R, t, c); const N = R.n, h = R.body.cur.hips, k = R.dim.scale, a = c.phase*2*PI, b = c.big ? 1.5 : 1, sway = cos(a-1.9), sn = sin(a+PI/2); h[0] = .030*sway*b*k; h[1] = (-.045*b+.014*cos(2*(a-1.95)))*k; h[2] = 0;
  N[0] = .05; N[1] = -.12*sn; N[2] = -.06*sway*b; R.turn('hips'); N[0] = .05*b; N[1] = .04*sn; N[2] = .04*sway*b; R.turn('spine'); N[0] = .04*b; N[1] = .15*sn; N[2] = .035*sway*b; R.turn('chest');
  for (let i = 0; i < 2; i++) { const q = (i ? 1 : -1)*cos(a-.2); N[0] = .08+.30*q; N[1] = .16*b+.05; N[2] = .22; N[3] = .34+.12*Math.max(q, 0); R.limb(SIDES[i], true); }
}
// ---- on edge: knees soft, weight low, steps placed carefully
export function wary(R, t, c) {
  walk(R, t, c); const N = R.n, h = R.body.cur.hips, k = R.dim.scale, a = c.phase*2*PI, up = cos(2*(a-1.95)), s0 = cos(a-1.9), sn = sin(a+PI/2); h[0] = .018*s0*k; h[1] = (-.105+.010*up)*k; h[2] = -.02*k;
  N[0] = .16; N[1] = -.10*sn; N[2] = -.03*s0; R.turn('hips'); N[0] = .12; N[1] = .03*sn; N[2] = .02*s0; R.turn('spine'); N[0] = .06; N[1] = .12*sn; N[2] = .02*s0; R.turn('chest'); N[0] = -.10; N[1] = N[2] = 0; R.turn('neck'); N[0] = -.20; N[1] = N[2] = 0; R.turn('head');
  for (let i = 0; i < 2; i++) { const q = (i ? 1 : -1)*cos(a-.2); N[0] = .26+.14*q; N[1] = .22; N[2] = .25; N[3] = .85+.10*q; R.limb(SIDES[i], true); }
}
// ---- fighting feet: the ready stance, bouncing on the beat, and the side step round the ring
function readyHands(R, c) {
  const N = R.n, k = R.dim.arm/.518, y = R.dim.shoulderY, p = c.pulse ?? 0, g = c.coil ?? 0; if (c.lamp) { N[0] = .35+.1*p; N[1] = .22; N[2] = .2; N[3] = .9; R.limb('L', true); return; }
  if (c.big) { P[0] = .34*k; P[1] = y-.30*k-.02*p; P[2] = .34*k; R.hand('L', P, BIG); P[0] = (-.36-.10*g)*k; P[1] = y+(-.36+.42*g)*k-.02*p; P[2] = (.28-.34*g)*k; Q[0] = -.9; Q[1] = -.4+.3*g; Q[2] = -.3; R.hand('R', P, Q); }
  else { P[0] = .17*k; P[1] = y-.10*k-.015*p; P[2] = .40*k; R.hand('L', P, FREE); P[0] = (-.15-.17*g)*k; P[1] = y+(-.20+.06*g)*k-.015*p; P[2] = (.26-.42*g)*k; Q[0] = -.8; Q[1] = -.9+.9*g; Q[2] = -.2-.5*g; R.hand('R', P, Q); }
  if (c.k !== undefined && c.k !== null && c.k !== 1) { R.ik('handL', c.k); R.ik('handR', c.k); } else { R.ik('handL', 1); R.ik('handR', 1); }
}
export function stance(R, t, c) {
  idle(R, t, c); const N = R.n, h = R.body.cur.hips, k = R.dim.scale, x = R.dim.footX, p = c.pulse ?? 0, b = c.big ? 1.35 : 1, w = sin(t*.9+(c.seed ?? 0)), g = c.coil ?? 0; h[0] = .012*w*k; h[1] = (-.115-.035*p-.075*g)*k*(c.big ? .8 : 1); h[2] = -.01*k;
  N[0] = .13+.03*p+.08*g; N[1] = -.42-.14*g; N[2] = -.01*w; R.turn('hips'); N[0] = .10+.03*p+.07*g; N[1] = .08-.12*g; N[2] = 0; R.turn('spine'); N[0] = .08+.02*sin(t*1.6)+.06*g; N[1] = .20-.38*g; N[2] = .01*w; R.turn('chest'); N[0] = -.08; N[1] = .06; N[2] = 0; R.turn('neck'); N[0] = -.13-.03*p; N[1] = .08; N[2] = 0; R.turn('head');
  P[0] = x*1.15*b; P[1] = 0; P[2] = .20*k; N[0] = 0; N[1] = .02; R.step('L', P); P[0] = -x*1.40*b; P[2] = -.20*k; N[0] = .16+.10*p; N[1] = -.62; R.step('R', P); readyHands(R, c);
}
export function circle(R, t, c) {
  walk(R, t, c); const N = R.n, h = R.body.cur.hips, k = R.dim.scale, a = c.phase*2*PI, s0 = cos(a-1.9), up = cos(2*(a-1.95)), mx = c.move ? c.move[0] : 0, g = c.coil ?? 0; h[0] = .02*s0*k; h[1] = (-.105+.016*up-.075*g)*k*(c.big ? .8 : 1); h[2] = -.01*k;
  N[0] = .13+.08*g; N[1] = -.16+.10*mx; N[2] = -.03*s0-.05*mx; R.turn('hips'); N[0] = .10+.07*g; N[1] = .06-.12*g; N[2] = .02*s0; R.turn('spine'); N[0] = .08+.06*g; N[1] = .10-.08*mx-.38*g; N[2] = .02*s0+.03*mx; R.turn('chest'); N[0] = -.08; N[1] = .03; N[2] = 0; R.turn('neck'); N[0] = -.14; N[1] = .04; N[2] = 0; R.turn('head'); readyHands(R, c);
}
export function hunt(R, t, c) {
  run(R, t, c); if (!c.big) return; const N = R.n, a = c.phase*2*PI; for (let i = 0; i < 2; i++) { const q = (i ? 1 : -1)*cos(a-.3); N[0] = .05+.55*q; N[1] = .42; N[2] = .2; N[3] = 1.05+.25*q; R.limb(SIDES[i], true); } N[0] = .16; N[1] = .22*cos(a-.25); N[2] = .03*cos(a); R.turn('chest');
}

export function aside(R, t, c) {      // out of the way of something fast: sideways and very low, leaning away from it, one arm over the head
  run(R, t, c); const N = R.n, s = c.move[0] >= 0 ? 1 : -1, near = s > 0 ? 'R' : 'L', far = s > 0 ? 'L' : 'R'; N[0] = .16; N[1] = 0; N[2] = -.16*s; R.turn('hips'); N[0] = .20; N[1] = 0; N[2] = -.12*s; R.turn('spine'); N[0] = .16; N[1] = -.22*s; N[2] = -.08*s; R.turn('chest'); N[0] = .12; N[1] = 0; N[2] = .10*s; R.turn('head'); N[0] = 1.75; N[1] = .45; N[2] = .3; N[3] = 1.75; R.limb(near, true); N[0] = .45; N[1] = .55; N[2] = .2; N[3] = .9; R.limb(far, true);
}

// ---- standing about
export function peer(R, t, c) {   // something moved: neck long, weight forward, one hand half up
  const k = R.dim.scale, x = R.dim.footX, b = sin(t*1.5); R.hips(.01*k, (-.03-.003*b)*k, .035*k); R.rot('hips', .07, -.14, -.02); R.rot('spine', .08, .04, 0); R.rot('chest', .05-.015*b, .10, 0); R.rot('neck', .14, .02, 0); R.rot('head', -.10, 0, .05); R.foot('L', [x, 0, .15*k], 0, .08); R.foot('R', [-x*1.1, 0, -.12*k], .28, -.34); R.arm('L', .42+.02*b, .20, .25, 1.05); R.arm('R', .12, .22, .15, .55); R.rot('handL', -.35, 0, -.15);
}
export function searching(R, t, c) {   // bends to look under and behind, straightens, turns
  const N = R.n, k = R.dim.scale, x = R.dim.footX, u = (t*.42+(c.seed ?? 0)*.1)%1, d = smooth(0, .22, u)*(1-smooth(.46, .68, u)), s = Math.sin(t*1.3); idle(R, t, c); R.hips(.02*k, (-.05-.13*d)*k, (.01-.06*d)*k); N[0] = .10+.34*d; N[1] = .12*s; N[2] = 0; R.turn('hips'); N[0] = .08+.20*d; N[1] = .10*s; N[2] = .02; R.turn('spine'); N[0] = .05+.12*d; N[1] = .18*s; N[2] = 0; R.turn('chest'); N[0] = -.05-.10*d; N[1] = .10*s; N[2] = 0; R.turn('neck'); N[0] = -.10-.22*d; N[1] = .20*s; N[2] = .06*s; R.turn('head'); R.foot('L', [x*1.1, 0, .17*k], 0, .10); R.foot('R', [-x*1.25, 0, -.13*k], .12+.25*d, -.40); N[0] = .55+.25*d; N[1] = .25; N[2] = .2; N[3] = .95-.25*d; R.limb('L', true); N[0] = .10+.35*d; N[1] = .28+.05*d; N[2] = .2; N[3] = .60; R.limb('R', true);
}
export function talk(R, t, c) {   // small hands while speaking, still while listening
  idle(R, t, c); const w = c.k ?? 0, s = c.seed ?? 0, a = sin(t*2.3+s), b = sin(t*3.1+s*1.7), g = w*(.55+.45*sin(t*.9+s)); R.rot('chest', -.03, -.05+.06*a*w, .02); R.rot('neck', .04, .03*b*w, 0); R.rot('head', -.03+.05*b*w+.03*(1-w)*Math.max(0, sin(t*1.1+s)), .06*a*w, .05*a*w-.03*(1-w));
  R.arm('L', .10+.42*g+.08*a*g, .16+.12*g, .1+.5*g, .35+.95*g+.18*b*g); R.arm('R', .05+.30*g-.08*b*g, .18+.10*g, .1+.4*g, .40+.80*g+.15*a*g); R.rot('handL', -.2*g, .3*a*g, 0); R.rot('handR', -.2*g, -.3*b*g, 0);
}
export function folded(R, t, c) { // arms folded, listening
  idle(R, t, c); const k = R.dim.arm/.518, y = R.dim.shoulderY, b = .006*sin(t*1.55); R.hand('L', [-.10*k, y-.27*k+b, .20*k], [.9, -.6, .1]); R.hand('R', [.12*k, y-.31*k+b, .17*k], [-.9, -.6, .1]); R.rot('handL', 0, .5, 0); R.rot('handR', 0, -.5, 0); R.rot('chest', .01+.01*sin(t*1.55), -.03, .01);
}
export function lean(R, t, c) {   // back on the wall, one sole up against it. The wall is behind, at -z
  const k = R.dim.scale, x = R.dim.footX, b = sin(t*1.4); R.hips(0, (-.045)*k, -.10*k); R.rot('hips', -.16, .02, 0); R.rot('spine', -.02, .02, .02); R.rot('chest', .08-.012*b, -.02, .02); R.rot('neck', .10, 0, 0); R.rot('head', .06, .04, .05); R.foot('L', [x, 0, .17*k], 0, .12); R.foot('R', [-x*.9, .33*k, -.16*k], .95, -.10, [-.25, .25, 1]);
  const a = R.dim.arm/.518, y = R.dim.shoulderY; R.hand('L', [-.09*a, y-.30*a, .13*a], [.9, -.6, .1]); R.hand('R', [.11*a, y-.34*a, .11*a], [-.9, -.6, .1]);
}
export function sit(R, t, c) {    // on the ground, back to the wall at -z, knees up, wrists hanging over them
  const k = R.dim.scale, up = R.body?.def?.fins || R.body?.def?.sockets ? .15 : .105, x = R.dim.footX, b = sin(t*1.3), y = R.dim.shoulderY, s = (c.seed ?? 0) > 50 ? 1 : 0; idle(R, t, c); R.hips(0, -(R.dim.hipY ?? .95*k)+up*k, -.12*k); R.rot('hips', -.10, .03, 0); R.rot('spine', .16, 0, .02); R.rot('chest', .14-.012*b, -.03, .02); R.rot('neck', .06, 0, 0); R.rot('head', .02, .04, .05); R.foot('L', [x*1.35, 0, .42*k], 0, .16, [.12, 1, .5]); R.foot('R', [-x*1.25, 0, (.40+.20*s)*k], 0, -.12, [-.12, 1, .5]);
  R.hand('L', [.145*k, (.495+.004*b)*k, .24*k], [.9, -.6, -.5]); R.hand('R', [-.145*k, (.475-.13*s+.004*b)*k, (.225+.085*s)*k], [-.9, -.6, -.5]); R.rot('handL', 1.0, .1, 0); R.rot('handR', 1.05, -.1, 0);      // the wrists rest on the knees, the hands hang
}
export function rain(R, t, c) {   // face up. Empty hands: one palm out. With batons: both arms hang open, chest to the sky
  idle(R, t, c); const k = R.dim.arm/.518, y = R.dim.shoulderY, b = sin(t*.8+(c.seed ?? 0)); R.rot('spine', -.05, 0, .02); R.rot('chest', -.10-.02*b, .06, .02); R.rot('neck', -.18, 0, 0); R.rot('head', -.30-.05*b, .08*b, .06); if (R.body?.def?.sockets?.batonLTip) { R.rot('spine', -.09, 0, .03); R.rot('neck', -.22, 0, 0); R.arm('L', -.16, .30+.03*b, -.5, .30); R.arm('R', -.12, .26-.03*b, -.5, .36); return; } R.hand('L', [.26*k, y-.24*k+.02*b, .36*k], [.7, -1, -.2]); R.rot('handL', .1, 1.35, 0); R.arm('R', .0, .16, .1, .28);
}
export function huddle(R, t, c) { // back to back: small, elbows in, starting at sounds
  const s = c.seed ?? 0, k = R.dim.scale, j = Math.pow(Math.max(0, sin(t*1.9+s)), 24), x = R.dim.footX; idle(R, t, c); const u = .5+.5*sin(t*.37+s*2.1), sh = .006*sin(t*11+s), a = R.dim.arm/.518, y = R.dim.shoulderY-.20*k; R.hips(.02*k*sin(t*.6+s), (-.15-.03*j)*k, -.06*k); R.rot('hips', .16, .10*(u-.5), 0); R.rot('spine', .24+.05*j, .08*(u-.5), 0); R.rot('chest', .20-.12*j, .16*j+.14*(u-.5), 0); R.rot('neck', -.10, .1*j, 0); R.rot('head', -.24, .25*j*(s > 50 ? 1 : -1), .05*(u-.5)); R.foot('L', [x*1.25, 0, .08*k], 0, .15); R.foot('R', [-x*1.25, 0, -.06*k], .05, -.25); R.hand('L', [.03*a+sh, y-.12*a, .30*a], [.9, -.8, .1]); R.hand('R', [-.05*a+sh, y-.20*a, .25*a], [-.9, -.8, .1]);
}
export function kneel(R, t, c) {  // beside a friend who is down, two fingers at the neck
  const k = R.dim.scale, x = R.dim.footX, b = sin(t*1.3), a = R.dim.arm/.518; R.hips(0, -.46*k, -.05*k); R.rot('hips', .30, .10, 0); R.rot('spine', .28, 0, 0); R.rot('chest', .20+.02*b, -.06, 0); R.rot('neck', .06, 0, 0); R.rot('head', .10+.03*b, .05, 0); R.foot('L', [x*1.3, 0, .20*k], 0, .15); R.foot('R', [-x, 0, -.30*k], 1.15, -.10, [-.1, -.6, 1]); R.hand('R', [-.02*a, .20*k, .48*k], [-.8, .1, -.4]); R.arm('L', .55, .22, .3, .95);
}
export function raise(R, t, c) {  // the lantern lifts its light to wake a sign
  stance(R, t*.4, { ...c, lamp: false, pulse: 0 }); const k = R.dim.arm/.518, y = R.dim.shoulderY, b = .012*sin(t*5); R.hand('L', [.16*k, y+.30*k+b, .34*k], [.9, -.4, -.2]); carry(R, .26*k+b, .30); R.rot('spine', -.08, .04, 0); R.rot('chest', -.14, 0, 0); R.rot('neck', -.10, 0, 0); R.rot('head', -.22, 0, 0);
}
export function count(R, t, c) {  // counting someone in: the whole body keeps time, one hand conducts
  idle(R, t, c); const k = R.dim.scale, a = R.dim.arm/.518, y = R.dim.shoulderY, p = c.pulse ?? 0, s = sin((c.beats ?? 0)*PI), up = smooth(.45, 1, c.beat ?? 0); R.hips((.035*s)*k, (-.03-.030*p)*k, 0); R.rot('hips', .03, .05*s, -.06*s); R.rot('spine', .04+.03*p, 0, .04*s); R.rot('chest', .02+.04*p, -.04*s, .04*s); R.rot('head', .10*p-.02, 0, .08*s);
  R.hand('L', [.20*a, y-.16*a+.16*a*up-.02*p, .36*a], [.8, -.9, -.1]); R.rot('handL', -.35+.5*p, 0, 0); R.arm('R', .10, .15, .1, .45);
}
export function startled(R, t, c) { // half a second of surprise, used as a layer
  const k = R.dim.scale, x = R.dim.footX, a = c.k ?? 1; R.hips(0, -.10*a*k, -.07*a*k); R.rot('hips', -.02, .10*a, 0); R.rot('spine', -.08*a, .05*a, 0); R.rot('chest', -.16*a, .08*a, 0); R.rot('neck', .10*a, 0, 0); R.rot('head', -.06, 0, 0); R.foot('L', [x*1.2, 0, .10*k], 0, .15); R.foot('R', [-x*1.35, 0, -.17*k], .25, -.45); both(R, s => R.arm(s, .50*a, .42*a, .3, 1.55*a));
}
// ---- the people of the ward
export function stroll(R, t, c) { // how somebody goes home: hands deep in the pockets, or the collar held shut against the rain, or just walking
  walk(R, t, c); const N = R.n, a = c.phase*2*PI, s = c.seed ?? 0, k = R.dim.scale, m = R.dim.arm/.518, y = R.dim.shoulderY, hy = R.dim.hipY ?? .95*k; if (s%3 < 1) { P[0] = .185*k; P[1] = hy-.03*k+.008*cos(a); P[2] = (.075+.015*cos(a))*k; Q[0] = .8; Q[1] = .1; Q[2] = -.9; R.hand('L', P, Q); P[0] = -.185*k; P[1] = hy-.03*k-.008*cos(a); P[2] = (.075-.015*cos(a))*k; Q[0] = -.8; Q[1] = .1; Q[2] = -.9; R.hand('R', P, Q); N[0] = .08; N[1] = .03*sin(a+PI/2); N[2] = 0; R.turn('spine'); N[0] = .07; N[1] = -.02*sin(a+PI/2); N[2] = 0; R.turn('chest'); N[0] = .10; N[1] = 0; N[2] = 0; R.turn('neck'); }
  else if (s%3 < 2) { P[0] = .015*m; P[1] = y-.10*m+.006*sin(a*2); P[2] = .135*m; Q[0] = -1; Q[1] = -.7; Q[2] = .1; R.hand('R', P, Q); N[0] = .35; N[1] = 0; N[2] = 0; R.turn('handR'); N[0] = .09; N[1] = .02*sin(a+PI/2); N[2] = 0; R.turn('spine'); N[0] = .05; N[1] = .05*sin(a+PI/2); N[2] = .02; R.turn('chest'); N[0] = .12; N[1] = 0; N[2] = 0; R.turn('neck'); N[0] = .06; N[1] = 0; N[2] = 0; R.turn('head'); }
}
export function watch(R, t, c) {  // head back, one arm pointing at the sky
  idle(R, t, c); const k = R.dim.arm/.518, y = R.dim.shoulderY, w = clamp(c.k ?? 1), b = sin(t*2.2+(c.seed ?? 0)); R.rot('spine', -.06, 0, 0); R.rot('chest', -.12, .08, 0); R.hand('R', [-.20*k, y+(.30+.03*b)*k, .38*k], [-.9, -.6, 0]); R.ik('handR', w); R.arm('L', .05, .14, .1, .25);
}
export function flee(R, t, c) { run(R, t, c); const a = c.phase*2*PI; both(R, (s, m) => { const q = -m*cos(a-.3); R.arm(s, .15+.65*q, .26, .1, 1.7+.2*q); }); R.rot('spine', .14, .10*cos(a-.25), 0); R.rot('head', -.10, .28*sin(t*2.1+(c.seed ?? 0)), 0); }
export function cower(R, t, c) {  // down by the wall, arms over the head
  crouchIdle(R, t, c); const k = R.dim.scale, a = R.dim.arm/.518, s = .006*sin(t*13); R.hips(s*k, -.42*k, -.06*k); R.rot('spine', .42, 0, 0); R.rot('chest', .30, s*2, 0); R.rot('neck', .25, 0, 0); R.rot('head', .30, 0, 0); const y = .80*k; R.hand('L', [.07*a, y+.30*a, .26*a], [1, .1, .3]); R.hand('R', [-.07*a, y+.27*a, .27*a], [-1, .1, .3]);
}
export function shelter(R, t, c) { // shoulders up, hugging the arms, looking out at the weather
  idle(R, t, c); const k = R.dim.arm/.518, y = R.dim.shoulderY, b = .004*sin(t*9)*(sin(t*.5) > .4 ? 1 : 0); R.rot('spine', .08, 0, 0); R.rot('chest', .06, b*3, 0); R.rot('neck', .10, 0, 0); R.rot('head', -.10, .12*sin(t*.4+(c.seed ?? 0)), 0); R.hand('L', [-.055*k+b, y-.21*k, .150*k], [.9, -.8, .1]); R.hand('R', [.045*k+b, y-.255*k, .185*k], [-.9, -.8, .1]); R.rot('handL', 0, .75, 0); R.rot('handR', 0, -.75, 0);
}
export function thanks(R, t, c) { // hand to the chest and a bow, t from the start
  idle(R, t, c); const u = smooth(0, .5, t)*(1-smooth(1.5, 2.4, t)), k = R.dim.arm/.518, y = R.dim.shoulderY; R.rot('hips', .06+.16*u, 0, 0); R.rot('spine', .05+.18*u, 0, 0); R.rot('chest', .02+.14*u, 0, 0); R.rot('head', .02+.12*u, 0, 0); R.hand('R', [.03*k, y-.16*k-.05*u*k, (.16+.07*u)*k], [-1, -.6, 0]); R.ik('handR', smooth(0, .35, t)*(1-smooth(2.0, 2.7, t)));
}
export function captive(R, t, c) { // on both knees, hands to the temples, rocked by somebody else's beat
  const k = R.dim.scale, a = R.dim.arm/.518, x = R.dim.footX, p = c.pulse ?? 0, w = c.k ?? 0, s = sin((c.beats ?? 0)*PI)*(.3+.7*w); R.hips(.02*s*k, (-.49-.012*p)*k, -.02*k); R.rot('hips', .12+.05*p*w, 0, -.03*s); R.rot('spine', .20+.05*p, 0, .05*s); R.rot('chest', .16+.06*p*w, 0, .05*s); R.rot('neck', .14, 0, .03*s); R.rot('head', .20+.10*p*w, 0, .06*s); R.foot('L', [x*1.3, 0, -.36*k], 1.25, .05, [.1, -.8, 1]); R.foot('R', [-x*1.3, 0, -.36*k], 1.25, -.05, [-.1, -.8, 1]); const y = R.dim.shoulderY-.49*k; R.hand('L', [.13*a, y+.13*a, .25*a], [1, -.3, .3]); R.hand('R', [-.13*a, y+.13*a, .25*a], [-1, -.3, .3]);
}
