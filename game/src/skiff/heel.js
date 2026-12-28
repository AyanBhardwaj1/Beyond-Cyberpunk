// HEEL JETS: short thrust from the boots. One key, and what he is doing decides what it does:
//   on the ground   a high start            in the air     a second jump, twice before he has to touch something
//   on the wing     a push forward          at a wall      a sprint along or up it for as long as it burns
//   falling with crouch held                straight down, faster than any fall
// Events: gear { id: 'heel', kind: 'jump' | 'air' | 'wing' | 'wall' | 'slam' | 'empty', p }
import { clamp, damp, smooth } from '../engine/math.js';
import { bone } from './bones.js';
const J = { cost: 9, cool: .28, many: 2, ground: 1.5, air: 1.2, on: 4.2, wing: 10, wall: 1.65, up: 10.5, secs: 1.5, high: 1.0, slam: 52, burn: .34 };
export default X => {
  const { W, H } = X, L = [0, 0, 0], R = [0, 0, 0], dir = [0, -1, 0], opt = { len: .55, r: .035, wide: 1 }, wide = { len: 1.1, r: .05, wide: 1 }; let left = J.many, burn = 0, k = 0, wall = 0, mode = '', slam = false, touch = 0;
  const lit = (m, secs) => { mode = m; burn = secs; api.on = true; X.tell('heel', m); X.shot('swing0', { gain: .35, rate: 1.7 }); X.hum(38, 62, .22, .08); H.flare = Math.max(H.flare ?? 0, .8); X.flash([H.p[0], H.p[1]+.1, H.p[2]], 5, 13, .22); };
  function go() {
    if (H.act && !H.act.free) return; const M = H.move, st = H.state, v = H.v, wish = M.wish; if (st === 'ledge' || st === 'tether' || H.tether) return; if (!left && st !== 'ground' && st !== 'slide' && st !== 'wall') { X.tell('heel', 'empty'); X.shot('tick', { gain: .2, rate: .6 }); return; }
    if (!X.pay(api)) return; api.wait = 1;
    if (st === 'wall') { wall = H.wallUp ? J.high : J.secs; M.wallBoost = J.wall; M.S.t = 0; M.S.vy = Math.max(M.S.vy, H.wallUp ? 9 : 3.5); return lit('wall', wall); }
    if (st === 'glide' || H.gliding) { left--; M.F.speed = Math.min(M.F.speed+J.wing, 62); M.F.stall = 0; H.shake?.(.14, [0, 0, 0]); return lit('wing', .4); }
    if (st === 'ground' || st === 'slide' || st === 'perch') { M.jump(J.ground); M.S.cut = false; H.p[1] += .02; if (M.len > .2) { v[0] += wish[0]*2.5; v[2] += wish[1]*2.5; } W.fx?.launch?.(H.p, .35); H.shake?.(.16, [0, 1, 0]); return lit('jump', J.burn); }
    if (W.input.down('crouch') && H.above > 3) { left = 0; slam = true; v[0] *= .35; v[2] *= .35; v[1] = Math.min(v[1], -J.slam); M.S.dive = true; H.shake?.(.2, [0, -1, 0]); W.fx?.bend?.([H.p[0], H.p[1]+1, H.p[2]], 2, .3, .03); return lit('slam', .5); }
    left--; const up = v[1]; M.jump(J.air); M.S.cut = false; v[1] = Math.max(v[1], up); if (M.len > .2) { v[0] += wish[0]*J.on; v[2] += wish[1]*J.on; const s = Math.hypot(v[0], v[2]), top = Math.max(16, s-J.on); if (s > top) { v[0] *= top/s; v[2] *= top/s; } } H.shake?.(.12, [0, 1, 0]); lit('air', J.burn); }
  W.on('land', e => { if (slam) { slam = false; W.fx?.wave?.(H.p, 14, 24, [1, .55, .16], { width: .8 }); W.fx?.burst?.(H.p, 6); for (const a of W.actors) { if (a.team !== 'choir' || a.dead) continue; const x = a.p[0]-H.p[0], z = a.p[2]-H.p[2], d = Math.hypot(x, z); if (d > 7.5 || Math.abs(a.p[1]-H.p[1]) > 2.5 || a.act?.react) continue; W.combat.hit(H, a, { move: 'heel', damage: 16*(1-d/11), push: 7*(1-d/9), lift: 4, stun: 1.2, kind: 'burst', effect: d < 5 ? 'launch' : undefined, quiet: true, dir: [x/(d || 1), 0, z/(d || 1)] }); } } });
  const api = {
    id: 'heel', name: 'HEEL JETS', slot: 7, cost: J.cost, cool: J.cool, on: false, tune: J, up: { name: 'Spare Charge', cost: 4, line: 'Heel jets fire three times before you have to touch something.', tune: { many: 3 } }, line: 'Thrust from the boots: jump again, sprint on walls, slam.',
    icon: '-.42 .9 -.42 .1 .5 -.02 .62 -.2 .55 -.38 -.45 -.38 -.55 .1 -.42 .9|-.42 -.55 -.42 -.95|-.12 -.55 -.12 -.8|.18 -.55 .18 -.95|.44 -.55 .44 -.75',
    press() { go(); return true; }, ready() {}, hold() {}, release() {}, away() {}, use() { go(); }, stop() { burn = k = wall = 0; slam = false; if (H.move) H.move.wallBoost = 1; api.on = false; left = J.many; }, get left() { return left; },
    update(dt) {
      if (left < J.many && (H.grounded || H.state === 'wall' || H.state === 'ledge' || H.state === 'perch' || H.tether || H.act?.skiff)) { if ((touch += dt) > .12) { left = J.many; touch = 0; } } else touch = 0; if (slam && (H.state === 'glide' || H.act && !H.act.free || H.grounded && H.v[1] > -1)) slam = false;
      if (wall > 0) { wall -= dt; if (H.state === 'wall') { const Q = H.move.S; Q.t = Math.min(Q.t, .06); Q.vy = Math.max(Q.vy, H.wallUp ? J.up : 1.2); } if (H.state !== 'wall' && H.state !== 'air' || wall <= 0) { wall = 0; H.move.wallBoost = 1; burn = Math.min(burn, .1); } }
      if (burn <= 0 && k <= .01) { api.on = false; return; } burn -= dt; k = damp(k, burn > 0 ? 1 : 0, burn > 0 ? 40 : 12, dt); if (k < .02) return; bone(H, 'footL', L, 0, -.05, -.06); bone(H, 'footR', R, 0, -.05, -.06); const v = H.v, s = Math.hypot(v[0], v[1], v[2]); if (mode === 'slam') { dir[0] = 0; dir[1] = 1; dir[2] = 0; } else if (s > 2) { const u = mode === 'jump' || mode === 'air' ? 1.2 : .15; dir[0] = -v[0]/s; dir[1] = -v[1]/s-u; dir[2] = -v[2]/s; const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; for (let i = 0; i < 3; i++) dir[i] /= l; } else { dir[0] = dir[2] = 0; dir[1] = -1; }
      const o = mode === 'slam' || mode === 'jump' ? wide : opt; W.fx?.jet?.(L, dir, k, o); W.fx?.jet?.(R, dir, k, o); if (mode === 'air' || mode === 'jump') X.body.ribs(.45*k, .8); if (H.above < 4 && mode !== 'wing') W.fx?.downwash?.(H.p, k*.7); },
    draw() {}, glow() {} };
  return api; };
