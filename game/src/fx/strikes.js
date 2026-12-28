// The fight in light: what a blow throws off, a different glass for each way to turn one aside, lines that take hold, and the moments a string of blows builds up to.
// One rule for all of it: the body that is hit stays visible. A blow opens a thin hollow ring and throws its sparks sideways, off the body. Nothing bright sits on the point of contact for longer than a blink.
import { KIND } from './sparks.js';
import { anchor } from './anchors.js';
const AMBER = [1, .42, .08], GOLD = [1, .74, .34], PANE = [1, .86, .64], CYAN = [.18, .86, 1], ICE = [.55, 1, 1.05], TAU = 6.2832;
// how the shader draws the pane, see SHAPE_FS. A half on top mirrors it
export const FORM = { parry: 0, parry_side: 1, parry_over: 2, parry_back: 3, parry_two: 4, parry_catch: 5 };
const SIZE = [.98, 1.05, 1.08, 1.10, 1.08, .80], WHIRL = { w: .020, k: .9, life: .34, reach: 4.4, color: AMBER }, WHIRL2 = { w: .011, k: .7, life: .30, reach: 3.6, color: CYAN };
export function createStrikes(W, { S, R, F, screen, cone, floorOf, still }) {
  const V = S.V, H = () => W.hero, light = () => H()?.suit?.light ?? GOLD, d0 = [0, 0, 0], p0 = [0, 0, 0], a0 = [0, 0, 0], a1 = [0, 0, 0], q0 = [0, 0, 0];
  const ropes = Array.from({ length: 10 }, () => ({ a: null, t: 0, haul: -1, right: false, seed: 0 })); let now = 0, tied = 0;
  // a flat fan across the way of the blow. It starts on a small circle, so its middle stays empty
  const fan = (n, p, d, r0, v0, v1, l0, l1, floor, delay = 0) => { const l = Math.sqrt(d[0]*d[0]+d[2]*d[2]); if (l < .2) { cone(n, p, d, .85, v0, v1, l0, l1, floor); return; } const x = d[0]/l, z = d[2]/l;
    for (let i = 0; i < n; i++) { const a = (i+Math.random())/n*TAU, c = Math.cos(a), s = Math.sin(a), v = v0+(v1-v0)*Math.random(), k = (Math.random()*.55-.42)*v; V[0] = p[0]+z*c*r0; V[1] = p[1]+s*r0; V[2] = p[2]-x*c*r0; V[3] = z*c*v+x*k; V[4] = s*v*.85+.6; V[5] = -x*c*v+z*k; V[6] = l0+(l1-l0)*Math.random(); V[7] = floor; V[8] = delay; V[9] = 1; S.fire(); } };
  // sparks along a direction, some time from now
  const later = (n, p, d, spread, v0, v1, l0, l1, floor, delay) => { for (let i = 0; i < n; i++) { const v = v0+(v1-v0)*Math.random(); for (let j = 0; j < 3; j++) { V[j] = p[j]; V[3+j] = (d[j]+(Math.random()*2-1)*spread)*v; } V[6] = l0+(l1-l0)*Math.random(); V[7] = floor; V[8] = delay+Math.random()*.03; V[9] = 1; S.fire(); } };
  const tint = (mode, c, k, size, drag, grav, streak) => S.style(mode, c[0]*k, c[1]*k, c[2]*k, size, drag, grav, streak);
  const ring = (p, s0, s1, life, c, k, delay = 0, thick = .028) => S.face(KIND.shell, p[0], p[1], p[2], s0, s1, life, c[0]*k, c[1]*k, c[2]*k, delay, thick);
  const OLD = .028;      // the picture stands still for up to a tenth of a second at the blow, so everything is born a moment old: that still has the sparks out in the air already
  const X = { glow: 0,
    // w: weight of the blow, 0..1
    contact(at, d, team, w = .3, beat = false, numb = 0) { const e = W.cam.p, ex = e[0]-at[0], ey = e[1]-at[1], ez = e[2]-at[2], el = Math.min(.5, (.16+.16*w)/(Math.sqrt(ex*ex+ey*ey+ez*ez) || 1)), p = [at[0]+ex*el, at[1]+ey*el, at[2]+ez*el],      // on the near side of the body, or a broad chest swallows it
        cold = team === 'choir', c = cold ? CYAN : AMBER, h = cold ? ICE : GOLD, k = (still() ? .55 : 1)*(beat ? 1.3 : 1-.45*numb), f = floorOf(p);
      ring(p, .08, .20+.30*w, .12+.05*w, h, (.7+.45*w)*k, -OLD, .020); S.face(KIND.star, p[0], p[1], p[2], .04, .08+.06*w, .05+.02*w, h[0]*1.9*k, h[1]*1.9*k, h[2]*1.9*k);      // a pinpoint, gone in four frames
      tint(S.STREAK, c, (3.6+1.6*w)*k, .0042+.0014*w, 2.4, 6, .017); fan(Math.round(6+11*w), p, d, .16+.12*w, 7+5*w, 13+14*w, .09, .13+.07*w, f, -OLD);      // they start clear of the fist, go far and are gone at once
      S.style(S.DROP, .6, .68, .72, .007+.002*w, 1.4, 10, .024, 1); cone(Math.round(4+9*w), p, d, .6, 1.5, 3.5+3*w, .22, .55, f); },
    // where on the body: the event gives chest height unless the blow says otherwise
    hit(e) { const t = e.to, P = e.p ?? anchor(t, 'chest', p0), h = t?.h ?? 1.72, usual = t && !t.foe && Math.abs(P[1]-t.p[1]-h*.68) < .05; p0[0] = P[0]; p0[1] = usual && e.place === 'high' ? t.p[1]+h*.85 : usual && e.place === 'low' ? t.p[1]+h*.24 : P[1]; p0[2] = P[2]; const heavy = e.kind === 'heavy'; X.contact(p0, e.dir ?? UP, e.from?.team, heavy ? Math.max(.45, e.force ?? .75) : e.force ?? .28, e.beat, e.numb ?? 0); },
    // d points from him to whoever struck. way: the speed the other is sent off with, so that the glass leans to the right side
    parry(p, d, how, perfect = true, team, way) { const n = FORM[how] ?? 0, cold = team === 'choir', calm = still() ? .5 : 1, k = calm*(perfect ? 1 : .62), s = SIZE[n]*(perfect ? 1 : .78), c = cold ? ICE : PANE, f = floorOf(p), cam = W.cam.dir;
      let x = d[2], z = -d[0]; if (way && way[0]*x+way[2]*z < 0) { x = -x; z = -z; } const left = x*-cam[2]+z*cam[0] < 0;      // is that side to the left on the screen
      S.face(KIND.glass, p[0], p[1], p[2], s*.76, s, n === 5 ? .32 : .40, c[0]*1.9*k, c[1]*1.9*k, c[2]*1.9*k, -.045, n+(left ? .5 : 0)); if (perfect && !n) screen.bend(p[0], p[1], p[2], .90, .36, .030, 1, S.seed); else if (perfect) F.bend(p, .8, .22, .016);
      S.face(KIND.star, p[0], p[1], p[2], .08, .30, .08, 2.4*k, 1.7*k, .9*k); const chips = () => tint(S.CHIP, cold ? ICE : GOLD, 2.8*k, .019, 2.2, 9, 0), hot = () => tint(S.STREAK, cold ? CYAN : AMBER, 5.4*k, .006, 3.2, 8, .03), go = (m, a, b, g, spread, v0, v1, l1, delay = 0) => { d0[0] = a; d0[1] = b; d0[2] = g; later(Math.round(m*(perfect ? 1 : .6)), p, d0, spread, v0, v1, .12, l1, f, delay); };
      if (n === 1) { chips(); go(14, x*.9, .12, z*.9, .30, 3, 9, .7); hot(); go(24, x, .10, z, .16, 7, 17, .34); }                                 // led aside: everything leaves on one side
      else if (n === 2) { chips(); go(16, d[0]*.2, -.25, d[2]*.2, .55, 1.5, 5, .8); hot(); go(13, x*.7, .75, z*.7, .22, 5, 12, .34); go(13, -x*.7, .75, -z*.7, .22, 5, 12, .34); }      // held up over the head: it runs off both ends
      else if (n === 3) { chips(); go(12, -d[0]*.7, .6, -d[2]*.7, .30, 3, 8, .8); hot(); go(26, -d[0]*.85, .55, -d[2]*.85, .20, 6, 14, .4); }     // over the shoulder: forward, the way they fly
      else if (n === 4) { hot(); go(15, x, .15, z, .15, 7, 15, .3); go(15, -x, .15, -z, .15, 7, 15, .3); chips(); go(9, x*.3, .8, z*.3, .35, 3, 7, .8); go(9, -x*.3, .8, -z*.3, .35, 3, 7, .8); }     // two that meet
      else if (n === 5) { hot(); go(10, x*.5, .3, z*.5, .45, 1, 4, .2); go(22, d[0], .06, d[2], .07, 12, 24, .24, .13); }                          // caught, and back where it came from
      else { chips(); cone(18, p, d, .62, 2, 9, .35, .9, f); hot(); cone(18, p, d, .8, 5, 15, .12, .35, f); } },
    // a line has found somebody: a loop that closes on them
    roped(e) { const a = e.actor; if (!a) return; let r = ropes.find(q => q.a === a) ?? ropes.find(q => !q.a); if (!r) return; r.a = a; r.t = 0; r.haul = -1; r.seed = Math.random()*TAU; r.right = tied++%2 === 0; const p = e.p ?? anchor(a, 'chest', p0), L = light(); ring(p, .62, .15, .17, L, 1.7, 0, .034); ring(p, .40, .13, .15, L, 1.1, .05, .034); S.style(S.DROP, .6, .68, .72, .007, 1.4, 10, .024, 1); cone(6, p, UP, .8, 1, 3, .2, .5, floorOf(p)); },
    // everybody at once: the light on the ground and the water round him run inwards
    haul(e) { const p = e.p ?? H().p, f = floorOf(p), L = light(), k = still() ? .6 : 1; for (const r of ropes) if (r.a) r.haul = r.t; S.ground(KIND.ring, p[0], f, p[2], 5.2, 1.0, .013, .42, L[0]*1.8*k, L[1]*1.8*k, L[2]*1.8*k); S.ground(KIND.ring, p[0], f, p[2], 3.6, .7, .010, .34, L[0]*1.2*k, L[1]*1.2*k, L[2]*1.2*k, .07);
      S.style(S.DROP, .75, .84, .88, .009, 1.1, 9, .036, 1); for (let i = 0; i < 44; i++) { const a = Math.random()*TAU, r = 2+Math.random()*3.2, v = -r*(1.6+Math.random()), x = Math.cos(a), z = Math.sin(a); V[0] = p[0]+x*r; V[1] = f+.05; V[2] = p[2]+z*r; V[3] = x*v; V[4] = .5+Math.random()*1.4; V[5] = z*v; V[6] = .28+Math.random()*.22; V[7] = f; V[8] = Math.random()*.08; V[9] = 1; S.fire(); } },
    // the rig draws its light together: motes run into him, a ring closes on his chest, one line of light goes out over the ground
    finisher(e) { const h = H(), p = e.p ?? h.p, f = floorOf(p), L = light(), k = still() ? .55 : 1, wide = e.kind === 'undertow'; X.glow = 1; tied = 0; anchor(h, 'chest', a0); ring(a0, 1.05, .30, .26, L, 1.5*k, 0, .022); ring(a0, .30, .62, .20, L, 1.1*k, .22, .022);
      S.ground(KIND.ring, p[0], f, p[2], .3, wide ? 3.4 : 2.2, .013, .46, L[0]*2*k, L[1]*2*k, L[2]*2*k); if (wide) S.ground(KIND.ring, p[0], f, p[2], .6, 5.6, .008, .52, L[0]*k, L[1]*k, L[2]*k, .06);
      tint(S.HOME, L, 3.4*k, .0062, 1.4, 0, .05); for (let i = 0; i < 26; i++) { const a = Math.random()*TAU, r = 1+Math.random()*1.1, x = Math.cos(a), z = Math.sin(a); V[0] = p[0]+x*r; V[1] = f+.1+Math.random()*2; V[2] = p[2]+z*r; V[3] = -z*3; V[4] = Math.random(); V[5] = x*3; V[6] = .20+Math.random()*.18; V[7] = -1e4; V[8] = 0; V[9] = 1; S.fire(); } },
    // earned, not used yet: small, and on him alone
    flow(e) { const h = H(), n = Math.min(2, e.tier ?? 1), L = light(), k = still() ? .6 : 1; X.glow = Math.max(X.glow, .38*n); anchor(h, 'chest', a0); ring(a0, .20, .40+.10*n, .30, L, (.6+.3*n)*k, 0, .020); if (n > 1) ring(a0, .20, .62, .32, L, .9*k, .10, .020);
      tint(S.EMBER, L, 2.4*k, .0062, 1.6, -1.6, 0); for (let i = 0; i < 6*n; i++) { const a = Math.random()*TAU; V[0] = a0[0]+Math.cos(a)*.26; V[1] = a0[1]-.25+Math.random()*.4; V[2] = a0[2]+Math.sin(a)*.26; V[3] = Math.cos(a)*.4; V[4] = .5+Math.random()*.7; V[5] = Math.sin(a)*.4; V[6] = .4+Math.random()*.4; V[7] = -1e4; V[8] = Math.random()*.15; V[9] = 1; S.fire(); } },
    weave(e) { const h = H(), L = light(); anchor(h, 'handR', a0); ring(a0, .05, .21, .13, L, 1.3, 0, .034); d0[0] = Math.sin(h.yaw); d0[1] = .12; d0[2] = Math.cos(h.yaw); tint(S.STREAK, L, 3.6, .0045, 2.6, 6, .028); later(8, a0, d0, .18, 4, 10, .08, .2, -1e4, 0); },
    shift(by) { for (const r of ropes) r.seed += by*20%TAU; },
    update(dt, t) { now = t; X.glow = Math.max(0, X.glow-dt*(X.glow > .5 ? 1.1 : .8)); for (let i = 0; i < ropes.length; i++) { const r = ropes[i], a = r.a; if (!a) continue; r.t += dt; if (a.dead || a.hidden || r.t > 2.4 || r.haul >= 0 && r.t-r.haul > .42 || !a.foe && r.t > .12 && a.act?.name !== 'roped') { r.a = null; continue; } strand(r); }
      const h = H(), q = h?.act; if (q?.move?.name === 'carousel' && q.struck && !q.gone && q.target?.act?.name === 'swung') whirl(h, q.target); } };
  // a second, loose strand round the taut line. It winds tight, and beads of light run along it: out to them first, back to him in the haul
  const strand = r => { const h = H(), a = r.a, D = R.data, L = light(), t = r.t, home = r.haul >= 0, u = home ? t-r.haul : t; anchor(h, r.right ? 'handR' : 'handL', a0); a1[0] = a.p[0]; a1[1] = a.p[1]+(a.foe ? .9 : 1.15); a1[2] = a.p[2]; const dx = a1[0]-a0[0], dy = a1[1]-a0[1], dz = a1[2]-a0[2], l = Math.sqrt(dx*dx+dz*dz) || 1, sx = -dz/l, sz = dx/l, amp = home ? .012 : .02+.15*Math.exp(-t*5.5), b = home ? 1-u*4.4%1 : u*2.6%1, base = home ? .8 : .34; R.cut();
    for (let i = 0; i <= 22; i++) { const s = i/22, e = Math.sin(s*Math.PI)*amp, w = s*24-now*(home ? -30 : 14)+r.seed, c = Math.cos(w)*e, v = Math.sin(w)*e, gd = (s-b)*8, g = Math.exp(-gd*gd), k = base+(home ? 3.2 : 2.3)*g, o = R.slot(); D[o] = a0[0]+dx*s+sx*c; D[o+1] = a0[1]+dy*s+v; D[o+2] = a0[2]+dz*s+sz*c; D[o+3] = .0045+.009*g; D[o+4] = L[0]*k; D[o+5] = L[1]*k*.8; D[o+6] = L[2]*k*.6; D[o+7] = 0; } R.cut(); };
  // whoever he whirls round draws two lines in the air and throws the rain off
  const whirl = (h, t) => { const x = t.p[0]-h.p[0], z = t.p[2]-h.p[2], l = Math.sqrt(x*x+z*z) || 1; for (let i = 0; i < 2; i++) { q0[0] = t.p[0]+x/l*(i ? .12 : .42); q0[1] = t.p[1]+(i ? 1.42 : .42); q0[2] = t.p[2]+z/l*(i ? .12 : .42); F.trail(i ? 'whirl2' : 'whirl1', q0, i ? WHIRL2 : WHIRL); }
    S.style(S.DROP, .75, .84, .88, .008, 1.2, 9, .034, 1); d0[0] = x/l; d0[1] = .25; d0[2] = z/l; q0[1] = t.p[1]+.3+Math.random(); later(2, q0, d0, .35, 3, 7, .3, .6, floorOf(q0), 0); };
  return X;
}
const UP = [0, 1, 0];
