// Soot in motion with the game's own cloth code: OUTJ=<out.json> node test/sim.mjs move_rec.js
const fs = await import('node:fs'), ID = process.env.SUIT || 'soot', names = JSON.parse(fs.readFileSync(process.env.CASTJ || 'assets/cast/cast.json')).suits['suit_'+ID].bones;
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, S = W.suits, wait = () => new Promise(r => setTimeout(r, 0)); T.play(); T.calm(.5); S.peek?.(true); S.set(ID);
for (let i = 0; i < 900 && (S.now.id !== ID || S.change); i++) { T.step(1); if (i%4 === 0) await wait(); }
const shots = {}, L = S.look, o = T.open(W.city.spawn.p, 14, 200, 40).p, snap = k => { const a = W.figures.matrices(H), m = {}; for (const b of names) { const i = L.bone(b); if (i >= 0) m[b] = Array.from(a.slice(i, i+16)); } shots[k] = { m, state: H.state, p: [...H.p], yaw: H.yaw, v: [...H.v] }; };
// the cloth lives once a picture, so every step has to be one
{ const real = game.step; game.step = (...a) => { const r = real(...a); if (W.state === 'play') W.figures.matrices(H); return r; }; }
const film = (k, n, each = 3) => { for (let i = 0; i < n; i++) { T.step(each); snap(k+i); } };
T.put(o, [0, 0, 0], 0); T.secs(1); film('idle', 4, 10); game.move(0, 1); T.secs(.15); film('start', 6); T.secs(.2); film('run', 16); game.move(1, .2); film('turn', 10); game.move(0, 0); film('stop', 10); T.secs(.6);
T.put(o, [0, 0, 0], 0); T.secs(.5); game.press('crouch'); film('crouch', 8); game.move(0, 1); T.secs(.4); film('sneak', 12, 5); game.move(0, 0); game.press('crouch'); T.secs(.5);
T.put(o, [0, 0, 0], 0); game.move(0, 1); T.secs(.8); game.press('jump'); film('load', 6); T.secs(.4); game.release('jump'); film('jump', 26); game.move(0, 0); T.secs(2); T.secs(.5);
T.put([o[0], o[1]+26, o[2]], [0, 0, 0], 0); film('fall', 24, 4); T.secs(1.5); T.put([o[0], o[1]+9, o[2]], [0, 0, 0], 0); film('drop', 20, 3); T.secs(1);
T.put(o, [0, 0, 0], 0); T.secs(.4); for (const m of ['strike', 'strike', 'strike', 'strike']) { game.press(m); film('blow'+m.length+Object.keys(shots).length+'_', 7, 3); } T.secs(1);
game.move(0, 1); T.secs(.6); game.press('dash'); film('dash', 8, 2);
fs.writeFileSync(process.env.OUTJ, JSON.stringify({ shots })); T.ok('frames kept', Object.keys(shots).length > 100, `${ID} ${Object.keys(shots).length}, rag bone ${L.bone('rag1A')}; states ${[...new Set(Object.values(shots).map(s => s.state))].join(' ')}`); return T.done();
