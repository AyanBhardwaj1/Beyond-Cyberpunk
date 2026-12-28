// The Jib (mission 1). The arm she hung under has lost the lamp that balanced it, and it comes down after them: past him, into the yard, and then over like a tree, right where he was going to put her down.
//   const J = jib(M, lying)      lying: it is down already (a later checkpoint)
//     J.drop()     it breaks. J.state: '' | 'swing' | 'fall' | 'stands' | 'leans' | 'lies'        J.down  it stands in the yard or lies there
const ROOT = [-62.8, 126.5, 89.4], FOOT = [-53, 14, 91], LONG = 15, REST = 14.42, EAST = Math.PI/2, UP = Math.PI/2, SHEAR = 1.75, G = 11.5, CLANG = [108.4, 90.4, 72.4, 54.4, 36.4];
const ARM = B => {
  B.mat('coral'); for (const x of [-.42, .42]) for (const y of [-.34, .34]) B.box(x, y, LONG/2, .055, .055, LONG/2, { cut: .1 });
  B.mat('iron'); for (let i = 0; i < 10; i++) { const z = i*1.5, e = i%2 ? 1 : -1; for (const x of [-.42, .42]) B.bar([x, -.34*e, z], [x, .34*e, z+1.5], .03); for (const y of [-.34, .34]) B.bar([-.42*e, y, z], [.42*e, y, z+1.5], .026); } for (const z of [0, 7.5, LONG]) { B.box(0, .34, z, .46, .05, .06, { cut: .1 }); B.box(0, -.34, z, .46, .05, .06, { cut: .1 }); }
  // the root: a torn plate and one bolt. The end: an empty ring, where the lamp hung
  B.mat('dark').box(0, 0, -.12, .62, .52, .10, { cut: .15 }); B.mat('steel'); for (const [x, y] of [[-.4, .3], [.4, .3], [.4, -.3]]) B.bar([x, y, -.22], [x*1.05, y*1.1, -.42], .05); B.mat('dark'); for (let i = 0; i < 8; i++) { const a = i*.785, b = a+.785; B.bar([Math.cos(a)*.62, -.95+Math.sin(a)*.55, LONG-.3], [Math.cos(b)*.62, -.95+Math.sin(b)*.55, LONG-.3], .05); } B.mat('glass').box(-.5, -1.3, LONG-.3, .10, .06, .03, { cut: .3 });
};
const ring = (W, name, p, gain = 1, rate = 1, ref = 14) => { const m = W.sound?.on && W.sound.mix; try { m?.shot?.(name, { p: [...p], gain, rate, ref, wet: .4 }); } catch {} };
let MESH = null, box = null; const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);

