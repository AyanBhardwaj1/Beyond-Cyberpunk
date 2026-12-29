// After a change of suit both places in play name the new power: the key at the lower left and the learning hint at the lower right. No name stands there in capitals
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), U = W.ui, S = W.suits, Q = s => document.querySelector(s), run = n => { for (let i = 0; i < n; i++) game.step(1/60); }, wait = ms => new Promise(q => setTimeout(q, ms));
W.state = 'play'; W.roam?.start?.(); run(60); const hint = () => Q('.hint')?.textContent.replace(/\s+/g, ' ').trim() ?? '', plain = t => t && t !== t.toUpperCase(), low = t => t.toLowerCase();
const wear = async id => { S.set(id); for (let i = 0; i < 160 && S.now.id !== id; i++) { run(6); await wait(60); } run(8); return S.now.id === id; };
const ids = S.list.map(q => q.id), names = []; for (const id of ['murmur', 'firstnight', 'nightglass', 'rime'].filter(i => ids.includes(i))) {
  T.ok(`${id}: worn`, await wear(id), S.now.id); const want = S.power?.name ?? ''; names.push(want); const shown = [...document.querySelectorAll('.hud *, #ui *')].filter(e => !e.children.length && low(e.textContent.trim()) === low(want)); T.ok(`${id}: the key names his power, not in capitals`, shown.length > 0 && shown.every(e => plain(e.textContent.trim())), `${want} -> ${shown.map(e => e.textContent.trim()).join()}`);
  const h = hint(); if (/power of this suit/.test(h)) { T.ok(`${id}: the hint names it too`, low(h).includes(low(want)) && !h.includes(want.toUpperCase()), h); } else T.note(`${id}: hint`, h || 'none'); }
// the learning hint: with everything else learned it comes up by itself. Then he changes while it stands there
if (ids.includes('murmur') && ids.includes('firstnight')) {
  const text = await (await fetch('/src/ui/hints.js')).text(); W.settings.hints = true; for (const m of text.matchAll(/\{ id: '(\w+)'/g)) if (m[1] !== 'power') U.store.learned(m[1]); U.store.seen.delete('power'); U.hints.stop();
  await wear('murmur'); W.hero.lumen = 100; let i = 0; for (; i < 400 && !/power of this suit/.test(hint()); i++) { W.hero.lumen = 100; run(6); if (i%20 === 0) await wait(10); }
  const before = hint(); T.ok('the learning hint names the power of Murmur', /All forty, the power of this suit/.test(before), before || `none after ${i*.1} s, now ${U.hints.now}`);
  S.set('firstnight'); for (i = 0; i < 160 && S.now.id !== 'firstnight'; i++) { W.hero.lumen = 100; run(2); await wait(20); } run(16); const after = hint(); T.ok('after the change it names the new one at once', !/forty/i.test(after) && (/At hand, the power/.test(after) || !after), `${after || 'gone'}`); }
return T.done();
