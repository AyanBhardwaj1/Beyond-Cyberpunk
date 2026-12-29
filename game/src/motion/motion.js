// The motion layer: one pass over everybody near the camera, after movement, enemies, gear and combat have posed them. It takes the pose in body.cur, and puts back
// one that has weight: no joint jumps when a clip changes, planted feet stay planted, hands and feet arrive where they are meant to.
// It never touches p, v, yaw, act or the camera. W.settings.motion = false: every pose goes through untouched, and cut() says no, so the pose makers use their own crossfades.
//   W.motion.update(dt)            once per frame after combat
//   W.motion.cut(actor, secs, act) the next pose of this actor comes from another clip: carry the difference over for about secs. False when nobody will
//   W.motion.of(actor)             what the layer knows about a body, for tests:  { J joints, F feet, H hands, G weight }
//   W.motion.stats                 { bodies, full }
import { T, NOW, DT, REAL, CUT, SPEED, HL, HR, DROP, RY, BY, YAW, COS, SIN, SCALE, IS, ACT, STRIKES, SUFFERS, FRESH, LOOSE, LIES, RIDES } from './tune.js';
import { Joints, rateFor } from './joints.js';
import { Feet, groundAt, AT } from './feet.js';
import { Weight } from './weight.js';
import { Hands } from './hands.js';
import { Swing } from './swing.js';
const { sin, cos, exp, abs, sqrt, min, max, round, PI } = Math, TAU = PI*2, wrap = a => a-TAU*round(a/TAU), FAR = new Float64Array(1), wait = new Float64Array(2);
const LEAVE = { held: 1, hoisted: 1, hanging: 1 };      // somebody else has hold of these. Whoever is swung is not among them: the two hold each other (hands.js)

// moves in which nothing is planted: he steps on the spot while his body whirls, runs in, or comes off a wall
const FREE = { wall_spring: 1, air_wheel: 1, close_in: 1 }, loose = c => FREE[c.name] === 1 || c.name === 'slam' && !c.struck || c.name === 'carousel' && c.left <= 0 && c.left > -(c.move?.active ?? 0);
const upright = n => n === 'falter' || n === 'parried' || n === 'dazzled' || n === 'rise' || n.charCodeAt(0) === 104 /* hurt_ */;
function busy(c) {
  if (!c) { IS.fill(0); NOW[BY] = 0; return; } const react = !!c.react; IS[ACT] = 1; IS[STRIKES] = c.move ? 1 : 0; IS[SUFFERS] = react ? 1 : 0; IS[FRESH] = react && c.place && c.t < .05 ? 1 : 0; IS[LOOSE] = loose(c) ? 1 : 0; IS[LIES] = react && !upright(c.name) ? 1 : 0; IS[RIDES] = c.ride ? 1 : 0; NOW[BY] = c.move && c.left > 0 ? c.left : 0;
}

