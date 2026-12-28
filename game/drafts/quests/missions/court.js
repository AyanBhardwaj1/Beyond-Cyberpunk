// 2. Counting In. A clerk on his knees in a court with no lights, and people who hear what each other hears. Quiet work.
import { countOfNine } from '../setpieces/count.js';
const BLOCK = 25, COURT = [-109, 7, 36], ROOF = [-97, 27, 21], OUT = [-57, 7, 27], SECS = 200;
const loops = [[[-121, 7, 31], [-100, 7, 31], [-100, 7, 42.5], [-121, 7, 42.5]], [[-100, 7, 39], [-92, 7, 44.5], [-112, 7, 44.5], [-122, 7, 35]]];
const dole = M => M.who('dole', () => M.civ(M.stand(COURT), { voice: 'Dole' }));
// the gang, made once and made again after a retry
function gang(M) {
  if (M.get('gang')?.some(a => !a.gone)) return; const { ai } = M.W, d = M.get('dole'), all = [];
  const count = M.set('count', ai.group({ kind: 'counting', home: [...d.p], loop: [[...d.p], [...d.p]], enc: { captive: d } })), put = (fig, p, g, yaw) => { const a = M.foe(fig, M.stand(p), { group: g, yaw }); all.push(a); return a; };
  put('choir_blade', [d.p[0]+1.9, 7, d.p[2]], count, -1.6).n.post = 1.7; const a = ai.group({ kind: 'patrol', home: [...loops[0][0]], loop: loops[0].map(p => M.stand(p)) }), b = ai.group({ kind: 'patrol', home: [...loops[1][0]], loop: loops[1].map(p => M.stand(p)) });
  put('choir_blade', loops[0][0], a, 1.5); put('choir_blade', [-122.5, 7, 32], a, 1.5); put('choir_lantern', loops[1][0], b, 0); put('choir_blade', [-101, 7, 41], b, 0); M.set('gang', all);
}
const kneel = (M, grip = .15) => { const a = dole(M); M.voice('Dole', a); if (M.cast.carried !== a) M.cast.put(a, M.stand(COURT), { yaw: 1.4, doing: 'captive' }); a.mode = 'captive'; a.n.plan = 'captive'; a.n.grip = grip; return a; };
export const court = {
  id: 'court', played: 'quests', spots: [ROOF, OUT, COURT], name: 'Counting In', line: 'Thimble Court. One clerk. No lights.', place: 'Thimble Court', p: ROOF, r: 13, cells: 2, end: 'Dole is out of the count.', go: 'Thimble Court. Come in over the roofs.',
  call: ["Teo: A lamp clerk called Dole hasn't come home. His sister says he went to ask the Choir for a receipt.", 'Reid: He did what?', "Teo: He's very thorough. Thimble Court. It's gone dark, and it's humming."],
  after: ["Teo: His sister's got him. She's shouting at him. It's the nicest thing I've heard all night.", "Bel: There's an ambulance skiff under a sheet behind your kitchen. Does it run?", 'Reid: Not since the programme.', 'Bel: Give me a minute.', 'Bel: It runs.'],
  stages: [
    { at: [-98, 26.2, 23.2, -.68], lumen: 60, set(M) { kneel(M); gang(M); M.dark(BLOCK); countOfNine(M, { gang: M.get('gang') }); },
      *run(M) {
        const { H, W } = M; M.goal('Listen to the court.', COURT); M.say("Teo: One of them sees you, they all see you. So let's have none of them see you.", { after: .6 }); let t = 0, heard = false, seen = false, looks = 0; M.on('spotted', () => { seen = true; }); M.on('nine', () => { looks++; });
        yield* M.until(() => { t += W.dt; if (W.input.down('sense')) heard = true; if (t > 7 && !heard) M.ask('sense', 'Listen', [COURT[0], COURT[1]+4, COURT[2]], 0); return heard || seen || t > 24 || (M.flat(H.p, COURT) < 13 && H.p[1] < 14); });
        if (heard && !seen) { yield* M.wait(1.1); M.say(['Reid: Five. And one on his knees.', 'Teo: Being counted in. If they finish, he hums with the rest of them.']); }
        // the rule, seen once from where the light does not reach
        if (!seen) { const n = looks; M.goal('Watch the lamp.', [-111, 10.4, 36]); yield* M.until(() => looks > n && M.get('nine').flare > .2 || seen || M.flat(H.p, COURT) < 13 && H.p[1] < 14, 9); if (!seen && looks > n) { M.say(['Teo: What was that?', 'Reid: They count eight in the dark. On nine they look.', 'Teo: And in between?', 'Reid: In between they count.'], { after: .3 }); yield* M.until(() => !M.X.radio.busy || seen || M.flat(H.p, COURT) < 13 && H.p[1] < 14); } } } },
    { at: [-98, 26.2, 23.2, -.68], lumen: 60, set(M, fresh) { if (!fresh || !M.get('dole')) kneel(M); gang(M); M.dark(BLOCK); countOfNine(M, { gang: M.get('gang') }); },
      *run(M) {
        const { H, W } = M, a = M.get('dole'), all = M.get('gang'), nine = M.get('nine'); let left = SECS, loud = false, close = 0; M.goal('Take Dole out of the count. On nine, be behind something.', a.p);
        M.on('nine', e => { if (e.seen && !e.late && !loud && !close++) M.say("Teo: It's holding on you. Get behind something!"); else if (!e.seen && e.late && close === 1 && !loud) { close++; M.say(['Reid: It let go.', 'Teo: It counts a beat late when it\'s not sure. Don\'t make a habit of it.'], { after: .3 }); } });
        M.guard(dt => { left -= dt*(loud ? 7.5 : 1); a.n.grip = Math.min(1, .15+.85*(1-left/SECS)); if (left <= 0) M.fail('The count ended. Dole is one of them now.'); });
        M.on('spotted', () => { if (loud) return; loud = true; left = Math.min(left, SECS*.85); M.goal('They know. Take Dole out of the count.', a.p, { secs: left/7.5 }); M.say("Teo: They've felt you. They're rushing the count. Go."); });
        M.on('takedown', () => { if (!loud && all.filter(b => b.dead).length === 1) M.say(['Teo: I heard one of them stop humming. Lovely.', "Reid: They're one voice short. It looks on eight now.", 'Teo: Ah. Less lovely.'], { after: .5 }); });
        yield* M.hold(a, 'Take him out of the count', 1.3, 2.2);
        a.n.grip = 0; nine.stop(); M.get('count').enc.captive = null; a.mode = 'calm'; W.light.flash({ p: [a.p[0], a.p[1]+1.2, a.p[2]], color: [1, .62, .25], r: 9, power: 26, life: .6 }); W.emit('rescued', { actor: a });
        for (const b of all) if (!b.dead && b.mode === 'calm') W.ai.brain.stir(b, a.p, .55); M.set('loud', loud); } },
    { at: [-111, 7, 38, 1.2], lumen: 75, set(M, fresh) { const cold = !M.get('dole'), a = dole(M); M.voice('Dole', a); if (!fresh || cold) M.cast.put(a, M.stand(COURT), { yaw: 1.4 }); M.cast.doing(a, 'huddle'); M.dark(BLOCK); countOfNine(M, { gang: M.get('gang') ?? [] }).stop(); },
      *run(M) {
        const { cast, W } = M, a = M.get('dole'); M.say(M.get('loud') ? 'Dole: Is it over? Are they cross?' : 'Dole: Oh. Hello. Are you the receipt?'); M.goal('Get him out. The yard at Dovetail.', OUT);
        yield* M.until(() => { if (cast.carried === a) return true; if (M.near(a.p, 2.4)) { M.ask('use', 'Take him up', a); if (W.input.hit('use')) cast.carry(a); } return false; });
        // by air or on foot, each has its own words
        let told = false, foot = 0; M.guard(dt => { if (told || cast.carried !== a) return; const H = M.H; if (!H.grounded && (H.v[1] > 9 || H.above > 5)) { told = true; M.say(['Reid: This is going to feel like a lift with no floor.', "Dole: I don't care for lifts."]); } else if (H.grounded && Math.hypot(H.v[0], H.v[2]) > 2 && (foot += dt) > 3.2) { told = true; M.say(['Dole: Are we walking?', 'Reid: I thought you might prefer it.', 'Dole: I do. Thank you. Nobody ever asks.']); } }); yield* M.setDown(a, OUT, 15, 'Take him up');
        // whoever ran after them is still there. The rest do not leave their dark court
        { const up = (M.get('gang') ?? []).filter(b => !b.dead && !b.gone), near = up.filter(b => b.mode === 'fight' && M.dist(b.p, a.p) < 45); if (up.length > near.length) M.calm(up.filter(b => !near.includes(b))); if (near.length) { cast.doing(a, 'cower'); M.goal('Keep them off him.', a.p); M.fight(near); yield* M.beaten(near); } }
        M.done('Out.'); cast.doing(a, 'talk'); M.guard(() => M.attend(a));
        yield* M.hear(["Dole: It isn't words. I thought it would be words.", 'Reid: What is it?', 'Dole: A stair. I was going up a stair with a hundred other people, all in step, and none of us could stop.', "Dole: And somebody was glad I'd come. That's the part I don't like.", 'Teo: Did he get his receipt?', 'Dole: I did, as it happens.'], { after: .5 }); } },
  ],
};
