// 7. Teo Goes Out. A man who has not been past his own door for fourteen months has to walk two hundred metres, in the dark, because it has to be his voice.
const DOOR = [106, 0, -86], LEGS = [[[86, 0, -86], [84, 0, -54]], [[84, 7, -44], [84, 7, -10], [84, 7, 28]], [[84, 7, 62], [84, 14, 84], [80, 14, 100], [71.5, 14, 102]]], MIKE = [70, 14, 104];
const POSTS = [[84, 0, -58, ['choir_blade', 'choir_lantern']], [84, 7, -12, ['choir_blade', 'choir_brute', 'choir_blade']], [84, 7, 60, ['choir_lantern', 'choir_blade', 'choir_blade']]];
const teo = (M, p) => { const a = M.who('teo', () => M.civ(p, { voice: 'Teo' })); M.voice('Teo', a); return a; };
const post = (M, i) => { const [x, y, z, l] = POSTS[i], key = 'post'+i; if (M.get(key)?.some(a => !a.gone)) return M.get(key); const g = M.W.ai.group({ kind: 'patrol', home: [x, y, z], loop: [M.stand([x-4, y, z]), M.stand([x+4, y, z+2])] }); return M.set(key, l.map((f, k) => M.foe(f, M.stand([x+(k-1)*2.2, y, z+k]), { group: g, yaw: Math.PI }))); };
// he walks while nobody is watching the way ahead, and says so when somebody is
function* escort(M, a, pts, watch, words) {
  const { cast, H, W } = M; let i = 0, going = false, said = 0, hot = 0; while (i < pts.length) {
    const q = pts[i], bad = watch().some(b => !b.dead && !b.gone && !b.peace && M.dist(b.p, a.p) < (b.foe ? 30 : 17)), far = M.dist(a.p, H.p) > 60; hot = bad || far ? 1.2 : hot-W.dt;
    if (hot > 0 && going) { cast.stop(a); cast.doing(a, bad ? 'huddle' : 'look'); going = false; if (bad && words[said]) M.say(words[said++]); } else if (hot <= 0 && !going) { cast.doing(a, 'idle'); cast.walk(a, q, 2.15, .9); going = true; }
    if (M.flat(a.p, q) < 1.7) { i++; going = false; } yield;
  } cast.stop(a);
}
const NEEDLE = [95, 23.6, -4];
export const home = {
  id: 'home', model: 'needle', spots: [NEEDLE, ...LEGS.flat()], name: 'Teo Goes Out', line: 'Two hundred metres. He has done harder things. He cannot think of one.', place: 'Nine Doors', p: [112, 3, -86], r: 15, cells: 3, end: 'He read it out. All of it.', go: "Nine Doors. Teo's front step.",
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
    { at: [84, 7, 34, 0], lumen: 85, set(M, fresh) { const a = teo(M, LEGS[1][2]); if (!fresh || M.dist(a.p, LEGS[1][2]) > 12) M.cast.put(a, LEGS[1][2], { yaw: 0 }); post(M, 2); },
      *run(M) {
        const a = M.get('teo'); M.goal('Clear his way. He walks when nobody is watching.', a.p); if (M.fresh) M.say(['Teo: Do you know what it was? It wasn\'t the outside. It was the radio.', "Teo: I sat there that night and heard thirty-one people say thank you. And then I heard the rest.", "Reid: I know. I had it switched off.", "Teo: I know you did. I was glad one of us had."], { after: 1.5 });
        yield* escort(M, a, LEGS[2], () => post(M, 2), ["Teo: Bin again.", "Teo: I've had worse evenings in there with the kettle."]); M.done('He made it.'); } },
    { at: [79.5, 14, 99, -1], lumen: 95, set(M, fresh) { const a = teo(M, LEGS[2][3]); if (!fresh || M.dist(a.p, MIKE) > 8) M.cast.put(a, LEGS[2][3], { yaw: -.7 }); const b = M.who('mike', () => M.X.things.make('relay', MIKE, { scale: 1.35 })); b.seams = .3; },
      *run(M) {
        const { cast, W, H } = M, a = M.get('teo'), b = M.get('mike'), all = [], doors = [[84, 14, 80], [84, 14, 100], [88, 14, 74]]; let on = true, gap = 7, k = 0; cast.face(a, b.p); cast.doing(a, 'talk', 1); M.goal('Let him finish.', a.p); M.on('beat', () => { b.seams = 1.8; W.fx?.wave?.(b.p, 40, 34, [2, 1, .3], { width: 1.1 }); }); M.guard(dt => { b.seams = Math.max(.4, b.seams-dt*3); cast.face(a, b.p); if (!on) return; gap -= dt; const up = all.filter(q => !q.dead && !q.gone).length; if (gap < 0 && up < 3 && W.actors.length < 26) { gap = 9; const d = doors[k%3], l = [['choir_blade', 'choir_blade'], ['choir_brute'], ['choir_blade', 'choir_lantern'], ['choir_blade', 'choir_blade']][k++%4].map((f, i) => M.foe(f, M.stand([d[0]+i*1.5, d[1], d[2]+i]))); all.push(...l); M.fight(l); } });
        yield* M.hear(["Teo: Right. Hello. This is dispatch. I've not been outside since the winter before last, so bear with me.", "Teo: I'm going to read you something. It's from engineering. It's about Tenfold.", "Teo: 'At ninety-six steps a minute the building is quiet. At one hundred and eight it answers the crew.'", "Teo: 'At one hundred and thirty-two it will not stand. Please slow the count.'", "Teo: And underneath, in a different pen, somebody has put: 'Shorter, please.'", "Teo: So they were told. And they turned it up from an office, and they never said.", 'Teo: You weren\'t out of step. I want you to hear that. None of you were ever out of step.'], { after: .8 });
        // and everybody stops
        on = false; M.calm(all); for (const q of all) if (!q.dead && !q.gone) { cast.doing(q, 'look'); cast.face(q, b.p); } W.combat.slowmo(.4, .8); W.fx?.wave?.(b.p, 90, 30, [2.4, 1.15, .3], { width: 2.4 }); M.done(''); const one = all.find(q => !q.dead && !q.gone); if (one) M.voice('Choir', one); W.emit('story', { kind: 'told' }); yield* M.wait(1.6); M.guard(() => M.attend(a));
        yield* M.hear([...(one ? ['Choir: Say that again.'] : []), 'Teo: None of you were ever out of step.', 'Maren: Thank you for reading that out. It was kindly done.', 'Reid: Maren. Come down.', "Maren: I can't. There are forty of them up here with me, and they're nearly on time.", "Maren: Come up, if you're coming. We finish at nine."], { after: .6 }); } },
  ],
};
