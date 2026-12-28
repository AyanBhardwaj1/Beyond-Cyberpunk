// Plays clips.js on a Body. A clip is a few key poses on the move's own clock, so every clip stretches with its timing:
//   phase 0..1 windup, 1 is contact, 1..2 active, 2..3 recover (attacks), or 0..1 over the whole length (reactions).
// Key poses are flat arrays of numbers mixed on the fly; hands and feet can be placed (IK) or swung (FK), and mixing goes smoothly between the two.
import { clamp } from '../engine/math.js';
import { CLIPS, READY } from './clips.js';
import { FIGURES } from './moves.js';
import { createLimits } from './limits.js';
const D = Math.PI/180;
// layout: hips xyz, hips spine chest head rotations, then hands (weight, xyz, swing out twist bend, wrist xyz), feet (weight, xyz, pitch yaw, swing out twist bend), fins, whole-body spin
const IKN = 12, HIP = 0, ROT = 3, HAND = 15, HN = 11, FOOT = HAND+2*HN, FN = 10, FIN = FOOT+2*FN, SPIN = FIN+1, N = SPIN+3;
const EASE = { in: t => t*t, in3: t => t*t*t, whip: t => t**1.45, out: t => 1-(1-t)*(1-t), out3: t => 1-(1-t)**3, io: t => t*t*(3-2*t), lin: t => t, snap: t => 1-(1-t)**4, over: t => { const s = 1.9, u = t-1; return u*u*((s+1)*u+s)+1; } };

const trio = (o, i, v, k = 1) => { o[i] = v[0]*k; o[i+1] = v[1]*k; o[i+2] = v[2]*k; };
function flatten(k, own) {                                                              // one authored key pose to numbers; missing limbs come from the ready stance
  const o = new Float32Array(N), q = { ...READY, ...own, ...k }, has = [0, 0, 0, 0]; trio(o, HIP, q.hip); trio(o, ROT, q.hr, D); trio(o, ROT+3, q.sp, D); trio(o, ROT+6, q.ch, D); trio(o, ROT+9, q.hd, D);
  [q.L, q.R].forEach((h, s) => { const i = HAND+s*HN; if (h.to) { o[i] = 1; trio(o, i+1, h.to); has[s] = 1; } const f = h.fk ?? (Array.isArray(h) ? h : null); if (f) { for (let c = 0; c < 4; c++) o[i+4+c] = (f[c] ?? 0)*D; has[s] |= 2; } if (h.w) trio(o, i+8, h.w, D); });
  [q.l, q.r].forEach((h, s) => { const i = FOOT+s*FN; if (!Array.isArray(h) && h.at) { o[i] = 1; o[i+1] = h.at[0]; o[i+2] = h.y ?? 0; o[i+3] = h.at[1]; o[i+4] = (h.pitch ?? 0)*D; o[i+5] = (h.yaw ?? 0)*D; has[2+s] = 1; } const f = Array.isArray(h) ? h : h.fk; if (f) { for (let c = 0; c < 4; c++) o[i+6+c] = (f[c] ?? 0)*D; has[2+s] |= 2; } });
  o[FIN] = q.fin ?? .04; trio(o, SPIN, q.spin ?? [0, 0, 0], D); return { o, has };
}
function compile(name) {
  const src = CLIPS[name], raw = src.keys.map(([p, k, e]) => ({ p, e: EASE[e ?? 'io'], ...flatten(k, src.stance) }));
  for (let l = 0; l < 4; l++) for (const [bit, a, n] of [[1, 1, l < 2 ? 3 : 5], [2, l < 2 ? 4 : 6, 4]]) raw.forEach((k, i) => {      // a limb that is placed in one key and swung in the next borrows the missing half from its neighbour
    if (k.has[l] & bit) return; let best = null, d = 99; raw.forEach((q, j) => { if ((q.has[l] & bit) && Math.abs(j-i) < d) { d = Math.abs(j-i); best = q; } }); if (!best) return; const at = (l < 2 ? HAND+l*HN : FOOT+(l-2)*FN)+a; for (let c = 0; c < n; c++) k.o[at+c] = best.o[at+c]; });
  return { p: Float32Array.from(raw, k => k.p), e: raw.map(k => k.e), o: raw.map(k => k.o), loop: src.loop ?? 0, shake: src.shake ?? 0, elbow: src.elbow ?? src.stance?.elbow ?? 0 };
}
const cache = new Map(), clipOf = n => { let c = cache.get(n); if (!c) { if (!CLIPS[n]) n = 'hurt_front'; cache.set(n, c = compile(n)); } return c; };
const FLIP = new Float32Array(N).fill(1); for (const i of [HIP, ROT+1, ROT+2, ROT+4, ROT+5, ROT+7, ROT+8, ROT+10, ROT+11, SPIN+1, SPIN+2]) FLIP[i] = -1; for (let s = 0; s < 2; s++) { FLIP[HAND+s*HN+9] = FLIP[HAND+s*HN+10] = -1;  }
const V = new Float32Array(N), M = new Float32Array(N), P3 = [.5, .5, .5], POLE = [.5, 0, .5];
let EL = 0; const EP = [.5, -1, .5];      // where the elbows point: 0 the usual way, down and a little out. A small number keeps them in, over his own middle line
const AT = new Float64Array(6);      // phase, lead, and what the next part is asked for: numbers handed over here are not wrapped up for a call
function part(c, from, to) { const phase = AT[2], p = c.p, n = p.length; let i = 0; while (i < n-1 && phase >= p[i+1]) i++; const a = c.o[i], b = c.o[Math.min(i+1, n-1)]; const k = i >= n-1 ? 0 : c.e[i+1](clamp((phase-p[i])/(p[i+1]-p[i]))); for (let j = from; j < to; j++) V[j] = a[j]+(b[j]-a[j])*k; }
// A blow travels from the ground up: feet and hips are lead ahead of the chest, the chest as much ahead of the arms, and everything has arrived at contact
function sample(c) {
  EL = c.elbow; const phase = AT[2] = AT[0], lead = AT[1]; if (!(lead > 0) || phase >= 1) { part(c, 0, N); return; }
  part(c, ROT+9, FOOT); part(c, FIN, N); AT[2] = Math.min(.9995, phase+lead); part(c, ROT+3, ROT+9); AT[2] = Math.min(.9995, phase+2*lead); part(c, HIP, ROT+3); part(c, FOOT, FIN); }
