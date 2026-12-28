// Does it start, and does every part offer what ENGINE.md promises?
const { kit, finite, r1, at } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, C = W.city, fn = (o, k) => typeof o?.[k] === 'function';
T.ok('title state on load', W.state === 'title', W.state);
for (const k of ['G', 'input', 'cam', 'actors', 'hero', 'city', 'combat', 'ai', 'fx', 'sound', 'ui', 'light', 'figures', 'settings', 'stats', 'on', 'emit']) if (!W[k]) T.ok(`W.${k} exists`, false);
for (const k of ['city', 'ai', 'hero', 'combat', 'fx', 'sound', 'ui', 'light']) T.ok(`${k} has update()`, fn(W[k], 'update'));
// city
for (const k of ['ray', 'clear', 'push', 'ground']) T.ok(`city.solid.${k}()`, fn(C.solid, k)); for (const k of ['blockAt', 'lightAt', 'eachLamp', 'draw']) T.ok(`city.${k}()`, fn(C, k));
T.ok('lamps have every field', C.lamps.length > 0 && C.lamps.every(l => finite(l.p) && l.p.length === 3 && finite(l.color) && finite([l.r, l.gain, l.power, l.charge]) && ['sign', 'lamp', 'lantern', 'window'].includes(l.kind) && l.block !== undefined), `${C.lamps.length} lamps`);
T.ok('blocks have every field', C.blocks.length > 0 && C.blocks.every(b => b.name && finite(b.c) && finite([b.r, b.power])), `${C.blocks.length} blocks`);
for (const k of ['perches', 'patrols', 'encounters']) T.ok(`city.points.${k}`, C.points?.[k]?.length > 0, C.points?.[k]?.length);
const kinds = 'street building ledge sign post canopy bridge rail water crate'.split(' '), odd = [...new Set(C.solid.boxes.map(b => b.kind))].filter(k => !kinds.includes(k)); T.ok('box kinds are the agreed ones', !odd.length, odd.join(' ') || `${C.solid.boxes.length} boxes`);
// hero
for (const k of ['p', 'v', 'yaw', 'state', 'lumen', 'hp', 'stealth', 'speed', 'crouch', 'gliding']) if (H[k] === undefined) T.real.hero ? T.ok(`hero.${k}`, false, 'missing') : T.todo(`hero.${k}`, 'stand-in hero'); else T.ok(`hero.${k}`, true);
for (const k of ['spend', 'gain', 'impulse', 'shake', 'lookAt', 'update', 'camera']) if (!fn(H, k)) T.real.hero ? T.ok(`hero.${k}()`, false, 'missing') : T.todo(`hero.${k}()`, 'stand-in hero'); else T.ok(`hero.${k}()`, true);
if (T.real.hero) { const l = H.lumen; H.lumen = 50; T.ok('spend(20) from 50 leaves 30', H.spend(20) === true && Math.abs(H.lumen-30) < .01, H.lumen); T.ok('spend(200) is refused and costs nothing', H.spend(200) === false && Math.abs(H.lumen-30) < .01, H.lumen); H.gain(500); T.ok('gain never passes 100', H.lumen <= 100, H.lumen); H.lumen = l; }
for (const [s, k] of [['combat', 'hit'], ['combat', 'attack'], ['combat', 'threats'], ['ai', 'spawn'], ['ai', 'clearAll'], ['ai', 'noise'], ['ui', 'progress'], ['ui', 'fail']]) fn(W[s], k) ? T.ok(`${s}.${k}()`, true) : T.real[s] ? T.ok(`${s}.${k}()`, false, 'missing') : T.todo(`${s}.${k}()`, `stand-in ${s}`);
if (T.real.ai) T.ok('W.beat has bpm, phase, count', W.beat && finite([W.beat.bpm, W.beat.phase, W.beat.count]), JSON.stringify(W.beat)); else T.todo('W.beat', 'stand-in ai');
T.real.cast ? T.ok('the hero has a real body', true, `${W.figures.defs.halflight?.triangles ?? '?'} triangles`) : T.todo('the hero has a real body', 'capsule stand-in');
// first frames
game.step(1/60); game.render(); T.ok('no WebGL error on the title', W.G.gl.getError() === 0); await shot('title', { ui: true });
T.play(); T.ok('play state after start', W.state === 'play', W.state); T.secs(1); T.ok('hero stands on the ground at spawn', H.grounded, `${at(H.p)} ${H.state}`); T.ok('hero does not drift with no input', Math.hypot(H.p[0]-C.spawn.p[0], H.p[2]-C.spawn.p[2]) < .5, at(H.p));
await shot('spawn', { ui: true }); T.ok('no WebGL error in play', W.G.gl.getError() === 0);
return T.done();
