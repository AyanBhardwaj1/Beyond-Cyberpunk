// What a long, unbroken flow earns: two finishers for a whole group. And tools thrown in between two blows, without a stop.
//   carousel  (8 blows)   he takes the nearest by the wrists, whirls them round through everybody close by and lets them go at somebody further off
//   undertow  (16 blows)  lines of light to everybody around; on the beat he hauls them all in, and lays them down with both palms on the ground
//   weave                 1 lure, 2 snare, 4 prism, 7 shards (or the tool in hand with X) pressed inside a string: thrown in passing, and the string goes on
// A tool may bring its own way to be woven in: tool.weave(H, target) -> true. Without it the calls below are used.
import { clamp, wrap } from '../engine/math.js';
import { MOVES, bigOf } from './moves.js';
import { standing } from './react.js';
const len = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage on every call
const KEYS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], WOVEN = { lure: 1, snare: 1, prism: 1, shards: 1 }, GOLD = [1, .66, .28];

export function createFinish(W, C, P) {
  const { begin, done, release, land, stick, dir, sees, flat, damp, take, held, whither } = P, tool = { t: null, at: -9 }, a3 = [0, 0, 0], b3 = [0, 0, 0], caught = []; let prism = null;
  const foes = (H, r, high = 2.2) => { let n = 0; for (const a of W.actors) if (a.team === 'choir' && !a.dead && !a.hidden && (a.alert ?? 1) >= .6 && flat(a.p, H.p) < r && Math.abs(a.p[1]-H.p[1]) < high) n++; return n; };
  C.finisher = H => C.tier && H.grounded && !(H.act && !H.act.free) ? foes(H, C.tier > 1 ? 8.5 : 4) > 0 ? C.tier > 1 ? 'undertow' : 'carousel' : null : null;

  const swingable = H => { let best = null, c = 1e9; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden || a.foe || a.act?.pinned || a.act?.name === 'hanging' || a.act?.name === 'hoisted') continue; const d = flat(a.p, H.p); if (d > 4.5 || Math.abs(a.p[1]-H.p[1]) > 1.4 || !sees(H, a)) continue; const k = d+(bigOf(a) ? 3 : 0)+(standing(a) ? 0 : 1.5); if (k < c) { c = k; best = a; } } return best; };
  // the camera goes down and in, from the side it already stands on, as far as the walls let it
  let shot = null;                                                                 // the act the borrowed camera belongs to
  const lean = (H, r, y, fov, time) => {
    if (!H.shot || W.settings?.reduceMotion) return; const S = W.city.solid, k = W.cam.dir, back = Math.atan2(-k[0], -k[2]), at = [H.p[0], H.p[1]+1.05, H.p[2]], l = len(1, y);
    let best = null, c = 1e9; for (const o of [.35, -.35, 0, .8, -.8, 1.2, -1.2]) { const u = [Math.sin(back+o)/l, y/l, Math.cos(back+o)/l]; if (S.ray(at, u, r+.3)) continue;
      let w = Math.abs(o)*.6; for (const a of W.actors) { if (a.team !== 'choir' || a.dead || a.hidden) continue; const x = a.p[0]-at[0], z = a.p[2]-at[2], m = len(u[0], u[2]), k = (x*u[0]+z*u[2])/m; if (k < .4 || k > r*m+.6) continue; const off = Math.abs(x*u[2]-z*u[0])/m, top = a.p[1]+(a.h ?? 1.8)-(at[1]+k*u[1]/m); if (off < .75 && top > -.1) w += 1+(k > r*m-1.6 ? 2 : 0); }      // somebody between him and the camera, or standing in front of the lens
      if (w < c) { c = w; best = u; } }
    if (best) { H.shot({ p: at.map((q, i) => q+best[i]*r), look: at, fov, time }); shot = H.act; } };
  // given back as soon as he does something else, or on any of the keys that get him out of it. Turning the view ends it too (camera.js)
  const giveCamera = H => { if (!shot) return; const I = W.input; if (H.act === shot && !I.hit('dash') && !I.hit('jump') && !I.hit('parry') && !I.hit('burst')) return; shot = null; H.shot?.(null); };
  const P2 = {};
  P2.finish = H => {
    const kind = C.finisher(H); if (!kind) return false; C.style.fresh(); if (C.style.of[kind]) return styled(H, kind);
    if (kind === 'undertow') {
      caught.length = 0; for (const a of W.actors) if (caught.length < MOVES.undertow.most && a.team === 'choir' && !a.dead && !a.hidden && a.act?.name !== 'hanging' && flat(a.p, H.p) < MOVES.undertow.reach && Math.abs(a.p[1]-H.p[1]) < 2.4 && sees(H, a)) caught.push(a); if (!caught.length) return false;
      let n = 1; while (C.beatIn(n) < MOVES.undertow.windup) n++; const wind = Math.min(C.beatIn(n), MOVES.undertow.windup+.5), act = begin(H, MOVES.undertow, null, { wind, left: wind, list: [...caught], tied: 0 }); C.charge = C.tier = 0; lean(H, 6.4, .34, .92, wind+.95); W.emit('finisher', { p: H.p, kind, n: act.list.length }); return true; }
    const t = swingable(H); if (!t) return false; begin(H, MOVES.carousel, t, { seen: [t], wind: Math.max(MOVES.carousel.windup, (flat(t.p, H.p)-1)/20), left: Math.max(MOVES.carousel.windup, (flat(t.p, H.p)-1)/20) }); C.charge = C.tier = 0; lean(H, 5.0, .52, .82, 1.2); W.emit('finisher', { p: H.p, kind, n: 1 }); return true;
  };

  // ---- the two of them, every frame
  P2.group = (H, a, m, dt) => {
    if (m.style) script(H, a, m, dt); else if (a.role === 'undertow') undertow(H, a, m, dt); else carousel(H, a, m, dt);
    if (-a.left > m.free) release(a); if (-a.left > m.active+m.recover) done(H); };
  // ---- the finishers of a style: a list of blows, one after another, on the same or on the next one, or a hold with everybody near going down
  const prey = (H, a, far, seen) => { let best = null, c = 1e9; for (const e of W.actors) { if (e.team !== 'choir' || e.dead || e.hidden || e.act?.pinned || e.act?.name === 'hanging' || e.act?.name === 'hoisted' || seen?.includes(e)) continue; const d = flat(e.p, H.p); if (d > far || Math.abs(e.p[1]-H.p[1]) > 1.6 || !sees(H, e)) continue; const k = d+(standing(e) ? 0 : 3)+(e === a?.goal ? -1 : 0); if (k < c) { c = k; best = e; } } return best; };
  const styled = (H, kind) => {
    const m = C.style.of[kind], t = prey(H, null, m.group > 1 ? 8.5 : 4.5); if (!t) return false; const q = m.big && (t.foe || bigOf(t)) ? MOVES[m.big] ?? m : m, wind = Math.max(q.windup, (flat(t.p, H.p)-q.reach*.8)/20), a = begin(H, q, t, { wind, left: wind }); a.seen = [t]; a.goal = t; C.charge = C.tier = 0; lean(H, 5.2, .46, .84, wind+q.active*.9); W.emit('finisher', { p: H.p, kind, n: 1, move: q.name }); return true; };
  // towards somebody, to be at arm's length when the time has come
  const chase = (H, a, t, reach, left, dt) => { const x = t.p[0]-H.p[0], z = t.p[2]-H.p[2], d = len(x, z) || 1; if (d > .25) { a.dx = x/d; a.dz = z/d; } const s = clamp((d-reach*.82)/Math.max(left, .014), -3, 21); H.v[0] = a.dx*s+t.v[0]*.15; H.v[2] = a.dz*s+t.v[2]*.15; H.yaw += clamp(wrap(Math.atan2(a.dx, a.dz)-H.yaw)*Math.min(1, dt*26), -dt*38, dt*38); H.lookAt?.(t.p); };
  const script = (H, a, m, dt) => {
    const L = m.steps, s = -a.left; if (a.left > 0) { chase(H, a, a.target, m.reach, a.left, dt); return; }
    if (!a.struck) { a.struck = true; m.at?.(H, a, m); if (m.carry && !a.target.foe && !a.target.dead && flat(a.target.p, H.p) < m.reach+.9) { a.ux = a.dx; a.uz = a.dz; whither(a, a.target); take(H, a.target, a); m.carry(H, a, m, 0, 0); } }
    if (a.grip) { held(H, a, m, dt); return; } if (!L || a.n >= L.length) { damp(H, 11, dt); return; }
    const q = L[a.n]; if (q.who === 'ring') damp(H, 11, dt); else { if (!a.goal || a.goal.dead || a.goal.hidden) a.goal = prey(H, a, q.far ?? 7, null); if (a.goal) chase(H, a, a.goal, q.reach ?? m.reach, q.t-s, dt); else damp(H, 11, dt); }
    if (s < q.t) return; a.n++; hits(H, a, m, q); const n = L[a.n]; if (n?.who === 'next') { a.goal = prey(H, a, n.far ?? 7, a.seen) ?? a.goal; if (a.goal && !a.seen.includes(a.goal)) a.seen.push(a.goal); } };
  const hits = (H, a, m, q) => {
    let n = 0; const o = () => ({ move: m.name, damage: (q.damage ?? m.damage)*C.style.weight.power, push: q.push ?? m.push, lift: q.lift ?? m.lift, stun: q.stun ?? m.stun, kind: q.kind ?? 'light', effect: q.effect ?? 'stagger', place: q.place ?? m.place, quiet: n++ > 1 });
    if (q.who === 'ring') { for (const e of W.actors) { if (e.team !== 'choir' || e.dead || e.hidden) continue; const x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], d = len(x, z) || 1; if (d > (q.r ?? 3) || Math.abs(e.p[1]-H.p[1]) > 1.8) continue; if (C.strike(H, e, o(), x/d, z/d)) { C.count(H); m.hit?.(H, e, a, m); } } H.shake?.(.4, [0, -1, 0]); W.freeze = Math.max(W.freeze, .08); return; }
    const e = a.goal; if (!e || e.dead || flat(e.p, H.p) > (q.reach ?? m.reach)+.9 || Math.abs(e.p[1]-H.p[1]) > 1.8) return; if (C.strike(H, e, o(), a.dx, a.dz)) { C.count(H); m.hit?.(H, e, a, m); } if (q.kind === 'heavy') H.shake?.(.3, [a.dx, 0, a.dz]); };
  const wrists = (H, t, r) => { t.p[0] = H.p[0]+Math.sin(H.yaw)*r; t.p[2] = H.p[2]+Math.cos(H.yaw)*r; };
  // where they fly to: where the stick points, else at whoever stands furthest off. Writes a direction of length 1 to out
  const outward = (H, t, out) => { const k = stick(dir); if (k > .4) { out[0] = dir[0]/k; out[2] = dir[2]/k; return true; } let best = null, far = 0;
    for (const e of W.actors) if (e !== t && e.team === 'choir' && !e.dead && standing(e)) { const q = flat(e.p, H.p); if (q < 10 && q > far) { far = q; best = e; } } if (!best) return false; const x = best.p[0]-H.p[0], z = best.p[2]-H.p[2], l = len(x, z) || 1; out[0] = x/l; out[2] = z/l; return true; }, away = [0, 0, 1], TURNS = 11.4;
  function carousel(H, a, m, dt) {
    const t = a.target;
    if (a.left > 0) { const dx = t.p[0]-H.p[0], dz = t.p[2]-H.p[2], d = len(dx, dz) || 1, s = clamp((d-m.reach*.85)/Math.max(a.left, .014), -3, 26); a.dx = dx/d; a.dz = dz/d; H.v[0] = a.dx*s; H.v[2] = a.dz*s; H.yaw += wrap(Math.atan2(a.dx, a.dz)-H.yaw)*Math.min(1, dt*26); H.lookAt?.(t.p); return; }
    if (!a.struck) {
      if (t.dead || flat(t.p, H.p) > 2.4) { a.struck = a.gone = a.missed = true; a.left = -m.active; return; }
      a.struck = true; m.at?.(H, a, m); a.y = t.p[1]; a.th = H.yaw; a.way = P.chain.odd ? 1 : -1; C.react(t, 'swung', 9, a.dx, a.dz, 1); W.emit('hit', { from: H, to: t, damage: 0, kind: 'light', p: [t.p[0], t.p[1]+1.2, t.p[2]], dir: [a.dx, 0, a.dz], beat: false, move: m.name, out: false, numb: 0 }); W.freeze = Math.max(W.freeze, .05); }
    damp(H, 10, dt); if (a.gone) { if (a.face !== undefined) H.yaw += wrap(a.face-H.yaw)*Math.min(1, dt*16); return; } const s = clamp(-a.left/m.active);
    if (t.act?.name !== 'swung') { a.gone = true; return; }
    a.yaw0 ??= H.yaw; a.bend ??= 0; if (s > .4 && outward(H, t, away)) { const need = wrap(Math.atan2(away[0], away[2])-a.yaw0-TURNS*a.way); a.bend += wrap(need-a.bend)*Math.min(1, dt*10); }      // from here on he knows where to: the turn grows or shrinks until it ends there
    const was = a.th, turn = TURNS*(s*s*.45+s*.55), e0 = clamp((s-.4)/.6); a.th = H.yaw = wrap(a.yaw0)+turn*a.way+a.bend*e0*e0*(3-2*e0); a.dx = Math.sin(H.yaw); a.dz = Math.cos(H.yaw);      // a little under two turns, getting faster
    a3[0] = H.p[0]; a3[1] = H.p[1]+.9; a3[2] = H.p[2]; b3[0] = a.dx; b3[1] = 0; b3[2] = a.dz; const h = W.city.solid.ray(a3, b3, 2.2), r = h ? Math.max(.55, Math.min(1.25, h.t-.9)) : 1.25; a.r = a.r === undefined ? r : a.r+(r-a.r)*Math.min(1, dt*14); wrists(H, t, a.r); t.p[1] = a.y+.16*Math.sin(s*3.14); t.v[0] = t.v[1] = t.v[2] = 0; t.yaw = wrap(H.yaw+Math.PI); t.grounded = true;
    const step = Math.abs(a.th-was)+.35; for (const e of W.actors) { if (e.team !== 'choir' || e.dead || a.seen.includes(e) || Math.abs(e.p[1]-H.p[1]) > 1.6) continue; const x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], d = len(x, z) || 1; if (d > m.sweep || (d > .9 && Math.abs(wrap(Math.atan2(x, z)-H.yaw)) > step)) continue; a.seen.push(e);
      const tx = a.dz*a.way, tz = -a.dx*a.way; if (C.strike(H, e, { move: 'carousel', damage: 16, push: 7, lift: 2.8, stun: 1.2, kind: 'heavy', effect: 'down', place: 'mid', quiet: a.seen.length > 3 }, x/d*.55+tx*.8, z/d*.55+tz*.8)) { C.count(H); m.hit?.(H, e, a, m); } }
    if (s < 1) return; a.gone = true; let ux = a.dx, uz = a.dz; if (outward(H, t, away)) { ux = away[0]; uz = away[2]; } a.face = Math.atan2(ux, uz);
    a.dx = ux; a.dz = uz; wrists(H, t, a.r); t.act = null; land(H, t, a, m, ux, uz); H.shake?.(.3, [ux, 0, uz]);
  }
  function undertow(H, a, m, dt) {
    damp(H, 12, dt); const s = -a.left, haul = .40; let n = 0;
    for (const e of a.list) { n++; if (e.dead || e.act?.name === 'hanging') continue; const tie = a.wind*.25+(n-1)*.03; if (s < haul && a.t > tie) { hand(H, n%2, a3); b3[0] = e.p[0]; b3[1] = e.p[1]+(e.foe ? .9 : 1.15); b3[2] = e.p[2]; const g = clamp((a.t-tie)/.09); for (let i = 0; i < 3; i++) b3[i] = a3[i]+(b3[i]-a3[i])*g; W.fx?.line?.(a3, b3, H.suit?.light ?? GOLD, .014+.01*clamp(s/haul)); if (g >= 1 && a.tied < n) { a.tied = n; if (!e.foe) { C.react(e, 'roped', 9, (H.p[0]-e.p[0]), (H.p[2]-e.p[2]), 1); e.act.aim = Math.atan2(H.p[0]-e.p[0], H.p[2]-e.p[2]); e.stun = 1; } W.emit('roped', { actor: e, p: [...b3], from: H }); } }
      if (e.foe || e.act?.name !== 'roped') continue; const dx = H.p[0]-e.p[0], dz = H.p[2]-e.p[2], d = len(dx, dz) || 1, heavy = bigOf(e) ? .7 : 1, want = s > 0 && s < haul ? clamp((d-1.35)/Math.max(.05, haul-s), 0, 21)*heavy : 0; e.v[0] = dx/d*want; e.v[2] = dz/d*want; e.act.pull = clamp(s/.12); }
    if (s >= 0 && !a.hauled) { a.hauled = true; m.at?.(H, a, m); H.shake?.(.22, [0, .3, 0]); W.emit('haul', { p: H.p, n: a.list.length }); }
    if (s < haul || a.struck) return; a.struck = true; let k = 0, held = 0; for (const e of a.list) if (!e.dead) held++; const few = held < 2 ? 3 : held < 3 ? 1.9 : held < 4 ? 1.35 : 1;      // the fewer hang on the lines, the harder each of them goes down
    for (const e of a.list) { if (e.dead) continue; const dx = e.p[0]-H.p[0], dz = e.p[2]-H.p[2], d = len(dx, dz) || 1; if (d > 5 || Math.abs(e.p[1]-H.p[1]) > 2.4) { if (e.act?.name === 'roped') e.act.secs = e.act.t; continue; } if (e.act?.name === 'roped') e.act = null; k++; if (C.strike(H, e, { move: m.name, damage: m.damage*few, push: m.push, lift: m.lift, stun: m.stun, kind: m.kind, effect: m.effect, place: 'high', quiet: true }, dx/d, dz/d)) { C.count(H); m.hit?.(H, e, a, m); } }
    const p = [H.p[0], H.p[1]+.5, H.p[2]]; W.freeze = Math.max(W.freeze, .12); H.shake?.(.7, [0, -1, 0]); W.light.flash({ p, color: H.suit?.light ?? [1, .68, .30], r: 18, power: 44, life: .40 }); W.emit('burst', { p, r: 5, kind: m.name }); W.emit('noise', { p: H.p, loud: 16 }); if (k > 1) C.slowmo(.35, .30);
  }
  const hand = (H, right, o) => { const b = H.body; if (!b) { o[0] = H.p[0]; o[1] = H.p[1]+1.3; o[2] = H.p[2]; return o; } const i = b.index[right ? 'handR' : 'handL']*3, sn = Math.sin(H.yaw), cs = Math.cos(H.yaw), x = b.wp[i], z = b.wp[i+2]; o[0] = H.p[0]+x*cs+z*sn; o[1] = H.p[1]+b.wp[i+1]; o[2] = H.p[2]-x*sn+z*cs; return o; };

  // ---- tools in between. Outside a string the keys work as always: hold, aim, let go
  P2.keys = H => { giveCamera(H); const I = W.input, G = W.gear; if (!G?.slots) return; if (prism) hold(H); if (!H.act?.move || H.act.hush || I.down('gear') || foes(H, 9) < 1) return; let t = null; const L = G.tools; if (L?.length && 'key' in L[0]) { for (let i = 0; i < L.length; i++) if (L[i].key && I.hit(L[i].key)) t = L[i]; } else for (let i = 0; i < 8; i++) if (I.hit(KEYS[i])) t = (G.places ?? G.slots)[i]; if (I.hit('aim')) t = G.current; if (!t?.have || !(t.weave || WOVEN[t.id])) return; if (G.aiming) G.X?.drop?.(); tool.t = t; tool.at = C.clock; };
  P2.weave = H => { const t = tool.t; if (!t || C.clock-tool.at > .4) { tool.t = null; return false; } tool.t = null; const G = W.gear, a = H.act; if (t.wait > 0) { G.X.tell(t.id, 'wait'); return false; } if (t.id !== 'prism' && !G.X.pay(t)) return false; begin(H, MOVES.weave, C.pick(H, 9), { tool: t, chain: a?.role }); P.chain.until = C.clock+1.2; return true; };
  P2.woven = (H, a) => {
    const t = a.tool, G = W.gear, e = a.target; if (!t) return; if (e) { const x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], l = len(x, z) || 1; a.dx = x/l; a.dz = z/l; } P.chain.until = C.clock+1; W.emit('weave', { p: H.p, id: t.id }); if (t.weave?.(H, e)) return;
    if (t.id === 'lure') { const w = Math.atan2(a.dx, a.dz)+(P.chain.odd ? 2.3 : -2.3); hand(H, false, a3); G.use('lure', { p: [...a3], v: [Math.sin(w)*8.5, 4, Math.cos(w)*8.5], yaw: w }); }                      // over the shoulder, away from him
    else if (t.id === 'snare') { const q = e ? Math.min(2.2, Math.max(1.2, flat(e.p, H.p)*.7)) : 2, S = W.city.solid, ends = [1, -1].map(s => { const x = H.p[0]+a.dx*q+a.dz*s*1.9, z = H.p[2]+a.dz*q-a.dx*s*1.9, g = S.ground(x, H.p[1]+.8, z, 2); return [x, (g ? g.p[1] : H.p[1])+.36, z]; }); G.use('snare', { a: ends[0], b: ends[1], mode: 'trip' }); trip(H, a, q); }
    else if (t.id === 'prism') { if (t.on) return; t.ready(); if (t.on) { prism = { t, s: 0 }; front(H, a); } }
    else if (t.id === 'shards') G.use('shards', e ? { actor: e } : { n: 1 });
  };
  const trip = (H, a, q) => { for (const e of W.actors) { if (e.team !== 'choir' || e.dead || !standing(e) || Math.abs(e.p[1]-H.p[1]) > 1) continue; const x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], f = x*a.dx+z*a.dz; if (f < .3 || f > q+.7 || Math.abs(x*a.dz-z*a.dx) > 1.9) continue; if (C.strike(H, e, { move: 'weave', damage: 6, push: 1.6, lift: 1.4, stun: 1, kind: 'heavy', effect: 'down', low: true, place: 'low', quiet: true }, a.dx*.4, a.dz*.4)) C.count(H); } };      // the line snaps tight under their feet
  const front = (H, a) => { for (const e of W.actors) { if (e.team !== 'choir' || e.dead || (e.act?.react && !standing(e))) continue; const x = e.p[0]-H.p[0], z = e.p[2]-H.p[2], d = len(x, z) || 1; if (d > 5.5 || Math.abs(e.p[1]-H.p[1]) > 2 || (x*a.dx+z*a.dz)/d < .5 || !sees(H, e)) continue; e.blind = 1.3; if (!e.foe) e.stun = 1.3; C.react(e, 'dazzled', 1.3, x/d, z/d); } const p = [H.p[0]+a.dx*.8, H.p[1]+1.35, H.p[2]+a.dz*.8]; W.light.flash({ p, color: [1, .86, .62], r: 12, power: 54, life: .3 }); W.emit('burst', { p, r: 5, kind: 'prism' }); };      // seven panes open for a blink, right in their eyes
  function hold() { if ((prism.s += W.dt) > .32) { prism.t.release(); prism = null; } }      // the real tool, held up for a third of a second: a blow or a beam that meets it in that time is caught as always
  P2.reset = () => { shot = null; tool.t = null; prism?.t.away?.(); prism = null; caught.length = 0; };
  return P2;
}
