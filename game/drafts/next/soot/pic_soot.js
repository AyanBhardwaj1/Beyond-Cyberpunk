// Soot in the game's own picture: standing, running, crouching, jumping, falling
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, S = W.suits, wait = ms => new Promise(q => setTimeout(q, ms)); T.play(); T.calm(.4); S.peek?.(true); S.set('soot'); for (let i = 0; i < 400 && !(S.now.id === 'soot' && !S.change && S.look.real(S.now)); i++) { T.step(2); await wait(10); } T.clear(); T.full(); await wait(50);
const o = T.open(W.city.spawn.p, 14, 200, 40).p, see = (a, d, u, y, fov = .82) => { W.ui.camera = () => { const c = W.cam, q = H.yaw+a; c.p = [H.p[0]+Math.sin(q)*d, H.p[1]+u, H.p[2]+Math.cos(q)*d]; const v = [H.p[0]-c.p[0], H.p[1]+y-c.p[1], H.p[2]-c.p[2]], l = Math.hypot(...v); c.dir = v.map(x => x/l); c.fov = fov; c.roll = 0; return true; }; for (let i = 0; i < 3; i++) { game.step(1/240); game.render(); } };
const old = W.ui.camera, free = () => { W.ui.camera = old; }, B = Math.PI; T.put(o, [0, 0, 0], 0); T.secs(1);
H.lumen = H.tune.lumen.max; W.suits.power && (W.suits.power.ready = 1);
await sheet('soot_night', [
  ['standing', () => { H.lumen = H.tune.lumen.max; see(B+.25, 2.9, 1.5, .95); }],
  ['running', () => { free(); game.move(0, 1); T.secs(.75); see(B+.45, 2.9, 1.35, .95); }],
  ['jumping', () => { free(); game.move(0, 0); T.secs(.5); T.put(o, [0, 0, 0], 0); T.secs(.4); game.move(0, 1); T.secs(.4); game.press('jump'); T.secs(.55); game.release('jump'); T.step(16); see(B+.4, 3.0, .9, 1.0); }]], { cols: 3, w: 640 });
free(); const g = H.glow; T.note('ember', Array.from(g.slice(20, 23)).map(x => x.toFixed(2)).join(' ')+' lumen '+H.lumen+' state '+H.state); return T.done();
