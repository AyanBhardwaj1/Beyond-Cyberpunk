// which programs are made by W.warm.run() because an owner asked with W.warm.add, and which are left for play
const names = [], make = W.G.program; W.G.program = (n, ...a) => { names.push(n); return make(n, ...a); }; const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), L = W.warm.late, n0 = L.length, had = [...L];
W.warm.done = false; const { createCrews } = await import('/src/crews/crews.js'); W.crews ??= await createCrews(W, W.load);      // as in the game, where the crews will be made while it loads
await W.warm.run(async () => {}, 60000); W.warm.done = true; const made = [...names];
T.note('made only at first sight before run', had.join(', ') || 'none'); T.note('made by run', made.join(', ') || 'none'); T.note('tried', `${W.warm.tried}, left ${W.warm.left}`);
for (const n of ['heights depth', 'story flood', 'crew props', 'crew signs']) T.ok(`${n} is made while loading`, made.filter(x => x === n).length === 1, made.filter(x => x === n).length+' time');
const n1 = L.length; for (let i = 0; i < 6; i++) { T.step(1); game.render(); } T.note('made later in six pictures', L.slice(n1).join(', ') || 'none');
return T.done();
