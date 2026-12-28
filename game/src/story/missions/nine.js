// 9. Nine. Up the outside of the stump, floor by floor, past the people who live in it. Then Maren, in three parts, and the catch the night began with.
import { boss, aim } from './boss.js';
const NINE = [3, 63, 189.5], EDGE = [-3, 63, 193.6], QUAY = [0, 14, 210], CORE = [2, 60, 188];
const LINE = [[-5.7, 32, 172.8], [9, 38.2, 177], [6.5, 44.4, 175.4], [-7, 50.6, 179], [8, 50.6, 178]], HOME = [['Teo', [-3.4, 14, 212.2]], ['Bel', [3.6, 14, 211.6]], ['Brandt', [5.4, 14, 214.2]], ['Tamsin', [-5.6, 14, 214.6]]];
// She has pulled the light of the streets into the stump. It stays dark round it until she lets go
function dim(M) { const l = M.W.city.lamps.filter(q => q.p[1] < 48 && M.flat(q.p, NINE) > 24 && M.flat(q.p, NINE) < 190); let t = 0; M.guard(dt => { if ((t -= dt) < 0) { t = .4; for (const q of l) q.charge = Math.min(q.charge, .06); } }); }
// and every beat of the count runs up the building
function heart(M) { const { W } = M; M.on('beat', () => { W.fx?.wave?.([CORE[0], 26+(M.t*9)%38, CORE[2]], 30, 26, [.2, 1.2, 1.4], { width: 1 }); }); }
const maren = (M, p) => { const a = M.who('maren', () => M.foe('choir_conductor', p, { hands: true, voice: 'Maren' })); a.team = 'civ'; a.scripted = a.peace = a.story = true; a.boss = false; a.alert = 0; a.mode = 'calm'; M.voice('Maren', a); return a; };
// everybody who was part of the night, at the foot of it, with a lamp each
const home = M => HOME.map(([n, p], i) => { const a = M.who('home'+n, () => n === 'Tamsin' ? Object.assign(M.foe('choir_blade', p, { hands: true, voice: n }), { peace: true, team: 'civ' }) : M.civ(p, { voice: n, yaw: Math.PI })); M.voice(n, a); M.who('lamp'+n, () => { const c = M.X.things.make('core', p, { scale: .42 }); M.X.things.ride(c, a, [.24, .74, .30]); return c; }); M.cast.face(a, [EDGE[0], 14, EDGE[2]]); if (i !== 2) M.cast.doing(a, 'watch'); return a; });
const part = (n, text, at) => ({ at: [-9, 63, 188.6, 1.4], lumen: 100, set(M, fresh) { if (n === 1) for (const a of M.get('line') ?? []) if (!a.gone && M.dist(a.p, M.H.p) > 9) M.cast.remove(a); boss(M, 'conductor', NINE, n, fresh); },
  *run(M) { const B = M.get('boss').B; if (!B) return; if (M.W.skiff) M.W.skiff.lock = true; dim(M); M.voice('Maren', B.actor); M.guard(() => { if (B.lost && M.H.hp > 0) M.fail('Somebody fell.'); }); aim(M, text, () => at(M, B)); yield* M.until(() => B.done || n < 3 && B.phase > n); } });
