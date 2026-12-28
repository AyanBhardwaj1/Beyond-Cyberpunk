// The ring the rig throws up around his forearm: eight plates of light, one for each tool. The world slows while it is open; the hand or the mouse leans towards one.
import { clamp, damp } from '../engine/math.js';
import { num } from './font.js';
export const GOLD = [1, .62, .26], AMBER = [1, .42, .09], IVORY = [1, .90, .72], CYAN = [.10, .85, 1.05], CORAL = [1, .34, .20], DIM = [.42, .47, .50];
const HOT = [1.9, 1.05, .36], WHITE = [2.0, 1.75, 1.35], NIGHT = [0, 0, 0];
// signs of the tools as strokes in a square from -1 to 1, our own
export const SIGN = { lure: '0 .95 .3 .62 0 .3 -.3 .62 0 .95|-.62 -.95 -.44 -.05 0 .14 .44 -.05 .62 -.95|-.95 .1 -.8 -.5|.95 .1 .8 -.5', snare: '-.95 .8 -.95 .1|.95 .8 .95 .1|-.95 .45 -.4 .05 0 -.02 .4 .05 .95 .45|0 -.02 -.2 -.45 0 -.9 .2 -.45 0 -.02', kite: '0 .95 .8 .1 0 -.55 -.8 .1 0 .95|-.8 .1 .8 .1|0 .95 0 -.55|-.3 -.95 0 -.55 .3 -.95',
  prism: '-.45 .8 .1 .95 .1 -.95 -.45 -.8 -.45 .8|.95 .7 .1 .05 .95 -.6|.62 .72 .95 .7 .84 .4', listener: '-.5 -.5 -.5 .5 -.15 .62 -.15 -.62 -.5 -.5|.15 .3 .3 0 .15 -.3|.45 .6 .72 0 .45 -.6|-.95 .9 -.95 -.9', // three tools that src/skiff brings along with their own signs. Until then their places show what is to come
  fade: '-.12 .95 .12 .95 .24 .72 .12 .5|-.12 .5 -.24 .72|-.5 .32 -.62 -.1|.5 .32 .62 -.1|-.3 .42 .1 .42|.3 -.2 .34 -.55|-.3 -.2 -.38 -.95|.38 -.75 .4 -.95|-.05 -.35 0 -.6',
  heel: '-.42 .9 -.42 .1 .5 -.02 .62 -.2 .55 -.38 -.45 -.38 -.55 .1 -.42 .9|-.42 -.55 -.42 -.95|-.12 -.55 -.12 -.8|.18 -.55 .18 -.95|.44 -.55 .44 -.75',
  shards: '-.9 .35 -.45 .62 .05 .5 .05 .2 -.45 .05 -.9 .35|-.1 -.1 .4 .2 .9 .02 .9 -.28 .4 -.42 -.1 -.1|-.6 -.55 -.2 -.32 .2 -.5 .2 -.75 -.2 -.92 -.6 -.55',
  overdrive: '0 -.7 -.95 -.45|0 -.7 -.85 .3|0 -.7 -.4 .9|0 -.7 .4 .9|0 -.7 .85 .3|0 -.7 .95 -.45|-.95 -.45 -.85 .3 -.4 .9|.95 -.45 .85 .3 .4 .9' };
