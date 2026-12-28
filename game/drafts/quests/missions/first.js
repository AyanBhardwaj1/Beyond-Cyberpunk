// 1. First Call. He is already in the air. Somebody is about to fall off the tallest thing in the ward, and he is the only one who does this.
import { jib } from '../setpieces/jib.js';
const MAST = [-63.8, 108.4, 92], EDGE = [-59.6, 108.5, 90.4], YARD = [-53, 14, 90], SAFE = [-62, 14, 76.5];
const bel = M => M.who('bel', () => M.civ(YARD, { voice: 'Bel' }));
const corners = [[-51.5, 14, 99.5], [-55.5, 14, 100.5]];
export const first = {
  id: 'first', name: 'First Call', line: 'Reid Calloway. Flying medic. The last one.', place: 'Mast Yard', p: YARD, r: 16, cells: 2, end: 'Bel is on the ground, and staying there.',
  after: ["Teo: Bel's in my kitchen. She's rewired the kettle. I'm not allowed to touch it.", "Bel: Is that the rig on the radio? I had a look at your spare parts. There's a lure in here, and you never plugged it in."],
  stages: [
    { at: [0, 74, -200, 0], fly: 23, lumen: 70, set(M) { const a = bel(M); M.voice('Bel', a); M.cast.hang(a, EDGE, 1.9); jib(M); },
      *run(M) {
        const { H } = M, a = M.get('bel'); M.say(["Teo: Blackline, Teo here. It's wet, it's late, and you're my whole board tonight.", "Teo: Rigger on the Mast Yard mast. Bel. She's run out of ladder, and she's stopped shouting.", 'Reid: Two minutes.', "Teo: She hasn't got two minutes."]);
        yield* M.wait(1.2); M.goal('The mast in Mast Yard. Top of it.', a.p); yield* M.until(() => M.flat(H.p, MAST) < 92); } },
    { at: [18, 62, 8, -.76], fly: 23, lumen: 70, set(M) { const a = bel(M); M.voice('Bel', a); if (M.cast.live.get(a)?.how !== 'hang') M.cast.hang(a, EDGE, 1.9); jib(M); },
      *run(M) { // she lets go when he is close enough to be in time
        const { H, cast } = M, a = M.get('bel'); yield* M.until(() => M.flat(H.p, MAST) < 66, 40); M.say("Bel: I can't. I can't, I can't\u2014"); yield* M.wait(.35);
        cast.drop(a, { push: [4.5, 0, -1.5], ground: 14, least: 9, most: 26 }); M.goal('Catch her.', a.p); yield* M.catches(a, 'She fell past you.');
        // the arm she was hanging under has lost the lamp that balanced it. It comes down after them
        const J = M.get('jib'); M.goal('Put her down in the yard.', YARD); M.say(['Reid: Got you. Hold the strap, not my neck.'], { after: .3 }); yield* M.wait(1.1); J.drop(); M.say(["Bel: The jib. The jib's coming down!"], { after: .1 });
        M.guard(() => { const s = cast.live.get(a); if (!J.down && s?.how === 'carry') s.still = 0; }); yield* M.until(() => J.state === 'fall', 5); yield* M.wait(.9); M.hush(); M.say(['Teo: Not the yard, Reid! Not that bit of the yard!']); M.goal('Not there. The far side.', SAFE);
        yield* M.until(() => J.down, 12); yield* M.setDown(a, SAFE, 9.5, 'Take her up'); M.done('Ground.'); yield* M.until(() => J.state === 'lies', 6); yield* M.wait(.6); } },
    { at: [-61.5, 14, 73.8, .1], lumen: 70, set(M, fresh) { const a = bel(M); M.voice('Bel', a); if (!fresh || M.dist(a.p, M.H.p) > 30) M.cast.put(a, [-60.6, 14, 79.4], { yaw: 3.3, doing: 'kneel' }); if (M.get('jib')?.state !== 'lies') jib(M, true); },
      *run(M) {
        const { cast, H } = M, a = M.get('bel'); cast.doing(a, 'talk'); M.guard(() => { if (a.n.doing === 'talk') M.attend(a); });
        // two of them have stayed behind at the far end of the yard, watching. Nobody has to listen to the end if he would rather go to them
        const gang = corners.map((p, i) => M.foe('choir_blade', M.stand(p), { hands: true, yaw: i ? 2.9 : 3.3 })), close = () => gang.some(g => M.dist(g.p, H.p) < 8.5 || g.hp < g.maxHp); M.voice('Choir', gang[0]); for (const g of gang) cast.doing(g, 'watch');
        if (M.fresh) yield* M.hear(["Bel: You're the rescue man. They said they shut you down.", 'Reid: They did.', 'Bel: So who do you work for?', "Teo: Nobody. It's a very flat structure."], { after: .5, or: close }); if (M.fresh && !close()) yield* M.wait(.8);
        if (M.fresh && !close()) yield* M.hear(["Bel: It was the lamp. The lamp balances the jib. They cut it out and walked off with it. While I was up there.", 'Reid: Did they say why?', "Bel: They don't say things. They count.", "Teo: Nineteen blocks have gone dark since midnight. That isn't thieving. That's a shopping list."], { or: close });
        if (!close()) { gang.forEach((g, i) => { cast.doing(g, 'idle'); cast.walk(g, M.stand([-56.5-i*3.4, 14, 90+i*1.5]), 1.6, 1); }); M.say(['Choir: This one heard the count.', 'Choir: Then this one is in it.'], { after: .2 }); }
        cast.doing(a, 'cower'); M.goal('Keep them off Bel.', a.p); yield* M.until(close, 6.5);
        M.fight(gang); yield* M.beaten(gang); M.done('Quiet.'); cast.doing(a, 'talk'); yield* M.wait(1.2);
        yield* M.hear(['Bel: Will they be all right?', "Reid: They'll wake up cross. All at once, probably.", 'Bel: What do I call you? For when I tell people.', 'Teo: Blackline. Line, to his friends. He hates both. Tell everyone.']); } },
  ],
};
