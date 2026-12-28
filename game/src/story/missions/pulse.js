// 5. Where It Comes From. Three small boxes answer one large one. With the sense view the beat can be seen running home.
const BOXES = [[172.9, 18.6, -69, 'the Eelgate roof'], [101.5, 27, -3.7, 'Sister Court'], [-25.8, 22.2, -30.7, 'Lantern Row']], HEART = [-61.5, 21.6, 50], CY = [.3, 1.9, 2.2];
// on the roof itself, where a person can stand beside it, not on a gutter
const onRoof = (M, p) => { const n = M.W.ai.nav, solid = M.W.city.solid; let best = null, bs = -1e9; n.need(p); for (let r = 0; r < 13; r += 1.5) for (let k = 0; k < 10; k++) { const i = n.node([p[0]+Math.sin(k*.628)*r, p[1]-1, p[2]+Math.cos(k*.628)*r], 1, 5); if (i < 0) continue; const o = n.pos(i); let even = 0; for (let q = 0; q < 8; q++) { const g = solid.ground(o[0]+Math.sin(q*.785)*2.2, o[1]+1, o[2]+Math.cos(q*.785)*2.2, 3); if (g && Math.abs(g.p[1]-o[1]) < 1.1) even++; } const lid = solid.ray([o[0], o[1]+.5, o[2]], [0, 1, 0], 14) ? 6 : 0, v = even*2-lid-r*.25+(o[1]-p[1])*.4; if (v > bs) { bs = v; best = o; } } return best ?? [...p]; };
const small = (M, i) => M.who('box'+i, () => M.X.things.make('relay', onRoof(M, BOXES[i]), { scale: .8 }));
const large = M => M.who('heart', () => M.X.things.make('relay', onRoof(M, HEART), { scale: 1.8 }));
// one beat of light that leaves him and runs towards a box, only seen with the sense view
function threads(M, targets) {
  const { W, H } = M, a = [0, 0, 0], b = [0, 0, 0]; let t = 9; M.on('beat', () => { t = 0; }); M.guard(dt => { t += dt; if (!W.input.down('sense')) return; let n = 0; for (const q of targets()) { if (n++ > 3) break; const x = q[0]-H.p[0], y = q[1]+1-H.p[1]-1.2, z = q[2]-H.p[2], l = Math.hypot(x, y, z) || 1, s = Math.min(l, 3+t*85), e = Math.min(l, s+16); if (s >= l) continue; for (let i = 0; i < 3; i++) { const d = (i ? i > 1 ? z : y : x)/l, o = H.p[i]+(i === 1 ? 1.2 : 0); a[i] = o+d*s; b[i] = o+d*e; } W.fx?.line?.(a, b, CY, .05); } });
}
export const pulse = {
  id: 'pulse', model: 'mule', spots: [HEART], name: 'Where It Comes From', line: 'Three small boxes. One large one. Follow the beat home.', place: 'Halyard Market', p: [60, 60.5, -128], r: 26, cells: 3, rides: true, end: 'Every box in the ward answers to Tenfold.', go: 'Somewhere high over the market, to listen.',
  call: ["Teo: Bel says a box like that only repeats. It hears the beat from somewhere and passes it on.", 'Bel: Like gossip.', 'Teo: Like gossip. So get up high and see who it heard it from.'],
  after: ["Bel: All right. If machines are coming, you're going to need more than fists. Give me the rig for ten minutes.", 'Reid: How long have I got it off?', 'Bel: Eleven.'],
  stages: [
    { at: [66.9, 59.5, -128.1, .6], lumen: 85, set(M) { M.set('pulled', M.get('pulled') ?? []); for (let i = 0; i < 3; i++) if (!M.get('pulled').includes(i)) small(M, i).seams = 1; },
      *run(M) {
        const { H, W } = M, got = M.get('pulled'), left = () => [0, 1, 2].filter(i => !got.includes(i)), near = () => left().map(i => M.get('box'+i).p).sort((p, q) => M.dist(p, H.p)-M.dist(q, H.p)); let looked = got.length > 0, lost = 0; threads(M, near);
        M.on('beat', () => { for (const i of left()) { const b = M.get('box'+i); b.seams = 1.7; if (M.dist(b.p, H.p) < 70) W.fx?.wave?.(b.p, 11, 22, [.2, 1.1, 1.3], { width: .7 }); } }); M.guard(dt => { for (const i of left()) { const b = M.get('box'+i); b.seams = Math.max(.3, b.seams-dt*3); } if (W.input.down('sense')) looked = true; });
        M.goal('See where the beat runs.', null); yield* M.until(() => { if (M.t > 4 && !looked) M.ask('sense', 'Watch the beat', H, 2.2); return looked; }, 30); if (M.fresh) M.say(['Reid: Three threads. All going away from here.', 'Teo: Pick one. Pull it out. I mean that technically.'], { after: .8 });
        while (left().length) {
          M.goal(got.length ? 'Follow the next thread.' : 'Follow a thread to its box.', null); lost = 0;
          const b = yield* (function* () { for (;;) { lost += W.dt; if (lost > 38) { M.goal('Follow a thread to its box.', near()[0]); lost = -1e9; } for (const i of left()) if (M.dist(M.get('box'+i).p, H.p) < 2.7) return i; yield; } })();
          yield* M.hold(M.get('box'+b), 'Pull it out', 1.2, 2.8); got.push(b); const q = M.get('box'+b); q.seams = 0; W.fx?.wave?.(q.p, 26, 26, [2.2, 1.05, .3], { width: 1.5 }); W.light.flash({ p: [q.p[0], q.p[1]+1, q.p[2]], color: [1, .62, .25], r: 14, power: 40, life: .6 }); H.gain?.(35);
          M.say([[`Teo: One down. That was ${BOXES[b][3]}. The kettle's stopped rattling.`, "Reid: It wasn't the end of the line. It was listening, too."], ["Teo: Two. Bel's drawing lines on my map. In pen.", "Bel: It's a terrible map."], ["Bel: Three lines, one crossing. Dovetail. The flat roof.", 'Teo: There was nothing on that roof last week.']][got.length-1], { after: .3 });
        } } },
    { at: [-55.5, 21.6, 45, -.5], lumen: 85, set(M) { large(M); },
      *run(M) {
        const { H, W } = M, h = M.get('heart'); threads(M, () => [h.p]); M.on('beat', () => { if (h.on !== H) { h.seams = 2; W.fx?.wave?.(h.p, 30, 26, CY, { width: 1.3 }); } }); M.guard(dt => { h.seams = Math.max(.35, h.seams-dt*3); });
        M.goal('The flat roof in Dovetail.', h.p); yield* M.until(() => M.dist(h.p, H.p) < 5); if (M.fresh) M.say(["Reid: It's big. And it isn't Choir work. There's a serial plate.", 'Teo: Read me the plate.'], { after: .2 }); yield* M.hold(h, 'Read the plate', 1, 3.2);
        yield* M.hear(["Reid: 'Master repeater. Source: site ten.'", 'Teo: Site ten is Tenfold.', "Reid: Yes.", "Teo: Tenfold's been dark for fourteen months.", "Reid: It's never stopped counting."], { after: .3 }); } },
    { at: [-57, 21.6, 46.6, -.5], lumen: 90, set(M) { large(M); },
      *run(M) {
        const { H, W } = M, h = M.get('heart'); M.done(''); const a = M.machine('warden', [HEART[0]-14, HEART[1]+9, HEART[2]+8], { yaw: 2, at: [HEART[0]-5, HEART[1], HEART[2]-6], instead: ['choir_lantern', 'choir_blade'] }), real = !!a[0].foe; if (M.fresh) M.say(real ? ["Teo: Something's just lifted off the Meridian depot. Two somethings.", "Reid: Lifters. They used to take people out of windows.", "Teo: What do they do now?", 'Reid: Whatever they were told last.'] : ["Teo: You've got company on the stairs. They want their box back."], { after: .2 });
        M.goal(real ? "They've come for the box. Keep it." : 'Keep the box.', h.p); if (!real) M.fight(a); yield* M.until(() => a.every(b => b.dead || b.gone) || M.t > 16); const b = M.machine('warden', [HEART[0]+13, HEART[1]+10, HEART[2]-9], { yaw: -1, at: [HEART[0]+5, HEART[1], HEART[2]-6], instead: ['choir_brute', 'choir_blade'] }); if (!b[0].foe) M.fight(b); if (real) M.say('Teo: Second one, behind you.');
        yield* M.beaten([...a, ...b]); M.done('Kept.'); yield* M.wait(1); yield* M.hear(real ? ["Reid: It had a stretcher on it. Folded up. Still clean.", 'Teo: Meridian knows we\'re looking, then.', "Reid: Good. It's been fourteen months."] : ['Teo: Did they say who sent them?', "Reid: No. But they came before the lights did. Somebody told them where."], { after: .3 }); } },
  ],
};
