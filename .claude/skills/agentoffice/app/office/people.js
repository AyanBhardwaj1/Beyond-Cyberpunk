// Brings the sculpted people to life: typing, breathing, looking, swivelling to face you, gesturing, talking.
import { v3, quat, m4, clamp, lerp, damp, smooth, wrap, rng } from '../engine/math.js';

export class Person {
  constructor(c, people, i) {
    this.c = c; this.names = people.bones; this.parent = people.parent; this.rest = c.joints; this.B = Object.fromEntries(this.names.map((n, k) => [n, k])); this.r = rng(i*977+13); this.seed = i*1.7;
    this.home = c.desk.yaw+Math.PI; this.yaw = this.home; this.yawV = 0; this.bones = new Float32Array(18*16); this.blink = 0; this.nextBlink = 1+this.r()*3; this.mouth = 0; this.smile = .25; this.mood = .25; this.gaze = [0, 0, 1]; this.look = [0, 0]; this.turn = 0; this.think = 0; this.nextThink = 6+this.r()*14; this.talk = 0; this.talking = false; this.speech = 0; this.glance = [0, 0]; this.nextGlance = 0; this.brow = 0; this.nod = 0; this.visible = true; this.focus = false; this.fill = 0; this.idle = false;
    this.hand = { L: [...this.rest[this.B.handL]], R: [...this.rest[this.B.handR]] };
  }
  get head() { const s = this.c.desk.seat; return [s[0], 1.27, s[2]]; }
  update(dt, t, player, near) {
    const s = this.c.desk.seat, to = [player[0]-s[0], player[1]-1.27, player[2]-s[2]], want = this.focus ? Math.atan2(to[0], to[2]) : this.home, d = Math.hypot(to[0], to[2]);
    this.turn = damp(this.turn, this.focus || this.idle || Math.abs(wrap(this.yaw-this.home)) > .12 ? 1 : 0, 6, dt);            // hands leave the desk before the chair moves
    const go = this.focus ? smooth(.35, .8, this.turn) : 1, err = wrap(want-this.yaw); this.yawV = damp(this.yawV, clamp(err*4.2, -3.4, 3.4)*go, 7, dt); this.yaw += this.yawV*dt;
    this.fill = damp(this.fill, this.focus ? .62 : .10, 3, dt);
    // blinking, thinking, glancing
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blinkT = 0; this.nextBlink = this.r() < .18 ? .22 : 1.8+this.r()*4; } if (this.blinkT !== undefined) { this.blinkT += dt; const b = this.blinkT/.17; this.blink = b < 1 ? Math.sin(b*Math.PI)**.6 : (this.blinkT = undefined, 0); }
    this.nextThink -= dt; if (this.nextThink < 0) { this.thinking = !this.thinking; this.nextThink = this.thinking ? 3+this.r()*3 : 9+this.r()*16; } this.think = damp(this.think, this.thinking && !this.focus ? 1 : 0, 3.2, dt);
    this.nextGlance -= dt; if (this.nextGlance < 0) { this.nextGlance = .5+this.r()*2.2; this.glance = [(this.r()-.5)*(this.focus ? .10 : this.idle ? 1.7 : .75), (this.r()-.5)*(this.idle ? .3 : .10)+(this.focus || this.idle ? 0 : -.16-(this.r() < .2 ? .28 : 0))]; }
    this.talk = damp(this.talk, this.talking ? 1 : 0, 5, dt); this.speech = damp(this.speech, this.talking ? this.speechTarget ?? 0 : 0, 22, dt); this.mouth = this.speech; this.smile = damp(this.smile, this.mood+(near ? .15 : 0), 3, dt);
    // where the head wants to look, relative to the body
    const notice = this.focus || near; let ly, lp; if (notice) { ly = wrap(Math.atan2(to[0], to[2])-this.yaw); lp = Math.atan2(to[1], Math.max(d, .3)); if (Math.abs(ly) > 1.75 && !this.focus) { ly = this.glance[0]; lp = this.glance[1]; } } else { ly = this.glance[0]; lp = this.glance[1]; if (this.think > .4) { lp += .16; ly += .12; } }
    ly = clamp(ly, -1.15, 1.15); lp = clamp(lp, -.45, .5); const k = notice ? 5 : 3.2; this.look[0] = damp(this.look[0], ly*.82, k, dt); this.look[1] = damp(this.look[1], lp*.8, k, dt);
    const gy = clamp(ly-this.look[0], -.5, .5), gp = clamp(lp-this.look[1], -.3, .3); this.eyeY = damp(this.eyeY ?? 0, gy, 18, dt); this.eyeP = damp(this.eyeP ?? 0, gp, 18, dt); this.gaze = v3.norm([Math.sin(this.eyeY), Math.sin(this.eyeP), 1]);
    this.pose(t+this.seed*3);
  }
  pose(t) {
    const { rest, B, parent, talk, turn, think } = this, n = this.names.length, Q = Array.from({ length: n }, quat.id), P = Array.from({ length: n }), X = [1, 0, 0], q = quat.axis, br = Math.sin(t*1.35);
    const beat = Math.sin(t*2.3)*.5+Math.sin(t*3.7+1)*.5, L = {};
    L.root = quat.id(); L.pelvis = quat.id(); L.spine = q(1, 0, 0, .035+.012*br-.05*turn+.05*think); L.chest = quat.mul(q(1, 0, 0, -.015*br+.03*think), q(0, 1, 0, .03*Math.sin(t*.31)+.05*beat*talk));
    const hy = this.look[0], hp = this.look[1], sway = .02*Math.sin(t*.47); L.neck = quat.mul(q(0, 1, 0, hy*.38), q(1, 0, 0, -hp*.35)); L.head = quat.mul(q(0, 1, 0, hy*.62), quat.mul(q(1, 0, 0, -hp*.65+(.045*beat*this.speech)+this.nod), q(0, 0, 1, sway+.05*talk*Math.sin(t*.9)+.09*think)));
    for (const b of ['browL', 'browR']) L[b] = q(0, 0, 1, (b === 'browL' ? 1 : -1)*(.10*this.brow));
    for (let i = 0; i < n; i++) { const nm = this.names[i]; if (/^(arm|fore|hand|fing)/.test(nm)) continue; const p = parent[i]; if (p < 0) { P[i] = [0, 0, 0]; continue; } P[i] = v3.add(P[p], quat.rot(Q[p], v3.sub(rest[i], rest[p]))); if (nm.startsWith('brow')) P[i] = v3.add(P[i], quat.rot(Q[p], [0, .0035*this.brow+.0022*talk*Math.max(0, beat), 0])); if (i) Q[i] = quat.mul(Q[p], L[nm] ?? quat.id()); }
    for (const s of 'LR') {
      const sg = s === 'L' ? 1 : -1, a = B['arm'+s], f = B['fore'+s], h = B['hand'+s], c = B.chest; P[a] = v3.add(P[c], quat.rot(Q[c], v3.sub(rest[a], rest[c])));
      const burst = smooth(-.25, .2, Math.sin(t*.63+sg*.4)+Math.sin(t*.27+1)*.6), type = [rest[h][0]+.018*Math.sin(t*1.1+sg), rest[h][1]+.004*Math.sin(t*9+sg*2)*burst, rest[h][2]+.010*Math.sin(t*.8+sg*2)];
      const lap = [sg*.115, .655, .235], ges = [sg*(.21+.05*Math.sin(t*1.7+sg)), .86+.07*Math.sin(t*2.3+sg*1.3), .30+.05*Math.sin(t*1.9+sg*.6)], chin = v3.add(P[B.head], quat.rot(Q[B.head], [sg*.028, .012, .118]));
      const gw = talk*(s === 'R' ? .95 : smooth(.1, .7, Math.sin(t*.7)))*smooth(-.7, .3, Math.sin(t*.9+(s === 'L' ? 2 : 0))); let T = v3.mix(type, v3.mix(lap, ges, gw), turn); const th = s === 'R' ? think*(1-turn) : 0; T = v3.mix(T, chin, th);
      const la = v3.len(v3.sub(rest[f], rest[a])), lb = v3.len(v3.sub(rest[h], rest[f])); let D = v3.sub(T, P[a]), l = v3.len(D); const m = la+lb-.004; if (l > m) { D = v3.mul(D, m/l); l = m; T = v3.add(P[a], D); } const u = v3.mul(D, 1/l), x = (la*la-lb*lb+l*l)/(2*l), y = Math.sqrt(Math.max(la*la-x*x, 0));
      let pole = [sg*(.55+.2*gw), -1, -.25+.4*th]; pole = v3.norm(v3.mad(pole, u, -v3.dot(pole, u))); P[f] = v3.add(v3.mad(P[a], u, x), v3.mul(pole, y)); P[h] = T;
      const r1 = v3.sub(rest[f], rest[a]), r2 = v3.sub(rest[h], rest[f]); Q[a] = quat.mul(quat.between(quat.rot(Q[c], r1), v3.sub(P[f], P[a])), Q[c]); Q[f] = quat.mul(quat.between(quat.rot(Q[a], r2), v3.sub(P[h], P[f])), Q[a]);
      let hq = quat.id(); const open = quat.mul(q(0, 0, 1, sg*-1.05), q(1, 0, 0, -.35+.25*Math.sin(t*2.1+sg))); hq = quat.slerp(hq, quat.slerp(q(1, 0, 0, .35), open, gw), turn); if (th > .001) hq = quat.slerp(hq, quat.mul(q(0, 0, 1, sg*.25), q(1, 0, 0, -1.35)), th); Q[h] = hq;
      for (const [fn, ph] of [['fingA', 0], ['fingB', 1.9]]) { const k = B[fn+s], tap = Math.max(0, Math.sin(t*(11+sg)+ph+sg)*Math.sin(t*4.3+ph*2))*burst*(1-turn)*(1-th); P[k] = v3.add(P[h], quat.rot(Q[h], v3.sub(rest[k], rest[h]))); Q[k] = quat.mul(Q[h], q(1, 0, 0, .10+.34*tap+.35*turn*(1-gw)+.12*gw+1.1*th)); }
    }
    const root = m4.trs([this.c.desk.seat[0], 0, this.c.desk.seat[2]], quat.axis(0, 1, 0, this.yaw));
    for (let i = 0; i < n; i++) { const m = m4.trs(P[i], Q[i]), r = rest[i]; m[12] -= m[0]*r[0]+m[4]*r[1]+m[8]*r[2]; m[13] -= m[1]*r[0]+m[5]*r[1]+m[9]*r[2]; m[14] -= m[2]*r[0]+m[6]*r[1]+m[10]*r[2]; this.bones.set(m4.mul(root, m), i*16); }
  }
}
