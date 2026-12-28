// Standing reflections of him, made of light. Shared by all suits: const Q = await X.part('decoys').
//   Q.stand(p, yaw, { secs, clip, phase, mirror, snap, tint, blow, lure, seek }) -> decoy, or null
//       clip, phase  the pose it stands in (combat clip names)     snap  true: it keeps the very pose he has right now
//       blow   { clip, windup, reach, damage, push, lift, stun, effect, kind, move } the one blow it has in it. It lands when somebody comes near or strikes at it, then it breaks
//       lure   foes who begin a blow at him strike at the reflection instead when it stands nearer to them       seek  metres it may slide to reach somebody
//   Q.break(decoy, why)   Q.fire(decoy, foe) lets it strike now   Q.near(p, r)   Q.swap(decoy) he and the reflection change places   Q.count   Q.clear()
// Events: decoy { kind: 'stand' | 'struck' | 'blow' | 'break', p }
import { clamp, wrap } from '../../engine/math.js';
import { hyp } from './len.js';
const MOST = 6, TINT = [.62, .40, 1.25];
export default (W, X) => {
  const S = W.city.solid, pool = [], list = [], one = [0, 0, 0], two = [0, 0, 0], thin = q => q.kind === 'rail' || q.kind === 'sign' || q.kind === 'post' || q.kind === 'canopy'; let D = null, serial = 0;
  X.part?.('draw')?.then?.(d => { D = d; }, () => {});
  const fresh = () => ({ id: 'decoy', team: 'decoy', figure: '', body: null, bones: null, kept: null, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, r: .34, h: 1.84, hp: 0, act: null, grounded: true, hidden: false, dead: false });
  const wear = d => { const F = W.figures, id = F?.defs?.[W.hero.figure] ? W.hero.figure : 'halflight', def = F?.defs?.[id]; if (F?.Body && def && (!d.body || d.figure !== id)) { d.figure = id; d.body = new F.Body(def); } };
  const flat = (a, b) => hyp(a[0]-b[0], a[2]-b[2]), dir = [0, 0];
  const sees = (d, a) => { one[0] = d.p[0]; one[1] = d.p[1]+1.2; one[2] = d.p[2]; two[0] = a.p[0]; two[1] = a.p[1]+1.2; two[2] = a.p[2]; return S.clear(one, two, thin); };
  const prey = (d, b) => { let best = null, r = b.reach+d.seek; const all = W.actors; for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.team !== 'choir' || a.dead || a.hidden || a.scripted) continue; const q = flat(a.p, d.p), n = a.act?.name; if (q >= r || Math.abs(a.p[1]-d.p[1]) >= 1.6 || n === 'held' || n === 'hoisted' || n === 'hanging' || n === 'lying' || b.waits && !(a.act?.move && a.act.target === d && a.act.left < .12) || !sees(d, a)) continue; r = q; best = a; } return best; };
  // what hangs on the model (shards, flaps) hangs still on a reflection: it goes with the bone it is fixed to
  const parts = (d, o) => { const def = W.figures?.defs?.[d.figure], names = def?.moves ? (def.moved ??= Object.keys(def.moves)) : null; if (!names || !X.extra) return; for (let n = 0; n < names.length; n++) { const e = X.extra(names[n]); if (!e.J) continue; if (!e.show || e.m) o.fill(0, e.slot*16, e.slot*16+16); else o.copyWithin(e.slot*16, e.from*16, e.from*16+16); } };
  const tell = (kind, d) => W.emit('decoy', { kind, p: [d.p[0], d.p[1]+1, d.p[2]] });
  const Q = { list, get count() { return list.length; },
    stand(p, yaw, { secs = 5, clip = 'ready', phase = 0, mirror = false, snap = false, tint = TINT, blow = null, lure = true, seek = 0 } = {}) {
      const g = S.ground(p[0], p[1]+.7, p[2], 2.2); if (g?.box.kind === 'water') return null; if (list.length >= MOST) Q.break(list[0], 'old'); const d = pool.pop() ?? fresh(); wear(d);
      d.p[0] = p[0]; d.p[1] = g && !snap ? g.p[1] : p[1]; d.p[2] = p[2]; d.v[0] = d.v[1] = d.v[2] = 0; d.yaw = yaw; d.hp = 1; d.t = 0; d.secs = secs; d.clip = clip; d.phase = phase; d.mirror = mirror; d.tint = tint; d.blow = blow; d.lure = lure; d.seek = seek; d.k = 0; d.out = 0; d.foe = null; d.bt = -1; d.hit = 0; d.seed = ++serial; d.bones = null; d.snap = snap; d.skinAt = -1;
      { const n = Math.max((W.figures?.most ?? 40)*16, W.hero.skin?.length ?? 0); if (!(d.kept?.length >= n)) d.kept = new Float32Array(n); } if (snap && W.hero.skin) { d.kept.set(W.hero.skin); d.bones = d.kept; } list.push(d); tell('stand', d); return d; },
    near(p, r) { let best = null; for (const d of list) { if (d.out) continue; const q = flat(d.p, p); if (q < r && Math.abs(d.p[1]-p[1]) < 2.5) { r = q; best = d; } } return best; },
    fire(d, foe) { if (!d || d.out || d.bt >= 0 || !d.blow) return false; d.foe = foe; d.bt = 0; d.bones = null; return true; },
    break(d, why = 'break') { if (!d || d.out) return; d.out = .001; d.hp = 0; tell('break', d); const p = [d.p[0], d.p[1]+1.1, d.p[2]]; W.light?.flash?.({ p, color: d.tint, r: 6, power: why === 'old' ? 5 : 14, life: .25 }); if (why !== 'old') { W.fx?.spark?.('parry', p, [0, 1, 0]); X.sound?.('shell1', { p, gain: .4, rate: 1.5 }); } },
    swap(d) { const H = W.hero, x = H.p[0], y = H.p[1], z = H.p[2]; H.p[0] = d.p[0]; H.p[1] = d.p[1]+.02; H.p[2] = d.p[2]; d.p[0] = x; d.p[1] = y; d.p[2] = z; d.bones = null; },
    update(dt) {
      for (let i = list.length-1; i >= 0; i--) { const d = list[i]; d.t += dt; d.k = Math.min(1, d.k+dt*6); if (d.out) { if ((d.out += dt*3.4) >= 1) { list.splice(i, 1); pool.push(d); } continue; } if (d.t > d.secs && d.bt < 0) { Q.break(d, 'old'); continue; }
        const b = d.blow; if (!b) continue;
        if (d.bt < 0) { const best = d.t > .18 ? prey(d, b) : null; if (best) Q.fire(d, best); continue; }
        const a = d.foe, w = b.windup ?? .16, x = a.p[0]-d.p[0], z = a.p[2]-d.p[2], l = hyp(x, z) || 1; dir[0] = x/l; dir[1] = z/l; d.yaw += wrap(Math.atan2(x, z)-d.yaw)*Math.min(1, dt*22); d.bt += dt;
        if (!d.hit) { const gap = l-b.reach*.7; if (gap > 0 && d.seek > 0) { const s = Math.min(gap, dt*14); d.p[0] += dir[0]*s; d.p[2] += dir[1]*s; d.seek -= s; } if (d.bt >= w) { d.hit = d.bt; tell('blow', d); if (!a.dead && l < b.reach+.6) { if (W.combat.strike(W.hero, a, { move: b.move ?? 'decoy', damage: b.damage ?? 16, push: b.push ?? 5, lift: b.lift ?? 1.5, stun: b.stun ?? 1, kind: b.kind ?? 'heavy', effect: b.effect ?? 'down', quiet: true }, dir[0], dir[1])) W.combat.count(W.hero); } } }
        else if (d.bt > d.hit+.16) Q.break(d); } },
    glow(vp) {
      if (!D?.ghost || !list.length || !vp) return; const e = W.cam.p; for (let i = 0; i < list.length; i++) { const d = list[i]; if (!d.body || hyp(d.p[0]-e[0], d.p[2]-e[2]) > 70) continue;
        if (!d.bones && W.combat.pose?.preview) { const w = d.blow?.windup ?? .16, ph = d.bt < 0 ? d.phase : d.hit ? 1+Math.min(.99, (d.bt-d.hit)/.16) : clamp(d.bt/w); W.combat.pose.preview(d.body, d.bt < 0 ? d.clip : d.blow.clip, ph, d.mirror, d.figure); d.skinAt = -1; const S = W.figures.matrices(d); parts(d, S); if (d.bt < 0) { d.kept.set(S); d.bones = d.kept; } }      // one that only stands is posed once
        const last = d.secs-d.t; D.ghost(vp, d, d.tint, (.55+.45*d.k)*(1-d.out)*(d.bt >= 0 ? 1.7 : last < 1 && !d.out ? .6+.4*Math.sin(d.t*30) : 1), Math.max(d.out, d.bt >= 0 ? .08 : .02), d.k); } },
    clear() { for (const d of list) pool.push(d); list.length = 0; } };
  // a blow meant for him goes to the reflection when it is the nearer one
  W.on('tell', e => { if (!list.length || e.to !== W.hero || !e.from?.act?.move) return; const a = e.from, m = a.act.move, own = flat(a.p, W.hero.p); let best = null, r = Math.min(own+.4, m.range[1]+.5); for (const d of list) { if (d.out || !d.lure) continue; const q = flat(d.p, a.p); if (q < r && Math.abs(d.p[1]-a.p[1]) < 1.5) { r = q; best = d; } } if (best) { a.act.target = best; best.foeAt = a; } });
  // it was struck: the blow it has in it goes back, then it is glass
  const struck = d => { const all = W.actors; for (let i = 0; i < all.length; i++) { const a = all[i], r = a.act; if (r?.target !== d || !r.met || r.missed || r.told === d) continue; r.told = d; tell('struck', d); if (d.blow && d.bt < 0) Q.fire(d, a); else if (!d.blow) Q.break(d); } };
  const step = Q.update; Q.update = dt => { for (let i = 0; i < list.length; i++) if (!list[i].out) struck(list[i]); step(dt); };
  return Q;
};
