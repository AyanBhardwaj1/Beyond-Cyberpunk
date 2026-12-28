// Freelancers: clever people who sell what they build to whoever asks, and tonight somebody asked for you.
import { Mind, idle, pose, clamp, wrap, len, YES, NO, NONE } from './base.js';
const C0 = [0, 0, 0], X0 = [0, 0, 0], AMBER = [6, 3.2, .7], BLUE = [1.2, 5, 7], FULL = 8, STEP = [1, 1, 1, 2, 2];
export class Hive extends Mind {
  born() { this.n = FULL; this.x = 0; this.guard = 0; }                             // n: motes that still circle him, x: how far the next one is printed
  options() { return NONE; }
  // while they circle him, one of them is always in the way. Hit with rhythm and two of them break, hit wildly they only dance aside
  struck(from, o, dx, dz) { if (this.n <= 0 || from !== this.S.H || !o.damage || o.over || o.effect === 'pin' || this.open > 0) return undefined; const S = this.S, a = this.a, k = idle(o) ? 0 : Math.min(this.n, 2); if (!k) this.where(this.n-1, X0); for (let i = 0; i < k; i++) { this.n--; this.where(this.n, X0); S.W.fx?.spark?.('parry', X0, [-dx, .5, -dz], 'choir'); } a.hp = Math.max(1, a.hp-o.damage*(o.beat ? .3 : .08)); from.v[0] -= dx*2.4; from.v[2] -= dz*2.4; if (!S.W.freeze) S.W.freeze = .03; S.W.emit('clang', { p: [X0[0], X0[1], X0[2]], force: .3, actor: a }); S.W.ai.brain.spot(a); return false; }
  // whatever flies at him meets a mote first: one for a bolt, three for the big shot, one for every second touch of a beam. A dart is small enough to pass between them, he is not
  tooled(from, o, dx, dz) { if (this.n <= 0 || this.open > 0 || o.by === 'dart') return undefined; if (o.by === 'beam' && this.row()%2) return false; for (let i = o.by === 'charge' ? Math.min(3, this.n) : 1; i > 0; i--) { this.n--; this.where(this.n, X0); this.S.W.fx?.spark?.('parry', X0, [-dx, .5, -dz], 'choir'); } this.S.W.emit('clang', { p: [X0[0], X0[1], X0[2]], force: .3, actor: this.a }); this.S.W.ai.brain.spot(this.a); return false; }
  live(dt) {
    const a = this.a, S = this.S, H = S.H; if (this.gesturing(dt, 5)) { if (this.st === 'send' && a.act && a.act.phase >= .9) { this.set('sent'); this.send(); } if (this.st === 'print') { if (this.n >= FULL || (a.act && a.act.t > 7)) { if (a.act) this.end(); this.set(''); this.wait = .8; } else if ((this.x += dt/.72) > 1) { this.x = 0; this.n++; S.W.emit('crew_print', { p: a.p }); } } return; }
    if (this.st === 'print') { this.set(this.n > 2 ? '' : 'again'); this.wait = 1.2; } if (!this.fighting || !this.free) return; const d = this.far();
    if (this.n === 0 && a.hp < a.maxHp*.42 && S.rand() < dt*.8) { this.yield('hands', ['No drones, no fee. I stop here.', 'Keep it. Keep all of it. Mind the propellers.']); return; }
    if (this.n <= 0 && d > 4.5 && this.wait <= 0) { this.set('print'); this.x = 0; S.say(a, ['Printing. Printing. Do not rush me.', 'One minute. Less. Give me less than a minute.'], 2); if (this.gesture('crew_print', 9)) a.act.loop = true; return; }
    if (this.n > 0 && this.wait <= 0 && this.sees() && d < 24 && S.turn(this)) { this.set('send'); this.guard = Math.min(this.n, STEP[this.level-1]); this.gesture('crew_mote', d < 3 ? .5 : .9); this.wait = (d < 3 ? 1.7 : 2.4)-this.level*.22; }
  }
  // no fists: the motes answer. Whoever stands there hitting them gets two at once, close, seen coming
  comeback() { const S = this.S; if (this.n > 0 && this.fighting && this.far() < 4.5 && S.busy() < S.most(this.level)) { this.guard = Math.min(this.n, 2); this.send(.8); S.took(); this.wait = Math.max(this.wait, .9); } else this.wait = 0; return true; }
  send(t = 1.05) { const S = this.S, secs = S.beats(t); for (let i = 0; i < this.guard; i++) { this.where(this.n-1, X0); if (S.shots.fire(this.a, 'crew_mote', { form: 'mote', p: X0, secs: secs+i*60/S.C.beat().bpm, keep: .42, arc: .35, home: .22, light: i ? BLUE : BLUE, back: 'owner', scale: 1.1 })) this.n--; } }
  move() { if (this.far() < 5.5) return this.S.flee(this.a, this.n > 0 ? 3.6 : 4.6); return false; }
  burst(e) { const a = this.a; if (!e?.p || len(e.p[0]-a.p[0], e.p[2]-a.p[2]) > (e.r ?? 5)+1.4) return; const k = Math.min(this.n, 5); for (let i = 0; i < k; i++) { this.where(i, X0); this.S.W.fx?.spark?.('light', [X0[0], X0[1], X0[2]], [0, 1, 0], 'choir'); } this.n -= k; }
  where(i, o) { const a = this.a, T = this.T.t, t = T*.9+i*2.4, r = .95+.28*Math.sin(i*1.7+T*.5), k = a.mode === 'fight' ? 1 : .8; o[0] = a.p[0]+Math.sin(t)*r*k; o[1] = a.p[1]+1.55+.42*Math.sin(i*2.1)+.07*Math.sin(T*2.3+i); o[2] = a.p[2]+Math.cos(t)*r*k; return o; }
  carry(P) { const a = this.a; if (!a.dead) for (let i = 0; i < this.n; i++) this.mote(P, i); if (a.body) this.pack(P); }
  mote(P, i) { const N = P.N, t = this.T.t; this.where(i, X0); N[0] = X0[0]; N[1] = X0[1]; N[2] = X0[2]; N[3] = t*.9+i*2.4+1.4; N[4] = .12; N[5] = .1*Math.sin(t*3+i); N[6] = 1; N[7] = .8+.5*Math.sin(t*4+i); P.set('mote', AMBER); }
  pack(P) { const N = P.N; this.joint('chest', C0); this.axis('chest', 2, X0); N[0] = C0[0]-X0[0]*.20; N[1] = C0[1]+.02-X0[1]*.2; N[2] = C0[2]-X0[2]*.20; N[3] = Math.atan2(X0[0], X0[2]); N[4] = Math.asin(clamp(-X0[1], -1, 1)); N[5] = 0; N[6] = .92; N[7] = this.st === 'print' ? 2+2*Math.abs(Math.sin(this.T.t*9)) : 1.1; P.set('hivepack', AMBER); }
}
// plates on the floor that talk to each other
const ARC = [.30, .75, 1], VOLT = [1, 3.6, 7], G0 = [0, 0, 0], H0 = [0, 0, 0], REACH = 7.5;
export class Fuse extends Mind {
  born() { this.wide = true; this.plates = Array.from({ length: 5 }, () => ({ on: false, p: [0, 0, 0], a: [0, 0, 0], t: 0, dead: 0 })); }
  get most() { return Math.min(5, 2+(this.level >> 1)+(this.level > 4 ? 1 : 0)); }
  options(a) { return this.far() < 2.9 ? super.options(a) : NONE; }
  live(dt) {
    const a = this.a, S = this.S, H = S.H; let n = 0; for (const q of this.plates) { if (!q.on) continue; n++; q.t += dt; if (q.dead > 0 && (q.dead -= dt) <= 0) { q.on = false; continue; }
      // kicked away by a blow, a dash through it is not enough
      if (!q.dead && q.t > .6 && H.act?.move && !H.act.react && H.grounded && len(H.p[0]-q.p[0], H.p[2]-q.p[2]) < 1.15 && H.act.move.damage && Math.abs(H.p[1]-q.p[1]) < .6) { q.dead = .5; S.W.emit('clang', { p: [q.p[0], q.p[1]+.1, q.p[2]], force: .5, actor: a }); S.W.fx?.spark?.('scrape', [q.p[0], q.p[1]+.1, q.p[2]], [0, 1, 0], 'choir'); } }
    if (this.gesturing(dt, 8)) { if (this.st === 'plate' && a.act && a.act.phase >= .9) { this.set(''); this.lay(); } return; } if (this.st === 'plate') this.set(''); if (!this.fighting || !this.free || this.wait > 0) return; const d = this.far();
    if (a.hp < a.maxHp*.3 && n === 0 && S.rand() < dt*2) { this.yield('hands', ['I am unplugged. Completely. Look.', 'Fine. Mind the plates, some of them hold a grudge.']); return; }
    if (n >= 2 && this.t > this.w && S.H.grounded && this.near() && S.turn(this)) { if (S.begin(a, 'crew_plate')) { this.wait = 1.6; this.w = this.t+3.2-this.level*.25; return; } }
    if (n < this.most && d < 14 && this.sees()) { this.set('plate'); this.gesture('crew_lob', 1.5); this.wait = 1.5-this.level*.1; } else this.wait = .5;
  }
  near() { const p = this.S.H.p; for (const q of this.plates) if (q.on && !q.dead && len(q.p[0]-p[0], q.p[2]-p[2]) < 6) return true; return false; }
  lay() { const S = this.S, a = this.a, H = S.H; let q = null; for (const x of this.plates) if (!x.on) { q = x; break; } if (!q) return; const t = S.rand()*6.28, r = 1.4+S.rand()*2.4; G0[0] = H.p[0]+H.v[0]*.5+Math.sin(t)*r; G0[1] = H.p[1]+.5; G0[2] = H.p[2]+H.v[2]*.5+Math.cos(t)*r; if (S.W.ai.nav.node(G0, 1, 1.4) < 0 || !S.ground(G0, q.p)) return; this.joint('handR', q.a, .08); q.on = true; q.t = 0; q.dead = 0; this.n++; }
  linked(x, y) { return x.on && y.on && !x.dead && !y.dead && x.t > .5 && y.t > .5 && len(x.p[0]-y.p[0], x.p[2]-y.p[2]) < REACH; }
  // how far a point is from the nearest plate or arc
  how(p) { let b = 99; const l = this.plates; for (let i = 0; i < 5; i++) { const x = l[i]; if (!x.on || x.dead || x.t < .5 || Math.abs(p[1]-x.p[1]) > .7) continue; b = Math.min(b, len(p[0]-x.p[0], p[2]-x.p[2])-.85); for (let j = i+1; j < 5; j++) { const y = l[j]; if (!this.linked(x, y)) continue; const dx = y.p[0]-x.p[0], dz = y.p[2]-x.p[2], L = len(dx, dz) || 1, t = clamp(((p[0]-x.p[0])*dx+(p[2]-x.p[2])*dz)/(L*L)); b = Math.min(b, len(p[0]-x.p[0]-dx*t, p[2]-x.p[2]-dz*t)); } } return b; }
  advance(act, dt) { if (act.name !== 'crew_plate') return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .1, 7)) { this.still(dt); this.slide(dt); return true; } this.still(dt); this.slide(dt); if (a.act !== act) return true; if (this.mark !== act) { this.mark = act; for (const b of S.W.actors) { if (b === H || b.dead || b.team !== 'choir' || b.act?.react || b.foe) continue; if (this.how(b.p) < .5) S.C.strike(H, b, { move: 'arc', damage: 14, push: 2, lift: 2, stun: 1.6, kind: 'heavy', effect: 'down', quiet: true }, 0, 1); } for (const q of this.plates) if (q.on && !q.dead) S.W.light.flash({ p: [q.p[0], q.p[1]+.3, q.p[2]], color: ARC, r: 6, power: 14, life: .2 }); }
    if (!act.met && -act.left < m.active && H.grounded && this.how(H.p) < .55) { act.met = true; S.C.contact(a, H, act, m); } if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true; }
  burst(e) { if (e?.p) for (const q of this.plates) if (q.on && !q.dead && len(q.p[0]-e.p[0], q.p[2]-e.p[2]) < (e.r ?? 5)+.5) q.dead = .4; }
  signs(L) { const r = this.a.act, l = this.plates, go = r?.name === 'crew_plate', f = go ? 1-Math.max(0, r.left)/r.wind : 0, hot = go && r.left < 0 && r.left > -.5; for (let i = 0; i < 5; i++) { const x = l[i]; if (!x.on || x.dead || x.t < .5) continue; if (go) L.ring(x.p, 1.0, NO, .9, f); else L.dot(x.p[0], x.p[1]+.12, x.p[2], .4, ARC, .5); for (let j = i+1; j < 5; j++) { const y = l[j]; if (!this.linked(x, y)) continue; if (go) L.lane(x.p, Math.atan2(y.p[0]-x.p[0], y.p[2]-x.p[2]), len(y.p[0]-x.p[0], y.p[2]-x.p[2]), .5, NO, .8, f); const w = hot ? .09 : .012, k = hot ? 3 : .35+.5*f, m = Math.sin(this.t*47+i)*(hot ? .22 : .05), mx = (x.p[0]+y.p[0])/2+m, mz = (x.p[2]+y.p[2])/2-m; L.line(x.p[0], x.p[1]+.12, x.p[2], mx, x.p[1]+.2+m*.6, mz, w, ARC, k); L.line(mx, x.p[1]+.2+m*.6, mz, y.p[0], y.p[1]+.12, y.p[2], w, ARC, k); } } }
  carry(P) { for (const q of this.plates) { if (!q.on) continue; const k = Math.min(1, q.t/.5), y = q.p[1]+.02+Math.sin(k*Math.PI)*1.6*(k < 1 ? 1 : 0)+(q.dead ? (.5-q.dead)*3 : 0); P.at('plate', q.a[0]+(q.p[0]-q.a[0])*k, q.a[1]+(y-q.a[1])*k, q.a[2]+(q.p[2]-q.a[2])*k, q.t*(k < 1 ? 14 : 0), q.dead ? 2 : 0, 0, 1, VOLT, q.dead ? 0 : .9); } }
  lost() { for (const q of this.plates) q.dead = q.on ? .1+this.S.rand()*.6 : 0; } leave() { for (const q of this.plates) q.on = false; }
  after(dt) { for (const q of this.plates) if (q.on && q.dead > 0 && (q.dead -= dt) <= 0) q.on = false; super.after(dt); }
}
// where he stands, light does not answer
const HUSH = [.75, 1, .20], SICK = [4, 6, .8];
export class Jammer extends Mind {
  born() { this.x = 0; }
  options(a) { return this.far() < 2.7 ? super.options(a) : NONE; }
  get r() { return 5.5+this.level*.5; }
  live(dt) { const a = this.a, S = this.S, on = this.fighting && !(a.stun > 0) && !a.act?.react && this.shown <= 0; this.x += ((on ? 1 : 0)-this.x)*Math.min(1, dt*(on ? 1.6 : 9)); if (this.x > .6 && this.far() < this.r) S.jam(); if (this.fighting && this.free && (a.hp < a.maxHp*.35 || this.group && this.group.left < 2 && a.hp < a.maxHp*.7) && S.rand() < dt*.5) this.yield('hands', ['Off. It is off. You can have your light back.', 'I never touch anybody. I only make it quiet.']); }
  // he follows, so that the circle stays where it is not wanted
  move() { const d = this.far(); if (d < 3.4) return this.S.flee(this.a, 3); if (d > this.r*.8 && d < 16 && this.sees()) { const a = this.a, y = this.toHero(); if (this.S.W.ai.nav.node(ahead(a, y), 0, 1.2) < 0) return false; this.S.W.ai.walk.drive(a, Math.sin(y)*2.6, Math.cos(y)*2.6); a.m.face = y; return true; } return false; }
  signs(L) { if (this.x < .05) return; const p = this.a.p; L.ring(p, this.r*this.x, HUSH, .55*this.x, .05+.05*Math.sin(this.t*5)); L.ring(p, this.r*this.x*((this.t*.6)%1), HUSH, .25*this.x*(1-(this.t*.6)%1), 0); }
  carry(P) { const a = this.a; if (!a.body) return; this.axis('chest', 2, X0); this.joint('chest', C0); P.at('mast', C0[0]-X0[0]*.18, C0[1]+.02, C0[2]-X0[2]*.18, Math.atan2(X0[0], X0[2]), Math.asin(clamp(-X0[1], -1, 1)), 0, 1, SICK, .3+this.x*(1.4+Math.sin(this.t*21)*.6)); }
}
const AH = [0, 0, 0], ahead = (a, y) => { AH[0] = a.p[0]+Math.sin(y)*1.6; AH[1] = a.p[1]; AH[2] = a.p[2]+Math.cos(y)*1.6; return AH; };
// two fans and a head for heights
const WIND = [.75, .95, 1], JET = { len: 1.3, r: .20, wide: 1, color: [.35, .7, 1] }, DN = [0, -1, 0], CHARGE = [1, .30, .22];
export class Downdraft extends Mind {
  born() { this.air = false; this.y = 0; this.n = 0; this.w = 1; }
  options() { return NONE; }
  // in the air combat leaves him to me: an act of his own that is no blow
  fly() { const a = this.a; a.act = pose('hover', 'crew_hover', 1); this.S.C.pose.start(a, a.act, .3); a.state = 'air'; a.grounded = false; }
  live(dt) {
    const a = this.a, S = this.S, H = S.H, r = a.act; if (this.air && r?.react) { this.air = false; this.open = 2.5; this.wait = 3; }
    if (!this.air) { if (this.fighting && this.free && this.wait <= 0) { this.air = true; this.fly(); S.say(a, ['Up we go.', 'You cannot hit what you cannot reach.']); this.wait = 1.6; } return; }
    if (!this.fighting && a.mode !== 'fight') { this.land(); return; } if (a.hp < a.maxHp*.25 && S.rand() < dt*.4) { this.land(); this.yield('hands', ['Rotor is gone. I am down, I am down.', 'Gravity. Every time.']); return; }
    if (r?.name === 'hover') { r.phase = (r.phase+dt*.55)%1; this.drift(dt, 1); const d = this.far(); if (this.wait <= 0 && this.sees() && S.H.hp > 0) { if (d < 3.2 && S.H.grounded && this.n > 1 && S.turn(this)) { this.n = 0; if (S.begin(a, 'crew_gust')) this.wait = 2.4; } else if (d < 9 && S.turn(this)) { this.n++; if (S.begin(a, 'crew_drop')) { this.wait = 2.6-this.level*.22; S.ground([H.p[0]+H.v[0]*.5, H.p[1]+.5, H.p[2]+H.v[2]*.5], this.goal); } } } }
    else if (!r) this.fly();
  }
  // over him and a little behind the camera's comfort, four metres up, never into a wall
  drift(dt, k) { const a = this.a, S = this.S, H = S.H, t = this.t*.45*this.side, R = 3.6; const x = H.p[0]+Math.sin(t)*R-a.p[0], z = H.p[2]+Math.cos(t)*R-a.p[2], l = len(x, z) || 1, v = Math.min(6.5, l*1.6)*k, f = Math.min(1, dt*3); a.v[0] += (x/l*v-a.v[0])*f; a.v[2] += (z/l*v-a.v[2])*f; if ((this.w -= dt) < 0) { this.w = .2; const g = S.solid.ground(a.p[0], a.p[1]+.5, a.p[2], 30); this.y = Math.max(g ? g.p[1] : H.p[1], H.p[1]-1)+3.6+.3*this.level*.5; } a.v[1] += ((this.y+.25*Math.sin(this.t*1.9)-a.p[1])*3-a.v[1])*Math.min(1, dt*4); for (let i = 0; i < 3; i++) a.p[i] += a.v[i]*dt; S.solid.push(a.p, a.r+.1, a.h); a.grounded = false; const w = wrap(this.toHero()-a.yaw); a.yaw += clamp(w, -dt*3.4, dt*3.4); this.side_(dt); }
  side_() { const S = this.S, a = this.a; for (let i = -1; i < 2; i += 2) { const c = Math.cos(a.yaw)*.42*i, s = -Math.sin(a.yaw)*.42*i; H0[0] = a.p[0]+c-Math.sin(a.yaw)*.2; H0[1] = a.p[1]+1.02; H0[2] = a.p[2]+s-Math.cos(a.yaw)*.2; S.W.fx?.jet?.(H0, DN, .55, JET); } G0[0] = a.p[0]; G0[1] = this.y-3.6; G0[2] = a.p[2]; if ((S.W.frame&3) === 0) S.W.fx?.downwash?.(G0, .5); }
  land() { if (!this.air) return; this.air = false; const a = this.a; a.act = null; this.S.C.throwBody(a, 1, 0, Math.sin(a.yaw), Math.cos(a.yaw)); this.open = 2; this.wait = 3.5; }
  roped() { if (this.air) { this.land(); this.open = 4; this.wait = 5; this.S.say(this.a, ['Let go! Let go of the frame!'], 2); } }
  struck(from, o) { if (this.open > 0) this.S.boost(o, 1.3); return undefined; }
  advance(act, dt) {
    const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .3, 4)) { if (act.name === 'crew_drop') { this.drift(dt, .35); if (act.left > .75) { G0[0] = H.p[0]+H.v[0]*.45; G0[1] = H.p[1]+.5; G0[2] = H.p[2]+H.v[2]*.45; S.ground(G0, this.goal); } } else { this.drift(dt, .15); } return true; }
    this.drift(dt, .2); const s = -act.left; if (act.name === 'crew_drop') { if (this.mark !== act) { this.mark = act; const p = [this.goal[0], this.goal[1]+.4, this.goal[2]]; S.W.fx?.burst?.(p, 2.0); S.W.light.flash({ p, color: [1, .6, .3], r: 8, power: 20, life: .2 }); S.W.emit('clang', { p, force: 1, actor: a }); H.shake?.(.2, [0, -1, 0]); if (len(H.p[0]-p[0], H.p[2]-p[2]) < m.reach && Math.abs(H.p[1]-p[1]) < 1.6) { act.met = true; const dx = H.p[0]-p[0], dz = H.p[2]-p[2], d = len(dx, dz) || 1; act.dx = dx/d; act.dz = dz/d; S.C.contact(a, H, act, m); } for (const c of S.list) { const b = c.a; if (b === a || b.dead) continue; const dx = b.p[0]-p[0], dz = b.p[2]-p[2], d = len(dx, dz) || 1; if (d < 2.3 && Math.abs(b.p[1]-p[1]) < 1.6) S.C.strike(H, b, { move: 'charge', damage: 15, push: 6, lift: 3, stun: 1, kind: 'heavy', effect: 'down', quiet: true }, dx/d, dz/d); } } }
    else if (s < m.active) { const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (!act.met && d < m.reach && H.p[1] < a.p[1]+1 && (dx*act.dx+dz*act.dz)/d > Math.cos(m.arc)) { act.met = true; S.C.contact(a, H, act, m); } }
    if (a.act === act && s > m.active+m.recover) { a.act = null; this.fly(); } return true;
  }
  // his own charge, hit back up: a burst under him does it too
  burst(e) { const a = this.a; if (this.air && e?.p && len(e.p[0]-a.p[0], e.p[2]-a.p[2]) < 3.5) { this.land(); this.open = 3; } }
  signs(L) { const a = this.a, r = a.act; if (r?.name === 'crew_drop' && r.left > 0) { const f = 1-r.left/r.wind; L.ring(this.goal, r.move.reach, CHARGE, Math.min(1, r.t*4), f); L.line(a.p[0], a.p[1]+.9, a.p[2], this.goal[0], this.goal[1]+.1, this.goal[2], .012, CHARGE, .4, 1.5); } else if (r?.name === 'crew_gust' && r.left > -.35) { G0[0] = a.p[0]; G0[1] = this.y-3.6; G0[2] = a.p[2]; L.fan(G0, Math.atan2(r.dx, r.dz), r.move.reach, r.move.arc, NO, Math.min(1, r.t*4), 1-Math.max(0, r.left)/r.wind); } }
  carry(P) { const a = this.a; if (!a.body) return; this.axis('chest', 2, X0); this.axis('chest', 0, G0); this.joint('chest', C0); const y = Math.atan2(X0[0], X0[2]), p = Math.asin(clamp(-X0[1], -1, 1)); P.at('fanpack', C0[0]-X0[0]*.22, C0[1]-.02-X0[1]*.2, C0[2]-X0[2]*.22, y, p, 0, 1, VOLT, this.air ? 1.8 : .4); const r = a.act; if (r?.name === 'crew_drop' && r.left > 0) { const f = 1-r.left/r.wind, k = clamp((f-.45)/.55), h = a.p[1]+.9; P.at('charge', a.p[0]+(this.goal[0]-a.p[0])*k, h+(this.goal[1]+.1-h)*k*k, a.p[2]+(this.goal[2]-a.p[2])*k, this.t*3, k*2, 0, 1, HOTC, 1+4*f); } }
}
const HOTC = [6, 1.4, .6];
// magnets
const FIELD = [.62, .40, 1], IRON = [2.2, 1.2, 5];
export class Ferro extends Mind {
  born() { this.n = 3; }                                                            // pieces of scrap that circle him
  options() { return NONE; }
  live(dt) {
    const a = this.a, S = this.S; if (this.gesturing(dt, 7)) { if (this.st === 'scrap' && a.act && a.act.phase >= .9) { this.set(''); this.piece(this.n-1, X0); if (S.shots.fire(a, 'crew_scrap', { form: 'scrap', p: X0, secs: S.beats(.95), arc: .5, home: .3, light: YES, back: 'owner', spin: 7 })) this.n--; } return; }
    if (this.st === 'scrap') this.set(''); if ((this.w += dt) > 4.5 && this.n < 3) { this.w = 0; this.n++; } if (!this.fighting || !this.free || this.wait > 0 || !this.sees()) return; const d = this.far(); if (Math.abs(a.p[1]-S.H.p[1]) > 2) return;
    if (d < 3.8) { if (S.turn(this) && S.C.attack(a, 'crew_repel')) this.wait = 1.9; } else if (d < 10.5 && S.rand() < .55) { if (S.turn(this) && S.C.attack(a, 'crew_haul')) this.wait = 1.1; } else if (this.n > 0 && d < 18 && S.turn(this)) { this.set('scrap'); this.gesture('crew_mote', S.beats(.7)*1.5); this.wait = 2.6-this.level*.2; }
  }
  advance(act, dt) {
    if (!act.move.own) return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .2, 5)) { this.still(dt); this.slide(dt); return true; } this.still(dt); this.slide(dt); if (a.act !== act) return true; const s = -act.left, dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1, inside = (dx*act.dx+dz*act.dz)/d > Math.cos(m.arc);
    if (act.name === 'crew_haul') { act.met = true; if (s < m.active && inside && d < m.reach+1 && d > 1.7 && H.state !== 'dash' && !(H.act?.react) && S.clear(a.p, H.p)) { const v = 8.5*dt; H.p[0] -= dx/d*v; H.p[2] -= dz/d*v; S.solid.push(H.p, H.r ?? .34, H.h ?? 1.8); H.v[0] -= dx/d*18*dt; H.v[2] -= dz/d*18*dt; } if (s > m.active && a.act === act && d < 4 && S.C.beat) { this.end(); a.lastMove = ''; if (S.C.attack(a, 'crew_repel')) S.took(); return true; } }
    else if (!act.met && s < m.active && d < m.reach && inside && Math.abs(H.p[1]-a.p[1]) < 1.6) { act.met = true; S.C.contact(a, H, act, m); }
    if (a.act === act && s > m.active+m.recover) this.end(); return true;
  }
  piece(i, o) { const a = this.a, t = this.t*1.5+i*2.094; o[0] = a.p[0]+Math.sin(t)*.85; o[1] = a.p[1]+1.25+.18*Math.sin(this.t*2+i*2); o[2] = a.p[2]+Math.cos(t)*.85; return o; }
  signs(L) { const a = this.a, r = a.act; if (r?.name === 'crew_haul' && r.left > -r.move.active) { L.fan(a.p, Math.atan2(r.dx, r.dz), r.move.reach, r.move.arc, r.left > 0 ? FIELD : NO, Math.min(1, r.t*4), r.left > 0 ? 1-r.left/r.wind : (this.t*2)%1); } else if (r?.name === 'crew_repel' && r.left > -.15) L.fan(a.p, Math.atan2(r.dx, r.dz), r.move.reach, r.move.arc, NO, Math.min(1, r.t*4), 1-Math.max(0, r.left)/r.wind); if (this.fighting) { this.joint('handL', C0, .08); L.dot(C0[0], C0[1], C0[2], .28, FIELD, .8); this.joint('handR', C0, .08); L.dot(C0[0], C0[1], C0[2], .28, FIELD, .8); } }
  carry(P) { const a = this.a; if (a.dead) return; for (let i = 0; i < this.n; i++) { this.piece(i, X0); P.at('scrap', X0[0], X0[1], X0[2], this.t*2+i, this.t*1.3+i, i, 1, IRON, .5); } }
}
