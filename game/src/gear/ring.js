// The ring the rig throws up around his forearm: eight plates of light, one for each tool. The world slows while it is open; the hand or the mouse leans towards one.
import { clamp, damp } from '../engine/math.js';
export const GOLD = [1, .62, .26], AMBER = [1, .42, .09], IVORY = [1, .90, .72], CYAN = [.10, .85, 1.05], CORAL = [1, .34, .20], DIM = [.42, .47, .50];
// signs of the tools as strokes in a square from -1 to 1, our own
export const SIGN = { lure: '0 .95 .3 .62 0 .3 -.3 .62 0 .95|-.62 -.95 -.44 -.05 0 .14 .44 -.05 .62 -.95|-.95 .1 -.8 -.5|.95 .1 .8 -.5', snare: '-.95 .8 -.95 .1|.95 .8 .95 .1|-.95 .45 -.4 .05 0 -.02 .4 .05 .95 .45|0 -.02 -.2 -.45 0 -.9 .2 -.45 0 -.02', kite: '0 .95 .8 .1 0 -.55 -.8 .1 0 .95|-.8 .1 .8 .1|0 .95 0 -.55|-.3 -.95 0 -.55 .3 -.95',
  prism: '-.45 .8 .1 .95 .1 -.95 -.45 -.8 -.45 .8|.95 .7 .1 .05 .95 -.6|.62 .72 .95 .7 .84 .4', listener: '-.5 -.5 -.5 .5 -.15 .62 -.15 -.62 -.5 -.5|.15 .3 .3 0 .15 -.3|.45 .6 .72 0 .45 -.6|-.95 .9 -.95 -.9', overdrive: '0 -.7 -.95 -.45|0 -.7 -.85 .3|0 -.7 -.4 .9|0 -.7 .4 .9|0 -.7 .85 .3|0 -.7 .95 -.45|-.95 -.45 -.85 .3 -.4 .9|.95 -.45 .85 .3 .4 .9' };
