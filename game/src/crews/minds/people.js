// The minds of everybody in the crews, group by group. Each group keeps its own small words (M, H0, COAL ..), that is why each stands in a room of its own. One file, because every file is one more fetch at the start.
import { Mind, NO, NONE, PERFECT, YES, between, clamp, held, idle, len, pose, wrap } from './base.js';
// Loose Change: people with nothing better to do tonight. They are bad at this, and it shows.
export const { Scuffler, Bottler, Prybar, Lookout } = (() => {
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
class Scuffler extends Street {
  live(dt) { const a = this.a, r = a.act; if (r?.name === 'crew_haymaker') { if (r.missed && !this.guard && r.left < -.10) { this.guard = 1; if (this.S.rand() < TRIP[this.level-1]) { this.open = 1.6; a.v[0] = r.dx*2.6; a.v[2] = r.dz*2.6; this.S.C.react(a, 'tripped', .5, r.dx, r.dz, -1); } } } else this.guard = 0; this.nerveGoes(dt); }
}
// a crate of empties, and then no crate of empties
class Bottler extends Street {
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
class Prybar extends Street {
  live(dt) { const r = this.a.act; if (r?.name === 'crew_pry' && r.left < 0) { if (r.missed && this.open <= 0 && !this.guard) { this.guard = 1; this.open = 1.5; this.S.W.emit('clang', { p: [this.a.p[0]+r.dx*1.4, this.a.p[1]+.1, this.a.p[2]+r.dz*1.4], force: .8, actor: this.a }); this.S.say(this.a, ['It is stuck. It is stuck!', 'Come out, you stupid thing.']); } } else this.guard = 0; this.nerveGoes(dt); }
  struck(from, o) { if (this.open > 0 && o.damage) this.S.boost(o, 1.5); return undefined; }
  carry(P) { if (!this.a.dead) held(this, P, 'prybar', null, 0); }
  lost() { drop(this, 'prybar'); }
}
const M = new Float32Array(16), V = [0, 1.5, 0];
const drop = (c, form) => { const a = c.a; c.joint('handR', H0, .1); const s = Math.sin(a.yaw), k = Math.cos(a.yaw); M[0] = k; M[2] = -s; M[5] = 1; M[8] = s; M[10] = k; M[12] = H0[0]; M[13] = H0[1]; M[14] = H0[2]; M[15] = 1; c.S.W.crews.litter(form, M, V); };
// the one who whistles
class Lookout extends Street {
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
return { Scuffler, Bottler, Prybar, Lookout };
})();

// The Tollmen: they took over a bridge, then a street, and made themselves uniforms.
export const { Gate, Chainhand, Stoker, Barker } = (() => {
const L0 = [0, 0, 0], R0 = [0, 0, 0], X0 = [0, 0, 0], H0 = [0, 0, 0], M = new Float32Array(16), V0 = [0, 0, 0], COAL = [2.4, .9, .15], SLAP = o => o.name === 'crew_slap', BIG = o => o.name !== 'crew_slap';
class Gate extends Mind {
  born() { this.guard = 3.2+this.level*.4; }                                        // how much the door still takes: a lot of banging, or a few blows with rhythm
  get up() { return this.guard > 0; }
  options(a) { const n = super.options(a); return n === NONE ? n : this.S.sub('gate', this.up ? 'up' : 'down', this.up ? BIG : SLAP); }
  kit() { return this.S.sub('gate', this.up ? 'up' : 'down', this.up ? BIG : SLAP); }
  struck(from, o, dx, dz) {
    const S = this.S, a = this.a; if (!this.up) return undefined; if (o.kind === 'burst' || o.move === 'burst') { this.loose(dx, dz, 5.5); return undefined; }
    if (this.open > 0 || a.act?.react || !this.front(dx, dz, -.25) || o.over || o.move === 'dive' || o.effect === 'pin' || from.p[1]-a.p[1] > 1.3) return undefined;
    const heavy = o.kind !== 'light', wild = idle(o) && from === S.H; return this.wear(from, dx, dz, wild ? .14 : heavy ? 1.3 : o.beat ? .85 : .2, heavy);
  }
  // a blow on the door. Is it the last one, it goes, and the arms that held it with it
  wear(from, dx, dz, much, heavy) {
    const S = this.S, a = this.a; this.guard -= much; a.v[0] += dx*(heavy ? 2.2 : .5); a.v[2] += dz*(heavy ? 2.2 : .5); V0[0] = a.p[0]-dx*.6; V0[1] = a.p[1]+1.15; V0[2] = a.p[2]-dz*.6; S.W.fx?.spark?.('parry', V0, [-dx, .3, -dz], 'choir'); S.W.emit('clang', { p: [V0[0], V0[1], V0[2]], force: heavy ? .9 : .45, actor: a }); if (from === S.H) { from.shake?.(heavy ? .22 : .1, [-dx, 0, -dz]); if (!this.S.W.freeze) S.W.freeze = .03; } S.W.ai.brain.spot(a);
    if (this.guard <= 0) { this.guard = .01; this.loose(dx, dz, 3); S.C.stagger(a, 1.1, dx, dz, 'mid', .8); return true; } return false;
  }
  // the door is in the way of everything that comes from the front. The big shot shakes it like a heavy blow, a beam held on it heats it until nobody can hold it, a dart only sticks out of it
  tooled(from, o, dx, dz) {
    if (!this.up || this.open > 0 || this.a.act?.react || !this.front(dx, dz, -.25) || from.p[1]-this.a.p[1] > 2.4) return undefined; if (o.by === 'charge') return this.wear(from, dx, dz, 1.6, true); if (o.by === 'dart') { this.ping(dx, dz, 1.15, .15); return false; }
    if (o.by !== 'beam') { this.guard -= .16; this.ping(dx, dz, 1.15, .3); } else { this.guard -= .32; this.x = Math.min(1, this.x+.09); this.S.W.fx?.spark?.('scrape', [this.a.p[0]-dx*.6, this.a.p[1]+1.1, this.a.p[2]-dz*.6], [-dx, .4, -dz], 'choir'); }
    if (this.guard > 0) return false; if (o.by === 'beam') this.S.say(this.a, ['Hot! Hot! Take it, take it!', 'My hands. My door.'], 2); this.guard = .01; this.loose(dx, dz, 2); this.S.C.stagger(this.a, 1.1, dx, dz, 'mid', .7); return true;
  }
  parried(H, m, perfect) { this.open = perfect ? 3.4 : 2.4; return false; }
  roped() { if (this.up) { const H = this.S.H.p, a = this.a.p, d = len(H[0]-a[0], H[2]-a[2]) || 1; this.loose((H[0]-a[0])/d, (H[2]-a[2])/d, 7); } }
  loose(dx, dz, v) { if (!this.up) return; this.guard = 0; this.hold = ''; this.place(M); V0[0] = dx*v; V0[1] = 3; V0[2] = dz*v; this.S.W.crews.litter('door', M, V0); this.S.W.emit('clang', { p: [M[12], M[13], M[14]], force: 1, actor: this.a }); }
  live(dt) { if (this.x > 0) this.x = Math.max(0, this.x-dt*.35); this.hold = this.up && this.open <= 0 ? 'hold_door' : ''; const a = this.a; if (!this.up && this.free && a.hp < a.maxHp*.3 && this.fighting && this.S.rand() < .006) this.yield('hands', ['No door, no gate. Fine. Walk through.', 'You can cross. Tell nobody.']); }
  lost() { if (this.up) this.loose(0, 0, 0); }
  // the door goes where the hands are, and leans with what they do
  place(o) {
    const a = this.a, r = a.act; this.joint('handL', L0, .07); this.joint('handR', R0, .07); this.axis('chest', 2, X0); let yaw = Math.atan2(X0[0], X0[2]), pitch = clamp(-X0[1]*.5, -.5, .5), x = (L0[0]+R0[0])/2, y = (L0[1]+R0[1])/2, z = (L0[2]+R0[2])/2;
    if (r?.name === 'crew_doordrop' && !r.react) { const e = (y-a.p[1]-a.h*.72)/.55; pitch = e > 0 ? -Math.min(1.25, e*1.3) : Math.min(1.35, -e*1.5); } else if (this.open > 0 || r?.react) { yaw = a.yaw+1.15; pitch = .1; x = L0[0]; y = L0[1]+.05; z = L0[2]; }
    const s = Math.sin(yaw), c = Math.cos(yaw), q = Math.sin(pitch), w = Math.cos(pitch); y = Math.max(y-.08, a.p[1]+.66*w+.08); o[0] = c; o[1] = 0; o[2] = -s; o[3] = 0; o[4] = s*q; o[5] = w; o[6] = c*q; o[7] = 0; o[8] = s*w; o[9] = -q; o[10] = c*w; o[11] = 0; o[12] = x+s*.12; o[13] = y; o[14] = z+c*.12; o[15] = 1; return o;
  }
  carry(P) { if (this.up) P.put('door', this.place(M), 0, COAL, .8+.5*this.S.W.beat.pulse+5*this.x); }      // x: how hot it is
}
// a lamp weight on four metres of chain
const HOT = [6, 3, .8], LINKS = 15, W0 = [0, 0, 0];
class Chainhand extends Mind {
  born() { this.guard = 1; this.x = 0; this.p[0] = this.a.p[0]; this.p[1] = this.a.p[1]+.8; this.p[2] = this.a.p[2]; this.z = .55; }      // x: how far round the weight has gone, z: how far out it is, p: where it is
  options(a) { return this.guard > 0 ? NONE : super.options(a); }
  live(dt) {
    const a = this.a, S = this.S, r = a.act; if (this.st === 'pulled') { this.set(''); S.C.throwBody(a, this.w, 1.8, this.x, this.z); return; } this.joint('handR', H0, .08); const own = r?.move?.own; if (this.guard > 0) { if (!(own && r.name === 'crew_hook' && r.left < .16)) { const spin = own ? 5+9*clamp(1-r.left/r.wind) : a.mode === 'fight' ? 5.5 : 1.2, R = own && r.name !== 'crew_hook' ? .6+(r.move.reach-.7)*clamp((r.move.swing*1.6-r.left)/(r.move.swing*1.6)) : a.mode === 'fight' ? .62 : .12, up = own ? r.name === 'crew_lowchain' ? .28 : 1.35 : a.mode === 'fight' ? .75 : .45; this.x += spin*dt; this.z += (R-this.z)*Math.min(1, dt*(own ? 14 : 5)); const cx = own && r.name !== 'crew_hook' ? a.p[0] : H0[0], cz = own && r.name !== 'crew_hook' ? a.p[2] : H0[2], k = Math.min(1, dt*18); this.p[0] += (cx+Math.sin(this.x)*this.z-this.p[0])*k; this.p[1] += (a.p[1]+up-this.p[1])*Math.min(1, dt*8); this.p[2] += (cz+Math.cos(this.x)*this.z-this.p[2])*k; } }
    if (!this.fighting || !this.free || this.guard <= 0 || this.wait > 0 || !this.sees() || Math.abs(a.p[1]-S.H.p[1]) > 1.4) return; const d = this.far(), name = d > 5.2 && d < 8.8 ? 'crew_hook' : d > 1.4 && d < 4.8 ? S.rand() < .4+(a.lastMove === 'crew_whirl' ? .4 : 0) ? 'crew_lowchain' : 'crew_whirl' : ''; if (name && S.turn(this) && S.C.attack(a, name)) this.wait = 2.6-this.level*.22; else if (d <= 1.4) this.wait = .5;
  }
  move() { return this.guard > 0 && this.far() < 2.4 && this.wait < 1.4 ? this.S.flee(this.a, 2.6) : false; }      // he needs room for it
  advance(act, dt) {
    if (!act.move.own) return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, act.name === 'crew_hook' ? .24 : .5, 5)) { this.still(dt); if (act.name === 'crew_hook' && act.left < .16) this.throwTo(act, 1-act.left/.16); this.slide(dt); return true; }
    this.still(dt); this.slide(dt); if (a.act !== act) return true; const s = -act.left, dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1, dy = H.p[1]-a.p[1];
    if (act.name === 'crew_hook') { this.throwTo(act, s < .1 ? 1 : Math.max(0, 1-(s-.1)*2.4)); if (!act.met && s < m.active+dt) { const w = Math.abs(dx*act.dz-dz*act.dx), f = dx*act.dx+dz*act.dz; if (w < .55 && f > 0 && f < m.reach+.4 && Math.abs(dy) < 1.2) { act.met = true; S.C.contact(a, H, act, m); } } }
    else if (!act.met && s < m.active && d < m.reach && d > 1.25 && Math.abs(dy) < (m.hop ? .45 : 1.3)) { act.met = true; const ox = act.dx, oz = act.dz; act.dx = dx/d; act.dz = dz/d; S.C.contact(a, H, act, m); act.dx = ox; act.dz = oz; }      // closer than the chain there is nothing to be hit by
    if (a.act === act && act.left < -(m.active+m.recover)) { act.missed = true; this.end(); } return true;
  }
  throwTo(act, k) { const a = this.a, R = act.move.reach*k; this.joint('handR', H0, .08); this.p[0] = H0[0]+act.dx*R; this.p[1] = H0[1]+(1.1+a.p[1]-H0[1])*k; this.p[2] = H0[2]+act.dz*R; }
  // caught: it is wound round his arm now, and he pulls
  parried(H, m, perfect) { const a = this.a; if (m.name !== 'crew_hook') return false; this.guard = 0; this.open = 2.4; const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; this.set('pulled'); this.x = dx/d; this.z = dz/d; this.w = clamp(d*1.15, 4, 9); this.S.say(a, ['Hey. Hey! That is mine!'], 2); return false; }
  carry(P) { if (this.guard <= 0) return; const a = this.a; if (a.dead) return; this.joint('handR', H0, .08); const dx = this.p[0]-H0[0], dy = this.p[1]-H0[1], dz = this.p[2]-H0[2], L = Math.sqrt(dx*dx+dy*dy+dz*dz), n = Math.min(LINKS*3, Math.max(5, Math.round(L/.058))), sag = Math.max(0, .35-L*.05), yaw = Math.atan2(dx, dz); for (let i = 0; i < n; i++) { const k = (i+.5)/n; const N = P.N; N[0] = H0[0]+dx*k; N[1] = H0[1]+dy*k-Math.sin(k*Math.PI)*sag; N[2] = H0[2]+dz*k; N[3] = yaw; N[4] = 1.571-Math.atan2(dy, len(dx, dz))+Math.cos(k*Math.PI)*sag; N[5] = 0; N[6] = 1; N[7] = 0; P.set('link', null); } P.at('lampweight', this.p[0], this.p[1], this.p[2], this.x, 0, 0, 1, HOT, a.act?.move ? 2.2 : .8); }
  signs(L) { const r = this.a.act; if (!r?.move?.own || r.left < -.1) return; const k = Math.min(1, r.t*4), f = 1-Math.max(0, r.left)/r.wind; if (r.name === 'crew_hook') L.lane(this.a.p, Math.atan2(r.dx, r.dz), r.move.reach, .4, YES, k, f); else { L.ring(this.a.p, r.move.reach, NO, k, f); L.ring(this.a.p, 1.25, NO, k*.4, 0); } }
}
// heat that stays
const FLAME = [1, .34, .07], N0 = [0, 0, 0], D0 = [0, 0, 0], JET = { len: 3.6, r: .16, wide: 1.2, color: [1, .42, .10] };
class Stoker extends Mind {
  born() { this.guard = 1; this.n = 0; }                                            // guard: the tank still holds, n: small knocks it has taken
  options(a) { return this.guard > 0 && this.far() > 1.5 ? NONE : super.options(a); }
  live() {
    const a = this.a, S = this.S; if (this.st === 'vent') { this.set(''); a.hp = Math.max(1, a.hp-24); S.C.throwBody(a, 6.5, 3.2, Math.sin(a.yaw), Math.cos(a.yaw)); return; } if (!this.fighting || !this.free || this.guard <= 0 || this.wait > 0 || !this.sees()) return; const d = this.far(); if (d > 1.2 && d < 4.3 && Math.abs(a.p[1]-S.H.p[1]) < 1.4 && S.turn(this) && S.C.attack(a, 'crew_burn')) this.wait = 3.1-this.level*.25;
  }
  advance(act, dt) {
    if (act.name !== 'crew_burn') return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .22, 4)) { this.still(dt); this.slide(dt); return true; }
    this.still(dt); this.slide(dt); if (a.act !== act) return true; const s = -act.left; if (s < m.active) { this.joint('handL', N0, .12); D0[0] = act.dx; D0[1] = -.10; D0[2] = act.dz; S.W.fx?.jet?.(N0, D0, 1-.3*s/m.active, JET); if (this.mark !== act) { this.mark = act; for (let i = 1; i <= (this.level > 2 ? 2 : 1); i++) { X1[0] = a.p[0]+act.dx*(.9+i*1.15); X1[1] = a.p[1]; X1[2] = a.p[2]+act.dz*(.9+i*1.15); S.patch(X1, .95, 4.5+this.level*.5, a); } }
      const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (!act.met && d < m.reach && Math.abs(H.p[1]-a.p[1]) < 1.3 && (dx*act.dx+dz*act.dz)/d > Math.cos(m.arc)) { act.met = true; S.C.contact(a, H, act, m); } }
    if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true;
  }
  struck(from, o, dx, dz) { if (this.guard <= 0) { if (this.open > 0) this.S.boost(o, 1.4); return undefined; } if (!this.front(dx, dz, .35)) { if (o.kind !== 'light' || ++this.n >= 3) this.vent(); } return undefined; }
  vent() { const S = this.S, a = this.a, s = Math.sin(a.yaw), c = Math.cos(a.yaw); this.guard = 0; this.open = 3; const p = [a.p[0]-s*.3, a.p[1]+1.2, a.p[2]-c*.3]; S.W.fx?.burst?.(p, 2.4); S.W.light.flash({ p, color: [1, .7, .4], r: 9, power: 22, life: .3 }); S.W.emit('clang', { p, force: 1, actor: a }); S.say(a, ['The tank! Not the tank!'], 2); for (const b of S.list) { const q = b.a; if (q === a || q.dead) continue; const dx = q.p[0]-a.p[0], dz = q.p[2]-a.p[2], d = len(dx, dz) || 1; if (d < 3.4) S.C.strike(S.H, q, { move: 'steam', damage: 10, push: 6, lift: 2.4, stun: 1, kind: 'heavy', effect: 'down', quiet: true }, dx/d, dz/d); } this.set('vent'); }
  signs(L) { const r = this.a.act; if (r?.name === 'crew_burn' && r.left > -.5) L.fan(this.a.p, Math.atan2(r.dx, r.dz), r.move.reach, r.move.arc, NO, Math.min(1, r.t*4), 1-Math.max(0, r.left)/r.wind); if (this.guard > 0) { this.axis('chest', 2, X0); this.joint('chest', C1); L.dot(C1[0]-X0[0]*.24, C1[1], C1[2]-X0[2]*.24, .30, FLAME, .6); } }
  carry(P) { const a = this.a; if (!a.body) return; this.axis('chest', 2, X0); this.joint('chest', C1); const y = Math.atan2(X0[0], X0[2]), p = Math.asin(clamp(-X0[1], -1, 1)); P.at('tank', C1[0]-X0[0]*.21, C1[1]-.03, C1[2]-X0[2]*.21, y, p, 0, 1, HOT, this.guard > 0 ? 1.2 : 0); if (!a.dead) held(this, P, 'nozzle', HOT, this.guard > 0 ? 1 : 0, 'L'); }
}
const X1 = [0, 0, 0], C1 = [0, 0, 0];
// two horns. While they play the others do not feel what hits them
const LOUD = [1, .55, .18];
class Barker extends Mind {
  born() { this.x = 0; this.wait = 1; }                                              // x: how loud, 0..1
  get playing() { return this.x > .5; }
  live(dt) {
    const a = this.a, S = this.S, on = this.fighting && this.shown <= 0 && !(a.stun > 0) && !a.act?.react && this.guard <= 0; if (this.guard > 0) this.guard -= dt; this.x += ((on ? 1 : 0)-this.x)*Math.min(1, dt*(on ? 1.4 : 12)); if ((this.w -= dt) < 0) { this.w = .25; for (const c of S.list) { const b = c.a; if (b === a || c.kind === 'barker') continue; b.crew.loud = this.playing && !b.dead && len(b.p[0]-a.p[0], b.p[2]-a.p[2]) < 13 ? .75 : 0; } }
    if (this.fighting && this.free && this.wait <= 0 && this.sees() && this.far() < 4.6 && S.turn(this) && S.C.attack(a, 'crew_blare')) this.wait = 3.2; else if (this.group && this.group.left < 2 && this.free && this.fighting && S.rand() < dt*.3) this.yield('hands', ['I will turn it down. See? Off.', 'Nobody left to play for.']);
  }
  move() { return this.far() < 6 && this.wait > 1 ? this.S.flee(this.a, 3) : false; }
  advance(act, dt) { if (act.name !== 'crew_blare') return false; const S = this.S, a = this.a, m = act.move, H = act.target; if (this.count(act, dt, .25, 5)) { this.still(dt); this.slide(dt); return true; } this.still(dt); this.slide(dt); if (a.act !== act) return true; const dx = H.p[0]-a.p[0], dz = H.p[2]-a.p[2], d = len(dx, dz) || 1; if (this.mark !== act) { this.mark = act; S.W.fx?.bend?.([a.p[0]+act.dx*2, a.p[1]+1.3, a.p[2]+act.dz*2], 2.6, .3, .7); S.W.emit('blare', { p: a.p, actor: a }); } if (!act.met && -act.left < m.active && d < m.reach && Math.abs(H.p[1]-a.p[1]) < 1.6 && (dx*act.dx+dz*act.dz)/d > Math.cos(m.arc)) { act.met = true; S.C.contact(a, H, act, m); } if (a.act === act && act.left < -(m.active+m.recover)) this.end(); return true; }
  burst(e) { if (e?.p && len(e.p[0]-this.a.p[0], e.p[2]-this.a.p[2]) < (e.r ?? 5)+1) this.guard = 9; }
  lost() { this.leave(); } leave() { for (const c of this.S.list) c.loud = 0; }
  signs(L) { const a = this.a, r = a.act; if (r?.name === 'crew_blare' && r.left > -.1) L.fan(a.p, Math.atan2(r.dx, r.dz), r.move.reach, r.move.arc, NO, Math.min(1, r.t*4), 1-Math.max(0, r.left)/r.wind); if (this.x > .1) { const f = this.S.W.beat.phase; L.ring(a.p, 1+f*7, LOUD, this.x*.45*(1-f), 0); } }
  carry(P) { const a = this.a; if (!a.body) return; this.axis('chest', 2, X0); this.axis('chest', 0, C1); this.joint('chest', H0); const y = Math.atan2(X0[0], X0[2]), k = 1+.10*this.x*this.S.W.beat.pulse; for (let i = -1; i < 2; i += 2) P.at('horn', H0[0]+C1[0]*.21*i-X0[0]*.05, H0[1]+C1[1]*.21*i+.21, H0[2]+C1[2]*.21*i-X0[2]*.05, y+.12*i, -.1, 0, k, HOT, this.x*1.6); }
}
return { Gate, Chainhand, Stoker, Barker };
})();

