// The crews in free roam: one entry per kind and per boss in W.roamKinds, in the form src/roam/foes.js asks for. Nothing here thinks; it only says who goes where, how often and with whom.
//   where, [least, most] together, how often, by day, by night, metres of room, what Teo says
const GO = {
  scuffler: ['street', [2, 5], 1.4, 1, 1.2, 1.2, ['Teo: Loose Change. They are cold and bored. Go easy.']], bottler: ['street', [1, 2], .8, .8, 1.2, 1.4], prybar: ['street', [1, 1], .7, .8, 1.1, 1.6], lookout: ['street', [1, 1], .5, 1, 1, 1.2, ['Teo: That one is only there to whistle. So do not let them.']],
  gate: ['street', [1, 2], 1, 1, 1, 1.8, ['Teo: Tollmen. The door only faces one way.']], chainhand: ['street', [1, 1], .8, .9, 1.1, 4.4], stoker: ['street', [1, 1], .6, .7, 1.1, 3.4], barker: ['street', [1, 1], .5, 1.1, .8, 2],
  breacher: ['street', [1, 1], .7, 1, 1, 3], longeye: ['roof', [1, 1], 1, 1, 1, 1.4, ['Teo: Thin line of light, up high. Do not stand at the end of it.']], mender: ['street', [1, 1], .5, 1, 1, 1.4], bracket: ['street', [2, 2], .7, 1, 1, 2.4],
  veil: ['roof', [1, 2], 1, .1, 1.5, 1.4, ['Teo: I had somebody on that roof. Then I did not. Find a lamp and stay under it.']], thread: ['roof', [1, 1], .7, .3, 1.3, 3], twice: ['roof', [1, 1], .5, .2, 1.3, 2.4], snuffer: ['street', [1, 1], .6, 0, 1.4, 1.6],
  answer: ['roof', [1, 1], .7, 1.2, .8, 2.4, ['Teo: Nobody told me they were waiting for you. They are just standing there.']], anchor: ['street', [1, 1], .6, 1, .9, 3], reel: ['roof', [1, 1], .6, 1, 1, 3], longstaff: ['roof', [1, 1], .6, 1.1, .9, 3.4],
  hive: ['street', [1, 1], .8, 1, 1, 2], fuse: ['street', [1, 1], .7, .8, 1.1, 3.4], jammer: ['street', [1, 1], .5, 1, 1, 2], downdraft: ['roof', [1, 1], .7, 1.1, .8, 4, ['Teo: Do you hear fans? Above you. Above you!']], ferro: ['street', [1, 1], .6, 1, 1, 3],
};
const FRIENDS = { mender: ['breacher', 'bracket'], barker: ['scuffler', 'gate'], jammer: ['longeye'], lookout: ['scuffler', 'bottler'], prybar: ['scuffler'], stoker: ['gate'], snuffer: ['veil'], fuse: ['gate'] };
export function announce(W, X) {
  const out = W.roamKinds ??= [], bring = k => (p, o = {}) => { const a = X.spawn(k, p, { yaw: o.yaw, calm: o.calm ?? true, level: o.level, loop: o.route, group: o.group }); if (a) { a.story = true; if (o.hands) a.scripted = true; } return a; }, there = k => () => X.S.looks.here(k), away = a => X.remove(a);
  for (const k in GO) { const [where, group, weight, day, night, size, lines] = GO[k], K = X.kinds[k]; out.push({ id: 'crew_'+k, name: K.title, level: K.level, where, group, weight, day, night, size, lines, with: FRIENDS[k]?.map(n => 'crew_'+n), team: K.of, against: 'choir', model: there(k), spawn: bring(k), remove: away }); }
  for (const k in X.bosses) { const K = X.bosses[k]; out.push({ id: 'crew_'+k, name: K.title, level: 5, where: K.where, group: [1, 1], weight: 1, day: k === 'voss' ? 0 : 1, night: 1, size: 7, team: K.of, boss: { name: K.title, hunt: K.hunt }, model: there(k), spawn: bring(k), remove: away }); }
}
