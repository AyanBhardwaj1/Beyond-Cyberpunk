// Not the Face. Two of the Choir would like to be beaten, please, so that they can go home. Then three turn up who mean it.
import { WORDS } from './words.js';
import { ACTORS as Q } from './spots.js';
const T = WORDS.actors;
// a body that lies where it lies: the reaction is held at one moment of its clip
const pose = (M, a, clip, ph) => { const C = M.W.combat; if (a.act?.name !== 'held' || a.act.mine !== clip) { a.stun = 0; const r = C.react(a, 'held', 1); r.clip = clip; r.mine = clip; C.pose.start(a, r, .16); } a.act.t = ph; a.v[0] = a.v[1] = a.v[2] = 0; };
export const actors = {
  id: 'actors', name: 'Not the face', wip: true, roam: true, p: Q.p, r: 80, wide: 30, need: ['home'], state: ['two', 'fights', 'told'],
  set(M) { if (!M.open) return; const [a, b] = M.two = [M.foe('choir_blade', [Q.p[0]-1.1, Q.p[1], Q.p[2]], { hands: true, yaw: Math.PI/2 }), M.foe('choir_blade', [Q.p[0]+1.1, Q.p[1], Q.p[2]], { hands: true, yaw: -Math.PI/2 })]; for (const q of M.two) q.peace = true; M.t1 = 0; },
  // they are rehearsing: a swing, a wrong step back, both look at each other
  sign(M, dt, free) { const [a, b] = M.two; if (a.dead || b.dead) { M.again = true; return false; } M.cast.face(a, b.p); M.cast.face(b, a.p); M.t1 += dt; const k = Math.floor(M.t1/1.6)%4; M.cast.doing(a, k === 0 ? 'fight' : k === 3 ? 'talk' : 'idle', 1); M.cast.doing(b, k === 1 ? 'startled' : k === 2 ? 'talk' : 'idle', 1); const d = M.dist(Q.p, M.H.p); if (free && d >= 7.5 && M.hint(d, 72, T.hint)) return false; return free && d < 7.5; },
  *run(M) {
    const { H, W, cast } = M, two = M.two, [a, b] = two; M.voice('Choir', a); for (const q of two) cast.doing(q, 'idle'); let act = 0; M.guard(() => { if (act === 0) for (const q of two) if (!q.dead) M.attend(q); });
    let early = false; M.on('hit', e => { if (act === 0 && two.includes(e.to)) early = true; }); yield* M.hear(M.X.side.roam ? T.talk.map(l => l.replace('We heard the report. ', '')) : T.talk, { after: .2, or: () => early }); act = 1; const got = new Map(two.map(q => [q, 0])), flat = new Set();
    for (const q of two) { q.hp = q.maxHp = 900; q.peace = false; } M.fights = two; M.fight(two); M.goal('Make it look real.', [Q.p[0], Q.p[1]+1.4, Q.p[2]]); M.say(T.begin, { after: .6 });
    const lie = q => { if (flat.has(q)) return; flat.add(q); cast.stop(q); q.scripted = true; q.alert = 0; q.mode = 'calm'; q.team = 'civ'; q.peace = true; };
    M.on('hit', e => { if (act === 1 && got.has(e.to)) { const n = got.get(e.to)+1; got.set(e.to, n); if (n >= 3) lie(e.to); } }); M.guard(() => { for (const q of flat) if (!q.gone && !q.dead) { if (act < 4) pose(M, q, 'out', .9); } });
    M.end(() => { for (const q of two) if (!q.gone) { q.team = 'choir'; if (q.act?.mine) q.act = null; } });
    yield* M.until(() => two.every(q => flat.has(q) || q.dead), 60); for (const q of two) lie(q); act = 2; W.ai.brain.settle(); M.done(''); yield* M.hear(T.down, { after: .8 });
    // the ones who mean it
    act = 3; const gang = ['choir_blade', 'choir_blade', 'choir_brute'].map((f, i) => M.foe(f, [Q.from[0]+i*1.6, Q.from[1], Q.from[2]+(i%2)*1.6])); M.say(T.real); yield* M.wait(1.2); M.fights = gang; M.fight(gang); M.goal('Three who mean it.', gang[0].p); let trip = false;
    M.guard(() => { if (trip) return; for (const g of gang) if (!g.dead && !g.act) for (const q of flat) if (M.flat(g.p, q.p) < 1.5) { trip = true; const x = g.p[0]-q.p[0], z = g.p[2]-q.p[2], l = Math.hypot(x, z) || 1; W.combat.stagger(g, 1.5, x/l, z/l); return; } });
    yield* M.until(() => M.beaten(gang), 120); if (!M.beaten(gang)) return M.leave(); M.done(''); yield* M.wait(1.6); act = 4; for (const q of two) if (!q.gone && !q.dead) { q.act = null; q.state = ''; q.stun = 0; cast.doing(q, 'idle'); }
    act = 5; M.guard(() => { for (const q of two) if (!q.dead && !q.gone) M.attend(q); }); yield* M.hear(trip ? T.won : [...T.won.slice(0, 2), ...T.won.slice(4)], { after: .4 }); for (const q of two) { q.scripted = true; cast.leave(q, Q.home); }
  },
  rest() {},
};
