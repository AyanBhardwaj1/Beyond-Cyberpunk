// What happens to someone who is hit: stagger, trip, flight, walls, other people, the ground, getting up, being caught.
// While actor.act is set combat owns that actor. Choir actors are moved here with moveActor; the hero module integrates H.v itself.
import { Act } from './acts.js';
import { moveActor } from '../engine/solid.js';
import { clamp, wrap } from '../engine/math.js';
import { MOVES, REACTIONS, FIGURES } from './moves.js';
const len = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);      // Math.hypot makes garbage on every call
const G = 21, UP = { hurt_front: 1, hurt_back: 1, hurt_left: 1, hurt_right: 1, falter: 1, parried: 1, dazzled: 1, rise: 1 }, FALLS = { thrown: 1, lying: 1, out: 1, rise: 1 };
export const standing = a => !a.act || !a.act.react || UP[a.act.name] === 1;
export const lying = a => a.act?.name === 'lying', pinned = a => a.act?.pinned === true;
const floored = a => a.act?.name === 'lying' || a.act?.name === 'splat';

// where the limb that strikes is, sideways of the middle of whoever it meets, and how high. Asked at contact, only for a blow he makes himself with one hand or foot
const LIMB = { handR: ['handR', 'handL'], handL: ['handL', 'handR'], footR: ['footR', 'footL'], elbowR: ['foreR', 'foreL'], kneeR: ['shinR', 'shinL'], footL: ['footL', 'footR'], elbowL: ['foreL', 'foreR'], kneeL: ['shinL', 'shinR'] }, met = { side: 0, up: 0, on: false };
const limbAt = (from, to, o, dx, dz) => { met.on = false; const act = from?.act, b = from?.body, n = LIMB[act?.move?.limb]; if (!n || !b || act.name !== o.move) return met; const j = b.index[n[act.mirror ? 1 : 0]]; if (j === undefined) return met; b.evaluate();
  const c = Math.cos(from.yaw), s = Math.sin(from.yaw), k = from.scale ?? 1, lx = b.wp[j*3]*k, lz = b.wp[j*3+2]*k, x = from.p[0]+lx*c+lz*s-to.p[0], z = from.p[2]+lz*c-lx*s-to.p[2]; if (x*x+z*z > .55*.55) return met;      // still on its way (a leap): the middle will do
  met.side = clamp(z*dx-x*dz, -.24, .24); met.up = from.p[1]+b.wp[j*3+1]*k-to.p[1]; met.on = true; return met; };
