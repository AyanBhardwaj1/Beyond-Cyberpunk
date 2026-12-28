// The motion layer: one pass over everybody near the camera, after movement, enemies, gear and combat have posed them. It takes the pose in body.cur, and puts back
// one that has weight: no joint jumps when a clip changes, planted feet stay planted, hands and feet arrive where they are meant to.
// It never touches p, v, yaw, act or the camera. W.settings.motion = false: every pose goes through untouched, and cut() says no, so the pose makers use their own crossfades.
//   W.motion.update(dt)            once per frame after combat
//   W.motion.cut(actor, secs, act) the next pose of this actor comes from another clip: carry the difference over for about secs. False when nobody will
//   W.motion.of(actor)             what the layer knows about a body, for tests:  { J joints, F feet, H hands, G weight }
//   W.motion.stats                 { bodies, full }
import { T, NOW } from './tune.js';
import { Joints, rateFor } from './joints.js';
import { Feet, groundAt, AT } from './feet.js';
import { Weight } from './weight.js';
import { Hands } from './hands.js';
const { sin, cos, exp, abs, atan2, sqrt, min, max } = Math, wrap = a => atan2(sin(a), cos(a));
const LEAVE = { held: 1, hoisted: 1, hanging: 1, swung: 1 };      // somebody else has hold of these

