// Weather and effects. Everything here is light or water, blended over the solid picture.
//
// For other modules (all optional, all safe to call every frame):
//   W.fx.spark(kind, p, dir, team)      hit sparks: 'light' 'heavy' 'burst' 'throw' 'takedown' 'parry' 'scrape'
//   W.fx.burst(p, radius)               the hero's shockwave
//   W.fx.launch(p, power), W.fx.land(p, speed), W.fx.splash(p, amount)
//   W.fx.line(a, b, color, width)       a taut line of light for this frame (tether)
//   W.fx.bend(p, radius, life, amount)  bends the picture; does nothing with reduced motion
//   W.fx.wave(p, reach, speed, color)   a line of light that sweeps over every surface
//   For machines and tools. Ask again every step while it lasts; points are world [x, y, z], directions unit vectors, k is 0..1:
//   W.fx.trail(id, p, { w, k, life, reach, color })     a light trail behind one point
//   W.fx.jet(p, dir, k, { len, r, wide, color })        a boost flare; wide: how many times wider than high
//   W.fx.scrape(p, normal, velocity, k, id)             sparks along a wall and a hot line that cools
//   W.fx.downwash(p, k)                                 spray and rings under something that hovers
//   W.fx.disc(p, normal, r, spin, k, { color })         a thin disc of hard light
//   W.fx.beam(p, dir, reach, half, k, { color })        a floodlight, half is its half angle
//   W.fx.smoke(p, r, k, { color, seed })               a cloud that hides what is behind it, p on the ground; 16 at most
//   W.fx.arrive(p, dir, r)                              once: something breaks through the haze
//   actor hero.faded 0..1                              light bends round him; the figure itself is not drawn near 1
//   W.fx.rain = 0..1 or null            null lets the weather drift by itself
//   W.fx.sense, W.fx.gliderOpen         0..1, read only
// Heard: hit { place, force, beat, numb }, parry { how, perfect }, roped, haul, finisher, flow, weave and the older ones, see `on` below.
// Read when present: W.ai.torches, W.ai.waves, W.beat, W.combat.shield, actor.channel, and hero wing, charge, tether, near, draining, bank.
import { clamp, damp, smooth } from '../engine/math.js';
import { MAXF } from './glsl.js';
import { createLamps } from './lamps.js';
import { createSky } from './sky.js';
import { createWeather } from './weather.js';
import { createSparks, KIND } from './sparks.js';
import { createRibbons, createTrail, BRUSH as B } from './ribbons.js';
import { createGlider } from './glider.js';
import { createSoft } from './soft.js';
import { createScreen } from './screen.js';
import { createLow, STEP } from './low.js';
import { createCraft } from './craft.js';
import { createSmoke } from './smoke.js';
import { createStrikes } from './strikes.js';
import { anchor, facing, restDir } from './anchors.js';
const AMBER = [1, .42, .09], GOLD = [1, .62, .26], CYAN = [.10, .85, 1.05], IVORY = [1, .90, .72], TAU = Math.PI*2, rnd = (a = 0, b = 1) => a+(b-a)*Math.random();
const AX = [1, 0, 0], AY = [0, 1, 0], BACK = [0, 0, -1], len3 = v => Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]), far2 = (a, b) => { const x = a[0]-b[0], y = a[1]-b[1], z = a[2]-b[2]; return x*x+y*y+z*z; };

