// Two at Once. Two people hang from two roofs, and there is one of him. He takes the one he reaches first. The other one is not his work: the ward has been watching how he does it.
import { WORDS } from './words.js';
const T = WORDS.both, MID = [-111, 16, 1.5];
// where they hang: the edge of the roof, the way out from the wall, the street below
const SPOTS = [{ key: 'wyn', who: 'Wyn', p: [-138.35, 21.6, -31.3], n: [-1, 0], look: { hair: [.05, .03, .02], top: [.42, .20, .05], bottom: [.06, .06, .07], shoes: [.2, .18, .15], accent: [.1, .2, .25] } }, { key: 'ama', who: 'Ama', p: [-83.55, 25, 34.3], n: [1, 0], look: { hair: [.02, .015, .012], top: [.07, .20, .17], bottom: [.12, .09, .06], shoes: [.05, .05, .05], accent: [.5, .38, .1] } }];
const HELP = [[1.5, 1.2, 'folded'], [-1.5, 1.1, 'thanks'], [.1, -1.7, 'look']], LOOKS = [{ hair: [.36, .35, .34], top: [.16, .10, .07], bottom: [.07, .07, .08], shoes: [.05, .05, .05], accent: [.4, .3, .2] }, { hair: [.10, .05, .02], top: [.30, .27, .20], bottom: [.05, .06, .10], shoes: [.3, .28, .25], accent: [.2, .05, .05] }, { hair: [.02, .02, .02], top: [.09, .10, .17], bottom: [.11, .09, .07], shoes: [.08, .06, .05], accent: [.45, .12, .08] }];
// a bed sheet, sewn to a second one. On the hook by the door it hangs in folds, with the list of whose turn it is
const SHEET = B => { B.mat('cream'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = -1.25+i*.5, z = -1.25+j*.5, d = Math.hypot(x, z); B.box(x, .05+.07*Math.max(0, d-.6)+.02*Math.sin(i*2.1+j*1.3), z, .262, .012, .262, { cut: 0 }); } B.mat('coral').box(0, .10, 1.52, 1.5, .02, .03, { cut: 0 }); B.box(0, .10, -1.52, 1.5, .02, .03, { cut: 0 }); };
const HOOK = B => { B.mat('iron').box(0, 1.95, .05, .5, .03, .05, { cut: .2 }); B.mat('cream'); for (let i = 0; i < 6; i++) B.box(-.36+i*.145, 1.32+.03*Math.sin(i*1.9), .10+.02*(i%2), .07, .60, .045, { cut: .3 }); B.mat('wood').box(.78, 1.62, .03, .20, .27, .02, { cut: .1 }); B.mat('white').box(.78, 1.62, .055, .17, .24, .004, { cut: 0 }); B.mat('dark'); for (let i = 0; i < 6; i++) B.box(.75, 1.79-i*.065, .061, .11, .008, .002, { cut: 0 }); };
const below = (M, q, out = 3.2, side = 0) => { const p = [q.p[0]+q.n[0]*out-q.n[1]*side, q.p[1], q.p[2]+q.n[1]*out+q.n[0]*side], g = M.W.city.solid.ground(p[0], q.p[1]-2, p[2], 40); p[1] = g ? g.p[1]+.02 : 0; return p; }, yawOf = q => Math.atan2(q.n[0], q.n[1]);
// everybody who came running, and what they brought
function crowd(M, q) { const c = below(M, q, 3.4); M.item('sheet', SHEET, c, yawOf(q), { reach: 90 }); M.help = HELP.map(([x, z, doing], i) => M.civ(M.stand([c[0]+x, c[1], c[2]+z]), { yaw: Math.atan2(-x, -z), doing, look: LOOKS[i] })); return c; }
export const both = {
  id: 'both', name: 'Two at once', wip: true, roam: true, p: MID, r: 88, wide: 60, need: ['water', 'water'], state: ['two', 'help', 'told'],
  // the second time: the hook by the door of the one he did not catch
  spot: M => { if (!M.n) return MID; if (M.two && !M.two[0].gone) return M.two[0].p; const q = SPOTS.find(s => s.key !== M.sv.how) ?? SPOTS[1]; return q.door ??= below(M, q, 1.6, .9); },
  set(M) {
    if (M.n === 0) { M.two = SPOTS.map(q => { const a = M.civ(below(M, q), { look: q.look }); M.cast.hang(a, q.p, yawOf(q)+Math.PI); return a; }); return; }
    // the second time: the hook by the door, and one of them on watch, with the one he left hanging
    const q = SPOTS.find(s => s.key !== M.sv.how) ?? SPOTS[1], w = [q.p[0]+q.n[0]*.62, 0, q.p[2]+q.n[1]*.62], g = below(M, q, .9); w[1] = g[1]; M.item('hook', HOOK, w, yawOf(q), { reach: 90 }); M.two = [M.civ(below(M, q, 1.6, .9), { yaw: yawOf(q), doing: 'lean', look: q.look })]; M.help = [M.civ(below(M, q, 1.7, -1.1), { yaw: yawOf(q), doing: 'folded', look: LOOKS[0] })]; },
  sign(M, dt, free) { if (M.n) { const d = M.dist(M.two[0].p, M.H.p); if (free && d >= 6 && M.hint(d, 78, T.again)) return false; return free && d < 6 && M.H.grounded; } return free && M.t > 1.5 && M.flat(MID, M.H.p) < 74; },
  *run(M) {
    const { H, W, cast } = M; if (M.n) { const [a] = M.two, h = M.help[0], q = SPOTS.find(s => s.key !== M.sv.how) ?? SPOTS[1]; M.voice(q.who, a); M.voice('Neighbour', h); M.guard(() => { M.attend(a); M.attend(h); }); yield* M.hear(T.later.map(l => l.replace('{who}', q.who)), { after: .3 }); return; }
    for (const [i, q] of SPOTS.entries()) M.voice(q.who, M.two[i]); W.emit('noise', { p: M.two[0].p, loud: .5, kind: 'cry' }); M.goal('One of them.', [...M.two[0].p]); M.second('The other one.', [...M.two[1].p]); M.say(T.two); let t = 0, k = -1;
    yield* M.until(() => { t += W.dt; const d = M.two.map(a => M.dist(a.p, H.p)), i = d[0] < d[1] ? 0 : 1; if (d[i] < 27 || t > 50) k = i; return k >= 0; }); M.second(); const a = M.two[k], b = M.two[1-k], q = SPOTS[k], o = SPOTS[1-k];
    M.sv.how = q.key; M.goal('Catch them.', a.p); cast.drop(a, { ground: below(M, q)[1], push: [q.n[0]*2.4, 0, q.n[1]*2.4], least: 4.5, most: 13, late: () => { M.hush(); M.say(T.missed); M.fail(); } }); if (!(yield* M.catches(a))) { yield* M.wait(6); return; }
    // while he is busy with one, it is decided about the other
    M.hush(); M.say(T.other, { after: .4 }); const down = below(M, q, 4.5); M.goal('Set them down.', down); yield* M.setDown(a, down, 11); cast.doing(a, 'thanks'); cast.stop(b); cast.live.delete(b); const c = crowd(M, o); M.voice('Neighbour', M.help[0]); cast.put(b, [c[0], c[1]+.1, c[2]], { yaw: yawOf(o), doing: 'sit' });
    M.goal('The other one.', [c[0], c[1]+1.4, c[2]]); yield* M.until(() => M.dist(c, H.p) < 8.5 && H.grounded); M.done(''); M.guard(() => { for (const h of M.help) M.attend(h); M.watch(b, H.p, 1.5); }); yield* M.wait(.7); yield* M.hear(T.sheet.map(l => l.replace('{who}', o.who)), { after: .2 }); },
};
