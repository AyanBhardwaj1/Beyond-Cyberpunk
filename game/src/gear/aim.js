// Where a shot goes and whom it meets. The blaster, the laser and the launcher share it; other modules use W.gear.beam and W.gear.ray.
//   at(range, cone)            what he means: somebody near the middle of the picture, else the place the camera looks at. Fills p, who
//   to(actor)                  the same, for somebody who is already chosen (a tool in the middle of a string)
//   shoulder()                 where his shots start. Fills from
//   mid(actor, out)            his middle      good(actor, out, from)   where a shot from there meets him: with machines the first height at which it does
//   line(speed)                the direction from there to p, a little ahead of somebody who runs. Fills d
//   meet(o, d, most, r)        the first of them along a ray (d of length 1, r the thickness of the shot), or null. Fills t (metres), spot, part
//   beam(o, d, length, r, fn)  -> metres to the wall; fn(actor, metres, spot, part) for everybody in front of it. spot is shared: copy it
//   ray(a, b, width, color, k) the picture of a beam: sleeve, core and a glow at its end. Only from a glow(), it goes into the lines of the gear
//   fired(kind, range, quiet)  tells everybody that a shot left from `from` along `d`: event shot { kind: 'bolt'|'charge'|'beam'|'dart', p, d, range, quiet }, shared, read it at once. The enemies answer it (src/ai)
//   chill(actor, secs, tied)   stiff with cold, or tied up with threads: he stands as he stood        asleep(actor) -> true for somebody who suspects nothing and can be put to sleep
// Machines say themselves where they are hit: actor.foe.line(o, d, most, r) -> metres or -1, then W.foes.mark { p, part }
import { clamp } from '../engine/math.js';
const HIGH = [.68, .5, .85, .3, 1, .12], len = (x, y, z) => Math.sqrt(x*x+y*y+z*z), IVORY = [1.9, 1.7, 1.35], ICE = [.42, .95, 1.6], THREAD = [1.9, .95, .30], SHOT = { kind: '', p: [0, 0, 0], d: [0, 0, 1], range: 0, quiet: false };
export function createAim(X) {
  const { W, H, D } = X, solid = W.city.solid, thin = b => b.kind === 'rail' || b.kind === 'post' || b.foe === true,      // what a shot goes past: rails, posts, and the back of a machine, which answers for itself (foe.line)
    eye = [0, 0, 0], e = [0, 0, 0], at = [0, 0, 0], dir = [0, 0, 1], cold = Array.from({ length: 8 }, () => ({ a: null, r: null, t: 0, secs: 0, tied: false })); let chilled = 0;
  const foe = a => a.team === 'choir' && !a.dead && !a.hidden, low = a => a.act?.name === 'lying' || a.act?.name === 'splat', tall = a => low(a) ? .55 : a.h ?? 1.72;
  // the point he aims at. A machine may be hollow just there (the Mule stands on high legs): then the first height at which the line meets it
  const good = (a, p, f) => { A.mid(a, p); if (!a.foe?.line) return p; const h = tall(a), x = p[0]-f[0], z = p[2]-f[2]; for (let i = 0; i < HIGH.length; i++) { p[1] = a.p[1]+h*HIGH[i]; const y = p[1]-f[1], l = len(x, y, z) || 1; dir[0] = x/l; dir[1] = y/l; dir[2] = z/l; if (a.foe.line(f, dir, l+3, .08) >= 0) return p; } p[1] = a.p[1]+h*HIGH[0]; return p; };
  const A = { p: [0, 0, 0], who: null, from: [0, 0, 0], d: [0, 0, 1], spot: [0, 0, 0], part: '', t: 0, thin, foe, good,
    mid(a, o) { o[0] = a.p[0]; o[1] = a.p[1]+tall(a)*.68; o[2] = a.p[2]; return o; },
    shoulder() { const s = Math.sin(H.yaw), c = Math.cos(H.yaw), f = A.from; f[0] = H.p[0]-c*.16+s*.12; f[1] = H.p[1]+(H.crouch ? .98 : 1.42); f[2] = H.p[2]+s*.16+c*.12; return f; },
    at(range, cone) {
      const c = W.cam, d = c.dir, f = A.shoulder(), past = Math.max(.2, (f[0]-c.p[0])*d[0]+(f[1]-c.p[1])*d[1]+(f[2]-c.p[2])*d[2]); let best = 1e9; A.who = null; for (let i = 0; i < 3; i++) eye[i] = c.p[i]+d[i]*past;
      for (let n = 0; n < W.actors.length; n++) { const a = W.actors[n]; if (!foe(a)) continue; const x = a.p[0]-eye[0], z = a.p[2]-eye[2]; if (x*x+z*z > range*range) continue; A.mid(a, e); const y = e[1]-eye[1], l = len(x, y, z); if (l > range || l < .1) continue;
        const hx = a.p[0]-H.p[0], hz = a.p[2]-H.p[2], hl = len(hx, y, hz) || 1, k = Math.acos(clamp(Math.max((x*d[0]+y*d[1]+z*d[2])/l, (hx*d[0]+y*d[1]+hz*d[2])/hl), -1, 1));      // seen from the lens, or from himself: it looks over his shoulder, and he means whoever stands before him
        if (k > (l < 5 ? cone*3 : cone) && k*l > 1.1 || k*l > 2.2 || k > 1.3) continue; const s = k+l*.004+(low(a) ? .12 : 0); if (s < best && solid.clear(f, e, thin)) { best = s; A.who = a; } }
      if (A.who) good(A.who, A.p, f); else { const h = solid.ray(eye, d, range, thin), t = h ? h.t : range; for (let i = 0; i < 3; i++) A.p[i] = eye[i]+d[i]*t; } return A; },
    to(a) { A.shoulder(); A.who = a; good(a, A.p, A.from); return A; },
    line(speed = 0) { const f = A.from, p = A.p, w = A.who; let x = p[0]-f[0], y = p[1]-f[1], z = p[2]-f[2], l = len(x, y, z) || 1; if (w && speed && w.v) { const s = l/speed; x += w.v[0]*s; z += w.v[2]*s; l = len(x, y, z) || 1; } A.d[0] = x/l; A.d[1] = y/l; A.d[2] = z/l; return l; },
    fired(kind, range, quiet = false, d = A.d) { SHOT.kind = kind; SHOT.range = range; SHOT.quiet = quiet; for (let i = 0; i < 3; i++) { SHOT.p[i] = A.from[i]; SHOT.d[i] = d[i]; } W.emit('shot', SHOT); },
    // one of them and one ray: metres until it touches him, or -1. An upright column, cut off at head and feet
    touch(a, o, d, most, r) {
      if (a.foe?.line) { const t = a.foe.line(o, d, most, r); if (!(t >= 0)) return -1; const m = W.foes?.mark; A.part = m?.part ?? ''; for (let i = 0; i < 3; i++) A.spot[i] = m?.p?.[i] ?? o[i]+d[i]*t; return t; }
      const R = (a.r ?? .36)+r+(a.foe ? .35 : .06), x = a.p[0]-o[0], z = a.p[2]-o[2], hh = d[0]*d[0]+d[2]*d[2], lo = a.p[1]-.05-r, hi = a.p[1]+tall(a)+.08+r; let t0 = 0, t1 = most;
      if (hh > 1e-5) { const m = (x*d[0]+z*d[2])/hh, q = m*m-(x*x+z*z-R*R)/hh; if (q <= 0) return -1; const s = Math.sqrt(q); t0 = Math.max(0, m-s); t1 = Math.min(most, m+s); } else if (x*x+z*z > R*R) return -1; if (t1 < t0) return -1;
      if (Math.abs(d[1]) > 1e-5) { const u = (lo-o[1])/d[1], v = (hi-o[1])/d[1]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t1 < t0) return -1; } else if (o[1] < lo || o[1] > hi) return -1;
      A.part = ''; for (let i = 0; i < 3; i++) A.spot[i] = o[i]+d[i]*t0; return t0; },
    meet(o, d, most, r) { let best = null, t = most, part = ''; for (let n = 0; n < W.actors.length; n++) { const a = W.actors[n]; if (!foe(a)) continue; const k = A.touch(a, o, d, t, r); if (k < 0) continue; t = k; best = a; part = A.part; at[0] = A.spot[0]; at[1] = A.spot[1]; at[2] = A.spot[2]; } if (best) { A.t = t; A.part = part; A.spot[0] = at[0]; A.spot[1] = at[1]; A.spot[2] = at[2]; } return best; },
    beam(o, d, length, r, fn) { const h = solid.ray(o, d, length, thin), wall = h ? h.t : length; for (let n = W.actors.length-1; n >= 0; n--) { const a = W.actors[n]; if (!a || !foe(a)) continue; const t = A.touch(a, o, d, wall, r); if (t >= 0) fn(a, t, A.spot, A.part); } return wall; },
    ray(a, b, w, c, k = 1) { const Q = D.Q; D.ink(-w*2.6, c); Q[0] = a[0]; Q[1] = a[1]; Q[2] = a[2]; Q[4] = b[0]; Q[5] = b[1]; Q[6] = b[2]; Q[12] = Q[13] = .34*k; D.put(); Q[3] = -w; Q[12] = Q[13] = k; D.put(); Q[3] = -w*.42; Q[8] = IVORY[0]; Q[9] = IVORY[1]; Q[10] = IVORY[2]; D.put(); D.face(b, w*2.2, W.time*9, W.time*9+6.2832, 7, 2, c, 0, .8*k); },
    // ---- what a shot of another kind leaves behind
    asleep: a => (a.alert ?? 1) < .6 && !a.foe && !a.boss && !a.scripted && a.figure !== 'choir_brute',
    chill(a, secs, tied = false) {
      if (a.foe || a.dead || a.boss || a.act?.name === 'held' || a.grounded === false) return false; if (a.figure === 'choir_brute' || a.crew?.big) secs *= .5; const r = W.combat.react(a, 'dazzled', secs, H.p[0]-a.p[0], H.p[2]-a.p[2]) ?? a.act; if (!r) return false; r.still = r.posed = true; a.stun = Math.max(a.stun ?? 0, secs);
      let q = cold[0]; for (const c of cold) { if (c.a === a || !c.a) { q = c; break; } if (c.t < q.t) q = c; } if (!q.a) chilled++; q.a = a; q.r = r; q.t = q.secs = secs; q.tied = tied; return true; },
    update(dt) { if (!chilled) return; for (const q of cold) if (q.a && ((q.t -= dt) <= 0 || q.a.dead || q.a.act !== q.r)) { q.a = q.r = null; chilled--; } },
    glow() { if (!chilled) return; for (const q of cold) { if (!q.a) continue; const k = clamp(q.t*4)*clamp((q.secs-q.t)*12), a = q.a; e[0] = a.p[0]; e[2] = a.p[2]; if (q.tied) { const h = (a.h ?? 1.72)/1.72, r = .30+.25*(1-clamp((q.secs-q.t)*9)); for (let i = 0; i < 5; i++) { e[1] = a.p[1]+(.42+i*.22)*h; D.flat(e, r-(i%2)*.03, 10, 1.6, THREAD, 0, k*.9); } continue; } for (let i = 0; i < 3; i++) { e[1] = a.p[1]+.04+i*.60*(a.h ?? 1.72)/1.72; D.flat(e, .42-i*.06, 12, 2.2, ICE, 0, k*(1.2-.15*i)); } } },
    clear() { for (const q of cold) q.a = q.r = null; chilled = 0; } };
  return A;
}
