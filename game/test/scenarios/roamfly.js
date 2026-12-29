// Free roam in a suit that flies: flying and boosting never run dry there, in the story they do. The ward is running, with its patrols and lamps.
const { kit, r1 } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, S = W.suits, R = W.roam, wait = ms => new Promise(q => setTimeout(q, ms));
const wear = async id => { S.set(id); for (let i = 0; i < 900 && (S.now.id !== id || S.change); i++) { T.step(1); if (i%3 === 0) await wait(2); } return S.now.id === id; };
const fly = lumen => { T.release(); T.clear(); T.put([0, 90, 0], [0, 0, 0], .5); H.grounded = false; H.state = 'air'; T.step(1); H.move.J.start(); T.secs(.3); H.lumen = lumen; T.aim(.5, .05, 60); game.press('dash'); game.move(0, 1); let least = 1e9, slow = 0, off = 0, n = 0, yaw = .5; T.secs(40, () => { n++; H.hp = H.tune?.hp?.max ?? 100; least = Math.min(least, H.lumen); if (Math.hypot(...H.v) < 45) slow++; if (H.state !== 'thrust') off++; if (Math.hypot(H.p[0], H.p[2]) > 120) { H.p[0] *= -.9; H.p[2] *= -.9; T.moved = true; } }); T.release(); game.move(0, 0); return { least, slow: slow/n, off: off/n, end: H.lumen }; };
const say = q => `least ${r1(q.least)} light, slower than 45 m/s in ${r1(q.slow*100)} %, not flying in ${r1(q.off*100)} % of 40 s`;
T.play(); T.calm(.3); T.clear(); T.full(); T.step(10);
for (const id of ['pilot', 'kiln']) { if (!await wear(id)) { T.ok(`${id} can be worn`, false, S.why); continue; } const q = fly(60); T.ok(`${id}, no free roam: the light goes down`, q.least < 45, say(q)); }
R.start?.(); T.secs(1.5); if (W.state !== 'play') T.play(); T.ok('free roam is on', !!R.on, W.state);
for (const id of ['pilot', 'kiln']) { if (!await wear(id)) { T.ok(`${id} can be worn in free roam`, false, S.why); continue; } const a = fly(60); T.ok(`${id}, free roam from 60: 40 s of boost, never dry`, a.least > 25 && a.off < .1, say(a)); const b = fly(4); T.ok(`${id}, free roam from 4: goes on flying`, b.off < .1 && b.least > 2, say(b)); }
return T.done();
