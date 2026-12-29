// Curfew: a gauge for a face, two broad stiff wings like window shutters, and pale green light like the hands of an old watch. When he says so, the lamps go out.
// Gets around: on wings (`fly`). Fights in whatever style was chosen in the loadout; the suit only adds that he is light on his feet and hard to see.
// Lights out (Z): every lamp within 25 m dies from him outwards and stays dead for eight seconds. Whoever stands in the dark loses him and the nerve, and he sees them all, pale green, through walls. Then the light comes back from the edge inwards.
// The dial on his face has one hand, the joint `dialHand`: at rest it points at full, `open` in the model is how far it turns until empty. It shows his light, H.lumen as a share of its most, full at the bottom right, over the top to empty at the left, like the gauge on a tank. It swings a little too far and back.
// The lamps are the city's own: he takes their charge as he does when he drains them, and gives back exactly what he took. Nothing about the light has to be worked out anew.
import { clamp } from '../engine/math.js';
import { hyp } from './parts/len.js';
const R = 25, SECS = 8, MOST = 192, RUN = 60, LIGHT = [.66, 1, .46], SEEN = [1.0, 1.5, .70], DARK = { r: R, high: 14, secs: SECS, cloud: 0, seen: .1, out: 0 }, SHOW = { r: R, secs: SECS, color: SEEN }, WAVE = { width: 1.2, dark: .34 }, TINT = [.53, .82, .37];
const x = k => v => v*k;
const CLIPS = { cur_out: { keys: [[0, {}],
  // the open hand goes up, closes, and comes down as if it pulled a cord
  [.55, { hip: [0, -.06, 0], hr: [-2, -14, 0], sp: [-4, -4, 0], ch: [-8, -6, 0], hd: [-10, 16, 0], R: { to: [.10, .92, .24], w: [-20, 0, 0] }, L: { to: [.14, -.62, .30], w: [0, 0, 0] } }, 'out'], [1, { hip: [0, -.22, .03], hr: [14, 12, 0], sp: [8, 4, 0], ch: [6, 6, 0], hd: [-22, -14, 0], R: { to: [.02, -.18, .46], w: [30, 0, 0] }, L: { to: [.30, -.60, .06], w: [0, 0, 0] } }, 'in3'], [2, { hip: [0, -.20, .03], hr: [12, 12, 0], sp: [6, 4, 0], ch: [6, 6, 0], hd: [-18, -14, 0], R: { to: [.04, -.24, .44], w: [30, 0, 0] }, L: { to: [.28, -.60, .08], w: [0, 0, 0] } }, 'out'], [3, {}]] } };
