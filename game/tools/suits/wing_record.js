// The real glide for wing_test.py: a scenario for the simulator, not a test. It keeps his bones while the wings open, in level flight, in both turns and in a dive.
//   SUIT=curfew OUTJ=<glide.json> node test/sim.mjs tools/suits/wing_record.js        (CASTJ: another cast.json than the game's own)
const fs = await import('node:fs'), ID = process.env.SUIT || 'curfew', names = JSON.parse(fs.readFileSync(process.env.CASTJ || 'assets/cast/cast.json')).suits['suit_'+ID].bones;
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, S = W.suits, wait = () => new Promise(r => setTimeout(r, 0)); T.play(); T.calm(.5); S.peek?.(true); S.set(ID);
for (let i = 0; i < 700 && (S.now.id !== ID || S.change); i++) { T.step(1); if (i%4 === 0) await wait(); }
const shots = {}, L = S.look, o = T.open(W.city.spawn.p, 14, 200, 40).p;
// frame: pictures since the wings began to open, left out once they are open
const snap = (k, frame) => { if (H.state !== 'glide' && !H.gliding) return; const a = W.figures.matrices(H), m = {}; for (const b of names) { const i = L.bone(b); if (i >= 0) m[b] = Array.from(a.slice(i, i+16)); } shots[k] = { m, bank: H.bank ?? 0, speed: H.speed, ...(frame ? { frame } : {}) }; };
T.put([o[0], o[1]+60, o[2]], [0, 0, 0], 0); T.step(10); game.press('jump'); for (let i = 0; i < 40; i++) { T.step(2); if (i%2 === 0) snap('open'+i, 2*i+2); }
T.secs(1.5); snap('steady'); game.move(-1, 0); T.secs(1); snap('left'); game.move(1, 0); T.secs(1.2); snap('right'); game.move(0, 1); T.secs(1); snap('dive'); game.move(0, 0);
fs.writeFileSync(process.env.OUTJ, JSON.stringify({ shots })); T.ok('gliding frames kept', Object.keys(shots).length > 20, Object.keys(shots).join(' '));
