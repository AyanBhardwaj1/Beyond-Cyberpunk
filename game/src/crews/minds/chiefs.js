// The eight who roam. Each is a person with a reason, one rule nobody else has, and an end that is not a knock-out.
// Chief is what they share: the bar, the turns, the ending. Three of them borrow the minds of the kinds (part) and add to them.
import { Mind, held, clamp, wrap, len, YES, NO, PERFECT, NONE } from './base.js';
import * as people from './people.js'; const { Veil, Answer, Reel, Longstaff, Fuse } = people;
const H0 = [0, 0, 0], A0 = [0, 0, 0], B0 = [0, 0, 0], M = new Float32Array(16), V0 = [0, 1, 0];
class Chief extends Mind {
  constructor(a, kind, K, level, S) { super(a, kind, K, level, S); this.phase = 1; this.bar = { name: K.title, hp: 1, phases: K.marks.length+1, phase: 1, marks: K.marks, open: 0 }; this.begun = false; this.ended = false; this.part = null; this.count_ = 0; this.v = 0; this.on = false; this.nerve = 0; }
  tell(state) { this.S.W.emit('boss', { id: this.kind, phase: this.phase, state, actor: this.a }); }
  live(dt) {
    const a = this.a, B = this.bar; if (!this.fighting) { this.idle?.(dt); return; } if (!this.begun) { this.begun = true; this.tell('start'); this.S.say(a, this.k.hail, 2); this.opening?.(); }
    const h = a.hp/a.maxHp; B.hp = h; B.phase = this.phase; B.open = this.open > 0 || this.part?.open > 0 ? 1 : 0; if (this.far() < 46) this.S.W.ui?.boss?.(B); const l = this.k.marks; if (this.phase <= l.length && h <= l[this.phase-1]) { this.phase++; this.turn(this.phase); this.tell('phase'); } this.play(dt);
  }
  turn() {} play() {}
  // a part is another mind in the same body: its clocks run here
  borrow(Part, kind) { const S = this.S, p = new Part(this.a, kind, S.kindOf(kind), this.level, S); p.group = this.group; p.nerve = 0; p.yield = () => {}; p.born?.(); return p; }
  tick(p, dt) { p.t += dt; if (p.open > 0) p.open -= dt; if (p.wait > 0) p.wait -= dt; p.shown = this.shown; p.live(dt); }
  // the last blow does not put them down. It makes them stop
  struck(from, o, dx, dz) { if (this.ended) return false; const r = this.meets(from, o, dx, dz); if (r !== undefined) return r; if ((o.damage ?? 0)*(o.scale ?? 1)*(o.beat ? 1.5 : 1) >= this.a.hp) { this.over(); return true; } return undefined; }
  meets() { return undefined; }
  over() { if (this.ended) return; this.ended = true; const a = this.a, e = this.k.end; a.hp = 1; this.S.C.cancel(a); a.act = null; this.yield(e.how, null); this.S.say(a, e.words, 2); this.bar.hp = 0; this.finishing?.(); this.tell('done'); }
  lost() { if (!this.ended) { this.ended = true; this.S.say(this.a, this.k.end.words, 2); this.finishing?.(); this.tell('done'); } }
}
// ---- 1. Half Price: she gives up. She does not give up
const GLINT = [1, .86, .55], BEG = [['All right, all right. You win. Come here, take it back.'], ['Fine! Finished. Honestly. Here is my hand.'], ['Look at me, I am sitting down practically. Come and look.']];
export class Dunmore extends Chief {
  options(a) { return this.st === 'please' || this.open > 0 ? NONE : super.options(a); }
  turn() { const a = this.a, S = this.S; S.C.cancel(a); a.act = null; a.stun = 0; this.set('please'); this.x = 0; this.gesture('crew_please', 4.4); S.say(a, BEG[Math.min(2, this.phase-2)], 2); }
  play(dt) {
    const a = this.a, S = this.S; if (this.st !== 'please') { if (this.phase > 2 && this.free && this.wait <= 0 && this.far() > 5.5 && this.sees() && S.turn(this)) { this.wait = 4; this.joint('handR', H0, .1); S.shots.fire(a, 'crew_bottle', { form: 'bottle', p: H0, secs: .62+this.far()*.03, arc: 1.2, home: .5, light: YES, back: 'owner', spin: 11 }); } return; }
    if (!this.gesturing(dt, 5)) { this.set(''); if (!a.act?.move) { this.open = 2.6; S.say(a, ['Nothing? You did not even come close. What is wrong with people.'], 2); } return; }
    this.x = this.far() < 2.4 ? this.x+dt : 0; if (this.x > .3) this.spring();
  }
  spring() { const a = this.a; this.set(''); a.act = null; if (this.S.begin(a, 'crew_dust')) { this.S.took(); this.S.say(a, ['Ha!'], 2); } }
  meets(from, o) { if (this.st === 'please') { this.spring(); return false; } if (this.open > 0) this.S.boost(o, 1.5); return undefined; }
  parried(H, m, perfect) { this.open = m.name === 'crew_dust' ? 3.4 : 1.2; return false; }
  signs(L) { if (this.st === 'please') { this.joint('handR', H0, .1); L.dot(H0[0], H0[1], H0[2], .34+.10*Math.sin(this.t*9), GLINT, .9); } }
}
// ---- 2. the Tollmaster: two doors, two sides
const COAL = [2.4, .9, .15], BOTH = o => o.name === 'crew_clap' || o.name === 'crew_door' || o.name === 'crew_doordrop', ONE = o => o.name === 'crew_door' || o.name === 'crew_doordrop', BARE = o => o.name === 'crew_heel' || o.name === 'crew_slap';
export class Orrell extends Chief {
  born() { this.guard = 3; this.x = 0; this.z = 0; this.swing = 0; }                // guard: 1 the left door, 2 the right one. x, z: what each has taken
  options(a) { const l = super.options(a); if (l === NONE || this.open > 0) return NONE; const S = this.S; return this.guard === 3 ? S.sub('orrell', 'both', BOTH) : this.guard ? S.sub('orrell', 'one', ONE) : S.sub('orrell', 'bare', BARE); }
  play(dt) {
    const a = this.a, S = this.S; this.hold = this.guard ? 'hold_doors' : ''; if (this.gesturing(dt, 5)) { if (this.st === 'fling' && a.act && a.act.phase >= .92) { this.set(''); const L = this.guard & 1 ? 1 : 2; this.joint(L === 1 ? 'handL' : 'handR', H0, .1); if (S.shots.fire(a, 'crew_doorfly', { form: 'door', p: H0, secs: S.beats(.9), arc: .5, home: .3, light: YES, back: 'owner', spin: 5 })) this.guard &= ~L; if (!this.guard) this.free_(); } return; } if (this.st === 'fling') this.set('');
    if (this.guard && this.phase > 1 && this.free && this.wait <= 0 && this.far() > 6.5 && this.sees() && S.turn(this)) { this.set('fling'); this.gesture('crew_lob', S.beats(1)*1.6); this.wait = 5; }
  }
  free_() { this.S.say(this.a, ['Oh. That is how light I was.'], 2); this.S.W.emit('boss', { id: 'orrell', phase: this.phase, state: 'doors', actor: this.a }); this.open = Math.max(this.open, 2.2); }
  // which door is in the way of something that comes along (dx, dz)?
  half(dx, dz) { const s = Math.sin(this.a.yaw), c = Math.cos(this.a.yaw), f = -dx*s-dz*c, l = -dx*c+dz*s; if (f < -.45) return 0; return l >= 0 ? 1 : 2; }
  meets(from, o, dx, dz) {
    const S = this.S, a = this.a, d = this.half(dx, dz); if (this.open > 0 || !d || !(this.guard & d) || a.act?.react) { if (!d || this.open > 0) S.boost(o, 1.3); return undefined; }
    const n = o.kind === 'light' ? 1 : 3; if (d === 1) this.x += n; else this.z += n; this.joint(d === 1 ? 'handL' : 'handR', H0, 0); S.W.emit('clang', { p: [H0[0], H0[1], H0[2]], force: o.kind === 'light' ? .35 : .9, actor: a }); S.W.fx?.spark?.('scrape', [H0[0], H0[1], H0[2]], [-dx, .3, -dz], 'choir'); from.v[0] -= dx*3; from.v[2] -= dz*3; if ((d === 1 ? this.x : this.z) >= 6) this.lose(d, dx, dz); return false;
  }
  lose(d, dx, dz) { if (!(this.guard & d)) return; this.guard &= ~d; this.place(d, M); V0[0] = dx*3; V0[1] = 3.5; V0[2] = dz*3; this.S.W.crews.litter('door', M, V0); this.S.W.emit('clang', { p: [M[12], M[13], M[14]], force: 1, actor: this.a }); this.S.H.shake?.(.3, [dx, 0, dz]); this.open = 1.6; if (!this.guard) this.free_(); }
  parried(H, m, perfect) { const a = this.a; if (perfect && this.guard) { const dx = a.p[0]-H.p[0], dz = a.p[2]-H.p[2], l = len(dx, dz) || 1; this.lose(this.guard & 1 ? 1 : 2, dx/l, dz/l); this.open = 2.6; } else this.open = 1.2; return false; }
  burst(e) { if (!e?.p || e.kind === 'lure') return; const dx = this.a.p[0]-e.p[0], dz = this.a.p[2]-e.p[2], l = len(dx, dz) || 1; if (l < (e.r ?? 4)+.4 && this.guard) { const d = this.half(dx/l, dz/l); if (d & this.guard) { if (d === 1) this.x += 3; else this.z += 3; if ((d === 1 ? this.x : this.z) >= 6) this.lose(d, dx/l, dz/l); } } }
  place(d, o) { const a = this.a; this.joint(d === 1 ? 'handL' : 'handR', H0, 0); this.joint(d === 1 ? 'foreL' : 'foreR', A0, 0); this.axis('chest', 0, B0); const k = d === 1 ? 1 : -1, y = a.yaw+k*.38, s = Math.sin(y), c = Math.cos(y); o[0] = c; o[1] = 0; o[2] = -s; o[3] = 0; o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0; o[8] = s; o[9] = 0; o[10] = c; o[11] = 0; o[12] = H0[0]+s*.10; o[13] = H0[1]-.10; o[14] = H0[2]+c*.10; o[15] = 1; return o; }
  carry(P) { const k = this.a.act?.move ? 2.4 : .7; if (this.a.dead) return; if (this.guard & 1) P.put('door', this.place(1, M), 0, COAL, k); if (this.guard & 2) P.put('door', this.place(2, M), 0, COAL, k); }
  signs(L) { const r = this.a.act; if (r?.name === 'crew_clap' && r.left > 0) L.fan(this.a.p, Math.atan2(r.dx, r.dz), 2.9, 1.2, NO, Math.min(1, r.t*4), 1-r.left/r.wind); }
  finishing() { for (const d of [1, 2]) if (this.guard & d) { this.place(d, M); V0[0] = V0[2] = 0; V0[1] = 1; this.S.W.crews.litter('door', M, V0); } this.guard = 0; this.hold = ''; }
}
// ---- 3. Captain Corrow: has an answer to whatever you do most
const WAYS = ['hands', 'burst', 'parry', 'dash', 'tool'], SAYS = { hands: ['Hands again. Page four. Guard up.'], burst: ['The burst. Everybody writes about the burst.'], parry: ['You wait and turn it. So I will be exact.'], dash: ['You leave to the side. You always leave to the side.'], tool: ['Clever toys. I brought one too.'] }, SHADE = { hands: [.25, .85, 1], burst: [1, .55, .18], parry: [1, .86, .55], dash: [1, .30, .22], tool: [.75, 1, .20] };
export class Corrow extends Chief {
  constructor(...q) { super(...q); this.tally = { hands: 1, burst: 0, parry: 0, dash: 0, tool: 0 }; this.way = ''; this.fine = new Map(); }
  // everything you do is written down
  hear(name, e) { const T = this.tally; if (!this.fighting) return; if (name === 'hit') { if (e.from === this.S.H && e.kind === 'light') T.hands += .5; } else if (name === 'parry') { if (e.from === this.S.H) T.parry += 1.6; } else if (name === 'burst') { if (e.kind !== 'lure') T.burst += 2.2; } else if (name === 'dash') { T.dash += .9; if (this.way === 'dash' && this.free && this.far() < 6 && this.S.busy() === 0) { this.a.lastMove = ''; if (this.S.begin(this.a, 'crew_strikein')) this.S.took(); } } else if (name === 'gear' && (e.kind === 'use' || e.kind === 'ready')) T.tool += 1.5; }
  opening() { this.w = 6; } turn() { this.w = 0; this.open = 1.4; }
  play(dt) { const T = this.tally, S = this.S; if ((this.w -= dt) < 0) { this.w = 9-this.level*.6; let best = 'hands'; for (let i = 0; i < 5; i++) if (T[WAYS[i]] > T[best]) best = WAYS[i]; for (let i = 0; i < 5; i++) T[WAYS[i]] *= .35; if (best !== this.way) { this.way = best; this.v = 0; S.say(this.a, SAYS[best], 2); S.W.emit('boss', { id: 'corrow', phase: this.phase, state: 'answer', to: best, actor: this.a }); } } if (this.way === 'tool' && this.far() < 9) S.jam(); this.hold = this.way === 'hands' && this.open <= 0 ? 'hold_palmhigh' : ''; }
  // against somebody who waits, only exactness counts
  began(r) { if (this.way !== 'parry' || r.feint || r.move.parry !== 'yes') return; let q = this.fine.get(r.move); if (!q) this.fine.set(r.move, q = { ...r.move, parry: 'perfect' }); r.move = q; }
  meets(from, o, dx, dz) {
    const S = this.S, a = this.a, kind = o.kind === 'burst' ? 'burst' : o.kind === 'light' ? 'hands' : 'other'; if (this.open > 0 || a.act?.react) { S.boost(o, 1.3); return undefined; }
    if (kind === this.way && this.front(dx, dz, kind === 'burst' ? 2 : .1) && !(a.act?.move && a.act.left < 0)) { this.joint('handL', H0, .08); S.W.fx?.spark?.('parry', [H0[0], H0[1], H0[2]], [-dx, .2, -dz], 'choir'); S.W.emit('clang', { p: [H0[0], H0[1], H0[2]], force: .25, actor: a }); from.v[0] -= dx*3; from.v[2] -= dz*3; if (++this.v >= 3 && !a.act) { this.v = 0; if (S.begin(a, 'crew_elbow')) S.took(); } return false; }
    if (kind !== this.way) S.boost(o, 1.25); return undefined;
  }
  parried(H, m, perfect) { this.open = perfect ? 2.6 : this.way === 'parry' ? .6 : 1.4; return false; }
  signs(L) { if (!this.way) return; const c = SHADE[this.way]; this.joint('foreL', H0, .12); L.dot(H0[0], H0[1], H0[2], .30, c, .9); const T = this.tally; for (let i = 0; i < 5; i++) { const t = this.a.yaw+2.5+i*.32, k = Math.min(1, T[WAYS[i]]/5); L.dot(this.a.p[0]+Math.sin(t)*.75, this.a.p[1]+.10, this.a.p[2]+Math.cos(t)*.75, .12+.16*k, SHADE[WAYS[i]], .25+.6*k); } }
}
// ---- 4. Lampwright Voss: every lamp he puts out hides him, every lamp that comes back hurts
const OIL = [1, .74, .30];
export class Voss extends Chief {
  constructor(...q) { super(...q); this.dark = []; this.part = this.borrow(Veil, 'veil'); this.want = null; }
  options(a) { return this.open > 0 || this.st === 'snuff' ? NONE : this.S.busy() >= this.S.most(this.level) ? NONE : this.S.sub('voss', this.level > 2 ? 'two' : 'one', this.level > 2 ? o => o.name !== 'crew_flick' : o => o.name === 'crew_veilcut'); }
  opening() { this.w = 1.2; }
  play(dt) {
    const a = this.a, S = this.S, q = this.dark; for (let i = q.length-1; i >= 0; i--) { if (this.t-q[i].at < 1.2) q[i].l.charge = Math.min(q[i].l.charge, .02); else if (q[i].l.charge > .55) { q.splice(i, 1); this.burnt(); if (a.dead) return; } }
    if (this.gesturing(dt)) { const l = this.want; if (l) { const w = wrap(Math.atan2(l.p[0]-a.p[0], l.p[2]-a.p[2])-a.yaw); a.yaw += clamp(w, -dt*6, dt*6); l.charge = Math.max(0, l.charge-dt*1.1); } return; } if (this.st === 'snuff') { const l = this.want; this.set(''); this.want = null; if (l && a.act === null) { l.charge = 0; q.push({ l, at: this.t }); S.say(a, ['There. Sleep.', 'One fewer to be sorry for.']); } this.w = 5.5-this.level*.5; }
    this.tick(this.part, dt); this.part.w = Math.max(this.part.w, 0); a.faded = this.open > 0 ? 0 : Math.min(this.part.fade, .25+q.length*.24);
    if ((this.w -= dt) < 0 && this.free && this.open <= 0 && q.length < 2+this.phase && this.far() > 2.6) { this.w = 1; let best = null, bd = 15; S.W.city.eachLamp?.(a.p, 15, l => { if (l.charge < .5 || l.kind === 'window') return; const d = len(l.p[0]-a.p[0], l.p[2]-a.p[2]); if (d < bd) { bd = d; best = l; } }); if (best) { this.want = best; this.set('snuff'); this.gesture('crew_drink', 1.5); } }
  }
  burnt() { const S = this.S, a = this.a; if (this.ended) return; this.open = 2.4; this.part.fade = 0; a.faded = 0; S.W.emit('boss', { id: 'voss', phase: this.phase, state: 'lamp', actor: a }); S.W.light.flash({ p: [a.p[0], a.p[1]+1.2, a.p[2]], color: OIL, r: 9, power: 20, life: .4 }); if (a.hp <= 24) { this.over(); return; } a.hp -= 22; S.C.cancel(a); a.act = null; a.stun = 1.8; S.C.react(a, 'dazzled', 1.8); S.say(a, ['Not that one!', 'Who said you could light that?', 'I put it out. I put it out!'], 2); }
  // a burst beside a dead lamp lights it
  burst(e) { if (!e?.p) return; const q = this.dark; for (let i = 0; i < q.length; i++) { const l = q[i].l; if (len(l.p[0]-e.p[0], l.p[2]-e.p[2]) < Math.max(6.5, e.r ?? 0)) { l.charge = 1; q[i].at = -9; } } }
  parried(H, m, perfect) { this.open = perfect ? 2.8 : 1.4; const q = this.dark; if (perfect && q.length) { q[0].l.charge = 1; q[0].at = -9; } return false; }
  meets(from, o) { if (this.open > 0) this.S.boost(o, 1.3); return undefined; }
  carry(P) { this.part.fade = this.a.faded; this.part.carry(P); }
  signs(L) { this.part.signs(L); const a = this.a, l = this.want; this.joint('chest', H0); if (this.st === 'snuff' && l) L.line(l.p[0], l.p[1], l.p[2], H0[0], H0[1], H0[2], .04, OIL, .8, 1.4); for (const q of this.dark) L.dot(q.l.p[0], q.l.p[1], q.l.p[2], .5+.12*Math.sin(this.t*4), OIL, .45); }
  finishing() { for (const q of this.dark) q.l.charge = 1; this.dark.length = 0; this.a.faded = 0; } leave() { for (const q of this.dark) q.l.charge = 1; this.dark.length = 0; }
}
// ---- 5. Ninefold Adaeze: three rounds, three schools, and a bow before each
export class Adaeze extends Chief {
  constructor(...q) { super(...q); this.parts = [this.borrow(Answer, 'answer'), this.borrow(Reel, 'reel'), this.borrow(Longstaff, 'longstaff')]; this.part = this.parts[0]; this.polite = false; this.rude = 0; }
  opening() { this.bow(); } turn(n) { this.rude = 0; this.part = this.parts[n-1]; this.part.n = 0; this.part.open = 0; this.bow(); }
  bow() { const a = this.a, S = this.S; S.C.cancel(a); a.act = null; a.stun = 0; this.polite = false; this.set('bow'); this.gesture('crew_bow', 2.6); if (this.phase > 1) S.say(a, [this.phase === 2 ? 'The seventh floor. Mind the rhythm.' : 'The ninth. This one has a longer arm.'], 2); }
  options(a) { return this.st === 'bow' ? NONE : this.part.options(a); }
  play(dt) {
    const a = this.a, S = this.S; if (this.st === 'bow') { if (a.act?.name === 'gesture') { a.act.phase = Math.min(1, a.act.phase/3); if (this.S.H.crouch) this.polite = true; } if (!this.gesturing(dt, 4)) { this.set(''); if (this.polite) { S.say(a, ['Good manners. Then I will tell you something: I start with the left.'], 2); this.part.open = 1.8; } } else a.act && (a.act.phase = Math.min(1, a.act.t/a.act.wind)); return; }
    this.tick(this.part, dt); this.hold = this.part.hold;
  }
  began(r) { this.part.began?.(r); } advance(act, dt) { return this.part.advance(act, dt); } move(dt) { return this.st === 'bow' ? false : this.part.move(dt); }
  parried(H, m, perfect) { return this.part.parried(H, m, perfect); } landed(e) { this.part.landed?.(e); }
  meets(from, o, dx, dz) { const a = this.a; if (this.st === 'bow') { if (this.stT > .4 && from === this.S.H) { const top = this.phase === 1 ? 1 : this.k.marks[this.phase-2]; a.hp = Math.max(a.hp, a.maxHp*top); from.v[0] -= dx*5; from.v[2] -= dz*5; if (++this.rude > 1) { this.set(''); a.act = null; this.S.say(a, ['Without manners, then. As you like.'], 2); } else { this.S.say(a, ['Not yet. From the beginning.'], 2); this.bow(); } } return false; } return this.part.struck(from, o, dx, dz); }
  carry(P) { if (this.part === this.parts[2] && !this.a.dead) this.part.carry(P); }
  signs(L) { if (this.st !== 'bow') this.part.signs?.(L); else { this.joint('chest', H0, .2); L.dot(H0[0], H0[1], H0[2], .5, PERFECT, .5); } }
}
// ---- 6. Old Current: plates laid like a drawing
const DRAW = [[[-1.5, 0], [1.5, 0], [0, 0]], [[0, 2.4], [-2.1, -1.3], [2.1, -1.3]], [[0, 2.8], [-2.7, .9], [2.7, .9], [-1.7, -2.3], [1.7, -2.3]]];
export class Marit extends Chief {
  get wide() { return true; } set wide(v) {}      // the plates lie in the street, wherever she is
  constructor(...q) { super(...q); const p = this.part = this.borrow(Fuse, 'fuse'), me = this; this.kicked = 0; this.turned = 0; Object.defineProperty(p, 'most', { get: () => DRAW[me.phase-1].length }); p.lay = () => me.lay(); }
  options(a) { return this.open > 0 ? NONE : this.far() < 2.9 && this.S.busy() < this.S.most(this.level) ? this.S.sub('marit', 'near', o => o.name === 'crew_arc' || o.name === 'crew_static') : NONE; }
  // one plate a throw, each at the next corner of the drawing round where he stood at the first
  lay() { const p = this.part, S = this.S, D = DRAW[this.phase-1]; let n = 0, q = null; for (const x of p.plates) if (x.on) n++; else q ??= x; if (!q) return; if (n === 0) { this.goal[0] = S.H.p[0]; this.goal[1] = S.H.p[1]; this.goal[2] = S.H.p[2]; this.turned = S.rand()*6.28; } const c = D[n%D.length], s = Math.sin(this.turned), k = Math.cos(this.turned); A0[0] = this.goal[0]+c[0]*k+c[1]*s; A0[1] = this.goal[1]+.6; A0[2] = this.goal[2]-c[0]*s+c[1]*k; if (S.W.ai.nav.node(A0, 1, 1.4) < 0 || !S.ground(A0, q.p)) return; p.joint('handR', q.a, .08); q.on = true; q.t = 0; q.dead = 0; q.kicked = false; }
  play(dt) { const p = this.part; if (this.open > 0) { for (const q of p.plates) if (q.on && q.dead > 0 && (q.dead -= dt) <= 0) q.on = false; return; } this.tick(p, dt); for (const q of p.plates) if (q.on && q.dead > 0 && !q.kicked) { q.kicked = true; if (++this.kicked >= 4) { this.kicked = 0; this.open = 3; this.S.say(this.a, ['I drew that. I drew that very carefully!'], 2); } } }
  advance(act, dt) { return this.part.advance(act, dt); } burst(e) { this.part.burst(e); } after(dt) { this.part.after(0); for (const q of this.part.plates) if (q.on && q.dead > 0 && (q.dead -= dt) <= 0) q.on = false; super.after(dt); }
  // her own current knows her
  meets(from, o) { if (o.move === 'arc') { this.open = 3.2; this.S.boost(o, 2.2); this.S.say(this.a, ['Mine! That was mine!'], 2); } else if (this.open > 0) this.S.boost(o, 1.3); return undefined; }
  parried(H, m, perfect) { this.open = perfect ? 2.6 : 1.4; return false; }
  carry(P) { this.part.carry(P); } signs(L) { this.part.signs(L); } finishing() { for (const q of this.part.plates) if (q.on) q.dead = .1+this.S.rand()*.6; } leave() { this.part.leave(); }
}
// ---- 7. the Auctioneer: going once
const GOLD = [1, .80, .36], LOTS = [['scuffler', 'scuffler', 'bottler'], ['gate', 'prybar', 'scuffler'], ['breacher', 'veil', 'mender']], CALLS = ['Going once!', 'Going twice!', 'Sold!'];
export class Auctioneer extends Chief {
  options(a) { return this.st === 'cry' || this.open > 0 ? NONE : this.far() < 3 ? super.options(a) : NONE; }
  opening() { this.w = 2.6; this.n = 0; this.buyers = []; this.sold(); } turn() { this.stopBid(false); this.w = 1.4; this.sold(); }      // the room is never empty: the first lot is already sold when the doors open
  buying() { let n = 0; for (const b of this.buyers ?? NONE) if (!b.dead && !b.gone) n++; return n; }
  play(dt) {
    const a = this.a, S = this.S; if (this.gesturing(dt, 5)) { if (this.st === 'cry' && !this.told_ && a.act && a.act.phase >= 1) { this.told_ = true; this.n++; S.say(a, CALLS[this.n-1], 2); S.W.emit('clang', { p: [a.p[0], a.p[1]+1.2, a.p[2]], force: .5, actor: a }); S.W.emit('boss', { id: 'auctioneer', phase: this.phase, state: 'call', n: this.n, actor: a }); if (this.n >= 3) this.sold(); } return; }
    if (this.st === 'cry') { this.set(''); this.w = this.n >= 3 ? 9 : S.beats(1.4); if (this.n >= 3) this.n = 0; } if (this.open > 0 || !this.free) return; if ((this.w -= dt) < 0) { if (this.buying() > 1+this.phase) { this.w = 2; return; } this.told_ = false; this.set('cry'); this.gesture('crew_bid', S.beats(1.1)*1.5); }
  }
  move() { const d = this.far(); return this.open <= 0 && d < 7 ? this.S.flee(this.a, d < 3.5 ? 4.6 : 3.2) : false; }
  sold() { const l = LOTS[Math.min(2, this.phase-1)], n = Math.min(3, 1+Math.ceil(this.level/2)); for (let i = 0; i < n; i++) { const b = this.S.call(l[i%l.length], this.level, null); if (b) this.buyers.push(b); } }
  // a blow stops the bidding, and once it is stopped it starts from the first call
  stopBid(loud) { const a = this.a; if (this.st === 'cry') { this.set(''); a.act = null; } const n = this.n; this.n = 0; this.w = 4.5; if (loud && n > 0) { this.open = 1.6+n*.8; this.S.say(a, ['Order! There will be order! The bid is void!', 'You cannot interrupt a — that is against the rules of the house!'], 2); } }
  meets(from, o) { if (this.open > 0) this.S.boost(o, 1.4); if (o.damage) this.stopBid(true); return undefined; }
  burst(e) { if (e?.p && len(e.p[0]-this.a.p[0], e.p[2]-this.a.p[2]) < (e.r ?? 4)+1) this.stopBid(true); }
  parried(H, m, perfect) { this.open = perfect ? 3 : 1.6; return false; }
  signs(L) { const a = this.a; if (this.st === 'cry' || this.n > 0) { for (let i = 0; i < 3; i++) { const t = a.yaw+(i-1)*.5; L.dot(a.p[0]+Math.sin(t)*.5, a.p[1]+2.25, a.p[2]+Math.cos(t)*.5, .2, i < this.n ? NO : GOLD, i < this.n ? 1.2 : .35); } if (this.st === 'cry') L.ring(a.p, 1.4+this.n*.5, GOLD, .7, clamp(a.act?.phase ?? 0)); } }
  finishing() { for (const b of this.buyers ?? NONE) if (!b.dead && !b.gone) b.crew.yield('run', null); }
}
// ---- 8. Quill: what he takes, he uses
const TAKES = ['burst', 'dash', 'glide'], INK = [.86, .84, .78], TOOK = { burst: 'Item one. The burst.', dash: 'Item two. The haste.', glide: 'Item three. The air itself.' };
export class Quill extends Chief {
  constructor(...q) { super(...q); this.has = []; this.lack = 0; }
  options(a) { return this.open > 0 ? NONE : super.options(a); }
  opening() { this.S.taken.clear(); } turn() { this.open = 1.4; }
  // he hit you: something of yours is his
  landed(e) { if (this.ended || e.to && e.to !== this.S.H) return; const max = Math.min(3, this.phase+(this.level > 3 ? 1 : 0)); if (this.has.length >= max) return; for (const n of TAKES) if (!this.has.includes(n)) { this.has.push(n); this.S.taken.add(n); this.lack = 0; this.S.say(this.a, TOOK[n], 2); this.S.W.emit('seized', { what: n, on: true, actor: this.a }); return; } }
  give() { const n = this.has.pop(); if (!n) return; this.S.taken.delete(n); this.lack = 0; this.S.W.emit('seized', { what: n, on: false, actor: this.a }); this.S.W.light.flash({ p: [this.a.p[0], this.a.p[1]+1.2, this.a.p[2]], color: INK, r: 6, power: 12, life: .25 }); }
  struckBy(e) { this.lack += e.kind === 'light' ? 1 : 3; if (this.lack >= 3) this.give(); }
  parried(H, m, perfect) { if (perfect || this.has.length > 1) this.give(); this.open = perfect ? 2.6 : 1.3; return false; }
  meets(from, o) { if (this.open > 0) this.S.boost(o, 1.3); return undefined; }
  play() {
    const a = this.a, S = this.S, h = this.has; if (!this.free || this.wait > 0 || this.open > 0 || !this.sees()) return; const d = this.far(), up = Math.abs(a.p[1]-S.H.p[1]);
    if (h.includes('burst') && d < 4.2 && up < 1.4 && S.rand() < .6 && S.turn(this)) { if (S.C.attack(a, 'crew_levy')) this.wait = 3.6; return; }
    if (h.includes('glide') && d > 3 && d < 9 && S.rand() < .5 && S.turn(this)) { if (S.C.attack(a, 'crew_leap')) this.wait = 3; return; }
    if (h.includes('dash') && d < 7 && d > 1.4 && up < 1 && S.busy() === 0) { this.blink(); this.wait = 3.2; return; } this.wait = .4;
  }
  // with your haste he is beside you, and only then does the blow begin: there is always time to turn round
  blink() { const S = this.S, a = this.a, H = S.H, t = H.yaw+Math.PI+(S.rand()-.5)*1.4; for (let i = 0; i < 6; i++) { const u = t+(i & 1 ? 1 : -1)*Math.ceil(i/2)*.6; A0[0] = H.p[0]+Math.sin(u)*2.2; A0[1] = H.p[1]; A0[2] = H.p[2]+Math.cos(u)*2.2; if (S.W.ai.nav.node(A0, 0, 1.2) < 0 || !S.clear(H.p, A0) || !S.ground(A0, B0)) continue; S.W.fx?.dash?.([a.p[0], a.p[1]+1, a.p[2]], [A0[0]-a.p[0], 0, A0[2]-a.p[2]]); S.W.light.flash({ p: [a.p[0], a.p[1]+1, a.p[2]], color: INK, r: 5, power: 10, life: .16 }); for (let k = 0; k < 3; k++) { a.p[k] = B0[k]; a.v[k] = 0; } a.yaw = this.toHero(); this.fade = .9; a.lastMove = ''; if (S.C.attack(a, 'crew_writ')) S.took(); return; } }
  after(dt) { super.after(dt); }
  advance(act, dt) {
    if (act.name === 'crew_leap') return this.leap(act, dt, 2.2); if (act.name !== 'crew_levy') return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .1, 6)) { this.still(dt); this.slide(dt); return true; } this.still(dt); this.slide(dt); if (a.act !== act) return true; if (this.mark !== act) { this.mark = act; const p = [a.p[0], a.p[1]+.8, a.p[2]]; S.W.fx?.burst?.(p, 4); S.W.light.flash({ p, color: INK, r: 12, power: 30, life: .25 }); H.shake?.(.3, [0, -1, 0]); }
    const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (!act.met && -act.left < m.active && d < m.reach && Math.abs(H.p[1]-a.p[1]) < 1.5) { act.met = true; act.dx = dx/d; act.dz = dz/d; S.C.contact(a, H, act, m); } if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true;
  }
  signs(L) { const a = this.a, r = a.act; if (r?.name === 'crew_levy' && r.left > -.1) L.ring(a.p, r.move.reach, NO, Math.min(1, r.t*4), 1-Math.max(0, r.left)/r.wind); this.joint('chest', H0, 0); for (let i = 0; i < this.has.length; i++) { const t = this.t*1.6+i*2.094; L.dot(H0[0]+Math.sin(t)*.55, H0[1]+.1, H0[2]+Math.cos(t)*.55, .24, INK, .9); } }
  finishing() { while (this.has.length) this.give(); this.S.taken.clear(); } leave() { this.has.length = 0; this.S.taken.clear(); }
}
// everybody by the name of the kind, small letters
export const MINDS = {}; for (const m of [people, { Dunmore, Orrell, Corrow, Voss, Adaeze, Marit, Auctioneer, Quill }]) for (const n in m) MINDS[n.toLowerCase()] = m[n];
