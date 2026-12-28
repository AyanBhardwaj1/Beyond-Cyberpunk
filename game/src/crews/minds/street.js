// Loose Change: people with nothing better to do tonight. They are bad at this, and it shows.
import { Mind, idle, held, clamp, len, YES, NONE } from './base.js';
const TRIP = [.9, .75, .55, .4, .3], QUIT = ['All right! All right. Hands. Look, hands.', 'I have work tomorrow. I am going home.', 'You can have the corner. It is a bad corner.'], RUN = ['Not worth it! Not worth it!', 'I was never here!'], H0 = [0, 0, 0], GLASS = [.35, .9, .45], HOOT = [1, .8, .35];
class Street extends Mind {
  live(dt) { this.nerveGoes(dt); }
  // they cannot fight, but they are friends: whoever beats wildly on one of them gets the nearest other one on the third blow, announced like any other
  struck(from, o) {
    const g = this.group, S = this.S; if (!g || this.level < 2 || from !== S.H || !idle(o)) return undefined; if (!(S.W.time-(g.beatT ?? -9) < 1.6)) g.beaten = 0; g.beatT = S.W.time; if (++g.beaten < 3) return undefined;
    g.beaten = 0; let best = null, bd = 5; for (let i = 0; i < g.list.length; i++) { const b = g.list[i], c = b.crew; if (b === this.a || b.dead || !c?.free || c.k.role !== 'street') continue; const d = c.far(); if (d < bd) { bd = d; best = c; } } if (best) best.due = true; return undefined;
  }
  // the first one hits. After that they have understood what it is, and jump
  tooled(from, o, dx, dz) { const n = this.row(); if (this.level < 2 || o.by === 'charge' || n < 2 || !this.nimble || !this.slip(dx, dz)) return undefined; this.shots = 0; if (o.by === 'beam') this.S.say(this.a, ['It cuts! That thing cuts!', 'Nobody said there would be lasers!']); return false; }
  // when most of the others are down, the rest remember that they live somewhere
  nerveGoes(dt) { const g = this.group, a = this.a; if (!g || g.size < 2 || !this.free || a.mode !== 'fight') return; let up = 0; for (let i = 0; i < g.list.length; i++) if (!g.list[i].dead) up++; const gone = 1-up/g.size; if (gone < .5 || a.hp > a.maxHp*.8 && gone < .7) return; if (this.S.rand() < dt*(gone > .74 ? .55 : .22)/(1+this.level*.25)) this.S.rand() < .5 ? this.yield('run', RUN) : this.yield('hands', QUIT); }
}
export class Scuffler extends Street {
  live(dt) { const a = this.a, r = a.act; if (r?.name === 'crew_haymaker') { if (r.missed && !this.guard && r.left < -.10) { this.guard = 1; if (this.S.rand() < TRIP[this.level-1]) { this.open = 1.6; a.v[0] = r.dx*2.6; a.v[2] = r.dz*2.6; this.S.C.react(a, 'tripped', .5, r.dx, r.dz, -1); } } } else this.guard = 0; this.nerveGoes(dt); }
}
// a crate of empties, and then no crate of empties
export class Bottler extends Street {
  born() { this.n = 4+this.level; }
  options(a) { return this.far() < 2.4 ? super.options(a) : NONE; }
  live(dt) {
    const a = this.a, S = this.S; if (this.gesturing(dt, 8)) { if (this.st === 'throw' && a.act && a.act.phase >= .92) { this.set(''); this.joint('handR', H0, .1); if (S.shots.fire(a, 'crew_bottle', { form: 'bottle', p: H0, secs: Math.max(.62, .42+this.far()*.045), arc: .9+this.far()*.11, home: .5, light: YES, back: 'owner', spin: 11 })) this.n--; } this.nerveGoes(dt); return; }
    this.set(''); this.nerveGoes(dt); if (a.dead || !this.fighting || !this.free || this.n <= 0 || this.wait > 0 || !this.sees()) return; const d = this.far(); if (d < 4.6 || d > 14 || !S.turn(this)) return; this.set('throw'); this.gesture('crew_lob', S.beats(1.1)*1.6); this.wait = 2.8-this.level*.25; if (this.n === 1) S.say(a, ['Last one!', 'That is the last of the crate.']);
  }
  move() { if (this.n > 0 && this.far() < 5) return this.S.flee(this.a, 3.4); return false; }
  carry(P) { const a = this.a; if (this.n > 0 && !a.dead && !(this.st === '' && a.act?.name === 'gesture')) held(this, P, 'bottle', null, 0); }
}
// one slow blow, and then the bar is in the ground
export class Prybar extends Street {
  live(dt) { const r = this.a.act; if (r?.name === 'crew_pry' && r.left < 0) { if (r.missed && this.open <= 0 && !this.guard) { this.guard = 1; this.open = 1.5; this.S.W.emit('clang', { p: [this.a.p[0]+r.dx*1.4, this.a.p[1]+.1, this.a.p[2]+r.dz*1.4], force: .8, actor: this.a }); this.S.say(this.a, ['It is stuck. It is stuck!', 'Come out, you stupid thing.']); } } else this.guard = 0; this.nerveGoes(dt); }
  struck(from, o) { if (this.open > 0 && o.damage) this.S.boost(o, 1.5); return undefined; }
  carry(P) { if (!this.a.dead) held(this, P, 'prybar', null, 0); }
  lost() { drop(this, 'prybar'); }
}
const M = new Float32Array(16), V = [0, 1.5, 0];
const drop = (c, form) => { const a = c.a; c.joint('handR', H0, .1); const s = Math.sin(a.yaw), k = Math.cos(a.yaw); M[0] = k; M[2] = -s; M[5] = 1; M[8] = s; M[10] = k; M[12] = H0[0]; M[13] = H0[1]; M[14] = H0[2]; M[15] = 1; c.S.W.crews.litter(form, M, V); };
// the one who whistles
export class Lookout extends Street {
  options() { return NONE; }
  live(dt) {
    const a = this.a, S = this.S; if (this.gesturing(dt, 6)) { if (this.st === 'whistle' && a.act && a.act.phase >= 1) { this.set('called'); S.W.emit('whistle', { p: a.p, actor: a }); S.W.fx?.wave?.([a.p[0], a.p[1]+1.4, a.p[2]], 24, 26, HOOT); S.W.ai.noise([...a.p], .9, 'whistle'); this.n = Math.min(3, 1+(this.level >> 1)); this.w = 1.2; } return; }
    if (this.st === 'whistle') { this.set(''); this.wait = 1.6; } if (!this.fighting) return; if (this.n > 0 && (this.w -= dt) < 0) { this.w = 1.4; this.n--; S.call('scuffler', this.level, this.group); }
    if (this.free && this.st !== 'called' && this.wait <= 0 && this.sees()) { this.set('whistle'); this.gesture('crew_mote', 1.9); S.say(a, ['Here! Here! Over here!', 'I see them! Everybody!'], 2); return; }
    if (this.free && (a.hp < a.maxHp*.7 || this.far() < 1.6 && this.stT > 3)) this.yield('hands', ['I only watch! I only watch!', 'Do not. I am just the one with the lamp.']); else if (this.free && this.group && this.group.left < 2 && this.t > 8 && S.rand() < dt*.4) this.yield('run', RUN);
  }
  move() { if (this.far() < 9) return this.S.flee(this.a, 4.8); return false; }
  signs(L) { if (this.st === 'whistle' && this.a.act) { this.joint('head', H0, -.1); L.dot(H0[0], H0[1], H0[2], .8, HOOT, .3+1.2*this.a.act.phase); } }
}
