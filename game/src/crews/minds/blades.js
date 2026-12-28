// The Unlit: they put lamps out for a living, and have forgotten what the light is for. They strike between the beats.
import { Mind, held, clamp, wrap, len, YES, NO, NONE } from './base.js';
const H0 = [0, 0, 0], T0 = [0, 0, 0], A0 = [0, 0, 0], B0 = [0, 0, 0], EDGE = [.5, 2.2, 3];
export class Veil extends Mind {
  born() { this.x = .5; }                                                            // x: how light it is where they stand
  poise() { return this.a.blind > 0 ? 0 : this.x > .72 ? 2 : this.x > .35 || this.shown > 2 ? 1 : .5; }      // in the dark not even the first wild blow finds them. In half light it catches a sleeve, under a lamp it catches them, twice
  slipped() { this.fade = Math.max(this.fade, .75); }
  options(a) { const l = super.options(a); if (l === NONE || this.level < 3) return l; return this.S.veils ??= [...l, { name: 'crew_veiltwin', min: 0, max: 3, windup: .72 }]; }
  live(dt) {
    const a = this.a, S = this.S; if ((this.w -= dt) < 0) { this.w = .3; this.x = S.light(a.p); } const act = a.act, swing = act?.move ? act.left < act.move.swing*2 : false, seen = this.shown > 0 || act?.react || a.blind > 0 || S.W.fx?.sense > .5;
    // gone in the dark, a smear in the half light, only a person under a lamp
    const want = seen ? 0 : swing ? .35 : a.mode === 'calm' ? .55*(1-this.x) : clamp(1.02-this.x*1.15, 0, .94)*(this.far() < 2 ? .7 : 1); this.fade += (want-this.fade)*Math.min(1, dt*(want > this.fade ? 1.8 : 9)); a.faded = this.fade; if (act?.move && !this.glint && act.left < act.move.swing+.12) { this.glint = true; S.W.emit('crew_glint', { p: a.p, actor: a }); } else if (!act) this.glint = false;
    const g = this.group; if (this.free && this.fighting && a.hp < a.maxHp*.35 && this.x < .6 && this.far() > 3 && g && g.left < 2 && S.rand() < dt*.5) { this.yield('run', null); a.faded = this.fade = 1; }      // the last one is simply not there any more
  }
  // light is what they put out for a living, and here it comes flying. It always finds them, and afterwards everybody sees them. Only a dart, which is dark itself, goes past them where there is no lamp
  tooled(from, o, dx, dz) {
    const a = this.a, S = this.S; if (o.by === 'dart') { if (this.x > .6 || !this.nimble || !this.slip(dx, dz)) return undefined; return false; }
    this.shown = Math.max(this.shown, o.by === 'beam' ? 4 : 2.6); if (o.by !== 'beam' || a.blind > 0 || a.act?.react) return undefined; S.C.cancel(a); a.blind = a.stun = 1.1; a.hp = Math.max(1, a.hp-(o.damage ?? 0)); S.C.react(a, 'dazzled', 1.1, dx, dz); S.say(a, ['Put it out. Put it out!', 'Too bright.'], 2); return true;
  }
  // after a cut they are somewhere else
  move() { const n = this.a.n; if (n.role === 'back' && this.far() < 5.5) return this.S.flee(this.a, 5.4); return false; }
  carry(P) { const a = this.a; if (a.dead && this.gone) return; const r = a.act, k = r?.move ? r.left > 0 ? .4+3*clamp(1-(r.left-r.move.swing)/.45) : 2.5 : .10; if (this.fade > .8 && !(k > .5)) return; held(this, P, 'shard', EDGE, k); }
  signs(L) { const r = this.a.act; if (!r?.move || r.left < 0) return; const k = clamp(1-(r.left-r.move.swing)/.40); if (k > 0) { this.joint('handR', H0, .1); L.dot(H0[0], H0[1]+.1, H0[2], .5+.5*k, YES, k); } }
}
// lines between walls. Slack, they are nothing. Tight, they are everything
const COPPER = [1, .30, .22], DIM = [.55, .30, .40];
export class Thread extends Mind {
  born() { this.x = -1; }
  options(a) { return this.far() < 2.2 ? super.options(a) : NONE; }
  live(dt) {
    const a = this.a, S = this.S, d = this.far(); if (this.gesturing(dt, 9)) { if (this.st === 'quills' && a.act && a.act.phase >= .9) { this.set(''); const n = this.level > 3 ? 3 : 2, secs = S.beats(.55); this.joint('handR', H0, .08); for (let i = 0; i < n; i++) S.shots.fire(a, 'crew_quills', { form: 'shard', p: H0, secs: secs+i*60/S.C.beat().bpm*.5, arc: .15, home: .3+i*.05, light: YES, back: 'owner', spin: 0, scale: .55 }); } return; }
    if (this.st === 'quills') this.set(''); if (!this.fighting || !this.free || this.wait > 0 || !this.sees()) return;
    if (this.free && a.hp < a.maxHp*.28 && d > 4 && this.group && this.group.left < 2) { this.yield('run', null); return; }
    const r = S.rand(); if (d < 9 && d > 2.2 && r < .3 && Math.abs(a.p[1]-S.H.p[1]) < 1.2) { if (S.turn(this) && S.C.attack(a, 'crew_leap')) this.wait = 2.2; } else if (d < 15 && r < .75 && S.H.grounded) { if (this.string() && S.turn(this)) { if (this.begin('crew_wire')) this.wait = 2.6-this.level*.2; } } else if (d > 5 && d < 18 && S.turn(this)) { this.set('quills'); this.gesture('crew_quills', S.beats(.8)*1.5); this.wait = 2.3; }
  }
  // a line past him, from wall to wall if there are walls, from peg to peg if not. s, e: its two ends
  string() { const S = this.S, H = S.H, t = Math.atan2(H.v[0], H.v[2])+(len(H.v[0], H.v[2]) > 1 ? 0 : S.rand()*6.28), k = len(H.v[0], H.v[2]) > 1 ? .55 : 0, y = t+1.571+(S.rand()-.5)*.5, s = Math.sin(y), c = Math.cos(y); A0[0] = H.p[0]+H.v[0]*k; A0[1] = H.p[1]+.34; A0[2] = H.p[2]+H.v[2]*k; for (let i = 0; i < 2; i++) { const g = i ? 1 : -1, e = i ? this.e : this.s; B0[0] = s*g; B0[1] = 0; B0[2] = c*g; const h = S.solid.ray(A0, B0, 7.5), q = h ? h.t : 5.5; e[0] = A0[0]+s*g*q; e[1] = A0[1]; e[2] = A0[2]+c*g*q; } return true; }
  begin(name) { const S = this.S, a = this.a; if (!S.begin(a, name)) return false; return true; }
  advance(act, dt) {
    const S = this.S, a = this.a, m = act.move, H = act.target; if (act.name === 'crew_wire') { if (this.count(act, dt, .1, 6)) { this.still(dt); this.slide(dt); return true; } this.still(dt); this.slide(dt); if (a.act !== act) return true; if (this.mark !== act) { this.mark = act; S.W.emit('clang', { p: [(this.s[0]+this.e[0])/2, this.s[1], (this.s[2]+this.e[2])/2], force: .3, actor: a }); } if (!act.met && -act.left < m.active) { const x = this.e[0]-this.s[0], z = this.e[2]-this.s[2], l = len(x, z) || 1, px = H.p[0]-this.s[0], pz = H.p[2]-this.s[2], t = (px*x+pz*z)/l, w = Math.abs(px*z-pz*x)/l; if (w < .42 && t > 0 && t < l && H.p[1] < this.s[1]+.05 && H.p[1] > this.s[1]-1.4) { act.met = true; const ox = act.dx, oz = act.dz, v = len(H.v[0], H.v[2]); act.dx = v > .5 ? H.v[0]/v : z/l; act.dz = v > .5 ? H.v[2]/v : -x/l; S.C.contact(a, H, act, m); act.dx = ox; act.dz = oz; } } if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true; }
    if (act.name === 'crew_leap') return this.leap(act, dt); return false;
  }
  signs(L) { const r = this.a.act; if (r?.name === 'crew_wire' && r.left > -.3) { const k = r.left > 0 ? 1-r.left/r.wind : 1, hot = r.left < r.move.swing, s = this.s, e = this.e, sag = hot ? 0 : .12*(1-k); const mx = (s[0]+e[0])/2, mz = (s[2]+e[2])/2; L.line(s[0], s[1], s[2], mx, s[1]-sag, mz, hot ? .035 : .012, hot ? COPPER : DIM, hot ? 2 : .3+.6*k, hot ? 0 : 2); L.line(mx, s[1]-sag, mz, e[0], e[1], e[2], hot ? .035 : .012, hot ? COPPER : DIM, hot ? 2 : .3+.6*k, hot ? 0 : 2); L.lane(this.g(s), Math.atan2(e[0]-s[0], e[2]-s[2]), len(e[0]-s[0], e[2]-s[2]), .42, NO, .3+.6*k, k); } }
  g(p) { H0[0] = p[0]; H0[1] = p[1]-.34; H0[2] = p[2]; return H0; }
  carry(P) { const a = this.a; if (a.dead) return; held(this, P, 'shard', EDGE, a.act?.move ? 1.6 : .15); held(this, P, 'shard', EDGE, a.act?.move ? 1.6 : .15, 'L'); }
}
// one of them, and two that are only light
export class Twice extends Mind {
  born() { this.w = .6; this.swap = 0; }
  met() { this.make(); }
  make() { if (this.n) return; this.n = 1; const S = this.S, a = this.a, k = this.level > 3 ? 2 : 1; for (let i = 0; i < k; i++) { const t = a.yaw+1.6+i*3.14, b = S.W.crews.spawn('shade', [a.p[0]+Math.sin(t)*1.4, a.p[1], a.p[2]+Math.cos(t)*1.4], { yaw: a.yaw, level: this.level, calm: a.mode !== 'fight', group: this.group }); if (b) { b.crew.mate = this; b.voice = a.voice; } } }
  live(dt) { const a = this.a, S = this.S; if (!this.n && this.t > .3 && this.fighting) this.make(); if (this.fade > 0) { this.fade = Math.max(0, this.fade-dt*3); a.faded = this.fade; } if ((this.w -= dt) < 0 && a.grounded) { this.w = a.m.sp > 1 ? .28 : .7; S.W.fx?.splash?.([a.p[0], a.p[1]+.04, a.p[2]], .35); } if (this.swap > 0) this.swap -= dt; }
  // hit: and it was a different one all along
  struckBy() { if (this.swap > 0 || this.a.dead || this.level < 3) return; const l = this.S.list; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c.mate !== this || c.a.dead || c.a.act || c.kind !== 'shade') continue; this.swap = 6; const a = this.a, b = c.a, x = a.p[0], y = a.p[1], z = a.p[2]; a.p[0] = b.p[0]; a.p[1] = b.p[1]; a.p[2] = b.p[2]; b.p[0] = x; b.p[1] = y; b.p[2] = z; this.fade = .9; c.fade = .9; return; } }
  lost() { const l = this.S.list; for (let i = l.length-1; i >= 0; i--) if (l[i]?.mate === this && l[i].kind === 'shade') l[i].pop(); }
  carry(P) { if (!this.a.dead) held(this, P, 'shard', EDGE, this.a.act?.move ? 2 : .2); }
}
const PRETEND = { feint: true };
export class Shade extends Mind {
  options() { return NONE; }
  live(dt) { const a = this.a, S = this.S, m = this.mate; if (!m || m.a.gone || m.a.dead) { this.pop(); return; } this.fade = Math.max(.16+.08*Math.sin(this.t*17), this.fade-dt*3); a.faded = this.fade; if (this.fighting && this.free && this.wait <= 0 && this.far() < 4.2 && this.S.busy() < 2) { a.lastMove = ''; if (S.C.attack(a, 'crew_twicecut', PRETEND)) this.wait = 1.8+S.rand()*1.6; } }
  struck() { this.pop(); return true; }
  pop() { const a = this.a; if (this.gone) return; this.gone = 'light'; const p = [a.p[0], a.p[1]+1, a.p[2]]; this.S.W.fx?.spark?.('light', p, [0, 1, 0], 'choir'); this.S.W.light.flash({ p, color: [.6, .7, 1], r: 5, power: 9, life: .16 }); this.S.drop(this); }
  carry(P) { held(this, P, 'shard', EDGE, this.a.act?.move ? 2 : .2); }
}
// thirsty for light
const DRUNK = [1, .74, .30], ROPE = { p: null };
export class Snuffer extends Mind {
  born() { this.x = 0; this.lamp = null; }                                          // x: how much light it holds
  options(a) { return this.far() < 2.8 ? super.options(a) : NONE; }
  live(dt) {
    const a = this.a, S = this.S, H = S.H; if (this.gesturing(dt)) { if (this.st === 'drink') { const l = this.mark; if (l && l.charge > .02) { const k = Math.min(l.charge, dt*.55); l.charge -= k; this.x = Math.min(6, this.x+k); } if (l) { const w = wrap(Math.atan2(l.p[0]-a.p[0], l.p[2]-a.p[2])-a.yaw); a.yaw += clamp(w, -dt*5, dt*5); } } return; }
    if (this.st === 'drink') { this.set(''); this.mark = null; } if (!this.fighting || !this.free || this.wait > 0) return; const d = this.far();
    if (d > 4.6 && d < 13 && H.lumen > 12 && this.sees() && S.rand() < .6) { if (S.turn(this) && S.C.attack(a, 'crew_snuff')) this.wait = 3.4-this.level*.25; return; }
    let best = null, bd = 13; S.W.city.eachLamp?.(a.p, 13, l => { if (l.charge < .4 || l.kind === 'window') return; const q = len(l.p[0]-a.p[0], l.p[2]-a.p[2]); if (q < bd) { bd = q; best = l; } }); this.wait = 1.6; if (best && d > 4) { this.mark = best; this.set('drink'); this.gesture('crew_drink', 2.2); this.wait = 3; }
  }
  move() { return this.far() < 5 && this.wait > .4 ? this.S.flee(this.a, 4.2) : false; }
  advance(act, dt) { if (act.name !== 'crew_snuff') return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .2, 6)) { this.still(dt); this.slide(dt); return true; } this.still(dt); this.slide(dt); if (a.act !== act) return true; const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (!act.met && -act.left < m.active && d < 13.5 && Math.abs(dx*act.dz-dz*act.dx) < .8 && S.clear(a.p, H.p)) { act.met = true; const hp = H.hp; S.C.contact(a, H, act, m); this.w = .10; } if (this.w > 0 && (this.w -= dt) <= 0 && H.act?.react) { const k = Math.min(H.lumen ?? 0, 22+this.level*2); H.lumen -= k; this.x = Math.min(6, this.x+k*.06); S.W.emit('drunk', { from: a, amount: k }); } if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true; }
  parried(H) { const k = Math.min(1.2, this.x); this.x -= k; H.gain?.(14+k*8); this.open = 2; return false; }      // it goes the other way
  // everything it drank comes back at once
  lost() { const S = this.S, a = this.a, H = S.H; if (this.x < .15) return; const p = [a.p[0], a.p[1]+1.1, a.p[2]], k = this.x; this.x = 0; S.W.fx?.burst?.(p, 3.5); S.W.light.flash({ p, color: DRUNK, r: 16, power: 26+k*8, life: .7 }); if (len(H.p[0]-a.p[0], H.p[2]-a.p[2]) < 9) H.gain?.(10+k*9); let left = k; S.W.city.eachLamp?.(a.p, 22, l => { if (left > 0 && l.charge < .9) { const q = Math.min(1-l.charge, left); l.charge += q; left -= q; } }); for (let i = 0; i < S.list.length; i++) { const b = S.list[i].a; if (b !== a && !b.dead && len(b.p[0]-a.p[0], b.p[2]-a.p[2]) < 7) { b.blind = 2.2; if (!b.act?.react) { S.C.cancel(b); S.C.react(b, 'dazzled', 1.8); } } } }
  signs(L) { const a = this.a, r = a.act; this.joint('chest', H0); L.dot(H0[0], H0[1], H0[2], .5+this.x*.14, DRUNK, .25+this.x*.22); if (this.st === 'drink' && this.mark) { const p = this.mark.p; L.line(p[0], p[1], p[2], H0[0], H0[1], H0[2], .04, DRUNK, .8, 1.4); } if (r?.name === 'crew_snuff' && r.left > -.1) { const p = this.S.H.p, k = r.left > 0 ? 1-r.left/r.wind : 1; L.lane(a.p, Math.atan2(r.dx, r.dz), 13, .35, YES, .3+.5*k, k); if (r.left < .2) L.line(H0[0], H0[1], H0[2], H0[0]+r.dx*this.far(), p[1]+1.1, H0[2]+r.dz*this.far(), .05, DRUNK, 2); } }
}