export const strokes = s => { if (typeof s !== 'string') return new Float32Array(s); const o = []; for (const l of s.split('|')) { const n = l.trim().split(/\s+/).map(Number); for (let i = 0; i+3 < n.length; i += 2) o.push(n[i], n[i+1], n[i+2], n[i+3]); } return new Float32Array(o); };
for (const k in SIGN) SIGN[k] = strokes(SIGN[k]);
export function createRing(X) {
  const { W, H, D, E } = X, mid = [0, 0, 0], q = [0, 0, 0], r0 = [0, 0, 0], r1 = [0, 0, 0], r2 = [0, 0, 0], r3 = [0, 0, 0], hand = [0, 0, 0], opt = { align: .5, xray: 1, a: 1 }, N = 8, lift = new Float32Array(N); let k = 0, x = 0, y = 0, pick = 0;
  const place = (o, dx, dy) => { const u = D.right, v = D.top; for (let i = 0; i < 3; i++) o[i] = mid[i]+u[i]*dx+v[i]*dy; return o; };
  // a tool's sign at a point, size in pixels of a 900 line picture
  X.sign = (id, p, size, c, a = 1, w = 1.3, xray = 1) => { const S = SIGN[id], s = D.scale(p)*size, u = D.right, v = D.top; for (let i = 0; i < S.length; i += 4) D.seg(p[0]+(u[0]*S[i]+v[0]*S[i+1])*s, p[1]+(u[1]*S[i]+v[1]*S[i+1])*s, p[2]+(u[2]*S[i]+v[2]*S[i+1])*s, p[0]+(u[0]*S[i+2]+v[0]*S[i+3])*s, p[1]+(u[1]*S[i+2]+v[1]*S[i+3])*s, p[2]+(u[2]*S[i+2]+v[2]*S[i+3])*s, w, c[0], c[1], c[2], xray, a); };
  const at = i => Math.PI/2-i*Math.PI*2/N, R = { open: false, get on() { return k; }, get pick() { return R.open ? pick : -1; },
    start(slot) { R.open = true; pick = slot; x = Math.cos(at(slot))*.5; y = Math.sin(at(slot))*.5; X.shot('finsOpen', { gain: .2, rate: 1.5, wet: .2 }); X.tell('ring', 'open'); },
    stop() { R.open = false; X.shot('finsClose', { gain: .2, rate: 1.4, wet: .2 }); X.tell('ring', 'close'); return pick; },
    update(real) {
      k = damp(k, R.open ? 1 : 0, R.open ? 16 : 20, real); if (k < .004) { k = 0; return; } for (let i = 0; i < N; i++) lift[i] = damp(lift[i], R.open && i === pick ? 1 : 0, 18, real); X.body.hand('L', hand); if (R.open) { const s = Math.sin(H.yaw), c = Math.cos(H.yaw); q[0] = H.p[0]+c*.16+s*.42; q[1] = H.p[1]+1.34; q[2] = H.p[2]-s*.16+c*.42; X.body.reach('L', q, .95, { turn: 0, len: .72 }); }
      if (!R.open) return; W.combat?.slowmo?.(.16, .22); const I = W.input, l = I.look; x += l[0]*6; y -= l[1]*6; if (I.pad && Math.hypot(I.move[0], I.move[1]) > .5) { x = I.move[0]; y = I.move[1]; } l[0] = l[1] = 0; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
      if (m > .32) { const n = ((Math.round((Math.PI/2-Math.atan2(y, x))/(Math.PI*2/N))%N)+N)%N; if (n !== pick) { pick = n; X.shot('tick', { gain: .22, rate: 1.1+n*.08, wet: .1 }); } } },
    glow() {
      if (!k) return; const c = W.cam, u = D.right, v = D.top, dist = 3.2, s = 2*Math.tan(c.fov/2)/900*dist; for (let i = 0; i < 3; i++) mid[i] = c.p[i]+c.dir[i]*dist+v[i]*18*s; const e = k*k*(3-2*k), a = e, r = 160*s*(.72+.28*e);
      D.face(mid, r*.40, 0, 6.2832, 40, 1.1, GOLD, 1, a*.5); D.face(mid, r*1.42, 0, 6.2832, 60, 1, AMBER, 1, a*.22); for (let i = 0; i < 40; i++) { const t = i/40*6.2832, L = i%8 ? 1.45 : 1.50, C = Math.cos(t), S = Math.sin(t); place(r0, C*r*1.42, S*r*1.42); place(r1, C*r*L, S*r*L); D.line(r0, r1, 1, AMBER, 1, a*.35); }
      if (hand[0] || hand[2]) { place(r0, -r*.28, -r*.28); D.line(hand, r0, 1.2, GOLD, 1, a*.7, a*.15, .05, .25, .6); }      // thrown from the rib over his forearm
      for (let i = 0; i < N; i++) { const t = E.slots[i]; if (!t) continue; const g = at(i), l = lift[i], have = t.have, rr = r*(1+.10*l), h = .345, C = have ? l > .5 ? GOLD : AMBER : DIM, b = (.45+.75*l)*a*(have ? 1 : .75);
        const cut = (o, da, rad) => place(o, Math.cos(g+da)*rad, Math.sin(g+da)*rad), i0 = rr*.52, i1 = rr*1.34; cut(r0, h*.86, i0); cut(r1, h, i1); cut(r2, -h, i1); cut(r3, -h*.86, i0);
        D.line(r1, r2, 1+l, C, 1, b); D.line(r0, r1, 1, C, 1, b*.8); D.line(r2, r3, 1, C, 1, b*.8); D.line(r3, r0, 1, C, 1, b*.8); for (let j = 0; j < 3; j++) q[j] = C[j]*(.10+.34*l)*a; D.quad(r0, r1, r2, r3, q, .42*a, i*3+1, 0, .5);
        cut(q, 0, rr*.99); X.sign(t.id, q, 17+4*l, have ? l > .5 ? IVORY : GOLD : DIM, a*(.7+.5*l), 1.4); if (t.wait > 0) D.face(q, 27*s, Math.PI/2, Math.PI/2+6.2832*(1-t.wait), 24, 1.4, AMBER, 1, a*.6); if (t.on) D.face(q, 29*s, 0, 6.2832, 20, 1, CYAN, 1, a*.5);
        opt.a = a*(.35+.65*l); if (l > .3) { opt.oy = -4; D.text(have ? t.name : 'NOT YET', mid, 13, have ? IVORY : DIM, opt); opt.oy = -24; if (have) D.text(t.id === 'overdrive' ? String(Math.round(E.charge*100))+'%' : String(t.cost), mid, 9, GOLD, opt); opt.oy = 0; } } } };
  return R;
}
