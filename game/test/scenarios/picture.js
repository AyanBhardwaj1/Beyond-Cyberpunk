// When the picture gets too slow, what goes first? Plays the frame loop's part: a screen that is always too slow, then one that is fast again.
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), P = W.post, S = W.stats, was = S.scale, clock = performance.now, floor = .45; let t = clock.call(performance)+1e6; performance.now = () => t;
T.play(); T.step(5); W.settings.quality = 'auto'; game.render();
for (const start of [1, .54]) { S.scale = start; const Q = (await import('/src/engine/post.js')).createPost(W.G); Q.link(W); Q.resize(960, 540, 4); const log = []; let small = null;
  for (let i = 0; i < 40; i++) { t += 1500; if (Q.save()) { log.push(Q.level); continue; } if (S.scale <= floor) break; S.scale = Math.max(floor, S.scale*.9); log.push(+(S.scale/start).toFixed(2)); if (small === null && S.scale < start*.6) small = Q.level; }
  const firstRes = log.findIndex(x => !Number.isInteger(x)); T.ok(`start ${start}: four effects go before any resolution`, log.slice(0, firstRes).join() === '1,2,3,4', log.join(' ')); T.ok(`start ${start}: everything is given up at the end`, Q.level === 7 && S.scale <= floor+1e-9); T.ok(`start ${start}: and before the resolution falls under 0.6 of the start`, small === null || small === 7, small === null ? 'the floor comes first' : `level ${small} there`);
  let up = 0; for (; up < 400; up++) { t += 5500; if (Q.treat()) continue; if (S.scale >= start) break; S.scale = Math.min(start, S.scale*1.06); } T.ok(`start ${start}: all of it comes back`, Q.level === 0 && S.scale === start, `${up} looks, level ${Q.level}, scale ${S.scale.toFixed(2)}`);
  S.scale = start*1.2; T.ok(`start ${start}: above the start, resolution goes first`, Q.save() === false); }
performance.now = clock; S.scale = was; return T.done();
