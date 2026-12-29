// The Loadout stage has nobody guarding, aiming or running: it hands the pose an empty set of values. Every suit must stand there with whole numbers in every bone.
// On 28 December Soot, Longwatch, Rime and Nightglass were invisible there, because their stand multiplied by a guard value that did not exist. Runs without a browser.
const { kit } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, S = W.suits, wait = ms => new Promise(q => setTimeout(q, ms));
const add = B => (bone, x, y, z) => { const i = B.index[bone]*4, q = B.cur.q; if (!(i >= 0)) return; q[i] += x; q[i+1] += y; q[i+2] += z; };      // only to see whether a number is broken, not to look right
T.play(); T.calm(.3); T.clear(); T.full(); T.step(10); const ids = S.list.map(r => r.id); let posed = 0;
for (const id of ids) {
  const said = S.set(id); for (let i = 0; i < 600 && (S.now?.id !== id || S.change); i++) { T.step(1); if (i%6 === 0) await wait(2); }
  if (S.now?.id !== id) { T.ok(`${id}: can be put on`, false, `${S.now?.id} ${S.why ?? ''} ${said}`); continue; }
  const B = H.body, k = S.kit?.(id), idle = k?.suit?.gait?.idle; let bad = [], fault = ''; if (!B?.rig) { T.ok(`${id}: has a body to pose`, false); continue; }
  for (const t of [0, .4, 1.7, 5.3, 11]) { try { idle?.(B.rig, t, {}, add(B)); } catch (e) { fault = String(e).slice(0, 120); } for (const b in B.index) for (let j = 0; j < 4; j++) if (!Number.isFinite(B.cur.q[B.index[b]*4+j])) { if (!bad.includes(b)) bad.push(b); } }
  if (idle) posed++; T.ok(`${id}: stands on the Loadout stage with whole numbers`, !bad.length && !fault, `${idle ? '' : 'no stand of his own. '}${bad.join(' ')} ${fault}`); if (bad.length) B.cur.q.fill(0); T.step(4);
}
T.note('stands of their own', `${posed} of ${ids.length}`); return T.done();
