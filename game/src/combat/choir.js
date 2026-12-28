// The Choir's attacks. The AI asks through W.combat.attack; the beat decides when it lands.
import { Act } from './acts.js';
import { moveActor } from '../engine/solid.js';
import { clamp, wrap } from '../engine/math.js';
import { MOVES, FIGURES, bigOf } from './moves.js';
import { TUNE } from './player.js';
const len = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage on every call
const CUE = { yes: [.25, .85, 1], perfect: [1, .86, .55], no: [1, .30, .22] };      // the light on the attacker: cyan can be parried, pale gold needs perfect timing, coral must be evaded

const FALLS = { gravity: .5 }; FALLS.gravity = 21;      // one object for everybody, not a new one per body and frame
export function createChoir(W, C) {
  const pend = { from: null, move: null, t: 0, on: false, dx: 0, dz: 0 }; let mercy = -9;
  const flat = (a, b) => len(a[0]-b[0], a[2]-b[2]);
  C.pending = () => pend.on ? pend : null;
  C.flying = [];      // things in the air that are aimed at somebody and are nobody themselves: { p, act: { move, target, left, met, dx, dz }, foe: { parried } }. Their owner moves them and takes them out
  C.soonest = (H, within) => { let best = null, l = within; for (let i = 0, k = W.actors.length, n = k+C.flying.length; i < n; i++) { const a = i < k ? W.actors[i] : C.flying[i-k], r = a.act; if (r?.move && r.target === H && !r.feint && !r.met && r.left < l && r.left > -r.move.active) { l = r.left; best = a; } } return best; };

  // Which hand. They carry something in both, so every blow comes from either side; and two who do the same thing at the same time do it the other way round
  let coin = 0; const handOf = (a, name, t) => { for (const b of W.actors) if (b !== a && b.act?.name === name && b.act.target === t && b.act.left > -.4) return !b.act.mirror; coin = (coin+.618034) % 1; return coin < .5; };
  C.attack = (a, name, o) => {
    const H = W.hero, m = MOVES[name], t = o?.target ?? H; if (m) { m.name ??= name; m.clip ??= name; } if (a === H) return C.start(name, o?.target ?? null);
    if (!m || !m.swing || !t || a.dead || a.act || a.stun > 0 || a.blind > 0 || a.grounded === false || t.hp <= 0 || !m.by.includes(a.figure)) return false;
    const d = flat(a.p, t.p); if (d > m.range[1]+.6 || (!m.ray && Math.abs(a.p[1]-t.p[1]) > 1.6) || (m.ray && !clear(a, t))) return false;
    let n = 1+(m.off ?? 0); while (C.beatIn(n) < m.windup && n < 12) n++;                       // the first beat far enough away
    for (let tries = 0; ; tries++) { const at = C.beatIn(n); let same = 0; for (let i = 0, k = W.actors.length, e = k+C.flying.length; i < e; i++) { const b = i < k ? W.actors[i] : C.flying[i-k], r = b.act; if (r?.move && r.target === t && !r.feint && r.left > 0 && Math.abs(r.left-at) < .22) same++; } if (same < 2) break; if (tries) return false; n++; }      // never more than two on one beat
    const left = C.beatIn(n), dx = (t.p[0]-a.p[0])/(d || 1), dz = (t.p[2]-a.p[2])/(d || 1);
    a.lastMove = name; a.seams0 ??= a.seams ?? 1; { const q = a.act = new Act(); q.move = m; q.name = name; q.clip = m.clip; q.mirror = m.either ? handOf(a, name, t) : m.mirror ?? false; q.wind = q.left = left; q.on = C.beat().count+n; q.target = t; q.dx = dx; q.dz = dz; q.feint = !!o?.feint; } a.state = 'attack';
    C.pose.start(a, a.act, .16); W.emit('tell', { from: a, to: t, t: left, parry: m.parry, move: name, feint: !!o?.feint }); return true;
  };
  const eye = [0, 0, 0], aim = [0, 0, 0], thin = q => q.kind === 'rail' || q.kind === 'sign' || q.kind === 'post';
  const clear = (a, t) => { eye[0] = a.p[0]; eye[1] = a.p[1]+1.45; eye[2] = a.p[2]; aim[0] = t.p[0]; aim[1] = t.p[1]+1.1; aim[2] = t.p[2]; return W.city.solid.clear(eye, aim, thin); };
  const stop = a => { a.act = null; a.state = ''; a.seams = a.seams0 ?? 1; }; C.cancel = a => { if (a.act?.move && a !== W.hero) stop(a); };

  // ---- thrown splinters of cord light: out of the hand with the swing, at him exactly on the beat. Caught, they fly back
  const CYAN = [.30, .92, 1], WARM = [1, .74, .34], back = [], from = [0, 0, 0], tip = [0, 0, 0], tail = [0, 0, 0];
  const sleeve = (a, dx, dz, o) => { o[0] = a.p[0]+dx*.55-dz*.22; o[1] = a.p[1]+1.5; o[2] = a.p[2]+dz*.55+dx*.22; };
  const splinter = (k, H, color) => { for (let i = 0; i < 3; i++) { const to = i === 1 ? H.p[1]+1.2 : H.p[i]; tip[i] = from[i]+(to-from[i])*k; tail[i] = from[i]+(to-from[i])*Math.max(0, k-.09); } const y = Math.sin(k*Math.PI)*.22; tip[1] += y; tail[1] += y; W.fx?.line?.(tail, tip, color, .035); };
  C.giveBack = (H, to, perfect) => { back.push({ to, t: 0, wait: .13, secs: Math.max(.10, flat(H.p, to.p)/30), perfect }); };
  C.updateThrown = dt => { const H = W.hero; for (let i = back.length-1; i >= 0; i--) { const q = back[i], e = q.to; if ((q.wait -= dt) > 0) continue; q.t += dt; from[0] = e.p[0]; from[1] = e.p[1]+1.2; from[2] = e.p[2]; const k = q.t/q.secs; splinter(1-Math.min(1, k), H, WARM); if (k < 1) continue; back.splice(i, 1); if (e.dead) continue; const dx = e.p[0]-H.p[0], dz = e.p[2]-H.p[2], d = len(dx, dz) || 1; if (C.strike(H, e, { move: 'parry_catch', damage: q.perfect ? 26 : 16, push: q.perfect ? 6 : 3, lift: 2.6, stun: 1.2, kind: q.perfect ? 'heavy' : 'light', effect: q.perfect ? 'down' : 'stagger', place: 'high', beat: q.perfect }, dx/d, dz/d)) C.count(H); } };

  C.advanceAttack = (a, dt) => { if (a.foe) { a.foe.advance?.(dt); return; } if (a.crew?.advance?.(a.act, dt) === true) return;
    const r = a.act, m = r.move, t = r.target, dx = t.p[0]-a.p[0], dz = t.p[2]-a.p[2], d = len(dx, dz) || 1; r.t += dt; r.left -= dt;
    if (r.left > 0) {                                                              // stay with the beat, unless the beat itself was broken
      if (!r.swung) { const e = C.beatIn(r.on-C.beat().count)-r.left; if (Math.abs(e) < .14) { r.left += e*Math.min(1, dt*9); r.wind = r.t+r.left; } }
      if (t.hp <= 0) return stop(a); const go = r.left <= m.swing, wall = t.act?.name === 'shield' && t.act.stop === undefined ? Math.min(1.5, m.reach-.1) : 0;      // nobody walks through the held light
      if (r.left > .09) { const w = wrap(Math.atan2(dx, dz)-a.yaw); a.yaw += clamp(w, -dt*(go ? 4 : 8), dt*(go ? 4 : 8)); r.dx = Math.sin(a.yaw); r.dz = Math.cos(a.yaw); }
      if (!go) { const want = m.reach-.35+m.step*.75, k = m.ray ? 0 : d > Math.max(want, wall) ? Math.min(bigOf(a) ? 3.6 : 5.6, (d-Math.max(want, wall))*5) : d < Math.max(1.05, wall) ? (wall ? -2.6 : -1.4) : 0; a.v[0] += (dx/d*k-a.v[0])*Math.min(1, dt*9); a.v[2] += (dz/d*k-a.v[2])*Math.min(1, dt*9); a.seams = (a.seams0 ?? 1)*(1+1.8*clamp(r.t/r.wind)); }
      else {
        if (!r.swung) { r.swung = true; r.push = clamp((d-(m.reach-.55))/m.swing, 0, m.step/m.swing); const c = CUE[r.feint ? 'yes' : m.parry]; W.light.flash({ p: [a.p[0]+r.dx*.4, a.p[1]+(m.name === 'brute_crush' ? 2.1 : 1.4), a.p[2]+r.dz*.4], color: c, r: m.kind === 'light' ? 4.5 : 7, power: m.kind === 'light' ? 9 : 18, life: m.swing+.1 }); W.emit('swing', { from: a, to: t, t: r.left, parry: m.parry, move: m.name, color: c }); }
        if (m.toss && !r.feint && r.left > 0) { sleeve(a, r.dx, r.dz, from); const k = 1-r.left/m.swing; if (k > .22) splinter((k-.22)/.78, t, CYAN); }
        a.seams = (a.seams0 ?? 1)*4.2; const go2 = wall ? clamp((d-wall)*12, -2.5, r.push) : r.push; a.v[0] = r.dx*go2; a.v[2] = r.dz*go2;
        if (r.feint && r.left < m.swing*.55) { r.left = -m.active-m.recover*.45; r.met = true; r.missed = true; C.pose.start(a, r, .16); }
      }
    } else {
      const f = Math.exp(-9*dt); a.v[0] *= f; a.v[2] *= f; a.seams = (a.seams0 ?? 1)*(1+2*clamp(1+r.left*3));
      if (!r.met && r.left > -m.active-dt) { if (touches(a, t, r, m, d, dx, dz)) { r.met = true; meet(a, t, r, m); if (a.act !== r) return; } else if (!r.missed && r.left-dt <= -m.active) { r.missed = true; W.emit('swish', { p: a.p, kind: m.kind }); if (m.quake) quake(a, t, m); } }
      if (m.blows && r.blow < m.blows.length && r.left < -m.active && t.hp > 0) { let n = m.blows[r.blow++]; while (C.beatIn(n) < m.swing+.14) n++; r.left = C.beatIn(n); r.wind = r.left; r.t = 0; r.on = C.beat().count+n; r.met = r.swung = r.missed = false; r.mirror = !r.mirror; C.pose.start(a, r, .12); }      // the other hand, next beat
      else if (r.left < -(m.active+m.recover)) return stop(a);
    }
    moveActor(W.city.solid, a, dt, FALLS);
    if (a.grounded) r.air = 0; else if ((r.air = (r.air ?? 0)+dt) > .3) C.throwBody(a, 1.5, 0, r.dx, r.dz);
  };
  const touches = (a, t, r, m, d, dx, dz) => { const dy = t.p[1]-a.p[1]; if (d > m.reach+.12) return false; if (!m.ray && Math.abs(dy) > (m.hop ? .45 : 1.35)) return false; if (Math.abs(wrap(Math.atan2(dx, dz)-a.yaw)) > m.arc && d > .5) return false; return !m.ray || clear(a, t); };
  const quake = (a, t, m) => { W.emit('quake', { p: a.p, r: m.quake }); if (t !== W.hero || !t.grounded || flat(a.p, t.p) > m.quake || untouchable(t)) return; const d = flat(a.p, t.p) || 1; hurt(a, m, (t.p[0]-a.p[0])/d, (t.p[2]-a.p[2])/d, .35, true); };
  const untouchable = H => (H.safe ?? (H.state === 'dash' ? 1 : 0)) > 0 || H.act?.move?.safe || (H.act?.react && !H.act.free) || C.clock < mercy;

  // contact with the hero: evaded, shielded, parried, or about to hurt (held back a few frames so a late parry still counts)
  function meet(a, H, r, m) {
    if (H !== W.hero) { const d = flat(a.p, H.p) || 1; H.v[0] += (H.p[0]-a.p[0])/d*m.push; H.v[2] += (H.p[2]-a.p[2])/d*m.push; return; }
    const g = H.act, dx = r.dx, dz = r.dz; if (m.quake) W.emit('quake', { p: a.p, r: m.quake });
    if ((H.safe ?? (H.state === 'dash' ? 1 : 0)) > 0) { if (H.state === 'dash') { H.gain?.(4); C.counter.from = a; C.counter.until = C.clock+.8; W.emit('evade', { from: a, to: H, p: [...H.p] }); C.slowmo(.55, .14); } return; }
    if (untouchable(H)) return;
    if (W.suits?.turns?.(a, H, r, m)) return;
    if (g?.name === 'shield' && g.stop === undefined && m.parry !== 'no') { const bad = m.parry === 'perfect'; H.spend?.(Math.min(H.lumen ?? 0, m.damage*.5)); W.emit('blocked', { from: a, to: H, p: [H.p[0]-dx*.7, H.p[1]+1.2, H.p[2]-dz*.7], broken: bad }); W.freeze = Math.max(W.freeze, .05); H.shake?.(bad ? .4 : .18, [dx, 0, dz]); H.v[0] = dx*m.push*.6; H.v[2] = dz*m.push*.6; if (bad) { g.broken = true; hurt(a, m, dx, dz, .2, true); } else if (!m.toss) { a.v[0] = -dx*4; a.v[2] = -dz*4; a.stun = .7; C.react(a, 'hurt_front', .7*(bigOf(a) ? .5 : 1), -dx, -dz); } return; }
    if (g?.role === 'guard' && g.t <= g.window && m.parry !== 'no') { const perfect = g.t <= TUNE.perfect; if (perfect || m.parry === 'yes') return C.parry(H, a, m, perfect); W.emit('blocked', { from: a, to: H, p: [H.p[0]-dx*.6, H.p[1]+1.4, H.p[2]-dz*.6], broken: true }); return hurt(a, m, dx, dz, .4, false); }
    if (pend.on) return; pend.on = true; pend.from = a; pend.move = m; pend.dx = dx; pend.dz = dz; pend.t = m.parry === 'yes' ? TUNE.late : .001;
  }
  C.contact = meet;      // (attacker, H, act, move): evaded, shielded, parried or hurt, by the same rules for everyone
  C.updatePending = dt => { if (!pend.on || (pend.t -= dt) > 0) return; pend.on = false; if (!untouchable(W.hero) && !pend.from.act?.react && !pend.from.dead) hurt(pend.from, pend.move, pend.dx, pend.dz, 1, false); };
  C.clearPending = () => { pend.on = false; };

  function hurt(a, m, dx, dz, scale, light) {
    const H = W.hero, dmg = m.damage*scale*(H.suit?.frail ?? 1), heavy = !light && m.kind !== 'light' && m.kind !== 'burst'; H.hp = Math.max(0, H.hp-dmg); H.flash = .16; C.flow = 0; C.chain.n = 0; C.hurtAt = C.clock; mercy = C.clock+m.stun*scale+TUNE.mercy;
    const p = [H.p[0]-dx*.3, H.p[1]+1.2, H.p[2]-dz*.3]; C.impact(a, H, { kind: m.kind, move: m.name }, p, dx, dz, dmg, H.hp <= 0); W.emit('hurt', { damage: dmg, from: a });
    if (H.hp <= 0) { H.dead = true; C.throwBody(H, 4.5, 2.4, dx, dz); C.shield = 0; W.emit('died', { from: a }); C.slowmo(.35, .8); }
    else if (heavy) { C.throwBody(H, m.push, m.lift || 2.6, dx, dz); if (m.kind === 'throw') a.yaw += .6; } else { H.v[0] = dx*m.push; H.v[2] = dz*m.push; C.stagger(H, Math.max(.26, m.stun*(light ? .7 : 1)), dx, dz); }
  }
  C.setup = a => { const f = FIGURES[a.figure]; if (!f) return; a.maxHp = f.hp*(a.tough ?? 1); a.hp = a.maxHp; a.weight = f.weight; a.poise = 0; a.stun = 0; a.blind = 0; a.dead = false; a.act = null; };
}