// If anything here cannot start, the game still runs, without effects.
export function createFx(W) { try { return build(W); } catch (e) { console.error('effects could not start:', e); return { off: true, rain: 0, wet: 0, sense: 0, update() {}, draw() {} }; } }
function build(W) {
  const { G } = W, { gl } = G, common = { vp: null, eye: new Float32Array(3), camR: new Float32Array(3), camU: new Float32Array(3), camF: new Float32Array(3), amb: new Float32Array(3), camV: new Float32Array(3), T: 0, fogDen: .004, pix: .002, lp: null, lc: null };
  const sky = createSky(W), lamps = createLamps(W), S = createSparks(W, common), R = createRibbons(W, common), weather = createWeather(W, sky, common), glider = createGlider(W, common, S), soft = createSoft(W, sky, common), screen = createScreen(W, common, soft.own.cloud), craft = createCraft(W, common, soft.own.cloud), U = screen.u, low = createLow(W, common, U); common.lp = lamps.P; common.lc = lamps.C; let smoke = null; try { smoke = createSmoke(W, common, soft); } catch (e) { console.error('the smoke could not start:', e); }
  soft.own.wind = weather.own.wind; soft.own.res = U.res; soft.own.depthMap = U.depthMap; soft.own.nearFar = U.nearFar;
  const seams = ['handL', 'handR', 'footL', 'footR', 'shoulderL', 'shoulderR'].map((n, i) => ({ n, t: createTrail(26), w: i > 3 ? .010 : .016, p: [0, 0, 0] })), tips = [0, 1, 2, 3].map(() => ({ t: createTrail(26), p: [0, 0, 0] })), edges = [0, 1].map(() => ({ t: createTrail(26), p: [0, 0, 0] })), kick = { t: createTrail(20), p: [0, 0, 0] }, limbs = new Map();
  const a0 = [0, 0, 0], a1 = [0, 0, 0], a2 = [0, 0, 0], prev = [0, 0, 0], drains = [], lines = [], jobs = []; for (let i = 0; i < 8; i++) { drains.push({ l: null, at: -9, k: 0, was: 1, seed: i*1.7 }); lines.push({ on: false, a: [0, 0, 0], b: [0, 0, 0], c: AMBER, w: .012 }); }
  let now = 0, first = true, dashAt = -9, beatAt = -9, wet = 0, dive = 0, hurt = 0, faint = 0, sense = 0, senseR = 0, auto = null, launchAt = -9, held = false, dim = 1;
  const H = () => W.hero, still = () => !!W.settings.reduceMotion, flash = (p, c, power, r = 7, life = .16) => W.light.flash({ p: [p[0], p[1], p[2]], color: c, power, r, life });

  // ---- building blocks. A cone of streaks: middle, direction, spread 0..1
  const V = S.V, cone = (n, p, d, spread, v0, v1, l0, l1, floor = -1e4) => { if (S.share < 1) n = Math.round(n*S.share); const e = 1-spread, dx = d[0]*e, dy = d[1]*e, dz = d[2]*e; for (let i = 0; i < n; i++) { const a = Math.random()*TAU, y = Math.random()*2-1, s = Math.sqrt(1-y*y)*spread, v = v0+(v1-v0)*Math.random(), x = dx+Math.cos(a)*s, q = dy+y*spread, z = dz+Math.sin(a)*s, l = v/(Math.sqrt(x*x+q*q+z*z) || 1); V[0] = p[0]; V[1] = p[1]; V[2] = p[2]; V[3] = x*l; V[4] = q*l; V[5] = z*l; V[6] = l0+(l1-l0)*Math.random(); V[7] = floor; V[8] = 0; V[9] = 1; S.fire(); } };
  const crown = (n, p, r, v0, v1, up0, up1, l0, l1, floor = -1e4) => { if (S.share < 1) n = Math.round(n*S.share); for (let i = 0; i < n; i++) { const a = Math.random()*TAU, v = v0+(v1-v0)*Math.random(), x = Math.cos(a), z = Math.sin(a); V[0] = p[0]+x*r; V[1] = p[1]+.05; V[2] = p[2]+z*r; V[3] = x*v; V[4] = up0+(up1-up0)*Math.random(); V[5] = z*v; V[6] = l0+(l1-l0)*Math.random(); V[7] = floor; V[8] = 0; V[9] = 1; S.fire(); } };
  const splash = (p, k = 1) => { const f = sky.floor(p[0], p[1]+.2, p[2]), q = [p[0], f, p[2]]; if (p[1]-f > 1.2) return; S.style(S.DROP, .62, .70, .74, .0085, 1.1, 11, .030, 1); crown(Math.round(14*k), q, .15, 1.2*k, 4.2*k, 1.0, 3.2*k, .25, .7, f); };
  const plane = (kind, p, d, s0, s1, thick, life, c, k, tall = 1.45, delay = 0) => { let x = d[2], z = -d[0], l = Math.hypot(x, z); if (l < .05) { x = 1; z = 0; l = 1; } x /= l; z /= l; S.shape(kind, p[0], p[1], p[2], x*tall, 0, z*tall, -z*d[1], z*d[0]-x*d[2] || 1, x*d[1], s0, s1, thick, life, c[0]*k, c[1]*k, c[2]*k, delay); };
  const floorOf = p => sky.floor(p[0], p[1]+.2, p[2]);
  // what a blow against the ground raises: low clouds of dust by a dry day, a breath of spray on wet stone. dir: where they drift, or null for all round
  const cloud = (p, f, k, dir = null) => { const e = S.dry, s = Math.pow(k, .35)*(.12+.88*e); if (s < .11) return; const n = k < .25 ? 1 : k < .75 ? 2 : W.settings?.quality === 'fast' ? 2 : 4, a0 = Math.random()*TAU; for (let i = 0; i < n; i++) { const a = a0+i*TAU/n, v = (.5+1.9*k)*(n > 1 || dir ? 1 : .3), x = dir ? dir[0]+Math.cos(a)*.35 : Math.cos(a), z = dir ? dir[2]+Math.sin(a)*.35 : Math.sin(a), r = n > 1 ? .18+.35*k : 0; soft.puff(p[0]+x*r, f, p[2]+z*r, x*v, .10+.18*k, z*v, .40+.50*k, Math.min(1, s), .60+.60*k); } };

  // a round glow that lies on a surface with the direction n
  const mark = (p, n, s0, s1, life, c, k) => { const flat = Math.abs(n[1]) > .9, x = flat ? 1 : n[2], z = flat ? 0 : -n[0], l = Math.sqrt(x*x+z*z) || 1, X0 = x/l, Z0 = z/l; S.shape(KIND.glow, p[0]+n[0]*.02, p[1]+n[1]*.02, p[2]+n[2]*.02, X0, 0, Z0, n[1]*Z0, n[2]*X0-n[0]*Z0, -n[1]*X0, s0, s1, .1, life, c[0]*k, c[1]*k, c[2]*k); };
  let rainSet = null, soaked = 1, X = null;
  const F = { S, R, weather, soft, craft, screen, show: screen.show, glider, sky, lamps, lowHealth: true, get rain() { return weather.own.rain; }, set rain(v) { rainSet = v; }, get wet() { return wet; }, get sense() { return sense; }, get gliderOpen() { return glider.open; }, splash,
    bend: (p, r, life = .4, amt = .03) => screen.bend(p[0], p[1], p[2], r, life, amt), wave: (p, reach, speed, c, opt) => screen.wave(p, reach, speed, c[0], c[1], c[2], opt),
    line(a, b, c = AMBER, w = .012) { const l = lines.find(q => !q.on); if (!l) return; l.on = true; for (let i = 0; i < 3; i++) { l.a[i] = a[i]; l.b[i] = b[i]; } l.c = c; l.w = w; },
    spark(kind, p, d = [0, 1, 0], team = 'hero') {
      const c = team === 'choir' ? CYAN : AMBER, h = team === 'choir' ? [.55, 1, 1.05] : GOLD, f = floorOf(p), calm = still() ? .5 : 1;
      if (kind === 'light' || kind === 'heavy') X.contact(p, d, team, kind === 'light' ? .3 : .85);
      else if (kind === 'throw') { S.face(KIND.star, p[0], p[1], p[2], .14, .5, .16, h[0]*2.4, h[1]*2.4, h[2]*2.4); S.style(S.STREAK, c[0]*4, c[1]*4, c[2]*4, .006, 1.6, 6, .05); cone(18, p, d, .22, 6, 15, .2, .5, f); splash(p, 1); }
      else if (kind === 'takedown') { S.style(S.EMBER, CYAN[0]*2.6, CYAN[1]*2.6, CYAN[2]*2.6, .0085, 1.6, -.9, 0); for (let i = 0; i < 26; i++) S.emit(p[0]+rnd(-.2, .2), p[1]+rnd(-.35, .25), p[2]+rnd(-.2, .2), rnd(-.5, .5), rnd(.1, .9), rnd(-.5, .5), rnd(.7, 1.7), -1e4, rnd(0, .35)); S.face(KIND.glow, p[0], p[1], p[2], .5, 1.0, .5, CYAN[0]*.6, CYAN[1]*.6, CYAN[2]*.6); }
      else if (kind === 'scrape') { S.style(S.STREAK, GOLD[0]*4, GOLD[1]*4, GOLD[2]*4, .004, 2, 12, .02); cone(3, p, d, .35, 2, 7, .12, .4, f); }
      else if (kind === 'parry') X.parry(p, d, 'parry', true, team);
      else if (kind === 'burst') F.burst(p, 4);
      // what the rig throws, on a wall: small, short, off the wall. A spot stays that cools within half a second
      else if (kind === 'bolt' || kind === 'bolt big') { const b = kind === 'bolt' ? 1 : 1.6, q = H().suit?.light ?? AMBER; S.face(KIND.star, p[0], p[1], p[2], .05*b, .20*b, .09, q[0]*3, q[1]*3, q[2]*3); mark(p, d, .035*b, .075*b, .5, q, 1.5); S.style(S.STREAK, q[0]*4.4, q[1]*4.4, q[2]*4.4, .0042, 2.6, 10, .024); cone(Math.round(6*b*calm), p, d, .55, 2, 6*b, .10, .28*b, f); }
      else if (kind === 'dart') { const q = H().suit?.light ?? AMBER; S.face(KIND.star, p[0], p[1], p[2], .03, .11, .07, q[0]*2.6, q[1]*2.6, q[2]*2.6); S.style(S.STREAK, q[0]*3.6, q[1]*3.6, q[2]*3.6, .0036, 3, 10, .020); cone(3, p, d, .5, 1.5, 4, .08, .2, f); }
    },
    burst(p, r = 5) { const f = floorOf(p), near = p[1]-f < 2.2, k = still() ? .55 : 1; S.face(KIND.shell, p[0], p[1], p[2], .3, r*.92, .40, GOLD[0]*.8*k, GOLD[1]*.8*k, GOLD[2]*.8*k, 0, .012); S.face(KIND.star, p[0], p[1], p[2], .5, 1.5, .18, 3.4*k, 1.9*k, .7*k); if (near) { S.ground(KIND.ring, p[0], f, p[2], .4, r*1.18, .016, .58, AMBER[0]*3, AMBER[1]*3, AMBER[2]*3); S.style(S.DROP, .8, .88, .92, .010, 1.3, 9.5, .034, 1); crown(84, [p[0], f, p[2]], .5, 4, 13, .6, 4.2, .35, .9, f); }
      S.style(S.STREAK, 5, 2.1, .45, .006, 3.6, 3, .032); cone(48, p, [0, 0, 0], 1, 8, 24, .16, .5, f); screen.bend(p[0], p[1], p[2], r*1.05, .46, .045); },
    launch(p, k = 1) { const f = floorOf(p), y = Math.abs(p[1]-f) < 4.5 ? f : p[1]; launchAt = now; cloud(p, f, .5*k); S.ground(KIND.ring, p[0], y, p[2], .3, 2.2+1.8*k, .018, .55, AMBER[0]*2.4, AMBER[1]*2.4, AMBER[2]*2.4, .03); S.ground(KIND.glow, p[0], y, p[2], .8, 1.7, .1, .35, AMBER[0]*1.4, AMBER[1]*1.4, AMBER[2]*1.4); S.style(S.STREAK, 6, 2.6, .55, .006, 2, 7, .034); for (let i = 0; i < 16*k; i++) { const a = rnd(0, TAU), v = rnd(1, 4.5); S.emit(p[0], y+.1, p[2], Math.cos(a)*v, rnd(2, 13)*k, Math.sin(a)*v, rnd(.25, .8), y); } S.style(S.DROP, .8, .88, .92, .010, 1.2, 9.5, .034, 1); crown(44, [p[0], y, p[2]], .3, 2.4, 7.5, .8, 3.6, .3, .8, y); screen.bend(p[0], y+.6, p[2], 2.2, .38, .028*k); flash([p[0], y+1.1, p[2]], AMBER, 17*k, 9, .30); },
    land(p, v = 8, ring = 0) { const s = clamp((v-5)/32), f = floorOf(p), q = [p[0], f, p[2]]; if (v < 3.5) return; S.style(S.DROP, .75, .83, .87, .0095, 1.2, 10, .032, 1); crown(Math.round(10+64*s), q, .2, 1.4+3*s, 3.2+10*s, .5, 1.6+4*s, .25, .5+.5*s, f); cloud(q, f, .22+.78*s); if (s < .06) return;
      S.ground(KIND.ring, q[0], f, q[2], .2, ring || 1.1+4.6*s, .024-.010*s, .34+.36*s, AMBER[0]*(1+2.2*s), AMBER[1]*(1+2.2*s), AMBER[2]*(1+2.2*s)); if (s > .25) { S.style(S.STREAK, 5, 2.2, .5, .006, 2.4, 9, .03); crown(Math.round(36*s), q, .25, 4, 14*s+4, .4, 4, .2, .55, f); flash([q[0], f+1.1, q[2]], AMBER, 15*s, 8, .26); } if (s > .5) screen.bend(q[0], f+.3, q[2], 1.6+2.4*s, .42, .03*s); } };

  X = createStrikes(W, { S, R, F, screen, cone, floorOf, still });

  // ---- events. The ones of the fight are drawn in strikes.js
  const on = (n, f) => W.on(n, d => { try { f(d ?? {}); } catch (e) { if (!on[n]) { on[n] = 1; console.warn('fx: '+n, e.message); } } });
  on('hit', e => { if (e.kind !== 'burst') X.hit(e); else { const p = e.p ?? anchor(e.to, 'chest', [0, 0, 0]); S.style(S.STREAK, 5, 2.2, .5, .006, 3, 8, .03); cone(10, p, e.dir ?? [0, 1, 0], .5, 4, 12, .15, .4, floorOf(p)); } });
  on('parry', e => { const p = e.p ?? anchor(e.to ?? H(), 'chest', [0, 0, 0]), f = e.from?.p, h = (e.to ?? H()).p, x = f ? f[0]-h[0] : 0, z = f ? f[2]-h[2] : 1, l = Math.hypot(x, z) || 1; X.parry(p, [x/l, 0, z/l], e.how, e.perfect !== false, undefined, e.from?.v); });
  on('roped', X.roped); on('haul', X.haul); on('finisher', X.finisher); on('flow', X.flow); on('weave', X.weave);
  on('takedown', e => F.spark('takedown', e.p ?? anchor(e.to, 'chest', [0, 0, 0])));
  on('burst', e => { const p = e.p ?? anchor(H(), 'chest', [0, 0, 0]); if (e.kind === 'flare') { const k = still() ? .4 : 1; S.face(KIND.star, p[0], p[1], p[2], 1, 3.4, .5, 5*k, 4*k, 2.6*k); S.face(KIND.glow, p[0], p[1], p[2], 2, 7, .6, 2.2*k, 1.6*k, .9*k); F.wave(p, e.r ?? 12, 34, [1.6, 1.1, .5], { width: 1.4 }); } else F.burst(p, e.r ?? 5); });
  on('down', e => { const p = (e.actor ?? e.to ?? H()).p, f = floorOf(p); S.style(S.DROP, .7, .78, .82, .0095, 1.4, 9.5, .03, 1); crown(34, [p[0], f, p[2]], .35, 1.2, 4.8, .4, 2.0, .3, .75, f); cloud(p, f, .55); S.ground(KIND.ring, p[0], f, p[2], .4, 1.7, .02, .5, .30, .36, .40); });
  on('land', e => { const p = e.p ?? H().p; if (e.wall) { S.style(S.DROP, .7, .8, .85, .008, 1.4, 9.5, .03, 1); cone(16, [p[0], p[1]+1, p[2]], [0, .3, 0], .9, 1, 5, .25, .6); return; } F.land(p, e.speed ?? 8, e.ring); }); on('jump', e => { const k = e.launch ?? 0; if (k > .05 && !e.flap) F.launch(H().p, clamp(k, .4, 1)); else if (e.flap) flap(); else if (e.wall) { const q = e.p ?? H().p; S.style(S.DROP, .7, .8, .85, .008, 1.4, 9.5, .03, 1); cone(12, [q[0], q[1]+.6, q[2]], [0, .3, 0], .9, 1, 4.5, .25, .55); } else splash(e.p ?? H().p, .7); });
  on('dash', e => { const h = H(), p = anchor(h, 'chest', [0, 0, 0]), l = Math.hypot(...h.v) || 1, d = e.dir ?? (l > 1 ? h.v.map(x => x/l) : [Math.sin(h.yaw), 0, Math.cos(h.yaw)]); dashAt = now; dim = e.paid === false ? .35 : 1; plane(KIND.kite, p, d, .25, 1.25, .016, .30, GOLD, 2.2*dim); S.style(S.STREAK, 5.5, 2.3, .5, .0055, 2.2, 1.5, .05); for (let i = 0; i < 26*dim; i++) { const v = rnd(2, 11); S.emit(p[0]+rnd(-.3, .3), p[1]+rnd(-.8, .4), p[2]+rnd(-.3, .3), -d[0]*v+rnd(-1, 1), -d[1]*v+rnd(-1, 1), -d[2]*v+rnd(-1, 1), rnd(.15, .45)); } if (h.grounded) { splash(h.p, 1.4); cloud(h.p, floorOf(h.p), .5); } flash(p, AMBER, 9*dim, 6, .16); });
  const winged = () => H()?.suit?.wings !== false;   // some suits glide on cloth, drawn elsewhere
  on('glide', e => glider.set(e.on !== false && winged()));
  on('skim', e => { const l = e.lamp; if (!l) return; const c = l.color, k = clamp((e.gain ?? 6)/10, .4, 1.3), h = H().v; S.style(S.HOME, c[0]*4.4, c[1]*4.4, c[2]*4.4, .0075, 1.8, 0, .045); for (let i = 0; i < 20*k; i++) S.emit(l.p[0]+rnd(-.5, .5), l.p[1]+rnd(-.9, .9), l.p[2]+rnd(-.5, .5), l.n[0]*rnd(1, 5)+h[0]*.5+rnd(-2, 2), l.n[1]*2+h[1]*.4+rnd(-2, 3), l.n[2]*rnd(1, 5)+h[2]*.5+rnd(-2, 2), rnd(.3, .62), -1e4, rnd(0, .12)); S.face(KIND.glow, l.p[0], l.p[1], l.p[2], .8, 1.7, .35, c[0]*1.3, c[1]*1.3, c[2]*1.3); S.style(S.EMBER, c[0]*3, c[1]*3, c[2]*3, .006, 1.4, 1.4, 0); for (let i = 0; i < 7; i++) S.emit(l.p[0]+rnd(-.6, .6), l.p[1]+rnd(-.9, .9), l.p[2]+rnd(-.6, .6), h[0]*.12+rnd(-1, 1), rnd(-1, 1), h[2]*.12+rnd(-1, 1), rnd(.6, 1.4)); });
  on('drain', e => { const l = e.lamp; if (!l) return; let d = drains.find(q => q.l === l && now-q.at < .6) ?? drains.find(q => now-q.at > .6); if (!d) return; if (d.l !== l) d.k = 0; d.l = l; d.at = now; d.was = l.charge; });
  const eachIn = (b, fn, max = 48) => { let n = 0; for (const l of W.city.lamps) if (l.block === b.id && n++ < max) fn(l); };
  on('blackout', e => { const b = typeof e.block === 'object' ? e.block : W.city.blocks[e.block]; if (!b) return; const h = H().p, c = Math.hypot(h[0]-b.c[0], h[2]-b.c[2]) < b.r*1.6 ? h : b.c, v = 38; F.wave([c[0], c[1], c[2]], b.r*2.1, v, [.30, .85, 1.0], { width: 1.1, dark: .30, shape: 1 });
    eachIn(b, l => { const t = Math.hypot(l.p[0]-c[0], l.p[1]-c[1], l.p[2]-c[2])/v; if (t > 2.5) return; S.style(S.STREAK, l.color[0]*5, l.color[1]*5, l.color[2]*5, .006, 1.6, 10, .025); for (let i = 0; i < 9; i++) S.emit(l.p[0], l.p[1]+rnd(-.6, .6), l.p[2], l.n[0]*rnd(0, 3)+rnd(-2, 2), rnd(-1, 3), l.n[2]*rnd(0, 3)+rnd(-2, 2), rnd(.4, 1.1), -1e4, t); S.face(KIND.star, l.p[0], l.p[1], l.p[2], .4, 1.3, .16, l.color[0]*3, l.color[1]*3, l.color[2]*3, t); }); });
  on('relight', e => { const b = typeof e.block === 'object' ? e.block : W.city.blocks[e.block]; if (!b) return; F.wave(b.c, b.r*1.9, 24, [.9, .45, .14], { width: 1.8 }); eachIn(b, l => { const t = Math.hypot(l.p[0]-b.c[0], l.p[1]-b.c[1], l.p[2]-b.c[2])/24; S.face(KIND.glow, l.p[0], l.p[1], l.p[2], .4, 2.2, .7, l.color[0]*1.1, l.color[1]*1.1, l.color[2]*1.1, t); }); });
  // the wing beating once against the air
  const flap = () => { if (!winged()) return; const o = glider.own; glider.own.flare = 1; plane(KIND.kite, o.C, [0, -1, 0], .8, 2.6, .022, .34, GOLD, 1.8); S.style(S.STREAK, 5, 2.2, .5, .0055, 2, 2, .04); for (let i = 0; i < 22; i++) { const x = rnd(-1.7, 1.7); S.emit(o.C[0]+o.X[0]*x, o.C[1]+o.X[1]*x, o.C[2]+o.X[2]*x, H().v[0]*.5+rnd(-1, 1), H().v[1]*.4-rnd(3, 9), H().v[2]*.5+rnd(-1, 1), rnd(.2, .5)); } };
  on('blocked', e => { const g = glider.guard; g.flare = 1; S.face(KIND.star, e.p[0], e.p[1], e.p[2], .3, .9, .18, 3.6, 2.2, .9); S.style(S.STREAK, 6, 3, .8, .006, 3, 8, .03); cone(18, e.p, [Math.sin(H().yaw), .2, Math.cos(H().yaw)], .6, 4, 12, .15, .4, floorOf(e.p)); if (e.broken) { S.face(KIND.glass, e.p[0], e.p[1], e.p[2], .8, 1.1, .5, 3, 1.6, .5); screen.bend(e.p[0], e.p[1], e.p[2], .95, .45, .03, 1, S.seed); glider.chips(g, 34); } });
  on('shield', e => { if (!e.on) glider.chips(glider.guard, e.broken ? 26 : 12); });
  on('slammed', e => { const n = e.n ?? [0, 1, 0], k = clamp((e.force ?? 6)/12, .3, 1.2); S.style(S.DROP, .75, .83, .87, .009, 1.3, 9.5, .03, 1); cone(34*k, e.p, n, .72, 1.5, 7*k, .25, .7, floorOf(e.p)); if (n[1] > .5) cloud(e.p, floorOf(e.p), .4+.4*k); S.face(KIND.star, e.p[0], e.p[1], e.p[2], .2, .7*k, .16, 2.4, 2, 1.4); });
  on('quake', e => { const p = e.p, f = floorOf(p), r = e.r ?? 2.6; S.ground(KIND.ring, p[0], f, p[2], .3, r*1.1, .020, .5, CYAN[0]*2.4, CYAN[1]*2.4, CYAN[2]*2.4); S.style(S.DROP, .8, .88, .92, .010, 1.3, 9.5, .034, 1); crown(52, [p[0], f, p[2]], .4, 2.5, 9, .6, 3.4, .3, .8, f); cloud(p, f, .9); screen.bend(p[0], f+.4, p[2], r, .4, .022); });
  // the feet of a fighting style at contact: a pivot, a sweep, a stamp
  on('stamp', e => { if (e.p) F.dust(e.p, e.k ?? .3, e.dir); });
  // the last moment before a blow lands: a glint on the hand, in the colour combat chose for how to answer it
  on('swing', e => { const a = e.from, c = e.color ?? CYAN; if (!a) return; anchor(a, 'handR', a0); S.face(KIND.star, a0[0], a0[1], a0[2], .10, .46, Math.max(.16, e.t ?? .2), c[0]*3.4, c[1]*3.4, c[2]*3.4); });
  on('floored', e => { const p = e.p ?? e.actor?.p; if (p) splash(p, clamp((e.speed ?? 4)/6, .6, 1.6)); });
  on('step', e => { if (!e.p) return; if (e.slide || e.skid) { F.spark('scrape', e.p, [-H().v[0], 2, -H().v[2]]); splash(e.p, .8); cloud(e.p, floorOf(e.p), .30); } else if ((e.loud ?? 0) > .45 && !e.hand && !e.line) { S.style(S.DROP, .6, .68, .72, .0065, 1.3, 11, .026, 1); const f = floorOf(e.p); if (Math.abs(e.p[1]-f) < .5) crown(5, [e.p[0], f, e.p[2]], .10, .6, 1.9, .5, 1.5, .2, .4, f); } });
  on('hurt', e => { hurt = Math.min(1, hurt+.35+(e.damage ?? 10)/40); }); on('beat', () => { beatAt = now; }); on('respawn', () => { hurt = 0; wet = 0; F.wave(H().p, 26, 22, [1, .5, .15], { width: 1.3, shape: 1 }); });
  on('spotted', e => { const a = e.actor; if (!a) return; anchor(a, 'head', a0); S.face(KIND.star, a0[0], a0[1]+.24, a0[2], .06, .24, .26, CYAN[0]*2.6, CYAN[1]*2.6, CYAN[2]*2.6); S.face(KIND.shell, a0[0], a0[1]+.24, a0[2], .28, .08, .22, CYAN[0]*1.2, CYAN[1]*1.2, CYAN[2]*1.2, 0, .03); });

  // ---- for machines and tools
  const none = {}, WARM = [1, .86, .62], paths = new Map(), floods = Array.from({ length: 4 }, () => ({ on: false, p: [0, 0, 0], d: [0, 0, 1], reach: 1, half: .2, c: WARM, k: 0 }));
  // two lights that stay on while something burns, so a long boost is not a hundred flashes
  const lamp = () => ({ p: [0, 0, 0], color: [1, .5, .15], r: 7, power: 0, age: 2e9, life: 1e9, want: 0, in: false }), burn = lamp(), grind = lamp();
  const light = (l, p, c, power, r) => { if (power <= l.want) return; l.want = power; l.r = r; for (let i = 0; i < 3; i++) { l.p[i] = p[i]; l.color[i] = c[i]; } };
  const settle = l => { const L = W.light.flashes; if (l.want > .05) { l.power = l.want; if (!l.in || !L.includes(l)) { l.age = 0; l.in = true; L.unshift(l); } l.age = 0; } else if (l.in) { l.age = 2e9; l.in = false; } l.want = 0; };
  F.trail = (id, p, o = none) => { let q = paths.get(id); if (!q) { if (paths.size > 15) return; paths.set(id, q = { t: createTrail(44), at: -1, p: [0, 0, 0], w: .03, k: 1, life: .5, reach: 8, c: AMBER }); } q.at = W.frame; for (let i = 0; i < 3; i++) q.p[i] = p[i]; q.w = o.w ?? .03; q.k = o.k ?? 1; q.life = o.life ?? .5; q.reach = o.reach ?? 8; q.c = o.color ?? AMBER; };
  F.jet = (p, d, k = 1, o = none) => { const len = o.len ?? 1.4, c = o.color ?? AMBER; craft.jet(p, d, k*(still() ? .7 : 1), len, o.r ?? .1, JETC(c), o.wide ?? 1, o.core); light(burn, p, c, 5*k*Math.min(1.4, len), 6); };
  const jc = [0, 0, 0], JETC = c => { for (let i = 0; i < 3; i++) jc[i] = c[i]*2.6; return jc; };
  F.disc = (p, n, r = .11, spin = 0, k = 1, o = none) => craft.disc(p, n, r, spin, k, JETC(o.color ?? GOLD));
  F.beam = (p, d, reach, half, k = 1, o = none) => { for (const b of floods) if (!b.on) { b.on = true; for (let i = 0; i < 3; i++) { b.p[i] = p[i]; b.d[i] = d[i]; } b.reach = reach; b.half = half; b.k = k; b.c = o.color ?? WARM; return; } };
  // a cloud that hides: p on the ground, r its radius (it stands about 1.6 r high), k thickness, seed keeps one cloud the same from picture to picture. Ask again every step; 16 at most
  const SOOT = [1, 1.02, 1.10]; F.smoke = (p, r = 1.4, k = 1, o = none) => smoke?.add(p, r, k, o.color ?? SOOT, o.seed ?? 1);
  const often = (rate, dt) => { const n = rate*dt, i = Math.floor(n); return i+(Math.random() < n-i ? 1 : 0); }, sv = [0, 0, 0], sp0 = [0, 0, 0];
  F.scrape = (p, n, v, k = 1, id = 'scrape') => { const dt = W.dt || 0, s = Math.hypot(v[0], v[1], v[2]); if (!dt || s < .5 || !(k > .02)) return; const f = floorOf(p), q = Math.min(1, s/30);
    // sparks are torn off the wall and thrown back along the way it came, in a narrow fan
    for (let i = 0; i < 3; i++) { sv[i] = v[i]/s*.55+n[i]*.38; sp0[i] = p[i]+n[i]*.02; } S.style(S.STREAK, 6, 2.9, .75, .0048, 1.5, 10, .034); cone(often(150*k*(.35+.65*q), dt), sp0, sv, .34, s*.25+2, s*.6+5, .18, .65, f); S.style(S.CHIP, 3.2, 1.3, .3, .012, 1.8, 10, 0); cone(often(22*k, dt), sp0, sv, .5, 2, 7, .3, .7, f);
    if (Math.random() < dt*26*k) S.face(KIND.star, sp0[0], sp0[1], sp0[2], .10, .34+.2*q, .09, 4.4, 2.7, 1.1); F.trail(id, sp0, HOT); light(grind, sp0, AMBER, (3+3*Math.random())*k, 5); };
  const HOT = { w: .017, life: .85, reach: 11, color: [1.5, .42, .045] };
  let ringAt = 0; F.downwash = (p, k = 1) => { const dt = W.dt || 0, f = floorOf(p), up = p[1]-f, e = k*clamp(1-up/6); if (!dt || up < -.3 || e < .03) return; sv[0] = p[0]; sv[1] = f; sv[2] = p[2]; S.style(S.DROP, 1.1, 1.25, 1.35, .011, 1.4, 9, .034, 1); crown(often(190*e, dt), sv, .55+up*.10, 3.2, 8.5*(.5+.5*e), .5, 2.6*e, .3, .7, f); if ((ringAt -= dt) < 0) { ringAt = .15; S.ground(KIND.ring, p[0], f, p[2], .5, 2.6+1.4*e, .010, .55, .42*e, .52*e, .58*e); } };
  // dust or spray at the feet, once: k .2 a pivot, .5 a stamp, 1 a slam. dir [x, 0, z] or nothing for all round
  F.dust = (p, k = 1, dir = null) => { const f = floorOf(p); if (p[1]-f > 1.5) return; sv[0] = p[0]; sv[1] = f; sv[2] = p[2]; S.style(S.DROP, .7, .78, .82, .0085, 1.4, 10, .028, 1); crown(Math.round(4+22*k), sv, .12, 1+k, 2.2+3*k, .4, 1.1+1.6*k, .2, .5, f); cloud(p, f, k, dir); };
  // the blast of a nozzle against the ground, once per step and nozzle: spray thrown outwards from wet stone, low dust from dry. d is the direction of the flame; along the ground it drives them ahead
  let washAt = 0; const wd = [0, 0, 0]; F.wash = (p, d, k = 1) => { const dt = W.dt || 0; if (!dt || !(k > .02)) return; const f = floorOf(p), up = p[1]-f; if (up < -.3) return; const l = Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]) || 1, y = d[1]/l, t = y < -.2 ? up/-y : up < 1.6 ? 1 : 9; if (t > 5) return; const e = k*(1-t/5), s = Math.min(t, 2.5)/l; if (e < .02) return;
    sv[0] = p[0]+d[0]*s; sv[1] = f; sv[2] = p[2]+d[2]*s; wd[0] = d[0]/l; wd[1] = .12; wd[2] = d[2]/l; S.style(S.DROP, .9, 1.02, 1.1, .009, 1.5, 9, .032, 1); crown(often(26*e, dt), sv, .20+t*.10, 2, 3+4.5*e, .3, .5+1.6*e, .22, .55, f); cone(often(20*e, dt), sv, wd, .55, 2, 3+4*e, .2, .5, f);
    if ((washAt -= dt) < 0) { washAt = .11; const a = Math.random()*TAU, q = .5+1.4*e; soft.puff(sv[0]+Math.cos(a)*.35, f, sv[2]+Math.sin(a)*.35, (Math.cos(a)+wd[0])*q, .16, (Math.sin(a)+wd[2])*q, .42+.40*e, (.42+.58*S.dry)*Math.min(1, e*2.4), .9); } };
  // a line of heat resting on something, once per step: a hot point, a few sparks off the surface, steam where it is wet
  let burnAt = 0; F.burn = (p, n, k = 1, c = AMBER) => { const dt = W.dt || 0; if (!dt || !(k > .02)) return; sv[0] = p[0]+n[0]*.02; sv[1] = p[1]+n[1]*.02; sv[2] = p[2]+n[2]*.02; const r = .05+.05*k*Math.random(); S.face(KIND.star, sv[0], sv[1], sv[2], r, r*1.3, .045, c[0]*3.4*k, c[1]*3.4*k, c[2]*3.4*k); S.style(S.STREAK, c[0]*4.6, c[1]*4.6, c[2]*4.6, .0040, 2.2, 10, .026); cone(often(34*k*(still() ? .5 : 1), dt), sv, n, .5, 1.5, 6, .10, .32, floorOf(p));
    if (S.dry < .5 && (burnAt -= dt) < 0) { burnAt = .13; soft.puff(sv[0], sv[1]-.05, sv[2], n[0]*.5, .7, n[2]*.5, .10+.08*k, .34*k, .6); } };
  F.arrive = (p, d = [0, -1, 0], r = 2.4) => { const k = still() ? .55 : 1, back = [-d[0], -d[1], -d[2]], hz = [1.0, .74, .46];
    S.face(KIND.glow, p[0], p[1], p[2], r*1.2, r*3.4, .85, .75*k, .36*k, .10*k); craft.shaft(p, d, r*7, r*.8, hz, .20*k, 1.15); craft.shaft(p, back, r*4, r*1.5, hz, .07*k, 1.0); craft.ring(p, d, r*3.0, hz, .55*k, 1.7); craft.ring([p[0]+back[0]*r*.7, p[1]+back[1]*r*.7, p[2]+back[2]*r*.7], d, r*4.4, [.36, .50, .60], .42*k, 2.2, .10);
    S.style(S.DROP, .75, .72, .66, .010, 1.1, 8, .045, 1); cone(60, p, d, .72, 5, 15, .5, 1.1); screen.bend(p[0], p[1], p[2], r*1.5, .5, .028); flash(p, [1, .62, .28], 14*k, 14, .5); };
  const path = (q, id) => { const on = q.at === W.frame, c = q.c; B[0] = now; B[1] = q.life; B[2] = q.w; B[3] = c[0]*3.2; B[4] = c[1]*3.2; B[5] = c[2]*3.2; B[6] = 0; B[7] = on ? q.k : 0; B[8] = q.reach; q.t.push(q.p); q.t.draw(R, on ? q.p : null); if (!on && !q.t.live) paths.delete(id); };
  const lark = dt => { paths.forEach(path);
    settle(burn); settle(grind); craft.update(dt); };

  // ---- lines rebuilt every frame
  // ---- each fighting style leaves its own mark at contact, small and different in shape: boxing a short hook at the fist, Muay Thai a wide sweep of the shin, karate one straight line out of the limb,
  // Wing Chun a tight flicker at the hand, only behind the blow that ends a string. Wrestling none: it has dust. Street keeps the trail behind every limb
  // k strength, w width, life seconds, r radius, turn how far round, joint: on the way from hand and foot to elbow and knee
  const MARKS = { boxing: { form: 1, k: 1.9, w: .021, life: .16, r: .25, turn: 1.9, joint: 0 }, muaythai: { form: 1, k: 1.15, w: .034, life: .20, r: .62, turn: 1.9, joint: .40 }, karate: { form: 2, k: 1.7, w: .010, life: .11, r: 0, turn: 0, joint: 0 }, wingchun: { form: 3, k: 1.5, w: .008, life: .14, r: 0, turn: 0, joint: 0 }, wrestling: { form: 0, k: 0, w: 0, life: 0, r: 0, turn: 0, joint: 0 } };
  const ENDS = ['handL', 'handR', 'footL', 'footR'], JOINT = ['foreL', 'foreR', 'shinL', 'shinR'], ways = ENDS.map(() => ({ o: [0, 0, 0], d: [0, 0, 1], s: new Float64Array(1) })), sig = { act: null, M: null, at: new Float64Array([-9]), p: [0, 0, 0], d: [0, 0, 1], n: [0, 0, 1], u: [0, 1, 0] }, wp0 = [0, 0, 0], wp1 = [0, 0, 0];
  // which way each hand and foot was going when it was fastest: at contact itself they have already stopped
  const way = (h, dt) => { for (let i = 0; i < 4; i++) { const w = ways[i], V = h.v; anchor(h, ENDS[i], wp0); const x = (wp0[0]-w.o[0])/dt-V[0], y = (wp0[1]-w.o[1])/dt-V[1], z = (wp0[2]-w.o[2])/dt-V[2], s = Math.sqrt(x*x+y*y+z*z); w.s[0] *= Math.exp(-9*dt); if (s > w.s[0] && s < 60) { w.s[0] = s; w.d[0] = x/s; w.d[1] = y/s; w.d[2] = z/s; } w.o[0] = wp0[0]; w.o[1] = wp0[1]; w.o[2] = wp0[2]; } };
  const styled = (h, dt) => { const a = h.act, m = a?.react ? null : a?.move, M = m ? MARKS[m.style] : undefined; if (M) way(h, dt);
    if (M && sig.act !== a && a.t >= (a.hitAt ?? a.wind)) { sig.act = a; const l = m.limb ?? 'handR', c = l.charCodeAt(0); if (M.form && l !== 'hold' && (M.form !== 3 || m.kind === 'heavy')) { const i = (c === 102 || c === 107 ? 2 : 0)+((l.charCodeAt(l.length-1) === 76) !== !!a.mirror ? 0 : 1), D = ways[i].d, inner = c === 101 || c === 107; anchor(h, ENDS[i], wp0); anchor(h, JOINT[i], wp1); const q = inner ? 1 : M.joint;
        for (let j = 0; j < 3; j++) { sig.p[j] = wp0[j]+(wp1[j]-wp0[j])*q; sig.d[j] = M.form === 2 ? wp0[j]-wp1[j] : D[j]; } const l0 = len3(sig.d) || 1; for (let j = 0; j < 3; j++) sig.d[j] /= l0;
        // the arc bends back round him; a straight blow bends in from its own side
        const s = Math.sin(h.yaw), k = Math.cos(h.yaw), d = sig.d, on = d[0]*s+d[2]*k, side = i&1 ? -1 : 1, nx = Math.abs(on) > .75 ? k*side : -s, nz = Math.abs(on) > .75 ? -s*side : -k, e = nx*d[0]+nz*d[2]; sig.n[0] = nx-d[0]*e; sig.n[1] = -d[1]*e; sig.n[2] = nz-d[2]*e; const l1 = len3(sig.n) || 1; for (let j = 0; j < 3; j++) sig.n[j] /= l1; sig.M = M; sig.at[0] = now; } }
    const X = sig.M; if (!X) return; const u = (now-sig.at[0])/X.life; if (!(u >= 0 && u < 1) || h.hidden) { sig.M = null; return; }
    const c = h.suit?.light ?? AMBER, P = sig.p, d = sig.d, n = sig.n, Z = R.data, k = X.k*(1-u)*(still() ? .6 : 1);
    if (X.form === 1) { R.cut(); for (let j = 0; j <= 9; j++) { const g = u*.55+(1-u*.55)*j/9, th = X.turn*g, si = Math.sin(th)*X.r, co = (1-Math.cos(th))*X.r, b = Math.sqrt(1-j/9)*Math.min(1, j*.9+.25)*k, o = R.slot(); for (let q = 0; q < 3; q++) { Z[o+q] = P[q]-d[q]*si+n[q]*co; Z[o+4+q] = c[q]*2.4*b; } Z[o+3] = X.w*(.25+.75*(1-j/9)); Z[o+7] = 0; } R.cut(); }
    else if (X.form === 2) { R.cut(); for (let j = 0; j < 3; j++) { const g = j === 0 ? -.22+.30*u : j === 1 ? .10+.35*u : .62, b = j === 1 ? k : 0, o = R.slot(); for (let q = 0; q < 3; q++) { Z[o+q] = P[q]+d[q]*g; Z[o+4+q] = c[q]*2.8*b; } Z[o+3] = X.w; Z[o+7] = 0; } R.cut(); }
    else { const f = Math.floor(now*50)%3; for (let e = 0; e < 3; e++) { const b = k*(e === f ? 1 : .18), up = (e-1)*.05; R.cut(); for (let j = 0; j < 3; j++) { const g = -.17+.12*j+.05*((e*2)%3)-.06*u, o = R.slot(); for (let q = 0; q < 3; q++) { Z[o+q] = P[q]+d[q]*g; Z[o+4+q] = c[q]*2.6*b*(j === 1 ? 1 : .1); } Z[o+1] += up; Z[o+3] = X.w; Z[o+7] = 0; } R.cut(); } } };
  // somebody put in another place in one step starts a new line: none is drawn across the way he never went
  const limb = (a, dt) => { let L = limbs.get(a.id); if (!a.act?.move || a.act.react || a.hidden || MARKS[a.act.move.style]) { if (L) { B[3] = B[4] = B[5] = 1; for (let i = 0; i < 4; i++) if (L[i].t.live) L[i].t.draw(R, null); } return; }
    if (!L) { L = ['handL', 'handR', 'footL', 'footR'].map(n => ({ n, t: createTrail(18), p: [0, 0, 0], q: [0, 0, 0] })); limbs.set(a.id, L); } const c = a.team === 'choir' ? CYAN : a === W.hero ? a.suit?.light ?? AMBER : AMBER, V = a.v; B[3] = c[0]*1.8; B[4] = c[1]*1.8; B[5] = c[2]*1.8;
    for (let i = 0; i < 4; i++) { const q = L[i], p = q.p, o = q.q; anchor(a, q.n, p); const x = p[0]-o[0]-V[0]*dt, y = p[1]-o[1]-V[1]*dt, z = p[2]-o[2]-V[2]*dt, m = Math.sqrt(x*x+y*y+z*z), u = (m/Math.max(dt, .001)-4)/6, e = u < 0 ? 0 : u > 1 ? 1 : u; if (m > .8 && m > dt*45) { q.t.clear(); B[7] = 0; } else B[7] = e*e*(3-2*e); q.t.push(p); q.t.draw(R, p); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; } };
  // Lines behind hands and feet at speed belong to the ground. In the air they would look like jets in hands and soles, which no suit has: there only what is wide on his back draws, the shoulders in a glide,
  // and for a launch one short soft streak from the middle of the back in the colour of the suit's light, gone after .4 s
  const back = [0, 0, 0], KICK = .42, rise = (h, show) => { const u = (now-launchAt)/KICK, q = kick.p, on = u >= 0 && u < 1 && !h.grounded && !h.flying && h.state !== 'thrust'; if (!on && !kick.t.live) return; anchor(h, 'chest', q); facing(h, 'chest', BACK, back); for (let j = 0; j < 3; j++) q[j] += back[j]*.17;
    const c = h.suit?.light ?? AMBER; B[1] = .26; B[2] = .055; B[3] = c[0]*1.05; B[4] = c[1]*1.05; B[5] = c[2]*1.05; B[6] = 0; B[8] = still() ? .7 : 1.25; B[7] = on ? (1-u)*show : 0; kick.t.push(q); const n0 = (R.points+1)*8, D = R.data; kick.t.draw(R, on ? q : null); if (on && R.points*8 > n0+8) { D[n0+3] *= .12; D[n0+4] *= .25; D[n0+5] *= .25; D[n0+6] *= .25; } };
  const trails = dt => {
    const h = H(), sp = len3(h.v), dash = now-dashAt < .30 ? 1 : 0, up = now-launchAt < .5 ? .8 : 0, k = h.flying || h.state === 'thrust' ? 0 : Math.max(smooth(9, 26, sp), dash*dim, up)*(h.hidden || W.state === 'title' ? 0 : 1-clamp((h.faded ?? 0)*1.6)), life = still() ? .16 : .30, long = clamp(sp*.075, .7, 2.3)*(still() ? .6 : 1)*(dash || up ? 1.6 : 1), open = glider.open;
    B[0] = now; B[1] = life; { const c = h.suit?.light ?? AMBER; B[3] = c[0]*3.2; B[4] = c[1]*3.2; B[5] = c[2]*3.2; } B[6] = 0; B[8] = long;
    // a suit with something wide on its back can offer the two outer edges of it: suit.trail(0 left or 1 right, out) writes a place and returns true. They take over from the hands as long as it does
    let wide = false; for (let i = 0; i < 2; i++) { const e = edges[i], on = k > .003 && h.suit?.trail?.(i, e.p) === true; if (on) wide = true; B[2] = .018; B[7] = on ? k : 0; e.t.push(e.p); e.t.draw(R, e.p); }
    for (let i = 0; i < seams.length; i++) { const s = seams[i]; anchor(h, s.n, s.p); B[2] = s.w*(1+.5*dash); B[7] = h.grounded ? wide && i < 2 ? 0 : k : i > 3 && !up ? k*clamp(open) : 0; s.t.push(s.p); s.t.draw(R, s.p); }
    rise(h, h.hidden || W.state === 'title' ? 0 : 1-clamp((h.faded ?? 0)*1.6));
    const o = glider.own, rb = o.rb; B[1] = life*1.3; B[3] = 2.4; B[4] = 1.1; B[5] = .27; B[7] = open > .5 ? smooth(7, 24, sp) : 0; for (let i = 0; i < 4; i++) { const t = tips[i], p = t.p, q = (i < 2 ? 2 : 1)*3, x = i&1 ? -rb[q] : rb[q], y = rb[q+1], z = rb[q+2]; for (let j = 0; j < 3; j++) p[j] = o.C[j]+o.X[j]*x+o.Y[j]*y+o.Z[j]*z; B[2] = i < 2 ? .018 : .010; B[8] = long*(i < 2 ? 1.35 : .8); t.t.push(p); t.t.draw(R, p); }
    // limbs of anyone mid-attack leave a short arc
    if (limbs.size > W.actors.length+8) for (const id of limbs.keys()) if (!W.actors.some(a => a.id === id)) limbs.delete(id);
    B[1] = .16; B[2] = .03; B[6] = 1; B[8] = 1e3; for (let i = 0; i < W.actors.length; i++) limb(W.actors[i], dt); B[6] = 0; if (dt > 0) styled(h, dt);
  };
  // The light along the hero's six ribs. The strips on the model are millimetres wide and break into dashes at a distance, so an
  // unbroken line is laid over each. Lengths are the ribs of tools/hero_cast.py, folded; the body says how far each has grown.
  const RIBS = [['finL1', .47], ['finL2', .50], ['finL3', .47], ['finR1', .47], ['finR2', .50], ['finR3', .47]], ab = [0, 0, 0], ribs = () => { const h = H(), b = h.body; if (!b || h.hidden || W.state === 'title' || h.suit?.wings === false) return; const lit = (h.seams ?? 1)*(1+glider.own.flare*.6+X.glow*.9)*(1-clamp((h.faded ?? 0)*1.6)); if (lit < .01) return; facing(h, 'chest', BACK, ab);
    const D = R.data; for (let m = 0; m < 6; m++) { const r = RIBS[m], i = b.index[r[0]], d = b.stretch?.[i]; if (!d || !facing(h, r[0], d, a1)) continue; anchor(h, r[0], a0); const k = b.cur.k[i], l0 = .05*k, l1 = (r[1]-.03)*k; R.cut(); for (let j = 0; j < 3; j++) { const l = l0+(l1-l0)*j/2, o = R.slot(); D[o] = a0[0]+a1[0]*l+ab[0]*.009; D[o+1] = a0[1]+a1[1]*l+ab[1]*.009; D[o+2] = a0[2]+a1[2]*l+ab[2]*.009; D[o+3] = .0048-.0014*j; D[o+4] = (2.9-.6*j)*lit; D[o+5] = (1.02-.24*j)*lit; D[o+6] = .15*lit; D[o+7] = 2; } R.cut(); } };
  const thread = (d, j) => { const l = d.l, c = l.color, P = l.p, D = R.data, dx = a1[0]-P[0], dy = a1[1]-P[1], dz = a1[2]-P[2], len = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1, sx = -dz/len, sz = dx/len, ph = d.seed*3+j*2.1; R.cut();
    for (let i = 0; i <= 15; i++) { const s = i/15, e = Math.sin(s*Math.PI), sw = e*(.20+.05*len*.3)*Math.sin(s*7-now*3.1+ph)*(1+.4*j), up = e*(.28*Math.sin(s*5+now*2.3+ph*1.7)+len*.045*(j-.6)), t = (s*2.4-now*2.6+j*.37)%1, u = t < 0 ? t+1 : t, b = u*u*u*u*u*u, k = d.k*(.55+3.4*b)*(.6+.4*e)*2, o = R.slot(); D[o] = P[0]+dx*s+sx*sw; D[o+1] = P[1]+dy*s+up+(j-1)*.7*(1-s); D[o+2] = P[2]+dz*s+sz*sw; D[o+3] = .011+.016*b; D[o+4] = (c[0]*(1-s)+AMBER[0]*s)*k; D[o+5] = (c[1]*(1-s)+AMBER[1]*s)*k; D[o+6] = (c[2]*(1-s)+AMBER[2]*s)*k; D[o+7] = 0; } R.cut(); };
  const taut = l => { const A = l.a, E = l.b, c = l.c, D = R.data, dx = E[0]-A[0], dy = E[1]-A[1], dz = E[2]-A[2], n = 14; R.cut(); for (let i = 0; i <= n; i++) { const s = i/n, q = Math.sin(s*Math.PI)*Math.sin(s*31-now*60)*.010, u = (((s*2-now*4)%1)+1)%1, b = (1.5+1.6*u*u*u*u*u)*1.5, o = R.slot(); D[o] = A[0]+dx*s+q; D[o+1] = A[1]+dy*s+q; D[o+2] = A[2]+dz*s; D[o+3] = l.w; D[o+4] = c[0]*b; D[o+5] = c[1]*b; D[o+6] = c[2]*b; D[o+7] = 0; } R.cut(); };
  // light drawn out of a sign: three threads that wander, with beads of light running down them to the hero's hand
  const threads = dt => { anchor(H(), 'handR', a1); let near = null, nq = 1e9, many = 0; for (const d of drains) if (d.l) { many++; const q = far2(d.l.p, a1); if (q < nq) { nq = q; near = d; } } for (const d of drains) { if (!d.l) continue; if (H().draining !== false && d.l.charge < d.was-1e-5) d.at = now; d.was = d.l.charge; const live = now-d.at < .12; d.k = damp(d.k, live ? 1 : 0, live ? 7 : 11, dt); if (!live && d.k < .02) { d.l = null; continue; } const l = d.l, c = l.color, dx = a1[0]-l.p[0], dy = a1[1]-l.p[1], dz = a1[2]-l.p[2], len = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1, sx = -dz/len, sz = dx/len;
      for (let j = 0; j < (many < 3 || d === near ? 3 : 1); j++) thread(d, j);
      if (live && Math.random() < dt*40) { S.style(S.HOME, c[0]*3.4, c[1]*3.4, c[2]*3.4, .006, 1.5, 0, .04); S.emit(l.p[0]+rnd(-.4, .4), l.p[1]+rnd(-.9, .9), l.p[2]+rnd(-.4, .4), l.n[0]*2+rnd(-1, 1), rnd(-1, 1), l.n[2]*2+rnd(-1, 1), rnd(.45, .8)); } }
    for (let i = 0; i < lines.length; i++) if (lines[i].on) { lines[i].on = false; taut(lines[i]); } };
  // the Choir's shared nerve: a cord from each to the nearest other. A pulse runs down it on every beat, and anything one of
  // them feels (W.ai.waves) can be seen passing through. When the rhythm is broken the cords stutter.
  // one cord. CORD: 0 beat phase, 1 rhythm lost, 2 kick of the beat, 3 strength, 4 break in it, 5 speed of a felt wave
  const CORD = new Float64Array(6), cord = waves => { const D = R.data, ph = CORD[0], ok = 1-CORD[1], punch = CORD[2], al = CORD[3], cut = CORD[4], sp = CORD[5], dx = a1[0]-a0[0], dy = a1[1]-a0[1], dz = a1[2]-a0[2], L = Math.max(.4, Math.sqrt(dx*dx+dy*dy+dz*dz)), sag = .10+L*.045, sx = -dz/L, sz = dx/L; R.cut();
    for (let k = 0; k <= 13; k++) { const s = k/13, e = Math.sin(s*Math.PI), gd = (s-ph*1.25)*5.5, g = Math.exp(-gd*gd)*ok, x = a0[0]+dx*s, y = a0[1]+dy*s-e*sag, z = a0[2]+dz*s; let f = 0; if (waves) for (let i = 0; i < waves.length; i++) { const w = waves[i]; if (!w.on) continue; const wx = x-w.p[0], wz = z-w.p[2], r = Math.sqrt(wx*wx+wz*wz)-w.t*sp, q = Math.exp(-r*r*.7); if (q > f) f = q; }
      const v = al*cut*(.24+.45*punch+2.4*g+3*f), hum = e*Math.sin(s*24-now*34)*.035*(punch+g+f*2), o = R.slot(); D[o] = x+sx*hum; D[o+1] = y+hum; D[o+2] = z+sz*hum; D[o+3] = .0065+.011*(g > f ? g : f); D[o+4] = CYAN[0]*v+f*.5*al; D[o+5] = CYAN[1]*v; D[o+6] = CYAN[2]*v; D[o+7] = 0; } R.cut(); };
  const feels = a => a.team === 'choir' && !a.dead && !a.hidden && (a.alert ?? 0) >= .28;
  // who holds a cord to whom. Kept here and not on the actors, whose shape belongs to others
  const mates = new Map();
  // the nearest other within 14 m that does not already hold a cord to this one
  const partner = (A, i) => { const p = A[i].p; let b = null, best = 196; for (let j = 0; j < A.length; j++) { const o = A[j]; if (j === i || !feels(o) || j < i && mates.get(o) === A[i]) continue; const x = o.p[0]-p[0], y = o.p[1]-p[1], z = o.p[2]-p[2], q = x*x+y*y+z*z; if (q < best) { best = q; b = o; } } return b; };
  const cords = () => { const A = W.actors, B = W.beat, ph = B ? B.phase : clamp((now-beatAt)*2), lost = B?.broken > 0 ? 1 : 0, waves = W.ai?.waves; CORD[0] = ph; CORD[1] = lost; CORD[2] = Math.exp(-ph*5)*(1-lost); CORD[5] = W.ai?.waveSpeed ?? 20; let n = 0;
    for (let i = 0; i < A.length && n < 14; i++) { const a = A[i]; if (!feels(a)) { mates.delete(a); continue; }
      // each looks for its neighbour ten times a second, in turn; two that choose each other share one cord
      let b = mates.get(a); if (b ? !feels(b) || (W.frame+i)%6 === 0 : (W.frame+i)%6 === 0) { b = partner(A, i); if (b) { mates.set(a, b); if (mates.get(b) === a) mates.delete(b); } else mates.delete(a); } if (!b) continue; n++;
      anchor(a, 'neck', a0); anchor(b, 'neck', a1); const near = Math.min(1, Math.max(0, (14-Math.sqrt(far2(a.p, b.p)))/4)), al = Math.min(1, Math.min(a.alert ?? 1, b.alert ?? 1)*1.3); CORD[3] = al*near*near*(3-2*near); CORD[4] = lost ? (Math.sin(now*47+i*3)*Math.sin(now*31+i) > .1 ? .5 : .04) : a.stun > 0 || b.stun > 0 ? .4 : 1; cord(waves); }
    if (mates.size > n && W.frame%60 === 0) for (const a of mates.keys()) if (!A.includes(a)) mates.delete(a);
    for (let i = 0; i < A.length; i++) { const a = A[i]; if (a.channel?.p && !a.dead && !a.hidden) { anchor(a, 'handR', a0); F.line(a0, a.channel.p, CYAN, .008); } } };
  const torches = () => { soft.clearBeams(); const D = soft.list, T = W.ai?.torches, c = W.cam.p; for (let i = 0; i < floods.length; i++) { const b = floods[i]; if (!b.on) continue; b.on = false; const o = soft.beam(), k = b.k*4.2; if (o < 0) continue; for (let j = 0; j < 3; j++) { D[o+j] = b.p[j]; D[o+4+j] = b.d[j]; D[o+8+j] = b.c[j]*k; } D[o+3] = b.reach; D[o+7] = b.half; D[o+11] = -1; }
    if (T) for (let i = 0; i < T.length; i++) { const t = T[i], a = t.actor, P = t.p, on = t.on; if (!(on > .02) || a?.hidden || a?.dead) continue; const q = far2(P, c); if (q > 8100) continue; const u = Math.min(1, (90-Math.sqrt(q))/30), k = on*(1-.85*(W.light.day?.k ?? 0))*(on < .8 ? .55+.45*Math.sin(now*61+P[0])*Math.sin(now*37) : 1)*(t.kind === 'lamp' ? 4.4 : 2.8)*u*u*(3-2*u), o = soft.beam(); if (o < 0) break; for (let j = 0; j < 3; j++) { D[o+j] = P[j]; D[o+4+j] = t.d[j]; } D[o+3] = t.range; D[o+7] = t.angle; D[o+8] = .62*k; D[o+9] = .92*k; D[o+10] = k; D[o+11] = P[0]; } };
  // where the wing sits: on the fins and the line of the back when there is a body, else along the direction of flight
  const FINS = ['1', '2', '3'].map(n => ['finL'+n, 'finR'+n]), fl = [0, 0, 0], fr = [0, 0, 0], ax = [0, 0, 0], ay = [0, 0, 0], az = [0, 0, 0];
  const unit = v => { const l = len3(v) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }, cross = (a, b, o) => { const x = a[1]*b[2]-a[2]*b[1], y = a[2]*b[0]-a[0]*b[2], z = a[0]*b[1]-a[1]*b[0]; o[0] = x; o[1] = y; o[2] = z; };
  const pose = () => { const h = H(), o = glider.own, g = glider.guard, sp = len3(h.v), s = Math.sin(h.yaw), c = Math.cos(h.yaw);
    if (restDir(h, 'finL2') && facing(h, 'chest', AX, ax) && facing(h, 'chest', AY, ay)) { cross(ax, ay, az); for (let i = 0; i < 3; i++) az[i] = -az[i]; anchor(h, 'finL2', a0); anchor(h, 'finR2', a1); for (let i = 0; i < 3; i++) o.C[i] = (a0[i]+a1[i])/2+az[i]*.010; glider.hasFins = 1;
      for (let i = 0; i < 3; i++) { const l = restDir(h, FINS[i][0]), r = restDir(h, FINS[i][1]); facing(h, FINS[i][0], l, fl); facing(h, FINS[i][1], r, fr); const x = (fl[0]-fr[0])*ax[0]+(fl[1]-fr[1])*ax[1]+(fl[2]-fr[2])*ax[2], y = (fl[0]+fr[0])*ay[0]+(fl[1]+fr[1])*ay[1]+(fl[2]+fr[2])*ay[2]; glider.fins[i] = Math.atan2(Math.max(x, 0), -y); glider.reach[i] = RIBS[i][1]*h.body.cur.k[h.body.index[FINS[i][0]]]; glider.tilt[i] = ((fl[0]+fr[0])*az[0]+(fl[1]+fr[1])*az[1]+(fl[2]+fr[2])*az[2])/2; } glider.spread = clamp((glider.fins[0]-.28)/1.6); }
    else { ay[0] = s; ay[1] = 0; ay[2] = c; if (sp > 3) { ay[0] = h.v[0]/sp; ay[1] = h.v[1]/sp*.8; ay[2] = h.v[2]/sp; unit(ay); } ax[0] = ay[2]; ax[1] = 0; ax[2] = -ay[0]; unit(ax); cross(ay, ax, az); const b = -(h.bank ?? 0), cb = Math.cos(b), sb = Math.sin(b); for (let i = 0; i < 3; i++) { const x = ax[i], z = az[i]; ax[i] = x*cb+z*sb; az[i] = z*cb-x*sb; } anchor(h, 'chest', a0); for (let i = 0; i < 3; i++) o.C[i] = a0[i]+az[i]*.18; glider.hasFins = 0; }
    for (let i = 0; i < 3; i++) { o.X[i] = ax[i]; o.Y[i] = ay[i]; o.Z[i] = az[i]; } anchor(h, 'chest', a0); g.C[0] = a0[0]+s*.62; g.C[1] = a0[1]-.02; g.C[2] = a0[2]+c*.62; g.X[0] = c; g.X[1] = 0; g.X[2] = -s; g.Y[0] = 0; g.Y[1] = 1; g.Y[2] = 0; g.Z[0] = s; g.Z[1] = 0; g.Z[2] = c; };

  F.update = dt => {
    const h = H(), c = W.cam; if (first) { first = false; prev[0] = c.p[0]; prev[1] = c.p[1]; prev[2] = c.p[2]; } if (!dt) return; now += dt; if (now > 1024) { now -= 1024; S.shift(1024); X.shift(1024); for (const s of [...seams, ...tips, ...edges, kick]) s.t.shift(1024); for (const L of limbs.values()) for (const q of L) q.t.shift(1024); dashAt -= 1024; beatAt -= 1024; launchAt -= 1024; for (const d of drains) d.at -= 1024; for (const q of paths.values()) q.t.shift(1024); }
    S.now = common.T = now; const V = common.camV, jump = far2(c.p, prev) > 196; for (let i = 0; i < 3; i++) { const v = jump ? 0 : (c.p[i]-prev[i])/dt; V[i] = damp(V[i], v, 14, dt); prev[i] = c.p[i]; }
    S.dry = soft.own.dry = clamp((.62-(W.light.wet ?? 1))/.34); lamps.update(dt); weather.own.rain = rainSet ?? clamp(.56+.20*Math.sin(now*.031+1)+.14*Math.sin(now*.083)); soaked = clamp(soaked+(weather.own.rain > .05 ? dt*.1 : -dt/80)); weather.own.dripping = soaked > .02; weather.update(); soft.update(); soft.drift(dt); smoke?.update(); screen.update(dt); R.begin();
    if (h) { const sp = len3(h.v), playing = W.state === 'play'; anchor(h, 'chest', a2); if (now-launchAt > .5) { S.own.pull[0] = a2[0]+h.v[0]*.03; S.own.pull[1] = a2[1]+h.v[1]*.03; S.own.pull[2] = a2[2]+h.v[2]*.03; }      // after a launch the gathering sparks end where he stood, or they are drawn out behind him into lines of several metres
     
      if (h.gliding !== undefined) glider.set(!!h.gliding && winged()); pose(); if (!winged()) glider.spread = 0; glider.update(dt, sp, h.lumen ?? 60, W.combat?.shield ?? 0); trails(dt); ribs();
      // before threads(), which builds all lines of this picture: after it the line to the hook would be one step behind his hand
      const te = h.tether; if (te) { const q = te.p ?? te; anchor(h, 'handR', a1); const lt = h.suit?.light ?? GOLD; F.line(a1, q, lt, .011); if (!held) { S.face(KIND.star, q[0], q[1], q[2], .2, .8, .2, lt[0]*3.6, lt[1]*3.6, lt[2]*3.6); S.style(S.STREAK, lt[0]*5, lt[1]*4, lt[2]*3, .005, 2.4, 9, .028); cone(14, q, [0, -.3, 0], .9, 2, 7, .15, .45); flash(q, lt === GOLD ? AMBER : lt, 9, 5, .2); } } held = !!te;
      threads(dt);
      // the sign he is reaching for starts to give before he gets there
      const nr = h.near; if (nr && now-launchAt > .5 && Math.random() < dt*36) { const c = nr.color; anchor(h, 'handR', a1); S.style(S.HOME, c[0]*3.6, c[1]*3.6, c[2]*3.6, .006, 1.6, 0, .045); S.emit(nr.p[0]+rnd(-.4, .4), nr.p[1]+rnd(-.8, .8), nr.p[2]+rnd(-.4, .4), h.v[0]*.5+rnd(-1, 1), h.v[1]*.4+rnd(-1, 1), h.v[2]*.5+rnd(-1, 1), rnd(.25, .4)); }
      if (h.charge > .02 && Math.random() < dt*70*h.charge) { const a = rnd(0, TAU), r = rnd(.7, 1.7); S.style(S.HOME, 4.2, 1.9, .45, .0055, 1, 0, .05); S.emit(h.p[0]+Math.cos(a)*r, h.p[1]+rnd(.05, .4), h.p[2]+Math.sin(a)*r, -Math.sin(a)*2.5, rnd(0, 1), Math.cos(a)*2.5, rnd(.25, .5)); }
      // water on the lens after a dive or a face full of rain
      if (sp > 24 && h.v[1] < -9) dive = Math.min(1, dive+dt*1.1); else if (dive > .05) { wet = Math.min(.85, Math.max(wet, dive*.85)); dive = Math.max(0, dive-dt*2); } wet = Math.max(wet-dt*.17, c.dir[1] > .35 ? .10 : 0); U.wetness = playing ? wet*Math.min(1, weather.own.rain*1.7) : 0;
      const fast = still() || !playing ? 0 : smooth(33, 62, sp); U.speed = damp(U.speed, fast, 5, dt); const vp = c.vp, x = c.p[0]+h.v[0], y = c.p[1]+h.v[1], z = c.p[2]+h.v[2], w = vp[3]*x+vp[7]*y+vp[11]*z+vp[15]; if (w > 1) { U.aim[0] = clamp((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w, -.6, .6); U.aim[1] = clamp((vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w, -.6, .6); }
      const f = clamp((h.hp ?? 100)/(h.maxHp ?? 100)); faint = damp(faint, W.state === 'dead' ? 1 : playing || W.state === 'pause' ? smooth(.42, .06, f) : 0, 3, dt); const hb = now*(1.1+faint*.5)%1; U.low = faint; U.beat = Math.exp(-hb*9)+.6*Math.exp(-Math.abs(hb-.24)*16); hurt = Math.max(0, hurt-dt*3.2); U.hurt = hurt*(still() ? .5 : 1);
      const s = playing && W.input.down('sense') ? 1 : 0; if (s && sense < .05) senseR = 0; sense = damp(sense, s, s ? 7 : 6, dt); if (sense < .003) sense = 0; senseR = Math.min(90, senseR+dt*46); U.sense = sense; U.pulse = senseR; U.heart[0] = a2[0]; U.heart[1] = a2[1]; U.heart[2] = a2[2];
      if (sense) for (let i = 0; i < 24; i++) { const l = lamps.slot[i], o = i*4; if (!l || l.kind === 'window') { U.mk[o+3] = 0; continue; } U.mk[o] = l.p[0]; U.mk[o+1] = l.p[1]; U.mk[o+2] = l.p[2]; U.mk[o+3] = Math.max(.02, l.charge)*lamps.gain[i]; U.mc[o] = .25+l.color[0]*.9; U.mc[o+1] = .25+l.color[1]*.9; U.mc[o+2] = .25+l.color[2]*.9; }
      const g = W.grade ??= {}; g.saturation = 1.08*(1-.45*faint)*(1-.35*sense); g.vignette = .42+.20*faint+.16*sense; }
    X.update(dt, now); lark(dt); cords(); torches(); weather.torches(soft.list, soft.beams); };

  const blend = () => { gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.depthMask(false); };
  // by day drops and steam take their light from the sky, and torches hardly show against it
  F.draw = (vp, right, up) => { const c = W.cam, L = W.light, C = common, dayK = L.day?.k ?? 0; C.vp = vp; for (let i = 0; i < 3; i++) { C.eye[i] = c.p[i]; C.camR[i] = right[i]; C.camU[i] = up[i]; C.amb[i] = ((L.skyCol?.[i] ?? .05)*1.3+(L.moonCol?.[i] ?? .2)*.10)*(1-dayK)+(dayK > 0 ? (L.day.zen[i]+L.day.hor[i])*.55+L.moonCol[i]*.05 : 0)*dayK; } const l = len3(c.dir) || 1; for (let i = 0; i < 3; i++) C.camF[i] = c.dir[i]/l; C.fogDen = L.fogDen ?? .004; C.pix = 2*Math.tan(c.fov/2)/G.canvas.height;
    blend(); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); R.draw(); glider.draw(); craft.draw(); weather.draw(); S.draw(); gl.disable(gl.BLEND); gl.depthMask(true); };
  // The soft things in their small picture. render/haze.js calls soften() and lays the result over the city together with its own light: add rgb, multiply what is behind by a. t: a target of the same size
  // with the distance in its alpha. Gives back null when nothing soft is in view. Whoever calls it is in charge of laying it over in this frame; without a caller, after() does it
  let asked = false;
  const small = (s, air) => { low.clear(); soft.mark(low); smoke?.mark(low); if (!low.any) return null; low.begin(s.w, s.h, air); soft.own.lowDepth = low.own.lowDepth; soft.plumes(); smoke?.draw(); low.shine(); soft.draw(); low.end(); return low.own.sum; };
  F.soften = (c, t, w, h) => { const s = W.post.scene; asked = true; screen.begin(c); soft.own.inv = U.inv; gl.disable(gl.DEPTH_TEST); return small(s, t && w === Math.floor(s.w/STEP) && h === Math.floor(s.h/STEP) ? t.tex : null); };
  // First everything that has a target of its own, then the big picture, opened once
  F.after = c => { const s = W.post.scene; screen.begin(c); soft.own.inv = U.inv; U.veil = smooth(0, 1, H()?.faded ?? 0); U.rain = weather.own.rain; blend(); gl.disable(gl.DEPTH_TEST); screen.grab(U.veil > .02 ? H() : null);
    if (!asked) small(s, null); screen.target(); if (!asked) low.lay(); asked = false; if (U.veil) screen.veiled(H()); screen.field(); screen.ghosts(); screen.bent(); screen.front(); gl.disable(gl.BLEND); gl.depthMask(true); };
  return F;
}
