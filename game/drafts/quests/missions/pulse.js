// 5. Where It Comes From. One thread out of the market leads to a box on a roof. The other one moves: it is on a tram.
// The train, what it runs on and how it is stopped are in ../setpieces/line1.js
import { line1, pull, take, empty, roll, gap } from '../setpieces/line1.js';
const BOX = [172.9, 18, -69], CY = [.3, 1.9, 2.2], STOP = 235;
// on the roof itself, where a person can stand beside it, not on a gutter
const onRoof = (M, p) => { const n = M.W.ai.nav, solid = M.W.city.solid; let best = null, bs = -1e9; n.need(p); for (let r = 0; r < 13; r += 1.5) for (let k = 0; k < 10; k++) { const i = n.node([p[0]+Math.sin(k*.628)*r, p[1]-1, p[2]+Math.cos(k*.628)*r], 1, 5); if (i < 0) continue; const o = n.pos(i); let even = 0; for (let q = 0; q < 8; q++) { const g = solid.ground(o[0]+Math.sin(q*.785)*2.2, o[1]+1, o[2]+Math.cos(q*.785)*2.2, 3); if (g && Math.abs(g.p[1]-o[1]) < 1.1) even++; } const lid = solid.ray([o[0], o[1]+.5, o[2]], [0, 1, 0], 14) ? 6 : 0, v = even*2-lid-r*.25+(o[1]-p[1])*.4; if (v > bs) { bs = v; best = o; } } return best ?? [...p]; };
// one beat of light that leaves him and runs towards a box, only seen with the sense view
function threads(M, targets) {
  const { W, H } = M, a = [0, 0, 0], b = [0, 0, 0]; let t = 9; M.on('beat', () => { t = 0; }); M.guard(dt => { t += dt; if (!W.input.down('sense')) return; for (const q of targets()) { const x = q[0]-H.p[0], y = q[1]+1-H.p[1]-1.2, z = q[2]-H.p[2], l = Math.hypot(x, y, z) || 1, s = Math.min(l, 3+t*85), e = Math.min(l, s+16); if (s >= l) continue; for (let i = 0; i < 3; i++) { const d = (i ? i > 1 ? z : y : x)/l, o = H.p[i]+(i === 1 ? 1.2 : 0); a[i] = o+d*s; b[i] = o+d*e; } W.fx?.line?.(a, b, CY, .05); } });
}
// a checkpoint on a moving roof: he is put on it with the speed it has. z: metres in front of the middle of the car, x: to its left. The arms that carry a car stand 2.6 m from its middle: right in front of one the camera sees the arm and not him
const aboard = (M, L, k, z = -1, x = 0) => { if (L.kept) return; const { H } = M, p = L.at(L.s-7.9*k+z, .12), q = L.at(L.s-7.9*k+z+1), yaw = Math.atan2(q[0]-p[0], q[2]-p[2]); H.p[0] = p[0]+Math.cos(yaw)*x; H.p[1] = p[1]; H.p[2] = p[2]-Math.sin(yaw)*x; H.yaw = yaw; H.v[0] = Math.sin(yaw)*L.v; H.v[1] = 0; H.v[2] = Math.cos(yaw)*L.v; H.grounded = false; if (H.gliding) { H.gliding = false; M.W.emit('glide', { on: false, p: H.p }); } H.state = 'air'; H.cam.behind(); };
// thrown off sideways, to the side with more room under it. The ground is looked for beside the train, not on its roof
const fall = (M, L, a) => { const { W } = M, c = L.car(0), sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); let side = 1, low = 1e9, g = 0; for (const e of [1, -1]) { const x = a.p[0]+cs*6*e, z = a.p[2]-sn*6*e, h = W.city.solid.ground(x, a.p[1]-.5, z, 60), wall = W.city.solid.ray([a.p[0]+cs*2*e, a.p[1]+.6, a.p[2]-sn*2*e], [cs*e, 0, -sn*e], 7), y = (h?.p[1] ?? 0)+(wall ? (7-wall.t)*4 : 0); if (y < low) { low = y; side = e; g = h?.p[1] ?? 0; } } a.p[0] += cs*1.5*side; a.p[2] -= sn*1.5*side; M.cast.drop(a, { ground: Math.max(g, 0), push: [cs*7*side+sn*8, 0, -sn*7*side+cs*8], least: 5, most: 15, late: () => M.fail('Too late.') }); };
// somebody small on the ninth floor of Tenfold, for as long as a lamp takes to go past behind them. Nobody says anything about it
const above = M => { const up = { t: -9 }, q = [11, 63, 180], a = M.foe('choir_conductor', q, { hands: true, yaw: Math.PI }); a.peace = true; a.team = 'civ'; a.boss = false; a.alert = 0; M.guard(dt => { a.p[0] = q[0]; a.p[1] = q[1]+.02; a.p[2] = q[2]; a.v[0] = a.v[1] = a.v[2] = 0; if (up.t > -9) up.t += dt; }); const g = { draw() {}, glow(K) { const t = up.t, k = Math.min(1, t*2, (5-t)*2); if (k > 0) { const x = q[0]+7-t*2.8, y = q[1]+1.3+Math.sin(t)*.3, z = q[2]+5; K.spot(x, y, z, 5.5, [2.4, 2.0, 1.4], .8*k); K.spot(x, y, z, 1.3, [5, 4.4, 3.4], k); } } }, l = M.W.world?.guests; if (l) { l.push(g); M.undo(() => { const i = l.indexOf(g); if (i >= 0) l.splice(i, 1); }); } return up; };
export const pulse = {
  id: 'pulse', played: 'quests', spots: [BOX], name: 'Where It Comes From', line: 'One box on a roof. One that will not stand still.', place: 'Halyard Market', p: [60, 60.5, -128], r: 26, cells: 3, rides: true, end: 'Every box in the ward answers to Tenfold.', go: 'Somewhere high over the market, to listen.',
  call: ["Teo: Bel says a box like that only repeats. It hears the beat from somewhere and passes it on.", 'Bel: Like gossip.', 'Teo: Like gossip. So get up high and see who it heard it from.'],
  after: ["Bel: All right. If machines are coming, you're going to need more than fists. Give me the rig for ten minutes.", 'Reid: How long have I got it off?', 'Bel: Eleven.'],
  stages: [
    // ---- from above: two threads. One goes to a roof
    { at: [66.9, 59.5, -128.1, .6], lumen: 85, set(M) { M.who('small', () => M.X.things.make('relay', onRoof(M, BOX), { scale: .8 })).seams = 1; line1(M); },
      *run(M) {
        const { H, W } = M, L = M.get('line'), b = M.get('small'); let looked = false, lost = 0; threads(M, () => [b.p, L.box.p]);
        M.on('beat', () => { b.seams = 1.7; if (M.dist(b.p, H.p) < 70) W.fx?.wave?.(b.p, 11, 22, [.2, 1.1, 1.3], { width: .7 }); }); M.guard(dt => { b.seams = Math.max(.3, b.seams-dt*3); if (W.input.down('sense')) looked = true; });
        M.goal('See where the beat runs.', null); yield* M.until(() => { if (M.t > 3 && !looked) M.ask('sense', 'Watch the beat', H, 2.2); return looked; }, 30); if (M.fresh) M.say(['Reid: Two threads. One goes to a roof by the Eelgate.', 'Teo: And the other?', "Reid: The other won't hold still."], { after: .8 });
        M.goal('Follow the thread to its box.', null); while (M.dist(b.p, H.p) > 2.7) { lost += W.dt; if (lost > 22) { M.goal('Follow the thread to its box.', b.p); lost = -1e9; } yield; }
        yield* M.hold(b, 'Pull it out', 1.2, 2.8); b.seams = 0; W.fx?.wave?.(b.p, 26, 26, [2.2, 1.05, .3], { width: 1.5 }); W.light.flash({ p: [b.p[0], b.p[1]+1, b.p[2]], color: [1, .62, .25], r: 14, power: 40, life: .6 }); H.gain?.(35); M.done('One.'); } },
    // ---- the other one is on a tram. Two cars to let go
    { at: [171.4, 18, -69, -1.57], lumen: 70, set(M) { line1(M, { s: 440 }).away = 80; },
      *run(M) {
        const { H, W } = M, L = M.get('line'); threads(M, () => [L.box.p]); M.goal('Catch the last tram.', L.mark);
        if (M.fresh) M.say(["Teo: One down. The kettle's stopped rattling.", 'Reid: Teo. When does Line 1 stop?', 'Teo: Midnight. Why?', "Reid: Then what am I looking at?"], { after: .3 }); else M.say("Teo: It's a loop. Cut across.");
        let hint = 0; M.guard(dt => { if (L.on() < 0 && (hint += dt) > 40) { hint = -30; M.say("Teo: It's a loop, Reid. Don't chase it. Cut across."); } });
        yield* M.until(() => L.on() >= 0 && H.grounded); M.goal('The last car. There are people in it.', L.mark);
        if (M.fresh) M.say(['Marrable: Good evening. This is the last tram. It was also the last tram at midnight.', 'Marrable: We have tried the brake. The brake is well.', "Teo: I'm losing lamps along Line 1. One at a time.", "Reid: It's drinking the street.", 'Bel: Then it holds on with it, too. Dark street, slack couplings.'], { after: .4 });
        M.dark(4); yield* pull(M, L); M.hush(); L.count(108); M.goal('It runs on the street. Let the next car go.', L.mark);
        if (M.fresh) M.say(['Marrable: Passengers in the last car have arrived. Mind the step. There is no step.', 'Teo: The box is on the front car. Pull it now and they all stop at once. Hard.', "Reid: Then it's last."], { after: .5 });
        yield* pull(M, L); M.hush(); M.done('Two.'); } },
    // ---- somebody stands at the front with a lamp, so that it never goes dark. The last pin throws them off
    { at: [146, 22.8, -120, 3.14], fly: 13, lumen: 70, set(M) { const L = line1(M, { s: 600, cars: 2, bpm: 108, v: 13 }); aboard(M, L, 1); L.fed = true; L.away = 50; M.who('lamp', () => { const a = M.foe('choir_lantern', L.at(L.s+1.7), { hands: true }); a.team = 'civ'; return a; }); },
      *run(M) {
        const { H, W } = M, L = M.get('line'), a = M.get('lamp'); let up = true; a.peace = true; M.voice('Choir', a);
        const spot = [0, 0, 0]; M.guard(() => { if (!up) return; const p = L.roof(0, -.25, 1.75, 0, spot), q = L.car(0); a.p[0] = p[0]; a.p[1] = p[1]; a.p[2] = p[2]; a.yaw = q.yaw+Math.PI; a.v[0] = a.v[1] = a.v[2] = 0; a.grounded = true; });
        M.goal('The lamp at the front.', a.p); if (M.fresh) M.say(['Marrable: There is now a second passenger on the roof. Passengers are asked to ride inside.', "Choir: Don't. She said if it goes dark it stops.", "Reid: That's the idea."], { after: .6 });
        let out = false; M.on('burst', e => { if (M.dist(e.p, a.p) < 5.5) out = true; });
        { let t = 0; while (!out) { const d = M.dist(a.p, H.p); if (d < 2.3) { M.ask('use', t ? 'Take the lamp '+'·'.repeat(1+Math.floor(t*6)) : 'Take the lamp', a, 1.9); t = W.input.down('use') ? t+W.dt : 0; if (t > .8) out = true; } else t = 0; yield; } }
        L.fed = false; W.fx?.spark?.('light', [a.p[0], a.p[1]+1.6, a.p[2]], [0, 1, 0]); if (M.fresh) M.say(["Choir: I only hold it. I don't know what it's for."], { after: .2 }); M.goal('One more car.', L.mark);
        yield* pull(M, L); up = false; M.hush(); L.away = 0; fall(M, L, a); M.goal('Catch them.', a.p);
        yield* M.catches(a); M.goal('Down. Somewhere that stands still.', null); if (M.fresh) M.say(['Choir: You came after me.', 'Reid: You fell.']); L.home = false;
        yield* M.until(() => { const s = M.cast.live.get(a); if (s?.how === 'carry') { if (L.on() >= 0) s.still = 0; return false; } return M.cast.carried !== a; });
        L.home = true; M.set('put', true); M.done('Safe.'); if (M.fresh) yield* M.hear(["Choir: The driver's still in there. He lent me his gloves. He said it's cold, out on the front.", 'Reid: Keep them on. Go home.'], { after: .2, or: () => M.dist(a.p, H.p) > 16 }); } },
    // ---- the box. It takes the light of the whole line, through him
    { at: [146, 22.8, 10, 3.14], fly: 13, lumen: 95, set(M) { const L = line1(M, { s: 470, cars: 1, bpm: 108, v: 13 }); aboard(M, L, 0, -2); L.away = 70; if (L.kept && !L.taken && L.on() < 0) { L.off = 0; L.been = false; L.near2(); } },      // the time he needed for the one who fell does not count
      *run(M) {
        const { H, W } = M, L = M.get('line'); if (L.kept && !L.taken) {
          M.goal('Back to the front car.', L.mark); yield* M.until(() => L.on() === 0 && H.grounded); M.goal('Pull it out.', L.box.p); yield* M.hold(L.box, 'Pull it out', 1, 2.4); } else yield* M.wait(.8);
        yield* take(M, L); M.goal("It's running on you. Throw your light away.", null); let said = false; M.on('say', e => { if (e.who === 'Reid' && e.text === 'Me.') said = true; });
        M.say(M.fresh ? ['Teo: Reid? The Yard just went. And the Ditch.', 'Marrable: There is no light left on the line. We are not slowing down.', "Teo: What's it running on?", 'Reid: Me.', 'Marrable: Passengers are reminded that Line 1 is a loop.', "Teo: The car you let go. It's still standing there."] : ['Reid: All of it. Every bit.'], { after: .3, gap: .1 });
        M.guard(() => { if (M.t > 7 && !L.ended && H.lumen > 33) M.ask('burst', 'Throw your light out', H, 2.2); });
        yield* empty(M, L, 'There was somebody in that car.'); M.hush(); M.done(''); if (M.fresh) M.say([...(said ? [] : ['Reid: It was running on me.']), 'Marrable: Thank you. We are rolling.', 'Marrable: Thirty-one years. I have never seen the Cut without a lamp on it.', "Reid: I'm sorry. They'll come back on.", 'Marrable: Do not apologise. One can hear the water.'], { after: .8 });
        yield* roll(M, L); L.over = true; yield* M.wait(.8); if (M.fresh) yield* M.hear(['Marrable: This is as far as we go.'], { after: .2 }); } },
    // ---- the plate
    { at: [0, 22.8, 13, 0], fly: 1, lumen: 0, set(M) { const L = line1(M, { s: STOP, v: 0, cars: 1, bpm: 96, ahead: 8.25 }); if (!L.kept) { L.taken = 1; L.ended = true; L.quiet = true; L.rolling = () => { L.v = 0; }; aboard(M, L, 0, -1.6, -.6); } L.away = 0; },
      *run(M) {
        const { H, W } = M, L = M.get('line'); M.guard(() => { for (const q of L.near) if (q.l.charge > .02) q.l.charge = .02; });
        M.goal('The box.', L.box.p); yield* M.hold(L.box, 'Read the plate', 1, 2.6); if (M.fresh) M.goal('', null);
        yield* M.hear(["Reid: It isn't Choir work. There's a serial plate.", 'Teo: Read me the plate.', "Reid: 'Master repeater. Source: site ten.'", 'Teo: Site ten is Tenfold.', "Reid: Yes.", "Teo: Tenfold's been dark for fourteen months.", "Reid: It's never stopped counting."], { after: .3 });
        // two lifters come up the Cut and look for light. There is none, not even on him
        const l = [[-7, 0], [6, -13]].map(([x, z]) => W.foes?.spawn?.('warden', [H.p[0]+x, H.p[1]+15, H.p[2]-88+z], { yaw: 0, route: [[H.p[0]+x*.8, H.p[1]+3.5, H.p[2]], [H.p[0]+x*2, H.p[1]+16, H.p[2]+230]] })).filter(Boolean); for (const a of l) M.track(a);
        if (l.length) { M.goal('Stay dark.', null); M.guard(() => { H.lumen = Math.min(H.lumen, 6); for (const a of l) if (!a.gone) a.alert = 0; }); M.say(['Teo: Two lifters, up from the Meridian depot. Coming your way.', 'Reid: They used to take people out of windows.', 'Teo: What do they do now?', 'Reid: Look for light.'], { after: 1 }); yield* M.until(() => l.every(a => a.gone || a.dead || a.p[2] > H.p[2]+34), 40); M.done(''); }
        const up = above(M); yield* M.hear([...(l.length ? ['Teo: They went straight over you.', 'Reid: One had a stretcher on it. Folded up. Still clean.'] : []), 'Teo: Who told them where to look?', 'Reid: Somebody who knew before I did.'], { after: .8 }); M.goal('', null); up.t = Math.max(up.t, 0); yield* M.wait(4.2); } },
  ],
};
