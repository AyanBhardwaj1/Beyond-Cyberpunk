// Threads of light between people, or between a person and a fixed point. Shared by all suits: const Y = await X.part('threads').
//   Y.tie(a, b, { secs, len, share, pull, color, keep }) -> thread   a, b: an actor, or a point [x, y, z] or { p }. len: how far apart they may be before it draws tight (default: how far they stand now)
//       share  what part of a blow on one end the other end feels (0..1)     keep  stays when one end is down
//   Y.cut(thread)   Y.loose(actor) cuts everything on somebody   Y.of(actor) -> how many threads   Y.tied(a, b) -> the thread or null   Y.linked(actor, out) -> everybody he hangs together with
//   Y.reel(thread, speed)  both ends are drawn together, the lighter one more   Y.shake(actor) lights his threads up
//   Y.line(a, b, { secs, color, touch(actor, line), wide })   a thread hung across a place: touch() is called once for everybody who runs into it   Y.count   Y.clear()
// What hits one hits all: every blow the hero lands on somebody who is tied is passed on, once round, through the whole knot. The whole knot counts once for the flow.
import { hyp } from './len.js';
const MOST = 40, LINES = 64, GOLD = [1.5, .86, .30], C3 = [0, 0, 0], TAU = Math.PI*2;
export default (W, X) => {
  const list = [], strung = [], knot = [], A = [0, 0, 0], B = [0, 0, 0], M = [0, 0, 0]; let D = null, busy = false, serial = 0; X.part?.('draw')?.then?.(d => { D = d; }, () => {});
  const actor = e => e && e.v && e.hp !== undefined ? e : null, end = (e, out) => { if (e.v) { out[0] = e.p[0]; out[1] = e.p[1]+(e.h ?? 1.72)*(e.act?.name === 'lying' || e.act?.name === 'out' ? .18 : .62); out[2] = e.p[2]; } else { const q = e.p ?? e; out[0] = q[0]; out[1] = q[1]; out[2] = q[2]; } return out; };
  const gone = e => !!actor(e) && (e.gone || e.dead || e.hidden), weight = a => a.weight ?? (a.figure === 'choir_brute' ? 1.75 : 1), other = (t, a) => t.a === a ? t.b : t.a;
  const give = (e, ux, uz, want, g) => { const n = e.act?.name; if (e.scripted || n === 'held' || n === 'hoisted' || n === 'hanging') return; const v = e.v[0]*ux+e.v[2]*uz; if (v < want) { e.v[0] += ux*(want-v)*g; e.v[2] += uz*(want-v)*g; } };
  const drop = i => { list[i] = list[list.length-1]; list.pop(); };
  const Y = { list, strung, get count() { return list.length+strung.length; },
    tie(a, b, { secs = 6, len, share = .5, pull = 0, color = GOLD, keep = false } = {}) {
      if (a === b) return null; const old = Y.tied(a, b); if (old) { old.t = 0; old.secs = secs; old.hot = 1; old.share = Math.max(old.share, share); return old; } if (list.length >= MOST) drop(0);
      end(a, A); end(b, B); const d = hyp(A[0]-B[0], A[2]-B[2]), t = { a, b, secs, len: len ?? d+.3, share, pull, color, keep, t: 0, k: 0, hot: 1, tight: 0, fade: 0, seed: ++serial%89 }; list.push(t); return t; },
    tied(a, b) { for (const t of list) if (!t.fade && (t.a === a && t.b === b || t.a === b && t.b === a)) return t; return null; },
    of(a) { let n = 0; for (const t of list) if (!t.fade && (t.a === a || t.b === a)) n++; return n; },
    linked(a, out = []) { out.length = 0; out.push(a); for (let i = 0; i < out.length; i++) for (const t of list) { if (t.fade || t.a !== out[i] && t.b !== out[i]) continue; const o = other(t, out[i]); if (actor(o) && !gone(o) && !out.includes(o)) out.push(o); } out.shift(); return out; },
    cut(t) { if (t && !t.fade) t.fade = .001; }, loose(a) { for (const t of list) if (t.a === a || t.b === a) Y.cut(t); }, shake(a) { for (const t of list) if (t.a === a || t.b === a) t.hot = 1; },
    reel(t, speed = 7) { if (!t || t.fade) return; t.len = Math.min(t.len, 1.1); t.pull = speed; t.hot = 1; },
    line(a, b, { secs = 12, color = GOLD, touch = null, wide = .45, sag = .02 } = {}) { if (strung.length >= LINES) strung.shift(); const l = { a: [...a], b: [...b], secs, color, touch, wide, sag, t: 0, k: 0, hot: 1, fade: 0, seen: null, seed: ++serial%89 }; strung.push(l); return l; },
    // somebody between the ends, near enough to touch it?
    meets(l, a) { const x = l.b[0]-l.a[0], y = l.b[1]-l.a[1], z = l.b[2]-l.a[2], q = x*x+z*z || 1, k = ((a.p[0]-l.a[0])*x+(a.p[2]-l.a[2])*z)/q; if (k < 0 || k > 1) return false; const h = l.a[1]+y*k-a.p[1]; return h > -.1 && h < (a.h ?? 1.72)+.1 && hyp(l.a[0]+x*k-a.p[0], l.a[2]+z*k-a.p[2]) < l.wide; },
    update(dt) {
      for (let i = list.length-1; i >= 0; i--) { const t = list[i]; t.t += dt; t.k = Math.min(1, t.k+dt*9); t.hot = Math.max(0, t.hot-dt*2.2); if (!t.fade && (t.t > t.secs || gone(t.a) && !t.keep || gone(t.b) && !t.keep)) t.fade = .001; if (t.fade) { if ((t.fade += dt*4) >= 1) drop(i); continue; }
        const a = actor(t.a), b = actor(t.b), p = a ? a.p : t.a.p ?? t.a, q = b ? b.p : t.b.p ?? t.b, x = q[0]-p[0], z = q[2]-p[2], d = hyp(x, z), over = d-t.len; t.tight = over > 0 ? Math.min(1, over) : 0; if (over <= 0 || d < .7) { if (t.pull && d < 1.3) t.pull = 0; continue; }
        const wa = a && a !== W.hero ? 1/weight(a) : 0, wb = b && b !== W.hero ? 1/weight(b) : 0, sum = wa+wb; if (!sum) continue; const f = t.pull ? Math.min(t.pull, over*9) : Math.min(3.4, over*5), g = Math.min(1, dt*(t.pull ? 16 : 9));      // a pull is a speed towards the other end, never a jump
        const k = f/sum*(sum > 1 ? 1.3 : 1); if (wa) give(a, x/d, z/d, k*wa, g); if (wb) give(b, -x/d, -z/d, k*wb, g); }
      for (let i = strung.length-1; i >= 0; i--) { const l = strung[i]; l.t += dt; l.k = Math.min(1, l.k+dt*5); l.hot = Math.max(0, l.hot-dt*1.8); if (!l.fade && l.t > l.secs) l.fade = .001; if (l.fade) { if ((l.fade += dt*2.5) >= 1) strung.splice(i, 1); continue; } if (!l.touch) continue;
        const all = W.actors; for (let j = 0; j < all.length; j++) { const a = all[j]; if (a.team !== 'choir' || a.dead || a.hidden || l.seen?.includes(a) || Math.abs(a.p[0]-l.a[0]) > 60 || !Y.meets(l, a)) continue; (l.seen ??= []).push(a); l.hot = 1; l.touch(a, l); } } },
    glow() {
      if (!D || !list.length && !strung.length) return;
      for (let n = 0; n < list.length; n++) { const t = list[n]; end(t.a, A); end(t.b, B); if (t.k < 1) for (let i = 0; i < 3; i++) B[i] = A[i]+(B[i]-A[i])*t.k; rope(A, B, t.color, 1-t.fade, Math.max(t.hot, t.tight*.35), .05*(1-t.tight), t.seed); if (t.k >= 1 && actor(t.b)) ring(t.b, t); if (actor(t.a)) ring(t.a, t); }
      for (let n = 0; n < strung.length; n++) { const l = strung[n]; for (let i = 0; i < 3; i++) M[i] = l.a[i]+(l.b[i]-l.a[i])*l.k; rope(l.a, M, l.color, 1-l.fade, l.hot, l.sag, l.seed); } },
    clear() { list.length = strung.length = 0; } };
  function rope(p, q, c, k, hot, sag, seed) { const e = W.cam.p, x = q[0]-p[0], y = q[1]-p[1], z = q[2]-p[2], far = hyp((p[0]+q[0])/2-e[0], (p[1]+q[1])/2-e[1], (p[2]+q[2])/2-e[2]); if (far > 110) return; const n = far < 30 ? 6 : 3, len = hyp(x, y, z), g = k*(.55+1.8*hot), wide = 1.3+hot*1.2; C3[0] = c[0]*g; C3[1] = c[1]*g; C3[2] = c[2]*g; let px = p[0], py = p[1], pz = p[2];
    for (let i = 1; i <= n; i++) { const u = i/n, w = Math.sin(u*Math.PI), s = Math.sin(W.time*31+seed+u*9)*hot*.05*w, nx = p[0]+x*u+s, ny = p[1]+y*u-sag*len*w, nz = p[2]+z*u-s; D.seg(px, py, pz, nx, ny, nz, wide, C3[0], C3[1], C3[2], .10); px = nx; py = ny; pz = nz; } }
  // the turn of thread round the body of whoever is tied
  const ring = (a, t) => { const y = a.p[1]+(a.h ?? 1.72)*.62, r = (a.r ?? .34)*1.02, g = (1-t.fade)*(.4+1.6*t.hot); if (a.act?.name === 'lying' || a.act?.name === 'out') return; C3[0] = t.color[0]*g; C3[1] = t.color[1]*g; C3[2] = t.color[2]*g; let px = 0, pz = 0; for (let i = 0; i <= 8; i++) { const s = i/8*TAU+t.seed, nx = a.p[0]+Math.sin(s)*r, nz = a.p[2]+Math.cos(s)*r; if (i) D.seg(px, y+.03*Math.sin(i*2.1), pz, nx, y+.03*Math.sin(i*2.1+2.1), nz, 1.5, C3[0], C3[1], C3[2], 0); px = nx; pz = nz; } };
  // ---- what hits one hits all
  W.on('hit', e => {
    if (busy || !list.length || e.from !== W.hero || !(e.damage > 0) || e.move === 'thread' || !Y.of(e.to)) return; Y.linked(e.to, knot); if (!knot.length) return; busy = true; Y.shake(e.to); const heavy = e.kind !== 'light', C = W.combat;
    let n = 0; for (let i = 0; i < knot.length; i++) { const a = knot[i]; const t = Y.tied(e.to, a), share = t?.share ?? .35, x = e.to.p[0]-a.p[0], z = e.to.p[2]-a.p[2], d = hyp(x, z) || 1; Y.shake(a); if (a.act?.react && a.act.name !== 'dazzled' && a.act.name !== 'parried' && !heavy) { a.hp -= e.damage*share*.6; a.flash = .1; if (a.hp <= 0) C.finish(a, W.hero, a.p), C.lay(a, true, x/d, z/d); n++; continue; }
      if (C.strike(W.hero, a, { move: 'thread', kind: 'burst', effect: heavy ? 'trip' : 'stagger', damage: e.damage*share, push: heavy ? 3 : 1.2, lift: 0, stun: heavy ? 1 : .55, quiet: true }, x/d, z/d)) n++; }
    if (n) C.count(W.hero); busy = false; });
  return Y;
};