// Ostler Contract: people who do this for a day rate, with gear that is better than they are.
export const { Breacher, Longeye, Mender, Bracket } = (() => {
const L0 = [0, 0, 0], R0 = [0, 0, 0], M = new Float32Array(16), V0 = [0, 0, 0], HEAT = [6, 1.1, .5], SPEED = 12.5;
class Breacher extends Mind {
  options() { return NONE; }                                                        // he does not wait in the ring: it is a run, or nothing
  born() { this.guard = 2; }                                                        // walls the ram survives
  live(dt) {
    const a = this.a, S = this.S; if (this.x > 0) this.x -= dt; if (!this.fighting || !this.free || !this.sees() || Math.abs(a.p[1]-S.H.p[1]) > 1.3) return; const d = this.far();
    if (d < 2.6 && this.x <= 0 && this.wait <= 0 && S.turn(this)) { if (S.C.attack(a, 'crew_elbow')) this.wait = 1.1; return; }
    if (this.guard > 0 && this.wait <= 0 && d > 5 && d < 15 && S.clear(a.p, S.H.p) && S.turn(this)) { if (S.C.attack(a, 'crew_charge')) this.wait = 3.4-this.level*.25; }
  }
  move() { const d = this.far(); if (this.guard <= 0) return false; if (this.x > 0 && d < 6.5) return this.S.flee(this.a, 4.4); if (d < 5.2 && this.wait > .2 && this.wait < 2.2) return this.S.flee(this.a, 2.4); return false; }      // makes room for the next run
  landed(e) { if (this.guard > 0 && this.a.act?.name === 'crew_elbow') { this.x = 1.8; this.wait = 0; } }      // the elbow that lands makes the room he needs: x is the time he has to get back for the run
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
class Longeye extends Mind {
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
class Mender extends Mind {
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
class Bracket extends Mind {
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
return { Breacher, Longeye, Mender, Bracket };
})();

// The Unlit: they put lamps out for a living, and have forgotten what the light is for. They strike between the beats.
export const { Veil, Thread, Twice, Shade, Snuffer } = (() => {
const H0 = [0, 0, 0], T0 = [0, 0, 0], A0 = [0, 0, 0], B0 = [0, 0, 0], EDGE = [.5, 2.2, 3];
class Veil extends Mind {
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
class Thread extends Mind {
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
class Twice extends Mind {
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
class Shade extends Mind {
  options() { return NONE; }
  live(dt) { const a = this.a, S = this.S, m = this.mate; if (!m || m.a.gone || m.a.dead) { this.pop(); return; } this.fade = Math.max(.16+.08*Math.sin(this.t*17), this.fade-dt*3); a.faded = this.fade; if (this.fighting && this.free && this.wait <= 0 && this.far() < 4.2 && this.S.busy() < 2) { a.lastMove = ''; if (S.C.attack(a, 'crew_twicecut', PRETEND)) this.wait = 1.8+S.rand()*1.6; } }
  struck() { this.pop(); return true; }
  pop() { const a = this.a; if (this.gone) return; this.gone = 'light'; const p = [a.p[0], a.p[1]+1, a.p[2]]; this.S.W.fx?.spark?.('light', p, [0, 1, 0], 'choir'); this.S.W.light.flash({ p, color: [.6, .7, 1], r: 5, power: 9, life: .16 }); this.S.drop(this); }
  carry(P) { held(this, P, 'shard', EDGE, this.a.act?.move ? 2 : .2); }
}
// thirsty for light
const DRUNK = [1, .74, .30], ROPE = { p: null };
class Snuffer extends Mind {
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
return { Veil, Thread, Twice, Shade, Snuffer };
})();

// The Nine Stairs: a school of nine floors with one teacher on each. They came down to see whether the stories about you are true.
export const { Answer, Anchor, Reel, Longstaff } = (() => {
const H0 = [0, 0, 0], PALM = [1, .95, .82];
class Answer extends Mind {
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
class Anchor extends Mind {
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
class Reel extends Mind {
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
class Longstaff extends Mind {
  options(a) { const l = super.options(a); if (l === NONE) return l; return this.far() < 1.95 ? this.S.sub('longstaff', 'near', NEAR) : a.lastMove === 'crew_staff' && this.level > 1 ? this.S.sub('longstaff', 'sweep', o => o.name === 'crew_staffsweep') : this.S.sub('longstaff', 'away', AWAY); }
  move() { return this.far() < 1.9 && this.wait <= 0 && this.S.rand() < .5 ? this.S.flee(this.a, 2.6) : false; }
  live() { const a = this.a; this.hold = this.open > 0 ? '' : 'hold_staff'; if (a.hp < a.maxHp*.13 && !a.act && a.grounded) this.yield('bow', ['Inside the staff. Everybody stops outside the staff.', 'Then I have nothing further to say, and I say it gladly.']); }
  parried(H, m, perfect) { this.open = m.name === 'crew_openhand' ? perfect ? 3.2 : 2.4 : perfect ? 1.8 : 1.0; return false; }
  struck(from, o) { if (this.open > 0) this.S.boost(o, 1.25); return undefined; }
  carry(P) { if (this.a.dead && !this.gone) return; P.put('staff', between(this, SM, 0, 0), 0, null, 0); }
  lost() { if (!this.gone) { between(this, SM, 0, 0); UP[1] = 1.5; this.S.W.crews.litter('staff', SM, UP); } }
}
const UP = [0, 1.5, 0];
return { Answer, Anchor, Reel, Longstaff };
})();

// Freelancers: clever people who sell what they build to whoever asks, and tonight somebody asked for you.
export const { Hive, Fuse, Jammer, Downdraft, Ferro } = (() => {
const C0 = [0, 0, 0], X0 = [0, 0, 0], AMBER = [6, 3.2, .7], BLUE = [1.2, 5, 7], FULL = 8, STEP = [1, 1, 1, 2, 2];
class Hive extends Mind {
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
class Fuse extends Mind {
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
class Jammer extends Mind {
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
class Downdraft extends Mind {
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
class Ferro extends Mind {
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
return { Hive, Fuse, Jammer, Downdraft, Ferro };
})();