export function createMotion(W) {
  const all = new WeakMap(), M = { T, stats: { bodies: 0, full: 0 } }, on = () => W.settings.motion !== false, alone = a => { const c = a.act; return !!c && (c.still || c.react && LEAVE[c.name] === 1); };
  const make = b => ({ b, src: b.keep(), out: b.keep(), J: new Joints(b), F: new Feet(b), H: new Hands(b), G: new Weight(b), live: false, cut: 0, p: [0, 0, 0], yaw: 0, ry: 0, rv: 0, rr: 30, turned: 0, spun: false, hy: 0, hv: 0, up: 0, see: 0, ground: false });
  const stateOf = b => { let s = all.get(b); if (!s) all.set(b, s = make(b)); return s; };
  const far = a => { const c = W.cam.p; return a === W.hero ? 0 : sqrt((a.p[0]-c[0])**2+(a.p[1]-c[1])**2+(a.p[2]-c[2])**2); };
  // a body nobody looks after: show the pose maker's own pose, and start afresh next time
  const leave = st => { if (!st.live) return; st.live = false; st.cut = 0; if (st.b.cur === st.out) st.b.use(st.src); };
  const begin = (st, a) => { st.live = true; st.J.reset(); st.F.reset(); st.H.reset(); st.G.reset(a); st.ry = st.rv = st.hy = st.hv = st.up = st.see = 0; st.turned = 0; st.spun = false; st.yaw = a.yaw; st.ground = false; st.p[0] = a.p[0]; st.p[1] = a.p[1]; st.p[2] = a.p[2]; };

  M.cut = (a, secs, act) => { const b = a.body; if (!on() || !b || act && act.react && LEAVE[act.name] === 1) return false; const st = all.get(b); if (!st || !st.live) return false; st.cut = act && act.react && act.place ? min(secs, T.punch) : secs; return true; };
  M.of = a => a.body && all.get(a.body);

  const one = (a, dt, real) => {
    const b = a.body, d = far(a); if (d > T.far || a.hidden || alone(a) || !b.hipsI) { const s = all.get(b); if (s) leave(s); return; }
    const st = stateOf(b), { src, out, J, F, G } = st; if (b.cur !== out) src.copy(b.cur); const v = a.v, speed = sqrt(v[0]*v[0]+v[2]*v[2]), gone = sqrt((a.p[0]-st.p[0])**2+(a.p[1]-st.p[1])**2+(a.p[2]-st.p[2])**2);
    if (!st.live || gone > 1.5+2*dt*(speed+abs(v[1]))) begin(st, a); const full = d < T.near, some = d < T.mid, cut = st.cut, by = a.act?.move && a.act.left > 0 ? a.act.left : 0; st.cut = 0;

    let turn = false;
    // heading: a jump is carried like a joint, and the root bone turns the whole body back by what is left
    { const step = wrap(a.yaw-st.yaw), w = step/dt; if (abs(w-st.turned) > T.turnPop && abs(step) > .16 && !st.spun) { turn = st.spun = true; st.turned = 0; st.ry = wrap(st.ry-step); st.rr = rateFor(by ? min(T.turnFor, max(.06, by)) : T.turnFor); } else { st.turned = w; st.spun = false; } if (st.ry || st.rv) { const y = st.rr, e = exp(-y*real), j = st.rv+st.ry*y; st.ry = e*(st.ry+j*real); st.rv = e*(st.rv-j*y*real); if (abs(st.ry) < 1e-3 && abs(st.rv) < .01) st.ry = st.rv = 0; } st.yaw = a.yaw; }
    // kerbs and stairs: the feet are up at once, the hips follow. On a whole flight they learn how fast it goes up, and do not stay behind
    { const lift = a.floor?.moving && a.floor.vel ? a.floor.vel[1]*dt : 0, dy = a.p[1]-st.p[1]-lift; const step = some && a.grounded && st.ground && abs(dy) > .02 && abs(dy) < .6 ? dy : 0; st.up += (step/dt-st.up)*(1-exp(-12*dt)); if (abs(st.up) < .01) st.up = 0; if (step || st.up) st.hy = max(-.40, min(.40, st.hy-step+T.climb*st.up*dt)); 
      // he sees the next stair: the hips begin to go up or down just before it
      let see = 0; if (full && a.grounded && !a.act && speed > .8) { AT[0] = a.p[0]+v[0]*T.look; AT[1] = a.p[1]; AT[2] = a.p[2]+v[2]*T.look; groundAt(W.city.solid); const g = AT[1]-a.p[1]; if (abs(g) > .02 && abs(g) < .40) see = g*.5; } st.see += (see-st.see)*(1-exp(-22*dt)); if (abs(st.see) < 1e-3) st.see = 0;
      if (st.hy || st.hv || st.see) { const y = rateFor(T.step), e = exp(-y*dt), x = st.hy-st.see, j = st.hv+x*y; st.hy = st.see+e*(x+j*dt); st.hv = e*(st.hv-j*y*dt); if (!st.see && abs(st.hy) < 1e-3 && abs(st.hv) < .01) st.hy = st.hv = 0; } st.ground = a.grounded; st.p[0] = a.p[0]; st.p[1] = a.p[1]; st.p[2] = a.p[2]; }

    if (some) { F.plan(st, a, src); F.ride(a); } J.carry(src, out, dt, real, cut, by, !!(a.act?.react && a.act.place && a.act.t < .05)); out.ik.set(src.ik); out.grip.set(src.grip); out.open.set(src.open); if (src.fist) out.fist.set(src.fist);
    if (some) {
      NOW[0] = dt; NOW[1] = real; NOW[2] = cut; NOW[3] = speed; NOW[4] = st.H.hold(src, J, 0); NOW[5] = st.H.hold(src, J, 1); G.lay(a, out, full, a === W.hero);
      const drop = F.place(a, src, out, W.city.solid, full, turn), sc = a.scale ?? 1; out.hips[1] += (a.grounded ? drop : 0)+st.hy/sc;
    }
    if (st.ry) { const r = J.root, h = st.ry/2; if (r >= 0) { out.q[r*4] = out.q[r*4+2] = 0; out.q[r*4+1] = sin(h); out.q[r*4+3] = cos(h); } } else if (J.root >= 0) { const r = J.root*4; out.q[r] = out.q[r+1] = out.q[r+2] = 0; out.q[r+3] = 1; }
    b.use(out); if (some) { for (let i = 0; i < 6; i++) b.fk(out, i); F.solve(out, dt); if (full) { st.H.again(src, out, J, a.state === 'ledge' || a.state === 'wall' ? 0 : st.ry); st.H.strike(a, out); } F.note(a, dt); }
    b.stale = true; J.remember(src, out, real); M.stats.bodies++; if (full) M.stats.full++;
  };

  M.update = dt => {
    M.stats.bodies = M.stats.full = 0; const list = W.actors; if (!on()) { for (let i = 0; i < list.length; i++) { const b = list[i].body, s = b && all.get(b); if (s) leave(s); } return; }
    if (!(dt > 1e-5)) return; const real = W.freeze > 0 && dt < .0021 ? min(.05, dt/.02) : dt;      // in a hit-stop the pose still settles into the blow. The step in which the blow lands is still a whole one
    for (let i = 0; i < list.length; i++) if (list[i].body) one(list[i], dt, real);
  };
  return M;
}