const STEP = 1.4/60, BLOW = { light: 1, heavy: 1, throw: 1 };                       // about one and a half pictures from one part of the body to the next
export function leadOf(act, ph) { const m = act.move; if (!m || act.react || ph >= 1 || !BLOW[m.kind] || m.drop || act.phase !== undefined) return 0; return m.swing ? ph < .8 ? 0 : Math.min(.05, STEP*.2/m.swing)*Math.min(1, (ph-.8)/.04) : Math.min(.2, STEP/act.wind)*Math.min(1, ph/.2); }
function flip() { for (let j = 0; j < N; j++) M[j] = V[j]*FLIP[j]; for (let c = 0; c < HN; c++) { V[HAND+c] = M[HAND+HN+c]; V[HAND+HN+c] = M[HAND+c]; } for (let c = 0; c < FN; c++) { V[FOOT+c] = M[FOOT+FN+c]; V[FOOT+FN+c] = M[FOOT+c]; } for (let j = 0; j < HAND; j++) V[j] = M[j]; V[FIN] = M[FIN]; for (let c = 0; c < 3; c++) V[SPIN+c] = M[SPIN+c]; }

const turn = () => { const c = TR[0], s = TR[1], x = P3[0]; P3[0] = x*c+P3[2]*s; P3[2] = P3[2]*c-x*s; };
// where a shoulder is once hips, spine and chest have turned. Rotations are z, then x, then y, as in body.js. S3 is the point, E3 the three angles, TR cosine and sine of the whole turn and where the hips are
const S3 = new Float64Array(3), E3 = new Float64Array(3), TR = new Float64Array(5);
function eul() { const x = E3[0], y = E3[1], z = E3[2]; let a = S3[0], b = S3[1], c = S3[2], s = Math.sin(z), k = Math.cos(z), t = a*k-b*s; b = a*s+b*k; a = t; s = Math.sin(x); k = Math.cos(x); t = b*k-c*s; c = b*s+c*k; b = t; s = Math.sin(y); k = Math.cos(y); S3[0] = a*k+c*s; S3[1] = b; S3[2] = c*k-a*s; }
const step = (J, i, h) => { S3[0] += J[i*3]-J[h*3]; S3[1] += J[i*3+1]-J[h*3+1]; S3[2] += J[i*3+2]-J[h*3+2]; };
function shoulder(B, n) { const J = B.J, I = B.index, c = I.chest, sp = I.spine, h = I.hips; S3[0] = S3[1] = S3[2] = 0; step(J, n, c); E3[0] = V[ROT+6]; E3[1] = V[ROT+7]; E3[2] = V[ROT+8]; eul(); step(J, c, sp); E3[0] = V[ROT+3]; E3[1] = V[ROT+4]; E3[2] = V[ROT+5]; eul(); step(J, sp, h); E3[0] = V[ROT]+V[SPIN]; E3[1] = V[ROT+1]+V[SPIN+1]; E3[2] = V[ROT+2]+V[SPIN+2]; eul(); S3[0] += J[h*3]+TR[2]; S3[1] += J[h*3+1]+TR[3]; S3[2] += J[h*3+2]+TR[4]; }
const SIDE = ['L', 'R'], HANDS = ['handL', 'handR'];
// writes V on the body. In placed hands x is outwards from that shoulder (negative crosses the body), y up, z forward, in arm lengths; feet are in leg-scaled metres
let NOW = .5;
function apply(R, t, c) {
  const d = R.dim, k = d.scale, q = R.n, B = R.body, H = B.cur.hips, tr = c.tremble, sx = tr ? Math.sin(NOW*61)*tr : 0; TR[0] = Math.cos(V[SPIN+1]); TR[1] = Math.sin(V[SPIN+1]); H[0] = TR[2] = V[HIP]*k; H[1] = TR[3] = V[HIP+1]*k+c.lift; H[2] = TR[4] = V[HIP+2]*k;
  q[0] = V[ROT]+V[SPIN]; q[1] = V[ROT+1]+V[SPIN+1]; q[2] = V[ROT+2]+V[SPIN+2]; R.turn('hips'); q[0] = V[ROT+3]; q[1] = V[ROT+4]; q[2] = V[ROT+5]; R.turn('spine'); q[0] = V[ROT+6]+sx; q[1] = V[ROT+7]+sx*.6; q[2] = V[ROT+8]; R.turn('chest');
  q[0] = V[ROT+9]*.4; q[1] = V[ROT+10]*.45; q[2] = V[ROT+11]*.4; R.turn('neck'); q[0] = V[ROT+9]*.6; q[1] = V[ROT+10]*.55; q[2] = V[ROT+11]*.6; R.turn('head');
  for (let s = 0; s < 2; s++) { const n = SIDE[s], m = s ? -1 : 1, i = HAND+s*HN; q[0] = V[i+4]; q[1] = V[i+5]; q[2] = V[i+6]; q[3] = V[i+7]; R.limb(n, true); q[0] = V[i+8]; q[1] = V[i+9]; q[2] = V[i+10]; R.turn(HANDS[s]);
    if (V[i] > .002) { shoulder(B, B.index[s ? 'armR' : 'armL']); P3[0] = m*V[i+1]*d.arm; P3[1] = V[i+2]*d.arm; P3[2] = V[i+3]*d.arm; turn(); P3[0] += S3[0]; P3[1] += S3[1]; P3[2] += S3[2]; if (EL) { const g = V[ROT+1]+V[ROT+4]+V[ROT+7]+V[SPIN+1]; EP[0] = m*EL*Math.cos(g); EP[2] = -m*EL*Math.sin(g); } R.hand(n, P3, EL ? EP : undefined); B.cur.ik[s*IKN] = Math.min(1, V[i]); }
    const j = FOOT+s*FN; q[0] = V[j+6]; q[1] = V[j+7]; q[2] = V[j+8]; q[3] = V[j+9]; R.limb(n, false); if (V[j] > .002) { P3[0] = V[j+1]*k*m; P3[1] = V[j+2]*k; P3[2] = V[j+3]*k; turn(); const spun = V[SPIN+1] !== 0; if (spun) { const g = V[SPIN+1]+m*(V[j+5]*.6+.1); POLE[0] = Math.sin(g); POLE[2] = Math.cos(g); } q[0] = V[j+4]; q[1] = V[j+5]*m+V[SPIN+1]; R.step(n, P3, spun ? POLE : undefined); B.cur.ik[(2+s)*IKN] = Math.min(1, V[j]); } }
  B.cur.fist[0] = c.fistL; B.cur.fist[1] = c.fistR; B.cur.open[0] = clamp(V[FIN]); B.cur.open[1] = 1;
}

