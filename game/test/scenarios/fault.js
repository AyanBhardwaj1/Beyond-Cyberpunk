// one part breaks while playing: does the picture go on? frame() is what the browser calls, tick() only catches
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero; T.play(); T.clear(); T.step(30);
let pics = 0; const end = W.post.finish; W.post.finish = o => { pics++; return end?.(o); };
const say = [], err = console.error; console.error = (...a) => say.push(a.map(x => x?.message ?? x).join(' '));
let t = 5000; const play = n => { let threw = 0; for (let i = 0; i < n; i++) { t += 16.7; try { game.frame(t); } catch { threw++; } } return threw; };
globalThis.__manual = false; play(5); pics = 0; const f0 = W.frame; let r = play(60); T.ok('whole: 60 pictures', pics === 60 && !r, `${pics} pictures, ${r} thrown`);
for (const [n, k] of [['story', 'update'], ['life', 'draw'], ['roam', 'update'], ['gear', 'glow'], ['folk', 'prepare']]) { const was = W[n][k]; W[n][k] = () => { throw new Error(`${n}.${k} is broken`); }; pics = 0; const a = W.time; r = play(60); T.ok(`${n}.${k} broken: the picture goes on`, pics === 60, `${pics} of 60 pictures, time ${(W.time-a).toFixed(2)} s, ${r} thrown`); W[n][k] = was; }
{ let heard = 0; const a = W.on('faulttest', () => { throw new Error('a listener is broken'); }), b = W.on('faulttest', () => heard++); let threw = 0; for (let i = 0; i < 3; i++) try { W.emit('faulttest'); } catch { threw++; } T.ok('a broken listener does not take the others with it', heard === 3 && !threw, `${heard} of 3 heard, ${threw} thrown to the sender`); a(); b(); }
globalThis.__manual = true; { let threw = false; const was = W.roam.update; W.roam.update = () => { throw new Error('x'); }; try { game.step(1/60); } catch { threw = true; } W.roam.update = was; T.ok('in tests it still throws', threw); }
console.error = err; T.ok('each fault is told once', say.length <= 6, say.join(' | ').slice(0, 400)); return T.done?.() ?? T.lines;
