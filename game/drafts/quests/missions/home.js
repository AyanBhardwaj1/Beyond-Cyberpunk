// 7. Teo Goes Out. A man who has not been past his own door for fourteen months has to walk two hundred metres, in the dark, because it has to be his voice.
import { windows, knock } from '../setpieces/windows.js';
const DOOR = [106, 0, -86], LEGS = [[[86, 0, -86], [84, 0, -54]], [[84, 7, -44], [84, 7, -10], [84, 7, 28]], [[84, 7, 62], [84, 14, 84], [80, 14, 100], [71.5, 14, 102]]], MIKE = [70, 14, 104];
const POSTS = [[84, 0, -58, ['choir_blade', 'choir_lantern']], [84, 7, -12, ['choir_blade', 'choir_brute', 'choir_blade']], [84, 7, 60, ['choir_lantern', 'choir_blade', 'choir_blade']]];
const teo = (M, p) => { const a = M.who('teo', () => M.civ(p, { voice: 'Teo' })); M.voice('Teo', a); return a; };
const post = (M, i) => { const [x, y, z, l] = POSTS[i], key = 'post'+i; if (M.get(key)?.some(a => !a.gone)) return M.get(key); const g = M.W.ai.group({ kind: 'patrol', home: [x, y, z], loop: [M.stand([x-4, y, z]), M.stand([x+4, y, z+2])] }); return M.set(key, l.map((f, k) => M.foe(f, M.stand([x+(k-1)*2.2, y, z+k]), { group: g, yaw: Math.PI }))); };
// he walks while nobody is watching the way ahead, and says so when somebody is
function* escort(M, a, pts, watch, words) {
  const { cast, H, W } = M; let i = 0, going = false, said = 0, hot = 0; while (i < pts.length) {
    const q = pts[i], bad = watch().some(b => !b.dead && !b.gone && !b.peace && M.dist(b.p, a.p) < (b.foe ? 30 : 17)), far = M.dist(a.p, H.p) > 60; hot = bad || far ? 1.2 : hot-W.dt;
    if (hot > 0 && going) { cast.stop(a); cast.doing(a, bad ? 'huddle' : 'look'); going = false; if (bad && words[said]) { if (/ a bin/.test(words[said])) M.set('bin', true); M.say(words[said++]); } } else if (hot <= 0 && !going) { cast.doing(a, 'idle'); cast.walk(a, q, 2.15, .9); going = true; }
    if (M.flat(a.p, q) < 1.7) { i++; going = false; } yield;
  } cast.stop(a);
}
const NEEDLE = [95, 23.6, -4];
export const home = {
  id: 'home', played: 'quests', model: 'needle', spots: [NEEDLE, ...LEGS.flat()], name: 'Teo Goes Out', line: 'Two hundred metres. He has done harder things. He cannot think of one.', place: 'Nine Doors', p: [112, 3, -86], r: 15, cells: 3, end: 'He read it out. All of it.', go: "Nine Doors. Teo's front step.",
  call: ["Bel: I can wire the box from the market to the Bellwether mast. Then whatever goes in comes out in every neck in the Choir.", 'Reid: So we read them the report.', "Bel: It only opens for a dispatcher. In person. Meridian were very keen on in person.", 'Teo: Ah.', "Teo: I'll, um. I'll get my coat."],
  after: ["Teo: I walked home by myself. Well, Bel was there. But she was ahead. Mostly I was by myself.", 'Reid: How was it?', 'Teo: Enormous.'],
  stages: [
    { at: [111, 0, -87, -1.5], lumen: 80, set(M, fresh) { const a = teo(M, DOOR); if (!fresh) M.cast.put(a, DOOR, { yaw: 1.5 }); post(M, 0); },
      *run(M) {
        const { cast } = M, a = M.get('teo'); M.goal('Meet him at the door.', a.p); let talk = true; M.guard(() => { if (talk) M.attend(a); }); yield* M.until(() => M.dist(a.p, M.H.p) < 7, 30); cast.doing(a, 'talk'); if (M.fresh) yield* M.hear(["Teo: You're taller on the radio.", 'Reid: You came out.', "Teo: I've come out one metre. Don't make a thing of it.", 'Reid: You walk. I\'ll go ahead and turn the lights off.'], { after: .2 }); talk = false;
        M.goal('Clear his way. He walks when nobody is watching.', a.p); yield* escort(M, a, LEGS[0], () => post(M, 0), ["Teo: There's two of them by the corner. I'm just going to be a bin for a minute.", 'Teo: Still a bin.']); } },
    { at: [84, 0, -52, 0], lumen: 80, set(M, fresh) { const a = teo(M, LEGS[0][1]); if (!fresh || M.dist(a.p, LEGS[0][1]) > 12) M.cast.put(a, LEGS[0][1], { yaw: 0 }); post(M, 1); },
      *run(M) {
        const { cast } = M, a = M.get('teo'); let m = []; M.goal('Clear his way. He walks when nobody is watching.', a.p); if (M.fresh) M.say(["Teo: That's a tree. I'd forgotten about trees.", "Reid: You're doing well.", "Teo: I'm doing it. Let's not rate it."], { after: 1 });
        let sent = false; M.guard(() => { if (!sent && post(M, 1).every(b => b.dead || b.gone)) { sent = true; m = M.machine('needle', M.stand(NEEDLE, 5), { yaw: -1.57, at: [84, 7, 2], instead: ['choir_lantern', 'choir_blade'] }); if (!m[0].foe) M.fight(m); M.say(m[0].foe ? ['Teo: Reid. There\'s something walking down the side of that building. The side.', 'Reid: Window surveyor. It throws a line of light. Stay under the awning.', "Teo: I live here now."] : ['Teo: More of them. On the steps.']); M.goal('Take care of it.', m[0].p); } });
        yield* escort(M, a, LEGS[1], () => [...post(M, 1), ...m], ['Teo: Three. One of them is the size of a wardrobe.', "Teo: I'll wait here. I'm good at waiting. I'm a professional."]); yield* M.beaten(m); } },
    // the street is dark, and he walks only where it is light: the ward has to be asked. No fight here
    { at: [82, 7, 31, .3], lumen: 85, set(M, fresh) { const a = teo(M, LEGS[1][2]); if (!fresh || M.dist(a.p, LEGS[1][2]) > 12) M.cast.put(a, LEGS[1][2], { yaw: 0 }); windows(M); },
      *run(M) {
        const { cast, H, W } = M, a = M.get('teo'), st = M.get('windows'); let talk = true; st.a = a; M.guard(() => { if (talk && !st.going) M.attend(a); }); M.goal('Stay with him.', a.p);
        if (M.fresh) yield* M.hear(["Teo: Do you know what it was? It wasn't the outside. It was the radio.", 'Teo: I sat there that night and heard thirty-one people say thank you. And then I heard the rest.', 'Reid: I know. I had it switched off.', 'Teo: I know you did. I was glad one of us had.'], { after: .8 });
        // the door is his at once: they go on talking while he walks to it
        talk = false; M.say(["Teo: That's where the light stops.", "Reid: They've drained the street. It's eighty metres.", "Teo: I don't mind the dark at home. At home I know where it keeps things.", "Reid: Wait here. I'll see who's in."], { after: .5 });
        yield* knock(M, st, 0, 'Knock. Somebody lives here.'); yield* M.hear(["Resident: We're shut.", 'Reid: I need a light in your window.', "Resident: So do I. That's why we're shut.", "Teo: Um. Sorry. It's dispatch. It's only me.", 'Resident: Say that again.', "Teo: It's only me?", "Resident: It's him! It's the voice! Where's the lamp? Get the lamp!"]); st.walks = true; st.open(0);
        M.say(['Teo: Oh. That goes quite far.', 'Reid: As far as the light goes. Then you wait, and I find you the next one.'], { after: .9 }); yield* knock(M, st, 1, 'Knock at the next one.');
        yield* M.hear(["Nineteen: I can hear you. I'm sitting in the dark on purpose.", "Reid: There's a man down there who can't see his feet.", 'Nineteen: Hang on. I know you. I was number nineteen. You carried me down the east stair, and he told me a joke.', 'Teo: It was a short stair.', 'Nineteen: It was a terrible joke.', "Nineteen: Hold this. No, higher. There."]); st.open(1); yield* M.wait(1.2);
        // the third time nobody is at home
        M.say(["Teo: There's a staircase, Reid.", "Reid: I'll find you somebody at the top."], { after: .4 }); yield* knock(M, st, 2, 'Find a light for the top.'); yield* M.wait(1.4); yield* M.hear(["Reid: Nobody's in.", "Reid: Stay there. I'll try the next."], { after: .2 });
        yield* M.until(() => !st.going && st.where > 24, 20); M.goal('Stay with him.', a.p); talk = true; yield* M.hear(["Teo: No. You've knocked enough.", "Teo: I'll ask them. It's what I do. This is dispatch. I'm at the bottom of the Bellwether steps, and I can't see them.", "Teo: I've been afraid of my own front door for fourteen months. I've got sixty steps to go. I'd quite like some company."], { after: .3 }); yield* M.wait(1.9);
        // and the street answers
        talk = false; st.self = true; M.goal('Walk with him.', a.p); yield* M.wait(1.6); yield* M.hear(['Neighbour: Evening, dispatch! Mind the fourth step. It lies.', 'Teo: How do they know?', "Bel: Teo. I should have said. The wire's been live since the market.", 'Teo: Since when?', ...(M.get('bin') ? ['Bel: Since the bin.', 'Teo: Oh, no.'] : ['Bel: Since the tree.', "Teo: I said I'd forgotten about trees."])]);
        const side = id => (M.X.save.side?.[id]?.n ?? 0) > 0; yield* M.until(() => st.where > 47, 40); M.say([M.get('bin') ? 'Dole: You were a very good bin.' : "Dole: We've four on this street. You may have one.", 'Dole: I have a receipt for you. For the light. When you have a moment.'], { after: .2 });
        yield* M.until(() => st.where > 59, 40); M.say([side('goodnight') ? 'Woman: The little one on Ostler Row says good night. Three times.' : side('both') ? "Woman: That's him? The one with the bed sheets?" : "Woman: That's him? He's smaller than his voice.", side('goodnight') ? 'Teo: Tell her two, from me. She knows.' : side('both') ? "Teo: No, that's him. Up there. I only shout." : 'Teo: Everyone is.'], { after: .2 });
        yield* M.until(() => st.where > st.long-3, 60); M.done('He made it.'); yield* M.hear(["Teo: Eighty metres, and nobody was in step. Did you notice?", 'Reid: I noticed.'], { after: .5 }); } },
    // he reads. They come in step, and the one thing to do is nothing
    { at: [79.4, 14, 98.4, -.9], lumen: 95, set(M, fresh) { const a = teo(M, LEGS[2][3]); if (!fresh || M.dist(a.p, MIKE) > 8) M.cast.put(a, LEGS[2][3], { yaw: -.7 }); const b = M.who('mike', () => M.X.things.make('relay', MIKE, { scale: 1.35 })); b.seams = .3; windows(M, true); },
      *run(M) {
        const { cast, W, H } = M, a = M.get('teo'), b = M.get('mike'), near = q => M.dist(q.p, a.p); let hits = 0, seen = false, count = 132; cast.face(a, b.p); cast.doing(a, 'talk', 1); M.goal('Stay with him.', a.p);
        // three rows of three, each from its own side, out of the dark
        const rows = [[[84, 7, 58], 4.7], [[62, 14, 124], -.5], [[103, 14, 72], 1.0]].map(([p, dir], r) => ({ on: false, still: false, r: 15.5, list: ['choir_blade', r === 2 ? 'choir_brute' : 'choir_lantern', 'choir_blade'].map((f, i) => { const q = M.foe(f, M.stand([p[0]+(i-1)*1.7, p[1], p[2]]), { hands: true }); q.alert = 0; q.row = r; q.peace = true; return q; }), dir })), all = rows.flatMap(q => q.list), big = rows[2].list[1]; M.voice('Choir', big);
        M.undo(() => { W.beat.hold = 0; }); M.on('beat', () => { if (count) { b.seams = 1.8; W.fx?.wave?.(b.p, 40, 34, [2, 1, .3], { width: 1.1 }); } });
        // they come nearer with every beat, as long as their count holds
        const goTo = (q, i, r, w) => { const y = w.dir+(i-1)*.17, p = [a.p[0]+Math.sin(y)*r, a.p[1], a.p[2]+Math.cos(y)*r]; cast.walk(q, M.stand(p), 1.55, .7); }, on = (r, dist) => { const w = rows[r]; w.on = true; w.r = dist; w.list.forEach((q, i) => goTo(q, i, dist, w)); };
        const stand = r => { const w = rows[r]; w.still = true; w.list.forEach((q, i) => { if (q === big) return; cast.stop(q); cast.doing(q, i%2 ? 'look' : 'idle'); }); };
        M.guard(dt => { b.seams = Math.max(.4, b.seams-dt*3); W.beat.hold = count; cast.face(a, b.p); for (const q of all) if (!q.dead && !q.gone) { q.alert = 0; if (cast.there(q)) cast.face(q, a.p); } });
        M.on('hit', e => { if (e.from !== H || !all.includes(e.to) || hits > 1) return; if (++hits === 1) M.say(["Teo: Reid. Don't. Look at them."]); else M.fail('They stopped listening.'); }); M.on('takedown', e => { if (all.includes(e.to)) M.fail('They stopped listening.'); });
        yield* M.hear(["Teo: Right. Hello. This is dispatch. I've not been outside since the winter before last, so bear with me."], { after: .8 }); on(0, 15); on(1, 15);
        yield* M.hear(["Teo: I'm going to read you something. It's from engineering. It's about Tenfold."], { after: .6 }); M.say(["Reid: They're coming up the steps. All in step.", "Teo: Let them come. It's them I'm reading it to."], { after: .3 }); yield* M.hear(null); on(2, 15);
        yield* M.hear(["Teo: 'At ninety-six steps a minute the building is quiet.'"], { after: .7 }); count = 108; stand(0); on(1, 11.5); yield* M.hear(["Teo: 'At one hundred and eight it answers the crew.'"], { after: .7 }); count = 96; stand(1);
        yield* M.hear(["Teo: 'At one hundred and thirty-two it will not stand. Please slow the count.'"], { after: .7 }); stand(2);
        // one of them does not stop. He is to be stood in front of, and not hit
        cast.walk(big, [...a.p], 1.15, 1.2); let k = 0, was = false; M.goal('Stand in his way. Leave your hands down.', big.p); M.say(["Teo: One of them's still walking.", 'Reid: I see him. Keep reading.'], { after: .2 });
        while (k < 3.2) {
          const d = M.dist(big.p, H.p), x = a.p[0]-big.p[0], z = a.p[2]-big.p[2], l = Math.hypot(x, z) || 1, way = ((H.p[0]-big.p[0])*x+(H.p[2]-big.p[2])*z)/l, inWay = H.grounded && d < 3 && way > .4; if (inWay) { k += W.dt; if (!was) { cast.stop(big); cast.doing(big, 'look'); if (!seen) { seen = true; M.hush(); M.say(['Choir: Move.', 'Reid: No.'], { after: .5 }); } } cast.face(big, H.p); } else { if (was) { cast.doing(big, 'idle'); cast.walk(big, [...a.p], 1.15, 1.2); } if (near(big) < 2.3) M.fail('He took the microphone.'); }
          was = inWay; yield; }
        cast.stop(big); yield* M.hear(null); M.goal('Leave your hands down.', null); yield* M.hear(["Teo: And underneath, in a different pen, somebody has put: 'Shorter, please.'"], { after: .5 }); cast.doing(big, 'huddle'); yield* M.wait(1); yield* M.hear(["Choir: That's my pen."], { after: .2 }); count = 72; yield* M.wait(.8);
        yield* M.hear(["Teo: So they were told. And they turned it up from an office, and they never said.", "Teo: You weren't out of step. I want you to hear that. None of you were ever out of step."], { after: .5 });
        // and everybody stops
        count = 0; for (const q of all) if (!q.dead && !q.gone) { cast.stop(q); cast.doing(q, q === big ? 'sit' : 'look'); } W.combat.slowmo(.4, .8); W.fx?.wave?.(b.p, 90, 30, [2.4, 1.15, .3], { width: 2.4 }); M.done(''); W.emit('story', { kind: 'told' }); yield* M.wait(1.6); M.guard(() => M.attend(a));
        yield* M.hear(['Choir: Say that again.', 'Teo: None of you were ever out of step.', 'Maren: Thank you for reading that out. It was kindly done.', 'Reid: Maren. Come down.', "Maren: I can't. There are forty of them up here with me, and they're nearly on time.", "Maren: Come up, if you're coming. We finish at nine."], { after: .6 }); } },
  ],
};