// How a body gives way: along the exact direction of the blow (gx to its left, gz forward), as far as its force, and first where it was hit.
// To the head: the head goes, the chest follows two pictures later, then the hips. To the middle: it folds over the blow and the hips are pushed away. Low: the legs go and the rest tips towards the blow
const HITS = { high: { turn: [7, 15, 16, 34], late: [.035, .028, .022, 0], push: .05, drop: 0 }, mid: { turn: [-14, -17, -12, -14], late: [0, .008, .016, .04], push: .15, drop: -.05 }, low: { turn: [-13, -4, 4, 8], late: [0, .02, .035, .05], push: .06, drop: -.10 } };
const PEAK = .06, wave = t => t <= 0 ? 0 : t < PEAK ? (t /= PEAK)*t*(3-2*t) : Math.exp(-(t-PEAK)*4.8)*Math.cos(Math.min(3.14, (t-PEAK)*6.4));      // there in four pictures, upright again after a third of a second, with a small swing the other way
const EASY = flatten(READY).o;
function yieldTo(act) {
  const h = HITS[act.place] ?? HITS.mid, F = act.force, t = act.t, w = act.twist*F*26*D; for (let j = 0; j < 3; j++) V[HIP+j] = EASY[HIP+j]+(V[HIP+j]-EASY[HIP+j])*(.45+.6*F);
  for (let s = 0; s < 2; s++) { const i = HAND+s*HN; if (V[i] > .99) for (let j = 1; j < 4; j++) V[i+j] = EASY[i+j]+(V[i+j]-EASY[i+j])*(.5+.6*F); }      // a light touch does not throw the arms wide
  for (let b = 0; b < 4; b++) { const k = F*wave(t-h.late[b])*h.turn[b]*D, i = ROT+b*3; V[i] += act.gz*k; V[i+2] -= act.gx*k; if (b === 1 || b === 2) V[i+1] += w*wave(t-h.late[b]); if (b === 3) V[i+1] -= w*1.3*wave(t-h.late[b]); }
  const k = F*wave(t-h.late[0]); V[HIP] += act.gx*h.push*k; V[HIP+2] += act.gz*h.push*k; V[HIP+1] += h.drop*Math.max(0, k);
}

