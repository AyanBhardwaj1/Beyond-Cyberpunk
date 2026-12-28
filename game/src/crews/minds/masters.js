// The Nine Stairs: a school of nine floors with one teacher on each. They came down to see whether the stories about you are true.
import { Mind, between, clamp, len, YES, NO, PERFECT, NONE, idle } from './base.js';
const H0 = [0, 0, 0], PALM = [1, .95, .82];
export class Answer extends Mind {
  options(a) { return this.open > 0 ? NONE : super.options(a); }
  get ready() { return this.open <= 0 && this.guard > .5 && !(this.a.stun > 0) && this.fighting; }
  live(dt) {
    const a = this.a, r = a.act; const up = this.open <= 0 && !r && this.fighting ? 1 : 0; this.guard += (up-this.guard)*Math.min(1, dt*(up ? 5 : 14)); this.hold = this.open > 0 ? '' : S0(this) ? 'hold_palmlow' : 'hold_palmhigh'; if (this.open <= 0) this.hits = 0;
    if (a.hp < a.maxHp*.16 && !r && a.grounded) this.yield('bow', ['Enough. That was an answer.', 'I came to ask whether you listen. You do.', 'Nine stairs, and you were standing at the bottom of all of them.']);
  }
  struck(from, o, dx, dz) {
    const S = this.S, a = this.a; if (!this.ready || o.kind !== 'light' && !idle(o) || !this.front(dx, dz, .1) || from !== S.H) { if (this.open > 0 && ++this.n > 5) { this.n = 0; this.open = 0; } return undefined; }
    // turned aside, and back it comes
    this.joint('handL', H0, .08); S.W.fx?.spark?.('parry', H0, [-dx, .2, -dz], 'choir'); S.W.emit('clang', { p: [H0[0], H0[1], H0[2]], force: .2, actor: a }); from.v[0] -= dx*2; from.v[2] -= dz*2; a.v[0] = dx*.6; a.v[2] = dz*.6; a.lastMove = ''; if (S.C.attack(a, 'crew_answer')) { this.swings++; S.took(); if (this.level > 3 && S.rand() < .5) this.told = true; } return false;
  }
  // bolts are questions as well: two are turned aside with the palm, the third one comes back, slow enough to be answered. The big shot is taken with both hands, and then there is none left. Nobody argues with a beam: a step aside
  tooled(from, o, dx, dz) {
    const S = this.S, a = this.a; if (o.by === 'beam') { if (!this.nimble || !this.slip(dx, dz)) return undefined; return false; } if (!this.ready || a.act?.move || !this.front(dx, dz, .1)) return undefined;
    if (o.by === 'charge') { a.hp = Math.max(1, a.hp-(o.damage ?? 0)*.5); a.v[0] = dx*5; a.v[2] = dz*5; this.open = 1.6; this.guard = 0; this.n = 0; S.C.stagger(a, .7, dx, dz, 'mid', .7); this.ping(dx, dz, 1.2, .6); return true; }
    this.ping(dx, dz, 1.35, .2); if (o.by === 'dart' || this.row()%3 || from !== S.H || S.busy() >= S.most(this.level)) return false; this.joint('handL', H0, .1); if (S.shots.fire(a, 'crew_mote', { form: '', p: H0, secs: S.beats(.95), home: .25, light: PALM, back: 'owner', scale: 1.5, keep: .3 })) { S.took(); S.say(a, ['Yours, I think.', 'You dropped this.']); } return false;
  }
  parried(H, m, perfect) { this.open = perfect ? 3.4 : 2.4; this.guard = 0; this.n = 0; this.S.say(this.a, ['Yes. Like that.', 'There you are.', 'Good. Now speak.']); return false; }
  signs(L) { if (this.guard < .1 || this.a.act) return; this.joint('handL', H0, .09); L.dot(H0[0], H0[1], H0[2], .34, PALM, .8*this.guard); }
}
const S0 = c => c.S.H.act?.name === 'crouch' || c.S.H.crouch > .5;
// two hundred and thirty who have never been moved by anybody
export class Anchor extends Mind {
  born() { this.guard = 3; this.lock = false; }                                     // guard: balance. Every blow of his that finds nothing costs one
  options(a) { return this.open > 0 ? NONE : super.options(a); }
  live(dt) {
    const a = this.a, r = a.act, S = this.S; if (r?.move && r.missed && this.mark !== r && (r.name === 'crew_embrace' || r.name === 'crew_stamp')) { this.mark = r; if (len(a.p[0]-S.H.p[0], a.p[2]-S.H.p[2]) < 7 && !r.met) this.lose(1); } else if (this.guard < 3 && this.open <= 0 && this.stT > 6) { this.guard++; this.stT = 0; }
    if (this.st === 'fall' && (!r || r.left < -.2)) { this.set('down'); this.open = 3.6; this.guard = 3; a.act = null; a.v[0] = a.v[2] = 0; a.stun = 3.2; S.C.react(a, 'dazzled', 3.2, 0, 0); S.say(a, ['The floor moved.', 'So that is where it is. The edge of me.'], 2); }
    if (a.hp < a.maxHp*.14 && !a.act && a.grounded) this.yield('bow', ['I have stood here for nineteen years. Thank you.', 'You did not push. You waited. That is the harder one.']);
  }
  lose(n) { if (this.open > 0) return; this.guard -= n; this.stT = 0; this.S.W.emit('balance', { actor: this.a, left: this.guard }); if (this.guard <= 0) this.set('fall'); }
  struck(from, o, dx, dz) {
    const S = this.S, a = this.a; if (this.open > 0) { S.boost(o, 1.6); return undefined; } const e = o.effect ?? 'stagger'; if (e === 'stagger' || this.lock) return undefined;
    this.lock = true; const n = a.act; S.C.strike(from, a, { ...o, effect: 'stagger', kind: o.kind, lift: 0, push: 1 }, dx, dz); this.lock = false; if (o.kind === 'burst') this.lose(1); return true;      // he takes the blow and stays where he is
  }
  parried(H, m, perfect) { this.lose(perfect ? 2 : 1); return false; }
  signs(L) { const a = this.a, r = a.act; if (r?.name === 'crew_embrace' && r.left > 0) L.fan(a.p, a.yaw, 3.4, .55, NO, Math.min(1, r.t*4), 1-r.left/r.wind); else if (r?.name === 'crew_stamp' && r.left > -.05) L.ring(a.p, 5.2, NO, Math.min(1, r.t*4), 1-Math.max(0, r.left)/r.wind); if (this.fighting && this.open <= 0) for (let i = 0; i < this.guard; i++) { const t = a.yaw+3.14+(i-1)*.4; L.dot(a.p[0]+Math.sin(t)*.7, a.p[1]+.12, a.p[2]+Math.cos(t)*.7, .22, PALM, .55); } }
}
// four steps: high, low, high, and the one that opens the dancer
const H_ = 'crew_reelhigh', L_ = 'crew_reellow', E_ = 'crew_reelend', DANCE = [[H_, H_, E_], [H_, L_, H_, E_], [H_, H_, L_, E_], [L_, H_, L_, E_], [H_, L_, L_, E_]], FIRST = o => o.name === H_;
export class Reel extends Mind {
  options(a) { const l = super.options(a); return l === NONE || this.open > 0 ? NONE : this.S.sub('reel', 'first', FIRST); }
  began(r) { if (this.n <= 0 || !this.chain) { this.guard = Math.floor(this.S.rand()*Math.min(DANCE.length, 1+this.level)); this.n = 1; } this.chain = false; this.mark = r; if (r.name === E_) this.told = false; r.mirror = !!(this.n&1); }
  live(dt) {
    const a = this.a, S = this.S, r = a.act; if (r?.move && r === this.mark && r.left < -(r.move.active+.05) && r.name !== E_) this.next(); else if (r?.name === E_ && r.missed && this.open <= 0) { this.open = 1.9; this.n = 0; } else if (r?.react && this.n) { this.n = 0; }
    if (!r && this.n && this.wait > 0 && this.wait < .2) this.next(); if (a.hp < a.maxHp*.12 && !a.act && a.grounded) this.yield('bow', ['I lost the count. That never happens.', 'Again tomorrow? No. Then once was enough.']);
  }
  next() { const a = this.a, S = this.S, d = DANCE[this.guard]; const name = d[this.n]; if (!name || S.H.hp <= 0 || this.far() > 4.2) { this.n = 0; return; } a.act = null; a.lastMove = ''; this.chain = true; if (S.C.attack(a, name)) this.n++; else { this.chain = false; this.n = 0; } S.took(); }
  parried(H, m, perfect) { if (m.name === E_ || perfect) { this.open = perfect ? 2.8 : 2.0; this.n = 0; } else this.open = .8; return false; }
  struck(from, o) { if (this.open > .9) this.S.boost(o, 1.3); return undefined; }
}
Reel.prototype.chain = false;
// three metres of ash wood, and an open hand behind it
const SM = new Float32Array(16), NEAR = o => o.name === 'crew_openhand', AWAY = o => o.name !== 'crew_openhand';
export class Longstaff extends Mind {
  options(a) { const l = super.options(a); if (l === NONE) return l; return this.far() < 1.95 ? this.S.sub('longstaff', 'near', NEAR) : a.lastMove === 'crew_staff' && this.level > 1 ? this.S.sub('longstaff', 'sweep', o => o.name === 'crew_staffsweep') : this.S.sub('longstaff', 'away', AWAY); }
  move() { return this.far() < 1.9 && this.wait <= 0 && this.S.rand() < .5 ? this.S.flee(this.a, 2.6) : false; }
  live() { const a = this.a; this.hold = this.open > 0 ? '' : 'hold_staff'; if (a.hp < a.maxHp*.13 && !a.act && a.grounded) this.yield('bow', ['Inside the staff. Everybody stops outside the staff.', 'Then I have nothing further to say, and I say it gladly.']); }
  parried(H, m, perfect) { this.open = m.name === 'crew_openhand' ? perfect ? 3.2 : 2.4 : perfect ? 1.8 : 1.0; return false; }
  struck(from, o) { if (this.open > 0) this.S.boost(o, 1.25); return undefined; }
  carry(P) { if (this.a.dead && !this.gone) return; P.put('staff', between(this, SM, 0, 0), 0, null, 0); }
  lost() { if (!this.gone) { between(this, SM, 0, 0); UP[1] = 1.5; this.S.W.crews.litter('staff', SM, UP); } }
}
const UP = [0, 1.5, 0];
