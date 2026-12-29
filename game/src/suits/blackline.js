// The dark suit: near-black plates, a rescue mask, one thread of light, and on his back a flat pack of twelve short steel blades, six a side. In the glide they turn out one after the other and hard light runs on out of the metal, straight to the end.
// It flies and fights exactly as the game is tuned for: no number of his changes. When he crouches out of a fight every seam goes out, and they flare when he strikes.
// The blades are bones of the model (look.js), placed here by a matrix each; the light is twelve strips of four panes in the one batch for panes (parts/pen.js): 96 triangles, no draw call of its own.
import { clamp, smooth } from '../engine/math.js';
import { Q, pane } from './parts/pen.js';
import { lean } from './parts/lean.js';
// The left side, top blade first: joint, axis (rest pose, metres), angle when open, light from .. to along the blade, direction when open. Right side: x of the joint and of the direction turned round, y and z of the axis.
// From drafts/suits/night/blades.json, which comes out of the model's own script; the ends of the light as in the artist's open model, up to 8 cm shorter than in that file
const BLADES = [
  [[.066, 1.51, -.191], [.0531, .10421, .99314], 2.20468, .21, 2.129, [.8023, .5829, -.1289]], [[.066, 1.488, -.1764], [.06762, .10412, .99226], 1.99676, .186, 2.129, [.9059, .4033, -.1289]], [[.066, 1.466, -.1679], [.08421, .10399, .99101], 1.78906, .162, 2.129, [.97, .2062, -.1289]],
  [[.066, 1.444, -.1593], [.1038, .1038, .98917], 1.58169, .138, 2.129, [.9917, 0, -.1289]], [[.066, 1.422, -.1508], [.12782, .10351, .98638], 1.37479, .114, 2.129, [.97, -.2062, -.1289]], [[.066, 1.4, -.1422], [.15867, .10304, .98194], 1.16863, .09, 2.129, [.9059, -.4033, -.1289]]];
const TOP = BLADES[0][0], REST = .67;                                                    // the joint of the first blade; how bright the slats are at rest, full only for a moment when he launches or beats
const FACE = .62;                                                                        // no light shows the eye less than this share of its width: from behind him a level wing would be a row of dots
const LATE = .05, LIE = .40, MOST = .35;                                                 // each blade a little after the one above it; how far the shut pack follows a bent back, and at most (radians)
const CUTS = [0, .16, .38, .66, 1], GAP = .012, SLANT = 0;                             // the four panes of a blade as shares of its length, the room between them, how far their ends are cut aslant: not at all, slats end square
// Fan (his power): the blades leave his back, stand round him in a ring, turn once and come home. Metres, seconds, and what it does to whoever stands in it, on the way out and on the way back
const FAN = { r: 5.2, out: .26, hang: .30, back: .30, high: 1.12, turn: 2.2, light: .95 }, WHOLE = FAN.out+FAN.hang+FAN.back, CUT = { move: 'bl_fan', damage: 26, push: 5.5, lift: 2.2, stun: 1.2, kind: 'heavy', effect: 'down' }, DRAW = { move: 'bl_fan', damage: 12, push: -3.6, lift: 0, stun: .8, kind: 'light', effect: 'stagger', quiet: true };
const F3 = [0, 0, 0], CLIPS = { bl_fan: { keys: [[0, {}], [.5, { hip: [0, -.24, 0], hr: [20, 0, 0], sp: [14, 0, 0], ch: [14, 0, 0], hd: [-16, 0, 0], L: { to: [-.12, -.06, .44], w: F3 }, R: { to: [-.12, -.10, .46], w: F3 } }, 'out'], [1, { hip: [0, -.12, .02], hr: [-4, 0, 0], sp: [-6, 0, 0], ch: [-14, 0, 0], hd: [4, 0, 0], L: { to: [.84, .02, .10], w: F3 }, R: { to: [.84, .02, .10], w: F3 } }, 'in3'], [2, { hip: [0, -.14, .02], hr: [0, 0, 0], sp: [-4, 0, 0], ch: [-10, 0, 0], hd: [0, 0, 0], L: { to: [.80, -.10, .16], w: F3 }, R: { to: [.80, -.10, .16], w: F3 } }, 'lin'], [3, {}]] } };
const POWER = [9, 6, 6, 2.4], DEEP = [1, 1.08, 1.08, 1.25], CORE = 11;                     // the four panes from the metal to the end: how bright, and how much deeper in colour. The colour is that of the finish: palette entry 11, the core of a blade
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], unit = a => { const l = Math.hypot(...a); return a.map(x => x/l); };
const turned = (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), q = cross(k, v), d = dot(k, v)*(1-c); return v.map((x, i) => x*c+q[i]*s+k[i]*d); };
const side = s => BLADES.map(([J, k, open, from, to, d]) => { const e = [d[0]*s, d[1], d[2]], w = unit(cross(d, [0, 0, 1])), a = unit([k[0], k[1]*s, k[2]*s]); return { J: [J[0]*s, J[1], J[2]], k: a, open, from, long: to-from, d: turned(unit(e), a, -open), w: turned([w[0]*s, w[1], w[2]], a, -open), e: null, v: 0 }; });
// half the width of the light at a share u of its length
const half = u => u < .2 ? .023+.007*u/.2 : .03;