export function jib(M, lying = false) {
  const { W, H } = M, solid = W.city.solid; let J = M.get('jib');
  if (!J) { J = M.set('jib', { state: '', t: 0, p: [...ROOT], yaw: EAST, a: .02, down: false, it: null }); const K = W.world?.K; if (K?.mesh && W.G) { MESH ??= K.mesh(ARM); J.it = K.item(MESH, J.p, EAST, { reach: 320, power: 0 }); }
    J.guest = { draw(vp, K) { const it = J.it; if (!it) return; it.p[0] = J.p[0]; it.p[1] = J.p[1]; it.p[2] = J.p[2]; it.yaw = J.yaw; K.place(it); K.move(it, 0, 1, 0, 0, 0, 0, 0, J.a); K.solid(vp, it); }, glow() {} }; W.world?.guests?.push(J.guest);
    M.last(() => { J.gone = true; if (box) { box.off = true; solid.move(box, 0, -520, 0, 0); } const l = W.world?.guests, i = l?.indexOf(J.guest) ?? -1; if (i >= 0) l.splice(i, 1); }); }
  J.drop = () => { if (J.state) return; to('swing'); ring(W, 'iron0', ROOT, 1.2, .42, 60); ring(W, 'scrape', ROOT, .8, .45, 50); W.fx?.spark?.('burst', [ROOT[0]+1, ROOT[1], ROOT[2]], [0, -1, 0]); H.shake?.(.2, [0, -1, 0]); };
  if (!lying) { Object.assign(J, { state: '', t: 0, yaw: EAST, a: .02, down: false }); for (let i = 0; i < 3; i++) J.p[i] = ROOT[i]; if (box) { box.off = true; solid.move(box, 0, -520, 0, 0); } }
  if (lying && J.state !== 'lies') { J.yaw = 0; J.a = .02; J.foot = [...FOOT]; J.state = 'lies'; pose(); lie(); } M.guard(step); return J;

  function to(s) { J.state = s; J.t = 0; }
  // from the end that stands in the yard back to the other one
  function pose() { const c = Math.cos(J.a); J.p[0] = J.foot[0]-Math.sin(J.yaw)*c*LONG; J.p[1] = REST+Math.sin(J.a)*LONG; J.p[2] = J.foot[2]-Math.cos(J.yaw)*c*LONG; }
  function lie() { J.down = true; box ??= solid.add({ c: [0, -520, 0], h: [.5, .42, LONG/2], yaw: 0, kind: 'crate', moving: true, vel: [0, 0, 0] }); box.off = false; solid.move(box, J.foot[0], REST, J.foot[2]-LONG/2, 0); }
  // he feels it go by; it never takes the stick out of his hand
  function gust(p, r, k) { const x = H.p[0]-p[0], z = H.p[2]-p[2], d = hyp(x, z) || 1; if (d > r || Math.abs(H.p[1]-p[1]) > LONG) return; const s = k*(1-d/r); H.v[0] += x/d*s; H.v[2] += z/d*s; }
  function step(dt) {
    if (!J.state) { J.a = .02+.012*Math.sin(W.time*1.7); return; } if (J.state === 'lies') return; const t = J.t += dt;
    if (J.state === 'swing') { J.a = UP*(1-Math.cos(t*1.02)); if (t > SHEAR) { to('fall'); J.a0 = J.a; J.next = 0; J.was = 1e9; J.foot = [...FOOT]; if (H.grounded && hyp(H.p[0]-FOOT[0], H.p[2]-FOOT[2]) < 6) J.foot[2] = 97; ring(W, 'iron1', J.p, 1.3, .55, 60); ring(W, 'boom', J.p, .5, 1.3, 50); W.fx?.spark?.('heavy', J.p, [0, -1, 0]); } return; }
    if (J.state === 'fall') {
      const y = ROOT[1]-G*t*t/2, end = REST+LONG, u = clamp((ROOT[1]-y)/(ROOT[1]-end)), k = u*u*(3-2*u); J.a = J.a0+(UP-J.a0)*Math.min(1, t*1.4)+Math.sin(t*5)*.16*(1-u); J.yaw = EAST*(1-k); J.p[0] = ROOT[0]+(J.foot[0]-ROOT[0])*k; J.p[2] = ROOT[2]+(J.foot[2]-ROOT[2])*k; J.p[1] = Math.max(end, y);
      // it strikes the landings of the mast on its way down
      const tip = J.p[1]-LONG; if (J.next < CLANG.length && tip < CLANG[J.next]) { const q = [J.p[0]-1.5, CLANG[J.next++], J.p[2]]; ring(W, 'iron1', q, 1.2, .5+.09*J.next, 40); W.fx?.spark?.('heavy', q, [1, .4, 0]); }
      const mid = J.p[1]-LONG/2, d = hyp(J.p[0]-H.p[0], J.p[2]-H.p[2]); if (J.was > H.p[1] && mid <= H.p[1] && d < 30) { H.shake?.(.5*(1-d/34), [0, -1, 0]); gust(J.p, 16, 7); ring(W, 'swing2', [J.p[0], H.p[1], J.p[2]], 1.3, .34, 24); } J.was = mid;
      if (y <= end) { to('stands'); J.down = true; J.a = UP; J.yaw = 0; pose(); slam(J.foot, 1); } return; }
    if (J.state === 'stands') { J.a = UP+Math.sin(t*13)*.035*Math.exp(-t*2.2); pose(); if (t > .9) { to('leans'); J.f = .05; J.fv = .05; ring(W, 'scrape', J.foot, 1, .34, 34); ring(W, 'rail0', J.foot, .5, .4, 30); } return; }
    // over it goes, slowly and then all at once
    J.fv += .98*Math.sin(J.f)*dt; J.f += J.fv*dt; if (J.f >= UP-.02) { J.f = UP-.02; J.state = 'lies'; const x = H.p[0]-J.foot[0], z = J.foot[2]-H.p[2]; if (H.p[1] < 17 && Math.abs(x) < 2.2 && z > -1 && z < LONG+1) { H.v[0] = (x < 0 ? -1 : 1)*11; H.v[1] = 3; H.p[0] += (x < 0 ? -1 : 1)*.6; } lie(); slam([J.foot[0], 14, J.foot[2]-8], 1.25); }
    J.a = UP-J.f; pose();
  }
  function slam(p, k) { const d = M.dist(p, H.p); H.shake?.(clamp(1.1-d/80, .12, .9)*k, [0, -1, 0]); W.fx?.wave?.([p[0], 14.1, p[2]], 34*k, 30, [1.5, 1.0, .6], { width: 1.6 }); for (let i = 0; i < 5; i++) W.fx?.spark?.('heavy', [p[0]+(i-2)*.4, 14.2, p[2]+(k > 1 ? (i-2)*3 : 0)], [0, 1, 0]); W.light.flash({ p: [p[0], 16, p[2]], color: [1, .7, .4], r: 18, power: 24, life: .3 }); W.emit('noise', { p, loud: 40, kind: 'clang' }); ring(W, 'impact', p, 1.1*k, .8, 40); ring(W, 'iron0', p, 1, .5, 34); ring(W, 'debris', p, 1, .8, 26); }
}
