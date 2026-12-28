// The Choir beside things that are not theirs: actors another module put into W.actors, blows that did not come from the hero, and the canal.
const { kit, r1 } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, A = W.ai; T.play(); T.clear(); if (T.real.ai) T.calm(1);
if (!T.real.ai || !T.real.combat) { T.todo('the Choir beside things that are not theirs', 'stand-in enemies or combat'); return T.done(); }
while (!A.nav.ready) A.nav.build(50, H.p); const near = [H.p[0]+3, H.p[1], H.p[2]+2]; let id = 0;
const stranger = o => { const a = { id: 'stranger'+(++id), team: 'choir', figure: 'choir_blade', p: [...near], v: [0, 0, 0], yaw: 0, r: .34, h: 1.8, hp: 60, maxHp: 60, dead: false, ...o }; W.actors.push(a); return a; };
const safe = (name, f) => { let r; try { r = f(); } catch (e) { r = e.message; } T.ok(name, r === true, r); }, gone = a => !W.actors.includes(a) || 'still in W.actors';
{ const n = A.torches.length; for (const [name, o] of [['a bare actor', {}], ['one with a group of its own', { group: { name: 'x' } }], ['one with a torch of its own', { torch: { on: 1 } }], ['a civilian', { team: 'civ', figure: 'civilian' }]]) safe(`remove() takes away ${name} that somebody else made`, () => { const a = stranger(o); A.remove(a); A.remove(a); return gone(a); }); T.ok('and leaves the torches alone', A.torches.length === n, A.torches.length); }
safe('spot() and stir() leave a stranger alone', () => { const a = stranger(); A.brain.spot(a); A.brain.stir(a, H.p, .5); A.remove(a); return gone(a); });
safe('a stranger without a torch may be hit and go down', () => { const a = stranger(), b = A.spawn('choir_blade', [near[0]+2, near[1], near[2]], {}); W.emit('hit', { from: H, to: a, kind: 'heavy', p: a.p }); W.emit('down', { actor: a }); T.secs(1); A.remove(a); A.remove(b); return gone(a); });
T.clear(); return T.done();