const SPOT = { high: .82, mid: .64, low: .18 };      // where a blow meets the body, in parts of its height
export function createReact(W, C) {
  C.numb = 0;
  const weightOf = a => a.weight ?? FIGURES[a.figure]?.weight ?? 1, isHero = a => a === W.hero;

  // start a reaction. secs overrides the table; dir is the way the force went (unit x, z)
  // machines (actor.foe, src/foes) are never posed, thrown or laid down like people: their controller hears about it and decides
  const machine = {}, tellFoe = (a, name, secs, dx, dz, speed) => { a.foe.react?.(name, secs, dx, dz, speed); return machine; };
  C.react = (a, name, secs, dx = 0, dz = 0, face) => { if (a.foe) return tellFoe(a, name, secs, dx, dz);
    const old = a.act, front = FALLS[name] && (face ?? old?.face ?? 1) < 0; const q = a.act = new Act(); q.react = true; q.name = name; q.clip = name === 'hurt_right' ? 'hurt_left' : front ? name+'_front' : name; q.mirror = name === 'hurt_right'; q.face = face ?? old?.face ?? 1; q.secs = secs ?? REACTIONS[name].secs; q.dx = dx; q.dz = dz; q.y0 = old?.react && old.y0 !== undefined && !a.grounded ? old.y0 : a.p[1];
    a.seams = a.seams0 ?? 1; a.state = isHero(a) ? 'down' : name; C.pose.start(a, a.act, (name === 'lying' || name === 'out' ? .12 : name === 'rise' || name === 'swung' ? .1 : .05)*(a.figure === 'choir_lantern' ? 2 : 1)); return a.act;   // the tall lamp swings after them instead of snapping over
  };
  const side = (a, dx, dz) => { const r = wrap(Math.atan2(-dx, -dz)-a.yaw); return Math.abs(r) < .9 ? 'hurt_front' : Math.abs(r) > 2.25 ? 'hurt_back' : r > 0 ? 'hurt_left' : 'hurt_right'; };
  // place: high, mid or low. force: 0..1. The clip gives the direction in four steps; the exact direction and the place are laid over it by pose.js
  C.stagger = (a, secs, dx, dz, place = 'high', force = .5) => { if (a.foe) return tellFoe(a, 'hurt_front', secs, dx, dz); a.stun = Math.max(a.stun ?? 0, secs); const r = C.react(a, side(a, dx, dz), secs, dx, dz); return give(a, r, dx, dz, place, force); };
  const give = (a, r, dx, dz, place, force) => { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); r.gx = dx*c-dz*s; r.gz = dx*s+dz*c; r.place = place; r.force = force; r.twist = ((W.frame*7+W.actors.indexOf(a)*5)%11)/5.5-1; return r; };
  // knock off the feet: speed along (dx, dz), lift up
  C.throwBody = (a, speed, lift, dx, dz, bowl) => { if (a.foe) return tellFoe(a, 'thrown', undefined, dx, dz, speed); const w = weightOf(a); a.v[0] = dx*speed/w; a.v[2] = dz*speed/w; a.v[1] = lift > 0 ? lift/Math.sqrt(w) : lift; if (lift > 0) a.grounded = false; const back = a.act?.react && !UP[a.act.name] ? a.act.face : Math.abs(wrap(Math.atan2(-dx, -dz)-a.yaw)) < 1.75 ? 1 : -1, r = C.react(a, 'thrown', undefined, dx, dz, back); r.bowl = bowl ? [a] : null; if (speed > .5) r.aim = back > 0 ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz); a.stun = 1; return r; };

  // ---- one hit on a Choir member (or civilian, who are only ever pushed). o: { move, damage, push, lift, stun, kind, effect, beat, p }
  C.strike = (from, to, o, dx, dz) => {
    if (to.dead || to.act?.name === 'held' || to.act?.name === 'hoisted') return false; if (to.foe) return to.foe.struck?.(from, o, dx, dz) ?? false;
    const own = to.crew?.struck?.(from, o, dx, dz); if (own !== undefined) return own;      // true: it met them, false: it did not. undefined: the usual rules
    const w = weightOf(to), beat = o.beat ? 1.5 : 1, heavy = o.kind !== 'light', floor = floored(to); let dmg = (o.damage ?? 0)*beat*(o.scale ?? 1); const stun = (o.stun ?? .4)*(o.beat ? 1.25 : 1);
    if (to.team !== 'choir') { to.v[0] += dx*2; to.v[2] += dz*2; return false; }
    // heavy figures keep going through light hits until their balance is gone
    // One nerve: hits that ignore the beat are felt by all of them, and they harden against the next. A hit on the beat, or a parry, clears it
    const light = !heavy && o.effect !== 'pin', numb = from === W.hero && !o.beat && !o.quiet ? C.numb : 0; dmg *= 1-(light ? .6 : .35)*numb; if (from === W.hero) { if (o.beat) C.numb = Math.max(0, C.numb-.5); else if (light && !o.quiet) C.numb = Math.min(1, C.numb+.13); }
    const limit = Math.max(FIGURES[to.figure]?.poise ?? 0, (to.firm ?? 0)*3); to.poise = (to.poise ?? 0)+stun*(heavy ? 1.1 : .55)*(from === W.hero ? from.suit?.breaks ?? 1 : 1); const firm = limit > 0 && to.poise < limit && !(to.act?.react && UP[to.act.name] && to.act.name !== 'rise') && o.effect !== 'pin' || (numb > .55 && to.act?.move && to.act.left > 0);
    if (firm) dmg *= .85; if (to.act?.react && (to.act.name === 'dazzled' || to.act.name === 'parried')) dmg *= 1.25;
    to.hp -= dmg; to.flash = heavy ? .20 : .11; to.hurtAt = W.time; if (from === W.hero) to.alert = Math.max(to.alert ?? 0, 1);
    const q = o.p ? met : limbAt(from, to, o, dx, dz), off = !o.p && q.on ? q.side : 0, tall = to.h ?? 1.72, usual = tall*(o.low ? .18 : SPOT[o.place] ?? .68), rim = Math.sqrt(Math.max(.01, (to.r ?? .34)**2-off*off)),
      p = o.p ?? [to.p[0]-dx*rim-dz*off, to.p[1]+(q.on ? clamp(q.up, usual-tall*.16, usual+tall*.12) : usual), to.p[2]-dz*rim+dx*off], out = to.hp <= 0;      // on the skin, not inside the chest
    if (out) { to.dead = true; to.hp = 0; } let e = o.effect ?? 'stagger'; if (out && (e === 'stagger' || e === 'trip')) e = 'down';
    if (firm && !out) { if (heavy || !to.act) C.shove(to, dx, dz, (o.push ?? 0)*.35/w); if (heavy && !(to.act?.move)) C.stagger(to, .35, dx, dz, o.place, .4); }
    else {
      if (limit) to.poise = 0;
      if (e === 'pin') { to.v[0] = to.v[2] = 0; const r = C.lay(to, out, dx, dz, undefined, out ? 'asleep' : undefined); if (!out) { r.pinned = true; r.secs = .5; to.stun = .9; } }
      else if (e === 'stagger' && !floor && to.grounded !== false) { to.v[0] = dx*(o.push ?? 2)/w; to.v[2] = dz*(o.push ?? 2)/w; C.stagger(to, stun/Math.sqrt(w), dx, dz, o.place, clamp(.16+(o.damage ?? 10)/26, .3, 1)); }
      else if (e === 'trip' && to.grounded !== false && limit === 0) { to.v[0] = dx*1.6; to.v[2] = dz*1.6; to.stun = stun; C.react(to, 'tripped', .5, dx, dz, 1).aim = Math.atan2(-dx, -dz); }
      else if (e === 'trip') { to.v[0] = dx*2/w; to.v[2] = dz*2/w; C.stagger(to, stun/Math.sqrt(w), dx, dz, 'low', .7); }
      else if (e === 'launch' || (e === 'stagger' && !floor)) { const r = C.throwBody(to, o.push ?? 1, Math.max(o.lift ?? 3, 2.6), dx, dz); r.float = .5; }
      else C.throwBody(to, Math.max(o.push ?? 4, out ? 4.5 : 0), o.lift ?? 2.5, dx, dz, e === 'fling' || out);
    }
    if (to.act?.react) { if (off && to.act.force) to.act.twist = clamp(off/.16, -1, 1); to.act.by = from; to.act.at = p; to.act.vault = o.over === true; } C.impact(from, to, o, p, dx, dz, dmg, out);
    if (out) C.finish(to, from, p);
    return true;
  };
  C.shove = (a, dx, dz, s) => { a.v[0] += dx*s; a.v[2] += dz*s; };
  // hit-stop, shake, light and the event, all from one place so weight stays consistent
  C.impact = (from, to, o, p, dx, dz, dmg, out) => {
    const heavy = o.kind !== 'light', w = clamp((o.damage ?? dmg)/28), k = (heavy ? .042+.05*w : .014+.05*w)+(o.beat ? .014 : 0)+(out ? .03 : 0),      // hit stop, shake and light grow with the blow: a palm holds two frames, a throw five
      mine = from === W.hero || to === W.hero; if (o.quiet !== true && mine) { W.freeze = Math.max(W.freeze, k); W.hero.shake?.((heavy ? .18+.2*w : .06+.16*w)+(o.beat ? .06 : 0), [dx, heavy ? -.25 : 0, dz]); }
    W.light.flash({ p: [p[0], p[1], p[2]], color: o.beat ? [1, .72, .34] : [1, .55, .22], r: heavy ? 7 : 4.5, power: heavy ? 9+9*w : 4+7*w, life: heavy ? .15 : .09 });
    W.emit('hit', { from, to, damage: dmg, kind: o.kind ?? 'light', p, dir: [dx, 0, dz], beat: !!o.beat, move: o.move ?? '', place: o.place ?? (o.low ? 'low' : 'mid'), force: w, out: !!out, numb: from === W.hero && !o.beat ? C.numb : 0 });
  };
  C.finish = (a, from, p) => { a.dead = true; a.hp = 0; W.emit('down', { actor: a, from, p }); };
  // put someone on the ground, for good or for a while
  C.lay = (a, out, dx = 0, dz = 0, face, clip) => { if (a.foe) return tellFoe(a, out ? 'out' : 'lying', undefined, dx, dz); const r = C.react(a, out || a.dead ? 'out' : 'lying', undefined, dx, dz, face); if (clip) r.clip = clip; if (!out && !a.dead) a.stun = r.secs+.4; return r; };

  const slow = (a, k, dt) => { const f = Math.exp(-k*dt); a.v[0] *= f; a.v[2] *= f; };
  const how = { gravity: .5 }, carry = (a, dt, g) => { if (isHero(a)) a.act.gravity = g; else { how.gravity = g; moveActor(W.city.solid, a, dt, how); } };
  const end = a => { const r = a.act; a.act = null; if (isHero(a)) a.state = a.grounded ? 'ground' : 'air'; else a.state = ''; if (r.name === 'dazzled') a.blind = 0; a.stun = 0; };

  C.advanceReact = (a, dt) => {
    const r = a.act, n = r.name; r.t += dt; if (r.aim !== undefined) a.yaw += wrap(r.aim-a.yaw)*Math.min(1, dt*16);
    if (n === 'swung' && W.hero?.act?.target !== a) { C.lay(a, false, r.dx, r.dz); return; }         // he was taken out of the throw (respawn, a scene): nobody holds them any more
    if (r.keeper && W.hero?.act !== r.keeper) { C.lay(a, false, r.dx, r.dz); return; }                // the same for a takedown. Others who hold people (snare, scenes) set no keeper and are left alone
    if (n === 'held' || n === 'hoisted' || n === 'swung') return;                                   // the takedown places them
    if (n === 'hanging') { hang(a, r, dt); return; }
    if (n === 'out' && r.still) return;
    if (n === 'thrown') { fly(a, r, dt); return; }
    if (n === 'roped') { carry(a, dt, G); if (r.t > r.secs || r.t > 2.2) end(a); return; }                                                                   // the line decides where they go
    slow(a, n === 'lying' || n === 'out' ? (a.grounded ? 5.5 : .2) : n === 'tripped' ? 3 : 7, dt); carry(a, dt, G);
    if (!a.grounded && (r.air = (r.air ?? 0)+dt) > .16 && n !== 'out') { const sp = len(a.v[0], a.v[2]) || 1, d = a.act; C.react(a, 'thrown', undefined, a.v[0]/sp, a.v[2]/sp).y0 = d.y0; return; }
    if (a.grounded) r.air = 0;
    if (n === 'out') { if (!isHero(a) && a.grounded && r.t > .5 && len(a.v[0], a.v[2]) < .05) { r.still = true; a.v[0] = a.v[1] = a.v[2] = 0; } else if (!a.grounded && r.air > .3 && !isHero(a)) { catchFall(a, r); } return; }
    if (isHero(a) && r.t > (n === 'lying' ? .16 : .2)) r.free = true;              // he can always dash or jump out of trouble
    if (r.t < r.secs) return;
    if (n === 'tripped' || n === 'splat') { C.lay(a, false, r.dx, r.dz, 1); }
    else if (n === 'lying') { C.react(a, 'rise', isHero(a) ? .5 : undefined, r.dx, r.dz); }
    else end(a);
  };

  function fly(a, r, dt) {
    const vx = a.v[0], vz = a.v[2], vy = a.v[1]; carry(a, dt, r.float && a.v[1] < 3 ? G*r.float : G); const sp = len(vx, vz);
    // a rail he was tipped over: across the top of it and on. A crate: through it, if it is one that breaks. A wall: stop
    if (r.vault && a.wall?.box?.kind === 'rail') { const b = a.wall.box, top = b.c[1]+b.h[1]; if (top-a.p[1] < .6) { r.vault = false; a.p[1] = Math.max(a.p[1], top+.03); a.v[0] = vx; a.v[2] = vz; a.v[1] = Math.max(a.v[1], 1.2); a.p[0] += vx*dt; a.p[2] += vz*dt; return; } }
    if (a.wall && !isHero(a) && !(a.wall.box?.kind === 'crate' && sp > 3 && smash(a, vx/sp, vz/sp, r))) { const n = a.wall.n, into = -(vx*n[0]+vz*n[2]); if (into > 3.2) { const s = clamp(into/12, .25, 1); a.yaw = Math.atan2(n[0], n[2]); a.v[0] = n[0]*1.2; a.v[2] = n[2]*1.2; a.v[1] = Math.min(a.v[1], 0); a.hp -= 6+12*s; a.flash = .18; const p = [a.p[0]-n[0]*a.r, a.p[1]+1.1, a.p[2]-n[2]*a.r], out = a.hp <= 0 && !a.dead;
      C.impact(r.by ?? a, a, { kind: 'heavy', move: 'wall' }, p, -n[0], -n[2], 6+12*s, out); W.emit('slammed', { actor: a, p, n, force: s, box: a.wall.box }); if (out) C.finish(a, r.by ?? null, p); r.face = 1; C.react(a, 'splat', .3+.25*s, -n[0], -n[2]); return; } }
    // people in the way
    if (r.bowl && sp > 4) for (const b of W.actors) { if (b === a || b.team !== 'choir' || b.dead || r.bowl.includes(b) || floored(b)) continue; const ex = b.p[0]-a.p[0], ez = b.p[2]-a.p[2], q = len(ex, ez); if (q > a.r+b.r+.35 || Math.abs(b.p[1]-a.p[1]) > 1.3) continue;
      r.bowl.push(b); const ux = q > .05 ? ex/q : vx/sp, uz = q > .05 ? ez/q : vz/sp; C.strike(r.by ?? a, b, { kind: 'heavy', effect: 'down', damage: 9, push: sp*.55, lift: 2.2, stun: 1, move: 'bowled' }, ux, uz); a.v[0] *= .55; a.v[2] *= .55; }
    if (!a.grounded) { if (!isHero(a) && a.p[1] < r.y0-3.2 && a.v[1] < -4) catchFall(a, r); return; }
    if (r.t < .06) return;
    if (r.hopped !== true && vy < -5.5 && sp > 2) { r.hopped = true; a.v[1] = -vy*.22; a.v[0] = vx*.6; a.v[2] = vz*.6; a.grounded = false; return; }     // one low bounce
    if (vy < -12 && !isHero(a)) { a.hp -= 8; if (a.hp <= 0 && !a.dead) C.finish(a, W.hero, a.p); W.hero.shake?.(.2, [0, -1, 0]); }
    W.emit('floored', { actor: a, p: a.p, speed: -vy }); if (isHero(a)) { C.lay(a, false, r.dx, r.dz).secs = .42; } else C.lay(a, a.dead, r.dx, r.dz);
  }

  // a crate in the way breaks under them
  function smash(a, ux, uz, r) { const K = W.city.crate; if (!K?.find || r.smashed) return false; const c = K.find([a.p[0]-ux*.2, a.p[1], a.p[2]-uz*.2], Math.atan2(ux, uz), 1.6); if (!c || c.box !== a.wall.box) return false; const h = K.take([a.p[0]-ux*.2, a.p[1], a.p[2]-uz*.2], Math.atan2(ux, uz), 1.6); if (!h) return false; r.smashed = true; const p = [h.box.c[0], h.box.c[1], h.box.c[2]], v = [ux*6, 2.4, uz*6]; W.emit('crate', { p, v }); W.emit('noise', { p, loud: 14, kind: 'crate' }); a.hp -= 8; const out = a.hp <= 0 && !a.dead; C.impact(r.by ?? a, a, { kind: 'heavy', move: 'crate', damage: 18 }, p, ux, uz, 8, out); if (out) C.finish(a, r.by ?? null, p); K.drop(h, p, v); a.v[0] = ux*3.4; a.v[2] = uz*3.4; return true; }

  // The Catch rig was built to stop people falling. Nobody dies by gravity here: a line of light takes them, and they hang there, out of the fight.
  function catchFall(a, r) {
    const back = [-(r.dx || 0), 0, -(r.dz || 1)], top = [a.p[0], r.y0+.05, a.p[2]], S = W.city.solid; let h = null; for (const y of [-.4, -1.2, -2.2]) { h = S.ray([a.p[0], r.y0+y, a.p[2]], back, 9); if (h) break; }
    const line = h ? [h.p[0]+h.n[0]*.1, r.y0, h.p[2]+h.n[2]*.1] : top, was = a.dead, q = C.react(a, 'hanging', undefined, r.dx, r.dz); q.line = a.line = line; q.y0 = r.y0; q.rest = r.y0-3.4; if (h) a.yaw = Math.atan2(h.n[0], h.n[2]);
    if (h) { q.x = h.p[0]+h.n[0]*(a.r+.12); q.z = h.p[2]+h.n[2]*(a.r+.12); } else { q.x = a.p[0]; q.z = a.p[2]; } a.dead = true; a.hp = 0; W.emit('caught', { actor: a, p: line }); W.light.flash({ p: [a.p[0], a.p[1]+1.6, a.p[2]], color: [1, .62, .25], r: 8, power: 22, life: .5 }); if (!was) C.finish(a, W.hero, a.p);
  }
  function hang(a, r, dt) {                                                       // a soft spring at the end of the line, then still
    if (r.still) return; const f = Math.min(1, dt*5); a.p[0] += (r.x-a.p[0])*f; a.p[2] += (r.z-a.p[2])*f; a.v[1] += ((r.rest-a.p[1])*26-a.v[1]*5.5)*dt; a.v[0] = a.v[2] = 0; a.p[1] += a.v[1]*dt;
    const g = W.city.solid.ground(a.p[0], a.p[1]+1, a.p[2], 1.05); if (g) { a.p[1] = g.p[1]; a.grounded = true; a.v[1] = 0; a.line = null; C.lay(a, true, r.dx, r.dz); return; } if (r.t > 6) { r.still = true; a.v[1] = 0; }
  }
  return C;
}
