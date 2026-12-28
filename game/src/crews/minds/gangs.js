// The Tollmen: they took over a bridge, then a street, and made themselves uniforms.
import { Mind, idle, held, clamp, wrap, len, YES, NO, NONE } from './base.js';
const L0 = [0, 0, 0], R0 = [0, 0, 0], X0 = [0, 0, 0], H0 = [0, 0, 0], M = new Float32Array(16), V0 = [0, 0, 0], COAL = [2.4, .9, .15], SLAP = o => o.name === 'crew_slap', BIG = o => o.name !== 'crew_slap';
export class Gate extends Mind {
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
export class Chainhand extends Mind {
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
export class Stoker extends Mind {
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
export class Barker extends Mind {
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
