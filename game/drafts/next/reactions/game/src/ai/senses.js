// What they can see and hear. Everything about being hidden is decided here.
import { clamp, wrap, smooth } from '../engine/math.js';
import { hypot, SEE, HEAR, TYPE, LIGHT } from './tune.js';
export function createSenses(W) {
  const solid = W.city.solid, eye = [0, 0, 0], aim = [0, 0, 0], q = [0, 0, 0], thin = b => b.kind === 'post' || b.kind === 'rail';
  const lit = LIGHT.auto ? W.city.points.patrols.flat().map(p => W.city.lightAt([p[0], p[1]+1, p[2]])).sort((a, b) => a-b) : [], black = lit.length ? lit[0]+.02 : LIGHT.black, bright = lit.length ? clamp(lit[Math.floor(lit.length*LIGHT.auto)], black+.12, .75) : LIGHT.bright;
  const S = { black, bright, light: 0, exposure: 0, torchlit: 0, torches: [], best: 0,
    // how easy the hero is to see right now, 0..1; called ten times a second
    measure(H, dt) {
      q[0] = H.p[0]; q[1] = H.p[1]+1; q[2] = H.p[2]; const l = W.city.lightAt(q); S.light += (l-S.light)*Math.min(1, dt*7); let t = 0; const still = SEE.beam+(1-SEE.beam)*clamp((hypot(H.v[0], H.v[1], H.v[2])-.4)/2.2); for (const c of S.torches) { if (c.on < .3) continue; let k = S.inBeam(c, q); if (k > .05 && still < 1 && !c.sure) k *= Math.max(still*(H.crouch ? .6 : 1), smooth(SEE.touch+1.6, SEE.touch, hypot(c.p[0]-q[0], c.p[2]-q[2])));      // c.sure: this light sees everything. A torch finds movement. Hold still and it slides over you, unless it is right on top of you
        if (k > .05 && solid.clear(c.p, q, thin)) t = Math.max(t, k*c.on); }
      S.torchlit = t; const seenIn = Math.max(smooth(black, bright, S.light), t*.95), sp = H.speed ?? hypot(H.v[0], H.v[1], H.v[2]), move = SEE.still+(1-SEE.still)*clamp(sp/5)+.25*clamp((sp-7)/12);
      S.exposure = Math.max(H.flying ? SEE.thrust : 0, clamp((SEE.dark+(1-SEE.dark)*seenIn)*(H.crouch ? SEE.crouch : 1)*move*(H.gliding ? SEE.glide : 1)*(H.suit?.seen ?? 1)))*(1-clamp(H.veil || 0)); return S.exposure;
    },
    inBeam(c, p) { const x = p[0]-c.p[0], y = p[1]-c.p[1], z = p[2]-c.p[2], d = hypot(x, y, z); if (d > c.range) return 0; const k = (x*c.d[0]+y*c.d[1]+z*c.d[2])/(d || 1), a = Math.acos(clamp(k, -1, 1)); return smooth(c.angle*1.15, c.angle*.55, a)*smooth(c.range, c.range*.5, d); },
    range: x => SEE.near*(.5+.5*smooth(.02, .2, x))+SEE.far*x,
    // how well actor a sees the hero, 0..1. Costs one or two rays, so it is called a few times a second
    see(a, H) {
      const t = TYPE[a.figure], n = a.n; if (a.blind > 0) return 0; eye[0] = a.p[0]; eye[1] = a.p[1]+a.h*.92; eye[2] = a.p[2]; const x = H.p[0]-eye[0], y = H.p[1]+(H.crouch ? .6 : 1.15)-eye[1], z = H.p[2]-eye[2], f = hypot(x, z), d = hypot(f, y), veil = f < SEE.bump && Math.abs(y) < 1.4 ? 0 : clamp(H.veil || 0), bare = 1-veil;      // whoever bumps into him notices
      const R = S.range(S.exposure)*t.eye*(n.dark > .5 ? .8 : 1)*(1-SEE.veil*veil); if (d > R) return 0; const off = Math.abs(wrap(Math.atan2(x, z)-a.yaw-n.lookYaw)); let ang = 1-smooth(SEE.front, SEE.side*(n.wary > 0 || a.mode === 'fight' ? 1.15 : 1), off); if (a.mode === 'fight') ang = Math.max(ang, .35*bare); if (d < 1.5 && !H.crouch) ang = Math.max(ang, .55*bare); if (d < .8) ang = Math.max(ang, .4);
      if (ang <= .02) return 0; const up = Math.atan2(y, f), tilt = Math.abs(up-n.lookPitch), v = up > n.lookPitch ? 1-smooth(.42, 1.05, tilt)*.86 : 1-smooth(.7, 1.3, tilt)*.6;   // people rarely look up
      const k = Math.pow(clamp(1-d/R), .7)*ang*v*bare; if (k < .02+(a.mode === 'fight' ? SEE.vague*veil : 0)) return 0; aim[0] = H.p[0]; aim[2] = H.p[2]; n.ray = !n.ray; aim[1] = H.p[1]+(n.ray ? H.crouch ? .55 : 1.1 : H.crouch ? .95 : 1.6); if (!solid.clear(eye, aim, thin)) { aim[1] = H.p[1]+(n.ray ? H.crouch ? .95 : 1.6 : .7); if (!solid.clear(eye, aim, thin)) return 0; } return k;
    },
    // loudness reaching actor a from a noise at p, 0..1
    hear(a, p, loud) { const r = HEAR.range*loud*(a.n.dark > .5 ? HEAR.dark : 1), d = hypot(p[0]-a.p[0], p[1]-a.p[1], p[2]-a.p[2]); if (d > r) return 0; eye[0] = a.p[0]; eye[1] = a.p[1]+1.6; eye[2] = a.p[2]; aim[0] = p[0]; aim[1] = p[1]+.6; aim[2] = p[2]; if (d > r*HEAR.wall && !solid.clear(eye, aim, thin)) return 0; return 1-d/r; },
    // a friend lying down that a can see
    finds(a, b) { const d = hypot(b.p[0]-a.p[0], b.p[1]-a.p[1], b.p[2]-a.p[2]), lit = b.n.light ?? .5, R = a.torch.on > .4 ? 9 : 4+13*lit; if (d > R) return false; if (d > 2 && Math.abs(wrap(Math.atan2(b.p[0]-a.p[0], b.p[2]-a.p[2])-a.yaw-a.n.lookYaw)) > 1.1) return false; eye[0] = a.p[0]; eye[1] = a.p[1]+1.6; eye[2] = a.p[2]; aim[0] = b.p[0]; aim[1] = b.p[1]+.35; aim[2] = b.p[2]; return solid.clear(eye, aim, thin); },
  };
  return S;
}