export const strokes = s => { if (typeof s !== 'string') return new Float32Array(s); const o = []; for (const l of s.split('|')) { const n = l.trim().split(/\s+/).map(Number); for (let i = 0; i+3 < n.length; i += 2) o.push(n[i], n[i+1], n[i+2], n[i+3]); } return new Float32Array(o); };
for (const k in SIGN) SIGN[k] = strokes(SIGN[k]);
export function createRing(X) {
  const { W, H, D, E } = X, mid = [0, 0, 0], q = [0, 0, 0], r0 = [0, 0, 0], r1 = [0, 0, 0], r2 = [0, 0, 0], r3 = [0, 0, 0], hand = [0, 0, 0], opt = { align: .5, xray: 1, a: 1, oy: 0, w: 1.15 }, N = 8, lift = new Float32Array(N); let k = 0, x = 0, y = 0, pick = 0;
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
      if (!k) return; const c = W.cam, u = D.right, v = D.top, dist = 2.2, s = 2*Math.tan(c.fov/2)/900*dist; for (let i = 0; i < 3; i++) mid[i] = c.p[i]+c.dir[i]*dist+v[i]*16*s; const e = k*k*(3-2*k), a = e, r = 212*s*(.72+.28*e), now = E.slots[pick];
      for (let j = 0; j < 3; j++) mid[j] += c.dir[j]*.02; place(r0, -2600*s, 1500*s); place(r1, 2600*s, 1500*s); place(r2, 2600*s, -1500*s); place(r3, -2600*s, -1500*s); D.quad(r0, r1, r2, r3, NIGHT, 1.95*e, 0, 0, 0); for (let j = 0; j < 3; j++) mid[j] -= c.dir[j]*.02;      // the street sinks into the dark behind it, himself included
      D.face(mid, r*.44, 0, 6.2832, 48, 2, HOT, 1, a*.9); D.face(mid, r*1.44, 0, 6.2832, 72, 1.6, AMBER, 1, a*.8); for (let i = 0; i < 72; i++) { const t = i/72*6.2832+W.time*.05, L = i%9 ? 1.47 : 1.53, C = Math.cos(t), S = Math.sin(t); place(r0, C*r*1.45, S*r*1.45); place(r1, C*r*L, S*r*L); D.line(r0, r1, 1.4, AMBER, 1, a*.7); } { const t = W.time*1.6; D.face(mid, r*1.40, t, t+.9, 12, 2.4, HOT, 1, a*.8); D.face(mid, r*1.40, t+3.1416, t+4.04, 12, 2.4, HOT, 1, a*.8); }
      if (hand[0] || hand[2]) { place(r0, -r*.31, -r*.31); D.line(hand, r0, 2, GOLD, 1, a, a*.3, .05, .25, .6); }      // thrown from the rib over his forearm
      for (let i = 0; i < N; i++) { const t = E.slots[i]; if (!t) continue; const g = at(i), l = lift[i], have = t.have, rr = r*(1+.07*l), h = .355, C = have ? l > .5 ? HOT : AMBER : DIM, b = (.8+.8*l)*a*(have ? 1 : .6);
        const cut = (o, da, rad) => place(o, Math.cos(g+da)*rad, Math.sin(g+da)*rad), i0 = rr*.54, i1 = rr*1.33; cut(r0, h*.88, i0); cut(r1, h, i1); cut(r2, -h, i1); cut(r3, -h*.88, i0);
        D.line(r1, r2, 2+2*l, C, 1, b); D.line(r0, r1, 1.5, C, 1, b*.8); D.line(r2, r3, 1.5, C, 1, b*.8); D.line(r3, r0, 1.5+l, C, 1, b*.9); for (let j = 0; j < 3; j++) q[j] = C[j]*(have ? .16+.55*l : .08)*a; D.quad(r0, r1, r2, r3, q, .5*a, i*3+1, 0, .5);
        cut(q, 0, rr*.97); X.sign(t.id, q, 29+7*l, have ? l > .5 ? WHITE : GOLD : DIM, a*(have ? 1.1+.5*l : 1.1+.4*l), have ? 2.4+.8*l : 1.7); if (t.wait > 0) D.face(q, 44*s, Math.PI/2, Math.PI/2+6.2832*(1-t.wait), 30, 2.4, AMBER, 1, a); if (t.on) D.face(q, 47*s, 0, 6.2832, 26, 1.6, CYAN, 1, a);
        cut(q, 0, rr*1.21); opt.a = a*(have ? .9 : .7); opt.oy = -5; opt.w = 1; D.text(have ? num(i+1) : when(t, true), q, (have ? 11 : 12)*Math.min(1.35, D.small), have ? C : IVORY, opt); }
      if (!now) return; const have = now.have, f = D.small; opt.a = a*(have ? .85 : 1.2); opt.oy = 2; opt.w = 1.7; D.text(now.name, mid, Math.min(23*f, 150/now.name.length), have ? WHITE : IVORY, opt); opt.a = a; opt.w = 1.1; opt.oy = -14-14*f; D.text(have ? cost(now) : when(now), mid, have ? 11*f : Math.min(11*f, 9.6*Math.min(1.12, f)), have ? GOLD : AMBER, opt); const L = said(now); for (let i = 0; i < L.length; i++) { opt.oy = -362-15*(f-1)-i*(12+16*f); opt.a = a*(have ? .95 : .6); opt.w = 1; D.text(L[i], mid, 15*f, IVORY, opt); } opt.oy = 0; opt.w = 1.15; } };
  // when a tool that is not his yet will be, by the story's own order: M4 on its plate, the whole sentence in the middle once he points at it
  const AFTER = { lure: 'first', snare: 'court', listener: 'runner', heel: 'runner', kite: 'beat', overdrive: 'pulse', prism: 'water', fade: 'water', shards: 'home' }, soon = new Map();
  const when = (t, short) => { const key = t.id+(short ? 's' : 'l'); let w = soon.get(key); if (w) return w; const m = W.story?.list?.find?.(m => m.id === AFTER[t.id]); if (!m) return short ? '' : 'NOT YET'; soon.set(key, w = (short ? 'M' : 'AFTER MISSION ')+m.n); return w; };
  // what it does, in capitals, one sentence to a line, worked out once for every tool
  const words = new Map(), costs = new Map(), said = t => { let w = words.get(t.line); if (!w) words.set(t.line, w = t.line.toUpperCase().split('. ').map((l, i, a) => i < a.length-1 ? l+'.' : l)); return w; }, cost = t => { let w = costs.get(t.cost); if (!w) costs.set(t.cost, w = t.cost+' LIGHT'); return w; };
  return R;
}