export const nine = {
  id: 'nine', model: 'stage', name: 'Nine', line: 'He has one floor left to climb.', place: 'Tenfold', p: [0, 28, 168], r: 24, cells: 6, rides: true, needs: W => !!W.foes?.conductor, end: 'Everybody is down.', go: 'Tenfold. The stairs, and then up the outside.',
  call: ['Maren: I heard the crane put its hook down. That was kind of you.', 'Reid: Come down, Maren.', "Maren: Not until they're in time. They're so close. Come up and hear them.", "Teo: You don't have to do nine by yourself.", "Reid: I won't be. Stay on the line."],
  after: ["Teo: Blackline, dispatch. The board's empty. I don't actually know what I do when the board's empty.", 'Reid: Sleep.', 'Teo: Right. Yes.', "Teo: There's a cat on the crane."],
  stages: [
    { at: [-4, 25.8, 168, 0], lumen: 95, set(M, fresh) { if (!fresh || !M.get('line')?.some(a => !a.gone)) M.set('line', LINE.map((p, i) => { const a = M.foe(['choir_blade', 'choir_lantern', 'choir_brute', 'choir_blade', 'choir_blade'][i], M.stand(p, 4), { hands: true, yaw: Math.PI }); a.peace = true; a.mode = 'calm'; a.alert = 0; M.cast.doing(a, 'watch'); return a; })); },
      *run(M) { // nobody up here lifts a hand. That is the worst of it
        const { H } = M, l = M.get('line'), said = [['Choir: She said to let you past.'], ["Choir: I took mine off. Then I came back up. I didn't know where else to stand."], ['Choir: Mind the edge there. It goes.'], ["Ned: You're him. Is Tamsin all right?", "Reid: She's on a roof in the rain, being furious about you.", "Ned: That's her."], ["Choir: I was your thirty-first. I told you there were more up there. I knew you'd go."]], told = new Set(); dim(M); heart(M); M.voice('Ned', l[3]);
        M.goal('Up to the ninth floor.', NINE); let eight = false; if (M.fresh) M.say(["Maren: Ninety-six. That's all it ever needed to be."], { after: 1.2 });
        M.guard(() => { l.forEach((a, i) => { if (a.gone || a.dead) return; const d = M.dist(a.p, H.p); if (d < 16) M.attend(a); if (d < 8.5 && !told.has(i) && M.fresh) { told.add(i); if (i !== 3) M.voice('Choir', a); M.say(said[i], { after: .1 }); } }); });
        yield* M.until(() => { if (!eight && H.p[1] > 50 && H.grounded) { eight = true; if (M.fresh) M.say(['Reid: Eight. This is as far as I got.', "Teo: I'm still here."], { after: .4 }); } return H.p[1] > 62 && H.grounded && M.flat(H.p, NINE) < 17; }); M.done(''); } },
    part(1, 'Keep time with her.', (M, B) => B.actor.p),
    part(2, 'Break the lamps she plays.', (M, B) => { let b = B.actor.p, bd = 1e9; for (const L of B.lamps) { const d = L.out > 0 ? 1e9 : M.dist(L.f, M.H.p); if (d < bd) { bd = d; b = L.f; } } return b; }),
    part(3, 'Nobody falls tonight.', (M, B) => B.hang.who && !B.hang.caught ? B.hang.L.f : B.actor.p),
    { at: [-9, 63, 189.4, 1.2], lumen: 95, set(M, fresh) {
        const b = M.get('boss'); if (b?.B?.done && b.B.actor && !b.B.actor.gone && !b.gone) { M.set('maren', M.track(b.B.actor)); b.remove(); } const cold = !M.get('maren') || M.get('maren').gone, a = maren(M, [EDGE[0], EDGE[1], EDGE[2]-3]); if (cold || !fresh) M.cast.put(a, [EDGE[0], EDGE[1], EDGE[2]-3], { yaw: 0 }); home(M); },
      *run(M) {
        const { H, W, cast } = M, a = M.get('maren'); dim(M); a.act = null; cast.walk(a, EDGE, 1.1, .4); cast.doing(a, 'idle'); M.goal('Go to her.', a.p); const out = [EDGE[0], 63, EDGE[2]+40]; let turned = false, talk = true; M.guard(() => { if (talk && cast.there(a)) cast.face(a, turned ? H.p : out); });
        yield* M.until(() => cast.there(a) && M.dist(a.p, H.p) < 6.5 && H.grounded);
        if (M.fresh) { yield* M.hear(['Maren: I took it back from them. Ninety-six. It should have held at ninety-six.', 'Reid: It was already going. They knew before the shift started. We have it in writing.', 'Maren: Then what have I been counting for?'], { after: .5 }); turned = true; yield* M.hear(["Reid: So they weren't on their own.", 'Maren: I never get past nine.', "Reid: Come away from there. I'll give you ten."], { after: .6 }); } else { turned = true; yield* M.wait(1.2); }
        // the floor has waited as long as she has
        talk = false; W.emit('noise', { p: [...a.p], loud: .6, kind: 'crack' }); H.shake?.(.5, [0, -1, 0]); W.fx?.wave?.(a.p, 7, 18, [1.2, .9, .6], { width: .6 }); yield* M.wait(.25); cast.stop(a); a.act = null; const z = EDGE[2]+1.9; while (a.p[2] < z) { a.p[2] += 4.2*W.dt; a.yaw += 2*W.dt; yield; } cast.drop(a, { push: [0, 0, 5], ground: -4, least: 7, most: 24 }); M.goal('Catch her.', a.p); yield* M.catches(a, 'She fell past you.');
        M.goal('Take her down to the quay.', QUAY); M.say(["Maren: You're late.", 'Reid: Fourteen months. Hold the strap, not my neck.'], { after: .8 }); yield* M.setDown(a, QUAY, 18, 'Take her up'); M.done(''); } },
    { at: [0, 14, 215.5, Math.PI], lumen: 95, set(M, fresh) { const cold = !M.get('maren') || M.get('maren').gone, a = maren(M, [0, 14, 209]); if (cold || !fresh || M.dist(a.p, QUAY) > 20) M.cast.put(a, [0, 14, 209], { yaw: 0 }); home(M); },
      *run(M) {
        const { H, W, cast } = M, a = M.get('maren'), all = home(M); if (H.figure === 'halflight') H.bare?.load?.(); cast.doing(a, 'talk'); for (const q of all) cast.doing(q, 'idle'); M.guard(() => { if (a.gone) return; cast.face(a, H.p); for (const q of all) if (!q.gone) cast.face(q, a.p); }); yield* M.wait(.9); yield* M.hear(['Maren: Ten.']);
        // and she lets it go: the streets come back, from Tenfold outwards
        W.emit('story', { kind: 'light' }); const l = W.city.lamps.filter(q => q.charge < .9).map(q => [M.flat(q.p, NINE), q]).sort((p, q) => p[0]-q[0]); let r = 0, i = 0; M.guard(dt => { r += dt*48; while (i < l.length && l[i][0] < r) l[i++][1].charge = 1; }); M.undo(() => { while (i < l.length) l[i++][1].charge = 1; }); W.fx?.wave?.([NINE[0], 40, NINE[2]], 200, 48, [2.4, 1.15, .3], { width: 3 }); W.light.flash({ p: [NINE[0], 50, NINE[2]], color: [1, .66, .3], r: 60, power: 60, life: 1.6 }); yield* M.wait(3.2);
        yield* M.hear(["Teo: Dispatch to everybody. That's all of them. That's everyone down.", 'Brandt: Miss Oake. I typed a word once. I should like to tell you about it.', 'Maren: Did they want it shorter?', 'Brandt: Yes.', 'Maren: They always wanted it shorter.'], { after: .2 }); yield* M.wait(.8);
        // the only time tonight that anybody sees his face. It shuts by itself as soon as he goes on, and the scene does not need it
        if (H.bare?.ready && H.bare(true, 1.2)) { H.bare.look?.(a); yield* M.wait(1.3); }
        yield* M.hear(['Maren: Ilo wanted to walk to the sea.', "Reid: I know. I told him I'd fly over and wave.", "Maren: It's a long way.", "Reid: It'll be light by then."], { after: .3 }); a.leaves = all[3].leaves = M.stand([-46, 14, 212], 8); yield* M.wait(1); } },
  ],
};
