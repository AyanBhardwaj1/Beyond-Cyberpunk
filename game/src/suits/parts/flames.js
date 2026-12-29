// The fire of a suit that flies on thrust: one flare for every nozzle, at the place where the nozzle is in this picture, pointing where the push comes from. All of them go into the one batch that fx.js has for flares, so they cost no draw.
//   const K = (await X.part('flames')).make([{ bone: 'footL', at: [0, -.085, 0] (metres from the joint, rest pose), dir: [0, -1, 0], len: 1 (times the length that thrust.js gives, H.thrust.length, never more than .8 m), r: .05, share: [hover, cruise, boost, brake], swing: 0..1, turn: 'packL', wide: 1 }, ..])
//     swing: how much of its direction follows the push and not the nozzle      turn: this moving part swings about its axis (its x) until it points against the push, least (0) .. most (1.1), and the flare leaves along it; joint and at are then places of the rest pose
//     P.four({ len, r, wide }) is the list for the four nozzles of our fliers: two at the shoulder blades, two at the hips, joints jetBL jetBR jetHL jetHR. Nothing burns in hands or soles
//     A nozzle with `turn` that has a socket of the same name in the model takes its place and direction from there; what stands in the list is only for a figure without a model
//   K.on() from dress      K.update(dt, more)  every step; more: extra strength, for a power      K.wild  0..1 how hard it burns right now
// The flares are short: the legs stay to be seen, and no line of light is drawn behind him.
// Reads the thruster's own numbers, W.hero.move.J: power, hover, boost, brake, kick, push. While that is missing or off there is no fire. The palette entry 'thruster light' of the suit glows with it.
import { clamp } from '../../engine/math.js';
const LIT = 13;      // that entry
export default (W, X) => { const P = {}, F = new Float64Array(12), o = [0, 0, 0], n = [0, 0, 0];
  // a bone of his in the world, rest pose to now: columns x y z and the joint
  const frame = (H, name) => { const b = H.body, i = b?.index?.[name]; if (i === undefined || !b.wp) return false; b.evaluate(); const Q = b.wq, j = i*4, x = Q[j], y = Q[j+1], z = Q[j+2], w = Q[j+3], s = Math.sin(H.yaw), c = Math.cos(H.yaw), k = H.scale ?? 1;
    F[0] = 1-2*(y*y+z*z); F[1] = 2*(x*y+w*z); F[2] = 2*(x*z-w*y); F[3] = 2*(x*y-w*z); F[4] = 1-2*(x*x+z*z); F[5] = 2*(y*z+w*x); F[6] = 2*(x*z+w*y); F[7] = 2*(y*z-w*x); F[8] = 1-2*(x*x+y*y); F[9] = b.wp[i*3]*k; F[10] = b.wp[i*3+1]*k; F[11] = b.wp[i*3+2]*k;
    for (let q = 0; q < 12; q += 3) { const a = F[q], d = F[q+2]; F[q] = a*c+d*s; F[q+2] = -a*s+d*c; } F[9] += H.p[0]; F[10] += H.p[1]; F[11] += H.p[2]; return true; };
  P.four = (o = {}) => { const one = (n, bone, joint, k, share) => ({ bone, turn: n, joint, at: [joint[0], joint[1]-.085, joint[2]-.01], dir: [0, -.995, -.10], len: (o.len ?? 1)*k, r: (o.r ?? .055)*k, wide: o.wide ?? 1.6, least: bone === 'hips' ? -.7 : 0, most: 1.4, share }), B = [.36, .52, .95, .30], P_ = [.28, .26, .60, .80];
    return [one('jetBL', 'chest', [.13, 1.42, -.19], 1, B), one('jetBR', 'chest', [-.13, 1.42, -.19], 1, B), one('jetHL', 'hips', [.17, 1.03, -.13], .78, P_), one('jetHR', 'hips', [-.17, 1.03, -.13], .78, P_)]; };
  P.make = list => { const K = { wild: 0 }, st = new Float64Array(list.length), glow0 = new Float32Array(3), opt = list.map(q => ({ len: q.len ?? 1, r: q.r ?? .05, wide: q.wide ?? 1, color: null })); let lit = null;
    K.on = () => { for (const q of list) if (q.turn) { const s = X.rest?.(q.turn), j = X.joints(q.turn); if (!s || !j || s[0] !== q.turn) continue; q.joint = [j[0], j[1], j[2]]; q.at = [j[0]+s[1][0], j[1]+s[1][1], j[2]+s[1][2]]; if (s[2]) q.dir = [...s[2]]; }      lit = X.H.glow && X.H.glow.length >= LIT*4+3 ? X.H.glow : null; if (lit) for (let i = 0; i < 3; i++) glow0[i] = lit[LIT*4+i]; };
    K.update = (dt, more = 0) => { const H = X.H, J = H.move.J, on = J && J.power > .02 && !H.hidden, pw = on ? Math.min(1, J.power*1.5)*(1+.9*J.kick)*(1+more) : 0; K.wild += (Math.min(1.6, pw)-K.wild)*(1-Math.exp(-16*dt)); if (K.wild < .004) K.wild = 0;
      if (lit && lit === H.glow) { const g = .25+K.wild*2.6; for (let i = 0; i < 3; i++) lit[LIT*4+i] = glow0[i]*g; }
      if (!on) { for (let i = 0; i < list.length; i++) if (list[i].turn && st[i]) { st[i] *= Math.exp(-6*dt); if (Math.abs(st[i]) < .003) st[i] = 0; X.extra(list[i].turn).turn = st[i]; } return; }
      const d = J.push, h = J.hover, b = J.boost, k = J.brake, c = Math.max(0, 1-h-b-k), fl = .93+.07*Math.sin(W.time*47), light = H.suit.light, long = (H.thrust?.length ?? .36*h+.46*c+.72*b+.42*k)*(1+.3*more); let was = '';
      for (let i = 0; i < list.length; i++) { const q = list[i], s = q.share, a = (s[0]*h+s[1]*c+s[2]*b+s[3]*k)*pw*fl, at = q.at, r = q.dir; if (q.bone !== was) { was = q.bone; if (!frame(H, was)) { was = ''; continue; } } let x = at[0], y = at[1], z = at[2], v = r[1], w = r[2]; const u = r[0];
        if (q.turn) { const ly = -(d[0]*F[3]+d[1]*F[4]+d[2]*F[5]), lz = -(d[0]*F[6]+d[1]*F[7]+d[2]*F[8]), want = clamp(Math.atan2(-lz, -ly), q.least ?? 0, q.most ?? 1.1); st[i] += (want-st[i])*(1-Math.exp(-14*dt)); X.extra(q.turn).turn = st[i]; const S = Math.sin(st[i]), C = Math.cos(st[i]), g = q.joint, y1 = y-g[1], z1 = z-g[2], v1 = v*C-w*S; y = g[1]+y1*C-z1*S; z = g[2]+y1*S+z1*C; w = v*S+w*C; v = v1; const j = X.joints(q.bone); if (j) { x -= j[0]; y -= j[1]; z -= j[2]; } }
        for (let e = 0; e < 3; e++) { o[e] = F[e]*x+F[3+e]*y+F[6+e]*z+F[9+e]; n[e] = F[e]*u+F[3+e]*v+F[6+e]*w; } const f = q.swing ?? 0; if (f) for (let e = 0; e < 3; e++) n[e] = n[e]*(1-f)-d[e]*f; const l = Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l;
        if (a > .02) { opt[i].color = light; opt[i].len = Math.min(.8, long*(q.len ?? 1))/(.35+.65*a); W.fx?.jet?.(o, n, a, opt[i]); } } };
    return K; };
  return P; };
