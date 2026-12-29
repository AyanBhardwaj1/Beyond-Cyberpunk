// How the ring answers to what he brings along: the air under him, his fighting style, his shots. Only small shifts of what the ring does anyway.
// Reads: H.above, H.v, H.flying (in senses.js), H.boosting, H.aiming, W.style.id, W.skiff.on and the event 'shot' { kind: bolt|charge|beam|dart, p, d, range, quiet }.
// Without them everything is as it was. Deals no damage and no stun, that is combat's.
import { TYPE, STYLE, AIR, FIRE, hypot } from './tune.js';
export function createAnswer(X, F, c) {
  const { W, nav, walk, rand } = X, solid = W.city.solid, eye = [.5, .5, .5], at = [.5, .5, .5], post = [.5, .5, .5], thin = b => b.kind === 'post' || b.kind === 'rail';
  const T = new Float64Array(6);      // T: seconds in the air [0], how much is being shot [1], until the ring may follow him again [2], last words [3], until the next look at a boost [4], last time a beam was heard [5]
  let rays = 0, held = false, follows = 0; const U = { style: STYLE.street, up: false, front: 0, next: null, centre: c }; T[3] = T[5] = -99;
  U.heavy = a => a.figure === 'choir_brute' || !!a.crew?.big;
  U.reaches = o => { const m = W.combat?.moves?.[o.name]; return m?.air ?? o.max >= 8; };      // can this blow get up to him? A move may say so itself: air: true or false
  const free = a => !a.act && !a.dead && !a.scripted && !(a.stun > 0) && !(a.n.dodge > 0);      // whoever is in an act belongs to combat
  // out of the way, to the side they already stand on. x, z: the direction of what comes at them, side: which side of that line they are on
  const aside = (a, x, z, side, secs) => { const n = a.n, s = side >= 0 ? 1 : -1; n.dodge = secs; n.dodgeX = z*s; n.dodgeZ = -x*s; n.role = ''; n.hide = 0; n.startle = Math.max(n.startle, .8); };
  U.rest = () => { U.up = false; T[0] = T[1] = T[2] = 0; held = false; follows = 0; };      // the fight is over: the next one starts without his old place and without fear
  U.update = dt => {
    const H = W.hero, L = F.list, skiff = !!W.skiff?.on; rays = 2; U.style = STYLE[W.style?.id] ?? STYLE.street; U.front = Math.max(U.style.front, H.aiming ? FIRE.front : 0); T[1] = Math.max(0, T[1]-dt*FIRE.fade); T[2] -= dt; T[4] -= dt;
    // whoever has waited longest is next and does not have to stand farther out
    U.next = null; if (U.style.ring) for (const a of L) if (!a.act && a.figure !== 'choir_lantern' && (!U.next || a.n.swing < U.next.n.swing)) U.next = a;
    // a jump in the middle of a fight changes nothing, only somebody who stays up there
    if (!F.flying || skiff) { U.up = false; T[0] = T[2] = 0; held = false; follows = 0; } else { T[0] += dt; U.up = T[0] > AIR.hop; }
    if (U.up) { if (!held || W.time-X.mem.t < .8) post[1] = H.p[1]-(H.above ?? 0); c[1] = post[1];      // the ring stands on the ground below him, not at his height. It holds its place while he circles above, and follows only when he really leaves, more slowly every time
      if (!held || (hypot(c[0]-post[0], c[2]-post[2]) > AIR.leash && T[2] <= 0)) { if (held) follows++; held = true; T[2] = Math.min(4, follows*AIR.tired); post[0] = c[0]; post[2] = c[2]; } c[0] = post[0]; c[2] = post[2];
      if (T[0] > 2 && W.time-T[3] > 14 && L.length > 1) { T[3] = W.time; X.say(L[Math.floor(rand()*L.length)], 'air', 1); } }
    // he boosts through them: whoever stands beside his path jumps aside. Right in it most are too late, that blow is combat's
    const v = Math.sqrt(H.v[0]*H.v[0]+H.v[2]*H.v[2]); if (!H.boosting || skiff || T[4] > 0 || v < 6) return; T[4] = .05; const x = H.v[0]/v, z = H.v[2]/v;
    for (const a of L) { if (!free(a)) continue; const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], along = dx*x+dz*z, off = dx*z-dz*x; if (along < -.5 || along > v*.4 || Math.abs(off) > AIR.path || Math.abs(a.p[1]-H.p[1]) > 3) continue;
      if (Math.abs(off) < AIR.late) { if (W.time < a.n.lateT) continue; a.n.lateT = W.time+1.2; if (!(a.n.sees > 0) || rand() > AIR.luck) continue; } aside(a, x, z, off, .9+rand()*.3); }
  };
  // a place he does not see from where he is, close to a wall or behind something low: two looks a frame for all of them together
  const cover = a => { const H = W.hero, n = a.n, from = walk.node(a); if (from < 0) return false; eye[0] = H.p[0]; eye[1] = H.p[1]+1.5; eye[2] = H.p[2]; for (let i = 0; i < 4 && rays > 0; i++) { const w = rand()*6.283, d = 2+(AIR.cover-2)*Math.sqrt(rand()); at[0] = a.p[0]+Math.sin(w)*d; at[1] = a.p[1]; at[2] = a.p[2]+Math.cos(w)*d; const k = nav.node(at, 1, 1.5); if (k < 0 || !nav.same(k, from)) continue; const p = nav.pos(k), hx = p[0]-H.p[0], hz = p[2]-H.p[2]; if (hx*hx+hz*hz < 9) continue;
    rays--; at[0] = p[0]; at[1] = p[1]+.75; at[2] = p[2]; if (solid.clear(eye, at, thin)) continue; walk.go(a, p[0], p[1], p[2], TYPE[a.figure].run*.85, .4); n.hide = 1; n.tries = 0; n.hideT = AIR.stay+rand()*2.5; return true; } return false; };
  // one fighter, before the ring steers them. true: they are busy with this
  U.move = (a, dt) => {
    const n = a.n, t = TYPE[a.figure], m = a.m; if (n.dodge > 0) { n.dodge -= dt; const s = n.dodge > .45 ? t.run*.95 : 0; walk.hold(a, false); m.wx = n.dodgeX*s; m.wz = n.dodgeZ*s; if (!s) n.doing = 'cover'; return true; }
    const want = n.role !== 'go' && (T[0] > AIR.wait || (T[1] > FIRE.cover && !U.heavy(a))); if (!want) { if (n.hide) { n.hide = 0; if (m.mode === 1) walk.stop(a); } return false; }
    n.hideT -= dt; if (!n.hide) { if (n.hideT > 0) return false; if (!cover(a)) { if (++n.tries > 150) { n.tries = 0; n.hideT = 2+rand()*2; } return false; } }
    if (n.hideT <= 0) { n.hide = 0; n.hideT = AIR.out+rand()*1.6; walk.stop(a); return false; }      // out again: shooting must not empty the fight
    if (m.mode === 1) { m.face = null; n.hideT += dt*.6; } else { walk.hold(a, false); m.wx = m.wz = 0; n.doing = 'cover'; } return true;
  };
  W.on('shot', e => { if (!e?.p || !e.d) return; const H = W.hero, k = FIRE[e.kind] ?? FIRE.bolt, r = e.range ?? 30, l = Math.sqrt(e.d[0]*e.d[0]+e.d[2]*e.d[2]);
    if (k.loud && !e.quiet && (e.kind !== 'beam' || W.time-T[5] > .5)) { T[5] = W.time; X.brain.hear(e.p, k.loud, 'shot'); X.civs?.noise?.(e.p, k.loud); }
    if (!F.list.length) return; T[1] = Math.min(FIRE.most, T[1]+k.heat); if (e.kind === 'charge') F.last = Math.max(F.last, W.beat.count+1);      // after a charged shot nobody wants to be the next for a beat
    if (l > .1) { const x = e.d[0]/l, z = e.d[2]/l; for (const a of F.list) { if (!free(a) || (e.quiet && !(a.n.sees > 0))) continue; const dx = a.p[0]-e.p[0], dz = a.p[2]-e.p[2], along = dx*x+dz*z, off = dx*z-dz*x; if (along < .5 || along > r || Math.abs(off) > k.near) continue; a.n.flinch = Math.max(a.n.flinch, .5); if (!U.heavy(a) && rand() < k.jump) aside(a, x, z, off, .8+rand()*.3); } }
    if (T[1] > FIRE.cover && W.time-T[3] > 14 && F.list.length > 1) { T[3] = W.time; X.say(F.list[Math.floor(rand()*F.list.length)], 'fire', 1); } });
  return U;
}
