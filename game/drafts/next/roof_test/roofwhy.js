// Cradle's roof: fall off on the bad side and write down what he lands on. Then the same with the stick pushed for a second (a person playing)
const { kit, at, r1, DT } = await import('/test/lib/kit.js'), T = kit(game, W, shot), H = W.hero, F = W.foes, S = W.city.solid; T.play(); T.clear();
const m = [56, 37.7, 114]; T.release(); T.clear(); F.clear(); T.put([m[0]+4.6, m[1], m[2]-4]); T.full(); T.secs(.5); const B = F.cradle(m, { phase: 1 });
for (const [x, z] of [[47.7, 103.1], [52.6, 126.2]]) for (const push of [false, true]) { H.act = null; T.put([60.6, 37.7, 110]); T.full(); T.secs(.3); H.act = null; H.p[0] = x; H.p[1] = 37.3; H.p[2] = z; H.v[0] = H.v[2] = 0; H.v[1] = -4; H.grounded = false; H.state = 'air'; let was = '', t = 0; const L = [];
  for (; t < 9; t += DT) { T.step(1); H.hp = H.maxHp; const g = S.ground(H.p[0], H.p[1]+.3, H.p[2], 1), b = g?.box, k = `${H.act?.ride ? 'ride' : H.grounded ? 'ground' : H.state}${H.grounded && b ? ' on '+(b.kind ?? '?')+' '+at(b.c)+' h '+at(b.h)+(b.actor ? ' actor' : '')+(b.move || b.v ? ' moving' : '') : ''}`; if (k !== was && L.length < 14) { L.push(`${r1(t)} s ${k} at ${at(H.p)} v ${at(H.v)}`); was = k; } }
  T.note(`${x}, ${z}${push ? ' stick' : ''}`, L.join('\n      ')+`\n      end ${at(H.p)}`); }
B.stop(); T.ok("traced", true); return T.done();