function clock(act) {      // where the act is on its clip, into AT[0]
  if (act.react) { AT[0] = clamp(act.t/act.secs); return; } const m = act.move; if (act.hitAt === undefined && m.drop) { AT[0] = act.t < act.wind ? act.t/act.wind*.7 : Math.max(.7+.2*clamp((act.t-act.wind)/.11), .9+.0995*(1-clamp((act.near ?? 1)/.075))-(act.near < .075 ? 0 : .2*(1-clamp((act.t-act.wind)/.11)))); return; }      // out of the leap into the fall, and in its last pictures the arms are already on their way down
  if (m.name === 'shield') { AT[0] = act.stop === undefined ? 1+Math.min(.99, act.t*2) : 2+clamp((act.t-act.stop)/m.recover); return; } if (m.kind === 'guard') { AT[0] = act.t < m.active ? 1+act.t/m.active : 2+clamp((act.t-m.active)/m.recover); return; }
  if (act.left > 0) { if (!m.swing) { AT[0] = clamp(1-act.left/act.wind, 0, .999); return; } const rise = Math.min(.36, Math.max(.12, act.wind-m.swing-.04)); AT[0] = act.left <= m.swing ? .8+.2*(1-act.left/m.swing) : act.t < rise ? .5*act.t/rise : .5+.3*clamp((act.t-rise)/Math.max(.01, act.wind-m.swing-rise)); return; }
  const s = -act.left; AT[0] = s < m.active ? 1+s/m.active : 2+clamp((s-m.active)/m.recover);
}
export const phaseOf = act => { clock(act); return AT[0]; };

// fingers: 1 closed, 0 loose, -1 flat. They follow from what the move touches with, and close or flatten over the last pictures before contact
function fingers(act, ctx) {
  const m = act.move; let l = .7, r = .7;                                          // a guard is lightly closed
  if (act.react) l = r = act.name === 'out' ? .1 : .25;
  else if (m?.style && m.limb !== 'hold') { l = m.fistL ?? m.fist; r = m.fistR ?? m.fist; if (m.snap) r = act.left > 0 ? -1+2*clamp(1-act.left/.05) : 1; }
  else if (m) { const h = m.limb, k = act.left > 0 ? clamp(1-act.left/.10) : clamp(1+(act.left+m.active)/.12);      // 0 on the way, 1 around contact, 0 again afterwards
    if (h === 'hold') l = r = act.left > 0 ? .1+.9*k : 1-.5*(1-k); else if (h === 'hands') l = r = -.6-.4*k; else if (h === 'handR') r = -.6-.4*k; else if (m.kind === 'guard' || m.kind === 'burst') l = r = -.8; else if (m.swing) l = r = .7+.3*k; }
  ctx.fistL = act.mirror ? r : l; ctx.fistR = act.mirror ? l : r;
}