const NEAR = { high: 2, see: true };
export default async X => {
  const { W, H } = X, D = await X.part('draw'), all = [...side(1), ...side(-1)], names = ['L', 'R'].flatMap(s => [1, 2, 3, 4, 5, 6].map(i => `blade${s}${i}`)), P = new Float64Array(12), LIT = new Float64Array(12), O = new Float64Array(3), D3 = new Float64Array(3), W3 = new Float64Array(3); const lie = lean(); const now = new Float64Array(4);      // 0 how far the light has grown, 1 how dark he has made himself, 2 the flare of a blow, 3 of a launch or a beat. Numbers kept in a `let` would each cost garbage in every step
  let on = false, real = false, last = null, chest = -1, hips = -1, act = null; const fly = new Float64Array(3), N = new Float64Array(9), told = [], ev = { used: 0, hits: 0 };      // fly: 0 seconds since the blades left, 0 = at home; 1 how far out they are, 0..1; 2 the turn of the ring
  const areas = await X.part('areas'), out = () => FAN.r*fly[1];
  // blade i on its way: flat in the ring, pointing outwards, turned with it. The first tenth and the last it is still on his back, so the two places are mixed
  const ring = (m, b, i) => { const g = H.yaw+(b.J[0] > 0 ? 1 : -1)*(i%6+.5)*.5236+fly[2], s = Math.sin(g), c = Math.cos(g), d = b.d, w = b.w, r = out()-b.long*.35, k = smooth(0, .16, fly[1]), x = H.p[0]+s*r, y = H.p[1]+FAN.high, z = H.p[2]+c*r;
    // rest pose to world: d goes outwards, w sideways, their cross product up
    const nx = d[1]*w[2]-d[2]*w[1], ny = d[2]*w[0]-d[0]*w[2], nz = d[0]*w[1]-d[1]*w[0]; for (let q = 0; q < 3; q++) { const e = q ? q === 1 ? ny : nz : nx; N[q*3] = s*d[q]+c*w[q]; N[q*3+1] = e; N[q*3+2] = c*d[q]-s*w[q]; }
    const J = b.J; for (let q = 0; q < 3; q++) { const o = q ? q === 1 ? y : z : x, home = m[12+q]+m[q]*J[0]+m[4+q]*J[1]+m[8+q]*J[2], at = home+(o-home)*k; for (let e = 0; e < 3; e++) m[e*4+q] += (N[e*3+q]-m[e*4+q])*k; m[12+q] = at-m[q]*J[0]-m[4+q]*J[1]-m[8+q]*J[2]; } };
  const cut = (e, d, ux, uz) => { if (told.includes(e) || X.C.strike(H, e, { ...(fly[0] < FAN.out+FAN.hang ? CUT : DRAW) }, ux, uz) === undefined) return; told.push(e); ev.hits++; X.C.count?.(H); };
  const ability = { name: 'Fan', cost: 24, wait: 9, on: false, loose: false, use() { if (H.act && !H.act.free || H.hp <= 0 || H.state === 'tether') return false; fly.fill(0); fly[0] = 1e-3; told.length = 0; ability.on = true; ev.used++; if (H.grounded) act = H.act = { name: 'bl_fan', clip: 'bl_fan', phase: 0, free: false }; X.sound('fan', { p: H.p, gain: 1, rate: 1.1 }); X.sound('glass', { p: H.p, gain: .35, rate: 1.3 }); W.light.flash({ p: [H.p[0], H.p[1]+1.2, H.p[2]], color: H.suit.light, r: 12, power: 46, life: .3 }); H.shake?.(.22, [0, -1, 0]); return true; } };
  const land = () => { fly.fill(0); told.length = 0; ability.on = false; };
  W.on('hit', e => { if (on && e.from === H) now[2] = 1; }); W.on('jump', e => { if (on && (e.flap || e.launch > 0)) now[3] = 1; });
  // once a picture, after his bones: where every blade is. M: his bones, rest pose to world
  const place = (dt, M) => {
    const e = clamp(H.body?.cur?.open[0] ?? 0), c = chest, h = hips; now[0] = Math.max(smooth(.45, 1, e), FAN.light*smooth(.10, .5, fly[1]));
    // how far his hips are bent against his chest, about the axis through both sides of him. The shut pack goes with it, lower ends towards the back
    const y = M[c+8]*M[h+4]+M[c+9]*M[h+5]+M[c+10]*M[h+6], x = M[c+4]*M[h+4]+M[c+5]*M[h+5]+M[c+6]*M[h+6], bend = clamp(LIE*Math.atan2(y, x), -MOST, MOST);
    const tilt = e > .3 && W.cam?.p ? lie(M, c, W.cam.p, dt) : 0;
    for (let i = 0; i < 12; i++) { const b = all[i], m = b.e.m, k = b.k, J = b.J, v = b.v = smooth(LATE*(i%6), 1, e), t = b.open*v, C = Math.cos(t), S = Math.sin(t), q = 1-C, l = bend*(1-v), cl = Math.cos(l), sl = Math.sin(l), a = k[0], n = k[1], z = k[2];
      // shut, all six turn about the joint of the first one, so that the pack stays one piece when he crouches (jy, jz: where that takes this joint); open, each about its own
      // the turn about its own axis, R, after the one about the side axis, both seen from the chest: columns of R*L
      const r0 = C+a*a*q, r1 = n*a*q+z*S, r2 = z*a*q-n*S, s0 = a*n*q-z*S, s1 = C+n*n*q, s2 = z*n*q+a*S, t0 = a*z*q+n*S, t1 = n*z*q-a*S, t2 = C+z*z*q, u0 = s0*cl+t0*sl, u1 = s1*cl+t1*sl, u2 = s2*cl+t2*sl, w0 = t0*cl-s0*sl, w1 = t1*cl-s1*sl, w2 = t2*cl-s2*sl, dy = J[1]-TOP[1], dz = J[2]-TOP[2], jy = J[1]+dy*(cl-1)-dz*sl, jz = J[2]+dy*sl+dz*(cl-1);
      // and the lean of the open fan on top of both, about the side axis again: upper blades up, lower ones down, so that the wing is seen from behind (parts/lean.js)
      const T = -tilt*v, ct = Math.cos(T), st = Math.sin(T), a1 = r1*ct-r2*st, a2 = r1*st+r2*ct, b1 = u1*ct-u2*st, b2 = u1*st+u2*ct, d1 = w1*ct-w2*st, d2 = w1*st+w2*ct;
      for (let j = 0; j < 3; j++) { const A = M[c+j], B = M[c+4+j], G = M[c+8+j]; m[j] = A*r0+B*a1+G*a2; m[4+j] = A*u0+B*b1+G*b2; m[8+j] = A*w0+B*d1+G*d2; m[12+j] = A*J[0]+B*jy+G*jz+M[c+12+j]-m[j]*J[0]-m[4+j]*J[1]-m[8+j]*J[2]; } if (fly[1] > 0) ring(m, b, i); } };
  const ready = () => { real = false; for (let i = 0; i < 12; i++) { const e = X.extra(names[i]); if (e.slot === undefined) return; e.m = all[i].e === e && e.m ? e.m : new Float32Array(16); e.m[15] = 1; all[i].e = e; } const g = H.glow, q = CORE*4, top = g ? Math.max(g[q], g[q+1], g[q+2]) : 0; for (let n = 0; n < 4; n++) for (let k = 0; k < 3; k++) LIT[n*3+k] = POWER[n]*Math.max(.03, top > 0 ? g[q+k]/top : [1, .4, .061][k])**DEEP[n]; chest = X.bone('chest'); hips = X.bone('hips'); if (chest < 0 || hips < 0) return; real = true; X.every(place); };
  return {
    lamp: [5, 12], // the wings are his own, not those of fx.js. In the glide two light trails start at the ends of the longest blades, i 0 his left, 1 his right (fx.js asks)
    wear: { wings: false, light: [1, .42, .08],
      trail(i, out) { if (!real || now[0] < .9 || fly[1] > 0) return false; if (H.body) W.figures.matrices(H); const b = all[i ? 7 : 1], m = b.e.m, J = b.J, l = b.from+b.long*now[0], x = J[0]+b.d[0]*l, y = J[1]+b.d[1]*l, z = J[2]+b.d[2]*l; for (let k = 0; k < 3; k++) out[k] = m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k]; return true; } },
    clips: CLIPS, ability, stats: ev,
    on() { on = true; now.fill(0); last = null; land(); }, off() { on = false; real = false; land(); if (act && H.act === act) H.act = null; act = null; }, dress() { ready(); },
    // hero.js writes H.seams anew in every step; what is done here comes on top
    update(dt) {
      if (act) { if (H.act !== act) act = null; else { act.phase += dt*(act.phase < 1 ? 7 : 2.4); if (act.phase > 1.8) act.free = true; if (act.phase >= 3) { H.act = null; act = null; } } }
      // out with a snap, one slow turn, home. Going out each of them is cut once; coming home the ring drags with it whoever is still inside
      if (fly[0] > 0) { const was = fly[0] < FAN.out+FAN.hang; fly[0] += dt; const t = fly[0], u = clamp(t/FAN.out), v = clamp((t-FAN.out-FAN.hang)/FAN.back); fly[1] = t >= WHOLE ? 0 : Math.max(1e-3, (1-(1-u)**3)*(1-v*v*(3-2*v))); fly[2] += dt*FAN.turn; if (was && t >= FAN.out+FAN.hang) { told.length = 0; X.sound('fold', { p: H.p, gain: .8, rate: 1.4 }); }
        if (t >= WHOLE) { land(); X.sound('clamp', { p: H.p, gain: .7, rate: 1.5 }); } else areas.hit(H.p, out()+.4, cut, NEAR); }
      const a = H.act, hide = H.crouch && H.grounded && !a && H.hp > 0 ? 1 : 0; if (a !== last) { if (a?.struck) { last = a; if (!a.react) now[2] = 1; } else if (!a) last = null; } now[1] += (hide-now[1])*(1-Math.exp(-(hide ? 5 : 14)*dt)); if (now[1] < .004) now[1] = 0; else if (now[1] > .996) now[1] = 1; now[2] *= Math.exp(-7*dt); if (now[2] < .01) now[2] = 0; now[3] *= Math.exp(-3*dt); if (now[3] < .01) now[3] = 0;
      H.seams = H.seams*(1-now[1])+H.charge*2.2*now[1]+now[2]*(W.settings?.reduceMotion ? .7 : 2.4);
    },
    glow() {
      if (!real || now[0] < .01 || H.hidden) return;      // first of all: shut wings cost nothing
      const p = (.8+.2*clamp((H.lumen ?? 60)/30))*(1-clamp((H.faded ?? 0)*1.6))*(REST+(1-REST)*Math.max(now[3], fly[1])); if (p < .02) return;
      Q[12] = .30; Q[13] = 4; Q[15] = .6;
      const eye = W.cam.p; for (let i = 0; i < 12; i++) { const b = all[i], m = b.e.m, J = b.J, d = b.d, w = b.w, L = b.long*now[0]; Q[14] = i+1;
        // in the world: O the joint, D3 along the blade, W3 across it
        for (let k = 0; k < 3; k++) { O[k] = m[k]*J[0]+m[4+k]*J[1]+m[8+k]*J[2]+m[12+k]; D3[k] = m[k]*d[0]+m[4+k]*d[1]+m[8+k]*d[2]; W3[k] = m[k]*w[0]+m[4+k]*w[1]+m[8+k]*w[2]; }
        // F the direction across the blade that shows the eye its full width. Too edge-on: turn W3 towards it, about the blade
        const q = b.from+L*.5, ex = eye[0]-O[0]-D3[0]*q, ey = eye[1]-O[1]-D3[1]*q, ez = eye[2]-O[2]-D3[2]*q; let fx = D3[1]*ez-D3[2]*ey, fy = D3[2]*ex-D3[0]*ez, fz = D3[0]*ey-D3[1]*ex; const fl = Math.sqrt(fx*fx+fy*fy+fz*fz);
        if (fl > 1e-3) { fx /= fl; fy /= fl; fz /= fl; const s = W3[0]*fx+W3[1]*fy+W3[2]*fz; if (Math.abs(s) < FACE) { const nx = W3[0]-fx*s, ny = W3[1]-fy*s, nz = W3[2]-fz*s, t = s < 0 ? -FACE : FACE, g = Math.sqrt((1-FACE*FACE)/(nx*nx+ny*ny+nz*nz)); W3[0] = nx*g+fx*t; W3[1] = ny*g+fy*t; W3[2] = nz*g+fz*t; } }
        for (let n = 0; n < 4; n++) { Q[9] = LIT[n*3]*p; Q[10] = LIT[n*3+1]*p; Q[11] = LIT[n*3+2]*p;
          // the four corners: near and far end, each at -1 and at 1 across
          for (let j = 0; j < 4; j++) { const u = CUTS[n+(j&1)]*L+(j&1 || !n ? 0 : GAP), y = j&2 ? 1 : -1, h = half(clamp(u/L))*y, l = b.from+u+SLANT*h; for (let k = 0; k < 3; k++) P[j*3+k] = O[k]+D3[k]*l+W3[k]*h; }
          // two triangles, each lit along the outer edge, which lies opposite its last corner
          for (let k = 0; k < 3; k++) { Q[k] = P[k]; Q[3+k] = P[3+k]; Q[6+k] = P[6+k]; } pane(D); for (let k = 0; k < 3; k++) { Q[k] = P[9+k]; Q[3+k] = P[6+k]; Q[6+k] = P[3+k]; } pane(D); } }
    },
    // only until the model is there
    stand: { colours: { 'midnight suit': [.0105, .0102, .010, .88, 0], panel: [.0215, .0208, .020, .5, .1], gunmetal: [.088, .083, .076, .4, .6], 'black glass': [.004, .004, .005, .3, .6], sole: [.012, .012, .012, .85, 0] }, lights: { 'solar seam': [5, 1.55, .17], 'helmet line': [5, 1.55, .17] } },
  };
};
