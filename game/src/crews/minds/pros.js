// Ostler Contract: people who do this for a day rate, with gear that is better than they are.
import { Mind, held, between, clamp, wrap, len, YES, NO, NONE, idle } from './base.js';
const L0 = [0, 0, 0], R0 = [0, 0, 0], M = new Float32Array(16), V0 = [0, 0, 0], HEAT = [6, 1.1, .5], SPEED = 12.5;
export class Breacher extends Mind {
  options() { return NONE; }                                                        // he does not wait in the ring: it is a run, or nothing
  born() { this.guard = 2; }                                                        // walls the ram survives
  live() {
    const a = this.a, S = this.S; if (!this.fighting || !this.free || !this.sees() || Math.abs(a.p[1]-S.H.p[1]) > 1.3) return; const d = this.far();
    if (d < 2.6 && this.wait <= 0 && S.turn(this)) { if (S.C.attack(a, 'crew_elbow')) this.wait = 1.1; return; }
    if (this.guard > 0 && this.wait <= 0 && d > 5 && d < 15 && S.clear(a.p, S.H.p) && S.turn(this)) { if (S.C.attack(a, 'crew_charge')) this.wait = 3.4-this.level*.25; }
  }
  move() { const d = this.far(); if (d < 5.2 && this.wait > .2 && this.wait < 2.2 && this.guard > 0) return this.S.flee(this.a, 2.4); return false; }      // makes room for the next run
  began(act) { if (act.name === 'crew_charge') { this.told = false; this.n = 0; this.S.say(this.a, ['Door!', 'Breaching.', 'Clear the lane!'], 2); } }
  advance(act, dt) {
    if (act.name !== 'crew_charge') return false; const S = this.S, a = this.a, m = act.move, H = act.target;
    if (this.count(act, dt, .34, 5)) { this.still(dt); return this.slide(dt), true; }
    const s = -act.left; act.still = act.posed = false; if (s < m.active) {
      a.v[0] = act.dx*SPEED; a.v[2] = act.dz*SPEED; const y = a.v[1]; this.slide(dt); if (a.act !== act) return true; this.runUnder('crew_charge', 1.5, SPEED, dt); if (a.wall?.n && a.wall.n[0]*act.dx+a.wall.n[2]*act.dz < -.55 && a.wall.box?.kind !== 'rail') { this.crash(act); return true; }
      const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz); if (!act.met && d < m.reach && Math.abs(H.p[1]-a.p[1]) < 1.35 && dx*act.dx+dz*act.dz > -.3) { act.met = true; S.C.contact(a, H, act, m); if (a.act !== act) return true; if (S.H.act?.react) act.left = Math.min(act.left, -m.active+.18); }
      // friends in the lane
      if (this.n < 4) for (const b of S.W.actors) { if (b === a || b === H || b.team !== 'choir' || b.dead || b.act?.react || b.foe) continue; const ex = b.p[0]-a.p[0], ez = b.p[2]-a.p[2], q = len(ex, ez); if (q < a.r+b.r+.3 && Math.abs(b.p[1]-a.p[1]) < 1.2) { this.n++; S.C.strike(H, b, { kind: 'heavy', effect: 'down', damage: 12, push: 6, lift: 3, stun: 1.1, move: 'bowled', quiet: true }, act.dx, act.dz); } }
      return true; }
    a.act.missed = true; this.still(dt); this.slide(dt); if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true;
  }
  crash(act) { const S = this.S, a = this.a; this.guard--; this.open = 2.8; this.wait = 3.6; a.act = null; S.W.emit('slammed', { actor: a, p: [a.p[0]+act.dx*.5, a.p[1]+1.1, a.p[2]+act.dz*.5], n: [-act.dx, 0, -act.dz], force: 1, box: null }); S.W.emit('clang', { p: [a.p[0], a.p[1]+1.1, a.p[2]], force: 1, actor: a }); S.W.light.flash({ p: [a.p[0]+act.dx*.5, a.p[1]+1.2, a.p[2]+act.dz*.5], color: [1, .6, .25], r: 8, power: 18, life: .22 }); S.H.shake?.(.35, [act.dx, 0, act.dz]);
    a.v[0] = -act.dx*3; a.v[2] = -act.dz*3; a.stun = 2.6; S.C.react(a, 'dazzled', 2.6, -act.dx, -act.dz); if (this.guard <= 0) { this.place(M); V0[0] = -act.dx*2; V0[1] = 3; V0[2] = -act.dz*2; S.W.crews.litter('ram', M, V0); this.hold = ''; } }
  struck(from, o, dx, dz) { const a = this.a, r = a.act; if (r?.name === 'crew_charge' && r.left < 0 && !this.front(dx, dz, -.35)) { a.act = null; a.v[0] *= .5; a.v[2] *= .5; this.S.C.react(a, 'tripped', .5, r.dx, r.dz, -1); this.open = 2; } if (this.open > 0) { if (o.damage) this.S.boost(o, 1.6); return undefined; }
    // the plate in front: light blows ring on it, he feels a third of them and does not stop for any
    if (!idle(o) || !o.damage || a.act?.react || !this.front(dx, dz, -.1)) return undefined; const S = this.S; a.hp = Math.max(1, a.hp-o.damage*.33); if (o.kind !== 'light' && !a.act) { a.v[0] += dx*2.4; a.v[2] += dz*2.4; } V0[0] = a.p[0]-dx*.35; V0[1] = a.p[1]+1.25; V0[2] = a.p[2]-dz*.35; S.W.fx?.spark?.('parry', V0, [-dx, .3, -dz], 'choir'); S.W.emit('clang', { p: [V0[0], V0[1], V0[2]], force: .35, actor: a }); S.W.ai.brain.spot(a); return false; }
  // the plate takes most of a bolt and all of a dart. The big shot, into the run, takes the legs away
  tooled(from, o, dx, dz) {
    const a = this.a, r = a.act, S = this.S, big = o.by === 'charge'; if (r?.name === 'crew_charge' && r.left < 0 && big) { a.act = null; a.v[0] *= .5; a.v[2] *= .5; S.C.react(a, 'tripped', .5, r.dx, r.dz, -1); this.open = 2.2; S.boost(o, 1.4); return undefined; }
    if (this.open > 0 || big || a.act?.react || !this.front(dx, dz, -.1)) return undefined; if (o.by === 'dart') { this.ping(dx, dz, 1.3, .12); return false; } a.hp = Math.max(1, a.hp-(o.damage ?? 0)*(o.by === 'beam' ? .55 : .35)); if (o.by !== 'beam' || this.row()%4 === 1) this.ping(dx, dz, 1.3, .25); return false;
  }
  place(o) { return between(this, o); }
  carry(P) { if (this.guard > 0 && !(this.a.dead)) { const r = this.a.act, k = r?.name === 'crew_charge' ? r.left > 0 ? .4+2*(1-r.left/r.wind) : 3 : .25; P.put('ram', this.place(M), 0, HEAT, k); } }
  signs(L) { const r = this.a.act; if (r?.name !== 'crew_charge') return; if (r.left > 0) L.lane(this.a.p, Math.atan2(r.dx, r.dz), 15, .75, NO, Math.min(1, r.t*4), 1-r.left/r.wind); }
  lost() { if (this.guard > 0 && !this.gone) { this.place(M); V0[0] = V0[2] = 0; V0[1] = 1; this.S.W.crews.litter('ram', M, V0); this.guard = 0; } }
}
// the long one. A line, a breath, a dart
const LINE = [.20, .95, 1], MUZ = [0, 0, 0], AIM = [0, 0, 0], X0 = [0, 0, 0], C0 = [0, 0, 0], GREEN = [.25, 1, .55], SEW = [1.2, 6, 3];
export class Longeye extends Mind {
  options(a) { return this.far() < 3 ? super.options(a) : NONE; }
  live() {
    const a = this.a, S = this.S; if (this.shown <= 0 && !a.act && this.fighting && this.group && this.group.left < 2 && a.hp < a.maxHp*.5 && this.free && this.far() < 5 && S.rand() < .01) { this.yield('hands', ['Rifle is down. I am paid to be far away.', 'You are too close for my line of work.']); return; }
    if (!this.fighting || !this.free || this.wait > 0 || !this.sees()) return; if (this.far() > 6.5 && S.clear(a.p, S.H.p) && S.turn(this)) { if (S.C.attack(a, 'crew_dart')) this.wait = 3.4-this.level*.3; }
  }
  move() { const d = this.far(); if (d < 7.5) return this.S.flee(this.a, d < 4.5 ? 4.4 : 2.2); return false; }
  began(r) { if (r.name === 'crew_dart') { this.w = 0; this.set('aim'); for (let i = 0; i < 3; i++) this.e[i] = this.S.H.p[i]+(i === 1 ? 1.1 : 0); } }
  advance(act, dt) {
    if (act.name !== 'crew_dart') return false; const S = this.S, a = this.a, m = act.move, H = act.target; this.muzzle(); this.still(dt);
    if (this.count(act, dt, m.swing-.02, 6)) { if (act.left > m.swing-.04) { const k = Math.min(1, dt*9); for (let i = 0; i < 3; i++) this.e[i] += (H.p[i]+(i === 1 ? 1.1 : 0)-this.e[i])*k; if (S.clear(a.p, H.p)) this.w = 0; else if ((this.w += dt) > .45) { this.end(); this.wait = .9; return true; } } this.slide(dt); return true; }
    this.slide(dt); if (a.act !== act) return true; if (this.mark !== act) { this.mark = act; S.W.light.flash({ p: [MUZ[0], MUZ[1], MUZ[2]], color: LINE, r: 7, power: 20, life: .1 }); S.W.emit('noise', { p: [...a.p], loud: .7, kind: 'shot' }); const d = this.miss(H), hit = d < .62 && S.clear(a.p, H.p); act.met = true; if (hit) S.C.contact(a, H, act, m); }
    if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true;
  }
  muzzle() { this.joint('handL', MUZ, .06); const a = this.a, r = a.act, x = this.e[0]-MUZ[0], y = this.e[1]-MUZ[1], z = this.e[2]-MUZ[2], l = Math.sqrt(x*x+y*y+z*z) || 1; if (r?.name === 'crew_dart') { MUZ[0] += x/l*.5; MUZ[1] += y/l*.5; MUZ[2] += z/l*.5; } return MUZ; }
  // how far he is from the line that was locked
  miss(H) { let x = this.e[0]-MUZ[0], y = this.e[1]-MUZ[1], z = this.e[2]-MUZ[2]; const l = Math.sqrt(x*x+y*y+z*z) || 1; x /= l; y /= l; z /= l; const px = H.p[0]-MUZ[0], py = H.p[1]+1.0-MUZ[1], pz = H.p[2]-MUZ[2], t = px*x+py*y+pz*z, qx = px-x*t, qy = Math.max(0, Math.abs(py-y*t)-.75), qz = pz-z*t; return Math.sqrt(qx*qx+qy*qy+qz*qz); }
  parried(H, m, perfect) { if (m.name !== 'crew_dart') return false; const S = this.S; S.back(this.a, H, 'dart', perfect); this.open = 2; return false; }
  signs(L) { const r = this.a.act; if (r?.name !== 'crew_dart') return; this.muzzle(); if (r.left > 0) { const k = 1-r.left/r.wind, lock = r.left < r.move.swing; let x = this.e[0]-MUZ[0], y = this.e[1]-MUZ[1], z = this.e[2]-MUZ[2]; const l = 1.15; L.line(MUZ[0], MUZ[1], MUZ[2], MUZ[0]+x*l, MUZ[1]+y*l, MUZ[2]+z*l, lock ? .03 : .008+.012*k, LINE, lock ? 1.8 : .35+.5*k, lock ? 0 : 1.2); L.dot(MUZ[0], MUZ[1], MUZ[2], .3+.4*k, LINE, k*(lock ? 2 : 1)); if (lock) L.dot(this.e[0], this.e[1], this.e[2], .35, LINE, 1); } else if (r.left > -.12) L.line(MUZ[0], MUZ[1], MUZ[2], this.e[0], this.e[1], this.e[2], .05, LINE, 2.4*(1+r.left/.12)); }
  carry(P) { const a = this.a; if (!a.body || a.dead) return; P.put('rifle', between(this, M, .16, -.02), 0, LINE, a.act?.name === 'crew_dart' ? 3 : .6); }
  lost() { if (this.gone === 'run') return; between(this, M, .1, 0); V0[0] = V0[2] = 0; V0[1] = 1; this.S.W.crews.litter('rifle', M, V0); }
}
// who brings the others back
export class Mender extends Mind {
  born() { this.n = 1+this.level; }                                                 // so many threads on the reel
  patient() { const g = this.S.list, a = this.a; let best = null, bd = 26; for (let i = 0; i < g.length; i++) { const b = g[i]; if (b === this || !b.a.dead || b.mended || b.gone || b.a.gone || b.k.role === 'boss' || b.a.act?.line || !b.a.act || b.a.act.t < 1.2) continue; const d = len(b.a.p[0]-a.p[0], b.a.p[2]-a.p[2]); if (d < bd && Math.abs(b.a.p[1]-a.p[1]) < 3) { bd = d; best = b; } } return best; }
  live(dt) {
    const a = this.a, S = this.S, m = this.mate; if (this.gesturing(dt)) { if (m && this.st === 'sew') { const w = wrap(Math.atan2(m.a.p[0]-a.p[0], m.a.p[2]-a.p[2])-a.yaw); a.yaw += clamp(w, -dt*6, dt*6); if (!m.a.dead || m.a.gone) { this.end(); this.mate = null; this.set(''); } else if (a.act && a.act.t > 3.1-this.level*.2) { this.end(); this.n--; this.mate = null; this.set(''); this.wait = 1.6; if (S.revive(m.a, .5)) { S.W.light.flash({ p: [m.a.p[0], m.a.p[1]+.7, m.a.p[2]], color: GREEN, r: 6, power: 14, life: .4 }); S.W.emit('mended', { actor: m.a, by: a }); S.say(a, ['Up. You are fine.', 'Walk it off. I mean it, walk.', 'That is what they pay me for.']); } } } return; }
    if (this.st === 'sew') { this.set(''); this.mate = null; this.wait = 1.4; } if (!this.fighting || !this.free) return; if (m && (!m.a.dead || m.a.gone)) this.mate = null;
    if (!this.mate && this.n > 0 && this.wait <= 0 && (this.w -= dt) < 0) { this.w = .35; this.mate = this.patient(); if (this.mate) S.say(a, ['Cover me, I have one down.', 'Going to them. Keep that one busy.'], 2); }
    if (this.mate) { const p = this.mate.a.p; if (len(p[0]-a.p[0], p[2]-a.p[2]) < 1.35) { S.W.ai.walk.stop(a); this.set('sew'); this.gesture('crew_print', 9); } }
    else if (this.group && this.group.left < 2 && a.hp < a.maxHp*.7 && S.rand() < dt*.6) this.yield('hands', ['There is nobody left to patch. I am done.', 'I am a medic. Mostly.']);
  }
  move() { const m = this.mate, a = this.a, S = this.S; if (m) { const p = m.a.p; a.m.face = null; S.W.ai.walk.go(a, p[0], p[1], p[2], a.crew.level > 3 ? 5.4 : 4.6, 1.1); return true; } return this.far() < 6 ? S.flee(a, 3.8) : false; }
  signs(L) { const m = this.mate, a = this.a; if (!m) return; this.joint('handR', X0, .05); const p = m.a.p, sew = this.st === 'sew', k = sew ? .9 : .35; L.line(X0[0], X0[1], X0[2], p[0], p[1]+.35, p[2], sew ? .03 : .014, GREEN, k, sew ? 2.4 : .9); if (sew && a.act) L.ring(p, 1.0, GREEN, .8, Math.min(1, a.act.t/(3.1-this.level*.2))); }
  carry(P) { const a = this.a; if (!a.body) return; this.axis('chest', 2, X0); this.joint('chest', C0); P.at('kit', C0[0]-X0[0]*.19, C0[1]-.02, C0[2]-X0[2]*.19, Math.atan2(X0[0], X0[2]), Math.asin(clamp(-X0[1], -1, 1)), 0, 1, SEW, this.st === 'sew' ? 3 : .9); }
}
// two people with one plan
export class Bracket extends Mind {
  met() { const l = this.S.list; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c !== this && c.kind === 'bracket' && !c.mate && !c.guard && !c.a.dead && (c.group === this.group || len(c.a.p[0]-this.a.p[0], c.a.p[2]-this.a.p[2]) < 9)) { this.mate = c; c.mate = this; this.n = 1; c.n = 0; return; } } }      // n = 1 holds, n = 0 strikes
  options(a) { const m = this.mate; if (m && !m.a.dead && this.n === 1) return NONE; return super.options(a); }
  live(dt) {
    const a = this.a, S = this.S, m = this.mate; if (!m && (this.x -= dt) < 0) { this.x = .5; this.met(); } if (!this.fighting) return; if (m?.a.dead && !this.guard) { this.guard = 1; this.open = 2; this.wait = 2.5; S.say(a, ['No. No, get up. I have not got a plan for this.', 'We do this together or I do not do this.'], 2); }
    if (this.guard && this.free && a.hp < a.maxHp*.6 && S.rand() < dt*.35) { this.yield('hands', ['It takes two. I stop.']); return; }
    if (!m || m.a.dead || this.n !== 1 || !this.free || this.wait > 0 || !this.sees()) return; if (this.far() < 3.6 && S.turn(this) && S.C.attack(a, 'crew_hold')) { this.wait = 4.2-this.level*.3; if (S.rand() < .4) { this.n = 0; m.n = 1; } }
  }
  advance(act, dt) {
    if (act.name !== 'crew_hold') return false; const S = this.S, a = this.a, m = act.move, H = act.target, dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (this.count(act, dt, .16, 6)) { if (act.left < m.swing) { const v = clamp((d-1.0)/Math.max(.05, act.left), 0, m.step/m.swing); a.v[0] = act.dx*v; a.v[2] = act.dz*v; } else this.still(dt); this.slide(dt); return true; }
    this.still(dt); this.slide(dt); if (a.act !== act) return true; const s = -act.left; if (!act.met && s < m.active && d < m.reach && Math.abs(H.p[1]-a.p[1]) < 1.1) { act.met = true; const hp = H.hp; S.C.contact(a, H, act, m); if (a.act === act && !(H.safe > 0) && H.state !== 'dash') this.w = .12; }
    if (this.w > 0 && (this.w -= dt) <= 0 && H.act?.react && H.hp > 0) { S.C.stagger(H, 1.15, act.dx, act.dz, 'mid', .2); H.v[0] = H.v[2] = 0; const q = this.mate; S.W.emit('held', { from: a, to: H }); if (q && !q.a.dead && q.free && q.far() < 4.4) { q.a.lastMove = ''; if (S.C.attack(q.a, 'crew_strikein')) S.took(); } }
    if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true;
  }
  signs(L) { const r = this.a.act; if (r?.name === 'crew_hold' && r.left > 0) L.lane(this.a.p, Math.atan2(r.dx, r.dz), 3.4, .5, NO, Math.min(1, r.t*4), 1-r.left/r.wind); }
}