export function createPoser(W, C) {
  const limits = createLimits(W, (b, act, ph, clip) => { AT[0] = ph; AT[1] = leadOf(act, ph); sample(clipOf(clip)); ctx.tremble = ctx.lift = 0; b.pose(apply, 0, ctx); return V[ROT+1]+V[SPIN+1]; }, phaseOf), ctx = { tremble: .5, lift: .5, fistL: .5, fistR: .5 }, onFloor = (n, ph) => /^(lying|out|asleep)/.test(n) ? 1 : n.startsWith('rise') ? clamp(1-ph/.35) : 0;
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x); let stood = 0, turned = false, UPPER = null; return { limits,
    // remember how the body stands now, so the act can blend out of it
    start(a, act, secs) { const b = a.body; act.blendT = 0; act.blend = secs; if (!b) return; if (W.motion?.cut?.(a, secs, act)) { act.blend = 0; return; } if (!a.poseFrom) a.poseFrom = b.keep(); else a.poseFrom.copy(b.cur); },
    drive(a, dt) {
      const b = a.body, act = a.act; if (act.still && act.posed || !act.react && !act.move && act.phase === undefined) return; if (act.blendT === undefined) act.blendT = 9; act.blendT += dt; if (!b) return; const c = clipOf(act.clip); if (act.phase !== undefined) AT[0] = act.phase; else clock(act); if (c.loop && act.react) AT[0] = (act.t/c.loop)%1; const ph = AT[0];
      AT[1] = leadOf(act, ph); sample(c); if (act.mirror) flip(); if (act.force) yieldTo(act); ctx.tremble = act.move?.swing && act.left > act.move.swing ? .010*clamp(act.t/act.wind) : c.shake; ctx.lift = act.react ? (FIGURES[a.figure]?.thick ?? 0)*onFloor(act.clip, ph) : 0; fingers(act, ctx); NOW = W.time; const p = b.pose(apply, 0, ctx); act.posed = true; if (act.move && act.phase === undefined) { limits.now[0] = ph; limits.now[1] = V[ROT+1]+V[SPIN+1]; limits.mend(b, p, act); }
      if (act.blend > 0 && act.blendT < act.blend && a.poseFrom) { const k = act.blendT/act.blend; b.blend(a.poseFrom, p, k*k*(3-2*k)); }
    },
    // between two blows of a fight he stands in the stance of his style. The hero module has just posed him: his legs go on walking, the rest of him is ready
    stand(H, dt, on) {
      const act = H.act, b = H.body; if (!b) return; if (act) { stood = act.move && !act.hush && !act.ride ? 1 : 0; turned = act.mirror === true; return; } stood += ((on ? 1 : 0)-stood)*Math.min(1, dt*(on ? 9 : 4)); if (stood < .02) { stood = 0; turned = false; return; }
      const v = H.speed ?? 0, low = stood*(1-ease((v-.4)/1.4)), up = stood*(1-.7*ease((v-4)/4)), from = b.cur, st = C.style.now, c = clipOf('stance_'+st.id); AT[0] = (W.time/c.loop)%1; AT[1] = 0; sample(c); if (turned) flip(); ctx.tremble = ctx.lift = 0; ctx.fistL = ctx.fistR = st.fist ?? 1; NOW = W.time;
      const s = b.pose(apply, 0, ctx), p = low > .01 ? b.combine(from, s, low, null) : from; if (up > low+.01) { UPPER ??= b.bones.filter(n => !/hips|leg|shin|foot|toe|knee|thigh|root/i.test(n)); b.mask(p, s, (up-low)/(1-low), UPPER); } else b.use(p); },
    preview(b, name, ph, mirror, figure, lead) { AT[0] = ph; AT[1] = lead ?? 0; sample(clipOf(name)); if (mirror) flip(); ctx.tremble = 0; ctx.lift = (FIGURES[figure]?.thick ?? 0)*onFloor(name, ph); return b.pose(apply, 0, ctx); },
  };
}