export function createMotion(W) {
  const all = new WeakMap(), M = { T, stats: { bodies: 0, full: 0 } }, on = () => W.settings.motion !== false, alone = a => { const c = a.act; return !!c && (c.still || c.react && LEAVE[c.name] === 1); };
  const make = b => ({ b, src: b.keep(), out: b.keep(), J: new Joints(b), F: new Feet(b), H: new Hands(b), G: new Weight(b, W), S: new Swing(b), live: false, cut: .5, p: new Float64Array(3), yaw: .5, ry: .5, rv: .5, rr: .5, turned: .5, spun: false, hy: .5, hv: .5, up: .5, see: .5, fall: .5, ground: false, near: false });
  const stateOf = b => { let s = all.get(b); if (!s) { all.set(b, s = make(b)); s.cut = s.yaw = s.ry = s.rv = s.turned = s.hy = s.hv = s.up = s.see = s.fall = 0; s.rr = 30; } return s; };
  const far = a => { if (a === W.hero) { FAR[0] = 0; return; } const c = W.cam.p, e = W.cam.dir, x = a.p[0]-c[0], y = a.p[1]-c[1], z = a.p[2]-c[2], d = sqrt(x*x+y*y+z*z); FAR[0] = d < T.mid && x*e[0]+y*e[1]+z*e[2] < -T.back ? T.mid : d; };
  // a body nobody looks after: show the pose maker's own pose, and start afresh next time
  const leave = st => { if (!st.live) return; st.live = false; st.cut = 0; if (st.b.cur === st.out) st.b.use(st.src); };
  const begin = (st, a) => { st.live = true; st.J.reset(); st.F.reset(); st.H.reset(); st.G.reset(a); st.S.reset(); st.ry = st.rv = st.hy = st.hv = st.up = st.see = st.fall = 0; st.turned = 0; st.spun = false; st.yaw = NOW[YAW]; st.ground = false; st.p[0] = a.p[0]; st.p[1] = a.p[1]; st.p[2] = a.p[2]; };

  M.cut = (a, secs, act) => { const b = a.body; if (!on() || !b || act && act.react && LEAVE[act.name] === 1) return false; const st = all.get(b); if (!st || !st.live) return false; st.cut = act && act.react && act.place ? min(secs, T.punch) : secs; return true; };
  M.of = a => a.body && all.get(a.body);

  const one = a => {
    far(a); const dt = NOW[DT], real = NOW[REAL], b = a.body, d = FAR[0]; if (d > T.far || a.hidden || alone(a) || !b.hipsI) { const s = all.get(b); if (s) leave(s); return; }
    const st = stateOf(b), { src, out, J, F, G } = st; if (b.cur !== out) src.copy(b.cur); const v = a.v, yaw = NOW[YAW] = a.yaw, sc = NOW[SCALE] = a.scale ?? 1; NOW[COS] = cos(yaw); NOW[SIN] = sin(yaw); const speed = sqrt(v[0]*v[0]+v[2]*v[2]), gx = a.p[0]-st.p[0], gy = a.p[1]-st.p[1], gz = a.p[2]-st.p[2], gone = sqrt(gx*gx+gy*gy+gz*gz);
    if (!st.live || gone > 1.5+2*dt*(speed+abs(v[1]))) begin(st, a); const full = d < T.near, some = d < T.mid, cut = st.cut, by = (busy(a.act), NOW[BY]); st.cut = 0;
    if (some !== st.near) { st.near = some; if (!some) { F.reset(); G.reset(a); st.hy = st.hv = st.up = st.see = 0; } }      // coming back later, his feet start from where they are then

    let turn = false;
    // heading: a jump is carried like a joint, and the root bone turns the whole body back by what is left
    { const step = wrap(yaw-st.yaw), w = step/dt; if (abs(w-st.turned) > T.turnPop && abs(step) > .16 && !st.spun) { turn = st.spun = true; st.turned = 0; st.ry = wrap(st.ry-step); st.rr = rateFor(by ? min(T.turnFor, max(.06, by)) : T.turnFor); } else { st.turned = w; st.spun = false; } if (st.ry || st.rv) { const y = st.rr, e = exp(-y*real), j = st.rv+st.ry*y; st.ry = e*(st.ry+j*real); st.rv = e*(st.rv-j*y*real); if (abs(st.ry) < 1e-3 && abs(st.rv) < .01) st.ry = st.rv = 0; } st.yaw = yaw; }
    // kerbs and stairs: the feet are up at once, the hips follow. On a whole flight they learn how fast it goes up, and do not stay behind
    { const lift = a.floor?.moving && a.floor.vel ? a.floor.vel[1]*dt : 0, dy = a.p[1]-st.p[1]-lift; const step = some && a.grounded && st.ground && abs(dy) > .02 && abs(dy) < .6 ? dy : 0; st.up += (step/dt-st.up)*(1-exp(-12*dt)); if (abs(st.up) < .01) st.up = 0; if (step || st.up) st.hy = max(-.40, min(.40, st.hy-step+T.climb*st.up*dt)); 
      // he sees the next stair: the hips begin to go up or down just before it
      let see = 0; if (full && a.grounded && !IS[ACT] && speed > .8) { AT[0] = a.p[0]+v[0]*T.look; AT[1] = a.p[1]; AT[2] = a.p[2]+v[2]*T.look; groundAt(W.city.solid); const g = AT[1]-a.p[1]; if (abs(g) > .02 && abs(g) < .40) see = g*.5; } st.see += (see-st.see)*(1-exp(-22*dt)); if (abs(st.see) < 1e-3) st.see = 0;
      if (st.hy || st.hv || st.see) { const y = rateFor(T.step), e = exp(-y*dt), x = st.hy-st.see, j = st.hv+x*y; st.hy = st.see+e*(x+j*dt); st.hv = e*(st.hv-j*y*dt); if (!st.see && abs(st.hy) < 1e-3 && abs(st.hv) < .01) st.hy = st.hv = 0; }
      // he comes down: the fall runs on into his legs, it does not stop in one picture. Set onto an edge, his feet go up at once and his hips follow out of the crouch
      if (a.grounded) { if (some && !st.ground && !IS[ACT] && a.state === 'ground') { const f = max(-T.giveMost, min(0, st.fall)), d = a.p[1]-st.p[1]; if (abs(d) < .7) { st.hv += f*T.give; st.hy = max(-.45, st.hy+min(0, f*dt*T.give-(d > 0 ? d : d*T.give))); } } st.fall = 0; } else st.fall = (a.p[1]-st.p[1])/dt; st.ground = a.grounded; st.p[0] = a.p[0]; st.p[1] = a.p[1]; st.p[2] = a.p[2]; }

    if (some) { F.plan(st, a, src); F.ride(a); } NOW[CUT] = cut; NOW[SPEED] = speed; J.carry(src, out, IS[FRESH] === 1); out.ik.set(src.ik); out.grip.set(src.grip); out.open.set(src.open); if (src.fist) out.fist.set(src.fist);
    if (some) {
      NOW[CUT] = cut; st.H.hold(src, J); NOW[HL] = st.H.w[0]; NOW[HR] = st.H.w[1]; G.lay(a, out, full, a === W.hero, J.cut); if (a === W.hero) st.S.lay(a, out, J.cut);
      F.place(a, src, out, W.city.solid, full, turn); out.hips[1] += NOW[DROP]+st.hy/sc;
    }
    if (st.ry) { const r = J.root, h = st.ry/2; if (r >= 0) { out.q[r*4] = out.q[r*4+2] = 0; out.q[r*4+1] = sin(h); out.q[r*4+3] = cos(h); } } else if (J.root >= 0) { const r = J.root*4; out.q[r] = out.q[r+1] = out.q[r+2] = 0; out.q[r+3] = 1; }
    b.use(out); if (some) { for (let i = 0; i < 6; i++) b.fk(out, i); F.solve(out); if (full) { NOW[RY] = a.state === 'ledge' || a.state === 'wall' ? 0 : st.ry; st.H.again(src, out, J); st.H.strike(a, out, W.hero); } F.note(a); }
    b.stale = true; J.remember(src, out); M.stats.bodies++; if (full) M.stats.full++;
  };

  M.update = dt => {
    M.stats.bodies = M.stats.full = 0; const list = W.actors; if (!on()) { for (let i = 0; i < list.length; i++) { const b = list[i].body, s = b && all.get(b); if (s) leave(s); } return; }
    if (!(dt > 1e-5)) return; wait[0] += dt; wait[1] += W.freeze > 0 && dt < .0021 ? min(.05, dt/.02) : dt;      // in a hit-stop the pose still settles into the blow. The step in which the blow lands is still a whole one
    if (W.last === false) return;      // several steps for one picture: only the one that is drawn gets a pose, for all of them together
    NOW[DT] = min(.1, wait[0]); NOW[REAL] = min(.1, wait[1]); wait[0] = wait[1] = 0; for (let i = 0; i < list.length; i++) if (list[i].body) one(list[i]);
  };
  return M;
}
