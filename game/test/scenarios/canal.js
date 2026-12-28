// Falling into the canal costs a moment, never the game: the rescue puts him on ground that is wide enough to stand on, and never twice on the edge he fell from.
const { kit, r1, r2, at, DT } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, so = W.city.solid; T.play(); T.clear(); T.calm(1);
const falls = []; W.on('respawn', d => { if (d.fall) falls.push({ t: W.time, p: [...H.p], wide: wide(H.p) }); });
// wide: ground at about the same height, no water, .6 m away on all four sides
const wide = p => [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([x, z]) => { const g = so.ground(p[0]+x, p[1]+.5, p[2]+z, 1.1); return g && g.box.kind !== 'water' && Math.abs(g.p[1]-p[1]) < .45; });
const say = () => falls.map(f => `${f.p.map(r1).join('/')}${f.wide ? '' : ' NARROW'}`).join(', ');
// the edge beside the bridge, 1 m high and too narrow to stand on; the sliding start, and one further out
for (const z of [-110, -109.9, -109.75]) {
  T.release(); T.put([-137.9, 0, -119.6]); T.full(); T.secs(1.5); falls.length = 0; T.put([-139.4, 1.05, z]); T.secs(2); if (H.p[1] > .5) T.put([-139.4, 1.5, -108.6]); T.secs(12);
  T.ok(`from the edge at ${z}, nobody at the keys: put on ground wide enough`, falls.length > 0 && falls.at(-1).wide && wide(H.p) && H.grounded, `${falls.length} times, ${say()}, now ${at(H.p)} ${H.state}`); T.ok(`from the edge at ${z}: rescued at most three times`, falls.length <= 3, falls.length); }
// somebody who keeps running into the water is not put on a narrow edge either, and keeps some light
for (const [name, act] of [['runs on into the canal', 0], ['jumps on the spot', 'jump']]) {
  T.release(); T.put([-137.9, 0, -119.6]); T.full(); T.secs(1.5); T.put([-139.4, 1.05, -109.9]); T.secs(2); T.put([-139.4, 1.5, -108.6]); falls.length = 0; const l0 = H.lumen;
  for (let i = 0; i < 12/DT; i++) { if (act === 'jump') { if (i%40 === 0) game.press('jump'); else if (i%40 === 12) game.release('jump'); } else T.go(act); T.step(1); } T.release(); T.secs(2);
  const soon = falls.slice(1).filter((f, i) => f.t-falls[i].t < 10); T.ok(`${name}: from the second fall on he stands on wide ground`, soon.every(f => f.wide), `${falls.length} times, ${say()}, light ${r1(l0)} to ${r1(H.lumen)}`); }
// a test or a mission that puts him somewhere else is not undone by a rescue that still runs
T.put([-139.4, 1.5, -108.6]); for (let i = 0; i < 90 && H.p[1] > -4.4; i++) T.step(1); T.step(3); T.put([-137.9, 0, -119.6]); T.secs(2); T.note('put somewhere else while the rescue runs', `now ${at(H.p)}`);
return T.done();