export default async X => {
  const { W, H } = X, V = await X.part('smoke'), M = await X.part('marks'), wings = (await X.part('wings')).make({ names: ['wingL', 'wingR'] }), lamps = new Array(MOST).fill(null), had = new Float32Array(MOST), far = new Float32Array(MOST), mid = [0, 0, 0], st = new Float64Array(3), ev = { used: 0, lamps: 0 }; let n = 0, act = null;      // st: 0 seconds in, 1 1 while it is dark and 2 while the light comes back
  let hand = null; const dial = new Float64Array(2), share = () => clamp(H.lumen/(H.tune?.lumen?.max ?? 100));      // dial: 0 where the hand stands, 1 how fast it goes
  const point = (dt, out) => { nod(out); const h = Math.min(dt, .033); dial[1] += ((share()-dial[0])*170-dial[1]*17)*h; dial[0] += dial[1]*h; if (dial[0] < 0 || dial[0] > 1) { dial[0] = clamp(dial[0]); dial[1] *= -.25; } hand.turn = (hand.open || 4.712)*(1-dial[0]); };      // it knocks softly against both ends
  // the gauge is a disc a hand wide: his head goes at most 18 degrees down and 60 to the side against his chest, or its edge would cut into collar and shoulders. Turned the shortest way back, about the joint of the head
  let hb = -1, cb = -1, hj = null; const DOWN = -18*Math.PI/180, SIDE = 60*Math.PI/180;
  const nod = O => { if (hb < 0 || cb < 0) return; const fx = O[hb+8], fy = O[hb+9], fz = O[hb+10], x = fx*O[cb]+fy*O[cb+1]+fz*O[cb+2], y = fx*O[cb+4]+fy*O[cb+5]+fz*O[cb+6], z = fx*O[cb+8]+fy*O[cb+9]+fz*O[cb+10], l = Math.sqrt(x*x+y*y+z*z) || 1, up = Math.asin(clamp(y/l, -1, 1)), side = Math.atan2(x, z), u = Math.max(up, DOWN), v = clamp(side, -SIDE, SIDE); if (u === up && v === side) return;
    const a = Math.sin(v)*Math.cos(u), b = Math.sin(u), c = Math.cos(v)*Math.cos(u), k = O[cb]*O[cb]+O[cb+1]*O[cb+1]+O[cb+2]*O[cb+2], q = 1/Math.sqrt(k), gx = (O[cb]*a+O[cb+4]*b+O[cb+8]*c)*q, gy = (O[cb+1]*a+O[cb+5]*b+O[cb+9]*c)*q, gz = (O[cb+2]*a+O[cb+6]*b+O[cb+10]*c)*q, m = 1/(Math.sqrt(fx*fx+fy*fy+fz*fz) || 1), ex = fx*m, ey = fy*m, ez = fz*m, nx = ey*gz-ez*gy, ny = ez*gx-ex*gz, nz = ex*gy-ey*gx, co = ex*gx+ey*gy+ez*gz, h = 1/(1+Math.max(-.9, co));      // v + n x v + h n x (n x v)
    const px = O[hb]*hj[0]+O[hb+4]*hj[1]+O[hb+8]*hj[2]+O[hb+12], py = O[hb+1]*hj[0]+O[hb+5]*hj[1]+O[hb+9]*hj[2]+O[hb+13], pz = O[hb+2]*hj[0]+O[hb+6]*hj[1]+O[hb+10]*hj[2]+O[hb+14]; O[hb+12] -= px; O[hb+13] -= py; O[hb+14] -= pz;
    for (let i = hb; i < hb+16; i += 4) { const X1 = O[i], Y1 = O[i+1], Z1 = O[i+2], cx = ny*Z1-nz*Y1, cy = nz*X1-nx*Z1, cz = nx*Y1-ny*X1; O[i] = X1+cx+h*(ny*cz-nz*cy); O[i+1] = Y1+cy+h*(nz*cx-nx*cz); O[i+2] = Z1+cz+h*(nx*cy-ny*cx); } O[hb+12] += px; O[hb+13] += py; O[hb+14] += pz; };
  const take = l => { if (n >= MOST || !(l.charge > .02)) return; const x = l.p[0]-mid[0], y = l.p[1]-mid[1], z = l.p[2]-mid[2], d = hyp(x, y, z); if (d > R) return; lamps[n] = l; had[n] = l.charge; far[n++] = d; };
  const give = i => { const l = lamps[i]; if (l.charge < had[i]) l.charge = had[i]; lamps[i] = lamps[--n]; had[i] = had[n]; far[i] = far[n]; lamps[n] = null; };
  const ability = { name: 'Lights out', cost: 40, wait: 22, on: false, loose: true,
    // pressed again: enough, the light may come back (not in the first second, so that a hasty second press does not waste it)
    again() { if (st[1] !== 1 || st[0] < 1) return; st[0] = SECS; st[1] = 2; ability.on = false; V.stop(); M.stop(); X.sound('ignite1', { p: mid, gain: .8 }); }, use() {
    if (H.act && !H.act.free || H.hp <= 0) return false; back(); for (let i = 0; i < 3; i++) mid[i] = H.p[i]; W.city.eachLamp?.(mid, R, take); st[0] = 0; st[1] = 1; ability.on = true; V.fill(mid, DARK); M.show(SHOW); ev.used++; ev.lamps = n;
    if (H.grounded && H.state === 'ground') act = H.act = { name: 'cur_out', clip: 'cur_out', phase: 0, free: false }; X.sound('swell', { p: mid, gain: .5, rate: .5 }); X.sound('fold', { p: mid, gain: .7, rate: .5, after: .12 }); W.fx?.wave?.(mid, R, RUN, TINT, WAVE); W.emit('lightsout', { p: mid, r: R, secs: SECS }); return true; } };
  const back = () => { while (n) give(n-1); st[1] = 0; ability.on = false; };
  // out: from him outwards. What burns again by itself in the meantime is put out again
  function out() { const r = st[0]*RUN; for (let i = 0; i < n; i++) if (far[i] < r) lamps[i].charge = 0; }
  // and back, from the edge inwards
  function home() { const r = R-(st[0]-SECS)*RUN*.7; for (let i = n-1; i >= 0; i--) if (far[i] >= r) give(i); if (!n) st[1] = 0; }
  return {
    // broad stiff wings: they carry more and sink less, but they are slow and lazy in a dive
    tune: { glide: { k: x(1.22), cd0: x(.84), ck: x(.90), trim: x(.86), bankRate: x(.88), cdFold: x(1.2) }, dive: { max: x(.90) } },
    wear: { fly: 'wings', wings: false, noise: .7, seen: .75, frail: 1.08, parry: 1, light: LIGHT, trail(i, out) { return wings.trail(i, out); } }, clips: CLIPS, ability, stats: ev,
    dress() { wings.on(); hand = X.extra('dialHand'); dial[0] = share(); dial[1] = 0; hj = X.joints('head'); hb = hj ? X.bone('head') : -1; cb = X.bone('chest'); if (hand.slot !== undefined) X.every(point); }, off() { back(); if (act && H.act === act) H.act = null; act = null; },
    update(dt) {
      if (act) { if (H.act !== act) act = null; else { act.phase += dt*4.2; if (act.phase > 1.3) act.free = true; if (act.phase >= 3) { H.act = null; act = null; } } }
      if (!st[1]) return; st[0] += dt; if (H.hp <= 0) { back(); return; } if (st[1] === 1) { out(); if (st[0] >= SECS) { st[1] = 2; ability.on = false; X.sound('ignite1', { p: mid, gain: .8 }); } } else home(); },
  };
};
